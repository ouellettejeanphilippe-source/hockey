# V35 · Ce qu'on ajoute au Rogue — la page d'ensemble

9 déc. 2026. Pas encore un devis : ce que le jeu devient, tranché à partir de trois propositions (la run, les cartes, les saisons et les événements) et de quatre prototypes mesurés (`docs/refonte-v35.md`, partie 7). **Rien de ce qui suit n'est mesuré** ; chaque chiffre est une cible. Un match jouable se bâtit hors du dépôt pour que JP juge en jouant ; le devis, avec « Ce qui part », vient après.

## Les mots de JP

*Le roguelike a tellement changé que tu peux pas te fier à nos anciens choix […] tu peux sortir du moule, fais un jeu où les cartes ont vraiment du pouvoir, des événements aléatoires, des saisons « thématiques » avec des règles (% mort de joueur si jambes basses et hits forts, même décennie ou année, ou club à travers les années, etc.). Adjoints consommables.* Puis : *perdu, ou genre mort pour la run dans une saison Blood Bowl. Fais un jeu.* Avant : *un genre de roguelike avec des « tours » de décision, card game style, qui influence le moteur* ; des données lisibles dont on **déduit**.

**Puis la borne, le même soir** : *Évidemment, on garde la base actuelle du roguelike, on ajoute juste variété, sans briser ce qui existe déjà. On veut ajouter du fun, du random, de la stratégie, mais sans renier la base plus EHM.*

Donc **la base reste entière** : les 82 soirs, la ligue de 32 et ses quatre quarts, le bureau en tableaux et Ce soir, le repêchage et le club imposé, le plafond et le rachat, le proprio et ses objectifs, le banc de pièces, les portes, les vraies séries. Ce document décrit **cinq ajouts** posés dessus, chacun livrable seul. Ce n'est plus une refonte au sens de `CLAUDE.md` (rien d'essentiel ne part) : c'est dit ici, et chaque ajout aura son devis.

## Le jeu en une phrase

La même saison de DG qu'aujourd'hui, mais chaque run a sa saison thématique et ses règles, des événements te tombent dessus, tes adjoints se brûlent quand tu les joues, et les gros matchs se gagnent en tours, avec des cartes que portent tes joueurs — qui peuvent y rester.

## Le pilier : une run dont on se souvient

JP (9 déc.) : *ça doit créer des saisons et histoires mémorables, la force des roguelike, que chaque run soit mémorable, débloque des choses, amène du nouveau, sans surcharger.* C'est le juge de chaque ajout : s'il ne fait pas une run qu'on raconte, il n'entre pas.

