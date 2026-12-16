# Les sprites de Sur glace — le rendu

`node scripts/sprites/rendu.mjs` réécrit `js/sprites.js`. Pour regarder une partie de la planche :
`DIRS=S,E POSES=repos,tir node scripts/sprites/rendu.mjs --apercu /tmp/x.png` (`GARDIEN=1` pour le gardien, `ECHELLE=8` pour agrandir).

## Comment c'est fait

Comme les sprites précalculés des années 90 : un joueur en volumes, posé, vu de trois quarts, réduit en pixels.

- **Le modèle** (`modele`) : le bassin, le torse (le chevron et le passepoil), les épaulettes,
  la tête (le casque, le visage), les jambes (le pantalon, les bas rayés, la bottine, la lame), les bras, les gants, le
  bâton. Les genoux et les coudes se plient par cinématique inverse (`ik`) : une pose ne dit que le bassin, l'inclinaison
  et la torsion du torse, les chevilles, le pommeau et la lame du bâton ; les mains suivent le bâton. Le gardien
  (`gardien: true`) prend les jambières, la mitaine, le bloqueur, le masque et la palette.
- **La foulée** (`foulee`, `jambeDeFoulee`) : une seule courbe de la phase (0 à 1, la même que `s.foulee` du moteur,
  `FOULEE` de js/physique.js) donne les huit images ; la jambe tendue, c'est le coup de patin. Change la courbe, pas une image.
- **Les poses** (`POSES`, `POSES_GARDIEN`) : en mètres, le corps regarde +y, x à sa droite, z en haut. La lame posée sur
  la glace est écrite à un mètre devant ; le rendu la ramène aux quatorze pixels du jeu dans chaque direction.
- **La vue** : la hauteur raccourcie de `HAUTEUR_VUE`, la profondeur du sol de `PROFONDEUR`, le joueur grossi de `GROS`
  et épaissi de `EPAIS` (la glace, elle, reste à l'échelle). Les patins à l'ancre (24, 40) de l’image de 48 × 60.
- **Planche A** (16 déc. 2026) : huit directions pour les deux postes. Les jambes gardent leur longueur et le casque
  suit le centre de la tête projetée. Les motifs de `casque` gardent le reflet, la visière et la grille lisibles.
  De face, le patineur se redresse et baisse les mains (`VERS_NOUS`) :
  sinon la tête, les bras et le manche cachent le chandail. La foulée s'attarde au coup de patin (les images tirées de
  la même courbe, la phase resserrée vers ses extrêmes).
- **Les pixels** (`image`) : 4 × 4 échantillons par pixel ; la matière la plus présente le prend (le bâton et la lame
  comptent triple, sinon ils disparaissent) ; la lumière (`LUMIERE`) choisit le ton clair, moyen ou sombre de la
  matière (`MAT`, `SEUILS`), en aplats (`finir` range un ton isolé) ; le contour se pose DEHORS, autour de la
  silhouette : `k` en bas et à droite, `c` (teinté du chandail) du côté de la lumière ; un membre devant un autre
  marque le pixel de derrière (`i` sur le chandail, `k` ailleurs) ; le manche est souligné de `E` ; l'ombre est une
  ellipse pleine de `o` sous les patins.

## Les lettres

Celles de `apercu.mjs` (`LEGENDE`), teintes aux couleurs du club par `teintesDe` (js/sur-glace.js) : `k` contour ·
`J j d` chandail · `c` son contour éclairé · `i` le trait entre deux de ses membres · `T` bande du club · `W` masque ·
`S s` peau · `H h` casque · `P p` pantalon et gants · `K` patin et lame · `B` manche · `E` son trait · `b` ruban ·
`Q q` jambières · `o` ombre.

Les teintes (`ton`, `chandails`, `teintesDe`) : une rampe monte vers le jaune et descend vers le bleu ; sous la clarté
`FONCE`, un chandail est foncé : son ton clair monte plus fort et `i` s'éclaircit au lieu de foncer. La bande et les
poignets prennent la couleur du club qui tranche sur le chandail (son liseré, sinon son encre) ; le casque porte la vraie
couleur, le pantalon son ombre.

## Retoucher

Une pose se change dans `POSES` ; une matière ou un ton dans `MAT` ; une proportion dans `modele`. Rends l'aperçu,
regarde-le à côté d'une planche des NHL classiques (la silhouette, la foulée, le bâton, la tête de quatre ou cinq pixels),
puis réécris `js/sprites.js`. `RECHERCHE.md` garde ce que la recherche a rapporté sur le pixel art de 16 bits.

## Les appuis

La jambe qui pousse ouvre le patin vers l’extérieur. Au retour, le pied passe près de la hanche, puis reprend contact avec la glace. La rotation des épaules compense le déplacement du bassin. Les gants suivent le manche et la lame conserve sa position sur la glace. Pour voir les deux extrêmes, comparer patin1 et patin5 en SE et en SO.

Les volumes portent un axe et un rayon. Le rendu projette leurs limites avant de lancer les rayons de chaque pixel. La chute garde le calcul complet, car le corps couché change de repère.
