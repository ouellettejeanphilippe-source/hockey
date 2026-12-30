# Rogue, bêta : de vraies situations de coach, et l'effet d'une carte suit les cotes (30 déc. 2026)

JP : *effet des cartes (ombre) selon les cotes des joueurs* ; *je veux des vraies situations où un coach réagirait*.

- Le plan a douze moments, tous des choses qui arrivent au match : Tu mènes, Tu tires de l'arrière, C'est égal, Ils te dominent, Plus un tir, Leur gros trio, En avantage, En désavantage, Mise en jeu, Une bataille, Un coup dur, Fin serrée (`MOMENTS_DU_PLAN`, `lesSituations`, js/combat.js). Partis : les trois périodes à la mise en jeu, « Tu marques », « Ils marquent ».
- 17 cartes à effet fixe lisent les deux cotes qu'elles montrent (`selon`) ; nommer un autre joueur change le chiffre à l'écran.
- Les juges : `check_plan` (la situation est vraie quand la carte part, une fois par période ; L'ombre d'un meilleur défenseur pèse plus), `check_jeux` (deux cotes montrées, un effet qui les lit).

Mesuré (malin, bêta, 64 saisons, mêmes graines) : 121,0 points et 9 Coupes avant ; 120,5 et 9 après (borne 4 à 12). « Ça explose » passe de 20 à 11 % (13 saisons contre 7, hors juge) : à relire à 256 graines. « Chapeau » était déjà au-dessus de 85 % avant (91 %, puis 95 %).

Décision et choix à juger : docs/decisions.md.
