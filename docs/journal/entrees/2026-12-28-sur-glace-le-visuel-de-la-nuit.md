## 28 déc. 2026 — Sur glace : les bras, l'aréna et les gardiens

JP : *cette nuit, améliorer les animations encore et sprites, joueurs, environnements, tout le visuel, les menus*. Ici, Sur glace seulement ; les menus et le reste du jeu sont dans l'autre fil. Le point de départ est le dessin « Nouveau ». De vrais matchs filmés ont montré ce qui accrochait : des bras en tubes et des trous noirs dans le chandail pendant un tir, et tout ce qui entoure la glace peint deux fois plus gros que les joueurs.

- **Les gestes du bâton** (`js/glace-bras.js`) : l'épaule, le coude qui plie, la manche rayée du club, le gant refermé sur le manche, au grain de la planche et avec ses tons. Sous eux, `degagerLesBras` (js/glace-nouveau.js) repeint le chandail, la culotte et le genou au lieu de les noircir.
- **L'aréna** (`js/glace-decor.js`, `js/glace-partisans.js`) : la bande et ses annonces (le club de la place, le jeu, aucune vraie marque), les baies et leurs montants, les marches, les allées, les bancs et les buts sont à 28 pixels par mètre, comme la glace. La foule n'est plus un atlas de 10 × 13 pixels : 1 000 partisans dessinés un par un (28 visages, peints d'un coup pour qu'un but ne fige pas l'image), sept têtes, quatre peaux, cinq chevelures, les bras en l'air sur un but. Les parts de la foule (80 % aux locaux, une poche de visiteurs) n'ont pas bougé.
- **Le poids** : une seule grande image par aréna au lieu de huit ; elle se peint en 0,45 s ici, comme avant.
- **Les gardiens** (`data/glace-poses.bin`, onze poses retouchées une fois) : le manche en bois prenait la couleur du club, la lame de profil était en lambeaux.
- **La chute, la fête et la bagarre** (`bouger`, js/glace-poses.js) : une seule image glissait d'un bout à l'autre du geste. Les genoux plient, une jambe lève, les bras montent depuis l'épaule ; il rebondit et tourne sur la glace en tombant, se relève en trois temps, saute après s'être ramassé, arme son coup avant de frapper.
- **Les gardiens et ceux qui attendent** : en garde, il respire ; de côté, il piétine ; il se ramasse avant l'arrêt et le papillon, saute la mitaine en l'air quand il gagne, s'affaisse quand il perd. Un patineur arrêté souffle, chacun à son rythme.
- **Les caméras en relief** : la même foule et du texte sur les annonces.
- **Le plan large** (js/glace-arene.js) : les mêmes annonces que dans le match, lisibles d'où qu'on les voie, des marches dans les allées ; et au dessin « Nouveau », la glace y était vide : les joueurs, les gardiens et les officiels y sont (`peuplerEnNouveau`).

**Les juges** : `check_foule` et `check_arena_art` jugent les nouveaux dessins, mêmes bornes ; un juge de plus suit le tour de l'aréna sans saut.

**Tranché par JP** (28 déc., sur carte : « Pousser, avec le texte ») : `essai_glace_nom` et `essai_glace_ecran` exigeaient que rien d'autre que les noms ne soit écrit sur la glace. Ils laissent maintenant passer les mots des annonces, et eux seulement, quand ils s'écrivent sur leur panneau ; tout autre texte les fait encore rougir.

**Reste** : la fluidité sur le vrai téléphone de JP, jamais mesurée ici.
