# Sur glace à la manette (29 déc. 2026)

JP : *meilleur contrôle manette* ; sur carte : « Comme les NHL d'aujourd'hui ».

- Branchée au menu titre, la manette ne répondait dans aucun menu : c'est elle qui faisait charger le jeu, et son branchement était passé avant qu'on l'écoute (`brancherManette`, js/manette.js).
- Un seul lecteur pour tous les menus : une direction tenue se répète, le bouton tenu d'un écran à l'autre n'appuie plus deux fois, le bâton droit fait défiler.
- La manette touchée joue, pas la première de la liste (Android y range des appareils qui n'en sont pas).
- RT passe comme A, RB fait le poke check, X tire, B met en échec. Le bâton droit, neuf (js/glace-manette.js) : le poignet, le frappé, la feinte, la rondelle qui suit, la mise en échec ; RB tenu, il pointe le poke check.
- Reprendre avec A ne passe plus la rondelle. Débranchée en plein jeu, la pause. Au téléphone, les boutons à l'écran s'effacent quand la manette joue.
- Juge : `essai_glace_manette`. Essayé avec une manette simulée seulement : reste l'essai de JP avec la sienne.
