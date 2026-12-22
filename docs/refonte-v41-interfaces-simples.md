# V41 · Des interfaces plus simples, dans tous les modes (le devis)

Aucun code du jeu n'est touché ici. Les planches sont dans `docs/maquettes/v41/`.

## 1. Ce que JP a dit

JP, 22 déc. 2026, dans l'ordre :

1. *Aussi, interfaces, tous modes, plus simples, a la nhl 26*
2. *Pour cette fois, choisis à ma place*. La direction A, « La une », avait été choisie pour lui.
3. *Je veux une entre deux, plus clean, mais pas nécessairement tout différent le ui*. **C'est la direction maintenant.** Elle remplace A.

Avant, sur l'habillage de Sur glace : *j'aime la gameclock de A, mais les menus de C avec le côté plus carré* (`docs/captures/glace-habillage/final.png`). Ce choix tient : les coins droits de Sur glace viennent de là.

**Notre interprétation du point 3, à confirmer par JP sur les planches :** l'écran d'aujourd'hui, nettoyé. Chaque chose reste où un joueur la cherche déjà.

## 2. Ce que le joueur ressent

« C'est mon écran, en plus clair. » Le pic reste sur la glace, à l'ouverture d'une pochette et au but ; un menu est le jour ordinaire, donc rapide. Le détail existe encore, un toucher plus loin.

### L'inventaire d'aujourd'hui

62 écrans à 390 × 844, mesurés par `docs/maquettes/v41/inventaire.mjs` sur la 4.307.0 (b91bfc7d) ; les chiffres bruts sont dans `inventaire.json`. Quatre sont le jeu lui-même et restent hors classement ; les règles se comptent donc sur 58. Le rang additionne les choix (divisés par 9) et les mots (divisés par 60).

**Limites.** Un état par écran, une seule partie, au téléphone seulement. Un joueur d'une liste compte pour un choix. La dernière colonne est **notre jugement**, pas une mesure : personne n'a suivi de vrais joueurs.

