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

La tranche 1, dans `js/run-scenes.js`, `js/run-jeu.js`, `js/run.js` et `style.css` :

- `pageBureau` (ce soir en plaque, le proprio en phrases, le fil, ton banc en vignettes) et `sceneFeuille` (l'écran d'après « Jouer ce soir ») — remplacés par une seule page, Ce soir.
- `sceneQuart` (l'ouverture du quart : 12 notions, aucune décision) — ses demandes vont à la fin du bilan et derrière la ligne d'objectif.
- `panneauAutour` et `panneauDuQuart` (les panneaux du bureau en large) — leur maison est la Ligue ; la droite de l'accueil porte ce qu'on lit du match.
- `hierDit` et la classe `.rn-fl` (le fil) — une voix à la fois.
- `retourAuBureau` et le geste `retour-bureau` (avec le geste « aller » de « Jouer ce soir ») — il n'y a plus d'aller-retour ; encercler se défait d'un bouton.
- Les classes `.rn-quart` et `.rn-autour` — les blocs du bureau qui partent avec leurs panneaux.

Ce qui reste, et pourquoi :

- **Les cartes de joueur** (`carteJ`) et **les cartes de jeu** (`carteP`), telles quelles (JP, deux fois).
- **Les tableaux du 25 nov. et du 3 déc.** (`pageAlignement`, `pageMasse`, `pageLigue`, `pageMonClub`, `sceneClubVu`, `sceneMatchVu`) : c'est le « max de stats » que JP veut garder ; ils sont la couche « sur demande ».
- **La grille de la V31** (`milieu`, `boite`, `colonne`, `comptoir`, `trait`) : elle tient à toutes les tailles.
- **Le direct et son sommaire** (JP, 25 nov.), **les histoires**, **le Club**, **les séries**.
- `comparatifHtml`, `formeHtml`, `surveillerHtml`, `clesHtml` : les vues de détail de la feuille, à un toucher.

Le test du zéro : Ce soir s'écrit depuis la maquette, pas depuis `pageBureau` ; rien du fil ni de l'aller-retour ne survit dans le neuf.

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

## Ce qui reste à poser à JP

- **Le fil part, une voix à la fois le remplace** (l'histoire, l'infirmerie, l'analyste, dans cet ordre) ; les pochettes s'ouvrent du compte de jetons. Le fil lui avait été redemandé le 16 nov. : à confirmer avant la tranche 1.
- **Les missions s'ajoutent aux trois demandes du quart, ou les remplacent au quart I** d'une première run ; ce qu'une mission paie (tranche 4, mesuré d'abord).
- **« Ton jeu, ce soir » au résultat** : dire ce que tes cartes ont fait dans ce match-là demande de le rejouer sans elles ; le coût se mesure avant (tranche 3). Sinon la ligne part : elle recopie aujourd'hui une phrase fixe.
- **La règle du coach, sa pièce « ×1,1 » et l'intention du rival** : au départ, elles ne sont plus dites ; restent-elles dans le jeu ? La preuve à lancer d'abord : `FORCE_DUEL=0 REGLAGES='{"PRIME_DU_QUART":0}' GRAINES=64 FILS=3 node scripts/mesure_run.mjs`.
- **Le mot du segment « Jeu » de l'Alignement**, que « Ton jeu » rend ambigu (tranche 2).
