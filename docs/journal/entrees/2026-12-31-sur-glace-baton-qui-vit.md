# Sur glace : le bâton qui reçoit et qui contrôle la rondelle (31 déc. 2026)

JP : *améliorer animation bâton pour réception et contrôle de rondelle*.

- **Le contrôle** (`toucher`, js/glace-maniement.js ; `porter`, js/glace-actions.js) : dans Nouveau, le bâton du porteur était figé. La rondelle va maintenant du coup droit au revers, la palette passe par-dessus, les deux mains et les épaules suivent. Sa cote Jeu fait la cadence et l'ampleur. Quand le pouce déporte la lame, c'est elle qu'on voit.
- **La réception** (`amortir`) : la palette présentée du côté de la passe, le regard dessus, puis un recul de 430 ms à la mesure de sa vitesse.
- **De dos**, la rondelle reste à côté du corps.

`check_glace_appuis` juge l'aller-retour, l'absence de saut, la main du joueur et le recul. Le moteur ne bouge pas.
