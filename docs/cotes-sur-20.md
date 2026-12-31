# Les cotes sur 20

> Depuis le 31 déc. 2026, l'écran les montre de 51 à 99 dans tous les modes (`surCent`), avec un seul OV (`ovDe`) : `docs/decisions.md`. Le calcul sur 20 décrit ici reste celui du moteur.

27 octobre 2026. JP : *enlever la règle « aucune cote à l'écran »* ; *on pourrait faire des cotes comme le jeu de table, mais sur 20, ce qui brise pas le jeu de table si on met un dé de vingt au lieu de six, et ferait des cotes plus fines pour le roguelike* ; *on veut éviter quelque chose de trop basé sur les cotes quand même, mais on a plusieurs fois vu que cette règle nous a empêchés de faire quelque chose de mieux* ; *rendre clair la performance attendue du joueur, de façon visible et simple, comme l'écran de lineup* (GM Connected).

## Ce qui change dans les règles

La règle « aucune cote dans le DOM, jamais » et son smoke `sansCote` sont partis. Ce qui reste, et qui est une raison de design, pas une règle d'écran : **une cote affichée est une cote que le moteur joue**. Le 16 octobre, on avait refusé une OV parce qu'elle dit *telle carte est meilleure dans l'absolu*, et que le moteur ne joue pas une OV (docs/refonte-v9.md). Les systèmes de ligne sont partis depuis (V18) ; reste à ne pas afficher un chiffre inventé.

## Le garde-fou : pas un jeu aux cotes

JP veut des cotes sans que tout se joue à qui a le plus gros chiffre. Donc :
- **Le chiffre est un appui, pas le centre.** Le niveau (Soutien à Phénomène), les icônes, les vraies stats et le salaire restent ce qu'on lit en premier ; la cote est un petit chiffre à côté.
- **Aucun tri ni choix par défaut à la cote** : l'effectif se trie comme avant, un pack ne se juge pas à la cote.
- **Un joueur se choisit pour ce qu'il fait** (ses rôles, l'accord de son trio, sa case) : la cote dit combien, pas quoi.
- **Pas de cote cachée du moteur qui sort telle quelle** : une cote affichée vient d'une fonction de `js/ratings.js` (jamais `o d r c v sp` copiés dans un gabarit).

## L'échelle : 1 à 20

- **OV** (la cote générale) : le rang du joueur dans sa saison et à son poste, déroulé sur 20. Les cinq niveaux restent les paliers : le bas de Soutien est à 1, le haut de Soutien à 8, Régulier 9 à 12, Pilier 13 à 16, Étoile 17 à 19, Phénomène 20. Entre deux paliers, une courbe continue (les mêmes seuils que `NIVEAUX`, js/niveaux.js : la moitié du haut, 20 %, 4 %, 1 %). Gretzky 1981-82 est 20 ; un Régulier typique, 10. Relative à sa saison par construction, comme tout le reste : un 17 de 1982 vaut un 17 de 2004.
- **Quatre axes** pour un patineur : Tir, Jeu, Défense, Robustesse (les quatre familles, `famillesDe`, js/sim.js). Chacun, un écart à la ligue de sa saison déroulé sur 20 (la moyenne à 10, un écart type à 3 points). Un gardien : l'OV et l'arrêt.
- **Le jeu de table** : ses axes (PA, MA, TI, FO, SO, AR, de 1 à 6 ; un nombre vaut `nombre − 3` au jet) restent tels quels, lus de la même cote : `1 + ⌊5 × (cote − 1) / 19⌋`. Un dé de vingt à la place du six est possible plus tard (`nombre − 10`), sans rien casser : la cote sur 20 est la source, le 1 à 6 en est une lecture.

## Où elle s'affiche (une maison chacune)

1. **La fiche d'un joueur**, au verso : l'OV et les quatre axes, avec la vraie stat à côté de chacun.
2. **L'écran Lignes** : une petite pastille d'OV par joueur, à la façon de GM Connected, et la moyenne du trio. Les cartes de l'écran prennent les couleurs de l'équipe de chaque joueur (JP : *imagine avec les couleurs des joueurs de leurs équipes*).
3. **La signature** : l'arrivant face au sortant, l'OV et les quatre axes en tête de la comparaison stat par stat.
4. **La performance attendue** : par ligne et par match, en vraies stats (« ≈ 0,9 but par match, ≈ 28 tirs »), lue du moteur (`espP`, js/impact.js), jamais la cote elle-même.

Les cartes de joueur (le recto) ne changent pas : leur pastille de niveau reste. Une OV sur le recto, comme les cartes de GM Connected, est à décider par JP.

## Comment on le tient

- `cote20(p)` et `axes20(p)` dans `js/ratings.js` (une seule implémentation, partagée par le build et le navigateur) ; toucher la formule, c'est incrémenter `RATINGS_VERSION`.
- `check_cotes` : l'OV tombe dans la tranche de son niveau, monte avec le rang, est relative à la saison (Gretzky 20, un Soutien sous 9), la lecture 1 à 6 du jeu de table redonne les axes d'aujourd'hui, la cote ne change ni un tirage ni une feuille (`check_graine`, `check_empreinte`).

## Décision du 28 octobre : pas d'OV, des cotes par chose qu'on fait

