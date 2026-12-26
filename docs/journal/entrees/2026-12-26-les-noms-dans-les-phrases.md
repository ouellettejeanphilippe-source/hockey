# Les noms dans les phrases (26 déc. 2026)

Lot 18 de la qualité, hors Sur glace et le son.

## Mesuré, rien à corriger

- **Jouer longtemps** : six allers-retours au Rogue et huit matchs au direct de Simulé, la page garde le même nombre d'éléments (2 288 et 2 572) et la mémoire bouge de moins de 0,5 Mo. Piège : Playwright retient chaque bouton qu'il clique, ce qui ressemble à une fuite ; cliquer dans la page (`element.click()`) avant de conclure.
- **Au repos** : au menu, au Rogue, au 82-0, à Simulé et à Sur table, un écran qu'on ne touche pas ne fait rien travailler (aucune image demandée, aucun style recalculé).

## Corrigé

- **L'élision** : « But de Ovechkin », « La fiche de Ilya Kovalchuk », « la passe de Orr », une cinquantaine de phrases au Rogue, au 82-0, à Simulé, à Sur table et au match à cartes. `deNom` (js/util.js) porte la règle, la même pour les revues de match et le commentateur : « d'Yzerman », mais « de Yashin ».
- **L'article du club** : « à la hauteur de Oilers » devient « des Oilers ». `avecArticle` quitte js/commentaire.js pour js/util.js.
- **Le nombre** : « 1 victoires », « 0 arrêts », « 1 lancers », « 1 jetons » s'accordent.

`check_accords` refuse un nom de joueur collé derrière « de » hors de `deNom`.

## Laissé

Sur glace a ses propres phrases (js/sur-glace.js, js/glace-encadres.js), au fil de ce mode.
