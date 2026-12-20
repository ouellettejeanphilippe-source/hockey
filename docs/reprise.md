# Le point de reprise

Ce que la prochaine session doit savoir avant de continuer. Tenu à la main : on le réécrit à la fin d'une grosse session, on ne l'allonge pas. État au **19 déc. 2026, midi** : `main` à 4.96.0, CI vert (21 minutes depuis la #559, six travaux parallèles).

## Ce que la nuit du 18 au 19 déc. a livré (dans `main`)

- **Sur glace, la sensation de NHL 94** (JP : *faut vraiment que ça feel comme nhl 94* ; *reproduis au mieux les mécaniques, mais avec une twist 60 fps 2026* ; *le feel, l'idée, le concept, pas le code*) : à la passe on joue le receveur, le tir sur réception ; la physique mesurée dans le jeu (l'erre, l'arrêt long, le virage large, la passe vive) ; la visée légèrement assistée ; le gardien qui réagit vite, suit lentement et se déjoue ; la mise en échec au timing ; plus de texte sur la glace, l'écran épuré, l'orgue. #547, #554, #557, #558.
- **Sur table** : onze bogues, un seul duel par geste, le poste tenu qui colle. #547, #554.
- **Rogue, V36** : la main lisible, cinq tranches (le dos des cartes, deux touchers, les cartes jouées retournées, les tailles d'écran) ; les textes à un jeu par carte ; la force des cartes qui repart à zéro (le Contrôle de la carrière, lui, reste : JP, 19 déc.). #543, #547, #556.
- **Les juges** : deux réparés, dix branchés, le CI en parallèle. #559.

**Rien de tout ça n'a été joué à la main.** Tout est mesuré par des robots et vu en captures. L'essai de JP est la prochaine étape, avant tout nouveau réglage de Sur glace.

## La PR en brouillon, à trancher par JP

Elles ne se fusionnent pas seules. Chacune sera en conflit de version avec `main` : la remettre à niveau une fois la décision prise (une seule ligne `const VERSION` dans `sw.js`, un seul `export const VERSION` dans `js/version.js`).

**Les cartes du Rogue · bêta, la V36 de la banque, toutes ses tranches codées (19 déc.).** Fusionnées : la tranche 3 (#552, l'épuration et les arrêts jouables), la tranche 4 (#564, qui la porte chez toi), les retouches de l'arrêt (#570 : reposer une carte d'un toucher ailleurs, le verdict des cartes de tirs, les textes justes), la tranche 5 (#583, l'étage par quart). Prêtes, à l'intégrateur : **#581, le budget qui monte** (JP, sur carte : *budget + une carte à la pige* : 2, 3, 3, 4 points et autant de cartes pigées par quart) ; la tranche 6 (les familles pointues ouvertes par les exploits ; JP : *tel que le devis*). `check_refonte` est vert sur toute la refonte (de la base d'avant la tranche 1). Mesuré en bêta à 256 graines : la Coupe du malin 19 sur 256 avant, 35 avec l'étage, 37 avec le budget (la borne 16 à 48). **Ce qui reste** : deux juges rouges en bêta avant ces changements, bornes inchangées (les galons, chapeau 94 à 96 % ; « dur, mais ça explose », 9 à 14 %) ; rien n'a été joué au doigt.

1. **#555, Sur table façon Blood Bowl — tranchée par JP le 19 déc., elle n'attend plus JP** (`claude/devis-sur-table-blood-bowl`, `docs/refonte-v37-sur-table-tour-equipe.md`, le prototype dans `prototypes/sur-table-tour-equipe/`). Ses réponses : le tour d'équipe avec le revirement qui finit le tour, un contact raté le finit aussi, 14 tours par période, le contact à soutiens ; l'esquive pour tous plus tard. C'est la variante `R-14-contact`, rejouée sur le moteur de la 4.97.0 (2,73 buts, 18,2 mises en échec, 3,64 activations par tour, 208 gestes de ton camp par match). Un document et un prototype : elle se fusionne seule au CI vert. **Ce qui l'attend** : JP a choisi l'écran du tour, la maquette A, La porte du banc, telle quelle (19 déc., sur carte ; #562). **En brouillon, à essayer par JP** : la tranche 1 (#563, le moteur, le contact et l'IA) et la tranche 2 (`claude/v37-tranche-2`, l'écran A dans le jeu, qui contient la tranche 1 tant que #563 n'est pas fusionnée). **Ensuite** : le devis du fil du tournoi (JP, 19 déc. : *Habileté, blessure, etc*), en brouillon, sans code avant ses réponses. La reprise d'un match au milieu est la tranche 4 du devis ; l'entrée du mode attend JP dans le devis.

## À juger par JP à son essai de Sur glace

- L'erre et l'arrêt long : ils reviennent sur son réglage du 17 déc. (*pas assez snappy*), à sa demande du 18.
- Le tir de face, gardien placé, ne marque plus (0 sur 100 dans la scène).
- Le papillon du gardien tombe environ 80 fois par match.
- Les échappées : 5,6 par match (3,6 avant la physique). Cause mesurée : les défenseurs montent encore à la reprise et, avec l'arrêt long, ne se retournent plus à temps. Aucune constante seule ne les ramène. Accepter, ou apprendre aux défenseurs à se replier plus tôt.
- La borne « un joueur dans l'enclave en zone offensive » de `check_physique` a baissé trois fois (0,28 → 0,24 → 0,22 → 0,19).
- Le nom au-dessus du porteur, une seconde à la prise : le garder ou non (c'était sa demande).
- L'énergie : au rythme de NHL 94, les présences passeraient de 32 à 53 s. Pas touché.
- Les réglages choisis à sa place, constante par constante, sont dans les corps des PR #553 (la visée, le gardien), #557 (la mise en échec) et #558 (l'écran).
- Pas faits, proposés : l'échec de face qui renverse sans timing, les neuf points de visée, la passe dans le vide hors du cône, plus de gels du gardien (ces deux derniers reviennent sur ses choix).

## Des défauts du jeu trouvés et pas touchés (#559, pour JP)

1. La case vide de l'alignement revient 4,3 fois par équipe-saison (borne 0,4 à 2,5) depuis le 12 oct. ; dans le Rogue, un trou ouvre le ballottage. Voulu ?
2. Le moteur écarte trop les forts des faibles : le 10e décile gagne 61,2 matchs (la LNH : 56,3). Curseurs : `FINITION_MAX`, `K_DEFENSE` (`MOTEUR.md`).
3. La force `v` surestime un club tout en attaque : 1er de force, 5 à 8 rangs plus bas au classement.
4. Six réponses d'histoire ne se voient pas dans la feuille.
5. Sept juges rouges tournent à la main seulement (`.claude/rules/tests.md`, « Les juges à la main »).

## Quatre règles de Sur table laissées telles quelles (#550)

La troisième faute n'est jamais punie (la LNH la diffère) ; le dégagement de sa propre zone n'est plus offert ; l'élan après un vol prend le patin de la main au lieu de s'y ajouter ; l'IA choisit ses passes sans compter le Décoché du receveur.

## Des choix faits à la place de JP dans les cartes (#543, #546)

Les nouveaux jeux du dégagement par la vitre, du gardien bagarreur et de la citation qui fâche (posés sans mesure en paires) ; une collection sans run en cours perd sa force accumulée ; l'album ne perd plus d'exemplaire quand un pacte ou un bâton se brise. Dans #552 : trois cartes sans absorbante (`michigan`, `vitesse`, `spinorama`) quittent le paquet d'une run en cours.

## Comment la nuit a été menée (ce qui a marché, ce qui a coincé)

- **Une PR prête se fusionne seule au CI vert** (le travail `fusionner`). Une PR qui attend JP s'ouvre en brouillon.
- **Plusieurs PR qui montent la version se mettent en conflit l'une après l'autre** (`sw.js`, `js/version.js`). Quand il y en a plus de deux, les assembler dans une branche d'intégration, vérifier l'ensemble ici, et n'ouvrir qu'une PR. Les réservations d'avance sont abolies (19 déc.) : au moment de pousser, le plus haut de `origin/main` et des PR ouvertes, +1 au chiffre du milieu ; un agent intégrateur remet à niveau, renumérote et suit jusqu'à la fusion les PR prêtes, une à la fois.
- **Une branche empilée sur une PR fusionnée en squash entre en conflit avec `main`** : fusionner `main` dedans ; pour chaque fichier en conflit, garder le côté qui l'a changé depuis la base commune.
- **Un juge au navigateur vert sur une branche peut rougir à l'assemblage** (`check_dos`, quand les textes ont changé sous le dos) : relancer les juges après la fusion, pas avant.
- **Ne jamais supprimer la branche de base d'une PR ouverte** : la #549 s'est fermée seule ainsi.
- **Ne pas fouiller les disques de JP** (sa demande). Playwright n'est pas installé pour ce dépôt ; un agent a emprunté celui de `C:\c\footy` par `NODE_PATH`.
- Les mesures de NHL 94 (deux rapports : des nombres et des règles en mots, rien du jeu) sont hors de GitHub, sur la machine de JP : `C:\c\hockey\production\session-state\nhl94\` (un dossier ignoré de git). La ROM ne va dans aucun dépôt.
