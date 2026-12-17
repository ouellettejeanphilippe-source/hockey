# 17 déc. 2026 · Sur glace à un doigt : le geste part à l'image même du lâcher (4.71.0)

JP, après l'essai de la 4.70.0 : *le jeu est pas assez snappy, aussi le mode à un doigt, ça doit être vif et instantané au relachement, tir, passe ou mise en echec*.

Ce qui traînait : le coup de doigt tenait le bouton de tir de 0,08 à 0,2 s pour le charger, puis le lâchait ; la passe partait au relâchement du bouton, 0,06 s plus tard.

- **`e.vif`** (js/physique.js) : une entrée de plus. La passe touchée et le tir partent au pas même de l'appui ; le tir se charge d'un coup à `e.force` (0 à 1).
- **Le coup de doigt** (js/sur-glace.js) ne dure plus qu'une image : tir, passe ou charge à l'image du lâcher. La force du tir suit la vitesse du doigt, jusqu'au frappé chargé à `COUP.fort` 1,2 px/ms.
- **Plus facile à déclencher** : `COUP.vite` 0,5 → 0,3 px/ms, `court` 22 → 14 px. Mes chiffres.

Pas jugé : le doigté sur un vrai téléphone.

## Aux boutons aussi (JP, sur carte : *la passe et le patin*)

- **La passe part à l'appui du bouton.** La passe dosée de la 4.69.0 (tenue, elle partait au relâchement) retardait toute passe d'un dixième de seconde : `PASSE.tape`, `plein`, `fort`, `espace`, `s.dose` et le relâchement de l'IA sont partis. `e.vif` ne sert plus qu'au tir. Restent `PASSE.tendue`, `pointe`, `detour`, `couvert`.
- **Le patin** : `PATIN.accel` 14 → 18 m/s², `frein` 18 → 24 ; la pointe ne bouge pas (35 km/h mesurés). De la pointe à l'arrêt : 0,38 s sur 1,25 m ; les bornes du juge du frein sont baissées en conséquence (0,4 s → 0,3 s, 1,5 m → 1 m), une borne baissée, dite ici.

`check_physique` 246 vertes, `tout.mjs`, `check_mort`. IA contre IA, 20 matchs : 2,8 buts par match (3,4 avant le patin plus fort), 17,0 changements de club par minute : à surveiller, les défenseurs referment plus vite.
