# 19 déc. 2026 - Ce soir d'élite et la fin de run tiennent à 390 × 844 (4.154.0)

**Le matin d'une élite tient maintenant à l'écran avec une nouvelle du matin : ce qui se gagne et ce qui se perd tiennent sur une ligne. La fin d'une run tient aussi : les joueurs neufs prennent la place de « Sa carte entre à ton cartable », et ce que tes médailles approchent au Contrôle va dans la bande du Club, qui y mène.** JP, 19 déc. 2026 : *corrige-le toi-même, mais pas à l'aveugle* ; pour la fin, *(A), replie ses deux lignes dans la bande « Le Club »*.

- js/run-scenes.js (`gesteDuMatch`, `sceneFin`), style.css (`.rn-bande > span > small`). Mesuré à 390 × 844 dans Chromium : Ce soir d'élite débordait de 3 px avec une ligne d'infirmerie, la fin de 15 px (les deux lignes de la #573) ; les deux tiennent. Captures : docs/captures/elite-une-nouvelle-{avant,apres}-390.png, docs/captures/fin-de-run-{avant,apres}-390.png.
- Juge : `check_scene` (45 vérifications vertes).
