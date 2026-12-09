# V35 · Le jeu refait — la page d'ensemble

9 déc. 2026. Pas encore un devis : ce que le jeu devient, tranché à partir de trois propositions (la run, les cartes, les saisons et les événements) et de quatre prototypes mesurés (`docs/refonte-v35.md`, partie 7). **Rien de ce qui suit n'est mesuré** ; chaque chiffre est une cible. Un match jouable se bâtit hors du dépôt pour que JP juge en jouant ; le devis, avec « Ce qui part », vient après.

## Les mots de JP

*Le roguelike a tellement changé que tu peux pas te fier à nos anciens choix […] tu peux sortir du moule, fais un jeu où les cartes ont vraiment du pouvoir, des événements aléatoires, des saisons « thématiques » avec des règles (% mort de joueur si jambes basses et hits forts, même décennie ou année, ou club à travers les années, etc.). Adjoints consommables.* Puis : *perdu, ou genre mort pour la run dans une saison Blood Bowl. Fais un jeu.* Avant : *un genre de roguelike avec des « tours » de décision, card game style, qui influence le moteur* ; des données lisibles dont on **déduit**.

Les règles de `.claude/rules/rogue.md` ne sont donc plus des murs : chacune se garde pour une raison, ou part.

## Le jeu en une phrase

T'as une saison écourtée pour amener un club poche aux séries ; chaque semaine tu vois tes matchs et tu décides lequel tu joues à fond, avec des cartes que portent tes joueurs — en sachant qu'ils peuvent y rester.

## Le match : des tours, des cartes qui font arriver des choses

- **Des tours** : 3 un soir ordinaire, 9 dans un gros match. Les deux clubs choisissent en même temps une **unité de tête** (un trio et une paire) et jusqu'à deux cartes.
- **Une carte ne pousse aucun pourcentage : elle pose un événement nommé**, que le moteur résout avec les vraies cotes — un joueur, un instant, une ligne dans la feuille (« Échappée de Lafleur, 14:32 : but »). C'est la leçon des quatre prototypes : un multiplicateur étalé disparaît dans le bruit. L'unité de base est la **chance de qualité** ; chacune remplace deux tirs ordinaires, pour garder un pointage de hockey.
- **Le paquet, c'est tes joueurs** : chaque badge Argent ou plus donne sa carte, qui exige ce **porteur** dans l'unité de tête. Bâtir son club, c'est bâtir son paquet ; perdre le porteur, c'est perdre la carte.
- **Le souffle** (0 à 4 par unité) paie le soir ; **les jambes** paient sur la run. Jouer « à bout » coûte des jambes et ouvre le risque.
- **La pression** (0 à 3) s'installe et s'encaisse ; un but contre la casse.
- **Les adjoints sont des consommables** : de vrais coachs du bassin, à charges, trois à la ceinture. Les pièces à marches partent.
- **L'adversaire joue la même règle**, tout son état public ; on lit ses joueurs, son souffle, son gardien, jamais une intention annoncée.
- **On ne récite jamais le résultat** : ni « +0,3 but », ni pourcentage de victoire. Seul le risque de perdre un joueur s'affiche en pourcentage, avant de jouer.

Trente cartes sont écrites (ordinaires ≈ 0,2 but, fortes ≈ 0,45, rares ≈ 0,9 ; des malédictions qui encombrent la main) : Tir sur réception, L'ombre, Le policier, Le vidéo, Vider le réservoir, Le vol, Retirer le gardien, La chicane…

## La run : une saison écourtée, en semaines

- **48 matchs**, comme les vraies saisons de 1994-95 et 2012-13 : quatre quarts de trois semaines, quatre matchs par semaine, une ligue de 16 tirée du thème ; les séries à huit, en 3 de 5. Cible : 1 h 45 la saison, 2 h 30 avec la Coupe (quatre à cinq heures aujourd'hui).
- **Chaque semaine** : trois soirs ordinaires et un gros match, dont tu poses l'affiche ; la dernière semaine du quart, c'est le rival. Ce que tu dépenses ce soir, tu ne l'as pas pour le gros match — le seul choix que les prototypes ont sorti du bruit.
- **Le lundi**, un geste parmi trois : le congé, le marché, l'événement.
- **Ce qui finit une run** : le proprio (un objectif par quart, la ligne du classement) et une série perdue. Un effectif décimé ne finit rien lui-même.
- **Perdre un joueur** : partout à faible taux, seulement pour un joueur envoyé à bout, toujours annoncé ; le thème l'amplifie. Les réservistes deviennent des vies de rechange.

## Les saisons thématiques

Une saison fixe **le bassin** (d'où viennent tes joueurs et tes adversaires) et pose **une ou deux règles** qui changent une décision. Trois offertes au départ. Vingt sont écrites, comptées dans les données ; pour commencer : **Une seule année**, **Les années 80** (quatre buts par club, un gardien ne joue pas deux soirs de suite), **La dynastie** (toutes les éditions d'une franchise). Puis La trappe, Tête nue, Les Broad Street, La cuvée, Seize victoires…

**À mort** (la saison Blood Bowl), le risque affiché sur chaque joueur avant la mise au jeu : `(60 − jambes) × (mises en échec par match de l'adversaire ÷ 20) ÷ 10`, borné à 12 %, zéro à 60 de jambes et plus. Jambes 20 contre un club à 40 coups : 8 %.

**Un hasard juste** : aucune perte sans un chiffre vu d'avance et un geste qui l'aurait évitée ; une perte définitive au plus par match, deux par quart, aucune dans les cinq premiers matchs.

## Les événements

Au lundi, à l'entracte ou sur un seuil : un déclencheur lisible, deux ou trois options qui coûtent toutes quelque chose, une trace à l'écran. Les histoires d'aujourd'hui s'y fondent (une voix, un fait vrai). Trente sont écrits, dont : Roy laissé devant le filet (2 déc. 1995), Lindros qui refuse (1991), la grève d'avril 1992, les oreillons de 2014, le bâton de McSorley (1993), trop de joueurs à Boston (1979), la panne du Garden (1988), Ayres (2020).

## Ce que les données permettent, et pas

Les données vont de **1970-71 à 2025-26** (55 saisons, 1 396 clubs-saisons), pas plus tôt : « les six d'origine » et « la classe de 67 » sont des franchises à travers 1970 et après, pas l'époque. Pas de nationalité, de repêchage ni de stat de séries. Les mises en échec ne sont comptées que depuis 2005-06 ; avant, la formule de « À mort » repose sur une estimation, à dire à l'écran.

## Ce qui part, ce qui reste (à confirmer au devis)

**Part** : les pièces à marches (`MARCHES`, `bancDuMatch`), l'intention du duel (`INTENTIONS`, `intentionDuDuel`, `FORCE_DUEL`), l'élite et son enjeu, les trois objectifs par quart, la règle du coach en jetons, les pochettes du bureau, `BANC_DES_SERIES`, les 82 matchs et la ligue de 32, « un match lancé est joué ». **Reste** : le cœur pur et les robots, la ligue sur ses propres dés, le plafond et le rachat, le gardien du soir, les portes et l'échange, le ballottage, le direct et le sommaire.

## L'ordre

1. Un match jouable au téléphone, hors du dépôt : neuf tours, seize cartes, trois adjoints, la règle « À mort ». JP juge en jouant.
2. S'il dit oui : le devis sur le gabarit, « Ce qui part » nommé, `/revue-design`, puis le code, par tranches.
3. Les robots prouvent chaque étage : celui qui lit bat celui qui joue d'office ; le prudent ne perd personne ; les buts et les tirs restent ceux du hockey.
