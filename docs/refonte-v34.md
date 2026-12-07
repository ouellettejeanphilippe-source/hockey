# V34 — le Rogue, clair comme GTA

Le devis de la refonte de l'interface, du parcours et de la clarté du Rogue. Les maquettes : `docs/maquettes/v34.html` (onze écrans à 390 × 844). Ce fichier porte le dessin d'ensemble et la tranche 1 ; chaque tranche suivante aura son devis (`docs/refonte-v34-2.md`…), avec son « Ce qui part » à elle, pour que `check_refonte` juge chaque PR sur ce qu'elle retire.

## 1. Ce que JP a dit

JP, 7 déc. 2026 : *Le ui, ux, clarté du jeu, etc, tout à améliorer*. Puis : *En gros, je suis un nerd et j'adore avoir un max de stats, narration etc, mais ça doit justement être avantageux et clair pour le joueur dans son expérience. Pense comment gta ont beaucoup de fonctionnalités, mais c'est toujours clair et concis.*

Tranché sur les maquettes, le 7 déc., par quatre questions :

- **L'accueil : la direction 1, le match.** Ce soir est l'accueil ; un soir passe de 5 touchers à 3.
- **La première run : le proprio, par missions.** Une demande à la fois, celle qui fait jouer une fonction quand elle sert.
- **Les mots : les trois changent.** « Ton jeu » pour « ton banc », « encercler un match » pour « poser une affiche », « trois offres » pour « portes » et « joueurs tendus ».
- **La cote sur 20 se montre où l'on signe** (le repêchage, les offres, l'échange). L'interdit d'octobre (« pas de cote générale à l'écran ») lui a été reposé dans la question.

Puis, le même jour, les maquettes vues : *Genre, un bon exemple, comment ça je vois juste une paire de Def de l'adversaire. On dirait que rien de l'interface a été pensé pour un humain.* La cause : à la feuille du soir, au téléphone, la liste s'arrêtait à trois trios et une paire pour tenir à côté de la carte, sans le dire (`sceneFeuille`). C'est une coupe faite pour la mise en page, pas pour celui qui lit ; l'inventaire en trouve trois autres (plus bas, « Rien n'est coupé en silence »).

Ce que les trois lectures d'avant les maquettes ont mesuré :

