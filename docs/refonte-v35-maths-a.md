# V35 · Les maths qui existent, lot A : la dette, la vedette surveillée, le dernier changement

Devis écrit le 16 déc. 2026 sur main d663071 (4.43.0). La tranche 1 (la dette et sa carte de run) est codée ; le reste ne l'est pas. Gabarit : `docs/gabarits/devis.md`.
La proposition d'ensemble (treize concepts, trois lots) : https://claude.ai/artifact/ELzjwxtzdTeFa3ovHKNM5F

**Ce n'est pas une refonte.** Presque rien ne part (voir la partie 7) : ce sont trois règles neuves, chacune tirée d'un concept connu, qui calent des cartes déjà au devis ou déjà au jeu. Je le dis ici plutôt que de livrer une retouche sous le nom d'une refonte.

## 1. Ce que JP a dit

- JP, 16 déc. 2026 : *pour les cartes et toutes les mécaniques, partir de concepts mathématiques déjà existants* ; *pas reprendre ces concepts* (Voronoï, Delaunay) *mais trouver d'autres* ; *les cartes, le moteur, etc*.
- JP, 16 déc. 2026, sur carte : « Lot A : les idées déjà sur la table ».
- JP, 14 déc. 2026 : *plus forte plus le joueur est poche, genre quand Dale Weise a été premier buteur après dix matchs* ; *encore plus drôle si le destin fait que ses stats droppent le reste de la saison pour faire la loi de la moyenne* ; *tu dois choisir quand tu actives*.
- JP, 14 déc. 2026 : *le but est pas de build une équipe de Mario Lemieux, mais une équipe variée et complète*.
- JP, sur les passifs de répartition : *change pas leurs stats sur l'année, mais comment c'est réparti*.

## 2. Ce que le joueur ressent

« Je sais que ça va se payer, et je choisis quand. » Le pic : ton plombier marque six buts en dix matchs pendant que ta vedette est blessée. Le jour ordinaire : tu lis une dette en buts sur une fiche, comme tu lis un salaire. À domicile, tu as le dernier mot ; sur la route, tu joues en premier et tu le sais.

## 3. Les règles du jeu

### Règle 1 · La dette (la régression vers la moyenne, Galton 1886)

Une carte qui fait marquer un joueur au-dessus de son vrai rythme n'ajoute pas de buts à sa saison : elle les **avance**.

1. Tu poses la carte sur un patineur, au bureau, quand tu veux (une carte du DG).
2. Pendant sa durée, il marque au **rythme d'un premier trio**, quel que soit son vrai rythme. Plus son vrai rythme est bas, plus l'écart est grand : c'est « plus forte plus le joueur est poche », sans table par niveau.
3. Chaque but marqué au-dessus de son vrai rythme s'inscrit à sa **dette**, comptée sur ses vraies feuilles de match, pas estimée.
4. La carte finie, il finit à moitié tant que la dette n'est pas rendue. La fiche dit : « Dette : 3,5 buts. Il la rend en 70 matchs. »
5. La même règle sert aux trois cartes de la section G du devis de l'équipe (La séquence de sa vie, Le substitut qui vole le filet, Le trio de l'heure), aux passifs de répartition, et à toute opportunité qui a un « retour ».

Ce que l'écran montre : à l'Alignement, « sur sa lancée » en vert pendant la carte, « en panne » en rouge ensuite (les deux mots existent déjà), et la dette en buts à côté.

### Règle 2 · La vedette surveillée (le paradoxe de Braess, 1968 ; Skinner, 2010)

Plus ton attaque passe par le même joueur, plus ils le couvrent, et moins chaque rondelle qu'il reçoit vaut.

**La mesure change où la règle doit vivre.** J'avais proposé de la poser sur les cartes : chaque carte d'attaque de suite au même tireur serait plus surveillée. Mesuré sur 40 matchs à cartes : le robot joue 2,5 cartes d'attaque par match, sur 2,2 tireurs différents, et le plus servi en reçoit 1,3. Dans un match, la règle ne mordrait presque jamais. Elle doit donc vivre à l'échelle de la saison, dans le moteur :

