/*
 * SUR GLACE, UN CORPS POSSIBLE (JP, 1er janv. 2027 : *ça bouge aucunement naturellement, ça a des limites des membres, tout peut pas 360*).
 * Chaque geste du corps (js/glace-corps.js), gaucher et droitier, image par image, en entrant, pendant et en sortant : les os gardent leur
 * longueur, les jointures restent dans leurs limites, les mains sont sur le manche, le bâton ne traverse ni le buste ni la tête, et aucun
 * membre ne saute d'une image à l'autre. Pur : ni page, ni serveur.
 */
import { gesteDuCorps } from '../js/glace-corps.js';
import { LIMITES, OS, articuler, enFile, enPose, pieds, suivreLaPose, vigueur, viser } from '../js/glace-squelette.js';
import { exiger, verdict } from './verdict.mjs';

const moins = (p, q) => p.map((v, i) => v - q[i]), scal = (p, q) => p.reduce((n, v, i) => n + v * q[i], 0), long = v => Math.hypot(...v);
const angle = (a, b, c) => { const u = moins(a, b), v = moins(c, b); return Math.acos(Math.max(-1, Math.min(1, scal(u, v) / long(u) / long(v)))); };
/* La distance entre deux segments, échantillonnée : au pixel près, ça suffit. */
function ecart(a, b, c, d) {
  let m = 1e9;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) m = Math.min(m, Math.hypot(...a.map((v, k) => v + (b[k] - v) * i / 12 - c[k] - (d[k] - c[k]) * j / 8)));
  return m;
}
const base = u => ({ bassin: [-3, 0, 43], dos: 0.5, cote: 0, vrille: 0.12, nuque: 0, roulis: 0, main: [16, -8, 50], lame: [50, 14, 4], manche: 68, posee: 1, seule: 0, libre: [4, 8, -30], ...pieds(u, 0.6), ouvreG: -0.12, ouvreD: 0.3 });
const adverse = (s, av, lat) => ({ id: 'B', equipe: 'B', surGlace: true, auSol: 0, x: av, y: lat });
/* [nom, durée en ms, ce que le moteur dit à `ms`] : la pose de l'écran, l'état, l'action notée. */
const GESTES = [
  ['tir', 400, (s, e, ms) => { s.anim.tir = 5000; return [`tir${ms < 70 ? 1 : ms < 170 ? 2 : 3}`]; }], ['tir sec', 320, (s, e, ms) => ['tir1', ms / 320, 'sec']],
  ['élan', 600, (s, e, ms) => { s.charge = Math.min(0.55, ms / 1000); return ['charge1']; }], ['frappé', 420, s => { s.anim.tir = 5000; return ['frappe1']; }],
  ['passe', 280, s => { s.anim.passe = 5000; return ['passe1']; }], ['tir du revers', 340, s => { s.anim.tir = 5000; return ['tirRevers1']; }], ['passe du revers', 340, s => { s.anim.passe = 5000; return ['passeRevers1']; }],
  ...['D', 'G'].map(c => ['feinte ' + c, 300, (s, e, ms) => { s.feinte = 0.3 - ms / 1000; return ['feinte' + c]; }]),
  ['déjoué', 360, (s, e, ms) => ['fige' + Math.min(3, 1 + Math.floor(ms / 120))]], ['mise en échec', 330, (s, e, ms) => ['epaule' + (ms < 80 ? 1 : ms < 200 ? 2 : 3)]],
  ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [`coup reçu ${x},${y}`, 520, (s, e, ms) => { s.anim.coupRecu = { x, y, force: 1 }; return ['glisse', ms / 520, 'vacille']; }]),
  ['puni', 1900, (s, e, ms) => ['repos', ms / 1900, 'proteste']], ['tir bloqué', 560, (s, e, ms) => ['glisse', ms / 560, 'bloc']],
  ['arrêt', 400, (s, e, ms) => ['freinage' + Math.min(3, 1 + Math.floor(ms / 130))]], ['protège', 500, s => ['protege1']],
  ...[1, -1].map(c => ['protège, pressé ' + c, 500, (s, e) => { e.patineurs = [s, adverse(s, 0, 1.2 * c)]; return ['protege1']; }]),
  ['se relève', 260, s => { s.anim.leve = 5000; return ['leve1']; }], ['mise au jeu', 500, () => ['mej1']], ['rondelle en jeu', 300, (s, e, ms) => ['mejTape' + Math.min(3, 1 + Math.floor(ms / 100))]],
  ['souffle', 600, () => ['souffle1']], ...[0, 1, 2].map(n => ['déçu ' + n, 1700, s => { s.numero = n; return ['decu1']; }]), ['appel', 500, () => ['appel1']],
  ['casque', 400, () => ['ajuste1']], ['étirement', 900, () => ['etire1']],
  ...[1, 2, 3].map(n => ['fête ' + n, 900, (s, e) => { e.arret = e.fete ||= { fete: { qui: s.id } }; s.anim.feteVue = e.arret.fete; s.anim.fetes = n; return ['fete']; }]),
  ...['fete', 'feteCourse1'].map(pose => ['fête de l\'autre, ' + pose, 900, (s, e) => { e.arret = { fete: { qui: 'Z' } }; return [pose]; }]),
  ['arrêté', 2200, (s, e, ms) => { e.arret = {}; s.anim.tir = 4600; return ['repos']; }], ['tape la glace', 1300, (s, e) => { e.arret = {}; s.numero = (7600 + 1500 - 5000) / 613; return ['repos']; }],
  ['demande la passe', 1200, (s, e) => { s.numero = (4200 * 6 - 5000) / 613; s.x = 12; e.patineurs = [s, { id: 'P', equipe: 'A', surGlace: true, x: 22, y: 0 }]; e.rondelle.porteur = 'P'; return ['glisse']; }],
  ['coupe la passe', 1000, (s, e) => { e.patineurs = [s, adverse(s, 4, 0)]; e.rondelle.porteur = 'B'; return ['glisse']; }], ...[[2.4, 0], [1, 0], [2, 1.3], [2, -1.3], [1.2, 1.6], [1.2, -1.6]].map(([av, lat]) => [`poke check ${av},${lat}`, 560, (s, e, ms) => {
    const q = Math.min(1, ms / 90, Math.max(0, (560 - ms) / 260)); s.harpon = ms < 250 ? 0.1 : 0; s.av = 1.15 + av * q; s.lat = s.p.main * 0.3 + lat * q; s.tendu = q > 0.01 ? { av: av * q, lat: lat * q } : null; return q * Math.hypot(av, lat) > 0.42 ? ['harpon1'] : null; }]),
  ['attend la mise au jeu', 400, (s, e) => { e.mej = {}; return ['repos']; }],
];
const fautes = new Map(), pire = {};
const noter = (nom, quoi, mal) => { if (!(mal <= (pire[quoi]?.[0] ?? -1e9))) pire[quoi] = [mal, nom]; if (mal > 0) { const c = fautes.get(quoi) || new Map(); c.set(nom, Math.max(mal, c.get(nom) || 0)); fautes.set(quoi, c); } };
let images = 0;
for (const [nom, duree, faire] of GESTES) for (const main of [1, -1]) {
  const s = { id: 'A', equipe: 'A', surGlace: true, auSol: 0, numero: 14, x: 0, y: 0, vx: 3, vy: 0, cap: 0, p: { main }, anim: {} };
  const e = { patineurs: [s], equipes: { A: { attaque: 1 } }, rondelle: { porteur: null, x: 9, y: 9 } };
  let corps = { pose: enFile(base(0)), elan: enFile(base(0)).map(() => 0) }, avant = null;
  for (let f = 0; f < (duree + 400) / (1000 / 60); f++) {
    const ms = f * 1000 / 60, B = base(f / 42 % 1), dit = ms < duree ? faire(s, e, ms) : null, g = dit && gesteDuCorps(s, dit[0], e, 5000 + ms, dit[1] ?? 1, dit[2]);
    if (dit && !g) noter(nom, 'sans geste', 1);
    const cible = g ? viser(g, B) : enFile(B);
    if (g?.net && !f) corps = { pose: cible, elan: cible.map(() => 0) };
    suivreLaPose(corps, cible, 1 / 60, vigueur(g));
    const q = enPose(corps.pose), P = articuler(q), { haut, talon, bout } = P.baton; images++;
    for (const [E, b, c] of [[P.G, P.brasG, -1], [P.R, P.brasR, 1]]) {
      noter(nom, 'os du bras', Math.max(Math.abs(long(moins(b.jointure, E)) - OS.bras), Math.abs(long(moins(b.bout, b.jointure)) - OS.avantBras)) - 0.6);
      const a = angle(E, b.jointure, b.bout), u = moins(b.jointure, E).map(v => v / OS.bras), v = moins(b.bout, E), d = long(v);
      noter(nom, 'coude', Math.max(LIMITES.coude[0] - 0.05 - a, a - LIMITES.coude[1] - 0.05));
      noter(nom, 'bras derrière le dos', -scal(u, P.f) - Math.sin(LIMITES.arriere[0]) - 0.17);
      noter(nom, 'main derrière l\'épaule', -scal(v, P.f) / d - Math.sin(LIMITES.arriere[0]) - 0.1);
      noter(nom, 'coude au-dessus de la tête, main basse', scal(u, [0, 0, 1]) - 0.35 - Math.max(0, v[2]) / 6);
    }
    for (const [H, j] of [[P.hG, P.jambeG], [P.hR, P.jambeR]]) {
      noter(nom, 'os de la jambe', Math.max(Math.abs(long(moins(j.jointure, H)) - OS.cuisse), Math.abs(long(moins(j.bout, j.jointure)) - OS.tibia)) - 2.5);
      const a = angle(H, j.jointure, j.bout);
      noter(nom, 'genou', Math.max(LIMITES.genou[0] - 0.1 - a, a - LIMITES.genou[1] - 0.08)); noter(nom, 'genou à l\'envers', H[0] + (j.bout[0] - H[0]) / 2 - j.jointure[0] - 1);
    }
    if (q.seule < 0.02) { const b = moins(talon, haut), t = scal(moins(P.brasR.bout, haut), b) / scal(b, b); noter(nom, 'main hors du manche', long(moins(P.brasR.bout, haut.map((v, i) => v + b[i] * t))) - 3.5); }
    noter(nom, 'longueur du bâton', Math.abs(long(moins(talon, haut)) - q.manche - 6) - 1); noter(nom, 'palette sous la glace', -Math.min(talon[2], bout[2]) - 1.5);
    noter(nom, 'bâton dans le buste', 8 - ecart(P.brasG.bout, talon, P.bassin, P.cou)); noter(nom, 'bâton dans la tête', 7 - ecart(haut, bout, P.tete, P.tete));
    const points = { mainG: P.brasG.bout, mainD: P.brasR.bout, coudeG: P.brasG.jointure, coudeD: P.brasR.jointure, genouG: P.jambeG.jointure, genouD: P.jambeR.jointure, tete: P.tete, talon };
    if (avant) for (const k in points) noter(nom, 'saut : ' + k, long(moins(points[k], avant[k])) - (k === 'talon' ? 39 : 17));
    avant = points;
  }
}
for (const [quoi, [mal, nom]] of Object.entries(pire)) console.log(`${mal > 0 ? '✗' : '✓'} ${quoi} : au pire ${mal.toFixed(2)} (${nom})${mal > 0 ? ' — ' + [...fautes.get(quoi)].map(([n, m]) => n + ' ' + m.toFixed(1)).join(', ') : ''}`);
console.log(`${GESTES.length} gestes, ${images} images.`);
exiger('chaque geste reste un corps possible', fautes.size === 0, [...fautes.keys()].join(', '));
verdict('check_squelette');
