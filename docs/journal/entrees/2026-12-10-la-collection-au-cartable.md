# 10 déc. 2026 — La collection du match à cartes, gardée au cartable

JP : *Commence la collection au cartable en attendant*. Le mode d'essai « Le match à cartes » garde maintenant sa collection d'une partie à l'autre, dans `cap82_cartable` (la part `jeu`, à côté des joueurs et des coachs ; la clé ne bouge pas).

- `js/collection.js` (neuf, pur) : les cartes de jeu (exemplaires, niveau), les charges d'adjoint, les jetons, deux bonus, le paquet ; relue bornée.
- `js/cartable.js` : `jeuDuCartable()` (lit sans écrire), `garderLeJeu()`.
- `js/match-cartes.js` : l'entre-deux sur la collection, la vue « Ta collection », la pochette ouverte carte par carte, les bonus au comptoir et à la fin.
- Ouvrir le mode n'écrit rien ; seuls les gestes écrivent (pochette, bonus, paquet, match joué).
- `check_sauvegardes` : 9 vérifications neuves (43, vertes).

Tranché par JP le 10 déc. 2026, tel que codé : le lot de départ (12 cartes, 40 jetons), ce qui se collectionne (jeu et conditions seulement), les jetons gardés d'une partie à l'autre, deux exemplaires au plus au paquet, les deux bonus et leurs prix (25, 40) ; les doublons en trop dorment pour l'instant.
