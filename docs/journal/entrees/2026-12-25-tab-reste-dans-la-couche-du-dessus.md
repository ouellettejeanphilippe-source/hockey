# Tab reste dans la couche du dessus

Suite de `2026-12-25-le-clavier-et-le-lecteur-d-ecran.md` : Sur table, Simulé et le match à cartes passés au même audit, à 390 px.

- **Tab sortait encore de Simulé et du salon du match à cartes** (6 fois sur 12 à reculons) : la garde ne connaissait que les `.modal-backdrop`. Tab et les flèches lisent maintenant la même `coucheDuDessus` (js/manette.js), le match à cartes compris, et Tab avance d'un élément à l'autre dans cette couche, en rond. La feuille d'un arrêt et le direct sous elle comptent pour une seule couche.
- Au sommaire d'un match, « AN » et « DN » prennent l'encre de la rangée : en or ou en gris sur la couleur du club, ils se lisaient à 1,1 à 3,8 pour 4,5 visés.

**Les juges** : dans `essai_arret`, Tab à reculons au salon, puis Tab et Maj+Tab à la feuille d'un arrêt.

**Laissé** : les cases vides du plateau de Sur table n'ont pas de nom pour un lecteur d'écran ; celles où l'on peut jouer en ont un.
