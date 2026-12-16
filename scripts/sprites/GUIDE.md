# Sur glace · l’atelier des joueurs

La silhouette doit se lire sur le téléphone. Le casque entre dans les épaules, la bande du chandail traverse la poitrine et les bas blancs séparent la culotte des patins. Une seule ligne bleu nuit borde le corps. La glace reste visible entre les appuis.

## Dessiner

Dans `rendu.mjs`, les rangées de `CASQUES`, `MASQUES` et `CHANDAILS` décrivent la face, les trois quarts avant, le profil, les trois quarts arrière et le dos. Le point laisse voir ce qui est dessous. Chaque lettre prend sa couleur dans `apercu.mjs` à l’atelier et dans `teintesDe` pendant le match.

Les épaules donnent la largeur. Le transfert de poids déplace le haut du corps et la culotte. Les huit entrées de `PAS` donnent l’écart latéral, l’avance et la hauteur d’un pied en pixels. L’autre pied suit quatre images plus tard. La chute a son propre dessin. Le gardien s’abaisse en papillon et lève le gant du côté de l’arrêt.

## Vérifier

- `node scripts/sprites/rendu.mjs --apercu /tmp/joueurs.png` affiche les gauchers. Utiliser `MAIN=D` pour les droitiers et `GARDIEN=1` pour les gardiens.
- `DIRS=S,SE,E,NE,N POSES=glisse,patin1,patin5 ECHELLE=5 node scripts/sprites/rendu.mjs --apercu /tmp/appuis.png` compare les deux poussées.
- `node scripts/sprites/rendu.mjs` réécrit les 320 images de `js/sprites.js`. Les cases font 48 × 60 et l’ancre est à (24, 40).
- `node scripts/check_physique.mjs` vérifie les directions, les marges et la position de la lame. Voir aussi la boucle à la taille du jeu pour juger les silhouettes.
