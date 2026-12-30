/*
 * SUR GLACE, LE CYCLE (JP, 24 déc. 2026 : *je veux des vrais schémas de jeu genre cycling* ; `CYCLE`, js/glace-ia.js).
 *   avec toi        un joueur simulé tient la rondelle chez eux et fait la bande, du coin vers la bleue : un coéquipier descend
 *                   derrière lui, la ligne de passe ouverte ; un autre tient l'enclave ;
 *   l'ordinateur    des matchs de l'IA contre l'IA : les relais le long de la bande, ceux qui s'enchaînent, le temps chez eux.
 *   les jeux        ceux qu'il dessine en entrant (`JEUX`) : tous sortent, et la passe part.
 *
 *   node scripts/check_cycle.mjs      (GLACE_MATCHS, 60 par défaut ; FILS, 4 à la fois ; deux minutes ; RACINE, un autre dossier du jeu à comparer)
 *
 * Soixante matchs (JP, 26 déc. 2026, sur carte : « Oui, 60 matchs, même exigence ») : à douze, les relais qui s'enchaînent allaient de
 * 0,42 à 0,57 par match sans que le jeu change.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { borne, informer, verdict } from './verdict.mjs';
const J = process.env.RACINE ? `${process.env.RACINE}/js` : '../js';
const { nouveauMatch, avancer, surGlace, lame, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE, W } = await import(`${J}/physique.js`);
const { decisionIA } = await import(`${J}/glace-ia.js`);
const DT = 1 / 60, N = +(process.env.GLACE_MATCHS || 60), FILS = +(process.env.FILS || 4), hyp = Math.hypot;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const match = (graine, humain) => nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain, ia: decisionIA });
/* La ligne de (x0, y0) à (x1, y1) passe-t-elle à plus de `marge` m de chacun ? */
const ouverte = (R, m, adv, marge = 0.9) => adv.every(o => {
  const dx = m.x - R.x, dy = m.y - R.y, t = Math.max(0.15, Math.min(1, ((o.x - R.x) * dx + (o.y - R.y) * dy) / (dx * dx + dy * dy || 1)));
  return hyp(R.x + dx * t - o.x, R.y + dy * t - o.y) > marge;
});

/* ---------- avec toi ---------- */
function avecToi(humain) {
  let relais = 0, enclave = 0, tenue = 0, essais = 0;
  const places = [];   // où sont les quatre autres au bout de chaque montée
  for (let g = 0; g < 40; g++) {
    const e = match(`cycle-toi-${g}`, humain);
    for (let k = 0; k < 3600 && (e.mej || !e.enJeu); k++) avancer(e, {}, DT);
    const a = e.equipes.A.attaque, c = g % 2 ? 1 : -1, A = surGlace(e, 'A'), B = surGlace(e, 'B');
    const toi = A.find(s => s.poste === (g % 4 < 2 ? 'AG' : 'AD'));
    const poser = (s, u, y) => Object.assign(s, { x: a * u, y, vx: 0, vy: 0, auSol: 0, memo: {} });
    poser(toi, LIGNE_BUT - 3, c * (W / 2 - 2));
    const F = A.filter(s => s !== toi && s.poste !== 'D'), D = A.filter(s => s.poste === 'D');
    poser(F[0], LIGNE_BUT - 6, 0); poser(F[1], LIGNE_BUT - 10, -c * 3); poser(D[0], BLEUE + 2, c * 5); poser(D[1], BLEUE + 2, -c * 5);
    [toi, ...F, ...D].forEach((m, i) => { const d = hyp(a * LIGNE_BUT - m.x, m.y) || 1, k = i ? 2 : 3; poser(B[i], (m.x + (a * LIGNE_BUT - m.x) / d * k) * a, m.y - m.y / d * k); });
    if (humain) e.controles.A = toi.id;
    const l = lame(toi); Object.assign(e.rondelle, { x: l.x, y: l.y, vx: 0, vy: 0, porteur: toi.id });
    let r = 0;
    // il remonte la bande, à la moitié du bâton
    for (let k = 0; k < 150 && e.rondelle.porteur === toi.id && toi.x * a > BLEUE + 1; k++) {
      avancer(e, { [toi.id]: { x: -a * 0.5, y: 0 } }, DT);
      tenue++;
      const R = e.rondelle, adv = surGlace(e, 'B'), mates = surGlace(e, 'A').filter(m => m !== toi && m.poste !== 'D');
      if (mates.some(m => Math.sign(m.y) === c && Math.abs(m.y) > 5 && m.x * a > toi.x * a && hyp(m.x - toi.x, m.y - toi.y) < 10 && hyp(m.x - toi.x, m.y - toi.y) > 2.5 && ouverte(R, m, adv))) r++;
      if (mates.some(m => Math.abs(m.y) < 5 && hyp(a * LIGNE_BUT - m.x, m.y) < 11)) enclave++;
    }
    places.push([...F, ...D].map(m => [m.x, m.y]));
    essais++; if (r >= 20) relais++;
  }
  return { relais, enclave: enclave / tenue, essais, places };
}

