# Reprise : la couverture, le démarquage et le harpon (Sur glace)

Arrêté le 23 déc. 2026 à la demande de JP, pour une relance plus tard. Branche `claude/glace-couverture`, partie de `origin/main`
4eab14d0 (4.353.0). **Rien n'est livré** : pas de PR, version pas montée, un juge rouge. Ce fichier suffit pour reprendre ; lire aussi
`CLAUDE.md`, `.claude/rules/sur-glace.md` et `.claude/rules/vocabulaire.md`.

## Les demandes de JP, mot pour mot, et les consignes

### 1. La couverture et le démarquage
> « Aussi, la défensive, tout le monde chase la puck au lieu de spread entre els joueurs, intégrer les joueurs adverses aussi dans le positionnement, l'équipe en défense tente de couvrir vers les joueurs, ceux en attaque tentent de se démarquer et la côte off et def influence si ça réussis »

- Défense : un homme chacun, sans doublon ni oublié. Un seul va au porteur ; les autres prennent les adversaires sans rondelle, le plus
  dangereux d'abord (près du filet, ligne de passe ouverte, son Tir), selon le poste et le trajet, stable dans le temps. Se placer entre
  son homme et notre filet, assez près pour gêner la passe, et suivre sa course. Serré chez nous, plus lâche en zone neutre.
