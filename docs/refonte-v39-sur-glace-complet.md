# V39 — Sur glace au complet : moins arcade, des caméras au choix, un jeu de hockey entier

Le devis. **JP a tranché les douze questions, sur carte, les 19 et 20 déc. 2026 : ses réponses sont au § 0, et elles priment sur le reste du devis.** Gabarit : `docs/gabarits/devis.md`. Le prototype et ses mesures : `prototypes/glace-cameras/` et `prototypes/glace-arcade/`.

## 0. Les décisions de JP (19 et 20 déc. 2026, sur carte)

1. **L'ordre :** les caméras tout de suite, puis moins arcade (tranches 2, 3, 4, dans cet ordre).
2. **La caméra par défaut au téléphone debout :** La 94 un cran plus loin (des joueurs de 53 px), sur son ressort, qu'il jugera à l'essai.
3. **La télé :** en option, à l'ordinateur et au téléphone couché seulement.
4. **Attaquer vers le haut :** un réglage, éteint par défaut.
5. **Le principe :** oui, les mains de NHL 94, les résultats de la LNH.
6. **Les échappées :** viser environ 1 par club et par match.
7. **Les chutes :** l'échec voulu renverse environ 20 % du temps, et la collision de course ne renverse plus.
8. **Les passes, et le principe de tout le pilier :** *Honnêtement, c'est pas 93 % des passes quand c'est un humain, vise pas trop la perfection, ça doit feel right, pas l'être.* On ne calibre ni sur l'IA contre l'IA, ni sur un chiffre de la LNH à atteindre. **On mesure avec un joueur humain simulé, on vise une fourchette crédible, et le dernier mot est au feel de JP à l'essai.** Les cibles du § 3.2 deviennent des fourchettes d'ordre de grandeur, jamais des bornes à atteindre au chiffre près.
9. **Les modes :** *fully featured* lève la règle « exhibition seulement ». Tout vient : les tirs de barrage, l'entraînement guidé, la série 4 de 7, puis les séries et une saison courte.
10. **Le look :** garder le pixel art, calmer les effets un à un.
11. **L'annonceur :** non.
12. **La reprise :** à la demande, plus les faits saillants.

## En bref

1. **Le pilier : moins arcade, mesuré.** IA contre IA, 12 matchs : 3,0 échappées par club et par match (la LNH : environ 1 par match), 67 % des tirs de l'enclave (40 à 50 %), 22 % des tirs sont des retours (3 à 5 %), 93 % des passes réussies (environ 73 %), une possession dure 3,6 s, l'IA est à 5,2 m de son poste en médiane. Les buts, eux, sont déjà ceux de la LNH (2,5 par club et par match ; 3,0).
2. **Le principe proposé :** le patin et la manette de NHL 94, les résultats de la LNH. On garde ce qui se sent dans les doigts (l'erre, le virage, le tir sur réception, l'échec au timing) ; on ramène vers la LNH ce qui se compte (qui tombe, quelle passe arrive, combien d'échappées, combien de retours).
3. **Les caméras, mesurées.** Au téléphone debout, la caméra d'aujourd'hui montre 90 % de la patinoire : une vue d'ensemble. La glace y défile au tiers de la vitesse de NHL 94 (0,20 écran par seconde contre 0,51 à 0,60). Au téléphone couché, elle ne montre que 7 m devant le porteur.
4. **Trois caméras au choix :** « La 94 » (rapprochée, elle regarde où ton club attaque), « La large » (celle d'aujourd'hui) et « La télé » (la glace couchée, déjà essayée et retirée le 1er nov.). Plus un réglage : ton club attaque toujours vers le haut.
5. **La reprise à la demande**, rejouée par le moteur : depuis le 19 déc., l'état et le dé se gardent à chaque sifflet, donc le match se rejoue au bit près, sous n'importe quelle caméra.
6. **Les modes** (tirs de barrage, entraînement guidé, série 4 de 7, puis séries et saison courte) : la règle « exhibition seulement » tient jusqu'à ce que JP la lève (question 9).
7. **Dix tranches**, classées par effet sur le plaisir. En tête : les caméras et les échappées.
8. **En cours ailleurs, placé dans le plan :** la physique (la relance, les tailles, la rotation, les stats, la punition du gardien, le temps de décision), les menus, les animations.
9. **Ce qui n'est pas mesuré :** personne n'a joué. Tout vient de l'IA contre l'IA. Un juge avec un joueur simulé est à écrire (tranche 2).
10. **Douze questions pour JP**, au § 11, avec les chiffres.

## 1. Ce que JP a dit

- 19 déc. 2026 : *Caméras différentes, etc, fully featured le jeu sur glace.*
- 19 déc. 2026 : *Sans tomber dans la simulation, je veux quelque chose de moins arcade un peu.* À la question « qu'est-ce qui fait trop arcade ? », il coche les six : le rythme d'aller-retour (*des jeux qui se construisent : entrée de zone, cycle, retour en défense*) ; les échappées et les tirs (*les buts doivent se mériter*) ; les mises en échec (*trop de joueurs renversés, trop spectaculaire*) ; la rondelle (*elle colle trop à la lame, les passes arrivent toujours, pas assez de rebonds ni de rondelles perdues*) ; l'IA (*les joueurs de l'ordinateur ne tiennent pas leur position comme une vraie équipe*) ; le look (*l'allure et les effets font trop jeu d'arcade*).
- 18 déc. 2026 : *faut vraiment que ça feel comme NHL 94* ; *une twist 60 fps 2026* ; le 16 déc. : *pas une copie, la version 2026* ; jamais rien de copié de NHL 94, le feel seulement.
- 18 déc. 2026 : *pas de texte par dessus le jeu, visuel plus clean et lisible.*
- 19 déc. 2026, sur carte : *Éventuellement, tous les modes d'un jeu de hockey, pour l'instant exhibition.*

**Des choix d'avant qui frottent avec la demande, à lui redire** (CLAUDE.md, « Un interdit d'avant se redemande ») :

