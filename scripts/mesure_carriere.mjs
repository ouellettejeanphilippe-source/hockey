/*
 * UNE CARRIÈRE DU ROGUE, MESURÉE DE BOUT EN BOUT (V33, docs/refonte-v33.md § 9 : « un robot qui achète entre deux runs
 * et choisit au départ »). Le malin (scripts/lib/run_robot.mjs) joue `RUNS` runs de suite sur un faux `localStorage`, par
 * les fonctions du jeu, comme la coquille (js/run-jeu.js) les enchaîne : entre deux runs il achète au Club, page
 * « Contrôle » (`acheterUneAmelioration`), dans l'ordre `ORDRE`, la première marche qui manque, et économise plutôt que
 * de sauter ; il remplit ses cases actives dans le même ordre (`activerUneAmelioration`) ; il verrouille les meilleures
 * cartes de son cartable ; au départ il prend l'entraîneur à la plus haute maîtrise du loto, la pièce la plus avancée
 * pour son club imposé, et refait le tirage quand ce club est plus faible que ceux de ses runs d'avant. À la fin, ses
 * médailles sont versées (`payerEcussons`), son effectif et ceux qu'il a signés entrent au cartable. Il reste au cran 0.
 *
 * On juge, à 8 carrières ou plus :
 *   la caisse de médailles jamais sous zéro, jamais plus d'actives que de cases ;
 *   le club grandit (JP, 27 nov. 2026) : la dernière run fait plus de points que la première, au-delà de deux écarts-types ;
 *   une douzaine de runs pour tout acheter (JP, 26 nov. 2026) : la carrière médiane y arrive entre la 9e et la 15e run
 *   (jugé quand `RUNS` ≥ 15).
 * Ce qui s'imprime sans se juger : run par run, les séries, la Coupe, les congédiés, les points, les médailles gagnées,
 * ce qui est acheté. Les bornes de chaque run sont à JP.
 *
 *   node scripts/mesure_carriere.mjs                       `CARRIERES` carrières (12), `RUNS` runs chacune (15), `FILS` processus (3)
 *   CARRIERES=3 RUNS=4 node scripts/mesure_carriere.mjs    l'essai court : les bornes s'impriment sans se juger
 *   ORDRE=budget,relances,offert,…                         un autre ordre d'achat ; GRAINE0 un autre jeu de graines
 * Une dizaine de minutes. À la main : jamais lu par le jeu, pas au CI.
 */
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';

const ICI = fileURLToPath(import.meta.url);
const CARRIERES = Number(process.env.CARRIERES ?? 12), RUNS = Number(process.env.RUNS ?? 15), FILS = Math.max(1, Number(process.env.FILS ?? 3));
const GRAINE0 = Number(process.env.GRAINE0 ?? 9000);
const ORDRE = (process.env.ORDRE || 'budget,offert,affiche,relances,verrou,coach,piece,retirage,voir').split(',');

