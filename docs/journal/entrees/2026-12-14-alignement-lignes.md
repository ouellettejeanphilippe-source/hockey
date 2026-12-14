# 14 déc. 2026 — Alignement › Lignes, et la revue du studio (le paquet qui se bâtit, tranche 2d, troisième part)

**Au Rogue · bêta, Alignement › Lignes dit, sous chaque trio et chaque paire, les deux cartes qu'il offre quand il saute ; touchée, la vraie carte et qui la porte.** JP, 14 déc. : *continuer, aussi, utilise ton claude game studio […] pour tester et améliorer*.

- js/run-scenes.js `offresDe`, `ficheDeLOfferte`, la rangée des offres ; js/combat.js `offresDesJoueurs` (tirée de `cartesDuClub` : l'écran et l'arrêt lisent la même liste, la carte forte comprise) ; sw.js 4.26.0. Pas une refonte : rien ne part, le tableau garde ses chiffres (docs/refonte-v35-paquet-2d-3.md).
- **Posé à JP** : la maquette dessine deux faces à côté des joueurs ; livré en noms, la face au toucher (à 50 px, le carton ne se lit pas). Sa réponse est attendue.
- **La revue du studio** : `rogue-ux` a rendu huit constats sur les deux pages, sept corrigés (le remplaçant d'un blessé dans les offres, la carte forte, la fiche et le joueur tenu, les gestes visibles à 360 × 640, le focus au clavier, « Aucune au paquet », la pile lue par un lecteur d'écran). `qa-tester` s'est arrêté sans rapport ; ses essais faits à la main.
- **Un bogue de #487 trouvé et corrigé avant sa fusion** : le geste de la fiche du Paquet portait le nom de celui de l'Album du Club et l'écrasait. Renommé `voir-jeu` ; `check_neuf` gagne « aucun geste de la coquille n'est écrit deux fois » (101 gestes).
- Mêmes dés : les graines 7 et 11 du bâtisseur jouent la même saison de bêta sur la branche et sur main (les matchs comparés un à un).
- Pas fait : Mon club › Classeur, les jambes sur 100 ; un juge « l'écran offre ce que l'arrêt offre » ; les deux pages ne sont pas dans `check_scene`.
