# Sur glace : le filet désert de l'ordi (30 déc. 2026)

JP : *La gestion du filet désert par l'ordinateur suce*, puis *Trop tôt, le remet pas, etc*.

- Trop tôt : le seuil était de 90 s de jeu, écrit avant que le cadran compte en 20 minutes. Dans une période de 2 min, il sortait à 15:00. Maintenant, 2:30 au cadran mené d'un but, 3:30 de deux, jamais moins de 12 s de jeu (`DESERT`, js/physique.js).
- Le remet pas : seulement à égalité, et en plein jeu. Maintenant, au sifflet, à égalité, à trois buts, ou la mise en jeu chez lui s'il reste du temps (`rentreAuFilet`).
- Devant TON filet désert, il jouait comme si le gardien y était. Il tire maintenant du centre, la ligne libre, au ras de la glace.

Mesuré en fin de 3e, un but d'écart, période de 2 min, 40 fins de match : le joueur simulé qui mène marquait 4,0 buts dans le filet désert, 0,4 maintenant ; le filet restait vide 70 s de jeu, 9 maintenant. Ton filet vide pendant une minute : 1,35 but de l'ordi, 2,7 maintenant.

**Les trois couloirs.** `check_formation` est passé au rouge (0,508 pour 0,51) : les longs filets déserts d'avant gonflaient la mesure (0,574 filet
désert, 0,514 le reste), et sans eux elle montrait le vrai placement. Aucune borne touchée. Du centre à leur bleue, la rondelle à l'adversaire, les
ailiers se postaient trop au milieu : `COULOIR` (js/formation.js, Sur glace seulement) les écarte, 0,508 → 0,519 sur les mêmes 96 matchs.

**Les encadrés.** `check_encadres` veut plus de 20 arrêts en quatre matchs ; un match en compte environ cinq, donc il tombe juste autour de sa borne au
tirage (JP, sur carte : *garde le test tel quel*). Essayé et écarté : plus large dans notre moitié aussi, à 0,58 ou 0,62 partout (2,4 à 2,5 buts à
forces égales sur 60 matchs au lieu de 3,1, `check_possession` rouge).

**L'entracte.** La même histoire pouvait revenir deux entractes de suite quand le match entre les deux n'en avait raconté aucune (`check_diffusion`) : `entrePeriodes` retient maintenant celle du dernier entracte, aussi loin soit-elle.
