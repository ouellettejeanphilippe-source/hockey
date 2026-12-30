# Hockey · 240 cadres par période

Chaque rangée présente huit collections pour deux ans. Lire de haut en bas, de 0–1 à 8–9. Les colonnes **2 et 8** portent un signe + et présentent les 60 ajouts. Les six autres colonnes reprennent les 180 [modèles précédents](../serie/README.md) sans en modifier les fichiers.

Les années indiquent une direction artistique. Les collections sont fictives. Les saisons et les chandails des photos de démonstration peuvent différer. Les deux dernières rangées de 2020 sont prospectives, surtout pour 2027 à 2029.

| Décennie | Mixte | En match | Portraits | Fiches |
|---|---|---|---|---|
| 1970 | [40 cartes](1970-mix.jpg) | [Action](1970-match.jpg) | [Studio](1970-portrait.jpg) | [1970.json](1970.json) |
| 1980 | [40 cartes](1980-mix.jpg) | [Action](1980-match.jpg) | [Studio](1980-portrait.jpg) | [1980.json](1980.json) |
| 1990 | [40 cartes](1990-mix.jpg) | [Action](1990-match.jpg) | [Studio](1990-portrait.jpg) | [1990.json](1990.json) |
| 2000 | [40 cartes](2000-mix.jpg) | [Action](2000-match.jpg) | [Studio](2000-portrait.jpg) | [2000.json](2000.json) |
| 2010 | [40 cartes](2010-mix.jpg) | [Action](2010-match.jpg) | [Studio](2010-portrait.jpg) | [2010.json](2010.json) |
| 2020 | [40 cartes](2020-mix.jpg) | [Action](2020-match.jpg) | [Studio](2020-portrait.jpg) | [2020.json](2020.json) |

## Nouveautés en un coup d’œil

À gauche, deux ajouts pour la première décennie. À droite, deux pour la suivante.

### 1970 et 1980

![1970 et 1980](ajouts-1970.jpg)

### 1990 et 2000

![1990 et 2000](ajouts-1990.jpg)

### 2010 et 2020

![2010 et 2020](ajouts-2010.jpg)

## Repères pour la sélection

| Décennie | 0–1 | 2–3 | 4–5 | 6–7 | 8–9 |
|---|---|---|---|---|---|
| 1970 | Titres de club et crème | Fanions et rondelles | Chiffres et écussons | Pentes et rubans | Lignes continues et arrondis |
| 1980 | Cartouche gris et filets | Bandes franches | Encadrements imbriqués | Blocs de couleur | Décalages et vitesse |
| 1990 | Marge blanche et fiche d’équipe | Pleine page et lettrage libre | Accents métallisés | Grandes lettres et angles | Prestige, prismes et découpes |
| 2000 | Ondes et argent | Retour aux portraits anciens | Recrues et éditions limitées | Plaques et dorures | Papier blanc et sobriété |
| 2010 | Bas de carte compact | Pans coupés | Chrome et parallèles | Accents latéraux | Blanc et médaillons |
| 2020 | Photo dominante | Lignes angulaires | Minimalisme et diffraction | Relief et anneaux | Vide et ornements fins |

Voir les exemples de [Topps et O-Pee-Chee en 1980](https://www.cardboardconnection.com/1980-81-o-pee-chee-hockey-cards), [Finest en 1994](https://opg.beckett.com/hockey/1994-95/finest), [recrues des années 2000](https://www.cardboardconnection.com/top-10-hockey-rookie-cards-of-the-2000s) et [Platinum en 2014](https://www.dacardworld.com/blog/product-releases/2014-15-o-pee-chee-platinum-hockey-preview/). Les scans de ces cartes ne font pas partie des cadres.

## Utilisation

Charger l’index de décennie puis filtrer les entrées dont la période inclut l’année voulue. L’identifiant historique d’une carte reste stable. Son suffixe numérique est parfois un numéro de catalogue. Se fier au champ periode pour le classement. Les champs nouveau et projection permettent de filtrer les ajouts et les propositions prospectives.

Suivre [le même assemblage](../serie/README.md#assemblage) avec [le module du jeu de démonstration](../epreuve.mjs). Résoudre file par rapport à l’index, puis frame et mask par rapport à la fiche. Chaque cadre reçoit une seule photo, un logo, les textes et trois encres modifiables. Remplacer edition par le vrai tirage pour les exemplaires numérotés. Les marques et titres de série sont dans example.

Exécuter `node verifier.mjs` pour contrôler les chemins, les dimensions, les 30 groupes de huit, la reprise des 180 références et les doublons binaires. Les mesures alpha et channels ont été relevées au rendu. Examiner le contraste et les grands noms dans le jeu avant de décider des raretés et des tirages.
