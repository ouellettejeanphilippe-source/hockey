# V35 · Les règles du nouveau système

10 déc. 2026. JP : *fais le ménage de tout ce qu'on a dit pour des règles cohérentes pour bâtir le nouveau système*. Ce document remplace, pour le match, la section « Le match : des tours, des cartes qui font arriver des choses » de `docs/refonte-v35-jeu.md`, et tout ce qui a été dit en cours de route et qui le contredit. Il n'est pas encore un devis : chaque chantier de la partie 9 aura le sien, sur `docs/gabarits/devis.md`. Six versions d'un match jouable ont été bâties hors du dépôt entre le 9 et le 10 déc. ; ce qui en est mesuré est dit en partie 8, le reste est une cible.

## 0. Les mots de JP, dans l'ordre

- *la base, j'aime bien* ; *le ui, le ux, l'adversaire, ça manque vraiment de finition et clarté* ;
- *ça donne l'impression que tout le match, c'est les cartes […] le moteur doit quand même faire une partie des matchs, pis des trios qui changent* ;
- *Il a une échappée du banc des punitions ?* ; *chaque seconde dans le moteur doit être accounted for avant de proposer les choix* ;
- *j'aime pas le fait d'avoir deux séquences pour une même équipe* ;
- *match normal, pis aux moments clés, ça poppe des choix, pis selon les cartes que t'as en main, t'as des choix différents, pis t'as aussi des choix de base* ; *des choix qui sont à chaque match, genre premier shift d'une période ou après moitié de période* ; *chaque arrêt, les deux équipes jouent des cartes et ça donne le résultat* ;
- *les cartes plus nices […] pense les cartes de Marvel Snap, que c'est des conditions et des stratégies* ; *plus de cartes avec des stratégies avec des joueurs, genre passer à qui, tirer ou passer* ;
- *quand on achète des packs, ça doit contenir joueurs, adjoints et cartes autres style Snap* ; *pas avant les matchs, des packs normaux, achetables entre les matchs pour faire sa main : alignement, coachs et adjoints et autres cartes* ; *à chaque arrêt, ça pige des cartes* ;
- *plus de clarté d'énergie des trios* ; *chaque trio et déf, attaque et déf […] je veux vraiment savoir ce que je choisis* ; *j'ai pas besoin de voir les trios par minutes* ; *montrer les tirs comme dans le « sommaire » live normal, tout doit être dans ce sommaire* ;
- *le « jeu » de carte doit être on top du moteur normal, du moins la page du moteur normal* ; *le moteur de base, pour tous modes, doit avoir les changements de trios et pas les deux équipes en même temps, pour créer mismatch* ; *sans briser les statistiques versus la réalité de façon trop importante* ; *chaque chose doit avoir un % chance d'arriver et ça doit s'équilibrer naturellement selon les probabilités* ; *au lieu de déterministe, soyons probabilistes* ; *ce qui permet variations, mais pas trop décalé de la vérité*.
- *intègre dans le jeu, pas juste prototype, quitte à créer mode temporaire pour tester* ; *l'idée est que ça rend le jeu plus trading card game* (10 déc. 2026, le soir) : le match à cartes entre au jeu par un mode d'essai au menu, et le cap de tout le chantier est le jeu de cartes à collectionner — des cartes qu'on collectionne, des pochettes qu'on ouvre, un paquet qu'on bâtit.
- *la loop, c'est jouer, gagner des jetons, acheter des packs, espérer avoir qqchose de bon, monter son deck, gagner des bonus qui permettent d'avoir plus de cartes ou des meilleures, etc.* (10 déc. 2026, le soir).
- *on veut tout commiter dans le jeu, fuck les prototypes, le game feel a besoin d'être lié à la collection pour savoir si ça marche* (10 déc. 2026, le soir) : le prototype hors du dépôt s'arrête ; tout ce qui suit se bâtit dans le jeu.
- *je veux qu'il soit connecté au roguelike, une version beta à part du roguelike actuel* (10 déc. 2026, le soir). **Tranché le même soir** : la bêta est **la même saison** que le Rogue (82 matchs, quatre quarts, le proprio, les portes, les vraies séries), à part du Rogue actuel ; **chaque soir, au choix** : « Au match » aux cartes ou simuler, et les gros matchs (rival, affiches, élite, séries) toujours aux cartes ; **la collection vit dans ton cartable** : il garde aussi les cartes de jeu et les adjoints ouverts, à côté des joueurs (ses clés de sauvegarde ne bougent pas ; une partie d'avant se relit). **Tranché le même soir aussi** : un match à cartes ne compte qu'à son coup de sifflet (le Rogue d'avant compte le match dès son lancement : le direct ne fait que le montrer) ; pour qu'on ne puisse pas recommencer un match perdu, la graine du match et chaque carte jouée se gardent à mesure : fermer en plein match et rouvrir te ramène **au même arrêt**, même score, même main, mêmes dés — on reprend, on ne recommence pas.

