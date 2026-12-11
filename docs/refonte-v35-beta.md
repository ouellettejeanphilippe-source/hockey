# V35 · La bêta du Rogue au match à cartes — le devis

10 déc. 2026. Sur le gabarit `docs/gabarits/devis.md`, à faire juger par `/revue-design` avant le code. Les règles du match à cartes sont celles de `docs/refonte-v35-regles.md` (le moteur à cartes, les arrêts, les cartes, la boucle P0) ; ce devis dit seulement comment ce match entre dans une saison du Rogue.

**Ce n'est pas une refonte : c'est un mode neuf.** JP a tranché que le Rogue actuel ne bouge pas. La bêta s'ajoute à côté de lui ; elle réutilise sa saison au complet et le moteur à cartes déjà dans le jeu. Rien d'important ne part, et `check_refonte` ne s'applique pas : le jeu ajoutera nettement plus de lignes qu'il n'en retire, et c'est attendu. Ce qui pourrait vraiment partir, c'est la mini-saison du mode d'essai (§ 7), si JP décide que la bêta la remplace (question 10). On le dit ici, en tête, comme CLAUDE.md le demande (« Rien à faire partir ? »).

## 1. Ce que JP a dit

- JP, 10 déc. 2026, le soir : *je veux qu'il soit connecté au roguelike, une version beta à part du roguelike actuel*. Tranché le même soir (`docs/refonte-v35-regles.md`, partie 0) : c'est **la même saison** que le Rogue (le repêchage, la ligue de 32, les 82 soirs, les quarts, le proprio et ses objectifs, les portes et les affiches, le plafond, les vraies séries). **Chaque soir, au choix** : « Au match » aux cartes, ou simuler. Les gros matchs (le rival, une affiche, une élite, les séries) se jouent **toujours** aux cartes. **La collection vit dans ton cartable.**
- Le même soir : *on veut tout commiter dans le jeu, fuck les prototypes, le game feel a besoin d'être lié à la collection pour savoir si ça marche*.
- Le même soir aussi, sur la triche : un match à cartes **ne compte qu'à son coup de sifflet**. La graine du match et chaque carte jouée se gardent à mesure. Si on ferme en plein match et qu'on rouvre, on revient **au même arrêt**, avec le même score, la même main et les mêmes dés : *on reprend, on ne recommence pas*.
- La boucle (P0) : *jouer, gagner des jetons, acheter des packs, espérer avoir qqchose de bon, monter son deck, gagner des bonus qui permettent d'avoir plus de cartes ou des meilleures*.
- La borne du 9 déc., qui tient toujours : *on garde la base actuelle du roguelike, on ajoute juste variété, sans briser ce qui existe déjà*.

## 2. Ce que le joueur ressent

- **Le fantasme** : « Je mène ma saison avec mon paquet. Les gros soirs, je joue mes cartes ; les soirs plates, je simule. »
- **Le pic** : un gros match aux cartes. Le rival à 55:00, à un but près, et tu as « Tout sur le rouge » en main. La carte se retourne en même temps que la leur. Une autre pièce du pic : ouvrir une pochette au bureau et y trouver la carte ◆◆◆◆ qui manquait au paquet.
- **Le jour ordinaire reste rapide** : « Simuler » tient dans les trois touchers d'aujourd'hui (« Simuler », « Passer à la fin », « Continuer »). Un soir ordinaire aux cartes, c'est 8 à 11 arrêts, et c'est toi qui choisis de le jouer.
- **La boucle** : le soir, un match (aux cartes ou simulé) ; la semaine, des jetons, une pochette, le paquet qui change ; le quart, le proprio et le marché ; la saison, les séries aux cartes ; d'une run à l'autre, la collection qui grandit au cartable.

## 3. Les règles du jeu

### 3.1 Entrer dans la bêta (le menu)

Au menu du titre, un lien sous le Rogue, de la même forme que « Sur glace » et « Le match à cartes » (js/menu.js, `ctx.cartes` comme modèle) :

> **Rogue · bêta** <small>la même saison, au match à cartes</small> ›

