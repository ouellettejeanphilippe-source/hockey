# LISEZ-MOI — le tour d'équipe de Sur table, mesuré avant d'être promis

**Code jetable.** Rien ici n'est du jeu : aucun fichier de `js/` ne l'importe, et il ne se publie pas (`.claude/rules/prototype-code.md`). S'il sert, le jeu se réécrit selon le devis `docs/refonte-v37-sur-table-tour-equipe.md`, jamais en recopiant ce dossier.

## L'hypothèse

JP (18 déc. 2026) : *le mode sur table, comme une version plus simple de Blood Bowl*. Ce qui manque à Sur table, c'est la structure de tour de Blood Bowl : tes cinq patineurs s'activent chacun une fois, dans l'ordre que tu choisis, puis l'autre camp ; un revirement finit ton tour, et ce que tu n'avais pas joué est perdu. Le dépôt l'a déjà essayé et abandonné : à la S32, le revirement dur « affamait le jeu » (1,4 activation par présence, ou 3,0 buts) ; à la S36, deux pièces qui coopéraient dans la même main donnaient 38 mises en échec par équipe.

On veut savoir si le tour d'équipe, avec les règles d'aujourd'hui (pièces, stats, dés, modificateurs, IA), tient les cibles : de 2,5 à 4 buts par équipe et par match, le 3-2 en tête ; des mises en échec loin des 38 de la S36 ; des activations loin du 1,4 de la S32 ; un match pas plus long qu'aujourd'hui au téléphone.

## Comment ça marche

- `adaptateur.mjs` lit `js/table.js` tel quel et en remplace 22 morceaux nommés (chacun doit se trouver exactement une fois, sinon tout s'arrête). La copie va dans `.gen/table-tour.mjs`, qui n'est pas versionné. Les règles de tour se lisent dans `globalThis.__TOUR` ; sans réglage, la copie EST le jeu d'aujourd'hui.
- `match.mjs` joue une variante. L'IA du tour d'équipe reprend la balance du jeu (`optionsDe` : les chances fois ce que le geste rapporte, moins le prix de l'échec) et n'ajoute qu'un ordre : la pièce dont le meilleur geste est sûr (sans dé) d'abord, puis les paris, du plus rentable au moins rentable. Quand un raté finirait le tour, elle paie aussi les activations qui resteraient (0,6 chacune).
- `variantes.mjs` nomme chaque réglage ; `mesurer.mjs` les joue, trois processus au plus, et refait `resultats.md`.

```
cd prototypes/sur-table-tour-equipe
node match.mjs --verifier          # la copie réglée « aujourd'hui » rejoue le vrai js/table.js au but près (30 matchs)
node mesurer.mjs                   # toutes les variantes, 200 matchs chacune (une quinzaine de minutes)
node mesurer.mjs R-14-contact -- 50
```

Chaque variante joue les mêmes 100 paires de vrais clubs (ceux de `check_table`, pris à pas fixe dans les 55 saisons), deux fois chacune en échangeant les côtés, sur les mêmes graines.

## L'état : conclu (18 déc. 2026), remis en état le 19 déc.

Le 19 déc., l'adaptateur a suivi le js/table.js de la 4.97.0 (un seul duel par geste, le poste tenu) ; `V0`, `R-12-contact`, `R-14-contact` et `R-16-contact` ont été rejoués sur ce moteur-là (les autres lignes de `resultats.md` sont du 18 déc.). La variante retenue par JP, `R-14-contact`, bouge peu : 2,73 buts au lieu de 2,76, 18,2 mises en échec au lieu de 18,4.

`node match.mjs --verifier` : 30 matchs, zéro écart avec le vrai moteur. Les chiffres complets sont dans `resultats.md`.

## Ce qu'on a trouvé

1. **Le tour d'équipe ne s'affame pas.** 3,6 à 3,9 activations par tour d'équipe (le jeu d'aujourd'hui en joue 2,1 par main ; la S32 était tombée à 1,4). Ce qui affamait la S32, c'était l'alternance : chaque geste sûr donnait à l'adversaire une activation pour frapper le porteur. En tour d'équipe, personne ne joue entre tes activations.
2. **Le danger de la S36 revient sans le revirement du contact.** Tour d'équipe et revirement dur, mais un contact raté qui ne coûte rien : 29 à 31 mises en échec tentées par équipe (aujourd'hui : 18,6). Si **le contact raté finit aussi le tour**, on revient à 18,4 et 28 % des tours sont coupés par un revirement.
3. **Les possessions ne sont plus la bonne horloge.** En possessions, le tour d'équipe fait 3,3 à 4,3 buts mais 258 à 312 gestes de ton camp par match (aujourd'hui : 183). En tours fixes, les buts suivent le compte : 6, 8 et 10 tours par période donnent 1,2, 1,7 et 2,1 buts (`V4-6`, `V4-8`, `V4-10`) ; avec le contact raté en revirement, 12, 14 et 16 tours donnent 2,3, 2,8 et 3,1 (`R-12-contact`, `R-14-contact`, `R-16-contact`).
4. **La variante qui tient les cibles : `R-14-contact`.** Tour d'équipe, revirement dur, un contact raté est un revirement, contact à soutiens et à trois issues, 14 tours d'équipe par période : 2,76 buts, le 3-2 en tête (13 %), 18,4 mises en échec tentées par équipe (comme aujourd'hui), 28 % des tours coupés, 3,6 activations par tour, 207 gestes de ton camp par match (13 % de plus qu'aujourd'hui), le premier à jouer gagne 50 % du temps.
5. **L'ordre est un vrai choix.** La même variante, où le camp B joue ses paris d'abord contre un camp A qui joue le sûr d'abord : B gagne 55 % (200 matchs, à 1,4 écart type de 50 %, donc pas net). Le pari d'abord fait plus de buts (3,08), mais plus de tours à une seule activation (+36 %). Aucun ordre ne domine : c'est la question de Blood Bowl.
6. **L'esquive pour tout le monde vide la glace de ses contacts.** Mises en échec à 7 par équipe, 2,3 buts, et des tours où l'IA n'ose plus bouger personne. Elle demande une autre IA : à garder pour plus tard.

## Ce que le prototype ne dit pas

- **L'IA est simple.** Elle ne planifie pas ses soutiens (ils arrivent quand ses patins sûrs la collent à la cible), ne vise jamais exprès un « poussé », et garde les coûts du jeu d'aujourd'hui (`COUT_RONDELLE`, la valeur d'une case), réglés pour l'alternance. Elle ne cherche pas le tour parfait : elle joue pièce par pièce.
- **Un humain n'est pas mesuré.** La durée se compte en gestes de ton camp (un geste : toucher une pièce puis une case), pas en minutes. Personne n'a encore joué un tour d'équipe au téléphone.
- **Pas simulés** : le niveau Recrue (sa règle d'aujourd'hui, « un seul geste par main », n'a plus de sens en tour d'équipe), l'écran, la relance d'équipe telle qu'un humain la dépense. La prolongation garde ses quatre possessions et la fusillade ne change pas. Le changement de trio ne se fait qu'au début d'un tour.
- **Le souffle** se paie par activation (un point), au lieu d'un par geste : par geste, chaque pièce se vidait deux fois plus vite qu'aujourd'hui (`R-12-geste` : 2,16 buts au lieu de 2,54).
