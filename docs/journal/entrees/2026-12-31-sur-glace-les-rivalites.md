# Sur glace : des rivalités dans ta saison (31 déc. 2026)

JP, sur carte : « Des rivalités dans la saison » (un club qui t'a battu ou brassé revient plus chaud). Dans une ligue de 18 à 32 clubs, vingt matchs ne te ramenaient presque jamais le même adversaire.

- **La chaleur** (js/glace-rivaux.js) se compte de tes matchs : une défaite, une volée de trois buts, une défaite après la troisième, une bagarre, plus de mises en échec que les autres. Les battre règle une bonne part du compte. Quatorze vieilles chicanes de la LNH partent déjà tièdes, selon l'année (Montréal et Québec jusqu'en 1995).
- **Le calendrier** ramène le plus chaud à ton 7e, 12e et 17e match : il change de place avec le club prévu, chacun garde ses vingt matchs. 2,8 retours par saison, mesuré sur 40 saisons par taille de ligue.
- **L'écran de la saison et l'avant-match** disent « Un compte à régler » et ce qui s'est vraiment passé. Gagné, le sommaire dit « Compte réglé ».
- **La foule** est plus forte et hue les visiteurs à la première mise en jeu et sur leurs grosses mises en échec.
- **Le jeu** brasse plus, des deux côtés pareil (`CHALEUR`, js/physique.js) : au plus chaud, 1,46 fois les mises en échec d'un match ordinaire, et les gants tombent plus facilement. Un match hors de la saison ne change pas.

Essayé et écarté : `CHALEUR.frappe` à 0,6, qui ne donnait que 8 % de mises en échec de plus. Jugé par `check_glace_rivaux`. Une saison commencée avant a ses rivaux aussi.
