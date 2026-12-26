## 26 déc. 2026 — Les premières minutes de chaque mode (hors Sur glace)

JP : « je veux que ça feel plus qualité à tous les niveaux ». Le 82-0, le Rogue, le match à cartes et Sur table joués à 390 px comme par quelqu'un qui n'a jamais ouvert le jeu. Ce qui accrochait et qui est corrigé :

- **Le nom de famille est au complet.** Sept endroits le coupaient chacun à leur façon : « Louis » pour Martin St. Louis, « Riemsdyk » pour James van Riemsdyk, « Jr. » pour Syl Apps Jr., et « Apps Jr.. » en fin de phrase. Un seul `nomCourt` (js/util.js) pour tout le jeu, prénoms composés compris (John Paul, Jean Claude, Charles Alexis) ; la carte écrit « Syl » puis « Apps Jr. » (`couperLeNom`).
- **Un club dans une phrase porte son article et accorde son verbe.** « Penguins s'impose face à NHL Stars » devient « Les Penguins s'imposent face aux NHL Stars » : `phraseDeClubs` (js/util.js) lit `{le W}`, `{à W}`, `{W:bat|battent}`. Le récit d'après-match, celui des séries, ce qui a décidé, l'exhibition, Sur table, le tournoi, le direct et l'état des séries passent par elle.
- **« Le policier » dit son effet** : « Gagnée : leurs tirs −15 % ». Son dos ne montrait que Vise, Coûte et Durée.
- **La citation de l'analyste** garde son guillemet fermant sur sa ligne (espaces insécables).

Juges : quatre accords et 2 500 phrases de récit rendues dans `check_accords`, la ligne du policier dans `check_dos`.

Vu, laissé à JP : « Relancer · il t'en reste 0 » à la première run, le tutoriel qui reste jusqu'à « Compris », le jargon du « Départ » (« ton cartable », « cran 1 »), et Sur table qui met le repêchage complet avant le match rapide.