- À froid, sur 66 captures, sans le code : 44 mots ou symboles devinés, dont 10 qui bloquent (« pièce de banc », « 12 / 15 ●○○ », « affiche à poser », « portes », « 94 % — 6 % », « +1,5 » sur une carte) ; le cœur du jeu, des badges additionnés dans des pièces à marches, n'est présenté nulle part.
- Le parcours : un soir ordinaire fait 5 touchers et 4 écrans pour 2 décisions (le gardien, l'affiche), toutes deux à la feuille ; de 54 à 70 % des mots du bureau y étaient la veille ; 91 % de son texte est à 13,5 px ou moins, et le plus gros est le nom de l'adversaire, à 20 px ; au résultat, le plus gros chiffre est ton rang d'hier (26 px) ; ton banc vit dans dix scènes sous cinq formes.
- Les notions, sur quatre premières runs : 77 à l'écran, 57 avant la première mise au jeu ; `sceneDepart` en lance 19 et `sceneQuart` 12, sans une décision ; la cote sur 20 s'affiche à l'Alignement et nulle part où l'on signe.

## 2. Ce que le joueur ressent

« Je suis le DG, et je sais toujours quoi faire maintenant. » Le jour ordinaire : j'ouvre le jeu, je vois le match de ce soir et ma chance, je règle mon filet, je joue ; trois touchers. Le pic : un match encerclé gagné, trois offres sur la table, et le chiffre qui me dit laquelle change mon club. Le nerd n'y perd rien : chaque tableau d'aujourd'hui reste, à un toucher, au même endroit.

Quatre couches, comme dans GTA :

1. **Toujours là** : l'en-tête (le quart, le match, ton rang, tes jetons, tes cœurs) et, dessous, **la ligne d'objectif** — une phrase, ce que le proprio attend maintenant, son compte.
2. **Maintenant** : un seul gros élément par écran (ta chance à l'accueil, le pointage au résultat, la carte choisie aux offres).
3. **Au moment où ça sert** : une invite de deux phrases, une fois, à côté du bouton qu'elle présente ; un chiffre à côté de la décision qu'il sert.
4. **Sur demande** : les cinq onglets et leurs tableaux, tels quels ; le carnet, à la pause.

La boucle nourrie : le soir (plus court), le quart (la ligne d'objectif le tient devant), la première run (une chose à la fois).

## 3. Les règles du jeu

### L'accueil : « Ce soir » (tranche 1)

Le premier onglet s'appelle **Ce soir** et il est la feuille du soir. De haut en bas, au téléphone (la maquette « Direction 1 ») :

1. **L'en-tête**, inchangé.
2. **La ligne d'objectif** : la demande du proprio la plus près d'être manquée (les points d'abord tant qu'il en manque, sinon le rival, sinon tes matchs encerclés), en une phrase et un compte (« Va chercher 18 points en 15 matchs · 6 / 24 »), une barre fine dessous. La toucher ouvre les trois demandes du quart et ce qu'un bilan manqué coûte. Elle est présente dans toutes les scènes d'un quart, à la même place.
3. **L'affrontement** : ton écusson, le leur, ta fiche et la leur, et **ta chance**, le seul gros chiffre de l'écran (64 px) : c'est la jauge « 94 % — 6 % » d'aujourd'hui, enfin nommée. Une ligne dit le lieu et les dos-à-dos.
4. **Trois clés** : des sept chiffres comparés, les trois plus grands écarts de ce soir, chacun des deux côtés, le meilleur en blanc ; puis **la voix du jour** (une seule : l'analyste par défaut, avec son vrai chiffre) ; puis « Les sept chiffres, leurs lignes, à surveiller › », qui ouvre les deux vues d'aujourd'hui (« Les clubs », « À surveiller »), telles quelles.
5. **Devant le filet** : tes deux gardiens, deux boutons, chacun son % d'arrêts, sa fiche, ses jambes. Changer de gardien recalcule ta chance.
6. **Encercler ce match** : un bouton, ce qu'il paie (12 à 20 jetons et trois offres), ce qu'il t'en reste ce quart. Encerclé, le bouton se remplit et dit « Ne plus encercler » ; rien d'autre ne se retire. Un soir de rival, d'élite ou de séries, la case porte la marque du soir à la place (l'élite : « Mettre l'enjeu »).
7. **Ton jeu** : une rangée de cinq jetons (le pictogramme, le compte sur la marche, les trois points), la carte la plus près de sa marche cerclée d'or et nommée (« La ligne bleue : il t'en manque 1 »). La toucher ouvre Alignement › Ton jeu.
8. **Au match**, sous le pouce ; puis les cinq onglets.

**Un soir ordinaire, trois touchers** : « Au match » ; « Passer à la fin », qui mène droit au résultat (le direct regardé jusqu'au bout finit sur « Continuer », qui y mène aussi) ; « Continuer », qui ramène à Ce soir.

**Ce que le fil portait** : *hier* est dit par le résultat ; *tes affiches* par le bouton Encercler ; *l'infirmerie* par une pastille sur l'onglet Alignement et par la voix du jour le matin d'une blessure ou d'un retour ; *une histoire* prend la voix du jour (« Le capitaine veut te parler de Koivu › ») ; *les pochettes* s'ouvrent du compte de jetons de l'en-tête et gardent leur maison à la Masse. Une voix à la fois, dans cet ordre : une histoire, l'infirmerie, l'analyste.

**L'ouverture du quart** part : le bilan d'un quart se termine par les trois demandes du suivant (le rival, l'élite, tes matchs à encercler), et « Continuer » ramène à Ce soir, où la ligne d'objectif les tient. Au quart I, le premier « Ce soir » ouvre les trois demandes une fois.

**En large** (dès deux colonnes) : à gauche ce qu'on décide (l'affrontement, le filet, encercler, « Au match »), à droite ce qu'on lit, déjà ouvert (les sept chiffres, leurs lignes, à surveiller) ; à trois colonnes, ton jeu en cartes complètes. Le classement autour de toi et les matchs du quart gardent leur seule maison, la Ligue.

### Rien n'est coupé en silence (toutes les tranches)

Une liste répond à une question entière (« qui joue contre moi ce soir ? ») : **elle est complète, ou elle dit qu'elle ne l'est pas** — combien il en reste, et le reste à un toucher (« Karlsson · Klingberg · 4 autres », « Les sept chiffres › »). Jamais une liste arrêtée pour tenir dans sa boîte. Les coupes muettes d'aujourd'hui, dans `js/run-scenes.js` :

| Où | Ce qui est coupé | Ce qui le règle |
|---|---|---|
| La feuille du soir, au téléphone | leurs trois premiers trios et une seule paire | **fait le 7 déc.** : leurs quatre trios, leurs trois paires, leur gardien ; à la tranche 1, la vue « Les clubs » |
| Le fil, « De retour » | deux noms, jamais le troisième | tranche 1 : la voix du jour dit « et 1 autre » |
| Le résultat, « Ailleurs dans la ligue » | les dix premiers de tous les matchs joués depuis ton dernier (souvent vingt ou trente) | tranche 3 : ceux qui te touchent d'abord (ton rival, tes voisins au classement), le compte du reste, et la soirée entière à un toucher (Ligue, la cédule) |
| L'échange, « Qui sort » | quatorze joueurs de son groupe au plus : ton quinzième attaquant ne s'y voit pas | tranche 3 : tous ceux de son groupe, la sortie proposée en tête |

### Ton jeu, en une seule forme (tranche 2)

Deux formes, et seulement deux : **la rangée** (cinq jetons : à l'accueil, aux offres, à l'échange, au repêchage) et **la carte** (Alignement › Ton jeu, la maquette « Ton jeu ») : le pictogramme, le nom, le compte et la barre vers la marche, **l'effet dit « sans elle › avec elle »** en vraies stats (« Leurs tirs : 32,3 › 29,5 par match », le chiffre de droite est celui de tes tableaux), ce qu'elle compte et qui compte. La plus près de sa marche vient en tête. La carte de jeu illustrée (`carteP`) ne sert plus qu'aux moments où une pièce se choisit ou se gagne.

### Les mots (tranche 2)

« Ton jeu » (les pièces et leurs marches), « encercler un match », « trois offres », partout : les écrans, les objectifs du proprio, les règles, `.claude/rules/vocabulaire.md`. Les identifiants et les clés de sauvegarde (`R.banc`, `Q.affiches`, `R.portes`) ne bougent pas. Le segment « Jeu » de l'Alignement (Points · Jeu · Forme) change de mot pour ne pas se confondre avec « Ton jeu » : à poser à JP avec la tranche 2.

### Le chiffre où il décide (tranche 3)

- **La cote sur 20** (la même fonction que l'Alignement, js/ratings.js) sur chaque carte offerte : au repêchage, aux trois offres, à l'échange. La carte choisie dit **« 13 contre 9 »** : celui qui arrive à côté de celui qui sortirait.
- **Le résultat** (la maquette « Le résultat ») : le pointage en héros (76 px), le perdant en gris ; la manchette que le jeu écrit déjà, dessous ; **« Ce que ça change »** en trois lignes (ton rang avant › après, la demande du proprio, tes jetons et d'où ils viennent) ; les trois étoiles ; les vues Sommaire · Chiffres · Feuille, telles quelles.

### La première run (tranche 4)

- **Les missions** : à la run 1, la ligne d'objectif porte une mission à la fois (« Le proprio te demande »), ouverte quand sa fonction sert : bâtir ton club (le repêchage : le plafond, la cote, ton jeu), gagner un match, reposer ton gardien (au premier dos-à-dos), encercler un match, signer une offre, allumer une marche de ton jeu, ouvrir une pochette ; au quart II le rival et le marché ; au quart III l'élite et son enjeu. Les trois demandes du quart restent ce que le bilan juge, derrière la ligne.
- **L'invite** : une fois, à côté du bouton, deux phrases et un vrai chiffre lu dans `RUN` ; « Compris » la range au carnet.
- **Le carnet**, à la pause : chaque notion vue, une ligne et ses vrais chiffres ; celles à venir, par leur nom seulement. Il remplace la page des règles pour le Rogue.
- **Le départ** (la maquette « Le départ ») : ce qu'on fait ici (« Tu es le DG. 82 matchs. »), ton entraîneur et le hockey qu'il joue, ton club à repêcher. Sa règle, sa pièce et le budget reviennent quand ils servent.
- Dès la run 2 : tout est ouvert, aucune mission, les invites déjà vues ne reviennent pas.

## 4. Les chiffres

Aucune formule de match ne change à la tranche 1.

- **Ta chance** : `chanceDuSoir` d'aujourd'hui, la même, calculée par tranches ; elle ne se montre toujours qu'à un endroit, qui est maintenant l'accueil.
- **Les trois clés** : parmi les sept lignes de `comparatifHtml` (buts pour, buts contre, tirs pour, tirs contre, avantage, désavantage, arrêts du partant), les trois dont l'écart de rang dans la ligue entre toi et eux est le plus grand ; à égalité, l'ordre de la liste. Exemple, match 26 : arrêts du partant ,960 contre ,903 ; buts contre 1,5 (1er) contre 2,8 (9e) ; tirs pour 29,3 contre 31,3.
- **La ligne d'objectif** : l'objectif non tenu dont `etatDeLObjectif` est le plus loin de sa cible au prorata des matchs joués du quart ; les points d'abord à égalité.
- **« Sans elle › avec elle »** (tranche 2) : la valeur de droite est ta moyenne réelle de la saison ; celle de gauche lui retire l'effet de la pièce à sa marche (`effetsDesJoueurs`). Jamais en victoires.
- **Les missions** (tranche 4) : ce qu'elles paient se pose à JP avec leur devis, mesuré en paires sur une première run (`PREMIERE=1`).

## 5. Les cas limites

- **Les séries** : le premier onglet reste « Séries » (`pageSeries`) ; le soir d'un match de série, Ce soir est sa feuille de duel, la case Encercler porte « Match 3 de la série ».
- **Le rival, l'élite** : la même page, la case Encercler remplacée par la marque du soir ; l'enjeu de l'élite s'y met et s'y retire.
- **Un blessé le matin** : la voix du jour le dit ; ta chance tient compte du remplaçant, comme aujourd'hui.
- **Aucun match joué** (le match 1) : les trois clés lisent les chiffres de la carte des joueurs, comme la feuille d'aujourd'hui ; ta fiche dit « 0-0-0 ».
- **Une vieille partie** : une sauvegarde aux phases `bureau`, `feuille` ou `quart` s'ouvre sur Ce soir ; aucune clé ne bouge — `check_sauvegardes`.
- **Le clavier et la manette** : « Entrée » joue le soir (le focus arrive sur « Au match ») ; elle n'encercle pas à ta place.
- **Hors ligne** : aucun fichier neuf à la tranche 1 ; `sw.js` ne change que de version.
- **À 360 × 640** : ta chance, le filet, encercler et « Au match » tiennent sans défiler ; les trois clés et ton jeu défilent dans le milieu — `check_scene`.

## 6. Ce qu'il touche

La tranche 1 : `js/run-scenes.js`, `js/run-jeu.js`, `js/run.js`, `style.css`, `sw.js`, `scripts/essai_run.mjs`, `scripts/check_scene.mjs`, `scripts/lib/run_robot.mjs`, `.claude/rules/interface.md`, `.claude/rules/rogue.md`, `docs/decisions.md`, `LIVRAISON.md`.

Règles fermes :

- **« Le bureau est l'accueil, en cinq onglets »** (interface.md, V30) — **défaite** par JP (la direction 1) : l'accueil est Ce soir ; les cinq onglets restent.
- **« Un soir ordinaire tient en cinq touchers »** — **changée** : trois.
- **« Le fil n'est pas une boîte à vider »** (9 nov., redemandé le 16 nov.) — **remplacée**, à confirmer par JP : le fil part, une voix à la fois le remplace, et rien n'attend toujours une réponse pour jouer.
- **« La feuille du soir porte tes deux gestes, à la même place, au-dessus de tes lignes »** (5 déc.) — **respectée** pour les deux gestes ; tes lignes ne sont plus recopiées (leur maison : l'Alignement).
- **« Ta chance ne se montre qu'à un endroit »** — **respectée** : l'accueil.
- **« Dès qu'il y a deux colonnes, le bureau s'étale en panneaux »** (25 nov.) — **changée** : ce qu'on décide à gauche, ce qu'on lit à droite ; « autour de toi » et « ton quart » retournent à la Ligue.
- **« Chaque soir a sa feuille »** (rogue.md, 16 nov.) — **respectée** : c'est l'accueil.
- **« Le Rogue a l'allure du 82-0 »** — **respectée** : les jetons de couleur, les polices et les cartes ne changent pas.
- **Neuve** (interface.md, à écrire à la tranche 1) : **« une liste est entière, ou elle dit qu'elle ne l'est pas »** (JP, 7 déc. 2026).

Les clés de sauvegarde ne bougent pas.

## 7. Ce qui part

La tranche 1, dans les scènes, la coquille, le cœur et la feuille de styles (la liste se referme quand JP a tranché ce que la revue lui pose, plus bas) :

- `pageBureau` (ce soir en plaque, le proprio en phrases, le fil, ton banc en vignettes) et `sceneFeuille` (l'écran d'après « Jouer ce soir ») — remplacés par une seule page, Ce soir.
- `sceneQuart` (l'ouverture du quart : 12 notions, aucune décision) — ses demandes vont à la fin du bilan et derrière la ligne d'objectif.
- `panneauAutour` et `panneauDuQuart` (les panneaux du bureau en large) — leur maison est la Ligue ; la droite de l'accueil porte ce qu'on lit du match.
- `hierDit` (le fil du bureau) — une nouvelle seulement quand il y en a une. La classe du fil reste : la page d'un club, la forme et « À surveiller » s'en servent.
- Le geste « aller » de « Jouer ce soir » et l'aller-retour entre le bureau et la feuille — encercler se défait d'un bouton. Le retour au tableau des séries reste.
- Les classes `.rn-quart` et `.rn-autour` — les blocs du bureau qui partent avec leurs panneaux.

## 7 bis. Ce qui reste, et pourquoi

- **Les cartes de joueur** (`carteJ`) et **les cartes de jeu** (`carteP`), telles quelles (JP, deux fois).
- **Les tableaux du 25 nov. et du 3 déc.** (`pageAlignement`, `pageMasse`, `pageLigue`, `pageMonClub`, `sceneClubVu`, `sceneMatchVu`) : c'est le « max de stats » que JP veut garder ; ils sont la couche « sur demande ».
- **La grille de la V31** (`milieu`, `boite`, `colonne`, `comptoir`, `trait`) : elle tient à toutes les tailles.
- **Le direct et son sommaire** (JP, 25 nov.), **les histoires**, **le Club**, **les séries**.
- `comparatifHtml`, `formeHtml`, `surveillerHtml`, `clesHtml` : les vues de détail de la feuille, à un toucher.

Le test du zéro : Ce soir s'écrit depuis la maquette, pas depuis la page du bureau d'avant ; rien du fil ni de l'aller-retour ne survit dans le neuf.

Les tranches suivantes nommeront les leurs : les cinq formes du banc (`banc`, `panneauDuBanc`, `.rn-lebanc`, `.rn-pieces`, `.rn-piece-ligne`), le bloc du soir au résultat (`.rn-soir`), les blocs du départ, la page des règles du Rogue dans `index.html`.

## 8. Les réglages

- `TOUCHERS_MAX` (scripts/essai_run.mjs) : 5 → **3**.
- Le nombre de clés à l'accueil : **3** (2 laisse trop peu au nerd, 4 ne tient pas à 360 × 640 avec le filet).
- La taille de ta chance : **64 px** au téléphone ; rien d'autre au-dessus de 20 px sur la page.
- Aucune constante de `RUN` ne change à la tranche 1.

## 9. Les critères d'acceptation

- [ ] Un soir ordinaire tient en trois touchers — `essai_run` (`TOUCHERS_MAX` 3).
- [ ] Ce soir porte ta chance, le filet, encercler et « Au match » sans défiler à 390 × 844 et à 360 × 640 ; rien ne déborde aux six tailles — `check_scene`.
- [ ] La ligne d'objectif est présente et identique dans chaque scène d'un quart (le bureau, le résultat, les offres, l'échange, le marché) — `check_scene` (à écrire : une vérification par scène).
- [ ] Ta chance ne se montre qu'à l'accueil — `check_scene`.
- [ ] Changer de gardien change ta chance à l'écran — `essai_run`.
- [ ] Encercler et ne plus encercler laissent la run dans le même état qu'avant — `check_run`.
- [ ] Les robots jouent la même saison qu'avant, à graine égale (aucune règle de match ne bouge) — `check_run`, `check_graine`.
- [ ] Une sauvegarde d'avant, à chaque phase, s'ouvre sur Ce soir — `check_sauvegardes`.
- [ ] Le neuf ne s'appuie pas sur ce qui part — `check_neuf`.
- [ ] Pas une couche de peinture : ce qui part est parti, le jeu retire au moins une ligne pour deux ajoutées — `check_refonte docs/refonte-v34.md`.
- [ ] Aucune liste coupée en silence : à 390 × 844, l'alignement adverse porte quatre trios, trois paires et un gardien ; une liste abrégée dit combien il en reste — `check_scene` (à écrire : une vérification).
- [ ] À juger par JP à l'essai : est-ce que je sais quoi faire en ouvrant le jeu ? est-ce que mes stats sont toujours là quand je les veux ?

## Les tranches

Une PR chacune, dans l'ordre ; chacune a son devis à partir de la deuxième.

1. **L'accueil est le match** — Ce soir, la ligne d'objectif, une voix à la fois, trois touchers ; ce devis-ci — `essai_run`, `check_scene`, `check_run`, `check_refonte`.
2. **Ton jeu et les mots** — la rangée et la carte, « sans elle › avec elle », les trois mots neufs partout — `check_scene`, `check_mots`, `check_pouvoirs`.
3. **Le chiffre où il décide** — la cote où l'on signe, « 13 contre 9 », le résultat et « ce que ça change » — `check_scene`, `check_run`.
4. **La première run** — les missions, les invites, le carnet, le départ ; la page des règles du Rogue part — `check_run`, `essai_run`, `PREMIERE=1 GRAINES=64 FILS=3 node scripts/mesure_run.mjs`.

## La revue du 7 déc. 2026 : à reprendre

**Verdict : À REPRENDRE.** Deux relecteurs en adversaires (`rogue-ux` sur le parcours, `rogue-design` sur le fun), vingt-quatre constats, lus au code, mesurés sur la maquette et sur huit graines du malin (une première run et une run normale : des ordres de grandeur, pas des bornes). Aucun code de la tranche 1 avant que ces corrections soient écrites dans les parties 3 à 9 et que JP ait tranché ce qui est à lui. La maquette revue : `docs/maquettes/v34-revu.html` (trois écrans, les vrais chiffres de deux soirs).

| Partie | État | Ce qui manque |
|---|---|---|
| 1. Ce que JP a dit | ✓ | |
| 2. Ce que le joueur ressent | ✓ | |
| 3. Les règles du jeu | à préciser | les phases ; le ballottage ; la fin d'un quart ; le duel, l'élite et les séries ; les nouvelles ; les clés |
| 4. Les chiffres | à préciser | la ligne d'objectif (deux règles qui se contredisent) ; « 15 matchs » au match 26 (il en reste 16) ; « 12 à 20 jetons » (le chiffre exact du soir existe) |
| 5. Les cas limites | à préciser | le quart IV, le marché, tout tenu, congédié ; le match 1 ; les séries (la partie se contredit) |
| 6. Ce qu'il touche | à préciser | js/direct.js, vocabulaire.md ; quinze règles fermes touchées et pas nommées |
| 7. Ce qui part | corrigé en partie | des noms qui restent étaient en code (le juge des refontes aurait été rouge par construction) ; huit noms à ajouter une fois le dessin tranché |
| 8. Les réglages | ✓ | |
| 9. Les critères | à préciser | cinq critères sans juge nommé |

### Ce qui casse, du plus grave

1. **Où vit le soir.** Les onglets n'existent qu'à la phase du bureau ; tes deux gestes, ta chance et « Au match » exigent celle de la feuille ; changer d'onglet retire le match encerclé ; ta chance ne se recalcule pas après un échange de lignes ; le filet choisi ne survit pas à quitter-reprendre. **Correction** : une partie « Les phases » — le soir naît à l'arrivée sur Ce soir, il porte ses gestes d'un onglet à l'autre et à la sauvegarde, ta chance se recalcule au retour quand une ligne a bougé ; une sauvegarde d'avant (en feuille, en ouverture de quart) se relit.
2. **Trois touchers.** « Passer à la fin » vit dans le direct, partagé avec le 82-0 et l'exhibition ; `essai_run` compte deux touchers en dur ; un double toucher lancerait un match qui se compte tout de suite. **Correction** : js/direct.js entre à la partie 6 (une option pour le Rogue), les touchers se comptent au vrai direct, « Au match » reste éteint tant que ta chance n'est pas calculée. **Un gros match garde la règle d'octobre** (ses entractes, pas de sortie) : trois touchers, c'est le soir ordinaire.
3. **Le ballottage** se décidait à « Jouer ce soir », qui part ; une première run en voit 3 à 7 au seul quart I. **Correction** : il vient à l'arrivée sur Ce soir, avant tout (une nouvelle qui se répond : réclamer, ou laisser le trou) ; l'ordre reste celui des robots (l'histoire, la pochette, puis lui).
4. **La fin d'un quart.** Les demandes, le rival et l'élite du quart suivant naissent après le marché ; le quart I n'a pas de bilan avant lui ; le quart IV et le congédiement n'ont pas de suivant ; en séries, les objectifs du quart IV traînent. **Correction** : rien ne bouge au cœur (les graines ne bougent pas) ; au premier Ce soir d'un quart, les demandes du proprio s'ouvrent d'elles-mêmes en tête de l'accueil (les trois, le rival, l'élite), sans écran de plus ; une table d'états (quart IV : la ligne des séries ; séries : la série ; bilan et marché : le verdict).
5. **La ligne d'objectif montrait la mauvaise demande** : par la règle de la partie 4, le rival 82 % des soirs d'une première run (72 % où il ne joue pas ce soir-là), et elle réclamait encore 181 soirs sur 189 quand le quart était acquis. **Correction** (maquette revue) : les trois demandes ensemble, chacune avec son compte, sous « le proprio veut 2 de ces 3 » ; aucune règle ne choisit.
6. **« Une voix à la fois » refaisait une boîte à vider** : une histoire pas répondue revient 77 matins sur 82 et prend la voix ; l'analyste ne parle plus que 37 % des matins d'une première run ; de 26 à 32 matins par saison, plus rien ne dit qui remplace un blessé. **Correction** : une nouvelle seulement quand il y en a une — une histoire (un matin, puis elle tombe), l'infirmerie (qui est blessé, qui joue pour lui) ; l'analyste a sa place à lui, avant le match.
7. **Les trois clés** poussaient tes deux gestes sous le pli à 360 × 640 (contre la règle du 5 déc.), inventaient une mesure (« arrêts du partant » n'est pas des sept) et doublaient l'analyste, qui a déjà ses clés. **Correction** : les gestes d'abord ; une clé de l'analyste à l'accueil, de celles que le jeu calcule déjà, qui dit « 1 de 3 » ; les sept chiffres et le reste à un toucher. Au match 1, la feuille dit déjà « rien à comparer ».
8. **Leurs lignes et la feuille du duel n'avaient pas de maison** : leurs trios, leurs paires, leur gardien et la carte de leur vedette n'étaient dans aucune des deux vues promises. **Correction** : « Les deux clubs » les porte au complet (maquette revue) ; la feuille du duel garde ses blocs (leur jeu ce soir et ce qu'il coûte, leur banc en séries, ton banc pièce par pièce, « Au combat »).
9. **Ce qui se perdait avec le fil et l'ouverture du quart** : le prix des pochettes et où elles s'ouvrent ; ce que le match paie ; « s'il tombe, il te tendrait… » (payé en médailles) ; le rival et l'élite annoncés. **Correction** : ce que le match paie est sur « Au match » et sur le bouton d'encercler ou de l'enjeu ; « voir d'avance » garde sa ligne ; les pochettes sont à trancher (plus bas).
10. **Le filet.** Les jambes affichées du partant sont à 100 tous les soirs où le reposer est le bon choix (l'usure vient de la suite de départs, pas montrée) ; à la précision de l'écran, changer de gardien déplace ta chance de 0,9 point en moyenne, écart-type 7,5 : un pile ou face. **Correction** : chaque gardien dit sa suite de départs ; la chance au changement de gardien est à trancher (plus bas).
11. **Encercler** annonçait « 12 à 20 jetons » alors que le chiffre du soir est connu, et ne disait ni les soirs qui restent ni la hauteur des offres. **Correction** : le chiffre exact, « 2 pour 14 soirs », les soirs à venir à un toucher (la cédule).
12. **En large**, la colonne de lecture ferait environ 1 090 px dans 728 (calculé sur une capture, pas mesuré) ; aucun juge ne mesure 1280 ni 1920. **Correction** : une maquette en large avant le code, et deux tailles de plus au juge des scènes.
13. **Rien ne se dit deux fois** : la maquette redisait le rang et le match de l'en-tête dans l'affrontement, et le résultat redisait le proprio. **Correction** : faite à la maquette revue ; à tenir au résultat (tranche 3).
14. **Les tranches 2 à 4** : « ton jeu » se cogne à « leur jeu » (leur intention), au segment « Jeu » et à la famille « Jeu » ; les missions suivent un ordre que la première run ne vit pas (premier blessé au match 2 à 6, premières offres au match 14 en médiane, 40 jetons dépensés avant le match 1) ; la cote sur 20 en héros contredit « un appui, pas le centre » (27 oct.), manque pour 13 offerts sur 138 et trompe sur une paire sur quatre ; « trois offres » est faux quand le contrôle en donne quatre. **Correction** : chacune au devis de sa tranche, avec ses questions.

### Les critères sans preuve

`check_neuf` ne lit pas la V34 ; « la même saison qu'avant » n'a pas de juge pour le Rogue ; aucun test pour « encercler puis ne plus encercler », « changer de gardien », « ta chance à un seul endroit » ; le juge du gardien serait une loterie si deux gardiens arrondissent au même pourcentage. À nommer, script par script, quand les parties 3 à 9 se réécrivent.

## Ce qui reste à poser à JP

Posé le 7 déc., sur la maquette revue : **où vivent leurs lignes** ; **les demandes du proprio à l'accueil** (les trois ensemble, ou une phrase) ; **les nouvelles** (une ligne quand il y en a une, le fil d'aujourd'hui, ou une seule voix) ; **ta chance quand tu changes de gardien**.

Avant le code de la tranche 1, ensuite : où s'ouvrent les pochettes et où se dit leur prix ; encercler un match d'avance, à la cédule (une règle neuve) ; le ballottage à l'arrivée sur Ce soir.

Avec le devis de leur tranche : « ton jeu, ce soir » au résultat ; la règle du coach, sa pièce « ×1,1 » et l'intention ; les paires de mots (« ton jeu », « leur jeu », « leur style », le segment « Jeu ») ; les missions du quart I (elles sont les trois demandes, s'y ajoutent, ou paient) ; la forme de la cote aux offres (« 13 › 17 » en appui, ou le chiffre en héros) ; le mot quand il y a quatre offres. À part : la Coupe trop rare au juge à 256 graines (5 sur 256).
