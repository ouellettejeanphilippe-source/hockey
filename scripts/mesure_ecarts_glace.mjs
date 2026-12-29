/*
 * LES ÉCARTS DE JEU ENTRE LES JOUEURS, À SUR GLACE (JP, 19 déc. 2026 : *je veux que les joueurs feelent et jouent
 * différemment selon leurs stats*). Sur les patineurs alignés de quelques saisons (les 13 de chaque club jouable), les
 * cotes sur 20 que le moteur lit (`lireLeJoueur`), puis ce qu'elles font, mesuré dans le moteur (js/physique.js), du
 * plus faible (le 5e centile) au plus fort (le 95e) d'une même saison :
 *
 *   le patin      la pointe, le départ (0 à 95 % de sa pointe), 30 m lancé de l'arrêt, repartir à 180°
 *   le tir        sa vitesse, son écart (en part de la largeur du filet)
 *   la passe      son écart
 *   le corps      sa masse, son équilibre : ce qu'il faut d'élan pour le renverser
 *   la défense    sa cote Défense (le harpon)
 *
 * Mesure seulement, sans verdict : `node scripts/mesure_ecarts_glace.mjs [saison…]` (une demi-minute).
 */
import { shard } from './lib/shards.mjs';
import { copieDeJoueur } from '../js/sim.js';
import { estD } from '../js/util.js';
import { alignementDeGlace, lireLAlignement } from '../js/cotes-sur-100.js';
import * as PH from '../js/physique.js';
import { nouvelleGlace, avancer, parametresDuPatineur, PATIN, BATON, VISEE } from '../js/physique.js';
// `REGLE` : des constantes du moteur essayées sans toucher au code, en JSON ({ "PATIN": { "ecart": 0.16 } })
for (const [k, v] of Object.entries(JSON.parse(process.env.REGLE || '{}'))) Object.assign(PH[k], v);

const saisons = process.argv.slice(2).length ? process.argv.slice(2) : ['1979-80', '1993-94', '2023-24'];
const jouable = pool => pool.filter(p => p.p === 'F').length >= 9 && pool.filter(estD).length >= 4 && pool.some(p => p.p === 'G');
const q = (v, f) => { const b = v.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(f * b.length))]; };
const PAS = 1 / 120;

/* Le patin d'un paramètre : seul sur la glace, poussé droit devant. */
function patin(p) {
  const e = nouvelleGlace('ecarts'), [toi, plot] = e.patineurs;
  plot.surGlace = false; plot.x = 99; e.gardiens.forEach(g => { g.x = 99; }); e.rondelle.x = 40; e.rondelle.y = 12;
  Object.assign(toi, { p, x: -20, y: 0, vx: 0, vy: 0, cap: 0, jambes: 100, souffle: 100 });
  const pousse = a => avancer(e, { toi: { x: Math.cos(a), y: Math.sin(a) } }, PAS);
  let t = 0, t95 = null, t30 = null;
  while (t < 8 && (t95 == null || t30 == null)) { pousse(0); t += PAS; if (t95 == null && toi.vx >= 0.95 * p.vMax) t95 = t; if (t30 == null && toi.x >= 10) t30 = t; }
  while (toi.vx < 0.97 * p.vMax && t < 12) { pousse(0); t += PAS; }
  let r = 0; while (toi.vx > -5 && r < 5) { pousse(Math.PI); r += PAS; }   // repartir à 5 m/s dans l'autre sens
  return { vMax: p.vMax, t95, t30, r180: r };
}

