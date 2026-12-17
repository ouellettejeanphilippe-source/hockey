### 16 déc. 2026 · Sur glace : les boutons du téléphone en losange (4.52.0)

JP, à l'essai sur son téléphone : *les boutons du sur glace sur mobile, sont pas utilisables efficacement* ; sur carte : *en losange, comme une manette*.

**Mesuré avant** (à la taille d'un Pixel 7, 412 × 839) : quatre boutons empilés en colonne sur le bord droit, sur 270 px de haut, de 48 à 76 px (le mot « Changer » débordait du plus petit), par-dessus le radar ; aucun repère pour le bâton de gauche tant qu'on ne touchait pas.

**Ce qui change** (js/sur-glace.js, style.css)

- **Le losange** (`.sg-doigt`, une grille de 3 × 3) : quatre boutons de 72 px sous le pouce droit, Changer en haut, Échec à gauche, Tir à droite, Passe en bas. Les anciennes tailles (`.sg-rond-changer` 48 px, `.sg-rond-echec` 56 px, `.sg-rond-tir` 76 px) sont parties.
- **Le bâton au repos** (`TACTILE`, `POUCE`) : sur un écran qu'on touche, un anneau pâle en bas à gauche dit où poser le pouce ; le bâton se pose toujours où le doigt touche.
- **Le radar** monte sous le bouton du haut quand on joue au doigt : le losange tient le bas.

Vérifié : `tout.mjs`, `check_mort`, une capture à 412 × 839. Pas vérifié : un vrai pouce sur un vrai téléphone.
