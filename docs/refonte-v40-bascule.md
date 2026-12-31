# V40 · La bêta devient La saison (le devis)

> **Livré en tranche 2 le 31 déc. 2026** (JP : *garder juste le beta, mais assurer que les cartes brisent pas le jeu*). Une chose faite autrement : la run à cartes garde sa clé, `cap82_beta`, et c'est l'ancienne, `cap82_run`, qui n'est plus lue que pour se finir. Une bêta en cours continue donc sans conversion, et la synchro d'un appareil resté à l'ancienne version ne mêle pas les deux. `check_bascule` s'appelle `essai_un_rogue`. La tranche 3 attend la date de JP.

## 1. Ce que JP a dit

JP, 19 déc. 2026 (docs/decisions.md, « La bêta remplace ») : la bêta à cartes est le Rogue de demain. JP, 21 déc. 2026, sur carte : « la bêta devient La saison ». JP, 22 déc. 2026, sur carte, pour une run de l'ancienne Saison en cours : *Elle se finit avec ses règles*. Elle va au bout comme elle a commencé, et les nouvelles runs sont à cartes. Les tranches 2 à 4 attendent ses réponses sur les juges rouges de la bêta (les Coupes, les galons ; « ça explose » est vert à 256 graines, 15,6 %).

## 2. Ce que le joueur ressent

Un seul Rogue. « Commencer » ouvre une run à cartes, la seule qui existe. Personne ne perd une run : celle qui était en cours au jour de la bascule se finit avec ses règles, sous le même bouton « Continuer ».

## 3. Les règles du jeu

Les règles de la bêta d'aujourd'hui deviennent celles du Rogue, sans en changer une (docs/refonte-v35-beta.md, refonte-v35-paquet.md, refonte-v36-*.md, et ce que JP a tranché depuis) :
- le match à cartes : « Au match » aux cartes, « Simuler » au choix un soir ordinaire, un gros match aux cartes seulement ;
- la pochette mixte et le budget par quart (2, 3, 3, 4 points) ;
- le destin ;
- la nuit de la bêta (`RUN.NUIT_BETA`, `RUN.NUIT_SERIE_BETA`) ;
- « Finir la saison » (22 déc.).

Les règles écrites de l'écran d'accueil sont réécrites au complet (index.html, § « Au bureau », § « À cartes, et la bêta ») : on ne les retouche pas ligne à ligne.

## 4. Les chiffres

Aucun chiffre ne change dans ce devis. Les bornes de `mesure_run` restent celles d'aujourd'hui, et la bêta s'y mesure. Trois sont rouges ou limites (`BETA=1 ROBOTS=malin`, 256 graines, `main` du 21 déc.) :

| La borne | Visé | Mesuré | État |
|---|---|---|---|
| Les Coupes du malin | 4 à 12 sur 64 | 53 sur 256 (13,3 sur 64) | rouge |
| Les galons, chaque sorte dans 5 à 85 % des runs | ≤ 85 % | chapeau 96 %, jeu blanc 88 % | rouge |
| Dur, mais ça explose | 15 à 35 % | 15,6 % | vert, au bord |

D'où viennent les Coupes (mesuré le 22 déc. aux commits repères, 64 graines, les mêmes) : 0 le 17 déc. ; 6 au soir du 19 ; 9 après #601 (leur robot répond sur la route) ; 11 après les histoires, les affiches et les missions (#571, #568, #572) ; 12 après le renfort (#602) ; **18 après le budget qui monte (#581, +6)** ; rien depuis. Ce sont des règles du jeu qui ont bougé, pas le robot, qui n'a appris que ce que chacune ajoutait.

## 5. Les cas limites

- **Une run de La saison en cours** (`cap82_run` sans `cartes`) se finit avec ses règles : le code des deux modes reste tant qu'une telle run peut exister. On ne la convertit pas, ce qui poserait en pleine run le destin, le budget et la pochette mixte.
- **Une bêta en cours** (`cap82_beta`) se finit aussi, sous « Continuer ».
- **Les nouvelles runs** s'écrivent sous `cap82_run` avec `cartes: true`. Les clés ne bougent pas (`check_sauvegardes`).
- **Ce qui s'ouvre comme bêta.** Une sauvegarde `cap82_run` avec `cartes: true` s'ouvre déjà en bêta (la migration remplit les charges). Le jeu du cartable (`jeu`) se vide avant la première run à cartes sous cette clé.
- **Quand les branches mortes peuvent partir.** Il faut qu'aucune ancienne run ne puisse plus être ouverte. La règle proposée : à l'ouverture, une `cap82_run` sans `cartes` dont `VERSION_DE_LA_RUN` est antérieure à la bascule finit au prochain écran de fin, puis le code de La saison part. Cette tranche 3 attend que JP dise combien de temps une vieille run reste jouable.

