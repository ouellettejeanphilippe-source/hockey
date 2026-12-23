# Reprise : la mise en jeu, le cercle qui se referme (4.354.0)

Arrêté proprement le 24 déc. 2026, à la demande de JP, avant la fin des essais. Ce fichier suffit pour finir sans la conversation d'origine. Lis d'abord `CLAUDE.md`, `AGENTS.md` et les règles de `.claude/rules/` (au moins `vocabulaire.md`, `interface.md` et celle de Sur glace).

## Où

- **La branche** : `claude/glace-mej-cercle`, partie d'`origin/main` à `4eab14d0` (4.353.0, #718). Elle est poussée.
- **Le worktree** : `C:\Users\lordj\.local\share\opencode\worktree\bc8c01\glace-mej`. `data/seasons` y est déjà.
- **La version** : 4.354.0, déjà écrite dans `js/version.js` et `sw.js`. #719, l'OV, reste en brouillon et prendra une version plus tard. **Ne reprends pas l'OV de #719** : un autre agent refait la couverture sur `claude/glace-couverture` (4.355.0 et 4.356.0), et l'OV ne se remesurera qu'après.

## La demande

JP a perdu 12 mises en jeu sur 13 : *Je sais pas quand la puck tombe, ya pas de mini jeu*. Parmi trois options, il a choisi **« Un cercle qui se referme »** : *Un cercle rétrécit autour de la rondelle, sans texte. Tu appuies quand il la touche, et ton pouce dit où l'envoyer. Le temps pour appuyer sera plus généreux. Si tu n'appuies pas, la force des centres et la chance décident, sans gros désavantage.*

Ses consignes :
- **le dessin** : un anneau au pixel sur la glace, bien visible en Pixels et en Lisse, debout et couché, jamais sous un bouton ni sous le pouce ;
- **le retour** : au bon appui, une courte réponse dans l'anneau ; pas de texte en plein jeu ;
- **l'adversaire** : rien pour lui ;
- **les cibles**, à force égale : 60 à 70 % sur le plateau, environ 50 % à 150 ms, 35 à 45 % sans appui ; un fort centre se sent ; l'IA contre l'IA à 50-50.

JP a fixé `MEJ.timing` à **0,16** : **ne règle plus rien**, même si une case dépasse un peu 70 % ou 50 % (±6 points à 240 mises en jeu).

## Ce qui a changé

- **`js/physique.js`**, `MEJ` :
  - `chute` 0,9 → 1,3 s ;
  - `timing` 0,45 → 0,16 ;
  - `plateau` 0,08, nouveau ;
  - `fenetre` et `tard` 0,2 → 0,22.
- **`js/physique.js`**, la règle :
  - `partDuBonus(t)` est exportée : 1 sur le plateau, puis une baisse linéaire jusqu'à 0 à ±220 ms ;
  - un appui avant la fenêtre ne compte pas et ne bloque pas ;
  - le duel n'attend que les centres joués par un humain (`etat.humains`), 0,22 s au plus ;
  - les règles écrites (`reglesDeLaGlace`) suivent.
- **`js/glace-ia.js`**, `miseEnJeu` : l'IA ne presse plus ; elle tient seulement son bâton vers sa cible. **Le dé qu'elle tirait pour son instant reste tiré, et jeté** (`etat.de();`) : sans lui, quatre scènes de `check_physique` rougissent, parce qu'elles suivent l'ordre des dés. Ne l'enlève pas.
- **`js/sur-glace.js`** :
  - `cercleDeMej`, `peindreAnneau`, `CERCLE_MEJ` (13 → 3,5 pixels de sprite) et `ECLAT_MEJ` (350 ms) ;
  - l'anneau est appelé juste avant « LA FLÈCHE AU-DESSUS DE TON JOUEUR », donc par-dessus les corps ;
  - en Pixels, deux `fill()` d'un chemin de `rect` (aucun `fillRect`) ; en Lisse, deux traits ;
  - l'éclair « N ms trop tôt » est retiré, remplacé par l'éclat (`tonEclat`) ;
  - les textes d'aide disent « quand le cercle touche la rondelle » ;
  - le crochet des juges `mesurerLEcran` gagne `cercleMej` et `mejFin`.
