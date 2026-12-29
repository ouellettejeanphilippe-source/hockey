/*
 * LES CAMÉRAS DE SUR GLACE, MESURÉES (V39, tranche 1 ; JP, 20 déc. 2026, sur carte). Des matchs de l'IA contre l'IA
 * (3 × 2 min, les clubs égaux de check_possession) ; à chaque image, les caméras de js/glace-camera.js cadrent le même jeu,
 * au téléphone debout (390 × 844, au doigt), au téléphone couché (844 × 390) et à l'ordinateur (1440 × 900), comme l'écran
 * les cadre (js/sur-glace.js : La 94 un cran plus loin au téléphone debout, La télé seulement couché).
 *
 *   la rondelle       jamais hors de l'écran, aucune caméra, aucune taille (la fenêtre, `BORD`) ;
 *   devant le porteur la glace à l'écran devant un porteur lancé (plus de 3 m/s) vers le filet qu'il attaque, médiane ;
 *   le défilement     à la pointe d'un patineur (9,5 m/s), en écrans par seconde (NHL 94 : 0,51 à 0,60) ;
 *   les à-coups       le 99e centile de l'accélération de la caméra, en écrans par seconde² ;
 *   le sens           « vers le haut » : la glace tournée d'un demi-tour montre la même chose, en miroir.
 *
 * Les bornes viennent du devis (docs/refonte-v39-sur-glace-complet.md, § 9) : au téléphone couché, La 94 montre au moins
 * 12 m devant le porteur (La large : 7,1, mesuré le 19 déc.) ; au téléphone debout, La 94 défile à 0,30 écran/s au moins
 * et a moins d'à-coups que La large. Le reste se juge à l'essai (JP : *ça doit feel right, pas l'être*).
 *
 *   node scripts/check_camera.mjs        (CAMERA_MATCHS, 2 par défaut ; vingt secondes)
 */
import { readFileSync } from 'node:fs';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, premiersArrives, L, W, BLEUE, LIGNE_BUT, FILET } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { geometrie, cadrer, poser, travers, enLong, versGlace, angleEcran, auSol, pouces, cameraPour, zoomPour, champ, enRelief, CAMERAS } from '../js/glace-camera.js';
import { surLePlan } from '../js/glace-arene.js';

const DT = 1 / 60, N = +(process.env.CAMERA_MATCHS || 2);
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const VUES = {
  'téléphone debout': { w: 390, h: 844, dpr: 2, tactile: true },
  'téléphone couché': { w: 844, h: 390, dpr: 2, tactile: true },
  'ordinateur': { w: 1440, h: 900, dpr: 1, tactile: false },
};
const centile = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

// la géométrie d'abord : la projection, l'écran vers la glace et l'angle à l'écran s'accordent, dans les quatre vues
for (const axe of ['debout', 'couchee']) for (const sens of [1, -1]) {
  const G = geometrie(axe, sens);
  let ok = true;
  for (let i = 0; i < 24; i++) {
    const c = i / 24 * 2 * Math.PI, g = versGlace(G, Math.cos(angleEcran(G, c)), Math.sin(angleEcran(G, c)));
    if (Math.hypot(g.x - Math.cos(c), g.y - Math.sin(c)) > 1e-9) ok = false;
    const q = auSol(G, travers(G, 3, -2), enLong(G, 3, -2));
    if (Math.abs(q.x - 3) > 1e-9 || Math.abs(q.y + 2) > 1e-9) ok = false;
  }
  exiger(`la vue ${axe} ${sens > 0 ? '' : 'retournée '}: le bâton pousse là où on le voit à l'écran`, ok, '');
}

