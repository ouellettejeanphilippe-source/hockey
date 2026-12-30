/**
 * LE COMMENTATEUR DU DIRECT (S70).
 *
 * JP : *ajouter pour chaque événement une grosse database de phrases que le
 * commentateur peut dire, voire mix and match pour variété max*.
 *
 * Une phrase n'est pas tirée d'une liste : elle se MONTE, pièce par pièce —
 * un cri, une action, une issue, une touche de couleur — et chaque pièce vient
 * de sa propre banque. Trente cris, quarante actions, quarante issues et
 * trente chutes font déjà des dizaines de milliers d'arrêts différents. La
 * couleur lit la soirée : le pointage (égalité, prise des devants, but
 * d'assurance, raclée), l'heure (fin de match serrée, prolongation), le
 * joueur (doublé, tour du chapeau), le gardien (trente arrêts, blanchissage).
 *
 * LES BANQUES SE TIRENT EN PAQUET : une pièce ne revient pas avant que toute
 * sa banque soit passée, donc un match ne radote pas. Le paquet est brassé
 * par la graine du match : revoir le même match redit les mêmes phrases — et
 * le direct qui reprend au deuxième entracte redit mot pour mot les deux
 * premières périodes.
 *
 * Les gabarits : {t} le tireur, {g} le gardien, {m} le marqueur, {att}
 * l'équipe qui attaque, {def} celle qui défend, {eq} celle dont on parle,
 * {autre} l'autre, {s} le pointage, {n} un nombre, {r} le temps qui reste,
 * {j} le joueur puni, {inf} l'infraction, {per} la période.
 */
import { gesteDuBut, FIN } from './recit.js';
import { generateur, avecArticle, estElide, nomCourt, cap, phraseDeClubs } from './util.js';

/* ---------- les arrêts dangereux ---------- */
export const CRI_ARRET = [
  'Oh !', 'Quel arrêt !', 'Attention !', 'Danger !', 'Ouf !', 'Mais quel arrêt !', 'Sauvé !', 'Refusé !',
  'Incroyable !', 'Pas cette fois !', 'Tout un arrêt !', 'Grosse occasion !', 'Ça passe proche !', 'Quelle parade !',
  'Quelle occasion ratée !', 'Spectaculaire !', 'On a eu chaud !', 'Pas de but !', 'Il dit non !',
  'Ça brasse devant le filet !', 'Presque !', 'La foule est debout !', 'Quelle séquence !', 'Ça sentait le but !',
  'Mais comment ?', 'Pas ce soir !', 'Chaude alerte !', 'Il était là !', 'Et non !',
  'Fermé à double tour !', 'Quel duel !',
];
/*
 * LES ACTIONS DU TIREUR COLLENT AU JOUEUR ET À SA LIGNE (S71, V18). JP : *les
 * phrases doivent fitter avec stats des joueurs et stratégies et cie*. Chaque
 * action porte des ÉTIQUETTES : le poste qu'elle exige (D, F) et ses
 * affinités — le style du tireur (canon, rapide, tireur, fab), le meilleur
 * accord de sa ligne (`AFFINITES`, js/sim.js : tir, filet, rebonds, pointe,
 * sortie, echec, trappe) et la situation (AN, DN). Un défenseur ne file plus
 * en échappée, et une ligne où la pointe s'accorde à l'écran se raconte à la pointe.
 */
