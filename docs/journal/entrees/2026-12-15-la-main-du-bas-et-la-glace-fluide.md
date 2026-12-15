### 15 déc. 2026 · Toutes les cartes dans la main du bas, et la glace au rythme de l'œil (4.33.0)

JP, le 14 au soir : *les cartes style début de période, coach, etc, aussi dans la main en bas* ; *cartes seulement dans le bas, lorsque glisse vers le haut jouer* ; *on voit la carte en plein écran avec les mots au toucher long, sélection avec contour toucher court* ; *ou quelque chose de même si t'as mieux comme ux* ; *l'idée est que l'information soit plus facile à lire et comprendre et que le ui et ux soient naturels*. Puis, sur la glace : *j'aime les déplacements des joueurs, mais l'animation manque de fluidité, surtout quand avancée rapide, faire disparaître joueurs et juste avec puck qui se promène avec face lors des tirs*.

**La main** (js/arret.js)

- Parti : la rangée d'office du haut (`cj-rack`), le bouton « Mettre au jeu » du détail, le geste `voir`, la classe `cj-prise`.
- Toutes les cartes de l'arrêt sont dans l'éventail du bas : d'office d'abord (le coach, le choix de base, un adjoint), puis ce que tu as pigé.
- Toucher court : la carte entre au jeu ou en sort (le contour), ses mots s'affichent au-dessus. Toucher long (450 ms) : la carte en grand avec ses mots, un toucher la referme. Glisser vers le haut (48 px) : elle entre au jeu et l'arrêt se joue.
- Ce que j'ai ajouté à ses gestes : chaque geste du doigt garde un bouton (« Voir la carte en grand », « Au jeu »), pour le clavier, la manette et la souris ; une carte refusée dit pourquoi (« Budget dépensé : elle coûte 2 points. Retire une carte d'abord. »).

**La glace** (js/glace.js, js/direct.js)

- La cause du saccadé : le direct roule à des minutes de jeu par seconde (×2 = deux minutes par seconde). Une lecture du jeu, qui change aux neuf secondes de jeu, durait 75 ms ; les visages recevaient une place neuve avant d'avoir bougé.
- `jouer(L, t, vitesse)` ne pose plus la glace qu'une fois par 900 ms, et les visages glissent en ligne droite 880 ms : le mouvement est continu à toute vitesse.
- À ×4 et ×8 : plus de visages, seulement la rondelle ; à chaque tir, le visage du tireur là où il tire, 800 ms, et la phrase dit « O'Neill tire ».

**Vérifié** au navigateur à 390 × 844 : toucher court (une carte prise, le budget passe de 2 à 1), toucher long (la carte en grand), glissé (l'arrêt se joue), aucune erreur de page ; à ×8, 76 tirs montrés avec leur tireur.

**À faire juger par JP sur le vrai écran** : le glissé joue tout l'arrêt (pas seulement la carte glissée) ; à ×2, les dix visages restent.

**Au départ, seulement la main** (JP, 15 déc., après les captures : *au départ, juste la main est là, et ouvrir la carte permet de la voir avec détails*) : la feuille d'arrêt ne garde que son titre, la situation, où est la mise en jeu, le budget, « Au jeu » et la main ; la glace reste visible au-dessus. Le détail d'une carte ne s'affiche plus au toucher court : il vit dans la carte ouverte en grand (le toucher long ; le clic droit ; la flèche du haut), qui porte « Mettre au jeu » et « Refermer ». Une carte éteinte touchée s'ouvre en grand et dit pourquoi. Qui est sur la glace, leur paquet et les liens des unités sont derrière « L'arrêt en détail ».