1. Le moteur compte la part des buts de ton club qui vient de chaque joueur sur les dix derniers matchs.
2. Au-dessus d'un seuil, l'adversaire lui envoie sa meilleure unité : ses chances sont « surveillées » (le facteur existe pour les cartes, `K_SURVEILLE` 0,7).
3. Un deuxième trio qui marque fait redescendre la part, donc lève la surveillance. Un club à quatre trios qui marquent n'est jamais surveillé.
4. Ça vaut pour eux aussi : un club à une seule vedette se ferme en la couvrant, et la fiche d'avant-match le dit.

Avant de fixer le seuil, il faut une mesure que je n'ai pas : la part du meilleur marqueur dans les clubs de la ligue du Rogue. C'est la première tâche de la tranche 2, sans rien changer au jeu.

### Règle 3 · Le dernier changement (Stackelberg, 1934) et les rencontres en matrice (von Neumann, 1928)

1. **À domicile, tu choisis en dernier.** Tu vois les cartes qu'ils jouent à cet arrêt avant de choisir les tiennes. Aujourd'hui tu vois déjà leur unité qui saute (`leur`, js/combat.js), et leur choix est déjà tiré avant le tien (`x.robot`) : il manque seulement de le montrer.
2. **Sur la route, tu choisis en premier.** Leur robot voit la classe de ta carte (attaque, fermé, dur) avant de choisir. Il ne voit pas la carte elle-même.
3. **Les rencontres deviennent une matrice de gains.** `RENCONTRES` liste aujourd'hui huit paires. La matrice donne pour chaque paire de classes ce que chacun y gagne, avec les mêmes facteurs (`K_ETOUFFE` 0,5, `K_SERRE` 0,8, `K_SURVEILLE` 0,7). Un juge calcule le mélange d'équilibre et refuse une classe qui domine les autres ou qui ne sert jamais.
4. Le tir de pénalité et le tir de barrage (tirer ou feinter, avancer ou rester) entrent dans la même matrice : deux lignes, deux colonnes.

## 4. Les chiffres

Points de départ, à mesurer en paires avant de les fixer.

**La dette.**
- `gain = (R − v) × N`, où `R` est le rythme d'un premier trio (0,45 but par match pour commencer), `v` le vrai rythme du joueur (ses buts par match, `p.g / p.gp`, déjà lu par `lanceeDe`), `N` la durée en matchs.
- Exemple, un Soutien à 0,10 : (0,45 − 0,10) × 10 = 3,5 buts avancés. Une Étoile à 0,40 : 0,5 but. La carte ne vaut rien sur elle.
- Remboursement : finition × 0,5. Le Soutien rend 0,05 but par match, donc 3,5 buts en 70 matchs.
- Bornes : `R − v` jamais négatif ; la dette ne dépasse pas ce que le joueur peut rendre d'ici la fin (voir la question 1).

**La lancée d'aujourd'hui**, mesurée par `check_lancee` : sur sa lancée un joueur marque 1,21 fois plus, dans le doute 0,84 fois ; 6 % des soirs ; un club marque 254,1 buts par saison avec l'effet et 250,8 sans. La lancée naturelle ajoute donc 3,3 buts par club, sans dette.

**Le dernier changement.** Aucun chiffre neuf : les facteurs des rencontres restent. La mesure à faire : l'écart de buts à domicile et sur la route, avant et après, sur 240 matchs en paires.

## 5. Les cas limites

- Le joueur endetté est échangé, blessé ou renvoyé au club-école : la dette le suit, elle ne passe à personne.
- La carte posée au match 72 : voir la question 1, sinon la dette s'efface à la fin de la saison et la carte est gratuite.
- Un gardien (Le substitut qui vole le filet) : la même règle en buts accordés, bornée par le plafond du gardien (0,12).
- Une vieille partie sans dette : zéro partout, rien ne casse (`check_sauvegardes`).
- Le 82-0, Sur table, l'exhibition : aucune dette, aucune surveillance, comme la lancée aujourd'hui.
- Le match à cartes joué sur la route par un robot contre un robot : l'ordre existe déjà (`ordre`, le visiteur d'abord).

