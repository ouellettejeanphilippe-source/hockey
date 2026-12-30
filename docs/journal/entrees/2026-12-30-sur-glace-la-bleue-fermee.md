# Sur glace : leur bleue fermée se voit (30 déc. 2026)

L'audit, avec un joueur simulé : environ 3 hors-jeu par match où tu entres la rondelle pendant qu'un coéquipier est encore dedans, à moins de 2 m de la ligne la moitié du temps ; rien à l'écran ne le disait. JP, sur carte : « Oui, la ligne change de couleur ».

- `bleueFermee` (js/physique.js), `dessinerLaBleueFermee` (js/sur-glace.js) : leur bleue tourne au rouge vif et s'élargit tant que c'est fermé, sous les joueurs, puis redevient bleue. Plus large aussi, pour qui voit mal les couleurs.
- L'effet sur les hors-jeu ne se mesure pas avec un joueur simulé : il ne regarde pas la ligne.
