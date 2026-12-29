# V44 — Sur glace, la diffusion au complet, et les menus couchés

La télé de Sur glace réécrite d'un bout à l'autre : l'avant-match, le but, l'arrêt, l'entracte, l'après-match. Dessin choisi par JP le 29 déc. 2026 sur maquettes : « 2 : le ruban et le crayon ». Et les menus (les clubs, les trios, le match, la pause) rangés pour un téléphone couché.

## 1. Ce que JP a dit

JP, 29 déc. 2026 : *ui qui a du sens en paysage, plus de personnalité dans le package télé* ; puis *Je veux un full broadcast package avec avant match, entre période, post match, avec personnalité et variété*.

Sur carte, le même jour : pour la télé, « 2 : le ruban et le crayon ». Pour jouer couché, « Ni l'un ni l'autre » : **la vue de jeu n'est pas touchée ici**, elle attend sa réponse.

Ce qu'il avait déjà dit et qui tient : *des visuels plus simples, qu'on voit la glace en dessous* ; *face du joueur, nom, plus clean* ; *pas cacher le haut* ; *mettre les stats dans milieu de l'écran car sous les doigts sinon* ; *mettre face avec whole arena en background* ; *comparer fiches des équipes cette année-là* ; *alignement de toute l'équipe* (25 déc.).

## 2. Ce que le joueur ressent

« C'est mon match qui passe à la télé, et la télé a remarqué ce qui vient d'arriver. » Le pic : l'entracte dessine au tableau du coach le but que tu viens de compter. Le jour ordinaire : un toucher passe au plan suivant, un bouton passe tout.

## 3. Les règles du jeu

1. **Les gens sont des photos collées au mur**, leur nom au marqueur sur du ruban à bâton. **Ce qui s'analyse se dessine au crayon** sur le tableau blanc du coach. Rien d'autre à la télé.
2. **L'avant-match**, trois plans : les deux clubs et leur fiche ; UNE histoire ; la formation partante, les douze gars à leur place, et qui prend la mise en jeu.
3. **Les histoires d'avant-match** : le duel des gardiens, les années d'écart, le même club à deux époques, le meneur à surveiller, les deux fiches, l'attaque contre la défense, la revanche de la dernière fois.
4. **L'entracte**, deux ou trois plans : le pointage et ce que la période a changé ; UNE histoire ; les devoirs que ton coach écrit au tableau. « Toutes les stats » et le bouton de la suite, comme avant.
5. **Les histoires d'entracte** : d'où ça tire (une croix par tir au but), comment c'est rentré (le vrai chemin de la rondelle), le gardien, le duel, la vedette, l'avantage numérique, le temps en zone, les mises en échec.
6. **L'après-match**, deux à quatre plans : le pointage final et sa phrase (blanchissage, remontée, volée, un seul but, prolongation, tirs de barrage) ; le but gagnant au crayon ; les trois étoiles ; le chiffre du match. Puis le sommaire, comme avant.
7. **La variété** : une histoire vue passe en dernier et revient doucement ; jamais la même deux fois de suite. Les phrases tournent d'un match à l'autre.
8. **Tout est vrai** : une phrase sort seulement si le moteur ou la vraie saison la prouve.
9. **Toucher l'écran** : le plan suivant. **Le bouton** : passer tout. La glace ne reçoit aucun geste.
10. **Couché, les menus** : les clubs en deux moitiés d'écran, leurs cotes au centre ; les trios, le match et la pause avec un rail à gauche et le contenu à droite. L'alignement entier (quatre trios, trois duos, les gardiens, le banc) tient côte à côte.

## 4. Les chiffres

- **L'histoire choisie** : `poids − usure`, le plus haut. `usure = 9 × (1 − k / 24)`, `k` : combien d'histoires sont passées depuis. Exemple : la revanche (5,5) contée hier vaut −3,5 ; les fiches (2 à 4), jamais vues, passent devant.
- **L'enclave** : à moins de 9 m de la ligne des buts et de 6,5 m de l'axe.
- **Dominer les tirs** : 3 de plus et 1,4 fois ceux d'en face. **Le gardien** : 8 arrêts et 88 %. **Campés** : 62 % du temps en zone. **Ça brasse** : 6 mises en échec d'écart.

## 5. Les cas limites

