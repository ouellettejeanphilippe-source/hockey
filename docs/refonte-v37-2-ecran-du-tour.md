# Refonte — V37, tranche 2 · Sur table, l'écran du tour (la maquette A)

**Un devis tranché.** JP a choisi la maquette A, La porte du banc, le 19 déc. 2026, sur carte : *A*, telle quelle, sans mélange, jugée sur les captures de téléphone (docs/maquettes/v37-tour-a.html ; le devis du tour d'équipe : docs/refonte-v37-sur-table-tour-equipe.md, partie 13). Cette tranche la code dans le vrai jeu, sur le moteur de la tranche 1.

## 1. Ce que JP a dit

- 18 déc. 2026, pour tous les écrans de match : *pas de texte par dessus le jeu, visuel plus clean et lisible*.
- 19 déc. 2026, sur carte : *A* — tes cinq en tuiles sous la glace, la tuile choisit la pièce, la glace zoome sur 7 colonnes autour d'elle.
- L'audit du 19 déc. : une case du plateau fait 26 à 29 px au téléphone, sous les 44 pt d'Apple et les 48 dp de Google, et le tour d'équipe fait toucher 3,6 pièces par tour au lieu de 2,1.

## 2. Ce que le joueur ressent

Au début de son tour, il voit ses cinq comme à la porte du banc : qui est à jouer. Il touche une tuile ; la glace se rapproche de la pièce, ses cases de patin se teintent, et ses gestes s'alignent dessous, le sûr d'abord. Avant un pari, les tuiles de ceux qu'un raté lui ferait perdre deviennent rouges, et la ligne le dit. Un contact montre ses soutiens et ses trois issues avant le dé. Rien n'est écrit sur la glace : il lit la glace avec les yeux, et les mots dessous.

## 3. Les règles de l'écran

1. **Rien d'écrit sur la glace** : des visages (la photo, cerclée de la couleur du club), la rondelle, des anneaux (choisie, jouable, visée, hors-jeu, souffle), des cases teintées (patiner sans dé) ou hachurées (une esquive ou une bataille), le dé en points. La chance, le dé en mots, le verdict et le sifflet se lisent dans la ligne sous la glace.
2. **La ligne** : deux lignes réservées. La première dit ce qui se passe (la pièce choisie et ses nombres, le dé, le verdict, le sifflet, le tour d'en face) ; la seconde ce qu'un raté coûterait (« Raté : ton tour finit, Lafleur et Lemaire ne joueront pas » ; au-delà de deux, « les 4 en rouge ne joueront pas »).
3. **Les tuiles** : tes cinq ; chacune dit à jouer, en cours, a joué, perdu, au sol, rien à jouer, ou « en jeu » en rouge quand la pièce choisie a un pari qui finirait le tour en ratant (`chanceQuiCoupe`, la règle même de l'IA). Pendant le tour d'en face, les leurs. La tuile choisit la pièce ; la retoucher la repose.
4. **La loupe** : au téléphone (moins de 1000 px de large), une pièce choisie, la glace se recadre sur sept colonnes autour de sa portée (ses cases de patin, les adversaires qu'elle vise) ; à l'ordinateur, la patinoire entière.
5. **Les gestes** : un bouton par geste et par cible (« Passer à Lafleur 83 % », « Frapper Ratelle »), le sûr d'abord avec le mot « sûr », puis les paris de la meilleure chance à la pire ; le contact prend la rangée, avec ses trois issues en une barre et ses soutiens (« +1 : Lemaire »). Sur un écran court, trois de front, le verbe court (↗ Shutt).
6. **Une case à dé s'arme avant de se jouer** : le premier toucher l'arme (l'anneau d'or, sa chance dans la ligne, un bouton « Patiner là »), le second la joue. Une case sans dé se joue au premier toucher.
7. **Le pied** : Trios (au début du tour), la fiche, Finir mon tour ; chaque bouton de 44 px au moins.

## 4. Les chiffres

Mesurés par `essai_tour` (Chromium, Canadiens contre Bruins 1976-77, une graine fixe) :

| | 390 × 844 | 360 × 640 | 1440 × 900 |
|---|---|---|---|
| Une tuile | 72 px | 48 px | 77 px |
| Une case offerte qu'un doigt touche, une pièce choisie | 56 px (la loupe) | 51 px (la loupe) | 38 px (la souris) |
| Un bouton du panneau, au plus petit | 44 px | 44 px | 44 px |
| Le texte le plus petit | 12,5 px | 12,5 px | 12 px |
| Une case sans loupe (on ne la touche pas : on choisit par les tuiles) | 21 px | 14 px | 38 px |
| Les cases de patin de Lafleur dans la loupe | 30 sur 44 | 23 sur 44 | 44 sur 44 |

## 5. Les cas limites

- **Une pièce qui patine loin** (Lafleur, PA 6) a plus de cases que sept colonnes n'en montrent : 30 sur 44 à 390 px, 23 sur 44 à 360. Les autres ne se touchent pas tant que la loupe est là. À regarder à l'essai : si ça gêne, glisser la loupe du doigt est la suite naturelle (pas dans cette tranche).
- **Au début du tour, la pièce n'est plus choisie d'office.** L'écran d'avant élisait le porteur ; la maquette ouvre sur les cinq tuiles.
- **Un geste impossible n'est plus montré éteint avec sa raison** (S45) : la maquette ne montre que ce qui se joue. La règle d'un geste reste dans le volet des règles (« ? »).

## 6. Ce qu'il touche

- `js/plateau.js` : la glace sans texte, la loupe, le panneau (la ligne, les tuiles, les gestes, le pied), le jet qui sait sa pièce et s'il coupe le tour.
- `js/table.js` : `chanceQuiCoupe` exportée (l'écran lit la règle de l'IA) ; le « ? » d'un geste et l'écart d'un duel retirés.
- `style.css` : la glace, les jetons-visages, le panneau ; `index.html` : le panneau à la place de la barre d'ancrage.
- `scripts/essai_tour.mjs` (neuf), `scripts/smoke_table.mjs` (le joueur scripté de l'écran A), `scripts/check_regles.mjs`.

## 7. Ce qui part

**Dans le plateau.js** : la figurine et ses trois lettres (`figurine`, `patineurSvg`, `gardienSvg`, `nomTrois`, `pasEcrits`), remplacées par le visage ; les boutons de la barre (`modeBouton`, `modeEteint`, `boutonDevie`, `ICONE_GESTE`), remplacés par un bouton par geste et par cible.

**Dans le table.js** : `expliquerGeste`, `MOTS_GESTES` (le « ? » d'un geste éteint) et `ecartDuel` (le détail « TI 4 +1 c. AR 5 » des boutons).

**Dans la feuille de style** : la barre d'ancrage et sa rangée de tuiles (`.t-dock`, `.t-cmd-liste`, `.t-cmd-fermer`, `.t-mode`, `.t-mode-non`, `.t-ico`, `.t-reste`) ; ce qui s'écrivait sur la glace (`.t-figurine`, `.t-role`, `.t-nom`, `.t-nom-long`, `.t-nom-court`, `.t-etroite`, `.t-marque`, `.t-risque`, `.t-pas`, `.t-cotes`, `.t-cote-piece`, `.t-hj`, `.t-vide-air`, `.t-dg-texte`, `.t-dg-calcul`, `.t-dg-mot`, `.t-flash-mot`, `.t-sifflet-mot`) ; le dé de la barre (`.t-de-verdict`, `.t-de-roule`, `.t-de-boutons`).

**Ce qui reste** : la patinoire en SVG, la lecture du trajet (S74), le tour d'en face pièce par pièce, le dé sur la case du geste, la relance, le volet (la fiche, le banc des trios, le fil), la feuille du match, les tirs de barrage (sous la glace maintenant).

## 8. Les réglages

| Constante | Valeur | Pourquoi |
|---|---|---|
| `LOUPE_COLS` | 7 | La maquette A, telle quelle : une case de 51 à 56 px au téléphone. |
| La loupe, sous | 1000 px de large | À l'ordinateur, la souris vise une case de 38 px ; la patinoire entière se lit. |
| Un écran court | moins de 700 px de haut | Les tuiles à 48 px (le visage et l'état), trois gestes de front. |

## 9. Les critères d'acceptation

- [x] Rien d'écrit sur la glace, à trois tailles et pendant un match entier — `essai_tour`, `smoke_table`.
- [x] Chaque tuile, chaque geste, chaque bouton et chaque case touchable de 44 px au moins à 390 × 844 et 360 × 640 — `essai_tour`.
- [x] La page ne défile pas, le panneau finit dans l'écran, aucun texte sous 12 px — `essai_tour`.
- [x] Avant un pari, les tuiles « en jeu » et la ligne qui nomme ce qu'un raté coûte ; le contact avec ses soutiens et ses trois issues — `essai_tour`.
- [x] À 1440 px, le panneau à droite de la patinoire entière — `essai_tour`.
- [x] Un match joué au doigt jusqu'au bout, le point du porteur avec la rondelle — `smoke_table`.
- [x] Ce qui part est parti — `check_refonte docs/refonte-v37-2-ecran-du-tour.md`.
- [ ] **À juger par JP à l'essai** : la loupe aide-t-elle ou cache-t-elle trop ? Les tuiles « en jeu » font-elles réfléchir à l'ordre ?

## Les tranches

Une seule : cet écran. La suite du devis V37 (la recrue remesurée, la reprise d'un match, l'esquive pour tous) ne change pas.
