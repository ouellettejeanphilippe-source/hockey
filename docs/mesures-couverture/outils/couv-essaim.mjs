// diagnostic : qui sont les défenseurs à 4 m de la rondelle dans leur zone (le chasseur, celui qui garde un homme près d'elle, celui
// qui n'a pas d'homme), où est la rondelle, et pourquoi un attaquant n'est pas démarqué.   node couv-essaim.mjs <dossier> <matchs>
import { pathToFileURL } from 'node:url';
const d = process.argv[2], N = +(process.argv[3] || 8);
const P = await import(pathToFileURL(d + '/js/physique.js')), IA = await import(pathToFileURL(d + '/js/glace-ia.js')), { decisionIA } = IA;
// REGLE='{"HOMME":{"ecart":2}}' : un réglage essayé sans toucher au code (les constantes exportées de js/glace-ia.js)
for (const [k, v] of Object.entries(JSON.parse(process.env.REGLE || '{}'))) Object.assign(IA[k], v);
const { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE } = P, hyp = Math.hypot;
function club(tag, k0) {
  const p = o => parametresDuPatineur(o);
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: p({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
    ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: p({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
  ], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } };
}
const c = {}, add = (k, v = 1) => { c[k] = (c[k] || 0) + v; };
const E = {};
let n = 0, n3 = 0, n2 = 0, cycles = 0, oz = 0, ozFilet = 0, buts = 0, passes = 0, dedans = 0, seuls = 0, dem = 0, tirs = 0;
const G = process.env.GRAINE || 'couverture';   // GRAINE=serie : les dix matchs du juge de check_physique (le cycle, l'enclave)
const libre = (p, m, adv, r) => adv.every(o => { const dx = m.x - p.x, dy = m.y - p.y, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((o.x - p.x) * dx + (o.y - p.y) * dy) / L2)); return hyp(o.x - p.x - k * dx, o.y - p.y - k * dy) > r; });
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `${G}-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  for (let pas = 0; !e.match.fini && pas < 54000; pas++) {
    for (const v of avancer(e, {}, 1 / 60)) if (v.type === 'tir' && !v.fond) tirs++; else if (v.type === 'passe') {
      const s = e.patineurs.find(p => p.id === v.qui), r = v.vers && e.patineurs.find(p => p.id === v.vers), a = e.equipes[s.equipe].attaque;
      if (r && s.x * a > BLEUE) passes++;
      if (r && s.x * a > LIGNE_BUT - 6 && Math.abs(s.y) > 4.5 && Math.sign(r.y) === Math.sign(s.y) && Math.abs(r.y) > 5 && r.x * a < s.x * a - 2.5 && r.x * a > BLEUE) cycles++;
    }
    const R = e.rondelle;
    if (e.enJeu && !e.mej && !e.arret && !e.match.ronde) for (const eq of ['A', 'B']) {
      const a = e.equipes[eq].attaque, por = R.porteur && e.patineurs.find(p => p.id === R.porteur);
      if (R.x * a > BLEUE && R.dernier && R.dernier.equipe === eq) {
        const y = surGlace(e, eq).some(s => s !== por && s.x * a > LIGNE_BUT - 4.5 && s.x * a < LIGNE_BUT - 0.6 && Math.abs(s.y) < 2.5);
        oz++; if (y) ozFilet++;
        const L = hyp(a * LIGNE_BUT - R.x, R.y), ou = !por ? 'libre' : por.equipe !== eq ? 'à eux' : R.x * a > LIGNE_BUT - 0.5 ? 'derrière la ligne' : Math.abs(R.y) > 8 && R.x * a > LIGNE_BUT - 7 ? 'coin' : L < 9 ? 'enclave' : R.x * a < BLEUE + 6 ? 'pointe' : Math.abs(R.y) > 7 ? 'bande' : 'milieu';
        const k = 'oz · ' + ou; (E[k] ||= [0, 0, 0])[0]++; if (y) E[k][1]++; E[k][2] += surGlace(e, eq).filter(s => s !== por && s.x * a > BLEUE).length;
      }
    }
    if (pas % 15 || e.arret || e.mej || !e.enJeu || e.match.ronde || !R.porteur) continue;
    const Pp = e.patineurs.find(p => p.id === R.porteur), att = Pp.equipe, def = att === 'A' ? 'B' : 'A';
    const D = surGlace(e, def), O = surGlace(e, att), a = e.equipes[att].attaque;
    if (D.length !== 5 || O.length !== 5 || R.x * a <= BLEUE) continue;
    n++;
    const L = hyp(a * LIGNE_BUT - R.x, R.y), ou = R.x * a > LIGNE_BUT - 0.5 ? 'derrière la ligne' : Math.abs(R.y) > 8 && R.x * a > LIGNE_BUT - 7 ? 'coin' : L < 9 ? 'enclave' : R.x * a < BLEUE + 6 ? 'pointe' : Math.abs(R.y) > 7 ? 'bande' : 'milieu';
    const pres = D.filter(x => hyp(x.x - R.x, x.y - R.y) < 4);
    add(`où est la rondelle : ${ou}`);
    const genre = x => {
      const m = x.memo || {};
      if (m.chasseT > e.t - 0.1) return 'chasse';
      if (m.banc) return 'au banc';
      if (m.homme) { const h = e.patineurs.find(p => p.id === m.homme); return h && hyp(h.x - R.x, h.y - R.y) < 4 ? 'homme près' : 'homme loin'; }
      return 'sans homme';
    };
    if (pres.length >= 2) { n2++; add(`2+ · rondelle ${ou}`); }
    if (pres.length >= 3) { n3++; add(`3+ · rondelle ${ou}`); add(`3+ · ${pres.map(genre).sort().join(' + ')}`); for (const x of pres) add(`3+ membre · ${genre(x)} · rondelle ${ou}`); }
    else if (pres.length === 2) add(`2 · ${pres.map(genre).sort().join(' + ')}`);
    for (const x of D) add(`défenseur · ${genre(x)}`);
    // les attaquants : pourquoi pas démarqués
    for (const o of O) {
      if (o === Pp || o.x * a <= BLEUE) continue;
      const seul = D.every(x => hyp(x.x - o.x, x.y - o.y) > 2.5), ligne = libre(Pp, o, D, 1.3), Lo = hyp(a * LIGNE_BUT - o.x, o.y);
      const nx = (a * LIGNE_BUT - o.x) / (Lo || 1), ny = -o.y / (Lo || 1);
      dedans++; if (!D.some(x => hyp(x.x - o.x, x.y - o.y) < 3 && (x.x - o.x) * nx + (x.y - o.y) * ny > -0.3)) seuls++; if (seul && ligne) dem++;
      const z = Lo < 9 ? 'à 9 m' : Lo < 15 ? 'à 15 m' : 'loin';
      add(`attaquant ${z}`); add(`attaquant ${z} · ${seul ? (ligne ? 'démarqué' : 'seul, ligne coupée') : (ligne ? 'collé, ligne libre' : 'collé, ligne coupée')}`);
      const dm = Math.min(...D.map(x => hyp(x.x - o.x, x.y - o.y)));
      add(`attaquant ${z} · le plus près ${dm < 1.5 ? '<1,5' : dm < 2.5 ? '1,5-2,5' : dm < 4 ? '2,5-4' : '>4'}`);
    }
  }
  buts += e.match.pointage.A + e.match.pointage.B;
}
console.log(`2+ ${(100 * n2 / n).toFixed(1)} · 3+ ${(100 * n3 / n).toFixed(1)} · seuls ${(100 * seuls / dedans).toFixed(1)} · démarqués ${(100 * dem / dedans).toFixed(1)} · passes chez eux ${(passes / N / 2).toFixed(2)} · buts ${(buts / N / 2).toFixed(2)} · tirs ${(tirs / N / 2).toFixed(1)} · cycles ${(cycles / N).toFixed(2)} · enclave ${(ozFilet / Math.max(1, oz)).toFixed(3)}   [${N} matchs ${G}] ${process.env.REGLE || ''}`);
for (const k of Object.keys(E).sort()) console.log(`${k.padEnd(26)} ${(100 * E[k][0] / oz).toFixed(1).padStart(5)} % du temps · au filet ${(100 * E[k][1] / E[k][0]).toFixed(0).padStart(3)} % · ${(E[k][2] / E[k][0]).toFixed(2)} coéquipier dans la zone`);
if (process.env.COURT) process.exit(0);
console.log(`le juge : ${(cycles / N).toFixed(2)} cycle par match (1,5 à 12) · l'enclave occupée ${(ozFilet / Math.max(1, oz)).toFixed(3)} (0,19 au moins) · ${(buts / N).toFixed(1)} buts par match (2 à 7)`);
console.log(`${n} instants dans la zone · 2+ ${(100 * n2 / n).toFixed(1)} % · 3+ ${(100 * n3 / n).toFixed(1)} %`);
for (const k of Object.keys(c).sort()) console.log(`${String(c[k]).padStart(6)}  ${(100 * c[k] / n).toFixed(1).padStart(5)} %  ${k}`);
