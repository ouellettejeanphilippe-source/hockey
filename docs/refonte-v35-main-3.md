# V35 · Le match à cartes, comme à Pokémon — tranche 3a : le budget de l'arrêt

L'extrait de `docs/refonte-v35-main.md` pour la première part de sa troisième tranche. La seconde part (3b) refait les jambes.

## Ce que JP a dit

JP, 14 déc. 2026 : *je pense que comme pokemon, tu peux avoir plusieurs cartes qui s'additionnent*. Sur cartes de décision : **un budget par arrêt** ; **2 points, qui montent dans la run** (prix 1 jusqu'à ◆◆◆, 2 au-delà). En mots : *faut un prix, mais aussi effet sur jambes, si pertinent*.

## Ce qui est livré

- **Tu joues plusieurs cartes au même arrêt** : 2 points à dépenser en cartes de ta main (`REGLE.BUDGET`, `prixDe`), et leurs effets s'additionnent.
- **Une option d'office en plus, gratuite** : une carte de situation ou un adjoint, une seule par arrêt. Ne rien mettre au jeu, c'est « Laisser le coach faire ».
- **Chaque carte rencontre** (JP, 14 déc. 2026, sur la carte de décision : *Chaque carte rencontre*) : toutes tes cartes croisent toutes les leurs par la table des rencontres, qui ne change pas (`rencontresDe`) ; une ombre, un jeu fermé ou leur meilleure unité ne comptent qu'une fois chacun, chaque tir bloqué arrête une chance. La première mise au jeu ne fait plus que nommer l'arrêt.
- **L'adversaire dépense son budget lui aussi** (`robotChoisit`), par les mêmes règles.
- **À l'écran** : la fiche d'une carte dit son prix et la met au jeu (ou l'en retire) ; une carte au jeu se lève, cerclée de vert ; une ligne dit le budget qui reste et ce qui est au jeu, à côté du seul bouton qui joue, « Au jeu ». Le retour dit ce que chacun a joué de plus.

## Ce que j'ai décidé sans carte de décision, à redire à JP

- **Le budget ne monte pas encore dans la run** : rien ne le fait monter tant que l'étage, les cartes posées et l'arbre ne sont pas bâtis (3b et la suite).

## Ce qu'il touche

`js/combat.js`, `js/arret.js`, `js/match-cartes.js`, `js/run-jeu.js`, `js/menu.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_cible.mjs`, `.claude/rules/rogue.md`.

## Ce qui part

- La règle « une carte par club à l'arrêt », dans le moteur, le robot et l'écran.
- Le bouton « Jouer » de la fiche, qui jouait la carte sur-le-champ.

## Mesuré

- 40 soirs rejoués par le robot qui lit : 7,3 cartes jouées par match avant, 11,6 après ; 4,3 buts pour avant, 5,5 après (2,7 contre). Les cartes pèsent plus : à surveiller, et c'est aux jambes de la 3b de freiner.
- 64 saisons du bâtisseur en bêta : 109,3 → 108,7 points (écart-type 24), 86 % → 78 % en séries, 1 Coupe.
- Pas remesuré : la part des buts venant des cartes (borne : sous 35 %).

## Les critères d'acceptation

- `check_cible` : le budget borne les cartes jouées, plusieurs cartes se jouent au même arrêt, une carte hors budget reste en main.
- `check_reprise`, `BETA=1 check_run`, `check_scene`, `check_css`, `check_mort`, `tout.mjs`.
- `check_refonte` : cette part ajoute une règle au moteur de la tranche 1 et ne fait partir aucun nom du code ; elle n'est pas jugée seule.
