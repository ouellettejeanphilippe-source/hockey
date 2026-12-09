# V35 — le Rogue à la FM : la réflexion d'abord

Pas encore un devis : la réflexion qui le précède. Les maquettes de `docs/maquettes/v35.html` sont un premier jet **renvoyé par JP** ; elles restent comme trace, aucune n'est à coder.

## 1. Ce que JP a dit

JP, 9 déc. 2026 : *ça s'en vient mieux, mais faut vraiment avoir une interface qui est plus proche d'une FM mobile […] où les infos sont toutes là, que la navigation est claire, que l'impact des choix est vraiment claire* ; *FM PC et mobile en fait […] interface qui marche avec les deux* ; puis, sur les maquettes : *placer l'information intelligemment ; la cote sur 20, on dirait les matchs joués comment tu les as placés ; t'as pas assez d'intention dans ton ui et ux, faut prévoir ce que x joueurs différents feraient* ; *avant de proposer des maquettes, fais un vrai travail de réflexion, fais pas des maquettes for the sake of it* ; *la cote sur 20, c'est un des nombreux éléments non réfléchis*.

## 2. Ce qui a cloché dans le premier jet

J'ai copié la **forme** de FM (des tuiles, des tableaux, une barre de titre, un inspecteur) et j'y ai versé les infos qu'on avait déjà, dans l'ordre où le code les sort. Ce que FM fait de bien n'est pas sa forme : chaque écran y répond à **une question de gérant**, et chaque chiffre y est posé pour servir cette question. Les éléments posés sans raison, dans le jeu d'aujourd'hui et dans mes maquettes :

| L'élément | Pourquoi il est là aujourd'hui | Ce qu'il devrait servir | Le constat |
|---|---|---|---|
| La cote sur 20, une colonne entre les badges et les buts | la règle du 3 déc. (« chaque rangée porte la cote ») | comparer deux joueurs pour une même case : qui habiller, qui signer, qui sortir | elle dit ce qu'un joueur **est** et se lit comme ce qu'il a **fait** ; elle n'a pas de repère (15, c'est bon ? pour un 3e trio ?) |
| B, A, PTS, +/− dans l'Alignement | la vue par défaut, « Points » | rien que l'Alignement décide : le moteur lit la lancée, que la marque dit déjà | de la consultation placée là où l'on décide |
| « Jambes 95 » à chaque ligne (et ma barre à chaque rangée) | l'état du moteur | rien, sauf sous 70 (la marque rouge) : asseoir des jambes lourdes **coûte** 2,4 points sur 82 (mesuré) | un état affiché en permanence invite à un geste qui nuit |
| « Points 9 / 24 » du proprio | l'objectif et son compte | savoir si je suis en retard | il manque le rythme : 15 points en 14 matchs, tenu ou non, et ce que ça coûte de le manquer |
| « 78 % ta chance », le plus gros chiffre | le seul pronostic permis | décider d'une affiche, de l'enjeu, de reposer mon partant | seul, il ne dit pas si ce soir est un **bon soir** pour une de mes 2 affiches parmi les 13 soirs qui restent |
| « Masse 95,3 / 95,5 M$ » | le plafond | savoir qui je peux signer | le chiffre utile est l'espace, et ce qu'il permet : qui tient, et qui devrait sortir pour le reste |
| Les pochettes, une ligne chaque soir | « tant qu'il en reste » (7 déc.) | décider d'acheter | rien ne dit si un joueur de pochette tiendrait dans 0,15 M$ d'espace |
| Mon tableau d'impact, « La ligne bleue 7 / 8 → 7 / 8 », « Tirs pour 29,3 → 28,4 » | montrer « tout » | décider d'un échange | une ligne qui ne change pas est du bruit ; neuf lignes sans ordre ne disent pas ce qui pèse |
| Mes tuiles, « 3 accords sur 7 lignes » | remplir la tuile | — | un chiffre sans question derrière |
| Les onglets Alignement · Masse · Ligue · Mon club | une donnée, un onglet | — | rangés par **sorte de donnée**, pas par ce qu'on vient y faire : signer demande la Masse ET le Banc, qui vivent à deux endroits |

## 3. D'où partir : ce que le joueur décide, et ce que ça pèse

Le Rogue n'est pas FM : on n'y règle ni tactique, ni entraînement, ni transferts négociés. Ce qu'on y décide, du plus lourd au plus léger (les chiffres viennent de `.claude/rules/rogue.md` ; « à compter » = pas encore mesuré, `mesure_run` peut le dire) :

| La décision | Quand | Ce qu'elle pèse | La question du joueur | Ce qu'il lui faut sous les yeux | Aujourd'hui |
|---|---|---|---|---|---|
| **Qui signer, qui sortir** (portes, pochettes, repêchage) | après un gros match gagné, 2 pochettes par quart ; à compter par run | le cœur du build : « bâtir paie » est la borne maîtresse | « Est-ce qu'il rend mon club meilleur, et à quel prix ? » | ce qu'il fait au compte de mon banc ; s'il est meilleur que celui qui sort, **à sa case** ; l'espace après, rachat compris ; qui d'autre pourrait sortir | deux cartes, quatre stats de leur saison d'origine, des pastilles ; la conséquence sous le pli à 360 px |
| **Quelle pièce de banc** (rival, élite, marché), **quelle carte monter** | 1 à 3 fois par quart | chaque marche : +12 %, +37 %, +75 % sur un canal | « Laquelle j'allume avec les joueurs que j'ai, ou que je peux trouver ? » | le compte que j'aurais demain, ce qu'il manque, qui le fournit | le compte et le seuil y sont ; pas ce que perd la pièce qui sort |
| **Où poser mes affiches**, mettre l'enjeu | 3 par quart, 1 élite | les portes viennent de là ; une affiche est un des trois objectifs possibles | « Contre qui j'ai le plus de chances, d'ici la fin du quart ? » | mes soirs à venir, classés ; combien il m'en reste ; ce que leur jeu me coûte en duel | un bouton à Ce soir, soir par soir, sans vue sur la suite |
| **Mon gardien** | chaque soir | 2,6 à 5,4 points sur 82 | « Je le repose ce soir ou demain ? » | sa suite de départs, le dos-à-dos qui vient, la force des deux adversaires | sa suite y est ; pas les soirs qui viennent |
| **Suis-je en danger ?** (le proprio) | en continu, jugé au bilan | un cœur ; à zéro, la run finit | « Qu'est-ce que je dois réussir d'ici quand ? » | le rythme de chaque demande, laquelle est perdue d'avance, laquelle vaut l'effort | trois comptes sans rythme |
| **Mes lignes** | quand une marque rouge paraît, quand un joueur arrive | faible : la position fond d'elle-même (+1,9 ± 1,7, dans le bruit) ; asseoir un fatigué coûte | « Est-ce que quelque chose cloche ? » | seulement ce qui cloche, et où irait le nouveau | un tableau complet à quatre chiffres, un onglet entier |
| **Une histoire** | une aux cinq matchs | la forme d'un match, pas sa force | « Qu'est-ce que je risque ? » | les deux effets, côte à côte, au-dessus du pli | les effets sous le pli à 360 px |

