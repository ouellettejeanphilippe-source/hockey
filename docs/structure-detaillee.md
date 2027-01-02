# La structure du dépôt, fichier par fichier (version longue)

Refait le 31 octobre 2026 (version 2.9.2, moteur S136, cotes v30) ; les Actions et les listes de scripts revues le 11 novembre 2026, quand l'ancien Rogue est parti (V28, tranche 4, docs/refonte-v28-4.md). La version courte des modules `js/`, une ligne par fichier, est dans `docs/structure.md` et fait foi ; ce fichier détaille ce qu'elle ne fait que nommer : les Actions, les fichiers de la racine, les données, et **tous les scripts**, par famille.

## La racine et les Actions

```
.github/workflows/verifier.yml    Action « Vérifier » : à chaque PR, le commun et les juges de ce qu'elle touche ; chaque nuit,
                            tous, sur main (24 déc. 2026). Un travail par groupe ; `fusionner` fusionne la PR verte
scripts/lib/groupes.mjs     les juges, par groupe ; scripts/lib/terrains.mjs le tri d'un fichier par le graphe des import,
                            scripts/terrains.mjs ce qu'une branche fera passer, scripts/tout.mjs lance un groupe,
                            scripts/check_terrains.mjs juge le tri et verifier.yml
.github/workflows/build-data.yml  Action « Bâtir les données » : les shards depuis l'API LNH (modes bios, rerate,
                            seed, full) ; chaque lundi, la saison du calendrier, dès la mi-saison (--refresh-current)
index.html                  la page unique : l'en-tête du club, les sections (Bureau, Joueurs, Lignes, Ligue),
                            la roulette, le vestiaire, l'alignement, les modales ; le Rogue s'ouvre par-dessus,
                            en plein écran (#runModal, js/run-jeu.js)
style.css                   tous les styles, une seule feuille dans l'ordre des écrans (docs/refonte-ui.md), mobile
                            d'abord (390 px), le rail dès 1000 px
sw.js                       travailleur de service : la coquille hors ligne (FICHIERS), les
                            visages en cache ; les shards restent à IndexedDB ; VERSION = la version du jeu
site.webmanifest, favicon.svg, icon-180/192/512.png   installation et icônes
fonts/                      Barlow Condensed, Manrope, Noto Emoji (les émojis au trait) et les polices des séries
                            de cartes, toutes OFL (fonts/POLICES.txt), hébergées ici : aucune requête tierce
img/logos                   les écussons des 44 franchises (scripts/logos.mjs ; les disparues sont dessinées,
                            js/logos.js)
img/mugs                    les visages recadrés (scripts/portraits.mjs)
img/actions                 les photos de match recadrées en 5:7 (≈ 170 Mo), celles de la LNH, de Commons,
                            d'une saison, les couchées ; data/actions.json les liste
CLAUDE.md, AGENTS.md        les consignes des agents ; AGENTS.md renvoie à CLAUDE.md
README.md, ARCHITECTURE.md, MOTEUR.md, LIVRAISON.md, PLAN.md   voir docs/README.md
```

## Les modules `js/`

La liste, une ligne par module, est dans `docs/structure.md`. Quelques-uns méritent un mot de plus :

