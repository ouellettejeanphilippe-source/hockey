# Sur glace : le filet désert de l'ordi (30 déc. 2026)

JP : *La gestion du filet désert par l'ordinateur suce*, puis *Trop tôt, le remet pas, etc*.

- Trop tôt : le seuil était de 90 s de jeu, écrit avant que le cadran compte en 20 minutes. Dans une période de 2 min, il sortait à 15:00. Maintenant, 2:30 au cadran mené d'un but, 3:30 de deux, jamais moins de 12 s de jeu (`DESERT`, js/physique.js).
- Le remet pas : seulement à égalité, et en plein jeu. Maintenant, au sifflet, à égalité, à trois buts, ou la mise en jeu chez lui s'il reste du temps (`rentreAuFilet`).
- Devant TON filet désert, il jouait comme si le gardien y était. Il tire maintenant du centre, la ligne libre, au ras de la glace.

Mesuré en fin de 3e, un but d'écart, période de 2 min, 40 fins de match : le joueur simulé qui mène marquait 4,0 buts dans le filet désert, 0,4 maintenant ; le filet restait vide 70 s de jeu, 9 maintenant. Ton filet vide pendant une minute : 1,35 but de l'ordi, 2,7 maintenant.

**Les trois couloirs.** `check_formation` est passé au rouge (0,508 pour 0,51) : les longs filets déserts d'avant gonflaient la mesure (0,574 filet
désert, 0,514 le reste), et sans eux elle montrait le vrai placement. Borne pas touchée. La rondelle à l'adversaire au centre de la zone neutre, tes
ailiers et les siens se postaient trop au milieu : `COULOIR` (js/formation.js, Sur glace seulement) les écarte un peu, 0,508 → 0,520 sur les mêmes matchs.