const lignes = [];
for (const s of saisons) {
  const e = shard(s), P = [];
  for (const pool of Object.values(e.byTeam)) {
    if (!jouable(pool)) continue;
    const lu = lireLAlignement(alignementDeGlace(pool.map(copieDeJoueur)), e.players);
    for (const j of [...lu.trios.flat(), ...lu.paires.flat()]) P.push(j);
  }
  const par = P.map(j => ({ j, p: parametresDuPatineur(j) }));
  const v = k => par.map(x => x.p[k]);
  const lent = par.reduce((a, b) => (a.p.vMax <= b.p.vMax ? a : b)), vite = par.reduce((a, b) => (a.p.vMax >= b.p.vMax ? a : b));
  const P5 = par.slice().sort((a, b) => a.p.vMax - b.p.vMax)[Math.floor(0.05 * par.length)], P95 = par.slice().sort((a, b) => a.p.vMax - b.p.vMax)[Math.floor(0.95 * par.length)];
  const [mL, mV, m5, m95] = [lent, vite, P5, P95].map(x => patin(x.p));
  const pc = (a, b) => `${((b / a - 1) * 100).toFixed(0)} %`;
  const tir = v('tir').map(x => x * BATON.tirMax * 3.6), etTir = v('precision').map(x => x * VISEE.etale * 100), etPasse = v('passe');
  const seuil = par.map(x => Math.sqrt(x.p.masse / PATIN.masse) * x.p.equilibre);   // le seuil d'élan d'une chute, relatif (`renverse`)
  lignes.push(`\n${s} : ${par.length} patineurs alignés, ${par.filter(x => (x.j.traits || []).some(t => t.cle === 'VITESSE')).length} avec le trait Vitesse`);
  lignes.push(`  cotes (5e–95e centile) : générale ${q(par.map(x => x.j.cote), 0.05)}–${q(par.map(x => x.j.cote), 0.95)}, Tir ${q(par.map(x => x.j.tir), 0.05)}–${q(par.map(x => x.j.tir), 0.95)}, Jeu ${q(par.map(x => x.j.jeu), 0.05)}–${q(par.map(x => x.j.jeu), 0.95)}, Défense ${q(par.map(x => x.j.defense), 0.05)}–${q(par.map(x => x.j.defense), 0.95)}, Robustesse ${q(par.map(x => x.j.robustesse), 0.05)}–${q(par.map(x => x.j.robustesse), 0.95)}`);
  lignes.push(`  la pointe : ${(m5.vMax * 3.6).toFixed(1)} → ${(m95.vMax * 3.6).toFixed(1)} km/h (+${pc(m5.vMax, m95.vMax)}) ; extrêmes ${(mL.vMax * 3.6).toFixed(1)} → ${(mV.vMax * 3.6).toFixed(1)} km/h (×${(mV.vMax / mL.vMax).toFixed(2)} ; NHL 94 : ×1,21 dans un match)`);
  lignes.push(`  le départ, 95 % de la pointe : ${m5.t95.toFixed(2)} → ${m95.t95.toFixed(2)} s ; 30 m de l'arrêt : ${m5.t30.toFixed(2)} → ${m95.t30.toFixed(2)} s (${pc(m95.t30, m5.t30)} de temps en plus pour le lent) ; repartir à 180° : ${m5.r180.toFixed(2)} → ${m95.r180.toFixed(2)} s`);
  lignes.push(`  le tir (frappé chargé) : ${q(tir, 0.05).toFixed(0)} → ${q(tir, 0.95).toFixed(0)} km/h (+${pc(q(tir, 0.05), q(tir, 0.95))} ; NHL 94 : ×1,77) ; son écart ${q(etTir, 0.95).toFixed(1)} → ${q(etTir, 0.05).toFixed(1)} % de la largeur du filet`);
  lignes.push(`  la passe : son écart ×${q(etPasse, 0.95).toFixed(2)} → ×${q(etPasse, 0.05).toFixed(2)} (×${(q(etPasse, 0.95) / q(etPasse, 0.05)).toFixed(2)} entre le pire et le meilleur passeur) ; sa vitesse : la même pour tous`);
  lignes.push(`  le corps : ${q(v('masse'), 0.05).toFixed(0)} → ${q(v('masse'), 0.95).toFixed(0)} kg ; l'élan qu'il faut pour le renverser ×${q(seuil, 0.05).toFixed(2)} → ×${q(seuil, 0.95).toFixed(2)} (+${pc(q(seuil, 0.05), q(seuil, 0.95))})`);
  lignes.push(`  le harpon (Défense / 20) : ${q(v('defense'), 0.05).toFixed(2)} → ${q(v('defense'), 0.95).toFixed(2)}`);
}
// les profils, à cote égale (10) : le léger et le lourd, le patineur au trait Vitesse, le sniper et le tireur ordinaire
const profil = (nom, o) => { const p = parametresDuPatineur({ cote: 10, ...o }), m = patin(p); return `${nom} ${(p.vMax * 3.6).toFixed(1)} km/h, 30 m en ${m.t30.toFixed(2)} s, tir ${(p.tir * BATON.tirMax * 3.6).toFixed(0)} km/h écart ${(p.precision * VISEE.etale * 100).toFixed(0)} %`; };
lignes.push('\nà cote générale égale (10) :', '  ' + profil('léger (170 lb) :', { poidsLb: 170 }), '  ' + profil('lourd (230 lb) :', { poidsLb: 230 }), '  ' + profil('trait Vitesse :', { traits: [{ cle: 'VITESSE', g: 'F', force: 1 }] }), '  ' + profil('sniper (Tir 19) :', { tir: 19 }), '  ' + profil('Tir 8 :', { tir: 8 }));
console.log(lignes.join('\n'));
