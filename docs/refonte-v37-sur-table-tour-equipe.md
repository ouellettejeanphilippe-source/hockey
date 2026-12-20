# Refonte · V37 — Sur table, le tour d'équipe

**Un devis tranché.** JP a répondu à ses cinq questions le 19 déc. 2026 (partie 0) : c'est la variante R-14-contact du prototype mesuré hors du jeu (prototypes/sur-table-tour-equipe/). Le tour d'équipe **défait un choix de JP** (la S36, *un déplacement et une action*) ; la question le lui a reposé (CLAUDE.md, « Un interdit d'avant se redemande »), avec ce qui avait cloché la première fois, et il a dit oui. Le code suit en tranches (la fin du devis) ; l'écran se refait sur maquettes (docs/maquettes/v37-tour-*.html), que JP tranche avant qu'on code l'écran.

## 0. Les décisions de JP (19 déc. 2026)

JP a répondu aux cinq questions de ce devis, sur carte, le 19 déc. 2026. C'est la variante `R-14-contact` du prototype. Les questions telles qu'elles ont été posées, et les options écartées, restent citées sous chaque décision.

**D1. Le tour d'équipe, avec le revirement qui finit le tour.** JP : *Oui, avec le revirement qui finit le tour*. Tes cinq patineurs s'activent chacun une fois (un patin et une action), dans l'ordre que tu veux, puis l'autre camp. **Ça défait son choix de la S36** (*un déplacement et une action, pas nécessairement du même joueur*), et il le savait : la question redisait la S32 (1,4 activation par présence, ou 3,0 buts) et la S36 (38 mises en échec par équipe). Écartées : le tour d'équipe sans revirement dur (30 mises en échec par équipe, 271 gestes de ton camp par match) ; garder la main d'aujourd'hui.

**D2. Un contact raté (frapper, harponner) finit le tour.** JP : *Oui, il finit le tour*. Avec le revirement dur, un contact raté sans prix donnait 25 mises en échec par équipe à 14 tours ; avec le prix, 18,4. Écartée : seulement le frappeur hors position.

**D3. Quatorze tours d'équipe par période.** JP : *14 tours*. Les possessions partent. Écartés : 12 tours (2,33 buts, sous la cible) et 16 tours (3,13 buts, un match 29 % plus long).

**D4. Le contact à soutiens et à trois issues entre dans la refonte.** JP : *Les soutiens oui*. Chaque coéquipier collé à la cible t'aide (+1), chaque adversaire collé à toi nuit (−1), deux au plus de chaque bord ; au sol, poussé sans tomber, ou toi hors position. Écartée : garder le duel FO contre FO d'aujourd'hui.

**D5. L'esquive pour tout le monde attend.** JP : *l'esquive plus tard* : après le tour d'équipe joué au téléphone, avec une IA qui contourne le marquage. Mesurée à 13 tours, elle faisait tomber les mises en échec à 7 par équipe et les buts à 2,29. Écartées : maintenant ; jamais.

**Les chiffres, rejoués le 19 déc. sur le moteur d'aujourd'hui** (`main` à 4.97.0 : un seul duel par geste, le poste tenu ; le prototype remis en état, `node match.mjs --verifier` : 30 matchs, zéro écart). La variante retenue bouge peu :

| | Buts / éq. | Échecs tentés / éq. | Tours coupés | Activations / tour | Gestes de ton camp / match | 1er gagne | Pointage le plus fréquent |
|---|---|---|---|---|---|---|---|
| Le témoin (le jeu d'aujourd'hui), 18 déc. | 3,18 | 18,6 | 12 % | 2,13 | 183 | 50 % | 3-2 (10 %) |
| Le témoin, 19 déc. | 3,07 | 18,4 | 12 % | 2,13 | 181 | 48 % | 4-1 (9 %), 4-3, 3-2 |
| `R-14-contact`, 18 déc. | 2,76 | 18,4 | 28 % | 3,63 | 207 | 50 % | 3-2 (13 %) |
| **`R-14-contact`, 19 déc.** | **2,73** | **18,2** | **28 %** | **3,64** | **208** | **47 %** | **3-2 (16 %)** |
| `R-12-contact`, 19 déc. | 2,43 | 15,7 | 28 % | 3,61 | 178 | 53 % | 3-2 (14 %) |
| `R-16-contact`, 19 déc. | 3,31 | 20,7 | 28 % | 3,60 | 235 | 50 % | 3-2 (11 %) |

Le reste du devis garde les questions et les mesures du 18 déc. telles qu'elles ont été posées (les parties 3 à 5), et dit le jeu tranché (les parties 7 et suivantes).

## 0 bis. Les questions telles qu'elles ont été posées (18 déc. 2026)

Chacune se lit seule. La recommandée est la première option.

**Q1. Veux-tu le tour d'équipe ?** Aujourd'hui, une main, c'est un patin, une action et un placement, puis l'adversaire joue la sienne. Le tour d'équipe : tes cinq patineurs s'activent chacun une fois (un patin et une action), dans l'ordre que tu veux, puis l'autre camp joue les siens. **Ça défait ton choix de la S36** (*un déplacement et une action, pas nécessairement du même joueur*). Le dépôt l'a déjà essayé deux fois. À la S32 (une pièce à la fois, en alternance), le revirement qui finit le tour donnait **1,4 activation par présence**, ou **3,0 buts** quand l'IA jouait le sûr d'abord. À la S36, deux pièces qui coopéraient dans la même main donnaient **38 mises en échec par équipe**. Mesuré aujourd'hui sur 200 matchs, sans alternance entre tes activations : **3,6 activations par tour**, **18,4 mises en échec par équipe** (le jeu d'aujourd'hui : 18,6), **2,76 buts**, le 3-2 en tête.
- **Oui, le tour d'équipe avec le revirement qui finit le tour** (recommandé). Ça coûte une refonte de `js/table.js` et de `js/plateau.js` en quatre tranches, et un match à 207 gestes de ton camp au lieu de 183 (+13 %).
- **Le tour d'équipe, mais un revirement ne coupe pas le tour.** Plus proche de Blitz Bowl que de Blood Bowl : 30 mises en échec par équipe et 271 gestes par match (+48 %).
- **Non, garder la main d'aujourd'hui.** Rien à coder, mais la question qui fait Blood Bowl (« je tente ça maintenant, ou je fais d'abord ce qui est sûr ? ») ne se pose toujours pas.

**Q2. Un contact raté (frapper, harponner) finit-il ton tour ?** Avec le tour d'équipe et le revirement dur, si le contact raté ne coûte rien, chaque camp tente **25 mises en échec par équipe** à 14 tours par période (aujourd'hui : 18,6 ; la S36 : 38), et 11 % des tours sont coupés. S'il finit le tour, c'est **18,4**, et 28 % des tours sont coupés par un revirement.
- **Oui, un contact raté est un revirement** (recommandé). Frapper devient un pari, comme dans Blood Bowl. Ça coûte un peu de buts (2,76 au lieu de 2,87).
- **Non, seulement le frappeur hors position.** Le jeu physique pèse plus lourd : un tiers de mises en échec de plus.

**Q3. Combien de tours par période ?** En tours fixes, les buts suivent le compte. Avec le contact raté en revirement : **12 tours, 2,33 buts** et 178 gestes de ton camp par match ; **14 tours, 2,76 buts** et 207 gestes ; **16 tours, 3,13 buts** (le jeu d'aujourd'hui : 3,18) et 236 gestes. Le format Éclair joue une seule période du même compte.
- **14 tours par période** (recommandé) : le 3-2 est le pointage le plus fréquent (13 %), et le match dure 13 % de plus qu'aujourd'hui.
- **12 tours** : un match aussi court qu'aujourd'hui, mais 2,33 buts, sous la cible (de 2,6 à 4,2 dans `check_table`).
- **16 tours** : les buts d'aujourd'hui, et un match 29 % plus long.

**Q4. L'esquive pour tout le monde (quitter un bâton collé demande un dé, avec ou sans la rondelle) : maintenant, ou plus tard ?** Mesurée à 13 tours par période, elle vide la glace de ses contacts : **7 mises en échec par équipe** au lieu de 17, **2,29 buts**, et l'IA laisse des tours entiers sans bouger personne.
- **Plus tard** (recommandé), après le tour d'équipe joué au téléphone, avec une IA qui sait contourner le marquage. Ça ne coûte rien maintenant.
- **Maintenant** : c'est le marquage de Blood Bowl. Ça coûte une IA neuve et une deuxième ronde de réglages.
- **Jamais** : la pression d'aujourd'hui (le rayon, le prix double pour le porteur) tient déjà le rôle du marquage.

**Q5. Le contact à soutiens et à trois issues ?** Chaque coéquipier collé à la cible t'aide (+1), chaque adversaire collé à toi nuit (−1), deux au plus de chaque bord. L'issue a trois crans : **au sol** (tu gagnes de 2 ou plus), **poussé sans tomber** (de 0 ou 1), **toi hors position** (tu perds). À force égale et sans soutien : 33 % au sol, 25 % poussé, 42 % raté ; avec deux soutiens, 58 / 14 / 28. Mesuré à 13 tours : avec soutiens, 2,62 buts et 8,7 mises en échec réussies par équipe ; sans, 2,48 et 9,8.
- **Oui** (recommandé) : se placer avant de frapper paie, et c'est le plan de Blood Bowl. Ça coûte une tranche à part.
- **Non** : le duel FO contre FO d'aujourd'hui reste, et la pression continue de jouer contre le porteur.

## 1. Ce que JP a dit

JP, 18 déc. 2026 : *le mode sur table, [faut que ça feel] comme une version plus simple de blood bowl*. Avant (docs/decisions.md, « Sur table : un tournoi de plateau, à la Blood Bowl ») : *mode bonus genre blood bowl, fft et autres jeux de sport de table* ; *viser un modèle à la blood bowl, mais plus rapide* ; *je pense à hoops tactics sur Android genre*.

Ses mots, pour la structure du tour, à chaque époque :
- S32 : *un joueur à la fois*.
- S36 : *je voulais dire qu'un tour, ça devrait être un déplacement et une action, pas nécessairement du même joueur*.
- S38 : *le bouger et action, c'est pour un tour. Un joueur peut être utilisé à nouveau, mais selon son souffle et vitesse*.
- S41 : *on dirait que tu comprends pas le jeu, que c'est juste random, tu as pas attaché les mécaniques ensemble de façon cohérente* ; puis *Go avec ça* (les possessions).

## 2. Le constat : ce qu'est une main aujourd'hui

**En mots de joueur.** C'est ta main : une de tes pièces patine, une agit (passer, tirer, feinter, frapper, harponner), une pièce sans la rondelle se place. Puis l'adversaire joue la sienne. Une main ratée te coûte la rondelle, mais tu n'avais de toute façon qu'une action : il n'y a rien d'autre à perdre. La période finit après 14 changements de possession.

**En code** (`js/table.js`) : `m.main` est le budget de la main (`mainNeuve` : `bouge`, `agi`, `place`, `mobiles`, `change`) ; `peutBouger` et `peutAgir` lisent ce budget ; `revirement` appelle `finirMain`, qui rend la main à l'autre camp (`aLaMain`), et `finirPresence` ferme le tour quand les deux ont joué. L'horloge est `POSSESSIONS_PAR_PERIODE` (14), comptée par `donner`. Le témoin du prototype (`V0`, 200 matchs) : 2,13 pièces jouent par main, 36 % des gestes demandent un dé, 12 % des mains finissent sur un revirement.

**Le diagnostic.** Sur table a presque toutes les pièces de Blood Bowl sous un autre nom : le duel au d6 et les naturels (`gagneLeDuel`), la zone de bâton (`pression`, `collesSur`), l'esquive (`modEsquive`), la relance d'équipe (`relancer`), la mise en échec, le cachot. Ce qui manque, c'est **la structure du tour**. Comme un revirement ne coûte presque rien, la question « je tente ça maintenant, ou je fais d'abord ce qui est sûr ? » ne se pose jamais. Le jeu ressemble à Blitz Bowl (un petit budget d'actions, pas de vrai revirement) plus qu'à Blood Bowl.

## 3. L'histoire : ce qui a été essayé, mesuré, abandonné

Toutes les sources sont dans `docs/decisions.md` et `docs/plan-historique.md`. Les buts sont par équipe et par match. Jusqu'à la S45, la cible était « arcade » (5 à 6 buts) ; elle est de 2,6 à 4,2 depuis (`check_table`).

| Époque | La règle de tour | Mesuré | Pourquoi elle est partie |
|---|---|---|---|
| **S10** | Le premier plateau (7 × 9) : le revirement de Blood Bowl, tant que tu réussis tu joues, le premier raté coupe ta présence ; des présences bornées par période | 2,7 buts, 3,7 gestes par présence, parité 92 / 50 | Le jeu a grandi de S13 à S31 (la glace, les gestes, les modes) ; à la S32, JP a demandé *un joueur à la fois*. |
| **S32** | *Un joueur à la fois* : tu actives une pièce, puis lui une des siennes, en alternance, jusqu'aux dix | **Le revirement qui finit le tour**, porteur d'abord : 5,5 buts mais **1,4 activation par présence**, quatre pièces sur cinq ne bougeaient jamais. Le sûr d'abord, porteur en dernier (l'heuristique de Blood Bowl) : **3,0 buts**, 13,9 mises en échec, *parce qu'en alternance chaque geste sûr donne à l'adversaire une activation pour frapper le porteur*. Retenu : le revirement ne coûte que l'activation (5,71 buts). | Le revirement dur affamait le jeu. **Ce qui avait cloché, c'est l'alternance**, pas le revirement : l'adversaire jouait entre tes activations. |
| **S35** | Patiner est une action : une pièce patine OU agit | 0,8 but sans le une-deux ; 5,62 avec | JP : *je voulais dire qu'un tour, ça devrait être un déplacement et une action, pas nécessairement du même joueur*. |
| **S36** | La main de Hoops Tactics : un déplacement et une action, pas forcément de la même pièce | **38 mises en échec par équipe**, 18 revirements, 4,7 buts : un défenseur rejoint le porteur, un autre le frappe, à chaque main. Avec « on ne frappe pas en pleine course » (`enCourse`) : 25 mises en échec, 5,35 buts. | Les deux gestes de la main coopéraient contre le porteur. La règle de la course reste aujourd'hui (`tropLoin`, `PATIN_CONTACT`). |
| **S37** | Cinq mains par tour chacune | 4,66 buts à dix tours, 5,50 à douze | L'IA finissait ses tours seule, *le cpu bypass encore tours normaux*. |
| **S38** | Ta main, puis la sienne ; la même pièce rejoue, le souffle la freine | 5,86 buts à 35 tours | Toujours la main ; c'est ce qui reste aujourd'hui. |
| **S39** | Les mains alternent strictement | 3,2 buts : *une attaque doit aboutir en UNE main* ; on a remonté les tours (44, puis 52) | Le nombre de tours devenait le bouton de réglage des buts. |
| **S41** | **Les possessions** remplacent les tours ; un seul tarif d'échec | 5,40 buts à 26 possessions | *Le rythme était un bouchon* : les tours par période étaient passés de 6 à 52, remontés chaque fois qu'une règle faisait tomber les buts. |
| **S43** | L'esquive seulement à un bâton COLLÉ | 21 possessions, 5,64 buts | JP : *éviter perte rondelle déplacement SANS joueur adverse proche*. |
| **S45 à S75c** | La cible devient une fourchette ; les possessions descendent à 12, puis 13, puis 14 | 2,83 buts à 14 possessions, le 3-2 en tête | JP : *on devrait rester dans les classiques 3-2*. |

**La leçon pour ce devis.** Les deux échecs avaient deux causes à part. La S32 a affamé le jeu par l'alternance, pas par le revirement : en tour d'équipe, personne ne joue entre tes activations, et le sûr d'abord ne livre plus ton porteur. La S36 a fait exploser le contact parce que deux pièces coopéraient contre le porteur sans rien risquer. Le contact raté qui finit le tour en est le prix (Q2). Quant aux tours fixes, la S41 les a retirés parce qu'on les remontait à chaque règle qui faisait tomber les buts. Ici, le compte est fixé une fois, mesuré, et c'est la question Q3.

## 4. Ce que Blood Bowl fait, et ce qu'une version plus simple en garde

Les règles vérifiées, et leurs sources (on prend des IDÉES de règles : ni texte, ni nom propre, ni image, ni table recopiés) :

- **Le tour d'équipe.** À son tour, l'entraîneur fait jouer une action à chacun de ses joueurs, un à la fois. Chaque joueur n'agit qu'une fois par tour, puis l'autre camp joue. (*Blood Bowl*, Wikipédia anglais ; règles de la 3e édition transcrites, eng.buffalo.edu/~chz/bloodbowl/mp/game.shtml, « Player Actions ».)
- **Le revirement.** Une action ratée finit le tour sur-le-champ, même au milieu de l'action d'un joueur : c'est « le trait qui définit Blood Bowl ». Il tient la tension tout le tour et récompense qui joue d'abord ce qui compte. Les causes : un joueur de ton camp au sol, une passe ou une remise que personne n'attrape, un ballon ramassé de travers, le porteur au sol, un touché. (Wikipédia, « Rules » ; buffalo.edu, « Turnovers » ; la NAF, *Deathbowl 2019* : « all unused actions lost ».)
- **Le bloc.** On compare les forces : égales, un dé de bloc, que choisit l'attaquant ; un plus fort, deux dés au choix du plus fort ; plus du double, trois. Les issues vont de l'attaquant au sol jusqu'au défenseur au sol, en passant par le défenseur repoussé. **Les soutiens** : chaque coéquipier qui marque la cible sans être marqué ajoute +1 à la force, des deux côtés. (buffalo.edu, « Strength », « Assisting A Block ».)
- **Le blitz.** Une fois par tour, un joueur peut se déplacer ET bloquer. (Wikipédia ; buffalo.edu, « Blitzes ».)
- **Les relances.** Une réserve de relances d'équipe, au plus une par tour. (Wikipédia ; buffalo.edu, « Re-rolls ».)
- **Blood Bowl Sevens.** Les mêmes règles en plus petit : 7 joueurs, des demies de **6 tours au lieu de 8**, un terrain de 20 × 11. (NAF, *Blood Bowl Sevens 2019* ; Warhammer Community, « Designer's Notes on Blood Bowl Sevens ».)
- **Blitz Bowl.** Chaque entraîneur fait **trois actions** par tour, réparties entre ses joueurs, et jamais deux fois la même. Le livret de la saison 2 (transcrit par RulesPal) ne nomme pas de revirement. Un wiki d'amateurs en décrit un qui finit le tour : à vérifier dans le livret officiel si on le cite à JP. (rulespal.com/blitz-bowl-season-2/rulebook.)

**Ce que la version simple, au hockey, garde et laisse.**

| Blood Bowl | Sur table, version simple | Pourquoi |
|---|---|---|
| Le tour d'équipe, une action par joueur | **Gardé** : tes patineurs sur la glace (cinq, quatre au cachot, six au filet désert), un patin et une action chacun | C'est ce qui manque. |
| Le revirement qui finit le tour | **Gardé** : la rondelle perdue sur une passe, une esquive, une feinte ; le tir gardé par le gardien ; le contact raté (Q2) | La question de l'ordre n'existe qu'avec lui. |
| Le bloc à dés de bloc, les soutiens | **Gardé en plus simple** (Q5) : le duel de la force (un d6 chacun, `gagneLeDuel`), les soutiens en points, trois issues lues sur l'écart des totaux | Pas de dé spécial à dessiner, le dé du jeu suffit. |
| Le blitz (une fois par tour) | **Pas tel quel** : « on ne frappe pas en pleine course » (`PATIN_CONTACT`, deux cases) reste. Mesuré : le blitz de Blood Bowl (le contact sur place, plus un blitz par tour) fait 17,4 mises en échec et 2,40 buts à 12 tours. Il ferait une règle de plus pour le même effet. | Moins de règles. |
| 8 tours par demie (6 au Sevens) | **14 tours par période, trois périodes** (Q3) | Le hockey va plus vite : à 6 ou 8 tours par période, 1,2 et 1,7 but par équipe. |
| La zone de tacle, l'esquive pour tous | **Plus tard** (Q4) : le rayon (`pression`) et l'esquive du porteur restent | Mesuré : l'esquive pour tous vide la glace de ses contacts. |
| Les relances d'équipe | **Gardé tel quel** : une par période (`relancer`) | Déjà là. |
| Le ballon, le touché | La rondelle, le but, le gardien qui arrête, gèle ou laisse un retour | Déjà là. |
| Le coup d'envoi | La mise au jeu, à son point (`miseAuJeu`, `POINTS_MJ`) | Déjà là. |
| Les 11 joueurs, la mise en place libre | Les trios et les paires qui sautent, le changement au début de ton tour | Le repêchage fait l'équipe. |
| Les fautes, l'arbitre | Le cachot (`punir`) | Déjà là. |
| L'armure, les blessures, la mort, la progression de ligue | **Laissés de côté** | Le cachot, le souffle et les trios tiennent ces rôles, version hockey. |

## 5. Les mesures du prototype

`prototypes/sur-table-tour-equipe/` : l'adaptateur copie `js/table.js` en remplaçant 22 morceaux nommés. Sans réglage, la copie rejoue le vrai moteur au but près (`node match.mjs --verifier` : 30 matchs, zéro écart). Chaque variante joue les mêmes 100 paires de vrais clubs, deux fois en échangeant les côtés, soit 200 matchs. Les chiffres complets sont dans `prototypes/sur-table-tour-equipe/resultats.md`.

Comment lire les colonnes. **Échecs** : les mises en échec tentées par équipe (entre parenthèses, réussies). **Coupés** : la part des tours (des mains pour V0) finis par un revirement. **Act.** : les pièces activées par tour (par main pour V0). **À dé** : la part des gestes qui demandent un dé. **Gestes** : les gestes de ton camp par match, soit la durée en décisions (un geste, c'est toucher une pièce puis une case). **1er** : la part des victoires du camp qui ouvre le match.

| Variante | Les règles | Buts | Tirs | Échecs | Revir. / match | Coupés | Act. | À dé | Gestes | Prol. | 1er | Pointages fréquents |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **V0** témoin | le jeu d'aujourd'hui | 3,18 | 6,8 | 18,6 (11,2) | 14,3 | 12 % | 2,13 | 36 % | 183 | 14 % | 50 % | 3-2 (10 %), 4-1, 4-2 |
| **V1** | tour d'équipe, le revirement ne coupe pas | 3,35 | 6,9 | **30,4** (16,5) | 12,1 | 0 % | 4,01 | 27 % | 271 | 11 % | 52 % | 3-2 (12 %), 4-3, 4-2 |
| **V2** | + le revirement finit le tour | 3,34 | 6,6 | 29,0 (16,1) | 10,9 | 11 % | 3,86 | 27 % | 258 | 16 % | 53 % | 3-2 (9 %), 4-1, 4-3 |
| **V3** | + le contact à soutiens, trois issues | 3,63 | 7,2 | 30,6 (14,0) | 11,8 | 11 % | 3,91 | 27 % | 278 | 13 % | 54 % | 3-2 (8 %), 4-3, 5-2 |
| **V3 + contact** | + le contact raté finit le tour | 4,27 | 8,8 | 27,1 (13,4) | 14,7 | 28 % | 3,65 | 25 % | **312** | 6 % | 51 % | 5-4 (7 %), 5-3, 6-2 |
| **V4-6** | V3, 6 tours par période | 1,21 | 2,4 | 11,7 (5,5) | 4,0 | 10 % | 3,87 | 27 % | 104 | 26 % | 51 % | 1-0 (28 %), 2-1, 2-0 |
| **V4-8** | V3, 8 tours | 1,67 | 3,2 | 15,2 (7,2) | 5,1 | 10 % | 3,91 | 27 % | 137 | 18 % | 52 % | 2-1 (21 %), 3-0, 3-2 |
| **V4-10** | V3, 10 tours | 2,14 | 4,2 | 18,8 (8,8) | 6,7 | 11 % | 3,88 | 27 % | 168 | 18 % | 55 % | 2-1 (19 %), 3-2, 3-1 |
| R-12 | V3, 12 tours | 2,54 | 5,0 | 22,1 (10,4) | 8,2 | 11 % | 3,92 | 27 % | 201 | 12 % | 50 % | 3-2 (14 %), 4-1, 2-1 |
| R-14 | V3, 14 tours | 2,87 | 5,7 | 25,2 (12,0) | 9,3 | 11 % | 3,92 | 27 % | 231 | 12 % | 55 % | 3-2 (13 %), 5-2, 4-1 |
| R-12-contact | V3 + contact, 12 tours | 2,33 | 4,8 | 15,7 (7,8) | 7,6 | 27 % | 3,63 | 25 % | 178 | 15 % | 49 % | 2-1 (15 %), 3-2, 3-1 |
| R-13-contact | V3 + contact, 13 tours | 2,62 | 5,2 | 17,2 (8,7) | 8,4 | 28 % | 3,63 | 25 % | 194 | 17 % | 46 % | 3-2 (16 %), 2-1, 4-2 |
| **R-14-contact** | **V3 + contact, 14 tours** | **2,76** | 5,6 | **18,4 (9,2)** | 9,2 | **28 %** | **3,63** | 25 % | **207** | 13 % | **50 %** | **3-2 (13 %)**, 4-3, 4-2 |
| R-15-contact | V3 + contact, 15 tours | 2,95 | 6,1 | 19,2 (9,4) | 10,0 | 28 % | 3,62 | 25 % | 220 | 16 % | 45 % | 4-3 (11 %), 3-1, 3-2 |
| R-16-contact | V3 + contact, 16 tours | 3,13 | 6,4 | 20,6 (10,3) | 10,9 | 28 % | 3,63 | 25 % | 236 | 16 % | 52 % | 4-3 (9 %), 4-2, 5-2 |
| R-13, sans soutiens | V2 + contact, 13 tours | 2,48 | 5,0 | 16,4 (9,8) | 8,7 | 29 % | 3,55 | 25 % | 192 | 17 % | 51 % | 3-2 (11 %), 2-1, 3-0 |
| R-12-blitz | V3, 12 tours, contact sur place + un blitz | 2,40 | 4,7 | 17,4 (8,5) | 8,8 | 12 % | 4,06 | 24 % | 198 | 19 % | 55 % | 3-2 (19 %), 2-1, 3-1 |
| R-12-act4 | V3, 12 tours, 4 activations au plus | 2,05 | 3,8 | 20,4 (9,7) | 6,8 | 9 % | 3,46 | 27 % | 179 | 15 % | 47 % | 2-1 (14 %), 1-0, 3-1 |
| R-12-retour | V3, 12 tours, le retour finit aussi le tour | 2,25 | 4,4 | 21,4 (10,2) | 7,8 | 15 % | 3,85 | 26 % | 197 | 19 % | 49 % | 2-1 (17 %), 3-2, 3-1 |
| R-12-esquive | V3, 12 tours, l'esquive pour tous | 2,23 | 5,0 | 8,0 (4,2) | 5,5 | 23 % | 3,64 | 29 % | 162 | 14 % | 52 % | 3-2 (13 %), 1-0, 2-1 |
| R-13-contact-esquive | R-13-contact + l'esquive pour tous | 2,29 | 5,2 | 7,0 (3,6) | 5,9 | 29 % | 3,51 | 28 % | 166 | 14 % | 51 % | 2-1 (16 %), 3-1, 3-2 |
| R-12-geste | V3, 12 tours, le souffle par geste | 2,16 | 4,5 | 22,3 (10,9) | 8,4 | 11 % | 3,96 | 26 % | 202 | 14 % | 54 % | 2-1 (14 %), 3-1, 3-2 |
| R-14-contact, les paris d'abord | l'IA joue la plus grosse valeur d'abord | 3,08 | 6,1 | 16,0 (7,9) | 9,9 | 27 % | 3,42 | 27 % | 198 | 12 % | 54 % | 3-2 (10 %), 4-1, 4-2 |
| R-14-contact, le sûr contre les paris | A : le sûr d'abord, B : les paris d'abord | 2,92 | 5,9 | 17,2 (8,6) | 9,3 | 27 % | 3,54 | 26 % | 207 | 14 % | 45 % (A) | 4-2 (11 %), 3-2, 4-1 |

**Ce que les chiffres disent.**
1. **Le tour d'équipe ne s'affame pas** : de 3,4 à 4,1 activations par tour dans toutes les variantes, contre 1,4 à la S32. Dans `R-14-contact`, six tours sur dix voient quatre ou cinq pièces jouer (10 756 tours sur 17 327).
2. **Le danger de la S36 revient si le contact raté ne coûte rien** (V1 à V3 : 29 à 31 mises en échec par équipe). Il disparaît quand le contact raté finit le tour (`R-14-contact` : 18,4, comme aujourd'hui).
3. **L'horloge en possessions allonge le match** de 41 à 70 % (V1 à V3 + contact). En tours fixes, le compte règle les buts et la durée ensemble.
4. **L'ordre est une vraie décision** : la même règle, l'IA qui joue ses paris d'abord, fait plus de buts (3,08) mais plus de tours à une seule activation (+36 %). Face à face, le sûr d'abord gagne 45 % contre les paris d'abord, à 1,4 écart type de 50 %, donc sans vainqueur net. Aucun ordre ne domine.
5. **Le camp qui ouvre ne gagne pas plus** : 50 % dans `R-14-contact`, sur 200 matchs les côtés échangés.

## 6. Ce que le joueur ressent

**Le fantasme** : « je monte mon jeu pièce par pièce, et je garde le pari pour la fin ». **Le pic** : le tour où les trois premières activations sont sûres, la passe passe, et le tir sur réception rentre ; ou celui où l'esquive rate à la deuxième activation et trois patineurs restent plantés là. **Le jour ordinaire** : un tour d'équipe se joue en quatre à cinq gestes (207 gestes de ton camp sur 42 tours, soit 4,9 par tour) ; l'adversaire joue le sien devant toi, pièce par pièce. **La boucle** : le tour (l'ordre de tes cinq), la période (14 tours, le compte sous le pointage), le tournoi.

## 7. Les règles du jeu, au complet (tranchées)

**Le match.** Trois périodes de 14 tours d'équipe chacune ; l'Éclair, une seule période de 14. Le compte est sous le pointage : « Tour 6 / 14 ». La période finit quand les deux camps ont joué leurs 14 tours. Un but ou un sifflet finit le tour en cours, et ce tour compte. Le camp qui n'a pas joué le dernier tour ouvre le suivant ; si un camp a un tour de retard, c'est lui. La période 1 s'ouvre par toi, la 2 par l'autre, la 3 par toi.

**Ton tour d'équipe.**
1. Au début de ton tour, tu peux changer de trio ou de paire (gratuit, une fois, sauf l'unité qui porte la rondelle).
2. Tu **actives** une pièce : elle patine (son pas, comme aujourd'hui) et elle agit (passer, tirer, feinter, frapper, harponner), une fois chacun, dans l'ordre que tu veux. Toucher une autre pièce finit l'activation de la première.
3. Chacun de tes patineurs debout s'active une fois au plus. Le gardien ne s'active pas ; il relance, gèle et arrête comme aujourd'hui.
4. **Le revirement finit ton tour, sur-le-champ** : une passe interceptée ou manquée, une esquive ratée avec la rondelle, une feinte ratée, un tir que le gardien garde ou gèle, un contact raté (Q2). Ce que tu n'avais pas encore joué est perdu.
5. Ce qui ne finit PAS ton tour : un tir qui laisse un retour (la reprise reste un geste de plus, une fois par tir) ; une passe au fond ratée (la rondelle est libre, tu l'as donnée) ; une bataille perdue (elle ricoche, libre). Mesuré : si le retour finissait aussi le tour, 2,25 buts à 12 tours au lieu de 2,54.
6. Le une-deux reste : après une passe réussie, le receveur peut tirer sur-le-champ, même s'il a déjà joué.
7. « Finir mon tour » rend la main sans jouer le reste.

**Le contact (Q5).** Frapper : ta FO, +1 si tu es un frappeur reconnu, +1 par coéquipier collé à la cible (deux au plus), le souffle et la course comme aujourd'hui ; contre sa FO, +1 par adversaire collé à toi (deux au plus), −1 s'il est sur la bande avec la rondelle. Un d6 chacun. Ton 6 naturel : au sol. Ton 1 naturel, ou son 6 : raté. Sinon, l'écart des totaux décide : **2 ou plus, au sol** (comme aujourd'hui : un tour au sol, deux pour le porteur, trois s'il est petit ; s'il avait la rondelle, elle est à toi, et tu repars avec) ; **0 ou 1, poussé** (il recule d'une case et reste debout, avec la rondelle s'il l'avait) ; **moins, raté** (tu es hors position un tour, sauf le matador et le Coup d'épaule ; et c'est un revirement, Q2). Un 1 naturel peut aller au cachot, comme aujourd'hui. On ne frappe pas après plus de deux cases de patin (`PATIN_CONTACT`). Harponner ne change pas, sauf que le raté est aussi un revirement.

**Le souffle.** Une activation coûte un souffle (au lieu d'un par geste) ; le banc en rend un par tour complet. Fatigué, vidé : comme aujourd'hui. Mesuré : un souffle par geste vidait les pièces deux fois plus vite qu'aujourd'hui (2,16 buts à 12 tours au lieu de 2,54).

**Le cachot** : une punition dure quatre tours complets (les deux camps), comme aujourd'hui. **Le filet désert** : mené d'un ou deux buts, à ton dernier tour de la dernière période. **La prolongation** : trois contre trois, mort subite, **trois tours chacun** (à mesurer, voir les tranches), puis les tirs de barrage, inchangés.

**Exemple d'un tour, en mots de joueur.** Canadiens 1976-77 contre Bruins, deuxième période, tour 6 sur 14, 1-1. Tu as la rondelle : Guy Lapointe la porte à ta ligne bleue. Les chances sont celles du duel du jeu, données en exemple.
1. **Larry Robinson** monte à la pointe. Personne n'est collé à lui : pas de dé. Il ne fait rien d'autre.
2. **Jacques Lemaire** patine au cercle de mise au jeu adverse, sans dé.
3. **Steve Shutt** va au filet, devant le gardien, sans dé. Trois activations, rien risqué.
4. **Lapointe** passe à **Guy Lafleur**, à quatre cases, sur une ligne qu'un bâton couvre : un dé, 58 %. Elle passe. Lafleur peut tirer sur réception, mais Brad Park est collé à lui et le tir ne vaut que 28 %.
5. **Lafleur**, ta dernière activation : il tente de se défaire de Park pour entrer dans l'enclave. Esquive, 67 %. **Le dé dit 2 : raté.** La rondelle tombe, libre, à côté de lui. **Revirement : ton tour finit.**

Ce que le revirement t'a coûté : rien d'autre. Tu avais joué tes trois patins sûrs d'abord, et ta passe avant ton pari. Si tu avais tenté l'esquive de Lafleur en premier, Robinson, Lemaire et Shutt seraient restés plantés à ta ligne bleue, et les Bruins repartaient contre deux défenseurs à la maison. C'est la question de Blood Bowl.

## 8. Les chiffres

- **Les trois issues du contact** (écart = tes ajouts − les siens ; un d6 chacun ; les naturels d'abord) : à écart 0, au sol 33 %, poussé 25 %, raté 42 % ; à +1, 42 / 25 / 33 ; à +2, 58 / 14 / 28 ; à −1, 28 / 14 / 58. Le duel d'aujourd'hui, à écart 0, réussit 42 % (l'égalité au défenseur). Les soutiens rendent donc moins de « au sol » à talent égal, et ajoutent le « poussé ».
- **Un tour d'équipe** : de 0 à 5 activations (6 au filet désert), 3,6 en moyenne mesurée ; 4,9 gestes.
- **Un match** : 3 × 14 tours par camp, 87 tours d'équipe en tout (sifflets compris), 207 gestes de ton camp (183 aujourd'hui).

## 9. Les cas limites

- **Le cachot** : un camp à quatre s'active quatre fois ; un camp à trois, trois fois.
- **Le filet désert** : le sixième s'active aussi.
- **Une pièce au sol** ne s'active pas ; elle se relève à la fin du tour complet, comme aujourd'hui (`etourdi`).
- **Un but, un sifflet** au milieu de ton tour : le tour finit et compte ; la mise au jeu, puis l'autre camp ouvre.
- **La fin de période** au milieu d'un tour : impossible, la période ne finit qu'après les deux 14e tours.
- **Changer de trio au milieu du tour** : refusé, sinon cinq pièces neuves s'activeraient une deuxième fois.
- **La recrue** : sa règle d'aujourd'hui (« passe sa main après un seul geste ») n'a plus de sens. À remesurer (tranche 4) : trois activations par tour, et elle fonce tant qu'elle ne mène pas.
- **La vieille partie** : un tournoi en cours se sauvegarde entre deux matchs (`etatDuTournoi`) : tes feuilles y sont, les matchs joués à vide n'y sont qu'un drapeau et se rejouent à la graine. Lu dans le code à la tranche 1, pas rejoué : un tournoi commencé avant la V37 se rouvre, garde tes feuilles, mais ses matchs à vide se rejouent avec le moteur du tour d'équipe et leurs pointages changent (le classement suit). C'était déjà vrai à chaque changement du moteur de table ; rien ne le garde, et ce n'est pas une perte de ce que tu as joué. Le match lui-même ne se reprend pas au milieu : la tranche 4.
- **Le hors ligne** : aucun fichier neuf dans la coquille (`sw.js`) si le code reste dans `js/table.js` et `js/plateau.js`.

## 10. Ce qu'il touche

- `js/table.js` (le tour, le revirement, le contact, l'horloge, l'IA, les règles écrites `reglesDuPlateau`), `js/plateau.js` (le compte des tours, la barre du tour, qui a joué, le risque avant le dé), `style.css` (les pastilles de la barre). Le tournoi (js/tournoi.js) ne change pas à la tranche 1 : il appelle `jouerMatchAuto` et lit `resultatDe`, dont la forme ne bouge pas.
- `scripts/check_table.mjs`, `scripts/check_regles.mjs`, `scripts/smoke_table.mjs` (ils lisent `iaPresence`, `POSSESSIONS_PAR_PERIODE`, `finirMain`, `peutBouger`) et un juge neuf, `scripts/check_tour.mjs`.
- **Les règles de `.claude/rules/sur-table.md`** : « les règles écrites dans le code » et « la rondelle ne se téléporte pas » sont respectées ; la ligne de direction (le tour d'équipe à reposer à JP) se réécrit après sa réponse.
- **Les décisions défaites** (`docs/decisions.md`) : « Une main, c'est un déplacement et une action — pas forcément de la même pièce » (S36) ; « Un tour, c'est ta main puis la sienne » (S38) ; « Les mains alternent strictement » (S39) ; « Le match en possessions » (S41, le point 6 seulement). Ce qui reste de la S41 : la pression, les six gestes, le tarif d'échec, l'égalité à la rondelle, la course.
- **Les clés de sauvegarde** ne bougent pas.

## 11. Ce qui part

Chaque nom a été cherché dans le table.js, le plateau.js et la feuille de style de main le 19 déc. 2026 (4.97.0, après la #550 : renoncer et iaDesert sont déjà partis, modPasse et modEchec ne sont plus exportés, les duels d'un geste s'appellent duelTir, duelPasse…). Le script du gros changement vérifie que chacun des noms en code ci-dessous est parti ; ce qui les remplace est nommé en mots ici, et en code dans la partie 11 bis.

**Dans le table.js.**
- `mainNeuve`, `aLaMain`, `finirMain`, `mainEpuisee` : la main et son alternance. Remplacés par le tour d'équipe (le tour neuf, la fin du tour, l'activation d'une pièce).
- `peutBouger`, `peutAgir` : le budget de la main. Remplacés par l'activation de la pièce (son patin libre, son action libre).
- `placementPermis` : le placement, un deuxième patin réservé à une pièce sans la rondelle, n'a plus de sens quand chaque pièce a le sien.
- `PAS_PAR_MAIN`, `pasRestants` : le budget de pas partagé (S42), éteint depuis la S44 ; il part avec la main.
- `POSSESSIONS_PAR_PERIODE`, `POSSESSIONS_PROLONGATION`, `DESERT_POSSESSIONS` : l'horloge en possessions. Remplacée par le compte des tours (14 par période, 3 en prolongation) et le filet désert au dernier tour.
- `PRESENCES_PAR_PERIODE`, `PRESENCES_PROLONGATION` : le garde-fou de l'horloge en possessions ; le compte des tours n'en a pas besoin.
- `iaPresence`, `iaProchainGeste`, `GESTES_MAX` : l'IA d'une main. Remplacés par l'IA d'un tour d'équipe : le sûr d'abord, puis les paris par valeur, en payant les activations qu'un raté ferait perdre, et en se plaçant en soutien avant de frapper.
- `gestesDeRecrue`, `recrueAFini` : la recrue « d'un seul geste par main ».

**Dans le plateau.js et la feuille de style** (l'écran minimal de la tranche 1 les remplace ; l'écran refait sur maquettes, à la tranche 3).
- `demisEnPas`, `regleDeLaMain`, `finDeMain`, `noterFinDeMain`, `SIFFLETS_DE_MAIN` : la barre et les mots de la main. Remplacés par la barre du tour (ce qui reste à jouer, pourquoi le tour a fini).
- `.t-budget` (les pastilles Patin, Action, Placement), `.t-passer` et `.t-fin-tour` (les deux « Passer la main »), `.tb-presence` (le compte des possessions) : remplacés par l'état de chaque pièce, un seul bouton « Finir mon tour », et « Tour 6 / 14 ».

## 11 bis. Ce qui reste, et ce qui vient

**Ce qui vient** (les noms neufs du code) : `TOURS_PAR_PERIODE` (14), `TOURS_PROLONGATION` (3), `tourNeuf`, `finirTour`, `activerPiece`, `patinLibre`, `actionLibre`, `iaTour`, le contact à soutiens dans `modEchec` (ses trois issues dans `appliquerEchec`).

**Ce qui reste, et pourquoi.**
- **Les six gestes, le duel et ses naturels** (`duel`, `gagneLeDuel`, `chancesDe`, les duels d'un geste `duelTir`, `duelPasse`, `duelEsquive`, `duelFeinte`, `duelVol`), la pression (`pression`, `collesSur`) : ils font déjà Blood Bowl, sous un autre nom.
- **La glace, la formation et le poste tenu, le hors-jeu, les sifflets, la mise au jeu, le cachot, le filet désert, la fusillade** : le hockey, déjà mesuré.
- **La balance de l'IA** (`optionsDe` et ses familles) : le prototype la réutilise telle quelle et tient les cibles.
- **« On ne frappe pas en pleine course »** (`tropLoin`, `PATIN_CONTACT`, `enCourse`) : c'est ce qui a calmé la S36, et le blitz de Blood Bowl ne fait pas mieux (`R-12-blitz`).
- **La relance d'équipe**, une par période (`relancer`, `relanceIA`).
- **Les cartes de pièce, le repêchage sur table, le tournoi** (JP, deux fois : les cartes restent telles quelles).
- `modEchec` reste, réécrit (D4) : les soutiens remplacent la pression dans le contact.

**Le test du zéro.** Le tour, l'horloge et l'IA du tour s'écrivent sans relire la main ligne par ligne : c'est une refonte de la structure, pas une retouche. Les gestes, eux, restent, et c'est voulu.

## 12. Les réglages

| Constante | Valeur | Plage sûre (mesurée) | Au-delà |
|---|---|---|---|
| `TOURS_PAR_PERIODE` | 14 | 13 à 16 : de 2,62 à 3,13 buts | 12 : 2,33 buts, sous la cible ; 10 : 2,1 ; 8 : 1,7 |
| Le contact raté finit le tour | oui | — | non : +36 % de mises en échec (25,2 contre 18,4 à 14 tours) |
| Les soutiens, au plus | 2 de chaque bord | — | sans soutiens : 2,48 buts au lieu de 2,62 à 13 tours |
| Le souffle | un par activation | — | un par geste : 2,16 buts au lieu de 2,54 à 12 tours |
| `PATIN_CONTACT` | 2 (inchangé) | 0 avec un blitz : 2,40 buts | — |
| Les activations par tour, au plus | toutes | — | 4 au plus : 2,05 buts à 12 tours |
| Le retour d'un tir finit le tour | non | — | oui : 2,25 buts au lieu de 2,54 à 12 tours |

## 13. Ce que l'écran devra montrer de neuf (les maquettes : `docs/maquettes/v37-tour.html`)

1. **Qui a déjà joué ce tour.** Chaque pièce porte son état : à jouer, en cours (son patin ou son action dépensés), jouée. On voit d'un coup d'œil ce qu'il te reste.
2. **Le risque avant le dé.** Sur chaque geste qui peut finir le tour, la cote ET ce qu'un raté coûterait : « 58 % · si ça rate, ton tour finit : Robinson et Shutt n'auront pas joué ». Un geste sûr se dit sûr.
3. **Le compte des tours** sous le pointage : « Tour 6 / 14 ».
4. **Pourquoi le tour a fini** : revirement (le geste raté, et ce qui n'a pas joué), sifflet, but, ou « tu as fini ton tour ».
5. **Le contact** : les soutiens comptés sur la cible avant le dé (« +2 : Lemaire et Shutt »), les trois issues et leurs chances.
6. **Le tour de l'adversaire**, pièce par pièce, comme aujourd'hui (`tourAdverse`) ; on accélère au toucher.
7. **Des cibles qu'on touche au pouce** (l'audit du 19 déc.) : une case du plateau fait aujourd'hui 26 à 29 px au téléphone (390 px), sous les 44 pt d'Apple et les 48 dp de Google, et le tour d'équipe fait toucher 3,6 pièces par tour au lieu de 2,1. Les trois maquettes le règlent chacune à sa façon, mesuré à 390 × 844 et à 360 × 640 : A et C choisissent la pièce hors de la glace (une tuile de 72 px, 48 sur un écran court ; un visage de 44 px) puis font une loupe de 7 colonnes sur sa portée (une case de 44 à 50 px) ; B recadre la glace en tout temps sur 7 colonnes autour du jeu (45 à 53 px), au prix des pièces loin du jeu, hors du cadre.

**Les maquettes (19 déc. 2026)** : trois partis pris, à 390 × 844, 360 × 640 et 1440 × 900, sur un vrai moment (Canadiens contre Bruins 1976-77, tour 6 sur 14, les chances du moteur) et six états chacun (le début du tour, une pièce choisie, le contact, le revirement, leur tour, les trios) : **A · La porte du banc** (tes cinq en tuiles sous la glace), **B · Le socle** (deux crans sous chaque visage, la glace prend la place), **C · Le carnet du tour** (cinq cases dans l'ordre joué). Rien d'écrit sur la glace dans aucune (JP, 18 déc. : *pas de texte par dessus le jeu*). Recommandée : A. **JP a tranché le 19 déc. 2026, sur carte : « A »** — La porte du banc, telle quelle, sans mélange, jugée sur les captures de téléphone : tes cinq en tuiles sous la glace, la tuile choisit la pièce, la glace zoome sur 7 colonnes autour d'elle. La tranche 2 la code (`docs/maquettes/v37-tour-a.html` en est la référence) ; B et C restent dans le dépôt comme ce qui a été écarté.

**Ce que l'écran refait fera partir de js/plateau.js** (à la tranche de l'écran, après le choix de JP ; ces noms ne sont pas dans « Ce qui part », la tranche 1 ne les touche pas) : la figurine et ses trois lettres sur la glace (`figurine`, `patineurSvg`, `gardienSvg`, `nomTrois`), remplacées par les visages ; le pas écrit dans chaque case (dans `offre` et `majGlace`), remplacé par une case teintée ; la barre du bas (`dock`) et le banc du volet (`unites`), remplacés par le panneau de la maquette choisie.

## 14. Les critères d'acceptation, et les juges

- [ ] Les buts de 2,6 à 4,2 par équipe et par match, le blanchissage de 1 à 20 % des fiches — `check_table` (existant ; ses bornes ne bougent pas). Le 3-2 parmi les deux pointages les plus fréquents : `check_table` l'imprime sans le juger aujourd'hui, à ajouter.
- [ ] **Les activations ne s'affament pas** : au moins 3,0 activations par tour d'équipe en moyenne (la S32 : 1,4 ; le prototype : 3,6) — `check_tour` (à écrire).
- [ ] **Le contact n'explose pas** : au plus 22 mises en échec tentées par équipe et par match (aujourd'hui : 18,6 ; la S36 : 38 ; le prototype : 18,4) — `check_tour`.
- [ ] **Le revirement mord** : de 15 à 40 % des tours finis par un revirement (le prototype : 28 %) — `check_tour`.
- [ ] **L'ouvreur n'a pas d'avantage** : de 45 à 55 % des victoires au camp qui ouvre, sur 400 matchs les côtés échangés — `check_tour`.
- [ ] **La durée** : au plus 1,2 fois les gestes de ton camp d'aujourd'hui, soit 220 (le prototype : 207) — `check_tour`.
- [ ] **Les règles du tour, en scènes posées sans tirage** : une pièce ne s'active jamais deux fois dans un tour ; après un revirement, plus aucun geste du même camp avant l'autre tour ; la période finit après 14 tours chacun ; le camp en retard ouvre ; un contact à +2 de soutien lit +2 ; les trois issues à leur écart — `check_regles` (existant, à étendre).
- [ ] **La prolongation** : environ 60 % des prolongations réglées avant la fusillade (la vraie ligue) — `check_table`.
- [ ] **L'écran** : un match joué au doigt, le compte des tours, « Finir mon tour », au moins quinze gestes — `smoke_table` (à adapter).
- [ ] Pas une couche de peinture : ce qui part est parti — `check_refonte docs/refonte-v37-sur-table-tour-equipe.md`.
- [ ] **À juger par JP à l'essai** : est-ce que ça se sent comme Blood Bowl ? Est-ce que l'ordre de tes cinq est une vraie question ? Est-ce qu'un match tient dans une dizaine de minutes au téléphone ?

## Les tranches

Redécoupées le 19 déc. 2026, après les décisions de JP.

1. **Le moteur, le contact et l'IA** (D1 à D4) : js/table.js (le tour d'équipe, le revirement dur et le contact raté, les tours fixes, la prolongation en quatre tours (mesurée : 3 tours règlent 42 % des prolongations avant la fusillade, 4 en règlent 51 %, 5 en règlent 53 % ; la vraie ligue, ~60 %), le contact à soutiens et à trois issues, l'IA du tour qui joue le sûr d'abord et se place en soutien avant de frapper, la recrue au plus simple, les règles écrites), js/tournoi.js s'il le faut, et **l'écran au minimum** dans js/plateau.js : activer ses pièces, voir qui a joué, finir son tour, les chances avant le dé. Juges : check_tour (neuf), check_regles, check_table, smoke_table, check_refonte. En brouillon : JP l'essaie avant qu'elle parte.
2. **L'écran du tour, sur la maquette A** (docs/maquettes/v37-tour-a.html, La porte du banc, tranchée par JP le 19 déc. ; son devis court : docs/refonte-v37-2-ecran-du-tour.md) : qui a joué, le risque avant le dé, ce qu'un revirement ferait perdre, les soutiens du contact, le tour adverse. Juges : smoke_table, une vérification des tailles comme essai_arret (les cibles de 44 px au moins au téléphone, partie 13).
3. **La recrue remesurée**, si JP ne garde pas la forme simple de la tranche 1. Juges : check_table (sa partie « niveaux »), check_tour.
4. **La reprise d'un match** (l'audit du 19 déc. : un match ne se reprend pas au milieu, le défaut qu'on reproche à Blood Bowl 3, et il fera ~208 gestes de ton camp). Le moteur rejoue tout à partir de la graine : garder la graine, les deux alignements et la liste de tes gestes (chaque appel du plateau au moteur : activer, patiner, passer, tirer, frapper, la relance, le changement de trio, finir son tour) suffit ; le match se rouvre en les rejouant. Une tranche à part, pas dans la tranche 1 : le plateau appelle le moteur par une centaine de noms (`js/plateau.js` en importe 103 de `js/table.js`), et les faire tous passer par un journal, c'est toucher tout l'écran, que la tranche 2 refait de toute façon. Elle se fait sur l'écran de la tranche 2. Juge : `check_reprise_table` (neuf) — un match joué au hasard des gestes permis, quitté à un geste tiré au sort et rouvert, rend le même état (les pièces, la rondelle, le souffle, le pointage, le fil) que sans l'arrêt, sur 50 matchs ; et une sauvegarde faite par une autre version du moteur (la sauvegarde la note) se refuse proprement au lieu de rejouer un autre match.
5. *Plus tard* (D5) : l'esquive pour tous, avec une IA qui contourne le marquage.

## Les questions laissées à JP (l'audit du 19 déc., notées, pas tranchées)

- **L'entrée du mode est longue** : le repêchage fait 23 cases avant le premier geste, et le match rapide est caché dans les réglages. Garder le repêchage en premier, ou ouvrir sur un match rapide avec deux vraies équipes et le repêchage pour le tournoi ?
- **Rien ne survit d'un match à l'autre du tournoi** : ni le souffle, ni une blessure, ni un joueur qui progresse. Blood Bowl vit de sa ligue (les blessures, l'expérience). Faut-il qu'un tournoi de Sur table garde quelque chose d'un match à l'autre, et quoi ?

## Les risques

- **L'IA du prototype n'est pas celle du jeu.** Elle joue pièce par pièce, ne planifie pas ses soutiens et garde des coûts réglés pour l'alternance. Les chiffres de la tranche 1 seront ceux de la vraie IA du tour ; `check_tour` les juge, et le compte des tours se remesure (13 à 16).
- **Un humain joue autrement.** S'il joue toujours le sûr d'abord, l'IA (qui joue aussi le sûr d'abord) le vaut ; s'il trouve un ordre qui domine, la question meurt. Mesuré entre deux IA : aucun ordre ne domine (45 / 55, pas net).
- **La durée** : 13 % de gestes en plus. Si le match se sent long au téléphone, la marge est le compte des tours (13 : +6 %) ou l'Éclair.
- **La recrue** : la forme mesurée à la S75 (*l'élastique*) ne survit pas telle quelle. Le premier essai d'un enfant pourrait redevenir un 0-16 tant que la tranche 4 n'est pas faite. Il faut la faire avant de publier, ou garder la tranche 1 derrière l'exhibition.
- **Le dernier tour de la période** : le camp qui ferme a le dernier mot. Mesuré : l'ouvreur gagne 50 % des matchs, l'effet ne se voit pas sur un match entier. `check_tour` le surveille quand même.
- **Les juges d'aujourd'hui lisent la main** (`check_regles`, `check_table`, `smoke_table` appellent `iaPresence`, `finirMain`, `peutBouger`, `POSSESSIONS_PAR_PERIODE`) : ils se réécrivent dans la tranche 1, pas après.
