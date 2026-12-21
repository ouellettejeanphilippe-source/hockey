# L'OV contre Sur glace : le gardien pèse 50 % (20 déc. 2026)

Pour l'agent des menus (js/cotes-sur-100.js). JP, le 20 déc., sur carte : le grand gardien doit voler les matchs, « Oui, comme NHL 94 ». Le moteur de glace ne change pas ; c'est l'OV de glace qui doit faire peser le GAR environ 50 %.

## Ce qui a été mesuré

- **33 paires de clubs-saisons**, de 1970 à 2025, avec des écarts d'OV de 0 à 20 (`enquete.mjs`, résultats bruts dans `paires.jsonl`).
- **Sur glace** : 100 matchs IA contre IA par paire (environ ±5 points), en alternant le côté. Chaque club est monté comme l'écran le monte, avec sa stratégie (`styleDuClub`).
- **Le moteur de saison** : 400 matchs par paire, `jouerExhibition(…, 'fois')`, 200 à chaque domicile (±2,5 points).
- **L'analyse** (`analyse.mjs`, sortie dans `analyse.txt`) : le logit de la part de victoires contre l'écart d'OV, puis une régression sur les écarts d'ATT, DEF et GAR.
- **Detroit–Montréal 1993-94**, seuls les gardiens changés (`gardiens.mjs`) : 200 matchs par variante.

## Les chiffres

| Écart d'OV | Sur glace | Moteur de saison |
|---|---|---|
| 5 | 65 % | 66 % |
| 10 | 77 % | 79 % |
| 20 | 92 % | 93 % |

Le poids réel dans la victoire (régression sans constante sur les écarts de cotes sur 100, normalisée) :

| | ATT | DEF | GAR |
|---|---|---|---|
| L'OV d'aujourd'hui | 40 % | 35 % | 25 % |
| Moteur de saison | 28 % | 42 % | 30 % |
| **Sur glace** | **29 %** | **21 %** | **50 %** |

Une fois l'OV retiré, le résidu de la glace suit l'écart de GAR : r = 0,73. PP : −0,01 ; PK : 0,32 (il contient le gardien) ; VIT : −0,30.

Detroit 1993-94 (ATT 91, DEF 91, GAR 72) contre Montréal 1993-94 (GAR 87, Roy à 17 Arrêts), 200 matchs par variante :

| Arrêts DET | Arrêts MTL | DET gagne |
|---|---|---|
| 7 | 17 | 53 % |
| 10 | 17 | 51 % |
| 10 | 10 | 77 % |
| 17 | 7 | 89 % |

C'est le gardien qui reçoit le plus de tirs qui décide : celui d'un club qui domine compte peu.

## Pour rejouer

```
node docs/enquetes/ov-glace-2026-12-20/enquete.mjs <racine du dépôt> <début> <fin> <matchs de glace> <sortie.jsonl>   # ≈ 2,5 s par match de glace
node docs/enquetes/ov-glace-2026-12-20/analyse.mjs <a.jsonl> [b.jsonl]
node docs/enquetes/ov-glace-2026-12-20/gardiens.mjs <racine> <N> <Arrêts DET> <Arrêts MTL>
```

Pour juger un nouvel OV de glace : refaire `analyse.mjs` avec les cotes nouvelles. Le poids du GAR dans l'OV devrait rejoindre celui que la glace lui donne (50 %), et la corrélation glace–OV monter au-dessus de 0,82.
