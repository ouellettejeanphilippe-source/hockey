---
paths:
  - "js/ratings.js"
  - "js/niveaux.js"
  - "js/traits.js"
  - "js/data.js"
  - "js/roles_ref.js"
  - "js/franchises.js"
  - "data/**"
  - "scripts/build_*.py"
  - "scripts/fetch_markerzone.py"
  - "scripts/rate.mjs"
  - "scripts/rerate.mjs"
  - "scripts/inferer_*.mjs"
  - "scripts/check_ratings.mjs"
  - "scripts/check_traits.mjs"
  - "scripts/roles_ref.mjs"
  - "scripts/recrues.mjs"
  - ".github/workflows/build-data.yml"
  - "ARCHITECTURE.md"
---

# Les cotes et les données

Chaque règle est une ligne ; le script qui la prouve est nommé quand il existe. Le pourquoi de chacune est dans `docs/decisions.md` : avant de défaire une règle, lis sa décision. Le découpage par saison : `ARCHITECTURE.md`.

- Une cote peut s'afficher (JP, 27 oct. 2026 : *enlever la règle « aucune cote à l'écran »* ; la règle d'avant était « aucune cote dans le DOM, jamais » et son smoke `sansCote`, partis). Mais une cote affichée est une cote que le moteur JOUE, jamais un chiffre qu'il ignore : *une OV, c'est « telle carte est meilleure dans l'absolu », et en afficher une que le moteur ne joue pas serait mentir* (docs/refonte-v9.md). **Un seul OV et une seule échelle, de 51 à 99, dans tous les modes** (JP, 31 déc. 2026, sur cartes ; Sur table garde ses dés) : `ovDe` (js/niveaux.js, la moyenne de ses cotes et de toutes ses autres stats — JP : *les ov des joueurs devraient être sur toutes leurs Stats* —, aux poids appris des vrais résultats, chacune au moins 3 %, le +/- 10 %, `POIDS_DU_JOUEUR` ; la Défense ne lit ni les points d'un défenseur ni des minutes estimées, `defVue`, JP, 2 janv. 2027 ; un avant dont la défense dépasse sa moyenne récupère 40 % de l'écart, `PART_DEFENSE`) et `surCent` (js/util.js) — `check_cotes100`. Dessous, le moteur garde des cotes sur 20, une par chose qu'on fait (Tir, Passes, Défense, Robustesse, Avantage, Désavantage ; Arrêts, Charge, Présence pour un gardien : `AXES`, js/niveaux.js), en cloche (un 19 ou un 20 est rare) : docs/cotes-sur-20.md, `lesCotes`. **Sauf à Sur glace** (JP, 19 déc. 2026, sur carte : *sur 100, comme EA NHL*, OV compris) : ses écrans montrent les cotes sur 100 d'un joueur et d'un club, tirées des cotes sur 20 par `js/cotes-sur-100.js` seulement — `check_cotes100`. À la fiche, elles font un hexagone (`radarHtml`, js/fiche.js ; JP, 30 oct. : *un genre de chart à la FIFA*) ; sous une carte de l'alignement, aucune cote. Sans jouer le jeu aux cotes (JP : *on veut éviter quelque chose de trop basé sur les cotes*) : le niveau, les icônes, les vraies stats se lisent d'abord, la cote est un appui.
- Une seule implémentation des cotes (`js/ratings.js`, partagée par le build et le navigateur) ; toucher une formule, c'est incrémenter `RATINGS_VERSION`.
- La valeur est relative à la saison par construction ; la force d'équipe suit le vrai classement — `check_ratings` (corrélation autour de 0,8).
- Un joueur-saison ne peut habiller qu'une équipe.
- **La saison en cours entre à la mi-saison, comptée comme complète club par club** (JP, 30 déc. 2026 : *on la considère comme complète par équipe selon le nombre de matchs joués de l'équipe* ; avant, le 25 nov. : seulement une fois finie). Son shard s'écrit quand chaque club a joué `MATCHS_POUR_ENTRER` (35) matchs, se relit chaque lundi et porte le jour de sa lecture (`du` ; l'index le redit, `enCours`, et js/data.js relit alors le shard au lieu de son cache). `ge` ramène les matchs d'un joueur à un calendrier entier : tout seuil et toute part de matchs lit `matchsPleins` (js/util.js), jamais `gp` contre un nombre ; ce qui s'affiche reste `gp`. Une lecture qui perd des joueurs ou des matchs (`matchs_perdus`), ou moins de `JOUEURS_PAR_CLUB_MIN` (12) joueurs dans un club, ne s'écrit pas : le 23 nov. 2026, l'API en avait rendu 145 sur 639. Les mesures étalons (`saisonFinie`, scripts/lib/vestiaires.mjs) gardent les saisons finies. Sans shards, la date en tient lieu : le 1er janvier (js/data.js `allSeasonLabels`) — `check_ratings`, `check_actions` (chaque photo a son joueur).
- Pas de scraping de hockey-reference ni hockeydb ; les salaires réels arrivent par `data/salaries/sources/`.
- Un joueur échangé a une entrée par club : ses cotes sur la saison entière, ses matchs avec CE club (`gc`, `gsc` d'un gardien ; `build_shards.py --clubs-only`, l'API `club-stats`). Dans le vestiaire d'un club-saison, celui qui y a joué moins du quart des matchs du club n'est habillé que faute d'un autre (`PART_DU_CLUB`, js/sim.js ; JP, 20 déc. 2026 : *selon ses matchs avec ce club*) — pas dans le Rogue (*Non, pas dans le Rogue*) : ses clubs gardent leurs vestiaires d'avant.
- Un résumé de saison refusé par l'API arrête le build (`api`, scripts/build_shards.py) : jamais une Action verte sans données.
