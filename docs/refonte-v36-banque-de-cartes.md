# V36 · La banque de cartes, épurée — le devis

Sur le gabarit `docs/gabarits/devis.md`. Pas une ligne de code du jeu : JP relit ce devis avant qu'on code. Il suit l'audit de la banque du 18 déc. 2026 et les sept décisions que JP a prises sur carte le même jour (partie 1). Les chiffres viennent du code de `main` au commit `c29f545f` (4.76.0) ou d'une mesure dont la méthode est dite ; ce qui n'est pas vérifié est marqué.

## 1. Ce que JP a dit

JP, 18 déc. 2026 : *revoir la database de cartes pour le rogue et faire que la loop soit plus le fun et logique*. Puis, sur carte, le même jour :

1. **La banque est épurée à 60 à 80 cartes distinctes** : une carte par effet vraiment différent ; les doublons et les cartes presque injouables partent.
2. **Chaque carte à sa vraie situation** : la mi-période seulement pour les cartes générales ; une carte d'avantage numérique se joue en avantage, une carte de fin de match en fin de match, une carte de tir de pénalité seulement s'il y en a un.
3. **Une carte, un jeu, et son texte le dit** : chaque texte est réécrit pour le seul jeu gardé ; quand le jeu gardé nuit au joueur, on change le jeu.
4. **Le tirage** : la pochette reste au hasard (pas de « une parmi trois »), mais la carte dit qui la porte chez toi, et les cartes deviennent plus pointues d'un quart à l'autre (les tranches 3 et 4 de `docs/refonte-v35-paquet.md`).
5. **La force ne passe pas d'une run à l'autre** : tout repart à zéro (les charges d'adjoint, les maudites, le compte des cartes qui grandissent).
6. **« Simuler » reste les soirs ordinaires** : le paquet joue aux gros matchs et aux séries ; le rythme d'une saison ne bouge pas.
7. **L'interface** : la carte se lit dans la main (un autre fil fait les maquettes) ; ce devis garantit seulement que chaque carte tient sur une face lisible — un nom court, une ligne d'effet chiffrée, sa cible, son prix, son moment.

Ce que l'audit reprochait, et que ce devis traite : des familles entières qui font la même chose ; 159 cartes sur 193 jouables à la mi-période ; des textes qui disent deux jeux quand un seul se joue ; deux cartes aux effets inversés ; seize adjoints sans code ; des cartes mortes par construction ; et des trous (le gardien d'en face, la fatigue, la rivalité, les séries, le désavantage dans le lot de départ).

## 1b. L'inventaire : la banque d'aujourd'hui

Compté par un script hors du dépôt qui importe `js/combat.js` (`CARTES`, `FAMILLE`, `usageDe`, `prixDe`, `ADJOINTS`) et lit `JEUX` dans le source.

**Les 193 cartes de `CARTES`** : 12 de badge ou de club (les huit de `DU_BADGE` et `mise`, `arret`, `reservoir`, `vol`), 79 de jeu, 100 à condition, 2 maudites ; 187 sortent des pochettes (`A_COLLECTIONNER`).

| | ◆ | ◆◆ | ◆◆◆ | ◆◆◆◆ | ◆◆◆◆◆ |
|---|---|---|---|---|---|
| Niveau | 35 | 80 | 56 | 17 | 5 |

- **Usage** (`usageDe`) : 98 pigées, 93 une fois par match, 2 maudites. **Prix** (`prixDe`) : 171 à un point, 22 à deux.
- **Famille** (`FAMILLE`, la couleur) : 71 attaque, 43 robustesse, 39 défense, 38 jeu, 2 maudites.
- **Moments** : 161 cartes ont trois moments ou plus (70 en ont trois, 53 quatre, 32 cinq, 6 six) ; 7 n'en ont qu'un. Par moment : mi-période 159, ouverture 81, zone adverse 71, fin serrée 63, après ton but 61, réponse 48, ta zone 42, coup 32, tenir la dernière minute 29, avantage 28, désavantage 22, prolongation 14, échappée 12, dernière minute 9.
- **Le jeu gardé** (le premier de `JEUX`, depuis le `slice(0, 1)` du 14 déc.) : 76 posent une chance, 65 font lancer l'adversaire moins, 48 te font lancer plus, 27 passent par la mesure (une tricherie ou un coup vu ou pas). Le seul jeu de 26 cartes est « ils lancent moins N minutes », celui de 26 autres « tu lances plus N minutes », et 34 cartes à condition rendent « une chance, plus dangereuse si… ».
- **Deux jeux** : 78 cartes en tendent deux dans `JEUX` et n'en jouent qu'un ; 41 d'entre elles disent encore « X, ou Y ».
- **Les textes** : 4 disent encore « souffle » (`gardtemps`, `relayeur`, `airrocheuses`, `decalage`) ; 147 noms font plus de 14 caractères, 46 tiennent en 14.
- **Les badges** : 35 cartes exigent un badge (`badges`), 38 nomment un métier qui les rend fortes (`metier`), 9 grandissent d'un match à l'autre (`grandit`), 9 sont des cartes de gardien.
- **Les adjoints** : 32 dans `ADJOINTS`, 15 ont leur code dans `construire` et sortent des pochettes (`CHANCES_DU_BANC`) ; 16 n'ont aucun code (le préparateur mental, le soigneur, le chronométreur, le boxeur, l'entraîneur des tirs, l'entraîneur des mises en échec, le gars des changements, le spécialiste des dégagements, l'adjoint de la sortie, le lecteur d'arbitres, l'entraîneur des défenseurs offensifs, le portier du cachot, l'adjoint du réchauffement, l'oreille du banc d'en face, l'ancien de la maison, le vieux chum) ; « Le temps d'arrêt » y est en double de la carte `arret`.

**Les arrêts, mesurés aujourd'hui** (hors du dépôt, sur le harnais de `scripts/check_cible.mjs` : deux runs bêta du malin, graines 7 et 11, leurs vingt premiers soirs rejoués au match à cartes, le robot qui joue au hasard `auHasard` ; 40 matchs) : 8,95 arrêts par match, **24 % sans carte jouable**, 3,9 cartes en main en moyenne. Le chiffre de 38 % du 14 déc. (`docs/refonte-v35-main-4.md`) venait du robot qui lit, avant la carte qui revient et le match réglé du 17 déc. : les deux mesures ne se comparent pas, d'où un juge à écrire (partie 9).

