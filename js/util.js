/*
 * LES PETITS OUTILS PARTAGÉS (1.0, jalon 3). Chacun existait en deux à six
 * copies identiques, une par module ; ils vivent ici une fois. Un module les
 * importe sous le nom qu'il employait déjà (`ordF as ordP`, `estD as isD`),
 * donc aucun appel n'a changé. Aucune dépendance, aucun DOM : Node et le
 * navigateur les lisent pareil.
 *
 * Ce qui n'est PAS ici exprès : les outils qui se ressemblent sans faire la
 * même chose (`nomCourt` en quatre variantes, `mmss`, `motFit`, `pct`, les
 * `lire`/`ecrire` de localStorage à clé fixe ou libre) — les fondre
 * changerait un affichage.
 */

/** Le texte d'une valeur, sûr à poser dans du HTML. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Un défenseur, quelle que soit la façon dont la saison écrit son poste. */
export const estD = p => p && (p.p === 'D' || p.p === 'LD' || p.p === 'RD');

/** « 1er », « 2e » ; au féminin « 1re », « 2e » (une passe, une période). */
export const ord = n => (n === 1 ? '1er' : `${n}e`);
export const ordF = n => (n === 1 ? '1re' : `${n}e`);

/** La première lettre en capitale. */
export const cap = t => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/**
 * LE NOM DE FAMILLE : « Wayne Gretzky » → « Gretzky », « Martin St. Louis » → « St. Louis » (jamais « Louis »), « Syl Apps Jr. » →
 * « Apps », « Guy » reste « Guy ». Les prénoms composés sans trait d'union se comptent sur une main dans la banque.
 */
const PRENOM_COMPOSE = /^(John Paul|Jean Claude|Charles Alexis) /;
export function nomCourt(nom) {
  if (!nom) return '';
  const entier = String(nom).trim().replace(/\s+[JS]r\.?$/, ''), prenom = PRENOM_COMPOSE.exec(entier);
  return entier.slice(prenom ? prenom[0].length : entier.search(/\s/) + 1).trim();
}

/** Le prénom et le nom d'une carte : « Martin » et « St. Louis », « Syl » et « Apps Jr. » ; un nom seul n'a pas de prénom. */
export function couperLeNom(nom) {
  const entier = String(nom).trim(), k = entier.lastIndexOf(nomCourt(entier));
  return [entier.slice(0, k).trim(), entier.slice(k)];
}

/** L'élision devant un nom propre : « de Orr » → « d'Orr », « de Yzerman » → « d'Yzerman » ; « de Yashin » reste. */
const VOYELLE = '(?:[AEIOUÀ-ÆÈ-ÏÒ-ÖØ-Ü]|Y(?![aeiou]))';
export const elider = texte => texte.replace(new RegExp(`\\bde (?=${VOYELLE})`, 'g'), "d'");
export const estElide = nom => new RegExp(`^(?:${VOYELLE}|une? )`).test(nom);
export const deNom = nom => (estElide(nom) ? `d'${nom}` : `de ${nom}`);

/*
 * L'ARTICLE DEVANT UN NOM D'ÉQUIPE (QA S74b). Les gabarits disaient « le
 * gardien de {autre} », et ça donnait « le gardien de Islanders ». Le nom
 * court est le surnom (« Bruins 1970-71 ») : pluriel s'il finit par un s — les
 * Bruins, des Islanders, aux Oilers — sinon singulier, élidé devant une
 * voyelle : l'Avalanche, du Lightning, au Wild, du Kraken.
 */
