### 16 déc. 2026 · Les ouvriers et les métiers oubliés : dix-huit cartes pour l'équipe variée (4.39.0)

La tranche 2 de `docs/refonte-v35-equipe.md` (JP : *plus de cartes pour booster les joueurs moins talentueux* ; *Steve Bégin qui mange la bande, Glen Metropolit, joueur de 4e trio avec des mains de 1er trio*).

**Ce qui est livré** (js/combat.js) : 18 cartes à condition, 175 → 193. Douze d'ouvrier (Le plombier, Le but de garage, Le héros obscur, La présence qui brasse, Le sacrifice, La troisième paire tient, Le porteur d'eau, Le trio de plombiers, Rouler quatre trios, Chacun son métier, Manger la bande, Des mains de premier trio) et six de métier (Le quart-arrière, Le tic-tac-toe, L'homme de confiance, Le trio de couverture, Le centre de mises en jeu, Le défenseur à la maison). Leur condition est qui saute, un badge de soutien ou le club entier, jamais le Tir. `check_metiers` les juge.

**Trois cartes attendent** : Le gars au minimum, La recrue qui veut rester, Le substitut. Le match ne lit ni le salaire, ni l'année recrue, et ne change pas de gardien.

**Mesuré** : 64 saisons en bêta, 109,3 points (111,2 sur main), dans le bruit. 240 matchs en paires : un paquet des 18 cartes neuves donne +0,60 but d'écart par match, un paquet de 18 cartes « ton meilleur tireur » +0,76, aucune carte +0,81. Les cartes d'ouvrier ferment le jeu plus qu'elles ne marquent ; et un paquet de cartes ne fait pas mieux qu'aucune carte, ce qui regarde le match à cartes entier (détail au § 10 du devis).

**La suite** : tranche 3 (l'échappée, le désavantage, l'avantage, « leur échappée »), tranche 4 (les opportunités, la loi de la moyenne, les trois cartes qui attendent). À poser à JP : monter ou non les cartes d'ouvrier ; ce que le constat « aucune carte fait aussi bien » change à l'ordre des travaux.
