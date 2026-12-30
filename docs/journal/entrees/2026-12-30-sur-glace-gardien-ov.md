# Sur glace : le gardien pèse moins, en match et dans l'OV (30 déc. 2026)

JP : *les goaler comptent trop dans l'OV Sur glace* ; sur carte : « En match et dans l'OV, vers 30 % ».

- Le gardien faisait 53 % de la victoire. Il en fait maintenant de 29 % (mesure directe) à 41 % (entre vrais clubs). L'OV d'un club : 45 % attaque, 25 % défense, 30 % gardien.
- Réglages : `GARDIEN.pese` et `peseFeinte` (js/physique.js), les traits du gardien (js/glace-traits.js), `POIDS_OV` (js/cotes-sur-100.js).
- Deux exigences de `check_cotes100` dataient du gardien qui vole les matchs ; JP, sur carte : « Oui, adapter les deux tests ». L'OV prédit la victoire à 0,80 ou plus (0,82 mesuré) ; Detroit 1993-94 est favori de 0 à 10 points contre Roy (9 mesuré).
- Au CI, `check_glace_lisse` a montré un défaut d'avant : un joueur presque arrêté se redressait, puis se recouchait dans son ancien virage en repartant. `imageLisse` (js/glace-lisse.js) oublie maintenant ce virage.