export const ACTIONS_TIREUR = [
  ['{t} s\'amène seul devant le filet', 'F'], ['{t} reçoit une passe parfaite dans l\'enclave', 'F tir'],
  ['{t} décoche un boulet de la pointe', 'D canon pointe'], ['{t} tente sa chance du revers', 'F fab'],
  ['{t} surgit au deuxième poteau', 'F tir'], ['{t} fait dévier le tir de la pointe', 'F pointe'],
  ['{t} file en échappée', 'F rapide sortie'], ['{t} récupère le retour', 'F rebonds'],
  ['{t} coupe au filet en vitesse', 'F rapide'], ['{t} lance sur réception', 'tireur canon tir'],
  ['{t} se faufile entre les deux défenseurs', 'F rapide'], ['{t} arme son lancer frappé', 'canon pointe'],
  ['{t} vise la lucarne d\'un tir du poignet', 'tireur'], ['{t} contourne le filet et tente le tour du poteau', 'F rapide filet'],
  ['{t} pivote dans l\'enclave et décoche', 'F tireur'], ['{t} hérite d\'une rondelle libre devant le filet', 'F'],
  ['{t} déborde son couvreur sur l\'aile', 'F rapide'], ['{t} tente une feinte du revers', 'F fab'],
  ['{t} vole la rondelle et s\'échappe', 'F rapide echec'], ['{t} décoche du haut du cercle', 'F tireur canon'],
  ['{t} lance à travers un écran', 'D pointe'], ['{t} tente de faire dévier la rondelle', 'F pointe'],
  ['{t} a tout le filet devant lui', 'F'], ['{t} reçoit seul au deuxième poteau', 'F tir AN'],
  ['{t} tente sa chance en pleine course', 'F rapide sortie'], ['{t} profite d\'un revirement en zone neutre', 'F sortie trappe'],
  ['{t} lance sur un deux contre un', 'F sortie'], ['{t} se retrouve seul dans l\'enclave', 'F'],
  ['{t} fonce au filet, la rondelle sur la palette', 'F'], ['{t} ramasse une rondelle libre dans la cohue', 'F echec'],
  ['{t} vise bas, côté jambière', 'tireur'], ['{t} tente sa chance d\'un angle fermé', 'F'],
  ['{t} décoche sans ralentir', 'rapide canon sortie'], ['{t} décoche sur réception, un genou sur la glace', 'canon AN'],
  ['{t} reçoit la passe du fond de la zone', 'F filet'], ['{t} fait une feinte de tir et contourne le défenseur', 'F fab'],
  ['{t} redirige la passe en plein vol', 'F tir'], ['{t} saute sur une rondelle bondissante', 'F rebonds'],
  // Les défenseurs.
  ['{t} s\'avance de la ligne bleue et lance', 'D'], ['{t} pince à la ligne bleue et décoche', 'D pointe'],
  ['{t} monte en quatrième homme et tire', 'D rapide sortie'], ['{t} lance sur réception à la pointe', 'D canon pointe AN'],
  ['{t} tente un tir des poignets de la ligne bleue', 'D tireur'], ['{t} se glisse jusqu\'au cercle et lance', 'D rapide'],
  // Les accords de la ligne.
  ['{t} surgit de derrière le filet', 'F filet'], ['{t} reçoit une remise de derrière la ligne des buts', 'F filet'],
  ['{t} conclut un jeu de passes en triangle', 'F tir'], ['{t} vole la rondelle en échec avant et lance', 'F echec'],
  ['{t} arrache la rondelle le long de la bande en échec avant', 'F echec'], ['{t} jaillit en contre-attaque', 'F rapide sortie trappe'],
  ['{t} repart en contre après un revirement', 'F trappe'],
  // Les unités spéciales.
  ['{t} décoche sur l\'avantage numérique', 'AN'], ['La rondelle circule sur le jeu de puissance, {t} lance du cercle', 'F AN'],
  ['{t} s\'échappe en désavantage numérique', 'F DN'], ['{t} intercepte une passe en désavantage et fonce', 'F DN'],
];
/* Le texte seul, pour qui compte les pièces. */
export const ACTION_TIREUR = ACTIONS_TIREUR.map(([t]) => t);
export const LIEN_ARRET = [', mais ', '… ', ' : ', ', et ', ', '];
export const ISSUE_GARDIEN = [
  '{g} ferme la mitaine', '{g} sort la jambière', '{g} s\'étire de tout son long', '{g} dit non', '{g} lui ferme la porte',
  '{g} fait le grand écart', '{g} surgit de nulle part', '{g} plonge et le lui vole', '{g} l\'arrête du bloqueur',
  '{g} se couche sur la rondelle', '{g} ne bronche pas', '{g} gagne le duel', '{g} se jette et bloque tout',
  '{g} détourne en coin de patinoire', '{g} l\'arrête de l\'épaule', '{g} referme la jambière juste à temps',
  '{g} repousse de la jambière gauche', '{g} l\'arrête avec le masque', '{g} réussit un arrêt acrobatique',
  '{g} traverse le demi-cercle et bloque', '{g} garde les jambières collées', '{g} reste debout et absorbe le tir',
  '{g} s\'écrase en papillon', '{g} détourne la rondelle au-dessus du filet', '{g} fait dévier du bout de son bâton',
  '{g} se jette sur le dos et bloque', '{g} ne donne rien', '{g} gèle la rondelle', '{g} a suivi la rondelle jusqu\'au bout',
  '{g} a tout vu', '{g} règle le cas', '{g} s\'interpose', '{g} reste de glace', '{g} cueille la rondelle en pleine extension',
  '{g} étouffe le tir sur son plastron', '{g} lève la jambière au dernier moment', '{g} pique la rondelle du bout de la mitaine',
  '{g} bloque avec la palette de son bâton', '{g} ferme le cinq trous', '{g} glisse d\'un poteau à l\'autre et bloque',
];
export const CHUTE_ARRET = [
  'Il vole un but certain.', 'La foule n\'en revient pas.', 'Il fallait le faire.', 'Un arrêt qui vaut un but.',
  'Ça, c\'est un arrêt de gardien numéro un.', 'Il garde les siens dans le match.', 'Les partisans se lèvent pour l\'applaudir.',
  'Le tireur se prend la tête à deux mains.', 'On va le revoir au ralenti, celui-là.', 'C\'est peut-être l\'arrêt du match.',
  'Il a eu le dernier mot.', 'Il a lu le jeu avant tout le monde.', 'Le banc tape des bâtons sur la bande.',
  'Le tireur ne comprend pas ce qui vient d\'arriver.', 'Du travail de professionnel.', 'Un arrêt pour les faits saillants.',
  'La rondelle ne veut pas entrer.', 'Il a fallu tout son corps.', 'Ses coéquipiers lui tapent les jambières.',
  'Le tireur regarde le plafond.', 'Une vraie muraille.', 'Il ne s\'énerve jamais.', 'Rien de facile ce soir.',
  'Le public retient son souffle.', 'Le tireur n\'avait rien à se reprocher.',
];
export const CHUTE_ARRETS_NOMBREUX = [
  '{g} en est à {n} arrêts ce soir.', '{n} arrêts pour {g}, et ce n\'est pas fini.', 'Une soirée occupée pour {g} : {n} arrêts.',
  '{g} porte son équipe sur ses épaules : {n} arrêts.', '{n} arrêts ! {g} est le meilleur joueur sur la glace.',
  'Encore un, le {n}e de la soirée pour {g}.',
];
export const CHUTE_ARRET_SERRE = [
  'Arrêt crucial dans les circonstances !', 'Il reste {r} : quel moment pour un arrêt !',
  'Le genre d\'arrêt qui fait gagner des matchs.', 'Un arrêt en or à ce stade-ci !', 'Pas le temps de trembler : il reste {r}.',
  'Avec {r} à jouer, il n\'a pas le droit à l\'erreur.',
];
export const CHUTE_ARRET_POUSSE = [
  '{le att} {att:pousse|poussent} pour revenir.', '{le att} {att:cherche|cherchent} désespérément le but.', '{le att} {att:frappe|frappent} à la porte.', '{le att} {att:assiège|assiègent} la zone.',
  'Du côté {de att}, on sent que ça s\'en vient.', 'La pression monte sur {def}.', '{le att} ne {att:lâche|lâchent} pas le morceau.',
];
/* LES STATS DU TIREUR (S71) : une vedette qui rate se le fait rappeler. */
export const CHUTE_VEDETTE = [
  '{t} n\'a pas l\'habitude de rater ça : {n} buts cette saison.',
  'Même avec {n} buts cette saison, {t} ne trouve pas la faille.', '{n} buts cette saison pour {t}, mais pas celui-là.',
  '{t} en a {n} cette saison, et il repart les mains vides.',
];
export const CHUTE_BLANCHISSAGE = [
  'Le blanchissage tient toujours pour {g}.', '{g} flirte avec le blanchissage.', 'Toujours rien derrière {g}.',
  '{g} n\'a encore rien donné ce soir.', 'Le filet de {g} est toujours vierge.',
];

