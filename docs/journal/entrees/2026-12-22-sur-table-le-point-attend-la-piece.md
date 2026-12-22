# 22 déc. 2026 - Sur table : le point du porteur attend aussi la pièce

**Une seule rondelle à l'écran à chaque image. Une pièce qui patine vers une rondelle libre la recevait quand le pas tombait, pendant que sa glissade courait encore : son point voyageait avec elle, jusqu'à deux cases de la rondelle (le smoke de Sur table, une fois en cinq, main compris). Le point attend maintenant la glissade de la pièce comme celle de la rondelle.**

- js/plateau.js : `pointRetenu` attend aussi les transitions de la pièce qui porte le point (pas une animation sans fin).
- La reproduction : `LENT=4 node scripts/smoke_table.mjs` fait glisser les pièces quatre fois plus lentement, la rondelle et les minuteurs à leur vitesse. Rouge sur main (73 images, jusqu'à 6 cases), vert ici (0 écart) ; le CI la passe. La vérification (une case et demie au plus) ne bouge pas.
- Dix passages du smoke de suite, verts, 0 écart ; deux de plus ralentis, verts. Version 4.300.0.
