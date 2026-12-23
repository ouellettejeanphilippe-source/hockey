# 19 déc. 2026 — Le Rogue dans le navigateur : l'attente avant « Au match » (mesure, rien de codé)

Le lot 14 de l'amélioration continue, reparti de main (4.99.0) après la fusion de la PR 560.

**Mesuré** (Chromium, 390 × 844, une sauvegarde de robot au 40e match, processeur ralenti quatre fois pour un téléphone) :
- Le bureau n'écrit rien au repos : 0 écriture du DOM en 5 s sur Ce soir, 3 par changement d'onglet. Rien à corriger.
- **« Au match » s'allume 1,9 à 2,4 s après l'arrivée sur Ce soir, chaque soir neuf** : ta chance se compte sur 120 matchs du
  moteur (`TRANCHES` 4 × `TRANCHE` 30, js/run-jeu.js). La moitié de ce temps bâtit le profil des deux clubs à chaque match.
- La toute première ouverture après une mise à jour classe 1 400 clubs (10 s au téléphone) : le cache `cap82_run_monde` est
  signé par `VERSION`, qui monte à chaque PR. Sans la version, des forces périmées pourraient rester après un changement du moteur.
- L'onglet Lignes : une tâche de 0,6 s au téléphone à l'ouverture.

**Essayé, pas gardé** : garder les accords d'une ligne d'un appel à l'autre (`accordsDeLigne`) ; 5 % au mieux sur une run de
robot, dans le bruit.

**Posé à JP** (une décision de jeu : la précision de la chance affichée) : 60 matchs au lieu de 120 (1,2 s, la chance à 6
points près au lieu de 5), garder 120, ou 40 (0,8 s, 8 points).

**22 déc., l'onglet Lignes** (main à 4.263.0) : sa première ouverture coûte 0,5 à 0,8 s au téléphone, les suivantes 0,05 à
0,13 s. Le profil : `saisonDe` (js/niveaux.js) bâtit une fois l'échelle de chaque saison de ton effectif pour `ceQuiCloche`,
puis la garde. Un coût payé une fois par visite : rien de changé (le préparer d'avance le déplacerait sur « Au match »).
