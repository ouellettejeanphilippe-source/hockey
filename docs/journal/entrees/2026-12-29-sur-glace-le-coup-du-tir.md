# Sur glace : le but, l'arrêt et le poteau se sentent (29 déc. 2026)

JP : *c'est le gameplay et les menus*. Les gestes filmés image par image, avant et après, au format téléphone.

- **Le bogue** : à chaque but, le flash blanc finissait par une image toute blanche. Une fois sa durée passée, son opacité tombait sous zéro ; le canevas refuse cette valeur et garde la dernière, 1. Le flash est parti.
- **Le but** : une lueur rouge autour du filet, la rondelle finit au fond, la maille gonfle, et le buteur lève les bras un quart de seconde après, plus à la même image.
- **L'arrêt et le poteau** : un éclat court, l'écran poussé dans la direction du tir, une vibration ; plus le tir est dur, plus ça se sent (`COUP`, js/sur-glace.js). Avant, un arrêt ne faisait rien bouger ni vibrer.
- **Trouvé, pas touché** (js/physique.js, à l'autre fil) : un tir dur passe à travers le poteau. En plein centre, 31 % seulement le touchent à 26 m/s, parce que la rondelle avance de 0,22 m par pas et qu'on ne regarde que le point d'arrivée.
- **Tranché par JP** (29 déc., sur carte) : « Oui, publie ».
