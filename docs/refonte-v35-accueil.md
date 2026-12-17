# V35 · L'accueil en affiches : un seul jeu, trois modes

Devis sur le gabarit `docs/gabarits/devis.md`. Livré en 4.60.0.

## 1. Ce que JP a dit

JP, 17 déc. 2026 : *repenser l'écran initial pour plus visuellement attrayant et comme si ça devenait un seul jeu à plusieurs modes* ; *Menu digne de jeu AAA*. Sur deux maquettes à 390 px (A, la patinoire en veille ; B, les affiches), il a tranché : *B · Les affiches*. Puis : *je veux que ça entre dans une nouvelle ère AAA quality*.

Ce qu'il reproche à l'écran d'avant : sept entrées à plat (trois cartons à bouton vert, quatre liens), deux écrans de défilement, aucune image, et un mot du Rogue qui décrivait encore la run de la V28 (*Une carte, des portes, trois actes*).

## 2. Ce que le joueur ressent

« J'ouvre un jeu, pas une liste d'outils. » Le pic : l'affiche pleine hauteur de la saison, la photo teintée aux couleurs de ton club. Le jour ordinaire : un toucher sur le bouton doré, et tu es revenu où tu étais. La boucle nourrie : toutes, c'est la porte de chacune.

## 3. Les règles du jeu

Le titre tient en un écran : le nom du jeu, un rail de trois affiches, ses points, le pied.

1. **La saison** (le Rogue) : « Continuer » si une run est gardée, sinon « Commencer » ; à côté, la bêta (la même saison au match à cartes). Son état : tes runs, tes médailles, tes Coupes ; rien à la première visite.
2. **Le 82-0** : « Continuer » et « Nouvelle » s'il y a une partie, sinon « Commencer ». Son état : où en est la dernière.
3. **Un match** : quatre façons de le jouer en pastilles (Sur glace, Sur table, À cartes, Simulé qui est l'exhibition) ; on en tient une, le bouton doré la lance. Sur table garde ses parties (« Continuer », « Nouvelle »).

Au téléphone, une affiche à la fois, la suivante dépasse à droite, le rail s'arrête sur chacune ; dès 900 px, les trois se voient d'un coup. On arrive devant l'affiche de la partie en cours, sinon devant La saison, le focus sur son bouton. Le pied : Parties, Synchro (les deux descendent à leur section, sous le premier écran), Options, Règles, la version.

La pause (le menu ouvert en pleine partie) garde sa feuille : « Retour à la partie », le pied, les parties, « Quitter vers le titre ».

Les images : La saison, une photo de match du jeu (img/actions), une par jour parmi quatre, en gris sous la couleur de ton club ; Le 82-0, le mur de vingt visages (img/mugs) ; Un match, Sur glace en pixels (img/affiches/match.webp).

## 4. Les chiffres

Aucune formule. L'affiche fait 320 px de large au plus (82 % de l'écran sous 390 px), 340 px de haut au moins.

## 5. Les cas limites

- Aucune partie, aucune run : trois « Commencer » ou « Jouer », aucun état inventé (smoke).
- Hors ligne, une image manque : l'affiche garde son fond, son nom et son bouton.
- Un écran bas (un téléphone couché) : l'affiche garde 340 px, le titre défile de haut en bas.
- Le clavier et la manette : les flèches passent d'un bouton à l'autre, le rail suit le focus.
- Une vieille partie : les clés de sauvegarde ne bougent pas (`check_sauvegardes`).

## 6. Ce qu'il touche

`js/menu.js`, `js/sauvegardes.js`, `style.css`, `js/version.js`, `sw.js`.

Les règles de `.claude/rules/interface.md` : « jamais un glissement de côté » est **défaite pour le rail des affiches du titre**, tranchée par JP sur maquette (docs/decisions.md) ; « La sauvegarde a une maison : le menu » est respectée, sa section descend sous le premier écran ; « Le Club ne s'ouvre qu'entre deux runs » est respectée : la quatrième affiche de la maquette, Le club, n'est pas faite, elle se repose à JP.

## 7. Ce qui part

- `menu-modes`, `menu-mode`, `menu-mode-ico`, `menu-mode-corps`, `menu-mode-nom`, `menu-mode-mot`, `menu-mode-extra`, `menu-mode-actions` : les trois cartons à bouton vert, remplacés par .placard.
- `menu-lien` : les quatre liens (la bêta, l'exhibition, Sur glace, le match à cartes), remplacés par le bouton de la bêta sur l'affiche de la saison et par les pastilles .placard-facon.
- `menu-fond`, `menu-glace` : la glace au trait du décor, remplacée par les images des affiches.
- `menu-entree` : les boutons à filet du pied, remplacés par .menu-pied-lien.
- `ordreModes`, `partiesBloc` : l'assemblage de l'ancien écran dans dessiner.
- Les mots des genres (le champ mot de chaque genre de sauvegarde, dont celui du Rogue, périmé) : chaque affiche dit le sien.

**Ce qui reste** : synchroHtml, gesteDeSynchro, preparerLeJeton et la section « D'un appareil à l'autre » (ses règles et essai_synchro tiennent) ; la liste des parties et son transfert (rien à y redire) ; la pause et son .menu-continuer (la manette y pose le focus) ; .menu-logo et son fondu d'entrée.

## 8. Les réglages

`PHOTOS` (quatre photos, une par jour), `VISAGES` (vingt visages), `FACONS` (les quatre façons, dans l'ordre) : js/menu.js.

## 9. Les critères d'acceptation

- [x] Trois affiches, La saison en premier ; « Simulé » offert ; le bouton de La saison à l'écran sans défiler ; aucun état à la première visite : `smoke`
- [x] Sur table se lance de sa pastille : `smoke_table` ; l'exhibition de la sienne : `essai_exhibition`
- [x] Pas une couche de peinture : `check_refonte docs/refonte-v35-accueil.md`
- [ ] À juger par JP à l'essai : les images choisies, l'ordre des façons, la bêta à côté du bouton de la saison, et Le club en quatrième affiche ou non.

## Les tranches

Une seule, celle-ci. Suites possibles, à poser à JP : la photo de la saison prise dans ta run (ton meilleur joueur), l'affiche du Club.
