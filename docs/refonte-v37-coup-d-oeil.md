# V37 — le coup d'œil : l'Alignement en tuiles, les cartes par famille

Le devis de deux écrans du Rogue, sur maquettes approuvées par JP (28 déc. 2026).

## 1. Ce que JP a dit

JP, 28 déc. 2026, après l'essai des écrans allégés (docs/refonte-v36-moins-d-infos.md) : *dans alignement, moins d'infos et cie, je veux coup d'oeil plus faicle, pas perte d'info, aussi, la page des cartes pour match, trop de cartes et aps assez clair la gestion*. Sur maquettes : *Les deux, cartes pliées (A)*. Puis : *trios par défaut met parfois deux gars bon trio, mais mauvaise position*.

## 2. Ce que le joueur ressent

« Je vois mon club d'un coup, et je sais où est le reste. » Alléger, c'est mieux ranger, jamais retirer.

## 3. Les règles du jeu

- **Coup d'œil.** Tes lignes comme sur la glace : trois tuiles par trio, deux par paire. Une tuile porte le visage (il ouvre la fiche), le nom, les points, la cote, une ligne pour ce qui presse ou, sinon, ses badges, et ses jambes en trait du bas. L'accord de la ligne est à sa tête.
- **Tous les chiffres.** Le même alignement en tableau : la cote, les buts, les passes, les points, le +/−, les tirs, les mises en échec, les blocs, le temps de glace, les jambes ; au filet, la fiche du gardien. Il glisse de côté, le nom figé.
- **Échanger.** Dans les deux vues, un joueur, puis l'autre, puis « Échanger ».
- **Ranger au mieux.** Les meilleurs trios, chacun à sa position, comme au départ de la run (`rangerChacunASaPosition`). Le bouton prenait le glouton de l'IA, qui comble le centre puis les ailes sans revenir en arrière.
- **Les cartes.** Le compte en tête (20 / 20), puis une boîte par famille : Attaque, Défense, Robustesse, Jeu d'équipe, et les maudites. Au téléphone, une famille montre les noms ; touchée, elle s'ouvre, une rangée par carte avec « − » et « + ». Les cartes gardées qui n'ont pas de place sont dans leur famille, en creux. Une carte touchée ouvre sa fiche.
- **Le banc.** Tes adjoints, ta règle de saison et ta carte de run, qui étaient sous le paquet, sont à l'onglet Banc.

## 4. Les chiffres

Aucun chiffre neuf : ceux de `R.stats`. Aucune règle de match ne bouge, sauf l'alignement que rend « Ranger au mieux ». Les robots gardent le glouton (`rangerParValeur`) : leurs mesures ne bougent pas.

## 5. Les cas limites

Un effectif sans titulaire possible pour une case : l'échange le moins mauvais. Un club-école qui déborderait le plafond : l'alignement d'avant reste. Une maudite n'a pas de « − ». Une tuile étroite tait la case, que sa place dans le trio dit déjà. Les clés de sauvegarde ne bougent pas.

## 6. Ce qu'il touche

`js/run-scenes.js`, `js/run-jeu.js`, `js/run.js`, `style.css`, `scripts/check_scene.mjs`, `scripts/check_run.mjs`.

Règle défaite, par ce choix : « chaque rangée porte la position, le nom, la cote et les points, rien d'autre » (28 déc., au matin).

## 7. Ce qui part

- `rn-outils`, `rn-agir`, `teteTenue` : le tableau à quatre colonnes de l'Alignement et sa barre.
- `rn-table`, `cj-vide`, `fj-gestes` : la table du paquet en vraies cartes, ses places vides et les deux gestes au bas de la fiche.

**Ce qui reste** : la fiche d'une carte et la carte elle-même (JP les a voulues telles quelles), le bandeau du joueur tenu, « Défaire », la ligne rouge.

## 8. Les réglages

Aucun.

## 9. Les critères d'acceptation

- [x] Les vingt-trois dans les deux vues ; à l'ordinateur, sans défiler ; aucun nom ni aucun point coupé — `check_scene`
- [x] « Ranger au mieux » ne laisse, dans une ligne, aucun échange qui placerait mieux deux joueurs — `check_run`
- [x] La fiche d'une carte s'ouvre d'une famille — `check_scene`
- [ ] À juger par JP à l'essai : le coup d'œil, et la gestion du paquet

## Les tranches

Une seule.
