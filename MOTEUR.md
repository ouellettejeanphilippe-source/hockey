# Le moteur par événements — ébauche

Ce document est la spécification de la refonte de `js/sim.js`. Il ne décrit pas
ce qui existe : il décrit ce qu'on bâtit, et **pourquoi chaque choix est celui-là
plutôt qu'un autre**, avec les mesures qui l'appuient.

Tout ce qui est marqué « mesuré » a été vérifié sur les 1396 équipes-saisons des
shards ou sur l'API. Tout ce qui est marqué « à mesurer » est une hypothèse de
design qu'il faudra confirmer pendant l'implémentation.

---

## 1. Le constat qui change tout

Le rythme du hockey n'a pratiquement pas bougé en 55 ans. **Mesuré**, lancers
contre par équipe par match, somme des fiches de gardiens :

| Saison | Lancers contre / match | Écart entre la meilleure et la pire équipe |
|---|---|---|
| 1970-71 | 29,4 | 18 % |
| 1985-86 | 28,2 | 30 % |
| 2015-16 | 27,6 | 27 % |

Pendant ce temps, les **buts** par équipe par match vont de 4,33 (1981-82) à 2,79
(2012-13) — **55 % d'écart, mesuré**.

Donc l'inflation offensive des années 80 n'est pas un hockey plus rapide. C'est
un hockey où **on marquait sur ses lancers** : environ 15,5 % en 1981-82 contre
10,0 % en 2012-13. Le gardien a changé, pas le tempo.

**Conséquence de design.** Si l'événement de base est le *lancer* plutôt que le
*but*, la normalisation par époque cesse d'être un facteur global bricolé sur le
pointage. Elle devient deux nombres par saison, tous deux mesurables dans l'API :
le **% de tir de la ligue** et le **% d'arrêts de la ligue**. Le volume, lui, se
porte presque tout seul.

C'est la raison principale de faire cette refonte. Le reste en découle.

---

## 2. Le principe : l'événement est le lancer

Un match se joue en tirant des lancers. Chaque lancer a un tireur, un gardien, et
deux issues.

```
    lancer  →  but      →  passeur principal (souvent) + passeur secondaire (parfois)
            →  arrêt    →  crédité au gardien
```

Une seule primitive produit **toute** la feuille de match : buts, passes, lancers,
arrêts, pourcentage d'arrêts, moyenne de buts alloués, blanchissages. Et les
égalités que tu voulais vérifier se ferment **par construction**, pas par un
contrôle après coup :

- buts de l'équipe = somme des buts de ses joueurs
- lancers = arrêts du gardien adverse + buts de l'équipe
- passes ≤ 2 par but

Aujourd'hui `playGame` tire un total d'équipe en Poisson puis `creditGoals`
répartit ce total. Le pointage individuel est donc **décoré après coup**. Avec le
lancer comme primitive, le total du match **émerge** des joueurs. C'est la même
différence qu'entre peindre un résultat et le jouer.

---

## 3. Les données à ajouter aux shards

**Mesuré : rien de tout ça n'est dans les shards aujourd'hui.** Les patineurs
portent `gp, g, a, pt, pm, pim, ht, fo, toi` ; les gardiens `gp, w, l, sv, ga, so`.

**Mesuré : tout est dans l'API depuis 1970-71**, vérifié à 1970-71, 1985-86 et
2015-16.

| Champ | Source API | Sert à |
|---|---|---|
| `sh` lancers du patineur | `skater/summary.shots` | volume de lancers par joueur |
| `sa` lancers contre du gardien | `goalie/summary.shotsAgainst` | calibrer la suppression de lancers |

**Deux champs, pas cinq.** Le reste se déduit et n'a pas à être stocké :

- **% de tir** d'un joueur = `g / sh`
- **arrêts** d'un gardien = `sa × sv`, `sv` étant déjà dans le shard

**Fait.** `RATINGS_VERSION` 19. Et le travail était plus petit que prévu :
`build_shards.py` récupérait déjà `shots` — `rateSkaters` le lit pour calculer
la sous-cote `sp`. Les deux champs étaient simplement jetés à l'écriture du
shard. Aucun changement au script d'aspiration, deux lignes dans `ratings.js`.

C'est de l'**étage 1** : ces champs viennent des stats brutes, donc il faut un
build complet, pas un `--rerate`.

### Ce qui manque encore

Les **passes principales et secondaires** ne sont pas dans `skater/summary`.
Elles existent dans les rapports `powerplay` et `penaltykill`, mais seulement
pour ces situations-là, pas à forces égales. Le moteur utilisera donc une
répartition moyenne d'époque plutôt qu'une propension par joueur. C'est une
approximation assumée, pas un oubli.

---

## 4. Le moteur, match par match

`simulateLeague` fait déjà tourner 82 rondes et 1312 vrais matchs entre vraies
équipes. **On ne touche pas à cette boucle.** On remplace ce qui se passe à
l'intérieur d'un match.

### 4.1 Le temps de glace est la monnaie

`POIDS_TRIO = [0,34 · 0,28 · 0,22 · 0,16]` et `POIDS_PAIRE = [0,40 · 0,34 · 0,26]`
existent déjà comme pondérations abstraites. Ils deviennent des **parts de temps
de glace réelles**.

Un match ≈ 60 minutes × 5 patineurs. Le premier trio joue 34 % des présences
d'attaquants, le quatrième 16 %. C'est ce qui rend le placement d'un joueur
décisif au lieu de cosmétique : **mettre un joueur au quatrième trio lui donne
deux fois moins de lancers qu'au premier.**

### 4.2 Combien de lancers

```
lancers_equipe = BASE_LANCERS × (pression_offensive / suppression_adverse)
```

`BASE_LANCERS` ≈ 28, **mesuré**, et stable sur 55 ans — donc c'est une vraie
constante, pas un curseur d'époque.

La **pression offensive** vient des lancers par minute de chaque joueur, pondérés
par sa part de temps de glace.

La **suppression**, elle, s'est révélée être autre chose que ce que ce paragraphe
disait dans sa première version. On pariait qu'elle viendrait du corps de
défenseurs, avec les lancers contre réels comme cible à atteindre. **Mesuré
(étape 8.3) : l'alignement ne prédit pas le volume de lancers concédés** —
corrélation −0,17, et 8 % d'écart reproduit contre 56 % de réel. La suppression
se réduit donc à la **possession** :

```
suppression_adverse = possession_adverse ^ 0,150
```

Le reste de l'écart réel entre défensives existe, mais il tient au système et à
l'entraîneur, pas aux joueurs signés. Le moteur ne le vendra pas au joueur comme
quelque chose qui s'achète. **La qualité de la brigade agit au 4.4, sur la
probabilité qu'un lancer entre, pas ici sur leur nombre.**

### 4.3 Qui tire

Chaque lancer de l'équipe est attribué à un joueur sur la glace, au prorata de
ses lancers par minute. Un franc-tireur au premier trio tire beaucoup ; le même
gars au quatrième tire deux fois moins. Aucune règle spéciale n'est nécessaire —
ça tombe tout seul du temps de glace.

### 4.4 But ou arrêt

```
P(but) = %tir_du_tireur × facteur_gardien × (1 − K × z_def_adverse)
```

