/*
 * Le jeu entier hors ligne, après une première visite.
 *
 * IndexedDB gardait déjà les shards (js/data.js) et la police vit dans le
 * dépôt, mais sans travailleur de service un rechargement sans réseau ne
 * chargeait même pas la page. Celui-ci garde la COQUILLE — la page, les
 * styles, les modules, la police, les icônes, la liste des saisons — et
 * sert chaque requête selon ce qu'elle est :
 *
 *   coquille (même origine)   réseau d'abord, cache en secours : en ligne on
 *                             a toujours la dernière version, hors ligne on
 *                             a la dernière vue
 *   portraits (assets.nhle.com) cache d'abord : un visage ne change pas, et
 *                             c'est ce qui coûte le plus en données mobiles
 *   visages, écussons et      cache d'abord, dans un tiroir qui survit aux
 *   photos d'action (img/)    versions (S78) : la page le remplit une fois,
 *                             en arrière-plan (message `precharger`)
 *   shards (data/seasons)     réseau seulement : IndexedDB s'en occupe déjà,
 *                             avec la version des cotes dans sa clé ;
 *                             data/seed.json, lui, est de la coquille
 *
 * Changer VERSION jette l'ancien cache à l'activation. Les chemins sont
 * relatifs à la portée du travailleur, donc le jeu fonctionne autant à la
 * racine d'un domaine que dans le sous-dossier de GitHub Pages.
 */