## 6. Ce qu'il touche

- `js/sim.js` : `LANCEE`, `lanceeDe`, `poserLancees` (la dette s'y greffe) ; le choix de l'unité adverse (la surveillance).
- `js/combat.js` : `RENCONTRES`, `rencontre`, `rencontresDe`, `robotChoisit`, le moment d'un arrêt (ce qu'on montre de leur choix).
- `js/run*.js` : la dette par joueur dans la sauvegarde de la run (une clé neuve, aucune clé existante ne bouge).
- Règles fermes : les chances en % à l'écran (tranché le 11 déc.), la portée bêta seulement, aucune valeur brute du coffre affichée. Toutes respectées.

## 7. Ce qui part

- `rencontre` et le champ `paires` de `RENCONTRES` : remplacés par la matrice de gains.
- `LANCEE.doute` comme seul chemin vers « en panne » : la dette en devient un deuxième. Le doute reste.
- **Ce qui reste**, et pourquoi : `LANCEE` et la lancée naturelle (JP l'a demandée en V3.6, *sa performance influence ses performances plus tard* ; voir la question 2) ; `meilleursFinisseurs` et le tireur d'office (la mesure montre qu'il ne concentre pas les cartes dans un match) ; les 193 cartes telles quelles.

## 8. Les réglages

| Constante | Départ | Plage sûre | Ce qui casse au-delà |
|---|---|---|---|
| Rythme forcé `R` | 0,45 but par match | 0,35 à 0,55 | Au-dessus, un plombier dépasse les vraies vedettes |
| Remboursement | finition × 0,5 | 0,4 à 0,7 | En dessous de 0,4 le joueur est injouable ; au-dessus de 0,7 la dette ne se rend jamais |
| Fenêtre de la surveillance | 10 matchs | 6 à 15 | Trop court, elle clignote d'un soir à l'autre |
| Seuil de la surveillance | à mesurer | | |

## 9. Les critères d'acceptation

- [ ] Sur 64 saisons, un joueur qui a porté la carte finit la saison à ± 0,5 but de ce qu'il aurait marqué sans elle, quand il lui restait assez de matchs — `check_dette` (à écrire)
- [ ] La carte donne au moins trois fois plus de buts avancés à un Soutien qu'à un Pilier — `check_dette`
- [ ] La même graine rejoue la même saison — `check_lancee`, `check_graine`
- [ ] Aucune classe de carte ne domine la matrice ni n'en est absente à l'équilibre — `check_rencontres` (à écrire)
- [ ] À domicile, l'arrêt montre leurs cartes avant ton choix ; sur la route, non — `check_scene`
- [ ] Un club dont un joueur marque plus que le seuil est surveillé, un club étalé ne l'est pas — `check_surveillance` (à écrire)
- [ ] La run reste dans ses bornes — `GRAINES=64 FILS=3 node scripts/mesure_run.mjs`
- [ ] À juger par JP à l'essai : est-ce qu'on sent la dette venir, et est-ce que le dernier mot à domicile se sent.

## Les tranches

1. **La dette** : la règle, les trois cartes de la section G, la fiche à l'Alignement. Juge : `check_dette`.
2. **La vedette surveillée** : d'abord la mesure de la part du meilleur marqueur, puis la question du seuil à JP, puis la règle. Juge : `check_surveillance`.
3. **Le dernier changement et la matrice** : montrer leur choix à domicile, le robot qui répond sur la route, `check_rencontres`. À coordonner avec le fil du match à cartes, qui touche le même écran.

## À poser à JP

1. **La dette en séries.** Une carte posée au match 72 laisse dix matchs pour rendre 3,5 buts : il en rend 0,5.
   - **(a) La dette suit en séries** *(recommandé)*. Ça coûte : un joueur en panne au pire moment, mais c'est le prix qui fait que « quand tu actives » compte.
   - (b) Les séries repartent à neuf. Ça coûte : la carte est presque gratuite en fin de saison.
   - (c) La carte ne se pose plus après le match 60. Ça coûte : une règle de plus à lire, et moins de choix.
2. **La lancée naturelle.** Elle ajoute 3,3 buts par club par saison, sans dette (mesuré).
   - **(a) Elle reste telle quelle ; la dette ne vaut que pour les cartes** *(recommandé)*. Ça coûte : deux règles pour « sur sa lancée ».
   - (b) Elle entre dans la règle de la dette. Ça coûte : on défait le chaos voulu en V3.6, et les bornes de la run sont à remesurer.
3. **Où vit la vedette surveillée.** Dans un match à cartes, 2,5 cartes d'attaque et le plus servi en reçoit 1,3 (mesuré sur 40 matchs).
   - **(a) Dans le moteur, sur dix matchs** *(recommandé)*. Ça coûte : un réglage de saison, donc `mesure_run`.
   - (b) Sur les cartes quand même. Ça coûte : une règle qui ne se déclenche presque jamais.
   - (c) Les deux. Ça coûte : le double à régler.
4. **Sur la route, ce que leur robot voit.**
   - **(a) La classe de ta carte** *(recommandé)*. Ça coûte : la route devient plus dure, de combien reste à mesurer.
   - (b) Ta carte entière. Ça coûte : la route devient très dure.
   - (c) Rien. Ça coûte : seul le domicile change, la route reste comme aujourd'hui.

## Tranché par JP (16 déc. 2026)

- **La dette suit en séries** (*Go avec ça*, sur la question 1). Une carte posée tard laisse un joueur en panne en séries.
- **La séquence de sa vie est une carte de run**, une des trois offertes au départ (sur carte : « Une carte de run, au départ »). Elle se pose une fois, quand tu veux, sur un patineur.
- Les questions 2, 3 et 4 se posent à leur tranche.

## Tranche 1, la règle : codée et mesurée (16 déc. 2026)

Codé : `DETTE`, `compterLaDette` et l'état `p._dette` (js/sim.js), lus par `lanceeDe` et `poserLancees` ; le compte au sifflet et la clé de sauvegarde `dt` (js/run.js) ; les deux marques de l'Alignement (js/run-scenes.js). La carte : `CARTES_DE_RUN.sequence`, `sequencePour`, `poserLaSequence` (js/run.js). À l'Alignement, tu tiens un patineur ; son bandeau dit ce que la carte lui donnerait (« Labanc marque 0,14 but par match ; 10 matchs à 0,45, puis il doit ce qu'il a marqué en trop, séries comprises ») ; « Poser la séquence » s'arme au premier toucher et se confirme au second. Sous son nom : « séquence · 10 m » en vert, puis « doit 2,4 buts » en rouge. Un marqueur déjà à 0,45 n'a pas le bouton. Un gardien non plus. Version 4.49.0.

Le substitut qui vole le filet (un gardien) et Le trio de l'heure sont faits depuis le 17 déc. (la tranche 1 bis, plus bas). Une carte posée sur un blessé attend son retour : l'avance ne compte que ses matchs habillés.

Mesuré par `check_dette`, dans une ligue du Rogue de 32 clubs, un visé par club, deux saisons :

| | Vrai rythme | Sans carte | En avance | En dette |
|---|---|---|---|---|
| Le petit marqueur, buts par soir | 0,182 | 0,159 | 0,384 | 0,082 |
| Le gros marqueur, buts par soir | 0,492 | 0,475 | 0,487 | |

- Sur dix matchs, l'avance donne donc environ 2,3 buts de plus à un petit marqueur, et 0,1 à un gros.
- En dette, il rend environ 0,08 but par match : 2,3 buts en une trentaine de matchs. C'est plus court que les 70 matchs de la partie 4, parce que le rythme forcé atteint 0,38 et non 0,45.
- En paires dans la run (10 paires, le robot bâtisseur) : 3,6 buts en dix matchs avec l'avance contre 1,6 sans, puis 3,7 contre 6,0 sur les 46 matchs suivants. L'écart net sur la saison est de −0,3 but, dans le bruit.
- `check_lancee` ne bouge pas (254,1 buts par club) ; les 40 scripts de `tout.mjs` et `check_mort` sont verts.

Écart au devis : le rythme forcé monte les lancers et la finition de la même part (la racine de `R / v`), borné à 6 fois ; il ne vise pas 0,45 au but près. Réglage laissé là, à revoir avec la carte en main.

## Tranche 1 bis, les deux sœurs : codées et mesurées (17 déc. 2026)

JP (17 déc., en mots) : *travailler toute la nuit […] intégrer les concepts mathématiques, équilibrer*. Les deux cartes qui restaient de la règle 1 sont des cartes de run, comme La séquence de sa vie, offertes au départ d'une run bêta et posées une fois à l'Alignement.

- **Le trio de l'heure** (`trio`) : tu tiens un attaquant habillé, la carte donne l'avance aux attaquants de son trio à qui elle sert (ceux sous 0,45 but par match), cinq matchs chacun, et chacun porte sa propre dette. Il en faut au moins deux pour la poser.
- **Le substitut qui vole le filet** (`substitut`) : un gardien garde cinq départs comme un bon partant (ses buts accordés ramenés vers 0,85 fois ceux de sa ligue, au plus 20 % de moins), chaque but épargné s'inscrit à sa dette, puis il en accorde 15 % de plus tant qu'elle n'est pas rendue (`DETTE_G`, js/sim.js). Un gardien déjà à ce niveau n'y gagne rien.

**Mes chiffres, à valider par JP** : cinq matchs pour le trio, cinq départs pour le gardien, la cible 0,85, la borne de 20 %, le retour à 15 %. Écart au devis : le § 5 bornait le gardien au plafond de 0,12 (`GAIN_GARDIEN_MAX`) ; je l'ai mis à 0,20 parce que ce gain-là se rembourse, alors que le plafond visait des gains gardés toute la saison. L'avance du gardien ne passe pas par ce plafond.

Mesuré (`check_dette`, 12 vérifications, près de deux minutes) : dans une ligue de 32, un départ coûte 3,12 buts sans carte, 2,83 en avance, 3,56 en dette. Dans une run : le trio pose trois avances d'un coup, une seule fois ; le compte du gardien suit ses buts accordés, départ par départ, et sa dette se rend.

Pas mesuré : ce que ces deux cartes font au classement d'une run (elles ne sortent qu'en bêta, trois cartes tirées sur treize).

