# Une cote à son rythme (28 déc. 2026)

JP, avec une capture de l'alignement du Rogue : *Pourquoi ya des joueurs sans ov?* Un joueur sous 40 matchs n'avait pas de niveau, donc pas de cote : 9 092 fiches sur 40 867 (22 %), 49 joueurs sur 230 dans dix clubs de départ de la bêta. L'alignement les comptait à 0 : 13 avertissements « X fait mieux » sur 17 tombaient sur l'un d'eux.

Sur carte, JP a choisi *Une cote à son rythme* : ses points par match comptent tels quels ; pour un gardien, sa mesure se ramène en proportion de ses matchs (`cote`, js/niveaux.js). Il n'a toujours pas de niveau. Le match à cartes lit cette cote aussi ; Sur glace garde son 8 d'office (js/cotes-sur-100.js).

- `check_cotes` : l'exigence « un joueur sans niveau n'a pas de cote » est remplacée par « il a la sienne, de 1 à 20 », par ce choix de JP.

JP, le même jour : *je trouve le card game dans les matchs confondant* et *ya trop d'information différentes en même temps dans plusieurs écrans*. Trois écrans avant et après (l'arrêt du match à cartes, l'alignement, Ce soir) lui sont proposés sur carte ; rien n'est codé.
