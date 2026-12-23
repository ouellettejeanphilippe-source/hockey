# 23 déc. 2026 — La bêta du Rogue : la référence à 256 graines (mesure, rien de codé)

JP (23 déc.) : *Continuer où est rendu le projet, relire le dossier*. Le point 4 de « La suite » de `docs/reprise.md` : la
référence des Coupes de la bêta, à refaire à 256 graines.

**La mesure.** Main à 4.353.0 (`b55ad03`). Le robot malin (le bâtisseur), seul, dans la run · bêta :
`BETA=1 ROBOTS=malin GRAINES=32 FILS=3 GRAINE0=4000+32i node scripts/mesure_run.mjs`, huit tranches de 32 graines (4000 à
4255), additionnées à la main. Par tranche de 32 les bornes s'impriment sans toutes se juger : les verdicts ci-dessous sont
les miens, contre les bornes écrites dans le script. Personne n'a joué : c'est un robot.

| Ce qui est compté | 256 runs | La borne |
|---|---|---|
| La Coupe | 43 sur 256, soit 10,75 sur 64 (par tranche : 10, 4, 5, 6, 6, 3, 4, 5) | 4 à 12 sur 64 : dedans, près du haut |
| Dans les séries | 237 sur 256 (93 %) | |
| Les points | 115,8 en moyenne (111,8 à 118,6 selon la tranche) | |
| « Dur, mais ça explose » | 34 runs sur 256 (13,3 %) | 15 à 35 % : dessous, de peu (8,2 % au point de reprise) |
| … et ces runs gagnent la Coupe | 20 sur 34 (59 %) | moins d'une sur deux : au-dessus |
| Les gravures | 9,4 par run | 4 à 14 : dedans |
| Le chapeau | 93,5 % des runs | 85 % au plus : au-dessus |
| Le jeu blanc | 88,8 % des runs | 85 % au plus : au-dessus |

**À retenir.** D'une tranche de 32 à l'autre, la Coupe va de 3 à 10 : une mesure à 64 graines ne tranche rien. Les deux
galons au-dessus de leur borne et la run qui explose puis gagne trop souvent restent des questions pour JP (rien de réglé
ici ; une borne ne se touche pas sans lui).
