# V41 · Des interfaces plus simples, dans tous les modes (le devis)

Aucun code du jeu n'est touché ici. Les planches sont dans `docs/maquettes/v41/`.

## 1. Ce que JP a dit

JP, 22 déc. 2026 : *Aussi, interfaces, tous modes, plus simples, a la nhl 26*. Le même jour : *Pour cette fois, choisis à ma place*. Avant, sur l'habillage de Sur glace : *j'aime la gameclock de A, mais les menus de C avec le côté plus carré* (`docs/captures/glace-habillage/final.png`). Les deux directions partent de ce choix.

## 2. Ce que le joueur ressent

« J'ouvre, je vois mon match, je joue. » Le pic reste sur la glace, à l'ouverture d'une pochette et au but ; un menu est le jour ordinaire, donc rapide. Le détail existe encore, un toucher plus loin.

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

## 3. Les règles du jeu

Aucune règle du jeu ne change. Voici les règles des écrans, avec ceux qui les brisent aujourd'hui, sur 58 :

| | La règle | Brisée par |
|---|---|---|
| 1 | Une action principale, blanche, dans le bas (à 80 % de la hauteur ou plus) | 32 : 18 n'en ont pas, 14 l'ont trop haute |
| 2 | Neuf choix au plus à l'écran ; une liste de joueurs a son écran à elle | 31 |
| 3 | Soixante mots au plus | 42 |
| 4 | Tout ce qu'on touche fait 44 × 44 px | 25 |
| 5 | Aucun texte sous 14 px | 56 |
| 6 | Coins droits ; seules les vraies cartes gardent les leurs | 57 |
| 7 | Tout tient sans défiler | 30 |

**Les exceptions, nommées :** une liste (joueurs, classement, règles, album) peut dépasser les règles 2, 3 et 7, et un écran qu'on consulte n'a pas besoin d'action principale : son retour suffit. Les comptes incluent ces écrans ; le nombre de vrais fautifs est donc plus petit pour les règles 1, 2, 3 et 7.

La couleur de l'action principale n'est pas comptée : on l'a vue or à l'accueil et verte ailleurs.

### Les deux directions

- **A, La une.** Une grande image ou les deux clubs, une phrase, deux à six lignes (le nom à gauche, la valeur à droite), une barre blanche en bas.
- **B, Les cases.** Une mosaïque : chaque case est une porte et montre sa valeur en gros. La même barre blanche.

| Écran | Aujourd'hui | A | B |
|---|---|---|---|
| [Accueil](maquettes/v41/planche-1-accueil.png) | 9 choix, 37 mots | 4 choix, 31 mots | 5 choix, 24 mots |
| [Sur glace, avant-match](maquettes/v41/planche-2-glace.png) | 26 choix, 73 mots, sur 1 de 3 écrans | 7 et 32, un seul écran | 9 et 37, un seul écran |
| [Rogue, Ce soir](maquettes/v41/planche-3-rogue.png) | 18 et 166 | 9 et 50 | 8 et 49 |
| [Sur table, tournoi](maquettes/v41/planche-4-table.png) | 10 et 90 | 8 et 42 | 8 et 42 |
| [Pause](maquettes/v41/planche-5-pause.png) | 28 et 175 (onglet Joueurs) | 7 et 38 | 7 et 38 |

Sur les maquettes, `planches.mjs` mesure : aucune cible sous 44 px, aucun texte qui déborde, aucun contraste sous 4,5 pour 1 (sur les fonds unis), aucun texte sous 14 px. Elles ont encore de 6 à 10 tailles de texte : les fondations les ramènent à une échelle.

**La recommandation : A.** Elle répond à « plus simple » : l'œil a un seul point de départ, puis une liste qui se lit de haut en bas. B montre bien des chiffres, mais ses cases sont à moitié vides quand la valeur est courte (« 1 », « Recrue »), et tout y a le même poids. Une ligne de A accepte aussi une option de plus sans refaire l'écran. De B, on peut garder l'accueil, où les trois images aident à choisir un mode.

![La même pause dans tous les modes](maquettes/v41/planche-6-pauses.png)

### Visible, un toucher plus loin, parti

**Rien ne part cette fois.**