/* ---------- les séquences arrêtées (une action spéciale réussie, mais sauvée) ---------- */
export const ACTION_SEQUENCE = [
  '{le att} {att:déroule son|déroulent leur} système, {t} au bout de la séquence', 'Passe transversale parfaite de {att}, {t} reçoit',
  '{le att} {att:fait|font} tourner la rondelle en zone offensive, {t} trouve l\'ouverture',
  'Jeu de passes à une touche de {att} : {t} a le filet ouvert', 'Le jeu sort tout droit du tableau noir : {t} se présente seul',
  '{le att} {att:surcharge|surchargent} un côté de la patinoire et {t} surgit de l\'autre', 'Montée à trois de {att}, {t} décoche au bout',
  'Échange rapide entre les avants de {att}, {t} lance', '{le att} {att:gagne|gagnent} la mise au jeu, rondelle à {t} en retrait',
  'Le trio de {att} fait courir la défensive : {t} tire',
  '{le att} {att:fait|font} circuler la rondelle d\'un côté à l\'autre, {t} dans l\'enclave',
  'Passe dans l\'enclave de derrière le filet : {t}', 'Une remise en retrait parfaite pour {t}',
  '{le att} {att:force|forcent} la défensive à se commettre, {t} arrive en trombe', 'Le système de {att} crée une ouverture pour {t}',
];

/* ---------- les beaux jeux défensifs ---------- */
export const CRI_DEFENSE = [
  'Bien joué !', 'Superbe lecture !', 'Quelle défense !', 'Intelligent !', 'Beau travail !', 'Solide !', 'Rien à faire !',
  'Fermé à clé !', 'Personne ne passe !', 'Du hockey défensif de haut niveau !', 'Propre !', 'Très bien lu !', 'Quel repli !',
  'Discipline exemplaire !', 'Le mur tient !', 'Coupé net !',
];
export const ACTION_DEFENSE = [
  '{le def} {def:lit|lisent} le jeu et {def:coupe|coupent} la passe', '{le def} {def:étouffe|étouffent} le système de {att} avant le tir', 'Le repli de {def} est parfait',
  'Un défenseur de {def} ferme l\'enclave', '{le def} {def:bloque|bloquent} la ligne de passe', '{le def} {def:force|forcent} {le att} à tirer de loin',
  '{le def} {def:gagne|gagnent} la bataille le long de la bande', '{le def} {def:referme|referment} la porte en zone neutre', '{le def} {def:contient|contiennent} {le att} à la ligne bleue',
  'Un avant de {def} revient en repli et vole la rondelle', '{le def} {def:neutralise|neutralisent} l\'entrée de zone', '{le def} {def:bouche|bouchent} le centre',
  'Un défenseur de {def} dégage la zone avec autorité', '{le def} {def:garde|gardent} un bâton actif dans la ligne de passe',
  '{le def} {def:coupe|coupent} la transversale au dernier moment', '{le def} {def:double|doublent} le porteur de la rondelle', '{le def} {def:ferme|ferment} les couloirs',
  'Le centre de {def} redescend au bon moment', '{le def} {def:lit|lisent} la montée et {def:intercepte|interceptent}', '{le def} {def:tient sa|tiennent leur} ligne bleue',
];
export const CHUTE_DEFENSE = [
  'Le système de {att} tombe à plat.', '{le att} {att:doit|doivent} tout recommencer.', 'Pas une chance de marquer.', 'Chacun est à sa place.',
  'L\'entraîneur de {def} doit être content.', 'Cinq joueurs, une seule idée.', 'Aucune ouverture.',
  '{le att} ne {att:trouve|trouvent} pas la faille.', 'Le plan de match est respecté à la lettre.', 'Pas de cadeau ce soir.',
  'Du côté {de att}, on a déjà vu plus d\'inspiration.', '{le att} se {att:casse|cassent} les dents.', 'Le jeu ne se rend même pas au filet.',
  'Du travail qui ne paraît pas sur la feuille de match.',
];
export const ACTION_BLOQUE = [
  'Un joueur de {def} se jette devant le tir de {att}', '{le def} {def:bloque|bloquent} le lancer de la pointe', 'Le désavantage de {def} tient bon : {le att} {att:tire|tirent} de loin',
  '{le def} {def:dégage|dégagent} la zone', 'Un défenseur de {def} ramasse la rondelle et l\'envoie à l\'autre bout', '{le def} {def:tue|tuent} le temps le long de la bande',
  '{le def} {def:garde sa|gardent leur} boîte serrée', 'Un attaquant de {def} bloque le tir avec son patin', '{le def} {def:gagne|gagnent} la mise au jeu en désavantage et {def:dégage|dégagent}',
  '{le def} {def:fait|font} circuler {le att} sans laisser d\'ouverture',
];
export const CHUTE_BLOQUE = [
  'Les secondes s\'égrènent.', 'Le banc de {def} respire.', 'Les unités de désavantage font le travail.',
  'Deux minutes, c\'est long quand on joue à quatre.', 'Le banc applaudit l\'effort.', 'Des secondes précieuses de passées.',
  'Le jeu de puissance de {att} tourne à vide.', 'L\'avantage numérique de {att} ne trouve rien.',
];

