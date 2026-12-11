# 11 déc. 2026 — La bêta du Rogue au match à cartes, tranche 1

Le devis `docs/refonte-v35-beta.md`, tranche 1 : une saison bêta jouable aux cartes, qui se reprend au même arrêt. Un mode neuf, à côté du Rogue, qui ne bouge pas (`check_pareil` : 12/12 identiques à main).

- Le menu : « Rogue · bêta » ; la run se garde sous `cap82_beta` (dans `SUIVIES`, elle suit d'un appareil à l'autre).
- Ce soir : « Simuler » (le moteur d'aujourd'hui) ou « Au match » (aux cartes) ; un gros match, seulement « Au combat ». Leur intention du duel est leur carte d'ouverture de période.
- `R.enCours` garde la graine et chaque geste ; fermer et rouvrir ramène au même arrêt ; le match compte au sifflet (`check_reprise`, neuf : 2 graines, 18 coupures).
- Le banc de cinq pièces joue au match à cartes ; « fini pour la run » allumé ; « Passer à la fin » laisse le coach finir aux soirs ordinaires.
- `js/arret.js` : les gabarits de l'arrêt, sortis de `js/match-cartes.js` sans copie.
- Ajouté en route : la mort subite en séries au moteur à cartes (`mortSubite`), que `BETA=1 check_run` a attrapée.

Posé sans tranchage, à soumettre à JP : aucune situation du soir dans la bêta ; le blessé « fini pour la run » reste à l'effectif et au plafond ; sans collection, une collection neuve sert sans être gardée ; le robot `BETA=1` joue ses cartes au hasard.

**Les situations du soir au match à cartes (JP : *les brancher avant de livrer*).** Les moments et les lancées de ce soir sont posés sur les copies du match à cartes ; le dos-à-dos est éreintant (robustesse à plein, blessure ×1,5) ; l'arrêt dit chaque situation qui change le match. Un même soir a la même situation, simulé ou aux cartes (`check_reprise`, 10/10). Le joueur « fini pour la run » reste à l'effectif et au plafond (JP).

**Le devis des familles de cartes** (`docs/refonte-v35-familles.md`) : JP, 11 déc. 2026 : *des cartes de personnels, des cartes de joueur, des cartes d'adjoints et coach, et des cartes autres (stratégies, jeux, consommables, salaires, upgrades de cartes, etc.) … similaires aux premières version du roguelike, mais mieux* ; *aussi les événements* ; *pigées par le "dm" de la saison*. Ses questions sont posées à JP.
