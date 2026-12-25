# Le clavier et le lecteur d'écran

28 écrans du Rogue et du 82-0 passés à 390 px par un audit maison : les noms des boutons, les champs, les images, les titres, le contraste, la touche Tab et son anneau.

**Le bogue.** Tab sortait de toutes les fenêtres du 82-0 (le direct, une fiche, les options) et continuait dans la page derrière. `modaleOuverte` (js/game.js) lisait `offsetParent`, toujours nul sur une boîte en `position: fixed` : elle ne trouvait jamais de fenêtre. Elle lit `checkVisibility`, et prend celle du dessus. Le bureau ancré à côté du rail reste une page, il ne retient rien.

**Corrigé aussi.**
- Les colonnes à trier de la page Équipes se prennent au clavier, et leur en-tête fait 44 px au doigt (28 × 21 avant).
- Les vitesses du direct, les flèches du calendrier et les écussons dessinés ont un nom.
- Un onglet à moitié sorti de sa rangée se montre au complet quand Tab l'atteint.
- La main ne passe plus sur les en-têtes de la feuille du match : rien ne s'y trie.
- Les réservistes et l'année d'une carte d'équipe se lisent mieux (contraste de 4,3 et 4,4 pour 4,5 visés).
- « Fini pour la run » se lit « fini pour la saison » au match à cartes, même dans un match seul, où il n'y a pas de run.

**Le juge** : dans `smoke`, au direct d'un match des séries, Tab huit fois puis Maj+Tab quatre fois ; le focus reste dans la fenêtre.

**Laissé** : les noms de joueurs et de clubs à toucher font 13 à 22 px de haut dans les tableaux serrés ; les agrandir allonge les tableaux.

## L'équilibre de la bêta à cartes, mesuré

Rien de changé dans le code. Le robot malin, 256 saisons (graines 4000 à 4255), pas une main humaine. « Ça explose » : au moins 30 des 40 points du dernier quart.

| Dernier quart et séries | Explose (15 à 35 %) | De ceux-là, la Coupe (moins de la moitié) | Coupes sur 64 (4 à 12) |
|---|---|---|---|
| 12 et 10 (aujourd'hui) | 13,3 % | 20 sur 34 | 10,8 |
| 11 et 10 | 20,7 % | 26 sur 53 | 12,0 |
| 11 et 11 | 20,7 % | 11 sur 53 | 3,8 |
| 11, puis 10 les deux premières rondes et 11 ensuite | 20,7 % | 18 sur 53 | 7,0 |

La dernière ligne est la seule au milieu des trois bornes. La saison sans cartes lit le même réglage ; elle n'a pas été mesurée avec.
