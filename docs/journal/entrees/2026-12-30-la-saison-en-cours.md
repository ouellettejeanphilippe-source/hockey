# La saison 2026-27 dans tous les modes (30 déc. 2026)

JP : *amener la saison en cours dans tous les modes de jeu […] on la considère comme complète par équipe selon le nombre de matchs joués de l'équipe*. 845 fiches, 32 clubs, leurs vrais salaires, coachs, numéros, fiches et 74 visages neufs. Aucun shard d'une autre saison ne bouge. La règle et les mesures : `docs/decisions.md`.

L'Action du lundi relit la saison et tout ce qui en dépend ; jamais essayée sur GitHub, seulement ici, étape par étape. Réparés en route : `scripts/coachs.mjs` (l'API rend au plus 1 000 lignes à la fois, il perdait 829 clubs), `scripts/portraits.mjs` (`--ids` ajoute à la liste), `scripts/numeros.mjs` (une saison à la fois).

**Tranché par JP, sur carte** (« Oui, le mieux possible ») : `check_run`, graine 7, « Ranger au mieux », trouvait 2 joueurs hors position pour une borne de 1 ; il en accepte plus d'un seulement si ces joueurs-là ne peuvent pas faire mieux. Le tirage a changé avec la saison ajoutée, et ces 18 joueurs-là ne peuvent pas faire mieux que 2. Sur 64 graines, aucun hors position 47 fois avant et 47 fois après ; deux ou plus, 1 fois avant et 6 après.

**Reste** : les photos d'action de 2026-27, une série de cartes à elle (l'Aurore de 2025-26 pour l'instant).

`check_tour` compte ses prolongations sur 400 paires plutôt que 200 (une vingtaine de prolongations, dix points d'écart d'un tirage à l'autre), et `check_dire_plus` regarde dix soirs plutôt que quatre. Aucune borne n'a bougé.
