# Cartes à composer

![Même cadre pour deux équipes](duo.png)

![Les six essais avec les images du jeu](six.png)

Les planches servent à la revue. Certaines photos du jeu proviennent d’une autre saison. Chaque modèle tient dans trois fichiers, sans page HTML. Les six fiches remplacent les coordonnées approximatives de la série voisine pour ces cadres uniquement.

- Le PNG contient le décor imprimé et une seule ouverture alpha. Le logo, la photo et les lettres sont ajoutés à part.
- Le PNG suffixé -rgb encode les trois zones de couleur par canal. Le noir protège le décor fixe. Le masque est lu uniquement lors de la préparation de la palette.
- Le JSON décrit le format, la palette de départ et les placements en pixels. photo donne le coin supérieur gauche puis la largeur et la hauteur. Le logo est centré en x et y dans une boîte de largeur w au format 3:2 des écussons du dépôt. Les textes ont leur centre horizontal en x, leur ligne de base en y, une largeur w et un corps h. Les angles rot et sk sont en degrés. La couleur c est une encre fixe ou un indice dans colors. example contient les valeurs de démonstration, à remplacer par celles du jeu.

## Exemple avec Canvas 2D

Utiliser un contexte de travail distinct pour chaque cadre mis en cache. Le contexte de sortie est dédié à la carte entière. Les images doivent être décodées et accessibles en lecture de pixels. Le module ne charge aucune ressource externe.

```js
import { teinter, composer } from './carte.mjs';

async function exemple(racine, dossier, ctx) {
  const lire = async url => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  };
  const fiche = await (await fetch(dossier + '1970.json')).json();
  for (const nom of new Set(fiche.labels.map(a => a.font))) {
    const police = new FontFace(nom, 'url(' + racine + 'fonts/' + nom + '-latin.woff2)');
    document.fonts.add(await police.load());
  }
  const [base, masque, photo, logo] = await Promise.all([
    lire(dossier + fiche.frame), lire(dossier + fiche.mask),
    lire(racine + 'img/mugs/8471679.webp'), lire(racine + 'img/logos/MTL.svg')
  ]);
  const couleurs = ['#102a56', '#f44345', '#fff4db'];
  const travail = new OffscreenCanvas(fiche.width, fiche.height);
  const cadre = teinter(travail.getContext('2d'), fiche, base, masque, couleurs);
  ctx.canvas.width = fiche.width;
  ctx.canvas.height = fiche.height;
  composer(ctx, fiche, {
    cadre, photo, logo, couleurs,
    textes: { player: 'CAREY PRICE', team: 'CANADIENS', city: 'MONTRÉAL', position: 'GARDIEN' },
    encres: { city: '#fff', position: '#fff' }
  });
}
```

Les chemins racine et dossier se terminent par une barre oblique. Utiliser les noms de champs de chaque exemple. Pour une photo en match, passer foyer entre 0 et 1 sur les deux axes, par exemple [0.5, 0.27] pour le masque de Price. Le recadrage couvre l’ouverture sans étirer la photo. Pour un portrait détouré, fond dans la fiche fixe la couleur derrière le joueur. Ajuster encres quand la palette réduit le contraste. Le changement de couleur applique un écart par canal et conserve le grain. Des teintes très éloignées peuvent saturer les reflets.
