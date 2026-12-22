# 22 déc. 2026 - Sur table : une période de 24 tours en Éclair

**Le format Éclair joue une période de 24 tours au lieu de 14 (JP, sur carte : *Une période plus longue*, puis *24 tours*). Le Complet garde ses trois périodes de 14 ; la Recrue, sa tête ; la punition, ses 4 tours. Un tournoi commencé avant finit à 14 tours, et ses matchs passés se rejouent pareil.**

- js/table.js : `TOURS_ECLAIR` (24) et `toursDuFormat` ; la longueur appartient au match (`m.toursParPeriode`), lue par le quota, le gardien retiré au dernier tour et les règles. js/plateau.js : le compte des tours à l'écran. js/tournoi.js : le tournoi garde `tours` ; une sauvegarde sans longueur vaut 14. L'option du format dit les deux longueurs.
- Mesuré (200 matchs par longueur, les mêmes graines) : la Recrue lance 2,79 fois au lieu de 1,80, ne lance jamais dans 8,5 % des matchs au lieu de 24 %, mais moins de 3 fois dans un sur deux ; 118 gestes de ton côté au lieu de 72 ; prolongations 15,5 % au lieu de 28,5 %. La punition (4 tours) pèse moins : un sixième de la période.
- Juge : `check_longueur` (rouge sur main, 9 vérifications sur 10 ; vert ici) : l'Éclair à 24, le Complet à 14, le gardien au 24e tour, les règles et l'option, le tournoi d'avant à 14 avec les mêmes résultats (sans le repli, ses pointages changent : 1-0 devient 2-0). Version §VERSION.
