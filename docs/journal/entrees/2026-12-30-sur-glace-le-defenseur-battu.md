# Sur glace : le défenseur battu t'accroche (30 déc. 2026)

JP : *Continuer d'auditer, améliorer*. L'audit : sur 36 matchs simulés, l'adversaire prenait environ 0,2 punition par match et toi 1,3 ; l'ordinateur évite exprès tout ce qui se siffle, tu jouais presque jamais en avantage numérique. JP, sur carte : « Oui, environ une par match ».

- `BATTU`, `accrocherLeBattu` (js/physique.js) : l'adversaire que tu viens de passer de vitesse t'accroche au dé, plus souvent s'il est faible en Défense. Tu gardes la rondelle (le jeu continue à retardement). Aucun dé quand l'ordinateur porte : les matchs entre deux ordinateurs ne bougent pas.
- Mesuré, joueur simulé : `chance` 0,15 donnait 1,9 punition par match à l'adversaire, 0,07 en donnait 1,3 (48 matchs) ; gardé à 0,06.
- Le nom du porteur a cinq places de plus (à ses pieds, en coin ; `nomsSurLaGlace`, js/sur-glace.js) : au CI, téléphone couché, 3 noms sur 36 n'en trouvaient aucune (`essai_glace_nom`).
- Écarté, mesuré : harponner plus souvent par-derrière (0,3 par match, même à tous les coups).
