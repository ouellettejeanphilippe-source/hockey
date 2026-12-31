# V49 — le petit deck : six cartes, une idée

Le devis des cartes du match du Rogue · bêta, ramenées à un petit deck. Maquette choisie par JP le 30 déc. 2026 (la 1). Codé en local ; rien n'est poussé sans son oui.

## 1. Ce que JP a dit

JP, 30 déc. 2026, devant le plan à douze situations : *c'est trop d'options et de choix là, simplifier le système, vois le comme comment le petit deck de Marvel Snap force à avoir une stratégie pour vrai*. Le même soir, sur maquettes : *Six cartes, une idée*.

La cause, mesurée (360 matchs par version) : chaque case du plan se remplissait à part, donc rien ne se refusait. Douze cases : 18,6 cartes parties par match, 72 % de victoires ; six cartes choisies : 11,6 et 64 % ; aucune : 44 %.

## 2. Ce que le joueur ressent

« Ce soir, on les use. » Le pic : la troisième période, quand l'idée a grandi et que l'autre club ne suit plus. Le jour ordinaire : le deck d'hier est encore là, un toucher et le match part. La boucle nourrie : la saison, chaque pochette donne une carte neuve qui peut changer d'idée.

## 3. Les règles du jeu

1. **Un deck** : une idée et six cartes différentes. Il reste d'un match à l'autre (`R.deck`), et chaque idée se souvient de ses six pendant que l'écran est ouvert.
2. **Quatre idées**, une couleur chacune. Une carte de la couleur qui part nourrit l'idée ; une carte d'une autre couleur joue quand même, mais ne la nourrit pas.
   - **L'usure** (rouge) : tout leur club perd des jambes, pour la soirée ; tes tirs montent en deuxième, au complet en troisième.
   - **La trappe** (bleue) : leurs tirs baissent pour le reste du match, deux fois plus quand tu mènes.
   - **Le feu** (dorée) : chaque chance ratée rend la suivante plus dangereuse ; un but remet à zéro.
   - **Le souffle** (verte) : ton club reprend des jambes et pousse cinq minutes.
