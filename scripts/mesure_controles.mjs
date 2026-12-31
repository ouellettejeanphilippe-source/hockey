/*
 * LES CONTRÔLES SE VALENT-ILS ? (JP, 31 déc. 2026 : *faire que tous les modes de contrôles se valent*). La même tête, cinq mains
 * (scripts/lib/mains_glace.mjs), les mêmes matchs contre l'ordinateur, à Normale et au rythme Posé, trois fils.
 *   MATCHS=48 DEBUT=0 MODES=deux,une node scripts/mesure_controles.mjs      (environ deux secondes par match et par mode ; hors CI)
 * Sous 48 matchs par mode, l'écart de buts n'est que du bruit (± 0,3 but par mode).
 */
import { fork } from 'node:child_process';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { MODES, jouerAvec } from './lib/mains_glace.mjs';
import { nouveauMatch, avancer, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, informer, verdict } from './verdict.mjs';

const N = +(process.env.MATCHS || 48), D = +(process.env.DEBUT || 0), modes = process.env.MODES ? process.env.MODES.split(',') : MODES, DT = 1 / 60, RYTHME = 0.88;
const PAIRES = [['2021-22', 'PIT', '1998-99', 'DAL'], ['1998-99', 'DAL', '2021-22', 'PIT'], ['1984-85', 'EDM', '1976-77', 'MTL'], ['1976-77', 'MTL', '1984-85', 'EDM'], ['1992-93', 'PIT', '1993-94', 'NYR'], ['1993-94', 'NYR', '1992-93', 'PIT'], ['2009-10', 'CHI', '2006-07', 'ANA'], ['2006-07', 'ANA', '2009-10', 'CHI']];
const club = (s, t) => { const e = shard(s); return clubDeGlace(t, e.byTeam[t], e.players); };
function jouer(debut, n) { for (let g = debut; g < debut + n; g++) for (const mode of modes) {
  const [s1, t1, s2, t2] = PAIRES[g % PAIRES.length];
  const e = nouveauMatch({ graine: `c${g}`, A: club(s1, t1), B: club(s2, t2), periode: 120, humain: 'A', ia: decisionIA });
  const main = jouerAvec(mode, e, `h${g}`), l = { mode, g, bp: 0, bc: 0, tirs: 0, contre: 0, passes: 0, passesOk: 0, harpons: 0, vols: 0, elans: 0, touche: 0, renverse: 0, refus: 0, feintes: 0, pun: 0, zone: 0, poss: 0, mejG: 0, mej: 0 };
  let passe = false, sienne = null, coup = -9;
  for (let i = 0; i < 60 * 2400 && !e.match.fini; i++) {
    const t0 = e.t, ctl0 = e.controles.A, en = main.image(DT), ev = avancer(e, en, DT * RYTHME);
    if (e.t !== t0) main.vu();
    if (e.match.ronde || e.match.fusillade) continue;
    for (const v of ev) {
      const s = v.qui != null && e.patineurs.find(p => p.id === v.qui), moi = s && (s.id === e.controles.A || s.id === ctl0), nous = s && s.equipe === 'A';
      if (v.type === 'but') { if (v.equipe === 'A') l.bp++; else if (v.equipe) l.bc++; }
      if (v.type === 'tir' && !v.fond) { if (nous) l.tirs++; else l.contre++; }
      if (v.type === 'passe') { passe = nous; if (nous) l.passes++; }
      if (v.type === 'prise') { if (nous && passe) l.passesOk++; passe = false; if (nous && sienne === 'B' && (e.t - coup < 1)) l.vols++; if (s) sienne = s.equipe; }
      if (moi && nous) { if (v.type === 'harpon') { l.harpons++; if (v.ok) { l.vols++; } } if (v.type === 'leve' && v.ok) l.vols++; if (v.type === 'elan') l.elans++; if (v.type === 'echec' && v.voulue) { l.touche++; coup = e.t; if (v.fort) l.renverse++; } if (v.type === 'refus') l.refus++; if (v.type === 'feinte') l.feintes++; if (v.type === 'punition') l.pun++; }
      if (v.type === 'mej' && v.equipe) { l.mej++; if (v.equipe === 'A') l.mejG++; }
    }
    const p = e.rondelle.porteur && e.patineurs.find(s => s.id === e.rondelle.porteur);
    if (p && p.equipe === 'A') { l.poss += DT; if (p.x * e.equipes.A.attaque > BLEUE) l.zone += DT; }
  }
  process.send(l);
} }

if (process.send) { const [d, n] = process.argv.slice(2).map(Number); jouer(d, n); process.disconnect(); }
else {
  const L = [], FILS = 3, codes = await Promise.all(Array.from({ length: FILS }, (_, k) => new Promise(fini => { const a = Math.floor(k * N / FILS), b = Math.floor((k + 1) * N / FILS); fork(new URL(import.meta.url), [D + a, b - a]).on('message', l => L.push(l)).on('exit', fini); })));
  exiger('tous les matchs se jouent', codes.every(c => c === 0) && L.length === N * modes.length, `${L.length} matchs`);
  const f = x => x.toFixed(1).replace('.', ','), moy = (m, lire) => { const l = L.filter(x => x.mode === m); return l.reduce((t, x) => t + lire(x), 0) / Math.max(1, l.length); };
  const ecarts = modes.map(m => moy(m, l => l.bp - l.bc));
  for (const m of modes) informer(m, `buts ${f(moy(m, l => l.bp))} à ${f(moy(m, l => l.bc))} ; tirs ${f(moy(m, l => l.tirs))} à ${f(moy(m, l => l.contre))} ; passes ${f(moy(m, l => l.passes))} ; vols ${f(moy(m, l => l.vols))} ; échecs qui touchent ${f(moy(m, l => l.touche))} ; feintes ${f(moy(m, l => l.feintes))} ; zone ${f(moy(m, l => l.zone))} s`);
  exiger('d\'un mode à l\'autre, l\'écart de buts par match tient à moins de 0,8 (1,0 avant le 31 déc. 2026)', Math.max(...ecarts) - Math.min(...ecarts) < 0.8, ecarts.map((x, i) => `${modes[i]} ${f(x)}`).join(' · '));
  verdict('Sur glace : les cinq façons de jouer se valent');
}
