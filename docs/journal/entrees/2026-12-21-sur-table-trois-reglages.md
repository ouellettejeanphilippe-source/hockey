# 21 déc. 2026 - Sur table : trois réglages, 14 tours gardés

**Sur table, plus de tirs sans allonger le match (JP, sur carte : *Trois réglages, 14 tours gardés*) : l'IA trouve le tir plus tentant, un seul de ses patineurs poursuit la rondelle au lieu de deux, et on tire d'une case plus loin. Une conséquence à trancher par JP : la portée de tir place aussi les lignes bleues, donc la zone neutre passe de cinq rangées à trois et ses quatre points de mise au jeu se confondent avec le centre.**

- js/table.js : le tir de l'IA à +2,3 au lieu de +0,3 (le tir seulement, pas la déviation) ; `FORECHECK` 2 -> 1 ; `PORTEE_TIR` 7 -> 8.
- 200 matchs par niveau, les mêmes graines : Pro 5,53 -> 7,58 lancers et 2,85 -> 3,20 buts par équipe ; Recrue 3,27 -> 4,81 lancers et 1,72 -> 1,99 buts ; la Recrue à cinq activations au lieu de trois tire 7,68, comme la Pro : ses trois activations sont le frein. Pro contre Recrue : 6,64 -> 8,57 pour la Pro, 3,11 -> 4,46 pour la Recrue.
- Un robot côté humain (la tête d'avant de l'IA, sous la portée neuve) : contre la Pro, 5,42 -> 7,48 lancers, 2,90 -> 3,65 buts, 52,5 % -> 56,5 % de victoires ; contre la Recrue, 6,42 -> 8,60 lancers.
- Juges : `check_tour` borne maintenant les tirs à 7 au moins (rouge sur main : 5,78 ; 7,73 ici) ; `check_table`, `check_regles`, `check_tour` verts, aucune borne de buts ni d'équilibre touchée. Version 4.256.0.
