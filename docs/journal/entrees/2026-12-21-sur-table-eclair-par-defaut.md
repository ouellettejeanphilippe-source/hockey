# 21 déc. 2026 - Sur table : Éclair par défaut

**Le tournoi sur table se joue d'office en Éclair, une période par match (JP, sur carte : *Éclair par défaut*). Complet reste au choix aux options du tournoi, et ce que tu choisis se garde. Une préférence d'avant n'est pas un choix : Complet s'écrivait d'office à chaque sauvegarde, il ne compte que touché.**

- js/game.js (`formatTable` à `ECLAIR` d'office, `formatTableChoisi`, `loadOpts`, `setOption`) ; index.html (Éclair en premier, allumé ; « Éclair : une période par match ; Complet : trois »).
- Le tournoi tient en une période (`check_tournoi`, 60 tournois de chaque format, les mêmes clubs et graines) : chaque match a un gagnant, cinq matchs chacun, autant de victoires que de défaites, les séries 1-4 et 2-3, la finale entre les gagnants, la même graine rejoue. Sur 1080 matchs de chaque format, en Éclair un match sur quatre va en prolongation (27 %, contre 15 % en Complet) et un sur sept aux tirs de barrage (14 %, contre 9 %) ; 1,04 but par équipe et par match (2,80 en Complet).
- Un match Éclair, au doigt : un robot qui touche vraiment (Canadiens - Bruins 1976-77, Pro, 390 × 844) a joué 5 matchs en 105 touchers en moyenne (de 73 à 128), 15 de ses tours.
- Les blessures « pour 1 match » du fil (V38) ne sont pas encore dans main : elles se vérifient avec le fil (`check_fil`).
- Juges : `essai_eclair` (rouge sur main : un appareil neuf et une sauvegarde d'avant jouaient en Complet), `check_tournoi`, `smoke_table`. Version 4.271.0.
