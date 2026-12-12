# 12 déc. 2026 · La règle de saison (V35, mécanique 3 sur 14)

JP : *Fais les toutes.* Troisième des quatorze mécaniques neuves de la banque de cartes (section 27 de `docs/refonte-v35-cartes-concepts.md`).

- **Ce qui entre** : au départ d'une run bêta (cartes), trois règles de saison tirées par la graine (`reglesDuDepart`), plus « Les règles d'aujourd'hui ». Quatre règles : aujourd'hui (2-2-1), la victoire à trois points (3 en temps réglementaire, 2 en prolongation, 1 pour la défaite en prolongation), pas de point de défaite (2-2-0), le classement au pourcentage.
- **Elle vaut pour les 32 clubs** : `pointsDuMatch` et `pointsDe(f, R)` comptent selon la règle, `cleDuTri` trie le classement, `CLUB.VP` garde les victoires en prolongation. Le proprio compte dans la même règle : l'objectif de points est multiplié par le facteur de la règle (1,4 à trois points, 0,9 sans point de défaite).
- **Où elle se voit** : le départ (les crans, le texte de la règle), la vue du quart (un panneau), la colonne PTS du classement et l'en-tête.
- **La question à JP** (carte de décision) : une parmi trois au départ (fait, recommandé), tirée au hasard, ou une carte de la collection. On ajustera si JP choisit autrement.

Mesuré (robot malin, graines 1 à 3) : aujourd'hui 120,3 pts, trois points 168,0 (≈ 1,4×), sans point de défaite 116,7, pourcentage 124,0 ; classements dans le bon ordre. `tout.mjs` 39 verts, `check_mort` vert, `check_scene` 43 verts, capture du départ à 390 px sans erreur.
