# V35 · Les familles : des listes de cartes, en concepts

11 déc. 2026. La demande de JP : *faire des listes de cartes pour toutes ces catégories, sans faire les maths, faire les concepts*. Ce document prolonge `docs/refonte-v35-familles.md`, et c'est « Tranché par JP (11 déc. 2026) » qui fait foi. Il ne pose **aucun chiffre d'équilibre**. Un risque y est « petit » ou « gros » ; une chance qui s'affichera en % y est dite « en % », sans sa valeur. Tout se mesure avant d'entrer (`BETA=1 mesure_run`, en paires).

**La deuxième vague** (même jour ; JP : *T'as compris ce que je veux, mais je veux une banque plus maximaliste encore*). Les 184 cartes de la première liste restent. Chaque famille passe à 40 cartes, sous « La deuxième vague ». Douze familles neuves s'ajoutent (parties 13 à 24, 222 cartes), puis 40 combos nommés (partie 25). Au total, **702 cartes**. Les formes d'effet à la Balatro sont expliquées à la partie 0. La tricherie, la violence, l'audace et les exceptions de la ligue sont semées dans chaque famille.

Rien n'est tranché ici. Les cartes marquées **[à poser]** touchent à une décision de jeu que JP prend (CLAUDE.md, « Une décision de design se demande »). Celles marquées **[mécanique neuve]** demandent une chose que le moteur ne joue pas encore.

---

## 0. Comment lire une carte

**Sa ligne de tête** : le nom, puis *la famille · sa façon de s'appliquer · ce qu'elle coûte*.

**Les façons de s'appliquer**, à la Slay the Spire :

| Façon | Ce que ça veut dire ici |
|---|---|
| **Une fois** | elle se joue, puis elle part de la collection (un consommable, un contrat) |
| **Posée · run** | elle reste en place toute la run (une pièce de banc, un membre du personnel) |
| **Posée · match** | elle colore le match au complet, du premier au dernier sifflet (un plan de match) |
| **S'épuise** | jouée au match, elle sort du paquet jusqu'à la fin du match ; elle revient au suivant (l'*Exhaust* de Slay the Spire) |
| **En réaction** | elle attend sa chose (un but contre, une blessure, une carte du destin) et se joue à ce moment-là, sinon jamais |
| **À charges** | elle a quelques usages, dépensés pour de bon (la ceinture des adjoints, tranché) |
| **En main** | gagnée en jouant, gardée, jouée quand tu veux (tranché pour les événements) |

**Ce qu'elle coûte** (tranché : la ressource, ce sont des décisions) :

- **coach ×N** : des décisions du coach, au match (le paquet, la main de quatre) ;
- **DG ×N** : des décisions du DG, au bureau (Ce soir, la Masse, l'Alignement) ;
- et parfois, à côté, des **jetons**, de **l'espace** sous le plafond, des **jambes**, ou **un risque** dit en % sur la face.

Le nombre de décisions par soir et leur partage entre le coach et le DG restent à proposer, chiffrés (« Tranché », dernier point). Ici, une carte dit seulement si elle est **légère** (×1), **lourde** (×2) ou **gratuite** (×0, souvent parce qu'elle a un prix ailleurs).

**Les autres lignes**, quand elles existent :

- **Fait** : ce qu'elle fait, en mots, sur une chose que la simulation connaît.
- **Prix** : son risque ou ce qu'on y perd.
- **Brise** : la règle du jeu, ou de la vraie ligue, qu'elle défie.
- **Saveur** : la vraie histoire de hockey derrière. Un fait public, raconté tel quel ; jamais un mal inventé.
- **Image** : la piste d'image quand une vraie histoire l'inspire (partie 26).
- **Combo** : la carte avec qui elle fait plus que la somme des deux.

**Ce que le moteur connaît**, et rien d'autre (« jamais une force cachée ») : les trios et les paires ; les jambes et le souffle ; les tirs (le volume), la finition, la défense ; les punitions (la mineure, le cachot, l'avantage et le désavantage) ; la bagarre (Le policier) ; les blessures, les absents, les finis ; le gardien (son % d'arrêts, le partant et l'auxiliaire, le filet retiré et le filet désert, `six`, js/combat.js) ; la fusillade ; la pioche, la main et la défausse du match à cartes ; les moments (`MOMENTS_SI`, js/sim.js) et les soirs (`SOIRS`, js/combat.js) ; le plafond, la masse, le rachat ; les jetons ; la cédule et ses dos-à-dos ; les portes, les pochettes, le ballottage et ses prêts ; les badges et leurs paliers ; les éditions ; la lancée et le doute.

**Les formes d'effet, à la Balatro** (la deuxième vague ; JP : *une banque plus maximaliste encore*). Une carte qui en a une la porte entre crochets dans sa ligne de tête :

| Marque | Ce que ça veut dire |
|---|---|
| **[multiplie]** | elle multiplie un canal, une marche ou une autre carte au lieu d'additionner ; la borne `BORNE_DU_CANAL` (×3) tient, sinon [à poser] |
| **[grandit]** | elle se nourrit de ce qui arrive dans la run (un but en désavantage, un blanchissage, une victoire de suite) et grandit ; souvent elle se brise quand le compte tombe |
| **[transforme]** | elle change la nature, la façon ou le coût d'une autre carte |
| **[combo seul]** | seule, elle ne vaut rien ; avec la bonne carte, elle devient folle |
| **[règle de saison]** | elle change une règle de la ligue pour tous les clubs de ta run (famille 22) |
| **[se brise]** | elle se détruit (de la collection, du paquet ou de la run) pour un gros coup |
| **[époque]** | son effet change selon la saison du joueur nommé, ou de ton entraîneur (le club de 1977 ou de 2024) ; le moteur sait déjà lire la saison, il normalise par elle |

**Une tuile qui paie** : une carte avec un prix certain et un gain certain, comme les malédictions qu'on prend exprès dans Slay the Spire.

**La moyenne, nommée avant d'écrire** (`/hors-moyenne`) : pour chaque famille, une ligne en tête dit la réponse qui venait d'abord. La liste s'en éloigne pour une raison prise dans le jeu.

---

## 1. Joueurs (40)

> La moyenne ici, c'est « Le Sniper », « Le Tank », « La Recrue » : des archétypes de jeu vidéo avec un +X. Ici, les sortes viennent des badges et du niveau qui existent, les traits de faits vrais (un trophée, une saison), et les évolutions de ce que le joueur fait chez toi.

### Les sortes : ce qu'une carte de joueur est, au fond

- **Le gars de série** — *Joueurs · posée · run · rien de plus que son salaire*
  Fait : un Régulier au salaire modeste qui, en séries, joue comme le Pilier de son badge. Le moteur lit son badge au palier du dessus dès le premier match de séries.
  Saveur : le marqueur du printemps qui n'avait rien fait l'hiver. Combo : **La semaine de la barbe** (Événements en main).
- **Le vétéran de la tournée d'adieu** — *Joueurs · posée · run · DG ×1 à la signature*
  Fait : son badge descend d'un palier, mais tout son trio prend moins de punitions (la discipline de la ligne).
  Prix : il s'use plus vite les soirs de dos-à-dos. Combo : **Les vétérans** (Stratégies).
- **Le plombier de luxe** — *Joueurs · posée · run*
  Fait : un 🪠 qui compte double à la pièce « les cols bleus », et qui ne coûte presque rien au plafond.
  Saveur : la « Grind Line » de Détroit, de la fin des années 1990. Combo : **L'heure du 4e trio** (Jeux), **Rouler quatre trios** (Stratégies).
- **Le gardien de la Zamboni** — *Joueurs · une fois · gratuit*
  Fait : un gardien d'urgence, pris dans les gradins, qui garde ton filet le temps d'un match où tes deux gardiens manquent. Faible, sans salaire, il ne compte ni au plafond ni au banc.
  Brise : la règle de la vraie ligue, le gardien d'urgence. Saveur : David Ayres, chauffeur de surfaceuse à Toronto, gagne un match pour la Caroline le 22 février 2020 ; Scott Foster, comptable, ferme la porte 14 minutes pour Chicago le 29 mars 2018. Image : un gardien en masque dépareillé, debout devant une surfaceuse. Combo : **Le gardien sorti à mi-match** (Coups).

### Les traits : ce qu'un vote, une saison ou un fait lui donne

- **Le cœur sur la glace** — *Joueurs · trait · posée · run*
  Fait : quand il est blessé et que sa blessure le permet, il peut **jouer amoché** (`jouerBlesse`, js/sim.js) au lieu de s'asseoir : le canal existe au moteur, le Rogue ne l'offre pas.
  Prix : un risque en % d'aggraver la blessure. Brise : « un blessé s'y assoit » (vocabulaire, *jouer blessé*). Saveur : Bobby Baun marque en prolongation avec une jambe fêlée, finale de 1964. Image : un joueur qui boite vers le banc, le bâton levé.
- **Mains de pierre** — *Joueurs · trait · posée · run*
  Fait : sa finition est basse et ne monte jamais, mais il prend tous les mises en échec et bloque des tirs : il compte double aux pièces de défense.
  Prix : il ne profite pas d'une carte de tir. Combo : **Le tir bloqué** (Jeux d'aujourd'hui).
- **Né pour les gros matchs** — *Joueurs · trait · posée · run*
  Fait : il grave ses galons plus facilement (rival, affiche, élite, séries), et sa lancée démarre au premier but d'un gros match.
  Combo : **Le défi lancé à la radio** (Événements en main).
- **Verre de cristal** — *Joueurs · trait · posée · run · une tuile qui paie*
  Fait : une vedette au salaire réduit au plafond, mais qui se blesse plus souvent que les autres.
  Prix : un gros risque de blessure. Combo : **La liste des blessés** (Consommables), qui transforme sa fragilité en espace.

### Les évolutions : la carte qui change, à la Pokémon

- **De la recrue au porteur du C** — *Joueurs · évolution · run*
  Fait : une recrue (première saison dans les données) qui joue 41 matchs chez toi devient, pour la run, un Pilier de son badge. Les matchs se comptent dans les feuilles.
  Prix : avant, il joue au niveau Soutien. [mécanique neuve] : une évolution qui se déclenche sur un compte de matchs dans la run.
- **La recrue des séries** — *Joueurs · évolution · run*
  Fait : un gardien de la réserve qui gagne un match de séries devient le partant, sans compter ses matchs de saison.
  Brise : la recrue qui ne l'est plus. Saveur : Ken Dryden gagne le Conn Smythe en 1971, puis le Calder en 1972, parce qu'il n'avait joué que six matchs de saison. Image : un gardien grand, appuyé sur son bâton, la tête posée sur ses gants.
- **Le changement de poste** — *Joueurs · évolution · une fois · DG ×2*
  Fait : un défenseur passe à l'avant (ou l'inverse) ; sa pénalité de position disparaît tout de suite au lieu de fondre (`penaliteAdaptee`).
  Prix : il perd un palier de badge la première moitié de son passage. Saveur : Brent Burns, défenseur des Sharks, joue à l'avant en 2013 avant de revenir à la ligne bleue. Combo : **Le trou du soir** (le ballottage) : changer de poste plutôt que réclamer un prêt.
- **Le doublon fondu** — *Joueurs · évolution · pour toujours*
  Fait : la règle qui existe (trois doublons montent la carte d'une édition, `FUSION`), mais au lieu de l'édition on peut choisir un **second badge**, à moitié comme aujourd'hui.
  [à poser] : on touche le patron du cartable.

### Les cartes de joueur qui brisent une règle

- **La recrue à bonis** — *Joueurs · posée · run*
  Fait : une recrue dont les bonis dépassent le plafond sans briser la run ; le dépassement se paie au quart suivant.
  Brise : le plafond n'est jamais dépassé. Saveur : le coussin des bonis de performance des contrats d'entrée, que la LNH reporte à l'année suivante. Combo : **Le coussin des bonis** (Contrats).
- **Le joueur au retour du printemps** — *Joueurs · posée · run*
  Fait : sa carte porte d'avance ce que « Le retour de printemps » donne : sur la liste, il revient pour les séries sans compter à la masse.
  Brise : « joueur en série compte pas sur la masse » (JP). Saveur : Nikita Kucherov, toute la saison 2020-21 sur la liste, revient pour les séries et la Coupe. Image : un joueur en survêtement à la bande, une boîte à cadeaux sur l'épaule ; la photo du joueur de ton club qui la porte, en couleurs passées jusqu'aux séries.
- **Le policier sans permis** — *Joueurs · posée · run*
  Fait : un 👊 qui peut jeter les gants deux fois par match (Le policier), au lieu d'une.
  Prix : à la deuxième, un risque en % d'être chassé du match. Brise : la règle de l'instigateur. Combo : **Le message est passé** (Jeux d'aujourd'hui).
- **Le gars des bonis** — *Joueurs · posée · run*
  Fait : son salaire à la masse est petit, mais chaque but qu'il marque chez toi coûte des jetons à la caisse.
  Brise : un salaire qui se paie en jetons, pas en espace. Combo : **Le contrat de télé** (Contrats), qui ramène des jetons.

### La deuxième vague : les sortes

- **Le Phénomène de 18 ans** — *Joueurs · posée · run* — Fait : il joue au niveau Pilier dès son premier match, mais ses jambes tombent plus vite au troisième quart (le mur de février d'une recrue). Combo : **Le parrain des recrues** (Repêchage).
- **L'ailier de son centre** — *Joueurs · posée · run · [combo seul]* — Fait : seul, un Régulier sans relief. Dans le trio d'un 🅰 Or ou Platine, il prend le palier du badge de son centre. Saveur : les ailiers qui ont vécu de leur centre, Bossy avec Trottier. Combo : **La chimie**.
- **Le défenseur à trente minutes** — *Joueurs · posée · run · [grandit]* — Fait : chaque match où il joue plus de 25 minutes chez toi (le TG de la feuille), sa défense monte d'un cran pour la run. Prix : ses jambes, et le risque de blessure qui monte avec. Combo : **Raccourcir le banc**.
- **Le centre des mises en jeu** — *Joueurs · posée · run · [transforme]* — Fait : quand il est sur la glace, « La mise en jeu gagnée » devient une carte d'attaque et de défense à la fois : elle se joue aussi dans ta zone.
- **Le cinq de Moscou** — *Joueurs · posée · run · [combo seul]* — Fait : seul, un Européen discret. Quand cinq joueurs venus d'URSS ou de Russie habillent ensemble (un trio et une paire), ils jouent comme une seule unité : leurs cartes de passe comptent double. Saveur : la « Russian Five » de Détroit, de 1995 à 1997. Image : cinq chandails rouges dans le même plan, en photo libre ou dessinés. Combo : **Le traducteur** (Adjoints). [mécanique neuve] : le pays d'origine.
- **Le joueur de location** — *Joueurs · une fois · DG ×1* — Fait : signé au dernier quart, il ne compte au plafond que pour les matchs qui restent. Brise : la masse lue à plein. Saveur : les « locations » de la date limite, au salaire au prorata. Combo : **La date limite** (Contrats).
- **Le joueur de concession** — *Joueurs · posée · run · [grandit]* — Fait : il ne sort jamais par l'échange. Chaque rival battu lui laisse une marque, et à la quatrième il joue les séries comme un ★ Phénomène.
- **Le joueur de son temps** — *Joueurs · posée · run · [époque] [multiplie]* — Fait : il compte les joueurs de ton effectif de sa décennie. Leur chimie se multiplie par ce compte, celle des autres non. Combo : **La même décennie** (Stratégies).

### La deuxième vague : les traits

- **Le tueur à court d'un homme** — *Joueurs · trait · posée · run · [grandit]* — Fait : chaque but qu'il marque en désavantage chez toi fait monter sa finition en désavantage, sans plafond dans la run. À cinq, l'adversaire en avantage lance moins quand il est sur la glace. Combo : **Le désavantage agressif** (Stratégies).
- **L'homme des prolongations** — *Joueurs · trait · posée · run · [multiplie]* — Fait : en prolongation, sa finition se multiplie. Saveur : Joe Sakic, huit buts en prolongation en séries, le record de la LNH. Combo : **Les dix prolongations** (Légendes).
- **Le dur à cuire** — *Joueurs · trait · posée · run* — Fait : une petite blessure ne l'arrête jamais. Prix : une grosse le garde plus longtemps.
- **Le chialeur** — *Joueurs · trait · posée · run* — Fait : il tire des punitions et en prend, plus que les autres, les deux. Combo : **Plonger**, **L'entraîneur de l'avantage**.
- **Le distrait défensif** — *Joueurs · trait · posée · run · [transforme]* — Fait : sa finition est haute et la défense de son trio basse. Avec un 🔧 dans son trio, le défaut disparaît et la finition reste.
- **Le gars du vestiaire** — *Joueurs · trait · posée · run · [combo seul]* — Fait : sur la glace, rien. Tant qu'il est dans ton effectif, même en civil, les tuiles du vestiaire perdent leur prix. Combo : **Le vestiaire divisé** (Maudites), qu'il annule.
- **L'Européen tranquille** — *Joueurs · trait · posée · run* — Fait : il ne jette jamais les gants, et son trio ne craint pas « la chasse » (l'intention).

### La deuxième vague : les évolutions

- **De plombier à policier** — *Joueurs · évolution · run · [grandit]* — Fait : un 🪠 qui gagne trois bagarres prend le badge 👊 pour la run.
- **De marqueur à joueur de fond** — *Joueurs · évolution · run* — Fait : après 60 matchs chez toi, il perd un palier de tir et gagne un palier ☯. Saveur : Steve Yzerman, marqueur de 65 buts en 1988-89, gagne le Selke en 2000.
- **Le cocon** — *Joueurs · évolution · run* — Fait : un Soutien laissé en civil tout un quart monte d'un niveau au quart suivant : il s'est entraîné. [mécanique neuve] : une évolution sur un quart passé en civil.
- **Le retour de la retraite** — *Joueurs · évolution · run · [grandit]* — Fait : un ancien de ton cartable revient à une édition de vieillesse ; chaque victoire le rajeunit d'un palier, jusqu'à son meilleur. Saveur : Mario Lemieux sort de sa retraite le 27 décembre 2000 et marque dès son premier match. Image : un chandail sorti d'une boîte, plié.
- **L'éclosion** — *Joueurs · évolution · run* — Fait : un Régulier qui marque trois buts dans un gros match devient Pilier. Combo : **Le choix de 9e ronde** (Repêchage).

### La deuxième vague : celles qui brisent une règle

- **Le junior de neuf matchs** — *Joueurs · posée · quart* — Fait : une recrue joue tes neuf premiers matchs sans compter au plafond. Au dixième, tu choisis : il retourne au junior (il part), ou il reste et son salaire compte. Brise : la masse lue d'avance. Saveur : la règle des neuf matchs des recrues du junior canadien.
- **Le joueur à deux postes** — *Joueurs · posée · run* — Fait : il habille à l'avant, et recule à la ligne bleue quand une paire manque, le même soir. Brise : une case par joueur. Saveur : Dustin Byfuglien, qui a joué aux deux postes. [mécanique neuve].
- **Le contrat à deux volets** — *Joueurs · posée · run* — Fait : en civil, il ne compte qu'en partie au plafond. Brise : le plafond. Saveur : le salaire de la ligue mineure d'un contrat à deux volets ne compte pas au plafond de la LNH. Combo : **La navette de Laval** (Club-école).
- **Le dur de la ligue** — *Joueurs · posée · run · [grandit]* — Fait : chaque bagarre qu'il gagne compte un badge de plus à « les gros » de ton banc. Prix : à chaque bagarre, un risque en % d'inconduite (chassé du match). Brise : la discipline.

---

## 2. Coach (40)

> La moyenne ici, c'est un arbre de talents (« +5 % Attaque ») ou « L'Offensif », « Le Défensif ». Ici, l'entraîneur reste une vraie carte de coach-saison ; ce qui s'ajoute, c'est **sa manie** : un geste de banc qu'on reconnaît d'un vrai coach, qui brise une petite règle du match et qui coûte des décisions du coach. Une manie par entraîneur, tirée avec lui au loto ; elle colore « Laisser le coach faire ».

- **Le magicien des changements** — *Coach · manie · posée · run*
  Fait : une fois par période, il change de trio en plein jeu sans attendre le sifflet (la règle `RESTE` des changements ne le bloque pas).
  Prix : coach ×1 chaque fois. Saveur : Scotty Bowman et ses changements de trio à la volée. Combo : **Le changement à la volée** (Jeux).
- **La serviette blanche** — *Coach · manie · en réaction · coach ×1*
  Fait : après une punition qu'il juge injuste, il fait monter la foule : le club local lance plus pendant cinq minutes, même chez l'adversaire.
  Prix : un risque en % d'une mineure de banc. Saveur : Roger Neilson brandit une serviette blanche au bout d'un bâton contre les arbitres, en séries de 1982 ; les partisans de Vancouver en font leur signe. Image : une serviette blanche au bout d'un bâton, au-dessus d'une bande. Combo : **Une foule en feu** (le soir).
- **Le lecteur du livre** — *Coach · manie · posée · run*
  Fait : une fois par match, il trouve le trou dans la règle : une punition contre toi se sert à la fin de la présence au lieu de tout de suite.
  Brise : l'arbitre. Saveur : Neilson encore, qui lisait le livre des règlements pour en trouver les trous ; la ligue en a récrit plusieurs après lui. Combo : **Le trop de joueurs volontaire** (Coups).
- **Le trappeur** — *Coach · manie · posée · run*
  Fait : « Laisser le coach faire » ferme le centre : ils lancent moins, toi aussi, toute la soirée.
  Prix : un match lent qui se décide à un but. Saveur : Jacques Lemaire et la trappe des Devils, la Coupe de 1995. Image : un schéma de craie sur un tableau noir, trois flèches qui reculent. Combo : **La trappe** (Stratégies), **Le match parfait** (Jeux d'aujourd'hui).
- **Le tireur de gardien** — *Coach · manie · posée · run*
  Fait : la carte de base « Retirer le gardien » se joue bien plus tôt que les dernières minutes (le moment `derniere`).
  Prix : le filet désert. Brise : *sortir gardien super tôt* (JP). Saveur : Patrick Roy, entraîneur de l'Avalanche en 2013-14, retire son gardien plus tôt que tous les autres. Image : un filet vide, un gardien qui file vers le banc. Combo : **Le six contre quatre** (Coups).
- **Le sergent** — *Coach · manie · posée · run*
  Fait : il raccourcit le banc dès qu'un trio fait une erreur : ce trio ne saute plus de la période.
  Prix : les trois autres s'usent plus. Saveur : le « Iron Mike » Keenan des Rangers de 1994, qui gagne la Coupe en serrant la vis. Combo : **Raccourcir le banc** (Stratégies).
- **Le bon père de famille** — *Coach · manie · posée · run*
  Fait : sa règle paie des jetons quand ses quatre trios jouent tous au moins dix minutes (les minutes de la feuille).
  Combo : **Rouler quatre trios** (Stratégies).
- **Le psychologue** — *Coach · manie · en réaction · coach ×1*
  Fait : après un but contre, il coupe le doute : un joueur « en panne » de ton club ne l'est plus pour le match.
  Combo : **La revanche** (Jeux d'aujourd'hui).
- **Laisser le gardien dans le feu** — *Coach · manie · en réaction · coach ×0*
  Fait : il refuse de sortir son gardien malmené ; ce soir-là on perd, mais le gardien revient plus fort (le moteur le dit au % d'arrêts des cinq matchs suivants).
  Prix : un gros risque, la défaite, et une carte du destin qui entre : le vestiaire se fâche. Saveur : le 2 décembre 1995, Patrick Roy laissé devant le filet pour neuf buts contre Détroit ; il est échangé quatre jours plus tard. [à poser] : une tuile qu'on se sert soi-même.
- **Le joueur de cartes** — *Coach · manie · posée · run*
  Fait : sa main de match monte à cinq cartes ; sa pioche s'use plus vite.
  Brise : la main de quatre (V35). Combo : **Le cahier de jeux** (Jeux d'aujourd'hui), **Le jeu su par cœur**.
- **Le cinq de feu** — *Coach · manie · posée · run*
  Fait : sur l'avantage numérique, il envoie cinq attaquants au lieu de quatre et un défenseur.
  Prix : leur échappée en désavantage, plus dangereuse. Combo : **L'entraîneur de l'avantage** (Adjoints).
- **Le coach qui gueule** — *Coach · manie · s'épuise · coach ×1*
  Fait : une engueulade au banc : le trio qui saute retrouve du souffle tout de suite.
  Prix : la prochaine fois, ça marche moins (s'épuise pour le match).
- **Le vieux renard des séries** — *Coach · manie · posée · run*
  Fait : en séries, il voit leur carte d'ouverture avant de jouer la sienne.
  Combo : **La réplique** (plan de match, Stratégies).
- **Le clin d'œil** — *Coach · manie · en réaction · coach ×1*
  Fait : après un arrêt de ton gardien en prolongation, leur prochaine carte de tir est moins dangereuse.
  Saveur : Patrick Roy fait un clin d'œil à Tomas Sandström après un arrêt, finale de 1993. Image : un masque de gardien, un œil fermé. [à poser] : c'est le gardien plus que le coach ; peut aller aux traits de joueur.

### La deuxième vague

- **Le tableau effacé** — *Coach · manie · une fois par match · [se brise]* — Fait : à un entracte, il efface tout : ta main part à la défausse et quatre cartes neuves arrivent. Prix : chaque adjoint de ta ceinture perd une charge.
- **Le coach chanceux** — *Coach · manie · posée · run · [grandit]* — Fait : chaque victoire en prolongation lui laisse une marque. À trois, sa règle paie le double. Saveur : Jacques Demers et ses dix prolongations de 1993. Combo : **L'homme des prolongations**.
- **Le vieux de la vieille** — *Coach · manie · posée · run · [époque]* — Fait : entraîneur d'avant 1990, il roule trois trios et son premier ne s'use pas plus que les autres. Prix : pour un entraîneur d'après 2005, la manie coûte le double de décisions (la ligue a changé).
- **Le coach des chiffres** — *Coach · manie · posée · run · [époque] [grandit]* — Fait : entraîneur d'après 2010, il compte les tirs. Chaque match où tu lances plus qu'eux lui laisse une marque, et ses marques font monter ta pièce de tir. Combo : **Les tireurs** (pièce d'aujourd'hui).
- **Le Frelon déchaîné** — *Coach · manie · posée · match · [transforme]* — Fait : tes cartes de défense deviennent des cartes d'attaque, avec le même effet retourné : « L'ombre » sur leur gardien, « Le tir bloqué » devient un tir. Prix : tu ne fermes plus rien.
- **Le brasseur de cage** — *Coach · manie · posée · séries* — Fait : en séries, après chaque défaite, il change de gardien ; le nouveau garde mieux son premier match.
- **Le coach intérimaire** — *Coach · une fois · DG ×1* — Fait : il remplace ton entraîneur après un cœur perdu. Ses cinq premiers matchs, ton club joue au-dessus de lui (le rebond du nouveau coach) ; puis, sa propre manie. Saveur : Craig Berube remplace Mike Yeo en novembre 2018 ; les Blues gagnent la Coupe en juin. Combo : **Gloria** (Superstitions).
- **Le trio de la mort** — *Coach · manie · posée · match · [multiplie]* — Fait : un seul trio colle leur vedette toute la soirée : l'effet de « L'ombre » se multiplie. Prix : ce trio n'attaque plus.
- **Le protecteur** — *Coach · manie · en réaction · coach ×0* — Fait : chaque fois qu'on frappe ton meilleur joueur, ton 👊 joue « Le policier » sans payer. Brise : la règle de l'instigateur. Combo : **Le policier sans permis**.
- **Le cracheur de feu** — *Coach · manie · posée · run · un risque en %* — Fait : au premier sifflet contesté, il peut se faire chasser : son adjoint prend le banc, tes cartes coûtent moins, mais « Laisser le coach faire » n'existe plus jusqu'à la fin.
- **Le maître des entractes** — *Coach · manie · posée · run* — Fait : à chaque entracte, une carte de ta défausse revient en main, au choix.
- **Le patient** — *Coach · manie · posée · run · [grandit]* — Fait : il ne joue rien en première période. Chaque carte gardée en première devient une décision gratuite en troisième.
- **Le joueur de poker** — *Coach · manie · s'épuise · coach ×0 · un risque* — Fait : une carte jouée face cachée : leur coach ne sait pas ce qui vient, et leurs adjoints ne peuvent pas y répondre. Prix : tu ne sais pas laquelle de ta main part (elle est tirée).
- **Le coach qui gueule à l'arbitre** — *Coach · manie · en réaction · coach ×1 · un risque en %* — Fait : après une mineure contre toi, la prochaine punition ira à eux (l'arbitre se rattrape). Prix : sinon une mineure de banc. [à poser].
- **Le coach des dos-à-dos** — *Coach · manie · posée · run* — Fait : les soirs de dos-à-dos, ton auxiliaire garde d'office et ton partant ne s'use pas la veille.
- **Le temps d'arrêt de trop** — *Coach · manie · posée · run* — Fait : deux temps d'arrêt par match. Brise : un par match, la règle de la ligue.
- **Le coach monté du club-école** — *Coach · manie · posée · run* — Fait : il connaît tes jeunes : tes recrues et tes prêts du ballottage jouent un palier au-dessus de leur badge. Combo : **La navette de Laval**.
- **L'ancienne école** — *Coach · manie · posée · run · [époque]* — Fait : entraîneur d'avant 1980, il ne lit pas les jambes : aucune marque rouge à l'Alignement, et ses joueurs fatigués jouent quand même. Prix : ils s'usent plus.
- **Le coach muet** — *Coach · manie · posée · run* — Fait : il ne parle jamais aux journalistes : aucune carte de presse du destin ne vise ton club. Prix : aucune carte des Médias ne se joue chez toi.
- **Le coach qui prend des notes** — *Coach · manie · posée · run* — Fait : après une défaite contre un club, le prochain match contre lui s'ouvre avec la vue « Le duel », même un soir ordinaire.
- **La dernière Coupe** — *Coach · manie · une fois · rare* — Fait : s'il gagne la Coupe, il prend sa retraite : ton prochain entraîneur part de sa maîtrise. Saveur : Scotty Bowman se retire au soir de sa neuvième Coupe d'entraîneur, en 2002. [à poser] : un effet d'une run à l'autre.
- **Le fanatique du système** — *Coach · manie · posée · run · [transforme]* — Fait : un seul plan de match devient gratuit, mais tu dois le jouer à chaque match de la run.
- **Le coach de la fusillade** — *Coach · manie · posée · run · [multiplie]* — Fait : en fusillade, chaque arrêt de ton gardien multiplie le danger de ton tireur suivant.
- **Le coach qui lance sa recrue** — *Coach · manie · en réaction · coach ×1 · un risque* — Fait : dans un gros match, il envoie sa recrue en prolongation : elle joue Pilier, ou elle gèle, dit en %.
- **Le maître des confrontations** — *Coach · manie · posée · run* — Fait : à domicile, il colle ton trio de défense contre leur tête à chaque présence, sans payer de décision (la dernière décision du club local).
- **La tourmente** — *Coach · manie · posée · run · [grandit]* — Fait : après un cœur perdu, sa règle paie le triple au quart suivant ; le proprio l'a dans sa mire et lui aussi le sait.

---

## 3. Adjoints (40)

> La moyenne ici, c'est « l'adjoint offensif » et « l'adjoint défensif », un pour chaque canal. Ici, un adjoint est un **métier de banc** de la vraie ligue, joué à un arrêt de son genre ; tranché, son niveau est **la force de son effet**. Les huit d'aujourd'hui restent (le vidéo, le préparateur, l'entraîneur des gardiens, de l'avantage, du désavantage, des mises en jeu, l'éclaireur, le temps d'arrêt).

- **La galerie de presse** — *Adjoints · à charges · coach ×1*
  Fait : l'adjoint d'en haut voit leur trio de tête : ta prochaine carte « L'ombre » ou « Couvrir qui ? » vise le bon joueur sans le nommer toi-même, et rend plus.
  Saveur : les adjoints qui regardent le match de la galerie, un casque d'écoute sur la tête. Image : une galerie de presse, un casque, une feuille de notes.
- **L'entraîneur des défenseurs** — *Adjoints · à charges · coach ×1*
  Fait : une paire qui s'enlise reprend ses jambes à son prochain retour au banc ; plus son niveau est haut, plus elle en reprend.
- **Le gars des changements** — *Adjoints · à charges · coach ×0*
  Fait : il gère la porte du banc ; ton prochain changement ne peut jamais causer « trop de joueurs ».
  Prix : rien, sinon la charge. Combo : **Le magicien des changements** (Coach).
- **L'entraîneur de la fusillade** — *Adjoints · à charges · coach ×1*
  Fait : en fusillade, tu choisis ton tireur et lis la tendance de leur gardien : ton tir est plus dangereux.
  Saveur : les cahiers des gardiens adverses que les clubs tiennent pour les tirs de barrage.
- **Le motivateur** — *Adjoints · à charges · coach ×1*
  Fait : à l'entracte, si tu tires de l'arrière, ton club lance plus en début de période.
- **L'espion du réchauffement** — *Adjoints · à charges · coach ×1*
  Fait : il regarde leur réchauffement : tu sais lequel de leurs gardiens commence avant de bâtir ta main.
  Combo : **Leur substitut devant le filet** (le soir).
- **L'aiguiseur** — *Adjoints · à charges · coach ×0*
  Fait : un joueur dont le patin a cassé reste sur la glace : la charge annule une perte de présence d'un de tes joueurs (un patin, un bâton cassé). [mécanique neuve] : l'équipement qui casse.
- **L'entraîneur des habiletés** — *Adjoints · à charges · coach ×1*
  Fait : la prochaine carte de badge jouée part forte (★) même si son porteur est Argent.
  Combo : **Tir sur réception** (Jeux d'aujourd'hui).
- **Le replacement** — *Adjoints · à charges · coach ×1*
  Fait : après un but contre, il refait ta paire de défense en jeu sans perdre de jambes.
- **L'adjoint au tableau** — *Adjoints · à charges · coach ×1*
  Fait : ta prochaine carte de jeu (sorte `jeu`) se joue deux fois : on montre le jeu, puis on le refait.
  Prix : la deuxième fois, ils le connaissent (moins dangereux).
- **Le contesteur** — *Adjoints · à charges · coach ×1 · un risque en %*
  Fait : il conteste un hors-jeu sur leur but : annulé ou non, dit en % d'avance.
  Prix : raté, une mineure de banc à toi (comme Le vidéo). Brise : la contestation, qui est d'aujourd'hui (2015). Combo : **Le vidéo** : deux contestations dans le même match.
- **Le médecin du banc** — *Adjoints · en réaction · coach ×0*
  Fait : un joueur blessé dans le match revient pour la période suivante quand sa blessure est petite.
  Prix : un risque en % qu'elle s'aggrave en vraie blessure de la run.
- **Le vieux chum du coach** — *Adjoints · à charges · coach ×0*
  Fait : il dit « Laisser le coach faire » à ta place une fois, sans payer la décision.
  [à poser] : un adjoint qui donne une décision touche à la ressource.
- **L'adjoint des séries** — *Adjoints · posée · série*
  Fait : en séries seulement, il donne une charge de plus à chaque adjoint déjà à ta ceinture.

### La deuxième vague

- **L'entraîneur des avants** — *Adjoints · à charges · coach ×1* — Fait : le trio qui saute garde son souffle une présence de plus.
- **L'entraîneur de patin** — *Adjoints · à charges · coach ×1 · [époque]* — Fait : ta prochaine « contre-attaque » gagne une chance ; après 2005 (la ligne rouge partie), deux.
- **L'entraîneur des tirs** — *Adjoints · à charges · coach ×1* — Fait : une chance de carte ratée se rejoue, une fois.
- **Le préparateur mental** — *Adjoints · à charges · coach ×0* — Fait : après un but contre, ta main garde sa meilleure carte au lieu de la jeter.
- **L'entraîneur des unités spéciales** — *Adjoints · à charges · coach ×1 · [multiplie]* — Fait : ce match, chaque charge des entraîneurs de l'avantage et du désavantage compte double.
- **Le boxeur** — *Adjoints · à charges · coach ×0* — Fait : ton 👊 gagne plus souvent « Le policier ». Prix : un risque en % qu'il se casse la main (une blessure de la run).
- **Le chronométreur des changements** — *Adjoints · à charges · coach ×0* — Fait : ton trio enfermé dans sa zone change quand même, une fois (`ENFERME` ne joue pas).
- **Le mentor des recrues** — *Adjoints · à charges · coach ×1 · [combo seul]* — Fait : sans recrue habillée, rien. Avec, chaque recrue joue ce match un palier au-dessus.
- **Le traducteur** — *Adjoints · à charges · coach ×0 · [combo seul]* — Fait : seul, rien. Avec trois Européens dans la même unité, leurs cartes ne coûtent plus de décision. Combo : **Le cinq de Moscou**.
- **L'ancien de la maison** — *Adjoints · à charges · coach ×1* — Fait : un ancien du club devenu adjoint ; il double « La revanche » quand eux ont marqué le dernier but.
- **L'adjoint des trois contre trois** — *Adjoints · à charges · coach ×1 · [époque]* — Fait : en prolongation à trois contre trois (2015-16 et après), tu choisis tes trois joueurs à chaque présence.
- **Le spécialiste des dégagements** — *Adjoints · à charges · coach ×0* — Fait : ton prochain « Dégagement » ne peut pas être refusé.
- **L'adjoint de la sortie de zone** — *Adjoints · à charges · coach ×0* — Fait : « La sortie de zone » coûte zéro et reste en main après l'avoir jouée.
- **Le lecteur d'arbitres** — *Adjoints · à charges · coach ×0* — Fait : un soir « Des arbitres sévères », ta discipline tient (tu ne prends pas le tiers de punitions en plus).
- **L'adjoint qui brûle tout** — *Adjoints · une fois · coach ×2 · [se brise]* — Fait : il brûle toutes ses charges d'un coup : leur prochaine carte de chaque sorte est annulée pendant une période. Puis il part.
- **Le collectionneur de charges** — *Adjoints · posée · match · [grandit]* — Fait : chaque adjoint joué ce match lui donne une charge. En troisième, il les rend en jambes à tout ton banc.
- **L'adjoint du plan B** — *Adjoints · en réaction · coach ×1* — Fait : quand « La réplique » annule ton plan de match, il le remet en place à la période suivante.
- **L'oreille collée au banc d'en face** — *Adjoints · à charges · coach ×1 · un risque en %* — Fait : il entend leur banc : tu vois leur prochaine carte. Prix : pris, une amende en jetons et il est suspendu (il part). Brise : la tricherie.
- **Le gars de la tablette** — *Adjoints · à charges · coach ×0 · [époque]* — Fait : après 2015, il revoit la reprise : la contestation du « vidéo » et du « contesteur » réussit plus souvent.
- **L'entraîneur des défenseurs offensifs** — *Adjoints · à charges · coach ×1* — Fait : tes défenseurs Offensifs : leurs tirs de la pointe passent plus souvent. Combo : **Les gros canons**.
- **Le portier du cachot** — *Adjoints · à charges · coach ×0 · un risque en %* — Fait : ton joueur sort du cachot quelques secondes plus tôt. Prix : vu, une mineure de plus. Brise : la tricherie.
- **Le soigneur** — *Adjoints · à charges · coach ×0* — Fait : des jambes à un joueur nommé ; une charge par période au plus.
- **Le futur coach** — *Adjoints · posée · run · [grandit]* — Fait : chaque match passé à ta ceinture sans être joué fait grandir son effet. Joué, il part. Si tu ne le joues jamais, il devient ton coach intérimaire au premier cœur perdu.
- **Le vieux sage du banc** — *Adjoints · posée · séries · [multiplie]* — Fait : en séries, l'effet de chaque adjoint de ta ceinture se multiplie.
- **L'adjoint du réchauffement** — *Adjoints · à charges · coach ×0* — Fait : avant le match, un trio choisi commence avec plus de souffle.
- **L'entraîneur des mises en échec** — *Adjoints · à charges · coach ×1* — Fait : pour cinq minutes, tes mises en échec font perdre du souffle au trio adverse.

---

## 4. Personnel (40)

> La moyenne ici, c'est un « Médecin +10 % soins » et un « Comptable −5 % salaires », des canaux posés partout. Ici, les gens du bureau travaillent **la couche de la saison** (l'infirmerie, l'argent, la cédule, les voix), et chacun peut ajouter **une troisième réponse** aux cartes du destin de sa sorte (tranché). Trois cases, choisis dans ta collection au départ de la run (tranché).

- **Le physio** — *Personnel · posée · run · DG ×1 à l'engagement*
  Fait : une blessure de six matchs et plus dure moins longtemps ; jamais une commotion. Troisième réponse : l'infirmerie.
- **Le directeur des finances** — *Personnel · posée · run*
  Fait : celui qui sort par l'échange libère plus que la moitié de son salaire (`RACHAT`). Troisième réponse : l'argent.
  Combo : **Le rachat d'amnistie** (Contrats).
- **Le service des communications** — *Personnel · posée · run*
  Fait : troisième réponse aux cartes de presse ; plus haut, il étouffe une rumeur (une tuile de presse perd son prix).
  [à revoir] : « On ne voit rien du paquet » (tranché) ; le pouvoir de voir le dessus du paquet du devis part.
- **L'agent de joueurs** — *Personnel · posée · run*
  Fait : le premier joueur signé à une porte, chaque quart, coûte moins au plafond pour la saison.
  Prix : sa tuile, « L'agent appelle », entre plus souvent. Combo : **Le salaire retenu** (Contrats).
- **Le préposé à l'équipement** — *Personnel · posée · run*
  Fait : le lendemain d'un dos-à-dos, tes habillés perdent moins de jambes.
  Saveur : les préposés qui aiguisent cent paires de patins entre deux villes.
- **Le responsable des voyages** — *Personnel · posée · run*
  Fait : en visite, après un long voyage dans la cédule, tes jambes arrivent comme à la maison.
  Combo : **Le vol nolisé** (Consommables) : les deux ensemble effacent le dos-à-dos.
- **Le maître de la glace** — *Personnel · posée · run*
  Fait : à domicile, tu choisis l'état de ta glace : molle (les chances de qualité perdent, `SOIRS.glace`) contre un club de tireurs, dure contre un club de durs.
  Brise : le soir se tire de la graine. Saveur : les vieux arénas qu'on disait trop chauds ou trop lents selon le club en visite ; une légende de vestiaire plus qu'un fait. Image : une surfaceuse sur une glace qui fume.
- **L'organiste** — *Personnel · posée · run*
  Fait : à domicile, une fois par match, la foule s'enflamme (le soir « Une foule en feu » pour une période).
  Saveur : l'orgue du Forum et du vieux Chicago Stadium. Image : un clavier d'orgue au-dessus des gradins.
- **Le dépisteur pro** — *Personnel · posée · run*
  Fait : aux portes, il montre un quatrième joueur, une fois par quart.
  Combo : **La relance du dépisteur** (Consommables).
- **Le statisticien** — *Personnel · posée · run*
  Fait : l'Alignement dit en rouge un joueur qui joue au-dessus de sa vraie saison (sa lancée va tomber). Une information, jamais une force.
  [à poser] : c'est une info de plus à l'écran.
- **Le conseiller juridique** — *Personnel · en réaction · run*
  Fait : quand une carte te suspend un joueur, il en appelle : la suspension raccourcit, un risque en % qu'elle s'allonge.
  Combo : **Le coup qui blesse** (Coups).
- **Le directeur du recrutement** — *Personnel · posée · run*
  Fait : au repêchage, un vestiaire de plus par tour.
  Prix : son salaire en jetons à chaque quart. [à poser] : « le personnel n'a pas de salaire » (question 14).
- **Le chef du vestiaire** — *Personnel · posée · run*
  Fait : troisième réponse aux tuiles du vestiaire (la grippe, la chicane, la rumeur d'échange) ; un joueur en panne revient plus vite de son doute.
- **Le relationniste des partisans** — *Personnel · posée · run*
  Fait : quatre victoires de suite font entrer « La ville s'emballe » deux fois au lieu d'une.
- **Le vieux du bureau** — *Personnel · posée · run · une tuile qui paie*
  Fait : il a tout vu : chaque carte du destin pigée au bureau donne quelques jetons, bonne ou tuile.
  Prix : il prend une case pour rien d'autre. Saveur : le DG adjoint qui a connu six propriétaires.

### La deuxième vague

- **Le capologue** — *Personnel · posée · run* — Fait : il lit le plafond au dollar près : une signature qui dépasserait d'un rien passe, et le dépassement est repris au quart suivant. Brise : « le plafond n'est jamais dépassé ». [à poser].
- **Le dentiste de l'aréna** — *Personnel · posée · run* — Fait : une petite blessure au visage ne coûte aucun match. Saveur : les joueurs recousus entre deux périodes, qui finissent le match.
- **Le nutritionniste** — *Personnel · posée · run* — Fait : entre deux matchs espacés de deux jours ou plus, les jambes reviennent plus vite.
- **Le chef cuisinier** — *Personnel · posée · run · [combo seul]* — Fait : seul, rien. Avec le nutritionniste, ses repas effacent aussi une part de l'usure des dos-à-dos.
- **L'aumônier** — *Personnel · posée · run · [transforme]* — Fait : une fois par quart, il retire une carte maudite de ton paquet ou de ton effectif. Troisième réponse : les tuiles du vestiaire.
- **Le directeur du club-école** — *Personnel · posée · run* — Fait : un prêt du ballottage reste un match de plus ; un joueur rappelé arrive frais. Combo : **La navette de Laval**.
- **Le dépisteur amateur** — *Personnel · posée · run* — Fait : au repêchage, un des vestiaires offerts vient d'une saison plus récente que ta bande.
- **Le gérant de la boutique** — *Personnel · posée · run · [grandit]* — Fait : chaque victoire à domicile vend des chandails : quelques jetons. « La ville s'emballe » double sa vente.
- **La mascotte** — *Personnel · posée · run · un risque en %* — Fait : une fois par quart, à domicile, elle nargue le banc adverse : une mineure à eux. Prix : elle peut être chassée (la carte part). Saveur : Youppi, la première mascotte chassée d'un match (Expos, 1989), chez le Canadien depuis 2005. Image : une mascotte orange devant la bande des visiteurs.
- **Le préposé à la surfaceuse** — *Personnel · posée · run* — Fait : à domicile, la glace molle d'un soir ne joue qu'en première période.
- **Le DJ de l'aréna** — *Personnel · posée · run · [grandit]* — Fait : après chaque but à domicile, ton club lance plus la minute suivante ; chaque but de la soirée allonge la minute.
- **Le photographe d'équipe** — *Personnel · posée · run* — Fait : chaque galon gravé laisse une photo couchée à la carte du joueur (cosmétique) et quelques jetons.
- **Le responsable de la billetterie** — *Personnel · posée · run* — Fait : une affiche gagnée rapporte plus de jetons. Prix : une affiche perdue en coûte.
- **Le chauffeur d'autobus** — *Personnel · posée · run* — Fait : un match chez un voisin ne compte pas comme un voyage : aucune usure de route. [mécanique neuve] : la géographie des clubs.
- **Le pilote du vol nolisé** — *Personnel · posée · run · [transforme]* — Fait : la carte « Le vol nolisé » ne part plus : elle devient à charges.
- **L'analyste vidéo** — *Personnel · posée · run* — Fait : contre un club déjà affronté, la vue « Le duel » est ouverte à tous les matchs.
- **Le directeur de l'analytique** — *Personnel · posée · run* — Fait : une fois par quart, il désigne aux portes un joueur sous-estimé : il compte moins au plafond.
- **L'agent de sécurité** — *Personnel · posée · run* — Fait : les tuiles de foule en visite (la pluie de rats, la pieuvre, les chandails lancés) ne jouent pas contre toi.
- **Le psychologue sportif** — *Personnel · posée · run* — Fait : un joueur en panne retrouve sa lancée plus vite. Troisième réponse : le doute.
- **L'interprète du vestiaire** — *Personnel · posée · run* — Fait : troisième réponse aux tuiles qui visent un joueur européen ; tes Européens doutent moins longtemps.
- **L'ancien capitaine, ambassadeur** — *Personnel · posée · run · [combo seul]* — Fait : seul, rien. Les soirs d'hommage et de soirée des anciens, leur effet double.
- **Le gars des relations avec la ligue** — *Personnel · en réaction · run · un risque* — Fait : une suspension contre toi raccourcit d'office. Prix : la suivante s'allonge d'autant. Combo : **Le récidiviste** (Maudites), qu'il adoucit.
- **Le président des opérations hockey** — *Personnel · posée · run · [multiplie]* — Fait : l'effet de chaque autre membre de ton personnel se multiplie. Prix : il prend deux cases.
- **Le soigneur de nuit** — *Personnel · posée · run* — Fait : après un gros match, un blessé léger revient un match plus tôt.
- **Le DG adjoint** — *Personnel · posée · run* — Fait : une décision du DG de plus par semaine de cédule. [à poser] : il touche à la ressource.

---

## 5. Stratégies (40)

> La moyenne ici, c'est « Offensive », « Défensive », « Équilibrée », trois postures qui poussent un canal chacune. Tranché, les stratégies sont **les deux** : les pièces de banc à la collection (le build), et des **plans de match** qui colorent tout un match. Le plan de match est mort trois fois « dominé » ou « dans le bruit » ; il revient en carte, une par match, qui dit d'avance ce qu'elle donne **et ce qu'elle retire**.

### Les pièces de banc neuves (posées · run ; elles comptent, et multiplient par marches)

- **Les vétérans** — compte tes joueurs de 32 ans et plus : ils prennent moins de punitions. Combo : **Le vétéran de la tournée d'adieu** (Joueurs).
- **La relève** — compte tes Soutiens et tes Réguliers des deux derniers trios : leurs tirs. Combo : **Rouler quatre trios**.
- **Le gardien numéro un** — compte les départs de suite de ton partant : son % d'arrêts. Prix : il s'use ; la pièce pousse à ne pas le reposer. Combo : **La recrue des séries**.
- **Les gros canons** — compte tes défenseurs Offensifs : leurs tirs de la pointe. Combo : **Le bombardement de la pointe**.
- **Les belles-mères** — compte tes 🔧 et tes 🛑 : leurs punitions tirées (ils provoquent). Saveur : le joueur qui énerve l'autre jusqu'au cachot. Combo : **L'entraîneur de l'avantage** (Adjoints).
- **Les gars du coin** — compte tes joueurs d'une même franchise d'origine : la chimie de la ligne. [mécanique neuve] : un compte sur l'origine, pas sur un badge.

### Les plans de match (posés · match ; coach ×2 ; un par match)

- **La trappe** — Fait : ils lancent moins, tu lances moins, tout le match. Prix : un match qui se décide à un but, et ta lancée qui ne démarre pas. Saveur : les Devils de 1995. Image : la trappe en craie. Combo : **Le trappeur** (Coach), **Le couvercle**.
- **Le 1-3-1 qui attend** — Fait : ils ne peuvent pas entrer dans ta zone ; s'ils gardent la rondelle chez eux, le match s'arrête. Brise : le hockey qui doit avancer. Saveur : le 9 novembre 2011, les Flyers refusent d'attaquer le 1-3-1 du Lightning ; l'arbitre fait recommencer la mise en jeu. Image : un défenseur immobile, la rondelle à ses pieds, et quatre joueurs qui attendent à la ligne rouge. Combo : **Devant ses partisans** (Jeux).
- **Le cadenas de l'aile gauche** — Fait : ton ailier gauche recule en défense : leur deuxième trio lance moins. Saveur : le « left wing lock » des Red Wings de Bowman. Combo : **L'ombre** (Jeux).
- **Lancer au fond et courir** — Fait : chaque entrée de zone devient une course : plus de mises en échec, moins de chances de qualité. Prix : les jambes. Combo : **Le plombier de luxe**, **L'échec avant**.
- **Rouler quatre trios** — Fait : tes jambes tiennent jusqu'en troisième ; ta tête joue moins. Combo : **Le bon père de famille** (Coach).
- **Raccourcir le banc** — Fait : ton premier trio prend les minutes du quatrième en troisième période. Prix : il s'use pour le match suivant, et un risque de blessure. Combo : **Vider le réservoir** (Jeux d'aujourd'hui).
- **Le bombardement de la pointe** — Fait : tes défenseurs lancent de loin, souvent ; plus de rebonds et de tirs bloqués des deux côtés. Combo : **Les gros canons**.
- **La réplique** — Fait : jouée seulement en gros match, en réponse à leur carte d'ouverture (tranché, la question 3 de la bêta) : elle annule son effet pour la première période. Prix : coach ×2, et rien si leur ouverture n'est pas celle qu'elle nomme. Combo : **Le vieux renard des séries** (Coach).
- **Le jeu robuste dès la première présence** — Fait : ton premier trio frappe tout ce qui bouge ; ils prennent des punitions tirées. Prix : un risque en % d'une majeure si ton trio a un 👊. [mécanique neuve] : la majeure n'existe pas au match à cartes.
- **Tout pour la prolongation** — Fait : à égalité après deux, tu fermes le jeu et gardes tes jambes pour la prolongation. Brise : jouer pour l'égalité. Combo : **L'entraîneur de la fusillade** (Adjoints).

### La deuxième vague : des pièces de banc (posées · run ; elles comptent, et multiplient par marches)

- **Les duos** — compte tes paires de joueurs venus du même club-saison, dans la même unité : la finition de l'unité. Saveur : les jumeaux Sedin à Vancouver. Combo : **La famille** (Légendes).
- **Les Européens** — compte tes joueurs nés hors d'Amérique du Nord : leurs passes. [mécanique neuve] : le pays d'origine. Combo : **Le cinq de Moscou**.
- **Les gauchers** — compte tes tireurs gauchers à l'aile droite : leurs tirs sur réception. [mécanique neuve] : le côté du bâton.
- **Les recrues** — compte tes joueurs à leur première saison : leurs jambes. Combo : **Le mentor des recrues**.
- **Les anciens du cartable** — compte tes imposés à leur troisième run ou plus : leur discipline. [à poser] : une force qui viendrait du cartable.
- **La ligne rouge** — *[époque]* compte tes joueurs d'avant 2005 : la passe de deux lignes leur est interdite, mais leur jeu court est plus précis.
- **Les vieux routiers** — compte tes joueurs de mille matchs en carrière : leur défense en troisième. [mécanique neuve] : le total en carrière.
- **Les marqueurs de cinquante** — compte tes joueurs qui ont marqué cinquante buts dans leur vraie saison : leur finition en gros match.
- **Les bourreaux de travail** — compte tes 🪠 et tes 🔧 : leur souffle.
- **La même décennie** — *[époque] [multiplie]* compte les joueurs de ta décennie la plus nombreuse : la chimie de toutes tes lignes. Combo : **Le joueur de son temps**.
- **Les capitaines** — compte tes joueurs qui ont porté le C dans leur vraie carrière : le doute de tes autres joueurs. [mécanique neuve] : le capitaine dans les données.

### La deuxième vague : des plans de match (posés · match ; coach ×2 ; un par match)

- **Le blitz de la première minute** — Fait : tout en attaque les deux premières minutes de chaque période. Prix : tes jambes en troisième.
- **Le jeu ouvert** — *[époque] [multiplie]* — Fait : des buts des deux côtés, multipliés ; joué par un club d'avant 1990, ton attaque compte plus que leur défense. Saveur : les Oilers des années 1980. Combo : **Les 50 en 39** (Légendes).
- **Le marquage à l'homme** — Fait : chaque trio colle son vis-à-vis : « L'ombre » partout. Prix : leurs passes trouvent l'enclave.
- **La soirée des durs** — Fait : en première période, « Le policier » ne coûte rien. Prix : le cachot, et la majeure si elle existe.
- **Le parapluie** — Fait : en avantage numérique, tes tirs viennent de la pointe. Prix : une échappée contre en désavantage, plus dangereuse.
- **Le désavantage agressif** — Fait : à court d'un homme, tu attaques : une chance de but en désavantage. Prix : un but contre plus probable. Combo : **Le tueur à court d'un homme**.
- **Tous les sifflets en zone** — Fait : tu cherches les mises en jeu dans leur zone. Combo : **Le centre des mises en jeu**.
- **Les deux moitiés** — Fait : tes deux gardiens se partagent le match, chacun frais. Prix : aucun ne prend son rythme.
- **La dernière minute** — Fait : tout est gardé pour la dernière minute de chaque période : ton meilleur trio y saute à neuf.
- **Le plan qui copie** — *[transforme]* — Fait : la marche de ta pièce la plus haute s'applique aussi à un autre canal, ce match. Prix : coach ×3.
- **Le tout ou rien** — *[se brise] [multiplie]* — Fait : toutes tes marches se doublent ce match. Prix : perdu, ta pièce la plus haute quitte ton banc.
- **Le plan volé** — Fait : leur carte d'ouverture devient la tienne pour la première période.
- **La patience** — *[multiplie]* — Fait : tu ne tires que les chances de qualité : moins de tirs, et ta finition se multiplie.

---

## 6. Jeux (40, à côté des 27 qui existent)

> La moyenne ici, c'est « Slapshot », « Deke », « Body check » : un geste, un chiffre. Les 27 d'aujourd'hui sont déjà des **décisions sur glace** (deux contre un : tirer ou passer). Les neuves gardent cette forme, et quelques-unes trichent.

- **La déviation** — *Jeux · s'épuise · coach ×1*
  Fait : un 🦍 dans l'enclave détourne le tir de la pointe : tir de la pointe plus dangereux, ou laisser passer pour l'écran. Combo : **L'écran**, **Le bombardement de la pointe**.
- **La passe de la ligne rouge** — *Jeux · s'épuise · coach ×1*
  Fait : ton défenseur lance la longue passe au joueur qui sort de zone : une échappée, ou un dégagement refusé.
  Prix : raté, une mise en jeu dans ta zone. Combo : **La contre-attaque**.
- **La remise du gardien** — *Jeux · une fois par match · coach ×0*
  Fait : ton gardien remet la rondelle à un défenseur au lieu de la geler : une sortie de zone rapide, ou un revirement devant ton filet.
  Combo : **La sortie de zone**.
- **Le rebond** — *Jeux · en réaction · coach ×1*
  Fait : après un arrêt de leur gardien, ton joueur le plus près du filet a une deuxième chance.
- **Le changement à la volée** — *Jeux · s'épuise · coach ×1*
  Fait : ton trio frais saute en pleine attaque adverse : leur trio enfermé (`ENFERME`) écope plus longtemps.
  Prix : un risque en % de « trop de joueurs ». Combo : **Le magicien des changements**.
- **Geler la rondelle** — *Jeux · en réaction · coach ×0*
  Fait : sous pression, ton gardien gèle : une mise en jeu au lieu de leur chance. Prix : la mise en jeu est dans ta zone.
- **La punition à retardement** — *Jeux · en réaction · coach ×1*
  Fait : l'arbitre lève le bras : tu retires ton gardien sans risque tant que vous avez la rondelle (le sixième attaquant de la vraie ligue).
  Brise : retirer le gardien hors des dernières minutes, mais permis. Combo : **Le tireur de gardien** (Coach).
- **Le cinq contre trois** — *Jeux · en réaction · coach ×1*
  Fait : deux punitions chez eux : ton meilleur trio et tes deux meilleurs défenseurs, une chance très dangereuse.
- **Le tir sur le gardien en déséquilibre** — *Jeux · s'épuise · coach ×1*
  Fait : leur gardien vient de faire un gros arrêt : tir vite, ou attendre qu'il se replace.
- **Le jeu de la bande** — *Jeux · s'épuise · coach ×1*
  Fait : ton plombier gagne la bataille de la bande : la rondelle sort, ou il reste pour user leur trio.
- **La deuxième vague** — *Jeux · s'épuise · coach ×1*
  Fait : ton défenseur suit l'attaque : une chance de plus, ou il revient à temps. Prix : une échappée contre si ça tourne mal.
- **Le tir dans les patins** — *Jeux · s'épuise · coach ×1*
  Fait : un tir bas pour le rebond plutôt que pour le but. Combo : **Le rebond**.
- **Le jeu de vie ou de mort** — *Jeux · une fois par match · coach ×2*
  Fait : en prolongation, tout ton paquet sauf cette carte part à la défausse ; elle donne une chance pour chacune.
  Brise : la main de quatre. Combo : **Tout pour la prolongation**.
- **Plonger** — *Jeux · s'épuise · coach ×1 · un risque en %*
  Fait : ton joueur tombe à la moindre accroche : une mineure à eux, dite en % d'avance.
  Prix : vu, une mineure pour avoir plongé, à toi. Brise : la tricherie. Combo : **L'entraîneur de l'avantage**.
- **La mise en jeu trichée** — *Jeux · s'épuise · coach ×1 · un risque en %*
  Fait : ton centre part avant la rondelle : la mise en jeu gagnée.
  Prix : vu, chassé du cercle, et un ailier moins bon y va. Brise : la tricherie. Combo : **L'entraîneur des mises en jeu**.

### La deuxième vague

- **Le lob de la ligne rouge** — *Jeux · s'épuise · coach ×0* — Fait : un tir haut de loin vers leur filet : un mauvais bond, rarement, et un changement de trio sûr. Combo : **La glace grise** (Aréna).
- **Entre les jambières** — *Jeux · s'épuise · coach ×1* — Fait : un tir bas sous le gardien, plus dangereux contre un gardien qui ne joue pas en papillon. Combo : **Le papillon** (Gardiens), qui l'annule.
- **La passe dans le dos** — *Jeux · s'épuise · coach ×1* — Fait : ton manieur passe sans regarder : leur défense est prise, ou la rondelle se perd.
- **Le Michigan** — *Jeux · une fois par match · coach ×2 · [combo seul]* — Fait : il faut un 🏒 Platine derrière leur filet ; sinon, rien. Avec lui, une chance très dangereuse et une foule en feu. Saveur : Mike Legg au collège en 1996 ; Andrei Svechnikov, le premier dans la LNH, en 2019. Image : un joueur derrière le filet, la rondelle posée sur sa palette.
- **La spinorama** — *Jeux · s'épuise · coach ×1* — Fait : en fusillade ou en échappée, ton manieur tourne sur lui-même : leur gardien est pris de côté. Saveur : la pirouette de Denis Savard. Image : la trace d'un patin qui fait un tour complet.
- **Dans la lucarne** — *Jeux · s'épuise · coach ×1* — Fait : ton sniper vise le haut : très dangereux contre un gardien en papillon, rien contre un gardien debout.
- **Le dégagement par la vitre** — *Jeux · s'épuise · coach ×0 · [époque]* — Fait : sous pression, la rondelle par-dessus la vitre : avant 2005, un sifflet et un repos ; après, une mineure pour retard. Saveur : la règle de 2005.
- **Le coup de patin** — *Jeux · s'épuise · coach ×1 · un risque en %* — Fait : la rondelle rentre sur un patin. Prix : la reprise peut voir le mouvement de botté et annuler le but.
- **La rondelle rabattue** — *Jeux · s'épuise · coach ×0* — Fait : dans ta zone, ton défenseur rabat la rondelle de la main vers un coéquipier : une sortie de zone, permise chez toi seulement.
- **Coincer à la bande** — *Jeux · en réaction · coach ×0* — Fait : ton plombier coince la rondelle à la bande : un sifflet, et ton trio change.
- **La passe aveugle** — *Jeux · s'épuise · coach ×1* — Fait : ton passeur passe à l'aveugle vers l'enclave : grosse chance, ou revirement.
- **La passe de bande** — *Jeux · s'épuise · coach ×0* — Fait : la sortie par la bande, sûre et lente.
- **Le cycle en bas de zone** — *Jeux · posée · présence · [grandit]* — Fait : chaque présence où ton trio garde la rondelle en bas de zone fait perdre du souffle à leur trio, de plus en plus.
- **Protéger la rondelle** — *Jeux · s'épuise · coach ×1* — Fait : ton power forward garde la rondelle le long de la bande : leur trio s'use.
- **Le bon écart** — *Jeux · en réaction · coach ×0* — Fait : ta paire garde l'écart juste sur leur entrée de zone : leur chance tombe.
- **La réplique en trente secondes** — *Jeux · en réaction · coach ×1 · [multiplie]* — Fait : jouée dans la présence qui suit leur but, ta chance se multiplie.
- **Le joueur qui sort du cachot** — *Jeux · en réaction · coach ×0* — Fait : à la fin de ta punition, ton joueur sort en échappée.
- **Le but en désavantage** — *Jeux · s'épuise · coach ×1* — Fait : à court d'un homme, une échappée. Combo : **Le tueur à court d'un homme**.
- **Le jeu improvisé** — *Jeux · s'épuise · coach ×1 · [transforme]* — Fait : il copie la dernière carte de jeu jouée ce match, par toi ou par eux.
- **La pression constante** — *Jeux · posée · match · [grandit]* — Fait : chaque tir sans but ce match la fait grandir ; jouée, une chance aussi dangereuse que les tirs comptés.
- **La dernière chance** — *Jeux · une fois · [se brise]* — Fait : la carte quitte ta collection pour de bon : une chance énorme, une seule.
- **La passe de deux lignes** — *Jeux · s'épuise · coach ×1 · [époque]* — Fait : avant 2005, un hors-jeu sifflé ; après, une échappée.
- **Le trois contre trois** — *Jeux · en réaction · coach ×1 · [époque]* — Fait : en prolongation (2015-16 et après), ton meilleur trio garde la rondelle jusqu'à la chance parfaite.
- **La contre-attaque du bloc** — *Jeux · en réaction · coach ×0 · [combo seul]* — Fait : seule, rien. Jouée juste après « Le tir bloqué », une échappée.
- **La feinte du tir frappé** — *Jeux · s'épuise · coach ×1* — Fait : ton défenseur arme et ne tire pas : leur défenseur se couche, la passe passe.

---

## 7. Consommables (40)

> La moyenne ici, c'est la potion : « +20 HP », « +10 jambes ». Ici, un consommable est un **papier de la vraie ligue** ou un geste de soigneur, joué une fois, à la maison de sa cible. Rares (tranché : une carte sur trois de la pochette du banc).

### Les trois cartes d'IR (tranchées) et le soin

- **La liste des blessés** — *Consommables · une fois · DG ×1 · à la Masse*
  Fait : une part du salaire d'un blessé à long terme ne compte plus ; elle monte jusqu'à tout au plus haut niveau (tranché). Il revient dès qu'il est guéri, s'il entre sous le plafond.
  Brise : le plafond qui mord, la LTIR de la LNH. Combo : **Verre de cristal** (Joueurs).
- **Le deuxième avis** — *Consommables · une fois · DG ×1 · un risque en %*
  Fait : tout le salaire libéré, si ça passe. Prix : refusé, la carte part et rien n'est libéré (tranché).
  Combo : **Le conseiller juridique** (Personnel) : une troisième réponse au refus ? [à poser].
- **Le retour de printemps** — *Consommables · une fois · DG ×2 · un risque en %*
  Fait : assis jusqu'à la fin de la saison, tout son salaire libéré ; il revient pour les séries sans compter au plafond, une chance dite en %.
  Saveur : Kucherov, Tampa 2021 ; Mark Stone, Vegas 2023. Image : la Coupe tenue par un joueur en béquilles la veille encore ; sinon la photo du joueur de ton club, grisée jusqu'aux séries. Combo : **Le joueur au retour du printemps** (Joueurs).
- **Le soin** — *Consommables · une fois · DG ×1 · rare*
  Fait : une blessure de six matchs et plus perd une part de ses matchs ; jamais pour un fini de la run (tranché).
  Combo : **Le physio** : les deux sur le même blessé, ou le soin sur un autre.

### Les autres

- **Le vol nolisé** — *une fois · DG ×1* — ce soir de dos-à-dos, tes habillés ne paient pas l'usure de la veille.
- **La relance du dépisteur** — *une fois* — une relance des portes, gratuite.
- **Le huis clos** — *en réaction · DG ×1* — une tuile du vestiaire que le destin vient de piger retourne sous son paquet.
- **Le quatrième nom** — *une fois* — au ballottage, un quatrième candidat.
- **La piqûre** — *une fois · DG ×1 · un risque en %* — un blessé joue amoché ce soir (`jouerBlesse`). Prix : un risque en % que la blessure s'allonge. Brise : « un blessé s'y assoit ». Combo : **Le cœur sur la glace**.
- **Le rappel d'urgence** — *une fois · DG ×1* — un gardien rappelé du club-école tient ta réserve sans compter au plafond tant que tes deux gardiens ne sont pas sains. Brise : l'exemption de rappel d'urgence de la LNH.
- **Le prêt de conditionnement** — *une fois · DG ×1* — un joueur revenu de blessure passe deux semaines de cédule au club-école : il revient avec ses jambes pleines. Prix : il manque ces matchs. Saveur : le prêt de conditionnement de 14 jours de la LNH.
- **La bonbonne d'oxygène** — *s'épuise · coach ×0* — au banc, ton trio le plus vidé reprend du souffle. Prix : la prochaine, il en reprend moins.
- **La séance vidéo d'urgence** — *une fois · coach ×1* — à un entracte, ta main jette ses quatre cartes et en pige quatre neuves.
- **Le congé d'entraînement** — *une fois · DG ×1* — le lendemain d'un gros match, tes habillés arrivent frais ; ton coach perd sa règle ce soir-là (pas de jetons).
- **Le bâton du capitaine** — *une fois · coach ×1* — un joueur au doute prend la palette de son capitaine : le doute tombe pour le match. Combo : **La palette de 93** (Coups).
- **Le contrat d'essai** — *une fois · DG ×1* — au ballottage, le prêt reste jusqu'à la fin du quart même si ton club tient ses cases. Brise : le prêt qui repart (`rendreLesPrets`). Saveur : l'essai professionnel du camp d'entraînement.

### La deuxième vague

- **La glace sur le genou** — *une fois · DG ×0* — un joueur au genou douloureux joue ce soir sans perte.
- **Le seau de rondelles** — *une fois · DG ×1* — une séance de tirs à la pratique : le doute d'un joueur tombe.
- **Le liniment chauffant** — *une fois · coach ×0* — des jambes à un joueur nommé, avant le match.
- **Les points de suture** — *une fois · coach ×0* — un joueur frappé au visage revient à la période suivante. Combo : **Le dentiste de l'aréna**.
- **La caisse de bâtons neufs** — *une fois · DG ×1* — la carte de badge d'un joueur part forte ★ ce match.
- **Le bâton fêlé** — *une fois · coach ×1 · [se brise]* — une chance énorme, puis le bâton casse : la carte de badge de ce joueur disparaît du paquet pour le match.
- **Le café de l'aéroport** — *une fois · DG ×0* — après un vol de nuit, une part des jambes revient.
- **Le billet de faveur** — *une fois · DG ×1* — une affiche de plus ce quart.
- **La lettre du proprio** — *une fois · DG ×1* — un objectif du quart est remplacé par un autre, tiré.
- **L'enveloppe brune** — *une fois · DG ×1 · jetons · un risque en %* — des jetons sous la table pour qu'un joueur tendu tienne sous le plafond. Prix : la ligue enquête : il part, et la caisse paie. Brise : le plafond. [à poser].
- **Le contrat déchiré** — *une fois · DG ×2* — le dernier joueur sorti revient, celui qui l'avait remplacé repart. [mécanique neuve] : défaire une signature.
- **La reprise du dé** — *une fois · DG ×1 · [transforme]* — le dé d'une carte (le deuxième avis, le retour, la piqûre) se relance une fois. Brise : « on reprend, on ne recommence pas ». [à poser].
- **La photo signée** — *une fois* — aux portes, un joueur tendu accepte un salaire plus bas.
- **Le temps d'arrêt de réserve** — *une fois · coach ×0* — un second temps d'arrêt ce match. Brise : un par match.
- **La glace refaite** — *une fois · DG ×1* — le soir tiré redevient un soir ordinaire.
- **Le trèfle** — *une fois · DG ×1* — la prochaine carte du destin pigée sera une bonne. [à poser] : on ne voit rien de son paquet, mais on le pousse.
- **La commandite sur le chandail** — *une fois · [époque]* — des jetons tout de suite (2022-23 et après). Prix : un soir, la foule grogne (pas de foule en feu à domicile ce quart). Saveur : la LNH accepte les publicités sur ses chandails en 2022.
- **Le champagne** — *une fois · DG ×0* — après une série gagnée, tes joueurs partent la suivante les jambes pleines.
- **Le bain de glace** — *une fois · DG ×0* — après un gros match, l'usure d'un dos-à-dos le lendemain est effacée.
- **La boîte de lacets neufs** — *une fois · DG ×0 · une tuile qui paie* — un joueur superstitieux change ses lacets : sa lancée tombe, ou monte, dit en %.
- **La vidéo de leur gardien** — *une fois · coach ×1* — ce match, ta première carte de tir sait où le battre : plus dangereuse.
- **Le ticket de retour** — *une fois · DG ×1* — un prêt du ballottage qui vient de repartir revient pour un match.
- **La note du médecin** — *une fois · DG ×1* — un joueur fatigué est mis au repos sans passer par le civil : son salaire compte, ses jambes reviennent pleines au match suivant.
- **Le paquet de cartes de hockey** — *une fois* — ouvert au bureau : une carte de jeu au hasard pour ta collection, ◆ seulement. Saveur : les paquets de cartes de l'épicerie, avec la gomme.

---

## 8. Contrats et salaires (40)

> La moyenne ici, c'est « −10 % salaire » sur un joueur. Ici, chaque contrat est **une vraie règle de la convention collective**, ou son trou, joué à la Masse, une fois ; la moitié brisent le plafond, une le défient tout court.

- **Le salaire retenu** — *Contrats · une fois · DG ×1*
  Fait : à ta prochaine signature à une porte, le club battu garde une part du salaire de l'arrivant (la LNH plafonne la retenue à la moitié, trois contrats au plus).
- **Le rachat** — *Contrats · une fois · DG ×1*
  Fait : ta prochaine sortie libère plus que la moitié de son salaire.
- **Le contrat de télé** — *Contrats · posée · run · DG ×1*
  Fait : de l'espace pour la saison. Prix : chaque dos-à-dos coûte des jambes de plus (la télé fixe la cédule). Combo : **Le responsable des voyages** (Personnel).
- **Le contrat d'entrée** — *Contrats · une fois* — un Soutien ou un Régulier que tu signes compte au plus bas de l'échelle.
- **Le rachat d'amnistie** — *Contrats · une fois · DG ×2 · rare*
  Fait : celui qui sort ne laisse **rien** au plafond. Brise : le rachat (`RACHAT`), qui ne se négocie pas. Saveur : les rachats d'amnistie de 2013 et 2014, deux par club, sans compter au plafond. Combo : **Le directeur des finances**.
- **Le coussin des bonis** — *Contrats · posée · quart · DG ×1*
  Fait : ce quart-ci, tu peux signer au-dessus du plafond, d'un peu ; le dépassement se paie au quart suivant, en espace. Brise : « le plafond n'est jamais dépassé ». Saveur : le coussin des bonis de performance, reporté à l'année suivante. [à poser] : c'est la règle ferme de rogue.md.
- **Le contrat à rallonge** — *Contrats · une fois · DG ×2 · un risque en %*
  Fait : un joueur signé à une porte compte très peu au plafond, son salaire étalé sur des années de vieillesse qu'il ne jouera pas.
  Prix : la ligue l'annule, dit en % : il part, et la caisse paie une amende en jetons. Brise : l'esprit du plafond. Saveur : en 2010, la ligue refuse le contrat de 17 ans d'Ilya Kovalchuk au New Jersey ; les Devils sont mis à l'amende et perdent des choix. Image : un contrat qui déborde de la table, une signature au bas de la 17e page.
- **Le contrat de 35 ans et plus** — *Contrats · une tuile qui paie*
  Fait : un vétéran de 35 ans et plus signé pour presque rien ; s'il prend sa retraite en cours de run, son salaire reste au plafond. Combo : **Les vétérans**.
- **L'offre hostile** — *Contrats · une fois · DG ×2 · jetons*
  Fait : tu signes un joueur d'un club de ta ligue, pas seulement des portes ; le club a une chance en % de l'égaler, et alors rien ne se passe. Brise : « aucun échange avec les autres clubs » (JP, 16 nov.). [mécanique neuve], [à poser]. Saveur : Edmonton signe Dustin Penner à Anaheim en 2007 ; Montréal fait une offre à Sebastian Aho en 2019, que la Caroline égale.
- **La clause de non-échange** — *Contrats · posée · run*
  Fait : un joueur qui ne peut pas sortir par l'échange ; en retour, il ne se fait jamais tendre à la place d'un autre et sa lancée dure plus. Prix : il bloque une case de ton plan.
- **Le gel des Fêtes** — *Contrats · en réaction · DG ×0*
  Fait : à la mi-décembre de la cédule, une semaine sans porte ni pochette ; en retour, une porte de plus juste après. [mécanique neuve] : une date de cédule qui ferme le bureau.
- **La date limite** — *Contrats · une fois · DG ×1*
  Fait : au dernier quart, une porte de plus, mais l'arrivant ne peut plus ressortir. Saveur : la date limite des échanges, la frénésie de fin février.
- **Le boni de signature** — *Contrats · une fois · jetons*
  Fait : l'arrivant compte moins au plafond si tu paies des jetons maintenant. Brise : de l'argent qui devient de l'espace. [à poser] : un pont entre jetons et plafond.
- **Le contrat d'un jour** — *Contrats · une fois · rare*
  Fait : un ancien de ton cartable revient pour un seul match de gros match, à son édition, sans salaire ; puis il prend sa retraite.
  Saveur : les anciens qui signent un contrat d'un jour pour finir avec leur club. Image : un chandail suspendu dans un casier vide.
- **La masse des séries** — *Contrats · posée · séries*
  Fait : en séries, le plafond ne compte plus : un joueur de ta réserve, jusque-là en civil faute d'espace, peut habiller. Brise : « joueur en série compte pas sur la masse » (JP). Combo : **Le retour de printemps**.

### La deuxième vague

- **La clause de non-mouvement** — *Contrats · posée · run* — Fait : il ne va jamais en civil ni au club-école, ni ne sort par l'échange. En retour, il compte moins au plafond. Prix : une case figée.
- **Le contrat pour faire ses preuves** — *Contrats · une fois · [grandit]* — Fait : un an à petit salaire. S'il grave un galon, son salaire monte au quart suivant, et sa lancée avec.
- **Le contrat de transition** — *Contrats · une fois* — Fait : un jeune à bas salaire pour la run. Prix : s'il grave un galon, le proprio réclame des jetons au bilan.
- **L'arbitrage salarial** — *Contrats · en réaction · un risque en %* — Fait : un joueur conteste son salaire au début d'un quart : l'arbitre tranche vers le haut ou vers le bas, dit en %. Saveur : l'arbitrage des joueurs autonomes avec compensation.
- **Le droit de premier refus** — *Contrats · une fois · DG ×1* — Fait : un joueur tendu à une porte précédente, que tu as laissé, te revient une fois au même prix.
- **Le troisième salaire retenu** — *Contrats · une fois · DG ×1* — Fait : une troisième retenue de salaire dans la run ; une quatrième est interdite, comme dans la LNH (trois contrats retenus au plus).
- **Le contrat de la Ligue américaine** — *Contrats · une fois* — Fait : un joueur qui ne compte jamais au plafond, mais qui n'habille qu'à la place d'un blessé.
- **Le départ en Europe** — *Contrats · une fois · un risque en %* — Fait : un vétéran signé au rabais. Prix : au troisième quart, il peut partir jouer en Europe, dit en %.
- **Le contrat d'avant le plafond** — *Contrats · une fois · [époque]* — Fait : un joueur d'avant 2005-06 compte à son vrai salaire de son temps, sans le ramener à aujourd'hui (`VERS_AUJOURD_HUI`). Brise : l'échelle d'aujourd'hui.
- **Le gros contrat de l'été** — *Contrats · une fois · DG ×2 · une tuile qui paie* — Fait : une vedette à une porte, plus haut que ta bande. Prix : chaque défaite de suite fait entrer « La ligne ouverte du lundi » contre lui.
- **Le rachat en deux temps** — *Contrats · une fois* — Fait : celui qui sort libère tout ce quart, et laisse le double de sa part au quart suivant.
- **Le salaire minimum** — *Contrats · une fois* — Fait : un joueur dont le vrai salaire était le minimum de sa ligue compte au plus bas de l'échelle, quelle que soit sa cote.
- **La prolongation de contrat** — *Contrats · une fois · DG ×1 · [transforme]* — Fait : un joueur sur sa lancée demande à être prolongé : payé en espace, sa lancée ne tombe plus de la run.
- **La résiliation mutuelle** — *Contrats · une fois · DG ×1* — Fait : un joueur sort et ne laisse rien au plafond. Prix : il ne revient jamais au cartable. [à poser] : un prix d'une run à l'autre.
- **L'adoucissant** — *Contrats · une fois · jetons* — Fait : tu paies des jetons pour qu'un joueur qui sort ne laisse rien au plafond. Saveur : le choix de repêchage qu'on attache à un mauvais contrat pour s'en débarrasser.
- **La retraite sur la liste** — *Contrats · une fois · DG ×1* — Fait : un fini pour la run libère tout son salaire jusqu'à la fin, mais il ne revient pas. Saveur : le contrat de Chris Pronger, échangé en 2015 alors qu'il ne jouait plus depuis 2011.
- **L'inadmissible** — *Contrats · une fois · une tuile qui paie* — Fait : un joueur signé après la date limite ne coûte presque rien, mais ne peut pas jouer en séries. Brise : la règle d'admissibilité de la LNH.
- **Le rabais du gars de la place** — *Contrats · une fois* — Fait : un joueur de ton cartable qui revient au club-saison de son passé signe à rabais.
- **La clause de rendement d'équipe** — *Contrats · posée · run · [grandit]* — Fait : un joueur dont le salaire monte si ton club fait les séries ; en retour, il joue au-dessus de lui tant que tu es dans les seize.
- **Le premier juillet** — *Contrats · une fois · DG ×1* — Fait : une porte de plus le premier soir du quart, avec un joueur du haut de la bande. Prix : à plein prix, sans retenue possible. Saveur : le premier jour du marché des joueurs autonomes.
- **L'option du joueur** — *Contrats · posée · run · un risque en %* — Fait : un joueur signé à rabais qui peut partir au 41e match, dit en %.
- **L'avance sur salaire** — *Contrats · une fois* — Fait : des jetons maintenant, payés en espace au quart suivant. Brise : un pont entre jetons et plafond. [à poser].
- **Le rachat du jeune** — *Contrats · une fois · DG ×1* — Fait : un joueur de moins de 26 ans sort et ne laisse qu'un tiers de son salaire au lieu de la moitié. Saveur : dans la LNH, racheter un joueur de moins de 26 ans coûte le tiers de ce qui reste, au lieu des deux tiers.
- **Le joueur autonome sans compensation** — *Contrats · une fois · DG ×2* — Fait : à une porte, un joueur que personne ne retient, hors de ta bande. Prix : il exige d'habiller chaque soir.
- **La masse en dollars de 1990** — *Contrats · une fois · [époque]* — Fait : un joueur d'avant 1990, sans salaire publié, compte au rang du sien dans sa saison, mais sur l'échelle de sa décennie et non d'aujourd'hui.

---

## 9. Montées (40)

> La moyenne ici, c'est « Niveau 2 » sur n'importe quoi. Ici, une montée **change la carte d'une autre famille**, à la maison de cette carte ; tranché, selon la montée, elle reste à la collection ou dure la run. Le nom de la famille (« montée » ou « retouche ») reste à trancher.

- **La retouche** — *Montées · une fois · run · jetons* — un joueur de ton effectif monte d'une édition, donc ses badges (`monterAuMarche`).
- **Le cahier annoté** — *Montées · une fois · pour toujours* — une carte de jeu devient forte ★. Combo : **L'adjoint au tableau**.
- **La formation** — *Montées · une fois · jusqu'au jeu* — un adjoint gagne une charge.
- **La promotion** — *Montées · une fois · run* — un membre du personnel monte d'un niveau.
- **Le camp d'été** — *Montées · une fois · run · DG ×1* — un badge Bronze passe Argent : son joueur apporte sa carte de badge au paquet. Combo : **Tir sur réception**.
- **Le deuxième rôle** — *Montées · une fois · run* — un joueur gagne un second badge, à moitié ; un plombier apprend à tirer. Combo : les pièces à deux rôles.
- **La lettre** — *Montées · une fois · run · DG ×1* — tu nommes ton capitaine : son trio prend moins de punitions, et la carte « Le chef du vestiaire » le lit. [mécanique neuve] : le capitaine.
- **L'édition des séries** — *Montées · posée · séries* — au premier match de séries, chaque carte de ton effectif sous Cadre monte au Cadre, le temps des séries. Brise : la règle « Base et plein salaire » des imposés.
- **La fonte des doublons** — *Montées · pour toujours* — trois exemplaires d'une carte de jeu donnent sa ★ (comme `FUSION` pour un joueur).
- **Le stage du gardien** — *Montées · une fois · run* — ton auxiliaire monte d'un niveau ; ton partant s'use moins à enchaîner. Combo : **Le gardien numéro un**.
- **La reprise du coach** — *Montées · une fois · run · rare* — la maîtrise de ton entraîneur monte d'un cran sur sa pièce de départ.
- **La manie apprise** — *Montées · une fois · run* — ton entraîneur prend la manie d'un autre coach de ton cartable. Combo : **Le tireur de gardien** sur un coach trappeur.
- **La photo de match** — *Montées · pour toujours · cosmétique* — une carte de ton cartable passe en carte couchée (la photo d'action horizontale, `couchees`), sans effet au jeu.

### La deuxième vague

- **La gravure qui pèse** — *Montées · une fois · run · [transforme]* — un galon gravé dans la run devient un effet pour la run : 🎩 Le Chapeau donne une chance de plus au gros match suivant. Brise : les galons n'ont aucun effet au moteur. [à poser].
- **Le chandail retiré** — *Montées · pour toujours · cosmétique* — le numéro d'un joueur gravé de trois galons est retiré dans ton club : personne d'autre ne le porte.
- **L'autographe** — *Montées · pour toujours · cosmétique* — une carte de ton cartable signée ; un doublon de plus pour la monter.
- **Le cadre doré des séries** — *Montées · une fois · séries* — une carte monte d'une édition pour les séries seulement.
- **La deuxième palette** — *Montées · une fois · match* — un badge monte d'un palier pour un match, puis redescend.
- **Le A sur le chandail** — *Montées · une fois · run* — un adjoint au capitaine : son trio doute moins. Combo : **La lettre**.
- **Le bâton de son idole** — *Montées · une fois · run* — un joueur prend le badge d'un joueur de ton cartable venu du même club d'origine.
- **Le mentorat** — *Montées · une fois · run · [transforme]* — un vétéran donne un palier à une recrue de son trio et en perd un.
- **La fusion** — *Montées · une fois · pour toujours · [transforme]* — deux cartes de jeu deviennent une seule, avec les deux effets. Brise : une carte, un effet. [à poser].
- **La retouche holo** — *Montées · une fois · run* — une carte Or monte à Holo, si son joueur a trois galons gravés dans la run.
- **La pièce polie** — *Montées · une fois · run* — la première marche d'une pièce s'allume un badge plus tôt. Brise : les stratégies ne montent pas. [à poser].
- **La manie doublée** — *Montées · une fois · run* — la manie de ton coach joue deux fois par match.
- **L'adjoint promu** — *Montées · une fois · match* — un adjoint n'a plus de limite de charges pour un match, puis il part.
- **La rédemption** — *Montées · une fois · [transforme]* — une carte maudite devient une bonne : « Le joueur qui boude » devient « Le gars qui a quelque chose à prouver ».
- **La montée d'époque** — *Montées · une fois · match · [époque]* — pour un gros match, la carte d'un joueur passe à l'édition de sa meilleure saison.
- **La sertie** — *Montées · pour toujours* — une carte de jeu ★ devient ★★. [mécanique neuve] : deux crans de force.
- **Le sceau** — *Montées · pour toujours* — une carte de jeu ne peut plus être annulée (ni par leurs adjoints, ni par leur éclaireur).
- **L'aimant** — *Montées · pour toujours* — une carte de jeu revient en main après sa défausse, une fois par match.
- **Le polissage** — *Montées · pour toujours · [transforme]* — une carte qui s'épuise ne s'épuise plus.
- **La gravure du gardien** — *Montées · posée · run · [grandit]* — ton gardien monte d'un niveau à chaque blanchissage.
- **Le casque doré** — *Montées · posée · run* — ton meilleur marqueur porte le casque doré : il est plus ombré, mais sa lancée ne tombe jamais. Saveur : le casque doré du meilleur marqueur de chaque club, en Suède et en Finlande.
- **La reliure** — *Montées · pour toujours* — une carte de jeu peut entrer trois fois au paquet. Brise : deux exemplaires au plus. [à poser].
- **Le timbre de la ligue** — *Montées · une fois* — une carte de tricherie échappe une fois à la mesure.
- **L'usure noble** — *Montées · posée · run · [grandit]* — une carte de jeu jouée vingt fois dans la run devient ★.
- **La carte de recrue** — *Montées · pour toujours* — une recrue de ton effectif qui grave un galon reçoit sa carte de recrue au cartable : une édition de plus, pour toujours. [à poser] : une montée d'une run à l'autre.
- **L'erreur d'impression** — *Montées · une fois · [transforme]* — une carte au hasard monte de deux crans, ou change de famille. Saveur : les cartes mal imprimées que les collectionneurs s'arrachent.
- **La couche de vernis** — *Montées · pour toujours · cosmétique* — une carte en relief, ou en feuille d'or ; aucun effet.

---

## 10. Événements pigés par le destin (40)

> La moyenne ici, c'est « Vous trouvez 50 jetons » et « Un joueur est blessé » : du hasard sans cause. Tranché : le MJ n'est jamais nommé, ses cartes s'annoncent **par les voix qui existent**, on ne voit rien de son paquet, il pige une petite chance chaque soir, et une carte de pur hasard est permise au plus une sur quatre si ce qu'elle cause se recompte. Chaque carte porte sa **sorte** (vestiaire, infirmerie, presse, argent, glace, rivalité), à qui une carte de ta collection peut ajouter une troisième réponse.

- **Les oreillons** — *tuile · infirmerie · le physio l'annonce*
  Fait : deux joueurs manquent des matchs (des absents). Réponses : les isoler (un seul, plus longtemps) ; jouer quand même (un risque en % qu'un troisième l'attrape). Saveur : les oreillons de 2014-15, dans cinq clubs de la LNH. Image : un thermomètre sur un banc de vestiaire.
- **La panne du Garden** — *pur hasard · glace · la ligue l'annonce*
  Fait : le match s'arrête en deuxième, rejoué plus tard au complet dans la cédule. Le pointage tombe. Saveur : le 24 mai 1988, la lumière s'éteint au Boston Garden en finale, à 3-3 ; le match est rejoué à Edmonton. Image : un aréna dans le noir, des briquets dans les gradins. [mécanique neuve] : un match qu'on rejoue.
- **La pieuvre sur la glace** — *bonne · glace · les partisans l'annoncent*
  Fait : en séries, à domicile, la foule en feu toute la soirée. Saveur : Détroit, 1952, une pieuvre pour huit victoires. Image : une pieuvre sur la glace, un balai de préposé.
- **La pluie de rats** — *bonne, avec un prix · glace · les partisans*
  Fait : après un but à domicile, ton club lance plus ; le prix, une mineure de retard au troisième. Saveur : Florida, 1996, les rats de plastique ; la ligue en fait une règle. Image : des rats de plastique sur la glace.
- **La grippe dans le vestiaire** — *tuile · vestiaire · le physio* — trois joueurs perdent des jambes, une semaine de cédule.
- **La ville s'emballe** — *bonne · presse · l'analyste* — entre après quatre victoires de suite : des jetons et la foule en feu au prochain match à domicile.
- **Le proprio s'impatiente** — *tuile · argent · le proprio* — entre après un bilan raté : une affiche de moins ce quart, ou de l'espace de moins.
- **L'agent appelle** — *tuile · argent · un agent* — entre quand tu signes : le joueur veut jouer plus haut ; sinon son doute commence.
- **Son nom circule** — *tuile · presse · l'analyste* — un joueur de ta tête au cœur d'une rumeur : il joue en dessous de lui jusqu'à ce que tu le gardes ou le sortes. Saveur : la situation 🗞️ du 82-0.
- **La suspension** — *tuile · la ligue l'annonce* — un joueur qui a pris trois punitions en deux matchs (le fait vrai) manque des matchs (les absents). Combo : **Le conseiller juridique**.
- **L'avion dérouté** — *tuile, pur hasard · cédule · le responsable des voyages* — une tempête : ton prochain match en visite se joue comme un dos-à-dos.
- **Leur coach congédié** — *tuile pour toi · rivalité · l'analyste* — ton prochain adversaire vient de changer de coach : sa lancée repart.
- **Le gardien de la Zamboni chez eux** — *bonne · glace · la ligue* — leurs deux gardiens manquent : leur gardien d'urgence garde ce soir. Saveur : Foster 2018, Ayres 2020.
- **La soirée hommage** — *bonne · vestiaire · le capitaine* — un ancien de ton cartable fait la mise au jeu protocolaire : ton club lance plus en première.
- **Le trop de joueurs** — *tuile · glace · l'arbitre* — un changement raté : une mineure à toi à un mauvais moment. Saveur : le 10 mai 1979, trop de joueurs chez les Bruins ; Lafleur égalise en avantage, Lambert gagne en prolongation. Image : une bande de Boston Garden, sept chandails dans le même plan.
- **La bagarre générale** — *tuile ou bonne · rivalité · le capitaine* — un soir de rivalité où chaque 👊 jette les gants ; les absents suivent. Saveur : la bagarre du Vendredi saint, 20 avril 1984, au Forum. Image : des gants et des casques épars sur la glace.
- **La lettre du petit gars** — *bonne · vestiaire · les partisans* — un joueur nommé sur sa lancée la garde plus longtemps.
- **Le but dans son propre filet** — *tuile, pur hasard · glace* — dans un match serré, un but contre son camp. Saveur : le septième match Calgary-Edmonton du 30 avril 1986. [à poser] : une tuile qui change un pointage est-elle une forme ou une force ?

### La deuxième vague

- **La Classique en plein air** — *pur hasard · glace · la ligue l'annonce* — Fait : ton prochain match se joue dehors : les tirs sont moins précis, les jambes baissent plus vite. Saveur : la Classique Héritage, le 22 novembre 2003 au stade du Commonwealth d'Edmonton, dans un froid glacial. Image : une patinoire au milieu d'un stade, de la buée au-dessus des joueurs.
- **La brume de Buffalo** — *pur hasard · glace · l'analyste* — Fait : une brume sur la glace : les tirs de loin deviennent plus dangereux (le gardien ne voit pas). Saveur : la finale du 20 mai 1975 à Buffalo, jouée dans la brume ; Jim Lorentz y abat une chauve-souris d'un coup de bâton. Image : des joueurs qui patinent dans la brume.
- **La bulle** — *pur hasard · un quart · la ligue* — Fait : aucun public pendant un quart : la foule ne joue pas, domicile et visite se valent. Saveur : les bulles d'Edmonton et de Toronto, à l'été 2020.
- **La tempête** — *tuile · cédule · le responsable des voyages* — Fait : ton match est reporté et rejoué plus tard, en dos-à-dos. [mécanique neuve] : déplacer un match de la cédule.
- **La chicane de vestiaire** — *tuile · vestiaire · le capitaine* — Fait : deux joueurs nommés ne se parlent plus : leur accord de ligne tombe tant qu'ils jouent ensemble.
- **Le joueur qui demande à partir** — *tuile · argent · un agent* — Fait : il joue en dessous de lui jusqu'à ce que tu le sortes ; le sortir libère tout son salaire, une fois.
- **Le congé de paternité** — *bonne · vestiaire · le joueur lui-même* — Fait : un joueur nommé manque un match, puis revient sur sa lancée.
- **Le record en vue** — *bonne · presse · l'analyste* — Fait : un joueur à un but d'un chiffre rond (son 50e, son 500e) : la foule en feu jusqu'à ce qu'il l'ait, des jetons quand il l'a.
- **La surfaceuse en panne** — *tuile · glace · le préposé* — Fait : la glace n'est pas refaite : la troisième période se joue sur une glace molle.
- **Le juge de lignes à la place de l'arbitre** — *pur hasard · glace · l'arbitre* — Fait : l'arbitre se blesse : moins de punitions sifflées le reste du match.
- **La vague de chaleur** — *pur hasard · glace* — Fait : une glace molle d'office pour une semaine de cédule.
- **Le retour au bercail** — *bonne · presse · les partisans* — Fait : un joueur nommé joue dans sa ville natale : il est sur sa lancée ce soir.
- **Le soir des chapeaux** — *bonne · presse · les partisans* — Fait : entre après un tour du chapeau chez toi : des jetons, et le marqueur garde sa lancée.
- **La grève des arbitres** — *pur hasard · une semaine · la ligue* — Fait : des arbitres de remplacement : les punitions tombent plus au hasard, des deux côtés. Saveur : la grève des arbitres de la LNH en novembre 1993, et les arbitres remplaçants. Image : un chandail rayé sur un cintre.
- **La blessure au réchauffement** — *tuile, pur hasard · infirmerie · le physio* — Fait : un joueur ne joue pas ce soir ; son remplaçant arrive froid.
- **Le retour du traitement** — *bonne · infirmerie · le physio* — Fait : un blessé revient en avance, sur sa lancée. Saveur : le 2 mars 1993, Mario Lemieux reçoit son dernier traitement de radiothérapie le matin et joue le soir à Philadelphie, où la foule l'ovationne. Image : une foule adverse debout.
- **L'horloge brisée** — *pur hasard · glace* — Fait : l'horloge s'arrête : la période dure plus longtemps, et les jambes s'usent plus.
- **Le vol des bâtons** — *tuile · vestiaire · le préposé* — Fait : les bâtons de l'équipe disparaissent en voyage : tes cartes de badge ne sont pas fortes ce match.
- **Le 50-50 record** — *bonne · argent · le proprio* — Fait : la ville s'emballe sur le tirage : des jetons à la caisse.
- **Leur chandail retiré** — *tuile · rivalité · les partisans* — Fait : un soir d'hommage chez l'adversaire : leur foule en feu.
- **L'invitation au Match des étoiles** — *bonne · presse · la ligue* — Fait : un joueur nommé est invité : trois jours sans repos pour lui, mais sa lancée démarre.
- **La lettre du commissaire** — *tuile · argent · la ligue* — Fait : la ligue enquête : chaque carte de tricherie que tu as en main prend plus de risque d'être prise ce quart. Combo, contre toi : **La palette de 93**.

---

## 11. Événements gagnés, gardés en main (40)

> La moyenne ici, c'est « Boost de moral ». Tranché : *je les gagne, mais je choisis quand*. Gagnés en jouant (un gros match, un bilan, un galon), gardés, joués quand tu veux, au bureau (DG) ; ils posent un soir, une semaine, ou glissent une carte au destin.

- **La soirée des anciens** — *en main · DG ×1* — ton prochain match à domicile est un soir de foule en feu. Gagnée : un galon gravé.
- **Le défi lancé à la radio** — *en main · DG ×1* — ton prochain match contre le rival est un soir de rivalité. Combo : **Le policier**.
- **La semaine de la barbe** — *en main · DG ×1* — en séries, tes joueurs sur leur lancée la gardent toute la série. Saveur : les barbes des Islanders du début des années 1980.
- **Le voyage des pères** — *en main · DG ×1* — une semaine de route : tes jambes ne baissent pas, et la lancée d'un joueur nommé démarre. Saveur : le voyage des pères des clubs de la LNH.
- **La soirée de quilles** — *en main · DG ×1* — la chimie : deux joueurs nommés jouent comme s'ils avaient leur accord de ligne une semaine.
- **Les billets à deux piastres** — *en main · DG ×1* — un soir creux devient foule en feu ; la caisse perd quelques jetons.
- **Le discours du capitaine** — *en main · DG ×1* — un soir où tu tires de l'arrière au classement, le doute tombe chez tous tes joueurs.
- **La pratique à huis clos** — *en main · DG ×1* — la semaine suivante, aucune tuile du vestiaire ne se pige.
- **Le chandail rétro** — *en main · DG ×1* — un soir, un joueur nommé joue à l'édition de sa vraie saison (sa carte d'Album). [à poser] : une force d'un soir venue du cartable.
- **La conférence de presse incendiaire** — *en main · DG ×1 · un risque* — ton prochain adversaire devient ta bête noire le temps d'un match ; gagnée, plus de jetons ; perdue, « Son nom circule » entre.
- **Le retour au vieil aréna** — *en main · DG ×1* — un match à domicile se joue « chez vous » même en visite. Saveur : les matchs hors concours aux vieux arénas.
- **La photo d'équipe** — *en main · DG ×0* — avant le bilan, un objectif « ta place » se juge sur ton meilleur rang du quart plutôt que le dernier. [à poser] : il touche au proprio.
- **Le dernier match du Forum** — *en main · DG ×1 · une fois par run* — le dernier match de la saison régulière, tes vingt-trois jouent à leur meilleur niveau. Saveur : le 11 mars 1996, le dernier match au Forum. Image : le flambeau passé de main en main.
- **La rumeur qu'on lance** — *en main · DG ×1 · un risque en %* — tu glisses « Son nom circule » dans le paquet du destin, mais sur un joueur **d'un club de ta ligue** ; ça peut se retourner contre toi. [mécanique neuve] : une carte du destin qui vise l'autre.

### La deuxième vague

- **La pluie de toutous** — *en main · DG ×1* — un soir des Fêtes, la foule lance des toutous après ton premier but : foule en feu, et quelques jetons pour une œuvre. Saveur : la tradition de Hershey, dans la Ligue américaine. Image : une glace couverte de toutous.
- **Le souper au steak** — *en main · DG ×1* — deux trios nommés jouent comme s'ils avaient leurs accords de ligne une semaine.
- **La visite à l'hôpital** — *en main · DG ×1* — un joueur nommé démarre sa lancée ; la ville s'emballe un peu.
- **Le défi aux partisans** — *en main · DG ×1* — ton capitaine promet une victoire : gagnée, des jetons ; perdue, son doute.
- **La pratique publique** — *en main · DG ×1* — des jetons. Prix : les jambes du lendemain.
- **Le troisième chandail** — *en main · DG ×0* — un soir en couleurs de rechange : foule en feu à domicile.
- **Le casque de construction** — *en main · DG ×0* — le joueur du match reçoit le casque de chantier du vestiaire : sa lancée dure plus.
- **La soirée du millième** — *en main · DG ×1* — un joueur à mille matchs est honoré : il joue à son meilleur ce soir.
- **Les excuses publiques** — *en main · DG ×1* — une tuile de presse en cours tombe.
- **La convocation olympique** — *en main · DG ×1 · [époque]* — de 1998 à 2014, la pause olympique : tes joueurs invités reviennent sur leur lancée, les autres reposés. Saveur : les Jeux olympiques avec les joueurs de la LNH, de Nagano à Sotchi.
- **Le congé surprise** — *en main · DG ×1* — un jour de repos de plus dans la cédule pour tes joueurs.
- **La vidéo du rival** — *en main · DG ×1* — contre le rival du quart, tu vois leur carte d'ouverture avant de jouer.
- **La série télé dans le vestiaire** — *en main · DG ×1 · un risque* — des jetons pour tout le quart. Prix : une tuile de presse entre au paquet du destin. Saveur : la série 24/7 de HBO, avant la Classique hivernale, depuis 2010.
- **Le grand reportage** — *en main · DG ×1* — un joueur méconnu devient populaire : ses affiches rapportent plus.
- **La lettre d'un jeune partisan** — *en main · DG ×0* — un joueur en panne retrouve sa lancée.
- **Le pari des maires** — *en main · DG ×1 · un risque* — contre le rival : gagné, des jetons ; perdu, un joueur nommé doute. Saveur : les maires des deux villes qui parient avant une finale.
- **L'ultimatum au vestiaire** — *en main · DG ×1 · un risque en %* — tout le doute tombe, ou tout le monde doute une semaine.
- **Le jumelage des recrues** — *en main · DG ×1* — chaque recrue est jumelée à un vétéran : aucune ne doute ce quart.
- **La pratique sur le lac** — *en main · DG ×1* — une pratique dehors : chimie et jambes, une semaine.
- **Le party d'avance** — *en main · DG ×1 · [se brise]* — joué avant les séries : ton club joue au-dessus de lui la première ronde. Prix : perdue, la carte maudite « On a fêté trop tôt » entre.
- **La réunion sans le coach** — *en main · DG ×0* — après trois défaites, les joueurs se parlent : la séquence s'arrête de compter contre toi.
- **L'appel au commissaire** — *en main · DG ×1* — une suspension contre toi tombe. Prix : la ligue s'en souvient (la prochaine est plus longue).
- **Le plan secret du DG** — *en main · DG ×2* — une porte s'ouvre sans gros match gagné.
- **La soirée de lutte contre le cancer** — *en main · DG ×1* — un soir d'hommage : foule en feu, jetons pour une œuvre. Saveur : les soirées « Le hockey contre le cancer » de la LNH.
- **La rencontre avec l'idole** — *en main · DG ×1* — un jeune et son idole, vétéran de ton club, dans le même trio : leurs lancées liées (l'une démarre l'autre).
- **La retraite annoncée** — *en main · DG ×1* — un vétéran annonce qu'il part à la fin : il joue à son meilleur jusqu'au dernier match, puis quitte la run.

---

## 12. Coups qui brisent les règles (40)

> La moyenne ici, c'est « Coup bas : +dégâts ». Ici, chaque coup est **un vrai geste défendu de la LNH, ou une audace permise que personne n'ose** ; il a un gain que le moteur joue et un risque d'être pris, dit en % sur la face. JP : *palette illégale, blesser un joueur adverse, sortir gardien super tôt*. Ceux qui sont semés ailleurs (Plonger, La mise en jeu trichée, Le contrat à rallonge, Le rachat d'amnistie, Le gardien de la Zamboni, La masse des séries…) ne sont pas répétés.

### La tricherie

- **La palette de 93** — *Coups · posée · match · coach ×1 · un risque en %*
  Fait : la palette trop courbée : les tirs de ton meilleur tireur sont plus dangereux tout le match. Prix : s'ils demandent la mesure, une mineure à toi et le gain tombe.
  Saveur : finale de 1993, match 2 : Jacques Demers fait mesurer la palette de Marty McSorley ; Desjardins égalise à six contre quatre, puis marque en prolongation. Image : un bâton couché sur une règle, la courbe qui dépasse. Combo : **La mesure de leur palette** (en face).
- **La mesure de leur palette** — *Coups · en réaction · coach ×1 · un risque en %*
  Fait : en fin de match, tu demandes la mesure : légale, une mineure à toi ; illégale, l'avantage à toi. Combo : **Le six contre quatre** : c'est la séquence de 1993.
- **Le filet décroché** — *Coups · s'épuise · coach ×1 · un risque en %*
  Fait : ton gardien fait sauter le filet sur un deux contre un : le jeu s'arrête. Prix : vu, un tir de pénalité contre (la fusillade existe).
- **La fausse blessure** — *Coups · une fois par match · coach ×0 · un risque en %*
  Fait : un temps d'arrêt sans en être un : +1 de jambes partout (comme Le temps d'arrêt). Prix : vu, une mineure de retard.
- **Les jambières trop larges** — *Coups · posée · match · un risque en %*
  Fait : ton gardien ferme mieux l'angle. Prix : la ligue mesure : le gardien manque des matchs (suspension). Saveur : la LNH réduit l'équipement des gardiens en 2005.
- **Le vestiaire des visiteurs** — *Coups · posée · match · DG ×1 · un risque*
  Fait : à domicile, le vestiaire adverse est trop chaud : leurs jambes baissent un peu. Prix : la ligue l'apprend, une amende en jetons. Saveur : la légende des vestiaires des visiteurs des vieux arénas.

### La violence

- **Le coup qui blesse** — *Coups · une fois · coach ×2 · un gros risque en %*
  Fait : ton 👊 vise leur meilleur joueur : il sort du match (le canal de blessure du moteur, côté adverse). Prix : vu, ton joueur est suspendu plusieurs matchs, et « La bagarre générale » entre au paquet du destin.
  Saveur : la Série du siècle, 1972, match 6 : le coup de bâton sur la cheville de Valeri Kharlamov. [à poser] : c'est le plus noir des coups ; JP l'a nommé.
- **Le six-pouces** — *Coups · s'épuise · coach ×1 · un risque en %*
  Fait : un coup de bâton discret : leur tireur rate sa chance. Prix : vu, une mineure.
- **L'instigateur** — *Coups · s'épuise · coach ×1 · un risque en %*
  Fait : ton 🔧 provoque leur vedette jusqu'aux gants : elle va au cachot avec lui. Prix : la mineure de l'instigateur, en plus. Combo : **Les belles-mères**.
- **Le message du réchauffement** — *Coups · une fois par match · coach ×1*
  Fait : ton 👊 patine à la ligne rouge pendant le réchauffement : leurs petits joueurs frappent moins ce soir. Prix : leur 👊 cherche le tien.
- **Le coup de genou** — *Coups · s'épuise · un gros risque en %*
  Fait : leur défenseur ralentit tout le match (ses jambes). Prix : vu, une majeure et une suspension. [mécanique neuve] : la majeure.

### L'audace

- **Le gardien sorti à mi-match** — *Coups · une fois · coach ×2*
  Fait : « Retirer le gardien » joué en deuxième période, en retard de deux. Prix : le filet désert pendant de longues minutes. Brise : *sortir gardien super tôt* (JP). Saveur : Patrick Roy, entraîneur, 2013-14. Image : un filet vide au milieu d'un match, le tableau qui dit 2e période.
- **Le six contre quatre** — *Coups · en réaction · coach ×1*
  Fait : sur un avantage en fin de match, tu retires le gardien en plus : six attaquants contre quatre. Combo : **La palette de 93**.
- **Le trop de joueurs volontaire** — *Coups · une fois · coach ×1*
  Fait : dans les dernières secondes, à deux hommes de moins, tu mets un joueur de trop : la punition ne peut pas se servir. Brise : le livre des règlements. Saveur : Roger Neilson, à qui la ligue a récrit des règles. Combo : **Le lecteur du livre**.
- **Le défenseur au tir de pénalité** — *Coups · une fois · coach ×1 · rare*
  Fait : en fusillade, ton défenseur fonce sur leur tireur au lieu de ton gardien. Brise : une règle qui n'existe plus. Saveur : Neilson, au junior, avant que la ligue ferme le trou. [à poser] : on joue une règle que la vraie ligue a fermée.
- **La glace des séries** — *Coups · posée · série · DG ×1*
  Fait : tu laisses ta glace pousser lentement : leurs tireurs perdent. Combo : **Le maître de la glace**.

### Les exceptions de la ligue (en plus de celles semées ailleurs)

- **Le joueur hors des séries** — *Coups · une fois · DG ×1*
  Fait : à la fin de la saison, un joueur blessé sort de ta masse pour les séries, et un autre prend sa place sans compter au plafond. Brise : JP, *joueur en série compte pas sur la masse*.
- **L'exemption de ballottage** — *Coups · une fois · DG ×0*
  Fait : une recrue repart au club-école et revient sans passer par le ballottage. [mécanique neuve] : le club-école.

### La deuxième vague : la tricherie

- **Le chronométreur maison** — *Coups · posée · match · DG ×1 · un risque en %* — Fait : à domicile, l'horloge traîne quand tu mènes en fin de match. Prix : la ligue l'apprend, une amende en jetons.
- **La lumière rouge** — *Coups · en réaction · [époque] · un risque en %* — Fait : avant la reprise vidéo (1991), le juge de but de ton aréna allume la lumière sur un tir qui touche le poteau. Prix : vu, le but tombe et la ligue sévit.
- **Le changement après le dégagement** — *Coups · s'épuise · coach ×1 · un risque en %* — Fait : ton trio change malgré ton dégagement refusé. Prix : vu, une mineure. Brise : la règle de 2005.
- **Le tir de pénalité provoqué** — *Coups · s'épuise · coach ×1 · un risque en %* — Fait : ton manieur se laisse tomber en échappée : un tir de pénalité. Prix : vu, une mineure pour avoir plongé.
- **Les rondelles pas gelées** — *Coups · posée · match · DG ×1* — Fait : à domicile, les rondelles sortent chaudes : elles bondissent, et les manieurs adverses perdent. Prix : tes manieurs aussi.
- **Le gardien qui prend son temps** — *Coups · s'épuise · coach ×0 · un risque en %* — Fait : il traîne avant la mise en jeu : ton trio fatigué reprend son souffle. Prix : vu, une mineure pour retard.

### La deuxième vague : la violence

- **La mise en échec par-derrière** — *Coups · s'épuise · coach ×1 · un gros risque en %* — Fait : leur défenseur sort du match. Prix : vu, une majeure, une suspension. [mécanique neuve] : la majeure.
- **Le coude à la tête** — *Coups · s'épuise · coach ×1 · un gros risque en %* — Fait : leur vedette joue diminuée. Prix : vu, une suspension, et « Le règlement de comptes » entre chez eux.
- **Vider le banc** — *Coups · une fois · coach ×2 · un gros risque* — Fait : tout ton banc saute dans la bagarre : leur jeu robuste tombe pour le reste de la série. Prix : des suspensions pour plusieurs joueurs. Brise : la règle qui défend de quitter le banc.
- **Le coup sur les mains** — *Coups · s'épuise · coach ×1 · un risque en %* — Fait : leur sniper perd de sa finition pour le match. Prix : vu, une mineure.
- **Le harponnage** — *Coups · s'épuise · un risque en %* — Fait : leur trio s'use. Prix : vu, une double mineure.
- **La bagarre du réchauffement** — *Coups · une fois · coach ×1 · un risque* — Fait : avant le match, ton 👊 provoque une bagarre : leur premier trio commence sans souffle. Prix : des suspensions et une amende. Saveur : le 14 mai 1987, une bagarre générale éclate au réchauffement d'un match Canadiens-Flyers en séries. Image : des joueurs en chandail de pratique, des rondelles éparses.
- **Bousculer le gardien** — *Coups · s'épuise · coach ×1 · un risque en %* — Fait : leur gardien est déconcentré : son % d'arrêts baisse une période. Prix : vu, une mineure et leur 👊 qui répond.
- **L'après-sifflet** — *Coups · s'épuise · coach ×0* — Fait : une mêlée après le sifflet : des mineures aux deux, et leur meilleur joueur au cachot avec ton plombier.

### La deuxième vague : l'audace

- **La recrue en fusillade** — *Coups · une fois · coach ×1 · un risque* — Fait : ta recrue prend le premier tir : leur gardien ne la connaît pas, et elle marque plus souvent, ou elle gèle.
- **L'auxiliaire au septième match** — *Coups · une fois · coach ×2* — Fait : ton auxiliaire garde un septième match : frais, leur cahier ne le connaît pas. Prix : il n'a pas son rythme.
- **Deux trios seulement** — *Coups · posée · période* — Fait : une période à deux trios : tes meilleurs jouent tout. Prix : leurs jambes au match suivant.
- **Le défenseur de trop** — *Coups · posée · match* — Fait : un quatrième défenseur au lieu d'un quatrième ailier : ta zone se ferme. Prix : ton attaque tombe.
- **Le quatre contre quatre provoqué** — *Coups · s'épuise · coach ×1 · [époque]* — Fait : tu provoques des punitions égales pour ouvrir la glace à tes manieurs ; de 1985 à 1992, la ligue jouait plutôt à cinq contre cinq. Saveur : la règle de 1985 sur les punitions égales, qu'on a dite faite contre les Oilers.

### La deuxième vague : les exceptions de la ligue

- **Le pied dans la zone** — *Coups · en réaction · [époque]* — Fait : avant 1999-2000, un but marqué avec un patin dans le demi-cercle est refusé ; cette carte le fait compter. Saveur : la nuit du 19 au 20 juin 1999, le but de Brett Hull en troisième prolongation, le patin dans le demi-cercle ; la Coupe va à Dallas. Image : un patin sur la ligne bleue du demi-cercle.
- **Le but à la sirène** — *Coups · en réaction* — Fait : un but qui entre au dernier dixième de seconde compte : la reprise l'accorde.
- **Le joueur sans casque** — *Coups · posée · run · [époque]* — Fait : un joueur d'avant 1979 peut jouer sans casque (la clause des droits acquis) : il est plus rapide, et chaque blessure à la tête est plus grave. Saveur : Craig MacTavish, le dernier à jouer sans casque, en 1997. Image : une tête nue dans une foule de casques.

---

## 13. Les gardiens (20) — famille neuve

> La moyenne ici, c'est « +X % d'arrêts ». Le gardien est le seul joueur que tu choisis chaque soir (V34 : le choisir vaut des points pour vrai) ; ses cartes parlent de son style, de son usure et de ses exceptions de la ligue, une famille à part parce que le moteur le joue à part (`jambesGardien`, `noterDepart`, `six`).

- **Le masque de Plante** — *Gardiens · posée · run* — Fait : ton gardien ne manque jamais un match pour une blessure au visage. Saveur : le 1er novembre 1959, Jacques Plante revient au jeu avec un masque, le premier à en porter un pour de bon. Image : un masque de fibre de verre blanc, des trous pour les yeux.
- **Le papillon** — *Gardiens · posée · run · [époque]* — Fait : après 1985, les tirs bas perdent et les tirs hauts gagnent. Saveur : Glenn Hall l'invente ; Patrick Roy et François Allaire en font l'école. Combo : **Dans la lucarne**, contre lui.
- **Le gardien qui marque** — *Gardiens · en réaction · coach ×1 · un risque en %* — Fait : leur filet désert, ton gardien tire au lieu de dégager : un but, dit en %, ou une rondelle perdue devant ton filet. Saveur : Ron Hextall, le 8 décembre 1987, le premier gardien à marquer en lançant lui-même. Image : un gardien bâton levé, le filet adverse vide au loin. Combo : **Le gardien sorti à mi-match**, chez eux.
- **Le gardien bagarreur** — *Gardiens · s'épuise · coach ×1 · un risque* — Fait : ton gardien jette les gants ; sa punition est servie par un patineur, comme le veut la règle. Brise : la paix des gardiens. Saveur : le 26 mars 1997, Patrick Roy et Mike Vernon se battent au centre de la glace. Image : deux masques par terre au centre.
- **Le gardien qui parle à ses poteaux** — *Gardiens · posée · run · [grandit]* — Fait : chaque blanchissage lui laisse une marque ; ses marques montent son % en séries. Saveur : Patrick Roy, qui parlait à ses poteaux.
- **Le Dominateur** — *Gardiens · posée · run* — Fait : un style que leurs cartes ne lisent pas : chaque carte de tir contre lui a un résultat plus au hasard, souvent raté. Saveur : Dominik Hasek, deux fois joueur le plus utile de la LNH (1997 et 1998), un gardien.
- **Le tandem** — *Gardiens · posée · run · [combo seul]* — Fait : seul, un auxiliaire. Avec un partant au même niveau, ni l'un ni l'autre ne s'use à enchaîner.
- **Le gardien du printemps** — *Gardiens · posée · run · [multiplie]* — Fait : en séries, son % d'arrêts se multiplie. Prix : en saison, il est ordinaire.
- **Le relayeur** — *Gardiens · en réaction* — Fait : entré en relève, il garde mieux son premier tiers de match.
- **Le gardien qui joue la rondelle** — *Gardiens · posée · run · [époque]* — Fait : il sort les rondelles lui-même : tes sorties de zone vont plus vite ; après 2005, seulement dans le trapèze. Saveur : le trapèze de 2005, que plusieurs ont appelé la règle Brodeur. Image : le trapèze tracé derrière le filet.
- **Le grand gardien** — *Gardiens · posée · run* — Fait : il ferme les angles : leurs tirs de loin perdent. Prix : « La passe transversale » contre lui est plus dangereuse.
- **Le petit acrobate** — *Gardiens · posée · run* — Fait : l'inverse : la passe transversale perd, les tirs de loin gagnent.
- **Le troisième gardien** — *Gardiens · posée · séries* — Fait : en séries, un troisième gardien habille, sans compter au plafond.
- **La série de blanchissages** — *Gardiens · posée · run · [grandit]* — Fait : chaque blanchissage de suite le fait grandir ; un but contre remet le compte à zéro. Saveur : Brian Boucher, cinq blanchissages de suite en 2003-04, le record moderne. Image : un tableau indicateur à zéro, cinq fois.
- **Le gardien qui gèle tout** — *Gardiens · posée · run* — Fait : « Geler la rondelle » ne coûte rien. Prix : beaucoup de mises en jeu dans ta zone.
- **Le harponneur** — *Gardiens · s'épuise · coach ×0 · un risque en %* — Fait : il donne un coup de bâton dans les jambes de qui s'approche : leur échappée perd. Prix : vu, une mineure servie par un patineur.
- **Le gardien changé en pleine série** — *Gardiens · une fois · coach ×2 · [se brise]* — Fait : ton partant sort pour la série ; l'auxiliaire devient partant, plus fort le premier match (le choc).
- **Les sauts de ligne** — *Gardiens · posée · run · [combo seul]* — Fait : seul, rien. Avec « Le gardien qui parle à ses poteaux », il ne perd jamais sa marque sur un but de malchance. Saveur : Roy, qui ne marchait jamais sur les lignes en allant à son filet.
- **Le gardien d'urgence de l'aréna** — *Gardiens · une fois · gratuit* — Fait : l'aréna te prête son gardien d'urgence pour un soir. Brise : la règle du gardien d'urgence, ici à toi. Combo : **Le gardien de la Zamboni** (Joueurs).
- **Le dernier rempart** — *Gardiens · posée · run · rare* — Fait : ton gardien ne s'use plus à enchaîner. Prix : l'auxiliaire ne joue jamais, et son doute monte. Saveur : les 691 victoires de Martin Brodeur, le record de la LNH.

---

## 14. Les arbitres (16) — famille neuve

> La moyenne ici, c'est « l'arbitre corrompu ». Ici, l'arbitre est la règle elle-même, son humeur et ses erreurs connues ; les cartes jouent les punitions, que le moteur compte (`discipline`, la mineure, le cachot).

- **L'arbitre qui range son sifflet** — *Arbitres · posée · prolongation* — Fait : en prolongation de séries, presque plus de punitions, des deux côtés. Combo : **Le cœur sur la glace**.
- **Le bâton élevé non vu** — *Arbitres · une fois · en réaction* — Fait : une punition contre toi n'est pas sifflée. Saveur : la finale d'association de 1993, match 6 : Wayne Gretzky atteint Doug Gilmour d'un bâton élevé ; Kerry Fraser a reconnu plus tard qu'il ne l'avait pas vu. Image : un bâton levé, un arbitre de dos.
- **Les deux arbitres** — *Arbitres · posée · run · [époque]* — Fait : après 1998-99, deux arbitres : plus de punitions vues, des deux côtés.
- **L'arbitre maison** — *Arbitres · posée · match · DG ×1 · un risque en %* — Fait : à domicile, les punitions douteuses vont au visiteur. Prix : la ligue l'apprend : une amende, et un arbitre sévère chez toi au prochain match. Brise : la tricherie.
- **L'arbitre qui se rattrape** — *Arbitres · en réaction* — Fait : après une punition douteuse contre toi, la prochaine va à eux.
- **La reprise vidéo** — *Arbitres · posée · run · [époque]* — Fait : après 1991, un but douteux se revoit : les buts volés tombent, les deux côtés. Saveur : la reprise vidéo des buts, en 1991-92.
- **La tolérance zéro** — *Arbitres · posée · run · [époque]* — Fait : après 2005, l'accrochage est sifflé : tes manieurs se multiplient, tes 🔧 se divisent.
- **Le livre à la lettre** — *Arbitres · posée · match* — Fait : tout est sifflé : un soir « Des arbitres sévères », pour les deux.
- **L'arbitre recrue** — *Arbitres · posée · match* — Fait : les punitions tombent un peu au hasard.
- **Le rapport de l'arbitre** — *Arbitres · en réaction · un risque* — Fait : après une bagarre, l'arbitre écrit son rapport : une suspension possible, dite en %, pour le premier qui a frappé.
- **La parole au capitaine** — *Arbitres · en réaction · coach ×1 · un risque en %* — Fait : ton capitaine parle à l'arbitre : une mineure contre toi tombe, ou une mineure pour avoir trop parlé.
- **La mineure double** — *Arbitres · en réaction* — Fait : leur bâton élevé fait saigner ton joueur : quatre minutes au lieu de deux. Saveur : la double mineure pour un bâton élevé qui blesse, règle de la LNH.
- **Le hors-jeu différé** — *Arbitres · s'épuise · coach ×0* — Fait : ton trio ressort de zone à temps : le jeu ne s'arrête pas, leur trio reste enfermé.
- **Le dégagement hybride** — *Arbitres · posée · run · [époque]* — Fait : après 2013, le juge de lignes arrête un dégagement à la course : moins de blessures sur ces courses.
- **La mise en jeu recommencée** — *Arbitres · s'épuise · coach ×0* — Fait : tu fais recommencer une mise en jeu perdue. Saveur : le 9 novembre 2011, contre le 1-3-1, les arbitres font recommencer le jeu.
- **L'arbitre qui connaît ton dossier** — *Arbitres · posée · run · une tuile* — Fait : un 👊 au long dossier est sifflé plus vite. Combo : **Le récidiviste** (Maudites).

---

## 15. L'aréna et la foule (20) — famille neuve

> La moyenne ici, c'est « l'avantage du terrain +5 % ». Ici, chaque aréna a une glace, une taille et une foule qui ont existé ; le moteur connaît déjà la foule en feu, la glace molle et le local.

- **Le Forum** — *Aréna · posée · run* — Fait : à domicile, en séries, la foule en feu chaque soir. Saveur : le Forum de Montréal, de 1924 à 1996. Image : la façade du Forum (libre sur Commons, probable).
- **La petite patinoire du Garden** — *Aréna · posée · run* — Fait : chez toi, une glace plus petite : tes plombiers se multiplient, les manieurs se divisent, des deux côtés. Saveur : le vieux Boston Garden, plus court que la normale.
- **Le Chicago Stadium** — *Aréna · posée · run · [multiplie]* — Fait : une foule en feu se multiplie : l'aréna le plus bruyant de la ligue. Saveur : l'orgue et l'hymne couvert par la foule.
- **Le Colisée** — *Aréna · posée · run* — Fait : contre ta bête noire, chez toi, un soir de rivalité d'office. Saveur : le Colisée de Québec et les Nordiques.
- **L'Igloo** — *Aréna · une fois · DG ×1* — Fait : le toit s'ouvre : un match chez toi à ciel ouvert. Saveur : le toit rétractable de l'Igloo de Pittsburgh. Combo : **La Classique en plein air**.
- **L'air des Rocheuses** — *Aréna · posée · run* — Fait : à domicile en altitude, les visiteurs perdent plus de jambes. [mécanique neuve] : la géographie.
- **La glace du Sud** — *Aréna · posée · run* — Fait : à domicile, la glace molle d'office en avril. Combo : **Le trappeur**.
- **L'hymne chanté par la foule** — *Aréna · en réaction · DG ×0* — Fait : ton premier trio commence en feu.
- **Le « Olé, olé »** — *Aréna · en réaction* — Fait : quand tu mènes de trois, la foule chante : leurs joueurs doutent.
- **Les chapeaux sur la glace** — *Aréna · en réaction* — Fait : un tour du chapeau chez toi : la glace se nettoie, ton trio reprend du souffle, et des jetons.
- **L'invasion des visiteurs** — *Aréna · posée · match* — Fait : chez un voisin, leur foule est à toi : le local ne joue pas pour eux.
- **La foule qui siffle son gardien** — *Aréna · une tuile* — Fait : après trois buts contre à domicile, ton gardien est hué : son % baisse. Saveur : le 2 décembre 1995, la foule du Forum applaudit en riant un arrêt facile de Patrick Roy.
- **Les chandails lancés** — *Aréna · une tuile* — Fait : après une série de défaites, des chandails sur la glace : le doute pour tous.
- **Les billets de saison** — *Aréna · posée · run* — Fait : quelques jetons à chaque match à domicile, gagné ou non.
- **Le nouvel aréna** — *Aréna · posée · run · [grandit à l'envers]* — Fait : les premiers soirs, la foule en feu se multiplie ; chaque match à domicile l'éteint un peu.
- **Le spectacle d'avant-match** — *Aréna · posée · match* — Fait : un long spectacle : les visiteurs attendent dans le corridor, leurs jambes refroidissent. Saveur : les spectacles d'avant-match de Vegas, depuis 2017.
- **L'aréna inondé** — *Aréna · tuile, pur hasard* — Fait : tes matchs à domicile se jouent ailleurs pendant une semaine. Saveur : le Saddledome de Calgary, inondé en juin 2013.
- **La marée blanche** — *Aréna · posée · séries* — Fait : tout le monde en blanc : en séries, la foule en feu à domicile. Saveur : le « whiteout » de Winnipeg, depuis 1987.
- **La glace grise** — *Aréna · posée · run* — Fait : une vieille glace qui fait bondir la rondelle : les chances de qualité perdent, chez toi. Combo : **Le lob de la ligne rouge**.
- **Le silence** — *Aréna · une tuile* — Fait : un but contre en fin de match chez toi : la foule se tait, ton trio doute.

---

## 16. Les médias (15) — famille neuve

> La moyenne ici, c'est « la presse vous aime : +moral ». Ici, les médias sont des voix qui existent (`EXPEDITEURS` : l'analyste à la télé, le service des communications) et la sorte « presse » des cartes du destin ; leurs cartes jouent sur le doute, la lancée et les jetons.

- **La Soirée du hockey** — *Médias · posée · run* — Fait : tes matchs du samedi rapportent plus de jetons ; la pression aussi (le doute vient plus vite le samedi). Saveur : la Soirée du hockey à Radio-Canada, depuis 1952. Image : un vieux téléviseur en bois, une glace en noir et blanc.
- **La ligne ouverte du lundi** — *Médias · une tuile* — Fait : un joueur nommé est critiqué : il doute, ou il répond sur la glace, dit en %.
- **La une du lendemain** — *Médias · en réaction* — Fait : après un gros match gagné, des jetons et la lancée du joueur du match.
- **La citation qui fâche** — *Médias · une fois · DG ×1 · un risque* — Fait : ton capitaine dit un mot de trop sur le rival : le prochain match est un soir de rivalité, et leur 👊 cherche le tien.
- **Le coach qui pique** — *Médias · une fois · DG ×1* — Fait : en conférence de presse, ton coach provoque l'adversaire : leur discipline baisse au prochain match.
- **La fuite** — *Médias · une tuile* — Fait : ton plan de match est connu : « La réplique » de leur côté ne coûte rien.
- **L'entrevue d'entracte** — *Médias · en réaction · coach ×0* — Fait : un joueur nommé parle à l'entracte : sa lancée démarre, ou il est déconcentré, dit en %.
- **La caméra au banc** — *Médias · une tuile* — Fait : ton engueulade est filmée : le vestiaire doute une semaine.
- **Le descripteur maison** — *Médias · posée · run* — Fait : à domicile, chaque but de ton club allonge sa lancée. Saveur : les cris de but des descripteurs de la radio.
- **La couverture du magazine** — *Médias · une tuile qui paie* — Fait : un joueur nommé en couverture : des jetons tout de suite. Prix : sa lancée tombe la semaine d'après. Saveur : la malédiction de la couverture, que les athlètes craignent.
- **Les experts d'avant-saison** — *Médias · posée · run · [grandit]* — Fait : si on te prédit dans les derniers, chaque victoire au-dessus de la prédiction rapporte des jetons, de plus en plus.
- **Le bulletin de mi-saison** — *Médias · en réaction* — Fait : au bilan du deuxième quart, un joueur nommé est désigné « la surprise » : sa lancée démarre.
- **Les réseaux sociaux** — *Médias · posée · run · [époque]* — Fait : après 2010, chaque victoire fait monter un peu la ville, chaque défaite un peu le doute.
- **La conférence de presse du proprio** — *Médias · une tuile* — Fait : le proprio promet les séries : un objectif de plus ce quart, et des jetons si tu le tiens.
- **Le silence radio** — *Médias · une fois · DG ×1* — Fait : ton club ne parle plus aux journalistes une semaine : aucune carte de presse ne se pige.

---

## 17. Le repêchage, les espoirs et le club-école (20) — famille neuve

> La moyenne ici, c'est « Espoir : potentiel ★★★★ ». Ici, le repêchage est déjà le début d'une run (six tours, vingt-trois sans cartable) et le ballottage son seul lien avec un club-école ; ces cartes jouent les tours, les bandes, les prêts. Le club-école entier est [mécanique neuve].

- **Le choix de 9e ronde** — *Repêchage · une fois · DG ×1 · [grandit]* — Fait : au repêchage, un Soutien tiré tard, à bas salaire, qui monte d'un niveau à son premier galon. Saveur : Luc Robitaille, 171e choix en 1984 ; Pavel Datsyuk, 171e en 1998 ; Henrik Zetterberg, 210e en 1999. Image : une feuille de repêchage, un nom tout en bas.
- **Le premier choix au total** — *Repêchage · une fois · DG ×2* — Fait : un tour dans la plus haute bande. Prix : la pression : son doute vient deux fois plus vite.
- **La loterie** — *Repêchage · une fois · un risque en %* — Fait : un tour de repêchage devient, dit en %, un vestiaire de la plus haute bande. Saveur : la loterie de 2005, qui donne Sidney Crosby à Pittsburgh.
- **La recrue de 18 ans** — *Repêchage · une fois* — Fait : une recrue du junior, Soutien, qui joue Régulier dès le deuxième quart. Combo : **Le junior de neuf matchs**.
- **La navette de Laval** — *Club-école · posée · run* — Fait : un joueur descend au club-école et remonte sans passer par le ballottage ; en bas, il ne compte qu'en partie au plafond. [mécanique neuve] : le club-école. Combo : **Le contrat à deux volets**.
- **Le vétéran de la Ligue américaine** — *Club-école · une fois* — Fait : au ballottage, un joueur de trente ans qui n'a jamais percé : meilleur qu'il en a l'air, pour un prêt.
- **La Coupe Calder** — *Club-école · posée · run* — Fait : si ton club-école gagne ses séries (tiré en %, selon tes prêts envoyés), tes espoirs rappelés reviennent sur leur lancée. [mécanique neuve].
- **L'espoir en feu** — *Club-école · une fois · DG ×1* — Fait : un espoir rappelé arrive sur sa lancée.
- **Le camp des recrues** — *Repêchage · une fois* — Fait : avant la run, un espoir se montre : un tour de repêchage de plus, Soutien seulement.
- **Le dépisteur d'Europe** — *Repêchage · une fois* — Fait : au repêchage, un joueur venu d'Europe tard, âgé, à bas prix.
- **Le choix échangé** — *Repêchage · une fois* — Fait : tu cèdes un tour de repêchage pour des jetons au départ.
- **Le tour de plus** — *Repêchage · une fois* — Fait : un tour de repêchage supplémentaire.
- **Le choix qui déçoit** — *Repêchage · une tuile* — Fait : un premier tour qui ne joue jamais à son niveau ; il ne sort qu'au rachat.
- **Une saison de plus au junior** — *Repêchage · une fois · [grandit]* — Fait : un espoir renvoyé au junior revient au dernier quart, un palier plus haut.
- **L'autobus de la Ligue américaine** — *Club-école · une tuile* — Fait : un prêt rappelé arrive les jambes lourdes après dix heures d'autobus.
- **Le parrain** — *Repêchage · posée · run* — Fait : une recrue habite chez un vétéran de ton club : dans le même trio, la recrue ne doute pas. Saveur : Sidney Crosby, recrue, loge chez Mario Lemieux.
- **Le repêchage d'expansion** — *Repêchage · une fois · DG ×2* — Fait : tu tires un joueur que chaque club n'a pas protégé. Saveur : les Golden Knights de 2017, finalistes à leur première saison. [à poser] : JP l'a écarté le 27 nov. 2026 ; ici, une carte rare plutôt que le départ de chaque run.
- **Le joueur jamais repêché** — *Repêchage · une fois* — Fait : un joueur hors des bandes, à bas salaire, qui peut devenir Pilier. Saveur : Martin St-Louis, jamais repêché, joueur le plus utile de la LNH en 2004.
- **La liste de protection** — *Repêchage · posée · run* — Fait : trois joueurs de ton effectif protégés : aucune tuile du destin ne peut les viser.
- **Le premier match** — *Repêchage · une fois · [combo seul]* — Fait : seule, rien. Le soir du premier match d'un joueur chez toi, sa première carte de tir est très dangereuse.

---

## 18. Les rivalités (15) — famille neuve

> La moyenne ici, c'est « Nemesis +10 % ». Ici, les rivalités sont ce que la run sait déjà : le rival du quart, la bête noire, le soir de rivalité ; les cartes les nourrissent.

- **La bataille du Québec** — *Rivalités · posée · run* — Fait : contre ta bête noire, chaque match est un soir de rivalité, et chaque victoire rapporte double. Saveur : Nordiques et Canadiens, dans les années 1980.
- **La plus vieille rivalité** — *Rivalités · posée · run · [grandit]* — Fait : chaque série contre un même club grandit ta revanche contre lui. Saveur : Canadiens et Bruins, le duo le plus souvent affronté en séries.
- **La bataille de l'Alberta** — *Rivalités · posée · run* — Fait : contre un club de ta province (géographie, [mécanique neuve]), la foule en feu chez les deux.
- **La rancune** — *Rivalités · en réaction* — Fait : un club qui blesse un de tes joueurs devient ta bête noire.
- **Le règlement de comptes** — *Rivalités · en réaction · coach ×0* — Fait : au match suivant, ton 👊 joue « Le policier » gratuitement contre celui qui a frappé. Saveur : le 26 mars 1997, Avalanche-Red Wings, la revanche de la mise en échec de 1996 sur Kris Draper. Image : deux gardiens qui se battent au centre.
- **Le rival qui se renforce** — *Rivalités · une tuile* — Fait : ton rival du quart signe une vedette : il monte d'une étape d'édition.
- **La disette contre eux** — *Rivalités · posée · run · [grandit]* — Fait : chaque défaite contre ta bête noire grandit ta revanche ; la première victoire la vide d'un coup en jetons.
- **Le duel des capitaines** — *Rivalités · une fois* — Fait : ton capitaine contre le leur : celui qui marque le premier donne la lancée à tout son club.
- **Le retour de l'ancien** — *Rivalités · une tuile ou une bonne* — Fait : un joueur sorti de ton club joue contre toi : il brûle ou il gèle, dit en %.
- **L'affiche contre la bête noire** — *Rivalités · posée · quart* — Fait : une affiche posée contre ta bête noire, gagnée, ouvre quatre portes au lieu de trois.
- **La rivalité de division** — *Rivalités · posée · run* — Fait : tes voisins de division deviennent des rivaux : plus de soirs de rivalité. [mécanique neuve] : les divisions.
- **Les Six originaux** — *Rivalités · posée · run* — Fait : contre un club des six originaux, la foule en feu des deux côtés.
- **La guerre des gardiens** — *Rivalités · en réaction* — Fait : ton gardien contre le leur : le premier à accorder un but donne le doute à son club.
- **Le match de la haine** — *Rivalités · posée · match · [multiplie]* — Fait : ce soir, tes 👊 et leurs 👊 se multiplient : plus de bagarres, plus de cachot, des deux côtés.
- **La poignée de main** — *Rivalités · en réaction* — Fait : à la fin d'une série gagnée, la rivalité se ferme : la bête noire n'en est plus une, et des jetons. Saveur : la poignée de main d'après-série.

---

## 19. Les superstitions et les rituels (18) — famille neuve

> La moyenne ici, c'est « Porte-bonheur : +chance ». Ici, chaque rituel est un vrai geste de vestiaire, qui grandit tant qu'on le respecte et se brise si on le rompt : la forme la plus Balatro de tout le jeu.

- **Ne pas toucher le trophée de l'association** — *Superstitions · en réaction · [se brise]* — Fait : en finale d'association gagnée, tu peux toucher le trophée : des jetons tout de suite. Prix : un risque en % que la carte maudite « On a fêté trop tôt » entre. Saveur : les capitaines qui refusent de toucher le trophée Prince-de-Galles ou Clarence-Campbell.
- **Le même chemin** — *Superstitions · posée · run · [grandit]* — Fait : tant que ton club gagne, il prend le même chemin à l'aréna : sa lancée de club grandit. Une défaite la brise.
- **Les pâtes de quatre heures** — *Superstitions · posée · run* — Fait : les jambes du match reviennent un peu.
- **La sieste** — *Superstitions · posée · run* — Fait : un match en soirée après une sieste : ton premier trio plus frais.
- **Ne pas marcher sur le logo** — *Superstitions · posée · run · une tuile cachée* — Fait : tant que personne ne marche sur le logo du vestiaire, rien. Un joueur qui doute le piétine : tout le vestiaire doute un soir.
- **Nos bras meurtris** — *Superstitions · posée · run* — Fait : tes joueurs gravés d'un galon dans la run doutent moins. Saveur : les mots du poème de John McCrae, au mur du vestiaire du Canadien : « Nos bras meurtris vous tendent le flambeau ». Image : l'inscription au-dessus des casiers.
- **Le bâton chanceux** — *Superstitions · posée · run · [grandit] [se brise]* — Fait : le bâton du dernier but grandit à chaque but ; s'il casse (un risque en % par match), la carte part.
- **Le dernier sur la glace** — *Superstitions · posée · run* — Fait : le même joueur quitte toujours la glace en dernier au réchauffement : sa lancée tient.
- **Gloria** — *Superstitions · posée · run · [grandit]* — Fait : après chaque victoire, la chanson ; chaque victoire de suite fait grandir la lancée de tout ton club. Saveur : les Blues de 2019, derniers de la ligue en janvier, champions en juin, au son de « Gloria ». Image : un juke-box dans un bar.
- **Les bas pas lavés** — *Superstitions · posée · run · [grandit] [se brise]* — Fait : pendant une séquence de victoires, ton gardien ne lave pas ses bas : son % monte. Une défaite les lave.
- **La tape sur les jambières** — *Superstitions · posée · run* — Fait : avant le match, chaque patineur tape les jambières de son gardien : il commence sans doute.
- **Le numéro 13** — *Superstitions · posée · run · une tuile qui paie* — Fait : un joueur qui porte le 13 coûte moins au plafond ; ses coéquipiers superstitieux doutent un peu.
- **La cravate du coach** — *Superstitions · posée · run · [grandit]* — Fait : ton coach porte la même cravate tant que tu gagnes : sa règle grandit.
- **La barbe des séries** — *Superstitions · posée · séries · [grandit]* — Fait : chaque ronde passée fait grandir la lancée de tous. Combo : **La semaine de la barbe**.
- **Le surnom** — *Superstitions · une fois* — Fait : un joueur reçoit un surnom de la foule : sa lancée démarre, et la ville s'emballe un peu.
- **Les sauts de lignes du gardien** — *Superstitions · posée · run* — Fait : ton gardien ne marche jamais sur une ligne : il ne doute pas après un but de malchance.
- **Le capitaine sort en dernier** — *Superstitions · posée · run* — Fait : ton capitaine sort le dernier du vestiaire : en troisième période, ton club ne doute pas.
- **Le baiser à la Coupe** — *Superstitions · une fois* — Fait : après la Coupe seulement : chaque joueur qui la soulève voit sa carte gravée « La Coupe » (le galon existe) et un doublon.

---

## 20. L'équipement (15) — famille neuve

> La moyenne ici, c'est « Bâton légendaire : +10 tir ». Ici, l'équipement a une époque et une règle, et chaque carte touche le tir, la blessure ou la vitesse que le moteur connaît.

- **Le bâton de bois** — *Équipement · posée · run · [époque]* — Fait : un joueur d'avant 2000 : ses tirs sur réception perdent, ses passes gagnent.
- **Le bâton composite** — *Équipement · posée · run · [époque] [se brise]* — Fait : après 2000, des tirs plus forts ; un risque en % par match qu'il casse au pire moment (la carte de badge saute ce match).
- **Les Cooperall** — *Équipement · posée · run · [époque]* — Fait : les pantalons longs : plus de vitesse, mais les joueurs glissent dans la bande, plus de blessures. Saveur : les Flyers et les Whalers les portent au début des années 1980, puis la ligue les interdit. Image : des pantalons noirs jusqu'aux chevilles.
- **Les épaulières de plastique dur** — *Équipement · posée · run · [époque]* — Fait : tes mises en échec blessent plus souvent, et tu te blesses moins.
- **La visière** — *Équipement · posée · run · [époque]* — Fait : après 2013 (obligatoire pour les nouveaux), moins de blessures au visage. Prix : tes 👊 jettent moins les gants.
- **L'aiguisage creux** — *Équipement · posée · run* — Fait : plus de vitesse, moins de stabilité : tes manieurs gagnent, tu perds plus de bagarres.
- **Les jambières de cuir brun** — *Équipement · posée · run · [époque]* — Fait : avant 1990, ton gardien ralentit en troisième période (le cuir boit l'eau).
- **Le chandail trop ample** — *Équipement · posée · run · un risque en %* — Fait : ton gardien bloque plus avec son chandail. Prix : la ligue mesure, une amende.
- **La courbe d'avant** — *Équipement · posée · run · [époque]* — Fait : un joueur des années 1970 garde la courbe permise de son temps : ses tirs lèvent mieux. Combo : **La palette de 93**.
- **La grille complète** — *Équipement · posée · run* — Fait : aucune blessure au visage. Prix : sa vision : il passe moins bien.
- **Les patins neufs** — *Équipement · une tuile* — Fait : un joueur nommé étrenne des patins : ses jambes baissent plus vite un match.
- **La sangle de combat** — *Équipement · posée · run · un risque* — Fait : sans sangle, ton 👊 enlève son chandail et gagne plus de bagarres. Prix : vu, une inconduite. Saveur : la « règle Rob Ray », qui oblige à attacher le chandail aux pantalons. Image : un chandail vide au bout des bras d'un adversaire.
- **La rondelle qui brille** — *Équipement · posée · match · [époque]* — Fait : un match télévisé de 1996 à 1998 : des jetons. Saveur : la rondelle lumineuse de FOX, aux États-Unis. Image : une rondelle avec une traînée bleue.
- **Le masque peint** — *Équipement · posée · run · cosmétique* — Fait : la foule l'aime : à domicile, un soir de plus en feu par quart.
- **Le gant d'un coéquipier** — *Équipement · une fois* — Fait : ton joueur aux mains abîmées emprunte un gant : il joue sans perte ce soir.

---

## 21. Les voyages et la cédule (15) — famille neuve

> La moyenne ici, c'est « Voyage : −fatigue ». Ici, la cédule du 82-0 est la vraie (`ceduleDe` : 82 matchs en 186 jours, ses dos-à-dos) ; les cartes jouent ses voyages, ses pauses et ses longues séries à domicile ou sur la route.

- **Le voyage en Californie** — *Voyages · posée · semaine* — Fait : trois matchs au soleil : la glace molle d'office, et tes jambes reviennent mieux entre deux.
- **Le décalage** — *Voyages · une tuile* — Fait : d'une côte à l'autre, ton premier match après le voyage commence sans souffle. [mécanique neuve] : la géographie.
- **La série en Europe** — *Voyages · une fois* — Fait : deux matchs outre-mer : des jetons, et un dos-à-dos de plus au retour. Saveur : les séries mondiales de la LNH, à Stockholm, Prague ou Helsinki.
- **La pause des étoiles** — *Voyages · posée* — Fait : tes joueurs reviennent reposés de la pause, sauf ceux qui sont invités.
- **La pause olympique** — *Voyages · posée · [époque]* — Fait : de 1998 à 2014, deux semaines sans match : jambes pleines, mais les blessés des Jeux reviennent amochés.
- **La semaine de congé** — *Voyages · posée · [époque]* — Fait : depuis 2016-17, une semaine de congé : jambes pleines au retour, mais le premier match se joue rouillé.
- **Le match de l'après-midi** — *Voyages · une tuile* — Fait : un match à 13 h : ton premier trio arrive moins frais.
- **Trois matchs en quatre soirs** — *Voyages · une tuile* — Fait : la cédule serrée : l'usure se multiplie.
- **Le Nouvel An dehors** — *Voyages · une fois* — Fait : la Classique hivernale du 1er janvier : un soir en plein air, des jetons, la ville s'emballe. Saveur : la Classique hivernale, depuis le 1er janvier 2008.
- **L'autobus de nuit** — *Voyages · une tuile* — Fait : après un match, l'autobus jusqu'à la ville suivante : jambes du lendemain plus lourdes.
- **L'alarme de feu à l'hôtel** — *Voyages · une tuile* — Fait : en séries, en visite, une alarme réveille ton club à 3 h : jambes plus lourdes le soir.
- **La longue série à domicile** — *Voyages · posée · [grandit]* — Fait : chaque match de suite à domicile fait grandir la foule en feu.
- **La longue route** — *Voyages · posée · [grandit]* — Fait : chaque match de suite en visite fait grandir la chimie de tes lignes (le groupe soudé).
- **La saison en divisions** — *Voyages · posée · run · [époque]* — Fait : 56 matchs, contre tes voisins seulement. Saveur : la saison 2020-21, en divisions réalignées. [mécanique neuve].
- **Le vol nolisé de la Coupe** — *Voyages · une fois · séries* — Fait : en séries, aucun voyage ne coûte de jambes.

---

## 22. Les règles de la ligue (23) — famille neuve

> La moyenne ici, c'est un mutateur inventé (« la gravité double »). JP : briser les règles, ce sont **des exceptions de la vraie ligue, pas des règles inventées**. Chaque carte d'ici est donc une règle qui a vraiment existé, dans la LNH d'un autre temps ou dans une autre ligue. Jouée, elle change la règle de la saison pour **tous les clubs de ta ligue**, à la façon des bons d'achat de Balatro : la ligue entière la vit, et c'est à toi d'en profiter. Forme : *[règle de saison] · posée · run (ou quart) · DG ×2*. La plupart demandent que le classement se compte autrement : [mécanique neuve] pour toutes, sauf mention.

- **La victoire à trois points** — Fait : une victoire en temps réglementaire vaut trois points, en prolongation ou en fusillade deux. L'objectif des points du proprio se compte pareil. Saveur : la LPHF, la ligue professionnelle de hockey féminin, compte ainsi depuis 2024. Combo : **Le tireur de gardien** (retirer à égalité pour aller chercher le troisième).
- **Pas de point de défaite** — *[époque]* — Fait : une défaite en prolongation ne vaut rien, comme avant 1999-2000.
- **Le match nul** — *[époque]* — Fait : pas de fusillade : après la prolongation, un nul et un point chacun, comme avant 2005-06.
- **La mort subite abolie** — *[époque]* — Fait : pas de prolongation en saison, des nuls, comme de 1942 à 1983.
- **Le trois contre trois** — *[époque]* — Fait : la prolongation à trois contre trois, comme depuis 2015-16 : tes manieurs se multiplient.
- **Le quatre contre quatre** — *[époque]* — Fait : la prolongation à quatre contre quatre, comme de 1999 à 2015.
- **La ligne rouge** — *[époque]* — Fait : la passe de deux lignes est hors-jeu, comme avant 2005 : les échappées perdent, la trappe gagne. Combo : **La trappe**.
- **Le trapèze** — *[époque]* — Fait : les gardiens ne jouent la rondelle que dans le trapèze, comme depuis 2005.
- **Le dégagement hybride** — *[époque]* — Fait : moins de blessures sur les courses aux dégagements.
- **Pas de changement après un dégagement** — *[époque]* — Fait : le trio qui dégage reste sur la glace, comme depuis 2005 : les jambes comptent plus.
- **La contestation des entraîneurs** — *[époque]* — Fait : chaque club peut contester un but, comme depuis 2015 : « Le vidéo » devient une carte de tous.
- **Le plafond gelé** — Fait : le plafond ne bouge pas de la saison, et le rachat coûte plus. Saveur : le plafond gelé à 81,5 M$ de 2020-21 à 2022-23, la pandémie.
- **Le lock-out** — Fait : la saison est raccourcie à 48 matchs : les quarts aussi, le proprio plus pressé. Saveur : les saisons de 48 matchs de 1994-95 et de 2012-13. Image : un aréna fermé, un cadenas.
- **Les séries à vingt-quatre** — Fait : vingt-quatre clubs aux séries, avec une ronde de qualification. Saveur : le format de la bulle de 2020.
- **Les premières rondes en trois de cinq** — *[époque]* — Fait : la première ronde se joue en trois de cinq, comme de 1980 à 1986 : le mur est plus mince, et plus traître.
- **La règle de l'instigateur** — *[époque]* — Fait : celui qui commence une bagarre prend une punition de plus, comme depuis 1992 : « Le policier » coûte plus.
- **Les pauses publicitaires** — Fait : trois pauses par période : tes jambes reviennent un peu à chaque pause, et tes meilleurs jouent plus.
- **Pas de mise en échec** — Fait : la mise en échec est interdite, comme au hockey féminin international : tes 🦍 se divisent, tes manieurs se multiplient.
- **La grande glace** — Fait : une patinoire de dimension internationale : tes manieurs se multiplient, tes plombiers se divisent.
- **Les deux minutes au complet** — Fait : une mineure se sert au complet même si l'avantage marque : un avantage peut marquer deux fois. Saveur : la LNH change cette règle en 1956, après les trois buts de Jean Béliveau en 44 secondes d'un même avantage, le 5 novembre 1955. Combo : **Le parapluie**.
- **Le classement au pourcentage** — Fait : le classement se lit au pourcentage de points, pas au total. Saveur : la saison interrompue de 2019-20.
- **L'ère sans plafond** — *[époque]* — Fait : pour la run, pas de plafond, comme avant 2005-06 ; chaque joueur coûte en jetons à la signature au lieu d'espace. [à poser] : c'est défaire « le plafond mord ».
- **Le gardien qui ne passe pas la ligne rouge** — Fait : la vraie règle (un gardien ne joue pas au-delà de la ligne rouge) devient la carte qui la lève : ton gardien peut aller jouer la rondelle loin. Brise : la règle. Combo : **Le gardien qui marque**.

---

## 23. Les légendes (25) — famille neuve

> Les jokers légendaires de Balatro : uniques, mythiques, absurdes de force, et chacune avec son prix ou sa condition. Une légende par run au plus ; elle sort très rarement, d'une pochette, d'une Coupe, d'un galon rare. La moyenne ici, c'est « Légende : +50 % tout » : chaque légende d'ici est **un vrai exploit**, rejoué par une règle qui ne marche qu'à sa façon.

- **Le Rocket** — *Légendes · posée · run · [multiplie]* — Fait : en séries, la finition de ton meilleur marqueur se multiplie. Prix : son tempérament : chaque punition qu'il prend peut devenir une suspension. Saveur : Maurice Richard, 50 buts en 50 matchs en 1944-45 ; sa suspension de mars 1955 et l'émeute du Forum. Image : le regard du Rocket (photos d'époque du domaine public sur Commons, probables).
- **Les dix prolongations** — *Légendes · posée · séries · [grandit]* — Fait : chaque victoire en prolongation grandit la carte ; à dix, la Coupe se joue à un but de plus pour toi. Saveur : les Canadiens de 1993, dix victoires de suite en prolongation en séries. Image : un gardien bras levés, le chandail bleu-blanc-rouge.
- **Le but en vol** — *Légendes · posée · run · [transforme]* — Fait : en prolongation, ton meilleur défenseur Offensif devient attaquant et sa chance est très dangereuse. Saveur : Bobby Orr, le 10 mai 1970, le but de la Coupe en plein vol. Image : un joueur à l'horizontale au-dessus de la glace.
- **Cinq buts, cinq façons** — *Légendes · posée · run · [combo seul]* — Fait : rien, tant qu'un même joueur n'a pas marqué dans un même match à forces égales, en avantage, en désavantage, sur un tir de pénalité et dans un filet désert. Alors, la Coupe compte d'office un galon pour tous, et une montagne de jetons. Saveur : Mario Lemieux, le 31 décembre 1988. Image : cinq pictogrammes en rangée.
- **Cinquante en trente-neuf** — *Légendes · posée · saison · [grandit]* — Fait : la lancée de ton meilleur marqueur ne tombe jamais de la saison ; chaque but la grandit. Saveur : Wayne Gretzky, 50 buts en 39 matchs, le 30 décembre 1981.
- **Les dix points de Sittler** — *Légendes · une fois · [multiplie]* — Fait : un match, un joueur nommé : chaque point qu'il fait multiplie la chance du suivant. Saveur : Darryl Sittler, six buts et quatre passes, le 7 février 1976.
- **Vingt et une secondes** — *Légendes · une fois · [multiplie]* — Fait : après un but de ton joueur, ses deux prochaines chances dans la minute sont multipliées. Saveur : Bill Mosienko, trois buts en 21 secondes, le 23 mars 1952.
- **Dix-neuf séries** — *Légendes · posée · run · [grandit]* — Fait : chaque série gagnée rend la suivante plus facile (leur banc de séries perd une pièce). Saveur : les Islanders, dix-neuf séries de suite gagnées, de 1980 à 1984.
- **Trente-cinq sans défaite** — *Légendes · posée · saison · [grandit] [se brise]* — Fait : chaque match sans défaite grandit ta lancée de club ; la première défaite la brise et laisse des jetons selon la séquence. Saveur : les Flyers de 1979-80, 35 matchs sans défaite.
- **Huit défaites** — *Légendes · posée · saison* — Fait : tant que ton club a perdu moins de huit matchs, le proprio ne demande plus rien (les objectifs sont tenus d'office). Saveur : les Canadiens de 1976-77, huit défaites en 80 matchs.
- **Soixante-deux victoires** — *Légendes · posée · saison · une légende maudite* — Fait : ta saison est énorme : ta chance monte chaque soir de saison. Prix : en séries, la carte se retourne et ta chance baisse. Saveur : les Red Wings de 1995-96 et le Lightning de 2018-19, 62 victoires chacun, éliminés avant la Coupe (Tampa balayé en première ronde).
- **Les neuf bagues** — *Légendes · posée · run* — Fait : ton coach joue toutes les manies de ton cartable, une par match, à son choix. Saveur : Scotty Bowman, neuf Coupes comme entraîneur.
- **Le Gros Bill** — *Légendes · posée · run* — Fait : ton avantage numérique ne s'arrête pas au premier but. Saveur : Jean Béliveau, trois buts en 44 secondes d'un même avantage (1955). Combo : **Les deux minutes au complet**.
- **Le Démon blond** — *Légendes · posée · run · [époque]* — Fait : un joueur des années 1970, sans casque : sa vitesse se multiplie. Prix : chaque coup à la tête est plus grave. Saveur : Guy Lafleur, six saisons de suite de 50 buts, de 1974-75 à 1979-80. Image : des cheveux au vent, sans casque.
- **Le but de Henderson** — *Légendes · une fois* — Fait : à moins d'une minute de la fin d'un match à égalité, une chance quasi certaine. Saveur : Paul Henderson, le 28 septembre 1972, à Moscou, à 34 secondes de la fin. Image : un joueur dans les bras d'un coéquipier, devant un filet.
- **La Coupe de Bourque** — *Légendes · une fois · séries* — Fait : ton vétéran qui a fait le plus de runs sans Coupe : s'il la gagne, tout ton cartable reçoit un doublon. [à poser] : un effet d'une run à l'autre. Saveur : Ray Bourque, champion en 2001 après 22 saisons ; Joe Sakic lui tend la Coupe en premier.
- **La Coupe de Lanny** — *Légendes · une fois* — Fait : un vétéran qui annonce sa retraite marque dans le match de la Coupe, à coup sûr, s'il habille. Saveur : Lanny McDonald, but et Coupe en 1989, à son dernier match.
- **Les Broad Street** — *Légendes · posée · run · [multiplie]* — Fait : chaque punition chez toi multiplie l'intimidation : leurs petits joueurs lancent moins. Prix : le cachot, toujours. Saveur : les Flyers de 1974 et 1975, champions et les plus punis de la ligue.
- **La famille** — *Légendes · posée · run · [combo seul]* — Fait : compte les joueurs de ton effectif qui portent le même nom de famille : leur chimie se multiplie par ce compte. Saveur : les six frères Sutter dans la LNH ; les trois Stastny à Québec.
- **Soixante-seize** — *Légendes · posée · saison* — Fait : une recrue de ton effectif ne doute jamais de la saison, et sa lancée ne tombe pas. Saveur : Teemu Selanne, 76 buts à sa saison recrue, 1992-93.
- **L'échange du siècle** — *Légendes · une fois · [se brise]* — Fait : ton meilleur joueur sort, et trois joueurs tendus entrent d'un coup, avec une caisse de jetons. [mécanique neuve], [à poser] : aucun échange avec les autres clubs. Saveur : Wayne Gretzky échangé à Los Angeles le 9 août 1988.
- **Le retour de 0-3** — *Légendes · en réaction · séries* — Fait : tiré de l'arrière 0-3 dans une série, ton club joue au-dessus de lui jusqu'à la fin de la série. Saveur : les Islanders de 1975, puis les Flyers de 2010 et les Kings de 2014, revenus de 0-3.
- **La recrue du printemps** — *Légendes · posée · séries* — Fait : un gardien recrue garde tes séries : son % se multiplie. Saveur : Patrick Roy, 20 ans, Coupe et trophée Conn-Smythe en 1986.
- **Les 691** — *Légendes · posée · run* — Fait : ton gardien ne s'use jamais et chaque victoire grandit son %. Saveur : Martin Brodeur, 691 victoires.
- **Le capitaine aux cinq Coupes** — *Légendes · posée · run* — Fait : ton capitaine ne doute jamais, et son trio non plus. Saveur : les capitaines qui ont soulevé la Coupe plusieurs fois avec le même club, Jean Béliveau en tête (cinq comme capitaine).

---

## 24. Les cartes maudites (20) — famille neuve

> Les malédictions de Slay the Spire : on ne les veut pas, on les garde. Elles entrent par un choix (un pacte, une signature, un party trop tôt) ou par le destin, et elles ne partent que par une carte qui les nomme (L'aumônier, La rédemption, la Coupe…). La moyenne ici, c'est « Malédiction : −10 % » ; ici, chaque malédiction est une vraie légende noire du hockey, ou un mal de vestiaire.

- **La malédiction du Président** — *Maudites · posée · séries* — Fait : le club premier au classement de la saison la porte : en séries, ta lancée de club ne démarre jamais. Elle part avec une ronde gagnée. Saveur : les gagnants du trophée des Présidents qui tombent tôt, Tampa 2019 balayé en première ronde.
- **1940** — *Maudites · posée · run* — Fait : ton club ne peut pas gagner la Coupe à plus d'un but d'écart ; elle part seulement avec la Coupe. Saveur : les Rangers, de 1940 à 1994, et la légende de l'hypothèque brûlée dans la Coupe. Image : une Coupe et des cendres.
- **La malédiction de Barilko** — *Maudites · posée · run* — Fait : ta Coupe est hors d'atteinte tant qu'un événement nommé n'est pas pigé. Saveur : Bill Barilko marque le but de la Coupe en 1951 et disparaît en avion l'été suivant ; les Leafs ne regagnent qu'en 1962, l'année où l'épave est retrouvée.
- **Le boulet** — *Maudites · posée · run* — Fait : un gros salaire qui ne joue plus : il doute toujours ; il ne sort qu'au rachat d'amnistie.
- **Le joueur qui boude** — *Maudites · posée · run* — Fait : il prend une case et joue en dessous de lui. Part avec « La rédemption ».
- **La rumeur de déménagement** — *Maudites · posée · run · une légende maudite* — Fait : la foule ne s'enflamme plus jamais à domicile. Prix et retour : si tu gagnes la Coupe quand même, la carte devient « La Coupe de la première année ». Saveur : les Nordiques partent au Colorado en 1995 ; l'Avalanche gagne la Coupe l'année suivante.
- **Le proprio qui vend** — *Maudites · posée · quart* — Fait : un quart sans pochette.
- **Le dos fragile** — *Maudites · posée · run* — Fait : chaque dos-à-dos, un risque en % qu'il se blesse.
- **Le vestiaire divisé** — *Maudites · posée · run* — Fait : tes accords de ligne comptent moitié. Part avec « Le gars du vestiaire » ou « Le chef du vestiaire ».
- **Le mauvais bond** — *Maudites · au paquet du match* — Fait : une carte injouable dans ton paquet de match : elle prend une place dans ta main. [mécanique neuve] : la carte injouable.
- **La crampe** — *Maudites · au paquet du match* — Fait : injouable ; elle part si tu joues deux cartes de suite dans la même présence.
- **La passoire** — *Maudites · posée · run* — Fait : un surnom colle à ton gardien : la foule le siffle au premier but à domicile.
- **Le coach sur la sellette** — *Maudites · posée · run · [grandit]* — Fait : chaque défaite de suite grandit la carte ; à cinq, ton coach perd sa manie.
- **L'audition en attente** — *Maudites · posée · semaine* — Fait : un joueur attend sa sentence de la ligue : chaque match, un risque en % qu'elle tombe (une suspension).
- **Le cœur à son ancien club** — *Maudites · posée · run* — Fait : contre son ancien club, il gèle.
- **L'agent gourmand** — *Maudites · posée · run* — Fait : chaque quart, des jetons pour garder son client heureux ; sinon son doute.
- **Le lendemain de la Coupe** — *Maudites · posée · séries · [grandit]* — Fait : après chaque série gagnée, tes jambes reviennent moins. Saveur : le « lendemain de Coupe » des champions de l'année d'avant.
- **Le pacte** — *Maudites · une fois · [se brise]* — Fait : tu la prends de ton plein gré : un gros gain tout de suite (une porte, des jetons, un joueur), et une maudite de plus au hasard dans ta run. Combo : **L'aumônier**.
- **Le récidiviste** — *Maudites · posée · run* — Fait : un joueur déjà suspendu : la prochaine suspension est plus longue. Saveur : le statut de récidiviste de la discipline de la LNH.
- **On a fêté trop tôt** — *Maudites · posée · run* — Fait : entrée par « Le party d'avance » ou le trophée touché : en séries, ton club doute au premier but contre. Part avec une ronde gagnée de trois buts.

---

## 25. Les combos nommés (40) : les runs qu'on raconte après coup

> L'esprit Balatro : une carte seule est une carte, trois ensemble sont une histoire. Chaque combo dit les cartes, ce qui arrive, et la phrase que le joueur dira à quelqu'un le lendemain. Aucun n'est promis : ils naissent du tirage, et c'est leur rareté qui les rend racontables. Les bornes du moteur (`BORNE_DU_CANAL`, ×3) tiennent : un combo qui la dépasserait est marqué [à poser].

1. **La nuit du 3 juin** — La palette de 93, La mesure de leur palette, Le six contre quatre, Les dix prolongations. On fait mesurer leur palette, on égalise à six contre quatre, on gagne en prolongation. « J'ai refait 1993. »
2. **La Grind Line** — Le plombier de luxe, Les cols bleus, Rouler quatre trios, Le bon père de famille. Un quatrième trio qui gagne la saison. « Mon meilleur marqueur avait 41 points. »
3. **Le cinq de Moscou** — Le cinq de Moscou, Le traducteur, Les Européens, La chimie. Cinq joueurs qui jouent comme un seul. « Ils se passaient la rondelle pendant une minute. »
4. **Le fantôme de la liste** — Verre de cristal, La liste des blessés, Le retour de printemps, La masse des séries. Une vedette fragile qui libère tout l'hiver et revient en avril. « Il a pas joué un match de saison, il a gagné la Coupe. »
5. **Le filet vide** — Le tireur de gardien, Le gardien sorti à mi-match, La punition à retardement, Le six contre quatre, Le gardien qui marque. Un club qui joue sans gardien la moitié du temps. « J'ai perdu 9-7 et gagné 8-6 le lendemain. »
6. **Broad Street** — Les Broad Street, Les belles-mères, L'instigateur, Le policier sans permis, Le conseiller juridique. Le cachot plein et les autres terrorisés. « 2 400 minutes de punition. »
7. **Le mur** — La série de blanchissages, Le gardien numéro un, Le trappeur, La trappe, Le match parfait. Des matchs à 1-0. « Six blanchissages de suite. »
8. **La Zamboni en séries** — Le gardien de la Zamboni, Le rappel d'urgence, Le troisième gardien, La masse des séries. Plus de gardien, et un comptable qui gagne un match de série.
9. **Le comptable** — Le capologue, Le rachat d'amnistie, Le salaire retenu, Le coussin des bonis, Le directeur des finances. Trois vedettes sous le plafond. [à poser] : deux cartes passent par-dessus le plafond. « Ma masse avait plus de sens. »
10. **Gloria** — Gloria, Le coach intérimaire, Les bas pas lavés, La cravate du coach. Dernier en janvier, champion en juin.
11. **Le livre de Neilson** — Le lecteur du livre, Le trop de joueurs volontaire, La serviette blanche, Le défenseur au tir de pénalité. Une run passée à jouer dans les trous du règlement.
12. **La brume** — La brume de Buffalo, Le bombardement de la pointe, Les gros canons, Le lob de la ligne rouge. Des buts de la ligne bleue, un soir où personne ne voyait rien.
13. **La dynastie** — Dix-neuf séries, La semaine de la barbe, Le vieux renard des séries, Le gars de série. Les séries qui deviennent plus faciles à chaque ronde.
14. **Le congélateur** — La liste des blessés, Le contrat à rallonge, L'inadmissible, Le joueur de location. Une masse qui ne ressemble plus à rien, et une ligue qui enquête.
15. **Trois points** — La victoire à trois points, Le tireur de gardien, Tout sur le rouge, La réplique en trente secondes. Un club qui retire son gardien à égalité, chaque soir, pour le troisième point.
16. **Le hockey des années 70** — Le joueur sans casque, La courbe d'avant, Le bâton de bois, Le Démon blond, Les jambières de cuir brun. Une run à l'époque, avec ses forces et ses blessures.
17. **Le jeu ouvert** — Le jeu ouvert, Cinquante en trente-neuf, La contre-attaque, Le cinq de feu. Des 8-6 tous les soirs.
18. **La vendetta** — La rancune, Le règlement de comptes, Le coup qui blesse, La bagarre générale, Le conseiller juridique. Une saison entière contre un seul club.
19. **La loterie** — La loterie, Le choix de 9e ronde, L'éclosion, Le joueur jamais repêché, Les recrues. Un club de Soutiens tirés tard qui deviennent des Piliers.
20. **La Calder** — La navette de Laval, La Coupe Calder, Le directeur du club-école, Le vétéran de la Ligue américaine. Un club qui gagne avec sa filiale.
21. **Le pacte** — Le pacte, L'aumônier, La rédemption. Prendre des maudites exprès pour les retourner.
22. **Le gardien qui parle à ses poteaux** — Le gardien qui parle à ses poteaux, Le clin d'œil, Les sauts de ligne, La recrue du printemps. Un gardien recrue qui ne doute jamais.
23. **La tournée d'adieu** — Le vétéran de la tournée d'adieu, La retraite annoncée, La Coupe de Lanny, Le contrat d'un jour. Le dernier match d'un vieux, et la Coupe.
24. **La bulle** — La bulle, Les séries à vingt-quatre, Le gars de série. Des séries sans foule, où le petit club passe.
25. **Le joueur de cartes** — Le joueur de cartes, Le cahier de jeux, Le jeu su par cœur, La séance vidéo d'urgence, L'adjoint au tableau. Un paquet de quatorze cartes qui se rejoue sans fin.
26. **À court d'un homme** — Le tueur à court d'un homme, Le désavantage agressif, L'entraîneur du désavantage, Le but en désavantage. Plus de buts en désavantage qu'en avantage.
27. **Cinq façons** — Cinq buts, cinq façons, Le tireur de gardien (pour le filet désert), Le tir de pénalité provoqué, Le parapluie. Une run passée à chasser la légende.
28. **La glace molle** — Le maître de la glace, Le préposé à la surfaceuse, La glace du Sud, Le trappeur. Les clubs de tireurs écrasés chez toi.
29. **Le Forum** — Le Forum, L'organiste, Nos bras meurtris, La soirée des anciens. Chaque match de séries à domicile, une foule en feu.
30. **La famille** — La famille, Les duos, Le parrain. Trois frères dans la même ligne.
31. **Les Cooperall** — Les Cooperall, Le changement à la volée, Le magicien des changements, L'aiguisage creux. Un club qui va trop vite, et l'infirmerie qui déborde.
32. **Le cachot** — L'entraîneur de l'avantage, Les belles-mères, Plonger, Le chialeur, Le cinq contre trois. Un club qui vit de l'avantage numérique.
33. **Deux minutes au complet** — Les deux minutes au complet, Le Gros Bill, Le parapluie, Le cinq contre trois. Trois buts dans le même avantage.
34. **Quarante-huit** — Le lock-out, Le blitz de la première minute, La recrue du printemps. Une saison courte gagnée à la course.
35. **La malédiction levée** — 1940, La malédiction de Barilko, la Coupe. Une run qui garde deux malédictions jusqu'au bout et les lève d'un coup.
36. **Le tableau à 9-1** — Laisser le gardien dans le feu, La foule qui siffle son gardien, Le gardien changé en pleine série. Un gardien humilié qui revient pour les séries.
37. **La télé** — Le contrat de télé, La Soirée du hockey, La série télé dans le vestiaire, La commandite sur le chandail. Une run riche en jetons, avec la pression qui va avec.
38. **Zéro-trois** — Le retour de 0-3, Le discours du capitaine, La réunion sans le coach. Mort trois fois, vivant au septième.
39. **Le bâton chanceux** — Le camp d'été, La deuxième palette, Le bâton chanceux, La caisse de bâtons neufs. Un Bronze devenu sniper sur un bâton qui ne casse pas.
40. **La longue route** — La longue route, Le voyage des pères, Le responsable des voyages, Le vol nolisé. Un club qui gagne en visite.

---

## 26. Les images

JP : *Peut-être même voir comment avoir des images, genre McSorley pour la palette, etc.*

### Ce que le dépôt fait déjà

- `scripts/actions.mjs` : les photos de match de la LNH (`assets.nhle.com`), recadrées en 5:7. Pour **nos joueurs**, à leur numéro. Elles ne montrent pas un moment ; elles montrent un joueur.
- `scripts/actions_commons.mjs` : les photos libres de **Wikimedia Commons** (par Wikidata, P3522 → P18) et d'**Openverse** (Flickr, musées, archives), sous licence libre explicite seulement : domaine public, CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA ; jamais ND (on recadre), jamais le « fair use ». La licence et l'auteur de chaque image sont gardés ; `creditPhoto` (js/actions.js) les montre au dos.
- `scripts/actions_couchees.mjs` : les cartes couchées (7:5), `img/actions/couchees/`.
- `data/actions.json` : 2 665 photos de la LNH, 957 de Commons (`commons`), 7 d'Openverse (`libres`), 1 257 photos de saison, 601 couchées, avec auteurs et licences.

### Ce qui est faisable, et à quelle condition

1. **Les photos de moments (la palette de 1993, la panne de 1988) ne sont presque jamais libres.** Ce sont des photos d'agence (AP, Getty, la LNH), sous droits. Ni Commons ni Openverse ne les ont en général. **On ne les prend pas**, même si on les trouve ailleurs. Jamais hockey-reference ni hockeydb.
2. **Ce qui est souvent libre sur Commons** : des portraits de joueurs et d'entraîneurs (souvent plus tard dans leur vie : la règle de date d'`actions_commons.mjs` les écarte pour une carte de joueur, mais une carte de coach ou d'événement peut les prendre), **des arénas** (le Forum, le Boston Garden, le vieux Chicago Stadium), **des objets** (une surfaceuse, des rats de plastique, une palette de bâton, un filet). Ce sont des photos d'« ambiance » qui disent le moment sans le montrer.
3. **Un script frère** (un concept, à ne pas faire sans JP) : `actions_commons.mjs` cherche par numéro de joueur ; une carte de jeu demanderait une recherche **par nom de fichier choisi à la main**, une liste figée carte → fichier Commons, sa licence relue par l'API et passée **à l'œil** (la règle « le doute écarte »). Le crédit au dos, par le même `creditPhoto`. Une nouvelle clé dans `data/actions.json` ou un fichier à part.
4. **Quand il n'y a pas de photo libre**, dans l'ordre recommandé :
   - **la photo d'action du joueur de ton club qui joue la carte** : elle existe déjà pour des milliers de joueurs (`img/actions/`), elle est créditée, et elle fait de la carte la tienne (« Mon Bossy avec la palette de 93 ») ;
   - **une illustration dessinée** pour le dépôt (un trait sur le carton d'une carte de 1972, la règle de `/hors-moyenne` pour une pièce faite pour être regardée), sous la licence du jeu ;
   - **un pictogramme** (la police Noto Emoji est déjà dans `fonts/`), la solution minimale ;
   - [à poser] **une image générée** : la licence et le goût de JP sont à demander d'abord, et elle ne doit jamais imiter une vraie photo d'un vrai joueur.
5. **Un vrai joueur sur une carte qui triche ou qui blesse** : la saveur dit un fait public, tel quel ; l'image ne le montre pas en train de mal faire. Pour « La palette de 93 », on montre la palette et la règle, pas l'homme.

### La piste d'image, carte par carte

| Carte | Le vrai moment | Ce que l'image montrerait | Faisable |
|---|---|---|---|
| La palette de 93 | finale de 1993, match 2, la palette de McSorley mesurée au Forum | un bâton couché sur une règle de l'arbitre, la courbe qui dépasse | dessin ; une palette libre sur Commons, à chercher |
| La mesure de leur palette | la même soirée, Jacques Demers qui la demande | un arbitre penché sur la palette, le banc derrière | dessin ; un portrait de Demers sur Commons pour la carte de coach |
| Le gardien de la Zamboni | Ayres 2020, Foster 2018 | un gardien au masque dépareillé devant une surfaceuse | une surfaceuse libre sur Commons, probable ; le moment, non |
| Le cœur sur la glace | Baun, 1964, la jambe fêlée | un joueur qui boite, le bâton levé | dessin (avant nos saisons) |
| La recrue des séries | Dryden, 1971 | un gardien appuyé sur son bâton | portrait de Dryden sur Commons, probable, à dater ; sinon dessin |
| Le changement de poste | Burns, 2013 | un chandail avec deux numéros de poste | la photo du joueur de ton club |
| Le joueur au retour du printemps, Le retour de printemps | Kucherov 2021, Stone 2023 | un joueur en survêtement à la bande, puis la Coupe | la photo du joueur de ton club, grisée jusqu'aux séries |
| La serviette blanche | Neilson, 1982 | une serviette blanche au bout d'un bâton | dessin ; un objet facile à photographier soi-même |
| Le lecteur du livre, Le trop de joueurs volontaire, Le défenseur au tir de pénalité | Neilson | un livre des règlements annoté | dessin |
| Le trappeur, La trappe | Lemaire, 1995 | trois flèches de craie qui reculent | dessin (un tableau de craie) |
| Le tireur de gardien, Le gardien sorti à mi-match | Roy entraîneur, 2013-14 | un filet vide, le tableau à la 2e période | un filet vide libre sur Commons, probable |
| Laisser le gardien dans le feu | Roy, 2 décembre 1995 | un tableau indicateur à 9-1 | dessin ; jamais la photo de l'homme ce soir-là |
| Le clin d'œil | Roy, 1993 | un masque, un œil fermé | dessin |
| Le 1-3-1 qui attend | Tampa-Philadelphie, 9 novembre 2011 | un défenseur immobile, quatre joueurs à la ligne rouge | dessin, vu d'en haut |
| Le cadenas de l'aile gauche | Détroit, Bowman | un schéma de craie | dessin |
| Le plombier de luxe | la Grind Line de Détroit | trois ailiers à la bande | la photo du joueur de ton club |
| Le contrat à rallonge | Kovalchuk, 2010 | un contrat qui déborde de la table | dessin |
| L'offre hostile | Penner 2007, Aho 2019 | une enveloppe glissée sous une porte de bureau | dessin |
| Le rachat d'amnistie | 2013-2014 | un chèque déchiré | dessin |
| Le contrat d'un jour | les anciens qui finissent chez eux | un chandail dans un casier vide | dessin, ou un casier libre sur Commons |
| Les oreillons | 2014-15 | un thermomètre sur un banc de vestiaire | dessin |
| La panne du Garden | 24 mai 1988 | un aréna dans le noir | une photo libre du Boston Garden sur Commons, probable, assombrie |
| La pieuvre sur la glace | Détroit, 1952 | une pieuvre sur la glace, un balai | dessin ; la statue « Al » libre, possible |
| La pluie de rats | Florida, 1996 | des rats de plastique sur la glace | dessin ; une photo de partisan sur Flickr sous licence libre, à chercher sur Openverse |
| Le trop de joueurs | 10 mai 1979 | sept chandails dans le même plan | dessin |
| La bagarre générale | 20 avril 1984, le Forum | des gants et des casques épars | dessin ; le Forum libre sur Commons |
| Le dernier match du Forum | 11 mars 1996 | le flambeau passé de main en main | une photo libre du Forum, probable |
| La semaine de la barbe | les Islanders, début des années 1980 | une barbe de séries, en gros plan | la photo du joueur de ton club |
| L'organiste | l'orgue du Forum, du Chicago Stadium | un clavier d'orgue au-dessus des gradins | une photo libre d'un orgue d'aréna, possible |
| Le maître de la glace | les légendes des vieux arénas | une surfaceuse sur une glace qui fume | une surfaceuse libre, probable |
| Le coup qui blesse | 1972, match 6 | une cheville, un bâton, rien de plus | dessin ; jamais une photo de l'homme |
| Les jambières trop larges | 2005 | une jambière mesurée au ruban | dessin |
| Le but dans son propre filet | 30 avril 1986 | une rondelle qui roule vers un filet, le dos du gardien | dessin, sans nom ni visage |
| Le cinq de Moscou | Détroit, 1995-1997 | cinq chandails rouges dans un même plan | dessin, ou la photo de chacun de tes cinq joueurs, en rangée |
| L'homme des prolongations | Sakic, huit buts en prolongation en séries | un bâton levé, une lumière rouge | la photo du joueur de ton club |
| Le retour de la retraite | Lemieux, décembre 2000 | un chandail sorti d'une boîte | dessin |
| De marqueur à joueur de fond | Yzerman, 65 buts, puis le Selke | deux cartes de lui côte à côte | les deux photos du joueur de ton club, la jeune et la vieille, si elles existent (photos de saison) |
| Le coach intérimaire, Gloria | les Blues de 2019 | un juke-box dans un bar | dessin |
| La mascotte | Youppi, 1989 | une mascotte orange devant la bande | dessin ; jamais la mascotte elle-même (marque déposée) |
| Le Michigan | Legg 1996, Svechnikov 2019 | la rondelle posée sur la palette, derrière le filet | dessin |
| La spinorama | Savard | la trace d'un patin qui fait un tour | dessin |
| La Classique en plein air | Edmonton, 22 novembre 2003 | une patinoire dans un stade, de la buée | une photo libre d'une Classique sur Commons, possible |
| La brume de Buffalo | 20 mai 1975 | des joueurs dans la brume, une chauve-souris | dessin |
| La grève des arbitres | novembre 1993 | un chandail rayé sur un cintre | dessin |
| Le retour du traitement | Lemieux, 2 mars 1993 | une foule adverse debout | dessin |
| La bagarre du réchauffement | 14 mai 1987 | des chandails de pratique, des rondelles éparses | dessin |
| Le pied dans la zone | 1999, Hull | un patin sur la ligne du demi-cercle | dessin |
| Le joueur sans casque | MacTavish, 1997 | une tête nue parmi des casques | la photo du joueur de ton club, d'avant 1979 (photos de saison de Commons, souvent sans casque) |
| Le masque de Plante | 1er novembre 1959 | un masque de fibre de verre blanc | dessin ; un masque d'époque en musée, libre sur Commons, possible |
| Le gardien qui marque | Hextall, 8 décembre 1987 | un gardien bâton levé, le filet adverse vide | dessin |
| Le gardien bagarreur | Roy et Vernon, 26 mars 1997 | deux masques par terre au centre | dessin ; jamais les deux hommes |
| La série de blanchissages | Boucher, 2003-04 | un tableau à zéro, cinq fois | dessin |
| Le bâton élevé non vu | 1993, Gretzky et Gilmour | un bâton levé, un arbitre de dos | dessin, sans visage |
| Le Forum, Nos bras meurtris | le Forum ; l'inscription du vestiaire | la façade ; l'inscription au-dessus des casiers | le Forum libre sur Commons, probable ; l'inscription, dessin |
| L'aréna inondé | Calgary, juin 2013 | des sièges sous l'eau | une photo libre de l'inondation de Calgary sur Commons, possible |
| La Soirée du hockey | Radio-Canada, 1952 | un vieux téléviseur en bois | dessin |
| Le choix de 9e ronde | Robitaille, Datsyuk, Zetterberg | une feuille de repêchage, un nom tout en bas | dessin |
| Le règlement de comptes | 26 mars 1997 | deux gardiens au centre de la glace | dessin |
| Les Cooperall | Flyers et Whalers, début des années 1980 | des pantalons noirs jusqu'aux chevilles | dessin |
| La sangle de combat | la règle Rob Ray | un chandail vide au bout des bras d'un adversaire | dessin |
| La rondelle qui brille | FOX, 1996-1998 | une rondelle avec une traînée bleue | dessin |
| Le lock-out | 1994-95, 2012-13 | un aréna fermé, un cadenas | dessin |
| Le Rocket | Maurice Richard | son regard | photos d'époque du domaine public sur Commons, probables : la meilleure piste de toute la liste |
| Les dix prolongations | 1993 | un gardien bras levés | la photo du gardien de ton club |
| Le but en vol | Orr, 10 mai 1970 | un joueur à l'horizontale au-dessus de la glace | dessin (la photo célèbre est sous droits) |
| Cinq buts, cinq façons | Lemieux, 31 décembre 1988 | cinq pictogrammes en rangée | pictogrammes |
| Le but de Henderson | 28 septembre 1972 | un joueur dans les bras d'un coéquipier | dessin (la photo célèbre est sous droits) |
| Le Démon blond | Lafleur | des cheveux au vent, sans casque | photos libres sur Commons, possibles ; sinon la photo de saison |
| 1940 | les Rangers, l'hypothèque | une Coupe et des cendres | dessin |
| La malédiction de Barilko | 1951-1962 | un petit avion dans le bois | dessin |
| La rumeur de déménagement | les Nordiques, 1995 | un camion de déménagement devant un aréna | dessin |

---

## 27. Les mécaniques neuves qui reviennent

Rangées de la plus fréquente à la plus rare. Les deux premières portent à elles seules la moitié des cartes marquées.

| Mécanique neuve | Ce qu'elle demande au moteur ou à la run | Cartes qui la demandent (exemples) |
|---|---|---|
| **La mesure** | un gain que le moteur joue, une chance d'être pris dite en % sur la face, qui annule le gain et donne un prix (une mineure, une amende, une suspension) | La palette de 93, Les jambières trop larges, Le filet décroché, Plonger, La mise en jeu trichée, Le chronométreur maison, L'arbitre maison, L'oreille collée au banc d'en face, L'enveloppe brune, Le chandail trop ample… une trentaine : **faite une fois, elle porte toute la tricherie** |
| **La carte qui grandit** | une carte qui garde un compte dans la run (des buts, des blanchissages, des victoires de suite) et qui le relit ; parfois qui se brise quand le compte tombe | Le tueur à court d'un homme, La série de blanchissages, Gloria, Le bâton chanceux, Les bas pas lavés, Trente-cinq sans défaite, Dix-neuf séries, La pression constante… une cinquantaine |
| **La règle de saison** | une règle posée sur toute la ligue de la run : le classement (trois points, pas de point de défaite, le nul, le pourcentage), la prolongation, la longueur de la saison, le format des séries | toute la famille 22, Le lock-out, La saison en divisions, Les séries à vingt-quatre |
| **L'époque** | lire la saison du joueur nommé ou de ton entraîneur, et changer l'effet selon elle. Le moteur normalise déjà par saison : la lecture est faisable, l'effet est à écrire | Le bâton de bois, Le joueur sans casque, Le vieux de la vieille, La passe de deux lignes, Le Démon blond… une trentaine |
| **La carte qui en change une autre** | une carte qui réécrit l'effet, la façon ou le coût d'une autre (le Balatro le plus pur) | Le Frelon déchaîné, Le jeu improvisé, Le polissage, La fusion, La rédemption, Le pilote du vol nolisé, Le plan qui copie, L'erreur d'impression |
| **La carte maudite au paquet** | une carte injouable qui prend une place dans la main du match | Le mauvais bond, La crampe, et la famille 24 au paquet de la run |
| **Le club-école** | un joueur qui descend et remonte sans le ballottage, en bas à une part de son salaire | La navette de Laval, Le contrat à deux volets, Le prêt de conditionnement, La Coupe Calder, Le rappel d'urgence |
| **La majeure et l'expulsion** | cinq minutes au cachot, un joueur chassé du match | La mise en échec par-derrière, Le coup de genou, Le dur de la ligue, La sangle de combat, Le jeu robuste dès la première présence |
| **La géographie** | savoir quels clubs sont voisins, d'une province, d'une division, en altitude, sur l'autre côte | Le chauffeur d'autobus, L'air des Rocheuses, La bataille de l'Alberta, La rivalité de division, Le décalage, L'invasion des visiteurs |
| **Les données d'un joueur qu'on ne lit pas encore** | son pays, son côté de bâton, son total en carrière, s'il a été capitaine | Le cinq de Moscou, Les Européens, Les gauchers, Les vieux routiers, Les capitaines |
| **Un pont entre jetons et plafond** | des jetons qui achètent de l'espace, ou l'inverse | Le boni de signature, Le gars des bonis, L'avance sur salaire, L'adoucissant, L'ère sans plafond, L'enveloppe brune |
| **Déplacer un match** | reporter un match, le rejouer, l'envoyer ailleurs dans la cédule | La panne du Garden, La tempête, L'aréna inondé |
| **Le capitaine** | un joueur désigné, que d'autres cartes lisent | La lettre, Le A sur le chandail, Le chef du vestiaire, Le discours du capitaine, Le duel des capitaines |
| **La signature défaite ou l'échange** | rendre un joueur sorti, ou faire sortir pour faire entrer plusieurs | Le contrat déchiré, L'échange du siècle, L'offre hostile |
| **Un effet d'une run à l'autre** | toucher le cartable, la manie du prochain coach, un doublon | La dernière Coupe, La Coupe de Bourque, La carte de recrue, La résiliation mutuelle |

**Les décisions de jeu qui reviennent, à poser à JP** :

- **Dépasser la borne d'un canal** (`BORNE_DU_CANAL`, ×3) : les cartes qui multiplient s'y cognent vite.
- **Défaire une règle ferme pour une carte rare** : le plafond jamais dépassé, aucun échange, les galons sans effet, les stratégies qui ne montent pas.
- **Une force qui vient du cartable** : une borne du 27 novembre.
- **Une règle de saison change le chiffre du proprio** : l'objectif des points doit se compter dans la nouvelle règle.

Les deux premières décisions sont les plus fréquentes.