/* ---------- les tirs ordinaires (« Voir tous les tirs ») ---------- */
export const ACTIONS_TIR = [
  ['Tir de {t}', ''], ['Lancer faible de {t}', ''], ['{t} tente sa chance de loin', ''], ['Tir de la pointe de {t}', 'D bleue'],
  ['Lancer frappé de {t}', 'canon bleue'], ['{t} lance du revers', 'F fab'], ['Tir des poignets de {t}', 'tireur'],
  ['{t} décoche de la ligne bleue', 'D bleue'], ['Tir sans danger de {t}', ''], ['{t} lance de l\'angle', 'F derriere'],
  ['Tir dans la circulation de {t}', 'bleue'], ['{t} essaie de le surprendre', ''], ['Tir voilé de {t}', 'bleue'],
  ['{t} lance en entrée de zone', 'F rapide contre'], ['Tir précipité de {t}', 'echec'], ['{t} tente un tir en rotation', 'F'],
  ['{t} lance sur l\'avantage numérique', 'AN'], ['Tir de loin de {t} pour dégager la pression', 'DN'],
];
export const ISSUE_TIR = [
  'arrêt de {g}', '{g} immobilise', '{g} bloque sans problème', 'facile pour {g}', '{g} fait dévier dans le coin',
  '{g} contrôle le retour', '{g} était bien placé', '{g} le voit venir', '{g} met la mitaine dessus', '{g} gèle la rondelle',
  'aucun problème pour {g}', '{g} fait l\'arrêt', '{g} absorbe le tir', '{g} envoie en coin', 'routine pour {g}',
];

/* ---------- les buts ---------- */
export const CRI_BUT = [
  'Et le but !', 'Il compte !', 'Dans le fond du filet !', 'La lumière rouge s\'allume !', 'Et ça rentre !',
  'Il lance et compte !', 'Et c\'est le but !', 'Le filet a tremblé !', 'Quel but !', 'Oh, le beau but !', 'Il marque !',
  'C\'est dedans !', 'Et la rondelle est dans le but !', 'Il ne pardonne pas !', 'Il fait bouger les cordages !', 'Et voilà !',
  'Ça y est !', 'Magnifique !', 'Tout un but !', 'Il trompe le gardien !', 'Et ça passe !', 'La rondelle est au fond !',
  'Et compte !', 'La foule explose !', 'Il fait mouche !', 'Quel jeu !', 'Il ne rate pas sa chance !', 'Ça, c\'est du hockey !',
  'Le gardien est battu !', 'Et le filet bouge !',
];
export const CONTEXTE_BUT = {
  premier: ['{le eq} {eq:brise|brisent} la glace.', 'Premier but de la rencontre.', 'La marque est ouverte.', '{le eq} {eq:ouvre|ouvrent} la marque.',
    '{le eq} {eq:frappe|frappent} le premier.', 'Le premier but, et dans un match comme celui-là, il pèse lourd.', '{le eq} {eq:ouvre|ouvrent} le pointage.'],
  egalite: ['C\'est à égalité, {s} !', 'Tout est à recommencer !', '{le eq} {eq:revient|reviennent} de l\'arrière !', 'L\'égalité est rétablie : {s}.',
    '{le eq} {eq:efface son|effacent leur} retard !', 'On a un nouveau match : {s} !', '{le eq} n\'{eq:a pas dit son|ont pas dit leur} dernier mot : {s}.'],
  devant: ['{le eq} {eq:prend|prennent} les devants !', '{le eq} {eq:passe|passent} en avant, {s} !', 'Et {le eq} {eq:mène|mènent} maintenant {s} !', '{le eq} {eq:brise|brisent} l\'égalité : {s} !',
    '{le eq} {eq:prend|prennent} l\'avance, {s}.', 'Le vent tourne : {le eq} {eq:mène|mènent} {s} !', 'C\'était égal. Plus maintenant : {s}.'],
  creuse: ['{le eq} {eq:creuse|creusent} l\'écart, {s}.', 'Une avance de {n} buts pour {eq}.', '{le eq} se {eq:donne|donnent} de l\'air.',
    '{le eq} {eq:prend|prennent} le contrôle du match.', '{s}, et {le autre} {autre:court|courent} après le match.', '{le eq} {eq:enfonce|enfoncent} le clou.',
    'Ça commence à peser lourd pour {autre}.'],
  raclee: ['Ça ressemble à une raclée : {s}.', 'La soirée tourne au cauchemar pour {autre}.', '{le eq} ne {eq:lève|lèvent} pas le pied : {s}.',
    'Dans les gradins, certains commencent à quitter.', '{s}. {le autre} n\'{autre:arrive|arrivent} plus à suivre.', 'Une raclée en règle : {s}.'],
  reduit: ['{le eq} se {eq:rapproche|rapprochent}, {s}.', 'L\'écart n\'est plus que de {n}.', '{le eq} {eq:refuse|refusent} d\'abdiquer !', '{le eq} {eq:donne|donnent} signe de vie.',
    'Le match n\'est pas fini !', '{le eq} {eq:revient|reviennent} dans le match : {s}.', '{le eq} {eq:relance|relancent} la soirée : {s}.'],
  doublé: ['Son deuxième du match !', 'Il récidive !', 'Un doublé ce soir.', 'Et de deux pour lui !', 'Il en a deux !',
    'Deux buts déjà ce soir !'],
  chapeau: ['TOUR DU CHAPEAU ! Les casquettes pleuvent sur la glace !', 'Et c\'est le tour du chapeau ! Les casquettes volent !',
    'Le tour du chapeau ! La glace se couvre de casquettes !',
    'Tour du chapeau ! Trois buts ce soir, et les casquettes tombent des gradins !'],
  festival: ['{n} buts ce soir ! Une soirée historique !', 'Il en est à {n} ! On n\'en voit pas souvent, des soirées comme celle-là !',
    '{n} buts ! Personne ne l\'arrête ce soir !'],
  an: ['L\'avantage numérique fait mal.', 'Le jeu de puissance livre la marchandise.',
    'L\'unité d\'avantage numérique a fait le travail.', 'La punition coûte cher.',
    'Ils avaient un joueur de plus, et ça paraît.', 'Le jeu de puissance n\'a pas raté son coup.'],
  dn: ['En désavantage numérique, en plus !', 'Un but en infériorité numérique : l\'autre banc n\'en revient pas.',
    'Ils étaient à quatre et ils marquent !', 'Un but en désavantage : le vent vient de tourner.'],
  special: ['Le jeu de {eq} fonctionne à merveille.', 'Exactement ce qu\'ils ont pratiqué.',
    'Le jeu parfait, tel que dessiné au tableau.', 'La chimie de ce trio fait des ravages.',
    'Le plan de l\'entraîneur, exécuté à la lettre.'],
  // L'accord de la ligne qui marque, quand il a fait le travail (S71, V18).
  pointe: ['La ligne bleue frappe encore.', 'Les tirs de la pointe finissent par payer.', 'Tout part de la ligne bleue ce soir.'],
  sortie: ['La contre-attaque a fait mal.', 'Ils attendaient l\'ouverture, ils l\'ont eue.', 'Frappés en transition !'],
  filet: ['Le jeu derrière le filet fonctionne.', 'Tout passe par derrière la ligne des buts.',
    'Le gardien ne savait plus où regarder.'],
  tir: ['Les passes courtes ont mystifié la défense.', 'Un jeu de passes à une touche, du grand art.',
    'Ils font tourner la défense en bourrique.'],
  rebonds: ['Le retour était là, il l\'a pris.', 'Un tir, un retour, un but.', 'Il fallait être là pour le rebond.'],
  echec: ['L\'échec avant a forcé le revirement.', 'Ils les ont étouffés dans leur zone.', 'La pression a payé.'],
  trappe: ['Patients, ils ont frappé en contre.', 'Ils ferment le jeu et piquent au bon moment.', 'Le plan défensif paie.'],
  tard: ['À {r} de la fin !', 'Dans les dernières minutes !', 'Un but qui pèse une tonne !', 'Au pire moment pour {autre} !',
    'Avec {r} à jouer !'],
  prolongation: ['C\'est terminé en prolongation !', '{le eq} {eq:gagne|gagnent} en prolongation !', '{le eq} l\'{eq:emporte|emportent} en prolongation !',
    'Mort subite, et {eq:c\'est|ce sont} {le eq} qui {eq:survit|survivent} !', 'Tout le banc saute sur la glace !'],
};

