# 12 déc. 2026 — La revue des cartes : les réglages, l'adoucissant, le paquet de la run

**Jouer une carte paie enfin (elle coûtait plus qu'elle ne rendait) ; le destin vient trois fois moins ; l'adoucissant ne défait plus le plafond ; une carte achetée entre au paquet de la run, et chaque run repart du même lot.** JP : *le paquet de réglages, puis remesurer*.

- js/combat.js `K_JEU` 0,75, `PALETTE_LEGALE` 0,4 ; js/run.js `DESTIN.CHANCE` 0,015, `RUN.BONI.JETONS` 6, `RUN.ADOUCIR` { 8 jetons, le quart reste }, « sans point de défaite » 0,98 ; le paquet de la run (`R.paquet`, `R.achetees`, `paquetDuMatch`, `changerAuPaquetDeRun`, `atelierDe`), l'atelier à Alignement › Paquet ; js/collection.js `paquetDeDepart`.
- Mesuré en paires (40 cartes, 200 matchs chacune) : une carte jouée −0,11 → +0,02 but ; les cartes 9,8 → 15,8 % des buts ; aucune dominante. docs/decisions.md.
- `tout.mjs` (39), `check_mort`, `check_run` (40, le paquet de la run jugé), `check_sauvegardes` (48), `check_reprise` (10), `check_scene` (43), `essai_run` (39) verts ; `BETA=1 check_run` rouge sur « ce qui cloche » (2,1 marques par soir : les cartes fatiguent), hors CI, à reprendre avec les jambes sur 100.