export const auPluriel = nom => /[sx]$/i.test(String(nom).replace(/\s+(?:\d{2}|\d{4})-\d{2}$/, '').trim());
const voyelle = nom => /^[aeiouyhàâéèêîïôû]/i.test(String(nom).trim());
const ARTICLE = {
  le: n => (auPluriel(n) ? `les ${n}` : voyelle(n) ? `l'${n}` : `le ${n}`),
  de: n => (auPluriel(n) ? `des ${n}` : voyelle(n) ? `de l'${n}` : `du ${n}`),
  à: n => (auPluriel(n) ? `aux ${n}` : voyelle(n) ? `à l'${n}` : `au ${n}`),
  pour: n => `pour ${auPluriel(n) ? 'les ' : voyelle(n) ? 'l\'' : 'le '}${n}`,
  sur: n => `sur ${auPluriel(n) ? 'les ' : voyelle(n) ? 'l\'' : 'le '}${n}`,
};
/** « de » + une équipe : « des Islanders », « de l'Avalanche », « du Wild ». */
export const avecArticle = (prep, nom) => (ARTICLE[prep] ? ARTICLE[prep](nom) : `${prep} ${nom}`);
/*
 * UN CLUB DANS UNE PHRASE (26 déc. 2026, une première partie jouée comme un nouveau : « Penguins s'impose face à NHL Stars »,
 * « Canadiens gagne »). Le club prend son article et le verbe suit son nombre : `{le W}`, `{à W}`, `{de W}`, `{pour W}`, et
 * `{W:bat|battent}`. Un nom qui porte déjà son mot (« le club », « l'adversaire ») le garde. Les autres clés restent telles quelles.
 */
export const phraseDeClubs = (texte, clubs) => texte
  .replace(/\{(le|de|à|pour|sur) (\w+)\}/g, (m, prep, k) => {
    const n = clubs[k];
    if (n == null) return m;
    if (!/^(les? |l')/.test(n)) return avecArticle(prep, n);
    return prep === 'le' ? n : prep === 'pour' || prep === 'sur' ? `${prep} ${n}` : `${prep} ${n}`.replace(/^de le(s?) /, (_, s) => (s ? 'des ' : 'du ')).replace(/^à le(s?) /, (_, s) => (s ? 'aux ' : 'au '));
  })
  .replace(/\{(\w+):([^|}]*)\|([^}]*)\}/g, (m, k, un, plusieurs) => (clubs[k] == null ? m : auPluriel(clubs[k]) ? plusieurs : un));

/** Le nom d'un joueur, ou rien. */
export const nom = p => (p && p.n) || '';

/** La virgule décimale ; le signe devant un nombre positif. */
export const virgule = x => String(x).replace('.', ',');
/* Les vraies couleurs d'un club (js/logos.js `getTeamBand`) en variables CSS : un but les porte partout (`.but-eq`). */
export const varsEquipe = b => `--eq-band:${b.bg};--eq-ink:${b.ink};--eq-stripe:${b.stripe}`;
/* Les mêmes couleurs posées sur un carton (`.carton` lit --team-*) : une carte de jeu aux couleurs d'un vrai club (V25 B2). */
export const varsCarton = b => `--team-band:${b.bg};--team-ink:${b.ink};--team-stripe:${b.stripe}`;
export const signe = n => (n > 0 ? `+${n}` : `${n}`);

/**
 * Le +/- d'un joueur, PAR MATCH (« +0,9 »).
 *
 * Le total de saison d'un défenseur des années 1970 (+70, +87) a le même
 * gabarit que ses points. Posé à côté, on dirait que la colonne a copié les
 * points. Par match, +0,9 n'est plus le même chiffre — et c'est encore son
 * vrai différentiel.
 */
export const pmMatch = (pm, gp) => {
  if (!gp) return '—';
  const v = Math.round((pm / gp) * 10) / 10;
  if (!v) return '0,0';
  return (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ',');
};

/** Un nombre gardé entre deux bornes. */
export const borne = (x, min, max) => Math.max(min, Math.min(max, x));

/** « 1 tir », « 3 tirs » : le nombre et son mot, au pluriel dès deux (`s` : la marque, « x » pour « jeux »). */
export const pluriel = (n, mot, s = 's') => `${n} ${mot}${n > 1 ? s : ''}`;

/** L'autre côté d'un match : A devient B, B devient A. */
export const adverse = cote => (cote === 'A' ? 'B' : 'A');

/** Un élément d'une liste, au hasard vivant (jamais dans le moteur : il passe par `hasard()`). */
export const auHasard = liste => liste[Math.floor(Math.random() * liste.length)];

/** Un élément d'une liste, tiré d'un nombre de [0, 1) : la même graine, la même tournure. */
export const pige = (liste, g) => liste[Math.floor(g * liste.length) % liste.length];