| Moment | Arrêts par match | Sans carte jouable |
|---|---|---|
| Ouverture | 2,73 | 18 % |
| Mi-période | 2,63 | 4 % |
| Avantage | 0,68 | 33 % |
| Après ton but | 0,55 | 41 % |
| Fin serrée (5 dernières minutes, écart d'un but au plus) | 0,45 | 28 % |
| Désavantage | 0,40 | 81 % |
| Réponse (après leur but) | 0,35 | 14 % |
| Zone adverse | 0,33 | 15 % |
| Ta zone | 0,28 | 45 % |
| Tenir la dernière minute | 0,20 | 50 % |
| Coup | 0,15 | 100 % |
| Dernière minute (un but de retard) | 0,15 | 67 % |
| Prolongation | 0,07 | 100 % |
| Échappée (ton échappée arrêtée) | 0 en 40 matchs | — |

Le moment « échappée » n'arrive qu'après une de tes chances seul devant le gardien arrêtée (`M.signaux.push({ type: 'echappee' })`, `jouerLaPose`) : en 40 matchs, jamais.

**Les constats de l'audit, vérifiés dans le code** :

- **Les effets inversés** : « Le coach des chiffres » promet de lire leurs chiffres en clair, mais son jeu ne fait que `X.plus` ; c'est « Trente-cinq sans défaite » qui pose `X.S.clair` sans le dire.
- **Dominées** : `relayeur` (◆◆, ton gardien dans sa bulle cinq minutes dès la 2e période) fait mieux que `parfait` (◆◆◆◆◆, la même bulle si personne n'a marqué) et que `muraille` (◆◆◆◆, quatre minutes après 15 arrêts).
- **Mortes par construction** : `michigan`, `vitesse`, `spinorama` cherchent un Manieur parmi les avants (`X.F.find(… 'manieur')`), un badge que seuls les défenseurs portent (`PROFILS.D`) ; `cinqmoscou` demande cinq joueurs nés en URSS sur la glace ; `gauchers` demande un gaucher à l'aile droite, 5,5 % des patineurs de toutes les saisons (2 047 sur 37 501).
- **Presque mortes depuis le match réglé** (17 déc. : plus d'arrêt en 3e à trois buts d'écart) : `oleole` (mener par trois), `unedulendemain` (quatre buts), `chapeaux` (un tour du chapeau à domicile).
- **Le jeu gardé nuit** : `degvitre` (après 2005, la vitre fait lancer l'adversaire ×1,15), `gardienbagar` (c'est ton plus dur qui se bat, pas ton gardien, et le banc se dégonfle à moins de 50 %), `citationfache` et `coachpique` (à moins de 50 %, le match s'ouvre contre toi).
- **Illogiques** : `cinqtrois` dit « cinq contre trois » et ne le vérifie jamais ; `retardement` retire le gardien pour une punition déjà appelée ; `troistrois` ne joue qu'en prolongation après 2015, selon l'année de ton entraîneur.
- **Les textes qui ne disent pas l'effet** : `hymne` (« ton premier trio commence en feu » ; le jeu : tout le club lance ×1,3 cinq minutes), `vestiairevisiteurs`, `chauffeur`, `mince`.

**Ce qui a déjà été essayé et retiré sur le sujet** (docs/decisions.md) : le second jeu d'une carte (14 déc. : *pas de cartes à double effet à choisir*) ; les cartes « offertes quand leur joueur saute » (14 déc., défait : tout se pige) ; la garantie d'une carte jouable (JP : *c'est dû au deck*) ; la banque de cartes d'avant la V28 (`js/banque.js` ne garde que `plafondDe`). Rien de ce devis ne les ramène.

## 2. Ce que le joueur ressent

**« J'ai gardé la bonne carte pour le bon moment. »** Une carte n'est plus un bonus qu'on joue à la mi-période faute de mieux : elle attend sa situation dans ta main, et quand elle arrive (la dernière minute à un but, leur but qui vient de rentrer, l'avantage numérique), tu sais pourquoi tu l'as prise.

- **Le pic** : la carte qu'on tient depuis la première période et qui sort à 59:00 ; la pochette qui montre une carte avec le nom de ton joueur dessus.
- **Le jour ordinaire** : rien ne change au rythme (JP, 6) ; une pochette s'ouvre et chaque carte dit en une ligne ce qu'elle fait et qui la porte chez toi.
- **La boucle nourrie** : le soir (le moment arrive ou non), la saison (les cartes plus pointues d'un quart à l'autre), la run (elle repart de zéro ; la variété vient des exploits, partie 3.6).

## 3. Les règles du jeu

### 3.1 La banque

La banque compte **69 cartes** : 66 gardées de `CARTES`, 3 neuves. Chaque carte a, écrits dans `CARTES` : son nom (14 caractères au plus, sauf « Tir de pénalité »), sa famille (`FAMILLE`), son **étage** (`etage` : générale, de club, pointue — la règle de `docs/refonte-v35-paquet.md` § 3.2), son niveau, son **usage** (`usage` : pigée, une fois, maudite ; écrit, plus lu dans deux listes), son **moment** (`moments`), sa **cible**, **qui la porte** (`badges` exigés, `metier` qui la rend forte, ou `qui` pour un porteur sans badge : le capitaine, le gardien, un ouvrier, les Européens, les vétérans, un joueur des années 1970, ton 3e ou 4e trio), et **une seule ligne d'effet** (`texte`), chiffrée avec les vraies valeurs du code.

Toutes les chances posées par une carte de jeu sont aussi multipliées par `REGLE.Q_JEU` (1,1) et, si son métier est porté, par 1 + `REGLE.METIER` (0,08) par palier : la face donne le chiffre de la carte, la fiche donne le total.

### 3.2 Le moment vrai

1. **La mi-période est aux cartes générales** (l'étage générale, et S'installer, la carte du club) : le pain du hockey, le jeu qu'un club joue n'importe quand. Une carte de club ou pointue n'y est jamais offerte, sauf par un moment que la mi-période fond (`fondus` : un avantage, une mise en jeu, un but qui tombe à 10:00 s'y fondent déjà).
2. **Une autre carte a une seule situation de hockey**, écrite par un ou deux genres d'arrêt qui disent la même chose : « fin de match, de l'arrière » (`finserree-` et `derniere`), « tenir l'avance » (`finserree+` et `garder`). Une seule exception : le policier se bat à l'ouverture ou après un coup (`ouverture`, `coup`), les deux moments où les vrais se battent.
3. **La condition d'une carte dit où elle se joue, plus combien elle vaut.** Quand elle est fausse, la carte n'est pas offerte et dit pourquoi (le `{ raison }` que `butasirene` rend déjà) ; elle ne joue plus « à peine plus » ni « une chance ordinaire ». C'est ce qui tue le gros des doublons : à son moment vrai, la condition de la plupart était déjà vraie (après leur but, « ils ont marqué le dernier but » l'est toujours).
4. **Une carte, un jeu** : `JEUX` rend une seule option par carte ; le `slice(0, 1)` de `optionsDeJeu` part. Le jeu gardé est le premier, sauf pour quatre cartes (§ 3.3) : trois dont le second jeu est celui qui porte le nom de la carte ou le seul qui vaille (`deuxun`, `pointe`, `relais`), et le décalage, qui prend le jeu de l'air des Rocheuses (le sien disait « sans souffle »).
5. **Le texte est le jeu** : il dit le chiffre que le moteur joue, la cible, la durée, et rien d'autre. « Souffle » part des quatre textes qui le portent ; « ou » ne sépare plus deux jeux.

### 3.3 La table des cartes gardées

Une table par moment vrai. **Niveau** : celui que la carte garde ; entre parenthèses, celui d'aujourd'hui quand il change. **Usage** : P pigée, 1× une fois par match ; la règle est simple et écrite sur la carte : ◆◆◆ et plus, une fois ; plus l'échappée, Les chiffres et les cartes du club (le vol, le réservoir, le temps d'arrêt). **Prix** au budget de l'arrêt (`prixDe` : 2 points à ◆◆◆◆ et plus). **Étage** : G générale, C de club, P pointue, — carte du club (hors pochette). **Cible** : un joueur, ton unité (trio ou paire), tout ton club, eux. Les valeurs sont celles de `JEUX` et de `optionDeCarte` aujourd'hui, sauf celles marquées « réglage » (partie 8). « Absorbe » nomme les clés de `CARTES` qui partent dans celle-là.

**La mi-période (générales) — 10**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Deux contre un (`deuxun`) | att | G | ◆ | P | 1 | joueur | Passeur (★) | Passe à ton meilleur tireur : chance ×1,9 · part 50 % à cotes égales — jeu changé : la passe, le nom de la carte | `transversale`, `derriere`, `aveugle`, `passdos`, `tictactoe` | Le jeu qu'on apprend au pee-wee : attirer le défenseur, passer. |
| 2 | Entrer en zone (`entree`) | att | G | ◆ | P | 1 | joueur | le meilleur Jeu du trio | Il porte la rondelle : chance ×1,6 · part 50 % à cotes égales · −8 jambes | `uncontreun` | Porter la rondelle plutôt que la lancer au fond. |
| 3 | La sortie (`sortie`) | att | G | ◆ | P | 1 | joueur | Manieur de rondelle (★) | La longue passe : ton tireur part seul, chance ×2,1 · part 35 % à cotes égales | `passerouge`, `deuxlignes`, `remise`, `passbande`, `rabattue`, `lob` | La passe du défenseur qui lance l'échappée ; forte dans ta zone (phase). |
| 4 | La pointe (`pointe`) | att | G | ◆ | P | 1 | joueur | Offensif (★) | Feinte du tir et passe à l'enclave : chance ×1,8 · part 45 % à cotes égales — jeu changé : le premier (×0,9) ne valait rien | `feintetir`, `montee`, `deuxvag`, `tirpatins` | Le défenseur offensif qui fait coucher le leur. |
| 5 | Le relais (`relais`) | jeu | G | ◆ | P | 1 | ton unité | Passeur (★) | Ton trio s'installe : tes tirs ×1,12 · 3 min — jeu changé : l'installation | `egal`, `fraiches`, `achandail`, `entrevueentracte` | Garder la rondelle en zone : la seule « tu lances plus » générale. |
| 6 | L'échec avant (`echecavant`) | rob | G | ◆ (◆◆) | P | 1 | ton unité | Plombier (★) | Jouer l'homme : leurs tirs ×0,86 · 3 min · −8 jambes | `proteger`, `jeubande`, `coincer`, `harponnage`, `durs` | La seule « ils lancent moins » générale : la pression en zone adverse. |
| 7 | Contre-attaque (`contre`) | att | G | ◆◆ (◆◆◆) | P | 1 | joueur | Plombier (★) | À trois : chance ×1,7 · part 70 % · −8 jambes au trio | `surnombre`, `changvol`, `contrebloc` | Le trois contre deux, payé en jambes. |
| 8 | Le plombier (`plombier`) | rob | G | ◆ | P | 1 | ton unité | ton 3e ou ton 4e trio (tu choisis qui saute) | Ton 3e ou 4e trio saute : tes tirs ×1,18 · 2 min · −8 jambes | `quatrieme`, `trioplombiers`, `mangerbande`, `porteurdeau` | La carte des ouvriers (JP, 14 déc. : *booster les joueurs moins talentueux*). |
| 9 | Quatre trios (`quatretrios`) | jeu | G | ◆◆ (◆◆◆) | P | 1 | tout ton club | tes quatre trios à 60 jambes ou plus | Tes tirs ×1,16 · 4 min (×1,30 en 3e) | `troisiemepaire`, `vieuxdelavieille`, `changdegag` | Rouler quatre trios paie quand on a ménagé ses jambes. |
| 10 | S'installer (`mise`) | jeu | — | — | P | 1 | joueur | ton club | Une chance au meilleur tireur du trio : ×1,3 · part 65 % · −8 jambes | — | Carte du club, chaque match. |

