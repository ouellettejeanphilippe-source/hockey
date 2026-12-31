/*
 * LES QUATRE IDÉES SE VALENT-ELLES (docs/refonte-v49-petit-deck.md ; JP, 30 déc. 2026 : *Six cartes, une idée*). Sans navigateur : des soirs du malin à
 * la bêta, chacun rejoué sur la même graine avec le deck d'office de chaque idée, puis avec la même idée et six cartes d'une autre couleur.
 *   LA COLLECTION  `toutes` (toutes les cartes du jeu), `soir` (celles que la run avait ce soir-là), `depart` (le lot de départ) ;
 *   ON LIT         le taux de victoires, et les buts attendus de plus que l'adversaire (la somme des chances des lancers), trois fois moins bruités.
 *
 *   node scripts/mesure_deck.mjs     # GRAINES=101,102 ; SOIRS=16 ; FOIS=4 ; CARTES=toutes|soir|depart (une minute)
 */
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { preparerAuxCartes } from '../js/run.js';
import { CARTES, IDEES, SITUATIONS_DU_MATCH, deckDOffice, jouerLeMatchACartes } from '../js/combat.js';
import { A_COLLECTIONNER, paquetDeDepart } from '../js/collection.js';
import { chargerOrigines } from '../js/origines.js';

const GRAINES = (process.env.GRAINES || '101,102').split(',').map(Number), SOIRS = Number(process.env.SOIRS || 16), FOIS = Number(process.env.FOIS || 4), QUI = process.env.CARTES || 'toutes';
await chargerOrigines(JSON.parse(fs.readFileSync(new URL('../data/origines.json', import.meta.url), 'utf8')));
const T = {}, venues = {}, choisies = {};
const attendus = (M, h) => M.journal.lancers.reduce((s, l) => s + (l.p ?? (l.but ? 1 : 0)) * (l.cote === h ? 1 : -1), 0);
let clubs = 0;
for (const g of GRAINES) for (const R0 of await soirsDuMalin(g, SOIRS)) for (let n = 0; n < FOIS; n++) {
  const neuf = () => { const P = preparerAuxCartes(rouvrir(R0)); P.graine += `:deck${n}`; P[P.humain].maudites = []; return P; };
  const jouer = (nom, batir) => {
    const P = neuf(), h = P.humain, S = P[h];
    const ai = QUI === 'soir' ? S.paquet.map(x => x.cle) : QUI === 'depart' ? [...Object.keys(paquetDeDepart()), 'mise', 'arret', 'reservoir'] : [...new Set([...A_COLLECTIONNER, ...S.paquet.map(x => x.cle)])];
    const d = batir(P, h, ai); if (!d) return;
    if (n === 0 && nom === 'choix') { for (const c of ['A', 'B']) choisies[P[c].deck.idee] = (choisies[P[c].deck.idee] || 0) + 1; }
    S.deck = { idee: d.idee, cartes: d.cartes.map(x => ({ id: `${h}:${x.cle}`, ...x })) };
    const M = jouerLeMatchACartes(P), o = T[nom] ||= { n: 0, v: 0, d: 0, d2: 0, parties: 0, couleur: 0, cles: {} }, e = attendus(M, h), l = M[h].cartesDuSoir.filter(x => !x.raison);
    o.n++; o.v += M.vainqueur === h; o.d += e; o.d2 += e * e; o.parties += l.length; o.couleur += l.filter(x => CARTES[x.cle].famille === IDEES[d.idee].famille).length;
    for (const x of d.cartes) o.cles[x.cle] = (o.cles[x.cle] || 0) + 1;
    if (nom === 'choix') { clubs += 2; for (const c of ['A', 'B']) for (const A of M.arrets) { const k = Object.keys(SITUATIONS_DU_MATCH).find(q => SITUATIONS_DU_MATCH[q].genres.includes(A.genres[c])); if (k) venues[k] = (venues[k] || 0) + 1; } }
  };
  jouer('choix', (P, h, ai) => deckDOffice(P, h, ai));
  for (const i of Object.keys(IDEES)) {
    jouer(i, (P, h, ai) => deckDOffice(P, h, ai, i));
    jouer(`${i} sans sa couleur`, (P, h, ai) => deckDOffice(P, h, ai.filter(c => CARTES[c].famille !== IDEES[i].famille), i));
  }
}
const pct = o => 100 * o.v / o.n;
for (const [nom, o] of Object.entries(T)) informer(nom, `${pct(o).toFixed(0)} % ± ${(50 / Math.sqrt(o.n)).toFixed(0)} · ${(o.d / o.n).toFixed(2)} ± ${(Math.sqrt(o.d2 / o.n - (o.d / o.n) ** 2) / Math.sqrt(o.n)).toFixed(2)} but · ${(o.parties / o.n).toFixed(1)} cartes parties, ${(o.couleur / o.n).toFixed(1)} de sa couleur · ${Object.entries(o.cles).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, k]) => `${c} ${Math.round(100 * k / o.n)}`).join(' ')}`);
informer('les situations, par club et par match', Object.keys(SITUATIONS_DU_MATCH).map(k => `${k} ${((venues[k] || 0) / clubs).toFixed(1)}`).join(' · '));
informer('l\'idée des clubs, d\'office', Object.entries(choisies).map(([i, n]) => `${i} ${n}`).join(' · '));
fs.writeFileSync(process.env.SORTIE || '/tmp/deck.json', JSON.stringify({ T, venues, clubs }));
const v = Object.keys(IDEES).map(i => T[i].d / T[i].n), ecart = Math.max(...v) - Math.min(...v);
exiger('les quatre idées se tiennent à 0,45 but attendu près', ecart <= 0.45, ecart.toFixed(2));
exiger('chaque idée vaut mieux avec ses cartes qu\'avec celles des autres', Object.keys(IDEES).every(i => T[i].d / T[i].n > T[`${i} sans sa couleur`].d / T[`${i} sans sa couleur`].n), Object.keys(IDEES).map(i => `${i} +${(T[i].d / T[i].n - T[`${i} sans sa couleur`].d / T[`${i} sans sa couleur`].n).toFixed(2)}`).join(' · '));
verdict('Les idées');
