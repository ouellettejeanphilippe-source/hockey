# V34 — le Rogue, clair comme GTA

Le devis de la refonte de l'interface, du parcours et de la clarté du Rogue. Les maquettes : `docs/maquettes/v34.html` (onze écrans à 390 × 844, les directions du départ) et `docs/maquettes/v34-revu.html` (l'accueil redessiné après la revue : c'est elle que le code de la tranche 1 reproduit). Ce fichier porte le dessin d'ensemble et la tranche 1 ; chaque tranche suivante aura son devis (`docs/refonte-v34-2.md`…), avec son « Ce qui part » à elle, pour que `check_refonte` juge chaque PR sur ce qu'elle retire.

## 1. Ce que JP a dit

JP, 7 déc. 2026 : *Le ui, ux, clarté du jeu, etc, tout à améliorer*. Puis : *En gros, je suis un nerd et j'adore avoir un max de stats, narration etc, mais ça doit justement être avantageux et clair pour le joueur dans son expérience. Pense comment gta ont beaucoup de fonctionnalités, mais c'est toujours clair et concis.*

Tranché sur les maquettes, le 7 déc., par quatre questions :

- **L'accueil : la direction 1, le match.** Ce soir est l'accueil ; un soir passe de 5 touchers à 3.
- **La première run : le proprio, par missions.** Une demande à la fois, celle qui fait jouer une fonction quand elle sert.
- **Les mots : les trois changent.** « Ton jeu » pour « ton banc », « encercler un match » pour « poser une affiche », « trois offres » pour « portes » et « joueurs tendus ».
- **La cote sur 20 se montre où l'on signe** (le repêchage, les offres, l'échange). L'interdit d'octobre (« pas de cote générale à l'écran ») lui a été reposé dans la question.

Puis, le même jour, les maquettes vues : *Genre, un bon exemple, comment ça je vois juste une paire de Def de l'adversaire. On dirait que rien de l'interface a été pensé pour un humain.* La cause : à la feuille du soir, au téléphone, la liste s'arrêtait à trois trios et une paire pour tenir à côté de la carte, sans le dire. C'est une coupe faite pour la mise en page, pas pour celui qui lit ; l'inventaire en trouve trois autres (plus bas, « Rien n'est coupé en silence »).

Tranché sur la maquette revue, le 7 déc., par quatre questions (les quatre recommandées) :

- **Leurs lignes : à un toucher.** Une page « Les deux clubs » porte les sept chiffres comparés, les dix derniers et leur alignement entier, avec la carte de leur vedette ; l'accueil garde tes deux gestes au-dessus du pli.
- **Le proprio à l'accueil : ses trois demandes ensemble**, chacune avec son compte, sous « Le proprio veut 2 de ces 3 ». Aucune règle ne choisit laquelle montrer.
- **Les nouvelles : une ligne s'il y a du neuf.** Une histoire (un matin, puis elle tombe), l'infirmerie (qui est blessé, qui joue pour lui), chacune sur sa ligne ; un jour sans nouvelle, rien. L'analyste garde sa place à lui, avant le match.
- **Ta chance reste fixe** : calculée une fois par soir ; chaque gardien dit pourquoi le reposer.

Puis par trois questions, avant le code de la tranche 1 :

- **Les pochettes : une ligne à l'accueil chaque soir, tant qu'il en reste une ce quart.** La recommandation était « le matin où tu peux payer » ; JP a pris la ligne de chaque soir.
- **Encercler d'avance, à la cédule.** Un match à venir du quart s'encercle et se défait jusqu'à sa mise au jeu ; une règle neuve, dans sa propre PR.
- **Le ballottage : une ligne rouge, et « Au match » redemande.** On voit son match d'abord ; le match ne part jamais sans que le trou ait eu sa réponse.

Et par deux dernières, sur la maquette à sept écrans (les deux recommandées) :

- **L'accueil en large : toi · les clubs · les joueurs.** Trois colonnes à 1440 × 900, deux à la tablette ; « autour de toi » et « ton quart » n'ont plus que la Ligue.
- **Le premier soir d'un quart, la vue du quart s'ouvre d'elle-même.** Un toucher de plus, quatre fois par saison ; le reste du temps, elle est à un toucher de la rangée du proprio.

Ce que les trois lectures d'avant les maquettes ont mesuré :

- À froid, sur 66 captures, sans le code : 44 mots ou symboles devinés, dont 10 qui bloquent (« pièce de banc », « 12 / 15 ●○○ », « affiche à poser », « portes », « 94 % — 6 % », « +1,5 » sur une carte) ; le cœur du jeu, des badges additionnés dans des pièces à marches, n'est présenté nulle part.
- Le parcours : un soir ordinaire fait 5 touchers et 4 écrans pour 2 décisions (le gardien, l'affiche), toutes deux à la feuille ; de 54 à 70 % des mots du bureau y étaient la veille ; 91 % de son texte est à 13,5 px ou moins, et le plus gros est le nom de l'adversaire, à 20 px ; au résultat, le plus gros chiffre est ton rang d'hier (26 px) ; ton banc vit dans dix scènes sous cinq formes.
- Les notions, sur quatre premières runs : 77 à l'écran, 57 avant la première mise au jeu ; le départ en lance 19 et l'ouverture du quart 12, sans une décision ; la cote sur 20 s'affiche à l'Alignement et nulle part où l'on signe.

## 2. Ce que le joueur ressent

« Je suis le DG, et je sais toujours quoi faire maintenant. » Le jour ordinaire : j'ouvre le jeu, je vois le match de ce soir et ma chance, je règle mon filet, je joue ; trois touchers. Le pic : un match encerclé gagné, trois offres sur la table, et le chiffre qui me dit laquelle change mon club. Le nerd n'y perd rien : chaque tableau d'aujourd'hui reste, à un toucher, au même endroit.

Quatre couches, comme dans GTA :

1. **Toujours là** : l'en-tête (le quart, le match, ton rang, tes jetons, tes cœurs).
2. **Maintenant** : l'accueil. Ce que le proprio veut en trois comptes, le match de ce soir, et un seul gros élément par écran (ta chance à l'accueil, le pointage au résultat, la carte choisie aux offres).
3. **Au moment où ça sert** : une nouvelle le matin où elle est neuve ; un chiffre à côté de la décision qu'il sert ; à la première run, une invite de deux phrases à côté du bouton qu'elle présente.
4. **Sur demande** : les cinq onglets et leurs tableaux, tels quels ; « Les deux clubs », à un toucher du match ; le carnet, à la pause.

La boucle nourrie : le soir (plus court), le quart (les trois demandes restent devant), la première run (une chose à la fois).

## 3. Les règles du jeu

**Les mots de la tranche 1.** Ce devis écrit déjà les mots neufs (« encercler », « ton jeu », « trois offres »). L'écran de la tranche 1 garde ceux d'aujourd'hui (« poser une affiche », « ton banc », « portes ») dans le dessin neuf : la tranche 2 les change partout d'un coup, pour qu'un mot ne veuille jamais dire deux choses d'un écran à l'autre.

