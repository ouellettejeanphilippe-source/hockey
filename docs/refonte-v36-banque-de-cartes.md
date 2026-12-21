# V36 · La banque de cartes, épurée — le devis

Sur le gabarit `docs/gabarits/devis.md`. Pas une ligne de code du jeu : JP relit ce devis avant qu'on code. Il suit l'audit de la banque du 18 déc. 2026 et les sept décisions que JP a prises sur carte le même jour (partie 1). Les chiffres viennent du code de `main` au commit `c29f545f` (4.76.0) ou d'une mesure dont la méthode est dite ; ce qui n'est pas vérifié est marqué.

## 1. Ce que JP a dit

JP, 18 déc. 2026 : *revoir la database de cartes pour le rogue et faire que la loop soit plus le fun et logique*. Puis, sur carte, le même jour :

1. **La banque est épurée à 60 à 80 cartes distinctes** : une carte par effet vraiment différent ; les doublons et les cartes presque injouables partent.
2. **Chaque carte à sa vraie situation** : la mi-période seulement pour les cartes générales ; une carte d'avantage numérique se joue en avantage, une carte de fin de match en fin de match, une carte de tir de pénalité seulement s'il y en a un.
3. **Une carte, un jeu, et son texte le dit** : chaque texte est réécrit pour le seul jeu gardé ; quand le jeu gardé nuit au joueur, on change le jeu.
4. **Le tirage** : la pochette reste au hasard (pas de « une parmi trois »), mais la carte dit qui la porte chez toi, et les cartes deviennent plus pointues d'un quart à l'autre (les tranches 3 et 4 de `docs/refonte-v35-paquet.md`).
5. **La force ne passe pas d'une run à l'autre** : tout repart à zéro (les charges d'adjoint, les maudites, le compte des cartes qui grandissent). *Précisé par JP le 19 déc. 2026 : « Les cartes seulement » — le Contrôle de la carrière reste.*
6. **« Simuler » reste les soirs ordinaires** : le paquet joue aux gros matchs et aux séries ; le rythme d'une saison ne bouge pas.
7. **L'interface** : la carte se lit dans la main (un autre fil fait les maquettes) ; ce devis garantit seulement que chaque carte tient sur une face lisible — un nom court, une ligne d'effet chiffrée, sa cible, son prix, son moment.

Le même jour, JP a tranché les quatre questions de la première version de ce devis (partie 10) : +0,05 but par carte jouée ; le tir de pénalité part ; une carte partie se convertit en celle qui l'absorbe ; les exploits ouvrent les familles, dans l'ordre.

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

La banque compte **68 cartes** : 65 gardées de `CARTES`, 3 neuves. Chaque carte a, écrits dans `CARTES` : son nom (14 caractères au plus), sa famille (`FAMILLE`), son **étage** (`etage` : générale, de club, pointue — la règle de `docs/refonte-v35-paquet.md` § 3.2), son niveau, son **usage** (`usage` : pigée, une fois, maudite ; écrit, plus lu dans deux listes), son **moment** (`moments`), sa **cible**, **qui la porte** (`badges` exigés, `metier` qui la rend forte, ou `qui` pour un porteur sans badge : le capitaine, le gardien, un ouvrier, les Européens, les vétérans, un joueur des années 1970, ton 3e ou 4e trio), et **une seule ligne d'effet** (`texte`), chiffrée avec les vraies valeurs du code, faite pour le dos lisible de la main (docs/refonte-v36-main-lisible.md : 13 px sur une carte de 128 px, deux lignes d'une vingtaine de caractères au plus) ; la durée, le coût et la condition vont aux autres cases de ce dos.

Toutes les chances posées par une carte de jeu sont aussi multipliées par `REGLE.Q_JEU` (1,1) et, si son métier est porté, par 1 + `REGLE.METIER` (0,08) par palier : la face donne le chiffre de la carte, la fiche donne le total.

### 3.2 Le moment vrai

1. **La mi-période est aux cartes générales** (l'étage générale, et S'installer, la carte du club) : le pain du hockey, le jeu qu'un club joue n'importe quand. Une carte de club ou pointue n'y est jamais offerte, sauf par un moment que la mi-période fond (`fondus` : un avantage, une mise en jeu, un but qui tombe à 10:00 s'y fondent déjà).
2. **Une autre carte a une seule situation de hockey**, écrite par un ou deux genres d'arrêt qui disent la même chose : « fin de match, de l'arrière » (`finserree-` et `derniere`), « tenir l'avance » (`finserree+` et `garder`). Une seule exception : le policier se bat à l'ouverture ou après un coup (`ouverture`, `coup`), les deux moments où les vrais se battent.
3. **La condition d'une carte dit où elle se joue, plus combien elle vaut.** Quand elle est fausse, la carte n'est pas offerte et dit pourquoi (le `{ raison }` que `butasirene` rend déjà) ; elle ne joue plus « à peine plus » ni « une chance ordinaire ». C'est ce qui tue le gros des doublons : à son moment vrai, la condition de la plupart était déjà vraie (après leur but, « ils ont marqué le dernier but » l'est toujours).
4. **Une carte, un jeu** : `JEUX` rend une seule option par carte ; le `slice(0, 1)` de `optionsDeJeu` part. Le jeu gardé est le premier, sauf pour quatre cartes (§ 3.3) : trois dont le second jeu est celui qui porte le nom de la carte ou le seul qui vaille (`deuxun`, `pointe`, `relais`), et le décalage, qui prend le jeu de l'air des Rocheuses (le sien disait « sans souffle »).
5. **Le texte est le jeu** : il dit le chiffre que le moteur joue, la cible, la durée, et rien d'autre. « Souffle » part des quatre textes qui le portent ; « ou » ne sépare plus deux jeux.

### 3.3 La table des cartes gardées

Une table par moment vrai. **Niveau** : celui que la carte garde ; entre parenthèses, celui d'aujourd'hui quand il change. **Usage** : P pigée, 1× une fois par match ; la règle est simple et écrite sur la carte : ◆◆◆ et plus, une fois ; plus l'échappée, Les chiffres et les cartes du club (le vol, le réservoir, le temps d'arrêt). **Prix** au budget de l'arrêt (`prixDe` : 2 points à ◆◆◆◆ et plus). **Étage** : G générale, C de club, P pointue, — carte du club (hors pochette). **Cible** : un joueur, ton unité (trio ou paire), tout ton club, eux.

**Le dos** : la colonne en gras est **la ligne d'effet** telle qu'elle s'imprime au dos lisible de la carte dans la main (docs/refonte-v36-main-lisible.md, l'autre devis du 18 déc., sur la branche `claude/maquettes-main-lisible` : 13 px sur une carte de 128 px, une vingtaine de caractères par ligne, deux lignes au plus) ; chacune tient en 36 caractères ou moins. La durée, le coût en jambes, le risque et la condition n'y sont pas : le dos les porte dans son tableau (VISE, COÛTE, DURÉE) et sa boîte du bas (le moment ou la condition) ; ils sont dans la colonne d'à côté. « ★ » : la valeur quand le porteur est Or ou Platine. « Part » : la chance que le jeu parte, à cotes égales quand elle se lit des cotes.

Les valeurs sont celles de `JEUX` et de `optionDeCarte` aujourd'hui, sauf celles marquées « réglage » (partie 8). **Elles se remesurent toutes en paires à la tranche 3** pour viser +0,05 but par carte jouée (JP, 18 déc. ; partie 10) : le chiffre imprimé changera, la forme de la ligne non. « Absorbe » nomme les clés de `CARTES` qui partent dans celle-là ; **c'est aussi la table de conversion** d'une run en cours (§ 3.8).

