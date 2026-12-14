# V35 · Le match à cartes, comme à Pokémon — tranche 2 : ta main en éventail

L'extrait de `docs/refonte-v35-main.md` pour sa deuxième tranche. La maquette choisie par JP : `docs/maquettes/v35-la-main.html`, direction A.

## Ce que JP a dit

JP, 14 déc. 2026, devant une capture de Pokémon TCG Pocket : *sans copier interface, check la main en bas* ; *juste la main*. Sur carte de décision : **A · L'éventail**. Puis : *oublie pas que les cartes doivent être maintenant des vraies cartes style hockey* ; *main infinie*.

## Ce qui est livré

- **Ta main est au bas de l'arrêt, en éventail** : toutes les cartes que tu as pigées et pas jouées, en arc, qui se chevauchent ; chacune est la vraie face (`faceDeJeu`). Celle qu'on touche monte et ouvre sa fiche au milieu, avec « Jouer ».
- **Une carte qui ne se joue pas à cet arrêt reste dans l'éventail, éteinte** ; touchée, sa fiche dit pourquoi, et qu'elle reste dans ta main.
- **Une grosse main** : l'éventail se resserre jusqu'à 44 px visibles par carte, puis glisse du pouce (essayé à 13 cartes).
- **Les cartes d'office** (la situation, le coach, tes adjoints) restent en haut, à part : elles ne sont pas dans ta main.
- **« Ta main · N cartes »** dit le compte, et mène à « Mon paquet » (ce qui reste au paquet, la défausse).
- **Sur un téléphone court** (360 × 640), les cartes rapetissent et « Jouer » reste à l'écran quand la fiche défile.

## Ce qui s'écarte de la maquette, et pourquoi

- **Les cartes d'office sont de vraies faces, pas trois boutons de texte** : JP a rappelé après la maquette que les cartes sont de vraies cartes, et la règle « une seule face de carte au match à cartes » le veut.
- **Un doublon en main se joue comme sa jumelle** (les deux s'allument) plutôt que de s'éteindre.

## Ce qu'il touche

`js/arret.js`, `style.css`, `sw.js`, `js/version.js`.

## Ce qui part

- La ligne « Pas maintenant : … » sous la grille, qui listait en texte les cartes pigées qu'on ne pouvait pas jouer.
- Le bouton « Mon paquet · N » de l'en-tête de l'arrêt.
- La main mêlée aux cartes d'office dans une seule grille.

## Les critères d'acceptation

- À 390 × 844, 360 × 640 et 1440 × 900 : la main se voit entière ou glisse, une carte touchée ouvre sa fiche, « Jouer » est à l'écran, une carte éteinte dit pourquoi, rien ne déborde de côté, aucune erreur de page.
- `check_scene`, `check_css`, `check_mort`, `tout.mjs`.
- `check_refonte` : cette tranche ne fait partir aucun nom du code, elle pose l'écran de la tranche 1. Elle se juge avec elle, dans la même PR, sur `docs/refonte-v35-main-1.md` (le jeu retire 82 lignes pour 71 ajoutées, style.css fait 8 % du diff).
