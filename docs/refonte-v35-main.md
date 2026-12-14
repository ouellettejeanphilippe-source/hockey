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

**À trancher (posé à JP le 14 déc.)** : la main est-elle gardée d'un arrêt à l'autre (Pokémon), défaussée à chaque arrêt (Slay the Spire, comme aujourd'hui), ou gardée une période. Recommandé : gardée. Les chiffres (main de départ, pige par arrêt, limite de main) se posent à la mesure : § 4.

### 3.4 Les cartes de situation

Hors du paquet, jamais dans ta main : à chaque arrêt, le jeu t'offre d'office ce que la situation permet (jouer la mise en jeu, le temps d'arrêt, le filet désert, doubler un trio, laisser le coach). Elles sont **moins fortes** que les cartes pigées : une borne mesurée (§ 4), pas une intention.

### 3.5 Les cartes qui s'additionnent

- **Plusieurs cartes à un arrêt** : tu peux jouer plus d'une carte de ta main au même arrêt, et leurs effets s'additionnent. Ce qui les borne : les jambes de l'unité qui les paie, et la taille de ta main.
- **Les cartes posées sur un joueur** : une sorte de carte neuve qui s'attache à un de tes joueurs pour le match et y reste ; plusieurs s'additionnent sur le même joueur. Elle pèse quand il est sur la glace. La liste de ces cartes se présente à JP avant le code (aucune n'existe encore).

### 3.6 L'adversaire

Il ne bâtit pas : son paquet est bâti d'office selon ses joueurs (ses badges y mettent leur carte, comme avant le 13 déc.), et il joue par les mêmes règles que toi : il pige, sa main peut être morte.

### 3.7 L'écran

Ta main est au bas de l'écran. Trois directions à `docs/maquettes/v35-la-main.html` (l'éventail, la rangée qui glisse, toute la main à plat) ; JP tranche sur la maquette, le code la reproduit.

## 4. Les chiffres

À mesurer en paires (mêmes clubs, mêmes dés, 200 matchs par carte) et en saisons (`BETA=1 GRAINES=64 FILS=3 ROBOTS=malin node scripts/mesure_run.mjs`), avant et après chaque tranche. L'état d'avant (13 déc., tranche 2b) : 5,30 buts par match, les cartes 17,2 % des buts, 7,2 cartes jouées par club.

| Borne | Valeur |
|---|---|
| Part des buts venant des cartes | sous 35 % |
| Une carte de situation, en paires | sous la médiane des cartes pigées |
| Arrêts où ta main n'a rien de jouable, lot de départ | à mesurer ; à dire à JP avant de livrer |
| Force d'une saison du bâtisseur en bêta | ne monte pas de plus d'un écart-type |

## 5. Les cas limites

- Une run en cours : son paquet (`R.paquet`) ne change pas ; elle perd seulement les cartes offertes par ses joueurs. Aucune clé de sauvegarde ne bouge.
- Un match à cartes gardé à un arrêt puis repris après la mise à jour : sa main reprend telle quelle (`check_reprise`).
- Le mode d'essai (le match à cartes hors d'une run) : mêmes règles ; sa collection reçoit les cartes de badge de ses pochettes.
- Une main pleine à la pige (si la main est gardée) : la règle de la limite, à trancher avec les chiffres.
- L'entraîneur des habiletés (la prochaine carte de badge part forte) : inchangé, il vaut pour une carte de badge du paquet.

## 6. Ce qu'il touche

`js/combat.js`, `js/collection.js`, `js/carte-jeu.js`, `js/arret.js`, `js/match-cartes.js`, `js/run-scenes.js`, `style.css`, `sw.js`, `js/version.js`, `scripts/check_reprise.mjs`, `scripts/check_run.mjs`, `.claude/rules/rogue.md`, `.claude/rules/vocabulaire.md`.

## 7. Ce qui part

Tranche 1 :

- `cartesDuClub` : les cartes offertes par le trio et la paire qui sautent.
- `DU_CLUB` : la limite de deux cartes de club par arrêt.
- `duClub` : la marque d'une carte offerte, et ses branches.
- `GARANTIE` : la carte jouable qui remplaçait la dernière pigée.
- `DU_BADGE` et l'usage « de ton club » (`toujours`) : une carte de badge est une carte pigée.

Tranche 2 (la main) : « pas de main gardée » (A6), la grille `cj-rack` de l'arrêt et la feuille « Mon paquet » comme seul endroit où voir sa main.

## 8. Les réglages

`REGLE.PIGE` (2 aujourd'hui), la main de départ, la limite de main, le nombre de cartes par arrêt, `K_BASE` (la force d'une carte de situation). Aucun n'est posé avant la mesure.

## 9. Les critères d'acceptation

- Aucune carte ne s'offre à un arrêt sans avoir été pigée du paquet, sauf les cartes de situation (un juge dans `check_reprise` ou `check_cible`).
- Les huit cartes de badge sortent des pochettes (`check_sauvegardes`, `tirerLesCartes`).
- Les bornes du § 4, mesurées et écrites au journal.
- `check_refonte` vert sur ce devis à la tranche 1.

## Les tranches

1. **Tout se pige** : le moteur et les pochettes (§ 3.1 à 3.4, 3.6), mesuré avant et après. Pas d'écran neuf.
2. **La main au bas** : la main gardée (si JP le tranche) et l'écran, sur la maquette choisie.
3. **Plusieurs cartes à un arrêt.**
4. **Les cartes posées sur un joueur** : la liste à JP, puis le code.

Ensuite, le reste de `docs/refonte-v35-paquet.md` : Alignement › Lignes (à repenser : ce que ton alignement permet de jouer de ton paquet), Mon club › Classeur, les jambes sur 100, l'étage par quart, les trophées.

## Les questions qui restent

- La main gardée ou non (posée le 14 déc.).
- La direction de la maquette de la main (posée le 14 déc.).
- Combien de cartes par arrêt, et si l'adversaire en joue plusieurs lui aussi.
- La liste des cartes posées sur un joueur, et combien un joueur en porte.
