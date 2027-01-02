/*
 * LE POKE CHECK ET LA RONDELLE (JP, 1er janv. 2027 : « Pokecheck étire pas le bâton, mais animation que le joueur s'étire, aussi améliorer
 * Puck physics » ; « Le jeu défensif doit être aussi le fun que offensif et responsive »).
 *   1. le bâton dessiné garde sa longueur, le corps se fend, sous les huit angles ;
 *   2. la rondelle part quand la lame la touche, vite, et ton poke check la trouve de biais ;
 *   3. un corps lancé la pousse, et elle n'en traverse aucun.
 */
import { readFile } from 'node:fs/promises';
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { ouvrirNouveau } from '../js/glace-nouveau.js';
import { nouveauMatch, avancer, lame, HARPON } from '../js/physique.js';
import { borne, exiger, verdict } from './verdict.mjs';

/* 1. Le dessin : on étire la palette comme le moteur, et on mesure le manche, du pommeau au talon, en pixels de planche. */
const reseau = globalThis.fetch;
globalThis.fetch = async u => new Response(await readFile(u));
const N = await ouvrirNouveau().finally(() => { globalThis.fetch = reseau; });
const long = { repos: 0, os: 0, ecart: 0, fendus: 0 };
for (let dir = 0; dir < 8; dir++) for (const main of [1, -1]) for (const loin of [0, 2.4]) {
  const cap = dir * Math.PI / 4, s = { id: 'x', equipe: 'A', x: 0, y: 0, vx: 0, vy: 0, cap, foulee: 0.3, auSol: 0, harpon: 0.1, av: 1 + loin, lat: 0, p: { main, agilite: 1, vMax: 9 }, anim: {} };
  if (loin) { s.tendu = { av: loin, lat: 0 }; s.palette = { x: 45 * s.av * Math.cos(cap), y: 45 * s.av * Math.sin(cap), plongee: 1 }; }
  const e = { rondelle: { x: 9, y: 9 }, patineurs: [s], t: 1 };
  let r;
  for (let i = 0; i < 40; i++) r = N.angle(N.choisir(s, loin ? 'harpon' : 'glisse', dir, false, 1 + i / 60, false, 1000 + i * 16, false, e), dir, main, s);
  if (!loin) { const x = (r.lameX - 112) * (r.miroir ? -1 : 1) - r.dx, y = r.lameY - 140 - r.dy; long.repos = Math.max(long.repos, Math.hypot(r.prise.hx - 112 - x, r.prise.hy - 140 + r.baisse - y)); continue; }
  // Le même manche, en vrai : sur le squelette, sans le raccourci de la perspective ; la palette, au point que le joueur voit.
  const P = r.squelette, d = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])); if (!P) continue;
  long.os = Math.max(long.os, d(P.brasG.bout, P.baton.talon)); long.fendus += Math.hypot(P.n[0], P.n[1]) > 0.5;
  if (Math.sin(cap) > -0.1) long.ecart = Math.max(long.ecart, Math.hypot(r.px - 112 - s.palette.x, r.py - 140 - s.palette.y));
}
borne('Le bâton au plus loin du poke check, contre le bâton au repos', long.os / long.repos, 0.7, 1.1, ' fois');
exiger('C\'est le corps qui se fend, sous les huit angles et des deux mains', long.fendus === 16, `${long.fendus} poses sur 16`);
borne('La palette dessinée, à côté de la vraie lame (de face et de profil)', long.ecart, 0, 6, ' px de planche');

/* Le porteur qui promène la rondelle d'un bord à l'autre, lui, reste debout : la fente n'est qu'au poke check. */
let agenouille = 0, promene = 0;
for (let dir = 0; dir < 8; dir++) {
  const s = { id: 'p', equipe: 'A', x: 0, y: 0, vx: 0, vy: 0, cap: dir * Math.PI / 4, foulee: 0.3, auSol: 0, harpon: 0, av: 1.1, lat: 0, tendu: null, p: { main: 1, agilite: 1, vMax: 9 }, anim: {} };
  const e = { rondelle: { x: 1, y: 0, porteur: s.id }, patineurs: [s], t: 1 };
  for (let i = 0; i < 90; i++) {
    s.lat = 0.9 * Math.sin(i / 12);
    const r = N.angle(N.choisir(s, 'glisse', dir, true, 1 + i / 60, false, 1000 + i * 16, false, e), dir, 1, s);
    promene = Math.max(promene, Math.abs(r.mains?.[5] || 0)); agenouille += !!r.squelette;
  }
}
exiger('Le porteur qui promène la rondelle d\'un bord à l\'autre reste debout', promene > 10 && agenouille === 0, `fendu dans ${agenouille} images, la palette à ${Math.round(promene)} px`);

