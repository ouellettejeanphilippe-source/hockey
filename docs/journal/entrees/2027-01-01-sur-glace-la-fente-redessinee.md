# 1er janv. 2027 — Sur glace : la fente du poke check, redessinée

JP : « Aussi le principe de l'étirement est bien, mais l'animation est fucking laide ».

- **Ce qui clochait.** On tordait le dessin du joueur : le dos s'écrasait, la tête plongeait dans la glace, les jambes devenaient une bouillie, et rien ne bougeait au bout du geste.
- **Les jambes.** `lesJambes` (js/glace-bras.js) les peint articulées, au grain et aux couleurs de la planche : hanche, genou, cheville, patin. La jambe arrière pousse et s'allonge, l'autre fait un grand pas. `jambesFendues` est parti.
- **Le haut du corps.** Il tourne d'un bloc, sans s'écraser, la tête haute ; de dos, il s'ouvre à l'opposé du bâton. Le bras libre part derrière, pour l'équilibre. L'ombre va d'un patin à l'autre.
- **Le mouvement.** La lame part aussi vite qu'avant. Le dos et le bras libre la suivent comme un ressort (`FENTE.raide`, `FENTE.frein`) : ils dépassent un peu, puis se posent.
- Seulement dans Nouveau ; Lisse et Pixels n'ont pas changé. Le jeu sur la glace non plus. Rien d'essayé sur un vrai téléphone.
