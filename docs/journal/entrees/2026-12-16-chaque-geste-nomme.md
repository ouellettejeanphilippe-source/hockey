# 16 déc. 2026 · Chaque geste nommé sur la glace, tenu le temps de le lire (4.44.0)

JP (16 déc.) : *les animations ont toujours pas de sens*. À la question « corriger quoi ? », il a choisi sur carte **« Garder le mouvement, nommer »** : les visages patinent encore entre les jeux, mais chaque geste est nommé et tenu plus longtemps.

## Ce qui est fait (js/glace.js, js/direct.js)

- **Le mot dit qui fait quoi à qui** : « Dupuis tire » puis « Arrêt · Irbe » ou « But · Tikkanen » ; « Tikkanen frappe O'Neill » ; « Bagarre · X contre Y » ; « Mêlée · X et Y » ; « Punition · Seabrook » ; « Revirement · DiMaio » ; « Passe à O'Neill » ; « Tir · Hatcher » pour un tir ordinaire (petit, rien n'attend). Avant : « Arrêt », « But », « Mise en échec », sans nom.
- **Tenu plus longtemps** : `VOL` 240 → 420 ms (le tireur s'avance, la rondelle file), `TENUE` arrêt 600 → 1000, but 1000 → 1600, mise en échec 550 → 1000, bagarre 800 → 1300, mêlée et punition 600 → 1000, revirement 500. Le direct retient l'horloge au moins ce temps (`glace.tenue`), sous ×4.
- **Un bogue trouvé, sûrement une bonne part du « pas de sens »** : `rejouer` retirait la classe d'animation à une minuterie fixe, et celle d'un geste coupait le mot du suivant : « Arrêt » ou « But » disparaissait après un quart de seconde quand un mot l'avait précédé. La classe part maintenant à la fin de sa propre animation.
- **Tout tir se prend dans la zone adverse** : la glace se pose d'abord sur le club qui tire, en zone, le tireur la rondelle au bâton. Avant, un tir pouvait partir de la zone neutre ou de l'autre bout, parce que la pose à l'écran (une aux 900 ms) traînait derrière la lecture.

## Vérifié

- Au navigateur à 390 × 844, à ×1 et à ×2 : les huit mots vus, nommés, lisibles sur la glace debout ; aucune erreur de page.
- `tout.mjs`, `check_mort`, `check_css`, `check_scene` : voir la PR.

## Pas fait

- « Mise en échec » et « Bagarre » pas vues dans l'essai (aucune dans ce match).
- Le patinage entre deux jeux reste deviné par l'écran : c'est le choix de JP. Pas essayé au vrai doigt.
- Toujours tranchés et pas codés : « tu choisis qui saute », le momentum.