## Tranche 2, la vedette surveillée : codée et mesurée (16 déc. 2026)

**Tranché par JP** (sur carte) : *30 % des buts sur dix matchs*.

La mesure de départ, 96 clubs de la ligue du Rogue : sur la saison, le meilleur marqueur fait 15,4 % des buts de son club à la médiane, 20,4 % dans un club sur dix, 27,5 % au plus. Sur dix matchs, 20 % à la médiane ; 7 % des dizaines passent 30 %. Les clubs concentrés sont les meilleurs (94 points pour le tiers le plus concentré, 79 pour le plus étalé) : la règle freine donc d'abord les clubs à vedette.

Codé : `SURVEILLE` { part 0,3, matchs 10, buts 15, finition 0,85 } et `surveilleDe` (js/sim.js), posés par `poserLancees` pour les deux clubs, le Rogue seulement. L'habillé qui a marqué 30 % des buts de ses coéquipiers habillés sur dix matchs finit à 85 %. À l'écran : « surveillé · 33 % » sous son nom à l'Alignement, et une ligne à l'avant-match, chez toi comme chez eux. Le facteur 0,85 est mon point de départ ; celui des cartes (`K_SURVEILLE` 0,7) aurait été trop dur pour un effet qui dure des matchs.

Mesuré par `check_surveillance` (trois ligues, avec et sans l'effet) : surveillé, un joueur marque 0,439 but par soir contre 0,560 sans l'effet ; un club a un surveillé 5,9 % des soirs ; les soirs au-dessus de 30 % passent de 532 à 467 ; un club marque 252,1 buts par saison contre 253,4. Un surveillé reste donc un très bon marqueur ce soir-là : la règle reprend une part de sa lancée, elle ne l'éteint pas.

Mesuré dans la run (`mesure_run`, 64 graines, 256 runs, avec puis sans l'effet) : aucun écart au-delà du bruit. Le robot malin fait 112,5 points avec la règle et 110,8 sans (écart-type 19), le témoin 97,8 et 97,5, « premier » 79,7 et 80,4 ; une Coupe sur 64 des deux côtés. La règle se voit donc sur le joueur, pas sur le classement : à 0,85, elle ne punit pas encore un club bâti autour d'une vedette.

Écart au devis : la règle ne change pas quelle unité adverse saute contre lui ; elle baisse sa finition. C'est plus simple, et le moteur ne choisit pas ses face-à-face en saison.

## Tranche 3, le dernier changement : codé et mesuré (17 déc. 2026)

Le visiteur choisit d'abord, le club local en second (Stackelberg). Deux moitiés, js/combat.js :

- **Chez toi**, la zone de jeu de l'arrêt dit « Ils jouent 🧩 La mise en place » avant que tu poses tes cartes (`eux.joue`, `montrerLeurChoix` ; l'écran : js/arret.js). Leur choix était déjà tiré avant le tien, il manquait de le montrer. S'ils passent : « Ils laissent leur coach faire ». Une intention annoncée reste dite comme avant.
- **Sur la route**, leur robot refait son choix après le tien en lisant la classe de ce que tu joues, jamais la carte (`robotChoisit(…, vu)`). Si tu attaques, il préfère ses cartes qui y répondent (`REGLE.LIT_CLASSE` 0,8 de goût en plus) et, s'il n'en joue aucune, il ajoute son option d'office qui gêne (fermer le jeu, sa meilleure unité) quand ses jambes la paient. Si tu vas dans le coin, il préfère répondre dans le jeu.
- Robot contre robot, le local lit la classe du visiteur de la même façon.

Mesuré (`check_dernier`, 100 matchs à cartes, trente secondes) : chez toi l'annonce est juste à chacun des 488 arrêts ; sur la route ils répondent à 63 % de tes attaques, contre 28 % chez toi où ils ont choisi avant. Avant la règle, c'était 33 % et 25 %.

Mesuré sur 246 matchs, avec et sans la lecture : le pointage ne bouge pas de façon mesurable (sur la route 2,94-2,00 avec, 2,95-2,21 sans ; 62 % et 59 % de matchs gagnés par le robot qui joue ton côté). Leur réponse gêne tes chances de carte, mais le robot qui ferme marque moins lui aussi. La règle change ce que tu sais et ce que tu risques à un arrêt, pas encore qui gagne.

**Mes choix, à valider par JP** : chez toi tu vois la carte elle-même (le devis le disait), sur une ligne dans la zone de jeu et pas au-dessus des cartes (JP, 15 déc. : *enlever le texte au-dessus des cartes*) ; `LIT_CLASSE` 0,8. À voir : l'adjoint « L'oreille du banc d'en face » (voir leur prochaine carte) fait double emploi chez toi.

**Pas fait** : le tir de pénalité et le tir de barrage dans la matrice (le point 4). Pas vu à l'écran à 390 px.

### Les rencontres en matrice de gains : mesurées (17 déc. 2026)

`scripts/mesure_rencontres.mjs` (sept minutes à `PAQUETS=8`, pas au CI). Plutôt que poser une matrice à partir des facteurs, elle la mesure : 1 024 matchs à cartes chez toi, 9 872 arrêts, les deux bancs jouant à chaque arrêt une option tirée au hasard parmi leurs familles (attaque, fermé, unité, dur, autre, passer). Le gain d'une case est ton écart de buts dans les cinq minutes qui suivent, une fois retiré le gain moyen d'un arrêt (+0,07). Le mélange d'équilibre se calcule par jeu fictif (Brown, 1951).

Ce qu'elle dit :

- **Une rencontre déplace peu le pointage.** Presque toutes les cases sont entre −0,09 et +0,11 but sur cinq minutes, avec une erreur type de 0,02 à 0,10. La valeur du jeu est nulle (−0,01).
- **Passer coûte quand ils attaquent** : −0,08 (±0,03, 543 arrêts). Et attaquer contre un banc qui passe rapporte +0,07 (±0,03). C'est le seul effet net de la table.
- **Les contres ne se voient pas au pointage.** Ton attaque contre leur jeu fermé fait +0,03 (±0,05), contre leur meilleure unité +0,05 (±0,04) : `K_SERRE` 0,8 et `K_SURVEILLE` 0,7 rognent une chance de carte, mais une carte ne fait qu'un but sur cinq, donc l'écart se perd dans le bruit.
- **Aucune famille n'écrase les autres**, et passer n'entre jamais dans le mélange d'équilibre : jouer une carte vaut toujours au moins autant que ne rien jouer. La famille « autre » (les adjoints, le repos) est dominée par l'attaque sur le seul critère du pointage à cinq minutes, ce qui est attendu : elle paie en jambes et plus tard.
- **Fermé et dur sont trop rares** pour entrer au calcul (moins de 30 arrêts dans plusieurs cases, même sur 1 024 matchs).

Lecture, la mienne : la table des rencontres existe à l'écran, pas encore au tableau indicateur. Si JP veut que « je ferme, tu attaques » pèse, il faut des facteurs plus forts ou des contres qui touchent aussi le jeu courant, pas seulement la chance de la carte. À lui poser avant d'y toucher.

## Lot C, une mesure : quand sortir le gardien (l'arrêt optimal ; Asness et Brown, 2018)

Rien de codé. Au match à cartes, « Retirer le gardien » s'offre à 59:00, mené d'un but. La théorie de l'arrêt optimal dit de le sortir dès que le but espéré à six vaut plus que ce qu'on risque. Calculé avec les rythmes du jeu lui-même, mesurés sur 246 matchs : 0,041 but par club par minute en troisième période, 0,57 lancer par minute, `K_SIX` 1,6 (0,065 but par minute à six), `FILET_DESERT` 0,40 (0,23 but par minute dans le filet désert).

- L'heure optimale, menée d'un but : **2 min 30 à jouer**, pas une minute.
- Ce que ça rapporte : 11,5 % de chances d'égaliser en sortant à 2 min 30, contre 10,7 % en attendant la dernière minute. Moins d'un point.
- Dans ces 246 matchs joués par des robots, 82 étaient à un but d'écart à 59:00 ; une seule égalisation et quatre buts dans un filet désert, donc les robots sortent rarement leur gardien.

Lecture, la mienne : offrir la sortie plus tôt serait juste selon les maths, mais ne changerait presque rien au résultat tant que jouer à six ne rapporte que 1,6 fois plus de lancers. Je ne propose pas de changement. Les formules sont une approximation (premier but seulement, pas de prolongation comptée).

## Ce qui n'est pas vérifié

- Les chiffres de la partie 4 sont des points de départ, pas des mesures.
- La mesure des 40 matchs vient d'un robot qui lit, avec un paquet de 20 cartes tirées au hasard dans les 193. Un joueur humain joue peut-être plus de cartes d'attaque.
- L'application de Braess au hockey est une lecture : Skinner l'a écrit pour le basketball, et comme une analogie.
