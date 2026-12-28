/*
 * LA GLACE OÙ LES TIRS APPARAISSENT (JP, 27 oct. 2026 : *j'aime bien de voir les tirs sur la glace apparaître* ;
 * *créer une localisation pour chaque tir selon les icônes du joueur et de ses coéquipiers* ; *les tirs avec position
 * inspirée du texte qui décrit le but dans le sommaire*). La vue de la patinoire de GM Connected, à notre façon.
 *
 * Le moteur ne calcule AUCUNE coordonnée : il joue des événements (MOTEUR.md, « l'événement est le lancer »). La
 * position d'un tir est donc ILLUSTRATIVE, tirée de ce que la feuille sait vraiment :
 *   - la chance du lancer (`p`) dit la distance : un tir dangereux se pose près du filet, un tir ordinaire loin ;
 *   - le rôle du tireur (ses badges : 🎯 sniper, 💪 power forward, 🅰 passeur, 🛑 défensif…) dit l'endroit d'où il
 *     tire — le sniper au cercle, le power forward devant le filet, le défenseur à la pointe ;
 *   - l'accord de son trio (`acc`, `AFFINITES` : ses coéquipiers) pousse la zone — « la passe et le tir » vers la
 *     fente, « les rebonds » devant le filet, « la sortie rapide » en échappée ;
 *   - un BUT se pose là où le texte du sommaire le dit (`recitDeBut`, js/recit.js : « décoche du cercle gauche »,
 *     « dans l'enclave », « file en échappée »), du côté qu'il dit : si le sommaire décrit un but, la glace le montre ;
 * Le nombre de points, leur camp, leur ordre, le tireur et le danger sont ceux de la feuille ; l'emplacement exact ne
 * l'est pas, et l'écran ne le prétend pas. Pur : la même feuille pose les mêmes points (`hache`). Aucune cote.
 */
import { badgesDe, AFFINITES, getPlayerKey } from './sim.js';
import { recitDeBut } from './recit.js';
import { deNom, hache } from './util.js';

/* La patinoire, en pieds : 200 de long, 85 de large ; la ligne de but à 11 pieds de la bande, la bleue à 75 et 125. */
export const LONGUEUR = 200, LARGEUR = 85;
const BUT_X = 189, MILIEU = 42.5;

/*
 * Les zones d'une moitié d'attaque, en (u, v) : `u` les pieds devant la ligne de but, `v` l'écart au centre
 * (le côté se tire). `pres` : une zone de danger, près du filet. Le cercle des mises en jeu est à 20 pieds de la
 * ligne de but et à 22 du centre ; la bleue, à 64 pieds.
 */
export const ZONES = {
  crease: { nom: 'devant le filet', u: [3, 9], v: [0, 7], pres: true },
  angle: { nom: 'd\'un angle fermé', u: [4, 12], v: [12, 22], pres: true },
  enclave: { nom: 'dans l\'enclave', u: [10, 24], v: [0, 12], pres: true },
  echappee: { nom: 'en échappée', u: [14, 40], v: [0, 8], pres: true },
  cercle: { nom: 'du cercle', u: [16, 32], v: [16, 30], pres: false },
  aile: { nom: 'de l\'aile', u: [30, 50], v: [26, 38], pres: false },
  pointe: { nom: 'de la pointe', u: [52, 68], v: [0, 16], pres: false },
  ligneBleue: { nom: 'de la ligne bleue', u: [50, 66], v: [16, 34], pres: false },
};
const CLES = Object.keys(ZONES);

/*
 * LE TEXTE DIT LA ZONE. Les mots du sommaire (`GESTES`, js/recit.js) et du commentateur (js/commentaire.js) nomment
 * l'endroit ; le premier motif qui colle gagne, du plus précis au plus général. Un texte sans lieu (« bat Dryden d'un
 * tir des poignets ») ne dit rien : la zone vient alors du modèle.
 */
