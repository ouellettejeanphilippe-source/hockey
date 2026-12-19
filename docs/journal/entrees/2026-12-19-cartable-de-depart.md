# 19 déc. 2026 - Le cartable de départ, fourni au plancher (4.135.0)

**À la toute première run, un club modeste fournit dix-sept joueurs, chacun au salaire du plancher : six tours de repêchage au lieu de vingt-trois. La première run reste dure (séries 34 %, congédié 10 %, à 256 graines).**

- js/run.js (`RUN.DEPART`, `cartableDeDepart`, `estFourni`, `prixDe`, l'option `depart`), js/run-jeu.js, js/run-scenes.js (le repêchage nomme le club), scripts/lib/run_robot.mjs, scripts/mesure_run.mjs (`PREMIERE=1` le demande), scripts/mesure_carriere.mjs, scripts/check_run.mjs. Les mesures : docs/decisions.md.
- Juges : `check_run` (17 fournis au plancher, six tours), `check_pareil`, `PREMIERE=1 mesure_run` (64 et 256 graines), `mesure_main`, `tout.mjs`, `check_mort`.
