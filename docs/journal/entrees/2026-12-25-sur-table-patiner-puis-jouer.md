# Sur table : patiner, puis jouer (4.395.0)

L'exhibition et Sur table, regardées écran par écran à 390 px, à la suite du 82-0.

**Le bogue.** À Sur table, toucher « Patiner » puis une case sûre laissait la pièce en mode patin une fois arrivée : plus de tir, plus de passe à l'écran, seulement « Annuler » et une consigne (« Touche une case teintée ») sans case teintée. Il fallait toucher « Annuler » pour retrouver ses gestes. Toucher une case directement, sans le bouton, n'avait pas le problème. Corrigé dans `agir` (js/plateau.js).

**Corrigé aussi.**
- Au direct, au téléphone, le tableau prend le nom court du club : la saison ne se coupe plus (« Canadiens de Montréal 1978… »). Vaut pour l'exhibition, le 82-0 et le Rogue.
- « Sur 100 matchs, chez Canadiens » devient « Sur 100 matchs · à domicile : Canadiens ».

**Le juge** : dans `smoke_table`, « Patiner » puis une case, quatre fois par match ; s'il ne reste qu'« Annuler », c'est rouge. Vérifié : rouge sur l'ancien code, vert sur le nouveau.

**Regardé, rien d'autre à corriger** : l'accueil, le choix des clubs, la feuille, la série et les cent matchs de l'exhibition ; les règles, le banc, les trios, les dés et le tour adverse de Sur table.
