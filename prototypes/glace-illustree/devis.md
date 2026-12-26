# Sur glace · La foulée, le frappé et le papillon

## 1. Ce que JP a dit

26 décembre 2026 : *« refaire les sprites et animations »*, *« que ça soit beau et ressemble à des joueurs pour vrai »*. JP a choisi *« Arcade illustré »*, *« Aperçu animé d’abord »*, puis le générateur d’images de ChatGPT.

## 2. Ce que le joueur ressent

On voit sur quelle jambe le patineur prend son élan. Au tir, son poids passe sur le patin avant. Devant le filet, le gardien ferme le bas en gardant le regard sur le jeu.

## 3. Ce qu’on regarde

À gauche, le dessin Lisse de `5ee2534b`. À droite, 96 poses en pixel art tirées des planches de ChatGPT Images et retravaillées à la main. Les douze séquences montrent le geste de près et à l’échelle de La 94 sur un téléphone debout. Les arrêts, les duels et les signaux se regardent pose par pose. En match, le moteur en décide le moment et la durée.

## 4. Les chiffres

À 5 m/s, une foulée dure 1 000 / (1 + 0,05 × 5) = 800 ms (`FOULEE`). Le frappé atteint sa pleine charge après 550 ms (`BATON.charge`). Le papillon dure 600 ms (`GARDIEN.papillon`). L’échelle à 390 × 844 est de 844 / (0,45 × 52 × cos(0,45) × 1,6) ≈ 25 px/m. Les captures Lisse incluent le facteur 1,25 pour les deux postes.

## 5. Les cas limites

Le comparateur a besoin des deux planches. Les huit poses d’une planche doivent se détacher sur le fond, sans couper le bout du bâton. Le réglage de réduction du mouvement met l’aperçu en pause au départ. Aucun accès à une sauvegarde.

## 6. Ce qu’il touche

Le comparateur reste autonome. `node scripts/sprites/illustre.mjs` copie ses poses, ses patrons et ses appuis dans `js/glace-planches.js`. En match, `js/glace-illustree.js` les habille et remplace le bâton fixe par celui du moteur pour la conduite. Le papillon de 69 points couvre deux fois `GARDIEN.demi` à la cote de référence.

## 7. Les caméras

La 94, La large et La télé utilisent les nouveaux dessins en Pixels. Les deux caméras en relief gardent les anciennes planches et leur préchargement. Lisse reste le réglage initial.

## 8. Les réglages

Lecture normale, moitié et quart de vitesse. La même horloge pilote les deux côtés. Les poses du dessin neuf ont leur propre durée pour garder les appuis et accélérer le geste au contact.

Seul le joueur de droite change de tenue : quatre motifs, six palettes, trois couleurs ajustables et un numéro facultatif à un ou deux chiffres. Pour Montréal, la bande bleue bordée de blanc traverse le milieu du torse. Dans le dos, elle suit l’inclinaison du numéro.

## 9. Les critères d’acceptation

- Comparer les deux dessins à 390 × 844 et sur ordinateur, en lecture et en pause. Vérifier le retour au début et l’avance manuelle au navigateur.
- Vérifier la découpe des huit cases, la hauteur, le point d’appui et les contours sur la glace, image par image.
- À juger par JP : la silhouette, l’élan du tir et l’ouverture des jambières, au ralenti puis à vitesse de match.

## Les tranches

1. Aperçu animé séparé du match. Direction retenue le 26 décembre.
2. Première passe dans Pixels : poussées dans huit directions, virages, gestes du porteur, contacts, chute en quatre temps, fête, gardien de face, de dos et de profil, arbitres et juges de lignes. Le frappé complet est dessiné de profil dans les deux sens. Les autres directions utilisent l’inclinaison du joueur et le suivi du bâton.
3. Pixels HD : les 96 poses repartent des illustrations de ChatGPT Images. Les cases passent de 80 à 160 points par côté. Le placement, la couverture du gardien et la prise du bâton gardent les coordonnées de la première passe. Le plongeon du gardien et la mise en échec ont aussi leur bâton. De dos et de trois quarts dos, le manche passe derrière le corps : la caméra de La 94 est basse (26° au-dessus de la glace), un mètre devant le joueur ne monte que de 11 px, la palette est à la hauteur de la hanche et le corps la cache. On ne voit que le bout du manche à côté du casque, tel que l’illustration le montre. Une barre de 20 points plantée au-dessus de l’épaule a été essayée le 26 déc. 2026 et retirée (JP : « Les bâtons sont weirds »).
4. Le bouton « Sources HD » compare trois poses à résolution finale égale. À gauche, la source partageait l’image avec sept ou quinze autres poses. À droite, une illustration entière par pose : dos, trois quarts face et papillon. Ces trois essais restent dans `solo.js`, hors du match. Les proportions et l’angle changent entre deux illustrations générées séparément : vérifier les raccords avant d’en faire une foulée.

### [Le gabarit en mouvement](gabarit.gif)

[Gardien de face et de dos](gardien.gif) : les huit poses retrouvent les proportions des illustrations originales. Le repère du bas reste fixe et le masque remonte. La largeur du papillon demeure à 2,08 m.

Le premier patineur de dos sert de référence. La perspective réduit la largeur apparente des épaules de trois quarts et encore plus de profil. `node scripts/sprites/illustre.mjs` mesure la largeur du tissu, manches comprises, avant de poser les bandes et les numéros. Sur les quatre temps de chaque foulée, on mesure 38 à 39 pixels de profil, 43 à 46 de trois quarts dos et 48 à 49 de trois quarts face. Les patins et la palette gardent leurs repères. Le jeu applique ensuite la taille propre à chaque joueur.
