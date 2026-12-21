/*
 * SUR GLACE - LA DN EN DÉSAVANTAGE, UNE PUNITION À LA FOIS (le lot 5 ; JP, 21 déc. 2026, sur carte : *L'ordinateur place selon la
 * DN*). Deux clubs de 10 partout, l'IA des deux côtés ; le centre de B au cachot dès la mise en jeu du début, une mineure
 * (`mineure`, 24 s de jeu en périodes de 2 min) ; on joue jusqu'à la fin de la punition. Le désavantage de B, sur 20, de deux
 * façons séparées :
 *
 *   phys   son `dn` de js/physique.js (le harpon, la passe coupée, la portée du bâton, la largeur du corps : #639) ;
 *   ia     ce que l'IA lit (`cotes.dn`, js/glace-ia.js : sa DN tient lieu de sa Défense en désavantage).
 *
 * Les mêmes graines dans chaque cas. On lit les avantages réussis (A marque pendant la punition), les buts de B en désavantage,
 * les tirs de A et ceux de l'enclave.
 *
 *   node scripts/mesure_ia_dn.mjs     (PUNITIONS 1500 ; CAS=phys20-ia10,phys1-ia10,... ; PARTIE=0/2 ; SORTIE=f.json, RELIRE=a.json,b.json)
 */
import fs from 'node:fs';
import { informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, mineure, LIGNE_BUT } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const N = +(process.env.PUNITIONS || 1500), PAS = 1 / 120;
const CAS = (process.env.CAS || 'phys10-ia10,phys20-ia10,phys1-ia10,phys20-ia20,phys1-ia1').split(',');
const [ici, parts] = (process.env.PARTIE || '0/1').split('/').map(Number);
const club = (tag, k0, p) => ({ nom: tag, tag, patineurs: [
  ...['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + i, nom: `${tag} ${poste}`, poste, ligne: 0, p: p() })),
  ...[0, 1].map(i => ({ id: k0 + 20 + i, nom: `${tag} D${i}`, poste: 'D', ligne: 0, p: p() })),
], gardien: { nom: `${tag} G`, p: parametresDuGardien() } });

function punition(cas, k) {
  const [, phys, ia] = cas.match(/phys(\d+)-ia(\d+)/).map(Number);
  const pB = () => { const p = parametresDuPatineur({ desavantage: phys }); return { ...p, cotes: { ...p.cotes, dn: ia } }; };
  const e = nouveauMatch({ graine: `dn-${k}`, A: club('AAA', 100, () => parametresDuPatineur()), B: club('BBB', 200, pB), periode: 120, humain: null, ia: decisionIA });
  const M = e.match, puni = e.patineurs.find(s => s.equipe === 'B' && s.poste === 'C'), duree = mineure(M);
  M.penalites.push({ id: puni.id, equipe: 'B', genre: 'accrochage', reste: duree, avantage: duree });
  Object.assign(puni, { surGlace: false, boxe: true, x: 3, y: -20, vx: 0, vy: 0 });
  const r = { reussi: 0, contre: 0, tirs: 0, enclave: 0 };
  const a = e.equipes.A.attaque;
  for (let i = 0; i < (duree + 20) / PAS && M.penalites.some(p => p.equipe === 'B' && p.avantage > 0) && !M.fini; i++) {
    for (const v of avancer(e, {}, PAS)) {
      if (v.type === 'but' && v.equipe === 'A') r.reussi = 1;
      if (v.type === 'but' && v.equipe === 'B') r.contre = 1;
      if (v.type === 'tir' && !v.fond) { const t = e.patineurs.find(s => s.id === v.qui); if (t && t.equipe === 'A') { r.tirs++; if (Math.hypot(a * LIGNE_BUT - t.x, t.y) < 9 && Math.abs(t.y) < 4.5) r.enclave++; } }
    }
    if (r.reussi) break;
  }
  return r;
}

let C = {};
if (process.env.RELIRE) {
  for (const f of process.env.RELIRE.split(',')) for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')))) {
    if (!C[k]) C[k] = { n: 0, reussi: 0, contre: 0, tirs: 0, enclave: 0 };
    for (const q of Object.keys(C[k])) C[k][q] += v[q];
  }
} else {
  for (const cas of CAS) {
    const c = C[cas] = { n: 0, reussi: 0, contre: 0, tirs: 0, enclave: 0 };
    for (let k = ici; k < N; k += parts) { const r = punition(cas, k); c.n++; for (const q of ['reussi', 'contre', 'tirs', 'enclave']) c[q] += r[q]; }
  }
  if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(C));
}
const pc = (a, n) => `${(100 * a / Math.max(1, n)).toFixed(1).replace('.', ',')} %`, f2 = x => x.toFixed(2).replace('.', ',');
for (const [cas, c] of Object.entries(C)) informer(`${cas} : ${c.n} punitions, avantages réussis ; buts de B en désavantage ; tirs de A, dont de l'enclave, par punition`,
  `${pc(c.reussi, c.n)} (${c.reussi}) ; ${c.contre} ; ${f2(c.tirs / c.n)}, ${f2(c.enclave / c.n)}`);
verdict('Sur glace - la DN en désavantage');
