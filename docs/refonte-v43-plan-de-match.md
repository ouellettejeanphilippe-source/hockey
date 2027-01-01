# V43 — le plan de match : tes cartes se posent avant, et partent toutes seules

Le devis du match à cartes du Rogue · bêta refait autour d'un plan. Maquette choisie par JP le 28 déc. 2026 (la 1, « un plan de match »). Codé en local le 28 déc. ; rien n'est poussé sans le oui de JP.

## 1. Ce que JP a dit

JP, 28 déc. 2026 : *C'est un gros changement, mais je pense que le card game, ça devrait être de build des cartes ou sélectionner les « cartes du match » en amont, car c'est pas compréhensible pour le joueur in the game*. La même journée : *je trouve le card game dans les matchs confondant* ; *la page des cartes pour match, trop de cartes et pas assez clair la gestion*. Sur trois maquettes, il choisit la 1.

Mesuré le même jour (120 matchs de la bêta, robot malin, graines 7, 11, 13, 17) : 8,8 arrêts par match, 9,4 options à lire par arrêt, 11,7 cartes jouées par match.

Ce choix renverse, exprès, ce qu'il avait tranché les 14 et 15 déc. : *tout se pige*, la main gardée, le budget par arrêt.

## 2. Ce que le joueur ressent

« J'ai un plan, et je le vois marcher. » Le pic : l'avantage numérique arrive, ta carte sort toute seule, Lucic marque devant le filet. Le jour ordinaire : le plan d'hier est encore là, un toucher et le match part. La boucle nourrie : la saison, le plan se remplit de meilleures cartes à mesure que ton club s'améliore.

## 3. Les règles du jeu

> **30 déc. 2026** : les moments sont maintenant douze vraies situations (Tu mènes, Tu tires de l'arrière, C'est égal, Ils te dominent, Plus un tir, Leur gros trio, En avantage, En désavantage, Mise en jeu, Une bataille, Un coup dur, Fin serrée), et l'effet d'une carte suit les cotes. La règle 2 ci-dessous est d'avant : docs/decisions.md.