- `js/sim.js` — le plus gros : l'alignement (`SLOTS`, `autoRoster`, les positions multiples), les rôles et les badges (`rolesBruts`, `badgesDe`, `AFFINITES`), les familles (`famillesBrutes`, `PROFIL_FAMILLES` calé par check_familles), le moteur de match lancer par lancer (`playGame`, MOTEUR.md), la ligue au jour le jour (`creerLigue`, `jouerJusqua`, les décisions datées, `deDuJour`), les séries (`creerSeries`, `jouerMatchSeries`, la mort subite), les blessures, les moments (`MOMENTS_SI`, `momentsDuSoir`), le duel en trois périodes (`simulerGrosMatch`). Tout son hasard passe par `hasard()`. Il n'importe aucun module du Rogue : le banc posé pour le match, le duel et les histoires s'y greffent (js/greffes.js, `check_couches`).
- `js/run.js`, `js/run-scenes.js`, `js/run-jeu.js` — le Rogue, une saison dont tu es le DG (V30, docs/refonte-v30.md, docs/refonte-v30-2.md). Le cœur est pur, sans DOM ni stockage : ses réglages (l'objet `RUN`), le monde de toutes les années (`classerLesClubs`, `prixDe`), le repêchage de 23 dans des clubs faibles, la ligue de 32 sur la cédule du 82-0 et sur ses propres dés (rien de joué d'avance, rien à rejouer pour se relire), les quatre quarts et les trois objectifs du proprio, le soir, né au bureau depuis la V34 (ton gardien, l'affiche que tu poses, l'enjeu d'une élite, ta chance écrite une fois), les gros matchs en duel et leurs trois portes, les pochettes du bureau, le ballottage à la demande, l'histoire du jour, le bilan et le marché du quart, les vraies séries à seize. Les scènes sont des fonctions pures : le bureau en cinq onglets (Ce soir, qui est le match : docs/refonte-v34.md ; Alignement, Masse, Ligue, Mon club, en tableaux). La coquille garde la run (`cap82_run`) et joue les gestes.
- `js/ratings.js` — partagé par le build et le navigateur. L'étage 1 (`rateSkaters`, `rateGoalies`) lit les lignes de l'API ; l'étage 2 (`rerateShard` : `glaceInferee` pour le temps de glace d'avant 1997-98, `finalizeSeason` pour la valeur, le salaire, l'archétype et le contrat d'entrée, `zonesDuDeploiement` pour la zone) ne lit que le shard. Toucher une formule, c'est monter `RATINGS_VERSION`.
- `js/titre.js` — le premier fichier de la page (24 déc. 2026) : la palette, la synchro, la surveillance de la version et l'écran titre ; `js/game.js` se charge au premier bouton qui en a besoin, ou tout de suite quand une partie se reprend.
- `js/stockage.js` — `garderOuDire` : écrire une partie, ou dire une fois qu'elle ne se garde plus (le stockage plein ou fermé).
- `js/hors-reseau.js` — un mode ou le jeu qui n'est pas venu, faute de réseau : le mot, « Réessayer », « Menu », et la page rechargée quand le serveur répond.
- `js/game.js` — le contrôleur : l'état `G`, `render()`, le démarrage, la sauvegarde (`VERSION_MOTEUR`, qui monte quand un match ne se rejoue plus pareil), les sections, l'historique.
- `js/glace-rondelle.js` — Sur glace, la rondelle (24 déc. 2026), pur : ses images (la face, l'écusson qui tourne, la tranche) et ce qu'elle fait, lu de sa position (tourner, culbuter après un choc, flotter, filer) ; `check_arena_art`
- `js/glace-pantin.js` — Sur glace, les images entre les images (24 déc. 2026), pur : des rangées des planches (js/foulees.js, js/gestes-glace.js, js/arena-props.js), des images neuves au pixel, sans mélange — la foulée de six images à douze (seize temps), la jambe qui manquait de face et de dos, le souffle, la tête vers la rondelle, les petits pas du gardien, les quatre temps de l'arbitre ; `check_pantin`.
- `js/glace-maniement.js` — Sur glace, à l'écran seulement (24 déc. 2026), pur, partagé par Lisse et Pixels : `maniement` (de combien la lame et la rondelle dessinées du porteur s'écartent de celles du moteur ; zéro dès qu'il tire, feinte ou protège) et `couler` (la penche d'un virage, d'un tir, d'une passe y va en quelques images). `scripts/sprites/lisse/officiels.mjs` — le gardien et l'arbitre en volumes, leurs gestes ; `rendu.mjs` les met dans `data/glace-lisse.bin`.
- `js/glace-gestes.js` — Sur glace, à l'écran seulement (24 déc. 2026), pur, partagé par Lisse et Pixels : `PLUS` (les temps de chaque geste, la planche qu'il plie en Pixels), `gesteDePlus`, `gesteAuRepos` et `gesteDuGardien` (quand il se joue), `imageDePlus` (son image lisse), `planchePliee` (sa pose en Pixels).
- `js/glace-allures.js` — Sur glace, à l'écran seulement (25 déc. 2026) : `alluresDuClub` (le numéro et l'allure de chacun pour une saison), `casqueEn` (qui joue tête nue avant 1979-80) ; data/numeros.json vient des feuilles de match de la LNH (`scripts/numeros.mjs`, à la main, une demi-heure), data/allures.json des pixels des portraits (`scripts/allures.mjs`, à la main, une minute ; `--planche` pour les voir côte à côte)
- `js/glace-lumiere.js` — Sur glace, l'image (24 déc. 2026), pur : `eclairer` (les plafonniers et l'ombre vers la bande, sur la surface), `tracer` (ce que les lames marquent), `ebranlement` (la caméra poussée du côté du coup).
- `js/glace-doigt.js` — Sur glace, au doigt (24 déc. 2026), pur : `suivreLePouce` (le centre du bâton se fait tirer par le pouce), `viser` (la course du doigt s'il file, sinon le bâton), `feinteDuDoigt` (le deuxième doigt glissé en travers).
- `js/glace-manette.js` — Sur glace, la manette (29 déc. 2026), pur : `course` (la course utile d'un bâton usé), `bougerLeDroit` (le bâton droit : arme, tir, feinte, pousse), `mainsDuDroit` (la rondelle le suit), `nommer` (les boutons de PlayStation et de Nintendo).
- `js/glace-analyse.js` — Sur glace, l'analyse de l'entracte (25 déc. 2026), pure et sans dé : `sujet` (« Les Oilers », « L'Avalanche », « Le Wild » et l'accord du verbe), `analyser` (le pointage, les tirs, puis ce qui pèse le plus).
- `js/glace-diffusion.js` — Sur glace, le conducteur de la diffusion (29 déc. 2026), pur et sans dé : `avantMatch`, `entrePeriodes`, `apresMatch` (des plans), `choisirHistoire` et `retenir` (la variété d'un match à l'autre), `noterLeTir` (d'où part chaque tir au but, le chemin d'un but) ; `check_diffusion`.
- `js/glace-segments.js` — Sur glace, le dessin des plans de la diffusion (29 déc. 2026), pur, dans l'habillage de la télé : `segment` (un plan au HTML), `emission` (la régie d'un rideau : les points, le bouton), `toutesLesStats` ; `check_diffusion`, `check_tele`.
- `js/glace-scene.js` — Sur glace, l'aréna en relief (25 déc. 2026) : `sceneOfferte` (WebGL 2 ou rien), `ouvrirLaScene(cv, glace, clubs)` → `peindre(C, taille)`, une caméra de `enRelief` (js/glace-camera.js) ; plus petite sur un appareil qui peine
- `js/glace-officiels.js` — Sur glace, les officiels (25 déc. 2026), pur : `lesOfficiels(annee)` (un arbitre, deux depuis 1999-2000, deux juges de lignes), `menerLesOfficiels` (un pas ; rend le juge qui porte la rondelle), `rendreLesOfficiels` (à leur place d'un coup) ; `check_officiels`.
- `js/glace-angles.js` — Sur glace, les angles d'une reprise (25 déc. 2026), pur : `anglesDuBut` (derrière le filet, le plafond), `angleDEnBas` (sur la glace), `anglesDeLArret` (le point de la mise en jeu, pendant une stat), `dessinerLeFilet` (le filet en perspective) ; `check_tele`.
- `js/glace-arene.js` — Sur glace, l'aréna vue d'une caméra en perspective (25 déc. 2026), pure : `viser`, `plan` (le plan large), `surLePlan` (un point de la glace à l'image), `peindreLePlan` (la glace du match, la bande, les gradins, le plafond), `visages` ; peinte dans `js/glace-arene-fil.js`.
- `js/glace-foule.js` — Sur glace, la foule (22 déc. 2026), pur : qui est assis où (80 % aux locaux, une poche de visiteurs), la pose de chaque moment, la peinture d'avance, les flashs des photos ; `check_foule`.
- `js/glace-passifs.js` — Sur glace, le passif du Rogue (1er janv. 2027) : quand son moment vient, ce qu'il change pendant vingt secondes, et l'anneau qui le montre (`passifAllume`)
- `js/glace-traits.js` — Sur glace, ce que font les traits du Rogue (28 déc. 2026) : les badges et les réputations de la carte, ce que chacun change aux paramètres du patineur ou du gardien.
- `js/physique.js` — Sur glace, la physique et les règles (31 oct. 2026) : un pas fixe de 1/120 s, des mètres et des kilogrammes, un hasard semé ; la rondelle, la bande et ses coins, les poteaux et la maille, le patineur (poussée, frein, adhérence des lames, dérive, les jambes), la lame, la passe à un coéquipier, le tir chargé et le tir sur réception, le harpon, la mise en échec chronométrée et ses punitions, les gardiens à 60 ms de retard qui suivent en filtre ; le match (`nouveauMatch`) : les trios et les paires qui changent, la mise en jeu, le hors-jeu, le dégagement refusé, la punition et l'avantage numérique, l'horloge, la prolongation à trois, les tirs de barrage ; les vrais joueurs en paramètres (`parametresDuPatineur`, `parametresDuGardien`) ; `reglesDeLaGlace()` écrit chaque chiffre — `scripts/check_physique.mjs`. `js/glace-ia.js` joue les neuf autres (`decisionIA`, pure, reçue par le match). L'écran est `js/sur-glace.js` : l'affiche de deux clubs, un canevas vu de haut, la caméra sur la rondelle, le radar, les jetons à la vraie face, le tableau, la manette, le clavier et le doigt, les sons, la fin du match ; un lien du menu, comme l'exhibition.
- `js/cotes-sur-100.js` - les cotes sur 100 de Sur glace (19 déc. 2026) : `lireLeJoueur` (ce que le moteur reçoit d'un vrai joueur), `joueurSur100`, `alignementDeGlace`, `lireLAlignement`, `brutesDuClub`, `ecartsDuClub`, `clubSur100`, `CALIBRE` (mesuré sur les 55 saisons).
- `js/formation.js` — la formation (16 déc. 2026) : `FORMATIONS` (deux tables de rondelles de référence, triangulées), `postesDe`, `partager`, `cellules`, `lignes`, `proprietaire` ; en unités de zone, pour que Sur table puisse la lire à son tour.

## Les scripts, par famille

### Bâtir les données

```
scripts/build_shards.py     aspire l'API LNH, écrit data/seasons/<saison>.json, data/index.json et data/seed.json ;
                            --rerate = l'étage 2 sans API (puis index et seed) ; --bios-only = dates de
                            naissance, tailles et poids ; --gestes-only = tirs bloqués, vols, revirements,
                            punitions tirées, type de tir (2005-06+) ;
                            --refresh-current = la saison du calendrier, dès la mi-saison ; --seed-only = le filet
scripts/rate.mjs            pont Node vers js/ratings.js (étage 1 + 2) pour une saison
scripts/rerate.mjs          l'étage 2 sur les shards existants : le temps de glace inféré, la valeur, les salaires
                            réels, les contrats d'entrée, les zones
scripts/build_salaries.py   assemble data/salaries/<saison>.json depuis data/salaries/sources/
scripts/fetch_markerzone.py dépose les salaires publiés par MarkerZone (1989-90+) dans sources/ ; manuel, jamais dans l'Action
scripts/build_lancers.mjs   régénère SEASON_LANCERS de js/ratings.js depuis les shards (les constantes d'époque)
scripts/build_histoires.mjs ce qui sort du lot chez un joueur sur une saison, compté sur tous les buts de la LNH depuis 1970-71 → data/histoires.json (CACHE)
scripts/recrues.mjs         la vraie saison recrue de chaque joueur → data/recrues.json
scripts/coachs.mjs          les vrais coachs, saison par saison → data/coachs.json (V21)
scripts/logos.mjs           les écussons, chez nous (img/logos)
scripts/faces.py            les visages détourés (img/faces, data/faces.json), à la main
scripts/fiches.mjs          la vraie fiche de chaque club, saison par saison (data/fiches.json), API de la LNH
scripts/portraits.mjs       les portraits, téléchargés et recadrés (img/mugs ; js/recadrage.js)
scripts/actions.mjs         les photos d'action de la LNH, recadrées en 5:7 (img/actions ; js/recadrage-action.js)
scripts/actions_commons.mjs les photos libres de Commons et d'Openverse, créditées au dos
scripts/actions_saisons.mjs une photo par saison ({id}-{saison}.webp)
scripts/actions_couchees.mjs les photos couchées, pour les cartes horizontales
scripts/actions_clubs.mjs   le club de la photo générale : la photo seulement quand le club concorde
scripts/actions_clubs.oeil.json, actions_saisons.oeil.json   ce que l'œil a lu sur les planches de photos (le club
                            que le chandail montre, les photos gardées), relu par les deux scripts du même nom
scripts/visages_actions.py  la face dans le cadre : trouve le visage une fois, à la fabrication (YuNet)
scripts/emojis.mjs          les émojis au trait : refait la police des émojis du jeu (scripts/lib/emojis.mjs)
scripts/planche_cartes.mjs  les planches des cartes : toutes les séries, toutes les parallèles, côte à côte
scripts/sprites/            Sur glace : rendu.mjs réécrit js/sprites.js (un joueur en volumes, posé image par image),
                            apercu.mjs en fait la planche en image ; GUIDE.md et RECHERCHE.md l'expliquent
```

### Calibrer (à la main ; chacun imprime ce qu'il faut recopier)

```
scripts/inferer_glace.mjs   le temps de glace inféré d'avant 1997-98 : ajuste sur 2010-2025, éprouve en retenue
                            sur 1997-2005, juge les coefficients du jeu (GLACE_INFEREE, js/ratings.js)
scripts/inferer_gestes.mjs  les mises en échec, les tirs bloqués et les punitions tirées estimés en écart réduit
                            (GESTES_ESTIMES, js/sim.js) : ajuste sur 2015-2025, éprouve en retenue sur 2005-2012
scripts/badges_calibre.mjs  les seuils des paliers de badge et le badge moyen de la ligue
scripts/roles_calibre.mjs   le décalage de chaque rôle (DECALAGE_ROLES, js/sim.js)
scripts/roles_ref.mjs       la référence des rôles par saison et par groupe (js/roles_ref.js)
scripts/calibrate_sim.mjs   le tableau de calibration : de vrais joueurs d'une même cote
scripts/check_lancers.mjs   les deux constantes d'époque du moteur (MOTEUR.md)
scripts/check_neutre.mjs    de quoi est faite l'équipe moyenne, une fois alignée (REF, js/sim.js)
scripts/check_monotonie.mjs améliorer son équipe la rend-elle meilleure ? (vraies équipes)
scripts/check_plafond.mjs   le plafond du jeu en victoires et en Coupes
scripts/check_tireurs.mjs   les alignements que la valeur ne voit pas, et le vrai plafond du jeu
scripts/check_builds.mjs    combien de façons de bâtir mènent quelque part
scripts/check_suppression.mjs la défensive de l'alignement : volume ou qualité ? (MOTEUR.md, étape 3)
scripts/check_pm.mjs        le +/- va-t-il à ceux qui étaient sur la glace ?
scripts/mock_moteur.mjs     maquette du moteur par événements (MOTEUR.md, étape 2)
scripts/mock_prod_sim.mjs   maquette : la simulation par production réelle contre celle par sous-cotes
scripts/mock_zones.mjs      le malus de zone ferme-t-il l'empilement ?
scripts/sonde_aptitudes.mjs l'échelle des profils sur 330 vraies équipes
scripts/sonde_gros_matchs.mjs combien de gros matchs par saison
```

### Vérifier (chacun passe par verdict.mjs et pose le code de sortie)

Dans les groupes `commun` et `glace` (la liste complète : `GROUPES`, scripts/lib/groupes.mjs) :

```
check_glace             la position d'un tir lue de la feuille, le danger, les icônes du tireur
check_physique          Sur glace : la rondelle, la bande, le patineur, la lame, le filet, le gardien, le choc, la graine ; le match de l'IA, les règles sur des scènes
essai_glace_doigt       Sur glace au téléphone (Chromium, 390 × 844) : chaque toucher court, aux boutons et à une main, fait son geste ou son refus se sent
essai_glace_manette     Sur glace à la manette simulée : les menus, les boutons, le bâton droit, débranchée, au téléphone
sons_glace.py           Sur glace : monte sons/*.mp3 à partir d'enregistrements CC0 (sons/SOURCES.txt)
sons_orgue.py           Sur glace : écrit et joue les airs d'orgue, sons/orgue.mp3 (numpy, aucun enregistrement)
check_orgue             Sur glace : les airs de l'organiste tiennent dans leur fichier, aucun ne revient deux fois de suite
essai_sons_glace        Sur glace : chaque son rendu hors ligne s'entend au téléphone (au-dessus de 300 Hz)
check_glace_sauvegarde  Sur glace : un match gardé au sifflet et relu finit au bit près comme l'original ; le stockage de l'écran (cap82_glace_match)
check_formation         La formation (js/formation.js) : la table rend ses postes, le miroir, rien ne saute à la bleue, le partage des postes, les zones ; puis des matchs de l'IA : l'ailier de son côté, les couloirs tenus, pas d'amas (96 matchs, ≈ 6 min, FORMATION_MATCHS)
check_fiche             Sur glace, une cote affichée est jouée : chaque ligne de la fiche du joueur fait bouger les paramètres qu'elle annonce, le moteur les lit, rien de ce qu'il lit n'est caché
check_effectifs         Sur glace, l'alignement d'un vrai match : 4 trios, 3 paires, l'auxiliaire, les unités sur la glace en avantage et en désavantage, la relève de l'IA, le temps de glace du 4e trio et de la 3e paire
check_cotes100          Les cotes sur 100 de Sur glace : le calibrage remesuré sur les 55 saisons, les bornes, la monotonie, les Oilers de 1984-85 et le Canadien de 1976-77 en tête de leur saison, la source du PP
check_prolongation      la prolongation, les tirs de barrage, la mort subite
check_cotes             les cotes sur 20 : tranches, cloche, six axes, trois pour un gardien
check_incidents         les incidents liés à des joueurs
check_lisibilite        le décor calme, les cartes belles
check_lexique           un mot par idée, une icône par sens
check_verite            la vérité des chiffres : un tirage pur lit la graine par entierDeGraine
check_emojis            les émojis au trait
check_speciales         les unités spéciales (AN 1-2, DN 1-2), que le moteur range
check_fils              les fils de la saison citent des feuilles réelles
check_histoires         les histoires (V25 C1) : la banque, la réplique qui nomme, le tirage pur, chacune s'ouvre
check_mots              les mots d'une réponse disent ses lignes
check_au_mieux          « Aligner au mieux » fait ce qu'il dit
check_identite          l'identité de départ
check_atelier           les retouches et les variantes
check_pronostic         le pronostic ne touche à rien : la chance d'un soir isolé (chanceDUnSoir, js/pronostic.js)
check_totaux            les totaux du soir : l'écran annonce ce que le moteur applique
check_profil            le profil de style
check_sauvegardes       le fichier transférable, les vieilles parties, l'ancien Rogue soldé une seule fois
check_synchro           la sauvegarde d'un appareil à l'autre sans navigateur (25 nov. 2026 ; 3 déc. : le lien qui branche un autre appareil et son code QR, js/qr.js) : deux stockages, un faux GitHub — qui gagne, le Gist secret sans le jeton, un appareil vierge qui reçoit, le conflit qu'on tranche, le réseau qui tombe, un jeton refusé, une version plus récente, un stockage plein
check_garde             la sauvegarde protégée sans navigateur (19 déc. 2026, js/garde.js) : quand la consigne d'installation se montre, le stockage persistant demandé une fois
check_choix             tous les choix en sont
check_vie               le joueur du fait
check_blessures         les blessures du moteur : le remplaçant de la ligue, le nombre de blessés de la vraie LNH, la robustesse qui blesse
check_impact            la base de la ligue et le témoin à zéro ; COMPLET=1 le tableau de chaque choix
check_causes            ce qui a fait le match
check_positions         les positions multiples réelles
check_empreinte         l'empreinte du moteur (scripts/empreinte.json ; EMPREINTE=ecrire la range)
check_familles          le calage du profil en quatre familles (PROFIL_FAMILLES, js/sim.js)
check_gestes            les gestes dans la feuille : les blocs, les punitions tirées, les départs de qualité, le compte
check_css               une définition par composant
check_maj               la mise à jour de la version Web : la version qui tourne est celle de sw.js, la prendre ne touche pas au stockage
poser_version            le numéro de version posé dans main à la fusion d'une PR, par le travail `fusionner` ; jugé par check_version_pr
check_couches           les couches du moteur (V25 A1) : js/sim.js n'importe aucun module du Rogue, js/greffes.js pose chaque crochet que le moteur lit
check_elites            les règles des élites, sans jouer un match : la récompense et ses bornes, ce qu'une élite perdue coûte, un style par club
check_neuf              aucun module js/run* ne s'appuie sur un nom de « Ce qui part » des devis V28, V30 et V34, aucune ligue en coulisse, le cœur sans DOM ni stockage
check_meta              la méta du Rogue sans navigateur (V28, tranche 5) : les philosophies et leurs prix, la case « Nouveau » du loto, ton club, le prestige et ses exploits, les exigences et les règles qu'une run porte, le solde des déblocages d'avant, la même run le méta vide ou plein ; quatre secondes
check_run               les invariants de la saison du Rogue, jouée deux fois par le robot bâtisseur (la seconde gardée puis relue) : le repêchage, la ligue en équilibre, rien de joué d'avance, les objectifs recomptés, les cœurs, les affiches, les portes, le plafond, le filet, les séries à seize, les médailles, la même graine la même run ; une vingtaine de secondes
```

Les autres juges du CI, par groupe : `GROUPES`, scripts/lib/groupes.mjs.

Le Rogue, la saison de la V30, dans les groupes `rogue` ; les règles qu'ils prouvent : `.claude/rules/rogue.md`, leurs variables : `.claude/rules/tests.md` :

```
mesure_run              la saison du Rogue mesurée sur ses robots (« premier », le chiffre, le malin qui bâtit son banc et choisit son gardien, son témoin qui ne lit pas son banc, le distrait qui oublie son gardien ; lib/run_robot.mjs) : la Coupe 4 à 12 fois sur 64, bâtir paie, un bon DG garde ses cœurs, aucune marche d'office ; `REGLAGES`, `SEUILS`, `CRANS` ; au CI à 64 graines, à la main à 256
mesure_deck             les quatre idées du deck se valent-elles, et chacune avec sa couleur ou une autre (CARTES, GRAINES, SOIRS, FOIS) ; à la main
mesure_passifs          ce que valent les passifs des joueurs au match à cartes, avec et sans, puis effet par effet, en paires (GRAINES, SOIRS, FOIS, EFFET) ; à la main
mesure_passifs_table    ce que changent les passifs Sur table, avec et sans, en paires (MATCHS, COMPLET) ; à la main
mesure_types_trios      ce que vaut chaque type de trio, Sur table et Sur glace, contre un club sans type (MODE, MATCHS, DEBUT, TYPES) ; à la main
mesure_passifs_glace    ce que changent les passifs Sur glace, avec et sans, l'IA contre l'IA (MATCHS, PERIODE, DEBUT) ; à la main
mesure_situations       ce que vaut une carte du match à sa situation, contre cette situation vide, même graine, en buts attendus (CARTES, GRAINES, SOIRS, FOIS) ; à la main
mesure_carriere         une carrière du Rogue de bout en bout (V33) : le malin joue quinze runs de suite sur un faux stockage, achète au Club entre deux runs, remplit ses cases, verrouille, choisit son entraîneur et sa pièce, refait le tirage ; `CARRIERES`, `RUNS`, `ORDRE` ; à la main, une dizaine de minutes
check_pouvoirs          le banc qui compte (V29, tranche 1 ; js/pieces.js) : les tables, le compte pur (un badge à son palier, le second à moitié, la marche à son seuil, la borne d'un canal, le banc plein, leur banc en séries), les vrais entraîneurs, puis chaque pièce en paires contre un banc vide (rien sous son premier seuil, notée aux trois périodes à chaque marche, vue du bon côté de la feuille) ; une minute (N, PIECES) ; MESURE=0 N=20 en CI, sans les chiffres de valeur
check_gros              les gros matchs : au 82-0, trois périodes vues, sans choix ; en séries d'une run, leur banc commence à la troisième ronde (0, 0, 1 puis 1 pièce), ses pièces sont notées à la feuille et il te coûte des buts ; en CI (LIGUES)
check_moments_si        les moments (MOMENTS_SI, js/sim.js) : un effet d'un moment ne joue que son soir, rien ne se lit d'avance, chaque moment arrive dans des saisons du robot malin ; une demi-minute
check_duel              le duel sans plan (V29, tranche 1 bis) : trois périodes et leur intention, aucun plan, la dominante du rival devant, chaque intention dite en vraies stats (`leurJeuEnStats`), deux clubs égaux entre 40 et 55 % ; une demi-minute, au CI (juges-lents)
check_effets            chaque effet d'une réponse d'histoire, en paires : il se voit dans la feuille d'un soir où il joue, sa force bornée par son niveau ; une minute et demie à quatre fils (N, IDS, DETAIL=1) ; rouge au 19 déc. (six réponses ne se voient pas)
check_packs             les deux pochettes du bureau selon le niveau des joueurs : pures, aux taux de leur métal, l'Époque un Pilier ou mieux de sa décennie et de son poste, la brillante à la vedette ; une seconde et demie, dans tout.mjs (PACKS)
```

À lancer à part (trop lents pour `tout.mjs`, ou à la main) ; le temps et le verdict de chacun au 19 déc. 2026 sont dans
`.claude/rules/tests.md`, « Les juges à la main » :

```
Dans tout.mjs depuis l'audit du 19 déc. : check_cible, check_series_pas, check_banque (réparé).
Au CI (travail juges-lents) : check_duel, check_suivis, check_chiffres, check_retours, check_jambes.
Verts, à la main : mesure_controles (Sur glace : le même joueur simulé, scripts/lib/mains_glace.mjs, joue aux deux doigts, à une main, aux boutons, à la manette et au clavier ; MATCHS), check_possession (Sur glace ; GLACE_MATCHS), mesure_strategies (Sur glace : ce que chaque stratégie change, IA contre IA ; GLACE_MATCHS), mesure_decisions (Sur glace : les tirs forcés et les chances gardées par le porteur de l'IA ; MATCHS), mesure_appui (Sur glace : les coéquipiers libres près du porteur que la main tient ; MATCHS), mesure_echecs (Sur glace : ce que renverse et ce que vole une mise en échec ; MATCHS, DEPART, REGLAGE), mesure_attaque (Sur glace : ce que l'ordinateur tente chez l'autre et combien ses suites varient ; MATCHS, DEPART), mesure_lecture (Sur glace : le temps de lecture à la réception, avant/après ; GLACE_MATCHS), mesure_effectifs (Sur glace : l'alignement d'un vrai match contre l'ancien ; SAISONS_TIREES), mesure_ov_glace (Sur glace : ce que l'OV d'un club doit peser, 33 paires ; MATCHS, PARTIE), check_pareil, mesure_carriere.
Rouges, à trancher par JP : check_situations (réparé, il redémarre ; la case vide et la force du club),
check_force (LIGUES), check_monotonie (ESSAIS), check_affinite, check_robot (SAISONS, FILS), check_gardiens, check_effets
(N, IDS, DETAIL=1). Rouge exprès : check_suppression (la défensive par joueur ne tient pas).
check_refonte : un gros changement se mesure à ce qui part (le diff de la branche contre main ; à la main, avant la PR
d'une refonte).
```

### Dans Chromium (Playwright ; l'adresse du jeu en argument)

```
scripts/smoke.mjs           le test de fumée à 390 px (.claude/rules/tests.md) ; en CI
scripts/smoke_table.mjs     le même en mode Sur table : le tournoi, le plateau joué geste par geste, le bilan ; en CI
scripts/check_hauteur.mjs   un choix tient en un écran (V25 B2, 6 nov. 2026) : ton identité au repêchage, trois cartes de jeu de front à 390 × 844, chaque nom lisible, la carte retournée qui se rapproche ; une capture ; en CI
scripts/check_scene.mjs     71 scènes du Rogue ouvertes à 390 × 844 de vraies sauvegardes de robot, le soir à sept autres tailles : la scène ne défile jamais, seul le cadre d'un tableau défile, le classement à trente-deux, le HUD au même pixel, les cibles de 44, aucun bloc sous les onglets ; Ce soir (V34) : ce qui tient sans défiler, le pli, ta chance à un seul endroit, les pochettes, leur alignement au complet, des matins fabriqués (une et deux nouvelles, cinq blessés)
scripts/essai_run.mjs       une saison du Rogue au doigt, le hasard semé (GRAINE) : le repêchage et le premier quart d'une page vide, la fin et les séries d'une sauvegarde de robot ; trois touchers par soir ordinaire, comptés au direct (quatre le premier soir d'un quart et un soir de trou), le soir qui porte ses gestes, le pointage vu est celui que la run garde, quitter et rouvrir
scripts/essai_un_rogue.mjs  un seul Rogue au menu : « Commencer » ouvre la run à cartes, « Finir ton ancienne run » seulement s'il en reste une sans cartes
scripts/check_pareil.mjs    à la main, comme check_refonte : à graine égale, les robots jouent la même saison dans l'arbre de travail et à origin/main (une refonte de l'écran ne déplace aucun dé ; V34)
scripts/essai_synchro.mjs   la sauvegarde d'un appareil à l'autre au doigt (25 nov. 2026) : un téléphone et un ordinateur dans Chromium, un faux GitHub tenu par le script — la fenêtre du jeton, la sauvegarde créée, reçue à l'ouverture, le conflit montré au menu, l'envoi quand la page se cache, débrancher
scripts/essai_exhibition.mjs l'exhibition et le « au hasard »
scripts/essai_poids.mjs     le poids du premier écran, processeur ×4
scripts/mesure_defilement.mjs le défilement du vestiaire, mesuré (S77) : il ne juge rien
```

### `scripts/lib/`

```
verdict.mjs (à la racine de scripts/)   le juge partagé : exiger, borne, monte, informer, verdict()
lib/mort.mjs                la mesure du code mort (check_mort) : déclarations, exports, imports, classes CSS
lib/chaines.mjs             les chaînes d'un module sans ses commentaires (un lecteur à états)
lib/css.mjs                 un lecteur de feuille de style minimal (check_css)
lib/gros.mjs                le hook UserPromptSubmit (.claude/settings.json) : quand la demande de JP porte les mots d'un gros changement (refonte, de zéro, au complet, pas juste la peinture…), il écrit la marche à suivre dans le contexte de la session (/refonte, le devis, check_refonte)
lib/cibles.mjs              les cibles de 44 px (smoke, check_scene)
lib/emojis.mjs              les émojis du jeu et les polices qui les rendent au trait
lib/run_robot.mjs           les cinq robots de la saison du Rogue (« premier », le chiffre, le malin, son témoin, le distrait), qui jouent par les fonctions de js/run.js : le repêchage, les affiches, le gardien, les portes, les pochettes, le marché
lib/shards.mjs              les saisons de l'index et leurs shards, lus une fois, pour les robots (`SAISONS`, `shard`, `generateur` ; sorti du robot de l'ancienne run, parti à la V28, tranche 4)
lib/devis.mjs               lire un devis : la partie sous un titre, ses noms en code (check_refonte, check_neuf)
lib/temoins.mjs             des effets témoins pour les juges, au chiffre connu
lib/vestiaires.mjs          les vestiaires que les scripts d'analyse se partagent (equipeReelle)
```

## Les données

```
data/seasons/<saison>.json  un shard par saison : season, minGP, v (RATINGS_VERSION), an (les unités spéciales
                            par club depuis 1977-78), players (une entrée par joueur et par club ; les colonnes de
                            l'API, le coffre o d r c sp v, le salaire, l'archétype ak, les zones lz et zd, le
                            temps de glace toi — inféré avant 1997-98, marqué toiE —, et depuis 2005-06 les
                            mises en échec ht, blocs bl, vols tk, revirements gv, depuis 2009-10 les punitions
                            tirées pd, depuis 2009-10 le type de tir ts)
data/index.json             les saisons au jeu (la saison en cours dès la mi-saison, nommée par `enCours`) et les 44 équipes
data/seed.json              le filet hors ligne : dix saisons
data/salaries/<saison>.json salaires réels publiés (playerId → $ de l'époque), facultatif ; sources/ et README.md
data/trophees.js            Selke, Norris, Vezina, Conn Smythe — gagnants et finalistes (les traits)
data/reputations.js         les réputations curées
data/mitaines.js           les gardiens qui attrapent de la droite, d'après la LNH (scripts/mitaines.mjs)
data/portraits.json, data/actions.json   ce que img/mugs et img/actions contiennent
data/histoires.json         les tendances des joueurs, saison par saison : nom, moment, fait (le passif du Rogue)
data/recrues.json           la vraie saison recrue de chaque joueur
data/coachs.json            les vrais coachs, saison par saison (V21)
```