const VERSION = 'cap82-4.248.0'; // 4.248.0 : Sur table, lire le jeu (le dé décomposé des deux côtés, le tour adverse qui dit chaque geste, le visiteur cerné quand les clubs se ressemblent, l'enjeu du tournoi et ton parcours, le match rapide en tête) ; 4.246.0 : Sur table, ce que la revue jouée a trouvé (le tour qui finit dit le bon camp, la bataille sans tuiles « en jeu », « 1 lancer », « FRAPPÉ ! », le repêchage sans nom coupé) ; 4.245.0 : Sur glace, toi à domicile d'office, une bascule Domicile / Visiteur à l'avant-match ; les chandails, l'écusson, la foule et l'orgue suivent qui reçoit (JP, 21 déc. 2026) ; 4.244.0 : l'IA lit les cotes en défense ; 4.243.0 : Sur glace, la fiche complète, lot 4 : l'Avantage et le Désavantage jouent en avantage et en désavantage numérique, les mises au jeu et le souffle de Sur table, le PP et le PK des joueurs (JP, 21 déc. 2026) ; 4.242.0 : Sur glace, la fiche complète, lot 3 : la mise en échec par les coups par match du frappeur, la cote du moteur de saison (JP, 21 déc. 2026) ; 4.239.0 : Sur glace, la fiche complète, lot 2 : le départ par le gabarit, sa taille et son poids, le même que Sur table (JP, 21 déc. 2026) ; 4.241.0 : Sur glace, la fiche complète, lot 2 : le départ par le gabarit, sa taille et son poids, le même que Sur table (JP, 21 déc. 2026) ; 4.238.0 : Sur glace, le juge des touchers au doigt (essai_glace_doigt) ne rougit plus pour rien : il compte le coup de patin, et refait l'essai où le jeu t'a changé de joueur entre la lecture et le geste ; aucune borne baissée ; 4.237.0 : Sur glace, la fiche complète, lot 1 : la précision du lancer par la finition du joueur, sa passe par sa création, les cotes du moteur de saison (JP, 21 déc. 2026) ; 4.236.0 : un joueur échangé joue selon ses matchs avec ce club, l'arrivé tard va au banc, pas dans le Rogue (JP, 20 déc. 2026) ; 4.218.0 : un joueur échangé joue selon ses matchs avec ce club, l'arrivé tard va au banc, pas dans le Rogue (JP, 20 déc. 2026) ; 4.235.0 : Sur glace : l'échec voulu se trompe comme un humain, la collision de course ne renverse plus (V39, tranche 4) ; 4.181.0 : Sur glace, moins de joueurs renversés : la collision de course ne renverse plus, l'échec voulu renverse environ 20 % du temps, l'IA se trompe comme un humain ; avec la réception qui sautille et le défenseur prudent (V39, tranches 2 à 4 ; 4.233.0 : Sur glace : la réception qui sautille (V39, tranche 3) ; 4.180.0 : Sur glace, la réception qui sautille : une passe vive saute parfois de la lame, plus souvent pressé et du revers ; et moins d'échappées, le défenseur prudent (V39, tranches 2 et 3 ; 4.232.0 : Sur glace : plus fluide au téléphone ; 4.204.0 : Sur glace plus fluide : l'image se dessine entre les deux derniers pas du moteur, la glace et les sprites calés au pixel de l'appareil (JP, 20 déc. 2026) ; 4.231.0 : Sur glace : moins d'échappées, dans chacune des quatre stratégies (V39, tranche 2) ; 4.230.0 : à l'arrêt du match à cartes, glisser le doigt sur la rangée ne choisit ni ne joue plus une carte, une diagonale qui monte défile la rangée ; glisser une carte bien droit vers le haut la joue toujours d'un geste (JP, 21 déc. 2026) ; 4.229.0 : dans la bêta, ton budget de cartes monte dans la run : 2, 3, 3, 4 points par quart, et autant de cartes pigées à chaque arrêt, dit à la vue du quart et au premier arrêt (19 déc. 2026) ; la page des règles redit à « À cartes » les deux des 13 clubs-saisons du mode et les 2 points au plus d'un arrêt ; 4.226.0 : Sur glace, la fiche du joueur s'ouvre d'un appui long aux trios, l'échange reste à deux touchers ; au clavier F, à la manette Y (JP, 20 déc. 2026) ; 4.225.0 : Sur glace, qui avait gardé des périodes plus longues repart une fois à 2 minutes (JP, 19 déc. 2026, « Oui, une fois ») ; 4.160.0 : Sur glace, la pause en cinq onglets : le match (les stats, l'avantage numérique, par période), les joueurs (l'OV et le match de chacun), les trios (qui est sur la glace, les jambes), la stratégie qui se change en plein match, les commandes (JP, 19 déc. 2026) ; 4.154.0 : Sur glace, les cotes sur 100 comme EA (OV, ATT, DEF, GAR, PP, PK, VIT, ROB) et l'avant-match en trois pas : les clubs face à face, les trios (deux touchers échangent deux joueurs), le match ; chaque club arrive avec la stratégie de son vrai jeu (JP, 19 déc. 2026) ; 4.158.0 : Sur glace, les joueurs plus nets au téléphone : chaque dessin mis une fois à sa taille, lissé, plus de pixels qui scintillent (JP, 19 déc. 2026) ; 4.156.0 : Ce soir d'élite tient à 390 × 844 avec une nouvelle du matin (ce qui se gagne et se perd sur une ligne), et la fin de run aussi (les joueurs neufs à la place de « Sa carte entre à ton cartable », le Contrôle dans la bande du Club) ; 4.154.0 : Sur glace, ton tireur sur son erre qui touche le gardien n'est plus puni, seul le contact voulu l'est (JP, 19 déc. 2026) ; 4.151.0 : Sur glace au doigt, il est plus facile de repartir dans une nouvelle direction (les lames mordent au-delà de 60°), la manette garde le patin de NHL 94 (JP, 19 déc. 2026) ; 4.150.0 : dans la bêta, les familles pointues s'ouvrent par les exploits de ta carrière : le vestiaire dès la première run, puis les séries, une ronde, la finale, la Coupe ; dit à la page Variété (19 déc. 2026) ; 4.149.0 : Sur glace, chaque son s'entend au téléphone : la mise en échec, la réception, la passe qui claque, le refus, le poing, le tir (JP, 19 déc. 2026) ; 4.147.0 : Sur glace, l'icône du badge du porteur devant son nom, à la prise (JP, 19 déc. 2026) ; 4.223.0 : la vibration se sent au téléphone : au moins 25 ms par coup, jamais annulée par la suivante, un seul passage (js/util.js), plus liée au mouvement réduit (JP, 20 déc. 2026) ; 4.222.0 : le plein écran pour tout le jeu : installé il s'ouvre en plein écran, un réglage aux Options dans le navigateur, l'orientation libre (JP, 20 déc. 2026) ; 4.221.0 : Sur glace : le gardien large comme avant (JP, 20 déc. 2026) ; 4.218.0 : Sur glace : le gardien large comme avant (JP, 20 déc. 2026) ; 4.220.0 : Sur glace, la fiche du joueur : d'un toucher aux trios, dans la pause et au sommaire, ses cotes sur 100 et ce que chacune joue ; seulement ce que le moteur lit (JP, 20 déc. 2026) ; 4.219.0 : Sur glace, la fiche du joueur : d'un toucher aux trios, dans la pause et au sommaire, ses cotes sur 100 et ce que chacune joue ; seulement ce que le moteur lit (JP, 20 déc. 2026) ; 4.215.0 : les données se rebâtissent de nouveau, l'API de la LNH réparée dans le build (pagination, tri, saison bornée) ; 4.213.0 : Sur glace : la lame part avant le corps, à la direction ; le gardien pousse et il est un peu moins large (JP, 20 déc. 2026) ; 4.206.0 : Sur glace : la lame part avant le corps, à la direction ; le gardien pousse et il est un peu moins large (JP, 20 déc. 2026) ; 4.194.0 : Sur glace : le bâton qui feinte le gardien, le prototype ?baton ; la rondelle portée ne traverse plus le gardien (JP, 20 déc. 2026) ; 4.211.0 : les sprites de Sur glace partent des dessins actuels, l'étape 1 (la glisse refaite à 128 × 192), rien ne change au jeu (20 déc. 2026) ; 4.210.0 : Sur glace, le mouvement d'abord, lot 5 : la mise en échec en trois temps, la chute qui bascule avant d'être couchée, le joueur qui se redresse (JP, 20 déc. 2026) ; 4.196.0 : Sur glace, le mouvement d'abord, lot 4 : le gardien qui glisse de côté, le papillon qui descend et remonte, l'arrêt en trois temps (JP, 20 déc. 2026) ; 4.208.0 : Sur glace, le mouvement d'abord, lot 4 : le gardien qui glisse de côté, le papillon qui descend et remonte, l'arrêt en trois temps (JP, 20 déc. 2026) ; 4.195.0 : Sur glace, le mouvement d'abord, lot 3 : la réception d'une passe, la lame ouverte vers la rondelle qui vient, puis l'amorti (JP, 20 déc. 2026) ; 4.207.0 : Sur glace, le mouvement d'abord, lot 3 : la réception d'une passe, la lame ouverte vers la rondelle qui vient, puis l'amorti (JP, 20 déc. 2026) ; 4.193.0 : Sur glace, le mouvement d'abord, lot 2 : le tir en temps, armer, frapper, suivre, du poignet et frappé, la charge qui recule en trois temps (JP, 20 déc. 2026) ; 4.206.0 : Sur glace, le mouvement d'abord, lot 2 : le tir en temps, armer, frapper, suivre, du poignet et frappé, la charge qui recule en trois temps (JP, 20 déc. 2026) ; 4.203.0 : Sur glace, le profil fait le patin, le léger file et le lourd est plus lent, le trait Vitesse joue enfin (JP, 20 déc. 2026, « Par le profil ») ; 4.202.0 : Sur glace, le sommaire d'après-match (rejouer, revanche) et l'alignement d'un vrai match : 4 trios, 3 paires, un partant et un auxiliaire que l'IA fait entrer après un mauvais début, des unités d'avantage et de désavantage numérique modifiables, les lignes qui tournent comme chez un entraîneur (JP, 19 et 20 déc. 2026) ; 4.200.0 : Sur glace : la rondelle portée ne traverse plus le gardien (20 déc. 2026) ; 4.199.0 : Sur glace, La 94 recule au téléphone debout : des joueurs de 45 px au lieu de 53, plus de glace devant le porteur (JP, 20 déc. 2026) ; 4.194.0 : essai_glace_doigt fiable, il compte les changements de joueur demandés ; 4.191.0 : Sur glace, le mouvement d'abord, lot 1 : dans un virage le patineur se couche dans la courbe et sa foulée continue, au freinage il se retient en trois temps, la neige plus discrète (JP, 20 déc. 2026) ; 4.187.0 : Sur glace, quatre stratégies : Équilibrée, Échec avant agressif (deux avants pressent, le troisième haut), La trappe (un avant ralentit, quatre bouchent la zone neutre), Défensive ; chaque club arrive avec celle de son vrai jeu (JP, 20 déc. 2026) ; 4.176.0 : Sur glace, l'IA prend un court temps de lecture à la réception d'une passe au lieu de foncer : un adversaire sur toi en ≈ 1 s au lieu de ≈ 0,6 s (JP, 20 déc. 2026) ; 4.185.0 : Sur glace, le filet à la taille d'un jeu et le gardien qui couvre ce qu'il dessine (JP, 19 déc. 2026) ; 4.184.0 : Sur glace, ton joueur ne change que sur passe ou bouton (JP, 20 déc. 2026) ; 4.177.0 : Sur glace, la course qui renverse revient à son seuil d'avant, plus serré (JP, 20 déc. 2026) ; 4.174.0 : Sur glace, les caméras au choix : La 94 par défaut (un cran plus loin au téléphone debout), La large (celle d'avant), La télé (la glace couchée, à l'ordinateur et couché), « vers le haut » ; dans la pause (JP, 20 déc. 2026) ; 4.172.0 : Sur glace, le devis V39 tranché par JP : les caméras d'abord, moins arcade mesuré avec un joueur simulé (ça doit feel right, pas l'être), la règle « exhibition seulement » levée (20 déc. 2026) ; 4.171.0 : au Rogue, un renfort entre les rondes des séries : avant le premier match d'une ronde, après son histoire, le marché du quart se rouvre une fois (JP, 19 déc. 2026) ; 4.170.0 : au Rogue, ta première run : le proprio te demande une chose à la fois, chaque notion se présente une fois à côté de son bouton, et le carnet les relit à la pause (V34, tranche 4 ; JP, 7 et 19 déc. 2026) ; 4.139.0 : la fin d'une run dit ce qu'elle vient d'acheter : les joueurs qui entrent à ton cartable, ce que tes médailles approchent au Contrôle, et, hors des séries, à combien de points ; 4.135.0 : Sur table, l'écran du tour selon la maquette A, tranche 2 (JP, 19 déc. 2026, sur carte : *A*) : tes cinq en tuiles sous la glace, la tuile choisit la pièce, la glace se rapproche sur sept colonnes au téléphone ; un bouton par geste et par cible, le sûr d'abord ; avant un pari, les tuiles « en jeu » ; le contact avec ses soutiens et ses trois issues ; plus rien d'écrit sur la glace ; 4.115.0 : Sur table, le tour d'équipe à la Blood Bowl, tranche 1 (JP, 19 déc. 2026) : chacun de tes patineurs s'active une fois, un patin et une action ; un revirement ou un contact raté finit ton tour ; 14 tours par période, 4 en prolongation ; le contact à soutiens et à trois issues ; l'IA joue le sûr d'abord ; la recrue active trois pièces par tour ; l'écran au minimum (qui a joué, « Finir mon tour ») ; 4.132.0 : les règles vraies : la page des règles corrigée pour La saison (l'entraîneur et les pièces tirés pour toi, dix-sept joueurs du cartable puis six tours, Ce soir, la vue du quart, la bêta à cartes) et le 82-0 (les cotes sur 20), le minimum vrai pour À cartes, Sur glace et Simulé ; le match au plateau sans repêchage s'appelle « match rapide », « exhibition » reste à Simulé ; 4.131.0 : Sur glace au téléphone, chaque toucher compte : un toucher court n'est plus perdu, le pouce à côté du rond le touche, à une main un deuxième doigt agit, un geste refusé se sent (JP, 19 déc. 2026) ; 4.126.0 : au match à cartes, une carte choisie se repose d'un toucher ailleurs ; une carte de tirs dit, finie, ses tirs et ses buts ; la règle du dernier changement dite juste ; la pochette de la bêta tient au téléphone (19 déc. 2026) ; 4.124.0 : au Rogue, tes affiches se posent d'avance, à la cédule de la Ligue : chaque soir ordinaire du quart dit ce qu'il paierait, un toucher le pose, un autre le retire (V34, tranche 2 bis ; JP, 7 déc. 2026) ; 4.167.0 : les histoires à leur moment : le matin d'un gros match annoncé (le rival, l'élite), une des six du gros match, et le matin du premier match d'une ronde des séries, une des six de la ronde ; les histoires de la deuxième moitié de saison s'ouvrent enfin (les faits comptaient les matchs sur le journal, gardé à trente), un blessé ne garde plus des matchs déjà purgés ; 4.166.0 : au match à cartes, le dernier changement se sent : sur la route, leur robot a lu ton attaque et y répond trois fois sur dix par son option d'office quand aucune carte n'y répond, au lieu de tourner la page (JP, 19 déc. 2026) ; 4.165.0 : Sur glace, le frein de ton joueur crisse, le reste des patins se tait (JP, 19 déc. 2026, « Le frein seulement ») ; 4.146.0 : dans la bêta, les pochettes plus pointues d'un quart à l'autre : aucune pointue au quart I, 40 % au quart IV ; l'Époque un étage plus haut (19 déc. 2026) ; 4.145.0 : Sur glace, ta mise en échec vise un peu pour toi (l'élan se courbe de 14° au plus vers l'adversaire, là où il sera), la vibration du tir ne se perd plus au rebond (JP, 19 déc. 2026) ; 4.121.0 : une PR prête et verte se fusionne seule même quand un terrain du CI a été sauté (JP, 19 déc. 2026) ; 4.112.0 : Sur glace, des périodes de 2 minutes par défaut (un réglage déjà choisi reste le tien), et le mode reste un match d'exhibition pour l'instant (JP, 19 déc. 2026) ; 4.110.0 : Sur glace, un match quitté se reprend : il se garde à chaque sifflet et à la pause, « Reprendre le match » le rouvre en pause, là où il était (19 déc. 2026) ; 4.105.0 : la sauvegarde protégée : au titre, le stockage persistant se demande quand il y a une partie à perdre, et une ligne dit comment poser le jeu sur l'écran d'accueil (l'iPhone : Partager, puis « Sur l'écran d'accueil » ; ailleurs, l'invite du navigateur), qu'on ferme pour de bon ; 4.99.0 : au Rogue · bêta, la carte dit qui la porte chez toi (la pochette, ton paquet ; à l'arrêt, « Stone la porte : envoie ton 2e trio »), le dos dit la condition courte, le moment et la durée écrits sur la carte, et tu touches la carte à tourner (V36, tranche 4) ; 4.98.0 : au Rogue · bêta, la banque épurée : 68 cartes, chacune son moment, sa ligne d'effet et son étage ; trois neuves (le rival, la barbe, l'oxygène) ; une run entamée voit ses cartes parties devenir celle qui les absorbe ; un lot de départ neuf (JP, 18 déc. 2026) ; les arrêts jouables : quatre cartes en main au coup d'envoi, la pige à deux, la main à sept, les générales aussi à l'ouverture, tourner la page (19 déc. 2026, à trancher par JP) ; 4.94.0 : Sur glace, la mise en échec se chronomètre comme dans NHL 94 (elle renverse au début de l'élan, en arrivant vite ; 2 s au sol), moins de hors-jeu et d'échappées (l'IA n'amortit plus une cible qui court, garde 1,5 m à la bleue) (JP, 18 déc. 2026) ; 4.93.0 : V36, la main lisible, tranches 3 à 5 (JP, 18 déc. 2026) : l'arrêt sous la glace, un toucher choisit et un second joue, « Mise en jeu », la situation au-dessus de la glace et l'aperçu de ta carte sans rien écrire dessus (tranche 3) ; après l'arrêt, tes cartes jouées retournées à la place du banc, leur sort ou l'anneau de leur durée, tes patineurs cerclés de vert tant qu'une durée court (tranche 4) ; les tailles : sous 700 px de haut la glace couchée et « Saute » plié, dès 1000 px la colonne de gauche et les dos de 150 px (tranche 5) ; 4.97.0 : les badges d'un joueur monté (sa carte, le mentor, ses galons) ne se recalculent plus à chaque lecture, un soir du Rogue un quart plus court. 4.83.0, les lots du 18 déc. réunis : l'écran de Sur glace relu contre les Web Interface Guidelines (le pointage qui ne se lit plus à voix haute chaque seconde, la pause en fenêtre, pas de secousse en mouvement réduit) ; Sur glace à une main, lever le pouce ne te retire plus le joueur le mieux placé ; le tableau du match au direct ne se réécrit plus à chaque image (217 écritures par seconde, 46 maintenant) ; Sur glace, l'affichage n'écrit plus le DOM à chaque image (334 écritures par seconde, 9 maintenant) ; l'accueil relu contre les Web Interface Guidelines (le bouton ✕ nommé, le pied qui mène le clavier aux parties, la première affiche chargée d'abord) ; Sur glace, le contrôle suit le jeu : ta passe partie tu tiens le receveur (le tir sur réception, le une-deux), le bouton tenu ne change qu'une fois, le changement prend celui qui arrivera le premier (JP, 18 déc. 2026 : améliorer sans arrêt) ; 4.96.0 : Sur glace, le code plus propre sans rien changer au jeu (l'empreinte de 60 matchs identique), et l'écran épuré façon NHL 94 : en jeu, le tableau tient au pointage, à l'horloge et aux punitions, plus de km/h en match, les invites de boutons s'effacent après 8 s ; tout revient aux arrêts (JP, 19 déc. 2026) ; 4.94.0 : Sur glace, la mise en échec se chronomètre comme dans NHL 94 (elle renverse au début de l'élan, en arrivant vite ; 2 s au sol), moins de hors-jeu et d'échappées (l'IA n'amortit plus une cible qui court, garde 1,5 m à la bleue) (JP, 18 déc. 2026) ; 4.93.0 : V36, la main lisible, tranches 3 à 5 (JP, 18 déc. 2026) : l'arrêt sous la glace, un toucher choisit et un second joue, « Mise en jeu », la situation au-dessus de la glace et l'aperçu de ta carte sans rien écrire dessus (tranche 3) ; après l'arrêt, tes cartes jouées retournées à la place du banc, leur sort ou l'anneau de leur durée, tes patineurs cerclés de vert tant qu'une durée court (tranche 4) ; les tailles : sous 700 px de haut la glace couchée et « Saute » plié, dès 1000 px la colonne de gauche et les dos de 150 px (tranche 5) ; 4.92.0 : Sur table plus propre et plus juste (un seul duel par geste, le poste tenu colle, le trajet garde des cases, le compte du cachot écrit une fois) ; 4.88.0 : Sur glace, la visée légèrement assistée (le coin à peu près, le tir du joueur décide) et la passe qui s'étale selon le passeur ; le gardien qui suit la rondelle comme un filtre, que le bâton trompe, qui sort défier, tombe en papillon, et un dé par tir (JP, 18 déc. 2026) ; 4.86.0 : au Rogue · bêta, la force repart à zéro : les charges d'adjoint, les maudites, le compte des cartes qui grandissent et les bonus vivent dans la run, la collection n'est que l'album (JP, 18 déc. 2026) ; 4.85.0 : au match à cartes, une carte, un jeu, et son texte le dit en vrais chiffres ; trois cartes qui nuisaient changent de jeu, Le coach des chiffres lève le brouillard pour vrai (JP, 18 déc. 2026) ; 4.83.0 : V36, tranche 2 : le dos lisible dans la rangée de l'arrêt, à plat en trois groupes, « Pas à cet arrêt » au bout avec sa raison (JP, 18 déc. 2026) ; 4.82.0 : V36, tranche 1 : la glace sans texte, pour tous les directs ; le mot du geste, le nom du porteur et le verdict de ta carte se disent dans la ligne sous la glace, la bannière d'un but glisse sous elle (JP, 18 déc. 2026) ; 4.81.0 : Sur glace, la physique façon NHL 94 (JP, 18 déc. 2026) : l'erre (le bâton lâché, la moitié de sa vitesse en une seconde), l'arrêt long, le virage large, le départ vif, la passe 2,2 fois la pointe, le poignet moins fort, le frappé un peu moins ; l'IA freine d'après les lames ; 4.79.0 : Sur table, six bogues de la relecture (le sifflet fantôme de la prolongation, un but à quatre contre quatre, le Décoché de la reprise et de la déviation, la relance de l'IA sur un tir de loin, le texte du format Éclair, les écouteurs du survol) ; 4.78.0 : au match à cartes, un jeu qui n'a pas lieu rend ses jambes avec la carte, les textes de cartes parlent sur 100, une jumelle en main reste éteinte, une carte rendue ne se dédouble plus (JP, 18 déc. 2026) ; 4.80.0 : Sur glace comme NHL 94 (JP, 18 déc. 2026) : à la passe tu joues le receveur, le tir sur réception part aussi fort qu'un frappé, du revers aussi ; le gardien gèle moins et couvre moins large (plus de buts) ; plus de texte en travers de la glace, l'annonce de l'arbitre sous le tableau ; l'orgue de l'aréna ; l'IA feinte une charge sur trois, la charge à une main fonce sur le porteur ; 4.77.0 : Sur glace, une passe morte se ramasse (l'adversaire qui l'avait manquée passait à travers), le coup de doigt à une main ne se perd plus sur un écran 120 Hz (18 déc. 2026) ; 4.76.0 : Sur glace, un ailier part en avance à leur bleue tant que la rondelle n'est pas chez eux (une passe devant le porteur ; JP, 18 déc. 2026) ; 4.75.0 : Sur glace, les coéquipiers se démarquent (la ligne de passe cherchée sur deux anneaux, les défenseurs aussi ; JP, 17 déc. 2026) ; 4.74.0 : Sur glace, la passe à travers un adversaire se joue en duel, le Jeu du passeur contre la Défense de celui qui est devant (JP, 17 déc. 2026) ; 4.73.0 : les placements standards, trois états de possession (on l'a, ils l'ont, personne ne l'a), Sur glace et Sur table (JP, 17 déc. 2026) ; 4.72.0 : Sur glace au doigt, deux façons dans la pause : à une main (lever le doigt agit) ou aux boutons ; le turbo est parti (JP, 17 déc. 2026) ; 4.71.0 : Sur glace, « Voir le placement » dans la pause (JP, 17 déc. 2026) ; 4.70.0 : Sur glace à un doigt, seul un coup sec compte, vers un allié il passe, sans la rondelle il charge (JP, 17 déc. 2026) ; 4.69.0 : Sur glace, la passe dosée qui ne part plus dans le vide, le souffle et sa jauge, la feinte que l'autre décide ; plus de lignes de balayage, la rondelle mieux cernée, l'écusson du centre plus écrasé, le pointage comme à la télé (JP, 17 déc. 2026) ; 4.68.0 : Sur glace, un coéquipier laisse passer la passe d'un autre, l'écran du téléphone au plus de glace lisible (JP, 17 déc. 2026) ; 4.67.0 : au match à cartes, tu choisis qui saute, l'élan du match, le verdict de ta carte sur la glace, la carte qui a servi revient au paquet, le match réglé n'arrête plus ; les séries à 10 étapes (JP, 15 et 17 déc. 2026, sur cartes) ; 4.65.0 : Le trio de l'heure, Le substitut qui vole le filet, le dernier changement au match à cartes (JP, 17 déc. 2026) ; 4.62.0 : l'écran titre en affiches, un seul jeu à trois modes (JP, 17 déc. 2026) ; 4.59.0 : Sur glace, une collision de course ne renverse plus, le radar s'efface au téléphone (JP, 17 déc. 2026) ; 4.58.0 : Sur glace, la passe plus sûre, la feinte en pas de côté, la glace de 52 m, la rondelle calmée (JP, 17 déc. 2026) ; 4.57.0 : chaque club porte les couleurs et l'écusson de sa saison (JP, 17 déc. 2026) ; 4.56.0 : Sur table, le placement par la formation, les ailes du bon côté pour les deux clubs (JP, 16 déc. 2026) ; 4.55.0 : la vedette surveillée, celui qui marque 30 % des buts de son club sur dix matchs finit moins bien (JP, 16 déc. 2026) ; 4.53.0 : Sur glace, les boutons du téléphone en losange, le bâton au repos (JP, 16 déc. 2026) ; 4.52.0 : les chutes, les gestes et les gardiens de Sur glace. 4.51.0 : Sur glace, la caméra ne s'accroche plus aux zones et recule un peu (JP, 16 déc. 2026) ; 4.50.0 : Sur glace, des échappées moins faciles (JP, 16 déc. 2026) ; 4.49.0 : la dette et La séquence de sa vie, carte de run de la bêta (JP, 16 déc. 2026 : partir de maths qui existent) ; 4.46.0 : Sur glace, 10 % plus lent, des joueurs différenciés au patin et au lancer, une caméra calme qui suit ton joueur (JP, 16 déc. 2026) ; 4.45.0 : chaque geste nommé sur la glace du match à cartes, tenu le temps de le lire (JP, 16 déc. 2026) ; 4.44.0 : Sur glace, le placement par la formation (JP, 16 déc. 2026 : la position, les zones d'influence, ils se remplacent) ; 4.43.0 : Sur glace, les joueurs trapus en aplats (JP, 16 déc. 2026 : plus beau) ; 4.42.0 : Sur glace, moins de pertes de contrôle (la rondelle prise tient, la collision de course renverse moins) ; 4.41.0 : Sur glace, moins de sifflets et de ping-pong, on voit son joueur et la rondelle (JP, 16 déc. 2026) ; 4.40.0 : le match à cartes en onglets (Glace, Sommaire, Stats), les joueurs sous la glace (JP, 16 déc. 2026) ; 4.39.0 : dix-huit cartes pour l'équipe variée (les ouvriers, les métiers oubliés) ; 4.38.0 : les cartes branchées sur tes joueurs (le métier qui rend forte, les arrêts vides remplis, les jambes) ; 4.37.0 : la glace debout au match à cartes, les cartes déposées dessus (JP, 15 déc. 2026) ; 4.50.0 : patineurs animés dans huit directions. 4.49.0 : la dette et La séquence de sa vie, carte de run de la bêta (JP, 16 déc. 2026 : partir de maths qui existent) ; 4.46.0 : Sur glace, 10 % plus lent, des joueurs différenciés au patin et au lancer, une caméra calme qui suit ton joueur (JP, 16 déc. 2026)
const COQUILLE = `${VERSION}-coquille`;
const PORTRAITS = `${VERSION}-portraits`;
const PORTRAITS_MAX = 600;   // à peu près deux ligues de visages
// Les visages recadrés, les écussons et les photos d'action (img/, S78) : hors du préfixe « cap82- », donc gardés
// d'une version à l'autre. Son NOM change quand les images changent (S80 : les portraits passent de 192 à 320 px,
// JP : *les photos des joueurs sont floues*) — sinon l'ancien tiroir servirait les vieilles images pour toujours.
// L'activation jette tout autre tiroir « cap82img- » : ceux de l'application Android (web seulement depuis le
// 4 nov. 2026) partent ainsi d'eux-mêmes.
const VISAGES = 'cap82img-visages-320';

