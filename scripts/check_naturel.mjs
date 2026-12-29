/**
 * LE MOUVEMENT SE CROIT (JP, 25 déc. 2026 : *assure physique de puck et joueur « réaliste » dans le sens de prévisible et semble vraie*).
 *
 *   node scripts/check_naturel.mjs        (une vingtaine de secondes)
 *
 * Deux matchs joués par l'IA, relus à chaque pas de 1/120 s : rien ne bouge plus vite que sa propre vitesse. Une rondelle qui
 * saute sur la lame au départ d'une passe, un corps poussé d'un demi-mètre d'un coup, une vitesse perdue sans rien toucher : ici.
 */
import { nouveauMatch, avancer, lame, parametresDuPatineur, parametresDuGardien, RONDELLE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, informer, verdict } from './verdict.mjs';

const DT = 1 / 120, t0 = Date.now();
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const freins = new Map(); let courts = 0, minutes = 0;   // les freinages de moins d'un dixième de seconde, sur les minutes de patin
const departs = [], libre = [], corps = [], poses = [], traine = [];
let secondes = 0;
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
    if (p) { const l = lame(p); traine.push(Math.hypot(R.x - l.x, R.y - l.y)); }
    for (const q of avant) if (q.sur && q.s.surGlace) corps.push(Math.hypot(q.s.x - q.x, q.s.y - q.y) - Math.max(q.v, Math.hypot(q.s.vx, q.s.vy)) * DT);
  }
}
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
verdict(`Le mouvement de Sur glace · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