Et la borne du 9 déc., qui tient toujours : *on garde la base actuelle du roguelike, on ajoute juste variété, sans briser ce qui existe déjà* ; des saisons de 82 matchs ; des runs dont on se souvient, *sans surcharger*.

## 1. Le système en une page

Trois étages, chacun posé sur le précédent, chacun livrable et jugeable seul.

1. **Le moteur** joue un match de hockey par tirages : à chaque instant, chaque événement a sa chance d'arriver selon les joueurs qui sont sur la glace. Les deux clubs changent de trio chacun à leur rythme, ce qui crée des désappariements. C'est le moteur de tous les modes.
2. **Le match à cartes** se pose sur ce moteur, sur la page du match au direct qui existe. Le match roule ; à des **arrêts**, les deux clubs jouent chacun une carte, et la paire change les chances de ce qui suit.
3. **Le paquet** se bâtit entre les matchs : des pochettes achetées avec les jetons donnent des joueurs, des adjoints et des cartes de jeu ; l'alignement, le banc et le paquet font ce qu'on aura sous la main aux arrêts.

Autour, la base du Rogue reste entière (partie 7).

## 2. Le moteur : probabiliste, en présences, calibré sur la réalité

**M1 · Tout est un tirage.** Chaque événement (un lancer qui part, qui le prend, d'où, qui passe ; bloqué, raté, arrêté, but ; une punition et à qui ; une bagarre ; une blessure ; un arrêt de jeu ; un changement de trio) a une probabilité à l'instant où il est tiré, lue de l'état présent : les dix patineurs et les deux gardiens sur la glace, leurs cotes, leur énergie, la situation (forces égales, avantage, filet désert, pointage). Rien n'est décidé avant son tirage.

**M2 · Aucun total imposé.** Ni quota de tirs, ni plancher, ni rattrapage, ni normalisation forcée. Les totaux d'un match et d'une saison sortent de la somme des tirages. Un match peut finir 8-1 ou 1-0.

**M3 · Un seul endroit pour caler.** Les probabilités de base, par époque, dérivées des vraies moyennes de la ligue et des cotes (les taux que le moteur d'aujourd'hui porte déjà, convertis). Si un total moyen s'écarte de la réalité, on corrige la probabilité qui en est la cause, jamais le résultat. Aucune constante de rattrapage (`K_*`).

**M4 · Une seule horloge.** De 0:00 à 60:00 et la prolongation. À tout instant, cinq patineurs nommés et un gardien par club (moins les punis). Chaque événement appartient à l'instant où il est tiré et ne nomme que des joueurs présents. Une punition dure son temps exact sur cette horloge, à travers les changements et les entractes, ou finit sur un but en avantage. Un joueur puni ou blessé n'agit pas.

**M5 · Des changements décalés.** Chaque club a sa rotation : un trio change quand son tirage de changement tombe, plus probable à mesure que sa présence s'allonge et que son énergie baisse, impossible quand il est enfermé dans sa zone. Les trois paires tournent à leur rythme, pas à celui des quatre trios. Les deux clubs ne changent donc pas à la même seconde. À une mise en jeu, le visiteur envoie d'abord, le local répond (le dernier changement).

**M6 · Le désappariement pèse.** Un lancer se tire avec l'attaque des cinq qui attaquent contre la défense des cinq qui défendent, trio et paire, et leur énergie. Il n'y a pas de terme de compensation : sur beaucoup de matchs, chacun tombe aussi souvent du bon côté que du mauvais, et ça s'équilibre de soi. On le vérifie par la mesure, on ne le force pas.

**M7 · L'énergie.** Une unité se vide sur la glace et se refait au banc. Une unité fatiguée tire moins et défend moins ; à bout, elle se fait enfermer et risque la blessure. C'est un état du moteur, pas une monnaie à part.

**M8 · Variations, pas trop loin de la vérité.** Le contrat est celui de `MOTEUR.md` et de `docs/moteur-recalibrer.md` : les statistiques réelles que le moteur est tenu de reproduire, par époque, avec leur tolérance. Le moteur neuf est jugé contre la réalité, sur des ligues complètes de trois époques éloignées, à côté du moteur d'aujourd'hui ; on juge les moyennes et les répartitions (pointages, buts par joueur). La hiérarchie des clubs tient.

**M9 · Le temps de calcul.** Une saison de 32 clubs (1 312 matchs) se simule dans un délai jouable. Si tirer chaque seconde est trop lent, on tire quand arrive le prochain événement et lequel : c'est le même modèle.

**M10 · Les juges.** À graine égale, même match. Aucune fonction ne lit un total cible pour décider d'un tirage. Chaque événement garde la probabilité qu'il avait ; sur un grand nombre de matchs, ce qui était annoncé à p % arrive p % du temps. La cohérence de l'horloge (M4) est jugée à chaque match.

### Les modèles publiés dont on part

JP (10 déc.) : *chercher sur le web s'il existe déjà des modèles mathématiques dont on peut s'inspirer dans la recherche scientifique*. Il en existe, et ils disent la même chose que M1 à M6.

- **Les buts comme un processus de Poisson dont le taux dépend de la situation** : Buttrey, Washburn et Price, « Estimating NHL Scoring Rates » (*Journal of Quantitative Analysis in Sports*, 2011) — un taux de base multiplié par un facteur d'attaque du club qui marque, un facteur de défense de l'autre, la glace à domicile, et un taux par situation d'effectif (avantage, désavantage). C'est la forme de M1 et de M3 : un taux, des facteurs, un tirage.
- **Le taux dépend de qui est sur la glace** : Thomas, Ventura, Jensen et Ma, « Competing Process Hazard Function Models for Player Ratings in Ice Hockey » (*Annals of Applied Statistics*, 2013) — les buts de chaque club sont deux processus concurrents, chacun à risques proportionnels, dont le taux change à chaque changement de joueurs ; l'attaque et la défense d'un joueur y sont deux effets séparés. C'est M5 et M6, et la preuve qu'on peut caler un tel modèle sur de vraies présences.
- **Le hockey n'est pas tout à fait sans mémoire** : Thomas, « Inter-arrival Times of Goals in Ice Hockey » (*JQAS*, 2007) — un modèle semi-markovien de possession et de zone ; le temps entre deux buts ne suit pas une loi exponentielle pure, et le pointage change la suite du match. Merritt et Clauset, « Scoring dynamics across professional team sports » (2014), le mesurent sur la LNH : autant d'écarts courts, plus d'écarts moyens, moins de très longs qu'un Poisson pur. Donc le taux doit lire l'état (le pointage, le temps écoulé dans la présence, la fatigue), pas rester constant : M1 le dit.
- **Un simulateur de match pour juger une décision** : Beaudoin et Swartz (retirer le gardien) simulent des matchs de la LNH avec les punitions et la glace à domicile. C'est notre usage : simuler pour mesurer ce que vaut un choix.
- **La fatigue dans une présence** : pas d'article revu par les pairs trouvé qui chiffre le taux de but selon la durée d'une présence. Des analyses publiques (une sur les données de 2008-09) donnent une part de tirs d'environ 52 % sur des présences de 16 à 30 secondes, 46 % de 46 à 60 secondes, 40 % au-delà, le point d'équilibre vers 40 secondes ; HockeyViz donne 53 secondes pour la présence la plus fréquente. À prendre comme un ordre de grandeur pour M7, à vérifier.
- **Le dernier changement pèse peu sur le résultat** : Doyle et Benjamin (*JQAS*, 2012, six saisons) trouvent que l'avantage du bâton à la mise en jeu explique une part de l'avantage de la glace, pas le dernier changement. Une analyse publique (M. Hall, 2020) estime qu'environ 38 % du temps de jeu se joue sur un appariement choisi par le club local, avec environ 15 % d'attaque de plus pendant ce temps. **Ce que ça veut dire pour nous** : dans la vraie LNH, l'appariement déplace des tirs, peu de victoires. Un désappariement qui se sentirait fort à chaque match serait donc plus gros que nature ; c'est le compromis de M6 et de M8, à chiffrer et à poser à JP.

Aucun article trouvé ne modélise à la fois la durée des présences, les changements décalés et l'appariement : cette partie-là est à nous, sur la base de ces modèles.

Sources : [Buttrey, Washburn, Price 2011](https://faculty.nps.edu/awashburn/docs/EstimatingNHLScoringRates.pdf) · [Thomas, Ventura, Jensen, Ma 2013](https://arxiv.org/abs/1208.0799) · [Thomas 2007](https://ideas.repec.org/a/bpj/jqsprt/v3y2007i3n5.html) · [Merritt et Clauset 2014](https://arxiv.org/pdf/1310.4461) · [Beaudoin et Swartz](https://sfu.ca/~tswartz/papers/goalie.pdf) · [Doyle et Benjamin 2012](https://econpapers.repec.org/RePEc:bpj:jqsprt:v:8:y:2012:i:2:n:8) · [M. Hall 2020](https://meghan.rbind.io/blog/2020-08-03-last-change/) · [la durée des présences, 2008-09](https://www.arcticicehockey.com/optimal-even-strength-shift-length-1550283244/) · [HockeyViz, les présences](https://hockeyviz.com/txt/shifts1)

## 3. Le match à cartes

**A1 · Le match roule tout seul.** Le moteur joue avec la rotation du coach. Un match où personne ne joue de carte se regarde du début à la fin, et c'est exactement le match du moteur de base (à graine égale, même feuille).

**A2 · Les arrêts.** Deux sortes.
- **Les rendez-vous**, à chaque match : la première présence de chaque période (le brassage de l'entracte s'y fond) et la mi-période (le premier arrêt de jeu à partir de 10:00). Six par match.
- **Les moments que le match amène** : un avantage ou un désavantage qui commence, juste après un but, une mise en jeu en zone adverse ou dans sa zone, un joueur clé frappé ou blessé, les cinq dernières minutes d'un match serré, la dernière minute, la prolongation.

Cible : 8 à 11 arrêts par match, jamais plus de 12. Deux arrêts ne se suivent pas à moins de deux minutes de jeu, sauf en fin de match ; un moment qui tombe près d'un rendez-vous s'y fond.

**A3 · Tout est joué jusqu'à cette seconde.** Un arrêt ne se propose qu'à horloge arrêtée : chaque seconde d'avant est jouée et figée, rien d'après n'est tiré. L'état montré (pointage, tirs, qui est au cachot et pour combien de temps, l'énergie de chaque unité) est celui du moteur à cet instant. Le choix ne vaut que pour la suite.

**A4 · Entre deux arrêts, le jeu ne demande rien.** Pas de deuxième séquence de choix collée à la première. L'avantage numérique est une consigne qu'on règle, pas un arrêt de plus ; le remplaçant d'un blessé est automatique et se corrige au prochain arrêt.

**A5 · Un face-à-face.** À chaque arrêt, chaque club joue **une** carte, sans voir celle de l'autre. Les deux se retournent ensemble, puis le match repart.

**A6 · Ce qu'on a sous la main à un arrêt.**
- les **cartes de base** du genre d'arrêt, toujours là, dont « Laisser le coach faire » ; chacune a un vrai effet et un vrai prix ;
- **deux ou trois cartes pigées du paquet** (cartes de jeu et adjoints mêlés). Au moins une est jouable à cet arrêt si le paquet en contient ; une carte injouable est grisée et dit pourquoi.

Il n'y a pas de main gardée d'un arrêt à l'autre. La carte jouée va à la défausse ; un adjoint y laisse une charge.

**A7 · Une carte change des chances.** Elle ne pose pas un fait garanti : elle modifie des probabilités pendant une fenêtre nommée, ou déclenche une tentative qui a sa chance de réussir (« L'échappée » : la chance que le porteur parte seul à sa prochaine présence monte ; s'il part, son lancer se tire comme tout lancer). Le moteur ne sait pas d'avance ce qu'elle donnera.

**A8 · La table des rencontres.** Ce que donne chaque paire de cartes, par genre d'arrêt : un seul objet, lu par le moteur, la page de règles et le juge. Une carte ne « bat » pas l'autre ; la paire déplace des chances (une tentative étouffée, bloquée, ouverte des deux côtés, une bagarre). Cible : les deux cartes se touchent dans plus de la moitié des arrêts.

**A9 · Une carte qui n'a pas lieu est rendue.** Si son acteur est au cachot ou si la sirène arrive avant, la carte et son prix reviennent, et le sommaire le dit.

**A10 · L'adversaire joue la même règle.** Mêmes arrêts, même pige, son paquet. Il choisit selon son identité (des faits tirés de sa vraie saison) et ce qu'il a retenu de tes derniers choix. On voit ce que le hockey donne : son unité aux mises en jeu quand on est à domicile, ses faits, sa défausse, ce qu'il a dans son paquet. Jamais sa carte avant d'avoir joué.

**A11 · Les cartes pèsent, sans être le match.** Moins de 35 % des buts viennent d'une carte. Les cartes de base et « coach » se jouent à 35 à 50 % des arrêts chez un robot qui lit.

## 4. Les cartes

Quatre sortes, la même forme à l'écran, le même geste.

- **De base** : propres au genre d'arrêt, à tout le monde (Pousser, Fermer, Frapper d'entrée, Laisser le coach faire…).
- **De badge** : communes, données par les badges des joueurs de l'alignement (L'échappée, Le policier, Le tir bloqué, L'ombre…). Un effet direct. Bâtir son club, c'est déjà bâtir son paquet.
- **De jeu sur glace** : le pain du paquet. Jouer la carte ouvre **une** décision de hockey avec ses vrais joueurs, dans la même feuille : à qui passer, tirer ou passer, porter la rondelle ou la lancer au fond, jouer l'homme ou la rondelle, couvrir qui. Deux ou trois options, chacune avec ses deux cotes face à face. Une carte dont une option est toujours la meilleure se réécrit.
- **À conditions** (à la Snap) : les plus hauts niveaux. Une condition et une stratégie autour de laquelle on bâtit son match : au retournement, en continu, selon le match (période, pointage, énergie, lieu), selon son propre jeu, lecture de l'adversaire, prix et sacrifice, enchaînement, déplacement. Certaines sont **liées à un joueur** et le demandent dans son club (tirer le joueur et sa carte, c'est le combo) ; chaque club en a au moins une, les faibles compris. D'autres tiennent seules : une tactique, un soir, une manie de coach.
- **Les adjoints** : des consommables à charges, rattachés à leurs genres d'arrêt (le vidéo, le préparateur, l'entraîneur des gardiens, le temps d'arrêt…).

~~Aucune carte ne dit « +10 % ».~~ **Défait par JP** (18 déc. 2026, décision 7 de docs/refonte-v36-banque-de-cartes.md : *une ligne d'effet chiffrée*) : chaque carte dit son effet en une ligne chiffrée (tirs ×k, chance ×q, la part, les minutes), jamais une chance de victoire (E7 tient). Chacune nomme toujours ce qu'elle tente : un joueur, un geste, contre qui. La banque épurée de la V36 (68 cartes, la tranche 3) n'a plus qu'un jeu par carte : les « deux ou trois options » de la carte de jeu sur glace sont parties à la tranche 1.

## 5. Entre les matchs : les pochettes et l'atelier

**P0 · La boucle** (JP, 10 déc. 2026 : *jouer, gagner des jetons, acheter des packs, espérer avoir qqchose de bon, monter son deck, gagner des bonus qui permettent d'avoir plus de cartes ou des meilleures*) : **jouer** un match → **gagner des jetons** (le résultat, et ce que la partie récompense) → **ouvrir des pochettes** au comptoir, où le hasard peut sortir une carte rare (le frisson d'ouvrir est voulu : les chances se lisent avant d'acheter) → **monter son paquet** à l'atelier → rejouer. Par-dessus, des **bonus qui grandissent la collection** : plus de cartes par pochette, de meilleures chances aux hauts niveaux, une place de plus au paquet ou au banc — gagnés en jouant (une victoire, une suite, un adversaire fort battu), jamais une force cachée au moteur. **Tranché par JP le 10 déc. 2026** : **la collection se garde** d'une partie à l'autre, comme le cartable du Rogue — les cartes ouvertes restent à toi, et ton paquet se bâtit dans ta collection (la borne : jamais plus fort qu'un excellent club, comme le contrôle de la V33) ; **les bonus se gagnent des deux façons** — certains en jouant (une victoire, une suite, un adversaire fort battu), d'autres s'achètent en jetons au comptoir, à côté des pochettes (ouvrir maintenant ou investir pour plus tard).

**P1 · Les pochettes s'achètent entre les matchs**, avec les jetons, pas avant un match et pas offertes. Elles contiennent des **joueurs**, du **banc** (coach, adjoints) et des **cartes de jeu**. Le prix, ce qu'une pochette peut contenir et les chances par niveau se voient avant d'acheter.

**P2 · On fait sa main à l'atelier**, en trois volets : **l'alignement** (les trios, les paires, le gardien ; un joueur amène ses badges, donc ses cartes de badge, et rend jouables ses cartes liées), **le banc**, **le paquet** (les cartes de jeu et les adjoints qu'on emporte).

**P3 · La taille du paquet est une décision.** Un paquet mince revoit ses meilleures cartes ; un paquet épais a réponse à tout et pige moins sa carte clé. L'atelier montre la chance de voir une carte dans un match.

**P4 · L'adversaire à venir se lit depuis l'atelier**, pour bâtir contre lui.

## 6. Ce que l'écran doit toujours dire

**E1 · La page du match est celle du match au direct d'aujourd'hui** (`js/direct.js`, `js/glace.js`, le sommaire de `js/bilan.js`) : la patinoire où chaque tir apparaît, le tableau, le sommaire par période.

**E2 · Tout entre dans le sommaire.** Un arrêt et ses deux cartes, un tir né d'une carte et le nom de sa carte, une carte étouffée ou rendue, les punitions, les blessures, la fatigue quand elle coûte, un désappariement quand il a compté. Pas de deuxième journal. Seules restent à part la feuille d'un arrêt (un choix) et le banc.

**E3 · Pas de trios minute par minute.** Les changements ne s'affichent pas un à un. Qui est sur la glace se lit dans le banc.

**E4 · Le banc et l'énergie.** Pour chaque club, une ligne par trio et par paire : les noms, une barre d'énergie, un mot parmi quatre, les mêmes partout (**frais, bon, fatigué, à bout**), et l'unité sur la glace marquée. Jamais de décimale. « **Usé** » est une étiquette sur le nom d'un joueur, pour la saison ; l'énergie est celle du match.

**E5 · Aucun choix à l'aveugle.** Chaque trio, chaque paire, le gardien ont leur fiche, la même partout : les joueurs et leur cote sur 20, l'attaque, la défense et deux ou trois axes utiles, l'énergie, qui est usé, blessé ou au cachot, les cartes que l'unité rend jouables, ce qu'elle a fait ce soir. Quand un choix oppose une unité à une autre, les deux fiches sont côte à côte et les chiffres qui s'affrontent sont alignés.

**E6 · Une carte dit ce qu'elle va tenter, avec les noms** : qui agit, contre qui, les deux cotes en jeu, ce qu'elle coûte (montré sur la barre et en mots), ce qu'elle risque, quand. Après, le sommaire reprend les mêmes noms, et le rendez-vous suivant rappelle ce que la dernière carte a donné.

**E7 · On déduit.** Des cotes côte à côte, jamais un verdict ni une chance de victoire. Un pourcentage s'affiche pour ce qui peut se perdre (une blessure, un joueur) et pour la chance qu'une tentative parte. Une cote affichée vient de `js/ratings.js`, jamais du coffre ; si elle change, l'écran dit pourquoi (« Attaque 17 → 14, Shutt au cachot »), et c'est la valeur que le moteur lit.

**E8 · Les mots.** Un lexique court, le même à l'écran et dans les règles : présence, unité, énergie, usé, carte, arrêt, cote. « Souffle », « jambes » (à l'écran du match), « pression », « shift », « tour » sont partis.

## 7. Ce qui reste du Rogue

Les 82 soirs, la ligue de 32 et ses quatre quarts, le bureau en tableaux et Ce soir, le repêchage et le club imposé, le plafond, le proprio et ses objectifs, les portes, les vraies séries, les clés de sauvegarde. Les quatre autres ajouts de `docs/refonte-v35-jeu.md` tiennent tels qu'écrits : les saisons thématiques, les événements, se mesurer aux vrais clubs, le pilier (une run dont on se souvient, une chose débloquée par run, sans surcharger). Perdre un joueur pour la run n'arrive que dans une saison qui porte cette règle, avec son chiffre vu d'avance.

## 8. Ce qui est mesuré, et ce qui ne l'est pas

Mesuré sur des prototypes hors du dépôt, 400 matchs chacun, treize clubs :

- **Bien choisir vaut quelque chose** : contre un adversaire qui laisse le coach faire, le robot qui lit le moment gagne 64,8 % de ses matchs, celui qui joue au hasard 51,7 %, celui qui laisse le coach faire 50,2 %.
- **Les cartes peuvent rester sous 35 % des buts** (31 % à la dernière version, 51 % à la première).
- **Une horloge cohérente tient** : un juge de huit à douze règles, vert sur 400 matchs.
- **Lire l'unité adverse ne rapporte rien** dans le moteur d'aujourd'hui (49 % contre 50 %) ; seule l'énergie pèse (toujours le premier trio : 46,7 % ; le plus frais : 53,2 %). C'est ce que M5 et M6 doivent changer.

Pas mesuré, donc à prouver avant de coder dans le jeu : M1 à M10 contre la réalité ; qu'un désappariement se sente sans décaler les statistiques ; le temps de calcul d'une saison ; A7 (les cartes en probabilités) ; les cartes de jeu sur glace, à conditions et liées ; la pige à chaque arrêt et la taille du paquet ; le prix des pochettes.

## 9. L'ordre de construction

1. **Le moteur probabiliste**, hors du dépôt d'abord : ses juges, son tableau contre la réalité à côté du moteur d'aujourd'hui, son temps de calcul. Si un désappariement qui se sent décale trop la réalité, les deux chiffres vont à JP.
2. **Le match à cartes sur la page du match au direct**, avec les cartes de base et de badge : les arrêts, le face-à-face, le banc, les fiches, le sommaire.
3. **L'entre-deux** : une courte suite de matchs, le comptoir, l'atelier, le paquet pigé.
4. **Les cartes de jeu sur glace**, puis **les cartes à conditions, les cartes liées, les adjoints**.
5. Alors seulement le jeu : un devis par chantier. **Le moteur** est un gros changement de `js/sim.js` pour tous les modes (`MOTEUR.md`, `docs/moteur-recalibrer.md`, « Ce qui part » nommé, `check_refonte`) ; **le match à cartes du Rogue** en est un autre.

## 10. Ce qui reste à trancher par JP

Posé au devis du chantier concerné, pas avant.

- **Quels matchs ont des arrêts ?** Sur 82 soirs, dix arrêts chaque soir allongent beaucoup la saison. Recommandé : tout match peut se jouer d'office (« coach » partout, le match du moteur), et les arrêts s'ouvrent quand on choisit de le regarder ; le 9 déc., JP avait retenu « court le soir, long au gros ».
- **Le banc de cinq pièces** du Rogue face au coach et aux adjoints de l'atelier : il reste (la borne du 9 déc.), et les adjoints sont des cartes du paquet ; à confirmer que le coach passif de l'atelier est celui du Rogue.
- **Les pochettes d'aujourd'hui** (les deux du bureau, le marché du quart) : y ajouter des adjoints et des cartes de jeu change ce qu'une pochette vaut ; les prix sont à chiffrer.
- **Trois règles du jeu d'aujourd'hui que le match à cartes défait** : « un match lancé est joué », « aucune décision d'entracte », l'intention du duel.
- **Le mot « énergie »** : `.claude/rules/vocabulaire.md` l'a retiré de l'écran (il voulait dire cinq choses, `check_clarte`) au profit de « jambes ». JP a dit *énergie des trios* ; ici il n'a qu'un sens (la jauge d'une unité pendant le match) et « jambes » reste la fatigue d'un joueur sur la saison, dont « usé » est l'étiquette. À confirmer, et la règle de vocabulaire à réécrire avec.
- **La taille d'un désappariement** : la recherche dit que le dernier changement déplace des tirs, peu de victoires. Si le prototype confirme qu'un effet à la taille du réel ne se sent pas en jouant, JP choisit entre fidèle et sensible, chiffres en main.
- **Le 82-0 et ses séries** changent de moteur avec les autres modes : la saison simulée d'un coup doit rester rapide, et sa calibration se refait.