/* L'accord de la ligne ne se dit que si le geste du but le montre : « un tir, un retour, un but » après un retour, pas après une échappée. */
const ACCORD_VU = { pointe: /pointe|ecran|devie|baton/, sortie: /course|libre/, filet: /contour/, tir: /reception|tricote|triangle|transversale/, rebonds: /retour|acharne/, echec: /revirement|vole/, trappe: /course|libre|revirement/ };

/* ---------- les punitions ---------- */
export const INFRACTIONS = [
  'accrochage', 'obstruction', 'bâton élevé', 'cinglage', 'rudesse', 'avoir fait trébucher', 'avoir retenu', 'double-échec',
  'obstruction sur le gardien', 'avoir retardé le match', 'coup de coude', 'avoir donné de la bande', 'charge', 'avoir retenu le bâton',
  'rudesse après le sifflet', 'avoir dardé',
];
export const PHRASE_PUNITION = [
  '{j} écope de deux minutes pour {inf}.', '{j} s\'en va au banc des punitions pour {inf}.',
  'L\'arbitre lève le bras : {j}, deux minutes pour {inf}.', 'Deux minutes à {j} pour {inf}.', '{j} est chassé pour {inf}.',
  'Punition à {j} : {inf}.', '{j} prend le chemin du cachot pour {inf}.', 'Le sifflet retentit : {j}, {inf}.',
  '{j} va réfléchir deux minutes : {inf}.',
];
export const PHRASE_PUNITION_EQUIPE = ['Punition à {autre} pour {inf}.', '{le autre} {autre:écope|écopent} de deux minutes pour {inf}.'];
export const PHRASE_AVANTAGE = [
  'Avantage numérique pour {eq}.', '{le eq} {eq:va|vont} jouer à cinq contre quatre.', 'Le jeu de puissance de {eq} entre en scène.',
  '{le eq} {eq:aura|auront} deux minutes pour en profiter.', 'L\'unité d\'avantage numérique de {eq} saute sur la glace.',
];
export const COULEUR_PUNITION = [
  'Une punition évitable.', 'Derrière le banc, l\'entraîneur grimace.', 'La foule hue l\'arbitre.',
  'Il conteste, mais rien à faire.', 'Il ne semble pas d\'accord.', 'L\'arbitre n\'a pas hésité.',
  'Pas une décision populaire dans l\'amphithéâtre.', 'Il frappe la bande en entrant au cachot.',
  'Il n\'avait pas le choix, il était battu.', 'Une punition de paresse.',
];
export const COULEUR_PUNITION_TARD = [
  'Mauvais moment pour une punition !', 'Une punition coûteuse à ce stade du match !', 'Il n\'y a pas pire moment.',
  'Son entraîneur n\'en revient pas.',
];
export const RETOUR_PUNITION = [
  '{j} revient au jeu.', '{j} sort du cachot.', '{j} est libéré.', 'Fin de la punition de {j}.', '{j} saute sur la glace.',
];
export const RETOUR_EQUIPE = ['Fin de la punition.', 'Le puni revient au jeu.'];
export const COULEUR_RETOUR = [
  'Retour à cinq contre cinq.', 'Les deux équipes à forces égales.', 'Le désavantage de {eq} a tenu bon.',
  'Les unités de désavantage de {eq} ont fait le travail.', '{le autre} n\'{autre:a|ont} pas profité de l\'avantage.',
  'Mission accomplie pour {eq}.',
];

