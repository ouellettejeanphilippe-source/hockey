# 29 décembre 2026 — Sur glace, la diffusion au complet et les menus couchés (V44)

JP : *Je veux un full broadcast package avec avant match, entre période, post match, avec personnalité et variété* ; puis, devant un premier essai au ruban et au crayon : *il faut garder la version qu'on avait, mais ajouter features, pas changer le thème pour quelque chose de random*. Devis : `docs/refonte-v44-sur-glace-diffusion.md`.

- **Neuf**, dans l'habillage en ligne : trois plans avant le match, deux ou trois à l'entracte (l'analyse ouvre), deux à quatre après. D'où partent les tirs, le vrai chemin d'un but, les trois étoiles. Sept histoires d'avant-match, huit d'entracte, jamais la même deux fois de suite.
- **Neuf, couché** : les clubs, les trios, le match et la pause rangés en largeur ; l'alignement entier se lit d'un coup.
- **Écarté** : l'habillage au ruban, refusé par JP. Rien n'en reste dans le jeu.
- **Juges** : `check_diffusion`, neuf ; `check_encadres`, `check_tele` et `essai_glace_encadres` suivent les plans neufs.
- **Tranché** : la vue de jeu couchée reste comme elle est. JP : *Je veux pas qu'on change la disposition, c'est plus pour les menus en dehors du match*.
- **Corrigé en passant** : à deux doigts, quand l'écran gèle un instant, le doigt tenu partait en mise en échec, et la glissade ou le toucher court en harpon. L'heure du doigt tranche maintenant. Trouvé parce que `essai_glace_doigt` rougissait au CI, ici comme dans une autre PR ; trois gestes de plus l'y jugent.
