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

Alignement › Paquet (livré le 12 déc., refait le 14 déc. : docs/refonte-v35-paquet-2d-2.md) : le lot de départ et ce que la run a gardé, en vraies cartes ; la fiche d'une carte en met un exemplaire de plus, ou en sort un. Sortir une carte reste gratuit.

### 3.7 L'usage d'une carte

JP, 12 déc. 2026 : *certaines utilisables toujours, d'autres avec max utilisations*. Quatre usages au match, écrits sur la carte :

- **De ton club** (toujours là) : les cartes de badge de tes joueurs. Elles ne sont plus pigées : à chaque arrêt, tu vois celles du trio et de la paire qui sautent, deux au plus, les plus hauts paliers d'abord (JP, 13 déc. : *offertes quand leur joueur saute*). Ton alignement décide de ta main. Elles coûtent toujours des jambes.
- **Pigée** (au paquet) : le pain. Jouée, elle va à la défausse et revient au rebrassage.
- **Une fois par match** : les cartes fortes, la tricherie, la violence, les bulles du gardien, le temps d'arrêt. Jouée, elle sort du match.
- **Maudite** : ne se joue pas.

Les adjoints restent **à charges**. Les cartes dont l'effet se connaît avant le match (la géographie, l'époque, l'arbitre du soir) devaient devenir « posées » : pas fait, elles suivent leur niveau (◆◆◆ et plus : une fois par match), en attendant une tranche à elles.

### 3.8 Ce qu'une carte vise

JP, 13 déc. 2026 : *les trios et paires sont pas toujours comptabilisés comme il faut, peut-être viser unité, trios ou whole squad*. Vérifié : 147 effets de cartes (« tu lances plus », « ils lancent moins ») touchent tout le club pendant quelques minutes, même quand la carte dit « ton trio ». Tranché : **trois cibles, jouées pour vrai**.

- **Un joueur** : la chance d'un tireur nommé, ce que le moteur fait déjà.
- **Une unité** (un trio ou une paire, à toi ou à eux) : l'effet ne joue que quand cette unité est sur la glace.
- **Tout le club** : l'effet joue pour tous, quelques minutes. Plus rare, plus fort.

**Comme c'est joué** (tranche 2b, 13 déc.) : un effet d'unité ne joue que quand ce trio ou cette paire est sur la glace à forces égales, et ses minutes sont des minutes de glace de l'unité, pas d'horloge (`effet`, `joue`, `clorePresence`, js/combat.js) : la carte pèse autant qu'avant, là où elle le dit, et aucun chiffre n'a eu à monter. La règle de classement : un patineur la porte, elle vise son unité, qui saute ; sinon (la foule, l'arbitre, ton gardien, ton coach), tout le club ; 21 exceptions tranchées à la main (`vise` de l'option). Pendant une punition, tout le club : les trios ne sautent pas. Sur 128 options qui changent les tirs, 58 visent une unité et 70 tout le club : le club n'est pas « plus rare » ; JP, 13 déc. : laisser tel quel.

La cible s'écrit sur la carte, avec le nom de l'unité (« ton 2e trio », « leur trio sur la glace », « tout ton club »). Une carte d'unité pèse à peu près trois fois moins qu'une carte de club de même chiffre : ses chiffres ou sa durée montent pour compenser, à la mesure.

### 3.9 Le brouillard

JP, 13 déc. 2026 : *avoir un genre de fog ? genre, on sait pas exactement* ; puis *des cartes pour mieux avoir les stats*. Tranché : **eux en flou, toi en clair ; ce qui lève le flou, ce sont des cartes, des événements, ou le bonus de certains coachs et de certains adjoints** (JP : *cartes, événements ou bonus de certains coachs et adjoints*), jamais le niveau de ton entraîneur.

