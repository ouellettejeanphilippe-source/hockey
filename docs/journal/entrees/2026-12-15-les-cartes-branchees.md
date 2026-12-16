### 15 déc. 2026 · Les cartes branchées sur tes joueurs, tranche 1 (4.38.0)

JP, 14 déc. : *le but est pas de build une équipe de Mario Lemieux, mais une équipe variée et complète* ; *plus de cartes pour booster les joueurs moins talentueux*. Le devis (`docs/refonte-v35-equipe.md` : 51 cartes neuves, environ 75 retouchées, 18 situations vraies à cocher, les passifs de répartition en devis à part) a reçu son « Go » le 15 déc. Tranché sur carte : la porte **souple** (*le badge la rend forte*) ; en mots : une opportunité va *de un shift à plusieurs matchs*, avec son intensité et son *retour*.

**Ce qui est livré** (js/combat.js, js/arret.js) : la tranche 1, les cartes qui existent, aucune carte neuve.

- `metier` sur 38 cartes de jeu : n'importe qui la joue ; un porteur du badge dans l'unité qui saute la rend forte (`REGLE.METIER`, 0,08 par palier), et la fiche le nomme.
- Les arrêts vides : échappée 2 → 12 cartes, désavantage 8 → 19, avantage 11 → 24.
- Les jambes : 21 cartes de plus en prennent ou en rendent (`cout` de la carte, lu par `optionsDeJeu`) ; le coût se dit en jambes, plus en crans.
- `check_metiers`, dans `tout.mjs`.

**Mesuré** : 64 saisons du bâtisseur en bêta, 111,2 → 109,6 points (σ 21 à 23), 86 % en séries des deux côtés. Dans le bruit.

**La suite** : tranche 2 (les ouvriers et les métiers oubliés, 21 cartes), tranche 3 (l'échappée, le désavantage, l'avantage, 19 cartes, avec « leur échappée »), tranche 4 (les opportunités et la loi de la moyenne, après vérification du moteur), puis les situations que JP aura cochées. Ouvert : la rechute de « La séquence de sa vie » ; le club varié contre le club de vedettes, pas encore mesuré.
