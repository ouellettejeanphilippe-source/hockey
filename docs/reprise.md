# Le point de reprise

Ce que la prochaine session doit savoir avant de continuer. Tenu à la main : on le réécrit à la fin d'une grosse session, on ne l'allonge pas. État au **29 déc. 2026** pour le Rogue. Le détail est dans `docs/decisions.md`, `LIVRAISON.md` et `docs/journal/entrees/`.

**Presque rien de ce qui suit n'a été joué à la main.** Ce sont des robots, des essais d'écran et des captures. JP essaie sur son Android ; ses impressions passent avant tout chiffre de robot.

## Rogue sur PC, tablette et téléphone au 29 déc. 2026

La [première phase](refonte-rogue-pc.md) couvre le départ, le repêchage, Ce soir, les cinq onglets, le marché, les signatures, le plan de la bêta, les résultats et les archives, les séries et le Club. JP a choisi les maquettes PC et tablette, puis la navigation tactile jusqu’aux départs. Il a confié les derniers choix de cette phase à l’agent. Garder l’ardoise de Ce soir et comparer les valeurs qui changent.

Dans la bêta, une idée, six cartes et la séquence se préparent avant le match (docs/refonte-v49-petit-deck.md), depuis Ce soir ou Alignement › Cartes (#823). Au Club, JP a choisi *A puis B* pour Contrôle : les neuf améliorations puis le remplacement, à essayer avec quatre cases pleines. Pour Variété, *C · Tableau et tirage* : comparer les huit règles et les cartes qui changent avant d’ouvrir Le Doc. Depuis la fin, on voit un exemple. Pour Ton club, *B · Les deux ensemble* : essayer les Bûcherons en vert et crème, prendre seulement l’écusson puis revenir aux Harfangs sans repayer.

Au Palmarès, *B · Tableau et fiche* : à 1 127 médailles à vie et la finale jouée, il manque 73 médailles pour Dynastie. Ouvrir le cran 2 puis revenir au départ : le cran choisi doit avoir tenu. Au départ, *A · Ensemble* : choisir la victoire à trois points, l’avance et le cran 2 dans la bêta. Les 81,5 M$ passent à 78,5 M$ et les 40 jetons à 80. Refaire le tirage et reprendre la run gardent les choix.

Masse et Ligue : JP a choisi la fiche à droite dès 700 px, l’aperçu au bas au téléphone. Au match 18 contre Vegas, choisir Bourque, ouvrir Remplacements (5 312 500 $ disponibles), tourner le téléphone dans Détail et revenir au même contrat. À la Ligue, comparer Vegas, relire le match 8, puis vérifier les 82 rencontres. Les essais tactiles ici sont ceux de Chromium.

Alignement : JP a choisi *A · Garder les lignes*. Essayer Hossa avec Marchment : trois accords gagnés, cinq duos modifiés. Vérifier « Comparer », les deux points de Hossa aux Deux sens, trier l’Effectif, puis « Échanger » et « Défaire ». Les chiffres et le duo suivent les deux vues et la rotation. Au téléphone couché à 690 × 320, les cinq onglets du rail tiennent maintenant à l’écran.

Résultat : JP a choisi *A · Match*, *A · Avec les onglets* pour « Continuer » et *A · Étoiles à gauche* pour les archives sur tablette. Au match 28 perdu 3 à 1 à Boston, vérifier les trois étoiles, les quatre buts et la manchette à 390 × 844, les 36 patineurs dans Feuille et les 36 arrêts de Marco Baron dans Chiffres. Rouvrir le premier match depuis Mon club, puis la carte de Darcy Tucker, déjà parti. Sur tablette, les gardiens de ce match restent avec les étoiles.

Marché : JP a choisi *A · Ensemble*. Au premier quart à 64 jetons, comparer La ligne bleue et La muraille. Klingberg passe devant Kempny avec La ligne bleue (7,5 → 8, trois tirs de plus par match). Choisir un joueur loin dans la liste, ouvrir « Ton banc » et revenir au même nom. Banc plein, « Qui sort ? » ouvre les cinq cases. À vérifier sur Android : les trois cartes, les six premiers noms et les deux achats séparés au bas.

Signatures : JP a choisi *A · Les départs*. À 390 × 844, après le 5-4 contre les Blues, toucher Reeds puis Winchester, Dubinsky et Gourde. Il manque 25 000 $ pour le premier et il reste 150 000 $ et 200 000 $ pour les deux autres. Essayer « Comparer », puis « Voir l’échange », changer de départ et revenir. Dans une pochette mixte, garder une carte avant la signature et la laisser après.

Pour l’essai sur Android : chercher un nom dans l’Album avec le clavier ouvert, consulter les gravures et tourner l’écran. En deuxième ronde, rouvrir le match qui a donné la première, puis « Ta série ». Au titre, vérifier la rondelle dans l’onglet et sur l’écran d’accueil. Les captures et les gestes tactiles ont été faits dans Chromium.

## Sur glace au 26 déc. 2026

Pause → Commandes → Dessin des joueurs : Nouveau garde ses cinq postures et ses proportions. La foulée suit les temps de Lisse, avec 24 images par cycle et quatre hauteurs du bâton. À essayer au téléphone : le retour en glisse et la lecture de la palette de dos. Trois angles de la planche sont encore en miroir ; la prise peut changer de côté quand le joueur tourne. Les gestes spécialisés utilisent Pixels.

La PR 761 : la rondelle qui se croit (`check_naturel`), neuf zones de tir, les échecs, la pression, l'arrêt de jeu et ses officiels (`check_officiels`), deux caméras en relief (js/glace-scene.js). Les alignements du premier arrêt, toute l'équipe, prennent jusqu'à 44 % d'un petit écran : JP l'a accepté sur carte. **Attendu, l'essai de JP** : la fluidité des deux caméras sur son téléphone, les échecs, la pression. **Reste** : le corps des joueurs (son propre fil), l'OV et la PR 719 à remesurer sur ce jeu (200 matchs et plus par case), le harpon à Défense 4, 10 et 20.

## Pour relancer : les chantiers arrêtés en route

JP a demandé le 23 déc. de sauvegarder les agents pour les relancer plus tard. Chaque branche porte son code et sa propre note de reprise, écrite pour quelqu'un qui n'a pas vu la conversation. **Un seul processus lourd à la fois** sur le PC de JP.

| Ordre | Chantier | Branche (et worktree) | Note, sur la branche |
|---|---|---|---|
| 1 | La mise en jeu : le cercle qui se referme (4.358.0, #723) — **finie le 23 déc., en PR** | `claude/project-thread-w16zd6` (elle reprend `claude/glace-mej-cercle`) | l'entrée de journal `2026-12-23-sur-glace-le-cercle-a-l-ecran.md` |
| 2 | La couverture, le démarquage, le harpon (4.360.0) — **livrée le 24 déc.** ; restent les autres courses (le flair) et la déviation | `claude/project-thread-w16zd6` | l'entrée de journal `2026-12-24-sur-glace-la-couverture.md` |
| 3 | L'OV, remesuré une seule fois après les deux premiers | #719, `claude/glace-profils-defense` (`glace-defense`) | le commentaire de la PR |

1. **La mise en jeu** : finie depuis le nuage le 23 déc. (JP : « Go »), le jeu tel que laissé à `27364d03`, aucun réglage touché. `tout.mjs` en entier (71 scripts), `check_mort`, `essai_mej_cercle` (12 vérifications, son robot réparé), `essai_glace_travail` et `essai_glace_doigt` verts. À 240 mises en jeu par case, centres égaux : pile 70 % gagnées, 0,15 s de retard 58 %, sans appui 38 %. **À JP** : l'anneau part petit (26 px de rayon à 390 px de large) et du même jaune que l'arc du souffle sous ton centre, presque du même rayon ; s'il se lit mal au téléphone, sa taille (`CERCLE_MEJ.depart`) ou sa couleur se changent, c'est à lui de le dire.
2. **La couverture** : livrée. Trois défenseurs ou plus sur la rondelle chez eux 11,6 → 5,1 %, un homme laissé seul 59 → 44 %. **Reste** : le harpon mesuré à Défense 4, 10 et 20 ; si la Défense rapporte (l'OV) ; le flair, les autres courses, la déviation. `check_couverture` la juge (24 déc. ; avec les vraies positions, un homme laissé seul environ 34 %).

   Les demandes de JP du 23 déc., mot pour mot :
   - « la défensive, tout le monde chase la puck au lieu de spread entre els joueurs, intégrer les joueurs adverses aussi dans le positionnement, l'équipe en défense tente de couvrir vers les joueurs, ceux en attaque tentent de se démarquer et la côte off et def influence si ça réussis »
   - « Faut avantager que les joueurs avec flair offensif vont se démarquer derrière le but, devant le défendeur, ou diminuer les interceptions des passes à travers »
   - « Plusieurs façons de se démarquer ou mettre en cible de déviation »
   - « Aussi, qualité du poke check selon la stat defensive »
   - « Ça va aussi aider l'utilité des two way et checker qui ont cote def bonne et monter leur ov »

   À surveiller : les passes de JP en zone offensive ne doivent pas être étouffées, il doit pouvoir voler une dizaine de rondelles par match, et la borne reste à 3,5 buts par club.
3. **L'OV** : ne pas monter les poids à la main. Si la Défense ne rapporte toujours rien, corriger le jeu. Detroit 1993-94 contre Montréal était à 4 pour une borne de −3 à 3 : si c'est encore rouge, JP tranche. Lui montrer des two-way et des checkers avant et après.

## En ligne : 4.353.0

Le CI de `main` sur `4eab14d0` est vert partout, sauf `rogue-beta`, rouge exprès. Pour revenir en arrière, prendre le commit d'avant :

| Avant | `main` |
|---|---|
| les joueurs différents, le sniper (4.353.0, #718) | `151f0722` |
| la taille des joueurs | `d8df1257` |
| le patin | `569c4a9b` |
| les façons de tirer | `2c1731cc` |

Points ouverts de la 4.353.0 : la réception d'un 15 sort sous celle d'un 10 ; un écran recule à Tir 20 ; le revers de loin d'un 4 ; personne n'a joué le sniper à la main.

## Les PR ouvertes

Ménage du 31 déc. 2026, demandé par JP. Fermées, leurs branches gardées : **#719** (l'OV, à remesurer sur le jeu d'aujourd'hui), **#686** (les chandails par saison sont en ligne depuis #797), **#700** (le bâton, arrêté), **#589** et **#577** (en ligne : les menus, et le fil du tournoi par #701), **#670** (le jeu blanc à 30 arrêts est en ligne ; le chapeau à quatre buts, choisi par JP le 22 déc., est fait avec un seul Rogue, le 31 déc.). **#871** et **#876** (les cadres de cartes par décennie) : fermées par JP, sur carte.

## Les branches sans PR

- `claude/glace-cotes-attaque` (`7bb68024`) : le Tir et le Jeu lus par l'IA en attaque. À comparer avec la couverture avant de la reprendre.
- `claude/glace-premiers-gestes` (`ca0fc4c9`) : trois gestes dessinés au premier match. Elle peut repartir.
- `claude/comptoir` (`2648d5fe`) : le comptoir V42. Ni livré, ni essayé à l'écran.
- `claude/interfaces-simples` (`6f031448`) : les planches V41. Aucun code avant l'accord de JP.
- `claude/glace-profil-jp` (`a807e764`) : le robot qui imite JP. À recaler sur de vrais sommaires.
- `claude/essai-nom-changer-provoque` (`e4886591`) : une retouche de l'essai des noms, mise de côté.

## Les questions qui attendent JP

1. **La vibration** : il n'en a jamais senti. Que dit « Essayer », téléphone hors du mode silencieux ? Quel téléphone, quel navigateur ?
2. **Le patin** : trop glissant, correct ou trop sec ? Des saccades, en Pixels ou en Lisse ?
3. **Les tirs** : quelle façon de marquer marche encore trop ?
4. **L'OV** : celui des joueurs qu'il connaît lui semble-t-il sensé (Savard, Hathaway) ?
5. Les chandails en Lisse : réglé, en ligne depuis #797.
6. **Les menus V41** : ça convient, ou c'est trop changé ?
7. **Le petit harpon** : dans les deux façons de jouer (fait), ou à une main seulement ?
8. **Les passes ratées en zone** : hors-jeu, coupées ou manquées ?
9. **Une ou deux autres captures de sommaires** (jouait-il Tampa Bay sur la première ?), et la permission de garder un résumé de ses matchs sur son téléphone.
10. **Les noms sur la glace** : lisibles, ou dérangeants ?
11. **Les nouveaux modes de Sur glace** (tirs de barrage, série 4 de 7, saison courte) : l'écran attend son avis sur les planches.

## Les choix faits à sa place, et comment les changer

JP : « Pour cette fois, choisis à ma place ». La liste entière est dans `docs/decisions.md`.

- **Le cercle de la mise en jeu** : JP a choisi le cercle ; les chiffres (`MEJ`, js/physique.js) sont ceux de l'assistant.
- **Le flair offensif est la cote Jeu** : choix de l'assistant, pour la couverture.
- **Le petit harpon** part seul au plus une fois aux 2 s, jamais sur une feinte.
- **Les encadrés télé** : le réglage « Encadrés », dans Commandes, les ferme.
- **Les boutons tenus** : un bouton gardé pendant un changement de joueur ou un arrêt attend d'être relâché.
- **Les joueurs +25 %** (`GROSSEUR`) et l'écart de taille doublé (`GABARIT`), au dessin seulement.
- **Lisse est d'office** depuis le 23 déc. 2026 (JP, sur carte : « Lisse d'office, tout au complet »), Pixels reste au choix ; JP veut les animations dans les deux.
- **Le comptoir**, pas en ligne : un achat, à 14 jetons, ou 20 pour chasser une maudite.

## Les points ouverts

- **Les passes de JP en zone offensive** : sa plainte n'est pas réglée. S'il trouve ses entrées pires, retirer #710.
- **Une cote se mesure sur des graines neuves** : à 40 à 64 matchs, la même cote varie de plus d'un but d'un jeu de graines à l'autre.
- **`check_formation`** se juge sur 96 matchs (environ 6 minutes), borne 0,51 inchangée : choix de JP. Les couloirs y passent de justesse (0,517).
- **`essai_glace_travail`** n'est pas dans `tout.mjs` : le jouer avant chaque PR de Sur glace.
- **Le Rogue à cartes, le seul depuis le 31 déc. 2026** : la référence des Coupes et de « ça explose » est à refaire à 256 graines (`GRAINES=256 GRAINE0=4000 mesure_run`) ; l'ancien Rogue part du code à la date que JP fixe (docs/refonte-v40-bascule.md, tranche 3).
- **Peuvent rougir sans cause connue** : `essai_vibration` (la mise en échec), `essai_glace_nom` (un nom manqué), `essai_glace_encadres` (une fois).
- **Jamais essayés au complet** : une run du Rogue, un tournoi Sur table, le clavier et la manette avec le choix de trio.

## La suite, dans l'ordre

1. Les bogues que JP rapporte.
2. Les trois chantiers du haut.
3. Les gestes du premier match.
4. L'équilibre du Rogue (256 graines, « ça explose », le comptoir), puis la bascule V40 (`docs/refonte-v40-bascule.md`).

## La méthode qui a marché

- **Agile.** JP : « Arrête de faire trop de tests, integre », « on debuggera apres ». Une branche neuve depuis `main`, les contrôles rapides, `tout.mjs`, un essai au doigt court, puis `gh pr merge --squash` sans attendre le CI. Annuler ensuite les « Vérifier » de la branche entrée, garder celui de `main` et le lire.
- **Une borne ne se desserre jamais avant JP.** Un gain de robot qui va contre sa plainte ne se met pas en ligne.
- **Le PC de JP** : un processus lourd à la fois, en `BelowNormal`, avec une limite de temps, arrêté par son PID seulement. S'il écrit « pause », tout arrêter.
- **JP lit sur son téléphone** : captures à 390 × 844, liens GitHub, jamais un fichier local. Lui écrire dès qu'un lot est jouable, avec quoi essayer et ce qui n'a pas été vérifié.
- **Le navigateur** : Playwright depuis `C:\c\footy\node_modules` (`NODE_PATH`), un port libre de 8800 à 8999. Ne pas fouiller les disques.
- **NHL 94** : le feeling, jamais ses sprites, son code ni sa musique. La ROM et ses extraits restent hors de git.
