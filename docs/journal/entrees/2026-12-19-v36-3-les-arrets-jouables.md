# 19 déc. 2026 - Les arrêts jouables (V36, tranche 3 ; 4.95.0, à trancher par JP)

**Au match à cartes de la bêta, tu commences avec quatre cartes en main, tu en piges deux à chaque arrêt (sept au plus), les générales se jouent aussi à l'ouverture, et une carte qui attend son moment peut se tourner : elle va à la défausse, ton prochain trio reprend des jambes, tu piges.**

- js/combat.js (`MAIN_DEPART`, `PIGE`, `MAIN_MAX`, `TOURNER`, « Tourner la page » ; `Q_JEU`, `K_JEU`, `VOL_P` ; l'aumônier et le polissage piochent ; le robot), js/collection.js (le lot de quinze), js/match-cartes.js (les règles). Le pourquoi et le tableau des quatorze combinaisons : docs/refonte-v36-banque-de-cartes.md partie 11, docs/decisions.md.
- Juges : `mesure_main` (dans `tout.mjs`) : 0 % des arrêts sans décision, 31 % sans carte jouable, 24 % en désavantage (65 % et 81 % sans) ; `mesure_cartes` : +0,081 but par carte jouée ; `BETA=1 mesure_run` : 114,6 points, la Coupe 10 sur 64.
