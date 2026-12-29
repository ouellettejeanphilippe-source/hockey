# V44 — Sur glace, la diffusion au complet, et les menus couchés

La télé de Sur glace garde son habillage et raconte tout le match : un avant-match, des entractes et un après-match. Et les menus (les clubs, les trios, le match, la pause) se rangent pour un téléphone couché. **C'est un ajout, pas une refonte** : presque rien ne part.

## 1. Ce que JP a dit

JP, 29 déc. 2026 : *ui qui a du sens en paysage, plus de personnalité dans le package télé* ; puis *Je veux un full broadcast package avec avant match, entre période, post match, avec personnalité et variété*.

Pour l'habillage, sur maquettes, il a d'abord pris « 2 : le ruban et le crayon » ; devant le vrai jeu filmé, il l'a refusé : *Le côté diffusion, il faut garder la version qu'on avait, mais ajouter features, pas changer le thème pour quelque chose de random*. **L'habillage aux couleurs des clubs reste donc tel quel.** Pour jouer couché, « Ni l'un ni l'autre » : **la vue de jeu n'est pas touchée** (*Je veux pas qu'on change la disposition, c'est plus pour les menus en dehors du match*).

Ce qu'il avait déjà dit et qui tient : *des visuels plus simples, qu'on voit la glace en dessous* ; *face du joueur, nom, plus clean* ; *pas cacher le haut* ; *mettre les stats dans milieu de l'écran car sous les doigts sinon* ; *mettre face avec whole arena en background* ; *comparer fiches des équipes cette année-là* ; *alignement de toute l'équipe* (25 déc.).

## 2. Ce que le joueur ressent

« C'est mon match qui passe à la télé, et la télé a remarqué ce qui vient d'arriver. » Le pic : l'entracte retrace le but que tu viens de compter. Le jour ordinaire : un toucher passe au plan suivant, un bouton passe tout.

## 3. Les règles du jeu

1. **Un seul habillage** : celui en ligne. Le nom en gros sur la couleur du club, la photo, les chiffres sur le noir de la télé. Les plans neufs s'y dessinent.
2. **L'avant-match**, trois plans : la présentation des deux clubs, comme avant ; UNE histoire ; la formation partante, les douze gars à leur place, et qui prend la mise en jeu.
3. **Les histoires d'avant-match** : le duel des gardiens, les années d'écart, le même club à deux époques, le meneur à surveiller, les deux fiches, l'attaque contre la défense, la revanche de la dernière fois.
4. **L'entracte**, deux ou trois plans : l'analyse, comme avant ; UNE histoire, jamais ce que l'analyse vient de dire ; les devoirs que ton coach écrit au tableau. « Toutes les stats » et le bouton de la suite, comme avant.
5. **Les histoires d'entracte** : d'où ça tire (une marque par tir au but), comment c'est rentré (le vrai chemin de la rondelle), le gardien, le duel, la vedette, l'avantage numérique, le temps en zone, les mises en échec.
6. **L'après-match**, deux à quatre plans : le pointage final et sa phrase (blanchissage, remontée, volée, un seul but, prolongation, tirs de barrage) ; le but gagnant et son chemin ; les trois étoiles ; le chiffre du match. Puis le sommaire, comme avant.
7. **La variété** : une histoire vue passe en dernier et revient doucement ; jamais la même deux fois de suite. Les phrases tournent d'un match à l'autre.
8. **Tout est vrai** : une phrase sort seulement si le moteur ou la vraie saison la prouve.
9. **Toucher l'écran** : le plan suivant. **Le bouton** : passer tout. La glace ne reçoit aucun geste.
10. **Couché, les menus** : les clubs en deux moitiés d'écran, leurs cotes au centre ; les trios, le match et la pause avec un rail à gauche et le contenu à droite. L'alignement entier (quatre trios, trois duos, les gardiens, le banc) tient côte à côte.

## 4. Les chiffres

- **L'histoire choisie** : `poids − usure`, le plus haut. `usure = 9 × (1 − k / 24)`, `k` : combien d'histoires sont passées depuis. Exemple : la revanche (5,5) contée hier vaut −3,5 ; les fiches (2 à 4), jamais vues, passent devant.
- **L'enclave** : à moins de 9 m de la ligne des buts et de 6,5 m de l'axe.
- **Dominer les tirs** : 3 de plus et 1,4 fois ceux d'en face. **Le gardien** : 8 arrêts et 88 %. **Campés** : 62 % du temps en zone. **Ça brasse** : 6 mises en échec d'écart.

## 5. Les cas limites

- **Pas de photo** : l'écusson du club. **Pas de fiche ni de saison connue** : l'avant-match tient avec ce qui reste.
- **Un but sans marqueur connu** : le club et l'heure, ni compte, ni « Sans aide ».
- **Deux fois le même club** : la phrase dit l'année (« Les Canadiens de 1976-77 »).
- **« Encadrés » fermé** : une seule image avant le match, l'entracte garde son analyse, l'après-match va droit au sommaire.
- **Le mouvement réduit** : tout est là tout de suite. **Hors ligne** : les modules sont dans `sw.js`.
- **La sauvegarde** : `diffusion` s'ajoute au réglage de Sur glace ; aucune clé ne bouge.

## 6. Ce qu'il touche

`js/glace-diffusion.js` et `js/glace-segments.js` (neufs), `js/glace-analyse.js`, `js/glace-encadres.js`, `js/glace-tele.js`, `js/sur-glace.js`, `style.css`, `sw.js`.

Règles de `.claude/rules/sur-glace.md` : « L'entracte » devient « La diffusion ». Respectées : aucun dé (`check_diffusion`), la glace visible, rien sous les pouces, 14 px au moins, l'habillage du 25 déc.

**Plus long** : la présentation garde ses durées (4,5 s, puis 1,6 s dans la même visite), mais deux plans de 4 s la suivent, un seul dans la même visite. Un bouton passe tout dès la première image.

## 7. Ce qui part

- `entracte` (js/glace-encadres.js) : l'écran d'entracte d'un seul bloc, remplacé par la régie des plans ; ses phrases restent.
- L'essai au ruban et au crayon : jamais publié, rien n'en reste.

## 8. Les réglages

- `PLAN` (js/sur-glace.js) : 4 s un plan d'avant-match, 7 s à l'entracte, 5 s à la fin. Sous 3 s, une phrase ne se lit pas ; au-dessus de 8 s, on attend.
- `MEMOIRE` 24, `USURE` 9 (js/glace-diffusion.js) : plus bas, la revanche revient trois matchs de suite.

## 9. Les critères d'acceptation

- [x] Un match diffusé est le même que sans ; une marque par tir au but ; chaque chiffre est celui du moteur — `check_diffusion`
- [x] Cinq genres d'histoire en huit matchs, jamais le même deux fois de suite — `check_diffusion`
- [x] Rien ne sort de l'écran, ne déborde ni ne s'écrit sous 14 px, à quatre formats ; la glace reste visible — `essai_glace_encadres`
- [ ] À juger par JP à l'essai : le ton des phrases, la durée des plans, les menus couchés dans ses mains.

## Les tranches

Une seule PR : la diffusion et les menus couchés. La vue de jeu couchée reste comme elle est.