| Rang | Écran | Choix | Blocs | Mots | Tailles de texte (px) | Action principale | Ce qu'on ne regarde presque jamais (jugement) |
|---|---|---|---|---|---|---|---|
| 1 | Rogue, Alignement | 36 | 10 | 156 | 3 (12,5 à 17) | aucune | La barre des vues en double (Points, Jeu, Forme) ; les badges d'un joueur qu'on ne déplace pas |
| 2 | 82-0, Joueurs | 29 | 8 | 173 | 4 (12,5 à 17) | aucune | Les colonnes après les points ; le choix « Vraie saison » |
| 3 | Sur glace, pause, Joueurs | 28 | 10 | 175 | 5 (12,5 à 20) | Reprendre, à 96 % | Les zéros des joueurs qui n'ont pas joué |
| 4 | Sur table, tournoi, Joueurs | 28 | 6 | 169 | 4 (12,5 à 17) | aucune | Le temps de glace estimé, les tirs |
| 5 | Sur table, les règles | 4 | 3 | 294 | 4 (12,5 à 17) | aucune | Tout ce qui ne répond pas à la question du moment |
| 6 | 82-0, Ligue | 28 | 8 | 132 | 4 (12,5 à 20) | Jouer les séries, à 23 % | Les clubs loin du sien |
| 7 | Rogue, Ligue | 25 | 22 | 137 | 3 (12,5 à 17) | aucune | Les matchs joués et l'écart, un soir ordinaire |
| 8 | Rogue, Ce soir | 18 | 11 | 166 | 6 (12,5 à 38) | Au match AUX CARTES · ENVIRON , à 89 % | L'affiche éteinte, l'analyste, le prix des pochettes trop chères, le cran de la ligue |
| 9 | Sur glace, pause, Trios | 25 | 23 | 116 | 5 (12,5 à 20) | Reprendre, à 96 % | Les jambes à 100 |
| 10 | Sur glace, avant-match, Trios | 21 | 20 | 133 | 5 (12,5 à 20) | Le match ›, à 96 % | Les quatre cotes de chaque joueur |
| 11 | Les règles du site | 1 | 1 | 261 | 2 (15 à 20) | aucune | Les sections des autres modes que le sien |
| 12 | Rogue, Masse | 21 | 4 | 109 | 4 (12,5 à 17) | aucune | Les pochettes, déjà à Ce soir ; l'édition de la carte |
| 13 | Sur glace, avant-match, Clubs | 26 | 19 | 73 | 6 (12,5 à 26) | Les trios ›, à 96 % | Les six boutons du hasard, les sept cotes par club |
| 14 | Sur table, repêchage | 20 | 12 | 112 | 4 (12,5 à 20) | aucune | Les six cotes de chaque joueur, le nom du genre |
| 15 | 82-0, prêt, Lignes | 19 | 16 | 117 | 6 (10,4 à 20) | Lancer la saison · 82 matchs, à 89 % | Les cotes tir, passe, défense de chacun |
| 16 | 82-0, repêchage | 21 | 13 | 103 | 5 (12,5 à 20) | aucune | Les compteurs des positions encore vides |
| 17 | 82-0, saison, Lignes | 16 | 3 | 121 | 4 (12,5 à 20) | Jouer les séries, à 18 % | Les lancers, l'écart de pointage |
| 18 | Sur table, prêt, Lignes | 21 | 21 | 85 | 5 (12,5 à 20) | Au tournoi sur table · 6 clubs, à 89 % | Les cinq cotes de chacun, les salaires une fois signés |
| 19 | 82-0, le bilan | 15 | 19 | 123 | 6 (12,5 à 38) | Jouer les séries, à 45 % | La fiche et le rang, écrits deux fois ; copier, rejouer |
| 20 | Rogue, Mon club | 16 | 22 | 113 | 3 (12,5 à 17) | aucune | Les matchs joués, le différentiel |
| 21 | Rogue, la vue du quart | 9 | 7 | 155 | 5 (12,5 à 20) | Ce soir MATCH 22 · À ANAHEIM, à 89 % | L'explication de la règle, après la première fois |
| 22 | Sur table, prêt, Joueurs | 16 | 12 | 107 | 5 (12,5 à 20) | Au tournoi sur table · 6 clubs, à 89 % | Tout le repêchage, qui est fini |
| 23 | Rogue, le départ | 11 | 13 | 140 | 5 (12,5 à 20) | Commencer, à 95 % | La fiche de l'entraîneur cette année-là |
| 24 | 82-0, prêt, Joueurs | 16 | 14 | 97 | 5 (12,5 à 20) | Lancer la saison · 82 matchs, à 89 % | Tout le repêchage, qui est fini |
| 25 | Rogue, Le Club | 15 | 17 | 101 | 4 (12,5 à 20) | aucune | Les achats qu'on ne peut pas se payer |
| 26 | Sur glace, avant-match, Match | 20 | 12 | 60 | 4 (12,5 à 17) | Mise au jeu, à 96 % | La vibration, la manette, les règles une fois choisies |
| 27 | Les réglages | 16 | 9 | 78 | 3 (12,5 à 17) | aucune | La phrase sous chaque choix |
| 28 | Rogue, les portes | 8 | 11 | 120 | 6 (12,5 à 26) | Voir l'échange, à 95 % | Le club d'où vient le joueur |
| 29 | Sur table, nouvelle partie | 12 | 13 | 93 | 3 (12,5 à 17) | aucune | Les cinq réglages, quand on reprend les derniers |
| 30 | Sur glace, le sommaire | 10 | 10 | 104 | 5 (12,5 à 38) | Rejouer les mêmes clubs, à 89 % | Les tableaux par période, les lignes à zéro |
| 31 | Rogue, le résultat | 6 | 11 | 128 | 6 (12,5 à 26) | Le bilan du proprio, à 95 % | Les buts attendus |
| 32 | Sur glace, pause, Commandes | 14 | 6 | 71 | 5 (12,5 à 20) | Reprendre, à 96 % | Le dessin des joueurs, la vibration |
| 33 | Sur table, tournoi, Ligue | 10 | 6 | 96 | 5 (11,3 à 17) | aucune | Les colonnes à zéro de la première journée |
| 34 | Sur glace, pause, Stratégie | 11 | 9 | 89 | 5 (12,5 à 20) | Reprendre, à 96 % | La description des stratégies qu'on n'a pas |
| 35 | Rogue, le marché | 8 | 11 | 107 | 4 (12,5 à 17) | Monter Fraser 20 JETONS, à 95 % | L'explication, après la première fois |
| 36 | Rogue, repêchage | 9 | 6 | 100 | 5 (12,5 à 20) | Repêcher Murray, à 95 % | Le salaire des 15 autres |
| 37 | Sur table, tournoi, Bureau | 10 | 12 | 90 | 5 (11,3 à 17) | Jouer le match sur table, à 43 % | Le titre et la journée, écrits deux fois ; les autres matchs |
| 38 | Rogue, la fin | 3 | 7 | 125 | 6 (12,5 à 26) | Une run neuve, à 95 % | Le rival de chaque quart |
| 39 | 82-0, nouvelle partie | 11 | 13 | 71 | 3 (12,5 à 17) | aucune | Les cinq réglages, quand on reprend les derniers |
| 40 | Sur glace, pause, Match | 9 | 7 | 73 | 5 (12,5 à 20) | Reprendre, à 96 % | Les lignes à zéro, le tableau par période |
| 41 | 82-0, la pause | 9 | 8 | 65 | 6 (12,5 à 26) | Y retourner, à 50 % | Dupliquer, exporter, importer, GitHub |
| 42 | Simulé, après | 4 | 7 | 92 | 6 (11,3 à 26) | Regarder le match en direct, à 30 % | Le pointage par période |
| 43 | Accueil, les parties | 8 | 7 | 54 | 5 (13,5 à 38) | COMMENCER, à 55 % | L'importation, GitHub |
| 44 | Accueil, la synchro | 8 | 7 | 54 | 5 (13,5 à 38) | COMMENCER, à 55 % | La liste des parties (c'est le même écran) |
| 45 | Rogue, l'album | 9 | 12 | 47 | 3 (12,5 à 17) | aucune | Les compteurs à zéro |
| 46 | Accueil, Un match | 9 | 7 | 37 | 5 (13,5 à 38) | JOUER, à 88 % | Le numéro d'affiche, la version |
| 47 | Simulé, avant | 6 | 5 | 53 | 5 (12,5 à 26) | Jouer le match, à 44 % | La phrase d'introduction |
| 48 | Sur table, l'identité | 7 | 3 | 34 | 2 (15 à 17) | aucune | L'explication, après la première fois |
| 49 | Rogue, le bilan du quart | 2 | 5 | 67 | 4 (12,5 à 26) | Le marché du quart, à 95 % | Les médailles, en pleine run |
| 50 | Accueil, La saison | 6 | 5 | 28 | 6 (13,5 à 38) | COMMENCER, à 88 % | Le numéro d'affiche, la version |
| 51 | Sur table, tournoi, Lignes | 6 | 3 | 28 | 4 (12,5 à 20) | Au bureau, à 33 % | Tout : l'écran dit seulement qu'on ne touche plus aux trios |
| 52 | Sur table, prêt, Bureau | 6 | 3 | 27 | 4 (12,5 à 20) | Lancer le tournoi, à 37 % | Le plafond restant |
| 53 | 82-0, prêt, Bureau | 6 | 3 | 27 | 4 (12,5 à 20) | Lancer la saison, à 37 % | Le plafond restant |
| 54 | Accueil, Le 82-0 | 5 | 7 | 28 | 5 (13,5 à 38) | COMMENCER, à 88 % | Le numéro d'affiche, la version |
| 55 | 82-0, la fiche | 3 | 3 | 37 | 4 (12,5 à 20) | Signer · C, à 96 % | Le pourcentage du plafond de l'époque |
| 56 | Rogue, la pause | 4 | 4 | 30 | 4 (12,5 à 26) | aucune | Rien |
| 57 | Sur glace, l'entracte | 1 | 2 | 44 | 4 (13,5 à 26) | La 2e période, à 64 % | Les lignes à zéro |
| 58 | Sur glace, les partants | 1 | 2 | 30 | 6 (11,3 à 26) | Au jeu, à 62 % | Rien ; un petit texte à 11,3 px |
| - | Sur glace, en jeu | 6 | 5 | 10 | 4 (12,5 à 17) | aucune | Hors classement |
| - | Sur table, en jeu | 11 | 8 | 70 | 4 (12,5 à 20) | aucune | Hors classement |
| - | Sur table, un geste | 13 | 9 | 70 | 4 (12,5 à 20) | aucune | Hors classement |
| - | Rogue, le match à cartes | 13 | 14 | 144 | 6 (12,5 à 26) | Mise en jeu sans carte : le co, à 96 % | Hors classement |

![Les écrans chargés](maquettes/v41/planche-7-charges.png)

### Ce qu'on retient de NHL 26

**Vu sur des images d'EA :**
- Le menu de HUT : une barre du haut d'un seul rang, un joueur au centre, les objectifs à gauche, un seul gros bouton en bas à droite, les actions secondaires au pied ([EA, HUT](https://www.ea.com/games/nhl/nhl-26/news/nhl-26-hut-deep-dive)). EA y écrit que l'ancien menu était lent et encombré, et qu'il fallait moins de clics.
- L'alignement complet sur un écran : quatre trios, trois paires, deux gardiens (même page).
- Les réglages rapides : des colonnes à coins droits, le choix marqué d'un trait blanc, une option « Recommended » ([EA, accessibilité](https://www.ea.com/able/resources/nhl/nhl-26), [EA, aide](https://help.ea.com/hu/articles/nhl/beginner-tips/)).

**Lu dans des critiques, sans l'avoir vu :**
- On choisit un mode, puis un bouton, et on joue ([Console Creatures](https://www.consolecreatures.com/nhl-26-review/)).
- Le même écran de trios sert à tous les modes ([Best Buy](https://blog.bestbuy.ca/video-games/nhl-26-review)).
- Les reproches : des menus lents, surtout après le match ([Push Square](https://www.pushsquare.com/reviews/ps5/nhl-26), [Pure Xbox](https://www.purexbox.com/reviews/xbox-series-x/nhl-26)), trop d'appuis dans les collections ([Sports Gamers Online](https://www.sportsgamersonline.com/news/reviews/nhl-26-review-is-it-worth-your-money/)), un ensemble compliqué selon des joueurs ([Metacritic](https://www.metacritic.com/game/nhl-26/user-reviews/)).

**Pas vu, donc supposé :** l'accueil général hors HUT, le choix des équipes, la pause et le sommaire. Nos maquettes de ces écrans suivent les principes ci-dessus, pas une image de NHL 26.

**On prend** la hiérarchie : une image, une action, le reste derrière. **On laisse** leurs logos, leurs images, leur police, leur disposition exacte et leur lenteur.

## 3. L'entre-deux

Aucune règle du jeu ne change. Rien n'est supprimé.

**On garde :** la disposition, la navigation et l'identité de chaque écran. Les trois pas de l'avant-match, les cinq onglets de la pause, les cinq onglets du Rogue, les trois affiches de l'accueil.

**On nettoie dedans :**
- un seul bouton a l'air du bouton principal, et il reste où il est ;
- moins de cadres et de traits, des espacements réguliers ;
- quatre tailles de texte au plus, rien sous 14 px, 44 px pour ce qu'on touche ;
- des étiquettes sans capitales espacées ; les noms des clubs gardent leurs capitales ;
- des phrases plus courtes ;
- les réglages rares sous une ligne « Plus », qui ouvre une feuille. Jamais un accordéon : JP les déteste (28 oct. 2026).

### Les planches

Les deux images de chaque paire sont le vrai jeu (4.309.0, 390 × 844). `entre-deux.mjs` ouvre l'écran, en prend l'image, puis retouche la même page sur place. Les retouches sont dans `entre-deux.css` et `entre-deux-retouches.mjs`.

| Écran | Choix, avant et après | Mots, avant et après | Ce qui bouge |
|---|---|---|---|
| [Sur glace, avant-match](maquettes/v41/entre-deux-avant.png) | 26, 20 | 73, 58 | « Année, Club, Décennie » et « Même année » sous « Plus » ; « son jeu de 1976-77 » enlevé devant la stratégie |
| [Pause, Match](maquettes/v41/entre-deux-pause.png) | 9, 9 | 73, 71 | Les deux gestes du gardien côte à côte ; « Quitter » plus discret, et il demande avant de partir |
| [Pause, Commandes](maquettes/v41/entre-deux-pause.png) | 14, 12 | 71, 26 | La valeur à droite, sans phrase ; dessin, placement et « Ce que la glace fait » sous « Plus » |
| [Pause, Joueurs](maquettes/v41/entre-deux-pause-2.png) | 28, 22 | 175, 131 | Des rangées de 44 px ; les zéros pâlis. Aucun joueur ne part : le compte baisse parce que la fin de la liste est plus bas |
| [Pause, Trios](maquettes/v41/entre-deux-pause-2.png) | 25, 25 | 116, 107 | Des cases sans contour ; le vert reste à ceux qui sont sur la glace |
| [Pause, Stratégie](maquettes/v41/entre-deux-pause-2.png) | 11, 11 | 89, 56 | Une ligne par stratégie |
| [Rogue, Ce soir](maquettes/v41/entre-deux-bureau.png) | 18, 18 | 166, 147 | L'affiche épuisée en une ligne ; l'aide du proprio plus courte ; « aux cartes 1-2, ligue au cran 1 » passe à « Leurs lignes » |
| [Accueil](maquettes/v41/entre-deux-accueil.png) | 9, 9 | 37, 29 | « 03 / 03 » enlevé, les trois traits le disent ; « Choisis comment tu le joues » aussi |

[Ce qui s'ouvre d'un toucher](maquettes/v41/entre-deux-derriere.png) : les deux « Plus » et la question de « Quitter ».

### Exigences et repères

| | | |
|---|---|---|
| Exigence | Un seul bouton principal, dans le bas | Là où l'écran en a un aujourd'hui |
| Exigence | 44 px pour ce qu'on touche | |
| Exigence | Rien sous 14 px, quatre tailles au plus | |
| Exigence | Aucun texte coupé ; tout ce qui passe sous « Plus » s'ouvre | |
| Exigence | Jamais plus de choix ni de mots qu'avant | |
| Repère | 9 choix, 60 mots | On les vise. On ne refait pas un écran pour les atteindre : Ce soir reste à 18 et 147 |
| Repère | Tout tient sans défiler | Sauf une liste |
| Repère | Coins droits | Sur glace seulement, le choix de JP |

## 4. Les pistes écartées

- **A, « La une »** : une grande image ou les deux clubs, puis des lignes. Choisie par délégation, puis écartée.
- **B, « Les cases »** : une mosaïque. Écartée aussi.

La raison de JP : *plus clean, mais pas nécessairement tout différent le ui*. Les deux refaisaient la navigation. Leurs planches restent : [accueil](maquettes/v41/planche-1-accueil.png), [avant-match](maquettes/v41/planche-2-glace.png), [Ce soir](maquettes/v41/planche-3-rogue.png), [tournoi](maquettes/v41/planche-4-table.png), [pause](maquettes/v41/planche-5-pause.png).

Un début de code de A est sur `claude/inacheve-glace-pause-une`, marqué INACHEVÉ, sans PR. Réutilisable : `scripts/check_simple.mjs` (ses mesures ; ses seuils et ses chemins sont à changer) et la question avant de quitter.

**Les cinq retraits proposés attendent JP, sans code :** les six boutons du dé de Sur glace, l'affiche éteinte de Ce soir, l'onglet Lignes du tournoi, Parties et Synchro en double, la fiche écrite deux fois au bilan du 82-0.

## 5. Les cas limites, à voir au code

- **Couché et grand écran :** aucune planche. À capturer avant d'ouvrir chaque PR.
- **« Plus » cache un réglage actif :** la ligne le dit (« Plus · 1 actif »), sinon un dé verrouillé surprend.
- **La première fois :** l'aide du Rogue s'ajoute à l'écran, comme aujourd'hui.
- **Un nom long, un club pâle :** à juger sur tous les clubs ; l'encre vient de `getTeamBand`.
- **Manette et clavier :** le focus et l'ordre restent les mêmes ; B ou Échap ferme « Plus ».
- **#657 et #677** ajoutent des lignes à Commandes : elles gardent leur place, celles de tous les jours en haut.

## 6. Ce qu'il touche

`style.css` surtout, puis des gabarits dans `js/sur-glace.js`, `js/run-scenes.js` et `js/menu.js`. Aucune sauvegarde, aucune formule, ni `js/sim.js` ni `VERSION_MOTEUR`.

**Aucun choix de JP n'est défait :** les cinq onglets de la pause (20 déc.), ceux du Rogue (7 déc.), les affiches (17 déc.) et le gardien à un toucher (5 déc.) restent.

## 7. Les critères d'acceptation

- [ ] JP reconnaît chaque écran et le trouve plus clair : à juger sur les planches, puis à l'essai
- [ ] Les exigences de la partie 3 tiennent, à quatre tailles d'écran : `check_simple`, à réécrire pour l'entre-deux
- [ ] Les essais d'aujourd'hui passent, avec un pas de plus seulement là où « Plus » cache un réglage : `essai_glace_*`, `check_scene`, `essai_run`, `smoke`
- [ ] Rien n'est perdu : chaque `data-*` d'avant s'atteint encore

## Les tranches, une PR chacune, après l'accord de JP

1. **Sur glace, la pause.** Les tailles et les cadres à la source, « Plus », la question de « Quitter ».
2. **Sur glace, l'avant-match,** ses trois pas.
3. **Le Rogue, Ce soir,** puis ses autres onglets. Après la tranche 2 de V40.
4. **L'accueil.** Une nouvelle image sans texte du jeu réglerait aussi « Déviée, Lemaire ».
5. **Sur table, le 82-0 et le match simulé,** avec leurs propres planches d'abord.
