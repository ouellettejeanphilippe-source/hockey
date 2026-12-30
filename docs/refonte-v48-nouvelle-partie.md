# V48 — « Nouvelle partie » : les menus du 82-0 et de Sur table

## 1. Ce que JP a dit

30 déc. 2026 : *uniformiser les ui et ux de tous les modes de jeux […] comme les menus d'un nhl, différents d'un mode à l'autre mais cohérents*. Devant la maquette (les deux menus d'aujourd'hui, les quatre neufs), sur carte : « Oui, comme sur l'image ».

## 2. Ce que le joueur ressent

Le 82-0 et Sur table se règlent comme « Un match » : les mêmes flèches, le même bouton abricot, l'image du mode en grand. Tout tient à l'écran.

## 3. Les règles

- Une ligne par réglage : ce que c'est, ce que ça fait, sa valeur entre deux flèches. La ligue s'ouvre aussi en liste.
- La franchise ne se montre que si le repêchage la demande : le club, ses flèches, et tous les clubs en grille.
- Sur table : « Match rapide » ou « Tournoi » d'abord, puis seulement les réglages qui servent.
- Un seul bouton plein. Une partie entamée : « Reprendre » à côté de « Recommencer », qui dit combien de joueurs il efface.
- ‹, Échap et le retour d'Android ramènent au menu quand on en vient.

## 4. Les chiffres

Les cases, le plafond et les relances sont lus dans js/sim.js. Aucun réglage du jeu ne bouge.

## 5. Les cas limites

« La saison », au repêchage, n'existe qu'avec une ligue fixée. « Au hasard » reste dans la ligue et la franchise ; le match rapide jette aussi ce dé-là. Les Golden Seals prennent l'écusson de leur dernier club. À 320 × 568, avec une franchise, le menu défile ; à 390 × 844, jamais.

## 6. Ce qu'il touche

`js/partie.js`, `js/cadre.js`, `js/game.js`, `js/modes-table.js`, `index.html`, `style.css`. Aucune clé de sauvegarde, aucun dé.

## 7. Ce qui part

`majPiedPartie`, `poserBrouillon`, `semerBrouillon`, `oublierBrouillon`, `epoqueChoisie`, `REGLAGES_PARTIE`, `demarrageEnCours`, `npGo`, `npExhibition`, `npAide`, `npResume`, `npReprise`, `npGoNote`, `closePartieBtn`, `epoqueSelect`, `franchiseSelect`, `franchiseLignee`, `repechageRow`, `np-body`, `np-go`, `np-lignee`, `opt-select`, `i-new`.

Restent : l'identité tirée avant le tournoi, « Comment on joue » en cinq cartes (sous le ?), le format que chaque mode garde pour lui.

## 8. Les réglages

Les mêmes qu'avant. Le format de Sur table (Éclair ou Complet) se choisit ici, pour le match rapide comme pour le tournoi.

## 9. Les critères d'acceptation

- [x] Le 82-0 — `smoke`, `essai_820`, `essai_ecrans`, `essai_exhibition` (le hasard)
- [x] Sur table — `smoke_table`, `essai_revue_table`, `essai_eclair`, `essai_redimension`
- [x] Les parties, hors réseau — `essai_parties`, `essai_hors_reseau`
- [ ] À juger par JP : choisit-on aussi vite qu'avec les gros boutons ?

## Les tranches

1. Un match (V46). 2. Le même match partout (V47). 3. Les menus du 82-0 et de Sur table (ici). 4. Le Rogue, en dernier.
