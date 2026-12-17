# 17 déc. 2026 · Tu choisis qui saute, et l'élan du match (en local, pas poussé)

JP (17 déc.) : *travailler toute la nuit à améliorer tous les modes de jeux, intégrer les concepts mathématiques, équilibrer, améliorer ui et ux*. Ce fil a le match à cartes et la run. Deux choses que JP avait tranchées sur carte le 15 déc. et qui n'étaient pas codées le sont : **tu choisis qui saute** et **le momentum, « les deux »**. Les quatre idées mises de côté le 16 déc. (le dernier changement, le verdict sur la glace, la carte qui revient au paquet, le match réglé qui n'arrête plus) lui sont reposées sur carte ; rien n'en est codé.

## Mesuré au départ (40 matchs, le robot qui lit, runs bêta graines 7 et 11)

9,8 arrêts par match dont 6 rendez-vous ; 2,1 cartes en main ; 1,1 carte jouable par arrêt ; 36 % d'arrêts sans carte jouable ; 7,8 cartes jouées ; 21 % des buts viennent d'une carte (52 sur 245) ; 16 matchs sur 40 à trois buts d'écart ou plus ; la glace des quatre trios à 32 / 26 / 23 / 19 %.

## Tu choisis qui saute (js/combat.js, js/arret.js, js/run.js)

- À un arrêt à forces égales, deux rangées de jetons au bas de la glace, ton bout : tes quatre trios, tes trois paires, chacun son rang et ses jambes ; celui qui prend la mise en jeu est plein. En toucher un autre l'envoie (`sauterAuMatch`, `S.voulu`).
- L'unité nommée part tout de suite, au sifflet comme au vol, hors rotation : sa part de glace n'en est pas déduite. Envoyer toujours le 1er trio le finit à 42 de jambes au lieu de 47 ; le reposer, à 55.
- Une carte de badge est portée par quelqu'un de l'unité nommée, ou elle ne se joue pas à cet arrêt (« personne ne la porte dans l'unité que tu envoies »). Les cartes de l'arrêt se refont sur elle : sur 61 arrêts, nommer un trio a changé les cartes offertes 18 fois. Les dix-huit cartes de l'équipe variée, qui demandent « ton 3e ou ton 4e trio saute », se préparent maintenant.
- Un ordre laissé par une carte d'avant (le réservoir) cède à ce que tu nommes. Pendant une punition, rien à nommer.
- Le geste se garde et se rejoue comme un brassage (`{ sauter: [g, u] }` dans les gestes de la run).
- En face, dans leur bout, le trio qu'ils envoient quand tu le vois (chez toi) : « Leur 1er trio · Att. 15 · Déf. 17 ». Avant, il fallait ouvrir « Détail ».
- **Ma lecture, à faire confirmer par JP** : « une carte de badge est portée par l'unité nommée » n'était pas dans les mots de la carte de décision ; sans cela, la carte allait chercher son meilleur porteur ailleurs et renvoyait son unité à lui, par-dessus ton choix.
- Les robots ne nomment personne : à graine égale, le même match (`check_arret`).

## L'élan (js/combat.js `ELAN`, `elanDe` ; la barre sous la glace, js/glace.js)

- Un concept connu, la décroissance exponentielle : une jauge pour les deux clubs, de −100 à 100, qui perd la moitié de ce qu'elle vaut à chaque dix minutes de jeu. Chaque fait est une impulsion : un but 50, une punition tuée 15, une bagarre gagnée 15, une carte de foule ou de vestiaire 15 (huit cartes : Devant ses partisans, L'hymne, Le « Olé, olé », Les chapeaux, Le silence, Le DJ de l'aréna, Gloria, Le discours du capitaine), un coup ou une rondelle gelée 6.
- Le club qui l'a lance jusqu'à 15 % de plus, en proportion de sa part. Pleine, elle paie un point de budget à son prochain arrêt, puis retombe à zéro. Le temps d'arrêt coupe celle d'en face de moitié.
- La barre sous la glace, qui lisait les lancers des trois dernières minutes pour le décor, montre maintenant cette jauge ; pleine, elle est cerclée d'or. La fiche d'une carte dit « élan +15 » ou « coupe leur élan de moitié ».
- **Mes chiffres, à faire juger par JP** : 50, 15, 6 et la demi-vie de dix minutes. JP avait tranché les 15 % et le point de budget.
- Mesuré sur 120 matchs : à 35 par but et cinq minutes de demi-vie, la jauge ne se remplissait qu'une fois aux onze matchs ; à 50 et dix minutes, 0,5 fois par match chez le club le plus fort, 0,1 en face. Les matchs à trois buts d'écart : 48 sur 120 sans l'effet sur les tirs, 48 avec, 47 au double. Pas de boule de neige mesurée.

## L'écran, vu à 390 × 844 et à 360 × 640

- Le détail de l'arrêt passait sous la zone de jeu : ses lignes et ses liens se lisaient à travers elle. Il passe par-dessus, opaque, avec son « Fermer ».
- Sur un écran court (la patinoire sous 440 px de haut), la zone de jeu prend la largeur de l'écran et les sept jetons tiennent sur une rangée.
- « 60 s » ne se coupe plus en deux lignes dans l'horloge.

## La run bêta, 64 saisons (`BETA=1 mesure_run`)

Le bâtisseur : 108,5 points et 80 % de séries sur main, 110,6 et 88 % ici. **Aucune Coupe sur 64 dans les deux cas** (la borne est 4 à 12) : la borne de la Coupe est rouge en bêta sur main, avant ce travail. À poser à JP.

## Vérifié

`tout.mjs` (41 verts), `check_mort`, `check_css`, `check_arret` (neuf, huit vérifications, dans `verifier.yml`), `check_reprise`. Pas lancés : `check_scene`, `essai_run`, `check_pouvoirs`, `check_moments_si`. Pas essayé au vrai doigt.

## Où reprendre

- Deux commits en local sur `claude/project-thread-8pgry7`, partis de main 5d454f9 ; rien de poussé, la version n'a pas bougé (à prendre au-dessus de toutes les PR ouvertes au moment de pousser : `js/version.js`, `sw.js`). Copie : `/mnt/project-files/v35-main/qui-saute-et-elan.patch`.
- Attendu de JP : sa carte sur les quatre idées ; son avis sur les chiffres de l'élan et sur « la carte de badge est portée par l'unité nommée » ; la Coupe en bêta.
- Les robots de la run ne nomment pas qui saute et le robot adverse non plus : à voir si JP veut que l'adversaire le fasse.
