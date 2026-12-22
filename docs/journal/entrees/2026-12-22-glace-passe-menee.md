# 22 déc. 2026 - Sur glace, la passe menée là où il va

**Sur glace : ta passe va où ton receveur va, sur sa palette, plus dans son dos ; elle ne le mène plus hors-jeu à l'entrée de zone** (JP : *Les passes doivent aller où le joueur va, pas où il est* ; *Passer en zone offensive réussi jamais*). Les choix de jeu sont ceux de l'assistant, par délégation ; l'aimant essayé est retiré (il déviait de 1 cm et coûtait des passes de l'IA dans l'enclave), et JP a choisi à la place le geste du bâton qui va chercher la rondelle (une PR à part ; docs/decisions.md). Étiquette `attends-moi`.

- js/physique.js `passer` (la palette, le vol vrai `RONDELLE.pose`, pas à travers son corps `PASSE.devants`/`cotes`, la bleue `ENTREE`), la prise tendue devant lui seulement pour la tienne (`PASSE.devant`, `R.passeToi`), ton receveur sur son erre tant que le pouce n'a pas bougé (`entreesDe`).
- Juge : `check_passe` (au pouce figé, 24 matchs, puis en travers et à contresens, et la cote Passe), dans verifier.yml. Le profil `jp` de l'humain simulé (b641a765). Version 4.329.0.
