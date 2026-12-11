# L'économie de cartes au bureau (V35 bêta, tranche 2)

La boucle économique des cartes de jeu est branchée au bureau du Rogue :

- **Pochettes de cartes** : jeu (30 jetons) et banc (35 jetons) achetables à Ce soir, payées en jetons de run (R.jetons), sans limite de quart (décision Q8 de JP).
- **Bonus** : « Une carte de plus » (25 jetons) et « Le coup de pouce » (40 jetons) achetables, plus gagnés en jouant — un gros match gagné aux cartes donne « plus », un objectif tenu au bilan donne « garantie ».
- **Onglet Paquet** à l'Alignement : montre le contenu du paquet et les bonus en attente.
- L'astuce technique : `acheterPochetteDeCartes` pose temporairement `J.jetons` au prix de la pochette avant d'appeler `ouvrirPochetteJeu`, puis restaure — les jetons de run paient au lieu de ceux de la collection.

Fichiers touchés : `js/run.js`, `js/run-jeu.js`, `js/run-scenes.js`, `style.css`.
Tests : tout.mjs (39 verts), check_mort (4 verts), essai_run BETA=1 (38 verts), check_scene (43 verts).
PR : #460.
