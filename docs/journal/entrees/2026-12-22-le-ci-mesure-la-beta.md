# 22 déc. 2026 - Le CI mesure la bêta (V40, tranche 1)

**Chaque PR et chaque poussée sur main mesurent maintenant la bêta à cartes, aux bornes d'aujourd'hui : un travail `rogue-beta`, lisible, qui ne bloque la fusion de personne tant que JP n'a pas tranché les bornes que la bêta ne tient pas (les Coupes, les galons)** (JP, 22 déc. : la bêta devient La saison ; docs/refonte-v40-bascule.md, tranche 1).

- .github/workflows/verifier.yml `rogue-beta` : `BETA=1 GRAINES=64 FILS=4 node scripts/mesure_run.mjs`, hors des needs de `verifier` et de `fusionner` (qui n'attend que `terrain` et `verifier`). Quatre fils pour les quatre cœurs de l'exécuteur ; 256 runs, 11 à 19 minutes (32 runs en 102 s ici). Aucune borne ne bouge. Version 4.298.0.
