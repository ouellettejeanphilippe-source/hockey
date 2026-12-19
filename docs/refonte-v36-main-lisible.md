# V36 · La carte se lit dans la main : l'arrêt du match à cartes

Devis sur le gabarit `docs/gabarits/devis.md`. **Tranché par JP le 18 déc. 2026, sur maquettes** : la maquette **AC**, `docs/maquettes/v36-main-ac.html` (les états par ancre : `#repos`, `#choisie`, `#jouee`, `#duree`, `#vide`, `#pas`), est **la cible du code**. L'index, les mesures et les captures : `docs/maquettes/v36-main-lisible.html`, `docs/maquettes/v36/`. Les trois maquettes d'avant le choix (A, B, C) restent à côté, pour mémoire.

## 1. Ce que JP a dit

JP, 18 déc. 2026 : *Le UI pour les cartes, c'est épouvantable comme joueur.* Ce qui clochait, c'était la lisibilité, pas l'objet : le jeu garde *de vraies cartes style hockey*, et l'interface marche du téléphone (390 px) à l'ordinateur.

Sa direction, sur carte : **LA CARTE SE LIT DANS LA MAIN** — des cartes plus grosses (environ 120 px, deux ou trois visibles, le reste défile), sur la face un nom lisible (12 px au moins), une ligne d'effet chiffrée, le prix, la cible ; un toucher choisit la carte et montre l'aperçu sur la glace, un second la joue (le glisser reste en option) ; les cartes non jouables rangées à part avec leur raison ; la situation de l'arrêt en une ligne au-dessus.

Puis, pendant les maquettes : *Pas de texte par dessus le jeu, visuel plus clean et lisible.* Aucun texte par-dessus la glace ni les joueurs ; ce qui se dit va à côté (une ligne au-dessus ou au-dessous, une zone réservée, la carte elle-même) ; sur la glace, seulement du visuel ; moins de cadres, moins de couleurs, une chose principale par état.

Puis, sur les trois maquettes (A le présentoir, B la carte couchée, C le verso en page de classeur ; ma recommandation était B), JP a tranché : **un mélange, *la rangée de A, le verso de C***. La glace debout, la rangée de cartes debout (5:7, 128 px au téléphone) qui glisse sous elle ; chaque carte de la rangée se montre par son dos lisible : le nom, l'effet chiffré, la cible, le coût au budget, le moment ou la condition. On lit tout sans toucher ; l'illustration ne se voit plus dans la main.

