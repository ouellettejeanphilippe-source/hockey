# V35 · la main, extrait 4 : la passe de jouabilité

Suite de `docs/refonte-v35-main-3.md`. JP, 14 déc. 2026, après un essai du match à cartes :

> *freiner pige à une sauf si carte fait que plus, montrer lignes sur deux lignes dans l'écran pour savoir qui est sur la glace, raccourcir les infos d'effet de la carte, actuellement, c'est pas jouable, pas de cartes à double effet à choisir, bref, tout pour faciliter le ui et la compréhension, aussi, clairement identifier si carte effet, et si oui, impact, etc, dans le sommaire, bref affiner ce qui est là pour jouabilité*

Et, le même jour, sur la carte de décision de l'extrait 3 : *Chaque carte rencontre*.

## Ce qui est livré

- **Une carte pigée par arrêt** (`REGLE.PIGE` : 1, contre 2). Aucune carte ne fait piger davantage aujourd'hui : c'est une carte à écrire, pas une règle cachée.
- **Une carte, un jeu.** Les dix-sept cartes qui tendaient deux jeux ou plus (L'entrée de zone, Le deux contre un, La passe transversale, Couvrir qui ?…) gardent leur premier jeu ; le second ne se joue plus. Le robot n'a plus à choisir entre les jeux d'une carte.
- **Qui saute sur la glace, en deux rangées**, sous la situation : ton trio et ta paire par leurs noms, puis les leurs avec leur attaque et leur défense en fourchette. Sur la route, tu envoies d'abord : la rangée le dit au lieu de deviner. Pendant une punition, elle dit qui est en avantage.
- **La fiche d'une carte, raccourcie** : l'effet en une phrase, une ligne de faits (qui elle vise, par qui, son coût s'il y en a un, sa chance de partir), une ligne pour le duel de cotes, puis « Mettre au jeu ». Le tableau « Vise / Coûte / Chance » et le bloc du duel sont partis.
- **Au résultat, « Tes cartes ce soir »** : chaque carte jouée et ce qu'elle a donné, celles qui ont marqué en tête et en vert : ses buts, ses chances arrêtées, ce qu'elle a provoqué (un tir bloqué, une mineure), les minutes où tu as lancé plus ou eux moins ; sinon « ni but, ni chance, ni tir de plus », en gris (`bilanDeLaCarte`, js/carte-jeu.js ; le moteur compte dans `S.donne`).
- **Chaque carte rencontre la leur** (`rencontresDe`) : toutes tes cartes croisent toutes les leurs par la table des rencontres ; un arrêt peut porter plusieurs rencontres, le retour les dit toutes.

## Corrigé au passage

- La sanction d'une carte mesurée (« une mineure à toi ») ne s'affichait plus depuis l'extrait 3, écrasée par le prix en points : elle a repris son champ (`sanction`).
- La fourchette d'une valeur à zéro (des jambes d'unité vides) sortait de sa largeur : `check_brouillard` était rouge depuis l'extrait 3, pas relancé ce jour-là.

## Mesuré

- **La main**, 40 soirs rejoués par le robot qui lit : 2,2 cartes en main à l'arrêt (5 au plus) contre 7,3 (16 au plus) à deux cartes pigées ; 38 % des arrêts sans carte jouable contre 20 % ; 7,3 cartes jouées par match contre 11,6 ; 3,7 buts pour contre 5,5 (2,7 contre, inchangé).
- **64 saisons du bâtisseur en bêta** (`BETA=1 GRAINES=64 FILS=3 ROBOTS=malin mesure_run`) : 106,0 points (écart-type 26,2) contre 108,7 ; 81 % en séries contre 78 % ; 0 Coupe (la borne des Coupes est déjà rouge sur main).
- Juges : `tout.mjs` (39), `check_mort`, `check_css`, `check_cible` (7), `check_brouillard` (5), `check_sauvegardes` (49), `BETA=1 check_run` (41), `check_scene` (43), tous verts ; à 390 × 844 au navigateur, aucun débordement ni erreur de page. `check_pouvoirs` pas relancé.
- Pas remesuré : la part des buts venant des cartes, les cartes une à une.

## Ce que je n'ai pas décidé à la place de JP

- **Quel jeu garde une carte à deux jeux** : le premier, celui qui porte le nom de la carte. Les seconds jeux sont encore au code (`JEUX`), ils peuvent devenir des cartes à part.
- **Une main de départ** : avec une carte par arrêt, tu commences sans carte et tu en vois une dizaine par match sur vingt. À lui poser avec les chiffres ci-dessous.
- **Une carte qui fait piger** : aucune n'existe ; à écrire s'il la veut.

## Ce qu'il touche

`js/combat.js` (`REGLE.PIGE`, `optionDeCarte` : un jeu par carte, `rencontresDe`, `appliquerLaPaire`, `S.donne`, `fourchette`, le moment porte `toi`), `js/arret.js` (`detailHtml`, les deux rangées), `js/carte-jeu.js` (`bilanDeLaCarte`), `js/run.js` et `js/run-scenes.js` (`R.apres.cartes`, « Tes cartes ce soir »), `js/match-cartes.js`, `style.css`, `scripts/check_cible.mjs`.
