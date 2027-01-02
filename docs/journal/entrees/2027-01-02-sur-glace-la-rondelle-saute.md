# Sur glace : la rondelle qui saute, l'aimant et les arrêts (2 janv. 2027)

- JP : *La puck se teleporte, pis le magnétisme wdt weird, les arrêts aussi*. Cinq causes trouvées et corrigées (le détail dans `docs/decisions.md`), dont une de la PR 911, la veille.
- Mesuré, 4 matchs simulés : 68 sauts par match avant, 9 après ; la rondelle ne courbe presque plus vers le bâton avant d'être touchée (3,3 m/s, puis 0,4).
- Un test neuf, `check_glace_saut`. Deux de `check_physique` ajustés avec l'accord de JP (sur carte) : l'enclave à 17 % au lieu de 19, et les passants hors de la scène du défenseur battu.
- Se pose par-dessus « les corps élastiques » du même jour. Rien d'essayé sur un vrai téléphone.
