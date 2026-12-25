# La bêta à cartes : ses clubs de fin de saison

JP, sur carte : « 11 au dernier quart, séries qui montent ».

La bêta a maintenant ses propres étapes d'édition (`RUN.ETAPES_CARTES`, js/run.js) : 1, 3, 6, 11 aux quarts, 10 en séries, 11 dès la troisième ronde. La saison sans cartes garde 1, 3, 6, 12 et 10. Une run déjà commencée finit avec les étapes qu'elle avait.

Mesuré au robot malin, 256 saisons (graines 4000 à 4255), pas une main humaine :

| | Avant | Après | Borne |
|---|---|---|---|
| Runs qui explosent (30 des 40 points du dernier quart) | 13,3 % | 20,7 % | 15 à 35 % |
| De celles-là, la Coupe | 20 sur 34 | 18 sur 53 | moins de la moitié |
| Coupes sur 64 | 10,8 | 7,0 | 4 à 12 |

Les autres réglages essayés : `2026-12-25-le-clavier-et-le-lecteur-d-ecran.md`. « Ce quart » dit les deux crans des séries. Les juges : `check_dire_plus` (le cran monte à la troisième ronde à la bêta seulement), `check_clarte` (l'aide).