### Les phases (tranche 1)

Aujourd'hui, les onglets n'existent qu'au bureau, et tes gestes, ta chance et « Au match » qu'à la feuille : c'est ce qui force l'aller-retour, et ce qui fait qu'un geste se perd en changeant d'écran. Le neuf :

| Avant | Après |
|---|---|
| le bureau, sans match ; « Jouer ce soir » ; la feuille, avec le match | en saison, **une seule phase, le bureau, et le soir y est né** : il existe dès l'arrivée et vit jusqu'à ce que son match soit conclu |
| l'ouverture du quart, un écran | n'est plus une phase : **la vue du quart**, à un toucher de la rangée du proprio, relue quand on veut |
| le ballottage, avant la feuille | reste une phase ; elle s'ouvre de la ligne rouge ou de « Au match » |
| les séries : le tableau, puis la feuille de chaque match | inchangé ; la feuille du match de série est la même page que Ce soir, en duel, sans onglets |

- **Le soir naît à l'arrivée** : chaque fois que la run arrive au bureau en saison (après le repêchage, après un résultat, après le marché) et qu'aucun soir n'est en cours, le prochain match devient le soir (`prochainSoir`). Rien n'est tiré : la sorte du soir se lit du quart, ses dés sont ceux de son numéro. Les graines ne bougent pas.
- **Le soir porte ses gestes** : l'affiche posée, l'enjeu mis, **le gardien choisi** (aujourd'hui dans la séance seulement : il se perd à quitter-reprendre) et **ta chance** s'écrivent dans le soir, donc dans la sauvegarde. Changer d'onglet, ouvrir une pochette, répondre à une histoire, réclamer au ballottage, quitter et reprendre : le soir est le même au retour.
- **Les onglets sont une vue** : ils ne changent rien à la run. « Ce soir » est le premier ; les quatre autres restent ceux d'aujourd'hui.
- **« Au match » lance le match** s'il n'y a rien à répondre ; s'il reste un trou sans réponse, le ballottage d'abord (plus bas). Il reste éteint, et dit « Ta chance se calcule… », tant qu'elle n'est pas écrite : le « Continuer » du résultat et « Au match » sont au même endroit, et un double toucher lancerait un match qui se compte tout de suite.
- **Une sauvegarde d'avant se relit** : gardée à la feuille en saison, elle s'ouvre sur Ce soir avec son soir (l'affiche posée y est) ; gardée à l'ouverture d'un quart ou au bureau, sur Ce soir, le soir né à l'ouverture ; gardée au ballottage, au ballottage. Aucune clé ne bouge, la version de la run non plus.

### L'accueil : « Ce soir » (tranche 1)

Le premier onglet s'appelle **Ce soir** et il est la feuille du soir. De haut en bas, au téléphone (les écrans « Ce soir » de la maquette revue) :

1. **L'en-tête**, à sa place. Il ne se répète pas dessous : l'affrontement ne redit ni ton rang ni le numéro du match.
2. **Le proprio** : une rangée, « Le proprio veut 2 de ces 3 » (ou « 1 de ces 3 », tant qu'il est patient), puis ses trois demandes côte à côte, chacune avec son compte (« Points 6 / 24 · Rival match 40 · Encerclés 0 / 2 ») ; une demande tenue passe au vert. Elle est en tête parce que c'est elle qui peut finir la run. La toucher ouvre **la vue du quart** (plus bas, « Le proprio, d'un quart à l'autre ») : dépliée sur place, elle poussait les gestes sous le pli.
3. **L'affrontement** : ton écusson et le leur, ta fiche et la leur, leur rang, et **ta chance**, le seul gros chiffre de l'écran (la plus grosse taille de l'échelle, `--t-7` : 38 px au téléphone, 54 en large ; la maquette disait 64) : c'est la jauge « 94 % — 6 % » d'aujourd'hui, enfin nommée, sans barre dessous (elle redisait le chiffre). Une ligne dit le lieu et les dos-à-dos (« Chez eux · dos-à-dos pour les deux clubs »). Sous chaque écusson, sa porte : « Tes lignes › » mène à l'Alignement, « Leurs lignes › » à « Les deux clubs ».
4. **Les nouvelles**, s'il y en a (plus bas) : au-dessus des gestes, parce qu'un blessé ou un retour change ce qu'on décide.
5. **Devant le filet** : tes deux gardiens, deux boutons, chacun son % d'arrêts, sa fiche, et **pourquoi le reposer ou non** (« 3e de suite · s'use au 4e », « 4e de suite · jambes 95 », « reposé »). Changer de gardien ne change pas ta chance.
6. **Encercler ce match** : un bouton, ce qu'il paie au chiffre exact (« Gagné : 18 jetons et trois offres de joueurs »), ce qu'il t'en reste (« 2 pour 14 soirs »). Encerclé, le bouton se remplit et dit « Ne plus encercler ». Un soir de rival, la marque du soir à la place ; un soir d'élite, « Mettre l'enjeu » avec ce qui se gagne et ce qui se perd.
7. **Les pochettes** : une ligne, chaque soir tant qu'il en reste une ce quart (« Pochettes · Bronze 14 · Époque 26 › »). Sous les gestes : c'est une offre qui dure, pas une nouvelle, et elle ne pousse jamais un geste sous le pli.
8. **L'analyste** : une de ses clés, celle qu'il dit en premier, avec « 1 de 3 » ; le bloc entier est une porte, vers « À surveiller ». Un soir de duel, sa ligne cède la place à **leur jeu ce soir** (plus bas, « Un gros match »).
9. **Ton jeu** : une rangée de cinq jetons (le pictogramme, le compte sur la marche, les trois points), la pièce la plus près de sa marche cerclée d'or et nommée (« La ligne bleue : il t'en manque 1 »). La toucher ouvre Alignement › Ton jeu.
10. **Au match**, sous le pouce, avec ce que le match paie (« Gagné : 2 points, 3 jetons ») ; puis les cinq onglets.

**Un soir ordinaire, trois touchers** : « Au match » ; « Passer à la fin », qui au Rogue mène droit au résultat un soir ordinaire (le direct regardé jusqu'au bout finit sur « Continuer », qui y mène aussi) ; « Continuer », qui ramène à Ce soir, le soir suivant déjà là. Un gros match garde la règle d'octobre : ses deux entractes, pas de sortie en route.

**Ce que tes lignes deviennent** : elles ne sont plus recopiées à l'accueil ; leur seule maison est l'Alignement, dont l'onglet porte le compte de tes blessés tant qu'il y en a.

### « Les deux clubs » (tranche 1)

À un toucher de Ce soir (l'écran « Les deux clubs » de la maquette revue), en deux vues ; « ‹ Ce soir » y ramène, « Au match » est dans le bas.

- **Les clubs** (la première) : les sept chiffres par match, toi et eux, chacun avec son rang dans la ligue, le meilleur des deux en vert ; les dix derniers des deux clubs ; **leur alignement au complet** — quatre trios, trois paires, leur gardien et son % d'arrêts — leur vedette marquée, et sa carte.
- **À surveiller** : les trois clés de l'analyste, leur meneur et le tien, ton joueur chaud, vos matchs de la saison. C'est là que mène la clé de l'accueil.
- Un soir de duel, une troisième vue, **Le duel** (plus bas).

Les trois vues de la feuille d'aujourd'hui (« Ce soir », « Les clubs », « À surveiller ») deviennent l'accueil et ces deux vues ; rien de ce qu'elles montraient ne se perd.

### Les nouvelles (tranche 1)

Le fil du bureau part. À sa place, entre l'affrontement et le filet, **une ligne par nouvelle, le matin où elle est neuve** ; un jour sans nouvelle, rien, et les gestes remontent.

- **Une histoire** : « Le capitaine veut te parler de Koivu › ». Elle est là un matin. Pas ouverte, elle tombe quand le match part, et la suivante attend son repos comme si on avait répondu. (Aujourd'hui, la règle dit qu'elle tombe, mais une histoire pas répondue revient le lendemain : 77 matins sur 82 pour qui n'ouvre jamais.)
- **L'infirmerie** : celui qui s'est blessé au dernier match, pour combien de matchs, et qui joue pour lui (« Couturier, 2 matchs · Schultz joue pour lui › ») ; la ligne passe à la ligne plutôt que de couper un nom, et mène à l'Alignement. Deux blessés le même soir : deux lignes ; un troisième : « et 1 autre › ». Les blessés d'avant ne sont plus une nouvelle : l'Alignement les porte.
- **De retour** : ceux qui reviennent ce matin, tous nommés sur une ligne, ou « Koivu, Markov et 1 autre › ».
- **Un trou** : la ligne de l'infirmerie en rouge (plus bas, « Le ballottage »). Elle reste tant que le trou n'a pas sa réponse.

Ce que le fil portait d'autre : *hier* est dit par le résultat qu'on vient de quitter ; *tes affiches* par le bouton Encercler et par le proprio ; *les pochettes* par leur ligne.

### Le proprio, d'un quart à l'autre (tranche 1)

Rien ne bouge au cœur à la fin d'un quart : le bilan, le marché, puis le quart suivant s'ouvre avec ses demandes, son rival et son élite, tirés comme aujourd'hui. Seul l'écran d'ouverture part.

- **La vue du quart** (l'écran « Le quart » de la maquette revue ; « ‹ Ce soir » y ramène) dit ce que l'ouverture du quart disait : chaque demande en une phrase et où tu en es ; ce qu'un bilan manqué coûte (un cœur ; « C'est ton dernier » quand il n'en reste qu'un) ; le rival du quart, son match, son style et ce qu'il laisse battu ; l'élite et son match ; tes matchs à encercler.
- **Au premier soir d'un quart**, la vue s'ouvre d'elle-même (JP, 7 déc.) : après le marché, on lit le quart, puis « Ce soir ». Un toucher de plus ce matin-là, quatre fois par saison : c'est le moment où le proprio parle et où le rival s'annonce. Ce n'est plus une phase : on y revient quand on veut, ce que l'écran d'aujourd'hui ne permet pas.
- **Le quart acquis** (assez de demandes tenues) : la rangée le dit en vert, les comptes restent.
- **Au quart IV**, la troisième demande est la ligne des séries (« Place 14e / 16e »).
- **En séries**, la rangée porte la série (« Demi-finale · 2-1 pour toi »).
- **Au bilan et au marché**, elle n'est pas là : le bilan est son verdict. Le résultat ne la redit pas non plus (la tranche 3 y dit ce que le match a changé).

### Le ballottage (tranche 1)

La règle ne change pas (il ne vient que si personne chez toi ne peut tenir une case ; trois joueurs à réclamer ; un prêt sans salaire ; refusé, le trou ne se redemande pas). Ce qui change, c'est quand il vient :

- **On voit son match d'abord.** La ligne de l'infirmerie dit en rouge « Couturier, 2 matchs · personne ne peut tenir sa case · Réclamer › » ; la toucher ouvre le ballottage, et sa réponse ramène à Ce soir.
- **« Au match » redemande** : touché avec un trou sans réponse, il ouvre le ballottage (son petit texte le dit ces soirs-là : « D'abord le ballottage ») ; la réponse lance le match. Quatre touchers ces soirs-là. Deux trous : l'un après l'autre.
- **Refusé** (« Personne »), la ligne redevient ordinaire : « un remplaçant de la ligue joue pour lui ».
- Les robots passent par la même fonction, dans le même ordre qu'aujourd'hui : l'histoire, la pochette, le ballottage, le match.

### Les pochettes (tranche 1)

Leur scène ne change pas (les deux pochettes, leur prix, ce qu'elles donnent). Trois portes y mènent : **la ligne de l'accueil**, chaque soir tant qu'il en reste une ce quart, un prix qu'on ne peut pas payer en gris ; **l'onglet Masse**, la même ligne sous ton espace, parce qu'un joueur de pochette doit tenir dessous ; **tes jetons dans l'en-tête**, qui deviennent un bouton aux onglets du bureau. Ouvrir une pochette ne touche pas au soir.

### Un gros match (tranche 1)

Le rival, un match encerclé, l'élite avec son enjeu, un match de série : la même page, la même hauteur.

- La case d'Encercler porte la marque du soir : « Le rival du quart · battu : une pièce de banc parmi trois » ; « Encerclé · Ne plus encercler » ; l'élite, « Mettre l'enjeu · Gagné : une pièce parmi trois et 42 jetons · Perdu : sonnés 5 matchs, 21 jetons de moins » (sans l'enjeu, c'est un soir ordinaire) ; « Match 3 de la série ».
- La ligne de l'analyste devient **leur jeu ce soir** : leur intention, le joueur qu'elle vise et ce qu'elle coûte, en une ligne, qui ouvre la vue **Le duel** de « Les deux clubs » : leur jeu ce soir et ce qu'il te coûte en vraies stats, ton banc pièce par pièce (son compte, sa marche, ce qu'elle rend), et en séries leur banc sous le tien. Ce sont les blocs de la feuille du duel d'aujourd'hui, entiers.
- Le bouton du bas dit « Au combat ».
- **En séries**, le premier onglet reste « Séries » et son tableau ; le match s'ouvre de là, sur cette page, sans onglets, avec « ‹ Le tableau » à côté de « Au combat ».

### En large (tranche 1)

Dès deux colonnes, l'accueil n'est plus une pile : à gauche **ce qu'on décide**, dans l'ordre du téléphone (le proprio, l'affrontement, les nouvelles, le filet, encercler, les pochettes, ton jeu), à droite **ce qu'on lit, déjà ouvert** (« Les deux clubs »). À trois colonnes (les écrans « en large » de la maquette revue, 1440 × 900) : **toi** à gauche, **les clubs** au milieu (les sept chiffres, les dix derniers, l'analyste et ses trois clés), **les joueurs** à droite (leur alignement entier et sa vedette, qui surveiller) ; « Au match » en bas à droite. À deux colonnes (820 × 1180) : ce qu'on décide, qui surveiller et ton jeu à gauche ; les chiffres, les dix derniers, leur alignement et les trois clés à droite ; les onglets en bas. Ce qui est ouvert à droite n'a plus sa porte à gauche : la clé de l'analyste ne s'y répète pas. Le classement autour de toi et les matchs du quart gardent leur seule maison, la Ligue. La revue a calculé qu'une seule colonne de lecture ferait environ 1 090 px dans 728 : d'où les trois colonnes ; JP a tranché sur la maquette (7 déc. : *Toi · les clubs · les joueurs*).

### Rien n'est coupé en silence (toutes les tranches)

Une liste répond à une question entière (« qui joue contre moi ce soir ? ») : **elle est complète, ou elle dit qu'elle ne l'est pas** — combien il en reste, et le reste à un toucher. Jamais une liste arrêtée pour tenir dans sa boîte. Les coupes muettes d'aujourd'hui :

| Où | Ce qui est coupé | Ce qui le règle |
|---|---|---|
| La feuille du soir, au téléphone | leurs trois premiers trios et une seule paire | **fait le 7 déc.** ; à la tranche 1, « Les deux clubs » les porte |
| Le fil, « De retour » | deux noms, jamais le troisième | tranche 1 : tous nommés, ou « et 1 autre › » |
| Le résultat, « Ailleurs dans la ligue » | les dix premiers de tous les matchs joués depuis ton dernier (souvent vingt ou trente) | tranche 3 : ceux qui te touchent d'abord (ton rival, tes voisins au classement), le compte du reste, la soirée entière à un toucher |
| L'échange, « Qui sort » | quatorze joueurs de son groupe au plus | tranche 3 : tous ceux de son groupe, la sortie proposée en tête |

### Encercler d'avance, à la cédule (tranche 2 bis, sa propre PR)

Une règle neuve (JP, 7 déc.), pas un morceau de refonte : rien n'y part, elle se juge aux juges de la run. Son devis vient avec celui de la tranche 2, parce qu'elle porte le mot neuf.

- À la cédule de la Ligue, chaque soir ordinaire qui reste au quart dit ce qu'il paierait encerclé ; le toucher l'encercle, le retoucher le défait, jusqu'à sa mise au jeu.
- Le compte est celui du quart : un match encerclé d'avance en réserve un, et l'accueil dit « 1 de 2 encerclé · 14 soirs ». Le soir venu, l'accueil le montre déjà encerclé, avec « Ne plus encercler ».
- Ni le rival, ni l'élite, ni un match d'un autre quart. Un match encerclé qu'on ne joue pas en gros match n'existe pas : le défaire rend l'affiche.
- Aucune force de plus : le même nombre, et le soir même reste le mieux informé (les blessés, le dos-à-dos). Les robots encerclent encore le soir même : leurs saisons ne bougent pas.

**Livrée le 19 déc. 2026 (4.108.0), avant la tranche 2.** Le cœur : `soirsAPoser`, `encercler`, `affichesLibres` (js/run.js), la réserve dans `R.quart.encercles` (absente quand rien n'est posé d'avance : une sauvegarde d'avant se relit telle quelle, et poser puis retirer rend la même) ; le soir venu, `naitreLeSoir` le fait naître en affiche ; un match que le destin de la bêta reporte après le suivant échange sa place avec lui, et sa réserve suit son adversaire. L'écran : la Ligue › Cédule porte tout le reste du quart (douze matchs au moins), chaque soir ordinaire du quart en bouton (« ◯ 16 » libre, « ● Affiche 16 » posé), l'en-tête dit combien il en reste ; l'accueil dit « 1 pour 14 soirs » avec les libres seulement, et « 1 posée d'avance à la cédule » ; la vue du quart y mène (« La cédule du quart › »). Les robots : `CEDULE=1` (`poserDAvance`, scripts/lib/run_robot.mjs) les fait poser d'avance au quart ouvert ; sans lui, le soir même, comme le devis le veut. Juges : `check_run` (poser, retirer la même sauvegarde, le rival, l'élite et le quart suivant refusés, jamais plus que le quart n'en a, gardé, relu et arrivé en affiche), `check_pareil` (la même saison qu'à `origin/main`). Les mesures et les choix faits à la place de JP : `docs/decisions.md`, « Les affiches d'avance, à la cédule ».

### Ton jeu, en une seule forme (tranche 2)

Deux formes, et seulement deux : **la rangée** (cinq jetons : à l'accueil, aux offres, à l'échange, au repêchage) et **la carte** (Alignement › Ton jeu, la maquette « Ton jeu ») : le pictogramme, le nom, le compte et la barre vers la marche, **l'effet dit « sans elle › avec elle »** en vraies stats (« Leurs tirs : 32,3 › 29,5 par match », le chiffre de droite est celui de tes tableaux), ce qu'elle compte et qui compte. La plus près de sa marche vient en tête. La carte de jeu illustrée ne sert plus qu'aux moments où une pièce se choisit ou se gagne.

### Les mots (tranche 2)

« Ton jeu » (les pièces et leurs marches), « encercler un match », « trois offres », partout : les écrans, les objectifs du proprio, les règles, le vocabulaire. Les identifiants et les clés de sauvegarde ne bougent pas. La revue a trouvé des collisions, à poser à JP avec ce devis-là : « ton jeu » contre « leur jeu » (leur intention), le segment « Jeu » de l'Alignement et la famille « Jeu » ; « trois offres » quand le contrôle en donne quatre.

### Le chiffre où il décide (tranche 3)

- **La cote sur 20** (la même fonction que l'Alignement) sur chaque carte offerte : au repêchage, aux trois offres, à l'échange. Sa forme se pose à JP avec ce devis-là : la revue rappelle « un appui, pas le centre » (27 oct.), qu'elle manque pour 13 offerts sur 138, et propose « 13 › 17 » en appui plutôt qu'un chiffre en héros.
- **Le résultat** (la maquette « Le résultat ») : le pointage en héros (76 px), le perdant en gris ; la manchette que le jeu écrit déjà, dessous ; **« Ce que ça change »** en trois lignes (ton rang avant › après, la demande du proprio, tes jetons et d'où ils viennent) ; les trois étoiles ; les vues Sommaire · Chiffres · Feuille, telles quelles.

### La première run (tranche 4)

- **Les missions** : à la run 1, une mission à la fois (« Le proprio te demande »), ouverte quand sa fonction sert. L'ordre que la revue a mesuré sur des premières runs, à reprendre dans ce devis-là : bâtir ton club, gagner un match, reposer ton gardien, une pochette, le premier blessé et le ballottage (du match 2 au match 6), encercler un match, le rival, signer une offre (le match 14 en médiane), le marché, l'élite.
- **L'invite** : une fois, à côté du bouton, deux phrases et un vrai chiffre ; « Compris » la range au carnet.
- **Le carnet**, à la pause : chaque notion vue, une ligne et ses vrais chiffres ; celles à venir, par leur nom seulement. Il remplace la page des règles pour le Rogue.
- **Le départ** (la maquette « Le départ ») : ce qu'on fait ici (« Tu es le DG. 82 matchs. »), ton entraîneur et le hockey qu'il joue, ton club à repêcher.
- Dès la run 2 : tout est ouvert, aucune mission, les invites déjà vues ne reviennent pas.

## 4. Les chiffres

Aucune formule de match ne change à la tranche 1, et aucune constante de la run.

- **Ta chance** : le calcul d'aujourd'hui (`chanceCeSoir` : quatre tranches de trente matchs du moteur, sur les dés du soir), fait **une fois, à la naissance du soir**, sur ton club tel qu'il arrive, puis écrit dans le soir. Elle ne bouge plus de la soirée : ni au changement de gardien, ni à un échange de cases, ni au ballottage répondu. La raison, mesurée à la revue : à cette précision, changer de gardien la déplace de 0,9 point en moyenne avec un écart-type de 7,5 ; refaite, elle montrerait du bruit comme si c'était l'effet du geste. Ce qui dit l'effet d'un geste, ce sont des faits : la suite de départs d'un gardien, les marques rouges de l'Alignement. La récompense de l'élite se fixe sur ce même chiffre, une fois, comme aujourd'hui (`recompenseDeLElite`).
- **Le filet** : la phrase d'un gardien se lit de ce que le moteur lira (`etatDuFilet`, js/run.js : `jambesGardien`, `suiteLibreDe`) — sa suite de départs (« 3e de suite · s'use au 4e » tant que ses jambes sont entières : trois départs libres, davantage pour un gardien de fer ; « 4e de suite · jambes 95 » ensuite, en rouge, cinq de moins par départ) ; « reposé » quand l'autre a gardé le dernier match. « Il a gardé hier », prévu ici, n'a pas été écrit : la suite le dit déjà, et le dos-à-dos est à la ligne du lieu.
- **Le proprio** : les trois demandes du quart, dans leur ordre, chacune lue par `etatDeLObjectif` ; « 2 de ces 3 » est ce que le proprio exige cette run-là (un seul tant que le budget du repêchage n'est pas racheté).
- **Encercler** : le chiffre exact du soir (ce que le match paierait en affiche, entre les deux bornes du classement, selon la hauteur du club) ; « 2 pour 14 soirs » : tes affiches qui restent, et les soirs ordinaires qui restent au quart, ce soir compris. Exemple, match 26 du quart II : 16 matchs restent, moins le rival et l'élite, 14.
- **« Au match »** : deux points, et les jetons du soir tels que la run les paiera.
- **L'analyste** : la première des clés que `faitsDuSoir` calcule déjà, et leur nombre (« 1 de 3 ») ; aucune mesure neuve. Au match 1, il n'a rien à comparer et le dit, comme la feuille d'aujourd'hui.
- **Les nouvelles** : l'histoire du jour, telle que la run la tire ; les blessés dont la blessure date du dernier match ; les retours de ce matin ; un trou, tant qu'il n'a pas sa réponse.
- **Les sept chiffres** de « Les deux clubs » : ceux du comparatif d'aujourd'hui, avec leur rang ; aucun n'est inventé (les « trois clés » du premier devis en inventaient un : elles sont parties).
- **« Sans elle › avec elle »** (tranche 2), **les missions** et ce qu'elles paient (tranche 4) : au devis de leur tranche, mesurés en paires.

## 5. Les cas limites

- **Le match 1** : la vue du quart d'abord ; ta fiche dit « 0-0-0 » ; l'analyste dit qu'il n'a rien à comparer ; « Les deux clubs » lit les chiffres des cartes, comme la feuille d'aujourd'hui.
- **Le dernier match d'un quart** : un soir comme un autre ; après son résultat, le bilan, le marché, puis la vue du quart suivant, et Ce soir.
- **Le quart IV** : la troisième demande est la ligne des séries ; après son marché, le tableau des séries, ou la fin.
- **Le quart acquis**, **toutes les affiches posées** : la rangée le dit en vert ; le bouton d'Encercler est éteint et dit pourquoi (« Plus d'affiche ce quart »).
- **Congédié** au bilan : l'écran de fin, comme aujourd'hui.
- **Les séries** : le tableau, puis la page du match en duel, sans onglets ; ni pochette, ni histoire, ni encercler ; la rangée du haut porte la série.
- **L'élite** : sans l'enjeu, un soir ordinaire, trois touchers ; ta chance et sa récompense sont écrites à la naissance du soir, avant tout geste.
- **Un trou** : la ligne rouge, « Au match » qui redemande ; ta chance de la soirée a été calculée avec le trou, et le reste.
- **Une pochette ouverte, une histoire répondue en cours de soirée** : le soir est le même au retour ; ta chance aussi.
- **Quitter et reprendre** : sur Ce soir, le même soir, le même gardien, la même chance ; pendant le direct, au résultat, comme aujourd'hui.
- **Une vieille partie** : gardée à la feuille, à l'ouverture d'un quart, au bureau ou au ballottage, elle se relit (plus haut, « Les phases ») — `check_run`, `check_sauvegardes`.
- **Le clavier et la manette** : le focus arrive sur « Au match » ; « Entrée » joue le soir, elle n'encercle pas à ta place.
- **Le mouvement réduit** : le direct ne s'ouvre pas, « Au match » mène au résultat ; deux touchers.
- **Hors ligne** : aucun fichier neuf à la tranche 1.
- **À 360 × 640** : avec une histoire et un blessé le même matin, ta chance, le filet et le geste du match tiennent au-dessus du pli, « Au match » est dans le bas ; le reste défile dans le milieu.

## 6. Ce qu'il touche

La tranche 1 : `js/run-scenes.js`, `js/run-jeu.js`, `js/run.js`, `js/direct.js`, `style.css`, `scripts/essai_run.mjs`, `scripts/check_scene.mjs`, `scripts/check_run.mjs`, `scripts/check_neuf.mjs`, `scripts/check_pareil.mjs`, `scripts/lib/run_robot.mjs`, `.claude/rules/interface.md`, `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`, `docs/decisions.md`, `LIVRAISON.md`.

Le direct est partagé avec le 82-0 et l'exhibition : il gagne une option (au Rogue, un soir ordinaire, « Passer à la fin » ferme sur le résultat) ; sans elle, rien n'y bouge.

Les règles fermes de l'interface :

- **« Le bureau est l'accueil, en cinq onglets »** (V30) — **défaite** par JP (la direction 1) : l'accueil est Ce soir ; les cinq onglets restent.
- **« Un soir ordinaire tient en cinq touchers »** — **changée** : trois ; quatre un soir de ballottage.
- **« Le fil n'est pas une boîte à vider »** (9 nov., redemandé le 16 nov.) — **tenue autrement**, par JP : le fil part, une ligne par nouvelle le matin où elle est neuve ; rien n'attend une réponse pour jouer, sauf un trou dans ton alignement.
- **« Dès qu'il y a deux colonnes, le bureau s'étale en panneaux »** (25 nov.) — **changée** (JP, 7 déc., sur la maquette en large) : toi à gauche, les clubs au milieu, les joueurs à droite ; « autour de toi » et « ton quart » retournent à la Ligue.
- **« La feuille du soir porte tes deux gestes, à la même place, au-dessus de tes lignes »** (5 déc.) — **respectée** pour les deux gestes, vérifiée à 360 × 640 avec deux nouvelles ; tes lignes ne sont plus recopiées.
- **« La feuille du duel ne demande aucun plan »** (V29) — **respectée**, déplacée : une ligne à l'accueil, ses blocs entiers dans « Les deux clubs », la vue « Le duel ».
- **« Un seul défilement de haut en bas par colonne »** (25 nov.) — **respectée** : le milieu de Ce soir, la boîte d'un tableau, une colonne en large.
- **« L'en-tête : rien de ce qu'il dit ne se répète dans la scène »** — **respectée** (l'affrontement ne redit ni le rang ni le match) ; **changée** en un point : tes jetons y deviennent un bouton, aux onglets du bureau.
- **« Un geste répond, et un bouton éteint dit pourquoi »** (5 déc.) — **respectée**, étendue à « Au match » (pendant le calcul, un soir de trou) et à Encercler (plus d'affiche).
- **« Ta chance ne se montre qu'à un endroit »** — **respectée** : l'accueil ; et elle ne bouge plus de la soirée (JP, 7 déc.).
- **« Le Rogue a l'allure du 82-0 »** — **respectée** : les jetons de couleur, les polices et les cartes ne changent pas.
- **Neuve** : **« une liste est entière, ou elle dit qu'elle ne l'est pas »** (JP, 7 déc. 2026).

Les règles fermes du Rogue :

- **« La run est une saison »**, ses phases — **réécrite** : l'ouverture du quart n'est plus une phase ; en saison, le bureau et la feuille n'en font qu'une.
- **« Chaque soir a sa feuille, et ton gardien est à toi »** (16 nov.) — **respectée** : la feuille est l'accueil ; « Jouer ce soir » part ; le gardien choisi se garde.
- **« Tes lignes sont à toi »**, « l'Alignement et le fil du bureau disent qui le remplace » — **changée** : la ligne de l'infirmerie remplace le fil.
- **« La feuille du soir, comme à la télé »**, ses trois vues (3 déc.) — **défaite** par JP (« à un toucher ») : l'accueil, et les deux vues de « Les deux clubs ».
- **« Le ballottage, seulement s'il le faut »**, « le bureau s'arrête avant le match » — **changée** par JP : la ligne rouge, « Au match » redemande.
- **« Les gros matchs »**, « posées à la feuille d'un soir ordinaire » — **respectée** à la tranche 1 ; **changée** ensuite par JP : d'avance, à la cédule.
- **« Le duel, sans plan »**, **« Leur banc en séries »** (« la feuille du soir le montre sous le tien ») — **respectées**, dans la vue « Le duel ».
- **« L'élite »**, « sa feuille montre ta vraie chance, qui fixe sa récompense » — **respectée** : la chance de la soirée, écrite une fois.
- **« Le marché du quart »**, « les pochettes sont au bureau » — **changée** par JP : une ligne à l'accueil chaque soir, la Masse, tes jetons.
- **« Une histoire vient au bureau »**, « le fil du bureau la montre », « rien n'attend » — **tenue pour vrai** : elle a sa ligne un matin, puis elle tombe.

Le vocabulaire, à la tranche 1 : « bureau », « le fil », « feuille du soir » et « scène » se réécrivent (l'accueil « Ce soir », les nouvelles, « Les deux clubs ») ; les trois mots neufs, à la tranche 2.

Les clés de sauvegarde ne bougent pas.

## 7. Ce qui part

La tranche 1, dans les scènes, la coquille, le cœur et la feuille de styles :

- `pageBureau` (ce soir en plaque, le proprio en phrases, le fil, ton banc en vignettes) et `sceneFeuille` (l'écran d'après « Jouer ce soir », ses trois vues) — remplacés par une seule page, Ce soir, et par « Les deux clubs ».
- `allerAuMatch` (« Jouer ce soir » : ouvrir la feuille, le ballottage d'abord) — le soir naît à l'arrivée ; le ballottage vient de sa ligne ou de « Au match ».
- `sceneQuart`, `versLeBureau` et le geste `vers-bureau` (l'ouverture du quart, une phase : 12 notions, aucune décision, jamais relue) — la vue du quart, à un toucher de la rangée du proprio.
- `gestesDuSoir` et `enjeuHtml` (tes deux gestes de la feuille) — récrits de la maquette : chaque gardien avec sa raison, le chiffre exact du match encerclé, ce que l'enjeu gagne et perd.
- `jaugeDeCeSoir` et la classe `.rn-jauge` (« 94 % — 6 % ») — ta chance, un chiffre nommé.
- `panneauAutour` et `panneauDuQuart` (les panneaux du bureau en large), avec leurs classes `.rn-autour` et `.rn-quart` — leur maison est la Ligue ; la droite de l'accueil porte ce qu'on lit du match.
- `hierDit` (le fil du bureau) — une nouvelle seulement quand il y en a une.
- Les classes `.rn-p-soir`, `.rn-p-proprio`, `.rn-lebanc` et `.rn-c-feuille` — les blocs du bureau et de la feuille qui partent avec leurs pages.

Partent aussi, sans nom à eux : la phase d'ouverture du quart ; en saison, la phase de la feuille (les séries la gardent) ; l'aller-retour entre le bureau et la feuille, et avec lui l'affiche qui se perdait en changeant d'écran.

## 7 bis. Ce qui reste, et pourquoi

- **Les cartes de joueur** (`carteJ`) et **les cartes de jeu** (`carteP`), telles quelles (JP, deux fois).
- **Les tableaux du 25 nov. et du 3 déc.** (`pageAlignement`, `pageMasse`, `pageLigue`, `pageMonClub`, `sceneClubVu`, `sceneMatchVu`) : c'est le « max de stats » que JP veut garder ; ils sont la couche « sur demande ».
- **La grille de la V31** (`milieu`, `boite`, `colonne`, `comptoir`, `trait`) : elle tient à toutes les tailles.
- **Le direct et son sommaire** (JP, 25 nov.), **les histoires**, **le Club**, **les séries** et leur tableau (`pageSeries` ; `retourAuBureau` s'appelle `retourAuTableau` depuis la tranche 1 : en saison il n'y a plus de feuille d'où revenir, il ne ramène qu'au tableau des séries).
- `comparatifHtml`, `formeHtml`, `surveillerHtml`, `clesHtml`, `faitsDuSoir` : ce que « Les deux clubs » montre est ce que la feuille calculait déjà.
- **La scène du ballottage et celle des pochettes** (`sceneBallottage`, `sceneEtal`), `objectifsHtml` (le bilan s'en sert), la classe d'une ligne de nouvelle (`.rn-fl` : la page d'un club et « À surveiller » s'en servent).
- **Les mots d'aujourd'hui** à l'écran, jusqu'à la tranche 2.

Le test du zéro : Ce soir s'écrit depuis la maquette, pas depuis la page du bureau d'avant ; rien du fil ni de l'aller-retour ne survit dans le neuf.

Les tranches suivantes nommeront les leurs : les cinq formes du banc (`banc`, `panneauDuBanc`, `.rn-pieces`, `.rn-piece-ligne`), le bloc du soir au résultat (`.rn-soir`), les blocs du départ, la page des règles du Rogue dans `index.html`.

## 8. Les réglages

- `TOUCHERS_MAX` (scripts/essai_run.mjs) : 5 → **3** un soir ordinaire ; **4** un soir de ballottage, et le premier soir d'un quart (la vue du quart).
- La taille de ta chance : `--t-7`, **38 px** au téléphone et **54** en large (la maquette disait 64 : l'échelle du jeu n'a pas cette taille, et une taille au pixel dans une scène est une faute de `check_scene`) ; rien d'autre au-dessus de 20 px sur la page.
- `PLANCHER` (js/run-jeu.js) : **400 ms** avant que « Au match » s'allume, même si ta chance est déjà comptée — le temps qu'un second toucher sur « Continuer » tombe sur un bouton éteint.
- Les nouvelles au-dessus des gestes : **quatre lignes au plus** (une histoire, deux blessés, les retours) ; au-delà, « et N autres › ».
- Les clés de l'analyste à l'accueil : **une**, avec le compte des autres ; les trois à un toucher.
- Les tailles du juge des scènes : 390 × 844, 360 × 640, 820 × 1180, 844 × 390, 1366 × 650, 1440 × 900, et deux de plus, **1280 × 720** et **1920 × 1080**.
- Aucune constante de `RUN` ne change à la tranche 1.

## 9. Les critères d'acceptation

Chaque critère a son juge ; « à écrire » : la vérification n'existait pas au devis et a été écrite dans la PR de la tranche 1 (7 déc. 2026), où chaque case s'est cochée sur son juge vert.

- [x] Un soir ordinaire tient en trois touchers, comptés pour vrai : « Passer à la fin » se compte au direct, mouvement permis, et mène au résultat d'un toucher — `essai_run` (`TOUCHERS_MAX` 3 ; le « +2 » en dur part).
- [x] Un soir de trou : « Au match » ouvre le ballottage, la réponse lance le match (quatre touchers), un trou refusé ne se redemande pas — `check_run` (à écrire, au cœur), `essai_run` (à écrire : une sauvegarde de robot devant un trou).
- [x] « Au match » est éteint tant que ta chance n'est pas écrite, et le dit ; deux touchers rapprochés sur « Continuer » ne lancent pas le match suivant — `essai_run` (à écrire).
- [x] À 390 × 844, Ce soir tient sans défiler un soir ordinaire, un soir de duel et un matin d'une nouvelle ; à deux nouvelles ou plus le milieu peut défiler, les gestes au-dessus du pli (sur la maquette, le pire matin posé — une histoire, un trou, un match encerclé, un duel — tient à 3 px près ; un nom plus long le fait défiler) ; à 360 × 640, ta chance, le filet et le geste du match sont au-dessus du pli — `check_scene` (à écrire : trois sauvegardes fabriquées, et la mesure du pli).
- [x] Aux huit tailles, aucun milieu ne défile hors d'une boîte nommée et rien ne déborde, pour Ce soir et pour « Les deux clubs » — `check_scene` (deux tailles à ajouter).
- [x] Le soir porte ses gestes : une affiche posée et l'auxiliaire choisi survivent à un tour des cinq onglets, à une pochette ouverte et à quitter-reprendre — `check_run` (à écrire : gardé, relu, le soir est le même), `essai_run` (à écrire, au doigt).
- [x] Poser puis retirer une affiche laisse la sauvegarde identique — `check_run` (à écrire).
- [x] Ta chance s'écrit une fois : ni le gardien, ni un échange de cases, ni un retour d'onglet ne la changent — `check_run` (à écrire) ; elle n'est dans aucune autre scène que l'accueil — `check_scene` (à écrire).
- [x] La phrase de chaque gardien est celle que le moteur lira : sa suite de départs, le départ où il s'use, ses jambes — `check_run` (à écrire : recomptée de `jambesGardien`).
- [x] Les robots jouent la même saison qu'avant, à graine égale : aucune règle de match n'a bougé — `check_pareil` (à écrire : il joue le malin et le distrait sur huit graines, dans l'arbre de travail et à `origin/main`, et exige les mêmes points, le même rang, les mêmes jetons, la même fin et les mêmes signatures ; à la main, comme `check_refonte`).
- [x] Une sauvegarde d'avant se relit : à la feuille avec son affiche posée, à l'ouverture d'un quart, au bureau, au ballottage — `check_run` (à écrire), `check_sauvegardes`.
- [x] Une histoire pas ouverte tombe : là un matin, plus le lendemain, et la suivante attend son repos — `check_run` (à écrire), `check_histoires`.
- [x] La ligne des pochettes est à l'accueil chaque soir tant qu'il en reste une ce quart, et une pochette s'ouvre de là, de la Masse et de tes jetons — `check_scene` (à écrire), `essai_run`.
- [x] Aucune liste coupée en silence : « Les deux clubs » porte quatre trios, trois paires et un gardien à 390 × 844 ; une ligne de nouvelles nomme chacun ou dit combien il en reste — `check_scene` (à écrire).
- [x] Le neuf ne s'appuie pas sur ce qui part — `check_neuf` (il lit aussi ce devis-ci, dès la PR de la tranche).
- [x] Pas une couche de peinture : ce qui part est parti, le jeu retire au moins une ligne pour deux ajoutées — `check_refonte docs/refonte-v34.md`.
- [ ] À juger par JP à l'essai : est-ce que je sais quoi faire en ouvrant le jeu ? est-ce que mes stats sont toujours là quand je les veux ?

## Les tranches

Une PR chacune, dans l'ordre ; chacune a son devis à partir de la deuxième.

1. **L'accueil est le match** (livrée le 7 déc. 2026) — Ce soir, « Les deux clubs », les nouvelles, le proprio en trois comptes, le ballottage et les pochettes à leur place, trois touchers ; ce devis-ci — `essai_run`, `check_scene`, `check_run`, `check_pareil`, `check_refonte`.
2. **Ton jeu et les mots** — la rangée et la carte, « sans elle › avec elle », les trois mots neufs partout — `check_scene`, `check_mots`, `check_pouvoirs`.
- **2 bis. Encercler d'avance, à la cédule** — une règle neuve, sa propre PR, avec le devis de la tranche 2 — `check_run`, `essai_run`, `check_pareil`.

3. **Le chiffre où il décide** — la cote où l'on signe, le résultat et « ce que ça change » — `check_scene`, `check_run`.
4. **La première run** — les missions, les invites, le carnet, le départ ; la page des règles du Rogue part — `check_run`, `essai_run`, `PREMIERE=1 GRAINES=64 FILS=3 node scripts/mesure_run.mjs`.

## La tranche 1, livrée (7 déc. 2026)

Le code reproduit `docs/maquettes/v34-revu.html`. Les juges : `check_refonte` (le jeu retire 294 lignes pour 421 ajoutées, 0,70 ; `style.css` 22 % du diff ; les dix-neuf noms partis), `check_pareil` (le malin et le distrait, huit graines : la même saison qu'à `origin/main`), `essai_run` (trois touchers comptés au direct), `check_scene` (huit tailles), `check_run` (32 vérifications), `check_neuf` (trois devis).

Ce que le code a tranché par déduction, là où le devis et la maquette ne disaient rien ou se contredisaient — dit à JP au compte rendu, aucune n'est une règle de match :

- **Ta chance** : fixe aussi après un échange de cases et un prêt du ballottage (la raison de JP pour le gardien vaut pour eux) ; à la taille de l'échelle (`--t-7` : 38 px au téléphone, 54 en large) plutôt qu'aux 64 px de la maquette.
- **« Au match »** : éteint 400 ms au moins (`PLANCHER`), pour que le second toucher d'un double toucher sur « Continuer » tombe sur un bouton éteint ; un soir de trou, il dit « D'abord le ballottage · 2 points, N jetons » ; un soir de duel, il s'appelle « Au combat » ; en séries, il dit « Quatre victoires pour passer », et la rangée du proprio porte la série.
- **Le filet** : « il a gardé hier » n'est pas écrit (la suite de départs le dit).
- **Les pochettes** : leur ligne est sous les gestes, à la Masse aussi, et tes jetons de l'en-tête ouvrent l'étal.
- **Les nouvelles** : une histoire se dit « {la voix}, au sujet de {le joueur} » ; à deux nouvelles ou plus, le milieu de Ce soir défile à 390 × 844, ta chance, le filet et le geste au-dessus du pli.
- **Dès deux colonnes** : sous leur écusson, « Leur page › » (« Les deux clubs » est déjà ouvert à côté) ; un soir de duel, « Ton banc ce soir » remplace tes cinq jetons.
- **Le duel au téléphone** : sa porte dit d'abord ce que leur jeu te coûte.
- **Le comparatif** : sans barres, le meilleur des deux en vert.
- **Leur gardien** : celui que le match enverra (`leurFilet`), pas celui de leur première case. Aujourd'hui c'est toujours leur auxiliaire : un bogue du moteur d'avant la tranche (`pickGoalie`, un club sans `jourCourant`), laissé tel quel ici et noté à `LIVRAISON.md`.
- **Les mots d'aujourd'hui** (« banc », « affiche », « portes ») restent jusqu'à la tranche 2.
- **Une histoire pas ouverte** tombe au match sans entrer dans `R.histoires` : elle peut revenir plus tard dans la saison, après son repos, si son fait est encore vrai.

## La revue du 7 déc. 2026, et ce qu'elle a changé

**Verdict : À REPRENDRE**, le 7 déc. Deux relecteurs en adversaires (`rogue-ux` sur le parcours, `rogue-design` sur le fun), vingt-quatre constats, lus au code, mesurés sur la maquette et sur huit graines du malin (une première run et une run normale : des ordres de grandeur, pas des bornes). Les parties 3 à 9 ont été réécrites le même jour avec ses quatorze corrections et les sept réponses de JP. Reste, avant le code de la tranche 1 : la maquette en large.

| Ce qui cassait | Où c'est réglé |
|---|---|
| 1. Où vit le soir : les onglets au bureau, les gestes à la feuille ; un geste se perdait en changeant d'écran, le gardien à quitter-reprendre | « Les phases » ; les critères du soir qui porte ses gestes |
| 2. Trois touchers : « Passer à la fin » vit dans le direct partagé ; le juge comptait deux touchers en dur ; un double toucher lançait un match | « Un soir ordinaire, trois touchers » ; le direct à la partie 6 ; « Au match » éteint pendant le calcul |
| 3. Le ballottage se décidait à « Jouer ce soir », qui part (3 à 7 fois au quart I d'une première run) | « Le ballottage » (JP : la ligne rouge, « Au match » redemande) |
| 4. La fin d'un quart : les demandes du suivant naissent après le marché ; le quart I, le quart IV, le congédiement, les séries | « Le proprio, d'un quart à l'autre » ; « Les cas limites » |
| 5. La ligne d'objectif montrait la mauvaise demande (le rival 82 % des soirs ; elle réclamait encore, le quart acquis) | les trois demandes ensemble (JP) |
| 6. « Une voix à la fois » refaisait une boîte à vider (une histoire pas répondue : 77 matins sur 82) et taisait qui remplace un blessé | « Les nouvelles » (JP : une ligne s'il y a du neuf) |
| 7. Les trois clés poussaient les gestes sous le pli, inventaient une mesure et doublaient l'analyste | une clé de l'analyste, « 1 de 3 » ; les gestes d'abord |
| 8. Leurs lignes et la feuille du duel n'avaient pas de maison | « Les deux clubs » (JP : à un toucher) ; la vue « Le duel » |
| 9. Ce qui se perdait avec le fil et l'ouverture du quart : les pochettes, ce que le match paie, le rival et l'élite annoncés | « Les pochettes » (JP : chaque soir) ; « Au match » et Encercler disent ce qu'ils paient ; la vue du quart |
| 10. Le filet : des jambes à 100 tous les soirs où reposer est le bon choix ; une chance qui bouge au hasard quand on change de gardien | la suite de départs sur chaque gardien ; ta chance fixe (JP) |
| 11. Encercler annonçait « 12 à 20 jetons » et taisait les soirs qui restent | le chiffre exact, « 2 pour 14 soirs » ; puis d'avance, à la cédule (JP) |
| 12. En large, une colonne de lecture d'environ 1 090 px dans 728 ; aucun juge à 1280 ni à 1920 | « En large » : la maquette avant le code ; deux tailles de plus au juge |
| 13. La maquette redisait l'en-tête et le résultat redisait le proprio | l'affrontement ne redit rien ; le proprio n'est qu'à l'accueil |
| 14. Les tranches suivantes : les collisions de « ton jeu », l'ordre des missions, la forme de la cote, « trois offres » à quatre | notés à leur tranche, avec leurs questions |

Les critères sans preuve de la première version (le neuf contre ce devis-ci, « la même saison qu'avant », encercler puis ne plus encercler, changer de gardien, ta chance à un seul endroit) ont chacun leur juge à la partie 9. Le juge du gardien, qui aurait été une loterie (deux gardiens peuvent arrondir au même pourcentage), est devenu un juge de sa phrase, qui est un fait.

## Ce qui reste à poser à JP

La tranche 1 est livrée (7 déc.) : ce que son code a tranché par déduction est listé plus haut, « La tranche 1, livrée », et dit à JP au compte rendu.

Avec le devis de leur tranche : « ton jeu, ce soir » au résultat ; la règle du coach, sa pièce « ×1,1 » et l'intention ; les paires de mots (« ton jeu », « leur jeu », « leur style », le segment « Jeu ») ; le mot quand il y a quatre offres ; les missions du quart I (elles sont les trois demandes, s'y ajoutent, ou paient) ; la forme de la cote aux offres (« 13 › 17 » en appui, ou le chiffre en héros).

À part : la Coupe trop rare au juge à 256 graines (5 sur 256).
