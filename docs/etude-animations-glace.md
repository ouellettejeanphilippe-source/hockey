# Sur glace : mieux animer les joueurs, trois voies (étude, 19 déc. 2026)

JP, 19 déc. 2026 : *voir comment mieux animations, soit créer des sprites supplémentaires à créer avec générateur d'image ou bien, modèles 3D*. Sa direction pour le mode : *faut vraiment que ça feel comme NHL 94*, *une twist 60 fps 2026*, *pas de texte par dessus le jeu, visuel plus clean et lisible*. Règle ferme : de NHL 94, le feel et l'idée seulement, jamais ses sprites, son code ni sa musique.

**Les réponses de JP (19 déc., docs/decisions.md)** : décider d'abord ce qu'on veut, puis la méthode ; *moins arcade* (les échos, les traînées et les éclats de la voie A partent) ; le dessin réduit une fois et lissé (#593) ; de NHL 94 le niveau, jamais les sprites. **La suite est le cahier des sprites : [docs/cahier-sprites-glace.md](cahier-sprites-glace.md).**

**C'est une étude : rien ne change dans le jeu.** Les essais sont dans `prototypes/glace-animations/`, les captures (390 × 844, 3 px par point) dans `docs/etude-animations-glace/`. Un autre chantier touche en même temps la physique et les tailles du filet, du gardien et des joueurs : cette étude n'y touche pas, et ses chiffres de taille sont ceux de `main` au 19 déc.

## 1. L'état aujourd'hui

### Comment un joueur est dessiné

Des **sprites en pixels, sur un canvas 2D**, teints aux couleurs du club au moment de les dessiner. Deux systèmes vivent ensemble :

| Planche | Fichier | Ce qu'elle tient | Poids (brut / gzip) |
|---|---|---|---|
| **Les planches de 96 px** (celles qu'on voit) | `js/foulees.js` | La foulée et trois gestes : **5 vues** (S, N, E, SE, NE) × **9 images** (6 temps de foulée + charge, tir, freinage) = 45 dessins de 96 × 96 | 83 Ko / 27 Ko |
| | `js/gestes-glace.js` | 8 poses du patineur × 5 vues (chute, relevé, échec, passe, protège, fête, harpon, repos) et 4 du gardien × 3 vues (garde, papillon, mitaine, bloqueur) = 52 dessins | 134 Ko / 48 Ko |
| **La première planche** (le repli) | `js/sprites.js`, écrite par `scripts/sprites/rendu.mjs` | Un joueur en volumes 3D posé en code et rastérisé en 32 × 48 : 19 poses × 8 directions × 2 mains, le gardien 4 × 4 | 174 Ko / 43 Ko |

Chaque pixel est une **lettre** (`k` contour, `J j d c` le chandail en trois tons et son contour, `T` la bande, `H h` le casque…), et `teintesDe` (js/sur-glace.js) donne la couleur de chaque lettre selon le club. C'est ce qui rend les 55 saisons de chandails gratuites : un dessin, toutes les couleurs. Toute voie nouvelle doit garder ça.

- **Les directions** : huit, faites de cinq vues et de trois miroirs (`VUES`, `dessinerFoulee`). Le miroir change la main du bâton ; le code le rattrape au sud et au nord seulement.
- **La foulée** : la phase du moteur (`s.foulee`) choisit l'image ; huit temps lus sur **six images** (`CYCLE = [0,1,2,1,3,4,5,4]`). Pendant la foulée, le manche est un **trait de code** (`baton()`), pas un pixel du dessin : la lame suit le moteur.
- **La taille au téléphone** : 20 px CSS par mètre à 390 px (`LISIBLE` 36 px / `TAILLE_JOUEUR` 1,8 m), le joueur fait environ 36 px CSS de haut ; sa case de 96 px est dessinée en **49 px CSS, soit 147 px d'appareil** à 3 × : une réduction de 1,53 au plus proche (`imageSmoothingEnabled = false`). Des pixels du dessin sautent, d'autres doublent : les contours et les lames scintillent quand le joueur bouge (la colonne « Aujourd'hui » de [a-planche.png](etude-animations-glace/a-planche.png), le zoom).
- **Le coût** : une copie d'image en cache par joueur et par image ; 0,18 ms pour 12 joueurs sur l'ordinateur de mesure (processeur seul ; un téléphone moyen, 5 à 8 fois plus lent, ≈ 1 à 1,5 ms des 16,7 d'une image à 60 Hz). Ce n'est pas là que le jeu manque d'images par seconde.

Le jeu au téléphone, aujourd'hui : [jeu-aujourdhui-1.png](etude-animations-glace/jeu-aujourdhui-1.png), [jeu-aujourdhui-2.png](etude-animations-glace/jeu-aujourdhui-2.png).

### Ce qui est animé, et ce qui ne l'est pas

| Moment | Aujourd'hui | Images |
|---|---|---|
| Patiner | la foulée, lue sur la phase du moteur | 6 (8 temps) |
| Glisser (il ne pousse plus) | le temps 0 de la foulée, figé | 1 |
| **Virer** | **une image de la foulée figée** (`GESTES.virageD` = 4, `virageG` = 1), le corps droit : rien ne se couche dans le virage | 1 |
| Freiner (l'arrêt hockey) | une image, la neige qui gicle (`neige`) | 1 |
| Charger le tir, tirer | une image chacun ; le tir tient 320 ms | 1 + 1 |
| Passer | une image, 240 ms | 1 |
| **Recevoir une passe** | **rien** : la foulée continue | 0 |
| La mise en échec | une image pendant l'élan | 1 |
| Tomber, se relever | une image couchée qui glisse, une image sur un genou (les 0,24 dernières s) | 1 + 1 |
| Le harpon, protéger | une image chacun | 1 + 1 |
| **Le gardien qui glisse** | **la garde, immobile, déplacée** | 1 |
| Le papillon, la mitaine, le bloqueur | une image chacun, posée d'un coup (pas de descente) | 1 chacun |
| La célébration | le buteur : une image (`fete`) ; les coéquipiers patinent jusqu'à lui (`CELEBRATION`) | 1 |

Ce qui manque le plus au *feel* : **toute transition**. Un geste, c'est une image qui en remplace une autre. Le tir n'a ni anticipation ni suivi distincts, le virage n'a pas de penche, le gardien ne descend pas en papillon, il y apparaît.

Une trouvaille en passant, à ne pas toucher ici : `js/sprites.js` (43 Ko gzip) n'est plus atteint par aucune pose du jeu : toutes existent dans les planches de 96 px, et le repli de `gesteSurGlace` ne sert, selon son commentaire, qu'à « une ancienne reprise ».

## 2. Trois voies, chiffrées

### Ce que font les jeux de sport récents

- **Super Blood Hockey** (Loren Lemcke, seul) : du pixel art dessiné à la main, petits sprites, lisibilité par la couleur ([Steam](https://store.steampowered.com/app/532190/), [itch.io](https://lorenlemcke.itch.io/super-blood-hockey)). Aucune source publique sur son nombre d'images.
- **Tape to Tape** (un roguelite de hockey) : l'aréna est un modèle 3D, les joueurs des sprites « poupées de papier » ; PC Gamer le décrit « dans le style de NHL 94 » ([PC Gamer](https://www.pcgamer.com/tape-to-tape-kickstarter/), [Steam](https://store.steampowered.com/app/1771460)).
- **Retro Bowl** (New Star Games) : de petits joueurs en pixels dessinés par un artiste, John Savage, dont les animations « ont amené le visuel à un autre niveau » selon le studio ([PocketGamer.biz](https://www.pocketgamer.biz/interview/77507/new-star-games-simon-read-retro-bowl-making-of/)).
- **Hockey Legends** (Anvil Tree Games, solo) : un jeu de hockey 16 bits qui a remplacé ses sprites 2D par des modèles 3D riggés et animés ([devlog « 2D to 3D »](https://frost914.itch.io/hockey84/devlog/530619/2d-to-3d)).
- **Dead Cells** (Motion Twin) : la référence de la voie précalculée. Un seul artiste a modelé et animé ses personnages en 3D, puis les a rendus en sprites de pixels image par image, normales comprises ([Thomas Vasseur, « Using a 3D pipeline for 2D animation in Dead Cells », Game Developer, repris ici](https://www.jikguard.com/news/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-dead-cells) ; [les développeurs sur Steam](https://steamcommunity.com/app/588650/discussions/0/2741975115060630076) ; [80.lv](https://80.lv/articles/case-study-dead-cells-character-art-pipeline)). Des outils libres font la même chose ([spritec](https://docs.rs/crate/spritec/0.1.0/source/README.md), [Blender to Pixels](https://astropulse.itch.io/blender-to-pixels)).
- **NHL 94** lui-même, pour mémoire (`scripts/sprites/RECHERCHE.md`, des chiffres seulement) : 44 images par direction pour un patineur, toutes stockées en 8 directions, une image tenue au moins 67 ms.

Le constat commun : à 30 px de haut, le *feel* vient du **nombre de poses de transition** et de leur **minutage**, pas du détail du dessin.

### (a) Mieux animer ce qui existe, en code

Les mêmes 97 dessins, et du code autour : la penche, l'écrasement, les arcs, les traces, l'ombre.

- **Poids à télécharger** : 0 Ko.
- **Coût par image** : mesuré dans le prototype, 12 joueurs avec tous les effets : **0,42 ms au lieu de 0,18** (processeur, ordinateur de mesure) ; au téléphone, de l'ordre de 2 à 3,5 ms sur 16,7. Les traces et la neige sont de petits traits, rien d'alloué par image dans une vraie version.
- **Travail** : 1 à 2 jours pour l'agent, sans artiste. Tout se juge en captures et au doigt.
- **Risques** : faible. Le moteur n'en sait rien (la règle du mode : la penche, la traînée sont de l'image) ; l'empreinte des matchs ne bouge pas. Ce que la voie A ne peut pas faire : une pose qui n'existe pas (recevoir, le gardien qui glisse, le papillon qui descend). Elle les **suggère** (la penche, l'écrasement), elle ne les dessine pas.
- **À 390 px** : la penche (≈ 10° dans un virage serré) et l'écrasement de 5 % au coup de patin se voient très bien ; l'arc du bâton tient deux images (33 ms), assez pour qu'on « sente » le tir sans le lire ; les traces de lames sont ce qui ressemble le plus à une *twist 2026* propre, sans un mot sur la glace.
- **Chandails, hors ligne** : rien ne change.

### (b) Des feuilles de sprites faites avec un générateur d'image

- **La cohérence** est le point faible connu : générer huit images d'un joueur donne « huit concepts différents plutôt qu'un personnage en huit poses » ([Apatero, ComfyUI](https://www.apatero.com/blog/generate-clean-spritesheets-comfyui-guide-2025)). Les outils dédiés de 2026 la promettent : PixelLab (squelette, 4 ou 8 directions, style imposé par une image de référence, ≈ 12 $/mois) ([pixellab.ai](https://pixellab.ai/)), Ludo.ai, Scenario, Sloyd ([comparatif Ludo](https://ludo.ai/compare/best-ai-sprite-generators)) ; aucune mesure indépendante ne le confirme, et les guides eux-mêmes recommandent un flux hybride (le squelette ou la main pour tenir les images entre elles) ([Abratabia](https://abratabia.com/ai-game-art/ai-sprite-sheets.php)).
- **Comment s'y prendre quand même** : (1) une image de référence du joueur, validée ; (2) chaque pose demandée **avec un guide de pose** (une silhouette rendue par `rendu.mjs` ou par le prototype 3D, en ControlNet ou en image de référence), jamais du texte seul ; (3) le chandail demandé en **magenta pur, plat, sans logo** ; (4) un script ramène chaque pixel à la lettre la plus proche de la palette (`k`, `J j d c`, `T`, `H h`, `P p`, `S s`…) : le magenta devient `J`, et la teinte du club se pose comme aujourd'hui ; (5) le nettoyage à la main, image par image (les contours, les membres d'un pixel, les tons qui dérivent).
- **Le volume** : pour couvrir les trous du tableau (le virage couché, la glisse, l'arrêt en 3 temps, le tir en 4, la passe en 3, recevoir 2, l'échec 3, la chute 4, le relevé 3 ; le gardien qui glisse 2, le papillon en 3, la mitaine 3, le bloqueur 3 ; la célébration 4) : **≈ 45 poses × 5 vues ≈ 225 images**.
- **Poids** : à 96 px en lettres, 0,6 à 0,9 Ko gzip par image (les planches d'aujourd'hui) : **≈ 140 à 200 Ko gzip** de plus.
- **Coût par image** : le même qu'aujourd'hui (une copie en cache).
- **Travail** : la génération est rapide ; le nettoyage ne l'est pas : 5 à 15 min par image pour quelqu'un qui sait faire du pixel, **20 à 55 heures** pour 225 images. L'agent peut faire la quantification et un premier nettoyage ; le résultat sans œil humain sera moins propre que les planches actuelles.
- **Risques** : la dérive entre deux images (la taille de la tête, l'épaisseur du trait) qui fait « trembler » l'animation ; un modèle entraîné sur des jeux de sport peut ressortir une silhouette trop proche d'un jeu existant (aucune invite ne nomme un jeu ; chaque image se relit) ; **la licence** : la plupart des outils cèdent l'usage commercial des images, mais une image générée sans apport humain suffisant n'est pas protégée par le droit d'auteur aux États-Unis ([Copyright Office, partie 2, janv. 2025](https://www.copyright.gov/newsnet/2025/1060.html)) et le droit canadien exige un auteur humain ([Bibliothèque du Parlement, HillNotes, oct. 2025](https://hillnotes.ca/2025/10/27/copyright-and-artificial-intelligence/)) : n'importe qui pourrait les reprendre. Pour un jeu gratuit, ce n'est pas bloquant ; le nettoyage à la main ajoute justement l'apport humain.
- **À 390 px** : une image de 96 px réduite à 49 px perd ce que le générateur ajoute de fin ; seule la silhouette compte.
- **L'essai** : l'outil `generate_image` de cette session a répondu « Invalid credential » aux deux premières demandes ; je ne l'ai pas relancé. Les invites exactes sont plus bas (§ 3b), prêtes à lancer.

### (c) Des modèles 3D

**(c1) En temps réel** (three.js) :

- **Poids** : three.js r170, un fichier, **692 Ko brut, 172 Ko gzip** (r180 : 720 Ko en deux fichiers, 180 Ko gzip), plus un modèle `.glb` riggé et ses clips, 100 à 300 Ko compressé : **≈ 300 à 500 Ko gzip**, à copier dans le dépôt et dans `sw.js` pour la PWA hors ligne. Aujourd'hui, tous les sprites font 75 Ko gzip.
- **Coût** : le prototype (12 joueurs en primitives, contour en coque) fait **457 appels de dessin et 44 000 triangles** par image ; sur la carte graphique de l'ordinateur de mesure, il tient la cadence de l'écran sans effort (rien de représentatif d'un téléphone). Un vrai modèle fusionné ferait 1 ou 2 appels par joueur (≈ 30) ; le squelette se calcule au processeur, 12 × ≈ 20 os, ce que les téléphones moyens tiennent ([forum three.js : ≈ 20 à 30 os par modèle au téléphone](https://discourse.threejs.org/t/tips-for-optimizing-skinned-boned-characters/47326)). La batterie : une scène WebGL à 60 Hz en continu, plus le canvas 2D de l'aréna.
- **Travail** : gros. Un modèle de hockeyeur (Blender), son rig, et **des animations de patin qui n'existent nulle part en libre** : Mixamo et Quaternius ont de la course, pas de foulée de patin, pas de lancer frappé. Ou on anime en code (le prototype le fait, grossièrement), ou on anime à la main.
- **Risques** : (1) **la licence de Mixamo** permet un jeu commercial mais **interdit de distribuer les fichiers bruts** ([FAQ Adobe](https://helpx.adobe.com/ca/creative-cloud/faq/mixamo-faq.html), [forum Adobe](https://community.adobe.com/t5/mixamo-discussions/mixamo-faq-licensing-royalties-ownership-eula-and-tos/td-p/13234775)) ; or un site statique sert son `.glb` à qui le demande. Les packs de Quaternius sont CC0 ([Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html)), sans patin. (2) **La perspective** : à la vraie plongée du jeu (26° de la verticale), un modèle honnête se voit presque du dessus ([c-planche-sans-triche.png](etude-animations-glace/c-planche-sans-triche.png)) ; les sprites 16 bits trichent (le joueur dessiné à ≈ 60°). Le prototype bascule chaque joueur de 34° loin de la caméra autour de ses patins pour le dresser ([c-planche.png](etude-animations-glace/c-planche.png)) : ça marche, mais c'est une triche à régler pour chaque geste (un joueur couché, une mise en échec). (3) **La rupture de style** : la glace, la foule, les filets, l'arbitre sont des pixels 2D ; des joueurs 3D par-dessus, même pixelisés, ne sont plus du même monde, sauf à refaire l'aréna.
- **À 390 px** : rendu à 260 × 562 puis agrandi au plus proche, le joueur fait ≈ 25 px de rendu ; ça se lit ([c-temps-reel.png](etude-animations-glace/c-temps-reel.png)), et la rotation est continue (plus de « saut » entre deux des huit directions) ; le visage et le chandail se perdent.
- **Chandails** : une couleur par matière, trivial ; le liseré et la bande demandent une texture par club.

**(c2) Précalculé en planches** (le rendu se fait une fois, hors du jeu, puis ce sont des sprites ordinaires) :

- **Le dépôt le fait déjà.** `scripts/sprites/rendu.mjs` est exactement ça : un joueur en volumes (un squelette, de la cinématique inverse), posé en code image par image, rendu de trois quarts en lettres de la palette. C'est lui qui a écrit `js/sprites.js` (l'essai A « trapu » choisi par JP le 16 déc.), avant que les planches de 96 px dessinées ne le remplacent à l'écran le même jour.
- **Poids** : celui de sprites ordinaires, ≈ 0,6 à 0,9 Ko gzip par image à 96 px : les 225 images de la voie B, **≈ 140 à 200 Ko gzip**.
- **Coût par image** : celui d'aujourd'hui.
- **Cohérence** : **parfaite par construction** : le même modèle dans les huit directions et toutes les poses, la même lumière, la même palette ; et les huit directions rendues pour de vrai (plus de miroir qui change la main du bâton). Les chandails se teignent comme aujourd'hui (les lettres).
- **Travail** : 3 à 5 jours pour l'agent : remonter `rendu.mjs` à la case de 96 px et au rendu des planches actuelles (le contour, les trois tons, les proportions), puis écrire les poses-clés (≈ 45) en code ; ou faire le même rendu avec three.js dans une page qu'on capture (le prototype de la voie C en montre le début : [c-planche.png](etude-animations-glace/c-planche.png), 8 directions × 4 temps).
- **Risques** : le look « rendu 3D » à côté des planches dessinées : si les deux se mélangent sur la glace (des poses dessinées et des poses rendues), la différence se verra. Il faut soit rendre **toutes** les poses par le modèle (et remplacer les 97 dessins), soit faire passer le modèle au style des dessins et le juger côte à côte avant d'aller plus loin. La licence : aucune (tout est écrit ici).

### En une table

| | (a) Code | (b) Générateur | (c1) 3D temps réel | (c2) 3D précalculée |
|---|---|---|---|---|
| Poids de plus | 0 | ≈ 140–200 Ko gzip | ≈ 300–500 Ko gzip | ≈ 140–200 Ko gzip |
| Coût par image (téléphone) | +1 à 2 ms | = | WebGL en continu, ≈ 30 appels si fusionné | = |
| Poses nouvelles | aucune (suggérées) | oui, ≈ 225 | toutes, continues | oui, ≈ 225 |
| Cohérence entre images | = aujourd'hui | faible, nettoyage à la main | parfaite | parfaite |
| 55 saisons de chandails | = | via le masque magenta → lettres | couleurs par matière | = (les lettres) |
| Travail | 1–2 j agent | 20–55 h de nettoyage humain | semaines, animations de patin à faire | 3–5 j agent, plus le jugement du style |
| Risque principal | aucun | la dérive, la licence floue | Mixamo, la perspective, la rupture de style | le look rendu vs dessiné |

## 3. Les essais

### (a) Le prototype en code

`prototypes/glace-animations/a-code.html` (servir la racine du dépôt). Les **vraies planches du jeu**, rien de dessiné de plus : en haut comme le jeu les dessine aujourd'hui, en bas avec la voie A. Un joueur patine vers le haut, vire à droite, freine, charge et tire, en boucle. `?planche` fige les moments clés ; `?banc` mesure le coût.

Ce que la voie A ajoute, chaque chose en une fonction de `a-code.js` : la planche **réduite une fois** à sa taille en pixels de l'appareil (lissée) au lieu de 1,53 × au plus proche ; la **penche** dans le virage, autour des patins, et **la foulée qui continue** (les croisés) au lieu d'une image figée ; le **rebond** au coup de patin (un triangle : descend vite, remonte lentement) ; au **freinage**, le corps qui se retient en arrière, la neige et deux traces en travers ; au **tir**, l'anticipation tassée, un arc mince du bâton sur deux images, la fente en avant, un éclat à la lame, la rondelle et sa traînée ; les **traces de lames** qui s'effacent en 2,5 s ; deux **échos** du joueur au-dessus de 6 m/s ; l'**ombre** étirée par la vitesse.

- [a-planche.png](etude-animations-glace/a-planche.png) : six moments, aujourd'hui à gauche, voie A à droite, à l'échelle du jeu puis × 3.
- [a-anime.png](etude-animations-glace/a-anime.png) : une image de l'animation.

**Ce qui marche** : la penche et la foulée qui continue changent le virage du tout au tout ; les traces de lames et la neige donnent du poids au freinage sans un mot ; la traînée de la rondelle fait sentir le tir. **Ce qui marche moins** : la réduction lissée est plus propre mais un peu plus molle qu'un vrai pixel net (le pixel parfait demanderait un multiple entier : 2 px d'appareil par pixel de dessin, soit un joueur de 64 px CSS, ou des planches redessinées à ≈ 48 px) ; les échos encombrent quand trois joueurs se croisent (je les laisserais de côté) ; l'arc du bâton est une forme, pas un dessin : à juger en mouvement.

### (b) Le générateur d'image

L'outil a refusé (« Invalid credential ») ; aucune image n'a été générée, je n'ai donc **rien à dire honnêtement sur la cohérence obtenue**. Les invites, à lancer telles quelles (aucune ne nomme un jeu, un club, un joueur ni une marque) :

Le style, ajouté à chacune :

> 16-bit pixel art game sprite, single character, seen from above at a three-quarter top-down angle (camera about 60 degrees down), chunky stocky proportions, flat color shading with three tones per material, dark outline, no anti-aliasing, crisp square pixels, centered on a plain flat solid light-grey background (#C8C8C8), no ground, no shadow, no text, no numbers, no logos, no crest, no brand marks.

1. **Le patineur de référence** : *An ice hockey skater gliding forward, body leaning forward, knees bent, both hands on the stick, stick blade on the ice in front. He faces toward the lower-right of the image (diagonal, toward the camera and to the right). The jersey and socks are one flat pure magenta (#FF00FF) with no stripes and no logo, so the team color can be swapped later; helmet and pants dark grey, gloves dark grey, white skates, light wooden stick with black tape.* + le style.
2. **La même pose, un autre angle** (avec l'image 1 en référence) : *The exact same character as the reference image, same proportions, same palette, same outline thickness, same pose, but now facing toward the upper-left of the image (diagonal, away from the camera, we see his back and the left side).* + le style.
3. **La foulée en quatre temps** (avec l'image 1 en référence) : *A horizontal strip of four frames of the exact same character as the reference image, skating stride cycle facing right (side view from a three-quarter top-down angle): frame 1 left leg pushing out to the side, frame 2 legs together gliding, frame 3 right leg pushing out, frame 4 legs together. Same size and same ground line in every frame, evenly spaced.* + le style.
4. **Le gardien** : *An ice hockey goaltender in the ready stance: crouched, big leg pads together, catching glove open on his right side of the image, blocker and goalie stick in front, mask on. He faces straight down toward the camera. The jersey is one flat pure magenta (#FF00FF) with no stripes and no logo, so the team color can be swapped later; pads, glove and blocker white with light grey shading; mask white.* + le style.

Ce qu'il faudra regarder : la taille de la tête et l'épaisseur du contour de 1 à 2 et dans les quatre temps de 3 ; si le magenta reste plat (sans dégradé, sinon le masque bave) ; la ligne du sol d'un temps à l'autre (sinon le joueur « saute »).

### (c) Le prototype 3D

`prototypes/glace-animations/c-3d.html` : three.js chargé d'un CDN (dans le jeu, il faudrait le copier). Douze joueurs faits de primitives (capsules, boîtes), **aucun modèle téléchargé, aucune animation de Mixamo** : la foulée, la penche et le bâton sont animés en code. Trois tons (`MeshToonMaterial`), un contour en coque inversée, la caméra orthographique du jeu (26°), rendu à 1 pixel pour 1,5 px CSS puis agrandi au plus proche. `?planche` montre la voie précalculée (8 directions × 4 temps à l'échelle du jeu, puis grossis) ; `?triche=0` enlève la bascule.

- [c-temps-reel.png](etude-animations-glace/c-temps-reel.png) : 10 patineurs et 2 gardiens en temps réel.
- [c-planche.png](etude-animations-glace/c-planche.png) : la planche précalculée, avec la triche de 34°.
- [c-planche-sans-triche.png](etude-animations-glace/c-planche-sans-triche.png) : la même à la vraie plongée : des casques vus du dessus.

**Ce qui marche** : huit directions vraies et cohérentes en une heure, la rotation continue, la couleur par club gratuite. **Ce qui ne marche pas encore** : un modèle de primitives fait jouet à côté des planches dessinées ; à 25 px, il faut des proportions exagérées (la tête, les gants, le bâton) comme dans `rendu.mjs` ; le bâton, mince, disparaît par moments.

## 4. Ma recommandation

**(a) maintenant, puis (c2) pour les poses qui manquent ; pas de 3D en temps réel, pas de générateur comme source.**

1. **La voie A sur les planches d'aujourd'hui** : la réduction propre, la penche et les croisés au virage, le rebond, le freinage (neige, traces, le corps en arrière), le tir en trois temps (anticipation, arc, suivi) avec la rondelle à traînée, les traces de lames ; sans les échos. **0 Ko, +1 à 2 ms au téléphone, 1 à 2 jours.** C'est ce qui rapproche le plus vite du *feel* de NHL 94 (des gestes qui ont un avant et un après) avec la *twist 2026* (les traces, la neige, l'arc), sans un mot sur la glace.
2. **Les poses qui manquent, par le modèle 3D précalculé** (`rendu.mjs` remonté à 96 px, ou un rendu three.js capturé) : recevoir, le tir en 4 temps, le papillon qui descend, la glisse du gardien, la célébration. Cohérent par construction, teint par les lettres, ≈ 0,6 à 0,9 Ko gzip par image, 3 à 5 jours. **À une condition** : juger d'abord, côte à côte, une pose rendue à côté d'une pose dessinée ; si elles jurent, rendre toutes les poses par le modèle plutôt que mélanger.
3. **Le générateur**, seulement comme aide (une référence de style, un dessin de célébration à nettoyer), jamais comme source des cycles : la cohérence d'image en image est le cœur d'une animation, et c'est ce qu'il tient le moins.
4. **Pas de 3D en temps réel** : quatre à six fois le poids de tous les sprites, la perspective à tricher geste par geste, la rupture de style avec l'aréna en pixels, et le piège de licence de Mixamo sur un site statique.

## 5. Les questions pour JP

1. **La voie A sur les planches actuelles, on la fait ?** (a) Oui, tout sauf les échos (recommandé : 1–2 j, 0 Ko) · (b) Oui, avec les échos · (c) Pas maintenant.
2. **Les poses qui manquent (recevoir, tir en 4 temps, papillon qui descend, glisse du gardien, célébration), par quoi ?** (a) Le modèle 3D précalculé en planches, jugé d'abord à côté des dessins (recommandé : 3–5 j agent, ≈ 150 Ko gzip) · (b) Le générateur d'image puis du nettoyage à la main (20–55 h de nettoyage) · (c) Rien de neuf : la voie A suffit.
3. **Le pixel à l'écran** (aujourd'hui, 96 px réduits à 1,53 × au plus proche) : (a) la planche réduite une fois, lissée, comme le prototype (recommandé : rien d'autre à faire) · (b) le pixel net : un joueur grossi à 2 px d'appareil par pixel de dessin (64 px CSS au lieu de 49 ; touche aux tailles, donc avec le chantier en cours) · (c) des planches redessinées à ≈ 48 px.
4. **Le générateur** : (a) tu lances les quatre invites du § 3b, je juge la cohérence sur tes images (recommandé) · (b) on oublie le générateur.
