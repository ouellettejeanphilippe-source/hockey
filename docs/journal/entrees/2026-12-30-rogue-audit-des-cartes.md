# Rogue, bêta : les cartes du match passées au banc d'essai (30 déc. 2026)

JP : *continuer d'auditer, améliorer, autant les cartes, le sur glace*.

- Neuf : `scripts/mesure_plan.mjs`, ce que vaut une carte à son moment, contre ce moment vide, en buts attendus.
- Corrigé : Bousculer part enfin à « Une bataille » ; L'ombre, Couvrir et Le Two-way pèsent sur le trio qu'ils suivent ; une chance ratée au départ ne coupe plus tes lancers ; Ça brasse coupe leur élan ; l'ordre des cartes et le plan d'office (`valeurDe`).
- Réglé : L'ombre ×0,65, Couvrir et Le Two-way cinq minutes, Le plombier et But en DN sans coût, L'échappée un cran et 70 %.
- `check_plan` : chacun des douze moments voit partir des cartes ; une carte qui suit quelqu'un pèse sur son trio.

- `BETA=1 ROBOTS=malin GRAINES=64 mesure_run` : 121,5 points et 6 Coupes avant, 119,4 et 6 après (dans le bruit) ; les saisons qui explosent 14 → 19 % ; le galon du chapeau reste rouge, 98 → 91 % pour une borne de 85, il l'était déjà.
- Reste : à « Fin serrée », la carte choisie ne va pas au pointage dans 28 % des matchs où le moment arrive, et elle attend sans rien dire.

Décision et choix à juger : docs/decisions.md.

`check_dette` : le nouvel équilibre changeait le premier soir de sa graine, son homme se blessait et le compte n'avait qu'un soir. Il prend maintenant la graine d'après quand son homme ne joue pas ses dix matchs ; exigences et bornes inchangées.
