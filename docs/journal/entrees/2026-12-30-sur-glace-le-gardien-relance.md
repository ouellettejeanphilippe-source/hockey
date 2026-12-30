# Sur glace : le gardien relance quand personne n'est sur lui (30 déc. 2026)

L'audit : avec un joueur simulé, 32 arrêts de jeu par match (17 entre deux ordinateurs), dont 14 par le gardien, la moitié sans adversaire à moins de 3 m. JP, sur carte : « Oui, il relance vers un coéquipier » (le 26 déc., JP avait demandé *plus de chance d'arrêt de jeu* : pressé, il gèle toujours).

- `GARDIEN.relance`, `ouvertAuGardien`, `donnerAuLibre` (js/physique.js) : il attrape, tient la rondelle 0,3 s, puis la donne à un coéquipier ouvert ; pressé, ou personne d'ouvert, il gèle.
- Mesuré, 24 matchs : 26 arrêts par match, dont 7 à 8 par le gardien ; ses relances, environ 85 % prises par son club.
- Écarté, mesuré : geler si un adversaire arrive pendant qu'il la tient (32 arrêts, rien de gagné : l'attaquant fonce toujours) ; ne passer que dans un couloir large (la moitié partait le long de la bande).
- En passant : au téléphone étroit (320 px), « Échec avant agressif » poussait la flèche des règles hors de l'écran selon les clubs tirés ; le mot se plie (`.sg-strat-v`), et `essai_ecrans` pose les mots les plus longs à chaque passage.