- **`js/glace-lecons.js`** : la leçon réussit sur le plateau (`MEJ.plateau`), avec le but « Appuie quand le cercle touche la rondelle ».
- **`scripts/check_physique.mjs`** :
  - le juge « l'IA joue la même mise en jeu : elle presse le bouton » devient « l'IA ne presse pas » ;
  - « sans le bouton, beaucoup moins » garde sa borne de 0,25 ;
  - « pile, tu gagnes la plupart » garde sa borne, 0,6 à 0,95.
- **`scripts/check_lecons.mjs`** : l'appui trop tôt passe de 300 à 150 ms. À 300 ms, il est hors de la fenêtre et ne compte plus du tout.
- **Nouveaux scripts** :
  - `scripts/essai_mej_cercle.mjs`, le robot qui ne lit que l'écran ;
  - `scripts/mesure_mej_doigt.mjs`, la table complète ;
  - `scripts/mesure_mej_doigt_court.mjs`, les cases à force égale et l'IA contre l'IA.
- **Les docs** : `docs/decisions.md` a son entrée, et `docs/journal/entrees/2026-12-24-sur-glace-le-cercle.md` existe.

## Prouvé

### Avant : le diagnostic, sur `main` (0,9 s, bonus 0,45 ; 240 mises en jeu par case, force égale)

| ton appui / la chute | toi | l'IA | libre |
|---|---|---|---|
| pile | 64 % | 19 % | 18 % |
| réaction 150 ms | 18 % | 69 % | 13 % |
| réaction 250 ms | 5 % | 84 % | 12 % |
| réaction 350 ms | 7 % | 81 % | 12 % |
| réaction 450 ms | 7 % | 85 % | 8 % |
| au début de la chute + 250 ms (−650 ms) | 8 % | 82 % | 11 % |
| 100 ms trop tôt | 32 % | 51 % | 18 % |
| jamais | 4 % | 86 % | 10 % |

### mej3 : la règle finale, `timing` 0,16 (`scripts/mesure_mej_doigt_court.mjs`)

| ton appui / la chute | instant compté | toi | l'IA | libre |
|---|---|---|---|---|
| pile | 0 ms | **70 %** | 16 % | 15 % |
| plateau, 80 ms tôt | −75 ms | **67 %** | 18 % | 15 % |
| plateau, 80 ms tard | 83 ms | **70 %** | 14 % | 16 % |
| 150 ms tôt | −150 ms | **50 %** | 25 % | 25 % |
| 150 ms tard | 150 ms | **58 %** | 25 % | 16 % |
| jamais | — | **38 %** | 39 % | 23 % |
| l'IA contre l'IA | — | 37 % | 36 % | 27 % |

### mej2 : la même règle, mais avec **`timing` 0,17** (`scripts/mesure_mej_doigt.mjs`)
La PR reprend les centres forts et faibles d'ici, en disant qu'ils sont mesurés à 0,17.

