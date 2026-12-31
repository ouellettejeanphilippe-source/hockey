# Sur glace : ta saison sur tous tes appareils (31 déc. 2026)

JP, sur carte : « Ta saison sur tous tes appareils ». La saison courte de Sur glace et les bannières de tes Coupes passent par la synchro qui existe déjà (js/synchro.js, `cap82_glace_saison` dans `SUIVIES`).

- Les bannières voyagent dans la saison ; celles d'ici et celles reçues se rassemblent (`rassembler`, js/glace-coupe.js), aucune ne se perd, même quand on choisit la saison de l'autre appareil.
- L'affiche, les réglages et le match qui attend restent sur l'appareil.
- Une saison que la sauvegarde en ligne ne connaît pas encore reste ici et part à la passe d'après, sans conflit : c'est le cas de tout le monde à la mise à jour.
- Pas de rechargement au milieu d'un match de Sur glace : ce qui arrive attend la fin.
- Un match gardé dont le soir s'est joué sur l'autre appareil se finit, mais ne compte pas deux fois ; le sommaire dit « Ta saison a avancé ».
- Le menu nomme la saison quand il montre deux sauvegardes (« Sur glace, 7 matchs de saison »).

Une limite connue : un match commencé sur un appareil ne se continue pas sur l'autre. Jugé par `check_synchro`, `check_glace_saison` et `essai_synchro` (un téléphone et un ordinateur simulés, un faux GitHub).