const BORD_PX = 0.5;   // ce qui dépasse le bord de moins d'un demi-pixel est encore à l'écran (un écart de flottant)
for (const nom of ['94', 'tele']) {
  const G = geometrie(CAMERAS[nom].axe, 1), v = VUES[nom === '94' ? 'téléphone debout' : 'téléphone couché'];
  const c = {}, e = { rondelle: { x: LIGNE_BUT, y: 6, vx: 20, vy: 0 }, patineurs: [] };
  poser(c, G, e);
  const axe = nom === '94' ? 'x' : 'y';
  for (let i = 0; i < 60; i++) cadrer(c, G, e, v, DT, nom);
  const depart = c[axe];
  let saut = 0;
  for (let i = 0; i <= 72; i++) {
    e.arret = { genre: 'degagement', point: { x: -21, y: 6 }, depuis: i * DT, reste: (72-i) * DT };
    const avant = c[axe];
    cadrer(c, G, e, v, DT, nom);
    saut = Math.max(saut, Math.abs(c[axe] - avant));
  }
  exiger(`${nom} : après un dégagement, la caméra revient sans bond avant la remise`,
    depart * c[axe] < 0 && saut < 2 && e.rondelle.x === LIGNE_BUT, `au plus ${saut.toFixed(2)} m par image`);
}
const R = {};
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `camera-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  const cams = [];
  for (const [vn, v] of Object.entries(VUES)) for (const nom of Object.keys(CAMERAS)) for (const sens of [1, -1]) {
    if (cameraPour(nom, v) !== nom) continue;
    const G = geometrie(CAMERAS[nom].axe, sens), c = { k: 20, x: 0, y: 0, vx: 0, vy: 0, vp: 0, vq: 0 };
    poser(c, G, e);
    const cle = `${vn}|${nom}|${sens}`;
    R[cle] = R[cle] || { devant: [], hors: 0, jeu: 0, acc: [], k: 0, champ: null };
    cams.push({ cle, vn, v, nom, G, c, avant: null, vAvant: null });
  }
  let pas = 0;
  while (!e.match.fini && pas < 120 * 60 * 14) {
    pas++;
    avancer(e, {}, DT);
    const P = e.rondelle, porteur = P.porteur && e.patineurs.find(s => s.id === P.porteur);
    const idToi = porteur && porteur.equipe === 'A' ? porteur.id : premiersArrives(e, 'A')[0];
    const toi = e.patineurs.find(s => s.id === idToi);
    const enJeu = e.enJeu && !e.arret && !e.mej && !(e.match.bagarre || e.match.ronde);
    for (const o of cams) {
      const { v, G, c } = o, r = R[o.cle];
      cadrer(c, G, e, v, DT, o.nom, { toi, zoom: zoomPour(v) });
      r.k = c.k; r.champ = champ(c, G, v);
      const px = G.axe === 'debout' ? v.h : v.w, ici = { x: c.y * c.k, y: c.x * c.k };
      if (o.avant) {
        const vit = Math.hypot(ici.x - o.avant.x, ici.y - o.avant.y) / DT;
        if (o.vAvant != null && enJeu) r.acc.push(Math.abs(vit - o.vAvant) / DT / px);
        o.vAvant = vit;
      }
      o.avant = ici;
      if (!enJeu) continue;
      r.jeu++;
      // la rondelle à l'écran (son point au sol)
      const sx = v.w / 2 + (travers(G, P.x, P.y) - c.y) * c.k, sy = v.h / 2 - (enLong(G, P.x, P.y) * G.cos - c.x) * c.k;
      // un demi-pixel au bord (20 déc. 2026) : la rondelle qui longe la bande, la caméra arrêtée à la bande, tombait à 390,0001 px sur 390
      if (sx < -BORD_PX || sx > v.w + BORD_PX || sy < -BORD_PX || sy > v.h + BORD_PX) r.hors++;
      if (porteur && Math.hypot(porteur.vx, porteur.vy) > 3) {
        const att = e.equipes[porteur.equipe].attaque;
        if (Math.sign(porteur.vx) !== att) continue;
        // le bord de l'écran du côté où il attaque, en m de glace le long de la patinoire
        const bas = v.h - pouces(v);
        let bord;
        if (G.axe === 'debout') { const d = enLong(G, att, 0), yE = d > 0 ? 0 : bas; bord = G.sens * (c.x + (v.h / 2 - yE) / c.k) / G.cos; }
        else { const d = travers(G, att, 0); bord = G.sens * (c.y + d * v.w / (2 * c.k)); }
        r.devant.push(Math.max(0, Math.min(att * (bord - porteur.x), L / 2 - att * porteur.x)));
      }
    }
  }
}

const f1 = x => (Math.round(x * 10) / 10).toLocaleString('fr-CA'), f2 = x => (Math.round(x * 100) / 100).toLocaleString('fr-CA');
for (const [cle, r] of Object.entries(R)) {
  const [vn, nom, sens] = cle.split('|'), v = VUES[vn], G = geometrie(CAMERAS[nom].axe, 1);
  const defile = 9.5 * r.k * (G.axe === 'debout' ? G.cos / v.h : 1 / v.w);
  if (sens === '1') informer(`${vn}, ${CAMERAS[nom].nom}`, `un joueur ${Math.round(1.8 * r.k)} px ; ${f1(r.champ.long)} m de long, ${f1(r.champ.large)} m de large ; défile à ${f2(defile)} écran/s ; ${f1(centile(r.devant, 0.5))} m devant le porteur ; à-coups ${f1(centile(r.acc, 0.99))}`);
  exiger(`${vn}, ${CAMERAS[nom].nom}${sens === '1' ? '' : ', vers le haut'} : la rondelle ne sort jamais de l'écran`, r.hors === 0, `${r.hors} images sur ${r.jeu}`);
}
/* Le tableau ne cache plus le bout de la glace (JP, 24 déc. 2026 : *pas cacher le haut*) : debout, la rondelle au filet du haut, la bande du
   fond et le filet sont à l'écran sous le tableau, dans les deux sens. */