/* ---------- le jeu physique (1.0) : le coup marquant, la bagarre, la mêlée ---------- */
export const PHRASE_COUP = [
  '{j} écrase {c} contre la bande !', '{j} plaque {c} en pleine ligne bleue !', 'Quel coup d\'épaule de {j} sur {c} !',
  '{c} passe une mauvaise minute : {j} l\'a cloué dans le coin.', '{j} attendait {c} à la ligne rouge. Il ne l\'a pas manqué.',
  '{c} est relevé de la glace : {j} vient de le pilonner.', 'Bang ! {j} envoie {c} au tapis.', '{j} rentre dans {c} comme dans un mur.',
];
export const COULEUR_COUP = [
  'La foule se lève.', 'Ça s\'entend jusqu\'aux bancs.', 'Le banc de {autre} n\'aime pas ça.', 'Il s\'en souviendra ce soir.',
  'Un message envoyé.', 'Le match vient de changer de ton.', 'Ça va chauffer.', 'La baie vitrée tremble encore.',
];
export const PHRASE_BAGARRE = [
  'Les gants tombent ! {j} et {c} en viennent aux coups !', '{j} et {c} jettent les gants !', 'Bagarre ! {j} contre {c} !',
  '{j} s\'en prend à {c}, et ça dégénère !', 'Voilà {j} et {c} au centre de la glace, les gants par terre !',
];
export const ISSUE_BAGARRE = {
  gagne: ['{g} prend le dessus et laisse {p} sur la glace.', '{g} l\'emporte haut la main.', '{p} est tombé : {g} a gagné le duel.',
    'Quelques bons coups de {g}, et {p} demande grâce.', '{g} enchaîne les droites, les juges de ligne interviennent.'],
  nul: ['Les deux se tiennent, personne ne tombe.', 'Un combat égal, séparé par les juges de ligne.', 'Ni l\'un ni l\'autre ne cède.'],
};
export const COULEUR_BAGARRE = {
  gagne: ['Le banc de {eq} tape sur la bande !', 'La foule est debout pour {g}.', 'Ça donne de l\'élan à {eq}.',
    'Les deux s\'en vont au cachot, un seul la tête haute.'],
  nul: ['Un duel pour l\'honneur.', 'Les deux s\'en vont au cachot, chacun de son côté.', 'La foule a eu sa bagarre.'],
};
export const PHRASE_MELEE = [
  'Mêlée après le sifflet : {j} et {c} se poussent devant le filet.', '{j} et {c} se prennent le collet.', 'Ça chamaille dans le coin entre {j} et {c}.',
  'Un attroupement devant le filet : {j} et {c} au milieu.', '{j} en a assez de {c}, et le lui fait savoir.',
];
export const COULEUR_MELEE = [
  'Deux minutes chacun, rien de plus.', 'Les arbitres séparent tout le monde.', 'Ça se règle à deux minutes chacun.', 'Le ton monte.',
  'Les juges de ligne ont du travail ce soir.',
];

/* ---------- les périodes, le début, la fin ---------- */
export const FIN_PERIODE = [
  'Fin de la {per}.', 'La sirène retentit : fin de la {per}.', 'C\'est la fin de la {per}.', 'Voilà qui met fin à la {per}.',
  'Les joueurs rentrent au vestiaire : fin de la {per}.', 'La {per} est terminée.',
];
export const COULEUR_PERIODE = {
  egal: ['Tout est à égalité.', 'Rien n\'est décidé.', 'Personne ne se détache.', 'Un match chaudement disputé.',
    'Tout reste à faire.'],
  mene: ['{le eq} {eq:mène|mènent} {s}.', '{le eq} {eq:a|ont} l\'avantage au tableau.', '{le eq} {eq:garde|gardent} les commandes.', 'Avantage {à eq}.'],
  tirs: ['{le eq} {eq:domine|dominent} au chapitre des tirs.', 'Le gardien de {autre} a été occupé.', '{le eq} {eq:lance|lancent} tout ce qui bouge.'],
  prolongation: ['On s\'en va en prolongation !', 'Il faudra du temps supplémentaire !', 'Mort subite en vue !'],
};
export const DEBUT = [
  'Mise au jeu !', 'C\'est parti !', 'La rondelle est mise en jeu.', 'L\'arbitre laisse tomber la rondelle.',
  'Et c\'est commencé !', 'Le match est lancé.',
];
export const COULEUR_DEBUT = [
  'L\'amphithéâtre est plein à craquer.', 'Les deux formations sont prêtes.', 'Les gardiens tapent leurs poteaux.',
  'L\'ambiance est électrique.', 'Les partisans sont debout.', 'On annonce un grand match.', 'Les gardiens sont en place.',
];
export const FIN_MATCH = ['C\'est terminé !', 'La sirène finale retentit !', 'Fin du match !', 'Et c\'est fini !', 'Le match est terminé.'];
export const COULEUR_FIN = {
  blanchissage: ['Blanchissage pour {g} !', 'Un jeu blanc pour {g} !', '{g} n\'a rien donné de la soirée.'],
  raclee: ['Une soirée à oublier pour {autre}.', 'Une démonstration de {eq}.', '{le eq} n\'{eq:a|ont} laissé aucune chance.'],
  serre: ['Un match serré jusqu\'à la fin.', 'Ça s\'est joué à un but.', 'Du hockey haletant.',
    'Personne n\'a respiré avant la sirène.'],
  // Pas « la prolongation » : la phrase d'avant vient de la nommer (S74, l'agent de test).
  prolongation: ['La mort subite a tranché.', 'Il a fallu du temps supplémentaire.', 'Un seul but de plus, et tout était dit.'],
};

/* ---------- la mécanique ---------- */
/* Une suite de dés semée par une chaîne : le générateur de js/util.js (V25 A2), le même que le moteur. */
const suite = generateur;
/*
 * Devant un JOUEUR, l'élision seule : « d'Owen Power », « d'Arturs Irbe »
 * (QA S74b). Le nom arrive lié (<b>, <a>) : on lit sa première lettre sous les
 * balises (`estElide`, js/util.js). Pas de h : « de Hamel » se dit comme ça.
 */
const eliderJoueur = nom => estElide(String(nom).replace(/<[^>]*>/g, '').trim());
const remplir = (gabarit, v) => phraseDeClubs(gabarit, v)
  .replace(/(^|\s)(de|à|pour|sur) \{(eq|autre|att|def)\}/g, (m, av, prep, k) => (v[k] != null ? `${av}${avecArticle(prep, v[k])}` : m))
  .replace(/(^|\s)([Dd]|qu)e \{(t|g|m|j)\}/g, (m, av, d, k) => (v[k] != null && eliderJoueur(v[k]) ? `${av}${d}'{${k}}` : m))
  .replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? String(v[k]) : ''));
