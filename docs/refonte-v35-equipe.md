# V35 · Une équipe variée et complète : les cartes branchées sur tes joueurs (devis)

**État : approuvé par JP le 15 déc. 2026 (« Go »). Les tranches 1 (4.38.0) et 2 (4.39.0, 18 cartes neuves) sont codées, voir la fin du devis.** Lu sur main `58d5dd2` (4.29.0) et sur la PR 490 (les jambes sur 100).

JP, 14 déc. 2026 : *le but est pas de build une équipe de Mario Lemieux, mais une équipe variée et complète* ; *plus de cartes pour booster les joueurs moins talentueux* ; *certaines cartes peuvent être des opportunités, où un joueur gagne en tir, en passe, en défense, etc.* ; *ou être plus forte plus le joueur est poche, genre quand Dale Weise a été premier buteur après dix matchs* ; *encore plus drôle si le destin fait que ses stats droppent le reste de la saison pour faire la loi de la moyenne* ; *faque tu dois choisir quand tu actives, blessures, séquences importantes, etc.*

Ce n'est pas une refonte : rien ne part. C'est un lot de contenu (51 cartes neuves, environ 75 cartes retouchées) et trois petites règles. Il ne passe donc pas par `check_refonte`.

## 1. Le constat, compté dans `CARTES` (js/combat.js)

