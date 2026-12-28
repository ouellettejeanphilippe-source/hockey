# 28 décembre 2026 — un plan de match, choisi avant (V43)

JP : *sélectionner les « cartes du match » en amont, car c'est pas compréhensible pour le joueur in the game*. Le devis : `docs/refonte-v43-plan-de-match.md`.

- **Parti** : l'arrêt et sa feuille (js/arret.js), la main, la pige, le brassage, le budget, qui saute, le paquet de vingt, la reprise au même arrêt, le brouillard sur leurs cotes.
- **Neuf** : dix moments, une carte chacun, gardés d'un match à l'autre ; elles partent toutes seules (js/plan.js). La carte propose son porteur, tu en nommes un autre. L'adversaire a son plan. Sous la glace, la carte qui part et ce qu'elle donne, et dix pastilles.
- **Resté** : les 68 cartes et leurs effets, les pochettes, les jambes, l'élan, les rencontres, la glace debout.
- **Réparé en route** : la chance affichée promettait deux fois trop de buts ; un joueur nommé ne sautait jamais en avantage ; le banc local ne répondait pas mieux que le visiteur.
- **Juges** : `check_plan` et `essai_plan`, neufs ; ceux de l'arrêt et de la main retirés avec leurs règles, au oui de JP.
- **Trouvé au dernier passage** : sur un petit téléphone ou couché, le plan ne défilait pas et ses derniers moments étaient hors d'atteinte ; `check_scene` le juge à 360 × 640. « Ça brasse » restait vide pour un club sans dur à cuire : Bousculer est sa carte de base.
- **La suite** (JP, sur carte : *Oui, une séquence à la fois*) : une place de séquence sous les dix moments, dans la PR d'après.
- **La chance de but écrite** : le `REPONSE_D_EUX` de la PR 810 est remplacé par `K_REPONSE`, mesuré sur le plan.
- **À trancher par JP** : les petits choix listés au devis.