3. **Une carte part** chaque fois que sa situation vient. Les douze situations du 30 déc. restent, dans le moteur : la carte dit les siennes en trois mots. De deux cartes qui servent, la moins jouée part.
4. **Ce que tu laisses aller** : une situation sans carte passe, sans rien. L'écran les nomme sous le deck. C'est le renoncement qui fait la stratégie.
5. **Changer une carte** : toucher une place ouvre tes autres cartes, celles de la couleur de l'idée d'abord. Un toucher la prend, rien à confirmer. Toucher un visage donne la carte à ce joueur.
6. **Changer d'idée** refait six cartes d'office ; revenir à la première retrouve les siennes.
7. **L'adversaire** a une idée lue sur sa vraie saison (`ideeDuClub`) et ses six cartes. Son idée se lit toujours ; ses cartes, si quelqu'un les a vues (Le vidéo, L'éclaireur, un entraîneur, un club déjà affronté, « Les chiffres »).
8. **Une maudite** prend une place du deck, la dernière d'abord.
9. **Une seule de la même carte.** Le lot de départ a quinze cartes différentes ; une pochette n'offre que des cartes que la run n'a pas, tant qu'il en reste.
10. **Une séquence à la fois**, sur une ligne sous le deck.
11. **Pendant le match** : la carte qui part, l'idée et ce qu'elle donne à cette seconde, six pastilles. Rien à toucher.

## 4. Les chiffres

- L'usure : `n × 0,10 × p` de tirs en plus, `n` les cartes rouges parties, `p` = 0 en première, ½ en deuxième, 1 ensuite. Trois cartes en troisième : +30 %. Chaque carte prend 4 jambes sur 100 à leurs patineurs.
- La trappe : leurs tirs × 0,93 par carte bleue, × 0,86 si tu mènes. Quatre cartes à égalité : 0,75.
- Le feu : la chance × (1 + 0,15 × ratées). Trois ratées : × 1,45.
- Le souffle : +5 jambes et tes tirs × 1,25 pendant cinq minutes.
- Le deck d'office (`deckDOffice`) : la couverture maximale, résolue gloutonne ; à chaque tour, la carte qui ajoute le plus de buts, une carte de la couleur comptée 0,15 but de plus par départ.

Mesures : voir la partie 8.

## 5. Les cas limites

- Une carte brisée ou un joueur parti : la place se remplit d'office, le meilleur porteur prend la carte.
- Moins de six cartes : une place vide se montre, « Choisir une carte ».
- Une run commencée avant : son plan s'en va, ses cartes restent (une de chaque), son deck part d'office. Un match laissé en route se rejoue — `check_sauvegardes`.
- Les séries : pareil. Le clavier et la manette : chaque place, idée et carte est un bouton. Hors ligne : `js/deck.js` est à `sw.js`.

## 6. Ce qu'il touche

`js/combat.js`, `js/deck.js`, `js/run.js`, `js/run-jeu.js`, `js/run-scenes.js`, `js/collection.js`, `js/match-cartes.js`, `js/direct.js`, `js/game.js`, `index.html`, `sw.js`, `style.css`. Aucune clé de sauvegarde ne change.

Règles défaites, avec le choix de JP : le plan à douze moments (V43 et 30 déc.), la carte de base qui bouche un trou, « deux au plus de la même », le bouton « Prendre » (le toucher prend ; un glissement ne prend toujours rien).

## 7. Ce qui part

- `MOMENTS_DU_PLAN`, `momentDuPlan`, `vaAuMoment`, `rangDuMoment` : remplacés par les situations du moteur et la couleur.
- `CARTE_DU_MOMENT`, `BASES_CHOISIES` : une situation sans carte passe.
- `planDOffice`, `poserAuPlan`, `completerLePlan` : le deck d'office bâtit six cartes ensemble.
- `momentsMaudits`, `porteursAuPlan`, `leurCarte`, `PLAN_PARTAGE` : le deck a ses places.
- `js/plan.js`, `planHtml`, `choixHtml`, `gestesDuPlan`, `suivreLePlan` : l'écran est neuf (le deck).
- `pm-plan`, `pm-rang`, `pm-quand`, `pm-prise`, `pm-vide`, `pm-sequence` : ses classes.

Ce qui reste, et pourquoi :

- les cartes et ce qu'elles font : JP les veut telles quelles, et elles ont été auditées le 30 déc. ;
- les douze situations, dans le moteur : JP les a demandées le même jour ; elles ne sont plus une liste à remplir ;
- le joueur nommé et la séquence : ses choix du 28 déc. ;
- la feuille du téléphone et la carte en grand du direct : elles marchent, une seule carte à lire.

## 8. Les réglages

| Constante | Valeur | Plage sûre | Au-delà |
|---|---|---|---|
| `IDEE.SUIVENT` | 0,10 | 0,08 à 0,12 | l'usure traîne ou gagne seule |
| `IDEE.TRAPPE` | 0,07 | 0,06 à 0,08 | les matchs s'éteignent |
| `IDEE.FEU` | 0,15 | 0,10 à 0,20 | trop de tours du chapeau |
| `IDEE.POUSSE` | 1,25 | 1,2 à 1,3 | le souffle gagne toujours |

Mesuré le 31 déc. 2026, réglages finaux :

- les quatre idées, 128 soirs chacune, toutes les cartes du soir : 78 à 80 % de victoires, de 2,30 à 2,66 buts attendus de plus ; chacune perd 0,3 à 1,4 but attendu si ses six cartes sont d'une autre couleur (`CARTES=soir mesure_deck`) ;
- la saison, 128 runs du malin : 121,4 points, 23 Coupes (11,5 sur 64, cible 4 à 12), 19 % explosent. La version en ligne, 64 runs : 118,8 points, 4 Coupes ;
- le juge des galons reste rouge, comme en ligne (le chapeau : 98 à 100 %) ; `grandMatch` passe de 83 à 95 %, au-dessus de sa borne de 85. La borne ne bouge pas : c'est à JP.

## 9. Les critères d'acceptation

- [x] Six cartes, une idée, chez les deux clubs ; l'idée ne grandit que de sa couleur ; le reste passe — `check_deck`
- [x] Le deck se règle au doigt et à la souris, rien ne dépasse, un glissement ne prend rien — `essai_deck`
- [x] Une vieille run garde ses cartes et ses clés — `check_sauvegardes`
- [x] Chaque idée vaut mieux avec ses cartes qu'avec celles d'une autre couleur — `mesure_deck`
- [x] La saison reste dans sa cible — `BETA=1 mesure_run`
- [x] Pas une couche de peinture — `check_refonte`
- [ ] À juger par JP à l'essai : est-ce qu'il choisit une stratégie, et la voit marcher ?

## Les tranches

Une seule : l'écran, le moteur et la sauvegarde changent ensemble.
