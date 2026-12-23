# Le point de reprise

Ce que la prochaine session doit savoir avant de continuer. Tenu à la main : on le réécrit à la fin d'une grosse session, on ne l'allonge pas. État au **22 déc. 2026, soir**. Le détail est dans `docs/decisions.md` (les sections du 22 déc.), `LIVRAISON.md` et `docs/journal/entrees/`.

**Presque rien de ce qui suit n'a été joué à la main.** Ce sont des robots, des essais d'écran et des captures. JP essaie sur son Android ; ses impressions passent avant tout chiffre de robot.

## En ligne

Six lots le 22 déc., fusionnés en squash. Pour revenir en arrière, prendre la version d'avant.

| Lot | Version | Ce qu'il porte | `main` d'avant |
|---|---|---|---|
| 1, #697 | 4.332.0 | Sur glace : passes menées devant le receveur (#689), petit harpon (#692), feinte en échappée (#666), boutons déplaçables (#677), joueurs +25 % (#687), écussons (#682), dessin lisse (#683), images cuites (#685) | `d312fa9c` |
| 2, #701 | 4.337.0 | Un toucher = un trio (#695), boutons tenus (#698), « Essayer » la vibration (#699), encadrés télé (#696) ; Sur table : Éclair 24 tours et fil du tournoi (#655, #674, #691) ; cartes : saison sans copies (#693), main qui ne se bloque plus (#678) | `ec473de9` |
| 3, #703 | 4.338.0 | Lisse sans images refaites (#702), le choix rendu à la run 2 (#667), le CI mesure la bêta (#669) | `37b24ea9` |
| 4, #706 | 4.342.0 | Les cinq leçons (#657), le son du but prêt d'avance (#705), deux juges (#704) | `36be319f` |
| 5, #709 | 4.345.0 | La carte du but sans portrait manquant (#708), `essai_820` (#707) | `d6bc3bea` |
| 6, #712 | 4.348.0 | Moins de hors-jeu sur tes passes d'entrée (#710), la page des règles raccourcie et `essai_finir` (#711) | `dafb7f19` |

**Le CI de `main` après le lot 6** : run `51221082350`, à relire en premier. `rogue-beta` y est rouge exprès.

## Les PR ouvertes

- **#686**, brouillon, `attends-moi` : les vrais chandails en Lisse. JP choisit : les garder (recommandé) ou les retoucher.
- **#670**, `attends-moi` : le chapeau à quatre buts, le jeu blanc à trente arrêts. Attend la bascule de la bêta (V40).
- **#700**, `attends-moi` : le bâton qui va chercher la rondelle. **Arrêté.** Le geste se voit une prise de loin sur cinq, et le bâton rétrécit au quart de sa longueur. Pour y revenir, il faut de nouvelles images du bras tendu.
- **#589**, brouillon : la maquette des menus. À fermer après comparaison avec la V41.
- **#577**, brouillon : le devis du fil du tournoi. Son code est en ligne (#655) ; à fermer s'il n'y reste rien.

## Les branches sans PR

- `claude/glace-cotes-attaque` (`7bb68024`) : le Tir et le Jeu lus par l'IA en attaque. Reste la mesure sur main (`CAS=ia`, puis `MODES=synth SYNTH_CLES=tir,jeu`), puis la PR.
- `claude/glace-premiers-gestes` (`ca0fc4c9`) : trois gestes dessinés au premier match. #657 et #677 sont entrées, elle peut repartir.
- `claude/comptoir` (`2648d5fe`) : le comptoir V42. Ni mesuré, ni essayé.
- `claude/interfaces-simples` (`6f031448`) : les planches V41. Aucun code avant l'accord de JP.
- `claude/glace-profil-jp` (`a807e764`) : le robot qui imite JP. À recaler sur de vrais sommaires.
- `claude/essai-nom-changer-provoque` (`e4886591`) : une retouche de l'essai des noms, mise de côté.

## Les questions qui attendent JP