Le gardien passe donc sur **chaque** lancer. Avec ~28 lancers par match, deux
points de pourcentage d'arrêts valent environ **0,6 but par match**. Le gardien
devient le levier individuel le plus lourd de l'alignement — ce qui est vrai au
hockey et faux dans le moteur actuel, où il ne pèse que 0,38 d'un terme.

Le troisième terme est la **défensive de l'équipe adverse**, et c'est ici qu'elle
agit — pas sur le volume. `z_def_adverse` est la cote défensive de l'alignement
en écart-type de sa saison, pondérée par la part de glace des unités.
**Mesuré : `K` est entre 0,029 et 0,050**, soit 3 à 5 millièmes d'arrêts par
écart-type, survivant au contrôle par l'identité du gardien (étape 8.3). Un
défenseur ne bloque donc pas des lancers dans ce moteur : il rend ceux qui
passent moins dangereux, ce qui est exactement ce que les données disent.

### 4.5 Les passes

Un but tiré, on attribue une passe principale et, avec une probabilité mesurée
sur l'époque, une passe secondaire, aux coéquipiers sur la glace au prorata de
leur propension à la passe (`a` ÷ `pt` de leur vraie saison). Un fabricant de jeu
au premier trio récolte donc des passes ; le même au quatrième en récolte moins.

**Amendement (septembre 2026) : les passes CAUSENT les buts.** Telle qu'écrite,
cette section faisait de la passe une décoration : Gretzky 1985-86 et ses 163
passes ne faisaient pas marquer Kurri d'un seul but de plus, et un tireur de
40 buts valait toujours plus qu'un passeur de 90 points — c'est l'empilement
de tireurs que `scripts/check_tireurs.mjs` mesure. Chaque lancer porte
maintenant la **création** des quatre coéquipiers sur la glace (leurs passes
par match, relatives à leur position et à leur saison : `passesRelatives`),
rapportée au **contexte** que le tireur a vraiment eu (`p.cx`, posé dans le
shard par `contexteDeCreation`, étage 2) et élevée à `BETA_CREATION` = 0,5.
Le contexte est ce qui évite de compter deux fois : le % de tir d'un joueur
contient déjà ses vrais coéquipiers. Rejoué avec eux, il marque comme dans la
vraie vie ; à côté d'un meilleur passeur, plus. L'attribution des passes après
le but ne change pas.

### 4.6 La normalisation par époque

Deux nombres par saison, tous deux tirés de l'API :

- **% de tir de la ligue** — 15,5 % en 1981-82, 10,0 % en 2012-13
- **% d'arrêts de la ligue** — le miroir du précédent

Chaque joueur est exprimé en **écart à la ligue de sa saison**, jamais en valeur
absolue. Esposito à 13,8 % en 1970-71 et Kane à 16,0 % en 2015-16 se comparent
alors correctement. `SEASON_GOAL_AVG` existe déjà et sert d'ancrage de contrôle :
la ligue simulée doit retomber sur le vrai nombre de buts de l'année.

### 4.7 Les punitions et les unités spéciales (septembre 2026)

Un match n'est pas soixante minutes à cinq contre cinq. Chaque punition mineure
donne deux minutes à l'adversaire — ou moins, s'il marque — et pendant ces deux
minutes tout change. Le moteur joue donc chaque avantage comme **un petit match
dans le match** (`jouerPlage`, js/sim.js : une tranche de vingt minutes, le match en joue trois, `jouerEnPeriodes`), avec les mêmes lancers, les
mêmes gardiens et les mêmes égalités de feuille :

```
punitions de B   ~ Poisson(occasions_époque × indiscipline_B)
pour chacune     fenêtre [t, t+2] :
                   A tire  AN_TIRS_MIN × 2 × volume de sa 1re unité, le premier but ferme la fenêtre
                   B tire  DN_TIRS_MIN × (durée), avec ses quatre de désavantage
cinq contre cinq  sur les minutes qui restent, tirs × FE_TIRS, finition × FE_QUALITE
```

**Ce qui est mesuré sur les joueurs** : qui prend les punitions (les minutes de
punition par match de chaque patineur habillé, relatives au régulier moyen de sa
saison — colonne [7] de `SEASON_LANCERS`), qui tire et qui finit en avantage (les
deux unités : trois attaquants et deux défenseurs rangés par création et
finition, 65 % du temps pour la première), qui défend en désavantage (deux
unités de quatre, rangées par cote défensive, 60/40). La qualité d'un avantage
émerge donc des joueurs : leur % de tir, leur création (comptée à moitié — leur
% de tir réel contient déjà leur vrai avantage), la cote défensive des quatre
d'en face.

**Ce qui est un repère d'époque, pas une mesure du dépôt** : le nombre
d'occasions par équipe par match (`AVANTAGES_EPOQUE` : ≈ 4 en 1970, 5,3 au
milieu des années 1980, 5,8 dans la répression de 2005-06, 3 depuis 2015), lu
dans les tables publiques de la ligue. Les shards ne portaient ni les buts en
avantage ni les occasions ; depuis `RATINGS_VERSION` 24 le build les garde
(`ppg`, `ppp`, `shg`, `shp` par patineur, bloc `an` par équipe depuis 1977-78) et
le moteur les lit quand ils sont là — unités, part d'avantage de chaque joueur,
occasions par saison — au lieu de deviner. Il faut une passe de l'Action en mode
`full` (tâche M1).

**Le piège, trouvé en mesurant** : un joueur d'avantage numérique tirait deux
fois. Son volume réel (`sh` par match) contient déjà ses tirs d'avantage ; lui
donner en plus tous ceux de l'unité faisait de Bondra 2001-02 un marqueur de 93
buts au lieu de 46, et l'erreur systématique par joueur de `check_feuilles.mjs`
montait de 20 à 36 %. Trois choses la ramènent : à forces égales un joueur
d'avantage ne garde que le reste de son volume (`PART_AN_TIRS`, 35 % pour la
première unité, 15 % pour la deuxième) ; l'avantage se répartit sur DEUX unités
et la pointe y tire plus (`PART_LANCERS_D_AN`) ; et le tireur d'avantage se tire
sur la RACINE de son volume, parce que la rondelle circule. Résultat : Selanne
2006-07 fait 44 à 47 buts pour 48 réels, Datsyuk 27 pour 27, et le reste
systématique retombe à 19 %.

**Les deux constantes réglées sur la sortie**, comme `LANCERS_BASE` et
`CIBLE_PCT_TIR` : `FE_TIRS` et `FE_QUALITE` ramènent le cinq contre cinq de ce
que les unités spéciales ajoutent, pour que `LIGUES=5 node
scripts/check_feuilles.mjs` retombe sur 28,5 lancers et 3,1 buts par équipe par
match, avec un but sur quatre en avantage numérique — et, depuis que les shards
portent les buts en avantage réels, `AN_QUALITE` se règle sur la part des buts
d'avantage des mêmes joueurs, simulée contre réelle (25,8 % contre 25,8 %). Le +/- ne compte pas les
buts en avantage (règle de la ligue), il compte ceux en désavantage. La feuille
porte les punitions (`punitions`), chaque lancer porte sa situation (`mode`),
et chaque but en avantage ou en désavantage est marqué (`an`, `dn`) : le
sommaire et le direct des séries le disent.

### 4.8 Les gestes que la ligue ne comptait pas (octobre 2026)

JP : *inférer plus de données avec ce qui existe, des trucs qu'on a pas de 1970, ça permettrait d'avoir un moteur plus complet et réaliste* ; puis *fait tout ce que tu peux qui est logique et mathématiquement acceptable*.