**L'ouverture d'une période — 17** (dont `coin` et `policier`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 11 | Le tableau (`premiere`) | jeu | G | ◆◆ | P | 1 | joueur | Passeur | Le jeu dessiné à l'entracte : chance ×1,8 · part 80 % | `cahier`, `mince` | Le seul jeu préparé : à l'ouverture, sa condition (la première carte de la période) est vraie. |
| 12 | Dans le coin (`coin`) | rob | C | badge | P | 1 | ton unité | Plombier, Power forward, Physique | Il va chercher une mineure : sifflet 40 %, il écope une fois sur quatre (★ une sur huit) · −8 jambes | `jeurobuste`, `plonger`, `deuxarbitres`, `arbitrerecrue` | Gagner le premier coin du match. |
| 13 | Le policier (`policier`) | rob | C | badge | P | 1 | tout ton club | Bagarreur, Physique, Power forward | Il jette les gants · gagnée : +4 jambes à ton banc, leurs tirs ×0,85 · 3 min · −8 jambes à son unité — aussi au moment « coup » | `instigateur`, `messagerech`, `gardienbagar`, `citationfache`, `coachpique` | Le message à la première mise en jeu, ou la réponse au coup. |
| 14 | Club complet (`chacunmetier`) | jeu | C | ◆◆◆◆ | 1× | 2 | tout ton club | tes badges différents, Argent ou mieux | Huit badges différents en uniforme : tes tirs ×1,15, leurs tirs ×0,90 · 4 min — jeu simplifié : la marche du milieu | — | Récompense le club varié (JP, 14 déc.). |
| 15 | Les chiffres (`coachchiffres`) | jeu | C | ◆◆ (◆◆◆) | 1× | 1 | eux | ton entraîneur | Leurs cotes en clair jusqu'à la fin du match — bogue corrigé : c'est elle qui pose `S.clair` | `trentecinq` (son `S.clair`) | Le dépisteur avant le match ; la carte du brouillard (§ 3.9 de la V35). |
| 16 | L'hymne (`hymne`) | jeu | C | ◆◆ (◆) | P | 1 | tout ton club | tes partisans (à domicile, en 1re) | À domicile, en 1re : tes tirs ×1,3 · 5 min ; l'élan +15 | `partisans`, `invasion` | La foule qui chante l'hymne ; le texte dit enfin l'effet. |
| 17 | Le décalage (`decalage`) | def | C | ◆◆ | P | 1 | eux | ta ville (2 fuseaux d'écart ou plus, à domicile, en 1re) | Leurs joueurs −6 jambes, leurs tirs ×0,88 · 4 min — jeu changé : celui de `airrocheuses` | `airrocheuses`, `chauffeur`, `vestiairevisiteurs` | Le club qui a traversé le continent ; la carte qui use leurs jambes. |
| 18 | La bataille (`bataille`) | att | C | ◆◆◆ | 1× | 1 | tout ton club | ta province ou ton État | Contre un club de ta province : tes tirs ×1,18, les leurs ×1,08 · 4 min | — | La bataille du Québec : le match s'ouvre des deux côtés. |
| 19 | Les capitaines (`duelcapitaines`) | att | C | ◆◆◆ | 1× | 1 | joueur | ton capitaine (le C) | Ton capitaine contre le leur : chance ×1,7 · part 50 % à cotes égales | — | La seule carte du C qui se joue en début de période. |
| 20 | Gloria (`gloria`) | jeu | P | ◆◆◆ | 1× | 1 | tout ton club | ta suite de victoires | Tes tirs ×(1 + 0,04 par victoire de suite, 10 au plus) · 5 min ; l'élan +15 | `trentecinq`, `longueroute`, `longueserie`, `dixprolong` | La chanson des Blues de 2019 ; la carte qui grandit dans la run. |
| 21 | La palette (`palette93`) | att | P | ◆◆◆◆ | 1× | 2 | ton unité | Sniper (le meilleur tireur) | Son trio : tes tirs ×1,20 jusqu'à la fin · vu 25 % : mineure à toi, le gain tombe | — | La palette trop courbée : tricher tout le match. |
| 22 | Les jambières (`jambieres`) | def | P | ◆◆◆◆ (◆◆◆) | 1× | 2 | tout ton club | ton gardien | Leurs tirs ×0,88 jusqu'à la fin · vu 20 % : mineure à toi | — | L'équipement hors norme du gardien. |
| 23 | Le polissage (`polissage`) | jeu | P | ◆◆◆ | 1× | 1 | — | ton club | La prochaine carte jouée revient sur ton paquet | `frelon`, `improvise` | La seule carte qui en change une autre. |
| 24 | L'aumônier (`aumonier`) | jeu | P | ◆◆◆ | 1× | 1 | — | ton club (seulement si une maudite est au paquet) | Une carte maudite quitte ton paquet, pour la run | — | La sortie du pacte. |
| 25 | **Le rival** — neuve | rob | G | ◆◆◆ | 1× | 1 | eux | ton club (seulement contre ton rival du quart) | Contre ton rival : leurs tirs ×0,85 · 3 min ; l'élan +15 | — | Le trou de la rivalité ; voir 3.4. |
| 26 | **La barbe** — neuve | jeu | P | ◆◆◆◆ | 1× | 2 | tout ton club | ton club (seulement en séries) | En séries : tes tirs ×1,15, leurs tirs ×0,90 · 5 min | — | La barbe des séries ; le trou des séries ; un pari de quart IV (3.6). |
| 27 | **L'oxygène** — neuve | jeu | P | ◆◆◆◆ | 1× | 2 | ton unité (trio et paire) | ton club | +24 jambes au trio et à la paire qui sautent | — | La bonbonne au banc : la potion précieuse que JP demande. |

**La mise en jeu dans leur zone — 7** (dont `passe`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 28 | La mise en jeu (`miseenjeu`) | jeu | G | ◆ | P | 1 | joueur | ton centre (son Jeu contre le leur) | Gagnée vers ton tireur : chance ×1,25 · part 50 % à cotes égales — la chance de partir vient de `centremises` | `centremises`, `misetrichee` | Le cercle gagné ; le centre enfin lu. |
| 29 | L'enclave (`passe`) | att | C | badge | P | 1 | joueur | Passeur, Offensif | Passe à ton meilleur tireur : chance ×1,6 · part 65 % (★ ×1,9) · −8 jambes | — | La carte du Passeur. |
| 30 | La chimie (`chimie`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un Sniper et un Passeur (Argent ou mieux) du même trio | Ils se trouvent les yeux fermés : chance ×2,1 · part 80 % | — | Le duo qu'on bâtit au repêchage. |
| 31 | Bâton chanceux (`batonchanceux`) | att | P | ◆◆◆ | 1× | 1 | joueur | Sniper (le meilleur tireur) | Chance ×(1 + 0,04 par but de ton club, 25 au plus) · part 50 % · 8 % de casser après le match | — | La superstition qui grandit, et qui casse. |
| 32 | Les Européens (`europeens`) | att | C | ◆◆◆ (◆◆) | 1× | 1 | joueur | tes joueurs nés hors d'Amérique du Nord (deux sur la glace) | Chance ×(1,3 + 0,15 par Européen sur la glace) · part 55 % à cotes égales avec deux | `cinqmoscou` | Le jeu de passes à l'européenne ; une donnée que seul ce jeu lit. |
| 33 | Bousculer (`bousculer`) | rob | C | ◆◆ | P | 1 | tout ton club | Power forward (★) | Leur gardien bousculé : tes tirs ×1,20 jusqu'à la fin de la période · vu 45 % à cotes égales : mineure à toi | — | Le trou du gardien d'en face. |
| 34 | But de garage (`butgarage`) | att | C | ◆◆ | P | 1 | joueur | un joueur sans badge Or de ton 3e ou 4e trio | Il pousse le rebond : chance ×2,1 · part 65 % · −8 jambes | `mainspremier`, `coupatin` | Le but laid de l'ouvrier devant le filet. |

**La mise en jeu dans ta zone — 3** (dont `echappee`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 35 | Couvrir (`couvrir`) | def | G | ◆ (◆◆) | P | 1 | ton unité | Défensif (★) | Ton meilleur défenseur colle leur vedette : leurs tirs ×0,90 · 3 min (de ×0,72 à ×0,95 selon sa Défense contre leur Tir) | `triocouverture`, `lettre`, `bonecart` | Le duel lu en cotes, dans ta zone. |
| 36 | L'échappée (`echappee`) | att | C | badge | 1× | 1 | joueur | Manieur de rondelle, ou une ★ Étoile | Seul devant le gardien : chance ×2,2 · part 50 % (★ ×2,6) · −16 jambes ; ratée, ils repartent | « feinte » (Seul devant le gardien) | La relance de ta zone (forte en phase « toi »). |
| 37 | Le Two-way (`hommeconfiance`) | def | C | ◆◆ | P | 1 | ton unité | Two-way | Il prend la mise en jeu : leurs tirs ×0,76 · 2 min · −8 jambes | `defmaison`, `troisiemepaire` | L'homme de confiance du coach en fin de présence. |

**L'avantage numérique — 4** (dont `tir` et `ecran`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 38 | Sur réception (`tir`) | att | C | badge | P | 1 | joueur | Sniper | Chance ×1,6 · part 65 % (★ Or ou mieux : ×1,9) · −8 jambes | `lucarne`, `entrejamb`, `tirdesq`, `trafic`, `rebond`, `gauchers` | Le tir sur réception à l'avantage. |
| 39 | L'écran (`ecran`) | rob | C | badge | P | 1 | joueur (le tireur de son trio) | Power forward, Physique | Il se plante devant : chance ×1,8 · part 65 % (★ ×2,2) · −8 jambes | — | Le gros devant le filet à l'avantage. |
| 40 | Quart-arrière (`quartarriere`) | att | C | ◆◆◆ (◆◆) | 1× | 1 | tout ton club | Offensif | Ton Offensif dirige l'avantage : tes tirs ×1,3 · 2 min | `mineuredouble`, `cinqtrois`, `retardement` | Le défenseur à la ligne bleue de la première vague. |
| 41 | La déviation (`deviation`) | att | G | ◆◆ | P | 1 | joueur | Power forward (★) | Il dévie le tir de la pointe : chance ×2,0 · part 40 % à cotes égales | — | La seule carte d'avantage du lot de départ. |

**Le désavantage numérique — 4** (dont `bloc`, de badge, et `vol`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 42 | Bloquer (`bloc`) | def | C | badge | P | 1 | tout ton club | Défensif, Physique | Leurs tirs ×0,70 jusqu'à la fin de la punition · −8 jambes à son unité, −4 de plus à lui et un risque au pied (★ −2, sans risque) | `sacrifice` | Se jeter devant le tir, en désavantage. |
| 43 | Le vol (`vol`) | def | — | — | 1× | 1 | tout ton club | ton gardien (Or ou mieux) | Le 1er but contre des 5 prochaines minutes est volé | — | Carte du club ; le gardien, meilleur joueur en désavantage. |
| 44 | Le dégagement (`degagement`) | def | G | ◆ | P | 1 | tout ton club | Défensif (★) | À court d'un homme, le dégagement est permis : leurs tirs ×0,90 · 2 min | `degvitre`, `geler`, `gardtemps`, `fausseblessure`, `filetdecroche`, `tropjoueurs` | La seule règle qui aide en désavantage ; au lot de départ. |
| 45 | But en DN (`butdesav`) | att | C | ◆◆◆ | 1× | 1 | joueur | Checker, Two-way | Il vole la rondelle : échappée, chance ×2,1 · part 70 % · −8 jambes | — | Le but en désavantage. |

**Le coup — 3** (dont `policier`)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 46 | Le coude (`coudetete`) | rob | P | ◆◆◆ | 1× | 1 | tout ton club | Bagarreur, Physique | Leurs tirs ×0,60 · 5 min · vu 45 % à cotes égales : mineure à toi — réglage : vu 70 % aujourd'hui | `coupquiblesse`, `coupblesse`, `sixpouces`, `coupmains` | La violence qui paie si l'arbitre regarde ailleurs. |
| 47 | Par-derrière (`echecderriere`) | rob | P | ◆◆◆◆ | 1× | 2 | eux (leur meilleur défenseur) | Physique (★) | Il sort du match, leurs tirs ×0,90 · 3 min · vu 50 % : majeure et expulsion — réglage : vu 75 % aujourd'hui | `coupgenou` | La seule carte qui sort un joueur d'en face. |

**Après ton but — 3** (dont `ombre`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 48 | L'ombre (`ombre`) | def | C | badge | P | 1 | ton unité | Checker, Two-way | Il colle leur meilleur marqueur : leurs tirs ×0,80 · 5 min · −8 jambes | — | Ne pas redonner le but à la présence suivante. |
| 49 | En feu (`feu`) | att | G | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un marqueur de ce soir dans le trio qui saute | Il redemande la rondelle : chance ×2,2 · part 75 % | `chapeaux`, `pression`, `unedulendemain` | Le gars chaud qu'on renvoie tout de suite. |
| 50 | Le DJ (`djarena`) | jeu | G | ◆◆ | P | 1 | tout ton club | tes partisans (à domicile) | Après ton but à domicile : tes tirs ×(1 + 0,05 par but, 6 au plus) · 1 min par but ; l'élan +15 | `silence`, `foulesifflegardien`, `oleole` | La chanson du but ; la foule à son vrai moment. |

**La réponse, après leur but — 4** (dont `arret`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 51 | Temps d'arrêt (`arret`) | jeu | — | — | 1× | 1 | tout ton club | ton entraîneur | +8 jambes à toutes tes unités, un échange de trios ; leur élan, s'il est à eux, coupé de moitié | — | Carte du club ; le temps d'arrêt après le but contre. |
| 52 | La riposte (`riposte`) | att | G | ◆◆ (◆◆◆) | P | 1 | joueur | ton meilleur tireur | Chance ×2,1 · part 75 % | `revanche`, `replique`, `sortcachot`, `chefvestiaire`, `batoneleve`, `arbitrerattrape`, `paroleauc`, `rapportarbitre` | Répondre à la présence suivante ; au lot de départ. |
| 53 | Ça brasse (`presenceenergie`) | rob | G | ◆◆ (◆) | P | 1 | ton unité | un Plombier, ou ton 4e trio | Leurs tirs ×0,85 · 2 min · −8 jambes | — | Le 4e trio qui change l'élan. |
| 54 | Le Démon blond (`demonblond`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un attaquant des années 1970 | Il file seul : chance ×2,2 · part 55 % à cotes égales | `courbedavant`, `batonbois`, `joueurtemps`, `memedecennie`, `tolerancezero`, `lumiererouge`, `jeuouvert`, `deuxarbitres` | Lafleur, sans casque ; la seule carte d'époque gardée. |

**La fin de match, de l'arrière** (cinq dernières minutes à un but ou moins, et la dernière minute à un but de retard) **— 5** (dont `reservoir`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 55 | Le réservoir (`reservoir`) | att | — | — | 1× | 1 | joueur (deux) | ton meilleur trio | Deux présences de suite : une chance à chacun de ses deux meilleurs tireurs, ×1,6 · part 65 % · −16 jambes | `rouge` | Carte du club ; vider le meilleur trio à la fin. |
| 56 | Six patineurs (`gardiensorti`) | att | G | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | ton meilleur tireur | Gardien retiré le temps d'un jeu : chance ×2,0 · part 45 % à cotes égales | `sixquatre`, `dosaumur`, `butasirene` | Le gardien retiré à sa vraie minute (il se jouait en 1re période). |
| 57 | Le discours (`discours`) | jeu | C | ◆◆◆ | 1× | 1 | tout ton club | ton capitaine (en uniforme) | Tes tirs ×1,2 · 4 min ; l'élan +15 | — | Le capitaine qui se lève au banc. |
| 58 | La mesure (`mesurepalette`) | rob | P | ◆◆◆ | 1× | 1 | eux | ton entraîneur | Leur palette mesurée : illégale (60 %), mineure à eux ; légale (40 %), mineure à toi | — | McSorley, finale de 1993 : Demers demande la mesure à un but de retard. |
| 59 | Le pacte (`pacte`) | att | P | ◆◆◆◆ | 1× | 2 | joueur | ton meilleur tireur | Chance ×2,6 · part 85 % ; une carte maudite entre à ton paquet pour la run | — | Le tout pour le tout, qui coûte la run. |

**Tenir l'avance** (cinq dernières minutes à un but ou moins en avant, et la dernière minute à un but d'avance) **— 5**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 60 | La muraille (`muraille`) | def | C | ◆◆◆◆ | 1× | 2 | tout ton club | ton gardien | Le 1er but contre des 4 prochaines minutes est volé — sa condition (15 arrêts) part : à son moment, elle est vraie | `parfait`, `relayeur`, `grandgardien`, `papillon`, `serieblanchissages`, `baspaslaves` | Le gardien qui ferme la porte ; une seule bulle à acheter. |
| 61 | Le couvercle (`couvercle`) | def | G | ◆◆◆ | 1× | 1 | tout ton club | Two-way, Checker (★) | On ferme la porte : leurs tirs ×0,75 · 5 min | `avance` | Fermer le jeu à cinq. |
| 62 | Le chrono (`chronomaison`) | def | P | ◆◆◆ | 1× | 1 | eux | ton aréna (à domicile) | L'horloge traîne : leurs tirs ×0,80 · 3 min · vu 15 % : mineure à toi | `arbitremaison` | La tricherie maison, à la seule minute où elle sert. |
| 63 | La remise (`gardienmarque`) | att | C | ◆◆◆ | 1× | 1 | joueur | ton gardien (ses Arrêts contre leur défense) | La longue remise de ton gardien : chance ×2,5 · part 30 % à cotes égales | — | Le gardien qui relance quand leur filet est vide. |
| 64 | Les vétérans (`vieuxrouteurs`) | def | C | ◆◆◆ | 1× | 1 | tout ton club | tes joueurs de 1 000 matchs sur la glace | Leurs tirs ×(1 − 0,06 par vétéran, 0,75 au plus bas) · 4 min | — | Ceux qui ont tout vu, à la seule période où la règle les lisait. |

**La prolongation — 2**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 65 | Héros obscur (`herosobscur`) | att | G | ◆◆◆ | 1× | 1 | joueur | le moins coté sur la glace, sans badge Or | Personne ne le surveille : chance ×2,5 · part 60 % | `troistrois` | Les héros de prolongation qu'on n'attendait pas. |
| 66 | Le but en vol (`butenvol`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | Offensif | Ton Offensif fonce : chance ×2,4 · part 70 % | — | Le défenseur qui monte quand le premier but gagne. |

**L'échappée accrochée — 1**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | La ligne de la face | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 67 | Tir de pénalité (`tirpenalite`) | att | G | ◆◆ | P | 1 | joueur | le tireur accroché | Tir de pénalité : chance ×2,0 · part 55 % | `defpenalite`, `tirprovoque` | Le seul tir de pénalité, au seul moment où il y en a un. |

**Les maudites — 2** : `mauvaisbond` (Mauvais bond) et `crampe` (La crampe), telles quelles : elles ne se jouent pas, elles entrent par le pacte et sortent par l'aumônier.

**Résumé par moment** :

| Moment vrai | Cartes |
|---|---|
| Mi-période (générales) | 10 |
| Ouverture | 17 (le policier compté ici et au coup) |
| Zone adverse | 7 |
| Ta zone | 3 |
| Avantage | 4 |
| Désavantage | 4 |
| Coup | 2 + le policier |
| Après ton but | 3 |
| Réponse | 4 |
| Fin de match, de l'arrière | 5 |
| Tenir l'avance | 5 |
| Prolongation | 2 |
| Échappée accrochée | 1 |
| Maudites (aucun moment) | 2 |
| **Total** | **69** (66 gardées, 3 neuves) |

Par étage, parmi les 63 qui sortent des pochettes (sans les quatre du club ni les deux maudites) : 23 générales, 27 de club (dont les 8 de badge), 13 pointues.

### 3.4 Les trois cartes neuves, et le canal de chacune

Aucune n'invente un canal : chacune passe par une fonction qui existe dans `js/combat.js`.

- **Le rival** : `X.moins` (leurs tirs) et `ELAN_CARTES` (l'élan +15 qu'une carte de foule pousse déjà). Elle ne se joue que contre ton rival du quart : la run passe à `creerMatch` le soir `'rivalite'` de `SOIRS` quand l'adversaire est `R.quart.rival` (aujourd'hui elle passe `soir: null`) ; la carte lit `M.soir === 'rivalite'`. Effet de bord voulu, à dire à JP : le soir de rivalité allonge aussi la bagarre gagnée du policier de 3 à 5 minutes (`SOIRS.rivalite`, déjà codé).
- **La barbe** : `X.plus` et `X.moins` ; elle ne se joue qu'en séries (`M.mortSubite`, que la run pose déjà pour un match de série).
- **L'oxygène** : `payer` (+3 crans de `JAMBES_CRAN`, 24 jambes) sur le trio et la paire qui sautent (`uniteSuivante`) ; une fois par match, ◆◆◆◆.

### 3.5 Qui la porte chez toi

Le tirage ne regarde pas ton effectif (JP, 4 : la pochette reste au hasard). La carte le lit, et le dit sur sa face :

- **Le calcul** (`porteurChezToi(R, cle)`, js/run.js, pur) : parmi tes signés (`signesDe`), par les mêmes prédicats que le match (`porte`, `palierPorte`, exportés de js/combat.js sous un seul nom, `porteursDe`, pour qu'aucune copie ne diverge) :
  - une carte de badge (`badges`) ou de métier (`metier`) : le joueur au plus haut palier, puis à la meilleure cote — « Stone · Sniper Or » ;
  - un porteur sans badge (`qui`) : le capitaine (`T.capitaine`, sinon le plus d'expérience, la règle de `lettres`), ton gardien partant, le compte des ouvriers de tes 3e et 4e trios, des Européens, des vétérans, des joueurs des années 1970 — « 3 Européens chez toi » ;
  - une générale : « Tout ton club » ;
  - personne : « Personne chez toi », la ligne en gris ; la carte se prend quand même (tu peux signer son joueur plus tard).
- **Où ça se lit** : à la pochette ouverte, à Alignement › Paquet et à la fiche (`faceDeJeu`, js/carte-jeu.js, la seule face) ; à l'arrêt, la ligne du métier (★ et le nom) existe déjà.
- **Ce qu'il ne fait pas** : il ne change aucun dé du tirage ni du match.

### 3.6 Plus pointues d'un quart à l'autre

Les tranches 3 et 4 de `docs/refonte-v35-paquet.md`, reprises telles quelles sur la banque neuve :

- **L'étage par quart** (`ETAGES_DU_QUART`, la part de chaque étage dans une pochette ; dans l'étage, le niveau se tire comme aujourd'hui, `CHANCES_DE_NIVEAU` 45, 30, 17, 6, 2 %) :

| Quart | Générale | De club | Pointue |
|---|---|---|---|
| I | 80 | 20 | 0 |
| II | 55 | 35 | 10 |
| III | 35 | 40 | 25 |
| IV et séries | 20 | 40 | 40 |

  Une pointue ne sort jamais au quart I ; La barbe ne sort qu'au quart IV (elle ne se joue qu'en séries). L'Époque tire un étage plus haut que le quart, comme prévu.
- **Les familles pointues s'ouvrent par les exploits** (la tranche 4) : la triche (la palette, les jambières, le chrono, la mesure), les superstitions (Gloria, le bâton chanceux, la barbe), la violence (le coude, par-derrière), le pacte (le pacte, l'aumônier, les maudites) et le vestiaire (le polissage, l'oxygène). Quelle famille ouvre quel exploit est une question à JP (partie 10, question 4). Ouvrir une famille est de la variété, pas de la force : elle se mesure comme les philosophies (`check_meta`).

### 3.7 La force repart à zéro

Aujourd'hui, la collection (`cap82_cartable`, la clé `jeu`, `garderLeJeu`) porte d'une run à l'autre quatre choses qui sont de la force :

| Champ | Ce qu'il porte | Écrit par |
|---|---|---|
| `J.adjoints` | les charges d'adjoint des pochettes | `tirerLesCartes`, `apresLesCharges` |
| `J.maudites` | les maudites entrées par un pacte | `nourrirLaCollection` |
| `J.cartes[cle].compte` | le compte des cartes qui grandissent | `nourrirLaCollection`, lu par `paquetDuMatch` |
| `J.bonus` (`plus`, `garantie`) | « Une carte de plus », « Le coup de pouce » | `apresLeMatch`, le bilan (js/run-jeu.js) |

Ils passent dans la run : `R.charges`, `R.maudites`, `R.comptes`, `R.bonus`, à zéro à `creerLaRun`. La collection ne garde que l'album (`J.cartes[cle]` : `n`, `niv`), qui ne donne aucune force. `J.paquet`, le paquet d'avant le 12 déc., part aussi. `J.bonus` n'est pas nommé par JP ; c'est une carte de plus ou un niveau garanti à la pochette suivante, donc de la force : il suit la règle (« tout repart à zéro »).

**La migration** (les clés de sauvegarde ne bougent pas : `cap82_beta`, `cap82_cartable`) :

1. `relireLaCollection` ne relit plus ces cinq champs ; le prochain `garderLeJeu` les efface.
2. Une run bêta en cours (`cap82_beta`, phase autre que `fin`) les reçoit une fois à sa réouverture, si elle ne les a pas : elle finit avec ce qu'elle avait ; la suivante part de zéro.
3. Une clé de `CARTES` partie : ignorée à l'album (c'est déjà le cas) ; au paquet d'une run en cours (`R.paquet`, `R.achetees`), voir la question 3.

## 4. Les chiffres

- **La chance d'une carte** : `X.chance(tireur, q, p)` — elle part avec la probabilité `p` (bornée à 0,95 par la phase, `REGLE.PHASE_FORTE` ×1,5, `PHASE_CONTRE` ×0,75), et son lancer se tire avec la qualité `q × Q_JEU × kM`. Exemples faits : la riposte, `q` 2,1, `p` 0,75, sans métier → qualité 2,31, part 75 % (elle n'a pas de phase : ni zone, ni avantage, ni ta zone) ; la sortie, part 35 % à cotes égales, 52 % jouée dans ta zone (sa phase, `PHASE_A_PART`), 26 % dans la leur. Une carte qui ne garde qu'un moment garde la phase que ce moment donne (`phaseDeCarte`).
- **« À cotes égales »** : `chanceDe(a, b, base) = borner(base + 0,035 × (a − b), 0,15, 0,85)`, `a` et `b` deux cotes sur 20. Exemple : la sortie, base 0,35 ; un défenseur de Jeu 14 contre une défense de 10 → 0,35 + 0,14 = 49 %.
- **Tes tirs, leurs tirs** : `X.plus(k, min)`, `X.moins(k, min)` multiplient le taux de lancers du club visé (`effet`, `multTirs`) pendant `min` minutes d'horloge (le club) ou de glace de l'unité (l'unité, depuis la tranche 2b).
- **La mesure** : `X.mesure(q, gain)` — vu avec la probabilité `q` bornée à [0,05 ; 0,9], ×1,5 un soir d'arbitres sévères ; vu, le gain tombe et la mineure (ou le prix) se paie.
- **Les jambes** : un cran vaut `JAMBES_CRAN` (8) ; `payer(M, S, g, u, n)` rend `n` crans à une unité.
- **La valeur d'une carte jouée**, mesurée le 12 déc. en paires (40 cartes, 200 matchs chacune) : +0,02 but de différentiel ; les cartes faisaient 15,8 % des buts (18 % le 17 déc., 180 matchs). La borne de `docs/refonte-v35-regles.md` (A11) : sous 35 %.

## 5. Les cas limites

- **Une carte en main dont le moment n'arrive pas** : elle reste en main (la main se garde, sans limite) ; au sifflet, elle retourne au paquet de la run comme aujourd'hui. Les moments rares (le coup 0,15 par match, la dernière minute 0,15, la prolongation 0,07, l'échappée accrochée 0 en 40 matchs) font des cartes qu'on tient souvent pour rien : question 1.
- **Le porteur parti** (échangé, blessé pour la saison) : « Personne chez toi » à la face ; au match, la carte refuse avec sa raison, comme aujourd'hui.
- **La condition fausse** (pas de rival, pas en séries, pas de maudite, pas de Two-way sur la glace) : la carte n'est pas offerte et dit pourquoi ; elle reste en main.
- **Les séries** : pas d'étal (inchangé) ; La barbe s'y joue ; le soir de rivalité ne s'y pose pas (le rival est un rival du quart).
- **L'adversaire** : son paquet bâti d'office (`batirLePaquet`) prend ses quatre cartes de pain parmi les générales et ses deux conditions parmi les cartes de club qu'il peut porter ; `PAIN` et `CONDS` partent, remplacés par un filtre sur `etage`.
- **Le lot de départ** (`LOT_DE_DEPART`, 14 cartes, ◆ et ◆◆) : deux Deux contre un, Entrer en zone, La sortie, La pointe, Le relais, L'échec avant, Le plombier (la mi-période) ; Le tableau (l'ouverture) ; La mise en jeu (la zone) ; Couvrir (ta zone) ; La déviation (l'avantage) ; Le dégagement (le désavantage) ; La riposte (la réponse). Rien pour après ton but, le coup, la fin de match ni la prolongation : la pente voulue (*poche au début*), et les options de base y sont.
- **Le mode d'essai** (`js/match-cartes.js`, la collection) : il montre les 63 cartes à collectionner ; une collection d'avant s'y relit sans les cartes parties.
- **La vieille partie** : partie 3.7 ; `check_sauvegardes`.
- **Hors ligne** : aucun fichier neuf à la page, `sw.js` ne bouge pas.
- **Le clavier et la manette** : inchangés (la main, `brancherLaMain`).

## 6. Ce qu'il touche

- **Les fichiers** : `js/combat.js` (`CARTES`, `FAMILLE`, `JEUX`, `ADJOINTS`, `usageDe`, `optionsDeJeu`, `batirLePaquet`, `PHASE_A_PART`, `CLASSE`, `ELAN_CARTES`, l'export `porteursDe`), `js/collection.js` (le lot, le tirage par étage, la collection sans force), `js/run.js` (`R.charges`, `R.maudites`, `R.comptes`, `R.bonus`, `porteurChezToi`, le soir de rivalité, `paquetDuMatch`), `js/run-jeu.js` (le sifflet, les bonus, la migration), `js/carte-jeu.js` (la ligne du porteur sur la face), `js/match-cartes.js`, `scripts/lib/run_robot.mjs`, `scripts/check_metiers.mjs`, `scripts/check_sauvegardes.mjs`, `scripts/check_packs.mjs` ; les juges neufs (partie 9) ; `.claude/rules/rogue.md`.
- **Les règles fermes touchées** (`.claude/rules/rogue.md`, sauf mention) :
  - « Tout se pige, et la main se garde » — **respectée** (une carte fait un seul jeu, aucune carte jouable garantie) ; sa phrase sur l'usage (`UNE_FOIS`) est réécrite : l'usage est écrit sur la carte.
  - « Le paquet de la run · bêta » — **réécrite** : les maudites, les charges et les comptes sont à la run (JP, 18 déc., décision 5) ; « tes maudites comprises » dit maintenant « les maudites de la run ».
  - « Entre deux runs, seul ce qui s'achète à la page Contrôle passe » — **respectée, et enfin tenue** pour les cartes.
  - « Le badge rend la carte forte, sans l'exiger » — **respectée** (`metier`).
  - « Forte en phase, faible à contre-pied » — **respectée** ; `PHASE_A_PART` perd ses clés parties ; la phase d'une carte se lit de son moment unique.
  - « Eux en fourchette, toi en clair » — **respectée** : « Le coach des chiffres » lève le brouillard pour vrai.
  - « Une carte dit ce qu'elle vise » — **respectée**.
  - Le commentaire de `CARTES` (« texte : deux lignes en mots de hockey, jamais un pourcentage ») et A4 de `docs/refonte-v35-regles.md` (« Aucune carte ne dit +10 % ») — **défaits par JP** (18 déc., décision 7 : une ligne d'effet chiffrée). La face dit des multiplicateurs de tirs et la chance de partir ; jamais une chance de victoire (la règle « un choix se dit en vraies stats de match » tient).
  - `vocabulaire.md` — **respectée** : « jambes », jamais « souffle » ; « relance » reste le dé qu'on relance (d'où « La sortie », pas « La relance »).
- **Les clés de sauvegarde** ne bougent pas.
- **PR #537** (les textes de jambes à l'ancienne échelle, le remboursement des jambes) : pas touchée ; la tranche 1 se rebase sur elle une fois fusionnée.

## 7. Ce qui part

Ici, seuls les noms qui partent sont entre accents graves : check_refonte les cherche tous dans le jeu. Une clé de CARTES dont le mot vit ailleurs dans le jeu (une ligne du commentateur, de la physique, une histoire : « feinte », « pression », « avance », « remise »…) est nommée entre guillemets, et c'est check_jeux (partie 9) qui prouve qu'elle est partie : la banque est exactement la table de la partie 3.3.

**Les clés de CARTES (127), par raison**

- **Doublons d'une carte gardée** (la colonne « Absorbe » de la table) :
  - de jeu sur glace : `uncontreun`, `passerouge`, `deuxlignes`, `passbande`, `rabattue`, `feintetir`, `deuxvag`, `tirpatins`, `changvol`, `jeubande`, `passdos`, `entrejamb`, `tirdesq`, `contrebloc`, `bonecart`, « transversale », « derriere », « aveugle », « remise », « lob », « montee », « surnombre », « proteger », « coincer », « harponnage », « geler », « trafic », « rebond », « lucarne », « tictactoe », « feinte » ;
  - « tu lances plus » : `fraiches`, `achandail`, `entrevueentracte`, `mineuredouble`, `longueroute`, `longueserie`, `dixprolong`, `trentecinq`, `foulesifflegardien`, `unedulendemain`, `changdegag`, « egal », « silence » ;
  - « ils lancent moins » : `defmaison`, `troisiemepaire`, `triocouverture`, `gardtemps`, `fausseblessure`, `filetdecroche`, `tropjoueurs`, `sacrifice`, `airrocheuses`, `invasion`, `chauffeur`, `vestiairevisiteurs`, `arbitremaison`, « partisans », « durs », « avance », « lettre » ;
  - « une chance, plus dangereuse si… » : `dosaumur`, `replique`, `sortcachot`, `butasirene`, `sixquatre`, `mainspremier`, `porteurdeau`, `centremises`, `misetrichee`, `coupatin`, « revanche », « rouge », « cahier », « mince », « pression », « chapeaux » ;
  - la bulle du gardien : `relayeur`, `grandgardien`, `serieblanchissages`, `baspaslaves`, « parfait », « papillon » ;
  - la violence et les arbitres : `coupquiblesse`, `coupblesse`, `sixpouces`, `coupmains`, `coupgenou`, `instigateur`, `messagerech`, `jeurobuste`, `plonger`, `deuxarbitres`, `arbitrerecrue`, `batoneleve`, `arbitrerattrape`, `paroleauc`, `rapportarbitre`, `chefvestiaire` ;
  - le plombier : `quatrieme`, `trioplombiers`, `mangerbande` ;
  - l'époque : `courbedavant`, `batonbois`, `joueurtemps`, `memedecennie`, `tolerancezero`, `lumiererouge`, `jeuouvert`, `vieuxdelavieille` ;
  - le tir de pénalité : `defpenalite`, `tirprovoque` ;
  - la carte qui en change une autre : « improvise », « frelon ».
- **Mortes par construction** : `michigan`, « vitesse », « spinorama » (un Manieur parmi les avants), `cinqmoscou` (cinq nés en URSS sur la glace), `gauchers` (5,5 % des patineurs).
- **Mortes depuis le match réglé** : `oleole` (et `unedulendemain`, « chapeaux », déjà comptées dans leurs doublons).
- **Le jeu gardé nuit** : `degvitre`, `gardienbagar`, `citationfache`, `coachpique`.
- **Illogiques** : `cinqtrois` (dit cinq contre trois, ne le vérifie pas), « retardement » (retire le gardien pour une punition déjà sifflée), `troistrois` (selon l'année de ton entraîneur, pas la règle du match).

**Les adjoints** — nommés en mots (« chrono », « tirs », « ancien »… vivent ailleurs dans le jeu) ; check_jeux prouve que chaque clé d'ADJOINTS a sa branche dans construire :

- les seize sans code : le préparateur mental, le soigneur, le chronométreur, le boxeur, l'entraîneur des tirs, l'entraîneur des mises en échec, le gars des changements, le spécialiste des dégagements, l'adjoint de la sortie, le lecteur d'arbitres, l'entraîneur des défenseurs offensifs, le portier du cachot, l'adjoint du réchauffement, l'oreille du banc d'en face, l'ancien de la maison, le vieux chum. Aucun n'est coulé en carte : le soigneur ferait ce que le préparateur, l'entraîneur des avants et celui des défenseurs font déjà (+16 jambes), et l'oxygène répond au trou de la fatigue ;
- le temps d'arrêt d'ADJOINTS, en double de la carte du club.

**Le code**

- `UNE_FOIS` et `POSEES` : l'usage est écrit sur chaque carte (le champ « usage »).
- `PAIN` et `CONDS` : le paquet de l'adversaire filtre sur l'étage.
- `paquetAutour` (le paquet « à thème », qui lisait le jeu su par cœur et le cahier) : aucun appelant hors de creerMatch ; il part avec son option « theme ».
- `nourrirLaCollection` (remplacée par nourrirLaRun : les comptes et les maudites de la run) et `apresLesCharges` (remplacée par la dépense des charges de la run, R.charges).
- En mots, parce que le nom vit partout : le « slice(0, 1) » d'optionsDeJeu et le second jeu de chaque entrée de JEUX (chaque entrée rend un jeu) ; la phrase « deux lignes en mots de hockey, jamais un pourcentage » du commentaire de CARTES.

**Ce qui reste, et pourquoi**

- Le moteur du match à cartes (les arrêts, la pige, le budget, les rencontres, la phase, l'élan, la carte qui revient, le match réglé) : rien de ce devis ne le touche.
- Les 15 adjoints qui ont du code, et leur tirage aux pochettes : ils marchent.
- JEUX comme forme (une fonction par carte qui lit l'arrêt) : c'est la grammaire du match ; on en retire les seconds jeux et les conditions faibles.
- Le tirage par niveau dans un étage, la pochette mixte, son prix, le rituel : la V35 les a livrés.
- Les cartes de joueur, telles quelles (JP, deux fois).

**Le test du zéro** : la table de la partie 3.3 s'écrit sans relire la banque ligne par ligne (une situation de hockey, une carte, sa raison) ; c'est une refonte de la banque, pas de ses écrans. check_refonte la jugera tranche par tranche sur ce devis : le jeu doit retirer au moins une ligne pour deux ajoutées (CARTES fait 217 lignes et JEUX 365 dans js/combat.js ; les deux tiers des cartes partent ; le compte exact se fera au diff), et chaque nom entre accents graves ci-dessus doit être parti.

## 8. Les réglages

| Constante | Valeur | Plage sûre | Ce qui casse au-delà |
|---|---|---|---|
| La taille de la banque | 69 | 60 à 80 (JP) | sous 60, des moments sans carte ; au-delà, les doublons reviennent |
| `ETAGES_DU_QUART` | la table du § 3.6 | une pointue jamais au quart I | des pointues trop tôt : la run n'a plus de début |
| `LOT_DE_DEPART` | 14 cartes (§ 5) | 12 à 16, ◆ et ◆◆ | trop riche : la pente du paquet disparaît |
| La base de la mesure du coude | 0,3 → 0,55 (vu 70 % → 45 % à cotes égales) | 0,4 à 0,6 | à 70 %, la carte coûte plus qu'elle rend |
| La base de la mesure de par-derrière | 0,25 → 0,5 (vu 75 % → 50 %) | 0,4 à 0,6 | à 75 %, une majeure et une expulsion trois fois sur quatre |
| `REGLE.BUDGET`, `REGLE.PIGE`, `COLLECTION.PAQUET_MAX` | 2, 1, 20 | inchangés | (V35) |

Les deux réglages de mesure sont à confirmer par la mesure en paires (partie 9) ; ils ne s'appliquent qu'à la tranche 3.

## 9. Les critères d'acceptation

- [ ] La banque est exactement la table de la partie 3.3 : 69 clés, chacune avec `etage`, `famille`, `usage`, un moment vrai (un genre, ou deux d'une même situation) ; `mi` seulement aux générales ; un nom de 14 caractères au plus (sauf « Tir de pénalité ») ; un texte d'une ligne, sans « souffle », sans « , ou » ; une seule option dans `JEUX` ; chaque clé d'`ADJOINTS` a sa branche — `check_jeux` (à écrire, dans `tout.mjs`).
- [ ] Aucune carte morte par construction : sur toutes les saisons des données, chaque carte à porteur trouve un porteur dans au moins 25 % des clubs-saisons — `check_jeux`.
- [ ] Le texte est le jeu : à graine égale, le chiffre de la face (tirs ×k, minutes, chance ×q, part) est celui que l'option pose dans `M.effets` ou dans `S.poses` — `check_jeux`.
- [ ] « Le coach des chiffres » lève le brouillard, et rien d'autre ne pose `S.clair` — `check_brouillard`.
- [ ] Les arrêts sans carte jouable, au lot de départ et au paquet du quart IV du malin : 35 % au plus en tout, 60 % au plus en désavantage (81 % aujourd'hui), 15 % au plus à la mi-période (4 %) — `mesure_main` (à écrire : le harnais de l'inventaire, le robot qui lit, 40 matchs par mesure). Bornes posées sur la mesure du 18 déc. ; à reposer après la première mesure si elles mentent.
- [ ] **En paires, avant de coder la tranche 3** : chaque carte gardée vaut au moins zéro but de différentiel à deux erreurs-types près (aucun piège) ; aucune ne vaut plus de trois fois la médiane (aucune dominante) ; dans un même moment, une carte ◆◆◆◆ vaut en moyenne plus qu'une ◆◆ ; la médiane est d'au moins +0,02 but (aujourd'hui) ; les cartes font moins de 35 % des buts — `mesure_cartes` (à écrire : le harnais décrit dans `docs/refonte-v35-paquet.md`, « Comment on a mesuré » : deux robots `robotChoisit`, 13 clubs, le club A reçoit deux exemplaires de la carte, le témoin deux maudites, 200 matchs par carte, les mêmes graines).
- [ ] La force ne passe pas d'une run à l'autre : une run neuve a `R.charges`, `R.maudites`, `R.comptes`, `R.bonus` vides, quelle que soit la collection ; une collection d'avant se relit sans eux ; une run en cours garde les siens — `check_sauvegardes`, `BETA=1 check_run`.
- [ ] Qui la porte chez toi : la face dit le même porteur que le match utiliserait si toute l'unité sautait — `check_jeux` (pur) ; la ligne tient sur la face à 390 × 844 et 360 × 640 — `check_scene`.
- [ ] Le tirage suit l'étage du quart (aucune pointue au quart I, la table tenue à 3 points près sur 2 000 tirages, La barbe seulement au quart IV) — `check_packs`.
- [ ] La force ne monte pas : 64 saisons du bâtisseur en bêta, en paires contre `origin/main`, les points sur 82 dans l'erreur type — `BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`.
- [ ] Les juges de la bêta restent verts : `check_cible`, `check_arret`, `check_reprise`, `check_metiers` (réécrit sur la banque neuve), `check_brouillard`, `BETA=1 check_run`.
- [ ] Le Rogue sans cartes ne bouge pas — `check_pareil`, `check_run`.
- [ ] Pas une couche de peinture : ce qui part est parti, le jeu retire autant qu'il ajoute — `check_refonte docs/refonte-v36-banque-de-cartes.md`, à chaque tranche.
- [ ] À juger par JP à l'essai : est-ce que je garde des cartes pour leur moment ? est-ce que je sais, en lisant une carte, quand et pourquoi la jouer ?

## Les tranches

Une PR chacune, dans l'ordre ; la plus utile au joueur d'abord. Les deux premières n'attendent pas l'épuration.

1. **Les bogues et les textes** : « Le coach des chiffres » pose `S.clair`, « Trente-cinq sans défaite » ne le pose plus ; « souffle » part des quatre textes ; les 41 textes « X, ou Y » disent le seul jeu gardé ; les textes de l'hymne, du vestiaire des visiteurs, du chauffeur et du jeu su par cœur disent leur effet. Aucune carte ne part. Juges : `check_brouillard`, `check_mots`, `tout.mjs` ; un premier `check_jeux` (la part « texte »). Rebasée sur #537.
2. **La force repart à zéro** (§ 3.7) : les quatre champs passent à la run, la migration. Juges : `check_sauvegardes`, `BETA=1 check_run`, `check_reprise`.
3. **L'épuration** : 193 → 69, les moments vrais, la condition qui dit où la carte se joue, un jeu par carte, les trois neuves, le lot de départ neuf, les seize adjoints partis, le paquet de l'adversaire sur `etage`. Avant le code : `mesure_cartes` sur la table (les réglages du coude et de par-derrière). Juges : `check_jeux`, `mesure_main`, `mesure_cartes`, `check_metiers`, `check_cible`, `check_arret`, `BETA=1 mesure_run`, `check_refonte`.
4. **Qui la porte chez toi** (§ 3.5) : `porteursDe`, `porteurChezToi`, la ligne sur la face. Juges : `check_jeux`, `check_scene`, `check_hauteur`. Les maquettes de la main (l'autre fil) disent où la ligne va.
5. **L'étage par quart** (§ 3.6, la tranche 3 de la V35) : `ETAGES_DU_QUART`, le tirage par étage. Juges : `check_packs`, `BETA=1 mesure_run`.
6. **Les familles ouvertes par les exploits** (la tranche 4 de la V35), après la réponse de JP à la question 4. Juges : `check_meta`, `check_scene`.

## 10. Les questions qui restent à JP

Aucune ne revient sur ce que JP a tranché le 18 déc. La revue `/revue-design` n'a pas été faite par des relecteurs en adversaires (pas d'outil d'agent dans la session qui a écrit ce devis) : la copie a été passée au crible de ses neuf parties par son auteur.

1. **Les moments rares.** Mesuré sur 40 matchs : le coup arrive 0,15 fois par match, la dernière minute 0,15, la prolongation 0,07, l'échappée accrochée jamais (elle ne suit qu'une de tes échappées arrêtée). Une carte de ces moments (le coude, six patineurs, héros obscur, tir de pénalité) reste en main la plupart des soirs. Que fait-on ?
   - **(recommandé) Les garder, peu nombreuses** (deux à cinq par moment, comme la table) : la carte de 59:00 qu'on tient tout le match, c'est le pic visé ; le prix est une place de paquet. `mesure_main` dira combien de soirs elle sert.
   - Donner à chacune un second moment voisin (la prolongation aussi en fin serrée à égalité ; le tir de pénalité à toute échappée, la tienne ou la leur) : plus jouées, moins « à leur vraie situation ».
   - Retirer le tir de pénalité tant que le moteur ne siffle pas de vrais tirs de pénalité : une carte de moins (68).
2. **Ce qu'une carte doit valoir.** Mesuré le 12 déc., en paires : une carte jouée vaut +0,02 but de différentiel ; les cartes font 18 % des buts (17 déc.), la borne est 35 %. Avec une carte par situation, on peut viser plus.
   - **(recommandé) Viser +0,05 but par carte jouée**, la borne de 35 % tenue : une carte se sent dans le match, sans que les cartes fassent le match. Les valeurs de la table montent d'autant à la tranche 3, mesurées en paires.
   - Garder +0,02 : la banque change de forme, pas de force ; moins de risque de tout rééquilibrer.
3. **Une run bêta en cours dont une carte du paquet part.** L'épuration retire 127 clés ; une run ouverte peut en avoir quelques-unes à son paquet (`R.paquet`, `R.achetees`).
   - **(recommandé) Elles quittent le paquet, leur place se libère**, et la run le dit une fois à sa réouverture (« 3 cartes de ton paquet ont quitté la banque ») : rien à garder au code, c'est la bêta.
   - Chacune est remplacée par la carte qui l'absorbe (la colonne « Absorbe ») : plus doux, mais une table de 127 anciennes clés reste au code pour la migration.
   - La run bêta en cours s'arrête à l'ouverture (`VERSION_DE_LA_RUN`), ses médailles versées : simple, mais la run est perdue.
4. **Quel exploit ouvre quelle famille pointue** (la tranche 4 de la V35, jamais tranchée). Les exploits du prestige : jouer les séries, gagner une ronde, jouer la finale, gagner la Coupe. Les cinq familles : la triche (4 cartes), les superstitions (3), la violence (2), le pacte (2 et les maudites), le vestiaire (le polissage, l'oxygène).
   - **(recommandé) Le vestiaire ouvert dès la première run ; les séries ouvrent la triche, une ronde gagnée les superstitions, la finale la violence, la Coupe le pacte** : le plus fou se mérite, dans l'ordre où JP l'a décrit (*groundé, puis débile*).
   - Toutes ouvertes dès la première run : l'étage par quart suffit à la pente ; la carrière n'ouvre rien de cartes.
   - Ouvertes à l'arbre du Club, contre des médailles (le « Contrôle » de la V33) : un choix de plus, mais de la variété qui s'achète.