const FICHIERS = [
  './', 'index.html', 'style.css', 'site.webmanifest', 'favicon.svg',
  'icon-180.png', 'icon-192.png', 'icon-512.png',
  // Le graphe de modules AU COMPLET : ils sont importés statiquement, donc un
  // seul qui manque casse le premier `import` et la page ne démarre pas.
  // `scripts/check_coquille.mjs` le vérifie, il ne se relit pas.
  'js/game.js', 'js/sim.js', 'js/ratings.js', 'js/data.js', 'js/logos.js',
  'js/traits.js', 'js/recit.js', 'js/causes.js', 'js/direct.js', 'js/glace.js', 'js/bilan.js', 'js/actes.js',
  'js/entracte.js',
  'js/profil-style.js', 'js/impact.js',
  'js/equipes.js', 'js/saison.js', 'js/faits.js', 'js/histoires.js', 'js/pronostic.js', 'js/coquille.js', 'js/gerant.js', 'js/commentaire.js',
  'js/cartes.js', 'js/franchises.js', 'js/identites.js', 'js/greffes.js', 'js/table.js', 'js/plateau.js', 'js/tournoi.js', 'js/sons.js', 'js/sons-glace.js', 'js/plein-ecran.js', 'js/sprites.js', 'js/foulees.js', 'js/gestes-glace.js', 'js/mise-a-jour.js', 'js/version.js',
  'js/sauvegardes.js', 'js/synchro.js', 'js/qr.js', 'js/menu.js', 'js/garde.js', 'js/pile.js', 'js/glisser.js', 'js/manette.js', 'js/rogue.js', 'js/mouvement.js', 'js/ouverture.js', 'js/rarete.js', 'js/banque.js', 'js/pieces.js', 'js/coachs-reels.js', 'js/apres-match.js', 'js/panel-tv.js', 'js/vie-gm.js', 'js/coachs.js', 'js/club.js', 'js/packs.js',
  'js/cartable.js', 'js/logos_locaux.js', 'js/exhibition.js', 'js/roles_ref.js', 'js/niveaux.js', 'js/effets.js', 'js/util.js',
  'js/actions.js',
  // 1.0 (J3-6) : js/game.js découpé ; ces modules sont importés par lui (ou chargés à la demande).
  'js/run.js', 'js/run-jeu.js', 'js/arret.js', 'js/carte-jeu.js', 'js/run-scenes.js', 'js/partie.js', 'js/repechage.js', 'js/alignement.js', 'js/deposer.js', 'js/joueurs.js', 'js/fiche.js', 'js/banc.js', 'js/modes-table.js', 'js/charge-table.js',
  'js/physique.js', 'js/sur-glace.js', 'js/arena-art.js', 'js/arena-props.js', 'js/glace-camera.js', 'js/glace-ia.js', 'js/formation.js', 'js/cotes-sur-100.js',
  // Le match à cartes, un essai du menu, chargé au clic.
  'js/combat.js', 'js/match-cartes.js', 'js/collection.js', 'js/geographie.js', 'js/origines.js',
  'data/trophees.js', 'data/reputations.js', 'data/index.json', 'data/seed.json', 'data/portraits.json', 'data/actions.json', 'data/recrues.json', 'data/origines.json', 'data/cartes-absorbees.json', 'data/coachs.json',
  'fonts/BarlowCondensed-600-latin.woff2', 'fonts/BarlowCondensed-600-latin-ext.woff2',
  'fonts/BarlowCondensed-700-latin.woff2', 'fonts/BarlowCondensed-700-latin-ext.woff2',
  'fonts/BarlowCondensed-800-latin.woff2', 'fonts/BarlowCondensed-800-latin-ext.woff2',
  'fonts/Manrope-latin.woff2', 'fonts/Manrope-latin-ext.woff2',
  // Les polices des séries de cartes (style.css, une voix par année).
  'fonts/AbrilFatface-400-latin.woff2', 'fonts/AlfaSlabOne-400-latin.woff2', 'fonts/Anton-400-latin.woff2', 'fonts/ArchivoBlack-400-latin.woff2', 'fonts/BebasNeue-400-latin.woff2', 'fonts/BigShouldersDisplay-700-latin.woff2', 'fonts/Bungee-400-latin.woff2', 'fonts/Exo2-800i-latin.woff2', 'fonts/Graduate-400-latin.woff2', 'fonts/Kanit-900i-latin.woff2', 'fonts/Michroma-400-latin.woff2', 'fonts/Monoton-400-latin.woff2', 'fonts/Orbitron-700-latin.woff2', 'fonts/Oswald-500-latin.woff2', 'fonts/PlayfairDisplay-700-latin.woff2', 'fonts/PlayfairDisplay-700i-latin.woff2', 'fonts/Rajdhani-700-latin.woff2', 'fonts/Righteous-400-latin.woff2', 'fonts/RussoOne-400-latin.woff2', 'fonts/Teko-500-latin.woff2', 'fonts/Ultra-400-latin.woff2',
  'fonts/NotoEmoji-1.woff2', 'fonts/NotoEmoji-2.woff2', 'fonts/NotoEmoji-3.woff2', 'fonts/NotoEmoji-4.woff2',
  'fonts/NotoEmoji-5.woff2', 'fonts/NotoEmoji-6.woff2', 'fonts/NotoEmoji-7.woff2', 'fonts/NotoEmoji-8.woff2',
  'fonts/NotoEmoji-9.woff2',
];

