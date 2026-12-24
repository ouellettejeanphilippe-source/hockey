# Sur glace : de l'appui et du temps (24 déc. 2026, 4.383.0)

JP, au téléphone : *pas tant, encore frénétique, sans support, tirs rapides*.

- Deux coéquipiers viennent autour du joueur que tu tiens, chacun sur une ligne de passe ouverte (`APPUI`, js/glace-ia.js) ; l'IA en a un hors de la zone offensive. En zone, personne de libre : 65 → 40 % du temps ; en zone neutre : 29 → 13 % (`mesure_appui`, neuf).
- L'IA met 0,9 s de plus à fermer celui qui vient de prendre la rondelle (Normale ; 2 s à Facile, rien à Difficile), et garde la rondelle 0,8 s avant de tirer (`PATIENCE.tir`).
- Le rythme du match : Posé (au départ, 12 % plus lent), Normal, Rapide, à l'affiche et dans la pause.
- Le frappé à deux doigts sort même quand l'image tarde (0 sur 5 → 4 sur 4 au navigateur huit fois plus lent).
- Reste : l'essai de JP ; environ 7 hors-jeu par match avec la main simulée, comme avant (6), presque tous parce qu'elle rentre dans la zone moins d'une seconde après en être sortie.
- `essai_glace_fluide` disait 0,105 de saccade en Pixels au rythme Posé (borne 0,09, pas touchée) : le patineur aux épaules décalées se pose en trois bandes, et la sonde sautait du corps à une bande. Elle lit le corps entier : 0,065 à Posé, 0,058 à Normal.