- **Pas de photo** : l'écusson du club, sur blanc. **Pas de fiche ni de saison connue** : l'avant-match tient avec ce qui reste.
- **Un but sans marqueur connu** : le club et l'heure, ni compte, ni « Sans aide ».
- **Deux fois le même club** : la phrase dit l'année (« Les Canadiens de 1976-77 »).
- **Deux clubs de la même couleur** : le deuxième prend son autre couleur, puis le noir, le bleu, le rouge ; jugé sur toutes les affiches.
- **« Encadrés » fermé** : une seule image avant le match, l'entracte garde son analyse, l'après-match va droit au sommaire.
- **Le mouvement réduit** : tout est là tout de suite. **Hors ligne** : les modules et la police sont dans `sw.js`.
- **La sauvegarde** : `diffusion` s'ajoute au réglage de Sur glace ; aucune clé ne bouge.

## 6. Ce qu'il touche

`js/glace-diffusion.js`, `js/glace-ruban.js`, `js/glace-encadres.js`, `js/glace-tele.js`, `js/glace-arene.js`, `js/sur-glace.js`, `style.css`, `sw.js`.

Règles de `.claude/rules/sur-glace.md` : récrites, « Le but à la télé », « À un arrêt, la télé montre du jeu », « L'entracte ». Respectées : aucun dé (`check_diffusion`), la glace visible, rien sous les pouces, 14 px au moins.

**Défait** : la présentation « courte, puis très courte » (5 s, puis 2 s ; 24 déc.) devient trois plans de 4 s, puis un seul de 4 s dans la même visite, parce que JP demande un avant-match au complet. Un bouton la passe dès la première image.

## 7. Ce qui part

- Le fichier `js/glace-analyse.js` et `analyser` : ses deux ou trois phrases sont remplacées par des plans dessinés.
- `bandeDuBut`, `bandeDesPasses`, `bandeDeReprise`, `presentation`, `PRESENTATION` : des bouts de HTML, remplacés par des plans que js/glace-ruban.js dessine tous.
- `parNom`, `leNom`, `laFace`, `visagesDe` : le nom en deux tailles et le visage posé à part.
- `lEntracte` : l'écran d'entracte d'avant.
- Au style : `sg-bande`, `sg-stat-tele`, `sg-trio-tele`, `sg-annee`, `sg-mitemps`, `sg-pres`, `sg-pres-ecu`, `sg-pres-g`, `sg-pres-trio`, `sg-presente`, `sg-projo`, `sg-projette`, `sg-visages`, `sg-son-an`, `sg-equipe`, `sg-entre`.

**Ce qui reste** : la reprise au ralenti, ses angles et le balayage à l'écusson (JP les a demandés et ne les reproche pas) ; l'aréna peinte derrière ; le sommaire d'après-match (tout s'y lit déjà) ; le rythme des encadrés et leurs faits. Le test du zéro : le dessin et les histoires sont écrits sans relire l'ancien ; les menus couchés, eux, sont le même gabarit rangé autrement, et ce n'est pas une refonte des menus.

`prototypes/patinage/` copiait l'ancien écran ; il ne démarrait déjà plus avant ce lot (`peindreFoule` est partie de js/glace-foule.js). Pas touché.

## 8. Les réglages

- `PLAN` (js/sur-glace.js) : 4 s un plan d'avant-match, 7 s à l'entracte, 5 s à la fin. Sous 3 s, une phrase ne se lit pas ; au-dessus de 8 s, on attend.
- `MEMOIRE` 24, `USURE` 9 (js/glace-diffusion.js) : plus bas, la revanche revient trois matchs de suite.
- `LISIBLE` 4,5 et `SEPARE` 110 (js/glace-ruban.js) : l'encre se lit et deux clubs se distinguent.

## 9. Les critères d'acceptation

- [x] Un match diffusé est le même que sans ; une croix par tir au but ; chaque chiffre est celui du moteur — `check_diffusion`
- [x] Cinq genres d'histoire en huit matchs, jamais le même deux fois de suite — `check_diffusion`
- [x] L'encre de chaque club se lit, toutes les affiches — `check_diffusion`
- [x] Rien ne sort de l'écran, ne déborde ni ne s'écrit sous 14 px, à quatre formats ; la glace reste visible — `essai_glace_encadres`, `essai_glace_but`
- [ ] `check_refonte` : ce qui part est parti et le style fait 36 % du diff, mais le jeu retire 0,44 ligne pour une ajoutée, sous la borne de 0,5. La borne ne bouge pas : l'après-match et les histoires n'existaient pas, il n'y avait rien à retirer là. Donc : la télé est réécrite, et le reste est un ajout.
- [ ] À juger par JP à l'essai : le ton des phrases, la durée des plans, les menus couchés dans ses mains.

## Les tranches

Une seule PR : la télé d'un bout à l'autre et les menus couchés. La vue de jeu couchée suivra, à part, quand JP aura dit ce qui cloche.
