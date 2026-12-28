# Repêchage · les besoins du club et le face-à-face

## 1. Ce que JP a dit
JP, 28 décembre 2026 : *A et B oui*. La grille du vestiaire ouvre le face-à-face avec « Comparer ».
JP a ensuite retenu la version de droite : moins de cadres et de majuscules, les effets identiques regroupés au centre, les différences sous chaque carte.

## 2. Ce que le joueur ressent
Je peux choisir vite et, si deux défenseurs me tentent, voir ce que je garde pour mon prochain tour avec chacun.

## 3. Les règles du jeu
La grille montre les joueurs admissibles du vestiaire. Le panneau du joueur situe le choix dans les trois groupes, le banc, les accords possibles et le budget suivant. Les noms déjà chez toi restent accessibles par les comptes du club. Comparer garde le joueur choisi et lui oppose un autre joueur admissible. Touche une des deux cartes pour la retenir. Les noms sous le comparatif changent seulement l’autre carte. On peut feuilleter les autres noms. Retour retrouve la carte retenue dans la grille. Seul Repêcher engage le choix. Les relances restent dans la grille.

## 4. Les chiffres
Pour chaque groupe, le nombre après la signature vaut le nombre actuel plus un dans le seul groupe choisi. Les minimums viennent de la composition du jeu. La prochaine limite vaut le budget du tour moins le salaire plus un plancher libéré : 23,9 − 7,525 + 0,8 = 17,175 M$. Les pièces comptent aussi les demi-paliers ; un accord reste possible jusqu’au rangement des lignes.

## 5. Les cas limites
Au dernier choix, le nombre de joueurs remplace le prochain budget. Aucun comparatif sous deux candidats. Les joueurs autonomes restent admissibles selon la règle actuelle. À la rotation, retrouver la carte retenue. Échap revient à la grille. Le clavier arrive sur la carte, jamais sur la signature. Le comparatif est temporaire et ne survit pas au rechargement.

## 6. Ce qu'il touche
`js/run.js` expose les minimums et la taille du club. `js/run-scenes.js`, `js/run-jeu.js`, `style.css`, `scripts/essai_run.mjs`. Interface : les cartes, le comptoir et le bouton de signature en bas restent ; Rogue : les 23 joueurs à leur position et le plancher restent ; vocabulaire : le banc, ses pièces et leurs marches. Aucune nouvelle clé de sauvegarde.

## 7. Ce qui part
Le panneau `.rn-tonclub` cède sa place aux comptes avant et après et à la consultation de l’effectif. La fiche `leChoisi` est remplacée par une lecture commune du joueur et de ses accords qui sert aussi aux portes et aux pochettes. La grille, les cartes et la validation de chaque choix restent communes.

## 8. Les réglages
Quatre autres noms par page du comparatif, boutons de 44 px au moins. Aucun réglage de la simulation.

## 9. Les critères d'acceptation
- `essai_run` : ouvrir, changer le vis-à-vis, retenir, revenir sans engager, puis repêcher et finir les six tours.
- `check_scene` : cartes et pagination accessibles, aucun débordement aux tailles de référence.
- `check_refonte` : les deux anciens blocs sont retirés, le CSS reste sous la moitié du changement.
