# 14 déc. 2026 — Les jambes : une seule barre sur 100, qui ne remonte plus (tranche 3b)

**Au match à cartes, les jambes sont celles de la saison : la glace, tes cartes et leurs coups les usent, et rien ne remonte dans le match.** JP : *une ressource sur tout le match, genre fatigue, pas quelque chose qui remonte* ; *l'endurance et points de vie en même temps*.

- **Fusionné plus tôt ce jour** : #489 (le budget de l'arrêt, chaque carte rencontre, la passe de jouabilité, 4.29.0).
- **Tranché par JP** (cartes de décision) : une seule barre ; *il perd 45, la nuit rend plus* ; l'endurance par le vrai temps de glace ; aucune main de départ ; une ligne par club à l'arrêt.
- **Codé** (`docs/refonte-v35-main-5.md`, 4.30.0) : les jambes d'unité sur quatre crans et `reposDe` partis ; `jambesDUnite`, `enduranceDe` ; 2,3 par minute pour un attaquant, 1,6 pour un défenseur ; une carte dure enlève 12 moins la moitié de la robustesse au trio d'en face ; les jambes du match reviennent à la saison ; la nuit rend les trois quarts (`RUN.NUIT_BETA`).
- **Mesuré** : le premier trio passe de 96 à 52 dans un match ; 64 saisons : 110,7 points, 84 % en séries, 1 Coupe.
- **Écart dit à JP** : 2,3 par minute et non 3, pour que le trio perde bien environ 45 tout compris.
- **Corrigé** : `leurFilet` annonçait un rappel pour un gardien adverse blessé dans la ligue.
- **La suite** : faire monter le budget dans la run ; les cartes posées sur un joueur (la liste à JP d'abord) ; le devis de l'arbre aux bascules.