/* ---------- une carrière, dans son processus ---------- */
if (process.env.BRAS) {
  const memoire = new Map();
  globalThis.localStorage = { getItem: k => (memoire.has(k) ? memoire.get(k) : null), setItem: (k, v) => { memoire.set(k, String(v)); }, removeItem: k => { memoire.delete(k); } };
  const { lireMeta, ecrireMeta, payerEcussons, voiesOuvertes, AMELIORATIONS, acheterUneAmelioration, activerUneAmelioration, verrouillerUneCarte, verrousDe, casesDe, activesDe, prixDeLAmelioration, marcheDeLAmelioration, controleDuMeta } = await import('../js/rogue.js');
  const { ajouterAuCartable, graverAuCartable, coachAuCartable, coachsDuCartable, joueursDuCartable } = await import('../js/cartable.js');
  const { lotoDesCoachs } = await import('../js/coachs-reels.js');
  const { PIECES } = await import('../js/pieces.js');
  const { RUN, clubNo, forceDe, creerLaRun, piecesDuDepart, tonBanc, effectifDe, reglesDe } = await import('../js/run.js');
  const { getHiddenRatings, getPlayerKey } = await import('../js/sim.js');
  const { jouerLaRun, DONNEES } = await import('./lib/run_robot.mjs');
  for (const [k, x] of Object.entries(JSON.parse(process.env.REGLAGES || '{}'))) RUN[k] = x && typeof x === 'object' && !Array.isArray(x) ? { ...RUN[k], ...x } : x;
  const COACHS = JSON.parse(fs.readFileSync(new URL('../data/coachs.json', import.meta.url), 'utf8'));
  for (const k of ORDRE) if (!AMELIORATIONS[k]) throw new Error(`amélioration inconnue : ${k}`);
  const c = Number(process.env.BRAS), cotes = new Map(), clubs = [];
  const moyenne = S => { const l = effectifDe(S).map(p => getHiddenRatings(p).v); return l.reduce((a, x) => a + x, 0) / (l.length || 1); };
  let fautes = 0;
  for (let n = 1; n <= RUNS; n++) {
    // Au Club : la première marche qui manque, dans l'ordre ; pas assez de médailles, il économise.
    const achats = [];
    for (;;) {
      const m = lireMeta(), k = ORDRE.find(x => prixDeLAmelioration(m, x) != null);
      if (!k || !acheterUneAmelioration(k).ok) break;
      achats.push(k);
    }
    // Ses cases : les premières de l'ordre qu'il possède. Celles qui n'y sont pas sortent d'abord.
    const veut = ORDRE.filter(k => marcheDeLAmelioration(lireMeta(), k) > 0).slice(0, casesDe(lireMeta()));
    for (const k of activesDe(lireMeta())) if (!veut.includes(k)) activerUneAmelioration(k);
    for (const k of veut) if (!activesDe(lireMeta()).includes(k)) activerUneAmelioration(k);
    // Ses verrous : les meilleures cartes de son cartable.
    for (const k of verrousDe(lireMeta())) verrouillerUneCarte(k);
    for (const k of joueursDuCartable().filter(x => cotes.has(x)).sort((a, b) => cotes.get(b) - cotes.get(a)).slice(0, marcheDeLAmelioration(lireMeta(), 'verrou'))) verrouillerUneCarte(k);
    const meta = lireMeta(), controle = controleDuMeta(meta), graine = GRAINE0 + 100 * c + n, cartable = joueursDuCartable();
    if ((meta.ecussons || 0) < 0 || activesDe(meta).length > casesDe(meta)) fautes++;
    // Le départ : l'entraîneur à la plus haute maîtrise, la pièce la plus avancée pour ce club imposé.
    const loto = lotoDesCoachs(COACHS, voiesOuvertes(meta), `${graine}:chef`, controle.coachs, coachsDuCartable(), meta.nouvelle || null);
    const x = loto.slice().sort((a, b) => b.maitrise - a.maitrise)[0], chef = { id: x.id, n: x.n, saison: x.saison, tag: x.tag, cle: x.cle, rang: x.rang, maitrise: x.maitrise };
    let piece = null;
    if (controle.piece) {
      const avance = cle => { const S = creerLaRun(DONNEES, { graine: `v30:${graine}`, numero: n, cartable, controle, piece: cle, coach: chef }), b = tonBanc(S).find(y => y.cle === cle); return b ? b.n / PIECES[cle].seuils[0] : 0; };
      piece = piecesDuDepart(chef.cle, `v30:${graine}`).map(cle => [avance(cle), cle]).sort((a, b) => b[0] - a[0])[0][1];
    }
    coachAuCartable(x, n);
    ecrireMeta({ ...lireMeta(), runs: n, cran: 0, nouvelle: null });
    // Refaire le tirage : son club imposé est plus faible que la médiane de ceux de ses runs d'avant.
    let retire = false;
    const retirer = S => { const l = clubs.slice().sort((a, b) => a - b); retire = l.length > 0 && moyenne(S) < l[Math.floor(l.length / 2)]; if (!retire) clubs.push(moyenne(S)); return retire; };
    const signes = [], rangAuDepart = S => 1 + Array.from({ length: RUN.LIGUE.CLUBS }, (_, i) => clubNo(S, i + 1).force).filter(f => f > forceDe(S)).length;
    let depart = null, packs = 0;
    const tous = new Set();
    const r = await jouerLaRun('malin', graine, { beta: process.env.BETA !== '0', controle, cartable, depart: true, chef, piece, numero: n, retirer, espion: (m, S, y) => { if (m === 'quart' && depart == null) depart = rangAuDepart(S); if (m === 'pochette') packs++; if (m === 'match') for (const p of effectifDe(S)) tous.add(getPlayerKey(p)); if (m === 'signe') signes.push(y.p, y.sortant); } });
    // La fin, comme la coquille : les médailles une fois, l'effectif et les signés au cartable, les galons gravés.
    const R = r.R, F = R.fin, joueurs = [...effectifDe(r.S), ...signes];
    for (const p of joueurs) cotes.set(getPlayerKey(p), getHiddenRatings(p).v);
    const gain = payerEcussons(R.graine, 'run', F.medailles, { bilan: { ronde: F.rondes, coupe: F.coupe, series: !!R.series, finale: F.rondes >= 3, exigence: reglesDe(R).exigence, pts: F.pts } });
    ajouterAuCartable(joueurs.map(p => ({ cle: getPlayerKey(p), rar: 'commune' })), { doublons: false });
    graverAuCartable(R.galons, R.graine);
    const apres = lireMeta();
    console.log(JSON.stringify({ c, n, pts: r.pts, rang: r.rang, series: !!R.series, rondes: r.rondes, coupe: r.coupe, congedie: r.coeurs <= 0, gain, caisse: apres.ecussons, achats, actives: activesDe(meta),
      retenue: controle.retenue / 1e6, imposes: R.imposes.length, retire, cartable: joueursDuCartable().length, force: r.forces[0], depart, packs, joueurs: tous.size, tout: ORDRE.every(k => prixDeLAmelioration(meta, k) == null), fautes, s: r.s }));
  }
  process.exit(0);
}

