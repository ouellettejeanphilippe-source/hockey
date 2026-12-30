# Bêta à cartes : la chance de but écrite suit la zone (30 déc. 2026)

- Depuis les vraies situations de coach (PR 855), une carte part à un moment quelconque de la période, donc souvent dans sa zone. Sa chance de partir montait, mais la chance de but écrite dessus ne suivait pas (`construire`, js/combat.js) : Deux contre un marquait presque deux fois plus que son chiffre.
- Mesuré par `check_chance_dite` sur trois lots de graines : de 1,25 à 1,49 fois le chiffre dit avant, de 0,98 à 1,18 après. Aucune borne n'a bougé.
- Trouvé parce que la saison 2026-27 (PR 854) change le tirage : sur main, le juge ne passait qu'à ses graines d'office.
- Dans la même PR : `check_scene` juge deux tailles d'écran à la fois (il dépassait ses 25 minutes au CI), et à Ce soir le mot « Nouveau », un duel et une histoire tiennent ensemble à 390 × 844.