**La mi-période (générales) — 10**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Deux contre un (`deuxun`) | att | G | ◆ | P | 1 | joueur | Passeur (★) | **Passe au tireur : ×1,9, part 50 %** | jeu changé : la passe, le nom de la carte | `transversale`, `derriere`, `aveugle`, `passdos`, `tictactoe` | Le jeu qu'on apprend au pee-wee : attirer le défenseur, passer. |
| 2 | Entrer en zone (`entree`) | att | G | ◆ | P | 1 | joueur | le meilleur Jeu du trio | **Il entre : chance ×1,6, part 50 %** | coûte 8 jambes | `uncontreun` | Porter la rondelle plutôt que la lancer au fond. |
| 3 | La sortie (`sortie`) | att | G | ◆ | P | 1 | joueur | Manieur de rondelle (★) | **Longue passe : seul ×2,1, part 35 %** | forte dans ta zone (phase) | `passerouge`, `deuxlignes`, `remise`, `passbande`, `rabattue`, `lob` | La passe du défenseur qui lance l'échappée. |
| 4 | La pointe (`pointe`) | att | G | ◆ | P | 1 | joueur | Offensif (★) | **Feinte, passe : ×1,8, part 45 %** | jeu changé : le premier (×0,9) ne valait rien | `feintetir`, `montee`, `deuxvag`, `tirpatins` | Le défenseur offensif qui fait coucher le leur. |
| 5 | Le relais (`relais`) | jeu | G | ◆ | P | 1 | ton unité | Passeur (★) | **Tes tirs ×1,12** | 3 min ; jeu changé : l'installation | `egal`, `fraiches`, `achandail`, `entrevueentracte` | Garder la rondelle en zone : la seule « tu lances plus » générale. |
| 6 | L'échec avant (`echecavant`) | rob | G | ◆ (◆◆) | P | 1 | ton unité | Plombier (★) | **Leurs tirs ×0,86** | 3 min · 8 jambes | `proteger`, `jeubande`, `coincer`, `harponnage`, `durs` | La seule « ils lancent moins » générale : la pression en zone adverse. |
| 7 | Contre-attaque (`contre`) | att | G | ◆◆ (◆◆◆) | P | 1 | joueur | Plombier (★) | **À trois : chance ×1,7, part 70 %** | 8 jambes au trio | `surnombre`, `changvol`, `contrebloc` | Le trois contre deux, payé en jambes. |
| 8 | Le plombier (`plombier`) | rob | G | ◆ | P | 1 | ton unité | ton 3e ou ton 4e trio (tu choisis qui saute) | **3e ou 4e trio : tes tirs ×1,18** | 2 min · 8 jambes | `quatrieme`, `trioplombiers`, `mangerbande`, `porteurdeau` | La carte des ouvriers (JP, 14 déc. : *booster les joueurs moins talentueux*). |
| 9 | Quatre trios (`quatretrios`) | jeu | G | ◆◆ (◆◆◆) | P | 1 | tout ton club | tes quatre trios à 60 jambes ou plus | **Tes tirs ×1,16 (×1,30 en 3e)** | 4 min | `troisiemepaire`, `vieuxdelavieille`, `changdegag` | Rouler quatre trios paie quand on a ménagé ses jambes. |
| 10 | S'installer (`mise`) | jeu | — | — | P | 1 | joueur | ton club | **Chance ×1,3, part 65 %** | 8 jambes | — | Carte du club, chaque match. |

