# Le 82-0 répond plus vite au doigt

Vingt touchers du 82-0 mesurés, du repêchage aux séries, à 390 px, processeur ralenti quatre fois (un téléphone lent, simulé ; pas un vrai).

| Le toucher | Avant | Après |
|---|---|---|
| Ligue, « Meneurs », l'écran figé | 9,5 s | 0,3 s |
| « Aligner au mieux » | 1,6 à 4,2 s sans un mot | le bouton le dit tout de suite, un tiers de calcul en moins |

Le reste répond en 0,6 s au plus.

- **Les meneurs** : le tableau posait les quelque 650 joueurs d'un coup. Il en pose 60, et la suite s'ajoute avant que le doigt y arrive (`rangeesPalmares`, js/bilan.js). Tout le monde y est encore ; juge dans `smoke`. Le palmarès des séries suit la même règle.
- **« Aligner au mieux »** : la recherche relisait un alignement sur trois (56 lectures sur 168, sur six clubs, toutes au même chiffre). Un alignement lu garde sa lecture (`alignementAuMieux`, js/impact.js) : les six clubs de `check_au_mieux` donnent les mêmes chiffres qu'avant.

Aucun chiffre du jeu ne change.
