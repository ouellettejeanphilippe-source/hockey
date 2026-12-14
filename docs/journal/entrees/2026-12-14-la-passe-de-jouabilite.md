# 14 déc. 2026 — La passe de jouabilité du match à cartes, et chaque carte rencontre la leur

**Le match à cartes se lit plus vite : une carte pigée par arrêt, une carte un jeu, qui saute sur la glace, une fiche courte, et le résultat dit ce que chaque carte a donné.** JP, à l'essai : *actuellement, c'est pas jouable* ; *tout pour faciliter le ui et la compréhension*.

- **Tranché par JP** (carte de décision) : *Chaque carte rencontre* la leur, pas seulement la première mise au jeu.
- **Demandé par JP** (ses mots au complet dans `docs/refonte-v35-main-4.md`) : freiner la pige à une ; les lignes sur deux lignes ; raccourcir les infos d'effet ; plus de carte à double effet à choisir ; au sommaire, dire si la carte a eu un effet et lequel.
- **Codé** (4.29.0) : `REGLE.PIGE` à 1 ; les dix-sept cartes à choix gardent leur premier jeu ; deux rangées « Toi / Eux » à l'arrêt ; la fiche en une phrase et deux lignes ; « Tes cartes ce soir » au résultat (`bilanDeLaCarte`, `R.apres.cartes`) ; `rencontresDe`.
- **Corrigé** : la sanction d'une carte mesurée, perdue à l'extrait 3 ; la fourchette d'une valeur à zéro (`check_brouillard` rouge depuis l'extrait 3).
- **Mesuré** : 2,2 cartes en main à l'arrêt (7,3 avant), 38 % des arrêts sans carte jouable (20 %), 7,3 cartes jouées par match (11,6), 3,7 buts pour (5,5) ; 64 saisons : 106,0 points (108,7), 81 % en séries, 0 Coupe.
- **À poser à JP** : une main de départ ; ce que deviennent les seconds jeux des cartes à choix ; une carte qui fait piger.
- **La suite** : 3b, les jambes (une barre sur 100), puis les cartes posées sur un joueur, puis le devis de l'arbre aux bascules.
