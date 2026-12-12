# 12 déc. 2026 · Les données d'un joueur (V35, mécanique 10 sur 14)

JP : *Fais les toutes.* Dixième des quatorze mécaniques neuves : ce que les shards ne disaient pas d'un joueur.

- **Le côté de bâton** était déjà dans les shards (`sc`, avec la position naturelle `np`) : rien à bâtir.
- **Le pays et la carrière** : un script neuf, `scripts/origines.mjs`, lit la fiche de chaque joueur des shards à l'API publique de la LNH (`api-web.nhle.com/v1/player/{id}/landing` : le pays de naissance, les matchs de saison régulière en carrière) et écrit `data/origines.json` (`{ id: [pays, matchs] }`). Derrière le mandataire de l'environnement, Node le demande avec `NODE_USE_ENV_PROXY=1`. Aucun scraping de hockey-reference ni de hockeydb.
- **`js/origines.js`** (dans la coquille) charge la table une fois avant un match à cartes (`chargerOrigines`, au Rogue comme à l'exhibition, avant le premier arrêt pour que la reprise rejoue le même match) et la lit sans attendre (`origineDe`, `europeen`) ; un joueur inconnu se lit comme tel.
- **Quatre cartes** : Les Européens 🌍 (nés hors d'Amérique du Nord, une passe qui grandit avec leur nombre), Le cinq de Moscou 🪆 (cinq joueurs nés en URSS ou en Russie sur la glace : la chance d'une unité), Les gauchers 🤚 (un gaucher à l'aile droite, sur réception), Les vieux routiers 🛣 (mille matchs en carrière : ils ferment la troisième).
- **Le capitaine dans les données** : l'API ne le donne pas ; Les capitaines attendent la mécanique 13 (le capitaine désigné).
