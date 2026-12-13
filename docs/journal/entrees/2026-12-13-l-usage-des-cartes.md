# 13 déc. 2026 — L'usage des cartes (le paquet qui se bâtit, tranche 2a)

**Au match à cartes, les cartes de tes joueurs ne sont plus pigées : tu vois celles du trio et de la paire qui sautent. Une carte forte ne sert qu'une fois par match.** JP : *certaines utilisables toujours, d'autres avec max utilisations* ; *offertes quand leur joueur saute*.

- js/combat.js `usageDe`, `cartesDuClub`, `REGLE.DU_CLUB` 2 ; le paquet d'office n'a plus de cartes de badge ni de bourre (`CARTES_DU_TRAIT` part) ; une carte « une fois par match » jouée sort du match (89 cartes) ; js/arret.js dit l'usage de chaque carte ; sw.js 4.21.0.
- Mesuré en paires (12 cartes, 200 matchs chacune) : 4,93 → 5,29 buts par match, les cartes 15,8 → 17,4 % des buts, 7,2 cartes jouées par club, aucune dominante. Sur 96 saisons du bâtisseur en bêta, mêmes graines : 113,8 → 113,2 points ; en séries, 0,6 → 0,4 ronde gagnée, 2 → 0 Coupe (les séries de la bêta étaient déjà trop dures : 4 à 12 Coupes sur 64 visées au Rogue).
- Tranché le même jour, pas encore codé (docs/refonte-v35-paquet.md § 3.8 et 3.9) : une carte vise un joueur, une unité ou le club, pour vrai ; eux en flou, toi en clair, levé par des cartes, des événements, certains coachs et adjoints ; toucher, lire, puis « Jouer ».
- `tout.mjs` (39), `check_mort`, `check_reprise` (10), `check_run` et `BETA=1 check_run` (40) verts.