Le lien ouvre la coquille du Rogue (`ouvrirRun`, js/run-jeu.js) en mode bêta : `ouvrirRun({ beta: true })`. Une run bêta en cours fait dire « Continuer » au lien ; sinon, il dit « Commencer ». Le départ est celui du Rogue (le loto de l'entraîneur, les pièces, le cran) ; son bandeau porte « Bêta » et rien d'autre ne change. Le lien d'essai « Le match à cartes » reste tant que JP n'a pas répondu à la question 10.

### 3.2 Où la run bêta se garde

- **Une clé neuve : `cap82_beta`.** Elle est lue et écrite seulement par la coquille en mode bêta. La constante `CLE` de js/run-jeu.js devient la clé de la séance, choisie à l'ouverture : `cap82_run` pour le Rogue, `cap82_beta` pour la bêta. **La ligne `const CLE = 'cap82_run'` reste telle quelle**, puisque `check_sauvegardes` la cherche au caractère près. On ajoute à côté `const CLE_BETA = 'cap82_beta'`.
- Aucune clé existante ne change : `cap82_run`, `cap82_rogue`, `cap82_cartable`, `cap82_parties`, `cap82_run_monde`. Le cache des forces (`cap82_run_monde`) est partagé : c'est un cache, pas une sauvegarde.
- La run bêta porte `R.cartes = true`, écrit par `creerLaRun` (js/run.js, option `cartes`). Le cœur lit ce drapeau, jamais la clé : il reste sans stockage (`check_neuf`). `VERSION_DE_LA_RUN` vaut pour les deux runs, chacune lue sous sa propre clé.
- Une run du Rogue et une run bêta peuvent être en cours en même temps (question 11).
- La synchro d'un appareil à l'autre : `cap82_beta` entre à `SUIVIES` (js/synchro.js), pour que la reprise d'un match marche aussi sur l'autre appareil (question 12).
- La collection est la part `jeu` de `cap82_cartable` (`jeuDuCartable`, `garderLeJeu`, js/cartable.js), la même que le mode d'essai. Les joueurs imposés se tirent du même cartable, et les galons s'y gravent comme au Rogue (`graverAuCartable`).

### 3.3 Le soir au choix, à l'écran

C'est Ce soir, la page d'aujourd'hui (`pageCeSoir`, `sceneBureau`, js/run-scenes.js), et seul son bas change, quand `R.cartes` est vrai :

| Le soir | Le bas de Ce soir (un bouton par geste) |
|---|---|
| ordinaire | **« Au match »** (`.go`, le geste `jouer-cartes`, sous-titre « aux cartes · 8 à 11 arrêts ») et **« Simuler »** (le geste `jouer`, celui d'aujourd'hui, avec ce qu'il paie) |
| gros match (rival, affiche, élite avec son enjeu, série) | **« Au combat »** seulement (`.rn-combat`, le geste `jouer-cartes`) : pas de « Simuler » |

- Le pouce reste sur « Au match », le bouton qui avance. « Simuler » se tient à sa gauche, du même poids que « Le tableau » en séries.
- Les deux boutons sont éteints tant que ta chance se calcule, comme aujourd'hui. Ta chance se compte toujours avec le moteur de base (`chanceCeSoir`) ; elle reste le seul chiffre de Ce soir, écrite une fois.
- Un trou : « Au match » et « Simuler » redemandent le ballottage une fois, comme aujourd'hui (`ouvrirLeBallottage(S, { match: true })`). La réponse lance le match **dans le mode qu'on avait touché** (`reclamer` rend `'match'`, et la coquille se souvient du geste).
- Poser une affiche fait passer le bas à « Au combat » sur place, et la retirer le fait revenir. C'est la règle d'aujourd'hui, `preparerLeSoir`.
- **« Simuler »** est le chemin d'aujourd'hui, sans un caractère de changé : `lancerLeMatch()` → `jouerLeMatch(S)` → `conclure` → le direct. Le match compte dès son lancement (question 13 : avec quel moteur).
- **« Au match »** ouvre le match à cartes par-dessus la scène, sur la page du direct (`diffuserMatch`, option `moteur`), avec la feuille d'arrêt du mode d'essai (§ 3.5).

### 3.4 Le match à cartes rend un `res` à `conclure`

Le chemin d'un soir à cartes, à côté de celui d'aujourd'hui (les numéros de ligne sont ceux du 10 déc. 2026) :

```
jouer-cartes (run-jeu.js, à côté de `jouer` l.558)
  └─ entamerLeMatch(S)                 run.js, neuf, pur : écrit R.enCours (§ 3.6), rien d'autre
  └─ garder()                          la sauvegarde porte déjà le match entamé
  └─ matchACartes(S)                   run.js, neuf, pur : creerMatch(...) rebâti de R.enCours
  └─ diffuserMatch({ moteur })         direct.js l.221 : la page du direct, aux arrêts la feuille d'arrêt
       à chaque arrêt : noterLeGeste(S, g) puis garder(), PUIS avancer(M, carte)
  └─ au sifflet (M.fini) :
       res = resDuMatchACartes(S, M)   run.js, neuf, pur
       apresLeSifflet(S, res)          run.js : ce que jouerLeMatch fait après son tirage (sorti de lui, § 7)
       conclure(S, res)                run.js l.1179, tel quel ; il efface R.enCours
       graverAuCartable, garder()      comme lancerLeMatch l.378
       apresLeMatch(res)               run-jeu.js l.393 → sceneResultat (run-scenes.js l.874)
```

**Ce que `creerMatch` reçoit dans la run.** Aujourd'hui, `creerMatch` (js/combat.js l.308) bâtit ses clubs d'un `roster` brut. `preparer` fait `createTeam` puis `remettreANeuf`, qui efface les jambes, les blessés et les stats, et il tire des jambes d'avant-match au hasard. Appliqué au club de la run, il le détruirait. On ajoute donc une option `equipes: { A, B }` : deux clubs déjà prêts, qui sont des **copies** du club de la run (`copie`, js/run.js) avec leurs vraies jambes, leur alignement, le filet choisi (`_filetMatch`), les étapes d'édition de l'adversaire (`habiller`) et le soir posé (`poserLeSoir`). Avec `equipes`, `preparer` ne remet rien à neuf et ne tire pas de jambes. Le match joue sur des copies : jusqu'au sifflet, rien du club de la run ne bouge.

**Qui est A.** Comme au Rogue, A est le club local. `humain` vaut `'B'` quand tu es le visiteur (`c.visiteur`), et `local` vaut toujours `'A'`. Le moteur à cartes est écrit pour les deux côtés (`avancer` lit `M.humain`), mais seul `'A'` a été joué à l'écran. Un juge le prouvera (§ 9).

**`resDuMatchACartes(S, M)`** rend exactement la forme que rend `jouerLeMatch` :

```
{ gagne: M.vainqueur === cote, ot: M.prolongation || M.barrage, gf: M.pointage[cote], ga: M.pointage[autre],
  feuille, cote, adv: clubDe(S, c), duel: estUnDuel(c), cartes: true }
```

La `feuille` est le journal du moteur à cartes (`M.journal`, un `feuilleVierge`), complété de ce que `conclure`, `compterLesStats`, `archiver` et `galonsDuSoir` lisent et que le moteur à cartes ne remplit pas encore :

| Ce qui manque à `M.journal` | D'où on le tire | Qui le lit |
|---|---|---|
| `alignes` { A, B } | les habillés des deux copies | `compterFeuilles` (les matchs joués), `compterLesStats` |
| `minutes` { A, B } (le TG) | la durée de chaque présence (`M.presences`, t0 → t1), à chacun de ses joueurs | `compterFeuilles` |
| `gfA`, `gfB`, `ot`, `gardienA`, `gardienB` | ce que `sceller` (match-cartes.js l.305) pose déjà, déplacé au moteur | `conclure`, le sommaire |
| `pieces` | selon la question 2 | `piecesJouees`, le Sommaire |
| les joueurs eux-mêmes | **chaque copie est remplacée par le joueur de la run de même clé** (`getPlayerKey`) | `galonsDuSoir` (qui compare des objets), `compterLesStats`, `archiver` |
| les blessures | `M.blessures`, posées sur le club de la run comme `playGame` les pose (`injured`, `injuriesLog`, en matchs) | l'infirmerie, les nouvelles |

Les jambes de ton club après le match restent celles de `conclure` (`depenserEnergie`), comme un soir simulé. Le souffle de 0 à 4 du moteur à cartes est un état du match ; il ne sort pas du match.

**`apresLeSifflet(S, res)`** : `jouerLeMatch` fait aujourd'hui, après son tirage, des choses qui comptent le match. Elles sortent de lui, dans une fonction que les deux chemins appellent : l'histoire pas ouverte qui tombe (`R.hRepos`), un match de plus à sa case (`_adapt`), la lancée (`_recents`), les marqueurs de la ligue (`noterLesButs`), et le retrait du soir (`deshabiller`, `leverLeSoir`). Au Rogue, l'ordre et les dés ne changent pas (`check_pareil`). Au match à cartes, elles arrivent seulement au sifflet.

### 3.5 Ce qu'on voit pendant le match

C'est la page du direct, avec la feuille d'arrêt du mode d'essai : le moment, les deux ou trois cartes pigées, les cartes de base, « Laisser le coach faire », le banc, les fiches, le brassage, le retour de la dernière carte. Ces gabarits (`momentHtml`, `optionHtml`, `mainHtml`, `retourHtml`, `bancHtml`, `ficheHtml`, `lignesHtml`, `brassageHtml`, `lignesDeCartes`, `majBanc`) quittent js/match-cartes.js pour un module partagé, **`js/arret.js`**, que le mode d'essai et la bêta importent tous les deux. Pas de copie (`check_mort`).

- Un soir ordinaire, « Passer à la fin » joue les arrêts qui restent au « Laisser le coach faire » (`auBout`, comme l'essai ; question 5). Un gros match n'a ni « Passer » ni ✕ (`sansSortie`), comme aujourd'hui.
- Sous `prefers-reduced-motion`, le direct ne roule pas : on passe d'arrêt en arrêt, chaque feuille d'arrêt sur un tableau figé. On ne va pas droit au résultat, parce qu'il y a des choix à faire.

### 3.6 La reprise au même arrêt

**Ce qui se garde.** `R.enCours`, dans la run, donc dans `cap82_beta` :

```
R.enCours = {
  cle,            // cleDuMatch(R) : m41, ou s2g3 en séries
  graine,         // `run:${R.graine}:${cle}` : celle de jouerLeMatch, la même pour le même soir
  gestes: [],     // dans l'ordre : { a: n°d'arrêt, carte } ; { a, brasser: [clé, clé] }
  verif: [],      // à chaque arrêt atteint : { a, h (horloge), p ([A, B]), d (M.des.length) }
  version,        // VERSION du jeu au lancement
}
```

Rien d'autre ne se garde : ni la main, ni le paquet, ni le pointage. Ils se **rejouent**. Le moteur à cartes est déterministe : une graine et les mêmes choix donnent le même match, parce que chaque présence et chaque arrêt tirent de leur propre flux (`avecHasardIsole`, js/combat.js l.2). Le club de la run, lui, ne bouge pas avant le sifflet (§ 3.4), donc il est à la sauvegarde tel qu'il était au lancement.

**Quand on écrit.**

1. À « Au match » : `R.enCours` neuf, puis `garder()`, **avant** que le moteur à cartes joue la première présence. Une fois `R.enCours` écrit, Ce soir ne s'offre plus : ni « Simuler », ni changer l'affiche, le filet ou les lignes. On peut seulement reprendre.
2. À chaque arrêt atteint : l'arrêt va à `verif`, puis `garder()`.
3. À chaque geste à l'arrêt (une carte, un brassage) : le geste va à `gestes`, puis `garder()`, **puis** `avancer(M, carte)`. On écrit avant de jouer. Si on ferme entre l'écriture et le tirage, la reprise rejoue le même geste et tombe sur le même arrêt suivant.
4. Au sifflet : `conclure` efface `R.enCours` (le soir est conclu) dans la même écriture que le résultat. Il n'y a jamais d'instant où le match est compté sans être fini, ni fini sans être compté.

**Quand on rouvre.** `ouvrirSeance` lit `R.enCours`. La coquille ne montre pas Ce soir : elle dit « On reprend ton match… », puis `matchACartes(S)` rebâtit le match et rejoue `gestes` dans l'ordre jusqu'au dernier arrêt atteint. Elle compare chaque arrêt rejoué à `verif` (même horloge, même pointage, même nombre de dés). Puis elle ouvre le direct **à cette seconde** : une option `depuis` neuve de `diffuserMatch` pose d'un coup le fil, le tableau et la glace jusqu'à `M.horloge`, sans les faire défiler. La feuille d'arrêt remonte avec la même main.

**Si la reprise ne retombe pas sur ses pas.** C'est le cas si le jeu a changé de version entre-temps et que le moteur ne tire plus pareil. La règle proposée : on garde ce qui a été rejoué jusqu'au dernier arrêt qui concorde, et on le dit en une ligne (« Le jeu a changé pendant ton match : il reprend à 32:14 »). Le match ne se recommence jamais de zéro. La garde est `version` et `verif`.

**Ce qui empêche de recommencer un match perdu.** Il n'y a aucun chemin de `R.enCours` vers Ce soir, sauf le sifflet. La graine est fixée par le soir, pas par le lancement. « Finir la run » au menu pause est le seul autre chemin : il conclut d'abord le match en cours au « Laisser le coach faire », puis finit la run.

### 3.7 Les jetons et les pochettes dans la run

La boucle P0 se joue dans la saison. Au bureau, à côté du Bronze et de l'Époque, il y a les deux pochettes de la collection (`POCHETTES` de js/collection.js : les cartes de jeu, le banc) et les deux bonus (`BONUS`). Ce qui en sort va à la collection, donc au cartable, et y reste après la run.

**D'où viennent les jetons qui les paient ?** C'est une décision de JP, posée à la question 1. Elle n'est pas tranchée ici. Le reste de cette partie est écrit pour qu'aucune des options ne demande de le récrire : un seul point du code, `caisseDesCartes(S)` dans js/run.js, rend la caisse qui paie une pochette de cartes.

Le paquet de la run est **celui de la collection** (`paquetDeLaCollection`) plus les cartes que ton club donne : les badges de tes joueurs, le temps d'arrêt, la mise en place, le réservoir (`batirLePaquet`, combat.js l.255). C'est le même calcul que l'essai, borné à `SUITE.PAQUET_MAX` (20). Où se bâtit-il ? Question 9.

### 3.8 L'adversaire

Mêmes arrêts, même pige, son paquet bâti de ses badges et de son identité (`batirLePaquet`, `identiteDe`), son robot `lecture` (A10). Aux gros matchs, ce qu'il en est de l'intention du duel est à la question 3. En séries, ce qu'il en est de leur banc est à la question 2.

## 4. Les chiffres

Aucune formule neuve dans ce devis. Les chiffres du match sont ceux de `REGLE` (js/combat.js) et de `docs/refonte-v35-regles.md` ; ceux de la saison sont ceux du Rogue (`RUN`, js/run.js). Les seuls chiffres neufs dépendent des réponses de JP :

- le prix des deux pochettes et des deux bonus dans la run (aujourd'hui 30, 35, 25, 40, posés pour la mini-saison de cinq matchs, où un match paie 15 à 40) ;
- ce qu'un match à cartes paie dans la caisse choisie (question 1).

**Un exemple fait à la main, pour la question 1.** Le bâtisseur gagne environ 450 jetons de run par saison et finit avec une quarantaine (`.claude/rules/rogue.md`, l'économie). Une pochette de cartes de jeu à 30 jetons, achetée une fois par quart, coûte 120 jetons par saison, soit le quart de ce qu'il gagne. Il en reste moins pour le marché (une pièce, une carte à monter à 20) et pour les relances des portes. `mesure_run` dira, en paires, si le build en souffre.

Une borne à tenir quelle que soit l'option : en simulant chaque soir ordinaire, la bêta ne joue pas plus fort que le Rogue. Le paquet n'entre au jeu qu'aux matchs à cartes. Un gros match aux cartes avec « Laisser le coach faire » partout ne doit pas valoir plus que le duel d'aujourd'hui. La mesure se fait en paires (§ 9).

## 5. Les cas limites

- **Fermer en plein match**, onglet, appareil éteint, batterie : on rouvre au même arrêt (§ 3.6). **Fermer avant le premier arrêt** : on rouvre au premier arrêt, parce que `R.enCours` est écrit avant la première présence.
- **Recharger la page pendant le retour d'une carte** : la carte est déjà dans `gestes`, et on rouvre à l'arrêt suivant, avec le retour de cette carte rappelé (E6 : « le rendez-vous suivant rappelle ce que la dernière carte a donné »).
- **La reprise sur un autre appareil** (la synchro) : elle marche si `cap82_beta` suit (question 12). Deux appareils qui jouent le même match en même temps : le menu tranche comme pour toute sauvegarde qui a avancé des deux côtés (`check_synchro`). Celle qu'on écarte reste sur GitHub. Ça ne peut pas servir à rejouer un arrêt : les deux sauvegardes portent la même graine et les mêmes gestes jusqu'à leur dernier arrêt commun, et toute suite différente est un autre choix, pas un autre dé.
- **Les séries** : chaque match de série est aux cartes (pas de « Simuler »). `cleDuMatch` donne `s{ronde}g{n}`. Une série perdue finit la run au sifflet, jamais avant.
- **Le blessé en plein match** : le moteur à cartes le remplace (A4). Au sifflet, la blessure va au club de la run en matchs, comme au moteur de base. « Fini pour la run » (le joueur à bout, sous 60) : question 6.
- **Le ballottage** : un prêt (`RESERVES_EN_PLUS`) joue au match à cartes comme ailleurs. La copie le porte, et `rendreLesPrets` agit au sifflet, dans `conclure`.
- **Une carte liée à un joueur qui sort par l'échange** : elle reste à la collection et devient injouable tant que personne ne la porte (« personne dans ton club pour la porter », combat.js l.1136).
- **La collection vide** (un cartable d'avant) : `collectionNeuve()` la crée à la première run bêta, avec le lot de départ. Le lire n'écrit rien (`check_sauvegardes` le prouve déjà pour l'essai).
- **Une run bêta gardée d'une version d'avant** : `VERSION_DE_LA_RUN` s'applique comme au Rogue (elle s'arrête, ses médailles versées selon la question 4). Un `R.enCours` qu'on ne sait plus relire ne bloque pas l'ouverture : le match se conclut au moteur de base, et on le dit.
- **Hors ligne** : js/arret.js entre à `FICHIERS` (sw.js), `check_coquille`.
- **Le clavier et la manette** : la feuille d'arrêt a déjà ses touches (Échap ferme ce qui est ouvert). « Entrée » ne joue jamais une carte d'office : le focus arrive sur « Laisser le coach faire », comme « Passer » n'est jamais pris d'office aux portes (interface.md).
- **Le robot qui mesure** : `run_robot` simule chaque soir ordinaire et joue chaque gros match avec `humain: null` (les deux côtés `lecture`), par les mêmes fonctions que l'écran.

## 6. Ce qu'il touche

**Les fichiers.**

| Fichier | Ce qui change |
|---|---|
| `js/run-jeu.js` | la clé de la séance (`CLE_BETA`, `ouvrirRun({ beta })`) ; les gestes `jouer-cartes` et la reprise ; le match à cartes au direct ; « Finir la run » qui conclut d'abord un match entamé |
| `js/run.js` | `creerLaRun({ cartes })`, `R.enCours`, `entamerLeMatch`, `noterLeGeste`, `matchACartes`, `resDuMatchACartes`, `apresLeSifflet` (sorti de `jouerLeMatch`), `caisseDesCartes` ; `conclure` efface `R.enCours` ; le tout pur (`check_neuf`) |
| `js/run-scenes.js` | le bas de Ce soir en bêta (§ 3.3) ; « On reprend ton match… » ; le bandeau « Bêta » ; les pochettes de cartes à la ligne des pochettes ; le paquet (question 9) |
| `js/combat.js` | l'option `equipes` de `creerMatch`, et `preparer` qui ne remet rien à neuf avec elle ; `alignes`, `minutes` et ce que fait `sceller` posés par le moteur ; le jeu de `humain: 'B'` ; selon les questions 2, 3 et 6 |
| `js/arret.js` (neuf) | les gabarits de la feuille d'arrêt, sortis de js/match-cartes.js |
| `js/match-cartes.js` | importe js/arret.js ; selon la question 10, perd sa mini-saison |
| `js/direct.js` | l'option `depuis` (la reprise à la seconde de l'arrêt) |
| `js/collection.js` | selon la question 1 (d'où viennent les jetons) |
| `js/menu.js`, `js/game.js` | le lien « Rogue · bêta » et son ouverture (`ctx`) |
| `js/synchro.js` | `cap82_beta` à `SUIVIES` (question 12) |
| `sw.js` | js/arret.js à `FICHIERS` ; la version |
| `style.css` | les deux boutons du bas de Ce soir, à la source (`check_css`) |
| `scripts/check_reprise.mjs` (neuf), `scripts/check_sauvegardes.mjs`, `scripts/check_run.mjs`, `scripts/lib/run_robot.mjs`, `scripts/mesure_run.mjs`, `scripts/essai_run.mjs`, `scripts/tout.mjs` | les juges (§ 9) |
| `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`, `docs/decisions.md`, `LIVRAISON.md`, `docs/journal/entrees/` | les règles neuves, les mots, la décision, le journal |

**Les règles fermes.**

- *« Un match lancé est joué : il se compte tout de suite »* (rogue.md) : **défaite pour la bêta seulement**, par JP le 10 déc. 2026 (« ne compte qu'à son coup de sifflet »). Elle tient au Rogue, et pour « Simuler » dans la bêta. La règle se récrit en deux lignes.
- *« Aucun choix avant le match, aucune décision d'entracte »* (le duel, rogue.md) : défaite aux matchs à cartes, qui sont faits de choix en plein match. `docs/refonte-v35-regles.md`, partie 10, le nomme. Pour le reste du duel (l'intention), voir la question 3.
- *« Un soir ordinaire tient en trois touchers »* (interface.md) : tenue par « Simuler ». « Au match » aux cartes ajoute un toucher par arrêt, un choix chaque fois (« chacun pour une décision », la règle le permet déjà). `essai_run` compte les deux chemins.
- *« Ta chance ne se montre qu'à un endroit »* : tenue. La feuille d'arrêt montre des cotes côte à côte, jamais une chance de victoire (E7).
- *« Une refonte de l'écran ne déplace aucun dé »* (`check_pareil`) : tenue au Rogue. Sortir `apresLeSifflet` de `jouerLeMatch` ne change ni l'ordre ni les dés.
- *Le cœur est pur* (`check_neuf`) : tenu. combat.js est pur, et run.js l'importe sans DOM ni stockage.
- *Les cotes* : une cote affichée vient de `js/ratings.js` (la cote sur 20, `cote20`, `axes20`), jamais du coffre `RATINGS_VAULT`. La feuille d'arrêt de l'essai le respecte déjà, et js/arret.js la garde telle quelle.
- *Le vocabulaire* : « arrêt » revient avec un sens neuf (l'arrêt du match à cartes). L'« arrêt » de la run en carte, la case d'arrêt partie à la V30, ne s'emploie plus. vocabulaire.md le dira, avec « bêta » et le mot de la question 14.

**Les clés de sauvegarde.** Une seule neuve, `cap82_beta`. Aucune ne bouge.

## 7. Ce qui part

Peu de choses, et on le dit (en tête de ce devis).

- **Déplacé, pas parti** : les gabarits de la feuille d'arrêt quittent js/match-cartes.js pour js/arret.js, sans être récrits : `momentHtml`, `optionHtml`, `mainHtml`, `retourHtml`, `bancHtml`, `ficheHtml`, `lignesHtml`, `brassageHtml`, `lignesDeCartes`, `majBanc`, `miniCarte`, `coutHtml`, `joueurLigne`, `bulleHtml`, `motJambes`, `barre`.
- **Sorti de `jouerLeMatch`** (js/run.js l.1054), pas parti : ce qui suit le tirage devient `apresLeSifflet(S, res)`, que le Rogue et la bêta appellent.
- **Parti dans le moteur à cartes** : `sceller` (js/match-cartes.js l.305). Ce qu'il pose (`gfA`, `gfB`, `ot`, `gardienA`, `gardienB`) devient le travail du moteur, qui pose aussi `alignes` et `minutes`.
- **Seulement si JP répond « la bêta remplace l'essai » à la question 10**, la mini-saison du mode d'essai part à la tranche 3, une fois que la bêta a ses pochettes et son paquet : `ouvrirLaSuite`, `apresLeMatchDeLaSuite`, `SUITE`, `comptoirHtml`, `atelierHtml`, `bilanHtml`, `resultatsHtml`, `bonusGagnesHtml`, `forceDuClub`, `hasardDe`, `dansLeClub`, `tailleTotale`, puis le mode d'essai lui-même (`ouvrirMatchCartes`, `CLUBS`, `avantHtml`, `nouveauSoir`, `GESTES`, le lien du menu `data-menu="cartes"`, `#cartesModal`). Ce jour-là, `check_refonte` mesurera cette tranche.

**Ce qui reste, et pourquoi.**

- **Le Rogue actuel, en entier** (`cap82_run`, `jouerLeMatch`, `simulerGrosMatch`, le duel, ses robots, ses bornes) : JP l'a tranché (*une version beta à part du roguelike actuel*). Ses bornes (bâtir paie, les séries sont le mur, la Coupe rare) sont mesurées sur 256 saisons ; le match à cartes ne l'est que sur 400 matchs hors de la saison (`docs/refonte-v35-regles.md`, partie 8). Remplacer le Rogue avant d'avoir mesuré la bêta, ce serait jeter ce qui marche pour ce qui n'est pas prouvé.
- **La saison de la bêta est celle du Rogue, pas une copie** : le même `creerLaRun`, la même ligue, les mêmes scènes, le même `conclure`. Le drapeau `R.cartes` change le bas de Ce soir et le chemin du match, rien d'autre.
- **Le moteur à cartes (js/combat.js), tel quel**, à part l'option `equipes` et la feuille complétée.
- **Les cartes du jeu** : telles quelles (JP, deux fois).

Le test du zéro : rien du neuf ne répond ligne à ligne à l'ancien, puisque rien de l'ancien n'est remplacé. C'est un mode neuf posé sur deux choses qui existent.

## 8. Les réglages

| Constante | Valeur | Plage sûre | Au-delà |
|---|---|---|---|
| `SUITE.PAQUET_MAX` (la borne du paquet, reprise dans la run) | 20 | 12 à 24 | sous 12, les cartes de badge du club ne tiennent plus ; au-dessus de 24, la carte clé ne sort presque plus (P3) |
| `REGLE.PIGE` (les cartes pigées à un arrêt) | celle de combat.js | 2 à 3 (A6) | au-delà, la main devient un menu |
| le prix des pochettes et des bonus dans la run | 30 · 35 · 25 · 40 (l'essai) | à mesurer (question 1) | trop bas, la collection remplit le paquet en un quart ; trop haut, la boucle P0 ne tourne pas pendant la saison |
| les jetons d'un match à cartes | selon la question 1 | à mesurer | — |
| `R.enCours.verif` | un par arrêt, 12 au plus | — | — |

## 9. Les critères d'acceptation

- [ ] La clé neuve, et aucune autre ne bouge. `cap82_beta` entre à la liste des clés de `check_sauvegardes` (sa regex des clés vues et `CLES`, `const CLE_BETA = 'cap82_beta'`). Une run bêta n'écrit jamais `cap82_run`, et le Rogue n'écrit jamais `cap82_beta`. La part `jeu` du cartable ne change que par un geste (une pochette, un bonus, le paquet, un match joué) — `check_sauvegardes`.
- [ ] **La reprise** (un juge neuf, `scripts/check_reprise.mjs`, dans `tout.mjs` s'il tient sous dix secondes, sinon au CI). Sur N graines, une run bêta jusqu'à un gros match, joué par un robot qui choisit au hasard de sa graine. À chaque arrêt k, on passe la run par `JSON.stringify`, on jette la séance, on fait `ouvrirSeance` puis la reprise, et on exige le même arrêt : même horloge, même pointage, mêmes tirs, même main de l'humain (les clés et l'ordre des options), même `M.des`. Au sifflet, la feuille est la même au caractère près qu'un match joué sans interruption. Tant que `R.enCours` existe, `R.matchs`, `R.jetons`, le classement et `R.stats` ne bougent pas. Aucun geste de Ce soir (`affiche`, `filet`, `jouer`) n'agit. Une reprise faite après le geste et avant le tirage donne le même arrêt suivant. Le juge se regarde échouer une fois : une graine changée doit le faire tomber.
- [ ] À graine égale, mêmes choix, même match à cartes, y compris avec `humain: 'B'` — `check_graine` (une section de plus) ou `check_reprise`.
- [ ] `res` est le même contrat que `jouerLeMatch`. Un match à cartes conclu compte de chacun ce que sa feuille compte (les matchs joués, le TG, les buts, les passes, les tirs, les galons au seuil d'un gros match), et son archive relue compte pareil (`relireLArchive`) — `check_run` (une passe `BETA=1`).
- [ ] La saison bêta tient les invariants du Rogue : 82 matchs par club, autant de victoires que de défaites, la ligue sur ses dés, rien avant ton match, les séries — `BETA=1 node scripts/check_run.mjs`.
- [ ] Le Rogue ne bouge pas : à graine égale, les robots jouent la même saison avant et après (`check_pareil`, à la main), `check_run` et `mesure_run` sans `BETA` restent verts.
- [ ] Le soir au choix à l'écran : le bas de Ce soir en bêta, un soir ordinaire (« Au match », « Simuler ») et un soir de gros match (« Au combat » seul), à 390 × 844, 820 × 1180 et 1440 × 900, cibles de 44 px, rien sous les boutons du bas — `check_scene`.
- [ ] Le parcours au navigateur : le menu, puis « Rogue · bêta », le départ, un soir simulé en trois touchers, un soir aux cartes jusqu'au premier arrêt, **la page rechargée**, le même arrêt, une carte jouée, le sifflet, le résultat — `BETA=1 essai_run` (un serveur statique d'abord).
- [ ] La bêta n'est pas plus forte en simulant. En paires sur les mêmes graines, le robot qui simule chaque soir ordinaire et joue ses gros matchs au « Laisser le coach faire » fait, à 2 écarts-types près, les points, les séries et les Coupes du témoin du Rogue — `BETA=1 GRAINES=64 FILS=3 node scripts/mesure_run.mjs`.
- [ ] Aucun code mort, aucune copie des gabarits d'arrêt, js/arret.js dans la coquille — `check_mort`, `check_coquille`, `check_neuf`, `check_css`, `tout.mjs`.
- [ ] Pas une couche de peinture : **ne s'applique pas**, ce n'est pas une refonte (en tête du devis). Si la question 10 fait partir la mini-saison, `check_refonte docs/refonte-v35-beta.md` mesure la tranche 3.
- [ ] À juger par JP à l'essai : le match à cartes dans une vraie saison (le rythme d'une soirée, la tentation de simuler, le pic d'un gros match), et la boucle des pochettes pendant la run.

## Les tranches

Une petite PR chacune, dans l'ordre. La première se joue le plus tôt possible, mais elle porte déjà la reprise : sans elle, fermer un match perdu le ferait recommencer, ce que JP a interdit.

1. **Une saison bêta jouable, aux cartes, qui se reprend.** Le lien du menu, `cap82_beta`, `R.cartes`, le bas de Ce soir (« Au match », « Simuler », « Au combat »), `equipes` et la feuille complétée au moteur à cartes, `resDuMatchACartes`, `apresLeSifflet`, `R.enCours` et la reprise, `depuis` au direct, js/arret.js. Le paquet est celui de la collection telle que l'essai l'a bâtie, plus les cartes du club. Aucune pochette de cartes dans la run encore. Il faut avoir les réponses aux questions 2, 3, 5, 6 et 13, parce qu'elles décident ce que joue un gros match. Juges : `check_sauvegardes`, `check_reprise` (neuf), `check_graine`, `BETA=1 check_run`, `check_run` et `check_pareil` (le Rogue ne bouge pas), `check_scene`, `BETA=1 essai_run`, `check_mort`, `check_neuf`, `check_coquille`, `tout.mjs`.
2. **La boucle dans la saison.** Les jetons (question 1), les pochettes de cartes et du banc et les bonus au bureau (questions 7 et 8), la pochette ouverte carte par carte (le comptoir du Rogue), les bonus gagnés en jouant (question 15), les robots de la bêta (`run_robot`, `BETA=1`), leurs mesures. Juges : `check_sauvegardes`, `BETA=1 check_run`, `BETA=1 mesure_run` (les jetons, le build, la borne « pas plus fort en simulant »), `check_scene`, `BETA=1 essai_run`.
3. **Le paquet et l'adversaire lu.** Le paquet bâti dans la run (question 9), la chance de voir une carte (P3), ce que l'adversaire a dans son paquet à « Les deux clubs » (P4). Puis, selon la question 10, le départ de la mini-saison du mode d'essai, mesuré par `check_refonte`. Juges : `check_scene`, `BETA=1 essai_run`, `check_mort`, `check_refonte` (si la question 10 fait partir quelque chose).
4. **Les médailles et le Club** (question 4), et les règles réécrites (rogue.md, vocabulaire.md), la décision au `docs/decisions.md`. Juges : `check_meta`, `check_sauvegardes`, `check_lexique`, `check_clarte`.

## Tranché par JP (10 et 11 déc. 2026)

Les quinze questions du devis, posées à JP ; ses réponses font foi sur le reste du devis.

1. **Les jetons** : la caisse de la run (`R.jetons`) paie les pochettes de cartes ; les cartes ouvertes vont à la collection pour de bon.
2. **Le banc** : les cinq pièces jouent aussi dans le match à cartes (le moteur à cartes les lit, tranche 1).
3. **L'intention du duel** : elle devient une carte d'ouverture de période aux gros matchs (une carte à mesurer).
4. **Les médailles** : le même Club, le même barème, le prestige compte.
5. **« Passer à la fin »** : « Laisser le coach faire » aux soirs ordinaires ; rien aux gros matchs.
6. **« Fini pour la run »** : allumé tout de suite, avec son chiffre dit ; on l'ajuste à la mesure (`BETA=1 mesure_run`).
7. **Les charges d'adjoint** : jouées dans la run, elles sortent de la collection pour de bon (celles du club d'abord).
8. **Les pochettes** : au bureau, sans limite.
9. **Le paquet** : dans l'onglet Alignement, sous un sous-onglet à lui (JP : *Alignement, mais sous onglet*).
10. **Le mode d'essai** : la bêta le remplace ; la mini-saison part à la tranche 3 (`check_refonte` la mesure), la collection reste.
11. **Deux runs** : une run bêta et une run du Rogue en même temps.
12. **La synchro** : la run bêta suit d'un appareil à l'autre, reprise au même arrêt comprise (`cap82_beta` dans `SUIVIES`).
13. **« Simuler »** : le moteur d'aujourd'hui (`playGame`).
14. **Le mot** : « jambes » partout ; les règles de la V35 se réécrivent sans « énergie ».
15. **Les bonus en saison** : « Une carte de plus » pour un gros match gagné, « Le coup de pouce » pour un objectif du proprio tenu à la fin d'un quart.

## Les questions telles que posées

Chaque question se suffit. Les options vont de deux à quatre, la recommandée en premier, chacune avec ce qu'elle coûte. Aucune n'est tranchée dans ce devis.

1. **Les jetons de la bêta : ceux de la run, ou ceux de la collection ?** La run a sa caisse (`R.jetons` : le bâtisseur en gagne environ 450 par saison, au bureau, au marché et aux portes, et le reste devient des médailles). La collection a la sienne (`J.jetons`, 40 au départ, 15 à 40 par match de la mini-saison d'essai), qui paie les pochettes de cartes (30, 35) et les bonus (25, 40).
   - **(a) Une seule caisse, celle de la run** *(recommandé)* : les pochettes de cartes s'achètent en jetons de run, et ce qu'elles donnent reste à la collection pour toujours. Ça coûte : la caisse se partage entre les joueurs, les pièces et les cartes, donc moins de Bronze et de marché ; les prix sont à mesurer. On garde un seul mot, « jetons ».
   - **(b) Deux caisses** : la run garde ses jetons pour les joueurs et les pièces, et chaque match à cartes verse aussi des jetons de collection, qui paient les cartes. Ça coûte : deux monnaies du même nom à l'écran (vocabulaire.md : « jetons, la monnaie d'une run »), donc un mot neuf, et le build de la run ne touche plus au paquet.
   - **(c) La caisse de la run, puis le reste à la collection** : pendant la saison, comme en (a) ; à la fin, ce qui reste en caisse va à la collection au lieu de devenir des médailles (ou une part). Ça coûte : le barème des médailles change pour la bêta (`JETONS_PAR_MEDAILLE`), et le Club et la collection se disputent la fin de run.
   - **(d) Les jetons de la collection seulement**, comme l'essai : la bêta ne touche pas à la caisse de la run. Ça coûte : un match à cartes doit payer deux caisses, et la collection se remplit à côté de la saison sans y être liée.

2. **Le banc de cinq pièces, dans un match à cartes.** Aujourd'hui, le moteur à cartes ne lit pas les pièces : il ne nomme ni `perso` ni `piece`. Le build du Rogue (+12 %, +37 %, +75 % par marche) ne jouerait donc pas aux gros matchs.
   - **(a) Il joue** *(recommandé)* : les pièces multiplient les canaux du moteur à cartes comme ceux du moteur de base, tout le match, et leur banc en séries aussi. Ça coûte : de l'adaptation au moteur à cartes (si `profilMatch` ne lit pas déjà les greffes posées), et un cumul cartes et pièces à mesurer (A11 : moins de 35 % des buts par une carte).
   - **(b) Il ne joue qu'aux soirs simulés** : le match à cartes est le paquet seul. Ça coûte : « le build décide » ne vaut plus aux gros matchs, ceux qui comptent.
   - **(c) Les pièces deviennent des cartes du paquet**, liées à leurs badges. Ça coûte : une réécriture de `PIECES`, donc un vrai chantier à part.

3. **L'intention du duel, aux gros matchs à cartes.** Au Rogue, l'adversaire annonce avant chaque période une intention qui vise tes joueurs par leur nom (`INTENTIONS`, `FORCE_DUEL`). `docs/refonte-v35-regles.md` la nomme parmi les règles que le match à cartes défait.
   - **(a) Elle part aux cartes** *(recommandé)* : l'adversaire joue ses cartes selon son identité (A10), et « Le duel » de Ce soir dit son jeu et ce qu'il a dans son paquet au lieu de son intention. Ça coûte : la vue « Le duel » se récrit pour la bêta, et `check_duel` ne la juge plus là.
   - **(b) Elle reste**, annoncée avant chaque période et posée par-dessus les cartes. Ça coûte : deux systèmes qui frappent la même période, et c'est plus dur à lire.
   - **(c) Elle devient sa carte du rendez-vous d'ouverture**, visible avant que tu joues. Ça coûte : on défait A5 (on ne voit pas sa carte avant) une fois par période.

4. **Les médailles et le Club.** Une run bêta verse-t-elle ses médailles au même Club (`cap82_rogue`), compte-t-elle au prestige et aux runs (les cases actives du contrôle), et son contrôle s'applique-t-il ?
   - **(a) Le même Club, le même barème** *(recommandé)* : la bêta lit le contrôle et verse ses médailles. Ça coûte : si la bêta est plus facile ou plus dure, elle fausse l'économie du Club ; à surveiller par `mesure_run`.
   - **(b) Le contrôle s'applique, mais rien n'est versé** : seule la collection grandit. Ça coûte : la bêta ne fait pas avancer le Club, ce qui décourage de la jouer.
   - **(c) Un Club à part pour la bêta.** Ça coûte : une seconde méta à tenir, une clé de plus, et deux progressions.

5. **« Passer à la fin » en plein match à cartes.**
   - **(a) Un soir ordinaire, les arrêts qui restent se jouent au « Laisser le coach faire » ; un gros match n'a pas de « Passer »** *(recommandé ; c'est ce que fait l'essai)*. Ça coûte : passer vaut un peu moins que jouer (mesuré à l'essai : 50,2 % contre 64,8 % pour le robot qui lit).
   - **(b) Un robot qui lit joue pour toi**, même aux gros matchs. Ça coûte : la règle « un gros match va au bout » tombe.
   - **(c) Pas de « Passer » une fois le match aux cartes lancé.** Ça coûte : un soir ordinaire lancé aux cartes par erreur ne s'abrège plus.

6. **« Fini pour la run » au match à cartes.** Sous 60 de jambes, une carte jouée à bout peut faire perdre le joueur pour la run (combat.js, en tête). `docs/refonte-v35-regles.md`, partie 7 : ça n'arrive que dans une saison qui porte cette règle, avec son chiffre vu d'avance.
   - **(a) Éteint dans la bêta** : une blessure du match à cartes devient une blessure ordinaire, en matchs *(recommandé)*. Ça coûte : le risque d'une carte jouée à bout pèse moins.
   - **(b) Allumé, le chiffre dit à la carte** (E7 : « un pourcentage pour ce qui peut se perdre »). Ça coûte : un joueur perdu en plein quart, avec le plafond qui mord.

7. **Les charges d'adjoint dans la run.** Les charges de la collection (`J.adjoints`) se dépensent-elles pour de bon quand tu les joues dans la run ?
   - **(a) Oui, comme à l'essai** (`apresLesCharges`) *(recommandé)*. Ça coûte : la pochette du banc devient un consommable, à racheter.
   - **(b) Non, la run a sa ceinture** (`REGLE.CEINTURE`) et la collection n'en perd jamais. Ça coûte : la pochette du banc ne sert qu'une fois, puis plus rien.

8. **Où et combien de pochettes de cartes dans la run ?**
   - **(a) Au bureau, à la ligne des pochettes, entre deux matchs, sans limite** *(recommandé ; P1 : achetables entre les matchs)*. Ça coûte : le paquet peut grossir vite, à mesurer contre P3.
   - **(b) Une de chaque par quart**, comme le Bronze et l'Époque. Ça coûte : quatre pochettes de cartes par saison, et la boucle tourne lentement.
   - **(c) Au marché du quart seulement.** Ça coûte : la boucle ne tourne qu'aux bilans.

9. **Où se bâtit le paquet dans la run ?**
   - **(a) Un segment de l'Alignement : « Lignes · Banc · Paquet »** *(recommandé : les cinq onglets restent, et le paquet vit à côté du banc et des joueurs qui donnent ses cartes)*. Ça coûte : l'Alignement devient plus lourd.
   - **(b) Un sixième onglet, « Paquet ».** Ça coûte : la règle des cinq onglets tombe, et sa place au téléphone est à trouver.
   - **(c) Un comptoir avant chaque match à cartes.** Ça coûte : un toucher de plus par match, et le paquet qui se change au dernier moment, contre l'adversaire.

10. **Le mode d'essai « Le match à cartes », une fois la bêta là.**
    - **(a) La bêta le remplace à la tranche 3** : sa mini-saison, son comptoir, son atelier et ses treize clubs-saisons partent (§ 7) *(recommandé : une seule maison pour la collection)*. Ça coûte : plus de match isolé pour essayer une carte vite.
    - **(b) Les deux restent.** Ça coûte : deux comptoirs et deux ateliers pour la même collection, donc du code en double à tenir.
    - **(c) L'essai reste, réduit à un match seul** (sans mini-saison ni comptoir). Ça coûte : une partie du mode d'essai part quand même.

11. **Une run bêta et une run du Rogue en même temps ?**
    - **(a) Oui, deux clés, deux runs** *(recommandé)*. Ça coûte : deux lignes au menu, et le cartable partagé par deux runs en cours (les galons gravés des deux).
    - **(b) Une seule run à la fois** : commencer l'une finit l'autre. Ça coûte : une run du Rogue perdue pour essayer la bêta.

12. **La run bêta suit-elle d'un appareil à l'autre ?** (`SUIVIES`, js/synchro.js)
    - **(a) Oui, et la reprise au même arrêt aussi** *(recommandé)*. Ça coûte : une sauvegarde de plus à chaque envoi, et deux appareils dans le même match se tranchent au menu.
    - **(b) Non, pendant la bêta.** Ça coûte : une run bêta qui ne suit pas, contrairement à tout le reste.

13. **« Simuler » joue-t-il le moteur d'aujourd'hui ou le moteur à cartes ?** Le moteur à cartes n'est pas `playGame` : ses présences, ses changements et ses taux sont les siens, et il n'est pas encore jugé contre la réalité (M8, partie 8 des règles).
    - **(a) Le moteur d'aujourd'hui (`playGame`)** *(recommandé)* : rapide, calibré, et la ligue joue déjà avec lui. Ça coûte : deux moteurs dans une même saison ; un soir simulé et un soir aux cartes « coach » ne donnent pas le même hockey. On mesure l'écart.
    - **(b) Le moteur à cartes, les deux clubs au « coach »**, sans écran. Ça coûte : plus lent (un match par soir, ça va ; pas la ligue) et pas calibré, donc une saison bêta qui s'écarte de la vraie.

14. **Le mot « énergie » à l'écran du match** (`docs/refonte-v35-regles.md`, partie 10 ; vocabulaire.md l'a retiré au profit de « jambes »). La bêta montre le banc du match à cartes dans une saison où « jambes » dit la fatigue d'un joueur.
    - **(a) « Jambes » partout, de 0 à 4 dans le match, et « usé » pour la saison** *(recommandé : un mot de moins à apprendre)*. Ça coûte : le même mot pour deux échelles.
    - **(b) « Énergie » pour l'unité dans le match, « jambes » pour le joueur sur la saison.** Ça coûte : la règle de vocabulaire et `check_clarte` se récrivent.

15. **Les bonus gagnés en jouant, dans la saison.** À l'essai : battre un club plus fort donne « Une carte de plus », et gagner trois matchs sur cinq donne « Le coup de pouce ». La saison n'a pas de « cinq matchs ».
    - **(a) « Une carte de plus » pour un gros match gagné ; « Le coup de pouce » pour un bilan du proprio tenu** *(recommandé : ils suivent ce que la saison récompense déjà)*. Ça coûte : un bonus par quart environ, à mesurer.
    - **(b) Battre un club mieux classé que toi ; trois victoires de suite.** Ça coûte : plus fréquent, et la collection grossit vite.
    - **(c) Achetés seulement, aucun gagné dans la bêta.** Ça coûte : on défait « les bonus se gagnent des deux façons » (JP, 10 déc.).