1. **La vibration** : il n'en a jamais senti. Que dit « Essayer », téléphone hors du mode silencieux ? Quel téléphone, quel navigateur ?
2. **Les chandails en Lisse** : les vrais, ou retouchés (#686) ?
3. **Les menus V41** : ça convient, ou c'est trop changé ?
4. **Le petit harpon** : dans les deux façons de jouer (fait), ou à une main seulement ?
5. **Les passes ratées en zone** : hors-jeu, interception ou réception ? Quels touchers se perdent ?
6. **Deux ou trois captures de sommaires**, et la permission de garder un résumé de ses matchs sur son téléphone.
7. **Les noms sur la glace** : lisibles, ou dérangeants ?
8. **Les nouveaux modes de Sur glace** (tirs de barrage, série 4 de 7, saison courte) : l'écran attend son avis sur les planches.
9. **Moins pressé** : pas de choix de trio à une main ; la feinte à 28 % en tir de barrage ; les cotes sur 20 ou sur 100 ; la première run qui saute « Le départ » ; le gardien et l'arbitre en Lisse.

## Les choix faits à sa place, et comment les changer

JP : « Pour cette fois, choisis à ma place ».

- **Le petit harpon** part seul au plus une fois aux 2 s, jamais sur une feinte.
- **Les encadrés télé** : le réglage « Encadrés », dans Commandes, les ferme.
- **Les boutons tenus** : un bouton gardé pendant un changement de joueur ou un arrêt attend d'être relâché. Une passe gardée pendant une mise en jeu gagnée ne part donc pas.
- **Les joueurs +25 %**, au dessin seulement : `GROSSEUR`, js/sur-glace.js.
- **Pixels reste d'office**, Lisse est au choix.
- **L'aimant de la rondelle** retiré : il déviait de 1 cm et ne se sentait pas.
- **Un tournoi commencé avant le fil** se finit avec ses anciennes règles.
- **Le comptoir**, pas en ligne : un achat, à 14 jetons, ou 20 pour chasser une maudite.

## Les points ouverts

- **En cours, demandes de JP du 22 déc. au soir** (branche `glace-tirs`, puis une PR à part) : plus de façons de marquer, moins de tirs hors du filet, bas ou haut au choix ; la taille des joueurs dessinée selon `hgt` et `wgt`.
- **Les mises en jeu au doigt** : sur le sommaire d'un vrai match de JP, 1 gagnée contre 12 (s'il jouait Tampa Bay). Cause à trouver.
- **`essai_glace_encadres`** : « le gros encadré, une main » a rougi une fois puis passé, sans changement.
- **Après une fusion de lots, lancer `tout.mjs`** : une ligne en double l'a empêché de démarrer du lot 4 au lot 6.
- **Tes passes en zone offensive** : la plainte de JP n'est pas réglée. Dans la dernière série de robots (72 matchs), environ 39 % des passes d'entrée réussissent. #710 passe sous la borne de hors-jeu de justesse (0,089 pour 0,09) et tente moins de passes (1,35 entrée réussie par match, 1,63 avant ; dans le bruit). Si JP trouve ses entrées pires, retirer #710.
- **La bêta du Rogue, bornes inchangées** : le chapeau dans 92 % des runs (85 % au plus) ; « ça explose » à 8,2 % (15 à 35 %), descendu de 14,8 % avec #678, accepté pour débloquer la main. À remonter. `rogue-beta` est rouge exprès et ne bloque rien.
- **La référence des Coupes** (8,8 sur 64) date d'avant #693 et #678 : à refaire à 256 graines, un seul fil, en annonçant la durée à JP.
- **`essai_vibration`** a rougi une fois sur la mise en échec, cause inconnue.
- **`essai_glace_nom`** : un nom manqué reste inexpliqué ; il peut rougir au CI.
- **Le son du but en plein match** : il a été mesuré sur PC, jamais écouté sur un téléphone.
- **Jamais essayés au complet** : une run du Rogue, un tournoi Sur table, le clavier et la manette avec le nouveau choix de trio.

## La suite, dans l'ordre

1. Les bogues que JP rapporte, en vrac.
2. La vibration, selon ce que dit « Essayer ».
3. Ses réponses : chandails, menus, modes.
4. Les gestes du premier match, puis les cotes en attaque.
5. L'équilibre du Rogue : la référence à 256 graines, « ça explose », le comptoir, puis la bascule V40 (`docs/refonte-v40-bascule.md`).

## La méthode qui a marché

- **Par gros lots.** JP : « Slack les tests, met en place », « on debuggera apres ». Un intégrateur part d'une branche neuve depuis `main`, fusionne les PR prêtes, passe les juges de base et un essai à l'écran, puis `gh pr merge --squash` sans attendre le CI. Une branche qui résiste sort du lot. Les cinq premiers lots sont entrés en 2 h 16, contre des heures une PR à la fois.
- **Après la fusion**, annuler les « Vérifier » des branches entrées : ils retardent la mise en ligne. Garder celui de `main` et corriger ce qu'il trouve.
- **Un rouge en cache d'autres** : une étape qui échoue arrête les suivantes. Relire le CI après chaque correction.
- **Une borne ne se desserre jamais avant JP.** Un gain de robot qui va contre sa plainte ne se met pas en ligne.
- **Le PC de JP** : un processus lourd à la fois, en `BelowNormal`, avec une limite de temps. Une capture est restée bloquée 1 h 30 sans que personne la voie. Arrêter par PID seulement. S'il écrit « pause », tout arrêter.
- **JP lit sur son téléphone** : captures à 390 × 844, liens GitHub, jamais un fichier local. Lui écrire dès qu'un lot est jouable, avec quoi essayer et ce qui n'a pas été vérifié.
- **Une planche se regarde avant de se croire** : celle du bâton ne montrait pas le geste.
- **Le navigateur** : Playwright depuis `C:\c\footy\node_modules` (`NODE_PATH`), un port libre de 8800 à 8999. Ne pas fouiller les disques.
- **NHL 94** : le feeling, jamais ses sprites, son code ni sa musique. La ROM et ses extraits restent hors de git.
