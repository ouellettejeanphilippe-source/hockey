# Un passif par joueur, à la place des adjoints (31 déc. 2026)

- Chaque joueur du Rogue a un passif qui part tout seul au match à cartes. Seize catégories (son badge), douze passifs chacune, choisis par sa vraie saison (JP, sur carte). Devis : docs/refonte-v50-passifs.md.
- 83 vraies histoires d'un joueur et d'une saison, et 9 surnoms, chacun avec sa source, liée sur la fiche.
- Les adjoints et leurs charges sont partis, des pochettes comme du banc. Une run en cours les perd et garde le reste.
- À l'écran : « Tes passifs » sous Alignement › Banc, « Son passif » sur la fiche, le visage et le nom sous ta carte pendant le match.
- Tests : `check_passifs` et `mesure_passifs` sont neufs ; `check_deck`, `check_jeux`, `check_run`, `check_repart` et `check_sauvegardes` ne parlent plus d'adjoints.
- Mesuré, 864 soirs en paires : 4,1 passifs par club et par match ; 74 % de victoires avec, 70 % sans.
