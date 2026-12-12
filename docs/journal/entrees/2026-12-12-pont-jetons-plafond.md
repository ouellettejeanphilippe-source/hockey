# 12 déc. 2026 · Le pont des jetons vers le plafond (V35, mécanique 11 sur 14)

JP, sur la carte de décision : *Alléger un salaire, jamais le plafond.* Des jetons font compter un joueur moins au plafond ; le plafond reste le même et n'est jamais dépassé. L'ère sans plafond est écartée.

- **Quatre cartes de run de plus** (la case du départ, `CARTES_DE_RUN`) :
  - Le boni de signature 💸 : à chaque signature, `RUN.BONI.JETONS` (12) jetons et l'arrivant ne compte que les trois quarts de son salaire (`R.allege`).
  - L'adoucissant 🍬 : à chaque signature, `RUN.ADOUCIR` (15) jetons et celui qui sort ne laisse rien au plafond.
  - Le gars des bonis 🤑 : ton joueur le mieux payé ne compte que la moitié ; chacun de ses buts chez toi coûte 3 jetons (la caisse jamais sous zéro).
  - L'avance sur salaire 🏧 : 40 jetons au départ ; 3 M$ de ton espace retenus toute la saison (`R.avance`).
- **À l'échange**, la carte ajoute son geste (`gesteDeSignature`) : un cran à toucher, son prix, ce qu'il change ; `masseApres`, `resteDe` et `signer` le comptent, et une porte tend aussi un joueur qui ne tient qu'avec le geste (`tient`).
- **Écartées** : L'ère sans plafond (elle défait « le plafond mord ») ; L'enveloppe brune (un salaire caché avec un risque que la ligue enquête : à faire avec la mesure, plus tard).
- **Les prix (12, 15, 3, 40 jetons ; 3/4, la moitié, 3 M$) sont des premiers chiffres**, pas encore mesurés en paires.

Mesuré : `check_run` 39 vérifications vertes (la neuve, sur des copies de portes ouvertes : chaque geste allège ce qu'il promet, ses jetons sont payés, le plafond ne bouge pas) ; vert aussi avec `POSEE=boni`, `adoucissant`, `bonis`, `avance`. `tout.mjs` 39 verts, `check_mort` vert.
