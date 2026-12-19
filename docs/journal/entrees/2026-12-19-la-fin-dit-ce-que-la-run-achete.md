# 19 déc. 2026 - La fin dit ce que la run vient d'acheter

**L'écran de fin d'une run, dans les deux Rogues, dit maintenant ce qu'elle te laisse : combien de joueurs entrent à ton cartable, et ce que tes médailles approchent au Contrôle (« il te manque 12 médailles pour Les relances, marche 3 », ou « de quoi prendre… »). Une saison ratée dit de combien : « Hors des séries · à 3 points des séries ».**

- js/rogue.js (`prochaineMarche`), js/run.js (`retardDesSeries`, `R.fin.retard`), js/run-jeu.js (`finDeLaRun` : `V.neufs`, `V.approche`), js/run-scenes.js (`sceneFin`). La décision de JP (19 déc. 2026, sur carte, la question 10 de l'audit des modes) : la force des cartes repart à zéro, le Contrôle reste ; cet écran dit à quoi servent les médailles.
- Juges : `check_meta` (la marche la moins chère qui reste, ce qu'il manque, rien au bout), `check_run` (une saison ratée dit de combien, sur une copie vidée de ses points). Aucune force ni mesure de run touchée : `R.fin` gagne un champ, rien ne le lit au jeu.