/* Le geste fini, il redevient la planche, même en pleine foulée : pris dans le squelette, son corps courait après ses pieds (JP, 2 janv. 2027 : *élastiques*). */
let traine = 0;
for (let dir = 0; dir < 8; dir++) {
  const cap = dir * Math.PI / 4, s = { id: 'g', equipe: 'A', x: 0, y: 0, vx: 7 * Math.cos(cap), vy: 7 * Math.sin(cap), cap, foulee: 0, pousse: 1, auSol: 0, harpon: 0.1, av: 3.4, lat: 0, tendu: { av: 2.4, lat: 0 }, p: { main: 1, agilite: 1, vMax: 9 }, anim: {} };
  const e = { rondelle: { x: 9, y: 9 }, patineurs: [s], t: 1 };
  let fin = 0;
  for (let i = 0; i < 120; i++) {
    if (i === 30) Object.assign(s, { tendu: null, harpon: 0, av: 1 });
    s.foulee = i / 42 % 1;
    if (N.angle(N.choisir(s, i < 30 ? 'harpon' : 'patin1', dir, false, 1 + i / 60, false, 1000 + i * 1000 / 60, false, e), dir, 1, s).squelette) fin = i;
  }
  traine = Math.max(traine, (fin - 29) / 60);
}
borne('Après un poke check en pleine foulée, le temps avant de redevenir la planche', traine, 0.05, 0.6, ' s');

/* 2 et 3. Le moteur : deux joueurs seuls sur la glace. */
const E = shard('1995-96'), club = t => clubDeGlace(t, E.byTeam[t], E.players);
function scene(graine, mise) {
  const m = nouveauMatch({ graine: `fente${graine}`, A: club('WIN'), B: club('LAK'), periode: 600, humain: 'A', ia: () => ({ x: 0, y: 0 }) });
  for (let i = 0; i < 720 && (m.mej || !m.enJeu || i < 60); i++) avancer(m, {}, 1 / 60);
  m.mej = m.arret = null; m.enJeu = true; m.de = () => 0.1;
  m.patineurs.forEach((s, i) => { if (s.surGlace) Object.assign(s, { x: -20 + i, y: -12, vx: 0, vy: 0, lachee: 99 }); });
  Object.assign(m.rondelle, { porteur: null, passeDe: null, passeVers: null, dernier: null, duels: null, z: 0, vz: 0, vx: 0, vy: 0 });
  const toi = m.patineurs.find(s => s.id === m.controles.A), lui = m.patineurs.find(s => s.surGlace && s.equipe === 'B');
  Object.assign(toi, { x: 0, y: 0, cap: 0, lachee: 0 });
  mise(m, toi, lui);
  return { m, toi, lui };
}
function coup(angle, loin) {
  const x = loin * Math.cos(angle), y = loin * Math.sin(angle);
  const { m, toi } = scene(1, (q, a, b) => { Object.assign(b, { x: x * 1.35, y: y * 1.35, cap: angle + Math.PI, lachee: 0 }); Object.assign(q.rondelle, { x, y, porteur: b.id }); });
  for (let i = 1; i <= 40; i++) {
    const { x: rx, y: ry } = m.rondelle, ev = avancer(m, { [toi.id]: { x: 0, y: 0, tir: true } }, 1 / 120);
    if (ev.some(e => e.type === 'harpon')) { const b = lame(toi); return { ms: i / 0.12, lame: Math.hypot(b.x - rx, b.y - ry) }; }
  }
  return null;
}
const droit = coup(0, 2.8), biais = [0.3, 0.6, -0.6].map(a => coup(a, 2.4));
borne('Au bout du bâton, la rondelle part après l\'appui', droit ? droit.ms : NaN, 9, 100, ' ms');
borne('… la lame à côté d\'elle', droit ? droit.lame : NaN, 0, HARPON.touche + 0.1, ' m');
exiger('Ton poke check la trouve jusqu\'à 35° de ton cap, des deux côtés', biais.every(Boolean), `${biais.filter(Boolean).length} coups sur 3`);

const pousse = scene(2, (m, a) => { Object.assign(a, { cap: Math.PI, lachee: 99 }); Object.assign(m.rondelle, { x: 1.5, y: 0.1 }); });
const lance = pousse.m.patineurs.find(s => s.surGlace && s.equipe === 'B');
Object.assign(pousse.toi, { x: -20, y: 10 }); Object.assign(lance, { x: 0, y: 0, lachee: 0 });
let elan = 0;
for (let i = 0; i < 30; i++) { Object.assign(lance, { vx: 8, vy: 0, cap: Math.PI }); avancer(pousse.m, {}, 1 / 120); elan = Math.max(elan, pousse.m.rondelle.vx); }
borne('Un patineur à 8 m/s pousse la rondelle arrêtée devant lui', elan, 6, 11, ' m/s');

let dedans = Infinity, vite = 0;
const passe = scene(3, (m, a, b) => { Object.assign(a, { x: -20, y: 10 }); Object.assign(b, { x: 0, y: 0, cap: Math.PI, lachee: 99 }); Object.assign(m.rondelle, { x: -4, y: 0.05, vx: 20 }); });
for (let i = 0; i < 48; i++) { avancer(passe.m, {}, 1 / 120); const R = passe.m.rondelle; if (Math.abs(R.x) < 0.2) dedans = Math.min(dedans, Math.hypot(R.x, R.y)); vite = R.vx; }
borne('Une passe vive qu\'il ne peut pas couper passe à côté de ses patins', dedans, 0.3, 0.9, ' m');
borne('… sans perdre son erre', vite, 18, 20, ' m/s');
verdict('check_glace_fente');
