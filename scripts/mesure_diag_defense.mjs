/*
 * SUR GLACE - POURQUOI UN DÉFENSEUR RAPIDE, ROBUSTE OU DÉFENSIF NE GAGNE PAS (JP, 23 déc. 2026 ; C2, la défense). scripts/
 * mesure_cotes_glace.mjs l'a mesuré : six défenseurs à 20 contre six à 4, les autres cotes à 10, l'IA contre l'IA — Vitesse −1,4
 * but par match, Robustesse −1,0, Défense −0,1. Ici, les mêmes clubs, une cote à la fois, et ce que chaque club fait :
 *
 *   les punitions     par genre (la rudesse après le sifflet, l'accrochage…), et les buts contre en désavantage ;
 *   les buts contre   à forces égales ;
 *   l'enclave         les tirs accordés de l'enclave (à 9 m du filet au plus, à 4,5 m de l'axe), par match ;
 *   les défenseurs    l'adversaire porteur dans sa moitié ou en zone neutre : la profondeur moyenne du dernier défenseur
 *                     (m entre lui et le porteur, vers son filet ; négatif : le porteur l'a passé), la part du temps où un
 *                     défenseur est le plus près du porteur (il chasse), sa vitesse moyenne ;
 *   la rondelle       les passes coupées par ses défenseurs, leurs harpons réussis, par match ;
 *   les sifflets      ses hors-jeu (dont ceux d'un défenseur) et ses dégagements refusés, par match.
 *
 *   node scripts/mesure_diag_defense.mjs     (MATCHS 16 ; COTES=cote,robustesse,defense ; environ 5 s par match)
 */
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, surGlace, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const GRAINE = process.env.GRAINE || 'cotes';   // GRAINE=neuves : d'autres matchs que mesure_cotes_glace
const MATCHS = +(process.env.MATCHS || 16), DT = 1 / 60, hyp = Math.hypot;
const COTES = (process.env.COTES || 'cote,robustesse,defense').split(',');
const DONNE = { vMax: 'cote', accel: 'cote', equilibre: 'robustesse', robuste: 'robustesse' };
const BASE = { cote: 10, tir: 10, jeu: 10, defense: 10, robustesse: 10, finition: 10, creation: 10, coups: 10, fo: 3 };
function club(tag, k0, cle, n) {
  // `p.<champ>` (COTES=p.vMax,p.equilibre) : un seul paramètre du moteur, celui d'un défenseur à `n` dans la cote qui le donne
  // (DONNE), le reste d'un 10 - pour séparer ce qu'une cote fait en plusieurs morceaux
  const p = g => {
    if (!cle.startsWith('p.')) return parametresDuPatineur({ ...BASE, ...(g === 'D' ? { [cle]: n } : {}) });
    const q = parametresDuPatineur(BASE), k = cle.slice(2);
    if (g === 'D') q[k] = parametresDuPatineur({ ...BASE, [DONNE[k]]: n })[k];
    return q;
  };
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2, 3].flatMap(l => ['AG', 'C', 'AD'].map((ps, i) => ({ id: k0 + l * 3 + i, nom: `${tag}${ps}${l}`, poste: ps, ligne: l, p: p('F') }))),
    ...[0, 1, 2].flatMap(l => [0, 1].map(i => ({ id: k0 + 40 + l * 2 + i, nom: `${tag}D${l}${i}`, poste: 'D', ligne: l, p: p('D') }))),
  ], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } };
}
const vide = () => ({ buts: 0, contreEgal: 0, contreDN: 0, punitions: {}, enclave: 0, prof: 0, profN: 0, chasse: 0, chasseN: 0, vD: 0, coupees: 0, harpons: 0, hj: 0, hjD: 0, degag: 0 });