/*
 * TES COÉQUIPIERS JOUENT AVEC TOI (30 déc. 2026 ; `AVEC_TOI`) : tu passes derrière leur filet, les deux avants partis du haut de la zone se
 * présentent devant ; et un joueur pris derrière le filet en sort par le côté au lieu de pousser dedans (`parLeFilet`).
 */
function derriereLeFilet() {
  let deux = 0, sortis = 0; const essais = 40;
  for (let g = 0; g < essais; g++) {
    const e = match(`filet-toi-${g}`, 'A');
    for (let k = 0; k < 3600 && (e.mej || !e.enJeu); k++) avancer(e, {}, DT);
    const a = e.equipes.A.attaque, c = g % 2 ? 1 : -1, A = surGlace(e, 'A'), B = surGlace(e, 'B'), toi = A.find(s => s.poste === 'C');
    const poser = (s, u, y) => Object.assign(s, { x: a * u, y, vx: 0, vy: 0, auSol: 0, memo: {} });
    const F = A.filter(s => s !== toi && s.poste !== 'D'), D = A.filter(s => s.poste === 'D');
    poser(toi, LIGNE_BUT + 1, c * 5); poser(F[0], BLEUE + 3, 0); poser(F[1], BLEUE + 3, -c * 6); poser(D[0], BLEUE + 1, c * 5); poser(D[1], BLEUE + 1, -c * 5);
    B.forEach((o, i) => poser(o, BLEUE - 4 - i, (i - 2) * 3));
    e.controles.A = toi.id;
    const l = lame(toi); Object.assign(e.rondelle, { x: l.x, y: l.y, vx: 0, vy: 0, porteur: toi.id });
    for (let k = 0; k < 150; k++) avancer(e, { [toi.id]: { x: 0, y: -c * 0.15 } }, DT);
    if (F.every(m => hyp(a * LIGNE_BUT - m.x, m.y) < 9 && Math.abs(m.y) < 6)) deux++;
    // l'autre club repart avec la rondelle : le coéquipier derrière le filet doit revenir
    poser(F[0], LIGNE_BUT + 2.3, 0.1 * c); poser(toi, 0, 0); poser(B[0], -5, 4);
    const m = lame(B[0]); Object.assign(e.rondelle, { x: m.x, y: m.y, vx: 0, vy: 0, porteur: B[0].id });
    for (let k = 0; k < 120 && F[0].x * a > LIGNE_BUT - 1; k++) avancer(e, {}, DT);
    if (F[0].x * a <= LIGNE_BUT - 1) sortis++;
  }
  return { deux: deux / essais, sortis: sortis / essais, essais };
}