**Le constat, chiffré** (l'audit du 18 déc. ; js/arret.js, js/carte-jeu.js, js/cartes.js, style.css) : une carte de la main fait 96 px (78 sur écran court) ; son nom rétrécit avec sa longueur, environ 6 px en médiane, 150 noms sur 193 sous 8 px ; la cible est cachée sous 220 px ; ni l'effet, ni le prix, ni le moment, ni la condition ne sont sur la face. Lire puis jouer une carte : 4 touchers (l'ouvrir en grand, la fermer, la glisser, « Au jeu ») ; deux cartes : 7. La situation est derrière « Détail ». Après avoir joué, un verdict de 2,1 s sur la glace ; un effet de durée n'a aucun retour. « Au jeu » veut dire jouer ici et continuer là. Sur grand écran rien ne grandit ; sur écran court la patinoire disparaît sous la zone.

## 2. Ce que le joueur ressent

« Je retourne mes cartes de hockey et je lis le dos : ce qu'elle fait, à qui, ce qu'elle coûte. » Le pic : la carte choisie qui se soulève, son cadre qui s'allume, son joueur qui s'allume sur la glace avec la flèche de son jeu ; puis, jouée, elle se retourne et montre son illustration, et la lumière rouge s'allume derrière leur filet. Le jour ordinaire : un arrêt se lit sans rien ouvrir et se joue en deux touchers ; sans carte, en un.

## 3. Les règles du jeu (ce que le joueur voit et touche)

Aucune règle du match ne change (le budget `REGLE.BUDGET`, le prix `prixDe`, la pige, l'usage, la phase, l'élan, le brouillard, le dernier changement, qui saute) ; seul l'écran de l'arrêt change.

1. **Au-dessus de la glace, la situation en une ligne** (`m.nom`, `m.situation`) : « LA RÉPONSE MTL vient de marquer · mise en jeu au centre ».
2. **La glace debout, que du visuel.** Une carte choisie : son joueur visé s'allume (cerclé d'or, plus gros), son trio en halo, leur gardien cerclé de rouge, une flèche pointillée du tireur vers leur filet ; le reste s'éteint. Réglée : la lumière rouge derrière leur filet, la rondelle au fond. Une durée qui court : un halo vert autour de tes patineurs.
3. **La ligne de la glace**, dessous, deux lignes réservées (la même hauteur à chaque état), à la place de `.gl-dit` : au repos, ce qu'on sait d'eux ; une carte choisie, son aperçu chiffré (« Audette · part 80 % · très dangereuse / Tir 16 contre Roy 15 à 19 · 1er trio : jambes 81 → 73 ») ; à la reprise, ta carte et la leur ; réglée, ce qu'elle a changé (« But · Audette · 2-2 à 12:58 / Élan MTL 50 → 0 · 1er trio : jambes 81 → 73 ») ; une durée (« Les jambes fraîches · reste 1:38 / Tes tirs +30 % · 2 tirs depuis 12:58 ») ; sans carte (« Rien de ta main ne se joue ici »). Puis l'élan et les points du budget, sans cadre.
4. **La rangée**, sous la glace, qui glisse de côté : ta main (ce que tu as pigé), le d'office gratuit, puis **« Pas à cet arrêt (n) » au bout**, éteintes, leur raison dans la boîte du bas. En tête de la rangée, un compteur « Pas à cet arrêt 2 › » (44 px) y mène d'un toucher ; au bout, une tuile « ‹ 6 jouables » ramène au début. Pourquoi au bout et pas repliées : la raison se lit sans toucher, et elles ne prennent jamais la place d'une carte jouable.
5. **Le dos lisible**, 5:7, 128 px au téléphone (150 dès 1000 px) : le dos d'une carte de hockey (le carton brut et son grain, le cadre imprimé à la couleur du genre) ; en tête, le prix dans le rond du numéro et le nom (13 px, 15 en grand ; il va à la ligne, il ne rétrécit jamais) ; la ligne d'effet chiffrée (13 px) ; le tableau (VISE, COÛTE, DURÉE, 12 px, une ligne sur deux teintée) ; la boîte du bas (la condition ✓ remplie ou ✗ pas remplie, ou le moment ; pour une carte éteinte, sa raison : « Se joue : Le désavantage, La prolongation +4 ») ; l'usage et le niveau au pied. Les chiffres viennent de l'option de l'arrêt (`o.part`, `o.vise`, `o.cout`, `o.condition`, `o.phase`), jamais recalculés.
6. **Toucher une carte la choisit** : elle se soulève de 10 px, son cadre s'allume d'or (un liseré et un halo), son pied devient « Touche : jouer » ; le point qu'elle coûte se raye. Une autre carte touchée s'ajoute si le budget le permet, sinon remplace la première (la ligne le dit). **La retoucher la joue** : les cartes choisies partent et le match reprend. Le glisser sur la glace fait pareil (option). Le toucher long (le clic droit ; au clavier, la flèche du haut) ouvre la carte en grand, recto verso (`grandHtml`).
7. **Le bas** : « Paquet 9 », et le bouton qui finit l'arrêt : **Mise en jeu** (« sans carte : le coach décide ») ou **Jouer · mise en jeu** (« La réplique · 1 point · il en reste 1 »). « Au jeu » et « Passer » partent.
8. **Qui saute** : une rangée sous la ligne, T1 à T4 puis P1 à P3, chacun ses jambes, en jetons de 44 px ; sur un écran court, elle se plie en un bouton du bas « Saute T1 · P1 ».
9. **Après l'arrêt**, à la place de la rangée : les cartes jouées, **retournées** (leur recto : l'illustration et le nom), avec sous chacune son sort (« But · 2-2 ») ou l'anneau de sa durée, jusqu'au prochain arrêt.
10. **En grand écran** (dès 1000 px) : toute la rangée d'un coup (8 cartes de 150 px), et une colonne à gauche qui dit ce qui était derrière « Détail » (l'arrêt, eux, ton paquet), puis la carte choisie en entier (sa phrase, sa condition, son usage). **Écran court** (sous 700 px de haut) : la glace se couche (344 × 146) et « qui saute » se plie ; les cartes gardent 128 px.

