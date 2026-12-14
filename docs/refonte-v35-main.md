# V35 · Le match à cartes, comme à Pokémon : tout se pige, la main au bas, les cartes qui s'additionnent

Sur le gabarit `docs/gabarits/devis.md`. Il reprend et **défait en partie** la tranche 2a de `docs/refonte-v35-paquet.md` (§ 3.7, « offertes quand leur joueur saute »). Pas encore passé par `/revue-design`.

## 1. Ce que JP a dit

14 déc. 2026, en voyant la rangée « deux cartes par unité » d'Alignement › Lignes :

- *Ah non, les cartes doivent être pigées directement des cartes non défaussées lors du match, style pokemon ou STP.*
- *Si une carte est useless, on s'en fout, c'est dû au deck.*
- *Certaines cartes peuvent être pigées automatiquement selon situation, genre filet désert, doubler trio, mais elles doivent être moins « fortes » que celles pigées au hasard.*
- *Le but est de build le deck.*
- *Vois les joueurs comme les pokemon, les autres cartes comme… les autres cartes* ; *ou les joueurs comme des mc dans slay the spire, les cartes autres le deck* ; *sauf que comme des pokemon, tu améliores ou changes ton équipe selon ce que tu veux jouer.*
- *Je pense que comme pokemon, tu peux avoir plusieurs cartes qui s'additionnent.*
- Sur une capture de Pokémon TCG Pocket : *sans copier interface, check la main en bas* ; *juste la main*.

Tranché sur cartes de décision le même jour : les 8 cartes de badge entrent au paquet **par les pochettes, comme les autres** ; les cartes qui s'additionnent, **les deux** façons (posées sur un joueur, et plusieurs par arrêt).

JP, 14 déc., plus tard : *c'est important que tu doives te build un deck, poche au début, puis de mieux en mieux, puis fantasque rendu aux runs avancées*. Et : *ça doit commencer groundé, puis devenir éventuellement débile*. Son image : *ça commence EHM, ça finit Tape to Tape* (une référence de ton, rien à copier). Le ton suit la force : le lot de départ et les premières pochettes sont du vrai hockey (la sortie de zone, le tir sur réception), le fou (le Michigan, l'arbitre maison, les cartes de run) vient plus tard et se mérite. La courbe est voulue : un lot de départ faible (20 % d'arrêts sans carte jouable, mesuré) n'est pas un défaut à corriger, c'est le bas de la pente ; le haut se joue d'une run à l'autre (les pochettes dans la run, puis les familles de cartes que les trophées ouvrent, `docs/refonte-v35-paquet.md`).

## 2. Ce que le joueur ressent

Je bâtis un paquet, et je bâtis une équipe pour le jouer. Au match, je tiens une main ; ce que je pige vient de mon paquet et de rien d'autre. Une carte morte dans ma main me dit quelque chose : il me manque le joueur pour la jouer, ou j'ai trop de cartes de cette sorte. Quand tout s'aligne (le bon trio qui saute, deux cartes qui s'additionnent, une carte posée sur mon sniper depuis la première période), c'est mon paquet qui gagne le match, pas le hasard d'une offre.

## 3. Les règles du jeu

Écrites au complet, pas en diff des règles d'avant.

### 3.1 Tes joueurs

Tes joueurs sont tes Pokémon : ils ne sont pas des cartes et n'en donnent pas. Une carte du paquet qui demande un badge (un sniper, un passeur, un checker…) se joue **par un joueur de ce badge qui est sur la glace** à cet arrêt ; sans lui, elle est morte à cet arrêt. Jouée par un badge Or ou mieux, elle part forte (★). Changer ou monter un joueur change ce que ton paquet peut jouer.

### 3.2 Ton paquet

Vingt cartes au plus, tes maudites comprises. Il part du lot de départ (quatorze cartes générales, le même à chaque run) et se bâtit dans la run, par les pochettes. Les huit cartes de badge (Tir sur réception, Passe dans l'enclave, Aller dans le coin, L'ombre, Le tir bloqué, L'écran, Le policier, L'échappée) sortent des pochettes comme les autres ; rien n'entre au paquet que tu n'aies gardé.

