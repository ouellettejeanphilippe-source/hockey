/*
 * LA CLARTÉ (1.0, jalon C). JP : *je comprends pas plusieurs mécaniques … trop
 * de catégories de stats, trop floues* ; puis *je veux variété de build, pas
 * trop simple, complexe mais clair*. La profondeur reste ; ce qui se vérifie
 * ici, c'est qu'elle se lit :
 *
 *   1. UNE ICÔNE = UN SENS et UN MOT = UN SENS : déménagés dans
 *      scripts/check_lexique.mjs (js/lexique.js), tranche 1 de la refonte
 *      coachs-cartes-incidents (oct. 2026).
 *   2. « ÉNERGIE » N'EST PLUS UN MOT DE L'ÉCRAN : la fatigue s'appelle les
 *      jambes, la mana des cartes l'élan, le rôle le plombier. On lit les
 *      chaînes de js/ (commentaires enlevés) et le texte d'index.html.
 *   3. LA PAGE DES RÈGLES ne parle plus de ce qui est parti (l'archétype d'un
 *      patineur, « un match sur six », le PENCHANT, les profils de S68) et
 *      reste courte (moins de 1 800 mots).
 *   4. SES CHIFFRES SONT CEUX DU CODE : chaque nombre qu'elle annonce se
 *      reconstruit ici depuis sa constante — une règle recopiée est une règle
 *      qui ment tôt ou tard.
 *   5. CHAQUE HISTOIRE DIT QUI LA DEMANDE (js/histoires.js `sceneDe`) : sa scène
 *      parle par une voix d'EXPEDITEURS, sa réplique nomme le joueur et ne dit
 *      que le chiffre du fait, et son fait porte ses nombres. (Les scènes de
 *      la blessure et du butin, js/scenes.js, sont parties avec l'ancien Rogue.)
 *
 *   node scripts/check_clarte.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { chainesDe } from './lib/chaines.mjs';
import {
  PROFILS, AGRESSIVITES, CAP, REROLLS, MODES, PART_UNITE, AFFINITES, SPEC_MULT, ENERGIE_REF, ENERGIE_EFFET, ENERGIE_BLESSURE, NIVEAUX_JAMBES, PART_AUX_MIN, PART_AUX_MAX,
  PART_SANS_AUX, GARDIEN_SUITE_LIBRE, GARDIEN_JAMBES_PAS, GARDIEN_JAMBES_MIN, GARDIEN_USURE, ADAPT_MATCHS, SONNES_ELITE,
  SLOTS, getPositionPenalty, K_ROB, ROB_ORDINAIRE, DISSUASION, EFFET_ROLE, EFFET_PALIER, COUP_JAMBES, COUP_ABSORBE, COUP_MARQUANT_JAMBES, BLESSURE_SONNE,
  BAGARRE_MINUTES, ELAN_BAGARRE, ELAN_BAGARRE_PERDU, ELAN_DUREE, BLESSURE_BAGARRE_PERDUE, MELEE_MINUTES, BAGARRE_JAMBES, LANCEE, POIDS_AN, POIDS_DN
} from '../js/sim.js';
import { INTENTIONS, PERIODES_DU_DUEL } from '../js/greffes.js';
import { TRAITS } from '../js/traits.js';
import { ARCHETYPES } from '../js/ratings.js';
import { NIVEAUX, nomDuNiveau } from '../js/niveaux.js';
import { NOM_VARIANTE, VARIANTE_PALIERS, VARIANTE_PALIERS_G, VARIANTE_PLEINE, COTES_PAR_STATURE, EDITIONS } from '../js/rarete.js';
import { JETONS, ecussonsDesSeries } from '../js/rogue.js';
import { RUN, GALONS } from '../js/run.js';
import { MEDAILLES_ACTE, PRIX_PIECE, PART_PERDUE, recompenseDeLElite } from '../js/actes.js';
import { COACHS, REGLES_DU_COACH } from '../js/coachs.js';
import { CASES_DU_BANC, PIECES_OFFERTES, MARCHES, BORNE_DU_CANAL, BANC_DES_SERIES } from '../js/pieces.js';
import { EXPEDITEURS } from '../js/vie-gm.js';
import { HISTOIRES, sceneDe } from '../js/histoires.js';
import { nomCourt } from '../js/recit.js';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lire = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const nombre = x => String(Math.round(x * 1000) / 1000).replace('.', ',');
const pct = x => nombre(Math.abs(x - 1) * 100);

/* ---------- 2. « énergie » n'est plus un mot de l'écran ---------- */
/* Les chaînes d'un module, sans ses commentaires : scripts/lib/chaines.mjs (partagé avec le gel des chaînes). */
{
  // Le lecteur lit vraiment : il trouve des chaînes connues, et il verrait un « énergie » glissé dans un gabarit.
  const sim = chainesDe(lire('js/sim.js')), eff = chainesDe(lire('js/effets.js'));
  const temoin = chainesDe("// l'énergie\nconst a = `x ${b ? 'y' : `z`} énergie`; /* 'énergie' */ const r = /'/g;");
  exiger('le lecteur de chaînes lit le code', sim.includes('Plombier') && eff.some(s => /Toute l'équipe : jambes/.test(s)) && temoin.filter(s => /énergie/.test(s)).length === 1,
    `${sim.length} chaînes dans sim.js, ${eff.length} dans effets.js`);
  const trouvés = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
    for (const ch of chainesDe(lire(`js/${f}`))) if (/énergie/i.test(ch)) trouvés.push(`${f} : « ${ch.trim().slice(0, 60)} »`);
  }
  const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
  const texte = html.replace(/<[^>]+>/g, ' ');
  if (/énergie/i.test(texte)) trouvés.push(`index.html : « ${texte.match(/.{0,40}énergie.{0,20}/i)[0].trim()} »`);
  exiger('aucune chaîne de l\'écran ne dit « énergie » (jambes, élan, plombier)', trouvés.length === 0, trouvés.slice(0, 5).join(' · ') || 'aucune');
  /*
   * DES MOTS DE HOCKEY, PAS DE DÉVELOPPEUR (1.0, J2-9) : « hub » et « palier »
   * sont des noms de code. L'écran dit « le bureau » et « la main de la
   * journée ». On ne juge que la prose (une chaîne avec une espace) : les clés
   * et les sélecteurs (`'palier'`, `'.hub-jour'`) ne sont pas lus par le joueur.
   */
  const code = [];
  const MOTS_DE_CODE = /(^|[\s«(])(hub|paliers?)(?=[\s».,:;!?)]|$)/i;
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
    for (const ch of chainesDe(lire(`js/${f}`))) if (/\s/.test(ch.trim()) && MOTS_DE_CODE.test(ch)) code.push(`${f} : « ${ch.trim().slice(0, 60)} »`);
  }
  if (MOTS_DE_CODE.test(texte)) code.push(`index.html : « ${texte.match(/.{0,40}(hub|palier).{0,20}/i)[0].trim()} »`);
  exiger('l\'écran dit « bureau » et « main de la journée », pas « hub » ni « palier »', code.length === 0, code.slice(0, 5).join(' · ') || 'aucune');
}