**Où l'illustration se voit encore** (elle ne se voit plus dans la main) : quand la carte est jouée (elle se retourne, jusqu'au prochain arrêt : c'est dans la maquette, `#jouee`, `#duree`), en grand au toucher long, à l'ouverture d'une pochette (js/ouverture.js), à Alignement › Paquet (l'atelier), à « Mon paquet » et à la collection. Toutes ces faces restent celles de `faceDeJeu`.

## 4. Les chiffres

Aucune formule nouvelle ; les chiffres de la maquette sont ceux du moteur (js/combat.js) : *La réplique en trente secondes* part 0,8, coûte un cran de jambes (`JAMBES_CRAN` 8) ; *Les jambes fraîches* tes tirs ×1,3 pendant 3 min si le trio qui saute a 75 de jambes ; *Le chef du vestiaire* leurs tirs ×0,87, 3 min ; *Tout sur le rouge* part 0,7, 2 points ; le jeu de base part 0,25 ; Le vidéo, annulé deux fois sur trois ; un but pousse l'élan de 50.

**Mesuré dans Chromium** (`chrome-headless-shell` de Playwright) sur les 18 rendus d'AC (six états, trois tailles) : aucun texte sous 12 px, aucun nom coupé (le plus long du jeu, *Le jeu robuste dès la première présence*, 39 lettres, compris), aucune cible sous 44 × 44, rien hors de l'écran ni à moins de 8 px du bord, aucune page qui défile, aucun texte sur la glace.

