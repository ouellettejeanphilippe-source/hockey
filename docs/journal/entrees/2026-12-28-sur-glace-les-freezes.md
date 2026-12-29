# Sur glace : les freezes (28 déc. 2026)

JP, au téléphone, le soir du visuel de la nuit (PR 804) : *sur glace à des freeze prèsentement* ; *une fois de temps en temps*. Mesuré en vrai match, processeur ralenti quatre fois : deux causes.

- **La foule qui bouge** (arrivée avec la PR 804) : chaque spectateur dessiné pour la première fois recopiait la planche au canevas, des dizaines de fois dans la même image (258 et 311 ms). Les cases neuves vont maintenant au canevas d'un seul coup, et celles d'un but se peignent d'avance, six par image, en mémoire (`dessinerDavance`, js/sur-glace.js).
- **Les sifflets et les buts** (plus ancien) : la glace vue de haut était repeinte à chaque plan de caméra, et chaque plan ouvrait son propre fil (319 à 665 ms). La glace se peint une fois par match (`glaceDeHaut`), et un seul fil peint les plans à la suite (js/glace-arene-fil.js).

La pire image d'un match en Lisse, dans les mêmes conditions : 743 ms avant, de 122 à 218 ms après.

- `essai_glace_but` juge la planche de la foule : trois copies au plus dans une même image.
- Cherché sans rien trouver : un vrai blocage du jeu. Sept minutes de match simulées en trois passes, aucune erreur, aucun moment où le match reste pris.
- Ce qui reste : en « Nouveau », la teinture des poses jamais vues prend environ 3 ms par image à processeur ralenti ; de petits accrocs, pas des arrêts. Jamais mesuré sur le téléphone de JP.