self.addEventListener('install', ev => {
  ev.waitUntil(
    caches.open(COQUILLE)
      // Un fichier qui manque ne doit pas empêcher les autres d'entrer.
      .then(c => Promise.allSettled(FICHIERS.map(f => c.add(new Request(f, { cache: 'reload' })))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('cap82-') && !k.startsWith(VERSION)) || (k.startsWith('cap82img-') && k !== VISAGES)).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const estPortrait = url => url.hostname === 'assets.nhle.com';
const estVisage = url => url.origin === self.location.origin && url.pathname.includes('/img/');
// Les shards d'une saison, eux seuls : IndexedDB les garde déjà avec la
// version des cotes dans sa clé, et en préécrire 55 coûterait des mégaoctets
// à la première visite. `data/seed.json` n'en est PAS un — c'est le filet
// hors ligne de js/data.js, donc il passe par la coquille.
const estShard = url => url.pathname.includes('/data/seasons/');

/*
 * LE RÉSEAU D'ABORD, ET JAMAIS LE CACHE HTTP (1er nov. 2026 ; JP : *quand on republie, le browser utilise souvent
 * l'ancienne version un temps crisse*). GitHub Pages sert chaque fichier avec `max-age=600` : un `fetch` ordinaire le
 * reprenait du cache du navigateur sans demander au serveur, et la page mélangeait l'ancienne version et la neuve.
 * `no-cache` revalide chaque fichier (un 304 quand il n'a pas bougé) : la page charge toujours ce que le serveur sert.
 * Une navigation ne prend pas d'options : on la refait à son adresse.
 */
async function reseauDabord(req) {
  const cache = await caches.open(COQUILLE);
  try {
    const rep = await fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' }));
    if (rep && rep.ok) cache.put(req, rep.clone());
    return rep;
  } catch {
    const enCache = await cache.match(req, { ignoreSearch: true });
    if (enCache) return enCache;
    // Une navigation vers n'importe quelle adresse de la portée retombe sur la page.
    if (req.mode === 'navigate') {
      const page = await cache.match('index.html') || await cache.match('./');
      if (page) return page;
    }
    throw new Error('hors ligne');
  }
}

async function cacheDabord(req) {
  const cache = await caches.open(PORTRAITS);
  const enCache = await cache.match(req);
  if (enCache) return enCache;
  const rep = await fetch(req);
  // Les portraits arrivent opaques (pas de CORS) : on ne peut pas lire leur
  // statut, on garde ce qui arrive et on borne le tiroir.
  if (rep && (rep.ok || rep.type === 'opaque')) {
    cache.put(req, rep.clone());
    const cles = await cache.keys();
    if (cles.length > PORTRAITS_MAX) await Promise.all(cles.slice(0, cles.length - PORTRAITS_MAX).map(k => cache.delete(k)));
  }
  return rep;
}

/* Un visage ou un écusson du jeu : le tiroir d'abord, puis le réseau (et on le garde). */
async function visage(req) {
  const cache = await caches.open(VISAGES);
  const enCache = await cache.match(req, { ignoreSearch: true });
  if (enCache) return enCache;
  try {
    const rep = await fetch(req);
    if (rep && rep.ok) cache.put(req, rep.clone());
    return rep;
  } catch {
    // Hors ligne et pas encore gardé : l'image se retire d'elle-même (`onerror`).
    return Response.error();
  }
}

/*
 * TOUS LES VISAGES ET LES ÉCUSSONS, UNE FOIS (S78). JP : *premier opening du
 * jeu, télécharger toutes les faces et logos sur le device*. La page envoie la
 * liste ; on ne demande que ce qui manque, par paquets, et on répond quand
 * c'est fait. Coupé en route (onglet fermé), le prochain lancement reprend
 * là où on était.
 */
async function precharger(urls, cle, client) {
  const cache = await caches.open(VISAGES);
  const deja = new Set((await cache.keys()).map(r => new URL(r.url).pathname));
  const reste = urls.filter(u => !deja.has(new URL(u, self.registration.scope).pathname));
  for (let i = 0; i < reste.length; i += 24) await Promise.allSettled(reste.slice(i, i + 24).map(u => cache.add(u)));
  if (client) client.postMessage({ visagesPrets: cle, nouveaux: reste.length });
}
self.addEventListener('message', ev => {
  const d = ev.data;
  if (d && Array.isArray(d.precharger)) ev.waitUntil(precharger(d.precharger, d.cle, ev.source));
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (estPortrait(url)) { ev.respondWith(cacheDabord(req)); return; }
  if (estVisage(url)) { ev.respondWith(visage(req)); return; }
  if (url.origin !== self.location.origin) return;
  if (estShard(url)) return;
  if (url.pathname.endsWith('/sw.js')) return;   // la version que le menu relit (js/mise-a-jour.js) : le réseau seul, rien au cache
  ev.respondWith(reseauDabord(req));
});

