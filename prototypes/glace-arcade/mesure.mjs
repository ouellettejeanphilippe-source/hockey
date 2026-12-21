/*
 * CE QUI FAIT « TROP ARCADE », MESURÉ (V39). JP, 19 déc. 2026 : *sans tomber dans la simulation, je veux quelque chose de
 * moins arcade un peu* ; il a coché les six : le rythme d'aller-retour, les échappées et les tirs, les mises en échec, la
 * rondelle, l'IA, le look. Des matchs de l'IA contre l'IA (js/glace-ia.js, le même bâton que la manette), 3 × 2 min, les
 * clubs égaux de check_possession ; chaque compte est ramené à 60 minutes de jeu et à UN club, comme la LNH le compte.
 *
 *   le rythme      les changements de possession sans arrêt de jeu, par minute ; la durée d'une possession ; son temps en
 *                  zone offensive ; la part des entrées de zone rondelle portée qui finissent en tir en moins de 4 s
 *   les tirs       tentés et au but ; de l'enclave (à moins de 9 m du filet, 4,5 m de l'axe) ; les échappées (le porteur
 *                  passé le centre, personne entre lui et le gardien, le plus près à 3 m dans son dos) ; le % d'arrêts
 *   les échecs     les contacts comptés (`echec`), voulus ou de course ; la part qui renverse (`fort`)
 *   la rondelle    les passes réussies (reprises par un coéquipier) ; les rondelles perdues de la lame (`perdue`) ; les
 *                  retours (un tir des siens dans les 2 s qui suivent un arrêt sans gel, sans arrêt de jeu)
 *   l'IA           la distance de chaque patineur sans la rondelle à son poste de la formation (js/formation.js : la table
 *                  du moment, `attaque`, `defense` ou `libre`, les postes partagés au plus court), le porteur et celui
 *                  qui presse le plus près de la rondelle exclus ; la part du temps à plus de 5 m de son poste
 *
 *   node prototypes/glace-arcade/mesure.mjs        (MATCHS, 12 par défaut ; une minute et demie)
 */
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE, W } from '../../js/physique.js';
import { decisionIA } from '../../js/glace-ia.js';
import { FORMATIONS, postesDe, ROLES } from '../../js/formation.js';

const DT = 1 / 60, N = +(process.env.MATCHS || 12), GRAINE = process.env.GRAINE || 'arcade';
const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

// les unités de zone de js/glace-ia.js (`enUnites`, `enMetres`)
const ZONE_P = LIGNE_BUT - BLEUE;
const enUnites = v => { const m = Math.abs(v); return Math.sign(v) * (m <= BLEUE ? m / BLEUE * 0.5 : 0.5 + (m - BLEUE) / ZONE_P); };
const enMetres = z => { const m = Math.abs(z); return Math.sign(z) * (m <= 0.5 ? m * 2 * BLEUE : BLEUE + (m - 0.5) * ZONE_P); };
const PERMS = (n => { const out = []; const go = (a, r) => { if (!r.length) out.push(a); r.forEach((x, i) => go([...a, x], [...r.slice(0, i), ...r.slice(i + 1)])); }; go([], [...Array(n).keys()]); return out; })(5);

