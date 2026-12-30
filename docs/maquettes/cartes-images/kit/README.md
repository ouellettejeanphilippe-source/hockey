# 180 cartes à composer

[Catalogue des 180 cartes](catalogue.json) · [Utilisation dans le jeu](#assemblage)

![Détails des nouvelles finitions](planches/details.png)

Comparer les deux rendus avec la même photo, ancienne version à gauche et révision à droite. [Buffalo](planches/compare-1970.png) · [Pittsburgh](planches/compare-1990.png) · [Montréal](planches/compare-2010.png)

Chaque planche se lit de gauche à droite sur six rangées de cinq. Le numéro 01 conserve la carte témoin. Les 29 autres cadres sont inédits. Le portrait ou l’action, le logo et les lettres sont ajoutés à l’affichage. Les images de démonstration proviennent du jeu et peuvent dater d’une autre saison.

Pour la revue, comparer le cadrage, les marges du nom et l’emplacement du logo avec les voisins. Les noms des maisons et les niveaux de rareté du catalogue sont des suggestions de classement. Ils ne changent ni le tirage ni les règles du jeu. Le champ photo du catalogue est une préférence de cadrage. Les deux types de photos restent possibles.

Le chemin file part de ce dossier. Résoudre frame et mask à partir du dossier du JSON de chaque modèle. Les premiers modèles sont à la racine pour conserver les chemins existants.

```js
const catalogue = await (await fetch(new URL('catalogue.json', dossier))).json();
const choix = catalogue.find(c => c.id === '1980-09');
const url = new URL(choix.file, dossier);
const fiche = await (await fetch(url)).json();
const cadreURL = new URL(fiche.frame, url);
const masqueURL = new URL(fiche.mask, url);
```

Les graphismes des nouvelles cartes sont composés par programme avec des matières générées en image. Les cadres sont déjà imprimés dans les PNG, le module de jeu assemble les couches. Les canaux RVB pilotent les trois encres de la palette d’origine. Les surfaces de papier, de métal ou de dorure peuvent rester fixes.

## 1970

![Les 30 cartes de 1970](planches/1970.png)

[01 · Les gradins](1970.json) · [02 · Marquise](1970/1970-02.json) · [03 · Radio 76](1970/1970-03.json) · [04 · Patinoire](1970/1970-04.json) · [05 · Album vedette](1970/1970-05.json) · [06 · Le club](1970/1970-06.json) · [07 · Billet](1970/1970-07.json) · [08 · Départ](1970/1970-08.json) · [09 · Les glorieux](1970/1970-09.json) · [10 · Rondelle](1970/1970-10.json) · [11 · Plein air](1970/1970-11.json) · [12 · La relève](1970/1970-12.json) · [13 · Station](1970/1970-13.json) · [14 · Affiche étoile](1970/1970-14.json) · [15 · La coupe](1970/1970-15.json) · [16 · Orbite](1970/1970-16.json) · [17 · Grand prix](1970/1970-17.json) · [18 · À la une](1970/1970-18.json) · [19 · Club école](1970/1970-19.json) · [20 · Forum](1970/1970-20.json) · [21 · Le capitaine](1970/1970-21.json) · [22 · Annuaire](1970/1970-22.json) · [23 · Télésport](1970/1970-23.json) · [24 · Panthéon](1970/1970-24.json) · [25 · Sport express](1970/1970-25.json) · [26 · Pavillon](1970/1970-26.json) · [27 · La presse](1970/1970-27.json) · [28 · Crosse](1970/1970-28.json) · [29 · Médaillon](1970/1970-29.json) · [30 · Dernière minute](1970/1970-30.json)

## 1980

![Les 30 cartes de 1980](planches/1980.png)

[01 · Nordiques](1980.json) · [02 · Ligne rouge](1980/1980-02.json) · [03 · Cavalcade](1980/1980-03.json) · [04 · Timbre](1980/1980-04.json) · [05 · Escapade](1980/1980-05.json) · [06 · Étoiles du nord](1980/1980-06.json) · [07 · Grand angle](1980/1980-07.json) · [08 · Le filet](1980/1980-08.json) · [09 · Fin de saison](1980/1980-09.json) · [10 · Escalier](1980/1980-10.json) · [11 · Surprise](1980/1980-11.json) · [12 · Repêchage](1980/1980-12.json) · [13 · Au centre](1980/1980-13.json) · [14 · Club sélect](1980/1980-14.json) · [15 · Échappée](1980/1980-15.json) · [16 · Le trophée](1980/1980-16.json) · [17 · Télé match](1980/1980-17.json) · [18 · Vitesse](1980/1980-18.json) · [19 · Hors jeu](1980/1980-19.json) · [20 · Le fanion](1980/1980-20.json) · [21 · Constellation](1980/1980-21.json) · [22 · Carrière](1980/1980-22.json) · [23 · Saison régulière](1980/1980-23.json) · [24 · Couloir](1980/1980-24.json) · [25 · Les as](1980/1980-25.json) · [26 · Capitale](1980/1980-26.json) · [27 · Autocollant](1980/1980-27.json) · [28 · Coup de patins](1980/1980-28.json) · [29 · Fiche pro](1980/1980-29.json) · [30 · Le chandail](1980/1980-30.json)

## 1990

![Les 30 cartes de 1990](planches/1990.png)

[01 · Zone](1990.json) · [02 · Impact](1990/1990-02.json) · [03 · Studio](1990/1990-03.json) · [04 · Allumage](1990/1990-04.json) · [05 · Power play](1990/1990-05.json) · [06 · Collection or](1990/1990-06.json) · [07 · Linéaire](1990/1990-07.json) · [08 · Rafale](1990/1990-08.json) · [09 · Négatif](1990/1990-09.json) · [10 · Ligue d or](1990/1990-10.json) · [11 · Instantané](1990/1990-11.json) · [12 · Décibel](1990/1990-12.json) · [13 · Repères](1990/1990-13.json) · [14 · Piste](1990/1990-14.json) · [15 · Météore](1990/1990-15.json) · [16 · Flashback](1990/1990-16.json) · [17 · Tempo](1990/1990-17.json) · [18 · Capsule](1990/1990-18.json) · [19 · Coupure](1990/1990-19.json) · [20 · Vedette](1990/1990-20.json) · [21 · Déclic](1990/1990-21.json) · [22 · Élite](1990/1990-22.json) · [23 · Prolongation](1990/1990-23.json) · [24 · Titan](1990/1990-24.json) · [25 · Tir foudroyant](1990/1990-25.json) · [26 · Circuit](1990/1990-26.json) · [27 · Réfraction](1990/1990-27.json) · [28 · Étoile filante](1990/1990-28.json) · [29 · Parallaxe](1990/1990-29.json) · [30 · Grand format](1990/1990-30.json)

## 2000

![Les 30 cartes de 2000](planches/2000.png)

[01 · Turbine](2000.json) · [02 · Réacteur](2000/2000-02.json) · [03 · Propulsion](2000/2000-03.json) · [04 · Mercure](2000/2000-04.json) · [05 · Carbone](2000/2000-05.json) · [06 · Écusson](2000/2000-06.json) · [07 · Déviation](2000/2000-07.json) · [08 · Platine](2000/2000-08.json) · [09 · Inclinaison](2000/2000-09.json) · [10 · Vélocité](2000/2000-10.json) · [11 · Laser](2000/2000-11.json) · [12 · Vortex](2000/2000-12.json) · [13 · Équipe type](2000/2000-13.json) · [14 · Avant garde](2000/2000-14.json) · [15 · Lame](2000/2000-15.json) · [16 · Plaque](2000/2000-16.json) · [17 · Infra rouge](2000/2000-17.json) · [18 · Point de mire](2000/2000-18.json) · [19 · Énergie](2000/2000-19.json) · [20 · Signature](2000/2000-20.json) · [21 · Adrénaline](2000/2000-21.json) · [22 · Double jeu](2000/2000-22.json) · [23 · Aréna](2000/2000-23.json) · [24 · Ion](2000/2000-24.json) · [25 · Panorama](2000/2000-25.json) · [26 · Tricolore](2000/2000-26.json) · [27 · Le gant](2000/2000-27.json) · [28 · Fibre](2000/2000-28.json) · [29 · Accélération](2000/2000-29.json) · [30 · Millénaire](2000/2000-30.json)

## 2010

![Les 30 cartes de 2010](planches/2010.png)

[01 · Ligne de but](2010.json) · [02 · Coton](2010/2010-02.json) · [03 · Recrue](2010/2010-03.json) · [04 · Entracte](2010/2010-04.json) · [05 · Altitude](2010/2010-05.json) · [06 · Épreuve](2010/2010-06.json) · [07 · Héritage](2010/2010-07.json) · [08 · Repère](2010/2010-08.json) · [09 · Patrimoine](2010/2010-09.json) · [10 · Contact](2010/2010-10.json) · [11 · Gala](2010/2010-11.json) · [12 · Édition privée](2010/2010-12.json) · [13 · Givre](2010/2010-13.json) · [14 · Boutique](2010/2010-14.json) · [15 · Au sommet](2010/2010-15.json) · [16 · Prestige](2010/2010-16.json) · [17 · Grand jeu](2010/2010-17.json) · [18 · La loge](2010/2010-18.json) · [19 · Pavois](2010/2010-19.json) · [20 · Classique](2010/2010-20.json) · [21 · Étoffe](2010/2010-21.json) · [22 · Lueur](2010/2010-22.json) · [23 · La sélection](2010/2010-23.json) · [24 · Hors série](2010/2010-24.json) · [25 · Bannière](2010/2010-25.json) · [26 · Escouade](2010/2010-26.json) · [27 · Souvenir](2010/2010-27.json) · [28 · Série noire](2010/2010-28.json) · [29 · Tactique](2010/2010-29.json) · [30 · Conférence](2010/2010-30.json)

## 2020

![Les 30 cartes de 2020](planches/2020.png)

[01 · Éclats](2020.json) · [02 · Obsidienne](2020/2020-02.json) · [03 · Électrique](2020/2020-03.json) · [04 · Convergence](2020/2020-04.json) · [05 · Infrarouge](2020/2020-05.json) · [06 · Luxe noir](2020/2020-06.json) · [07 · Contour](2020/2020-07.json) · [08 · Fragment](2020/2020-08.json) · [09 · Minuit](2020/2020-09.json) · [10 · Impact direct](2020/2020-10.json) · [11 · Halo](2020/2020-11.json) · [12 · Suprême](2020/2020-12.json) · [13 · Flux](2020/2020-13.json) · [14 · Banc des as](2020/2020-14.json) · [15 · Vitrage](2020/2020-15.json) · [16 · Phase](2020/2020-16.json) · [17 · Miroir](2020/2020-17.json) · [18 · Angle mort](2020/2020-18.json) · [19 · Éclipse](2020/2020-19.json) · [20 · Réseau](2020/2020-20.json) · [21 · Tirage limité](2020/2020-21.json) · [22 · Patins libres](2020/2020-22.json) · [23 · Sommet](2020/2020-23.json) · [24 · Rayonnement](2020/2020-24.json) · [25 · Faisceau](2020/2020-25.json) · [26 · Prélude](2020/2020-26.json) · [27 · Densité](2020/2020-27.json) · [28 · Surface](2020/2020-28.json) · [29 · Arctique](2020/2020-29.json) · [30 · Ultra](2020/2020-30.json)

## Assemblage

Sur les variantes 02 à 30, le champ fit distingue le titre des précisions. Le module limite l’étirement des noms courts et répartit le blanc entre les lettres. Il comprime les noms longs dans la largeur fournie. Pour une lisibilité optimale sur téléphone, vérifier le résultat avec les noms composés. Quand fond est un indice de palette sur un libellé, la couleur du texte suit la clarté du bandeau. Une couleur explicite dans encres garde la priorité.

Les fiches qui utilisent number attendent le numéro du chandail du joueur pour la saison choisie. Le numéro d’exemple sert à la démonstration. Les six cadres témoins conservent leur typographie initiale.

![Même cadre pour deux équipes](duo.png)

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
