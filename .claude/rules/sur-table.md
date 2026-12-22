---
paths:
  - "js/table.js"
  - "js/plateau.js"
  - "js/tournoi.js"
  - "js/modes-table.js"
  - "js/charge-table.js"
  - "scripts/smoke_table.mjs"
  - "scripts/check_table.mjs"
  - "scripts/check_regles.mjs"
  - "scripts/check_tour.mjs"
  - "scripts/check_fil.mjs"
  - "scripts/essai_tour.mjs"
  - "scripts/essai_revue_table.mjs"
---

# Sur table

Chaque règle est une ligne ; le script qui la prouve est nommé quand il existe. Le pourquoi de chacune est dans `docs/decisions.md` : avant de défaire une règle, lis sa décision.

- Les règles du plateau sont ÉCRITES DANS LE CODE (`reglesDuPlateau()`) et affichées de là ; le moteur ne les viole jamais — `check_regles`.
- La rondelle ne se téléporte pas : chaque déplacement est une étape bornée — `check_regles`.
- Les nombres d'une pièce viennent des cotes sur 20 de la fiche (`axes20`, js/niveaux.js : le rang du joueur dans sa saison), sur un dé par une seule table (`surDe`), et son souffle de l'usure que le moteur lit ; aucune conversion à part, aucune cote neuve (V25 A2) ; le dé est celui de js/util.js, et une punition se siffle au rythme de l'époque du fautif (`facteurPunitionsEpoque`, les chiffres du moteur) — `check_table`, `check_couches`.
- Le poste d'une pièce vient de la formation (js/formation.js, les mêmes tables que Sur glace ; JP, 16 déc. 2026 : *lié à leur position et leurs zones d'influence*, *ils se remplacent*) : `formationDe` partage les cinq postes au plus court, la gauche est celle du club face au filet qu'il attaque, jamais celle de l'écran, et chaque pièce passe le poste qu'elle tient (`piece.poste`) pour qu'il colle — `check_table` (l'ailier de son côté, pour les deux clubs ; le poste qui change à rondelle immobile).
- La cote d'un geste, le dé qu'il tire et ce que l'IA pèse lisent le même duel, habileté comprise (`duelTir`, `duelPasse`…, `HABILETES_DU_GESTE`) ; l'écran ne recopie aucune règle du moteur (le compte du cachot : `patineursEnJeu`) — `check_regles`.
- Une étape du trajet (`m.trajet`) ne garde que des cases, jamais une pièce — `check_regles`.
- La sensation visée (JP, 18 déc. 2026) : *comme une version plus simple de Blood Bowl*. Tranché le 19 déc. (docs/refonte-v37-sur-table-tour-equipe.md, partie 0) : le TOUR D'ÉQUIPE (chacun de tes patineurs s'active une fois, un patin et une action, dans l'ordre que tu choisis, puis l'autre camp) ; le REVIREMENT finit le tour, un contact raté compris ; QUATORZE tours par période ; le contact à soutiens et à trois issues. L'esquive pour tous attend (après le tour d'équipe joué au téléphone). Ça défait la main de la S36, et JP l'a voulu — `check_tour`.
- L'écran du tour est la maquette A, La porte du banc (JP, 19 déc. 2026, sur carte) : RIEN D'ÉCRIT SUR LA GLACE (des visages, des anneaux, des cases teintées, le dé en points ; les mots dans la ligne dessous) ; tes cinq en tuiles, « en jeu » en rouge avant un pari qui finirait le tour ; une loupe de sept colonnes au téléphone ; chaque cible de 44 px au moins à 390 × 844 et 360 × 640 — `essai_tour`, `smoke_table`.
- Ce que l'écran dit se lit d'un seul sens (la revue du 21 déc. 2026, jouée à 390 × 844) : un raté qui finit un tour porte son camp (`finTour`) et l'écran écrit « Ton tour finit » ou « Le tour de BOS finit », jamais l'inverse ; une case armée ne lit que son pari (une bataille perdue laisse le tour continuer : aucune tuile « en jeu ») ; le verdict d'un contact réussi est « FRAPPÉ ! », pas « ÉCHEC ! » ; un compte se dit au singulier sous deux ; un dé se décompose des deux côtés (« dé 4 + TI 5 = 9 contre dé 3 + AR 6 = 9 ») et une égalité dit à qui elle va ; le tour adverse dit chaque geste et son compte ; quand deux clubs se ressemblent, le visiteur est cerné de tirets — `essai_revue_table`.
- La pièce reste ouverte (JP, 21 déc. 2026, sur carte : *Elle reste ouverte*) : une pièce activée qui n'a pas fait son geste reste jouable tant qu'une autre n'a pas AGI ; patiner une autre pièce ne la ferme pas, un geste d'action d'une autre la ferme (`activer(m, piece, ferme)`) ; sa tuile dit « en cours » tant qu'elle a un geste, « a joué » sinon ; l'IA ferme sa pièce elle-même et ne joue pas autrement (`check_tour` identique à la règle d'avant) - `check_tour`, `essai_tour`.
- La portée de tir n'est pas la ligne bleue (JP, 21 déc. 2026, sur carte : *Garder les lignes bleues*) : `ZONE` (7) place les lignes, la zone neutre de cinq rangées et ses neuf points de mise au jeu ; `PORTEE_TIR` (`ZONE` + 1) dit d'où l'on tire, la première rangée de la zone neutre comprise. Le hors-jeu, les postes, la relance et la passe au fond lisent `ZONE`, le tir `PORTEE_TIR`. Les lancers d'un club (Pro contre Pro) restent à 7 au moins - `check_tour`.
- Le tournoi sur table se joue d'office en Éclair, une période par match (JP, 21 déc. 2026, sur carte : *Éclair par défaut*) ; Complet reste au choix et le choix se garde (`formatTableChoisi` : un Complet sauvé avant, jamais touché, ne compte pas). Chaque match du tournoi a un gagnant, le classement et les séries se tiennent dans les deux formats - `check_tournoi`, `essai_eclair`.
- La longueur d'une période appartient au match (JP, 22 déc. 2026, sur carte : *24 tours*) : `m.toursParPeriode` vaut 24 en Éclair et 14 en Complet (`toursDuFormat`) ; le quota, le gardien retiré au dernier tour, le compte à l'écran et les règles la lisent, jamais `TOURS_PAR_PERIODE` seul ; le tournoi la garde (`T.tours`) et une sauvegarde sans longueur vaut 14, ses matchs passés rejoués pareil. La punition reste à 4 tours et l'IA de la Recrue ne change pas - `check_longueur`.
- Le tournoi a un FIL (JP, 19 déc. 2026, docs/refonte-v38-sur-table-le-fil.md) : un contact qui met au sol blesse selon les matchs que le joueur a joués cette saison-là (solide 1 sur 16, fragile 1 sur 6, 1 sur 10 entre les deux ; 1 sur 12 en moyenne), le blessé rate un match, une blessure sur 72 est mortelle et le mort quitte le tournoi ; le joueur du match gagne une deuxième habileté ; le joueur suivant du banc remplace l'absent ; les six clubs vivent les mêmes règles, et la même graine rejoue le même tournoi. Le dé du fil est à part du dé du match : hors du tournoi, rien ne change. Ici seulement, « aucune cote neuve » et « les cartes restent telles quelles » cèdent (JP) — `check_fil`.
