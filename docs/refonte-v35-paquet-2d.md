# V35 · Le paquet qui se bâtit — tranche 2d, première part : la face d'une carte, et l'arrêt

L'extrait de `docs/refonte-v35-paquet.md` (tranchés 15, 19 et 20) pour la première des quatre parts de la tranche 2d. Le devis n'a pas passé `/revue-design` à cinq relecteurs (leur limite de la semaine) : relu par un seul, en lisant le code qu'il touche.

## Ce que JP a dit

JP, 12 déc. 2026, sur trois maquettes de la face d'une carte : la direction A, *le carton de hockey, l'usage dans le coin*. Le 13 déc. : *tu la touches, tu lis son détail, puis « Jouer »* ; *uniformiser le fonctionnement et l'UI pour être un mix cohérent de EHM, Slay the Spire et Pokémon TCG* ; *c'est pas clair comment bâtir, quelles cartes t'as*.

## Ce qui est livré

- **Une seule face de carte au match à cartes** (`faceDeJeu`, js/carte-jeu.js) : le carton de hockey des cartes du jeu (`carteHtml`), à la couleur de sa famille, son niveau en losanges. Le coin où une carte de joueur dit sa position dit combien de fois elle sert : la planchette (toujours là, de ton club), la carte (pigée), une rondelle (une fois par match), les rondelles du seau (les charges d'un adjoint), la croix (maudite).
- **L'arrêt** : tes cartes de front, quatre par rangée au téléphone. Tu en touches une : elle se cercle, et sa fiche s'ouvre dessous — ce qu'elle fait, ce qu'elle vise, qui la porte, ce qu'elle coûte, sa chance de partir, le duel de cotes (leur côté en fourchette) — avec « Jouer ». Une carte à choix dit ses choix dans sa fiche, chacun son « Jouer ». Tant que rien n'est touché, le bas dit ce qu'on sait d'eux.
- **« Mon paquet »**, pendant le match : les mêmes faces, une par carte, « ×2 » sur un doublon ; pigées à cet arrêt, encore dans le paquet, à la défausse.
- **Les deux cartes jouées** se montrent face à face, en cartons.
- **Ta collection** (le mode d'essai) : les mêmes faces, celles qui manquent en gris.

## Ce qui reste, et pourquoi

- Le carton lui-même (`carteHtml`, js/cartes.js) ne change pas : *les cartes du jeu restent telles quelles* (JP, deux fois).
- Les feuilles des unités, du brassage et de la fiche d'une unité : elles ne montrent pas de carte.
- Les trois endroits du bureau (Alignement › Lignes, Alignement › Paquet, Mon club › Classeur) et les jambes sur 100 : les trois autres parts de la tranche 2d.

## Ce qu'il touche

`js/carte-jeu.js` (neuf), `js/arret.js`, `js/combat.js`, `js/ouverture.js`, `js/match-cartes.js`, `style.css`, `sw.js`, `js/version.js`.

## Ce qui part

- `optionHtml`, `miniCarte`, `coutHtml`, `quiPorte`, `UN_BADGE` : la carte en texte de l'arrêt, les deux mini-cartes du retour, le coût et « qui peut la porter » de « Mon paquet ».
- `c-niv` et la tuile de la collection du mode d'essai (« tuile », « tuiles »), qui prend la même face.
- `c-tete`, `c-cout`, `c-tx`, `c-non`, `c-cond`, `c-rq`, `c-duel`, `c-choix` : les blocs de la carte de papier.
- La grille des options et celle de la main (« opts », « mains » dans le CSS du match à cartes).

## Les critères d'acceptation

- À 390 × 844, 360 × 640 et 1440 × 900 : l'arrêt s'ouvre, une carte touchée montre sa fiche et son « Jouer » sans défiler à 390 × 844 pour une carte à un choix, rien ne déborde de côté, aucune cible sous 44 px, aucune erreur de page.
- Les juges du match ne bougent pas : `check_reprise`, `check_cible`, `check_brouillard`, `BETA=1 check_run`.
- `check_refonte` vert sur cet extrait.
