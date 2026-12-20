# 20 déc. 2026 - Un renfort entre les rondes (4.171.0)

**Au Rogue et dans sa bêta, avant le premier match de chaque ronde des séries après la première (après l'histoire de ronde), le marché du quart se rouvre une fois : une pièce de banc parmi trois, une carte à monter, avec les jetons qui restent.**

- js/run.js (`renfortDu`, `ouvrirLeRenfort`, `quitterLeMarche`), js/run-jeu.js (« Au combat »), js/run-scenes.js (« Le renfort »), scripts/lib/run_robot.mjs, scripts/check_run.mjs. Le pourquoi et les mesures : docs/decisions.md.
- Juges : `check_run` (46), `mesure_run` (64 graines : la Coupe du malin 7 → 6 sur 64), `check_scene`, `essai_run`, `tout.mjs`, `check_mort`.