1. **Le plan** est une liste de moments ; chaque moment tient une carte. Il reste d'un match à l'autre.
2. **Dix moments, tous ouverts dès le premier match** (JP, 28 déc., sur carte : « Les 10 moments tout de suite ») : la 1re, la 2e et la 3e période (à la mise en jeu), En avantage, En désavantage, Tu marques, Ils marquent, Mise en jeu (près d'un filet), Ça brasse, Fin serrée (les cinq dernières minutes, la dernière minute et la prolongation).
3. **Poser une carte** : toucher un moment ouvre les cartes que tu as pour ce moment, la meilleure pour ton club en premier ; en toucher une la pose. Chaque carte dit qui la joue et un seul chiffre.
4. **Jamais de trou** : un moment sans carte à toi joue la carte de base de ce moment (`CARTE_DU_MOMENT`), dite « de base ». À « Ça brasse », c'est Bousculer : Le policier demande un badge que tout un club peut ne pas avoir.
5. **Pendant le match**, rien ne s'arrête : à son moment, la carte se montre sous la glace, avec son joueur, puis son sort (But, Arrêt, Pas partie, ou les tirs pendant sa durée). Une rangée de pastilles dit où en est le plan.
6. **Une carte rejoue** chaque fois que son moment revient, sauf celles « une fois par match ». Une condition pas remplie : la carte ne part pas, et la pastille dit pourquoi.
7. **L'adversaire a un plan aussi**, bâti de son paquet par la même règle. Les rencontres (une chance contre un tir bloqué…) restent.
8. **Les adjoints** (vidéo, préparateur…) partent seuls quand leur situation arrive, tant qu'il leur reste une charge.
9. **Toutes tes cartes servent** : plus de paquet de vingt à tenir. Une carte gardée d'une pochette s'offre au moment où elle va.

### Qui joue la carte

JP, 28 déc. 2026 : *Pour le joueur choisi, je dirais que ça peut être un moyen de privilégier un joueur, mais est-ce qu'il devrait pas avoir cartes pour un match et ceux de séquences et cie aussi ?* Chaque carte arrive avec son meilleur porteur ; toucher son nom en nomme un autre parmi ceux qui peuvent la jouer. Son trio ou sa paire saute avec lui, et c'est lui qui a la chance. Le chiffre se refait sur lui : privilégier un gars moins fort se voit, et se paie. Blessé ou parti, la carte revient au meilleur.

### Les séquences (JP, 28 déc., sur carte : « Oui, une séquence à la fois »)

Une place à part sous les dix moments : un gars, un trio ou un gardien part en feu quelques matchs, puis refroidit. Finie, tu en poses une autre.

- **Trois cartes, à tous** (`SEQUENCES`, js/run.js) : La séquence de sa vie (un patineur, dix matchs), Le trio de l'heure (au moins deux attaquants, cinq matchs), Le substitut (un gardien, cinq départs). Elles étaient des cartes de run, une seule fois par saison, cachées à l'Alignement : elles quittent le choix du départ (choix de Claude, à montrer à JP).
- **Elle avance des buts, elle n'en ajoute pas** : la même dette qu'avant (`DETTE`, `DETTE_G`, js/sim.js). Celui qui doit encore ne peut pas repartir.
- **Un blessé ne bloque pas la place** : en poser une autre arrête la sienne, sa dette reste.
- **Mesuré** (`BETA=1 ROBOTS=malin GRAINES=64 mesure_run`, `SANS_SEQUENCE=1` pour le témoin) : le malin, qui en enchaîne tout le temps, fait 121,2 points contre 115,2 et gagne 11 Coupes contre 9 (borne 4 à 12). « Les galons » étaient déjà rouges sans elles.

### Les maudites (choix du coordinateur, pas de JP ; à lui montrer avec le vrai écran)

Plus de pige à bloquer : à chaque match, chaque maudite prend un de tes dix moments, au hasard, et le plan le montre avant le match. Le pacte en fait entrer une, l'aumônier en sort une.

### Leur plan, et les autres petits choix (du coordinateur et de Claude, pas de JP ; à lui montrer avec le vrai écran)

- Le vidéo, L'éclaireur, trois entraîneurs, un club déjà affronté et « Les chiffres » montrent une partie de leur plan avant le match (`QUI_VOIT`), à la place du brouillard sur leurs cotes ; ton rival du quart le montre au complet.
- L'élan ne paie plus de point de budget (il n'y a plus de budget) ; il pousse toujours les tirs.
- « Au match » ouvre d'abord le plan ; rien ne se change pendant le match ; les jambes des deux bancs se lisent en pause.
- Toutes les cartes de la run servent : la limite de vingt est partie avec le paquet.
- Un joueur nommé saute en avantage et en désavantage même s'il n'est pas de ces unités.
- La chance écrite compte la réponse de leur banc (`REGLE.K_REPONSE`, 0,5, mesuré : 115 buts pour 240 annoncés avant ; 0,81 à 0,86 après). Remesurée le 1er janv. 2027 sur 6 runs et 8 reprises de chaque soir : 0,64, parce que six cartes au lieu de douze laissent moins de réponses. Les chiffres affichés sont donc environ la moitié de ceux d'avant, et vrais.

### Pas fait, et dit

Changer le plan pendant un entracte. À proposer après l'essai, si regarder sans toucher à rien devient plate.

## 4. Les chiffres

