# L'ouverture ne charge que le menu (4.377.0)

JP, 24 déc. 2026 : *Pourquoi le jeu commence en chargeant le vestiaire?*, puis *Charge juste le menu?*. Sur la carte : le titre tout de suite, et le code du jeu qui attend qu'on ouvre un mode, au prix d'un chargement au premier lancement.

**Ce qui n'allait pas.** La page chargeait `js/game.js`, donc tout le jeu : 67 modules (2 Mo, le moteur compris) et 0,6 Mo de données, pour montrer trois affiches qui n'ont besoin de rien de ça.

**Ce qui change.**
- `js/titre.js` est le premier fichier de la page : la palette, la synchro, la surveillance de la version et `js/menu.js`. Le jeu se charge une seule fois, au premier bouton qui en a besoin ; un trait court au pied du bouton pendant ce temps. Le clavier et la manette le chargent au premier signe.
- Les parties, l'import, l'export et l'état de la synchro n'attendent pas le jeu.
- Recharger en pleine partie passe tout droit au jeu, comme avant.
- L'écran de chargement montre « CAP 82-0 » à la place qu'il a au menu, avec un trait ; « Chargement du vestiaire LNH… » est parti, le rond qui tournait aussi (`spin` sort de la liste blanche de `check_lisibilite`).
- `js/hors-reseau.js` : le mot « Pas de réseau » sort de `js/game.js`, pour servir au titre.

**Mesuré** (processeur ralenti 4 fois).
- Première visite, 4 Mbit/s, sans cache : le menu à 2,8 s au lieu de 8,6 s ; le premier bouton attend alors 6,3 s.
- Le jeu déjà sur l'appareil : le menu à 0,5 s, le premier bouton attend 0,6 s.

**Les juges.** `essai_hors_reseau` exige que le titre ne demande ni le jeu, ni le moteur, ni les données, que le bouton touché dise qu'il charge, puis que son geste se fasse. `essai_synchro` attendait n'importe quelle navigation, il attend maintenant le vrai rechargement.

**À savoir.** Un essai qui lit `state.index` au titre doit appeler `loadIndex()` lui-même : le jeu n'est pas encore là.
- `check_couches` suivait les greffes depuis la page par les seuls imports fixes : il exige maintenant que le titre importe js/game.js, que js/game.js atteigne js/greffes.js, et que le titre n'atteigne ni le moteur ni le Rogue.
- `essai_eclair` attend `pret` (exporté par js/game.js) après avoir importé le jeu au titre.
- Rouges déjà sur main, pas de ce lot : `check_encadres` (Sur glace, « le trio annoncé est celui qui saute sur la glace », 0 annoncé) et `essai_exhibition` (hors CI : l'essai était périmé, réparé au lot suivant, 2026-12-24-simule-les-tirs-de-barrage.md).