| Écran | Visible | Un toucher plus loin |
|---|---|---|
| Accueil | La partie en cours, Un match, Le 82-0, Continuer | Les quatre façons de jouer un match (sous Un match) ; parties, synchro, réglages, règles, version (sous Menu) |
| Avant-match | Les clubs, leur cote, les gardiens, la stratégie, les périodes, la difficulté, Au hasard | Changer de club ou d'année (toucher le club) ; les sept cotes ; les hasards précis ; les trios ; les règles ; l'entraînement ; deux joueurs |
| Ce soir | Les clubs, ta chance, ton gardien, tes cœurs, ton rang, tes jetons, le proprio, Simuler, Au match | L'auxiliaire et sa fatigue (Gardien) ; la masse (Alignement et masse) ; prix et cartes (Pochettes et paquet) ; les trois demandes (Le proprio) ; leurs lignes, l'analyste et l'affiche (toucher leur club) ; Ligue, Mon club, le carnet (Menu) |
| Tournoi | L'adversaire, son joueur à surveiller, ton rang, la difficulté, Simuler, Jouer | Son gardien (toucher le club) ; les autres matchs et le classement (Le tournoi) ; joueurs et lignes (Ton équipe) |
| Pause | Le pointage, trois chiffres, les choix, Reprendre | Le tableau complet des chiffres (toucher le pointage) ; retirer ou changer le gardien (Gardien) ; dupliquer, exporter, importer (Mes parties) |

**Les retraits proposés à JP, pour plus tard :**
1. Sur glace : les boutons Année, Club et Décennie en double ; « Au hasard » suffirait.
2. Ce soir : l'affiche éteinte, quand il n'en reste plus ce quart.
3. Le tournoi : l'onglet Lignes, qui dit seulement que l'alignement est figé.
4. L'accueil : Parties et Synchro, deux boutons pour le même écran.
5. Le bilan du 82-0 : la fiche et le rang, écrits deux fois.

### Le parcours

- **Jouer sur glace :** Accueil, Un match, Au jeu, avec les derniers réglages. Trois touchers, plus l'écran des partants.
- **Un soir du Rogue :** Continuer, puis Au match ou Simuler. Le soir ordinaire garde ses trois touchers.
- **Changer de gardien :** deux touchers au lieu d'un. C'est le prix de A.

## 4. Les chiffres

Aucune formule du jeu ne change. Les seuils sont ceux de la partie 3 : 80 %, 9, 60, 44, 14, 0, 0.

## 5. Les cas limites

- **Aucune partie en cours :** l'accueil dit « Commencer », et n'invente pas d'état.
- **Un gros match du Rogue :** « Simuler » n'est pas offert ; « Au match » prend toute la barre.
- **Une explication de première fois :** elle prend la place de l'image, une seule fois, au lieu de s'ajouter.
- **Un nom long, un club disparu, un club aux couleurs pâles :** l'encre vient de `getTeamBand` ; à juger sur tous les clubs, pas seulement ceux des planches.
- **Une photo absente :** la vraie carte ou l'écusson, jamais un cadre vide.
- **Le grand écran :** rien n'est dessiné au-delà de 390 px. À maquetter dans l'étape 1, la règle du Rogue exige toutes les tailles.
- **Une ancienne run :** elle se finit avec ses règles et passe par le même bureau (V40).
- **Hors réseau, clavier, manette, retour :** inchangés ; le focus arrive sur l'action principale.

## 6. Ce qu'il touche

**Fichiers :** `style.css`, `js/menu.js`, `js/sur-glace.js`, `js/run-scenes.js`, `js/run-jeu.js`, `js/tournoi.js`, `js/table.js`, `index.html`. Aucune clé de sauvegarde, aucune formule, ni `js/sim.js` ni `VERSION_MOTEUR`.

**Respectées :** la vraie carte jamais redessinée, ta chance à un seul endroit, le bouton qui avance dans le bas, aucun accordéon, les vraies couleurs, 44 px.

**Défaites, des choix de JP à lui faire confirmer :**
- « Un seul jeu, trois affiches » et le rail qui glisse (17 déc. 2026).
- « L'accueil est le match, en cinq onglets » du Rogue (7 déc. 2026) : la barre d'onglets du téléphone devient des lignes et Menu.
- « Ce soir porte tes deux gestes » (5 déc. 2026) : le choix du gardien passe un toucher plus loin.
- « La pause en cinq onglets » de Sur glace (20 déc. 2026).

Chacune aura son entrée dans `docs/decisions.md` et sa ligne dans `.claude/rules/`, dans la PR qui la défait.