const majuscule = s => s.replace(/^(<[^>]+>)*([a-zà-ÿ])/, (m, tag, c) => `${tag || ''}${c.toUpperCase()}`);
/* Chaque morceau est une phrase ou plus : « les Bruins mènent » y prend sa capitale. */
const phrases = t => majuscule(t).replace(/([.!?] )(le |les |l')/g, (_, fin, art) => `${fin}${cap(art)}`);
const joindre = (...p) => p.filter(Boolean).map(phrases).join(' ');

/**
 * Le commentateur d'UN match. `graine` : celle du direct. Chaque méthode
 * rend une phrase en HTML (les noms arrivent déjà échappés ou liés).
 */
export function commentateur(graine) {
  const alea = suite(`com:${graine}`);
  const paquets = new Map();
  // Une pièce de la banque, sans remise : la banque se rebrasse quand elle est vide.
  const pige = (cle, liste) => {
    let p = paquets.get(cle);
    if (!p || !p.length) {
      p = liste.map((_, i) => i);
      for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
      paquets.set(cle, p);
    }
    return liste[p.pop()];
  };
  const oui = x => alea() < x;
  const fin = () => (oui(0.45) ? ' !' : '.');
  /*
   * UNE PIÈCE QUI COLLE (S71). `liste` : [texte, 'étiquettes']. Le poste
   * (D, F) est exigé ; les autres étiquettes sont des affinités. Quand des
   * pièces collent au style, à l'accord de la ligne ou à la situation, on les prend
   * deux fois sur trois ; sinon, les pièces sans affinité.
   */
  const pigeColle = (cle, liste, c) => {
    const poste = c.poste || 'F';
    const aff = new Set([c.style, c.acc, c.mode].filter(Boolean));
    const ok = liste.filter(([, t]) => { const e = t.split(' ').filter(Boolean); return !e.some(x => (x === 'D' || x === 'F') && x !== poste); });
    const colle = ok.filter(([, t]) => t.split(' ').some(x => aff.has(x)));
    const neutres = ok.filter(([, t]) => !t.split(' ').some(x => x !== 'D' && x !== 'F' && x));
    const pool = colle.length && (oui(0.67) || !neutres.length) ? colle : (neutres.length ? neutres : ok);
    const sig = `${cle}:${pool === colle ? [...aff].sort().join('+') : 'neutre'}:${poste}`;
    return pige(sig, pool.map(([t]) => t));
  };

  return {
    /* Un arrêt dangereux. c : { t, g, att, def, nArrets, serre, r, pousse, blanchissage } */
    arret(c) {
      const action = remplir(pigeColle('act', ACTIONS_TIREUR, c), c);
      const issue = remplir(pige('iss', ISSUE_GARDIEN), c);
      const corps = majuscule(`${action}${pige('lien', LIEN_ARRET)}${issue}${fin()}`);
      const cri = oui(0.6) ? pige('cri', CRI_ARRET) : '';
      return joindre(cri, corps, this.couleurArret(c));
    },
    /* Une séquence qui se rend au filet et que le gardien arrête. */
    sequence(c) {
      const corps = majuscule(`${remplir(pige('seq', ACTION_SEQUENCE), c)}${pige('lien', LIEN_ARRET)}${remplir(pige('iss', ISSUE_GARDIEN), c)}${fin()}`);
      return joindre(oui(0.5) ? pige('cri', CRI_ARRET) : '', corps, this.couleurArret(c));
    },
    couleurArret(c) {
      const choix = [];
      if (c.nArrets >= 25 && c.nArrets % 5 === 0) choix.push(['nb', CHUTE_ARRETS_NOMBREUX]);
      if (c.serre) choix.push(['serre', CHUTE_ARRET_SERRE]);
      if (c.pousse) choix.push(['pousse', CHUTE_ARRET_POUSSE]);
      if (c.blanchissage) choix.push(['blanc', CHUTE_BLANCHISSAGE]);
      if (c.butsSaison >= 20) choix.push(['vedette', CHUTE_VEDETTE]);
      if (choix.length && oui(0.6)) { const [k, l] = choix[Math.floor(alea() * choix.length)]; return remplir(pige(k, l), { ...c, n: k === 'vedette' ? c.butsSaison : c.nArrets }); }
      return oui(0.55) ? remplir(pige('chute', CHUTE_ARRET), c) : '';
    },
    /* Un beau jeu défensif : une action étouffée. c : { att, def } */
    defense(c) {
      const corps = majuscule(`${remplir(pige('def', ACTION_DEFENSE), c)}${fin()}`);
      return joindre(oui(0.55) ? pige('crid', CRI_DEFENSE) : '', corps, oui(0.6) ? remplir(pige('chd', CHUTE_DEFENSE), c) : '');
    },
    /* Un tir de loin en désavantage, sans danger. */
    bloque(c) {
      const corps = majuscule(`${remplir(pige('blq', ACTION_BLOQUE), c)}${fin()}`);
      return joindre(corps, oui(0.55) ? remplir(pige('chb', CHUTE_BLOQUE), c) : '');
    },
    /* Un tir ordinaire. c : { t, g } */
    tir(c) {
      return majuscule(`${remplir(pigeColle('tir', ACTIONS_TIR, c), c)}, ${remplir(pige('itir', ISSUE_TIR), c)}.`);
    },
    /* Un coup marquant (1.0). c : { j, c (la cible), eq, autre }. */
    coup(c) {
      return joindre(majuscule(remplir(pige('coup', PHRASE_COUP), c)), oui(0.6) ? remplir(pige('ccoup', COULEUR_COUP), c) : '');
    },
    /* Une bagarre. c : { j, c, g (le gagnant), p (le perdant), eq (le club du gagnant), autre }. */
    bagarre(c) {
      const issue = c.g ? ISSUE_BAGARRE.gagne : ISSUE_BAGARRE.nul, couleur = c.g ? COULEUR_BAGARRE.gagne : COULEUR_BAGARRE.nul;
      return joindre(majuscule(remplir(pige('bag', PHRASE_BAGARRE), c)), remplir(pige(c.g ? 'ibag' : 'ibagn', issue), c), oui(0.7) ? remplir(pige(c.g ? 'cbag' : 'cbagn', couleur), c) : '');
    },
    /* Une mêlée. c : { j, c }. */
    melee(c) {
      return joindre(majuscule(remplir(pige('mel', PHRASE_MELEE), c)), oui(0.6) ? remplir(pige('cmel', COULEUR_MELEE), c) : '');
    },
    /*
     * Un but. c : { but, m (le nom court, échappé), g, eq, autre, pour, contre,
     * nMatch (ses buts ce soir), r, tard, ot }. `pour` et `contre` : le
     * pointage APRÈS le but, du côté de l'équipe qui marque.
     */
    but(c) {
      const b = c.but;
      const s = `${c.pour}-${c.contre}`;
      const v = { ...c, s, n: Math.abs(c.pour - c.contre) };
      let corps;
      // LA MÊME PHRASE QUE LE SOMMAIRE ET LA REPRISE (30 déc. 2026) : tirée ici au hasard, elle racontait un autre but.
      const G = c.ot || b.gagnant ? null : gesteDuBut({ passeurs: [], instant: 0, ...b });
      if (b.desert) corps = `${c.m} marque dans un filet désert.`;
      else if (!G) corps = `${c.m} ${pige('finot', FIN)} face à ${c.g}.`;
      else corps = `${c.m} ${remplir(G.geste.replace('{G}', '{g}'), v)}${G.appui ? `, ${G.appui}` : ''}.`;
      const ctx = [];
      if (c.nMatch >= 4) ctx.push(remplir(pige('fest', CONTEXTE_BUT.festival), { ...v, n: c.nMatch }));
      else if (c.nMatch === 3) ctx.push(pige('chap', CONTEXTE_BUT.chapeau));
      else if (c.nMatch === 2 && oui(0.7)) ctx.push(pige('dbl', CONTEXTE_BUT.doublé));
      if (c.ot) ctx.push(remplir(pige('ot', CONTEXTE_BUT.prolongation), v));
      else {
        // « devant » : c'était égal avant ce but ; « creuse » : on menait déjà.
        const ecart = c.pour - c.contre;
        const cle = c.pour + c.contre === 1 ? 'premier' : ecart === 0 ? 'egalite'
          : ecart === 1 ? 'devant' : ecart >= 4 ? 'raclee' : ecart > 1 ? 'creuse' : 'reduit';
        if (c.tard && (cle === 'egalite' || cle === 'devant')) ctx.push(remplir(pige('tard', CONTEXTE_BUT.tard), v));
        ctx.push(remplir(pige(cle, CONTEXTE_BUT[cle]), v));
      }
      if (b.an && oui(0.6)) ctx.push(pige('an', CONTEXTE_BUT.an));
      else if (b.dn) ctx.push(pige('dn', CONTEXTE_BUT.dn));
      else if (b.acc && CONTEXTE_BUT[b.acc] && G && ACCORD_VU[b.acc]?.test(G.preuves.join(' ')) && (b.special === 'reussie' ? oui(0.8) : oui(0.25))) ctx.push(remplir(pige(`acc:${b.acc}`, CONTEXTE_BUT[b.acc]), v));
      else if (b.special === 'reussie' && oui(0.6)) ctx.push(remplir(pige('spec', CONTEXTE_BUT.special), v));
      return joindre(pige('crib', CRI_BUT), corps, ...ctx);
    },
    /* Une punition. c : { j (nom, ou vide), eq (qui profite), autre (le puni), tard } */
    punition(c) {
      const v = { ...c, inf: pige('inf', INFRACTIONS) };
      const tete = c.j ? remplir(pige('pun', PHRASE_PUNITION), v) : remplir(pige('pune', PHRASE_PUNITION_EQUIPE), v);
      const coul = c.tard && oui(0.7) ? pige('punt', COULEUR_PUNITION_TARD) : oui(0.35) ? pige('punc', COULEUR_PUNITION) : '';
      return joindre(majuscule(tete), remplir(pige('av', PHRASE_AVANTAGE), v), coul);
    },
    /* Le puni revient. c : { j, eq (qui était puni), autre } */
    retour(c) {
      const tete = c.j ? remplir(pige('ret', RETOUR_PUNITION), c) : pige('rete', RETOUR_EQUIPE);
      return joindre(majuscule(tete), remplir(pige('retc', COULEUR_RETOUR), c));
    },
    /* La fin d'une période. c : { per, eq (qui mène ou null), autre, s, eqTirs, autreTirs, ot } */
    periode(c) {
      const tete = majuscule(remplir(pige('per', FIN_PERIODE), c));
      let coul;
      if (c.ot) coul = pige('perot', COULEUR_PERIODE.prolongation);
      else if (!c.eq) coul = pige('pereg', COULEUR_PERIODE.egal);
      else coul = remplir(pige('perm', COULEUR_PERIODE.mene), c);
      const tirs = c.eqTirs && oui(0.5) ? remplir(pige('pert', COULEUR_PERIODE.tirs), { eq: c.eqTirs, autre: c.autreTirs }) : '';
      return { tete, couleur: joindre(coul, tirs) };
    },
    debut() {
      return joindre(pige('deb', DEBUT), oui(0.7) ? pige('debc', COULEUR_DEBUT) : '');
    },
    /* La fin. c : { eq (le vainqueur), autre, g (le gardien du vainqueur), blanchissage, ecart, ot } */
    fin(c) {
      let coul = '';
      if (c.blanchissage) coul = remplir(pige('fb', COULEUR_FIN.blanchissage), c);
      else if (c.ot) coul = pige('fot', COULEUR_FIN.prolongation);
      else if (c.ecart >= 4) coul = remplir(pige('fr', COULEUR_FIN.raclee), c);
      else if (c.ecart === 1) coul = pige('fs', COULEUR_FIN.serre);
      return { tete: pige('fin', FIN_MATCH), couleur: phrases(coul) };
    },
  };
}

/* Le nom court d'un joueur, échappé : ce que le commentateur dit au micro. */
export const nomDeMicro = (p, esc) => esc(nomCourt(p && p.n ? p.n : ''));