/* ---------- 2c. ce qui est parti ne se promet plus ---------- */
{
  const prose = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
    for (const { s, ligne } of chainesDe(lire(`js/${f}`), { lignes: true })) prose.push({ ou: `js/${f}:${ligne}`, t: s.trim() });
  }
  const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  html.split('\n').forEach((l, k) => prose.push({ ou: `index.html:${k + 1}`, t: l.trim() }));
  // Ce qui est parti ne se promet plus : les factions de S72 (partisans, médias) et la garantie « qui vaut double ».
  const partis = prose.filter(x => /partisans montent|médias s'acharnent|vaudra double/i.test(x.t)).map(x => `${x.ou} « ${x.t.slice(0, 50)} »`);
  exiger('l\'écran ne promet plus ce qui est parti (les factions, la victoire qui vaut double)', partis.length === 0, partis.slice(0, 3).join(' · ') || 'rien de parti');
}

/*
 * ---------- 2d. LES BONS CHIFFRES (V2.2) ----------
 * Ce que l'écran dit des zones, de la carrure, de la glace et des jambes est
 * calculé depuis la constante que le moteur joue, jamais recopié : le malus
 * au-dessus de sa zone (ZONE_PEN_DESSUS × crans^ZONE_PUISSANCE), le coût d'un
 * coup pour CE joueur (`coutDuCoup`), et l'infobulle d'un gardien sur la
 * règle des gardiens.
 */
{
  const src = f => lire(`js/${f}`);
  const sans = (f, re) => !re.test(src(f));
  const faits = [
    ['le malus au-dessus de sa zone vient de ZONE_PEN_DESSUS et ZONE_PUISSANCE', /ZONE_DESSUS_TITLE = `[^`]*malusDessus\(1\)/.test(src('game.js')) && /ZONE_PEN_DESSUS \* n \*\* ZONE_PUISSANCE/.test(src('game.js')) && sans('game.js', /−3 par cran/)],
    ['la fiche dit le coût d\'un coup pour CE joueur (`coutDuCoup`)', /coutDuCoup\(p\)/.test(src('fiche.js')) && sans('fiche.js', /1 - COUP_ABSORBE|1 \+ COUP_ABSORBE/)],
    ['la fiche dit l\'effet NET d\'un badge (`maitrise`, centré sur la ligue), pas le brut', /\(EFFET_ROLE\[b\.cle\] \|\| 0\) \* maitrise\(p, b\.cle\)/.test(src('fiche.js')) && sans('fiche.js', /b\.palier \/ \(b\.second/)],
    ['un joueur sans badge qui défend le lit sur sa fiche', /Sans badge qui défend/.test(src('fiche.js'))],
    ['l\'agressivité d\'une ligne est celle de ses joueurs (`agressiviteDeLigne`), sans menu', /agressiviteDeLigne\(G\.roster, unit\)/.test(src('alignement.js')) && sans('alignement.js', /data-agr/)],
    ['le niveau, la zone et le badge disent chacun à quoi ils servent', /ne joue pas au match|ne jouent? pas/.test(lire('index.html')) && /Il dit sa saison ; au match/.test(src('repechage.js')) && /Elle dit OÙ il joue/.test(src('game.js')) && /Il dit CE QU'IL FAIT au match/.test(src('gerant.js'))],
  ];
  for (const [nom, ok] of faits) exiger(nom, ok);
}

/*
 * ---------- 2b. le gel des chaînes (1.0, J5) ----------
 * Une seule forme par sorte de nombre, et la typographie du jeu : l'argent à
 * la québécoise (« 95,5 M$ », jamais « $95.5M »), les ordinaux « 1er, 2e »
 * (jamais « 2ème »), le « … » d'un seul caractère, une espace avant « ; ! ? »
 * comme partout ailleurs. On juge la prose de l'écran : les chaînes de js/
 * sans leurs balises, et le texte d'index.html.
 */
{
  const prose = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
    for (const { s, ligne } of chainesDe(lire(`js/${f}`), { lignes: true })) {
      const t = s.replace(/<[^>]*>/g, ' ');
      if (/\p{L}{2,}\s+\p{L}{2,}/u.test(t)) prose.push({ ou: `js/${f}:${ligne}`, t });
    }
  }
  const html = lire('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '');
  prose.push({ ou: 'index.html', t: html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ') });
  // La contre-épreuve : chaque motif attrape bien la faute qu'il vise, et laisse passer la bonne forme.
  const TEMOINS = [
    [/\$\d|\b\d+(?:[.,]\d+)?M\b(?!\$)/u, 'il reste $9.3M', 'il reste 9,3 M$'],
    [/\d\s?(?:ème|eme|ième)s?\b|\b1ère\b/u, 'la 2ème période', 'la 2e période'],
    [/\p{L}\.\.\./u, 'on attend...', 'on attend…'],
    [/\p{L}[;!?](?=\s|$|["'»<])/u, 'laquelle tu prends?', 'laquelle tu prends ?'],
  ];
  exiger('les motifs du gel des chaînes attrapent ce qu\'ils visent', TEMOINS.every(([re, faux, bon]) => re.test(faux) && !re.test(bon)), `${TEMOINS.length} témoins`);
  const fautes = (nom, re) => {
    const vus = prose.filter(x => re.test(x.t)).map(x => `${x.ou} « ${(x.t.match(new RegExp(`.{0,24}${re.source}.{0,12}`, re.flags.replace('g', ''))) || [x.t])[0].trim()} »`);
    exiger(nom, vus.length === 0, vus.slice(0, 4).join(' · ') || 'aucune');
  };
  fautes('l\'argent s\'écrit « 95,5 M$ », jamais « $95.5M »', /\$\d|\b\d+(?:[.,]\d+)?M\b(?!\$)/u);
  fautes('les ordinaux s\'écrivent « 2e », jamais « 2ème »', /\d\s?(?:ème|eme|ième)s?\b|\b1ère\b/u);
  fautes('les points de suspension sont « … », pas « ... »', /\p{L}\.\.\./u);
  fautes('une espace avant « ; ! ? » (la typographie du jeu)', /\p{L}[;!?](?=\s|$|["'»<])/u);
  // Un % d'arrêts passe par pct3, l'argent par money (js/util.js) : aucun « .912 » ni « 82,0 M$ » fabriqué à la main.
  const aLaMain = [], argentMain = [];
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'util.js')) {
    lire(`js/${f}`).split('\n').forEach((l, k) => {
      if (/toFixed\(3\)\.(?:slice\(1\)|replace\(\/\^0)/.test(l)) aLaMain.push(`js/${f}:${k + 1}`);
      if (/\/\s*1e6\b[^\n]*M\$/.test(l)) argentMain.push(`js/${f}:${k + 1}`);
    });
  }
  exiger('un % d\'arrêts s\'écrit « ,912 », par pct3 (js/util.js)', aLaMain.length === 0, aLaMain.slice(0, 5).join(' · ') || 'une seule forme');
  exiger('un montant s\'écrit par money (js/util.js), jamais à la main', argentMain.length === 0, argentMain.slice(0, 5).join(' · ') || 'une seule forme');
}

/* ---------- 3 et 4. la page des règles ---------- */
{
  const html = lire('index.html');
  const a = html.indexOf('<section id="pageRegles"'), b = html.indexOf('</section>', a);
  exiger('la page des règles existe', a >= 0 && b > a);
  const brut = html.slice(a, b).replace(/<!--[\s\S]*?-->/g, ' ');
  const texte = brut.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const mots = texte.split(' ').filter(w => /[\p{L}\d]/u.test(w)).length;
  // V2.2 : la page dit ce qu'elle taisait (l'avantage numérique, la prolongation, le loto et ses retraits, l'ajustement
  // de série, l'adjoint, les sept sortes de la main, la case vide, ce qui ne vit qu'au Rogue) : 2 100 mots, pas plus.
  // Oct. 2026 : la page dit les raretés (JP : *spas clair les niveaux de rareté des cartes*) : 2 250 mots.
  // V9, tranche 8 : la page dit les exigences, cran par cran (JP : *les exigences*), et la ligue qui monte : 2 400 mots.
  // V17 : la page dit les six plans de match, chacun avec ses chiffres : 2 500 mots.
  // 31 oct. 2026 : la page dit la deuxième run plus dure (JP : *plus tough la deuxième run*), une phrase : 2 520 mots.
  // Nov. 2026 : la page disait le mandat de la première saison ; V27 (tranche 2) : la saison en actes le remplace (les actes, les rivaux, les cœurs).
  // V23 (2 nov.) : 2 600 (2 540 avant) — la règle du coach et le salaire des adjoints, deux mécaniques neuves, chacune en une phrase.
  // 2 600 jusqu'au 4 nov. 2026 ; le relais, le butin du gros match et leur coach en séries (V23 D et F) valent leurs trois phrases.
  // V27, tranche 3 (8 nov. 2026) : 2 710 — la boutique à ses nœuds (les sept nœuds, le prix remis à zéro, quatre achats, la pièce, les jetons perdus) vaut ses trois phrases.
  // V27, tranche 4 (8 nov. 2026) : 2 740 — le calendrier placé et son renfort, une phrase.
  // L'audit des modes (19 déc. 2026) : 2 880 — les trois modes du titre que la page taisait (À cartes, Sur glace, Simulé), quelques lignes chacun.
  borne('la page des règles est courte', mots, 300, 2880, 'mots');
  const taisait = [[/avantage numérique<\/strong> se joue avec tes unités spéciales/, 'l\'avantage numérique'], [/en <strong>prolongation<\/strong>, au premier but/, 'la prolongation'],
    [/le tour est dû/, 'le retrait au loto'], [/ne vivent qu'au Rogue/, 'ce qui ne vit qu\'au Rogue']];
  const encoreTu = taisait.filter(([re]) => !re.test(brut)).map(([, nom]) => nom);
  exiger('la page dit ce qu\'elle taisait (V2.2)', encoreTu.length === 0, encoreTu.join(' · ') || `${taisait.length} sujets dits`);
  // L'IMPACT EN CHIFFRES DE MATCH (js/impact.js) : un effet se lit en tirs et en buts par match ; la page le dit, et ne le dit plus en « Tirs +8 % ».
  exiger('la page dit qu\'un effet se lit en chiffres de match, par match', /chiffres de match/.test(texte) && /par match/.test(texte), 'chiffres de match · par match');
  exiger('la page ne lit plus un effet en pourcentage (« Tirs +8 % »)', !/(Tirs|Précision|Buts contre) [+−]\d+ ?%/.test(texte), 'plus de « Tirs +8 % »');
  const partis = [[/archétype/i, 'l\'archétype'], [/un match sur six/i, '« un match sur six »'], [/PENCHANT/, 'le PENCHANT'], [/franc-tireur|fabricant de jeu/i, 'les profils de S68'],
    [/chimie de trio/i, 'la chimie de trio de S72'], [/Trio d'énergie/i, 'le Trio d\'énergie'],
    [/système/i, 'les systèmes de ligne (V18)'], [/consigne du match/i, 'la consigne du match (V18)'], [/secondes par présence/i, 'la glace en secondes (V18)'], [/\bfit\b/i, 'le fit (V18)'],
    // V28, tranche 4 : l'ancien Rogue est parti, la page ne le décrit plus (le proprio et le ballottage sont revenus avec la saison, V30).
    // V30 : la run en carte est partie à son tour.
    [/Le camp|bouche-trou|carte de l'acte|Trois actes|La cible/, 'la run en carte (le camp, les bouche-trous, la carte de l\'acte, la cible)'], [/vestiaire<\/strong> rend ses jambes/, 'le vestiaire de la carte'],
    [/boutique|nœud/i, 'la boutique à ses nœuds'], [/classeur/i, 'le classeur'], [/Préparer le match/, '« Préparer le match »'],
    [/onglet AN/, 'l\'onglet AN · DN'], [/ajustement de série/i, 'l\'ajustement de série'], [/commanditaire/i, 'les commanditaires'], [/exigences/i, 'les exigences (elles reviennent avec la méta)'], [/chandail/i, 'les chandails de l\'ancien Rogue']];
  const encore = partis.filter(([re]) => re.test(texte)).map(([, nom]) => nom);
  exiger('la page ne parle plus de ce qui est parti', encore.length === 0, encore.join(' · ') || 'rien de parti');

  // Chaque chiffre annoncé, reconstruit depuis sa constante.
  const brille = stature => COTES_PAR_STATURE[stature].rare + COTES_PAR_STATURE[stature].legendaire;
  const minSal = Number((lire('js/game.js').match(/const MIN_SAL = ([\d_]+);/) || [])[1].replace(/_/g, ''));
  const EN_MOTS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept'];
  const slot = role => SLOTS.find(s => s.role === role && !s.scratch);
  const pen = (p, role) => getPositionPenalty(p, slot(role));
  const ecrits = [
    [`<strong>${REROLLS.season}</strong> relances d'année, <strong>${REROLLS.team}</strong> d'équipe et <strong>${REROLLS.pass}</strong> « passer »`, 'les relances'],
    [`<strong>${nombre(CAP / 1e6)} M$</strong>`, 'le plafond'],
    [`6 cases sous ${nombre(MODES.EXPRESS.cap / 1e6)} M$`, 'le plafond Express'],
    [`moins ${nombre(minSal / 1e6)} M$ par case`, 'le budget du choix'],
    [`★ Étoile (le ${nombre(NIVEAUX.find(n => n.cle === 'etoile').haut * 100)} % du haut), ★ Phénomène (le ${nombre(NIVEAUX.find(n => n.cle === 'phenomene').haut * 100)} % du haut)`, 'les niveaux'],
    [`un centre à l'aile perd ${pen({ p: 'C', np: 'C', secP: null }, 'AG')}, un ailier au centre ${pen({ p: 'LW', np: 'L', secP: null }, 'C')}, un ailier sur l'autre aile ${pen({ p: 'LW', np: 'L', secP: null }, 'AD')}, un défenseur du mauvais côté ${pen({ p: 'D', np: 'L', secP: null }, 'DD')}`, 'les pénalités de position'],
    [`des deux tiers en ${ADAPT_MATCHS} matchs`, 'l\'adaptation'],
    [`à ${PART_UNITE.F.slice(0, 3).map(x => nombre(x * 100)).join(', ')} et ${nombre(PART_UNITE.F[3] * 100)} %, les paires à ${PART_UNITE.D.slice(0, 2).map(x => nombre(x * 100)).join(', ')} et ${nombre(PART_UNITE.D[2] * 100)} %`, 'les parts de glace'],
    // V18 : les accords d'une ligne, dans l'ordre d'AFFINITES, et ce que fait son action spéciale (SPEC_MULT).
    ...(() => {
      const mot = ([g, r]) => `${PROFILS[g][r].ico} ${PROFILS[g][r].nom.toLowerCase()}`;
      return AFFINITES.map(a => [`${mot(a.a)} et ${mot(a.b)}`, `l'accord ${a.nom}`]);
    })(),
    [`un tir qui entre ${nombre(SPEC_MULT)} fois plus souvent`, 'l\'action spéciale'],
    // La robustesse (1.0, le dur de quatrième trio) : un écart-type, un soir ordinaire et un soir éreintant, et la dissuasion.
    [`ta finition monte de ${nombre(Math.round((Math.exp(K_ROB * ROB_ORDINAIRE) - 1) * 1000) / 10)} % et la sienne baisse d'autant ; un soir éreintant (un dos-à-dos) de ${nombre(Math.round((Math.exp(K_ROB) - 1) * 1000) / 10)} %`, 'la robustesse'],
    [`réduit les blessures de tes joueurs de ${nombre(Math.round((1 - Math.exp(-DISSUASION)) * 100))} %`, 'la dissuasion'],
    // Les badges (refonte 1) : chaque effet Platine, depuis EFFET_ROLE ; les coups, depuis COUP_JAMBES et COUP_ABSORBE.
    [`(lancers adverses −${nombre(EFFET_ROLE.checker * 100)} %, two-way et physique −${nombre(EFFET_ROLE.deuxsens * 100)} %)`, 'les badges qui étouffent'],
    [`(finition −${nombre(EFFET_ROLE.bagarreur * 100)} %)`, 'le bagarreur'],
    [`(ses coéquipiers +${nombre(EFFET_ROLE.power * 100)} %)`, 'le power forward'],
    [`(usure −${nombre(EFFET_ROLE.energie * 100)} %)`, 'le plombier'],
    [`(${nombre(1 + EFFET_ROLE.sniper)} fois plus)`, 'le sniper'],
    [`(sa paire +${nombre(EFFET_ROLE.offensif * 100)} %)`, 'le défenseur offensif'],
    [`finition +${nombre(EFFET_PALIER.finition * 100)} %, jeu +${nombre(EFFET_PALIER.creation * 100)} %, lancers +${nombre(EFFET_PALIER.lancers * 100)} %, lancers adverses −${nombre(EFFET_PALIER.defense * 100)} %, buts accordés au gardien −${nombre(EFFET_PALIER.arrets * 100)} %`, 'un palier gagné'],
    [`Chaque coup reçu coûte ${nombre(COUP_JAMBES)} jambes à un joueur moyen, de ${nombre(COUP_JAMBES * (1 - COUP_ABSORBE))} au plus costaud 🪨 à ${nombre(COUP_JAMBES * (1 + COUP_ABSORBE))} au plus léger 🪶 : la fiche dit le sien.`, 'les coups'],
    // Le jeu physique en événements (1.0).
    [`le frappé perd ${nombre(COUP_MARQUANT_JAMBES)} jambes sur-le-champ et se blesse ${nombre(BLESSURE_SONNE)} fois plus ce soir`, 'le coup marquant'],
    [`${BAGARRE_MINUTES} minutes et ${BAGARRE_JAMBES} jambes chacun, hors de leurs unités pendant ce temps ; le club du vainqueur gagne ${nombre(Math.round((ELAN_BAGARRE - 1) * 100))} % de finition pendant ${ELAN_DUREE} minutes, le perdant en perd ${nombre(Math.round((1 - ELAN_BAGARRE_PERDU) * 100))} %, et le battu se blesse ${nombre(BLESSURE_BAGARRE_PERDUE)} fois plus ce soir`, 'la bagarre'],
    [`${MELEE_MINUTES} minutes qui s'annulent`, 'la mêlée'],
    [`à ${ENERGIE_REF}, il rend sa moyenne ; chaque point de moins lui coûte ${nombre(ENERGIE_EFFET)} %`, 'l\'effet des jambes'],
    [`Frais (${NIVEAUX_JAMBES[0].min} et plus), Correct (${NIVEAUX_JAMBES[1].min}), Lourd (${NIVEAUX_JAMBES[2].min}), Vidé`, 'les niveaux de fatigue'],
    [`sous ${ENERGIE_BLESSURE}, il se blesse plus`, 'le seuil de blessure'],
    [`entre ${nombre(PART_AUX_MIN * 100)} et ${nombre(PART_AUX_MAX * 100)} %`, 'la part de l\'auxiliaire'],
    [`en prend ${nombre(PART_SANS_AUX * 100)} %`, 'le gardien rappelé'],
    [`${['zéro', 'un', 'deux', 'trois', 'quatre'][GARDIEN_SUITE_LIBRE]} départs de suite ; au ${['', 'deuxième', 'troisième', 'quatrième', 'cinquième'][GARDIEN_SUITE_LIBRE]}, il en perd ${GARDIEN_JAMBES_PAS} par départ, jamais sous ${GARDIEN_JAMBES_MIN}, et chaque ${GARDIEN_JAMBES_PAS} points perdus lui coûtent ${nombre(GARDIEN_USURE * 100)} %`, 'la fatigue des gardiens'],
    [`<strong>duel en ${['zéro', 'une', 'deux', 'trois', 'quatre'][PERIODES_DU_DUEL.length]} périodes</strong>`, 'le duel'],
    [`${INTENTIONS.ombre.ico} l'ombre suit ta vedette, ${INTENTIONS.chasse.ico} la chasse vise ton défenseur, ${INTENTIONS.centre.ico} il ferme le centre, ${INTENTIONS.assaut.ico} il lance de partout, ${INTENTIONS.cachot.ico} il cherche tes punitions`, 'les intentions'],
    ['<strong>Aucun choix avant le match</strong>', 'le duel sans plan (V29)'],
    // V9, tranche 6 : la commotion qui se souvient (`COMMOTION_MEMOIRE`, js/sim.js) — « de moitié » pour 0,5.
    [`Une commotion allonge la suivante de ${{ 0.5: 'moitié', 1: 'son double' }[Number((lire('js/sim.js').match(/const COMMOTION_MEMOIRE = ([\d.]+);/) || [])[1])] || '?'}`, 'la commotion'],
    // V29 : une pièce compte et monte par marches (js/pieces.js `MARCHES`, `BORNE_DU_CANAL`, `BANC_DES_SERIES` ; js/run.js `RUN`).
    [`+${MARCHES[0]}, +${MARCHES[1]} et +${MARCHES[2]} %`, 'les marches d\'une pièce'],
    [`se multiplient, jusqu'à ${BORNE_DU_CANAL} fois`, 'le produit d\'un canal'],
    [`et ${RUN.PIECES_DU_DEPART} autres sont tirées pour toi avant le repêchage`, 'les pièces du départ'],
    [`à partir de la ${BANC_DES_SERIES.findIndex(n => n > 0) + 1}e ronde, ${BANC_DES_SERIES.at(-1) === 1 ? 'une pièce' : `jusqu'à ${BANC_DES_SERIES.at(-1)} pièces`} de banc`, 'leur banc en séries'],
    [`${RUN.RELANCE} jetons puis le double à chaque relance du même soir, ${RUN.RELANCES_PAYEES} au plus`, 'la relance payée'],
    // V30 (js/run.js `RUN`) : la saison, son repêchage, sa ligue, ses quarts, ses cœurs, les étapes d'édition des clubs.
    [`tu gardes ${nombre(RUN.ESPACE / 1e6)} M$ d'espace sous le plafond, ${JETONS.depart} jetons en caisse, et ${RUN.REPECHAGE.RELANCES} relances de la roulette`, 'le départ de la run'],
    [`toi et ${RUN.LIGUE.CLUBS} vrais clubs, ${RUN.LIGUE.MATCHS} matchs`, 'la ligue'],
    [`de ${RUN.QUARTS.slice(0, -1).join(', ')} et ${RUN.QUARTS.at(-1)} matchs`, 'les quarts'],
    [`<strong>${RUN.COEURS} cœurs</strong>`, 'les cœurs'],
    [`${RUN.ETAPES.slice(0, 3).join(', ')} puis ${RUN.ETAPES[3]} étapes d'édition, ${RUN.ETAPES[4]} en séries`, 'les clubs qui montent'],
    [`(dans la bêta : ${RUN.ETAPES_CARTES[3]} au dernier quart, ${RUN.ETAPES_CARTES[4]} en séries, ${RUN.ETAPES_CARTES[5]} dès la ${RUN.RONDE_QUI_MONTE + 1}e ronde)`, 'les clubs qui montent, à la bêta'],
    [`${RUN.AFFICHES} par quart, que tu poses toi-même`, 'les affiches'],
    [`<strong>${RUN.PORTES}</strong> vrais vestiaires`, 'les portes'],
    [`ne libère que ${nombre(RUN.RACHAT * 100)} % de son salaire`, 'le rachat'],
    [`Passer paie ${RUN.PASSER} jetons`, 'la porte passée'],
    [`deux pochettes de joueurs, ${Object.values(RUN.POCHETTES).join(' et ')} jetons, une de chaque par quart`, 'les pochettes du bureau'],
    [`une pièce de banc parmi trois, ${PRIX_PIECE} jetons`, 'le marché du quart'],
    [`montée d'une édition, ${RUN.MONTER} jetons, une par marché`, 'la carte à monter'],
    [`${RUN.JETONS_PAR_MEDAILLE} jetons qui restent en caisse valent une médaille`, 'la caisse en médailles'],
    [`une victoire paie de ${RUN.JETONS_DU_MATCH[0]} à ${RUN.JETONS_DU_MATCH[1]} jetons selon le rang du club, une affiche de ${RUN.JETONS_DE_L_AFFICHE[0]} à ${RUN.JETONS_DE_L_AFFICHE[1]}, le rival ${RUN.JETONS_DU_RIVAL} ; une défaite ${RUN.JETONS_PERDU[0]}, une défaite en prolongation ${RUN.JETONS_PERDU[1]}`, 'les jetons d\'un match'],
    [`${RUN.PRIME_DU_QUART} jetons au plus par quart`, 'le plafond de la règle du coach'],
    [`dans un gros match, ${GALONS.CHAPEAU} buts, ${GALONS.GRAND_SOIR} points, un jeu blanc ou ${GALONS.MUR} arrêts dans une victoire ; sur la saison, ${GALONS.BUTS} buts et ${GALONS.POINTS} points`, 'les galons'],
    [`de ${recompenseDeLElite(0.99)} à ${recompenseDeLElite(0.01)} jetons`, 'la récompense d\'une élite'],
    [`${{ 0.5: 'la moitié' }[PART_PERDUE] || '?'} de cette somme en moins et ton club sonné ${SONNES_ELITE} matchs`, 'l\'élite perdue'],
    [`les ${RUN.LIGUE.PLACES} premiers du classement, quatre rondes en ${RUN.SERIE} de ${2 * RUN.SERIE - 1}`, 'les vraies séries'],
    [`${RUN.MEDAILLES_QUART_JOUE} par quart joué, ${MEDAILLES_ACTE.passe} si son bilan est tenu, ${MEDAILLES_ACTE.rival} de plus pour son rival battu, ${ecussonsDesSeries(1, false)} par ronde de séries gagnée, ${ecussonsDesSeries(0, true)} de plus pour la Coupe`, 'les médailles'],
    // V27, tranche 5 : le coach et son banc de cinq (js/pieces.js).
    [`<strong>Les coachs</strong> : ${Object.keys(COACHS).length} philosophies`, 'le nombre de coachs'],
    [`<strong>Ton banc</strong> a <strong>${CASES_DU_BANC}</strong> cases, pour toute la run`, 'le banc'],
    [`un rival battu ou une élite gagnée en offre une parmi <strong>${PIECES_OFFERTES}</strong>, le marché du quart en vend une`, 'd\'où viennent les pièces'],
    // V23 : le niveau de l'entraîneur, de Soutien à ★ Phénomène, fait sa maîtrise (js/niveaux.js `NIVEAUX[k].maitrise`).
    [`son rang dans cette lecture fait son niveau et la force de sa pièce de départ, de ×${nombre(NIVEAUX[0].maitrise)} au Soutien à ×${nombre(NIVEAUX[4].maitrise)} au ★ Phénomène`, 'la maîtrise de l\'entraîneur'],
    // V23 : la règle du coach (js/coachs.js), dite par ses constantes.
    [`(🐝 ${REGLES_DU_COACH.essaim.dit} : +${REGLES_DU_COACH.essaim.jetons} 🪙)`, 'la règle du coach'],
    [`ses <strong>${MODES.LOTO.relances}</strong> relances relancent les trois d'un coup`, 'les relances du loto'],
    // V7 : tes unités spéciales (js/sim.js `unitesSpeciales`), leurs parts du temps.
    [`${nombre(POIDS_AN[0] * 100)} et ${nombre(POIDS_AN[1] * 100)} % du temps, deux en désavantage à ${nombre(POIDS_DN[0] * 100)} et ${nombre(POIDS_DN[1] * 100)} %`, 'les unités spéciales'],
    // V3.6 : la lancée et le doute (`LANCEE`, js/sim.js) ; le feu qui s'entretient est parti avec le personnel (V21).
    [`${LANCEE.buts} buts en ${LANCEE.matchs} matchs, et ${nombre(LANCEE.facteur)} fois son vrai rythme, mettent un joueur <strong>sur sa lancée</strong> : précision +${pct(LANCEE.lancee.finition)} %, tirs +${pct(LANCEE.lancee.lancers)} %`, 'la lancée'],
    [`sans but en ${LANCEE.doute.matchs} matchs <strong>doute</strong> : précision −${pct(LANCEE.doute.finition)} %`, 'le doute'],
    // Les niveaux d'une carte de jeu (V25 B1 : l'échelle des joueurs, js/niveaux.js) : un diamant par niveau, du Soutien au ★ Phénomène.
    [NIVEAUX.map((N, k) => `${'◆'.repeat(k + 1)} ${nomDuNiveau(k).toLowerCase()}`).join(', '), 'les gemmes des cartes de jeu'],
    [`de 1 à ${EDITIONS.length}, qui change la carte entière : ${NOM_VARIANTE.commune} ; ${NOM_VARIANTE.peu}, un cadre de métal`, 'les éditions d\'une carte de joueur'],
    [`; ${NOM_VARIANTE.hors}, la photo prend toute la carte`, 'le Hors-cadre'],
    [`; ${NOM_VARIANTE.rare}, la feuille d'or`, 'l\'Or'],
    [`; ${NOM_VARIANTE.legendaire}, le prisme`, 'la Holo'],
    [`monte d'un, deux ou trois métaux`.replace('un, deux ou trois', ['peu', 'rare', 'legendaire'].map(r => ['zéro', 'un', 'deux', 'trois'][VARIANTE_PALIERS_G[r]]).join(', ').replace(/, (\S+)$/, ' ou $1')), 'les métaux d\'un gardien'],
    [`Or ou Holo : ${nombre(brille(0))} % des cartes d'un Soutien, ${nombre(brille(NIVEAUX.findIndex(n => n.cle === 'phenomene')))} % d'un ★ Phénomène`, 'les cotes d\'une brillante'],
  ];
  // Ce que la page dit d'une édition, en mots : le Cadre monte le second badge d'un métal, le Hors-cadre les deux, l'Or
  // aussi et son second rend plein, la Holo les deux de deux métaux.
  exiger('les éditions sont celles que la page dit', JSON.stringify(VARIANTE_PALIERS) === JSON.stringify({ commune: [0, 0], peu: [0, 1], hors: [1, 1], rare: [1, 1], legendaire: [2, 2] })
    && VARIANTE_PLEINE.rare && VARIANTE_PLEINE.legendaire && !VARIANTE_PLEINE.peu && !VARIANTE_PLEINE.hors, EDITIONS.map(r => NOM_VARIANTE[r]).join(' · '));
  // Les séries de la run, lues dans sa source (trois victoires, trois rondes : pas des réglages de `RUN`).
  exiger('les séries de la run sont les vraies, comme la page le dit : seize clubs, quatre rondes en 4 de 7', /quatre rondes en 4 de 7/.test(brut) && RUN.SERIE === 4 && RUN.LIGUE.PLACES === 16 && /const RONDES = 4;/.test(lire('js/run.js')));
  const manquants = ecrits.filter(([t]) => !brut.includes(t)).map(([t, nom]) => `${nom} (« ${t.slice(0, 70)} »)`);
  exiger('chaque chiffre de la page vient de sa constante', manquants.length === 0, manquants.join(' · ') || `${ecrits.length} chiffres vérifiés`);

  /*
   * 3b. CHAQUE PHRASE QUI DIT UN FAIT LE DIT VRAI (l'audit des modes, 19 déc. 2026 : la page disait « Aucune cote ne
   * s'affiche » deux mois après les cotes sur 20, « un loto de trois » d'un entraîneur tiré pour toi, « rien ne se décide
   * aux entractes » sans la bêta, et taisait trois modes du titre). Un chiffre se recompte plus haut ; une phrase, ici :
   * chacune est liée au fait du code qui la rend vraie, et chaque phrase partie l'est à celui qui la rend fausse. Si le
   * code change, le fait cesse d'être vrai et le juge rougit sur la phrase.
   */
  const src = f => lire(f);
  const { AXES } = await import('../js/niveaux.js');
  const { MATCH } = await import('../js/physique.js');
  const { REGLE } = await import('../js/combat.js');
  const { COLLECTION } = await import('../js/collection.js');
  const imposes = Object.values(RUN.IMPOSES).reduce((a, b) => a + b, 0), effectif = Number((src('js/run.js').match(/EFFECTIF = (\d+);/) || [])[1]);
  // les durées offertes à l'avant-match (le pas « Le match », 19 déc. 2026 : `pas_('periode', [60, 120, 180, 300].map(s => [s, …`)
  const periodes = ((src('js/sur-glace.js').match(/pas_\('periode', \[([\d, ]+)\]\.map\(s => \[s, /) || [])[1] || '').split(',').map(Number);
  const ouvertes = Number((src('js/rogue.js').match(/VOIES_DE_DEPART = VOIES\.slice\(0, (\d)\)/) || [])[1]);
  const clubsAuxCartes = ((src('js/match-cartes.js').match(/const CLUBS = \[([\s\S]*?)\]\.map/) || [])[1] || '').match(/\['\d{4}-\d{2}'/g) || [];
  const faitsVrais = [
    // Le 82-0 : la fiche montre les cotes sur 20 (`lesCotes`, js/repechage.js), six pour un patineur, trois pour un gardien.
    [`(${AXES.F.length} pour un patineur, ${AXES.G.length} pour un gardien)`, /export const lesCotes/.test(src('js/repechage.js')) && AXES.D.length === AXES.F.length, 'les cotes sur 20 de la fiche'],
    // La saison : l'entraîneur et deux pièces tirés pour toi (le Contrôle en offre plus), dix-sept imposés du cartable, le reste au repêchage, de toute la ligue.
    ['tiré pour toi au départ de la run (le Club peut t\'en offrir plusieurs au choix)', /coachs: 1 \+ n\('coach'\)/.test(src('js/rogue.js')) && /'Tiré pour toi'/.test(src('js/run-scenes.js')), 'l\'entraîneur tiré'],
    [`et ${RUN.PIECES_DU_DEPART} autres sont tirées pour toi avant le repêchage (le Club peut t'en laisser choisir une)`, /!k && o\.includes\(piece\) \? piece : o\[0\]/.test(src('js/run.js')), 'les pièces du départ, tirées'],
    [`jusqu'à ${imposes} joueurs tirés de ton cartable`, imposes > 0, 'les imposés du cartable'],
    [`${effectif - imposes} tours (jusqu'à ${effectif} si ton cartable est vide), à chacun le vestiaire d'un vrai club de toute la ligue`, JSON.stringify(RUN.REPECHAGE.BANDE) === '[0,1]', 'le repêchage de la run'],
    [`${ouvertes} sont ouvertes, les autres s'ouvrent en médailles au Club`, ouvertes > 0 && ouvertes < Object.keys(COACHS).length, 'les philosophies ouvertes'],
    ['rien ne se décide aux entractes. Dans la <strong>bêta à cartes</strong>, un gros match se joue au match à cartes', !/data-a="(plan|entracte)/.test(src('js/run-scenes.js')), 'les entractes de La saison, et la bêta'],
    // À cartes : les clubs du mode, le budget d'un arrêt et l'élan, le dernier changement, le paquet.
    [`deux des ${clubsAuxCartes.length} clubs-saisons du mode`, clubsAuxCartes.length > 1, 'les clubs du match à cartes'],
    [`${REGLE.BUDGET} points au plus (un de plus quand l'élan est plein)`, // Le mode À cartes ne passe pas de budget de run : l'arrêt garde `REGLE.BUDGET`, plus un à l'élan plein (la bêta peut le monter, #581).
      /budget: (REGLE\.BUDGET|\(S\.budget \?\? REGLE\.BUDGET\)) \+ \(S\.elanPlein \? 1 : 0\)/.test(src('js/combat.js')) && !/budgets/.test((src('js/match-cartes.js').match(/creerMatch\(\{[^}]*\}/) || [''])[0]), 'le budget d\'un arrêt'],
    // La bêta : le budget qui monte (RUN.BUDGET_DU_QUART), donné au club du joueur par la run, et la pige qui le suit (`pigeDe`).
    [`et un budget de ${RUN.BUDGET_DU_QUART.join(', ')} points par quart, autant de pigées`,
      RUN.BUDGET_DU_QUART[0] === REGLE.BUDGET && REGLE.PIGE === REGLE.BUDGET && /budgets: R\.cartes \? \{ \[h\]: budgetDuQuart\(R\) \}/.test(src('js/run.js')) && /export const pigeDe = S => REGLE\.PIGE \+ Math\.max\(0, \(S\.budget \?\? REGLE\.BUDGET\) - REGLE\.BUDGET\)/.test(src('js/combat.js')) && /k < pigeDe\(S\)/.test(src('js/combat.js')), 'le budget qui monte dans la bêta'],
    ['Chez toi, tu vois ce qu\'ils jouent avant de choisir ; sur la route, leur coach lit le genre de ta carte', /function montrerLeurChoix/.test(src('js/combat.js')) && /LIT_CLASSE/.test(src('js/combat.js')), 'le dernier changement'],
    [`${COLLECTION.PAQUET_MAX} cartes au plus`, true, 'le paquet de la bêta'],
    // Sur glace : les périodes au choix, la prolongation, les tirs de barrage (js/physique.js `MATCH`).
    [`Trois périodes de ${periodes[0] / 60} à ${periodes.at(-1) / 60} minutes (${MATCH.periode / 60} par défaut, même pour un réglage d'avant), puis ${MATCH.prolongation / 60} minutes de prolongation à ${MATCH.surglaceOT} contre ${MATCH.surglaceOT} et ${MATCH.rondesFusillade} tirs de barrage`, periodes.length > 1 && /periode: m\.deuxMinutes && m\.periode \|\| MATCH\.periode, deuxMinutes: true/.test(src('js/sur-glace.js')), 'les périodes de Sur glace'],
    // Rien ne compte pour ta partie : Sur glace n'écrit que ses deux clés (l'affiche, le match qui attend), et n'importe ni la partie ni la run.
    ['Rien ne compte pour ta partie', [...src('js/sur-glace.js').matchAll(/localStorage\.setItem\((\w+)/g)].every(m => ['CLE', 'CLE_MATCH'].includes(m[1])) && !/from '\.\/(partie|sauvegardes|run|game)\.js'/.test(src('js/sur-glace.js')), 'Sur glace ne garde rien'],
    // Simulé : un match, une série, cent matchs (js/exhibition.js).
    [`une série 4 de 7, ou ${Number((src('js/exhibition.js').match(/jouerExhibition\(\[loc, vis\], graine, quoi, (\d+)\)/) || [])[1])} matchs`, />Série 4 de 7</.test(src('js/exhibition.js')), 'ce que Simulé joue'],
    // Sur table : le match au plateau s'appelle « match rapide » ; « exhibition » est à Simulé.
    ['« Jouer un match rapide », dans sa Nouvelle partie', />Jouer un match rapide</.test(html) && /titre: 'Match rapide'/.test(src('js/modes-table.js')), 'le match rapide'],
  ];
  const faux = faitsVrais.filter(([t, ok]) => !brut.includes(t) || !ok).map(([t, ok, nom]) => `${nom} (${!brut.includes(t) ? `la page ne dit pas « ${t.slice(0, 60)} »` : 'le code ne le fait plus'})`);
  exiger('chaque phrase qui dit un fait est liée au code qui la rend vraie', faux.length === 0, faux.join(' · ') || `${faitsVrais.length} phrases`);
  // Ce que la page disait de faux, et ce qui le rend faux : jamais redit tant que le code n'a pas changé.
  const phrasesFausses = [
    [/Aucune cote ne s'affiche/, 'les cotes sur 20 sont à la fiche (`lesCotes`)'],
    [/loto de trois|ton coach, un parmi trois/, 'l\'entraîneur est tiré pour toi'],
    [/tu en choisis \d+ avant le repêchage/, 'les pièces du départ sont tirées'],
    [/vingt-trois tours|du bas de l'échelle/, 'dix-sept imposés, le repêchage dans toute la ligue'],
    [/prestige en ouvre/, 'les philosophies s\'ouvrent en médailles'],
    [/feuille du soir|la feuille :|ouverture du quart|feuille du duel/i, 'la feuille du soir et l\'ouverture du quart, parties à la V34'],
    [/« Les raretés »/, 'la rareté n\'est plus un mot du jeu : l\'édition'],
    [/<strong>Exhibition<\/strong>, dans le menu/, 'le match au plateau est le match rapide'],
  ];
  const redites = phrasesFausses.filter(([re]) => re.test(brut)).map(([, pourquoi]) => pourquoi);
  exiger('la page ne redit aucune phrase devenue fausse', redites.length === 0, redites.join(' · ') || `${phrasesFausses.length} phrases gardées`);
  // Chaque mode du titre a sa section : La saison, puis chaque façon de jouer un match (`FACONS`, js/menu.js) ; « exhibition » n'y nomme que Simulé.
  const facons = [...(src('js/menu.js').match(/const FACONS = \{([\s\S]*?)\};/) || [])[1].matchAll(/: \['([^']+)'/g)].map(x => x[1]);
  const titres = [...brut.matchAll(/<h3>([^<]+)<\/h3>/g)].map(x => x[1]);
  const muets = ['La saison', ...facons].filter(f => !titres.some(t => t.startsWith(f)));
  exiger('chaque mode du titre a sa section à la page des règles', facons.length >= 4 && muets.length === 0, muets.join(' · ') || `${facons.length + 1} modes`);
  const exhibitions = [...texte.matchAll(/[^.]*exhibition[^.]*/gi)].map(x => x[0].trim()).filter(t => !/^Simulé, l'exhibition/.test(t));
  exiger('« exhibition » ne nomme que Simulé, à la page et au bouton du plateau', exhibitions.length === 0 && !/>[^<]*exhibition[^<]*</i.test(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<section id="pageRegles"[\s\S]*?<\/section>/, '')), exhibitions.join(' · ') || 'Simulé seul');
}

/*
 * ---------- 5. chaque choix dit qui le demande ----------
 * Chaque histoire vraie sur des faits fabriqués : sa voix est une voix d'EXPEDITEURS, sa réplique nomme le joueur et ne
 * dit que des nombres reçus, son fait en dit au moins un. (Les scènes de l'ancien Rogue — la blessure, le butin, le
 * proprio — sont parties avec lui, V28, tranche 4.)
 */
{
  const voix = new Set(Object.values(EXPEDITEURS));
  const fautes = [];
  let n = 0;
  /*
   * LES HISTOIRES (V25 C1, js/histoires.js ; JP, C0 q. 1 : la réplique dit le chiffre du fait, jamais une stat du moteur) : sur
   * des faits fabriqués aux nombres distincts, la réplique NOMME le joueur et ne dit que des nombres reçus ; le fait aussi, et
   * il en dit au moins un. Une histoire fausse sur ces faits ne se juge pas ici (check_histoires les ouvre toutes).
   */
  const V = { buts: 60, passes: 50, gp: 63, matchsDeSaSaison: 82, clubs: 1, club: 'Vancouver', enCours: false, victoires: null, arrets: null };
  const F = { jour: 70, n: 24, jambes: 91, pire: { n: 'Doug Gilmour', cle: 'g', j: 74 }, vedette: { n: 'Pavel Bure', cle: 'y', fait: 'Pavel Bure : 14 points en 10 matchs', pts: 14, m: 10, sal: '7,6 M$' },
    gardien: { n: 'Felix Potvin', cle: 'fp', fait: 'Felix Potvin : 6 buts sur 31 tirs ce soir-là', m: 10, contre: 6 }, puni: { n: 'Tie Domi', cle: 'd', pun: 5, m: 8 },
    muet: { n: 'Alexei Yashin', cle: 'ay', sal: '7,6 M$', pts: 1, m: 10 }, blesses: [{ n: 'Al Secord', cle: 'as', m: 9, total: 12, genre: 'commotion', deja: 0 }, { n: 'Rob Ray', cle: 'rr', m: 4, total: 7, genre: 'aine', deja: 0 }],
    soirs: 4, dos: 1, visiteur: 3, domicile: 3, rival: 'Bruins 1995-96', bete: 'Wild 2010-11', caisse: 18, dernier: { pour: 2, contre: 6, adv: 'Kings 1993-94' }, rang: 30, equipes: 32, retard: 11, avance: null, dosRoute: 1,
    masse: { espace: 400000, libre: '0,4 M$', cap: 60000000, lourd: { n: 'Alexei Yashin', cle: 'ay', sal: '7,6 M$' } }, defaites: 5, serie: 0, coach: null, pousse: { n: 'Mats Sundin', cle: 'ms', pts: 5, m: 7, ou: '3e trio' },
    chapeau: { n: 'Mike Bossy', cle: 'mb', buts: 3 }, blanchissage: { n: 'Jeff Hackett', cle: 'jh' }, suites: [], jalon: { n: 'Jari Kurri', cle: 'jk', quoi: 'buts', total: 20, m: 38, sal: '4,2 M$' },
    duo: { marqueur: { n: 'Brett Hull', cle: 'bh' }, passeur: { n: 'Adam Oates', cle: 'ao' }, buts: 6, m: 10 }, recrue: { n: 'Teemu Selänne', cle: 'ts', pts: 9, m: 12 }, veteran: { n: 'Gordie Howe', cle: 'gh', age: 41, pts: 7, m: 10 },
    murEnVue: { n: 'Felix Potvin', cle: 'fp', v: 28, departs: 46 }, coup: { n: 'Tie Domi', cle: 'd', min: 5, adv: 'Kings 1993-94' }, pieceChaude: { cle: 'canonnier', nom: 'Le canonnier', ico: '🏹', m: 7, v: 5, d: 2 },
    mandat: { mot: 'faire les séries', rang: null }, gros: null, ronde: null, vraie: () => V };
  const recus = new Set([...JSON.stringify({ F, V }).match(/\d+/g), '30']);
  for (const [cle, H] of Object.entries(HISTOIRES)) {
    if (!H.quand(F)) continue;
    const sc = sceneDe(cle, F), j = H.joueur(F);
    if (!voix.has(sc.de)) fautes.push(`l'histoire ${cle} : la voix`);
    if (!sc.mot || /\{/.test(sc.mot) || !sc.mot.includes(nomCourt(j.n))) fautes.push(`l'histoire ${cle} : « ${sc.mot} » ne nomme pas ${nomCourt(j.n)}`);
    for (const x of sc.mot.match(/\d+/g) || []) if (!recus.has(x)) fautes.push(`l'histoire ${cle} : la réplique dit ${x}, un nombre qu'elle n'a pas reçu`);
    const nombres = sc.fait.match(/\d+/g) || [];
    if (nombres.some(x => !recus.has(x))) fautes.push(`l'histoire ${cle} : « ${sc.fait} » dit un nombre qu'il n'a pas reçu`);
    if (!nombres.length) fautes.push(`l'histoire ${cle} : « ${sc.fait} » ne dit aucun fait`);
    n++;
  }
  informer('les scènes', `${n} histoires jouées`);
  exiger('chaque histoire dit qui la demande : une voix, une réplique qui nomme et ne dit que le chiffre du fait, un fait qui porte ses nombres', fautes.length === 0 && n >= 10, fautes.slice(0, 4).join(' · ') || `${n} histoires vraies sur les faits fabriqués`);
}

verdict('La clarté');
