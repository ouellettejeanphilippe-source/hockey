# 16 déc. 2026 · Le match à cartes en onglets, les joueurs sous la glace (4.40.0)

JP, après avoir essayé la 4.37.0 : *Le ui de match est à chier, les animations ont toujours pas de sens, faudrait onglets genre glace, sommaire, stats, pis mettre les joueurs sous la glace sur une ligne, pas à côté en colonnes*.

## Ce qui est fait

- **Trois onglets, là tout le match** au match à cartes : Glace, Sommaire (le fil, avec son filtre « Voir tous les tirs » revenu), Stats (les statistiques du match, rafraîchies à chaque jeu). `ongletsDuMatch` (js/direct.js) remplace `ongletsDePause` ; les autres directs gardent leur barre qui ne s'ouvre qu'en pause. Un arrêt ramène à Glace, puisque les cartes s'y déposent.
- **Les joueurs sous la glace**, une ligne par club, eux puis toi : le sigle, les cinq noms de famille de ceux qui sont sur la glace, et dessous les jambes des quatre trios et des trois paires, l'unité sur la glace cerclée (`bancHtml`, js/arret.js). La colonne à côté de la glace est partie, et la grille de `.live-sheet.debout` avec elle : la glace est au centre.

## Vérifié

- Au navigateur, 390 × 844 et 1280 × 800 : les trois onglets, glisser une carte sur la glace, « Au jeu », aucune erreur de page.
- `tout.mjs` 39 verts, `check_mort` 4, `check_css` 8, `check_scene` (voir la PR).

## Pas fait, à reprendre

- **Les animations** : JP dit encore qu'elles n'ont pas de sens. Une carte de décision est posée (recommandé : les visages restent en formation dans la zone du jeu, seuls bougent la rondelle et un geste nommé à la fois, au moment du fil). Rien de changé aux animations ici.
- Pas essayé au vrai doigt. Ensuite, toujours tranchés et pas codés : « tu choisis qui saute », le momentum.
