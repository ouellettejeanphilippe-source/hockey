# 14 déc. 2026 — Le budget de l'arrêt : plusieurs cartes, payées de 2 points (tranche 3a), et les jambes à refaire

**Au match à cartes, tu joues plusieurs cartes au même arrêt, payées d'un budget de 2 points.** JP : *plusieurs cartes qui s'additionnent* ; sur carte : *un budget par arrêt*, puis *2 points, qui montent dans la run*.

- **Fusionné plus tôt ce jour** : #488, tout se pige et la main en éventail (4.27.0).
- **Codé** (`docs/refonte-v35-main-3.md`, 4.28.0) : `REGLE.BUDGET`, `prixDe` (1 jusqu'à ◆◆◆, 2 au-delà) ; une option d'office gratuite en plus ; la première carte mise au jeu mène et rencontre la leur ; le robot dépense son budget ; à l'écran, « Mettre au jeu » dans la fiche, puis un seul « Au jeu ».
- **Mesuré** : 7,3 → 11,6 cartes jouées par match, 4,3 → 5,5 buts pour ; 64 saisons, 109,3 → 108,7 points.
- **Tranché par JP ce jour pour la suite (3b), au devis** : *faut un prix, mais aussi effet sur jambes, si pertinent* ; *les jambes devraient être une ressource sur tout le match, genre fatigue, pas quelque chose qui remonte* ; *les jambes, c'est l'endurance et points de vie en même temps, passe et tir attaques phys et mag* ; *fais que tout marche logiquement dans cette logique* ; *décisions, coups, temps de glace* ; *plus énergie basse, moins efficace et plus de chance de blessures* ; **une seule barre** (le match part des jambes de saison).
- **La revue de `rogue-design`** (au § 3.5 bis du devis) : deux barres de jambes existent déjà, les coups n'en enlèvent pas encore, presque aucune carte n'en coûte ; un premier chiffrage sur 100.
- **Décidé sans carte, à redire à JP** : la première carte mise au jeu est celle qui mène.
- **La suite** : 3b, les jambes (une barre sur 100, la pente d'efficacité et de blessure, les coups, les potions), mesurée avant d'être montrée ; puis les cartes posées sur un joueur ; le devis de l'arbre aux bascules.
