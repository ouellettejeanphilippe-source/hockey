# Les passifs des joueurs dans les autres modes (1er janv. 2027)

- JP : *Adapter ces traits aussi dans els autres modes?*, puis sur carte : *Ils jouent, sauf au 82-0*.
- Le 82-0 n'en a pas : JP, *pas intégrer dans 82-0 standard* ; le nom sous le but, codé, a été retiré avant la fusion.
- Sur table : +2 au dé (ou du souffle aux siens), une fois par match, tout seul. Le joueur et son passif sont sous le duel des deux dés, et sur la fiche de la pièce.
- Sur glace : vingt secondes plus fort dans son moment (`js/glace-passifs.js`), son nom en haut, un anneau doré sous ses patins, « Son passif » sur sa fiche.
- Avant le match, Sur glace présente trois joueurs à passif par club (JP : *montrer avant match style x factor*) : leur passif, son moment, son effet.
- Réparé en passant : un club rival à qui il manque un homme (échangé cette année-là) faisait planter l'écran du tournoi Sur table, aussi sur main (`statsDuTournoi`, jugé par `check_tournoi`).
- Tests : `check_passifs_modes` est neuf, avec deux mesures à la main. `essai_glace_encadres` demande quatre plans d'avant-match au lieu de trois et 19 s au lieu de 13,5 : oui de JP sur carte.
- Reste : l'essai de JP. Les histoires en préparation au Rogue viendront ici aussi, puisque tout passe par `passifDe`.
