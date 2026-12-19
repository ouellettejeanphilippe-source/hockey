# 18 déc. 2026 · La carte se lit dans la main : trois maquettes de l'arrêt (V36)

JP, le 18 déc. : *Le UI pour les cartes, c'est épouvantable comme joueur* ; sa direction, sur carte : **la carte se lit dans la main**. Puis, pendant les maquettes : *Pas de texte par dessus le jeu, visuel plus clean et lisible.*

## Ce qui est fait

- **Trois maquettes de l'arrêt du match à cartes**, sur la même situation réelle (2e, 12:40, 1-2 contre les Canadiens 1992-93, ils viennent de marquer) et les vraies cartes de `CARTES` : **A · Le présentoir** (la rangée sous la glace, le recto 5:7 à 128 px), **B · La carte couchée** (la carte horizontale en colonne au pouce, à côté de la glace debout), **C · Le verso, en page de classeur** (la main par le dos, six versos par page). Chacune en cinq états (au repos, une carte choisie et son aperçu, jouée et ce qu'elle a changé, une durée qui court, aucune carte jouable), fluide de 360 × 640 à 1440 × 900. `docs/maquettes/v36-main-a.html`, `-b`, `-c` (les états par ancre), l'index `docs/maquettes/v36-main-lisible.html`, les captures `docs/maquettes/v36/`.
- **Pareil dans les trois** : deux touchers pour lire puis jouer une carte jusqu'à la reprise (aujourd'hui 4) ; rien d'écrit sur la glace (le visé s'allume, la flèche, la lumière du but, le halo d'une durée ; les mots vont dans une ligne sous la glace, à la place de `.gl-dit`) ; « Au jeu » et « Passer » deviennent **Mise en jeu** et **Jouer · mise en jeu**.
- **Le devis** : `docs/refonte-v36-main-lisible.md` (le constat chiffré, ce qui part de js/arret.js, js/glace.js et style.css pour chacun, où va chaque texte qui était sur la glace, les règles à redemander, la question à JP).

## Mesuré

Dans Chromium (`chrome-headless-shell` de Playwright), sur 48 rendus (cinq états, l'onglet « Pas à cet arrêt » de C, trois tailles) : aucun texte sous 12 px, aucun nom coupé (*Le jeu robuste dès la première présence*, 39 lettres, compris), aucune cible sous 44 × 44, rien hors de l'écran, aucune page qui défile, aucun texte sur la glace.

| à 390 × 844 | A | B | C | aujourd'hui |
|---|---|---|---|---|
| carte | 128 × 179 | 199 × 142 | 111 × 156 | 96 × 134 |
| nom | 14 px | 15 px | 13 px | ≈ 6 px |
| ligne d'effet | 13 px | 15 px | 13 px | absente |
| cartes entières | 2 (+1) | 3 | 6 | chevauchées |
| la glace | debout 140 × 330 | debout 163 × 383 | couchée 374 × 159 | debout |

## À trancher par JP

- Laquelle des trois, ou quel mélange. Ma recommandation : B (la mieux lue, la plus grande glace), au prix de deux règles (le carton 5:7, la main du bas) ; A si ces règles tiennent.
- Les règles que les trois défont : le toucher qui ouvre en grand, la zone sur la glace, « Au jeu », le verdict sur la glace, le mot du geste sur la glace.

## Où reprendre

- PR en brouillon : rien n'est codé dans le jeu. Le code suit la maquette choisie, en cinq tranches (le devis, « Les tranches »), la première étant la glace sans texte.
