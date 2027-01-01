# V50 — un passif par joueur, à la place des adjoints

Le devis des passifs du Rogue. Choisi par JP sur cartes le 31 déc. 2026. Codé en local ; rien n'est poussé sans son oui.

## 1. Ce que JP a dit

JP, 31 déc. 2026 : *Dans rogue, ajouter des passifs à chaque joueur* ; *Ça pourrait remplacer les adjoints genre* ; *Je dirais que caterogie de trait pourrait avoir une douzaine de passifs*. Sur carte : *Oui, choisis par sa vraie saison*. Puis : *soit créatif abev les passifs, pis tu peux même chercher les joueurs par années, ce que les gens disaient ou ce qu'ils ont fait, etc*.

## 2. Ce que le joueur ressent

« Roy vient de voler celui-là. » Le pic : la vraie histoire d'un joueur qui part au bon moment. Le jour ordinaire : quatre passifs par match, chacun avec un visage. On choisit un joueur un peu pour ce qu'il fait, pas seulement pour sa cote.

## 3. Les règles du jeu

1. Chaque joueur habillé a **un passif**. Il part tout seul au match à cartes, une fois par match, et un seul par club à chaque moment. Rien à toucher.
2. **Son badge** donne sa catégorie : seize, douze passifs chacune. **Sa vraie saison** choisit lequel : la stat où il est le plus haut parmi les siens.
3. **Une légende** (un trait) a le passif de son trait. **Un joueur qui a sa vraie histoire** cette saison-là porte celle-là.
4. Où ça se lit : la liste sous Alignement › Banc ; la fiche, avec la raison et la source ; pendant le match, sous ta carte et dans le sommaire ; au résultat, ceux qui ont marqué.
5. L'autre club a les siens, par la même règle.

## 4. Les chiffres

- Sa chance à chaque fois que son moment vient : `taux / fois`, 0,9 au plus. `taux` : 0,2 (Bronze), 0,25, ⅓, 0,4 (Platine), 0,5 (légende). `fois` : combien de fois ce moment vient par match (`MOMENTS`).
- Les tirs : un tir marque 12 fois sur 100, une passe 13, une échappée 21.
- Les tirs du club : ± 30 % pendant quatre minutes. Les jambes : 1,5 cran à son trio, 0,6 à tout le monde. Une légende : une fois et demie.

## 5. Les cas limites

- Un joueur puni ou blessé n'a pas son passif à ce moment-là. S'il n'a pas eu sa présence à temps, son moment reviendra.
- Un effet qui n'aurait rien à faire attend une autre fois.
- Une run commencée avant perd ses charges d'adjoint ; une pochette ouverte perd la sienne et garde ses autres cartes.

## 6. Ce qu'il touche

js/passifs.js et js/passifs-histoires.js (neufs), js/combat.js, js/run.js, js/collection.js, js/deck.js, js/run-scenes.js. Règle défaite : une pochette sur quatre donnait une charge d'adjoint. Aucune clé de sauvegarde ne bouge.

## 7. Ce qui part

- Les adjoints : `ADJOINTS`, `CHANCES_DU_BANC`, `P_CHARGE`, `chargesDuMatch`, `palierDeChance`, `JAMBES_PHYSIO`, `QUI_VOIT`, `ceintures`.
- Leurs cartes dans les pochettes, leur face, leur panneau sous le banc.

C'est un ajout, pas une refonte : le jeu gagne 2,5 fois plus de lignes qu'il n'en perd (192 passifs et 83 histoires écrits à la main). `check_refonte` ne s'y applique pas.

Reste : le lexique garde « adjoint » pour l'entraîneur adjoint.

## 8. Les réglages

`TAUX`, `TAUX_LEGENDE`, `FORCE_LEGENDE` (js/passifs.js), `PASSIF` (js/combat.js). Plage sûre : deux à six passifs par club et par match. Au-delà, ils couvrent les cartes du deck.

Mesuré, 864 soirs en paires : 4,1 passifs par club ; ton club marque 0,5 but de plus, l'autre 0,1 ; tu gagnes 74 % des matchs au lieu de 70.

## 9. Les critères d'acceptation

- [x] Seize catégories de douze, chaque passif sort, aucun ne domine sa catégorie, chaque histoire a sa source — `check_passifs`
- [x] Une vieille run perd ses charges sans rien perdre d'autre — `check_sauvegardes`
- [x] La saison reste dans ses bornes — `mesure_run`
- [ ] À juger par JP à l'essai : est-ce qu'on les remarque, et est-ce qu'on a envie de choisir un joueur pour le sien

## La suite : de vraies histoires (1er janv. 2027)

L'ordre de `passifDe` : l'histoire écrite à la main, puis la légende, puis la tendance de sa saison (data/histoires.json), puis sa catégorie. La tendance donne le nom et le moment, l'effet et la force restent ceux de son style. Jamais un seul but ni un seul match. Le journal : docs/journal/entrees/2027-01-01-de-vraies-histoires.md.
