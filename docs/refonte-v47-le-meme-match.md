# V47 — Le même match partout : un pointage, une pause, une fin

## 1. Ce que JP a dit

30 déc. 2026 : *Je veux aussi que les in games soient plus proches*. Devant la maquette (Simulé, À cartes, Sur table, Sur glace), sur carte : « Oui, partout », avec, écrit sur l'option : « Sur glace, il passe de 108 à 48 px de haut et les tirs vont à la pause. »

## 2. Ce que le joueur ressent

Il lit le score, met en pause et finit un match de la même façon dans les cinq modes. La glace et ses gestes restent ceux de chaque mode.

## 3. Les règles

- En haut : ॥, le pointage de 48 px (un club de chaque bord, l'heure ou le tour au milieu, la période dessous), puis ? (⤢ sur Sur glace).
- Dessous, une ligne : la situation, et ce qui aide à la lire.
- La pause : le même pointage, ‹ qui reprend, des onglets, une stat par ligne avec un club de chaque bord, « Quitter » et « Reprendre ».
- La fin : « Final », qui gagne, les tirs, puis Étoiles, Buts, Chiffres et le reste ; un seul bouton abricot.
- À plat, sur l'ardoise des menus (V46).

## 4. Les chiffres

Le pointage : 48 px (Sur glace : 100 debout, 77 petit, 58 couché avant). Couché, sous 500 px de haut, la rangée du haut passe à 52 px et les boutons du bas à 44.

## 5. Les cas limites

Sous 375 px, l'écusson part et le sigle reste. Un club d'une autre année porte son année sous son sigle. Aux tirs de barrage, le pointage montre les buts du barrage. La stat en jeu de Sur glace vivait dans la rangée des tirs : elle se colle sous le pointage, s'arrête avant le radar, et finit plus haut que l'ancien tableau. Le bandeau d'une leçon garde sa hauteur, il se lit. Une série au Rogue n'a pas de « Quitter ».

## 6. Ce qu'il touche

`js/pointage.js`, `js/direct.js`, `js/plateau.js`, `js/sur-glace.js`, `js/glace-tele.js`, `js/glace-encadres.js`, `js/glace-segments.js`, `js/modes-table.js`, `js/game.js`, `index.html`, `sw.js`, `style.css`. Aucune clé de sauvegarde, aucun dé.

## 7. Ce qui part

- Le direct : `live-eq-nom`, `live-eq-band`, `live-eq-buts`, `live-horloge`, `live-close`, `live-filtre`.
- Sur table : `feuilleHtml`, `tb-score`, `tb-tours`, `tb-periode`, `tf-etoile`, `tf-gardien`, `tf-chiffres`, `table-close`, `majBoutonSon`.
- Sur glace : `tableauDeTele`, `sg-pointage`, `sg-clubs`, `sg-tirs`, `sg-pause-score`, `sg-pause-eq`, `sg-pause-bas`, `sg-onglets`, `sg-corps`, `sg-cmp`, `sg-final`, `sg-final-score`, `sg-etoile`, `sg-fin-bas`, `lignesDeStats`.

Restent : la glace, les boutons au doigt et leur place, le radar, la diffusion entre les périodes ; les onglets Glace, Sommaire et Stats pendant le match à cartes (JP, 16 déc. : *faudrait onglets genre glace, sommaire, stats*).

## 8. Les réglages

« Voir tous les tirs » du direct et les sons de Sur table sont des bascules dans l'onglet Réglages de la pause.

## 9. Les critères d'acceptation

- [x] Le direct, du 82-0 au Rogue — `smoke`, `essai_run`, `essai_exhibition`, `essai_plan`
- [x] Sur table — `smoke_table`, `essai_revue_table`, `essai_tour`
- [x] Sur glace — `essai_glace_but`, `essai_glace_feuille`, `essai_glace_encadres`, `essai_glace_manette`
- [ ] À juger par JP : le pointage de 48 px se lit-il en patinant ?

## Les tranches

1. Un match (V46). 2. Le même match partout (ici). 3. Les menus du 82-0 et de Sur table. 4. Le Rogue, en dernier.
