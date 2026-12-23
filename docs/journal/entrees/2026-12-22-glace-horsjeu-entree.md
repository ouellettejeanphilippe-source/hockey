# 22 déc. 2026 - Sur glace, la passe d'entrée en deçà de la bleue

**Sur glace : ta passe d'entrée de zone vise un mètre en deçà de leur bleue, et ton receveur ne passe plus la ligne avant elle** (`check_passe` rouge sur main : 0,099 sifflées hors-jeu pour 0,09 ; maintenant 0,081). Le temps de la rondelle jusqu'à la ligne tient compte de son ralentissement. Sur 72 matchs par variante, c'est la seule sous 0,09 (0,089) : la réussite par passe tentée ne baisse pas (0,387 → 0,394), mais on en tente moins (4,19 → 3,42 par match vers leur zone). La phrase fausse « l'aimant coûtait des passes de l'IA dans l'enclave » est retirée. Les passes que l'IA reçoit dans l'enclave : du bruit autour de la borne, pas un dégât des passes, et aucun correctif (docs/decisions.md).

- js/physique.js `ENTREE.marge` 0,1 → 1, `entreesDe` (le temps de la rondelle). Version 4.346.0.
