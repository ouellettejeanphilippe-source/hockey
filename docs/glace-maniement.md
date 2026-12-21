# Sur glace : le bâton qui feinte le gardien (devis, 20 déc. 2026)

## 0 bis. Le gardien large comme avant (JP, le 20 déc. 2026, sur carte, après #620)

*Gardien large comme avant* : `demi` revient à 1,0 m et `angle` à 0,4/0,8 ; le reste de #620 reste.

| L'échappée (300 essais, l'humain simulé) | Le gardien de 0,88 m (#620) | Large comme avant |
|---|---|---|
| droit, le tir à un coin | 17 % | **2 %** |
| la feinte Y, le tir de l'autre côté | 33 % | **29 %** |
| au maniement (la direction d'un côté puis de l'autre) | 24 % | **24 %** |

| Buts par match de 6 min, par club (`mesure_arcade` de #606, 40 matchs) | Le gardien de 0,88 m (#620) | Large comme avant |
|---|---|---|
| l'IA contre l'IA | 3,1 et 3,1 (arrêts ,82) | **2,9 et 2,4** (,86 / ,88) |
| l'humain simulé (toi) contre l'IA (eux) | 3,8 et 3,3 (,83) | **4,0 et 2,0** (,81 / ,91) |

## 0. Les réponses de JP (le 20 déc. 2026, sur carte) et ce qui est livré

- **Les commandes : aucune neuve.** À la manette *Non, sur stick principal* ; au clavier, aux boutons, à une main *stick gauche*. Le maniement se fait avec LA DIRECTION elle-même, sur tous les supports : avec la rondelle, quand tu changes de direction, la lame (et la rondelle) part tout de suite du côté demandé, jusqu'à 0,7 m, pendant que le corps suit avec son erre de NHL 94. Un aller-retour vif de la direction fait la feinte. Y garde son pas de côté. Le prototype `?baton` (le stick droit, N et M) est parti.
- **Le gardien qui pousse : oui.** Allumé ; il mord sur ce que les MAINS font de la rondelle (la lame, le pas de Y), pas sur un porteur qui patine de biais ; sa cote Arrêts règle sa morsure.
- **Le tir droit en échappée : gardien un peu moins large.** 0,88 m de demi-largeur (17 % au tir droit), et il prend plus de l'angle (0,6/0,9). La rondelle portée dans ses jambières, il la gèle.

| L'échappée (300 essais, l'humain simulé) | Avant | Livré |
|---|---|---|
| droit, le tir à un coin | 0 % | 17 % |
| la feinte Y, le tir de l'autre côté | 2 % | 33 % |
| au maniement (la direction d'un côté puis de l'autre) | 3 % | 24 % |

| Buts par match de 6 min (`mesure_arcade` de #606, 40 matchs) | `main` | Livré |
|---|---|---|
| l'IA contre l'IA | 4,1 (arrêts ,89 / ,93) | 6,2 (,82 / ,82) |
| l'humain simulé contre l'IA | 3,6 (,93 / ,92) | 7,1 (,83 / ,83) |

La conduite : tout droit, la lame ne bouge pas ; au virage, le corps tourne exactement aussi vite qu'avant, et la rondelle part de côté plus tôt (183 ms contre 217). Sous un bâton collé : 9 % de rondelles perdues pour un Jeu 6-11, 2 % pour un 13-18. **Au feel de JP** : le match est plus ouvert (deux à trois buts de plus, presque tous de la largeur) ; si c'est trop, le levier est la largeur du gardien (docs/decisions.md).

Ce qui suit est le devis d'avant les réponses.


JP, le 20 déc. 2026 : *séparer bâton et patinage légèrement* ; puis *je veux pouvoir feinter le gardien avec mouvement du stick*. Donc : pendant que ton joueur patine dans une direction, la rondelle va d'un côté à l'autre de la lame (coup droit, revers), quelle que soit la direction du patin, et c'est ce déplacement qui trompe le gardien. Les décisions du 18 déc. tiennent : le gardien réagit vite et suit lentement, et c'est le déplacement de la rondelle qui le trompe, pas un geste détecté (`docs/decisions.md`).

Mesuré par `scripts/mesure_maniement.mjs` : une échappée seule depuis la bleue, 300 essais par façon, un humain simulé (il voit en retard, il vise au jugé), des cotes tirées au sort (Arrêts 8 à 16, Tir et Jeu 6 à 18).

## 1. Ce que fait la feinte aujourd'hui (le relevé)

**Le bouton Y, rondelle portée** (`FEINTE`, `manier`, js/physique.js) : ce qu'il fait vraiment, c'est un pas de côté du corps.

- Ton joueur se déporte de 1,04 m en 0,3 s ; la lame part de 1 m de côté pendant ces 0,3 s, puis revient.
- Mesuré à 6 m du but, la rondelle bouge de 1,3 m au plus, dont 1,04 m viennent du corps. Elle ne revient pas : le corps est resté déporté. C'est un pas de côté, pas un coup droit-revers.
- Elle trompe un défenseur qui s'est déjà commis (son harpon ou sa charge en cours) : il reste planté 0,35 s.

**Le gardien** (`gardien`, `placeDevant`) lit la rondelle elle-même, pas le joueur ni un geste :

- il la voit avec 0,06 s de retard (cote 10), plus 0,12 s s'il est masqué ;
- il vise sa place sur l'angle : 40 à 80 % de la ligne rondelle-filet, à 1,1 m de sa ligne, jusqu'à 2 m quand le porteur est seul (le défi) ;
- il y va en filtre (5,4 par seconde, au plus 5 m/s).

Pendant la feinte, il bouge de 0,34 m au plus, 0,25 s après la rondelle. Il en a peu besoin : de près, une rondelle déplacée de 1 m ne déplace sa place idéale que de 0,06 à 0,10 m.

**Les échappées aujourd'hui** :

| Comment elle finit | Buts |
|---|---|
| Le tir droit à un coin | **0 %** |
| La feinte Y, puis le tir de l'autre côté | **0 %** |
| Le patin de biais, puis le tir de l'autre côté | 6 % |

Le gardien de #611 couvre 2 m des 2,74 m du filet, et il sort à 2 m en défi : de 5 à 9 m, il ferme tout l'angle.

**Un trou trouvé en mesurant (corrigé ici)** : un porteur qui fonçait au filet sans tirer marquait **141 fois sur 200**.
- La cause : le gardien ne touche une rondelle portée que par son harpon, et elle passait à travers lui.
- Le correctif : la rondelle portée qui entre dans ses jambières s'y arrête, libre ; lente, il la gèle (`jambieres`, dans `gardien`). Résultat : 0 sur 200.
- `check_physique` (305) et `check_empreinte` restent verts.

## 2. Le maniement (le prototype de cette PR)

**La lame** (`MANIEMENT`, l'entrée `lame` de −1 à 1, + à la gauche du porteur) :
- elle porte la rondelle jusqu'à 0,7 m de côté, quel que soit le patin ;
- la lame va de 4 m/s (Jeu 1) à 7 m/s (Jeu 20), et la rondelle la suit au ressort.

Rien ne l'envoie sans le prototype : l'IA et les matchs sont inchangés, et l'empreinte est la même.

**Le prix** :
- la lame à plus de 0,4 m de l'axe, on pousse à 92 % ;
- la lame qui bouge à moins de 1,8 m d'un adversaire debout, la rondelle glisse 1,2 fois par seconde, fois (1 − Jeu/20).

Sous un bâton collé, une feinte complète perd la rondelle **8 %** du temps.

**Le gardien qui pousse** (`GARDIEN.poussee`, éteinte par défaut) : c'est la condition pour que le bâton le trompe.
- La rondelle portée qu'il voit filer de côté à plus de 2,5 m/s, à moins de 5 m de lui : il pousse de ce côté pendant 0,3 s, sans pouvoir revenir. Ensuite, 0,5 s avant la poussée suivante.
- Un grand gardien pousse moins longtemps.
- C'est le déplacement de la rondelle qui le lance, avec son retard : la rondelle ramenée de l'autre côté pendant qu'il pousse trouve ce côté ouvert.
- Sans la poussée, le maniement ne rapporte presque rien (8 %).

| L'échappée, finie… | Le gardien d'aujourd'hui | Le gardien qui pousse |
|---|---|---|
| droit, le tir à un coin | 0 % | 0 % |
| par la feinte Y, le tir de l'autre côté | 0 % | 36 % |
| par le patin de biais | 6 % | 14 % |
| **au maniement, la rondelle portée puis ramenée** | 8 % | **27 %** |

- **« Moins arcade »** : une échappée à la LNH finit au but de 25 à 35 % du temps (tirs de pénalité, fusillades). Le maniement y entre à 27 %, sans faire de l'échappée un but sûr.
- **Les cotes** : un gardien Arrêts 13 et plus s'y laisse moins prendre (24 % contre 30 %). La cote Jeu ne se lit pas au but sur 300 essais (26 % contre 31 %, dans le bruit). Elle se lit un peu à la rondelle gardée sous un bâton (7 % de pertes contre 9 %) : c'est faible, et c'est à renforcer si JP veut qu'un manieur se sente.
- **Le tir droit reste à 0 %**. Si JP le trouve trop dur, le levier est la largeur du gardien, qui appartient à #611 : `demi` à 0,85 m donne 17 % au tir droit et 20 % au maniement.

## 3. Les commandes (la question pour JP, avant de coder dans le jeu)

Le prototype jouable : ajouter `?baton` à l'adresse. Le bâton droit de la manette, ou N et M au clavier (vers la gauche, vers la droite de l'écran), porte la rondelle ; le gardien y pousse. Sans `?baton`, rien ne change.

- **Manette** : (1, recommandé) le stick droit, c'est la lame. Poussé de côté à l'écran, la rondelle va de ce côté ; relâché, elle revient au coup droit. Y garde le pas de côté. (2) Le stick droit, et Y devient un aller-retour de la lame tout fait.
- **Clavier** : (1, recommandé) deux touches tenues sous la main droite, N et M, pour la gauche et la droite de l'écran. (2) Pas de maniement fin au clavier : Y seulement.
- **Téléphone, aux boutons** : (1, recommandé) le pouce droit qui glisse de côté sur la zone des boutons, sans en presser un : la lame suit le pouce, et le lever la ramène. (2) Un bouton Feinte qui fait l'aller-retour tout seul, du côté où pousse le bâton.
- **Téléphone, à une main** : (1, recommandé) un deuxième doigt posé n'importe où et glissé de côté : la lame le suit, et le lever la ramène. (2) Un balayage rapide de côté sur la zone de tir : un aller-retour tout fait. (3) Rien à une main, comme la feinte aujourd'hui.

Et deux questions de jeu :
- Le gardien qui pousse sur le premier mouvement de la rondelle : on l'allume ? (Recommandé : oui ; sans elle, le bâton ne le trompe pas.)
- Y garde-t-il son pas de côté ? (Recommandé : oui, pour défaire un défenseur ; le maniement sert au gardien.)

## 4. Ce qui reste après la réponse

- Les commandes choisies, dans js/sur-glace.js (le prototype `BATON_PROTO` part).
- La poussée allumée, puis les buts par match remesurés avec `mesure_arcade` (#606) : le gardien qui pousse vaut aussi pour les porteurs de l'IA.
- Le mot des commandes, la règle dans `.claude/rules/sur-glace.md`, et `mesure_maniement` au CI.
