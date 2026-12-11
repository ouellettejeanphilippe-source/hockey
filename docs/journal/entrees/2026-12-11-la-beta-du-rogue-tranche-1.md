# 11 déc. 2026 — La bêta du Rogue au match à cartes, tranche 1

Le devis `docs/refonte-v35-beta.md`, tranche 1 : une saison bêta jouable aux cartes, qui se reprend au même arrêt. Un mode neuf, à côté du Rogue, qui ne bouge pas (`check_pareil` : 12/12 identiques à main).

- Le menu : « Rogue · bêta » ; la run se garde sous `cap82_beta` (dans `SUIVIES`, elle suit d'un appareil à l'autre).
- Ce soir : « Simuler » (le moteur d'aujourd'hui) ou « Au match » (aux cartes) ; un gros match, seulement « Au combat ». Leur intention du duel est leur carte d'ouverture de période.
- `R.enCours` garde la graine et chaque geste ; fermer et rouvrir ramène au même arrêt ; le match compte au sifflet (`check_reprise`, neuf : 2 graines, 18 coupures).
- Le banc de cinq pièces joue au match à cartes ; « fini pour la run » allumé ; « Passer à la fin » laisse le coach finir aux soirs ordinaires.
- `js/arret.js` : les gabarits de l'arrêt, sortis de `js/match-cartes.js` sans copie.
- Ajouté en route : la mort subite en séries au moteur à cartes (`mortSubite`), que `BETA=1 check_run` a attrapée.

Posé sans tranchage, à soumettre à JP : aucune situation du soir dans la bêta ; le blessé « fini pour la run » reste à l'effectif et au plafond ; sans collection, une collection neuve sert sans être gardée ; le robot `BETA=1` joue ses cartes au hasard.
