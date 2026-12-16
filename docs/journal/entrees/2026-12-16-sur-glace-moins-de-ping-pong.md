### 16 déc. 2026 · Sur glace : moins de sifflets, moins de ping-pong, et on voit son joueur

JP : *rendre le mode sur glace plus le fun* ; puis, précisé : *je parlais du mode sur glace, style NHL* ; *moins de sifflets, moins de ping pong, plus lent et logique, un rythme plus proche d'un NHL 94 justement, avec intention, snappy, joueurs différenciés. Aussi ajouter visibilité du joueur contrôlé, rondelles*.

**Mesuré avant** (16 matchs de l'IA contre l'IA, 3 × 3 min) : 3,4 mises en jeu à la minute de jeu, presque toutes d'un gel du gardien (un arrêt sur deux) ; 33 passes à la minute ; la moitié des portées finissaient par une passe, à la médiane 0,03 s après la prise ; 61 % des portées duraient moins d'un quart de seconde ; 8 % des prises repartaient de la lame en moins d'un dixième de seconde ; la rondelle changeait de club 33 fois à la minute.

**Ce qui change**

- **La rondelle se porte avant de se passer** (`PATIENCE`, js/glace-ia.js) : hors de sa zone, le porteur de l'IA la garde une demi-seconde après la prise (0,2 s si un adversaire est à 2 m). Dans sa zone, la passe sort tout de suite : la sortie de zone garde sa borne. `check_physique` le prouve (deux vérifications neuves).
- **La lame amortit ce qu'elle reçoit** (`BATON.prise`, js/physique.js) : à la prise, il reste à la rondelle 30 % de sa vitesse contre le patineur. La prise d'un bâton soulevé est datée comme les autres (`priseT`).
- **Le gardien gèle moins** (`GARDIEN.couvre` 0,5 → 0,3) : plus de retours, moins de mises en jeu.
- **Moins de lancers au fond** (`FOND.part` 0,35 → 0,15).
- **On voit son joueur et la rondelle** (js/sur-glace.js) : un bogue trouvé, `portes()` laissait le dessin en pixels d'écran, si bien que le rond de ton joueur, l'anneau du receveur, la trace, la neige et l'arc de charge se dessinaient dans le coin de l'écran, invisibles. Réparé ; le rond est plus grand et cerclé de blanc, une flèche orange le coiffe par-dessus les corps, un halo jaune suit la rondelle.

**Mesuré après**, mêmes graines : 2,4 mises en jeu à la minute ; 23 passes à la minute ; la passe médiane part 0,33 s après la prise (0,5 s hors de sa zone) ; 47 % des portées sous le quart de seconde ; 28 changements de club à la minute ; 4,6 buts par match (4,1 à 4,5 avant), 46 tirs au but.

**Ce qui reste**, à poser à JP avec des chiffres : la rondelle change encore de club 28 fois à la minute (les mises en échec, 5 à la minute, la rendent 9 fois sur 10 ; les passes coupées, 28 %) ; *plus lent* (la pointe à 38 km/h, la passe à 58) ; *joueurs différenciés* (l'écart de vitesse est de ±6 % depuis le 1er nov., à sa demande). Une borne ajustée : le gardien revenu « devant son filet » se juge à 0,1 m de sa ligne (il colle au poteau quand la rondelle est dans son coin).

Vérifié : `check_physique` (235 vertes), `tout.mjs` (40 scripts), `check_mort` ; au navigateur à 1280 × 720, le rond, la flèche et le halo vus. Pas vérifié : la manette en main, le téléphone.