const MOTS = [
  ['echappee', /échappée|file seul|défensive de vitesse|passe la défense|en solo devant|pleine course|rondelle libre|zone neutre|remonte (toute|la rondelle)|entre les deux défenseurs/i],
  ['pointe', /pointe|boulet|canonne|lancer frappé|tir sec de loin/i],
  ['ligneBleue', /ligne bleue|entrée de zone/i],
  ['cercle', /cercle/i],
  ['aile', /sur l'aile|à l'aile|sur la bande|la bande|par l'extérieur/i],
  ['angle', /angle fermé|petit côté|contourne le filet|derrière le filet|deuxième poteau|au poteau|d'un côté/i],
  ['crease', /bout portant|devant le filet|mêlée|cohue|retour|dévi|s'acharne|circulation|pousse la rondelle|se libère devant|forêt de jambes|lucarne|barre horizontale|jambières|se couche/i],
  ['enclave', /enclave|deuxième vague|se démarque|seul devant|se présente seul|devant|sur réception|prend son temps|feinte|revirement|garde la rondelle|termine lui-même/i],
];
/* Le côté que le texte dit, vu du tireur qui regarde le filet : −1 la gauche, +1 la droite, 0 rien. */
export function coteDuTexte(texte) {
  const t = String(texte || '');
  return /\bgauche\b/i.test(t) ? -1 : /\bdroite\b/i.test(t) ? 1 : 0;
}
export function zoneDuTexte(texte) {
  const t = String(texte || '');
  for (const [zone, re] of MOTS) if (re.test(t)) return zone;
  return null;
}

/* D'où tire chaque rôle (les poids d'une zone) : un attaquant, puis un défenseur. */
const POIDS_F = {
  sniper: { cercle: 3, enclave: 3, crease: 1, aile: 1, angle: 0.5, ligneBleue: 0.3 },
  power: { crease: 4, enclave: 2, angle: 1.5, cercle: 0.7 },
  passeur: { aile: 2.5, cercle: 2, enclave: 2, ligneBleue: 0.7 },
  deuxsens: { enclave: 2, cercle: 1.5, crease: 1.5, aile: 1 },
  checker: { enclave: 2, crease: 2, angle: 1, echappee: 0.8 },
  energie: { crease: 3, enclave: 1.5, angle: 1.5 },
  bagarreur: { crease: 3.5, angle: 1.5, enclave: 0.8 },
  aucun: { enclave: 1.5, cercle: 1.5, crease: 1.5, aile: 1, angle: 1 },
};
const POIDS_D = {
  offensif: { pointe: 4, ligneBleue: 3, cercle: 1, enclave: 0.7 },
  manieur: { ligneBleue: 3.5, pointe: 2, aile: 1.5 },
  defensif: { pointe: 4, ligneBleue: 1.5 },
  physique: { pointe: 3, ligneBleue: 2 },
  deuxsens: { pointe: 3, ligneBleue: 2.5, cercle: 0.7 },
  aucun: { pointe: 3, ligneBleue: 2 },
};
/* L'accord du trio (AFFINITES) pousse des zones : ses coéquipiers, dits par leurs rôles. */
const ACCORDS = {
  tir: { enclave: 2, cercle: 1.5 },          // la passe et le tir : le tir sur réception, dans la fente
  filet: { crease: 2.5, enclave: 1.5 },      // l'enclave : devant le filet
  rebonds: { crease: 3, angle: 1.5 },        // les rebonds : sur le retour
  echec: { crease: 1.8, enclave: 1.3 },      // l'échec avant : une rondelle volée, tout près
  energie: { crease: 1.6 },                  // les plombiers : au ras du filet
  trappe: { aile: 1.5, ligneBleue: 1.5 },    // la trappe : peu de danger, de loin
  sortie: { echappee: 3, aile: 1.5 },        // la sortie rapide : en échappée
  pointe: { pointe: 1.5, crease: 2 },        // la pointe et l'écran : un tir de loin, une déviation
};

/* Le rôle principal d'un tireur : son premier badge (js/sim.js `badgesDe`), ou rien. */
function roleDuTireur(p) {
  const b = p ? badgesDe(p)[0] : null;
  return b ? { cle: b.cle, ico: b.ico, nom: b.nom } : null;
}

/*
 * LE MODÈLE : la zone d'un tir d'après ce que la feuille sait. `t` va de 0 (un tir de loin, sans danger) à 1 (le plus
 * dangereux) et tient la distance : les zones de danger pèsent plus quand `t` monte, les zones de loin pèsent moins.
 */
export function zoneDuModele({ tireur, acc = null, p = null, mode = null, special = null, but = false, cle }) {
  const defenseur = !!tireur && /^(D|LD|RD)$/.test(tireur.p);
  const role = roleDuTireur(tireur);
  const base = (defenseur ? POIDS_D : POIDS_F)[role ? role.cle : 'aucun'] || (defenseur ? POIDS_D : POIDS_F).aucun;
  const pp = p != null ? p : (but ? 0.2 : 0.09);
  let t = Math.max(0, Math.min(1, (pp - 0.03) / 0.22));
  if (but) t = Math.max(t, 0.5);                         // un but vient de près, plus souvent
  if (special === 'reussie') t = Math.max(t, 0.65);
  const poids = {};
  for (const k of CLES) {
    let w = base[k] || 0.05;
    const pres = ZONES[k].pres;
    w *= pres ? 0.3 + 1.7 * t : 1.7 - 1.4 * t;
    if (!defenseur && acc && ACCORDS[acc] && ACCORDS[acc][k]) w *= ACCORDS[acc][k];
    if (defenseur && acc === 'pointe' && ACCORDS.pointe[k]) w *= ACCORDS.pointe[k];
    if (mode === 'AN') w *= (k === 'cercle' || k === 'enclave' || k === 'pointe') ? 1.5 : 1;
    if (mode === 'DN') w *= k === 'echappee' ? 3 : 0.7;
    if (special === 'etouffee') w *= pres ? 0.4 : 1.6;
    poids[k] = w;
  }
  let r = hache('zone', cle) * CLES.reduce((s, k) => s + poids[k], 0);
  for (const k of CLES) { r -= poids[k]; if (r <= 0) return k; }
  return CLES[CLES.length - 1];
}

/* Un point de la zone, pour un camp qui attaque vers la droite (+1) ou la gauche (−1). */
function pointDansLaZone(zone, sens, cle, cote = 0) {
  const Z = ZONES[zone] || ZONES.enclave;
  const lerp = ([a, b], h) => a + (b - a) * h;
  const u = lerp(Z.u, hache('u', cle));
  const v = lerp(Z.v, hache('v', cle)) * (cote || (hache('cote', cle) < 0.5 ? -1 : 1));
  const x = sens === 1 ? BUT_X - u : LONGUEUR - BUT_X + u;
  return { x: Math.round(x * 10) / 10, y: Math.round((MILIEU + (sens === 1 ? v : -v)) * 10) / 10 };
}

/*
 * LA POSITION D'UN TIR. `e` est un événement du direct : { type: 'arret' | 'but', cote, instant, tireur, p, acc, mode,
 * special, but }. Un but prend la zone de son texte du sommaire quand il en dit une ; tout le reste, le modèle.
 */
export function positionDuTir(e) {
  const but = e.type === 'but';
  const joueur = but ? (e.but && e.but.marqueur) : e.tireur;
  const cle = `${e.cote}|${(e.instant || 0).toFixed(3)}|${joueur && joueur.n ? joueur.n : '?'}`;
  const info = but ? e.but : e;
  let texte = null, zone = null, cote = 0;
  if (but && e.but && e.but.marqueur) {
    // Le même texte que le sommaire (js/bilan.js lit `recitDeBut(b)` sur ce but) : le même objet, la même phrase.
    try { texte = recitDeBut(e.but); } catch { texte = null; }
    zone = zoneDuTexte(texte);
    cote = coteDuTexte(texte);
  }
  const duTexte = !!zone;
  if (!zone) zone = zoneDuModele({ tireur: joueur, acc: info.acc || null, p: info.p != null ? info.p : null, mode: info.mode || (info.an ? 'AN' : info.dn ? 'DN' : null), special: info.special || null, but, cle });
  const per = e.instant >= 60 ? 4 : Math.min(3, Math.floor((e.instant || 0) / 20) + 1);
  const sens = per === 2 ? (e.cote === 'A' ? -1 : 1) : (e.cote === 'A' ? 1 : -1);
  const { x, y } = pointDansLaZone(zone, sens, cle, cote);
  return { x, y, zone, cote, duTexte, texte, role: roleDuTireur(joueur), accord: info.acc ? (AFFINITES.find(a => a.cle === info.acc) || {}).nom || null : null, but };
}

/* ---------- le dessin : la patinoire en SVG, aplat, sans effet ---------- */

/* Le rayon d'un point : un but se voit, un tir étouffé s'efface. */
const rayon = e => (e.type === 'but' ? 3.6 : e.special === 'etouffee' ? 1.7 : 2.3);

const CERCLES = [[169, 20.5], [169, 64.5], [31, 20.5], [31, 64.5]];
/* `debout` : la même glace, tournée d'un quart de tour (x = 0 en bas, x = 200 en haut), pour l'écran vertical du match à cartes. */
function patinoireSvg(debout = false) {
  const l = (x1, y1, x2, y2, cls) => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  return `<svg class="gl-svg" viewBox="${debout ? `0 0 ${LARGEUR} ${LONGUEUR}` : `0 0 ${LONGUEUR} ${LARGEUR}`}" role="img" aria-label="La patinoire : chaque tir, là où il s'est posé (emplacement illustratif)" preserveAspectRatio="xMidYMid meet">
    <g${debout ? ` transform="translate(0 ${LONGUEUR}) rotate(-90)"` : ''}>
    <defs><radialGradient id="glLumiere" cx="50%" cy="42%" r="70%"><stop offset="0" class="gl-clair"/><stop offset="1" class="gl-ombre"/></radialGradient></defs>
    <rect class="gl-glace" x="1" y="1" width="${LONGUEUR - 2}" height="${LARGEUR - 2}" rx="27.5" ry="27.5" fill="url(#glLumiere)"/>
    <path class="gl-trace-lame" d="M34 20 q22 14 48 6 M120 66 q26 -18 52 -8 M62 70 q14 -22 40 -22 M140 14 q-10 16 8 30 M22 52 q10 12 30 12"/>
    <rect class="gl-plinthe" x="2.3" y="2.3" width="${LONGUEUR - 4.6}" height="${LARGEUR - 4.6}" rx="26.3" ry="26.3"/>
    ${l(100, 1, 100, LARGEUR - 1, 'gl-rouge')}${l(75, 1, 75, LARGEUR - 1, 'gl-bleue')}${l(125, 1, 125, LARGEUR - 1, 'gl-bleue')}
    ${l(11, 6, 11, LARGEUR - 6, 'gl-but')}${l(189, 6, 189, LARGEUR - 6, 'gl-but')}
    <circle class="gl-cercle gl-rouge" cx="100" cy="${MILIEU}" r="15"/>
    ${CERCLES.map(([x, y]) => `<circle class="gl-cercle" cx="${x}" cy="${y}" r="15"/><circle class="gl-point" cx="${x}" cy="${y}" r="1.4"/>`).join('')}
    <path class="gl-creux" d="M189 ${MILIEU - 6} a6 6 0 0 0 0 12 z"/><path class="gl-creux" d="M11 ${MILIEU - 6} a6 6 0 0 1 0 12 z"/>
    <rect class="gl-filet" x="189" y="${MILIEU - 3}" width="3" height="6"/><rect class="gl-filet" x="8" y="${MILIEU - 3}" width="3" height="6"/>
    <g class="gl-tirs"></g>
    </g>
  </svg>`;
}

/*
 * OÙ SE TIENNENT LES DIX PATINEURS, selon le jeu (`lectureDuJeu`, js/combat.js) : pour le club qui a la rondelle (il défend
 * x = 11 et attaque x = 189) et pour l'autre, la place de chaque attaquant et de chaque défenseur à la sortie de zone, en
 * zone neutre et en zone adverse. ILLUSTRATIF, comme les points des tirs : le moteur ne calcule aucune coordonnée.
 */
const PLACES = {
  sortie: { avec: { D: [[22, 50], [30, 22]], F: [[48, 44], [60, 70], [62, 16]] }, sans: { F: [[36, 46], [46, 66], [42, 24]], D: [[84, 30], [88, 58]] } },
  neutre: { avec: { D: [[64, 50], [72, 26]], F: [[98, 44], [112, 68], [114, 18]] }, sans: { F: [[108, 40], [122, 70], [120, 22]], D: [[132, 30], [134, 56]] } },
  zone: { avec: { D: [[128, 62], [128, 24]], F: [[170, 46], [158, 72], [164, 22]] }, sans: { F: [[160, 44], [150, 64], [148, 30]], D: [[174, 34], [176, 54]] } },
};
PLACES.tir = PLACES.zone;
/* Une pose de la glace par 900 ms ; à quatre minutes de jeu par seconde et plus, seulement la rondelle, et le tireur 800 ms à chaque tir. */
const POSE = 900, RAPIDE = 4, TIREUR_VU = 800;
/* LE JUS D'UN MOMENT (JP, 15 déc. 2026 : *c'est le juice qui fuck, pas le concept* ; *assez rapide pour pas nuire au rythme, assez longue pour être lisible*) :
   la rondelle met `VOL` ms à se rendre au filet, le geste d'un visage (il tire, il arrête, il entre) dure `GESTE` ms, et la glace attend `TENUE` ms avant sa pose suivante. */
const VOL = 420, GESTE = 700, TENUE = { arret: 1000, but: 1600, coup: 1000, bagarre: 1300, melee: 1000, punition: 1000, vol: 500 };
/* Chaque geste est nommé (JP, 16 déc. 2026, sur carte : « Garder le mouvement, nommer ») : le mot dit qui fait quoi à qui, jamais le geste seul. Il se dit dans la
   ligne sous la glace, jamais sur elle (JP, 18 déc. 2026 : *pas de texte par dessus le jeu, visuel plus clean et lisible*). */
const MOTS_DU_MOMENT = { coup: (a, b) => `${a} frappe ${b}`, bagarre: (a, b) => `Bagarre · ${a} contre ${b}`, melee: (a, b) => `Mêlée · ${a} et ${b}`, punition: a => `Punition · ${a}` };
const MOTS_DU_JEU = { sortie: 'sortie de zone', neutre: 'en zone neutre', zone: 'dans la zone de', tir: 'au tir, dans la zone de' };
/* Chaque joueur prend une place de son poste ; un attaquant de trop prend une place de défenseur, et l'inverse. Son petit écart à la place est le sien pour le
   match : un visage ne bouge que quand le jeu change de tiers, et les dix glissent ensemble. */
function placer(vue, places, miroir) {
  const libres = { F: places.F.slice(), D: places.D.slice() }, out = [];
  for (const g of ['F', 'D']) for (const p of vue[g]) {
    const pt = libres[g].shift() || libres[g === 'F' ? 'D' : 'F'].shift(); if (!pt) continue;
    const k = getPlayerKey(p), x = pt[0] + (hache(k, 'x') - 0.5) * 6, y = Math.max(7, Math.min(78, pt[1] + (hache(k, 'y') - 0.5) * 6));
    out.push({ p, k, x: miroir ? LONGUEUR - x : x, y: miroir ? LARGEUR - y : y });
  }
  return out;
}

/*
 * LA GLACE D'UN DIRECT : un conteneur, deux camps (`couleurs` : { A, B }, des couleurs CSS), un nom de joueur.
 * `ajouter(e)` pose un point (un fondu, une seule fois) et dit le dernier tir dessous ; `vider()` repart à zéro.
 * `jouer(L, t)` (le match à cartes ; JP, 14 déc. 2026 : *mettre les faces, qui a la puck*) pose les dix visages là où le
 * jeu se tient, cercle d'or le porteur, allume la zone à la couleur de son club, dit la phrase et penche l'élan ; `visage`
 * rend le visage d'un joueur, `tags` le court nom de chaque club. Un visage garde son nœud d'une lecture à l'autre : il glisse.
 * SUR LA GLACE, RIEN D'ÉCRIT (V36 ; JP, 18 déc. 2026 : *pas de texte par dessus le jeu*) : les visages, la rondelle, la zone, la
 * lueur du but ; ce qui se dit va dans la ligne dessous (`.gl-dit`), en deux lignes : qui fait quoi, puis où ou contre qui (`dire`).
 */
export function creerGlace(conteneur, { couleurs, nomDe = p => (p && p.n) || '', visage = null, tags = null, debout = null, tireurs = false } = {}) {
  conteneur.innerHTML = `<div class="gl-cadre${debout ? ' debout' : ''}">${patinoireSvg(!!debout)}</div><div class="gl-dit" aria-live="off"></div>`;
  const NS = 'http://www.w3.org/2000/svg';
  const g = conteneur.querySelector('.gl-tirs'), dit = conteneur.querySelector('.gl-dit'), cadre = conteneur.querySelector('.gl-cadre');
  conteneur.style.setProperty('--gl-a', couleurs.A);
  conteneur.style.setProperty('--gl-b', couleurs.B);
  let n = 0, jeu = null, pose = 0, tireur = null, vu = null;
  const faces = new Map();
  const monter = () => {
    cadre.insertAdjacentHTML('beforeend', '<div class="gl-jeu"><i class="gl-zone"></i><i class="gl-lueur" hidden></i><i class="gl-rondelle"></i><i class="gl-choc" hidden></i><span class="gl-face gl-tireur" hidden></span></div>');
    if (!tireurs) conteneur.insertAdjacentHTML('beforeend', `<div class="gl-elan" role="img" aria-label="L'élan du match"><span class="a">${tags.A}</span><i><u></u></i><span class="b">${tags.B}</span></div>`);
    jeu = cadre.querySelector('.gl-jeu');
  };
  // LA GLACE DEBOUT (JP, 15 déc. 2026 : *la glace peut être verticale sur écran vertical pour plus de lisibilité ?*) : `debout` nomme le club qui attaque vers le haut,
  // toujours le tien, son filet en bas près de ta main. Les coordonnées restent celles d'une glace couchée (x sur la longueur) ; `en` les tourne.
  const en = (el, x, y) => { if (debout) { el.style.left = `${y / LARGEUR * 100}%`; el.style.top = `${100 - x / LONGUEUR * 100}%`; } else { el.style.left = `${x / LONGUEUR * 100}%`; el.style.top = `${y / LARGEUR * 100}%`; } };
  const lieu = el => (debout ? [(100 - parseFloat(el.style.top)) / 100 * LONGUEUR, parseFloat(el.style.left) / 100 * LARGEUR] : [parseFloat(el.style.left) / 100 * LONGUEUR, parseFloat(el.style.top) / 100 * LARGEUR]);
  const $ = sel => jeu.querySelector(sel);
  // Rejoue une animation CSS sur un élément : la classe retirée, puis remise au dessin suivant.
  // La classe part quand SON animation finit, pas à une minuterie : celle d'un geste d'avant coupait le suivant.
  const fins = new WeakMap();
  const rejouer = (el, classe, ms = GESTE) => { clearTimeout(fins.get(el)); el.classList.remove(classe); void el.offsetWidth; el.classList.add(classe); fins.set(el, setTimeout(() => el.classList.remove(classe), ms + 50)); };
  // LA LIGNE DE LA GLACE : qui fait quoi (`fort`, du HTML déjà échappé), puis où ou contre qui (`detail`) ; deux lignes réservées, la glace ne bouge pas.
  const dire = (fort, detail = '') => { dit.innerHTML = `<strong>${fort}</strong>${detail ? `<span>${detail}</span>` : ''}`; };
  const tenir = ms => { pose = performance.now() - POSE + ms; };
  // LES TIREURS SEULS (le Rogue ; JP, 25 déc. 2026, sur maquettes) : sans les dix patineurs, la glace garde la rondelle, montre le visage de qui tire, et laisse celui de chaque buteur.
  if (tireurs && visage) { monter(); jeu.classList.add('rapide'); en($('.gl-rondelle'), LONGUEUR / 2, LARGEUR / 2); }
  const faceDe = (c, p) => (p ? faces.get(`${c}:${getPlayerKey(p)}`) : null);
  // Couchée : A attaque à droite, sauf en deuxième période (comme les points des tirs). Debout : ton club attaque toujours vers x = 200, le haut.
  const aDroiteA = t => ((t >= 60 ? 4 : Math.min(3, Math.floor(t / 20) + 1)) === 2) !== true;
  const versLeBout = (cote, t) => (debout ? cote === debout : aDroiteA(t) === (cote === 'A'));
  const tourner = (pos, e) => (debout && (aDroiteA(e.instant) === (e.cote === 'A')) !== (e.cote === debout) ? { ...pos, x: LONGUEUR - pos.x, y: LARGEUR - pos.y } : pos);
  /* UN TIR. Le match en compte une soixantaine, deux par seconde à ×2 : seuls ceux où le direct retient l'horloge (un arrêt dangereux, un but) ont leur moment
     entier, le tireur qui s'avance là où il tire, cerclé d'or, la rondelle au filet, le gardien qui l'arrête (un éclair blanc) ou le filet qui s'allume ; la ligne
     dit « X tire », puis « Arrêt · G » ou « But · X ». Un tir ordinaire, c'est la rondelle qui file du tireur au filet, et son point : rien n'attend. */
  const tirer = (e, pos, joueur) => {
    const zone = ZONES[pos.zone].nom;
    if (e.type !== 'but' && !e.danger) {
      const el = faceDe(e.cote, joueur), droite = versLeBout(e.cote, e.instant), r = $('.gl-rondelle');
      if (el) rejouer(el, 'tire');
      dire(`Tir · ${nomDe(joueur)}`, zone);
      r.style.transition = 'none'; en(r, pos.x, pos.y); void r.offsetWidth; r.style.transition = `left ${VOL}ms ease-in, top ${VOL}ms ease-in`; en(r, droite ? 189 : 11, LARGEUR / 2);
      return;
    }
    const el = faceDe(e.cote, joueur), droite = versLeBout(e.cote, e.instant), fx = droite ? 189 : 11, but = e.type === 'but', r = $('.gl-rondelle');
    for (const f of faces.values()) f.classList.remove('porteur');
    if (el) { el.style.transition = `left ${VOL}ms ease-out, top ${VOL}ms ease-out`; en(el, pos.x, pos.y); el.classList.add('porteur'); rejouer(el, 'tire'); setTimeout(() => { el.style.transition = ''; }, VOL + 40); }
    dire(`${nomDe(joueur)} tire`, zone);
    r.style.transition = 'none'; en(r, pos.x + (droite ? 4 : -4), pos.y); void r.offsetWidth; r.style.transition = `left ${VOL}ms ease-in, top ${VOL}ms ease-in`; en(r, fx, LARGEUR / 2);
    setTimeout(() => {
      if (!jeu.isConnected) return;
      const gardien = faceDe(e.cote === 'A' ? 'B' : 'A', e.gardien), lueur = $('.gl-lueur');
      if (but) { en(lueur, fx, LARGEUR / 2); lueur.hidden = false; rejouer(lueur, 'vu'); if (el) rejouer(el, 'marque'); } else if (gardien) rejouer(gardien, 'arrete');
      // Debout, la glace est la tienne : ton but se dit en vert, le leur en rouge.
      dire(but ? `<span class="${debout ? (e.cote === debout ? 'bon' : 'moins') : ''}">But · ${nomDe(joueur)}</span>` : e.gardien ? `Arrêt · ${nomDe(e.gardien)}` : 'Arrêt', but ? zone : `${nomDe(joueur)} tire, ${zone}`);
    }, VOL);
    tenir(VOL + TENUE[e.type]); vu = null;
  };
  return {
    get n() { return n; },
    /* Le temps que la glace prend pour jouer et nommer ce moment : le direct retient l'horloge au moins ça. */
    tenue: e => (e.type === 'arret' || e.type === 'but' ? VOL : 0) + (TENUE[e.type] || 0),
    ajouter(e, { muet = false } = {}) {
      if (e.type !== 'arret' && e.type !== 'but') return null;
      const pos = tourner(positionDuTir(e), e);
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', pos.x); c.setAttribute('cy', pos.y);
      c.setAttribute('r', rayon(e));
      c.setAttribute('class', `gl-pt ${e.cote === 'A' ? 'a' : 'b'}${e.type === 'but' ? ' but' : ''}${muet ? ' fixe' : ''}`);
      g.appendChild(c);
      n++;
      const joueur = e.type === 'but' ? e.but && e.but.marqueur : e.tireur;
      if (tireurs && jeu && e.type === 'but' && joueur) { const el = document.createElement('span'); el.className = `gl-face gl-but ${e.cote === 'A' ? 'a' : 'b'}`; el.innerHTML = visage(joueur); en(el, pos.x, pos.y); jeu.appendChild(el); }
      // En avance rapide, la glace ne garde que la rondelle : le tir y montre son tireur, là où il tire, le temps de le voir.
      if (!muet && jeu && jeu.classList.contains('rapide') && joueur) {
        const el = jeu.querySelector('.gl-tireur');
        el.className = `gl-face gl-tireur porteur ${e.cote === 'A' ? 'a' : 'b'}`; el.innerHTML = visage(joueur); el.hidden = false; en(el, pos.x, pos.y);
        const r = jeu.querySelector('.gl-rondelle'); r.style.transition = 'none'; en(r, pos.x + 5, pos.y + 6);
        dire(`${nomDe(joueur)} ${e.type === 'but' ? 'marque' : 'tire'}`, `${ZONES[pos.zone].nom}${tireurs && pos.accord ? ` · ${pos.accord}` : ''}`);
        clearTimeout(tireur); tireur = setTimeout(() => { el.hidden = true; }, TIREUR_VU);
      } else if (!muet && jeu && !jeu.hidden && joueur) tirer(e, pos, joueur);
      if (!muet && !jeu) {
        dit.textContent = `${pos.role ? `${pos.role.ico} ` : ''}${nomDe(joueur)} · ${ZONES[pos.zone].nom}${pos.accord ? ` · ${pos.accord}` : ''}${e.type === 'but' ? ' · but' : ''}`;
      }
      return pos;
    },
    /* UN MOMENT QUI N'EST PAS UN TIR (une mise en échec, une bagarre, une mêlée, une punition) : celui qui frappe fonce sur l'autre, qui tremble sous un éclat ; la ligne le dit. */
    signaler(e) {
      if (!jeu || jeu.hidden || jeu.classList.contains('rapide') || !MOTS_DU_MOMENT[e.type]) return;
      const o = e.cote === 'A' ? 'B' : 'A', a = faceDe(e.cote, e.joueur), b = e.type === 'punition' ? null : faceDe(o, e.cible);
      const [x, y] = b ? lieu(b) : a ? lieu(a) : [LONGUEUR / 2, LARGEUR / 2];
      if (a && b) { const [ax] = lieu(a); a.style.transition = 'left 160ms ease-in, top 160ms ease-in'; en(a, x + (ax < x ? -9 : 9), y); setTimeout(() => { a.style.transition = ''; }, 200); }
      if (b) { rejouer(b, 'sonne'); const choc = $('.gl-choc'); en(choc, x, y); choc.hidden = false; rejouer(choc, 'vu'); }
      if (a && e.type === 'punition') rejouer(a, 'puni');
      dire(MOTS_DU_MOMENT[e.type](nomDe(e.joueur), nomDe(e.cible)), e.type === 'punition' ? 'au banc des punitions' : '');
      tenir(TENUE[e.type]); vu = null;
    },
    /* Ce que le direct a à dire sous la glace (le sort de ta carte), tenu `ms` : la pose suivante attend, et avec elle la ligne. */
    dire(fort, detail, ms) { dire(fort, detail); tenir(ms); vu = null; },
    /* LA SITUATION DE L'ARRÊT, en une ligne au-dessus de la glace (V36 : jamais sur elle) ; vide, elle part. */
    situer(html) {
      let el = conteneur.querySelector('.gl-sit');
      if (!el && html) { el = document.createElement('p'); el.className = 'gl-sit'; conteneur.prepend(el); }
      if (el) { el.innerHTML = html || ''; el.hidden = !html; }
    },
    /* L'APERÇU DE LA CARTE CHOISIE À L'ARRÊT (V36, la maquette AC) : ceux qu'elle vise s'allument (cerclés d'or, plus gros), leur trio en halo, leur gardien
       cerclé de rouge, une flèche pointillée du tireur vers leur filet ; le reste s'éteint. Une carte qui vise tout le club allume tes patineurs, sans flèche.
       Rien d'écrit : la ligne dessous dit le chiffre. `a` : { cote, vise, trio, contre (des joueurs), club, fleche }, ou rien. */
    apercu(a) {
      if (!jeu) return;
      jeu.classList.toggle('apercu', !!a);
      const cles = (c, l) => new Set((l || []).filter(Boolean).map(p => `${c}:${getPlayerKey(p)}`));
      const vise = cles(a && a.cote, a && a.vise), trio = cles(a && a.cote, a && a.trio), contre = cles(a && (a.cote === 'A' ? 'B' : 'A'), a && a.contre);
      for (const [k, el] of faces) {
        el.classList.toggle('vise', vise.has(k) || (!!a && a.club && k.startsWith(`${a.cote}:`) && !el.classList.contains('gardien')));
        el.classList.toggle('trio', trio.has(k)); el.classList.toggle('contre', contre.has(k));
      }
      const vieille = jeu.querySelector('.gl-fleche'); if (vieille) vieille.remove();
      const t = a && a.fleche && [...vise].map(k => faces.get(k)).find(Boolean);
      if (!t) return;
      // Du tireur vers leur filet : leur filet est au bout où ton club attaque.
      const [x, y] = lieu(t), fx = versLeBout(a.cote, 0) ? 189 : 11, p = (u, v) => (debout ? [v / LARGEUR * 100, 100 - u / LONGUEUR * 100] : [u / LONGUEUR * 100, v / LARGEUR * 100]);
      const [x1, y1] = p(x, y), [x2, y2] = p(fx, LARGEUR / 2), [cx, cy] = p((x + fx) / 2, y + (MILIEU - y) * 0.2);
      jeu.insertAdjacentHTML('beforeend', `<svg class="gl-fleche" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" vector-effect="non-scaling-stroke"/></svg>`);
    },
    /* UNE DURÉE QUI COURT (V36, tranche 4) : tes patineurs cerclés de vert le temps de l'effet de ta carte (la maquette AC, #duree) ; `cote` le club, ou rien. */
    boost(cote) { if (jeu) jeu.dataset.boost = cote || ''; },
    /* `net` : un moment arrive (un tir, une mise en échec) ; la glace se pose tout de suite sur cette seconde, vite, pour que ceux qui le jouent y soient. */
    jouer(L, t, vitesse = 1, net = false) {
      if (!visage || !tags) return;
      if (!jeu) monter();
      jeu.hidden = !L;
      // La glace se pose au rythme de l'œil, pas du match (JP, 14 déc. 2026 : *l'animation manque de fluidité, surtout quand avancée rapide*) : à deux
      // minutes de jeu par seconde, une lecture dure un dixième de seconde. Une pose par `POSE` ms, et chaque visage glisse jusqu'à la suivante.
      const ici = performance.now(), rapide = vitesse >= RAPIDE;
      if (!L || (!net && ici - pose < POSE)) return;
      pose = ici;
      jeu.classList.toggle('net', net); if (net) setTimeout(() => jeu.classList.remove('net'), VOL);
      jeu.classList.toggle('rapide', rapide);
      const aDroite = versLeBout(L.cote, t), o = L.cote === 'A' ? 'B' : 'A';
      const P = PLACES[L.phase], tous = [...placer(L[L.cote], P.avec, !aDroite).map(x => ({ ...x, c: L.cote })), ...placer(L[o], P.sans, !aDroite).map(x => ({ ...x, c: o }))];
      // Les deux gardiens, devant leur filet : c'est eux qui font l'arrêt.
      for (const c of ['A', 'B']) if (L[c].G) tous.push({ p: L[c].G, k: getPlayerKey(L[c].G), c, x: (c === L.cote) === aDroite ? 15 : 185, y: LARGEUR / 2, gardien: true });
      const gardes = new Set();
      for (const x of tous) {
        const k = `${x.c}:${x.k}`; gardes.add(k);
        let el = faces.get(k);
        // Un changement de trio : le nouveau visage apparaît à la place de celui qu'il relève, sans traverser la glace.
        if (!el) { el = document.createElement('span'); el.className = `gl-face ${x.c === 'A' ? 'a' : 'b'}${x.gardien ? ' gardien' : ''}`; el.innerHTML = visage(x.p); el.style.transition = 'none'; en(el, x.x, x.y); jeu.appendChild(el); faces.set(k, el); rejouer(el, 'entre'); void el.offsetWidth; el.style.transition = ''; }
        en(el, x.x, x.y);
        el.classList.toggle('porteur', x.p === L.porteur);
      }
      for (const [k, el] of faces) if (!gardes.has(k)) { el.remove(); faces.delete(k); }
      const porteur = tous.find(x => x.p === L.porteur), zone = jeu.querySelector('.gl-zone'), rondelle = jeu.querySelector('.gl-rondelle');
      // La zone allumée : le tiers où est la rondelle, à la couleur du club qui l'a.
      const tiers = L.phase === 'neutre' ? [75, 50] : (L.phase === 'sortie') === aDroite ? [0, 75] : [125, 75];
      if (debout) { zone.style.top = `${100 - (tiers[0] + tiers[1]) / 2}%`; zone.style.height = `${tiers[1] / 2}%`; } else { zone.style.left = `${tiers[0] / 2}%`; zone.style.width = `${tiers[1] / 2}%`; }
      zone.style.background = `var(--gl-${L.cote === 'A' ? 'a' : 'b'})`;
      const libre = jeu.querySelector('.gl-tireur').hidden;
      // CE QUI VIENT D'ARRIVER, d'une pose à la suivante : la rondelle a changé de club (un revirement, un cercle sur celui qui la prend),
      // ou de mains dans le même club, entre deux joueurs encore sur la glace (une passe : la rondelle file d'un visage à l'autre, plus vite que les patineurs) ; la ligne le dit.
      const vol = !!vu && vu.cote !== L.cote, passe = !!vu && !vol && vu.porteur !== L.porteur && tous.some(x => x.p === vu.porteur);
      if (porteur && libre) {
        rondelle.style.transition = passe || vol ? 'left 380ms ease-out, top 380ms ease-out' : ''; en(rondelle, porteur.x + 5, porteur.y + 6);
        if (vol && !rapide && !net) { rejouer(faces.get(`${L.cote}:${porteur.k}`), 'vole'); pose = ici - POSE + Math.max(POSE, TENUE.vol + 400); }
      }
      const ou = `${MOTS_DU_JEU[L.phase]}${L.phase === 'zone' || L.phase === 'tir' ? ` ${tags[o]}` : ''}`;
      if (libre) dire(vol ? `Revirement · ${nomDe(L.porteur)}` : passe ? `Passe à ${nomDe(L.porteur)}` : `${nomDe(L.porteur)} a la rondelle`, passe ? `${deNom(nomDe(vu.porteur))}, ${ou}` : ou);
      vu = L;
      const u = conteneur.querySelector('.gl-elan u'), l = Math.abs(L.elan) * 50;
      u.style.width = `${l}%`; u.style.left = L.elan > 0 ? `${50 - l}%` : '50%'; u.style.background = `var(--gl-${L.elan > 0 ? 'a' : 'b'})`; u.parentNode.classList.toggle('plein', Math.abs(L.elan) > 0.99);
    },
    vider() { g.innerHTML = ''; dit.textContent = ''; n = 0; },
  };
}

/*
 * LES TIRS D'UNE FEUILLE, comme js/direct.js les lit : un arrêt par lancer qui n'est pas un but, un but par but de la
 * feuille. Une feuille d'avant (sans `lancers`) n'a pas de tireur ni de chance : elle n'a pas de glace.
 */
export function evenementsDeFeuille(f) {
  if (!f || !f.lancers || !f.lancers.length) return [];
  return [
    ...f.lancers.filter(l => !l.but).map(l => ({ type: 'arret', cote: l.cote, instant: l.instant, tireur: l.tireur, p: l.p, special: l.special, mode: l.mode, acc: l.acc })),
    ...f.buts.map(b => ({ type: 'but', cote: b.cote, instant: b.instant, but: b })),
  ];
}

/* La glace d'un match fini (le sommaire) : tous ses tirs d'un coup, fixes, les mêmes points que le direct a posés. */
export function glaceDuMatchHtml(f, { couleurs }) {
  const evs = evenementsDeFeuille(f);
  if (!evs.length) return '';
  const pts = evs.map(e => ({ e, pos: positionDuTir(e) }));
  const dot = ({ e, pos }) => `<circle class="gl-pt fixe ${e.cote === 'A' ? 'a' : 'b'}${e.type === 'but' ? ' but' : ''}" cx="${pos.x}" cy="${pos.y}" r="${rayon(e)}"/>`;
  const svg = patinoireSvg().replace('<g class="gl-tirs"></g>', `<g class="gl-tirs">${pts.map(dot).join('')}</g>`);
  return `<div class="som-glace" style="--gl-a:${couleurs.A};--gl-b:${couleurs.B}">${svg}<div class="gl-dit">${evs.length} tir${evs.length > 1 ? 's' : ''} · un gros point est un but · emplacements illustratifs</div></div>`;
}