**Ce qui rend une run racontable**, et l'ajout qui le porte :
- **Elle a un nom** : sa saison thématique et son jumeau réel — « ma run des années 80, on a fini sur le rythme des Oilers de 84 ».
- **Elle a des moments nommés** : un événement de carte est une ligne de la feuille avec un joueur et un instant (« L'échappée de Lafleur en prolongation contre le rival ») ; un multiplicateur ne laisse aucun souvenir.
- **Elle a des pertes et des paris** : le joueur brûlé pour gagner un soir, le record raté d'un point, l'événement où l'on a choisi.
- **Elle se relit** : à la fin, **le récit de ta saison**, une page bâtie de ce qui est déjà gardé (les feuilles de match de `R.archives`, les galons, les événements choisis) — ses cinq moments, son jumeau, sa place dans l'histoire ; gardée au Palmarès. Les galons gravés au cartable existent déjà : les moments de carte s'y ajoutent.

**Chaque run amène du neuf, une chose à la fois** :
- Finir une run ouvre **une** chose (une saison thématique, un adjoint, un lot d'événements), annoncée à la fin : on sait ce que la prochaine aura de différent.
- La première run est le Rogue d'aujourd'hui avec la mesure aux vrais ; les tours des gros matchs, puis les adjoints consommables, puis les saisons à règle arrivent run après run. Le déblocage est le tutoriel.

**Sans surcharger**, quatre bornes fermes :
- une saison thématique pose **deux règles au plus**, lisibles en une ligne chacune avant de la choisir ;
- **un événement par semaine au plus**, jamais deux à trancher le même soir ;
- une main de **quatre cartes**, une ceinture de **trois adjoints** ;
- **aucune ligne permanente de plus à Ce soir** : ce qui est neuf vit où l'on décide (le match, le départ de la run, la fin), pas dans un tableau de plus.

## Le match : des tours, des cartes qui font arriver des choses

- **Des tours** : 3 un soir ordinaire, 9 dans un gros match. Les deux clubs choisissent en même temps une **unité de tête** (un trio et une paire) et jusqu'à deux cartes.
- **Une carte ne pousse aucun pourcentage : elle pose un événement nommé**, que le moteur résout avec les vraies cotes — un joueur, un instant, une ligne dans la feuille (« Échappée de Lafleur, 14:32 : but »). C'est la leçon des quatre prototypes : un multiplicateur étalé disparaît dans le bruit. L'unité de base est la **chance de qualité** ; chacune remplace deux tirs ordinaires, pour garder un pointage de hockey.
- **Le paquet, c'est tes joueurs** : chaque badge Argent ou plus donne sa carte, qui exige ce **porteur** dans l'unité de tête. Bâtir son club, c'est bâtir son paquet ; perdre le porteur, c'est perdre la carte.
- **Le souffle** (0 à 4 par unité) paie le soir ; **les jambes** paient sur la run. Jouer « à bout » coûte des jambes et ouvre le risque.
- **La pression** (0 à 3) s'installe et s'encaisse ; un but contre la casse.
- **Les adjoints consommables s'ajoutent au banc** : de vrais coachs du bassin, à charges, trois à la ceinture, brûlés quand on les joue. Le banc de cinq pièces reste ce qu'il est.
- **L'adversaire joue la même règle**, tout son état public ; on lit ses joueurs, son souffle, son gardien, jamais une intention annoncée.
- **On ne récite jamais le résultat** : ni « +0,3 but », ni pourcentage de victoire. Seul le risque de perdre un joueur s'affiche en pourcentage, avant de jouer.

Trente cartes sont écrites (ordinaires ≈ 0,2 but, fortes ≈ 0,45, rares ≈ 0,9 ; des malédictions qui encombrent la main) : Tir sur réception, L'ombre, Le policier, Le vidéo, Vider le réservoir, Le vol, Retirer le gardien, La chicane…

## La run : celle d'aujourd'hui

Rien ne change à sa forme. Une proposition de saison écourtée à 48 matchs et d'une ligue de 16 a été écrite puis **écartée par JP** (la base reste) ; elle ne survit que comme une saison thématique parmi d'autres (« Lock-out »), si on la veut un jour.

- **Les soirs ordinaires gardent leurs trois touchers** : le match en tours s'y joue d'office si l'on ne veut pas décider (« Jouer d'office »), et rien n'est perdu à le faire.
- **Les gros matchs** (le rival, une affiche, l'élite avec son enjeu, les séries) sont ceux où les tours et les cartes pèsent.
- **Perdre un joueur** : seulement dans une saison thématique qui porte cette règle (« À mort »), toujours annoncé d'un chiffre avant le geste.

## Les saisons thématiques

Une saison fixe **le bassin** (d'où viennent tes joueurs et tes adversaires) et pose **une ou deux règles** qui changent une décision. Trois offertes au départ. Vingt sont écrites, comptées dans les données ; pour commencer : **Une seule année**, **Les années 80** (quatre buts par club, un gardien ne joue pas deux soirs de suite), **La dynastie** (toutes les éditions d'une franchise). Puis La trappe, Tête nue, Les Broad Street, La cuvée, Seize victoires…

**À mort** (la saison Blood Bowl), le risque affiché sur chaque joueur avant la mise au jeu : `(60 − jambes) × (mises en échec par match de l'adversaire ÷ 20) ÷ 10`, borné à 12 %, zéro à 60 de jambes et plus. Jambes 20 contre un club à 40 coups : 8 %.

**Un hasard juste** : aucune perte sans un chiffre vu d'avance et un geste qui l'aurait évitée ; une perte définitive au plus par match, deux par quart, aucune dans les cinq premiers matchs.

## Te mesurer aux vrais

JP (9 déc.) : *Je veux des saisons de 82 matchs, pis pouvoir comparer ma performance aux équipes qui ont vraiment existé, mais avec de la fantaisie.* Les 82 matchs sont confirmés. Le cinquième ajout, sans rien changer au jeu : ton club de fantaisie, mesuré aux 1 396 clubs-saisons réels.

- **Ton rythme, pendant la saison** (à Ligue et à Mon club) : tes points ramenés sur 82, et le vrai club le plus proche — « 104 points : le rythme des Bruins de 1971-72 ». Comparé par le pourcentage de points, pour que les saisons de 78, 80, 84 ou 48 matchs et les époques avec ou sans match nul se comparent.
- **Ton jumeau** : le vrai club-saison qui joue le plus comme toi (les points, les buts pour et contre par match, l'avantage, les punitions) — « tu joues comme les Flyers de 1974-75 ».
- **Les records à chasser**, dits quand tu t'en approches : le meilleur pourcentage (Canadiens 1976-77), les 135 points des Bruins de 2022-23, les 62 victoires des Red Wings de 1995-96, le pire (Capitals 1974-75) ; et ceux d'un joueur, lus dans les shards (92 buts, 215 points). Dans une saison thématique, le record est celui du bassin : « le meilleur club des années 80 ».
- **Leur vraie fiche** : à la page d'un club de ta ligue, ce qu'il a vraiment fait cette année-là, à côté de ce qu'il fait chez toi.
- **Ta place dans l'histoire**, à la fin de la run et au Palmarès : ton rang parmi les vrais.
- **Dit franchement à l'écran** : c'est une comparaison de fantaisie — ta ligue mêle les époques et tes adversaires portent des étapes d'édition.

**Ce qui manque aux données** : la fiche réelle d'un club-saison (victoires, défaites, points, buts pour et contre). `data/coachs.json` n'a que la fiche de chaque entraîneur, partielle quand un club en a eu deux. Il faut un petit fichier bâti de l'API publique de la LNH (`data/clubs.json`, par un script et son Action, jamais à la main).

## Les événements

Au lundi, à l'entracte ou sur un seuil : un déclencheur lisible, deux ou trois options qui coûtent toutes quelque chose, une trace à l'écran. Les histoires d'aujourd'hui s'y fondent (une voix, un fait vrai). Trente sont écrits, dont : Roy laissé devant le filet (2 déc. 1995), Lindros qui refuse (1991), la grève d'avril 1992, les oreillons de 2014, le bâton de McSorley (1993), trop de joueurs à Boston (1979), la panne du Garden (1988), Ayres (2020).

## Ce que les données permettent, et pas

Les données vont de **1970-71 à 2025-26** (55 saisons, 1 396 clubs-saisons), pas plus tôt : « les six d'origine » et « la classe de 67 » sont des franchises à travers 1970 et après, pas l'époque. Pas de nationalité, de repêchage ni de stat de séries. Les mises en échec ne sont comptées que depuis 2005-06 ; avant, la formule de « À mort » repose sur une estimation, à dire à l'écran.

## Ce qui reste, ce qui s'ajoute

**Reste, tel quel** : tout le Rogue d'aujourd'hui (ci-dessus). **S'ajoute**, du moins risqué au plus risqué : (1) les saisons thématiques, un choix au départ de la run, « la saison ordinaire » restant la première offerte ; (2) les événements, qui élargissent les histoires du bureau ; (3) les adjoints consommables et leur ceinture ; (4) les cartes de joueur et les tours des gros matchs. À part, sans risque pour le jeu : (5) te mesurer aux vrais clubs. **Ce que le quatrième touche** dans l'existant, à poser à JP au devis : l'intention du duel (remplacée par les tours) et « un match lancé est joué » un soir de gros match.

## L'ordre

1. Un match jouable au téléphone, hors du dépôt : neuf tours, seize cartes, trois adjoints, la règle « À mort ». JP juge en jouant si c'est le fun qu'il cherche.
2. Chaque ajout a son devis et se livre seul, les robots d'aujourd'hui en témoins : à graine égale, une run sans saison thématique, sans événement neuf et sans carte jouée reste la run d'aujourd'hui (`check_pareil`).
3. Les robots prouvent chaque étage : celui qui lit bat celui qui joue d'office ; le prudent ne perd personne ; les buts et les tirs restent ceux du hockey.