Ce que ça dit : **l'écran le plus gros d'aujourd'hui (l'Alignement et ses colonnes) sert la décision la plus légère, et la plus lourde (signer) se prend sur l'écran le plus pauvre.** Ma direction 2, « l'effectif au centre », aggravait ça : elle aurait fait du Rogue un FM, pas un meilleur Rogue.

## 4. Les règles de placement qui en sortent

1. **Le poids d'un écran suit le poids de la décision**, mesuré. La signature et le banc d'abord ; les lignes ne parlent que quand quelque chose cloche.
2. **Une info vit à côté de la décision qu'elle sert.** Si elle ne sert aucune décision, elle est de la consultation (les stats, le classement, les meneurs) : complète, à sa page, jamais dans le chemin.
3. **Un chiffre vient avec son repère** (un rythme, un rang, un seuil, l'autre option) ou il ne se montre pas. « 9 / 24 » devient « 15 en 14 matchs » ; la cote d'un joueur se lit contre celui d'à côté.
4. **Trois natures d'info sur un joueur, trois formes, jamais mêlées** : ce qu'il **est** (sa cote, son poste, ses badges : collé à son nom, partout où il paraît dans un choix), comment il **va** (blessé, jambes lourdes, en panne : une exception, dite seulement quand elle joue), ce qu'il a **fait** (ses stats : la consultation).
5. **Un impact dit d'abord ce qui pèse le plus, et tait ce qui ne change pas** ; la même forme à chaque décision.
6. **Les destinations se nomment par ce qu'on vient y faire**, et « continuer » est partout au même endroit.
7. **Chaque écran se juge à six joueurs** : le pressé (il veut son match), le bâtisseur (son banc), le comptable (son plafond), le coach (ses lignes), le mordu de stats, le nouveau. Un élément que personne des six ne cherche à cet endroit en sort.

## 5. Le choc d'idées (9 déc.)

JP : *regarde tes outils de game design et fais de vrais chocs d'idées et brainstorm*. Cinq thèses défendues à part, chacune contre cette réflexion, et une mesure. Les parties 2 à 4 ci-dessus sont laissées telles qu'elles ont été attaquées ; ce qui suit les corrige.

### Les comptes (14 graines, le malin ; moyenne par run)

Le script jetable de la mesure n'est pas au dépôt ; à refaire dans `mesure_run` si on s'y appuie.

| Décision | Offerte | Le malin agit |
|---|---|---|
| Le gardien | 79 soirs | l'auxiliaire 30 fois |
| L'affiche | possible 56 soirs | 12 posées : 8 gagnées, 4 perdues |
| Une pochette | abordable 53 soirs | 7 ouvertes, 2 signatures |
| Trois joueurs tendus | 10,7 fois | 5,1 signatures, 21 relances (5 gratuites, 16 payées) |
| Une histoire | 13 | répond à toutes |
| Une pièce (rival, élite, marché) | 6,6 | 3,0 prises |
| Une carte à monter | 3,9 | 3,1 |
| L'enjeu de l'élite | 2,9 | 1,6 |
| Le ballottage | 3,6 | chaque fois |
| Une marque rouge à l'Alignement | 73 soirs sur 81 (« trop bas » 56, « réserviste meilleur » 28, « en panne » 26) | aucun échange de cases |
| Un soir sans autre geste que le filet | 42 soirs | — |

Sept signatures par run, pas treize (le chiffre de `docs/refonte-v30-2.md` datait du repêchage de 23 sans cartable). **L'Alignement est rouge neuf soirs sur dix sans que le meilleur robot y touche** : une marque qui crie chaque soir ne dit plus rien.

### Ce que les thèses établissent

- **FM ne dit jamais ce que vaut un choix** (l'avocat du diable ; le démontage de FM le confirme : FM chiffre l'argent, dit le reste en mots signés, colore l'aptitude). Copier FM ne répond pas à « l'impact vraiment clair » ; notre moteur, lui, sait ce qui joue (`ceQuiCloche`, les marches, `feuille.pieces`).
- **La valeur d'un joueur, chez FM, est relative à ton effectif et collée à une case**, et n'a jamais la forme d'une stat de saison (sourcé pour les deux premiers, de mémoire pour le troisième). La cote sur 20 se lit donc contre sa case (la moyenne de sa ligne), à gauche du nom, hors du bloc des comptes ; des seuils fixes (mon « or à 17 ») grisent tout un 4e trio sain. Elle est absente du seul écran où elle décide, l'échange.
- **Mais la cote seule enseigne la mauvaise stratégie** (le fun) : signer à la meilleure cote est le robot « chiffre », que « bâtir paie » fait perdre. À l'échange, ce que la signature fait au compte du banc passe avant la cote.
- **Les tuiles de FM26 sont un piège documenté**, que FM27 défait : ma direction 1 le copiait. Une tuile informe, elle ne navigue pas.
- **La promesse et le reçu** (le fun, l'avocat du diable) : à la décision, ce qu'elle promet en vraies stats, d'abord ce qui pèse (« La ligne bleue 7 → 8 : s'allume ») ; au résultat suivant, ce qui est arrivé (la marche allumée, nommée). Les deux bouts existent, rien ne les relie.
- **Des joueurs aux envies contraires se départagent par le calendrier** (les profils) : les soirs sans décision à celui qui veut jouer, les gros matchs et leur comptoir au bâtisseur et au comptable, l'après-match à celui qui relit. Mes six joueurs étaient mes cinq onglets déguisés ; il manquait **le nostalgique** (il signe Tucker parce que c'est Tucker ; la carte ne doit pas devenir une rangée) et **le survivant** (ses cœurs ; il ne doit jamais être congédié sans l'avoir vu venir).
- **Élément par élément** (l'audit) : « Affiches 0 / 2 » et « 2 pour 13 soirs », deux « 2 » de sens différents sur le même écran ; « Rival match 40 », une date entre deux comptes ; le prix d'une pochette sans l'espace ; « Ton banc : 12 › 10 », la conséquence la plus lourde, dernière ligne grise d'un paragraphe sous le pli ; le point vert sur 12 vignettes sur 14 ; la liste des sortants coupée à 14 sans le dire ; le salaire le moins cher en vert.
- **Un doute sur le 78 %** : `chanceCeSoir` compte des matchs ordinaires, alors qu'une affiche lance un duel. L'écart n'est pas mesuré ; à mesurer en paires avant de dessiner quoi que ce soit autour de ce chiffre.
- **Pourquoi vingt refontes reviennent au même** (l'avocat du diable) : la référence change (EHM, GTA, FM) et on en copie la forme ; on juge écran par écran, jamais un quart complet ; et quand le soir n'a rien à décider, l'écran se remplit de consultation.

### Les désaccords que JP tranche

1. **L'impact** : avant (sur l'écran du choix), après (prouvé dans les matchs), ou la promesse et son reçu.
2. **Le soir sans décision** (42 sur 81) : l'écran qui suit le soir, sauter au prochain gros match (défait « les 82 soirs, joués »), ou lui donner une vraie décision.
3. **Les lignes** : une thèse supprimerait l'onglet, deux rappellent le 3 déc. (*je me sens pas vraiment en contrôle*). Leur donner du poids au moteur, n'en montrer que les exceptions, ou les laisser.
4. **Le gardien** : un choix que deux conditions résolvent, demandé 79 fois. Le prérégler touche « le jeu ne fait pas tourner tes gardiens » (16 nov.).

### Ce que JP a tranché (9 déc.)

1. **L'impact** — JP corrige la prémisse : *C'est pas totalement vrai. Il dit pas explicitement, mais t'as toutes les données pour savoir ce que changer un coach ou un joueur va faire. Remplacer un joueur avec 5 de Vitesse versus 15, c'est très clair ce que la décision va faire, c'est juste pas explicite.* L'impact clair de FM n'est donc ni une promesse chiffrée ni un reçu : ce sont **des données lisibles dont le joueur déduit lui-même la conséquence**. Le Rogue montre une seule cote et des badges ; ce que le moteur lit d'un joueur (le coffre) est caché, et « le profil en crans a été essayé et retiré » (vocabulaire.md) : un interdit à lui reposer, avec ce qui avait cloché.
2. **Le soir sans décision** : *leur donner une vraie décision*. Une règle de jeu neuve, à concevoir et à mesurer ; pas de l'interface.
3. **Les lignes** : *qu'elles pèsent pour vrai*. Le moteur change, mesuré en paires ; l'équilibre de la run à remesurer.
4. **Le gardien** : *tu choisis chaque soir*. La règle du 16 nov. tient.

Les trois premières se tiennent : des attributs lisibles, des lignes qui pèsent, et une décision chaque soir peuvent être **la même chose** (lire l'adversaire, lire ses joueurs, placer ses lignes, voir le résultat : la boucle de FM). La V35 n'est donc plus seulement une refonte d'écran ; son premier devis est une règle de jeu. À savoir avant de la proposer : tout ce qui a déjà été essayé et retiré là-dessus (le tableau et les portes de la V13, l'adjoint qui propose de la V17, les systèmes par trio, la consigne, le plan du duel parti à la V29 : *le choix de contre, c'est un bouton que tu pèses, c'est pas un vrai jeu*).

## 6. La règle avant l'écran : ce que le brainstorm établit (9 déc.)

JP, sur mes tableaux « avant → après » : *tu mélanges tout dire de façon conne ou donner toutes les infos pour faire un bon choix*. Le jeu ne récite pas la conséquence ; il montre ce dont on la déduit. Trois lectures à part : les faits du moteur et de ce qui est mort, les attributs, six règles candidates.

### Une erreur à corriger dans ce qui précède

Le « +1,9 ± 1,7 point » des parties 2 et 3 ne mesure pas « réarranger ses lignes » : c'est la pénalité de position qu'on a fait fondre (4 déc.). La vraie mesure des lignes est plus dure : **l'ordre par défaut est déjà le meilleur** (+0,6 point pour le meilleur des 24 ordres, un mauvais en coûte 23 ; `docs/decisions.md`). Les lignes ne pèsent pas peu : il n'y a simplement aucune raison de s'écarter de l'ordre évident.

### Ce que le moteur lit, et ce que l'écran en montre

- **Le lancer lit cinq choses d'un patineur** : ses tirs (le volume), son % de tir (la finition), ses passes (la création, qui fait mieux entrer les tirs de ses compagnons, à rendements décroissants), sa défense (`d` : pendant ses présences, leurs tirs entrent moins) et sa carrure. D'un gardien : son % d'arrêts et ses jambes.
- **Il n'y a pas de vitesse** : `sp` est supprimée à l'enregistrement, aucune formule ne la lit. `o` et `c` ne touchent presque aucun lancer.
- **L'écran dérive déjà six axes sur 20** (`axes20`, js/niveaux.js : Tir, Jeu, Défense, Robustesse, Avantage, Désavantage), montrés à la fiche seulement ; son « Tir » fond le volume et la finition, que le lancer lit à part. Leur échelle est un rang en cloche : 15 → 20 pèse plus que 5 → 10, donc « 5 contre 15 » ne se déduit pas comme chez FM.
- **La composition d'une ligne joue déjà** : la part de glace par rang (30 / 26 / 23,5 / 20,5 %), les accords (chimie 100 contre 0 : +10,9 % de buts), la zone, les jambes, la lancée, et **l'appariement** — ton 1er trio joue surtout contre leur 1er (`APPARIEMENT`), le domicile a le dernier changement, et un trio de fermeture se lit encore (`team.fermeture`) sans que le Rogue le pose jamais.

### Pourquoi chaque décision d'avant-match est morte

Treize systèmes retirés depuis la V7 (le contre du duel, le tableau et ses portes, l'adjoint qui propose, les systèmes par trio, la consigne, le plan du duel, les places, le profil en crans…). Quatre causes reviennent :

1. **une réponse évidente ou dominée** (le contre ; tout fermer : 38,9 % contre 40,2 % sans rien faire) ;
2. **un poids dans le bruit** (le plan : +0,3 % de matchs) ;
3. **un réglage de menu plutôt qu'une propriété des joueurs** (*ramener les mécaniques aux joueurs, pas aux menus*) ;
4. **un chiffre que le moteur ne joue pas** (le profil en crans : « il ne faisait rien dans le moteur »).

Une règle neuve se juge à ces quatre-là avant d'avoir un écran.

### Les candidates

| La règle | Le raisonnement du joueur | Le verdict du brainstorm |
|---|---|---|
| **Le vis-à-vis** : tes trios et tes paires montrés rang contre rang face aux leurs ; tu places | étouffer leur gros trio avec mes défensifs leur donne 30 % de la glace et sort mes marqueurs ; mes légers face à leurs durs y laissent des jambes | défendue : aucun menu, seulement où jouent tes joueurs. Mais c'est l'appariement que JP a fait retirer (*je veux plus ce système de matching*, V17 ; *enlever partout*, V18) : à lui reposer. Un plan strict a déjà fait exploser le +/− (+21,7 contre +6,1 réel) |
| **L'habillé du soir** : tes réservistes sont de vrais choix selon l'adversaire | le costaud contre des durs, le sniper contre un filet faible | seule, la meilleure cote gagne ; à fondre dans la première |
| **Le banc court ou long** : trois crans pour ce soir | ce soir contre demain, lu dans la cédule | à mesurer d'abord : les jambes mordent trop peu, « raccourcir » gagnerait d'office |
| **La gageure du proprio** : un pari en jetons sur une de tes lignes | risque contre paie | un à-côté : les lignes n'y pèsent pas |
| **La mission d'un joueur** (« colle à Sakic ») | mon meilleur défensif sur leur meilleur marqueur | jetée : une condition la résout, c'est le geste de la V13 |
| **Le dernier changement** | — | jetée : la première idée venue, déjà refusée |

**Les attributs** : cinq sur 20 pour un patineur (Volume, Finition, Création, Défense, Carrure), qui sont les entrées du lancer, sur une échelle où +5 vaut partout le même effet, montrés là où l'on décide (l'Alignement, l'échange) et non à la fiche ; le badge reste (le banc le compte) et l'attribut l'explique. Le risque dit par deux lectures : des chiffres par joueur enseignent à signer à la meilleure cote, ce que « bâtir paie » fait perdre.

**La preuve, avant tout écran** : un robot qui place ses lignes, en paires contre le malin (`mesure_run`). Placer doit payer au-delà du bruit, et aucun ordre ne doit gagner d'office ; sinon la règle rejoint les treize autres.

### Ce que JP a tranché sur la partie 6 (9 déc.)

- Les attributs : *le moteur utilise déjà plusieurs stats, cotes et traits, non ?* Oui : ses vraies stats (tirs, % de tir, passes, % d'arrêts), sa cote de défense, ses badges à leur palier (`EFFET_ROLE`), sa carrure, ses jambes, sa lancée, sa position. Rien à inventer : montrer ce que le moteur joue, là où l'on décide.
- La décision du soir : *les trois, mesurées*. Placer ses lignes pèse *autant que le banc*.
- Puis : *je me demande si on pourrait pas avoir un système de choix dans le match, genre qui envoyer à quel moment, avec leurs jambes, stats, quelque chose de dynamique, mais pas trop complexe* ; *que ça feel comme un combat de roguelike*.

## 7. Le match en combat : ce que le brainstorm établit (9 déc.)

Trois lectures à part : ce que les roguelikes font, quatre combats candidats, ce que le moteur permet.

### Ce que le moteur permet (lu dans js/sim.js, le temps de calcul mesuré)

- **Il n'y a ni présence ni « qui est sur la glace à l'instant t »** : une période tire son physique, ses punitions, puis tout le 5 c. 5 d'un club, puis de l'autre ; l'instant d'un lancer est attribué après coup. On pilote des **parts de glace** et un plan, jamais une présence.
- **L'entracte est la seule coupe propre.** Un match se joue déjà en trois tranches (`jouerEnPeriodes`) et relit ses greffes avant chacune ; `partsDuRoulement` lit déjà des multiplicateurs par trio et par paire dans `_effetMatch`. Une consigne de période y entre sans canal neuf, et un match sans consigne reste le même aux dés près (`check_empreinte`).
- **Les jambes ne bougent pas pendant un match** (dépensées après, coût quadratique en part de glace) ; à 70 de jambes un joueur rend environ 15 % de moins par canal.
- **Un match coûte 2,5 ms** : reprendre après un entracte en rejouant le match avec la liste des consignes ne demande rien à sérialiser.
- **Très cher** : s'arrêter sur un avantage ou une mise au jeu, changer par présence, des jambes qui fondent présence par présence. Il faut une vraie ligne du temps : `jouerPlage` et `jouerCote` réécrits, tout recalibré, toutes les bornes du Rogue remesurées.

### Ce qui fait un combat de roguelike, traduit

L'intention annoncée **avec sa cible** (la nôtre existe, sans cible) ; une ressource qui se vide (les jambes, ce soir et demain) ; **le build qui s'allume dans le combat** (une pièce ne multiplierait que les présences des joueurs qu'elle compte) ; le hasard avant le choix, l'effet certain après ; un risque qu'on choisit.

### Les candidates

| Le combat | Le tour | Ce que le moteur demande | Le verdict |
|---|---|---|---|
| **La glace comptée** | avant chaque période : leur glace, leur intention, tes sept unités et leurs jambes, le pointage ; tu répartis douze présences entre tes trios (4-3-3-2 par défaut) ; un soir ordinaire, une répartition reconduite d'un toucher | la consigne d'entracte (existante) ; les jambes comptées par période ; le banc pondéré par la glace | défendue par deux lectures : la seule où « envoyer le meilleur » perd par une ressource que le jeu a déjà. Moins « combat » que les suivantes |
| **La main du coach** | quatre moments tirés du match ; tu piges trois unités sur sept, tu en envoies une, elle sort de la pioche | une ligne du temps réelle | le plus roguelike (la pioche), très cher |
| **Étire la présence** | trois fois par match, une ligne est installée : « encore ? » monte la chance de marquer et le risque de contre-attaque | une ligne du temps, ou un jeu posé à l'entracte | le plus neuf (un blackjack, pas un contre) ; à prototyper sur papier |
| **Les envois** | le direct s'arrête sur un moment ; trois envois par gros match | une ligne du temps, la sauvegarde en plein match | deux minutes risquent de peser dans le bruit |
| **L'ordre de passage**, **le vis-à-vis au tour** | — | l'appariement durci | écartées : l'ordre par défaut gagne déjà ; le contre de la V9, six fois par match |

**Le piège commun** : si « toujours le 1er trio » gagne, tout rejoint les treize autres. La preuve, avant tout écran : trois robots en paires (celui qui place sa glace, le même au 4-3-3-2, un « pousse-tout ») ; placer vaut au moins le gardien (2,6 à 5,4 points), « pousse-tout » perd, aucune répartition ne sort plus de 60 % du temps.

**Les règles écrites qu'un combat défait**, à reposer à JP : « un match lancé est joué » ; « aucune décision d'entracte » (V29) ; « la glace de chaque trio est partie » (V18).

### Ce que JP a tranché sur le combat (9 déc.)

1. **La glace comptée d'abord, puis la main du coach** : on prouve sur le moteur d'aujourd'hui que placer sa glace paie ; si oui, la ligne du temps s'écrit ensuite pour les moments.
2. **Chaque match en trois périodes** (la recommandation était « léger les soirs ordinaires ») : tous les soirs sont un combat. Défait « un match lancé est joué » (16 nov.), « aucune décision d'entracte » (V29) et « la glace de chaque trio est partie » (V18) ; le soir ordinaire en trois touchers part avec eux, et la durée d'une run est à mesurer.
3. **Le banc pondéré par la glace** : une pièce ne multiplie que les présences des joueurs qu'elle compte. Tout l'équilibre de la V29 se remesure.

Avec les réponses d'avant : placer pèse autant que le banc ; le gardien se choisit chaque soir ; l'écran montre ce que le moteur joue d'un joueur et laisse déduire.

**L'ordre de travail** : (a) un prototype hors du dépôt, sans écran — la consigne de glace par période, les jambes comptées par période, le banc pondéré — et trois robots en paires (celui qui place, le 4-3-3-2, le « pousse-tout ») ; (b) JP juge les chiffres ; (c) le devis de la règle sur le gabarit, `/revue-design` ; (d) seulement alors l'écran du combat, pensé élément par élément (parties 4 et 5), puis le reste de l'interface autour de lui.

### Les coups du banc (JP, 9 déc., pendant que le prototype roule)

JP : *J'hais pas le bout que les coachs et adjoint tu doivent choisir quand les utiliser dans le match, avec cool-down*. Trois réponses :

1. **Le coach passif, les pièces activables** (dit avec un point d'interrogation : une piste, à confirmer sur les chiffres) : la pièce de ton coach garde sa marche de tout le match ; les quatre autres cases du banc deviennent des **coups** qu'on déclenche. Défait, pour ces quatre-là, « une pièce multiplie tout le match, chaque match » (V29).
2. **La recharge suit la puissance** : un coup qui pousse peu ou peu longtemps revient vite, un coup qui pousse fort ou toute une période revient tard. JP nomme « un shift, une période » : le moteur n'a pas de présence, sa plus petite tranche est la période ; un coup d'une présence attend la ligne du temps (« la main du coach »), ou se joue comme une fraction de période.
3. **Avec la glace comptée, ensemble** : placer et déclencher, mesurés séparément puis ensemble ; à vérifier que deux décisions par entracte ne sont pas trop.

Le piège à mesurer : une recharge qui tient dans le match fait tirer « dès que c'est prêt » ; il faut qu'un robot qui garde ses coups pour le bon moment batte celui qui les tire d'office.

### Le prototype, premier tour : la glace comptée seule ne paie pas (9 déc.)

Hors du dépôt, sans écran, 48 graines, en paires contre le 4-3-3-2 (points sur 82, ± l'erreur type). La consigne : quatre entiers de 1 à 6, somme 12, traduits en parts de glace par le canal `F` ; les jambes payées à chaque période, le tiers de la formule du soir, × `m^(G−2)` pour un trio poussé (m, sa part sur celle du défaut ; G = 2 est la formule d'aujourd'hui) ; le banc pondéré, la marche × la glace des joueurs comptés sur leur glace au 4-3-3-2.

| | G = 2 | G = 3 | G = 4 |
|---|---|---|---|
| pousse-tout (5-5-1-1) | +2,7 ± 1,9 | +0,1 ± 2,1 | −6,4 ± 2,2 |
| doseur (suit ses pièces, le pointage, la veille, les jambes) | −2,4 ± 2,1 | −0,5 ± 1,7 | −0,2 ± 1,8 |
| souffle (5-4-2-1 frais, 3-3-3-3 fatigué) | +2,8 ± 1,6 | +0,1 ± 1,8 | −0,9 ± 1,9 |

- **(a) placer vaut le gardien : rouge partout.** Un soir, mêmes dés, avant toute fatigue, le 5-4-2-1 vaut +2,3 points sur 82 et le 3-3-3-3 −3,7 : le plafond de la glace est sous le seuil (2,6 à 5,4). C'est la deuxième cause de mort des treize systèmes d'avant, un poids dans le bruit.
- **(b) pousse-tout perd : vert seulement à G = 4**, où doser ne rapporte rien non plus ; à G = 2, pousser tout le temps vaut autant que doser.
- **(c) aucune répartition d'office : vert** (14 à 48 % au plus), ce qui ne dit rien quand le choix ne pèse pas.
- **Le banc pondéré ne se mesure pas** : −0,5 avec, −0,8 sans.
- Le moteur joue déjà chaque match en trois périodes (`jouerEnPeriodes` est le seul chemin) : rien à défaire de ce côté. Le 4-3-3-2 du prototype fait +2,0 ± 1,7 contre le malin d'aujourd'hui, 10 congédiés contre 6 sur 48 : sans cause établie.
- Pas fait : la sensibilité à `ENERGIE_EFFET` (ce que les jambes coûtent au jeu) et aux seuils du doseur.

**Ce que ça veut dire** : répartir douze présences déplace trop peu de glace. Un coup déclenché, gros et ponctuel, a une chance de sortir du bruit : c'est le deuxième tour.

### Le prototype, deuxième tour : choisir QUAND tirer ne paie pas non plus (9 déc.)

Même copie, 48 graines, la glace au 4-3-3-2 pour tous. La pièce du coach reste passive ; chaque autre pièce allumée est un coup : tiré avant une période, il y joue sa marche × K, puis recharge **R = K − 1 périodes**, comptées d'un match à l'autre (tiré d'office, un coup vaut donc en moyenne le passif). Courte : K = 2, R = 1. Longue : K = 6, R = 5.

| Bras | Points sur 82 contre le banc passif | Gros matchs gagnés / joués |
|---|---|---|
| d'office, courte | −3,5 ± 1,8 | 10,1 / 17,1 |
| gardeur, courte | −1,8 ± 1,8 | 10,4 / 16,9 |
| au hasard, courte | −7,7 ± 2,0 | 9,0 / 16,5 |
| d'office, longue | −5,2 ± 1,5 | 10,4 / 17,3 |
| gardeur, longue | −6,9 ± 2,0 | 10,5 / 17,1 |
| au hasard, longue | −9,5 ± 2,3 | 9,4 / 16,7 |

- **(a) garder ses coups bat tirer d'office : rouge.** Gardeur − d'office : +1,7 ± 1,7 (courte), −1,7 ± 1,4 (longue) ; en gros matchs gagnés, +0,2 ± 0,5.
- Le seul signal : tirer au hasard perd 4 points et un gros match par run. **Tirer compte ; quand, non.**
- Avec « souffle » pour la glace : +0,8 ± 1,4 de plus, rien d'additif.
- **Une mise en garde sur les deux tours** : « points × 82 » flatte une run congédiée, qui évite son dernier quart ; le +2,0 du 4-3-3-2 contre le malin en venait (sur les 37 paires complètes : +0,6 ± 1,9), et les 10 congédiés contre 6 sont du bruit sur des objectifs binaires.

**Pourquoi, en une idée** : dans un moteur qui tire une période sans mémoire, une période en vaut une autre. Un coup en première rapporte en moyenne ce qu'il rapporte en troisième ; une recharge qui ne s'accumule pas ne laisse qu'un tir par gros match, c'est la force du passif étalée autrement. Pour que *quand* compte, il faut que quelque chose change d'une période à l'autre et se lise d'avance — ce que l'adversaire annonce (l'intention du duel existe déjà, elle vise tes joueurs par leur nom) — ou que les coups s'accumulent pour se dépenser ensemble là où l'enjeu est plus gros.

### Ce que JP répond aux deux tours rouges (9 déc.)

JP : *Au lieu d'intention, partir des stats et tendances de l'adversaire ? Et avoir les deux.* Donc : le bon coup se **déduit** de ce que l'adversaire est (ses vraies stats, sa dominante, ses tendances), rien n'est annoncé — la même règle que pour l'impact, des données lisibles dont on déduit ; **et** des charges qui s'accumulent pour se dépenser ensemble. Le troisième tour mesure lire seul, garder seul, puis les deux, avec un « devin » qui connaît le jeu réel de la période comme borne haute : l'écart entre celui qui lit et le devin dit ce que vaut l'information.

### Le prototype, troisième tour : garder paie aux gros matchs, lire ne porte pas (9 déc.)

Même copie, 48 graines, écarts **bruts** en paires. **Leur jeu** : à chaque match, à chaque période, l'adversaire joue une des cinq intentions, tirée de ses tendances (sa dominante une fois sur deux en première, puis il garde son jeu 70 % du temps), jamais annoncée. **Les charges** : une par match et par pièce (hors celle du coach), plafond 3 ; `n` charges dans une période y jouent la marche × K × n, la borne du canal à ×6. K = 3 sans lecture ; avec, 4,5 si le coup répond à leur jeu, 2 sinon.

| Contre celui qui tire d'office | Points bruts | Gros matchs gagnés |
|---|---|---|
| les charges seules — gardeur | −5,0 ± 1,9 | **+1,6 ± 0,4** |
| la lecture seule — liseur | −0,8 ± 1,9 | +0,2 ± 0,4 |
| la lecture seule — devin | −1,3 ± 2,7 | +0,3 ± 0,5 |
| les deux — liseur-gardeur | −4,2 ± 2,3 | **+2,4 ± 0,4** |
| les deux — devin | −1,1 ± 1,6 | +0,6 ± 0,3 |

- **Garder porte, sur les gros matchs seulement** : 1,6 à 2,4 gros matchs de plus par run (sur 16,6 joués, 10,5 gagnés au passif), nettement hors du bruit — et 4 à 5 points de moins, parce que le banc est à sec quatre soirs sur cinq. Un plancher passif (une demi-marche permanente) garderait peut-être l'un sans l'autre : non mesuré.
- **Lire ne porte pas** : le liseur répond juste 44 % du temps, le hasard 41 %. Même le devin, qui sait, ne bat pas celui qui tire d'office : un coup concentré rend moins que la même force étalée. Et une tendance assez forte pour se lire à coup sûr redevient la contrée de la V13 (une intention, une réponse, donc un bouton : *c'est pas un vrai jeu*).
- Les données n'ont aucune tendance par période : les shards ne gardent que des totaux par joueur.
- D'office ne donne pas de force gratuite (+1,1 ± 2,2 et −2,1 ± 2,2 contre le passif).
- **Mal calé, à dire** : poser « leur jeu » un soir ordinaire déplace à lui seul le passif de 6 points bruts ; le bras de la lecture est à recaler avant toute suite.

**Ce que trois tours établissent** : dans ce moteur, aucun choix *à l'intérieur* d'un match ne sort du bruit — ni la glace, ni le moment, ni la réponse. Le seul choix qui pèse est *entre* les matchs : ce que je dépense ce soir, je ne l'ai pas pour le rival. C'est la décision d'une affiche, pas un combat de période. Pour qu'une période en vaille plus qu'une autre, il faudrait que le moteur ait une mémoire dans le match (le pointage qui change le jeu, la fatigue du soir, un élan) : la ligne du temps, un chantier de moteur.

### Ce que JP tranche après trois tours (9 déc.)

**« Donner une mémoire au match »** : que le moteur fasse qu'une période n'en vaille plus une autre, pour que le moment d'un coup compte. C'est un chantier de moteur (`MOTEUR.md`, la calibration), pas une règle du Rogue. Avant tout devis, un quatrième tour hors du dépôt : l'inventaire de ce que le moteur garde déjà d'une période à l'autre ; un témoin sans toucher au moteur (le robot « levier », qui ne dépense qu'en période serrée, avec un plancher passif) ; puis trois mémoires mesurées chacune pour ce qu'elle rend au choix du moment **et** pour ce qu'elle déplace à la calibration — les effets de pointage, les jambes du soir, l'élan.

### JP élargit (9 déc.) : le match en tours, à cartes

JP : *Dude, refais les adjoints, comment le moteur marche, pour que ça devienne un genre de roguelike avec des « tours » de décision, card game style, qui influence le moteur.* On ne greffe plus un choix sur un moteur qui n'a pas de place pour lui : le match devient une suite de tours où l'on joue des cartes, et le moteur se refait pour que ces tours pèsent. Les trois tours rouges en donnent le cahier des charges : un tour doit laisser un état que le suivant lit ; un effet concentré doit rendre au moins autant qu'étalé ; aucune table « ils font ceci, réponds cela ».

En cours, en parallèle : deux règles complètes du match en tours, écrites par deux concepteurs indépendants (l'un parti du Rogue, l'autre des grands jeux de cartes), et l'architecture du moteur qui les porterait ; le quatrième tour de mesure (la mémoire dans le match) continue. Ensuite : JP tranche entre les règles, un prototype jouable par des robots, puis le devis.

### Deux règles du match en tours, et ce que le moteur peut porter (9 déc.)

Rien n'est mesuré ici : deux règles sur papier, chacune avec son test de robots écrit d'avance.

**Le moteur** (lu dans le code) : d'une période à l'autre il ne garde que le pointage, et ne le lit pas ; le trio de fermeture, le gardien et les jambes sont fixes tout le match. `jouerPlage` joue déjà n'importe quelle plage au prorata ; la plus petite tranche honnête est de 5 minutes (les punitions ne sont jamais à cheval). Deux chemins : **A**, le moteur d'aujourd'hui en tranches avec un état minimal et un flux de dés par tranche (250 à 400 lignes, la calibration presque intacte si on le garde à ton match du Rogue) ; **B**, un vrai moteur par séquences, possession, zone, tir (1 500 à 2 500 lignes, tout `MOTEUR.md` à recalibrer, le 82-0 change). Manquent à une carte : un canal de qualité par trio, un canal par situation, le dernier changement par tranche. La chance affichée resterait fixe, comptée « sans rien jouer ».

| | « La pression » | « La glace penche » |
|---|---|---|
| Le principe | Installer, puis encaisser : la pression (0 à 3) monte par des cartes, une autre carte la vide en frappant ×1,25 à ×3 ; un but contre ou une punition la casse | Envoyer est une dette : chaque unité a du souffle (0 à 4), envoyer coûte 2 ; une pente à cinq crans penche vers qui gagne le tour aux tirs |
| Un tour | Nommer son trio de tête, jouer une carte d'une main de 4 | Envoyer un trio et une paire, au plus un coup ; ni pioche ni énergie, ta main est ton banc |
| D'où viennent les cartes | Une par marche de chaque pièce, deux du coach, trois de base ; chacune exige un **porteur** au bon badge dans le trio de tête | Tes sept unités (leur texte vient de leur accord), tes pièces en coups à charges gardées d'un match à l'autre, le coach et tes ★ une fois par match |
| La mémoire du match | La pression, le souffle des trios, les cartes jouées, le pointage | Le souffle, la pente, la punition qui déborde, le pointage |
| L'adversaire | La même règle ; son trio de tête sort d'une pile visible, son style règle son tempérament | La même règle par une politique fixe lue dans sa saison ; tout est public, l'incertitude est dans les dés |
| Les combats | Tous les soirs : 3 tours un soir ordinaire, 9 un gros match ; ~450 décisions | Les gros matchs seulement (~25 par run), 9 tours ; les 65 autres soirs comme aujourd'hui, ils rechargent les coups ; ~450 envois |
| Son plus grand risque | Qu'un seuil fixe (« encaisse toujours à 2 ») vaille le joueur qui lit | Que « le plus frais, tout de suite » vaille la lecture : neuf touchers de rituel |
| À reposer à JP | Le trio de tête contre le leur frôle l'appariement, refusé deux fois | Défait « tous les soirs un combat » du 9 déc. |

Les deux tiennent sur le chemin A, en 9 tranches de 6 min 40. Les deux défont « une pièce multiplie tout le match », « un match lancé est joué » et l'intention du duel.

### Ce que JP tranche sur le match en tours (9 déc.)

1. **Le mariage des deux règles** : tes unités et leur souffle comme matière (« La glace penche »), installer puis encaisser comme moteur du tour, une carte exige un porteur (« La pression »).
2. **Court le soir, long au gros** : un soir ordinaire en 3 tours, un par période ; un gros match et les séries en 9 tours. Aucun soir sans décision ; environ une heure de choix de plus par run, à mesurer.

La règle v0 du prototype : l'unité de tête prend ~45 % de sa glace et coûte 2 de souffle (0 à 4, +1 hors de la tête, +2 à l'entracte, « à bout » à 0 ou 1) ; la pression (0 à 3, publique) monte en gagnant le tour par 3 tirs ou par une carte qui installe, se perd sur un but contre ou une punition, se plafonne à 1 quand on mène par deux ; la pièce du coach reste passive, chaque autre pièce donne une carte par marche, qui installe ou qui encaisse (×1,25 · 1,6 · 2,2 · 3 selon la pression, puis la vide) ; la carte de la troisième marche est lourde (absente deux matchs) ; l'adversaire joue la même règle par une politique lue dans sa saison, tout son état public. Six critères de robots : celui qui lit bat le meilleur réflexe fixe ; le hasard perd ; aucun seuil ni aucune unité d'office ; trois encaissements à 0 rendent moins qu'un à 3, dans les buts ; les buts et les tirs restent ceux d'aujourd'hui ; aucune force gratuite.

### Le prototype, quatrième tour : la mémoire du match ne vaut pas le chantier (9 déc.)

Même copie, 48 graines. Les charges du troisième tour (une par match et par pièce, plafond 3, K = 1,5) avec un **plancher passif** d'une demi-marche. Le robot « levier » ne dépense qu'en période serrée (tout en troisième à un but ou moins ; en deuxième s'il a deux charges). Trois mémoires ajoutées au moteur, une à la fois : **M1** le pointage (qui mène lance 6 % de moins par but d'écart et finit 4 % mieux, l'inverse pour qui traîne), **M2** les jambes du soir (payées à chaque période, un coup coûte des jambes aux joueurs comptés), **M3** l'élan (la période gagnée donne +5 % de finition à la suivante — une invention de jeu, sans mesure de hockey).

Contre celui qui tire d'office, sur les **paires de runs complètes** (les bruts tirent au sort sur qui est congédié : même le hasard y « bat » d'office de 4 points) :

| Monde | Le meilleur qui choisit son moment | Points | Gros matchs gagnés |
|---|---|---|---|
| aujourd'hui | levier | +2,4 ± 2,2 | +1,2 ± 0,5 |
| aujourd'hui | gardeur | −0,2 ± 1,9 | +1,8 ± 0,5 |
| M1, le pointage | lecteur | +5,1 ± 2,4 | +0,8 ± 0,5 |
| M2, les jambes du soir | levier | +1,5 ± 1,7 | +0,8 ± 0,4 |
| M3, l'élan | lecteur | +2,1 ± 1,9 | +0,9 ± 0,5 |

- **Le plancher passif efface les −5 points du gardeur** et garde ses gros matchs.
- **Choisir son moment vaut +1,5 à +5 points et environ un gros match de plus par run, mémoire ou non** : le levier du pointage serré existe déjà dans le moteur d'aujourd'hui, dès qu'il y a quelque chose à garder et un plancher.
- **M2 coûte une recalibration** (buts −6 %, buts en troisième −12 %) ; M3 n'a pas d'appui réel et met 88 % des coups en troisième ; M1 est la seule où lire paie, mais tirer d'office y tombe de 5,6 points sans cause établie.
- À 48 graines, rien de cela n'est hors du bruit sur les points ; seuls les gros matchs gagnés le sont. À confirmer à 128 graines, sur les paires complètes.

**Pour le match en tours** : le poids d'une carte vient du pointage serré en fin de match ; il lui faut un plancher passif ; empiler la force rend moins que l'étaler — ce que la table convexe de la règle mariée doit renverser, et que son prototype mesure (le critère d).

### Le prototype, cinquième tour : le match en tours à pourcentages (9 déc.)

La règle mariée v0 (les tours, le souffle, la pression, des cartes qui multiplient un canal), jouée par des robots, 48 graines, points bruts. Calée pour que jouer d'office vaille le banc passif (K = 4,5, borne ×4).

| Contre celui qui joue d'office | Points | Gros matchs gagnés |
|---|---|---|
| liseur | **+5,9 ± 2,6** | +0,5 ± 0,4 |
| liseur sans souffle | +3,6 ± 2,5 | |
| liseur sans pression | +3,5 ± 2,3 | |
| encaisse toujours à 2 | −5,5 ± 2,5 | |
| hasard | −4,8 ± 2,7 | −1,1 ± 0,4 |

- **Pour la première fois, lire le match sort du bruit aux points** (2,3 écarts-types, une seule mesure, à confirmer sur des graines neuves), et le souffle comme la pression y contribuent.
- **Mais la force et la convexité se contredisent** : une tranche est un neuvième du match ; pour valoir le banc passif (19 points sur 82, mesuré), une carte doit déjà pousser ×2,1 sans pression, et la borne écrase la table — trois encaissements à 0 rendent plus (0,49 but) qu'un seul à 3 (0,38). Quand on baisse la force pour que la convexité tienne, lire ne paie plus (0,0 ± 1,6). **Un multiplicateur n'est pas le bon véhicule** : la carte qui pose un événement discret ne passe pas par cette borne.
- **Un soir en 3 tours tue les deux systèmes** : la pression tombe 84 % du temps avant de servir, et l'entracte rend le souffle que la tête coûte — toujours le premier trio (70 % des envois). Les tours ne valent qu'aux gros matchs ; les soirs ordinaires restent joués d'office.
- **Attendre perd** : la pression se perd trop (un but contre 21 % des tours, une punition 31 %). À changer : seulement sur un but contre.
- Les planchers de `jouerPlage` gonflent le jeu de 6 % à 9 tranches ; deux politiques automatiques, une fois corrigé, rendent les buts et les tirs d'aujourd'hui à 2 % près.
- Le banc passif vaut 19 points sur 82 : une raison de plus de le garder (JP : la base reste) et de poser les cartes à côté, pas à sa place.

## 8. Ce qui reste à savoir avant un devis

- Mesurer l'écart entre ta chance affichée et celle du duel qu'une affiche lance.
- Jouer une run à la main pour juger les marques rouges de l'Alignement (73 soirs sur 81).
- JP : cette lecture est-elle la bonne ? Et lesquels des autres éléments « non réfléchis » qu'il a vus ne sont pas dans la table de la partie 2 ?
- Ensuite seulement : l'arbre des destinations qui découle de la partie 3, puis un écran à la fois, en commençant par le plus lourd (signer).