**Le principe.** Une stat qui n'existe qu'à partir de 2005-06 ne peut pas donner aux modernes un levier que 1975 n'a pas (§ 5.4, l'invariant d'équité entre époques). Elle n'entre donc dans le moteur que si on peut l'estimer avant sa collecte, et seulement là où un canal existe déjà. Trois gestes y entrent, un reste dehors.

**Le temps de glace** (1997-98+) est inféré avant (`glaceInferee`, js/ratings.js ; docs/decisions.md, 31 oct.) : R² 0,80 chez les avants, 0,67 chez les défenseurs en retenue vers le passé. Il fait les zones, la mesure défensive et les rôles (la référence des rôles, `js/roles_ref.js`, le porte maintenant pour toutes les saisons), jamais la valeur.

**Les mises en échec** (2005-06+), **les tirs bloqués** (2005-06+) et **les punitions tirées** (2009-10+) s'estiment moins bien : le rang de qui fait le geste, oui (corrélation de rang 0,53 à 0,65 en retenue, `scripts/inferer_gestes.mjs`), la valeur par match, non (R² 0,2 à 0,45). Ils entrent donc comme des POIDS — qui frappe, qui bloque, qui attire la punition — en écart réduit dans la saison (`zGeste`, js/sim.js : la mesure quand elle existe, sinon une droite sur dix traits de toutes les époques), jamais comme une statistique affichée : la fiche ne montre que ce que la ligue a compté.

- *Les mises en échec.* Le canal existait (`coupsDe`, les coups marquants, la frappe qui blesse) ; avant 2005, la carrure seule rangeait qui frappe à 0,45 ; l'estimation, à 0,54 et 0,59.
- *Les tirs bloqués.* Le § 4.4 tient : un défenseur ne fait pas baisser les lancers contre, il les rend moins dangereux. Mais la feuille compte maintenant ses blocs : pour chaque lancer au but, `BLOCS_PAR_TIR` (0,5) tentatives bloquées en moyenne, créditées à un patineur de la présence qui défend selon son geste (`blocsDe`, un défenseur ×2,7). La ligue réelle : 0,49 à 0,56 bloc par tir contre, 14 à 16 par club et par match, 64 % aux défenseurs ; jouée : 15,0 et 65 %. Le volume de lancers ne bouge pas ; ce qui bouge : un défi (« Le bouclier », js/arcs.js), l'onglet Joueurs, et la blessure — un bloc monte le risque du bloqueur de 25 %, ramené au patineur moyen (`BLESSURE_BLOC`), trois blocs et plus le soir même, c'est le pied. La ligue garde ses matchs-hommes perdus ; c'est qui se blesse qui change.
- *Les punitions tirées.* Une punition a deux bouts : celui qui la prend (l'indiscipline de l'alignement, § 4.7) et celui qui l'attire. Mesuré sur 494 clubs de 2010-11 à 2025-26 : le geste moyen de l'alignement, pondéré par le temps de glace, explique les occasions d'avantage numérique réelles du club à 0,72 de corrélation, pente 0,29 en logarithme (`K_TIRAGE`). Le nombre de punitions que l'adversaire prend est donc multiplié par `exp(K_TIRAGE × (geste moyen − TIRAGE_CENTRE))`, borné de 0,8 à 1,25 ; `TIRAGE_CENTRE` est le geste moyen des vrais alignements (les bons joueurs attirent plus et jouent plus), pour que la ligue ne bouge pas. La feuille nomme qui l'a tirée (`tiree`), et le direct le dit.

**Ce qui reste dehors, et pourquoi.** Les vols et les revirements (2005-06+) s'estiment aussi bien (rang 0,72 chez les avants) mais n'ont pas de canal : la possession se lit au club, et un revirement par joueur serait une mécanique neuve. Mesuré en V25 A3 (`check_suppression`, la dernière partie) : bien estimés ou pas, ils ne disent rien de la défensive — le canal par joueur (vols moins revirements par 60, pondérés par la glace, par poste), ajusté sur 2005-2012, corrèle à 0,06 au plus avec le % d'arrêts du club en retenue sur 2013-2025, et n'enlève rien à l'erreur du club seul ni à celle du club et de son gardien. Les mises au jeu (§ 5.4, parties en 1.0) et le type de tir ne changent rien de mesurable. Les départs de qualité d'un gardien se comptent dans les feuilles jouées (`compterFeuilles`, `dq` : son % d'arrêts du soir au moins celui de sa ligue, ou deux buts au plus à vingt millièmes près), sans donnée neuve.

**Ce que la feuille compte en plus** (le même soir, JP : *fait tout ce que tu peux*). Les minutes de chacun (`minutes`, par clé de joueur) : le moteur n'a jamais joué le temps, il l'attribue (§ 4.1), donc les minutes d'un patineur sont la somme de ses unités — sa part des présences à cinq contre cinq, en avantage, en désavantage — sur les minutes que chaque situation a duré ; un club de dix-huit fait 300 minutes moins celles où il tue une punition. Les points en avantage et en désavantage par joueur (chaque but porte déjà `an` et `dn`), le but gagnant comme la LNH le compte (celui du vainqueur qui dépasse d'un le total du perdant ; en prolongation après soixante minutes ; aucun après des tirs de barrage), les mises en échec reçues, les bagarres gagnées et perdues, les départs de qualité d'un gardien. Les tireurs qui ont déjoué le gardien en tirs de barrage sont nommés au direct, tirés à leur finition, crédités de rien, comme à la LNH. Tout ça vit dans `compterFeuilles` et se lit à l'onglet Joueurs (TG, MÉ, BL, DQ) et à la fiche (TG/M, PTS AN, PTS DN, BG, MÉ, BL, BAGARRES).

**Ce qui le tient.** `scripts/inferer_gestes.mjs` (l'estimation, en retenue vers le passé, mieux que le repli d'avant, les coefficients du jeu à jour), `scripts/check_gestes.mjs` dans `tout.mjs` (les blocs par match et leur part aux défenseurs, chaque bloc et chaque punition tirée crédités à un habillé du bon club, les facteurs de tirage autour de 1, le compte des feuilles, les minutes d'un club plein à 300 moins ses punitions tuées, un but gagnant par match sans tirs de barrage, les matchs-hommes perdus, l'estimation finie partout), `check_feuilles` (les égalités tiennent, les punitions par match restent dans l'époque).

---

## 5. Ce qui rend les choix intéressants

C'est la vraie question. Un moteur plus fin ne vaut rien s'il ne récompense pas
des décisions. Chaque levier ci-dessous existe **parce que** le modèle par lancers
le rend mordant.

### 5.1 Où tu places un joueur devient un vrai choix

Le temps de glace étant la monnaie, mettre une vedette au quatrième trio lui coupe
la moitié de ses lancers. Le malus de zone (déjà en place, `ZONE_PEN_SOUS`) punit
déjà le gaspillage ; le moteur par événements le rend **visible dans la feuille de
match** — le gars a 22 buts au lieu de 40, et tu le vois.

### 5.2 Le gardien devient un pari majeur

Il touche chaque lancer. Et **mesuré** : les salaires de gardiens ont des aubaines
énormes selon les époques. Investir 6 M$ dans un gardien ou 6 M$ dans un
attaquant de premier trio devient une vraie question, avec des conséquences
différentes selon le reste de ton alignement.

### 5.3 La profondeur cesse d'être décorative

Le quatrième trio joue 16 % des minutes. Un quatrième trio faible encaisse des
lancers pendant treize minutes par match, tous les soirs. Empiler des vedettes en
haut en négligeant le bas devient une stratégie **avec un coût mesurable**, pas
une punition abstraite.

Et le coût n'est pas celui qu'on annonçait ici. Ce n'est pas que le quatrième
trio *encaisse plus de lancers* — mesuré, il n'en encaisse pas plus. C'est que
les lancers encaissés pendant ses présences entrent plus souvent. Même treize
minutes, plus dangereuses.

### 5.4 Les traits, rares et ciblés

Chacun touche **un** type d'événement, jamais une cote globale. Trois étages,
du plus solide au plus discutable :

- **Factuels**, tirés de l'API, couverture complète : bagarreur (pénalités
  majeures, disponibles depuis 1970-71), tueur de punitions (points en
  désavantage), quart-arrière en avantage, homme de fer (matchs joués),
  spécialiste des mises au jeu (1997-98+), cogneur (2005-06+).
