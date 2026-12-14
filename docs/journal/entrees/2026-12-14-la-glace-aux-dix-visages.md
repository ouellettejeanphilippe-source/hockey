### 14 déc. 2026 · La glace aux dix visages (4.31.0)

JP : *lier les arrêts à une phase de jeu, et sur la glace en haut, on voit genre momentum, endroit sur la glace* ; *animer le tableau dans le haut pour rendre visible ce qui arrive dans le match, avec possession, zones* ; *tu pourrais même mettre les faces, qui a la puck*. Trois maquettes (`docs/maquettes/v35-glace-animee.html`) : A les dix visages sur la patinoire, B un ruban de zones et deux lignes de visages, C le porteur en gros. JP a tranché sur la carte : **A**.

**Ce qui est livré**

- `lectureDuJeu(M, t)` (js/combat.js) : le jeu lu à une seconde du match à cartes. Le moteur joue des lancers, pas une rondelle ; la lecture déduit qui l'a, où, et l'élan, de ce qui est joué : le lancer qui vient fait monter son club (la sortie à 30 s, la zone neutre à 22 s, la zone adverse à 14 s, le tir de son tireur à 5 s) ; un trio pris dans sa zone y reste ; sinon l'élan (la part des lancers des trois dernières minutes, un but compte pour trois) dit qui l'a le plus souvent, par tranche de neuf secondes. Pure : aucun dé du match, aucun résultat changé, la même seconde rend la même lecture.
- `creerGlace(...).jouer(L, t)` (js/glace.js) : sur la patinoire du direct, les dix patineurs par leur visage cerclé à la couleur de leur club, le porteur plus gros et cerclé d'or avec la rondelle et son nom, le tiers où ça se joue allumé à la couleur du club qui a la rondelle ; dessous, la phrase (« Kapanen a la rondelle · en zone neutre ») et la barre de l'élan entre les deux clubs. Les places (`PLACES`) sont illustratives, comme les points des tirs.
- Le direct (js/direct.js) appelle la lecture à chaque seconde montrée, pour le match à cartes seulement (`moteur.jeu`, posé par js/run-jeu.js et js/match-cartes.js). Le direct du 82-0 ne change pas.

**Ce qui n'est pas fait** : les cartes plus fortes dans leur phase (JP, sur la carte : « Plus forte dans sa phase » ; *si t'es dans ta zone, échappée est forte, pas si t'es en attaque* ; *context doit influencer*) ; la posture d'équipe (la trappe pour tous) ; ce que l'élan donne. La lecture est faite pour les servir : la phase d'un arrêt sera `lectureDuJeu` à sa seconde. À poser à JP avant le code : ce que l'élan donne, et si l'adversaire change de posture.

**Vérifié** : un match de robot lu seconde par seconde (3 601 secondes, 2 sans lecture, un porteur toujours sur la glace) ; au navigateur à 390 × 844, dix visages, un porteur, aucune erreur de page.