/** Le joueur a demandé moins de mouvement (`prefers-reduced-motion`) ; faux hors du navigateur. */
export const mouvementReduit = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/*
 * LA VIBRATION DU TÉLÉPHONE (JP, 20 déc. 2026 : « Vibration marche pas sur mobile », sur Android, dans tous les navigateurs).
 * Le seul passage vers `navigator.vibrate`, pour tout le jeu :
 *   — une durée qui se sent : chaque coup d'au moins `VIBRE.coup` ms, chaque pause d'au moins `VIBRE.pause` (sous ~20 ms, le
 *     vibreur de beaucoup d'Android ne bouge pas : le piton à 6 ms, la prise à 8, la passe à 10 ne se sentaient jamais) ;
 *   — jamais annulée : un `vibrate` coupe celui qui joue encore. Une vibration qui arrive pendant une autre attend sa fin
 *     (une seule en attente : la plus longue) ; le piton du toucher ne mange plus le tir qui le suit ;
 *   — un refus du navigateur (Chrome ignore un `vibrate` avant le premier toucher de la page, et rend faux) ne coupe rien :
 *     on ne retient que les vibrations acceptées, et la suivante réessaie.
 * Rend vrai si le téléphone a accepté, ou si elle est en attente.
 */
const VIBRE = { coup: 25, pause: 40 };
let finDeVibration = 0, enAttente = null;
export function vibrer(motif) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;
  const m = (Array.isArray(motif) ? motif : [motif]).map((d, i) => Math.max(i % 2 ? VIBRE.pause : VIBRE.coup, Math.round(d)));
  const total = m.reduce((a, b) => a + b, 0), now = performance.now();
  if (now < finDeVibration) {   // une autre joue encore : celle-ci attend sa fin, la plus longue des deux si une attendait déjà
    if (!enAttente || total > enAttente.total) {
      if (enAttente) clearTimeout(enAttente.minuterie);
      enAttente = { total, minuterie: setTimeout(() => { enAttente = null; vibrer(m); }, finDeVibration - now + 1) };
    }
    return true;
  }
  try { if (navigator.vibrate(m.length === 1 ? m[0] : m)) { finDeVibration = now + total; return true; } } catch { /* un appareil sans vibreur */ }
  return false;
}

/*
 * « ESSAYER » LA VIBRATION (JP, 22 déc. 2026 : « ya jamais eu aucune vibration ever ») : un appel direct, sans la file ni
 * `VIBRE`, et ce que le navigateur en dit. Accepté ne veut pas dire senti : Chrome rend vrai même quand il ne fait rien,
 * le téléphone en silencieux par exemple (Chromium, VibrationManagerAndroid.java : rien en RINGER_MODE_SILENT ; envoyé en USAGE_MEDIA, le réglage multimédia d'Android).
 */
export function essayerLaVibration() {
  if (typeof navigator.vibrate !== 'function') return 'Ce navigateur ne fait pas vibrer.';
  let ok = false;
  try { ok = navigator.vibrate([400, 100, 400]); } catch { /* refusé */ }
  return ok ? 'Envoyé. Rien senti ? Sors le téléphone du mode silencieux, puis regarde Vibration et retour haptique (la ligne multimédia aussi), et l\'économie de piles, dans les réglages d\'Android.'
    : 'Le navigateur a refusé de vibrer.';
}

/** L'ordre d'empilement calculé d'un élément (0 sans z-index). */
/* Écrire un mot dans un nœud seulement s'il change : une boucle d'image qui réécrit le même mot refait le nœud 60 fois par seconde. */
export const poser = (n, mot) => { if (n.textContent !== String(mot)) n.textContent = mot; };
export const zIndex = el => Number(getComputedStyle(el).zIndex) || 0;

/*
 * LES MATCHS D'UN JOUEUR, SA SAISON COMPTÉE COMPLÈTE (JP, 30 déc. 2026 : *on la considère comme complète par équipe selon
 * le nombre de matchs joués de l'équipe*). Dans la saison en cours, `ge` ramène ses matchs à un calendrier entier (20 sur
 * les 40 de son club : 42 sur 84) ; partout ailleurs, ses matchs. Un seuil de matchs (« 20 matchs et plus ») se lit ici.
 */
export const matchsPleins = p => p.ge ?? p.gp ?? 0;
/** Une colonne de stats par match joué (`gp` absent ou nul compte pour un match). */
export const parMatch = (p, k) => (p[k] || 0) / Math.max(1, p.gp || 0);