- Le 17 déc. (4.58.0), JP a demandé *la passe plus sûre*, puis la passe qui ne part plus dans le vide. Aujourd'hui, il trouve que *les passes arrivent toujours*.
- Le 16 déc. (4.42.0), *moins de pertes de contrôle (la rondelle prise tient)*. Aujourd'hui, *elle colle trop à la lame*.
- Le 1er nov., la glace couchée « comme à la télé » est partie le jour même (*vue verticale, donc pas sur le côté en mode paysage*). La télé revient ici en option : question 3.
- Le 16 déc. : *[la caméra] bouge trop, trop brusque*, quand elle suivait la rondelle seule. « La 94 » suit la rondelle sur un ressort plus vif : question 2.
- Le 18 déc., la physique NHL 94 (l'arrêt long) a fait monter les échappées de 3,6 à 5,6 par match (`docs/reprise.md`).

## 2. Ce que le joueur ressent

**Le fantasme :** *je joue un vrai match de hockey avec la manette de NHL 94.* Une attaque se construit : on entre en zone, on fait tourner la rondelle, on tire. Un but se gagne. Une mise en échec qui renverse est un événement, pas le bruit de fond.

**Le pic :** un but après une passe transversale qui a passé, revu sous un autre angle. **Le jour ordinaire :** une présence de 30 à 40 s, une sortie de zone, un dégagement, un changement. Il ne faut pas qu'il soit lent : la règle du *snappy* tient (peu d'arrêts, des arrêts courts).

**La boucle :** le match, puis (si JP lève la règle) la série et le tournoi. Le match reste de 3 × 2 min.

## 3. Le pilier : moins arcade, mesuré

### 3.1 Comment on compare

Un match de Sur glace dure 6 min de jeu et joue un match entier. Deux échelles, donc :

