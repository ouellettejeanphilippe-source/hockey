# Hockey · 180 modèles à évaluer

Les 30 cartes de chaque décennie se lisent de gauche à droite sur six rangées de cinq. Les quatre premières sont les épreuves originales. Les 26 suivantes sont de nouvelles compositions. Les planches reprennent quatre joueurs par décennie pour faciliter les comparaisons. Les photos de match et les portraits du dépôt peuvent provenir de saisons ou de clubs différents. Les noms de collection sont fictifs.

| Époque | Vue mixte | Match | Portrait | Index |
|---|---|---|---|---|
| 1970 | [Aperçu](1970-mix.jpg) | [30 actions](1970-match.jpg) | [30 portraits](1970-portrait.jpg) | [1970.json](1970.json) |
| 1980 | [Aperçu](1980-mix.jpg) | [30 actions](1980-match.jpg) | [30 portraits](1980-portrait.jpg) | [1980.json](1980.json) |
| 1990 | [Aperçu](1990-mix.jpg) | [30 actions](1990-match.jpg) | [30 portraits](1990-portrait.jpg) | [1990.json](1990.json) |
| 2000 | [Aperçu](2000-mix.jpg) | [30 actions](2000-match.jpg) | [30 portraits](2000-portrait.jpg) | [2000.json](2000.json) |
| 2010 | [Aperçu](2010-mix.jpg) | [30 actions](2010-match.jpg) | [30 portraits](2010-portrait.jpg) | [2010.json](2010.json) |
| 2020 | [Aperçu](2020-mix.jpg) | [30 actions](2020-match.jpg) | [30 portraits](2020-portrait.jpg) | [2020.json](2020.json) |

## Assemblage

Pour chaque entrée de l’index, résoudre `file` depuis le dossier de cet index. Résoudre ensuite `frame` et `mask` depuis le dossier **de la fiche**. Les 24 originaux restent dans le dossier parent. Les cadres PNG mesurent 500 × 700. Chaque modèle reçoit une seule photo sous le cadre, puis un logo et les textes au-dessus. Aucun joueur ne fait partie du décor.

Utiliser [epreuve.mjs](../epreuve.mjs) avec [les paramètres du jeu](../../kit/README.md#exemple-avec-canvas-2d). Charger les polices indiquées par les champs font. Remplacer les valeurs de example avec les données du joueur en conservant les clés propres à la fiche. Pour un portrait carré, utiliser un foyer haut afin de conserver le sommet du crâne. Pour une action, commencer avec le foyer de la fiche et ajuster selon la position du joueur.

```js
const urlFiche = new URL(entree.file, urlIndex)
const fiche = await (await fetch(urlFiche)).json()
const cadre = await lire(new URL(fiche.frame, urlFiche))
const masque = await lire(new URL(fiche.mask, urlFiche))
const decor = teinter(travail, fiche, cadre, masque, couleurs)
composer(ctx, fiche, {
  cadre: decor, photo, logo, couleurs,
  textes: { ...fiche.example, ...textes },
  foyer: portrait ? [0.5, 0] : fiche.foyer
})
```

## Revue

Comparer les deux vues du même numéro à la taille du jeu. Surveiller le contraste des lettres métalliques, les noms longs, les insignes très larges et les casques près du bord. Les variantes sobres peuvent servir de série de base. Les dorures, prismes et découpes complexes sont des candidates pour les cartes rares. Le choix final et les taux de tirage restent ouverts.

La commande `node verifier.mjs` contrôle les références, dimensions, champs et doublons binaires. Les index consignent les mesures prises au rendu. Le champ alpha donne le pourcentage de pixels totalement transparents arrondi à l’unité. Le tableau channels compte les pixels au-dessus de 25 sur 255 dans chaque canal du masque. Le test de recoloration a comparé le canal alpha avant et après pour chaque pixel. Le champ sample identifie la photo de match dans img/actions. Le portrait correspondant vient de img/mugs.
