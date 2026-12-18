# 18 déc. 2026 · La banque de cartes : le devis

**La banque de cartes du Rogue · bêta passerait de 193 à 69 cartes, chacune à sa vraie situation de hockey, avec un seul jeu que son texte dit, et la force qui ne passe plus d'une run à l'autre ; rien n'est codé, JP relit d'abord.** JP : *revoir la database de cartes pour le rogue et faire que la loop soit plus le fun et logique* ; puis, sur carte, sept décisions (docs/decisions.md).

- docs/refonte-v36-banque-de-cartes.md : l'inventaire chiffré (159 cartes sur 193 jouables à la mi-période, 78 cartes à deux jeux dont 41 le disent encore, 16 adjoints sans code, cinq cartes mortes par construction, deux cartes aux effets inversés), la table des 69 cartes gardées par moment vrai (66 gardées, 3 neuves : le rival, la barbe, l'oxygène), les 127 clés qui partent et pourquoi, la règle des moments, qui la porte chez toi, l'étage par quart, le retour à zéro et sa migration, la preuve, six tranches, quatre questions.
- Mesuré hors du dépôt (40 matchs de deux runs bêta, le robot au hasard) : 8,95 arrêts par match, 24 % sans carte jouable, 81 % en désavantage, le moment « échappée » jamais.
- Pas de code, donc pas de `check_refonte` ; `tout.mjs` et `check_mort` verts. PR en brouillon. Pas passé aux relecteurs en adversaires de `/revue-design` (pas d'outil d'agent dans la session).