const S = { jeu: 0, chgt: 0, poss: [], tentes: 0, enclave: 0, auBut: 0, buts: 0, arrets: 0, echappees: 0, echecs: 0, forts: 0, voulus: 0, fortsVoulus: 0,
  passes: 0, passesOk: 0, perdues: 0, retours: 0, entrees: 0, entreesTir: 0, dist: [], loin: 0, distN: 0 };
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `${GRAINE}-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  const par = id => e.patineurs.find(p => p.id === id);
  let P = null, avantU = null, derniereArret = -9, passe = null, entree = null, echappeeIci = false, k = 0, tEch = 0;
  while (!e.match.fini && k < 120 * 60 * 20) {
    k++;
    const ev = avancer(e, {}, DT);
    for (const v of ev) {
      if (v.type === 'but') { S.buts++; S.auBut++; }
      if (v.type === 'arret') { S.arrets++; S.auBut++; if (!v.gele) derniereArret = e.t; }
      if (v.type === 'echec') { S.echecs++; if (v.fort) S.forts++; if (v.voulue) { S.voulus++; if (v.fort) S.fortsVoulus++; } }
      if (v.type === 'perdue') S.perdues++;
      if (v.type === 'passe') { S.passes++; passe = par(v.qui) && par(v.qui).equipe; }
      if (v.type === 'tir' && !v.fond) {
        const s = par(v.qui); if (!s) continue;
        S.tentes++;
        const a = e.equipes[s.equipe].attaque, d = hyp(a * LIGNE_BUT - s.x, s.y);
        if (d < 9 && Math.abs(s.y) < 4.5) S.enclave++;
        if (e.t - derniereArret < 2) S.retours++;
        if (entree && entree.eq === s.equipe && e.t - entree.t < 4) { S.entreesTir++; entree = null; }
      }
      if (v.type === 'prise') {
        const s = par(v.qui); if (!s) continue;
        if (passe) { if (passe === s.equipe) S.passesOk++; passe = null; }
        if (P && P.eq !== s.equipe) { S.chgt++; P.duree = e.t - P.t; S.poss.push(P); P = null; }
        if (!P) { P = { eq: s.equipe, t: e.t, oz: 0 }; echappeeIci = false; }
      }
      if (['but', 'gel', 'horsjeu', 'degagement', 'vitre', 'punition', 'periode', 'fin', 'butRefuse'].includes(v.type)) {
        if (P) { P.duree = e.t - P.t; S.poss.push(P); P = null; }
        passe = null; entree = null;
      }
    }
    if (!e.enJeu || e.mej || e.arret || e.match.ronde) { avantU = null; continue; }
    S.jeu += DT;
    const R = e.rondelle, porteur = R.porteur ? par(R.porteur) : null;
    if (P) {
      const a = e.equipes[P.eq].attaque, u = R.x * a;
      if (u > BLEUE) P.oz += DT;
      if (porteur && porteur.equipe === P.eq && avantU !== null && avantU <= BLEUE && u > BLEUE) { S.entrees++; entree = { eq: P.eq, t: e.t }; }
      if (porteur && porteur.equipe === P.eq && !echappeeIci && porteur.x * a > 0 && porteur.x * a < LIGNE_BUT - 3) {
        const adv = surGlace(e, P.eq === 'A' ? 'B' : 'A');
        if (!adv.some(o => o.x * a > porteur.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - porteur.x, o.y - porteur.y))) > 3) { echappeeIci = true; S.echappees++; }
      }
      avantU = u;
    }
    // l'IA à son poste, quatre fois par seconde
    if ((tEch += DT) < 0.25) continue;
    tEch = 0;
    for (const eq of ['A', 'B']) {
      const a = e.equipes[eq].attaque, miens = surGlace(e, eq);
      if (miens.length !== 5) continue;
      const genre = !porteur ? 'libre' : porteur.equipe === eq ? 'attaque' : 'defense';
      const Pz = postesDe(FORMATIONS[genre], enUnites(R.x * a), clamp(R.y * a / (W / 2), -1, 1));
      const postes = ROLES.map(r => ({ x: a * enMetres(Pz[r].u), y: a * Pz[r].c * (W / 2) }));
      const presse = miens.slice().sort((p, q) => hyp(p.x - R.x, p.y - R.y) - hyp(q.x - R.x, q.y - R.y))[0];
      const sans = miens.filter(m => m !== porteur && m !== presse);
      // partage au plus court : chaque patineur à un poste, le total minimal (le porteur et le presseur tiennent les autres)
      let mieux = null;
      for (const perm of PERMS) {
        let t = 0;
        for (let i = 0; i < sans.length; i++) t += hyp(sans[i].x - postes[perm[i]].x, sans[i].y - postes[perm[i]].y);
        if (!mieux || t < mieux.t) mieux = { t, perm };
      }
      sans.forEach((m, i) => { const d = hyp(m.x - postes[mieux.perm[i]].x, m.y - postes[mieux.perm[i]].y); S.dist.push(d); S.distN++; if (d > 5) S.loin++; });
    }
  }
}

const par60 = x => x / (S.jeu / 60) * 60 / 2;   // par club et par 60 minutes de jeu
const f1 = x => (Math.round(x * 10) / 10).toLocaleString('fr-CA'), pc = x => `${Math.round(100 * x)} %`;
const med = xs => { const t = xs.slice().sort((p, q) => p - q); return t.length ? t[Math.floor(t.length / 2)] : 0; };
const poss = S.poss.filter(p => p.duree > 0.05);
console.log([
  `${N} matchs de l'IA contre l'IA, 3 × 2 min (${f1(S.jeu / 60)} min de jeu), graines ${GRAINE}-0 à ${N - 1}`,
  '',
  '| Ce qu\'on mesure | Sur glace aujourd\'hui |',
  '|---|---|',
  `| changements de possession sans arrêt, par minute de jeu | ${f1(S.chgt / (S.jeu / 60))} |`,
  `| une possession : durée moyenne, médiane | ${f1(poss.reduce((t, p) => t + p.duree, 0) / poss.length)} s, ${f1(med(poss.map(p => p.duree)))} s |`,
  `| . son temps en zone offensive, en moyenne | ${f1(poss.reduce((t, p) => t + p.oz, 0) / poss.length)} s |`,
  `| entrées de zone rondelle portée, par club et 60 min ; tir en moins de 4 s | ${f1(par60(S.entrees))} ; ${pc(S.entreesTir / Math.max(1, S.entrees))} |`,
  `| tirs tentés, par club et 60 min | ${f1(par60(S.tentes))} |`,
  `| tirs au but, par club et 60 min | ${f1(par60(S.auBut))} |`,
  `| buts, par club et 60 min ; % d'arrêts | ${f1(par60(S.buts))} ; ${(S.arrets / Math.max(1, S.auBut)).toFixed(3).replace('0.', ',')} |`,
  `| tirs tentés de l'enclave | ${pc(S.enclave / Math.max(1, S.tentes))} |`,
  `| échappées, par club et 60 min | ${f1(par60(S.echappees))} |`,
  `| retours (un tir dans les 2 s d'un arrêt sans gel) | ${pc(S.retours / Math.max(1, S.tentes))} des tirs tentés |`,
  `| mises en échec (contacts comptés), par club et 60 min ; qui renversent | ${f1(par60(S.echecs))} ; ${pc(S.forts / Math.max(1, S.echecs))} |`,
  `| . dont voulues (le bouton d'élan) ; qui renversent | ${f1(par60(S.voulus))} ; ${pc(S.fortsVoulus / Math.max(1, S.voulus))} |`,
  `| passes, par club et 60 min ; réussies | ${f1(par60(S.passes))} ; ${pc(S.passesOk / Math.max(1, S.passes))} |`,
  `| rondelles perdues de la lame, par club et 60 min | ${f1(par60(S.perdues))} |`,
  `| l'IA : distance à son poste, médiane ; plus de 5 m | ${f1(med(S.dist))} m ; ${pc(S.loin / Math.max(1, S.distN))} du temps |`,
].join('\n'));
