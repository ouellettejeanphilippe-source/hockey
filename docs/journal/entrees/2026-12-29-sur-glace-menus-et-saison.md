# Sur glace : les menus dans l'aréna et la saison courte (29 déc. 2026)

JP, sur cartes : *A : dans l'aréna* ; *Une saison courte* ; *Non, le vrai club jusqu'au bout* ; et *Series Comme irl, mais je peux choisir avant*. Devis : `docs/refonte-v45-sur-glace-menus.md`.

- **Les menus** (`js/glace-menus.js`) : un accueil posé sur la vraie glace, à la couleur de ton club ; les trois pas forcés sont partis. Les clubs, les trios, les règles, les commandes et l'image ont chacun leur écran.
- **La saison** (`js/glace-saison.js`) : vingt matchs contre les vrais clubs de l'année, un match dehors, le classement, puis les séries de l'époque, courtes ou éclair. Un match fermé en plein jeu compte une fois, à la reprise.
- **Les juges** : `check_glace_saison` et `essai_glace_saison`, neufs. Les autres essais passent par les nouveaux écrans ; aucune borne n'a bougé. `check_clarte` connaît la troisième clé de Sur glace (`cap82_glace_saison`).
- **Reste** : l'essai de JP au téléphone ; la saison ne suit pas d'un appareil à l'autre.
