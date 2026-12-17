# 17 déc. 2026 · Sur glace à un doigt : le geste part à l'image même du lâcher (4.71.0)

JP, après l'essai de la 4.70.0 : *le jeu est pas assez snappy, aussi le mode à un doigt, ça doit être vif et instantané au relachement, tir, passe ou mise en echec*.

Ce qui traînait : le coup de doigt tenait le bouton de tir de 0,08 à 0,2 s pour le charger, puis le lâchait ; la passe partait au relâchement du bouton, 0,06 s plus tard.

- **`e.vif`** (js/physique.js) : une entrée de plus. La passe touchée et le tir partent au pas même de l'appui ; le tir se charge d'un coup à `e.force` (0 à 1).
- **Le coup de doigt** (js/sur-glace.js) ne dure plus qu'une image : tir, passe ou charge à l'image du lâcher. La force du tir suit la vitesse du doigt, jusqu'au frappé chargé à `COUP.fort` 1,2 px/ms.
- **Plus facile à déclencher** : `COUP.vite` 0,5 → 0,3 px/ms, `court` 22 → 14 px. Mes chiffres.

`check_physique` 247 vertes (deux vérifications neuves : la passe vive et le tir vif partent au pas de l'appui). Pas jugé : le doigté sur un vrai téléphone.

Reste, posé à JP sur carte : ce qui manque de vivacité dans le reste du jeu (la passe au bouton part au relâchement depuis la 4.69.0 ; la poussée du patin).
