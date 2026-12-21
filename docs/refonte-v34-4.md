# V34, tranche 4 — la première run : les missions du proprio, l'invite et le carnet

Le devis de la tranche 4 de la V34 (`docs/refonte-v34.md`, « La première run (tranche 4) »), écrit le 19 déc. 2026 avec son code. Quatre choses n'étaient tranchées nulle part ; JP les a tranchées le même jour, sur carte, toutes dans la forme la plus sobre, celle que le code avait prise : aucun dé ni aucune force ne bouge (plus bas, « Ce que JP tranche »).

JP l'a confirmé le 19 déc., sur carte (« Le nouveau venu ») : *le Rogue et ses missions* — pas de porte « Première fois ? » vers un autre mode ; le Rogue reste devant, et ce sont les missions du proprio qui guident le débutant. Et (« La première run ») : un cartable de départ fourni, six tours de repêchage au lieu de vingt-trois — une PR à part, qui vient après celle-ci.

## 1. Ce que JP a dit

JP, 7 déc. 2026, sur les maquettes (`docs/maquettes/v34.html`, « La première run : une chose à la fois » et « Le carnet ») : **la première run, le proprio, par missions** — *une demande à la fois, celle qui fait jouer une fonction quand elle sert*. Le devis de la V34 l'a écrit en quatre lignes (les missions, l'invite, le carnet, le départ) et a laissé à cette tranche-ci « les missions du quart I (elles sont les trois demandes, s'y ajoutent, ou paient) » et « ce qu'elles paient : mesurés en paires ».

Mesuré à la V34 : 57 notions avant la première mise au jeu d'une première run, 77 à l'écran ; le départ en lance 19 et l'ouverture du quart 12, sans une décision ; aucun tutoriel. L'audit du 19 déc. (« Audit des modes de jeu ») : la première run est le pire moment du jeu, et la seule qu'on ne peut pas éviter.

## 2. Ce que le joueur ressent

« Le proprio me dit quoi faire maintenant, une chose à la fois, et je comprends pourquoi en deux phrases. » Le pic : la première fois qu'un bouton sert, une invite à côté de lui dit ce qu'il fait, avec son vrai chiffre ; « Compris » la range au carnet, où elle se relit à la pause.

## 3. Les règles

### Les missions (la première run seulement)

- **Une à la fois, au moment où elle sert.** `MISSIONS` (js/run.js), dans l'ordre que la revue a mesuré sur des premières runs : gagner un match, reposer ton gardien, ouvrir une pochette, répondre au ballottage, poser une affiche, jouer le rival, signer une offre, acheter au marché, mettre l'enjeu de l'élite. La mission du moment (`missionDuMoment`) est la première pas encore faite dont la fonction sert là, ce soir ou dans cette scène ; aucune sinon.
- **Où elle se lit** : au titre de la rangée du proprio de Ce soir (« Le proprio : gagne un match », en or, à la place de « Le proprio veut 2 de ces 3 »), sans une ligne de plus : Ce soir tient sans défiler à 390 × 844 (`check_scene` : une rangée de plus le faisait défiler) ; une rangée « Le proprio te demande » en tête des trois joueurs pour « signer » et du marché pour « acheter ».
- **Faite, elle l'est pour la run** (`R.missions`, les clés faites, posées par le geste même : `faireLaMission`) ; une run 2 n'en a aucune, ni une run gardée avant cette tranche.
- **Ce qu'elle paie : rien** (la forme sobre, question 1). Ce qu'elle cache : **rien** (question 2). Les trois demandes du proprio restent, et ses cœurs.
- « Bâtir ton club » (le repêchage) n'est pas une mission : son invite vient au premier tour (question 3, la forme sobre).

### L'invite (une fois par joueur, pas par run)

- **Une fois, à côté du bouton qu'elle présente, au moment où il sert** : deux phrases et un vrai chiffre, tiré de la constante que le jeu lit (`INVITES`, js/run.js, pur). « Compris » la range au carnet (`m.carnet`, cap82_rogue) ; elle ne revient plus, à aucune run.
- **Une seule invite par écran, une seule par soir** : la première dans l'ordre de lecture (`inviteDe`) ; « Compris » touché, ce soir n'en montre pas d'autre (pas de tutoriel en bulles, la maquette).
- **Elle prend la place de ce qui se lit sans décider**, pour qu'aucun écran ne défile (`check_scene`, à toutes ses tailles) : à Ce soir, celle de ton banc, ce soir-là (la porte de l'analyste reste : un soir de duel, elle mène au duel) ; aux trois joueurs, celle de ton plafond et de ton banc (l'échange les redit) ; au marché, celle de son en-tête ; au repêchage, celle de la liste de ton club. La mission, aux trois joueurs et au marché, prend la place de l'en-tête.
- Les onze notions : le repêchage, le proprio et tes cœurs, devant le filet, les affiches, les pochettes, le ballottage, le rival, l'élite et son enjeu, les trois joueurs, le marché du quart, ton banc.
- Dès la run 2 : aucune mission ; les invites déjà vues ne reviennent pas, celles jamais vues viennent encore (le devis : « les invites déjà vues ne reviennent pas »).

### Le carnet (à la pause)

- À la pause d'une run, « Le carnet » : chaque notion vue, son titre et ses deux phrases aux vrais chiffres ; celles à venir, par leur nom seulement (« 5 vues · 6 à venir »).
- **La page des règles reste, pour l'instant** (question 4) : ses deux sections du Rogue disent 36 faits chiffrés que `check_clarte` vérifie un à un (la lancée, les galons, les médailles, les coachs…), et le carnet n'en dit qu'une douzaine. Les retirer ici aurait affaibli un juge en silence.

## 4. Les chiffres

Aucun. Aucune constante de la run ne bouge, aucune mission ne paie, rien ne se cache : la même graine joue la même run, avec ou sans missions — `check_pareil`, `PREMIERE=1 mesure_run` inchangé.

## 5. Les cas limites

- Une run gardée avant cette tranche, à la run 1 : elle n'a pas `R.missions`, et n'a pas de missions (ce qu'elle a déjà fait ne se recompterait pas) ; les invites, elles, viennent.
- Deux fonctions qui servent le même soir (un trou et une affiche) : la première de l'ordre.
- Une mission jamais ouverte (pas d'élite avant d'être congédié) : elle ne se montre jamais ; rien n'attend.
- Les séries : aucune mission.
- Le clavier : « Compris » est un bouton ; le focus reste sur « Au match ».

## 6. Ce qu'il touche

js/run.js (`MISSIONS`, `missionDuMoment`, `faireLaMission`, `R.missions`, `INVITES`, `inviteDe`), js/run-scenes.js (la rangée de la mission, l'invite, le carnet à la pause), js/run-jeu.js (`compris`, `carnet`, le méta), style.css (`.rn-mission`, `.rn-invite`, `.rn-carnet`), scripts/check_run.mjs, `.claude/rules/rogue.md`.

## 7. Ce qui part

Rien : c'est une couche neuve (le guide), pas une refonte. La page des règles du Rogue partira quand le carnet dira ce qu'elle dit (question 4).

## 7 bis. Ce qui reste, et pourquoi

- Les trois demandes du proprio et ses cœurs, à la première run comme aux autres (question 1).
- Tout ce qui s'affiche aujourd'hui à la première run (question 2).
- La page des règles et ses deux sections du Rogue (question 4).
- Le départ (la maquette « Le départ ») : pas dans cette PR.

## 8. Ce que JP tranche

**Tranché par JP le 19 déc. 2026, sur carte** : 1 « Rien » (elles s'ajoutent aux trois demandes, ne paient rien) ; 2 « Rien ne se cache » ; 3 « Une invite » au premier tour du repêchage ; 4 la page des règles du Rogue « Elle reste » tant que le carnet ne dit pas tout. Les quatre formes codées. Les questions telles qu'elles lui ont été posées :

1. **Les missions et les trois demandes, à la première run.** Aujourd'hui (mesuré le 7 déc.), à la première run, le robot naïf se fait congédier 39 fois sur 64 depuis que leur numéro un garde (`LIVRAISON.md`, V34).
   - **(A, recommandée)** Elles s'ajoutent, ne paient rien : un guide, aucune force, aucun dé ne bouge (le code de cette PR).
   - (B) Au quart I, la mission remplace les trois demandes : aucun cœur en jeu au quart I de la première run. Moins de congédiements tôt ; une mesure `PREMIERE=1` à refaire.
   - (C) Chaque mission tenue paie des jetons (par exemple 5) : à mesurer en paires, c'est de la force.
2. **Cacher ce qui n'a pas été présenté**, à la première run (la maquette : « Les pochettes, le rival, l'élite, les histoires : absents tant qu'ils n'ont pas été présentés »).
   - **(A, recommandée)** Rien ne se cache : l'invite présente chaque chose la première fois qu'elle sert (le code de cette PR). 57 notions restent à l'écran, mais une seule est expliquée à la fois.
   - (B) Les pochettes et les histoires se cachent jusqu'à leur mission ; le rival et l'élite restent (ils sont des demandes du proprio).
3. **« Bâtir ton club »** au repêchage, première mission de l'ordre de la revue : (A, recommandée) une invite au premier tour, pas une mission (le code de cette PR) ; (B) une mission à la scène du repêchage.
4. **La page des règles du Rogue** (le devis : « elle part », le carnet la remplace). Elle dit 36 faits chiffrés, vérifiés par `check_clarte` ; le carnet en dit une douzaine, deux phrases par notion.
   - **(A, recommandée)** Elle reste jusqu'à ce que le carnet ait une notion pour chacun de ses faits (une vingtaine de notions de plus, la lancée, les galons, les médailles, les coachs…), puis elle part et `check_clarte` lit le carnet.
   - (B) Elle part maintenant ; `check_clarte` perd ses 36 vérifications du Rogue, et le carnet dit seulement ses onze notions.

## 9. Les critères d'acceptation

- [x] À la première run, une mission à la fois, au moment où sa fonction sert, faite par le geste même ; aucune à la run 2 — `check_run`.
- [x] Les missions ne changent aucun dé : la même saison qu'à `origin/main` — `check_pareil`.
- [x] Le carnet dit les chiffres du code : ses phrases sont écrites des constantes (`INVITES`, js/run.js) — `check_clarte` (un montant par `money`).
- [ ] À 390 × 844, une invite à Ce soir laisse « Au match » sous le pouce — `check_scene` (au CI ; Playwright n'est pas installé ici).
- [ ] À juger par JP à l'essai : est-ce que je sais quoi faire en ouvrant le jeu ?
