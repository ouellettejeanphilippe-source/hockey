# Sur glace : les traits du Rogue se jouent (28 déc. 2026)

JP : *plus gros impacts des styles de joueurs et traits (plusieurs traits possibles)*, puis *les stats et traits du Rogue, ça devrait être fitted avec le Sur glace*. Sur cartes : les traits vont « à tous ceux qui se démarquent, 3 max » ; l'équilibre, « garder l'écart actuel ».

Avant, un seul trait du Rogue jouait sur la glace, Vitesse. Maintenant, un joueur y porte les badges et les réputations de sa carte, avec les mêmes noms, icônes et paliers (`traitsDeGlace`, js/cotes-sur-100.js). Le Platine rend plein, l'Or les trois quarts, l'Argent la moitié, le Bronze le quart. js/glace-traits.js dit ce que chacun change au patineur, et `STYLE_IA` (js/glace-ia.js) ce qu'il choisit de faire : le power forward va au filet, le passeur donne plus tôt, le checker s'élance plus souvent. La fiche les nomme avec leur effet, et leurs icônes sont sur sa tuile aux trios et à côté de son nom sur la glace. 63 % des joueurs habillés en ont un à trois.

Mesuré avec deux clubs pareils, un trait Platine chez tous les avants ou les défenseurs d'un seul, neuf matchs : 126 passes contre 84 pour les passeurs, 26 mises en échec tentées contre 20 pour les checkers. Le meilleur club d'une saison bat le pire 80 % du temps, contre 84 % avant, dans le bruit de la mesure (44 matchs de chaque côté, quatre saisons).

*Comportements plus réaliste* : chaque joueur de l'ordinateur freinait 40 fois par minute, presque toujours moins d'un dixième de seconde. Il laisse maintenant glisser avant de freiner (`GLISSE_IA`) : 24 petits coups de frein par minute au lieu de 40. Adoucir aussi son bâton a été essayé et retiré : l'enclave et les trois couloirs de la zone neutre se vidaient.

- `check_fiche` : chaque trait bouge ce qu'il annonce, aucun n'est inventé, environ deux joueurs sur trois en ont. `check_naturel` : l'ordinateur ne tremble pas.
- Reste : l'essai de JP, et la mesure de chaque trait sur plus de matchs.