**Ce qui casserait dans les juges et les essais** (repéré par recherche dans `scripts/`, pas en les faisant tourner) :

| Étape | À adapter |
|---|---|
| Accueil et pause du site | `smoke`, `essai_parties`, `essai_synchro`, `essai_glisser`, `essai_hors_reseau`, `check_lisibilite` ; tous ceux qui entrent par `data-menu` (23 scripts) |
| Sur glace | `essai_glace_ecran`, `essai_glace_feuille`, `essai_glace_cameras`, `essai_glace_doigt`, `essai_ecrans`, `essai_vibration`, `check_glace_sauvegarde` |
| Rogue | `check_scene`, `essai_run`, `check_garde`, `check_clarte`, `essai_finir` |
| Sur table | `smoke_table`, `essai_revue_table`, `essai_tour` |
| 82-0 et simulé | `essai_820`, `essai_exhibition`, `essai_arret`, `smoke` |

Garder les attributs `data-menu` là où le geste reste le même épargne la plupart des 23 scripts.

## 7. Ce qui part

Aucune fonction du jeu ne part. Le code de ces écrans, lui, se réécrit. Noms relevés dans le code, à confirmer à l'ouverture de chaque PR :

| Ce qui part | Ce qui le remplace |
|---|---|
| `afficheHtml` et `.placard` (js/menu.js, style.css) | la une de l'accueil et ses lignes |
| `pasDesClubs` et `pasDesTrios` comme étapes obligées (js/sur-glace.js) | un seul avant-match ; les trios derrière leur ligne |
| `montrerLOnglet` (js/sur-glace.js) | la pause commune |
| `pageCeSoir` (js/run-scenes.js) | la une du soir |

**Ce qui reste :** les vraies cartes, les tableaux de joueurs (derrière une ligne), le pointage pendant le jeu, les scènes qui se révèlent (pochettes, récompenses), le match à cartes, le moteur.

## 8. Les réglages

| Réglage | Valeur | Plage sûre |
|---|---|---|
| Hauteur d'une ligne | 60 px | 52 à 64 ; plus haut, six lignes ne tiennent plus à la pause |
| Barre principale | 72 px | 60 à 80 |
| Lignes par écran | 2 à 6 | 6 au plus |
| Texte le plus petit | 14 px | 14 et plus |

## 9. Les critères d'acceptation

- [ ] Les sept règles tiennent sur chaque écran refait, exceptions nommées - `check_simple` (à écrire, à partir de `inventaire.mjs`)
- [ ] Rien ne déborde, tout est atteignable, 44 px - `smoke`, `check_scene`
- [ ] Un soir ordinaire garde ses trois touchers - `essai_run`
- [ ] Une partie de Sur glace part avec les derniers réglages, en un toucher depuis l'avant-match - `essai_glace_ecran`
- [ ] Tout ce qui est « un toucher plus loin » s'ouvre vraiment - `check_simple`
- [ ] Les anciennes parties s'ouvrent - `check_sauvegardes`
- [ ] Pas une couche de peinture - `check_refonte`
- [ ] À juger par JP à l'essai : est-ce que le gardien à deux touchers dérange ?

## Les tranches

Une PR chacune, dans l'ordre. Chacune livre un mode au complet.

1. **Les fondations et la pause commune.** L'échelle de texte, la barre principale, la ligne, le duel, la une, à la source dans `style.css` ; la même pause pour Sur glace, Sur table, le Rogue et le 82-0 ; les maquettes du grand écran. Juges : `check_simple` (neuf), `check_css`, `smoke`, `essai_glace_ecran`, `check_scene`.
2. **L'accueil.** Juges : `smoke`, `essai_parties`, `essai_synchro`, `essai_hors_reseau`.
3. **Sur glace :** l'avant-match, les partants, l'entracte, le sommaire. La PR brouillon #589 touche les mêmes menus : la fermer ou la fondre ici. Juges : les `essai_glace_*`.
4. **Le Rogue :** Ce soir, puis les tableaux. **Après la tranche 2 de V40**, pour ne dessiner que la run à cartes. Juges : `check_scene`, `essai_run`, `check_garde`.
5. **Sur table :** la nouvelle partie, le tournoi. Juges : `smoke_table`, `essai_revue_table`, `essai_tour`.
6. **Le 82-0 et le match simulé :** la nouvelle partie, le bureau, le bilan. Juges : `essai_820`, `essai_exhibition`, `smoke`.
