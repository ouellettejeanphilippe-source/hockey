# 19 déc. 2026 - Les affiches d'avance, à la cédule (V34, tranche 2 bis ; 4.108.0)

**Au Rogue et dans sa bêta, tes affiches se posent d'avance : à la Ligue › Cédule, chaque soir ordinaire du quart dit ce qu'il paierait, un toucher le pose, un autre le retire, jusqu'à sa mise au jeu ; le soir venu, il est déjà en affiche. Le même nombre, aucune force de plus.**

- js/run.js (`soirsAPoser`, `encercler`, `affichesLibres`, `R.quart.encercles`, `naitreLeSoir`, le destin qui échange deux soirs), js/run-scenes.js (la cédule, l'accueil, la vue du quart), js/run-jeu.js (`poser-soir`, `vers-cedule`), scripts/lib/run_robot.mjs (`poserDAvance`, `cedule`), scripts/mesure_run.mjs (`CEDULE=1`). Le pourquoi et les mesures : docs/decisions.md.
- Juges : `check_run` (42 : poser, retirer la même sauvegarde, les refus, le soir venu), `check_pareil` (la même saison qu'à `origin/main`), `tout.mjs`, `check_mort`.
