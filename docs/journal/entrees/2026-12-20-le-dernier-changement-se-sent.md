# 20 déc. 2026 - Le dernier changement se sent (4.166.0)

**Au match à cartes, jouer sur la route se sent maintenant : leur robot, qui choisit après toi et lit le genre de ta carte, répond à ton attaque environ 15 points plus souvent que chez toi (+16, +22 et +12 sur trois jeux de graines ; avant, de 0 à 7). Quand aucune de ses cartes n'y répond, il joue trois fois sur dix son option d'office qui la gêne, au lieu de tourner la page.** JP, 19 déc. 2026, sur carte : *renforcer leur robot*.

- js/combat.js (`REGLE.LIT_OFFICE`, `robotChoisit`), scripts/check_dernier.mjs (huit runs de quarante soirs, la même borne de 10 points, 80 s). Le pourquoi et les mesures : docs/decisions.md.
- Juges : `check_dernier`, `mesure_main`, `check_arret` ; en bêta à 256 graines, la Coupe du malin passe de 35 à 37 sur 256, ses points de 116,1 à 115,8.
