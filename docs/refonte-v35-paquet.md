# V35 · Le paquet qui se bâtit — le devis

Sur le gabarit `docs/gabarits/devis.md`. À faire juger par `/revue-design` avant le code. Il suit la revue des cartes du 12 déc. 2026 (trois revues : la logique, l'équilibre en paires, l'interface) et ses deux PR (les bogues, les réglages).

## 1. Ce que JP a dit

JP, 12 déc. 2026, après la revue des cartes :

- *je veux que tu revoies les cartes et le ui, pour que ça soit plus logique, balancé* ;
- *faudrait que les cartes aient un look plus le fun, facile à lire, facile à gérer, avec certaines utilisables toujours, d'autres avec max utilisations* ;
- *faire que les cartes débloquées et le tree avec les trophées concordent* ;
- *l'idée est que tu prennes pas toutes tes cartes en même temps, mais te fasses un deck selon tes joueurs. Au début, moins spécifiques, mais plus ça avance, plus ça devient un spécifique roguelike style* ;
- sur la pochette : *avoir pack mixé de joueurs et d'autres cartes. Max un joueur gardé, mais le reste, comme tu veux*.

Ce qu'il reproche : les cartes arrivent toutes ensemble, sans lien avec ton club ni avec l'avancée de la run ; rien ne se bâtit.

## 2. Ce que le joueur ressent

« Mon paquet ressemble à mon club. » La run commence avec des jeux que tout club sait faire ; à mesure que tu signes des joueurs, ton paquet prend leur forme, et à la fin il ne ressemble à celui d'aucune autre run.

- **Le pic** : la pochette qu'on déchire, où sortent ensemble un joueur et la carte qu'il fait jouer.
- **Le jour ordinaire** : une ligne à l'accueil, la pochette et son prix ; l'ouvrir prend un toucher, la régler quatre ou cinq.
- **La boucle nourrie** : la saison (le paquet du quart IV n'est plus celui du quart I) et la carrière (un trophée ouvre une famille de cartes).

## 3. Les règles du jeu

Tout ce qui suit vaut pour le Rogue · bêta (`R.cartes`), où le match se joue aux cartes. Le Rogue garde ses deux pochettes de joueurs tant que la bêta ne l'a pas remplacé.

### 3.1 Le paquet de la run

Déjà livré (12 déc., `js/run.js` `R.paquet`) : chaque run part du même lot de départ, quatorze cartes générales ; elle y ajoute ce qu'elle garde ; vingt cartes au plus, tes maudites comprises ; à la fin, les cartes vues restent à ta collection, jamais au paquet de la run suivante. Les cartes que ton club donne selon les badges de tes joueurs (neuf au plus) restent hors du paquet.

### 3.2 L'étage d'une carte

Chaque carte de jeu porte un **étage**, lu sur ce qu'elle demande :

1. **Générale** : un jeu que tout club sait faire (le deux contre un, la sortie de zone). Ni badge, ni condition sur tes joueurs.
2. **De club** : elle demande quelqu'un chez toi — un badge, un gardien, un capitaine, une époque, un pays.
3. **Pointue** : elle brise une règle ou se bâtit dans la durée — la tricherie, la violence, la carte qui grandit, celle qui en change une autre, le pacte.

L'étage s'écrit sur la carte (`etage`, `js/combat.js`), à côté de sa **famille** (`famille` : la dizaine de familles de la banque, `docs/refonte-v35-cartes-concepts.md`). Aujourd'hui, ni l'un ni l'autre n'est dans les données : seuls 27 cartes sur 161 nomment un badge, et les familles ne vivent que dans des commentaires.

### 3.3 Plus ça avance, plus c'est spécifique

**Dans la run** : ce qu'une pochette tire suit le quart. Au quart I, surtout des générales ; au quart IV, surtout des cartes de club et des pointues (la table au § 4). Une pointue ne sort jamais au quart I.

**D'une run à l'autre** : seules les familles **ouvertes** sortent des pochettes. Les générales et les cartes de badge sont ouvertes dès la première run ; un trophée ouvre une famille pointue (la liste est à trancher par JP, § Les questions). Le Club dit ce qui est ouvert et ce qui manque ; l'arbre du Contrôle gagne une branche « Cartes ».

### 3.4 Le hasard, mais la carte le dit

Le tirage ne regarde pas ton effectif (JP : *le hasard, mais la carte le dit*). Chaque carte offerte dit, sur sa face :

- **qui la porte chez toi**, par son nom et son badge (« Stone · Sniper Or »), ou « Personne chez toi » ;
- **ce qu'elle vaudrait ce soir**, en vraies stats de match, comme à l'arrêt.

Une carte que personne ne porte se prend quand même : tu peux signer son joueur plus tard.

### 3.5 La pochette mixte

Deux pochettes, à l'étal de Ce soir, remplacent les quatre d'aujourd'hui (le Bronze et l'Époque de joueurs, les cartes de jeu, le banc) :

