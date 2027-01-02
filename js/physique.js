/**
 * SUR GLACE — LA PHYSIQUE ET LES RÈGLES (31 oct. 2026). JP : *faire un jeu 2D avec une physique crédible, pas refaire
 * un jeu de 30 ans* ; puis *avoir toutes les mécaniques de hockey*. Le match vu de haut, joué à la manette, où la glace
 * se SENT : la rondelle glisse et meurt, la bande rend, le patineur a de l'inertie et un rayon de virage, une mise en
 * échec est une collision avec des masses. Et tout ce qu'un match de hockey a : deux vrais clubs de vrais joueurs,
 * leurs trios et leurs paires qui se fatiguent et changent, la passe à un coéquipier, le changement de joueur, la mise
 * en jeu, le hors-jeu, le dégagement refusé, les punitions et l'avantage numérique (la punition à retardement comprise),
 * le harponnage, la mise en échec et ses punitions, l'horloge, les périodes qui changent de côté, la prolongation à
 * trois contre trois, les tirs de barrage.
 *
 * Rien ici ne lit l'écran : des mètres, des secondes, des kilogrammes, un pas de temps fixe (`PAS`, 120 par seconde)
 * et un hasard semé (`de`, de la graine). Les mêmes entrées sur la même graine rejouent le même match, en Node comme
 * au navigateur — `check_physique` le prouve, et chaque chiffre d'en bas s'y mesure. Les neuf autres patineurs sont
 * joués par js/glace-ia.js, une fonction pure que le match reçoit (`ia`), jamais importée d'ici.
 *
 * CE QUE « CRÉDIBLE » VEUT DIRE (les chiffres sont dans les constantes plus bas, et nulle part ailleurs ; `reglesDeLaGlace` les
 * dit à l'écran) : la rondelle glisse et meurt (`RONDELLE`), la bande et le poteau rendent une part de sa vitesse, le filet
 * l'arrête ; le patineur a une masse, une pointe, une poussée, une erre, un frein, un rayon de virage (`PATIN`) ; la mise en
 * échec voulue se chronomètre et la collision de course échange l'élan de deux masses (`ECHEC`, `CHUTE`) ; le gardien voit
 * la rondelle avec un retard, la suit comme un filtre et ne couvre qu'une part du filet (`GARDIEN`).
 *
 * LA SENSATION EST CELLE DE NHL 94 (JP, 18 déc. 2026 : *faut vraiment que ça feel comme nhl 94* ; le 16 déc. : pas une copie,
 * *la version 2026*) : mesurée dans le jeu d'EA en rapports sans unité (l'erre, l'arrêt, le virage, la traversée, la passe et
 * les tirs en multiples de la pointe, le suivi du gardien, le chronomètre de la mise en échec) et rejouée par `check_physique` ;
 * aucun code ni aucune table du jeu d'EA.
 *
 * LES VRAIS JOUEURS (JP : *avoir toutes les mécaniques*) : un club, c'est un alignement de js/sim.js (`autoRoster`), et
 * ses cotes sur 20 deviennent des paramètres physiques (`parametresDuPatineur`, `parametresDuGardien`) : la cote
 * générale fait la pointe et la poussée, Tir la vitesse et la précision du lancer, Jeu la passe, Défense le harpon,
 * Robustesse l'équilibre ; le poids de la LNH fait la masse ; les Arrêts du gardien font son retard et sa largeur.
 * Aucune cote neuve : c'est ce que le moteur de la saison lit déjà, dit en mètres par seconde.
 *
 * Le moteur de la saison (js/sim.js) reste le moteur des matchs du jeu : celui-ci joue UNE glace, à la main.
 */
import { facteurPunitionsEpoque } from './sim.js';
import { poserLesTraits } from './glace-traits.js';
import { suiviDesPassifs, suivreLesPassifs, miseEnJeuVue, avecPassif, finDuPassif } from './glace-passifs.js';
import { generateur, gauss, entierDeGraine, borne as clamp, adverse as autre, surLaLigne, surCent } from './util.js';

const PIED = 0.3048;
/*
 * LA PATINOIRE DE SUR GLACE (JP, 2 nov. 2026 : *resize la patinoire, pour qu'en 16:9 la zone offensive ou défensive
 * remplisse, et adapte la zone neutre aussi* ; *rapetisser*). La largeur, 10 % de plus que la LNH (JP, 30 déc. 2026 : *élargir un peu la glace*, *plus
 * d'espace pour aider visibilité* ; 25,9 m avant), la longueur rapetissée
 * (52 m au lieu de 61 ; 44,6 jusqu'au 16 déc. 2026) : la largeur de la glace en travers d'un écran 16:9 montre en long une zone entière, de la
 * bleue à la bande du fond, ou toute la zone neutre, d'une bleue à l'autre. Les filets, les cercles, l'enclave, les
 * coins et la ligne des buts gardent leurs vraies mesures.
 */
export const W = 28.5;                       // 93,5 pieds (85 à la LNH, 98 sur la grande glace internationale)
export const BLEUE = 7.5;                    // la ligne bleue, de part et d'autre du centre (7,62 à la LNH) : la zone neutre fait 15 m
const ZONE_GLACE = 18.5;                     // une zone, de la bleue à la bande du fond (22,9 m à la LNH ; 14,8 avant le 16 déc. 2026, JP sur carte : *entre les deux, 52 m*)
export const L = 2 * (BLEUE + ZONE_GLACE);   // 52 m (61 à la LNH)
export const COIN = 28 * PIED;               // 8,53
export const LIGNE_BUT = L / 2 - 11 * PIED;  // 22,65 : la ligne de but, à 3,35 m de la bande
/* Les points de mise en jeu de la zone, ceux de la zone neutre, et le rayon des cercles. */
export const POINT = { x: L / 2 - 31 * PIED, y: 22 * PIED, r: 15 * PIED, neutre: BLEUE - 5 * PIED };
// LE FILET À LA TAILLE D'UN JEU (JP, 19 déc. 2026 : *agrandir la sprite du but et faire que le gardien et le but aient des tailles
// plus logiques*) : une fois et demie celui de la LNH (6 pi, 1,83 m, 7 % de la largeur de la glace ; NHL 94 : 12 %), 2,74 m, 10,6 % ;
// le dessin et le moteur ont la même taille. Le gardien dessiné en garde fait 1,88 m de large : plus que l'ancien filet.
export const FILET = { large: 9 * PIED, profond: 5.5 * PIED, haut: 6 * PIED, poteau: 0.03, enclave: 6 * PIED };   // `haut` : la barre horizontale, 1,83 m

export const PAS = 1 / 120;
const G = 9.81;

export const RONDELLE = { masse: 0.17, rayon: 0.038, frottement: 0.15, bande: 0.35, poteau: 0.70, filet: 0.10, rebondSol: 0.35, choc: 0.15, vitre: 2.3, longe: 0.15, colle: 1.5 };   // `frottement` à 0.15 : la rondelle roule moins loin, les passes ne glissent pas à l'infini (JP : *snappy*) ; `vitre` : plus haut que ça contre la bande, la rondelle sort du jeu
export const PATIN = {
  masse: 85, rayon: 0.55,   // un peu plus gros que nature (JP : *joueur plus gros un peu*) : il se voit, il se frappe
  // LA SENSATION DE NHL 94 (JP, 18 déc. 2026 : *adapter physique style nhl 94*). Mesurée dans le jeu d'EA en rapports sans
  // unité et rejouée ici (check_physique) : la traversée d'un but à l'autre en 4,4 à 5,0 s, 95 % de la pointe en 0,7 s,
  // le bâton lâché la moitié de la vitesse en 1 s et 30 % de la glace en glissant, l'arrêt en 0,85 s, le virage à pleine
  // vitesse à un quart de la largeur. L'erre et l'arrêt long reviennent sur le réglage du 17 déc. ; le départ reste vif.
  vMax: 10.5,       // la vitesse de pointe, m/s (38 km/h ; 9,5 du 16 au 18 déc. 2026, JP sur carte : *10 % plus lent*)
  accel: 27,        // la poussée, m/s² : le départ vif (JP, 17 déc. 2026 : *pas assez snappy* ; 18 avant la physique façon NHL 94 du 18 déc.)
  plein: 0.9, mini: 0.25, retient: 3,   // à la main, la part de la course du bâton qui donne toute la pointe, la plus petite allure, et ce que le bâton ramené retient de l'élan (en poussées)
  frein: 11,        // (8 jusqu'au 23 déc. 2026, JP : *moins de glisse*) l'arrêt, m/s², en plus de la glisse : de la pointe à zéro en 0,85 s (24 avant le 18 déc. 2026 : 0,45 s)
  glisse: 0.95,     // (0,64 jusqu'au 23 déc. 2026, JP : *plus de feel de patin et moins de glisse* : la moitié en 0,7 s au lieu de 1,0) la roue libre, par seconde : le bâton lâché, la vitesse tombe de moitié en ln 2 / `glisse` s (3,5 m/s² constants avant le 18 déc. 2026)
  erre: 0.05,       // … plus ça, m/s², pour finir par s'arrêter
  grip: 22,         // (15 jusqu'au 23 déc. 2026 : moins de dérive) la morsure des lames de côté : la vitesse en travers s'éteint à ce taux, par seconde (15 : le patineur dérive un peu, comme sur la vraie glace)
  adherence: 19,    // (15,5 jusqu'au 23 déc. 2026 : le virage mord) l'accélération latérale que les lames tiennent, m/s² : le rayon de virage, c'est v² / adherence (7 m à pleine vitesse ; 26 avant le 18 déc. 2026, 3,5 m)
  pivot: 16,        // le virage sur place, rad/s : réactif au doigt et à la manette
  lent: 1.2, envers: 2.1,   // le bâton à plus de `envers` rad du cap freine, au-dessus de `lent` m/s ; plus lent, il fait demi-tour
  portee: 1.9,      // la rondelle plus loin que ça de la lame est perdue (JP : *que la puck colle un peu plus aux bâtons*)
  tenue: 1.3,       // une rondelle prise ne se perd qu'à `tenue` fois la portée : prise au bout de la lame, elle n'en repart pas l'image d'après (37 perdues sur 38 l'étaient à moins de 0,1 s de la prise)
  virage: 0.03,     // le prix d'un virage : la part de vitesse perdue par radian tourné (couper sec coûte, un peu)
  croise: 1.25,     // les croisés : la poussée bonifiée quand on tourne à vitesse moyenne
  recul: 0.8,       // à reculons, la pointe et la poussée valent ça du droit
  bande: 0.15,      // ce que le patineur rend sur la bande
  sol: 2.0,         // le temps au sol après une chute, s (1,4 avant le 19 déc. 2026 ; NHL 94 : 2,3 à 2,5 s, mais le jeu court de 6 min ne doit pas se vider)
  // L'ÉCART ENTRE DEUX PATINEURS (JP, 1er nov. : *que les joueurs soient pas trop différents côté vitesse, pour éviter que
  // ça soit injouable, les défenseurs étant naturellement plus gros*) : la cote ne bouge la pointe et la poussée que de
  // ±`ecart` entre un 1 et un 20 (±17 % avant), et le poids ne change le virage
  // que de ±`agilite` (un défenseur de 100 kg tournait 10 % moins court qu'un ailier de 75). Le poids reste la masse d'une
  // mise en échec : un gros frappe plus fort, il ne patine pas moins vite.
  ecart: 0.105, ecartDepart: 0.2, milieu: 10, ecartGabarit: 0.12,   // `ecartGabarit` : le départ d'un petit (+12 %) et d'un matador (−12 %), 21 déc. 2026 ;   // 16 déc. 2026 : la pointe et la poussée s'écartent autour de la cote du milieu, +10,5 % et +20 % à 20 (±6 % avant ; JP a rouvert sa consigne du 1er nov.)
  agilite: 0.05,
  // LE PROFIL FAIT LE PATIN (JP, 20 déc. 2026, sur carte : « Par le profil ») : à cote égale, le léger file, le lourd est plus lent
  // (`ecartPoids` : ±6 % à 20 kg de `masse`, au plus ; 170 lb, 38,7 km/h, 230 lb, 35,6) ; le trait Vitesse
  // est dans js/glace-traits.js. Le poids et le trait ne suivent pas le niveau du club : l'écart fort/faible tient.
  ecartPoids: 0.06,
};
/*
 * LA FOULÉE (1er nov. 2026 ; JP : *patin pas le fun, ça feel zéro comme patiner*). On ne pousse pas comme un moteur :
 * une jambe, puis l'autre. La phase de la foulée (`s.foulee`, de 0 à 1, deux coups de patin par tour) avance à la
 * cadence du patineur pendant qu'il pousse et s'arrête quand il glisse ; la poussée monte au coup de patin et retombe
 * entre deux, sans rien changer à sa moyenne. Le sprite dessine la même phase : la jambe tendue, c'est le coup.
 */
export const FOULEE = {
  cadence: 1.0,     // les tours de foulée par seconde, au départ (deux coups de patin chacun)
  parVitesse: 0.05, // ce qu'un m/s ajoute à la cadence : à pleine vitesse, un peu plus de trois coups par seconde
  coup: 0.75,       // (0,6 jusqu'au 23 déc. 2026 : la foulée se sent) la poussée au coup de patin monte de ça, et retombe d'autant entre deux
};
export const BATON = {
  lame: [1.0, 0.0],          // où la lame tient la rondelle : un mètre devant, dans l'axe (les sprites en miroir gardent la rondelle à la lame)
  balaye: 0.35,               // m : au départ d'une passe ou d'un tir, ce que la lame ramène à elle
  ressort: 170, amorti: 27,  // la rondelle suit la lame comme un ressort amorti (critique), serré : elle colle (130 et 24 jusqu'au 25 déc. 2026)
  maniement: 140,            // l'accélération que la lame peut donner à la rondelle, m/s² : au-delà, elle traîne
  passe: 22.1,               // la passe, m/s (80 km/h) : 2,1 fois la pointe, comme NHL 94 (14,4 avant le 18 déc. 2026, 1,5 fois ; 23,5 du 18 au 25, qui tombaient à 20 dès la lame quittée) ; plus loin, un peu plus fort (`passeLoin`)
  coupe: 0.65,               // un adversaire ne coupe une passe en route qu'à ça de sa lame, m (0,55 jusqu'au 25 déc. 2026, quand une passe tombait à 20 m/s ; 1,0 avant le 16 déc. 2026 : 44 passes sur 100 étaient coupées)
  passeLoin: 0.1,            // ce qu'un mètre de plus ajoute à la passe, m/s, jusqu'à `passeMax` (0,4 et 21,6 avant le 18 déc. 2026)
  passeMax: 23.5,
  laisse: 6,                 // m/s : une passe plus vive que ça, visée à un autre, un coéquipier la laisse passer
  tirMin: 15.8, tirMax: 31.5,   // le tir, la formule du frappé selon sa charge (l'appui tapé part du poignet, `POIGNET`), m/s (57 à 113 km/h : 1,5 et 3 fois la pointe, comme NHL 94, où le poignet part moins vite qu'une passe ; 75 à 120 avant le 18 déc. 2026)
  charge: 0.55,              // le temps de charge d'un lancer frappé, s (0,45 avant le 18 déc. 2026)
  ecart: 0.025,              // l'écart-type de la visée, rad, plus à pleine charge
  visee: 0.6,                // le bâton vise jusqu'à ça de côté du cap, rad
  reception: 25,             // une rondelle qui arrive plus vite que ça ne se prend pas : elle dévie (25 m/s = 90 km/h) ; une passe qui lui est faite, à 1,5 fois ça (la passe vive, 23,5 à 25 m/s, se reçoit)
  lachee: 0.25,              // après un tir ou une passe, la lame la laisse filer ce temps-là
  ecartTir: 0.33,            // le lancer d'un 20 part 33 % plus vite que celui d'un joueur du milieu (`PATIN.milieu`), celui d'un 4 20 % moins vite (25 et 15 % jusqu'au 23 déc. 2026 : JP, *des joueurs différents*)
  prise: 0.3,                // la prise : la lame amortit la rondelle, il lui reste cette part de sa vitesse contre le patineur (sans ça, 8 % des prises de l'IA repartaient de la lame en moins d'un dixième de seconde)
  uneTemps: 1, uneTempsEcart: 1,   // le tir sur réception part à cette part du lancer frappé, sans charger, et à cette part de son écart (0,9 et 2,2 avant le 18 déc. 2026)
  hauteurMin: 1.2, hauteurMax: 4.2,   // la montée du lancer, m/s : le poignet reste bas, le frappé chargé monte aux coins du haut
  ecartHauteur: 0.6,         // l'écart-type de la montée, m/s (plus à pleine charge) : par-dessus la barre, ça arrive
  soulevee: 2.8,             // la passe soulevée (saucer) : sa montée, m/s, quand un bâton barre la ligne (40 cm au plus haut, par-dessus une lame)
  deviation: 0.12,           // l'écart d'une déviation volontaire vers le filet, rad
  // LA DÉVIATION MALGRÉ SOI (2 nov. 2026) : un tir qui frappe une lame posée à moins de `devant` m du filet visé ne
  // meurt pas comme une passe bloquée : il change de route, de `devie` rad (écart-type), et garde `garde` de sa vitesse.
  devant: 5, devie: 0.35, garde: 0.8,
  // LA MAIN DU JOUEUR (2 nov. 2026, le lot 3) : la lame tient la rondelle à `cote` m du côté de sa main (un gaucher à
  // gauche) ; elle change de côté à `lameVite` m/s, la rondelle la suit au ressort.
  cote: 0.25, lameVite: 8,
};
/*
 * LES GESTES DU PORTEUR (2 nov. 2026, le lot 3 ; docs/revue-sur-glace-2026-11.md, la proposition 4).
 *
 * LE REVERS : la rondelle part de l'autre côté du corps — la lame passée du côté de sa main à l'autre, ou lancée à plus
 * de `angle` rad du cap vers ce côté-là. Le tir y perd (× `tir` de vitesse, × `ecart` d'écart), la passe aussi.
 */
/*
 * LE TIR DU POIGNET (JP, 24 déc. 2026 : *créer tir du poignet, qui est précis et fort, mais moins fort que slap* ; puis
 * *tir poignet, c'est le tir sans charge*) : le bouton touché, ou lâché avant `a` de la charge (0,25 s). Il part à `vitesse` du
 * frappé, sans attendre, en haut, à `ecart` fois l'étalement ordinaire. Tenu plus longtemps, c'est le frappé : plus fort, plus
 * lent à partir, plus large (`VISEE.charge`). Pour tout le monde, l'IA aussi.
 */
export const POIGNET = { a: 0.45, vitesse: 0.7, ecart: 0.7 };   // `vitesse` : 0,73 jusqu'au 25 déc. 2026, sous la passe qui dit maintenant sa vraie vitesse
/*
 * LE TIR INSTANTANÉ (le snap ; 7 nov. 2026) : X touché d'un coup (moins de `tape` s de charge), du coup droit, moins de
 * `fenetre` s après avoir pris la rondelle : il part sans armer, à `vitesse` du frappé (plus fort que le poignet), un peu
 * moins juste (`ecart` fois l'écart du poignet), à mi-hauteur. Plus tard, le même appui est un tir du poignet.
 */
export const SNAP = { tape: 0.08, fenetre: 0.4, vitesse: 0.8, ecart: 1.3 };
/*
 * POUSSER LA RONDELLE DU PATIN (7 nov. 2026 ; JP : *toutes les mécaniques d'un jeu comme NHL 94*). La rondelle libre
 * dans ses patins (au sol, sous `haut` m, à `portee` m de son corps au plus, pas devant lui à plus de `avant` m : là où la
 * lame ne la prend pas) et pas plus vite que `max` m/s par rapport à lui : Y sans la rondelle la pousse du patin. Le bâton
 * au neutre, il la ramène sur sa lame (`ramene` m/s vers elle, entre ses patins) ; poussé, il la pousse à `vitesse` m/s de
 * plus que lui dans ce sens (un coéquipier la prend) et la laisse `repos` s. Poussée du patin dans le filet adverse sans
 * qu'un bâton l'ait touchée depuis : le but est refusé (la règle 49 de la LNH, le mouvement de botté), même passée par le gardien.
 */
export const BOTTE = { portee: 0.55, avant: 0.3, haut: 0.15, max: 14, ramene: 3, vitesse: 6, repos: 0.4 };
export const REVERS = { angle: 1.3, cote: 0.1, tir: 0.82, ecart: 1.5, passe: 0.85, ecartPasse: 1.6 };
/*
 * PROTÉGER LA RONDELLE : le porteur plus lent que `vitesse` m/s, un adversaire debout à `pres` m, passe sa lame de
 * l'autre côté de son corps (à `cote` m de côté, `avant` m devant) : de lui-même, sans bouton. Un harpon qui doit
 * passer par le corps du porteur pour atteindre la rondelle (la ligne du harponneur à elle à `marge` m de plus que son
 * corps) réussit `harpon` fois moins : c'est tourner le dos au poursuivant qui le rend dur à harponner. En chargeant un
 * tir, la lame revient au coup droit : tirer vite de là où l'on protège, c'est tirer du revers.
 */
export const PROTEGE = { vitesse: 5.5, pres: 2.6, cote: 0.75, avant: 0.55, marge: 0.15, harpon: 0.3 };
/*
 * LA FEINTE (Y avec la rondelle) : la lame part d'`ecart` m de côté (le bâton dit lequel ; au neutre, vers le revers) le
 * temps de `duree` s, puis revient ; `repos` s avant la suivante ; pendant la feinte, on pousse à `pousse`. Un harpon,
 * un bâton soulevé lancés pendant la feinte ratent, une mise en échec ne renverse pas : ils ont mordu.
 *
 * CE QUE L'AUTRE FAIT DÉCIDE (JP, 17 déc. 2026, sur carte ; *les feintes : barebones et pas logiques*) : plus de dé, la
 * lecture par la Défense (le lot 6) est partie. Un harpon, un bâton soulevé ou une charge lancés, en cours quand la feinte part ou partis pendant
 * elle, sont battus à tout coup, et celui qui s'est commis reste planté `fige` s. Le défenseur qui attend n'est pas
 * pris : la feinte finie, le porteur ne peut pas refeinter avant `repos` s, et son harpon se joue comme sans elle.
 */
/*
 * UN VRAI PAS DE CÔTÉ (JP, 16 déc. 2026 : *feinter sert à rien* ; sur carte : *un vrai pas de côté*) : le porteur se
 * déporte de `pas` m du côté de la feinte, avec la rondelle ; chaque adversaire à `pres` m de lui qui ne la lit pas reste
 * planté `fige` s ; le gardien suit la rondelle avec son retard : le pas de côté l'emporte (`GARDIEN.accel`, `reaction`).
 */
/*
 * LE MANIEMENT : LA LAME PART AVANT LE CORPS (JP, 20 déc. 2026 : *séparer bâton et patinage légèrement* ; *je veux pouvoir
 * feinter le gardien avec mouvement du stick* ; puis, sur carte : pas de commande neuve, la direction elle-même, sur tous
 * les supports). Ton porteur (un humain : l'IA garde sa lame, comme `RELANCE`) qui demande une direction en travers de son
 * patin : la lame, et la rondelle portée, part tout de suite de ce côté, pendant que le corps suit avec son erre. La part
 * en travers de la direction (le sinus de l'écart, fois la poussée du bâton) au-delà de `mort` (en ligne droite, rien ne
 * bouge) porte la lame jusqu'à `portee` m de côté, au plein à `plein` ; le corps tourné, l'écart retombe et la lame revient.
 * Un aller-retour vif de la direction fait la feinte, sans tourner tout le joueur. La lame y va de `vite[0]` m/s (Jeu 1) à
 * `vite[1]` (Jeu 20) : un manieur la porte plus vite ; la rondelle la suit au ressort (`BATON.ressort`). Le gardien n'en sait
 * rien d'autre que ce qu'il voit : la rondelle, avec son retard et son filtre, et sa poussée (`GARDIEN.poussee`).
 * LE PRIX : la lame qui bouge à moins de `pres` m d'un adversaire debout, la rondelle glisse `perte` fois par seconde,
 * fois (1 − Jeu/20) au carré : un manieur la garde. Le revers, la lame passée de l'autre côté, tire moins fort (`REVERS`).
 */
export const MANIEMENT = { mort: 0.15, plein: 0.7, portee: 0.7, vite: [3, 9], pres: 1.2, perte: 3 };
export const FEINTE = { ecart: 1.0, duree: 0.3, repos: 1.0, pousse: 0.9, pas: 1.0, pres: 3, fige: 0.35 };   // `gardienPres` (10 m) et `figeGardien` (0,25 s), le gardien qui gardait l'image d'avant, sont partis le 18 déc. 2026 : il suit la rondelle (`GARDIEN.accel`, `reaction`)
/* Le défenseur `s` lit-il la feinte du porteur `p` ? Un dé, à sa Défense, plus si la feinte est répétée (`FEINTE`). */
/*
 * LA PASSE (JP, 17 déc. 2026 : *les passes doivent être plus précises et attrapées facilement*). Elle part à l'appui du
 * bouton (la passe dosée, tenue pour partir plus fort au relâchement, n'a vécu que la 4.69.0 : *pas assez snappy*, le
 * relâchement la retardait d'un dixième de seconde). Le joueur visé présente sa lame : il la prend à `tendue` m d'elle,
 * devant lui, à `devant` m de son corps au moins, jamais à côté ni dans son dos ( JP, 22 déc. 2026 : *les passes se ramassent
 * toujours dans le dos du joueur* — mesuré au pouce figé : 54 à 62 % des passes reçues l'étaient derrière son corps, à 2,3 m
 * de sa lame, puis le ressort la ramenait autour de lui). Le bâton pointé à `pointe` rad d'un coéquipier décide ; sinon elle va au mieux placé.
 *
 * LA PASSE À TRAVERS UN ADVERSAIRE (JP, 17 déc. 2026 : *devrait pas toujours être interceptée, selon le niveau de passeur
 * du passeur et le niveau défensif du joueur devant* ; sur carte : *un duel passeur contre défenseur*). Quand elle touche
 * sa lame ou son corps, un dé, une fois par passe et par adversaire : coupée la moitié du temps à cotes égales, `duel`
 * de plus ou de moins par point d'écart entre sa Défense et le Jeu du passeur (sur 20), de `duelMin` à `duelMax`.
 * Perdu, il ne la touche plus : elle lui passe entre les patins ou sous la lame.
 */
/*
 * LA RÉCEPTION QUI SAUTILLE (V39, tranche 3). Une passe reçue à plus de `vive` m/s (contre la lame) saute de la lame : `part`,
 * × (1 − `jeu` par point de Jeu au-dessus de 10 ; plus, au-dessous), × `presse` si un adversaire est à `pres` m, × `revers` du revers,
 * × ce que la vitesse a de plus que `vive` sur `plage` m/s ; borné à `max`. Sautée, elle garde `garde` de sa vitesse contre lui,
 * déviée de `devie` rad au plus, et se soulève un peu (`saute` m/s).
 */
// `jeu` 0,08 (0,06 jusqu'au 23 déc. 2026, JP : *des joueurs différents* : un passeur de 20 en échappe 20 % de la part d'un 10, un 4 148 %)
export const SAUTILLE = { vive: 12, plage: 10, part: 0.25, jeu: 0.08, presse: 2, pres: 2.5, revers: 1.6, max: 0.45, garde: 0.45, devie: 0.9, saute: 0.6 };
export function chanceDeSautiller(etat, s, vrel) {
  if (vrel <= SAUTILLE.vive) return 0;
  const jeu = coteDePasse(s.p);
  const presse = etat.patineurs.some(o => o.surGlace && o.equipe !== s.equipe && hyp(o.x - s.x, o.y - s.y) < SAUTILLE.pres) ? SAUTILLE.presse : 1;
  const R = etat.rondelle, revers = auRevers(s, Math.atan2(R.y - s.y, R.x - s.x)) ? SAUTILLE.revers : 1;
  return clamp(SAUTILLE.part * Math.max(0, 1 - SAUTILLE.jeu * (jeu - 10)) * presse * revers * Math.min(1, (vrel - SAUTILLE.vive) / SAUTILLE.plage), 0, SAUTILLE.max);
}
export const chanceDeCouper = (defenseur, passeur) => clamp(0.5 + PASSE.duel * (defenseur.p.defense * 20 - 10) - PASSE.duelPasse * (coteDePasse(passeur.p) - 10), PASSE.duelMin, PASSE.duelMax);
export const PASSE = { tendue: 2.3, devant: 0.3, corps: 0.15, devants: [0, 0.5, 1, 1.5, 2], cotes: [0, 0.4, 0.8, 1.2], pointe: 0.7, detour: 0.8, couvert: 1.5, duel: 0.04, duelPasse: 0.02, duelMin: 0.1, duelMax: 0.9, vive: 3, laissee: 1, etale: 0.6 };   // `pointe` : 0,45 rad (26°) avant le 18 déc. 2026 ; ±40°, vers les ±50° de NHL 94
/*
 * LA PASSE LÉGÈREMENT ASSISTÉE (JP, 18 déc. 2026 : *léger autoaim à la nhl […] et passes*). Le bâton pointé à `pointe` rad
 * d'un coéquipier : elle se cale sur lui et le mène. Ailleurs, elle va au mieux placé, jamais dans le vide (JP, 17 déc. : *passe
 * plus sûre* ; NHL 94 la lance dans le vide, on ne reprend pas ça). À l'arrivée, elle s'écarte de `etale` m (un écart-type) fois le carré du facteur de passe du
 * passeur (de sa cote Jeu : 0,49 pour un 20, 1,2 pour un 10, 1,8 pour un 4) : devant ou derrière le receveur qui patine,
 * de côté s'il attend. Un grand passeur la met sur la lame ; un ordinaire, son receveur va parfois la chercher.
 */   // `vive` : m/s, plus lente, une passe est une rondelle libre, à qui la prend ; `detour` : le prix d'un radian entre le bâton et le coéquipier, hors du cône ; `couvert` : celui d'un adversaire sur la ligne
/*
 * LE SOUFFLE (JP, 17 déc. 2026, sur carte : *souffle et jambes* ; *la gestion de l'énergie : barebones*). Une jauge de
 * 0 à 100 sous chaque patineur. Une charge en prend `charge`, une feinte `feinte` (le turbo, qui la vidait aussi, est
 * parti le 17 déc. 2026 ; JP : *fuck le boost*). Elle
 * remonte `delai` s après la dernière dépense, de zéro à cent en `retour` s, jusqu'à son plafond : les jambes de la
 * présence (au moins `plancher`). Vidée, il est à bout de souffle : ni charge, ni feinte avant `reprise`.
 * On change de trio pour remonter le plafond.
 */
export const SOUFFLE = { charge: 20, feinte: 15, retour: 3, delai: 0.5, reprise: 20, plancher: 30 };
function souffler(s, cout) {
  s.souffle = Math.max(0, s.souffle - cout); s.souffleRepos = SOUFFLE.delai;
  if (s.souffle <= 0) s.aBout = true;
}
/*
 * LA PASSE LAISSÉE (A, le bâton tiré vers l'arrière, à plus de `arriere` rad du cap) : un coéquipier qui le suit —
 * derrière lui, à `cone` rad de l'arrière et `portee` m au plus, lancé dans le même sens à `suit` m/s au moins —, le
 * porteur lui laisse la rondelle : elle part vers lui à `vitesse` m/s seulement, et il patine dessus ; le porteur, lui,
 * passe par-dessus sans la reprendre (`lachee` s). Personne qui suit : c'est une passe.
 */
export const LAISSEE = { arriere: 2.2, cone: 1.0, portee: 6, suit: 2.5, vitesse: 1.5, lachee: 0.6 };
export const GARDIEN = {
  // CE QUE SA COTE PÈSE (JP, 29 déc. 2026 : *les goaler comptent trop* ; sur carte : « En match et dans l'OV, vers 30 % »). `pese` : l'écart de sa cote
  // Arrêts à 10, dans sa réaction, sa largeur, ses retours et son suivi ; `peseFeinte` : ce qui le garde, au-dessus de 10, de mordre aux feintes et aux passes
  // transversales (un faible y mord autant qu'avant). Entiers, avec un trait « Mur » de 8 % de largeur, le gardien faisait 53 % de la victoire ;
  // à `pese` 0,2, `cote` 0,05 et `surPasseCote` 0,015, encore 39 % ; depuis le 2 janv. 2027, environ 32 % (docs/decisions.md).
  pese: 0.05, peseFeinte: 0.75,
  reaction: 0.06, vMax: 5, accel: 30, profondeur: 0.3,   // `reaction` : le retard d'un gardien de cote 10, s (sa cote Arrêts l'ôte ou l'ajoute) : il part presque tout de suite et suit en filtre (`suivi`), comme NHL 94 (0,21 avant le 18 déc. 2026) ; `accel` : ce que son filtre peut demander
  demi: 1.0,        // la demi-largeur qu'il couvre, à une cote de 10, m (1,0 jusqu'au 23 déc. 2026 : les tirs plus justes sortaient moins du cadre et entraient plus, 3,2 → 4 buts par club ; docs/decisions.md). JP, 20 déc. 2026, sur carte : *gardien large comme avant* (essayé à 0,88 le
                     // même jour : le tir droit en échappée à 17 %, mais deux à trois buts de plus par match ; à 1,0, c'est la feinte qui le bat). CE QU'IL DESSINE (20 déc. 2026 : 2 m, entre son dessin en garde, 1,88 m,
                     // et en papillon, 2,2 m ; 73 % du filet de 2,74 m. Un pouce simulé encaisse 2,98 buts par match, 3,02 avant ; à 0,94, 3,83) ; avant le filet agrandi : avec la rondelle, un peu plus des deux tiers du filet, ceux de NHL 94 (0,57) ; 0,62 pour les 4 à 5 buts par match (18 déc. 2026 ; 0,50 avant, 0,58 avant le 18 déc.)
  // `haut` et `cinq` 0,03 du 23 au 30 déc. 2026 ; `haut` 0,07 : le joueur marquait 3,1 buts par match au lieu de 2, et le tir de loin rentrait
  trous: { haut: 0.045, cinq: 0.045, corps: 0, bas: 0.02, basGlisse: 0.15, glisse: 1.5 },   // haut 0,08 et cinq 0,05 jusqu'au 23 déc. 2026 (les tirs plus justes et la hauteur choisie montaient les buts de 3,2 à 3,9 par club)   // bas, basGlisse (23 déc. 2026, la hauteur choisie) : le tir au ras de la glace, lui debout, le long des jambières ; et sous lui quand il glisse de côté à plus de `glisse` m/s   // ce qui passe quand même, un dé par tir : le coin du haut (la mitaine, le bloqueur), entre les jambières, sur le corps (0,30, 0,20 et 0,04 avant le 19 déc. 2026 : la géométrie décide, le dé presque plus)
  surTir: 0.25,      // un tir qui vient sur lui, il n'y glisse qu'à cette part de sa vitesse : c'est où il est quand le tir part qui décide (NHL 94, mesuré le 18 déc. 2026 : il y glisse lentement) ; sinon, le plongeon
  surPasse: 0.5, surPasseCote: 0.003,   // la part de sa vitesse quand il suit une passe en route, et ce que sa cote y ajoute (JP, 18 déc. 2026 : le tir sur réception, l'arme reine) ; 0,7 pour tous jusqu'au 30 déc. 2026 : la glace plus large et les défenseurs qui montent ôtaient des buts, le beau jeu les rend
  sortie: 1.1,       // jusqu'où il sort devant sa ligne, m, d'autant plus que la rondelle est loin (le porteur seul : `defi.sortie`)
  rebond: 0.35,      // ce qu'un rebond garde de la vitesse
  // CE QUI L'ARRÊTE (JP, 26 déc. 2026 : *gants, plus de chance d'arrêt de jeu, bloquer vers le coin, pad vers l'enclave* ; `partTouchee`) : `gele`, la part
  // des arrêts que chacun garde. La mitaine l'attrape (0,25 du 18 au 26 déc.) ; le bouclier la renvoie toujours au coin ; la jambière, dans l'enclave, que
  // le grand gardien étouffe plus souvent (`etouffe` : ce que son rebond garde encore). `centre` : à moins de ça de son axe, m, c'est le tronc.
  gele: { mitaine: 0.6, bouclier: 0.02, jambiere: 0.06, corps: 0.25 }, centre: 0.25, enclave: 0.6, etouffe: 0.45, repousse: 0.25,   // `repousse` : ce que l'arrêt la déplace, m, au plus
  // SANS PERSONNE SUR LUI, IL RELANCE (JP, 30 déc. 2026, sur carte : « Oui, il relance vers un coéquipier » ; 14 des 32 arrêts d'un match venaient de lui) :
  // ce qu'il garderait, aucun adversaire à `pres` m, il le tient `tient` s, puis le donne à un coéquipier ouvert (le couloir refermé entre-temps, il passe à `serre` m d'un adversaire, sinon le long de la bande) ; pressé, ou personne d'ouvert, il gèle.
  relance: { pres: 4, tient: 0.3, haut: 1, serre: 0.8 },   // `pres` 3 avant la glace plus large (30 déc. 2026) : pressé de plus loin, il gelait une fois sur quatre de moins
  coin: [0.75, 1.3], // le rebond du bouclier, et celui que le tronc contrôle, part de côté, vers le coin, à cet angle de l'axe du filet, rad ; l'autre sort devant
  demiCercle: 1.8,   // le demi-cercle : une rondelle libre plus lente que `lente` dedans, il va la couvrir, s'il y est le premier
  // L'ÉCRAN (2 nov. 2026) : un patineur, de l'une ou l'autre équipe, sur la ligne de la rondelle au gardien (à `ecranLarge`
  // m de plus que son corps), entre les deux et à `ecranPres` m au moins du gardien, la rondelle à `ecranLoin` m au moins :
  // le gardien la voit `ecran` s plus tard encore, et ce qu'il a vu en dernier reste devant ses yeux le temps de la retrouver.
  ecran: 0.12, ecranLarge: 0.25, ecranPres: 0.7, ecranLoin: 3,
  lente: 3,          // m/s : plus lente que ça, la rondelle qui touche le gardien se gèle
  harpon: { portee: 1.7, repos: 1.2, chance: 0.12, parArret: 0.012 },   // le harpon du gardien sur le porteur qui arrive seul devant lui
  // LE GARDIEN JOUE LA RONDELLE (le lot 5) : libre, plus lente que `lente` m/s, à `derriere` m au moins derrière sa ligne
  // des buts, dans le trapèze, et lui dessus `avance` s avant tout adversaire (un coéquipier, s'il y est `avance` s avant
  // lui, la prend) : il sort la jouer — une remise au coéquipier
  // ouvert (un défenseur d'abord ; aucun adversaire à `couloir` m de la ligne), sinon le long de la bande à `bande` m/s —,
  // puis revient, et n'y retourne pas avant `repos` s. LE TRAPÈZE (la règle de 2005) : derrière la ligne des buts, il
  // ne la joue qu'entre deux lignes à `trapeze` m de l'axe, à la ligne des buts et à la bande (18 et 28 pieds de large) ;
  // dehors, deux minutes. Il la voit `reaction` s en retard : celle qui glisse dehors pendant qu'il y va, c'est la punition.
  // LE GARDIEN QUI S'ENGAGE, ET QU'ON DÉJOUE (JP, 18 déc. 2026 : *je veux gardiens plus dynamiques, mais aussi déjouables*).
  // LE DÉFI : le porteur adverse seul (aucun de ses coéquipiers entre lui et le filet) : il sort jusqu'à `defi.sortie` m de
  // sa ligne au lieu de `sortie`, et recule avec lui ; sorti, il laisse plus de filet à la passe et au tour du filet.
  defi: { sortie: 2.0 },
  // LE SUIVI ET L'ANGLE (NHL 94, mesuré le 18 déc. 2026 ; `gardien`) : `suivi` par seconde, la constante du filtre (4 Hz : 21 %
  // de l'amplitude suivie, 0,5 Hz : 86 %) ; `angle` : la zone morte au centre, la part de la ligne prise de loin et de près, la borne
  // (essayé à 0,6 et 0,9 le 20 déc. 2026 avec le gardien de 0,88 m ; large comme avant, il arrêtait tout de l'enclave : remis).
  suivi: 5.4, angle: { mort: 0.3, loin: 0.4, pres: 0.8, borne: 0.6 },
  poussee: { vite: 1.5, pres: 5, presMin: 1.5, duree: 0.3, repos: 0.5, cote: 3, mord: 0.83, apprend: 0.7, lit: 0.35, oublie: 60 },   // LA POUSSÉE (`gardien`) : la rondelle portée qui file de côté près de lui, il pousse de ce côté sans pouvoir revenir ; `cote` : la puissance de son engagement (sa cote Arrêts) qui règle sa morsure (1 : un grand gardien s'y laissait PLUS prendre, mesuré ; 3 : Arrêts 8-11 contre 13-16, 39 % contre 28 % au maniement)
  // LE BÂTON LE TROMPE (JP, 18 déc. 2026 : *que le bâton, de gauche à droite, trompe le gardien*) : il se tient sur la ligne
  // de la rondelle (pas du joueur) au filet, qu'il voit avec son retard (`reaction`) et qu'il suit avec son inertie (`accel`,
  // `vMax`). La rondelle portée d'un côté l'emporte ; tirée de l'autre pendant qu'il glisse encore, ce côté est ouvert.
  // LE PAPILLON : un tir bas qu'il voit venir de moins de `papillon.pres` m, ou, une passe en route, une traversée de son
  // demi-cercle à plus de `papillon.glisse` m/s (la transversale) : il tombe, les jambières à plat, `papillon.duree` s. Au sol, il glisse à
  // `papillon.lent` de sa vitesse, couvre tout le bas, et le tir plus haut que `papillon.haut` m, à côté de sa tête
  // (`papillon.tete` m), passe `papillon.trou` des fois.
  papillon: { pres: 7, glisse: 3.2, duree: 0.6, lent: 0.6, haut: 0.45, tete: 0.15, trou: 0.22, descente: 0.1, basDebout: 0.9 },   // trou 0,35 jusqu'au 23 déc. 2026 (le haut se choisit maintenant ; 0,22 : check_physique veut le haut nettement meilleur au sol) ; descente (23 déc. 2026) : le temps qu'il met à tomber, debout encore (il tombait d'un coup, et le tir bas ne battait jamais un gardien qui le voyait venir) ; basDebout : debout, au ras de la glace, il ne couvre que cette part de sa largeur, les jambières serrées (en papillon, tout le bas)
  // LA COTE ARRÊTS se sent : par point au-dessus de 10, `cote` de moins de sortie au défi, et son `accel` divisée d'autant (un
  // gardien ordinaire s'engage trop et se laisse emporter, un grand se reprend), en plus de sa réaction et de sa largeur.
  cote: 0.035,
  jouer: { lente: 5, derriere: 0.3, avance: 0.3, portee: 0.9, couloir: 1.6, bande: 16, repos: 2, trapeze: [9 * PIED, 14 * PIED] },
};
/*
 * L'OBSTRUCTION SUR LE GARDIEN (la règle 69 de la LNH ; JP, 7 nov. 2026 : *l'obstruction sur le gardien*). Un attaquant
 * debout qui entre dans le gardien (à `touche` m/s ou plus vers lui) dans l'enclave (lui ou le gardien à `FILET.enclave` m
 * du centre de la ligne des buts, devant) le bouscule : le gardien recule de l'élan reçu, son corps pèse `masse` kg. Un
 * but dans ce filet moins de `fenetre` s après ce contact est refusé : le sifflet, l'arbitre l'annule, la mise en jeu au
 * point de la zone neutre le plus près, et le tir ne compte pas. Poussé dedans par un adversaire (une mise en échec
 * reçue moins de `pousse` s plus tôt), ou glissant au sol, il n'y est pour rien. Entré à plus de `fort` m/s, sans la
 * rondelle et elle à plus de `loin` m du gardien (il ne la cherchait pas) : deux minutes, l'obstruction sur le gardien
 * (à retardement si le club du gardien a la rondelle). Une mise en échec qui VISE le gardien (`chargeVise`) aussi, lente
 * ou non, même la rondelle près de lui ou juste après son tir ; celle qui visait un autre (le défenseur à côté de lui, le
 * porteur) et dont l'erre le touche ne punit pas : le but refusé suffit (21 déc. 2026, la règle de JP du 19 déc. :
 * *une mise en échec lancée sur lui* ; mesuré, 114 des 131 obstructions de l'humain simulé en 180 matchs étaient des
 * charges sur un autre, souvent à moins de 2 m/s).
 */
export const OBSTRUCTION = { touche: 0.5, fort: 5, loin: 3, fenetre: 1.0, pousse: 0.6, masse: 90, grace: 1.5, rebond: 6 };   // `grace` : s après son propre tir où l'erre vers le filet n'est pas punie ; `rebond` : une rondelle libre à ça du gardien, la course au retour ne l'est pas
/*
 * LE PLONGEON DÉSESPÉRÉ DU GARDIEN (7 nov. 2026) : un tir adverse (jamais une passe) qu'il voit venir (avec son retard) vers le filet, là où il
 * n'arrivera pas en glissant (sa vitesse de pointe le temps qui reste), mais à `portee` m de plus : il plonge de ce côté
 * à `elan` m/s. Pendant `duree` s, il couvre `portee` m de plus de ce côté, mais, tendu de tout son long, il laisse
 * passer `trou` des tirs et ne gèle rien ; puis il reste couché `sol` s, glissant sur son élan (`frein` par seconde)
 * sans se replacer : le retour est pour qui le prend.
 */
export const PLONGEON = { portee: 0.45, elan: 3.5, duree: 0.35, sol: 0.7, frein: 8, trou: 0.6 };
// `course` (parti le 20 déc. 2026, V39 tranche 4 ; JP, sur carte : *la collision de course ne renverse plus*) : 2,6 et 2,7 avant
// (avec la rotation, 17,8 et 12,2 joueurs renversés par match sans le bouton ; JP, le même jour : « Plus serré », #607). Une
// collision de course ne renverse plus jamais (`renverse`) : seul l'échec voulu renverse.
export const CHUTE = { seuil: 300, bande: 1.5 };   // l'écart d'élan, kg·m/s, au-delà duquel le moins lancé des deux tombe ; contre la bande, le coup pèse plus
/*
 * LE BÂTON S'ÉTIRE (JP, 29 déc. 2026 : *l'aimant est trop fort présentement, on dirait que la puck se téléporte*). Mesuré : une passe était prise à
 * 2,4 m de la lame, freinée net, puis aspirée à 15 m/s ; une rondelle libre, à 1 m. Maintenant c'est la lame qui va la chercher (la cinématique
 * inverse d'un bras à une seule allonge : `bras` m du corps au plus, à `vite` m/s, `sorti` au poke check), et la rondelle garde son erre jusqu'à `pres` m d'elle ; elle n'est
 * guidée que d'`accel` m/s² au plus, pendant `duree` s. Puis les deux reviennent ensemble devant lui, à `retour` m/s. `voit` : m du corps d'où la lame s'avance déjà.
 */
const TEND = { bras: 2.4, vite: 26, sorti: 30, retour: 5, pres: 0.35, duree: 0.45, accel: 25, mini: 4, voit: 3.6 };
/*
 * LA GARDE (JP, 29 déc. 2026 : *poke check plus similaire aux jeux modernes, c'est aussi outil de spacing*) : le bouton du poke check tenu sans la
 * rondelle, à eux ou libre, garde le bâton sorti à `loin` m, vers où le pouce pointe, sinon vers la rondelle (`cone` rad du cap au plus). La
 * lame y ferme les lignes de passe (`coupe` fois sa chance de couper) et l'ordinateur la lit (js/glace-ia.js) ; elle coûte de la pointe (`vMax`).
 */
const GARDE = { loin: 3, cone: 1.1, vMax: 0.88, coupe: 1.25 };
// `portee` : 2,2 jusqu'au 30 déc. 2026 (JP : *poke check beaucoup plus long*), le corps, le bras et le bâton tendus d'une main
export const HARPON = { duree: 0.25, portee: 3.4, largeur: 0.55, repos: 0.7, pousse: 5, trebuche: 0.04, touche: 0.4, cone: 0.7 };   // le harponnage : un coup de bâton devant soi ; raté sur le porteur, un sur vingt-cinq l'accroche
/*
 * LE JEU PHYSIQUE ET LES FAUTES (2 nov. 2026, le lot 4 ; docs/revue-sur-glace-2026-11.md, la proposition 6).
 *
 * SOULEVER LE BÂTON (X sans la rondelle, comme le harpon) : collé au porteur adverse (à `pres` m de lui au plus), de
 * côté (à `cote` rad de son cap : ni devant lui, ni dans son dos), la rondelle à `portee` m de sa lame, il lui lève le
 * bâton et la lui prend. Sans contact, sans punition ; le corps du porteur n'y change rien (il protège ? le harpon passe
 * `PROTEGE.harpon` fois moins, pas le bâton soulevé), sa feinte oui. Il réussit `force` fois ce qu'un harpon ouvert
 * réussirait (la Défense contre le Jeu) ; le porteur ne la reprend pas avant `lachee` s.
 */
export const LEVE = { pres: 1.5, cote: [0.9, 2.3], portee: 1.8, force: 0.55, lachee: 0.5 };
/*
 * LES FAUTES DE BÂTON, chacune un fait et un dé, deux minutes (`punir`). Un harpon raté sur le porteur :
 *   - par-derrière, sur un porteur lancé à plus de `rapide` m/s : l'accrochage (`accroche` des fois), qui le ralentit à `ralenti` ;
 *   - en fonçant sur lui à plus de `fonce` m/s : le cinglage (`cinglage` des fois) ;
 *   - à travers son corps (il protège, le harpon passe par lui) : le bâton élevé (`eleve` des fois).
 * Le trébuchement (`HARPON.trebuche`) reste à part : par-derrière, à toute vitesse, il le fait tomber.
 */
// `touche` : m d'un corps à l'autre au-delà desquels le bâton n'atteint plus son corps, ses mains seulement
export const FAUTES = { touche: 2, rapide: 6, accroche: 0.1, ralenti: 0.55, fonce: 5, cinglage: 0.025, eleve: 0.08 };
/*
 * LA BAGARRE (NHLPA 93 l'avait, pas NHL 94 ; le moteur de la saison aussi, `tirerPhysique`, js/sim.js) : après une grosse mise en
 * échec (`gros` fois le seuil de chute) ou une punition, le frappé et le frappeur (le puni et sa victime) laissent tomber
 * les gants, rarement : `chance` × ce que chacun a de rude. Rude, c'est sa Robustesse au-dessus de `robuste` sur 20 (en
 * deçà, jamais), fois ses vraies minutes de punition par match à la LNH sur `pim` (de `pimMin` à `pimMax` fois ; sans
 * donnée, une fois). Une par joueur par match, jamais en prolongation. Le jeu s'arrête ; `duree` s de duel au bouton : A ou
 * X martelés pour toi, `cadence` coups par seconde pour l'IA (sa Robustesse en ajoute ou en ôte le quart) ; chaque coup
 * pèse sa Robustesse et sa masse. Cinq minutes chacun au cachot (`minutes`), coïncidentes : les deux clubs restent à cinq.
 */
/*
 * LE DOUBLE-ÉCHEC (7 nov. 2026) : la mise en échec donnée le bâton levé à deux mains — le bouton d'échec pendant le coup
 * de bâton (X puis B, ou B puis X, à moins de `fenetre` s l'un de l'autre). Le manche frappe : le coup pèse `force` fois plus
 * (il renverse plus souvent), et l'arbitre le voit `siffle` des fois : deux minutes.
 *
 * LA RUDESSE APRÈS LE SIFFLET : le jeu arrêté (pas après un but, ni à la fin d'une période), le bouton d'échec à `portee` m d'un adversaire le bouscule (il recule de
 * `recul` m) : deux minutes, sur-le-champ. L'IA ne le fait que si elle est rude (sa Robustesse et ses minutes de
 * punition à la LNH, comme la bagarre), une fois par arrêt de jeu au plus, `ia` × sa rudesse des fois.
 */
export const DOUBLE = { force: 1.25, siffle: 0.5, fenetre: 0.35 };
export const RUDESSE = { portee: 1.5, recul: 0.4, ia: 0.02 };
/*
 * SE JETER DEVANT UN TIR (7 nov. 2026) : sans la rondelle, le bouton d'échec en reculant (LB tenu, puis B) couche le
 * patineur sur la glace, en travers de son cap, `duree` s : il glisse sur son élan, son corps fait un mur de `long` m
 * (`epais` m d'épaisseur) jusqu'à `haut` m de haut — un tir bas s'y bloque, un tir haut passe par-dessus. Puis il se
 * relève, comme après une chute : le prix du geste.
 */
export const PLONGE = { duree: 1.1, long: 1.7, epais: 0.2, haut: 0.35 };
/* UN COMPTE À RÉGLER (js/glace-rivaux.js) : `match.chaleur`, de 0 à 1, brasse le match des deux côtés pareil : l'IA frappe plus souvent, les gants tombent plus facilement. */
export const CHALEUR = { frappe: 2.6, gants: 2 };   // `frappe` 1,8 avant le 2 janv. 2027 : 20 % de mises en échec de plus seulement, et check_glace_rivaux tombait au hasard (JP, sur carte : « Brasser plus les matchs rivaux »)
export const BAGARRE = { gros: 3, chance: 0.75, robuste: 11, pim: 1.0, pimMin: 0.3, pimMax: 3, duree: 3.5, cadence: 5, minutes: 5 };
/*
 * LA VISÉE DE LA MISE EN ÉCHEC (JP, 19 déc. 2026, au téléphone : au doigt, l'élan part souvent à côté). Comme la visée des
 * passes et des tirs (`VISEE`, `PASSE.pointe`), légère : pendant ton élan, la direction que tu donnes se courbe vers
 * l'adversaire le plus probable — dans un cône de `cone` rad autour d'elle, à `portee` m au plus, le porteur d'abord (`porteur`
 * rad de faveur), visé où il sera dans `avance` s au plus —, de `courbe` rad au plus. Sans direction donnée, rien ne se
 * courbe : l'échec n'est jamais automatique. Pour toi seulement ; l'IA vise d'elle-même.
 */
export const VISEE_ECHEC = { cone: 0.7, courbe: 0.18, portee: 6, avance: 0.3, porteur: 0.15 };   // 0,18 et 0,15 (0,25 et 0,35 jusqu'au 25 déc. 2026, JP : *mise en échec plus difficiles à faire*)   // `courbe` 0,25 (14°) : un pouce de travers (σ 0,4 rad) renverse 42 % de ses élans au lieu de 20 % ; 0,4 en donnait 52 %
function viserLEchec(etat, s, e) {
  const m = e ? hyp(e.x || 0, e.y || 0) : 0;
  if (m <= 0.1 || e.recul) return e;
  const phi = Math.atan2(e.y, e.x), porteur = etat.rondelle.porteur;
  let mieux = null, note = Infinity;
  for (const q of etat.patineurs) {
    if (!q.surGlace || q.equipe === s.equipe || q.auSol > 0) continue;
    const d = hyp(q.x - s.x, q.y - s.y);
    if (d > VISEE_ECHEC.portee) continue;
    const t = Math.min(VISEE_ECHEC.avance, d / Math.max(1, hyp(s.vx, s.vy)));
    const a = plier(Math.atan2(q.y + q.vy * t - s.y, q.x + q.vx * t - s.x) - phi);
    if (Math.abs(a) > VISEE_ECHEC.cone) continue;
    const n = Math.abs(a) + d * 0.05 - (q.id === porteur ? VISEE_ECHEC.porteur : 0);
    if (n < note) { note = n; mieux = a; }
  }
  if (mieux == null) return e;
  const v = phi + clamp(mieux, -VISEE_ECHEC.courbe, VISEE_ECHEC.courbe);
  return { ...e, x: Math.cos(v) * m, y: Math.sin(v) * m };
}
export const ECHEC = { duree: 0.35, repos: 2, accel: 2, vMax: 1.15, derriere: 0.8, recent: 1.0, vif: 0.12, arrivee: 0.8, cote: 0.3, manque: { repos: 1.5, garde: 0.6 }, tenu: 2 };   // `manque` (JP, 25 déc. 2026 : *mise en échec plus difficiles à faire*) : l'élan du joueur que tu tiens qui n'a touché personne : `repos` s de plus avant le prochain, et il ne garde que `garde` de sa vitesse   // `cote` : ce que ses mises en échec par match ôtent à la vitesse d'arrivée qu'il faut (±30 % de 1 à 20 sur 20 ; 21 déc. 2026 : ±15 % ne se voyait pas en match)   // `vif` : la fenêtre de l'élan qui renverse, s ; `arrivee` : le rapprochement qu'il faut, en part de la pointe (19 déc. 2026)   // l'élan d'une mise en échec ; par-derrière et sur qui n'a pas la rondelle, c'est puni
// La fatigue d'une présence : ce qu'elle coûte par seconde, ce que le banc rend, quand on change à l'arrêt ; À LA VOLÉE (le lot 3),
// la ligne dont les jambes passent sous `volee` file au banc si une ligne du banc en a `frais` (js/glace-ia.js le décide).
// LA ROTATION (JP, 19 déc. 2026, sur carte : « Les deux, plus serré ») : les lignes changent plus souvent (une présence ≈ 25 s de jeu
// au lieu de 29 ; NHL 94, ramené à une période de 2 min, ≈ 24) et la forme pèse (`FORME`). Avant : 55, 45, 60, 80.
export const JAMBES = { usure: 1.8, repos: 6, changement: 65, presence: 25, volee: 70, frais: 85, souffle: 0.15 };   // `souffle` : ce que le SO de Sur table (2 à 6) ôte ou ajoute à l'usure, ±15 % (21 déc. 2026)
/* AN, DN EN SITUATION (JP, 21 déc. 2026, sur carte : « En situation ») : ce que l'Avantage et le Désavantage sur 20 ôtent ou ajoutent,
 * ±35 % de 1 à 20 (±15 % jusqu'au 31 déc. 2026), un 10 jouant comme avant ; en avantage numérique, à l'écart de sa passe et de son lancer ; en désavantage, à son
 * harpon et aux passes qu'il coupe (sa Défense). */
export const SPECIALES = { ecart: 0.35 };
/*
 * LES LIGNES TOURNENT DANS L'ORDRE, COMME UN VRAI ENTRAÎNEUR (20 déc. 2026 ; JP, sur carte : *4 trios, 3 paires, 2
 * gardiens* ; le 4e trio et la 3e paire jouent moins). Mesuré avant : un joueur au banc reprend `JAMBES.repos` jambes par
 * seconde, toutes les lignes revenaient vite à 100, et à égalité la plus reposée était toujours la première — le 1er trio
 * jouait 52 % du temps, le 3e 17 % ; avec un 4e trio, il ne jouait plus (2 %). Maintenant l'entraîneur vise des minutes :
 * à l'arrêt comme à la volée, entre la ligne qui a ses jambes (`JAMBES.frais`) et qui est le plus en retard sur sa part du
 * temps de glace (`part`, selon son rang ; sinon la plus reposée, comme avant), et une présence dure `presence` fois la
 * présence ordinaire. Un tableau par groupe, une case par ligne ; au-delà, la dernière vaut.
 */
export const ROTATION = { part: { F: [0.32, 0.28, 0.24, 0.16], D: [0.38, 0.35, 0.27] }, presence: { F: [1, 1, 1, 0.75], D: [1, 1, 0.8] } };
const caseDe = (t, k) => t[Math.min(k, t.length - 1)];
const presenceDe = (g, k) => caseDe(ROTATION.presence[g], k);
/*
 * La ligne qui entre (`g` : 'F' ou 'D') : parmi celles qui ont leurs jambes (`m(k)`, la moyenne de la ligne k ; −1 si
 * personne), sauf celle en poste, la plus en retard sur sa part (`tg(k)`, son temps de glace) ; sinon la plus reposée.
 */
function ligneSuivante(g, lignes, enPoste, m, tg) {
  const parts = lignes.map((l, k) => (l.length ? caseDe(ROTATION.part[g], k) : 0)), somme = parts.reduce((a, x) => a + x, 0) || 1;
  const total = lignes.reduce((a, l, k) => a + (l.length ? tg(k) : 0), 0);
  let mieux = -1, retard = -Infinity;
  for (let k = 0; k < lignes.length; k++) {
    if (k === enPoste || !lignes[k].length || m(k) < JAMBES.frais) continue;
    const r = parts[k] / somme * total - tg(k);
    if (r > retard) { retard = r; mieux = k; }
  }
  if (mieux >= 0) return mieux;
  for (let k = 0; k < lignes.length; k++) if (lignes[k].length && m(k) >= 0 && (mieux < 0 || m(k) > m(mieux))) mieux = k;
  return mieux;
}
/*
 * LE GARDIEN QUI SORT (20 déc. 2026 ; JP : *un gardien partant et un auxiliaire, qu'on peut faire entrer, et que l'IA fait
 * entrer après un mauvais début*). La règle de l'IA, à un arrêt de jeu, une fois par match : son partant a accordé
 * `buts` buts ou plus avant la fin de la `avant`e période, à moins de `pct` d'arrêts.
 */
export const RELEVE = { buts: 3, avant: 2, pct: 0.8 };
/*
 * LE BANC (le lot 3) : chaque club a sa porte sur la bande du haut (+y), à `x` m du centre, du côté de son filet de la
 * première période (les clubs changent de bout, pas de banc : en deuxième, la longue présence). Un patineur qui arrive à
 * `porte` m de sa porte en demandant le banc sort ; le plus reposé de son groupe saute sur la glace par la même porte,
 * au même instant : jamais un patineur de trop.
 */
export const BANC = { x: 5, porte: 1.4 };
/*
 * LA CÉLÉBRATION D'UN BUT (le lot 5) : le jeu arrêté, pendant `duree` s, les coéquipiers du buteur patinent vers lui (à
 * `vitesse` m/s au plus) et se serrent à `rayon` m autour de lui ; les autres freinent (`frein`, par seconde). Puis l'écran
 * passe la reprise (js/sur-glace.js). Rien qui compte : la mise en jeu au centre replace tout le monde.
 */
export const CELEBRATION = { duree: 2.5, vitesse: 5, rayon: 1.0, frein: 1.5 };
export const porteDuBanc = eq => ({ x: (eq === 'A' ? -1 : 1) * BANC.x, y: W / 2 - PATIN.rayon - 0.1 });
const TAMPON_VOL = 10;   // s : l'appui du receveur pendant le vol de la passe est daté d'aussi loin devant, il vaut jusqu'à la prise
export const TAMPON = 0.10;   // le tampon d'entrée, s : un appui de passe ou de tir dans cette fenêtre avant la prise compte quand même
const TAMPON_GESTE = 0.12;   // s : ta mise en échec ou ton harpon un peu trop tôt (l'élan qui repose) attend ça qu'il soit permis, puis se dit refusé (JP, 19 déc. 2026 : *les contrôles register pas toujours*)
// `periode` : la durée par défaut, 2 min (JP, 19 déc. 2026, sur carte : « 2 minutes » ; 3 avant) ; l'affiche en offre 1, 2, 3 ou 5,
// et un réglage déjà mémorisé (`cap82_glace`, js/sur-glace.js) reste celui du joueur.
/*
 * LA PUNITION SUIT LA PÉRIODE (JP, 19 déc. 2026 : *Aussi, pénalités plus courtes*). À la LNH, une mineure de 2 minutes est
 * un dixième d'une période de 20 ; ici, elle durait 120 s de jeu, fixe : une période entière de 2 min, et la majeure de
 * la bagarre, 300 s, plus que le match. Une mineure est maintenant `part` de la période du match, une majeure `majeure`
 * fois une mineure (5 minutes contre 2). Le tableau compte en LNH : 2 et 5 minutes de punition.
 */
export const PUNITION = { part: 0.2, majeure: 2.5 };   // `part` : JP, 19 déc. 2026, sur carte : « 24 s, 1/5 » (31 % des avantages convertis ; 1/10 en donnait 16 %)
export const mineure = M => M.duree * PUNITION.part;
/*
 * LE FILET DÉSERT DE L'IA (JP, 30 déc. 2026 : *Trop tôt, le remet pas*). Il sortait à 90 s de jeu, sans suivre la période : à 15:00
 * au cadran dans une période de 2 min, et ne revenait qu'à égalité. `depuis` : le temps du cadran, en part de la période, mené d'un
 * but (2:30 sur 20:00) ou de deux (3:30), jamais moins de `plancher` s de jeu, le temps d'une attaque ; à trois, c'est perdu.
 * `garde` : la mise en jeu chez lui, il reste au filet tant qu'il a cette part de sa fenêtre devant lui.
 */
export const DESERT = { depuis: [0, 0.125, 0.175], plancher: 12, garde: 1 / 3 };
const fenetreDuDesert = (M, ecart) => (DESERT.depuis[ecart] ? Math.max(DESERT.plancher, DESERT.depuis[ecart] * M.duree) : 0);
export const MATCH = {
  periode: 120, prolongation: 120, surglace: 5, surglaceOT: 3, rondesFusillade: 3, tirDePunition: 12,
  pauses: { but: 3.5, refuse: 2.5, gel: 1.2, horsjeu: 1.2, degagement: 1.2, punition: 1.5, bagarre: 1.5, periode: 3, fin: 0 },
};

/* ---------- les outils ---------- */
const hyp = Math.hypot;
export const plier = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/* La lame d'un patineur : devant lui, du côté de sa main (`s.av` devant, `s.lat` de côté, + à sa droite). */
export function lame(s) {
  const c = Math.cos(s.cap), n = Math.sin(s.cap);
  const av = s.av ?? BATON.lame[0], lat = s.lat ?? BATON.lame[1];
  return { x: s.x + c * av - n * lat, y: s.y + n * av + c * lat };
}

/* Sa lame au repos, d'où se jugent la prise et la passe coupée : s'étirer ne porte pas plus loin. */
const lameAuRepos = s => lame({ x: s.x, y: s.y, cap: s.cap, av: BATON.lame[0], lat: (s.p.main || -1) * BATON.cote });

/* ---------- les vrais joueurs → des paramètres physiques ---------- */
/*
 * LA PASSE SELON LA COTE (JP, 23 déc. 2026 : *des joueurs différents*, la passe). L'écart de la passe d'un passeur de cote `c`
 * (sa Passe, la création du moteur de saison) : `milieu` à 10, `pente` de moins par point (1,5 − 0,04 c jusqu'au 23 déc. 2026 :
 * 1,34 pour un 4, 0,7 pour un 20 ; maintenant 1,4 et 0,6, le 10 inchangé). La réception (`SAUTILLE`), le duel de la passe
 * coupée (`chanceDeCouper`) et le duel de bâton relisent la cote par `coteDePasse`.
 */
export const PASSE_COTE = { milieu: 1.1, pente: 0.05 };
export const passeDe = c => PASSE_COTE.milieu - PASSE_COTE.pente * (clamp(c, 1, 20) - 10);
export const coteDePasse = p => 10 + (PASSE_COTE.milieu - p.passe) / PASSE_COTE.pente;
/*
 * LE SNIPER (JP, 23 déc. 2026 : *Un sniper doit scorer sur certains tirs qui devraient pas, sans être illogique
 * mathématiquement* ; choix de l'assistant, délégué par JP). Pas de dé caché : des causes physiques, réservées au haut de
 * l'échelle du MARQUEUR, la moyenne de son Tir (la force, le volume) et de sa Précision (ses buts sur ses tirs) : chacune garde son
 * rôle, le sniper demande les deux. `sniperDe(c)` : 0 jusqu'à `debut`, puis monte, continue et croissante, jusqu'à 1 à `plein`
 * (une puissance `courbe` : un 14 en a 13 %, un 16 35 %, un 18 65 %). La Précision des vrais joueurs est leur rang dans leur
 * saison (js/cotes-sur-100.js `rangDeSaison`) : un 20 de Tir et de Précision, c'est le meilleur marqueur de sa saison. Al MacInnis
 * 1985-86 (un gros lancer, peu de buts sur ses tirs) n'en est pas un.
 * Ce qu'il fait :
 *   il vise plus près du poteau  le coin à `coin` m de moins en dedans (`VISEE.coin`), le neutre `ouvert` de la demi-largeur
 *                                plus loin du gardien (`VISEE.ouvert`), le haut `haut` m plus près de la barre (`HAUTEUR.haut`) :
 *                                là où un tireur moyen, plus étalé, sortirait du cadre ;
 *   son départ                   le tir instantané se prend `fenetre` s plus longtemps après la prise (`SNAP.fenetre`) ;
 *   l'IA                         tente le tir de `ia` plus loin et plus de travers (js/glace-ia.js `LANCER_IA`).
 * Sous lui, toute l'échelle vise un peu selon sa Précision (`pente` de la demi-largeur, `penteCoin` m, d'un 10 à un 20 ; autant
 * de moins vers un 4, `bas` fois plus vite sous 10) : sans ça, de près, l'étalement d'un 4 l'envoyait aux coins quand le 10, plus juste, visait le gardien,
 * et le 4 marquait plus (le retour : 12 % contre 7 contre un gardien fort).
 * Le Tir garde la force, la Précision l'étalement ; le gardien garde ce qu'il couvre.
 */
export const SNIPER = { debut: 12, plein: 20, courbe: 1.5, coin: 0.03, ouvert: 0.05, haut: 0.15, fenetre: 0.1, ia: 0.3, pente: 0.1, penteCoin: 0.02, bas: 2.5 };
export const sniperDe = c => clamp((clamp(c, 1, 20) - SNIPER.debut) / (SNIPER.plein - SNIPER.debut), 0, 1) ** SNIPER.courbe;
/*
 * Les cotes sur 20 (js/niveaux.js, `axes20` et `cote20`) deviennent des mètres par seconde. Rien de neuf : la cote
 * générale (le niveau), Tir, Jeu, Défense, Robustesse, et le poids de la LNH. Sans cote (un joueur qui a peu joué),
 * un patineur ordinaire (10).
 */
export function parametresDuPatineur({ cote = 10, tir = 10, jeu = 10, defense = 10, robustesse = 10, poidsLb = null, main = 'G', pim = null, finition = null, creation = null, gabarit = null, coups = null, avantage = null, desavantage = null, fo = null, so = null, traits = [], passif = null } = {}) {
  // DES JOUEURS DIFFÉRENCIÉS (JP, 16 déc. 2026, sur carte : *le patin et les mains*) : entre un 4 et un 20, la pointe va de
  // 32 à 38 km/h (`PATIN.ecart`, autour de la cote `PATIN.milieu`), le départ s'écarte du double (`PATIN.ecartDepart`), et
  // le lancer de 15 % de moins à 25 % de plus (`BATON.ecartTir`). Avant : 37 à 40 km/h, le lancer de −12 % à +20 %.
  const rang = (c, milieu) => (clamp(c, 1, 20) - milieu) / (20 - milieu);
  const f = 1 + PATIN.ecart * rang(cote, PATIN.milieu), fd = 1 + PATIN.ecartDepart * rang(cote, PATIN.milieu);
  const masse = poidsLb ? poidsLb * 0.4536 : PATIN.masse;
  return poserLesTraits({
    vMax: PATIN.vMax * f * (1 + PATIN.ecartPoids * clamp((PATIN.masse - masse) / 20, -1, 1)),
    // LE DÉPART PAR LE PROFIL (JP, 21 déc. 2026, sur carte : *Par le profil*) : son gabarit (`gb`, js/ratings.js : sa taille et son
    // poids, en tiers de sa saison), le même que Sur table lit (le petit y gagne un cran de patin, le matador en perd un) ; un
    // joueur sans gabarit (une scène, un robot) part encore de sa cote, comme avant
    accel: PATIN.accel * (gabarit === 0 || gabarit === 1 || gabarit === 2 ? 1 + PATIN.ecartGabarit * (1 - gabarit) : fd),
    tir: 1 + BATON.ecartTir * rang(tir, PATIN.milieu),   // × la vitesse du lancer
    // la précision du lancer et de la passe : la finition et la création du moteur de saison, sur 20 (js/cotes-sur-100.js,
    // JP, 21 déc. 2026) ; un joueur sans elles (une scène, un robot) garde Tir et Jeu — les mêmes formules
    precision: 1.4 - 0.04 * (finition ?? tir),   // × l'écart de la visée
    adresse: clamp(((finition ?? tir) - 10) / 10, -1, 1),   // où il vise selon sa Précision, de −1 (un 1) à 1 (un 20) (`SNIPER.pente`)
    sniper: sniperDe((tir + (finition ?? tir)) / 2),   // le marqueur, au haut du Tir et de la Précision ensemble : où il vise, son départ (`SNIPER`)
    passe: passeDe(creation ?? jeu),             // × l'écart de la passe (`PASSE_COTE`)
    // la mise en jeu : la force de Sur table (FO, 1 à 6 : sa Robustesse, son gabarit, le trait Colosse ; JP, 21 déc. 2026), que la
    // glace lit aussi ; un joueur sans elle (une scène, un robot) prend sa cote Jeu sur 20, comme avant (`MEJ.jeu`)
    mej: fo != null ? clamp(fo, 1, 6) / 6 : clamp(jeu, 1, 20) / 20,
    // l'usure de ses jambes : le souffle de Sur table (SO, 2 à 6 : l'usure `r` du moteur de saison et son gabarit ; JP, 21 déc. 2026)
    usure: so != null ? 1 + JAMBES.souffle * (4 - clamp(so, 2, 6)) / 2 : 1,
    // en avantage et en désavantage numérique (`enSituation`) : son Avantage et son Désavantage sur 20
    an: 1 + SPECIALES.ecart * (clamp(avantage ?? 10, 1, 20) - 10) / 10,
    dn: 1 + SPECIALES.ecart * (clamp(desavantage ?? 10, 1, 20) - 10) / 10,
    maniement: clamp(jeu, 1, 20) / 20,    // la lame qui part avant le corps (`MANIEMENT`) : sa cote Jeu, sur 20
    defense: defense / 20,                // le harpon
    masse,
    equilibre: 0.7 + 0.03 * robustesse,   // × le seuil de chute
    // LA MISE EN ÉCHEC (JP, 21 déc. 2026 : les cotes qui existent) : ses mises en échec par match, la cote que le moteur de saison
    // lit (`coupsDe`, js/sim.js : comptées dès 2005-06, estimées avant), sur 20 ; un frappeur renverse en arrivant moins vite.
    // Sans elle (une scène, un robot), la moyenne
    echec: 1 + ECHEC.cote * (clamp(coups ?? 10, 1, 20) - 10) / 10,
    agilite: 1 + clamp((PATIN.masse - masse) / 300, -PATIN.agilite, PATIN.agilite),   // un petit tourne un peu plus court : × l'adhérence et le pivot
    main: main === 'D' ? 1 : -1,          // sa main (le côté de sa lame, + à sa droite) : un droitier, un gaucher (la LNH le dit)
    robuste: clamp(robustesse, 1, 20) / 20,          // la bagarre : sa Robustesse sur 20 (le lot 4)
    pim: pim == null ? null : Math.max(0, pim),      // … et ses vraies minutes de punition par match à la LNH, si le shard les a
    cotes: { tir: clamp(tir, 1, 20), jeu: clamp(jeu, 1, 20), defense: clamp(defense, 1, 20), dn: clamp(desavantage ?? 10, 1, 20) },   // l'IA (js/glace-ia.js) : le placement selon les cotes (le lot 5) ; le moteur ne la lit pas
    ...(passif ? { passif } : {}),   // js/glace-passifs.js : ce qui le rend meilleur, un moment
  }, traits);
}
/*
 * CE QUE L'ERRE COÛTE EN MÈTRES (18 déc. 2026) : lancé à `v` m/s, la distance pour s'arrêter, le bâton à l'envers
 * (`PATIN.frein` plus la glisse), et celle qu'on glisse le bâton lâché. dv/dt = −(F + k·v) : d = v/k − F/k² · ln(1 + k·v/F).
 * L'IA (js/glace-ia.js) freine et lâche le bâton d'après elles, jamais d'après un chiffre à elle.
 */
const parcouru = (v, F, k) => v <= 0 ? 0 : v / k - F / (k * k) * Math.log(1 + k * v / F);
export const distanceDArret = v => parcouru(v, PATIN.frein + PATIN.erre, PATIN.glisse);
const distanceDErre = v => parcouru(v, PATIN.erre, PATIN.glisse);
/* La difficulté : ce que le club de l'IA vaut de plus ou de moins (JP : *toutes les mécaniques*). */
export const DIFFICULTES = { facile: 0.93, normal: 1, difficile: 1.07 };
/*
 * MONTER UN JEU (JP, 24 déc. 2026, au téléphone : *plus facile de faire des jeux*). Le joueur que tu tiens, sauf à Difficile :
 * `passe`, la part de ses passes coupées qui le restent (le dé de `chanceDeCouper`) ; `baton`, la part des coups de bâton que
 * l'IA tente sur lui, rondelle à la lame (js/glace-ia.js `CHASSE_IA`) : elle le serre, mais lui laisse le temps de lever la tête.
 * `temps` : s de plus que l'IA met à lire qu'il a la rondelle, et `pres` : m, d'aussi près (js/glace-ia.js `lecture` ; *encore frénétique*).
 * `libre` : m de plus autour de la lame de ton club pour ramasser une rondelle libre ; `retour` : s où ses défenseurs figent sur le retour
 * que leur gardien vient de donner (JP : *les rebonds sont pas pris*).
 */
export const AIDE = { facile: { passe: 0.4, baton: 0.3, temps: 2, pres: 1.6, libre: 0.9, retour: 0.9 }, normal: { passe: 0.6, baton: 0.5, temps: 0.9, pres: 1.6, libre: 0.6, retour: 0.5 }, difficile: { passe: 1, baton: 1, temps: 0, pres: 0, libre: 0, retour: 0 } };
/* Le joueur que tient une main humaine. */
const tienne = (etat, s) => etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id;
export const aideA = (etat, s) => (etat.aide && etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id ? etat.aide : AIDE.difficile);
export function parametresDuGardien({ arrets: cote = 10, droite = false, traits = [], passif = null } = {}) {
  const arrets = 10 + GARDIEN.pese * (cote - 10);
  // `controle` : la part de ses rebonds qu'il envoie au coin, et sa chance au harpon, de sa cote Arrêts.
  const engage = clamp(1 - GARDIEN.cote * (cote > 10 ? GARDIEN.peseFeinte : 1) * (cote - 10), 0.5, 1.5);   // un gardien ordinaire s'engage trop et se laisse emporter, un grand moins
  return poserLesTraits({ reaction: GARDIEN.reaction - 0.004 * (arrets - 10), demi: GARDIEN.demi + 0.005 * (arrets - 10), vMax: GARDIEN.vMax, traverse: GARDIEN.surPasse + GARDIEN.surPasseCote * (cote - 10), controle: 0.25 + 0.025 * arrets, harpon: GARDIEN.harpon.chance + GARDIEN.harpon.parArret * arrets,
    defi: GARDIEN.defi.sortie * engage, mord: engage, suivi: GARDIEN.suivi / clamp(1 - GARDIEN.cote * (arrets - 10), 0.5, 1.5), main: droite ? 1 : -1, ...(passif ? { passif } : {}) }, traits);   // `main` : la main de sa mitaine, −1 la gauche (presque tous), 1 la droite (data/mitaines.js)
}
/* Ce que la rondelle touche du gardien `Gd` : la jambière en bas, le tronc dans l'axe, sinon sa mitaine ou son bouclier, selon la main qui attrape. */
export function partTouchee(Gd, R) {
  if (R.z < GARDIEN.papillon.haut) return 'jambiere';
  if (Math.abs(R.y - Gd.y) < GARDIEN.centre) return 'corps';
  return (R.y - Gd.y) * Gd.sens * (Gd.p.main || -1) < 0 ? 'mitaine' : 'bouclier';
}

/* ---------- l'état ---------- */
function patineur(id, equipe, x, y, cap, extra = {}) {
  const p = extra.p || parametresDuPatineur();
  return {
    id, equipe, poste: extra.poste || 'C', cote: extra.cote || null, nom: extra.nom || id, visage: extra.visage || null, numero: extra.numero || null, allure: extra.allure || null, badge: extra.badge || null, gabarit: extra.gabarit || null, ligne: extra.ligne ?? 0,
    x, y, vx: 0, vy: 0, cap, masse: p.masse, rayon: PATIN.rayon, p,
    auSol: 0, foulee: 0, pousse: 0, virage: 0, freine: false, charge: 0, lachee: 0, tenaitTir: false, tenaitPasse: false, tenaitEchec: false,
    harpon: 0, harponRepos: 0, elan: 0, elanRepos: 0, jambes: 100, surGlace: true, boxe: false, touche: -10, tamponPasse: -1, tamponTir: -1,
    av: BATON.lame[0], lat: (p.main || -1) * BATON.cote, protege: false, feinte: 0, feinteRepos: 0, feinteCote: 0, feinteT: -99, tenaitFeinte: false, mordu: null, souffle: 100, souffleRepos: 0, aBout: false,
    poste0: extra.poste0 || null, ia: null, stats: { buts: 0, aides: 0, tirs: 0, echecs: 0, renverses: 0, vols: 0, blocs: 0, tg: 0 },
  };
}
function gardienNeuf(equipe, sens, extra = {}) {
  const p = extra.p || parametresDuGardien();
  return { equipe, sens, nom: extra.nom || 'le gardien', visage: extra.visage || null, numero: extra.numero || null, allure: extra.allure || null, p, x: sens * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [], retire: false, arrets: 0, harponRepos: 0, joue: false, jouerRepos: 0 };
}

/**
 * LE TERRAIN DE JEU (l'entraînement) : toi à gauche du centre, la rondelle au centre, un plot (un adversaire qui ne
 * fait que se tenir debout, pour sentir la mise en échec) dans la zone, et le gardien dans son filet, à droite.
 */
export function nouvelleGlace(graine = 'glace') {
  const gardien = gardienNeuf('B', 1);
  const etat = {
    mode: 'entrainement', graine, de: generateur(graine), t: 0, reste: 0, ia: null, humains: ['A'], controles: { A: 'toi', B: null }, changeTenu: {}, changeT: {},
    rondelle: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, dernier: null, parEquipe: {}, passeDe: null, passeVers: null },
    patineurs: [
      patineur('toi', 'A', -6, 0, 0),
      patineur('plot', 'B', LIGNE_BUT - 12, -4.5, Math.PI, { poste0: { x: LIGNE_BUT - 12, y: -4.5 } }),
    ],
    gardiens: [gardien],
    equipes: { A: { attaque: 1, nom: 'Toi', tag: 'TOI' }, B: { attaque: -1, nom: 'Le plot', tag: 'EUX' } },
    compte: { tirs: 0, buts: 0, arrets: 0, poteaux: 0, echecs: 0 },
    arret: null, dernierTir: 0,
    match: null, mej: null, enJeu: true,
  };
  etat.gardien = gardien;
  return etat;
}

/**
 * UN MATCH : deux clubs. `club` = { nom, tag, patineurs: [{ id, nom, visage, poste: 'AG'|'C'|'AD'|'D', ligne, p }],
 * gardien: { nom, visage, p }, auxiliaire?: { nom, visage, p }, unites?: { an: [[id…]…], dn: [[id…]…] } }. Les trios et les
 * paires dans l'ordre des lignes (autant qu'il y en a : 4 et 3 pour un vrai club, 3 et 2 pour les clubs des juges) ; les
 * unités d'avantage (5 joueurs) et de désavantage (4), par les ids du club. `humain` : 'A' (toi),
 * ou null (deux IA, pour mesurer). `ia` : la fonction de js/glace-ia.js. `regles` : { horsjeu, degagement }.
 */
export function nouveauMatch({ graine = 'match', A, B, periode = MATCH.periode, prolongation = MATCH.prolongation, humain = 'A', humains = null, ia = null, regles = {}, series = false, difficulte = 'normal', passifs = true } = {}) {
  const quiJoue = humains || (humain ? [humain] : []);
  const etat = {
    mode: 'match', graine, de: generateur(graine), t: 0, reste: 0, ia, humains: quiJoue, aide: AIDE[difficulte] || AIDE.normal, controles: { A: null, B: null }, changeTenu: {}, changeT: {}, ligneTenue: {},
    rondelle: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, dernier: null, parEquipe: {}, passeDe: null, passeVers: null },
    patineurs: [], gardiens: [], equipes: {},
    compte: { tirs: 0, buts: 0, arrets: 0, poteaux: 0, echecs: 0 },
    arret: null, dernierTir: 0, enJeu: false, mej: null,
    regles: { horsjeu: regles.horsjeu !== false, degagement: regles.degagement !== false },
    match: {
      periode: 1, duree: periode, reste: periode, dureeOT: prolongation, prolongation: false, series: !!series, fini: false, vainqueur: null,
      pointage: { A: 0, B: 0 }, refuses: { A: 0, B: 0 }, tirs: { A: 0, B: 0 }, echecs: { A: 0, B: 0 }, renverses: { A: 0, B: 0 }, vols: { A: 0, B: 0 }, mej: { A: 0, B: 0 }, pim: { A: 0, B: 0 }, blocs: { A: 0, B: 0 },
      penalites: [], enAttente: null, horsJeuDiffere: null, fusillade: null, ronde: null, tirDePunition: null, journal: [], touches: { A: [], B: [] }, etoiles: [],
      bagarre: null, bagarres: [], passifs: passifs ? suiviDesPassifs() : null,
    },
  };
  const f = DIFFICULTES[difficulte] || 1;
  for (const [eq, club] of [['A', A], ['B', B]]) {
    const attaque = eq === 'A' ? 1 : -1;
    // LES PUNITIONS À L'ÉPOQUE DU CLUB (V25 A2) : les fautes de bâton se sifflent au rythme de sa saison, lu dans le moteur.
    // Autant de trios et de paires que le club en a (au moins 3 et 2, comme avant).
    const nLignes = g => Math.max(g === 'F' ? 3 : 2, 1 + Math.max(0, ...club.patineurs.filter(j => (j.poste === 'D') === (g === 'D')).map(j => j.ligne || 0)));
    const E = { attaque, nom: club.nom || eq, tag: club.tag || eq, lignes: { F: Array.from({ length: nLignes('F') }, () => []), D: Array.from({ length: nLignes('D') }, () => []) }, enPoste: { F: 0, D: 0, an: 0, dn: 0 }, special: null, presence: 0, punitions: facteurPunitionsEpoque(club.annee) };
    // La difficulté pèse sur le club que l'IA joue seule.
    const force = quiJoue.includes(eq) ? 1 : f;
    club.patineurs.forEach((j, k) => {
      const p0 = j.p || parametresDuPatineur();
      const p = force === 1 ? p0 : { ...p0, vMax: p0.vMax * force, accel: p0.accel * force, tir: p0.tir * force, precision: p0.precision / force };
      const s = patineur(j.id != null ? `${eq}:${j.id}` : `${eq}:${k}`, eq, -attaque * 5, 0, attaque > 0 ? 0 : Math.PI,
        { poste: j.poste, cote: j.cote, nom: j.nom, visage: j.visage, numero: j.numero, allure: j.allure, badge: j.badge, gabarit: j.gabarit, ligne: j.ligne || 0, p });   // `numero`, `allure`, `gabarit` : au dessin seulement (js/sur-glace.js `GABARIT`)
      s.surGlace = false;
      etat.patineurs.push(s);
      const groupe = j.poste === 'D' ? 'D' : 'F';
      const li = E.lignes[groupe][Math.min(j.ligne || 0, E.lignes[groupe].length - 1)];
      li.push(s.id);
    });
    // LES UNITÉS SPÉCIALES (JP : *unités spéciales*, comme NHL 94) : leurs ids du club, en ids du match ; une unité vide part.
    const idDe = id => `${eq}:${id}`, connus = new Set(etat.patineurs.filter(p => p.equipe === eq).map(p => p.id));
    const unites = k => ((club.unites && club.unites[k]) || []).map(u => u.map(idDe).filter(id => connus.has(id))).filter(u => u.length);
    E.unites = { an: unites('an'), dn: unites('dn') };
    etat.equipes[eq] = E;
    const forcer = p0 => (force === 1 ? p0 : { ...p0, reaction: p0.reaction / (force * force), demi: p0.demi * force });
    const pg = forcer((club.gardien && club.gardien.p) || parametresDuGardien());
    etat.gardiens.push(gardienNeuf(eq, -attaque, { ...club.gardien, p: pg }));
    // L'AUXILIAIRE attend au banc : son nom, son visage, ses paramètres, ses arrêts et ses buts accordés (`changerDeGardien`).
    E.auxiliaire = club.auxiliaire ? { nom: club.auxiliaire.nom || 'l\'auxiliaire', visage: club.auxiliaire.visage || null, numero: club.auxiliaire.numero || null, allure: club.auxiliaire.allure || null, p: forcer(club.auxiliaire.p || parametresDuGardien()), arrets: 0, contre: 0 } : null;
    E.releve = false;
  }
  for (const eq of ['A', 'B']) habiller(etat, eq);
  // Placés dès le coup de sifflet du début (ils attendaient, les cinq empilés au même point, la première mise en jeu).
  placerMiseEnJeu(etat, { x: 0, y: 0 }); etat.mej = null;
  arreter(etat, 'debut', { x: 0, y: 0 }, 0.5);
  return etat;
}

const gardienDe = (etat, eq) => etat.gardiens.find(g => g.equipe === eq) || etat.gardiens[0];
export const surGlace = (etat, eq) => etat.patineurs.filter(s => s.equipe === eq && s.surGlace);
const parId = (etat, id) => etat.patineurs.find(s => s.id === id);
/* Les punis qui comptent pour l'avantage numérique : une majeure de bagarre est coïncidente (`avantage`, les secondes qui comptent encore). */
/* Le club `eq` en avantage numérique ('an'), en désavantage ('dn') ou à forces égales (null) : les punis qui comptent. */
const situationDe = (etat, eq) => { const n = penalisesDe(etat, eq), m = penalisesDe(etat, autre(eq)); return m > n ? 'an' : n > m ? 'dn' : null; };
/*
 * SES PARAMÈTRES EN SITUATION (JP, 21 déc. 2026) : en avantage, l'écart de sa passe et de son lancer se divise par son `an` ; en
 * désavantage, sa Défense (le harpon, la passe coupée : `chanceDeCouper`) se multiplie par son `dn`. Ses paramètres de base se
 * gardent (`pBase`) ; des paramètres posés ailleurs (une scène, la difficulté) deviennent la base.
 */
function enSituation(s, situ) {
  if (s.p !== s.pSitu) { s.pBase = s.p; s.situ = null; s.an = s.p.an ?? 1; s.dn = s.p.dn ?? 1; }
  const plus = !!(s.passifActif && s.pBase.passif);   // son passif est allumé (js/glace-passifs.js)
  if (s.situ === situ && !!s.avecPassif === plus) return;
  const b = plus ? avecPassif(s.pBase) : s.pBase;
  s.avecPassif = plus;
  s.p = situ === 'an' ? { ...b, precision: b.precision / s.an, passe: b.passe / s.an } : situ === 'dn' ? { ...b, defense: b.defense * s.dn } : b;
  s.pSitu = s.p; s.situ = situ;
}
/* CE QU'IL COUVRE EN DÉSAVANTAGE (JP, 21 déc. 2026, sur carte : « La DN règle aussi la couverture ») : la portée de son bâton
 * dans les couloirs de passe et la largeur de son corps devant un tir se multiplient par son `dn` ; ailleurs, 1. Ses collisions,
 * elles, ne changent pas. */
export const couvre = s => (s.situ === 'dn' ? s.p.dn ?? 1 : 1);
/* LE TIR DE LA POINTE PASSE (JP, 31 déc. 2026 : *l'adapter en fonction des stats*) : la largeur du corps qu'un tir de défenseur trouve
 * devant lui, selon son Tir : `PERCE` de moins à 20, d'autant de plus à 0 ; un 10, comme avant. */
const PERCE = 0.8;
/* … et son lancer part plus vite (`POINTE_TIR` de plus à 20, de moins à 0), moins étalé d'autant au carré : de loin, c'est ce qui bat un gardien. */
const POINTE_TIR = 0.4;
const pointe = s => (s.poste === 'D' ? 1 + POINTE_TIR * (s.p.cotes.tir - 10) / 10 : 1);
const devantLeTir = (etat, vol) => { const d = etat.rondelle.dernier, t = vol && d && d.tir ? parId(etat, d.id) : null; return t && t.poste === 'D' ? 1 - PERCE * (t.p.cotes.tir - 10) / 10 : 1; };
export const penalisesDe = (etat, eq) => etat.match.penalites.filter(p => p.equipe === eq && p.avantage > 0).length;
/* Combien de patineurs une équipe a droit sur la glace : cinq, trois en prolongation, moins ses punis, trois au moins. */
export function droitSurGlace(etat, eq) {
  const base = etat.match.prolongation && !etat.match.series ? MATCH.surglaceOT : MATCH.surglace;
  const sixieme = gardienDe(etat, eq).retire ? 1 : 0;
  return Math.max(3, base - penalisesDe(etat, eq)) + sixieme;
}
/*
 * RETIRER LE GARDIEN (un sixième attaquant) : il va au banc tout de suite, le patineur le plus reposé du banc saute sur
 * la glace par la porte ; remis en plein jeu, il attend qu'un patineur sorte par la porte (le lot 3 : il revenait avec
 * les six sur la glace), et à l'arrêt de jeu, il revient tout de suite. L'IA le fait d'elle-même en fin de match quand
 * elle tire de l'arrière (`DESERT`), et le remet au sifflet (`rentreAuFilet`).
 */
export function retirerGardien(etat, eq, oui) {
  const Gd = gardienDe(etat, eq);
  if (!etat.match) return;
  if (oui && bancFerme(etat, eq)) return;
  if (!oui) { if (Gd.retire) { if (etat.enJeu && !etat.arret) Gd.retour = true; else { Gd.retire = false; Gd.retour = false; } } return; }
  if (Gd.retour) { Gd.retour = false; return; }
  if (Gd.retire) return;
  Gd.retire = true;
  Object.assign(Gd, { x: (eq === 'A' ? -1 : 1) * BANC.x, y: W / 2 + 1.2, vx: 0, vy: 0 });
  const banc = etat.patineurs.filter(s => s.equipe === eq && !s.surGlace && !s.boxe).sort((a, b) => b.jambes - a.jambes)[0];
  if (banc) { const porte = porteDuBanc(eq); banc.surGlace = true; banc.x = porte.x; banc.y = porte.y; banc.vx = 0; banc.vy = 0; banc.cap = -Math.PI / 2; }
}

/* Au sifflet, le gardien de l'IA rentre : à égalité, à trois buts, ou si la mise en jeu est chez lui et qu'il reste du temps (`DESERT`). */
function rentreAuFilet(etat, Gd, point) {
  const M = etat.match, eq = Gd.equipe;
  if (!M || !Gd.retire || etat.humains.includes(eq)) return false;
  const fenetre = fenetreDuDesert(M, M.pointage[autre(eq)] - M.pointage[eq]);
  return !fenetre || point.x * etat.equipes[eq].attaque < -BLEUE && M.reste > fenetre * DESERT.garde;
}
/*
 * CHANGER DE GARDIEN : l'auxiliaire entre, le partant va au banc (son nom, son visage, ses paramètres, ses arrêts et
 * ses buts accordés s'échangent ; le gardien sur la glace reste le même objet, à la même place). Une fois par club et par
 * match pour l'IA (`E.releve`) ; toi, autant que tu veux, de la pause.
 */
export function changerDeGardien(etat, eq) {
  const E = etat.equipes[eq], Gd = gardienDe(etat, eq);
  if (!etat.match || !E.auxiliaire || bancFerme(etat, eq)) return false;
  const banc = E.auxiliaire;
  finDuPassif(etat, eq);
  E.auxiliaire = { nom: Gd.nom, visage: Gd.visage, numero: Gd.numero, allure: Gd.allure, p: Gd.p, arrets: Gd.arrets, contre: Gd.contre || 0 };
  Object.assign(Gd, { nom: banc.nom, visage: banc.visage, numero: banc.numero, allure: banc.allure, p: banc.p, arrets: banc.arrets, contre: banc.contre });
  E.releve = true;
  return true;
}

/* ---------- l'alignement : qui est sur la glace ---------- */
/*
 * HABILLER à un arrêt de jeu : le trio et la paire en poste, moins les punis, au nombre permis. Le changement de
 * ligne se fait ici, quand la ligne en poste est fatiguée (`JAMBES.changement`) ou a assez joué (`presence`) :
 * la suivante entre, la plus reposée d'abord.
 */
const jambesDe = etat => ids => ids.reduce((a, id) => a + parId(etat, id).jambes, 0) / Math.max(1, ids.length);
const glaceDe = etat => ids => ids.reduce((a, id) => a + parId(etat, id).stats.tg, 0) / Math.max(1, ids.length);
/* La ligne du groupe `g` à la prochaine mise en jeu. Celle en poste a assez joué (sa présence selon son rang, `ROTATION`) ou
   fatigue : la suivante entre, si elle a ses jambes ; sinon la plus reposée, si elle l'est plus que celle en poste. */
function ligneALaRemise(E, g, moyenne, tgDe) {
  const l = E.lignes[g], ici = E.enPoste[g];
  if (!(moyenne(l[ici]) < JAMBES.changement || E.presence > JAMBES.presence * presenceDe(g, ici))) return ici;
  const k = ligneSuivante(g, l, ici, j => moyenne(l[j]), j => tgDe(l[j]));
  return k >= 0 && (moyenne(l[k]) >= JAMBES.frais || moyenne(l[k]) > moyenne(l[ici])) ? k : ici;
}
/* Le trio qui sautera sur la glace à la mise en jeu, lu d'avance pendant l'arrêt pour l'annoncer (js/glace-encadres.js) : la
   règle même d'`habiller`, sans rien changer. À forces inégales, les unités spéciales jouent : null ; à 3 contre 3 aussi. */
export function trioALaRemise(etat, eq) {
  if (bancFerme(etat, eq)) return null;
  const E = etat.equipes[eq];
  if (penalisesDe(etat, 'A') !== penalisesDe(etat, 'B')) return null;
  if (etat.match.prolongation && !etat.match.series) return null;   // à 3 contre 3, deux avants sautent, pas un trio
  const k = E.choix != null ? E.choix : E.lignes.F.filter(l => l.length).length < 2 ? E.enPoste.F : ligneALaRemise(E, 'F', jambesDe(etat), glaceDe(etat));
  return E.lignes.F[k]?.some(id => etat.match.penalites.some(p => p.id === id)) ? null : k;   // un des trois au cachot (la bagarre, une punition de chaque bord) : ce trio-là ne saute pas au complet
}
function habiller(etat, eq) {
  const E = etat.equipes[eq], moyenne = jambesDe(etat), tgDe = glaceDe(etat);
  let change = false;
  // LE TRIO QUE TU CHOISIS (Y à l'arrêt de jeu, comme NHL 94) : c'est lui qui joue, les jambes n'y changent rien.
  if (E.choix != null && E.lignes.F[E.choix] && E.lignes.F[E.choix].length) { if (E.choix !== E.enPoste.F) { E.enPoste.F = E.choix; change = true; } }
  // LA RELÈVE (`RELEVE`) : l'IA sort son partant après un mauvais début, à un arrêt de jeu, une fois.
  const Gd = gardienDe(etat, eq);
  if (!etat.humains.includes(eq) && E.auxiliaire && !E.releve && !Gd.retire && etat.match.periode <= RELEVE.avant && (Gd.contre || 0) >= RELEVE.buts && Gd.arrets / Math.max(1, Gd.arrets + Gd.contre) < RELEVE.pct) changerDeGardien(etat, eq);
  // LES UNITÉS SPÉCIALES : en avantage numérique (l'autre a plus de punis), l'unité d'avantage ; en désavantage, celle du
  // désavantage ; la plus reposée prend la relève quand celle en poste a assez joué ou fatigue, comme une ligne.
  const nous = penalisesDe(etat, eq), eux = penalisesDe(etat, eq === 'A' ? 'B' : 'A');
  const special = etat.match.prolongation && !etat.match.series ? null : eux > nous && E.unites.an.length ? 'an' : nous > eux && E.unites.dn.length ? 'dn' : null;
  if (special !== E.special) { E.special = special; change = true; }
  if (special) {
    const us = E.unites[special];
    if (E.enPoste[special] >= us.length) E.enPoste[special] = 0;
    if (us.length > 1 && (moyenne(us[E.enPoste[special]]) < JAMBES.changement || E.presence > JAMBES.presence)) {
      const k = us.map((u, i) => i).sort((p, q) => moyenne(us[q]) - moyenne(us[p]))[0];
      if (k !== E.enPoste[special]) { E.enPoste[special] = k; change = true; }
    }
  }
  for (const g of ['F', 'D']) {
    const lignes = E.lignes[g].filter(l => l.length);
    if (lignes.length < 2 || (g === 'F' && E.choix != null)) continue;
    const k = ligneALaRemise(E, g, moyenne, tgDe);
    if (k !== E.enPoste[g]) { E.enPoste[g] = k; change = true; }
  }
  const droit = droitSurGlace(etat, eq);
  const boxe = new Set(etat.match.penalites.map(p => p.id));
  const ordreF = ['C', 'AG', 'AD'];
  let choisis;
  if (special) choisis = E.unites[special][E.enPoste[special]].filter(id => !boxe.has(id)).slice(0, droit);
  else {
    const F = E.lignes.F[E.enPoste.F].filter(id => !boxe.has(id)), D = E.lignes.D[E.enPoste.D].filter(id => !boxe.has(id));
    // Le nombre permis : à cinq, 3 F + 2 D ; à quatre, 2 F + 2 D ; à trois, 2 F + 1 D.
    const nF = droit >= 5 ? 3 : 2, nD = droit - nF;
    choisis = [
      ...F.slice().sort((a, b) => ordreF.indexOf(parId(etat, a).poste) - ordreF.indexOf(parId(etat, b).poste)).slice(0, nF),
      ...D.slice(0, nD),
    ];
  }
  // Il manque du monde (les lignes trop courtes, les punis) : on complète avec les plus reposés du banc.
  if (choisis.length < droit) {
    const banc = etat.patineurs.filter(s => s.equipe === eq && !choisis.includes(s.id) && !boxe.has(s.id)).sort((a, b) => b.jambes - a.jambes);
    for (const s of banc) { if (choisis.length >= droit) break; choisis.push(s.id); }
  }
  for (const s of etat.patineurs) if (s.equipe === eq && !s.boxe) s.surGlace = choisis.includes(s.id);
  if (change) E.presence = 0;
  E.choix = null;
}
/*
 * CHOISIR SON TRIO (le lot 3) : à un arrêt de jeu, Y (`ligne`) passe au trio suivant ; il saute sur la glace pour la
 * mise en jeu, qui se replace (la rondelle tombe `MEJ.chute` s plus tard). Une fois que la rondelle est tombée, c'est fini.
 */
function choisirTrio(etat, eq, ev) {
  if (bancFerme(etat, eq)) return;
  const E = etat.equipes[eq];
  const n = E.lignes.F.length;
  let k = E.choix != null ? E.choix : E.enPoste.F;
  for (let i = 0; i < n; i++) { k = (k + 1) % n; if (E.lignes.F[k].length) break; }
  E.choix = k;
  if (etat.mej) placerMiseEnJeu(etat, etat.mej.point);
  const ids = E.lignes.F[k];
  ev.push({ type: 'trio', equipe: eq, ligne: k, jambes: Math.round(ids.reduce((a, id) => a + parId(etat, id).jambes, 0) / Math.max(1, ids.length)) });
}
/*
 * TES BOUTONS SONT À TOI, PAS À UN JOUEUR. L'écran les adresse à celui que tu tenais au début de l'image : ton joueur changé
 * entre deux pas, le nouveau n'a pas d'entrée, et le bouton tenu passait pour relâché. Sans entrée pour lui, celle que tu as
 * donnée. Rend [l'id, l'entrée], ou null.
 */
function tesBoutons(etat, entrees, eq) {
  const ctl = etat.controles[eq];
  if (ctl && entrees[ctl]) return [ctl, entrees[ctl]];
  return Object.entries(entrees).find(([id, x]) => x && (parId(etat, id) || {}).equipe === eq) || null;
}
/* Y à l'arrêt de jeu, pour chaque humain : un appui, un trio, même tenu (22 déc. 2026 : il en passait un par image). */
function lireLesTrios(etat, entrees, ev) {
  for (const eq of etat.humains) {
    const b = tesBoutons(etat, entrees, eq), veut = !!(b && b[1].ligne);
    if (veut && !etat.ligneTenue[eq] && !(etat.mej && etat.mej.appuis[eq])) choisirTrio(etat, eq, ev);
    etat.ligneTenue[eq] = veut;
  }
}
/*
 * LE BOUTON DÉJÀ TENU NE FAIT RIEN (JP, 22 déc. 2026) quand ton joueur change, ou quand le jeu s'arrête ou repart : il attend
 * d'être relâché. Le même joueur, sans arrêt, garde ce qu'il a commencé (le tir qui se charge) ; et ta passe partie, le tir tenu
 * suit chez celui qu'elle vise : c'est le tir sur réception. `aveugles` : les clubs sans joueur au début de l'image, dont l'écran
 * n'a pas pu donner les boutons ; on ne les croit pas relâchés.
 */
const GESTES = { passe: ['passe'], tir: ['tir'], echec: ['echec'], y: ['changer', 'feinte', 'pied', 'ligne'] };
function sansLesTenus(etat, entrees, aveugles) {
  const phase = etat.match.bagarre ? 'bagarre' : etat.arret ? 'arret' : etat.mej ? 'mej' : 'jeu', R = etat.rondelle;
  for (const eq of etat.humains) {
    const ctl = etat.controles[eq], T = (etat.mains ||= {})[eq] ||= { ctl, phase, tenus: {}, morts: {} };
    const passee = T.phase === phase && !R.porteur && R.passeVers === ctl && R.passeDe === T.ctl;
    if (T.ctl !== ctl || T.phase !== phase) for (const k in GESTES) if (T.tenus[k] && !(passee && k === 'tir')) T.morts[k] = true;
    T.ctl = ctl; T.phase = phase;
    const [id, e] = tesBoutons(etat, entrees, eq) || [];
    if (!e) { if (!aveugles.includes(eq)) { T.tenus = {}; T.morts = {}; } continue; }
    let vus = e;
    for (const k in GESTES) {
      T.tenus[k] = GESTES[k].some(g => e[g]);
      if (!T.tenus[k]) T.morts[k] = false;
      if (T.morts[k]) vus = { ...vus, ...Object.fromEntries(GESTES[k].map(g => [g, false])) };
    }
    // éteint, le tir n'est pas « relâché » : il ne part pas
    if (T.morts.tir && ctl) { const s = parId(etat, ctl); s.tenaitTir = false; s.charge = 0; }
    if (vus !== e) entrees = { ...entrees, [id]: vus };
  }
  return entrees;
}

/* ---------- la patinoire : la bande, les coins, le filet ---------- */
/* LA RONDELLE QUI LONGE LA BANDE (7 nov. 2026) : `mu` freine ce qui file le long d'elle, à cette part de la poussée qui
 * la frappe (Coulomb : un coup franc freine plus qu'un frôlement) ; ce qui la frôle à moins de `colle` m/s en travers ne
 * rebondit pas : il reste collé et roule le long. Le patineur n'a ni l'un ni l'autre (0). */
export function bander(o, r, rest, mu = 0, colle = 0) {
  const X = L / 2, Y = W / 2;
  const rend = vn => vn < colle ? 0 : rest;
  const frotte = (t, imp) => Math.sign(t) * Math.max(0, Math.abs(t) - mu * imp);
  let choc = 0;
  if (Math.abs(o.x) > X - COIN && Math.abs(o.y) > Y - COIN) {
    const cx = Math.sign(o.x) * (X - COIN), cy = Math.sign(o.y) * (Y - COIN);
    const dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy) || 1e-9;
    if (d > COIN - r) {
      const nx = dx / d, ny = dy / d;
      o.x = cx + nx * (COIN - r); o.y = cy + ny * (COIN - r);
      const vn = o.vx * nx + o.vy * ny;
      if (vn > 0) {
        const re = rend(vn), tx = o.vx - vn * nx, ty = o.vy - vn * ny, vt = hyp(tx, ty);
        const k = vt > 0 ? Math.max(0, vt - mu * (1 + re) * vn) / vt : 0;
        o.vx = tx * k - re * vn * nx; o.vy = ty * k - re * vn * ny; choc = vn;
      }
    }
    return choc;
  }
  if (o.x > X - r) { o.x = X - r; if (o.vx > 0) { choc = o.vx; const re = rend(o.vx); o.vy = frotte(o.vy, (1 + re) * o.vx); o.vx = -o.vx * re; } }
  else if (o.x < -X + r) { o.x = -X + r; if (o.vx < 0) { choc = -o.vx; const re = rend(-o.vx); o.vy = frotte(o.vy, (1 + re) * -o.vx); o.vx = -o.vx * re; } }
  if (o.y > Y - r) { o.y = Y - r; if (o.vy > 0) { choc = Math.max(choc, o.vy); const re = rend(o.vy); o.vx = frotte(o.vx, (1 + re) * o.vy); o.vy = -o.vy * re; } }
  else if (o.y < -Y + r) { o.y = -Y + r; if (o.vy < 0) { choc = Math.max(choc, -o.vy); const re = rend(-o.vy); o.vx = frotte(o.vx, (1 + re) * -o.vy); o.vy = -o.vy * re; } }
  return choc;
}

/*
 * LA RONDELLE CONTRE UN CORPS QUI BOUGE (JP, 1er janv. 2027 : *améliorer puck physics*) : le choc se juge à leur vitesse l'une contre l'autre. Avant,
 * un patineur lancé à 8 m/s passait sur une rondelle arrêtée sans lui donner d'élan. `pousse` : ce que rend le corps qui la ramasse en chemin,
 * presque rien (elle part devant ses patins, pas au tir).
 */
const CORPS = { rend: 0.3, pousse: 0.05, vive: 3, sort: 0.07 };   // `sort` : prise dans un corps, elle en sort de ça par pas, m, pas d'un coup
function contreCorps(R, s, rayon, rend = CORPS.rend) {
  const q = hyp(R.vx, R.vy) > CORPS.vive ? rend : CORPS.pousse;
  R.vx -= s.vx; R.vy -= s.vy;
  const x = R.x, y = R.y, choc = contreCercle(R, RONDELLE.rayon, s.x, s.y, rayon, q), d = hyp(R.x - x, R.y - y), k = Math.min(1, (CORPS.sort + hyp(R.vx, R.vy) * PAS) / (d || 1));
  R.x = x + (R.x - x) * k; R.y = y + (R.y - y) * k;
  R.vx += s.vx; R.vy += s.vy;
  return choc;
}
/*
 * ELLE NE TRAVERSE PLUS PERSONNE (le même jour ; mesuré : 56 fois par match, une rondelle au milieu d'un corps). La passe qu'on laisse filer,
 * ou qu'on n'a pas su couper, glisse le long des patins au lieu de passer dedans : poussée de côté, `glisse` fois son chemin au plus, sa vitesse
 * intacte, donc elle arrive quand même.
 */
const LE_LONG = { glisse: 0.35, tot: 1.35, marge: 0.05 };
function contourner(R, s) {
  const v = hyp(R.vx, R.vy), dx = R.x - s.x, dy = R.y - s.y, large = s.rayon + LE_LONG.marge, d = hyp(dx, dy);
  if (!v || R.z > 1 || d > LE_LONG.tot || (d > large && dx * (R.vx - s.vx) + dy * (R.vy - s.vy) > 0)) return;
  const nx = -R.vy / v, ny = R.vx / v, e = dx * nx + dy * ny, cote = Math.sign(e) || 1;
  const pas = Math.min(large - Math.abs(e), LE_LONG.glisse * v * PAS);
  if (pas > 0) { R.x += nx * cote * pas; R.y += ny * cote * pas; }
}

/* Un cercle contre un cercle fixe (un poteau, le gardien). Rend la vitesse d'approche perdue (0 si rien n'a touché). */
function contreCercle(o, r, cx, cy, cr, rest) {
  const dx = o.x - cx, dy = o.y - cy, d = hyp(dx, dy) || 1e-9;
  if (d >= cr + r) return 0;
  const nx = dx / d, ny = dy / d;
  o.x = cx + nx * (cr + r); o.y = cy + ny * (cr + r);
  const vn = o.vx * nx + o.vy * ny;
  if (vn < 0) { o.vx -= (1 + rest) * vn * nx; o.vy -= (1 + rest) * vn * ny; return -vn; }
  return 0;
}

/*
 * LE FILET, vu par la rondelle : deux poteaux ronds sur la ligne de but, deux côtés et un fond qui ne rendent presque rien. Ouvert devant.
 * Jugé sur tout le chemin du pas (la détection continue, le balayage d'un cercle ; 29 déc. 2026) : à 26 m/s, elle avance de 0,22 m par pas et le
 * poteau n'en fait que 0,07 ; vu à l'arrivée seulement, un tir en plein dessus passait au travers sept fois sur dix.
 */
function contreFilet(o, r, etat, ev) {
  const x0 = o.x - o.vx * PAS, y0 = o.y - o.vy * PAS;   // d'où elle vient
  for (const s of [1, -1]) {
    const xb = s * LIGNE_BUT, xf = s * (LIGNE_BUT + FILET.profond), demi = FILET.large / 2;
    for (const yp of [-demi, demi]) {
      const ex = x0 - xb, ey = y0 - yp, dx = o.x - x0, dy = o.y - y0, A = dx * dx + dy * dy, B = ex * dx + ey * dy, C = ex * ex + ey * ey - (FILET.poteau + r) ** 2, D = B * B - A * C;
      if (A > 0 && C > 0 && B < 0 && D > 0) { const t = (-B - Math.sqrt(D)) / A; if (t < 1) { o.x = x0 + dx * (t + 1e-6); o.y = y0 + dy * (t + 1e-6); } }
      if (contreCercle(o, r, xb, yp, FILET.poteau, RONDELLE.poteau) > 3) { etat.compte.poteaux++; ev.push({ type: 'poteau' }); }
    }
    // le fond et les côtés, traversés de dehors en un pas : on la ramène où elle est entrée
    const k = (xf - x0) / (o.x - x0), yk = y0 + (o.y - y0) * k;
    if ((x0 - xf) * s >= 0 && (o.x - xf) * s < 0 && Math.abs(yk) < demi) { o.x = xf; o.y = yk; }
    else if (Math.abs(y0) >= demi && (Math.abs(o.y) < demi || o.y * y0 < 0)) {
      const c = Math.sign(y0) * demi, q = (c - y0) / (o.y - y0), xq = x0 + (o.x - x0) * q;
      if ((xq - xb) * s > 0 && (xf - xq) * s > 0) { o.x = xq; o.y = c * (1 + 1e-6); }
    }
    const dedansX = s > 0 ? (o.x > xb && o.x < xf) : (o.x < xb && o.x > xf);
    const devantFond = s > 0 ? o.x < xf : o.x > xf;
    if (dedansX && Math.abs(o.y) > demi && Math.abs(o.y) - r < demi) {
      o.y = Math.sign(o.y) * (demi + r);
      if (Math.sign(o.vy) !== Math.sign(o.y)) o.vy = -o.vy * RONDELLE.filet;
    }
    if (!devantFond && Math.abs(o.y) < demi + r && Math.abs(o.x - xf) < r) {
      o.x = xf + s * r;
      if (s > 0 ? o.vx < 0 : o.vx > 0) o.vx = -o.vx * RONDELLE.filet;
    }
  }
}

/* Le filet, vu par un patineur : une boîte pleine, on la contourne. */
function patineurContreFilet(s) {
  for (const sg of [1, -1]) {
    const x0 = Math.min(sg * LIGNE_BUT, sg * (LIGNE_BUT + FILET.profond)), x1 = Math.max(sg * LIGNE_BUT, sg * (LIGNE_BUT + FILET.profond));
    const demi = FILET.large / 2;
    const px = clamp(s.x, x0, x1), py = clamp(s.y, -demi, demi);
    const dx = s.x - px, dy = s.y - py, d = hyp(dx, dy);
    if (d >= s.rayon || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    s.x = px + nx * s.rayon; s.y = py + ny * s.rayon;
    const vn = s.vx * nx + s.vy * ny;
    if (vn < 0) { s.vx -= vn * nx; s.vy -= vn * ny; }
  }
}

/* ---------- le patineur ---------- */
/*
 * LA FORME : ce que les jambes laissent (JP, 19 déc. 2026 : un trio fatigué devient *vraiment* moins bon, pour que changer paie ;
 * le 1er nov., c'était *ou pas de fatigue* : au pire 12 % de vitesse, rien au tir). Au-dessus de `seuil` jambes, rien ; en
 * dessous, la forme descend jusqu'à `plancher` à zéro jambe. Elle multiplie la pointe et la poussée, la vitesse du tir
 * (puissance `tir`) ; elle étale le tir et la passe (divisés par la forme à la puissance `precision`). NHL 94 : l'énergie
 * multiplie le plafond de vitesse et la puissance du tir.
 */
/* LE MENEUR (le trait du Rogue, js/glace-traits.js) : en 3e et en prolongation, ses jambes s'usent `MENEUR` fois moins. */
const MENEUR = 0.5;
export const FORME = { seuil: 75, plancher: 0.78, tir: 1, precision: 2 };
const formeDe = s => { const j = clamp(s.jambes, 0, 100); return j >= FORME.seuil ? 1 : FORME.plancher + (1 - FORME.plancher) * j / FORME.seuil; };
/*
 * PATINER. Le bâton (le stick de la manette) dit où on VEUT aller ; le corps suit avec son inertie :
 *   - le cap tourne vers le bâton, au plus `pivot` rad/s à l'arrêt, et de moins en moins vite à mesure que la
 *     vitesse monte (les lames ne tiennent que `adherence` m/s² de côté) ;
 *   - on pousse dans le sens du cap, d'autant moins que le bâton en est loin ; charger un tir coûte la moitié ;
 *     l'élan d'une mise en échec pousse plus fort ; les jambes fatiguées poussent moins ;
 *   - le bâton à l'envers, lancé, c'est le frein ;
 *   - la vitesse en travers du cap s'éteint (`grip`), mais pas d'un coup : au virage serré, ça dérive.
 */
/*
 * LA RELANCE (JP, 19 déc. 2026, au téléphone : *Breaker sec et changer plus souvent de direction aiderait*, puis *Pas trop sec,
 * juste plus facile de patiner dans une nouvelle direction*). Le patin de NHL 94 (l'erre, l'arrêt long, le virage large) reste ;
 * seulement, quand la direction demandée s'écarte de la course de plus de `seuil` rad, les lames mordent : la part de la
 * vitesse en travers de la nouvelle direction s'éteint à `morsure` par seconde de plus, celle qui part à reculons à `recul` fois ça
 * (le bâton à l'envers est aussi le freinage : l'arrêt raccourcit un peu, jamais sec), et
 * la poussée dans la nouvelle direction est `accel` fois plus franche ; l'effet monte de rien à `seuil` jusqu'au plein à
 * `plein` rad. En ligne droite, rien ne change. À LA MAIN SEULEMENT (`e.dose`, js/sur-glace.js) : appliquée partout, l'IA en
 * profitait aussi et les buts tombaient de 4,77 à 3,50 par match (ses défenseurs rattrapaient mieux). Au doigt seul jusqu'au 31 déc. 2026 ;
 * la manette et le clavier l'ont aussi (JP : *que tous les modes de contrôles se valent*) : c'était tout leur retard (`mesure_controles`).
 * PLUS SEC (JP, 23 déc. 2026 : *permettre changements de direction de patin plus sec*) : la relance commence dès 30° d'écart au
 * lieu de 60, le corps pivote jusqu'à `vire` fois plus vite en plus, et la poussée repart double. À la pointe, le virage de 90° glisse
 * 1,3 m au lieu de 1,9 et repart en 0,31 s au lieu de 0,35 ; à mi-vitesse, 0,4 m au lieu de 0,8. L'arrêt, la ligne droite et l'IA n'ont pas bougé.
 */
export const RELANCE = { seuil: 0.5, plein: 1.2, morsure: 8, recul: 0.12, accel: 1, vire: 2 };   // seuil 1,05, plein 1,57, morsure 4,5, recul 0,2, accel 0,4, sans `vire`, jusqu'au 24 déc. 2026
function relancer(s, phi, v) {
  if (v < 0.5) return 0;
  const ux = Math.cos(phi), uy = Math.sin(phi), long = s.vx * ux + s.vy * uy;
  const ecart = Math.acos(clamp(long / v, -1, 1));
  const k = clamp((ecart - RELANCE.seuil) / (RELANCE.plein - RELANCE.seuil), 0, 1);
  if (k <= 0) return 0;
  const f = Math.exp(-RELANCE.morsure * k * PAS), px = s.vx - long * ux, py = s.vy - long * uy;
  const l2 = long < 0 ? long * Math.exp(-RELANCE.morsure * RELANCE.recul * k * PAS) : long;   // ce qui part à reculons se mange aussi, moins : le bâton à l'envers reste un freinage, pas sec
  s.vx = l2 * ux + px * f; s.vy = l2 * uy + py * f;
  return k;
}
function patiner(s, e, enJeu, tard = false) {
  if (s.auSol > 0) {
    s.auSol = Math.max(0, s.auSol - PAS);   // à zéro juste : resté à −0,01, il empêchait la charge du frappé (`!s.auSol`) jusqu'au prochain changement
    if (s.couche > 0) s.couche -= PAS;
    const v = hyp(s.vx, s.vy);
    if (v > 0) { const f = Math.max(0, v - 4 * PAS) / v; s.vx *= f; s.vy *= f; }
    s.charge = 0;
    s.x += s.vx * PAS; s.y += s.vy * PAS;
    return;
  }
  if (s.fige > 0) { s.fige -= PAS; e = null; }   // il a mordu à la feinte (`FEINTE.fige`) : planté, il glisse
  const forme = formeDe(s);
  const recul = !!(e && e.recul);
  // À LA MAIN (`dose`), LE BÂTON EST AUSSI L'ALLURE (JP, 25 déc. 2026 : *vitesse de patin selon distance du joystick*) : à mi-course, la moitié
  // de la pointe. Avant, il ne dosait que la poussée : un petit coup de pouce finissait à pleine vitesse, avec l'erre.
  const part = e && e.dose ? clamp((hyp(e.x || 0, e.y || 0) - 0.1) / (PATIN.plein - 0.1), PATIN.mini, 1) : 1;
  const vMax = part * s.p.vMax * forme * (s.elan > 0 ? ECHEC.vMax : 1) * (recul ? PATIN.recul : 1) * (s.garde ? GARDE.vMax : 1);
  const accel = s.p.accel * forme * (s.elan > 0 ? ECHEC.accel : 1) * (recul ? PATIN.recul : 1);
  const agilite = s.p.agilite || 1;
  const v = hyp(s.vx, s.vy);
  const m = e && enJeu ? Math.min(1, hyp(e.x || 0, e.y || 0)) : 0;
  let pousse = 0, omega = 0, q = 0;
  s.freine = false;
  if (m > 0.1) {
    const phi = Math.atan2(e.y, e.x);
    const kr = recul || !e.dose ? 0 : relancer(s, phi, v);   // à la main seulement (`dose`) : l'IA garde le patin de NHL 94
    // À RECULONS : on regarde à l'opposé de là où l'on va (le défenseur face au porteur), et l'on pousse dans le bâton.
    const d = plier((recul ? phi + Math.PI : phi) - s.cap);
    if (!recul && Math.abs(d) > PATIN.envers && v > PATIN.lent) {
      const f = Math.max(0, v - PATIN.frein * m * PAS) / v;
      s.vx *= f; s.vy *= f;
      s.cap += clamp(d, -1, 1) * PAS;
      s.freine = true;   // l'arrêt hockey : le sprite met les lames en travers, la glace gicle
    } else {
      // Lent, le bâton à l'envers : il pivote, et les lames mordent aussi (sans quoi, avec l'erre, il dérivait en se retournant).
      if (!recul && Math.abs(d) > PATIN.envers && v > 0) { const f = Math.max(0, v - PATIN.frein * m * PAS) / v; s.vx *= f; s.vy *= f; }
      const omegaMax = Math.min(PATIN.pivot * agilite, PATIN.adherence * agilite / Math.max(v, 0.5)) * (1 + RELANCE.vire * kr);
      omega = clamp(d * 6, -omegaMax, omegaMax);
      s.cap += omega * PAS;
      q = m * Math.max(0, Math.cos(d));
      pousse = accel * q * (s.charge > 0 ? 0.5 : 1) * (s.feinte > 0 ? FEINTE.pousse : 1) * (1 + RELANCE.accel * kr);
      // LES CROISÉS : en tournant à vitesse moyenne, on pousse plus fort que tout droit.
      if (Math.abs(omega) > 0.4 && v > 2 && v < 0.9 * vMax) pousse *= PATIN.croise;
      // LA FOULÉE : le coup de patin, une jambe puis l'autre ; la phase n'avance que si l'on pousse.
      if (pousse > 0) s.foulee = (s.foulee + (FOULEE.cadence + FOULEE.parVitesse * v) * PAS) % 1;
      pousse *= 1 + FOULEE.coup * Math.cos(4 * Math.PI * (s.foulee + 0.125));   // au milieu de la poussée de chaque jambe (la droite pousse de ½ à 1, la gauche de 0 à ½)
      const sens = recul ? phi : s.cap;
      s.vx += Math.cos(sens) * pousse * PAS; s.vy += Math.sin(sens) * pousse * PAS;
    }
  }
  s.pousse = pousse > 0 ? m : 0; s.virage = omega;   // ce que le sprite lit : pousse-t-il, et tourne-t-il
  const v2 = hyp(s.vx, s.vy);
  if (v2 > 0) {
    // LE PRIX DU VIRAGE : couper sec coûte de la vitesse (les carres mordent, l'énergie part dans la glace).
    // La glisse s'estompe avec la poussée (m) au lieu de tomber d'un coup : la transition est douce.
    // L'ERRE (JP, 18 déc. 2026 : *adapter physique style nhl 94*) : la poussée tenue (`q`, la part du bâton qui pousse
    // vraiment) paie le terme quadratique qui borne la pointe ; le reste glisse, ne perdant que `glisse` de sa vitesse par
    // seconde, plus `erre` m/s² pour finir par s'arrêter. Avant, le quadratique freinait aussi bâton lâché.
    // Le jeu arrêté (le bâton n'y compte pas), il freine à mi-frein : l'erre le menait jusque dans le gardien.
    const dec = (enJeu ? 0 : PATIN.frein / 2) + (1 - q) * (PATIN.glisse * v2 + PATIN.erre) + q * PATIN.accel * (recul ? PATIN.recul : 1) * (part < 1 ? Math.min(PATIN.retient, (v2 / vMax) ** 2) : (v2 / vMax) ** 2) + Math.abs(omega) * PATIN.virage * v2;
    const f = Math.max(0, v2 - dec * PAS) / v2;
    s.vx *= f; s.vy *= f;
  }
  const c = Math.cos(s.cap), n = Math.sin(s.cap);
  const avant = s.vx * c + s.vy * n;
  const travers = (-s.vx * n + s.vy * c) * Math.exp(-PATIN.grip * PAS);
  s.vx = avant * c - travers * n; s.vy = avant * n + travers * c;
  s.cap = plier(s.cap);
  s.x += s.vx * PAS; s.y += s.vy * PAS;
  // Les jambes : une présence coûte, d'autant plus qu'on pousse. Le temps de glace se compte.
  if (enJeu) { s.jambes = Math.max(0, s.jambes - JAMBES.usure * (s.p.usure ?? 1) * (tard ? 1 - MENEUR * (s.p.traits?.MENEUR || 0) : 1) * (0.4 + 0.6 * m) * PAS); s.stats.tg += PAS; }
  // LE SOUFFLE : il remonte `delai` s après une charge ou une feinte, jusqu'au plafond que lui laissent les jambes.
  const plafond = Math.max(SOUFFLE.plancher, s.jambes);
  if (s.souffleRepos > 0) s.souffleRepos -= PAS;
  else s.souffle += 100 / SOUFFLE.retour * PAS;
  s.souffle = Math.min(s.souffle, plafond);
  if (s.aBout && s.souffle >= SOUFFLE.reprise) s.aBout = false;
}

/*
 * LA LAME (le lot 3) : où elle tient la rondelle, à chaque pas. Du côté de sa main ; le porteur lent qui a un adversaire
 * collé la passe de l'autre côté de son corps (PROTÉGER) ; la feinte la déporte d'un mètre un instant (`FEINTE`). Elle y
 * va à `BATON.lameVite` m/s, pas d'un coup : la rondelle la suit au ressort.
 */
/* La part du maniement (`MANIEMENT`) : de 0 à 1 (`part`) et son côté (`cote`, + à la gauche du porteur), ou 0. */
function maniee(etat, s, e, c, n) {
  if (!e || !etat.humains.includes(s.equipe)) return 0;
  const q = e.mains || e, tr = -(q.x || 0) * n + (q.y || 0) * c;   // la direction demandée, en travers du patin ; `mains` : le bâton de contrôle au pouce droit, quand il y est
  const part = clamp((Math.abs(tr) - MANIEMENT.mort) / (MANIEMENT.plein - MANIEMENT.mort), 0, 1);
  return part > 0 ? { part, cote: Math.sign(tr) } : 0;
}
/* Où la lame s'étire, dans le repère du corps ({ av, lat }), ou null : la rondelle qu'il vient de prendre, celle qui passe, le harpon, la garde. */
function ouTendre(etat, s, e, porte) {
  const R = etat.rondelle, c = Math.cos(s.cap), n = Math.sin(s.cap), dx = R.x - s.x, dy = R.y - s.y, u = dx * c + dy * n, v = -dx * n + dy * c, d = hyp(u, v);
  const a = (x, y, bras = TEND.bras) => { const m = hyp(x, y) || 1, k = Math.min(1, bras / m); return { av: x * k, lat: y * k }; };
  if (porte) return s.tend ? a(u, v) : null;
  if (s.auSol > 0) return null;
  if (s.harpon > 0) {   // la rondelle aux siens, ou une passe qui lui vient : il la reçoit à portée de bras, pas du bout du harpon
    const p = R.porteur && parId(etat, R.porteur), loin = R.passeVers === s.id || (p && p.equipe === s.equipe) ? TEND.bras : porteeDuHarpon(s);
    return d < loin + 0.3 && u > 0.3 ? a(u, v, loin) : { av: loin, lat: 0 };
  }
  if (!R.porteur && R.z < 0.35 && u > 0 && d < TEND.voit && !(s.lachee > 0) && (!R.passeVers || R.passeVers === s.id)) return a(u, v);
  if (!s.garde) return null;
  const q = e && e.garde, ang = q && hyp(q.x || 0, q.y || 0) > 0.3 ? plier(Math.atan2(q.y, q.x) - s.cap) : Math.atan2(v, u), g = clamp(ang, -GARDE.cone, GARDE.cone);
  return { av: Math.cos(g) * GARDE.loin, lat: Math.sin(g) * GARDE.loin };
}
function manier(etat, s, e, ev) {
  if (s.feinte > 0) s.feinte -= PAS;
  if (s.feinteRepos > 0) s.feinteRepos -= PAS;
  const porte = etat.rondelle.porteur === s.id;
  const main = s.p.main || -1;
  let av = BATON.lame[0], lat = main * BATON.cote, vite = BATON.lameVite, k;
  s.protege = false;
  let mains = 0;   // la vitesse de côté (en y) que les mains donnent à la rondelle : la lame, le pas de la feinte (`GARDIEN.poussee`)
  if (porte && s.auSol <= 0) {
    const c = Math.cos(s.cap), n = Math.sin(s.cap);
    // LA FEINTE : Y avec la rondelle (le bâton dit de quel côté ; au neutre, vers le revers).
    if (e && e.feinte && !s.tenaitFeinte && s.feinteRepos <= 0 && s.charge <= 0 && !s.aBout) {
      const travers = -(e.x || 0) * n + (e.y || 0) * c;
      s.feinte = FEINTE.duree; s.feinteRepos = FEINTE.repos;
      s.feinteT = etat.t; souffler(s, SOUFFLE.feinte);
      s.feinteCote = Math.abs(travers) > 0.3 ? Math.sign(travers) : -main;
      ev.push({ type: 'feinte', qui: s.id, cote: s.feinteCote });
      // Qui s'est déjà commis (son harpon ou sa charge en cours) a mordu ; qui attend n'est pas pris.
      for (const q of etat.patineurs) if (q.surGlace && q.equipe !== s.equipe && q.auSol <= 0 && hyp(q.x - s.x, q.y - s.y) < FEINTE.pres && (q.harpon > 0 || q.elan > 0)) {
        q.fige = FEINTE.fige;
        if (q.elan > 0) { q.mordu = s.id; ev.push({ type: 'mordu', qui: q.id, sur: s.id, geste: 'echec' }); }
      }
      // Le gardien n'a plus d'image figée (`figeGardien`, parti le 18 déc. 2026) : il suit la rondelle, et le pas de côté
      // l'emporte par la même physique que le jeu du bâton (`GARDIEN.accel`, `reaction`).
    }
    if (s.feinte > 0) { const pas = s.feinteCote * FEINTE.pas / FEINTE.duree * PAS; s.x += -n * pas; s.y += c * pas; mains += c * pas / PAS; }
    if (s.feinte > 0) lat = clamp(main * BATON.cote + s.feinteCote * FEINTE.ecart, -FEINTE.ecart, FEINTE.ecart);
    else if ((k = maniee(etat, s, e, c, n))) {
      // LE MANIEMENT (`MANIEMENT`) : la lame part du côté demandé avant le corps ; sous un bâton adverse, la bouger coûte.
      lat = main * BATON.cote * (1 - k.part) + k.cote * MANIEMENT.portee * k.part;
      const m = s.p.maniement ?? 0.5;
      vite = MANIEMENT.vite[0] + (MANIEMENT.vite[1] - MANIEMENT.vite[0]) * m;
      if (Math.abs(lat - s.lat) > 0.05) {
        const lm = lame(s), R = etat.rondelle;
        const pres = etat.patineurs.some(q => q.surGlace && q.equipe !== s.equipe && q.auSol <= 0 && hyp(q.x - lm.x, q.y - lm.y) < MANIEMENT.pres);
        if (pres && etat.de() < MANIEMENT.perte * (1 - m) * (1 - m) * PAS) {
          R.porteur = null; s.lachee = BATON.lachee;
          ev.push({ type: 'perdue', qui: s.id, maniement: true });
        }
      }
    } else if (hyp(s.vx, s.vy) < PROTEGE.vitesse && s.charge <= 0) {
      // PROTÉGER : l'adversaire debout le plus près, à portée : la lame de l'autre côté du corps.
      let o = null, d = PROTEGE.pres;
      for (const q of etat.patineurs) if (q.surGlace && q.equipe !== s.equipe && q.auSol <= 0) { const dq = hyp(q.x - s.x, q.y - s.y); if (dq < d) { d = dq; o = q; } }
      if (o) {
        const travers = -(o.x - s.x) * n + (o.y - s.y) * c;
        s.protege = true;
        av = PROTEGE.avant;
        lat = Math.abs(travers) > 0.2 ? -Math.sign(travers) * PROTEGE.cote : Math.sign(s.lat || main) * PROTEGE.cote;
      }
    }

  } else s.feinte = 0;
  const loin = s.feinte > 0 ? null : ouTendre(etat, s, e, porte), av0 = av, lat1 = lat;
  if (loin) { av = loin.av; lat = loin.lat; vite = s.harpon > 0 || s.garde ? TEND.sorti : TEND.vite; }
  else if (s.tendu) vite = TEND.retour;   // étirée, elle revient sans claquer
  const pas = vite * PAS, lat0 = s.lat;
  s.lat += clamp(lat - s.lat, -pas, pas);
  s.mains = porte && !s.tend ? mains + (s.lat - lat0) / PAS * Math.cos(s.cap) : 0;
  s.av += clamp(av - s.av, -pas, pas);
  s.tendu = (loin || vite === TEND.retour) && hyp(s.av - av0, s.lat - lat1) > 0.02 ? { av: s.av - av0, lat: s.lat - lat1 } : null;   // de combien la lame est étirée : le dessin allonge le bras d'autant
}
/* Le corps du porteur `p` entre `h` (le harponneur, le chasseur de l'IA) et la rondelle : la ligne de l'un à l'autre passe par lui (`PROTEGE`). */
export function corpsEntre(h, p, R) {
  const { t, ecart } = surLaLigne(p.x, p.y, h.x, h.y, R.x, R.y);
  return t > 0 && t < 1 && ecart < p.rayon + PROTEGE.marge;
}
/* LE REVERS : la rondelle part-elle de l'autre côté du corps (la lame passée de l'autre côté, ou lancée trop loin vers lui) ? S'étirer (`TEND`) n'est pas se tourner. */
export function auRevers(s, ang) {
  const main = s.p.main || -1;
  return (s.lat - (s.tendu ? s.tendu.lat : 0)) * main < -REVERS.cote || plier(ang - s.cap) * main < -REVERS.angle;
}

/* Le plot : il retourne à son poste, à petite vitesse, et fait face au centre. */
function entreeDuPlot(s) {
  if (!s.poste0) return null;
  const dx = s.poste0.x - s.x, dy = s.poste0.y - s.y, d = hyp(dx, dy);
  if (d < 0.3) return { x: 0, y: 0 };
  return { x: dx / d * 0.35, y: dy / d * 0.35 };
}

/*
 * LA MISE EN ÉCHEC : deux cercles qui se chevauchent se repoussent, l'élan s'échange (restitution 0,2), et le
 * moins lancé des deux tombe si l'écart d'élan dépasse le seuil, pesé par son équilibre. Celui qui tombe lâche la
 * rondelle. En match, frapper qui n'a pas la rondelle (ni ne l'a eue depuis une seconde), c'est l'obstruction ;
 * frapper par-derrière, c'est la charge : deux minutes (`punir`).
 */
/* `q` montre le dos à `s` : `s` est derrière lui, à moins de `ECHEC.derriere` (en cosinus) de l'axe de son dos. */
function dosTourne(s, q) {
  const d = hyp(q.x - s.x, q.y - s.y) || 1e-9;
  return ((q.x - s.x) * Math.cos(q.cap) + (q.y - s.y) * Math.sin(q.cap)) / d > ECHEC.derriere;
}
/*
 * LE CONTACT RENVERSE-T-IL ? LA MISE EN ÉCHEC VOULUE SE CHRONOMÈTRE (NHL 94, mesuré le 18 déc. 2026 ; JP : *T'as la rom, reproduis
 * au mieux les mécaniques, mais avec une twist 60 fps 2026*) : elle renverse si le contact tombe dans les `ECHEC.vif` premières
 * secondes de l'élan et qu'on arrive vite - un rapprochement (`vrel` négatif) d'au moins `ECHEC.arrivee` de la pointe, plus pour
 * un plus lourd que soi (la racine du rapport des masses) et un plus robuste (son équilibre), moins contre la bande et au
 * double-échec ; plus tard dans l'élan, c'est une poussée. UNE COLLISION DE COURSE (sans le bouton d'élan) ne renverse jamais
 * (V39, tranche 4 ; JP, 20 déc. 2026 : *la collision de course ne renverse plus* ; avant, au-delà de 2,7 fois le seuil).
 */
/*
 * LA MISE EN ÉCHEC DONNE LA RONDELLE (JP, 24 déc. 2026, après un match à une main : *Je frappe plus, mais je récupère vraiment moins
 * la puck* ; *Mise en échec récupéré pas super la puck*). Mesuré, une main simulée : 19 charges sur le porteur par match, 15 le
 * laissaient avec la rondelle (seule celle qui renverse la lui ôtait). Bousculé à `vite` m/s et plus, il la perd `chance` fois, plus
 * ou moins selon la Mise en échec de l'un et la Robustesse de l'autre ; elle roule vers la lame de qui frappe (`vers` s, `vMax` m/s).
 * Pour les deux clubs. Trop fort (JP, 25 déc. 2026 : *Mises en échec trop puissantes*) : la même main, 32 matchs, renversait 20 fois sur
 * cent et ôtait la rondelle 48 fois ; 14 et 38 avec `chance` 0,5 (0,65 avant), `vite` 4,4 (1 : une poussée de près suffisait),
 * `ECHEC.vif` 0,12 (0,15) et `ECHEC.repos` 2 (1,2) (scripts/mesure_echecs.mjs). La feinte qui fait mordre la garde.
 */
export const DELOGE = { chance: 0.5, vite: 4.4, lachee: 0.5, vers: 0.25, vMax: 5, tot: 0.2 };
/* À TEMPS (JP, 25 déc. 2026 : *mise en échec plus difficiles à faire*) : le joueur que tu tiens doit toucher dans les `tot` premières s de son
 * élan ; plus tard, il le frôle : la rondelle reste, et le coup ne compte pas au sommaire. L'IA, toujours. */
const aTemps = (etat, s) => !tienne(etat, s) || ECHEC.duree - s.elan <= DELOGE.tot;
function chanceDeDeloger(etat, frappeur, frappe, vrel) {
  return -vrel < DELOGE.vite || !aTemps(etat, frappeur) ? 0 : clamp(DELOGE.chance * (frappeur.p.echec ?? 1) / frappe.p.equilibre, 0.1, 0.9);
}
function deloger(etat, frappeur, frappe, fort) {
  const R = etat.rondelle, lm = lame(frappeur);
  R.porteur = null; frappe.lachee = fort ? BATON.lachee : DELOGE.lachee;
  R.dernier = { equipe: frappe.equipe, id: frappe.id, t: etat.t, x: R.x, lance: false }; dernierDuClub(R, frappe);
  // où sera la lame de qui frappe dans `vers` s : elle y roule, à `vMax` au plus
  const vx = (lm.x + frappeur.vx * DELOGE.vers - R.x) / DELOGE.vers, vy = (lm.y + frappeur.vy * DELOGE.vers - R.y) / DELOGE.vers, k = Math.min(1, DELOGE.vMax / (hyp(vx, vy) || 1e-9));
  R.vx = vx * k; R.vy = vy * k;
}
function renverse(frappeur, frappe, vrel, poids, vf, contreLaBande, deuxMains) {
  if (!(frappeur.elan > 0)) return false;
  const seuilV = ECHEC.arrivee * PATIN.vMax * Math.sqrt(frappe.masse / frappeur.masse) * frappe.p.equilibre / (frappeur.p.echec ?? 1) / (contreLaBande ? CHUTE.bande : 1) / (deuxMains ? DOUBLE.force : 1);
  return ECHEC.duree - frappeur.elan <= ECHEC.vif && Math.max(0, -vrel) >= seuilV;
}
const SEPARE = 0.05;   // m par pas
function collisions(etat, ev) {
  const P = etat.patineurs.filter(s => s.surGlace);
  for (const s of P) for (const g of etat.gardiens) {
    if (g.retire) continue;
    const vx = s.vx, vy = s.vy, vn = contreCercle(s, s.rayon, g.x, g.y, 0.45, 0.1);   // sa course d'avant le rebond : l'axe de sa charge
    if (vn >= OBSTRUCTION.touche) contreLeGardien(etat, s, g, vn, ev, vx, vy);
  }
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1e-9;
    const min = a.rayon + b.rayon;
    if (d >= min) continue;
    const nx = dx / d, ny = dy / d;
    const tot = a.masse + b.masse;
    const part = Math.min(min - d, SEPARE);   // deux corps pris l'un dans l'autre (il se relève sous un autre) s'écartent en patinant, pas d'un saut
    a.x -= nx * part * b.masse / tot; a.y -= ny * part * b.masse / tot;
    b.x += nx * part * a.masse / tot; b.y += ny * part * a.masse / tot;
    const qa = a.masse * Math.max(0, a.vx * nx + a.vy * ny);
    const qb = b.masse * Math.max(0, -(b.vx * nx + b.vy * ny));
    const vrel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    // La vitesse et la direction de chacun AVANT l'échange : c'est ce qui dit la force du coup et d'où il vient.
    const avantA = { vx: a.vx, vy: a.vy }, avantB = { vx: b.vx, vy: b.vy };
    if (vrel < 0) {
      const jn = -(1 + 0.2) * vrel / (1 / a.masse + 1 / b.masse);
      a.vx -= jn * nx / a.masse; a.vy -= jn * ny / a.masse;
      b.vx += jn * nx / b.masse; b.vy += jn * ny / b.masse;
    }
    const ecart = qa - qb;
    // Celui qui s'élance (le bouton d'élan, l'autre non) est le frappeur, quel que soit l'écart des élans (19 déc. 2026).
    const lance = (a.elan > 0) !== (b.elan > 0) ? (a.elan > 0 ? a : b) : null;
    if (!lance && Math.abs(ecart) <= CHUTE.seuil * 0.8) continue;
    const frappeur = lance || (ecart > 0 ? a : b), frappe = frappeur === a ? b : a;
    if (frappeur.equipe === frappe.equipe && etat.mode === 'match') continue;   // deux coéquipiers qui se rentrent dedans : rien
    // Un même contact ne compte qu'une fois : une demi-seconde entre deux chocs des mêmes deux corps.
    // `choc` garde chaque adversaire touché : un seul nom gardé, un frappeur pris entre deux corps les comptait en alternance à
    // chaque pas (une charge, 62 mises en échec au sommaire ; JP en a vu 45 contre 1, 24 déc. 2026).
    if (etat.t - (frappeur.choc?.[frappe.id] ?? -Infinity) < 0.5) continue;
    (frappeur.choc ||= {})[frappe.id] = etat.t;
    const elanAvant = frappeur === a ? avantA : avantB;
    const vf = hyp(elanAvant.vx, elanAvant.vy) || 1e-9;
    // Contre la bande, le coup pèse plus : le corps n'a nulle part où aller.
    const contreLaBande = Math.abs(frappe.x) > L / 2 - 1.6 || Math.abs(frappe.y) > W / 2 - 1.6;
    // Le bâton levé à deux mains (`DOUBLE`) : le manche frappe, le coup pèse plus.
    const deuxMains = frappeur.elan > 0 && etat.t - (frappeur.harponT ?? -Infinity) < DOUBLE.fenetre;
    const poids = Math.abs(ecart) * (contreLaBande ? CHUTE.bande : 1) * (deuxMains ? DOUBLE.force : 1);
    // Lancé pendant la feinte du porteur, l'élan a mordu : il le frôle sans le renverser.
    const mordu = frappeur.elan > 0 && frappeur.mordu === frappe.id;
    const voulue = frappeur.elan > 0, fort = !mordu && renverse(frappeur, frappe, vrel, poids, vf, contreLaBande, deuxMains);
    ev.push({ type: 'echec', fort, voulue, qui: frappeur.id, sur: frappe.id, poids: Math.round(poids), deuxMains });
    if (voulue) frappeur.elanSur = frappe.id;   // sa charge a trouvé quelqu'un : elle ne visait pas le gardien (`chargeVise`)
    etat.compte.echecs++;
    // LE COMPTE (22 déc. 2026, JP au sommaire : « Je suis sûr que ya eu plus de checks que ça ») : la mise en échec voulue (le
    // bouton d'élan) qui touche un adversaire et n'a pas mordu sur sa feinte compte, renversée ou non ; avant, seulement celle qui
    // le renversait. Le verrou du contact (`choc`, 0,5 s, plus long que l'élan) la compte une fois. `renverses` garde celles qui
    // le jettent par terre : les étoiles s'y tiennent (`ETOILES.echec`). Une collision de course ne compte toujours pas.
    if (etat.match && voulue && !mordu && frappeur.equipe !== frappe.equipe && (fort || aTemps(etat, frappeur))) {
      etat.match.echecs[frappeur.equipe]++; frappeur.stats.echecs++;
      if (fort) { (etat.match.renverses ||= { A: 0, B: 0 })[frappeur.equipe]++; frappeur.stats.renverses = (frappeur.stats.renverses || 0) + 1; }
    }
    if (fort) {
      if (frappe.auSol <= 0) frappe.auSol = PATIN.sol * (contreLaBande ? 1.3 : 1);
    }
    // LA MISE EN ÉCHEC PAIE (`DELOGE`) : renversé, le porteur perd la rondelle ; bousculé seulement, souvent aussi. Elle roule vers la lame de qui frappe.
    if (voulue && !mordu && etat.rondelle.porteur === frappe.id && (fort || etat.de() < chanceDeDeloger(etat, frappeur, frappe, vrel))) deloger(etat, frappeur, frappe, fort);
    // UNE PUNITION NE TOMBE QUE SUR UNE CHARGE VOULUE (JP : *ya trop de pénalités, c'est non stop*) : le bouton d'élan
    // pressé, le coup qui renverse ; jamais sur une collision de course. Sur qui n'a pas la rondelle et n'est pas dans
    // la bataille pour elle, l'obstruction ; par-derrière, la charge (contre la bande, la charge contre la bande).
    if (fort && etat.match && !etat.match.ronde && frappeur.elan > 0) {
      // Par-derrière : le frappeur arrive dans le dos du frappé (sa position, projetée sur le cap du frappé), et le frappé
      // le lui montrait déjà quand il s'est élancé (le lot 5, la règle 43 de la LNH : celui qui se retourne au dernier
      // instant, la rondelle partie, se met lui-même en danger ; c'était 0,8 punition par match sur 1,9, chaque fois un
      // joueur qui venait de passer et se détournait, chargé de face).
      const parDerriere = dosTourne(frappeur, frappe) && (frappeur.elanDos || []).includes(frappe.id);
      const loinDeLaRondelle = hyp(frappe.x - etat.rondelle.x, frappe.y - etat.rondelle.y) > 3;
      const sansRondelle = etat.rondelle.porteur !== frappe.id && etat.t - frappe.touche > ECHEC.recent && loinDeLaRondelle;
      if (parDerriere) punir(etat, frappeur, contreLaBande ? 'charge contre la bande' : 'charge par-derrière', ev, frappe);
      else if (deuxMains && etat.de() < DOUBLE.siffle) punir(etat, frappeur, 'double-échec', ev, frappe);
      else if (sansRondelle) punir(etat, frappeur, 'obstruction', ev, frappe);
    }
    // UN GROS COUP (le lot 4) : le frappé, s'il est rude, peut laisser tomber les gants.
    if (fort && poids > CHUTE.seuil * BAGARRE.gros) gants(etat, frappe, frappeur, ev);
  }
}

/*
 * QUI SA CHARGE VISE, AU CONTACT : dans l'axe de son élan (sa course juste avant le contact, `vx`, `vy` ; son cap s'il est arrêté), dans le cône et la portée
 * de la visée de l'échec (`VISEE_ECHEC`), le plus près de l'axe (l'angle, plus un vingtième de la distance) parmi les
 * patineurs adverses debout et le gardien `g`. Vrai si c'est le gardien. Sans la faveur au porteur de la visée : au contact,
 * le gardien droit devant reste la cible même si le porteur est à côté. Une charge qui a déjà frappé un patineur (`elanSur`)
 * le visait lui : l'erre qui la porte ensuite dans le gardien ne le vise pas.
 */
export function chargeVise(etat, s, g, vx = s.vx, vy = s.vy) {
  if (s.elanSur != null) return false;
  const phi = hyp(vx, vy) > 0.5 ? Math.atan2(vy, vx) : s.cap;
  const note = q => {
    const d = hyp(q.x - s.x, q.y - s.y), a = plier(Math.atan2(q.y - s.y, q.x - s.x) - phi);
    return d > VISEE_ECHEC.portee || Math.abs(a) > VISEE_ECHEC.cone ? Infinity : Math.abs(a) + d * 0.05;
  };
  const ng = note(g);
  return ng < Infinity && etat.patineurs.every(q => !q.surGlace || q.equipe === s.equipe || q.auSol > 0 || note(q) >= ng);
}
/* L'OBSTRUCTION SUR LE GARDIEN (`OBSTRUCTION`) : le patineur `s` vient d'entrer dans le gardien `g` à `vn` m/s. */
function contreLeGardien(etat, s, g, vn, ev, vx = s.vx, vy = s.vy) {
  const xb = g.sens * LIGNE_BUT, dansLEnclave = q => q.x * g.sens <= LIGNE_BUT && hyp(q.x - xb, q.y) < FILET.enclave + (q.rayon || 0);
  // le gardien reçoit l'élan que le patineur perd (son rebond à 0,1), dans la direction du choc
  const dx = g.x - s.x, dy = g.y - s.y, d = hyp(dx, dy) || 1e-9, dv = 1.1 * vn * s.masse / OBSTRUCTION.masse;
  g.vx += dx / d * dv; g.vy += dy / d * dv;
  if (s.equipe === g.equipe || !etat.match || !(dansLEnclave(s) || dansLEnclave(g))) return;
  if (s.auSol > 0) return;   // il glisse au sol : il n'y est pour rien
  if (etat.patineurs.some(q => q.equipe !== s.equipe && etat.t - (q.choc?.[s.id] ?? -Infinity) < OBSTRUCTION.pousse)) return;   // un adversaire l'a poussé dedans
  g.obstrue = { t: etat.t, qui: s.id, equipe: s.equipe };
  ev.push({ type: 'obstrue', qui: s.id, equipe: s.equipe, gardien: g.equipe, v: Math.round(vn * 10) / 10 });
  // LA PUNITION, SEULEMENT POUR LE CONTACT VOULU (JP, 19 déc. 2026 : *Éviter pénalités sur gardien après tir, que ça pense qu'on
  // veut le frapper* ; mesuré : un tireur au doigt, 4,9 punitions par match dont 4,0 moins d'1 s après son propre tir ; l'IA,
  // qui le contourne, jamais). Comme la LNH : une mise en échec lancée sur lui ; ou foncer dans lui sans la rondelle et sans
  // rondelle libre à jouer près de lui, hors des `grace` s qui suivent son propre tir (l'erre de son lancer). Le porteur qui
  // file au filet, celui qui court au retour, le tireur sur son erre le heurtent sans le vouloir : le but refusé suffit.
  // La mise en échec (21 déc. 2026) : seulement celle qui le vise, lente ou non (la règle de JP du 19 déc.), sans la grâce
  // d'après-tir (elle rouvrirait la charge voulue) ; celle qui visait un autre et dont l'erre le touche, le but refusé suffit.
  const R = etat.rondelle, libre = !R.porteur && hyp(R.x - g.x, R.y - g.y) < OBSTRUCTION.rebond;
  const charge = s.elan > 0 && chargeVise(etat, s, g, vx, vy), erre = etat.t - (s.tirT ?? -Infinity) < OBSTRUCTION.grace;
  const fonce = vn > OBSTRUCTION.fort && R.porteur !== s.id && hyp(R.x - g.x, R.y - g.y) > OBSTRUCTION.loin && !libre && !erre;
  if (!etat.match.ronde && (charge || fonce)) punir(etat, s, 'obstruction sur le gardien', ev);
}

/* ---------- le harpon ---------- */
/*
 * LE HARPONNAGE : un coup de bâton devant soi (`HARPON.duree`), qui dégage la rondelle d'un porteur adverse ou libre
 * dans sa zone (un couloir de `portee` sur `largeur`), selon sa Défense contre le Jeu du porteur. Sur un corps sans
 * rondelle, un sur six fait trébucher : deux minutes.
 */
/* Le Jeu du porteur contre la Défense de celui qui lui prend la rondelle : la chance d'un harpon ouvert. */
/*
 * LA QUALITÉ DU HARPON SUIT LA DÉFENSE (JP, 23 déc. 2026 : *qualité du poke check selon la stat defensive*). Seule la chance la
 * lisait. `q` va de −1 à 1, 0 à 10 : le 10 garde le harpon d'avant. À 20, `portee` plus loin (la moitié en largeur), `repos` plus
 * court, `fautes` de moins, et la rondelle part où il veut (`degager`) ; à 4, 10 % moins loin, un repos plus long, plus de fautes,
 * et elle saute vers la course du porteur. Aucun tirage de plus : les deux dés du dégagement d'avant, plus serrés ou plus larges.
 */
export const HARPON_COTE = { portee: [0.17, 0.1], repos: [0.5, 0.25], fautes: [0.5, 0.5], hasard: [0.6, 0.7], reste: 0.9, loin: 8 };
const qualite = s => clamp(s.p.defense * 2 - 1, -1, 1);
const parQualite = (s, [bas, haut]) => { const q = qualite(s); return q * (q < 0 ? bas : haut); };
export const porteeDuHarpon = s => HARPON.portee * (1 + parQualite(s, HARPON_COTE.portee));
const largeurDuHarpon = s => HARPON.largeur * (1 + parQualite(s, HARPON_COTE.portee) / 2);
export const reposDuHarpon = s => HARPON.repos * (1 - parQualite(s, HARPON_COTE.repos));
/* Où va la rondelle harponnée à `p` : devant soi (le 10) ; vers le coéquipier ou l'espace le plus libre (le bon) ; vers la course du porteur (le faible). */
function degager(etat, s, p) {
  const R = etat.rondelle, q = p ? qualite(s) : 0, c = Math.cos(s.cap), n = Math.sin(s.cap), h = 3 * (1 - parQualite(s, HARPON_COTE.hasard));
  let vx = c * HARPON.pousse, vy = n * HARPON.pousse;
  if (q > 0) {
    let note0 = -Infinity, bx = c, by = n;
    for (let k = 0; k < 12; k++) {
      const a = s.cap + k * Math.PI / 6, ux = Math.cos(a), uy = Math.sin(a), x = R.x + ux * 3.5, y = R.y + uy * 3.5;
      if (Math.abs(x) > L / 2 - 1 || Math.abs(y) > W / 2 - 1) continue;
      let eux = HARPON_COTE.loin, nous = HARPON_COTE.loin;
      for (const o of etat.patineurs) if (o.surGlace && o.auSol <= 0) { const d = hyp(o.x + o.vx * 0.4 - x, o.y + o.vy * 0.4 - y); if (o.equipe === s.equipe) nous = Math.min(nous, d); else eux = Math.min(eux, d); }
      const note = eux - nous;
      if (note > note0) { note0 = note; bx = ux; by = uy; }
    }
    vx += (bx * HARPON.pousse - vx) * q; vy += (by * HARPON.pousse - vy) * q;
  } else if (q < 0) { vx += (p.vx * HARPON_COTE.reste - vx) * -q; vy += (p.vy * HARPON_COTE.reste - vy) * -q; }
  R.vx = vx + (etat.de() - 0.5) * h; R.vy = vy + (etat.de() - 0.5) * h;
}
const duelDeBaton = (s, p) => clamp(0.5 + (s.p.defense - p.p.maniement) * 0.6, 0.25, 0.85);   // (1,4 − passe) / 0,03 jusqu'au 23 déc. 2026 : une formule de la passe d'avant, qui faisait d'un passeur de 10 un 10 sur 20
/*
 * LES RONDELLES VOLÉES (22 déc. 2026, JP : « Oui » à la ligne du sommaire ; « Mais juste le bâton ») : le harpon qui enlève la
 * rondelle au porteur adverse (elle saute, le vol compte dès qu'il la perd, qu'importe qui la reprend) et le bâton soulevé qui la
 * lui prend, le même bouton. Ni la passe coupée, ni la rondelle perdue sur une mise en échec, ni le harpon du gardien. Un compte
 * pour l'écran : rien du jeu ni des étoiles ne le lit.
 */
// Le petit harpon (`PETIT_HARPON`) compte dans la même ligne, et à part (`volsPetit`) pour les mesures.
function compterLeVol(etat, s, petit = false) {
  if (!etat.match) return;
  (etat.match.vols ||= { A: 0, B: 0 })[s.equipe]++;
  s.stats.vols = (s.stats.vols || 0) + 1;
  if (petit) { (etat.match.volsPetit ||= { A: 0, B: 0 })[s.equipe]++; s.stats.volsPetit = (s.stats.volsPetit || 0) + 1; }
}
function harponner(etat, s, ev) {
  const R = etat.rondelle;
  // TON BÂTON VA VERS LA RONDELLE (JP, 1er janv. 2027 : *le jeu défensif doit être aussi le fun que offensif et responsive*), jusqu'à `HARPON.cone`
  // rad de ton cap : la moitié de tes coups à portée partaient de biais, le bâton se rendait à la rondelle à l'écran et rien n'arrivait.
  const tenu = etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id;
  const axe = s.cap + (tenu ? clamp(plier(Math.atan2(R.y - s.y, R.x - s.x) - s.cap), -HARPON.cone, HARPON.cone) : 0);
  const c = Math.cos(axe), n = Math.sin(axe);
  const portee = porteeDuHarpon(s), largeur = largeurDuHarpon(s);
  const dansLeCouloir = (x, y) => { const u = (x - s.x) * c + (y - s.y) * n, v = -(x - s.x) * n + (y - s.y) * c; return u > 0.3 && u < portee && Math.abs(v) < largeur; };
  const porteur = R.porteur ? parId(etat, R.porteur) : null;
  const notrePasse = !porteur && R.passeDe && parId(etat, R.passeDe) && parId(etat, R.passeDe).equipe === s.equipe;
  // … ni notre tir en route : le bâton tenu sur la glace devant le filet (la déviation) le harponnait, et le tir du poignet
  // de NHL 94, plus lent (18 déc. 2026), en mourait.
  const notreTir = !porteur && R.dernier && R.dernier.equipe === s.equipe && R.dernier.tir && hyp(R.vx, R.vy) > PASSE.vive;
  if (R.z >= 0.4 || (porteur && porteur.equipe === s.equipe) || notrePasse || notreTir) return;
  // LE BÂTON LA TOUCHE, PUIS ELLE PART (JP, 1er janv. 2027) : elle s'en allait à l'appui même, la lame encore à 1,8 m d'elle. Le dé se lance à
  // l'appui (`s.coup`), la rondelle part quand la lame y est, à `HARPON.touche` m près : moins d'un dixième de seconde. Raté, le bâton finit son geste.
  if (!s.coup && dansLeCouloir(R.x, R.y)) {
    // Le porteur qui feinte : le harpon va où la rondelle était, il a mordu. Le corps du porteur entre lui et la rondelle :
    // il protège, le harpon passe moins (`PROTEGE.harpon`).
    const mordu = !!porteur && porteur.feinte > 0;
    const protege = !!porteur && corpsEntre(s, porteur, R);
    const chance = !porteur ? 1 : mordu ? 0 : duelDeBaton(s, porteur) * (protege ? PROTEGE.harpon : 1);
    if (mordu) { s.fige = FEINTE.fige; ev.push({ type: 'mordu', qui: s.id, sur: porteur.id, geste: 'harpon' }); }
    if (etat.de() < chance) { s.coup = { a: R.porteur }; s.harpon = HARPON.duree; }
    else { s.coup = { rate: true }; if (porteur) fauteDeBaton(etat, s, porteur, protege, ev); }
  }
  const lm = lame(s);
  if (!s.coup || s.coup.rate || s.coup.a !== R.porteur || hyp(R.x - lm.x, R.y - lm.y) > HARPON.touche) return;
  degager(etat, s, porteur);
  if (porteur) { R.porteur = null; porteur.lachee = 0.4; compterLeVol(etat, s); }
  else { R.passeDe = null; R.passeVers = null; R.duels = null; }   // une passe harponnée en route n'en est plus une
  toucher(etat, s, false);
  s.lachee = 0.2; s.harpon = 0;
  ev.push({ type: 'harpon', qui: s.id });
}
/*
 * LE PETIT HARPON (JP, 22 déc. 2026, après avoir joué : *harponnage automatique en une main, sans trop abuser* ; sur carte :
 * « Un petit harpon seul »). Le joueur que tient un humain (`entrees` ; à deux humains, les deux) tente de lui-même un coup
 * de bâton sur le porteur adverse dont la rondelle passe dans son couloir de harpon (`HARPON.portee` sur `largeur`, devant
 * lui) : un essai aux `repos` s, `chance` fois le harpon du bouton (`duelDeBaton`, la Défense contre le Jeu ; la rondelle
 * protégée, `PROTEGE.harpon` fois moins). Jamais de faute ni de trébuchement ; il ne fige pas le joueur, ne le ralentit pas,
 * ne prend pas le repos du bouton. Le porteur qui feinte (`FEINTE`) le fait rater, sans figer. Ni pendant un élan, une chute,
 * un arrêt de jeu, ni quand une passe s'en vient vers lui, ni sur une rondelle libre (le ramassage le fait) ; un appui sur le
 * harpon ou l'échec passe devant. L'IA n'en a pas : ses harpons restent les siens. Le bouton reste le vrai coup.
 */
// `chance` 0,15 (22 déc. 2026, décidée par délégation de JP, sur le profil `jp` du joueur simulé, celui qui harponne comme lui) :
// un vol automatique pour 4,7 au bouton (1,23 contre 5,73 par match) ; à 0,1, un pour 11 (il ne se remarque pas) ; à 0,25, un
// pour 2,3 (il remplace le bouton). Mesuré d'abord sur le fonceur : à 0,5, il volait plus que le bouton (5,4 contre 1,9).
export const PETIT_HARPON = { repos: 2, chance: 0.15 };
function petitHarpon(etat, s, ev) {
  if (s.petitRepos > 0 || s.auSol > 0 || s.elan > 0 || s.harpon > 0 || s.fige > 0 || etat.arret) return;
  const R = etat.rondelle, p = R.porteur ? parId(etat, R.porteur) : null;
  if (!p || p.equipe === s.equipe || R.z >= 0.4) return;
  const c = Math.cos(s.cap), n = Math.sin(s.cap);
  const u = (R.x - s.x) * c + (R.y - s.y) * n, v = -(R.x - s.x) * n + (R.y - s.y) * c;
  if (u <= 0.3 || u >= HARPON.portee || Math.abs(v) >= HARPON.largeur) return;
  s.petitRepos = PETIT_HARPON.repos; s.petit = HARPON.duree;   // `petit` : la pose du harpon, pour le dessin seulement
  const mordu = p.feinte > 0;
  const ok = !mordu && etat.de() < duelDeBaton(s, p) * (corpsEntre(s, p, R) ? PROTEGE.harpon : 1) * PETIT_HARPON.chance;
  if (ok) {
    R.porteur = null; p.lachee = 0.4;
    degager(etat, s, p);
    toucher(etat, s, false);
    s.lachee = 0.2;
    compterLeVol(etat, s, true);
  }
  ev.push(mordu ? { type: 'harpon', qui: s.id, sur: p.id, main: 1, ok, mordu: true } : { type: 'harpon', qui: s.id, sur: p.id, main: 1, ok });
}
/*
 * LE HARPON RATÉ SUR LE PORTEUR, ses fautes (`HARPON.trebuche`, `FAUTES`) : par-derrière, il trébuche (sur une échappée,
 * un tir de punition) ; par-derrière sur un porteur lancé, l'accrochage ; en fonçant sur lui, le cinglage ; à travers
 * son corps, le bâton élevé.
 */
function fauteDeBaton(etat, s, p, protege, ev) {
  const d = hyp(p.x - s.x, p.y - s.y) || 1e-9;
  const pres = d < FAUTES.touche, derriere = pres && (p.x - s.x) * Math.cos(p.cap) + (p.y - s.y) * Math.sin(p.cap) > 0;   // du bout du bâton, il n'atteint pas ses patins
  const fonce = ((s.vx - p.vx) * (p.x - s.x) + (s.vy - p.vy) * (p.y - s.y)) / d;
  const enMatch = etat.match && !etat.match.ronde;
  const adresse = 1 - parQualite(s, HARPON_COTE.fautes);   // le bon en prend moins, le faible plus (`HARPON_COTE`)
  const epoque = adresse * ((etat.equipes[s.equipe] && etat.equipes[s.equipe].punitions) || 1);
  if (derriere && etat.de() < HARPON.trebuche * adresse) {
    // Le harpon rate, par-derrière, et accroche les patins du porteur : il tombe, deux minutes ; sur une échappée, un tir de punition.
    p.auSol = PATIN.sol * 0.8;
    if (enMatch) {
      if (enEchappee(etat, p)) accorderTirDePunition(etat, p, s, ev);
      else punir(etat, s, 'avoir fait trébucher', ev, p);
    }
  } else if (derriere && hyp(p.vx, p.vy) > FAUTES.rapide && etat.de() < FAUTES.accroche * epoque) {
    p.vx *= FAUTES.ralenti; p.vy *= FAUTES.ralenti;
    if (enMatch) punir(etat, s, 'accrochage', ev, p);
  } else if (pres && protege && etat.de() < FAUTES.eleve * epoque) {
    if (enMatch) punir(etat, s, 'bâton élevé', ev, p);
  } else if (!protege && fonce > FAUTES.fonce && etat.de() < FAUTES.cinglage * epoque) {
    if (enMatch) punir(etat, s, 'cinglage', ev, p);
  }
}
/*
 * LE DÉFENSEUR BATTU T'ACCROCHE (JP, 30 déc. 2026, sur carte : « Oui, environ une par match »). Tu portes la rondelle, lancé vers leur filet, et
 * tu viens de passer un adversaire qui était devant toi (`BATTU.depuis` s au plus) : à `portee` m dans ton dos, il t'accroche `chance` des
 * fois, plus souvent s'il est faible en Défense. Un dé par homme battu, jamais pour ton club ; il te retient à peine, et tu gardes la rondelle.
 */
export const BATTU = { devant: 3.5, depuis: 1, portee: 2.2, chance: 0.06, retient: 0.85 };
function accrocherLeBattu(etat, ev) {
  const p = etat.rondelle.porteur ? parId(etat, etat.rondelle.porteur) : null, M = etat.match;
  if (!p || !M || M.ronde || M.enAttente || M.tirDePunition || etat.arret || !tienne(etat, p)) return;
  const a = etat.equipes[p.equipe].attaque;
  for (const s of etat.patineurs) {
    if (!s.surGlace || s.equipe === p.equipe || s.auSol > 0) continue;
    const d = hyp(s.x - p.x, s.y - p.y), avance = (s.x - p.x) * a;
    if (avance > 0.3) { if (d < BATTU.devant) s.devantT = etat.t; continue; }
    if (!(etat.t - s.devantT < BATTU.depuis) || avance > -0.4 || d > BATTU.portee || p.vx * a < FAUTES.rapide) continue;
    s.devantT = -1;
    if (etat.humains.includes(s.equipe) || etat.de() >= BATTU.chance * (1 - parQualite(s, HARPON_COTE.fautes)) * (etat.equipes[s.equipe].punitions || 1)) continue;
    s.harpon = 0; s.petit = HARPON.duree;   // le bâton sort, pour le dessin
    p.vx *= BATTU.retient; p.vy *= BATTU.retient;
    punir(etat, s, 'accrochage', ev, p);
    return;
  }
}
/* Le bâton de `s` porterait-il, maintenant ? La rondelle du porteur adverse dans son couloir, découverte, ou son bâton à soulever : à une main, le doigt levé prend alors la rondelle au lieu de frapper (js/sur-glace.js `gesteAuLever`). */
export function batonPorterait(etat, s) {
  const R = etat.rondelle, p = R.porteur ? parId(etat, R.porteur) : null;
  if (!p || p.equipe === s.equipe || s.auSol > 0 || s.harponRepos > 0) return false;
  if (leveraitLeBaton(etat, s)) return true;
  const c = Math.cos(s.cap), n = Math.sin(s.cap), u = (R.x - s.x) * c + (R.y - s.y) * n, v = -(R.x - s.x) * n + (R.y - s.y) * c;
  return u > 0.3 && u < porteeDuHarpon(s) && Math.abs(v) < largeurDuHarpon(s) && !corpsEntre(s, p, R);
}
/* SOULEVER LE BÂTON : le porteur adverse à qui `s` le lèverait (collé, de côté, la rondelle à portée de sa lame), sinon null. */
export function leveraitLeBaton(etat, s) {
  const R = etat.rondelle, p = R.porteur ? parId(etat, R.porteur) : null;
  if (!p || p.equipe === s.equipe || s.auSol > 0 || !s.surGlace) return null;
  const dx = s.x - p.x, dy = s.y - p.y;
  if (hyp(dx, dy) > LEVE.pres) return null;
  const ang = Math.abs(plier(Math.atan2(dy, dx) - p.cap));
  if (ang < LEVE.cote[0] || ang > LEVE.cote[1]) return null;
  const lm = lameAuRepos(s);
  return hyp(R.x - lm.x, R.y - lm.y) < LEVE.portee && !prendraitHorsJeu(etat, s) ? p : null;
}
function soulever(etat, s, p, ev) {
  const R = etat.rondelle;
  const mordu = p.feinte > 0;
  if (mordu) { s.fige = FEINTE.fige; ev.push({ type: 'mordu', qui: s.id, sur: p.id, geste: 'leve' }); }
  const ok = !mordu && etat.de() < duelDeBaton(s, p) * LEVE.force;
  ev.push({ type: 'leve', qui: s.id, sur: p.id, ok });
  if (!ok) return;
  R.porteur = s.id; s.priseT = etat.t; p.lachee = LEVE.lachee; recevoir(etat, s);
  compterLeVol(etat, s);
  s.leve = true;   // X encore tenu : le lâcher ne tirera pas
  toucher(etat, s, false);
  if (etat.humains.includes(s.equipe)) etat.controles[s.equipe] = s.id;
  ev.push({ type: 'prise', qui: s.id, passe: false });
}
/* Une échappée : le porteur dans la moitié adverse, aucun adversaire entre lui et le filet (le gardien à part). */
export function enEchappee(etat, porteur) {
  const a = etat.equipes[porteur.equipe].attaque;
  if (porteur.x * a < 0) return false;
  return !etat.patineurs.some(o => o.surGlace && o.equipe !== porteur.equipe && o.x * a > porteur.x * a - 1);
}

/* ---------- la rondelle ---------- */
/* La rondelle dans les patins de `s` (`BOTTE`) : là où Y sans elle la pousse du patin. */
export function dansLesPatins(etat, s) {
  const R = etat.rondelle;
  if (R.porteur || R.z > BOTTE.haut || !s.surGlace || s.auSol > 0 || s.lachee > 0) return false;
  const dx = R.x - s.x, dy = R.y - s.y;
  return hyp(dx, dy) < s.rayon + BOTTE.portee && dx * Math.cos(s.cap) + dy * Math.sin(s.cap) < BOTTE.avant && hyp(R.vx - s.vx, R.vy - s.vy) < BOTTE.max;
}
function botter(etat, s, e, ev) {
  const R = etat.rondelle, m = hyp(e.x || 0, e.y || 0), ramene = m < 0.3;
  let ux, uy, v;
  if (ramene) { const lm = lame(s), dx = lm.x - R.x, dy = lm.y - R.y, d = hyp(dx, dy) || 1e-9; ux = dx / d; uy = dy / d; v = BOTTE.ramene; }
  else { ux = e.x / m; uy = e.y / m; v = BOTTE.vitesse; s.lachee = BOTTE.repos; }
  R.vx = s.vx + ux * v; R.vy = s.vy + uy * v; R.z = 0; R.vz = 0;
  R.passeDe = null; R.passeVers = null;
  toucher(etat, s, false);
  R.patin = { id: s.id, equipe: s.equipe, t: etat.t };
  ev.push({ type: 'botte', qui: s.id, ramene });
}
/* Le dernier de chaque club à avoir touché la rondelle depuis la mise en jeu : le but dans son propre filet va à celui de l'autre club. */
function dernierDuClub(R, s) { (R.parEquipe || (R.parEquipe = {}))[s.equipe] = s.id; }
function toucher(etat, s, lance) {
  etat.rondelle.patin = null;
  etat.rondelle.dernier = { equipe: s.equipe, id: s.id, t: etat.t, x: etat.rondelle.x, lance };
  if (lance && etat.match && etat.regles.degagement && etat.rondelle.x * etat.equipes[s.equipe].attaque < 0)
    noterDegagement(etat, etat.rondelle.dernier);
  dernierDuClub(etat.rondelle, s);
  s.touche = etat.t;
  if (!etat.match) return;
  const M = etat.match;
  // LA PUNITION À RETARDEMENT tombe au moment où les fautifs touchent la rondelle (JP, 1er nov. : elle n'attendait que l'arrêt de jeu suivant).
  if (M.enAttente && M.enAttente.equipe === s.equipe && !etat.arret) { const p = M.enAttente; M.enAttente = null; appliquerPunition(etat, p); }
  const T = M.touches;
  T[autre(s.equipe)] = [];   // l'autre équipe perd son fil
  const mien = T[s.equipe];
  if (!mien.length || mien[mien.length - 1].id !== s.id) mien.push({ id: s.id, t: etat.t });
  if (mien.length > 4) mien.shift();
}

/*
 * LA PRISE QUI SERAIT HORS-JEU (2 nov. 2026 ; mesuré : 4,3 hors-jeu par match de 6 min, l'IA contre l'IA, la plupart
 * dans les mêlées à la bleue). La lame prend d'elle-même la rondelle qui passe à sa portée. Le bras levé pour son équipe,
 * un joueur dans la zone lève son bâton : il ne la prend que s'il la VISE, le bâton poussé vers elle (`VISE.appui` au
 * moins, à `VISE.cone` rad près). La rondelle hors de la zone, un coéquipier dedans, la lame ne la prend pas si la prendre
 * la ramènerait dans la zone, hors-jeu : la lame encore dedans, ou la rondelle trop vite pour s'arrêter avant la ligne.
 * Pour toi comme pour l'IA ; le corps, lui, la dévie toujours.
 */
const VISE = { appui: 0.5, cone: 1.0 };
function viseLaRondelle(s, e, R) {
  const m = e ? hyp(e.x || 0, e.y || 0) : 0;
  if (m < VISE.appui) return false;
  const dx = R.x - s.x, dy = R.y - s.y, d = hyp(dx, dy) || 1e-9;
  return (e.x * dx + e.y * dy) / (m * d) > Math.cos(VISE.cone);
}
/* Toucher la rondelle, pour `s`, serait-il un hors-jeu ? 'differe' : le bras levé ; 'ramene' : sa lame la ramènerait dans la zone. */
function prendraitHorsJeu(etat, s) {
  const M = etat.match;
  if (!M || !etat.regles.horsjeu || M.ronde) return null;
  const a = etat.equipes[s.equipe].attaque, R = etat.rondelle;
  if (M.horsJeuDiffere === s.equipe) return R.x * a > BLEUE ? 'differe' : null;
  if (R.x * a > BLEUE) return null;
  // Où la rondelle s'arrêtera sur sa lame : la lame, plus ce qu'elle glisse encore le temps que la lame l'amortisse.
  const lm = lameAuRepos(s), vx = R.vx - s.vx, vy = R.vy - s.vy, vr = hyp(vx, vy);
  const fin = lm.x + vx * vr / (2 * BATON.maniement);
  if (Math.max(lm.x * a, fin * a) <= BLEUE) return null;
  return etat.patineurs.some(p => p.surGlace && p !== s && p.equipe === s.equipe && p.x * a > BLEUE + 0.25) ? 'ramene' : null;
}

/* La lame amortit ce qu'elle reçoit : il n'en reste que `BATON.prise` de sa vitesse contre le patineur. */
function amortir(R, s) { R.vx = s.vx + (R.vx - s.vx) * BATON.prise; R.vy = s.vy + (R.vy - s.vy) * BATON.prise; }
/* `s` vient de prendre la rondelle : sur sa lame, il l'amortit ; au bout du bâton, elle y finit sa course (`TEND`). */
function recevoir(etat, s) {
  const R = etat.rondelle, lm = lame(s);
  s.tend = hyp(R.x - lm.x, R.y - lm.y) < TEND.pres ? 0 : etat.t;
  if (!s.tend) amortir(R, s);
}
function rondelle(etat, entrees, ev) {
  const R = etat.rondelle;
  const porteur = R.porteur ? parId(etat, R.porteur) : null;
  const avantX = R.x;
  if (porteur) {
    porteur.touche = etat.t;
    R.z = 0; R.vz = 0;
    const lm = lame(porteur);
    const dx = lm.x - R.x, dy = lm.y - R.y;
    // PRISE AU BOUT DU BÂTON (`TEND`) : elle garde son erre, guidée vers la lame qui s'étire, et ne s'amortit qu'une fois dessus
    if (porteur.tend && (hyp(dx, dy) < TEND.pres || etat.t - porteur.tend > TEND.duree)) { porteur.tend = 0; amortir(R, porteur); }
    let ax, ay, max = BATON.maniement;
    if (porteur.tend) {
      const d = hyp(dx, dy), wx = R.vx - porteur.vx, wy = R.vy - porteur.vy, vd = Math.max(TEND.mini, (wx * dx + wy * dy) / d);
      ax = (vd * dx / d - wx) / PAS; ay = (vd * dy / d - wy) / PAS; max = TEND.accel;
    } else { ax = BATON.ressort * dx - BATON.amorti * (R.vx - porteur.vx); ay = BATON.ressort * dy - BATON.amorti * (R.vy - porteur.vy); }
    const a = hyp(ax, ay);
    if (a > max) { ax *= max / a; ay *= max / a; }
    R.vx += ax * PAS; R.vy += ay * PAS;
    R.x += R.vx * PAS; R.y += R.vy * PAS;
    // la lame peut passer la bande, la rondelle non (20 déc. 2026 : portée le long de la bande, elle sortait de 0,9 m)
    bander(R, RONDELLE.rayon, 0);
    if (!porteur.tend && hyp(lm.x - R.x, lm.y - R.y) > PATIN.portee * PATIN.tenue) { R.porteur = null; porteur.lachee = BATON.lachee; toucher(etat, porteur, false); ev.push({ type: 'perdue' }); }
    if (but(etat, avantX, ev)) return;
    const e = entrees[porteur.id];
    if (e) {
      const m = hyp(e.x || 0, e.y || 0);
      const vise = m > 0.1 ? porteur.cap + clamp(plier(Math.atan2(e.y, e.x) - porteur.cap), -BATON.visee, BATON.visee) : porteur.cap;
      // LA PASSE LAISSÉE : A, le bâton tiré vers l'arrière, un coéquipier qui suit.
      const laisse = e.passe && !porteur.tenaitPasse && m > 0.5 && Math.abs(plier(Math.atan2(e.y, e.x) - porteur.cap)) > LAISSEE.arriere ? suiveur(etat, porteur) : null;
      if (laisse) laisser(etat, porteur, laisse, ev);
      else if (e.passe && !porteur.tenaitPasse) passer(etat, porteur, m > 0.1 ? e : null, vise, ev);
      // LE TIR VIF (`e.vif`, le coup de doigt ; JP, 17 déc. 2026 : *vif et instantané au relâchement*) : il part à l'appui
      // même, chargé d'un coup à `e.force` (0 à 1).
      const tirVif = !!(e.tir && e.vif && !porteur.tenaitTir);
      if (tirVif) porteur.charge = clamp(e.force || 0, 0, 1) * BATON.charge;
      if (R.porteur === porteur.id && ((porteur.tenaitTir && !e.tir) || tirVif) && !porteur.leve) {
        const part = Math.min(1, porteur.charge / BATON.charge);
        const ang = viseeAssistee(etat, porteur, vise, m > 0.1 ? e : null), revers = auRevers(porteur, ang);
        // LE TIR INSTANTANÉ (`SNAP`) : touché d'un coup, du coup droit, juste après la prise.
        const snap = !revers && porteur.charge < SNAP.tape && etat.t - (porteur.priseT ?? -Infinity) < SNAP.fenetre + SNIPER.fenetre * (porteur.p.sniper || 0);
        const poignet = !snap && part < POIGNET.a;
        const v = (snap || poignet) ? BATON.tirMax * (snap ? SNAP : POIGNET).vitesse * porteur.p.tir * pointe(porteur) * (revers ? REVERS.tir : 1) : (BATON.tirMin + (BATON.tirMax - BATON.tirMin) * part) * porteur.p.tir * pointe(porteur) * (revers ? REVERS.tir : 1);
        const haut = hauteurDuTir(etat, porteur, e, !snap), mv = monteeVoulue(etat, porteur, ang, v, haut, 1 + 0.5 * part);
        lancer(etat, porteur, ang, v, ecartDuTir(etat, porteur, ang, (snap ? SNAP.ecart : poignet ? POIGNET.ecart : 1 + VISEE.charge * part) * (revers ? REVERS.ecart : 1)), 0.5,
          mv ?? (snap ? (BATON.hauteurMin + BATON.hauteurMax) / 2 : BATON.hauteurMin + (BATON.hauteurMax - BATON.hauteurMin) * part) + gauss(etat.de) * BATON.ecartHauteur * (1 + part));
        tirer(etat, porteur, ev, part, false, revers, snap, poignet);
      }
    }
    return;
  }
  // Libre : le frottement au sol, la gravité en l'air, la bande (et la vitre), le filet.
  const v = hyp(R.vx, R.vy);
  if (v > 0 && R.z <= 0) { const f = Math.max(0, v - RONDELLE.frottement * G * PAS) / v; R.vx *= f; R.vy *= f; }
  if (R.z > 0 || R.vz > 0) {
    R.vz -= G * PAS; R.z += R.vz * PAS;
    // ELLE SE POSE (JP, 25 déc. 2026 : *réaliste dans le sens de prévisible et semble vraie*) : la glace freine à la part de ce qui la frappe
    // (Coulomb), comme la bande ; toute rondelle perdait 15 % d'un coup en se posant, la passe la plus basse aussi.
    if (R.z <= 0) {
      const vi = -R.vz, vh = hyp(R.vx, R.vy), rend = vi > 0.6 ? RONDELLE.rebondSol : 0, f = vh > 0 ? Math.max(0, vh - RONDELLE.choc * (1 + rend) * vi) / vh : 0;
      R.z = 0; R.vz = vi * rend; R.vx *= f; R.vy *= f;
    }
  }
  R.x += R.vx * PAS; R.y += R.vy * PAS;
  const choc = bander(R, RONDELLE.rayon, RONDELLE.bande, RONDELLE.longe, RONDELLE.colle);
  if (choc > 3) ev.push({ type: 'bande', v: choc });
  // Par-dessus la vitre : hors jeu, mise en jeu au point le plus près.
  if (choc > 0 && R.z > RONDELLE.vitre && etat.match && !etat.match.ronde) {
    ev.push({ type: 'vitre' });
    R.z = 0; R.vz = 0;
    arreter(etat, 'vitre', { x: Math.sign(R.x || 1) * (Math.abs(R.x) > BLEUE ? POINT.x : POINT.neutre), y: Math.sign(R.y || 1) * POINT.y }, MATCH.pauses.horsjeu);
    return;
  }
  if (R.z < FILET.haut) contreFilet(R, RONDELLE.rayon, etat, ev);
  if (but(etat, avantX, ev)) return;
  if (etat.match && degagement(etat, avantX, ev)) return;
  // Quelqu'un la prend ? À la lame, devant, si elle n'arrive pas trop vite et qu'elle est au sol ; sinon, le corps ou
  // le bâton la dévie : un coéquipier du lanceur, le bâton prêt, la redirige vers le filet ; un adversaire la bloque.
  const vol = hyp(R.vx, R.vy) > 12;
  // Une passe morte (partie vive, retombée sous `PASSE.vive`) n'est plus une passe : sans ça, l'adversaire qui avait perdu
  // son duel passait à travers la rondelle arrêtée, et les autres ne la prenaient qu'à `BATON.coupe` devant eux (18 déc.
  // 2026). La passe laissée, lente dès le départ, reste une passe, `PASSE.laissee` s : coupée au départ, elle restait à celui qui n'y
  // était plus, et deux joueurs la regardaient à leurs pieds (31 déc. 2026, trois secondes).
  if (R.passeVers) {
    R.passeLente = hyp(R.vx, R.vy) >= PASSE.vive ? 0 : (R.passeLente || 0) + PAS;
    if (!R.passeLente) R.passeVive = true;
    else if (R.passeVive || R.passeLente > PASSE.laissee) { R.passeDe = null; R.passeVers = null; R.duels = null; }
  }
  for (const s of etat.patineurs) {
    if (!s.surGlace) continue;
    // Sa lame la laisse filer après sa passe, pas celle qu'on lui rend : à la passe vive (18 déc. 2026), le redonné court
    // revenait en un dixième de seconde, avant la fin de `BATON.lachee`, et filait au dégagement refusé.
    if (s.lachee > 0) { s.lachee -= PAS; if (!(R.passeVers === s.id && R.passeDe !== s.id)) { if (R.z < 1 && !(s.auSol > 0)) contourner(R, s); continue; } }
    if (s.auSol > 0) { if (s.couche > 0) bloquerCouche(etat, s, vol, ev); continue; }
    const lm = lameAuRepos(s), garde = s.garde ? lame(s) : null;
    // le bâton en garde ferme sur toute sa longueur, de la lame au repos à la lame tendue
    const dl = garde ? surLaLigne(R.x, R.y, lm.x, lm.y, garde.x, garde.y, true).ecart : hyp(R.x - lm.x, R.y - lm.y);
    const devant = (R.x - s.x) * Math.cos(s.cap) + (R.y - s.y) * Math.sin(s.cap) > 0;
    const vrel = hyp(R.vx - s.vx, R.vy - s.vy);
    if (R.z > 1.4) continue;   // trop haut pour tout le monde
    const passeAMoi = R.passeDe && R.passeDe !== s.id && parId(etat, R.passeDe) && parId(etat, R.passeDe).equipe === s.equipe;
    const passePourMoi = R.passeVers === s.id;
    // LA PASSE SE COUPE MOINS (`BATON.coupe`) : un adversaire ne cueille une passe en route qu'à `coupe` m de sa lame, devant lui.
    const aCouper = R.passeVers && !passeAMoi && !passePourMoi;
    // Il pouvait la jouer sans s'étirer et l'a laissée filer. Une passe
    // haute ou une rondelle qui fuse hors de portée ne suffit pas.
    if (R.dernier?.alignement && R.dernier.equipe !== s.equipe && devant &&
        R.z < 0.3 && dl < BATON.lame[0] && vrel < BATON.laisse) R.dernier.annule = true;
    // UN COÉQUIPIER LAISSE PASSER LA PASSE D'UN AUTRE (JP, 17 déc. 2026 : *pas assez précis pour faire des jeux de passe*) : la passe
    // visée à un coéquipier, encore vive (`BATON.laisse` m/s), ne s'arrête pas sur la lame d'un troisième qui croise sa route.
    // … tant qu'elle va encore vers lui : passée derrière le joueur visé, elle est à qui la prend.
    const vise = R.passeVers && passeAMoi && !passePourMoi ? parId(etat, R.passeVers) : null;
    if (vise && hyp(R.vx, R.vy) > BATON.laisse && (vise.x - R.x) * R.vx + (vise.y - R.y) * R.vy > 0) { contourner(R, s); continue; }
    // LA RONDELLE LIBRE (JP, 24 déc. 2026 : *rondelles libres, pas passes, plus facile à attraper*) : ni une passe, ni un tir (`vol`) ; le joueur
    // que tu tiens et ses coéquipiers (les retours) la ramassent de plus loin, `AIDE.libre` m de plus autour de sa lame, devant lui
    const libre = !vol && !R.passeVers && !passeAMoi && devant && etat.aide && etat.humains.includes(s.equipe) ? etat.aide.libre : 0;
    // LE DUEL DE LA PASSE (`chanceDeCouper`) : elle touche la lame ou le corps d'un adversaire ; le dé, une fois, dit s'il la coupe.
    const passeur = aCouper && R.passeDe ? parId(etat, R.passeDe) : null;
    if (passeur && passeur.equipe !== s.equipe && ((dl < BATON.coupe * couvre(s) && devant) || (R.z < 1.0 && hyp(R.x - s.x, R.y - s.y) < s.rayon * couvre(s) + RONDELLE.rayon))) {
      R.duels ||= {};
      if (R.duels[s.id] == null) {
        R.duels[s.id] = etat.de() < chanceDeCouper(s, passeur) * (garde ? GARDE.coupe : 1) * (etat.aide && R.passeToi && R.passeToi === R.passeDe ? etat.aide.passe : 1);
        if (!R.duels[s.id]) ev.push({ type: 'traversee', qui: passeur.id, sur: s.id });
      }
      if (!R.duels[s.id]) { contourner(R, s); continue; }
    }
    // la passe tendue, devant lui (`PASSE.devant`) : pas à côté ni dans son dos
    // … la tienne seulement (`R.passeToi`) : l'IA reçoit comme avant (réservé à toi, sinon les passes que l'IA reçoit dans
    // l'enclave tombaient de 3,3 à 2,35 par match - son receveur y fait face au filet, la passe lui arrive de côté)
    const tendue = passePourMoi && dl < PASSE.tendue && (!(R.passeToi && R.passeToi === R.passeDe) || (R.x - s.x) * Math.cos(s.cap) + (R.y - s.y) * Math.sin(s.cap) > PASSE.devant);
    if (aCouper ? dl < BATON.coupe * couvre(s) && devant : dl < 1.0 + libre || tendue || (dl < PATIN.portee && devant && (vrel < 6 || passeAMoi || passePourMoi))) {
      // Le bâton levé : la toucher serait un hors-jeu, et il ne la vise pas ; elle passe (le corps la dévie encore).
      const hj = prendraitHorsJeu(etat, s);
      if (hj === 'ramene' || (hj === 'differe' && !viseLaRondelle(s, entrees[s.id], R))) {
        if (R.z < 1.0 && contreCorps(R, s, s.rayon * couvre(s) * devantLeTir(etat, vol)) > 0) bloquer(etat, s, vol, ev);
        continue;
      }
      // Le joueur visé rabat la passe soulevée jusqu'à son sommet (`BATON.soulevee`) : à la passe vive (18 déc. 2026), elle vole
      // au-dessus de 0,35 m de 4 à 9 m du passeur, là où l'on reçoit.
      if (vrel <= BATON.reception * (passeAMoi ? 1.5 : 1) && R.z < (passePourMoi ? 0.05 + BATON.soulevee ** 2 / (2 * G) : 0.35)) {
        // LA RÉCEPTION QUI SAUTILLE (V39, tranche 3 ; JP, 20 déc. 2026 : *c'est pas 93 % des passes quand c'est un humain*) :
        // une passe vive, reçue pressé ou du revers, saute parfois de la lame - plus souvent chez qui a peu de Jeu.
        const sautille = passeAMoi ? chanceDeSautiller(etat, s, vrel) : 0;   // le dé ne se tire que s'il y a une chance : le reste du match ne bouge pas
        if (sautille > 0 && etat.de() < sautille) {
          const a = Math.atan2(R.vy - s.vy, R.vx - s.vx) + (etat.de() - 0.5) * 2 * SAUTILLE.devie, v = vrel * SAUTILLE.garde;
          R.vx = s.vx + Math.cos(a) * v; R.vy = s.vy + Math.sin(a) * v; R.vz = SAUTILLE.saute;
          R.passeDe = null; R.passeVers = null; R.duels = null; s.lachee = BATON.lachee;
          ev.push({ type: 'sautille', qui: s.id });
          continue;
        }
        R.porteur = s.id; R.z = 0; R.vz = 0; s.priseT = etat.t;
        recevoir(etat, s);
        toucher(etat, s, false);
        // Un coéquipier prend la passe que tu attendais : tes boutons sont à toi, pas à un joueur — ton tir ou ta passe
        // armés pendant le vol (le tampon), et le bouton que tu tiens, passent à celui qui la prend.
        const ancien = etat.humains.includes(s.equipe) && etat.controles[s.equipe] !== s.id ? parId(etat, etat.controles[s.equipe]) : null;
        if (ancien) {
          if (ancien.tamponTir > s.tamponTir) s.tamponTir = ancien.tamponTir;
          if (ancien.tamponPasse > s.tamponPasse) s.tamponPasse = ancien.tamponPasse;
          ancien.tamponTir = ancien.tamponPasse = -1; ancien.tirPerdu = ancien.passePerdue = -1;
        }
        if (etat.humains.includes(s.equipe)) etat.controles[s.equipe] = s.id;
        ev.push({ type: 'prise', qui: s.id, passe: !!passeAMoi });
        const e = entrees[s.id] || (ancien && entrees[ancien.id]);
        // LE TIR SUR RÉCEPTION (une-temps) : le bouton tenu quand la passe arrive, le lancer part tout de suite, aussi fort
        // et aussi juste qu'un frappé chargé (`BATON.uneTemps`, `uneTempsEcart` ; JP, 18 déc. 2026 : *comme NHL 94*, l'arme
        // reine) ; du revers aussi, au prix du revers (`REVERS`).
        // … sauf un coup de bâton du doigt tenu (`harpon`, js/sur-glace.js `tenirLeHarpon`) : il gagne la rondelle et la garde, le lâcher ne tire pas
        // (29 déc. 2026 : prise au milieu de l'image du coup, elle partait en tir à l'image d'après)
        const coup = !!(e && e.tir && e.harpon), tirTenu = e && e.tir && !coup;
        if (coup || (s.garde && !passeAMoi)) s.leve = true;   // … ni la garde tenue (`GARDE`) : gagnée, elle reste sur ta lame
        const tirTampon = !tirTenu && etat.t - s.tamponTir <= TAMPON;
        const vise = passeAMoi && (tirTenu || tirTampon) ? viseeAssistee(etat, s, s.cap, e && hyp(e.x || 0, e.y || 0) > 0.1 ? e : null) : null;
        if (vise != null) {
          const revers = auRevers(s, vise);
          const vu = BATON.tirMax * BATON.uneTemps * s.p.tir * pointe(s) * (revers ? REVERS.tir : 1), mv = monteeVoulue(etat, s, vise, vu, hauteurDuTir(etat, s, e || {}, !!tirTenu), 1);
          lancer(etat, s, vise, vu, ecartDuTir(etat, s, vise, BATON.uneTempsEcart * (revers ? REVERS.ecart : 1)), 0.3, mv ?? BATON.hauteurMax * 0.7 + gauss(etat.de) * BATON.ecartHauteur);
          tirer(etat, s, ev, 1, true, revers);
          s.tamponTir = -1;
        }
        // LE TAMPON DE LA PASSE : appuyée juste avant la prise, elle repart aussitôt (le une-deux).
        else if (etat.t - s.tamponPasse <= TAMPON) {
          const m = e ? hyp(e.x || 0, e.y || 0) : 0;
          const vise = m > 0.1 ? s.cap + clamp(plier(Math.atan2(e.y, e.x) - s.cap), -BATON.visee, BATON.visee) : s.cap;
          passer(etat, s, m > 0.1 ? e : null, vise, ev);
          s.tamponPasse = -1;
        }
        s.tenaitPasse = false;
        s.tamponPasse = -1; s.tamponTir = -1;
        R.passeDe = null; R.passeVers = null;
        return;
      }
      // La déviation : vers le filet pour un coéquipier du lanceur qui tient son bâton (la lame levée jusqu'à 1,2 m).
      const d = R.dernier;
      const e = entrees[s.id];
      if (vol && d && d.equipe === s.equipe && d.id !== s.id && e && e.tir && R.z < 1.2) {
        const vise = viseeAssistee(etat, s, Math.atan2(R.vy, R.vx), null) + gauss(etat.de) * BATON.deviation;
        const vt = hyp(R.vx, R.vy) * 0.8;
        R.vx = Math.cos(vise) * vt; R.vy = Math.sin(vise) * vt; R.vz = Math.max(0, R.vz) * 0.5 + 0.5;
        toucher(etat, s, true);
        s.lachee = 0.2;
        ev.push({ type: 'deviation', qui: s.id, voulue: true });
        return;
      }
      // UN TIR QUI FRAPPE UNE LAME DEVANT LE FILET change de route au lieu de mourir : la déviation malgré soi. Celle d'un
      // coéquipier lui revient (il l'a touchée en dernier) ; celle d'un adversaire reste au tireur.
      const filetVise = d && etat.equipes[d.equipe] ? etat.equipes[d.equipe].attaque * LIGNE_BUT : null;
      if (vol && d && d.tir && d.id !== s.id && R.z < 0.6 && filetVise != null && hyp(lm.x - filetVise, lm.y) < BATON.devant) {
        const vt = hyp(R.vx, R.vy) * BATON.garde, ang = Math.atan2(R.vy, R.vx) + gauss(etat.de) * BATON.devie;
        R.vx = Math.cos(ang) * vt; R.vy = Math.sin(ang) * vt; R.vz = Math.max(0, R.vz) * 0.5 + etat.de() * 1.5;
        if (d.equipe === s.equipe) toucher(etat, s, true);
        else { s.touche = etat.t; d.annule = true; } // attribution du tir inchangée, dégagement levé
        s.lachee = 0.2;
        ev.push({ type: 'deviation', qui: s.id, voulue: false });
        return;
      }
      // La lame sur la glace la dévie si elle rase le sol (une passe soulevée passe par-dessus) ; un lancer adverse, c'est un bloc.
      if (R.z < 0.3) {
        // la normale part du point du bâton qu'elle touche : en garde, celle de la lame au repos n'était plus une normale, et la rondelle repartait à des milliers de m/s (2 janv. 2027)
        const t = garde ? surLaLigne(R.x, R.y, lm.x, lm.y, garde.x, garde.y, true).t : 0, ex = R.x - lm.x - (garde ? t * (garde.x - lm.x) : 0), ey = R.y - lm.y - (garde ? t * (garde.y - lm.y) : 0), e = hyp(ex, ey) || 1e-9, nx = ex / e, ny = ey / e;
        const vn = R.vx * nx + R.vy * ny;
        if (vn < 0) {
          R.vx -= 1.4 * vn * nx; R.vy -= 1.4 * vn * ny; R.vx *= 0.4; R.vy *= 0.4; R.vz = Math.min(R.vz, 0);
          bloquer(etat, s, vol, ev);
        }
        continue;
      }
    }
    // Le corps (les patins, les jambières, le tronc jusqu'à un mètre) la dévie ; un lancer adverse, c'est un bloc. Celle
    // que son patin ramène sur sa lame passe entre ses patins.
    if (R.patin && R.patin.id === s.id && etat.t - R.patin.t < BOTTE.repos) continue;
    if (R.z < 1.0 && contreCorps(R, s, s.rayon * couvre(s) * devantLeTir(etat, vol)) > 0) bloquer(etat, s, vol, ev);
  }
}
/* Le corps couché (`PLONGE`) : un segment en travers de son cap, que la rondelle basse frappe. */
function bloquerCouche(etat, s, vol, ev) {
  const R = etat.rondelle;
  if (R.z > PLONGE.haut) return;
  const tx = -Math.sin(s.coucheCap), ty = Math.cos(s.coucheCap), h = PLONGE.long / 2;
  const t = clamp((R.x - s.x) * tx + (R.y - s.y) * ty, -h, h);
  if (contreCercle(R, RONDELLE.rayon, s.x + tx * t, s.y + ty * t, PLONGE.epais * couvre(s) * devantLeTir(etat, vol), 0.25) > 0) bloquer(etat, s, vol, ev);
}
function bloquer(etat, s, vol, ev) {
  const d = etat.rondelle.dernier;
  if (vol && d && d.tir && d.equipe !== s.equipe && etat.match) { etat.match.blocs[s.equipe]++; s.stats.blocs++; ev.push({ type: 'bloc', qui: s.id }); }
  toucher(etat, s, false);
}

/* Un tir tenté : le dernier tir, l'événement ; le tir au but, lui, se compte à l'arrêt ou au but (`tirAuBut`). */
function tirer(etat, s, ev, part, uneTemps = false, revers = false, snap = false, poignet = false) {
  // Lancée de hors de la zone d'attaque, c'est un lancer au fond (ou un dégagement) : pas un tir au but.
  const fond = etat.rondelle.dernier.x * etat.equipes[s.equipe].attaque <= BLEUE;
  etat.dernierTir = hyp(etat.rondelle.vx, etat.rondelle.vy);
  s.tirT = etat.t;   // la grâce de son erre vers le filet (`OBSTRUCTION.grace`)
  const Gd = gardienDe(etat, autre(s.equipe));
  ev.push({ type: 'tir', v: etat.dernierTir, charge: part, qui: s.id, uneTemps, snap, poignet, fond, revers, contour: !fond && auContour(lame(s), etat.equipes[s.equipe].attaque), ecran: !fond && !Gd.retire && !!masque(etat, Gd) });
  if (fond) return;
  etat.compte.tirs++;
  etat.rondelle.dernier.tir = true;   // un lancer au but, pas une passe : ce qu'un bloc arrête
}
/*
 * UN TIR AU BUT, compté comme la LNH le compte (le lot 5) : un arrêt ou un but, rien d'autre. Le tir à côté, sur le
 * poteau, bloqué ou par-dessus la barre est tenté, pas au but ; la rondelle déviée compte à qui l'a déviée ; les tirs
 * de barrage ne comptent pas. Ainsi, pour chaque club, ses tirs = les arrêts du gardien d'en face + ses buts —
 * `check_physique`. (Avant, chaque tir tenté de la zone comptait : 2 tirs pour 1 but et 0 arrêt à l'entracte.)
 */
function tirAuBut(etat, eq, qui) {
  const M = etat.match;
  if (!M || M.fusillade) return;
  M.tirs[eq]++;
  const s = qui != null ? etat.patineurs.find(p => p.id === qui) : null;
  if (s && s.equipe === eq) s.stats.tirs++;
}

/* Le but : la rondelle entière passe la ligne, entre les poteaux, par devant — portée ou lancée. */
function but(etat, avantX, ev) {
  const R = etat.rondelle;
  for (const s of [1, -1]) {
    const xb = s * LIGNE_BUT;
    const entre = Math.abs(R.y) < FILET.large / 2 - RONDELLE.rayon;
    const passee = s > 0 ? (R.x - RONDELLE.rayon > xb && avantX - RONDELLE.rayon <= xb) : (R.x + RONDELLE.rayon < xb && avantX + RONDELLE.rayon >= xb);
    if (!(entre && passee)) continue;
    // LA BARRE HORIZONTALE : trop haut, la rondelle passe par-dessus ; juste à la barre, elle sonne et revient.
    if (R.z + RONDELLE.rayon > FILET.haut) {
      if (R.z - RONDELLE.rayon < FILET.haut + 0.06) { R.x = avantX; R.vx = -R.vx * RONDELLE.poteau; R.vz = -Math.abs(R.vz) * 0.5; etat.compte.poteaux++; ev.push({ type: 'poteau', barre: true }); }
      continue;
    }
    R.vx = 0; R.vy = 0; R.vz = 0; R.z = 0; R.porteur = null;
    if (!etat.match) { etat.compte.buts++; etat.arret = { genre: 'but', reste: 2 }; ev.push({ type: 'but', cote: s }); return true; }
    // Qui marque : l'équipe qui attaque ce filet ; un but dans son propre filet compte pour l'autre.
    const pour = etat.equipes.A.attaque === s ? 'A' : 'B';
    // LE BUT REFUSÉ (`OBSTRUCTION`) : un attaquant a bousculé le gardien de ce filet il y a moins de `fenetre` s.
    const Gd = etat.gardiens.find(g => g.sens === s), o = Gd && Gd.obstrue;
    if (o && o.equipe === pour && etat.t - o.t < OBSTRUCTION.fenetre) { Gd.obstrue = null; refuser(etat, pour, s, o.qui, 'obstruction sur le gardien', ev); return true; }
    // LA RONDELLE POUSSÉE DU PATIN (`BOTTE`) par un attaquant, sans bâton depuis : refusé aussi.
    if (R.patin && R.patin.equipe === pour) { const qui = R.patin.id; R.patin = null; refuser(etat, pour, s, qui, 'poussée du patin', ev); return true; }
    etat.compte.buts++;
    // LE MARQUEUR, COMME AU HOCKEY (la revue du 21 déc. 2026 : 4 buts sur 9 sans nom, le dernier toucher étant un défenseur) :
    // un but dans son propre filet va au dernier attaquant qui a touché la rondelle depuis la mise en jeu, sans passe.
    const d = R.dernier, contreSonCamp = !!d && d.equipe !== pour;
    const auPatineur = d && !contreSonCamp && parId(etat, d.id);   // le dernier toucher est celui de leur gardien (son dégagement qui roule jusqu'au but) : le but plantait le match (30 déc. 2026)
    const marqueur = auPatineur ? d.id : (R.parEquipe && R.parEquipe[pour]) || null;   // (ses passes : aucune, son fil est coupé)
    marquer(etat, pour, marqueur, ev);
    return true;
  }
  return false;
}

/* Le but refusé : le sifflet, l'arbitre l'annule, la mise en jeu au point de la zone neutre du côté du filet ; un tir de barrage, raté. */
function refuser(etat, pour, s, qui, genre, ev) {
  const M = etat.match;
  M.refuses[pour]++;
  ev.push({ type: 'butRefuse', equipe: pour, qui, genre });
  if (M.ronde) { finDeRonde(etat, false, ev); return; }
  arreter(etat, 'refuse', { x: s * POINT.neutre, y: Math.sign(etat.rondelle.y || 1) * POINT.y }, MATCH.pauses.refuse);
}

function marquer(etat, pour, marqueur, ev) {
  const M = etat.match;
  // un but aux tirs de barrage ne compte pas au pointage : le vainqueur y gagne un but, un seul (`finDeRonde`) ; ils s'ajoutaient tous (24 déc. 2026)
  if (!M.fusillade) M.pointage[pour]++;
  // Les passes décisives : les deux derniers coéquipiers à avoir touché la rondelle avant le marqueur, dans les quinze secondes.
  const aides = marqueur && !M.ronde
    ? M.touches[pour].filter(t => t.id !== marqueur && etat.t - t.t < 15).map(t => t.id).filter((id, i, l) => l.indexOf(id) === i).slice(-2).reverse()
    : [];
  M.journal.push({ t: etat.t, periode: M.periode, reste: M.reste, equipe: pour, qui: marqueur, aides, fusillade: !!M.fusillade, punition: !!M.tirDePunition });
  if (!M.fusillade) { const g = gardienDe(etat, autre(pour)); if (!g.retire) g.contre = (g.contre || 0) + 1; }
  if (marqueur && !M.fusillade) { parId(etat, marqueur).stats.buts++; for (const a of aides) parId(etat, a).stats.aides++; }
  tirAuBut(etat, pour, marqueur);
  ev.push({ type: 'but', equipe: pour, qui: marqueur, aides });
  if (M.ronde) { finDeRonde(etat, true, ev); return; }
  // Un but en avantage numérique libère le puni qui a le moins de temps à faire ; une punition en attente contre l'autre s'annule.
  const contre = autre(pour);
  const punis = M.penalites.filter(p => p.equipe === contre && p.avantage > 0).sort((a, b) => a.reste - b.reste);
  if (punis.length && penalisesDe(etat, contre) > penalisesDe(etat, pour)) {
    // la part mineure s'efface ; une majeure qui suit reste à faire
    const p = punis[0];
    if (p.reste - p.avantage > 0.01) { p.reste -= p.avantage; p.avantage = 0; } else liberer(etat, p, ev);
  }
  if (M.enAttente && M.enAttente.equipe === contre) M.enAttente = null;
  if (M.prolongation) { finir(etat, pour, ev); etat.arret.fete = { eq: pour, qui: marqueur, fin: 0, reste: CELEBRATION.duree }; return; }   // le match est fini ; ils fêtent quand même
  arreter(etat, 'but', { x: 0, y: 0 }, MATCH.pauses.but);
  etat.arret.fete = { eq: pour, qui: marqueur, fin: MATCH.pauses.but - CELEBRATION.duree };
}
/* La célébration (`CELEBRATION`) : les coéquipiers vont au buteur et s'y serrent sans se rentrer dedans ; les autres freinent. */
function feter(etat, F) {
  const C = CELEBRATION, buteur = F.qui ? parId(etat, F.qui) : null, enFete = !!buteur && buteur.surGlace && etat.arret.reste > F.fin;
  const fetards = etat.patineurs.filter(s => s.surGlace && s.equipe === F.eq);
  for (const s of etat.patineurs) {
    if (!s.surGlace) continue;
    s.pousse = 0;
    let ax = -s.vx * C.frein, ay = -s.vy * C.frein;
    if (enFete && s.equipe === F.eq && s !== buteur) {
      const dx = buteur.x - s.x, dy = buteur.y - s.y, d = hyp(dx, dy) || 1e-9, v = Math.min(C.vitesse, Math.max(0, d - C.rayon) * 2);
      ax = (dx / d * v - s.vx) * 4; ay = (dy / d * v - s.vy) * 4;
      if (d > 0.5) s.cap = Math.atan2(dy, dx);
    }
    s.vx += ax * PAS; s.vy += ay * PAS;
    s.x += s.vx * PAS; s.y += s.vy * PAS;
  }
  // serrés, pas empilés : deux fêtards à moins de deux rayons se poussent l'un l'autre
  for (let i = 0; i < fetards.length; i++) for (let j = i + 1; j < fetards.length; j++) {
    const a = fetards[i], b = fetards[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1e-9, min = a.rayon + b.rayon;
    if (d < min) { const k = (min - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
  }
  for (const s of etat.patineurs) if (s.surGlace) { bander(s, s.rayon, PATIN.bande); patineurContreFilet(s); }
}

// Dégagement hybride (LNH, règle 81). Le désavantage et la formation
// comptent au départ, même si une punition finit ou qu'un joueur sort en route.
function noterDegagement(etat, d) {
  d.annule = penalisesDe(etat, d.equipe) > penalisesDe(etat, autre(d.equipe));
  if (!d.annule) {
    d.alignement = surGlace(etat, d.equipe).map(p => p.id);
    d.sixieme = gardienDe(etat, d.equipe).retire;
  }
}
const bancFerme = (etat, eq) => (etat.arret || etat.mej)?.fautif === eq;

// Aux points de mise en jeu, juger qui jouerait la rondelle en premier,
// en tenant compte de l'élan et du rebond dans le coin. Une course trop
// serrée pour trancher revient à la défense.
function attaqueDevant(etat, eq) {
  // Un seul trajet pour les deux clubs. Garder les vitesses en m/s :
  // la bande absorbe un choc faible et renvoie une rondelle rapide.
  const { pas, horizon, elan, part, lame } = ARRIVEE;
  const r = { ...etat.rondelle }, trajet = [];
  for (let i = 0; i <= horizon / pas; i++) {
    trajet.push({ x: r.x, y: r.y });
    const v = hyp(r.vx, r.vy);
    if (!v) break;
    const f = Math.max(0, 1 - RONDELLE.frottement * G * pas / v);
    r.x += r.vx * pas * (1 + f) / 2; r.y += r.vy * pas * (1 + f) / 2;
    r.vx *= f; r.vy *= f;
    bander(r, RONDELLE.rayon, RONDELLE.bande, RONDELLE.longe, RONDELLE.colle);
  }
  let attaque = Infinity, defense = Infinity;
  for (const p of etat.patineurs) if (p.surGlace) {
    const x = p.x + p.vx * elan, y = p.y + p.vy * elan;
    let t;
    for (let i = 0; i < trajet.length; i++) {
      const d = hyp(trajet[i].x - x, trajet[i].y - y);
      t = (p.auSol || 0) + Math.max(0, d - lame) / (p.p.vMax * part);
      if (t <= i * pas) { t = i * pas; break; }
    }
    if (p.equipe === eq) attaque = Math.min(attaque, t);
    else defense = Math.min(defense, t);
  }
  // Si tout le monde est encore à l'autre bout, il n'y a pas de course.
  return attaque <= horizon && attaque + pas / 2 < defense;
}
function degagement(etat, avantX, ev) {
  if (!etat.regles.degagement || !etat.rondelle.dernier?.lance) return false;
  const d = etat.rondelle.dernier, s = etat.equipes[d.equipe].attaque, R = etat.rondelle;
  if (d.x * s >= 0 || d.annule || R.porteur || etat.match.ronde) return false;
  if (!d.alignement) noterDegagement(etat, d); // sauvegarde antérieure
  if (d.annule || R.x * s <= 0) return false;
  const adversaire = autre(d.equipe), g = gardienDe(etat, adversaire);
  if (!g.retire && g.joue) { d.annule = true; return false; }
  const ligne = LIGNE_BUT + RONDELLE.rayon;
  const passee = R.x * s >= ligne && avantX * s < ligne;
  const repere = passee ? 0 : POINT.x;
  if (!d.juge && etat.patineurs.some(p => p.surGlace && p.x * s >= repere)) {
    d.juge = true;
    if (attaqueDevant(etat, d.equipe)) { d.annule = true; return false; }
  }
  if (!passee) return false;
  ev.push({ type: 'degagement', equipe: d.equipe });
  const punition = etat.match.enAttente;
  arreter(etat, 'degagement', { x: -s * POINT.x, y: Math.sign(R.y || 1) * POINT.y }, MATCH.pauses.degagement);
  if (!punition) {
    etat.arret.fautif = d.equipe;
    etat.arret.alignement = d.alignement;
    etat.arret.sixieme = d.sixieme;
  }
  return true;
}

/*
 * LE HORS-JEU : la rondelle entre dans la zone adverse (la ligne bleue), poussée par l'équipe qui attaque, et un de
 * ses patineurs y est déjà : mise en jeu au point de la zone neutre, de ce côté. Lu à l'entrée seulement.
 */
/* LA BLEUE FERMÉE (JP, 30 déc. 2026, sur carte : « Oui, la ligne change de couleur ») : le joueur que tu tiens porte la rondelle entre la rouge et leur bleue, un des siens est encore dedans : y entrer, c'est le hors-jeu. Rend le côté de la ligne (1 ou -1), ou 0. */
export function bleueFermee(etat) {
  const p = etat.rondelle.porteur ? parId(etat, etat.rondelle.porteur) : null;
  if (!p || !etat.match || !etat.regles.horsjeu || etat.arret || !tienne(etat, p)) return 0;
  const s = etat.equipes[p.equipe].attaque, x = etat.rondelle.x * s;
  return x > 0 && x <= BLEUE && etat.patineurs.some(q => q.surGlace && q.equipe === p.equipe && q.id !== p.id && q.x * s > BLEUE + 0.25) ? s : 0;
}
/*
 * LE HORS-JEU, DIFFÉRÉ (1er nov. 2026 ; JP : *trop de hors-jeu*). Un attaquant déjà dans la zone quand la rondelle y
 * entre : porté dedans, c'est le sifflet ; lancé ou passé dedans, le bras se lève (`M.horsJeuDiffere`) et le jeu
 * continue — il tombe si tous les attaquants ressortent ou si la rondelle ressort, il siffle si un attaquant la
 * touche dans la zone pendant ce temps.
 */
function horsJeu(etat, avantX, ev, avant = { dernier: etat.rondelle.dernier, porteur: etat.rondelle.porteur }) {
  if (!etat.regles.horsjeu || !etat.rondelle.dernier) return false;
  const R = etat.rondelle, M = etat.match;
  const siffler = (eq, fautif, genre) => {
    const s = etat.equipes[eq].attaque;
    M.horsJeuDiffere = null;
    ev.push({ type: 'horsjeu', equipe: eq, qui: fautif.id, genre });
    arreter(etat, 'horsjeu', { x: s * POINT.neutre, y: Math.sign(R.y || 1) * POINT.y }, MATCH.pauses.horsjeu);
    return true;
  };
  if (M.horsJeuDiffere) {
    const eq = M.horsJeuDiffere, s = etat.equipes[eq].attaque;
    const dedans = etat.patineurs.filter(p => p.surGlace && p.equipe === eq && p.x * s > BLEUE + 0.25);
    if (!dedans.length || R.x * s <= BLEUE) { M.horsJeuDiffere = null; ev.push({ type: 'horsjeuLeve', equipe: eq }); return false; }
    const porteur = R.porteur ? parId(etat, R.porteur) : null;
    const touche = R.dernier.equipe === eq && (R.dernier.t === etat.t || (porteur && porteur.equipe === eq));
    if (touche) return siffler(eq, dedans[0], 'touche');
    return false;
  }
  // Qui l'a fait entrer : portée, son porteur ; libre au début du pas, le dernier à l'avoir touchée AVANT la ligne (la
  // rondelle qu'un adversaire envoie dans la zone et qu'un attaquant cueille au même instant n'est pas un hors-jeu).
  const portee = !!R.porteur && R.porteur === avant.porteur;
  const d = portee ? R.dernier : avant.dernier;
  for (const eq of ['A', 'B']) {
    const s = etat.equipes[eq].attaque;
    const entre = R.x * s > BLEUE && avantX * s <= BLEUE;
    if (!entre || !d || d.equipe !== eq) continue;
    const fautif = etat.patineurs.find(p => p.surGlace && p.equipe === eq && !(portee && p.id === R.porteur) && p.x * s > BLEUE + 0.25);
    if (!fautif) continue;
    if (portee && parId(etat, R.porteur).equipe === eq) return siffler(eq, fautif, 'porte');
    M.horsJeuDiffere = eq;
    ev.push({ type: 'horsjeuDiffere', equipe: eq, qui: fautif.id });
  }
  return false;
}

/*
 * LA VISÉE ASSISTÉE, COMME DANS LES JEUX DE HOCKEY ET DE SOCCER (JP : *impossible de viser et patiner* ; *je veux tir
 * comme les jeux de hockey et soccer standards*). Le bâton patine ; au moment de lâcher le tir, il dit OÙ dans le
 * filet, par rapport à la ligne rondelle-filet : droit vers le but, le centre ; penché, vers ce coin ; à fond de
 * côté, `large` au-delà du poteau — on peut rater, comme dans FIFA. Il faut que le filet ATTAQUÉ soit devant (à moins
 * de `assist` du cap) ; le dos au filet, le tir part dans le cap. La charge fait la vitesse, et écarte la visée.
 */
/*
 * LE CONTOURNEMENT DU FILET (le wraparound ; JP, 7 nov. 2026 : *toutes les mécaniques d'un jeu comme NHL 94*). Le porteur
 * qui sort de derrière le filet, la lame à côté du poteau (devant la ligne des buts de `avant` m au plus, à `cote` m au
 * plus du poteau, dehors, ou `dedans` m en deçà) : le tir la glisse dans le filet, au ras de ce poteau : il passe la
 * ligne à `ras` m en dedans du poteau. Le gardien qui couvre ce poteau l'arrête ; celui resté
 * à l'autre, avec son retard, arrive trop tard.
 */
export const CONTOUR = { avant: 0.6, cote: 0.8, dedans: 0.1, ras: 0.12 };
function auContour(lm, sg) {
  const devant = (sg * LIGNE_BUT - lm.x) * sg, cote = Math.abs(lm.y) - FILET.large / 2;
  return devant > 0 && devant <= CONTOUR.avant && cote > -CONTOUR.dedans && cote <= CONTOUR.cote;
}
function viseeAssistee(etat, s, vise, baton) {
  const lm = lame(s);
  const sg = etat.equipes[s.equipe].attaque;
  const xb = sg * LIGNE_BUT;
  if (auContour(lm, sg)) return Math.atan2(Math.sign(lm.y) * (FILET.large / 2 - CONTOUR.ras) - lm.y, xb - lm.x);
  if ((xb - lm.x) * sg <= 0.5) return vise;   // on l'a déjà dépassé
  // HORS DE LA ZONE D'ATTAQUE, le tir part où pointe le bâton : le lancer au fond, le dégagement le long de la bande.
  if (lm.x * sg <= BLEUE) return vise;
  const dx = xb - lm.x, dy = 0 - lm.y, d = hyp(dx, dy) || 1e-9;
  // JP, 1er nov. : *tir toujours vers but* — le tir part toujours vers le filet, le bâton choisit le coin (`VISEE`).
  // fois `sg` : + penche vers +y des deux bords de la glace (en attaquant vers la gauche, le coin était à l'envers jusqu'au 25 déc. 2026)
  const travers = baton ? sg * clamp((-baton.x * dy + baton.y * dx) / d, -1, 1) : 0;
  let y;
  // le sniper vise plus près du poteau, et toute l'échelle un peu selon sa Précision (`SNIPER`)
  const sn = s.p.sniper || 0, a0 = s.p.adresse || 0, adresse = a0 < 0 ? SNIPER.bas * a0 : a0;
  // ton manche vise plus tôt (`zoneToi`), sauf juste après une feinte : il est encore penché du côté où le gardien vient de glisser
  const toi = tienne(etat, s) && etat.t - s.feinteT > VISEE.apresFeinte;
  if (Math.abs(travers) >= (toi ? VISEE.zoneToi : VISEE.zone)) y = Math.sign(travers) * (FILET.large / 2 - VISEE.coin + SNIPER.coin * sn + SNIPER.penteCoin * adresse);
  else {
    // Au neutre : le milieu du côté que le gardien ouvre le plus, vu de la lame (sans gardien, le poteau d'en face).
    const Gd = etat.gardiens.find(g => g.sens === sg && !g.retire);
    const cote = Gd ? coteOuvert(Gd, lm.x, lm.y, xb) : -Math.sign(lm.y || 1);
    y = cote * FILET.large / 2 * (VISEE.ouvert + SNIPER.ouvert * sn + SNIPER.pente * adresse);
  }
  return Math.atan2(y - lm.y, xb - lm.x);
}
/*
 * LA VISÉE LÉGÈREMENT ASSISTÉE (JP, 18 déc. 2026 : *refaire physique avec léger autoaim à la nhl (genre, tu choisis coin à peu
 * près, selon tir du joueur) et passes*). Dans la zone d'attaque, le bâton ne vise plus au centimètre : trois zones larges.
 * Penché de `zone` ou plus en travers de la ligne du filet, ce coin, à `coin` m en dedans du poteau ; au neutre, le milieu
 * (`ouvert` de la demi-largeur) du côté que le gardien ouvre. Où la rondelle va vraiment autour, c'est le tir du joueur :
 * elle s'étale de `etale` m (un écart-type, à la ligne des buts) fois le carré de sa précision (de sa cote Tir : 0,36 pour un
 * 20, 1 pour un 10, 1,54 pour un 4), plus `charge` de ça au frappé chargé ; le poignet est le plus juste. Hors de la zone,
 * le tir part où pointe le bâton, à l'écart d'avant (`BATON.ecart`).
 */
// `coin` 0,2 m en dedans du poteau (0,3 avant le filet agrandi du 20 déc. 2026 : avec un gardien plus large, le tireur d'élite ne
// marquait plus que 34 coins sur 100 au lieu de 48 ; à 0,2, 56, et les tireurs de 10 et de 4 gardent leur rang).
// `zone` 0,85 (58° de travers ; 0,35, 20°, avant le 21 déc. 2026, JP : *les échappées et shootout, c'est pas scorable*, la cible
// « environ 1 sur 3 » pour une bonne feinte) : le pouce qui feinte d'un côté puis revient tire le manche encore penché, et à 0,35
// ce manche visait le coin où le gardien venait de glisser (9 buts sur 100 contre un gardien moyen) ; au neutre élargi, le côté
// qu'il ouvre (36). Le coin voulu se vise le manche franchement de côté. Le joueur que tu tiens, dès `zoneToi` (30° de travers ; JP, 24 déc.
// 2026 : *joystick gauche vise plus* : le pouce qui patine en diagonale ne choisissait rien), sauf `apresFeinte` s après une feinte.
// `etale` 0,1, `plancher` 0,55 et `charge` 0,6 (0,2, aucun et 0,5 jusqu'au 23 déc. 2026, JP : *ça tire hors but souvent* : un tireur de 10 sortait 10 à
// 17 % de ses tirs du cadre, un 4 jusqu'à 26 % ; le coin à 0,2 m ne laissait que 0,16 m avant le poteau, la rondelle comptée ;
// docs/decisions.md). Le classement par cote tient : l'écart suit le cube de la précision (`plancher` au moins).
export const VISEE = { zone: 0.85, zoneToi: 0.5, apresFeinte: 1, coin: 0.2, ouvert: 0.5, etale: 0.11, plancher: 0.5, charge: 0.6 };   // `plancher` : essayé à 0,45 le 23 déc. 2026 (le sniper), les buts montaient à 3,55 par club et le grand tireur ratait autant qu'un 10   // `etale` : 4 % de la largeur du filet pour un Tir de 20, 17 % pour un 4 (NHL 94, mesuré : 5 à 18 %)
/*
 * LA HAUTEUR SE CHOISIT (JP, 23 déc. 2026 : *faut plus de façon de tirer vers le but* ; choix de l'assistant, délégué par JP).
 * Dans leur zone, le tir vise une hauteur à la ligne des buts, sans nouveau bouton : l'instantané (`SNAP`) au ras de la glace : il part à `BATON.hauteurMin` m/s, retombe vite et glisse (visé à 3 cm du sol à la ligne
 * des buts, il montait en arc jusqu'à 0,3 m à mi-chemin et frappait le bâton de l'écran une fois sur deux) ; le poignet et le frappé, en haut (`haut` m, sous la barre
 * de 1,83 m) ; sur réception, le bouton tenu quand la passe arrive, en haut, tapé juste avant, en bas. L'entrée peut le dire
 * (`e.haut`, l'IA). Autour, la cote Tir l'étale (`ecart` m fois le carré de sa précision, plus au frappé chargé) : par-dessus
 * la barre, ça arrive, plus à un 4 qu'à un 20. Le gardien tombe en papillon devant un tir bas qu'il voit venir de près : le
 * haut le bat (`GARDIEN.papillon.trou`). Le bas bat le gardien encore debout : masqué par un écran, ou pas encore au sol
 * (`papillon.descente`), il ne couvre sous `papillon.haut` m que `papillon.basDebout` de sa largeur ; et celui qui glisse de côté
 * (`trous.basGlisse`). Mesuré le 23 déc. 2026 (scripts/mesure_tirs.mjs, Tir 10, avant le dernier réglage du coin) : à travers
 * l'écran, 22 % de buts en bas contre 2 % en haut ; sur le retour, 71 % en bas, 100 % en haut.
 * Hors de leur zone, la montée d'avant (`BATON.hauteurMin`, `hauteurMax`).
 *
 * NEUF ZONES (JP, 25 déc. 2026 : *la puck devrait monter si top corner, 4 coins* ; *neuf zones possibles de tir*). Le joueur que tu
 * tiens choisit sa case du filet, trois colonnes sur trois hauteurs, de son seul bâton (`zoneDuTir`) : en travers, la colonne
 * (`VISEE.zoneToi`) ; poussé vers le filet de `seuil` ou plus, le haut ; ramené vers toi d'autant, le ras de la glace ; entre les deux ou
 * au neutre, à `milieu` m. Les quatre coins sont les quatre diagonales. L'IA garde sa hauteur à elle (`e.haut`).
 */
export const HAUTEUR = { haut: 1.45, milieu: 1, seuil: 0.3, ecart: 0.15 };   // haut 1,45 m : l'écart d'un 4 passe par-dessus la barre plus souvent que celui d'un 10
const HAUTEURS = [false, 'milieu', true];
/* La case du filet que vise le bâton de `s` : { col, rang }, −1, 0 ou 1 (`col` le côté en y, `rang` du ras au haut) ; null, ce n'est pas le joueur qu'on tient. */
function zoneDuTir(etat, s, baton) {
  if (!tienne(etat, s)) return null;
  if (!baton) return { col: 0, rang: 0 };
  const lm = lame(s), sg = etat.equipes[s.equipe].attaque, dx = sg * LIGNE_BUT - lm.x, d = hyp(dx, lm.y) || 1e-9;
  const travers = sg * (baton.x * lm.y + baton.y * dx) / d, vers = (baton.x * dx - baton.y * lm.y) / d;
  const col = Math.abs(travers) < (etat.t - s.feinteT > VISEE.apresFeinte ? VISEE.zoneToi : VISEE.zone) ? 0 : Math.sign(travers);
  return { col, rang: Math.abs(vers) < HAUTEUR.seuil ? 0 : Math.sign(vers) };
}
/* La hauteur qu'il demande au tir : celle de sa case ; sans case (l'IA), `sinon`. */
const hauteurDuTir = (etat, s, e, sinon) => {
  const z = zoneDuTir(etat, s, hyp(e.x || 0, e.y || 0) > 0.1 ? e : null);
  return e.haut ?? (z ? HAUTEURS[z.rang + 1] : sinon);
};
function monteeVoulue(etat, s, ang, v, haut, facteur) {
  const lm = lame(s), sg = etat.equipes[s.equipe].attaque, xb = sg * LIGNE_BUT, c = Math.cos(ang) * sg;
  if (lm.x * sg <= BLEUE || c <= 0.05) return null;
  if (!haut) return Math.max(0, BATON.hauteurMin + gauss(etat.de) * BATON.ecartHauteur);
  const t = Math.max(0.05, (xb - lm.x) * sg / (v * c));
  const z = Math.max(0, (haut === 'milieu' ? HAUTEUR.milieu : HAUTEUR.haut + SNIPER.haut * (s.p.sniper || 0)) + gauss(etat.de) * HAUTEUR.ecart * s.p.precision ** 2 * facteur);
  return clamp((z - 0.02 + G / 2 * t * t) / t, 0, 9);
}
/* L'écart, en angle, d'un tir de `s` qui vise `ang` : `facteur` fois l'étalement de son tir (`VISEE`) à la ligne des buts. */
function ecartDuTir(etat, s, ang, facteur) {
  const lm = lame(s), sg = etat.equipes[s.equipe].attaque, xb = sg * LIGNE_BUT;
  if (lm.x * sg <= BLEUE || (xb - lm.x) * sg <= 0.5 || auContour(lm, sg)) return BATON.ecart * facteur * s.p.precision;
  const d = (xb - lm.x) / Math.cos(ang) * sg;
  return VISEE.etale * Math.max(VISEE.plancher, s.p.precision ** 3) * facteur / pointe(s) ** 2 / Math.max(1, Math.abs(d));   // le cube, le meilleur tireur gardant `plancher` (le carré jusqu'au 23 déc. 2026 ; sans écart du tout, un 20 tirait pile au coin, où le gardien l'atteint) : moins d'écart pour tous, l'écart entre les cotes reste net
}

/*
 * OÙ LE TIR VA PARTIR (JP, 24 déc. 2026 : *montrer où ça va tirer quand position de tir*) : la visée même du tir (`viseeAssistee`),
 * `baton` la direction tenue, `part` la charge. { x, y } à la ligne des buts, `large` l'écart-type en mètres ; null hors de position
 * (pas la rondelle, hors de leur zone, derrière ou au ras du filet). `z` la hauteur visée et `zone` la case (`zoneDuTir`).
 */
const MIRE = { bas: 0.7 };
export function cibleDuTir(etat, s, baton, part = 0) {
  const lm = lame(s), sg = etat.equipes[s.equipe].attaque, xb = sg * LIGNE_BUT;
  if (etat.rondelle.porteur !== s.id || lm.x * sg <= BLEUE || (xb - lm.x) * sg <= 0.5 || auContour(lm, sg)) return null;
  const tenu = baton && hyp(baton.x, baton.y) > 0.1 ? baton : null, zone = zoneDuTir(etat, s, tenu), rang = zone ? zone.rang : 1;
  const ang = viseeAssistee(etat, s, s.cap, tenu), long = (xb - lm.x) / Math.cos(ang) * sg;
  const facteur = (part < POIGNET.a ? POIGNET.ecart : 1 + VISEE.charge * part) * (auRevers(s, ang) ? REVERS.ecart : 1);
  const y = lm.y + Math.tan(ang) * (xb - lm.x);
  // le premier adversaire dont le corps ferme la ligne, tant que le tir est encore bas (`MIRE.bas`, part du chemin)
  let bloque = null, tb = MIRE.bas;
  for (const o of etat.patineurs) {
    if (!o.surGlace || o.equipe === s.equipe) continue;
    const { t, ecart } = surLaLigne(o.x, o.y, lm.x, lm.y, xb, y);
    if (t > 0 && t < tb && ecart < o.rayon * couvre(o)) { tb = t; bloque = { x: lm.x + (xb - lm.x) * t, y: lm.y + (y - lm.y) * t }; }
  }
  return { x: xb, y, z: rang < 0 ? 0.1 : rang ? HAUTEUR.haut : HAUTEUR.milieu, zone, bloque, large: ecartDuTir(etat, s, ang, facteur) / formeDe(s) ** FORME.precision * long };
}
/* Le côté du filet (−1, +1) que le gardien `Gd` ouvre, vu de (`x`, `y`) vers le centre du filet, en `xb` : celui qu'il ne couvre pas. */
export function coteOuvert(Gd, x, y, xb) {
  const yl = y + (Gd.x - x) * (0 - y) / ((xb - x) || 1e-9);
  return Gd.y > yl ? -1 : 1;
}
/* Un lancer : la rondelle part de la lame, dans la visée, à la vitesse dite plus une part de l'élan du corps. */
/* `loin` : les mètres jusqu'à ce qu'il vise ; sinon, la ligne de but au bout de la visée. */
function lancer(etat, s, vise, v, ecart, elan, montee = 0, loin = null) {
  const R = etat.rondelle;
  const f = formeDe(s);   // fatigué, il lance moins fort et moins juste (`FORME`)
  const voulu = vise + gauss(etat.de) * ecart / f ** FORME.precision;
  const lm = lame(s);
  // ELLE PART D'OÙ ELLE EST, vers le même but : la lame la ramenait d'un coup, de 60 cm en moyenne, de deux mètres au pire. Elle n'y
  // est balayée que de `BATON.balaye` m, moins que ce qu'un tir parcourt en une image (0,45 m) : l'œil ne voit pas de saut
  const traine = hyp(lm.x - R.x, lm.y - R.y), pris = traine > 0 ? Math.min(1, BATON.balaye / traine) : 0;
  R.x += (lm.x - R.x) * pris; R.y += (lm.y - R.y) * pris;
  loin ??= Math.cos(voulu) * (etat.equipes[s.equipe]?.attaque || 1) > 0.2 ? clamp((LIGNE_BUT - lm.x * (etat.equipes[s.equipe]?.attaque || 1)) / Math.abs(Math.cos(voulu)), 3, 40) : 12;
  const dx = lm.x + Math.cos(voulu) * loin - R.x, dy = lm.y + Math.sin(voulu) * loin - R.y, ang = Math.atan2(dy, dx);
  const long = s.vx * Math.cos(ang) + s.vy * Math.sin(ang);
  // balayée de plus loin que la lame, elle arrive au même instant : plus long le balayage, plus vite elle part
  const vt = (v * f ** FORME.tir + Math.max(0, long) * elan) * clamp(hyp(dx, dy) / loin, 0.9, 1.15);
  R.vx = Math.cos(ang) * vt; R.vy = Math.sin(ang) * vt;
  R.z = montee > 0 ? 0.02 : 0; R.vz = Math.max(0, montee);
  R.porteur = null;
  R.passeDe = null; R.passeVers = null; R.duels = null; R.passeVive = false; R.passeLente = 0;
  s.lachee = BATON.lachee;
  s.charge = 0;
  toucher(etat, s, true);
}

/*
 * LA PASSE À UN COÉQUIPIER : celui que le bâton pointe (à `PASSE.pointe` rad près), sinon le mieux placé (ouvert, proche,
 * pas trop loin du bâton), à qui l'on mène la rondelle là où il sera ; la vitesse monte avec la distance ; l'écart suit
 * le Jeu du passeur. Elle ne part dans le vide que s'il n'y a aucun coéquipier debout. Le receveur prend le contrôle.
 */
/** À qui la passe irait, et si la ligne est barrée : ce que l'écran montre avant l'appui. */
const PASSE_VISEE = 2.5;   // le prix d'un radian d'écart entre la poussée du bâton et le receveur : à 15°, un coéquipier perd ce que la couverture coûte
/*
 * LA PASSE PAR LA BANDE, VOULUE (7 nov. 2026) : le bâton pointé vers la bande, là où la rondelle, rebondie, trouvera un
 * coéquipier. La bande rend `RONDELLE.bande` de la vitesse en travers : le point visé est le reflet du receveur dans la
 * bande, à sa distance d'elle divisée par ce rendu (`miroirDeBande`). Seulement sur la bande droite (hors des coins), le
 * bâton tenu ; elle vaut `BANDE_PASSE.prix` de moins qu'une passe directe : celui que le bâton pointe droit la reçoit d'abord.
 */
const BANDE_PASSE = { prix: 0.4, couvre: 1.3, fort: 1.3 };
// marge : m en deçà de leur bleue, là où la passe menée s'arrête quand le receveur y serait avant elle (0,1 jusqu'au 22 déc. 2026 :
// lancé, il passait la ligne avant elle, 10 % de tes passes d'entrée sifflées hors-jeu, check_passe)
const ENTREE = { marge: 1 };     // `fort` : par la bande, la passe part plus fort (la bande ne rend que 35 % depuis le 16 déc. 2026)
export function miroirDeBande(x0, y0, m, b) {
  const ym = b + Math.sign(b) * Math.abs(b - m.y) / RONDELLE.bande;
  const xh = x0 + (m.x - x0) * (b - y0) / ((ym - y0) || 1e-9);
  return { x: m.x, y: ym, xh, ok: Math.abs(xh) < L / 2 - COIN && Math.sign(b - y0) === Math.sign(b) && Math.sign(b - m.y) === Math.sign(b) };
}
const couvertSur = (etat, eq, x0, y0, x1, y1) => {
  let n = 0;
  for (const o of etat.patineurs) {
    if (!o.surGlace || o.equipe === eq) continue;
    const { t, ecart } = surLaLigne(o.x, o.y, x0, y0, x1, y1);
    if (t >= 0.1 && t <= 1 && ecart < BANDE_PASSE.couvre) n++;
  }
  return n;
};
export function receveurDePasse(etat, s, baton) {
  const lm = lame(s);
  const ang0 = baton ? Math.atan2(baton.y, baton.x) : s.cap;
  let meilleur = null, score = -Infinity, barree = false, bande = 0;
  for (const m of etat.patineurs) {
    if (!m.surGlace || m.equipe !== s.equipe || m.id === s.id || m.auSol > 0) continue;
    // la passe directe, puis, le bâton tenu, ses deux reflets dans les bandes
    for (const b of baton ? [0, W / 2 - RONDELLE.rayon, -(W / 2 - RONDELLE.rayon)] : [0]) {
      const P = b ? miroirDeBande(lm.x, lm.y, m, b) : { x: m.x, y: m.y, ok: true };
      if (!P.ok) continue;
      const dx = P.x - lm.x, dy = P.y - lm.y, d = hyp(dx, dy) || 1e-9;
      const ecartAng = Math.abs(plier(Math.atan2(dy, dx) - ang0));
      // LE BÂTON NE JETTE PLUS LA RONDELLE (JP, 17 déc. 2026 : *je réussis beaucoup moins de passes que ça* ; au doigt, le bâton
      // est là où l'on patine : une passe sur trois partait dans le vide, personne dans son cône de 70°). Pointé à moins de
      // `PASSE.pointe` rad d'un coéquipier, le bâton décide, comme avant ; sinon elle va au mieux placé, où qu'il soit.
      const pointe = baton && ecartAng <= PASSE.pointe;
      if (b && !pointe) continue;
      if (!baton && ecartAng > 1.9) continue;
      // Une passe couverte (un adversaire près de la ligne) vaut moins.
      const couvert = b ? couvertSur(etat, s.equipe, lm.x, lm.y, P.xh, b) + couvertSur(etat, s.equipe, P.xh, b, m.x, m.y) : couvertSur(etat, s.equipe, lm.x, lm.y, m.x, m.y);
      // LA DIRECTION D'ABORD (JP, 1er nov. 2026 : *privilégier la passe si un joueur est dans la direction*) : celui que
      // le bâton pointe la reçoit, même couvert (elle se soulève alors) ; un autre ne la prend qu'à quelques degrés de lui.
      // LE BÂTON TENU DÉCIDE (JP, 16 déc. 2026, sur carte : *passe plus sûre* ; 14 passes sur 100 partaient à un autre que
      // le joueur pointé) : celui que le bâton pointe au plus près la reçoit, couvert ou loin ; sans bâton, le mieux placé.
      const sc = pointe ? 10 - ecartAng - d / 200 - (b ? BANDE_PASSE.prix : 0) : Math.cos(ecartAng) * 2 - ecartAng * (baton ? PASSE.detour : PASSE_VISEE) - d / 25 - couvert * (baton ? PASSE.couvert : 0.5);
      if (sc > score) { score = sc; meilleur = m; barree = !b && couvert > 0; bande = b; }
    }
  }
  return { vers: meilleur, barree, bande };
}
function passer(etat, s, baton, vise, ev) {
  const R = etat.rondelle;
  const lm = lame(s);
  const { vers: meilleur, barree, bande } = receveurDePasse(etat, s, baton);
  if (!meilleur) {
    lancer(etat, s, vise, BATON.passe, BATON.ecart * 0.6 * s.p.passe, 1);
    ev.push({ type: 'passe', qui: s.id, vers: null });
    return;
  }
  // La passe menée : sur SA PALETTE, là où elle sera quand la rondelle arrivera (JP, 22 déc. 2026 : *dans le dos du joueur*).
  // Avant : vers son corps, un mètre derrière la lame, menée à 80 % de sa course - elle arrivait derrière lui. Le temps de vol
  // est celui de la rondelle qui ralentit (`RONDELLE.frottement`).
  // Par la bande, on vise son reflet (`miroirDeBande`), et la route est plus longue.
  const viser = (x, y) => (bande ? miroirDeBande(lm.x, lm.y, { x, y }, bande) : { x, y });
  // La tienne seulement (toi qui passes) : l'IA mène comme avant, vers son corps à 80 % (`toi`).
  const toi = etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id;
  const pal = toi ? lameAuRepos(meilleur) : { x: meilleur.x, y: meilleur.y }, frein = RONDELLE.frottement * G, mene = toi ? 1 : 0.8;
  // le vol : elle part à `v` et ralentit
  const vol = (d, v) => { if (!toi) return d / v; return v * v > 2 * frein * d ? (v - Math.sqrt(v * v - 2 * frein * d)) / frein : d / v; };
  let P = viser(pal.x, pal.y), d = hyp(P.x - lm.x, P.y - lm.y);
  let v = clamp(BATON.passe + (d - 8) * BATON.passeLoin, BATON.passe * 0.8, BATON.passeMax);
  let tx = P.x, ty = P.y;
  for (let k = 0; k < (toi ? 3 : 2); k++) {
    const t = vol(d, v);
    // L'ENTRÉE DE ZONE (JP, 22 déc. 2026 : *passer en zone offensive réussi jamais*) : la rondelle hors de leur zone, le receveur
    // dehors, la passe ne le mène pas au-delà de leur bleue (il y serait avant elle : hors-jeu) ; elle arrive sur la ligne, il la
    // prend en entrant (l'IA s'y retient, `retenir` ; toi, `entreesDe`)
    const aa = etat.equipes[s.equipe].attaque;
    let px = pal.x + meilleur.vx * t * mene;
    if (toi && etat.regles?.horsjeu && lm.x * aa < BLEUE && meilleur.x * aa < BLEUE && px * aa > BLEUE - ENTREE.marge) px = aa * Math.max(lm.x * aa, BLEUE - ENTREE.marge);
    P = viser(px, pal.y + meilleur.vy * t * mene); tx = P.x; ty = P.y;
    d = hyp(tx - lm.x, ty - lm.y);
    v = clamp(BATON.passe + (d - 8) * BATON.passeLoin, BATON.passe * 0.8, BATON.passeMax);
  }
  // PAS À TRAVERS LUI (la tienne) : sa palette est un mètre devant lui, dans l'axe. Quand il s'éloigne de toi (dans ton sens, ou
  // en diagonale), la ligne droite vers elle traverse son corps : la rondelle frappait son dos ou ses patins. On rejoue le vol
  // (la rondelle qui ralentit, lui sur sa course) et l'on prend, du plus près de sa palette au plus loin, le premier point qu'elle
  // atteint sans le toucher en route : plus devant lui (il patine dessus), ou de côté, celui de son coup droit d'abord.
  if (toi) {
    const vm0 = hyp(meilleur.vx, meilleur.vy), cu = vm0 > 1 ? meilleur.vx / vm0 : Math.cos(meilleur.cap), su = vm0 > 1 ? meilleur.vy / vm0 : Math.sin(meilleur.cap);
    const libre = meilleur.rayon + RONDELLE.rayon + PASSE.corps, main = meilleur.p.main || -1;
    const touche = (x, y) => {
      const dd = hyp(x - lm.x, y - lm.y) || 1, vv = clamp(BATON.passe + (dd - 8) * BATON.passeLoin, BATON.passe * 0.8, BATON.passeMax), tt = vol(dd, vv);
      const u = vv;
      let ax = lm.x - meilleur.x, ay = lm.y - meilleur.y;
      for (let q = 1; q <= 12; q++) {
        const tau = tt * q / 12, sd = Math.min(dd, u * tau - frein * tau * tau / 2);
        const bx = lm.x + (x - lm.x) / dd * sd - meilleur.x - meilleur.vx * tau, by = lm.y + (y - lm.y) / dd * sd - meilleur.y - meilleur.vy * tau;
        // au plus près de son corps entre les deux instants (la rondelle relative à lui, en ligne droite)
        const sx = bx - ax, sy = by - ay, k = clamp(-(ax * sx + ay * sy) / (sx * sx + sy * sy || 1), 0, 1);
        if (hyp(ax + sx * k, ay + sy * k) < libre) return true;
        ax = bx; ay = by;
      }
      return false;
    };
    if (touche(tx, ty)) {
      // l'entree de zone : pas au-dela de leur bleue (ENTREE), ou le pas de cote le menerait hors-jeu
      const aa = etat.equipes[s.equipe].attaque, ligne = etat.regles?.horsjeu && lm.x * aa < BLEUE && meilleur.x * aa < BLEUE ? BLEUE - ENTREE.marge : Infinity;
      let mieux = null;
      for (const av of PASSE.devants) for (const lat of PASSE.cotes) for (const sg of [main, -main]) {
        if (lat === 0 && sg !== main) continue;
        // devant lui (`av`) et de côté (`lat`), en repère de sa course
        const x = tx + cu * av - su * lat * sg, y = ty + su * av + cu * lat * sg, cout = hyp(av, lat) + (sg !== main ? 0.3 : 0);
        if ((!mieux || cout < mieux.cout) && (x * aa <= ligne || x * aa <= tx * aa) && !touche(x, y)) mieux = { x, y, cout };
      }
      if (mieux) { tx = mieux.x; ty = mieux.y; d = hyp(tx - lm.x, ty - lm.y); v = clamp(BATON.passe + (d - 8) * BATON.passeLoin, BATON.passe * 0.8, BATON.passeMax); }
    }
  }
  // L'ARRIVÉE (`PASSE.etale`) : devant ou derrière le receveur qui patine, de côté s'il attend ; du revers, plus encore.
  const vm = hyp(meilleur.vx, meilleur.vy), ld = hyp(tx - lm.x, ty - lm.y) || 1;
  const ux = vm > 1 ? meilleur.vx / vm : -(ty - lm.y) / ld, uy = vm > 1 ? meilleur.vy / vm : (tx - lm.x) / ld;
  const rv0 = auRevers(s, Math.atan2(ty - lm.y, tx - lm.x)), ecart = gauss(etat.de) * PASSE.etale * s.p.passe ** 2 * (rv0 ? REVERS.ecartPasse : 1) / formeDe(s) ** FORME.precision;
  tx += ux * ecart; ty += uy * ecart;
  // La ligne barrée par un bâton : la passe soulevée passe par-dessus et retombe. Du revers, elle part moins fort.
  const ang = Math.atan2(ty - lm.y, tx - lm.x), revers = auRevers(s, ang);
  if (bande) v = Math.min(BATON.passeMax, v * BANDE_PASSE.fort);
  lancer(etat, s, ang, v * (revers ? REVERS.passe : 1), 0, 0.5, barree ? BATON.soulevee : 0, hyp(tx - lm.x, ty - lm.y));
  R.passeDe = s.id; R.passeVers = meilleur.id; R.passeToi = toi ? s.id : null;
  // TU JOUES LE RECEVEUR dès que la passe part (JP, 18 déc. 2026 : *comme NHL 94*) : le tir tenu avant qu'elle arrive,
  // c'est le tir sur réception. Le bouton de la passe encore tenu ne redemande pas un changement.
  if (etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id) {
    etat.controles[s.equipe] = meilleur.id; (etat.receveurAu ||= {})[s.equipe] = etat.tic;
    (etat.batonDePasse ||= {})[s.equipe] = baton ? { x: baton.x, y: baton.y } : null;
    ev.push({ type: 'changement', qui: meilleur.id, equipe: s.equipe, passe: true });
  }
  ev.push({ type: 'passe', qui: s.id, vers: meilleur.id, soulevee: barree, revers, bande: !!bande });
}
/*
 * LE CONTRÔLE SUIT LA PASSE (18 déc. 2026). Mesuré : 0,15 s après ta passe, tu tenais encore le passeur 94 fois sur 100,
 * le receveur 2 fois ; le tir sur réception t'était donc fermé (le bouton allait au passeur, qui harponnait dans le
 * vide). Dès que la passe part, tu tiens celui qu'elle vise. Tant qu'elle roule vers lui (`recoitUnePasse`), ses jambes
 * vont la chercher toutes seules (le même bâton que l'IA) et tes boutons comptent : le tir tenu ou tapé part sur
 * réception, la passe tapée repart aussitôt (le une-deux), visés par ton bâton. Reçue ou ratée, il est tout à toi.
 */
function suivreLaPasse(etat, de, vers, ev) {
  const eq = de.equipe;
  if (!etat.humains.includes(eq) || etat.controles[eq] !== de.id) return;
  etat.controles[eq] = vers.id;
  ev.push({ type: 'changement', qui: vers.id, equipe: eq, passe: true });
}
const PASSE_EN_ROUTE = 3;   // m/s : plus lente, ce n'est plus une passe qui arrive, c'est une rondelle libre
export function recoitUnePasse(etat, s) {
  const R = etat.rondelle;
  return !R.porteur && R.passeVers === s.id && hyp(R.vx, R.vy) > PASSE_EN_ROUTE && (s.x - R.x) * R.vx + (s.y - R.y) * R.vy > 0;
}
/* Le coéquipier qui suit le porteur : derrière lui, assez près, lancé dans son sens (`LAISSEE`). */
function suiveur(etat, s) {
  let mieux = null, dm = LAISSEE.portee;
  for (const m of etat.patineurs) {
    if (!m.surGlace || m.equipe !== s.equipe || m === s || m.auSol > 0) continue;
    const dx = m.x - s.x, dy = m.y - s.y, d = hyp(dx, dy);
    const suit = m.vx * Math.cos(s.cap) + m.vy * Math.sin(s.cap);
    if (d < dm && suit >= LAISSEE.suit && Math.abs(plier(Math.atan2(dy, dx) - s.cap - Math.PI)) < LAISSEE.cone) { dm = d; mieux = m; }
  }
  return mieux;
}
/* LA PASSE LAISSÉE : la rondelle laissée derrière soi, presque morte, au coéquipier qui suit ; le porteur passe par-dessus. */
function laisser(etat, s, m, ev) {
  const R = etat.rondelle, lm = lame(s);
  lancer(etat, s, Math.atan2(m.y - lm.y, m.x - lm.x), LAISSEE.vitesse, BATON.ecart * s.p.passe, 0, 0, hyp(m.x - lm.x, m.y - lm.y));
  R.passeDe = s.id; R.passeVers = m.id;
  s.lachee = LAISSEE.lachee;   // il patine par-dessus sans la reprendre
  ev.push({ type: 'passe', qui: s.id, vers: m.id, laissee: true });
  suivreLaPasse(etat, s, m, ev);
}

/* ---------- le gardien ---------- */
/*
 * LE GARDIEN voit la rondelle avec `reaction` de retard et la suit comme un filtre (`suivi`) : au centre tant qu'elle est
 * dans l'axe, ailleurs une part de la ligne rondelle-filet (`angle`), d'autant plus sorti qu'elle est loin, plus encore
 * devant un porteur seul (`defi`) ; collé au poteau quand elle est derrière lui. Un tir qui vient, il n'y glisse que
 * lentement (`surTir`) : c'est sa place au départ du tir qui décide, sinon le plongeon ; un tir bas de près le met au
 * sol en papillon. Ce qui passe quand même : `trous`, un dé par tir.
 */
function gardien(etat, Gd, ev) {
  const R = etat.rondelle, s = Gd.sens;
  if (Gd.retire) return;   // au banc : le filet est désert
  Gd.masque = masque(etat, Gd);
  const n = Math.round((Gd.p.reaction + (Gd.masque ? GARDIEN.ecran : 0)) / PAS);
  // `mains` : la vitesse de côté que les mains du porteur donnent à la rondelle (sa lame, le pas de la feinte ; `manier`, `GARDIEN.poussee`)
  const porteurVu = R.porteur ? parId(etat, R.porteur) : null;
  const vueDuJour = { x: R.x, y: R.y, vx: R.vx, vy: R.vy, libre: !R.porteur, mains: porteurVu ? porteurVu.mains || 0 : 0 };
  // Masqué, il garde la dernière image vue (la mémoire s'allonge par le bout le plus vieux) ; démasqué, il la retrouve
  // à double vitesse, pas d'un coup : il lui faut le temps de la retrouver.
  while (Gd.memoire.length < n) Gd.memoire.unshift(Gd.memoire[0] || vueDuJour);
  if (Gd.memoire.length > n) Gd.memoire.shift();
  Gd.memoire.push(vueDuJour);
  Gd.memoire.shift();
  const vu = Gd.memoire[0];
  let cible;
  const xb = s * LIGNE_BUT;
  // LE PLONGEON (`PLONGEON`) : en l'air, puis couché ; il ne se commande plus, il glisse.
  if (Gd.plonge > 0) { Gd.plonge -= PAS; if (Gd.plonge <= 0) Gd.auSol = PLONGEON.sol; }
  else if (Gd.auSol > 0) Gd.auSol -= PAS;
  const plonge = Gd.plonge > 0 || Gd.auSol > 0;
  if (Gd.papillon > 0) Gd.papillon -= PAS;
  const tirAdverse = R.dernier && R.dernier.tir && R.dernier.equipe !== Gd.equipe;   // un tir, pas une passe qui traverse
  // LE PAPILLON (`GARDIEN.papillon`) : un tir bas qu'il voit venir de près, ou sa traversée du demi-cercle, le met au sol.
  const P = GARDIEN.papillon;
  const tArr = vu.vx * s > 8 ? (Gd.x - vu.x) / vu.vx : 0, zArr = R.z + R.vz * tArr - G / 2 * tArr * tArr;   // la hauteur où il arrivera
  if (!plonge && !etat.arret && ((tirAdverse && vu.libre && vu.vx * s > 8 && zArr < P.haut && Math.abs(Gd.x - vu.x) < P.pres) || (R.passeVers && !R.porteur && Math.abs(Gd.vy) > P.glisse))) {
    if (!(Gd.papillon > 0)) { ev.push({ type: 'papillon', equipe: Gd.equipe }); Gd.papillonT = etat.t; }
    Gd.papillon = P.duree;
  }
  if (!plonge && !etat.arret && tirAdverse && vu.libre && vu.vx * s > 8 && vu.x * s < LIGNE_BUT) {
    const t = (Gd.x - vu.x) / vu.vx, y = vu.y + vu.vy * t, reste = t - Gd.p.reaction;
    const manque = Math.abs(y - Gd.y) - Gd.p.demi - Gd.p.vMax * GARDIEN.surTir * Math.max(0, reste);
    if (Math.abs(y) < FILET.large / 2 && reste > 0 && manque > 0 && manque < PLONGEON.portee) {
      Gd.plonge = PLONGEON.duree; Gd.plongeCote = Math.sign(y - Gd.y) || 1;
      Gd.vy = Gd.plongeCote * PLONGEON.elan; Gd.vx = 0;
      ev.push({ type: 'plongeon', equipe: Gd.equipe, cote: Gd.plongeCote * s });
    }
  }
  const xMin = LIGNE_BUT - 1.6, xMax = LIGNE_BUT - 0.15;   // en profondeur, côté centre
  const versMoi = vu.vx * s > 8 && vu.x * s < LIGNE_BUT;
  // LE GARDIEN JOUE LA RONDELLE (le lot 5, `GARDIEN.jouer`) : il y va, sa lame à `portee` d'elle, du côté d'où il vient.
  if (Gd.jouerRepos > 0) Gd.jouerRepos -= PAS;
  Gd.joue = Gd.jouerRepos <= 0 && !etat.arret && !(etat.match && etat.match.ronde) && vu.libre && aJouer(etat, Gd, vu);
  if (Gd.joue) {
    const dx = Gd.x - vu.x, dy = Gd.y - vu.y, d = hyp(dx, dy) || 1e-9;
    cible = { x: vu.x + dx / d * 0.5, y: vu.y + dy / d * 0.5 };
  } else if (vu.libre && versMoi) {
    const t = (Gd.x - vu.x) / vu.vx;
    cible = { x: Gd.x, y: clamp(vu.y + vu.vy * t, -1.1, 1.1) };
  } else if (vu.x * s > LIGNE_BUT) {
    cible = { x: s * xMax, y: Math.sign(vu.y || 1) * 0.75 };
  } else if (vu.libre && rondelleACouvrir(etat, Gd, vu)) {
    // LA RONDELLE LIBRE DANS SON DEMI-CERCLE, lente, et lui le premier dessus : il va la couvrir.
    if (R.dernier?.alignement && R.dernier.equipe !== Gd.equipe) R.dernier.annule = true;
    cible = { x: s * clamp(Math.abs(vu.x), xMin - 0.6, xMax), y: clamp(vu.y, -1.6, 1.6) };
  } else {
    cible = placeDevant(etat, Gd, vu, xMin, xMax);
  }
  // LA POUSSÉE (JP, 20 déc. 2026 : *oui*, `GARDIEN.poussee`) : la rondelle PORTÉE qu'il voit filer de côté EN TRAVERS DU
  // CORPS du porteur (ses mains : la lame qui part, le pas de côté Y ; pas le porteur qui patine de biais avec elle) plus
  // vite que `vite` m/s, à `pres` m de lui (mais pas sur ses jambières : à plus de `presMin` m), il pousse de ce côté le temps de `duree` s, sans pouvoir revenir ;
  // `repos` s avant la suivante. C'est le déplacement de la rondelle qui le lance, pas un geste : ramenée de l'autre côté
  // pendant qu'il pousse, elle trouve ce côté ouvert. Un grand gardien (sa cote Arrêts) ne mord qu'à un mouvement plus vif
  // (`vite` divisé par son engagement à la puissance `cote`) et pousse moins longtemps : contre lui, il faut la lame vive d'un manieur.
  const PO = GARDIEN.poussee;
  if (Gd.pousse > 0) Gd.pousse -= PAS;
  if (Gd.pousseRepos > 0) Gd.pousseRepos -= PAS;
  const engage = Gd.p.mord ?? 1;   // sa cote Arrêts : un grand gardien (moins de 1) ne mord qu'à un mouvement plus vif, et moins longtemps
  if (!plonge && !Gd.joue && !vu.libre && !(Gd.pousseRepos > 0) && Math.abs(vu.mains || 0) > PO.vite / engage ** PO.cote && Math.abs(vu.x - Gd.x) < PO.pres && hyp(vu.x - Gd.x, vu.y - Gd.y) > PO.presMin && vu.x * s < LIGNE_BUT) {
    // IL APPREND (`mord` ; JP, 27 déc. 2026 : *trop facile de déjouer en gauche-droite*) : il mord presque toujours au premier, de moins en moins
    // au même geste refait, jamais moins que `lit` ; il l'oublie de moitié toutes les `oublie` s.
    const lu = (Gd.feintesVues || 0) * 0.5 ** ((etat.t - (Gd.feinteVueT ?? etat.t)) / PO.oublie);
    Gd.feintesVues = lu + 1; Gd.feinteVueT = etat.t;
    const mord = etat.de() < Math.max(PO.lit, PO.mord * PO.apprend ** lu) * engage;
    Gd.pousse = mord ? PO.duree * engage ** PO.cote : 0; Gd.pousseCote = Math.sign(vu.mains); Gd.pousseRepos = Gd.pousse + PO.repos;
  }
  if (Gd.pousse > 0 && !plonge) cible = { x: cible.x, y: clamp(Gd.y + Gd.pousseCote * 2, -GARDIEN.angle.borne * FILET.large, GARDIEN.angle.borne * FILET.large) };
  // Entre devant et derrière son filet, il en fait le tour par le côté (le filet ne se traverse pas).
  const devant = x => x * s < LIGNE_BUT + FILET.profond / 2;
  if (devant(Gd.x) !== devant(cible.x) && Math.abs(Gd.y) < FILET.large / 2 + 0.45) cible = { x: s * (LIGNE_BUT + FILET.profond / 2), y: (Math.sign(Gd.y || cible.y) || 1) * (FILET.large / 2 + 0.7) };
  // IL SUIT EN FILTRE (NHL 94, mesuré : il part presque tout de suite, puis va d'autant plus vite qu'il est loin de sa place) :
  // sa vitesse visée est l'écart fois `suivi` (par seconde ; sa cote Arrêts la rend plus vive), qu'il prend à `accel` près.
  // Un va-et-vient lent de la rondelle, il le suit en entier ; un rapide, à peine : le côté quitté reste ouvert.
  const suivi = Gd.p.suivi ?? GARDIEN.suivi;
  let ax = ((cible.x - Gd.x) * suivi - Gd.vx) / PAS, ay = ((cible.y - Gd.y) * suivi - Gd.vy) / PAS;
  const a = hyp(ax, ay);
  if (a > GARDIEN.accel) { ax *= GARDIEN.accel / a; ay *= GARDIEN.accel / a; }
  if (plonge) { ax = -Gd.vx * (Gd.plonge > 0 ? 0 : PLONGEON.frein); ay = -Gd.vy * (Gd.plonge > 0 ? 0 : PLONGEON.frein); }   // en plongeon, il glisse
  Gd.vx += ax * PAS; Gd.vy += ay * PAS;
  // Une passe en route, il la suit moins vite qu'un porteur (`GARDIEN.surPasse`) : la transversale le prend à contre-pied.
  // Au sol (le papillon), il glisse moins vite (`GARDIEN.papillon.lent`).
  const v = hyp(Gd.vx, Gd.vy), vMax = plonge ? PLONGEON.elan : Gd.p.vMax * (R.passeVers && !R.porteur ? Gd.p.traverse ?? GARDIEN.surPasse : 1) * (Gd.papillon > 0 ? P.lent : 1) * (versMoi && tirAdverse ? GARDIEN.surTir : 1);
  if (v > vMax) { Gd.vx *= vMax / v; Gd.vy *= vMax / v; }
  Gd.x += Gd.vx * PAS; Gd.y += Gd.vy * PAS;
  // Sorti de son demi-cercle (derrière ou à côté du filet), le filet l'arrête comme un patineur.
  if (Gd.x * s > LIGNE_BUT - 0.1 || Math.abs(Gd.y) > FILET.large / 2) { Gd.rayon = 0.4; patineurContreFilet(Gd); }
  if (Gd.harponRepos > 0) Gd.harponRepos -= PAS;
  // LA RONDELLE PORTÉE DANS SES JAMBIÈRES (20 déc. 2026 : le porteur qui fonçait au filet sans tirer marquait 145 fois sur
  // 200, la rondelle passait à travers lui) : elle s'arrête contre lui, et il la couvre (le 20 déc. au soir : laissée libre à
  // ses pieds, il reculait dans son filet sans la geler, et le porteur la reprenait et la poussait dedans, 32 fois sur 200).
  if (R.porteur && !etat.arret && Gd.x * s < LIGNE_BUT && Math.abs(R.y - Gd.y) < Gd.p.demi + RONDELLE.rayon && Math.abs(R.x - Gd.x) < GARDIEN.profondeur + RONDELLE.rayon) {
    const p = parId(etat, R.porteur);
    if (p && p.equipe !== Gd.equipe) {
      R.porteur = null; p.lachee = BATON.lachee; R.vx = Gd.vx; R.vy = Gd.vy; R.x = Gd.x - s * (GARDIEN.profondeur + RONDELLE.rayon);
      ev.push({ type: 'jambieres', equipe: Gd.equipe, qui: p.id });
      geler(etat, Gd, ev);
      return;
    }
  }
  if (Gd.tient > 0) {   // elle est dans sa mitaine : hors de portée des lames
    if (etat.arret || R.porteur) { Gd.tient = 0; return; }
    Gd.tient -= PAS;
    Object.assign(R, { x: Gd.x - s * (GARDIEN.profondeur + RONDELLE.rayon), y: Gd.y, z: GARDIEN.relance.haut, vx: 0, vy: 0, vz: 0 });
    if (Gd.tient <= 0) { R.z = 0; donnerAuLibre(etat, Gd, ouvertAuGardien(etat, Gd) || ouvertAuGardien(etat, Gd, GARDIEN.relance.serre), ev); }
    return;
  }
  if (R.porteur && !etat.arret) { harponDuGardien(etat, Gd, ev); return; }
  if (R.porteur || etat.arret) return;
  if (Gd.joue && R.z < 0.3 && hyp(R.x - Gd.x, R.y - Gd.y) < GARDIEN.jouer.portee) { jouerLaRondelle(etat, Gd, ev); return; }
  const tendu = plonge || Gd.plonge > 0;   // tendu de tout son long, dès le pas où il se lance (un poignet de près arrivait à ce pas même, et le trouvait debout)
  const auSol = Gd.papillon > 0 && !(etat.t - (Gd.papillonT ?? -9) < GARDIEN.papillon.descente);   // encore en train de tomber : debout
  const dansY = Math.abs(R.y - Gd.y) < Gd.p.demi * (!tendu && !auSol && R.z < GARDIEN.papillon.haut ? GARDIEN.papillon.basDebout : 1) + (plonge && Math.sign(R.y - Gd.y) === Gd.plongeCote ? PLONGEON.portee : 0) + RONDELLE.rayon;
  const dansX = Math.abs(R.x - Gd.x) < GARDIEN.profondeur + RONDELLE.rayon;
  if (!(dansY && dansX) || R.z > FILET.haut || Gd.x * s > LIGNE_BUT) return;   // derrière sa ligne, il ne gèle rien
  const vr = hyp(R.vx, R.vy);
  if (vr < GARDIEN.lente && R.z < 0.3 && !tendu) { geler(etat, Gd, ev); return; }
  if (R.vx * s <= 0) return;
  // LES TROUS : le coin du haut (la mitaine, le bloqueur), entre les jambières, le corps — ce qui passe quand même.
  const dy = Math.abs(R.y - Gd.y);
  // Au sol (le papillon), le bas est fermé, le haut à côté de sa tête ouvert.
  const trou = tendu ? PLONGEON.trou : auSol ? (R.z > P.haut && dy > P.tete ? P.trou : GARDIEN.trous.corps)
    : R.z > 0.85 && dy > 0.35 ? GARDIEN.trous.haut : R.z < 0.2 && Math.abs(Gd.vy) > GARDIEN.trous.glisse ? GARDIEN.trous.basGlisse
    : R.z < 0.2 ? (dy < 0.18 ? GARDIEN.trous.cinq : GARDIEN.trous.bas) : GARDIEN.trous.corps;
  // Un dé par tir (18 déc. 2026) : un tir rapide reste deux ou trois pas devant lui, et le dé, retiré à chaque pas, ne
  // laissait passer qu'environ le cube du trou annoncé (4 % pour 35 %).
  if (R.dernier && Gd.trouPour === R.dernier) return;   // ce tir est déjà passé : il continue
  if (etat.de() < trou) { Gd.trouPour = R.dernier; return; }   // elle passe
  etat.compte.arrets++;
  // L'arrêt d'un tir au but : la rondelle venue de l'adversaire (pas d'un coéquipier), hors des tirs de barrage.
  const dT = R.dernier;
  if (dT?.alignement) dT.annule = true;
  if (!(dT && dT.equipe === Gd.equipe) && !(etat.match && etat.match.fusillade)) { Gd.arrets++; tirAuBut(etat, autre(Gd.equipe), dT && dT.id); }
  // Venue de côté, à sa hauteur, elle sautait de 60 cm devant lui ; tirée à ce pas même, à bout portant, la lame l'a déjà balayée
  const pousse = dT && dT.tir && etat.t - dT.t < 1.5 * PAS ? 0 : GARDIEN.repousse;
  R.x += clamp(Gd.x - s * (GARDIEN.profondeur + RONDELLE.rayon + 0.02) - R.x, -pousse, pousse);
  const part = partTouchee(Gd, R);
  if (!tendu && etat.de() < GARDIEN.gele[part]) {
    const M = etat.match;
    if (!M || M.ronde || M.enAttente || presseLeGardien(etat, Gd) || !ouvertAuGardien(etat, Gd)) geler(etat, Gd, ev, part);
    else { Gd.tient = GARDIEN.relance.tient; R.passeDe = null; R.passeVers = null; ev.push({ type: 'arret', gele: false, equipe: Gd.equipe, part }); }
  }
  else {
    // LE REBOND, selon ce qui l'arrête : le bouclier le pousse au coin, de son côté ; la jambière le rend dans l'enclave ; le tronc et la mitaine
    // qui l'échappe, au coin s'il contrôle (sa cote Arrêts), devant sinon.
    const cote = Math.sign(R.y - Gd.y) || (etat.de() < 0.5 ? -1 : 1);
    const controle = etat.de() < (Gd.p.controle ?? 0.5), auCoin = part === 'bouclier' || (controle && part !== 'jambiere');
    const th = auCoin ? GARDIEN.coin[0] + etat.de() * (GARDIEN.coin[1] - GARDIEN.coin[0]) : (etat.de() - 0.5) * 2 * (part === 'jambiere' ? GARDIEN.enclave : 0.7);
    const ang = s > 0 ? Math.PI - cote * th : cote * th;
    const vt = vr * GARDIEN.rebond * (!controle ? 1 : part === 'jambiere' ? GARDIEN.etouffe : 0.8);
    R.vx = Math.cos(ang) * vt; R.vy = Math.sin(ang) * vt; R.vz = 0.5; R.z = Math.min(R.z, 0.3);
    etat.retour = { t: etat.t, equipe: Gd.equipe };
    ev.push({ type: 'arret', gele: false, equipe: Gd.equipe, part, plongeon: tendu });
  }
}
/* La place du gardien devant son filet, la rondelle vue en `vu` devant lui : l'angle, la sortie, le défi (`GARDIEN`). */
function placeDevant(etat, Gd, vu, xMin, xMax) {
  const R = etat.rondelle, s = Gd.sens, xb = s * LIGNE_BUT;
  const cx = xb + s * 0.3, dx = vu.x - cx, dy = vu.y, d = hyp(dx, dy) || 1e-9;
  // LE DÉFI (`GARDIEN.defi`) : le porteur adverse seul devant lui, il sort plus loin, et recule avec lui.
  const p = R.porteur && !vu.libre ? parId(etat, R.porteur) : null;
  const seul = p && p.equipe !== Gd.equipe && !etat.patineurs.some(q => q.surGlace && q.equipe === Gd.equipe && q.auSol <= 0 && (q.x - p.x) * s > 0.5);
  const sortie = 0.3 + (seul ? Gd.p.defi ?? GARDIEN.defi.sortie : GARDIEN.sortie) * clamp(d / 12, 0.3, 1);
  // L'ANGLE (`GARDIEN.angle`) : la rondelle dans l'axe, à `mort` m près, il reste au centre ; au-delà, il ne prend qu'une
  // part de la ligne rondelle-filet (`loin` à 12 m, `pres` de tout près) : le tiers près des poteaux reste à battre. Il va
  // jusqu'à `borne` de la largeur du filet de côté, un rien au-delà du poteau, jamais plus.
  const A = GARDIEN.angle, part = Math.abs(vu.y) < A.mort ? 0 : A.pres + (A.loin - A.pres) * clamp(d / 12, 0, 1);
  return { x: s * clamp(Math.abs(cx + dx / d * sortie), xMin, xMax), y: clamp(dy / d * sortie * part, -A.borne * FILET.large, A.borne * FILET.large) };
}
/* LE TRAPÈZE (`GARDIEN.jouer.trapeze`) : devant sa ligne des buts, partout ; derrière, entre ses deux lignes, qui s'ouvrent vers la bande. */
function dansLeTrapeze(x, y, s) {
  const u = x * s - LIGNE_BUT;
  if (u <= 0) return true;
  const [a, b] = GARDIEN.jouer.trapeze;
  return Math.abs(y) <= a + (b - a) * Math.min(1, u / (L / 2 - LIGNE_BUT));
}
/* Le gardien va-t-il jouer la rondelle qu'il voit (`vu`) ? Lente, derrière sa ligne, dans le trapèze, et lui dessus le premier. */
function aJouer(etat, Gd, vu) {
  const J = GARDIEN.jouer, s = Gd.sens;
  if (Gd.retire || etat.rondelle.z > 0.3 || vu.x * s < LIGNE_BUT + J.derriere || hyp(vu.vx, vu.vy) > J.lente || !dansLeTrapeze(vu.x, vu.y, s)) return false;
  // parti, il continue tant qu'aucun adversaire n'y arrive avant lui ; pour partir, il lui faut `avance` s d'avance
  const moi = hyp(vu.x - Gd.x, vu.y - Gd.y) / Gd.p.vMax, marge = Gd.joue ? 0 : J.avance;
  return !etat.patineurs.some(o => {
    if (!o.surGlace || o.auSol > 0) return false;
    const t = hyp(lameAuRepos(o).x - vu.x, lameAuRepos(o).y - vu.y) / o.p.vMax;
    return o.equipe === Gd.equipe ? t + J.avance < moi : t < moi + marge;
  });
}
/* La distance d'un point au segment de a à b. */
const auSegment = (p, a, b) => surLaLigne(p.x, p.y, a.x, a.y, b.x, b.y, true).ecart;
/*
 * LE GARDIEN JOUE LA RONDELLE : hors du trapèze, deux minutes ; sinon une remise au coéquipier ouvert (un défenseur
 * d'abord), menée là où il patine, ou, personne d'ouvert, le long de la bande de son côté, vers le haut de la glace.
 */
function jouerLaRondelle(etat, Gd, ev) {
  const R = etat.rondelle, s = Gd.sens, J = GARDIEN.jouer;
  Gd.joue = false; Gd.jouerRepos = J.repos;
  R.dernier = { equipe: Gd.equipe, id: `G:${Gd.equipe}`, t: etat.t, x: R.x, lance: false };
  R.passeDe = null; R.passeVers = null;
  if (!dansLeTrapeze(R.x, R.y, s)) {
    R.vx = 0; R.vy = 0;
    if (etat.match && !etat.match.ronde) punirLeGardien(etat, Gd, ev);
    return;
  }
  donnerAuLibre(etat, Gd, ouvertAuGardien(etat, Gd), ev);
}
/* Un adversaire debout à moins de `GARDIEN.relance.pres` m de lui. */
const presseLeGardien = (etat, Gd) => etat.patineurs.some(o => o.surGlace && !(o.auSol > 0) && o.equipe !== Gd.equipe && hyp(o.x - Gd.x, o.y - Gd.y) < GARDIEN.relance.pres);
/* Le coéquipier à qui il peut la donner : le couloir libre, un défenseur d'abord. */
function ouvertAuGardien(etat, Gd, couloir = GARDIEN.jouer.couloir) {
  const R = etat.rondelle;
  let vers = null, mieux = Infinity;
  for (const m of etat.patineurs) {
    if (!m.surGlace || m.auSol > 0 || m.equipe !== Gd.equipe) continue;
    const d = hyp(m.x - R.x, m.y - R.y);
    if (d < 4 || d > 25 || etat.patineurs.some(o => o.surGlace && o.equipe !== Gd.equipe && auSegment(o, R, m) < couloir)) continue;
    const note = d + (m.poste === 'D' ? 0 : 6);
    if (note < mieux) { mieux = note; vers = m; }
  }
  return vers;
}
/* La rondelle du gardien à `vers`, menée là où il patine ; sans lui, le long de la bande. */
function donnerAuLibre(etat, Gd, vers, ev) {
  const R = etat.rondelle, s = Gd.sens, J = GARDIEN.jouer;
  R.dernier = { equipe: Gd.equipe, id: `G:${Gd.equipe}`, t: etat.t, x: R.x, lance: false };
  if (vers) {
    const d = hyp(vers.x - R.x, vers.y - R.y), v = Math.min(BATON.passeMax, BATON.passe + BATON.passeLoin * d), t = d / v;
    const tx = vers.x + vers.vx * t, ty = vers.y + vers.vy * t, dd = hyp(tx - R.x, ty - R.y) || 1e-9;
    R.vx = (tx - R.x) / dd * v; R.vy = (ty - R.y) / dd * v;
    R.passeVers = vers.id;
  } else {
    const ang = Math.atan2((Math.sign(R.y) || 1) * W / 2 - R.y, -s * 12);
    R.vx = Math.cos(ang) * J.bande; R.vy = Math.sin(ang) * J.bande;
  }
  R.vz = 0;
  ev.push({ type: 'jeuDuGardien', equipe: Gd.equipe, vers: vers ? vers.id : null });
}
/* Le gardien puni (le trapèze) : ses deux minutes, purgées par un patineur sur la glace, le jeu arrêté sur-le-champ. */
function punirLeGardien(etat, Gd, ev) {
  const M = etat.match;
  if (M.penalites.some(p => p.equipe === Gd.equipe && p.trapeze) || M.enAttente || M.tirDePunition) return;
  const servant = surGlace(etat, Gd.equipe).filter(q => q.poste !== 'D' && !M.penalites.some(p => p.id === q.id))[0] || surGlace(etat, Gd.equipe)[0];
  if (!servant) return;
  const p = { id: servant.id, equipe: Gd.equipe, genre: 'le gardien hors du trapèze', reste: mineure(M), avantage: mineure(M), trapeze: true };
  ev.push({ type: 'punition', qui: servant.id, equipe: Gd.equipe, genre: p.genre, attente: false, gardien: true });
  appliquerPunition(etat, p);
}
/* L'écran : le patineur (pas le porteur) qui se tient sur la ligne de la rondelle au gardien, entre les deux. */
function masque(etat, Gd) {
  const R = etat.rondelle, dx = Gd.x - R.x, dy = Gd.y - R.y, d = Math.sqrt(dx * dx + dy * dy);
  if (d < GARDIEN.ecranLoin) return null;
  for (const p of etat.patineurs) {
    if (!p.surGlace || p.id === R.porteur || p.auSol > 0) continue;
    const { t, ecart } = surLaLigne(p.x, p.y, R.x, R.y, Gd.x, Gd.y);
    if (t <= 0 || (1 - t) * d < GARDIEN.ecranPres) continue;
    if (ecart < p.rayon + GARDIEN.ecranLarge) return p.id;
  }
  return null;
}
/* La rondelle à couvrir : libre, lente, au sol, dans son demi-cercle, et aucun adversaire n'y est avant lui. */
function rondelleACouvrir(etat, Gd, vu) {
  const R = etat.rondelle, s = Gd.sens;
  if (R.z > 0.3 || hyp(vu.vx, vu.vy) > GARDIEN.lente) return false;
  const dx = s * LIGNE_BUT - vu.x;
  if (dx * s < 0 || hyp(dx, vu.y) > GARDIEN.demiCercle) return false;
  const moi = hyp(vu.x - Gd.x, vu.y - Gd.y);
  return !etat.patineurs.some(o => o.surGlace && !o.auSol && o.equipe !== Gd.equipe && hyp(lameAuRepos(o).x - vu.x, lameAuRepos(o).y - vu.y) < moi);
}
/*
 * LE HARPON DU GARDIEN : le porteur adverse qui arrive devant lui, de face, à portée de son bâton — une chance (sa cote
 * Arrêts) de lui sortir la rondelle vers le coin ; raté, il attend `repos` avant de retenter.
 */
function harponDuGardien(etat, Gd, ev) {
  const R = etat.rondelle, s = Gd.sens;
  if (Gd.harponRepos > 0) return;
  const porteur = parId(etat, R.porteur);
  if (!porteur || porteur.equipe === Gd.equipe) return;
  const devant = (Gd.x - R.x) * s;   // la rondelle devant lui, côté glace
  if (devant < 0.2 || hyp(R.x - Gd.x, R.y - Gd.y) > GARDIEN.harpon.portee) return;
  Gd.harponRepos = GARDIEN.harpon.repos;
  if (etat.de() >= (Gd.p.harpon ?? GARDIEN.harpon.chance)) return;
  R.porteur = null; porteur.lachee = 0.4;
  const cote = Math.sign(R.y - Gd.y) || 1;
  R.vx = -s * 3 + (etat.de() - 0.5) * 2; R.vy = cote * 5 + (etat.de() - 0.5) * 2;
  R.dernier = { equipe: Gd.equipe, id: `G:${Gd.equipe}`, t: etat.t, x: R.x, lance: false };
  R.passeDe = null; R.passeVers = null;
  ev.push({ type: 'harpon', qui: `G:${Gd.equipe}`, gardien: true });
}
function geler(etat, Gd, ev, part = null) {   // `part` : ce qui a arrêté le tir (`partTouchee`) ; sans elle, il couvre une rondelle libre
  const R = etat.rondelle;
  R.vx = 0; R.vy = 0;
  ev.push(part ? { type: 'arret', gele: true, equipe: Gd.equipe, part } : { type: 'gel', equipe: Gd.equipe });
  if (!etat.match) { etat.arret = { genre: 'gel', reste: 1.5 }; return; }
  if (etat.match.ronde) { finDeRonde(etat, false, ev); return; }
  arreter(etat, 'gel', { x: Gd.sens * POINT.x, y: Math.sign(R.y || 1) * POINT.y }, MATCH.pauses.gel);
}

/* ---------- les arrêts de jeu, les mises en jeu, les punitions ---------- */
/* Un arrêt de jeu : le sifflet, la pause, puis la mise en jeu au point dit. */
function arreter(etat, genre, point, pause) {
  etat.enJeu = false;
  etat.arret = { genre, reste: pause, point };
  etat.rondelle.porteur = null; etat.rondelle.z = 0; etat.rondelle.vz = 0;
  etat.rondelle.passeDe = null; etat.rondelle.passeVers = null; etat.rondelle.duels = null; etat.rondelle.patin = null;
  for (const s of etat.patineurs) { s.charge = 0; s.harpon = 0; s.elan = 0; s.feinte = 0; s.mordu = null; s.couche = 0; }
  for (const g of etat.gardiens) { g.plonge = 0; g.auSol = 0; }
  if (etat.match) etat.match.horsJeuDiffere = null;
  // Une punition en attente tombe à l'arrêt de jeu.
  if (etat.match && etat.match.enAttente) { const p = etat.match.enAttente; etat.match.enAttente = null; appliquerPunition(etat, p); }
}

/*
 * LA MISE EN JEU (JP, 2 nov. : *les défenseurs sont pas dans la zone à la mise au jeu, l'absence de mécanique de mise
 * au jeu*). LE PLACEMENT, celui de la LNH, selon le point : les deux centres face à face au point (`MEJ.face` chacun de
 * son côté), personne d'autre dans le cercle ; les ailiers sur les traits du cercle, chacun de son côté ; les défenseurs
 * en deçà — au centre et en zone neutre, `MEJ.recul` derrière ; dans une zone, ceux de l'attaque à la bleue
 * (`MEJ.bleue` en dedans), le fort à la pointe de son côté, l'autre au milieu, et ceux de la défense, l'un au bas du
 * cercle derrière son centre, l'autre à côté du cercle, devant le filet. Le hors-jeu tient : personne dans sa zone d'attaque si le point
 * n'y est pas, chacun dans sa moitié au centre.
 */
export const MEJ = {
  chute: 1.3,        // la rondelle tombe après ça, s ; le cercle qui se referme la touche à cet instant (0,9 jusqu'au 24 déc. 2026 : JP, *Je sais pas quand la puck tombe*)
  face: 0.6,         // chaque centre, à ça du point, de son côté, m
  trait: 0.95,       // les ailiers, à ça du point en long, de leur côté, sur les traits du cercle (au rayon, plus `horsCercle`)
  horsCercle: 0.35,  // m au-delà du cercle : personne d'autre que les centres dedans
  recul: 6.5,        // les défenseurs au centre et en zone neutre, à ça derrière le point, m
  bleue: 0.9,        // ceux de l'attaque, dans une zone : à ça en dedans de la bleue, m
  pointe: 4,         // … le fort à ça de la bande, l'autre à `milieu` du centre de la glace, de l'autre côté, m
  milieu: 1.5,
  arriere: 2.8,      // ceux de la défense, dans leur zone : celui du milieu à ça du point vers leur but, à côté du cercle, m ;
  fond: [4.7, 1.8],  // … celui de la bande au bas du cercle, derrière son centre : à ça vers le but, et ça vers la bande, m
  // LE DUEL (le cercle qui se referme ; JP, 24 déc. 2026, parmi trois : *Un cercle rétrécit autour de la rondelle, sans
  // texte. Tu appuies quand il la touche*) : chaque centre vaut sa force (`p.mej`) × `jeu`, plus un dé × `hasard`, plus
  // ton bouton : `timing` sur le plateau, à `plateau` s de la chute ou moins, puis de moins en moins jusqu'à rien à
  // `fenetre` s, avant ou après (`partDuBonus`). Un appui plus tôt ne compte pas et ne gâche rien : on peut réappuyer ;
  // le premier appui dans la fenêtre compte, et le bâton tenu à cet instant dit où il l'envoie. L'IA ne presse pas : sans
  // ton appui, la force des centres et le dé décident. Le duel attend l'appui des centres que tu joues, `tard` s au plus
  // après la chute. Un écart sous `nette` : la rondelle reste libre au point, une petite bataille. (Jusqu'au 24 déc. 2026 :
  // `timing` 0,45, rien à 0,2 s, seul le premier appui comptait même trop tôt, et l'IA pressait à 0,15 s près de la chute
  // qu'elle connaissait : sans appui tu en gagnais 4 %, à 250 ms de réaction 5 %.)
  jeu: 0.25, hasard: 0.5, timing: 0.16, plateau: 0.04, fenetre: 0.22, tard: 0.22, nette: 0.06,
  // GAGNÉE NETTE : vers le coéquipier que le bâton pointe (à `cone` rad près ; le bâton au neutre, droit derrière),
  // assez fort pour qu'elle lui arrive à `arrivee` m/s, `vitesse` au plus, à `ecart` rad près ; personne dans le cône,
  // elle part dans le sens du bâton. Les bâtons des centres restent liés `lies` s ; le perdant, battu, `battu` s.
  cone: 0.9, arrivee: 5, vitesse: 9, ecart: 0.1, lies: 0.6, battu: 0.6,
  libre: 1.2,        // la rondelle libre glisse à ça, m/s, dans un sens au hasard
};
/* Où chacun se place pour la mise en jeu au `point` : { place : id → { x, y, cap }, centres : le centre de chaque club }. */
function placesDeMiseEnJeu(etat, point) {
  const centres = {}, place = {};
  const auCentre = Math.abs(point.x) < 0.5;
  const enZone = Math.abs(point.x) > BLEUE;
  const bande = Math.sign(point.y) || 1;   // le côté de la bande la plus près
  const rTrait = POINT.r + MEJ.horsCercle;
  for (const eq of ['A', 'B']) {
    const s = etat.equipes[eq].attaque;
    const sur = surGlace(etat, eq);
    const F = sur.filter(p => p.poste !== 'D'), D = sur.filter(p => p.poste === 'D');
    const centre = F.find(p => p.poste === 'C') || F[0] || D[0];
    const ailiers = F.filter(p => p !== centre), defenseurs = D.filter(p => p !== centre);
    const placer = (p, px, py) => {
      const x = clamp(px, -(LIGNE_BUT - 1.2), LIGNE_BUT - 1.2); let y = clamp(py, -(W / 2 - 1), W / 2 - 1);
      // Jamais dans le filet.
      if (Math.abs(x) > LIGNE_BUT - 1.2 && Math.abs(y) < FILET.large / 2 + 1) y = Math.sign(y || 1) * (FILET.large / 2 + 1.2);
      place[p.id] = { x, y, cap: s > 0 ? 0 : Math.PI };
    };
    if (centre) placer(centre, point.x - s * MEJ.face, point.y);
    // L'ailier gauche à gauche en regardant le filet attaqué (−y quand on attaque vers +x), le droit à droite.
    ailiers.forEach((p, i) => {
      const g = p.poste === 'AG' ? -1 : p.poste === 'AD' ? 1 : (i === 0 ? -1 : 1);
      placer(p, point.x - s * MEJ.trait, point.y + s * g * rTrait);
    });
    const attaque = enZone && point.x * s > 0, defense = enZone && point.x * s < 0;
    // Chacun de son côté (`cote`, DG ou DD) ; sans côté, ou à deux du même, le premier de la paire prend la bande.
    const gauche = defenseurs.length === 2 && defenseurs.every(p => p.cote) && defenseurs[0].cote !== defenseurs[1].cote ? defenseurs.find(p => p.cote === 'DG') : null;
    defenseurs.forEach((p, i) => {
      const sien = gauche ? s * (p === gauche ? -1 : 1) : 0, cote = sien || (i === 0 ? bande : -bande);
      if (attaque) placer(p, s * (BLEUE + MEJ.bleue), cote === bande ? bande * (W / 2 - MEJ.pointe) : -bande * MEJ.milieu);
      else if (defense) { if (cote === bande) placer(p, point.x - s * MEJ.fond[0], point.y + bande * MEJ.fond[1]); else placer(p, point.x - s * MEJ.arriere, point.y - bande * (rTrait + 0.5)); }
      else placer(p, (auCentre ? 0 : point.x) - s * MEJ.recul, (auCentre ? 0 : point.y * 0.4) + (sien || (i === 0 ? -1 : 1)) * 4);
    });
    centres[eq] = centre ? centre.id : null;
  }
  return { place, centres };
}
/*
 * ENTRE LE SIFFLET ET LA MISE EN JEU (JP, 25 déc. 2026 : *animations lors d'arrêt de jeu, pas weird patinage dans le vide*) : ils figeaient sur
 * place, la foulée qui tournait encore. Ils se laissent porter un instant, patinent tranquillement à leur place de la mise en jeu, freinent et
 * se tournent vers le point ; le gardien rentre à son filet. Rien d'autre : ni jambes dépensées, ni dé, et `placerMiseEnJeu` a le dernier mot.
 * L'écran s'en sert aussi pendant une carte, l'horloge du moteur arrêtée. Vrai quand tout le monde est rendu.
 */
const REPLACE = { elan: 0.45, temps: 2.4, lent: 3, vite: 6.8, reprise: 3.5, rendu: 0.35, large: 1.3 };   // s, s pour y être, m/s, m/s, 1/s, m, m entre deux qui se croisent
export function seReplacer(etat) {
  const A = etat.arret;
  if (!A || !A.point || !etat.match) return true;
  const { place } = placesDeMiseEnJeu(etat, A.point), sur = etat.patineurs.filter(s => s.surGlace && place[s.id]), M = REPLACE;
  A.depuis = (A.depuis || 0) + PAS;
  let rendus = true;
  for (const s of sur) {
    const c = place[s.id], dx = c.x - s.x, dy = c.y - s.y, d = hyp(dx, dy) || 1e-9, part = Math.min(1, A.depuis / M.elan) ** 2;
    s.pousse = 0; s.virage = 0; s.freine = false; s.auSol = Math.max(0, s.auSol - PAS);
    if (d > M.rendu) rendus = false;
    if (s.auSol > 0) { s.vx *= 1 - 4 * PAS; s.vy *= 1 - 4 * PAS; s.x += s.vx * PAS; s.y += s.vy * PAS; continue; }
    const v = Math.min(clamp(d / M.temps, M.lent, M.vite), d * 2.5);
    let ax = dx / d * v, ay = dy / d * v;
    if (d > 1) for (const o of sur) {   // deux qui se croisent s'évitent
      if (o === s) continue;
      const ox = s.x - o.x, oy = s.y - o.y, e = hyp(ox, oy) || 1e-9;
      if (e < M.large) { const k = 2.5 * (1 - e / M.large) / e; ax += (ox - oy * 0.6) * k; ay += (oy + ox * 0.6) * k; }
    }
    s.vx += (ax - s.vx) * M.reprise * part * PAS; s.vy += (ay - s.vy) * M.reprise * part * PAS;
    s.x += s.vx * PAS; s.y += s.vy * PAS;
    const lancee = hyp(s.vx, s.vy);
    if (d > 1.5 && A.depuis > M.elan) { s.pousse = 0.6; s.foulee = (s.foulee + (FOULEE.cadence + FOULEE.parVitesse * lancee) * PAS) % 1; }
    const cap = d > 1.2 && lancee > 0.6 ? Math.atan2(s.vy, s.vx) : d > 1.2 ? s.cap : c.cap;
    s.cap = plier(s.cap + plier(cap - s.cap) * Math.min(1, 5 * PAS));
    bander(s, s.rayon, PATIN.bande); patineurContreFilet(s);
  }
  for (const g of etat.gardiens) if (!g.retire && !g.retour) {
    const x = g.sens * (LIGNE_BUT - GARDIEN.sortie), k = Math.min(1, 1.6 * PAS);
    g.vx = 0; g.vy = (0 - g.y) * 1.6; g.x += (x - g.x) * k; g.y += -g.y * k;
  }
  return rendus;
}
function placerMiseEnJeu(etat, point, arret = etat.mej) {
  miseEnJeuVue(etat, point.x, BLEUE);
  for (const Gd of etat.gardiens) if (Gd.retour || rentreAuFilet(etat, Gd, point)) { Gd.retire = false; Gd.retour = false; }
  let fautif = arret?.fautif;
  if (etat.match && !etat.match.ronde) for (const eq of ['A', 'B']) {
    if (eq === fautif) {
      const ids = arret.alignement.filter(id => !parId(etat, id).boxe);
      const n = droitSurGlace(etat, eq);
      if (ids.length === n || ids.length === n + 1 && arret.sixieme) {
        // Seul le retour du gardien peut enlever le sixième attaquant.
        if (ids.length > n) ids.splice(ids.findLastIndex(id => parId(etat, id).poste !== 'D'), 1);
        for (const p of etat.patineurs) if (p.equipe === eq) p.surGlace = ids.includes(p.id);
        continue;
      }
      fautif = null; // changement de forces depuis le lancer
    }
    habiller(etat, eq);
  }
  const R = etat.rondelle;
  R.x = point.x; R.y = point.y; R.z = 0; R.vx = 0; R.vy = 0; R.vz = 0; R.porteur = null; R.dernier = null; R.parEquipe = {};
  if (etat.match) { etat.match.touches.A = []; etat.match.touches.B = []; }
  const { place, centres } = placesDeMiseEnJeu(etat, point);
  for (const p of etat.patineurs) if (place[p.id]) Object.assign(p, place[p.id], { vx: 0, vy: 0, auSol: 0, charge: 0, lachee: 0, harpon: 0, elan: 0, ia: null });
  for (const Gd of etat.gardiens) if (!Gd.retire) Object.assign(Gd, { x: Gd.sens * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [], harponRepos: 0, papillon: 0 });
  // Les joueurs hors glace : au banc, ou au cachot.
  for (const s of etat.patineurs) if (!s.surGlace) { s.x = (s.equipe === 'A' ? -1 : 1) * (s.boxe ? 3 : 8); s.y = (s.boxe ? -1 : 1) * (W / 2 + 1.2); s.vx = 0; s.vy = 0; }
  etat.mej = { point, reste: MEJ.chute, centres, appuis: { A: null, B: null }, batons: {} };
  if (fautif) Object.assign(etat.mej, { fautif, alignement: arret.alignement, sixieme: arret.sixieme });
  for (const eq of etat.humains) {
    const mien = surGlace(etat, eq);
    etat.controles[eq] = centres[eq] || (mien[0] && mien[0].id) || null;
  }
}
/* La part du bonus d'un appui à `t` s de la chute : 1 sur le plateau, puis de moins en moins, 0 à `MEJ.fenetre` (l'écran la lit
 * aussi : l'éclat du cercle). Sans appui, rien. */
export const partDuBonus = t => (t == null ? 0 : clamp(1 - (Math.abs(t) - MEJ.plateau) / (MEJ.fenetre - MEJ.plateau), 0, 1));
const bonusDeMej = appui => (appui ? MEJ.timing * partDuBonus(appui.t) : 0);
/* Le duel : le Jeu, le dé, le bouton ; net, la rondelle va où le bâton du gagnant pointe ; serré, elle reste libre. */
function tomber(etat, ev) {
  const M = etat.mej, R = etat.rondelle;
  etat.mej = null;
  etat.enJeu = true;
  const score = {}, c = {};
  for (const eq of ['A', 'B']) {
    c[eq] = M.centres[eq] ? parId(etat, M.centres[eq]) : null;
    score[eq] = MEJ.jeu * (c[eq] ? c[eq].p.mej : 0.5) + MEJ.hasard * etat.de() + bonusDeMej(M.appuis[eq]);
    if (c[eq]) dernierDuClub(R, c[eq]);   // les deux bâtons y sont : un but dans son propre filet dès la chute va au centre de l'autre club
  }
  const gagnant = score.A >= score.B ? 'A' : 'B', perdant = autre(gagnant);
  const timing = { A: M.appuis.A ? M.appuis.A.t : null, B: M.appuis.B ? M.appuis.B.t : null };
  if (Math.abs(score.A - score.B) < MEJ.nette) {
    const ang = etat.de() * 2 * Math.PI;
    R.vx = Math.cos(ang) * MEJ.libre; R.vy = Math.sin(ang) * MEJ.libre;
    for (const eq of ['A', 'B']) if (c[eq]) c[eq].lachee = MEJ.lies;
    ev.push({ type: 'mej', equipe: null, libre: true, timing });
    return;
  }
  const s = etat.equipes[gagnant].attaque, cg = c[gagnant];
  // Le bâton du gagnant : tenu à l'appui (sans appui, le dernier poussé) ; au neutre, droit derrière lui.
  const appui = M.appuis[gagnant], tenu = appui || M.batons[gagnant] || { x: 0, y: 0 };
  const dir = hyp(tenu.x, tenu.y) < 0.3 ? (s > 0 ? Math.PI : 0) : Math.atan2(tenu.y, tenu.x);
  let cible = null, mieux = MEJ.cone;
  for (const m of surGlace(etat, gagnant)) {
    if (m === cg) continue;
    const ecart = Math.abs(plier(Math.atan2(m.y - R.y, m.x - R.x) - dir));
    if (ecart < mieux) { mieux = ecart; cible = m; }
  }
  const d = cible ? hyp(cible.x - R.x, cible.y - R.y) : 6;
  const vise = (cible ? Math.atan2(cible.y - R.y, cible.x - R.x) : dir) + gauss(etat.de) * MEJ.ecart;
  const v = clamp(Math.sqrt(MEJ.arrivee ** 2 + 2 * RONDELLE.frottement * G * d), 2, MEJ.vitesse);
  R.vx = Math.cos(vise) * v; R.vy = Math.sin(vise) * v;
  // Une passe tirée au coéquipier : il la prend comme une passe, et les siens le savent.
  if (cg) { toucher(etat, cg, false); cg.lachee = MEJ.lies; if (cible) { R.passeDe = cg.id; R.passeVers = cible.id; R.duels = null; R.passeVive = false; R.passeLente = 0; } }
  if (c[perdant]) c[perdant].lachee = MEJ.battu;
  if (etat.match) etat.match.mej[gagnant]++;
  ev.push({ type: 'mej', equipe: gagnant, vers: cible ? cible.id : null, timing });
}

/*
 * Une punition : deux minutes au cachot, tout de suite si son équipe a la rondelle (ou personne), en attente sinon.
 * `victime` : celui qu'elle a visé ; s'il est rude, et le puni aussi, les gants peuvent tomber (`gants`).
 */
function punir(etat, s, genre, ev, victime = null) {
  const M = etat.match;
  if (!M || M.fini) return;
  if (M.penalites.some(p => p.id === s.id) || M.enAttente || M.tirDePunition) return;   // une punition en attente à la fois
  const p = { id: s.id, equipe: s.equipe, genre, reste: mineure(M), avantage: mineure(M) };
  ev.push({ type: 'punition', qui: s.id, equipe: s.equipe, genre, attente: false });
  const porteur = etat.rondelle.porteur ? parId(etat, etat.rondelle.porteur) : null;
  const fautifs = porteur && porteur.equipe === s.equipe;
  if (fautifs) appliquerPunition(etat, p);
  else {
    // À retardement : l'autre équipe garde la rondelle tant qu'elle l'a ; le sifflet viendra quand les fautifs la touchent.
    M.enAttente = p;
    ev[ev.length - 1].attente = true;
  }
  if (victime) gants(etat, victime, s, ev);
}
/* Au cachot : hors de la glace, sur le banc des punitions de son club. */
function auCachot(etat, s) {
  s.surGlace = false; s.boxe = true;
  s.x = (s.equipe === 'A' ? -1 : 1) * 3; s.y = -(W / 2 + 1.2); s.vx = 0; s.vy = 0;
  for (const eq of ['A', 'B']) if (etat.controles[eq] === s.id) etat.controles[eq] = null;
}
function appliquerPunition(etat, p) {
  const M = etat.match;
  const s = parId(etat, p.id);
  M.penalites.push(p);
  M.pim[p.equipe] += 2;
  auCachot(etat, s);
  if (!etat.arret) {
    const sg = etat.equipes[p.equipe].attaque;
    arreter(etat, 'punition', { x: -sg * POINT.x, y: Math.sign(etat.rondelle.y || 1) * POINT.y }, MATCH.pauses.punition);
  }
}
function liberer(etat, p, ev) {
  const M = etat.match;
  M.penalites = M.penalites.filter(q => q !== p);
  const s = parId(etat, p.id);
  s.boxe = false;
  // Son club y joue à court d'un patineur : il saute sur la glace ; sinon (une majeure coïncidente), il rentre au banc.
  if (surGlace(etat, s.equipe).length < droitSurGlace(etat, s.equipe)) {
    s.surGlace = true;
    s.x = (s.equipe === 'A' ? -1 : 1) * 3; s.y = -(W / 2 - 1); s.vx = 0; s.vy = 0; s.cap = Math.PI / 2;
  } else Object.assign(s, { surGlace: false, x: (s.equipe === 'A' ? -1 : 1) * BANC.x, y: W / 2 + 1.2, vx: 0, vy: 0 });
  ev.push({ type: 'liberation', qui: s.id, equipe: s.equipe });
}
/* Sa mineure finie, le puni reste au cachot pour sa majeure : son club, à court, envoie un patineur reposé par la porte. */
function renfort(etat, eq) {
  if (surGlace(etat, eq).length >= droitSurGlace(etat, eq)) return;
  const r = etat.patineurs.filter(s => s.equipe === eq && !s.surGlace && !s.boxe).sort((a, b) => b.jambes - a.jambes)[0];
  if (!r) return;
  const porte = porteDuBanc(eq);
  Object.assign(r, { surGlace: true, x: porte.x, y: porte.y, vx: 0, vy: -2, cap: -Math.PI / 2, auSol: 0, charge: 0, lachee: 0, harpon: 0, elan: 0, ia: null, memo: null });
}

/* ---------- la bagarre (le lot 4) ---------- */
/* Ce qu'un joueur a de rude : sa Robustesse au-dessus du seuil, fois ses minutes de punition à la LNH (`BAGARRE`) ; 0, il ne se bat pas. */
export function rudesse(s) {
  const r = clamp((s.p.robuste * 20 - BAGARRE.robuste) / (20 - BAGARRE.robuste), 0, 1);
  const pim = s.p.pim == null ? 1 : clamp(s.p.pim / BAGARRE.pim, BAGARRE.pimMin, BAGARRE.pimMax);
  return r * pim;
}
/*
 * APRÈS LE SIFFLET (`RUDESSE`) : le bouton d'échec, nouvellement pressé, près d'un adversaire debout, le bouscule —
 * deux minutes sur-le-champ. Une punition par joueur à la fois, comme `punir`.
 */
function apresLeSifflet(etat, entrees, ev) {
  const M = etat.match;
  for (const s of etat.patineurs) {
    if (!s.surGlace) continue;
    const e = entrees[s.id] || (etat.ia ? etat.ia(etat, s) : null);
    const presse = !!(e && e.echec) && !s.tenaitEchec;
    s.tenaitEchec = !!(e && e.echec);
    if (!presse || !s.surGlace || M.penalites.some(p => p.id === s.id)) continue;
    const q = etat.patineurs.filter(o => o.surGlace && o.equipe !== s.equipe && o.auSol <= 0).sort((a, b) => hyp(a.x - s.x, a.y - s.y) - hyp(b.x - s.x, b.y - s.y))[0];
    const d = q ? hyp(q.x - s.x, q.y - s.y) : Infinity;
    if (d > RUDESSE.portee) continue;
    q.x += (q.x - s.x) / (d || 1) * RUDESSE.recul; q.y += (q.y - s.y) / (d || 1) * RUDESSE.recul;
    ev.push({ type: 'rudesse', qui: s.id, sur: q.id, equipe: s.equipe });
    const p = { id: s.id, equipe: s.equipe, genre: 'rudesse', reste: mineure(M), avantage: mineure(M) };
    ev.push({ type: 'punition', qui: s.id, equipe: s.equipe, genre: 'rudesse', attente: false });
    appliquerPunition(etat, p);
  }
}
/* Les gants tombent-ils ? Le frappé (ou la victime) et le frappeur (ou le puni), au dé de leur rudesse. */
function gants(etat, a, b, ev) {
  const M = etat.match;
  if (!M || M.fini || M.ronde || M.fusillade || M.prolongation || M.bagarre || M.tirDePunition || !a || !b || a.equipe === b.equipe) return;
  if (M.bagarres.some(x => [x.A, x.B].includes(a.id) || [x.A, x.B].includes(b.id))) return;   // une par joueur par match
  const chance = BAGARRE.chance * rudesse(a) * rudesse(b) * (1 + CHALEUR.gants * (M.chaleur || 0));
  if (!(chance > 0) || etat.de() >= chance) return;
  const ids = { [a.equipe]: a.id, [b.equipe]: b.id };
  // Le jeu s'arrête : les deux face à face, en travers de la glace, là où ils sont ; la mise en jeu suivra au point le plus près.
  const x = clamp((a.x + b.x) / 2, -LIGNE_BUT + 1, LIGNE_BUT - 1), y = clamp((a.y + b.y) / 2, -W / 2 + 1.4, W / 2 - 1.4);
  arreter(etat, 'bagarre', { x: Math.sign(x || 1) * (Math.abs(x) > BLEUE ? POINT.x : POINT.neutre), y: Math.sign(y || 1) * POINT.y }, MATCH.pauses.bagarre);
  const c = Math.sign(b.y - a.y) || 1;
  for (const [s, k] of [[a, -c], [b, c]]) Object.assign(s, { x, y: y + k * 0.55, vx: 0, vy: 0, auSol: 0, cap: -k * Math.PI / 2, surGlace: true, boxe: false });   // le puni, déjà au cachot, revient se battre : l'autre frappait dans le vide (24 déc. 2026)
  // Tes mains sont celles du bagarreur de ton club.
  for (const eq of etat.humains) etat.controles[eq] = ids[eq];
  M.bagarre = { ...ids, coups: { A: 0, B: 0 }, tenu: { A: true, B: true }, prochain: { A: 0.3, B: 0.3 }, reste: BAGARRE.duree };
  ev.push({ type: 'gants', A: ids.A, B: ids.B });
}
/* Le duel au bouton : un appui de A ou X, un coup pour toi ; l'IA frappe à sa cadence ; chaque coup pèse sa Robustesse et sa masse. */
function duel(etat, entrees, ev) {
  const M = etat.match, B = M.bagarre;
  B.reste -= PAS;
  for (const eq of ['A', 'B']) {
    const s = parId(etat, B[eq]);
    let frappe = false;
    if (etat.humains.includes(eq)) {
      const e = entrees[B[eq]];
      const appui = !!(e && (e.passe || e.tir));
      frappe = appui && !B.tenu[eq];
      B.tenu[eq] = appui;
    } else {
      B.prochain[eq] -= PAS;
      if (B.prochain[eq] <= 0) { frappe = true; B.prochain[eq] = (0.6 + 0.8 * etat.de()) / (BAGARRE.cadence * (0.875 + 0.25 * s.p.robuste)); }
    }
    if (frappe) { B.coups[eq] += (0.6 + 0.8 * s.p.robuste) * Math.sqrt(s.masse / PATIN.masse); ev.push({ type: 'coup', qui: s.id, equipe: eq }); }
  }
  if (B.reste > 0) return;
  M.bagarre = null;
  const ecart = B.coups.A - B.coups.B, tot = B.coups.A + B.coups.B;
  const gagnant = Math.abs(ecart) <= 0.05 * tot ? null : ecart > 0 ? 'A' : 'B';
  for (const eq of ['A', 'B']) {
    const s = parId(etat, B[eq]), min = mineure(M) * PUNITION.majeure;
    M.pim[eq] += BAGARRE.minutes;
    // La majeure s'ajoute à sa punition s'il en a une ; sinon, une neuve, coïncidente (`avantage` 0).
    const deja = M.penalites.find(p => p.id === s.id);
    if (deja) deja.reste += min; else M.penalites.push({ id: s.id, equipe: eq, genre: 'bagarre', reste: min, avantage: 0 });
    auCachot(etat, s);
  }
  M.bagarres.push({ A: B.A, B: B.B, gagnant, coups: { A: Math.round(B.coups.A * 10) / 10, B: Math.round(B.coups.B * 10) / 10 } });
  ev.push({ type: 'bagarre', A: B.A, B: B.B, gagnant });
}

/* ---------- l'horloge, les périodes, la fin ---------- */
function finDePeriode(etat, ev) {
  const M = etat.match;
  ev.push({ type: 'periode', periode: M.periode });
  if (M.periode >= 3 || M.prolongation) {
    if (M.pointage.A !== M.pointage.B) { finir(etat, M.pointage.A > M.pointage.B ? 'A' : 'B', ev); return; }
    // En séries, la prolongation à cinq, autant qu'il en faut ; en saison, une à trois, puis les tirs de barrage.
    if (M.series) { M.prolongation = true; M.periode++; M.reste = M.duree; }
    else if (!M.prolongation) { M.prolongation = true; M.periode++; M.reste = M.dureeOT; }
    else { commencerFusillade(etat, ev); return; }
  } else { M.periode++; M.reste = M.duree; }
  // le gardien retiré revient au filet, même s'il attendait qu'un patineur sorte (`retour`) : la pause n'en garde aucun de trop
  for (const g of etat.gardiens) { g.retire = false; g.retour = false; }
  for (const eq of ['A', 'B']) etat.equipes[eq].attaque = -etat.equipes[eq].attaque;
  for (const g of etat.gardiens) g.sens = -g.sens;
  for (const s of etat.patineurs) { s.jambes = Math.min(100, s.jambes + 40); s.souffle = s.jambes; s.aBout = false; }
  for (const eq of ['A', 'B']) habiller(etat, eq);
  arreter(etat, 'periode', { x: 0, y: 0 }, MATCH.pauses.periode);
}
/*
 * LES TROIS ÉTOILES : les buts, les passes, les tirs, les mises en échec et les tirs bloqués ; un gardien, ses arrêts.
 * LE GARDIEN QUI VOLE LE MATCH (la revue du 21 déc. 2026 : un gardien prenait la première dans 4 matchs sur 5, même le perdant
 * qui en accorde trois ; un arrêt valait 0,5, un but 3) : un arrêt vaut `ETOILES.arret` ; le gardien vainqueur qui blanchit
 * l'autre gagne `vol.blanc`, celui qui gagne avec au moins `vol.taux` d'arrêts (sur `vol.tirs` tirs au moins) gagne
 * `vol.bonus`. Sans ça, il peut être deuxième ou troisième, jamais premier : il cède la première au meilleur patineur.
 */
export const ETOILES = { but: 3, aide: 2, tir: 0.3, echec: 0.2, bloc: 0.2, arret: 0.15, vol: { blanc: 5, taux: 0.93, tirs: 20, bonus: 4 } };
export function volDuGardien(g, accordes, gagne) {
  const tirs = g.arrets + accordes;
  return gagne && g.arrets > 0 && (accordes === 0 || (tirs >= ETOILES.vol.tirs && g.arrets / tirs >= ETOILES.vol.taux));
}
function etoilesDu(etat) {
  const M = etat.match, E = ETOILES;
  const notes = etat.patineurs.map(s => ({ id: s.id, nom: s.nom, equipe: s.equipe, visage: s.visage, note: s.stats.buts * E.but + s.stats.aides * E.aide + s.stats.tirs * E.tir + (s.stats.renverses || 0) * E.echec + s.stats.blocs * E.bloc, stats: s.stats }));
  for (const g of etat.gardiens) {
    const accordes = M.pointage[autre(g.equipe)], vole = volDuGardien(g, accordes, M.vainqueur === g.equipe);
    notes.push({ id: `G:${g.equipe}`, nom: g.nom, equipe: g.equipe, visage: g.visage, gardien: true, vole, note: g.arrets * E.arret + (vole ? (accordes === 0 ? E.vol.blanc : E.vol.bonus) : 0), stats: { arrets: g.arrets } });
  }
  notes.sort((a, b) => b.note - a.note);
  const i = notes.findIndex(n => !n.gardien);
  if (notes[0].gardien && !notes[0].vole && i > 0) notes.unshift(notes.splice(i, 1)[0]);
  return notes.slice(0, 3).map(({ vole, ...n }) => n);
}
function finir(etat, vainqueur, ev) {
  const M = etat.match;
  M.fini = true; M.vainqueur = vainqueur;
  M.etoiles = etoilesDu(etat);
  etat.enJeu = false;
  etat.arret = { genre: 'fin', reste: Infinity, point: null };
  etat.rondelle.porteur = null;
  ev.push({ type: 'fin', vainqueur });
}

/*
 * LES TIRS DE BARRAGE : trois rondes, puis la mort subite ; un tireur part du centre avec la rondelle, seul devant
 * le gardien. La ronde finit au but, à l'arrêt, ou quand la rondelle recule ou passe la ligne de but.
 */
function commencerFusillade(etat, ev) {
  const M = etat.match;
  M.fusillade = { ronde: 1, tireur: 'A', buts: { A: 0, B: 0 }, essais: { A: 0, B: 0 }, ordre: { A: [], B: [] }, reste: 0 };
  for (const eq of ['A', 'B']) {
    M.fusillade.ordre[eq] = etat.patineurs.filter(s => s.equipe === eq && !s.boxe).sort((a, b) => b.p.tir - a.p.tir).map(s => s.id);
  }
  for (const g of etat.gardiens) g.feintesVues = 0;   // il repart à neuf, et apprend d'un tireur à l'autre
  ev.push({ type: 'fusillade' });
  arreter(etat, 'fusillade', null, 1.5);
}
/* Une ronde : un tireur seul devant le gardien, du centre — les tirs de barrage, ou un tir de punition. */
function placerRonde(etat, eq, tireurId, genre) {
  const M = etat.match, R = etat.rondelle;
  const s = etat.equipes[eq].attaque;
  const tireur = parId(etat, tireurId);
  for (const p of etat.patineurs) { p.surGlace = p.id === tireur.id; p.x = (p.equipe === 'A' ? -1 : 1) * 8; p.y = W / 2 + 1.2; p.vx = 0; p.vy = 0; p.auSol = 0; p.charge = 0; }
  tireur.x = -s * 2; tireur.y = 0; tireur.cap = s > 0 ? 0 : Math.PI; tireur.surGlace = true; tireur.lachee = 0; tireur.ia = null;
  R.x = 0; R.y = 0; R.z = 0; R.vx = 0; R.vy = 0; R.vz = 0; R.porteur = null; R.dernier = null; R.parEquipe = {};
  for (const g of etat.gardiens) { g.retire = false; Object.assign(g, { x: g.sens * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [], harponRepos: 0, papillon: 0 }); }
  etat.controles = { A: null, B: null };
  if (etat.humains.includes(eq)) etat.controles[eq] = tireur.id;
  M.ronde = { eq, tireur: tireur.id, genre, reste: MATCH.tirDePunition };
  etat.enJeu = true;
}
/* Le tir de punition : accordé sur une échappée fauchée ; joué comme une ronde, puis le match reprend. */
function accorderTirDePunition(etat, porteur, fautif, ev) {
  const M = etat.match;
  M.tirDePunition = { eq: porteur.equipe, tireur: porteur.id, fautif: fautif.id };
  ev.push({ type: 'tirpunition', equipe: porteur.equipe, qui: porteur.id, fautif: fautif.id });
  arreter(etat, 'tirpunition', null, MATCH.pauses.punition);
}
function finDeRonde(etat, but, ev) {
  const M = etat.match, R0 = M.ronde;
  if (!R0) return;
  const eq = R0.eq;
  M.ronde = null;
  ev.push({ type: 'ronde', equipe: eq, but, genre: R0.genre });
  etat.rondelle.porteur = null; etat.rondelle.vx = 0; etat.rondelle.vy = 0; etat.rondelle.z = 0; etat.rondelle.vz = 0;
  if (R0.genre === 'punition') {
    // Le match reprend : au centre après un but, dans la zone du gardien sinon.
    M.tirDePunition = null;
    const sg = etat.equipes[eq].attaque;
    arreter(etat, but ? 'but' : 'gel', but ? { x: 0, y: 0 } : { x: sg * POINT.x, y: Math.sign(etat.rondelle.y || 1) * POINT.y }, but ? MATCH.pauses.but : MATCH.pauses.gel);
    return;
  }
  const F = M.fusillade;
  F.essais[eq]++;
  if (but) F.buts[eq]++;
  // Décidé ? Après trois rondes chacun, celui qui mène ; avant, si l'autre ne peut plus rattraper.
  const nA = F.essais.A, nB = F.essais.B, bA = F.buts.A, bB = F.buts.B, R = MATCH.rondesFusillade;
  const resteA = Math.max(0, R - nA), resteB = Math.max(0, R - nB);
  let vainqueur = null;
  if (bA > bB + resteB) vainqueur = 'A';
  else if (bB > bA + resteA) vainqueur = 'B';
  else if (nA >= R && nB >= R && nA === nB && bA !== bB) vainqueur = bA > bB ? 'A' : 'B';
  if (vainqueur) { M.pointage[vainqueur]++; finir(etat, vainqueur, ev); return; }
  F.tireur = autre(eq);
  if (F.tireur === 'A') F.ronde++;
  arreter(etat, 'fusillade', null, 1.5);
}

/* ---------- la remise (l'entraînement) ---------- */
/* Après un but, tout au centre ; après un gel, une mise en jeu au point du côté de la rondelle. */
export function remise(etat, genre = 'but') {
  const R = etat.rondelle, toi = etat.patineurs[0];
  R.vx = 0; R.vy = 0; R.z = 0; R.vz = 0; R.porteur = null; R.dernier = null; R.parEquipe = {};
  if (genre === 'but') { R.x = 0; R.y = 0; toi.x = -6; toi.y = 0; }
  else { R.x = POINT.x; R.y = Math.sign(R.y || -1) * POINT.y; toi.x = POINT.x - 2.5; toi.y = R.y; }
  toi.vx = 0; toi.vy = 0; toi.cap = 0; toi.auSol = 0; toi.charge = 0; toi.lachee = 0;
  for (const p of etat.patineurs) if (p.poste0) { p.x = p.poste0.x; p.y = p.poste0.y; p.vx = 0; p.vy = 0; p.auSol = 0; }
  for (const g of etat.gardiens) Object.assign(g, { x: g.sens * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [], harponRepos: 0, papillon: 0 });
  etat.arret = null;
  etat.enJeu = true;
}

/* ---------- un pas ---------- */
function pas(etat, entrees, ev, aveugles) {
  etat.t += PAS;
  const M = etat.match;
  if (M) entrees = sansLesTenus(etat, entrees, aveugles);
  if (M && M.bagarre) { duel(etat, entrees, ev); return; }
  if (M && !M.ronde && !M.fusillade && !M.tirDePunition && (etat.arret || etat.mej) && !(etat.arret && etat.arret.reste === Infinity)) lireLesTrios(etat, entrees, ev);
  if (etat.arret) {
    // Le club qui attaque choisit le cercle pendant le sifflet. Attendre
    // le neutre si le bâton était déjà poussé au moment du dégagement.
    const a = etat.arret;
    if (a.fautif && !a.cercleChoisi) {
      const eq = autre(a.fautif);
      if (etat.humains.includes(eq)) {
        const y = tesBoutons(etat, entrees, eq)?.[1]?.y || 0;
        if (Math.abs(y) < .25) a.neutre = true;
        if (a.neutre && Math.abs(y) > .6) {
          a.point.y = Math.sign(y) * POINT.y;
          a.cercleChoisi = true;
        }
      }
    }
    if (etat.arret.reste === Infinity) { const F = etat.arret.fete; if (F?.pas) F.pas(PAS); else if (F && F.reste > 0) { feter(etat, F); F.reste -= PAS; } return; }   // `pas` : la fête de la Coupe (js/glace-coupe.js)
    if (etat.arret.fete && etat.arret.reste > etat.arret.fete.fin) feter(etat, etat.arret.fete); else seReplacer(etat);
    if (M && !M.fini && !M.ronde && !M.fusillade && etat.arret.genre !== 'periode' && etat.arret.genre !== 'but') apresLeSifflet(etat, entrees, ev);
    etat.arret.reste -= PAS;
    if (etat.arret.reste > 0) return;
    const arret = etat.arret, { genre, point } = arret;
    etat.arret = null;
    if (!M) { remise(etat, genre); ev.push({ type: 'remise' }); return; }
    if (M.tirDePunition) { placerRonde(etat, M.tirDePunition.eq, M.tirDePunition.tireur, 'punition'); ev.push({ type: 'remise' }); return; }
    if (M.fusillade) {
      const F = M.fusillade, ids = F.ordre[F.tireur];
      placerRonde(etat, F.tireur, ids[F.essais[F.tireur] % ids.length], 'fusillade');
      ev.push({ type: 'remise' });
      return;
    }
    placerMiseEnJeu(etat, point, arret);
    ev.push({ type: 'remise', point });
    return;
  }
  // La mise en jeu : tout le monde attend, les centres guettent la chute.
  // Le premier appui de chaque centre dans la fenêtre (`MEJ.fenetre` avant la chute, au plus tôt) se garde, avec son instant
  // (par rapport à la chute) et son bâton : un bouton déjà tenu quand tout le monde se place ne compte pas, il faut presser ;
  // un appui plus tôt ne compte pas, on peut réappuyer.
  if (etat.mej) {
    const Mj = etat.mej;
    Mj.reste -= PAS;
    for (const eq of ['A', 'B']) {
      const c = Mj.centres[eq], s = c ? parId(etat, c) : null;
      const e = c ? (entrees[c] || (etat.ia ? etat.ia(etat, s) : null)) : null;
      if (e && hyp(e.x || 0, e.y || 0) > 0.3) Mj.batons[eq] = { x: e.x, y: e.y };
      if (e && e.passe && !s.tenaitPasse && Mj.appuis[eq] == null && -Mj.reste >= -MEJ.fenetre) Mj.appuis[eq] = { t: -Mj.reste, x: e.x || 0, y: e.y || 0 };
      if (s) s.tenaitPasse = !!(e && e.passe);
    }
    for (const s of etat.patineurs) if (s.surGlace && !Object.values(Mj.centres).includes(s.id)) { const e = entrees[s.id]; s.tenaitPasse = !!(e && e.passe); s.tenaitTir = !!(e && e.tir); }
    // à la chute, ou dès que tes centres ont pressé après elle ; `tard` s au plus
    const attend = (etat.humains || []).some(eq => Mj.centres[eq] && Mj.appuis[eq] == null);
    if (Mj.reste <= -MEJ.tard || (Mj.reste <= 0 && !attend)) tomber(etat, ev);
    return;
  }
  // L'horloge.
  if (M && etat.enJeu && !M.fusillade) {
    M.reste -= PAS;
    etat.equipes.A.presence += PAS; etat.equipes.B.presence += PAS;
    for (const p of M.penalites) {
      p.reste -= PAS;
      if (p.avantage > 0 && (p.avantage -= PAS) <= 0) { p.avantage = 0; if (p.reste > 0.01) renfort(etat, p.equipe); }
    }
    for (const p of M.penalites.filter(p => p.reste <= 0)) liberer(etat, p, ev);
    for (const s of etat.patineurs) if (!s.surGlace && !s.boxe) { s.jambes = Math.min(100, s.jambes + JAMBES.repos * PAS); s.souffle = s.jambes; s.aBout = false; }
    if (M.reste <= 0) { M.reste = 0; finDePeriode(etat, ev); return; }
  }
  if (M && M.passifs && etat.enJeu && !M.ronde && !M.fusillade && (etat.tic & 31) === 0) suivreLesPassifs(etat, 32 * PAS, situationDe, ev);
  if (M) for (const s of etat.patineurs) enSituation(s, situationDe(etat, s.equipe));
  if (M && M.ronde) {
    M.ronde.reste -= PAS;
    const s = etat.equipes[M.ronde.eq].attaque, R = etat.rondelle, tireur = parId(etat, M.ronde.tireur);
    const recule = R.vx * s < -1 && !R.porteur, trop = M.ronde.reste <= 0, passee = Math.abs(R.x) > LIGNE_BUT + 0.5 && !R.porteur;
    const perduePres = !R.porteur && hyp(R.vx, R.vy) < 0.5 && hyp(R.x - tireur.x, R.y - tireur.y) > 3;
    if (recule || trop || passee || perduePres) { finDeRonde(etat, false, ev); return; }
  }
  // L'IA retire son gardien en fin de match quand elle tire de l'arrière (`DESERT`), la rondelle chez l'autre et pas à lui.
  if (M && etat.enJeu && !M.ronde && (etat.tic & 63) === 0) {
    for (const eq of ['A', 'B']) {
      if (etat.humains.includes(eq)) continue;
      const p = etat.rondelle.porteur && parId(etat, etat.rondelle.porteur);
      if (M.periode === 3 && M.reste < fenetreDuDesert(M, M.pointage[autre(eq)] - M.pointage[eq]) && etat.rondelle.x * etat.equipes[eq].attaque > 0 && p?.equipe !== autre(eq)) retirerGardien(etat, eq, true);
    }
  }
  // Les entrées de chacun : l'humain, sinon l'IA.
  const entreesDe = s => {
    const h = entrees[s.id];
    // le receveur que tu tiens aussi : tu le patines (main, 19 déc. 2026, comme NHL 94 : se tourner choisit le revers) ; mais tant que
    // la passe roule vers lui et que ton pouce n'a pas bougé depuis qu'elle est partie, il garde sa course (JP, 22 déc. 2026 : *dans le
    // dos du joueur* ; le pouce pointait encore le receveur, il tournait et filait sur la ligne de la passe)
    if (h) {
      const b = etat.batonDePasse && etat.batonDePasse[s.equipe], mh = hyp(h.x || 0, h.y || 0), v = hyp(s.vx, s.vy);
      if (b && mh > 0.3 && v > 1 && recoitUnePasse(etat, s) && Math.abs(plier(Math.atan2(h.y, h.x) - Math.atan2(b.y, b.x))) < 0.35) {
        // … et il ne passe pas leur bleue avant elle : il glisse le long de la ligne (on « tague » la bleue, comme l'IA)
        const a = etat.equipes[s.equipe].attaque, R = etat.rondelle;
        // il tient sa vitesse et sa course : la poussee qui paie juste la glisse (patiner) - la passe menee la ou il va le trouve
        const fo = formeDe(s), vM = s.p.vMax * fo, ac = s.p.accel * fo, gl = PATIN.glisse * v + PATIN.erre;
        const tient = clamp(gl / (ac * Math.max(0.05, 1 - (v / vM) ** 2) + gl), 0.11, 1);   // patiner ne pousse qu'au-dessus de 0,1 : lent, il gagne un peu plutot que de s'arreter
        let x = s.vx / v * tient, y = s.vy / v * tient;
        // il y serait avant elle (`tc`, `tp` : le temps de chacun jusqu'à la ligne) : il freine contre son élan
        // la rondelle ralentit (`RONDELLE.frottement`) : son temps jusqu'à la ligne, plus long qu'à vitesse constante (Infinity si elle s'arrête avant)
        const vu = s.vx * a, ru = R.vx * a, Dp = BLEUE - R.x * a, fr = RONDELLE.frottement * G * (ru / (hyp(R.vx, R.vy) || 1)), dis = ru * ru - 2 * fr * Dp;
        const tc = vu > 0.1 ? (BLEUE - s.x * a) / vu : Infinity, tp = ru > 0.1 && dis >= 0 ? (fr > 1e-6 ? (ru - Math.sqrt(dis)) / fr : Dp / ru) : Infinity;
        if (etat.regles?.horsjeu && R.x * a < BLEUE && s.x * a < BLEUE && tp < Infinity && tc < tp + 0.15) { x = -a * mh; y = 0; }   // la rondelle qui file vers leur zone seulement : qui s'en eloigne, il la prend en deca
        return { ...h, x, y };
      }
      return h;
    }
    if (etat.mode === 'entrainement') return entreeDuPlot(s);
    if (!etat.ia) return h || null;
    if (!s.ia || (etat.tic & 3) === 0) s.ia = etat.ia(etat, s);
    return s.ia;
  };
  const portait = etat.rondelle.porteur;
  etat.tic = (etat.tic || 0) + 1;
  const toutes = {};
  for (const s of etat.patineurs) {
    if (!s.surGlace) continue;
    const e = entreesDe(s);
    toutes[s.id] = e;
    if (e && e.tir && !s.auSol) s.charge = Math.min(BATON.charge, s.charge + PAS); else if (!(e && e.tir)) { if (!s.tenaitTir) s.charge = 0; }
    // Le harpon et l'élan : le bouton tir sans la rondelle, le bouton échec. Pour toi (`entrees`), un appui un peu trop tôt
    // attend `TAMPON_GESTE` s qu'il soit permis (l'élan ou le harpon qui reposent, le patineur qui se relève), puis se dit
    // refusé (`refus`) : jamais perdu sans retour. L'IA presse quand elle peut, elle n'a pas de tampon.
    const toi = !!entrees[s.id], tenu = toi || etat.humains.some(eq => etat.controles[eq] === s.id);   // tenu : le joueur que tu as, même entre deux images
    if (!tenu && (s.tamponEchec > 0 || s.tamponHarpon > 0)) s.tamponEchec = s.tamponHarpon = -1;
    if (etat.rondelle.porteur !== s.id) {
      // … sauf pour celui à qui la passe arrive : son tir tenu attend la rondelle (le tir sur réception), il ne harponne pas.
      const harpon = !!(e && e.tir && !s.tenaitTir) || (tenu && s.tamponHarpon > etat.t);
      // pour toi, une passe qui t'était adressée et ne roule plus vers toi (arrêtée, elle t'a dépassé) n'attend plus rien : ton X harponne
      const attend = etat.rondelle.passeVers === s.id && !(tenu && !recoitUnePasse(etat, s));
      if (harpon && s.harponRepos <= 0 && s.auSol <= 0 && !attend) {
        const p = leveraitLeBaton(etat, s);
        if (p) soulever(etat, s, p, ev); else { s.harpon = HARPON.duree; s.coup = null; }
        s.harponT = etat.t;
        s.harponRepos = reposDuHarpon(s);
        s.tamponHarpon = -1;
      } else if (toi && e && e.tir && !s.tenaitTir && !attend) s.tamponHarpon = etat.t + TAMPON_GESTE;
      // LE PETIT HARPON (`PETIT_HARPON`) : le joueur que tient un humain seulement (ses entrées, et le contrôle de son club) ;
      // ton appui sur le harpon ou l'échec passe devant lui.
      if (toi && etat.humains.includes(s.equipe) && etat.controles[s.equipe] === s.id && !(e && (e.tir || e.echec)) && !(s.tamponHarpon > etat.t) && !(s.tamponEchec > etat.t) && !attend) petitHarpon(etat, s, ev);
      // POUSSER DU PATIN (`BOTTE`) : Y sans la rondelle, elle dans ses patins.
      if (e && e.pied && !s.tenaitPied && dansLesPatins(etat, s)) botter(etat, s, e, ev);
      if (e && e.echec && e.recul && !s.tenaitEchec && s.elanRepos <= 0 && s.auSol <= 0) {
        // SE JETER DEVANT UN TIR (`PLONGE`) : couché en travers de son cap, il glisse sur son élan.
        s.auSol = s.couche = PLONGE.duree; s.coucheCap = s.cap; s.elanRepos = ECHEC.repos;
        ev.push({ type: 'plonge', qui: s.id });
      } else if ((!!(e && e.echec && !s.tenaitEchec) || (tenu && s.tamponEchec > etat.t)) && s.elanRepos <= 0 && s.auSol <= 0 && !s.aBout) {
        s.elan = ECHEC.duree; s.elanRepos = ECHEC.repos + (tienne(etat, s) ? ECHEC.tenu : 0); s.tamponEchec = -1; s.elanSur = null; ev.push({ type: 'elan', qui: s.id });
        souffler(s, SOUFFLE.charge);
        // Qui lui montre déjà le dos quand il s'élance (le lot 5) : la charge par-derrière ne se siffle que sur eux.
        s.elanDos = etat.patineurs.filter(q => q.surGlace && q.equipe !== s.equipe && dosTourne(s, q)).map(q => q.id);
        // Lancé pendant la feinte du porteur adverse : il a mordu (`FEINTE`), la charge ne le renversera pas.
        const p = etat.rondelle.porteur ? parId(etat, etat.rondelle.porteur) : null;
        s.mordu = p && p.equipe !== s.equipe && p.feinte > 0 ? p.id : null;
        if (s.mordu) { if (hyp(p.x - s.x, p.y - s.y) < FEINTE.pres) s.fige = FEINTE.fige; ev.push({ type: 'mordu', qui: s.id, sur: p.id, geste: 'echec' }); }
      } else if (toi && e && e.echec && !e.recul && !s.tenaitEchec) s.tamponEchec = etat.t + TAMPON_GESTE;
    }
    if (tenu && s.tamponEchec > 0 && s.tamponEchec <= etat.t) { s.tamponEchec = -1; ev.push({ type: 'refus', qui: s.id, geste: 'echec' }); }
    if (tenu && s.tamponHarpon > 0 && s.tamponHarpon <= etat.t) { s.tamponHarpon = -1; ev.push({ type: 'refus', qui: s.id, geste: 'harpon' }); }
    // LA GARDE (`GARDE`) : le poke check tenu, le bâton reste sorti. Avec la rondelle aux siens, ou une passe qui lui vient, ce bouton arme un tir
    { const p = etat.rondelle.porteur ? parId(etat, etat.rondelle.porteur) : null;
      s.garde = !!e && !!(e.garde || (e.tir && s.tenaitTir && tenu)) && !(p && p.equipe === s.equipe) && s.auSol <= 0 && s.elan <= 0 && !(s.fige > 0) && !etat.arret && !etat.mej && etat.rondelle.passeVers !== s.id; }
    manier(etat, s, e, ev);
    // Le tampon d'entrée : un appui de passe ou de tir sans la rondelle se mémorise pour la prise.
    // Pour celui qui attend une passe, il vaut tout le vol : l'appui pendant qu'elle roule compte à la prise.
    if (etat.rondelle.porteur !== s.id && etat.humains.includes(s.equipe)) {
      const vol = M && recoitUnePasse(etat, s) ? TAMPON_VOL : 0;
      // la passe ne vient plus (elle t'a dépassé, elle ralentit sous `PASSE_EN_ROUTE`, on l'a coupée) : ton tir ou ta passe
      // armés pour la prise gardent le tampon ordinaire (`TAMPON`), puis, sans prise, se sentent refusés (`perdu`)
      if (!vol && s.tamponPasse > etat.t) { s.tamponPasse = etat.t; if (tenu) s.passePerdue = etat.t + TAMPON; }
      if (!vol && s.tamponTir > etat.t) { s.tamponTir = etat.t; if (tenu) s.tirPerdu = etat.t + TAMPON; }
      if (s.passePerdue > 0 && s.passePerdue <= etat.t) { s.passePerdue = -1; if (s.tamponPasse >= 0 && tenu) ev.push({ type: 'refus', qui: s.id, geste: 'passe' }); }
      if (s.tirPerdu > 0 && s.tirPerdu <= etat.t) { s.tirPerdu = -1; if (s.tamponTir >= 0 && tenu) ev.push({ type: 'refus', qui: s.id, geste: 'tir' }); }
      if (e && e.passe && !s.tenaitPasse && !etat.changeTenu[s.equipe]) s.tamponPasse = etat.t + vol;
      if (e && e.tir && !s.tenaitTir && !e.harpon) s.tamponTir = etat.t + vol;
    }
    if (s.harpon > 0) { harponner(etat, s, ev); s.harpon -= PAS; }
    if (s.harponRepos > 0) s.harponRepos -= PAS;
    if (s.petitRepos > 0) s.petitRepos -= PAS;
    if (s.petit > 0) s.petit -= PAS;
    if (s.elan > 0) {
      s.elan -= PAS;
      if (s.elan <= 0 && s.elanSur == null && tienne(etat, s)) { s.elanRepos += ECHEC.manque.repos; s.vx *= ECHEC.manque.garde; s.vy *= ECHEC.manque.garde; }
    }
    if (s.elanRepos > 0) s.elanRepos -= PAS;
    patiner(s, toi && s.elan > 0 ? viserLEchec(etat, s, e) : e, etat.enJeu, !!etat.match && etat.match.periode >= 3);   // ta direction seulement, jamais celle de l'IA
  }
  collisions(etat, ev);
  accrocherLeBattu(etat, ev);
  for (const s of etat.patineurs) if (s.surGlace) { bander(s, s.rayon, PATIN.bande); patineurContreFilet(s); }
  const avantX = etat.rondelle.x, avant = { dernier: etat.rondelle.dernier, porteur: etat.rondelle.porteur };
  rondelle(etat, toutes, ev);
  if (M && !etat.arret && !M.ronde) horsJeu(etat, avantX, ev, avant);
  for (const Gd of etat.gardiens) gardien(etat, Gd, ev);
  for (const s of etat.patineurs) {
    const e = toutes[s.id];
    s.tenaitTir = !!(e && e.tir);
    s.tenaitPasse = !!(e && e.passe);
    s.tenaitEchec = !!(e && e.echec);
    s.tenaitFeinte = !!(e && e.feinte);
    s.tenaitPied = !!(e && e.pied);
    if (!s.tenaitTir) { s.charge = 0; s.leve = false; }
  }
  if (M && !M.ronde && etat.enJeu && !etat.arret) volee(etat, toutes, ev);
  // Le changement de joueur de chaque humain : SUR PASSE OU BOUTON (JP, 20 déc. 2026, sur carte : « Sur passe ou bouton »,
  // comme NHL 94 en manuel). Le jeu ne te change plus tout seul en défense : il le faisait 26 fois par minute de jeu, toutes
  // les 1,6 s en médiane, et ton intention se perdait. Restent : ta demande (Changer, ou la passe sans la rondelle), la
  // passe que tu donnes (tu joues le receveur), la rondelle prise par un des tiens, et ton joueur qui quitte la glace.
  if (M) for (const eq of etat.humains) {
    const ctl = etat.controles[eq];
    // Devenu le receveur à ce pas (`passer`) : le bouton de la passe, encore tenu, ne redemande pas un changement.
    if (etat.receveurAu && etat.receveurAu[eq] === etat.tic) { etat.changeTenu[eq] = true; continue; }
    const e = ctl ? entrees[ctl] : null;
    // Sans la rondelle, le bouton de la passe change de joueur (comme à la console) ; `changer` le fait aussi.
    // LE BOUTON TENU NE CHANGE QU'UNE FOIS (18 déc. 2026). L'écran adresse tes boutons à celui que tu tenais au début de
    // l'image : après un changement, le nouveau n'avait pas d'entrée, le bouton passait pour relâché, et l'image d'après
    // changeait encore (tenu 0,1 s, six changements, et l'on finissait sur l'un des deux au hasard). Tes boutons sont
    // à toi, pas à un joueur (`tesBoutons`) : sans entrée pour le nouveau, on lit celle que tu as donnée, et rien ne se redemande.
    const brute = (tesBoutons(etat, entrees, eq) || [])[1] || null;
    // La passe qui vient de partir n'est pas une demande, ni celle qu'on tape en attendant la rondelle (le une-deux).
    const attend = !!(ctl && recoitUnePasse(etat, parId(etat, ctl)));
    const veut = !!(brute && (brute.changer || (brute.passe && etat.rondelle.porteur !== ctl && !attend)));
    const demande = !!e && veut && !etat.changeTenu[eq] && !(e.passe && !e.changer && portait === ctl);
    etat.changeTenu[eq] = !!(brute && (brute.changer || brute.passe || brute.pied));   // Y tenu après le coup de patin ne change pas de joueur
    if (demande || !ctl || !parId(etat, ctl).surGlace) changerDeJoueur(etat, eq, demande, ev);
  }
}
/*
 * QUI Y SERA LE PREMIER (18 déc. 2026). Le changement de joueur prenait le plus proche de la rondelle à vol d'oiseau : en
 * défense, 4 fois sur 10 c'était un coéquipier dans le dos du porteur, qui ne le rattrape pas, alors qu'un autre était
 * du bon côté ; et sur une rondelle libre, celui qui finissait par la prendre n'était « le plus proche » que 4 fois sur
 * 10. C'est le problème de l'interception (la poursuite d'Apollonius : où deux mobiles arrivent en même temps) : on
 * avance la rondelle sur sa route (libre, elle glisse et ralentit du frottement de la glace ; portée, elle va comme son
 * porteur), par pas de `pas` s jusqu'à `horizon` s, et l'on rend le premier instant où le patineur peut y être — parti
 * d'où son élan le porte (`elan` s de sa vitesse), à `part` de sa pointe, sa lame longue de `lame` m. Celui qui est
 * couché se relève d'abord. Hors d'atteinte dans l'horizon : l'horizon, plus la distance qui reste.
 */
export const ARRIVEE = { pas: 0.1, horizon: 3, elan: 0.3, part: 0.85, lame: 1.0 };
export function rencontre(etat, s) {
  const R = etat.rondelle, p = R.porteur ? parId(etat, R.porteur) : null;
  const o = p || R, v = hyp(o.vx, o.vy), ux = v ? o.vx / v : 0, uy = v ? o.vy / v : 0;
  const frein = p ? 0 : RONDELLE.frottement * G, arret = frein ? v / frein : Infinity;
  const x0 = s.x + s.vx * ARRIVEE.elan, y0 = s.y + s.vy * ARRIVEE.elan, sol = Math.max(0, s.auSol || 0);
  let reste = Infinity, x = o.x, y = o.y;
  for (let t = 0; t <= ARRIVEE.horizon + 1e-9; t += ARRIVEE.pas) {
    const tt = Math.min(t, arret), d = v * tt - frein * tt * tt / 2;
    x = clamp(o.x + ux * d, -L / 2, L / 2); y = clamp(o.y + uy * d, -W / 2, W / 2);
    reste = hyp(x - x0, y - y0) - ARRIVEE.lame - s.p.vMax * ARRIVEE.part * Math.max(0, t - sol);
    if (reste <= 0) return { t, x, y };
  }
  return { t: ARRIVEE.horizon + reste / (s.p.vMax * ARRIVEE.part), x, y };
}
const tempsDArrivee = (etat, s) => rencontre(etat, s).t;
const arrivees = (etat, eq) => surGlace(etat, eq).map(s => [s.id, tempsDArrivee(etat, s)]).sort((a, b) => a[1] - b[1]);
export const premiersArrives = (etat, eq) => arrivees(etat, eq).map(x => x[0]);
/*
 * LE CHANGEMENT À LA VOLÉE (le lot 3 ; docs/sur-glace.md § 6). Un patineur qui demande le banc (`banc`, l'IA le décide
 * par les jambes, js/glace-ia.js) et arrive à `BANC.porte` m de sa porte sort ; au même instant, le plus reposé de son
 * groupe (les avants pour un avant, les défenseurs pour un défenseur), de la ligne la plus reposée du banc d'abord, saute
 * sur la glace par la même porte. Un pour un : jamais un patineur de trop. Le gardien qui revient (`Gd.retour`) prend la
 * place du premier qui sort, sans remplaçant. Toi, le patineur que tu joues sort de même s'il arrive fatigué à la porte.
 */
function volee(etat, entrees, ev) {
  for (const eq of ['A', 'B']) {
    const porte = porteDuBanc(eq), E = etat.equipes[eq], Gd = gardienDe(etat, eq);
    const boxe = new Set(etat.match.penalites.map(p => p.id));
    for (const s of etat.patineurs) {
      if (!s.surGlace || s.equipe !== eq || etat.rondelle.porteur === s.id || hyp(s.x - porte.x, s.y - porte.y) > BANC.porte) continue;
      const e = entrees[s.id];
      const toi = etat.humains.includes(eq) && etat.controles[eq] === s.id;
      if (!(e && e.banc) && !(toi && s.jambes < JAMBES.volee)) continue;
      if (Gd.retour) {
        sortir(s);
        Gd.retire = false; Gd.retour = false;
        Object.assign(Gd, { x: porte.x, y: porte.y, vx: 0, vy: 0, memoire: [] });
        ev.push({ type: 'volee', equipe: eq, sort: s.id, entre: null, gardien: true });
      } else {
        const g = s.poste === 'D' ? 'D' : 'F';
        const banc = etat.patineurs.filter(p => p.equipe === eq && !p.surGlace && !boxe.has(p.id) && (p.poste === 'D') === (g === 'D'));
        if (!banc.length) continue;
        // la ligne la plus reposée du banc, puis le même poste, puis les jambes
        const moyenne = l => { const b = l.map(id => parId(etat, id)).filter(p => banc.includes(p)); return b.length ? b.reduce((a, p) => a + p.jambes, 0) / b.length : -1; };
        // la ligne suivante dans l'ordre si elle a ses jambes, sinon la plus reposée du banc ; puis le même poste, puis les jambes
        const tgDe = l => l.reduce((a, id) => a + parId(etat, id).stats.tg, 0) / Math.max(1, l.length);
        // une ligne a déjà commencé d'entrer (un des siens sur la glace, un autre au banc) : elle finit d'entrer
        const commencee = E.lignes[g].findIndex((l, j) => j !== E.enPoste[g] && l.some(id => parId(etat, id).surGlace) && l.some(id => banc.includes(parId(etat, id))));
        const entre = commencee >= 0 ? commencee : ligneSuivante(g, E.lignes[g], E.enPoste[g], j => moyenne(E.lignes[g][j]), j => tgDe(E.lignes[g][j]));
        const ligne = new Set(E.lignes[g][entre]);
        const r = banc.slice().sort((a, b) => (ligne.has(b.id) - ligne.has(a.id)) || ((b.poste === s.poste && b.cote === s.cote) - (a.poste === s.poste && a.cote === s.cote)) || (b.jambes - a.jambes))[0];
        sortir(s);
        r.surGlace = true;
        Object.assign(r, { x: porte.x, y: porte.y, vx: 0, vy: -2, cap: -Math.PI / 2, auSol: 0, charge: 0, lachee: 0, harpon: 0, elan: 0, ia: null, memo: null });
        ev.push({ type: 'volee', equipe: eq, sort: s.id, entre: r.id });
        // La ligne entière est sur la glace : c'est elle qui est en poste.
        const sur = surGlace(etat, eq).filter(p => (p.poste === 'D') === (g === 'D')).map(p => p.id);
        const k = E.lignes[g].findIndex(l => l.length && sur.every(id => l.includes(id)));
        if (k >= 0 && k !== E.enPoste[g]) { E.enPoste[g] = k; E.presence = 0; }
      }
      if (etat.controles[eq] === s.id) changerDeJoueur(etat, eq, false, ev);
    }
  }
}
/* Un patineur qui sort par la porte de son banc. */
function sortir(s) {
  s.surGlace = false;
  Object.assign(s, { x: (s.equipe === 'A' ? -1 : 1) * BANC.x, y: W / 2 + 1.2, vx: 0, vy: 0, charge: 0, harpon: 0, elan: 0, feinte: 0, ia: null, memo: null });
}

/* Le changement de joueur : celui qui sera le premier à la rondelle (`premiersArrives`) ; demandé, le suivant si c'est déjà lui. */
function changerDeJoueur(etat, eq, demande, ev) {
  const proches = premiersArrives(etat, eq);
  if (!proches.length) { etat.controles[eq] = null; return; }
  let vers = proches[0];
  if (demande && vers === etat.controles[eq] && proches.length > 1) vers = proches[1];
  if (vers !== etat.controles[eq]) {
    // ton geste en attente (`TAMPON_GESTE`) te suit : tes boutons sont à toi, pas à un joueur
    const avant = etat.controles[eq] ? parId(etat, etat.controles[eq]) : null, apres = parId(etat, vers);
    if (avant && (avant.tamponEchec > 0 || avant.tamponHarpon > 0)) { apres.tamponEchec = avant.tamponEchec; apres.tamponHarpon = avant.tamponHarpon; avant.tamponEchec = avant.tamponHarpon = -1; }
    etat.controles[eq] = vers; etat.changeT[eq] = etat.t; ev.push({ type: 'changement', qui: vers, equipe: eq, demande });
    // les changements que TU as demandés, comptés : `essai_glace_doigt` les distingue de ceux que le jeu fait tout seul
    if (demande) (etat.changesDemandes ||= {})[eq] = (etat.changesDemandes[eq] || 0) + 1;
  }
}

/**
 * AVANCER le temps réel écoulé, en pas fixes. `entrees` : par id de patineur, { x, y, passe, tir, echec, changer } —
 * le bâton en coordonnées de glace (|·| ≤ 1), la passe (un appui ; sans la rondelle, le changement de joueur), le tir
 * (tenu : il charge ; lâché : il part ; sans la rondelle, le harpon), l'échec (l'élan d'une mise en échec). Rend les
 * événements du laps (le son, l'écran). Au plus un dixième de seconde d'un coup.
 */
export function avancer(etat, entrees, dt) {
  const ev = [], aveugles = etat.humains.filter(eq => !etat.controles[eq]);
  etat.reste += Math.min(0.1, Math.max(0, dt));
  while (etat.reste >= PAS - 1e-9) { etat.reste -= PAS; pas(etat, entrees, ev, aveugles); }
  return ev;
}

/** L'empreinte d'un état : les mêmes entrées sur la même graine la rendent pareille. */
export function empreinte(etat) {
  const r = x => Math.round(x * 1000);
  const R = etat.rondelle;
  const mots = [r(etat.t), r(R.x), r(R.y), r(R.z), r(R.vx), r(R.vy), R.porteur || '-',
    ...etat.gardiens.flatMap(g => [r(g.x), r(g.y)]),
    ...etat.patineurs.flatMap(s => [r(s.x), r(s.y), r(s.vx), r(s.vy), r(s.cap), r(s.auSol), r(s.jambes)]),
    etat.compte.tirs, etat.compte.buts, etat.compte.arrets, etat.compte.poteaux];
  if (etat.match) mots.push(etat.match.periode, r(etat.match.reste), etat.match.pointage.A, etat.match.pointage.B, etat.match.penalites.length);
  return entierDeGraine(mots.join(',')).toString(36);
}

/*
 * LA SAUVEGARDE AU SIFFLET (19 déc. 2026). `figer` écrit l'état entier en texte, `degeler` le relit : la suite se rejoue
 * au bit près, aux mêmes entrées et aux mêmes `dt` — check_glace_sauvegarde. Trois choses que JSON perdrait :
 *   — le dé, une fonction : ses quatre mots (`generateur`, js/util.js) ; l'IA, une fonction aussi, se rebranche à la lecture ;
 *   — les objets tenus à deux places (`memo.arret` de l'IA est `etat.arret`, comparé par identité) : chaque objet est
 *     écrit une fois dans une table, et les deux places pointent la même case ;
 *   — les nombres que JSON n'écrit pas (Infinity d'un arrêt de fin, NaN, −0, dont `atan2` tient compte) et `undefined`.
 */
export function figer(etat) {
  const vus = new Map(), table = [];
  const coder = v => {
    if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0) ? v : { $n: Object.is(v, -0) ? '-0' : String(v) };
    if (v === undefined) return { $u: 1 };
    if (v === null || typeof v !== 'object') return v;
    if (vus.has(v)) return { $r: vus.get(v) };
    if (!Array.isArray(v) && Object.getPrototypeOf(v) !== Object.prototype) throw new Error(`figer : ${Object.prototype.toString.call(v)} ne s'écrit pas`);
    const i = table.push(null) - 1;
    vus.set(v, i);
    table[i] = Array.isArray(v) ? v.map(coder) : Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x !== 'function').map(([k, x]) => [k, coder(x)]));
    return { $r: i };
  };
  coder(etat);
  return JSON.stringify({ de: etat.de.etat(), ia: !!etat.ia, table });
}
export function degeler(texte, ia = null) {
  const { de, ia: avecIA, table } = JSON.parse(texte);
  const objets = table.map(x => (Array.isArray(x) ? [] : {}));
  const lire = v => {
    if (v === null || typeof v !== 'object') return v;
    if ('$r' in v) return objets[v.$r];
    return '$n' in v ? Number(v.$n) : undefined;
  };
  table.forEach((x, i) => { if (Array.isArray(x)) x.forEach(y => objets[i].push(lire(y))); else for (const k in x) objets[i][k] = lire(x[k]); });
  const etat = objets[0];
  etat.de = generateur(etat.graine, de);
  etat.ia = avecIA ? ia : null;
  return etat;
}

/* ---------- les règles, écrites de là ---------- */
const kmh = v => Math.round(v * 3.6);
const dec = (v, n = 1) => v.toFixed(n).replace('.', ',');
/*
 * Ce que la glace fait, en phrases, chaque chiffre lu des constantes : l'écran les affiche de là. Les boutons y sont nommés
 * par l'appareil (`touches`) : ceux de la manette par défaut, ceux de l'écran au doigt (`TOUCHES_DU_DOIGT` ; la revue du
 * 21 déc. 2026 : « X », « Y », « LB » au téléphone, des boutons qu'il n'a pas). Au doigt, on ne patine pas à reculons.
 */
export const TOUCHES_DE_LA_MANETTE = { passe: 'A ou RT', tir: 'X', harpon: 'RB', echec: 'B', changer: 'Y', trio: 'Y', recul: 'LB tenu' };
export const TOUCHES_DU_DOIGT = { passe: 'Passe', tir: 'Tir', harpon: 'Harpon', echec: 'Échec', changer: 'Changer', trio: 'Trio', recul: null };
export function reglesDeLaGlace(touches = TOUCHES_DE_LA_MANETTE) {
  const T = touches;
  const arretDe = v => v * v / (2 * RONDELLE.frottement * G);
  return [
    `La patinoire fait ${dec(L, 1)} m sur ${dec(W, 1)} (${dec(200 * PIED, 0)} sur ${dec(85 * PIED, 1)} à la LNH) : rapetissée pour qu'une zone, ${dec(L / 2 - BLEUE, 1)} m de la bleue à la bande, ou la zone neutre, ${dec(2 * BLEUE, 0)} m, remplisse un écran 16:9 ; les coins sont des arcs de ${dec(COIN, 1)} m, la ligne de but est à ${dec(L / 2 - LIGNE_BUT, 2)} m de la bande.`,
    `La rondelle pèse ${Math.round(RONDELLE.masse * 1000)} g et perd ≈ ${dec(RONDELLE.frottement * G, 1)} m/s par seconde : une passe à ${kmh(BATON.passe)} km/h meurt après ${Math.round(arretDe(BATON.passe))} m, un tir à ${kmh(BATON.tirMax)} km/h traverserait ${Math.round(arretDe(BATON.tirMax))} m.`,
    `La bande rend ${Math.round(RONDELLE.bande * 100)} % de la vitesse qui la frappe, le poteau ${Math.round(RONDELLE.poteau * 100)} %, la maille du filet ${Math.round(RONDELLE.filet * 100)} %. Le long de la bande, elle perd ${Math.round(RONDELLE.longe * 100)} % de la poussée qui la frappe ; celle qui la frôle à moins de ${kmh(RONDELLE.colle)} km/h en travers ne rebondit pas : elle la longe, collée.`,
    `Un patineur ordinaire pèse ${PATIN.masse} kg (un vrai joueur, son poids à la LNH), pousse à ${dec(PATIN.accel)} m/s² jusqu'à ${kmh(PATIN.vMax)} km/h, et garde son erre : le bâton lâché, il ne perd que la moitié de sa vitesse en ${dec(Math.LN2 / PATIN.glisse)} s et glisse ${Math.round(distanceDErre(PATIN.vMax))} m de sa pointe ; le bâton à l'envers, il freine à ${PATIN.frein} m/s² de plus et s'arrête en ${dec(distanceDArret(PATIN.vMax))} m ; sa cote sur 20 fait sa pointe, à ±${Math.round(PATIN.ecart * 100)} % d'un 1 à un 20 (deux patineurs ne sont jamais loin l'un de l'autre), ses cotes Tir, Jeu, Défense et Robustesse son lancer, sa passe, son harpon et son équilibre.`,
    `Il pousse par coups de patin, une jambe puis l'autre : ${dec(2 * FOULEE.cadence)} par seconde au départ, ${dec(2 * (FOULEE.cadence + FOULEE.parVitesse * PATIN.vMax))} à pleine vitesse ; le coup pousse ${Math.round(FOULEE.coup * 100)} % plus fort que la moyenne, et l'entre-deux d'autant moins.`,
    `Ses lames tiennent ${PATIN.adherence} m/s² de côté : à pleine vitesse, le virage le plus serré fait ${dec(PATIN.vMax ** 2 / PATIN.adherence, 0)} m de rayon ; à l'arrêt, il pivote à ${PATIN.pivot} rad/s. Au doigt, ta direction à plus de ${Math.round(RELANCE.seuil * 57.3)}° de ta course fait mordre ses lames : sa glisse de côté se mange et il repart ${Math.round(RELANCE.accel * 100)} % plus franc dans la nouvelle direction (la manette garde la croix de NHL 94). Une présence coûte ${dec(JAMBES.usure)} jambes par seconde à fond, le banc en rend ${JAMBES.repos} ; sous ${JAMBES.changement}, ou après ${JAMBES.presence} s, la ligne change à l'arrêt de jeu. Sous ${FORME.seuil} jambes, il faiblit (la barre du nom le dit) : jusqu'à ${Math.round((1 - FORME.plancher) * 100)} % moins vite et moins fort au tir, son tir et sa passe plus écartés.`,
    `La lame tient la rondelle à ${dec(BATON.lame[0])} m devant ; plus loin que ${dec(PATIN.portee * PATIN.tenue)} m, elle est perdue. Une rondelle qui arrive à plus de ${kmh(BATON.reception)} km/h ne se prend pas : elle dévie. Une passe reçue à plus de ${kmh(SAUTILLE.vive)} km/h saute parfois de la lame : jusqu'à ${Math.round(SAUTILLE.part * 100)} % à un Jeu de 10, moins avec plus de Jeu, ${dec(SAUTILLE.presse)} fois plus souvent pressé, plus souvent du revers. Le harpon porte à ${dec(HARPON.portee)} m devant, ${dec(HARPON.duree, 2)} s, et repose ${dec(HARPON.repos)} s.`,
    `La passe part à ${kmh(BATON.passe)} km/h, plus ${dec(BATON.passeLoin)} m/s par mètre de plus, menée là où le coéquipier sera : celui que le bâton pointe à ${Math.round(PASSE.pointe * 57.3)}° près, sinon le mieux placé, jamais dans le vide. Elle arrive sur la lame d'un grand passeur, devant ou derrière le receveur pour un passeur ordinaire (±${dec(PASSE.etale * parametresDuPatineur({ jeu: 20 }).passe ** 2, 1)} m pour un Jeu de 20, ±${dec(PASSE.etale * parametresDuPatineur({ jeu: 4 }).passe ** 2, 1)} pour un 4). Elle part à l'appui du bouton. À travers un adversaire, un duel : quand elle touche sa lame ou son corps, il la coupe une fois sur deux à cotes égales, ${Math.round(PASSE.duel * 100)} % de plus ou de moins par point d'écart entre sa Défense et le Jeu du passeur (de ${Math.round(PASSE.duelMin * 100)} à ${Math.round(PASSE.duelMax * 100)} %). Le joueur visé présente sa lame : il la prend à ${dec(PASSE.tendue)} m d'elle, de tous les côtés ; un autre coéquipier sur sa route la laisse passer tant qu'elle file à plus de ${BATON.laisse} m/s ; le tir du poignet à ${kmh(BATON.tirMin)} km/h, le lancer frappé chargé ${dec(BATON.charge, 2)} s à ${kmh(BATON.tirMax)} km/h, le tir sur réception à ${Math.round(BATON.uneTemps * 100)} % du frappé sans charger ; dans la zone, le tir part toujours vers le filet attaqué et le bâton choisit à peu près où : penché, ce coin ; droit, le milieu du côté que le gardien ouvre. Où il va vraiment, c'est le tir du joueur : il s'étale de ±${Math.round(VISEE.etale * parametresDuPatineur({ tir: 20 }).precision ** 2 * 100)} cm pour un Tir de 20, ±${Math.round(VISEE.etale * 100)} pour un 10, ±${Math.round(VISEE.etale * parametresDuPatineur({ tir: 4 }).precision ** 2 * 100)} pour un 4, ${Math.round(VISEE.charge * 100)} % de plus au frappé chargé ; hors de la zone, il part où pointe le bâton.`,
    `Une mise en échec se chronomètre : le bouton d'élan pressé, elle renverse si le contact tombe dans ses ${Math.round(ECHEC.vif * 1000)} premières millisecondes et qu'on arrive à ${kmh(ECHEC.arrivee * PATIN.vMax)} km/h ou plus l'un vers l'autre (plus contre un plus lourd et un plus robuste, ${dec(CHUTE.bande)} fois moins contre la bande) ; plus tard, c'est une poussée. Le renversé reste ${dec(PATIN.sol)} s au sol et lâche la rondelle. Sans le bouton, une collision de course ne renverse jamais. L'élan du bouton pousse ${ECHEC.accel} fois plus fort pendant ${dec(ECHEC.duree, 2)} s. Ton élan se courbe vers l'adversaire visé, à ${Math.round(VISEE_ECHEC.cone * 57.3)}° près de ta direction et à ${VISEE_ECHEC.portee} m au plus, le porteur d'abord, là où il sera : de ${Math.round(VISEE_ECHEC.courbe * 57.3)}° au plus — sans direction, rien ne se courbe. Frapper qui n'a pas la rondelle depuis ${dec(ECHEC.recent)} s, ou par-derrière (qui te montrait déjà le dos quand tu t'es élancé) : deux minutes.`,
    `Le gardien de cote 10 voit la rondelle ${Math.round(GARDIEN.reaction * 1000)} ms en retard et couvre ${dec(GARDIEN.demi * 2, 2)} m des ${dec(FILET.large, 2)} m du filet (sa cote Arrêts le rend plus vif et plus large) ; il bouge à ${kmh(GARDIEN.vMax)} km/h au plus, comme un filtre : vers sa place, d'autant plus vite qu'il en est loin (${dec(GARDIEN.suivi)} par seconde, plus pour un grand gardien) — un va-et-vient lent de la rondelle, il le suit ; un rapide, il reste derrière, et le côté quitté est ouvert ; un tir qui vient, il n'y glisse qu'à ${Math.round(GARDIEN.surTir * 100)} % de sa vitesse : c'est où il est quand le tir part qui compte. La rondelle dans l'axe, à ${dec(GARDIEN.angle.mort)} m près, il reste au centre ; ailleurs, il ne prend que ${Math.round(GARDIEN.angle.loin * 100)} % (de loin) à ${Math.round(GARDIEN.angle.pres * 100)} % (de près) de l'angle, jusqu'à un rien au-delà du poteau : le tiers près des poteaux est à battre. Le porteur seul devant lui, il sort jusqu'à ${dec(GARDIEN.defi.sortie)} m. Un tir bas de moins de ${GARDIEN.papillon.pres} m, ou sa traversée sur une passe transversale, le met au sol en papillon ${dec(GARDIEN.papillon.duree)} s : il couvre le bas, et le haut à côté de sa tête passe ${Math.round(GARDIEN.papillon.trou * 100)} % du temps ; il gèle ${Math.round(GARDIEN.couvre * 100)} % de ses arrêts (${Math.round(GARDIEN.mitaine * 100)} % des tirs hauts, la mitaine), les autres rebondissent à ${Math.round(GARDIEN.rebond * 100)} % de la vitesse — de côté, vers le coin, selon sa cote Arrêts. À angle fermé, il colle au poteau ; une rondelle libre sous ${GARDIEN.lente} m/s à ${dec(GARDIEN.demiCercle)} m de son filet, il va la couvrir s'il y est le premier ; le porteur qui arrive à ${dec(GARDIEN.harpon.portee)} m de lui, il le harponne (une chance sur ${Math.round(1 / (GARDIEN.harpon.chance + GARDIEN.harpon.parArret * 10))} à une cote de 10).`,
    `Le hors-jeu se siffle à l'entrée de la zone quand on y porte la rondelle ; lancée ou passée dedans, il est différé, levé si les attaquants ressortent, sifflé s'ils la touchent. Dégagement refusé : tu lances de ta moitié et la rondelle franchit au complet la ligne de but adverse sans être touchée. Aux points de mise en jeu, si ton joueur va l'avoir le premier, le jeu continue. Une course égale va à la défense. En désavantage au départ du lancer, tu peux dégager. Trois périodes, puis ${MATCH.prolongation / 60} minutes à ${MATCH.surglaceOT} contre ${MATCH.surglaceOT}, puis ${MATCH.rondesFusillade} tirs de barrage et la mort subite ; en séries, la prolongation à cinq, autant qu'il en faut. Une punition suit la période, comme à la LNH (deux minutes sur vingt) : une mineure dure ${Math.round(PUNITION.part * 100)} % de la période, ${Math.round(MATCH.periode * PUNITION.part)} s de jeu à des périodes de ${MATCH.periode / 60} min ; la majeure de la bagarre, ${dec(PUNITION.majeure)} fois plus.`,
    `La mise en jeu : les deux centres face à face au point, personne d'autre dans le cercle (${dec(POINT.r, 2)} m de rayon), les ailiers sur ses traits, les défenseurs de l'attaque à ${dec(MEJ.bleue)} m en dedans de la bleue ; la rondelle tombe après ${dec(MEJ.chute)} s, quand le curseur passe au milieu de la zone verte. Chaque centre vaut sa force aux mises en jeu × ${dec(MEJ.jeu)}, plus un dé × ${dec(MEJ.hasard)}, plus ton bouton : +${dec(MEJ.timing, 2)} à ${Math.round(MEJ.plateau * 1000)} ms de la chute ou moins, puis de moins en moins, rien à ${Math.round(MEJ.fenetre * 1000)} ms avant ou après ; un appui plus tôt ne compte pas (tu peux réappuyer), le premier dans la fenêtre compte. L'IA ne presse pas : sans ton appui, la force et le dé décident. Gagnée par plus de ${dec(MEJ.nette, 2)}, la rondelle part vers le coéquipier que le bâton pointe (au neutre, droit derrière : le défenseur) ; plus serrée, elle reste libre au point, à qui la prend.`,
    `La rondelle a une hauteur : dans leur zone, le tir monte à ${dec(HAUTEUR.haut, 2)} m. Touché, sans charge, c'est le tir du poignet, à ${kmh(BATON.tirMax * POIGNET.vitesse)} km/h et le plus juste ; tenu plus de ${dec(POIGNET.a * BATON.charge, 2)} s, le frappé, jusqu'à ${kmh(BATON.tirMax)} km/h et plus large ; sur réception, le bouton tenu, en haut. Le gardien tombe en papillon devant un tir bas qu'il voit venir de moins de ${GARDIEN.papillon.pres} m : le bas est fermé, le haut à côté de sa tête passe ${Math.round(GARDIEN.papillon.trou * 100)} % des fois. Encore debout (masqué par un écran, ou les ${dec(GARDIEN.papillon.descente, 2)} s qu'il met à tomber), il ne couvre au ras de la glace que ${Math.round(GARDIEN.papillon.basDebout * 100)} % de sa largeur ; qui glisse de côté, le bas passe ${Math.round(GARDIEN.trous.basGlisse * 100)} % des fois. Ailleurs, le poignet monte à ${dec(BATON.hauteurMin)} m/s, le frappé chargé à ${dec(BATON.hauteurMax)} m/s (±${dec(BATON.ecartHauteur)}). La gravité la ramène, le sol lui rend ${Math.round(RONDELLE.rebondSol * 100)} % ; la barre est à ${dec(FILET.haut, 2)} m, la vitre à ${dec(RONDELLE.vitre)} m (par-dessus, hors jeu) ; une passe dont la ligne est barrée se soulève à ${dec(BATON.soulevee)} m/s ; au sol seulement, elle se prend. Le gardien laisse passer ${Math.round(GARDIEN.trous.haut * 100)} % des tirs dans le coin du haut, ${Math.round(GARDIEN.trous.bas * 100)} % au ras de la glace (${Math.round(GARDIEN.trous.cinq * 100)} % entre les jambières), ${Math.round(GARDIEN.trous.corps * 100)} % sur le corps.`,
    `Le bras levé (le hors-jeu différé), un attaquant dans la zone ne prend la rondelle que s'il la vise : le bâton poussé vers elle, à ${Math.round(VISE.appui * 100)} % au moins, à ${Math.round(VISE.cone * 57.3)}° près. La rondelle hors de la zone et un coéquipier dedans, ta lame ne la ramène pas dans la zone : elle la prend dehors. Hors de la zone d'attaque, le tir part où pointe le bâton : le lancer au fond, le dégagement le long de la bande.`,
    `Un patineur, de l'une ou l'autre équipe, sur la ligne de la rondelle au gardien (à ${dec(GARDIEN.ecranPres)} m de lui ou plus, la rondelle à ${GARDIEN.ecranLoin} m ou plus) fait l'écran : le gardien la voit ${Math.round(GARDIEN.ecran * 1000)} ms plus tard encore. Un tir qui frappe une lame à moins de ${BATON.devant} m du filet dévie (±${Math.round(BATON.devie * 57.3)}°, écart-type) et garde ${Math.round(BATON.garde * 100)} % de sa vitesse.`,
    `À reculons, la pointe et la poussée valent ${Math.round(PATIN.recul * 100)} %. Le souffle, la jauge sous ton joueur, va de 0 à 100 : une charge en prend ${SOUFFLE.charge}, une feinte ${SOUFFLE.feinte} ; il remonte ${dec(SOUFFLE.delai)} s après, de zéro à cent en ${SOUFFLE.retour} s, jusqu'aux jambes de la présence (au moins ${SOUFFLE.plancher}) ; vidé, ni charge, ni feinte avant ${SOUFFLE.reprise} ; en tournant à vitesse moyenne, les croisés poussent ${Math.round((PATIN.croise - 1) * 100)} % plus fort ; couper sec coûte ${Math.round(PATIN.virage * 100)} % de vitesse par radian ; un patineur plus léger que ${PATIN.masse} kg tourne un peu plus court (${Math.round(PATIN.agilite * 100)} % au plus), un plus lourd frappe plus fort sans patiner moins vite. Un harpon raté par-derrière sur le porteur l'accroche une fois sur ${Math.round(1 / HARPON.trebuche)} : deux minutes, ou un tir de punition sur une échappée. Le gardien se retire pour un sixième attaquant (l'IA, dans les ${dec(DESERT.depuis[1] * 20)} dernières minutes au cadran, menée d'un but, ${dec(DESERT.depuis[2] * 20)} menée de deux) ; une charge contre la bande pèse ${dec(CHUTE.bande)} fois ; une punition ne tombe que sur une charge voulue, le bouton pressé.`,
    `La lame tient la rondelle du côté de la main du joueur, à ${Math.round(BATON.cote * 100)} cm (un gaucher à gauche, comme la LNH le dit). Le revers — la rondelle de l'autre côté du corps, ou lancée à plus de ${Math.round(REVERS.angle * 57.3)}° du cap vers ce côté — part à ${Math.round(REVERS.tir * 100)} % de la vitesse et ${dec(REVERS.ecart)} fois plus écarté (la passe, ${Math.round(REVERS.passe * 100)} % et ${dec(REVERS.ecartPasse)} fois) ; le tir sur réception ne part que du coup droit. Plus lent que ${kmh(PROTEGE.vitesse)} km/h, un adversaire à ${dec(PROTEGE.pres)} m, le porteur protège : sa lame passe de l'autre côté du corps, et un harpon qui doit passer par son corps réussit ${Math.round(PROTEGE.harpon * 100)} % aussi souvent. Avec la rondelle, la lame part avant le corps : change de direction, elle va tout de suite de ce côté, jusqu'à ${dec(MANIEMENT.portee)} m, pendant que ton joueur tourne avec son erre ; un aller-retour vif de la direction feinte le gardien, qui pousse sur le premier mouvement de la rondelle et ne peut plus revenir (un grand gardien mord moins) ; tout droit, rien ne bouge ; la bouger sous un bâton collé peut la perdre, moins pour un manieur. La feinte déporte la lame de ${dec(FEINTE.ecart)} m pendant ${dec(FEINTE.duree, 2)} s (${dec(FEINTE.repos)} s avant la suivante), et ton joueur de ${dec(FEINTE.pas)} m du même côté. Ce que l'autre fait décide, sans dé : un harpon, un bâton soulevé ou une charge, en cours quand elle part ou lancés pendant elle, ratent, et celui qui s'est commis, à ${FEINTE.pres} m, reste planté ${dec(FEINTE.fige, 2)} s ; le défenseur qui attend n'est pas pris, et son harpon d'après se joue comme sans elle ; le gardien, qui suit la rondelle avec son retard, est emporté de ce côté : ramenée de l'autre, elle y trouve le filet ouvert. La passe laissée, le bâton tiré vers l'arrière : un coéquipier qui te suit, à ${LAISSEE.portee} m au plus et lancé à ${kmh(LAISSEE.suit)} km/h, la trouve à ${dec(LAISSEE.vitesse)} m/s.`,
    `Collé au porteur, de côté (ni devant lui ni dans son dos, à ${dec(LEVE.pres)} m au plus), ${T.harpon} lui soulève le bâton et lui prend la rondelle : sans contact ni punition, ${Math.round(LEVE.force * 100)} % de ce qu'un harpon ouvert réussirait, qu'il protège ou non (le harpon, lui, passe par son corps ${Math.round(PROTEGE.harpon * 100)} % aussi souvent). Un harpon raté a ses fautes, deux minutes : par-derrière sur un porteur lancé à plus de ${kmh(FAUTES.rapide)} km/h, l'accrochage (${Math.round(FAUTES.accroche * 100)} %) ; en fonçant sur lui à plus de ${kmh(FAUTES.fonce)} km/h, le cinglage (${dec(FAUTES.cinglage * 100)} %) ; à travers son corps, le bâton élevé (${Math.round(FAUTES.eleve * 100)} %).`,
    `Passe un défenseur de vitesse, la rondelle sur ta lame : il t'accroche ${Math.round(BATTU.chance * 100)} fois sur 100, plus souvent s'il défend mal. Deux minutes, et tu gardes la rondelle tant qu'ils n'y touchent pas.`,
    `Le poke check tenu (${T.harpon}, sans la rondelle) garde ton bâton sorti à ${dec(GARDE.loin)} m, vers la rondelle ou du côté que tu pointes : il coupe les passes qui y passent, et l'ordinateur évite ces lignes. Il te coûte ${Math.round((1 - GARDE.vMax) * 100)} % de ta pointe.`,
    `Le double-échec : la mise en échec donnée pendant le coup de bâton, le manche à deux mains, pèse ${dec(DOUBLE.force, 2)} fois et se siffle ${Math.round(DOUBLE.siffle * 100)} fois sur 100 : deux minutes. Après le sifflet, le bouton d'échec à ${dec(RUDESSE.portee)} m d'un adversaire le bouscule : la rudesse, deux minutes sur-le-champ.`,
    `Se jeter devant un tir : sans la rondelle, ${T.recul ? `${T.echec} en reculant (${T.recul})` : 'à la manette ou au clavier, la mise en échec en reculant'} te couche ${dec(PLONGE.duree)} s en travers de ton cap ; ton corps bloque sur ${dec(PLONGE.long)} m les tirs plus bas que ${Math.round(PLONGE.haut * 100)} cm, puis tu te relèves.`,
    `La bagarre : après une mise en échec de plus de ${Math.round(CHUTE.seuil * BAGARRE.gros)} kg·m/s ou une punition, deux joueurs de Robustesse ${surCent(BAGARRE.robuste + 1)} ou plus peuvent laisser tomber les gants, plus souvent s'ils passaient du temps au cachot à la LNH (jusqu'à ${BAGARRE.pimMax} fois pour ${BAGARRE.pimMax * BAGARRE.pim} minutes par match) ; une par joueur, jamais en prolongation. ${dec(BAGARRE.duree)} s de duel : martèle ${T.passe} ou ${T.tir}, chaque coup pèse ta Robustesse et ta masse ; l'IA frappe ${BAGARRE.cadence} fois par seconde. ${BAGARRE.minutes} minutes chacun, coïncidentes : les deux clubs restent à cinq.`,
    `À l'arrêt de jeu, ${T.trio} choisit ton trio, sauf après ton propre dégagement refusé : tes joueurs restent sur la glace jusqu'à la mise en jeu. À la volée, la rondelle loin, la ligne qui passe sous ${JAMBES.volee} jambes file à la porte de son banc, s'il y en a une à ${JAMBES.frais} au banc (l'IA comme tes coéquipiers ; toi, fatigué, tu y patines) ; à ${dec(BANC.porte)} m de la porte, l'un sort et le plus reposé entre, au même instant : jamais un patineur de trop. Les bancs sont à ${BANC.x} m du centre, chacun du côté de son filet de la première période : en deuxième, la présence est plus longue. Le gardien remis en jeu revient quand un patineur sort.`,
    `L'obstruction sur le gardien : un attaquant debout qui entre dans le gardien dans son enclave (${dec(FILET.enclave, 2)} m) le bouscule ; un but dans ce filet moins de ${dec(OBSTRUCTION.fenetre)} s après est refusé, et la mise en jeu va à la zone neutre ; entré à plus de ${kmh(OBSTRUCTION.fort)} km/h sans aller à la rondelle, ou une mise en échec qui le vise, deux minutes ; celle qui visait un autre et dont l'erre le touche ne coûte que le but. Poussé dedans par un adversaire, ou au sol, il n'y est pour rien.`,
    `Le contournement du filet : sorti de derrière, la lame à côté du poteau (${dec(CONTOUR.avant)} m devant la ligne des buts au plus, ${dec(CONTOUR.cote)} m du poteau au plus), le tir la glisse au ras du poteau ; le gardien qui le couvre l'arrête, celui resté à l'autre arrive trop tard.`,
    `Le plongeon désespéré : un tir qu'il n'atteindra pas en glissant, mais à ${dec(PLONGEON.portee, 2)} m de plus, le gardien plonge de ce côté ; tendu de tout son long, il en laisse passer ${Math.round(PLONGEON.trou * 100)} % et ne gèle rien, puis il reste couché ${dec(PLONGEON.sol)} s.`,
    `La passe par la bande : le bâton pointé vers la bande droite, là où la rondelle rebondie trouvera un coéquipier ; elle vise son reflet, la bande ne rendant que ${Math.round(RONDELLE.bande * 100)} % de la vitesse en travers. Celui que le bâton pointe droit la reçoit d'abord.`,
    `Pousser la rondelle du patin : libre dans tes patins (à ${dec(BOTTE.portee, 2)} m de ton corps, pas devant ta lame, à moins de ${kmh(BOTTE.max)} km/h de toi), ${T.changer} sans elle la ramène sur ta lame ; le bâton poussé, elle part de ton patin à ${kmh(BOTTE.vitesse)} km/h de plus que toi, vers un coéquipier. Poussée du patin dans le filet sans qu'un bâton l'ait touchée depuis : le but est refusé.`,
    `Le tir instantané : ${T.tir} touché d'un coup, du coup droit, moins de ${dec(SNAP.fenetre)} s après avoir pris la rondelle, part sans armer à ${kmh(BATON.tirMax * SNAP.vitesse)} km/h (le poignet : ${kmh(BATON.tirMax * POIGNET.vitesse)}), un peu moins juste ; plus tard, le même appui est un tir du poignet. Le sniper (son Tir et sa Précision ensemble au haut de l'échelle, au plein à 20) le prend jusqu'à ${dec(SNIPER.fenetre, 2)} s plus tard, vise jusqu'à ${Math.round(SNIPER.coin * 100)} cm plus près du poteau et ${Math.round(SNIPER.haut * 100)} cm plus près de la barre : là où un tireur ordinaire, plus étalé, sortirait du cadre.`,
    `Le gardien qui garde un tir gèle la rondelle s'il a un adversaire à moins de ${dec(GARDIEN.relance.pres)} m ou personne à qui la donner ; sinon, il la passe à un coéquipier et le jeu continue.`,
    `Le gardien joue la rondelle libre derrière son filet, plus lente que ${kmh(GARDIEN.jouer.lente)} km/h, s'il y est le premier : une remise au coéquipier ouvert, sinon le long de la bande, puis il revient. Derrière sa ligne, il ne la joue que dans le trapèze (${dec(2 * GARDIEN.jouer.trapeze[0] / PIED, 0)} pieds de large à la ligne des buts, ${dec(2 * GARDIEN.jouer.trapeze[1] / PIED, 0)} à la bande) : dehors, deux minutes. Un tir au but est un arrêt ou un but, comme la LNH les compte ; un but, et les coéquipiers du buteur se regroupent ${dec(CELEBRATION.duree)} s.`,
  ];
}