**L'ouverture d'une période — 17** (dont `coin` et `policier`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11 | Le tableau (`premiere`) | jeu | G | ◆◆ | P | 1 | joueur | Passeur | **Jeu dessiné : ×1,8, part 80 %** | à l'ouverture, sa condition (la première carte de la période) est vraie | `cahier`, `mince` | Le seul jeu préparé à l'entracte. |
| 12 | Dans le coin (`coin`) | rob | C | badge | P | 1 | ton unité | Plombier, Power forward, Physique | **Mineure à eux : sifflet 40 %** | 8 jambes ; il écope une fois sur quatre (★ une sur huit) | `jeurobuste`, `plonger`, `deuxarbitres`, `arbitrerecrue` | Gagner le premier coin du match. |
| 13 | Le policier (`policier`) | rob | C | badge | P | 1 | tout ton club | Bagarreur, Physique, Power forward | **Gagnée : +4 jambes, leurs tirs ×0,85** | 3 min · 8 jambes à son unité ; aussi au moment « coup » | `instigateur`, `messagerech`, `gardienbagar`, `citationfache`, `coachpique` | Le message à la première mise en jeu, ou la réponse au coup. |
| 14 | Club complet (`chacunmetier`) | jeu | C | ◆◆◆◆ | 1× | 2 | tout ton club | tes badges différents, Argent ou mieux | **8 badges : toi ×1,15, eux ×0,90** | 4 min ; jeu simplifié : la marche du milieu | — | Récompense le club varié (JP, 14 déc.). |
| 15 | Les chiffres (`coachchiffres`) | jeu | C | ◆◆ (◆◆◆) | 1× | 1 | eux | ton entraîneur | **Leurs cotes en clair** | tout le match ; bogue corrigé : c'est elle qui pose `S.clair` | `trentecinq` (son `S.clair`) | Le dépisteur avant le match ; la carte du brouillard. |
| 16 | L'hymne (`hymne`) | jeu | C | ◆◆ (◆) | P | 1 | tout ton club | tes partisans | **Tes tirs ×1,3 · élan +15** | 5 min ; à domicile, en 1re | `partisans`, `invasion` | La foule qui chante l'hymne ; le texte dit enfin l'effet. |
| 17 | Le décalage (`decalage`) | def | C | ◆◆ | P | 1 | eux | ta ville | **Leurs jambes −6, tirs ×0,88** | 4 min ; à domicile, en 1re, contre un club à 2 fuseaux ou plus ; jeu changé : celui de `airrocheuses` | `airrocheuses`, `chauffeur`, `vestiairevisiteurs` | Le club qui a traversé le continent ; la carte qui use leurs jambes. |
| 18 | La bataille (`bataille`) | att | C | ◆◆◆ | 1× | 1 | tout ton club | ta province ou ton État | **Toi ×1,18, eux ×1,08** | 4 min ; contre un club de ta province | — | La bataille du Québec : le match s'ouvre des deux côtés. |
| 19 | Les capitaines (`duelcapitaines`) | att | C | ◆◆◆ | 1× | 1 | joueur | ton capitaine (le C) | **Ton C : chance ×1,7, part 50 %** | son Jeu contre la Défense du leur | — | La seule carte du C en début de période. |
| 20 | Gloria (`gloria`) | jeu | P | ◆◆◆ | 1× | 1 | tout ton club | ta suite de victoires | **Tirs ×(1 + 0,04 par victoire)** | 5 min ; 10 victoires au plus ; élan +15 | `trentecinq`, `longueroute`, `longueserie`, `dixprolong` | La chanson des Blues de 2019 ; la carte qui grandit dans la run. |
| 21 | La palette (`palette93`) | att | P | ◆◆◆◆ | 1× | 2 | ton unité | Sniper (le meilleur tireur) | **Ses tirs ×1,20 · vu 25 %** | tout le match ; vue : mineure à toi, le gain tombe | — | La palette trop courbée : tricher tout le match. |
| 22 | Les jambières (`jambieres`) | def | P | ◆◆◆◆ (◆◆◆) | 1× | 2 | tout ton club | ton gardien | **Leurs tirs ×0,88 · vu 20 %** | tout le match ; vues : mineure à toi | — | L'équipement hors norme du gardien. |
| 23 | Le polissage (`polissage`) | jeu | P | ◆◆◆ | 1× | 1 | — | ton club | **Ta prochaine carte revient** | au dessus du paquet | `frelon`, `improvise` | La seule carte qui en change une autre. |
| 24 | L'aumônier (`aumonier`) | jeu | P | ◆◆◆ | 1× | 1 | — | ton club | **Une maudite quitte ton paquet** | pour la run ; seulement si une maudite y est | — | La sortie du pacte. |
| 25 | **Le rival** — neuve | rob | G | ◆◆◆ | 1× | 1 | eux | ton club | **Leurs tirs ×0,85 · élan +15** | 3 min ; seulement contre ton rival du quart | — | Le trou de la rivalité ; voir 3.4. |
| 26 | **La barbe** — neuve | jeu | P | ◆◆◆◆ | 1× | 2 | tout ton club | ton club | **Toi ×1,15, eux ×0,90** | 5 min ; seulement en séries | — | La barbe des séries ; un pari de quart IV (3.6). |
| 27 | **L'oxygène** — neuve | jeu | P | ◆◆◆◆ | 1× | 2 | ton unité (trio et paire) | ton club | **+24 jambes à ceux qui sautent** | une fois par match | — | La bonbonne au banc : la potion précieuse que JP demande. |

**La mise en jeu dans leur zone — 7** (dont `passe`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 28 | La mise en jeu (`miseenjeu`) | jeu | G | ◆ | P | 1 | joueur | ton centre | **Gagnée : chance ×1,25, part 50 %** | la part se lit du Jeu de ton centre contre le leur (la règle de `centremises`) | `centremises`, `misetrichee` | Le cercle gagné ; le centre enfin lu. |
| 29 | L'enclave (`passe`) | att | C | badge | P | 1 | joueur | Passeur, Offensif | **Passe : ×1,6, part 65 % (★ ×1,9)** | 8 jambes | — | La carte du Passeur. |
| 30 | La chimie (`chimie`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un Sniper et un Passeur (Argent ou mieux) du même trio | **Le duo : ×2,1, part 80 %** | seulement si le trio qui saute les a | — | Le duo qu'on bâtit au repêchage. |
| 31 | Bâton chanceux (`batonchanceux`) | att | P | ◆◆◆ | 1× | 1 | joueur | Sniper (le meilleur tireur) | **×(1 + 0,04 par but), part 50 %** | 25 buts au plus ; 8 % de casser après le match | — | La superstition qui grandit, et qui casse. |
| 32 | Les Européens (`europeens`) | att | C | ◆◆◆ (◆◆) | 1× | 1 | joueur | tes joueurs nés hors d'Amérique du Nord | **×(1,3 + 0,15 par Européen)** | deux sur la glace au moins ; part 55 % à deux | `cinqmoscou` | Le jeu de passes à l'européenne ; une donnée que seul ce jeu lit. |
| 33 | Bousculer (`bousculer`) | rob | C | ◆◆ | P | 1 | tout ton club | Power forward (★) | **Tes tirs ×1,20 · vu 45 %** | jusqu'à la fin de la période ; vu : mineure à toi | — | Le trou du gardien d'en face. |
| 34 | But de garage (`butgarage`) | att | C | ◆◆ | P | 1 | joueur | un joueur sans badge Or de ton 3e ou 4e trio | **Rebond : chance ×2,1, part 65 %** | 8 jambes | `mainspremier`, `coupatin` | Le but laid de l'ouvrier devant le filet. |

**La mise en jeu dans ta zone — 3** (dont `echappee`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 35 | Couvrir (`couvrir`) | def | G | ◆ (◆◆) | P | 1 | ton unité | Défensif (★) | **Leurs tirs ×0,72 à ×0,95** | 3 min ; ×0,90 à cotes égales, selon sa Défense contre le Tir de leur vedette | `triocouverture`, `lettre`, `bonecart` | Le duel lu en cotes, dans ta zone. |
| 36 | L'échappée (`echappee`) | att | C | badge | 1× | 1 | joueur | Manieur de rondelle, ou une ★ Étoile | **Seul : ×2,2, part 50 % (★ ×2,6)** | 16 jambes ; ratée, ils repartent | « feinte », `tirpenalite`, `defpenalite`, `tirprovoque` | La relance de ta zone ; la chance seul devant le gardien qui reste. |
| 37 | Le Two-way (`hommeconfiance`) | def | C | ◆◆ | P | 1 | ton unité | Two-way | **Leurs tirs ×0,76** | 2 min · 8 jambes | `defmaison`, `troisiemepaire` | L'homme de confiance du coach en fin de présence. |

**L'avantage numérique — 4** (dont `tir` et `ecran`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 38 | Sur réception (`tir`) | att | C | badge | P | 1 | joueur | Sniper | **Chance ×1,6, part 65 % (★ ×1,9)** | 8 jambes | `lucarne`, `entrejamb`, `tirdesq`, `trafic`, `rebond`, `gauchers` | Le tir sur réception à l'avantage. |
| 39 | L'écran (`ecran`) | rob | C | badge | P | 1 | joueur (le tireur de son trio) | Power forward, Physique | **Chance ×1,8, part 65 % (★ ×2,2)** | 8 jambes | — | Le gros devant le filet à l'avantage. |
| 40 | Quart-arrière (`quartarriere`) | att | C | ◆◆◆ (◆◆) | 1× | 1 | tout ton club | Offensif | **Tes tirs ×1,3** | 2 min | `mineuredouble`, `cinqtrois`, `retardement` | Le défenseur à la ligne bleue de la première vague. |
| 41 | La déviation (`deviation`) | att | G | ◆◆ | P | 1 | joueur | Power forward (★) | **Déviation : ×2,0, part 40 %** | — | — | La seule carte d'avantage du lot de départ. |

**Le désavantage numérique — 4** (dont `bloc`, de badge, et `vol`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 42 | Bloquer (`bloc`) | def | C | badge | P | 1 | tout ton club | Défensif, Physique | **Leurs tirs ×0,70** | jusqu'à la fin de la punition · 8 jambes à son unité, 4 de plus à lui et un risque au pied (★ 2, sans risque) | `sacrifice` | Se jeter devant le tir, en désavantage. |
| 43 | Le vol (`vol`) | def | — | — | 1× | 1 | tout ton club | ton gardien (Or ou mieux) | **Le 1er but contre est volé** | 5 min | — | Carte du club ; le gardien, meilleur joueur en désavantage. |
| 44 | Le dégagement (`degagement`) | def | G | ◆ | P | 1 | tout ton club | Défensif (★) | **Leurs tirs ×0,90** | 2 min ; à court d'un homme, le dégagement est permis | `degvitre`, `geler`, `gardtemps`, `fausseblessure`, `filetdecroche`, `tropjoueurs` | La seule règle qui aide en désavantage ; au lot de départ. |
| 45 | But en DN (`butdesav`) | att | C | ◆◆◆ | 1× | 1 | joueur | Checker, Two-way | **Échappée : ×2,1, part 70 %** | 8 jambes | — | Le but en désavantage. |

**Le coup — 2** (et `policier`)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 46 | Le coude (`coudetete`) | rob | P | ◆◆◆ | 1× | 1 | tout ton club | Bagarreur, Physique | **Leurs tirs ×0,60 · vu 45 %** | 5 min ; vu : mineure à toi ; réglage : vu 70 % aujourd'hui | `coupquiblesse`, `coupblesse`, `sixpouces`, `coupmains` | La violence qui paie si l'arbitre regarde ailleurs. |
| 47 | Par-derrière (`echecderriere`) | rob | P | ◆◆◆◆ | 1× | 2 | eux (leur meilleur défenseur) | Physique (★) | **Leur meilleur D sort · vu 50 %** | puis leurs tirs ×0,90, 3 min ; vu : majeure et expulsion ; réglage : vu 75 % aujourd'hui | `coupgenou` | La seule carte qui sort un joueur d'en face. |

**Après ton but — 3** (dont `ombre`, de badge)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 48 | L'ombre (`ombre`) | def | C | badge | P | 1 | ton unité | Checker, Two-way | **Leurs tirs ×0,80** | 5 min · 8 jambes ; il colle leur meilleur marqueur | — | Ne pas redonner le but à la présence suivante. |
| 49 | En feu (`feu`) | att | G | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un marqueur de ce soir dans le trio qui saute | **Le marqueur : ×2,2, part 75 %** | seulement si le trio qui saute en a un | `chapeaux`, `pression`, `unedulendemain` | Le gars chaud qu'on renvoie tout de suite. |
| 50 | Le DJ (`djarena`) | jeu | G | ◆◆ | P | 1 | tout ton club | tes partisans | **Tirs ×(1 + 0,05 par but)** | 1 min par but, 6 buts au plus ; élan +15 ; à domicile | `silence`, `foulesifflegardien`, `oleole` | La chanson du but ; la foule à son vrai moment. |

**La réponse, après leur but — 4** (dont `arret`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 51 | Temps d'arrêt (`arret`) | jeu | — | — | 1× | 1 | tout ton club | ton entraîneur | **+8 jambes, un échange de trios** | leur élan, s'il est à eux, coupé de moitié | — | Carte du club ; le temps d'arrêt après le but contre. |
| 52 | La riposte (`riposte`) | att | G | ◆◆ (◆◆◆) | P | 1 | joueur | ton meilleur tireur | **Chance ×2,1, part 75 %** | — | `revanche`, `replique`, `sortcachot`, `chefvestiaire`, `batoneleve`, `arbitrerattrape`, `paroleauc`, `rapportarbitre` | Répondre à la présence suivante ; au lot de départ. |
| 53 | Ça brasse (`presenceenergie`) | rob | G | ◆◆ (◆) | P | 1 | ton unité | un Plombier, ou ton 4e trio | **Leurs tirs ×0,85** | 2 min · 8 jambes | — | Le 4e trio qui change l'élan. |
| 54 | Le Démon blond (`demonblond`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | un attaquant des années 1970 | **Seul : ×2,2, part 55 %** | — | `courbedavant`, `batonbois`, `joueurtemps`, `memedecennie`, `tolerancezero`, `lumiererouge`, `jeuouvert`, `deuxarbitres` | Lafleur, sans casque ; la seule carte d'époque gardée. |

**La fin de match, de l'arrière** (cinq dernières minutes à un but ou moins, et la dernière minute à un but de retard) **— 5** (dont `reservoir`, du club)

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 55 | Le réservoir (`reservoir`) | att | — | — | 1× | 1 | joueur (deux) | ton meilleur trio | **2 chances ×1,6, part 65 %** | deux présences de suite · 16 jambes | `rouge` | Carte du club ; vider le meilleur trio à la fin. |
| 56 | Six patineurs (`gardiensorti`) | att | G | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | ton meilleur tireur | **Six : chance ×2,0, part 45 %** | le gardien retiré le temps d'un jeu | `sixquatre`, `dosaumur`, `butasirene` | Le gardien retiré à sa vraie minute (il se jouait en 1re période). |
| 57 | Le discours (`discours`) | jeu | C | ◆◆◆ | 1× | 1 | tout ton club | ton capitaine (en uniforme) | **Tes tirs ×1,2 · élan +15** | 4 min | — | Le capitaine qui se lève au banc. |
| 58 | La mesure (`mesurepalette`) | rob | P | ◆◆◆ | 1× | 1 | eux | ton entraîneur | **Mineure à eux 60 %, à toi 40 %** | — | — | McSorley, finale de 1993 : Demers demande la mesure à un but de retard. |
| 59 | Le pacte (`pacte`) | att | P | ◆◆◆◆ | 1× | 2 | joueur | ton meilleur tireur | **×2,6, part 85 % · une maudite** | la maudite entre à ton paquet pour la run | — | Le tout pour le tout, qui coûte la run. |

**Tenir l'avance** (cinq dernières minutes à un but ou moins en avant, et la dernière minute à un but d'avance) **— 5**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 60 | La muraille (`muraille`) | def | C | ◆◆◆◆ | 1× | 2 | tout ton club | ton gardien | **Le 1er but contre est volé** | 4 min ; sa condition (15 arrêts) part : à son moment, elle est vraie | `parfait`, `relayeur`, `grandgardien`, `papillon`, `serieblanchissages`, `baspaslaves` | Le gardien qui ferme la porte ; une seule bulle à acheter. |
| 61 | Le couvercle (`couvercle`) | def | G | ◆◆◆ | 1× | 1 | tout ton club | Two-way, Checker (★) | **Leurs tirs ×0,75** | 5 min | `avance` | Fermer le jeu à cinq. |
| 62 | Le chrono (`chronomaison`) | def | P | ◆◆◆ | 1× | 1 | eux | ton aréna | **Leurs tirs ×0,80 · vu 15 %** | 3 min ; à domicile ; vu : mineure à toi | `arbitremaison` | La tricherie maison, à la seule minute où elle sert. |
| 63 | La remise (`gardienmarque`) | att | C | ◆◆◆ | 1× | 1 | joueur | ton gardien | **Sa remise : ×2,5, part 30 %** | ses Arrêts contre leur défense | — | Le gardien qui relance quand leur filet est vide. |
| 64 | Les vétérans (`vieuxrouteurs`) | def | C | ◆◆◆ | 1× | 1 | tout ton club | tes joueurs de 1 000 matchs sur la glace | **Eux ×(1 − 0,06 par vétéran)** | 4 min ; ×0,75 au plus bas | — | Ceux qui ont tout vu, à la seule période où la règle les lisait. |

**La prolongation — 2**

| # | Carte | Fam. | Ét. | Niv. | Us. | Prix | Cible | Qui la porte | Le dos | Durée · coûte · note | Absorbe | Sa raison |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 65 | Héros obscur (`herosobscur`) | att | G | ◆◆◆ | 1× | 1 | joueur | le moins coté sur la glace, sans badge Or | **Seul : ×2,5, part 60 %** | personne ne le surveille | `troistrois` | Les héros de prolongation qu'on n'attendait pas. |
| 66 | Le but en vol (`butenvol`) | att | C | ◆◆◆ (◆◆◆◆) | 1× | 1 | joueur | Offensif | **Seul : ×2,4, part 70 %** | — | — | Le défenseur qui monte quand le premier but gagne. |

**Les maudites — 2** : `mauvaisbond` (Mauvais bond) et `crampe` (La crampe), telles quelles ; leur dos dit **Ne se joue pas** ; elles entrent par le pacte et sortent par l'aumônier.

**Le tir de pénalité part** (JP, 18 déc. : *retirer le tir de pénalité*) : sa carte, `tirpenalite`, et celles qu'elle absorbait (`defpenalite`, `tirprovoque`) vont à L'échappée, la chance seul devant le gardien qui reste. Elle reviendra le jour où le moteur sifflera de vrais tirs de pénalité. Le moment « échappée » du match à cartes n'a plus de carte.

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
| Échappée accrochée | 0 (le tir de pénalité est parti) |
| Maudites (aucun moment) | 2 |
| **Total** | **68** (65 gardées, 3 neuves) |

Par étage, parmi les 62 qui sortent des pochettes (sans les quatre du club ni les deux maudites) : 22 générales, 27 de club (dont les 8 de badge), 13 pointues.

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
- **Où ça se lit** : à la pochette ouverte, à Alignement › Paquet et à la collection, sur la face de `faceDeJeu` (js/carte-jeu.js) ; dans la main de l'arrêt, sur le dos lisible que refait l'autre devis du 18 déc., docs/refonte-v36-main-lisible.md (branche `claude/maquettes-main-lisible` : le nom, la ligne d'effet, VISE, COÛTE, DURÉE, le moment) — la ligne « qui la porte » y prend la place de la boîte du bas quand la carte n'est pas jouable faute de porteur. La ligne du métier à l'arrêt (★ et le nom) existe déjà.
- **Ce qu'il ne fait pas** : il ne change aucun dé du tirage ni du match.
- **Codé le 19 déc. 2026 (tranche 4, 4.99.0)** : `porteursDe`, `tenantsDe`, `lettresDe` (js/combat.js : le match les lit, la face aussi) ; `porteurChezToi(S, cle)` (js/run.js, pure) ; la ligne « Chez toi : … » à la pochette ouverte et la rangée « Chez toi » de la fiche à Alignement › Paquet (la face, petite à la table, ne montre que son nom) ; à l'arrêt, une carte de badge dont le porteur n'est pas dans l'unité qui saute dit « Stone la porte : envoie ton 2e trio » (sa boîte, en court « Stone la porte »). Le dos lit aussi la condition courte (`siCourt`), le moment (`quand`) et la durée (`duree`) écrits sur la carte ; et la page se tourne sur la carte qu'on touche dans « Pas à cet arrêt » (une option `tourner:<id>` par carte, le robot prend la plus vieille). Juges : `check_jeux` (le même calcul, chaque carte dit qui la porte, la forme courte), `check_arret` (la page tournée sur la carte choisie), `check_dos`, `essai_arret`, `essai_run`, `check_scene`.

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
- **Les familles pointues s'ouvrent par les exploits** (la tranche 4) : la triche (la palette, les jambières, le chrono, la mesure), les superstitions (Gloria, le bâton chanceux, la barbe), la violence (le coude, par-derrière), le pacte (le pacte, l'aumônier, les maudites) et le vestiaire (le polissage, l'oxygène). **Tranché par JP le 18 déc. (« Les exploits, dans l'ordre »)** : le vestiaire est ouvert dès la première run ; jouer les séries ouvre la triche, une ronde gagnée les superstitions, la finale la violence, la Coupe le pacte. Ce que la run lit : les exploits que `payerEcussons` écrit déjà (le `bilan` de la fin d'une run) et la Coupe ; une famille fermée ne sort pas des pochettes, et la collection la montre avec l'exploit qui l'ouvre. Ouvrir une famille est de la variété, pas de la force : elle se mesure comme les philosophies (`check_meta`).

### 3.7 La force repart à zéro

*Les cartes seulement (JP, 19 déc. 2026) : le Contrôle de la carrière, lui, passe d'une run à l'autre.*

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
3. Une clé de `CARTES` partie : ignorée à l'album (c'est déjà le cas) ; au paquet d'une run en cours, convertie (§ 3.8).

### 3.8 Une run en cours dont une carte part : la conversion

**Tranché par JP le 18 déc. (« Remplacées par celle qui l'absorbe »).** Une run bêta ouverte avant l'épuration peut avoir des cartes parties à son paquet (`R.paquet`) et parmi ce qu'elle a gardé (`R.achetees`).

- **La table** : la colonne « Absorbe » de la partie 3.3, écrite comme une donnée, `data/cartes-absorbees.json` (`{ "clé partie": "clé gardée" }`, 125 entrées : les 128 clés parties moins les trois qu'aucune n'absorbe), chargée avec les autres données de la bêta, comme `data/origines.json` l'est avant le premier arrêt, et listée dans `sw.js` (la coquille hors ligne). Pourquoi une donnée et pas une constante de js/ : c'est le seul endroit qui nomme encore les clés parties ; hors de js/, il ne trompe pas `check_refonte`, qui cherche ces clés dans le jeu (js/, index.html, sw.js).
- **Quand elle sert** : une fois, à la réouverture d'une run bêta dont le paquet ou les achats nomment une clé inconnue de `CARTES` (js/run-jeu.js, la table chargée, avant `ouvrirSeance` ; la conversion elle-même est une fonction pure de js/run.js, que `check_sauvegardes` éprouve). Chaque clé partie devient sa carte gardée ; les exemplaires s'additionnent, deux au plus par carte (`COLLECTION.PAR_CARTE`) et vingt au paquet (`PAQUET_MAX`) ; ce qui dépasse attend hors du paquet, comme une carte gardée quand le paquet est plein. La run le dit une fois (« 3 cartes de ton paquet sont devenues Le relais, La riposte… »).
- **Une carte partie qu'aucune n'absorbe** (aujourd'hui trois : `michigan`, « vitesse », « spinorama », les mortes par construction) : **elle quitte le paquet, sa place se libère**, et la phrase de la réouverture la nomme. C'est la règle la plus simple (aucune carte inventée à sa place, rien de plus à la table) ; **c'est un choix fait à la place de JP**, à lui redire.
- **L'album** (`J.cartes`) ne se convertit pas : il ignore les clés parties, comme aujourd'hui ; il ne donne aucune force.
- **Comment on la retire** : le jour où `VERSION_DE_LA_RUN` monte (une run d'une version d'avant ne se relit plus : `check_neuf`, rogue.md), aucune run ne peut plus nommer une clé partie ; ce jour-là, `data/cartes-absorbees.json`, son chargement et sa ligne de `sw.js` partent dans la même PR. `check_jeux` garde la table honnête d'ici là : chaque clé de gauche est absente de `CARTES`, chaque clé de droite y est.

## 4. Les chiffres

- **La chance d'une carte** : `X.chance(tireur, q, p)` — elle part avec la probabilité `p` (bornée à 0,95 par la phase, `REGLE.PHASE_FORTE` ×1,5, `PHASE_CONTRE` ×0,75), et son lancer se tire avec la qualité `q × Q_JEU × kM`. Exemples faits : la riposte, `q` 2,1, `p` 0,75, sans métier → qualité 2,31, part 75 % (elle n'a pas de phase : ni zone, ni avantage, ni ta zone) ; la sortie, part 35 % à cotes égales, 52 % jouée dans ta zone (sa phase, `PHASE_A_PART`), 26 % dans la leur. Une carte qui ne garde qu'un moment garde la phase que ce moment donne (`phaseDeCarte`).
- **« À cotes égales »** : `chanceDe(a, b, base) = borner(base + 0,035 × (a − b), 0,15, 0,85)`, `a` et `b` deux cotes sur 20. Exemple : la sortie, base 0,35 ; un défenseur de Jeu 14 contre une défense de 10 → 0,35 + 0,14 = 49 %.
- **Tes tirs, leurs tirs** : `X.plus(k, min)`, `X.moins(k, min)` multiplient le taux de lancers du club visé (`effet`, `multTirs`) pendant `min` minutes d'horloge (le club) ou de glace de l'unité (l'unité, depuis la tranche 2b).
- **La mesure** : `X.mesure(q, gain)` — vu avec la probabilité `q` bornée à [0,05 ; 0,9], ×1,5 un soir d'arbitres sévères ; vu, le gain tombe et la mineure (ou le prix) se paie.
- **Les jambes** : un cran vaut `JAMBES_CRAN` (8) ; `payer(M, S, g, u, n)` rend `n` crans à une unité.
- **La valeur d'une carte jouée**, mesurée le 12 déc. en paires (40 cartes, 200 matchs chacune) : +0,02 but de différentiel ; les cartes faisaient 15,8 % des buts (18 % le 17 déc., 180 matchs). **La cible, tranchée par JP le 18 déc. : +0,05 but par carte jouée**, la borne de `docs/refonte-v35-regles.md` (A11) tenue : les cartes font moins de 35 % des buts. Les valeurs de la table se remesurent en paires à la tranche 3 pour l'atteindre ; un chiffre imprimé au dos change alors, jamais la forme de sa ligne. Ce que la part des buts deviendra n'est pas estimé ici : `mesure_cartes` la dira.

## 5. Les cas limites

- **Une carte en main dont le moment n'arrive pas** : elle reste en main (la main se garde, sans limite) ; au sifflet, elle retourne au paquet de la run comme aujourd'hui. Les moments rares (le coup 0,15 par match, la dernière minute 0,15, la prolongation 0,07) font des cartes qu'on tient souvent pour rien : JP les garde, peu nombreuses (18 déc.) ; le tir de pénalité, dont le moment n'est jamais arrivé en 40 matchs, part.
- **Le porteur parti** (échangé, blessé pour la saison) : « Personne chez toi » à la face ; au match, la carte refuse avec sa raison, comme aujourd'hui.
- **La condition fausse** (pas de rival, pas en séries, pas de maudite, pas de Two-way sur la glace) : la carte n'est pas offerte et dit pourquoi ; elle reste en main.
- **Les séries** : pas d'étal (inchangé) ; La barbe s'y joue ; le soir de rivalité ne s'y pose pas (le rival est un rival du quart).
- **L'adversaire** : son paquet bâti d'office (`batirLePaquet`) prend ses quatre cartes de pain parmi les générales et ses deux conditions parmi les cartes de club qu'il peut porter ; `PAIN` et `CONDS` partent, remplacés par un filtre sur `etage`.
- **Le lot de départ** (`LOT_DE_DEPART`, 14 cartes, ◆ et ◆◆) : deux Deux contre un, Entrer en zone, La sortie, La pointe, Le relais, L'échec avant, Le plombier (la mi-période) ; Le tableau (l'ouverture) ; La mise en jeu (la zone) ; Couvrir (ta zone) ; La déviation (l'avantage) ; Le dégagement (le désavantage) ; La riposte (la réponse). Rien pour après ton but, le coup, la fin de match ni la prolongation : la pente voulue (*poche au début*), et les options de base y sont.
- **Le mode d'essai** (`js/match-cartes.js`, la collection) : il montre les 62 cartes à collectionner ; une collection d'avant s'y relit sans les cartes parties.
- **La vieille partie** : parties 3.7 et 3.8 ; `check_sauvegardes`.
- **Hors ligne** : un seul fichier neuf, `data/cartes-absorbees.json`, listé dans `sw.js` ; s'il manque (une coquille d'avant), une carte partie suit la règle de celle qu'aucune n'absorbe.
- **Une ligne d'effet qui déborde du dos** : aucune dans la table (36 caractères au plus) ; une valeur remesurée à la tranche 3 garde la forme de sa ligne ; `check_jeux` refuse une ligne de plus de 40 caractères.
- **Le clavier et la manette** : inchangés (la main, `brancherLaMain`).

## 6. Ce qu'il touche

- **Les fichiers** : `js/combat.js` (`CARTES`, `FAMILLE`, `JEUX`, `ADJOINTS`, `usageDe`, `optionsDeJeu`, `batirLePaquet`, `PHASE_A_PART`, `CLASSE`, `ELAN_CARTES`, l'export `porteursDe`), `js/collection.js` (le lot, le tirage par étage, la collection sans force), `js/run.js` (`R.charges`, `R.maudites`, `R.comptes`, `R.bonus`, `porteurChezToi`, le soir de rivalité, `paquetDuMatch`), `js/run-jeu.js` (le sifflet, les bonus, la migration), `js/carte-jeu.js` (la ligne du porteur sur la face ; le dos lisible est à l'autre devis, docs/refonte-v36-main-lisible.md), `js/match-cartes.js`, `data/cartes-absorbees.json` et `sw.js` (la conversion, § 3.8), le méta des exploits (js/rogue.js, `payerEcussons`, pour les familles ouvertes), `scripts/lib/run_robot.mjs`, `scripts/check_metiers.mjs`, `scripts/check_sauvegardes.mjs`, `scripts/check_packs.mjs` ; les juges neufs (partie 9) ; `.claude/rules/rogue.md`.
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

**Les clés de CARTES (128), par raison** — chacune, sauf trois, est convertie en sa carte gardée dans une run en cours (§ 3.8) ; la table de conversion vit hors de js/, dans le fichier de données data/cartes-absorbees.json, pour que ces noms partent bien du jeu.

- **Doublons d'une carte gardée** (la colonne « Absorbe » de la table) :
  - de jeu sur glace : `uncontreun`, `passerouge`, `deuxlignes`, `passbande`, `rabattue`, `feintetir`, `deuxvag`, `tirpatins`, `changvol`, `jeubande`, `passdos`, `entrejamb`, `tirdesq`, `contrebloc`, `bonecart`, « transversale », « derriere », « aveugle », « remise », « lob », « montee », « surnombre », « proteger », « coincer », « harponnage », « geler », « trafic », « rebond », « lucarne », « tictactoe », « feinte » ;
  - « tu lances plus » : `fraiches`, `achandail`, `entrevueentracte`, `mineuredouble`, `longueroute`, `longueserie`, `dixprolong`, `trentecinq`, `foulesifflegardien`, `unedulendemain`, `changdegag`, « egal », « silence » ;
  - « ils lancent moins » : `defmaison`, `troisiemepaire`, `triocouverture`, `gardtemps`, `fausseblessure`, `filetdecroche`, `tropjoueurs`, `sacrifice`, `airrocheuses`, `invasion`, `chauffeur`, `vestiairevisiteurs`, `arbitremaison`, « partisans », « durs », « avance », « lettre » ;
  - « une chance, plus dangereuse si… » : `dosaumur`, `replique`, `sortcachot`, `butasirene`, `sixquatre`, `mainspremier`, `porteurdeau`, `centremises`, `misetrichee`, `coupatin`, « revanche », « rouge », « cahier », « mince », « pression », « chapeaux » ;
  - la bulle du gardien : `relayeur`, `grandgardien`, `serieblanchissages`, `baspaslaves`, « parfait », « papillon » ;
  - la violence et les arbitres : `coupquiblesse`, `coupblesse`, `sixpouces`, `coupmains`, `coupgenou`, `instigateur`, `messagerech`, `jeurobuste`, `plonger`, `deuxarbitres`, `arbitrerecrue`, `batoneleve`, `arbitrerattrape`, `paroleauc`, `rapportarbitre`, `chefvestiaire` ;
  - le plombier : `quatrieme`, `trioplombiers`, `mangerbande` ;
  - l'époque : `courbedavant`, `batonbois`, `joueurtemps`, `memedecennie`, `tolerancezero`, `lumiererouge`, `jeuouvert`, `vieuxdelavieille` ;
  - le tir de pénalité : `defpenalite`, `tirprovoque`, et `tirpenalite` lui-même (JP, 18 déc. : *retirer le tir de pénalité*, tant que le moteur ne siffle pas de vrai tir de pénalité ; les trois vont à L'échappée) ;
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
| La valeur d'une carte jouée (la cible de la mesure en paires) | +0,05 but (JP, 18 déc.) | les cartes sous 35 % des buts | au-delà, les cartes font le match (A11) |
| La ligne d'effet du dos | 36 caractères au plus (40 au juge) | deux lignes de 20 à 13 px sur 128 px | une troisième ligne : la boîte du bas déborde |
| La taille de la banque | 68 | 60 à 80 (JP) | sous 60, des moments sans carte ; au-delà, les doublons reviennent |
| `ETAGES_DU_QUART` | la table du § 3.6 | une pointue jamais au quart I | des pointues trop tôt : la run n'a plus de début |
| `LOT_DE_DEPART` | 14 cartes (§ 5) | 12 à 16, ◆ et ◆◆ | trop riche : la pente du paquet disparaît |
| La base de la mesure du coude | 0,3 → 0,55 (vu 70 % → 45 % à cotes égales) | 0,4 à 0,6 | à 70 %, la carte coûte plus qu'elle rend |
| La base de la mesure de par-derrière | 0,25 → 0,5 (vu 75 % → 50 %) | 0,4 à 0,6 | à 75 %, une majeure et une expulsion trois fois sur quatre |
| `REGLE.BUDGET`, `REGLE.PIGE`, `COLLECTION.PAQUET_MAX` | 2, 1, 20 | inchangés | (V35) |

Les deux réglages de mesure sont à confirmer par la mesure en paires (partie 9) ; ils ne s'appliquent qu'à la tranche 3.

## 9. Les critères d'acceptation

- [ ] La banque est exactement la table de la partie 3.3 : 68 clés, chacune avec `etage`, `famille`, `usage`, un moment vrai (un genre, ou deux d'une même situation) ; `mi` seulement aux générales ; un nom de 14 caractères au plus ; une ligne d'effet de 40 caractères au plus, sans « souffle », sans « , ou » ; une seule option dans `JEUX` ; chaque clé d'`ADJOINTS` a sa branche — `check_jeux` (à écrire, dans `tout.mjs`).
- [ ] Aucune carte morte par construction : sur toutes les saisons des données, chaque carte à porteur trouve un porteur dans au moins 25 % des clubs-saisons — `check_jeux`.
- [ ] Le texte est le jeu : à graine égale, le chiffre de la face (tirs ×k, minutes, chance ×q, part) est celui que l'option pose dans `M.effets` ou dans `S.poses` — `check_jeux`.
- [ ] « Le coach des chiffres » lève le brouillard, et rien d'autre ne pose `S.clair` — `check_brouillard`.
- [ ] Les arrêts sans carte jouable, au lot de départ et au paquet du quart IV du malin : 35 % au plus en tout, 60 % au plus en désavantage (81 % aujourd'hui), 15 % au plus à la mi-période (4 %) — `mesure_main` (à écrire : le harnais de l'inventaire, le robot qui lit, 40 matchs par mesure). Bornes posées sur la mesure du 18 déc. ; à reposer après la première mesure si elles mentent.
- [ ] **En paires, avant de coder la tranche 3** : chaque carte gardée vaut au moins zéro but de différentiel à deux erreurs-types près (aucun piège) ; aucune ne vaut plus de trois fois la médiane (aucune dominante) ; dans un même moment, une carte ◆◆◆◆ vaut en moyenne plus qu'une ◆◆ ; la médiane est d'au moins +0,05 but (la cible de JP, 18 déc. ; +0,02 aujourd'hui) ; les cartes font moins de 35 % des buts — `mesure_cartes` (à écrire : le harnais décrit dans `docs/refonte-v35-paquet.md`, « Comment on a mesuré » : deux robots `robotChoisit`, 13 clubs, le club A reçoit deux exemplaires de la carte, le témoin deux maudites, 200 matchs par carte, les mêmes graines).
- [ ] La force ne passe pas d'une run à l'autre : une run neuve a `R.charges`, `R.maudites`, `R.comptes`, `R.bonus` vides, quelle que soit la collection ; une collection d'avant se relit sans eux ; une run en cours garde les siens — `check_sauvegardes`, `BETA=1 check_run`.
- [ ] Une run en cours se convertit : une run gardée avec des clés parties se rouvre avec leurs cartes gardées (deux au plus par carte, vingt au paquet), les trois sans absorbante parties, la phrase dite une fois ; chaque clé de gauche de `data/cartes-absorbees.json` est absente de CARTES, chaque clé de droite y est — `check_sauvegardes`, `check_jeux`.
- [ ] Les familles pointues suivent les exploits : une carrière sans séries ne tire aucune carte de triche ; le vestiaire sort dès la première run — `check_meta`, `check_packs`.
- [ ] Qui la porte chez toi : la face dit le même porteur que le match utiliserait si toute l'unité sautait — `check_jeux` (pur) ; la ligne tient sur la face à 390 × 844 et 360 × 640 — `check_scene`.
- [ ] Le tirage suit l'étage du quart (aucune pointue au quart I, la table tenue à 3 points près sur 2 000 tirages, La barbe seulement au quart IV) — `check_packs`.
- [ ] La force ne monte pas : 64 saisons du bâtisseur en bêta, en paires contre `origin/main`, les points sur 82 dans l'erreur type — `BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`.
- [ ] Les juges de la bêta restent verts : `check_cible`, `check_arret`, `check_reprise`, `check_metiers` (réécrit sur la banque neuve), `check_brouillard`, `BETA=1 check_run`.
- [ ] Le Rogue sans cartes ne bouge pas — `check_pareil`, `check_run`.
- [ ] Pas une couche de peinture : ce qui part est parti, le jeu retire autant qu'il ajoute — `check_refonte docs/refonte-v36-banque-de-cartes.md`, à chaque tranche.
- [ ] À juger par JP à l'essai : est-ce que je garde des cartes pour leur moment ? est-ce que je sais, en lisant une carte, quand et pourquoi la jouer ?

## Les tranches

Une PR chacune, dans l'ordre ; la plus utile au joueur d'abord. Les deux premières n'attendent pas l'épuration ; depuis le 18 déc., un autre fil les code, et un troisième refait l'écran des cartes (le dos lisible, docs/refonte-v36-main-lisible.md) : la ligne d'effet de la partie 3.3 est faite pour son dos.

1. **Les bogues et les textes** : « Le coach des chiffres » pose `S.clair`, « Trente-cinq sans défaite » ne le pose plus ; « souffle » part des quatre textes ; les 41 textes « X, ou Y » disent le seul jeu gardé ; les textes de l'hymne, du vestiaire des visiteurs, du chauffeur et du jeu su par cœur disent leur effet. Aucune carte ne part. Juges : `check_brouillard`, `check_mots`, `tout.mjs` ; un premier `check_jeux` (la part « texte »). Rebasée sur #537.
2. **La force repart à zéro** (§ 3.7) : les quatre champs passent à la run, la migration. Juges : `check_sauvegardes`, `BETA=1 check_run`, `check_reprise`.
3. **L'épuration** : 193 → 68, les moments vrais, la condition qui dit où la carte se joue, un jeu par carte et sa ligne de dos, les trois neuves, le lot de départ neuf, les seize adjoints partis, le paquet de l'adversaire sur `etage`, la conversion d'une run en cours (§ 3.8). Avant le code : `mesure_cartes` sur la table, pour viser +0,05 but par carte jouée (et les réglages du coude et de par-derrière). Juges : `check_jeux`, `mesure_main`, `mesure_cartes`, `check_metiers`, `check_cible`, `check_arret`, `BETA=1 mesure_run`, `check_refonte`.
4. **Qui la porte chez toi** (§ 3.5) : `porteursDe`, `porteurChezToi`, la ligne sur la face. Juges : `check_jeux`, `check_scene`, `check_hauteur`. Les maquettes de la main (l'autre fil) disent où la ligne va.
5. **L'étage par quart** (§ 3.6, la tranche 3 de la V35) : `ETAGES_DU_QUART`, le tirage par étage. Juges : `check_packs`, `BETA=1 mesure_run`.
6. **Les familles ouvertes par les exploits** (la tranche 4 de la V35), dans l'ordre tranché le 18 déc. (§ 3.6). Juges : `check_meta`, `check_packs`, `check_scene`.

## 10. Tranché par JP (18 déc. 2026)

Les quatre questions de la première version de ce devis, posées sur carte avec leurs chiffres ; aucune ne reste ouverte. La revue `/revue-design` n'a pas été faite par des relecteurs en adversaires (pas d'outil d'agent dans la session qui a écrit ce devis) : la copie a été passée au crible de ses neuf parties par son auteur.

1. **Ce qu'une carte doit valoir** — *+0,05 but par carte* jouée (mesuré le 12 déc. : +0,02), la borne de 35 % des buts tenue ; les valeurs de la table se remesurent en paires à la tranche 3 (§ 4, `mesure_cartes`). Écarté : garder +0,02.
2. **Les moments rares** — *Retirer le tir de pénalité* : sa carte part tant que le moteur ne siffle pas de vrai tir de pénalité (son moment n'est jamais arrivé en 40 matchs) ; les autres cartes de moments rares (le coup, la dernière minute, la prolongation) restent, peu nombreuses. La banque passe à 68 cartes. Écarté : un second moment voisin pour chacune.
3. **Une run en cours dont une carte du paquet part** — *Remplacées par celle qui l'absorbe* : la colonne « Absorbe » devient la table de conversion, `data/cartes-absorbees.json`, retirée quand `VERSION_DE_LA_RUN` montera (§ 3.8). **Choix fait à la place de JP, à lui redire** : une carte partie qu'aucune n'absorbe (trois aujourd'hui, les mortes par construction) quitte le paquet et libère sa place. Écartés : les laisser toutes partir ; arrêter la run bêta en cours.
4. **Quel exploit ouvre quelle famille** — *Les exploits, dans l'ordre* : le vestiaire ouvert dès la première run ; jouer les séries ouvre la triche, une ronde gagnée les superstitions, la finale la violence, la Coupe le pacte (§ 3.6). Écartés : toutes ouvertes dès la première run ; ouvertes contre des médailles au Club.

## 11. Les arrêts jouables (19 déc. 2026, tranché par JP)

**Tranché par JP le 19 déc. 2026, sur carte : « La version codée (Recommended) »** — la combinaison 10 telle qu'elle est codée : quatre cartes au coup d'envoi, la pige à deux, la main à sept au plus, les générales à l'ouverture, « Tourner la page », le lot de quinze. Il sait que la Coupe du malin passe de 2 à 10 sur 64 et que ça défait la pige à une et la main sans limite du 14 déc. 2026.

**Le constat.** L'épuration tient la règle « chaque carte à sa vraie situation » (§ 3.2), et elle a vidé les arrêts : avec le lot du § 5 et le robot qui lit, **65 % des arrêts n'offraient aucune carte jouable** (37 % avant l'épuration), 81 % en désavantage (`mesure_main`, 40 matchs). Avant, une carte avait trois à six moments ; maintenant une carte de moment rare n'est jouable que si elle a été pigée avant son moment, et l'ouverture d'une période fait 30 % des arrêts avec une seule générale à elle (Le tableau). Les bornes de la partie 9 tombaient toutes.

**Ce qu'on cherche** (pas « toujours une carte à jouer » : garder ses cartes est un vrai choix) : qu'à chaque arrêt le joueur ait le plus souvent une **décision** — une carte jouable, ou un geste. Cible : moins de 25 % des arrêts sans décision au lot de départ, moins de 50 % sans carte jouable en désavantage, la carte jouée autour de +0,05 but en absolu, les cartes sous 35 % des buts.

**L'idée moyenne, écartée** : piger plus et une carte joker qui se joue partout. La joker défait la vraie situation ; piger plus, seul, remplit la main de cartes qui attendent (53 %, plus bas).

**Les combinaisons mesurées** (`mesure_main`, deux runs du malin, graines 7 et 11 ; le robot qui lit, au lot de départ puis au quart IV ; « sans carte » : aucune carte jouable ; « sans décision » : aucune carte jouable et aucun geste) :

| # | Combinaison | Sans carte | Désavantage sans carte | Cartes jouables par arrêt | Jouées par match |
|---|---|---|---|---|---|
| 0 | L'épuration seule | 65 % · 66 % | 81 % · 83 % | 0,55 | 4,5 |
| 1 | Main de 4 au départ, pige à deux | 39 % · 42 % | 36 % · 52 % | 1,65 | 7,8 |
| 2 | Tourner la page | 64 % · 66 % | 75 % · 80 % | 0,57 | 4,4 |
| 3 | Main de 4, tourner | 55 % · 52 % | 68 % · 72 % | 0,97 | 6,3 |
| 4 | Main de 4, pige à deux, tourner | 40 % · 39 % | 41 % · 64 % | 1,58 | 7,7 |
| 5 | Main de 4, générales à l'ouverture, tourner | 39 % · 41 % | 53 % · 75 % | 1,08 | 7,3 |
| 6 | Lot composé, main de 4, tourner | 52 % · 45 % | 55 % · 50 % | 0,86 | 6,2 |
| 7 | Lot composé, main de 4, pige à deux, générales à l'ouverture, tourner | 30 % · 32 % | 35 % · 21 % | 1,66 | 9,5 |
| 8 | Lot composé, main de 4, générales à l'ouverture, tourner (pige à une) | 43 % · 42 % | 45 % · 53 % | 1,02 | 7,0 |
| 9 | Lot composé, main de 5, générales à l'ouverture, tourner (pige à une) | 38 % · 35 % | 42 % · 25 % | 1,23 | 8,5 |
| 10 | Le 7, la main à sept au plus | 36 % · 39 % | 41 % · 22 % | 1,22 | 8,1 |
| 11 | Le 7, la main à six au plus | 39 % · 36 % | 32 % · 30 % | 1,13 | 7,5 |
| 12 | Le 7 avec le lot du § 5 | 30 % · 31 % | 43 % · 52 % | 1,84 | 10,0 |
| 13 | Le 7 sans tourner | 29 % · 30 % | 22 % · 33 % | 1,67 | 10,0 |

Avec tourner la page, aucun arrêt n'est sans décision (0 %) : la main a presque toujours une carte qui n'est pas à son moment. Sans lui (combinaisons 0, 1, 13), « sans décision » est « sans carte ». Le robot au hasard donne les mêmes rangs.

**Ce que vaut une carte jouée** (`mesure_cartes LOT_SEUL=1`, le lot contre autant de maudites, 900 paires) : l'épuration seule +0,043 (9 % des buts) ; le 7, +0,120 (27 %) ; le 10, +0,118 (24 %) ; le 10 sans tourner, +0,111 ; le 9, +0,134. Avec plus de cartes en main, on joue la bonne au bon moment : la carte vaut le double. Ramenée par deux règles d'avant (et non par ses chiffres imprimés) : `Q_JEU` 1,15 → 1,0 (la qualité d'une chance de carte n'est plus gonflée en coulisse : elle vaut ce que la carte imprime) et `K_JEU` 0,85 → 0,5 (pendant qu'un club exécute son jeu dessiné, son jeu ordinaire baisse : la règle de la passe 9 ; 0,6 donnait +0,092, 0,45 +0,073 : le rendement s'épuise, et descendre plus bas affaiblirait en coulisse ce que la carte imprime). Trois cartes qui ne valent que pour la suite ou pour l'information devenaient des pièges avec des mains riches, chacune une place de budget pour rien ce soir-là : L'aumônier et Le polissage piochent maintenant une carte en jouant ; Le vol (la bulle du gardien, en désavantage) dominait à coup sûr (+0,54) : il sauve leur premier but une fois sur deux, le temps de la punition (`VOL_P`).

**Retenue : le 10, réglé** — mesuré sur le code final (le robot qui lit · le robot au hasard ; au lot de départ, puis au quart IV) : **0 % des arrêts sans décision ; 31 % · 34 % sans carte jouable au lot de départ (35 % · 36 % au quart IV) ; 24 % · 33 % sans carte jouable en désavantage (40 % · 43 %)** ; 14 % à la mi-période ; 1,38 carte jouable par arrêt ; 9,2 cartes jouées et 2,6 pages tournées par match (robot qui lit) ; la carte jouée **+0,081 ±0,012** en absolu (+0,046 en paires), aucun piège ni dominante sur deux tirages, 22,7 % des buts ; en saisons (`BETA=1 GRAINES=64 FILS=3 ROBOTS=malin mesure_run`) : 112,1 points avant l'épuration, 111,2 après, **114,6** avec les arrêts jouables (écart-type 20,6 : dans le bruit), la force à la fin 192,0 → 190,9, **la Coupe 2 → 10 sur 64** (dans la cible de 4 à 12 du devis, qu'elle n'atteignait pas : le malin gagne ses séries en jouant ses cartes), les galons chapeau 95 % et jeuBlanc 88 % (rouges avant, au-dessus de 85 %). Le lot composé (15 cartes : les sept générales du jeu à forces égales, deux Tableau, deux Dégagement, La mise en jeu, Couvrir, La déviation, La riposte ; Le plombier sort du lot, il reste à la banque) ; quatre cartes en main au coup d'envoi (`MAIN_DEPART`) ; la pige à deux (`PIGE`) ; la main à sept au plus (`MAIN_MAX` : pleine, elle ne pige plus) ; les générales de la mi-période jouables aussi à l'ouverture (leur moment écrit : le jeu à forces égales) ; tourner la page (`TOURNER`). Pourquoi pas le 7, meilleur de six points : sa main monte à dix cartes, illisible dans la rangée de l'arrêt (deux dos entiers à l'écran au téléphone), et sans plafond la page ne se tourne que par goût ; à sept, une main pleine qui ne pige plus fait de la page tournée un vrai choix (garder la carte pour son moment, ou faire de la place).

**Tourner la page** (`TOURNER`, js/combat.js) : à un arrêt, la plus vieille carte de ta main qui n'est pas à son moment va à la défausse (elle reviendra au rebrassage) ; ton prochain trio reprend un cran de jambes (8) et tu piges une carte. C'est une option d'office : elle prend la place de l'option de base de l'arrêt. Les maudites ne se tournent pas. La carte garde sa vraie situation pour son plein effet ; hors d'elle, elle vaut un peu de jambes et une pige. Le robot tourne la page quand il n'a rien à jouer et trois cartes en main ou plus (`TOURNER_ROBOT`). Le robot garde aussi son option d'office avec ses cartes, comme toi, sauf « fermer le jeu » à l'aveugle (il la garde à ce qu'il a lu) ; `check_dernier` passe de 15 à 10 points d'écart entre la route et chez lui (49 % contre 35 %).

**Ce que ça défait** (des décisions de JP, retranchées par lui le 19 déc.) : *freiner pige à une sauf si carte fait que plus* (14 déc. 2026) — la pige passe à deux ; la *main infinie* — elle s'arrête à sept ; « la mi-période seulement pour les générales » devient « le jeu à forces égales (l'ouverture et la mi-période) pour les générales ».

**Les autres options, pour JP** : (a) le 9 — la pige reste à une, cinq cartes au coup d'envoi, sans plafond : 38 % sans carte, 42 % en désavantage, la main à six ; (b) le 7 — sans plafond de main : 30 % sans carte, 35 % en désavantage, la main à dix ; (c) les bornes reposées sans rien changer au jeu : 65 % des arrêts sans carte jouable.

**Ce que l'écran devra ajouter** (js/arret.js, js/carte-jeu.js : l'autre fil) : tourner la page entre dans la rangée comme une option d'office (`sorte: 'geste'`, sans `carte`, avec `nom`, `ico` 📖, `texte`, `cout`, `jambes`, `carteTournee` : la clé de la carte tournée) — elle se dessine déjà comme une carte de base ; à ajouter : la désigner sur la carte tournée elle-même dans « Pas à cet arrêt » (un toucher sur cette carte, « Tourner la page »), et le choix de la carte à tourner parmi celles qui attendent (le moteur offre la plus vieille). La phrase des règles de l'arrêt (js/arret.js, `pluriel(REGLE.PIGE, 'carte')` « rejoint ») doit s'accorder au pluriel et dire la main de départ, la main à sept et la page tournée, comme js/match-cartes.js le fait.

**Les juges** : `mesure_main` (dans `tout.mjs`, une minute ; le robot qui lit, 80 matchs par mesure) : 25 % au plus des arrêts sans décision, 40 % au plus sans carte jouable, 50 % au plus sans carte jouable en désavantage, 25 % à la mi-période, au lot de départ et au quart IV ; `mesure_cartes` (la valeur, en paires et en absolu) ; `BETA=1 mesure_run` (la force). Un levier s'essaie sans toucher au code : `REGLAGE='{"PIGE":1,"MAIN_DEPART":5,"MAIN_MAX":0}' LOT='…' node scripts/mesure_main.mjs`.
