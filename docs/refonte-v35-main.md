# V35 · Le match à cartes, comme à Pokémon : tout se pige, la main au bas, les cartes qui s'additionnent

Sur le gabarit `docs/gabarits/devis.md`. Il reprend et **défait en partie** la tranche 2a de `docs/refonte-v35-paquet.md` (§ 3.7, « offertes quand leur joueur saute »). Pas encore passé par `/revue-design`.

## 1. Ce que JP a dit

14 déc. 2026, en voyant la rangée « deux cartes par unité » d'Alignement › Lignes :

- *Ah non, les cartes doivent être pigées directement des cartes non défaussées lors du match, style pokemon ou STP.*
- *Si une carte est useless, on s'en fout, c'est dû au deck.*
- *Certaines cartes peuvent être pigées automatiquement selon situation, genre filet désert, doubler trio, mais elles doivent être moins « fortes » que celles pigées au hasard.*
- *Le but est de build le deck.*
- *Vois les joueurs comme les pokemon, les autres cartes comme… les autres cartes* ; *ou les joueurs comme des mc dans slay the spire, les cartes autres le deck* ; *sauf que comme des pokemon, tu améliores ou changes ton équipe selon ce que tu veux jouer.*
- *Je pense que comme pokemon, tu peux avoir plusieurs cartes qui s'additionnent.*
- Sur une capture de Pokémon TCG Pocket : *sans copier interface, check la main en bas* ; *juste la main*.

Tranché sur cartes de décision le même jour : les 8 cartes de badge entrent au paquet **par les pochettes, comme les autres** ; les cartes qui s'additionnent, **les deux** façons (posées sur un joueur, et plusieurs par arrêt).

## 2. Ce que le joueur ressent

Je bâtis un paquet, et je bâtis une équipe pour le jouer. Au match, je tiens une main ; ce que je pige vient de mon paquet et de rien d'autre. Une carte morte dans ma main me dit quelque chose : il me manque le joueur pour la jouer, ou j'ai trop de cartes de cette sorte. Quand tout s'aligne (le bon trio qui saute, deux cartes qui s'additionnent, une carte posée sur mon sniper depuis la première période), c'est mon paquet qui gagne le match, pas le hasard d'une offre.

## 3. Les règles du jeu

Écrites au complet, pas en diff des règles d'avant.

### 3.1 Tes joueurs

Tes joueurs sont tes Pokémon : ils ne sont pas des cartes et n'en donnent pas. Une carte du paquet qui demande un badge (un sniper, un passeur, un checker…) se joue **par un joueur de ce badge qui est sur la glace** à cet arrêt ; sans lui, elle est morte à cet arrêt. Jouée par un badge Or ou mieux, elle part forte (★). Changer ou monter un joueur change ce que ton paquet peut jouer.

### 3.2 Ton paquet

Vingt cartes au plus, tes maudites comprises. Il part du lot de départ (quatorze cartes générales, le même à chaque run) et se bâtit dans la run, par les pochettes. Les huit cartes de badge (Tir sur réception, Passe dans l'enclave, Aller dans le coin, L'ombre, Le tir bloqué, L'écran, Le policier, L'échappée) sortent des pochettes comme les autres ; rien n'entre au paquet que tu n'aies gardé.

### 3.3 La pige et la main

Tout ce que tu joues de ton paquet, tu l'as pigé. La pige sort du paquet ce qui n'est pas à la défausse ; quand le paquet est vide, la défausse est rebrassée. **Aucune garantie** : si rien dans ta main ne se joue à cet arrêt, c'est ton paquet.

**Tranché par JP (14 déc., carte de décision)** : la main est **gardée d'un arrêt à l'autre, comme à Pokémon**. Une carte pigée reste en main tant qu'elle n'est pas jouée ; seule une carte jouée va à la défausse. Les chiffres (main de départ, pige par arrêt, limite de main) se posent à la mesure : § 4.

### 3.4 Les cartes de situation

Hors du paquet, jamais dans ta main : à chaque arrêt, le jeu t'offre d'office ce que la situation permet (jouer la mise en jeu, le temps d'arrêt, le filet désert, doubler un trio, laisser le coach). Elles sont **moins fortes** que les cartes pigées : une borne mesurée (§ 4), pas une intention.

### 3.5 Les cartes qui s'additionnent

- **Plusieurs cartes à un arrêt** : tu peux jouer plus d'une carte de ta main au même arrêt, et leurs effets s'additionnent. Ce qui les borne : les jambes de l'unité qui les paie, et la taille de ta main.
- **Les cartes posées sur un joueur** : une sorte de carte neuve qui s'attache à un de tes joueurs pour le match et y reste ; plusieurs s'additionnent sur le même joueur. Elle pèse quand il est sur la glace. La liste de ces cartes se présente à JP avant le code (aucune n'existe encore).

### 3.6 L'adversaire

Il ne bâtit pas : son paquet est bâti d'office selon ses joueurs (ses badges y mettent leur carte, comme avant le 13 déc.), et il joue par les mêmes règles que toi : il pige, sa main peut être morte.

### 3.7 L'écran

Ta main est au bas de l'écran. Trois directions à `docs/maquettes/v35-la-main.html` ; **JP a choisi A, l'éventail** (14 déc., carte de décision) : les cartes en arc qui se chevauchent, celle qu'on touche monte et ouvre sa fiche. Le code reproduit la maquette.

JP, le même jour : *Oublie pas que les cartes doivent être maintenant des vraies cartes style hockey*. Dans la main, chaque carte est la vraie face (`faceDeJeu`, la même qu'à Alignement › Paquet et à l'arrêt), jamais une vignette ni un bouton de texte.

## Les tranches

1. **Tout se pige** : le moteur et les pochettes (§ 3.1 à 3.4, 3.6), mesuré avant et après. Pas d'écran neuf.
2. **La main au bas** : la main gardée et l'écran en éventail, de vraies faces de carte.
3. **Plusieurs cartes à un arrêt.**
4. **Les cartes posées sur un joueur** : la liste à JP, puis le code.

Ensuite, le reste de `docs/refonte-v35-paquet.md` : Alignement › Lignes (à repenser : ce que ton alignement permet de jouer de ton paquet), Mon club › Classeur, les jambes sur 100, l'étage par quart, les trophées.

## Les questions qui restent

- Combien de cartes par arrêt, et si l'adversaire en joue plusieurs lui aussi.
- La liste des cartes posées sur un joueur, et combien un joueur en porte.