for (const cle of COTES) {
  const S = { fort: vide(), faible: vide() };
  for (let m = 0; m < MATCHS; m++) {
    const inv = m % 2 === 1, F = club('FOR', 100, cle, 20), f = club('FAI', 300, cle, 4);
    const e = nouveauMatch({ graine: `${GRAINE}-${m}`, A: inv ? f : F, B: inv ? F : f, periode: 120, humain: null, ia: decisionIA });
    const qui = eq => ((eq === 'A') !== inv ? 'fort' : 'faible'), autre = eq => (eq === 'A' ? 'B' : 'A');
    const idsD = new Map(e.patineurs.filter(s => s.poste === 'D').map(s => [s.id, s.equipe]));
    let k = 0, t = 0, enRoute = null;   // enRoute : le club du passeur, tant que la passe roule
    while (!e.match.fini && k++ < 120 * 60 * 20) {
      const ev = avancer(e, {}, DT); t += DT;
      for (const x of ev) {
        if (x.type === 'but' && x.equipe) {
          const contre = qui(autre(x.equipe)), dn = surGlace(e, autre(x.equipe)).length < surGlace(e, x.equipe).length;
          S[qui(x.equipe)].buts++; S[contre][dn ? 'contreDN' : 'contreEgal']++;
        }
        if (x.type === 'punition' && x.equipe) { const P = S[qui(x.equipe)].punitions; P[x.genre] = (P[x.genre] || 0) + 1; }
        if (x.type === 'tir' && x.qui != null) {
          const s = e.patineurs.find(q => q.id === x.qui);
          if (s) { const sg = e.equipes[s.equipe].attaque; if ((sg * LIGNE_BUT - s.x) * sg < 9 && Math.abs(s.y) < 4.5) S[qui(autre(s.equipe))].enclave++; }
        }
        if (x.type === 'horsjeu' && x.equipe) { const T = S[qui(x.equipe)]; T.hj++; if (idsD.has(x.qui)) T.hjD++; }
        if (x.type === 'degagement' && x.equipe) S[qui(x.equipe)].degag++;
        if (x.type === 'harpon' && idsD.has(x.qui)) S[qui(idsD.get(x.qui))].harpons++;
      }
      // la passe coupée : aucun événement à elle ; une passe en route, puis un porteur de l'autre club
      { const R = e.rondelle;
        if (R.porteur != null && enRoute && idsD.has(R.porteur) && idsD.get(R.porteur) !== enRoute) S[qui(idsD.get(R.porteur))].coupees++;
        enRoute = R.porteur == null && R.passeVers && R.passeDe ? (e.patineurs.find(q => q.id === R.passeDe) || {}).equipe || null : (R.porteur == null ? enRoute : null); }
      if (k % 30 !== 0) continue;
      const R = e.rondelle, p = R.porteur != null ? e.patineurs.find(q => q.id === R.porteur) : null;
      if (!p) continue;
      const def = autre(p.equipe), a = e.equipes[def].attaque, u = x => a * x;   // + : vers leur filet, pour le club qui défend
      if (u(p.x) < -BLEUE) continue;   // le porteur déjà dans notre zone : on juge la montée
      const D = surGlace(e, def).filter(s => s.poste === 'D');
      if (!D.length) continue;
      const dernier = D.reduce((x, y) => (u(x.x) < u(y.x) ? x : y));
      const T = S[qui(def)];
      T.prof += u(p.x) - u(dernier.x); T.profN++;
      const tous = surGlace(e, def), proche = tous.reduce((x, y) => (hyp(x.x - p.x, x.y - p.y) < hyp(y.x - p.x, y.y - p.y) ? x : y));
      T.chasse += proche.poste === 'D' ? 1 : 0; T.chasseN++;
      T.vD += D.reduce((s, q) => s + hyp(q.vx, q.vy), 0) / D.length;
    }
  }
  const n = MATCHS, l = (nom, T) => `${nom} : buts ${(T.buts / n).toFixed(2)} ; contre ${(T.contreEgal / n).toFixed(2)} à forces égales, ${(T.contreDN / n).toFixed(2)} en désavantage ; punitions ${JSON.stringify(Object.fromEntries(Object.entries(T.punitions).map(([g, v]) => [g, +(v / n).toFixed(2)])))} ; enclave accordée ${(T.enclave / n).toFixed(1)} ; profondeur du dernier D ${(T.prof / Math.max(1, T.profN)).toFixed(1)} m ; un D chasse ${Math.round(100 * T.chasse / Math.max(1, T.chasseN))} % ; vitesse des D ${(T.vD / Math.max(1, T.profN)).toFixed(1)} m/s ; passes coupées par ses D ${(T.coupees / n).toFixed(1)}, harpons ${(T.harpons / n).toFixed(1)} ; hors-jeu ${(T.hj / n).toFixed(2)} (par un D ${(T.hjD / n).toFixed(2)}) ; dégagements ${(T.degag / n).toFixed(2)}`;
  console.log(`## les défenseurs, ${cle} 20 contre 4 (${n} matchs)`);
  console.log('  ' + l('à 20', S.fort)); console.log('  ' + l('à 4 ', S.faible));
}
