# 17 déc. 2026 · Sur glace : plus de balayage, la rondelle cernée, l'écusson droit, le pointage comme à la télé (4.69.0)

JP : *Enlever effet scanline, grossir ombre autour du Puck, etc* ; *pas squash le logo central et gameclock plus comme à la télé*.

- **Les lignes de balayage partent** : le calque `.sg-crt` et sa règle sont retirés (js/sur-glace.js, style.css). La glace est blanche, sans rayures grises au téléphone.
- **La rondelle se voit mieux** : `MARQUE.halo` 0,62 m et un trait de `MARQUE.ombre` 0,1 m autour d'elle. Les deux chiffres sont les miens, à juger à l'écran.
- **L'écusson du centre garde ses proportions** : il se dessine au rapport de l'image (`naturalWidth`, `naturalHeight`), plus dans un carré.
- **Le pointage comme à la télé** (`hud`, `.sg-pointage`, `.sg-club`, `.sg-temps`, `.sg-tirs`) : le sigle de chaque club dans sa couleur, son pointage à côté, puis la période (1re, 2e, 3e, Prol., TB) au-dessus du temps ; les tirs se cachent sous 480 px.

Verts : `tout.mjs` (41), `check_mort`. Capture : `/mnt/project-files/sur-glace/tel-sans-balayage-tableau-tele.png`. Pas jugé : le rendu sur un vrai téléphone.

Commis en local, pas poussé (la PR 522 est en CI). Suite : la passe dosée, le souffle et les jambes, la feinte que l'autre décide (tranchés par JP sur cartes le 17 déc.).