- **Votés**, populations complètes et publiques : Selke, Norris, Vezina, Conn
  Smythe, équipes d'étoiles. `data/trophees.js` est déjà dans le dépôt.
- **Curatés**, un fichier JSON édité à la main, deux cents joueurs légendaires.
  La règle qui le garde honnête : on n'y met que ce qu'un amateur affirmerait
  sans hésiter.

Un trait est **rare par construction**. Ne pas en avoir veut dire « rien de
particulier », ce qui est vrai et n'invente rien — contrairement à une cote, qui
doit exister pour les 33 141 joueurs et ment donc quand elle est inconnue.

### 5.5 Les séries redeviennent incertaines

**Mesuré, et c'est le trou le plus béant du jeu actuel :** une équipe de niveau 80
gagne la Coupe **99 % du temps**, et une équipe de niveau 90 ou plus la gagne
**toujours**. L'objectif déclaré du jeu est plus facile que le 82-0 qu'on
protégeait.

La cause est dans `playSeries`, qui appelle `playGame(A, B, g, false)` : avec
`track = false`, tout le bloc `if (track)` est sauté, donc **aucune blessure**,
aucune usure, aucune rotation de gardien sur quatre rondes. Les séries sont
l'expression pure de la qualité, et un 4 de 7 amplifie l'écart au lieu de
l'égaliser.

Le moteur par lancers donne la variance naturellement :

- un **gardien chaud** est un tirage de % d'arrêts par série, pas un bonus inventé
- les **blessures** s'activent en séries comme en saison
- l'**usure** s'accumule sur quatre rondes

**Fait, septembre 2026 :** l'usure s'accumule vraiment sur quatre rondes. Tous
les matchs de séries sont éreintants, la finition de chaque équipe suit l'écart
de robustesse entre les deux clubs (`K_ROB`, js/sim.js) et l'intensité monte de
`ROB_SERIES` par ronde. Un bâti robuste fait une saison moyenne et soulève la
Coupe aussi souvent que l'empilement de valeur (`check_builds.mjs`).

**Changé, 31 déc. 2026 :** `K_ROB` passe de 0,07 à 0,007 (JP, sur carte : *proche de la vraie LNH*). La Robustesse
faisait 43 % de l'effet des avants sur la différence de buts de 324 clubs simulés, contre 2 % chez les vrais ; elle en
fait 12 %. Un écart-type vaut 0,2 % de finition un soir ordinaire, 0,7 % un soir éreintant. Les chiffres des deux
paragraphes voisins sont ceux d'avant.

**Fait, 1.0 (le dur de quatrième trio) :** JP : *on ne distingue pas bien les
joueurs selon position ; un excellent bagarreur de quatrième trio devrait être
impactant*. Mesuré : trois soirs sur quatre, la robustesse ne pesait rien
(intensité 0), et un bagarreur n'était qu'un coût de punitions. Deux canaux
existants, deux constantes (`js/sim.js`, sous `K_ROB`) : les soirs ordinaires
pèsent `ROB_ORDINAIRE` (0,35) de l'intensité d'un soir éreintant, donc un
écart-type de robustesse vaut 2,5 % de finition chaque soir au lieu de rien ;
et la DISSUASION — la robustesse d'alignement réduit les blessures de l'équipe
de 1 − e^(−`DISSUASION`) = 18 % par écart-type. `check_builds.mjs` (2 essais,
solo) : ROBUSTE 55,5 → 60,5 V, DÉF+ROB 60,5 → 65,5, VALEUR 67 inchangé, et le
« pur r » (des bagarreurs à 99 pour 19 M$) reste à 20 V : pas d'exploit.
`check_monotonie` : monotone, 25,6 / 51,4. À l'écran, le chiffre clé suit le
rôle (`chiffreCle`, js/game.js) : un bagarreur lit ses punitions, un checker
ses mises en échec par match, un défensif ses tirs bloqués.

**Fait, 1.0 (la maîtrise des rôles, les coups, les jambes en continu) :** JP :
*chaque type de joueur devrait avoir un impact quand maîtrisé et changer
comment les matchs se jouent ; ajouter des stats de robustesse au sim avec
perte d'énergie des joueurs frappés ; des niveaux de fatigue, pas de cap à 90*.
Trois chantiers dans `js/sim.js`, sous `MAITRISE_LIGUE` et `ENERGIE_REF` :

- **La maîtrise** d'un rôle (0 à « bon », 1 à « élite »), centrée sur la
  moyenne des 29 000 réguliers (`MAITRISE_LIGUE`, mesurée) pour que la ligue
  ne bouge pas. Un canal par rôle, celui que ses stats ne portent pas :
  checker, two-way, défensif, physique ÉTOUFFENT la qualité des lancers
  adverses pendant leurs présences (`EFFET_ROLE` 16 / 8 % au Platine, par
  joueur, bornés à la moitié par unité) ; le bagarreur INTIMIDE le trio en face (12 %) ; le power forward
  tient DEVANT LE FILET (finition des coéquipiers +8 %) ; le plombier garde
  ses JAMBES (`EFFET_ROLE.energie` = 0,6 au Platine : −15 % Bronze, −30 %
  Argent, −45 % Or, −60 % Platine) ; le sniper TIRE EN AVANTAGE NUMÉRIQUE (jusqu'à ×2 dans le choix
  du tireur) ; le défenseur offensif lance DE LA POINTE (volume +5 %) ;
  passeur et manieur créent, déjà lu dans `passesRel`.