- Tes joueurs et tes unités gardent leurs cotes exactes.
- Chez eux, chaque cote se lit en fourchette (« leur gardien · 11 à 17 ») : la vraie valeur est dedans, pas forcément au milieu ; la fourchette d'une même cote ne bouge pas pendant le match.
- Le flou se lève par des cartes de jeu (à écrire : pour un arrêt, pour une unité), par des charges d'adjoint (l'éclaireur montre leurs vrais chiffres pour le match), par une histoire ou une tuile du destin (un rapport de dépisteur qui arrive), et par le bonus de certains coachs (une philosophie qui lit mieux l'adversaire : laquelle, à poser à JP).
- Rien ne change au moteur : le brouillard cache des chiffres à l'écran, il ne retire aucune force. Les robots lisent les vraies valeurs.
- À domicile, tu vois toujours quelle unité ils envoient (la règle d'avant) ; ses cotes restent en fourchette.

**Comme c'est joué** (tranche 2c ; JP, 13 déc. : la largeur et les quatre leviers). La fourchette fait **5 points** sur 20 (« leur gardien · 11–15 » pour un vrai 13), tirée de la graine du match (`fourchette`, `BROUILLARD`, js/combat.js). Elle voile, à l'arrêt : les lectures des cartes (leur défense, leur attaque, leur gardien, leurs joueurs), le trio qu'ils envoient, leurs fiches d'unité et la cote de leurs joueurs. Ce qui la lève :

- **un club déjà affronté** cette saison se lit en 3 points ; **ton rival du quart**, en clair après un premier match ;
- **trois adjoints**, tant qu'il leur reste une charge : Le vidéo (le trio qu'ils envoient), L'éclaireur (leur gardien), L'oreille du banc d'en face (leur prochaine carte, ce qu'elle faisait déjà) ;
- **trois entraîneurs sur huit**, d'office : La Tortue (leur attaque), L'Aigle (leur gardien), Le Contremaître (leurs 3e et 4e trios) ;
- **une carte** : « Le coach des chiffres », jouée, lève tout jusqu'à la fin du match.

