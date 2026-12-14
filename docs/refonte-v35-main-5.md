# V35 · la main, extrait 5 : les jambes, une seule barre (tranche 3b)

Suite de `docs/refonte-v35-main-4.md`. Les mots de JP, 14 déc. 2026 :

> *Faut un prix, mais aussi effet sur jambes, si pertinent. Aussi, les jambes devraient être une ressource sur tout le match, genre fatigue, pas quelque chose qui remonte.*
> *Les jambes, c'est genre l'endurance et points de vie en même temps.* *Décisions, coups, temps de glace, c'est la ressource principale sur la glace.* *Plus énergie basse, moins efficace et plus de chance de blessures.*
> *C'est cool si certains joueurs sont plus endurants, ou des cartes aident à récupérer.*

Sur cartes de décision : *Une seule barre* ; *Il perd 45, la nuit rend plus* ; l'endurance par *son vrai temps de glace*.

## La règle

- **Une seule barre, sur 100** : les jambes de chaque joueur dans sa saison (`p.energie`). Une unité se lit à la moyenne des siens (`jambesDUnite`). Les jambes d'unité sur quatre crans sont parties.
- **Le temps de glace use** : `REGLE.COUT_F` (2,3) par minute pour un attaquant, `REGLE.COUT_D` (1,6) pour un défenseur. **Rien ne remonte** au banc ni à l'entracte.
- **Tes décisions usent** : une carte d'effort coûte `REGLE.JAMBES_CRAN` (8) par cran de son coût.
- **Leurs coups usent** : une carte dure d'en face (répondre dans le jeu, le policier, le coin, un coup) enlève à chaque joueur du trio qui saute `REGLE.COUP_JAMBES` (12) moins la moitié de sa robustesse sur 20, jamais moins de 2. Le fil le dit.
- **Ce qui en rend** : le temps d'arrêt (8 à tout le monde), le physio et les adjoints des avants, des défenseurs et du replacement (16 à une unité), le policier qui gagne. Ce sont les « potions ».
- **Moins de jambes, moins efficace** : la pente du moteur de saison (`facteurEnergie` : 0,5 % de tirs, de finition et de création par point sous 94), relue à chaque arrêt ; les blessures montent sous 70 (`chanceDeBlessure`). Sous 30, l'unité est « à bout ».
- **L'endurance** (`enduranceDe`) : qui jouait de grosses minutes dans sa vraie saison (`p.toi`) use ses jambes jusqu'à 20 % moins vite ; un joueur de quatrième trio, jusqu'à 15 % plus vite. La fiche d'unité dit « endurant ».
- **Le match suit en saison** : les jambes laissées sur la glace reviennent à tes joueurs au sifflet, et `conclure` ne compte pas le soir une deuxième fois. **La nuit rend les trois quarts du manque** en bêta (`RUN.NUIT_BETA`, par jour ; `RUN.NUIT_SERIE_BETA` en séries), la moitié hors bêta.

## Ce qui part

- Les jambes d'unité sur quatre crans (le champ souffle de chaque club, son plein `SOUFFLE_MAX`).
- `reposDe` : le repos rendu au banc à la minute.
- Le regain de deux crans à chaque entracte.
- Les seuils sur quatre crans (à bout sous 1, frais à 3) : ils se lisent sur 100.

## Écart avec la carte de décision, à redire à JP

La carte disait « 3 par minute, il perd 45 ». À 3 par minute, le premier trio perdait 58 dans un match, parce que les unités spéciales et ses cartes s'ajoutent aux 15 minutes à forces égales. J'ai gardé le résultat choisi (environ 45) plutôt que le chiffre : 2,3 par minute pour un attaquant, 1,6 pour un défenseur.

## Mesuré

- 40 soirs rejoués par le robot qui lit : tes habillés arrivent à 96,6 ; à la fin, tes trios sont à 52 / 66 / 73 / 77 et tes paires à 67 / 72 / 74 (avant : 91 / 94 / 96 / 98 et 95 / 96 / 97). Aucun blessé de plus. 4,2 buts pour, 2,9 contre.
- 64 saisons du bâtisseur en bêta : 110,7 points (écart-type 20,7), 84 % en séries, 1 Coupe (106,0 points, 81 %, 0 Coupe avant). Les robots ne jouent aux cartes que les gros matchs : une saison jouée aux cartes chaque soir repart plus bas (environ 85) et n'est pas mesurée.
- Pas mesuré : la part des blessures qui vient des jambes basses, un joueur humain qui joue aux cartes les 82 soirs.

## Corrigé au passage

« Leur alignement » annonçait un gardien de rappel quand le gardien adverse s'était blessé dans un match de la ligue, alors que le match l'envoyait guéri (`leurFilet`, js/run.js) : il se lit maintenant du même club guéri que le match.

## Ce qu'il touche

`js/combat.js` (`REGLE`, `jambesDUnite`, `enduranceDe`, `payer`, la présence, `appliquerLaPaire`, les seuils des cartes et du robot), `js/arret.js` (les mots et la barre sur 100, « endurant »), `js/carte-jeu.js` (`bilanDeLaCarte` : les jambes enlevées), `js/run.js` (`RUN.NUIT_BETA`, `resDuMatchACartes`, `conclure`, `leurFilet`), `js/match-cartes.js` (la règle écrite).