| Ce qu'on compte | Aujourd'hui |
|---|---|
| Cartes | 175 |
| Cartes qui demandent un badge | 35 (20 %) |
| Cartes qui coûtent des jambes | 9 (les cartes de base seulement) |
| Cartes qui nomment « ton meilleur tireur » ou « ton meilleur trio » | 22 |
| Cartes qui nomment le 4e trio, la 3e paire, le substitut ou une recrue | 1 (L'heure du 4e trio) |
| Cartes par arrêt | mi-période 152, ouverture 75, zone 65… avantage 11, désavantage 8, échappée 2 |
| Cartes par badge | Physique 14, Bagarreur 10, Manieur 8, Sniper 6, Plombier 6, Power 6, Passeur 4, Checker 2, Two-way 2, Défensif 2, Offensif 1 |

Trois choses en sortent.

1. **Une carte sans badge choisit toute seule le meilleur de l'unité qui saute** (`X.T`, le meilleur finisseur), et sa chance se lit sur son Tir ou son Jeu contre eux. Plus ton joueur est fort, plus chaque carte est forte. Rien ne récompense le reste du club.
2. **Les métiers de soutien n'ont presque pas de cartes** : Checker, Two-way, Défensif et Offensif en ont sept à eux quatre. Un club de vedettes ne perd rien à ne pas en avoir.
3. **Les arrêts les plus dramatiques sont vides** : l'échappée, l'avantage et le désavantage.

## 2. Les cinq règles du lot

1. **Chaque carte neuve nomme son monde** : un badge, une position (centre, défenseur, gardien, substitut) ou une unité (3e et 4e trios, 3e paire, 2e unité d'avantage).
2. **Les jambes font le travail pour la profondeur.** Avec la PR 490, ton 1er trio finit le match vers 50 de jambes et ton 4e autour de 80. Une carte d'effort coûte un cran (8 de jambes) ou deux à l'unité qui la porte : en 3e période, ce sont tes trios du bas qui peuvent la payer. Aucune règle spéciale, juste le prix.
3. **Les cartes d'ouvrier ne lisent pas le Tir.** Elles lisent la Robustesse, la Défense, les jambes, ou donnent une chance fixe, la même pour tout le monde. Une vedette n'y gagne rien de plus qu'un plombier.
4. **Le club complet est payé.** Quelques cartes comptent tes badges différents, tes quatre trios en forme, ton substitut.
5. **Le ton reste groundé** : du vrai hockey, des mots d'ici. Le fantasque arrive plus tard dans la run, pas dans ce lot.

Un « joueur ordinaire », dans ce devis : un patineur du 3e ou du 4e trio, ou de la 3e paire, sans badge Or ou Platine. C'est ce que l'écran montre déjà (les lignes, les badges) ; aucun seuil de cote caché.

## 3. Les cartes neuves (51)

« Jambes » : ce que la carte coûte à l'unité du porteur (1 cran = 8 de jambes sur 100). Les forces ne sont pas chiffrées ici : chaque carte se cale sur une carte du même niveau qui existe, puis se mesure en paires. ◆ est le niveau (prix : 1 point de budget jusqu'à ◆◆◆, 2 au-delà).

### A. Les ouvriers (14)

| # | Carte | ◆ | Arrêt | Qui la porte | Jambes | Ce qu'elle fait |
|---|---|---|---|---|---|---|
| 1 | Le plombier | 1 | mi, zone, ouverture | un attaquant du 3e ou du 4e trio | 1 | Il gagne sa bataille dans le coin : tu lances plus deux minutes. Lue sur sa Robustesse. |
| 2 | Le but de garage | 2 | zone, réponse, après un but | un joueur ordinaire | 1 | Un rebond poussé du bout du bâton. Une chance fixe, la même pour lui que pour une vedette. |
| 3 | Le héros obscur | 3 | fin serrée, prolongation | le patineur le moins coté sur la glace | 0 | Personne ne le surveille : une chance très dangereuse. Une fois par match. |
| 4 | Le gars au minimum | 2 | mi, ouverture | un de tes cinq plus petits salaires | 0 | Il joue pour son prochain contrat : son unité lance plus trois minutes. |
| 5 | La présence d'énergie | 1 | réponse, coup | un Plombier, ou ton 4e trio | 1 | Après leur but, une présence qui brasse : leur élan tombe, ils lancent moins deux minutes. |
| 6 | Le sacrifice | 2 | désavantage, tenir, garder | un joueur ordinaire | 2 | Il se couche devant le tir : leur prochaine chance de qualité est annulée. Il risque le pied. |
| 7 | La troisième paire tient | 2 | tenir, garder, mi | ta 3e paire | 1 | Elle prend la présence de ta 1re paire, qui garde ses jambes. Ils lancent un peu plus pendant ce temps. |
| 8 | Le porteur d'eau | 2 | zone, mi | un joueur sans badge Or, dans un trio qui a un Or | 1 | Il va chercher la rondelle pour la vedette : la prochaine chance de son trio est plus dangereuse. |
| 9 | Le trio de plombiers | 3 | ouverture, coup, mi | un trio de trois badges de soutien (Plombier, Checker, Two-way, Power, Bagarreur) | 2 | Il enferme leur trio dans sa zone : leur trio perd des jambes, tu lances plus deux minutes. |
| 10 | Rouler quatre trios | 3 | mi, ouverture | tes quatre trios à 60 de jambes ou plus | 0 | Tu lances plus quatre minutes ; nettement plus en 3e période. |
| 11 | Chacun son métier | 4 | mi, ouverture | compte les badges différents en uniforme | 0 | Six badges différents : un petit gain. Huit : tu lances plus et ils lancent moins. Dix et plus : pour la période. |
| 12 | La recrue qui veut rester | 2 | ouverture, mi | une recrue (sa première saison) | 1 | Elle patine comme si sa place en dépendait : son unité lance plus trois minutes. |
| 50 | Manger la bande | 2 | coup, ouverture, réponse | un Plombier ou un Checker du 3e ou du 4e trio | 2 | L'image de JP : Steve Bégin. Il finit sa mise en échec tête première : leur trio perd des jambes et ton banc se lève, tu lances plus trois minutes. Il risque la blessure, dite en %. |
| 51 | Des mains de premier trio | 3 | avantage, zone, prolongation | un attaquant du 4e trio | 0 | L'image de JP : Glen Metropolit. Pour cette chance, son Tir et son Jeu se lisent comme ceux de ton meilleur attaquant. |

Les cartes gardent un nom de métier, pas un nom de joueur : n'importe quel plombier de n'importe quelle époque peut la porter.

### B. Les métiers oubliés (7)

| # | Carte | ◆ | Arrêt | Qui la porte | Jambes | Ce qu'elle fait |
|---|---|---|---|---|---|---|
| 13 | Le quart-arrière | 2 | avantage | un défenseur Offensif | 0 | Il dirige l'avantage de la ligne bleue : tu lances plus toute la punition. |
| 14 | Le tic-tac-toe | 3 | zone, avantage | un Passeur | 0 | Trois passes, filet ouvert : une chance très dangereuse pour le moins bon tireur de son trio. |
| 15 | L'homme de confiance | 2 | fin serrée en avance, tenir, garder | un Two-way | 1 | Dernière minute, mise en jeu dans ta zone : c'est lui que le coach envoie. Ils n'ont pas de chance de qualité deux minutes. |
| 16 | Le trio de couverture | 2 | mi, tenir, ouverture | un Checker | 1 | Son trio saute chaque fois que leur 1er trio saute, cinq minutes : leur 1er trio perd ses jambes plus vite. |
| 17 | Le centre de mises en jeu | 1 | zone, avantage, désavantage | un centre | 0 | Il gagne la mise : en attaque, une chance de la pointe ; en défense, vingt secondes brûlées. Lue sur son Jeu contre leur centre. |
| 18 | Le substitut | 3 | réponse | ton deuxième gardien | 0 | Trois buts contre : il entre, le banc se réveille. Tu lances plus cinq minutes ; il garde le filet le reste du match. |
| 19 | Le défenseur à la maison | 2 | tenir, garder, désavantage | un défenseur Défensif | 1 | Il ne quitte jamais son filet : aucune chance de qualité contre sa paire trois minutes. |

### C. L'échappée (7) : l'arrêt passe de 2 à 19 cartes avec la partie 4

| # | Carte | ◆ | Arrêt | Qui la porte | Jambes | Ce qu'elle fait |
|---|---|---|---|---|---|---|
| 20 | Les poignets vites | 2 | ton échappée | un Sniper | 0 | Il tire avant que le gardien soit prêt : le jeu sûr, lu sur son Tir. |
| 21 | Les jambes de feu | 2 | ton échappée | un Plombier | 1 | Personne ne le rattrape : pas d'accrochage, la chance entière. Lue sur ses jambes, pas son Tir. |
| 22 | L'échappée du plombier | 3 | ton échappée | un joueur ordinaire | 0 | Le gardien n'a jamais étudié ses feintes : une chance fixe, élevée. |
| 23 | Le deux contre zéro | 3 | ton échappée | un Passeur | 0 | Il attend son ailier et lui glisse la rondelle : filet ouvert si la passe se rend. |
| 24 | Le repli | 2 | leur échappée | un Two-way, un Checker ou un Plombier | 1 | Il revient à pleine vitesse : leur échappée devient une chance ordinaire. |
| 25 | Le harpon du gardien | 2 | leur échappée | ton gardien | 0 | Il sort et harponne la rondelle. Lue sur ses Arrêts contre le Jeu du porteur ; raté, le filet est ouvert. |
| 26 | Le crochet du désespoir | 1 | leur échappée | un défenseur Défensif ou Physique | 0 | Il l'accroche par-derrière : plus d'échappée, mais une mineure, ou un tir de pénalité (dit en %). |

« Leur échappée » : aujourd'hui, quand ils partent seuls, tu es à l'arrêt « tenir », noyé parmi 36 cartes. Ces trois cartes ont besoin que le match nomme ce moment (un genre de plus, du côté de la défense). C'est la seule règle neuve de moteur du lot.

### D. Le désavantage (6) : l'arrêt passe de 8 à 27 cartes

| # | Carte | ◆ | Arrêt | Qui la porte | Jambes | Ce qu'elle fait |
|---|---|---|---|---|---|---|
| 27 | Le tueur de punitions | 2 | désavantage | un Checker ou un Two-way | 1 | Il tue la première minute à lui seul : ils lancent beaucoup moins une minute. |
| 28 | La boîte serrée | 3 | désavantage | deux badges défensifs sur la glace (Checker, Two-way, Défensif, Physique) | 0 | Rien ne passe au centre : aucune chance de qualité de la punition. |
| 29 | Les deux cents pieds | 1 | désavantage | un défenseur Défensif ou Physique | 0 | Il dégage jusqu'au fond : trente secondes de punition brûlées. |
| 30 | Le dernier rempart | 3 | désavantage | ton gardien | 0 | Ton meilleur tueur de punitions, c'est lui : dans sa bulle le temps de la punition. |
| 31 | Les changements courts | 2 | désavantage | un Plombier | 0 | Tes tueurs changent aux trente secondes : la punition ne leur coûte aucune jambe. |
| 32 | Les vedettes au banc | 2 | désavantage | ton 3e ou ton 4e trio | 1 | Ce sont eux qui tuent la punition : ton 1er trio garde ses jambes et a une chance à la présence qui suit. |

### E. L'avantage (6) : l'arrêt passe de 11 à 31 cartes

| # | Carte | ◆ | Arrêt | Qui la porte | Jambes | Ce qu'elle fait |
|---|---|---|---|---|---|---|
| 33 | Le parapluie | 4 | avantage | un Offensif, un Sniper et un Passeur sur la glace | 0 | La formation complète : une chance très dangereuse, et tu lances plus toute la punition. |
| 34 | L'homme dans l'enclave | 2 | avantage | un Power forward ou un Sniper | 0 | Planté entre les quatre : un tir sur réception de près. |
| 35 | Les rebonds payants | 2 | avantage, zone | un Physique, un Plombier ou un Bagarreur | 1 | Il reste devant le filet et ramasse : chaque arrêt de leur gardien, deux minutes, laisse une deuxième chance. |
| 36 | La deuxième vague | 2 | avantage | ta 2e unité d'avantage | 0 | Elle commence la punition : une chance pour elle, et ta 1re unité garde ses jambes. |
| 37 | La passe à travers la boîte | 3 | avantage | un Passeur | 0 | Très dangereuse si elle traverse ; coupée, ils partent en échappée à court d'un homme. |
| 38 | L'entrée en retrait | 1 | avantage | un Manieur de rondelle | 0 | La remise derrière à la ligne bleue : l'entrée de zone est réussie, la punition se joue chez eux. |

### F. Les opportunités (8) : un joueur gagne en tir, en passe, en défense

L'idée de JP, précisée le 14 déc. 2026 : *de un shift à plusieurs matchs, intensité variable selon le type de carte, l'impact, le « retour » si ça a aussi un impact négatif*. Donc aucune durée unique : chaque carte a **sa durée**, **son intensité** et, quand elle est forte, **son retour**. La règle que je propose pour les caler : plus c'est court, plus c'est fort ; plus c'est fort, plus le retour mord.

Une opportunité se pose sur **un joueur**. Pour que ça serve l'équipe variée, elle ne se pose **pas sur un joueur Or ou Platine**. Le gain est un axe sur 20 (Tir, Jeu, Défense, Robustesse, Arrêts), lu par le moteur le temps que la carte dure.

| # | Carte | ◆ | Sur qui | Durée | Ce qu'il gagne | Le retour |
|---|---|---|---|---|---|---|
| 39 | La présence de sa vie | 1 | un joueur ordinaire | une présence | +4 Tir | aucun |
| 40 | La chance au premier trio | 2 | un attaquant du 3e ou du 4e trio | une période, avec ton 1er trio | +2 Tir et +2 Jeu | celui qu'il remplace joue en bas et perd autant pour la période |
| 41 | La mission | 2 | un attaquant | un match, contre leur meilleur marqueur | +3 Défense | −2 Tir ce soir : il ne fait que couvrir |
| 42 | Les clés de l'avantage | 2 | un défenseur | un match, à ta 1re unité d'avantage | +3 Jeu en avantage | ses jambes partent plus vite ce soir |
| 43 | Le baptême | 2 | une recrue | trois matchs | +2 Robustesse | une chance de blessure de plus, dite en % |
| 44 | Le départ du substitut | 3 | ton deuxième gardien | trois départs | +2 Arrêts | ton numéro un rouille : −1 Arrêts à son retour, un match |
| 45 | L'élève | 3 | un joueur sans badge Or, dans l'unité d'un Or | cinq matchs | le badge de son modèle, en Bronze | séparés avant la fin, la carte est perdue |
| 46 | Le contrat à gagner | 4 | un de tes cinq plus petits salaires | dix matchs | +2 sur ses deux meilleurs axes | à la fin, son salaire monte d'un cran au plafond |

Les chiffres sont un point de départ, à mesurer en paires. À vérifier avant de coder : le moteur monte déjà un joueur (`_palier`, `_galon`, les mutations de `badgesDeMutation`) ; il faut voir si un gain d'axe temporaire passe par là ou demande un champ neuf. C'est la « tranche 4 » du devis de la main (les cartes posées sur un joueur), dont la liste t'était due.

### G. La loi de la moyenne (3) : plus le joueur est poche, plus la carte est forte

L'idée de JP, son image : Dale Weise premier buteur après dix matchs. Ce sont des cartes **du DG**, jouées au bureau, pas à un arrêt. Tu la poses sur un joueur **quand tu veux** : pendant que tes vedettes sont blessées, avant le rival, pour le dernier droit. Puis le destin reprend ce qu'il a donné.

Le moteur a déjà les deux moitiés : un joueur « sur sa lancée » finit mieux, un joueur « en panne » finit moins bien (`LANCEE`, `lanceeDe`, js/sim.js). La carte force la première, puis la seconde.

| # | Carte | ◆ | Sur qui | Ce qu'elle fait | Ce que le destin reprend |
|---|---|---|---|---|---|
| 47 | La séquence de sa vie | 3 | un patineur | Dix matchs sur sa lancée. Très forte sur un Soutien, forte sur un Régulier, faible sur un Pilier, rien sur une Étoile ou un Phénomène. | Après les dix matchs, il est en panne le reste de la saison. Les séries repartent à neuf. |
| 48 | Le substitut qui vole le filet | 3 | ton deuxième gardien | Cinq départs où il arrête tout ce qu'un numéro un arrête. | Ensuite, il garde sous son niveau le reste de la saison. |
| 49 | Le trio de l'heure | 4 | ton 3e ou ton 4e trio | Les trois sur leur lancée pendant cinq matchs. | Les trois en panne les dix matchs suivants. |

Une par run pour la 47 et la 49 (elles sortent du paquet une fois posées). L'écran de l'Alignement dit déjà « sur sa lancée » en vert et « en panne » en rouge : rien de neuf à apprendre.

### H. La banque de situations vraies (18, à choisir)

JP : *trouve plein de situations du genre à tourner en cartes*. Chacune part d'une histoire vraie de la ligue ; la carte garde un nom de métier et n'importe quel joueur du bon profil la porte. Elles ne sont pas comptées dans les 51 : tu coches celles que tu veux. Les faits sont cités de mémoire et se vérifient avant d'écrire le texte d'une carte.

| # | L'histoire vraie | La carte | Qui la porte | Ce qu'elle ferait |
|---|---|---|---|---|
| H1 | David Ayres, chauffeur de surfaceuse, gagne un match devant le filet de la Caroline (2020) | Le gardien d'urgence | personne : tes deux gardiens sont blessés ou sortis | Un inconnu garde le filet. Tes patineurs bloquent tout : ils lancent beaucoup moins, tes jambes partent plus vite. |
| H2 | Andrew Hammond, substitut, 20 victoires en 23 départs (2015) | (c'est la carte 48) | ton deuxième gardien | |
| H3 | Fernando Pisani (2006), John Druce (1990) : un joueur de soutien devient marqueur le temps d'un printemps | Le héros du printemps | un Soutien ou un Régulier, en séries | Sur sa lancée pour une ronde. Pas de rechute : la saison est finie. |
| H4 | Maxime Talbot, deux buts au septième match de la finale (2009) | Le septième match | un joueur ordinaire, match décisif d'une série | Une chance très dangereuse, une fois. |
| H5 | Jonathan Cheechoo, 56 buts à côté de Joe Thornton (2005-06) | L'ailier du grand centre | un ailier sans badge Or, dans le trio d'un Passeur Or ou Platine | Sa finition se lit un niveau plus haut tant qu'ils jouent ensemble. Séparés, elle retombe. |
| H6 | Gregory Campbell finit sa présence en désavantage sur une jambe cassée (2013) | Finir sa présence | un Checker ou un Plombier, en désavantage | Le tir est bloqué et la punition tuée. Il est blessé pour vrai. |
| H7 | Bob Baun marque en prolongation sur une cheville cassée (1964) | Sur une jambe | un joueur blessé léger ou à bout de jambes | Il joue quand même : une chance en prolongation, et son absence s'allonge. |
| H8 | Patrice Bergeron joue la finale amoché (2013) | Jouer amoché | un Two-way | Il garde sa Défense entière malgré des jambes basses, ce soir. Il le paie demain. |
| H9 | La Grind Line de Detroit (Draper, Maltby, McCarty) contre les premiers trios | Le trio qui dérange | ton 4e trio, s'il a deux badges de soutien | Envoyé contre leur 1er trio toute une période : leurs vedettes perdent leurs jambes. |
| H10 | John Scott, bagarreur élu au match des étoiles par les partisans, nommé joueur du match (2016) | Le vote des partisans | un Bagarreur | À domicile, la foule le réclame : une chance pour lui, et si elle rentre, tout ton club lance plus cinq minutes. |
| H11 | Brian Skrudland marque après neuf secondes de prolongation (1986) | Neuf secondes | un Checker ou ton centre de 3e ou 4e trio | Jouée à la mise en jeu d'ouverture d'une prolongation : une chance immédiate. |
| H12 | Doug Jarvis, 964 matchs de suite sans en manquer un | L'homme de fer | un joueur qui a joué tous tes matchs de la run | Ses jambes partent moins vite. La séquence brisée, la carte dort. |
| H13 | Paul Byron, réclamé au ballottage, devient marqueur de vingt buts | Le ballottage payant | un prêt du ballottage | Il joue pour rester dans la ligue : son unité lance plus tant qu'il est chez toi. |
| H14 | Les « mal-aimés » de Vegas, laissés par leurs clubs, en finale dès la première année (2018) | Les mal-aimés | compte tes joueurs signés par une porte | Contre le club d'où vient l'un d'eux : il a quelque chose à prouver, une chance pour lui. |
| H15 | Marek Malik, défenseur, marque entre ses jambes au quinzième tour des tirs de barrage (2005) | Le quinzième tireur | ton patineur le moins coté | En tirs de barrage, s'il y en a : personne ne le connaît, sa chance est celle d'un bon tireur. |
| H16 | Brent Burns, Dustin Byfuglien : un défenseur envoyé à l'aile | Le défenseur à l'aile | un défenseur Offensif ou Physique | Il saute avec un trio pour une présence : une chance de près, et ta paire joue à un de moins bien. |
| H17 | Sean Avery agite son bâton devant Martin Brodeur (2008), la ligue écrit une règle le lendemain | Le bâton dans le visage | un Bagarreur ou un Plombier, en avantage | Leur gardien ne voit rien deux minutes. Vu, une mineure. Pour plus tard dans la run : c'est du fantasque. |
| H18 | Steve Smith marque dans son propre filet (1986) | Le but contre son camp | une carte maudite | Elle ne se joue pas : elle prend une place dans ta main. |

### I. Les passifs de répartition (un système, à étudier)

JP : *spécialiste des tours du chapeau, selon les matchs, tir à chier ou tir incroyable*, *pour les marqueurs streakys* ; *chaque année, cibler un 10 % de joueurs avec un passif du genre, qui change pas leurs stats sur l'année, mais comment c'est « réparti »*.

Un passif ne rend pas un joueur plus fort : il déplace ses buts. Sa moyenne sur la saison reste la même, c'est écrit sur sa carte, et c'est toi qui en tires parti (quand l'habiller, contre qui, à quel trio).

| Passif | Ce qu'il déplace | D'où on le lirait |
|---|---|---|
| Le marqueur par séquences | Un soir sur trois, son tir est incroyable ; les autres soirs, il ne touche à rien. Même total. | ses buts match par match : plus de matchs de deux buts et plus, et plus de disettes, que le hasard |
| Le lent à partir | Faible le premier quart, fort le dernier | ses points par mois |
| Le joueur de domicile | Meilleur chez toi, moins bon sur la route | ses points à domicile et à l'étranger |
| Le joueur de troisième période | Ses buts arrivent tard | ses buts par période |
| Le joueur de séries | Sous sa moyenne en saison, au-dessus au printemps | ses points par match en séries contre sa saison |
| Le spécialiste de l'avantage | Presque tous ses points à cinq contre quatre | ses points en avantage |

Deux choses à vérifier avant de promettre quoi que ce soit, et je ne les ai pas regardées :

1. **Les données.** Les trois derniers se lisent probablement dans ce qu'on a déjà par saison. Les trois premiers demandent les matchs un par un de chaque joueur (l'API de la LNH les donne), donc un script de données neuf et une colonne de plus dans les shards. C'est le terrain de `.claude/rules/donnees.md`.
2. **Le moteur.** Il faut un multiplicateur de finition par match dont la moyenne vaut exactement 1, et un juge qui prouve que le total de la saison ne bouge pas. La lancée (`LANCEE`) fait déjà quelque chose de voisin.

C'est un chantier à part, plus gros que le lot de cartes. Je propose de le sortir en devis séparé après ce lot, et d'y brancher ensuite les cartes qui s'en servent (« Le soir de son tour du chapeau » : jouée sur un marqueur par séquences, elle te dit avant le match si c'est un bon soir).

## 4. Les cartes qui existent et qui changent (environ 75)

### 4.1 Un métier sur 40 cartes qui n'en ont pas

Le texte de ces cartes parle déjà d'un défenseur, d'un tireur ou d'un dur, mais n'importe qui les joue. On leur donne le badge que leur texte décrit.

| Badge ou position | Cartes |
|---|---|
| Offensif (D) | Le tir de la pointe, La montée du défenseur, La deuxième vague (deuxvag), La feinte du tir frappé, Le but en vol |
| Manieur de rondelle (D) | La sortie de zone, La passe de la ligne rouge, La passe de deux lignes, La passe de bande |
| Défensif (D) | Couvrir qui ?, Le bon écart, Le dégagement, La rondelle rabattue |
| Physique (D) | Le harponnage, Le coup de genou, La mise en échec par-derrière, Le filet décroché |
| Passeur | Le deux contre un, La passe transversale, Derrière le filet, Le relais |
| Sniper | Dans la lucarne, Entre les jambières, Le tir dans les patins, Le but à la sirène, Le gardien en déséquilibre |
| Power forward | Le tir dans le trafic, Le rebond, La déviation, Bousculer le gardien |
| Plombier | L'échec avant, Le changement à la volée, La contre-attaque, Le surnombre, Le jeu robuste dès la première présence |
| Two-way, Checker | Le couvercle, En contrôle, Le chef du vestiaire |
| Centre (position) | La mise en jeu gagnée, La mise en jeu trichée |

Après ça : 75 cartes sur 175 demandent un métier, et chaque badge en a au moins sept.

### 4.2 Les arrêts vides se remplissent avec des cartes que tu as déjà

- **Ton échappée** s'ajoute à 10 cartes : L'échappée, Seul devant le gardien, Entre les jambières, Dans la lucarne, La spinorama, Le Michigan, Le Démon blond, Le joueur qui sort du cachot, La passe de la ligne rouge, Le défenseur au tir de pénalité.
- **Le désavantage** s'ajoute à 11 cartes : Couvrir qui ?, Le dégagement, Le bon écart, Le lob de la ligne rouge, Le dégagement par la vitre, Le gardien qui prend son temps, La lettre, Le papillon, Le grand gardien, La muraille, Le match parfait. Avec les numéros 6, 17 et 19 d'en haut.
- **L'avantage** s'ajoute à 12 cartes : Le tir de la pointe, La passe transversale, La mise en jeu gagnée, Derrière le filet, Le tir dans le trafic, Le rebond, Le tir dans les patins, Dans la lucarne, Le relais, La passe aveugle, La chimie, Le A sur le chandail. Avec les numéros 14, 17 et 35.

### 4.3 Les jambes sur 24 cartes de plus

- **Un cran (8)** : L'échec avant, Le jeu de la bande, La contre-attaque, Le surnombre, Le changement à la volée, Le un contre un, L'entrée de zone (porter), La montée du défenseur, La deuxième vague, La réplique en trente secondes, Le jeu robuste, L'instigateur, Le but en désavantage, La spinorama, La vitesse, Les jambes fraîches.
- **Deux crans (16)** : Vider le réservoir, Tout sur le rouge, Le trois contre trois, Le six contre quatre (aujourd'hui, ces cartes « vident » le trio en mots seulement).
- **Elles en rendent un** (JP : *des cartes aident à récupérer*) : Coincer à la bande, Geler la rondelle, Le gardien qui prend son temps, Le lob de la ligne rouge. Le temps d'arrêt en rend déjà.

Après ça, avec les cartes neuves : 49 cartes touchent aux jambes, contre 9.

## 5. Ce que ça donne, compté

| | Aujourd'hui | Après |
|---|---|---|
| Cartes | 175 | 226 |
| Cartes branchées sur un métier, une position ou une unité | 35 (20 %) | 119 (54 %) |
| Cartes qui touchent aux jambes | 9 | 49 |
| Cartes faites pour un joueur ordinaire ou pour la profondeur | 1 | 28 |
| Échappée / désavantage / avantage | 2 / 8 / 11 | 19 / 27 / 31 |

## 6. Ce qui reste à trancher

1. ~~La porte des 40 cartes de 4.1~~ **Tranché par JP (14 déc. 2026, sur carte) : souple.** Tout le monde peut jouer la carte ; le bon badge la joue forte.
2. ~~La durée d'une opportunité~~ **Tranché par JP (14 déc. 2026) : chaque carte a la sienne**, d'une présence à plusieurs matchs, avec son intensité et son retour.
3. **La rechute de « La séquence de sa vie »** : le reste de la saison (ton idée, proposée telle quelle), ou autant de matchs que la séquence.
4. Le nom de l'arrêt « leur échappée » à l'écran, quand on y sera.

## 7. Comment ça se prouve

- **En paires, en Rogue** (`mesure_run`, 64 graines, 3 fils) : un club « tout en vedettes » contre un club « varié » de même masse salariale. Aujourd'hui, le club de vedettes devrait gagner ; la cible est que le club varié fasse au moins aussi bien.
- **Chaque carte neuve contre une carte du même niveau** (`check_pouvoirs`) : aucune ne dépasse la borne de son niveau.
- **Un juge neuf** qui compte, par arrêt et par badge, les cartes de `CARTES` : aucun arrêt sous 15 cartes, aucun badge sous 7. Il empêche le trou de revenir.
- **Le taux d'arrêts sans carte jouable**, avant et après (38 % aujourd'hui).

## 8. L'ordre de travail (quatre tranches, chacune sa PR)

1. Les retouches de la partie 4 (métiers, arrêts, jambes) et le juge. Aucune carte neuve : on mesure d'abord ce que le branchement change.
2. Les ouvriers et les métiers oubliés (A et B, 21 cartes).
3. Les arrêts vides (C, D et E, 19 cartes), avec « leur échappée ».
4. Les opportunités et la loi de la moyenne (F et G, 11 cartes), après la vérification du moteur.
5. Les situations vraies que tu auras cochées (H).

Ça part de main une fois la PR 490 fusionnée : les prix en jambes dépendent de sa barre sur 100.

## 9. La tranche 1, telle que codée (15 déc. 2026, 4.38.0)

- **Le métier, porte souple** : 38 cartes portent `metier` (les 36 des huit badges du tableau 4.1, plus Le couvercle, En contrôle et Le chef du vestiaire pour Two-way et Checker). `REGLE.METIER` vaut 0,08 par palier : Bronze +8 %, Platine +32 % sur le danger d'une chance ou la part des tirs d'un effet. La fiche dit « forte : Untel, Offensif » et la face porte ★.
- **Pas fait, et pourquoi** : les deux cartes de mise en jeu (le centre). Tout trio a un centre, la porte souple n'y distinguerait personne. Elles attendent « Le centre de mises en jeu » (carte 17), qui lit le Jeu du centre.
- **Les arrêts** : échappée 2 → 12, désavantage 8 → 19, avantage 11 → 24.
- **Les jambes** : 15 cartes à un cran (Les jambes fraîches retirée de la liste : elle récompense des jambes hautes, la faire payer se contredit), 2 à deux crans (Le trois contre trois, Le six contre quatre ; Tout sur le rouge payait déjà ; Vider le réservoir attend, c'est une carte de base qui paierait le mauvais trio), 4 qui en rendent un. Le coût s'affichait en crans (« −1 de jambes » pour 8) : il se dit maintenant en jambes.
- **Le juge** : `check_metiers` (dans `tout.mjs`, 5 s).
- **Mesuré**, 64 saisons du bâtisseur en bêta, mêmes graines : 111,2 points (σ 21,0) sur main, 109,6 (σ 22,6) avec la tranche ; 86 % en séries des deux côtés ; 0 puis 1 Coupe. Dans le bruit : l'adversaire joue les mêmes cartes par les mêmes règles.
- **Pas mesuré** : le club varié contre le club de vedettes à masse égale (§ 7). Il demande un harnais neuf et prend son sens avec les cartes d'ouvrier de la tranche 2.

## 10. La tranche 2, telle que codée (16 déc. 2026, 4.39.0)

**Dix-huit cartes neuves** (175 → 193), toutes à condition : la condition remplie, la carte fait son effet ; sinon presque rien, et la fiche dit pourquoi.

- **Les ouvriers (12)** : Le plombier, Le but de garage, Le héros obscur, La présence qui brasse, Le sacrifice, La troisième paire tient, Le porteur d'eau, Le trio de plombiers, Rouler quatre trios, Chacun son métier, Manger la bande, Des mains de premier trio.
- **Les métiers oubliés (6)** : Le quart-arrière, Le tic-tac-toe, L'homme de confiance, Le trio de couverture, Le centre de mises en jeu, Le défenseur à la maison.

**Les écarts au devis**

- « La présence d'énergie » s'appelle **La présence qui brasse** : « énergie » n'est plus un mot de l'écran (`check_clarte`).
- **Trois cartes attendent**, parce que le match ne lit pas ce qu'il leur faut : Le gars au minimum (le salaire vit dans la run, pas au match), La recrue qui veut rester (on connaît les matchs en carrière d'un joueur, pas son année recrue), Le substitut (le match à cartes ne change pas de gardien). Chacune demande un petit chantier de moteur ou de données, à faire avec la tranche 4.
- **Chacun son métier** compte les badges **Argent ou mieux**. Mesuré sur 40 clubs de la ligue : en comptant le Bronze, 25 clubs sur 40 avaient déjà dix badges différents, la carte aurait été d'office. À l'Argent, 38 clubs sur 40 en ont six, 24 en ont huit, 9 en ont dix.
- **Une chance « fixe »** (Le but de garage, Des mains de premier trio) n'existe pas dans le moteur : une chance passe toujours par la finition du tireur. Ces cartes donnent une chance plus dangereuse (un facteur plus haut), ce qui compense sans effacer l'écart.
- **Le sacrifice et Manger la bande** coûtent des jambes au joueur (4 de plus que l'unité), pas un dé de blessure : le dé de blessure d'une carte passe par la mesure, à voir avec JP.
- Aucune icône neuve : les dix-huit reprennent des pictogrammes déjà dessinés au trait.

**Mesuré**

- 64 saisons du bâtisseur en bêta, mêmes graines : 111,2 points sur main, 109,6 à la tranche 1, **109,3** à la tranche 2 (σ 25,6) ; en séries 86 %, 86 %, 80 % (55, 55 et 51 runs sur 64). Dans le bruit. La borne des galons sort rouge en bêta (le jeu blanc dans 86 % des runs pour 85 % permis ; 83 % sur main, 80 % à la tranche 1) : c'est à la limite depuis avant, le CI ne juge pas la bêta, à surveiller.
- 40 clubs de la ligue : 34 ont un trio de trois badges de soutien sans Sniper ni Passeur, 39 un Plombier ou un Checker en bas, 36 un Défensif, 35 un Offensif, 34 un trio où un badge Or joue avec un joueur ordinaire. Aucune carte n'est morte pour un vrai club, aucune n'est d'office.
- **240 matchs en paires** (six runs du bâtisseur, un soir sur deux, le robot qui lit joue les cartes), trois paquets de vingt cartes sur les mêmes clubs :

| Paquet | Buts pour | Buts contre | Écart | Victoires | Cartes jouées |
|---|---|---|---|---|---|
| Aucune carte | 3,15 | 2,33 | +0,81 | 153 | (les options d'office) |
| 18 cartes « ton meilleur tireur » | 3,26 | 2,50 | +0,76 | 156 | 4,3 |
| Les 18 cartes neuves | 2,85 | 2,25 | +0,60 | 144 | 3,8 |

Deux choses à en retenir, sans les grossir (à 240 matchs, l'écart se lit à environ ±0,2) :

1. **Les cartes d'ouvrier ferment le jeu plus qu'elles ne marquent** : moins de buts pour, moins de buts contre. Elles ne sont pas plus fortes que les cartes de vedette, plutôt un peu en dessous. Si JP veut qu'un club varié gagne plus, il faudra les monter, mesure à l'appui.
2. **Un paquet de vingt cartes ne fait pas mieux qu'aucune carte.** Ce n'est pas de ce lot : c'est vrai aussi du paquet de vedettes. Les options d'office du robot valent autant que ses cartes pigées. C'est le constat le plus important de la mesure, et il regarde le match à cartes entier.

**Pas mesuré** : le club varié contre le club de vedettes à masse égale. Il faut bâtir deux clubs à la main sous le même plafond ; les 240 matchs ci-dessus comparent les cartes, pas les clubs.
