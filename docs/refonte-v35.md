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

## 7. Ce qui reste à savoir avant un devis

- Mesurer l'écart entre ta chance affichée et celle du duel qu'une affiche lance.
- Jouer une run à la main pour juger les marques rouges de l'Alignement (73 soirs sur 81).
- JP : cette lecture est-elle la bonne ? Et lesquels des autres éléments « non réfléchis » qu'il a vus ne sont pas dans la table de la partie 2 ?
- Ensuite seulement : l'arbre des destinations qui découle de la partie 3, puis un écran à la fois, en commençant par le plus lourd (signer).
