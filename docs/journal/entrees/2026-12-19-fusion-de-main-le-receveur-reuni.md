# 19 déc. 2026 — Main refusionnée : le receveur de main et « le contrôle suit le jeu » réunis (4.87.0)

Le lot 12 de l'amélioration continue (JP, 18 déc. : *continue, arrête pas*). Main avait avancé de trois PR (537, 543, 547 :
Sur glace façon NHL 94, 4.86.0), et la 547 a codé de son côté « tu joues le receveur dès que la passe part ».

**Réuni, en local.** Quatre conflits (js/physique.js, js/sur-glace.js, js/version.js, sw.js) :
- le tir sur réception est celui de main (aussi fort qu'un frappé chargé, du revers aussi), visé par ton bâton (`e.baton`) ;
- dans `passer`, le changement de main (`receveurAu`) reste seul, son événement porte `passe: true` ; `suivreLaPasse` ne
  sert plus qu'à la passe laissée (`laisser`) ;
- le bouton tenu qui ne change qu'une fois, le premier arrivé (`premiersArrives`) et l'hystérésis restent ;
- à une main, la mise en échec garde sa cible (`vers`) de main, le pouce levé ses trois cas.

**Prouvé.** check_physique 268 verts, tout.mjs 45, check_mort, le navigateur (clavier, 60 gestes du pouce) sans erreur.

**Essayé, pas gardé** (Rogue) : lire les badges une fois par ligne dans `accordsDeLigne` ; trois passes avant et après,
aucune différence au-delà du bruit (9,8 à 11,2 s contre 9,8 à 10,8 s). La création d'une run (1,3 s) ne se paie qu'à la
toute première visite : le navigateur garde déjà les forces des clubs (`forcesGardees`, js/run-jeu.js).
