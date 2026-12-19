/*
 * LE MATCH À CARTES — le moteur (le mode d'essai du menu, js/match-cartes.js ; ses règles : docs/refonte-v35-regles.md).
 * Venu du prototype du 10 déc. 2026 ; depuis, le jeu est sa seule source (JP : « on veut tout commiter dans le jeu »). Pur : ni DOM ni stockage ; une graine et les mêmes choix rejouent le même match (chaque présence
 * et chaque arrêt tirent de LEUR flux, `avecHasardIsole`). Il lit le moteur du jeu par `COMBAT_MOTEUR` (js/sim.js).
 *
 *   LE MATCH      roule tout seul, présence par présence, sur une seule horloge ; la rotation du coach.
 *   UN ARRÊT      un rendez-vous (la première présence de chaque période, la mi-période) ou un moment que le match amène.
 *                 Les DEUX clubs y jouent leurs cartes en même temps (un budget par arrêt) : deux cartes de base (dont « Laisser le coach faire »)
 *                 et celles de la main qui conviennent. La paire change ce que le moteur tire (RENCONTRES).
 *   LES JAMBES    une seule barre, sur 100 : celles de chaque joueur dans sa saison (`p.energie`), lues par unité (`jambesDUnite`). La glace, les
 *                 cartes et les coups les usent ; rien ne remonte de soi dans le match (JP, 14 déc. 2026 : *une ressource sur tout le match*).
 *   UNE CARTE     ne pousse aucun pourcentage : elle POSE UN ÉVÉNEMENT NOMMÉ que le moteur résout (une chance de qualité
 *                 à un tireur nommé, une bagarre, une mineure provoquée) ou une consigne qui dure son temps.
 *   USÉ           sous 70 de jambes, une carte jouée à bout, une bagarre perdue ou un tir bloqué tire une blessure ; sous 60,
 *                 elle peut être la dernière (« fini pour la run »).
 */
import { entreDeux, lieuDe, GEOGRAPHIE } from './geographie.js';
import { origineDe, europeen } from './origines.js';
import { SLOTS, PART_UNITE, createTeam, activeLineup, getPlayerKey, profilMatch, teamStrength, feuilleVierge, badgesDe, avecHasardIsole,
  energieDe, fits, BLESSURES, joueursDeLaSaison, PROFILS, COMBAT_MOTEUR as MOTEUR } from './sim.js';
import { generateur, gauss, estD, hache } from './util.js';
import { niveauDe, ETOILE, axes20, cote20 } from './niveaux.js';

export const REGLE = {
  // Passe 3 : le moteur joue le tour en huit présences ; l'unité qu'on envoie contre leur tête en prend trois (2 min 30),
  // les autres trios roulent sur les cinq qui restent ; quand leur tête attaque, c'est elle qui défend (K_TETE des fois).
  PART_TETE_D: 0.44, K_TETE: 0.7, JAMBES_VAGUE: 2, Q_GLACE: 0.8, Q_A_BOUT: 0.85,  VAGUE_1: 1.3,
  JAMBES_CRAN: 8, COUP_JAMBES: 12, COUP_MIN: 2, ENDURANCE_REF: { F: 15, D: 20 }, ENDURANCE_PAR_MIN: 0.025, ENDURANCE_MIN: 0.8, ENDURANCE_MAX: 1.15,
  // Passe 5 : le match roule, présence par présence (50 s) ; l'énergie se dépense quand l'unité joue et revient au banc.
  // Passe 6 : chaque club SA rotation et SES durées (secondes, du 1er au 4e trio, de la 1re à la 3e paire), tirées à ±15 % ;
  // un trio à bout écourte, le 1er trio d'un club qui tire de l'arrière en fin de match s'étire. RESTE : après un sifflet, une
  // unité sortie depuis moins de 15 s reste. ENFERME : pris dans sa zone (un lancer adverse dans les 12 dernières secondes),
  // une fois sur trois le trio ne peut pas changer et reste 15 s de plus ; pris, il écope deux fois plus.
  PRESENCE_F: [55, 50, 45, 40], PRESENCE_D: [70, 60, 50], PRESENCE_A_BOUT: 0.75, PRESENCE_RETARD: 1.15, RESTE: 15 / 60, SEGMENT_MIN: 2 / 60,
  P_ENFERME: 1 / 3, ENFERME: 15 / 60, ENFERME_VU: 12 / 60, K_PRIS: 2, APPARIE_DETTE: 0.6,
  DUREE_PRESENCE: 50 / 60, COUT_F: 2.3, COUT_D: 1.6, SEUIL_A_BOUT: 30, ECART_MOMENTS: 2, MOMENTS_DU_MATCH: 3, P_GEL: 0.12,
  Q_BASE: 1.3, Q_MISE: 1.3, Q_ECRAN_SEUL: 1.15, K_FERME: 0.7, K_FERME_EUX: 0.7, K_DN_MEILLEURS: 0.8, K_BLOC: 0.7, K_OMBRE: 0.8, K_DUR: 1.6, K_DUR_EUX: 0.85, K_POLICIER: 0.85, POLICIER_ELAN: 0.5,
  K_ETOUFFE: 0.5, K_SERRE: 0.8, K_OUVERT: 1.05, K_SIX: 1.6, K_ARBITRES: 1.35,
  PRESSION_MAX: 3,   ECHANGES_ENTRACTE: 2,   PIGE: 1, PHASE_FORTE: 1.5, PHASE_CONTRE: 0.75, P_DEPART: 0.65, P_DEPART_ECHAPPEE: 0.5, P_BLOQUE: 0.65, FORME_PRESENCE: 4,
  // La qualité d'une chance (le facteur de `jouerCote` sur la finition) et son plafond ; calées par robots.
  Q_CQ: 1.6, Q_FORTE: 1.2, P_MAX_CQ: 0.55, Q_ECHAPPEE: 2.2, Q_ECHAPPEE_FORTE: 2.6, P_MAX_ECHAPPEE: 0.6,   JAMBES_A_BOUT: 1, JAMBES_CARTE_A_BOUT: 6, JAMBES_BLOC: 4, JAMBES_PHYSIO: 6,
  SEUIL_BLESSURE: 70, SEUIL_FIN: 60, P_BLOC: 0.15, COIN_ECOPE: 0.25, COIN_ECOPE_FORT: 0.125,
  VIDEO: 2 / 3, FILET_DESERT: 0.40, CEINTURE: { video: 1, physio: 2, gardiens: 1 },
  // Passe 8, l'équilibre des cartes. La main se garde d'un arrêt à l'autre, sans limite (JP, 14 déc. 2026 : *comme Pokémon* ; *main
  // infinie*). Aucune carte jouable garantie (JP : *si une carte est useless, c'est dû au deck*). BUDGET : les points d'un arrêt
  // (JP, 14 déc. 2026 : *un budget par arrêt* ; *2 points, qui montent dans la run*), dépensés en cartes de ta main (`prixDe`).
  // K_JEU, FENETRE_JEU : pendant qu'un club exécute un jeu dessiné (une chance de carte), son jeu ordinaire baisse : la
  // chance REMPLACE une part des lancers de sa fenêtre. P_COIN : la chance qu'aller dans le coin donne un sifflet.
  // K_BASE : le petit quelque chose de sûr d'une carte de base (ils lancent un peu moins, deux minutes). K_SURVEILLE, RETOURNE :
  // la table des rencontres (ton meilleur trio surveille leur chance ; répondre dans le jeu retourne le coin).
  // MARGE_ROBOT : le robot qui lit ne joue une chance que si son tireur vaut au moins la cote du gardien moins cette marge.
  Q_JEU: 1.1, BUDGET: 2, REGLE_ECART: 3, POUSSER: 3, P_DEPART_BASE: 0.25, K_JEU: 0.75, FENETRE_JEU: 2.5, P_COIN: 0.4, K_BASE: 0.95, K_SURVEILLE: 0.7, RETOURNE: 2, MARGE_ROBOT: 3, RESERVE_ROBOT: 30, LIT_CLASSE: 0.8,
  // Passe 8, LA FATIGUE DANS LA PRÉSENCE : la cote (pour / contre) des lancers d'un trio selon le temps qu'il a passé sur la
  // glace, par tranche de 15 s (0–15, 16–30, 31–45, 46–60, plus d'une minute). Repères publics de part de tirs : ≈ 52 % à
  // 16–30 s, 46 % à 46–60 s, 40 % au-delà ; cote = part / (1 − part). 0–15 s et 31–45 s : posés par moi (50 % et 49 %).
  // Le taux de lancers d'un club est multiplié par racine(sa cote / la cote de l'autre) : la part suit, le total reste.
  FATIGUE: [1, 1.083, 0.96, 0.852, 0.667], TRANCHE: 15 / 60,
  // APPARIE_VOL : au vol aussi, le coach local envoie son trio le plus défensif si leur meilleur trio vient de sauter (minutes).
  APPARIE_VOL: 0,
  // Passe 2 : le policier vide aussi l'unité de celui qu'il invite (1 de souffle) ; le fil garde huit lignes.
  // La mesure (V35) : la chance d'être vu, bornée ; des arbitres sévères la multiplient ; ce qu'un robot prête à une tricherie.
  MAJEURE_MINUTES: 5,
  MESURE_MIN: 0.05, MESURE_MAX: 0.9, MESURE_SEVERES: 1.5, MESURE_VALEUR: 0.85,
  // Ce que chaque tricherie risque d'être vue : la palette, l'équipement, l'aréna, l'arbitre ; la palette adverse légale.
  MESURE_PALETTE: 0.25, MESURE_EQUIPEMENT: 0.2, MESURE_MAISON: 0.15, MESURE_ARBITRE: 0.3, PALETTE_LEGALE: 0.4,
  // La carte qui grandit (V35) : le compte qu'une carte relit au plus ; la chance que le bâton chanceux casse après un match.
  GRANDIT_MAX: 10, BATON_CASSE: 0.08,
  // LE MÉTIER (V35, l'équipe variée ; JP, 14 déc. 2026, sur carte : *souple : le badge la rend forte*) : une carte de jeu qui nomme
  // un métier (`metier`) se joue par n'importe qui ; si un joueur de l'unité qui saute porte ce badge, elle pèse `METIER` de plus
  // par palier (le danger d'une chance, la part des tirs d'un effet).
  METIER: 0.08,
  };
/* La chance qu'un dé de blessure blesse, et que cette blessure soit la dernière, lues sur les jambes. */
/* L'ÉNERGIE EST CENTRÉE SUR LA ROTATION DU COACH : au banc, une unité reprend exactement ce que sa part de glace ordinaire
   (PART_UNITE) lui coûte ; elle ne baisse pour de bon que si on la fait jouer plus que sa part. */
const chanceDeBlessure = j => (j < REGLE.SEUIL_BLESSURE ? Math.min(0.6, 0.35 + (REGLE.SEUIL_BLESSURE - j) / 100) : 0);
/* Le soir éreintant (`ereintant`) : la même chance, `BLESSURE_EREINTANT` fois, jamais au-delà de neuf sur dix. */
const auSoir = (M, pb) => (M.ereintant ? Math.min(0.9, pb * MOTEUR.BLESSURE_EREINTANT) : pb);
const chanceDeFin = (j, aMort) => (j < REGLE.SEUIL_FIN ? Math.min(0.8, (0.15 + (REGLE.SEUIL_FIN - j) / 100) * (aMort ? 2 : 1)) : 0);

/*
 * LES CARTES. `badges` : qui peut la porter (aucun : toute unité, payée par le trio de tête) ; `metier` : le badge qui la joue
 * forte, sans l'exiger ; `cout` : les crans de jambes qu'elle prend à l'unité qui la joue (négatif : elle en rend) ; `cible` : ce qu'elle
 * demande de nommer ; `texte` : deux lignes en mots de hockey, jamais un pourcentage.
 */
export const CARTES = {
  tir: { moments: ['zone', 'avantage', 'clou', 'prolongation', 'mi'], nom: 'Tir sur réception', ico: '🎯', cout: 1, badges: ['sniper'], texte: 'Une chance de qualité pour ton sniper.', fort: 'Sur réception parfaite : une chance plus dangereuse.' },
  passe: { moments: ['zone', 'avantage', 'clou', 'mi'], nom: 'Passe dans l\'enclave', ico: '🅰', cout: 1, badges: ['passeur', 'offensif'], cible: 'coequipier', texte: 'Une chance de qualité au meilleur tireur de son trio.', fort: 'Une passe sur la palette : la chance est plus dangereuse.' },
  coin: { moments: ['ouverture', 'reponse', 'zone', 'finserree-', 'mi'], nom: 'Aller dans le coin', ico: '🪠', cout: 1, badges: ['energie', 'power', 'physique'], texte: 'Il va chercher une mineure dans le coin. Si l\'arbitre siffle, une fois sur quatre c\'est lui qui écope.', fort: 'Il va chercher une mineure dans le coin. Si l\'arbitre siffle, une fois sur huit c\'est lui qui écope.' },
  ombre: { moments: ['desavantage', 'finserree+', 'tenir', 'garder', 'clou'], nom: 'L\'ombre', ico: '🔧', cout: 1, badges: ['checker', 'deuxsens'], texte: 'Il suit leur meilleur marqueur cinq minutes : ils lancent moins.' },
  bloc: { moments: ['desavantage', 'finserree+', 'tenir', 'garder'], nom: 'Le tir bloqué', ico: '🛑', cout: 1, badges: ['defensif', 'physique'], texte: 'Il se jette devant leurs lancers : ils en ont moins. Il s\'use et risque le pied.', fort: 'Il se jette devant leurs lancers : ils en ont moins, sans risquer le pied.' },
  mise: { moments: ['ouverture', 'zone', 'reponse', 'mi'], nom: 'La mise en place', ico: '🧩', cout: 1, badges: null, texte: 'On s\'installe dans leur zone : une chance au meilleur tireur du trio qui saute.' },
  ecran: { moments: ['avantage', 'zone', 'derniere', 'mi'], nom: 'L\'écran', ico: '🦍', cout: 1, badges: ['power', 'physique'], texte: 'Il se plante devant leur gardien : une chance au meilleur tireur de son trio.' },
  echappee: { moments: ['zone', 'reponse', 'finserree-', 'prolongation', 'derniere', 'echappee'], nom: 'L\'échappée', ico: '🏒', cout: 2, badges: ['manieur'], etoile: true, texte: 'Seul devant le gardien. Ratée, ils repartent avec une chance ordinaire.' },
  policier: { moments: ['coup', 'reponse', 'ouverture'], nom: 'Le policier', ico: '👊', cout: 1, badges: ['bagarreur', 'physique', 'power'], texte: 'Il jette les gants contre leur plus dur : les deux au cachot. Gagnée : ton banc reprend des jambes, ils lancent moins trois minutes.' },
  vol: { moments: ['desavantage', 'finserree', 'prolongation', 'tenir', 'garder', 'clou'], nom: 'Le vol', ico: '🧤', cout: 0, badges: null, gardien: true, texte: 'Cinq minutes dans sa bulle : le premier but qu\'ils marquent, ton gardien le sort.' },
  reservoir: { moments: ['mi', 'finserree-', 'derniere'], nom: 'Vider le réservoir', ico: '🔥', cout: 0, badges: null, texte: 'Ton meilleur trio joue deux présences de suite : une chance à chacun de ses deux meilleurs tireurs.' },
  arret: { moments: ['reponse', 'finserree-', 'derniere', 'mi'], nom: 'Le temps d\'arrêt', ico: '⏱', cout: 0, badges: null, texte: `+${REGLE.JAMBES_CRAN} de jambes à tous tes trios et à tes paires, et un échange dans tes trios.` },
  /* Passe 9 · les cartes de jeu sur glace (sorte 'jeu' : une décision) et les cartes à conditions (sorte 'cond'). `niveau` : ◆ à ◆◆◆◆◆. */
  deuxun: { sorte: 'jeu', niveau: 1, moments: ['mi', 'zone', 'reponse', 'clou', 'ouverture'], nom: 'Le deux contre un', ico: '⚔', cout: 0, badges: null, metier: ['passeur'], texte: 'Ton fabricant de jeu arrive à deux contre un : tirer, ou passer à ton meilleur tireur.' },
  sortie: { sorte: 'jeu', niveau: 1, moments: ['mi', 'tenir', 'ouverture', 'clou'], nom: 'La sortie de zone', ico: '🧭', cout: 0, badges: null, metier: ['manieur'], texte: 'Ton défenseur a la rondelle derrière son filet : la longue passe, ou la bande.' },
  entree: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'reponse', 'finserree-'], nom: 'L\'entrée de zone', ico: '🚪', cout: 1, badges: null, texte: 'À la ligne bleue adverse : porter la rondelle, ou la lancer au fond.' },
  uncontreun: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'clou', 'prolongation'], nom: 'Le un contre un', ico: '🥅', cout: 1, badges: null, texte: 'Ton meilleur tireur face à un seul défenseur : y aller seul, ou attendre le renfort.' },
  transversale: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'avantage'], nom: 'La passe transversale', ico: '↔', cout: 0, badges: null, metier: ['passeur'], texte: 'Ton passeur voit deux coéquipiers : à qui passer.' },
  pointe: { sorte: 'jeu', niveau: 1, moments: ['mi', 'zone', 'ouverture', 'avantage'], nom: 'Le tir de la pointe', ico: '📍', cout: 0, badges: null, metier: ['offensif'], texte: 'Ton défenseur à la ligne bleue : tirer, ou feinter et passer dans l\'enclave.' },
  echecavant: { sorte: 'jeu', niveau: 2, moments: ['mi', 'ouverture', 'coup', 'clou', 'finserree-'], nom: 'L\'échec avant', ico: '🐺', cout: 1, badges: null, metier: ['energie'], texte: 'Ton joueur le plus robuste arrive sur leur défenseur : jouer l\'homme, ou jouer la rondelle.' },
  miseenjeu: { sorte: 'jeu', niveau: 1, moments: ['zone', 'ouverture', 'avantage'], nom: 'La mise en jeu gagnée', ico: '⭕', cout: 0, badges: null, texte: 'La rondelle sort du cercle : tirer tout de suite, ou la remettre à la pointe.' },
  couvrir: { sorte: 'jeu', niveau: 2, moments: ['mi', 'tenir', 'garder', 'finserree+', 'clou', 'desavantage'], nom: 'Couvrir qui ?', ico: '🛡', cout: 0, badges: null, metier: ['defensif'], texte: 'Ton meilleur défenseur choisit : leur vedette, ou l\'enclave.' },
  contre: { sorte: 'jeu', niveau: 3, moments: ['mi', 'reponse', 'clou', 'tenir'], nom: 'La contre-attaque', ico: '⚡', cout: 1, badges: null, metier: ['energie'], texte: 'La rondelle est à toi à la ligne rouge : foncer à trois, ou y aller à deux.' },
  derriere: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'finserree-', 'derniere', 'avantage'], nom: 'Derrière le filet', ico: '🔄', cout: 0, badges: null, metier: ['passeur'], texte: 'Ton fabricant de jeu a la rondelle derrière leur filet : sortir devant, ou trouver le défenseur qui descend.' },
  degagement: { sorte: 'jeu', niveau: 1, moments: ['tenir', 'garder', 'finserree+', 'mi', 'desavantage'], nom: 'Le dégagement', ico: '🧹', cout: 0, badges: null, metier: ['defensif'], texte: 'Sous pression dans ta zone : dégager par la vitre, ou relancer.' },
  feinte: { sorte: 'jeu', niveau: 3, moments: ['mi', 'zone', 'prolongation', 'finserree-', 'derniere', 'echappee'], nom: 'Seul devant le gardien', ico: '🎭', cout: 0, badges: ['manieur', 'sniper'], texte: 'Ton meilleur tireur part seul : tirer vite, ou feinter.' },
  dosaumur: { sorte: 'cond', niveau: 3, moments: ['mi', 'finserree-', 'reponse', 'zone'], nom: 'Le dos au mur', ico: '🧱', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Bien plus dangereuse si tu tires de l\'arrière en 3e période.' },
  fraiches: { sorte: 'cond', niveau: 2, moments: ['mi', 'ouverture', 'clou', 'reponse'], nom: 'Les jambes fraîches', ico: '🦵', cout: 0, badges: null, texte: 'Tu lances plus pendant trois minutes. Nettement plus si le trio qui saute a au moins 75 de jambes.' },
  feu: { sorte: 'cond', niveau: 4, moments: ['mi', 'zone', 'clou', 'reponse', 'ouverture'], nom: 'Le feu aux poudres', ico: '🔥', cout: 0, badges: null, texte: 'Une chance pour un joueur du trio qui saute. Très dangereuse s\'il a déjà marqué ce soir.' },
  premiere: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi', 'zone'], nom: 'Le jeu du tableau', ico: '📝', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Bien meilleure si c\'est ta première carte pigée jouée de la période.' },
  partisans: { sorte: 'cond', niveau: 2, moments: ['mi', 'tenir', 'clou', 'finserree+', 'ouverture'], nom: 'Devant ses partisans', ico: '📣', cout: 0, badges: null, texte: 'Ils lancent moins pendant quatre minutes. Nettement moins si tu joues à domicile.' },
  couvercle: { sorte: 'cond', niveau: 3, moments: ['mi', 'finserree+', 'garder', 'tenir', 'clou'], nom: 'Le couvercle', ico: '🫕', cout: 0, badges: null, metier: ['deuxsens', 'checker'], texte: 'Ils lancent moins pendant cinq minutes. Beaucoup moins si tu mènes en 3e période.' },
  revanche: { sorte: 'cond', niveau: 3, moments: ['reponse', 'mi', 'clou', 'ouverture'], nom: 'La revanche', ico: '😤', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Très dangereuse si ce sont eux qui ont marqué le dernier but.' },
  quatrieme: { sorte: 'cond', niveau: 2, moments: ['mi', 'ouverture', 'coup', 'clou'], nom: 'L\'heure du 4e trio', ico: '⛏', cout: 0, badges: ['energie', 'physique', 'bagarreur'], texte: 'Ton 4e trio saute. S\'il est ton trio le plus frais, tu lances plus et ils lancent moins, deux minutes.' },
  parfait: { sorte: 'cond', niveau: 5, moments: ['mi', 'tenir', 'garder', 'finserree+', 'finserree', 'desavantage'], nom: 'Le match parfait', ico: '🧤', cout: 0, badges: null, texte: 'Si ton gardien n\'a rien accordé ce soir : cinq minutes dans sa bulle, le premier but qu\'ils marquent, il le sort.' },
  rouge: { sorte: 'cond', niveau: 4, moments: ['mi', 'finserree', 'finserree-', 'derniere', 'reponse'], nom: 'Tout sur le rouge', ico: '🎰', cout: 0, badges: null, texte: 'Ton meilleur trio se vide pour une chance. Deux chances si c\'est égal ou un but de retard dans les dix dernières minutes.' },
  mince: { sorte: 'cond', niveau: 3, moments: ['mi', 'zone', 'ouverture', 'reponse'], nom: 'Le jeu su par cœur', ico: '📖', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Dangereuse si tu as choisi 14 cartes ou moins pour ton paquet (celles de ton club ne comptent pas).' },
  durs: { sorte: 'cond', niveau: 2, moments: ['mi', 'coup', 'tenir', 'clou', 'ouverture'], nom: 'Le message est passé', ico: '🥊', cout: 0, badges: ['bagarreur', 'physique', 'power', 'energie'], texte: 'Ils lancent moins pendant quatre minutes. Nettement moins si tu as déjà joué Le policier ou Aller dans le coin ce soir.' },
  /* Passe 10 · deux cartes à thème : une suite de cartes (le cahier) et des badges dans un trio (la chimie). */
  cahier: { sorte: 'cond', niveau: 3, moments: ['mi', 'zone', 'ouverture', 'reponse', 'clou'], nom: 'Le cahier de jeux', ico: '📒', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Très dangereuse si tu as déjà joué deux cartes de jeu sur glace ce soir.' },
  chimie: { sorte: 'cond', niveau: 4, moments: ['mi', 'zone', 'ouverture', 'reponse', 'clou', 'avantage'], nom: 'La chimie', ico: '⚗', cout: 0, badges: ['sniper', 'passeur'], texte: 'Une chance pour le trio qui saute. Très dangereuse s\'il a un Sniper et un Passeur.' },
  /* Passe 11 · V35 vague 1 : cinq décisions et cinq conditions. */
  deviation: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'avantage', 'clou'], nom: 'La déviation', ico: '🏹', cout: 0, badges: null, metier: ['power'], texte: 'Le tir arrive de la pointe : dévier la rondelle au passage, ou la laisser filer au tireur derrière.' },
  montee: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'ouverture', 'clou'], nom: 'La montée du défenseur', ico: '📈', cout: 1, badges: null, metier: ['offensif'], texte: 'Ton défenseur quitte sa pointe : une chance dangereuse s\'il passe, mais il laisse de la place derrière.' },
  trafic: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'ouverture', 'avantage'], nom: 'Le tir dans le trafic', ico: '🚧', cout: 0, badges: null, metier: ['power'], texte: 'Ton tireur devant le filet : tirer dans le trafic, ou se dégager pour un tir franc.' },
  relais: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'reponse', 'finserree-', 'avantage'], nom: 'Le relais', ico: '🔗', cout: 0, badges: null, metier: ['passeur'], texte: 'Trois passes rapides en zone adverse : un tir sur la dernière, ou installer le jeu.' },
  surnombre: { sorte: 'jeu', niveau: 3, moments: ['mi', 'zone', 'clou', 'reponse', 'prolongation'], nom: 'Le surnombre', ico: '🌊', cout: 1, badges: null, metier: ['energie'], texte: 'Ton trio arrive à trois contre deux : foncer au filet, ou reculer et garder la rondelle.' },
  avance: { sorte: 'cond', niveau: 3, moments: ['mi', 'finserree+', 'garder', 'tenir', 'clou'], nom: 'En contrôle', ico: '🏔', cout: 0, badges: null, metier: ['deuxsens', 'checker'], texte: 'Ils lancent moins pendant cinq minutes. Beaucoup moins si tu mènes par deux buts ou plus.' },
  riposte: { sorte: 'cond', niveau: 3, moments: ['reponse', 'mi', 'clou', 'zone'], nom: 'La riposte', ico: '💢', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur. Très dangereuse si tu viens d\'encaisser un but à la période.' },
  muraille: { sorte: 'cond', niveau: 4, moments: ['mi', 'tenir', 'garder', 'finserree+', 'finserree', 'desavantage'], nom: 'La muraille', ico: '🏰', cout: 0, badges: null, texte: 'Si ton gardien a fait quinze arrêts ou plus : quatre minutes dans sa bulle. Sinon, ils lancent un peu moins.' },
  egal: { sorte: 'cond', niveau: 2, moments: ['mi', 'ouverture', 'zone', 'reponse', 'clou'], nom: 'Le match à sa portée', ico: '⚖', cout: 0, badges: null, texte: 'Tu lances plus pendant trois minutes. Nettement plus si c\'est égal en 2e ou en 3e période.' },
  vitesse: { sorte: 'cond', niveau: 2, moments: ['mi', 'zone', 'ouverture', 'finserree-'], nom: 'La vitesse', ico: '💨', cout: 1, badges: ['manieur'], texte: 'Une chance pour le manieur du trio qui saute. Très dangereuse s\'il porte le badge Or ou mieux.' },
  /* Passe 12 · V35 vague 2 : huit décisions et sept conditions. */
  passerouge: { sorte: 'jeu', niveau: 2, moments: ['mi', 'reponse', 'ouverture', 'finserree-', 'echappee'], nom: 'La passe de la ligne rouge', ico: '🔴', cout: 0, badges: null, metier: ['manieur'], texte: 'Ton défenseur lance la longue passe : une échappée, ou un dégagement refusé.' },
  remise: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'tenir', 'garder'], nom: 'La remise du gardien', ico: '🫴', cout: 0, badges: null, texte: 'Ton gardien remet la rondelle au lieu de geler : une sortie rapide, ou un revirement devant ton filet.' },
  rebond: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'clou', 'avantage'], nom: 'Le rebond', ico: '🔃', cout: 0, badges: null, metier: ['power'], texte: 'Après l\'arrêt de leur gardien, ton joueur le plus près a une deuxième chance : tirer, ou remettre.' },
  changvol: { sorte: 'jeu', niveau: 2, moments: ['mi', 'ouverture', 'coup', 'clou'], nom: 'Le changement à la volée', ico: '🔀', cout: 1, badges: null, metier: ['energie'], texte: 'Ton trio frais saute en pleine attaque adverse : leur trio enfermé s\'use, ou tu risques la punition.' },
  geler: { sorte: 'jeu', niveau: 1, moments: ['mi', 'tenir', 'garder', 'finserree+', 'desavantage'], nom: 'Geler la rondelle', ico: '🧊', cout: -1, badges: null, texte: 'Sous pression, ton gardien gèle : un répit, ou laisser ton défenseur relancer.' },
  cinqtrois: { sorte: 'jeu', niveau: 3, moments: ['avantage', 'mi', 'zone'], nom: 'Le cinq contre trois', ico: '🔱', cout: 0, badges: null, texte: 'En avantage numérique : ton meilleur trio pour une chance très dangereuse, ou tes deux tireurs et ton passeur pour lancer plus.' },
  tirdesq: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'finserree-'], nom: 'Le gardien en déséquilibre', ico: '⏳', cout: 0, badges: null, metier: ['sniper'], texte: 'Leur gardien vient de faire un gros arrêt : tirer vite, ou attendre qu\'il se replace.' },
  jeubande: { sorte: 'jeu', niveau: 2, moments: ['mi', 'ouverture', 'coup', 'clou'], nom: 'Le jeu de la bande', ico: '🪵', cout: 1, badges: ['physique', 'energie', 'power'], texte: 'Ton plombier gagne la bataille : la rondelle sort, ou il reste pour user leur trio.' },
  plonger: { sorte: 'cond', niveau: 3, moments: ['mi', 'zone', 'finserree-', 'clou'], nom: 'Plonger', ico: '🤿', cout: 0, badges: null, texte: 'Ton joueur tombe à la moindre accroche : une mineure à eux, dite en %. Mais s\'il est vu, c\'est une mineure pour toi.' },
  misetrichee: { sorte: 'cond', niveau: 2, moments: ['zone', 'ouverture', 'mi'], nom: 'La mise en jeu trichée', ico: '🎲', cout: 0, badges: null, texte: 'Ton centre part avant la rondelle : la mise gagnée. Mais s\'il est vu, c\'est son ailier moins bon qui y va.' },
  lob: { sorte: 'jeu', niveau: 1, moments: ['mi', 'tenir', 'garder', 'finserree+', 'desavantage'], nom: 'Le lob de la ligne rouge', ico: '🏐', cout: -1, badges: null, texte: 'Un tir haut de loin : un mauvais bond, rarement, et un changement de trio sûr.' },
  passdos: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'ouverture', 'avantage'], nom: 'La passe dans le dos', ico: '🫣', cout: 0, badges: ['manieur', 'passeur'], texte: 'Ton manieur passe sans regarder : leur défense est prise, ou la rondelle se perd.' },
  replique: { sorte: 'cond', niveau: 3, moments: ['reponse', 'mi', 'zone', 'clou'], nom: 'La réplique en trente secondes', ico: '💥', cout: 1, badges: null, texte: 'Jouée dans la présence qui suit leur but : ta chance est beaucoup plus dangereuse.' },
  sortcachot: { sorte: 'cond', niveau: 2, moments: ['mi', 'reponse', 'ouverture', 'finserree-', 'echappee'], nom: 'Le joueur qui sort du cachot', ico: '🗝', cout: 0, badges: null, texte: 'Une chance pour ton meilleur tireur, en échappée et très dangereuse si l\'adversaire a déjà pris une punition ce match.' },
  butdesav: { sorte: 'cond', niveau: 3, moments: ['desavantage', 'mi', 'finserree-'], nom: 'Le but en désavantage', ico: '⬇', cout: 1, badges: ['checker', 'deuxsens'], texte: 'Une échappée, à court d\'un homme comme à forces égales. Très dangereuse si ton joueur a le badge Checker ou Deux-sens.' },
  /* Passe 13 · V35 vague 3 : onze décisions et quatre conditions. */
  retardement: { sorte: 'jeu', niveau: 2, moments: ['avantage', 'mi', 'clou'], nom: 'La punition à retardement', ico: '✋', cout: 0, badges: null, texte: 'L\'arbitre lève le bras : retirer ton gardien pour un sixième attaquant, ou garder le filet.' },
  deuxvag: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'ouverture', 'clou'], nom: 'La deuxième vague', ico: '🌀', cout: 1, badges: null, metier: ['offensif'], texte: 'Ton défenseur suit l\'attaque : une chance de plus, mais il quitte sa ligne bleue et ils lancent un peu plus.' },
  tirpatins: { sorte: 'jeu', niveau: 1, moments: ['mi', 'zone', 'reponse', 'ouverture', 'avantage'], nom: 'Le tir dans les patins', ico: '🦶', cout: 0, badges: null, metier: ['sniper'], texte: 'Ton tireur vise bas : un rebond devant le filet, ou un tir normal au filet.' },
  entrejamb: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'clou', 'finserree-', 'echappee'], nom: 'Entre les jambières', ico: '🔽', cout: 0, badges: null, metier: ['sniper'], texte: 'Ton tireur vise entre les jambières du gardien : dangereux de près, risqué de loin.' },
  spinorama: { sorte: 'jeu', niveau: 3, moments: ['mi', 'zone', 'prolongation', 'finserree-', 'echappee'], nom: 'La spinorama', ico: '🌪', cout: 1, badges: ['manieur'], texte: 'Ton manieur tourne sur lui-même : leur gardien est pris de côté, ou il perd la rondelle.' },
  rabattue: { sorte: 'jeu', niveau: 1, moments: ['mi', 'tenir', 'garder', 'ouverture'], nom: 'La rondelle rabattue', ico: '🖐', cout: 0, badges: null, metier: ['defensif'], texte: 'Ton défenseur rabat la rondelle de la main dans ta zone : une sortie rapide, ou dégager.' },
  coincer: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'coup', 'tenir'], nom: 'Coincer à la bande', ico: '📌', cout: -1, badges: ['physique', 'energie'], texte: 'Ton plombier coince la rondelle : un sifflet pour changer de trio, ou garder le jeu.' },
  aveugle: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse', 'finserree-', 'avantage'], nom: 'La passe aveugle', ico: '🙈', cout: 0, badges: ['passeur', 'manieur'], texte: 'Ton passeur lance sans regarder vers l\'enclave : grosse chance, ou revirement.' },
  passbande: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'tenir', 'garder'], nom: 'La passe de bande', ico: '➡', cout: 0, badges: null, metier: ['manieur'], texte: 'La sortie de zone par la bande : sûre et lente, ou porter la rondelle.' },
  proteger: { sorte: 'jeu', niveau: 1, moments: ['mi', 'ouverture', 'coup', 'clou'], nom: 'Protéger la rondelle', ico: '🦾', cout: 0, badges: ['power', 'physique'], texte: 'Ton power forward garde la rondelle le long de la bande : user leur trio, ou passer.' },
  feintetir: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'ouverture', 'avantage'], nom: 'La feinte du tir frappé', ico: '🎻', cout: 0, badges: null, metier: ['offensif'], texte: 'Ton défenseur arme et ne tire pas : leur défenseur se couche, la passe ou le vrai tir.' },
  michigan: { sorte: 'cond', niveau: 5, moments: ['mi', 'zone', 'prolongation', 'echappee'], nom: 'Le Michigan', ico: '🪝', cout: 0, badges: ['manieur'], texte: 'Derrière leur filet, ton manieur soulève la rondelle sur sa palette. Il faut un Platine.' },
  coupatin: { sorte: 'cond', niveau: 3, moments: ['mi', 'zone', 'reponse', 'clou'], nom: 'Le coup de patin', ico: '⛸', cout: 0, badges: null, texte: 'La rondelle rentre sur un patin. La reprise peut annuler le but.' },
  bonecart: { sorte: 'cond', niveau: 2, moments: ['mi', 'ouverture', 'finserree+', 'garder', 'desavantage'], nom: 'Le bon écart', ico: '📐', cout: 0, badges: null, metier: ['defensif'], texte: 'Ta paire garde l\'écart juste sur leur entrée de zone : leur chance tombe.' },
  contrebloc: { sorte: 'cond', niveau: 3, moments: ['mi', 'reponse', 'tenir', 'finserree+'], nom: 'La contre-attaque du bloc', ico: '🪃', cout: 0, badges: ['defensif', 'physique'], texte: 'Ton défenseur bloque et repart : une échappée si c\'est un Défensif ou un Physique.' },
  /* Passe 15 · V35 vague 5 : quatre cartes à époque, un adjoint. */
  lucarne: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'finserree-', 'clou', 'echappee', 'avantage'], nom: 'Dans la lucarne', ico: '⬆', cout: 0, badges: null, metier: ['sniper'], texte: 'Ton sniper vise le haut : très dangereux si le coin est ouvert, risqué si leur gardien est debout.' },
  degvitre: { sorte: 'jeu', niveau: 2, moments: ['mi', 'tenir', 'garder', 'finserree+', 'desavantage'], nom: 'Le dégagement par la vitre', ico: '🪟', cout: 0, badges: null, texte: 'Sous pression, la rondelle par-dessus la vitre : un repos avant 2005 ; après, un retard de jeu, et ils lancent plus.' },
  deuxlignes: { sorte: 'jeu', niveau: 2, moments: ['mi', 'ouverture', 'reponse', 'finserree-'], nom: 'La passe de deux lignes', ico: '⏩', cout: 0, badges: null, metier: ['manieur'], texte: 'Avant 2005, un hors-jeu sifflé et une pause ; après, une échappée.' },
  troistrois: { sorte: 'cond', niveau: 3, moments: ['mi', 'prolongation'], nom: 'Le trois contre trois', ico: '🌟', cout: 2, badges: null, texte: 'En prolongation après 2015 : ton meilleur trio garde la rondelle jusqu\'à la chance parfaite.' },
  /* Passe 16 · V35 vague 7 : huit coups qui brisent les règles (famille 12). */
  fausseblessure: { sorte: 'jeu', niveau: 3, moments: ['mi', 'clou', 'finserree+'], nom: 'La fausse blessure', ico: '🤕', cout: 0, badges: null, texte: 'Ton gardien fait semblant d\'être blessé : un arrêt de jeu volé, ou deux minutes pour simulation.' },
  filetdecroche: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'reponse'], nom: 'Le filet décroché', ico: '🥅', cout: 0, badges: null, metier: ['physique'], texte: 'Ton défenseur accroche le filet en douce : un sifflet volé, ou une mineure pour retard.' },
  sixpouces: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'avantage', 'clou'], nom: 'Les six pouces', ico: '💢', cout: 0, badges: ['physique', 'energie'], texte: 'Ton dur donne un coup de bâton vicieux après le sifflet : ils lancent moins deux minutes. Vu, une mineure à toi.' },
  instigateur: { sorte: 'jeu', niveau: 3, moments: ['mi', 'clou', 'coup'], nom: 'L\'instigateur', ico: '😤', cout: 1, badges: ['bagarreur'], texte: 'Ton policier provoque leur meilleur joueur : ils reculent et lancent moins, trois minutes.' },
  gardiensorti: { sorte: 'jeu', niveau: 4, moments: ['mi', 'clou', 'finserree-'], nom: 'Le gardien sorti', ico: '🚨', cout: 0, badges: null, texte: 'Tu retires ton gardien en plein match : un attaquant de plus, une chance pour ton meilleur tireur.' },
  coupblesse: { sorte: 'jeu', niveau: 5, moments: ['mi', 'coup'], nom: 'Le coup sur le blessé', ico: '💀', cout: 0, badges: ['bagarreur'], texte: 'Ton dur cible leur joueur amoché : ils lancent beaucoup moins trois minutes. Vu, une mineure à toi.' },
  butasirene: { sorte: 'cond', niveau: 3, moments: ['clou', 'finserree-'], nom: 'Le but à la sirène', ico: '🔔', cout: 0, badges: null, metier: ['sniper'], texte: 'Ton sniper lance à la dernière seconde de la période. Il faut tirer de l\'arrière.' },
  tirpenalite: { sorte: 'cond', niveau: 2, moments: ['mi', 'zone', 'echappee'], nom: 'Le tir de pénalité', ico: '🎯', cout: 0, badges: null, texte: 'Ton porteur est accroché en échappée : un tir de pénalité s\'il domine leur défense, sinon un tir ordinaire.' },
  /* Passe 17 · V35 vague 8 : douze coups de plus (famille 12 suite). */
  mesurepalette: { sorte: 'cond', niveau: 3, moments: ['finserree-', 'finserree', 'clou'], nom: 'La mesure de leur palette', ico: '📏', cout: 0, badges: null, texte: 'Tu demandes la mesure de leur palette : illégale, l\'avantage à toi. Légale, une mineure à toi.' },
  coupquiblesse: { sorte: 'jeu', niveau: 5, moments: ['mi', 'coup', 'clou'], nom: 'Le coup qui blesse', ico: '🩻', cout: 0, badges: ['bagarreur'], texte: 'Ton policier vise leur meilleur joueur : ils lancent beaucoup moins cinq minutes. Vu, une mineure à toi.' },
  messagerech: { sorte: 'jeu', niveau: 2, moments: ['ouverture', 'mi'], nom: 'Le message du réchauffement', ico: '🫵', cout: 0, badges: ['bagarreur', 'physique'], texte: 'Ton policier plaque fort dès l\'échauffement : ils lancent moins trois minutes.' },
  sixquatre: { sorte: 'cond', niveau: 3, moments: ['avantage', 'finserree-', 'clou'], nom: 'Le six contre quatre', ico: '🫸', cout: 2, badges: null, texte: 'En avantage en fin de match, tu retires le gardien : six attaquants contre quatre.' },
  tropjoueurs: { sorte: 'jeu', niveau: 4, moments: ['desavantage', 'finserree-'], nom: 'Le trop de joueurs volontaire', ico: '🚫', cout: 0, badges: null, texte: 'À court d\'un homme, un joueur de trop saute exprès : leur jeu hésite, ils lancent beaucoup moins deux minutes. Vu, une mineure à toi.' },
  defpenalite: { sorte: 'jeu', niveau: 4, moments: ['mi', 'prolongation', 'echappee'], nom: 'Le défenseur au tir de pénalité', ico: '🤺', cout: 0, badges: null, texte: 'Ton défenseur prend le tir de pénalité à la place de ton attaquant : personne ne l\'attend, mais c\'est risqué.' },
  changdegag: { sorte: 'jeu', niveau: 2, moments: ['mi', 'ouverture', 'clou'], nom: 'Le changement après le dégagement', ico: '🧹', cout: 0, badges: null, texte: 'Ton trio change malgré le dégagement refusé : des jambes fraîches, ou une mineure.' },
  tirprovoque: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'echappee'], nom: 'Le tir de pénalité provoqué', ico: '🎪', cout: 0, badges: ['manieur'], texte: 'Ton manieur se laisse tomber en échappée : un tir de pénalité, ou une mineure pour avoir plongé.' },
  gardtemps: { sorte: 'jeu', niveau: 1, moments: ['mi', 'tenir', 'garder', 'finserree+', 'desavantage'], nom: 'Le gardien qui prend son temps', ico: '⏳', cout: -1, badges: null, texte: 'Ton gardien traîne avant la mise en jeu : ton trio reprend son souffle, ou une mineure pour retard.' },
  coudetete: { sorte: 'jeu', niveau: 3, moments: ['mi', 'coup', 'clou'], nom: 'Le coude à la tête', ico: '🫨', cout: 0, badges: ['bagarreur', 'physique'], texte: 'Ton dur donne un coude vicieux : ils lancent beaucoup moins cinq minutes. Vu, une mineure à toi.' },
  coupmains: { sorte: 'jeu', niveau: 2, moments: ['mi', 'zone', 'clou', 'coup'], nom: 'Le coup sur les mains', ico: '🫲', cout: 0, badges: ['physique'], texte: 'Un coup de bâton sur les mains de leur sniper : il rate ses tirs, ou une mineure pour toi.' },
  harponnage: { sorte: 'jeu', niveau: 2, moments: ['mi', 'coup', 'clou', 'ouverture'], nom: 'Le harponnage', ico: '🪛', cout: 0, badges: null, metier: ['physique'], texte: 'Ton défenseur accroche leur trio : ils lancent moins deux minutes. Vu, une mineure à toi.' },
  /* V35 vague 9 : familles 13 à 16. */
  gardienmarque: { sorte: 'jeu', niveau: 3, moments: ['mi', 'finserree+', 'garder'], nom: 'Le gardien qui marque', ico: '🥅', cout: 0, badges: null, gardien: true, texte: 'Ton gardien fait une longue remise vers ton meilleur tireur : une chance, s\'il le trouve.' },
  gardienbagar: { sorte: 'jeu', niveau: 3, moments: ['mi', 'coup', 'clou'], nom: 'Le gardien bagarreur', ico: '🥊', cout: 0, badges: ['bagarreur'], texte: 'Ton gardien jette les gants : s\'il a le dessus, ton banc se lève ; sinon, il se dégonfle.' },
  relayeur: { sorte: 'cond', niveau: 2, moments: ['mi', 'garder', 'tenir', 'finserree'], nom: 'Le relayeur', ico: '🔄', cout: 0, badges: null, gardien: true, texte: 'Dès la 2e période, ton gardien retrouve son deuxième souffle : cinq minutes dans sa bulle.' },
  grandgardien: { sorte: 'cond', niveau: 2, moments: ['mi', 'zone', 'tenir', 'desavantage'], nom: 'Le grand gardien', ico: '🧱', cout: 0, badges: null, gardien: true, texte: 'Ton gardien ferme les angles : leurs tirs de loin perdent.' },
  batoneleve: { sorte: 'cond', niveau: 2, moments: ['mi', 'coup', 'clou', 'desavantage'], nom: 'Le bâton élevé non vu', ico: '🏒', cout: 0, badges: null, texte: 'Après une punition contre toi, Kerry Fraser se fait discret : tu lances plus deux minutes.' },
  arbitrerattrape: { sorte: 'cond', niveau: 2, moments: ['mi', 'coup', 'clou'], nom: 'L\'arbitre qui se rattrape', ico: '⚖', cout: 0, badges: null, texte: 'Après une punition contre toi, l\'arbitre se rattrape : tu lances nettement plus cinq minutes.' },
  paroleauc: { sorte: 'jeu', niveau: 2, moments: ['mi', 'desavantage', 'coup'], nom: 'La parole au capitaine', ico: '©', cout: 0, badges: null, texte: 'Ton capitaine parle à l\'arbitre : tu lances plus deux minutes, ou il prend une mineure pour avoir trop parlé.' },
  rapportarbitre: { sorte: 'cond', niveau: 3, moments: ['mi', 'coup', 'clou'], nom: 'Le rapport de l\'arbitre', ico: '📋', cout: 0, badges: ['bagarreur'], texte: 'Après ton policier ou ton coin, l\'arbitre a l\'œil sur eux : ils lancent moins et tu lances plus, trois minutes.' },
  mineuredouble: { sorte: 'cond', niveau: 2, moments: ['mi', 'avantage', 'coup'], nom: 'La mineure double', ico: '🩸', cout: 0, badges: null, texte: 'Après une punition chez eux, leur bâton élevé a fait saigner : tu lances nettement plus quatre minutes.' },
  arbitrerecrue: { sorte: 'cond', niveau: 1, moments: ['mi', 'zone', 'coup', 'ouverture'], nom: 'L\'arbitre recrue', ico: '🔰', cout: 0, badges: null, texte: 'L\'arbitre recrue laisse jouer n\'importe comment : plus de tirs des deux côtés, trois minutes.' },
  hymne: { sorte: 'cond', niveau: 1, moments: ['ouverture'], nom: 'L\'hymne chanté par la foule', ico: '🎤', cout: 0, badges: null, texte: 'La foule chante l\'hymne : ton premier trio commence en feu.' },
  oleole: { sorte: 'cond', niveau: 2, moments: ['mi', 'clou', 'finserree+'], nom: 'Le « Olé, olé »', ico: '🎶', cout: 0, badges: null, texte: 'Tu mènes de trois : la foule chante, leurs joueurs doutent.' },
  chapeaux: { sorte: 'cond', niveau: 3, moments: ['mi', 'zone', 'clou'], nom: 'Les chapeaux sur la glace', ico: '🎩', cout: 0, badges: ['sniper'], texte: 'Un tour du chapeau chez toi : la glace se nettoie, ton trio repart et tu lances plus.' },
  foulesifflegardien: { sorte: 'cond', niveau: 2, moments: ['mi', 'garder', 'finserree'], nom: 'La foule qui siffle son gardien', ico: '😤', cout: 0, badges: null, gardien: true, texte: 'En visite, après trois buts de toi, leur foule hue son gardien : tu lances plus cinq minutes.' },
  silence: { sorte: 'cond', niveau: 2, moments: ['mi', 'finserree', 'clou'], nom: 'Le silence', ico: '🤫', cout: 0, badges: null, texte: 'Un but de toi en fin de match chez eux : leur foule se tait, tu lances nettement plus trois minutes.' },
  unedulendemain: { sorte: 'cond', niveau: 2, moments: ['mi', 'clou', 'finserree+'], nom: 'La une du lendemain', ico: '📰', cout: 0, badges: null, texte: 'Quatre buts ce soir : la une du lendemain s\'écrit, tu lances plus trois minutes.' },
  citationfache: { sorte: 'jeu', niveau: 2, moments: ['mi', 'coup', 'clou'], nom: 'La citation qui fâche', ico: '💢', cout: 0, badges: null, texte: 'Ton capitaine dit un mot de trop : s\'il a le dessus, ils lancent moins ; sinon, le match s\'ouvre des deux côtés.' },
  coachpique: { sorte: 'jeu', niveau: 2, moments: ['mi', 'coup', 'ouverture'], nom: 'Le coach qui pique', ico: '🗣', cout: 0, badges: null, texte: 'Ton coach provoque l\'adversaire en conférence de presse : ils lancent moins, ou, piqués, ils ouvrent le jeu et tu lances plus.' },
  entrevueentracte: { sorte: 'cond', niveau: 2, moments: ['mi', 'ouverture', 'zone'], nom: 'L\'entrevue d\'entracte', ico: '🎙', cout: 0, badges: null, texte: 'Un joueur parle à la caméra à l\'entracte : son trio se réveille, tu lances plus trois minutes.' },
  /* V35 · la mesure : la tricherie, une chance d'être vue dite sur la carte et tirée pour vrai. */
  palette93: { sorte: 'jeu', niveau: 4, moments: ['ouverture', 'mi'], nom: 'La palette de 93', ico: '📐', cout: 0, badges: ['sniper'], texte: 'Une palette trop courbée : les tirs de ton meilleur tireur lèvent mieux tout le match. S\'ils demandent la mesure, une mineure à toi et le gain tombe.' },
  jambieres: { sorte: 'jeu', niveau: 3, moments: ['ouverture'], nom: 'Les jambières trop larges', ico: '🦵', cout: 0, badges: null, gardien: true, texte: 'Ton gardien ferme mieux l\'angle tout le match. Si la ligue mesure, une mineure à toi et le gain tombe.' },
  bousculer: { sorte: 'jeu', niveau: 2, moments: ['zone', 'mi', 'coup'], nom: 'Bousculer le gardien', ico: '💥', cout: 0, badges: null, metier: ['power'], texte: 'Ton dur rentre dans leur gardien : il est déconcentré le reste de la période. Vu, une mineure à toi.' },
  chronomaison: { sorte: 'cond', niveau: 3, moments: ['finserree+', 'garder'], nom: 'Le chronométreur maison', ico: '⏱', cout: 0, badges: null, texte: 'À domicile, quand tu mènes, l\'horloge traîne. Vu, une mineure à toi.' },
  vestiairevisiteurs: { sorte: 'cond', niveau: 2, moments: ['ouverture'], nom: 'Le vestiaire des visiteurs', ico: '🌡', cout: 0, badges: null, texte: 'À domicile, le vestiaire d\'en face était trop chaud : leurs jambes sont lourdes en première. Si la ligue l\'apprend, le gain tombe.' },
  arbitremaison: { sorte: 'cond', niveau: 3, moments: ['mi', 'coup'], nom: 'L\'arbitre maison', ico: '🏠', cout: 0, badges: null, texte: 'À domicile, l\'accrochage douteux va au visiteur. Vu, la mineure est à toi.' },
  /* V35 · la carte qui grandit : un compte gardé d'un match à l'autre (`grandit`, la règle de js/collection.js), ou lu dans le match. */
  gloria: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi', 'reponse'], nom: 'Gloria', ico: '🎵', cout: 0, badges: null, grandit: 'victoires', texte: 'Chaque victoire de suite fait grandir la lancée de tout ton club. Une défaite la brise.' },
  batonchanceux: { sorte: 'cond', niveau: 3, moments: ['zone', 'mi', 'clou'], nom: 'Le bâton chanceux', ico: '🍀', cout: 0, badges: ['sniper'], grandit: 'buts', texte: `Chaque but de ton club grandit le bâton. Après chaque match, ${Math.round(100 * REGLE.BATON_CASSE)} % de casser : la carte part.` },
  baspaslaves: { sorte: 'cond', niveau: 2, moments: ['mi', 'tenir', 'reponse'], nom: 'Les bas pas lavés', ico: '🧦', cout: 0, badges: null, gardien: true, grandit: 'victoires', texte: 'Pendant une séquence de victoires, ton gardien ne lave pas ses bas : il ferme mieux. Une défaite les lave.' },
  serieblanchissages: { sorte: 'cond', niveau: 4, moments: ['tenir', 'garder', 'finserree+'], nom: 'La série de blanchissages', ico: '🥶', cout: 0, badges: null, gardien: true, grandit: 'blanchissages', texte: 'Chaque blanchissage de suite le fait grandir ; un but contre remet le compte à zéro.' },
  trentecinq: { sorte: 'cond', niveau: 4, moments: ['ouverture', 'mi'], nom: 'Trente-cinq sans défaite', ico: '📈', cout: 0, badges: null, grandit: 'sansDefaite', texte: 'Chaque match sans défaite en temps réglementaire grandit ta lancée de club ; la première défaite la brise.' },
  dixprolong: { sorte: 'cond', niveau: 3, moments: ['prolongation'], nom: 'Les dix prolongations', ico: '🕙', cout: 0, badges: null, grandit: 'prolongations', texte: 'En prolongation, ton club lance plus, et chaque prolongation gagnée pendant qu\'elle est à ton paquet la fait grandir.' },
  longueroute: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi'], nom: 'La longue route', ico: '🚌', cout: 0, badges: null, grandit: 'route', texte: 'Chaque match de suite en visite soude tes lignes. Un match à domicile remet le compte à zéro.' },
  longueserie: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi'], nom: 'La longue série à domicile', ico: '🏟', cout: 0, badges: null, grandit: 'domicile', texte: 'Chaque match de suite chez toi met la foule plus en feu. Un match sur la route remet le compte à zéro.' },
  pression: { sorte: 'cond', niveau: 2, moments: ['zone', 'mi', 'finserree-'], nom: 'La pression constante', ico: '🌀', cout: 0, badges: null, texte: 'Chaque tir sans but ce match la fait grandir : jouée, une chance aussi dangereuse que les tirs comptés.' },
  djarena: { sorte: 'cond', niveau: 2, moments: ['clou'], nom: 'Le DJ de l\'aréna', ico: '🎧', cout: 0, badges: null, texte: 'Après un but à domicile, ton club lance plus ; chaque but de la soirée allonge la chanson.' },
  /* V35 · le capitaine. */
  lettre: { sorte: 'cond', niveau: 2, moments: ['tenir', 'mi', 'garder', 'desavantage'], nom: 'La lettre', ico: '🧵', cout: 0, badges: null, texte: 'Ton capitaine sur la glace : son unité garde la tête froide, ils lancent moins.' },
  achandail: { sorte: 'cond', niveau: 2, moments: ['zone', 'mi', 'ouverture', 'avantage'], nom: 'Le A sur le chandail', ico: '🪡', cout: 0, badges: null, texte: 'L\'adjoint au capitaine sur la glace : son unité n\'hésite pas, tu lances plus.' },
  discours: { sorte: 'cond', niveau: 3, moments: ['reponse', 'finserree-', 'mi'], nom: 'Le discours du capitaine', ico: '🗯', cout: 0, badges: null, texte: 'Tu tires de l\'arrière et ton capitaine est en uniforme : il parle au banc, le doute tombe, tout ton club lance plus.' },
  chefvestiaire: { sorte: 'cond', niveau: 3, moments: ['reponse', 'tenir'], nom: 'Le chef du vestiaire', ico: '🫡', cout: 0, badges: null, metier: ['deuxsens', 'checker'], texte: 'Ils viennent de marquer : ton capitaine calme le banc, ils lancent moins.' },
  duelcapitaines: { sorte: 'jeu', niveau: 3, moments: ['ouverture', 'mi', 'zone'], nom: 'Le duel des capitaines', ico: '🆚', cout: 0, badges: null, texte: 'Ton capitaine contre le leur : s\'il le déjoue, une chance pour lui.' },
  /* V35 · les données d'un joueur qu'on ne lisait pas : son pays, son côté de bâton, sa carrière. */
  europeens: { sorte: 'cond', niveau: 2, moments: ['zone', 'mi', 'ouverture'], nom: 'Les Européens', ico: '🌍', cout: 0, badges: null, texte: 'Compte tes joueurs nés hors d\'Amérique du Nord sur la glace : ils se passent la rondelle, une chance qui grandit avec leur nombre.' },
  cinqmoscou: { sorte: 'cond', niveau: 5, moments: ['zone', 'mi', 'ouverture', 'reponse'], nom: 'Le cinq de Moscou', ico: '🪆', cout: 0, badges: null, texte: 'Seule, presque rien. Cinq joueurs nés en URSS ou en Russie sur la glace ensemble : ils gardent la rondelle une minute et marquent comme une seule unité.' },
  gauchers: { sorte: 'cond', niveau: 2, moments: ['zone', 'avantage', 'mi'], nom: 'Les gauchers', ico: '🤚', cout: 0, badges: null, texte: 'Compte tes tireurs gauchers à l\'aile droite sur la glace : le tir sur réception, du côté de leur bâton.' },
  vieuxrouteurs: { sorte: 'cond', niveau: 3, moments: ['finserree+', 'tenir', 'garder', 'mi'], nom: 'Les vieux routiers', ico: '🛣', cout: 0, badges: null, texte: 'Compte tes joueurs de mille matchs en carrière sur la glace : en troisième période, ils ferment le jeu.' },
  /* V35 · la géographie. */
  airrocheuses: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi', 'finserree+'], nom: 'L\'air des Rocheuses', ico: '⛰', cout: 0, badges: null, texte: 'À domicile en altitude, les visiteurs cherchent leur souffle : leurs jambes partent plus vite.' },
  invasion: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi', 'reponse'], nom: 'L\'invasion des visiteurs', ico: '📯', cout: 0, badges: null, texte: 'Chez un voisin, tes partisans ont fait la route : la foule est à toi, ils lancent moins.' },
  bataille: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi', 'coup'], nom: 'La bataille de la province', ico: '🤼', cout: 0, badges: null, texte: 'Contre un club de ta province ou de ton État, la foule est en feu des deux côtés : plus de tirs pour tout le monde, un peu plus pour toi.' },
  decalage: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi'], nom: 'Le décalage', ico: '🕐', cout: 0, badges: null, texte: 'Ils arrivent de deux fuseaux ou plus : chez toi, ils commencent sans souffle.' },
  chauffeur: { sorte: 'cond', niveau: 2, moments: ['ouverture', 'mi', 'tenir'], nom: 'Le chauffeur d\'autobus', ico: '🚐', cout: 0, badges: null, texte: 'Un match chez un voisin n\'est pas un voyage : tes jambes n\'ont rien perdu sur la route.' },
  /* V35 · la majeure et l'expulsion. */
  echecderriere: { sorte: 'jeu', niveau: 4, moments: ['mi', 'coup', 'reponse'], nom: 'La mise en échec par-derrière', ico: '🔙', cout: 0, badges: null, metier: ['physique'], texte: 'Ton plus dur frappe leur meilleur défenseur dans le dos : il sort du match. Vu, une majeure et ton joueur est expulsé.' },
  coupgenou: { sorte: 'jeu', niveau: 3, moments: ['mi', 'coup', 'tenir'], nom: 'Le coup de genou', ico: '🦴', cout: 0, badges: null, metier: ['physique'], texte: 'Genou contre genou : leur défenseur traîne la jambe tout le match. Vu, une majeure, cinq minutes.' },
  jeurobuste: { sorte: 'jeu', niveau: 2, moments: ['ouverture'], nom: 'Le jeu robuste dès la première présence', ico: '🦬', cout: 1, badges: null, metier: ['energie'], texte: 'À l\'ouverture d\'une période, ton premier trio frappe tout ce qui bouge : ils prennent une punition. S\'il a un bagarreur, une majeure peut te tomber dessus.' },
  /* V35 · la carte maudite : injouable, elle prend une place à la pige ; elle entre par un pacte et part par l'aumônier. */
  mauvaisbond: { sorte: 'maudite', niveau: 1, moments: [], nom: 'Le mauvais bond', ico: '🕳', cout: 0, badges: null, texte: 'Maudite. Elle ne se joue pas : elle prend une place quand tu piges. Seul l\'aumônier la sort de ton paquet.' },
  crampe: { sorte: 'maudite', niveau: 1, moments: [], nom: 'La crampe', ico: '🦿', cout: 0, badges: null, texte: 'Maudite. Elle ne se joue pas et prend une place ; joue deux cartes de suite et elle quitte le match.' },
  pacte: { sorte: 'jeu', niveau: 4, moments: ['mi', 'zone', 'finserree-', 'derniere'], nom: 'Le pacte', ico: '📜', cout: 0, badges: null, texte: 'Une très grosse chance tout de suite ; signé, le pacte se brise et une carte maudite entre dans ton paquet, pour de bon.' },
  aumonier: { sorte: 'jeu', niveau: 3, moments: ['ouverture', 'mi', 'tenir'], nom: 'L\'aumônier', ico: '⛪', cout: 0, badges: null, texte: 'Il bénit ton paquet : une carte maudite en sort, pour ce match et pour de bon.' },
  /* V35 · la carte qui en change une autre. */
  improvise: { sorte: 'jeu', niveau: 3, moments: ['mi', 'ouverture', 'zone', 'reponse'], nom: 'Le jeu improvisé', ico: '🎷', cout: 0, badges: null, texte: 'Il copie la dernière carte de jeu jouée ce match, par toi ou par eux.' },
  frelon: { sorte: 'jeu', niveau: 4, moments: ['ouverture', 'mi', 'finserree-'], nom: 'Le Frelon déchaîné', ico: '🌋', cout: 0, badges: null, texte: 'Pour le reste du match, tes cartes de jeu défensives ouvrent le jeu au lieu de le fermer : tu lances plus là où ils lançaient moins.' },
  polissage: { sorte: 'jeu', niveau: 3, moments: ['ouverture', 'mi', 'tenir'], nom: 'Le polissage', ico: '🧽', cout: 0, badges: null, texte: 'La prochaine carte que tu joues revient sur ton paquet au lieu de la défausse : tu la repiges à l\'arrêt suivant.' },
  butenvol: { sorte: 'cond', niveau: 4, moments: ['mi', 'prolongation'], nom: 'Le but en vol', ico: '🛩', cout: 0, badges: null, metier: ['offensif'], texte: 'En prolongation, ton meilleur défenseur Offensif devient attaquant : sa chance est très dangereuse.' },
  /* V35 · l'époque : l'effet lit la saison du joueur nommé, ou celle de ton entraîneur (la ligue qu'il a connue). */
  batonbois: { sorte: 'jeu', niveau: 2, moments: ['ouverture', 'mi', 'zone'], nom: 'Le bâton de bois', ico: '🌲', cout: 0, badges: null, texte: 'Un joueur d\'avant 2000 au bâton de bois : ses passes gagnent, ses tirs sur réception perdent.' },
  courbedavant: { sorte: 'cond', niveau: 3, moments: ['zone', 'mi', 'finserree-'], nom: 'La courbe d\'avant', ico: '🌙', cout: 0, badges: null, texte: 'Un attaquant des années 1970 garde la courbe permise de son temps : son tir lève mieux.' },
  demonblond: { sorte: 'cond', niveau: 4, moments: ['ouverture', 'mi', 'reponse', 'echappee'], nom: 'Le Démon blond', ico: '🌪', cout: 0, badges: null, texte: 'Un attaquant des années 1970, sans casque, les cheveux au vent : il file seul.' },
  memedecennie: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi'], nom: 'La même décennie', ico: '📅', cout: 0, badges: null, texte: 'Les joueurs sur la glace de la décennie la plus nombreuse se comprennent : tu lances plus, selon leur nombre.' },
  joueurtemps: { sorte: 'jeu', niveau: 2, moments: ['zone', 'mi', 'ouverture'], nom: 'Le joueur de son temps', ico: '🎞', cout: 0, badges: null, texte: 'Ton meilleur tireur cherche ceux de sa décennie : plus ils sont nombreux sur la glace, plus la chance est belle.' },
  papillon: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'tenir', 'garder', 'desavantage'], nom: 'Le papillon', ico: '🦋', cout: 0, badges: null, gardien: true, texte: 'Un gardien d\'après 1985 ferme le bas du filet : ils lancent moins.' },
  tolerancezero: { sorte: 'jeu', niveau: 3, moments: ['mi', 'tenir', 'reponse'], nom: 'La tolérance zéro', ico: '🚦', cout: 0, badges: null, texte: 'Après 2005, l\'accrochage est sifflé : ton fabricant de jeu patine, ton plus dur se fait voir. Avant, il accroche en paix.' },
  lumiererouge: { sorte: 'jeu', niveau: 4, moments: ['clou', 'finserree-', 'zone'], nom: 'La lumière rouge', ico: '💡', cout: 0, badges: null, texte: 'Avant la reprise vidéo (1991), le juge de but de ton aréna allume sur un poteau. Vu, une mineure à toi et pas de chance.' },
  vieuxdelavieille: { sorte: 'cond', niveau: 3, moments: ['mi', 'tenir'], nom: 'Le vieux de la vieille', ico: '👴', cout: 0, badges: null, texte: 'Un entraîneur d\'avant 1990 renvoie son meilleur trio : il repart, tu lances un peu plus.' },
  coachchiffres: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi'], nom: 'Le coach des chiffres', ico: '🧮', cout: 0, badges: null, grandit: 'tirs', texte: 'Un entraîneur d\'après 2010 compte les tirs : chaque match où tu lances plus qu\'eux lui laisse une marque, et ses marques font lancer ton club.' },
  deuxarbitres: { sorte: 'cond', niveau: 2, moments: ['mi', 'coup', 'reponse'], nom: 'Les deux arbitres', ico: '🦓', cout: 0, badges: null, texte: 'Après 1998-99, deux arbitres : plus de punitions vues, des deux côtés.' },
  jeuouvert: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'mi', 'finserree-'], nom: 'Le jeu ouvert', ico: '🎆', cout: 0, badges: null, texte: 'Des buts des deux côtés ; avec un entraîneur d\'avant 1990, ton attaque compte plus que leur défense.' },
  /* L'ÉQUIPE VARIÉE (V35, docs/refonte-v35-equipe.md ; JP, 14 déc. 2026 : *le but est pas de build une équipe de Mario Lemieux, mais une
     équipe variée et complète* ; *plus de cartes pour booster les joueurs moins talentueux*). Les ouvriers : leur condition est qui
     saute (le 3e ou le 4e trio, un joueur sans badge Or), jamais son Tir. */
  plombier: { sorte: 'cond', niveau: 1, moments: ['mi', 'zone', 'ouverture'], nom: 'Le plombier', ico: '🪠', cout: 1, badges: null, texte: 'Ton 3e ou ton 4e trio gagne sa bataille dans le coin : tu lances plus deux minutes.' },
  butgarage: { sorte: 'cond', niveau: 2, moments: ['zone', 'reponse', 'clou'], nom: 'Le but de garage', ico: '🧹', cout: 1, badges: null, texte: 'Un joueur sans badge Or du 3e ou du 4e trio pousse un rebond du bout du bâton : une chance dangereuse.' },
  herosobscur: { sorte: 'cond', niveau: 3, moments: ['finserree', 'finserree-', 'prolongation', 'derniere'], nom: 'Le héros obscur', ico: '🎭', cout: 0, badges: null, texte: 'Le patineur le moins coté sur la glace, s\'il n\'a pas de badge Or : personne ne le surveille, une chance très dangereuse.' },
  presenceenergie: { sorte: 'cond', niveau: 1, moments: ['reponse', 'coup'], nom: 'La présence qui brasse', ico: '⚡', cout: 1, badges: null, texte: 'Un Plombier, ou ton 4e trio, saute après leur but et brasse : leur élan tombe, ils lancent moins deux minutes.' },
  sacrifice: { sorte: 'cond', niveau: 2, moments: ['desavantage', 'tenir', 'garder'], nom: 'Le sacrifice', ico: '🛑', cout: 2, badges: null, texte: 'Un joueur sans badge Or se couche devant le tir : ils lancent nettement moins deux minutes. Il y laisse des jambes.' },
  troisiemepaire: { sorte: 'cond', niveau: 2, moments: ['tenir', 'garder', 'mi'], nom: 'La troisième paire tient', ico: '🧱', cout: 0, badges: null, texte: 'Ta 3e paire prend la présence de ta 1re, qui reprend des jambes. Ils lancent un peu plus pendant ce temps.' },
  porteurdeau: { sorte: 'cond', niveau: 2, moments: ['zone', 'mi'], nom: 'Le porteur d\'eau', ico: '🫴', cout: 1, badges: null, texte: 'Un joueur sans badge Or va chercher la rondelle pour le badge Or de son trio : une chance dangereuse pour la vedette.' },
  trioplombiers: { sorte: 'cond', niveau: 3, moments: ['ouverture', 'coup', 'mi'], nom: 'Le trio de plombiers', ico: '⛏', cout: 2, badges: null, texte: 'Trois badges de soutien, ni Sniper ni Passeur : ils enferment leur trio, qui perd des jambes, et tu lances plus deux minutes.' },
  quatretrios: { sorte: 'cond', niveau: 3, moments: ['mi', 'ouverture'], nom: 'Rouler quatre trios', ico: '🔄', cout: 0, badges: null, texte: 'Tes quatre trios à 60 de jambes ou plus : tu lances plus quatre minutes, nettement plus en 3e période.' },
  chacunmetier: { sorte: 'cond', niveau: 4, moments: ['mi', 'ouverture'], nom: 'Chacun son métier', ico: '🧩', cout: 0, badges: null, texte: 'Compte les badges différents, Argent ou mieux, de tes patineurs en uniforme : six, un petit gain ; huit, tu lances plus et ils lancent moins ; dix, plus encore.' },
  mangerbande: { sorte: 'cond', niveau: 2, moments: ['coup', 'ouverture', 'reponse'], nom: 'Manger la bande', ico: '🪵', cout: 2, badges: null, texte: 'Un Plombier ou un Checker du 3e ou du 4e trio finit sa mise en échec tête première : leur trio perd des jambes, ton banc se lève. Il y laisse les siennes.' },
  mainspremier: { sorte: 'cond', niveau: 3, moments: ['avantage', 'zone', 'prolongation'], nom: 'Des mains de premier trio', ico: '🫣', cout: 0, badges: null, texte: 'Un attaquant de ton 4e trio a des mains que personne n\'attend : une chance très dangereuse pour lui.' },
  /* Les métiers oubliés : Offensif, Passeur, Two-way, Checker, Défensif, le centre. */
  quartarriere: { sorte: 'cond', niveau: 2, moments: ['avantage'], nom: 'Le quart-arrière', ico: '📍', cout: 0, badges: null, texte: 'Un défenseur Offensif dirige l\'avantage de la ligne bleue : tu lances nettement plus deux minutes.' },
  tictactoe: { sorte: 'cond', niveau: 3, moments: ['zone', 'avantage'], nom: 'Le tic-tac-toe', ico: '🔗', cout: 0, badges: null, texte: 'Un Passeur mène trois passes : filet ouvert pour le moins bon tireur de son trio, si elles traversent.' },
  hommeconfiance: { sorte: 'cond', niveau: 2, moments: ['finserree+', 'tenir', 'garder'], nom: 'L\'homme de confiance', ico: '🔧', cout: 1, badges: null, texte: 'Mise en jeu dans ta zone, c\'est ton Two-way que le coach envoie : ils lancent beaucoup moins deux minutes.' },
  triocouverture: { sorte: 'cond', niveau: 2, moments: ['mi', 'tenir', 'ouverture'], nom: 'Le trio de couverture', ico: '🧭', cout: 1, badges: null, texte: 'Ton Checker colle leur 1er trio : leurs vedettes y laissent des jambes, et ils lancent moins trois minutes.' },
  centremises: { sorte: 'cond', niveau: 1, moments: ['zone', 'avantage', 'desavantage', 'tenir'], nom: 'Le centre de mises en jeu', ico: '⭕', cout: 0, badges: null, texte: 'Ton centre contre le leur, Jeu contre Jeu : dans leur zone, une chance de la pointe ; dans la tienne, ils lancent moins.' },
  defmaison: { sorte: 'cond', niveau: 2, moments: ['tenir', 'garder', 'desavantage'], nom: 'Le défenseur à la maison', ico: '🏰', cout: 1, badges: null, texte: 'Ton défenseur Défensif ne quitte pas son filet : ils lancent beaucoup moins trois minutes.' },
};
/* La famille d'une carte : sa couleur à l'écran (l'attaque, la défense, le jeu robuste, le jeu d'équipe). */
export const FAMILLE = { deuxun: 'att', sortie: 'jeu', entree: 'att', uncontreun: 'att', transversale: 'att', pointe: 'att', echecavant: 'rob', miseenjeu: 'jeu', couvrir: 'def', contre: 'att', derriere: 'att', degagement: 'def', feinte: 'att', dosaumur: 'att', fraiches: 'jeu', feu: 'att', premiere: 'jeu', partisans: 'def', couvercle: 'def', revanche: 'att', quatrieme: 'rob', parfait: 'def', rouge: 'att', mince: 'jeu', durs: 'rob', cahier: 'jeu', chimie: 'att', deviation: 'att', montee: 'att', trafic: 'att', relais: 'jeu', surnombre: 'att', avance: 'def', riposte: 'att', muraille: 'def', egal: 'jeu', vitesse: 'att', passerouge: 'att', remise: 'jeu', rebond: 'att', changvol: 'jeu', geler: 'def', cinqtrois: 'att', tirdesq: 'att', jeubande: 'rob', plonger: 'rob', misetrichee: 'jeu', lob: 'def', passdos: 'att', replique: 'att', sortcachot: 'att', butdesav: 'def', retardement: 'att', deuxvag: 'att', tirpatins: 'att', entrejamb: 'att', spinorama: 'att', rabattue: 'def', coincer: 'rob', aveugle: 'att', passbande: 'def', proteger: 'rob', feintetir: 'att', michigan: 'att', coupatin: 'att', bonecart: 'def', contrebloc: 'def', lucarne: 'att', degvitre: 'def', deuxlignes: 'att', troistrois: 'att', tir: 'att', passe: 'att', echappee: 'att', reservoir: 'att', arret: 'jeu', ombre: 'def', bloc: 'def', vol: 'def', coin: 'rob', policier: 'rob', ecran: 'rob', mise: 'jeu', fausseblessure: 'rob', filetdecroche: 'rob', sixpouces: 'rob', instigateur: 'rob', gardiensorti: 'rob', coupblesse: 'rob', butasirene: 'att', tirpenalite: 'att', mesurepalette: 'rob', coupquiblesse: 'rob', messagerech: 'rob', sixquatre: 'rob', tropjoueurs: 'rob', defpenalite: 'rob', changdegag: 'rob', tirprovoque: 'rob', gardtemps: 'rob', coudetete: 'rob', coupmains: 'rob', harponnage: 'rob', gardienmarque: 'att', gardienbagar: 'rob', relayeur: 'def', grandgardien: 'def', batoneleve: 'rob', arbitrerattrape: 'jeu', paroleauc: 'jeu', rapportarbitre: 'rob', mineuredouble: 'att', arbitrerecrue: 'jeu', hymne: 'jeu', oleole: 'jeu', chapeaux: 'att', foulesifflegardien: 'def', silence: 'def', unedulendemain: 'jeu', citationfache: 'rob', coachpique: 'rob', entrevueentracte: 'jeu', palette93: 'att', jambieres: 'def', bousculer: 'rob', chronomaison: 'def', vestiairevisiteurs: 'def', arbitremaison: 'rob', gloria: 'jeu', batonchanceux: 'att', baspaslaves: 'def', serieblanchissages: 'def', trentecinq: 'jeu', dixprolong: 'att', longueroute: 'jeu', longueserie: 'jeu', pression: 'att', djarena: 'jeu', batonbois: 'jeu', courbedavant: 'att', demonblond: 'att', memedecennie: 'jeu', joueurtemps: 'att', papillon: 'def', tolerancezero: 'jeu', lumiererouge: 'att', vieuxdelavieille: 'jeu', coachchiffres: 'att', deuxarbitres: 'rob', jeuouvert: 'att', improvise: 'jeu', frelon: 'att', polissage: 'jeu', butenvol: 'att', mauvaisbond: 'maudite', crampe: 'maudite', pacte: 'att', aumonier: 'jeu', echecderriere: 'rob', coupgenou: 'rob', jeurobuste: 'rob', airrocheuses: 'def', invasion: 'def', bataille: 'att', decalage: 'def', chauffeur: 'jeu', europeens: 'jeu', cinqmoscou: 'att', gauchers: 'att', vieuxrouteurs: 'def', lettre: 'def', achandail: 'att', discours: 'jeu', chefvestiaire: 'def', duelcapitaines: 'att', plombier: 'rob', butgarage: 'att', herosobscur: 'att', presenceenergie: 'rob', sacrifice: 'def', troisiemepaire: 'def', porteurdeau: 'att', trioplombiers: 'rob', quatretrios: 'jeu', chacunmetier: 'jeu', mangerbande: 'rob', mainspremier: 'att', quartarriere: 'att', tictactoe: 'att', hommeconfiance: 'def', triocouverture: 'def', centremises: 'jeu', defmaison: 'def' };
export const ADJOINTS = {
  video: { nom: 'Le vidéo', ico: '📺', texte: 'Conteste leur dernier but : annulé deux fois sur trois, sinon une mineure à toi. Tant qu\'il lui reste une charge, tu lis en clair le trio qu\'ils envoient.' },
  physio: { nom: 'Le préparateur', ico: '💪', texte: `+${2 * REGLE.JAMBES_CRAN} de jambes à ton unité envoyée la plus vidée ; ses joueurs s'usent un peu pour la suite de la saison.` },
  gardiens: { nom: 'L\'entraîneur des gardiens', ico: '🧱', texte: 'Ton gardien ferme l\'angle sur leur prochaine chance de carte : elle ne part pas.', genres: ['tenir', 'garder', 'desavantage', 'finserree'] },
  avantage: { nom: 'L\'entraîneur de l\'avantage', ico: '📐', texte: 'En avantage : tu lances nettement plus jusqu\'à la fin de la punition.', genres: ['avantage'] },
  desavantage: { nom: 'L\'entraîneur du désavantage', ico: '🧯', texte: 'À court d\'un homme : ils lancent nettement moins jusqu\'à la fin de la punition.', genres: ['desavantage'] },
  mises: { nom: 'L\'entraîneur des mises en jeu', ico: '⭕', texte: 'À une mise en jeu en zone : gagnée dans la leur, tu lances plus ; dans la tienne, ils lancent moins. Une minute et demie.', genres: ['zone', 'tenir'] },
  eclaireur: { nom: 'L\'éclaireur', ico: '🔭', texte: 'Il a vu leur cahier de jeux : pendant cinq minutes, leurs chances de carte sont surveillées et moins dangereuses. Tant qu\'il lui reste une charge, tu lis leur gardien en clair.', genres: ['mi', 'ouverture'] },
  arret: { nom: 'Le temps d\'arrêt', ico: '⏱', texte: `Une fois : +${REGLE.JAMBES_CRAN} de jambes partout, et tu peux faire un échange dans tes trios.` },
  contesteur: { nom: 'Le contesteur', ico: '🚩', texte: 'Conteste un hors-jeu sur leur but : annulé une fois sur deux, sinon une mineure à toi.' },
  motivateur: { nom: 'Le motivateur', ico: '📣', texte: 'À l\'entracte, si tu tires de l\'arrière : ton club lance plus les cinq premières minutes.', genres: ['ouverture'] },
  replacement: { nom: 'Le replacement', ico: '🔄', texte: 'Après un but contre : ta paire de défense en jeu reprend ses jambes.', genres: ['reponse'] },
  defenseurs: { nom: 'L\'entraîneur des défenseurs', ico: '🔷', texte: 'En début de période : ta paire de défense la plus vidée reprend ses jambes.' },
  habiletes: { nom: 'L\'entraîneur des habiletés', ico: '✨', texte: 'Ta prochaine carte de badge jouée part forte (★), même si son porteur est Argent.' },
  tableau: { nom: 'L\'adjoint au tableau', ico: '📝', texte: 'Ta prochaine carte de jeu se joue deux fois ; la deuxième, ils le connaissent.' },
  medecin: { nom: 'Le médecin du banc', ico: '🩺', texte: 'Un joueur blessé dans le match revient pour la période suivante : un risque qu\'elle s\'aggrave.' },
  avants: { nom: 'L\'entraîneur des avants', ico: '🔶', texte: 'En début de période : ton trio le plus vidé reprend ses jambes.' },
  misesechec: { nom: 'L\'entraîneur des mises en échec', ico: '💫', texte: 'Pendant cinq minutes, tes mises en échec font perdre du souffle au trio adverse.' },
  chrono: { nom: 'Le chronométreur', ico: '⏰', texte: 'Ton trio enfermé dans sa zone change quand même, une fois.' },
  boxeur: { nom: 'Le boxeur', ico: '🥋', texte: 'Ton policier gagne plus souvent la prochaine bagarre.' },
  tirs: { nom: 'L\'entraîneur des tirs', ico: '🔁', texte: 'Une chance de carte ratée se rejoue, une fois.' },
  preparateur: { nom: 'Le préparateur mental', ico: '🧠', texte: 'Après un but contre, ta main garde sa meilleure carte au lieu de la jeter.' },
  soigneur: { nom: 'Le soigneur', ico: '💧', texte: 'Des jambes à ton joueur le plus vidé ; une charge par période au plus.' },
  /* V35 vague 7 : dix adjoints (famille 3 suite). */
  changements: { nom: 'Le gars des changements', ico: '🚪', texte: 'Ton prochain changement ne cause pas de punition pour trop de joueurs, une fois.' },
  degagements: { nom: 'Le spécialiste des dégagements', ico: '❄', texte: 'Ton prochain dégagement ne peut pas être refusé, une fois.' },
  sortieadj: { nom: 'L\'adjoint de la sortie', ico: '🔓', texte: 'Ta prochaine sortie de zone coûte zéro et reste en main après l\'avoir jouée.' },
  lecteur: { nom: 'Le lecteur d\'arbitres', ico: '👓', texte: 'Un soir d\'arbitres sévères, ta discipline tient : pas de punitions en plus.' },
  defoff: { nom: 'L\'entraîneur des défenseurs offensifs', ico: '🏹', texte: 'Tes défenseurs offensifs : leurs tirs de la pointe passent plus souvent pendant cinq minutes.' },
  portier: { nom: 'Le portier du cachot', ico: '🔑', texte: 'Ton joueur sort du cachot quelques secondes plus tôt ; vu, une mineure de plus.', genres: ['desavantage'] },
  rechauffadj: { nom: 'L\'adjoint du réchauffement', ico: '🔥', texte: 'Avant le match, un trio choisi commence avec plus de souffle.', genres: ['ouverture'] },
  oreille: { nom: 'L\'oreille du banc d\'en face', ico: '👂', texte: 'Tu vois leur prochaine carte ; pris, une amende en jetons et il est suspendu.' },
  ancien: { nom: 'L\'ancien de la maison', ico: '🏠', texte: 'Il double l\'effet de la revanche quand eux ont marqué le dernier but.', genres: ['reponse'] },
  vieuxchum: { nom: 'Le vieux chum', ico: '🤝', texte: '« Laisser le coach faire » à ta place, sans payer la décision, une fois.' },
};
/*
 * L'USAGE D'UNE CARTE (docs/refonte-v35-paquet.md, tranche 2 ; JP, 12 déc. 2026 : *certaines utilisables toujours, d'autres
 * avec max utilisations*). Trois usages au match, et tout se pige (JP, 14 déc. 2026 : *les cartes doivent être pigées
 * directement des cartes non défaussées*) :
 *   paquet    pigée, gardée en main, jouée, défaussée, rebrassée : le pain, et les cartes de badge (`DU_BADGE`) ;
 *   unefois   jouée, elle sort du match (les cartes fortes, la tricherie, la violence, les bulles, le temps d'arrêt) ;
 *   maudite   ne se joue pas.
 * Les adjoints sont à charges (`ceinture`). La liste `UNE_FOIS` est celle de la revue du 12 déc. ; une carte dont l'effet
 * se pose avant le match ou dans la run (`POSEES`) suit son niveau : ◆◆◆ et plus, une fois.
 */
const UNE_FOIS = new Set('herosobscur trioplombiers chacunmetier mainspremier echappee vol reservoir arret contre feinte dosaumur feu couvercle revanche parfait rouge mince cahier chimie surnombre avance riposte muraille cinqtrois plonger misetrichee replique butdesav spinorama michigan coupatin contrebloc fausseblessure filetdecroche sixpouces instigateur gardiensorti coupblesse butasirene tirpenalite mesurepalette coupquiblesse sixquatre tropjoueurs defpenalite changdegag tirprovoque gardtemps coudetete coupmains harponnage gardienmarque gardienbagar relayeur batoneleve arbitrerattrape paroleauc rapportarbitre chapeaux bousculer chronomaison arbitremaison discours chefvestiaire cinqmoscou vieuxrouteurs echecderriere coupgenou jeurobuste improvise frelon polissage butenvol courbedavant demonblond lumiererouge pacte aumonier'.split(' '));
const POSEES = new Set('degvitre deuxlignes troistrois gloria batonchanceux baspaslaves serieblanchissages trentecinq dixprolong longueroute longueserie tolerancezero vieuxdelavieille coachchiffres deuxarbitres jeuouvert messagerech grandgardien arbitrerecrue hymne citationfache coachpique palette93 jambieres vestiairevisiteurs airrocheuses invasion bataille decalage chauffeur papillon'.split(' '));
/* Les huit cartes qu'un badge porte : elles sortent des pochettes comme les autres (js/collection.js), et se jouent si un de tes joueurs a le badge. */
export const DU_BADGE = new Set(['tir', 'passe', 'coin', 'ombre', 'bloc', 'ecran', 'policier', 'echappee']);
/* LE PRIX D'UNE CARTE au budget de l'arrêt (JP, 14 déc. 2026 : *faut un prix*) : 1 point jusqu'à ◆◆◆, 2 au-delà. */
export const prixDe = cle => ((CARTES[cle].niveau || 1) >= 4 ? 2 : 1);
export const usageDe = cle => { const d = CARTES[cle]; return d.sorte === 'maudite' ? 'maudite' : UNE_FOIS.has(cle) || (POSEES.has(cle) && (d.niveau || 1) >= 3) ? 'unefois' : 'paquet'; };
const CARTE_DU_BADGE = { sniper: 'tir', passeur: 'passe', offensif: 'passe', energie: 'coin', power: 'ecran', physique: 'coin', checker: 'ombre', deuxsens: 'ombre', defensif: 'bloc', manieur: 'echappee', bagarreur: 'policier' };

/* ---------- les petits outils ---------- */
export const nomCourt = p => { const m = String((p && (p.n || p.name)) || '?').trim().split(/\s+/); return m.length > 1 ? m.slice(1).join(' ') : m[0]; };
const jambes = p => Math.round(energieDe(p));
/* Les jambes d'une unité : la moyenne de celles de ses joueurs, sur 100 ; une unité vide ne manque de rien. `jb` : toutes celles d'un groupe. */
/*
 * LA PHASE D'UNE CARTE, ET CELLE DE L'ARRÊT (JP, 14 déc. 2026 : *c'est un gamble, mais si t'es dans ta zone, échappée est
 * forte, pas si t'es en attaque* ; *context doit influencer* ; sur la carte de décision : « Forte en phase, faible à
 * contre-pied »). Trois phases, dites du côté de celui qui joue : `toi` (dans ta zone), `neutre`, `eux` (dans leur zone).
 * Une carte a la sienne : la relance et la contre-attaque partent de ta zone (`PHASE_A_PART`), le jeu d'entrée de la zone
 * neutre ; sinon, une carte qui se joue à la mise en jeu en zone adverse ou en avantage est de leur zone, une carte qui se
 * joue à tenir ou en désavantage est de la tienne ; les autres n'en ont pas. Jouée dans sa phase, sa chance de partir et la
 * durée de son effet valent `PHASE_FORTE` ; une carte de ta zone jouée dans la leur (ou l'inverse), `PHASE_CONTRE`.
 */
const PHASE_A_PART = { toi: ['echappee', 'sortie', 'contre', 'remise', 'degagement', 'lob', 'passerouge', 'deuxlignes', 'feinte', 'geler'], neutre: ['entree', 'relais', 'echecavant', 'deuxun', 'uncontreun', 'surnombre', 'vitesse', 'changvol', 'jeubande'] };
export const PHASES = { toi: 'dans ta zone', neutre: 'en zone neutre', eux: 'dans leur zone' };
function phaseDeCarte(cle) {
  const d = CARTES[cle]; if (!d || d.sorte === 'maudite') return null;
  for (const [ph, cles] of Object.entries(PHASE_A_PART)) if (cles.includes(cle)) return ph;
  const m = d.moments || [];
  return m.includes('zone') || m.includes('avantage') ? 'eux' : m.some(g => ['tenir', 'garder', 'desavantage'].includes(g)) ? 'toi' : null;
}
const forceDePhase = (cle, phase) => { const p = phaseDeCarte(cle); return !p || !phase ? 1 : p === phase ? REGLE.PHASE_FORTE : p !== 'neutre' && phase !== 'neutre' ? REGLE.PHASE_CONTRE : 1; };
/* Où l'arrêt se joue, pour le club `c` : le genre de l'arrêt le dit quand il nomme une zone ; sinon le jeu lu à la seconde d'avant. */
function phaseDeLArret(M, x, c) {
  const tous = [x.genres[c], ...(x.fondus[c] || [])];
  if (tous.some(g => g === 'zone' || g === 'avantage' || g === 'echappee')) return 'eux';
  if (tous.some(g => g === 'tenir' || g === 'desavantage')) return 'toi';
  if (tous.some(g => g === 'ouverture' || g === 'clou' || g === 'reponse')) return 'neutre';
  const L = lectureDuJeu(M, M.horloge - 0.001);
  return !L || L.phase === 'neutre' ? 'neutre' : (L.cote === c) === (L.phase === 'sortie') ? 'toi' : 'eux';
}
/*
 * LE JEU, LU À UNE SECONDE DU MATCH (JP, 14 déc. 2026 : *animer le tableau dans le haut pour rendre visible ce qui arrive
 * dans le match, avec possession, zones* ; *mettre les faces, qui a la puck*). Le moteur joue des lancers, pas une rondelle :
 * entre deux lancers, qui la porte et où n'est pas calculé. Cette lecture le déduit de ce qui est joué, sans un seul dé du
 * match (elle ne change aucun résultat ; la même seconde rend la même lecture).
 * UNE CHAÎNE, PAS UN TIRAGE PAR TRANCHE (JP, 15 déc. 2026 : *les animations n'ont pas toutes du sens*) : la rondelle part de la mise
 * en jeu de la présence et, d'une tranche de neuf secondes à la suivante, elle fait UNE chose : elle avance d'un tiers vers le
 * filet que son club attaque, elle change de club sur place (un revirement), ou elle reste. Elle ne saute jamais d'un bout à
 * l'autre, et elle est toujours devant le bon filet, au bon club, quand un lancer part (le lancer qui vient ferme les chemins
 * qui n'y arriveraient pas à temps). L'élan, l'avantage numérique et un trio pris dans sa zone penchent les revirements.
 * Rend { cote, phase, porteur, elan (de -1, tout à B, à 1, tout à A), A, B (ceux qui sont sur la glace, gardien compris), cle },
 * ou null quand personne n'est sur la glace (avant le match, à l'entracte).
 */
const LECTURE = { TIR: 5 / 60, TRANCHE: 9 / 60, AVANCE: 0.5, REVIRE: 0.2, REPRISE: 0.4 };
const FINS = new WeakMap();   // où une présence finie a laissé la rondelle : la suivante la reprend là
const tr = x => Math.floor(x / LECTURE.TRANCHE + EPS), sensDe = c => (c === 'A' ? 1 : -1);
/* L'état de la chaîne à la tranche `k` de la présence de rang `i` : { z, c }, `z` le tiers vu de A (-1 sa zone, 0 la neutre, 1 la zone de B), `c` le club qui a la rondelle. */
function chaine(M, i, k, elan) {
  const P = M.presences[i], TR = LECTURE.TRANCHE, k0 = tr(P.t0), tirs = M.journal.lancers.filter(l => l.presence === P.n).sort((x, y) => x.instant - y.instant);
  const cible = l => ({ z: sensDe(l.cote), c: l.cote }), pas = (x, y) => (x.c !== y.c ? 1 : 0) + Math.abs(y.z - x.z);
  const quand = l => tr(Math.max(P.t0, l.instant - LECTURE.TIR)), prochain = j => tirs.find(l => l.instant >= j * TR - EPS);   // devant le filet dès que le tir s'annonce
  const pris = ['A', 'B'].find(c => P[c].pris), an = ['A', 'B'].find(c => P[c].sit === 'AN'), avant = i > 0 ? M.presences[i - 1] : null;
  // D'où part la présence : d'une mise en jeu au centre après un but ou à l'entracte, devant le filet d'un club pris ou à court d'un homme, sinon de là où la présence d'avant a laissé la rondelle (un changement au vol).
  const centre = !avant || avant.t1 == null || P.t0 % 20 < EPS || M.journal.lancers.some(l => l.presence === avant.n && l.but);
  let E = pris ? { z: -sensDe(pris), c: autre(pris) } : an ? { z: sensDe(an), c: an } : centre ? { z: 0, c: hache(`${M.graine}:${P.n}`, 'mise') < 0.5 ? 'A' : 'B' } : null;
  if (!E) { const n = M.journal.lancers.length, m = FINS.get(avant); E = m && m.n === n ? m.E : chaine(M, i - 1, tr(avant.t1), 0); FINS.set(avant, { n, E }); }
  const T0 = tirs[0]; if (T0 && centre && pas(E, cible(T0)) > quand(T0) - k0) { const C = cible(T0), n = quand(T0) - k0; E = { c: C.c, z: C.z - sensDe(C.c) * Math.min(2, n) }; }   // une mise en jeu en zone adverse
  for (let j = k0 + 1; j <= k; j++) {
    const T = prochain(j), C = T ? cible(T) : null, n = T ? Math.max(0, quand(T) - j) : Infinity, bout = E.z === sensDe(E.c);
    const coups = [bout ? null : { z: E.z + sensDe(E.c), c: E.c }, { z: E.z, c: autre(E.c) }, E], ok = x => x && (!C || pas(x, C) <= n);
    // Qui perd la rondelle plus souvent : celui que l'élan ne porte pas, celui qui joue à court d'un homme ; un trio pris dans sa zone ne la reprend presque pas.
    const kr = (1 - 0.5 * elan * sensDe(E.c)) * (an ? (an === E.c ? 0.3 : 2.5) : 1) * (pris ? (pris === E.c ? 2.5 : 0.2) : 1), poids = [LECTURE.AVANCE, (bout ? LECTURE.REPRISE : LECTURE.REVIRE) * kr, bout ? 0.5 : 0.25];
    const jouables = coups.map((x, q) => (ok(x) ? poids[q] : 0)), somme = jouables.reduce((x, y) => x + y, 0);
    if (!somme) { E = E.c !== C.c ? { z: E.z, c: C.c } : E.z !== C.z ? { z: E.z + Math.sign(C.z - E.z), c: E.c } : E; continue; }   // deux lancers trop rapprochés pour un chemin : au plus court
    let h = hache(`${M.graine}:${P.n}:${j}`, 'coup') * somme, q = 0; while (q < 2 && h >= jouables[q]) h -= jouables[q++];
    E = coups[q];
  }
  return E;
}
/*
 * LE MOMENTUM (JP, 15 déc. 2026 : *avoir momentum avec cartes qui l'influencent, en plus d'événements* ; sur carte : *les deux*, il fait lancer plus et,
 * plein, il paie un point de budget). UNE jauge pour les deux clubs, de −100 (tout à B) à 100 (tout à A), bâtie sur un concept connu : la décroissance
 * exponentielle. Chaque fait du match est une impulsion (un but, une punition tuée, une bagarre gagnée, un coup, la rondelle gelée, une carte de foule ou
 * de vestiaire), et l'élan perd la moitié de ce qu'il vaut à chaque `DEMI_VIE` minutes de jeu : rien ne dure qu'on n'entretient pas. Le club qui l'a
 * lance jusqu'à `TIRS` de plus (en proportion de sa part) ; à 100, il a un point de budget de plus à son prochain arrêt, puis la jauge retombe à zéro.
 * Le temps d'arrêt coupe l'élan adverse (`COUPE`). Aucun dé : la jauge se relit du journal de ses impulsions (`M.elans`), à n'importe quelle seconde.
 */
export const ELAN = { DEMI_VIE: 10, TIRS: 0.15, BUT: 50, TENU: 15, BAGARRE: 15, COUP: 6, GEL: 6, CARTE: 15, COUPE: 0.5 };
const ELAN_CARTES = new Set(['partisans', 'hymne', 'oleole', 'chapeaux', 'silence', 'djarena', 'gloria', 'discours']);
const signe = c => (c === 'A' ? 1 : -1);
/* L'élan à la seconde `t`, du point de vue de A : la dernière impulsion d'avant, usée par sa demi-vie. */
export function elanDe(M, t = M.horloge) {
  const L = M.elans; let i = L.length - 1; while (i >= 0 && L[i].t > t + EPS) i--;
  return i < 0 ? 0 : L[i].v * Math.pow(0.5, (t - L[i].t) / ELAN.DEMI_VIE);
}
const partDElan = (M, c, t) => Math.max(0, signe(c) * elanDe(M, t)) / 100;
function pousser(M, c, n, t = M.horloge) {
  const v = Math.max(-100, Math.min(100, elanDe(M, t) + signe(c) * n)), S = M[c];
  M.elans.push({ t, v });
  if (signe(c) * v >= 100 && !S.elanPlein) { S.elanPlein = true; M.cours.dire(t, c, `${S.tag} a tout l'élan du match : un point de budget de plus à son prochain arrêt`, { mineur: true, moteur: true, elan: true }); }
}
export function lectureDuJeu(M, t) {
  let i = M.presences.length - 1; while (i >= 0 && M.presences[i].t0 > t + EPS) i--;
  const P = M.presences[i];
  if (!P || (P.t1 != null && t > P.t1 + EPS) || t % 20 < EPS) return null;
  let suivant = null;
  for (const l of M.journal.lancers) if (l.instant > t && l.presence === P.n && (!suivant || l.instant < suivant.instant)) suivant = l;
  const elan = elanDe(M, t) / 100, k = tr(t), E = chaine(M, i, k, elan);
  const auTir = suivant && suivant.instant - t <= LECTURE.TIR, cote = auTir ? suivant.cote : E.c, q = auTir ? 1 : E.z * sensDe(cote);
  const phase = auTir ? 'tir' : q < 0 ? 'sortie' : q > 0 ? 'zone' : 'neutre', cle = `${M.graine}:${P.n}:${k}`;
  const sur = c => [...(P[c].F || []), ...(P[c].D || [])], parmi = (js, mot) => (js.length ? js[Math.floor(hache(cle, mot) * js.length)] : null);
  let porteur = auTir && sur(cote).includes(suivant.tireur) ? suivant.tireur : null;
  if (!porteur) porteur = parmi(phase === 'sortie' && (P[cote].D || []).length ? P[cote].D : phase === 'sortie' || !(P[cote].F || []).length ? sur(cote) : P[cote].F, 'porteur');
  const vue = c => ({ F: P[c].F || [], D: P[c].D || [], G: P[c].G || null });
  return { cote, phase, porteur, elan, A: vue('A'), B: vue('B'), cle, presence: P.n };
}
export const jambesDUnite = (S, g, u) => { const js = S.U[g][u] || []; return js.length ? Math.round(js.reduce((a, p) => a + energieDe(p), 0) / js.length) : 100; };
/* L'ENDURANCE (JP, 14 déc. 2026 : *c'est cool si certains joueurs sont plus endurants*) : celui qui jouait de grosses minutes dans sa vraie saison
   (`p.toi`, par match) use ses jambes moins vite sur la glace ; un joueur de quatrième trio, plus vite. Sans temps de glace connu, ni l'un ni l'autre. */
export const enduranceDe = p => (p && p.toi > 0 ? Math.max(REGLE.ENDURANCE_MIN, Math.min(REGLE.ENDURANCE_MAX, 1 - REGLE.ENDURANCE_PAR_MIN * (p.toi - REGLE.ENDURANCE_REF[p.p === 'D' ? 'D' : 'F']))) : 1);
const jb = (S, g) => S.U[g].map((_, u) => jambesDUnite(S, g, u));
const perdreJambes = (p, n) => { p.energie = Math.max(0, energieDe(p) - n); };
const horloge = t => { const x = t >= 60 ? (t - 60) % 20 : t % 20, m = Math.floor(x), s = Math.floor((x - m) * 60); return `${m}:${String(s).padStart(2, '0')}`; };
const autre = c => (c === 'A' ? 'B' : 'A');
const melanger = (liste, de) => { for (let i = liste.length - 1; i > 0; i--) { const k = Math.floor(de() * (i + 1)); [liste[i], liste[k]] = [liste[k], liste[i]]; } return liste; };
const somme = l => l.reduce((a, x) => a + x, 0);

function unitesDe(L) {
  const U = { F: [[], [], [], []], D: [[], [], []] };
  for (const s of SLOTS) { const p = L[s.i]; if ((s.group === 'F' || s.group === 'D') && !s.scratch && p) U[s.group][s.unit].push(p); }
  return U;
}
const porte = (S, p, def) => !!def.badges && (badgesDe(p).some(b => def.badges.includes(b.cle)) || (!!def.etoile && S.etoiles.has(p)));
const palierPorte = (p, def) => Math.max(0, ...badgesDe(p).filter(b => def.badges.includes(b.cle)).map(b => b.palier));
const groupeDe = p => (estD(p) ? 'D' : 'F');
const meilleursFinisseurs = (joueurs, n = 1) => joueurs.slice().sort((a, b) => MOTEUR.finition(b) - MOTEUR.finition(a)).slice(0, n);

/* ---------- les mots des badges ---------- */
/* Le nom d'un badge et la carte qu'il donne (Argent ou plus) : ce qu'un toucher sur le badge répond. */
export const carteDuBadge = cle => (CARTE_DU_BADGE[cle] ? CARTES[CARTE_DU_BADGE[cle]] : null);
export const nomDuBadge = cle => (PROFILS.F[cle] || PROFILS.D[cle] || { nom: cle }).nom;

/* ---------- la lecture : des cotes affichables, côte à côte (jamais le coffre, jamais un verdict) ---------- */
const moyenne = l => { const v = l.filter(x => x != null); return v.length ? Math.round(somme(v) / v.length) : null; };
/* Les axes d'un joueur ne bougent pas pendant un match : lus une fois de js/niveaux.js (la moitié du temps de calcul y passait). */
const AXES = new WeakMap();
export const axeDe = (p, k) => { if (!p) return null; let a = AXES.get(p); if (a === undefined) { a = axes20(p) || null; AXES.set(p, a); } return a && a[k] != null ? a[k] : null; };
/* L'attaque d'un groupe (le Tir et le Jeu de ses joueurs, sur 20) et sa défense (leur axe Défense). */
export const attaqueDe = joueurs => moyenne(joueurs.map(p => { const t = axeDe(p, 'tir'), j = axeDe(p, 'jeu'); return t == null ? null : (t + (j ?? t)) / 2; }));
export const defenseDe = joueurs => moyenne(joueurs.map(p => axeDe(p, 'defense')));

/* ---------- l'identité d'un club : des faits de SA saison, lus dans le shard ---------- */
const ordinal = (r, fem) => (r === 1 ? (fem ? '1re' : '1er') : `${r}e`);
const milliers = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const IDENTITES = new Map();
/*
 * Rend { fiche: { V, D, N, BP, BC, mj }, faits: [{ cle, titre, texte, chiffre }], dur, att, def (0 à 1, le rang dans la
 * ligue de sa saison : 1 = le plus puni, la meilleure attaque, la meilleure défense), trait ('dur' | 'att' | 'def' | null) }.
 * La politique du club lit `dur`, `att`, `def` : ce que l'écran dit en faits est ce que le club fait.
 */
export function identiteDe(saison, tag) {
  const cle = `${saison}:${tag}`;
  if (IDENTITES.has(cle)) return IDENTITES.get(cle);
  const clubs = new Map();
  for (const p of joueursDeLaSaison(saison) || []) { if (!clubs.has(p.t)) clubs.set(p.t, []); clubs.get(p.t).push(p); }
  const ficheDe = pool => {
    const G = pool.filter(p => p.p === 'G' && !p.x), pat = pool.filter(p => p.p !== 'G');
    const V = somme(G.map(g => g.w || 0)), Df = somme(G.map(g => g.l || 0));
    const mj = Math.max(1, V + Df, ...pool.filter(p => !p.x).map(p => p.gp || 0));
    return { V, D: Df, N: Math.max(0, mj - V - Df), mj, BP: somme(pat.filter(p => !p.x).map(p => p.g || 0)), BC: Math.round(somme(G.map(g => (g.ga || 0) * (g.gp || 0)))),
      pim: somme(pool.map(p => p.pim || 0)), vide: !G.length };
  };
  const F = new Map([...clubs].map(([t, pool]) => [t, ficheDe(pool)])), moi = F.get(tag), pool = clubs.get(tag) || [];
  if (!moi) { const rien = { fiche: null, faits: [], dur: 0.5, att: 0.5, def: 0.5, trait: null }; IDENTITES.set(cle, rien); return rien; }
  const valides = [...F.values()].filter(x => !x.vide && x.mj >= 20), n = valides.length;
  const rang = (v, sens) => 1 + valides.filter(x => (sens > 0 ? v(x) > v(moi) : v(x) < v(moi))).length;
  const rP = rang(x => x.pim / x.mj, 1), rA = rang(x => x.BP / x.mj, 1), rD = rang(x => x.BC / x.mj, -1);
  const centile = r => (n > 1 ? 1 - (r - 1) / (n - 1) : 0.5);
  const faits = [];
  faits.push({ cle: 'dur', titre: 'Punitions', texte: rP === 1 ? 'Le club le plus puni de la ligue' : rP === n ? 'Le club le moins puni de la ligue' : rP <= n / 2 ? `${ordinal(rP)} club le plus puni sur ${n}` : `${ordinal(n - rP + 1)} club le moins puni sur ${n}`, chiffre: `${milliers(moi.pim)} min` });
  faits.push({ cle: 'att', titre: 'Attaque', texte: `${ordinal(rA, true)} attaque sur ${n}`, chiffre: `environ ${moi.BP} buts` });
  faits.push({ cle: 'def', titre: 'Défense', texte: `${ordinal(rD, true)} défense sur ${n}`, chiffre: `environ ${moi.BC} accordés` });
  const meneur = pool.filter(p => p.p !== 'G').sort((a, b) => (b.pt || 0) - (a.pt || 0))[0];
  if (meneur) faits.push({ cle: 'meneur', titre: 'Son meneur', texte: `${nomCourt(meneur)}`, chiffre: `${meneur.g || 0} buts, ${meneur.pt || 0} points` });
  const gardien = pool.filter(p => p.p === 'G').sort((a, b) => (b.gp || 0) - (a.gp || 0))[0];
  if (gardien) faits.push({ cle: 'gardien', titre: 'Son gardien', texte: nomCourt(gardien), chiffre: gardien.sv ? `,${String(Math.round(gardien.sv * 1000)).padStart(3, '0')} d'arrêts` : `${(gardien.ga || 0).toFixed(2).replace('.', ',')} de moyenne` });
  const dur = centile(rP), att = centile(rA), def = centile(rD);
  const haut = [['dur', dur], ['att', att], ['def', def]].sort((a, b) => b[1] - a[1])[0];
  const out = { fiche: moi, faits, dur, att, def, trait: haut[1] >= 0.6 ? haut[0] : null };
  IDENTITES.set(cle, out);
  return out;
}

/* ---------- le soir : une situation de match, une seule, tirée de la graine et annoncée à l'avant-match ---------- */
export const SOIRS = {
  deuxsoirs: { nom: 'Deuxième match en deux soirs', texte: 'Tes joueurs arrivent fatigués : plusieurs sont usés et risquent la blessure si tu les pousses.', chiffre: 'plus de joueurs usés' },
  leurdeux: { nom: 'Ils ont joué hier', texte: 'Leurs joueurs arrivent fatigués : plusieurs sont usés.', chiffre: 'plus de joueurs usés chez eux' },
  substitut: { nom: 'Leur substitut devant le filet', texte: 'Leur gardien numéro un a congé : c\'est l\'auxiliaire qui garde.', chiffre: 'leur 2e gardien' },
  arbitres: { nom: 'Des arbitres sévères', texte: 'Les arbitres sifflent tout : un tiers de punitions de plus.', chiffre: 'environ 3 punitions de plus' },
  glace: { nom: 'Une glace molle', texte: 'La rondelle saute : les chances de qualité des cartes sont moins dangereuses.', chiffre: 'chances à 80 %' },
  rivalite: { nom: 'Un match de rivalité', texte: 'Une bagarre gagnée par Le policier les fait reculer cinq minutes au lieu de trois.', chiffre: 'bagarre gagnée : cinq minutes' },
  foule: { nom: 'Une foule en feu', texte: 'Le club local lance un peu plus toute la soirée.', chiffre: 'plus de lancers au local' },
};
export const soirDeLaGraine = graine => { const k = Object.keys(SOIRS); return k[Math.floor(generateur(`${graine}:soir`)() * k.length)]; };

/* ---------- un club prêt à jouer ---------- */
/*
 * `club` : { nom, tag, saison, roster } (le roster d'`autoRoster`, des copies de joueurs). Les jambes d'avant-match sont
 * celles d'un club en pleine saison, tirées de la graine : le premier trio est plus usé que le quatrième.
 */
function preparer(club, c, de, graine, frais = false, pret = null) {
  const T = pret || createTeam(club.nom, club.tag, club.roster, { season: club.saison });
  if (!pret) { MOTEUR.remettreANeuf(T); T.luck = 0; }
  const L = activeLineup(T);
  if (!pret) for (const s of SLOTS) {
    const p = L[s.i];
    if (!p) continue;
    if (s.group === 'G' || s.scratch) { p.energie = 100; continue; }
    const usure = s.group === 'F' ? [1, 0.7, 0.4, 0.2][s.unit] : [1, 0.6, 0.3][s.unit];
    p.energie = frais ? 100 : Math.round(Math.max(52, Math.min(100, 90 - 12 * usure + gauss(de) * 9)));
  }
  // Un club prêt (la run, `equipes`) : ses jambes, son infirmerie et son filet sont les siens ; ses joueurs viennent de plusieurs saisons.
  const U = unitesDe(L), G = (pret && pret._partant) || L[SLOTS.find(s => s.group === 'G').i];
  const listeDe = p => joueursDeLaSaison(pret ? p.s : club.saison);
  const etoiles = new Set(Object.values(L).filter(p => p && p.p !== 'G' && listeDe(p) && niveauDe(p, listeDe(p)) >= ETOILE));
  const S = { c, T, L, U, G, nom: club.nom, tag: club.tag, saison: club.saison, chef: club.chef || null, ville: club.ville || club.tag, collection: { entrees: [], sorties: [], brisees: [] }, deSuite: 0, epuisees: [], etoiles,
    pression: 0,
    pioche: [], main: [], defausse: [], revenues: 0, ceinture: { ...REGLE.CEINTURE }, arret: 1, mur: 0, bloc: 0, bloqueur: null, reservoir: null, mineureDue: false,
    blesses: [], finis: [], physio: [], tete: null, annonce: null, volJoue: false, cq: { n: 0, tirees: 0, buts: 0 }, jouePer: [0, 0, 0], cartesJouees: 0, jouees: {}, donne: {},
    poses: [], ordres: [], suivante: null, glace: null, coach: 'apparie', apparie: 0, credit: { F: [0.3, 0.2, 0.1, 0], D: [0.2, 0.1, 0] }, court: null, six: false, vol: null, rendues: 0, echanges: 0, nouvelles: [], memoire: { tetes: [], porteurs: new Map() }, remplacement: null, robot: 'lecture', derniere: null };
  S.identite = identiteDe(club.saison, club.tag);
  S.habilles = new Set([...U.F.flat(), ...U.D.flat()]);
  batirLePaquet(S, generateur(`${graine}:paquet:${c}`));
  return S;
}
/* La chimie : un Sniper et un Passeur (palier 2 ou plus), deux joueurs distincts du même trio. */
const aLeBadge = (p, cle) => badgesDe(p).some(b => b.cle === cle && b.palier >= 2);
const tireursDeChimie = trio => trio.filter(t => aLeBadge(t, 'sniper') && trio.some(p => p !== t && aLeBadge(p, 'passeur')));
const chimieDe = trio => tireursDeChimie(trio).length > 0;
const PAIN = ['deuxun', 'sortie', 'entree', 'uncontreun', 'transversale', 'pointe', 'echecavant', 'miseenjeu', 'couvrir', 'derriere', 'degagement', 'contre', 'feinte'];
const CONDS = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'cond');
/*
 * LE PAQUET QU'UN CLUB SE BÂTIT D'OFFICE (l'adversaire ; toi, ton paquet de la run le remplace, js/run.js) : chaque badge Argent
 * ou plus y met sa carte, les plus hauts paliers d'abord, neuf au plus et deux par sorte ; puis le pain, et les cartes de tout club.
 */
function batirLePaquet(S, de) {
  const offres = [];
  for (const p of [...S.U.F.flat(), ...S.U.D.flat()]) {
    for (const b of badgesDe(p)) if (b.palier >= 2 && CARTE_DU_BADGE[b.cle]) offres.push({ cle: CARTE_DU_BADGE[b.cle], palier: b.palier });
    if (S.etoiles.has(p)) offres.push({ cle: 'echappee', palier: 2.5 });
  }
  offres.sort((a, b) => b.palier - a.palier);
  const compte = {}, cartes = [];
  for (const o of offres) { if (cartes.length >= 9) break; if ((compte[o.cle] || 0) >= 2) continue; compte[o.cle] = (compte[o.cle] || 0) + 1; cartes.push({ cle: o.cle }); }
  // Le pain du paquet (passe 9) : quatre cartes de jeu sur glace et une carte à condition, tirées de la graine du club.
  // Passe 10 : deux cartes à condition (toutes peuvent sortir), et les jeux qui demandent un badge seulement si quelqu'un le porte.
  const portable = k => !CARTES[k].badges || [...S.U.F.flat(), ...S.U.D.flat()].some(p => porte(S, p, CARTES[k]));
  const pain = melanger(PAIN.filter(portable), de).slice(0, 4), conds = melanger(CONDS.filter(portable), de).slice(0, 2);
  cartes.push(...pain.map(cle => ({ cle })), ...conds.map(cle => ({ cle })), { cle: 'mise' }, { cle: 'arret' }, { cle: 'reservoir' });
  const gb = S.G ? badgesDe(S.G)[0] : null;
  if (gb && gb.palier >= 3) cartes.push({ cle: 'vol' });
  S.paquet = cartes.map((x, i) => ({ id: `${S.c}${i}`, cle: x.cle }));
  S.pioche = melanger(S.paquet.slice(), de);
}
/*
 * LE BÂTISSEUR (passe 10) : un paquet mince (12 cartes, donc « Le jeu su par cœur » toujours remplie) bâti autour d'un thème
 * lu dans l'alignement. Un trio qui compte deux badges d'attaque : la chimie ; sinon, le cahier de jeux, nourri par quatre
 * cartes de jeu sur glace (il en faut deux de jouées pour le remplir). Le jeu du tableau paie la première carte de chaque période.
 */
function paquetAutour(S) {
  const chimie = S.U.F.some(chimieDe);
  return ['mince', 'mince', 'premiere', 'premiere', ...(chimie ? ['chimie', 'chimie'] : ['cahier', 'cahier']), 'sortie', 'sortie', 'pointe', 'deuxun', 'echecavant', 'reservoir'].map(cle => ({ cle }));
}
/*
 * LA PIGE (JP, 14 déc. 2026 : *pigées directement des cartes non défaussées lors du match, style Pokémon* ; *main gardée*) :
 * à chaque arrêt, PIGE carte sort du paquet et rejoint ta main (JP, 14 déc. 2026, à l'essai : *freiner pige à une sauf si carte fait que
 * plus*), sans limite de main (JP : *main infinie*) ; une carte reste
 * en main jusqu'à ce qu'elle soit jouée. La défausse se rebrasse quand le paquet est vide. Rien n'est garanti jouable.
 */
function pigerLArret(M, c) {
  const S = M[c];
  for (let k = 0; k < REGLE.PIGE; k++) {
    if (!S.pioche.length) { S.pioche = melanger(S.defausse, MOTEUR.de); S.defausse = []; }
    if (S.pioche.length) S.main.push(S.pioche.pop());
  }
}

/*
 * `local` : qui est à domicile (le dernier changement est à lui : le visiteur envoie d'abord). `soir` : la situation du match. `humain` : le côté joué à l'écran.
 * La run (V35, docs/refonte-v35-beta.md § 3.4) : `equipes` { A, B }, deux clubs déjà prêts (des copies : leurs jambes, leur infirmerie, leur filet
 * `_partant`, leurs pièces de banc dans `_effetMatch`), que rien ne remet à neuf ; `intentions` { cote: l'intention du duel } : aux gros matchs, la
 * carte que ce club joue à l'ouverture de chaque période (§ « Tranché », question 3). Un paquet donné en fonction reçoit celui que le club bâtit.
 * `ereintant` : un soir de dos-à-dos de la run, comme `playGame` le joue (`soirEreintant`) — la robustesse pèse plein à chaque lancer, et le
 * dé de blessure d'une carte sort `BLESSURE_EREINTANT` fois plus souvent (le risque qu'elle annonce aussi).
 */
/*
 * LE BROUILLARD (V35, tranche 2c, docs/refonte-v35-paquet.md § 3.9 ; JP, 13 déc. 2026 : *eux en fourchette, toi en clair*). Au
 * match d'une run, ce que tu lis de l'adversaire à l'arrêt est une fourchette de `LARGEUR` points sur 20, fixe pour le match
 * (tirée de sa graine), qui contient toujours le vrai chiffre, pas en son centre. Le moteur et les robots lisent le vrai.
 * Ce qui le lève, sans rien changer à la force : un club déjà affronté se lit plus net (`CONNU` points ; ton rival du quart,
 * en clair) ; tant qu'il reste une charge, Le vidéo montre le trio qu'ils envoient et L'éclaireur leur gardien ; trois
 * entraîneurs sur huit lisent d'office (`COACHS` : leur attaque, leur gardien, leurs 3e et 4e trios) ; « Le coach des
 * chiffres », jouée, lève tout jusqu'à la fin. `fourchette` rend [bas, haut], ou rien quand le chiffre se lit en clair.
 */
export const BROUILLARD = { LARGEUR: 5, CONNU: 3, COACHS: { tortue: 'attaque', rapaces: 'gardien', profondeur: 'bas' } };
export function fourchette(M, v, cle, { sorte = null, rang = null, envoi = false } = {}) {
  const B = M.brouillard, h = M.humain;
  if (!B || !h || v == null || !Number.isFinite(Number(v))) return null;
  const S = M[h], leve = BROUILLARD.COACHS[B.coach];
  if (B.connu >= 2 || S.clair) return null;
  if (sorte === 'gardien' && (S.ceinture.eclaireur > 0 || leve === 'gardien')) return null;
  if (envoi && S.ceinture.video > 0) return null;
  if (rang != null && rang >= 2 && leve === 'bas') return null;
  if (sorte === 'attaque' && leve === 'attaque') return null;
  const w = B.connu ? BROUILLARD.CONNU : BROUILLARD.LARGEUR, n = Math.round(Number(v));
  const bas = Math.max(1, Math.min(20 - (w - 1), n - Math.floor(generateur(`${M.graine}:flou:${cle}`)() * w)));
  // Une valeur sous 1 (des jambes d'unité à zéro) garde la largeur de la fourchette : elle part de la valeur.
  const b = Math.min(bas, n);
  return [b, Math.max(b + w - 1, n)];
}
/* Le brouillard de ce match, en une phrase pour l'arrêt : ce qu'il voile, et ce qui le lève chez toi ; rien hors d'une run. */
const LEVE_DIT = { attaque: 'ton entraîneur lit leur attaque', gardien: 'ton entraîneur lit leur gardien', bas: 'ton entraîneur lit leurs 3e et 4e trios' };
export function brouillardDit(M) {
  const B = M.brouillard, S = M.humain && M[M.humain];
  if (!B || !S) return '';
  if (B.connu >= 2) return 'Ton rival, tu l\'as déjà affronté : ses chiffres se lisent en clair.';
  if (S.clair) return 'Le coach des chiffres : leurs chiffres se lisent en clair jusqu\'à la fin.';
  const leve = [LEVE_DIT[BROUILLARD.COACHS[B.coach]], S.ceinture.video > 0 && 'Le vidéo montre le trio qu\'ils envoient', S.ceinture.eclaireur > 0 && 'L\'éclaireur a vu leur gardien'].filter(Boolean);
  return `Leurs chiffres se lisent en fourchette${B.connu ? ', plus serrée : tu les as déjà affrontés' : ''}.${leve.length ? ` En clair : ${leve.join(' ; ')}.` : ''}`;
}
/* Les lectures d'une option, vues de l'humain : ce qui est à eux reçoit sa fourchette en troisième place ([mot, vrai, [bas, haut]]). */
function voiler(M, c, lecture) {
  if (!M.brouillard || c !== M.humain || !Array.isArray(lecture)) return lecture;
  const O = M[autre(c)], S = M[c], miens = new Set([...S.U.F.flat(), ...S.U.D.flat(), S.G].filter(Boolean).map(nomCourt)), eux = [...O.U.F.flat(), ...O.U.D.flat()].filter(Boolean);
  return lecture.map(l => {
    const mot = String(l[0]), qui = mot.split(' · ')[0];
    let f = null;
    if (O.G && qui === nomCourt(O.G) && !miens.has(qui)) f = fourchette(M, l[1], `G:${mot.split(' · ')[1] || ''}`, { sorte: 'gardien' });
    else if (mot === 'leur défense') f = fourchette(M, l[1], 'D:def');
    else if (mot === 'leur attaque') f = fourchette(M, l[1], 'F0:att', { sorte: 'attaque' });
    else if (/^(leurs?|la leur)\b/.test(mot)) f = fourchette(M, l[1], mot);
    else if (!miens.has(qui) && eux.some(p => nomCourt(p) === qui)) { const p = eux.find(x => nomCourt(x) === qui), u = O.U.F.findIndex(js => js.includes(p)); f = fourchette(M, l[1], mot, { rang: u >= 0 ? u : null }); }
    return f ? [l[0], l[1], f] : l;
  });
}
export function creerMatch({ clubA, clubB, graine = 'proto3', aMort = true, local = 'A', soir = soirDeLaGraine(graine), humain = null, cartes = true, coachs = null, frais = false, leger = false, paquets = null, ceintures = null, equipes = null, intentions = null, mortSubite = false, ereintant = false, brouillard = null }) {
  const de = generateur(`${graine}:avant`);
  const A = preparer(clubA, 'A', de, graine, frais, equipes && equipes.A), B = preparer(clubB, 'B', de, graine, frais, equipes && equipes.B);
  const fatiguer = S => { for (const p of [...S.U.F.flat(), ...S.U.D.flat()]) p.energie = Math.max(40, energieDe(p) - 8); };
  if (soir === 'deuxsoirs') fatiguer(A);
  if (soir === 'leurdeux') fatiguer(B);
  if (soir === 'substitut') { const aux = Object.values(B.T.roster).find(p => p && p.p === 'G' && p !== B.G); if (aux) { B.G1 = B.G; B.G = aux; } }
  if (coachs) { A.coach = coachs.A || A.coach; B.coach = coachs.B || B.coach; }
  // L'ENTRE-DEUX (partie 9, point 3) : le paquet bâti à l'atelier et les charges d'adjoints gardées d'un match à l'autre.
  for (const S of [A, B]) {
    const p = paquets && paquets[S.c], ce = ceintures && ceintures[S.c];
    if (p) { S.paquet = (p === 'theme' ? paquetAutour(S) : typeof p === 'function' ? p(S.paquet) : p).map((x, i) => ({ id: `${S.c}${i}`, cle: x.cle, ...(x.compte ? { compte: x.compte } : {}) })); S.pioche = melanger(S.paquet.slice(), generateur(`${graine}:atelier:${S.c}`)); S.main = []; S.defausse = []; }
    if (ce) S.ceinture = { ...S.ceinture, ...ce };
  }
  const M = { local, soir, humain, cartes, leger, intentions, brouillard: humain ? brouillard : null, intention: null, mortSubite, ereintant, elans: [], sifflet: true, dernierTir: { A: -9, B: -9 }, lignes: [], livre: [], file: [], signaux: [], effets: [], arrets: [], attente: null, mi: {}, vus: {}, dyn: 0, dernierArret: -9, dur: null, paire: null, cachot: [], horloge: 0, presences: [], mineure: null, finOT: null, cours: null, battus: new Set(), elan: { A: [], B: [] }, graine, aMort, fini: false, vainqueur: null, prolongation: false, barrage: false,
    pointage: { A: 0, B: 0 }, journal: feuilleVierge(), des: [], attendu: { tirs: { A: 0, B: 0 }, punitions: 0 }, A, B, blessures: [], dernierBut: { A: null, B: null },
    chance: { A: Math.exp(gauss(de) * MOTEUR.LUCK_GAME), B: Math.exp(gauss(de) * MOTEUR.LUCK_GAME) } };
  M.journal.A = A.T; M.journal.B = B.T;
  if (soir === 'foule') M.effets.push({ cible: local, k: 1.06, de: 0, jusqu: 99, nom: 'La foule' });
  avecHasardIsole(`${graine}:ouvrir`, () => ouvrirLeMatch(M));
  return M;
}
const cotes = M => [M.A, M.B];
const tirsDe = (M, c) => somme(M.journal.tirs[c]);

/* ---------- les blessures ---------- */
const ORD = ['1er', '2e', '3e', '4e'], ORDF = ['1re', '2e', '3e'];
const nomUnite = (g, u) => (g === 'F' ? `${ORD[u]} trio` : `${ORDF[u]} paire`);
/* Un joueur sort : le moteur comble le trou avec le premier réserviste qui convient ; `S.remplacement` garde le choix ouvert jusqu'au prochain tour. */
function sortir(S, p) {
  const s = SLOTS.find(x => S.L[x.i] === p);
  if (!s) return null;
  const pris = new Set(Object.values(S.L));
  const options = SLOTS.filter(x => x.scratch).map(x => S.T.roster[x.i]).filter(q => q && !pris.has(q) && !S.blesses.some(b => b.joueur === q) && fits(q, s));
  const r = options[0] || null;
  S.L[s.i] = r;
  if (r) { r.energie = 100; S.habilles.add(r); }
  S.U = unitesDe(S.L);
  S.remplacement = { sorti: p, entre: r, slot: s.i, groupe: s.group, unite: s.unit, options };
  return S.remplacement;
}
/* ---------- le brassage : deux attaquants entre deux trios, ou deux défenseurs entre deux paires ---------- */
const caseDe = (S, p) => SLOTS.find(s => !s.scratch && S.L[s.i] === p) || null;
export function brassageLegal(M, c, a, b) {
  const S = M[c], sa = caseDe(S, a), sb = caseDe(S, b);
  if (M.fini) return 'Le match est fini.';
  if (!(S.echanges > 0)) return 'Aucun échange à faire maintenant.';
  if (!sa || !sb || sa.group === 'G' || sa.group !== sb.group) return 'Un attaquant contre un attaquant, un défenseur contre un défenseur.';
  if (sa.unit === sb.unit) return 'Ils jouent déjà ensemble.';
  return null;
}
function echanger(S, a, b) {
  const sa = caseDe(S, a), sb = caseDe(S, b);
  S.L[sa.i] = b; S.L[sb.i] = a; S.U = unitesDe(S.L);
  return { g: sa.group, ua: sb.unit, ub: sa.unit };
}
export function brasser(M, c, a, b) {
  if (brassageLegal(M, c, a, b)) return null;
  const S = M[c], x = echanger(S, a, b);
  S.echanges--; S.brassages = (S.brassages || 0) + 1;
  const l = { t: 0, cote: c, sorte: 'brassage', texte: `${S.tag} brasse : ${nomCourt(a)} passe ${x.g === 'F' ? 'au' : 'à la'} ${nomUnite(x.g, x.ua)}, ${nomCourt(b)} ${x.g === 'F' ? 'au' : 'à la'} ${nomUnite(x.g, x.ub)}` };
  M.cours.dire(M.horloge, c, l.texte, { sorte: 'brassage' }); profiler(M);
  return l;
}
/* Un brassage du côté joué, par les clés de ses cases, sur son propre hasard : la run le rejoue pareil (js/run.js `matchACartes`). */
export function brasserAuMatch(M, a, b) {
  const S = M[M.humain];
  return avecHasardIsole(`${M.graine}:b${M.arrets.length}:${S.brassages || 0}`, () => { const l = brasser(M, M.humain, S.L[a], S.L[b]); rafraichir(M); return l; });
}
/* L'adversaire brasse selon le pointage, une fois par état : tire de l'arrière par deux, il monte son meilleur marqueur ; mène par deux, il resserre sa première paire. */
function brasserAuto(M, S) {
  const ecart = M.pointage[S.c] - M.pointage[autre(S.c)];
  if (ecart <= -2 && S.brasse !== 'monte') {
    const F0 = S.U.F[0], reste = S.U.F.slice(1).flat();
    if (F0.length < 3 || !reste.length) return;
    const haut = meilleursFinisseurs(reste)[0], bas = meilleursFinisseurs(F0, 3)[2];
    if (!(MOTEUR.finition(haut) > MOTEUR.finition(bas))) return;
    const x = echanger(S, haut, bas);
    S.brasse = 'monte'; S.brassages = (S.brassages || 0) + 1;
    S.nouvelles.push({ texte: `${S.tag} a monté ${nomCourt(haut)} au 1er trio ; ${nomCourt(bas)} descend au ${ORD[x.ub]}`, monte: haut, descend: bas });
  } else if (ecart >= 2 && S.brasse !== 'serre') {
    const D0 = S.U.D[0], reste = S.U.D.slice(1).flat(), dz = p => axeDe(p, 'defense') ?? 0;
    if (D0.length < 2 || !reste.length) return;
    const haut = reste.slice().sort((a, b) => dz(b) - dz(a))[0], bas = D0.slice().sort((a, b) => dz(a) - dz(b))[0];
    if (!(dz(haut) > dz(bas))) return;
    const x = echanger(S, haut, bas);
    S.brasse = 'serre'; S.brassages = (S.brassages || 0) + 1;
    S.nouvelles.push({ texte: `${S.tag} resserre : ${nomCourt(haut)} monte à la 1re paire ; ${nomCourt(bas)} descend à la ${ORDF[x.ub]}`, monte: haut, descend: bas });
  }
}
/* ---------- les blessures : le dé ---------- */
function deDeBlessure(M, S, p, cause, t, forcee = null) {
  const j = jambes(p), pb = auSoir(M, forcee ?? chanceDeBlessure(j));
  if (!(pb > 0 && tirage(M, 'blessure', pb))) return null;
  let matchs = 1; while (matchs < 40 && MOTEUR.de() < 0.85) matchs++;
  const genre = MOTEUR.genreDeBlessure(p, S.T, matchs, { bagarre: !!cause.bagarre, sonne: false, jambes: !!cause.jambes, bloc: !!cause.bloc, frappe: 1, heavy: M.ereintant });
  const fini = MOTEUR.de() < chanceDeFin(j, M.aMort);
  const b = { cote: S.c, joueur: p, genre, nom: BLESSURES[genre].nom, matchs, fini, civiere: fini && M.aMort, instant: t, jambes: j, cause: cause.bagarre ? 'bagarre' : cause.bloc ? 'bloc' : 'bout' };
  S.blesses.push(b); if (fini) S.finis.push(p);
  M.blessures.push(b); M.journal.blessures.push({ cote: S.c, joueur: p, matchs, genre, instant: t });
  const R = sortir(S, p); if (R) { b.entre = R.entre; b.groupe = R.groupe; b.unite = R.unite; }
  const place = R ? (R.entre ? ` ; ${nomCourt(R.entre)} prend sa place ${R.groupe === 'F' ? 'au' : 'à la'} ${nomUnite(R.groupe, R.unite)}` : ` ; ${R.groupe === 'F' ? 'le' : 'la'} ${nomUnite(R.groupe, R.unite)} finit à court d'un joueur`) : '';
  const texte0 = fini ? (M.aMort ? `${nomCourt(p)} sort sur une civière (${b.nom}) : fini pour la run` : `${nomCourt(p)} quitte le match (${b.nom}) : fini pour la run`)
    : `${nomCourt(p)} se blesse (${b.nom}) : ${matchs} match${matchs > 1 ? 's' : ''}`;
  M.cours.lignes.push({ t, cote: S.c, sorte: 'blessure', texte: texte0 + place, grave: fini, joueur: p, entre: R ? R.entre : null, tirs: { A: tirsDe(M, 'A'), B: tirsDe(M, 'B') } });
  profiler(M);
  M.signaux.push({ type: 'coup', c: S.c, qui: p }); pousser(M, autre(S.c), ELAN.COUP, t);
  return b;
}

/* ====================================================================================================================
 * LE MATCH QUI ROULE (passe 5 ; JP : « match normal, pis aux moments clés, ça poppe des choix »).
 * UNE SEULE HORLOGE, de 0:00 à 60:00 (65:00 en prolongation ; en séries, `mortSubite`, des périodes de vingt minutes jusqu'au but). Le moteur joue présence par présence, la rotation du coach
 * (quatre trios, trois paires), sans rien demander. Il s'arrête à la seconde d'un MOMENT : un RENDEZ-VOUS (la première
 * présence de chaque période, la mi-période au premier arrêt de jeu à partir de 10:00) ou un MOMENT DU MATCH (l'avantage,
 * le désavantage, la réponse, enfoncer le clou, la mise en jeu en zone adverse, le coup, la fin serrée, la dernière minute,
 * la prolongation). À un moment : des choix de base (dont « laisser le coach faire ») et un choix par carte de la main
 * qui convient. Un choix pose un événement nommé dans la présence qui suit, ou une consigne qui dure son temps.
 * ==================================================================================================================== */
const EPS = 1e-7;
const estAssis = (M, p, t) => M.cachot.some(x => x.joueur === p && t >= x.t0 - EPS && t < x.t1 - EPS);
const sortieDe = (M, p, t) => Math.max(t, ...M.cachot.filter(x => x.joueur === p && t >= x.t0 - EPS && t < x.t1 - EPS).map(x => x.t1));
const arrondi = x => Math.round(x * 1e6) / 1e6;
const instantDit = t => (t >= 60 - EPS ? (t < 60 + EPS ? 'début de la prolongation' : `${horloge(t)} de la prolongation`) : `${horloge(t)} de la ${ORDF[Math.min(2, Math.floor((t + EPS) / 20))]}`);
/* L'état du match à l'horloge arrêtée : ce que l'écran montre à un moment, lu du moteur et de rien d'autre. */
function etatDuChoix(M) {
  const t = M.horloge;
  return { t, pointage: { ...M.pointage }, assis: M.cachot.filter(x => x.t1 > t + EPS && x.t0 <= t + EPS).map(x => ({ joueur: x.joueur, cote: x.cote, reste: x.t1 - t, jusqu: x.t1, quoi: x.quoi })),
    energie: { A: { F: jb(M.A, 'F').slice(), D: jb(M.A, 'D').slice() }, B: { F: jb(M.B, 'F').slice(), D: jb(M.B, 'D').slice() } },
    mineure: M.mineure ? { cote: M.mineure.cote, coupable: M.mineure.entree.joueur, reste: M.mineure.entree.fin - t } : null };
}
export function auCachot(M, c) { return etatDuChoix(M).assis.filter(x => x.cote === c); }
/* L'énergie bouge ici et nulle part ailleurs ; chaque mouvement hors présence entre au grand livre (le juge le rejoue). */
function payer(M, S, g, u, d, pourquoi) {
  M.livre.push({ t: M.horloge, sorte: 'choix', c: S.c, g, u, d, pourquoi });
  for (const p of S.U[g][u]) p.energie = Math.max(0, Math.min(100, energieDe(p) + d * REGLE.JAMBES_CRAN));
}
/* QUI SAUTE : les patineurs voulus, moins ceux qui sont assis ; chaque trou est nommé et bouché par le premier libre. */
function glaceDe(M, c, t, voulus, rangs = { F: 0, D: 0 }) {
  const S = M[c], pris = new Set(voulus.flat()), trous = [];
  const boucher = (L, g, depuis) => L.map(p => {
    if (!estAssis(M, p, t)) return p;
    const banc = [...S.U[g].slice(depuis + 1), ...S.U[g].slice(0, depuis + 1)].flat();
    const r = banc.find(q => !pris.has(q) && !estAssis(M, q, t)) || null;
    if (r) pris.add(r);
    const sej = M.cachot.find(x => x.joueur === p && t >= x.t0 - EPS && t < x.t1 - EPS);
    trous.push({ joueur: p, nom: nomCourt(p), jusqu: horloge(sortieDe(M, p, t)), avec: r ? nomCourt(r) : null, restent: L.filter(q => q !== p && !estAssis(M, q, t)).map(nomCourt), deja: !!(sej && sej.dit) });
    if (sej) sej.dit = true;
    return r;
  }).filter(Boolean);
  const F = boucher(voulus[0], 'F', rangs.F), D = boucher(voulus[1], 'D', rangs.D);
  return { F, D, joueurs: [...F, ...D], trous };
}
/* Le profil du moteur pour l'alignement tel qu'il est à cette seconde (refait après une blessure, un brassage) et ses taux. */
function profiler(M) {
  const C = M.cours;
  for (const S of cotes(M)) {
    const O = M[autre(S.c)], vieux = C.profil[S.c], p = profilMatch(S.T, S.L, O.T);
    p.rob = teamStrength(S.T, S.L).rob; p.domicile = S.c === M.local; p.cachot = [];
    p.elan = vieux ? vieux.elan : [];
    C.profil[S.c] = p;
  }
  C.taux = MOTEUR.taux(C.profil.A, C.profil.B);
  // LE CENTRAGE DES PUNITIONS : le moteur actuel en attend N par match ; ici elles ne tombent qu'à forces égales, donc le taux
  // par minute se rapporte au temps à forces égales attendu (60 min moins N avantages de deux minutes). Calculé, pas réglé.
  const N = (C.taux.punitions.A + C.taux.punitions.B) * 60;
  // Une mineure dure moins de deux minutes quand l'avantage marque : sa durée attendue se lit du taux de but en avantage.
  const lam = 0.5 * (C.taux.an.A + C.taux.an.B) * MOTEUR.CIBLE_PCT_TIR * MOTEUR.AN_QUALITE, L = lam > 0 ? (1 - Math.exp(-lam * MOTEUR.AN_MINUTES)) / lam : MOTEUR.AN_MINUTES;
  C.centrePun = 60 / Math.max(30, 60 - N * L);
}
/* Le contexte du moteur, ouvert une fois par match. */
function ouvrirLeMatch(M) {
  const C = M.cours = { profil: {}, taux: null, lignes: M.lignes, arrets: 0, tMax: 0 };
  // LE MODE LÉGER (une saison simulée d'un coup) : ni ligne de journal ni instantané d'état ; la feuille, elle, est la même.
  C.dire = M.leger ? () => {} : (t, cote, texte, x = {}) => C.lignes.push({ t, cote, texte, ...x, tirs: { A: tirsDe(M, 'A'), B: tirsDe(M, 'B') } });
  /*
   * LA CARTE QUI A SERVI REVIENT SUR LE PAQUET (JP, 17 déc. 2026 : les quatre idées, « dans l'ordre ») : une carte qui marque, ou qui fait ce pour quoi
   * on l'a jouée (le tir bloqué, la mineure provoquée, la bagarre gagnée, le but volé), quitte la défausse et se repose sur le dessus : tu la repiges au
   * prochain arrêt. La récompense du match est la carte elle-même. Une carte d'une fois reste partie (elle n'est jamais à la défausse).
   */
  C.donner = (S, cle, k, n = 1) => { const x = S.donne[cle] = S.donne[cle] || { n: 0, buts: 0, utile: 0, chances: 0, plus: 0, moins: 0, coups: 0 }; x[k] += n;
    if (k !== 'buts' && k !== 'utile') return;
    const i = S.defausse.findIndex(y => y.cle === cle); if (i < 0) return;
    S.pioche.push(S.defausse.splice(i, 1)[0]); S.revenues++;
    C.dire(M.horloge, S.c, `${CARTES[cle].nom} a servi : elle revient sur ${S.c === M.humain ? 'ton' : 'leur'} paquet`, { mineur: true, moteur: true, revient: cle }); };
  profiler(M);
  M.file.push({ genres: { A: 'ouverture', B: 'ouverture' }, rdv: true, fondus: { A: [], B: [] } });
}

/* ---------- la rotation du coach ---------- */
const forceTrio = (S, u) => (attaqueDe(S.U.F[u] || []) ?? 0) + 0.5 * (defenseDe(S.U.F[u] || []) ?? 0);
const meilleursTrios = S => [0, 1, 2, 3].filter(u => S.U.F[u].length).sort((a, b) => forceTrio(S, b) - forceTrio(S, a));
const dispo = (S, g, limite) => S.U[g].map((u, i) => u.length > 0 && (!limite || limite.includes(i)));
/* Le prochain d'une rotation : le plus en retard sur sa part de glace (PART_UNITE), un trio frais d'abord ; jamais celui qui sort. Pur. */
function prochain(S, g, sauf = null, limite = null) {
  const ok = dispo(S, g, limite), cr = S.credit[g], seuil = g === 'F' ? REGLE.SEUIL_A_BOUT : 0;
  let b = -1;
  for (const frais of [true, false]) { if (b >= 0) break; cr.forEach((x, i) => { if (ok[i] && i !== sauf && (!frais || jb(S, g)[i] >= seuil) && (b < 0 || x > cr[b])) b = i; }); }
  return b >= 0 ? b : (sauf ?? 0);
}
const courtDe = (M, S) => (S.court && M.horloge < S.court.jusqu - EPS ? S.court.trios : null);
/* Ce que le coach s'apprête à envoyer (lu par l'écran et par les cartes) : pur, rien ne bouge. */
function uniteSuivante(M, S) {
  const o = S.ordres[0] || null, G = S.glace, w = S.voulu || {}, tient = (g, u) => u != null && S.U[g][u].length > 0;
  return { trio: o && tient('F', o.trio) ? o.trio : tient('F', w.trio) ? w.trio : prochain(S, 'F', G ? G.trio : null, courtDe(M, S)), paire: o && tient('D', o.paire) ? o.paire : tient('D', w.paire) ? w.paire : prochain(S, 'D', G ? G.paire : null), ordonne: !!(o && o.trio != null), nom: o ? o.nom || null : null };
}
/*
 * TU CHOISIS QUI SAUTE (JP, 15 déc. 2026, sur carte : *tu choisis qui saute* ; mesuré : le 1er trio sautait à 46 % des arrêts, les cartes de badge
 * allaient chercher leur meilleur porteur où qu'il soit). À un arrêt à forces égales, le côté joué nomme le trio ou la paire qui prend la mise en
 * jeu (`S.voulu`) : le coach l'envoie au sifflet, une carte de badge est alors portée par quelqu'un de cette unité ou ne se joue pas, et les
 * cartes de l'arrêt se refont sur elle. Rien ne protège de l'abus que les jambes. Un ordre posé par une carte passe devant. Aucun dé.
 */
export function sauterAuMatch(M, g, u) {
  const S = M[M.humain];
  if (!M.attente || M.mineure || !S || !S.U[g] || !S.U[g][u] || !S.U[g][u].length) return false;
  const k = g === 'F' ? 'trio' : 'paire';
  // Un ordre laissé par une carte d'avant (le réservoir et ses deux présences) cède à ce que tu nommes maintenant.
  if (S.ordres[0]) S.ordres[0] = { ...S.ordres[0], [k]: null };
  S.voulu = { ...(S.voulu || {}), [k]: u };
  avecHasardIsole(`${M.graine}:s${M.arrets.length}`, () => rafraichir(M));
  return true;
}
const sansVoulu = (S, f) => { const w = S.voulu; S.voulu = null; try { return f(); } finally { S.voulu = w; } };
const dansLeVoulu = (S, p) => { const w = S.voulu; if (!w) return true; const u = groupeDe(p) === 'F' ? w.trio : w.paire; return u == null || S.U[groupeDe(p)][u].includes(p); };
const envoi = (S, liste) => { S.ordres = liste.concat(S.ordres); };
/*
 * QUAND UNE UNITÉ CHANGE : pas d'horaire. Le risque de changer monte avec le temps passé sur la glace (loi de Weibull de forme
 * FORME_PRESENCE : presque nul aux premières secondes, il grimpe ensuite) ; on tire l'instant du changement au lieu de lancer
 * le dé à chaque seconde, c'est le même modèle. La moyenne est celle du rang ; une unité à bout change plus tôt ; en fin de
 * match, le 1er trio de celui qui tire de l'arrière s'étire. Aucun plafond : une présence très longue est rare, pas interdite.
 */
const GAMMA_PRESENCE = { 3: 0.8930, 4: 0.9064, 5: 0.9182 };
function dureeDe(M, S, g, u) {
  const d = ecartDe(M, S.c), tard = M.horloge >= 50 && g === 'F';
  return (g === 'F' ? REGLE.PRESENCE_F : REGLE.PRESENCE_D)[u] / 60 * Math.pow(-Math.log(1 - MOTEUR.de()), 1 / REGLE.FORME_PRESENCE) / GAMMA_PRESENCE[REGLE.FORME_PRESENCE] * (jb(S, g)[u] < REGLE.SEUIL_A_BOUT ? REGLE.PRESENCE_A_BOUT : 1) * (tard && d < 0 && u === 0 ? REGLE.PRESENCE_RETARD : 1);
}
/*
 * QUI SAUTE à cette seconde. Au sifflet, le visiteur envoie d'abord et le local répond (le dernier changement) : son coach
 * cherche l'appariement (`coach: 'apparie'`), son trio le plus défensif et sa meilleure paire contre leur meilleur trio, son
 * meilleur trio contre leur dernière paire. Au vol, seul celui dont la présence finit change : les deux clubs ne changent pas ensemble.
 */
function deployer(M, c, a) {
  const S = M[c], O = M[autre(c)], G = S.glace, court = courtDe(M, S), C = M.cours;
  // Pris dans sa zone : ils viennent de lancer, le trio ne peut pas changer.
  if (G && !M.sifflet && !S.ordres.length && a >= G.finF - EPS && !G.enferme && a - M.dernierTir[O.c] < REGLE.ENFERME_VU && tirage(M, 'enferme', REGLE.P_ENFERME)) {
    G.finF = a + REGLE.ENFERME; G.finD = Math.max(G.finD, a + REGLE.ENFERME); G.enferme = true; S.enfermes = (S.enfermes || 0) + 1;
    C.dire(a, c, `Le ${ORD[G.trio]} trio de ${S.tag} est pris dans sa zone : pas de changement`, { mineur: true, moteur: true, enferme: true });
  }
  let trio = G ? G.trio : null, paire = G ? G.paire : null, nF = false, nD = false, ordonne = false;
  const changeF = !G || (M.sifflet ? a - G.tF > REGLE.RESTE - EPS : a >= G.finF - EPS) || !S.U.F[trio].length || (!!court && !court.includes(trio));
  const changeD = !G || (M.sifflet ? a - G.tD > REGLE.RESTE - EPS : a >= G.finD - EPS) || !S.U.D[paire].length;
  // Un ordre posé par une carte attend le prochain changement du trio (ou le sifflet).
  const o = (changeF || M.sifflet) ? S.ordres.shift() || null : null;
  if (o) { if (o.trio != null && S.U.F[o.trio].length) { trio = o.trio; nF = true; ordonne = true; } if (o.paire != null && S.U.D[o.paire].length) { paire = o.paire; nD = true; } }
  // Ton choix (`sauterAuMatch`) part tout de suite, au sifflet comme au vol (la mi-période « au changement ») : cette présence-là est en plus de la rotation, elle ne se déduit pas de la part de glace de l'unité (`clorePresence`).
  const w = S.voulu; let vF = false, vD = false;
  if (w) { if (!nF && w.trio != null && S.U.F[w.trio].length) { trio = w.trio; nF = true; ordonne = true; vF = true; } if (!nD && w.paire != null && S.U.D[w.paire].length) { paire = w.paire; nD = true; vD = true; } S.voulu = null; }
  if (!nF && changeF) { trio = prochain(S, 'F', M.sifflet ? null : trio, court); nF = true; }
  if (!nD && changeD) { paire = prochain(S, 'D', M.sifflet ? null : paire); nD = true; }
  if (!o && !w && c === M.local && S.coach === 'apparie' && O.glace && (M.sifflet ? O.glace.tF === a : REGLE.APPARIE_VOL > 0 && G && (changeF || changeD) && a - O.glace.tF < REGLE.APPARIE_VOL)) {
    const eux = O.glace, libre = (g, i) => S.U[g][i].length > 0 && (M.sifflet || !G || i !== (g === 'F' ? G.trio : G.paire)) && S.credit[g][i] > -REGLE.APPARIE_DETTE && (g === 'D' || (jb(S, 'F')[i] >= REGLE.SEUIL_A_BOUT && (!court || court.includes(i))));
    const parDefense = g => S.U[g].map((_, i) => i).filter(i => libre(g, i)).sort((x, y) => (defenseDe(S.U[g][y]) ?? 0) - (defenseDe(S.U[g][x]) ?? 0))[0];
    const basse = O.U.D.map((_, i) => i).filter(i => O.U.D[i].length).sort((x, y) => (defenseDe(O.U.D[x]) ?? 0) - (defenseDe(O.U.D[y]) ?? 0))[0];
    if (eux.trio === meilleursTrios(O)[0]) {
      if (changeF) { const l = parDefense('F'); if (l != null) { if (l !== trio) S.apparie++; trio = l; } }
      if (changeD) { const l = parDefense('D'); if (l != null) paire = l; }
    } else if (eux.paire === basse && changeF) { const h = meilleursTrios(S)[0]; if (libre('F', h)) { if (h !== trio) S.apparie++; trio = h; } }
  }
  S.glace = { trio, paire, tF: nF ? a : G.tF, tD: nD ? a : G.tD, finF: nF ? a + dureeDe(M, S, 'F', trio) : G.finF, finD: nD ? a + dureeDe(M, S, 'D', paire) : G.finD, ordonne: nF ? ordonne : G.ordonne, enferme: nF ? false : G.enferme, neuf: nF, vF: nF ? vF : G.vF, vD: nD ? vD : G.vD };
}
/*
 * CE QU'UN EFFET VISE (V35, tranche 2b ; JP, 13 déc. 2026 : *les trios et paires sont pas toujours comptabilisés comme il faut,
 * peut-être viser unité, trios ou whole squad*). Un effet de club joue pour tous, `minutes` à l'horloge. Un effet d'unité
 * (`unite` : { cote, g, u }, ce trio ou cette paire de ce club) ne joue que quand elle est sur la glace à forces égales, et ses
 * minutes sont des minutes de glace de cette unité (`glace`, que `clorePresence` dépense) : la carte pèse autant, mais là où
 * elle le dit.
 */
const surLaGlace = (x, un) => !!x && x.sit === 'FE' && (un.g === 'D' ? x.pd : x.u) === un.u;
const joue = (e, t, R) => (e.unite ? e.glace > EPS && !!R && surLaGlace(R[e.unite.cote], e.unite) : t < e.jusqu - EPS && t >= e.de - EPS);
const multTirs = (M, c, t, R = null) => M.effets.reduce((k, e) => (e.cible === c && joue(e, t, R) ? k * e.k : k), 1) * (1 + ELAN.TIRS * partDElan(M, c, t));
const effet = (M, cible, k, minutes, nom, unite = null) => M.effets.push(unite ? { cible, k, de: M.horloge, minutes, glace: minutes, unite, nom } : { cible, k, de: M.horloge, jusqu: M.horloge + minutes, nom });

/* ---------- l'horloge avance ---------- */
/*
 * AVANCER : joue jusqu'au prochain moment de `M.humain` (rend { moment }) ou jusqu'à la fin (rend { fini }).
 * `choix` : la clé de l'option prise au moment en attente. Les moments de l'autre côté se jouent sans arrêter.
 */
export function avancer(M, choix = null) {
  const h = M.humain;
  if (M.attente) {
    if (choix == null) return { moment: M.attente.m[h], arret: M.attente };
    const x = M.attente; M.attente = null;
    // Sur la route tu choisis en premier : leur robot refait son choix en lisant la classe de ta carte, jamais la carte.
    avecHasardIsole(`${M.graine}:c${M.arrets.length}`, () => appliquerLaPaire(M, x, { [h]: choix, [autre(h)]: h === M.local ? x.robot[autre(h)] : robotChoisit(M, x.m[autre(h)], MOTEUR.de, classesDuChoix(x.m[h], choix)) }));
    M.file.shift();
  }
  for (;;) {
    if (!M.cartes) M.file.length = 0;
    while (M.file.length && !M.fini) {
      const x = M.file[0];
      avecHasardIsole(`${M.graine}:m${M.arrets.length}`, () => {
        M.A.voulu = null; M.B.voulu = null;
        pigerLArret(M, 'A'); pigerLArret(M, 'B');
        x.phase = { A: phaseDeLArret(M, x, 'A'), B: phaseDeLArret(M, x, 'B') };
        x.m = { A: construire(M, x, 'A'), B: construire(M, x, 'B') };
        // LE DERNIER CHANGEMENT (V35, docs/refonte-v35-maths-a.md ; Stackelberg, 1934 : celui qui choisit en second voit le coup de l'autre).
        // Le visiteur choisit d'abord ; le club local lit la classe de ce qu'il joue (robot contre robot), ou voit leurs cartes (toi, chez toi).
        const v = autre(M.local), premier = h === v ? null : robotChoisit(M, x.m[v]);
        x.robot = { [v]: premier, [M.local]: h === M.local ? null : robotChoisit(M, x.m[M.local], MOTEUR.de, h ? null : classesDuChoix(x.m[v], premier)) };
        montrerLeurChoix(M, x);
      });
      if (h) { M.attente = x; sceller(M); return { moment: x.m[h], arret: x }; }
      avecHasardIsole(`${M.graine}:r${M.arrets.length}`, () => appliquerLaPaire(M, x, x.robot));
      M.file.shift();
    }
    if (M.fini) { sceller(M); return { fini: true }; }
    avecHasardIsole(`${M.graine}:p${M.presences.length}`, () => { if (M.mineure) presenceSpeciale(M); else presenceEgale(M); apresLaPresence(M); });
  }
}
/*
 * LA FEUILLE, DANS LES MOTS DU JEU (le direct, le sommaire, et la run qui la compte : js/run.js `resDuMatchACartes`) : le
 * pointage, le gardien de chaque club, et au sifflet le vainqueur ; les patineurs habillés (ceux du départ et ceux qui sont
 * entrés) et le temps de glace de chacun, la somme de ses présences.
 */
function sceller(M) {
  const J = M.journal;
  Object.assign(J, { gfA: M.pointage.A, gfB: M.pointage.B, ot: !!M.prolongation, gardienA: M.A.G, gardienB: M.B.G });
  if (!M.fini) return;
  J.vainqueur = M.vainqueur;
  J.alignes = { A: [...M.A.habilles], B: [...M.B.habilles] };
  J.minutes = { A: {}, B: {} };
  for (const P of M.presences) if (P.t1 != null) for (const c of ['A', 'B']) for (const p of P[c].joueurs || []) { const k = getPlayerKey(p), m = J.minutes[c]; m[k] = (m[k] || 0) + P.t1 - P.t0; }
}
const pres = (a, b) => Math.abs(a - b) < 1e-6;
const ecartDe = (M, c) => M.pointage[c] - M.pointage[autre(c)];
/* Le genre de l'arrêt pour chaque club : l'avantage de l'un est le désavantage de l'autre. */
const DUO = { pun: ['avantage', 'desavantage'], but: ['clou', 'reponse'], zone: ['zone', 'tenir'], coup: ['coup', 'coup'], echappee: ['echappee', 'tenir'] };
const genresDuSignal = s => ({ [s.c]: DUO[s.type][0], [autre(s.c)]: DUO[s.type][1] });
/* Ce que le match amène vaut-il un arrêt ? Le pointage serré, les plafonds par sorte. */
function conforme(M, s) {
  const d = Math.abs(M.pointage.A - M.pointage.B), per = Math.floor((M.horloge + EPS) / 20);
  switch (s.type) {
    case 'pun': return d <= 2 && !M.vus[`pun${per}`];
    case 'but': return d <= 2 && (M.vus.but || 0) < 2;
    case 'zone': return !M.vus.zone && Math.max(...jb(M[s.c], 'F')) >= 62;
    case 'coup': return !M.vus.coup;
    case 'echappee': return d <= 2 && !M.vus.echappee;
    default: return false;
  }
}
/* L'écart de deux minutes entre deux arrêts, les fenêtres réservées aux rendez-vous, trois moments du match au plus. */
function admis(M, s, t) {
  const tp = t % 20, per = Math.floor(t / 20);
  if (t >= 53 - EPS || tp >= 18 - EPS || (tp >= 8 - EPS && !M.mi[per])) return false;
  if (t - M.dernierArret < REGLE.ECART_MOMENTS - EPS || M.dyn >= REGLE.MOMENTS_DU_MATCH) return false;
  return conforme(M, s);
}
const arretDe = (genres, plus = {}) => ({ genres, rdv: false, fondus: { A: [], B: [] }, ...plus });
/*
 * LE MATCH RÉGLÉ NE T'ARRÊTE PLUS (JP, 17 déc. 2026 : les quatre idées, « dans l'ordre ») : en troisième période, à trois buts d'écart ou plus, plus
 * aucun arrêt, ni le rendez-vous ni celui que le match amène. Les coachs finissent le match ; si l'écart retombe à deux, les arrêts reprennent.
 * C'est dit une fois, dans le fil.
 */
function regle(M, t) {
  if (t < 40 - EPS || t >= 60 || Math.abs(M.pointage.A - M.pointage.B) < REGLE.REGLE_ECART) return false;
  if (!M.regleDit) { M.regleDit = true; M.cours.dire(t, null, `${REGLE.REGLE_ECART} buts d'écart en troisième : le match est réglé, les coachs le finissent`, { mineur: true, moteur: true, regle: true }); }
  return true;
}
/* Après chaque présence : les moments que le match amène, les rendez-vous, les entractes, la fin. */
function apresLaPresence(M) {
  const t = M.horloge, J = M.journal, P = M.presences[M.presences.length - 1];
  const signaux = M.signaux.splice(0);
  if (M.intention && t >= M.intention.jusqu - EPS) leverLIntention(M);
  if (M.finOT != null || (!M.mortSubite && pres(t, 65))) return finir(M);
  const per = Math.floor((t + EPS) / 20), tp = t - 20 * per;
  if (pres(t, 20) || pres(t, 40)) {
    for (const S of cotes(M)) {
      S.echanges = REGLE.ECHANGES_ENTRACTE; S.suivante = null; S.glace = null; S.ordres = []; S.court = null; S.credit = { F: [0.3, 0.2, 0.1, 0], D: [0.2, 0.1, 0] };
    }
    M.livre.push({ t, sorte: 'entracte' });
    M.cours.dire(t, null, `Fin de la ${ORDF[per - 1]} période`, { sorte: 'sirene' });
    if (!regle(M, t)) M.file.push(arretDe({ A: 'ouverture', B: 'ouverture' }, { rdv: true }));
    return;
  }
  if (pres(t, 60)) {
    if (M.pointage.A !== M.pointage.B) return finir(M);
    M.prolongation = true; J.prolongation = true;
    if (M.mortSubite) { J.otLongue = true; J.periodesOT = 1; }
    M.cours.dire(t, null, 'Égalité après trois périodes : la prolongation, le premier but gagne', { sorte: 'sirene' });
    for (const S of cotes(M)) { S.suivante = null; S.glace = null; S.ordres = []; S.six = false; S.court = null; }
    M.file.push(arretDe({ A: 'prolongation', B: 'prolongation' }));
    return;
  }
  if (M.mortSubite && t > 60 + EPS && pres(t, 60 + 20 * Math.round((t - 60) / 20))) {
    // Une période de prolongation finie sans but : l'entracte, puis la suivante (les séries).
    for (const S of cotes(M)) {
      S.echanges = REGLE.ECHANGES_ENTRACTE; S.suivante = null; S.glace = null; S.ordres = []; S.court = null;
    }
    J.periodesOT = Math.round((t - 60) / 20) + 1;
    M.livre.push({ t, sorte: 'entracte' });
    M.cours.dire(t, null, `Fin de la ${J.periodesOT - 1}e prolongation : on rejoue, le premier but gagne`, { sorte: 'sirene' });
    M.file.push(arretDe({ A: 'prolongation', B: 'prolongation' }));
    return;
  }
  if (t > 60) return;
  if (pres(t, 55)) { if (Math.abs(M.pointage.A - M.pointage.B) <= 1) M.file.push(arretDe({ A: 'finserree', B: 'finserree' })); return; }
  if (pres(t, 59)) { const d = M.pointage.A - M.pointage.B; if (Math.abs(d) === 1 && !M.A.six && !M.B.six) M.file.push(arretDe(d < 0 ? { A: 'derniere', B: 'garder' } : { A: 'garder', B: 'derniere' })); return; }
  if (regle(M, t)) return;
  // La mi-période : au premier arrêt de jeu à partir de 10:00 (à 13:00 au plus tard, au changement). Ce que le match amène à cette seconde s'y fond.
  const sifflet = P && !['changement', 'changement de vague'].includes(P.fin);
  if (tp >= 10 - EPS && tp < 18 && !M.mi[per] && (sifflet || tp >= 13 - EPS)) {
    M.mi[per] = true;
    const s = signaux.find(y => conforme(M, y)) || null, g = s ? genresDuSignal(s) : null;
    M.file.push(arretDe({ A: 'mi', B: 'mi' }, { rdv: true, sifflet, fondus: g ? { A: [g.A], B: [g.B] } : { A: [], B: [] }, signal: s, but: s ? s.but : null, qui: s ? s.qui : null }));
    return;
  }
  const s = signaux.find(y => admis(M, y, t));
  if (s && !M.file.length) M.file.push(arretDe(genresDuSignal(s), { signal: s, but: s.but, qui: s.qui }));
}
function finir(M) {
  const J = M.journal, C = M.cours;
  if (M.intention) leverLIntention(M);
  for (const S of cotes(M)) for (const it of S.poses.splice(0)) rembourser(M, S, it, 'le match a fini avant');
  if (M.pointage.A === M.pointage.B) {
    const sA = teamStrength(M.A.T, M.A.L), sB = teamStrength(M.B.T, M.B.L);
    const g = MOTEUR.barrage(C.profil.A, C.profil.B, sA, sB, J);
    M.barrage = true; M.pointage[g]++;
    C.dire(65, g, `Tirs de barrage : ${M[g].tag} l'emporte ${J.fusillade[g]} à ${J.fusillade[autre(g)]}`, { fort: true });
  }
  M.fini = true; M.vainqueur = M.pointage.A > M.pointage.B ? 'A' : 'B';
  for (const S of cotes(M)) for (const p of S.physio) perdreJambes(p, REGLE.JAMBES_PHYSIO);
}

/* UN DÉ : chaque tirage à deux issues passe ici, et sa chance annoncée va au registre du match (`M.des`, lu par scripts/des.mjs). */
function tirage(M, sorte, p) { const oui = MOTEUR.de() < p; M.des.push({ sorte, p, oui }); return oui; }
const expo = taux => (taux > 0 ? -Math.log(1 - MOTEUR.de()) / taux : Infinity);
const uniteDe = (base, joueurs, mult = 1) => ({ ...(base || { poids: 1, presence: 1, qualite: 1, rang: 0, coteDef: 0 }), joueurs, qualite: ((base && base.qualite) || 1) * mult });
const BORNES = [20, 40, 55, 59, 60, 65];
/* En mort subite (les séries, comme `otLongue` du moteur), la prolongation se joue en périodes de vingt minutes, autant qu'il en faut. */
const borneApres = (M, a) => (M.mortSubite && a >= 60 - EPS ? 60 + 20 * (Math.floor((a - 60 + EPS) / 20) + 1) : BORNES.find(x => x > a + EPS));
function ouvrirPresence(M, a, cotesP) {
  const C = M.cours, n = M.presences.length, avantP = M.presences[n - 1];
  const P = { n, t0: a, t1: null, A: cotesP.A, B: cotesP.B };
  for (const c of ['A', 'B']) { P[c].G = P[c].six ? null : M[c].G; P[c].noms = P[c].F.map(nomCourt); }
  P.reprise = !!avantP && pres(avantP.t1, a) && !['changement', 'changement de vague'].includes(avantP.fin) && a % 20 > EPS;
  M.presences.push(P);
  if (!M.leger) C.lignes.push({ t: a, cote: null, sorte: 'presence', n, P, A: P.A, B: P.B, texte: `${M.A.tag} ${P.A.nom} · ${M.B.tag} ${P.B.nom}`, en: etatDuChoix(M).energie, tirs: { A: tirsDe(M, 'A'), B: tirsDe(M, 'B') } });
  return P;
}
/* Une présence se ferme : l'horloge, le pointage, et l'énergie — dépensée par l'unité qui a joué, rendue à celles du banc. */
function clorePresence(M, P, t, fin) {
  P.t1 = t; P.fin = fin; M.horloge = t;
  if (!['changement', 'changement de vague'].includes(fin)) M.sifflet = true;
  const n = { A: 0, B: 0 }; for (const b of M.journal.buts) n[b.cote]++; M.pointage = n;
  if (P.A.sit !== 'FE') return;
  for (const e of M.effets) if (e.unite && e.glace > 0 && surLaGlace(P[e.unite.cote], e.unite)) e.glace = arrondi(Math.max(0, e.glace - (t - P.t0)));
  const dt = (t - P.t0) / REGLE.DUREE_PRESENCE;
  for (const S of cotes(M)) for (const [g, sur, cout] of [['F', P[S.c].u, REGLE.COUT_F], ['D', P[S.c].pd, REGLE.COUT_D]])
    for (const p of S.U[g][sur] || []) perdreJambes(p, cout * dt * enduranceDe(p));
  M.livre.push({ t, sorte: 'presence', n: P.n });
  // Le crédit de glace : chaque unité gagne sa part (PART_UNITE) du temps qui passe, celle qui joue le dépense.
  for (const S of cotes(M)) for (const [g, sur] of [['F', P[S.c].vF ? -1 : P[S.c].u], ['D', P[S.c].vD ? -1 : P[S.c].pd]]) {
    const ok = dispo(S, g, g === 'F' ? courtDe(M, S) : null), tot = somme(PART_UNITE[g].filter((_, i) => ok[i])) || 1, cr = S.credit[g];
    cr.forEach((x, i) => { cr[i] = Math.max(-2, Math.min(2, x + (ok[i] ? PART_UNITE[g][i] / tot : 0) * (t - P.t0) - (i === sur ? t - P.t0 : 0))); });
  }
}
function signalerBut(M, b) {
  const c = b.cote, o = autre(c), n = { A: 0, B: 0 }; for (const x of M.journal.buts) n[x.cote]++;
  void n; M.signaux.push({ type: 'but', c, but: b }); pousser(M, c, ELAN.BUT, b.instant);
  M[c].six = false; M[o].six = false;
}
/* Un lancer du moteur, à son instant, par ceux qui sont sur la glace. Rend 'but', 'gel' (le gardien gèle la rondelle) ou null. */
function tirer(M, c, t, mode, uOff, uDef, P) {
  const C = M.cours, J = M.journal, o = autre(c), S = M[c], O = M[o];
  if (!uOff.F[0].joueurs.length && !uOff.D[0].joueurs.length) return null;
  const r = MOTEUR.lancer(C.profil[c], C.profil[o], O.G, M.chance[c], J, c, { instant: t, mode, unitesOff: uOff, unitesDef: uDef, heavy: M.ereintant });
  const l = r.lancer;
  if (!l) return null;
  l.presence = P.n; M.dernierTir[c] = t;
  const ou = mode === 'AN' ? 'en avantage numérique' : mode === 'DN' ? 'en désavantage' : `le ${ORD[P[c].u]} trio`;
  if (r.but) {
    const b = J.buts[J.buts.length - 1]; b.presence = P.n; if (mode === 'FE') b.ligne = P[c].u;
    if (voler(M, o, b, t)) return 'gel';
    const pas = (b.passeurs || []).map(nomCourt).join(', ');
    C.dire(t, c, `BUT de ${nomCourt(b.marqueur)}${pas ? ` (${pas})` : ''}`, { acteurs: [b.marqueur, ...(b.passeurs || [])], but: true, marqueur: b.marqueur, ou, moteur: true, tag: S.tag });
    if (t >= 60) { b.gagnant = true; M.finOT = t; }
    signalerBut(M, b);
    return 'but';
  }
  if (mode === 'FE' && t < P.b - 0.05 && tirage(M, 'gel', REGLE.P_GEL)) {
    C.dire(t, c, `${nomCourt(O.G)} gèle la rondelle devant ${l.tireur ? nomCourt(l.tireur) : S.tag} : mise en jeu en zone ${O.tag}`, { mineur: true, moteur: true, acteurs: l.tireur ? [l.tireur] : [] });
    M.signaux.push({ type: 'zone', c }); pousser(M, o, ELAN.GEL, t);
    return 'gel';
  }
  return null;
}
/* LE VOL, armé par sa carte pour cinq minutes : le premier but qu'ils marquent, le gardien le sort — à la seconde du lancer. */
function voler(M, c, but, t) {
  const C = M.cours, S = M[c], J = M.journal;
  if (!(S.vol && t < S.vol.jusqu) || but.desert) return false;
  S.vol = null;
  J.buts.splice(J.buts.indexOf(but), 1); J.arrets[c]++;
  const l = J.lancers.find(x => x.but && x.cote === but.cote && x.instant === but.instant); if (l) { l.but = false; l.retire = true; }
  C.donner(S, 'vol', 'utile');
  C.dire(t, c, `LE VOL ! ${nomCourt(but.marqueur)} tire dans un filet ouvert… ${nomCourt(S.G)} sort la mitaine`, { carte: CARTES.vol.nom, fort: true, acteursEux: [but.marqueur] });
  return true;
}
/* Une mineure tombe à cet instant : le coupable s'assoit deux minutes, l'avantage commence. Le coach y envoie ses deux vagues, sauf consigne. */
/*
 * LA MAJEURE ET L'EXPULSION (V35, mécanique neuve 8) : une majeure dure cinq minutes et ne finit pas au but ; un joueur
 * expulsé quitte le match (un réserviste prend sa case, comme un blessé) et un coéquipier purge sa majeure.
 */
function expulser(M, S, p, t, pourquoi) {
  (S.expulses ||= []).push(p);
  const R = sortir(S, p);
  M.cours.dire(t, S.c, `${nomCourt(p)} est expulsé du match (${pourquoi})${R && R.entre ? ` ; ${nomCourt(R.entre)} prend sa case` : ''}`, { acteurs: [p], rate: true });
  profiler(M);
}
function punir(M, puni, t, { coupable = null, tiree = null, carte = null, surGlace, majeure = false, expulse = false }) {
  const C = M.cours, J = M.journal, c = autre(puni), S = M[puni], O = M[c];
  const libres = surGlace.filter(p => !estAssis(M, p, t + EPS));
  const qui = coupable && libres.includes(coupable) ? coupable : MOTEUR.coupable(libres);
  const min = majeure ? REGLE.MAJEURE_MINUTES : MOTEUR.AN_MINUTES;
  const entree = { cote: puni, instant: t, joueur: qui, tiree, minutes: min, fin: t + min, carte, presence: M.presences.length - 1, ...(majeure ? { majeure: true } : {}), ...(expulse ? { expulse: true } : {}) };
  J.punitions.push(entree);
  if (qui && expulse) expulser(M, S, qui, t, carte || 'une majeure');
  else if (qui) M.cachot.push({ joueur: qui, cote: puni, t0: t, t1: entree.fin, quoi: majeure ? 'majeure' : 'mineure', pn: entree });
  M.mineure = { entree, cote: c, t0: t, choix: 'vagues', nom: 'les deux vagues du coach', dn: 'vagues', plus: [] };
  const jusqu = `au cachot jusqu'à ${horloge(entree.fin)}`;
  if (carte === CARTES.coin.nom) C.dire(t, c, `${nomCourt(tiree)} va dans le coin : ${qui ? nomCourt(qui) : S.tag} l'accroche, ${jusqu}. Avantage ${O.tag}`, { carte, an: true, acteurs: tiree ? [tiree] : [], acteursEux: qui ? [qui] : [] });
  else if (carte === 'coin-rate') C.dire(t, puni, `${nomCourt(qui)} va dans le coin et en fait trop : c'est lui qui écope, ${jusqu}. Avantage ${O.tag}`, { carte: CARTES.coin.nom, an: true, rate: true, acteurs: qui ? [qui] : [] });
  else if (majeure) C.dire(t, puni, `${carte || 'Majeure'} : ${expulse ? 'un coéquipier purge la majeure' : `${qui ? nomCourt(qui) : S.tag} écope d'une majeure`}, cinq minutes, ${jusqu}. Avantage ${O.tag}, et un but ne la finit pas`, { carte, an: true, acteurs: qui ? [qui] : [] });
  else if (carte) C.dire(t, puni, `${carte} : ${qui ? nomCourt(qui) : S.tag} purge la mineure, ${jusqu}. Avantage ${O.tag}`, { carte, an: true, acteurs: qui ? [qui] : [] });
  else C.dire(t, puni, `Punition à ${qui ? nomCourt(qui) : S.tag}, ${jusqu}. Avantage ${O.tag}`, { acteurs: qui ? [qui] : [], an: true, moteur: true });
  M.signaux.push({ type: 'pun', c });
}

/* UNE PRÉSENCE EN AVANTAGE NUMÉRIQUE : cinq contre quatre, jusqu'à la fin de la mineure, au but, au changement de vague ou à la sirène. */
function presenceSpeciale(M) {
  const C = M.cours, m = M.mineure, a = M.horloge, c = m.cote, o = autre(c), S = M[c], O = M[o], de = MOTEUR.de;
  M.A.glace = null; M.B.glace = null; M.sifflet = true;
  const vague = m.choix === 'vagues' && a - m.t0 >= REGLE.VAGUE_1 - EPS ? 1 : 0, vagueD = m.dn === 'vagues' && a - m.t0 >= REGLE.VAGUE_1 - EPS ? 1 : 0;
  const b = Math.min(m.entree.fin, borneApres(M, a), vague === 0 && (m.choix === 'vagues' || m.dn === 'vagues') && a - m.t0 < REGLE.VAGUE_1 - EPS ? m.t0 + REGLE.VAGUE_1 : Infinity);
  const av = C.profil[c].avantage, dn = C.profil[o].desavantage;
  const voulusAN = [((av.F[vague] || av.F[0] || {}).joueurs || []).slice(), ((av.D[vague] || av.D[0] || {}).joueurs || []).slice()];
  for (const p of m.plus) { const g = groupeDe(p) === 'F' ? 0 : 1; if (!voulusAN.flat().includes(p) && S.U[g ? 'D' : 'F'].flat().includes(p)) voulusAN[g][voulusAN[g].length - 1] = p; }
  const voulusDN = [((dn.F[vagueD] || dn.F[0] || {}).joueurs || []).slice(), ((dn.D[vagueD] || dn.D[0] || {}).joueurs || []).slice()];
  // Une carte de désavantage jouée (« Le but en désavantage ») : son tireur est de l'unité qui défend, comme `plus` pour l'avantage.
  for (const p of m.plusDN || []) { const g = groupeDe(p) === 'F' ? 0 : 1; if (!voulusDN.flat().includes(p) && O.U[g ? 'D' : 'F'].flat().includes(p)) voulusDN[g][voulusDN[g].length - 1] = p; }
  const gA = glaceDe(M, c, a, voulusAN), gD = glaceDe(M, o, a, voulusDN);
  const P = ouvrirPresence(M, a, { [c]: { ...gA, sit: 'AN', u: null, pd: null, nom: vague ? 'la 2e vague' : 'la 1re vague' }, [o]: { ...gD, sit: 'DN', u: null, pd: null, nom: 'à quatre' } });
  P.mineure = m.entree; P.consigne = m.choix; P.consigneDN = m.dn; P.b = b;
  const uAN = { F: [uniteDe(av.F[vague] || av.F[0], gA.F)], D: [uniteDe(av.D[vague] || av.D[0], gA.D)], partAN: av.partAN, volume: av.volume };
  const uDN = { F: [uniteDe(dn.F[vagueD] || dn.F[0], gD.F)], D: [uniteDe(dn.D[vagueD] || dn.D[0], gD.D)] };
  const U = { [c]: uAN, [o]: uDN };
  const suite = [...Array.from({ length: MOTEUR.poisson(C.taux.an[c] * multTirs(M, c, a) * (b - a)) }, () => [a + de() * (b - a), c, null]),
    ...Array.from({ length: MOTEUR.poisson(C.taux.dn * multTirs(M, o, a) * (b - a)) }, () => [a + de() * (b - a), o, null])];
  for (const it of S.poses.filter(x => x.sorte === 'chance' && gA.joueurs.includes(x.acteur))) suite.push([a + (0.15 + 0.7 * de()) * (b - a), c, it]);
  for (const it of O.poses.filter(x => x.sorte === 'chance' && x.dn && gD.joueurs.includes(x.acteur))) suite.push([a + (0.15 + 0.7 * de()) * (b - a), o, it]);
  suite.sort((x, y) => x[0] - y[0]);
  for (const [t, qui, it] of suite) {
    let r;
    if (it) { M[qui].poses.splice(M[qui].poses.indexOf(it), 1); r = jouerLaPose(M, it, t, P, U); }
    else r = qui === c ? tirer(M, c, t, 'AN', uAN, uDN, P) : tirer(M, o, t, 'DN', uDN, uAN, P);
    if (r !== 'but') continue;
    const dernier = M.journal.buts[M.journal.buts.length - 1];
    if (dernier && dernier.cote === c && m.entree.majeure) { m.entree.butAN = true; clorePresence(M, P, t, 'but en avantage'); return; }
    if (dernier && dernier.cote === c) {
      m.entree.fin = t; m.entree.butAN = true;
      for (const x of M.cachot) if (x.pn === m.entree) x.t1 = t;
      M.mineure = null; clorePresence(M, P, t, 'but en avantage');
      return;
    }
    clorePresence(M, P, t, 'but'); return;
  }
  clorePresence(M, P, b, b >= m.entree.fin - EPS ? 'fin de la punition' : pres(b, borneApres(M, a)) ? (b === 55 || b === 59 ? 'changement' : 'fin de la période') : 'changement de vague');
  if (b >= m.entree.fin - EPS) { M.mineure = null; pousser(M, autre(m.cote), ELAN.TENU, b); if (m.entree.joueur) C.dire(b, o, m.entree.expulse ? `La majeure est purgée : ${O.tag} revient à cinq` : `${nomCourt(m.entree.joueur)} sort du cachot : ${O.tag} a tenu`, { mineur: true, finAN: true }); }
}

/* UNE PRÉSENCE À FORCES ÉGALES : l'unité de la rotation (ou celle d'un ordre), jusqu'au changement, à la sirène ou au sifflet. */
function presenceEgale(M) {
  const C = M.cours, J = M.journal, a = M.horloge, de = MOTEUR.de;
  for (const c of [autre(M.local), M.local]) deployer(M, c, a);
  const borne = borneApres(M, a), b = Math.min(borne, Math.max(a + REGLE.SEGMENT_MIN, ...[0].map(() => Math.min(M.A.glace.finF, M.A.glace.finD, M.B.glace.finF, M.B.glace.finD))));
  const auSifflet = M.sifflet; M.sifflet = false;
  const R = {};
  for (const c of ['A', 'B']) {
    const S = M[c], x = S.glace;
    const g = glaceDe(M, c, a, [(S.U.F[x.trio] || []).slice(), (S.U.D[x.paire] || []).slice()], { F: x.trio, D: x.paire });
    if (S.six) { const plus = meilleursFinisseurs(S.U.F.flat().filter(p => !g.joueurs.includes(p) && !estAssis(M, p, a)))[0]; if (plus) { g.F.push(plus); g.joueurs.push(plus); } }
    R[c] = { ...g, sit: 'FE', u: x.trio, pd: x.paire, ordonne: x.ordonne, vF: !!x.vF, vD: !!x.vD, nom: `${ORD[x.trio]} trio`, aBout: jb(S, 'F')[x.trio] < REGLE.SEUIL_A_BOUT, six: !!S.six, pris: !!x.enferme, neuf: !!x.neuf && x.tF === a, depuis: x.tF, depuisD: x.tD };
    if (R[c].aBout && R[c].neuf) for (const p of S.U.F[x.trio]) perdreJambes(p, REGLE.JAMBES_A_BOUT);
  }
  const P = ouvrirPresence(M, a, R);
  P.b = b; P.auSifflet = auSifflet; C.tMax = 0;
  const unites = c => { const p = C.profil[c]; return { F: [uniteDe(p.unites.F.find(x => x.rang === R[c].u), R[c].F, R[c].aBout ? REGLE.Q_A_BOUT : 1)], D: [uniteDe(p.unites.D.find(x => x.rang === R[c].pd), R[c].D)] }; };
  const U = { A: unites('A'), B: unites('B') };
  // Les événements posés par un choix : rendus s'ils ont passé leur temps, joués si leur acteur est sur la glace.
  const pretes = [];
  for (const S of cotes(M)) for (const it of S.poses.slice()) {
    if (it.expire < a - EPS) { S.poses.splice(S.poses.indexOf(it), 1); rembourser(M, S, it); continue; }
    if (it.an || (it.acteur && !R[S.c].joueurs.includes(it.acteur))) continue;
    pretes.push({ it, S, t: a + (it.sorte === 'chance' ? (0.12 + 0.76 * de()) * (b - a) : 0.02) });
  }
  pretes.sort((p, q) => p.t - q.t);
  let x = a;
  for (;;) {
    const tx = C.taux, kp = C.centrePun * (M.soir === 'arbitres' ? REGLE.K_ARBITRES : 1) * (M.dur && x < M.dur.jusqu ? M.dur.k : 1);
    const rp = { A: tx.punitions.A * kp * (R.B.pris ? REGLE.K_PRIS : 1), B: tx.punitions.B * kp * (R.A.pris ? REGLE.K_PRIS : 1) }, rb = tx.bagarres, rm = tx.melees;
    const tp = x + expo(rp.A + rp.B + rb + rm);
    const pr = pretes[0] || null, ti = pr ? Math.max(x, pr.t, a + 0.01) : Infinity;
    // La fatigue : la cote de chaque trio à cette seconde ; le segment s'arrête à la prochaine tranche de l'un ou de l'autre.
    const F = REGLE.FATIGUE, tr = c => (F ? Math.min(F.length - 1, Math.floor((x - R[c].depuis + EPS) / REGLE.TRANCHE)) : 0);
    const kA = tr('A'), kB = tr('B'), bord = (c, k) => (F && k < F.length - 1 ? R[c].depuis + (k + 1) * REGLE.TRANCHE : Infinity);
    const fat = F ? { A: Math.sqrt(F[kA] / F[kB]), B: Math.sqrt(F[kB] / F[kA]) } : { A: 1, B: 1 };
    const e = Math.min(tp, ti, b, Math.max(x + EPS, bord('A', kA)), Math.max(x + EPS, bord('B', kB)));
    const tirs = [], rt = { A: 0, B: 0 };
    // Ce que les taux annonçaient pour le temps réellement joué (scripts/des.mjs le compare à ce qui est arrivé).
    const compter = tf => { for (const c of ['A', 'B']) if (!M[autre(c)].six) M.attendu.tirs[c] += rt[c] * (tf - x); M.attendu.punitions += (rp.A + rp.B) * (tf - x); };
    for (const c of ['A', 'B']) {
      rt[c] = tx.tirs[c](R[c].u, R[c].pd) * multTirs(M, c, x, R) * (M[c].six ? REGLE.K_SIX : 1) * fat[c];
      const n = MOTEUR.poisson(rt[c] * (e - x));
      for (let i = 0; i < n; i++) tirs.push([x + de() * (e - x), c]);
    }
    tirs.sort((p, q) => p[0] - q[0]);
    for (const [t, c] of tirs) {
      const o = autre(c);
      if (M[o].six) {
        // Leur filet est désert : un lancer sur deux et demi y entre.
        if (!tirage(M, 'filet désert', REGLE.FILET_DESERT)) continue;
        const tireur = R[c].F[Math.floor(de() * R[c].F.length)] || R[c].joueurs[0];
        J.tirs[c][3]++; J.lancers.push({ cote: c, instant: t, tireur, gardien: null, but: true, mode: 'FE', presence: P.n });
        // Le +/− compte le filet désert : qui était sur la glace des deux côtés, comme un but du moteur (`pour`, `contre`).
        const bt = { cote: c, instant: t, marqueur: tireur, passeurs: [], gardien: null, desert: true, presence: P.n, ligne: R[c].u, pour: R[c].joueurs.slice(), contre: R[o].joueurs.slice() };
        J.buts.push(bt);
        C.dire(t, c, `${nomCourt(tireur)} dans un filet désert — BUT`, { but: true, marqueur: tireur, acteurs: [tireur] });
        signalerBut(M, bt); compter(t); clorePresence(M, P, t, 'but'); return;
      }
      const r = tirer(M, c, t, 'FE', U[c], U[o], P);
      if (r) { compter(t); clorePresence(M, P, t, r === 'but' ? 'but' : 'arrêt du gardien'); return; }
    }
    compter(e);
    if (e >= b - EPS && ti >= b - EPS && tp >= b - EPS) { clorePresence(M, P, b, pres(b, borne) && borne !== 55 && borne !== 59 ? 'fin de la période' : 'changement'); return; }
    if (e < tp - EPS && e < ti - EPS) { x = e; continue; }   // une tranche de fatigue : les taux se relisent
    if (ti <= tp) {
      pretes.shift(); pr.S.poses.splice(pr.S.poses.indexOf(pr.it), 1);
      const arret = jouerLaPose(M, pr.it, e, P, U);
      if (arret) { clorePresence(M, P, Math.max(e, C.tMax), arret === 'but' ? 'but' : arret); return; }
      x = Math.max(e, C.tMax);
      continue;
    }
    // Le sifflet du moteur : une punition, une bagarre ou une mêlée, entre ceux qui sont sur la glace.
    let r = de() * (rp.A + rp.B + rb + rm);
    if (r < rp.A + rp.B) { const c = r < rp.A ? 'A' : 'B', puni = autre(c); punir(M, puni, e, { tiree: MOTEUR.tiree(R[c].joueurs), surGlace: R[puni].joueurs }); clorePresence(M, P, e, 'punition'); return; }
    r -= rp.A + rp.B;
    const melee = r >= rb, pA = MOTEUR.batailleur(R.A.joueurs.filter(p => !M.battus.has(p)), melee), pB = MOTEUR.batailleur(R.B.joueurs.filter(p => !M.battus.has(p)), melee);
    if (!pA || !pB || e >= 60) { x = e; continue; }
    if (melee) {
      J.physique.push({ type: 'melee', cote: 'A', instant: e, joueur: pA, cible: pB, minutes: MOTEUR.MELEE_MINUTES, presence: P.n });
      for (const [c, p] of [['A', pA], ['B', pB]]) M.cachot.push({ joueur: p, cote: c, t0: e, t1: e + MOTEUR.MELEE_MINUTES, quoi: 'mêlée' });
      C.dire(e, null, `Mêlée après le sifflet : ${nomCourt(pA)} (${M.A.tag}) et ${nomCourt(pB)} (${M.B.tag}), deux minutes chacun, au cachot jusqu'à ${horloge(e + MOTEUR.MELEE_MINUTES)}. On reste à cinq contre cinq`, { mineur: true, moteur: true, acteursA: [pA], acteursB: [pB] });
    } else {
      const gagne = MOTEUR.bagarre(C.profil.A, C.profil.B, pA, pB, e, J, 'A');
      const ph = J.physique[J.physique.length - 1]; ph.carte = false; ph.presence = P.n;
      M.battus.add(pA); M.battus.add(pB);
      for (const [c, p] of [['A', pA], ['B', pB]]) M.cachot.push({ joueur: p, cote: c, t0: e, t1: e + MOTEUR.BAGARRE_MINUTES, quoi: 'bagarre' });
      C.dire(e, null, `Bagarre : ${nomCourt(pA)} (${M.A.tag}) contre ${nomCourt(pB)} (${M.B.tag})${gagne == null ? '' : ` — ${nomCourt(gagne ? pA : pB)} l'emporte`}. Les deux au cachot jusqu'à ${horloge(e + MOTEUR.BAGARRE_MINUTES)}`, { mineur: true, moteur: true, acteursA: [pA], acteursB: [pB] });
    }
    M.signaux.push({ type: 'coup', c: 'A', qui: pA });
    clorePresence(M, P, e, melee ? 'mêlée' : 'bagarre');
    return;
  }
}

/* Un événement posé qui n'a pas eu lieu : la carte retourne dans la main, l'énergie est rendue, le journal le dit. */
function rembourser(M, S, it, pourquoi = null) {
  const p = it.acteur, assis = p && estAssis(M, p, M.horloge), blesse = p && S.blesses.some(b => b.joueur === p);
  const raison = pourquoi || (blesse ? `${nomCourt(p)} est sorti blessé` : assis ? `${nomCourt(p)} était au cachot` : `${p ? nomCourt(p) : S.tag} n'a pas eu sa présence à temps`);
  if (it.paye) payer(M, S, it.paye.g, it.paye.u, it.paye.n, 'rendu');
  if (it.carte) { const e = S.epuisees.indexOf(it.carte.cle); if (e >= 0) S.epuisees.splice(e, 1); { const k = S.defausse.indexOf(it.carte); if (k >= 0) S.defausse.splice(k, 1); if (!S.pioche.includes(it.carte) && !S.main.includes(it.carte)) S.pioche.push(it.carte); } S.rendues++; }
  M.cours.dire(M.horloge, S.c, `${it.nom} n'a pas eu lieu : ${raison}. ${it.carte ? 'Carte et jambes rendues' : 'Jambes rendues'}`, { carte: it.nom, rate: true, rendu: true });
}
/* L'ÉVÉNEMENT D'UN CHOIX, à sa seconde, avec ceux qui sont sur la glace. Rend la raison de l'arrêt si la présence finit là. */
function jouerLaPose(M, it, t, P, U) {
  const C = M.cours, J = M.journal, S = it.S, c = S.c, o = autre(c), O = M[o], de = MOTEUR.de;
  const surGlace = P[c].joueurs, enFace = P[o].joueurs, ou = it.origine === 'base' ? 'choix de base' : null;
  if (it.sorte === 'coin') {
    if (REGLE.P_COIN < 1 && !tirage(M, 'coin part', REGLE.P_COIN)) { C.dire(t, c, `${it.nom} : ${nomCourt(it.acteur)} gagne sa bataille, l'arbitre laisse jouer`, { carte: it.nom, rate: true, avorte: true, acteurs: [it.acteur] }); return null; }
    if (tirage(M, 'coin', it.retourne ? Math.min(0.9, REGLE.RETOURNE * (it.forte ? REGLE.COIN_ECOPE_FORT : REGLE.COIN_ECOPE)) : it.forte ? REGLE.COIN_ECOPE_FORT : REGLE.COIN_ECOPE)) punir(M, c, t, { coupable: it.acteur, carte: 'coin-rate', surGlace });
    else { C.donner(S, 'coin', 'utile'); punir(M, o, t, { tiree: it.acteur, carte: it.nom, surGlace: enFace }); }
    return 'punition';
  }
  if (it.sorte === 'policier') {
    const a = it.acteur, b = (it.cible && enFace.includes(it.cible) ? it.cible : null) || MOTEUR.batailleur(enFace.filter(p => !M.battus.has(p)), false) || enFace[0];
    if (!b) { rembourser(M, S, it, 'personne en face'); return null; }
    const gagne = MOTEUR.bagarre(C.profil[c], C.profil[o], a, b, t, J, c, it.forte ? 0.2 : 0);
    J.physique[J.physique.length - 1].presence = P.n;
    M.battus.add(a); M.battus.add(b);
    M.cachot.push({ joueur: a, cote: c, t0: t, t1: t + MOTEUR.BAGARRE_MINUTES, quoi: 'bagarre' }, { joueur: b, cote: o, t0: t, t1: t + MOTEUR.BAGARRE_MINUTES, quoi: 'bagarre' });
    if (gagne) { pousser(M, S.c, ELAN.BAGARRE); C.donner(S, 'policier', 'utile'); for (const g of ['F', 'D']) S.U[g].forEach((_, u) => payer(M, S, g, u, REGLE.POLICIER_ELAN, 'policier')); effet(M, o, REGLE.K_POLICIER, M.soir === 'rivalite' ? 5 : 3, 'Le policier'); }
    C.dire(t, c, `${nomCourt(a)} jette les gants contre ${nomCourt(b)} : ${gagne == null ? 'personne ne gagne' : gagne ? `${nomCourt(a)} l'emporte, son banc se lève` : `${nomCourt(b)} l'emporte`}. Les deux au cachot jusqu'à ${horloge(t + MOTEUR.BAGARRE_MINUTES)}`,
      { carte: it.nom, fort: gagne === true, rate: gagne === false, acteurs: [a], acteursEux: [b] });
    if (gagne === false) deDeBlessure(M, S, a, { bagarre: true }, t);
    return 'bagarre';
  }
  // Une chance de qualité : UNE TENTATIVE. Elle part ou non (sa chance est sur la carte) ; si elle part, son lancer se tire comme tout lancer.
  const x = it.cq, mode = P[c].sit;
  it.p = Math.min(0.95, (it.p ?? (x.echappee ? REGLE.P_DEPART_ECHAPPEE : REGLE.P_DEPART)) * (it.kPhase || 1));
  if (!tirage(M, 'départ', it.p)) {
    C.dire(t, c, `${it.nom} : ${nomCourt(x.tireur)} n'arrive pas à se démarquer, le jeu meurt`, { carte: it.nom, rate: true, avorte: true, acteurs: [x.tireur] });
    S.avortees = (S.avortees || 0) + 1;
    return null;
  }
  if (x.passeur && !surGlace.includes(x.passeur)) x.passeur = null;
  const nt = nomCourt(x.tireur), act = { acteurs: [x.tireur, ...(x.passeur ? [x.passeur] : [])] };
  const devant = x.devant && surGlace.includes(x.devant) && x.devant !== x.tireur ? x.devant : null;
  const quoi = x.dit ? x.dit : x.echappee ? `Échappée de ${nt}` : x.passeur ? `${nomCourt(x.passeur)} trouve ${nt} dans l'enclave` : x.cle === 'tir' ? `Tir sur réception de ${nt}` : x.cle === 'mise' ? `${S.tag} s'installe, ${nt} décoche` : `${nt}, seul dans l'enclave`;
  if (O.mur && it.origine === 'carte') { O.mur = false; C.dire(t, c, `${quoi} — ${nomCourt(O.G)} l'attendait et ferme l'angle : pas de lancer`, { carte: it.nom, contre: true, par: ADJOINTS.gardiens.nom, ...act }); return null; }
  S.cq.n++;
  if (it.bloque && tirage(M, 'bloc', REGLE.P_BLOQUE)) {
    const bq = enFace.includes(it.bloque) ? it.bloque : enFace[enFace.length - 1] || null;
    C.dire(t, c, `${quoi} — ${bq ? nomCourt(bq) : O.tag} se jette devant : tir bloqué`, { carte: it.nom, contre: true, par: CARTES.bloc.nom, ou, ...act, acteursEux: bq ? [bq] : [] });
    C.donner(O, 'bloc', 'utile');
    if (bq && !it.blocFort) { perdreJambes(bq, REGLE.JAMBES_BLOC); if (deDeBlessure(M, O, bq, { bloc: true }, t, Math.max(REGLE.P_BLOC, chanceDeBlessure(jambes(bq))))) return 'blessure'; }
    return null;
  }
  const q = x.q * (M.soir === 'glace' ? REGLE.Q_GLACE : 1);
  const glace = x.seul ? [x.tireur] : [x.tireur, ...surGlace.filter(p => p !== x.tireur)];
  const nb = J.buts.length, nl = J.lancers.length;
  const r = MOTEUR.chance(C.profil[c], C.profil[o], O.G, M.chance[c], J, c, { tireur: x.tireur, glace, passeur: x.passeur || null, qualite: q, pMax: x.pMax, instant: t, unitesOff: U[c], unitesDef: U[o], heavy: M.ereintant });
  for (const l of J.lancers.slice(nl)) { l.presence = P.n; l.pose = it.origine; }
  S.cq.tirees++;
  if (it.origine === 'carte') C.donner(S, x.cle, 'chances');
  let but = r.but;
  if (but) {
    const b = J.buts[J.buts.length - 1]; b.presence = P.n;
    if (voler(M, o, b, t)) but = false;
    else { S.cq.buts++; C.donner(S, x.cle, 'buts'); for (const y of J.buts.slice(nb)) { y.carte = it.origine === 'carte' ? x.cle : null; y.origine = it.origine; y.ligne = P[c].u; if (mode === 'AN') y.an = true; } }
  }
  if (but || !r.but) C.dire(t, c, `${quoi}${devant ? `, ${nomCourt(devant)} devant le filet` : ''}${it.etouffe ? `, ${nomCourt(it.etouffe)} sur le dos` : ''} — ${but ? 'BUT' : `arrêt de ${nomCourt(O.G)}`}`, { carte: it.nom, but, cq: true, rate: !but, marqueur: but ? x.tireur : null, ou, ...act });
  if (but) { const b = J.buts[J.buts.length - 1]; if (t >= 60) { b.gagnant = true; M.finOT = t; } signalerBut(M, b); return 'but'; }
  // Une échappée arrêtée amène le moment « échappée » (le tir de pénalité, accroché en échappée) ; avant le 12 déc. 2026, rien ne le produisait.
  if (x.seul) M.signaux.push({ type: 'echappee', c });
  if (!r.but && x.echappee && mode === 'FE') {
    // Ratée : ils repartent avec une chance ordinaire, par un de ceux qui sont sur la glace.
    const eux = meilleursFinisseurs(P[o].F, 3), tireur = eux[Math.floor(de() * eux.length)];
    if (tireur) {
      const nl2 = J.lancers.length, t2 = Math.min(t + 0.1, (t + P.b) / 2);
      const r2 = MOTEUR.chance(C.profil[o], C.profil[c], S.G, M.chance[o], J, o, { tireur, glace: [tireur, ...enFace.filter(p => p !== tireur)], qualite: 1, pMax: 0.35, instant: t2, unitesOff: U[o], unitesDef: U[c], heavy: M.ereintant });
      for (const l of J.lancers.slice(nl2)) l.presence = P.n;
      let but2 = r2.but;
      if (but2) { const b2 = J.buts[J.buts.length - 1]; b2.presence = P.n; b2.ligne = P[o].u; if (voler(M, c, b2, t2)) but2 = false; }
      if (but2 || !r2.but) C.dire(t2, o, `L'échappée ratée, ${O.tag} repart à l'autre bout : ${nomCourt(tireur)} tire — ${but2 ? 'BUT' : `arrêt de ${nomCourt(S.G)}`}`, { but: but2, cq: true, marqueur: but2 ? tireur : null, acteurs: [tireur] });
      C.tMax = t2;
      if (but2) { const b2 = J.buts[J.buts.length - 1]; if (t2 >= 60) { b2.gagnant = true; M.finOT = t2; } signalerBut(M, b2); return 'but'; }
    }
  }
  return null;
}

const fraisParmi = (S, liste) => liste.find(u => jb(S, 'F')[u] >= REGLE.SEUIL_A_BOUT + REGLE.COUT_F) ?? liste[0];
const GENRES = {
  ouverture: { nom: 'La première présence', rdv: true },
  mi: { nom: 'La mi-période', rdv: true },
  avantage: { nom: 'L\'avantage' }, desavantage: { nom: 'Le désavantage' }, reponse: { nom: 'La réponse' }, clou: { nom: 'Après ton but' },
  zone: { nom: 'La mise en jeu en zone adverse' }, tenir: { nom: 'La mise en jeu dans ta zone' }, garder: { nom: 'Tenir la dernière minute' }, coup: { nom: 'Le coup' }, finserree: { nom: 'Les cinq dernières minutes' },
  derniere: { nom: 'La dernière minute' }, prolongation: { nom: 'La prolongation' }, echappee: { nom: 'L\'échappée' },
};
/* Le choix de base d'un genre (hors « laisser le coach faire ») : { cle, nom, texte, cout, lecture, fx } ou null. */
function baseDe(M, S, genre) {
  const c = S.c, o = autre(c), O = M[o], t = M.horloge, d = ecartDe(M, c), T = meilleursTrios(S), m = M.mineure;
  const u1 = fraisParmi(S, T), nomT = u => `ton ${ORD[u]} trio`;
  const lire = (u, sens = 'att') => (sens === 'att' ? [[`${nomT(u)} · Attaque`, attaqueDe(S.U.F[u])], ['leur défense', defenseDe(O.U.D.flat())]] : [[`${nomT(u)} · Défense`, defenseDe(S.U.F[u])], ['leur attaque', attaqueDe(O.U.F[0])]]);
  // Le jeu de base : une tentative modeste pour le meilleur tireur du trio envoyé (elle part moins souvent qu'une carte pigée).
  const tireurDe = u => meilleursFinisseurs(S.U.F[u].filter(p => !estAssis(M, p, t)))[0] || null;
  const jeuDeBase = (u, nom) => { const tireur = tireurDe(u); if (tireur && REGLE.P_DEPART_BASE > 0) S.poses.push({ S, sorte: 'chance', acteur: tireur, origine: 'base', nom, expire: t + 2.5, paye: null, p: REGLE.P_DEPART_BASE, cq: { tireur, q: REGLE.Q_BASE, pMax: REGLE.P_MAX_CQ, cle: 'prepare' } }); };
  const avecJeu = u => (tireurDe(u) && REGLE.P_DEPART_BASE > 0 ? ` Un jeu pour ${nomCourt(tireurDe(u))}.` : '');
  switch (genre) {
    case 'ouverture': return { cle: 'entree', nom: 'Frapper d\'entrée', part: tireurDe(u1) ? REGLE.P_DEPART_BASE : null, texte: `${nomT(u1)} joue deux des trois premières présences.${avecJeu(u1)}`, cout: `${nomT(u1)} y laisse plus de jambes`, lecture: lire(u1),
      fx: () => { envoi(S, [{ trio: u1, nom: 'Frapper d\'entrée' }, {}, { trio: u1, nom: 'Frapper d\'entrée' }]); jeuDeBase(u1, 'Frapper d\'entrée'); } };
    case 'mi': { const deux = T.slice(0, 2); return { cle: 'pousser', nom: 'Pousser', texte: `Tes deux meilleurs trios (${ORD[deux[0]]} et ${ORD[deux[1] ?? deux[0]]}) se partagent la glace trois minutes.`, cout: 'ils se vident, les autres se reposent', lecture: lire(deux[0]),
      fx: () => { S.court = { trios: deux, jusqu: Math.min(t + REGLE.POUSSER, 20 * (Math.floor(t / 20) + 1)) }; } }; }
    case 'avantage': { if (!m || m.cote !== c) return null; const v1 = [...M.cours.profil[c].avantage.F[0].joueurs, ...M.cours.profil[c].avantage.D[0].joueurs];
      return { cle: 'premiere', nom: 'La première vague, deux minutes', texte: 'Tes cinq meilleurs restent sur la glace tout l\'avantage.', cout: 'ils s\'usent un peu', lecture: [['ta 1re vague · Avantage', moyenne(v1.map(p => axeDe(p, 'avantage')))], ['leur désavantage', moyenne(M.cours.profil[o].desavantage.F[0].joueurs.map(p => axeDe(p, 'desavantage')))]],
        fx: () => { m.choix = 'premiere'; m.nom = 'la première vague, deux minutes'; for (const p of v1) perdreJambes(p, REGLE.JAMBES_VAGUE); } }; }
    case 'desavantage': { if (!m || m.cote !== o) return null; const dn = M.cours.profil[c].desavantage, v = [...dn.F[0].joueurs, ...dn.D[0].joueurs];
      return { cle: 'meilleurs', nom: 'Tes quatre meilleurs, deux minutes', effets: [{ qui: 'eux', k: REGLE.K_DN_MEILLEURS, min: m.entree.fin - t }], texte: 'Tes meilleurs en désavantage ne sortent pas : ils leur ferment les lignes de tir.', cout: 'ils s\'usent un peu', lecture: [['tes quatre · Désavantage', moyenne(v.map(p => axeDe(p, 'desavantage')))], ['leur avantage', moyenne(M.cours.profil[o].avantage.F[0].joueurs.map(p => axeDe(p, 'avantage')))]],
        fx: () => { m.dn = 'meilleurs'; effet(M, o, REGLE.K_DN_MEILLEURS, m.entree.fin - t, 'Tes quatre meilleurs'); for (const p of v) perdreJambes(p, REGLE.JAMBES_VAGUE); } }; }
    case 'reponse': case 'prolongation': return { cle: 'tete', nom: genre === 'reponse' ? 'Ton meilleur trio, tout de suite' : 'Tes meilleurs, sans compter', part: tireurDe(u1) ? REGLE.P_DEPART_BASE : null, texte: `${nomT(u1)} saute maintenant et rejoue dans deux présences.${avecJeu(u1)}`, cout: `${nomT(u1)} y laisse plus de jambes`, lecture: lire(u1),
      fx: () => { envoi(S, [{ trio: u1, nom: 'La réponse' }, {}, { trio: u1, nom: 'La réponse' }]); jeuDeBase(u1, genre === 'reponse' ? 'Ton meilleur trio, tout de suite' : 'Tes meilleurs, sans compter'); } };
    case 'clou': if (d < 1) return baseDe(M, S, 'reponse');
    // falls through
    case 'garder': return { cle: 'fermer', nom: 'Fermer le jeu', effets: [{ qui: 'toi', k: REGLE.K_FERME, min: 3 }, { qui: 'eux', k: REGLE.K_FERME_EUX, min: 3 }], texte: 'Trois minutes à cinq derrière la rondelle : moins de lancers des deux côtés.', cout: 'tu lances moins toi aussi', lecture: [['ta défense', defenseDe(S.U.D.flat())], ['leur attaque', attaqueDe(O.U.F[0])]],
      fx: () => { effet(M, c, REGLE.K_FERME, 3, 'Fermer le jeu'); effet(M, o, REGLE.K_FERME_EUX, 3, 'Fermer le jeu'); } };
    case 'zone': { const tireur = meilleursFinisseurs(S.U.F[u1].filter(p => !estAssis(M, p, t)))[0]; if (!tireur) return null;
      return { cle: 'prepare', nom: 'Le jeu préparé', part: REGLE.P_DEPART, texte: `${nomT(u1)} prend la mise en jeu : un jeu dessiné pour ${nomCourt(tireur)}.`, cout: 'rien', lecture: [[`${nomCourt(tireur)} · Tir`, axeDe(tireur, 'tir')], [`${nomCourt(O.G)} · Arrêts`, axeDe(O.G, 'arrets') ?? cote20(O.G)]],
        fx: () => { envoi(S, [{ trio: u1, nom: 'Le jeu préparé' }]); S.poses.push({ S, sorte: 'chance', acteur: tireur, origine: 'base', nom: 'Le jeu préparé', expire: t + 2.5, paye: null, cq: { tireur, q: REGLE.Q_BASE, pMax: REGLE.P_MAX_CQ, cle: 'prepare' } }); } }; }
    case 'tenir': { const ud = [0, 1, 2, 3].filter(u => S.U.F[u].length && jb(S, 'F')[u] >= REGLE.SEUIL_A_BOUT).sort((a, b) => (defenseDe(S.U.F[b]) ?? 0) - (defenseDe(S.U.F[a]) ?? 0))[0] ?? 0;
      return { cle: 'defensif', nom: 'Ton trio le plus défensif', effets: [{ qui: 'eux', k: REGLE.K_DUR_EUX, min: 2 }, { qui: 'toi', k: REGLE.K_DUR_EUX, min: 2 }], texte: `${nomT(ud)} prend la mise en jeu et ferme le centre deux minutes.`, cout: 'tu lances moins toi aussi', lecture: lire(ud, 'def'),
        fx: () => { envoi(S, [{ trio: ud, nom: 'Ton trio le plus défensif' }]); effet(M, o, REGLE.K_DUR_EUX, 2, 'Ton trio le plus défensif'); effet(M, c, REGLE.K_DUR_EUX, 2, 'Ton trio le plus défensif'); } }; }
    case 'coup': { const dur = [3, 2, 1, 0].find(u => S.U.F[u].length); return { cle: 'dur', nom: 'Répondre dans le jeu', effets: [{ qui: 'eux', k: REGLE.K_DUR_EUX, min: 3 }], texte: `${nomT(dur)} saute et finit ses mises en échec : trois minutes plus dures, ils lancent moins.`, cout: 'plus de punitions des deux côtés', lecture: lire(dur, 'def'),
      fx: () => { envoi(S, [{ trio: dur, nom: 'Répondre dans le jeu' }]); M.dur = { jusqu: t + 3, k: REGLE.K_DUR }; effet(M, o, REGLE.K_DUR_EUX, 3, 'Répondre dans le jeu'); } }; }
    case 'finserree': return d > 0
      ? { cle: 'fermer', nom: 'Fermer le jeu', effets: [{ qui: 'toi', k: REGLE.K_FERME, min: 5 }, { qui: 'eux', k: REGLE.K_FERME_EUX, min: 5 }], texte: 'Cinq derrière la rondelle jusqu\'à la sirène : moins de lancers des deux côtés.', cout: 'tu lances moins toi aussi', lecture: [['ta défense', defenseDe(S.U.D.flat())], ['leur attaque', attaqueDe(O.U.F[0])]], fx: () => { effet(M, c, REGLE.K_FERME, 5, 'Fermer le jeu'); effet(M, o, REGLE.K_FERME_EUX, 5, 'Fermer le jeu'); } }
      : { cle: 'court', nom: 'Raccourcir le banc', texte: 'Tes deux meilleurs trios jouent la fin du match.', cout: 'ils se vident', lecture: lire(T[0]), fx: () => { S.court = { trios: T.slice(0, 2), jusqu: 60 }; S.suivante = null; } };
    case 'derniere': return { cle: 'filet', nom: 'Retirer le gardien', texte: 'Six patineurs : tu lances beaucoup plus.', cout: 'un lancer adverse sur deux et demi finit dans ton filet désert', lecture: lire(T[0]), fx: () => { S.six = true; S.court = { trios: T.slice(0, 2), jusqu: 60 }; S.suivante = null; } };
    default: return null;
  }
}
const COACH = { tenir: 'Le prochain trio de la rotation prend la mise en jeu.', garder: 'La rotation ordinaire, le gardien devant son filet.', ouverture: 'Ton 1er trio ouvre, puis la rotation des quatre trios.', mi: 'Gérer : les quatre trios roulent, les jambes se refont.', avantage: 'Les deux vagues : la 1re 1 min 20, puis la 2e.', desavantage: 'Les deux unités de désavantage se relaient.',
  reponse: 'On garde la rotation, le prochain trio saute.', clou: 'On continue à jouer comme avant.', zone: 'Le prochain trio de la rotation prend la mise en jeu.', coup: 'On laisse passer, le jeu continue.',
  finserree: 'La rotation des quatre trios jusqu\'à la sirène.', derniere: 'Le gardien reste devant son filet.', prolongation: 'La rotation ordinaire.', echappee: 'On reprend le jeu, le prochain trio saute.' };
const genresDe = (genre, d) => [genre, ...(d >= 0 ? [`${genre}+`] : []), ...(d <= 0 ? [`${genre}-`] : [])];
const NOM_MOMENTS = cle => [...new Set(CARTES[cle].moments.map(g => GENRES[g.replace(/[+-]$/, '')].nom))].join(', ');
/* L'option d'une carte à ce moment : son porteur (le meilleur palier libre), son coût, son risque, ce qu'elle pose. Ou { raison } si elle ne se joue pas. */
/*
 * LA CARTE MAUDITE (V35, mécanique neuve 6) : injouable, elle prend une place à la pige. Le pacte en fait entrer une (dans la
 * pioche du match, et à la collection après le match : `S.collection`) ; l'aumônier en sort une ; la crampe part d'elle-même
 * quand tu joues deux cartes de suite.
 */
const MAUDITES = Object.keys(CARTES).filter(k => CARTES[k].sorte === 'maudite');
function maudire(M, S, brisee) {
  const cle = MAUDITES[Math.floor(MOTEUR.de() * MAUDITES.length)];
  S.pioche.splice(Math.floor(MOTEUR.de() * (S.pioche.length + 1)), 0, { cle });
  S.collection.entrees.push(cle);
  if (brisee) { S.collection.brisees.push(brisee); for (const L of [S.defausse, S.pioche]) { const k = L.findIndex(x => x.cle === brisee); if (k >= 0) { L.splice(k, 1); break; } } }
  M.cours.dire(M.horloge, S.c, `${CARTES[cle].ico} ${CARTES[cle].nom} entre dans ton paquet`, { carte: CARTES[cle].nom, rate: true });
}
function retirerUneMaudite(S, cle = null) {
  for (const L of [S.main, S.pioche, S.defausse]) { const k = L.findIndex(x => (cle ? x.cle === cle : CARTES[x.cle].sorte === 'maudite')); if (k >= 0) return L.splice(k, 1)[0].cle; }
  return null;
}
function benir(M, S) {
  const cle = retirerUneMaudite(S); if (!cle) return;
  S.collection.sorties.push(cle);
  M.cours.dire(M.horloge, S.c, `L'aumônier : ${CARTES[cle].nom} quitte ton paquet, pour de bon`, { carte: 'L\'aumônier' });
}
function optionDeCarte(M, S, carte, genres, x) {
  if (CARTES[carte.cle].sorte === 'maudite') return { raison: 'maudite : elle prend une place, elle ne se joue pas' };
  if (CARTES[carte.cle].sorte) return optionsDeJeu(M, S, carte, genres);
  const def = CARTES[carte.cle], c = S.c, o = autre(c), O = M[o], t = M.horloge, m = M.mineure, an = genres.includes('avantage') && m && m.cote === c;
  if (!def.moments.some(g => genres.includes(g))) return { raison: `se joue à : ${NOM_MOMENTS(carte.cle)}` };
  let por = null;
  if (def.badges) {
    por = [...S.U.F.flat(), ...S.U.D.flat()].filter(p => porte(S, p, def) && !estAssis(M, p, t + EPS) && dansLeVoulu(S, p)).sort((a, b) => palierPorte(b, def) - palierPorte(a, def) || MOTEUR.finition(b) - MOTEUR.finition(a))[0] || null;
    if (!por) return { raison: S.voulu ? 'personne ne la porte dans l\'unité que tu envoies' : 'personne de libre pour la porter' };
  }
  // Forte (★) : son porteur est Or ou Platine. L'entraîneur des habiletés : la prochaine carte de badge JOUÉE part forte, une fois (l'offrir ne le dépense pas).
  const nee = !!por && palierPorte(por, def) >= 3 && (!!def.fort || ['echappee', 'ecran', 'policier'].includes(carte.cle)), forte = nee || !!S.habiletes, habile = forte && !nee;
  if (carte.cle === 'vol' && S.vol) return { raison: 'déjà armé' };
  const proch = uniteSuivante(M, S);
  const g = por ? groupeDe(por) : 'F', u = por ? S.U[g].findIndex(l => l.includes(por)) : proch.trio;
  const trio = g === 'F' ? u : proch.trio, paire = g === 'D' ? u : null;
  const aBout = def.cout > 0 && jb(S, g)[u] < REGLE.SEUIL_A_BOUT;
  const pb = auSoir(M, por && (aBout || carte.cle === 'bloc') ? (carte.cle === 'bloc' ? (forte ? 0 : Math.max(REGLE.P_BLOC, chanceDeBlessure(jambes(por)))) : chanceDeBlessure(jambes(por))) : 0);
  const risque = pb > 0 ? { blessure: pb, perte: pb * chanceDeFin(jambes(por), M.aMort) } : null;
  const unite = nomUnite(g, u), q = forte ? REGLE.Q_CQ * REGLE.Q_FORTE : REGLE.Q_CQ;
  const tirVs = p => [[`${nomCourt(p)} · Tir`, axeDe(p, 'tir')], [`${nomCourt(O.G)} · Arrêts`, axeDe(O.G, 'arrets') ?? cote20(O.G)]];
  const autres = (S.U.F[trio] || []).filter(p => p !== por && !estAssis(M, p, t + EPS));
  const pose = (sorte, plus) => S.poses.push({ S, sorte, acteur: por, origine: 'carte', nom: def.nom, carte, forte: forte, expire: t + 2.5, an, paye: def.cout ? { g, u, n: def.cout } : null, ...plus });
  const partir = () => { if (an) { if (por) m.plus.push(por); } else envoi(S, [{ trio, paire, nom: def.nom }]); };
  let lecture, fx, texte = forte && def.fort ? def.fort : def.texte, cible = null, dit = {};   // `dit` : ce que le dos de la carte en lit (V36)
  // Ce qu'elle vise (§ 3.8) : son tireur, l'unité de son porteur (jouée pour vrai, hors d'une punition), ou tout le club.
  const sonUnite = por && !m ? { cote: c, g, u } : null, viseUnite = { sorte: sonUnite ? 'unite' : 'club', nom: sonUnite ? `${g === 'F' ? 'ton' : 'ta'} ${unite}` : 'tout ton club' }, viseClub = { sorte: 'club', nom: 'tout ton club' };
  let vise = por ? { sorte: 'joueur', nom: nomCourt(por) } : viseClub;
  switch (carte.cle) {
    case 'tir': lecture = tirVs(por); fx = () => { partir(); pose('chance', { cq: { tireur: por, q, pMax: REGLE.P_MAX_CQ, cle: 'tir' } }); }; break;
    case 'passe': case 'ecran': case 'mise': {
      cible = meilleursFinisseurs(an ? M.cours.profil[c].avantage.F[0].joueurs.filter(p => p !== por && !estAssis(M, p, t + EPS)) : autres)[0] || null;
      if (!cible) return { raison: 'aucun tireur libre' };
      lecture = tirVs(cible); vise = { sorte: 'joueur', nom: nomCourt(cible) };
      fx = () => { partir(); if (an) m.plus.push(cible); pose('chance', { acteur: cible, cq: { tireur: cible, passeur: carte.cle === 'passe' ? por : null, devant: carte.cle === 'ecran' ? por : null, q: carte.cle === 'mise' ? REGLE.Q_MISE : carte.cle === 'ecran' ? q * REGLE.Q_ECRAN_SEUL : q, pMax: REGLE.P_MAX_CQ, cle: carte.cle } }); };
      break;
    }
    case 'echappee': lecture = tirVs(por); fx = () => { partir(); pose('chance', { cq: { tireur: por, q: forte ? REGLE.Q_ECHAPPEE_FORTE : REGLE.Q_ECHAPPEE, pMax: REGLE.P_MAX_ECHAPPEE, cle: 'echappee', echappee: true, seul: true } }); }; break;
    case 'coin': lecture = [[`${nomCourt(por)} · Robustesse`, axeDe(por, 'robustesse') ?? cote20(por)], ['leur avantage à craindre', moyenne(M.cours.profil[o].avantage.F[0].joueurs.map(p => axeDe(p, 'avantage')))]]; vise = viseUnite; fx = () => { partir(); pose('coin', {}); }; break;
    case 'policier': lecture = [[`${nomCourt(por)} · Robustesse`, axeDe(por, 'robustesse') ?? cote20(por)], ['leur plus dur', Math.max(...O.U.F.flat().map(p => axeDe(p, 'robustesse') ?? 0))]]; vise = viseClub; fx = () => { partir(); pose('policier', {}); }; break;
    case 'bloc': lecture = [[`${nomCourt(por)} · Défense`, axeDe(por, 'defense')], ['leur attaque', attaqueDe(O.U.F[0])]];
      vise = viseUnite; dit = { effets: [{ qui: 'eux', k: REGLE.K_BLOC, min: m ? Math.max(1, m.entree.fin - t) : 3 }] };
      fx = () => { if (sonUnite) partir(); effet(M, o, REGLE.K_BLOC, m ? Math.max(1, m.entree.fin - t) : 3, def.nom, sonUnite); perdreJambes(por, forte ? 2 : REGLE.JAMBES_BLOC); M.cours.dire(t, c, `${nomCourt(por)} se jette devant leurs lancers`, { carte: def.nom, acteurs: [por] }); if (!forte && !(M.paire && M.paire[o].includes('att'))) deDeBlessure(M, S, por, { bloc: true }, t, pb); }; break;
    case 'ombre': { const vedette = meilleursFinisseurs(O.U.F.flat())[0]; lecture = [[`${nomCourt(por)} · Défense`, axeDe(por, 'defense')], [`${nomCourt(vedette)} · Tir`, axeDe(vedette, 'tir')]]; texte = `${nomCourt(por)} suit ${nomCourt(vedette)} partout pendant cinq minutes : ils lancent moins.`;
      vise = viseUnite; dit = { effets: [{ qui: 'eux', k: REGLE.K_OMBRE, min: 5 }] };
      fx = () => { if (sonUnite) partir(); effet(M, o, REGLE.K_OMBRE, 5, def.nom, sonUnite); M.cours.dire(t, c, `${nomCourt(por)} ne lâche plus ${nomCourt(vedette)}`, { carte: def.nom, acteurs: [por], acteursEux: [vedette] }); }; break; }
    case 'vol': vise = viseClub; dit = { bulle: 5 }; lecture = [[`${nomCourt(S.G)} · Arrêts`, axeDe(S.G, 'arrets') ?? cote20(S.G)], ['leur attaque', attaqueDe(O.U.F[0])]]; fx = () => { S.vol = { jusqu: t + 5 }; M.cours.dire(t, c, `${nomCourt(S.G)} est dans sa bulle pour cinq minutes`, { carte: def.nom }); }; break;
    case 'arret': vise = viseClub; dit = { jambes: REGLE.JAMBES_CRAN }; lecture = [['tes jambes les plus basses', Math.min(...jb(S, 'F'))], ['les leurs', (e => (e >= 75 ? 'fraîches' : e >= 50 ? 'bonnes' : e >= REGLE.SEUIL_A_BOUT ? 'fatiguées' : 'à bout'))(Math.min(...jb(O, 'F')))]]; fx = () => { for (const gg of ['F', 'D']) S.U[gg].forEach((_, k) => payer(M, S, gg, k, 1, 'Le temps d\'arrêt')); S.echanges = Math.max(S.echanges, 1); if (c !== M.humain) brasserAuto(M, S); }; break;
    case 'reservoir': { const T = meilleursTrios(S), u1 = T[0], tireurs = meilleursFinisseurs(S.U.F[u1].filter(p => !estAssis(M, p, t + EPS)), 2); if (!tireurs.length) return { raison: 'aucun tireur libre' };
      lecture = tirVs(tireurs[0]);
      return { cle: `carte:${carte.id}`, sorte: 'carte', carte, nom: def.nom, ico: def.ico, texte, cout: `−${2 * REGLE.JAMBES_CRAN} de jambes à ton ${ORD[u1]} trio, qui joue deux présences de suite`, porteur: null, risque: null, lecture, aBout: false, part: REGLE.P_DEPART, vise: { sorte: 'joueur', nom: nomCourt(tireurs[0]) },
        fx: () => { payer(M, S, 'F', u1, -2, def.nom); envoi(S, [{ trio: u1, nom: def.nom }, { trio: u1, nom: def.nom }]); tireurs.forEach((p, i) => S.poses.push({ S, sorte: 'chance', acteur: p, origine: 'carte', nom: def.nom, carte: i === 0 ? carte : null, expire: t + 2.5, paye: i === 0 ? { g: 'F', u: u1, n: 2 } : null, cq: { tireur: p, q: REGLE.Q_CQ, pMax: REGLE.P_MAX_CQ, cle: 'reservoir' } })); } }; }
    default: return { raison: 'pas à ce moment' };
  }
  const part = ['tir', 'passe', 'ecran', 'mise'].includes(carte.cle) ? REGLE.P_DEPART : carte.cle === 'echappee' ? REGLE.P_DEPART_ECHAPPEE : carte.cle === 'coin' && REGLE.P_COIN < 1 ? REGLE.P_COIN : null;
  return { cle: `carte:${carte.id}`, sorte: 'carte', carte, forte, nom: def.nom + (forte ? ' ★' : ''), ico: def.ico, texte, porteur: por, cible, risque, lecture, aBout, unite: { g, u }, part, vise, ...dit,
    cout: def.cout ? `−${def.cout * REGLE.JAMBES_CRAN} de jambes ${g === 'F' ? 'au' : 'à la'} ${unite}${aBout ? ' · à bout' : ''}` : 'sans coût',
    fx: () => { if (habile) S.habiletes = false; if (def.cout) payer(M, S, g, u, -def.cout, def.nom); if (aBout) { for (const p of S.U[g][u]) perdreJambes(p, REGLE.JAMBES_CARTE_A_BOUT); if (por && carte.cle !== 'bloc') deDeBlessure(M, S, por, { jambes: true }, t); } if (!por || !S.blesses.some(b => b.joueur === por)) fx(); } };
}
/* CE QU'UNE CARTE FERAIT, LUE HORS DE SON MOMENT (V36 : le dos d'une carte « pas à cet arrêt » dit encore son effet) : son option comme si
   l'arrêt était un des siens. Rien ne se pose, aucun dé ne se tire ; null si elle ne se jouerait pas d'ici (une condition de match, l'unité qui saute). */
export function apercuDeCarte(M, S, carte) { const op = optionDeCarte(M, S, carte, CARTES[carte.cle].moments); return op.liste ? op.liste[0] || null : op.raison ? null : op; }
/* ====================================================================================================================
 * PASSE 9 · LES CARTES DE JEU SUR GLACE (une décision de hockey avec tes vrais joueurs) ET LES CARTES À CONDITIONS.
 * Une carte pigée de ces sortes ouvre, sur la feuille d'arrêt, deux ou trois options : chacune nomme qui, contre qui, ce
 * qu'elle coûte et sa chance de partir, lue des cotes sur 20 que le moteur lit (axeDe). Le résultat est un tirage.
 * Une carte à condition dit si sa condition est remplie à cet arrêt. Rien n'est demandé entre deux arrêts.
 * ==================================================================================================================== */
const borner = (x, a, b) => Math.max(a, Math.min(b, x));
/* La chance qu'un jeu parte, lue de deux cotes face à face : égales, `base` ; chaque point d'écart vaut 3,5 points de chance. */
const chanceDe = (a, b, base = 0.5) => borner(base + 0.035 * ((a ?? 10) - (b ?? 10)), 0.15, 0.85);
/* L'ÉQUIPE VARIÉE : le plus haut palier d'un joueur ; un joueur ordinaire (aucun badge Or ou Platine) ; les badges de soutien ;
   ce qu'un trio de plombiers enlève de jambes au trio qu'ils envoient. */
const palierMax = p => Math.max(0, ...badgesDe(p).map(b => b.palier));
const ordinaire = p => !!p && palierMax(p) < 3;
const porteBadge = (p, ...cles) => badgesDe(p).some(b => cles.includes(b.cle));
const SOUTIEN = ['energie', 'checker', 'deuxsens', 'power', 'bagarreur'];
function userLeurTrio(X, n) { const O = X.M[X.o]; for (const j of O.U.F[uniteSuivante(X.M, O).trio] || []) perdreJambes(j, n); }
const JEUX = {
  /* ---------- les cartes à décision ---------- */
  deuxun: X => [
    { nom: 'Tirer', texte: `${X.n(X.P)} garde la rondelle et tire lui-même : le jeu sûr.`, porteur: X.P, lecture: X.vsG(X.P), part: 0.75, classe: 'att', go: X.chance(X.P, 1.15, 0.75, { dit: `Deux contre un : ${X.n(X.P)} choisit le tir` }) },
    { nom: `Passer à ${X.n(X.T)}`, texte: `La passe de l'autre côté pour ${X.n(X.T)} : plus dangereux, si la passe traverse.`, porteur: X.P, cible: X.T, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.P), X.defEux, 0.5), classe: 'att', go: X.chance(X.T, 1.9, chanceDe(X.jeu(X.P), X.defEux, 0.5), { passeur: X.P, dit: `Deux contre un : ${X.n(X.P)} trouve ${X.n(X.T)}` }) }],
  sortie: X => [
    { nom: 'La longue passe', texte: `${X.n(X.DJ)} cherche ${X.n(X.T)} à la ligne rouge : il part seul si elle passe.`, porteur: X.DJ, cible: X.T, lecture: [[`${X.n(X.DJ)} · Jeu`, X.jeu(X.DJ)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.DJ), X.defEux, 0.35), classe: 'att', go: X.chance(X.T, 2.1, chanceDe(X.jeu(X.DJ), X.defEux, 0.35), { passeur: X.DJ, seul: true, dit: `La longue passe de ${X.n(X.DJ)} : ${X.n(X.T)} file seul` }) },
    { nom: 'Par la bande', texte: 'La sortie sûre : la rondelle quitte ta zone, ils lancent un peu moins pendant deux minutes.', porteur: X.DJ, lecture: [[`${X.n(X.DJ)} · Défense`, X.dfs(X.DJ)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.88, 2) }],
  entree: X => [
    { nom: 'Porter la rondelle', texte: `${X.n(X.P)} traverse la ligne bleue avec la rondelle : une chance s'il passe.`, porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.P), X.defEux, 0.5), classe: 'att', go: X.chance(X.P, 1.6, chanceDe(X.jeu(X.P), X.defEux, 0.5), { dit: `${X.n(X.P)} entre en zone avec la rondelle` }) },
    { nom: 'La lancer au fond', texte: `On la lance au fond et ${X.n(X.R)} va la chercher : tu lances un peu plus pendant deux minutes.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.12, 2) }],
  uncontreun: X => [
    { nom: 'Y aller seul', texte: `${X.n(X.T)} défie leur défenseur : seul devant le gardien s'il le déjoue.`, porteur: X.T, lecture: [[`${X.n(X.T)} · Jeu`, X.jeu(X.T)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.T), X.defEux, 0.4), classe: 'att', go: X.chance(X.T, 2.2, chanceDe(X.jeu(X.T), X.defEux, 0.4), { seul: true, dit: `${X.n(X.T)} déjoue son homme` }) },
    { nom: 'Attendre le renfort', texte: `${X.n(X.T)} ralentit et remet à ${X.n(X.T2)} qui arrive : moins dangereux, plus sûr.`, porteur: X.T, cible: X.T2, lecture: X.vsG(X.T2), part: 0.7, classe: 'att', go: X.chance(X.T2, 1.35, 0.7, { passeur: X.T, dit: `${X.n(X.T)} attend ${X.n(X.T2)}` }) }],
  transversale: X => [
    { nom: `Passer à ${X.n(X.T)}`, texte: `Ton meilleur tireur, mais c'est lui qu'ils surveillent : la passe traverse moins souvent.`, porteur: X.P2, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.P2), X.defEux, 0.4), classe: 'att', go: X.chance(X.T, 1.7, chanceDe(X.jeu(X.P2), X.defEux, 0.4), { passeur: X.P2, dit: `La passe transversale de ${X.n(X.P2)} à ${X.n(X.T)}` }) },
    { nom: `Passer à ${X.n(X.T3)}`, texte: `Le joueur oublié de l'autre côté : la passe est plus facile, le tir moins lourd.`, porteur: X.P2, cible: X.T3, lecture: X.vsG(X.T3), part: chanceDe(X.jeu(X.P2), X.defEux, 0.6), classe: 'att', go: X.chance(X.T3, 1.7, chanceDe(X.jeu(X.P2), X.defEux, 0.6), { passeur: X.P2, dit: `La passe transversale de ${X.n(X.P2)} à ${X.n(X.T3)}` }) }],
  pointe: X => [
    { nom: 'Tirer de la pointe', texte: `${X.n(X.DT)} décoche de la ligne bleue : ça part presque toujours, de loin.`, porteur: X.DT, lecture: X.vsG(X.DT), part: 0.8, classe: 'att', go: X.chance(X.DT, 0.9, 0.8, { dit: `Le tir de la pointe de ${X.n(X.DT)}` }) },
    { nom: `Feinter et passer à ${X.n(X.T)}`, texte: `${X.n(X.DT)} fait semblant de tirer et glisse la rondelle à ${X.n(X.T)} dans l'enclave.`, porteur: X.DT, cible: X.T, lecture: [[`${X.n(X.DT)} · Jeu`, X.jeu(X.DT)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.DT), X.defEux, 0.45), classe: 'att', go: X.chance(X.T, 1.8, chanceDe(X.jeu(X.DT), X.defEux, 0.45), { passeur: X.DT, dit: `${X.n(X.DT)} feinte le tir et trouve ${X.n(X.T)}` }) }],
  echecavant: X => [
    { nom: 'Jouer l\'homme', texte: `${X.n(X.R)} finit sa mise en échec : ils lancent moins pendant trois minutes.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.86, 3) },
    { nom: 'Jouer la rondelle', texte: `${X.n(X.R)} vise le revirement : s'il vole la rondelle, une chance pour ${X.n(X.T)}.`, porteur: X.R, cible: X.T, lecture: [[`${X.n(X.R)} · Défense`, X.dfs(X.R)], ['leur défense', X.defEux]], part: chanceDe(X.dfs(X.R), X.defEux, 0.45), classe: 'att', go: X.chance(X.T, 1.7, chanceDe(X.dfs(X.R), X.defEux, 0.45), { passeur: X.R, dit: `${X.n(X.R)} vole la rondelle en échec avant` }) }],
  miseenjeu: X => [
    { nom: 'Tirer tout de suite', texte: `La mise en jeu gagnée vers ${X.n(X.T)}, qui tire sans attendre.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.6, classe: 'att', go: X.chance(X.T, 1.25, 0.6, { dit: `Mise en jeu gagnée, ${X.n(X.T)} tire sur réception` }) },
    { nom: `La remettre à ${X.n(X.DT)}`, texte: `La rondelle revient à la pointe : ${X.n(X.DT)} a le temps de viser, ${X.n(X.R)} devant le filet.`, porteur: X.DT, lecture: X.vsG(X.DT), part: chanceDe(X.jeu(X.P), X.defEux, 0.5), classe: 'att', go: X.chance(X.DT, 1.5, chanceDe(X.jeu(X.P), X.defEux, 0.5), { passeur: X.P, dit: `La mise en jeu remise à ${X.n(X.DT)}` }) }],
  couvrir: X => [
    { nom: `Couvrir ${X.n(X.vedette)}`, texte: `${X.n(X.DD)} ne lâche pas ${X.n(X.vedette)} : ils lancent nettement moins, trois minutes.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Défense`, X.dfs(X.DD)], [`${X.n(X.vedette)} · Tir`, X.tir(X.vedette)]], classe: 'ombre', go: X.moins(borner(0.9 - 0.02 * ((X.dfs(X.DD) ?? 10) - (X.tir(X.vedette) ?? 10)), 0.72, 0.95), 3) },
    { nom: 'Couvrir l\'enclave', texte: 'Tout le monde devant le filet : ils lancent un peu moins, six minutes.', porteur: X.DD, lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', vise: 'club', go: X.moins(0.92, 6) }],
  contre: X => [
    { nom: 'À trois', texte: `Tout le trio fonce : une chance pour ${X.n(X.T)}, et le trio y laisse des jambes.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: 0.7, classe: 'att', cout: 1, go: X.chance(X.T, 1.7, 0.7, { passeur: X.P, dit: `Contre-attaque à trois : ${X.n(X.P)} sert ${X.n(X.T)}` }) },
    { nom: 'À deux', texte: `${X.n(X.T)} et ${X.n(X.P)} y vont, le troisième reste derrière : moins sûr, mais ils ne repartent pas.`, porteur: X.P, cible: X.T, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.P), X.defEux, 0.5), classe: 'att', go: X.suite(X.chance(X.T, 1.7, chanceDe(X.jeu(X.P), X.defEux, 0.5), { passeur: X.P, dit: `Contre-attaque à deux : ${X.n(X.P)} sert ${X.n(X.T)}` }), X.moins(0.92, 2)) }],
  derriere: X => [
    { nom: 'Sortir devant', texte: `${X.n(X.P)} contourne le filet et tente de la glisser lui-même.`, porteur: X.P, lecture: X.vsG(X.P), part: 0.65, classe: 'att', go: X.chance(X.P, 1.35, 0.65, { dit: `${X.n(X.P)} sort de derrière le filet` }) },
    { nom: `Trouver ${X.n(X.DT)} qui descend`, texte: `La passe au défenseur qui s'avance : dangereux, mais il a quitté sa pointe et ils lancent un peu plus pendant deux minutes.`, porteur: X.P, cible: X.DT, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.P), X.defEux, 0.5), classe: 'att', go: X.suite(X.chance(X.DT, 1.9, chanceDe(X.jeu(X.P), X.defEux, 0.5), { passeur: X.P, dit: `${X.n(X.P)} trouve ${X.n(X.DT)} qui descend` }), X.moins(1.1, 2)) }],
  degagement: X => [
    { nom: 'Par la vitre', texte: 'Le dégagement sûr : ils lancent un peu moins pendant deux minutes.', porteur: X.DD, lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.9, 2) },
    { nom: 'Relancer', texte: `${X.n(X.DJ)} garde la rondelle et relance ${X.n(X.T)} : une chance s'il réussit, mais le jeu reste dans ta zone et ils lancent un peu plus.`, porteur: X.DJ, cible: X.T, lecture: [[`${X.n(X.DJ)} · Jeu`, X.jeu(X.DJ)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.DJ), X.defEux, 0.45), classe: 'att', go: X.suite(X.chance(X.T, 1.7, chanceDe(X.jeu(X.DJ), X.defEux, 0.45), { passeur: X.DJ, dit: `${X.n(X.DJ)} relance ${X.n(X.T)}` }), X.moins(1.06, 2)) }],
  feinte: X => [
    { nom: 'Tirer', texte: `${X.n(X.T)}, seul devant ${X.n(X.G)}, tire vite.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', cout: 1, go: X.chance(X.T, 2.1, 0.5, { seul: true, dit: `${X.n(X.T)} seul devant le gardien, il tire` }) },
    { nom: 'Feinter', texte: `${X.n(X.T)} sort sa feinte : presque imparable si elle réussit, mais il faut la réussir.`, porteur: X.T, lecture: [[`${X.n(X.T)} · Jeu`, X.jeu(X.T)], [`${X.n(X.G)} · Arrêts`, X.arr]], part: chanceDe(X.jeu(X.T), X.arr, 0.35), classe: 'att', cout: 1, go: X.chance(X.T, 3.0, chanceDe(X.jeu(X.T), X.arr, 0.35), { seul: true, dit: `${X.n(X.T)} seul devant le gardien, il feinte` }) }],
  /* ---------- les cartes à conditions : une seule option, plus forte si la condition est remplie à cet arrêt ---------- */
  dosaumur: X => { const ok = X.d < 0 && X.per >= 2; return [{ nom: '', condition: { dit: 'tu tires de l\'arrière en 3e période', ok }, texte: `Une chance pour ${X.n(X.T)}${ok ? ', bien plus dangereuse : tout le banc pousse' : ''}.`, porteur: X.T, lecture: X.vsG(X.T), part: ok ? 0.75 : 0.5, classe: 'att', go: X.chance(X.T, ok ? 2.1 : 1.2, ok ? 0.75 : 0.5, { dit: `Le dos au mur : ${X.n(X.T)} décoche` }) }]; },
  fraiches: X => { const ok = jb(X.S, 'F')[X.u] >= 75; return [{ nom: '', condition: { dit: `le trio qui saute (ton ${ORD[X.u]}) a au moins 75 de jambes`, ok }, texte: ok ? 'Le trio vole : tu lances nettement plus pendant trois minutes.' : 'Le trio est lourd : tu lances à peine plus pendant trois minutes.', lecture: [[`ton ${ORD[X.u]} trio · jambes`, jb(X.S, 'F')[X.u]], ['il en faut', 75]], classe: 'jeu', go: X.plus(ok ? 1.3 : 1.04, 3) }]; },
  feu: X => { const m = X.marqueurs[0] || null, p = m || X.T; return [{ nom: '', condition: { dit: 'un joueur du trio qui saute a déjà marqué ce soir', ok: !!m }, texte: m ? `${X.n(p)} est en feu : la rondelle va à lui, et elle est dangereuse.` : `Personne du trio n'a marqué : une chance ordinaire pour ${X.n(p)}.`, porteur: p, lecture: X.vsG(p), part: m ? 0.75 : 0.55, classe: 'att', go: X.chance(p, m ? 2.2 : 1.2, m ? 0.75 : 0.55, { dit: `Le feu aux poudres : ${X.n(p)} redemande la rondelle` }) }]; },
  premiere: X => { const ok = !(X.S.jouePer[X.per] > 0); return [{ nom: '', condition: { dit: 'c\'est ta première carte pigée jouée de la période', ok }, texte: `Le jeu dessiné au tableau à l'entracte : une chance pour ${X.n(X.T)}${ok ? ', exécutée à la perfection' : ', mais ils l\'ont vue venir'}.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: ok ? 0.8 : 0.5, classe: 'att', go: X.chance(X.T, ok ? 1.8 : 1.15, ok ? 0.8 : 0.5, { passeur: X.P, dit: `Le jeu du tableau : ${X.n(X.P)} sert ${X.n(X.T)}` }) }]; },
  partisans: X => { const ok = X.M.local === X.c; return [{ nom: '', condition: { dit: 'tu joues à domicile', ok }, texte: ok ? 'La foule est debout : ils lancent nettement moins pendant quatre minutes.' : 'Sur la route, personne ne crie pour toi : ils lancent à peine moins.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.82 : 0.96, 4) }]; },
  couvercle: X => { const ok = X.d > 0 && X.per >= 2; return [{ nom: '', condition: { dit: 'tu mènes en 3e période', ok }, texte: ok ? 'On ferme la porte : ils lancent beaucoup moins pendant cinq minutes.' : 'Trop tôt pour fermer la porte : ils lancent à peine moins.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.75 : 0.96, 5) }]; },
  revanche: X => { const b = X.M.journal.buts[X.M.journal.buts.length - 1], ok = !!b && b.cote !== X.c; return [{ nom: '', condition: { dit: 'ils ont marqué le dernier but', ok }, texte: `La réponse de ${X.n(X.T)}${ok ? ', piqué au vif : une chance très dangereuse' : ' : une chance ordinaire'}.`, porteur: X.T, lecture: X.vsG(X.T), part: ok ? 0.75 : 0.5, classe: 'att', go: X.chance(X.T, ok ? 2.0 : 1.15, ok ? 0.75 : 0.5, { dit: `La revanche : ${X.n(X.T)} répond` }) }]; },
  quatrieme: X => { const s = jb(X.S, 'F'), ok = X.S.U.F[3].length > 0 && s[3] >= Math.max(s[0], s[1], s[2]); return [{ nom: '', condition: { dit: 'ton 4e trio est ton trio le plus frais', ok }, texte: ok ? 'Le 4e trio saute et brasse tout : tu lances plus et ils lancent moins, deux minutes.' : 'Le 4e trio n\'a pas plus de jambes que les autres : presque rien.', lecture: [['ton 4e trio · jambes', s[3]], ['ton trio le plus frais', Math.max(s[0], s[1], s[2])]], classe: 'jeu', vise: 'unite', go: X.suite(X.envoyer(3), X.plus(ok ? 1.2 : 1.03, 2), X.moins(ok ? 0.88 : 1, 2)) }]; },
  parfait: X => { const ok = X.M.pointage[X.o] === 0; return [{ nom: '', condition: { dit: 'ton gardien n\'a rien accordé ce soir', ok }, texte: ok ? `${X.n(X.S.G)} est dans sa bulle : pendant cinq minutes, le premier but qu'ils marquent, il le sort.` : `${X.n(X.S.G)} a déjà cédé : ils lancent à peine moins.`, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: ok ? 'vol' : 'ferme', go: ok ? X.bulle(5) : X.moins(0.96, 3) }]; },
  rouge: X => { const ok = X.t >= 50 && X.d <= 0 && X.d >= -1; return [{ nom: '', condition: { dit: 'égalité ou un but de retard dans les dix dernières minutes', ok }, texte: ok ? `Tout sur ton ${ORD[X.u1]} trio : deux chances, pour ${X.n(X.B1)} puis ${X.n(X.B2)}. Il en sort vidé.` : `Trop tôt : une seule chance pour ${X.n(X.B1)}, et ton ${ORD[X.u1]} trio en sort vidé quand même.`, porteur: X.B1, lecture: X.vsG(X.B1), part: 0.7, classe: 'att', cout: 2, unite: X.u1, go: X.suite(X.envoyer(X.u1), X.chance(X.B1, 1.8, 0.7, { dit: `Tout sur le rouge : ${X.n(X.B1)}` }), ok ? X.chance(X.B2, 1.8, 0.7, { dit: `Tout sur le rouge : ${X.n(X.B2)}`, sans: true }) : () => {}) }]; },
  // Les cartes que TU as choisies (de jeu, à condition, de badge, maudites), pas celles que tout club a d'office.
  mince: X => { const n = X.S.paquet.filter(y => CARTES[y.cle].sorte || DU_BADGE.has(y.cle)).length, ok = n <= 14; return [{ nom: '', condition: { dit: `ton paquet compte 14 cartes choisies ou moins (il en a ${n})`, ok }, texte: ok ? `Peu de jeux, mais sus par cœur : une chance dangereuse pour ${X.n(X.T)}.` : `Trop de jeux dans le cahier : une chance ordinaire pour ${X.n(X.T)}.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: ok ? 0.8 : 0.5, classe: 'att', go: X.chance(X.T, ok ? 1.9 : 1.15, ok ? 0.8 : 0.5, { passeur: X.P, dit: `Le jeu su par cœur : ${X.n(X.P)} sert ${X.n(X.T)}` }) }]; },
  durs: X => { const ok = (X.S.jouees.policier || 0) + (X.S.jouees.coin || 0) > 0; return [{ nom: '', condition: { dit: 'tu as déjà joué Le policier ou Aller dans le coin ce soir', ok }, texte: ok ? 'Ils ont compris le message : ils lancent nettement moins pendant quatre minutes.' : 'Personne n\'a encore eu peur : ils lancent à peine moins.', lecture: [['ton plus dur', X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.8 : 0.96, 4) }]; },
  cahier: X => { const n = Object.entries(X.S.jouees).filter(([k]) => CARTES[k].sorte === 'jeu').reduce((a, [, v]) => a + v, 0), ok = n >= 2; return [{ nom: '', condition: { dit: `tu as déjà joué deux cartes de jeu sur glace ce soir (${n})`, ok }, texte: ok ? `Le jeu se lit tout seul : ${X.n(X.P)} sert ${X.n(X.T)}, une chance très dangereuse.` : `Le cahier n'est pas encore rodé : une chance ordinaire pour ${X.n(X.T)}.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: ok ? 0.8 : 0.5, classe: 'att', go: X.chance(X.T, ok ? 2.0 : 1.15, ok ? 0.8 : 0.5, { passeur: X.P, dit: `Le cahier de jeux : ${X.n(X.P)} sert ${X.n(X.T)}` }) }]; },
  chimie: X => { const T0 = meilleursFinisseurs(tireursDeChimie(X.F))[0] || null, P0 = X.F.filter(p => p !== T0 && aLeBadge(p, 'passeur')).sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0] || null, ok = !!T0 && !!P0, T = T0 || X.T, P = ok ? P0 : X.P; return [{ nom: '', condition: { dit: `le trio qui saute (ton ${ORD[X.u]}) a un Sniper et un Passeur${ok ? ` (${X.n(T0)} et ${X.n(P0)})` : ''}`, ok }, texte: ok ? `${X.n(P)} et ${X.n(T)} se trouvent les yeux fermés : une chance très dangereuse pour ${X.n(T)}.` : `Pas de chimie dans ce trio : une chance ordinaire pour ${X.n(T)}.`, porteur: P, cible: T, lecture: X.vsG(T), part: ok ? 0.8 : 0.5, classe: 'att', go: X.chance(T, ok ? 2.1 : 1.15, ok ? 0.8 : 0.5, { passeur: P, dit: `La chimie : ${X.n(P)} trouve ${X.n(T)}` }) }]; },
  /* ---------- V35 vague 1 : cinq décisions ---------- */
  deviation: X => [
    { nom: 'Dévier', texte: `${X.n(X.T)} dévie le tir de la pointe au passage : dangereux, mais il faut toucher la rondelle.`, porteur: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.T), X.defEux, 0.4), classe: 'att', go: X.chance(X.T, 2.0, chanceDe(X.jeu(X.T), X.defEux, 0.4), { dit: `La déviation de ${X.n(X.T)} devant le filet` }) },
    { nom: 'Laisser filer', texte: `${X.n(X.T)} laisse passer : ${X.n(X.DT)} tire de la pointe, le gardien ne voit rien.`, porteur: X.DT, cible: X.T, lecture: X.vsG(X.DT), part: 0.7, classe: 'att', go: X.chance(X.DT, 1.3, 0.7, { dit: `${X.n(X.T)} laisse passer, ${X.n(X.DT)} tire` }) }],
  montee: X => [
    { nom: 'Monter', texte: `${X.n(X.DT)} s'avance dans l'enclave : une passe et une chance, mais il quitte sa pointe et ils lancent un peu plus, deux minutes.`, porteur: X.P, cible: X.DT, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.P), X.defEux, 0.45), classe: 'att', go: X.suite(X.chance(X.DT, 1.9, chanceDe(X.jeu(X.P), X.defEux, 0.45), { passeur: X.P, dit: `La montée de ${X.n(X.DT)} : ${X.n(X.P)} le trouve` }), X.moins(1.08, 2)) },
    { nom: 'Rester en pointe', texte: `${X.n(X.DT)} garde la ligne bleue : ils lancent un peu moins, deux minutes.`, porteur: X.DT, lecture: [[`${X.n(X.DT)} · Défense`, X.dfs(X.DT)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.9, 2) }],
  trafic: X => [
    { nom: 'Dans le trafic', texte: `${X.n(X.T)} tire au milieu des corps : le gardien ne voit rien, mais ça passe une fois sur trois.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.35, classe: 'att', go: X.chance(X.T, 2.3, 0.35, { dit: `${X.n(X.T)} tire dans le trafic` }) },
    { nom: 'Se dégager', texte: `${X.n(X.T)} se déplace pour un tir franc : plus sûr, moins surprenant.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.7, classe: 'att', go: X.chance(X.T, 1.3, 0.7, { dit: `${X.n(X.T)} se dégage et tire` }) }],
  relais: X => [
    { nom: 'Tirer sur la dernière', texte: `Trois passes rapides : ${X.n(X.T)} reçoit et tire sur réception.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.P), X.defEux, 0.55), classe: 'att', go: X.chance(X.T, 1.7, chanceDe(X.jeu(X.P), X.defEux, 0.55), { passeur: X.P, dit: `Le relais : ${X.n(X.P)} sert ${X.n(X.T)}` }) },
    { nom: 'Installer le jeu', texte: 'On garde la rondelle et on s\'installe : tu lances un peu plus pendant trois minutes.', porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.12, 3) }],
  surnombre: X => [
    { nom: 'Foncer au filet', texte: `Tout le trio fonce : ${X.n(X.T)} reçoit devant le gardien. Très dangereux, et ça coûte des jambes.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.P), X.defEux, 0.6), classe: 'att', cout: 1, go: X.chance(X.T, 2.0, chanceDe(X.jeu(X.P), X.defEux, 0.6), { passeur: X.P, dit: `Le surnombre : ${X.n(X.P)} sert ${X.n(X.T)} devant le filet` }) },
    { nom: 'Reculer', texte: 'On recule et on garde la rondelle : tu lances plus pendant trois minutes, sans risquer de jambes.', porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.15, 3) }],
  /* ---------- V35 vague 1 : cinq conditions ---------- */
  avance: X => { const ok = X.d >= 2; return [{ nom: '', condition: { dit: 'tu mènes par deux buts ou plus', ok }, texte: ok ? 'On tient le fort : ils lancent beaucoup moins pendant cinq minutes.' : 'L\'avance est mince : ils lancent à peine moins.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.76 : 0.96, 5) }]; },
  riposte: X => { const buts = X.M.journal.buts, encaisse = buts.length && buts[buts.length - 1].cote !== X.c && X.t - buts[buts.length - 1].instant < 3; return [{ nom: '', condition: { dit: 'tu viens d\'encaisser un but dans les trois dernières minutes', ok: encaisse }, texte: encaisse ? `${X.n(X.T)} veut répondre tout de suite : une chance très dangereuse.` : `Pas de but récent à venger : une chance ordinaire pour ${X.n(X.T)}.`, porteur: X.T, lecture: X.vsG(X.T), part: encaisse ? 0.75 : 0.5, classe: 'att', go: X.chance(X.T, encaisse ? 2.1 : 1.15, encaisse ? 0.75 : 0.5, { dit: `La riposte : ${X.n(X.T)} répond` }) }]; },
  muraille: X => { const arrets = X.M.journal.lancers.filter(l => l.cote !== X.c && !l.but).length, ok = arrets >= 15; return [{ nom: '', condition: { dit: `ton gardien a fait au moins 15 arrêts (${arrets})`, ok }, texte: ok ? `${X.n(X.S.G)} est impénétrable : quatre minutes dans sa bulle.` : `${X.n(X.S.G)} n'a pas assez été mis à l'épreuve : ils lancent à peine moins.`, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['arrêts ce soir', arrets]], classe: ok ? 'vol' : 'ferme', go: ok ? X.bulle(4) : X.moins(0.96, 3) }]; },
  egal: X => { const ok = X.d === 0 && X.per >= 1; return [{ nom: '', condition: { dit: 'c\'est égal en 2e ou en 3e période', ok }, texte: ok ? 'Match serré : tout le monde pousse, tu lances nettement plus pendant trois minutes.' : 'L\'écart ou la période dilue l\'urgence : tu lances à peine plus.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(ok ? 1.25 : 1.04, 3) }]; },
  vitesse: X => { const man = X.F.find(p => aLeBadge(p, 'manieur')) || null, ok = man && palierPorte(man, { badges: ['manieur'] }) >= 3, T = man || X.T; return [{ nom: '', condition: { dit: `le trio qui saute a un manieur Or ou mieux${man ? ` (${X.n(man)})` : ''}`, ok }, texte: ok ? `${X.n(T)} brûle tout le monde de vitesse : une chance très dangereuse.` : `Pas assez de vitesse dans ce trio : une chance ordinaire pour ${X.n(T)}.`, porteur: T, lecture: X.vsG(T), part: ok ? 0.8 : 0.5, classe: 'att', go: X.chance(T, ok ? 2.1 : 1.15, ok ? 0.8 : 0.5, { dit: `La vitesse : ${X.n(T)} brûle sa couverture` }) }]; },
  /* ---------- V35 vague 2 : huit décisions ---------- */
  passerouge: X => [
    { nom: 'Échappée', texte: `${X.n(X.DD)} lance la longue passe : ${X.n(X.T)} part seul.`, porteur: X.DD, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.DD), X.defEux, 0.4), classe: 'att', go: X.chance(X.T, 2.2, chanceDe(X.jeu(X.DD), X.defEux, 0.4), { seul: true, passeur: X.DD, dit: `La passe de la ligne rouge : ${X.n(X.DD)} lance ${X.n(X.T)}` }) },
    { nom: 'Dégagement', texte: `${X.n(X.DD)} dégage la rondelle au fond : ils lancent un peu moins, deux minutes.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Défense`, X.dfs(X.DD)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.92, 2) }],
  remise: X => [
    { nom: 'Remettre', texte: `${X.n(X.S.G)} remet à ${X.n(X.DD)} : une sortie rapide, tu lances plus pendant deux minutes.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Jeu`, X.jeu(X.DD)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.15, 2) },
    { nom: 'Geler', texte: `${X.n(X.S.G)} gèle la rondelle : une mise en jeu dans ta zone, mais un repos.`, porteur: X.S.G, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.94, 1.5) }],
  rebond: X => [
    { nom: 'Tirer', texte: `${X.n(X.T)} saute sur le rebond : il tire de près.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.55, classe: 'att', go: X.chance(X.T, 1.8, 0.55, { dit: `Le rebond : ${X.n(X.T)} tire de près` }) },
    { nom: 'Remettre', texte: `${X.n(X.T)} remet à ${X.n(X.P)} pour un tir franc.`, porteur: X.T, cible: X.P, lecture: X.vsG(X.P), part: 0.7, classe: 'att', go: X.chance(X.P, 1.4, 0.7, { passeur: X.T, dit: `Le rebond : ${X.n(X.T)} remet à ${X.n(X.P)}` }) }],
  changvol: X => [
    { nom: 'Sauter', texte: `Ton trio frais saute sur eux : leur trio enfermé s'use. Ils lancent moins, trois minutes.`, lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', vise: 'unite', go: X.suite(X.moins(0.82, 3), X.envoyer(0)) },
    { nom: 'Attendre le sifflet', texte: 'Ton trio attend : pas de risque de punition, mais pas de pression non plus.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', vise: 'unite', go: X.moins(0.95, 1.5) }],
  geler: X => [
    { nom: 'Geler', texte: `${X.n(X.S.G)} gèle la rondelle : un répit, une mise en jeu dans ta zone.`, porteur: X.S.G, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.9, 1.5) },
    { nom: 'Relancer', texte: `${X.n(X.DD)} relance vite : tu lances plus pendant deux minutes.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Jeu`, X.jeu(X.DD)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.12, 2) }],
  cinqtrois: X => [
    { nom: 'Ton meilleur trio', texte: `Cinq contre trois : ${X.n(X.B1)} et ${X.n(X.B2)} ensemble. Une chance très dangereuse.`, porteur: X.P, cible: X.B1, lecture: X.vsG(X.B1), part: 0.75, classe: 'att', go: X.chance(X.B1, 2.3, 0.75, { passeur: X.P, dit: `Le cinq contre trois : ${X.n(X.P)} sert ${X.n(X.B1)}` }) },
    { nom: 'Tes deux tireurs', texte: `${X.n(X.T)} et ${X.n(X.DT)} de chaque côté, ${X.n(X.P)} au centre : tu lances nettement plus, ils lancent beaucoup moins, quatre minutes.`, porteur: X.P, lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.suite(X.plus(1.3, 4), X.moins(0.75, 4)) }],
  tirdesq: X => [
    { nom: 'Tirer vite', texte: `${X.n(X.T)} tire avant que leur gardien se replace : dangereux, mais c'est vite.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.4, classe: 'att', go: X.chance(X.T, 2.2, 0.4, { dit: `${X.n(X.T)} tire sur le gardien en déséquilibre` }) },
    { nom: 'Attendre', texte: `${X.n(X.T)} attend et se place : un tir plus sûr, moins surprenant.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.65, classe: 'att', go: X.chance(X.T, 1.3, 0.65, { dit: `${X.n(X.T)} attend et tire` }) }],
  jeubande: X => [
    { nom: 'Sortir la rondelle', texte: `${X.n(X.R)} gagne la bande : ${X.n(X.P)} récupère et lance le jeu.`, porteur: X.R, cible: X.P, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], part: chanceDe(X.rob(X.R), X.defEux, 0.55), classe: 'att', go: X.chance(X.T, 1.5, chanceDe(X.rob(X.R), X.defEux, 0.55), { passeur: X.P, dit: `Le jeu de la bande : ${X.n(X.R)} sort la rondelle` }) },
    { nom: 'Rester', texte: `${X.n(X.R)} reste le long de la bande et use leur trio : ils lancent moins, trois minutes.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'rob', go: X.moins(0.88, 3) }],
  /* ---------- V35 vague 2 : quatre conditions de triche et trois conditions ---------- */
  plonger: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.6); return [{ nom: '', condition: { dit: `${X.n(X.R)} tombe à la moindre accroche`, ok: true }, texte: `${X.n(X.R)} s'effondre : une mineure à eux, s'il n'est pas vu.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'rob', go: X.mesure(q, X.mineureEux(X.R), X.R) }]; },
  misetrichee: X => { const ok = X.F.length >= 3; return [{ nom: '', condition: { dit: 'ton trio est complet au cercle', ok }, texte: 'Ton centre part avant la rondelle : la mise gagnée. Chassé du cercle, c\'est son ailier moins bon qui y va.', lecture: [['ton jeu', X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', prix: 'son ailier va au cercle', vise: 'unite', go: X.mesure(ok ? 0.3 : 0.55, X.plus(1.2, 2), X.P, X.plus(0.95, 2)) }]; },
  lob: X => [
    { nom: 'Lober', texte: 'Un tir haut de loin vers leur filet : un mauvais bond, rarement, et un changement sûr.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur gardien', X.arr]], part: 0.15, classe: 'att', go: X.suite(X.chance(X.T, 2.5, 0.15, { dit: 'Le lob de la ligne rouge : un mauvais bond' }), X.envoyer(0)) },
    { nom: 'Installer', texte: 'On garde la rondelle et on change tranquillement.', classe: 'jeu', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], vise: 'unite', go: X.suite(X.moins(0.95, 1), X.envoyer(0)) }],
  passdos: X => [
    { nom: 'Passer', texte: `${X.n(X.P)} passe dans le dos de leur défenseur : ${X.n(X.T)} reçoit seul.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.P), X.defEux, 0.4), classe: 'att', go: X.chance(X.T, 2.1, chanceDe(X.jeu(X.P), X.defEux, 0.4), { passeur: X.P, dit: `La passe dans le dos : ${X.n(X.P)} trouve ${X.n(X.T)}` }) },
    { nom: 'Garder', texte: `${X.n(X.P)} garde la rondelle : pas de risque de revirement.`, porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.08, 2) }],
  replique: X => { const buts = X.M.journal.buts, encaisse = buts.length && buts[buts.length - 1].cote !== X.c && X.t - buts[buts.length - 1].instant < 1; return [{ nom: '', condition: { dit: 'tu viens d\'encaisser un but dans la dernière minute', ok: encaisse }, texte: encaisse ? `La réplique immédiate : ${X.n(X.T)} reçoit une passe et fonce. Très dangereuse.` : `Pas de but récent : une chance ordinaire pour ${X.n(X.T)}.`, porteur: X.T, lecture: X.vsG(X.T), part: encaisse ? 0.8 : 0.5, classe: 'att', go: X.chance(X.T, encaisse ? 2.3 : 1.15, encaisse ? 0.8 : 0.5, { dit: `La réplique : ${X.n(X.T)} répond en trente secondes` }) }]; },
  sortcachot: X => { const puns = X.M.journal.punitions.filter(p => p.cote !== X.c).length, ok = puns > 0; return [{ nom: '', condition: { dit: `l'adversaire a eu au moins une punition ce match (${puns})`, ok }, texte: ok ? `Ton joueur sort du cachot lancé : une échappée dangereuse.` : 'Pas de punition chez eux : une chance ordinaire.', porteur: X.T, lecture: X.vsG(X.T), part: ok ? 0.75 : 0.45, classe: 'att', go: X.chance(X.T, ok ? 2.0 : 1.15, ok ? 0.75 : 0.45, { seul: ok, dit: `${X.n(X.T)} sort du cachot` }) }]; },
  butdesav: X => { const ck = X.F.find(p => aLeBadge(p, 'checker') || aLeBadge(p, 'deuxsens')) || null, ok = !!ck, T = ck || X.T; return [{ nom: '', condition: { dit: `ton trio a un Checker ou un Deux-sens${ck ? ` (${X.n(ck)})` : ''}`, ok }, texte: ok ? `${X.n(T)} vole la rondelle à court d'un homme et part en échappée.` : `Pas le bon profil : une chance ordinaire pour ${X.n(T)}.`, porteur: T, lecture: X.vsG(T), part: ok ? 0.7 : 0.4, classe: 'att', go: X.chance(T, ok ? 2.1 : 1.15, ok ? 0.7 : 0.4, { seul: ok, dit: `Le but en désavantage : ${X.n(T)}` }) }]; },
  /* ---------- V35 vague 3 : onze décisions ---------- */
  retardement: X => [
    { nom: 'Retirer le gardien', texte: `Six contre cinq : ${X.n(X.B1)} reçoit devant le filet. Très dangereux, mais le filet est vide.`, porteur: X.P, cible: X.B1, lecture: X.vsG(X.B1), part: 0.65, classe: 'att', go: X.suite(X.chance(X.B1, 2.1, 0.65, { passeur: X.P, dit: `Le gardien retiré : ${X.n(X.P)} sert ${X.n(X.B1)}` }), X.plus(1.1, 1)) },
    { nom: 'Garder le gardien', texte: 'On garde le filet couvert : tu lances un peu plus en attendant le sifflet.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', vise: 'unite', go: X.plus(1.18, 2) }],
  deuxvag: X => [
    { nom: 'Monter', texte: `${X.n(X.DT)} suit l'attaque : ${X.n(X.T)} reçoit une passe de plus, mais il quitte sa ligne bleue et ils lancent un peu plus, deux minutes.`, porteur: X.DT, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.DT), X.defEux, 0.45), classe: 'att', go: X.suite(X.chance(X.T, 1.8, chanceDe(X.jeu(X.DT), X.defEux, 0.45), { passeur: X.DT, dit: `La deuxième vague : ${X.n(X.DT)} trouve ${X.n(X.T)}` }), X.moins(1.1, 2)) },
    { nom: 'Rester', texte: `${X.n(X.DT)} garde la ligne bleue : ils lancent un peu moins, deux minutes.`, porteur: X.DT, lecture: [[`${X.n(X.DT)} · Défense`, X.dfs(X.DT)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.92, 2) }],
  tirpatins: X => [
    { nom: 'Viser les patins', texte: `${X.n(X.T)} tire bas : un rebond devant le filet, et tout le monde saute dessus.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.35, classe: 'att', go: X.chance(X.T, 2.0, 0.35, { dit: `${X.n(X.T)} tire dans les patins` }) },
    { nom: 'Tirer au filet', texte: `${X.n(X.T)} tire normalement : plus sûr, moins surprenant.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.6, classe: 'att', go: X.chance(X.T, 1.3, 0.6, { dit: `${X.n(X.T)} tire au filet` }) }],
  entrejamb: X => [
    { nom: 'Entre les jambières', texte: `${X.n(X.T)} vise le cinq : dangereux de près, risqué de loin.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.45, classe: 'att', go: X.chance(X.T, 2.0, 0.45, { dit: `${X.n(X.T)} vise entre les jambières` }) },
    { nom: 'Lever la rondelle', texte: `${X.n(X.T)} lève la rondelle : un tir plus sûr, coins hauts.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.65, classe: 'att', go: X.chance(X.T, 1.3, 0.65, { dit: `${X.n(X.T)} lève la rondelle` }) }],
  spinorama: X => { const man = X.F.find(p => aLeBadge(p, 'manieur')) || null, ok = man && palierPorte(man, { badges: ['manieur'] }) >= 3, T = man || X.T; return [
    { nom: 'Pirouetter', texte: ok ? `${X.n(T)} pivote et surprend leur gardien de côté : très dangereux.` : `${X.n(T)} tente le mouvement : il manque de mains pour le réussir souvent.`, porteur: T, lecture: X.vsG(T), part: ok ? 0.6 : 0.3, classe: 'att', go: X.chance(T, ok ? 2.2 : 1.5, ok ? 0.6 : 0.3, { dit: `La spinorama de ${X.n(T)}` }) },
    { nom: 'Tirer', texte: `${X.n(T)} tire normalement : sûr et franc.`, porteur: T, lecture: X.vsG(T), part: 0.6, classe: 'att', go: X.chance(T, 1.3, 0.6, { dit: `${X.n(T)} tire` }) }]; },
  rabattue: X => [
    { nom: 'Sortir vite', texte: `${X.n(X.DD)} rabat la rondelle et lance la sortie : tu lances un peu plus, deux minutes.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Jeu`, X.jeu(X.DD)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.15, 2) },
    { nom: 'Dégager', texte: `${X.n(X.DD)} dégage au fond : ils lancent un peu moins, une minute.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Défense`, X.dfs(X.DD)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.94, 1) }],
  coincer: X => [
    { nom: 'Coincer', texte: `${X.n(X.R)} coince la rondelle : le sifflet, un changement de trio.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'rob', go: X.suite(X.moins(0.9, 1), X.envoyer(0)) },
    { nom: 'Garder le jeu', texte: `${X.n(X.R)} garde la rondelle et pousse : tu lances un peu plus, une minute.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.06, 1.5) }],
  aveugle: X => [
    { nom: 'La passe aveugle', texte: `${X.n(X.P)} passe sans regarder vers l'enclave : ${X.n(X.T)} est là, grosse chance.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.P), X.defEux, 0.35), classe: 'att', go: X.chance(X.T, 2.3, chanceDe(X.jeu(X.P), X.defEux, 0.35), { passeur: X.P, dit: `La passe aveugle : ${X.n(X.P)} trouve ${X.n(X.T)}` }) },
    { nom: 'Passe sûre', texte: `${X.n(X.P)} cherche des yeux : une passe sûre, un tir de loin.`, porteur: X.P, cible: X.T, lecture: X.vsG(X.T), part: 0.6, classe: 'att', go: X.chance(X.T, 1.3, 0.6, { passeur: X.P, dit: `${X.n(X.P)} trouve ${X.n(X.T)} de loin` }) }],
  passbande: X => [
    { nom: 'Par la bande', texte: 'La sortie de zone par la bande : sûre, tu lances un peu plus.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'jeu', vise: 'unite', go: X.plus(1.08, 2) },
    { nom: 'Porter la rondelle', texte: `${X.n(X.DD)} porte la rondelle : plus risqué, mais plus payant.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Jeu`, X.jeu(X.DD)], ['leur défense', X.defEux]], part: chanceDe(X.jeu(X.DD), X.defEux, 0.5), classe: 'att', go: X.chance(X.T, 1.6, chanceDe(X.jeu(X.DD), X.defEux, 0.5), { passeur: X.DD, dit: `${X.n(X.DD)} porte et sert ${X.n(X.T)}` }) }],
  proteger: X => [
    { nom: 'Protéger', texte: `${X.n(X.R)} garde la rondelle le long de la bande : leur trio s'use. Ils lancent moins, trois minutes.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'rob', go: X.moins(0.85, 3) },
    { nom: 'Passer', texte: `${X.n(X.R)} remet à ${X.n(X.P)} : tu lances un peu plus, deux minutes.`, porteur: X.R, cible: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.1, 2) }],
  feintetir: X => [
    { nom: 'Passer', texte: `${X.n(X.DT)} arme et ne tire pas : leur défenseur se couche, ${X.n(X.T)} reçoit.`, porteur: X.DT, cible: X.T, lecture: X.vsG(X.T), part: chanceDe(X.jeu(X.DT), X.defEux, 0.5), classe: 'att', go: X.chance(X.T, 1.9, chanceDe(X.jeu(X.DT), X.defEux, 0.5), { passeur: X.DT, dit: `La feinte : ${X.n(X.DT)} sert ${X.n(X.T)}` }) },
    { nom: 'Tirer', texte: `${X.n(X.DT)} tire de la pointe : un tir franc depuis la ligne bleue.`, porteur: X.DT, lecture: X.vsG(X.DT), part: 0.6, classe: 'att', go: X.chance(X.DT, 1.4, 0.6, { dit: `${X.n(X.DT)} tire de la pointe` }) }],
  /* ---------- V35 vague 3 : quatre conditions ---------- */
  michigan: X => { const man = X.F.find(p => aLeBadge(p, 'manieur')) || null, ok = man && palierPorte(man, { badges: ['manieur'] }) >= 4, T = man || X.T; return [{ nom: '', condition: { dit: `le trio a un manieur Platine${man ? ` (${X.n(man)})` : ''}`, ok }, texte: ok ? `${X.n(T)} soulève la rondelle derrière le filet et la dépose par-dessus : le Michigan.` : `Pas assez de mains pour le Michigan : une chance ordinaire pour ${X.n(T)}.`, porteur: T, lecture: X.vsG(T), part: ok ? 0.8 : 0.4, classe: 'att', go: X.chance(T, ok ? 2.5 : 1.15, ok ? 0.8 : 0.4, { dit: `Le Michigan de ${X.n(T)}` }) }]; },
  coupatin: X => { const p = chanceDe(X.tir(X.T), X.arr, 0.5); return [{ nom: '', condition: { dit: `la rondelle rentre sur un patin : ${Math.round(p * 100)} % de chance que la reprise confirme`, ok: true }, texte: `${X.n(X.T)} pousse la rondelle du patin : elle rentre (${Math.round(p * 100)} %). La reprise peut l'annuler (${Math.round((1 - p) * 100)} %).`, porteur: X.T, lecture: X.vsG(X.T), part: p, classe: 'att', go: X.chance(X.T, 1.8, p, { dit: `Le coup de patin de ${X.n(X.T)}` }) }]; },
  bonecart: X => { const ok = X.defMoi > X.attEux; return [{ nom: '', condition: { dit: `ta défense est meilleure que leur attaque`, ok }, texte: ok ? 'Ta paire garde l\'écart juste : leur entrée de zone tombe à plat. Ils lancent beaucoup moins.' : 'L\'écart est mince : ils lancent à peine moins.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.78 : 0.95, 3) }]; },
  contrebloc: X => { const ok = aLeBadge(X.DD, 'defensif') || aLeBadge(X.DD, 'physique'), T = X.DD; return [{ nom: '', condition: { dit: `ton meilleur défenseur défensif a le badge Défensif ou Physique${ok ? ` (${X.n(T)})` : ''}`, ok }, texte: ok ? `${X.n(T)} bloque le tir et repart en échappée.` : `Le tir est bloqué, mais personne ne repart vite : une chance ordinaire.`, porteur: T, lecture: X.vsG(T), part: ok ? 0.65 : 0.4, classe: 'att', go: X.chance(T, ok ? 2.0 : 1.15, ok ? 0.65 : 0.4, { seul: ok, dit: `La contre-attaque : ${X.n(T)} bloque et repart` }) }]; },
  /* ---------- V35 vague 5 : quatre cartes à époque ---------- */
  lucarne: X => { const lire = chanceDe(X.tir(X.T), X.arr, 0.45); return [
    { nom: 'Viser la lucarne', texte: `${X.n(X.T)} vise la lucarne : ${lire > 0.5 ? 'le coin semble ouvert' : 'c\'est risqué, leur gardien est bien placé'}.`, porteur: X.T, lecture: X.vsG(X.T), part: lire, classe: 'att', go: X.chance(X.T, 2.2, lire, { dit: `${X.n(X.T)} vise la lucarne` }) },
    { nom: 'Tirer bas', texte: `${X.n(X.T)} vise les jambières : un tir plus sûr.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.55, classe: 'att', go: X.chance(X.T, 1.3, 0.55, { dit: `${X.n(X.T)} tire bas` }) }]; },
  degvitre: X => { const avt = X.anChef < 2005; return [
    { nom: 'Par-dessus la vitre', texte: avt ? `Avant 2005 : un sifflet et un repos. Ils lancent moins, deux minutes.` : `Après 2005 : un retard de jeu, ils te le font payer. Ils lancent plus, deux minutes.`, lecture: [['ton entraîneur', X.ep(X.anChef)], ['la règle', avt ? 'repos' : 'mineure']], classe: avt ? 'ferme' : 'coin', vise: 'unite', go: avt ? X.moins(0.85, 2) : X.moins(1.15, 2) },
    { nom: 'Dégager au fond', texte: 'Le dégagement au fond de la zone : un répit, sans risque.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', vise: 'unite', go: X.moins(0.92, 1) }]; },
  deuxlignes: X => { const ok = X.anChef >= 2005; return [
    { nom: ok ? 'La longue passe' : 'Passer quand même', texte: ok ? `${X.n(X.P)} lance la longue passe : ${X.n(X.T)} part en échappée.` : 'Avant 2005, la passe de deux lignes est un hors-jeu : le sifflet donne une pause.', porteur: ok ? X.P : null, cible: ok ? X.T : null, lecture: ok ? X.vsG(X.T) : [['la règle', 'avant 2005 · hors-jeu']], part: ok ? 0.65 : null, classe: ok ? 'att' : 'ferme', go: ok ? X.chance(X.T, 2.0, 0.65, { seul: true, passeur: X.P, dit: `La passe de deux lignes` }) : X.moins(0.9, 1.5) },
    { nom: ok ? 'Garder la rondelle' : 'Jouer court', texte: `${X.n(X.P)} joue court : tu lances un peu plus, deux minutes.`, porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.08, 2) }]; },
  troistrois: X => { const ok = X.anChef >= 2015 && X.prolong; return [{ nom: '', condition: { dit: `prolongation à trois contre trois (${X.anChef >= 2015 ? '3c3 en vigueur' : 'pas encore le 3c3'}${X.prolong ? '' : ', pas en prolongation'})`, ok }, texte: ok ? `Trois contre trois : ${X.n(X.T)} et ${X.n(X.P)} ont toute la glace pour la chance parfaite.` : 'Les conditions ne sont pas réunies : une chance ordinaire.', porteur: X.T, cible: ok ? X.P : null, lecture: ok ? X.vsG(X.T) : [[`${X.n(X.T)} · Tir`, X.tir(X.T)], [`${X.n(X.G)} · Arrêts`, X.arr]], part: ok ? 0.75 : 0.4, classe: 'att', go: X.chance(X.T, ok ? 2.3 : 1.15, ok ? 0.75 : 0.4, { passeur: ok ? X.P : null, dit: ok ? `Le trois contre trois` : null }) }]; },
  /* Passe 16 · V35 vague 7 : résolutions des coups qui brisent les règles (famille 12). */
  fausseblessure: X => { const q = 1 - chanceDe(X.defMoi, X.attEux, 0.55); return [
    { nom: 'Faire semblant', texte: 'Ton gardien s\'effondre : l\'arbitre siffle, ils perdent leur élan.', lecture: [['ton gardien', X.arrMoi], ['leur attaque', X.attEux]], classe: 'filet', go: X.mesure(q, X.moins(0.8, 1.5)) },
    { nom: 'Rester debout', texte: 'Ton gardien reste solide, pas de risque.', lecture: [['ton gardien', X.arrMoi]], classe: 'filet', go: X.suite() }]; },
  filetdecroche: X => { const q = 1 - chanceDe(X.defMoi, X.attEux, 0.5); return [
    { nom: 'Décrocher le filet', texte: 'Ton défenseur pousse le poteau : le jeu s\'arrête net.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.mesure(q, X.moins(0.8, 1), X.DD) },
    { nom: 'Tenir la ligne', texte: 'Ta défense tient sans tricher.', lecture: [['ta défense', X.defMoi]], classe: 'ferme', vise: 'unite', go: X.moins(0.93, 1) }]; },
  sixpouces: X => { const q = 1 - chanceDe(X.rob(X.R), X.attEux, 0.55); return [
    { nom: 'Le coup vicieux', texte: `${X.n(X.R)} frappe après le sifflet : ils lancent moins, deux minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'dur', go: X.mesure(q, X.moins(0.75, 2), X.R) },
    { nom: 'Rester propre', texte: `${X.n(X.R)} se retient, le match continue.`, porteur: X.R, classe: 'ferme', go: X.suite() }]; },
  instigateur: X => [
    { nom: 'Provoquer', texte: `${X.n(X.R)} cherche leur meilleur : ils reculent et lancent moins, trois minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'policier', go: X.moins(0.7, 3) },
    { nom: 'Garder la tête froide', texte: `${X.n(X.R)} reste sur le banc, pas de bagarre.`, porteur: X.R, classe: 'ferme', go: X.suite() }],
  gardiensorti: X => { const p = chanceDe(X.tir(X.T), X.defEux, 0.45); return [
    { nom: 'Sortir le gardien', texte: `Tu retires ton gardien : un attaquant de plus, une chance pour ${X.n(X.T)}.`, lecture: [[`${X.n(X.T)} · Tir`, X.tir(X.T)], ['leur défense', X.defEux]], part: p, classe: 'att', go: X.chance(X.T, 2.0, p, { dit: 'Gardien sorti' }) },
    { nom: 'Garder le gardien', texte: 'Ton gardien reste devant son filet.', lecture: [['ton gardien', X.arrMoi]], classe: 'filet', go: X.suite() }]; },
  coupblesse: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.4); return [
    { nom: 'Cibler le blessé', texte: `${X.n(X.R)} vise leur joueur amoché : ils lancent beaucoup moins, trois minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.mesure(q, X.moins(0.65, 3), X.R) },
    { nom: 'Jouer franc', texte: `${X.n(X.R)} joue le corps au franc jeu.`, porteur: X.R, classe: 'dur', go: X.moins(0.92, 1) }]; },
  butasirene: X => { const ok = X.d < 0; if (!ok) return { raison: `se joue quand tu tires de l'arrière (écart ${X.d})` }; return [{ nom: '', condition: { dit: `tirer de l'arrière (écart ${X.d})`, ok }, texte: `Dernière seconde : ${X.n(X.T)} lance de loin.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.3, classe: 'att', go: X.chance(X.T, 2.5, 0.3, { dit: 'But à la sirène' }) }]; },
  tirpenalite: X => { const p = chanceDe(X.tir(X.T), X.defEux, 0.45); const ok = p > 0.4; return [{ nom: '', condition: { dit: `${X.n(X.T)} domine leur défense : l'arbitre accorde le tir`, ok }, texte: ok ? `${X.n(X.T)} s'avance seul pour le tir de pénalité.` : 'L\'arbitre laisse jouer.', porteur: X.T, lecture: ok ? X.vsG(X.T) : [[`${X.n(X.T)} · Tir`, X.tir(X.T)]], part: ok ? 0.55 : 0.35, classe: 'att', go: X.chance(X.T, ok ? 2.0 : 1.0, ok ? 0.55 : 0.35, { seul: ok, dit: ok ? 'Tir de pénalité' : null }) }]; },
  /* Passe 17 · V35 vague 8 : douze résolutions (famille 12 suite). */
  mesurepalette: X => [{ nom: '', condition: { dit: 'tu demandes la mesure de leur palette', ok: true }, texte: 'Illégale, la mineure est à eux et l\'avantage à toi. Légale, c\'est toi qui écopes.', porteur: X.R, lecture: [['leur meilleur tireur', X.n(X.vedette)], ['fin de match', `écart ${X.d}`]], classe: 'dur', vuDit: 'Leur palette est légale', go: X.mesure(REGLE.PALETTE_LEGALE, X.mineureEux(null)) }],
  coupquiblesse: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.35); return [
    { nom: 'Le coup vicieux', texte: `${X.n(X.R)} cogne leur vedette : ils lancent beaucoup moins, cinq minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.mesure(q, X.moins(0.6, 5), X.R) },
    { nom: 'Reculer', texte: `${X.n(X.R)} garde ses poings dans ses gants.`, porteur: X.R, classe: 'dur', go: X.suite() }]; },
  messagerech: X => [
    { nom: 'Envoyer le message', texte: `${X.n(X.R)} plaque fort dès l'échauffement : le message passe, ils lancent moins trois minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', vise: 'club', go: X.moins(0.85, 3) },
    { nom: 'Rester tranquille', texte: 'Ton dur attend la première mise en jeu.', porteur: X.R, classe: 'dur', go: X.suite() }],
  sixquatre: X => { const ok = X.d < 0 && X.per >= 2; if (!ok) return { raison: `se joue quand tu tires de l'arrière en 3e période (écart ${X.d}, période ${X.per + 1})` }; return [{ nom: '', condition: { dit: `tirer de l'arrière en fin de match (écart ${X.d}, période ${X.per + 1})`, ok }, texte: `Gardien sorti, six contre quatre : ${X.n(X.T)} a un boulevard.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.4, classe: 'att', go: X.chance(X.T, 2.5, 0.4, { dit: 'Six contre quatre' }) }]; },
  tropjoueurs: X => { const q = 1 - chanceDe(X.jeu(X.P), X.defEux, 0.35); return [
    { nom: 'Le piège', texte: 'Tu envoies un joueur de trop exprès : leur jeu hésite, ils lancent beaucoup moins deux minutes.', porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'ferme', vise: 'club', go: X.mesure(q, X.moins(0.75, 2)) },
    { nom: 'Changer normalement', texte: 'Tu fais un changement propre.', classe: 'ferme', go: X.suite() }]; },
  defpenalite: X => { const p = chanceDe(X.dfs(X.DD), X.arr, 0.3); return [
    { nom: 'Envoyer le défenseur', texte: `${X.n(X.DD)} s'avance pour le tir de pénalité : ${p > 0.3 ? 'il a un tir' : 'c\'est risqué'}.`, porteur: X.DD, lecture: [[`${X.n(X.DD)} · Défense`, X.dfs(X.DD)], ['leur gardien', X.arr]], part: p, classe: 'att', go: X.chance(X.DD, 1.8, p, { seul: true, dit: 'Défenseur au tir' }) },
    { nom: 'Envoyer l\'attaquant', texte: `${X.n(X.T)} prend le tir comme d'habitude.`, porteur: X.T, lecture: X.vsG(X.T), part: chanceDe(X.tir(X.T), X.arr, 0.45), classe: 'att', go: X.chance(X.T, 1.5, chanceDe(X.tir(X.T), X.arr, 0.45), { seul: true, dit: 'Tir de pénalité' }) }]; },
  changdegag: X => { const q = 1 - chanceDe(X.jeu(X.P), X.defEux, 0.5); return [
    { nom: 'Le changement rapide', texte: `Malgré le dégagement refusé, ${X.n(X.P)} saute sur la glace : des jambes fraîches.`, porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'ferme', go: X.mesure(q, X.plus(1.1, 2), X.P) },
    { nom: 'Garder le trio', texte: 'Tu laisses ton trio finir sa présence.', classe: 'ferme', go: X.suite() }]; },
  tirprovoque: X => { const q = 1 - chanceDe(X.tir(X.T), X.defEux, 0.55); return [
    { nom: 'Provoquer le tir', texte: `${X.n(X.T)} se laisse tomber en échappée : un tir de pénalité.`, porteur: X.T, lecture: X.vsG(X.T), classe: 'att', go: X.mesure(q, X.chance(X.T, 1.8, 0.6, { seul: true, dit: 'Tir de pénalité provoqué' }), X.T) },
    { nom: 'Jouer la rondelle', texte: `${X.n(X.T)} cherche le jeu en zone.`, porteur: X.T, classe: 'att', go: X.chance(X.T, 1.0, 0.35) }]; },
  gardtemps: X => { const q = 1 - chanceDe(X.arrMoi, X.attEux, 0.6); return [
    { nom: 'Prendre son temps', texte: 'Ton gardien traîne avant la mise en jeu : ton trio reprend son souffle.', lecture: [['ton gardien', X.arrMoi], ['leur attaque', X.attEux]], classe: 'filet', go: X.mesure(q, X.plus(1.08, 2)) },
    { nom: 'Jouer vite', texte: 'Ton gardien remet la rondelle tout de suite.', classe: 'filet', go: X.suite() }]; },
  coudetete: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.3); return [
    { nom: 'Le coude levé', texte: `${X.n(X.R)} lève le coude : ils lancent beaucoup moins, cinq minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.mesure(q, X.moins(0.6, 5), X.R) },
    { nom: 'Garder les coudes bas', texte: `${X.n(X.R)} joue proprement.`, porteur: X.R, classe: 'dur', go: X.moins(0.92, 1) }]; },
  coupmains: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.45); return [
    { nom: 'Frapper les mains', texte: `${X.n(X.R)} frappe les mains du porteur : leur sniper perd sa touche.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.mesure(q, X.moins(0.8, 2), X.R) },
    { nom: 'Couper la ligne de passe', texte: `${X.n(X.R)} se place devant.`, porteur: X.R, classe: 'dur', go: X.moins(0.92, 1) }]; },
  harponnage: X => { const q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.4); return [
    { nom: 'Le harpon', texte: `${X.n(X.R)} glisse son bâton dans les jambes : ils lancent moins, deux minutes.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.mesure(q, X.moins(0.7, 2), X.R) },
    { nom: 'Patiner', texte: `${X.n(X.R)} revient en patinant.`, porteur: X.R, classe: 'dur', go: X.moins(0.95, 1) }]; },
  /* V35 vague 9 : familles 13 à 16. */
  gardienmarque: X => { const p = chanceDe(X.arrMoi, X.defEux, 0.3); return [
    { nom: 'La longue remise', texte: `${X.n(X.S.G)} fait une longue remise : ${X.n(X.T)} part avec la rondelle, s'il la reçoit.`, porteur: X.S.G, cible: X.T, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur défense', X.defEux]], part: p, classe: 'filet', go: X.chance(X.T, 2.5, p, { dit: `La remise de ${X.n(X.S.G)} : ${X.n(X.T)} part` }) },
    { nom: 'Dégager', texte: `${X.n(X.S.G)} dégage la rondelle sagement.`, porteur: X.S.G, classe: 'filet', go: X.moins(0.95, 1) }]; },
  gardienbagar: X => { const p = chanceDe(X.rob(X.R), X.defEux, 0.45); return [
    { nom: 'Jeter les gants', texte: `${X.n(X.S.G)} jette les gants : ${p > 0.5 ? 'il a le dessus, tout le banc se lève : tu lances plus, ils lancent moins' : 'il a le dessous, ton banc se dégonfle : tu lances moins, ils lancent plus'}.`, porteur: X.R, lecture: [['ton plus dur', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'policier', vise: 'club', go: X.suite(X.plus(p > 0.5 ? 1.3 : 0.9, 3), X.moins(p > 0.5 ? 0.85 : 1.1, 2)) },
    { nom: 'Rester au filet', texte: `${X.n(X.S.G)} garde la tête froide.`, porteur: X.S.G, classe: 'filet', go: X.suite() }]; },
  relayeur: X => { const ok = X.per > 0; return [{ nom: '', condition: { dit: 'ce n\'est pas la première période (ton gardien a eu le temps d\'entrer en relève)', ok }, texte: ok ? `${X.n(X.S.G)} retrouve son deuxième souffle : cinq minutes dans sa bulle.` : `Trop tôt pour un deuxième souffle : ils lancent à peine moins.`, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: ok ? 'vol' : 'ferme', go: ok ? X.bulle(5) : X.moins(0.96, 2) }]; },
  grandgardien: X => { const ok = X.arrMoi >= 14; return [{ nom: '', condition: { dit: `ton gardien est coté 14 ou plus (${X.arrMoi})`, ok }, texte: ok ? `${X.n(X.S.G)} ferme les angles : leurs tirs de loin sont bloqués, cinq minutes.` : `${X.n(X.S.G)} n'est pas assez imposant : ils lancent à peine moins.`, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.78 : 0.96, 5) }]; },
  batoneleve: X => { const puns = X.M.journal.punitions.filter(p => p.cote === X.c).length, ok = puns > 0; return [{ nom: '', condition: { dit: `tu as pris au moins une punition ce soir (${puns})`, ok }, texte: ok ? 'Kerry Fraser se fait discret : ton club repart, tu lances plus deux minutes.' : 'Pas de punition contre toi ce soir : ils lancent à peine moins, deux minutes.', lecture: [['tes punitions', puns], ['il en faut', 1]], classe: 'rob', go: ok ? X.plus(1.2, 2) : X.moins(0.96, 2) }]; },
  arbitrerattrape: X => { const puns = X.M.journal.punitions.filter(p => p.cote === X.c).length, ok = puns > 0; return [{ nom: '', condition: { dit: `tu as pris au moins une punition (l'arbitre se rattrape) (${puns})`, ok }, texte: ok ? 'L\'arbitre se rattrape : tu lances nettement plus, cinq minutes.' : 'Pas de mauvais appel à corriger : ils lancent à peine moins.', lecture: [['tes punitions', puns], ['il en faut', 1]], classe: 'jeu', go: ok ? X.plus(1.25, 5) : X.moins(0.96, 2) }]; },
  paroleauc: X => { const q = 1 - chanceDe(X.jeu(X.P), X.defEux, 0.5); return [
    { nom: 'Parler', texte: 'Ton capitaine travaille l\'arbitre : tu lances plus, deux minutes.', porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['leur défense', X.defEux]], classe: 'jeu', vise: 'club', go: X.mesure(q, X.plus(1.25, 2), X.P) },
    { nom: 'Se taire', texte: 'Ton capitaine avale sa salive et repart.', porteur: X.P, classe: 'jeu', go: X.suite() }]; },
  rapportarbitre: X => { const ok = (X.S.jouees.policier || 0) > 0 || (X.S.jouees.coin || 0) > 0; return [{ nom: '', condition: { dit: 'tu as joué Le policier ou Aller dans le coin ce soir', ok }, texte: ok ? 'L\'arbitre a l\'œil sur eux : ils lancent moins et tu lances plus, trois minutes.' : 'Rien à signaler : un soir tranquille.', lecture: [['ton plus dur', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: ok ? X.suite(X.moins(0.85, 3), X.plus(1.15, 3)) : X.suite() }]; },
  mineuredouble: X => { const puns = X.M.journal.punitions.filter(p => p.cote !== X.c).length, ok = puns > 0; return [{ nom: '', condition: { dit: `ils ont pris au moins une punition (${puns})`, ok }, texte: ok ? 'Leur bâton élevé a fait saigner : tu lances nettement plus, quatre minutes.' : 'Pas de punition chez eux : tu lances à peine plus.', lecture: [['leurs punitions', puns], ['il en faut', 1]], classe: 'att', go: ok ? X.plus(1.35, 4) : X.plus(1.04, 2) }]; },
  arbitrerecrue: X => { const ok = true; return [{ nom: '', condition: { dit: 'l\'arbitre recrue siffle un peu au hasard', ok }, texte: 'L\'arbitre ne sait pas trop quand siffler : ça brasse, plus de tirs des deux côtés, trois minutes.', lecture: [['ton plus dur', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: X.suite(X.plus(1.1, 3), X.moins(1.1, 3)) }]; },
  hymne: X => { const ok = X.M.local === X.c && X.per === 0; return [{ nom: '', condition: { dit: 'tu joues à domicile en première période', ok }, texte: ok ? 'La foule chante l\'hymne national : ton premier trio démarre en feu, cinq minutes de plus.' : 'Sur la route ou passé la première : un coup de pouce ordinaire.', lecture: [['à domicile', X.M.local === X.c ? 'oui' : 'non'], ['période', X.per + 1]], classe: 'jeu', go: X.plus(ok ? 1.3 : 1.04, 5) }]; },
  oleole: X => { const ok = X.d >= 3; return [{ nom: '', condition: { dit: `tu mènes de trois buts ou plus (écart ${X.d})`, ok }, texte: ok ? 'La foule chante « Olé » : leurs joueurs doutent, ils lancent nettement moins, cinq minutes.' : 'L\'avance n\'est pas assez large pour chanter : un coup de pouce ordinaire.', lecture: [['ton avance', X.d], ['il en faut', 3]], classe: 'jeu', go: X.moins(ok ? 0.75 : 0.96, 5) }]; },
  chapeaux: X => { const buts = X.M.journal.buts.filter(b => b.cote === X.c), joueurs = new Map(); buts.forEach(b => joueurs.set(b.marqueur, (joueurs.get(b.marqueur) || 0) + 1)); const chapeau = [...joueurs.entries()].find(([, n]) => n >= 3); const ok = !!chapeau && X.M.local === X.c; return [{ nom: '', condition: { dit: `un de tes joueurs a marqué trois buts à domicile${chapeau ? ` (${X.n(chapeau[0])})` : ''}`, ok }, texte: ok ? 'Les chapeaux volent sur la glace : ton trio repart, tu lances plus trois minutes.' : 'Pas de tour du chapeau à domicile : tu lances à peine plus.', porteur: X.T, lecture: [['buts marqués', buts.length], ['à domicile', X.M.local === X.c ? 'oui' : 'non']], classe: 'att', vise: 'club', go: ok ? X.suite(X.plus(1.2, 3), X.envoyer(X.u)) : X.plus(1.04, 2) }]; },
  // En visite (avant le 12 déc. 2026 : chez toi, et c'était TON gardien hué qui te faisait lancer plus).
  foulesifflegardien: X => { const bp = X.M.pointage[X.c] || 0, ok = bp >= 3 && X.M.local !== X.c; return [{ nom: '', condition: { dit: `en visite, tu leur as marqué trois buts ou plus (${bp})`, ok }, texte: ok ? `Leur foule hue ${X.n(X.G)} : tu lances plus, cinq minutes.` : 'Pas assez de buts chez eux pour qu\'on le hue : un soir ordinaire.', lecture: [['tes buts', bp], ['en visite', X.M.local !== X.c ? 'oui' : 'non']], classe: 'repos', go: ok ? X.plus(1.2, 5) : X.suite() }]; },
  // Ton but chez eux (avant le 12 déc. 2026 : leur but chez toi, qui te faisait lancer plus).
  silence: X => { const bp = X.M.journal.buts.filter(b => b.cote === X.c && b.instant >= 55).length, ok = bp > 0 && X.M.local !== X.c; return [{ nom: '', condition: { dit: `en visite, un but de toi après la 55e minute (${bp})`, ok }, texte: ok ? 'Leur foule se tait : tu lances nettement plus, trois minutes.' : 'Pas de but tardif chez eux : un soir ordinaire.', lecture: [['tes buts en fin', bp], ['en visite', X.M.local !== X.c ? 'oui' : 'non']], classe: 'repos', go: ok ? X.plus(1.25, 3) : X.suite() }]; },
  unedulendemain: X => { const buts = X.M.journal.buts.filter(b => b.cote === X.c).length, ok = buts >= 4; return [{ nom: '', condition: { dit: `tu as marqué quatre buts ou plus (${buts})`, ok }, texte: ok ? 'La une du lendemain s\'écrit : tu lances plus, trois minutes.' : 'Pas assez de buts pour la une : tu lances à peine plus.', porteur: X.T, lecture: [['tes buts', buts], ['il en faut', 4]], classe: 'jeu', vise: 'club', go: ok ? X.suite(X.plus(1.2, 3)) : X.plus(1.04, 2) }]; },
  citationfache: X => { const p = chanceDe(X.rob(X.R), X.defEux, 0.5); return [
    { nom: 'Provoquer', texte: `Ton capitaine dit un mot de trop : ${p > 0.5 ? 'ils perdent le fil, ils lancent moins (et toi un peu moins)' : 'leur dur cherche le tien, le match s\'ouvre des deux côtés'}.`, porteur: X.R, lecture: [['ton plus dur', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', vise: 'club', go: X.suite(X.moins(p > 0.5 ? 0.8 : 1.15, 3), X.plus(p > 0.5 ? 0.9 : 1.1, 2)) },
    { nom: 'Rester tranquille', texte: 'Ton capitaine garde le silence : rien ne bouge.', classe: 'jeu', go: X.suite() }]; },
  coachpique: X => { const p = chanceDe(X.rob(X.R), X.defEux, 0.55); return [
    { nom: 'Piquer', texte: `Ton coach provoque en conférence : ${p > 0.5 ? 'ils perdent leurs moyens, ils lancent moins' : 'piqués, ils ouvrent le jeu : tu lances plus'}, trois minutes.`, lecture: [['ton plus dur', X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: p > 0.5 ? X.moins(0.85, 3) : X.plus(1.15, 3) },
    { nom: 'Rester sobre', texte: 'Ton coach reste sobre : rien à signaler.', classe: 'jeu', go: X.suite() }]; },
  entrevueentracte: X => { const ok = X.per > 0; return [{ nom: '', condition: { dit: 'ce n\'est pas la première période (l\'entrevue a eu lieu à l\'entracte)', ok }, texte: ok ? `${X.n(X.T)} parle à la caméra : son trio se réveille, tu lances plus trois minutes.` : 'Pas encore d\'entracte : tu lances à peine plus.', porteur: X.T, lecture: X.vsG(X.T), classe: 'jeu', vise: 'club', go: X.plus(ok ? 1.2 : 1.04, 3) }]; },
  /* V35 · la mesure : six tricheries de plus, chacune avec sa chance d'être vue. */
  palette93: X => [
    { nom: 'La palette courbée', texte: `${X.n(X.T)} joue avec une palette hors norme : ses tirs lèvent mieux jusqu'à la fin du match.`, porteur: X.T, lecture: X.vsG(X.T), classe: 'att', go: X.mesure(REGLE.MESURE_PALETTE, X.plus(1.2, 60 - X.t), X.T) },
    { nom: 'Le bâton légal', texte: `${X.n(X.T)} garde son bâton réglementaire.`, porteur: X.T, classe: 'jeu', go: X.suite() }],
  jambieres: X => [
    { nom: 'Les jambières larges', texte: `${X.n(X.S.G)} ferme mieux l'angle jusqu'à la fin du match.`, porteur: X.S.G, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.mesure(REGLE.MESURE_EQUIPEMENT, X.moins(0.88, 60 - X.t)) },
    { nom: 'L\'équipement réglementaire', texte: `${X.n(X.S.G)} garde ses jambières mesurées.`, porteur: X.S.G, classe: 'filet', go: X.suite() }],
  bousculer: X => { const q = 1 - chanceDe(X.rob(X.R), X.arr, 0.55); return [
    { nom: 'Bousculer', texte: `${X.n(X.R)} rentre dans ${X.n(X.G)} : il est déconcentré jusqu'à la fin de la période.`, porteur: X.R, lecture: [['robustesse', X.rob(X.R)], [`${X.n(X.G)} · Arrêts`, X.arr]], classe: 'dur', vise: 'club', go: X.mesure(q, X.plus(1.2, 20 * (X.per + 1) - X.t), X.R) },
    { nom: 'Le laisser tranquille', texte: `${X.n(X.R)} contourne le filet.`, porteur: X.R, classe: 'dur', go: X.suite() }]; },
  chronomaison: X => { const ok = X.M.local === X.c && X.d > 0; return [{ nom: '', condition: { dit: `tu mènes à domicile (écart ${X.d})`, ok }, texte: ok ? 'Le chronométreur de ton aréna laisse traîner l\'horloge : ils ont moins de temps pour revenir.' : 'Tu n\'as rien à protéger chez toi : l\'horloge tourne comme d\'habitude.', lecture: [['écart', X.d], ['à domicile', X.M.local === X.c ? 'oui' : 'non']], classe: 'ferme', go: ok ? X.mesure(REGLE.MESURE_MAISON, X.moins(0.8, 3)) : X.suite() }]; },
  vestiairevisiteurs: X => { const ok = X.M.local === X.c && X.per === 0; return [{ nom: '', condition: { dit: 'tu reçois, en première période', ok }, texte: ok ? 'Le vestiaire des visiteurs était trop chaud : leurs jambes sont lourdes toute la période.' : 'Tu n\'es pas chez toi, ou la période est passée.', lecture: [['à domicile', X.M.local === X.c ? 'oui' : 'non'], ['période', X.per + 1]], classe: 'ferme', prix: 'la ligue l\'apprend, le gain tombe', go: ok ? X.mesure(REGLE.MESURE_MAISON, X.moins(0.9, 20 - X.t), null, X.suite()) : X.suite() }]; },
  arbitremaison: X => { const ok = X.M.local === X.c; return [{ nom: '', condition: { dit: 'tu joues à domicile', ok }, texte: ok ? `L'arbitre a ses habitudes chez toi : le prochain accrochage douteux, c'est eux qui écopent.` : 'Sur la route, l\'arbitre ne te connaît pas.', porteur: X.R, lecture: [['à domicile', X.M.local === X.c ? 'oui' : 'non'], ['leur défense', X.defEux]], classe: 'dur', go: ok ? X.mesure(REGLE.MESURE_ARBITRE, X.mineureEux(X.R), X.R) : X.suite() }]; },
  /* V35 · la carte qui grandit : son compte vient de la collection (`GRANDIT`, js/collection.js) ou du match lui-même. */
  gloria: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX), ok = n > 0; return [{ nom: '', condition: { dit: `ton club a gagné son dernier match (${X.compte} de suite)`, ok }, texte: ok ? `La chanson joue depuis ${X.compte} victoire${X.compte > 1 ? 's' : ''} : tout ton club lance plus, cinq minutes, et plus la séquence est longue.` : 'Pas de victoire à fêter : la chanson attend. Une défaite remet le compte à zéro.', lecture: [['victoires de suite', X.compte], ['plafond', REGLE.GRANDIT_MAX]], classe: 'repos', go: ok ? X.plus(1 + 0.04 * n, 5) : X.suite() }]; },
  batonchanceux: X => { const n = Math.min(X.compte, 25), ok = n > 0; return [{ nom: '', condition: { dit: `le bâton a déjà marqué (${X.compte} buts)`, ok }, texte: ok ? `${X.n(X.T)} prend le bâton chanceux, ${X.compte} buts dedans : une chance de plus en plus dangereuse. Il peut casser après un match.` : `Le bâton n'a encore rien marqué : ${X.n(X.T)} tire avec un bâton ordinaire.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', go: X.chance(X.T, ok ? 1 + 0.04 * n : 0.8, 0.5, { dit: ok ? `Le bâton chanceux (${X.compte} buts)` : null }) }]; },
  baspaslaves: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX), ok = n > 0; return [{ nom: '', condition: { dit: `${X.n(X.S.G)} n'a pas lavé ses bas (${X.compte} victoires de suite)`, ok }, texte: ok ? `${X.compte} victoire${X.compte > 1 ? 's' : ''} sans laver ses bas : ${X.n(X.S.G)} ferme mieux, cinq minutes. Une défaite les lave.` : 'Les bas sont propres : rien de spécial.', lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['victoires de suite', X.compte]], classe: 'ferme', go: ok ? X.moins(1 - 0.025 * n, 5) : X.suite() }]; },
  serieblanchissages: X => { const n = Math.min(X.compte, 5), ok = n > 0; return [{ nom: '', condition: { dit: `${X.n(X.S.G)} sort d'un blanchissage (${X.compte} de suite)`, ok }, texte: ok ? `${X.compte} blanchissage${X.compte > 1 ? 's' : ''} de suite : ${X.n(X.S.G)} est dans sa bulle, ils lancent moins. Un but contre remet tout à zéro.` : 'Pas de blanchissage de suite : un soir ordinaire devant le filet.', lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['blanchissages de suite', X.compte]], classe: 'ferme', go: ok ? X.moins(0.9 - 0.04 * n, 5) : X.suite() }]; },
  trentecinq: X => { const n = Math.min(X.compte, 15), ok = n > 0; return [{ nom: '', condition: { dit: `ton club n'a pas perdu en temps réglementaire (${X.compte} de suite)`, ok }, texte: ok ? `${X.compte} match${X.compte > 1 ? 's' : ''} sans défaite : la lancée de ton club grandit. La première défaite la brise.` : 'La séquence est à zéro.', lecture: [['sans défaite', X.compte], ['le record', 35]], classe: 'repos', go: ok ? X.suite(X.plus(1 + 0.03 * n, 5), () => { X.S.clair = true; }) : X.suite() }]; },
  dixprolong: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX); return [{ nom: '', condition: { dit: `en prolongation (${X.compte} gagnée${X.compte > 1 ? 's' : ''} pendant qu'elle est à ton paquet)`, ok: true }, texte: `Le premier but gagne, et ton club en a gagné ${X.compte} comme ça : il lance plus, et plus encore à chaque prolongation gagnée.`, lecture: [['prolongations gagnées', X.compte], ['plafond', REGLE.GRANDIT_MAX]], classe: 'att', go: X.plus(1.1 + 0.05 * n, 5) }]; },
  longueroute: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX), ok = X.M.local !== X.c && n > 0; return [{ nom: '', condition: { dit: `en visite, après ${X.compte} match${X.compte > 1 ? 's' : ''} de suite sur la route`, ok }, texte: ok ? 'Le groupe soudé par la route : tes lignes jouent ensemble, ton club lance plus.' : 'Pas sur la route, ou le voyage commence : rien encore.', lecture: [['matchs sur la route', X.compte], ['ce soir', X.M.local === X.c ? 'à domicile' : 'en visite']], classe: 'repos', go: ok ? X.plus(1 + 0.03 * n, 5) : X.suite() }]; },
  longueserie: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX), ok = X.M.local === X.c && n > 0; return [{ nom: '', condition: { dit: `à domicile, après ${X.compte} match${X.compte > 1 ? 's' : ''} de suite chez toi`, ok }, texte: ok ? 'La longue série à domicile : la foule est de plus en plus en feu, ton club lance plus.' : 'Pas chez toi, ou la série commence : rien encore.', lecture: [['matchs chez toi', X.compte], ['ce soir', X.M.local === X.c ? 'à domicile' : 'en visite']], classe: 'repos', go: ok ? X.plus(1 + 0.03 * n, 5) : X.suite() }]; },
  pression: X => { const l = X.M.journal.lancers.filter(y => y.cote === X.c), k = l.map(y => !!y.but).lastIndexOf(true), n = Math.min(l.length - k - 1, 20), ok = n >= 5; return [{ nom: '', condition: { dit: `cinq tirs sans but ou plus ce soir (${n})`, ok }, texte: ok ? `${n} tirs sans marquer : la pression finit par payer, ${X.n(X.T)} a une chance aussi dangereuse que tous ces tirs.` : 'Pas encore assez de tirs pour que la digue cède.', porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', go: X.chance(X.T, ok ? 1 + 0.05 * n : 0.8, 0.5, { dit: ok ? 'La pression constante' : null }) }]; },
  djarena: X => { const b = X.M.pointage[X.c], ok = X.M.local === X.c && b > 0; return [{ nom: '', condition: { dit: `tu as marqué à domicile ce soir (${b})`, ok }, texte: ok ? `Le DJ fait jouer la chanson du but : ton club lance plus, une minute par but de la soirée (${b}).` : 'Pas de but à domicile : le DJ attend.', lecture: [['tes buts', b], ['à domicile', X.M.local === X.c ? 'oui' : 'non']], classe: 'repos', go: ok ? X.plus(1 + 0.05 * Math.min(b, 6), 1 + b) : X.suite() }]; },
  /* V35 · le capitaine. */
  lettre: X => { const ok = X.surGlace(X.cap); return [{ nom: '', condition: { dit: `ton capitaine sur la glace (${X.cap ? X.n(X.cap) : '—'})`, ok }, texte: ok ? `${X.n(X.cap)} garde son unité calme : ils lancent moins, trois minutes.` : `${X.cap ? X.n(X.cap) : 'Ton capitaine'} est au banc : à peine moins de tirs.`, lecture: [['ton capitaine', X.cap ? X.n(X.cap) : '—'], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.88 : 0.97, ok ? 3 : 1) }]; },
  achandail: X => { const ok = X.surGlace(X.capA); return [{ nom: '', condition: { dit: `l'adjoint au capitaine sur la glace (${X.capA ? X.n(X.capA) : '—'})`, ok }, texte: ok ? `${X.n(X.capA)} entraîne son unité : tu lances plus, trois minutes.` : 'Ton adjoint au capitaine est au banc : un peu plus de tirs.', lecture: [['le A', X.capA ? X.n(X.capA) : '—'], ['leur défense', X.defEux]], classe: 'att', go: X.plus(ok ? 1.12 : 1.03, ok ? 3 : 1) }]; },
  discours: X => { const ok = X.d < 0 && !!X.cap; return [{ nom: '', condition: { dit: `tu tires de l'arrière (écart ${X.d}) et ton capitaine est en uniforme`, ok }, texte: ok ? `${X.n(X.cap)} se lève au banc : le doute tombe, tout ton club lance plus, quatre minutes.` : 'Tu ne tires pas de l\'arrière : il n\'y a rien à dire.', lecture: [['écart', X.d], ['ton capitaine', X.cap ? X.n(X.cap) : '—']], classe: 'repos', go: ok ? X.plus(1.2, 4) : X.suite() }]; },
  chefvestiaire: X => { const ok = !!X.cap && X.M.journal.buts.some(b => b.cote === X.o); return [{ nom: '', condition: { dit: `ils ont marqué ce soir, et ton capitaine est en uniforme`, ok }, texte: ok ? `${X.n(X.cap)} calme le banc : ils lancent moins, trois minutes.` : 'Rien à calmer : un peu moins de tirs.', lecture: [['leurs buts', X.M.pointage[X.o]], ['ton capitaine', X.cap ? X.n(X.cap) : '—']], classe: 'ferme', go: X.moins(ok ? 0.87 : 0.97, ok ? 3 : 1) }]; },
  duelcapitaines: X => { const C = X.cap || X.T, L = X.capEux, p = chanceDe(X.jeu(C), L ? X.dfs(L) ?? X.defEux : X.defEux, 0.5); return [
    { nom: 'Le duel', texte: `${X.n(C)} contre ${L ? X.n(L) : 'leur capitaine'} : s'il le déjoue, une belle chance.`, porteur: C, lecture: [[`${X.n(C)} · Jeu`, X.jeu(C)], [L ? `${X.n(L)} · Défense` : 'leur défense', L ? X.dfs(L) : X.defEux]], part: p, classe: 'att', go: X.chance(C, 1.7, p, { dit: `Le duel des capitaines : ${X.n(C)} déjoue ${L ? X.n(L) : 'le leur'}` }) },
    { nom: 'Pas ce soir', texte: 'Tu ne cherches pas le duel : un peu plus de tirs, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.05, 2) }]; },
  /* V35 · les données d'un joueur. */
  europeens: X => { const l = [...X.F, ...X.D].filter(europeen), n = l.length, ok = n >= 2, P = l.filter(p => p !== X.T).sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0] || X.P, pp = chanceDe(X.jeu(P), X.defEux, 0.45 + 0.05 * n); return [{ nom: '', condition: { dit: `deux joueurs nés hors d'Amérique du Nord sur la glace (${n}${n ? ` : ${l.map(p => `${X.n(p)} ${origineDe(p).pays}`).join(', ')}` : ''})`, ok }, texte: ok ? `${X.n(P)} et les siens se passent la rondelle : ${X.n(X.T)} reçoit la dernière.` : 'Pas assez d\'Européens sur la glace : une passe ordinaire.', porteur: P, cible: X.T, lecture: [...X.vsG(X.T), ['Européens', n]], part: pp, classe: 'att', go: X.chance(X.T, ok ? 1.3 + 0.15 * n : 1.1, pp, { passeur: P, dit: ok ? 'Le jeu de passes des Européens' : null }) }]; },
  cinqmoscou: X => { const URSS = ['RUS', 'UKR', 'BLR', 'KAZ', 'LVA', 'LTU', 'EST', 'UZB'], l = [...X.F, ...X.D].filter(p => { const o = origineDe(p); return o && URSS.includes(o.pays); }), n = l.length, ok = n >= 5; return [{ nom: '', condition: { dit: `cinq joueurs nés en URSS ou en Russie sur la glace (${n})`, ok }, texte: ok ? `${l.map(X.n).join(', ')} : ils gardent la rondelle une minute, et ${X.n(X.T)} finit le jeu.` : `${n ? `${n} seulement` : 'Personne'} : ${X.n(X.T)} tente sa chance, seul.`, porteur: X.T, lecture: [...X.vsG(X.T), ['nés en URSS', n]], part: ok ? 0.85 : 0.4, classe: 'att', go: X.chance(X.T, ok ? 2.6 : 0.9, ok ? 0.85 : 0.4, { passeur: ok ? X.P : null, dit: ok ? 'Le cinq de Moscou' : null }) }]; },
  gauchers: X => { const l = X.F.filter(p => p.sc === 'L' && p.np === 'R').sort((a, b) => (X.tir(b) ?? 0) - (X.tir(a) ?? 0)), n = l.length, ok = n >= 1, T = l[0] || X.T; return [{ nom: '', condition: { dit: `un tireur gaucher à l'aile droite sur la glace${ok ? ` (${l.map(X.n).join(', ')})` : ''}`, ok }, texte: ok ? `${X.n(T)}, gaucher à droite, reçoit du côté de son bâton : il tire sur réception.` : 'Personne du bon côté du bâton : un tir ordinaire.', porteur: T, lecture: [...X.vsG(T), ['gauchers à droite', n]], part: 0.6, classe: 'att', go: X.chance(T, ok ? 1.3 + 0.25 * n : 1.05, 0.6, { passeur: X.P, dit: ok ? `${X.n(T)} sur réception, du côté de son bâton` : null }) }]; },
  vieuxrouteurs: X => { const l = [...X.F, ...X.D].filter(p => { const o = origineDe(p); return o && o.carriere >= 1000; }), n = l.length, ok = n >= 1 && X.per >= 2; return [{ nom: '', condition: { dit: `en troisième, un joueur de mille matchs sur la glace (${n}${n ? ` : ${l.map(p => `${X.n(p)} ${origineDe(p).carriere}`).join(', ')}` : ''})`, ok }, texte: ok ? `${n > 1 ? 'Ils ont' : 'Il a'} tout vu : ils lancent moins, quatre minutes.` : 'Pas de vieux routier, ou pas encore en troisième : à peine moins de tirs.', lecture: [['mille matchs', n], ['période', X.per + 1]], classe: 'ferme', go: X.moins(ok ? Math.max(0.75, 1 - 0.06 * n) : 0.97, ok ? 4 : 2) }]; },
  /* V35 · la géographie. */
  airrocheuses: X => { const alt = X.chez && X.maVille ? X.maVille.alt : 0, ok = alt >= GEOGRAPHIE.ALTITUDE_M; return [{ nom: '', condition: { dit: `tu joues chez toi, en altitude${X.maVille ? ` (${X.maVille.ville}, ${X.maVille.alt} m)` : ''}`, ok }, texte: ok ? 'L\'air est mince : leurs joueurs sur la glace perdent des jambes, et ils lancent moins, quatre minutes.' : 'Pas assez haut pour leur couper le souffle : à peine moins de tirs.', lecture: [['altitude', `${alt} m`], ['il faut', `${GEOGRAPHIE.ALTITUDE_M} m`]], classe: 'ferme', go: ok ? X.suite(() => { for (const p of X.M[X.o].U.F.flat().concat(X.M[X.o].U.D.flat())) perdreJambes(p, 6); X.M.cours.dire(X.t, X.c, 'L\'air des Rocheuses : leurs jambes partent', { carte: 'L\'air des Rocheuses' }); }, X.moins(0.88, 4)) : X.moins(0.97, 2) }]; },
  invasion: X => { const ok = !X.chez && X.geo.voisins; return [{ nom: '', condition: { dit: `tu joues chez un voisin${X.geo.km != null ? ` (${X.geo.km} km)` : ''}`, ok }, texte: ok ? `${X.leurVille.ville} est à toi ce soir : ils lancent moins, quatre minutes.` : 'Trop loin, ou chez toi : personne n\'a fait la route.', lecture: [['distance', X.geo.km != null ? `${X.geo.km} km` : '—'], ['un voisin', `${GEOGRAPHIE.VOISIN_KM} km au plus`]], classe: 'ferme', go: X.moins(ok ? 0.85 : 0.97, ok ? 4 : 2) }]; },
  bataille: X => { const ok = X.geo.memeRegion; return [{ nom: '', condition: { dit: `un club de ta province ou de ton État${X.geo.region ? ` (${X.geo.region})` : ''}`, ok }, texte: ok ? 'La bataille de la province : la foule est en feu des deux côtés, tu lances plus, eux aussi, quatre minutes.' : 'Pas une rivalité de province : un peu plus de tirs, deux minutes.', lecture: [['ta ville', X.maVille ? X.maVille.ville : '—'], ['la leur', X.leurVille ? X.leurVille.ville : '—']], classe: 'att', go: ok ? X.suite(X.plus(1.18, 4), X.moins(1.08, 4)) : X.plus(1.04, 2) }]; },
  decalage: X => { const ok = X.chez && X.geo.fuseaux >= 2; return [{ nom: '', condition: { dit: `chez toi, contre un club à deux fuseaux ou plus (${X.geo.fuseaux})`, ok }, texte: ok ? 'Ils ont traversé le continent : ils commencent sans souffle, ils lancent moins, trois minutes.' : 'Ils n\'arrivent pas de si loin : rien à signaler.', lecture: [['fuseaux', X.geo.fuseaux], ['il faut', 2]], classe: 'ferme', go: ok ? X.moins(0.85, 3) : X.suite() }]; },
  chauffeur: X => { const ok = !X.chez && X.geo.voisins; return [{ nom: '', condition: { dit: `un match chez un voisin${X.geo.km != null ? ` (${X.geo.km} km)` : ''}`, ok }, texte: ok ? 'Une heure d\'autobus, pas un avion : tes jambes sont fraîches, tu lances plus, trois minutes.' : 'Un vrai voyage, ou un match chez toi : la route ne change rien.', lecture: [['distance', X.geo.km != null ? `${X.geo.km} km` : '—'], ['un voisin', `${GEOGRAPHIE.VOISIN_KM} km au plus`]], classe: 'repos', go: ok ? X.plus(1.1, 3) : X.suite() }]; },
  /* V35 · la majeure et l'expulsion. */
  echecderriere: X => { const Ds = X.M[X.o].U.D.flat().filter(p => !estAssis(X.M, p, X.t + EPS)), cible = Ds.sort((a, b) => (X.dfs(b) ?? 0) - (X.dfs(a) ?? 0))[0], q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.25); return [
    { nom: 'Par-derrière', texte: `${X.n(X.R)} frappe ${cible ? X.n(cible) : 'leur défenseur'} dans le dos : il sort du match, ils lancent moins. Vu, une majeure et ${X.n(X.R)} est expulsé.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', prix: 'une majeure et l\'expulsion', go: X.mesure(q, X.suite(X.blesserEux(cible), X.moins(0.9, 3)), X.R, X.majeureMoi(X.R, true)) },
    { nom: 'De face', texte: `${X.n(X.R)} frappe de face, au franc jeu : ils lancent un peu moins.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'dur', go: X.moins(0.92, 2) }]; },
  coupgenou: X => { const Ds = X.M[X.o].U.D.flat().filter(p => !estAssis(X.M, p, X.t + EPS)), cible = Ds.sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0], q = 1 - chanceDe(X.rob(X.R), X.defEux, 0.35); return [
    { nom: 'Le genou', texte: `${X.n(X.R)} sort le genou sur ${cible ? X.n(cible) : 'leur défenseur'} : il traîne la jambe tout le match. Vu, une majeure, cinq minutes.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], [cible ? `${X.n(cible)} · Jeu` : 'leur défense', cible ? X.jeu(cible) : X.defEux]], classe: 'dur', prix: 'une majeure', go: X.mesure(q, X.suite(() => { if (cible) { perdreJambes(cible, 30); X.M.cours.dire(X.t, X.c, `${X.n(cible)} traîne la jambe`, { carte: 'Le coup de genou' }); } }, X.moins(0.94, 3)), X.R, X.majeureMoi(X.R)) },
    { nom: 'Le corps', texte: `${X.n(X.R)} le frappe au corps : un peu moins de tirs pour eux.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'dur', go: X.moins(0.94, 2) }]; },
  jeurobuste: X => { const trio = X.S.U.F[X.u1] || [], dur = trio.find(p => aLeBadge(p, 'bagarreur')), q = dur ? 0.3 : 0.08; return [
    { nom: 'Frapper', texte: `Ton premier trio frappe tout ce qui bouge : ils prennent une punition.${dur ? ` Avec ${X.n(dur)} dans le trio, l'arbitre peut voir une majeure.` : ''}`, porteur: dur || X.R, lecture: [['ton premier trio', trio.map(X.n).join(', ')], ['un bagarreur', dur ? 'oui' : 'non']], classe: 'dur', vuDit: 'Une majeure pour toi', prix: 'une majeure à toi', go: X.suite(X.envoyer(X.u1), X.mesure(q, X.mineureEux(X.R), dur || X.R, X.majeureMoi(dur || X.R))) },
    { nom: 'Jouer propre', texte: 'Ton premier trio joue propre : un peu plus de tirs, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', vise: 'unite', go: X.plus(1.06, 2) }]; },
  /* V35 · la carte maudite. */
  pacte: X => [
    { nom: 'Signer', texte: `${X.n(X.T)} a une chance énorme tout de suite. Le pacte se brise et une carte maudite entre dans ton paquet, pour de bon.`, porteur: X.T, lecture: [...X.vsG(X.T), ['le prix', 'une maudite']], part: 0.85, classe: 'att', go: X.suite(X.chance(X.T, 2.6, 0.85, { dit: `Le pacte : ${X.n(X.T)} a la chance de sa vie` }), () => maudire(X.M, X.S, 'pacte')) },
    { nom: 'Refuser', texte: `Tu ne signes rien : ${X.n(X.T)} tire, une chance ordinaire. Le pacte reste.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', go: X.chance(X.T, 1.1, 0.5) }],
  aumonier: X => { const n = [...X.S.pioche, ...X.S.defausse, ...X.S.main].filter(k => CARTES[k.cle].sorte === 'maudite').length, ok = n > 0; return [
    { nom: 'Bénir', texte: ok ? 'Il bénit ton paquet : une carte maudite en sort, pour ce match et pour de bon.' : 'Rien de maudit dans ton paquet : il te souhaite bonne chance, ton banc se calme.', lecture: [['maudites au paquet', n]], classe: 'repos', go: ok ? () => benir(X.M, X.S) : X.moins(0.95, 2) },
    { nom: 'Une présence de plus', texte: 'Tu le laisses prier : un peu plus de tirs, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.06, 2) }]; },
  /* V35 · la carte qui en change une autre. */
  // Le pacte ne se copie pas : sa copie brisait TON pacte à la collection, que tu n'avais pas signé.
  improvise: X => { const d = X.M.derniereCarte, copie = d && d.cle !== 'improvise' && d.cle !== 'pacte' && JEUX[d.cle] ? JEUX[d.cle](X) : null; if (!Array.isArray(copie)) return [
    { nom: 'Rien à copier', texte: 'Rien à copier ici : tu improvises une montée ordinaire.', porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', go: X.chance(X.T, 1.1, 0.5) }];
    const de = CARTES[d.cle]; return copie.filter(y => !!y).map(y => ({ ...y, nom: `${de.ico} ${de.nom}${y.nom ? ` · ${y.nom}` : ''}`, texte: `Copié ${d.c === X.c ? 'de ta carte' : 'de leur carte'} : ${y.texte}` })); },
  frelon: X => [
    { nom: 'Déchaîner', texte: 'Pour le reste du match, tes cartes de jeu défensives ouvrent le jeu au lieu de le fermer ; tout de suite, tu lances plus, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'att', go: X.suite(() => { X.S.frelon = true; X.M.cours.dire(X.t, X.c, 'Le Frelon déchaîné : plus rien ne se ferme', { carte: 'Le Frelon déchaîné' }); }, X.plus(1.1, 2)) },
    { nom: 'Garder la tête froide', texte: 'Tu gardes tes cartes comme elles sont : un peu de calme, ils lancent un peu moins.', lecture: [['ta défense', X.defMoi], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(0.94, 2) }],
  polissage: X => [
    { nom: 'Polir', texte: 'La prochaine carte que tu joues revient sur ton paquet : tu la repiges à l\'arrêt suivant.', lecture: [['ta main', X.S.main.length], ['ta défausse', X.S.defausse.length]], classe: 'repos', go: () => { X.S.polie = true; X.M.cours.dire(X.t, X.c, 'Le polissage : la prochaine carte reviendra sur le paquet', { carte: 'Le polissage' }); } },
    { nom: 'Une présence de plus', texte: 'Tu ne polis rien : un peu plus de tirs, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.06, 2) }],
  butenvol: X => { const Dl = [...X.S.U.D.flat()].filter(p => !estAssis(X.M, p, X.t + EPS)), T = Dl.filter(p => aLeBadge(p, 'offensif')).sort((a, b) => (X.tir(b) ?? 0) - (X.tir(a) ?? 0))[0], ok = !!T && X.prolong, J = T || X.DT; return [{ nom: '', condition: { dit: `en prolongation, un défenseur Offensif${T ? ` (${X.n(T)})` : ''}`, ok }, texte: ok ? `${X.n(T)} quitte la ligne bleue et fonce : le but en plein vol, s'il passe.` : `${X.n(J)} reste à la pointe : un tir de loin.`, porteur: J, lecture: X.vsG(J), part: ok ? 0.7 : 0.6, classe: 'att', go: X.chance(J, ok ? 2.4 : 0.9, ok ? 0.7 : 0.6, { seul: ok, dit: ok ? `Le but en vol : ${X.n(T)} fonce` : null }) }]; },
  /* V35 · l'époque. */
  batonbois: X => { const vp = X.an(X.P) < 2000, vt = X.an(X.T) < 2000, pp = chanceDe(X.jeu(X.P), X.defEux, vp ? 0.6 : 0.45); return [
    { nom: 'La passe du bois', texte: `${X.n(X.P)} (${X.ep(X.an(X.P))}) ${vp ? 'sent la rondelle dans son bois : la passe est plus sûre' : 'au composite : une passe ordinaire'} vers ${X.n(X.T)}.`, porteur: X.P, cible: X.T, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], [`son époque`, vp ? 'le bois' : 'le composite']], part: pp, classe: 'att', go: X.chance(X.T, 1.7, pp, { passeur: X.P, dit: `La passe de ${X.n(X.P)}` }) },
    { nom: 'Sur réception', texte: `${X.n(X.T)} (${X.ep(X.an(X.T))}) tire sur réception : ${vt ? 'le bois ne fouette pas, le tir est mou' : 'le composite fouette, le tir part fort'}.`, porteur: X.T, lecture: [...X.vsG(X.T), ['son bâton', vt ? 'le bois' : 'le composite']], part: 0.6, classe: 'att', go: X.chance(X.T, vt ? 1.0 : 1.5, 0.6, { dit: `${X.n(X.T)} sur réception` }) }]; },
  courbedavant: X => { const T = X.F.filter(p => X.dec(p) === 1970).sort((a, b) => (X.tir(b) ?? 0) - (X.tir(a) ?? 0))[0], ok = !!T, J = T || X.T; return [{ nom: '', condition: { dit: `un attaquant des années 1970 sur la glace${ok ? ` (${X.n(T)}, ${X.ep(X.an(T))})` : ''}`, ok }, texte: ok ? `${X.n(T)} lève la rondelle avec la courbe de son temps : un tir qui monte.` : 'Personne des années 1970 : une palette d\'aujourd\'hui, un tir ordinaire.', porteur: J, lecture: X.vsG(J), part: 0.6, classe: 'att', go: X.chance(J, ok ? 1.8 : 1.1, 0.6, { dit: ok ? `La courbe d'avant de ${X.n(T)}` : null }) }]; },
  demonblond: X => { const T = X.F.filter(p => X.dec(p) === 1970).sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0], ok = !!T, J = T || X.T, p = ok ? chanceDe(X.jeu(T), X.defEux, 0.55) : 0.4; return [{ nom: '', condition: { dit: `un attaquant des années 1970 sur la glace${ok ? ` (${X.n(T)})` : ''}`, ok }, texte: ok ? `${X.n(T)}, sans casque, les cheveux au vent : il déjoue tout le monde et file seul.` : 'Personne des années 1970 sur la glace : une montée ordinaire.', porteur: J, lecture: ok ? [[`${X.n(T)} · Jeu`, X.jeu(T)], ['leur défense', X.defEux]] : X.vsG(J), part: p, classe: 'att', go: X.chance(J, ok ? 2.2 : 1.1, p, { seul: ok, dit: ok ? `Le Démon blond : ${X.n(T)} file seul` : null }) }]; },
  memedecennie: X => { const l = [...X.F, ...(X.S.U.D[uniteSuivante(X.M, X.S).paire] || [])], cpt = new Map(); for (const p of l) cpt.set(X.dec(p), (cpt.get(X.dec(p)) || 0) + 1); const [d, n] = [...cpt].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0] || [0, 0], ok = n >= 3; return [{ nom: '', condition: { dit: `trois joueurs sur la glace de la même décennie (${n}, les années ${String(d).slice(2)})`, ok }, texte: ok ? `${n} joueurs des années ${String(d).slice(2)} : ils se comprennent sans se parler, tu lances plus, quatre minutes.` : 'Des époques trop mêlées : à peine un peu plus de tirs.', lecture: [['même décennie', n], ['sur la glace', l.length]], classe: 'repos', go: X.plus(ok ? 1 + 0.04 * n : 1.03, ok ? 4 : 2) }]; },
  joueurtemps: X => { const d = X.dec(X.T), siens = X.F.filter(p => p !== X.T && X.dec(p) === d), k = siens.length, P = siens.sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0] || X.P, pp = chanceDe(X.jeu(P), X.defEux, 0.5 + 0.05 * k); return [
    { nom: 'Avec les siens', texte: `${X.n(X.T)} (les années ${String(d).slice(2)}) et ${k ? `${k} de sa décennie` : 'personne de sa décennie'} : ${X.n(P)} le sert.`, porteur: P, cible: X.T, lecture: [...X.vsG(X.T), ['de sa décennie', k]], part: pp, classe: 'att', go: X.chance(X.T, 1.3 + 0.2 * k, pp, { passeur: P, dit: `${X.n(P)} trouve ${X.n(X.T)}, deux joueurs de leur temps` }) },
    { nom: 'Jouer large', texte: 'Chacun son époque : tu fais tourner la rondelle, un peu plus de tirs, deux minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'jeu', go: X.plus(1.08, 2) }]; },
  papillon: X => { const a = X.an(X.S.G), ok = a >= 1985; return [{ nom: '', condition: { dit: `ton gardien est d'après 1985 (${X.n(X.S.G)}, ${X.ep(a)})`, ok }, texte: ok ? `${X.n(X.S.G)} tombe en papillon : le bas du filet est fermé, ils lancent moins, quatre minutes.` : `${X.n(X.S.G)} reste debout, à l'ancienne : à peine moins de tirs.`, lecture: [[`${X.n(X.S.G)} · Arrêts`, X.arrMoi], ['son époque', X.ep(a)]], classe: 'ferme', go: X.moins(ok ? 0.85 : 0.96, ok ? 4 : 2) }]; },
  tolerancezero: X => { const ok = X.anChef >= 2005, pp = chanceDe(X.jeu(X.P), X.defEux, ok ? 0.6 : 0.45); return [
    { nom: 'Patiner', texte: ok ? `Personne ne peut accrocher ${X.n(X.P)} : il patine jusqu'au filet.` : `Avant 2005, on accroche ${X.n(X.P)} partout : une montée difficile.`, porteur: X.P, lecture: [[`${X.n(X.P)} · Jeu`, X.jeu(X.P)], ['ton entraîneur', X.ep(X.anChef)]], part: pp, classe: 'att', go: X.chance(X.P, ok ? 1.7 : 1.2, pp, { dit: `${X.n(X.P)} patine sans qu'on l'accroche` }) },
    { nom: 'Accrocher', texte: `${X.n(X.R)} accroche leur porteur : ils lancent moins, trois minutes${ok ? ', si l\'arbitre ne le voit pas' : ''}.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.mesure(ok ? 0.55 : 0.1, X.moins(0.85, 3), X.R) }]; },
  lumiererouge: X => { const ok = X.anChef < 1991 && X.M.local === X.c; return [
    { nom: ok ? 'Allumer la lumière' : 'Pas de lumière', texte: ok ? `Le tir de ${X.n(X.T)} frappe le poteau : le juge de but de ton aréna allume quand même.` : X.anChef < 1991 ? `Loin de ton aréna, le juge de but n'est pas à toi : ${X.n(X.T)} tire, c'est tout.` : `Après 1991, la reprise vidéo veille : ${X.n(X.T)} tire, c'est tout.`, porteur: X.T, lecture: ok ? [['ton entraîneur', X.ep(X.anChef)], ['à domicile', X.M.local === X.c ? 'oui' : 'non']] : X.vsG(X.T), part: ok ? 0.9 : 0.5, classe: 'att', go: ok ? X.mesure(0.35, X.chance(X.T, 2.8, 0.9, { dit: 'La lumière rouge s\'allume' }), X.T) : X.chance(X.T, 1.0, 0.5) },
    { nom: 'Jouer franc', texte: `${X.n(X.T)} tire franc : une chance ordinaire.`, porteur: X.T, lecture: X.vsG(X.T), part: 0.5, classe: 'att', go: X.chance(X.T, 1.1, 0.5) }]; },
  vieuxdelavieille: X => { const ok = X.anChef < 1990; return [{ nom: '', condition: { dit: `ton entraîneur est d'avant 1990 (${X.ep(X.anChef)})`, ok }, texte: ok ? `Il roule ses trios à l'ancienne : ton meilleur trio repart, tu lances un peu plus, trois minutes.` : 'Un entraîneur d\'aujourd\'hui compte les minutes : rien ne change.', lecture: [['ton entraîneur', X.ep(X.anChef)], [`ton ${ORD[X.u1]} trio · jambes`, jb(X.S, 'F')[X.u1]]], classe: 'unite', go: ok ? X.suite(X.envoyer(X.u1), X.plus(1.08, 3)) : X.suite() }]; },
  coachchiffres: X => { const n = Math.min(X.compte, REGLE.GRANDIT_MAX), ok = X.anChef >= 2010 && n > 0; return [{ nom: '', condition: { dit: `ton entraîneur est d'après 2010 (${X.ep(X.anChef)}) et il a des marques (${X.compte})`, ok }, texte: ok ? `${X.compte} match${X.compte > 1 ? 's' : ''} où tu as lancé plus qu'eux : tu lances plus, cinq minutes, et tu lis leurs chiffres en clair jusqu'à la fin.` : X.anChef >= 2010 ? 'Pas encore de marque : lance plus qu\'eux un soir.' : 'Un entraîneur d\'avant 2010 ne compte pas les tirs.', lecture: [['marques', X.compte], ['plafond', REGLE.GRANDIT_MAX]], classe: 'repos', go: ok ? X.plus(1 + 0.03 * n, 5) : X.suite() }]; },
  deuxarbitres: X => { const ok = X.anChef >= 1998; return [{ nom: '', condition: { dit: `deux arbitres sur la glace (ton entraîneur : ${X.ep(X.anChef)})`, ok }, vuDit: 'La punition est pour toi', texte: ok ? `${X.n(X.R)} provoque : le deuxième arbitre voit tout, une mineure tombe. Pour eux, ou pour toi.` : 'Un seul arbitre : il ne voit rien, rien ne tombe.', porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'dur', go: ok ? X.mesure(0.4, X.mineureEux(X.R), X.R) : X.suite() }]; },
  jeuouvert: X => { const ok = X.anChef < 1990; return [{ nom: '', condition: { dit: `ton entraîneur est d'avant 1990 (${X.ep(X.anChef)})`, ok }, texte: ok ? 'Le jeu ouvert des années 80 : ton attaque déboule, la leur un peu, quatre minutes.' : 'Le jeu s\'ouvre des deux côtés : autant de tirs pour eux que pour toi, quatre minutes.', lecture: [['ton attaque', attaqueDe(X.F)], ['leur défense', X.defEux]], classe: 'att', go: X.suite(X.plus(ok ? 1.25 : 1.12, 4), X.moins(ok ? 1.05 : 1.12, 4)) }]; },
  /* ---------- l'équipe variée : les ouvriers et les métiers oubliés (docs/refonte-v35-equipe.md) ---------- */
  plombier: X => { const ok = X.u >= 2; return [{ nom: '', condition: { dit: `ton 3e ou ton 4e trio saute (c'est ton ${ORD[X.u]})`, ok }, texte: ok ? `${X.n(X.R)} gagne sa bataille dans le coin : tu lances plus deux minutes.` : `C'est ton ${ORD[X.u]} trio qui saute : il n'aime pas les coins, tu lances à peine plus.`, porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'rob', go: X.plus(ok ? 1.18 : 1.04, 2) }]; },
  butgarage: X => { const p = X.u >= 2 ? X.F.filter(ordinaire).sort((a, b) => (X.rob(b) ?? 0) - (X.rob(a) ?? 0))[0] : null, ok = !!p, q = p || X.T; return [{ nom: '', condition: { dit: 'un joueur sans badge Or du 3e ou du 4e trio saute', ok }, texte: ok ? `${X.n(q)} pousse le rebond du bout du bâton : laid, mais dangereux.` : `Pas d'ouvrier devant le filet : une chance ordinaire pour ${X.n(q)}.`, porteur: q, lecture: X.vsG(q), part: ok ? 0.65 : 0.45, classe: 'att', go: X.chance(q, ok ? 2.1 : 1.1, ok ? 0.65 : 0.45, { dit: `Le but de garage : ${X.n(q)} pousse le rebond` }) }]; },
  herosobscur: X => { const p = [...X.F, ...X.D].sort((a, b) => (cote20(a) || 0) - (cote20(b) || 0))[0], ok = ordinaire(p); return [{ nom: '', condition: { dit: `le moins coté sur la glace (${X.n(p)}) n'a pas de badge Or`, ok }, texte: ok ? `Personne ne surveille ${X.n(p)} : il est seul, et c'est très dangereux.` : `${X.n(p)} porte un badge Or : ils le surveillent, une chance ordinaire.`, porteur: p, lecture: X.vsG(p), part: ok ? 0.6 : 0.45, classe: 'att', go: X.chance(p, ok ? 2.5 : 1.15, ok ? 0.6 : 0.45, { seul: ok, dit: `Le héros obscur : ${X.n(p)}` }) }]; },
  presenceenergie: X => { const p = X.F.find(q => porteBadge(q, 'energie')) || null, ok = !!p || X.u === 3; return [{ nom: '', condition: { dit: 'un Plombier, ou ton 4e trio, saute', ok }, texte: ok ? `${p ? X.n(p) : 'Ton 4e trio'} brasse tout ce qui bouge : leur élan tombe, ils lancent moins deux minutes.` : 'Personne pour brasser : ils lancent à peine moins.', porteur: p || X.R, lecture: [[`${X.n(p || X.R)} · Robustesse`, X.rob(p || X.R)], ['leur attaque', X.attEux]], classe: 'rob', go: X.moins(ok ? 0.85 : 0.97, 2) }]; },
  sacrifice: X => { const p = [...X.D, ...X.F].filter(ordinaire).sort((a, b) => (X.dfs(b) ?? 0) - (X.dfs(a) ?? 0))[0] || null, ok = !!p; return [{ nom: '', condition: { dit: 'un joueur sans badge Or sur la glace', ok }, texte: ok ? `${X.n(p)} se couche devant le tir : ils lancent nettement moins deux minutes. Il y laisse des jambes.` : 'Tes vedettes ne se couchent pas : ils lancent à peine moins.', porteur: p || X.DD, lecture: [[`${X.n(p || X.DD)} · Défense`, X.dfs(p || X.DD)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.suite(X.moins(ok ? 0.8 : 0.97, 2), () => { if (p) perdreJambes(p, REGLE.JAMBES_BLOC); }) }]; },
  troisiemepaire: X => { const ok = X.S.U.D[2].length >= 2 && X.S.U.D[0].length > 0; return [{ nom: '', condition: { dit: 'ta 3e paire est en uniforme', ok }, texte: ok ? `Ta 3e paire prend la présence : ta 1re paire reprend ${REGLE.JAMBES_CRAN} de jambes, et ils lancent un peu plus deux minutes.` : 'Pas de 3e paire à envoyer : rien.', lecture: [['ta 3e paire · Défense', defenseDe(X.S.U.D[2])], ['leur attaque', X.attEux]], classe: 'ferme', vise: 'club', go: ok ? X.suite(() => payer(X.M, X.S, 'D', 0, 1, 'La troisième paire tient'), X.moins(1.06, 2)) : X.suite() }]; },
  porteurdeau: X => { const v = X.F.filter(p => palierMax(p) >= 3).sort((a, b) => (X.tir(b) ?? 0) - (X.tir(a) ?? 0))[0] || null, e = X.F.filter(p => p !== v && ordinaire(p)).sort((a, b) => (X.rob(b) ?? 0) - (X.rob(a) ?? 0))[0] || null, ok = !!v && !!e, t = v || X.T, q = e || X.R; return [{ nom: '', condition: { dit: 'un joueur sans badge Or et un badge Or dans le trio qui saute', ok }, texte: ok ? `${X.n(q)} va la chercher dans le coin et la remet à ${X.n(t)} : dangereux.` : `Il manque le porteur d'eau ou la vedette : une chance ordinaire pour ${X.n(t)}.`, porteur: q, cible: t, lecture: X.vsG(t), part: ok ? 0.7 : 0.45, classe: 'att', go: X.chance(t, ok ? 2 : 1.1, ok ? 0.7 : 0.45, { passeur: q, dit: `Le porteur d'eau : ${X.n(q)} trouve ${X.n(t)}` }) }]; },
  trioplombiers: X => { const ok = X.F.length >= 3 && X.F.every(p => porteBadge(p, ...SOUTIEN)) && !X.F.some(p => porteBadge(p, 'sniper', 'passeur')); return [{ nom: '', condition: { dit: 'trois badges de soutien dans le trio qui saute, ni Sniper ni Passeur', ok }, texte: ok ? `Ils enferment leur trio dans sa zone : il perd ${REGLE.JAMBES_BLOC * 2} de jambes, et tu lances plus deux minutes.` : 'Ce n\'est pas un trio de plombiers : tu lances à peine plus.', porteur: X.R, lecture: [[`${X.n(X.R)} · Robustesse`, X.rob(X.R)], ['leur défense', X.defEux]], classe: 'rob', go: X.suite(X.plus(ok ? 1.22 : 1.03, 2), () => { if (ok) userLeurTrio(X, REGLE.JAMBES_BLOC * 2); }) }]; },
  quatretrios: X => { const s = jb(X.S, 'F'), bas = Math.min(...s), ok = X.S.U.F.every(l => l.length > 0) && bas >= 60, tard = X.per >= 2; return [{ nom: '', condition: { dit: `tes quatre trios à 60 de jambes ou plus (le plus bas : ${Math.round(bas)})`, ok }, texte: ok ? (tard ? 'En troisième, tu roules encore quatre trios : tu lances nettement plus quatre minutes.' : 'Quatre trios frais : tu lances plus quatre minutes.') : 'Un de tes trios traîne la patte : tu lances à peine plus.', lecture: [['ton trio le plus lourd · jambes', Math.round(bas)], ['il en faut', 60]], classe: 'jeu', vise: 'club', go: X.plus(ok ? (tard ? 1.3 : 1.16) : 1.03, 4) }]; },
  chacunmetier: X => { const n = new Set([...X.S.U.F.flat(), ...X.S.U.D.flat()].flatMap(p => badgesDe(p).filter(b => b.palier >= 2).map(b => b.cle))).size, r = n >= 10 ? 3 : n >= 8 ? 2 : n >= 6 ? 1 : 0; return [{ nom: '', condition: { dit: `six badges différents, Argent ou mieux, en uniforme (${n})`, ok: r > 0 }, texte: ['Trop de joueurs du même moule : presque rien.', 'Six métiers : tu lances un peu plus, trois minutes.', 'Huit métiers : tu lances plus et ils lancent moins, quatre minutes.', 'Dix métiers, un club complet : tu lances nettement plus et ils lancent nettement moins, cinq minutes.'][r], lecture: [['tes badges différents', n], ['pour le plein effet', 10]], classe: 'jeu', vise: 'club', go: X.suite(X.plus([1.02, 1.08, 1.15, 1.25][r], 3 + Math.max(0, r - 1)), X.moins([1, 1, 0.9, 0.84][r], 3 + Math.max(0, r - 1))) }]; },
  mangerbande: X => { const p = X.u >= 2 ? X.F.filter(q => porteBadge(q, 'energie', 'checker')).sort((a, b) => (X.rob(b) ?? 0) - (X.rob(a) ?? 0))[0] || null : null, ok = !!p, q = p || X.R; return [{ nom: '', condition: { dit: 'un Plombier ou un Checker du 3e ou du 4e trio saute', ok }, texte: ok ? `${X.n(q)} finit sa mise en échec tête première : leur trio perd ${REGLE.JAMBES_BLOC * 2} de jambes, ton banc se lève, tu lances plus trois minutes.` : `${X.n(q)} finit sa mise en échec : tu lances à peine plus.`, porteur: q, lecture: [[`${X.n(q)} · Robustesse`, X.rob(q)], ['leur défense', X.defEux]], classe: 'rob', vise: 'club', go: X.suite(X.plus(ok ? 1.18 : 1.03, 3), () => { if (ok) { userLeurTrio(X, REGLE.JAMBES_BLOC * 2); perdreJambes(p, REGLE.JAMBES_BLOC); } }) }]; },
  mainspremier: X => { const libre = p => !estAssis(X.M, p, X.t + EPS), p = (X.S.U.F[3] || []).filter(libre).sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0] || null, ok = !!p, q = p || X.T; return [{ nom: '', condition: { dit: 'un attaquant de ton 4e trio est libre', ok }, texte: ok ? `${X.n(q)} sort des mains que personne n'attendait : très dangereux.` : `Pas de 4e trio : une chance ordinaire pour ${X.n(q)}.`, porteur: q, lecture: X.vsG(q), part: ok ? 0.6 : 0.45, classe: 'att', go: X.chance(q, ok ? 2.6 : 1.1, ok ? 0.6 : 0.45, { dit: `Des mains de premier trio : ${X.n(q)}` }) }]; },
  quartarriere: X => { const p = X.D.find(q => porteBadge(q, 'offensif')) || null, ok = !!p, q = p || X.DT; return [{ nom: '', condition: { dit: 'un défenseur Offensif sur la glace', ok }, texte: ok ? `${X.n(q)} dirige l'avantage de la ligne bleue : tu lances nettement plus deux minutes.` : `${X.n(q)} n'est pas un quart-arrière : tu lances à peine plus.`, porteur: q, lecture: [[`${X.n(q)} · Jeu`, X.jeu(q)], ['leur défense', X.defEux]], classe: 'jeu', vise: 'club', go: X.plus(ok ? 1.3 : 1.05, 2) }]; },
  tictactoe: X => { const p = X.F.filter(q => porteBadge(q, 'passeur')).sort((a, b) => (X.jeu(b) ?? 0) - (X.jeu(a) ?? 0))[0] || null, ok = !!p, m = p || X.P, t = X.F.filter(q => q !== m).sort((a, b) => (X.tir(a) ?? 0) - (X.tir(b) ?? 0))[0] || X.T, pp = chanceDe(X.jeu(m), X.defEux, ok ? 0.5 : 0.3); return [{ nom: '', condition: { dit: 'un Passeur dans le trio qui saute', ok }, texte: ok ? `${X.n(m)} mène trois passes : filet ouvert pour ${X.n(t)}, si elles traversent.` : `Sans Passeur, les trois passes traversent rarement : ${X.n(t)} attend.`, porteur: m, cible: t, lecture: [[`${X.n(m)} · Jeu`, X.jeu(m)], ['leur défense', X.defEux]], part: pp, classe: 'att', go: X.chance(t, ok ? 2.4 : 1.6, pp, { passeur: m, dit: `Le tic-tac-toe : ${X.n(m)} trouve ${X.n(t)}` }) }]; },
  hommeconfiance: X => { const p = [...X.F, ...X.D].find(q => porteBadge(q, 'deuxsens')) || null, ok = !!p, q = p || X.DD; return [{ nom: '', condition: { dit: 'un Two-way sur la glace', ok }, texte: ok ? `C'est ${X.n(q)} que le coach envoie : ils lancent beaucoup moins deux minutes.` : 'Personne à qui confier la mise en jeu : ils lancent à peine moins.', porteur: q, lecture: [[`${X.n(q)} · Défense`, X.dfs(q)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.76 : 0.96, 2) }]; },
  triocouverture: X => { const p = X.F.find(q => porteBadge(q, 'checker')) || null, ok = !!p, q = p || X.R; return [{ nom: '', condition: { dit: 'un Checker dans le trio qui saute', ok }, texte: ok ? `${X.n(q)} et son trio collent leur 1er trio : il perd ${REGLE.JAMBES_BLOC * 2} de jambes, et ils lancent moins trois minutes.` : 'Sans Checker, la couverture fuit : ils lancent à peine moins.', porteur: q, lecture: [[`${X.n(q)} · Défense`, X.dfs(q)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.suite(X.moins(ok ? 0.88 : 0.97, 3), () => { if (ok) for (const j of X.M[X.o].U.F[0]) perdreJambes(j, REGLE.JAMBES_BLOC * 2); }) }]; },
  centremises: X => { const C = X.F.find(p => p.p === 'C') || X.P, L = (X.M[X.o].U.F[0] || []).find(p => p.p === 'C') || null, pp = chanceDe(X.jeu(C), L ? X.jeu(L) : 10, 0.5), chezMoi = !!X.M.mineure && X.M.mineure.cote !== X.c; return [{ nom: '', texte: chezMoi ? `${X.n(C)} gagne la mise dans ta zone : la rondelle sort, ils lancent moins une minute et demie.` : `${X.n(C)} gagne la mise et la remet à ${X.n(X.DT)} : un tir de la pointe, si la mise est gagnée.`, porteur: C, cible: chezMoi ? null : X.DT, lecture: [[`${X.n(C)} · Jeu`, X.jeu(C)], [L ? `${X.n(L)} · Jeu` : 'leur centre', L ? X.jeu(L) : 10]], part: chezMoi ? null : pp, classe: chezMoi ? 'ferme' : 'att', go: chezMoi ? X.moins(1 - 0.2 * pp, 1.5) : X.chance(X.DT, 1.3, pp, { passeur: C, dit: `${X.n(C)} gagne la mise` }) }]; },
  defmaison: X => { const p = X.D.find(q => porteBadge(q, 'defensif')) || null, ok = !!p, q = p || X.DD; return [{ nom: '', condition: { dit: 'un défenseur Défensif sur la glace', ok }, texte: ok ? `${X.n(q)} ne quitte pas son filet : ils lancent beaucoup moins trois minutes.` : 'Personne ne garde la maison : ils lancent à peine moins.', porteur: q, lecture: [[`${X.n(q)} · Défense`, X.dfs(q)], ['leur attaque', X.attEux]], classe: 'ferme', go: X.moins(ok ? 0.8 : 0.96, 3) }]; },
};
/* Les options d'une carte de jeu ou à condition à cet arrêt : { liste } ou { raison }. */
function optionsDeJeu(M, S, carte, genres) {
  const def = CARTES[carte.cle], c = S.c, o = autre(c), O = M[o], t = M.horloge;
  if (!def.moments.some(g => genres.includes(g))) return { raison: `se joue à : ${NOM_MOMENTS(carte.cle)}` };
  // UNE PUNITION EN COURS : seules les cartes de ce moment-là se jouent (l'avantage, le désavantage), avec l'unité spéciale
  // qui est sur la glace ; leur chance va à ce tireur (`plus`, `plusDN` de la mineure). Avant le 12 déc. 2026, toute carte de
  // jeu était refusée pendant une punition : les treize cartes d'avantage ou de désavantage ne se jouaient jamais là.
  const m = M.mineure, sit = m ? (m.cote === c ? 'avantage' : 'desavantage') : null;
  if (m && !def.moments.includes(sit)) return { raison: 'se joue à forces égales' };
  const proch = uniteSuivante(M, S), u = proch.trio, pd = proch.paire, libre = p => !estAssis(M, p, t + EPS);
  const spe = m && M.cours.profil[c][sit], F = (spe ? spe.F[0].joueurs : S.U.F[u] || []).filter(libre), D = (spe ? spe.D[0].joueurs : S.U.D[pd] || []).filter(libre);
  if (F.length < (m ? 2 : 3) || D.length < 1) return { raison: 'il manque un joueur à l\'unité qui saute' };
  if (def.badges && ![...S.U.F.flat(), ...S.U.D.flat()].some(p => libre(p) && porte(S, p, def))) return { raison: 'personne dans ton club pour la porter' };
  const tir = p => axeDe(p, 'tir'), jeu = p => axeDe(p, 'jeu') ?? axeDe(p, 'tir'), dfs = p => axeDe(p, 'defense'), rob = p => axeDe(p, 'robustesse') ?? cote20(p);
  const par = (l, f) => l.slice().sort((a, b) => (f(b) ?? 0) - (f(a) ?? 0));
  const fin = meilleursFinisseurs(F, 3), T1 = meilleursTrios(S), u1 = T1[0], B = meilleursFinisseurs((S.U.F[u1] || []).filter(libre), 2);
  const P = par(F, jeu).find(p => p !== fin[0]) || F[0];
  const nom = def.nom, poser = [];
  // LE MÉTIER : le joueur de l'unité qui saute qui porte le badge de la carte, au plus haut palier ; `kM`, ce qu'il lui ajoute.
  const pM = p => Math.max(0, ...badgesDe(p).filter(b => def.metier.includes(b.cle)).map(b => b.palier));
  const tenant = def.metier ? [...F, ...D].filter(p => pM(p) > 0).sort((a, b) => pM(b) - pM(a))[0] || null : null;
  const kM = tenant ? 1 + REGLE.METIER * pM(tenant) : 1, fortM = k => (k < 1 ? 1 - (1 - k) * kM : 1 + (k - 1) * kM);
  const annee = Math.max(parseInt(S.saison) || 0, parseInt(O.saison) || 0);
  const X = { M, S, c, o, t, u, u1, F, compte: carte.compte || 0, d: ecartDe(M, c), per: Math.min(2, Math.floor((t + EPS) / 20)), prolong: t >= 60 - EPS, annee, n: nomCourt, tir, jeu, dfs, rob,
    T: fin[0], T2: fin[1], T3: fin[2] || fin[1], P, P2: par(F, jeu)[0] === fin[0] ? P : par(F, jeu)[0], R: par(F, rob)[0], DJ: par(D, jeu)[0], DT: par(D, tir)[0], DD: par(D, dfs)[0], B1: B[0] || fin[0], B2: B[1] || fin[1],
    G: O.G, arr: axeDe(O.G, 'arrets') ?? cote20(O.G), arrMoi: axeDe(S.G, 'arrets') ?? cote20(S.G), defEux: defenseDe(O.U.D.flat()), attEux: attaqueDe(O.U.F[0]), defMoi: defenseDe(S.U.D.flat()), vedette: meilleursFinisseurs(O.U.F.flat())[0],
    marqueurs: F.filter(p => M.journal.buts.some(b => b.cote === c && b.marqueur === p)),
    vsG: p => [[`${nomCourt(p)} · Tir`, tir(p)], [`${nomCourt(O.G)} · Arrêts`, axeDe(O.G, 'arrets') ?? cote20(O.G)]],
    chance: (tireur, q, p, plus = {}) => Object.assign(() => {
      const mm = M.mineure, dn = !!mm && mm.cote !== c;
      // Pendant une punition, le tireur (et son passeur) entrent dans l'unité spéciale qui saute.
      if (mm && !dn) mm.plus.push(tireur, ...(plus.passeur ? [plus.passeur] : []));
      if (dn) (mm.plusDN ||= []).push(tireur);
      S.poses.push({ S, sorte: 'chance', acteur: tireur, origine: 'carte', nom, carte: plus.sans ? null : carte, expire: t + 2.5, paye: null, p, ...(dn ? { dn: true } : {}), cq: { tireur, passeur: plus.passeur || null, q: q * REGLE.Q_JEU * kM, pMax: plus.seul ? REGLE.P_MAX_ECHAPPEE : REGLE.P_MAX_CQ, cle: carte.cle, seul: !!plus.seul, dit: plus.dit || null } }); }, { v: p * q * kM, joueur: tireur, q: q * kM }),
    // `X.vers` : l'unité visée par l'option qui se joue (posée par son `fx`, juste avant `go`) ; rien : tout le club.
    // Chaque geste dit aussi ce qu'il joue, pour le dos de la carte (V36) : `effets` (qui lance plus ou moins, de combien, combien de minutes), `q` (le danger d'une chance), `bulle`.
    vers: null, moins: (k, min) => Object.assign(() => effet(M, o, fortM(k), min, nom, X.vers), { tirs: true, effets: [{ qui: 'eux', k: fortM(k), min }] }), plus: (k, min) => Object.assign(() => effet(M, c, fortM(k), min, nom, X.vers), { tirs: true, effets: [{ qui: 'toi', k: fortM(k), min }] }),
    envoyer: trio => () => envoi(S, [{ trio, nom }]), bulle: min => Object.assign(() => { S.vol = { jusqu: t + min }; M.cours.dire(t, c, `${nomCourt(S.G)} est dans sa bulle pour ${min} minutes`, { carte: nom }); }, { bulle: min }),
    suite: (...l) => { const m = l.find(f => f.mesure != null); return Object.assign(() => { for (const f of l) f(); }, { v: l.find(f => f.v != null)?.v, q: l.find(f => f.q != null)?.q, tirs: l.some(f => f.tirs), effets: l.flatMap(f => f.effets || []), bulle: l.find(f => f.bulle)?.bulle, joueur: l.find(f => f.joueur)?.joueur || null, ...(m ? { mesure: m.mesure, prix: m.prix } : {}) }); } };
  // LA MESURE (V35, mécanique neuve 1) : un gain que le moteur joue, et une chance d'être vu, dite en % sur la carte et tirée
  // pour vrai. Vu, le gain tombe et le prix se paie (par défaut, une mineure à toi). Des arbitres sévères voient plus.
  // L'ÉPOQUE (V35, mécanique neuve 4) : la saison d'un joueur (`p.s`, celle de sa carte ; sinon celle de son club), celle de ton
  // entraîneur (la ligue qu'il a connue, ses règles) et la décennie. Hors du Rogue, l'entraîneur est de la saison de son club.
  X.an = p => parseInt((p && p.s) || S.saison) || annee;
  X.anChef = parseInt(S.chef || S.saison) || annee;
  X.ep = a => `${a}-${String(a + 1).slice(2)}`;
  X.dec = p => Math.floor(X.an(p) / 10) * 10;
  X.D = D;
  // LE CAPITAINE (V35, mécanique neuve 13) : celui que ton club a désigné (`T.capitaine`, au Rogue), sinon le plus d'expérience
  // de tes habillés (ses matchs en carrière, puis sa cote) ; l'adjoint au capitaine (le A) est le suivant. Le leur, pareil.
  const lettres = Q => { const l = [...Q.U.F.flat(), ...Q.U.D.flat()].filter(Boolean), xp = p => ((origineDe(p) || {}).carriere || 0) * 100 + (cote20(p) || 0);
    const d = Q.T && Q.T.capitaine && l.find(p => getPlayerKey(p) === Q.T.capitaine), r = l.filter(p => p !== d).sort((a, b) => xp(b) - xp(a));
    return d ? [d, r[0]] : [r[0], r[1]]; };
  [X.cap, X.capA] = lettres(S); X.capEux = lettres(O)[0];
  X.surGlace = p => !!p && (F.includes(p) || D.includes(p)) && !estAssis(M, p, t + EPS);
  // LA GÉOGRAPHIE (V35, mécanique neuve 9) : ta ville (au Rogue, celle du club de ton entraîneur), la leur, et ce qu'elles sont l'une pour l'autre.
  X.chez = M.local === c; X.geo = entreDeux(S.ville, O.ville); X.lieu = lieuDe(X.chez ? S.ville : O.ville); X.maVille = lieuDe(S.ville); X.leurVille = lieuDe(O.ville);
  const eux = () => { const v = uniteSuivante(M, O); return [...(O.U.F[v.trio] || O.U.F[0]), ...(O.U.D[v.paire] || O.U.D[0])]; };
  X.vu = q => Math.round(borner(q * (M.soir === 'arbitres' ? REGLE.MESURE_SEVERES : 1), REGLE.MESURE_MIN, REGLE.MESURE_MAX) * 100) / 100;
  X.mineureMoi = qui => () => { if (M.mineure) M.cours.dire(M.horloge, c, `${nom} : vu, mais l'arbitre a déjà une punition à servir`, { carte: nom, rate: true }); else punir(M, c, M.horloge, { coupable: qui, carte: `${nom} · vu par l'arbitre`, surGlace: [...F, ...D] }); };
  X.majeureMoi = (qui, expulse = false) => () => { if (M.mineure) M.cours.dire(M.horloge, c, `${nom} : vu, mais l'arbitre a déjà une punition à servir`, { carte: nom, rate: true }); else punir(M, c, M.horloge, { coupable: qui, carte: `${nom} · vu par l'arbitre`, surGlace: [...F, ...D], majeure: true, expulse }); };
  X.blesserEux = p => () => { if (p && !deDeBlessure(M, O, p, {}, M.horloge, 1)) M.cours.dire(M.horloge, c, `${nom} : ${nomCourt(p)} se relève`, { carte: nom }); };
  X.mineureEux = tiree => Object.assign(() => { if (!M.mineure) punir(M, o, M.horloge, { tiree, carte: nom, surGlace: eux() }); }, { mineure: true });
  X.mesure = (q, gain, qui = null, prix = null) => { const v = X.vu(q);
    return Object.assign(() => { if (tirage(M, 'mesure', v)) { if (prix) { M.cours.dire(M.horloge, c, `${nom} : vu par l'arbitre, le coup tombe à l'eau`, { carte: nom, rate: true }); prix(); } else X.mineureMoi(qui)(); } else gain(); },
      { v: gain.v != null ? gain.v * (1 - v) : REGLE.MESURE_VALEUR * (1 + 0.4 - 1.2 * v), mesure: v, prix: prix ? null : 'une mineure à toi', tirs: !!gain.tirs, joueur: gain.joueur || null, q: gain.q, effets: gain.effets || [], bulle: gain.bulle, mineure: !!gain.mineure }); };
  // LE FRELON DÉCHAÎNÉ (V35, la carte qui en change une autre) : ce qui fermait le jeu le leur ouvre, retourné en attaque.
  const dechaine = S.frelon && FAMILLE[carte.cle] === 'def';
  if (dechaine) X.moins = (k, min) => (k < 1 ? X.plus(2 - k, min) : Object.assign(() => effet(M, o, fortM(k), min, nom, X.vers), { tirs: true, effets: [{ qui: 'eux', k: fortM(k), min }] }));
  // Une carte qui ne ferait rien ici le dit (`{ raison }`) au lieu d'offrir une option vide.
  const brut = JEUX[carte.cle](X);
  if (!Array.isArray(brut)) return brut;
  // UNE CARTE, UN JEU (JP, 14 déc. 2026 : *pas de cartes à double effet à choisir*) : une carte qui tendait deux jeux garde le premier.
  const liste = brut.filter(y => !!y).slice(0, 1).map(y => (dechaine ? { ...y, texte: `Déchaînée : ce qui fermait ouvre, tu lances plus. ${y.texte}`, classe: y.classe === 'ferme' ? 'att' : y.classe } : y));
  return { liste: liste.map((y, k) => {
    const cu = y.unite ?? u, cout = y.cout ?? def.cout ?? 0, aBout = cout > 0 && jb(S, 'F')[cu] < REGLE.SEUIL_A_BOUT;
    // Ce qu'elle vise : un patineur la porte, c'est son unité ; sinon (la foule, l'arbitre, ton gardien, ton coach), tout le club ;
    // `vise` de l'option tranche les exceptions. Pendant une punition, les trios ne sautent pas : tout le club.
    const surUnite = !!y.go.tirs && !m && (y.vise ? y.vise === 'unite' : !!y.porteur && y.porteur !== S.G);
    const vise = y.go.tirs ? (surUnite ? { sorte: 'unite', nom: `ton ${nomUnite('F', cu)}` } : { sorte: 'club', nom: 'tout ton club' }) : y.go.joueur ? { sorte: 'joueur', nom: nomCourt(y.go.joueur) } : { sorte: 'club', nom: 'tout ton club' };
    return { cle: `carte:${carte.id}:${k}`, sorte: 'carte', carte, nom, ico: def.ico, texte: y.texte, forte: !!tenant, metier: tenant ? { joueur: tenant, badge: def.metier.find(b => badgesDe(tenant).some(x => x.cle === b)) } : null, porteur: y.porteur || null, cible: y.cible || null, risque: null, lecture: y.lecture, aBout, unite: { g: 'F', u: cu }, part: y.part || null, vise, classe: y.classe, condition: y.condition || null, niveau: def.niveau, mesure: y.go.mesure ?? null, vuDit: y.vuDit || null, sanction: y.go.mesure ? (y.prix || y.go.prix) : null,
      danger: y.go.q ?? null, effets: y.go.effets || [], bulle: y.go.bulle ?? null, mineure: !!y.go.mineure,
      cout: cout ? `${cout > 0 ? '−' : '+'}${Math.abs(cout) * REGLE.JAMBES_CRAN} de jambes au ${nomUnite('F', cu)}${aBout ? ' · à bout' : ''}` : 'sans coût',
      // Ce que la carte a payé suit la pose qui la porte : si le jeu n'a pas lieu, `rembourser` rend les jambes (ou les reprend, d'une carte qui en donnait).
      fx: () => { if (cout) payer(M, S, 'F', cu, -cout, nom); if (aBout) for (const p of S.U.F[cu]) perdreJambes(p, REGLE.JAMBES_CARTE_A_BOUT); if ((y.classe === 'att' || surUnite) && !y.unite && !m) envoi(S, [{ trio: u, paire: pd, nom }]); X.vers = surUnite ? { cote: c, g: 'F', u: cu } : null;
        const avant = S.poses.length; y.go();
        const neuves = S.poses.slice(avant), porte = neuves.find(it => it.carte) || neuves[0];
        if (cout && porte && !porte.paye) porte.paye = { g: 'F', u: cu, n: cout }; } };
  }) };
}
/* L'ARRÊT VU D'UN CLUB, construit à l'horloge arrêtée : { genre, nom, t, situation, etat, options (ses cartes : 2 de base, puis celles de la main qui conviennent ; 4 au plus), main (les autres, avec la raison), eux (ce qu'on sait de lui) }. */
function construire(M, x, c) {
  const S = M[c], o = autre(c), O = M[o], t = M.horloge, d = ecartDe(M, c), genre = x.genres[c], G = GENRES[genre], m = M.mineure;
  const fondus = x.fondus[c] || [], tous = [genre, ...fondus];
  const genres = tous.flatMap(g => genresDe(g, d));
  const score = `${M.pointage[c]}-${M.pointage[o]}`, per = Math.floor((t + EPS) / 20);
  const assis = auCachot(M, c).map(a => `${nomCourt(a.joueur)} au cachot`).join(', ');
  const but = x.but ? ` (${nomCourt(x.but.marqueur)})` : '';
  const SIT = { ouverture: per === 0 ? 'la mise en jeu d\'ouverture' : `la ${ORDF[Math.min(2, per)]} période commence${m ? (m.cote === c ? ', tu reprends en avantage' : ', tu reprends à court d\'un homme') : ''}`,
    mi: x.sifflet ? 'la mi-période, à l\'arrêt de jeu' : 'la mi-période, au changement', avantage: `tu pars en avantage numérique${m && m.entree.joueur ? `, ${nomCourt(m.entree.joueur)} au cachot` : ''}`,
    desavantage: `tu joues à court d'un homme${m && m.entree.joueur ? `, ${nomCourt(m.entree.joueur)} au cachot` : ''}`, reponse: `${O.tag} vient de marquer${but}`, clou: `tu viens de marquer${but}`,
    zone: `${nomCourt(O.G)} a gelé la rondelle : mise en jeu dans leur zone`, tenir: `${nomCourt(S.G)} a gelé la rondelle : mise en jeu dans ta zone`, coup: x.qui ? `${nomCourt(x.qui)} vient d'y goûter, ça brasse` : 'ça brasse',
    finserree: d > 0 ? 'cinq minutes à tenir' : d < 0 ? 'cinq minutes pour revenir' : 'cinq minutes, égalité', derniere: 'une minute, un but de retard', garder: 'une minute à tenir', prolongation: 'le premier but gagne',
    echappee: `${nomCourt(O.G)} arrête ton échappée` };
  const situation = `${t >= 60 - EPS ? 'Prolongation' : instantDit(t)} · ${score} · ${[SIT[genre], ...fondus.map(g => `et ${SIT[g]}`)].join(' · ')}${assis && !/cachot/.test(SIT[genre] + fondus.map(g => SIT[g]).join()) ? ` · ${assis}` : ''}`;
  const proch = uniteSuivante(M, S);
  // Ce que le coach envoie, lu contre ce qu'il affronte : en désavantage, ton unité de désavantage contre leur avantage ; en avantage, ta 1re vague contre leur désavantage.
  const pr = M.cours.profil, moy = (liste, axe) => moyenne(liste.map(p => axeDe(p, axe)));
  const lectureDuCoach = m && m.cote === o ? [['ton désavantage', moy([...pr[c].desavantage.F[0].joueurs, ...pr[c].desavantage.D[0].joueurs], 'desavantage')], ['leur avantage', moy(pr[o].avantage.F[0].joueurs, 'avantage')]]
    : m && m.cote === c ? [['ta 1re vague · Avantage', moy([...pr[c].avantage.F[0].joueurs, ...pr[c].avantage.D[0].joueurs], 'avantage')], ['leur désavantage', moy(pr[o].desavantage.F[0].joueurs, 'desavantage')]]
    : [[`ton ${ORD[proch.trio]} trio · Attaque`, attaqueDe(S.U.F[proch.trio])], ['leur défense', defenseDe(O.U.D.flat())]];
  const options = [{ cle: 'coach', sorte: 'coach', classe: 'coach', nom: 'Laisser le coach faire', ico: '📋', texte: [COACH[genre], ...fondus.map(g => COACH[g])].join(' '), cout: 'rien', lecture: lectureDuCoach, fx: () => {} }];
  for (const g of tous) { const b = baseDe(M, S, g); if (b && options.length < 3) options.push({ ...b, sorte: 'base', classe: CLASSE[b.cle], ico: '🏒' }); }
  if (genre === 'ouverture' && per > 0 && S.ceinture.physio > 0 && Math.min(...jb(S, 'F')) < 75) {
    const u = jb(S, 'F').indexOf(Math.min(...jb(S, 'F').filter((_, i) => S.U.F[i].length)));
    options.push({ cle: 'physio', sorte: 'adjoint', classe: 'repos', jambes: 2 * REGLE.JAMBES_CRAN, nom: ADJOINTS.physio.nom, ico: ADJOINTS.physio.ico, texte: `+${2 * REGLE.JAMBES_CRAN} de jambes à ton ${ORD[u]} trio.`, cout: 'ses joueurs s\'usent un peu pour la suite de la saison', lecture: [[`ton ${ORD[u]} trio · jambes`, jb(S, 'F')[u]], ['après', Math.min(100, jb(S, 'F')[u] + 2 * REGLE.JAMBES_CRAN)]],
      fx: () => { S.ceinture.physio--; payer(M, S, 'F', u, 2, ADJOINTS.physio.nom); S.physio.push(...S.U.F[u]); } });
  }
  if (tous.includes('reponse') && S.ceinture.video > 0 && x.but && !x.but.an && !x.but.desert && M.journal.buts.includes(x.but)) {
    options.push({ cle: 'video', sorte: 'adjoint', classe: 'video', annule: REGLE.VIDEO, nom: ADJOINTS.video.nom, ico: ADJOINTS.video.ico, texte: 'Tu contestes le but : annulé deux fois sur trois.', cout: 'sinon, une mineure de banc', lecture: [['une fois par match', '—'], [`but de ${nomCourt(x.but.marqueur)}`, horloge(x.but.instant)]],
      fx: () => {
        S.ceinture.video--;
        if (MOTEUR.de() < REGLE.VIDEO) { const J = M.journal, b = x.but; J.buts.splice(J.buts.indexOf(b), 1); const l = J.lancers.find(y => y.but && y.cote === b.cote && y.instant === b.instant); if (l) { l.but = false; l.retire = true; } M.pointage[b.cote]--; M.cours.dire(t, c, `Le vidéo conteste : le but de ${nomCourt(b.marqueur)} est ANNULÉ (hors-jeu)`, { carte: ADJOINTS.video.nom, fort: true, annule: b.cote }); }
        else if (!M.mineure) punir(M, c, t, { carte: 'Le vidéo', surGlace: S.U.F[3].length ? S.U.F[3] : S.U.F[0] });
        else M.cours.dire(t, c, 'Le vidéo conteste : le but est bon', { carte: ADJOINTS.video.nom, rate: true });
      } });
  }
  // Le contesteur : comme le vidéo, mais sur le hors-jeu — une chance sur deux, sinon une mineure.
  if (tous.includes('reponse') && S.ceinture.contesteur > 0 && x.but && !x.but.an && !x.but.desert && M.journal.buts.includes(x.but) && !options.some(y => y.cle === 'video')) {
    options.push({ cle: 'contesteur', sorte: 'adjoint', classe: 'video', annule: 0.5, nom: ADJOINTS.contesteur.nom, ico: ADJOINTS.contesteur.ico, texte: 'Tu contestes un hors-jeu : annulé une fois sur deux.', cout: 'sinon, une mineure de banc', lecture: [['une fois par match', '—'], [`but de ${nomCourt(x.but.marqueur)}`, horloge(x.but.instant)]],
      fx: () => {
        S.ceinture.contesteur--;
        if (MOTEUR.de() < 0.5) { const J = M.journal, b = x.but; J.buts.splice(J.buts.indexOf(b), 1); const l = J.lancers.find(y => y.but && y.cote === b.cote && y.instant === b.instant); if (l) { l.but = false; l.retire = true; } M.pointage[b.cote]--; M.cours.dire(t, c, `${ADJOINTS.contesteur.nom} conteste : le but de ${nomCourt(b.marqueur)} est ANNULÉ (hors-jeu)`, { carte: ADJOINTS.contesteur.nom, fort: true, annule: b.cote }); }
        else if (!M.mineure) punir(M, c, t, { carte: ADJOINTS.contesteur.nom, surGlace: S.U.F[3].length ? S.U.F[3] : S.U.F[0] });
        else M.cours.dire(t, c, `${ADJOINTS.contesteur.nom} conteste : le but est bon`, { carte: ADJOINTS.contesteur.nom, rate: true });
      } });
  }
  // Le motivateur : à l'entracte, si tu tires de l'arrière, ton club lance plus cinq minutes.
  if (genre === 'ouverture' && per > 0 && S.ceinture.motivateur > 0 && M.pointage[c] < M.pointage[o] && !options.some(y => y.sorte === 'adjoint')) {
    const retard = M.pointage[o] - M.pointage[c];
    options.push({ cle: 'motivateur', sorte: 'adjoint', classe: 'repos', effets: [{ qui: 'toi', k: 1.2, min: 5 }], nom: ADJOINTS.motivateur.nom, ico: ADJOINTS.motivateur.ico, texte: `Tu tires de l'arrière ${retard} à ${M.pointage[c]} : ton club lance plus les cinq premières minutes.`, cout: `une charge (il en reste ${S.ceinture.motivateur})`, lecture: [['pointage', `${M.pointage[c]} – ${M.pointage[o]}`], ['durée', '5 min']],
      fx: () => { S.ceinture.motivateur--; effet(M, c, 1.2, 5, ADJOINTS.motivateur.nom); M.cours.dire(t, c, `${ADJOINTS.motivateur.nom} galvanise le vestiaire`, { carte: ADJOINTS.motivateur.nom }); } });
  }
  // Le replacement : après un but contre, ta paire de défense en jeu reprend ses jambes.
  if (tous.includes('reponse') && S.ceinture.replacement > 0 && x.but && x.but.cote === autre(c) && !options.some(y => y.sorte === 'adjoint')) {
    const pd = proch.paire != null ? proch.paire : 0, jD = jb(S, 'D')[pd];
    options.push({ cle: 'replacement', sorte: 'adjoint', classe: 'repos', jambes: 2 * REGLE.JAMBES_CRAN, nom: ADJOINTS.replacement.nom, ico: ADJOINTS.replacement.ico, texte: `Ta ${ORD[pd]} paire de défense reprend ses jambes après le but.`, cout: `une charge (il en reste ${S.ceinture.replacement})`, lecture: [[`ta ${ORD[pd]} paire · jambes`, jD], ['après', Math.min(100, jD + 2 * REGLE.JAMBES_CRAN)]],
      fx: () => { S.ceinture.replacement--; payer(M, S, 'D', pd, 2, ADJOINTS.replacement.nom); M.cours.dire(t, c, `${ADJOINTS.replacement.nom} : ta paire de défense reprend ses jambes`, { carte: ADJOINTS.replacement.nom }); } });
  }
  // L'entraîneur des défenseurs : en début de période, ta paire la plus vidée reprend ses jambes.
  if (genre === 'ouverture' && per > 0 && S.ceinture.defenseurs > 0 && Math.min(...jb(S, 'D')) < 75 && !options.some(y => y.sorte === 'adjoint')) {
    const ud = jb(S, 'D').indexOf(Math.min(...jb(S, 'D').filter((_, i) => S.U.D[i].length)));
    options.push({ cle: 'defenseurs', sorte: 'adjoint', classe: 'repos', jambes: 2 * REGLE.JAMBES_CRAN, nom: ADJOINTS.defenseurs.nom, ico: ADJOINTS.defenseurs.ico, texte: `+${2 * REGLE.JAMBES_CRAN} de jambes à ta ${ORD[ud]} paire de défense.`, cout: `une charge (il en reste ${S.ceinture.defenseurs})`, lecture: [[`ta ${ORD[ud]} paire · jambes`, jb(S, 'D')[ud]], ['après', Math.min(100, jb(S, 'D')[ud] + 2 * REGLE.JAMBES_CRAN)]],
      fx: () => { S.ceinture.defenseurs--; payer(M, S, 'D', ud, 2, ADJOINTS.defenseurs.nom); M.cours.dire(t, c, `${ADJOINTS.defenseurs.nom} rafraîchit ta paire`, { carte: ADJOINTS.defenseurs.nom }); } });
  }
  // L'entraîneur des avants : en début de période, ton trio le plus vidé reprend ses jambes.
  if (genre === 'ouverture' && per > 0 && S.ceinture.avants > 0 && Math.min(...jb(S, 'F').filter((_, i) => S.U.F[i].length)) < 75 && !options.some(y => y.sorte === 'adjoint')) {
    const uf = jb(S, 'F').indexOf(Math.min(...jb(S, 'F').filter((_, i) => S.U.F[i].length)));
    options.push({ cle: 'avants', sorte: 'adjoint', classe: 'repos', jambes: 2 * REGLE.JAMBES_CRAN, nom: ADJOINTS.avants.nom, ico: ADJOINTS.avants.ico, texte: `+${2 * REGLE.JAMBES_CRAN} de jambes à ton ${ORD[uf]} trio.`, cout: `une charge (il en reste ${S.ceinture.avants})`, lecture: [[`ton ${ORD[uf]} trio · jambes`, jb(S, 'F')[uf]], ['après', Math.min(100, jb(S, 'F')[uf] + 2 * REGLE.JAMBES_CRAN)]],
      fx: () => { S.ceinture.avants--; payer(M, S, 'F', uf, 2, ADJOINTS.avants.nom); M.cours.dire(t, c, `${ADJOINTS.avants.nom} rafraîchit ton trio`, { carte: ADJOINTS.avants.nom }); } });
  }
  // L'entraîneur des habiletés : ta prochaine carte de badge jouée part forte (★).
  if (S.ceinture.habiletes > 0 && !S.habiletes && !options.some(y => y.sorte === 'adjoint')) {
    options.push({ cle: 'habiletes', sorte: 'adjoint', classe: 'repos', nom: ADJOINTS.habiletes.nom, ico: ADJOINTS.habiletes.ico, texte: ADJOINTS.habiletes.texte, cout: `une charge (il en reste ${S.ceinture.habiletes})`, lecture: [['prochaine carte de badge', '→ ★'], ['forte', 'oui']],
      fx: () => { S.ceinture.habiletes--; S.habiletes = true; M.cours.dire(t, c, `${ADJOINTS.habiletes.nom} prépare le prochain jeu`, { carte: ADJOINTS.habiletes.nom }); } });
  }
  // L'adjoint au tableau : ta prochaine carte de jeu se joue deux fois.
  if (S.ceinture.tableau > 0 && !S.tableau && !options.some(y => y.sorte === 'adjoint')) {
    options.push({ cle: 'tableau', sorte: 'adjoint', classe: 'repos', nom: ADJOINTS.tableau.nom, ico: ADJOINTS.tableau.ico, texte: ADJOINTS.tableau.texte, cout: `une charge (il en reste ${S.ceinture.tableau})`, lecture: [['prochaine carte de jeu', '×2'], ['la deuxième', 'moins dangereuse']],
      fx: () => { S.ceinture.tableau--; S.tableau = true; M.cours.dire(t, c, `${ADJOINTS.tableau.nom} dessine le jeu`, { carte: ADJOINTS.tableau.nom }); } });
  }
  // Le médecin du banc : un blessé du match revient la période suivante (un risque d'aggravation).
  if (tous.includes('reponse') && S.ceinture.medecin > 0 && S.blesses.length > 0 && !options.some(y => y.sorte === 'adjoint')) {
    const b = S.blesses.find(bl => !bl.fini && bl.matchs <= 3);
    if (b) {
      options.push({ cle: 'medecin', sorte: 'adjoint', classe: 'repos', nom: ADJOINTS.medecin.nom, ico: ADJOINTS.medecin.ico, texte: `${nomCourt(b.joueur)} revient au jeu à la prochaine période.`, cout: 'un risque que la blessure s\'aggrave', lecture: [[nomCourt(b.joueur), b.nom], ['retour', 'période suivante']],
        fx: () => {
          S.ceinture.medecin--;
          if (MOTEUR.de() < 0.15) { b.matchs += 5; b.fini = true; S.finis.push(b.joueur); M.cours.dire(t, c, `${ADJOINTS.medecin.nom} : ${nomCourt(b.joueur)} s'aggrave — ${b.matchs} matchs`, { carte: ADJOINTS.medecin.nom, rate: true }); }
          else { S.blesses.splice(S.blesses.indexOf(b), 1); M.cours.dire(t, c, `${ADJOINTS.medecin.nom} : ${nomCourt(b.joueur)} revient au jeu`, { carte: ADJOINTS.medecin.nom, fort: true }); }
        } });
    }
  }
  // Les adjoints élargis (passe 9) : une charge, à l'arrêt de son genre ; un seul offert par arrêt.
  for (const k of ['avantage', 'desavantage', 'mises', 'gardiens', 'eclaireur']) {
    const a = ADJOINTS[k]; if (!(S.ceinture[k] > 0) || !a.genres.some(g => tous.includes(g)) || options.some(y => y.sorte === 'adjoint')) continue;
    if ((k === 'avantage' && !(m && m.cote === c)) || (k === 'desavantage' && !(m && m.cote === o)) || (k === 'gardiens' && S.mur) || (k === 'eclaireur' && S.eclaire > t)) continue;
    const fin = m ? Math.max(0.5, m.entree.fin - t) : 2, zone = tous.includes('zone');
    options.push({ cle: k, sorte: 'adjoint', classe: 'repos', effets: k === 'avantage' ? [{ qui: 'toi', k: 1.25, min: fin }] : k === 'desavantage' ? [{ qui: 'eux', k: 0.8, min: fin }] : k === 'mises' ? [{ qui: zone ? 'toi' : 'eux', k: zone ? 1.2 : 0.85, min: 1.5 }] : [], nom: a.nom, ico: a.ico, texte: a.texte, cout: `une charge (il en reste ${S.ceinture[k]})`,
      lecture: k === 'avantage' ? [['ta 1re vague · Avantage', moy(pr[c].avantage.F[0].joueurs, 'avantage')], ['leur désavantage', moy(pr[o].desavantage.F[0].joueurs, 'desavantage')]] : k === 'desavantage' ? [['ton désavantage', moy(pr[c].desavantage.F[0].joueurs, 'desavantage')], ['leur avantage', moy(pr[o].avantage.F[0].joueurs, 'avantage')]]
        : k === 'gardiens' ? [[`${nomCourt(S.G)} · Arrêts`, axeDe(S.G, 'arrets') ?? cote20(S.G)], ['leur attaque', attaqueDe(O.U.F[0])]] : k === 'mises' ? [[zone ? 'ton attaque' : 'ta défense', zone ? attaqueDe(S.U.F[proch.trio]) : defenseDe(S.U.D.flat())], [zone ? 'leur défense' : 'leur attaque', zone ? defenseDe(O.U.D.flat()) : attaqueDe(O.U.F[0])]] : [['ta défense', defenseDe(S.U.D.flat())], ['leur attaque', attaqueDe(O.U.F[0])]],
      fx: () => { S.ceinture[k]--;
        if (k === 'avantage') effet(M, c, 1.25, fin, a.nom); else if (k === 'desavantage') effet(M, o, 0.8, fin, a.nom); else if (k === 'mises') effet(M, zone ? c : o, zone ? 1.2 : 0.85, 1.5, a.nom);
        else if (k === 'gardiens') S.mur = true; else S.eclaire = t + 5;
        M.cours.dire(t, c, `${a.nom} entre en jeu`, { carte: a.nom }); } });
  }
  // Ta main : ce que tu as pigé de ton paquet, et rien d'autre.
  const main = [];
  for (const carte of S.main) {
    const op = optionDeCarte(M, S, carte, genres, x), usage = usageDe(carte.cle);
    const pareille = options.some(y => y.carte && y.carte.cle === carte.cle);
    if (op.raison || pareille) main.push({ carte, raison: op.raison || 'une autre carte pareille est déjà offerte' });
    else if (op.liste) options.push(...op.liste.map(y => ({ ...y, usage, prix: prixDe(carte.cle) })));
    else options.push({ ...op, classe: CLASSE[carte.cle], usage, prix: prixDe(carte.cle) });
  }
  const defausse = {}; for (const k of O.defausse) defausse[CARTES[k.cle].nom] = (defausse[CARTES[k.cle].nom] || 0) + 1;
  const leur = c === M.local ? uniteSuivante(M, O) : null, sien = uniteSuivante(M, S);
  // LEUR INTENTION, CARTE D'OUVERTURE (V35 ; JP, question 3) : aux gros matchs de la run, le club qui a une intention la joue à
  // l'ouverture de chaque période, et c'est sa seule carte ; elle pèse sa période, puis se lève (`leverLIntention`).
  const intentionDe = q => (genre === 'ouverture' && x.rdv && per <= 2 && M.intentions && M.intentions[q] ? M.intentions[q](per) : null);
  const I = c !== M.humain ? intentionDe(c) : null;
  if (I) options.splice(0, options.length, { cle: 'intention', sorte: 'intention', classe: 'coach', nom: I.nom, ico: I.ico, texte: I.texte, cout: 'rien', lecture: [],
    fx: () => { if (M.intention) leverLIntention(M); M.intention = { jusqu: 20 * (per + 1), retirer: I.poser() }; profiler(M); M.cours.dire(t, c, `${I.ico} ${I.nom} : ${I.texte}`, { carte: I.nom }); } });
  const Ieux = intentionDe(o);
  // La phase : chaque carte dit si l'arrêt se joue dans la sienne, et sa chance de partir affichée est celle qui sera tirée.
  const phase = x.phase ? x.phase[c] : null;
  for (const y of options) if (y.sorte === 'carte') { const k = forceDePhase(y.carte.cle, phase); y.phase = { sienne: phaseDeCarte(y.carte.cle), k }; if (y.part && k !== 1) y.part = Math.min(0.95, y.part * k); }
  for (const y of options) if (y.sorte === 'carte' && (!y.condition || y.condition.ok)) { if (ELAN_CARTES.has(y.carte.cle)) y.elan = ELAN.CARTE; else if (y.carte.cle === 'arret' && signe(c) * elanDe(M, t) < 0) y.elan = 'coupe'; }
  for (const y of options) if (y.lecture) y.lecture = voiler(M, c, y.lecture);
  return { genre, rdv: !!x.rdv, fondus, nom: G.nom + (fondus.length ? ` · ${fondus.map(g => GENRES[g].nom.toLowerCase()).join(' · ')}` : ''), c, t, situation, budget: REGLE.BUDGET + (S.elanPlein ? 1 : 0), elan: Math.round(signe(c) * elanDe(M, t)), phase, etat: etatDuChoix(M), options, main,
    brassage: genre === 'ouverture' && per > 0 && S.echanges > 0, toi: { trio: sien.trio, paire: sien.paire }, coach: sansVoulu(S, () => { const v = uniteSuivante(M, S); return { trio: v.trio, paire: v.paire }; }), eux: { paquet: O.paquet.length, defausse, unite: leur ? { trio: leur.trio, paire: leur.paire } : null, intention: Ieux ? { nom: Ieux.nom, ico: Ieux.ico, texte: Ieux.texte } : null }, mineure: m ? { cote: m.cote, reste: m.entree.fin - t } : null };
}
/* Leur intention a pesé sa période : ses effets se lèvent, et le profil du moteur se refait sans elle. */
function leverLIntention(M) {
  M.intention.retirer();
  M.intention = null;
  profiler(M);
}

/* ---------- LA TABLE DES RENCONTRES : ce que la PAIRE de cartes change à ce que le moteur va tirer ---------- */
const CLASSE = { coach: 'coach', entree: 'unite', pousser: 'unite', premiere: 'unite', meilleurs: 'unite', tete: 'unite', court: 'unite', fermer: 'ferme', defensif: 'ferme', prepare: 'att', dur: 'dur', filet: 'filet', physio: 'repos', video: 'video',
  tir: 'att', passe: 'att', ecran: 'att', mise: 'att', echappee: 'att', reservoir: 'att', coin: 'coin', policier: 'policier', bloc: 'bloc', ombre: 'ombre', vol: 'vol', arret: 'repos',
  contesteur: 'video', motivateur: 'repos', replacement: 'repos', defenseurs: 'repos', avants: 'repos', habiletes: 'repos', tableau: 'repos', medecin: 'repos',
  misesechec: 'dur', chrono: 'repos', boxeur: 'policier', tirs: 'repos', preparateur: 'repos', soigneur: 'repos',
  changements: 'repos', degagements: 'repos', sortieadj: 'repos', lecteur: 'repos', defoff: 'repos', portier: 'repos', rechauffadj: 'repos', oreille: 'repos', ancien: 'repos', vieuxchum: 'repos',
  mesurepalette: 'dur', coupquiblesse: 'dur', messagerech: 'dur', sixquatre: 'att', tropjoueurs: 'ferme', defpenalite: 'att', changdegag: 'ferme', tirprovoque: 'att', gardtemps: 'filet', coudetete: 'dur', coupmains: 'dur', harponnage: 'dur',
  gardienmarque: 'filet', gardienbagar: 'policier', relayeur: 'filet', grandgardien: 'ferme', batoneleve: 'dur', arbitrerattrape: 'repos', paroleauc: 'repos', rapportarbitre: 'dur', mineuredouble: 'att', arbitrerecrue: 'dur', hymne: 'repos', oleole: 'ferme', chapeaux: 'att', foulesifflegardien: 'ferme', silence: 'ferme', unedulendemain: 'repos', citationfache: 'dur', coachpique: 'dur', entrevueentracte: 'repos',
  palette93: 'att', jambieres: 'ferme', bousculer: 'dur', chronomaison: 'ferme', vestiairevisiteurs: 'ferme', arbitremaison: 'dur',
  gloria: 'repos', batonchanceux: 'att', baspaslaves: 'ferme', serieblanchissages: 'ferme', trentecinq: 'repos', dixprolong: 'att', longueroute: 'repos', longueserie: 'repos', pression: 'att', djarena: 'repos',
  batonbois: 'att', courbedavant: 'att', demonblond: 'att', memedecennie: 'repos', joueurtemps: 'att', papillon: 'ferme', tolerancezero: 'att', lumiererouge: 'att', vieuxdelavieille: 'unite', coachchiffres: 'repos', deuxarbitres: 'dur', jeuouvert: 'att', improvise: 'jeu', frelon: 'att', polissage: 'repos', butenvol: 'att', pacte: 'att', aumonier: 'repos', echecderriere: 'dur', coupgenou: 'dur', jeurobuste: 'dur', airrocheuses: 'ferme', invasion: 'ferme', bataille: 'att', decalage: 'ferme', chauffeur: 'repos', europeens: 'att', cinqmoscou: 'att', gauchers: 'att', vieuxrouteurs: 'ferme', lettre: 'ferme', achandail: 'att', discours: 'repos', chefvestiaire: 'ferme', duelcapitaines: 'att',
  plombier: 'unite', butgarage: 'att', herosobscur: 'att', presenceenergie: 'dur', sacrifice: 'ferme', troisiemepaire: 'repos', porteurdeau: 'att', trioplombiers: 'dur', quatretrios: 'unite', chacunmetier: 'unite', mangerbande: 'dur', mainspremier: 'att', quartarriere: 'att', tictactoe: 'att', hommeconfiance: 'ferme', triocouverture: 'ferme', centremises: 'unite', defmaison: 'ferme' };
export const RENCONTRES = {
  ouvert: { paires: [['att', 'att']], texte: 'Deux cartes d\'attaque : une chance de chaque côté, et deux minutes de jeu ouvert, plus de lancers pour les deux.' },
  etouffee: { paires: [['att', 'ombre']], texte: 'Une chance contre L\'ombre : étouffée, elle est deux fois moins dangereuse.' },
  bloquee: { paires: [['att', 'bloc']], texte: 'Une chance contre Le tir bloqué : le défenseur se jette devant, pas de lancer ; il y laisse des plumes et risque le pied.' },
  serree: { paires: [['att', 'ferme']], texte: 'Une chance contre un jeu fermé : elle vient de plus loin, moins dangereuse.' },
  duel: { paires: [['policier', 'policier']], texte: 'Deux policiers : ils se trouvent, une seule bagarre, le gagnant lève son banc.' },
  melee: { paires: [['coin', 'coin']], texte: 'Deux joueurs dans le coin : mêlée, deux minutes chacun, on reste à cinq contre cinq.' },
  surveillee: { paires: [['att', 'unite']], texte: 'Une chance contre leur meilleure unité sur la glace : surveillée de près, elle est moins dangereuse.' },
  retournee: { paires: [['coin', 'dur']], texte: 'Aller dans le coin contre un club qui répond dans le jeu : le coin se retourne plus souvent contre celui qui y va.' },
  libre: { paires: [], texte: 'Chacun pose le sien, rien ne se gêne : le moteur tire les deux.' },
};
function rencontre(a, b) {
  for (const [cle, r] of Object.entries(RENCONTRES)) for (const [p, q] of r.paires) if ((p === a && q === b) || (p === b && q === a)) return cle;
  return 'libre';
}
// Toutes les rencontres d'un arrêt, chacune une fois, dans l'ordre où tes cartes ont été mises au jeu ; « libre » si rien ne se croise.
function rencontresDe(as, bs) {
  const rs = [...new Set(as.flatMap(a => bs.map(b => rencontre(a, b))))].filter(k => k !== 'libre');
  return rs.length ? rs : ['libre'];
}
/* LES DEUX CARTES SE RETOURNENT à la seconde de l'arrêt : chacune se paie et pose le sien, puis la paire change ce que le moteur tirera. */
function appliquerLaPaire(M, x, cles) {
  const t = M.horloge, C = M.cours, J = M.journal, ordre = [autre(M.local), M.local], op = {}, neuves = {}, per = Math.floor((t + EPS) / 20);
  // PLUSIEURS CARTES À UN ARRÊT (JP, 14 déc. 2026 : *plusieurs cartes qui s'additionnent*) : chaque club joue, dans l'ordre, autant de
  // cartes de sa main que son budget en paie, et au plus une option d'office (une carte de situation, un adjoint, le coach), gratuite.
  // CHAQUE CARTE RENCONTRE LA LEUR (JP, 14 déc. 2026 : *chaque carte rencontre*) : toutes les classes jouées d'un côté croisent toutes
  // celles de l'autre (`rencontresDe`) ; la première jouée ne fait que nommer l'arrêt. Un choix hors budget ou en double est ignoré.
  const ops = {};
  for (const c of ordre) {
    const prises = []; let reste = x.m[c].budget, office = false;
    for (const cle of [].concat(cles[c] ?? [])) {
      const o = x.m[c].options.find(y => y.cle === cle);
      if (!o || prises.includes(o)) continue;
      if (o.sorte !== 'carte') { if (!office) { office = true; prises.push(o); } continue; }
      if (o.prix > reste || prises.some(y => y.carte === o.carte)) continue;
      reste -= o.prix; prises.push(o);
    }
    // « Laisser le coach faire » ne s'ajoute à rien : c'est passer son tour.
    ops[c] = prises.length > 1 ? prises.filter(o => o.sorte !== 'coach') : prises.length ? prises : [x.m[c].options[0]];
    op[c] = ops[c][0];
  }
  const cl = { A: op.A.classe, B: op.B.classe }, cls = { A: ops.A.map(o => o.classe), B: ops.B.map(o => o.classe) }, rs = rencontresDe(cls.A, cls.B), r = rs[0], trace = {};
  const fiche = c => ({ cle: op[c].cle, sorte: op[c].sorte, classe: cl[c], nom: op[c].nom, ico: op[c].ico || '', carte: op[c].carte ? op[c].carte.cle : null, porteur: op[c].porteur || null, plus: ops[c].slice(1).map(o => ({ cle: o.cle, sorte: o.sorte, nom: o.nom, ico: o.ico || '', carte: o.carte ? o.carte.cle : null, porteur: o.porteur || null })), offertes: x.m[c].options.filter(y => y.sorte === 'carte').map(y => y.carte.cle), options: x.m[c].options.length, genre: x.genres[c] });
  const A = { t, genres: x.genres, rdv: !!x.rdv, fondus: x.fondus, cartes: { A: fiche('A'), B: fiche('B') }, rencontre: r, rencontres: rs, trace, etat: x.m.A.etat, texte: rs.map(k => RENCONTRES[k].texte).join(' '), buts0: J.buts.length };
  C.dire(t, null, `${x.m.A.nom}`, { sorte: 'paire', arret: A });
  M.paire = cls;
  for (const c of ordre) {
    const S = M[c], avant = new Set(S.poses);
    for (const o of ops[c]) {
    if (o.sorte === 'carte') { S.jouePer[Math.min(2, per)] = (S.jouePer[Math.min(2, per)] || 0) + 1; const k = S.main.indexOf(o.carte); if (k >= 0) S.main.splice(k, 1); if (S.polie && o.carte.cle !== 'polissage') { S.polie = false; S.pioche.push(o.carte); C.dire(t, c, `Le polissage : ${CARTES[o.carte.cle].nom} revient sur ton paquet, tu la repiges au prochain arrêt`, { carte: 'Le polissage' }); } else if (usageDe(o.carte.cle) === 'unefois') S.epuisees.push(o.carte.cle); else S.defausse.push(o.carte); if (CARTES[o.carte.cle].sorte && o.carte.cle !== 'improvise') M.derniereCarte = { cle: o.carte.cle, c }; S.cartesJouees++; S.jouees[o.carte.cle] = (S.jouees[o.carte.cle] || 0) + 1; C.donner(S, o.carte.cle, 'n'); }
    const vues = new Set(S.poses), e0 = M.effets.length;
    o.fx();
    if (o.elan === 'coupe') { M.elans.push({ t, v: elanDe(M, t) * ELAN.COUPE }); C.dire(t, c, `${o.nom} : leur élan est coupé`, { carte: o.nom }); }
    else if (o.elan) { pousser(M, c, o.elan, t); C.dire(t, c, `${o.nom} : l'élan passe du côté de ${S.tag}`, { mineur: true, moteur: true }); }
    const kPhase = o.phase ? o.phase.k : 1;
    if (kPhase !== 1) {
      for (const it of S.poses) if (!vues.has(it)) it.kPhase = kPhase;
      for (const e of M.effets.slice(e0)) { if (e.jusqu != null) e.jusqu = e.de + (e.jusqu - e.de) * kPhase; else { e.minutes *= kPhase; e.glace *= kPhase; } }
      C.dire(t, c, kPhase > 1 ? `${o.nom} : jouée ${PHASES[o.phase.sienne]}, sa phase` : `${o.nom} : jouée à contre-pied`, { mineur: true, moteur: true });
    }
    if (S.tableau && o.sorte === 'carte' && CARTES[o.carte.cle].sorte) { S.tableau = false; const avant2 = S.poses.length; o.fx(); for (let k = avant2; k < S.poses.length; k++) { const it = S.poses[k]; if (it.cq) it.cq.q *= 0.7; } C.dire(t, c, `${ADJOINTS.tableau.nom} : le même jeu, une deuxième fois`, { carte: ADJOINTS.tableau.nom }); }
    if (REGLE.K_BASE < 1 && o.sorte === 'base' && ['entree', 'pousser', 'tete', 'court', 'prepare'].includes(o.cle)) effet(M, autre(c), REGLE.K_BASE, 2, o.nom);
    for (const it of S.poses) if (!vues.has(it)) it.jouee = o.classe;
    // LES COUPS (JP, 14 déc. 2026 : *les jambes, c'est l'endurance et points de vie en même temps* ; *décisions, coups, temps de glace*) : une carte
    // dure (répondre dans le jeu, le policier, le coin, un coup) fait mal au trio d'en face qui saute ; chacun y laisse COUP_JAMBES, moins la
    // moitié de sa robustesse sur 20 : un costaud encaisse, un léger paie.
    if (['dur', 'policier', 'coin'].includes(o.classe) && (o.sorte === 'carte' || o.sorte === 'base')) {
      const O2 = M[autre(c)], v = uniteSuivante(M, O2), cibles = O2.U.F[v.trio] || []; let perdu = 0;
      for (const p of cibles) { const n = Math.max(REGLE.COUP_MIN, REGLE.COUP_JAMBES - (axeDe(p, 'robustesse') ?? 10) / 2); perdreJambes(p, n); perdu += n; }
      if (cibles.length) { C.dire(t, c, `${o.nom} : leur ${ORD[v.trio]} trio y laisse ${Math.round(perdu / cibles.length)} de jambes`, { carte: o.nom }); if (o.sorte === 'carte') C.donner(S, o.carte.cle, 'coups', Math.round(perdu / cibles.length)); }
    }
    // Ce que la carte a posé, pour le sommaire : des minutes où tu lances plus, des minutes où ils lancent moins.
    if (o.sorte === 'carte') for (const e of M.effets.slice(e0)) { const min = e.minutes ?? e.jusqu - e.de; if (e.cible === c && e.k > 1) C.donner(S, o.carte.cle, 'plus', min); else if (e.cible !== c && e.k < 1) C.donner(S, o.carte.cle, 'moins', min); }
    }
    S.deSuite = ops[c].some(o => o.sorte === 'carte') ? S.deSuite + 1 : 0;
    if (S.deSuite >= 2 && retirerUneMaudite(S, 'crampe')) { S.deSuite = 0; C.dire(t, c, 'Deux cartes de suite : la crampe passe, elle quitte le match', { carte: 'La crampe' }); }
    neuves[c] = S.poses.filter(it => !avant.has(it));
    if (REGLE.K_JEU < 1 && neuves[c].some(it => it.sorte === 'chance' && it.origine === 'carte')) effet(M, c, REGLE.K_JEU, REGLE.FENETRE_JEU, 'Le jeu dessiné');
    for (const it of neuves[c]) it.arret = M.arrets.length;
  }
  M.paire = null;
  // La paire.
  for (const c of ['A', 'B']) {
    const o = autre(c), ch = neuves[c].filter(it => it.sorte === 'chance' && it.jouee === 'att'), leurs = k => ops[o].filter(y => y.classe === k);
    if (!ch.length) continue;
    if (M[o].eclaire > t) for (const it of ch) it.cq.q *= 0.7;
    if (leurs('ombre').length) { for (const it of ch) { it.cq.q *= REGLE.K_ETOUFFE; it.etouffe = leurs('ombre')[0].porteur; } trace.q = REGLE.K_ETOUFFE; }
    leurs('bloc').forEach((b, k) => { if (ch[k]) { ch[k].bloque = b.porteur; ch[k].blocFort = !!b.forte; trace.bloque = true; } });
    if (leurs('ferme').length) { for (const it of ch) it.cq.q *= REGLE.K_SERRE; trace.q = REGLE.K_SERRE; }
    if (leurs('unite').length && REGLE.K_SURVEILLE < 1) { for (const it of ch) it.cq.q *= REGLE.K_SURVEILLE; trace.q = REGLE.K_SURVEILLE; }
  }
  for (const c of ['A', 'B']) if (cls[c].includes('coin') && cls[autre(c)].includes('dur') && REGLE.RETOURNE > 1) { for (const it of neuves[c]) if (it.sorte === 'coin') it.retourne = true; trace.retourne = true; }
  if (rs.includes('ouvert')) { effet(M, 'A', REGLE.K_OUVERT, 2, 'Jeu ouvert'); effet(M, 'B', REGLE.K_OUVERT, 2, 'Jeu ouvert'); trace.ouvert = true; }
  if (rs.includes('duel')) { const a = neuves.A.find(it => it.sorte === 'policier'), b = neuves.B.find(it => it.sorte === 'policier'); if (a && b) { a.cible = b.acteur; M.B.poses.splice(M.B.poses.indexOf(b), 1); trace.duel = true; } }
  if (rs.includes('melee')) {
    const a = neuves.A.find(it => it.sorte === 'coin'), b = neuves.B.find(it => it.sorte === 'coin');
    if (a && b) {
      M.A.poses.splice(M.A.poses.indexOf(a), 1); M.B.poses.splice(M.B.poses.indexOf(b), 1);
      J.physique.push({ type: 'melee', cote: 'A', instant: t, joueur: a.acteur, cible: b.acteur, minutes: MOTEUR.MELEE_MINUTES, presence: M.presences.length - 1, arret: true });
      M.cachot.push({ joueur: a.acteur, cote: 'A', t0: t, t1: t + MOTEUR.MELEE_MINUTES, quoi: 'mêlée' }, { joueur: b.acteur, cote: 'B', t0: t, t1: t + MOTEUR.MELEE_MINUTES, quoi: 'mêlée' });
      C.dire(t, null, `${nomCourt(a.acteur)} et ${nomCourt(b.acteur)} se retrouvent dans le même coin : mêlée, deux minutes chacun, au cachot jusqu'à ${horloge(t + MOTEUR.MELEE_MINUTES)}`, { mineur: true, acteursA: [a.acteur], acteursB: [b.acteur] });
      trace.melee = true;
    }
  }
  for (const c of ordre) {
    const S = M[c];
    if (x.genres[c] === 'ouverture' && c !== M.humain && per > 0 && S.robot !== 'coach') brasserAuto(M, S);
    if (S.elanPlein && x.m[c].budget > REGLE.BUDGET) { S.elanPlein = false; M.elans.push({ t, v: 0 }); }
    S.suivante = null;
  }
  M.dernierArret = t;
  if (!x.rdv && t < 53) M.dyn++;
  if (x.signal) { const k = x.signal.type === 'pun' ? `pun${per}` : x.signal.type; M.vus[k] = (M.vus[k] || 0) + 1; }
  M.arrets.push(A);
}
/* Après un brassage à l'arrêt : les cartes offertes se refont sur les trios neufs. */
function rafraichir(M) { const x = M.attente; if (x && M.humain) { x.m[M.humain] = construire(M, x, M.humain); montrerLeurChoix(M, x); } return x; }
/* Les classes d'un choix (une clé ou plusieurs) : ce que l'autre banc en lit. */
const classesDuChoix = (m, choix) => [].concat(choix ?? []).map(cle => (m.options.find(y => y.cle === cle) || {}).classe).filter(Boolean);
/* Chez toi, le dernier changement est à toi : l'arrêt te montre ce qu'ils jouent (`eux.joue`), déjà tiré, avant ton choix. */
function montrerLeurChoix(M, x) {
  const h = M.humain, o = h && autre(h);
  if (!h || h !== M.local || !x.robot[o]) return;
  x.m[h].eux.joue = [].concat(x.robot[o]).map(cle => x.m[o].options.find(y => y.cle === cle)).filter(y => y && y.sorte !== 'coach' && y.sorte !== 'intention').map(y => ({ nom: y.nom, ico: y.ico || '', classe: y.classe }));
}
/* LES ROBOTS : 'coach' laisse toujours faire ; 'hasard' joue une carte de base au hasard ; 'lecture' lit l'arrêt, selon son identité (aussi 'lecture-rdv', 'lecture-match'). */
function robotChoisit(M, m, de = MOTEUR.de, vu = null) {
  const S = M[m.c], r = S.robot, d = ecartDe(M, m.c), base = m.options.filter(x => x.sorte === 'base'), cartes = m.options.filter(x => x.sorte === 'carte'), adj = m.options.filter(x => x.sorte === 'adjoint'), I = S.identite || {};
  if (m.options[0].sorte === 'intention') return m.options[0].cle;
  if (r === 'coach' || (r === 'lecture-rdv' && !m.rdv) || (r === 'lecture-match' && m.rdv)) return 'coach';
  if (r === 'hasard') { const l = m.options.filter(x => x.sorte === 'coach' || x.sorte === 'base'); return l[Math.floor(de() * l.length)].cle; }
  // Passe 10 : une carte à condition remplie passe devant ; pas remplie, le robot ne la joue pas.
  // `vu` : les classes de ce que l'autre banc vient de jouer, quand le robot choisit en second. Il préfère alors ce qui y répond
  // (la table des rencontres : fermer, couvrir ou bloquer une chance, répondre dans le jeu à qui va dans le coin).
  // Sans carte qui réponde à une attaque, il y ajoute son option d'office qui la gêne (fermer le jeu, envoyer sa meilleure unité), si ses jambes la paient.
  const contre = y => ['ombre', 'bloc', 'ferme', 'unite'].includes(y.classe || CLASSE[y.carte.cle]), attaque = !!vu && REGLE.LIT_CLASSE > 0 && vu.includes('att');
  const repond = x => ((attaque && contre(x)) || (vu && vu.includes('coin') && (x.classe || CLASSE[x.carte.cle]) === 'dur') ? REGLE.LIT_CLASSE : 0);
  const e = Math.max(...jb(S, 'F'));
  const oui = b => ({ entree: e >= 87, pousser: e >= 75 && d <= 0, premiere: true, meilleurs: true, tete: e >= 62, fermer: m.t >= 40 || d > 0 || attaque, defensif: true, prepare: e >= 50, dur: (I.dur || 0) >= 0.7, court: true, filet: true }[b.cle]);
  const office = attaque ? base.find(y => contre(y) && oui(y)) : null;
  const gout = x => ({ att: I.att || 0, def: I.def || 0, rob: I.dur || 0, jeu: 0.3 }[FAMILLE[x.carte.cle]] || 0) + de() * 0.5 + (x.condition ? 1 : 0) + repond(x);
  const reserve = x => !x.unite || jb(S, x.unite.g)[x.unite.u] - CARTES[x.carte.cle].cout * REGLE.JAMBES_CRAN >= REGLE.RESERVE_ROBOT;
  // Seules deux cotes se comparent : une lecture en mots (« le A », « à domicile », « le bois ») ne décide rien (comparée, elle rendait NaN et la carte ne se jouait jamais).
  const lit = x => { const a = x.lecture && x.lecture[0] && x.lecture[0][1], b = x.lecture && x.lecture[1] && x.lecture[1][1];
    return (x.classe || CLASSE[x.carte.cle]) !== 'att' || typeof a !== 'number' || typeof b !== 'number' || a >= b - REGLE.MARGE_ROBOT; };
  const jouables = cartes.filter(x => !x.aBout && !(x.condition && !x.condition.ok) && reserve(x) && lit(x) && !(x.risque && x.risque.blessure > 0.2) && !(['bloc', 'ombre', 'vol'].includes(x.carte.cle) && m.rdv));
  if (jouables.length) {
    // Il dépense son budget dans l'ordre de son goût, une option par carte.
    const prises = []; let reste = m.budget;
    for (const x of jouables.sort((a, b) => gout(b) - gout(a))) {
      if (x.prix > reste || prises.some(y => y.carte === x.carte)) continue;
      prises.push(x); reste -= x.prix;
    }
    if (prises.length) return [...prises.map(y => y.cle), ...(office && !prises.some(contre) ? [office.cle] : [])];
  }
  if (adj.length && (adj[0].cle === 'physio' || d <= 0)) return adj[0].cle;
  const b = office || base[0];
  if (!b) return 'coach';
  return oui(b) ? b.cle : 'coach';
}

/* Le choix du robot qui lit, pour ton côté (les robots de la run · bêta) : son goût tire sur `de`, jamais sur les dés du match, pour que la reprise rejoue le même match. */
export const choixDuRobot = (M, de) => robotChoisit(M, M.attente.m[M.humain], de);

/* ---------- la feuille de fin ---------- */
function momentsDuMatch(M) {
  const J = M.journal, gagnant = J.buts.slice().sort((a, b) => a.instant - b.instant).filter(b => b.cote === M.vainqueur)[Math.min(M.pointage.A, M.pointage.B) - (M.barrage ? 1 : 0)];
  const toutes = M.lignes.filter(l => !l.mineur && !['presence', 'paire', 'sirene', 'choix'].includes(l.sorte) && !l.arret && !l.rendu);
  const poids = l => {
    const estGagnant = l.but && gagnant && Math.abs(l.t - gagnant.instant) < 1e-6;
    return (l.grave ? 9 : 0) + (l.sorte === 'blessure' ? 3 : 0) + (estGagnant ? 7 : 0) + (l.fort ? 5 : 0) + (l.but ? 3 : 0) + (l.but && l.carte ? 2 : 0) + (l.carte ? 1 : 0) + l.t / 40;
  };
  return toutes.map(l => [poids(l), l]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).sort((a, b) => a.t - b.t)
    .map(l => ({ cote: l.cote, texte: l.texte, carte: l.carte || null, but: !!l.but, periode: l.t >= 60 ? 4 : Math.floor(l.t / 20) + 1, grave: !!l.grave }));
}
function etoilesDuMatch(M) {
  const J = M.journal, notes = new Map();
  const noter = (p, cote, k, n = 1) => { if (!p) return; const x = notes.get(p) || { joueur: p, cote, buts: 0, passes: 0, arrets: 0, note: 0 }; x[k] += n; notes.set(p, x); };
  const buts = J.buts.slice().sort((a, b) => a.instant - b.instant);
  for (const b of buts) { noter(b.marqueur, b.cote, 'buts'); for (const p of b.passeurs || []) noter(p, b.cote, 'passes'); }
  for (const x of notes.values()) x.note = 3 * x.buts + 2 * x.passes;
  const perdant = Math.min(M.pointage.A, M.pointage.B), gagnant = buts.filter(b => b.cote === M.vainqueur)[perdant];
  if (gagnant && notes.has(gagnant.marqueur)) { notes.get(gagnant.marqueur).note += 2; notes.get(gagnant.marqueur).gagnant = true; }
  for (const S of cotes(M)) {
    if (!S.G) continue;
    const contre = buts.filter(b => b.cote !== S.c && !b.desert).length, arrets = J.arrets[S.c] || 0;
    notes.set(S.G, { joueur: S.G, cote: S.c, buts: 0, passes: 0, arrets, contre, gardien: true, note: arrets * 0.16 - contre * 1.1 + (M.vainqueur === S.c ? 1.5 : 0) });
  }
  return [...notes.values()].sort((a, b) => b.note - a.note || (b.cote === M.vainqueur) - (a.cote === M.vainqueur)).slice(0, 3);
}
export function feuilleDeFin(M) {
  const J = M.journal;
  const buts = J.buts.slice().sort((a, b) => a.instant - b.instant).map(b => ({ cote: b.cote, marqueur: b.marqueur, passeurs: b.passeurs || [], instant: b.instant, periode: b.instant >= 60 ? 4 : Math.floor(b.instant / 20) + 1, an: !!b.an, dn: !!b.dn, desert: !!b.desert, carte: b.carte || null, origine: b.origine || null, ligne: b.ligne ?? null }));
  return { pointage: { ...M.pointage }, vainqueur: M.vainqueur, prolongation: M.prolongation, barrage: M.barrage, fusillade: J.fusillade || null,
    tirs: { A: tirsDe(M, 'A'), B: tirsDe(M, 'B') }, arrets: { ...J.arrets }, buts, blessures: M.blessures.slice(), arretsDeJeu: M.arrets.slice(),
    moments: momentsDuMatch(M), cq: { A: { ...M.A.cq }, B: { ...M.B.cq } }, cartes: { A: M.A.cartesJouees, B: M.B.cartesJouees },
    etoiles: etoilesDuMatch(M), tirsPar: { A: J.tirs.A.slice(1, 5), B: J.tirs.B.slice(1, 5) },
    rendement: Object.fromEntries(['A', 'B'].map(c => [c, Object.entries(M[c].donne).map(([cle, d]) => ({ cle, nom: (CARTES[cle] || { nom: cle }).nom, ...d })).sort((a, b) => b.buts - a.buts || b.n - a.n)])) };
}
export { jambes as jambesDe, nomUnite };
