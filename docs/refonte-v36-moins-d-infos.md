# V36 — moins d'infos à la fois : l'arrêt, l'Alignement, Ce soir

Le devis de trois écrans du Rogue allégés, sur maquettes approuvées par JP (28 déc. 2026).

## 1. Ce que JP a dit

JP, 28 déc. 2026 : *je trouve le card game dans les matchs confondant*, puis *ya trop d'information différentes en même temps dans plusieurs écrans*. Trois maquettes avant et après, au téléphone, posées sur carte ; sa réponse : *Oui, les trois*. La carte le disait : rien ne disparaît du jeu, mais les détails demandent un toucher de plus.

## 2. Ce que le joueur ressent

« Je vois quoi faire. » À l'arrêt, deux ou trois cartes qui se jouent, chacune sa phrase. À l'Alignement, qui est bon, qui produit, ce qui cloche. À Ce soir, le match, le gardien, l'affiche, et on joue.

## 3. Les règles du jeu

Aucune règle de match ne change ; seulement ce que l'écran montre, et où.

- **L'arrêt.** La rangée ne porte que ce qui se joue ici : tes cartes, puis les gratuites. Une carte dit qui ou combien de temps (« Jagr tire », « Pendant 3 min ») et un seul chiffre en gros (« But : 1 sur 5 »). La choisir dit le reste dans la ligne sous la glace : sa condition, son risque, les jambes, le duel. La carte en grand dit tout. Celles qui attendent leur moment sont dans « Mon paquet », avec quand elles se jouent et « Changer », qui revient à l'arrêt la page à tourner choisie. Qui saute tient en une ligne, « Sur la glace : 1er trio et 1re paire · changer », qui déplie les jetons.
- **L'Alignement.** La position, le nom, la cote, les points ; un gardien, ses victoires. Une ligne sous le nom seulement quand ça presse, en rouge. Les badges, l'accord et les jambes d'un joueur sont à sa fiche ; ses autres chiffres, à Mon club.
- **Ce soir.** Le proprio en une ligne (ses trois demandes à la vue du quart), les deux clubs et ta chance, le gardien qui part en un bouton qui envoie l'autre, le geste du match. Les pochettes sont à tes jetons et à la Masse, le banc et le paquet à l'Alignement, l'analyste à « Leurs lignes ». Les matins de nouvelles et les soirs de duel gardent leur ligne.

## 4. Les chiffres

La chance de but d'une carte compte déjà celle qu'elle parte (`o.but`) ; elle se dit « 1 sur N » (`surN`). Rien n'est recalculé pour l'écran.

## 5. Les cas limites

Aucune carte ne se joue : la rangée le dit. Deux exemplaires : la jumelle reste à sa place, éteinte. Une maudite, qui ne se change pas, a sa ligne sans bouton. En avantage ou en désavantage, tes unités spéciales sautent : pas de ligne à déplier. L'écran court : les jetons prennent la place de la rangée. Les clés de sauvegarde ne bougent pas.

## 6. Ce qu'il touche

`js/arret.js`, `js/carte-jeu.js`, `js/run-scenes.js`, `js/run-jeu.js`, `js/run.js`, `style.css`, `scripts/check_arret.mjs`, `scripts/check_dos.mjs`, `scripts/check_dire_plus.mjs`, `scripts/check_revue_jouee.mjs`, `scripts/essai_arret.mjs`, `scripts/check_scene.mjs`, `scripts/essai_run.mjs`.

Règles défaites, par ce choix : « le verso de C » (V36, 18 déc.), « l'Alignement dit ce que tu as » pour ses quatre chiffres (3 déc.), la ligne des pochettes et le banc à Ce soir (V34).

## 7. Ce qui part

- `ligneDEffet`, remplacée par une phrase ; le tableau, la boîte et le pied du dos, `cjd-tab`, `cjd-boite`, `cjd-pied`, `boite-courte`, `sans-pied`, `sans-cout`.
- `cj-vers-pas`, `cj-retour` : le groupe « Pas à cet arrêt » au bout de la rangée, son compteur et sa tuile de retour.
- `VUES_DES_LIGNES`, `seg-s`, `icosDeLAccord` : les trois vues de l'Alignement et l'accord en tête de chaque trio.
- `tonBancEnJetons`, `arretsChezToi`, `rn-jetons`, `rn-pile`, `rn-avec-pile`, `rn-chance-sous` : ton banc, ton paquet, le second gardien et les trois lignes sous ta chance, à Ce soir.

**Ce qui reste** : la carte en grand, « Mon paquet » et le recto des cartes (JP les a voulus tels quels), l'aperçu sur la glace, les deux touchers, la colonne de l'ordinateur, la ligne rouge de l'Alignement, « Leurs lignes ».

## 8. Les réglages

Aucun.

## 9. Les critères d'acceptation

- [x] Chaque dos à 128 et 150 px : rien de coupé, 12 px au moins, le chiffre sur deux lignes au plus — `check_dos`
- [x] La rangée ne montre que ce qui se joue ; « Changer » tourne la bonne page ; qui saute se déplie sans couvrir la glace — `essai_arret`, `check_arret`
- [x] Ce soir tient sans défiler ; les pochettes s'ouvrent de tes jetons et de la Masse — `check_scene`, `essai_run`
- [x] Ce qui part est parti, le jeu retire autant qu'il ajoute — `check_refonte`
- [ ] À juger par JP à l'essai : le match à cartes se comprend-il du premier coup ?

## Les tranches

Une seule PR : les trois écrans se tiennent.
