# Rogue : le direct montre qui tire (4.387.0)

Suite de la demande de JP du 24 déc. (*que ça feel plus qualité à tous les niveaux*). Au téléphone, le direct du Rogue s'ouvrait avec environ le tiers de l'écran noir, et la glace ne montrait que des points. Deux maquettes montées sur un vrai match ; JP, 25 déc., sur carte : « A · glace couchée, à surveiller » (l'autre : la glace debout à trois onglets, le récit à un toucher).

**Fait.**
- La glace montre le visage de qui tire, là où il tire, et garde celui de chaque buteur (`creerGlace({ tireurs })`, js/glace.js). La ligne dessous dit le nom, l'endroit et l'accord du trio.
- « À surveiller ce soir » (`duelsDuSoirHtml`, js/run-scenes.js) : les deux gardiens, puis le meilleur pointeur à l'avant et à la ligne bleue de chaque club, avec la saison de leur carte. Le récit se pose par-dessus et le pousse vers le bas.
- Au téléphone, la vitesse, la pause et la fin sur une rangée : 56 px de plus pour le récit.
- Un bogue trouvé en route : à la fin d'un gros match, et au retour des statistiques, le fil s'ouvrait sur la mise au jeu (le bas), alors que le plus récent est en haut. Il s'ouvre maintenant sur le dénouement, dans tous les directs.

**Pas touché** : les points du 82-0 et de l'exhibition, le match à cartes.

**Vérifié** : `essai_run`, avec quatre vérifications de plus (les trois duels au-dessus des commandes, la rangée unique, le visage d'un tireur, le fil sur le dénouement) ; vu à 360, 390 et 1280 px de large.