/** Les points d'une ligne de stats : `pt` s'il est écrit, sinon buts et passes. */
export const points = x => x.pt ?? ((x.g || 0) + (x.a || 0));

/**
 * Un pourcentage d'arrêts à la façon d'une fiche québécoise : « ,912 » (et
 * « 1,000 » pour un blanchissage parfait). Une seule forme dans tout le jeu
 * (1.0, gel des chaînes) : on lisait aussi « .912 » et « 91,2 % ».
 */
export const pct3 = x => (Number.isFinite(x) ? x.toFixed(3).replace(/^0\./, ',').replace('.', ',') : '—');

/*
 * DE L'ARGENT, À LA QUÉBÉCOISE : « 9,3 M$ », « 0,78 M$ », « −1,2 M$ » (1.0,
 * gel des chaînes ; la barre du haut écrivait « $9.3M » et la boutique
 * « 9,3 M$ »). Deux décimales sous 10 M$, une au-delà, sans zéro de trop.
 * L'espace avant « M$ » est insécable : le symbole ne passe jamais seul à la
 * ligne. Une seule fonction pour tout le jeu : la boutique écrivait aussi
 * « 82,0 M$ » quand la barre disait « 82 M$ ».
 */
const ESPACE_INSECABLE = '\u00a0';
export const money = n => {
  const m = Math.abs(n) / 1e6;
  let s = m >= 10 ? m.toFixed(1) : m.toFixed(2);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return (n < 0 ? '−' : '') + s.replace('.', ',') + ESPACE_INSECABLE + 'M$';
};

/*
 * LA PAGE DU CLUB (Jalon U : bâtie une fois) : « ‹ » pour revenir, l'icône, le titre et sa sous-ligne (déjà du HTML),
 * le corps, le pied (`.choix-pied`, celui des fenêtres). L'écran des séries (js/saison.js) l'ouvre ici ; « ‹ » et tout
 * `.hub-page-fermer` appellent `fermer`. Rend la section.
 */
export function pageDuClub({ genre, retour, ico = '', titre, sous = '', corps = '', pied = '', fermer }) {
  const el = document.createElement('section');
  el.className = 'hub-page';
  el.dataset.genre = genre;
  el.setAttribute('aria-label', String(titre).replace(/<[^>]*>/g, '').trim());
  el.innerHTML = `<div class="hub-page-tete">
      <button type="button" class="hub-page-retour" aria-label="${esc(retour)}" title="${esc(retour)}">‹</button>
      ${ico ? `<span class="hub-page-ico" aria-hidden="true">${ico}</span>` : ''}
      <div class="hub-page-titres"><h2 class="hub-page-titre">${titre}</h2>${sous ? `<div class="hub-page-sous">${sous}</div>` : ''}</div>
    </div>
    <div class="hub-page-corps">${corps}</div>
    ${pied ? `<div class="choix-pied hub-page-pied">${pied}</div>` : ''}`;
  el.querySelectorAll('.hub-page-retour, .hub-page-fermer').forEach(b => { b.onclick = () => fermer(); });
  return el;
}


/* ======================================================================
   LE HASARD ET LE HACHAGE (V25 A2) : une seule source pour les trois modes — le moteur de la saison (js/sim.js), Sur
   table (js/table.js) et Sur glace (js/physique.js) tirent du même générateur, de la même gaussienne et du même hachage.
   La mulberry32 et la gaussienne de Sur glace, et `hacherMise` du moteur, sont parties ; `hache` (plus bas) reste le
   nombre pur tiré de mots.
   ====================================================================== */
/** Hache un texte ou un nombre en 32 bits (cyrb53 tronqué, suffit ici). */
function graineDe(x) {
  const str = String(x);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^ h2) >>> 0;
}

/**
 * Un générateur sfc32 sur une graine 32 bits, uniforme dans [0, 1). `suivant.etat()` rend ses quatre mots, et
 * `generateur(graine, etat)` repart d'eux au tirage près : la sauvegarde d'un match de Sur glace (js/physique.js `figer`).
 */
