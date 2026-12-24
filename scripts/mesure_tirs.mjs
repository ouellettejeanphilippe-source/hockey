/*
 * SUR GLACE - LES TIRS, PAR GENRE ET PAR COTE TIR (JP, 23 déc. 2026, sur son Android : *faut plus de façon de tirer vers le but,
 * ça tire hors but souvent, c'est les mêmes méthodes qui marchent trop*). Une scène, pas un match : ton joueur seul dans leur
 * zone, de `D` m (5 à 14) et de travers (±5 m), le gardien moyen à sa place, les autres loin. Il tire d'un genre :
 *
 *   ras           le bouton tapé (0,1 s), loin de sa prise : au ras de la glace (« poignet » jusqu'au 24 déc. 2026) ;
 *   poignet       le bouton tenu 0,18 s (`POIGNET`) ;
 *   frappe        le bouton tenu 0,6 s (pleine charge) ;
 *   vif           le coup de doigt (`e.vif`, sans charge : le toucher bref du téléphone) ;
 *   instantane    tapé dans les 0,4 s de sa prise (`SNAP`) ;
 *   revers        tapé, la rondelle du côté du revers (`REVERS`) ;
 *   reception     le bouton tenu quand la passe d'un coéquipier arrive (`BATON.uneTemps`), une passe en travers de 6 à 10 m ;
 *   ecran         tapé de 9 à 14 m, un coéquipier sur la ligne, à 2 m devant le gardien (`GARDIEN.ecran`) ;
 *   retour        tapé de 2,5 à 4 m, le gardien qui glisse encore de côté à 2 à 3 m/s, vers toi (l'après-rebond, approché).
 *
 *   reversPres    tapé du revers de 2,5 à 5 m, lancé à 2 à 5 m/s, le gardien qui glisse comme au retour (JP, 23 déc. 2026).
 *
 * Le bâton vise un coin (le manche de côté) la moitié des fois, le neutre l'autre. MODE=cadre : où la rondelle passe la ligne
 * des buts (à côté, par-dessus, dans le cadre ; sa hauteur au filet), sans qu'on compte le gardien. MODE=buts : la suite jouée
 * jusqu'au but ou à l'arrêt (2 s au plus), gardien `ARRETS` (11, moyen). HAUTEUR=bas|haut : la hauteur voulue, si le moteur
 * la lit (`e.haut`). Cotes Tir : COTES=4,10,20.
 *
 *   node scripts/mesure_tirs.mjs [N par case] [racine]     (N=200 : une minute environ)
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const args = process.argv.slice(2);
const N = Number(args[0] || 200);
const racine = args[1] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const PH = await imp('js/physique.js');
const { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, lame, LIGNE_BUT, FILET, RONDELLE } = PH;
const { decisionIA } = await imp('js/glace-ia.js');
const { generateur } = await imp('js/util.js');
const MODE = process.env.MODE || 'cadre', ARRETS = +(process.env.ARRETS || 11);
const GENRES = (process.env.GENRES || 'ras,poignet,frappe,vif,instantane,revers,reception').split(',');
const COTES = (process.env.COTES || '4,10,20').split(',').map(Number);
const HAUTEUR = process.env.HAUTEUR || null;
const DT = 1 / 60, hyp = Math.hypot, G = 9.81;
const club = (tag, k0, tir) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag}${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ tir }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag}D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({}) }))),
], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } });

export function essai(genre, tir, i) {
  const de = generateur(`tirs-${genre}-${tir}-${i}`), entre = (a, b) => a + de() * (b - a);
  const e = nouveauMatch({ graine: `tirs-${i}`, A: club('AAA', 100, tir), B: club('BBB', 200, 10), periode: 120, humain: 'A', ia: decisionIA });
  for (let t = 0; t < 0.6; t += DT) avancer(e, {}, DT);
  e.mej = null; e.enJeu = true; e.arret = null;
  const sg = e.equipes.A.attaque, xb = sg * LIGNE_BUT, Gd = e.gardiens.find(g => g.equipe === 'B');
  Gd.p = parametresDuGardien({ arrets: ARRETS });
  const A = surGlace(e, 'A'), toi = A.find(s => s.poste === 'C'), passeur = A.find(s => s.poste === 'AG');
  for (const s of e.patineurs) if (s.surGlace && s !== toi && s !== passeur) Object.assign(s, { x: -sg * 20, y: (s.equipe === 'A' ? -8 : 8), vx: 0, vy: 0 });
  const pres = genre === 'retour' || genre === 'reversPres';
  const D = genre === 'ecran' ? entre(9, 14) : genre === 'retour' ? entre(2.5, 4) : genre === 'reversPres' ? entre(2.5, 5) : entre(...(process.env.DIST || '5,14').split(',').map(Number)), Y = pres ? (de() < 0.5 ? 1 : -1) * entre(1.2, 2.5) : entre(-5, 5);
  Object.assign(toi, { x: xb - sg * D, y: Y, vx: sg * (genre === 'reversPres' ? entre(2, 5) : entre(0, 3)), vy: 0, cap: Math.atan2(-Y * 0.3, sg * D), charge: 0, tenaitTir: false, priseT: -99, lachee: 0 });
  const main = toi.p.main || -1;
  if (genre === 'revers' || genre === 'reversPres') toi.cap = Math.atan2(-Y, sg * D) + main * 1.6;   // le filet du côté du revers
  Object.assign(Gd, { x: sg * (LIGNE_BUT - 1.1), y: Y * 0.15, vx: 0, vy: 0, memoire: [] });
  if (pres) Object.assign(Gd, { x: sg * (LIGNE_BUT - 0.5), y: -Math.sign(Y) * 0.6, vy: Math.sign(Y) * entre(2, 3) });
  const R = e.rondelle;
  if (genre === 'reception') {
    // le passeur, en travers, à 6 à 10 m de toi, qui te passe ; toi, le bouton tenu
    const cote = de() < 0.5 ? 1 : -1, dp = entre(6, 10);
    Object.assign(passeur, { x: toi.x - sg * entre(0, 3), y: toi.y + cote * dp, vx: 0, vy: 0, cap: Math.atan2(-cote, 0), lachee: 0, tenaitPasse: false });
    Object.assign(toi, { cap: Math.atan2(-Y * 0.3, sg * D) });
    const lp = lame(passeur); Object.assign(R, { x: lp.x, y: lp.y, z: 0, vx: 0, vy: 0, vz: 0, porteur: passeur.id, dernier: null });
    e.controles.A = passeur.id;
  } else if (genre === 'ecran') {
    const k = 2 / D; Object.assign(passeur, { x: Gd.x - sg * 2, y: Gd.y + (toi.y - Gd.y) * k, vx: 0, vy: 0, cap: toi.cap + Math.PI });
    const lm = lame(toi); Object.assign(R, { x: lm.x, y: lm.y, z: 0, vx: toi.vx, vy: 0, vz: 0, porteur: toi.id, dernier: null });
    e.controles.A = toi.id;
  } else {
    passeur.x = -sg * 20;
    const lm = lame(toi); Object.assign(R, { x: lm.x, y: lm.y, z: 0, vx: toi.vx, vy: 0, vz: 0, porteur: toi.id, dernier: null });
    e.controles.A = toi.id;
    if (genre === 'instantane') toi.priseT = e.t;
  }
  // le bâton : le coin (de côté), ou le neutre (vers le filet)
  const auCoin = genre !== 'ecran' && !pres && de() < 0.5, ax = xb - toi.x, ay = -toi.y, d0 = hyp(ax, ay);
  const coinCote = de() < 0.5 ? 1 : -1;
  const baton = auCoin ? { x: -ay / d0 * coinCote, y: ax / d0 * coinCote } : { x: ax / d0, y: ay / d0 };
  const H = HAUTEUR ? { haut: HAUTEUR === 'haut' } : {};
  const out = { tire: false, hors: null, z: null, y: null, but: false, arret: false };
  let tirT = null, k = 0;
  for (; k < 60 * 4; k++) {
    const t = k * DT;
    let ent = {};
    if (genre === 'reception') {
      ent[toi.id] = { x: baton.x, y: baton.y, tir: true, ...H };
      if (k === 2) ent[passeur.id] = { x: (toi.x - passeur.x), y: (toi.y - passeur.y), passe: true };
    } else if (!out.tire) {
      const tenu = genre === 'frappe' ? 0.6 : genre === 'poignet' ? 0.18 : genre === 'instantane' ? 0.05 : HAUTEUR === 'haut' ? 0.3 : 0.1;
      if (genre === 'vif') ent[toi.id] = k === 1 ? { x: baton.x, y: baton.y, tir: true, vif: true, force: 0, ...H } : { x: baton.x, y: baton.y, ...H };
      else ent[toi.id] = { x: baton.x, y: baton.y, tir: t < tenu, ...H };
    }
    const ev = avancer(e, ent, DT);
    for (const x of ev) {
      if (x.type === 'deviation' && out.tire) out.devie = (out.devie || 0) + 1;
      if (x.type === 'bloc' && out.tire) out.bloc = true;
      if (x.type === 'tir' && x.qui === toi.id && !out.tire) {
        out.tire = true; tirT = e.t; out.genre = x.uneTemps ? 'reception' : x.snap ? 'instantane' : x.revers ? (genre === 'reversPres' ? 'reversPres' : 'revers') : x.charge > 0.5 ? 'frappe' : x.poignet ? 'poignet' : 'ras';
        // où elle passe la ligne des buts : en vol droit (le frottement compte peu sur 14 m), la gravité en l'air
        const vx = R.vx, tl = (xb - R.x) / (vx || 1e-9);
        if (tl > 0) {
          const y = R.y + R.vy * tl, z = Math.max(0, R.z + R.vz * tl - G / 2 * tl * tl);
          out.y = y; out.z = z;
          out.hors = Math.abs(y) > FILET.large / 2 - RONDELLE.rayon ? 'cote' : z > FILET.haut - RONDELLE.rayon ? 'dessus' : null;
        }
        if (MODE === 'cadre') return out;
      }
      if (x.type === 'but' && x.equipe === 'A') { out.but = true; out.butDy = Math.abs(R.y - Gd.y); out.butZ = R.z; out.butPap = Gd.papillon > 0; if (process.env.BUTS) console.error('BUT', out.butDy.toFixed(2), R.z.toFixed(2), out.butPap ? 'pap' : 'deb', Gd.x.toFixed(1), Gd.y.toFixed(2), R.y.toFixed(2)); return out; }
      if (x.type === 'arret' && x.equipe === 'B') { out.arret = true; out.arretHaut = x.haut; return out; }
    }
    if (tirT && e.t - tirT > 2) return out;
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const pc = (x, n) => (n ? `${(100 * x / n).toFixed(1)} %` : '-');
  console.log(`MODE=${MODE}${HAUTEUR ? ' HAUTEUR=' + HAUTEUR : ''}, ${N} tirs par case, gardien Arrêts ${ARRETS}`);
  console.log(`| genre | Tir | tirés (genre reconnu) | hors cadre | à côté | par-dessus | hauteur au filet, médiane (m) | ${MODE === 'buts' ? 'buts |' : ''}`);
  console.log(`|---|---|---|---|---|---|---|${MODE === 'buts' ? '---|' : ''}`);
  for (const genre of GENRES) for (const tir of COTES) {
    const L = Array.from({ length: N }, (_, i) => essai(genre, tir, i)), T = L.filter(r => r.tire);
    const bon = T.filter(r => r.genre === genre).length, zs = T.map(r => r.z).filter(z => z != null).sort((a, b) => a - b);
    console.log(`| ${genre} | ${tir} | ${pc(T.length, L.length)} (${pc(bon, T.length)}) | ${pc(T.filter(r => r.hors).length, T.length)} | ${pc(T.filter(r => r.hors === 'cote').length, T.length)} | ${pc(T.filter(r => r.hors === 'dessus').length, T.length)} | ${zs.length ? zs[zs.length >> 1].toFixed(2) : '-'} |${MODE === 'buts' ? ` ${pc(L.filter(r => r.but).length, L.length)} |` : ''}`);
    if (process.env.DIAG) console.log(`   déviés ${pc(T.filter(r => r.devie).length, T.length)}, dont buts ${pc(T.filter(r => r.devie && r.but).length, T.length)} ; arrêts ${pc(T.filter(r => r.arret).length, T.length)} ; ni l'un ni l'autre ${pc(T.filter(r => !r.arret && !r.but).length, T.length)}`);
  }
}
