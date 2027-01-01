# L'OV sur toutes les stats, et l'OV des clubs tiré des joueurs (31 déc. 2026)

- L'OV d'un joueur compte toutes ses stats, dans tous les modes (`POIDS_DU_JOUEUR`, `STATS_DE_PLUS`, js/niveaux.js). Reinhart 96 à 88, Walman 84 à 74, Manson 78 à 85, Devon Toews 81 à 86 en 2025-26.
- L'OV d'un club vient de celui de ses joueurs (js/cotes-sur-100.js). La Caroline de 2025-26 : 77 à 81.
- `check_cotes100` : la règle « un cran de plus ne baisse jamais rien » se vérifie sur l'OV des joueurs, plus sur les cotes que l'ancien calcul lisait. Aucune borne touchée. Ses 33 duels sont rejoués sur la 4.538.0 (`paires_ov_glace.json`) : 0,83.
- Reste ouvert : le gardien de Sur glace en match (39 % mesuré, vers 30 % voulu).