- **Le Bronze** : deux joueurs au hasard et trois cartes (de jeu, ou une charge d'adjoint à la place d'une des trois).
- **L'Époque** : un pilier ou mieux d'une époque au hasard, et trois cartes de cette époque-là quand la famille est ouverte, un étage plus haut que le quart ne le donnerait.

**Tu gardes un joueur au plus, et autant de cartes que tu veux.**

Le parcours, toucher par toucher :

1. À l'étal, la pochette et son prix ; un toucher l'achète.
2. Le rituel (`js/ouverture.js`) : déchirer, retourner. Les joueurs et les cartes sortent mêlés, face cachée.
3. La scène de la pochette ouverte : les joueurs à gauche, les cartes à droite (l'un sous l'autre au téléphone). Chaque carte se touche pour la garder ou la laisser ; gardée, elle dit « au paquet » ou « à l'atelier » si le paquet est plein.
4. Un joueur touché ouvre l'échange, comme aujourd'hui (signer, c'est l'échange). Signé, l'autre joueur se grise.
5. « Continuer » ramène à Ce soir.

Une carte laissée va quand même à ta collection (l'album), sans entrer au paquet.

**Sans limite, le prix monte** : chaque pochette ouverte dans le quart coûte plus cher que la précédente ; le prix retombe au quart suivant.

### 3.6 L'atelier

Alignement › Paquet (livré le 12 déc.) : le lot de départ et ce que la run a gardé ; toucher une carte en met un exemplaire de plus, puis la sort. Sortir une carte reste gratuit.

## 4. Les chiffres

Tous sont des premiers jets, à mesurer en paires (`BETA=1 mesure_run`, 64 graines, puis 256).

**L'étage tiré par quart** (`ETAGES_DU_QUART`, la part de chaque étage, en %) :

| Quart | Générale | De club | Pointue |
|---|---|---|---|
| I | 80 | 20 | 0 |
| II | 55 | 35 | 10 |
| III | 35 | 40 | 25 |
| IV et séries | 20 | 40 | 40 |

Dans son étage, la carte se tire par son niveau, comme aujourd'hui (`CHANCES_DE_NIVEAU` : 45, 30, 17, 6, 2 %).

**Le prix** (`prixDeLaPochette(sorte, n)`, `n` : les pochettes de cette sorte déjà ouvertes dans le quart) : `BASE × (1 + PAS × n)`, arrondi.

| | `BASE` | `PAS` | 1re | 2e | 3e |
|---|---|---|---|---|---|
| Le Bronze | 25 | 0,5 | 25 | 38 | 50 |
| L'Époque | 40 | 0,5 | 40 | 60 | 80 |

Repères : le bâtisseur gagne environ 450 jetons par saison et finit avec une quarantaine ; aujourd'hui, le Bronze coûte 14, l'Époque 26, la pochette de cartes 30, celle du banc 35.

**La charge d'adjoint** : une des trois cartes est une charge une fois sur quatre (`P_CHARGE` 0,25), tirée par `CHANCES_DU_BANC`.

## 5. Les cas limites

- **Le paquet plein** : la carte gardée attend à l'atelier ; rien n'est perdu.
- **Le plafond** : un joueur qui ne tient pas sous le plafond est montré grisé, avec ce qui manque ; il ne se signe pas (le plafond n'est jamais dépassé).
- **Un joueur déjà vu dans la run** ne sort pas (aucun joueur ne revient deux fois).
- **Aucune famille de l'époque ouverte** : l'Époque tire ses cartes comme le Bronze, un étage plus haut.
- **Fermer en plein rituel, ou à la scène de la pochette** : rouvrir montre la pochette ouverte, rien n'est payé deux fois ; un match ne se lance pas tant qu'elle n'est pas réglée (comme les portes).
- **Les séries** : pas d'étal, comme aujourd'hui.
- **Une run d'avant** (`R.quart.pochettes`, des charges à `J.adjoints`) se relit : ses pochettes ouvertes comptent pour le prix, ses charges restent.
- **Le clavier et la manette** : A garde ou laisse la carte tenue, B revient.
- **Sous `prefers-reduced-motion`** : pas de rituel, la pochette ouverte tout de suite.

## 6. Ce qu'il touche

- `js/run.js` (l'achat, le prix, ce que la pochette tend), `js/collection.js` (le tirage par étage et par famille ouverte), `js/combat.js` (`etage`, `famille` sur les cartes), `js/packs.js` (les joueurs de la pochette), `js/run-scenes.js` (l'étal, la pochette ouverte), `js/run-jeu.js` (les gestes), `js/ouverture.js`, `js/rogue.js` (les familles ouvertes), `style.css`, `scripts/lib/run_robot.mjs`, `scripts/check_run.mjs`, `scripts/check_packs.mjs`, `scripts/check_scene.mjs`, `scripts/mesure_run.mjs`.
- **Les règles fermes** (`.claude/rules/rogue.md`) :
  - « Les pochettes sont deux », « une de chaque par quart » : **défaite** pour la bêta (sans limite, le prix monte ; JP, 12 déc. 2026). La règle disait pourquoi : une sorte qui tire de meilleurs joueurs est de la force. Elle se remesure donc avant de livrer.
  - « Signer, c'est l'échange », « aucun joueur ne revient deux fois », « le plafond mord » : respectées.
  - « Entre deux runs, la boule de neige reste bloquée » : respectée (la collection est un album ; un trophée ouvre de la variété, à mesurer comme les philosophies).
  - « Ce qui sort se révèle » (`interface.md`) : respectée.
- **Les clés de sauvegarde** ne bougent pas (`cap82_beta`, `cap82_cartable`, `cap82_rogue`).

## 7. Ce qui part

Seuls les noms qui partent sont entre accents graves ici : le juge de la refonte les cherche tous dans le jeu.

- **La pochette de cartes seules et la pochette du banc** : `acheterPochetteDeCartes`, `pochetteDeCartesLibre`, `ouvrirPochette`, `POCHETTES_JEU`, `CHARGES_PAR_POCHETTE`. Remplacées par l'achat de la pochette mixte et son tirage de cartes.
- **Les bonus en vente** (JP, 13 déc. 2026 : *seulement gagnés*) : `acheterBonusDeCartes`, `bonusDeCartesLibre`, `acheterBonus`. Les deux bonus ne se gagnent plus qu'en jouant.
- **Le bloc « Cartes de jeu » de Ce soir**, qui faisait défiler l'accueil : `lignePochettesDeCartes`, et ses classes `rn-cartes-poch`, `rn-poch-c`, `rn-poch-grille`, `rn-bonus-c`. Remplacé par la ligne de l'étal.
- **La mini-saison du mode d'essai**, son comptoir et son atelier (JP, 11 déc. 2026, question 10 du devis de la bêta : la bêta la remplace) : `ouvrirLaSuite`, `apresLeMatchDeLaSuite`, `comptoirHtml`, `atelierHtml`, `bilanHtml`, `tailleTotale`, `dansLeClub`, `changerAuPaquet`, `paquetDeLaCollection`. « Le match à cartes » du menu garde son match seul et la vue de ta collection.
- Dans la bêta, la limite « une de chaque par quart ».

**Ce qui reste**, et pourquoi (en mots, puisque rien de ceci ne part) :

- L'achat d'une pochette de joueurs et le tirage de ses joueurs : la mixte les réutilise, et le Rogue les garde tels quels.
- Le rituel d'ouverture (js/ouverture.js), livré le 12 déc.
- L'échange et la scène de la pochette ouverte : signer ne change pas ; la scène gagne ses cartes.
- Les cartes de joueur, telles quelles (JP, deux fois).

**Le test du zéro** : c'est une refonte de l'économie des cartes (quatre pochettes en deux, un tirage neuf, la mini-saison d'essai partie), pas de ses écrans : l'étal et l'échange restent. Le juge de la refonte le dit ; s'il est rouge sur le retrait, on le dit à JP avant de livrer, on ne baisse pas la borne.

## 8. Les réglages

| Constante | Valeur | Plage sûre | Ce qui casse au-delà |
|---|---|---|---|
| `ETAGES_DU_QUART` | la table du § 4 | une pointue jamais au quart I | des pointues trop tôt : la run n'a plus de début |
| `POCHETTE.BASE` | 25 · 40 | 15 à 50 | trop bas : des joueurs à volonté, le plafond seule limite |
| `POCHETTE.PAS` | 0,5 | 0,3 à 1 | trop bas : une quinzaine de pochettes par saison |
| `P_CHARGE` | 0,25 | 0,1 à 0,4 | trop haut : les adjoints noient les cartes |
| Joueurs par Bronze | 2 | 1 à 3 | 3 : la pochette d'aujourd'hui, plus les cartes |

## 9. Les critères d'acceptation

- [ ] Une pochette mixte tend ses joueurs et ses cartes ; un joueur au plus se signe, chaque carte se garde ou se laisse ; le prix monte dans le quart et retombe au suivant ; la caisse jamais sous zéro ; le plafond tenu — `BETA=1 check_run`.
- [ ] Le tirage suit l'étage du quart (aucune pointue au quart I, la table tenue à 3 points près sur 2 000 tirages) et les familles ouvertes — `check_packs`.
- [ ] Chaque carte de `CARTES` a son `etage` et sa `famille` ; une carte qui nomme un badge n'est jamais « générale » — `check_packs`.
- [ ] La carte offerte dit qui la porte chez toi, ou « Personne chez toi » ; ce qu'elle dit est ce que le match jouerait — `check_scene`, `BETA=1 check_run`.
- [ ] Une run rouverte à la pochette ouverte ne paie rien deux fois — `check_sauvegardes`, `check_reprise`.
- [ ] La pochette ouverte tient à 390 × 844 et à 360 × 640 sans défiler, ses cibles de 44 px — `check_scene`.
- [ ] **La force ne monte pas** : le bâtisseur ne fait pas nettement plus de points qu'avant (en paires), les runs qui explosent restent entre 15 et 35 %, la Coupe entre 4 et 12 sur 64 — `BETA=1 mesure_run`, à 256 graines.
- [ ] Les robots habiles achètent des pochettes et gardent leurs cartes par les mêmes fonctions que l'écran — `scripts/lib/run_robot.mjs`, `BETA=1 mesure_run`.
- [ ] Le Rogue ne bouge pas — `check_pareil`, `check_run`.
- [ ] Pas une couche de peinture — `check_refonte docs/refonte-v35-paquet.md`.
- [ ] À juger par JP à l'essai : est-ce que mon paquet ressemble à mon club à la fin ? est-ce que j'ai hâte d'ouvrir la suivante ?

## Les tranches

Une PR chacune, dans l'ordre.

1. **La pochette mixte** — *livrée le 13 déc. 2026, son extrait : `docs/refonte-v35-paquet-1.md`* (ce qui a été choisi en codant, la mesure : la force ne monte pas) : le tirage, le prix qui monte, la scène de la pochette ouverte, les robots — `BETA=1 check_run`, `check_sauvegardes`, `check_scene`, `essai_run`, `BETA=1 mesure_run`, `check_refonte`.
2. **La carte se lit** (tranché le 12 déc.) : la face A sur le carton de hockey, l'usage au coin en cinq types, « qui la porte chez toi », les jambes sur 100 — `check_scene`, `check_hauteur`, `check_clarte`, puis les cartes remesurées en paires (soixante-treize cartes deviennent « une fois par match »).
3. **L'étage** : `etage` et `famille` sur les 161 cartes, la table par quart — `check_packs`, `BETA=1 mesure_run`.
4. **Les trophées ouvrent les familles**, et la branche « Cartes » du Contrôle — `check_meta`, `check_scene`.

## Tranché par JP (12 déc. 2026)

1. **La face** : l'usage au coin, sur le vrai carton 5:7 (la direction A de la maquette du 12 déc., à verser à `docs/maquettes/` à la tranche 2).
2. **L'usage** : cinq types — permanente, au paquet, une fois par match, à charges, maudite.
3. **Les réglages** : le paquet mesuré, puis remesurer (livré).
4. **L'adoucissant** : il libère 75 % (livré).
5. **La collection** : la carte gardée entre au paquet de la run ; à la fin, elle reste à la collection ; chaque run repart du lot de départ (livré).
6. **Le mot** : jambes sur 100 partout ; « souffle » part.
7. **Les trophées et l'arbre** : les trophées ouvrent les familles, l'arbre gagne une branche « Cartes ».
8. **Ouvrir une pochette** : déchirer, puis retourner ; pour les pochettes et les récompenses (livré).
9. **Du général au spécifique** : dans la run (par quart) et d'une run à l'autre (par trophée).
10. **Selon tes joueurs** : le hasard, mais la carte le dit.
11. **La pochette** : mixte, un joueur gardé au plus, le reste comme tu veux ; deux mixtes remplacent les quatre.
12. **Combien** : sans limite, le prix monte dans le quart.
13. **Les deux bonus** (13 déc.) : seulement gagnés en jouant ; ils ne se vendent plus.

## Les questions qui restent, à poser à leur tranche

- **Tranche 1**, à l'essai : une carte ne se garde pas d'office, il faut la toucher (choisi en codant) ; les prix du § 4 (25 et 40 jetons, la moitié de plus à chaque pochette du quart), qui ne font pas monter la force sur 32 saisons mais restent des premiers jets.
- **Tranche 3** : la table des étages par quart, une fois mesurée ; l'étage de chaque carte, en liste.
- **Tranche 4** : quelles familles sont ouvertes à la première run, et quel trophée ouvre chacune des autres.
