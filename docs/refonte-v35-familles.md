# V35 · Les familles de cartes de la collection — le devis

11 déc. 2026. Sur le gabarit `docs/gabarits/devis.md`, à faire juger par `/revue-design` avant le code. Il prolonge `docs/refonte-v35-beta.md` (la saison bêta au match à cartes, ses quinze questions tranchées) et `docs/refonte-v35-regles.md` (parties 0, 4 et 5 : les cartes, les pochettes, l'atelier). Il ne vaut que pour la **bêta** : le Rogue actuel ne bouge pas (JP, 10 déc. 2026 : *une version beta à part du roguelike actuel*).

**Ce n'est pas une refonte, et on le dit en tête** (CLAUDE.md, « Rien à faire partir ? ») : la plupart des familles s'ajoutent à la collection qui existe (js/collection.js, 106 lignes) ; peu de choses partent (partie 7). Ce qui pourrait partir pour de vrai, c'est le choix de l'histoire du jour (`histoireDuJour`) dans la bêta, si JP prend le maître du jeu (partie 3.9), et la forme actuelle des deux pochettes de la collection (`POCHETTES`, `CHANCES_DU_BANC`, `ouvrirPochette`), récrites par famille. Le devis le dit à chaque endroit ; `check_refonte` ne mesure que la tranche qui fait partir quelque chose.

**Rien n'est tranché ici.** Chaque choix ouvert est à la partie « À poser à JP », avec ses options et son coût. Le texte du devis suit l'option recommandée, pour qu'on puisse le lire d'un trait ; une autre réponse le récrit à l'endroit dit.

---

## 1. Ce que JP a dit

- JP, 11 déc. 2026 : *Tu comprends que je veux des cartes de personnels, des cartes de joueur, des cartes d'adjoints et coach, et des cartes autres (stratégies, jeux, consommables, salaires, upgrades de cartes, etc.). Bref, quelque chose de similaires aux premières version du roguelike, mais mieux.*
- Juste avant : *il pourrait avoir des consommables pour le mettre sur IR, avec pourcentages, etc.* Tranché le même jour : **les trois sortes de pourcentage existent toutes, pour la variété** — la part du salaire libérée, la chance que ça passe, la chance qu'il revienne pour les séries. **Ces cartes se trouvent dans les pochettes du banc.**
- Puis : *Aussi les événements.* Et : *Les événements peuvent être des cartes qui sont pigées par le « dm » de la saison* — un maître du jeu, comme au jeu de rôle : la saison tient son propre paquet d'événements et y pige.
- **Le cap, en trois jeux** (JP, 11 déc. 2026) : *le mix Pokemon TCG, Balatro (briser règles) et Slay the Spire (catégories de cartes avec types d'effets différents autant pour ressources que pour façon d'appliquer)*.
  - **Pokémon TCG** : une collection qu'on ouvre en pochettes, des cartes qui évoluent (les montées), des ressources qu'on attache pour jouer.
  - **Balatro** : des cartes qui **brisent les règles** du hockey ou de la saison, des règles que le jeu tenait pour fixes. Elles se combinent, et c'est leur combinaison qui fait une run mémorable.
  - **Slay the Spire** : des **catégories** de cartes qui ne s'appliquent pas de la même façon. Certaines se jouent une fois, d'autres restent posées, d'autres s'épuisent. Certaines coûtent une ressource, d'autres en donnent. Chaque famille du devis dit donc sa ressource et sa façon de s'appliquer.
- Ce qui tient toujours :
  - 10 déc. : *quand on achète des packs, ça doit contenir joueurs, adjoints et cartes autres style Snap* ; *des packs normaux, achetables entre les matchs pour faire sa main : alignement, coachs et adjoints et autres cartes* (`docs/refonte-v35-regles.md`, partie 0).
  - 10 déc. : la boucle P0, *jouer, gagner des jetons, acheter des packs, espérer avoir qqchose de bon, monter son deck, gagner des bonus qui permettent d'avoir plus de cartes ou des meilleures*.
  - 9 déc. : *on garde la base actuelle du roguelike, on ajoute juste variété, sans briser ce qui existe déjà* ; *que chaque run soit mémorable, débloque des choses, amène du nouveau, sans surcharger*.
  - 27 nov. (V33) : *débloquer tranquillement joueurs et upgrades sans devenir plus fort qu'un excellent club normal*.
  - 24 oct. 2026 (V16) : *à la limite, possibilité d'avoir des cartes qui upgradent joueurs, coachs et assistants coachs, et quelques consommables, mais rares, pas genre le main gimmick* ; *on avait tellement tout compliqué que je veux ramener le jeu à son essence de cartes*.
  - 24 oct. 2026 (les dilemmes) : *Toutes ces choses doivent être vraies* ; *tous ces éléments doivent être liés à quelque chose qui arrive avant ou que ça cause dans la simulation*.

**Ce que « mais mieux » veut dire, lu dans l'histoire** (partie 1 bis) : on ne refait pas ce que JP a fait retirer, ou on le refait autrement, en disant comment.

---

## 1 bis. L'inventaire : ce qui a existé, ce qui existe

L'historique git du dépôt ne remonte qu'au 11 nov. 2026 (97 commits) : les fichiers partis avant (js/personnel.js, js/places.js, js/equipement.js, js/adjoints.js, js/cahier.js, js/dossiers.js, js/arcs.js) ne s'y lisent plus. L'inventaire vient de `docs/decisions.md` (cité par sa section), des devis `docs/refonte-v1*.md` et `v2*.md`, et du code d'aujourd'hui.

### A. Les premières versions (la v2 du 30 sept. 2026, puis V6 à V27)

| Famille d'avant | Ce que c'était, en nombres | Parti quand | Pourquoi (les mots ou la mesure) |
|---|---|---|---|
| **La v2 : 300 cartes** (« Les cartes de la v2 : les coachs », 30 sept.) | 16 patrons, 33 événements, 17 consommables, 5 contrats, 8 cartes de match, 18 cartes de saison ; une **couleur** de coach par carte, une **confiance** I-II-III allumée à 3, 6, 9 cartes jouées ; le Pack du coach (22 jetons) | fondue de V6 à V16 | JP, 10 oct. : *les cartes sont trop complexes, autant événements que le reste*. 124 événements sur 160 avaient la même forme (un bonus, un prix, deux canaux) ; on ne les distinguait plus, « on lisait sa liste » |
| **Les événements** (`js/banque.js`, `js/evenements-vie.js`) | 160, puis 40 tirables (V6, 10 oct.) | V10, tranche 5 (18 oct.) : remplacés par 19 dossiers | médiane **0,03 V** ; « douze fois plus de finition, plus de punitions » |
| **Les cartes de saison** (S54) | 18, un bonus payé par un malus, toutes « rares » | V10, tranche 4 : fondues au personnel | un bonus-malus de plus, même forme |
| **Le cahier des coachs** (`CAHIER`, js/cahier.js) | 44 cartes de duel, 4 par coach, une réponse à une intention | V13-2 (20 oct.) | JP : *the cards concept is good on paper, but not working well*. Mesuré : l'adjoint qui ne lit rien en tirait les trois quarts ; « un bonus qui se jouait tout seul, et une corvée pour qui la jouait à la main » |
| **Les places** (`PLACES_NEUVES`, js/places.js) | 30, trois par coach, un effet pour `duree` matchs, dans un moment | V16, tranche 4 (24 oct.) | JP : *les assistants coachs remplacent toutes les autres cartes de bonus* ; leurs idées sont devenues des pièces de banc |
| **L'équipement** (`EQUIPEMENT`, js/equipement.js) | 18 mutations d'un joueur, qui attendent un moment (`si`) | V16, tranche 4 | même décision ; 75 cartes parties avec les places, les clauses et le feu |
| **Le personnel** (`PERSONNEL`, js/personnel.js, V10-4) | 21 postes, un par rôle, deux par coach, trois neutres ; puis (V14) des cartes qui montent d'**échelon** en matchs (10, 25, 45, 70), pousser la force ou corriger le défaut, les **doublons** qui ouvrent des échelons ; (V14b) les échelons payés 30, 50, 80, 120 jetons ; (V16) la confiance, les protégés, `MAL_ASSORTI` ; (V20) le banc ouvert, l'embauche payante | V21 (29 oct.) | JP : *You didn't really redo the system, c'est le même hiring, même ui, presque mêmes cartes […] le système actuel marche pas.* Mesuré (V16-5a) : un adjoint pris au hasard aidait encore (+6 V par saison d'échelons achetés au hasard) ; la confiance, les échelons, les doublons, la couleur : des minuteries et des réserves que personne ne lisait |
| **Les adjoints** (js/adjoints.js, V13-3 à V26) | du coach (V13-3), puis 12 échanges un parmi trois (V21), la **main d'adjoints** (six, trois en poste, V21) avec **séjour** (12 matchs), **repos** (20), **salaire**, niveau | V27, tranche 5a (8 nov.) : fondus dans le **banc de cinq** | « 5 réserves, 9 familles de pièces, une dizaine de minuteries » ; un adjoint ne jouait que 12 soirs sur 32 |
| **Les contrats lourds** (`CONTRATS_MAUDITS`) et la masse salariale | 4 contrats (2 à 3 M$ d'espace, un prix certains soirs) + la taxe de luxe ; 37 cartes de masse salariale, dont **« Le blessé à long terme »** (V12-3a : *il touche un blessé, mais il parle d'argent : il va chez le proprio*) | V16-6 : la masse devient un dossier ; V25 C1 : les dossiers partent | « elle n'est pas une carte qui monte : c'est un choix du proprio » |
| **Les cartes rares** (V16-6) | 10 : 4 retouches d'édition (🖌 🪟 🔆 ✨), le stage du coach, la formation, 3 soins, l'échange d'un doublon ; la 2e carte d'un pack une fois sur quatre (`RARE_DU_PACK`) | V28, tranche 5 (11 nov.) | la banque part avec l'ancien Rogue ; « un inventaire d'avant s'efface au solde » ; le marché du quart monte une carte (`MONTER`) |
| **La boutique et ses packs** | 18 packs (d'équipe, d'année, de décennie, le trio, les étoiles, le Pack du coach, le Pack Personnel…), des **jalons** qui ouvrent les bons packs, deux **crans** par pack en médailles (V10) | V28 (11 nov.) ; js/packs.js de 381 à 128 lignes | « une sorte de pochette qui tire de meilleurs joueurs est de la force » ; le méta qui vend de la force est parti (V28-5a) |
| **Les enveloppes** (`docs/ecrans-rogue.md`, E4) | À faire en enveloppes : la voix, le sujet, la réplique ; l'ouverte en feuille par-dessus le Bureau | V12 (19 oct.), puis l'ancien Rogue le 11 nov. | JP : *je préfère quinze pages claires que cinq passages clairs* ; JP, 9 nov. : jamais une boîte de réception qu'on vide |
| **La main du deck** (20e, 40e, 60e matchs) | la recrue, le rôle, le ménage, le camp, l'atelier | V27, tranche 5b | de la force gratuite trois fois par saison (≈ 1 V chacune), à rebours de *bloquer le snowball* |
| **Les pouvoirs du coach** (V21) | un niveau 1 à 5, trois pouvoirs, deux talents, un bras droit | V27, tranche 5a | fondus dans le banc ; « aucun niveau » aux pièces |

**Les événements et leurs cousins**, de S56 à aujourd'hui (ajout de JP, 11 déc. : *Aussi les événements*) :

| Ce qui a existé | Nombres | Parti | Pourquoi |
|---|---|---|---|
| **Les situations** (S56 ; `SITUATIONS`, js/sim.js l. 2156) | 12, à quatre fenêtres (`JOURS_SITUATIONS` 10, 28, 46, 64) : un joueur **porté** du bas de l'effectif, un **pesé** du haut, toujours par deux (🔥 En feu, 📝 Année de contrat… ; 🌧️ La panne sèche, 🗞️ Son nom circule…) | **reste au 82-0** (js/bilan.js, js/repechage.js) ; jamais dans le Rogue d'aujourd'hui | l'idée de JP (*que ça change le vibe […] pas que ça boost ou chie l'équipe*) tient : c'est le seul événement qui ne change pas la force |
| **Les moments** (S66) : dilemmes, séquences, objectifs, factions, la route | 18 dilemmes (14 tirés de vraies histoires : la pieuvre de 1952, Malarchuk 1989…), à quatre journées fixes ; puis 99 ; les séquences (trois défaites, quatre victoires) ; quatre **factions** (proprio, vestiaire, partisans, médias) | dilemmes : 99 → 49 → 23 (24 oct.), puis V25 C1 ; factions : S72 (« PLUS DE FACTIONS ») ; route : V28 | « Les dilemmes sont vrais » (24 oct.) : 82 sur 99 ne lisaient aucun fait ; « la chorale, le sapin, la boisson du camp » ; les anecdotes posées sur un joueur nommé (« il choisissait la musique de l'autobus ») parties |
| **Les arcs** (13 oct.) | 15, en trois familles (l'équipe, un joueur nommé, un adversaire), un fait relu dans les feuilles, ±1,5 V | V25 C1 (6 nov.) | « une machine d'arcs vide depuis la V22 » |
| **La presse, les courriels** (js/vie-gm.js) | les entrevues, une question qui porte ses réponses (16 oct.) | V20 : plus rien n'en est tiré ; reste `EXPEDITEURS` (14 voix, js/vie-gm.js l. 22) | une source de plus à trancher chaque lundi |
| **Les dossiers** (js/dossiers.js, V10-5, V11-4) | 19, un fait du lundi, une voix, deux ou trois réponses | V25 C1 | trois chemins racontaient la saison ; il en reste un |
| **Les fils** (`filsDeSaison`, js/recit.js, 413 l.) | la course, le Cheechoo, la disette, le duo | **restent au 82-0** (au bilan) ; « la une » du Rogue est partie | — |
| **La boîte de nouvelles**, À faire, le fil du bureau | — | V34 (7 déc.) | JP : *une ligne s'il y a du neuf* ; jamais une boîte à vider. Un interdit d'avant **se redemande** (CLAUDE.md) |

### B. Ce qui existe aujourd'hui

| Famille d'aujourd'hui | Où | Nombres | Forme |
|---|---|---|---|
| **Les cartes de joueur** (le cartable) | js/cartable.js (171 l.), `cap82_cartable.joueurs` | toutes les saisons des données ; 5 éditions (`EDITIONS`, js/rarete.js : Base, Cadre, Hors-cadre, Or, Holo) ; 5 niveaux (js/niveaux.js : Soutien à ★ Phénomène) ; 3 doublons montent une édition jusqu'à l'Or (`FUSION`, l. 50) ; les galons gravés (`LEGENDES`, 8 sortes) | permanente ; dans la run, 17 imposés du cartable **à l'édition Base et à plein salaire** (`RUN.IMPOSES`, V32), 6 tours de repêchage, les portes, les pochettes, le ballottage |
| **Les coachs** | js/coachs.js (56 l. : 8 philosophies, `REGLES_DU_COACH`), js/coachs-reels.js (68 l. ; 1 392 coachs-saisons), `coachsDuCartable` | l'entraîneur tiré au loto, sa maîtrise ×0,9 à ×1,3, sa pièce de départ (`PIECE_DU_COACH`) | permanente au cartable ; un par run |
| **Les pièces de banc** | js/pieces.js (136 l.) | 9 pièces de badge (`PIECES`), 3 marches (+12 %, +37 %, +75 %), `CASES_DU_BANC` 5, `BORNE_DU_CANAL` ×3, `BANC_DES_SERIES` | pour la run ; aucun niveau ; d'où : le départ, le rival, l'élite, le marché (`PRIX_PIECE`) |
| **Les cartes de jeu du match** | js/combat.js (1 411 l.), `CARTES` (l. 70) | 39 cartes : 12 de badge et de club (le tir, la passe, l'échappée, le temps d'arrêt…), **13 de jeu sur glace** (sorte `jeu`) et **14 à conditions** (sorte `cond`), plus une douzaine de cartes de base et « Laisser le coach faire » | les 27 de jeu et à conditions se collectionnent (`A_COLLECTIONNER`) : 6 ◆, 10 ◆◆, 7 ◆◆◆, 3 ◆◆◆◆, 1 ◆◆◆◆◆ ; un niveau fixe par carte ; la version **forte** (★) n'existe que pour les cartes de badge (`forte`, Or et Platine) |
| **Les charges d'adjoint** | `ADJOINTS`, js/combat.js l. 115 | 8 adjoints (le vidéo, le préparateur, l'entraîneur des gardiens, de l'avantage, du désavantage, des mises en jeu, l'éclaireur, le temps d'arrêt) ; la ceinture du club `REGLE.CEINTURE` { vidéo 1, préparateur 2, gardiens 1 } | charges, dépensées pour de bon (tranché, question 7 de la bêta) |
| **La collection** | js/collection.js (106 l.), la part `jeu` de `cap82_cartable` | `COLLECTION` (40 jetons de départ, 2 exemplaires au paquet, 3 cartes par pochette, 2 charges, `PAQUET_MAX` 20) ; `LOT_DE_DEPART` (12 cartes) ; `CHANCES_DE_NIVEAU` 45 · 30 · 17 · 6 · 2 % ; `CHANCES_DU_BANC` (7 adjoints) | `{ cartes, adjoints, jetons, bonus, paquet }` |
| **Les pochettes** | js/packs.js (128 l.) ; `RUN.POCHETTES` (js/run.js l. 77) ; `POCHETTES` (js/collection.js l. 22) | de joueurs : le Bronze (14 jetons) et l'Époque (26), une de chaque par quart ; de la collection : de jeu (30), du banc (35), au bureau sans limite (tranché, question 8) | |
| **Les bonus** | `BONUS`, js/collection.js l. 26 | « Une carte de plus » (25), « Le coup de pouce » (40) | gagnés en jouant (tranché, question 15) ou achetés |
| **Les médailles et le Club** | js/rogue.js (329 l.) | 9 améliorations au Contrôle (`AMELIORATIONS`, l. 119), les philosophies, le prestige | entre deux runs ; **de la variété et du contrôle, jamais une force au-delà d'un excellent club** |
| **Les histoires** | js/histoires.js (522 l.), js/faits.js (260 l.), js/effets.js (100 l.) | 40 histoires, une voix d'`EXPEDITEURS`, un fait vrai, deux réponses en cartes de jeu ; `REPOS_HISTOIRE` 5 | une à la fois, rien n'attend |
| **Le soir d'un match à cartes** | `SOIRS`, js/combat.js l. 210 | 7 (deuxième match en deux soirs, leur substitut, des arbitres sévères, une glace molle, un match de rivalité, une foule en feu…), tiré de la graine du match | une situation de match, annoncée avant |
| **Les affiches et les portes** | js/run.js | 3 affiches par quart (2 pour un club poche) ; 3 joueurs tendus après un gros match gagné | |
| **Le plafond** | js/run.js | `RACHAT` 0,5 (l. 56), le vrai salaire au prorata (`prixDe`), la masse, le mort (`R.mort`) ; le moteur du 82-0 connaît déjà la **LTIR** (`plafondDe`, js/banque.js ; `ltir`, js/game.js l. 323-350) | « le plafond n'est jamais dépassé » |

### C. Ce que l'histoire enseigne (les règles du « mais mieux »)

1. **Une famille, une couche qu'elle est seule à toucher.** La v2 mettait 300 cartes sur les mêmes six canaux du moteur : elles se ressemblaient toutes. Ici, chaque famille a sa couche : le match (les jeux, les adjoints), le build (les stratégies), la saison (le personnel), l'argent (les salaires), le coup unique (les consommables), le récit (les événements). Deux familles ne poussent jamais le même levier.
2. **Aucune carte en forme « un bonus, un prix, deux canaux ».** Chaque carte nomme ce qu'elle fait : un joueur, un geste, un chiffre de la run (règles V35, partie 4 : *aucune carte ne dit « +10 % »*).
3. **Pas de minuterie.** Pas de séjour, de repos, d'échelon en matchs, de confiance qui monte : une carte est pour la run, pour un match, ou pour une fois.
4. **La collection donne de la variété, la run donne la force.** Ce qu'on garde d'une run à l'autre élargit les tirages ; la force se gagne dans la run et repart avec elle (V28-5a, V33).
5. **Peu de cartes en main à la fois** (V35-jeu : une main de quatre, une ceinture de trois, un événement par semaine au plus, aucune ligne permanente de plus à Ce soir).
6. **Une info, une maison ; pas d'inventaire.** Chaque carte vit là où elle agit (V12-3a, V16-6 : « Tes cartes » est parti parce que chaque carte avait sa maison).
7. **Un pourcentage vu d'avance pour ce qui se perd et pour ce qui peut rater** (règles V35, E7).
8. **Une famille n'entre que si son robot la joue** : `mesure_run`, en paires (V28-5b : les pochettes en médailles « pas faites, et pourquoi »).

---

## 2. Ce que le joueur ressent

- **Le fantasme** : « Mon cartable, c'est mon club au complet : mes joueurs, mon coach et son banc, mon physio, mes contrats, mes jeux. Chaque saison, j'y pige, j'ouvre des pochettes, et les dieux du hockey me pigent des tuiles. »
- **Le pic** :
  - au bureau, la pochette du banc qui sort **« Le retour de printemps » ◆◆◆◆** la semaine où ton meilleur défenseur se brise le pied : 100 % de son salaire libéré pour signer à la prochaine porte, et 60 % de chances de le revoir en séries ;
  - la carte pigée par le maître du jeu, retournée à Ce soir : une tuile (« La grippe dans le vestiaire ») ou une bonne nouvelle (« La ville s'emballe »), et la troisième réponse qui s'allume parce que ton physio est à ton bureau.
- **Le jour ordinaire reste rapide** : rien de neuf ne s'impose un soir sans nouvelle ; Ce soir tient dans ses trois touchers. Une carte de bureau ne se montre qu'à sa maison, quand elle peut servir.
- **La boucle nourrie** : le soir, un match ; la semaine, une pochette, une pige du maître du jeu ; le quart, le bilan, le marché, ce que le proprio ajoute à son paquet ; la saison, les séries (et ceux qui en reviennent) ; d'une run à l'autre, la collection qui s'élargit, jamais un club plus fort qu'un excellent club.

---

## 3. Les règles du jeu

### 3.0 Une collection, huit familles (neuf avec les événements)

Toutes les familles vivent dans **une seule collection**, `cap82_cartable` (la clé ne bouge pas) : les joueurs et les coachs là où ils sont déjà (`joueurs`, `coachs`), le reste dans la part `jeu` (`jeuDuCartable`, `garderLeJeu`), qui grandit de champs neufs relus avec tolérance (`relireLaCollection` : un champ absent s'ouvre vide, une carte inconnue s'ignore).

| Famille | Sa couche | Sa forme | Ses niveaux | D'où elle sort | Sa maison à l'écran (la bêta) | Au plafond |
|---|---|---|---|---|---|---|
| Joueurs | l'effectif | permanente au cartable ; pour la run | niveau (Soutien à ★ Phénomène) et édition (Base à Holo) | repêchage, portes, pochettes Bronze et Époque, ballottage | Alignement › Lignes | son salaire (`prixDe`) |
| Coach | le personnage | permanente ; un par run | niveau et maîtrise de l'entraîneur | le loto | Alignement › Banc | rien |
| Adjoints | le match à cartes | charges | à poser (question 16) | pochette du banc ; la ceinture du club | Alignement › Paquet | rien |
| Stratégies | le build | pour la run, sur le banc de cinq | aucun (V27) | départ, rival, élite, marché | Alignement › Banc | rien |
| Jeux | le match à cartes | permanentes ; au paquet | ◆ à ◆◆◆◆◆, et forte ★ | pochette de jeu ; lot de départ | Alignement › Paquet | rien |
| Personnel | la saison (l'infirmerie, l'argent, les voix) | pour la run, trois cases de bureau | ◆ à ◆◆◆ | pochette du bureau (question 7) | Mon club › Ton bureau | rien (question 14) |
| Consommables | une fois | une carte, un geste | ◆ à ◆◆◆◆◆ | pochette du banc (IR : tranché) | à la maison de sa cible | l'IR libère de l'espace |
| Salaires | l'argent | une carte, un contrat | ◆ à ◆◆◆ | pochette du bureau | Masse | c'est leur sujet |
| Montées | la carte d'une autre famille | une carte, une montée | — | marché du quart, doublons, pochettes | à la maison de la carte montée | rien |
| Événements | le récit | pigés par le maître du jeu ; quelques-uns en main | ◆ à ◆◆◆◆◆ (la borne `borneV` d'aujourd'hui) | le paquet de la saison ; tes choix ; la pochette de jeu | Ce soir, aux nouvelles ; la vue du quart | selon l'événement |

**Au cartable, entre deux runs** : l'Album du Club (`albumDuCartable`) prend une rangée de familles en tête (Joueurs, Coachs, Banc, Jeux, Bureau, Vécus) ; chaque famille, ses cartes, les plus belles d'abord, comme aujourd'hui. Rien ne s'y joue : l'Album se lit.

**Dans la run** : aucune scène « Inventaire ». Chaque carte se montre à sa maison, quand elle y peut quelque chose ; ailleurs, au plus une ligne qui y mène (la règle de V12-3a : « À la Masse › »).

### 3.1 Les joueurs

Ce qui existe reste, et c'est la famille qui sert de patron aux autres (le cartable, les éditions, les doublons, les galons).

- **En saison** : rien ne change (les imposés à l'édition Base, le repêchage, les portes, les pochettes, le plafond).
- **Au match à cartes** : un joueur apporte ses cartes de badge (`CARTE_DU_BADGE` : un Sniper Argent donne « Tir sur réception », Or et Platine la donnent forte) et rend jouables les cartes à conditions qui demandent son badge (« La chimie », « L'heure du 4e trio »). **Le neuf** : sa carte le dit, au verso, sous « Sur la glace » : « Au paquet : Tir sur réception ★ ; rend jouable La chimie ». Bâtir son club, c'est bâtir son paquet, et ça se lit sur la carte.
- **Les exemples** : Mike Bossy 1980-81 (Sniper Platine : « Tir sur réception » fort) ; Bob Gainey 1978-79 (deux sens : « L'ombre »).
- **Les pochettes** : le Bronze et l'Époque, telles quelles, en jetons de run, une de chaque par quart.

### 3.2 Le coach

- **L'entraîneur** reste une vraie carte de coach-saison (js/coachs-reels.js), tirée au loto, au cartable avec ses runs. Sa philosophie, sa règle (des jetons le soir où ton club joue son hockey), sa maîtrise sur sa pièce de départ.
- **Au match à cartes** : le coach est déjà « Laisser le coach faire » (la rotation). **Le neuf proposé** : sa philosophie colore cette carte de base — le Frelon pousse un peu plus le volume, la Tortue ferme un peu plus — dans la borne des cartes de base (`K_BASE`). À mesurer : « Laisser le coach faire » ne doit pas devenir la meilleure carte (règles V35, A11).
- **Pas de pochette de coach** : le loto suffit, et le Pack du coach est parti avec la boutique.

### 3.3 Les adjoints

Les huit d'aujourd'hui (`ADJOINTS`), des charges jouées à un arrêt de leur genre (le vidéo conteste leur but ; l'entraîneur de l'avantage, en avantage numérique). Tranché : jouées dans la run, elles sortent de la collection pour de bon, celles du club (la ceinture) d'abord.

- **Leur niveau** (question 16, recommandé : le niveau est le nombre de charges d'une carte) : un adjoint ◆ vient avec une charge, ◆◆ avec deux, ◆◆◆ avec trois. L'effet d'une charge ne change jamais : il reste lisible.
- **Les exemples** : « Le vidéo » ◆◆ (deux contestations) ; « L'éclaireur » ◆ (une) ; « L'entraîneur des gardiens » ◆◆◆ (trois).
- **D'où** : la pochette du banc, comme aujourd'hui (`CHANCES_DU_BANC`).
- **Mais mieux qu'à la V21-V26** : pas de main d'adjoints, pas de séjour ni de repos, pas de salaire ; un adjoint se joue, puis il est parti.

### 3.4 Les stratégies

**Recommandé (question 9) : les stratégies sont les pièces de banc, entrées à la collection.** Ce sont déjà les stratégies d'un club (« Les tireurs : compte tes snipers, tu lances plus »), mesurées et équilibrées (le build décide, V29). Elles restent pour la run, sur les cinq cases du banc, sans niveau (V27 : *aucun niveau* ; la marche vient du compte de tes badges).

- **Ce que la collection y ajoute, et rien de plus** : une pièce que tu as **vue** (posée sur ton banc une fois) entre à ton Album ; et des **pièces neuves** (au-delà des neuf de badge) entrent aux offres de la run quand tu les as collectionnées. C'est de la variété : à chaque offre, une parmi trois, dans un bassin plus large. Jamais une pièce plus forte : une pièce neuve se mesure (`mesure_run` : elle vit, elle n'est pas d'office).
- **Les exemples de pièces neuves** (à écrire et à mesurer ; elles comptent ce que le moteur lit déjà) : « Les vétérans » (compte tes joueurs de 32 ans et plus : ils prennent moins de punitions) ; « La relève » (compte tes Soutiens et tes Réguliers dans tes deux derniers trios : leurs tirs) ; « Le gardien numéro un » (compte les départs de suite de ton partant : son % d'arrêts). Chacune avec ses seuils et ses trois marches.
- **Au match à cartes** : les cinq pièces jouent aussi (tranché, question 2 de la bêta).
- **Ce qui est redemandé, et comment ce serait autrement** (CLAUDE.md, « Un interdit d'avant se redemande ») : un **plan de match d'un soir** (le plan du soir de S66, les systèmes de V7, le plan du duel de V17) est mort trois fois, « dominé » ou « dans le bruit ». Autrement : une seule carte de plan, jouée seulement à un gros match, qui répond à **leur carte d'ouverture** (l'intention devenue une carte, tranché, question 3 de la bêta) au lieu de pousser des canaux ; une carte, une réponse, vue d'avance.

### 3.5 Les jeux

Les cartes de jeu du match, telles qu'elles sont (JP, deux fois : les cartes restent telles quelles) : 13 de jeu sur glace, 14 à conditions, collectionnées ; les cartes de badge viennent des joueurs ; les cartes de base sont à tous.

- **Leur niveau** : ◆ à ◆◆◆◆◆, fixe par carte (« Le deux contre un » ◆, « Tout sur le rouge » ◆◆◆◆, « Le match parfait » ◆◆◆◆◆). **Le neuf** : la version **forte** ★ (qui existe pour les cartes de badge) s'ouvre aux cartes de jeu par une montée (3.8). Une carte ★ dit sa ligne forte, comme « Le tir bloqué » dit déjà la sienne.
- **Le paquet** : `PAQUET_MAX` 20, deux exemplaires au plus d'une même carte ; il se bâtit dans Alignement › Paquet (tranché, question 9).
- **D'où** : la pochette de jeu (trois cartes, `CHANCES_DE_NIVEAU`) ; le lot de départ ; « Une carte de plus » et « Le coup de pouce ».
- **Les exemples** : « La passe transversale » ◆◆ ; « Le dos au mur » ◆◆◆ ; « La chimie » ◆◆◆◆ (liée : un Sniper et un Passeur dans le trio).

### 3.6 Le personnel

**Ce qu'il est (question 6, recommandé)** : les gens du bureau, pas du banc. **Les voix qui te parlent déjà deviennent des cartes** : `EXPEDITEURS` (js/vie-gm.js) a déjà le physio, le directeur des finances, le service des communications, un agent de joueur, le préposé à l'équipement. Engagé, chacun **travaille la couche de la saison**, jamais les canaux du match (c'est le travail du banc) :

| Carte | Ce qu'elle fait (◆ · ◆◆ · ◆◆◆) | Sa couche |
|---|---|---|
| **Le physio** | une blessure de six matchs et plus dure 1 · 2 · 3 matchs de moins (jamais moins de la moitié ; jamais une commotion) | l'infirmerie |
| **Le directeur des finances** | celui qui sort par l'échange libère 55 · 60 · 65 % de son salaire au lieu de 50 (`RACHAT`) | le plafond |
| **Le service des communications** | ◆ : tu vois la carte du dessus du paquet du maître du jeu ; ◆◆ : ses tuiles de presse arrivent avec une troisième réponse ; ◆◆◆ : une fois par quart, tu remets sa carte du dessus sous le paquet | le récit |
| **Un agent de joueur** | le premier joueur signé à une porte, chaque quart, coûte 10 · 15 · 20 % de moins au plafond pour la saison | les portes |
| **Le préposé à l'équipement** | le lendemain d'un dos-à-dos, tes habillés perdent 1 · 2 · 3 de jambes de moins (`LIGUE.USURE_DOS_A_DOS`, de ton côté) | la cédule |

- **Sa forme** : pour la run, **trois cases de bureau** (`CASES_DU_BUREAU` 3), séparées des cinq du banc. Pas d'échelon gagné en matchs, pas de doublon qui monte, pas de salaire (question 14), pas de couleur : le niveau est celui de la carte, point.
- **Le lien avec les événements** : quand le maître du jeu pige une carte que **sa voix** annonce (le physio pour une blessure, les communications pour la presse), un membre du personnel engagé à ce poste ajoute **une troisième réponse**, la sienne. C'est sa vraie raison d'être là, et c'est ce qui le distingue du personnel de la V10 (un canal de plus, partout, tout le temps).
- **D'où, et comment il entre dans la run** : questions 7 et 8 (recommandé : une pochette du bureau ; la run t'en impose trois de ta collection, au hasard, comme les joueurs imposés, et le marché du quart en remplace un).
- **Mais mieux que la V10-V20** : cinq cartes au départ (pas 21 postes), trois cases (pas cinq postes à combler), aucune minuterie, aucune couche partagée avec le banc. Ce qui avait tué le personnel (une décision qui rendait même prise au hasard) se mesure dès la tranche : le robot **distrait** qui engage au hasard ne doit pas gagner plus de points qu'un bureau vide (`mesure_run`, en paires).

### 3.7 Les consommables

**Une carte, un geste, une fois.** Ils restent **rares** dans les pochettes (JP, 24 oct. : *quelques consommables, mais rares, pas genre le main gimmick*) : recommandé, une chance sur trois qu'une pochette du banc en donne un, à côté de ses deux charges (question 19).

#### Les cartes d'IR (la liste des blessés), trois sortes, tranché

Elles se jouent sur **un de tes blessés à long terme** (au moins `IR_MIN` matchs à faire, 10 par défaut, comme la LTIR de la LNH : dix matchs et vingt-quatre jours). Tant qu'il est sur la liste, une part de son salaire ne compte plus à ta masse : de l'espace pour signer à la prochaine porte ou à la prochaine pochette. Chaque sorte porte **ses trois chiffres**, dits d'avance en pourcentage (règles V35, E7 : *un pourcentage s'affiche pour ce qui peut se perdre et pour la chance qu'une tentative parte* ; question 10), et chacune en met un en avant :

| Sorte (ce qu'elle met en avant) | ◆ | ◆◆ | ◆◆◆ | ◆◆◆◆ | ◆◆◆◆◆ | Le prix |
|---|---|---|---|---|---|---|
| **La liste des blessés** (la part du salaire libérée ; ça passe à 100 % ; il revient dès qu'il est guéri) | 25 % | 40 % | 50 % | 65 % | 75 % | rien : la sûre |
| **Le deuxième avis** (la chance que ça passe ; libère 100 % ; il revient dès qu'il est guéri) | — | 40 % | 55 % | 70 % | 85 % | refusé, la carte part et rien n'est libéré (question 11) |
| **Le retour de printemps** (la chance qu'il revienne pour les séries ; libère 100 % ; ça passe à 100 %) | — | — | 40 % | 60 % | 80 % | il est assis **jusqu'à la fin de la saison**, même guéri avant ; raté, il ne revient pas de la run |

- **Le retour de printemps** : Tampa Bay, 2020-21, Nikita Kucherov sur la liste toute la saison, de retour pour les séries et la Coupe ; Vegas 2022-23, Mark Stone. La carte dit son vrai cas à son dos (la réplique écrite, pas un chiffre). Le dé du retour se jette **au dernier match de la saison**, devant toi, sur la face de la carte.
- **Le dé** : tiré de la graine de la run, de la clé de la carte et du joueur, au moment où on la joue (comme le pari d'une histoire, `hacherMise`). Fermer et rouvrir donne le même dé : *on reprend, on ne recommence pas*.
- **Sa maison** : la **Masse** (elle parle d'argent ; V12-3a, « Le blessé à long terme » allait déjà chez le proprio). À l'Alignement, sous le blessé qui peut y aller, une ligne y mène (« Sur la liste ? › La Masse »). La carte ne se montre que si un blessé y a droit.
- **Le retour en saison** (« La liste des blessés », « Le deuxième avis ») : guéri, il revient, et son salaire avec. **Si son retour te mettait au-dessus du plafond**, il attend sur la liste (et son espace reste libéré) jusqu'à ce qu'une sortie lui fasse de la place ; la Masse le dit en rouge. Le plafond n'est jamais dépassé (rogue.md).
- **En séries** (question 12, recommandé : comme la LNH) : le plafond ne compte plus ; celui qui revient joue.

#### Les autres consommables (exemples, à mesurer)

| Carte | Ce qu'elle fait | Sa maison | Niveaux |
|---|---|---|---|
| **Le vol nolisé** | ce soir de dos-à-dos, tes habillés ne paient pas l'usure de la veille | Ce soir, à la ligne du dos-à-dos | ◆ |
| **La relance du dépisteur** | une relance des portes, gratuite | les portes | ◆ |
| **Le huis clos** | annule une tuile du vestiaire que le maître du jeu vient de piger (elle part sous son paquet) | la scène de l'événement | ◆◆ |
| **Le quatrième nom** | au ballottage, un quatrième candidat | le ballottage | ◆ |
| **Le soin** (redemandé, question 17) | une blessure de six matchs et plus perd le tiers de ses matchs | l'infirmerie | ◆◆ |

### 3.8 Les montées (les « upgrades de cartes »)

**Le mot** (question 20) : « amélioration » est déjà pris (le Contrôle du Club, V33) et « upgrade » est banni (vocabulaire.md) ; recommandé : **une montée**, du verbe qui existe (« une carte à monter », le marché du quart). Une montée se joue sur une carte d'une autre famille, à la maison de cette carte, et la monte d'un cran :

| Montée | Sur | Ce qu'elle fait | Dans la run ou pour toujours (question 15) |
|---|---|---|---|
| **La retouche** | un joueur de ton effectif | +1 édition, donc ses badges (`monterAuMarche`, le même calcul) | la run (le cartable reste à l'édition gagnée par doublons) |
| **Le cahier annoté** | une carte de jeu de ta collection | elle devient forte ★ (sa ligne forte) | pour toujours, au plus une ★ par carte |
| **La formation** | un adjoint | +1 charge | jusqu'à ce qu'il soit joué |
| **La promotion** | un membre de ton personnel | +1 niveau (◆ → ◆◆), jusqu'à ◆◆◆ | la run |

- **D'où** : le marché du quart (la tuile « une carte à monter » à 20 jetons s'ouvre aux quatre familles, une par marché) ; **les doublons** (trois exemplaires d'une carte de jeu donnent sa ★, comme trois doublons montent une carte de joueur, `FUSION`) ; rarement, une pochette.
- **Les stratégies ne montent pas** (V27 : aucun niveau ; leur marche vient de tes badges).

### 3.9 Les événements, et le maître du jeu

#### Ce qu'est le maître du jeu

**Son nom à l'écran** (question 1, recommandé) : **les dieux du hockey**. L'expression existe en français comme en anglais (« les dieux du hockey étaient avec nous ») ; elle dit le hasard de la saison sans visage d'arbitre, et elle ne prend la place d'aucune voix d'`EXPEDITEURS`. « MJ » ou « maître du jeu » reste un mot du code et des docs.

**Sa voix, son visage** : ils n'ont **pas de voix à eux**. Leurs cartes sont **annoncées par les voix qui existent** (le physio dit la grippe, le proprio dit le contrat de télé, la ligue dit la suspension, l'analyste dit la ville qui s'emballe) — la règle des histoires (`sceneDe`, js/histoires.js) tient. Leur visage, c'est **le dos de leurs cartes** : un dos à eux, qu'on reconnaît dans les nouvelles de Ce soir avant de la retourner. Une voix nomme, les dieux pigent.

#### Son paquet, et ce qui le remplit

- **Au départ de la run, le paquet de la saison** (`MJ_PAQUET` 24 cartes) : les histoires d'aujourd'hui (les 40 de js/histoires.js, chacune avec son fait), les soirs du match à cartes (`SOIRS` : la foule en feu, les arbitres sévères, la glace molle…) et une poignée de cartes de la ligue (la cédule, la discipline). Une **saison thématique** (V35-jeu, plus tard) y mettrait les siennes.
- **Tes choix y ajoutent des cartes**, nommées, au moment où tu les fais (une conséquence qu'on voit entrer, comme une malédiction dans Slay the Spire, mais dans SON paquet) :

| Ton choix | La carte qui entre dans son paquet | Bonne ou tuile |
|---|---|---|
| Poser une affiche, et la gagner | « La revanche de [club battu] » : votre prochain match est un soir de rivalité | tuile, et une chance |
| Signer un joueur à une porte | « L'agent appelle » pour lui | tuile |
| Jouer « Le retour de printemps » | « Le retour », pigée au premier match des séries : le dé | selon le dé |
| Quatre victoires de suite | « La ville s'emballe » | bonne |
| Un bilan raté (un cœur perdu) | « Le proprio s'impatiente » | tuile |
| Un bilan tenu | une tuile de ton choix **sort** de son paquet | — |

- **Ce qui l'en retire** : une carte pigée part (elle a eu lieu) ; une carte pigée dont le fait n'est pas vrai retourne sous le paquet (la règle de JP, 24 oct. : *Toutes ces choses doivent être vraies*).

#### Quand il pige (question 3)

**Recommandé : au rythme d'aujourd'hui, plus deux moments qui comptent.** Il pige au matin, `REPOS_HISTOIRE` (5) matchs après sa dernière carte, comme l'histoire du jour ; il pige aussi **le premier soir d'un quart** et **le matin d'après un gros match**. La borne de V35-jeu tient : **une carte par semaine de cédule au plus**, jamais deux à trancher le même soir. Mesuré à poser : combien de pigées par saison (aujourd'hui, une histoire tous les cinq matchs environ, si un fait est vrai).

Pour un **match à cartes**, les dieux pigent aussi **le soir** du match (`SOIRS`) dans leur paquet, au lieu de la graine du match : un soir, c'est une carte des dieux.

#### Bonne nouvelle ou tuile, et ses niveaux

- Une carte des dieux est **bonne** (son bord vert : « La ville s'emballe », « Le retour ») ou une **tuile** (son bord rouge : « La grippe dans le vestiaire », « La suspension »). Le mot « tuile » est d'ici : « une tuile qui nous tombe dessus ».
- **Ses niveaux** sont la borne d'aujourd'hui (`NIVEAUX[k].borneV`, js/niveaux.js) : ◆ à ◆◆◆◆◆, ce qu'elle peut changer au plus. Elle change **la forme du match, pas sa force** (rogue.md), sauf ce que ses gestes font de vrai (des absents, des jambes, des jetons).
- **Une tuile a toujours une réponse qui l'adoucit**, et dit son chiffre d'avance : « La grippe : deux de tes joueurs manquent les deux prochains matchs. Les garder à la maison : un seul, trois matchs. »
- **Les vraies histoires de la LNH** que V35-jeu nomme (les oreillons de 2014, la panne du Garden de 1988, trop de joueurs à Boston en 1979, Roy laissé devant le filet en 1995) entrent comme cartes des dieux **si leur fait est vrai dans ta saison**, ou si leur effet se joue pour vrai dans la simulation (question 4 : une tuile de pur hasard, sans fait lu avant, est-elle permise si ce qu'elle cause est vrai ?).

#### Ce que tu vois d'avance (question 2)

**Recommandé : la composition, pas l'ordre.** À la vue du quart (là où le proprio, le rival, l'élite et tes affiches vivent déjà), une ligne : « Les dieux du hockey · 19 cartes · 12 bonnes · 7 tuiles · 3 de toi » ; la toucher montre les cartes **que tu y as mises** (tu sais ce que tu as semé), les autres face cachée. Le dessus du paquet se voit avec une carte (le service des communications ◆, ou un consommable).

#### Comment tes cartes répondent

1. **Ses deux réponses** : celles de l'histoire d'aujourd'hui (deux cartes de jeu ; la grammaire d'effet, `{ quand, canaux, adv, lui, duree, jetons, gestes, pari, suite }`, js/effets.js).
2. **Une troisième, la tienne**, quand une carte de ta collection **répond à sa sorte** : chaque carte des dieux porte une sorte (vestiaire, infirmerie, presse, argent, glace, rivalité), et chaque carte qui peut y répondre la nomme. Ton physio répond à l'infirmerie, tes communications à la presse, ton directeur des finances à l'argent ; « Le huis clos » annule une tuile du vestiaire. Une seule troisième réponse à la fois.
3. **Au match à cartes** : un soir pigé par les dieux (« Une foule en feu ») s'annonce avant le match, comme aujourd'hui ; tes cartes à conditions le lisent (« Devant ses partisans »).

#### Les événements qu'on joue, en main (question 5)

Recommandé : **quelques cartes d'événement se gardent et se jouent**, sorties de la pochette de jeu (rares) : tu ne choisis pas ce qui t'arrive, mais tu peux **glisser une carte dans le paquet des dieux** (« La soirée des anciens » : à ton prochain match à domicile, une foule en feu ; « Le défi lancé à la radio » : votre prochain match contre le rival est un soir de rivalité). Elle part sur le paquet ; ils la pigeront à leur rythme. Elle vit à la vue du quart, à côté de leur paquet ; aucune ligne permanente de plus à Ce soir.

#### Ce qui reste de l'histoire du jour

La bêta remplace `histoireDuJour` (js/run.js) par la pige des dieux (`pigeDesDieux`) ; le Rogue garde la sienne, telle quelle. Les 40 histoires, js/faits.js, la porte du jeu (`appliquerChoix`), la grammaire d'effet et la règle « rien n'attend » restent : une carte pigée et pas ouverte tombe quand le match part, comme aujourd'hui.

#### Les vécus

Une carte des dieux qui t'est arrivée se garde au cartable, **vécue** (son titre, la run, le joueur nommé, ta réponse), à l'Album, comme un galon : elle ne joue plus, elle raconte (V35-jeu : *une run dont on se souvient*). Question 21.

### 3.10 Les salaires

**Ce qu'ils sont (question 14, recommandé)** : des cartes de contrat, jouées à la **Masse**, une fois chacune, qui changent le plafond de ta run. Ni le personnel ni les adjoints n'ont de salaire (vocabulaire.md : *le banc ne se paie pas*).

| Carte | Ce qu'elle fait (◆ · ◆◆ · ◆◆◆) | Son prix |
|---|---|---|
| **Le salaire retenu** | à ta prochaine signature à une porte, le club battu garde 25 · 40 · 50 % du salaire de l'arrivant pour la saison (la LNH plafonne la retenue à 50 %) | rien : c'est la carte |
| **Le rachat** | ta prochaine sortie libère 70 · 85 · 100 % de son salaire au lieu de 50 | rien |
| **Le contrat de télé** | +2 · +3 · +4 M$ d'espace pour la saison | chaque dos-à-dos de la saison coûte 3 de jambes de plus à tes habillés (V16 : mesuré −0,3 V sur ses 15 soirs) |
| **Le contrat d'entrée** | un Soutien ou un Régulier que tu signes compte au plus bas de l'échelle (`ECHELLE`) | ◆ seulement |

- **D'où** : la pochette du bureau (question 7).
- **Mais mieux que les contrats lourds de la V10** : pas de malus caché « certains soirs » (un contrat dit son prix sur sa face, en jambes ou en rien) ; pas de masse salariale en 37 cartes : quatre contrats, chacun un geste sur un nombre que la Masse montre déjà.

### 3.11 Les pochettes

| Pochette | Ce qu'elle contient | Prix (jetons de run) | Combien |
|---|---|---|---|
| **Le Bronze**, **l'Époque** | des joueurs, telles qu'aujourd'hui | 14, 26 | une de chaque par quart |
| **De jeu** | 3 cartes de jeu ; rarement une carte d'événement à garder | 30 | au bureau, sans limite (tranché) |
| **Du banc** | 2 charges d'adjoint ; une fois sur trois, un consommable (dont les trois cartes d'IR, tranché) | 35 | au bureau, sans limite |
| **Du bureau** (neuve, question 7) | 1 membre du personnel ou 1 salaire, rarement une montée | 40 (à mesurer) | une par quart |

Les chances se lisent avant d'acheter (règles V35, P1). L'ouverture se fait au comptoir du Rogue (V31, « ce qu'on te tend, puis ton côté »).

---

## 4. Les chiffres

**L'IR, la part libérée.** `espace(t) = part × prixDe(S, p)` tant que `p` est sur la liste ; `masseDe(S)` la soustrait. *part* ∈ [0,25 ; 1]. Exemple fait à la main : un défenseur à 6,0 M$ sur « La liste des blessés » ◆◆◆ (50 %) libère 3,0 M$ ; sur « Le deuxième avis » ◆◆◆ passé, 6,0 M$ ; refusé (45 % des fois), rien, et la carte part.

**L'IR, ce que vaut « Le deuxième avis »** : en espérance, `P × 1,0` contre la part sûre de « La liste des blessés » au même niveau. ◆◆◆ : 0,55 contre 0,50 ; ◆◆◆◆ : 0,70 contre 0,65. Le risque paie un peu, jamais beaucoup : il se choisit pour le pic.

**L'IR, « Le retour de printemps »** : il coûte les matchs de saison où il aurait joué guéri. Exemple : blessé pour 12 matchs au 50e, il en aurait joué 20 ; la carte les lui retire tous, libère tout son salaire pendant 32 matchs, et le rend en séries 60 fois sur 100 (◆◆◆◆).

**La borne** (la seule qui compte) : le plafond mord (rogue.md : à 100 % de rachat, 46 % de runs qui explosaient). Une carte d'IR à 100 % est une petite fenêtre de rachat plein : `BETA=1 mesure_run` dira, en paires, si un robot qui la joue dès qu'il peut fait exploser plus de runs que la borne (15 à 35 % chez le malin) ; si oui, les ◆◆◆◆ et ◆◆◆◆◆ baissent avant de livrer.

**Le personnel** : chaque carte au niveau ◆◆◆, mesurée seule en paires sur 64 saisons, vaut au plus +2 points sur 82 (la moitié de ce que le gardien bien choisi vaut, 2,6 à 5,4) ; le bureau complet de trois ◆◆◆, au plus +5.

**Le paquet des dieux** : `MJ_PAQUET` 24 au départ ; au plus 6 cartes ajoutées par toi en une saison ; une pigée par semaine au plus (26 semaines de cédule, 82 matchs en 186 jours).

**Les pochettes** : le bâtisseur gagne environ 450 jetons par saison. Une pochette du bureau par quart (4 × 40 = 160) plus une de jeu par quart (120) mangent 280 jetons, plus de la moitié : `mesure_run` dira si le marché et les relances en souffrent.

---

## 5. Les cas limites

- **Le blessé sur la liste qui sort par l'échange** : la liste le suit ; son salaire sort comme d'habitude (la part `RACHAT` sur son salaire entier, pas sur la part libérée). La carte est dépensée.
- **Deux cartes d'IR sur le même joueur** : refusé ; une seule liste par joueur.
- **Un blessé qui guérit avant `IR_MIN`** (le physio raccourcit sa blessure sous 10 matchs) : la carte ne s'offre plus pour lui ; déjà jouée, elle tient.
- **« Le retour de printemps » et un club hors des séries** : le dé ne se jette pas ; la carte l'a dit d'avance (« si tu fais les séries »).
- **Le retour de printemps raté** : le joueur reste au cartable (rien ne se perd d'une run à l'autre), il est seulement fini pour la run.
- **Un ballottage pendant qu'il est sur la liste** : un prêt peut tenir sa case, comme pour tout blessé.
- **Une carte des dieux sans fait vrai** : elle retourne sous le paquet ; un paquet sans aucune carte vraie ne pige rien (comme aujourd'hui, une histoire sans fait).
- **Une carte des dieux qui nomme un joueur parti** : elle nomme au moment de la pige ; parti après, sa réponse tombe sans effet, et ça se dit (V25 : *rien ne se perd*).
- **Les séries** : les dieux ne pigent plus d'histoire, seulement les soirs des matchs à cartes et « Le retour ».
- **Le personnel en séries** : il travaille (le physio raccourcit une blessure de série).
- **Une collection d'avant** (la part `jeu` sans `personnel`, `consommables`, `salaires`, `vecus`) : relue vide pour ces familles, sans rien écrire (`check_sauvegardes`).
- **Une run bêta d'avant** : `VERSION_DE_LA_RUN` s'applique comme au Rogue.
- **La synchro** : rien de neuf, tout est dans `cap82_cartable` et `cap82_beta`, déjà suivis.
- **Hors ligne** : aucun fichier neuf de données ; un module neuf entre à `FICHIERS` (sw.js).
- **Le clavier** : une carte de bureau se joue d'un bouton, comme un geste de Ce soir ; un dé d'IR se lance à Entrée, comme le pari d'une histoire (1.0, « Les événements au dé »).

---

## 6. Ce qu'il touche

**Les fichiers.**

| Fichier | Ce qui change |
|---|---|
| `js/collection.js` | la forme de la part `jeu` (`personnel`, `consommables`, `salaires`, `vecus`, la ★ par carte) ; `relireLaCollection` ; les pochettes par famille (`ouvrirPochette`, `CHANCES_DU_BANC`, `POCHETTES`) |
| `js/bureau.js` (neuf, pur) | le personnel (`PERSONNEL_DU_BUREAU`), les consommables, les salaires, les montées : les définitions et ce qu'elles font à la run |
| `js/dieux.js` (neuf, pur) | le paquet des dieux (`paquetDesDieux`, `pigeDesDieux`, ce que tes choix y ajoutent) ; il lit `HISTOIRES` et `SOIRS`, il ne les copie pas |
| `js/run.js` | `R.ir`, `R.bureau`, `R.dieux` ; `masseDe` lit la liste ; `RACHAT` lu par `rachatDe(S)` ; les gestes `jouerLaCarte`, `mettreSurLaListe` ; la pige des dieux à la place de `histoireDuJour` dans la bêta |
| `js/run-scenes.js` | la Masse (la liste des blessés, les contrats), Mon club › Ton bureau, la vue du quart (le paquet des dieux), la scène d'une carte des dieux (le dos, la carte retournée, la troisième réponse), Alignement › Banc et Paquet |
| `js/run-jeu.js` | les gestes neufs |
| `js/combat.js` | la ★ des cartes de jeu (une ligne `fort` pour celles qui n'en ont pas) ; le soir pris des dieux (`soir` déjà une option de `creerMatch`) |
| `js/pieces.js` | les pièces neuves (question 9) |
| `js/cartable.js`, `js/club.js` | l'Album par famille ; les vécus |
| `js/vie-gm.js` | rien : les voix restent ; le personnel les lit |
| `scripts/check_collection.mjs` (neuf) ou `check_sauvegardes`, `check_run` (`BETA=1`), `mesure_run` (`BETA=1`), `scripts/lib/run_robot.mjs` (les robots qui engagent, ouvrent, jouent l'IR), `check_scene`, `essai_run` | les juges |
| `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`, `docs/decisions.md` | les règles, les mots (personnel, montée, les dieux du hockey, tuile, la liste des blessés, vécu), la décision |

**Les règles fermes.**

- *« Le plafond mord »* (rogue.md) : **tenue**, la liste des blessés la contourne d'une carte rare, mesurée. *« Le plafond n'est jamais dépassé »* : tenue (le retour attend).
- *« Le personnel : parti à la V21 »* (vocabulaire.md) : **défaite pour la bêta**, si JP dit oui à la question 6 ; récrite.
- *« Les événements ne sont plus des cartes »* (vocabulaire.md, « histoire ») : **défaite pour la bêta**, par JP le 11 déc.
- *« Une histoire vient au bureau »* et *« Rien n'attend »* (rogue.md) : tenues ; la pige change de main.
- *« Une réponse d'histoire change la forme du match, pas sa force »* : tenue pour les cartes des dieux ; les tuiles comprises.
- *« Les chances se disent en faces, jamais en pourcentage »* (1.0, « Les événements au dé ») contre *« un pourcentage pour ce qui peut se perdre et pour la chance qu'une tentative parte »* (règles V35, E7) et le mot de JP (*avec pourcentages*) : **à trancher** (question 10).
- *« La cédule repose, le temps soigne »* (rogue.md, le marché) : tenue, sauf si JP rouvre le soin (question 17).
- *« Aucun niveau »* aux pièces (V27) : tenue.
- *« Le méta ne vend pas de force »* (V28-5a, V33) : tenue ; la collection ouvre des tirages, la run donne la force.
- *Les cotes* : aucune carte ne montre une valeur du coffre ; une cote affichée vient de `js/ratings.js` (la cote sur 20).

**Les clés de sauvegarde** : aucune neuve, aucune ne bouge (`cap82_cartable`, `cap82_beta`, `cap82_run`, `cap82_rogue`).

---

## 7. Ce qui part

Peu de chose, et on le dit (en tête). **Ce n'est pas une refonte** : le jeu ajoutera nettement plus de lignes qu'il n'en retire.

- **Récrit, pas gardé** (tranche 1) : `POCHETTES`, `CHANCES_DU_BANC` et `ouvrirPochette` de js/collection.js, remplacés par une pochette par famille (`POCHETTES_DE_LA_COLLECTION`, `ouvrirLaPochette`) ; `COLLECTION.CHARGES_PAR_POCHETTE` va avec. Si JP veut que ce soit mesuré comme une refonte, `check_refonte` sur cette tranche.
- **Remplacé dans la bêta seulement** : `histoireDuJour` par `pigeDesDieux` (le Rogue la garde) ; `soirDeLaGraine` pour un match à cartes de la run (l'essai la garde tant qu'il vit ; il part à la tranche 3 de la bêta, tranché).
- **Parti du jeu** : la constante `RUN.RACHAT` lue en direct (cinq endroits de js/run.js) devient `rachatDe(S)`, qui lit le directeur des finances et « Le rachat ».

**Ce qui reste, et pourquoi.**

- **Le Rogue actuel, en entier** : JP l'a tranché (*une version beta à part*).
- **Les cartes du jeu, telles quelles** (JP, deux fois) ; la ★ s'ajoute, elle ne change pas une carte.
- **Le banc de cinq et ses pièces** : le build décide, mesuré sur 256 saisons ; les stratégies le sont.
- **Le cartable, les éditions, les doublons, les galons** : le patron de toute la collection.
- **Les 40 histoires, js/faits.js, la grammaire d'effet, `EXPEDITEURS`** : la matière des dieux et de leurs voix.
- **Les situations et les fils du 82-0** : le 82-0 est fait ; la bêta ne les prend pas (question 4 les nomme comme source possible des tuiles « portées » et « pesées »).

**Ce qui ne revient pas, et pourquoi** (nommé pour qu'on ne le refasse pas) : la confiance du coach et sa couleur (des minuteries) ; les échelons du personnel en matchs ; le séjour, le repos et le salaire d'un adjoint ; la main du deck aux 20e, 40e, 60e matchs ; les jalons qui ouvrent de meilleurs packs ; les packs en médailles ; les factions ; une boîte à vider.

Le test du zéro : rien du neuf ne répond ligne à ligne à l'ancien, puisque l'ancien est parti depuis des semaines ; le neuf se pose sur ce qui existe aujourd'hui (la collection, le cartable, les histoires, le plafond).

---

## 8. Les réglages

| Constante | Valeur | Plage sûre | Au-delà |
|---|---|---|---|
| `IR_MIN` (matchs à faire pour la liste) | 10 | 6 à 15 | sous 6, presque chaque blessé y va ; au-dessus de 15, la carte est morte (à mesurer : combien de blessés de 10 matchs et plus par saison chez toi) |
| les parts de « La liste des blessés » | 25 à 75 % | jusqu'à 75 % | 100 % sûr, c'est le rachat plein, qui faisait exploser 46 % des runs |
| les chances du « Deuxième avis » | 40 à 85 % | 30 à 90 % | à 100 %, c'est la carte sûre à plein prix |
| les chances du « Retour de printemps » | 40 à 80 % | 30 à 85 % | au-dessus, le blessé de mars devient une signature gratuite |
| `CASES_DU_BUREAU` | 3 | 2 à 4 | à 5, on refait le personnel de la V10 |
| `MJ_PAQUET` | 24 | 16 à 32 | sous 16, il repige les mêmes ; au-dessus, tes cartes semées ne sortent presque plus |
| la pige des dieux | 5 matchs, + l'ouverture d'un quart, + l'après-gros-match | une par semaine au plus | deux par semaine : une boîte à vider |
| la chance d'un consommable dans la pochette du banc | 1 sur 3 | 1 sur 4 à 1 sur 2 | toujours : le *main gimmick* |
| le prix de la pochette du bureau | 40 | 30 à 50 | à mesurer contre le marché |

---

## 9. Les critères d'acceptation

- [ ] Une collection d'avant se relit, sans rien écrire ; aucune clé neuve ; la part `jeu` ne change que par un geste — `check_sauvegardes`.
- [ ] Les trois cartes d'IR font ce que leur face dit : la part libérée à la masse tant qu'il est sur la liste ; le dé du « Deuxième avis » et du « Retour » le même à la reprise ; le plafond jamais dépassé, le retour qui attend ; en séries, celui qui revient joue — `BETA=1 check_run`.
- [ ] La liste des blessés ne fait pas exploser la run : le malin qui joue chaque carte d'IR dès qu'il peut reste dans la borne « ça explose » (15 à 35 %) — `BETA=1 GRAINES=64 FILS=3 node scripts/mesure_run.mjs`.
- [ ] Le personnel ne rend pas pris au hasard : le distrait qui engage au hasard ne fait pas plus de points qu'un bureau vide, en paires ; chaque carte ◆◆◆ seule au plus +2 points sur 82 — `BETA=1 mesure_run`.
- [ ] Les dieux du hockey : une carte pigée a son fait vrai, ou retourne sous le paquet ; une par semaine au plus ; la carte que tes choix y ajoutent y entre au moment du choix, et sort une fois pigée ; la même graine pige la même saison — `BETA=1 check_run`, `check_histoires`.
- [ ] Une tuile a une réponse qui l'adoucit et dit son chiffre ; chaque carte des dieux reste sous sa borne `borneV` — `check_effets`, `check_histoires`.
- [ ] La troisième réponse s'offre seulement quand une carte de ta collection répond à sa sorte — `BETA=1 check_run`.
- [ ] Une carte de bureau ne se montre qu'à sa maison ; aucune ligne permanente de plus à Ce soir ; la Masse et la vue du quart à 390 × 844, 820 × 1180, 1440 × 900, rien de coupé — `check_scene`.
- [ ] Le parcours : une pochette du banc ouverte, une carte d'IR jouée à la Masse, la page rechargée, la même liste ; une carte des dieux retournée et répondue — `BETA=1 essai_run`.
- [ ] Le Rogue ne bouge pas : à graine égale, les robots jouent la même saison — `check_pareil` (à la main), `check_run`, `mesure_run` sans `BETA`.
- [ ] Les mots : personnel, montée, les dieux du hockey, tuile, la liste des blessés, vécu — `check_lexique`, `check_clarte`.
- [ ] Aucun code mort, aucune copie (les histoires lues, pas copiées) — `check_mort`, `check_neuf`, `check_coquille`, `tout.mjs`.
- [ ] Pas une couche de peinture : **ne s'applique pas** (pas une refonte, en tête) ; seulement la tranche 1 si JP veut que la réécriture des pochettes se mesure — `check_refonte`.
- [ ] À juger par JP à l'essai : le frisson d'une carte d'IR (le dé du retour en séries), le dos des cartes des dieux, la troisième réponse de ton physio.

---

## Les tranches

Une petite PR chacune, dans l'ordre ; chacune nomme son juge. Aucune ne commence avant les réponses de JP qui la décident.

0. **Ce devis jugé** (`/revue-design`) et les questions posées à JP.
1. **La collection en familles** : la forme de la part `jeu` et sa relecture ; les pochettes récrites par famille ; l'Album par famille ; rien ne se joue encore. Juges : `check_sauvegardes`, `check_mort`, `check_scene` (l'Album), `tout.mjs`.
2. **Les cartes d'IR, dans la pochette du banc** (tranché : c'est la demande la plus précise de JP) : `R.ir`, `masseDe`, les trois sortes, le dé, le retour qui attend, la Masse ; les robots qui les jouent. Questions 10, 11, 12, 13, 19. Juges : `BETA=1 check_run`, `BETA=1 mesure_run`, `check_scene`, `BETA=1 essai_run`.
3. **Les salaires et la pochette du bureau** : les quatre contrats, `rachatDe`. Questions 7, 14. Juges : `BETA=1 check_run`, `BETA=1 mesure_run`.
4. **Le personnel** : les trois cases, les cinq cartes, Mon club › Ton bureau, les robots qui engagent. Questions 6, 7, 8. Juges : `BETA=1 mesure_run` (le distrait), `check_scene`.
5. **Les dieux du hockey** : leur paquet, leur pige, ce que tes choix y ajoutent, la troisième réponse, le soir d'un match à cartes, les vécus. Questions 1 à 5, 21. Juges : `BETA=1 check_run`, `check_histoires`, `check_effets`, `check_scene`, `BETA=1 essai_run`.
6. **Les montées** : la ★ des cartes de jeu, la retouche, la formation, la promotion ; le marché du quart à quatre familles ; les doublons. Questions 15, 16, 20. Juges : `check_sauvegardes`, `BETA=1 mesure_run`.
7. **Les stratégies** : les pièces vues à l'Album, les pièces neuves aux offres, mesurées. Question 9. Juges : `mesure_run` (chaque pièce vit, aucune d'office), `check_pouvoirs`.
8. **Les autres consommables** et, si JP le rouvre, le soin. Questions 17, 18. Puis les règles récrites (rogue.md, vocabulaire.md) et la décision. Juges : `check_lexique`, `check_clarte`, `check_meta`.

---

## Tranché par JP (11 déc. 2026)

Ses réponses font foi sur le reste du devis ; là où elles le contredisent, c'est le devis qui se réécrit avant la tranche.

- **Le maître du jeu** n'a pas de nom à l'écran : c'est le MJ du code (*jamais cité dans l'interface, juste en back end ; au pire, c'est le destin*). Ses cartes s'annoncent par les voix qui existent. **On ne voit rien de son paquet.** Il pige **une petite chance chaque soir** (pas au rythme fixe). Une carte de pur hasard est permise, au plus une sur quatre, et ce qu'elle cause se recompte.
- **Les événements qu'on joue** : *je les gagne, mais je choisis quand* — des cartes d'événement gagnées en jouant, gardées en main, jouées quand tu veux. **Les événements vécus ne se gardent pas** à l'Album.
- **Le personnel** : les gens du bureau, trois cases, des effets de saison et une troisième réponse aux événements de leur sorte ; **choisis dans ta collection au départ de la run**.
- **Le personnel et les contrats** sortent d'une **pochette « du bureau »**.
- **Les stratégies** : **les deux** — les pièces du banc à la collection, et des cartes de plan de match qui colorent tout un match.
- **Les salaires** : des cartes de contrat (le salaire retenu, le rachat, le contrat de télé, le contrat d'entrée).
- **Les montées** : **selon la montée** — certaines restent à la collection, d'autres durent la run (le devis dit laquelle, carte par carte).
- **Les adjoints** : le niveau est **la force de leur effet** (pas le nombre de charges).
- **Les chances à l'écran : en %** (la règle des faces de dé de la 1.0 est levée pour les cartes).
- **Les cartes d'IR** : « Le deuxième avis » refusé, la carte est perdue ; « La liste des blessés » monte jusqu'à **100 %** au plus haut niveau (à mesurer contre le rachat du 17 nov. avant de livrer : `BETA=1 mesure_run`) ; « Le retour de printemps » : comme la LNH, il joue les séries sans compter au plafond.
- **Le soin** revient : **un soin rare dans la pochette du banc** (jamais pour un « fini pour la run »).
- **Les consommables** : une carte sur trois de la pochette du banc.
- **La portée** : la bêta seulement ; le Rogue d'aujourd'hui ne lit pas les nouvelles familles.
- **Briser les règles, à la Balatro** : dans le sens de JP, ce sont des **exceptions de la vraie ligue** (*joueur en série compte pas sur la masse, etc.*), pas des règles inventées. Elles se trouvent **dans toutes les catégories de cartes**, pas dans une famille à part. Chaque famille brise les règles de son terrain : un contrat celles du plafond, le personnel celles du bureau, une carte de jeu celles du match…
- **Ce que « briser les règles » veut dire, en exemples** (JP, 11 déc. 2026) : *palette illégale, blesser un joueur adverse, sortir gardien super tôt, etc.* Ce sont des coups qui trichent avec les règles ou les défient : la tricherie (la palette trop courbée), la violence (le coup qui blesse un adversaire), l'audace tactique (le gardien retiré à dix minutes de la fin). À proposer, à mesurer et à poser à JP : chacune a son gain et son risque d'être prise, dit en % (la palette mesurée, c'est deux minutes ; le coup vu, c'est une suspension). Le gain et le risque se lisent dans le moteur, jamais en force cachée.
- **Les cartes qui brisent le jeu** (JP, 11 déc. 2026) : *cartes très rares peuvent briser le jeu, mais genre, ça devrait pas arriver avant run vraiment tardives, et être mixé avec le fait que les adversaires aussi commencent à être brisés*. Une carte très rare (une légende, une carte qui multiplie, une carte qui défait une règle ferme comme le plafond) **a le droit de dépasser les bornes**, mais :
  - **elle n'entre au tirage qu'après de nombreuses runs** : la progression du Club la déverrouille, jamais la première saison ;
  - **les adversaires montent avec elle** : à mesure que les runs avancent, les clubs de la ligue reçoivent eux aussi des cartes qui brisent (leur paquet, leurs plans, leurs exceptions), comme les mises de Balatro ou l'Ascension de Slay the Spire. Ta force de fin de carrière répond à une ligue qui triche aussi ;
  - **tranché ensuite** : **des paliers de difficulté** les déverrouillent, comme les mises de Balatro ou l'Ascension de Slay the Spire. Gagner une saison ouvre le palier suivant, et tu choisis ton palier au départ. Chaque palier rend la ligue plus brisée et ouvre des cartes plus brisées ;
  - **tranché ensuite** : **les cartes brisées des adversaires se lisent avant le match** (« Ce soir, ils jouent La palette de 93 »), et tes cartes peuvent y répondre (la mesure) ;
  - la banque des concepts : `docs/refonte-v35-cartes-concepts.md` (702 cartes, 40 combos, sans chiffres).
- **La ressource, à la Slay the Spire** : une ressource par soir. Une énergie abstraite *ça fitte pas* ; ce sont **des décisions**, celles **du coach** (au match) et celles **du DG** (au bureau). Chaque carte jouée coûte des décisions. Le nombre par soir et le partage entre le coach et le DG restent à proposer, chiffrés.
- **Reste à trancher** : le nom des « upgrades » (« une montée » ou « une retouche »).

## À poser à JP

Chaque question se suffit ; deux à quatre options, la recommandée en premier, chacune avec ce qu'elle coûte. Rien n'est tranché dans ce devis.

**Les dieux du hockey (le maître du jeu)**

1. **Le nom du maître du jeu à l'écran.** JP a dit « le dm de la saison » ; vocabulaire.md demande un mot d'ici.
   - **(a) « Les dieux du hockey »** *(recommandé : une expression que les partisans disent déjà, sans visage d'arbitre)*. Ça coûte : un pluriel à accorder partout (« les dieux pigent »).
   - **(b) « La Ligue »** : la voix `li` qui existe déjà. Ça coûte : la Ligue devient à la fois une voix qui annonce et celle qui pige ; on ne sait plus qui parle.
   - **(c) « Les fantômes du Forum »** : la légende montréalaise. Ça coûte : un nom d'un seul club dans une ligue de 32.

2. **Ce qu'on voit de son paquet.**
   - **(a) La composition (combien de bonnes, de tuiles, et les cartes que tu y as mises), pas l'ordre ; le dessus se voit avec une carte** *(recommandé)*. Ça coûte : une ligne et une vue de plus à la vue du quart.
   - **(b) Rien** : une surprise. Ça coûte : S66 l'avait dit, *une surprise qu'on ne voit jamais venir se subit*.
   - **(c) Le dessus toujours visible.** Ça coûte : plus aucune surprise, et le service des communications ne sert plus.

3. **Quand il pige.** Aujourd'hui, une histoire tous les cinq matchs (`REPOS_HISTOIRE`), si un fait est vrai.
   - **(a) Tous les cinq matchs, plus le premier soir d'un quart et le matin d'après un gros match ; une par semaine au plus** *(recommandé)*. Ça coûte : environ un tiers de piges de plus, à mesurer.
   - **(b) Selon une jauge** qui monte avec tes séquences, tes affiches et tes gros matchs. Ça coûte : une jauge de plus à l'écran, et les factions de S66 avaient été retirées.
   - **(c) Chaque soir, une petite chance.** Ça coûte : des semaines vides et des semaines chargées ; la borne d'une par semaine à tenir à la main.

4. **Une tuile de pur hasard.** JP, 24 oct. : *tous ces éléments doivent être liés à quelque chose qui arrive avant ou que ça cause dans la simulation*. Une tuile comme « Les oreillons » (2014) n'a pas de fait avant elle, mais ce qu'elle cause (deux absents) est vrai dans la feuille.
   - **(a) Permise si ce qu'elle cause se recompte dans les feuilles, et au plus une sur quatre dans son paquet** *(recommandé)*. Ça coûte : on défait en partie la règle « un fait par événement » ; le juge recompte l'effet au lieu du fait.
   - **(b) Non : chaque carte des dieux lit un fait vrai, comme aujourd'hui.** Ça coûte : pas d'oreillons, pas de panne du Garden ; les dieux ne pigent que des histoires.
   - **(c) Seulement les situations du 82-0** (un porté, un pesé, par deux) comme tuiles de hasard. Ça coûte : douze cartes, déjà mesurées, mais d'un autre mode.

5. **Les événements qu'on joue.**
   - **(a) Oui, rares, dans la pochette de jeu : tu les glisses dans le paquet des dieux** *(recommandé : tu sèmes, ils pigent)*. Ça coûte : une sorte de carte de plus dans la pochette de jeu.
   - **(b) Oui, joués directement sur ton prochain match** (ils posent son soir). Ça coûte : une carte de plus à jouer chaque soir, à Ce soir.
   - **(c) Non : seuls les dieux pigent.** Ça coûte : rien à faire de ses événements que d'y répondre.

**Le personnel**

6. **Ce qu'est le personnel.** Parti à la V21 (*le système actuel marche pas*), il revient à ta demande.
   - **(a) Les gens du bureau (le physio, le directeur des finances, les communications, un agent, le préposé), trois cases pour la run, des effets de saison seulement, et une troisième réponse aux événements de leur sorte** *(recommandé)*. Ça coûte : une rangée de plus à Mon club ; le vocabulaire se récrit.
   - **(b) Sur le banc de cinq, à côté des pièces.** Ça coûte : chaque case de personnel est une pièce de moins ; le build se dilue.
   - **(c) Pas de cartes : les voix restent des voix.** Ça coûte : on ne fait pas ce que tu demandes.

7. **D'où sort le personnel (et les salaires).**
   - **(a) Une troisième pochette de la collection, « du bureau » (personnel, salaires, rarement une montée), une par quart** *(recommandé)*. Ça coûte : 40 jetons de run de plus par quart, à mesurer contre le marché.
   - **(b) Dans la pochette du banc**, avec les adjoints et les consommables. Ça coûte : une pochette qui donne trop de sortes, et des chances plus minces pour chacune.
   - **(c) Au marché du quart seulement.** Ça coûte : quatre occasions par saison.

8. **Comment le personnel entre dans une run.**
   - **(a) Imposé : trois cartes tirées de ta collection au départ, comme les joueurs imposés ; le marché du quart en remplace un** *(recommandé ; V32 : moins de choix, plus de cartes imposées)*. Ça coûte : on ne choisit pas son physio.
   - **(b) Choisi au départ, un parmi trois par case.** Ça coûte : trois choix de plus avant le repêchage.
   - **(c) Vide au départ, engagé pendant la run** (pochettes, marché). Ça coûte : la première run n'a presque pas de bureau.

**Les stratégies**

9. **Ce que sont les stratégies.**
   - **(a) Les pièces de banc, entrées à la collection : une pièce vue va à l'Album, et des pièces neuves collectionnées entrent aux offres** *(recommandé : le build décide, déjà mesuré)*. Ça coûte : V28-5a avait écarté d'ouvrir des pièces au méta (39 % → 54 % d'offres au haut cadre : de la force) ; les pièces neuves doivent donc se mesurer une par une.
   - **(b) Un plan de match, une carte, jouée seulement aux gros matchs, en réponse à leur carte d'ouverture** (redemandé : le plan du soir, les systèmes et le plan du duel sont morts « dominés » ou « dans le bruit » ; cette fois une carte, une réponse, vue d'avance). Ça coûte : une famille de plus à mesurer contre leur carte d'ouverture.
   - **(c) Les cartes à conditions** (« des conditions et des stratégies », tes mots du 10 déc.), rangées sous ce nom. Ça coûte : rien de neuf, un nom de plus pour une famille qui existe.

**Les cartes d'IR et les consommables**

10. **Les pourcentages à l'écran.** Tu as dit *avec pourcentages* ; la règle de la 1.0 dit les chances d'un dé en faces (« Sur 4, 5 ou 6 »), jamais en %.
    - **(a) En pourcentages, partout où une carte peut rater ou se perdre** *(recommandé ; règles V35, E7)*. Ça coûte : la règle de la 1.0 se récrit, et les paris des histoires passent au % aussi, pour un seul langage.
    - **(b) En faces de dé** (« Ça passe sur 3, 4, 5 ou 6 »). Ça coûte : les chances se bornent aux sixièmes (17, 33, 50, 67, 83 %).

11. **« Le deuxième avis » refusé.**
    - **(a) La carte part, rien n'est libéré** *(recommandé : le risque se voit, et il ne coûte qu'une carte)*. Ça coûte : rien d'autre.
    - **(b) La carte revient à ta collection.** Ça coûte : un risque sans prix, qu'on retente.
    - **(c) Refusé, la ligue enquête : ses salaires comptent en entier jusqu'à la fin du quart, même au rachat.** Ça coûte : un vrai prix au plafond, qui peut finir une run.

12. **Le retour pour les séries, et le plafond.**
    - **(a) Comme la LNH : en séries, le plafond ne compte plus, il joue** *(recommandé ; Tampa 2021, Vegas 2023)*. Ça coûte : la carte la plus forte des trois, à mesurer.
    - **(b) Il revient seulement s'il entre sous le plafond.** Ça coûte : il faut garder de la place pour lui ; la carte devient un casse-tête de masse.

13. **La part la plus haute de « La liste des blessés ».**
    - **(a) 75 % au plus (◆◆◆◆◆) ; les 100 % restent aux cartes qui risquent** *(recommandé)*. Ça coûte : la carte sûre ne vide jamais tout.
    - **(b) 100 % au ◆◆◆◆◆.** Ça coûte : un rachat plein sans risque ; à 100 %, 46 % des runs explosaient (17 nov.).

14. **Ce que veut dire « salaires ».**
    - **(a) Des cartes de contrat jouées à la Masse (le salaire retenu, le rachat, le contrat de télé, le contrat d'entrée)** *(recommandé)*. Ça coûte : une famille de plus dans la pochette du bureau.
    - **(b) Le personnel et les adjoints ont un salaire au plafond**, comme le personnel d'un EHM. Ça coûte : on défait « le banc ne se paie pas » (V27) ; le plafond mord deux fois.
    - **(c) Les deux.**

15. **Une montée dure-t-elle ?**
    - **(a) La ★ d'une carte de jeu reste à ta collection ; la retouche d'un joueur et la promotion d'un membre du personnel durent la run** *(recommandé : la collection garde la variété, la run la force)*. Ça coûte : deux règles à expliquer.
    - **(b) Tout reste.** Ça coûte : un club plus fort de run en run, contre ta borne du 27 nov.
    - **(c) Tout dure la run.** Ça coûte : la ★ se regagne chaque run ; le doublon de carte de jeu sert moins.

16. **Le niveau d'un adjoint.**
    - **(a) Son nombre de charges (◆ une, ◆◆ deux, ◆◆◆ trois), le même effet** *(recommandé : lisible)*. Ça coûte : une pochette qui donne un adjoint ◆◆◆ vaut trois charges.
    - **(b) La force de son effet.** Ça coûte : chaque adjoint à mesurer trois fois.
    - **(c) Pas de niveau.**

17. **Le soin, redemandé.** Rogue.md : *la cédule repose, le temps soigne* (V30) ; les trois soins des cartes rares sont partis à la V28.
    - **(a) Non : la liste des blessés est le seul consommable d'infirmerie** *(recommandé : elle parle d'argent, pas de magie)*. Ça coûte : rien.
    - **(b) Un soin rare dans la pochette du banc** (une blessure de six matchs et plus perd le tiers de ses matchs). Ça coûte : on défait « le temps soigne » ; le physio et le soin se marchent dessus.

18. **Les nouvelles familles dans le Rogue actuel ?**
    - **(a) Bêta seulement, tant qu'elle se mesure** *(recommandé ; tu as dit : à part du Rogue actuel)*. Ça coûte : la collection a des cartes que le Rogue ignore.
    - **(b) Le Rogue les lit aussi** (l'IR et les salaires n'ont pas besoin du match à cartes). Ça coûte : `check_pareil` rougit ; les bornes du Rogue se remesurent.

19. **Combien de consommables dans la pochette du banc.**
    - **(a) Une fois sur trois, à côté des deux charges** *(recommandé ; tes mots : rares, pas le main gimmick)*. Ça coûte : une carte d'IR précise arrive rarement au bon moment.
    - **(b) Une fois sur deux.** Ça coûte : ils deviennent le gros de la pochette.
    - **(c) Une pochette à part, « l'infirmerie ».** Ça coûte : une pochette de plus, achetée exprès quand un joueur se blesse.

**Les mots, et ce qu'on garde**

20. **Le nom des « upgrades de cartes ».** « Amélioration » est déjà au Contrôle du Club (V33) ; « upgrade » est banni (vocabulaire.md).
    - **(a) « Une montée »** *(recommandé : le verbe qui existe, « une carte à monter »)*. Ça coûte : rien.
    - **(b) « Une retouche »** (le mot de l'atelier d'avant). Ça coûte : il nommait une seule sorte, l'édition d'un joueur.

21. **Les événements vécus se gardent-ils ?**
    - **(a) Oui, à l'Album, comme les galons : le titre, la run, le joueur, ta réponse** *(recommandé ; V35-jeu : une run dont on se souvient)*. Ça coûte : une page de plus à l'Album.
    - **(b) Non : ils restent dans la feuille de match et le récit de la saison.** Ça coûte : rien à feuilleter d'une run à l'autre.
