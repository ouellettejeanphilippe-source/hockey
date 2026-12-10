# 10 déc. 2026 — Le match à cartes entre au jeu, en mode d'essai

JP : *intègre dans le jeu, pas juste prototype, quitte à créer mode temporaire pour tester* ; *fuck les prototypes, le game feel a besoin d'être lié à la collection*.

- **Au menu** : « Le match à cartes », sous Sur glace (js/menu.js, js/game.js : le module se charge au clic). Treize clubs-saisons, chargés par les shards du jeu ; un match seul, ou une mini-saison de cinq avec le comptoir (deux pochettes) et l'atelier (l'alignement, le banc, le paquet).
- **Le moteur à cartes** : `js/combat.js` (le moteur probabiliste en présences et les cartes) ; l'écran, `js/match-cartes.js` (`ouvrirMatchCartes`). Le match se regarde au direct du jeu (`js/direct.js`, son option `moteur` : l'horloge s'arrête aux arrêts) et finit au sommaire du jeu.
- **Le moteur du jeu ne bouge pas** : les crochets ajoutés à `js/sim.js` sont gardés par des champs du combat ; absents, ils ne tirent aucun dé. Prouvé : `check_graine` vert, et une ligue de 8 clubs sur 82 matchs donne la même empreinte de feuilles avant et après, sur deux graines.
- **L'écran dit « jambes »**, pas « énergie » (`check_clarte`). Les polices d'émojis sont régénérées (`scripts/emojis.mjs`) pour les onze émojis neufs.
- **Vérifié** : `tout.mjs` (38 scripts), `check_mort`, `check_css`, `check_coquille`, `check_clarte`, `check_lexique`, `check_emojis`, `check_maj` verts ; joué de bout en bout dans un navigateur à 390 × 844 (un match, trois arrêts à la main, le sommaire, la mini-saison jusqu'à l'atelier ; le 82-0 et le Rogue s'ouvrent encore). **Pas vérifié** : la tablette et l'ordinateur, le clavier et la manette, les cibles de 44 px.
- **Suite** : la collection qui se garde au cartable, puis la bêta du Rogue au match à cartes (docs/refonte-v35-regles.md, parties 0 et 5).
