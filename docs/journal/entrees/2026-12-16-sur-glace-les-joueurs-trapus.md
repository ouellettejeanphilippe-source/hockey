### 16 déc. 2026 · Sur glace : les joueurs trapus, en aplats

JP : *plus beau aussi*. Trois essais de sprites lui ont été montrés (A, B, C, derrière `STYLE`) ; il a choisi sur carte **« A, trapu et en aplats »**, à finir : le chandail foncé à éclaircir, le joueur vu de face.

**Ce qui clochait dans A** : en marine, le joueur restait une masse sombre (le casque, le pantalon et les gants étaient le chandail assombri, les traits entre deux membres du noir sur du foncé) ; de face, la tête, les bras et le manche cachaient le chandail.

**Ce qui change**

- **A est le rendu** (scripts/sprites/rendu.mjs → js/sprites.js) : la tête grossie (`TETE` 1,32), les jambes raccourcies (`COURT` 0,9), les épaules élargies ; des aplats de trois tons ; le contour posé dehors, noir en bas et à droite, teinté du chandail du côté de la lumière ; le manche souligné ; l'ombre en ellipse pleine ; la foulée qui s'attarde au coup de patin (la même courbe, la phase resserrée vers ses extrêmes ; `FOULEE` du moteur n'a pas bougé). La bascule `STYLE`, les essais B et C, l'ancien contour et l'ombre tramée sont partis ; la lettre `L` aussi (la lame est au patin).
- **De face** (`VERS_NOUS`) : vers le bas de l'écran, le torse se redresse de 0,3 rad et les mains descendent de 14 cm ; le chandail et sa bande se voient sous la tête.
- **Le chandail foncé** (js/sur-glace.js : `ton`, `chandails`, `teintesDe`) : une rampe ne fait plus que foncer, elle monte vers le jaune et descend vers le bleu ; sous une clarté de 0,24 (`FONCE`) le ton clair monte plus fort et le trait entre deux membres (la lettre neuve `i`) s'éclaircit au lieu de foncer. La bande (les épaules, l'ourlet, les bas) et les gants prennent la couleur du club qui tranche sur le chandail : son liseré, sinon son encre (Toronto : du blanc, plus un liseré marine sur du marine). Le casque porte la vraie couleur du club (il était assombri de 45 %), le pantalon son ombre. Les locaux restent en blanc. Trois lettres neuves : `c`, `i`, `E`.
- Le gardien suit : le même contour, les mêmes teintes, la même ombre ; ses proportions n'ont pas changé.

**Le poids** : js/sprites.js 178 651 → 174 160 octets (gzip 40 816 → 42 962).

Les images : `sprites-A-finale.png` (aujourd'hui / A finale, ×1, ×3, ×6), `joueurs-avant-*.png` et `joueurs-apres-*.png` (en jeu, 1280 × 720 ×2).

Vérifié : `tout.mjs` (40 scripts), `check_mort`, `check_physique` (la lame dessinée du côté de la lame du moteur). Pas vérifié : à 390 px sur un vrai téléphone (un pixel de sprite par pixel d'écran) ; la manette en main, la foulée en mouvement (jugée sur planches et sur images fixes) ; chaque club (une dizaine vus : un liseré rouge sur du marine passe au blanc, à trancher par JP) ; `essai_poids`. Ce qui cloche encore : dos à nous, le bâton reste caché derrière le corps, comme avant ; de face, les jambes se devinent plus qu'elles ne se voient.
