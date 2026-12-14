# V35 · Le paquet qui se bâtit — tranche 2d, troisième part : Alignement › Lignes

L'extrait de `docs/refonte-v35-paquet.md` (tranché 20) pour la troisième des quatre parts de la tranche 2d. La maquette : `docs/maquettes/v35-trois-endroits.html`, le téléphone de gauche.

**Ce n'est pas une refonte, et rien ne part** : la page des lignes garde son tableau et ses chiffres ; elle gagne une rangée par unité. `check_refonte` ne s'y applique pas.

## Ce que JP a dit

JP, 13 déc. 2026 : *c'est pas clair comment bâtir, quelles cartes t'as* ; l'Alignement dit **d'où viennent** tes cartes de joueurs. Le 14 déc. : *continuer, aussi, utilise ton claude game studio […] pour tester et améliorer*.

## Ce qui est livré (bêta)

- **Sous chaque trio et chaque paire, les deux cartes au plus qu'il offre quand il saute** (`offresDe`, js/run-scenes.js) : l'icône, le nom (« ★ » pour une carte forte, un badge Or ou mieux), le joueur qui la porte. Sans badge Argent ou mieux, la rangée le dit.
- **La même liste que le match** : l'écran et l'arrêt lisent `offresDesJoueurs` (js/combat.js), tirée de `cartesDuClub` ; un blessé cède sa case à son remplaçant du soir, comme le match le jouera. Aucun dé ne bouge : les graines 7 et 11 jouent la même saison de bêta sur la branche et sur main.
- **Une carte touchée ouvre sa fiche**, sous le tableau : la vraie carte (`faceDeJeu`) à gauche, ce qu'elle fait (le texte fort si elle est forte), qui la porte et à quel badge, quand elle s'offre, son usage, et la règle des deux cartes par arrêt.

## Ce qui s'écarte de la maquette, posé à JP

La maquette dessine deux faces de carte à côté des joueurs de chaque unité, sur un panneau sans colonnes de chiffres. À 50 px de large, le nom du carton ne se lit pas, et les chiffres du tableau sont ceux que JP a demandés le 3 déc. Livré : deux noms par unité, la vraie carte au toucher. La question est posée à JP (14 déc.) avec les deux autres options (les faces comme la maquette ; de petites faces sous chaque unité).

## La revue du studio (14 déc.)

`rogue-ux` a relu les deux pages (Paquet et Lignes) contre le code du moteur : huit constats, aucun bloquant. Corrigés : le remplaçant d'un blessé compte dans les offres ; la carte forte se dit ; une offre touchée lâche le joueur tenu, et un joueur touché ferme la fiche ; les deux gestes de la fiche du Paquet restent visibles à 360 × 640 (collés au bas de la fiche) ; le focus du clavier revient à la carte cerclée quand un bouton s'éteint ; « Aucune au paquet » dit pourquoi le bouton est éteint ; la pile de Ce soir dit son compte aux lecteurs d'écran. Laissé : Échap, fiche ouverte, ouvre la pause (comme pour un joueur tenu). Le testeur du studio (`qa-tester`) s'est arrêté sans rapport ; ses essais ont été faits à la main : une maudite et une charge d'adjoint dans leur fiche, une clé de carte disparue dans une vieille sauvegarde (la page ne plante pas), le paquet plein.

En chemin, un bogue de la part précédente (#487) : le geste de la fiche s'appelait comme celui de l'Album du Club et l'écrasait. Renommé `voir-jeu` ; `check_neuf` refuse maintenant un geste écrit deux fois.

## Ce qu'il touche

`js/run-scenes.js`, `js/run-jeu.js`, `js/combat.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_neuf.mjs`.

## Ce qui n'est pas prouvé par un juge

`check_scene` et `essai_run` ne connaissent ni la page du Paquet ni la rangée des offres : les critères se prouvent à la main, au navigateur, à 390 × 844, 360 × 640 et 1440 × 900. Un juge « l'écran offre ce que l'arrêt offre » reste à écrire.
