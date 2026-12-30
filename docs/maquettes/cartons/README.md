# Cartons de hockey · revue des collections

**180 propositions à évaluer, une seule fenêtre par carte.** Chaque décennie décline 30 compositions en six maisons fictives. Les familles reviennent d’une époque à l’autre avec les polices, le papier et les finitions de l’époque. Les éditions du jeu restent indépendantes du modèle.

![Six collections pour la même équipe](collections/buffalo.png)

## Lire les planches

Les rangées représentent les fabricants. Chaque rangée se lit de gauche à droite. Le même nom et le même club sur chaque planche permettent de juger le dessin. Pour le repérage, noter la décennie et le numéro du modèle ci-dessous.

| Maison | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| Gradins | 01 Affiche | 02 Billet | 03 Fanion | 04 Télé-match | 05 Chandail |
| Objectif | 06 Reportage | 07 Contact | 08 Ligne de but | 09 Une | 10 Panoramique |
| Élan | 11 Percée | 12 Ruban | 13 Relais | 14 Échappée | 15 Accélération |
| Blason | 16 Écusson | 17 Cocarde | 18 Turbine | 19 Honneur | 20 Pavillon |
| Platine | 21 Galerie | 22 Gaufrage | 23 Épreuve | 24 Poinçon | 25 Héritage |
| Boréal | 26 Onde | 27 Éclipse | 28 Orbites | 29 Éclats | 30 Aurore |

[1970](collections/1970.png) · [1980](collections/1980.png) · [1990](collections/1990.png) · [2000](collections/2000.png) · [2010](collections/2010.png) · [2020](collections/2020.png)

## Essayer dans le dépôt

Servir le dépôt par HTTP et ouvrir `/docs/maquettes/cartons/collections/`. [La galerie](collections/index.html) permet de choisir le joueur, le club et la saison, de modifier le lettrage et les couleurs puis de comparer les éditions. Par défaut, aucune photo. Choisir Portrait ou Match pour voir la carte montée. Les planches montrent les cadres de base sans les repères de jeu. Elles ne sont pas chargées par le jeu.

Dans le jeu de cette branche, `/?collection=13` applique Relais à toutes les cartes de joueur en respectant leur époque. Les numéros 1 à 30 sont acceptés. `/?collection=saison` fait varier le modèle selon l’année de départ de la saison. L’URL habituelle garde les séries publiées. Cette sélection d’essai ne touche pas la sauvegarde. La PR reste en brouillon pour la revue.

- [Compositions](../../../js/collections.js) — un tracé de réserve par recto. Le texte SVG reste variable. Les encres viennent de la saison. L’écusson du jeu est posé à part.
- [Données de la carte](../../../js/repechage.js) — `cartonDe(p, {modele: 13})` emploie les mêmes données au vestiaire, en miniature et sur la fiche.
- [Montage](../../../js/cartes.js) — action de la saison ou du club quand elle existe, avec son point de cadrage. Un portrait de secours reste inerte tant que l’image fonctionne. Le format couché suit la disponibilité d’une action en 7:5. Pas de deuxième portrait. Les éditions Base, Cadre, Hors-cadre, Or et Holo réutilisent les repères et effets du jeu. Les versos des saisons sont conservés.
- [Contrôle](../../../scripts/check_collections.mjs) — lancer `node scripts/check_collections.mjs`. Les contrôles de structure ne remplacent pas la revue à l’écran des noms longs ni des masques.

## À l’agent qui fera le tri

Pour chaque choix, noter la décennie, le numéro de modèle, la photo conseillée et un verdict motivé. Comparer les joueurs d’une même équipe, les équipes à faible contraste et les saisons d’un club qui a changé de couleurs. Vérifier la fiche, le vestiaire et la miniature, en particulier les rubans et le tirage. On peut écarter toute une famille. Ne pas fusionner la PR pendant le tri.

[Recherche par décennie](decennies.md) · [Procédés de fabrication](fabrication.md) · [58 références visuelles](visuels.md)

Les premiers essais et le prototype à deux fenêtres ont été retirés de cette sélection. Ils restent consultables dans l’historique de la branche.
