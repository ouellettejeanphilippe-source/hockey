/**
 * LE MOUVEMENT SE CROIT (JP, 25 déc. 2026 : *assure physique de puck et joueur « réaliste » dans le sens de prévisible et semble vraie*).
 *
 *   node scripts/check_naturel.mjs        (une vingtaine de secondes)
 *
 * LA PRISE (JP, 29 déc. 2026 : *l'aimant est trop fort, on dirait que la puck se téléporte*) : prise au bout du bâton, elle garde son erre jusqu'à la lame ;
 * et LA GARDE : le poke check tenu ferme une ligne de passe que le bâton au repos laisse ouverte.
 *
 * Deux matchs joués par l'IA, relus à chaque pas de 1/120 s : rien ne bouge plus vite que sa propre vitesse. Une rondelle qui
 * saute sur la lame au départ d'une passe, un corps poussé d'un demi-mètre d'un coup, une vitesse perdue sans rien toucher : ici.
 */
import { nouveauMatch, avancer, lame, parametresDuPatineur, parametresDuGardien, RONDELLE, LIGNE_BUT, FILET } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, informer, verdict } from './verdict.mjs';

const DT = 1 / 120, t0 = Date.now();
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const freins = new Map(); let courts = 0, minutes = 0;   // les freinages de moins d'un dixième de seconde, sur les minutes de patin
const departs = [], libre = [], aspire = [], rendue = [], corps = [], poses = [], traine = [];
let secondes = 0, prise = null;
for (const graine of ['a', 'b']) {
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  while (!e.match.fini && e.t < 300) {
    const R = e.rondelle, a = { ...R }, avant = e.patineurs.map(s => ({ s, x: s.x, y: s.y, v: Math.hypot(s.vx, s.vy), sur: s.surGlace }));
    const jouait = e.enJeu && !e.arret && !e.mej, ev = avancer(e, {}, DT);
    if (!jouait || !e.enJeu || e.arret || e.mej) continue;
    secondes += DT;
    for (const s of e.patineurs) if (s.surGlace && s.auSol <= 0) {
      minutes += DT / 60;
      if (s.freine) freins.set(s.id, freins.get(s.id) || e.t); else if (freins.has(s.id)) { if (e.t - freins.get(s.id) < 0.1) courts++; freins.delete(s.id); }
    }
    // ce que la rondelle a avancé de plus que ce que sa vitesse explique
    const saut = Math.hypot(R.x - a.x, R.y - a.y) - Math.max(Math.hypot(a.vx, a.vy), Math.hypot(R.vx, R.vy)) * DT;
    if (ev.some(v => v.type === 'passe' || v.type === 'tir')) departs.push(saut); else if (!a.porteur && !R.porteur) libre.push(saut);
    if (!a.porteur && !R.porteur && a.vz < 0 && R.vz >= 0 && a.z < 0.1 && !ev.length) poses.push({ perdu: Math.hypot(a.vx, a.vy) - Math.hypot(R.vx, R.vy), chute: -a.vz });
    const p = R.porteur && e.patineurs.find(s => s.id === R.porteur);
    // la passe reçue : ce que la rondelle gagne de vitesse contre lui en 0,1 s, et le temps qu'elle met à être sur sa lame
    if (p && ev.some(v => v.type === 'prise' && v.passe)) prise = { p, t: e.t, v0: Math.hypot(a.vx - p.vx, a.vy - p.vy), v: 0, lame: null };
    if (prise) {
      const l = lame(prise.p), d = Math.hypot(R.x - l.x, R.y - l.y), dt = e.t - prise.t;
      if (R.porteur !== prise.p.id || dt > 0.6) { if (dt > 0.1) { aspire.push(prise.v - prise.v0); rendue.push(prise.lame ?? 0.6); } prise = null; }
      else { if (dt <= 0.1) prise.v = Math.max(prise.v, Math.hypot(R.vx - prise.p.vx, R.vy - prise.p.vy)); if (prise.lame == null && d < 0.4) prise.lame = dt; }
    }
    if (p) { const l = lame(p); traine.push(Math.hypot(R.x - l.x, R.y - l.y)); }
    for (const q of avant) if (q.sur && q.s.surGlace) corps.push(Math.hypot(q.s.x - q.x, q.s.y - q.y) - Math.max(q.v, Math.hypot(q.s.vx, q.s.vy)) * DT);
  }
}

