# V45 : Sur glace, les menus dans l'aréna et la saison courte

## 1. Ce que JP a dit

JP, 29 déc. 2026 : *rien a le polish d'un jeu indie qui sortirait sur steam et je veux ce niveau de polish, de personnalité, de fun, de variation*. Puis : *c'est le gameplay et les menus […] genre pouvoir jouer une année ou qqchose de même*. Sur cartes : *A : dans l'aréna* (la maquette), *Une saison courte*, *Non, le vrai club jusqu'au bout*. Sur les séries : *Series Comme irl, mais je peux choisir avant*.

## 2. Ce que le joueur ressent

« Je suis déjà dans l'aréna. » Le pic : le match dehors, la ligne des séries aux cinq derniers matchs, la Coupe. Le jour ordinaire : deux touchers de l'accueil au match, un seul entre deux soirs de la saison.

## 3. Les règles du jeu

- **L'accueil** : trois entrées (Un match, Une saison, L'entraînement), la première à la couleur de ton club, « Reprendre » devant quand un match attend. Dessous : Commandes, Caméra et image. Derrière : la vraie glace, tes deux clubs à la mise au jeu.
- **Un match** : deux bandes, une par club, la cote en gros. Toucher un club ouvre tous ceux de l'année, le dé et ce qu'il garde. Tes trios et les règles sont à un toucher ; « Au jeu » est toujours là.
- **Une saison** : tu choisis ton club et la longueur des séries. Vingt matchs contre les vrais clubs de l'année ; les autres matchs se tirent selon les cotes. Le dixième se joue dehors. Entre deux matchs : qui tu joues, ce qui se joue, tes soirs, le classement. L'alignement reste celui de l'année : ni renfort, ni blessé.
- **Les séries** : « Les vraies », « Courtes » (les mêmes clubs, 2 de 3) ou « Éclair » (4 clubs, 2 de 3).

## 4. Les chiffres

- Un match tiré : buts attendus = 3 ± 0,0286 par point de cote ; une prolongation à pile ou face, ± 0,005 par point. Un 90 bat un 72 trois fois sur quatre.
- Les vraies séries : 8 clubs et trois tours de 4 de 7 jusqu'en 1974 ; 12 clubs jusqu'en 1979, les quatre premiers exemptés d'un 2 de 3 ; 16 clubs ensuite, le premier tour en 3 de 5 jusqu'en 1986, puis 4 de 7. Une simplification : le premier joue le dernier au classement de la ligue, sans divisions.
- Une saison : 20 matchs, 48 au plus avec les vraies séries, 28 avec les courtes, 26 avec l'éclair.

## 5. Les cas limites

Un nombre impair de clubs : les soirs de repos se rattrapent. Un match de saison fermé en plein jeu se reprend et compte une fois. Ton match à toi (les clubs, le lieu) revient tel quel en quittant la saison. Une saison abîmée ne se lit pas. Elle reste à l'appareil, comme le match qui attend. Clavier et manette : les mêmes touches qu'avant (Y au hasard, X change de côté).

## 6. Ce qu'il touche

`js/sur-glace.js`, `js/glace-menus.js`, `js/glace-saison.js`, `style.css`, `sw.js`, `index.html`. Une clé neuve : `cap82_glace_saison` ; aucune ne change de nom. La disposition en match ne bouge pas (JP, 29 déc. 2026).

## 7. Ce qui part

`MOTS_DES_PAS`, `deDuMenu`, `DE_SVG`, `CADENAS_SVG`, `pasDuMatch`, `sg-duel`, `sg-duel-ligne`, `sg-plaque`, `sg-plaque-nom`, `sg-plaque-qui`, `sg-de-rangee`, `sg-de-club`, `sg-des`, `sg-barre`, `sg-face`, `sg-mieux`, `sg-pale`, `sg-regles-accueil`, `sg-reprendre`, `sg-entrainement`.

Le trajet en trois pas forcés (clubs, trios, match) devient un accueil d'où tout est à un toucher.

**Ce qui reste** : l'écran des trios et la fiche (JP ne l'a pas remis en cause), les réglages en rangées (les mêmes, rangés par sujet), les leçons, la pause et tout ce qui se passe en match.

**La mesure** : `check_refonte` demande une ligne de jeu retirée pour deux ajoutées. La saison est un mode qui n'existait pas : elle ajoute environ 250 lignes sans rien remplacer, et la borne reste rouge pour cette raison. Elle n'a pas été touchée.

## 8. Les réglages

`SAISON` et `SERIES` (js/glace-saison.js). `ecart` : au-delà de 0,05, le meilleur club ne perd presque plus.

## 9. Les critères d'acceptation

- [x] Le calendrier, les comptes, les trois formats, la saison relue pareille, le poids des cotes : `check_glace_saison`
- [x] Chaque écran tient debout et couché ; une saison se joue de bout en bout : `essai_glace_saison`
- [x] Le dé, les verrous, les leçons, les boutons, la vibration sur les nouveaux écrans : `essai_glace_des`, `essai_glace_lecons`, `essai_glace_boutons`, `essai_vibration`
- [ ] À juger par JP à l'essai : le rythme d'une saison au téléphone
