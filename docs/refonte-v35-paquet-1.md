# V35 · Le paquet qui se bâtit — tranche 1 : la pochette mixte

L'extrait de `docs/refonte-v35-paquet.md` pour sa première tranche. Le devis n'a pas passé `/revue-design` à cinq relecteurs (leur limite de la semaine était atteinte) : relu par un seul, en lisant le code qu'il touche.

## Ce que JP a dit

JP, 12 déc. 2026 : *avoir pack mixé de joueurs et d'autres cartes. Max un joueur gardé, mais le reste, comme tu veux* ; deux mixtes remplacent les quatre ; sans limite, le prix monte. Le 13 déc. : les deux bonus, *seulement gagnés*.

## Ce qui est livré

- **Deux pochettes mixtes à l'étal de la bêta.** Le Bronze : deux joueurs et trois cartes. L'Époque : un pilier ou mieux et trois cartes d'un niveau de plus (◆◆ au moins). Une des trois cartes est, une fois sur quatre, une charge d'adjoint.
- **Le prix monte dans le quart** : 25, 38, 50, 63… pour le Bronze ; 40, 60, 80… pour l'Époque ; il retombe au quart suivant.
- **La pochette ouverte** : ses joueurs, puis ses cartes, chacune avec ce qu'elle fait. Une carte se touche pour la garder ou la laisser ; gardée, elle dit « au paquet », ou « à l'atelier » si ton paquet est plein.
- **Un joueur au plus** : signé par l'échange, comme avant ; la pochette reste ouverte pour ses cartes, puis « Continuer ».
- **Le rituel** révèle les joueurs puis les cartes, d'une même pile.
- **Les bonus ne se vendent plus** : un gros match gagné aux cartes donne « Une carte de plus », un objectif tenu « Le coup de pouce ».
- **La mini-saison du mode d'essai est partie**, avec son comptoir et son atelier. « Le match à cartes » du menu garde un match seul et la vue de ta collection.

## Ce qui a été choisi en codant, à confirmer par JP à l'essai

- Une carte n'est **pas gardée d'office** : il faut la toucher. Garder par défaut diluait le paquet sans décision.
- Une carte laissée va quand même à ta collection (l'album).
- L'Époque tire ses cartes un **niveau** plus haut, en attendant l'**étage** de la tranche 3.
- Les robots habiles gardent chaque carte tant que leur paquet a de la place ; les autres n'en gardent aucune.

## Corrigé en chemin

Une carte qui grandit (Gloria, le bâton chanceux) ne grandissait plus depuis que le paquet se bâtit dans la run : son compte se nourrissait du paquet de la collection, que la run ne lit plus. Elle se nourrit maintenant du paquet de la run, et une carte qui se brise en sort.

## Ce qu'il touche

`js/run.js`, `js/collection.js`, `js/run-scenes.js`, `js/run-jeu.js`, `js/match-cartes.js`, `js/arret.js`, `js/ouverture.js`, `style.css`, `sw.js`, `scripts/lib/run_robot.mjs`, `scripts/check_run.mjs`, `scripts/check_sauvegardes.mjs`, `scripts/mesure_run.mjs`.

Les règles : « une de chaque par quart » est défaite pour la bêta (`.claude/rules/rogue.md`) ; le vocabulaire gagne le paquet, l'atelier, la pochette mixte et la collection. Les clés de sauvegarde ne bougent pas.

## Ce qui part

- `acheterPochetteDeCartes`, `pochetteDeCartesLibre`, `ouvrirPochette`, `POCHETTES_JEU`, `CHARGES_PAR_POCHETTE`
- `acheterBonusDeCartes`, `bonusDeCartesLibre`, `acheterBonus`
- `lignePochettesDeCartes`, `rn-cartes-poch`, `rn-poch-c`, `rn-poch-grille`, `rn-bonus-c`
- `ouvrirLaSuite`, `apresLeMatchDeLaSuite`, `comptoirHtml`, `atelierHtml`, `bilanHtml`, `tailleTotale`, `dansLeClub`, `changerAuPaquet`, `paquetDeLaCollection`

## La mesure

`BETA=1 GRAINES=32 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`, les mêmes graines, le bâtisseur :

| | Les pochettes d'avant | La pochette mixte |
|---|---|---|
| Points sur 82 | 115,8 (écart-type 22,8) | 116,5 (écart-type 19,9) |
| Signatures par run | 7,8 | 7,7 |
| Pochettes ouvertes par run | 6,7 | 5,3 |
| Dans les séries | 91 % | 91 % |
| Coupes | 1 sur 32 | 2 sur 32 |
| Runs qui explosent | 16 % | 13 % |

« Avant » est rejoué dans le code neuf par un réglage (`REGLAGES` : le Bronze à 14 jetons et trois joueurs, l'Époque à 26, un pas de prix qui interdit la deuxième du quart).

**La force ne monte pas** : 0,7 point d'écart pour un écart-type de vingt. Le prix qui monte fait ouvrir moins de pochettes, pas plus. À 32 graines, les Coupes et les runs qui explosent ne se jugent pas (13 % est sous la cible de 15 à 35 %, à relire à 256 graines).

**Pas mesuré** : ce que les cartes gardées valent au match (les robots les gardent toutes sans les choisir), et les prix eux-mêmes, qui restent des premiers jets.