| ton appui / la chute | force des centres (FO) | toi | l'IA | libre |
|---|---|---|---|---|
| pile | 3 contre 3 | 70 % | 16 % | 14 % |
| plateau, 80 ms tôt | 3 contre 3 | 70 % | 17 % | 13 % |
| plateau, 80 ms tard | 3 contre 3 | 74 % | 13 % | 13 % |
| 150 ms tôt | 3 contre 3 | 53 % | 23 % | 25 % |
| 150 ms tard | 3 contre 3 | 58 % | 26 % | 15 % |
| 250 ms tard | 3 contre 3 | 39 % | 41 % | 20 % |
| 350 ms tard | 3 contre 3 | 45 % | 36 % | 20 % |
| 450 ms tard | 3 contre 3 | 39 % | 40 % | 21 % |
| bien trop tôt (500 ms) | 3 contre 3 | 39 % | 38 % | 24 % |
| jamais | 3 contre 3 | 38 % | 39 % | 23 % |
| pile | **6 contre 1** | 91 % | 2 % | 7 % |
| 150 ms tard | **6 contre 1** | 86 % | 3 % | 12 % |
| jamais | **6 contre 1** | 75 % | 10 % | 15 % |
| pile | **1 contre 6** | 31 % | 44 % | 25 % |
| 150 ms tard | **1 contre 6** | 23 % | 64 % | 13 % |
| jamais | **1 contre 6** | 15 % | 75 % | 10 % |
| l'IA contre l'IA | 3 contre 3 | 37 % | 36 % | 27 % |

### Les juges déjà passés sur le dernier code
- `check_physique` : 335 vertes. « Pile, tu gagnes la plupart » 0,717 ; « sans le bouton, beaucoup moins » 0,267 ; « l'IA ne presse pas » 0 appui sur 60.
- `check_lecons` : 13 vertes ; l'appui 150 ms trop tôt est compté à −133 ms.
- `check_mort` : 4 vertes.
- `tout.mjs` : **70 scripts verts, aucun rouge**, puis arrêté à la demande de JP pendant `check_chance_dite`. Le ✗ de ce script dans la sortie vient de l'arrêt, et les scripts d'après n'ont pas tourné. Parmi les verts : `check_empreinte` (3, donc `VERSION_MOTEUR` n'a pas à monter), `check_glace_lisse` (21), `check_glace_sauvegarde`, `check_cotes100`, `check_fiche`, `check_encodage` et `check_version_pr`.

## Pas prouvé (rien de ceci n'a tourné)

- **`scripts/essai_mej_cercle.mjs` n'a jamais été lancé** : le robot peut demander du débogage. Il :
  - lit les pixels du jaune exact `#ffe14d` (`COULEURS.passe`), une ligne sur deux et une colonne sur deux ;
  - ajuste un cercle en trois passes, pour écarter l'arc du souffle sous ton joueur, du même jaune ;
  - apprend le rayon du contact à la première mise en jeu, sans appuyer ;
  - prolonge la course de l'anneau sur la dernière demi-seconde ;
  - touche par CDP 8 ms avant l'instant prévu.

  Le juge veut chaque appui à 80 ms de la chute ou moins (`mejFin.t`, lu dans `__sgMesure`), et l'anneau jamais sous `boutons` ni sous `anneau` (le pouce).
- **Les autres essais** : `essai_glace_travail` et `essai_glace_doigt` n'ont pas tourné sur cette branche.
- **Rien n'a été vu à l'écran** : ni capture, ni regard sur l'anneau en Pixels ou en Lisse, debout ou couché, ni contrôle de sa lisibilité sur le logo du centre.

## Pour finir et livrer la 4.354.0, dans l'ordre (PowerShell)

1. Se placer dans le worktree et le mettre à jour.
   ```
   cd C:\Users\lordj\.local\share\opencode\worktree\bc8c01\glace-mej
   git fetch origin
   git status
   ```
   Si `origin/main` a bougé : `git merge origin/main`, puis remets la version au-dessus de main (`js/version.js`, `sw.js`).
2. Les juges, un seul processus lourd à la fois, en BelowNormal :
   ```
   node scripts/tout.mjs
   node scripts/check_mort.mjs
   ```
   `tout.mjs` prend environ 25 minutes. Lis les ✓/✗ avec `node -e`, pas dans PowerShell : son affichage abîme l'UTF-8.