/* Une passe de 12 m, un adversaire à 1,9 m de la ligne, tourné vers elle : la coupe-t-il, le bâton au repos ou tenu dehors ? */
const coupee = (graine, garde) => {
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  while (e.mej || e.arret || !e.enJeu) avancer(e, {}, DT);
  const A = e.patineurs.filter(s => s.surGlace && s.equipe === 'A'), B = e.patineurs.filter(s => s.surGlace && s.equipe === 'B'), [p, m] = A, o = B[0];
  const pose = () => {
    A.forEach((s, i) => Object.assign(s, { x: -20, y: -8 + 4 * i, vx: 0, vy: 0, cap: 0 })); B.forEach((s, i) => Object.assign(s, { x: 20, y: -8 + 4 * i, vx: 0, vy: 0, cap: 0 }));
    Object.assign(p, { x: -6, y: 0, cap: 0 }); Object.assign(m, { x: 6, y: 0, cap: Math.PI }); Object.assign(o, { x: 0, y: 1.9, cap: -Math.PI / 2 });
  };
  const im = Object.fromEntries(e.patineurs.map(s => [s.id, { x: 0, y: 0 }]));
  if (garde) im[o.id] = { x: 0, y: 0, garde: { x: 0, y: -1 } };
  Object.assign(e.rondelle, { x: -5, y: 0, z: 0, vx: 0, vy: 0, vz: 0, porteur: p.id, passeDe: null, passeVers: null });
  for (let k = 0; k < 40; k++) { pose(); avancer(e, im, DT); }
  pose(); avancer(e, { ...im, [p.id]: { x: 1, y: 0, passe: true } }, DT);
  for (let k = 0; k < 150; k++) { avancer(e, im, DT); const R = e.rondelle; if (R.porteur && R.porteur !== p.id) return R.porteur === o.id; }
  return false;
};
const N = 200, taux = g => Array.from({ length: N }, (_, i) => coupee(`garde-${i}`, g)).filter(Boolean).length / N;
const repos = taux(false), tenue = taux(true);