| AC | 390 × 844 | 360 × 640 | 1440 × 900 |
|---|---|---|---|
| carte | 128 × 179 | 128 × 179 | 150 × 210 |
| nom | 13 px, 3 lignes au plus | 13 px, 3 lignes au plus | 15 px, 3 lignes au plus |
| ligne d'effet | 13 px, 1 ligne (2 pour « 80 % · très dangereuse ») | 13 px | 15 px |
| vise · coûte · durée · la boîte | 12 px | 12 px | 13 px |
| cartes entières | 2, la 3e dépasse | 2, la 3e dépasse | 8 sur 8 |
| la glace | debout 132 × 310 | couchée 344 × 146 | debout 142 × 335 |
| lire une carte, ou pourquoi elle ne joue pas | 0 toucher | 0 | 0 |
| **lire puis jouer une carte, jusqu'à la reprise** | **2** (aujourd'hui 4) | 2 | 2 |
| deux cartes | 3 (aujourd'hui 7) | 3 | 3 |

## 5. Les cas limites

- **Le nom le plus long** (39 lettres) : 3 lignes à 13 px, jamais coupé ; la boîte du bas cède sa marge.
- **Une ligne d'effet longue** : elle va à la ligne (deux au plus) ; à corriger dans les mots si une troisième apparaît (le juge de la tranche 2 le dit).
- **Une main de quinze cartes** : la rangée défile (un seul défilement) ; le compteur va au bout.
- **Rien de jouable** : le d'office et « Pas à cet arrêt (n) » ; la ligne le dit ; « Mise en jeu » en un toucher.
- **Une punition** : la rangée « qui saute » disparaît, comme aujourd'hui ; l'aperçu allume l'unité spéciale.
- **Une carte qui vise tout le club** : tes cinq s'allument, pas de flèche.
- **Le budget dépensé** : une carte de plus touchée remplace la première choisie ; la ligne le dit.
- **Une carte maudite** dans la main : au bout, éteinte, « maudite : elle prend une place ».
- **Le clavier et la manette** : les flèches passent d'une carte à l'autre, Entrée choisit puis joue, Échap défait le choix, la flèche du haut ouvre en grand ; le focus ne tombe pas d'un rendu à l'autre.
- **`prefers-reduced-motion`** : la carte choisie ne se soulève pas (son cadre d'or suffit), rien ne vole.
- **Le direct du 82-0 et du Rogue** partagent js/glace.js : la glace sans texte vaut pour eux aussi (voir « à trancher »).
- **Une vieille partie** : aucune clé de sauvegarde ne bouge (`check_sauvegardes`).

## 6. Ce qu'il touche

- Les fichiers : `js/arret.js`, `js/carte-jeu.js` (la face du dos lisible, à côté de faceDeJeu), `js/glace.js`, `js/direct.js`, `style.css`, `scripts/check_arret.mjs`, `scripts/essai_run.mjs`, `.claude/rules/rogue.md`. Aucun fichier nouveau dans le jeu ; sw.js n'a rien de neuf à servir.
- Les règles fermes de `.claude/rules/rogue.md`, défaites par la décision de JP du 18 déc. 2026 (à réécrire avec la tranche qui les défait) : « À l'arrêt, les cartes ne vivent que dans la main du bas, et se jouent en les glissant sur la glace » (la main reste en bas ; le toucher choisit au lieu d'ouvrir en grand, la zone sur la glace part, « Au jeu » devient « Mise en jeu ») ; « Une seule face de carte au match à cartes, et un seul geste pour jouer » (dans la main, le dos lisible ; partout ailleurs, `faceDeJeu`) ; « Le verdict de ta carte se pose sur la glace » ; « Chaque geste est nommé, et tenu le temps de le lire » (le mot reste, dans la ligne sous la glace) ; « Tu choisis qui saute… deux rangées de jetons au bas de la glace » (une rangée, sous la ligne). « La glace est debout » tient, sauf sur un écran court.
- .claude/rules/interface.md : le carton 5:7 tient ; rien à défaire.
- Les clés de sauvegarde : aucune.

## 7. Ce qui part

Chaque nom ci-dessous aura disparu du jeu (js/, style.css, index.html, sw.js) quand la dernière tranche sera livrée.

**Le texte par-dessus la glace**, et où chacun va :

| aujourd'hui, sur la patinoire | où il va |
|---|---|
| `verdictHtml`, `.gl-verdict` (et son nettoyage dans js/direct.js) | la ligne de la glace, et l'étiquette sous la carte jouée, retournée, jusqu'au prochain arrêt |
| `.gl-mot` (le mot du geste, posé par tirer et signaler dans js/glace.js) | la ligne de la glace (gl-dit, qui existe déjà sous la patinoire) ; sur la glace, le geste seul |
| `.gl-nom` (le nom sous le visage du porteur) | part ; le visage cerclé d'or suffit, le nom est dans la ligne |
| `.cj-zone`, `caler`, `.live-glace.arret`, `.cj-invite`, `.cj-posees` (la zone calée sur la patinoire, la glace qui s'efface dessous, les cartes posées) | partent : la carte choisie reste dans la rangée, soulevée, cadre d'or |
| `.cj-pied`, `.cj-eux` | la ligne de la glace |
| `.cj-jouer`, `.cj-pts` | les points sous la ligne ; le bouton dans le bas |
| `.cj-saute`, `.cj-su` | la rangée « qui saute », sous la ligne |
| `.cj-liens`, `.cj-detail` (et le geste « Détail » qui l'ouvre) | « Paquet » dans le bas ; la situation en haut ; la colonne de gauche en grand |

**La main en éventail et le reste de l'arrêt** (js/arret.js, style.css) :

- `.cj-main` — l'éventail (sa largeur, son pas, la rotation de chaque carte) ; remplacé par la rangée plate des dos.
- `faceDeLOption`, `pastilleDePhase`, `.cj-ph` — la face recto dans la main et sa pastille de phase ; remplacées par le dos lisible, où la phase s'écrit dans la ligne d'effet.
- `detailHtml`, `.fj-choix`, `.fj-ligne` — la fiche de la carte touchée ; ses faits deviennent l'aperçu de la ligne de la glace et la colonne de gauche.
- `retourHtml`, `.cj-duo`, `.pa-c`, `.pa-r` — « Les deux cartes » face à face et leur minuterie de 3,2 s ; remplacés par la ligne de la glace et les cartes jouées, retournées.
- `.cj-fantome`, `rendreLaCarte` — le double qui suivait le doigt jusqu'à la zone ; le glisser, gardé en option, joue la carte lâchée sur la glace sans double.

Dans js/carte-jeu.js et js/cartes.js, **rien ne part** : la face recto (faceDeJeu, carteHtml) reste pour la carte en grand, la pochette, l'atelier, « Mon paquet », la collection et la carte jouée retournée ; le dos lisible s'y ajoute. Le gros du retrait est dans js/arret.js (la zone, l'éventail, le glisser, la fiche, le retour) et dans style.css (la section du match à cartes) ; estimé, js/arret.js retire environ 250 lignes et en ajoute 150, js/glace.js en retire une trentaine.

**Le test du zéro** : momentHtml se réécrit sans relire l'ancien ligne à ligne (la zone sur la glace n'a plus d'équivalent) ; c'est une refonte de l'écran de l'arrêt.

## 7b. Ce qui reste

- `cartesDeLArret` (les options regroupées par carte), le moteur de l'arrêt (`avancer`, `sauterAuMatch`, `GESTES_DE_L_ARRET.prendre` et le budget), `brancherLaMain` (ramené au toucher, au toucher long et au glisser sur la glace).
- `grandHtml` et `.cj-grand` : la carte en grand, recto verso, au toucher long ; c'est là que l'illustration se voit pendant l'arrêt.
- `faceDeJeu`, `carteHtml`, `rectoDeJeu`, `dosDeJeu` : les faces de la carte hors de la main.
- `mainHtml` (« Mon paquet »), `lignesHtml`, `ficheHtml`, le brassage, `bancHtml`, `lignesDeCartes` (le fil) ; `.gl-dit`, qui devient la ligne de la glace ; `.cj-carte`, `.cj-u` (les jetons de « qui saute »), `.fj-cond` et `.fj-tx` (la carte en grand, et run-scenes.js).
- Les vraies cartes : leurs noms, leur niveau, leur genre, leur usage.

## 8. Les réglages

- La largeur du dos : 128 px au téléphone, 150 dès 1000 px. Sous 120 px, le nom de 39 lettres passe à 4 lignes et la boîte du bas sort de la carte.
- Le nom : 13 px (15 en grand) ; sous 13, on retombe dans le reproche.
- La ligne de la glace : deux lignes réservées ; une troisième ferait sauter la glace d'un état à l'autre.
- La carte choisie : soulevée de 10 px, le cadre d'or de 3 px et son halo.
- Le grand écran : 1000 px ; l'écran court : sous 700 px de haut.

## 9. Les critères d'acceptation

- [x] JP a choisi : AC, « la rangée de A, le verso de C » (18 déc. 2026)
- [ ] Aucun texte sur la glace, à l'arrêt ni pendant le direct — `essai_arret` (à écrire), `check_arret`
- [ ] Chaque dos (193 cartes et les adjoints) : aucun texte sous 12 px, rien de coupé, à 128 et à 150 px — `check_dos` (à écrire)
- [ ] Lire puis jouer une carte tient en deux touchers, jusqu'à la reprise — `essai_run` (`BETA=1`, un arrêt compté au doigt)
- [ ] Ne rien jouer, ou choisir puis retirer, ne déplace aucun dé — `check_arret`, `check_pareil`
- [ ] Aucune cible sous 44 px, rien qui déborde, à 390 × 844, 360 × 640, 1440 × 900 — `essai_arret`
- [ ] Pas une couche de peinture : ce qui part est parti — `check_refonte docs/refonte-v36-main-lisible.md`, à la dernière tranche, avec `BASE=<le commit d'avant la tranche 1>`
- [ ] À juger par JP à l'essai : la glace sans texte se lit-elle encore (qui tire, qui marque), avec la seule ligne dessous ?

## Les tranches

Une PR chacune, dans l'ordre ; chacune nomme son juge.

1. **La glace sans texte.** `verdictHtml`, `.gl-verdict`, `.gl-mot`, `.gl-nom` partent ; leurs mots vont dans `.gl-dit`, deux lignes réservées ; la règle « Le verdict… se pose sur la glace » réécrite. Juges : `check_arret` (mis à jour : le verdict est un texte de la ligne), et **`essai_arret`, à écrire** (Chromium, sur le modèle de `check_scene` : une run bêta ouvre un arrêt et suit le direct ; aucun nœud de texte dans `.live-glace .gl-cadre`), `smoke` (le direct du 82-0).
2. **Le dos lisible dans la rangée.** La face du dos (js/carte-jeu.js), la rangée plate en trois groupes, « Pas à cet arrêt » au bout avec sa raison, le compteur ; `.cj-main`, `faceDeLOption`, `pastilleDePhase` partent. Juges : **`check_dos`, à écrire** (Chromium : les 193 cartes et les adjoints en dos à 128 et 150 px, aucun texte sous 12 px, rien de coupé ; il refuse une ligne d'effet sur trois lignes), `check_cible` (ce qui s'offre est dans la main), `essai_arret` (la rangée à 390 px : deux cartes entières au moins).
3. **Les deux touchers et la ligne de la glace.** Choisir (soulevée, cadre d'or, l'aperçu sur la glace et dans la ligne), jouer · mise en jeu ; la zone sur la glace part (`.cj-zone`, `caler`, `.cj-posees`, `.cj-invite`, `.cj-pied`, `.cj-eux`, `.cj-jouer`, `.cj-pts`, `.cj-liens`, `.cj-detail`, `detailHtml`, `.cj-fantome`, `rendreLaCarte`) ; « qui saute » sort de la glace (`.cj-saute`, `.cj-su`) ; les deux règles de l'arrêt réécrites. Juges : `essai_run` (`BETA=1` : deux touchers par carte, comptés), `check_arret` (ne rien jouer ne déplace aucun dé), `check_pareil`.
4. **Après l'arrêt.** Les cartes jouées, retournées, leur sort et l'anneau des durées ; `retourHtml` part. Juges : `essai_arret` (les cartes jouées restent jusqu'au prochain arrêt ; l'anneau suit l'horloge du direct), `check_arret`.
5. **Les tailles.** La colonne de gauche dès 1000 px, la glace couchée et « qui saute » plié sous 700 px de haut. Juges : `essai_arret` aux trois tailles, `check_hauteur`, puis `check_refonte` sur tout le devis.

## À trancher par JP

- **La glace sans texte vaut-elle pour tous les directs ?** js/glace.js est partagé : retirer `.gl-mot` et `.gl-nom` les retire aussi du direct du 82-0 et des matchs du Rogue. Je recommande oui (une seule glace, la même règle ; le fil et `.gl-dit` disent déjà qui tire). Sinon, ces deux noms sortent de « Ce qui part » et la glace des autres directs garde ses mots.