- **Ce qui se vit à la seconde** (le rythme : la durée d'une possession, les changements de possession par minute, le temps en zone) se compare tel quel à la LNH. L'horloge de Sur glace avance au temps réel.
- **Ce qui se compte par match** (tirs, buts, échappées, chutes) se compare **par match** : un match de Sur glace contre un match de la LNH. Le tableau donne aussi le compte par 60 min de jeu (« /60 »), pour les curieux.

Mesuré le 19 déc. 2026 (`node prototypes/glace-arcade/mesure.mjs`, 12 matchs de 3 × 2 min, IA contre IA, les clubs égaux de `check_possession`, 74 min de jeu ; le détail : `prototypes/glace-arcade/mesures.md`). **Aucun joueur humain** : rien n'a été joué à la main depuis la physique NHL 94.

### 3.2 Les six, chiffre contre chiffre

| | Aujourd'hui (IA contre IA) | La LNH | La cible proposée (« crédible, mais un jeu ») | Le remède (à mesurer) |
|---|---|---|---|---|
| **1. Le rythme** | | | | |
| Une possession, en moyenne | 3,6 s | 5 à 10 s (données de suivi, Sportlogiq et NHL Edge citées dans la presse ; de mémoire, `check_possession`) | 5 s | l'IA garde la rondelle plus longtemps hors de la zone : `PATIENCE.passe` 0,5 → 1,0 s, avec le temps de décision de l'agent physique |
| Changements de possession sans arrêt, par minute | 15,3 | environ 6 à 12 (d'après la durée des possessions) | 10 | la passe moins sûre (§ 4) en ajoute ; la patience et la structure en retirent |
| Temps en zone offensive, par possession | 1,2 s | non trouvé | 2,5 s | le cycle et la remontée au point, plus souvent que le tir direct |
| Entrées de zone suivies d'un tir en moins de 4 s | 80 % | non trouvé | 50 % | l'IA qui entre sans surnombre attend le soutien (le centre qui monte) |
| **2. Les échappées et les tirs** | | | | |
| Échappées, par club et par match | 3,0 (30 /60) | environ 1 (`check_possession`, NHL Edge, non relu) | 1 | les défenseurs se replient plus tôt : `ECART_D.base` 3 → 5 m, et `REPLI` dès la perte de la rondelle ; cause mesurée (`docs/reprise.md`) : avec l'arrêt long, ils ne se retournent plus à temps |
| Tirs au but, par club et par match | 18,0 | 28,3 (2024-25, données de la LNH, vertizesports.com) | 22 à 26 | plus de tirs de loin, moins de l'enclave (ci-dessous) |
| % d'arrêts | ,863 | ,894 (2024-25) | ,890 à ,900 | les tailles du gardien (agent physique), moins de retours |
| Buts, par club et par match | 2,5 | 3,0 | 2 à 3, la cible de JP du 18 déc. : **pas de tension** | (le compte se tient : plus de tirs, mais plus durs) |
| Tirs tentés de l'enclave | 67 % | 40 à 50 % (MoneyPuck, Natural Stat Trick ; de mémoire, `check_possession`) | 50 % | l'IA tire de la pointe quand l'enclave est fermée ; le défenseur ferme l'enclave (`COUVRIR`) |
| Retours (un tir moins de 2 s après un arrêt) | 22 % des tirs tentés | environ 3 à 5 % des tirs (DobberHockey, 2020 ; Medium, 2018) | 8 % | le gardien gèle plus et renvoie au coin (`GARDIEN.rebond`, `coin`) ; ses gels : 3,5 par match aujourd'hui |
| **3. Les mises en échec** | | | | |
| Contacts qui renversent, par club et par match | 11,2 (8 % des 140 contacts) | non compté (la LNH compte 22 mises en échec par club et par match en 2024-25, de 18,7 à 29,8, StatMuse ; un joueur au sol est rare) | 2 à 3 | une collision de course ne renverse plus : `CHUTE.course` 2,6 → 4 |
| Mises en échec voulues (le bouton d'élan), par club et par match ; qui renversent | 3,8 ; 44 % | 22 mises en échec | 6 à 10 ; 20 % | `ECHEC.vif` 0,15 → 0,10 s, `ECHEC.arrivee` 0,7 → 0,85 ; plus de poussées qui déséquilibrent (le patineur ralenti, la rondelle qui se libère) |
| **4. La rondelle** | | | | |
| Passes réussies | 93 % | environ 73 % (Sportlogiq, à 5 contre 5 : Wennberg 73,2 %, le meilleur des Kraken, NHL.com, 2021) | 80 % | la passe qui passe près d'une lame se coupe plus (`BATON.coupe` 0,55 → 0,75 m) ; la passe dure sautille sur la lame d'un receveur au Jeu faible (`BATON.reception`, un dé de la cote) |
| Rondelles perdues de la lame, par club et par match | 1,4 | 8 revirements environ (les « giveaways » de la LNH, de mémoire, à vérifier) | 4 | la rondelle qui sautille à la prise (le « bobble », 🟡 dans `docs/sur-glace.md` § 3) ; le porteur pressé en virage serré la perd plus (`PATIN.portee`, `BATON.ressort`) |
| **5. L'IA** | | | | |
| Distance de chaque patineur sans la rondelle à son poste de la formation, médiane | 5,2 m | aucun chiffre public | 3,5 m | l'IA colle plus à son poste (`COLLE`, `OUVRIR.rayon`) ; moins de chasse à deux sur la rondelle ; le repli d'abord |
| Plus de 5 m de son poste | 52 % du temps | — | 25 % | (le même) |
| **6. Le look** | les effets : le flash blanc du but, la secousse, l'arrêt sur image, la lumière rouge, la police Bungee, la flèche orange, le gros halo de la rondelle, la foule qui saute | la télé : un pointage sobre, pas d'effet sur la glace | moins d'effets, la même lisibilité | avec l'agent des animations : chaque effet passe au jugement de JP (question 10) |

La mesure de la distance à son poste recalcule la formation (`postesDe`, js/formation.js) sans les postes que l'IA tient à part (l'ailier lancé, l'écran, le cycle). Elle grossit donc un peu l'écart. On la compare d'avant à après, jamais à un chiffre de la LNH.

### 3.3 Là où « moins arcade » frotte avec NHL 94

| Le geste | NHL 94 (mesuré sur la ROM, rapports 1 et 2) | Moins arcade | Ce que je propose |
|---|---|---|---|
| L'arrêt long, l'erre | 0,85 s, le tiers de la glace en glissant | les défenseurs ne se retournent pas : des échappées | on garde le patin ; le repli de l'IA part plus tôt |
| La passe vive | 2,26 fois la pointe, elle arrive presque toujours | des passes qui ratent | on garde la vitesse ; on ajoute les coupes et la réception qui saute |
| La mise en échec au timing | elle renverse | moins de chutes | on garde le timing ; la fenêtre qui renverse rétrécit, et la poussée prend sa place |
| Le tir sur réception | l'arme de NHL 94 | les buts se méritent | on le garde ; le gardien gèle plus et renvoie moins de retours |
| Le gardien déjouable | oui | des buts gagnés | les tailles de l'agent physique ; aucune constante du gardien avant sa PR |

En une ligne : **les mains de NHL 94, les résultats de la LNH**. C'est la question 5.

### 3.4 Ce qui est déjà en cours chez l'agent de la physique

- La relance de direction (repartir plus vite dans une nouvelle direction) : fusionnée pendant l'écriture de ce devis (#588, 4.151.0). Les mesures du § 3 et du § 4 sont prises sur la 4.150.0, juste avant. Elle aide les défenseurs à se retourner, donc elle devrait faire baisser les échappées : on la remesure avant de toucher `ECART_D`.
- Les tailles du filet, du gardien et des joueurs : elles touchent le % d'arrêts et l'enclave. La tranche 2 attend sa PR.
- La rotation des lignes plus serrée, et les joueurs selon leurs stats : rien à refaire ici. La mesure des six se relance après.
- La punition du gardien après un tir.
- Le temps de décision de l'IA : il touche le rythme (la possession) et la structure. La tranche 5 part de lui, sans le refaire.

**La règle de travail :** chaque tranche « moins arcade » se mesure sur `main` **après** la PR de la physique qui la touche, avec le même script. Sinon, on règle deux fois la même chose.

## 4. Les caméras, mesurées

### 4.1 Ce que la caméra fait aujourd'hui

`camera` (js/sur-glace.js), recopiée ligne pour ligne dans `prototypes/glace-cameras/cameras.mjs` (« L'actuelle »). Elle tient la glace debout partout. Elle suit un point placé entre la rondelle et ton joueur (60 % vers toi), sur un premier ordre à 3 par seconde, avec 2,5 m d'avance au plus, sur une vitesse lissée sur 0,8 s. L'échelle montre la largeur tant qu'un joueur fait au moins 36 px.

Mesuré (`node prototypes/glace-cameras/mesure.mjs`, 6 matchs, IA contre IA, `prototypes/glace-cameras/mesures.md`) :

| | Téléphone debout 390 × 844 | Ordinateur 1440 × 900 | Téléphone couché 844 × 390 |
|---|---|---|---|
| un joueur, en px | 36 | 72 | 36 |
| la longueur à l'écran | 47 m (90 %) | 25 m (48 %) | 22 m (42 %) |
| la largeur à l'écran | 19,5 m (75 %) | 25,9 m (100 %) | 25,9 m (100 %) |
| défilement à la pointe (NHL 94 : 0,51 à 0,60 écran par seconde) | **0,20** | 0,38 | 0,44 |
| glace devant un porteur lancé, médiane (10e centile) | 17,5 m (12,3) | 11,9 m (10,2) | **7,1 m (1,0)** |
| le filet attaqué à l'écran, le porteur passé le centre | 75 % | 35 % | **12 %** |
| la rondelle hors de l'écran | 0 % | 0 % | 0 % |
| à-coups (accélération, 99e centile, écrans par s²) | 10,5 | 14,7 | 17,6 |

**Ce que ça dit :**

- **Au téléphone debout, ce n'est pas la caméra de NHL 94.** NHL 94 montre 37 % de la longueur sur un écran presque carré (256 × 224, rapport 1). Le téléphone, deux fois plus haut que large, montre presque toute la patinoire à la largeur qui tient. On voit tout, mais la vitesse ne se sent pas : la glace défile trois fois moins vite que dans NHL 94.
- **À l'ordinateur, elle est déjà proche de la console**, mais elle regarde d'où l'on vient. Le filet attaqué n'est à l'écran que 35 % du temps quand le porteur a passé le centre.
- **Au téléphone couché, c'est la pire.** La glace reste debout dans 390 px de haut, dont 150 px réservés aux pouces en bas. Au 10e centile, on voit 1 m devant le porteur.
- La rondelle ne sort jamais de l'écran, dans aucune caméra (la fenêtre `CADRE.bord`). C'est à garder.

### 4.2 Trois caméras au choix

Le prototype : `prototypes/glace-cameras/index.html` (un vrai match du moteur, l'IA des deux côtés ; des jetons, les lignes, les filets ; on y juge le cadrage, pas le rendu). Les captures, au même instant du même match :

- Téléphone debout, deux instants : [planche-tel-38s.png](https://github.com/ouellettejeanphilippe-source/hockey/blob/claude/glace-complet-devis/prototypes/glace-cameras/captures/planche-tel-38s.png?raw=1), [planche-tel-71s.png](https://github.com/ouellettejeanphilippe-source/hockey/blob/claude/glace-complet-devis/prototypes/glace-cameras/captures/planche-tel-71s.png?raw=1)
- Ordinateur : [planche-ordi-38s.png](https://github.com/ouellettejeanphilippe-source/hockey/blob/claude/glace-complet-devis/prototypes/glace-cameras/captures/planche-ordi-38s.png?raw=1)
- Téléphone couché : [planche-couche-38s.png](https://github.com/ouellettejeanphilippe-source/hockey/blob/claude/glace-complet-devis/prototypes/glace-cameras/captures/planche-couche-38s.png?raw=1)

| | L'actuelle | **La 94** | La 94, un cran plus loin | La télé |
|---|---|---|---|---|
| **Téléphone debout** : un joueur | 36 px | 72 px | 53 px | 41 px |
| la longueur, la largeur à l'écran | 90 %, 75 % | 45 %, 38 % | 61 %, 51 % | 33 %, 100 % |
| défilement à la pointe | 0,20 | 0,41 | 0,30 | 0,55 |
| devant le porteur (10e centile) | 17,5 m (12,3) | 13,2 m (10,3) | 15,7 m (11,7) | 11,9 m (9,1) |
| le filet attaqué à l'écran | 75 % | 16 % | 43 % | 35 % |
| à-coups | 10,5 | 13,2 | **6,3** | 5,5 |
| **Ordinateur** : devant le porteur | 11,9 m | 16,1 m | 19,7 m | 21,5 m |
| le filet attaqué à l'écran | 35 % | 61 % | 86 % | 97 % |
| à-coups | 14,7 | 8,6 | 6,2 | **2,2** |
| **Téléphone couché** : devant le porteur (10e centile) | 7,1 m (1,0) | **16,1 m (11,8)** | 19,7 m (12,5) | 24,6 m (12,5) |
| un joueur | 36 px | 33 px | 25 px | 29 px |

**Ce que chaque caméra est :**

- **La 94** (la verticale rapprochée) : 45 % de la longueur à l'écran, comme la console. Elle suit la rondelle sur un ressort amorti, qui rattrape sans dépasser (le premier ordre d'aujourd'hui traîne, puis rattrape d'un coup). Elle regarde **où le porteur attaque** : 4 m devant, plus 0,35 s de sa vitesse, 7 m au plus (`REGARD`). Avec la rondelle à la LNH, c'est la direction de l'attaque qui compte, pas d'où arrive une passe. Au téléphone debout, je propose le cran plus loin (61 %, des joueurs de 53 px) : la largeur tombe à 51 % et elle glisse de côté. Couchée, les pouces tiennent les côtés (sur les gradins) : plus aucune glace réservée en bas.
- **La large** : celle d'aujourd'hui, telle quelle, pour qui veut tout voir (le placement, les deux joueurs).
- **La télé** : la glace couchée, vue de la bande d'en face, penchée de 49°. Elle montre toute la largeur et 74 % de la longueur à l'ordinateur ; le filet est à l'écran 97 % du temps. Elle est faite pour l'ordinateur et le téléphone couché. Au téléphone debout, elle laisse un tiers de l'écran vide : je ne la propose pas là. Les sprites suivent : leurs huit directions se décalent de deux crans (vus de côté), sans planche neuve. Le fond de glace se rend une seconde fois, couché. Elle a été retirée le 1er nov. : question 3.
- **Vers le haut** (un réglage des caméras debout) : ton club attaque toujours vers le haut. La glace se retourne à l'entracte, au changement de côté. La plongée change de bout, et le fond se rend à l'envers une fois. Au téléphone, ton filet reste en bas, sous tes pouces, ce qui est l'endroit qu'on lit le moins.

**Ce qui reste commun aux trois :** la rondelle jamais hors de l'écran ; la mise en jeu cadrée sur le cercle (`MEJ_MARGE`) ; la bagarre sur les deux ; la règle des 36 px (`LISIBLE`), sauf la large au téléphone couché ; aucune caméra ne snappe aux zones (JP, 16 déc.).

**Le zoom :** pas de curseur. Trois caméras, un cran de plus au téléphone, et c'est tout (EA offre un « Auto Zoom » ; un forum EA réclame un zoom réglable sur la vue du dessus, forums.ea.com, 2024).

## 5. L'inventaire : un jeu de hockey complet contre Sur glace

Sources : l'audit des modes du 19 déc. 2026 (hors git, il cite les manuels de NHL 94, les critiques de Tape to Tape, Super Blood Hockey, Retro Bowl et Old Time Hockey) ; les deux rapports de mesure sur la ROM de NHL 94 (hors git) ; EA, la page d'accessibilité de NHL 23 et de NHL 25 (ea.com/able/resources/nhl) ; les critiques de NHL Hitz 20-03 (IGN, GameSpot, Nintendo World Report, GameRevolution, Gamekult, 2002) et sa soluce IGN (2003) ; NHL.com et Operation Sports sur NHL 25 (le système de caméras de la reprise). Tout a été lu en extraits de recherche, pas les manuels entiers.

✅ fait · 🟡 en partie · ⬜ à faire · ⏳ en cours chez un autre agent

### Les caméras

| Ce que les jeux offrent | Où | Sur glace |
|---|---|---|
| La verticale qui suit la rondelle (37 % de la longueur, 93 % de la largeur) | NHL 94 (rapport 1) | 🟡 l'ordinateur oui ; le téléphone voit 90 % de la longueur → « La 94 » |
| La télé, couchée, de côté | EA (« Broadcast », « True Broadcast ») ; NHL Hitz (« side ») | ⬜ retirée le 1er nov. → « La télé » |
| Le dessus, haut et large | EA (« Overhead », « Zone », « Classic ») ; NHL Hitz (« overhead ») | ✅ « La large » |
| La caméra basse, au ras de la glace | EA (« Ice », « Action », « Dynamic Low/Medium/High ») ; NHL Hitz (« ice ») | ⬜ pas en 2D ; écartée |
| Le zoom réglable, le zoom auto | NHL Hitz (« camera zoom ») ; EA (« Auto Zoom ») | ⬜ un cran au téléphone |
| Le sens : vers le haut, les locaux en haut, en alternance | EA (« Prefer Up », « Prefer Down », « Alternate », « Home Up », « Away Up ») | ⬜ « Vers le haut » |
| L'indicateur hors de l'écran | EA (« Offscreen Player Indicator ») | 🟡 le radar, effacé au téléphone (`RADAR_VOIT`) |
| La rondelle soulignée, sa taille | EA (« Puck Highlight », de très petit à grand) | 🟡 un halo fixe (`MARQUE.halo`) |

### La reprise

| | Où | Sur glace |
|---|---|---|
| La reprise automatique du but | NHL 94 ; NHL Hitz (deux : vitesse normale, puis ralenti ; désactivable) | ✅ 4,6 s × 0,4, une caméra, passable |
| À la demande, les dernières secondes | NHL 94 (les 10 dernières s, depuis la pause) | ⬜ |
| Rembobiner, pas à pas, ralenti, angle inverse, suivre un joueur | NHL 94 (le magnétoscope de la pause) | ⬜ |
| Plusieurs angles de reprise | NHL 25 (« Infinite Camera System » : fil, drone, fixes) | ⬜ → les trois caméras |
| Les faits saillants (entracte, fin) | EA (non vérifié) | ⬜ |

**La voie technique :** rejouer avec le moteur plutôt qu'avec des images. Depuis le 19 déc., `figer` garde l'état entier et le dé à chaque sifflet, et le match relu finit au bit près « aux mêmes entrées et aux mêmes `dt` » (`check_glace_sauvegarde`). Il suffit de garder, depuis le dernier sifflet, les entrées des humains et les `dt` : la reprise se rejoue sous n'importe quelle caméra, à n'importe quelle vitesse, et en arrière par sauts depuis le sifflet. Les faits saillants gardent l'état de 6 s avant chaque but, chaque gros arrêt et chaque grosse mise en échec. Le tampon d'images (`garderImage`) part.

### Les modes

| | Où | Sur glace |
|---|---|---|
| Exhibition (un match) | tous | ✅ |
| Tirs de barrage seuls | NHL 94 (cinq rondes, puis la mort subite) ; Tape to Tape ; NHL Hitz (en mini-jeu) | ⬜ le moteur sait (`commencerFusillade`) : un mode léger |
| Entraînement guidé, l'école | NHL Hitz (l'école de Scotty Bowman) ; Super Blood Hockey ; Retro Bowl (2 à 3 min, rejouable) | 🟡 un bac à sable, sans consigne |
| Série 4 de 7, sauvegardée | NHL 94 (« Continue Playoffs ») ; NHL Hitz | ⬜ la sauvegarde au sifflet en est la première pierre |
| Les séries entières (16 clubs) | NHL 94 (au meilleur d'un ou de sept) ; NHL Hitz | ⬜ |
| Une saison (courte) | NHL Hitz (une saison raccourcie) ; Super Blood Hockey (Franchise : 16 matchs) | ⬜ |
| Le tournoi | Super Blood Hockey (8 nations) ; Tape to Tape | ⬜ |
| Une campagne à progression | Tape to Tape (le roguelite) ; NHL Hitz (Franchise) | ⬜ c'est le Rogue ; jouer ses gros matchs sur la glace est une passerelle (question 9) |
| Les mini-jeux | NHL Hitz (six : tic-tac-toe, roi de la patinoire…) | ⬜ écartés |
| Deux joueurs face à face | NHL 94 ; tous | ✅ deux manettes |
| Deux en coopération, le même club | NHL 94 (jusqu'à 4) ; Tape to Tape (la campagne) | ⬜ |
| Le gardien qu'on joue | NHL 94 ; Super Blood Hockey | ⬜ |

**La règle ferme d'aujourd'hui** (`.claude/rules/sur-glace.md`) : *ni série, ni tournoi, ni saison, ni records ne se codent avant que JP les redemande*. « Fully featured » ne la lève pas d'office : question 9.

### Les options

| | Où | Sur glace |
|---|---|---|
| La durée | tous | ✅ 1, 2, 3 ou 5 min |
| Le hors-jeu, le dégagement | NHL 94 (« pénalités oui, oui sans hors-jeu, non ») | ✅ |
| Les punitions, oui ou non | NHL 94 | ⬜ |
| Les bagarres, oui ou non | NHL Hitz (le nombre de bagarres) | ⬜ |
| La difficulté | tous | ✅ ×0,93 à ×1,07 ; un multiplicateur, pas une IA plus fine |
| Les changements de ligne : manuels, automatiques, sans fatigue | NHL 94 | 🟡 automatiques et à l'arrêt ; ⏳ rotation (agent physique) |
| La vitesse du jeu | EA (non vérifié) | ⬜ |
| Les aides : la visée, la passe, le changement de joueur automatique | EA (non vérifié) | 🟡 fixes (`VISEE`, `PASSE.pointe`) ; pas d'interrupteur |
| Les commandes remappables | EA (non vérifié) | ⬜ |
| Le son en curseurs séparés | EA (général, annonceur, musique de l'aréna, commentaires, foule, klaxon du but, effets) | ⬜ |
| Les vibrations | EA (non vérifié) | ✅ |
| Les stratégies d'équipe | NHL Hitz (offensive, normale, passive ; zone, homme à homme) | ✅ trois ; ⏳ par équipe (agent des menus) |

### L'ambiance

| | Où | Sur glace |
|---|---|---|
| La foule qui monte | tous | ✅ cinq couches |
| L'orgue | NHL 94 | ✅ |
| L'annonceur | NHL 94 (sur CD) ; EA ; NHL Hitz | ⬜ la règle d'alors : tout synthétisé, jamais un échantillon (depuis le 24 déc. 2026, un enregistrement CC0 est permis). Une voix de synthèse du navigateur (`speechSynthesis`) le reste : question 11 |
| La glace qui s'use | EA (non vérifié) | ⬜ une ligne de frottement (`M.reste`) et des traces de lames |
| Les chandails d'époque | EA (non vérifié) | ✅ les couleurs de la saison du club (4.57.0) |
| Les arénas | EA (non vérifié) | 🟡 une aréna, les gradins aux couleurs des locaux |

### Les stats et les records

| | Où | Sur glace |
|---|---|---|
| À l'entracte, à la fin | NHL 94 | ✅ six stats d'équipe, les buts, les trois étoiles |
| Dans la pause, par joueur, triables | NHL 94 (« Player Stats ») | ⏳ agent des menus |
| L'avantage numérique, le temps en zone, les passes réussies | NHL 94 (« Game Stats ») | ⏳ agent des menus |
| Les records | NHL 94 (« User Records », sept noms) | ⬜ règle ferme : question 9 |

### L'accessibilité

| | Où | Sur glace |
|---|---|---|
| Les modes daltoniens | EA (protanopie, deutéranopie, tritanopie) | ⬜ les clubs se distinguent par la couleur seule ; le rond et la flèche de ton joueur restent |
| La taille de l'indicateur du joueur, de la rondelle | EA | ⬜ |
| Moins de mouvement | — | ✅ pas de secousse sous `prefers-reduced-motion` (4.83.0) |
| À une main | Old Time Hockey (« beer mode ») | ✅ |
| Ralentir le jeu | — | ⬜ la vitesse du jeu (ci-dessus) |
| Ce qu'on entend, écrit | — | 🟡 la ligne de l'arbitre (`.sg-flash`) |

## 6. Ce qu'il touche

**Les fichiers :** js/sur-glace.js (la caméra, la reprise, le look) ; un module neuf js/glace-camera.js (les caméras, pures, mesurées en Node) ; js/glace-ia.js et js/physique.js (les réglages moins arcade, après la PR de la physique) ; js/sons-glace.js (l'annonceur, si oui) ; sw.js (le module neuf) ; scripts/ (les juges neufs).

**Les règles fermes, chacune nommée :**

- « Pas de texte par-dessus le jeu » : respectée. La reprise et les faits saillants se jouent à l'arrêt, sans texte sur la glace.
- « L'écran est épuré comme NHL 94 » : respectée ; la tranche du look en retire.
- « Sur glace est un match d'exhibition, pour l'instant » : défaite seulement si JP répond oui à la question 9 ; la règle se réécrit alors.
- « Le patin a la sensation de NHL 94 » : respectée ; le principe du § 3.3 la garde.
- « La mise en échec voulue se chronomètre » : respectée, la fenêtre rétrécit (question 7).
- « La visée est légèrement assistée » : respectée ; la passe s'étale déjà selon le Jeu, la coupe s'élargit.
- « Un match quitté se reprend » : la reprise par le moteur s'appuie dessus ; un champ neuf de l'état reste une donnée.
- « La caméra, d'un seul mouvement, sans cadre par zone » (docs/sur-glace.md § 8, JP le 16 déc.) : respectée par les trois.

**Les clés de sauvegarde :** `cap82_glace` gagne `camera` et `versLeHaut` (un champ de plus dans le même objet, le défaut s'il manque) ; `cap82_glace_match` ne bouge pas.

## 7. Ce qui part

Une refonte au sens de `check_refonte` pour deux tranches seulement : les caméras (tranche 1) et la reprise (tranche 6). Les tranches moins arcade sont des réglages et de l'IA : elles se jugent à la mesure des six, pas à ce qui part. Le devis le dit pour qu'on ne les mesure pas à la mauvaise règle.

**Tranche 1, les caméras :**

- `camera` (js/sur-glace.js) → `cadrer` (js/glace-camera.js), une fonction pure `(caméra, état, vue, dt) → caméra`.
- `CADRE`, `DEVANCE`, `DEVANCE_V`, `DEVANCE_T`, `SUIVI`, `RECUL` → `REGARD`, `RESSORT` et une table `CAMERAS` (une ligne par caméra : son axe, sa part de longueur, son ressort).
- `SOUS_LE_POUCE` partout → `pouces(vue)`, debout seulement.
- La projection écrite à la main dans `ecran` et `repereGlace` → `versEcran` du module, qui sait l'axe et le sens.

**Tranche 6, la reprise :** `REPRISE`, `garderImage`, `rejouer` et le tampon d'images → `reprise` (le moteur relancé depuis l'état du dernier sifflet, ses entrées et ses `dt`).

**Ce qui reste :** le moteur (`avancer`, `figer`) ; le fond de glace en 16 bits (`fondDeGlace`, rendu une fois de plus, couché, pour la télé) ; les sprites (rien de redessiné : la télé décale leurs directions) ; la fenêtre de la rondelle ; le cadrage de la mise en jeu et de la bagarre (déplacés dans le module, sans changer).

**Le test du zéro :** `cadrer` s'écrit sans relire `camera` (le prototype l'a fait, et la recopie de l'actuelle n'y sert qu'à la comparer).

## 8. Les réglages

| Constante | Valeur proposée | Plage sûre | Ce qui casse au-delà |
|---|---|---|---|
| `C94.part` (la part de la longueur à l'écran) | 0,45 (×1,35 au téléphone debout) | 0,37 à 0,65 | sous 0,37, la largeur tombe sous 8 m au téléphone ; au-delà de 0,65, c'est la large |
| `C94.ressort` (rad/s) | 7 | 4 à 9 | sous 4, elle traîne (le filet sort) ; au-delà de 9, les à-coups dépassent ceux d'aujourd'hui |
| `REGARD.avance`, `max` (m) | 4, 7 | 2 à 6, 5 à 9 | trop, ton joueur passe sous le bord du bas |
| `TELE.plongee` (rad) | 0,85 | 0,7 à 1,0 | au-delà, la bande d'en face cache le jeu |
| `PETIT_HARPON.chance`, `repos` (le petit harpon, 22 déc. 2026, décidé par délégation de JP) | 0,15 ; 2 s | 0,1 à 0,2 ; 2 à 3 s | sur le profil `jp` : à 0,1 il ne se remarque pas (un vol pour 11 au bouton), à 0,25 il remplace le bouton (un pour 2,3) ; sur le fonceur, à 0,5, il volait plus que le bouton |
| les constantes moins arcade | au § 3.2 | à mesurer une par une | chacune avec sa borne dans `check_arcade` |

## 9. Les critères d'acceptation

- [ ] Les trois caméras gardent la rondelle à l'écran 100 % du temps, aux trois tailles — `check_camera` (à écrire, depuis `prototypes/glace-cameras/mesure.mjs`)
- [ ] La 94 au téléphone couché : 12 m au moins devant le porteur en médiane (7,1 aujourd'hui) — `check_camera`
- [ ] La 94 au téléphone debout : à-coups au plus ceux d'aujourd'hui (10,5) ; défilement à la pointe de 0,30 au moins — `check_camera`
- [ ] Le choix de caméra survit au rechargement (`cap82_glace`) ; aucune autre clé ne bouge — `check_sauvegardes`
- [ ] Les six chiffres moins arcade dans leurs bornes, sur 30 matchs — `check_arcade` (à écrire, depuis `prototypes/glace-arcade/mesure.mjs`)
- [ ] Les mêmes, avec un joueur simulé qui porte la rondelle et la passe comme un humain — `essai_glace_robot` (à écrire, tranche 2)
- [ ] La reprise rejouée finit au même état que le match, bit pour bit — `check_glace_sauvegarde` étendu
- [ ] Pas une couche de peinture (tranches 1 et 6) — `check_refonte docs/refonte-v39-sur-glace-complet.md`
- [ ] Aucun texte sur la glace — `check_physique` (`ecranDuJeu`)
- [ ] À juger par JP à l'essai : la sensation de vitesse de La 94 ; « une vraie équipe » ; le look ; les chutes

## 10. Les tranches

Classées par effet sur le plaisir. Chacune est une PR, son juge et ce qu'elle demande à JP.

| # | La tranche | L'effet | Le coût | Le juge | Ce qu'elle demande à JP |
|---|---|---|---|---|---|
| 1 | **Les caméras** : La 94, La large, La télé, Vers le haut ; dans l'affiche et la pause | chaque seconde de jeu ; le téléphone couché devient jouable | 1 PR moyenne : environ 250 lignes neuves, 90 qui partent ; le fond couché | `check_camera`, `check_refonte` | questions 2, 3, 4 |
| 2 | **Moins arcade I, les échappées et les tirs** : le repli, l'enclave, les retours, le gel | *les buts se méritent* | réglages de l'IA et du gardien, après la PR de la physique (les tailles) | `check_arcade`, `essai_glace_robot` | questions 5, 6 |
| 3 | **Moins arcade II, la rondelle** : les coupes, la réception qui sautille, les rondelles perdues | *les passes arrivent toujours* | réglages, plus la réception qui sautille (le 🟡 de § 3) | `check_arcade`, `check_physique` | question 8 |
| 4 | **Moins arcade III, les mises en échec** : la collision de course, la fenêtre, la poussée | *trop spectaculaire* | réglages, et la poussée qui déséquilibre | `check_arcade`, `check_physique` | question 7 |
| 5 | **Moins arcade IV, le rythme et l'IA** : la patience, le poste tenu, le cycle, le repli | *une vraie équipe* | l'IA (js/glace-ia.js), sur le temps de décision de l'agent physique | `check_arcade`, `check_formation`, `check_possession` | — |
| 6 | **La reprise** : à la demande dans la pause, rembobiner, ralentir, l'angle ; les faits saillants à l'entracte et à la fin | le pic qu'on revoit | 1 PR moyenne ; le tampon d'images part | `check_glace_sauvegarde`, `check_refonte` | question 12 |
| 7 | **Le look moins arcade**, avec l'agent des animations | l'allure | des effets qui partent ou se calment | les captures, `check_physique` | question 10 |
| 8 | **Les options** : punitions et bagarres oui ou non, les aides, le son en curseurs, la vitesse du jeu, le remappage, l'accessibilité | à chacun son jeu | petites PR, avec l'agent des menus | `essai_glace_doigt`, `check_clarte` | — |
| 9 | **Les modes** : les tirs de barrage, l'entraînement guidé, la série 4 de 7 ; ensuite les séries et une saison courte | un lendemain | moyen à gros | à écrire, un par mode | question 9 |
| 10 | **L'ambiance** : l'annonceur, la glace qui s'use, les arénas | le soir de match | petit à moyen | `essai_sons_glace` | question 11 |

**L'ordre :** JP a nommé les caméras en premier, puis a fait de « moins arcade » le pilier. La tranche 1 ne touche que l'écran : elle ne gêne pas la PR de la physique et peut partir tout de suite. Les tranches 2 à 5 attendent chacune la PR de la physique qui touche leur terrain, puis se mesurent. C'est la question 1.

**Déjà en cours ailleurs, et où ça entre :**

- **La physique** : la relance, les tailles, la rotation, les stats, la punition du gardien, le temps de décision. Elle passe avant les tranches 2 à 5, qui se mesurent sur elle.
- **Les menus** (les cotes sur 100, les trios, les stratégies par équipe, la pause et ses stats par joueur, le sommaire) : ils couvrent les stats et une part des options. La tranche 8 s'appuie dessus, sans les refaire.
- **Le soutien du porteur, à chercher autrement** (JP, 21 déc. 2026, sur carte : « Les échappées d'abord » ; docs/decisions.md). Quand tu portes la rondelle chez eux, 0,7 coéquipier dans leur zone, aucun démarqué les trois quarts du temps. Garder le trio sur la glace pendant notre attaque les y amenait (0,85 ; 1,44 après 1 s avec le patient), mais un trio fatigué et monté haut coûtait les échappées (1,55 → 2,35 par match) : écarté. Les pistes, à mesurer d'abord (sans code pour l'instant) : un changement qui se fait plus tôt, en zone neutre quand nous la portons, pour que le trio frais entre avec le porteur ; l'avant qui arrive du banc qui monte directement en soutien ; le soutien lu par le Jeu des avants (le démarqué). Le critère : les échappées accordées à 1,7 au plus avec le fonceur et le patient, `check_formation` vert.
- **Les animations** (code, sprites générés, 3D) : la tranche 7 se fait avec elles. La télé (tranche 1) demande aux sprites des vues de côté : elle se fait avec les huit directions existantes, et l'agent dira si ses planches neuves en ajoutent.

## 11. Les questions pour JP (tranchées : § 0)

Chacune se suffit, avec le chiffre dont elle dépend. L'option recommandée vient en premier.

1. **L'ordre.** Les caméras ne touchent que l'écran ; moins arcade doit attendre la PR de la physique. **A.** Les caméras tout de suite, puis moins arcade dans l'ordre : échappées et tirs, rondelle, échecs, IA. **B.** Moins arcade d'abord, les caméras après. **C.** Les deux de front, en deux PR.
2. **La caméra par défaut au téléphone debout.** Aujourd'hui, on voit 90 % de la patinoire, des joueurs de 36 px, et la glace défile au tiers de la vitesse de NHL 94. **A.** La 94 un cran plus loin : des joueurs de 53 px, 61 % de la longueur, 40 % d'à-coups de moins qu'aujourd'hui (6,3 contre 10,5). **B.** La 94 près : 72 px, 38 % de la largeur seulement. **C.** Garder celle d'aujourd'hui. (La 94 suit la rondelle ; le 16 déc., tu trouvais qu'une caméra sur la rondelle *bouge trop*. Elle est sur un ressort, et ses à-coups sont plus bas, mais c'est à toi de le sentir.)
3. **La télé (la glace couchée), retirée le 1er nov.** (*vue verticale, donc pas sur le côté*). Mesurée à l'ordinateur : le filet à l'écran 97 % du temps (35 % aujourd'hui), la plus douce des trois. **A.** En option, à l'ordinateur et au téléphone couché seulement. **B.** En option partout. **C.** Non.
4. **Ton club attaque toujours vers le haut** (la glace se retourne à l'entracte). **A.** Oui, un réglage éteint par défaut. **B.** Oui, allumé par défaut. **C.** Non.
5. **Le principe : les mains de NHL 94, les résultats de la LNH.** On garde l'erre, l'arrêt long, la passe vive, le tir sur réception et l'échec au timing ; on ramène qui tombe, quelle passe arrive, les échappées et les retours vers la LNH. **A.** Oui. **B.** Garder NHL 94 aussi dans les résultats. **C.** Aller plus loin : ralentir aussi le patin vers la LNH.
6. **Les échappées** : 3,0 par club et par match aujourd'hui, environ 1 à la LNH. Cause mesurée : avec l'arrêt long, les défenseurs ne se retournent plus à temps. **A.** Viser 1. **B.** Viser 2. **C.** Laisser.
7. **Les chutes** : 11 joueurs renversés par club et par match. Une mise en échec voulue renverse 44 % du temps. **A.** Une collision de course ne renverse plus ; une voulue renverse 20 % du temps, sinon elle pousse. **B.** 30 %. **C.** Laisser.
8. **Les passes** : 93 % réussies, environ 73 % à la LNH. Le 17 déc., tu as demandé la passe plus sûre. **A.** 80 % : les coupes et la réception qui saute selon la cote Jeu. **B.** 75 %, presque la LNH. **C.** Laisser.
9. **Les modes.** La règle d'aujourd'hui : exhibition seulement, jusqu'à ce que tu les redemandes. Est-ce que *fully featured* les redemande ? **A.** Oui, dans l'ordre : les tirs de barrage, l'entraînement guidé, la série 4 de 7, puis les séries et une saison courte. **B.** Seulement la série 4 de 7 et les tirs de barrage. **C.** Toujours l'exhibition.
10. **Le look moins arcade.** **A.** Garder le pixel art ; calmer ou retirer le flash blanc du but, la secousse, la lumière rouge, la police d'arcade, la flèche orange et le gros halo, un à un sur captures. **B.** Aller vers un rendu plus « télé » avec l'agent des animations. **C.** Laisser.
11. **L'annonceur.** La règle d'alors : tout est synthétisé, jamais un échantillon (depuis le 24 déc. 2026, un enregistrement CC0 est permis). La voix de synthèse du navigateur l'est, mais elle sonne comme un GPS. **A.** Non. **B.** Un essai, en option, pour les buts et les punitions seulement.
12. **La reprise.** **A.** À la demande dans la pause (rembobiner, ralentir, changer de caméra), plus les faits saillants à l'entracte et à la fin. **B.** Seulement les faits saillants. **C.** Laisser la reprise automatique du but.
