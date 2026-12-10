# 10 déc. 2026 — La synchro des sauvegardes, plus souvent

JP : *que la synchro des saves se fasse assez fréquemment que t'aies le moins possible deux saves en même temps*.

- **Avant** : on recevait à l'ouverture et au retour sur la page ; on envoyait quand la page se cachait, ou en jouant après une demi-minute de calme, au plus tard cinq minutes. Un appareil laissé ouvert ne recevait rien, et un envoi pouvait traîner cinq minutes : deux sauvegardes avançaient chacune de leur côté.
- **Maintenant** (`suivreLaSynchro`, js/synchro.js) : un appareil visible et calme relit le Gist chaque minute (`REGARDER_MS`) ; ce qui bouge part après dix secondes de calme (`PAUSE_MS`), au plus tard après une minute (`AU_PLUS_TARD_MS`) ; la page qui se ferme envoie (`pagehide`) ; le retour du réseau relance une passe (`online`). Au plus quelques centaines de requêtes à l'heure (GitHub en permet 5 000).
- **Vérifié** : `check_synchro` (49 vérifications) et `essai_synchro` (19, dans un navigateur) verts. **Pas mesuré** : le nombre de conflits avant et après, sur de vrais appareils.
- **Reste** : deux appareils joués dans la même minute se rencontrent encore au menu, qui fait choisir.
