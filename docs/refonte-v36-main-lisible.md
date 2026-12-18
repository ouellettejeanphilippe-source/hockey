# V36 · La carte se lit dans la main : trois maquettes de l'arrêt

Devis sur le gabarit `docs/gabarits/devis.md`. **À trancher par JP sur les maquettes** : `docs/maquettes/v36-main-lisible.html` (l'index, les mesures, les captures), et les trois écrans en vrai : `docs/maquettes/v36-main-a.html`, `v36-main-b.html`, `v36-main-c.html` (les états par ancre : `#repos`, `#choisie`, `#jouee`, `#duree`, `#vide` ; C a aussi `#pas`). Rien n'est codé dans le jeu.

## 1. Ce que JP a dit

JP, 18 déc. 2026 : *Le UI pour les cartes, c'est épouvantable comme joueur.* Ce qui clochait, c'était la lisibilité, pas l'objet : le jeu garde *de vraies cartes style hockey*, et l'interface marche du téléphone (390 px) à l'ordinateur.

Sa direction, tranchée sur carte : **LA CARTE SE LIT DANS LA MAIN** — des cartes plus grosses (environ 120 px, deux ou trois visibles d'un coup, le reste se fait défiler), avec sur la face un nom lisible (12 px au moins), UNE ligne d'effet chiffrée, la pastille du prix et la puce de la cible ; un toucher sélectionne la carte et montre l'aperçu sur la glace (l'unité ou le joueur visé qui s'allume, la chance chiffrée), un second toucher la joue (le glisser reste en option) ; les cartes non jouables à cet arrêt sont rangées à part (« pas à cet arrêt (n) ») avec la raison ; la situation de l'arrêt en une ligne au-dessus.

Puis, le même jour, pendant les maquettes : *Pas de texte par dessus le jeu, visuel plus clean et lisible.* Aucun texte posé par-dessus la glace ni les joueurs ; ce qui doit se dire a sa place à côté de la glace (une ligne au-dessus ou au-dessous, une zone réservée, la carte elle-même) ; sur la glace, seulement du visuel (le joueur visé qui s'allume, un halo, une flèche, une couleur) ; moins de cadres, moins de couleurs à la fois, une chose principale par état, de l'air.

**Le constat, chiffré** (l'audit du 18 déc. ; js/arret.js `momentHtml`, js/carte-jeu.js `faceDeJeu`, js/cartes.js `rectoDeJeu`, style.css) :

- Dans la main (`.cj-main`), une carte fait 96 px de large, 78 sur un écran court. Son nom rétrécit avec sa longueur (`.cs-glace .carton-nom`, `--n`) : environ 6 px en médiane, 150 noms sur 193 sous 8 px. La cible est en `display: none` sous 220 px. Ni l'effet, ni le prix, ni le moment, ni la condition ne sont sur la face.
- Lire puis jouer une carte : **4 touchers** (l'ouvrir en grand, la fermer, la glisser sur la glace, « Au jeu ») ; deux cartes : 7. La situation de l'arrêt (« Ils viennent de marquer », « mise en jeu dans leur zone »), qui décide quelles cartes jouent, est derrière « Détail ».
- Aucun aperçu de ce que la carte fera, ni à qui ; « qui saute » est une rangée à part, sur la glace.
- Après avoir joué, un verdict de 2,1 s au centre de la glace (`.gl-verdict`) ; un effet de durée (« tu lances plus pendant 3 minutes ») n'a aucun retour pendant qu'il joue.
- « Au jeu » veut dire jouer à un endroit (poser la carte) et continuer à un autre (le bouton).
- Sur grand écran rien ne grandit ; sur écran court la patinoire disparaît sous la zone de jeu.

## 2. Ce que le joueur ressent

« Je lis mes cartes comme je lis mes cartes de hockey, et je vois sur la glace ce que la mienne va faire. » Le pic : la carte choisie qui allume son joueur et trace son jeu vers le filet, puis la lumière rouge derrière leur filet. Le jour ordinaire : un arrêt se lit sans rien ouvrir et se joue en deux touchers ; un arrêt sans carte se passe en un.

## 3. Les règles du jeu (ce que le joueur voit et touche)

Aucune règle du match ne change : le budget (`REGLE.BUDGET`, 2), le prix (`prixDe`), la pige, l'usage, la phase, l'élan, le brouillard, le dernier changement, qui saute. Seul l'écran de l'arrêt change. Pareil dans les trois maquettes :

1. **Au-dessus de la glace, la situation en une ligne** (`m.situation`, `m.nom`) : « LA RÉPONSE MTL vient de marquer · mise en jeu au centre ».
2. **La glace, que du visuel.** Au repos, les dix et les gardiens. Une carte choisie : son joueur visé s'allume (cerclé d'or, plus gros), son trio en halo, leur gardien cerclé de rouge, une flèche pointillée du tireur vers leur filet ; tout le reste s'éteint. Jouée et réglée : la lumière rouge derrière leur filet, la rondelle au fond. Un effet de durée qui court : un halo vert autour de tes patineurs.
3. **La ligne de la glace, dessous** (deux lignes réservées, la même hauteur à chaque état ; elle prend la place de `.gl-dit`) : au repos, ce qu'on sait d'eux (« Leur 1er trio · Att. 13 à 17 · Déf. 11 à 15 · Sur la route : ils choisissent après toi ») ; une carte choisie, son aperçu chiffré (« Audette · part 80 % · très dangereuse / Tir 16 contre Roy 15 à 19 · 1er trio : jambes 81 → 73 ») ; à la reprise, les deux cartes jouées (la tienne, la leur) ; réglée, ce qu'elle a changé et de combien (« But · Audette · 2-2 à 12:58 / Élan MTL 50 → 0 · 1er trio : jambes 81 → 73 ») ; pendant une durée (« Les jambes fraîches · reste 1:38 / Tes tirs +30 % · 2 tirs depuis 12:58 ») ; sans carte jouable (« Rien de ta main ne se joue ici »). Puis l'élan et les points du budget, sans cadre.
4. **La main**, rangée en trois groupes : ta main (ce que tu as pigé), le d'office gratuit, « Pas à cet arrêt (n) » (éteintes, la raison à la place de l'effet : « Se joue : Le désavantage, La prolongation +4 »). Chaque face porte son nom, une ligne d'effet chiffrée, sa pastille de prix, la puce de sa cible, sa durée s'il y en a une, son usage au coin, son niveau en losanges.
5. **Toucher une carte la choisit** : elle se lève, cerclée d'or, « Touche encore : jouer » sur elle ; le point qu'elle coûte se raye ; la glace et la ligne montrent l'aperçu. Toucher une autre carte l'ajoute si le budget le permet, sinon la remplace (la ligne le dit). **La retoucher la joue** : toutes les cartes choisies partent et le match reprend. Le glisser sur la glace fait la même chose (option). Le toucher long (le clic droit, la flèche du haut) ouvre encore la carte en grand, recto verso (`grandHtml`).
6. **Le bas** : « Paquet 9 », et le bouton qui finit l'arrêt. **Les mots** : « Au jeu » et « Passer » partent ; le bouton dit **Mise en jeu** (petit : « sans carte : le coach décide ») ou **Jouer · mise en jeu** (petit : « La réplique · 1 point · il en reste 1 »). *Jouer*, c'est la carte ; *la mise en jeu*, c'est le match qui reprend, comme à l'aréna.
7. **Qui saute** : une rangée sous la glace, T1 à T4 puis P1 à P3, chacun ses jambes (jetons de 44 px) ; sur un écran court, elle se plie en un bouton du bas « Saute T1 · P1 ».
8. **Après l'arrêt**, à la place de la main : les cartes jouées à cet arrêt, telles quelles, avec sous chacune son sort (« But ») ou l'anneau de sa durée (3:00 → 0), jusqu'au prochain arrêt. Plus de verdict de 2,1 s.
9. **En grand écran** (dès 1000 px), une colonne à gauche dit ce qui était derrière « Détail » (l'arrêt, eux, ton paquet), puis la carte choisie en entier : sa phrase, sa condition, son usage.

Ce qui distingue les trois partis pris :

| | A · Le présentoir | B · La carte couchée | C · Le verso, en page de classeur |
|---|---|---|---|
| L'idée | la rangée qui glisse sous la glace, le recto 5:7 grandi (l'esquisse de JP) | la carte de hockey horizontale, en colonne au pouce à côté de la glace debout | la main montrée par le dos, le côté des chiffres, six pochettes par page qu'on feuillette |
| Pourquoi d'ici | c'est la direction tranchée ; elle garde les règles de l'arrêt | le carton couché existe déjà pour les joueurs (`carton-couchee`) ; la glace debout laisse une colonne libre à droite | JP : *mettre les stats derrière la carte* ; l'Album se feuillette, jamais une liste |
| La main | en bas, défile de côté | à droite, défile de haut en bas | en bas, en pages ; « Pas à cet arrêt » est l'onglet d'à côté |
| La glace au téléphone | debout | debout, la plus grande | couchée au-dessus de la page |
| La face | fenêtre et icône, plaque du nom, effet, cible, durée | plaque du nom en travers, effet pleine largeur, icône dans le médaillon | bande du nom, puis les lignes : effet, cible, coût, condition non remplie ; usage au pied |

## 4. Les chiffres

Aucune formule nouvelle. Les chiffres de la maquette sont ceux du moteur, lus dans js/combat.js : *La réplique en trente secondes* part 0,8 et coûte un cran de jambes (`JAMBES_CRAN` 8) ; *Les jambes fraîches* X.plus(1,3 ; 3 min) si le trio qui saute a 75 de jambes ; *Le chef du vestiaire* X.moins(0,87 ; 3 min) ; *Tout sur le rouge* part 0,7, 2 points (`prixDe`, niveau 4) ; le jeu de base part `P_DEPART_BASE` 0,25 ; Le vidéo, annulé deux fois sur trois ; un but pousse l'élan de 50.

**Mesuré dans Chromium** (le navigateur des scripts du dépôt, `chrome-headless-shell` de Playwright), sur les 48 rendus : les cinq états, plus l'onglet « Pas à cet arrêt » de C, aux trois tailles. Aucun texte sous 12 px, aucun nom coupé (le pire du jeu, *Le jeu robuste dès la première présence*, 39 lettres, compris), aucune cible sous 44 × 44, rien hors de l'écran ni à moins de 8 px du bord, aucune page qui défile, **aucun texte sur la glace**.

| | A · présentoir | B · couchée | C · verso | aujourd'hui |
|---|---|---|---|---|
| carte, 390 × 844 | 128 × 179 | 199 × 142 | 111 × 156 | 96 × 134 |
| nom | 14 px, 3 lignes au plus | 15 px, 2 lignes au plus | 13 px, 4 lignes au plus | ≈ 6 px (médiane) |
| ligne d'effet | 13 px, 1 ligne | 15 px, 1 ligne | 13 px, 1 ou 2 lignes | absente |
| cible · prix | 12 px · pastille 26 px | 12 px · pastille 26 px | 12 px · pastille 24 px | cachée · absent |
| cartes entières à l'écran | 2, la 3e dépasse | 3 sur 8 | 6 sur 6 (la page) | toutes, chevauchées |
| la glace, 390 × 844 | debout 140 × 330 | debout 163 × 383 | couchée 374 × 159 | debout |
| 360 × 640 : ce qui cède | la glace se couche (344 × 146), « qui saute » se plie ; les cartes gardent 128 px | « qui saute » se plie ; glace 150 × 352, carte 182 × 130, toujours 3 entières | la page passe à trois pochettes (101 px) | la patinoire sous la zone |
| 1440 × 900 : ce qui grandit | carte 156 × 218, nom 16 px, effet 15 px, toute la main d'un coup ; la colonne de gauche | glace 248 × 583, carte 241 × 172, nom 17 px, 6 cartes sur 8 sans défiler | la glace se relève (257 × 605), toutes les cartes d'un coup, versos de 163 px | rien |
| lire une carte | 0 toucher | 0 | 0 | 2 |
| **lire puis jouer une carte, jusqu'à la reprise** | **2** | **2** | **2** | **4** |
| deux cartes | 3 | 3 | 3 | 7 |
| pourquoi une carte ne joue pas | 0 | 0 | 1 (l'onglet) | 2 |
| changer qui saute | 1 (2 à 360 px) | 1 (2 à 360 px) | 2 au téléphone, 1 en grand | 1 |

## 5. Les cas limites

- **Le nom le plus long** (39 lettres) : 3 lignes en A, 2 en B, 4 en C, jamais coupé ; la face garde sa taille, la fenêtre (A) ou les lignes (C) cèdent la place.
- **Une main de quinze cartes** : A et B défilent (un seul défilement, dans leur boîte) ; C ajoute des pages.
- **Rien de jouable** : la main ne montre que le d'office et « Pas à cet arrêt (n) » ; la ligne le dit ; « Mise en jeu » en un toucher.
- **Une punition** (unités spéciales) : la rangée « qui saute » disparaît, comme aujourd'hui ; l'aperçu allume l'unité spéciale.
- **Une carte qui vise tout le club** (Les jambes fraîches) : tes cinq s'allument, pas de flèche.
- **Le budget dépensé** : une carte de plus touchée remplace la plus ancienne choisie, la ligne le dit (« La réplique revient dans ta main »).
- **Le clavier et la manette** : les flèches passent d'une carte à l'autre, Entrée choisit puis joue, Échap défait le choix ; le focus ne tombe pas d'un rendu à l'autre.
- **`prefers-reduced-motion`** : la carte choisie ne se lève pas (son cercle d'or suffit), rien ne vole.
- **Une vieille partie** : aucune clé de sauvegarde ne bouge (`check_sauvegardes`).

## 6. Ce qu'il touche

- Les fichiers : js/arret.js, js/carte-jeu.js, js/cartes.js (B et C), js/glace.js et js/direct.js (le texte sur la glace), style.css (la section du match à cartes) ; sw.js n'a rien de neuf à servir.
- Les règles fermes, à redemander à JP (CLAUDE.md, « Un interdit d'avant se redemande ») :
  - `.claude/rules/rogue.md`, « À l'arrêt, les cartes ne vivent que dans la main du bas, et se jouent en les glissant sur la glace » : **défaite** dans les trois (un toucher choisit au lieu d'ouvrir en grand ; la zone sur la glace part ; « Au jeu » devient « Mise en jeu ») ; B défait aussi « la main du bas ».
  - « Une seule face de carte au match à cartes, et un seul geste pour jouer » (`faceDeJeu`, « toucher ouvre sa fiche, seul Jouer la joue ») : **défaite** pour le geste ; la face reste une seule face, celle de la maquette choisie.
  - « Le verdict de ta carte se pose sur la glace » (`.gl-verdict`) : **défaite** (JP, 18 déc. 2026 : *pas de texte par dessus le jeu*).
  - « Chaque geste est nommé, et tenu le temps de le lire » (le mot sur la glace, `.gl-mot`) : **défaite** pour le lieu ; le mot reste, dans la ligne sous la glace.
  - « La glace est debout » : gardée en B ; A la couche sur un écran court, C au téléphone.
  - « Tu choisis qui saute… deux rangées de jetons au bas de la glace » : la rangée sort de la glace, en une ligne.
  - `.claude/rules/interface.md`, « Une carte de jeu a le format d'une carte de hockey : un carton 5:7 » : **défaite pour B** (le carton couché 7:5).
- Les clés de sauvegarde : aucune.

## 7. Ce qui part

**Ce qui texte la glace, dans les trois** — et où chaque texte va :

| aujourd'hui, par-dessus la patinoire | où il va |
|---|---|
| `verdictHtml` et `.gl-verdict` (js/arret.js ; leur nettoyage dans js/direct.js, `zoneGlace.querySelectorAll('.gl-verdict')`) | la ligne de la glace, et une étiquette sous la carte jouée, gardées jusqu'au prochain arrêt |
| `.gl-mot` et la fonction `mot` (js/glace.js, appelée par `tirer` et `signaler`) | la ligne de la glace (`.gl-dit` existe déjà, sous la patinoire) ; sur la glace, le geste seul |
| `.gl-nom` (le nom sous le visage) | part ; le visage cerclé d'or suffit |
| `.cj-zone`, `caler` (la zone calée sur la patinoire), `.cj-invite`, `.cj-posees` | partent ; la carte choisie reste dans la main |
| `.cj-pied`, `.cj-eux` | la ligne de la glace |
| `.cj-jouer`, `.cj-pts` | les points sous la glace ; le bouton dans le bas |
| `.cj-saute`, `.cj-su`, `.cj-u` | une rangée sous la glace (`.u`) |
| `.cj-liens`, `.cj-detail`, `GESTES_DE_L_ARRET.plus` | « Paquet » dans le bas ; « Détail » part (la situation en haut, la colonne de gauche en grand) |
| `.live-glace.arret .gl-jeu` (la glace qui s'efface sous la zone) | part ; l'aperçu éteint seulement ce qui n'est pas visé |

**Ce qui part aussi, dans les trois** : `momentHtml` (réécrit), `retourHtml` (« Les deux cartes », sa feuille et sa minuterie `E.minuterie` de 3,2 s : la ligne de la glace dit les deux cartes à la reprise), `detailHtml` (ses faits deviennent l'aperçu de la ligne), `faceDeLOption` et `pastilleDePhase` (la phase passe sur la face), `GESTES_DE_L_ARRET.grand` au toucher (il reste au toucher long), `GESTES_DE_L_ARRET.choisir` dans son sens d'aujourd'hui (poser dans la zone) ; dans `brancherLaMain`, la zone (`zone`, `dessus`) et le double qui suit le doigt (`prendre`, `rendreLaCarte`, `.cj-fantome`) se ramènent à « lâchée sur la glace, elle joue ».

**Ce qui part selon le parti pris** :

- **A** : l'éventail `.cj-main` (`--l`, `--pas`, `--d`, la rotation) devient une rangée plate ; le nom qui rétrécit (`.cs-glace .carton-nom`, `--nom-l`, `--nom-max`, `style="--n:…"` dans `rectoDeJeu`) part pour une taille fixe qui va à la ligne ; `rectoDeJeu` reçoit l'effet, la cible et la durée sous la plaque.
- **B** : la même chose, plus : la carte de jeu se dessine couchée (une face 7:5 à côté de `rectoDeJeu`, sur le modèle de `carton-couchee`) ; la main passe dans une colonne à droite (`.cj-main` part) ; la fenêtre du recto devient le médaillon (`.carton-club`).
- **C** : l'éventail part ; la main dessine le verso (`tc-verso`, `tcv-corps`) avec les lignes de chiffres au lieu de la phrase (`texteHtml`) ; la page et ses onglets s'ajoutent ; la glace se couche au téléphone (`creerGlace({ debout })` couché sous 1000 px).

**Ce qui reste** : `cartesDeLArret` (les options regroupées par carte), le moteur de l'arrêt (`avancer`, `sauterAuMatch`, `prendre` et le budget), `grandHtml` (la carte en grand, au toucher long, recto verso), `mainHtml` (« Mon paquet »), les fiches des unités (`lignesHtml`, `ficheHtml`), le brassage, `bancHtml`, `lignesDeCartes` (le fil), les vraies cartes : leurs noms, leur niveau, leur genre, leur usage.

**Le test du zéro** : `momentHtml` se réécrit sans relire l'ancien ligne à ligne (la zone sur la glace n'a plus d'équivalent) ; c'est une refonte de l'écran de l'arrêt. Estimé : A retire environ 350 lignes et en ajoute 200 ; B et C en ajoutent 260 à 300 (la face neuve, la colonne ou les pages).

## 8. Les réglages

- La largeur de la carte : A 128 px (156 dès 1000 px), B la colonne (199 px à 390), C le tiers de la page (111 px à 390). Sous 120 px en A, le nom de 39 lettres passe à 4 lignes et pousse la fenêtre à 40 px.
- La taille du nom : 14 (A), 15 (B), 13 (C) ; sous 13 px, on retombe dans le reproche.
- La ligne de la glace : deux lignes réservées ; une troisième ferait sauter la glace d'un état à l'autre.
- Le passage au grand écran : 1000 px (le rail du site) ; l'écran court : sous 700 px de haut.

## 9. Les critères d'acceptation

- [ ] JP a choisi A, B, C ou un mélange — sur `docs/maquettes/v36-main-lisible.html`
- [ ] Aucun texte sous 12 px, aucun nom coupé, aucune cible sous 44 × 44 à 390 × 844, 360 × 640 et 1440 × 900 — `check_scene` (et le juge à écrire de l'arrêt, ci-dessous)
- [ ] Aucun texte par-dessus la glace à l'arrêt ni pendant le direct du match à cartes — à écrire : `check_arret` ouvre un arrêt et cherche un nœud de texte dans `.live-glace .gl-cadre`
- [ ] Lire puis jouer une carte tient en deux touchers, jusqu'à la reprise — à écrire dans `essai_run` (`BETA=1`, un arrêt compté au doigt)
- [ ] Ne rien jouer ne déplace aucun dé, choisir puis retirer non plus — `check_arret`, `check_pareil`
- [ ] Pas une couche de peinture : ce qui part est parti — `check_refonte docs/refonte-v36-main-lisible.md`
- [ ] À juger par JP à l'essai : la glace sans texte se lit-elle encore (qui tire, qui marque) avec la seule ligne dessous ?

## Les tranches

1. **La glace sans texte** (quel que soit le choix) : `.gl-verdict`, `.gl-mot`, `.gl-nom` partent pour la ligne `.gl-dit` ; le juge `check_arret` du texte sur la glace.
2. **La face** de la maquette choisie, et la main rangée en trois groupes, sa raison sur les éteintes.
3. **Les deux touchers** : choisir et l'aperçu sur la glace, jouer · mise en jeu ; « Au jeu » part ; `essai_run` compte deux touchers.
4. **Après l'arrêt** : les cartes jouées sous la ligne, l'anneau des durées ; `retourHtml` part.
5. **Le grand écran et l'écran court** : la colonne de gauche, la glace couchée s'il le faut ; `check_scene` aux trois tailles.

## Ma recommandation, et la question à JP

**Je recommande B, la carte couchée.** Mesurée, c'est elle qui se lit le mieux : le nom à 15 px sur deux lignes au plus (le pire nom du jeu compris), l'effet à 15 px sur une ligne, trois cartes entières à l'écran, et la plus grande glace debout au téléphone (163 × 383 contre 140 × 330 pour A). Elle reste une vraie carte de hockey : le carton couché existe déjà pour les joueurs. Elle coûte deux règles : le carton 5:7 des cartes de jeu et la main du bas. Si JP tient à ces deux règles, A les garde toutes, pour un nom à 14 px sur trois lignes et une carte entière de moins à l'écran. C compare tout d'un coup (six versos, leur coût et leur condition), mais c'est le texte le plus serré (12 à 13 px, jusqu'à quatre lignes de nom) et elle couche la glace au téléphone.

**La question à JP**, telle quelle :

> La main de l'arrêt, sur trois maquettes (docs/maquettes/v36-main-lisible.html). Aujourd'hui une carte fait 96 px, son nom 6 px, et lire puis jouer une carte prend 4 touchers ; dans les trois, c'est 2 touchers, rien d'écrit sur la glace, et « Au jeu » devient « Mise en jeu ». Laquelle ?
> 1. **B · La carte couchée** (recommandée) — en colonne au pouce à côté de la glace debout : nom 15 px, effet 15 px, 3 cartes entières, la plus grande glace. Coûte deux règles : le carton 5:7 et la main du bas.
> 2. **A · Le présentoir** — ton esquisse : la rangée qui glisse sous la glace, carte 5:7 de 128 px, nom 14 px, effet 13 px, 2 cartes entières et la 3e qui dépasse. Garde toutes les règles.
> 3. **C · Le verso, en page de classeur** — six versos d'un coup avec leur coût et leur condition, qu'on feuillette ; texte de 12 à 13 px, la glace couchée au téléphone.
> 4. **Un mélange** — dis lequel (par exemple la face de B dans la rangée de A).
