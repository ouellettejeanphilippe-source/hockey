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

## 5. Ce qui reste à savoir avant un devis

- Compter, avec les robots, combien de fois par run chaque décision se présente (signer, pièce, affiche) : la table de la partie 3 doit s'appuyer sur des comptes, pas sur des règles.
- JP : cette lecture est-elle la bonne ? Et lesquels des autres éléments « non réfléchis » qu'il a vus ne sont pas dans la table de la partie 2 ?
- Ensuite seulement : l'arbre des destinations qui découle de la partie 3, puis un écran à la fois, en commençant par le plus lourd (signer).
