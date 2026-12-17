# 17 déc. 2026 · Le verdict sur la glace, la carte qui revient, le match réglé (4.66.0)

JP, le 17 déc. au matin, sur la carte des quatre idées mises de côté le 16 : « Les quatre, dans l'ordre ».

## Ce qui est fait

- **Le dernier changement** (la première des quatre) n'est pas dans ce lot : un autre fil l'a codé dans la PR 519 (`montrerLeurChoix`, `REGLE.LIT_CLASSE`). Rien refait ici.
- **Le verdict sur la glace** : à la seconde où ta carte se règle, sa face revient au centre de la glace avec un mot (But, Arrêt, Bloquée, Pas partie, Gagnée, Ratée, Contré), une seconde, puis s'en va. `verdictHtml` (js/arret.js), `.gl-verdict` (js/direct.js, style.css).
- **La carte qui a servi revient sur le paquet** : un but ou un travail fait (tir bloqué, mineure provoquée, bagarre gagnée, but volé) la sort de la défausse et la repose sur le dessus. `C.donner`, `S.revenues` (js/combat.js). Pour les deux clubs.
- **Le match réglé ne t'arrête plus** : en troisième, à trois buts d'écart ou plus, plus aucun arrêt ; dit une fois dans le fil ; les arrêts reprennent si l'écart retombe à deux. `regle`, `REGLE.REGLE_ECART` (js/combat.js).
- Trois vérifications de plus dans `scripts/check_arret.mjs` (onze en tout), trois règles dans `.claude/rules/rogue.md`, deux lignes dans les règles du match à cartes.

## Mesuré (180 matchs, robot qui lit, runs bêta graines 7, 11 et 13)

| | avant | après |
|---|---|---|
| arrêts par match | 9,7 | 9,2 |
| arrêts en 3e à trois buts d'écart | 0,64 | 0 |
| cartes jouées par match | 7,2 | 6,7 |
| buts nés d'une carte | 19 % | 18 % |
| cartes revenues par match | 0 | 0,54 (toi), 0,56 (eux) |
| matchs à trois buts d'écart | 68 | 57 |
| victoires | 127 | 124 |
| buts pour, contre | 3,79 · 2,19 | 3,45 · 2,30 |

Le club fort marque un tiers de but de moins : dans un match réglé, il ne joue plus de carte. Les victoires ne bougent pas.

## Mes choix, à faire juger par JP

- Le verdict ne montre que tes cartes, pas celles d'en face.
- La carte revient aussi pour le club d'en face.
- Le match réglé coupe aussi le rendez-vous d'ouverture de la troisième, donc le brassage de cet entracte.

## Où reprendre

- Ce lot est parti dans la PR 521 avec « qui saute » et l'élan, en 4.66.0 : la PR était en conflit avec main (la 517 avait fusionné), main a été refusionnée et les trois idées jointes.
- Pas lancés ici : `check_pouvoirs`, `check_moments_si`, `essai_run`.
- La run bêta ne donne toujours aucune Coupe sur 64 saisons au robot bâtisseur (borne 4 à 12 rouge, déjà sur main) : à poser à JP.
