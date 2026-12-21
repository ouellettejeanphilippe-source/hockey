# Le point de reprise

Ce que la prochaine session doit savoir avant de continuer. Tenu à la main : on le réécrit à la fin d'une grosse session, on ne l'allonge pas. État au **21 déc. 2026, nuit** : `main` à 4.215.0. Le détail de chaque point est dans `docs/decisions.md` (les sections datées des 19 et 20 déc.), `LIVRAISON.md` et `docs/journal/`.

**Rien de ce qui suit n'a été joué à la main.** Tout est mesuré par des robots (et, depuis le 20 déc., par un joueur humain simulé pour Sur glace) et vu en captures. L'essai de JP est la prochaine étape.

## Livré depuis le 19 déc. (dans `main`)

- **Sur glace** — le gros du travail :
  - au doigt : chaque toucher compte (#578), la relance au doigt (#588), ton joueur ne change que sur passe ou bouton (#608) ;
  - les règles : la sauvegarde au sifflet (#567), des périodes de 2 min (#569), la punition qui suit la période (#580), pas de punition au gardien pour l'erre d'un tir (#591) ;
  - le jeu : la visée de la mise en échec (#582), les lignes qui tournent et la fatigue qui pèse (#598), la course qui renverse à 2,6 (#607), le filet à la taille d'un jeu et le gardien qui couvre ce qu'il dessine (#611), le profil qui fait le patin et le trait Vitesse qui joue enfin (#615), la rondelle portée qui ne traverse plus le gardien (#624) ;
  - la V39 : le devis (#596), les caméras La 94, La large et La télé (#603), quatre stratégies (#609), un temps de lecture pour l'IA (#604), La 94 qui recule au téléphone (#613), l'alignement d'un vrai match et le sommaire d'après-match (#614, #619) ;
  - les écrans : les cotes sur 100 et l'avant-match en trois pas (#594), la pause en cinq onglets (#595), le badge (#584), les sons qu'un téléphone rend (#585), le frein qui crisse (#599) ;
  - le dessin : les joueurs plus nets au téléphone (#593), l'étude et le cahier des sprites (#590), le mouvement d'abord en cinq lots (#617, #618, #621, #622, #623), la lame qui part avant le corps (#620).
- **Rogue (« La saison »)** : le cartable de départ (#576), les missions du proprio et le carnet (#572), les affiches posées d'avance (#568), les histoires à leur moment (#571), le dernier changement qui se sent (#601), un renfort entre les rondes (#602), la fin qui dit ce que la run a acheté (#573), Ce soir d'une élite qui tient à 390 × 844 (#592).
- **Bêta à cartes** : l'épuration et les arrêts jouables (#552), la carte qui dit qui la porte chez toi (#564), les retouches de l'arrêt (#570), l'étage par quart (#583), les familles pointues ouvertes par les exploits (#587).
- **Sur table** : le devis du tour d'équipe à la Blood Bowl (#555), l'écran A (#562), les tranches 1 et 2 à essayer en ligne (#574).
- **Les données** : l'API de la LNH réparée dans le build (#625). Elle refusait tout depuis la mi-décembre, et l'Action du lundi restait verte sans rien recevoir ; un refus arrête maintenant le build.
- **Partout** : la sauvegarde protégée (#565), les règles vraies phrase par phrase (#566), le CI qui fusionne une PR verte même quand un terrain a été sauté (#575), des juges qui ne tirent plus au sort (#586), `essai_glace_doigt` fiable (#605).

## Les PR ouvertes, et ce que chacune attend

Prêtes, à l'intégrateur, une à la fois :
- **#626**, les joueurs échangés selon leurs matchs avec ce club : les 55 shards portent `gc` et `gsc` ; pas dans le Rogue ; `VERSION_MOTEUR` S149, `RATINGS_VERSION` 32.
- **#627**, l'OV de glace qui fait peser le gardien environ 50 % (agent des menus).
- **#628**, la vibration qui se sent au téléphone.
- **#616**, Sur glace plus fluide.
- **#600**, tout le monde passe une fois à 2 minutes.
- **#581**, le budget de la bêta qui monte.
- **V39, tranches 2 à 4, empilées** : #606 (moins d'échappées), #610 (la réception, les passes qui ne collent plus toujours), puis #612 (la course ne renverse plus, l'échec voulu environ 20 % ; elle remplace #607, déjà fusionnée, et contient #606 et #610). À fusionner dans cet ordre.

En brouillon, elles attendent JP :
- **#589**, la maquette des menus de Sur glace ;
- **#577**, Sur table V38, le fil du tournoi (le devis et ses mesures).

## Les décisions de JP des 19 et 20 déc., une ligne chacune

- **La bêta à cartes remplacera « La saison » après son essai** ; d'ici là, les deux restent côte à côte, et ce qui se code marche dans les deux.
- **Le nouveau venu est accueilli par le Rogue et ses missions** : pas de porte vers un autre mode ; le proprio le guide.
- **« La force repart à zéro » : les cartes seulement.** Le paquet de la bêta (charges, maudites, compteurs, bonus) repart à zéro ; le Contrôle de la carrière reste.
- **Le cartable de départ** : à la première run, 17 joueurs d'un club modeste, fournis au plancher.
- **Sur glace au complet, la V39** : les caméras d'abord, puis moins arcade ; « les mains de NHL 94, les résultats de la LNH ».
- **Moins arcade, sans simulation** : *vise pas trop la perfection, ça doit feel right, pas l'être*. On mesure avec un joueur humain simulé, on vise une fourchette crédible, et JP juge à l'essai.
- **Le grand gardien vole des matchs, comme NHL 94** : le moteur de glace ne change pas, et l'OV de glace le dit (le GAR pèse environ 50 %, #627 ; l'enquête : `docs/enquetes/ov-glace-2026-12-20/`, branche `claude/enquete-ov`).
- **Les joueurs selon leurs stats : « Par le profil »** : le poids fait le patin, le trait Vitesse ajoute 10 %, le tir ne change pas.
- **Les joueurs échangés : selon leurs matchs avec ce club** : moins du quart des matchs, au banc ; les cotes restent sur la saison entière ; pas dans le Rogue.
- **Les sprites : le mouvement d'abord**, à partir des dessins de JP (les planches de 96 px, qu'il a générées) ; la taille ×4 du cahier est mise de côté ; **jamais les sprites de NHL 94**, seulement un niveau de détail et d'animation comparable.
- **Les skills `codixel` et `pxl`** sont installés et relus ; la méthode des sprites suit `codixel` (la planche actuelle comme référence, une étape montrée et validée à la fois).
- **Sur glace, les réglages de JP** : des périodes de 2 min, une mineure = 1/5 de la période, la rotation « plus serrée », le frein seulement pour les patins, ton joueur ne change que sur passe ou bouton, un court temps de lecture pour l'IA.
- **Le Rogue, ses juges** : un toucher par trou ; les alertes « ce qui cloche » comptent les nouvelles (la limite reste 3 par soir).

## La méthode qui a marché

- **Un agent intégrateur fusionne une PR prête à la fois** : il la remet à niveau, la renumérote et suit son CI. Les autres agents ouvrent leur PR et passent au point suivant.
- **La version** : au moment de pousser, le plus haut de `origin/main` et des PR ouvertes, +1 au chiffre du milieu ; une seule ligne `const VERSION` dans `sw.js` et dans `js/version.js`.
- **Une borne ne se baisse jamais avant JP.** Un juge qui rougit sur un défaut révélé fait corriger le défaut, pas changer la graine ; s'il n'y a pas d'autre issue que la borne, c'est une question à JP.
- **JP lit sur son téléphone** : chaque PR porte ses captures (390 × 844) dans le dépôt et leurs liens GitHub au SHA du commit, ce qu'aucun humain n'a essayé, les choix faits à sa place, et les chiffres avant/après.
- **Le navigateur** : Playwright est permis depuis `C:\c\footy\node_modules` (par `NODE_PATH`) ; un serveur par agent sur un port libre tiré entre 8800 et 8999. Ne pas fouiller les disques de JP.
- **Jamais plus de deux processus lourds par agent** (`mesure_run` avec `FILS=2`).
- **Une branche empilée sur une PR fusionnée en squash** : fusionner `main` dedans ; relancer les juges après la fusion, pas avant. Ne jamais supprimer la branche de base d'une PR ouverte.
- **Les mesures de NHL 94** (des nombres et des règles en mots, rien du jeu) restent sur la machine de JP : `C:\c\hockey\production\session-state\nhl94\`. La ROM ne va dans aucun dépôt.

## Ce qui attend l'essai de JP

Rien n'a été joué à la main : Sur glace en entier (la V39, la relance au doigt, le changement sur passe ou bouton, le filet agrandi, les profils, les sprites en mouvement, les sons et la vibration), la bêta à cartes (avant qu'elle remplace « La saison »), Sur table V37, la première run du Rogue (le cartable, les missions).

## Les points ouverts

- **La bêta, deux juges rouges, bornes inchangées** : les galons (la sorte « chapeau » dans 94 à 96 % des runs) et « dur, mais ça explose » (9 à 14 % pour 15 à 35 % visés).
- **Les échappées de Sur glace** : environ 1 par club et par match, c'est la cible de JP ; les tranches 2 à 4 de la V39 (#606, #610, #612) les attaquent, à juger à l'essai.
- **`check_effets` manque de mémoire** sur une machine de bureau : il tourne par morceaux (`FILS=1 IDS=…`), à la main, et sa mesure reste bruitée près du seuil.
- **Le générateur d'image d'OpenCode n'a pas d'identifiants** : aucun essai de sprite par générateur n'est possible d'ici ; de toute façon, les sprites partent maintenant des dessins de JP.
