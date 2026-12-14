# V35 · Le match à cartes, comme à Pokémon — tranche 1 : tout se pige, la main se garde

L'extrait de `docs/refonte-v35-main.md` pour sa première tranche : le moteur et les pochettes. Aucun écran neuf ; la main en éventail est la tranche 2.

## Ce que JP a dit

JP, 14 déc. 2026 : *les cartes doivent être pigées directement des cartes non défaussées lors du match, style pokemon* ; *si une carte est useless, on s'en fout, c'est dû au deck* ; *le but est de build le deck* ; *vois les joueurs comme les pokemon, les autres cartes comme les autres cartes*. Sur cartes de décision : les cartes de badge entrent au paquet **par les pochettes, comme les autres** ; **la main gardée, comme Pokémon**.

## Ce qui est livré

- **Rien ne s'offre de ton paquet sans avoir été pigé.** Tes joueurs ne donnent plus de cartes quand ils sautent : ils portent celles que tu as en main (un badge joue sa carte ; Or ou Platine, il la joue forte).
- **Ta main se garde.** Deux cartes s'y ajoutent à chaque arrêt, sans limite (JP, 14 déc. : *en fait non, main infinie, c'est pas comme si on va dépasser*) ; une carte y reste tant que tu ne l'as pas jouée.
- **Aucune carte jouable garantie** : une main qui ne sert à rien à cet arrêt, c'est ton paquet.
- **Les huit cartes de badge sortent des pochettes** (niveau ◆), se gardent à la collection et vont au paquet comme les autres ; la collection les montre dans leur propre rangée.
- **L'adversaire** garde un paquet bâti d'office sur ses badges, et pige par les mêmes règles.

## Ce qu'il touche

`js/combat.js`, `js/collection.js`, `js/carte-jeu.js`, `js/arret.js`, `js/match-cartes.js`, `js/run.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_cible.mjs`, `scripts/check_sauvegardes.mjs`, `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`.

## Ce qui part

- La fonction cartesDuClub de js/combat.js : les cartes offertes par le trio et la paire qui sautent. (Sans accent grave ici : js/sim.js a une fonction du même nom, qui n'a rien à voir et qui reste ; le juge la prendrait pour celle-ci.)
- `DU_CLUB` : la limite de deux cartes de club par arrêt.
- `duClub` : la marque d'une carte offerte, et ses branches à la défausse, au polissage et à la carte rendue.
- `GARANTIE` : la carte jouable qui remplaçait la dernière pigée.
- L'usage « de ton club » et sa planchette au coin d'une carte de badge.
- La main défaussée à chaque arrêt (« pas de main gardée »).
- La version forte et le porteur écrits sur la carte au paquet : ils se lisent au porteur, à l'arrêt.

## Ce qui reste, et pourquoi

- Les cartes de situation (la mise en jeu, pousser, le coach) : JP les veut offertes d'office, moins fortes que les pigées.
- La mise en place, le temps d'arrêt, Vider le réservoir et Le vol, que tout club a d'office dans son paquet : rien de ce que JP a dit ne les vise ; à lui reposer avec la tranche 2.
- La grille de l'arrêt : elle montre la main gardée telle quelle jusqu'à l'éventail.

## Les critères d'acceptation

- `check_cible` : aucune carte du paquet ne s'offre sans être dans ta main ; ce qui n'est pas joué est encore en main à l'arrêt suivant.
- `check_sauvegardes` : les huit cartes de badge sortent des pochettes et se gardent.
- `check_reprise`, `check_brouillard`, `BETA=1 check_run`, `check_pouvoirs`, `check_scene`, `check_mort`, `tout.mjs`.
- Les mesures du devis (§ 4, « Mesuré le 14 déc. »).
- `check_refonte` vert sur cet extrait.
