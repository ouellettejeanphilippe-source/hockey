# 22 déc. 2026 - La run 2 : garder le handicap, rendre le choix

**Au repêchage du Rogue, chaque tour offre maintenant au moins deux joueurs que tu peux payer. À la deuxième run, ton cartable payé à plein salaire laissait souvent un seul joueur sous le budget (deux tours sur trois) ; la run 2 reste plus dure que la première, mais tu choisis à chaque tour** (JP, 22 déc. : *garder le handicap, rendre le choix*).

- js/run.js `RUN.REPECHAGE.CHOIX` (2), `tirerLeVestiaire`. Trois façons mesurées sur 32 graines avant de coder (docs/decisions.md, la run 2).
- Juges : `check_repechage_choix` (neuf, dans `verifier.yml`, rogue-mesure ; rouge sur l'ancien jeu), `tout.mjs`, `check_mort`, `check_scene`, `essai_run`, `mesure_run`. Version (4.297.0).