### 3.3 La pige et la main

Tout ce que tu joues de ton paquet, tu l'as pigé. La pige sort du paquet ce qui n'est pas à la défausse ; quand le paquet est vide, la défausse est rebrassée. **Aucune garantie** : si rien dans ta main ne se joue à cet arrêt, c'est ton paquet.

**Tranché par JP (14 déc., carte de décision)** : la main est **gardée d'un arrêt à l'autre, comme à Pokémon**. Une carte pigée reste en main tant qu'elle n'est pas jouée ; seule une carte jouée va à la défausse. Les chiffres, posés à la mesure (§ 4) : la main part vide, deux cartes s'y ajoutent à chaque arrêt (`REGLE.PIGE`), **sans limite** (JP, 14 déc. : *en fait non, main infinie, c'est pas comme si on va dépasser* ; il avait d'abord pris « la pige s'arrête » à sept cartes sur la carte de décision, puis s'est ravisé). Mesuré sans limite : 7,3 cartes en main en moyenne à un arrêt, 16 au plus gros sur 40 matchs. L'éventail doit donc porter plus de sept cartes : il se resserre, puis glisse.

### 3.4 Les cartes de situation

Hors du paquet, jamais dans ta main : à chaque arrêt, le jeu t'offre d'office ce que la situation permet (jouer la mise en jeu, le temps d'arrêt, le filet désert, doubler un trio, laisser le coach). Elles sont **moins fortes** que les cartes pigées : une borne mesurée (§ 4), pas une intention.

### 3.5 Les cartes qui s'additionnent

- **Plusieurs cartes à un arrêt** : tu peux jouer plus d'une carte de ta main au même arrêt, et leurs effets s'additionnent. Ce qui les borne : **un budget par arrêt** (tranché par JP le 14 déc., sur carte de décision, contre « les jambes » et « deux cartes par arrêt ») : des points à dépenser à chaque arrêt, chaque carte a son prix, comme à Slay the Spire. JP, le même jour : *faut un prix, mais aussi effet sur jambes, si pertinent. Aussi, les jambes devraient être une ressource sur tout le match, genre fatigue, pas quelque chose qui remonte*. Donc : chaque carte a un prix au budget, et garde son coût en jambes quand il a du sens ; les jambes d'une unité deviennent une fatigue de match, qui descend et ne remonte pas d'elle-même (aujourd'hui elles remontent au banc et de 2 à chaque entracte, sur une échelle de 4). Son image : *les jambes, c'est genre l'endurance et points de vie en même temps, passe et tir attaques phys et mag* : les jambes paient tes cartes et encaissent celles de l'adversaire, et les axes d'un joueur (le tir, la passe) sont ses sortes d'attaque. **Ce qui fatigue** (tranché par JP le 14 déc., en réponse à la carte de décision) : *décisions, coups, temps de glace, c'est la ressource principale sur la glace*. Les trois usent les jambes : tes cartes et tes ordres, les coups de l'adversaire, et chaque présence. Rien ne remonte de soi. Et : *plus énergie basse, moins efficace et plus de chance de blessures* : l'effet est en pente tout le long de la barre, pas un seuil à zéro (le dé de blessure sous 70 de jambes existe déjà pour le joueur, `chanceDeBlessure` ; l'efficacité qui baisse avec les jambes de l'unité est à bâtir). Le budget de 3 et les prix selon le niveau (◆ et ◆◆ à 1, ◆◆◆ à 2, plus haut à 3) sont retenus de sa réponse *faut un prix*, sans qu'il ait dit les chiffres : à lui confirmer à la mesure. Restent à chiffrer et à mesurer : ce qu'une présence coûte sur 100, où finit un premier trio, ce qu'un coup enlève selon la robustesse, ce que rend une « potion ».
- **Les cartes posées sur un joueur** : une sorte de carte neuve qui s'attache à un de tes joueurs pour le match et y reste ; plusieurs s'additionnent sur le même joueur. Elle pèse quand il est sur la glace. La liste de ces cartes se présente à JP avant le code (aucune n'existe encore).

### 3.5 bis La logique de jeu de rôle (JP, 14 déc. : *fais que tout marche logiquement dans cette logique*)

Un premier jet, à faire juger par `/revue-design` et à poser à JP point par point avant le code. Rien n'en est bâti.

| Au jeu de rôle | Ici | Aujourd'hui dans le moteur |
|---|---|---|
| Le personnage, le Pokémon | Ton joueur, et l'unité où il joue | `S.U`, ses badges, ses axes sur 20 |
| Les points de vie et l'endurance | Les jambes de l'unité, sur 100, pour tout le match | `souffle`, sur 4, qui remonte au banc et à l'entracte : à refaire |
| L'attaque physique, l'attaque magique | Le tir, la passe (le jeu) : deux sortes d'attaque, chacune lue sur son axe | `axeDe(p, 'tir')`, `X.jeu` : déjà lus par les cartes de chance |
| La défense contre chacune | Le gardien contre le tir (ses arrêts) ; la défense de l'unité d'en face contre la passe | `X.vsG`, `chanceDe(jeu, défense)` : déjà là, à dire pareil partout |
| L'armure | La robustesse : ce qu'un coup t'enlève de jambes | lue par le coin et le policier seulement |
| Les coups qui blessent | Leurs cartes dures (le coin, le policier, le coup vicieux) t'enlèvent des jambes ; à zéro, l'unité est à bout | `aBout`, le dé de blessure : déjà là |
| Le mana du tour | Le budget de l'arrêt (3) ; chaque carte a son prix | à bâtir (tranche 3) |
| Les potions | Les rares cartes et adjoints qui rendent des jambes (le temps d'arrêt, le physio, les entraîneurs) | existent, deviennent précieux |
| Les types et les attaques signées | Les badges et leurs huit cartes : il faut le bon joueur pour la jouer, forte s'il est Or | livré à la tranche 1 |
| L'équipement | Les cartes posées sur un joueur (tranche 4) | à bâtir |

**La revue de l'agent `rogue-design` (14 déc.), ce qui accroche dans cette table :**

- **Deux « jambes » existent déjà.** `souffle` est la barre de l'unité (sur 4, pour le match) ; `p.energie` est celle du joueur, déjà sur 100, gardée d'un soir à l'autre, et c'est elle qui lance le dé de blessure sous 70. Mettre l'unité sur 100 donnerait deux barres du même nom : **tranché par JP le 14 déc., sur carte de décision : une seule barre.** Les jambes du match partent de celles de la saison : un trio fatigué commence plus bas, et ce qu'il perd ce soir le suit demain. `souffle` part ; la barre est celle des joueurs (`p.energie`), lue par unité.
- **« Les coups t'enlèvent des jambes » n'existe pas encore.** Les cartes dures font lancer l'autre moins ; la robustesse n'est qu'une lecture affichée. C'est à bâtir.
- **Presque aucune carte ne coûte de jambes aujourd'hui** (les huit cartes de badge, et une poignée) ; le reste du moteur est fait pour que rien ne baisse (`reposDe` annule la rotation, l'entracte rend 2, le temps d'arrêt 1, le physio 2).
- **Un premier chiffrage, à mesurer** : une présence coûte 3 par minute à un trio et 2 à une paire ; sans carte, le 1er trio finit le match à 46 sur 100, le 4e à 63, la 1re paire à 56. Une carte d'effort coûte 5, 8 ou 12 selon son prix ; un coup enlève 12 moins la moitié de la robustesse de l'unité ; le temps d'arrêt rend 8, le physio 15. À zéro l'unité est à bout (les règles d'aujourd'hui), personne ne tombe.
- **Le budget de 3 au prix du niveau inverse la pente** : le lot de départ, tout à 1 point, jouerait trois cartes par arrêt, et un paquet avancé plein de cartes à 3 points en jouerait une. **Tranché par JP le 14 déc., sur carte de décision : un budget de 2 points au départ, qui monte dans la run** (par l'étage, des cartes posées, l'arbre) ; prix 1 jusqu'à ◆◆◆, 2 au-delà. Les cartes de situation restent gratuites, une par arrêt.
- **Le robot ne joue qu'une carte par arrêt** : à refaire avant toute mesure.

Ce que cette logique exige des cartes : chacune dit sa sorte d'attaque ou de défense (tir, passe, corps, gardien), ce qu'elle coûte (prix au budget, jambes s'il y a lieu) et ce qu'elle enlève à l'autre (une chance contre son gardien, ou des jambes). Une carte qui ne rentre dans aucune case se relit une à une.

### 3.6 L'adversaire

Il ne bâtit pas : son paquet est bâti d'office selon ses joueurs (ses badges y mettent leur carte, comme avant le 13 déc.), et il joue par les mêmes règles que toi : il pige, sa main peut être morte.

### 3.7 L'écran

Ta main est au bas de l'écran. Trois directions à `docs/maquettes/v35-la-main.html` ; **JP a choisi A, l'éventail** (14 déc., carte de décision) : les cartes en arc qui se chevauchent, celle qu'on touche monte et ouvre sa fiche. Le code reproduit la maquette.

JP, le même jour : *Oublie pas que les cartes doivent être maintenant des vraies cartes style hockey*. Dans la main, chaque carte est la vraie face (`faceDeJeu`, la même qu'à Alignement › Paquet et à l'arrêt), jamais une vignette ni un bouton de texte.

## 4. Les chiffres

À mesurer en paires (mêmes clubs, mêmes dés, 200 matchs par carte) et en saisons (`BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`), avant et après chaque tranche. L'état d'avant (13 déc., tranche 2b) : 5,30 buts par match, les cartes 17,2 % des buts, 7,2 cartes jouées par club.

| Borne | Valeur |
|---|---|
| Part des buts venant des cartes | sous 35 % |
| Une carte de situation, en paires | sous la médiane des cartes pigées |
| Arrêts où ta main n'a rien de jouable, lot de départ | à mesurer ; à dire à JP avant de livrer |
| Force d'une saison du bâtisseur en bêta | ne monte pas de plus d'un écart-type |

### Mesuré le 14 déc. 2026 (tranche 1)

- **La saison** (`BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`) : 107,2 points (écart-type 24,7), 80 % en séries, 0 Coupe avant ; 109,3 points (22,6), 86 %, 1 Coupe après, la main sans limite (110,8 avec une main de sept au plus, essayée d'abord). Un dixième d'écart-type : dans la borne. La Coupe (4 à 12 sur 64) était déjà rouge avant, elle le reste.
- **La main**, 40 soirs de deux runs rejoués par le robot qui lit, les mêmes avant et après : 2,0 cartes en main avant, 7,3 après (16 au plus) ; aucun arrêt sans carte jouable à 12 % avant (avec la garantie et les cartes du club), **20 % après** ; le robot joue 8,2 cartes du paquet par match avant, 7,3 après. Les arrêts sans carte ne viennent pas d'une limite de main (essayé à sept cartes : 26 %) : le désavantage (94 % sans carte), l'avantage, le coup et « garder l'avance » n'ont presque aucune carte dans le lot de départ, qui est fait pour l'ouverture et la mi-période (8 % et 15 % sans carte). C'est le paquet à bâtir.
- **Une carte de situation contre une carte pigée**, en paires (202 soirs, mêmes dés ; le club joue toujours le coach, une carte de situation au hasard, ou une carte pigée au hasard) : situation +0,22 ± 0,41 but par match sur le coach, à 9,7 cartes par match ; pigée +0,57 ± 0,42, à 7,1 cartes. Par carte jouée, la pigée pèse environ trois fois et demie la carte de situation. L'écart entre les deux (0,35 ± 0,44) n'est pas encore séparé du bruit à 202 matchs : la direction est la bonne, la borne reste à prouver sur plus de matchs.
- **Pas remesuré** : la part des buts venant des cartes, et les cartes une à une en paires (l'outil du 13 déc. n'est pas au dépôt).

## 5. Les cas limites

- Une run en cours : son paquet (`R.paquet`) ne change pas ; elle perd seulement les cartes offertes par ses joueurs. Aucune clé de sauvegarde ne bouge.
- Un match à cartes gardé à un arrêt puis repris après la mise à jour : sa main reprend telle quelle (`check_reprise`).
- Le mode d'essai (le match à cartes hors d'une run) : mêmes règles ; sa collection reçoit les cartes de badge de ses pochettes.
- Une grosse main : aucune limite (tranché par JP, § 3.3) ; l'éventail se resserre puis glisse. Une maudite pigée reste en main tout le match.
- L'entraîneur des habiletés (la prochaine carte de badge part forte) : inchangé, il vaut pour une carte de badge du paquet.

## 6. Ce qu'il touche

`js/combat.js`, `js/collection.js`, `js/carte-jeu.js`, `js/arret.js`, `js/match-cartes.js`, `js/run-scenes.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_reprise.mjs`, `scripts/check_run.mjs`, `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`.

## 7. Ce qui part

Tranche 1 :

- La fonction cartesDuClub de js/combat.js : les cartes offertes par le trio et la paire qui sautent. (Sans accent grave ici : js/sim.js a une fonction du même nom, qui n'a rien à voir et qui reste ; le juge la prendrait pour celle-ci.)
- `DU_CLUB` : la limite de deux cartes de club par arrêt.
- `duClub` : la marque d'une carte offerte, et ses branches.
- `GARANTIE` : la carte jouable qui remplaçait la dernière pigée.
- L'usage « de ton club » : une carte de badge est une carte pigée. (`DU_BADGE` reste, et change de sens : c'est maintenant la liste des huit cartes de badge que les pochettes sortent.)
- La main défaussée à chaque arrêt (« pas de main gardée », A6) : le moteur garde la main dès cette tranche.
- `carte.forte` et `carte.por`, écrits sur la carte au paquet : la version forte se lit au porteur, à l'arrêt.

Tranche 2 (la main à l'écran) : la grille de l'arrêt et la feuille « Mon paquet » comme seul endroit où voir sa main. Chaque tranche a son extrait, que `check_refonte` juge : `docs/refonte-v35-main-1.md` pour la première.

## 8. Les réglages

`REGLE.PIGE` (1 depuis la passe de jouabilité du 14 déc., docs/refonte-v35-main-4.md ; 2 avant), la main de départ, la limite de main, le nombre de cartes par arrêt, `K_BASE` (la force d'une carte de situation). Aucun n'est posé avant la mesure.

## 9. Les critères d'acceptation

- Aucune carte ne s'offre à un arrêt sans avoir été pigée du paquet, sauf les cartes de situation (un juge dans `check_reprise` ou `check_cible`).
- Les huit cartes de badge sortent des pochettes (`check_sauvegardes`, `tirerLesCartes`).
- Les bornes du § 4, mesurées et écrites au journal.
- `check_refonte` vert sur ce devis à la tranche 1.

## Les tranches

1. **Tout se pige, la main se garde** : le moteur et les pochettes (§ 3.1 à 3.4, 3.6), mesuré avant et après. Pas d'écran neuf : la main gardée se voit dans la grille d'aujourd'hui. *Codée le 14 déc. 2026* (`docs/refonte-v35-main-1.md`).
2. **La main au bas** : l'écran en éventail, de vraies faces de carte. *Codée le 14 déc. 2026* (`docs/refonte-v35-main-2.md`).
3. **Plusieurs cartes à un arrêt**, en deux parts : **3a le budget** (*codée le 14 déc. 2026*, `docs/refonte-v35-main-3.md`), puis **3b les jambes** (une seule barre sur 100, qui ne remonte plus ; les coups qui en enlèvent ; le budget qui monte dans la run).
4. **Les cartes posées sur un joueur** : la liste à JP, puis le code.

Ensuite, le reste de `docs/refonte-v35-paquet.md` : Alignement › Lignes (à repenser : ce que ton alignement permet de jouer de ton paquet), Mon club › Classeur, les jambes sur 100, l'étage par quart, les trophées.

## Les questions qui restent

- Combien de cartes par arrêt, et si l'adversaire en joue plusieurs lui aussi.
- La liste des cartes posées sur un joueur, et combien un joueur en porte.
