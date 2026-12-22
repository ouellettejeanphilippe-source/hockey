# 22 déc. 2026 - Le chapeau à quatre buts, le jeu blanc à trente arrêts

**Au Rogue, le chapeau demande 4 buts du même joueur, et le jeu blanc 30 arrêts ou plus, toujours dans un gros match** (JP, 22 déc. 2026, sur carte, devant le tableau des galons). À cartes, ils se gravaient dans 96 % et 88 % des runs ; maintenant 70 % et 40 %, et la borne des galons (≤ 85 %) passe verte en bêta. Les galons déjà gravés restent sur les cartes.

- js/run.js `GALONS` (`CHAPEAU: 4`, `JEU_BLANC: 30`, `galonsDuSoir`) ; le texte à l'écran dit la condition : la page des règles, l'Album vide, la carte sans gravure, le récit du jeu blanc (« un jeu blanc de 34 arrêts »). `check_run` juge le seuil des deux. Version 4.296.0.

| 256 graines du malin | gravures par run (4 à 14) | chapeau | jeu blanc | les autres (inchangés) |
|---|---|---|---|---|
| bêta, avant | 9,9 | 96 % ✗ | 88 % ✗ | grandMatch 82 %, centPoints 79 %, cinquanteButs 78 %, mur 45 %, bourreau 43 % |
| **bêta, après** | **7,8** | **70 %** | **40 %** | les mêmes : borne verte |
| La saison, avant | 5,8 | 61 % | 71 % | centPoints 52 %, cinquanteButs 50 %, mur 43 %, grandMatch 39 %, bourreau 33 % |
| **La saison, après** | **4,4** | **13 %** | **45 %** | les mêmes : borne verte, à 0,4 gravure du plancher |
