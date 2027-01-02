# La structure du dépôt, une ligne par fichier

La version courte, sortie de `CLAUDE.md` le 2 novembre 2026 ; la version longue est dans `structure-detaillee.md`. Un fichier neuf y prend sa ligne.

```
index.html            la page unique : l'en-tête du club, les sections, roulette, vestiaire, alignement, modales
style.css             tous les styles, une seule feuille écrite dans l'ordre des écrans (docs/refonte-ui.md), mobile d'abord (390 px), le rail dès 1000 px
sw.js                 travailleur de service : la coquille hors ligne (FICHIERS), les visages en cache
site.webmanifest, favicon.svg, icon-*.png   installation et icônes
fonts/                Barlow Condensed, Manrope, Noto Emoji et les polices des séries de cartes (OFL, fonts/POLICES.txt), hébergées ici
data/                 shards par saison (seasons/), index, seed, portraits.json, salaires, trophées, réputations
img/logos, img/mugs   écussons des 44 franchises, un par époque, et visages recadrés (scripts/logos.mjs, scripts/portraits.mjs)
img/actions           photos de match recadrées en 5:7, la face au centre (≈ 170 Mo, versionnées depuis oct. 2026 ; scripts/actions.mjs refait celles de la LNH, scripts/actions_commons.mjs les photos libres de Commons et d'Openverse, créditées au dos, scripts/actions_saisons.mjs une photo par saison, {id}-{saison}.webp ; scripts/actions_couchees.mjs les photos couchées, de la LNH comme de Commons, couchees/{clé}.webp, pour les cartes horizontales ; data/actions.json les liste)

js/titre.js           le premier fichier de la page : l'écran titre et la synchro, sans le jeu ; js/game.js se charge au premier bouton qui en a besoin
js/stockage.js        une partie qui ne se garde plus (le stockage plein) : le mot, une fois
js/hors-reseau.js     un mode qui n'est pas venu, faute de réseau : le mot, « Réessayer » et « Menu »
js/game.js            le contrôleur : l'état G, render(), le démarrage (l'ancien Rogue soldé au passage), la sauvegarde, les sections et l'en-tête, l'historique, les blessés du jour (`blessesAuJour`)
js/repechage.js       la roulette, le vestiaire et le loto, la signature, la barre du plafond, le bassin de cartes
js/joueurs.js         l'onglet Joueurs : l'effectif en tableau triable (jambes, saison à ce jour ou vraie saison, salaire), les blessés marqués 🩹
js/alignement.js      les cases, les trios et les paires, leur affinité, le filet du soir, le résumé d'équipe
js/fiche.js           la fiche d'un joueur : recto verso, ses rôles, l'impact, le profil mesuré
js/banc.js            la saison du 82-0 : la ligue se crée, joue ses 82 matchs d'un coup, le bilan se compose ; une partie reprise se rejoue de sa graine (le jour à jour est parti avec l'ancien Rogue)
js/partie.js          l'écran « Nouvelle partie » du 82-0 et de Sur table (le brouillon, ses lignes, le départ)
js/run.js             le Rogue, la saison de la V30, son cœur pur : l'état, les pièces du départ, le repêchage de 23 (`vestiaireDuRepechage`, `repecher`), la ligue de 32 sur ses propres dés (`jouerLaLigueJusqua`, `classement`), le quart et les objectifs du proprio, le soir (la feuille, l'affiche posée, le gardien, `jouerLeMatch`, `conclure`), les portes et leur relance payée, le plafond, ton banc compté, les pochettes, le ballottage, l'histoire du jour, le bilan, le marché du quart, les vraies séries, la caisse de fin en médailles ; joué tel quel par les robots ; la feuille de match de chaque match joué (`archiver`, `R.archives`, `R.cles`) et le match passé qu'on rouvre (`matchPasse`), le journal relu d'elles
js/run-scenes.js      les scènes du Rogue, des fonctions pures (S, V) → HTML, en fluide depuis la V31 (l'en-tête, le milieu, le bas, les onglets ; `milieu`, `boite`, `colonne`, `cote` ; les scènes pas encore refaites sur un plan de 390 × 844) : le départ, le repêchage, le bureau et ses cinq onglets (`sceneBureau`) — Ce soir, l'accueil qui est le match depuis la V34 (`pageCeSoir` : le proprio, ta chance, les nouvelles, le filet, le geste, « Les deux clubs », la vue du quart), puis quatre onglets en tableaux —, le résultat (le sommaire du match en trois vues), les portes, le bilan, le marché, les séries, la fin ; et celles d'entre deux runs : le Club (Variété, Ton club, Album, Palmarès), le solde ; un match passé rouvert (`sceneMatchVu`)
js/run-jeu.js         la coquille du Rogue : #runModal, l'échelle, la sauvegarde cap82_run, les gestes, le cadre d'un tableau qui garde sa place, ta chance comptée une fois par soir (`compterLaChance`), le match joué puis suivi au direct (js/direct.js) ; le départ (le loto, le cran), le Club et le solde, sans run en cours
js/modes-table.js     le tournoi Sur table, ses règles, son bilan, le match d'exhibition au plateau
js/charge-table.js    charge le mode Sur table à la demande (table, tournoi, plateau) : MT.nom, chargerTable()
js/sim.js             l'alignement, le moteur de match, la ligue au jour le jour, les séries ; tout son hasard passe par hasard() ; il n'importe aucun module du Rogue
js/greffes.js         les greffes du Rogue sur le moteur (V25) : le coach, son banc de cinq pièces qui comptent (V29 : posé une fois par match), leur banc en séries, le duel en trois périodes, la porte des histoires (`appliquerChoix`) et leurs promesses (`promettre`, `verdictsDuMatin`) — branchées par `brancherGreffes`
js/ratings.js         les cotes (partagé navigateur + build) : sous-cotes, valeur, salaire, rôles, zones
js/data.js            le chargeur trois niveaux (shard, API, seed) et le cache IndexedDB
js/util.js            les petits outils partagés (un seul exemplaire de chaque : `esc`, `money`, `virgule`, `ordF`, `SEMAINE`, `surLaLigne` pour la glace…) et la seule source du hasard (V25 A2 : `generateur`, `gauss`, `entierDeGraine`, `hache`)
js/saison.js          l'écran des séries du 82-0 (`ouvrirSeries` : ta série, le tableau, la ronde, les meneurs, les équipes ; « Regarder le match ») et la saison lue sur ses feuilles (`saisonDesFeuilles`) ; le Bureau, sa boîte et le jour à jour sont partis avec l'ancien Rogue (V28, tranche 4)
js/gerant.js          une décision en plein écran (`ouvrirChoix` : « Comment on joue », ton identité, « Quitter le match ? »), chaque option une carte de jeu (V25 B2) ; les mots d'un joueur (ses badges, sa carrure, la courbe de ses jambes, le résumé des lignes)
js/bilan.js           le bilan de saison : onglets, palmarès, calendrier, séries ; le sommaire d'un match (`sommaireHtml`), que le Rogue range dans son résultat
js/coquille.js        la coquille fixe : les écrans de `#hubModal` (les séries, le tournoi) inscrivent leurs volets auprès des sections
js/pile.js            le retour, un niveau à la fois : Échap, bouton B, retour Android, « ‹ Retour »
js/glisser.js         les gestes du doigt : balayer d'un onglet à l'autre (l'onglet où l'on va sort du bord), tirer une fenêtre vers le bas pour la fermer
js/manette.js         la manette et le clavier : le focus au voisin, l'anneau lumineux, les invites
js/direct.js          un match en direct, rejoué depuis sa feuille : les séries du 82-0, l'exhibition, chaque match du Rogue ; au match à cartes, il s'arrête aux arrêts (l'option `moteur`)
js/combat.js          le match à cartes (essai du menu, déc. 2026) : le match joué au moteur de js/sim.js, aux arrêts chaque club joue une carte de son paquet ; pur, sans DOM
js/geographie.js      la géographie des clubs (V35) : la ville, la région, l'altitude et le fuseau de chaque franchise, le voisin et la distance ; pur
js/origines.js        le pays de naissance et les matchs en carrière d'un joueur (V35), lus dans data/origines.json (scripts/origines.mjs)
js/match-cartes.js    l'écran du match à cartes, chargé au clic du menu : l'avant-match, les arrêts sur le direct, le sommaire, la mini-saison de cinq matchs (le comptoir, l'atelier)
js/reprises.js        les buts du Rogue en reprise : de la feuille du match à la fiche de tournage (la phrase du sommaire et ses preuves, le fautif selon les cotes), et la reprise montrée au direct (30 déc. 2026)
js/mise-en-scene.js   la mise en scène d'un but par la physique de Sur glace : placer les dix, leurs rôles, recommencer la prise jusqu'au bon marqueur et aux bonnes passes ; rien n'en sort que l'image
js/mise-en-scene-fil.js  ces prises tournées dans un fil à part, un but à la fois
js/deck.js            le deck, partagé par l'essai du menu (js/match-cartes.js) et le Rogue (js/run-jeu.js) : avant, l'idée, ses six cartes et ce qui peut prendre une place (`deckHtml`, `placeHtml`, `gestesDuDeck`) ; pendant, la carte partie, l'idée et les pastilles sous la glace (`suivreLeDeck`) — `check_deck`, `essai_deck`
js/passifs.js         un passif par joueur (le Rogue, Sur table, Sur glace ; jamais le 82-0) : les seize catégories, les traits des légendes, celui que sa vraie saison choisit (`passifDe`) ; pur
js/passifs-histoires.js  les vraies histoires d'un joueur et d'une saison, et quelques surnoms, chacun avec sa source
js/collection.js      la collection du match à cartes (V35, partie 5) : le lot de départ, les pochettes qui versent, le paquet bâti dans la collection, les bonus ; pure, gardée au cartable (js/cartable.js `jeuDuCartable`, `garderLeJeu`)
js/glace.js           la patinoire où les tirs apparaissent : la position d'un tir (illustrative) lue de la feuille — le danger, les icônes du tireur, l'accord de son trio, le texte du sommaire — `check_glace`
js/commentaire.js     le commentateur du direct
js/recit.js           les mots du sommaire d'un match, d'une série et d'une blessure (V25 A1 : sortis de sim.js), les fils de la saison (`filsDeSaison`)
js/apres-match.js     le récit d'après-match, comme à la télé : le fil du match, sobre et précis
js/panel-tv.js        le panel : l'univers médiatique de la saison, les mêmes visages qui reviennent
js/vie-gm.js          les voix (`EXPEDITEURS`) et le joueur du fait (`joueurDuFait`) — `check_vie`
js/profil-style.js    le profil de style : la preuve que ton build joue, lue dans les feuilles (au bilan) — `check_profil`
js/causes.js          ce qui a fait le match : les causes qui ont décidé d'un lancer, dites à ton club (sommaire, direct, bilan)
js/entracte.js        le rapport d'entracte en cartons
js/pronostic.js       la chance d'un soir isolé (`chanceDUnSoir`) : le match rejoué des dizaines de fois par le vrai moteur, sans rien toucher ; la jauge de la feuille du soir de la run — `check_pronostic`
js/impact.js          l'impact en chiffres de match : ce que le moteur joue, dit pour ton club (« ≈ +1,2 tir par match »), jamais en « % » ; les mots d'un effet, d'une mutation, des totaux et de la pénalité de position (V25 A1 : sortis de sim.js) ; ce que leur jeu te coûte au duel (`leurJeuEnStats`) et les lignes d'une pièce à une marche (`lignesDeLaPiece`) ; partagé navigateur + Node
js/equipes.js         l'écran des équipes et leurs vraies statistiques
js/pieces.js          le banc qui compte (V29, tranche 1) : neuf pièces (`PIECES`) qui comptent les badges de tes signés et multiplient un canal du moteur par marches (`compteDe`, `marcheDe`, `MARCHES`), la pièce de départ du coach (`PIECE_DU_COACH`), le banc pur, le banc d'un match et la borne d'un canal (`bancDuMatch`, `BORNE_DU_CANAL`), leur banc en séries (`persoAdverse`, `BANC_DES_SERIES`) — `check_pouvoirs`
js/coachs-reels.js    l'entraîneur, une vraie carte de coach-saison (V21) : data/coachs.json, sa philosophie lue des vraies stats de son club, sa maîtrise, le loto du départ (ton cartable d'abord)
js/deposer.js         le glisser-déposer, souris et doigt (l'appui tenu) : les cartes des Lignes (`permuter`, js/alignement.js)
js/histoires.js       la banque des histoires (V25 C1, docs/refonte-v25-c1.md) : quarante, à trois moments (le lundi, le gros match, la ronde), un tirage pur (`tirer`), la scène qui nomme (`sceneDe`), la mémoire de la run (`memoireDeLaRun`) ; la saison du Rogue y tire l'histoire du bureau, dans celles du lundi (`histoireDuJour`, js/run.js) — `check_histoires`
js/faits.js           les faits (V25 C1) : `faitsDe`, une seule lecture pure des feuilles jouées et du journal du club (avec une ligue, son classement et sa cédule connue ; la saison du Rogue lui donne la sienne, `ligueLue`, js/run.js), pour l'écran, le moteur et les robots ; la vraie saison avec ses bornes (`vraie`, `vraieMot`) — `check_vie`
js/cartes.js          le gabarit des cartes (recto, verso, finitions) ; une carte de jeu porte un niveau (V25 B1) ; la carte d'une pièce de banc (`carteDePiece`) ; la pochette scellée (`pochetteHtml`)
js/effets.js          la grammaire d'un effet (V25 B1b) : neuf cases, et `motsDe` qui dérive les lignes d'une carte de ce que le moteur joue
js/rarete.js          les éditions d'une carte de joueur (Base → Holo) et leurs paliers
js/lexique.js         le lexique : un mot par idée (coach, entraîneur, adjoint, vestiaire, classeur…) et les icônes réservées — `check_lexique`
js/banque.js          `plafondDe`, le plafond des vieilles parties du 82-0 ; la banque de cartes d'avant (les retouches, les cartes rares) est partie à la V28, tranche 5
js/coachs.js          les coachs : huit philosophies, leur identité, la règle de chacun (`REGLES_DU_COACH`), la couleur d'un joueur lue sur ses rôles
js/packs.js           les deux pochettes vendues d'une run (le Bronze, l'Époque) et les deux sans jetons (le gratuit, l'échange) : leur métal, leurs taux par niveau, le tirage pur (`PACKS_TOUS`, `METAL`, `tirerJoueursDuPack`) ; les dix-huit packs de l'ancienne boutique sont partis à la V28, tranche 5b — `check_packs`
js/niveaux.js         le niveau d'un joueur dans sa saison : Soutien → Phénomène ; son OV de 51 à 99, le même dans tous les modes (`ovDe`) ; ses cotes sur 20 (`axes20`, `cote20`), lues par la fiche, Sur table et Sur glace
js/rogue.js           le méta du Rogue (`cap82_rogue`, réécrit à la V28, tranche 5) : les médailles 🏅 payées une fois (`payerEcussons`), la variété (`voiesOuvertes`, `ouvrirUneVoie`), le prestige en titre (`PRESTIGES`), les exigences (`EXIGENCES`, `exigencesDe`, `cranOuvert`), les deux soldes de l'ancien Rogue (`solderLAncienRogue`, `solderLesDeblocages`), et ce que la run lit pour se bâtir (les bouche-trous, les jetons, la règle du coach, `habillerLaLigue`) — `check_meta`
js/actes.js           ce que la run lit d'un acte et d'un club, en fonctions pures : les médailles d'un acte (`MEDAILLES_ACTE`), le prix d'une pièce (`PRIX_PIECE`), la récompense d'une élite et ce qu'elle coûte perdue, le jeu d'un club lu dans ses vraies stats (`jeuDuRival`) et son intention dominante (`dominanteDe`) — `check_elites`
js/club.js            ton club : les noms, les couleurs et les écussons, cosmétiques, le choix porté (`appliquerClub`) ; ils s'achètent en médailles au Club, entre deux runs (`rayonsDuClub`, `prendreAuClub`) — `check_meta`
js/cartable.js        le cartable : tes cartes de joueur d'une partie à l'autre, les doublons qui montent une carte (`monterLesDoublons`), tes entraîneurs (`coachAuCartable`), les galons gravés d'une run (`LEGENDES`, `graverAuCartable`), l'album à plat pour le Club (`albumDuCartable`) — `check_meta`
js/recadrage.js       le recadrage d'un portrait (scripts/portraits.mjs le lit)
js/actions.js         les photos d'action : actionSrc(id, saison, club) pour une carte, celle de sa saison d'abord (img/actions)
js/recadrage-action.js le recadrage 5:7 d'une photo de match (scripts/actions.mjs le lit)
js/identites.js       l'identité de départ
js/traits.js          les traits, tirés des votes de data/trophees.js
js/roles_ref.js       la référence des rôles
js/franchises.js      les franchises et leurs relocalisations
js/logos.js, js/logos_locaux.js   couleurs et écussons des 44 franchises, ceux de chaque saison
js/menu.js            l'écran titre (V35 : un seul jeu, trois affiches qu'on glisse — La saison, Le 82-0, Un match et ses façons ; dessous, les parties et la synchro), et le menu pause en pleine partie
js/mise-a-jour.js     la mise à jour : la version Web (GitHub Pages) suit toute seule ce qu'on publie (`surveillerLaVersion` : le sw.js du serveur relu au démarrage, au retour dans l'application et toutes les 10 min ; plus récent, la coquille neuve et un rechargement au titre ou au retour), le stockage (les parties) jamais touché — `check_maj`
js/version.js         la version du code qui tourne, la même que `VERSION` de sw.js : les deux se posent à la fusion (scripts/poser_version.mjs), jamais dans une PR — `check_maj`, `check_version_pr`
js/sauvegardes.js     les parties sauvegardées (un index, une clé par partie), leur export en fichier transférable, importé au menu ; les runs de l'ancien Rogue retirées de l'index (`retirerLesRuns`) — `check_sauvegardes`
js/qr.js              un code QR dessiné ici, sans dépendance (3 déc. 2026) : octets, niveau L, versions 1 à 15, en SVG noir sur blanc (`codeQr`, `svgDuQr`) ; le lien qui branche un autre appareil à la sauvegarde en ligne
js/synchro.js         la sauvegarde qui suit d'un appareil à l'autre (25 nov. 2026) : un Gist secret du compte GitHub du joueur, son jeton au stockage de l'appareil (`cap82_synchro`) ; qui gagne (`decider`), une passe (`synchroniser`), brancher et débrancher, et la synchro toute seule (`suivreLaSynchro`) ; sans dessin, le menu en parle
js/garde.js           la sauvegarde protégée (19 déc. 2026) : le stockage persistant demandé au titre quand il y a une partie à perdre, la ligne qui dit comment poser le jeu sur l'écran d'accueil, « Installer le jeu » dans les Options (`check_garde`)
js/mouvement.js       les chiffres qui se comptent, les entrées de page, le coup d'envoi, la carte qui vole, la bobine de la roulette, la lumière du but, et les paliers du jus (V23 G : `notable`, `pic` — la vibration, la secousse, les particules)
js/cadre.js           le cadre des menus, commun aux modes : la tête, l'image, les deux clubs, les lignes, le pied
js/exhibition.js      Simulé : deux clubs, un match, une série ou cent, par le moteur de la saison
js/glace-rondelle.js  Sur glace, la rondelle (24 déc. 2026), pur : ses images, ce qu'elle fait (tourner, culbuter, filer) ; check_arena_art
js/glace-pantin.js    Sur glace, les images entre les images (24 déc. 2026), pur : la foulée en seize temps, ceux qui respirent, les petits pas du gardien, l'arbitre ; check_pantin
js/glace-maniement.js Sur glace, à l'écran seulement (24 déc. 2026), pur : la rondelle que le porteur promène du coup droit au revers, et la penche qui coule ; check_glace_lisse
js/glace-gestes.js   Sur glace, à l'écran seulement (24 déc. 2026), pur : les gestes de plus des joueurs et des gardiens, leurs temps en Lisse et en Pixels, et quand ils se jouent ; check_glace_lisse, check_pantin
js/glace-allures.js  Sur glace, à l'écran seulement (25 déc. 2026) : le numéro et l'allure de chaque joueur (data/numeros.json, data/allures.json ; scripts/numeros.mjs, scripts/allures.mjs), le casque et la visière selon la saison ; check_glace_lisse
js/glace-lumiere.js  Sur glace, l'image (24 déc. 2026), pur : l'éclairage, l'usure de la glace sous les lames, le coup à la caméra ; check_glace_lumiere
js/glace-doigt.js    Sur glace, au doigt (24 déc. 2026), pur : le bâton qui suit le pouce, la visée du doigt qui file, la feinte au deuxième doigt ; check_doigt
js/glace-manette.js  Sur glace, le bâton droit de la manette (29 déc. 2026), pur : le poignet, le frappé, la feinte, le nom des boutons ; essai_glace_manette
js/glace-analyse.js   Sur glace, l'analyse de l'entracte (25 déc. 2026), pure : deux ou trois phrases tirées des comptes du match ; check_encadres
js/glace-diffusion.js Sur glace, ce que la télé raconte avant, entre les périodes et après (29 déc. 2026), pur et sans dé ; check_diffusion
js/glace-segments.js Sur glace, le dessin de ces plans, dans l'habillage de la télé (29 déc. 2026), pur ; check_diffusion, check_tele
js/glace-angles.js    Sur glace, les angles d'une reprise et d'une stat, le filet en perspective (25 déc. 2026), pur ; check_tele
js/glace-scene.js Sur glace, l'aréna en relief peinte par la carte graphique (WebGL 2), pour « Derrière ton joueur » et « De côté » (25 déc. 2026)
js/glace-officiels.js Sur glace, l'arbitre et les juges de lignes, du dessin seulement (25 déc. 2026), pur ; check_officiels
js/glace-arene.js     Sur glace, l'aréna vue d'une caméra en perspective (25 déc. 2026), pure ; js/glace-arene-fil.js la peint dans un fil à part ; essai_glace_encadres
js/glace-squelette.js Sur glace, le squelette des gestes : les os, les limites de chaque jointure, et le corps peint d'un seul morceau au grain de la planche
js/glace-corps.js     Sur glace, les gestes du corps (tir, passe, mise en échec, poke check, fête…) : où vont le bassin, le dos, les mains et les pieds
js/glace-bras.js      Sur glace, les bras de Nouveau pendant un geste du bâton : l'épaule, le coude, la manche rayée, le gant refermé, au grain de la planche
js/glace-decor.js     Sur glace, l'aréna autour de la glace, pure : la bande et ses annonces, les baies, les marches, les bancs, au grain des joueurs
js/glace-saison.js    Sur glace, la saison courte : la ligue, ses vingt soirs, le classement, les séries ; sans écran
js/glace-coupe.js     Sur glace, la fête de la Coupe : le tour de glace, les porteurs, la photo ; les bannières gagnées ; sans écran
js/glace-stats.js     Sur glace, les stats de tes joueurs dans ta saison : buts, passes, tirs et arrêts additionnés, tes meneurs, le plus chaud, les trophées de ton club à la fin ; sans écran
js/glace-rivaux.js    Sur glace, les rivalités de ta saison : la chaleur entre toi et chaque club, le calendrier qui ramène le rival, la phrase du compte à régler ; sans écran
js/glace-menus.js     Sur glace, le HTML des menus posés sur l'aréna : l'accueil, les clubs, le choix, la saison
js/glace-lieux.js     Sur glace, où l'on joue : le vieux forum, l'aréna, l'aréna moderne, dehors ; ses tons, ses annonces, sa foule, sa neige
js/glace-partisans.js Sur glace, le dessin d'un partisan, pur : de face, de profil ou de dos, assis, qui applaudit, debout, les bras en l'air
js/glace-foule.js     Sur glace, la foule (22 déc. 2026), pur : qui est assis où, la pose de chaque moment, la peinture d'avance, les flashs ; check_foule
js/glace-passifs.js   Sur glace, le passif du Rogue : à son moment, vingt secondes de paramètres plus forts, puis ils reviennent ; pur
js/glace-traits.js    Sur glace, ce que font les badges et les réputations du Rogue sur la patinoire
js/physique.js        Sur glace, la physique et les règles (31 oct. 2026) : la patinoire rapetissée (52 × 25,9 m ; 61 m à la LNH), des mètres, des secondes, un pas fixe de 1/120 s, un hasard semé ; la rondelle (frottement, bande, coins, poteaux ; sa hauteur : la gravité, le rebond, la barre, la vitre, la passe soulevée), le patineur (poussée, frein, adhérence, dérive, le prix du virage, les croisés, à reculons, l'agilité, le souffle et les jambes), la lame, la passe à un coéquipier (`receveurDePasse`), le tir et le tir sur réception, la déviation, le bloc, le harpon, la mise en échec (chronométrée, `renverse` ; la chute, contre la bande ; une punition seulement sur une charge voulue), les deux gardiens (60 ms de retard puis un filtre, l'angle, le défi, ses trous, retiré pour un sixième attaquant) ; le match (`nouveauMatch`) : les trios et les paires qui changent, la mise en jeu, le hors-jeu différé, le dégagement refusé, la punition et son avantage (à retardement, qui tombe au toucher des fautifs), le tir de punition, l'horloge, les côtés qui changent, la prolongation à trois ou à cinq en séries, les tirs de barrage, les passes décisives, les stats et les trois étoiles, deux humains (`humains`, `controles`), la difficulté (`DIFFICULTES`) ; les vrais joueurs en paramètres (`parametresDuPatineur`) ; `reglesDeLaGlace()` dit chaque chiffre — `check_physique`
js/glace-ia.js        Sur glace, l'IA des neuf autres (pure, reçue par le match) : le porteur lance, passe, patine ou fonce, les coéquipiers se placent en deçà de la bleue (des postes par zone, le parapluie en avantage), l'équipe sans rondelle chasse et tient ses postes (le 1-2-2, l'échec avant, la défense de zone à de vrais postes, trois stratégies d'équipe `STRATEGIES`, la boîte en désavantage, les défenseurs à reculons et du bon côté, la charge de face seulement), la mise en jeu, les tirs de barrage — `check_physique`
js/cotes-sur-100.js   Un match, les cotes sur 100 (19 déc. 2026 ; JP : *sur 100, comme EA NHL*) : un joueur (son OV selon son poste, trois cotes) et un club (OV, ATT, DEF, GAR, PP, PK, VIT, ROB), de ses cotes sur 20 et des vraies stats d'avantage de son club ; l'échelle calibrée sur les 55 saisons ; `lireLeJoueur`, ce que le moteur de Sur glace reçoit ; `alignementDeGlace`, ses trois trios, deux paires et le partant - `check_cotes100`
js/formation.js       La formation (16 déc. 2026), pure et sans glace, lue par Sur glace et par Sur table : la triangulation de Delaunay, les postes (AG, C, AD, DG, DD) interpolés selon la rondelle dans deux tables (on l'a, ils l'ont), le partage des postes par le trajet (on colle à son poste, on joue le nouveau), les zones d'influence de Voronoï et les lignes ; lue par js/glace-ia.js et le tracé de js/sur-glace.js (touche V) — `check_formation`
js/sur-glace.js       Sur glace, l'écran : l'affiche de deux clubs (les mêmes shards que l'exhibition ; les périodes, les règles, les séries, la difficulté, deux joueurs), le canevas vu en légère plongée (debout, on attaque vers le haut en première ; la bande, les baies vitrées, les vrais buts et les gradins se lèvent), la caméra qui suit la rondelle, le radar, les sprites 16 bits rendus par scripts/sprites/rendu.mjs (un joueur en volumes posé image par image, vu de trois quarts, rastérisé en trois tons, son contour et son ombre portée tramée ; huit directions pour le patineur, quatre pour le gardien, sans miroir ; `spriteDe` les teint aux couleurs du club), la foule et les sons de js/sons-glace.js, la glace debout partout, en 16 bits (rendue une fois à la résolution des sprites, `fondDeGlace`), toute sa largeur et une zone entière dans l'écran comme NHL 94, la foule, l'écusson des locaux au centre, le disque de ton joueur, la face à la barre du nom, le nom du porteur à la prise, le tableau et les punis, les pitons des NHL classiques à la manette (une par humain), le clavier et le doigt (les boutons changent avec la rondelle), la pause, la secousse, l'arrêt sur image, la vibration, les sons, les trois étoiles à la fin ; l'entraînement, un seul patineur
js/table.js           Sur table : le moteur du plateau et reglesDuPlateau()
js/pointage.js        le même match partout : le pointage de 48 px, les onglets et les tableaux de la pause et de la fin, pour les cinq façons de jouer
js/plateau.js         Sur table : l'écran du plateau
js/tournoi.js         Sur table : le tournoi de six clubs
js/sons.js            les effets sonores synthétisés (Web Audio) ; ses briques servent js/sons-glace.js
js/sons-glace.js      Sur glace : la foule en trois couches réelles (une intensité), le ohhh, la clameur, les huées, le tir, la bande, le poteau, le sifflet, le klaxon ; l'écho de l'aréna, la gauche et la droite (des patins, le frein seulement)
js/sons-banque.js     Sur glace : les vrais enregistrements (sons/*.mp3, CC0, montés par scripts/sons_glace.py), chargés et joués
js/orgue.js           Sur glace, l'organiste, pur : où est chaque air dans sons/orgue.mp3, lequel se joue à quel moment ; check_orgue
js/sprites.js         Sur glace : les sprites en lettres (écrit par scripts/sprites/rendu.mjs, ne pas éditer à la main)

scripts/              build des données (build_shards.py, rate.mjs, rerate.mjs, portraits.mjs, actions.mjs, recrues.mjs → data/recrues.json
                      la vraie saison recrue…), vérifications (check_*.mjs, smoke*.mjs, tout.mjs qui enchaîne les rapides), les essais à la
                      main (essai_*.mjs), calibration (calibrate_sim, mock_*, *_calibre, inferer_glace et inferer_gestes : ce que la ligue ne comptait pas),
                      verdict.mjs (le juge partagé), lib/ (mort.mjs la mesure du code mort, run_robot.mjs les robots qui jouent la saison du Rogue…) ;
                      la liste complète : docs/structure-detaillee.md
docs/                 l'historique et la référence (voir docs/README.md)
```