/* ---------- l'ordinateur ---------- */
/* Les matchs `fil`, `fil + FILS`, `fil + 2 FILS`… : ce qu'on y compte. */
function jouer(fil) {
  const S = { bande: 0, suite: 0, longs: 0, oz: 0, jeu: 0, pertes: 0 }, menes = new Map();
  for (let g = fil; g < N; g += FILS) {
    const e = match(`cycle-${g}`, null), par = id => e.patineurs.find(p => p.id === id);
    let Z = null, de = null; const vus = new Set();
    const fin = () => { if (Z) { if (e.t - Z.t > 5) S.longs++; if (Z.n >= 2) S.suite++; Z = null; } };
    for (let k = 0; k < 200000 && !e.match.fini && !e.match.ronde; k++) {
      for (const v of avancer(e, {}, DT)) {
        if (v.type === 'passe') { const s = par(v.qui); de = s && { eq: s.equipe, id: s.id, x: s.x, y: s.y }; }
        if (v.type === 'prise' && de) {
          const s = par(v.qui), a = s && e.equipes[s.equipe].attaque;
          if (s && s.equipe === de.eq && s.id !== de.id && Z && de.x * a > BLEUE && s.x * a > BLEUE && Math.abs(de.y) > 5.5 && Math.abs(s.y) > 5.5 && de.y * s.y > 0) { S.bande++; Z.n++; }
          de = null;
        }
      }
      if (!e.enJeu || e.mej || e.arret) { fin(); continue; }
      S.jeu += DT;
      for (const E of [e.equipes.A, e.equipes.B]) if (E.jeu && E.jeu.donnee && !vus.has(E.jeu)) { vus.add(E.jeu); menes.set(E.jeu.genre, (menes.get(E.jeu.genre) || 0) + 1); }
      const p = e.rondelle.porteur && par(e.rondelle.porteur);
      if (!p) continue;
      const dedans = e.rondelle.x * e.equipes[p.equipe].attaque > BLEUE;
      if (Z && (Z.eq !== p.equipe || !dedans)) fin();
      if (dedans && !Z) Z = { eq: p.equipe, t: e.t, n: 0 };
    }
    fin();
  }
  return { S, menes };
}
function juger(parts) {
  const S = {}, menes = new Map();
  for (const p of parts) {
    for (const [k, v] of Object.entries(p.S)) S[k] = (S[k] || 0) + v;
    for (const [k, v] of p.menes) menes.set(k, (menes.get(k) || 0) + v);
  }
  borne('l\'ordinateur : les relais le long de la bande chez eux (2,5 par match avant)', S.bande / N, 3.2, 14, ' par match');
  borne('… les présences où deux relais ou plus s\'enchaînent (0,2 avant)', S.suite / N, 0.5, 8, ' par match');
  borne('… les jeux qu\'il dessine en entrant (la passe laissée, le frein, l\'une-deux, le filet, la pointe), menés à leur passe', [...menes.values()].reduce((a, b) => a + b, 0) / N, 6, 40, ' par match');
  borne('… les cinq sortent', ['laissee', 'frein', 'unedeux', 'filet', 'pointe'].filter(k => menes.get(k) >= N / 6).length, 5, 5, ` ; ${[...menes].map(x => x.join(' ')).join(', ')}`);
  informer('… les présences de plus de cinq secondes (1,3 avant)', `${(S.longs / N).toFixed(1)} par match`);
}

if (isMainThread) {
  const parts = Array.from({ length: FILS }, (_, fil) => new Promise((ok, non) => new Worker(new URL(import.meta.url), { workerData: fil }).once('message', ok).once('error', non)));
  const toi = avecToi('A'), ordi = avecToi(null);
  borne('tu remontes la bande : un coéquipier descend derrière toi, la passe ouverte un tiers de seconde au moins', toi.relais / toi.essais, 0.6, 1, ` sur ${toi.essais} montées`);
  // la part du temps où tu l'as (JP, 28 déc. 2026, sur carte : « Oui, et j'exige 90 % du temps ») : compté en montées d'une seconde, un vol
  // de rondelle passait pour un coéquipier absent
  borne('… et tant que tu l\'as, un autre tient l\'enclave (86 % du temps avant)', toi.enclave, 0.9, 1);
  // UNE SEULE IA (JP, 27 déc. 2026 : *l'ia de l'équipe joueur et équipe ordi pareils*) : le même porteur, tenu par toi ou par l'ordinateur
  const ecarts = toi.places.flatMap((p, g) => p.map((m, i) => hyp(m[0] - ordi.places[g][i][0], m[1] - ordi.places[g][i][1]))).sort((x, y) => x - y);
  borne('… que tu le tiennes ou que l\'ordinateur le tienne, ses quatre coéquipiers vont à la même place : l\'écart, médiane', ecarts[ecarts.length >> 1], 0, 1.5, ' m');
  const filet = derriereLeFilet();
  borne('tu passes derrière leur filet : tes deux avants se présentent devant', filet.deux, 0.7, 1, ` sur ${filet.essais} fois`);
  borne('pris derrière le filet, il en sort par le côté en deux secondes', filet.sortis, 0.9, 1, ` sur ${filet.essais} fois`);
  juger(await Promise.all(parts));
  verdict('Sur glace : le cycle');
} else parentPort.postMessage(jouer(workerData));