Aucune carte ne change d'effet. La chance affichée est celle que le moteur tirera (`butDeLaChance`), lue sur un match préparé et jamais joué. Deux clubs, moins de cartes : autour de six par match au lieu de douze. À mesurer : les buts par match, la part des buts venus d'une carte (27 % aujourd'hui), les points et les Coupes sur 256 saisons, avant et après.

## 5. Les cas limites

Le porteur d'une carte est blessé ou parti : la carte trouve le suivant, ou dit « personne chez toi ». Un moment pris par une maudite ne joue aucune carte ce soir-là ; la tienne y revient au match suivant. Une run sauvée avec un paquet : ses cartes sont toutes gardées, le plan se remplit de la meilleure par moment. Un match à cartes commencé avant la mise à jour : le soir se rejoue du début. Quitter en plein direct : le match est déjà compté, on retombe à son résultat, comme au Rogue ordinaire. Les clés de sauvegarde ne bougent pas.

## 6. Ce qu'il touche

`js/combat.js`, `js/run.js`, `js/run-jeu.js`, `js/run-scenes.js`, `js/match-cartes.js`, `js/arret.js`, `js/carte-jeu.js`, `js/collection.js`, `js/direct.js`, `style.css`, `sw.js` ; les règles de `.claude/rules/rogue.md` sur la pige, la main, le budget, qui saute, tourner la page, la rangée de l'arrêt.

## 7. Ce qui part

- La main et la pige : `pigerLArret`, `pigerCeQuiSeJoue`, `couvrirLesMoments`, `pigeDe`, `MAIN_DEPART`, `MAIN_MAX`, `PIGE_CIBLEE`, `TOURNER`. Remplacées par le plan.
- Le budget : le prix d'une carte (prixDe de js/combat.js ; celle de js/run.js est le salaire d'un joueur, et reste), `budgetDuQuart`, `BUDGET_DU_QUART`. Remplacé par les moments.
- L'arrêt : `momentHtml`, `lesCartes`, `mainHtml`, `grandHtml`, `colonneHtml`, `apercuChiffre`, `brassageHtml`, `brancherLaMain`, `GESTES_DE_L_ARRET`, `dosLisible`, `ajusterLesDos`, et leurs styles.
- Les gestes en plein match : `sauterAuMatch`, `brasserAuMatch`.
- La reprise au même arrêt : `entamerLeMatch`, `noterLeGeste`, et l'empreinte du match (empreinteDe de js/run.js ; celle de js/synchro.js est une autre fonction, et reste).
- La page des vingt cartes : `pagePaquet`, `mettreAuPaquet`, `sortirDuPaquet`, `PAQUET_MAX`.

**Ce qui reste** : les 68 cartes et leurs effets, leur carton (faceDeJeu), les pochettes, les jambes, l'élan (sans son point de budget), les rencontres, la glace debout et ses visages, le verdict sous la glace.

## 8. Les réglages

Les étapes d'édition des adversaires (`ETAPES_CARTES`), à remesurer. Aucune borne de juge ne baisse sans JP.

## 9. Les critères d'acceptation

- [ ] Le plan se pose, se change et reste d'un match à l'autre ; aucun moment vide ; le match va au bout sans un arrêt — juge neuf `check_plan`
- [ ] Le chiffre montré avant le match est celui que le moteur tire — `check_plan`
- [ ] Une vieille sauvegarde garde ses cartes — `check_sauvegardes`
- [ ] Au téléphone et à l'ordinateur, le plan tient sans rien couper — `check_scene`, `essai_run`
- [ ] Ce qui part est parti — `check_refonte`
- [ ] Retirés en local avec les règles qu'ils jugeaient, **au oui de JP** : `check_arret`, `check_brouillard`, `check_dernier`, `check_dos`, `check_reprise`, `essai_arret`, `essai_glisser`, `mesure_main` (et ses deux variantes), `mesure_rencontres`. À leur place : `check_plan` (21 vérifications) et `essai_plan` (16). Aucune borne des autres juges n'a baissé.
- [ ] À juger par JP à l'essai : le match à cartes se comprend-il du premier coup ?

## Les tranches

Une seule PR : la moitié d'un plan ne se joue pas. Dans l'ordre : le moteur, la run, l'écran du plan, le direct, le mode d'essai du menu, les juges.