for (const nom of Object.keys(CAMERAS)) for (const sens of [1, -1]) {
  const v = { ...VUES['téléphone debout'], haut: 118 };
  if (cameraPour(nom, v) !== nom) continue;
  const G = geometrie(CAMERAS[nom].axe, sens), c = { k: 20, x: 0, y: 0, vx: 0, vy: 0, vp: 0, vq: 0 };
  const e = nouveauMatch({ graine: 'haut', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  e.mej = null; e.arret = null; Object.assign(e.rondelle, { x: sens * (L / 2 - 1.5), y: 0, vx: 0, vy: 0, porteur: null });
  poser(c, G, e);
  for (let i = 0; i < 600; i++) cadrer(c, G, e, v, DT, nom, { toi: e.patineurs[0], zoom: zoomPour(v) });
  const fond = v.h / 2 - (L / 2 * G.cos - c.x) * c.k;
  exiger(`${CAMERAS[nom].nom}${sens > 0 ? '' : ', vers le haut'} : le bout de la glace reste sous le tableau`, fond >= v.haut - 1 && fond < v.haut + 0.2 * v.h, `la bande du fond à ${Math.round(fond)} px, le tableau à ${v.haut}`);
}
/* La large monte au filet dès que la rondelle entre dans la zone (JP, 25 déc. 2026, sur sa capture : le tableau cachait le gardien du
   haut) : la rondelle à 4 m passé la ligne bleue, dans le coin ou au centre, la barre du filet est sous le tableau. */
for (const sens of [1, -1]) for (const y of [0, -9]) {
  const v = { ...VUES['téléphone debout'], haut: 118 }, G = geometrie('debout', sens), c = { k: 20, x: 0, y: 0, vx: 0, vy: 0, vp: 0, vq: 0 };
  const e = nouveauMatch({ graine: 'filet', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  e.mej = null; e.arret = null; Object.assign(e.rondelle, { x: sens * (BLEUE + 4), y, vx: 0, vy: 0, porteur: null });
  poser(c, G, e);
  for (let i = 0; i < 600; i++) cadrer(c, G, e, v, DT, 'large', { toi: e.patineurs[0], zoom: zoomPour(v) });
  const barre = v.h / 2 - ((LIGNE_BUT + FILET.profond) * G.cos + FILET.haut * G.sin - c.x) * c.k, ici = v.h / 2 - (sens * e.rondelle.x * G.cos - c.x) * c.k;
  exiger(`La large${sens > 0 ? '' : ', vers le haut'} : la rondelle ${y ? 'dans le coin' : 'au centre'} de la zone, leur filet est sous le tableau`, barre >= v.haut - 1 && ici < v.h - pouces(v), `le haut du filet à ${Math.round(barre)} px, le tableau à ${v.haut}, la rondelle à ${Math.round(ici)}`);
}
const R94 = s => R[`${s}|94|1`], RL = s => R[`${s}|large|1`];
borne('au téléphone couché, La 94 : m devant le porteur, médiane (La large : 7,1 le 19 déc.)', centile(R94('téléphone couché').devant, 0.5), 12, 40);
// JP, 20 déc. 2026, après avoir joué : *caméra moins proche NHL 94* — des joueurs de 44 à 48 px (53 avant, La large 36), et au
// moins autant de glace devant le porteur qu'avant (15,7 m à 53 px) ; le défilement baisse avec (0,30 à 53 px, La large 0,20).
// JP, 29 déc. 2026, sur cartes : « 2 : plus de glace » puis « Oui, 37 à 41 px » (39 à l'échelle de la glace, 48 dessinés avec `GROSSEUR`).
borne('au téléphone debout, La 94 : un joueur de 1,8 m, en px', 1.8 * R94('téléphone debout').k, 37, 41);
borne('au téléphone debout, La 94 : m devant le porteur, médiane (15,7 à 53 px)', centile(R94('téléphone debout').devant, 0.5), 15.7, 40);
borne('au téléphone debout, La 94 : le défilement à la pointe, écran/s (La large : 0,20)', 9.5 * R94('téléphone debout').k * geometrie('debout', 1).cos / 844, 0.22, 0.6);
exiger('au téléphone debout, La 94 a moins d\'à-coups que La large', centile(R94('téléphone debout').acc, 0.99) <= centile(RL('téléphone debout').acc, 0.99), `${f1(centile(R94('téléphone debout').acc, 0.99))} contre ${f1(centile(RL('téléphone debout').acc, 0.99))}`);
exiger('au téléphone debout, La télé n\'est pas offerte', cameraPour('tele', VUES['téléphone debout']) === '94', '');

// CE QUE LA PAUSE DIT DE CHAQUE CAMÉRA EST VRAI (la revue du 21 déc. 2026 : « La large : toute la largeur », 19,5 m sur 25,9
// debout). Le mot de js/sur-glace.js (`MOTS_CAMERA`), lu dans la source ; chaque promesse qu'il fait, mesurée dans chaque vue.
const source = readFileSync(new URL('../js/sur-glace.js', import.meta.url), 'utf8');
const MOTS = Object.fromEntries([...source.match(/const MOTS_CAMERA = \{([^}]*)\}/)[1].matchAll(/(\w+): '((?:[^'\\]|\\.)*)'/g)].map(m => [m[1], m[2]]));
const PROMESSES = [
  [/toute la largeur/i, 'montre toute la largeur de la glace', (nom, vn) => RL(vn) && R[`${vn}|${nom}|1`].champ.large >= W - 0.1, (nom, vn) => `${f1(R[`${vn}|${nom}|1`].champ.large)} m sur ${f1(W)}`],
  [/(?<!presque )toute la (glace|longueur)/i, 'montre toute la longueur', (nom, vn) => R[`${vn}|${nom}|1`].champ.long >= L - 0.1, (nom, vn) => `${f1(R[`${vn}|${nom}|1`].champ.long)} m sur ${f1(L)}`],
  [/presque toute la (glace|longueur)/i, 'montre presque toute la longueur (85 % au moins)', (nom, vn) => R[`${vn}|${nom}|1`].champ.long >= 0.85 * L, (nom, vn) => `${f1(R[`${vn}|${nom}|1`].champ.long)} m sur ${f1(L)}`],
  [/suit ton joueur/i, 'suit ton joueur', (nom, vn) => suitTonJoueur(nom, VUES[vn]) >= 2, (nom, vn) => `elle bouge de ${f1(suitTonJoueur(nom, VUES[vn]))} m quand ton joueur passe d'un bout à l'autre`],
];
/* La caméra, la rondelle immobile au centre, ton joueur à 8 m d'un bout puis de l'autre (en long : en travers, la glace
 * tient déjà toute à l'écran couché) : de combien elle se déplace, en m. */
function suitTonJoueur(nom, v) {
  const e = nouveauMatch({ graine: 'camera-toi', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  e.mej = null; Object.assign(e.rondelle, { x: 0, y: 0, vx: 0, vy: 0, porteur: null });
  const ou = x => { const G = geometrie(CAMERAS[nom].axe, 1), c = { k: 20, x: 0, y: 0, vx: 0, vy: 0, vp: 0, vq: 0 }; poser(c, G, e); for (let i = 0; i < 300; i++) cadrer(c, G, e, v, DT, nom, { toi: { x, y: 0, vx: 0, vy: 0 }, zoom: zoomPour(v) }); return [c.x, c.y]; };
  const [a, b] = [ou(8), ou(-8)];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
for (const [nom, mot] of Object.entries(MOTS)) for (const [re, quoi, vrai, dit] of PROMESSES) {
  if (!re.test(mot)) continue;
  for (const vn of Object.keys(VUES)) if (cameraPour(nom, VUES[vn]) === nom) exiger(`${CAMERAS[nom].nom} (« ${mot} ») ${quoi}, ${vn}`, vrai(nom, vn), dit(nom, vn));
}
informer('les mots des caméras', Object.entries(MOTS).map(([k, m]) => `${CAMERAS[k].nom} : ${m}`).join(' · '));
/* ---------- les deux caméras en relief (JP, 25 déc. 2026) : ton joueur et la rondelle dans l'image, le bâton du bon côté ---------- */
exiger('sans carte graphique, les deux caméras en relief ne s\'offrent pas', cameraPour('derriere', VUES.ordinateur) === '94' && cameraPour('cote', VUES.ordinateur) === '94', '');
{
  const e = nouveauMatch({ graine: 'relief', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA }), T = {};
  const vus = Object.entries(VUES).flatMap(([vn, v]) => ['derriere', 'cote'].map(nom => ({ cle: `${vn}, ${CAMERAS[nom].nom}`, v, nom, c: {}, G: null })));
  let idToi = null;
  while (!e.match.fini && e.t < 240) {
    avancer(e, {}, DT);
    const P = e.rondelle, porteur = P.porteur && e.patineurs.find(s => s.id === P.porteur);
    idToi = porteur && porteur.equipe === 'A' ? porteur.id : premiersArrives(e, 'A')[0];
    const toi = e.patineurs.find(s => s.id === idToi), enJeu = e.enJeu && !e.arret && !e.mej && !(e.match.bagarre || e.match.ronde);
    for (const o of vus) {
      const sens = o.nom === 'derriere' ? e.equipes.A.attaque : 1;
      if (o.G?.sens !== sens) { o.G = geometrie(CAMERAS[o.nom].axe, sens); o.c.r = null; }
      const C = enRelief(o.c, o.G, e, { ...o.v, relief: true }, DT, o.nom, toi), r = T[o.cle] ||= { n: 0, rondelle: 0, toi: 0, envers: 0, saut: 0 };
      if (!enJeu) continue;
      const dedans = q => { const p = surLePlan(C, q.x, q.y); return p.k > 0 && p.x > 0 && p.x < C.w && p.y > 0 && p.y < C.h; };
      r.n++; if (!dedans(P)) r.rondelle++; if (!dedans(toi)) r.toi++;
      // un pas vers la droite de la vue va vers la droite de l'écran, un pas vers le haut y monte
      const d = versGlace(o.G, 1, 0), h = versGlace(o.G, 0, -1), p = surLePlan(C, toi.x, toi.y), pd = surLePlan(C, toi.x + d.x, toi.y + d.y), ph = surLePlan(C, toi.x + h.x, toi.y + h.y);
      if (p.k > 0 && (pd.x <= p.x || ph.y >= p.y)) r.envers++;
    }
  }
  for (const [cle, r] of Object.entries(T)) {
    exiger(`${cle} : le bâton pousse là où on le voit`, r.envers === 0, `${r.envers} images sur ${r.n}`);
    exiger(`${cle} : la rondelle reste dans l'image 96 fois sur 100, ton joueur 90 (il change d\'un coup quand la rondelle change de main)`, r.rondelle <= r.n * 0.04 && r.toi <= r.n * 0.1, `rondelle ${(100 - r.rondelle / r.n * 100).toFixed(1)} %, joueur ${(100 - r.toi / r.n * 100).toFixed(1)} %`);
  }
}
verdict('Sur glace - les caméras');