/* ---------- la mesure ---------- */
const lancer = c => new Promise((ok, non) => {
  const p = spawn(process.execPath, [ICI], { env: { ...process.env, BRAS: String(c) }, stdio: ['ignore', 'pipe', 'inherit'] });
  let s = '';
  p.stdout.on('data', d => { s += d; });
  p.on('close', code => (code ? non(new Error(`carrière ${c} : code ${code}`)) : ok(s.trim().split('\n').filter(Boolean).map(x => JSON.parse(x)))));
});
const t0 = Date.now(), runs = [];
for (let c = 0; c < CARRIERES; c += FILS) runs.push(...(await Promise.all(Array.from({ length: Math.min(FILS, CARRIERES - c) }, (_, i) => lancer(c + i)))).flat());
const moy = l => l.reduce((a, x) => a + x, 0) / (l.length || 1);
const ecart = l => { const m = moy(l); return Math.sqrt(moy(l.map(x => (x - m) ** 2)) * l.length / Math.max(1, l.length - 1)); };
const un = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const a = n => runs.filter(r => r.n === n).sort((x, y) => x.c - y.c);

for (let n = 1; n <= RUNS; n++) {
  const l = a(n), achats = l.flatMap(r => r.achats), compte = k => achats.filter(x => x === k).length;
  informer(`Run ${n}`, `${un(moy(l.map(r => r.pts)))} points, ${un(moy(l.map(r => r.rang)))}e (sa force au départ : ${un(moy(l.map(r => r.depart)))}e sur 32) ; ${un(moy(l.map(r => r.packs)))} packs, ${un(moy(l.map(r => r.joueurs)))} joueurs ; séries ${l.filter(r => r.series).length} sur ${l.length}, Coupe ${l.filter(r => r.coupe).length}, congédié ${l.filter(r => r.congedie).length} ; `
    + `${Math.round(moy(l.map(r => r.gain)))} médailles gagnées ; ${Math.round(moy(l.map(r => r.retenue)))} M$ retenus, ${un(moy(l.map(r => r.imposes)))} joueurs imposés, ${un(moy(l.map(r => r.actives.length)))} cases actives`
    + `${achats.length ? ` ; acheté avant : ${[...new Set(achats)].map(k => `${k} ×${compte(k)}`).join(', ')}` : ''}${l.some(r => r.retire) ? ` ; tirage refait ${l.filter(r => r.retire).length} fois` : ''}`);
}
const toutes = runs.length;
informer('Sur toute la carrière', `${runs.filter(r => r.series).length} séries et ${runs.filter(r => r.coupe).length} Coupes en ${toutes} runs, congédié ${runs.filter(r => r.congedie).length} fois ; ${Math.round(moy(runs.map(r => r.gain)))} médailles par run`);
/* La run où tout est acheté (la première dont le départ n'a plus rien à prendre), par carrière ; `RUNS + 1` si jamais. */
const fini = Array.from({ length: CARRIERES }, (_, c) => { const r = runs.filter(x => x.c === c && x.tout).sort((x, y) => x.n - y.n)[0]; return r ? r.n : RUNS + 1; }).sort((x, y) => x - y);
const mediane = fini[Math.floor(fini.length / 2)], dit = `la médiane à la run ${mediane > RUNS ? `${RUNS + 1} ou plus` : mediane} (de ${fini[0]} à ${fini.at(-1) > RUNS ? `plus de ${RUNS}` : fini.at(-1)})`;
exiger('La caisse de médailles jamais sous zéro, jamais plus d\'actives que de cases', runs.every(r => !r.fautes), `${runs.filter(r => r.fautes).length} runs fautives`);
if (CARRIERES >= 8) {
  const d = a(RUNS).map((r, i) => r.pts - a(1)[i].pts), m = moy(d), se = ecart(d) / Math.sqrt(d.length || 1);
  exiger(`Le club grandit : la run ${RUNS} fait plus de points que la première, au-delà de deux écarts-types`, m > 2 * se, `+${un(m)} points (erreur type ±${un(se)}, ${d.length} carrières)`);
  if (RUNS >= 15) exiger('Une douzaine de runs pour tout acheter : la carrière médiane entre la 9e et la 15e', mediane >= 9 && mediane <= 15, dit);
  else informer('Tout acheté (jugé à 15 runs ou plus)', dit);
} else informer('Tout acheté (jugé à 8 carrières ou plus)', dit);
informer('La mesure', `${toutes} runs, ${Math.round((Date.now() - t0) / 1000)} s`);
verdict('Une carrière du Rogue : le robot acheteur');
