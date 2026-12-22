# 22 déc. 2026 - Sur glace, la passe menée là où il va, et l'aimant

**Sur glace : ta passe va où ton receveur va, sur sa palette, plus dans son dos ; elle ne le mène plus hors-jeu à l'entrée de zone ; la rondelle s'aimante un peu à la palette** (JP : *Les passes doivent aller où le joueur va, pas où il est* ; *Passer en zone offensive réussi jamais* ; *la puck devrait légèrement s'aimanter*). Les choix de jeu sont ceux de l'assistant, par délégation (docs/decisions.md). Étiquette `attends-moi` : les 60 matchs finaux attendent le profil `jp` de l'humain simulé.

- js/physique.js `passer` (la palette, le vol vrai `RONDELLE.pose`, pas à travers son corps `PASSE.devants`/`cotes`, la bleue `ENTREE`), la prise tendue devant lui seulement pour la tienne (`PASSE.devant`, `R.passeToi`), ton receveur sur son erre tant que le pouce n'a pas bougé (`entreesDe`), `AIMANT` et `aimanter` (ses constantes, coupé à 0, plafonné à 0,5 m).
- Juges : `check_passe` (au pouce figé, 24 matchs, puis en travers et à contresens, et la cote Passe), `check_aimant` (les cas exclus ne dévient pas d'un millimètre), tous deux dans verifier.yml. Version 4.329.0.
