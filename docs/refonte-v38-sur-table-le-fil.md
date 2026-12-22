# Refonte — V38 · Sur table, le fil du tournoi

**Un devis tranché.** JP a répondu le 19 déc. 2026, sur carte (partie 0) ; la mort, qu'il a ajoutée, est mesurée à la partie 3 bis.

## 0. Les décisions de JP (19 déc. 2026, sur carte)

1. **Ce qui se gagne** : *Une 2e habileté*, au joueur du match.
2. **La blessure** : *1 sur 12, 1 match* — un contact qui met au sol blesse une fois sur douze, et le blessé rate un match.
3. **Le cachot reporté** : *Non*.
4. **Les matchs entre adversaires** : *Oui, mêmes règles* pour les six clubs.
5. **Le « etc »** : *La mort d'un joueur* — rare, à la Blood Bowl : il quitte le tournoi.
6. **Puis, le même jour** : *Blessures selon matchs joués par le joueur* — la chance de blessure dépend des matchs que le joueur a vraiment joués cette saison-là, rapportés à la longueur de la saison de son époque ; la moyenne reste 1 sur 12 par contact qui met au sol, l'absence reste d'un match.

Le remplaçant d'un blessé ou d'un mort : **le joueur suivant du banc** (le réserviste de sa position, sinon le réserviste au choix ; sinon un rappel). C'est le plus sobre, et c'est le même pour les deux.

**La question telle qu'elle était posée.** Un devis court, à trancher par JP. JP, le 19 déc. 2026, sur carte, à la question *rien ne survit d'un match à l'autre du tournoi de Sur table : on met un fil ?* : *Habileté, blessure, etc*. Il veut un fil à la Blood Bowl — la progression des joueurs ET les blessures, et ce qui va avec — et il accepte que ça touche « aucune cote neuve » (V25 A2) et « les cartes restent telles quelles » pour ce mode (docs/decisions.md, « Sur table : un fil entre les matchs du tournoi »). Ce devis mesure deux ou trois variantes de chaque forme et rend les questions ; **rien ne se code avant ses réponses**. Il s'appuie sur le moteur du tour d'équipe (V37, #563).

## 1. Ce que JP a dit

- 19 déc. 2026 : *Habileté, blessure, etc*.
- 18 déc. 2026 : *le mode sur table, [faut que ça feel] comme une version plus simple de blood bowl*.
- Avant : *viser un modèle à la blood bowl, mais plus rapide* (js/tournoi.js) ; *pas de texte par dessus le jeu* (18 déc.).

## 2. Ce que le joueur ressent

Son ailier a marqué deux buts au premier match : il revient au deuxième avec une habileté de plus, et ça se voit sur sa tuile. Son défenseur s'est fait mettre au sol par un matador : il manque le match suivant, un rappel joue à sa place. Le tournoi devient une histoire de son équipe, pas sept matchs qui repartent à zéro. Ce qu'il ne doit PAS ressentir : que le premier match a décidé du tournoi (la boule de neige).

## 3. Les formes, ce que font les jeux de référence, et ce qui est mesuré