- Repli : le plus près revient sur le porteur, les autres sur LEUR homme.
- Les stratégies (boîte, trappe, agressif, 1-2-2) restent reconnaissables ; la boîte du désavantage reste une boîte.
- Attaque : se démarquer de SON couvreur (changement de direction, dans son dos, vers l'espace et une ligne ouverte), par courses décidées
  qui durent, sans tremblement. Garder l'écran, l'enclave, le parapluie, la règle du hors-jeu.
- Cotes : Défense du couvreur (distance, retard) contre Jeu de l'attaquant (fréquence, qualité). Continu de 1 à 20, aucun dé caché ; un 4
  couvre mais se fait perdre. Pas de tirage neuf sur `etat.de()` si une règle continue suffit.
- Même chose pour les coéquipiers de l'humain, des deux côtés ; jamais le joueur qu'il dirige.
- L'humain ne doit pas être étouffé (plainte passée : « Passer en zone offensive réussi jamais ») : comparer ses passes avant et après.

### 2. Le flair et les passes à travers
> « Faut avantager que les joueurs avec flair offensif vont se démarquer derrière le but, devant le défendeur, ou diminuer les interceptions des passes à travers »

- Le flair = la cote Jeu, continue. La rondelle installée chez eux, un bon Jeu choisit plus souvent et mieux deux courses : **derrière le
  filet** (d'où il sert l'enclave) et **devant son défenseur** (couper entre lui et la rondelle). Un faible Jeu garde son poste. Un seul
  derrière le filet à la fois, et quelqu'un reste devant le but. Vérifier que le porteur de l'IA sait y passer et en ressortir.
- Compter les passes en zone offensive par sort (reçue, bâton, corps, manquée, hors-jeu) et par ligne (ouverte ou à travers), celles de
  l'humain simulé à part. JP dit « ou » : le flair d'abord. Si les passes coupées dépassent celles de main, ou si plus d'environ une
  passe à travers sur trois est coupée (un repère, pas une borne), réduire à la source : la portée ou la réaction du bâton de celui qui
  n'est PAS tourné vers la passe, ou une passe vive, pas un dé. La Défense du coupeur et la Passe du passeur comptent toujours. Même
  règle pour l'humain et l'IA ; JP aime voler une dizaine de rondelles par match, ne pas lui enlever ça.

### 3. Le répertoire et la cible de déviation
> « Plusieurs façons de se démarquer ou mettre en cible de déviation »

- Un petit répertoire de courses décidées, lisibles, tenues jusqu'au bout : derrière le filet, devant son défenseur, dans son dos vers le
  poteau éloigné, le décrochage vers l'enclave haute ou la pointe, le croisement de deux attaquants, la cible de déviation. Quatre bonnes
  valent mieux que six floues : retirer celle qui ne rapporte rien ou ne se voit pas, et le dire.
- La cible : sur la ligne entre le tireur (surtout la pointe) et le filet, ou au poteau, lame sur la glace, dégagée de son couvreur.
  Partir de l'existant (`posteEcran`, la déviation de `js/physique.js`, `e.tir` près du filet), pas une deuxième mécanique. Vérifier quand
  c'est l'HUMAIN qui tire de loin. Point ouvert : à Tir 20, la visée frôle la lame de son propre écran et le tir dévie mal ; même cause ?
- Qui fait quoi : la situation, puis le joueur. Le Jeu décide de la variété et du moment ; la Robustesse aide à tenir devant le filet ; la
  Précision ou le Jeu aide la déviation, selon ce que le moteur lit déjà. Pas deux joueurs sur la même course ; toujours quelqu'un en
  position de revenir défendre.
- Mesurer : chaque course tentée et servie par match, les tirs déviés, les buts par déviation. Repères : une minorité des buts, autour d'un
  sur dix ; les buts sous 3,5 par club. S'ils montent, c'est la couverture qui compense, pas les gardiens.

### 4. Le harpon
> « Aussi, qualité du poke check selon la stat defensive »

- Continu de 1 à 20, le 10 inchangé, sans nouveau tirage : la portée (environ −10 % à 4, +10 % à 20 ; un peu la largeur ; le couloir que
  voit l'IA et le dessin du bâton suivent) ; le retour en position après un raté ; les fautes (le total par match à peu près pareil, JP en
  veut 2 ou 4) ; la rondelle volée (le bon la dégage vers un espace ou un coéquipier, le faible souvent à portée du porteur).
- Vaut pour le bouton, l'IA et le bâton soulevé s'il partage le geste. Le petit harpon garde sa chance (0,15) et son repos, mais suit la
  direction de la rondelle.
- Comparer les vols du profil `jp` avant et après, avec un joueur moyen (une dizaine par match). À la table, un 4, un 10 et un 20 : harpons
  tentés, réussis, rondelle gardée ensuite, fautes. Si un juge fige la portée, sa borne ne bouge pas sans JP : le dire.

### 5. Les two-way et les checkers
> « Ça va aussi aider l'utilité des two way et checker qui ont cote def bonne et monter leur ov »

- Un critère de réussite, pas une mécanique. Mesurer ce profil (Défense haute, le reste ordinaire) contre un joueur moyen, chez les avants
  ET chez les défenseurs : hommes couverts, passes coupées, harpons gagnés, tirs de l'enclave accordés, puis l'écart de buts.
- **Ne pas changer les poids de l'OV à la main** : ils se remesureront une fois, après les deux PR, sur des graines neuves. Si la Défense ne
  rapporte toujours pas, c'est le jeu qu'il faut corriger, et il faut le dire. `check_cotes100` reste vert sans toucher ses bornes.

### Les règles de travail
- Ne pas toucher à la mise en jeu (`MEJ`, `tomber`, `miseEnJeu`, l'anneau) : un autre agent, 4.354.0. Rien dans `gentle-cactus`.
- JP : « Arrête de faire trop de tests, integre, on est en mode agile », « mon cpu est dans le tapis ». Un processus lourd à la fois, en
  `BelowNormal`, une limite de temps, arrêt par PID seulement. Pas de `git stash`. Aucune ROM dans git. Français québécois.
- Aucune borne de juge ne bouge ; si l'une rougit, PR en brouillon et le dire.

## La mesure de départ (4.353.0, 24 matchs, `mesures-couverture/avant.txt`, `avant-dedans.txt`, `avant-humain-patient.txt`)

| | IA contre IA |
|---|---|
| dans sa zone, 2 puis 3 défenseurs ou plus à 4 m de la rondelle | 31,0 % · 12,4 % |
| zone neutre | 14,8 % · 2,7 % |
| dans leur zone | 21,9 % · 5,3 % |
| adversaires sans rondelle que personne ne garde (sa zone / neutre / leur zone) | 87,0 / 89,6 / 75,9 % |
| … ceux qui sont vraiment dans la zone | 61,1 % |
| … l'homme à 12 m du filet | 47,5 % |
| attaquants démarqués | 25,5 % |
| passes chez eux, ligne ouverte | 6,17 par match, 90,9 % reçues, 3,0 % bâton |
| passes chez eux, à travers | 2,02 par match, 80,4 % reçues, 13,4 % bâton, 2,1 % corps |
| buts · tirs tentés · de l'enclave, par club | 1,85 · 39,56 · 27,65 |

L'humain simulé (`patient`) : 25,38 passes chez eux par match, ligne ouverte, 81,4 % reçues, 10,8 % au bâton ; 1,63 à travers, 76,9 %
reçues, 15,4 % au bâton ; 1,50 but.

- **Confirmé** : personne ne garde les hommes (87 %).
- **Nuancé** : l'essaim à trois existe (12 % chez nous), sans être la règle.
- **Pas isolé** : la part du repli, le premier suspect à la lecture. Il a été changé avec le reste, jamais mesuré seul.
- **Démenti** : les passes à travers coupées sont loin d'une sur trois. Pas de raison, sur ces chiffres, de toucher aux interceptions.

## Ce que les essais ont appris

1. Attribuer TOUS les adversaires envoie nos défenseurs garder les leurs restés 20 m derrière le jeu ou en route vers le banc. D'où `traine`.
2. Viser un point sans prendre la vitesse de l'homme (7 m/s) laisse le défenseur à 5,7 m de lui. D'où `suivre`.
3. À un homme chacun, sans aide, les buts montent à 2,6 à 3,1 avec moins de tirs. C'est la défense : pareil avec la vieille attaque (2,94).
   L'aide (`aideDe`) avec un écart plus long ramène à 1,50 ; la version d'après, à 1,94.
4. L'hypothèse de l'écran (nos défenseurs bouchent la vue du gardien) est **fausse** : 20 % de tirs voilés contre 23 % avant, et les buts n'ont
   pas baissé. `horsDeLaVue` est resté dans le code sans gain prouvé : à garder ou à retirer.
5. La nouvelle défense étouffe l'attaque : démarqués 25 → 14 %, passes de l'IA chez eux 8,2 → 4,6 par match.

Les buts vont de 1,94 à 2,33 entre réglages voisins sur 24 matchs : un écart de 0,3 ne se lit pas.

| 24 matchs, IA contre IA | départ | `apres6` (sans harpon) | `apres9` (avec harpon, le dernier mesuré) |
|---|---|---|---|
| 2+ · 3+ à 4 m, dans sa zone | 31,0 · 12,4 % | 31,9 · 10,1 % | 30,1 · 10,0 % |
| hommes seuls dans la zone | 61,1 % | 38,8 % | 38,7 % |
| l'homme à 12 m, seul | 47,5 % | 29,0 % | 27,3 % |
| démarqués | 25,5 % | 15,2 % | 14,4 % |
| passes à travers reçues · bâton | 80,4 · 13,4 % | 80,6 · 11,3 % | 70,3 · 14,1 % |
| buts · enclave | 1,85 · 27,7 | 1,94 · 19,7 | 2,06 · 24,7 |

L'essaim près de la rondelle n'a donc presque pas baissé dans notre zone : c'est la plainte de JP, **pas réglée**. L'humain simulé
n'a été remesuré qu'à `apres5` (un réglage plus serré, sans harpon) : 23,29 passes, 78,2 % reçues, 1,29 but.

## L'état du code

**Codé, mesuré au moins une fois** (`js/glace-ia.js`) : `HOMME`, `attribuer`, `devantLui`, `suivre`, `priseDe`, `aideDe`, `horsDeLaVue`, le
repli sur son homme, un seul chasseur sur leur passe en route, la lecture réservée au chasseur, `COURSE` et `souvrir` (une course tenue,
notée contre son couvreur, × le Jeu), l'enclave qui bouge un peu.

**Codé, pas assez mesuré** :
- le harpon (`js/physique.js` : `HARPON_COTE`, `porteeDuHarpon`, `reposDuHarpon`, `degager`, `adresse` dans `fauteDeBaton`). Portée +10 % à 20,
  −10 % à 4 ; repos −25 % à 20, +30 % à 4, sur TOUT harpon, pas seulement le raté ; fautes −50 % à 20, +30 % à 4. Jamais mesuré à 4, 10 et
  20, ni sur les vols du profil `jp`. Le petit harpon suit la direction, pas la portée. Le dessin du bâton n'a pas été vérifié.
- le décrochage (`DECROCHE`) : passé dans `check_physique` seulement ; la mesure de 24 matchs a dépassé 200 s (`apres10`, vide). Cause
  inconnue : le PC chargé, ou un ralentissement. **À vérifier en premier.**
- `scripts/check_physique.mjs` : le harponneur des fautes de bâton passe de Défense 1 à 10. À 1, sa nouvelle portée (1,86 m) n'atteignait
  plus la rondelle à 2,15 m. La chance reste au plancher de 25 %, aucune borne n'a bougé. **À dire à JP.**

**Pas commencé** : derrière le filet et devant son défenseur, le poteau éloigné, le croisement, la cible de déviation ; `check_couverture`
(nommé dans l'en-tête de `mesure_couverture.mjs`, n'existe pas) ; l'image vue de haut avant/après ; l'essai au doigt ; la version, la règle,
la décision, le journal ; le repère de cote (`COTE=defense` et `COTE=jeu` ont dépassé 200 s : aucun résultat, donc **rien ne prouve encore
que la Défense rapporte**) ; le profil two-way (l'outil est prêt, jamais lancé).

## Les juges

- `check_physique` : **un rouge**, « le cycle vit » à 1,0 par match (borne 1,5 à 12) ; 0,5 avant le décrochage. L'enclave occupée est à
  0,207 (borne 0,19) : mince.
- Pas passés sur cette branche : `check_formation` (96 matchs, ~6 min ; couloirs en zone neutre 0,517 sur main, borne 0,51), `mesure_arcade` (au
  plus 3,5 buts par club ; 3,38 sur main, JP en veut 2 à 3), `mesure_fort_faible` (au moins 85 %), `check_cotes100`, `tout.mjs`,
  `check_mort`, `essai_glace_travail`, et un essai au doigt à 390 × 844.

## Les commandes

```powershell
node scripts/mesure_couverture.mjs                                    # 24 matchs, ~130 s, IA contre IA
$env:HUMAIN='patient'; node scripts/mesure_couverture.mjs             # ou jp, fonceur
$env:COTE='defense'; node scripts/mesure_couverture.mjs               # 20 contre 4, 48 matchs : prévoir plus de 200 s
$env:COTE='defense'; $env:VALS='18,10'; $env:POSTE='F'; node scripts/mesure_couverture.mjs   # le two-way ; POSTE=D pour les défenseurs
node scripts/check_physique.mjs                                       # ~200 s
```

`COUV_MATCHS` et `COUV_GRAINE` changent le nombre et les graines ; vider les variables entre deux lancers. L'avant se remesure en
copiant `js/` et `data/*.js(on)` de 4eab14d0 dans un dossier à part, avec `scripts/lib` et `mesure_couverture.mjs`.
`docs/mesures-couverture/` garde les résultats et les outils jetables (`outils/`) : `couv-diag.mjs <dossier> <matchs>` (où est chaque
défenseur, d'où viennent les buts ; `TRACE=1` imprime les positions), `couv-diag2.mjs` (ce qui se passe entre le tir et le but), `abl.mjs`
(l'ancienne attaque ou l'ancienne défense). Leur « Infinity » vient de tirs sans défenseur sur la glace : l'ignorer.

## Le découpage et la prochaine étape

- **4.355.0** : la couverture, le démarquage de base, le décrochage (il répare le cycle) et le harpon.
- **4.356.0** : le flair, le reste du répertoire, la cible de déviation.

1. Refusionner `origin/main`. Relancer `mesure_couverture` et chronométrer : si c'est lent, regarder `attribuer` (une recherche complète, refaite
   par chaque défenseur à chaque décision ; la faire une fois par club et par instant).
2. Remettre le cycle au-dessus de 1,5 et l'attaque moins étouffée, puis faire baisser l'essaim dans notre zone.
3. Mesurer les cotes (Défense, Jeu, two-way F et D), le harpon à 4, 10 et 20, et les vols du profil `jp`.
4. `check_formation` tôt, puis les autres garde-fous, `check_couverture`, l'image, les documents, la PR.