export function generateur(graine, etat = null) {
  let a = 0x9e3779b9, b = 0x243f6a88, c = 0xb7e15162, d = graineDe(graine) | 0;
  const suivant = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ (b >>> 9);
    b = c + (c << 3) | 0;
    c = (c << 21) | (c >>> 11);
    c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
  suivant.etat = () => [a, b, c, d];
  if (etat) [a, b, c, d] = etat;
  else for (let i = 0; i < 12; i++) suivant();   // on jette l'échauffement
  return suivant;
}

/** La gaussienne (Box-Muller) sur un générateur `de` uniforme dans [0, 1). */
export function gauss(de) {
  let u = 0, v = 0;
  while (u === 0) u = de();
  while (v === 0) v = de();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
/*
 * LA GRAINE EN ENTIER (refonte coachs-cartes-incidents, tranche 2, oct. 2026). Les tirages purs (`situationsDuJour`, `objectifsOfferts`, `ajustementsOfferts`) faisaient `Number(graine) >>> 0` : la graine d'une
 * partie est en base 36 (`nouvelleGraine`) et celle du matin `graine:dé`, donc NaN, donc 0 — toutes les runs tiraient
 * les mêmes dilemmes, situations et accidents aux mêmes jours. Un hachage de la chaîne (FNV-1a) : la même graine
 * tire pareil, une autre tire autrement — `check_verite`.
 */
export function entierDeGraine(graine) {
  let x = 2166136261;
  for (const ch of String(graine)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0;
  x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12;
  return x >>> 0;
}


/** Un nombre de 0 à 1 tiré de mots : la même entrée, le même nombre (le hasard pur des packs, des variantes, du deck). */
export function hache(...parts) {
  let h = 2166136261 >>> 0;
  for (const c of parts.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h ^= h >>> 13; h = Math.imul(h, 2246822507) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Un nombre de 0 à 1 tiré d'un texte (FNV-1a sans brassage) : le tirage des tournures du récit, du sommaire et du
 * panel télé. Ce n'est pas `hache` (qui brasse, et lit les caractères hors du plan de base autrement) : le changer
 * changerait chaque phrase déjà écrite d'un match gardé.
 */
export function graineDeTexte(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/* Une semaine du calendrier, en journées : le repos d'une histoire sortie, la semaine des faits, le lundi d'un verdict. */
export const SEMAINE = 7;

/** Une icône en présentation texte (sans l'emoji en couleur) : elle se teinte de la couleur de son palier. */
export const glyphe = ico => String(ico ?? '').replace(/\uFE0F/g, '\uFE0E');

/*
 * PYTHAGORE AU HOCKEY : la part de victoires que des buts pour et contre annoncent (des totaux de saison ou des
 * moyennes par match). L'exposant 2 : le différentiel y pèse moins qu'au baseball. Le bilan s'en sert pour l'attente.
 */
const PYTHAGORE = 2;
export const pythagore = (gf, ga) => {
  const a = Math.pow(Math.max(1, gf), PYTHAGORE), b = Math.pow(Math.max(1, ga), PYTHAGORE);
  return a / (a + b);
};

/*
 * UN POINT VU LE LONG D'UN SEGMENT (la glace de Sur glace : le couloir d'une passe, le corps entre deux points, l'écran
 * devant le gardien) : `t`, où tombe sa projection (0 au départ, 1 à l'arrivée, hors de [0, 1] avant ou après), et
 * `ecart`, sa distance à la droite en ce point. `segment` borne `t` à [0, 1] : l'écart est alors la distance au segment.
 */
export function surLaLigne(px, py, x0, y0, x1, y1, segment = false) {
  const dx = x1 - x0, dy = y1 - y0, d2 = dx * dx + dy * dy || 1e-9;
  let t = ((px - x0) * dx + (py - y0) * dy) / d2;
  if (segment) t = borne(t, 0, 1);
  return { t, ecart: Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy)) };
}
/* Une cote sur 20 telle que l'écran la dit : de 51 (un 1) à 99 (un 20). Le moteur, lui, la lit sur 20. */
export const surCent = x => borne(Math.round(48 + 2.6 * x), 40, 99);

/** Un joueur du rapport d'éclaireur : son visage, son rôle, son nom, son chiffre (les séries du 82-0 et le tournoi Sur table). */
export const hommeEclaireur = (mug, titre, p, note) => (p ? `<div><i class="eclaireur-visage">${mug(p)}</i><small>${titre}</small><b>${esc(p.n)}</b><span>${note}</span></div>` : '');
