# 12 déc. 2026 · La géographie (V35, mécanique 9 sur 14)

JP : *Fais les toutes.* Neuvième des quatorze mécaniques neuves de la banque de cartes.

- **Un module neuf, `js/geographie.js`** (pur, dans la coquille de `sw.js`) : les 44 franchises des données, chacune sa ville, sa province ou son État, ses coordonnées, son altitude et son fuseau ; une franchise déménagée garde son code (QUE et COL, WIN et WPG). Trois lectures : `lieuDe`, `distanceKm`, `entreDeux` (voisins à 650 km au plus, même région, l'écart de fuseaux).
- **Ta ville** : hors du Rogue, celle de ton club ; au Rogue, ton club n'a pas de ville, alors il prend celle du club de ton entraîneur (`ville`, passé au match par js/run.js). À revoir si JP veut que ton club ait sa propre ville.
- **Cinq cartes** : L'air des Rocheuses ⛰ (chez toi au-dessus de 1 000 m : leurs jambes partent), L'invasion des visiteurs 📯 (chez un voisin, la foule est à toi), La bataille de la province 🤼 (même province ou État : la foule en feu des deux côtés), Le décalage 🕐 (chez toi, contre un club à deux fuseaux ou plus), Le chauffeur d'autobus 🚐 (chez un voisin, pas de route dans les jambes).
- Les divisions (La rivalité de division) demandent une ligue de la run en divisions : pas fait.

Mesuré : 48 matchs de robots (Calgary-Edmonton, Colorado-Vancouver, Rangers-Islanders, Montréal-Vancouver) : aucune erreur, chaque carte offerte une quarantaine de fois ; Calgary-Edmonton à 282 km, en Alberta.
