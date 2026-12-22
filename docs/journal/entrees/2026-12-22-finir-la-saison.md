# 22 déc. 2026 - Finir la saison

**Au Rogue, quand les séries sont hors d'atteinte (seize clubs ont déjà plus de points que tout ce que tu peux encore faire), une ligne du proprio en tête de Ce soir offre de finir la saison d'un trait. Chaque soir qui reste se joue comme si tu touchais « Simuler » (« Au match » dans La saison) sans un geste : le proprio fait ses bilans et peut congédier, les jetons s'accumulent, tes affiches posées se jouent, les histoires tombent, les portes, les pièces et le marché ne prennent rien** (JP, 22 déc. : *comme « Simuler » chaque soir*).

- js/run.js `seriesPerdues`, `pasDuSaut`, `finirLaSaison`, `CHANCE_DU_SOIR` (la chance du saut et celle de Ce soir, la même constante) ; js/run-jeu.js `finirEnSautant` ; js/run-scenes.js `sceneFinir`, la ligne des nouvelles.
- Juges : `check_finir` (neuf : le saut contre les gestes de l'écran, octet pour octet, dans La saison et la bêta ; jamais offert à une place encore possible), `essai_finir` (neuf, au doigt à 390 × 844), dans `verifier.yml` (rogue-ecran) ; `tout.mjs`, `check_mort`, `check_scene`, `essai_run`. Version (4.280.0).
