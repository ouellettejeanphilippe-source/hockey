# 25 déc. 2026 — Le numéro de version se pose à la fusion

**Une PR n'a plus de numéro de version, donc deux PR ouvertes ne se le disputent plus** (JP, sur carte : « Oui, à la fusion »).

- scripts/poser_version.mjs (neuf), .github/workflows/verifier.yml (`fusionner` pose le numéro après la fusion), scripts/check_version_pr.mjs (réécrit : la PR ne touche pas au numéro).
- L'historique des versions sort de sw.js (42 Ko que chaque téléphone téléchargeait) : docs/journal/versions.md, tel quel.
- Mesuré après « une PR ne passe que ce qu'elle touche » : Sur glace 12 à 14 min, tout 18 à 29 min ; un passage complet sur main, lancé à la main, vert en 22 min (la bêta rouge, non bloquante).
- Reste : confirmer que le passage de nuit part tout seul. GitHub lance ceux de ce dépôt avec 5 à 21 heures de retard (« Bâtir les données », cinq lundis).
