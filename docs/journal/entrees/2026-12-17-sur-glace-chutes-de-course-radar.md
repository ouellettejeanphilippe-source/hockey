# 17 déc. 2026 · Sur glace : on ne tombe plus pour une collision de course, le radar s'efface au téléphone (4.59.0)

JP, 17 déc. : *travailler toute la nuit à améliorer tous les modes de jeux […] équilibrer, améliorer ui et ux*. Pour Sur glace, la suite de sa liste : le ping-pong, la finition, le confort au téléphone. Lot gardé en local jusqu'à son oui.

## Mesuré d'abord (IA contre IA, 8 matchs, sur la 4.54.0)

- 20,3 changements de club par minute, possession médiane de 2,0 s.
- Ce qui finit une possession : la collision de course qui renverse 24 %, la passe 21 %, le tir 16 %, le harpon 11 %, le bâton soulevé 8 %, la mise en échec voulue 7 %.
- **16,8 joueurs par minute tombaient sans que personne ait pressé le bouton d'élan** (`CHUTE.course` 1,4).
- Les passes : 22 % perdues ; 55 % partent avec un adversaire à moins de 2 m (26 % perdues), 55 % de sa propre zone, 9 % en zone offensive ; sans pression à 3,5 m, 10 % perdues.

## Fait

- `CHUTE.course` 1,4 → 2,6 (js/physique.js) : une collision de course ne renverse plus qu'au plein choc ; la mise en échec voulue (le bouton) garde son seuil. Chutes de course : 16,8 → 0,9 par minute. Changements de club : 20,3 → 16,8 par minute. Buts : 3,5 par match sur 20 matchs (inchangé), 35 tirs au but.
- La page des règles dit le facteur. `check_physique` : la scène du plot presse le bouton d'élan, et une vérification neuve prouve qu'à la même vitesse sans le bouton il reste debout (243 vérifications).
- Au téléphone : le radar ne se dessine plus quand l'écran montre déjà 85 % de la longueur de la glace (`RADAR_VOIT`, js/sur-glace.js) ; il cachait un coin de la zone. Les quatre boutons du losange passent de 70 à 45 % d'opacité : on voit le jeu dessous.

## Essayé, pas gardé

- La chance du harpon à cotes égales (0,5 → 0,4 puis 0,33) : aucun effet mesurable sur les changements de club, et le bâton soulevé passait sous sa borne. Remis à 0,5.
- Le seuil de passe du porteur (1,6 → 2,0 → 2,4) et sa patience (0,5 → 0,8 s) : 17,3 à 15,5 changements par minute, dans le bruit. La cause est la pression (le premier chasseur fonce toujours sur le porteur), dans `defendre`, qui appartient au fil du placement : le constat lui a été passé.

## Ce que JP peut régler d'un chiffre

- `CHUTE.course` (2,6) : plus bas, on retombe pour une collision ; 1,4 est la valeur d'avant.
- `RADAR_VOIT` (0,85) : à 2, le radar revient toujours.
- L'opacité des boutons (`.sg-rond`, 45 %).

## À savoir

- Borne de l'enclave dans `check_physique` : 0,24 → 0,22 (mesuré 0,235). On reste plus longtemps en zone, donc plus souvent loin du filet. C'est une borne baissée, à reprendre avec le placement.
- Pas vérifié : la sensation en main, au doigt comme à la manette.
- Reste : la pression de l'échec avant (fil du placement), les petits défauts des sprites.
