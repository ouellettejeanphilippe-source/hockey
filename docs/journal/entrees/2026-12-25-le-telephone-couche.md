# Le téléphone couché, la tablette et les petits écrans

Les écrans du 82-0, de l'exhibition, de Sur table et du bureau du Rogue passés à 320, 360, 768 et 844 × 390 px (tout se regardait à 390 et à 1440). La tablette et le 360 px n'avaient rien de cassé.

**Au téléphone couché**
- **Sur table** : la glace n'avait que 47 px de large, 4 px par case. Elle prend maintenant toute la hauteur à gauche (plus de 200 px), le tableau et les gestes à droite.
- **Le 82-0** : 64 px restaient vides sous toutes ses pages, la place d'une barre qui est passée sur le côté. La hauteur se compte sur `--bas-coquille`, partout.
- **Le direct** (82-0, exhibition, Rogue simulé) : la patinoire se cachait et le fil gardait 87 px. La glace est à gauche, le fil à droite.

**À 320 px** : le sigle des clubs au direct se lit (« M… »), le nom de l'adversaire ne sort plus de l'écran, les noms de l'alignement du Rogue reviennent (le visage leur cède la place).

Juges : `smoke` (844 × 390 dans ses tailles, le vide sous le jeu, le direct couché), `smoke_table` (la glace couchée).

**Laissé** : au téléphone debout, le direct cache sa patinoire sous 700 px de haut (la barre d'un navigateur suffit). C'est un choix d'avant, pas un bris.

**Trouvé par le CI** : un Tab pendant qu'une fenêtre s'ouvre (opacité de zéro) allait derrière elle. La couche du dessus se reconnaît maintenant dès sa pose (`pose`, js/manette.js), et `smoke` le vérifie à coup sûr.
