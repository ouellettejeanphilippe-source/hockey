# Sur glace : des gestes sans saut, une pause qui ne coûte rien (29 déc. 2026)

JP : *Pour sur glace, voir pour rendre plus naturel, plus fluide […] moins de ressources de puissance*. Ce fil prend le mouvement et la consommation ; les comportements, les styles et l'interface vont à d'autres fils.

**Le mouvement, dans le dessin « Nouveau »** (js/glace-nouveau.js). Mesuré image par image, à 60 images par seconde, sur vingt joueurs : les genoux et les mains passaient d'un temps du geste au suivant d'un coup.

- Le pli des genoux (virage, frein, choc, réception) descend et remonte (`SUITE.corps`) : les sauts de trois pixels et plus passent de 4,7 % des images à 0,05 %.
- Les mains vont d'un temps à l'autre, vite pour un tir ou une passe, et reviennent à leur place (`mainsSuivies`).
- La palette glisse d'un angle de la planche au voisin, avec la rondelle : les sauts de plus de douze pixels passent de 1,5 % à 0,57 %.
- Presque arrêté et sans la rondelle, un joueur met un cinquième de seconde à se retourner ; celui qui la porte suit la main comme avant.

**La consommation** (js/sur-glace.js, `CADENCE`). La pause repeignait la glace soixante fois par seconde sous un voile flou et prenait autant de processeur que le match (33 % contre 37 %, sur un ordinateur). Elle se repeint quatre fois par seconde (10 à 24 %) ; un visage devant l'aréna ou un entracte, trente. Le canevas est opaque.

- La reprise garde le retard de la palette (`lameNeuve`) : sans lui, elle ne redessinait pas le même geste ; `essai_glace_gestes` l'a attrapé et le lit.
- `essai_glace_fluide` juge la pause : six images par seconde au plus.
- Gardé tel quel : les images teintes de Lisse, 210 Mo après une minute, servent presque toutes ; Nouveau en demande environ 60 de petites.
- Jamais mesuré : la pile et la chaleur sur un vrai téléphone.

**Tranché par JP, sur cartes, le 29 déc.** : « Pousser, Nouveau au départ » et « 60, avec 120 au choix ».

- Nouveau est le dessin de départ, aussi pour qui avait Lisse ; un choix de Pixels est gardé (`dessinGarde`, js/sur-glace.js).
- Sur un écran à 120 Hz, le jeu dessine une image sur deux ; « Images par seconde » dans la pause remet 120 (`CADENCE.jeu`). Un écran à 60 ou à 90 Hz garde sa cadence. `essai_glace_fluide` juge les deux.
- Les caméras « Derrière ton joueur » et « De côté » n'existaient qu'en Lisse : elles jouent aussi en Nouveau, la rondelle posée sous la palette dessinée (`rondelleVue`).
- `essai_glace_hauteur` (hors du CI) est rouge sur main aussi, sur la hauteur de deux tirs : pas touché.