L'arrêt le dit en une phrase (`brouillardDit`). Hors d'une run (le mode d'essai), pas de brouillard. Pas fait : un événement qui le lève (une histoire, une tuile du destin), et les cartes de jeu écrites pour ça — à leur tranche.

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
2. **La carte se lit**, en quatre PR :
   - **2a · L'usage** (§ 3.7) — *livrée le 13 déc. 2026* (docs/journal/entrees/2026-12-13-l-usage-des-cartes.md) : les cartes de ton club offertes quand leur joueur saute, « une fois par match » qui sort du match — `check_reprise`, `BETA=1 check_run`, les cartes remesurées en paires, `BETA=1 mesure_run`.
   - **2b · La cible** (§ 3.8) — *livrée le 13 déc. 2026* (docs/journal/entrees/2026-12-13-la-cible-des-cartes.md) : un joueur, une unité ou le club, jouée pour vrai, écrite sur l'option — `check_cible`, `check_reprise`, `BETA=1 check_run` ; 13 cartes remesurées en paires, `BETA=1 mesure_run`.
   - **2c · Le brouillard** (§ 3.9) — *livrée le 13 déc. 2026* (docs/journal/entrees/2026-12-13-le-brouillard.md) : eux en fourchette de 5 points, quatre leviers — `check_brouillard` (la vraie valeur est dedans, la fourchette ne bouge pas, le match ne change pas, chaque levier lève ce qu'il dit).
   - **2d · La face et ses trois endroits**, en quatre parts — *la première livrée le 13 déc. 2026 : la face et l'arrêt (docs/refonte-v35-paquet-2d.md)* ; restent Alignement › Paquet, Alignement › Lignes, Mon club › Classeur et les jambes sur 100 (tranché 20 ; docs/maquettes/v35-trois-endroits.html) : les cartes par trio à Alignement › Lignes, le paquet sur une table à Alignement › Paquet, le classeur sous Mon club ; le carton de hockey 5:7, l'usage au coin, la cible, « qui la porte chez toi », toucher puis « Jouer » (JP, 13 déc.), les jambes sur 100 — `check_scene`, `check_hauteur`, `check_clarte`.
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
14. **Les cartes « toujours là »** (13 déc.) : les cartes de badge, offertes quand leur joueur saute.
15. **Jouer une carte** (13 déc.) : toucher, lire, puis « Jouer ».
16. **La cible** (13 déc.) : trois cibles (un joueur, une unité, le club), jouées pour vrai.
17. **Le brouillard** (13 déc.) : eux en flou, toi en clair.
22. **La pente : groundé, puis débile, et l'arbre aux bascules** (14 déc., dans le fil du projet) : *c'est important que tu doives te build un deck, poche au début, puis de mieux en mieux, puis fantasque rendu aux runs avancées* ; *ça doit commencer groundé, puis devenir éventuellement débile* ; *genre, ça commence EHM, ça finit Tape to tape* ; *mais pas un changement rapide, soit gater derrière nombre de runs, ou nombre de x débloqués, ou achievement, ou choisir type de saison après x coupes* ; *je m'attends à 5-20 runs avant que ça devienne weird* ; *les trucs non groundés doivent être togglables* ; *le fameux arbre dont on parlait, avec trucs togglables* ; *tout doit se basculer, et activer certains trucs prend des points, pour éviter que tout soit open en même temps* ; *et forcer variété de runs, règles, etc*. Ses exemples de runs avancées : *certaines runs plus loin pourraient être, super easy d'avoir des packs, mais tu commences à chier, ou chaque victoire, tu remplaces une star par un joueur random*. Et : *genre, un mode Pyre, un mode Balatro* (des inspirations de mécanique pour des types de run, rien à copier : dans le premier, gagner te coûte un joueur ; dans le second, le pointage s'emballe). Puis : *un mode avec morts* (des joueurs perdus pour de bon dans la run) ; *un mode tanking* (perdre exprès pour en tirer quelque chose). Ce que ça fixe : le lot de départ et les premières pochettes sont du vrai hockey, faibles exprès ; le fou (les familles pointues, les cartes de run, les règles de saison, les types de saison) s'ouvre lentement, par l'arbre du Club, sur 5 à 20 runs ; chaque chose ouverte se bascule, et en activer certaines coûte des points d'un budget, pour qu'une run ne porte jamais tout à la fois et que deux runs ne se ressemblent pas ; une run avancée est une règle qui donne d'une main et reprend de l'autre. Les règles de saison (une parmi trois au départ) et les cartes de run, déjà livrées, en sont la graine. C'est l'item 7 de la reprise (« Les trophées et l'arbre »), agrandi : il lui faut son devis, et ses questions à JP (ce qui coûte des points et combien, le budget, ce qui ouvre quoi) avant le code. Rien n'en est bâti.
21. **Tout se pige, comme à Pokémon ou à Slay the Spire** (14 déc., en voyant la rangée « deux cartes par unité » des Lignes : *Ah non, les cartes doivent être pigées directement des cartes non défaussées lors du match, style pokemon ou STP* ; *Si une carte est useless, on s'en fout, c'est dû au deck*). **Défait** : « offertes quand leur joueur saute » (le tranché de la tranche 2a, § 3.7 : `cartesDuClub`). Les cartes de tes joueurs se pigent du paquet comme les autres ; une carte injouable à cet arrêt est le prix de ton paquet. **Le modèle, dans ses mots** : *le but est de build le deck* ; *vois les joueurs comme les pokemon, les autres cartes comme… les autres cartes* ; *ou les joueurs comme des mc dans slay the spire, les cartes autres le deck* ; *sauf que comme des pokemon, tu améliores ou changes ton équipe selon ce que tu veux jouer*. Tes joueurs ne sont pas une source de cartes : ils sont ceux par qui les cartes du paquet se jouent, et on bâtit son équipe pour son paquet. **Les cartes de situation** : *certaines cartes peuvent être pigées automatiquement selon situation, genre filet désert, doubler trio, mais elles doivent être moins « fortes » que celles pigées au hasard*. À redire à JP en règles avant le code, puis un devis et une mesure en paires.
20. **Trois endroits, un rôle chacun** (13 déc. : *c'est pas clair comment bâtir, quelles cartes t'as, les decks* ; *toutes ces choses, mais à des endroits différents du UI, donc deck, classeur, alignement*) — la maquette docs/maquettes/v35-trois-endroits.html, approuvée telle quelle. **Alignement › Lignes** dit d'où viennent tes cartes de joueurs : chaque trio et chaque paire montre, à côté de ses joueurs, les deux cartes au plus qu'il t'offre quand il saute. **Alignement › Paquet** dit ce que tu joues ce soir : ton paquet de 20 sur une table, en vraies cartes, ses places vides, puis ton banc, tes charges, ta règle de saison et ta carte de run ; il s'ouvre aussi d'une pile à Ce soir et à l'arrêt. **Mon club › Classeur** garde tout ce que tu as vu, par famille ; une famille fermée dit le trophée qui l'ouvre ; c'est là qu'une carte entre au paquet ou en sort. Toujours cinq onglets, la même face de carte et la même fiche partout. **Part** : le tableau de texte d'Alignement › Paquet. C'est la tranche 2d, après la cible (2b) et le brouillard (2c).
19. **Le cap** (13 déc. : *uniformiser le fonctionnement et l'UI pour être un mix cohérent de EHM, Slay the Spire et Pokémon TCG*) : EHM pour le bureau et les chiffres (des tableaux, des données lisibles), Slay the Spire pour la boucle (un paquet qui se bâtit, une main, une carte jouée par tour, ce que l'adversaire prépare), Pokémon TCG pour l'objet (une vraie carte, sa cible, son coût, son usage, la pochette qu'on déchire). La tranche 2d s'y mesure : une seule face de carte et un seul geste pour jouer, partout.
18. **Ce qui lève le brouillard** (13 déc.) : des cartes, des événements, ou le bonus de certains coachs et adjoints ; pas le niveau de l'entraîneur.

## La reprise (13 déc. 2026, au soir) : où on en est, et la suite

Pour qui reprend le chantier dans une session neuve. Tout ce qui suit est sur `main` une fois #486 fusionnée.

**Livré** (une PR chacune ; le 14 déc., 2d · Alignement › Paquet s'y ajoute) : la pochette mixte (#481) ; 2a l'usage (#482) ; au départ d'une run, chacun à sa position (#483, hors du devis, demandé par JP le 13 déc.) ; 2b la cible (#484) ; 2c le brouillard (#485) ; 2d, première part : la face d'une carte et l'arrêt (#486, docs/refonte-v35-paquet-2d.md).

**La suite, dans l'ordre, une PR chacune** :

1. **2d · Alignement › Paquet** : **fait le 14 déc.** (docs/refonte-v35-paquet-2d-2.md) — la table en vraies cartes, la fiche, la pile à Ce soir. Quatre cartes de front au téléphone (à cinq, le nom ne se lit plus). Les deux gestes de l'atelier (« Une de plus », « En sortir une ») y restent jusqu'au Classeur. `faceDeJeu` et la fiche `.fj` valent maintenant sous `#runModal` aussi.
2. **Tout se pige** (JP, 14 déc. ; le tranché 21) : la suite est au devis `docs/refonte-v35-main.md` (quatre tranches ; la première, tout se pige et la main se garde, codée le 14 déc.). **2d · Alignement › Lignes** attend ce changement : la rangée « deux cartes par unité », codée puis retirée le 14 déc., décrivait le modèle que JP a refusé.
3. **2d · Mon club › Classeur** : la collection (aujourd'hui ouverte seulement du mode d'essai, `collectionHtml`, js/match-cartes.js) entre sous Mon club, par famille ; c'est là qu'une carte entre au paquet ou en sort. Le téléphone de droite.
4. **2d · Les jambes sur 100** : « souffle » part de l'écran ; les coûts des cartes (« −1 de jambes ») et les textes de carte qui chiffrent des jambes sont à convertir (`REGLE.SOUFFLE_MAX`).
5. **Tranche 3**, l'étage par quart ; **tranche 4**, les trophées ouvrent les familles (présenter la liste à JP d'abord).

**Ce que JP a tranché en route, hors des numéros du bas** : le seuil de « ce qui cloche » de `check_run` reste à trois marques par soir ; le partage unité / club de la tranche 2b reste tel quel (58 options visent une unité, 70 tout le club).

**Ouvert, à lui redire** :

- Les séries de la bêta sont trop dures : 0 à 1 Coupe sur 64 saisons du bâtisseur (`BETA=1 mesure_run` sort en échec là-dessus, avant comme après chaque tranche).
- Au Rogue, depuis le départ aux positions (#483) : 4 → 1 Coupe sur 64, la force au départ 191,9 → 189,7. À remesurer à 256 graines avant de conclure.
- « Boschman · personne ne peut tenir sa case » (Ce soir) peut nommer un joueur en santé, déplacé par le jeu pour couvrir un blessé : vu le 13 déc., pas touché.
- À 360 × 640, le « Jouer » d'une fiche longue est sous le pli ; dans « Mon paquet » du match, une carte ne s'ouvre pas encore en fiche.
- Le devis n'a jamais passé `/revue-design` à cinq relecteurs (leur limite de la semaine, levée le 15 déc.).

**Comment on a mesuré** (les harnais étaient hors du dépôt, à réécrire au besoin) : en paires, deux robots `robotChoisit` sur 13 clubs, le club A reçoit deux exemplaires de la carte, le témoin deux cartes mortes, 200 matchs par carte, les mêmes graines avant et après ; en saisons, `BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs` sur la branche et sur un arbre de `origin/main` (`git worktree add --detach`). Au navigateur : un serveur statique, Playwright, une sauvegarde bêta posée dans `cap82_beta`, puis `#runModal [data-a="jouer-cartes"]` ; à l'arrêt, `#cartesModal .cj-carte`, puis `.fj [data-a="jouer"]`. Les juges de la bêta ne sont pas au CI : `check_reprise`, `check_cible`, `check_brouillard`, `BETA=1 check_run` se lancent à la main.

**Les pièges rencontrés** : une PR montée sur une autre tombe en conflit quand sa base est fusionnée en squash (`git rebase --onto origin/main`) ; deux PR ouvertes en même temps se disputent `sw.js` et `js/version.js` ; changer le repêchage change le club d'une graine, et les juges du navigateur qui supposaient ce club tombent (`check_scene`, `essai_run`) ; `check_refonte` refuse un nom trop commun dans « Ce qui part » (« opts », « tuile »).

## Les questions qui restent, à poser à leur tranche

- **Tranche 1**, à l'essai : une carte ne se garde pas d'office, il faut la toucher (choisi en codant) ; les prix du § 4 (25 et 40 jetons, la moitié de plus à chaque pochette du quart), qui ne font pas monter la force sur 32 saisons mais restent des premiers jets.
- **Tranche 2c**, livrée : reste un événement qui lève le brouillard (une histoire, une tuile du destin), que JP n'a pas retenu le 13 déc.
- **Les séries de la bêta sont trop dures** : 2 Coupes sur 96 saisons du bâtisseur avant la tranche 2a, 0 sur 96 après, pour 4 à 12 sur 64 visées au Rogue ; à régler avant que la bêta remplace le Rogue.
- **Tranche 3** : la table des étages par quart, une fois mesurée ; l'étage de chaque carte, en liste.
- **Tranche 4** : quelles familles sont ouvertes à la première run, et quel trophée ouvre chacune des autres.
