# V35 · Le paquet qui se bâtit — tranche 2d, deuxième part : Alignement › Paquet

L'extrait de `docs/refonte-v35-paquet.md` (tranché 20) pour la deuxième des quatre parts de la tranche 2d. La maquette approuvée : `docs/maquettes/v35-trois-endroits.html`, le téléphone du milieu.

## Ce que JP a dit

JP, 13 déc. 2026 : *c'est pas clair comment bâtir, quelles cartes t'as, les decks* ; *toutes ces choses, mais à des endroits différents du UI, donc deck, classeur, alignement*. Le 14 déc. : *continue*.

## Ce qui est livré

- **Alignement › Paquet dit ce que tu joues ce soir** (`pagePaquet`, js/run-scenes.js) : ton paquet sur une table, en vraies cartes (`faceDeJeu`), « ×2 » sur un doublon, tes maudites d'abord, puis ses places vides jusqu'à vingt ; les cartes gardées qui attendent hors du paquet, en gris ; ton banc (tes pièces, puis les charges de tes adjoints) ; ta règle de saison, ta carte de run et tes bonus en une ligne. Une ligne en tête renvoie aux Lignes pour les cartes de tes joueurs.
- **Une carte touchée se cercle et ouvre sa fiche**, sous la table : ce qu'elle fait, son usage, son niveau, combien sont au paquet. Touchée encore, ou par son ✕, la fiche se ferme. Une pièce du banc mène à Alignement › Banc.
- **Deux gestes dits, dans la fiche** : « Une de plus » (ou « Mettre au paquet ») et « En sortir une » (`mettreAuPaquet`, `sortirDuPaquet`, js/run.js). Le bouton dit pourquoi il est éteint : « Toutes au paquet », « Paquet plein ».
- **Une pile à Ce soir** (bêta), à côté des pochettes : « Paquet 16 / 20 », qui ouvre la page.

## Ce qui s'écarte de la maquette, et pourquoi

- **Quatre cartes de front au téléphone, pas cinq** : à cinq, le nom sur le carton ne se lit plus (69 px de large). La table défile dans sa boîte.
- **Les deux gestes de l'atelier restent ici pour l'instant** : le tranché 20 les place à Mon club › Classeur, qui n'existe pas encore. Les retirer maintenant laisserait la run sans moyen de changer son paquet. Ils déménagent à la part du Classeur.
- **Pas de compte des cartes de tes joueurs** dans la ligne qui renvoie aux Lignes : le compte vient avec la part Alignement › Lignes.

## Ce qu'il touche

`js/run-scenes.js`, `js/run-jeu.js`, `js/run.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_run.mjs`.

## Ce qui part

- Le tableau de texte d'Alignement › Paquet (trois colonnes : Carte, Niveau, Au paquet), ses rangées et son panneau d'explication.
- `changerAuPaquetDeRun` : le toucher qui faisait un cycle caché (une de plus, puis, au bout, toutes dehors).
- `paquet-carte` : le geste de l'écran qui l'appelait.

## Les critères d'acceptation

- À 390 × 844, 360 × 640 et 1440 × 900 : la pile de Ce soir ouvre la page, une carte touchée montre sa fiche, « En sortir une » puis « Une de plus » ramènent le même paquet dans la sauvegarde, rien ne déborde de côté, aucune cible sous 44 px, aucune erreur de page.
- `check_run` (le paquet de la run : la fiche sort chaque exemplaire et les remet, jamais un de plus), `check_reprise`, `check_mort`, `check_css`, `tout.mjs`.
- `check_refonte` vert sur cet extrait.
