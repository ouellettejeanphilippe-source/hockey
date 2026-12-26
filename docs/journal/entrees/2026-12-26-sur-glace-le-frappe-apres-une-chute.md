### 26 décembre 2026 — Sur glace : le frappé revient après une chute

Un joueur tombé puis relevé ne pouvait plus charger de frappé, l'ordinateur compris : son temps au sol finissait à −0,01 au lieu de 0, et la charge demande zéro (`patiner`, js/physique.js). Trouvé par `essai_glace_doigt` au CI de la PR 767 ; `check_physique` le juge. `check_cycle` rougit à ses 12 matchs (0,42 suite de deux relais par match, il en faut 0,5) sans que le jeu ait baissé : sur 96 matchs, 0,55 avant et 0,58 après. La question du nombre de matchs est posée à JP ; la PR attend en brouillon.
