# Sur glace : un match entre rivaux brasse plus (2 janv. 2027)

JP, sur carte : « Brasser plus les matchs rivaux ».

- Au plus chaud, un match entre rivaux donne environ 30 % de mises en échec de plus qu'un match ordinaire, au lieu d'environ 20 (`CHALEUR.frappe`, js/physique.js), mesuré sur 54 matchs.
- Ça répare `check_glace_rivaux`, rouge sur main depuis #919, par le jeu : ni sa borne ni ses 18 matchs n'ont changé.
- La #919 était entrée avant la fin de ses tests, donc sans son numéro de version : il se pose avec cette PR.