JP : *les cotes, pas un OV, mais selon tir, arrêts, défense, passes, etc.* L'écran ne montre plus de cote générale. Un patineur a quatre cotes sur 20 — **Tir, Passes, Défense, Robustesse** (les quatre familles, `axes20`, js/sim.js) ; un gardien, ses **Arrêts** (`cote20` aux buts évités, `lesCotes`, js/repechage.js). Elles s'affichent aux Lignes (T, P, D), à la comparaison de la signature (une rangée chacune) et à la fiche. `cote20` (l'OV) reste le calcul des arrêts d'un gardien et du rang ; il n'est plus dit tel quel.

Correction du 28 octobre : les quatre cotes d'un patineur sont son RANG dans sa saison, à son poste, sur ce que le moteur lit de chaque famille (`axes20`, js/niveaux.js), de 1 à 20 ; une première version divisait un score centré sur zéro par 5 et affichait 1 partout. `check_cotes` le tient (au moins 15 valeurs par cote, moins de 2 % de patineurs à 1 partout, le Tir suit les buts).

## Décision du 30 octobre : l'hexagone, et la cloche

JP : *des joueurs vraiment performants, c'est rare ; la plupart sont bons, moyens ou poches* ; *un genre de chart à la FIFA, comme leurs hexagones, pour les patineurs* ; *hexagone si tu peux avoir des stats pertinentes, diamant sinon* ; *les pp, les pk* ; *différencier les gardiens qui ont un excellent % ou une MBA et ceux qui ont les deux*.

- **La cloche.** Le rang d'une cote ne se déroule plus en ligne droite (une cote par cran, 33 patineurs chacune) : il passe par une courbe en S (`axes`, js/niveaux.js — l'écart au milieu, au carré). Mesuré sur 2009-10 : 32 % des patineurs à 10-11, 3,6 % à 19-20, 4 % à 1-2. Un 20 est un Phénomène, pas le 5 % du haut.
- **Six axes pour un patineur** (`AXES`, js/niveaux.js) : Tir, Passes, Défense, Robustesse (les quatre familles), et **Avantage** et **Désavantage** — les clés sur lesquelles le moteur range ses deux unités d'avantage et de désavantage (`clesSpeciales`, js/sim.js : les points en avantage par match et la création, les points en désavantage et la cote défensive). Chaque shard les tient depuis 1970-71. Ce sont des cotes que le moteur JOUE, pas des chiffres de plus ; l'écran ne sépare plus un marqueur à cinq contre cinq (Burrows 2009-10 : Tir 18, Avantage 12, Désavantage 20) d'un quart-arrière d'avantage (Perreault 1975-76 : Avantage 20, Désavantage 10).
- **Trois axes pour un gardien** : **Arrêts** (son % d'arrêts, ce que chaque lancer lui demande), **Charge** (ses lancers reçus par match : l'Acrobate, les buts évités) et **Présence** (ses matchs : la rotation du filet, De fer). Brodeur 2009-10 lit 12 · 6 · 19 — un % ordinaire derrière le mur des Devils, une MBA de rêve ; Herron 1975-76, 11 · 19 · 15 — bombardé. Les deux se voyaient pareils à la seule cote d'Arrêts d'avant.
- **Où.** À la fiche, un hexagone SVG (`radarHtml`, js/fiche.js ; un triangle pour un gardien) : le tir en haut, l'attaque à droite (passes, avantage), la robustesse en bas, la défense à gauche (désavantage, défense) ; un anneau par cran de 5, celui du 10 en pointillé ; la forme aux couleurs du club. À la signature, une rangée par cote, comme avant. Dans une rangée d'alignement, la forme courte (T, P, D ; Arrêts). Sous une carte de l'alignement du Rogue, plus aucune cote (JP : *que les infos sous la carte soient moins longues*) : elles sont à sa fiche, à un toucher.
- **Pas d'axe inventé.** Le clutch (`c` du coffre) n'est lu par aucune formule du moteur, les mises au jeu ne jouent plus (1.0, C2), la possession par joueur n'existe pas : rien de ça ne fait un axe tant que le moteur ne le joue pas. Les pistes d'inférence (JP : *plus on peut décortiquer […] plus on peut inférer*) sont notées dans LIVRAISON.md, « Après la 1.0 ».
- `check_cotes` le tient : six cotes réparties de 1 à 20, l'Avantage suit les points en avantage (rang, 0,95), le Désavantage les points en désavantage (0,8), les Arrêts le % (1,00), la Charge les lancers reçus (0,99).

Correction du 28 décembre 2026 (JP : *pourquoi ya des joueurs sans ov ?*, puis sur carte : *une cote à son rythme*) : un joueur sous 40 matchs (la moitié du calendrier ; 30 au plus pour un gardien) n'a toujours pas de niveau, mais il a sa cote. Elle se lit de ses points par match, comme celle d'un régulier ; celle d'un gardien se ramène en proportion de ses matchs. Avant, 9 092 fiches sur 40 867 (22 %) montraient un tiret, l'alignement les comptait à 0 (« X fait mieux ») et le match à cartes aussi. Sur glace garde son 8 d'office pour eux (`cotesSur100`, js/cotes-sur-100.js). `check_cotes` le garde.
