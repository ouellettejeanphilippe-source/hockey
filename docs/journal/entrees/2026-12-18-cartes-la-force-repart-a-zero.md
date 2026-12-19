# 18 déc. 2026 — La force repart à zéro (V36, tranche 2 ; 4.86.0)

**Au Rogue · bêta, les charges d'adjoint, les cartes maudites, le compte des cartes qui grandissent et les bonus de pochette vivent dans la run : une run neuve part sans eux, et ta collection n'est plus que l'album.**

- js/run.js (`R.charges`, `R.maudites`, `R.comptes`, `R.bonus` ; `nourrirLaRun` au sifflet ; `heriterDeLaCollection`, la migration d'une run entamée avant), js/collection.js (l'album et les jetons ; `nourrirLaCollection` et `apresLesCharges` partis), js/run-jeu.js, js/run-scenes.js (Alignement › Paquet lit la run), js/match-cartes.js (la collection sans adjoints, maudites ni bonus), scripts/lib/run_robot.mjs (les robots jouent la force de leur run). Le pourquoi et la mesure : docs/decisions.md.
- Juges : `scripts/check_repart.mjs` (neuf, dans `tout.mjs`), `check_sauvegardes` (la migration, `nourrirLaRun`), `check_run` ; `tout.mjs` (45 verts), `check_mort`, `BETA=1 check_run`, `check_moments_si`, `check_brouillard`, `check_arret`, `check_cible`, `check_dernier` verts. `mesure_run` : sans bêta, identique ; `BETA=1 ROBOTS=malin`, 109,4 → 112,1 points, la Coupe 4 → 2 sur 64, congédié 9 → 4.
