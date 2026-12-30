# V46 — Un match : un seul cadre pour Simulé, À cartes et Sur glace

## 1. Ce que JP a dit

30 déc. 2026 : *Faudrait aussi, tranquillement, uniformiser les ui et ux de tous les modes de jeux, pour que ça soit pareil, comme l'es menus d'un nhl different d'un mode a l'autre mais sont cohérents*. Devant deux maquettes : *Tu peux hybride? La clarté du nouveau Rogue avec moins d'effets 3d?* Sur carte : « Oui, l'hybride ».

## 2. Ce que le joueur ressent

Il change de mode sans réapprendre les boutons. L'image dit où il est (deux vedettes, ou l'aréna) ; le reste est à la même place.

## 3. Les règles

- En haut : ‹ revient d'un écran, le titre, le mode dessous, ? ouvre l'aide. Au bas : un seul bouton plein, abricot ; « Au hasard » à côté.
- Les deux clubs, Toi puis Eux : l'écusson, le nom, attaque, défense et filet, la cote. Les flèches passent au club voisin et à l'année voisine ; toucher le club les montre tous, et un toucher prend.
- Ce qui est choisi est souligné. À plat : ni dégradé, ni ombre, ni relief.
- Debout, l'image en haut et le menu sous le pouce ; en largeur, l'image à gauche et le menu à droite.
- Simulé : on choisit un match, une série ou 100 fois, puis « Au jeu ». Le résultat a son écran.

## 4. Les chiffres

La cote est celle de Sur glace (`clubSur100`). Vérifiée au moteur de Simulé : 40 paires de clubs de six saisons, 60 matchs chacune, corrélation de 0,90 entre l'écart de cote et les victoires ; l'écart de plus de 4 points va au bon club 21 fois sur 21.

## 5. Les cas limites

Un club sans photo garde sa couleur. Une saison qui se charge éteint « Plan de match ». Un match gardé avertit avant « Au jeu ». Une flèche saute le club-saison d'en face. L'affiche gardée (`cap82_exhibition`) ne change pas de forme.

## 6. Ce qu'il touche

`js/cadre.js`, `js/exhibition.js`, `js/match-cartes.js`, `js/glace-menus.js`, `js/sur-glace.js`, `js/cotes-sur-100.js`, `js/franchises.js`, `js/actions.js`, `js/game.js`, `sw.js`, `style.css`. Aucune clé de sauvegarde. En match, rien ne bouge.

## 7. Ce qui part

- Simulé : `exh-bandeau`, `selecteur`, `saisonVue`, `memoriser`, `exh-feuille`, `exh-tete`, `exh-affiche`, `exh-choix`, `exh-grille`, `exh-actions`, `exh-fermer`, `exh-attente`.
- À cartes : `av-tete`, `aff-club`, `soir-nom`, `fermerBtn`.
- Sur glace : `tourneSaison`, `decennies`, `sg-bandeau`, `sg-tourne`, `sg-fleche`, `sg-ecussons`, `sg-lien`, `sg-milieu`, `sg-bas-menu`, `sg-epoque`.

Restent : le face-à-face de Simulé (choisi par JP le même jour), la feuille de match, le plan de cartes, l'aréna peinte, tout l'écran en match.

## 8. Les réglages

L'image garde 96 px au moins ; le menu, 500 px au plus en largeur.

## 9. Les critères d'acceptation

- [x] Simulé, d'un bout à l'autre — `essai_exhibition`
- [x] À cartes — `essai_plan`
- [x] Sur glace, debout, couché, à la manette — `essai_glace_saison`, `essai_glace_des`, `essai_glace_manette`
- [x] Rien ne déborde à 320 px
- [ ] À juger par JP : se reconnaît-on d'un mode à l'autre ?

## Les tranches

1. Un match (ici). 2. Le pointage, la pause et la fin, communs (JP, sur carte : « Oui, partout »). 3. Le 82-0 et Sur table. 4. Le Rogue, en dernier.