- **Les coups coûtent des jambes** (`encaisserCoups`) : les mises en échec
  d'une unité (`ht` par match, estimées de `r` avant 2005-06, portées par
  l'agressivité) tombent sur les unités adverses qu'elle croise (les poids
  de l'appariement, 60 % sur les trios, 40 % sur les paires) ; chaque coup
  reçu coûte `COUP_JAMBES` (1,2) à un joueur moyen, la moitié à un costaud,
  une fois et demie à un léger (`COUP_ABSORBE`). Après le match, comme
  l'usure. Mesuré (12 vraies équipes, 82 matchs) : 16 à 29 coups par match
  par club, les jambes du matin passent de 95,9 à 94,5 en moyenne, le plus
  frappé à 88-91 ; à 2 le 1er trio par défaut passait sous 90 au matin
  (89,5), la borne de calibration — d'où 1,5, puis 1,2 quand les coups
  marquants (ci-dessous) ont pris leur part.
- **Le jeu physique en événements** (`tirerPhysique`, `journal.physique`,
  1.0). JP : *tu devrais pouvoir pilonner ou être pilonné ; je veux des
  batailles et du chamaillage aussi, tout ce qui arrive dans un vrai match
  et ajoute du drama*. Trois événements, tirés par `hasard()` avant les
  lancers, datés sur la feuille, racontés au direct (`js/direct.js`, les
  banques `PHRASE_COUP`, `PHRASE_BAGARRE`, `PHRASE_MELEE` de
  `js/commentaire.js`) et au sommaire (`js/bilan.js`) :
  - le COUP MARQUANT — `COUP_MARQUANT_PART` (12 %) des coups attendus d'un
    club, le frappeur pesé par ses mises en échec et son physique, la cible
    tirée sur une unité adverse ; elle perd `COUP_MARQUANT_JAMBES` (2)
    sur-le-champ et se blesse `BLESSURE_SONNE` (×1,5) ce soir ;
  - la BAGARRE — `BAGARRE_PAR_PIM` (0,55) par punition de ligue de l'époque
    (une par match en 1987, une sur trois en 2023), montée quand les deux
    clubs ont un vrai bagarreur et quand les lignes jouent rentre-dedans ;
    chaque club envoie son bagarreur (le score du rôle au cube), le duel se
    joue au rôle, au physique, au gabarit et à un `gauss()` ; cinq minutes
    chacun HORS DE LEURS UNITÉS (`auCachot` filtre la glace et le tireur
    dans `jouerCote`), le vainqueur donne `ELAN_BAGARRE` (×1,06) à la
    finition de son club pendant `ELAN_DUREE` (10 min), le perdant
    `ELAN_BAGARRE_PERDU` (×0,94 : symétrique, la ligue ne bouge pas), le
    battu se blesse `BLESSURE_BAGARRE_PERDUE` (×3) ce soir ;
  - la MÊLÉE — `MELEE_BASE` (0,5) par match, deux minutes qui s'annulent à un
    costaud de chaque bord ; du drama, des minutes de punition, rien de plus.
  Mesuré (DET 2021-22 dans une ligue de 12 vraies équipes) : 4,0 coups
  marquants, 0,37 bagarre, 0,30 mêlée par match, 33 mises en échec ; les
  minutes vont à la feuille (`compterFeuilles`) et le direct compte les
  mises en échec dans ses statistiques.
- **Plus de zone morte** : `facteurEnergie` = 1 − 0,5 % × (94 − jambes), en
  continu, centré sur `ENERGIE_REF` (les jambes d'une ligne ordinaire au
  matin) ; un joueur frais gagne jusqu'à +3 %, un joueur usé perd tout de
  suite ; les niveaux `NIVEAUX_JAMBES` (Frais 95, Correct 85, Lourd 70,
  Vidé) se lisent dans la case et derrière le banc.

Mesuré après : `check_feuilles` 28,6 lancers, 3,01 buts (inchangé) ;
`check_monotonie` monotone, 27,3 / 53,5 ; `check_jambes` 11/11 (1er trio
par défaut 90,3, poussé 81,1) ; `check_situations`, `check_gros`,
`check_graine` verts ; `check_builds` (2 essais, bruit ±4) VALEUR 67,5,
DÉFENSIF 67, ROBUSTE 58,5, « pur r » 23,5.

**À mesurer** : quelle amplitude de tirage ramène une équipe forte de 99 % à
quelque chose comme 40 à 60 % de chances de Coupe. Mon test préliminaire dit que
la variance seule ne suffit pas — la vraie cause est que l'alignement du joueur
domine tout le champ. Le malus de zone vient de refermer une bonne partie de cet
écart (l'optimum atteignable est passé de 83,8 à 69,3, contre 68,0 pour la
meilleure équipe de l'histoire), donc il faut **remesurer les chances de Coupe
après la refonte** avant de toucher à la variance.

---

## 6. Les invariants — ce qui ne doit jamais casser

Ces quatre règles ont chacune été apprises en la brisant, cette session.

1. **Monotonie.** Améliorer ses joueurs ne doit jamais rendre l'équipe pire.
   `node scripts/check_monotonie.mjs`, sur de vraies équipes, doit rester monotone
   sur les dix déciles. Un malus forfaitaire sur un seuil absolu viole cette règle
   — mesuré : `70 → 55-25` mais `80 → 43-38`.
2. **Équité entre époques.** Aucune saison ne doit être un raccourci. La
   corrélation force/classement de `check_ratings.mjs` doit rester autour de 0,80,
   et le nombre de buts simulés de chaque saison doit retomber sur son
   `SEASON_GOAL_AVG` réel.
3. **Plafond réaliste.** `node scripts/mock_zones.mjs` : le meilleur alignement
   légal doit rester près de 68,0, l'indice de la meilleure équipe de l'histoire.
4. **Un seul endroit par formule.** Les maquettes importent `CAP`, `ZONE_PEN_*`,
   `ZONE_THRESHOLDS` et `LINE_ZONES` au lieu de les recopier. Toute nouvelle
   constante suit la même règle.

---

## 7. Le plan de vérification

La refonte se juge sur des nombres, pas sur une impression. Dans l'ordre :

| Test | Cible | Mesuré |
|---|---|---|
| Buts de la ligue par match | ≈ 3,1, la référence moderne | **3,06 à 3,11** ✓ |
| Lancers par équipe par match | ≈ 28,5 | **28,2 à 28,5** ✓ |
| Cohérence de la feuille de match | les quatre égalités, sur 1312 matchs | **aucun écart** ✓ |
| Totaux des joueurs sur 82 matchs | ≈ leurs vrais totaux | biais −15 %, erreur 34 % dont 26 de bruit ⚠ |
| `check_monotonie.mjs` | monotone, dix déciles sur dix | **10/10, et colle au réel** ✓ |
| `check_ratings.mjs` | corrélation ≈ 0,80 | **0,804** ✓ |
| Plafond du jeu | près du sommet historique, pas au-dessus | **65,3 V contre 65,0** ✓ |
| Chances de Coupe | plus 100 %, et un vrai pari | **58 % au plafond, 63 % à MTL 76-77**, sur 24 ligues ✓ |
| Rareté des traits | assez rare pour vouloir dire quelque chose | **9,8 % des joueurs-saisons** ✓ |
| `smoke.mjs` à 390 px | 0 erreur console | **0** ✓ |

Le contrôle de cohérence des feuilles de match est devenu un test permanent,
`scripts/check_feuilles.mjs` : c'est lui qui attrape les erreurs d'attribution
que l'œil ne voit pas. Il en a déjà trouvé deux que rien d'autre n'aurait
signalées — une unité entièrement blessée produisait un but sans marqueur, et
une équipe dont les deux gardiens étaient blessés recevait des lancers que
personne ne pouvait créditer. Une centaine de lancers par saison disparaissaient
ainsi de la comptabilité, sans que le pointage ait l'air faux.

---

## 8. L'ordre de bataille

1. **Ajouter `sh`, `s%`, `sa`, `a1`, `a2` aux shards.** Étage 1, donc un `full`
   par l'Action. Bloquant pour tout le reste, et petit. Ne casse rien en attendant :
   les champs sont simplement ignorés par le moteur actuel.
2. **Maquette hors ligne du moteur** — `scripts/mock_moteur.mjs`. **Fait.**
   Résultat sur 124 équipes-saisons de six époques :

   | | biais | erreur moyenne par équipe |
   |---|---|---|
   | lancers d'équipe | −0,2 % | 1,8 % |
   | buts d'équipe | −2,7 % | 6,4 % |
   | % d'arrêts | −2,9 millièmes | 3,7 |
   | cohérence des feuilles de match | **aucune incohérence** | |

   **Le modèle tient.** Les trois égalités se ferment sur chaque match, pas à la
   fin, et le volume de lancers est reproduit presque exactement. Le résidu de
   2,7 % sur les buts vient de ce que seuls 18 patineurs tirent alors qu'une
   vraie équipe en aligne davantage, et de l'absence d'avantage numérique.
3. **Calibrer la suppression de lancers** contre les lancers contre réels.
   **Fait — et la réponse n'est pas celle que ce document attendait.**
   `scripts/check_suppression.mjs`, sur les 1392 équipes-saisons.

   La section 4.2 pariait que la brigade défensive ferait baisser le *volume*
   de lancers concédés. **Mesuré, elle ne le fait pas** : la cote défensive de
   l'alignement corrèle à **−0,17** avec les lancers contre, et le modèle
   complet — possession, brigade, quatre trios — n'en reproduit que 8 % d'écart
   entre la meilleure et la pire défensive, là où le réel en montre 56 %.
   L'alignement n'explique pratiquement pas qui concède des lancers.

   Le signal, lui, est ailleurs. La même cote défensive corrèle à **+0,45** avec
   le pourcentage d'arrêts de l'équipe et à **−0,45** avec ses buts alloués :

   | signal de l'alignement | lancers contre | % d'arrêts | buts contre |
   |---|---|---|---|
   | possession | −0,19 | +0,25 | −0,30 |
   | brigade défensive (cote `d`) | −0,17 | **+0,45** | −0,43 |
   | quatre trios (cote `d`) | −0,18 | **+0,45** | −0,45 |
   | +/- de l'équipe | −0,23 | +0,59 | −0,58 |

   **Conséquence de design, et elle est nette : la défensive passe par la
   qualité des lancers, pas par leur nombre.** Une bonne brigade ne réduit pas
   le volume de rondelles dirigées vers son filet ; elle réduit la probabilité
   que chacune entre. C'est cohérent avec ce que le hockey mesuré dit depuis
   quinze ans, et ça tombe bien : la primitive du moteur est justement le
   lancer, donc le curseur se pose exactement là où l'événement se résout.

   **La circularité a été testée, pas supposée.** La cote `d` est bâtie sur le
   +/-, qui dépend des buts que *son* gardien a alloués : un bon gardien gonfle
   la cote défensive de tout son vestiaire, et la corrélation de 0,45
   apparaîtrait même si personne ne défendait. Deux indices que le doute était
   fondé — la brigade (0,450) et les quatre trios (0,452) prédisent le % d'arrêts
   *exactement* aussi bien, alors qu'un vrai signal défensif devrait pencher du
   côté des défenseurs. Le test qui tranche : **le même gardien, d'une saison à
   l'autre**, comparé à sa propre moyenne de carrière corrigée de l'époque, sur
   312 gardiens à trois saisons et plus. Le signal survit à **+0,23**. Il est
   donc réel, et à peu près moitié moins fort que la corrélation brute.

   Les deux constantes que le moteur portera :

   ```
   VOLUME    lancers = base × possession^0,150
             la brigade n'y entre pas : 0,3 % par écart-type

   QUALITÉ   P(but) = %tir_du_tireur × facteur_gardien × (1 − K × z_def_adverse)
             K entre 0,029 et 0,050
   ```

   `K` est encadré plutôt que fixé, et les deux bornes sont des mesures, pas des
   marges de sécurité : la borne basse (2,9 millièmes d'arrêts par écart-type)
   vient du test contrôlé par gardien, qui efface au passage l'équipe qui suit
   son gardien d'un club à l'autre, donc elle sous-estime ; la borne haute
   (5,0 millièmes) ne contrôle rien, donc elle contient le gardien qui gonfle
   son vestiaire. Le vrai chiffre est entre les deux, et c'est l'étape 5 qui
   choisira où, sur le seul critère qui compte : la monotonie et le réalisme du
   plafond.

   **Ce que ça change pour le joueur.** Signer une brigade défensive reste
   payant, mais ça ne se voit pas dans les lancers concédés — ça se voit dans le
   pourcentage d'arrêts de ton gardien. Un écart-type d'alignement défensif vaut
   de 3 à 5 millièmes d'arrêts, soit environ 0,08 à 0,14 but par match. Sur 82
   matchs, entre 7 et 12 buts. Et l'effet est **multiplicatif avec le gardien** :
   la même brigade rapporte davantage devant un gardien qui voit beaucoup de
   rondelles.

   **Un piège de mesure de plus, et il est gros.** Écarter les joueurs échangés,
   comme le fait la maquette du moteur, est catastrophique ici : retirer un
   *gardien* échangé retire d'un coup tous les lancers contre de son équipe, et
   l'écart entre la meilleure et la pire défensive explose à **185 %** au lieu
   des 56 % réels. Ce script répartit donc les totaux d'un joueur également
   entre ses `k` équipes — faux dans le détail, sans biais systématique, et
   chaque équipe reste complète.

   **Trois pièges de mesure, trouvés en bâtissant la maquette.** Chacun donnait
   un écart qu'on aurait pris pour un défaut du modèle :

   - **Les joueurs échangés sont comptés deux fois.** Un `x:1` porte ses totaux
     de saison complète dans *chaque* équipe. Sommer par équipe gonfle les
     lancers de **43 % en 1995-96** et de 14,5 % en 2023-24. Les écarter des
     deux côtés fausse en sens inverse, parce que les patineurs sont échangés
     souvent et les gardiens presque jamais : l'identité de ligue (lancers pour
     = lancers contre) donne le facteur de correction.
   - **Un nombre impair d'équipes.** Une équipe chôme à chaque ronde, donc
     chacune joue moins de 82 matchs : **−3,1 % de volume à 29 équipes**, −0,2 %
     à 32. Il faut proratiser sur les matchs réellement joués.
   - **Ne faire jouer que les partants.** Un partant arrête **4,7 à 7,1
     millièmes** de mieux que la moyenne de sa ligue, parce que les auxiliaires
     la tirent vers le bas. Sous-produisait les buts de 4 %.
4. **Refondre `playGame`. Fait.** `simulateLeague`, `playSeries` et l'interface
   n'ont pas bougé : seul le contenu d'un match a changé. Les quatre égalités
   se ferment sur les 1312 matchs d'une ligue (`check_feuilles.mjs`), et les
   repères d'époque retombent sur le réel — 28,4 lancers et 3,1 buts par
   équipe par match.

   **Deux choses ont dû être mesurées avant que le moteur tienne debout.**

   - **Normaliser sur l'ÉQUIPE moyenne, pas sur le joueur moyen.** Un
     alignement retient les 18 meilleurs patineurs d'un club et son gardien
     numéro un : mesuré, ils tirent **27 % de plus** que le régulier moyen de
     la ligue, finissent 2 % mieux et arrêtent 10 % de plus. Normaliser sur le
     joueur moyen mettait l'équipe médiane à **60 victoires**. D'où `REF`, les
     quatre nombres de `check_neutre.mjs` ; tout le moteur s'exprime en écart
     à eux, si bien qu'un match entre deux équipes de référence produit
     exactement `LANCERS_BASE` lancers.
   - **Un banc synthétique ne peut plus servir de calibration.** L'ancienne
     table alignait 23 joueurs inventés `{o:r, d:r, …}`. Le moteur se nourrit
     des vraies statistiques, que ces joueurs n'ont pas : ils jouaient comme
     23 rappels de la ligue mineure quelle que soit leur cote. La table tire
     maintenant de vrais joueurs-saisons du calibre voulu.

   Résultat sur `check_monotonie.mjs`, le test qui fait autorité — les
   victoires simulées suivent maintenant le réel décile par décile :

   | décile | simulé | réel |
   |---|---|---|
   | 1 | 28,6 | 27,1 |
   | 5 | 42,0 | 43,2 |
   | 10 | 52,1 | 56,2 |

   **Ce qui reste en travers.** Les totaux individuels ont un biais de −15 % et
   une erreur moyenne de 34 % par joueur. Mesuré, 26 points de cette erreur
   sont du **bruit de tirage irréductible** — une saison de 82 matchs est un
   tirage, et un marqueur de 30 buts a un écart-type de 18 % même si le moteur
   est parfait. Reste ~22 % de systématique, qui vient de la place : le moteur
   décide de l'utilisation d'un joueur par son rang dans l'alignement, pas par
   son vrai temps de glace. Le biais de −15 %, lui, est correct plutôt que
   fautif — dix-huit joueurs qui gardaient chacun son vrai volume de tirs
   dépasseraient les 29 lancers d'équipe. On ne peut pas aligner dix-huit
   premiers trios et les faire tous tirer autant.
5. **Refaire la calibration. Fait.** Table par palier et repères du plafond
   remis à jour dans `CLAUDE.md`. `SYN_ECHELLE` est la seule constante libre du
   moteur ; réglée à 50, le meilleur alignement légal atteint 63,5 victoires
   contre 62,7 au Canadien de 1976-77 — la parité avec le sommet historique,
   qui est exactement la cible.
6. **Remesurer les chances de Coupe. Fait, et le trou est bouché.** Le meilleur
   alignement légal la gagne **40 %** du temps, le Canadien de 1976-77 **60 %**
   (40 ligues chacun, `check_plafond.mjs`). L'ancien moteur la donnait à 99 %
   dès le niveau 80. Deux causes, et aucune n'a demandé de variance inventée :
   les blessures et l'usure s'appliquent maintenant **aussi en séries**, et le
   malus de zone empêche l'alignement du joueur de dominer tout le champ.

   **Attention au bruit sur cette mesure-là.** Une Coupe est un événement
   composé de quatre séries : à 6 ligues j'ai lu 33 %, à 16 ligues 38 %, à 16
   autres 75 %. Il faut au moins 40 ligues pour que le chiffre veuille dire
   quelque chose, et il reste à ±8 points. Ne conclus rien d'un `ESSAIS=6`.
7. **Les traits. Fait**, et la règle qui les gouverne s'est révélée plus
   tranchante que la section 5.4 ne l'annonçait : **un trait n'existe que là
   où le sommaire est aveugle.**

   La section 5.4 proposait trois étages, en commençant par les traits
   « factuels » tirés de l'API — bagarreur, homme de fer, spécialiste des
   mises au jeu, cogneur. À l'implémentation, aucun ne survit :

   - **Homme de fer** recompte `gpShare`, que `injuryChance` lit déjà. Un
     joueur à 82 matchs a déjà la probabilité de blessure la plus basse du
     moteur. Le trait n'ajoute rien.
   - **Spécialiste des mises au jeu** (1997-98+) et **cogneur** (2005-06+)
     n'existent pas avant leur saison de collecte. Les accorder, c'est donner
     aux modernes un levier que 1975 ne peut pas avoir — l'invariant d'équité
     entre époques dit non.
   - **Bagarreur** se lit dans `pim`, déjà dans la cote de robustesse.

   Restent les **votés**, et ils sont exactement ce qui manque : le sommaire
   ne dit pas qui défendait vraiment, quel gardien tenait vraiment son
   équipe, qui se transformait en avril. Quatre traits, un type d'événement
   chacun, tous depuis `data/trophees.js` :

   | trait | effet | quand |
   |---|---|---|
   | Selke | moins de buts alloués pendant ses présences | toujours |
   | Norris | idem, pour un défenseur | toujours |
   | Vezina | facteur sur chaque lancer qu'il voit | toujours |
   | Conn Smythe | bonus offensif, ou un gardien plus dur à battre | **séries seulement** |

   **Un trait appartient au joueur, pas à sa case.** Il rend partout dans
   l'alignement : un lauréat du Selke au quatrième trio défend aussi bien
   qu'au premier. C'est le malus de zone qui punit de mal placer quelqu'un, et
   il le fait déjà — le faire porter deux fois reviendrait à dire qu'un Selke
   oublie comment défendre quand on l'écrit sur la troisième ligne de la
   feuille. Seule condition : être **habillé**, un réserviste regarde le
   match. `check_traits.mjs` le vérifie en inversant l'ordre de l'alignement :
   le facteur doit être identique au dix-millième.

   **Mesuré** (`scripts/check_traits.mjs`) : **1,02 %** des 36 820
   joueurs-saisons portent un trait, aucune saison n'en est dépourvue, et une
   vraie équipe qui en porte trois ou quatre alloue **10,4 buts de moins** et
   gagne 1,3 match de plus que la même équipe rejouée sans. Visible, jamais
   décisif à soi seul.

   **Une structure a dû changer pour que les traits aient où mordre : la
   défense se joue maintenant présence par présence.** Le moteur tirait la
   qualité défensive de la MOYENNE d'équipe, si bien qu'un quatrième trio
   poreux ne coûtait rien pendant ses propres treize minutes, et qu'un Selke
   ne défendait pas plus quand il était sur la glace. L'unité défensive
   adverse est désormais tirée à chaque lancer, au prorata de son temps de
   glace **seul** — une unité ne défend pas plus souvent parce qu'elle
   attaque plus. Le −1 du +/- va donc aux joueurs qui étaient vraiment là.
   Les traits, eux, ne passent pas par ce canal : ils sont attachés au joueur
   et pèsent sur tout le match.

   **Et l'entraîneur apparie, et les cinq changent à la volée.** Tirer les
   unités à la présence seule laissait le quatrième trio défendre contre le
   premier trio adverse aussi souvent que contre le quatrième, et créditait
   toujours les cinq de la case : un quatrième trio entier à −28, −28, −26,
   deux paires à +32 et +32, l'écart du 1er au 4e trio à 31,5 buts contre
   11,2 dans la vraie ligue (`scripts/check_pm.mjs`). Trois choses depuis.
   L'unité qui défend se tire à la présence pondérée par la proximité de rang
   avec le trio qui attaque (`APPARIEMENT` 2,5) ; la paire qui accompagne le
   trio qui tire, de même (`APPARIEMENT_PROPRE` 5,0 : la première paire joue
   avec le premier trio) ; et au moment d'un but, chacun des cinq nominaux de
   chaque côté est remplacé, à 40 % (`P_MELANGE`), par un coéquipier d'une
   autre unité tiré à la présence — il venait de sauter sur la glace, ou de
   la quitter. Le mélange ne touche que le +/- ; l'appariement, lui, change
   ce qui est joué, et c'est mesuré : la monotonie se rapproche du réel
   (27,1 / 42,7 / 54,8), les repères d'époque ne bougent pas. Après : écart
   du 1er au 4e trio 12,2 contre 10,3, coéquipiers d'unité à 9,3 buts l'un de
   l'autre contre 11,9.
   Depuis le 25 nov. 2026, un match que le moteur ne suit pas joueur par
   joueur (les séries, un gros match, la saison du Rogue) note aussi qui
   était sur la glace à chaque but, par les mêmes tirages, mais d'un hasard
   à part semé sur l'instant du but : sa feuille dit le +/- de chacun, et le
   match ne tire pas un dé de plus (la même run au but près, mesurée).

   **Pourquoi les traits agissent en propre et non par la cote `d`.**
   `K_DEFENSE` est mesuré à 0,04 par écart-type, donc un point de cote
   défensive vaut moins d'un pour cent de probabilité de but : un Selke qui
   passerait par sa cote sauverait un but par saison. C'est précisément
   l'aveu du sommaire — le +/- ne voit pas ce que le vote voit.

   **Deux limites d'époque, assumées.** Le Selke naît en 1977-78 : sept
   saisons n'ont aucun attaquant défensif décoré, et le vote n'ayant pas eu
   lieu, rien ne peut le corriger. Et le Vezina d'avant 1981-82 n'était pas un
   vote — il allait aux gardiens du club ayant alloué le moins de buts, ce qui
   récompense la brigade autant que le gardien, et le moteur mesure déjà cette
   brigade. Ces onze saisons sont écartées du trait.

   **L'étage des réputations, ajouté ensuite** (`data/reputations.js`) — c'est
   le troisième étage que la section 5.4 appelait « curaté », et il répond à
   une demande simple : mettre de l'avant, au-delà des colonnes, les joueurs
   marquants. Quatre réputations, sur des canaux distincts de ceux des votes
   pour qu'on puisse mesurer les deux étages séparément :

   | trait | effet | porte sur |
   |---|---|---|
   | ⚡ Vitesse | il obtient plus de lancers | le joueur |
   | 💣 Lancer | ses lancers entrent plus souvent | le joueur |
   | 🪄 Créateur | son équipe finit mieux | l'équipe |
   | 🧭 Meneur | prolongation et séries | l'équipe |
   | 🥊 Colosse | l'adversaire finit moins bien | l'équipe |
   | 🧤 Voleur | le gardien laisse passer moins | l'équipe |

   **🧤 Voleur rachète le trou du Vezina** : avant 1981-82 ce trophée n'était
   pas un vote, donc Dryden, Parent, Tony Esposito et Giacomin n'avaient aucun
   trait alors qu'ils sont exactement les gardiens dont on se souvient.

   Un vote dit ce qu'une **saison** valait ; une réputation dit ce qu'un
   **joueur** était. C'est le seul endroit du dépôt qui repose sur du jugement
   plutôt que sur une mesure, et le contrepoids est double : les effets sont
   petits, et `check_traits.mjs` vérifie que chaque nom existe dans les shards
   — un nom mal orthographié serait un trait mort dont personne ne saurait
   rien. Une réputation de vitesse s'éteint après 34 ans quand la date de
   naissance est connue : elle ne survit pas aux jambes qui la portaient.

   **Mesuré avec les deux étages, 179 joueurs** : 9,8 % des joueurs-saisons
   portent un trait (1,0 % votés, 8,8 % réputations — celles-ci durent une
   carrière), et une vraie équipe qui en porte onze à treize marque 14 buts de
   plus, en alloue 3 de moins et gagne 3,4 matchs de plus que la même rejouée
   sans.

   **Deux pièges trouvés en allongeant la liste, tous deux silencieux.**

   - **Les magnitudes suivent la longueur de la liste.** Passer de 86 à 215
     entrées a fait grimper l'effet d'une grande équipe de +3,9 à +5,5
     victoires *sans qu'on touche à un seul nombre* : une équipe des années
     Lemieux porte treize traits, pas quatre. Vitesse et lancer sont donc
     redescendus de 1,060 et 1,050 à 1,035 et 1,030.
   - **Les traits devenaient un deuxième axe d'empilement.** Le meilleur
     alignement légal sous le plafond ramasse **25 traits** contre 9 au
     Canadien de 1976-77, parce que l'optimiseur choisit les joueurs les mieux
     cotés, qui sont exactement les joueurs marquants. Sa Coupe passait à
     67 %, au-dessus de la meilleure vraie équipe de l'histoire. Les canaux
     d'ÉQUIPE saturent donc (`BORNES`) : le quatrième Norris d'un vestiaire
     n'apporte pas autant que le premier, on ne défend pas deux fois la même
     rondelle. Les canaux de JOUEUR ne saturent pas — ils portent sur les
     lancers de leur seul porteur.

   **Une conséquence assumée** : les réputations ont fait monter les chances de
   Coupe des grandes équipes de ~42 % à ~58-63 %, parce qu'elles favorisent
   exactement les joueurs marquants dont ces équipes sont faites. L'ordre, lui,
   est redevenu le bon après la saturation — l'alignement optimal ne devance
   plus le Canadien de 1976-77.

---

## 9. Ce que la refonte ne réglera pas

Honnêtement, pour que personne n'attende ça d'elle :

- **Les mises en échec avant 2005-06 n'existent pas.** L'API renvoie `0`, pas
  `null` — un piège : un build naïf conclurait que personne ne frappait avant
  2006. Cam Neely restera un franc-tireur plutôt qu'un attaquant de puissance.
- **Le temps de glace réel n'existe pas avant 1997-98.** Les parts de temps de
  glace par unité restent donc un modèle, pas une mesure, sur la moitié des
  saisons.
- **La défensive individuelle reste approximée, et l'étape 3 l'a confirmé plus
  durement que prévu.** On croyait gagner une cible d'équipe — les lancers contre
  — et elle ne répond pas à l'alignement (corrélation −0,17). Ce qui répond, la
  qualité des lancers concédés, ne se sépare pas proprement du gardien : d'où un
  `K` encadré entre 0,029 et 0,050 plutôt que mesuré. Et le signal ne distingue
  pas les défenseurs des attaquants (0,450 contre 0,452) — il mesure la qualité
  du vestiaire, pas celle de la brigade. Le +/- reste le seul signal individuel
  d'avant 1998, avec ses défauts connus : asymétrique (le malus vaut six fois le
  bonus, mesuré) et dépendant du vestiaire (lissé à `LISSAGE_EQUIPE`).
- ~~**`sp` n'est pas de la vitesse.**~~ **Réglé.** C'était du temps de glace et du
  volume de tirs : mesuré, Chára sortait plus « rapide » que Gaudreau. Aucune
  formule ne la lisait, et l'hexagone qui l'affichait a disparu avec les cotes.
  Le champ reste dans les shards — le retirer demanderait un build complet — mais
  il est supprimé de l'objet joueur au chargement et n'existe plus nulle part
  ailleurs. La vitesse, la vraie, est maintenant une réputation (⚡).
