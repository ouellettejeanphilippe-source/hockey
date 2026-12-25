# Le match à cartes au téléphone (4.396.0)

Un match complet joué à 390 px, du choix des clubs au sommaire, à la suite de Sur table.

**Le bogue.** Pendant un avantage numérique, le tableau gagne deux lignes (« AN PHI · 120 s ») et poussait la vitesse, la pause et la fin sous le bas de l'écran ; à la fin du match, « Continuer » était coupé. La glace ne se remesurait qu'à l'arrêt, et seulement avec une carte en jeu. Elle se remesure maintenant chaque fois qu'un bloc du direct change de hauteur (`rangerLeDirect`, js/arret.js, un `ResizeObserver`), et raccourcit d'autant. À 360 × 640, les commandes dépassaient toujours de 10 px : le plancher de la glace pendant le direct passe de 120 à 64 px (celui de l'arrêt n'a pas bougé).

**Corrigé aussi** : au sommaire (82-0, Rogue, match à cartes), la ligne d'un club prend sa couleur unie, sa seconde couleur reste la barre de gauche. Le dégradé mettait les tirs des Flyers en noir sur presque noir.

**Le juge** : dans `essai_arret`, aux trois tailles, les commandes restent à l'écran, tel quel et avec un tableau allongé de 40 px. Rouge sur l'ancien code (39, 40 et 50 px dessous), vert sur le nouveau.

**Pas touché** : au match hors saison, « À mort » parle encore de joueur « perdu pour la run », alors qu'il n'y a pas de run.