3. Un serveur statique. **Note son PID**, il s'arrêtera par lui :
   ```
   $srv = Start-Process python -ArgumentList '-m','http.server','8000' -PassThru -NoNewWindow
   ```
   Si le port 8000 est déjà pris (d'autres programmes en ont), prends 8931 et adapte les adresses.
4. Les essais, avec Playwright :
   ```
   $env:NODE_PATH = 'C:\c\footy\node_modules'
   node scripts/essai_glace_travail.mjs http://localhost:8000
   $env:DOSSIER = 'C:\Users\lordj\AppData\Local\Temp\opencode\lot5'
   node scripts/essai_mej_cercle.mjs http://localhost:8000
   ```
   Le second écrit `cercle-mi-course.png` et `cercle-bon-appui.png` dans `DOSSIER`. Regarde-les : l'anneau doit être net sur la glace et ailleurs que sous les boutons.
   ```
   $env:ESSAIS = '2'
   node scripts/essai_glace_doigt.mjs http://localhost:8000
   ```
5. Arrêter le serveur, par son PID :
   ```
   Stop-Process -Id $srv.Id
   ```
6. Commit et push. Coche aussi les cases de `LIVRAISON.md` et ajoute sa ligne de journal (voir sa tête), si ce n'est pas fait.
7. Ouvrir la PR : prête si tout est vert, sinon en brouillon. Le corps s'écrit dans un fichier ; **pas de `gh pr merge --auto`**, c'est JP qui fusionne.
   ```
   gh pr create --base main --head claude/glace-mej-cercle --title "Sur glace : la mise en jeu, le cercle qui se referme (4.354.0)" --body-file <fichier>
   ```
   Dans le corps :
   - la table mej3 ;
   - les centres forts et faibles de mej2, en disant qu'ils sont mesurés à 0,17 ;
   - le diagnostic d'avant ;
   - les juges ;
   - les deux captures ;
   - le dé gardé dans `miseEnJeu`, et pourquoi.
8. Envoyer à JP le numéro, la table et les captures (390 × 844, à mi-course et au bon appui). Puis s'arrêter. Pas d'OV.

## Les pièges

- **Les fins de ligne** : `js/physique.js`, `js/sur-glace.js`, `js/glace-ia.js` et `js/glace-lisse.js` sont en CRLF. Édite-les par un petit script Node qui normalise, remplace des chaînes exactes, puis remet le CRLF.
- **Les caractères** : PowerShell affiche mal l'UTF-8 (« × » paraît comme « à » ou « � »). Lis les lignes exactes avec `node -e`, par `JSON.stringify`, avant de les remplacer.
- **Arrêter un processus par son PID seulement**, jamais par son nom ni par un mot de sa ligne de commande. D'autres Node et Chromium tournent sur ce PC, dont le serveur du Guide des Sports (port 47821). Si un PID est perdu, retrouve-le par son parent ou par son port, et vérifie la ligne de commande complète avant de l'arrêter.
- **Le dé jeté** de `miseEnJeu` (`js/glace-ia.js`) doit rester : sans lui, quatre scènes de `check_physique` rougissent, puisqu'elles suivent l'ordre des dés. C'est une fragilité de ces juges, à noter en point ouvert, pas à corriger ici.
- **« Sans le bouton, beaucoup moins »** est mince sur ses 60 duels : 0,267 pour une borne de 0,25, et l'écart attendu est de 0,32. Ne touche pas à la borne.
- **`MEJ.timing`** est fixé à 0,16 par JP. Aucun réglage de plus.
- **Le compte de rectangles** d'`essai_glace_travail` commence 90 images après le rideau : l'anneau peut encore y paraître une image ou deux, mais il ne fait aucun `fillRect`.
- **Le robot** suppose qu'au moins 40 pixels du jaune exact sont visibles. En Lisse, le trait est lissé : si le robot ne voit rien, regarde d'abord là.
- **`essai_mej_cercle`** attend qu'une mise en jeu arrive naturellement, au fil des sifflets, jusqu'à 6 minutes par façon. Une façon sans mise en jeu dans ce temps finit rouge, avec « 0 sur n ».
