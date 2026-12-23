/*
 * SUR GLACE - LES LEÇONS SE RÉUSSISSENT PAR LE GESTE (21 déc. 2026 ; JP : *leçons à l'entraînement + rappel*). Chaque leçon
 * (js/glace-lecons.js) est rejouée dans le vrai moteur, deux fois :
 *
 *   un robot qui fait le geste   la réussit dans ses 20 s (il patine vers le cercle suivant ; il appuie Espace seul, sans direction,
 *                                et la passe part vers son coéquipier ; il vise le filet et tire, puis passe et tient Tir pendant qu'elle roule ; il fonce sur le
 *                                porteur et frappe ; il appuie à la chute) ;
 *   un joueur qui ne touche à rien ne la réussit pas ; à la mise au jeu, un appui 150 ms trop tôt non plus.
 *
 *   node scripts/check_lecons.mjs      (quelques secondes)
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, LIGNE_BUT } from '../js/physique.js';
import { LECONS, DUREE_LECON, poserLaLecon, iaDeLaLecon, suivreLaLecon, resteALaLecon, dejaJoueDe } from '../js/glace-lecons.js';

const PAS = 1 / 120;
const club = (saison, tag) => { const e = shard(saison); return clubDeGlace(tag, e.byTeam[tag], e.players); };
const A = club('1984-85', 'EDM'), B = club('1976-77', 'MTL');
const unite = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
const parId = (e, id) => e.patineurs.find(s => s.id === id);

function jouer(cle, robot, graine = cle) {
  const e = nouveauMatch({ graine, A, B, periode: 1200, humains: ['A'], ia: null, regles: { horsjeu: false, degagement: false } });
  let L = poserLaLecon(e, cle, 0);
  e.ia = iaDeLaLecon(L);
  const debut = e.t;
  for (let n = 0; n < 2 * DUREE_LECON / PAS && resteALaLecon(L, e) > 0; n++) {
    const toi = parId(e, e.controles.A);
    const ent = robot && toi ? robot(e, L, toi) : null;
    const evs = avancer(e, ent ? { [toi.id]: ent } : {}, PAS);
    const r = suivreLaLecon(L, e, evs);
    if (r === 'phase') { L = poserLaLecon(e, cle, 1); e.ia = iaDeLaLecon(L); }
    if (r === 'encore') { L = poserLaLecon(e, cle, L.phase, L.debut); e.ia = iaDeLaLecon(L); }
    if (r === 'reussie') return { ok: true, t: e.t - debut, L };
    if (L.rate) return { ok: false, t: e.t - debut, L };
  }
  return { ok: false, t: e.t - debut, L };
}

// LES ROBOTS : chacun fait le geste de sa leçon, comme un joueur l'apprendrait.
const appui = (e, L, debut, toutes = 1) => { const t = e.t - L.t0 - debut; return t > 0 && t % toutes < 0.05; };
const ROBOTS = {
  patiner: (e, L, toi) => { const c = L.cibles.find(x => !x.faite); return c ? unite(c.x - toi.x, c.y - toi.y) : null; },
  passer: (e, L) => ({ x: 0, y: 0, passe: appui(e, L, 0.5) }),   // Espace seul, sans direction : ce que fait un nouveau venu
  tirer: (e, L, toi) => {
    const a = e.equipes.A.attaque, vise = unite(a * LIGNE_BUT - toi.x, -toi.y);
    if (L.phase === 0) { const t = e.t - L.t0; return { ...vise, tir: t > 0.5 && t < 0.9 }; }
    const R = e.rondelle, m = parId(e, L.ami);
    if (R.porteur === toi.id) return { ...unite(m.x - toi.x, m.y - toi.y), passe: appui(e, L, 0.5) };
    return R.passeVers ? { ...vise, tir: true } : { x: 0, y: 0 };
  },
  echec: (e, L, toi) => { const r = parId(e, L.rival), d = Math.hypot(r.x - toi.x, r.y - toi.y); return { ...unite(r.x - toi.x, r.y - toi.y), echec: d < 4 && appui(e, L, 0, 0.5) }; },
  mej: (e) => ({ x: 0, y: 0, passe: !!e.mej && e.mej.reste <= 0 }),
};

for (const { cle, titre } of LECONS) {
  const fait = jouer(cle, ROBOTS[cle]);
  exiger(`${titre} : le robot qui fait le geste la réussit`, fait.ok, `en ${fait.t.toFixed(1)} s${fait.L.ms != null ? ` (appui à ${fait.L.ms} ms de la chute)` : ''}`);
  const rien = jouer(cle, null);
  exiger(`${titre} : sans rien toucher, elle n'est pas réussie`, !rien.ok, rien.L.rate ? 'la rondelle tombe sans appui' : `${rien.t.toFixed(1)} s passées`);
}
// 150 ms : dans la fenêtre (`MEJ.fenetre`), hors du plateau ; 300 ms jusqu'au 24 déc. 2026 - plus tôt que la fenêtre, l'appui ne compte plus
const tot = jouer('mej', (e) => ({ x: 0, y: 0, passe: !!e.mej && e.mej.reste <= 0.15 }));
exiger('La mise au jeu : un appui 150 ms trop tôt ne la réussit pas', !tot.ok && tot.L.ms != null, `appui à ${tot.L.ms} ms`);
const rates = [];
const graines = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(g => LECONS.filter(({ cle }) => { const r = jouer(cle, ROBOTS[cle], `${cle}-${g}`); if (!r.ok) rates.push(`${cle}-${g}${r.L.ms != null ? ` (${r.L.ms} ms)` : ''}`); return r.ok; }).length);
if (rates.length) informer('les ratés', rates.join(', '));
informer('dix graines de plus, leçons réussies par le robot sur cinq', graines.join(' · '));
exiger('le robot les réussit aussi sous dix autres graines', graines.every(n => n === LECONS.length));
// DÉJÀ VENU ? (22 déc. 2026) : « Ton premier match » n'est offert qu'à quelqu'un de neuf, jamais à qui a déjà joué
const CAS = [
  ['une affiche neuve', {}, false, false],
  ['des clubs tirés sans jouer (le drapeau à faux)', { dejaJoue: false, A: { saison: '1984-85', club: 'EDM' } }, false, false],
  ['un match gardé, sans drapeau', {}, true, true],
  ['un match gardé, le drapeau encore à faux', { dejaJoue: false }, true, true],
  ['une affiche d\'avant les leçons (un club choisi, sans drapeau)', { A: { saison: '1984-85', club: 'EDM' } }, false, true],
  ['une leçon réussie', { dejaJoue: false, lecons: { patiner: true } }, false, true],
  ['le drapeau', { dejaJoue: true }, false, true],
];
const fautifs = CAS.filter(([, m, g, att]) => dejaJoueDe(m, g) !== att).map(([mot]) => mot);
exiger('« Ton premier match » : offert à qui est neuf, jamais à qui a déjà joué (match gardé, leçon, affiche d\'avant)', !fautifs.length, fautifs.join(' · ') || `${CAS.length} cas`);
verdict('Les leçons de Sur glace');