**Les jeux** (les notes de l'audit du 19 déc.) :
- **Blood Bowl, la ligue** : des points (passes, touchés, blessures infligées) achètent des compétences ; un joueur mis au sol dont l'armure cède peut être blessé et manquer des matchs, ou mourir. **Blood Bowl Sevens** simplifie : *une compétence au hasard par match* au lieu des points, et une table de blessures courte. Le format tournoi de Blood Bowl repart à neuf à chaque match (« resurrection ») : c'est exactement ce que Sur table fait aujourd'hui.
- **Frozen Cortex, le Knockout** : une défaite et c'est fini ; après chaque victoire, tu prends un nouveau joueur.
- **Football, Tactics & Glory**, **Hoop League Tactics** : expérience, compétences, fatigue, blessures, sur une carrière.

**La mesure** : `prototypes/sur-table-fil/` — le vrai moteur (js/table.js, la V37) avec quatre crochets posés par texte (`node fil.mjs --verifier` : 30 matchs, zéro écart sans le fil), et des tournois complets de six vrais clubs tirés au hasard, IA contre IA, comme js/tournoi.js les joue (cinq journées, puis 1-4, 2-3 et la finale). Chaque variante rejoue **les mêmes 100 tournois** (1 800 matchs) ; la force d'un club est la moyenne de la cote cachée de son alignement (celle de `check_table`).

| Variante | Buts par équipe | Le plus fort gagne : début (J1-J2) | fin (J3-J5) | séries | Le plus fort champion | Blessés / absents par équipe et par match | Progrès aux deux plus forts |
|---|---|---|---|---|---|---|---|
| **V0** — rien ne survit (aujourd'hui) | 2,75 | 62,7 % | 64,6 % | 63,7 % | 37 % | — | — |
| **B12-1** — 1 chance sur 12 quand un contact met au sol, 1 match d'absence | 2,72 | 64,7 % | 62,4 % | 62,3 % | 38 % | 0,80 / 0,63 | — |
| **B6-1** — 1 sur 6, 1 match | 2,63 | 62,2 % | 63,3 % | 65,3 % | 38 % | 1,55 / 1,15 | — |
| **B6-2** — 1 sur 6, 2 matchs | 2,48 | 62,2 % | 60,6 % | 59,3 % | 35 % | 1,41 / 1,90 | — |
| **P-hab** — le joueur du match gagne une 2e habileté | 2,75 | 61,7 % | 64,3 % | 61,0 % | 27 % | — | 43 % |
| **P-2fois** — … une 2e utilisation de la sienne par période | 2,78 | 62,8 % | 64,2 % | 61,0 % | 43 % | — | 44 % |
| **P-cote** — … +1 à son meilleur nombre (deux fois au plus) | 2,84 | 61,2 % | 64,7 % | 58,7 % | 29 % | — | 43 % |
| **P-hab + B12-1** | 2,65 | 64,2 % | 64,9 % | 62,3 % | 39 % | 0,81 / 0,64 | 42 % |
| **P-2fois + B12-1** | 2,75 | 63,8 % | 63,4 % | 63,3 % | 38 % | 0,79 / 0,63 | 42 % |

**Comment lire.** 100 tournois, c'est peu pour le champion : son écart type est d'environ 5 points, donc 27 % ou 43 % contre 37 % n'est pas encore une différence prouvée. Les matchs (600 au début, 900 à la fin, 300 en séries par variante) se lisent à 2 ou 3 points près. Le « plus fort gagne 67 % » de l'audit se mesurait sur d'autres paires de clubs ; ici, six clubs tirés au hasard parmi 1 395, le plus fort gagne 63,8 % des matchs sans le fil. **La boule de neige ne se voit dans aucune variante** : le plus fort ne gagne pas plus souvent en fin de tournoi qu'au début, au-delà du bruit (V0 : 62,7 → 64,6 % ; le pire écart, P-cote : 61,2 → 64,7 %, puis 58,7 % en séries). Les progrès vont aux deux plus forts des six clubs 42 à 44 fois sur 100 (la part égale serait 33) : un peu plus aux forts, pas tout. **La blessure dure (B6-2) coûte des buts** : 2,48 par équipe, sous la cible de 2,6 de `check_table`, et presque deux absents par équipe et par match.

**Le joueur du match**, dans le prototype : le plus de points (deux par but, un par passe) chez le gagnant ; à défaut, le plus de mises en échec. Un joueur ne gagne qu'une habileté et qu'une deuxième utilisation ; +1 deux fois au plus. **La blessure** : un rappel (les nombres de base, 3 partout) joue à sa place, comme le remplaçant de Blood Bowl.

## 3 bis. La mort, mesurée (19 déc. 2026, après les réponses de JP)

**La mort.** Mesurée sur les mêmes 100 tournois, avec les réglages de JP (la 2e habileté, 1 sur 12 et un match, le joueur suivant du banc) :

| La mort, par contact qui met au sol | Morts par tournoi | Tournois avec un mort | Buts par équipe | Le plus fort gagne : début → fin |
|---|---|---|---|---|
| sans | 0 | 0 | 2,69 | 61,8 → 64,6 % |
| 1 sur 72 | 5,09 | 99 | 2,66 | 62,7 → 64,1 % |
| 1 sur 288 | 1,19 | 74 | 2,70 | 61,8 → 63,9 % |
| **1 sur 864 (choisie)** | **0,39** | **33** | **2,70** | **61,8 → 63,8 %** |

**Le choix** : 1 sur 864, la plus rare qui se produit encore à peu près une fois tous les trois tournois (33 sur 100) ; aucun chiffre ne casse. Pour qu'elle suive la blessure (JP : *si la mort dépend de la blessure, elle suit*), elle s'écrit **une blessure sur 72 est mortelle** (1/12 × 1/72 = 1/864 en moyenne) : un fragile meurt plus souvent qu'un solide. Le mort est remplacé, comme le blessé, par **le joueur suivant du banc** (le réserviste de sa position, sinon celui au choix).

**La blessure selon les matchs joués** (JP). Le champ est `gp`, les matchs joués cette saison-là ; la longueur de la saison de chaque époque se lit dans les données (le 95e centile des `gp`) : 78 jusqu'en 1973-74, 80 de 1974-75 à 1991-92, 84 en 1992-94, 48 en 1994-95 et 2012-13, 82 depuis 1995-96, 70 en 2019-20, 56 en 2020-21. Sur les 5 271 joueurs vraiment mis au sol dans 300 matchs (`node fragilite.mjs`), la part de saison jouée a une médiane de 0,94 (le premier décile : 0,64) : une droite étalonnée à 1 sur 12 n'irait que de 1 sur 14 à 1 sur 6, et un régulier ne serait guère plus solide qu'un autre. **La courbe choisie : trois paliers**, les mots de la carte :

| La part de sa saison jouée | La chance de blessure | Le mot sur la carte |
|---|---|---|
| 90 % ou plus | 1 sur 16 | Solide |
| de 60 à 90 % | 1 sur 10 | — |
| moins de 60 % | 1 sur 6 | Fragile |

**Le gardien** : sans objet, il n'est jamais mis au sol (on ne frappe pas un gardien).

**Le fil complet, mesuré** (les mêmes 100 tournois) : la chance de blessure moyenne sur les joueurs mis au sol, **1 sur 12,02** ; 0,86 blessé et 0,71 absent par équipe et par match ; 0,42 mort par tournoi (36 tournois sur 100) ; **2,71 buts par équipe** (la cible : 2,6 au moins) ; le plus fort gagne 63,2 % au début et 62,4 % à la fin, 61,3 % en séries, champion 34 fois sur 100 (37 sans le fil) : **pas de boule de neige**. Les habiletés gagnées vont aux deux plus forts des six clubs 42 fois sur 100.

## 4. Les questions pour JP (telles qu'elles ont été posées ; les réponses sont à la partie 0)

**Q1. Ce qui se gagne.**
- **(a) Une deuxième habileté, au joueur du match (recommandée).** La plus lisible : un mot de plus sur la carte du joueur (« Décoché + Passe voilée »), aucune cote neuve. Le plus fort n'en profite pas plus (champion 27 % contre 37 %, dans le bruit).
- (b) Une deuxième utilisation de la sienne par période : invisible tant qu'on ne l'utilise pas ; 36 deuxièmes utilisations par tournoi.
- (c) +1 à son meilleur nombre (une cote neuve, que tu acceptes ici) : le plus de buts (2,84), le plus de progrès (16 par tournoi) ; le plus près d'une boule de neige (64,7 % en fin de saison).
- Le chiffre dont ça dépend : la part des progrès aux deux plus forts, 42 à 44 % dans les trois.

**Q2. La blessure.**
- **(a) Une chance sur 12 quand un contact met au sol, un match d'absence (recommandée).** Un peu moins d'un blessé par équipe et par match, 0,6 absent ; les buts tiennent (2,72).
- (b) Une sur 6, un match : 1,5 blessé et 1,2 absent par équipe et par match ; 2,63 buts, au bord de la cible.
- (c) Une sur 6, deux matchs : 1,9 absent par équipe et par match, 2,48 buts — sous la cible.
- Le chiffre dont ça dépend : les buts par équipe (cible 2,6 à 4,2) et les absents par match.

**Q3. Le cachot reporté.** Aujourd'hui, 9 % des équipes finissent un match avec un puni au cachot, pour 2 tours en moyenne.
- **(a) Non, il ne se reporte pas (recommandée)** : au hockey, une punition finit avec le match ; c'est rare et court.
- (b) Oui : les tours qui restent se purgent au début du match suivant.

**Q4. Les matchs entre adversaires.**
- **(a) Les mêmes règles pour les six clubs (recommandée)** : leurs blessés et leurs progrès se rejouent à la graine, comme leurs matchs aujourd'hui (rien de plus à sauvegarder pour eux). Mesuré ainsi.
- (b) Le fil pour toi seulement : ton club change, les autres non ; ça avantage ou désavantage toi seul, et le classement ne compare plus la même chose.

**Q5. Autre chose qui va avec** (« etc ») — à choisir ou non, pas mesuré :
- (a) Rien de plus pour la première version (recommandée).
- (b) La mort d'un joueur, comme Blood Bowl (rare : une blessure sur six ?).
- (c) Le Knockout de Frozen Cortex : un joueur de l'équipe battue en séries te rejoint.

## 5. Comment l'écran le montre (sans rien écrire sur la glace)

- **La tuile et la fiche du joueur** (l'écran A, V37 tranche 2) : une habileté gagnée s'ajoute aux étiquettes de la fiche (« 🎯 Décoché · gagnée au match 2 ») ; la tuile porte une petite étoile d'or. Rien sur la glace : le visage reste le visage.
- **Le blessé** n'est pas sur la glace ; au banc des trios (« Qui saute ? »), sa place dit « blessé, revient au match 4 » et le rappel qui le remplace.
- **L'écran du tournoi** (le hub) : un bloc « L'infirmerie et les progrès » sous le classement, pour tes joueurs et ceux d'en face.
- **La feuille du match** : la blessure et le progrès du match, en une ligne chacun.

## 6. Ce qu'il touche (quand ce sera codé)

`js/table.js` (le jet de blessure au contact qui met au sol, l'habileté gagnée ou la deuxième utilisation, ce que le résultat d'un match rend), `js/tournoi.js` (le fil entre deux matchs, la sauvegarde de tes blessés et de tes progrès — ceux des autres se rejouent), `js/plateau.js` (la tuile, la fiche, le banc), `style.css`, un juge neuf (`check_fil` : la boule de neige, les buts, la même graine qui rejoue le même tournoi), et les règles écrites (`reglesDuPlateau`).

## 7. Ce qui part

Rien : le fil s'ajoute au tournoi. « Aucune cote neuve » et « les cartes restent telles quelles » cessent de valoir pour Sur table en tournoi seulement (JP, 19 déc.) ; la ligne de `.claude/rules/sur-table.md` le dira quand ce sera codé.

## 8. Les réglages (les recommandés)

| Réglage | Valeur | Mesuré |
|---|---|---|
| La chance d'une blessure, quand un contact met au sol | 1 sur 12 | 0,80 blessé par équipe et par match |
| L'absence | 1 match | 0,63 absent par équipe et par match |
| Ce que gagne le joueur du match | une 2e habileté, une fois | 12 par tournoi |

## 9. Les critères d'acceptation (quand ce sera codé)

- [ ] **Pas de boule de neige** : le plus fort ne gagne pas plus de 3 points de plus en fin de tournoi qu'au début, sur 300 tournois appariés — `check_fil` (neuf).
- [ ] Les buts restent dans la cible (2,6 à 4,2 par équipe) avec le fil — `check_fil`.
- [ ] La même graine rejoue le même tournoi, blessés et progrès compris ; ta sauvegarde garde tes blessés et tes progrès — `check_fil`, `check_sauvegardes`.
- [ ] Rien d'écrit sur la glace — `essai_tour`.

## Les tranches

1. Le fil dans le moteur et le tournoi, la sauvegarde, `check_fil`.
2. L'écran : la tuile, la fiche, le banc, l'infirmerie au hub, la feuille.
