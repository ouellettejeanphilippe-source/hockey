# Sur glace : moins de lag sur tablette et cellulaire (29 déc. 2026)

JP : *moins de lag sur tablette ou cell*.

Mesuré en match, en Nouveau : 9 à 10 canevas neufs par image (un corps, des jambes, un fondu par joueur, jetés aussitôt), et la glace, un canevas plus grand que l'écran, rayée à presque chaque image par les traces de patins. Une carte graphique recopie alors la surface au complet.

- **Les joueurs** (js/glace-nouveau.js) : un patron par pose, partagé par tout le club ; la teinte et le numéro se posent en mémoire ; les canevas se recyclent. 0,1 à 0,2 canevas neuf par image. L'image est la même (moins de 50 pixels d'écart sur 1,3 million).
- **Les traces** (`rayer`, js/sur-glace.js) : elles se peignent à l'écran, puis vont à la glace par lots de 30 images.
- **La foule** : qui bouge se tire dix fois par seconde, pas à chaque image.
- **La tablette** : au doigt, l'image s'arrête à 2,2 millions de pixels (`PIXELS_AU_DOIGT`) ; 800 × 1220 en peignait 3,9. Un cellulaire ne change pas.

Au banc (horloge pas à pas, même match) : le script d'une image de 14 à 11,7 ms sur tablette, à 8,9 avec l'image plafonnée ; de 9,5 à 8,4 au cellulaire, et les pires images de 24 à 21 ms. Le ramasse-miettes, de 0,75 à 0,2 ms. Pas mesuré : un vrai appareil, avec sa vraie carte graphique.

`essai_glace_fluide` joue maintenant un vrai match et compte les deux : au plus un canevas neuf par image, et la glace rayée dans une image sur dix au plus.