/* Une rondelle lancée en plein sur le poteau, puis dans le fond du filet vu de derrière : rien ne passe au travers. */
const lancee = (v, i, dos) => {
  const e = nouveauMatch({ graine: `poteau-${i}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  while (e.mej || e.arret || !e.enJeu) avancer(e, {}, DT);
  for (const s of e.patineurs) Object.assign(s, { x: -20, y: s.surGlace ? -10 + 2 * (s.rang || 0) : 40, vx: 0, vy: 0 });
  for (const g of e.gardiens) g.retire = true;
  const dx = 3 + i * 0.013, y = dos ? 0.3 : FILET.large / 2;
  Object.assign(e.rondelle, { x: dos ? LIGNE_BUT + FILET.profond + Math.min(dx, 1.5) : LIGNE_BUT - dx, y, z: 0, vx: dos ? -v : v, vy: 0, vz: 0, porteur: null, passeDe: null, passeVers: null, dernier: { equipe: 'A', id: 'x', t: e.t } });
  const im = Object.fromEntries(e.patineurs.map(s => [s.id, { x: 0, y: 0 }]));
  for (let k = 0; k < 40; k++) { const ev = avancer(e, im, DT); if (ev.some(x => x.type === 'poteau')) return true; if (dos && e.rondelle.x < LIGNE_BUT + FILET.profond - 0.05) return false; }
  return dos;
};
const tenus = (v, dos) => Array.from({ length: 40 }, (_, i) => lancee(v, i, dos)).filter(Boolean).length;
const poteaux = [15, 26, 40].map(v => tenus(v, false)), fonds = [15, 26, 40].map(v => tenus(v, true));

/* Le dégagement d'un gardien roule jusque dans le filet d'en face, un des siens l'a touchée avant lui ou non : le but compte et le match continue. */
const butDuGardien = avant => {
  const e = nouveauMatch({ graine: 'gardien-marque', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  while (e.mej || e.arret || !e.enJeu) avancer(e, {}, DT);
  e.patineurs.forEach((s, i) => Object.assign(s, { x: 0, y: s.surGlace ? -10 + 1.8 * i : s.y, vx: 0, vy: 0 }));
  const cote = e.equipes.A.attaque, q = e.patineurs.find(s => s.surGlace && s.equipe === 'A');
  for (const g of e.gardiens) if (g.sens === cote) { g.retire = true; g.x = 0; g.y = 12; }
  Object.assign(e.rondelle, { x: cote * (LIGNE_BUT - 1), y: 0, z: 0, vx: cote * 12, vy: 0, vz: 0, porteur: null, passeDe: null, passeVers: null, patin: null, parEquipe: avant ? { A: q.id } : {}, dernier: { equipe: 'A', id: 'G:A', t: e.t } });
  try { for (let k = 0; k < 60; k++) avancer(e, {}, DT); } catch (x) { return String(x).slice(0, 80); }
  return e.match.pointage.A === 1 && (e.match.journal[0].qui ?? null) === (avant ? q.id : null);
};

const plus = l => l.reduce((m, v) => Math.max(m, v), 0), rang = (l, q) => [...l].sort((x, y) => x - y)[Math.floor(l.length * q)];

console.log('\nLe mouvement se croit (Sur glace)');
informer('joué', `${secondes.toFixed(0)} s, ${departs.length} passes et tirs, ${poses.length} retombées`);
exiger('la rondelle quitte la lame d\'où elle est : elle ne saute pas plus au départ d\'une passe ou d\'un tir qu\'elle n\'avance en une image (2 m au pire avant le 25 déc. 2026)', departs.length > 60 && plus(departs) < 0.4, `${plus(departs).toFixed(3)} m au plus`);
exiger('libre, elle ne saute presque jamais (moins d\'une image sur mille ; un corps ou un gardien la repousse), jamais d\'un mètre', libre.filter(v => v > 0.1).length < libre.length / 1000 && plus(libre) < 1, `${libre.filter(v => v > 0.1).length} sur ${libre.length}, ${plus(libre).toFixed(2)} m au plus`);
const trop = poses.filter(p => p.perdu > RONDELLE.choc * (1 + RONDELLE.rebondSol) * p.chute + 0.4);
exiger('elle se pose sans freiner d\'un coup : la perte suit la force de la chute, jamais une part fixe de sa vitesse', poses.length > 20 && trop.length <= poses.length * 0.05, `${trop.length} de trop sur ${poses.length}`);
exiger('portée, elle suit la lame : à moins de 50 cm la moitié du temps, à moins de 1,3 m neuf fois sur dix', rang(traine, 0.5) < 0.5 && rang(traine, 0.9) < 1.3, `${rang(traine, 0.5).toFixed(2)} et ${rang(traine, 0.9).toFixed(2)} m`);
exiger('un corps ne saute jamais : poussé hors d\'un autre, il s\'écarte (un demi-mètre d\'un coup avant le 25 déc. 2026)', plus(corps) < 0.3, `${plus(corps).toFixed(2)} m au plus`);
exiger('l\'ordinateur ne tremble pas : il laisse glisser au lieu de freiner par à-coups d\'un dixième de seconde (`GLISSE_IA`, 28 déc. 2026)', courts / minutes < 25, `${(courts / minutes).toFixed(0)} par minute et par joueur`);
exiger('une passe reçue n\'est pas aspirée : la rondelle garde son erre jusqu\'à la lame qui va la chercher (`TEND`, 29 déc. 2026 ; prise à 2,4 m, elle y filait d\'elle-même)', aspire.length > 60 && rang(aspire, 0.9) < 2, `${aspire.length} passes reçues, ${rang(aspire, 0.9).toFixed(1)} m/s gagnés neuf fois sur dix au plus`);
exiger('… et elle est sur sa lame en moins de deux dixièmes neuf fois sur dix', rang(rendue, 0.9) < 0.2, `${rang(rendue, 0.9).toFixed(2)} s`);
exiger('le poke check tenu garde l\'espace : son bâton sorti coupe une passe à 1,9 m de lui bien plus souvent que son bâton au repos (`GARDE`, 29 déc. 2026)', tenue > repos + 0.2, `${Math.round(100 * tenue)} % contre ${Math.round(100 * repos)} %`);
exiger('un tir en plein sur le poteau le frappe, même à 40 m/s (31 % à 26 m/s avant le 29 déc. 2026)', poteaux.every(n => n === 40), `${poteaux.join(', ')} sur 40 à 15, 26 et 40 m/s`);
exiger('… et de derrière, elle ne traverse pas le fond du filet', fonds.every(n => n === 40), `${fonds.join(', ')} sur 40`);
{ const r = [true, false].map(butDuGardien); exiger('le dégagement d\'un gardien qui roule jusque dans le filet d\'en face est un but, et le match continue (il plantait avant le 30 déc. 2026)', r.every(x => x === true), r.join(', ')); }
verdict(`Le mouvement de Sur glace · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