## 6. Ce qu'il touche

`js/run.js`, `js/run-jeu.js`, `js/run-scenes.js`, `js/menu.js`, `js/game.js` (la reprise), `js/synchro.js` (les deux clés), `index.html` (les règles), `.github/workflows/verifier.yml`, `scripts/mesure_run.mjs`, `scripts/lib/run_robot.mjs`, `.claude/rules/` (rogue). Les clés `cap82_run` et `cap82_beta` ne bougent pas.

## 7. Ce qui part

En tranche 3 seulement (les tranches 1 et 2 ne retirent rien) :

| Ce qui part | Ce qui le remplace |
|---|---|
| le gros match simulé de La saison (« Au combat » → `jouerLeMatch` en duel) | le gros match aux cartes |
| les pochettes de joueurs à 14 et 26 jetons (`RUN.POCHETTES`, l'étal de La saison) | la pochette mixte |
| la récupération de La saison (`ENERGIE_RECUP_JOUR`, la nuit de série une sur deux) | `RUN.NUIT_BETA`, `RUN.NUIT_SERIE_BETA` |
| le bouton `data-menu="beta"` (js/menu.js), l'en-tête « · Bêta », `CLE_BETA` comme clé d'une run neuve | « Commencer », une seule run |
| chaque branche `!R.cartes` / `R.cartes ?` des trois modules du Rogue | le chemin à cartes, seul |

**Ce qui reste :** les cartes du jeu telles quelles ; la clé `cap82_beta`, lue pour finir une bêta en cours et jamais écrite par une run neuve ; le moteur (`VERSION_MOTEUR` ne bouge pas).

## 8. Les réglages

Aucun dans ce devis. Les bornes rouges se règlent par JP, chacune dans sa PR, avant la tranche 2.

## 9. Les critères d'acceptation

- [x] Le CI mesure la bêta chaque PR du Rogue, aux bornes d'aujourd'hui, sans bloquer les autres tant que JP n'a pas tranché - `mesure_run` (`BETA=1`), le travail `rogue-beta`
- [ ] `check_run`, `check_moments_si`, `check_meta`, `check_pareil`, `essai_run`, `mesure_carriere` jugent une run à cartes (tranche 2)
- [ ] Une run de La saison gardée avant la bascule se rouvre et va au bout, ses règles intactes - `check_sauvegardes`, un juge neuf `check_bascule`
- [ ] Une run neuve est à cartes, sous `cap82_run` - `check_bascule`, `essai_run`
- [ ] Pas une couche de peinture : ce qui part est parti - `check_refonte` (tranche 3)

## Les tranches

1. **Le CI mesure la bêta (sans rien changer au jeu).** Un travail `rogue-beta` : `BETA=1 GRAINES=64 FILS=4 node scripts/mesure_run.mjs`, aux bornes d'aujourd'hui. Il n'entre pas dans `verifier` tant que JP n'a pas tranché les bornes rouges : il est rouge et le dit, mais ne bloque la fusion de personne. Il y entre, bloquant, le jour où ses bornes sont vertes. Juge : le travail lui-même.
2. **Une seule run, à cartes, sous `cap82_run`.** « Commencer » ouvre une run à cartes ; « Continuer » finit l'ancienne. Les juges du Rogue passent à la run à cartes, et `check_scene` garde une sauvegarde de La saison tant qu'elle peut s'ouvrir. Juges : `check_bascule` (neuf), `check_scene`, `essai_run`.
3. **Les branches mortes partent**, le jour fixé par JP. Juges : `check_refonte` sur ce devis, `check_mort`, `check_neuf`.
4. **Les règles et les docs** : index.html réécrit, `.claude/rules/` (rogue), CLAUDE.md, ARCHITECTURE.md. Juges : `check_clarte`, `check_lexique`.
