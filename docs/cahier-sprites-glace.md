# Sur glace : le cahier des sprites (20 déc. 2026)

**Ce qu'on veut, avant de décider comment le faire.** JP, 19 déc. : *décider des sprites avant de les faire* ; *sans tomber dans la simulation, je veux quelque chose de moins arcade un peu* ; *je veux juste niveau similaire de détail, animation, etc.* [que NHL 94] ; *Reprend pas les sprites*. Ce cahier fixe les animations, leurs images, leurs directions, leur taille et le style ; la méthode pour les produire est comparée à part (§ 4) et reste à trancher par JP. **Rien ne se produit en série avant sa réponse.** Aucune image n'a été générée.

Fait avec la commande `asset-spec` du studio, en mode solo (`rigor: minimal`) : les agents `art-director` et `technical-artist` n'ont pas été consultés ; il n'y a pas de bible artistique, les règles de style ci-dessous sont des propositions. Format adapté à nos règles : un document dans `docs/`, pas de `design/assets/`, pas d'invites de génération.

**NHL 94 : des mesures, jamais ses sprites.** Le niveau à atteindre (le nombre d'images, de directions, de couleurs, la taille) vient de mesures : `scripts/sprites/RECHERCHE.md` (des chiffres publics) et les deux rapports de mesure gardés sur la machine de JP. Aucune image, palette ni forme de la ROM n'est dans ce document, dans le dépôt ni dans les captures ; les dessins de la preuve sont rendus par notre propre modèle. (L'extraction locale des sprites de la ROM pour les compter n'est pas allée au bout : le banc des sprites est localisé, son format ne l'est pas ; le détail est dans le relevé local.)

## En dix lignes

1. **La taille** : dessinés 4 fois la taille d'un patineur de NHL 94 (≈ 24 px), soit **≈ 100 px de haut dans une case de 128 × 192** ; affichés 36 px CSS au téléphone avec la caméra actuelle (108 px d'appareil : presque un pour un), 72 px avec « la 94 » du devis V39.
2. **Les directions** : **8 dessinées**, sans miroir, pour le patineur et le gardien (le bâton et la mitaine ont un côté). NHL 94 en stocke 8 aussi.
3. **Le patineur** : 18 animations, **78 images par direction** (NHL 94 : 44 tout compris).
4. **Le gardien** : 9 animations, **30 images par direction** (NHL 94 : ≈ 18).
5. **En tout** : ≈ 864 images ; **≈ 0,7 à 1,7 Mo gzip** (aujourd'hui : 75 Ko), à charger après l'écran titre et à garder hors ligne.
6. **La cadence** : 12 à 15 images par seconde pour les cycles, des poses tenues aux extrêmes ; le jeu reste à 60 Hz.
7. **Le style recommandé : « sobre d'époque »** : des proportions d'adulte (≈ 6 têtes), un contour teinté de la matière qu'il borde (pas de noir partout), des couleurs d'époque un peu ternies, quatre tons par matière, des effets discrets.
8. **Le teint par club** reste un masque : une lettre par matière (le chandail en 4 tons, la bande, le casque, la culotte), la couleur du club posée au jeu ; les 55 saisons gratuites.
9. **Priorité 1**, ce qui manque le plus au feel : virer et croiser, freiner, recevoir, le tir du poignet, le frappé, la mise en échec, la glisse latérale du gardien, son papillon, sa mitaine, la foulée refaite.
10. **La preuve** : la même pose rendue ×4 par notre modèle en volumes, à côté du dessin d'aujourd'hui : **elles ne vont pas ensemble**. Le modèle en primitives fait « pâte à modeler » à cette taille ; le dessin d'aujourd'hui est meilleur. Il faut un vrai dessin (ou un vrai modèle sculpté) pour atteindre ce niveau.

## 1. Les tailles

| | NHL 94 (mesuré, `RECHERCHE.md`) | Aujourd'hui | Le cahier (× 4) |
|---|---|---|---|
| Patineur, de haut | ≈ 24 px, canevas 32 × 32 | ≈ 54 px dans une case de 96 × 96 | **≈ 96 à 100 px**, case **128 × 192**, les patins à (64, 128) |
| Gardien | canevas 23 × 32 | case de 96 | **≈ 92 × 128 px**, case 160 × 192 (les jambières en papillon) |
| Couleurs par sprite | 15 (palette de 16, la 0 transparente) ; l'uniforme : 3 tons de culotte + 3 de chandail | ≈ 20 lettres | **≈ 24 lettres** : chandail 4 tons, bande 2, casque 2, culotte 2, peau 2, gants 2, patin, lame, bâton 2, contour teinté, ombre |
| Affiché, téléphone 390 × 844, caméra actuelle | | 36 px CSS (la case 49 px) | 36 px CSS = **108 px d'appareil, ≈ 1,1 px d'appareil par pixel dessiné** |
| Affiché, caméra « la 94 » (devis V39, #596) | | 72 px CSS | 216 px d'appareil, ≈ 2,2 par pixel dessiné |

**Pourquoi × 4 tombe bien** : au téléphone (3 px d'appareil par point), un joueur de 36 px CSS fait 108 px d'appareil ; un dessin de ≈ 100 px s'y pose presque un pour un, réduit une fois et lissé (la PR #593). À l'ordinateur ou avec « la 94 », il s'agrandit d'à peu près 2, sans perte.

**À accorder avec le chantier des tailles** (les joueurs, le gardien, le filet) : le cahier fixe la taille **dessinée** ; la taille **affichée** suit `TAILLE_JOUEUR` et `LISIBLE` (js/sur-glace.js) et ce que le chantier décidera. Entre 30 et 80 px CSS à l'écran, une case de 128 × 192 reste juste. Le filet n'est pas dans ce cahier : il est dessiné en pixels indexés (`filetIndexe`) et suit `FILET` du moteur. Pas mesuré : la proportion joueur, gardien et filet à l'écran dans NHL 94.

**La caméra « la télé »** du devis V39 (la glace couchée, vue à 49°) verrait les joueurs de beaucoup plus bas : elle demanderait un **second jeu de dessins** (ou une méthode qui re-rend un angle, § 4). C'est une question pour JP (§ 6).

## 2. Les animations

Les directions : 8 pour toutes, sans miroir. « Images » : par direction. La priorité : **P1**, ce qui manque le plus au feel ; P2, ce qui se voit souvent ; P3, rare ; P4, décor. « Aujourd'hui » : ce que les planches de 96 px ont (`js/foulees.js`, `js/gestes-glace.js`), en 5 vues et 3 miroirs.

### Le patineur

| # | Animation | Quand elle joue | Images | Aujourd'hui | Prio |
|---|---|---|---|---|---|
| P-01 | **Patiner** (la foulée) | il pousse (`s.pousse`), la phase du moteur (`s.foulee`) choisit l'image | 8 | 6 images sur 8 temps | P1 |
| P-02 | Glisser | il ne pousse plus, plus de 1,2 m/s | 2 (un léger balancement) | 1 (le temps 0 de la foulée) | P2 |
| P-03 | **Virer et croiser** | virage marqué à vitesse : couché dans la courbe, puis les croisés | 2 + 6 (couché G et D, le cycle des croisés) | 1 image figée, le corps droit | P1 |
| P-04 | **Freiner** (l'arrêt hockey) | `s.freine` à plus de 1,5 m/s | 4 (l'entrée, en travers, la glisse, la sortie) | 1 | P1 |
| P-05 | Reculer | patin arrière (le défenseur qui recule) | 6 (le cycle en C) | aucune (la foulée avant) | P2 |
| P-06 | **Recevoir** une passe | la passe arrive (`passeVers`) | 3 (la lame ouverte, l'amorti, la prise) | aucune | P1 |
| P-07 | Protéger | `s.protege` | 2 | 1 | P3 |
| P-08 | Passer | une passe part | 3 (l'armé court, le balayage, le suivi) | 1 (240 ms) | P2 |
| P-09 | **Tir du poignet** | un tir sans charge | 4 (l'armé, le balayage, le lâcher, le suivi) | 1 (320 ms) | P1 |
| P-10 | **Lancer frappé** | `s.charge`, puis le tir | 6 (la montée, en haut, la descente, l'impact, le suivi, le retour) ; NHL 94 : il part seul 24 à 26 images d'écran après l'appui | 2 (charge, tir) | P1 |
| P-11 | **Lancer la mise en échec** | `s.elan` | 4 (l'élan, l'épaule, l'impact, le suivi) ; NHL 94 : 22 images d'écran, 0,37 s | 1 | P1 |
| P-12 | Recevoir l'échec et tomber | `s.auSol` commence | 4 (la secousse, la bascule, la chute, la glissade au sol) ; NHL 94 : au sol 2,3 à 2,5 s | 1 (couché qui glisse) | P2 |
| P-13 | Se relever | les 0,24 dernières s au sol | 3 (le genou, l'appui, debout) | 1 | P3 |
| P-14 | Harponner | `s.harpon` | 3 | 1 | P3 |
| P-15 | Bloquer un tir | `s.couche` (le plongeon en travers) | 3 (la descente, couché, se relever) | la chute, réutilisée | P3 |
| P-16 | Célébrer | `etat.arret.fete` (le buteur) ; les coéquipiers patinent à lui | 6 (le bâton levé, la glissade sur un genou, le poing) ; NHL 94 : 16 images | 1 | P2 |
| P-17 | La mise au jeu | `etat.mej` : accroupi, le bâton sur la glace, gagner ou perdre | 3 | aucune (le repos) | P2 |
| P-18 | La bagarre | `etat.match.bagarre` | 4 (les gants, la garde, le coup, l'accroché) | l'épaule, réutilisée | P4 |
| | **Total** | | **78** (NHL 94 : 44) | 22 | |

### Le gardien

| # | Animation | Quand elle joue | Images | Aujourd'hui | Prio |
|---|---|---|---|---|---|
| G-01 | La garde (la posture) | rien ne vient | 2 (le poids qui se balance) | 1 | P1 |
| G-02 | **Glisser latéralement** | il suit la rondelle (`GARDIEN.suivi`) | 4 (la poussée en T, la glisse, l'arrêt, le replacement) | aucune (la garde déplacée) | P1 |
| G-03 | **Le papillon** | `Gd.papillon` | 5 (descendre 2, tenir 1, remonter 2) | 1 (tenir, posé d'un coup) | P1 |
| G-04 | **L'arrêt de la mitaine** | un tir haut du côté de la mitaine | 3 ; NHL 94 : une animation d'arrêt de 34 images d'écran, 0,57 s | 1 | P1 |
| G-05 | L'arrêt du bouclier | un tir haut de l'autre côté | 3 | 1 | P2 |
| G-06 | L'arrêt des jambières | un tir bas, le pied qui sort | 3 | aucune | P2 |
| G-07 | Plonger | `Gd.plonge` | 4 (l'élan, le vol, couché, se relever) | la mitaine ou le bouclier, figés | P2 |
| G-08 | Couvrir la rondelle (le gel) | il gèle | 2 | aucune | P2 |
| G-09 | Sortir du filet | il va jouer la rondelle derrière (`GARDIEN.jouer`) | 4 (le cycle de patin du gardien) | aucune | P3 |
| | **Total** | | **30** (NHL 94 : ≈ 18) | 4 | |

**L'arbitre** garde ses neuf poses (`ATLAS_ARBITRE`, js/arena-props.js) : P4, hors de ce cahier.

### Les effets, discrets (moins arcade)

Pas d'échos, pas de traînées criardes, pas d'éclats (le prototype de la voie A les montrait ; ils partent). Gardés, à faible contraste : la neige d'un arrêt (déjà là), une trace de lame pâle qui s'efface, l'ombre au sol sous les patins. Rien d'écrit sur la glace.

## 3. Le style

Trois directions, la même pose rendue par le même modèle, côte à côte à 390 × 844 : [styles.png](cahier-sprites-glace/styles.png).

| | 1 · Sobre d'époque (recommandé) | 2 · 16 bits net | 3 · Peint, sans contour |
|---|---|---|---|
| Proportions | d'adulte, ≈ 6 têtes ; la tête à l'échelle | trapues comme aujourd'hui (la tête × 1,32, les jambes × 0,9) | d'adulte |
| Contour | 1 px, teinté de la matière qu'il borde (le chandail foncé, le pantalon foncé) | noir, partout dehors | aucun : les tons font la forme |
| Tons | 4 par matière, rampe à teinte décalée, contraste doux | 3, francs | 4 à 5, doux |
| Couleurs | d'époque : les couleurs du club ternies de 15 à 20 %, la glace un peu crème | saturées | ternies de 25 % |
| Lisible à 36 px | oui (la silhouette par la couleur et le contour teinté) | le plus lisible | le moins lisible sur la glace blanche (le blanc d'un chandail s'y perd) |
| Feel | crédible, télé des années 80-90 | arcade | illustré |

**L'angle** : comme aujourd'hui et comme les jeux de 16 bits, le joueur est dessiné vu d'environ 60° de la verticale alors que la glace est vue à 26° : une triche (le prototype 3D de l'étude la mesure à 34°). Sans elle, on ne voit que des casques ([c-planche-sans-triche.png](etude-animations-glace/c-planche-sans-triche.png)). Recommandé : la garder.

**Le teint par club** : chaque pixel est une lettre de matière ; `teintesDe` (js/sur-glace.js) pose les couleurs du club au jeu, comme aujourd'hui. Le style 1 ajoute un ton au chandail et teinte le contour d'après la matière voisine, au jeu aussi : une ligne de plus dans `teintesDe`, aucune image de plus par club.

## 4. Les méthodes pour produire ce cahier (question ouverte)

≈ 864 images de 128 × 192, cohérentes entre elles, en 8 directions, teintes par lettres.

| | Ce que ça donne au style 1 | Coût | Risque |
|---|---|---|---|
| **Un pixel artiste** | le meilleur : chaque pose pensée, le détail où il compte (le visage, les gants, la lame) | le plus cher : ≈ 0,5 à 1,5 h par image, **≈ 430 à 1 300 h** pour tout ; **≈ 150 à 450 h** pour la priorité 1 seule (≈ 300 images) | trouver la personne, tenir le style sur des mois ; un contrat qui cède les droits |
| **Un modèle 3D rendu en dessins** | cohérent par construction, 8 directions et tous les angles de caméra gratuits ; **mais notre modèle en primitives ne suffit pas** ([styles.png](cahier-sprites-glace/styles.png), [poses.png](cahier-sprites-glace/poses.png)) : il faut un vrai modèle sculpté et texturé | un modèle (Blender) 20 à 60 h, son rig, 27 animations à la main 40 à 120 h (aucune foulée de patin en libre), le rendu et les lettres 3 à 5 jours de code | le look « rendu » à côté de l'aréna dessinée ; Mixamo est possible ici (seuls les rendus sortent, jamais ses fichiers), mais il n'a pas de patin |
| **Le générateur d'image comme aide** (avec nos dessins d'aujourd'hui en référence, jamais la ROM) | des poses clés vite, à nettoyer | génération rapide, **nettoyage ≈ 10 à 20 min par image, 145 à 290 h** | la tenue d'une image à l'autre (le point faible) ; une image générée peu protégée par le droit d'auteur |
| **Le code sur les dessins actuels** (la voie A, sans les effets criards) | les transitions suggérées (la penche, le rebond), aucun pixel de plus | 1 à 2 jours | ne monte pas à × 4 ni ne crée une pose |
| **L'hybride** : le modèle 3D pour la base (les 8 directions, les entre-deux), un pixel artiste qui repeint les poses clés | le meilleur rapport qualité et cohérence ; c'est la voie de Dead Cells (le rendu 3D) avec une reprise à la main | ≈ la moitié du pixel artiste seul, plus le modèle | deux métiers à coordonner |

**Ma recommandation, si JP veut une méthode** : commencer par **un essai de style** avant toute série : une animation de priorité 1 (la foulée, 8 images) dans une direction, faite par la méthode retenue, posée dans le jeu à 390 × 844, jugée par JP. Pour la série, l'hybride. Et d'abord une question : **d'où viennent les planches de 96 px d'aujourd'hui** (16 déc., quand JP a voulu « intégrer les dessins animés au jeu ») ? Si la même main peut faire ce cahier × 4, c'est la voie la plus courte vers un style qui va avec ce qui existe.

## 5. La preuve

- [styles.png](cahier-sprites-glace/styles.png) : la pose « il glisse vers la droite » rendue × 4 par notre modèle en volumes (`prototypes/glace-sprites/rendu-x4.mjs`, une copie de `scripts/sprites/rendu.mjs`), dans les trois styles, puis à côté du dessin d'aujourd'hui à 36 et à 72 px.
- [poses.png](cahier-sprites-glace/poses.png) : la planche en style 1 : 8 directions, la foulée en 8 temps, virer, freiner, charger, tirer, le gardien.
- [dans-le-jeu.png](cahier-sprites-glace/dans-le-jeu.png) : trois de ces joueurs posés sur une capture du jeu, à 36 px.

**Le verdict, honnête** : à côté des planches d'aujourd'hui, le rendu du modèle en primitives est pauvre (pas de visage, des membres en boudins, le chandail sans pli) et le style ne va pas avec. La preuve dit donc ce que la méthode « modèle 3D » demande vraiment : un modèle fait par quelqu'un qui sait sculpter, pas des capsules. Les tailles, elles, tiennent : 99 px dessinés tombent à ≈ 1,1 px d'appareil par pixel à 36 px CSS.

Les prototypes : `prototypes/glace-sprites/preuve.html` (`?styles`, `?poses`, `?jeu`) ; les poses : `node prototypes/glace-sprites/rendu-x4.mjs glisse E sortie.json` (≈ 5 s par pose ; `STYLE='{"tete":1,"court":1,"epais":1.05}'`).

## 6. Les questions pour JP

1. **La taille** : (a) × 4, ≈ 100 px dessinés dans une case de 128 × 192 (recommandé : presque un pour un au téléphone) · (b) × 3, ≈ 72 px (un tiers d'images en moins à dessiner, moins de détail) · (c) garder la case de 96 d'aujourd'hui, mieux remplie.
2. **Le style** : (a) 1, sobre d'époque (recommandé) · (b) 2, 16 bits net · (c) 3, peint sans contour.
3. **La liste** : (a) les 27 animations du § 2, la priorité 1 d'abord (recommandé) · (b) la priorité 1 seule pour l'instant (10 animations, ≈ 300 images) · (c) retirer ou ajouter des animations (dis lesquelles).
4. **Les directions** : (a) 8 dessinées, sans miroir (recommandé : le bâton et la mitaine ont un côté) · (b) 5 et 3 miroirs, comme aujourd'hui (≈ 40 % d'images en moins, la main qui change au miroir).
5. **La caméra « la télé »** du devis V39 : (a) pas de second jeu de dessins tant qu'elle n'est pas choisie (recommandé) · (b) la prévoir dans le cahier (≈ 864 images de plus, ou une méthode qui re-rend l'angle).
6. **La méthode** (ouverte) : (a) d'abord un essai de style, une animation, puis décider (recommandé) · (b) un pixel artiste · (c) un modèle 3D sculpté rendu en dessins · (d) l'hybride · (e) le générateur comme aide. Et : **d'où viennent les planches de 96 px d'aujourd'hui, et la même source peut-elle faire la suite ?**

## 7. Les réponses de JP (20 déc. 2026, sur carte) et l'essai de style

**Ses réponses** : (1) la taille × 4, ≈ 100 px dans une case de 128 × 192 ; (2) le style **sobre d'époque** ; (3) les 27 animations, la priorité 1 d'abord ; (4) **5 directions dessinées et 3 en miroir**, comme aujourd'hui ; (5) pas de second jeu de dessins pour la caméra « la télé » maintenant ; (6) **un essai de style d'abord** : une animation dans le jeu, JP juge, puis on choisit la méthode de la série ; (7) les planches de 96 px d'aujourd'hui viennent d'**un générateur** (JP les avait générées). Son verdict après avoir joué : *La sprite aussi et tout est pas super.*

**L'essai** : la foulée du patineur dans une direction (vers la droite, de trois quarts du dessus), puis, si elle tient, dans les 5 vues dessinées. Par le générateur, que JP lance lui-même (l'outil de cette session refuse) ; les images reviennent ici pour être nettoyées (découpées, mises à 128 × 192, ramenées à la palette, le masque converti en lettres), posées dans le jeu et capturées à 390 × 844 dans la PR #590.

### Le masque : quatre magentas, deux cyans, au lieu d'un magenta plat

Un chandail en **un seul** magenta plat perdrait ses plis et ses ombres, que le style sobre veut (quatre tons). Le chandail est donc demandé en **quatre magentas exacts**, du clair au foncé (`#FF66FF`, `#FF00FF`, `#B000B0`, `#660066`), et la bande du club (les épaules, l'ourlet, la rayure des bas) en **deux cyans exacts** (`#66FFFF`, `#00B0B0`). Au nettoyage, chaque magenta devient une lettre du chandail (`j`, `J`, `d`, `c`) et chaque cyan une lettre de la bande (`T`, `a`) : le club pose ses couleurs au jeu, comme aujourd'hui. Le fond est un vert pur plat (`#00FF00`), qu'aucune matière n'utilise.

### La taille demandée au générateur

Une grille de pixel art **128 × 192**, chaque pixel dessiné en carré de 8 × 8 : une image de **1024 × 1536** (2:3). Le patineur fait ≈ 100 pixels de grille de haut (≈ 52 % de la hauteur), ses patins aux deux tiers de la hauteur. Au nettoyage, l'image se ramène à 128 × 192 par blocs de 8 × 8 (la couleur la plus présente de chaque bloc). Si le générateur n'offre pas 2:3, prendre le plus proche (portrait) ; le nettoyage recadre.

### Ce qui sera regardé au retour

La taille de la tête et l'épaisseur du contour d'une case à l'autre ; si les magentas et les cyans sont exacts (sinon le masque bave) ; la ligne du sol d'un temps à l'autre ; ce qui ressemble trop à un jeu existant (aucune invite n'en nomme un). Puis, posé dans le jeu à 36 px et à 72 px, à côté des joueurs d'aujourd'hui, à 390 × 844.

## 8. Les invites de l'essai de style

Trois invites, en anglais, à lancer telles quelles dans un générateur d'image. Chaque bloc ci-dessous contient déjà l'invite **et** le style commun à la suite : un seul copier-coller par image. Le style commun seul est en dernier, au cas où. Aucune ne nomme un jeu, un club, un joueur ni une marque. Ce qu'il faut savoir avant de les lancer est au § 7 (le masque en quatre magentas et deux cyans, le fond vert, la grille de 128 × 192).

### (a) La référence : le patineur qui glisse vers la droite

- **Taille à demander** : 1024 × 1536 (portrait, 2:3) ; sinon le portrait le plus proche.
- **À joindre** : rien.

```text
A single adult male ice hockey skater gliding toward the right side of the image, seen from above at a three-quarter angle, so we see his right side, the top of his helmet and a little of his back. Knees bent, upper body leaning forward, both gloves on the stick, the stick blade flat on the ice about one stride in front of him, slightly to his left. Both skates on the ice, the left skate a little ahead of the right. He is centered in the image, about 100 grid pixels tall from helmet to skate blades, skate blades at two thirds of the image height. Team-color mask: his jersey, sleeves, helmet and socks use ONLY these four exact magenta colors for their light, mid, shadow and dark tones: #FF66FF, #FF00FF, #B000B0, #660066, keeping the hue exactly magenta. The shoulder yoke, the hem stripe and one stripe around each sock use ONLY these two exact cyan colors: #66FFFF and #00B0B0. Hockey pants in dark charcoal grey, gloves in worn brown leather, skates black with steel blades, a plain light wooden stick with black tape on the blade, skin in natural tones, a plain visor-less helmet. No number, no logo, no crest on the jersey.

Original pixel art sprite for a top-down ice hockey video game, drawn on a strict 128 × 192 pixel grid where every art pixel is an exact 8 × 8 block of identical color (no sub-pixel detail, no anti-aliasing, crisp square pixels). Restrained, believable, sober look of a 1980s television broadcast, not arcade: adult proportions about six heads tall, head to scale, no chibi, no big head, no exaggerated muscles. Three-quarter top-down view, camera looking down at the player from about 40 degrees above the ice. Muted, slightly desaturated period colors; four flat tones per material with hue-shifted shading; one light from the upper left. A 1-pixel outline that is a darker shade of the material it borders, never a uniform black outline. No dithering, no gradients, no glow, no blur, no motion lines, no shadow on the ground, no ice, no floor. Plain flat solid pure green background (#00FF00) everywhere around the character. No text, no letters, no numbers, no logo, no crest, no brand, no watermark, no border, no other characters. Not a 3D render, not anime, not chibi.
```

### (b) La foulée en quatre temps

- **Taille à demander** : 4096 × 1536 (une bande de quatre cases, 8:3). Si le générateur refuse ce format : 2048 × 3072 (2:3), et dans l'invite, remplacer « as a horizontal strip of four animation frames of equal size, side by side » par « as a 2 × 2 grid of four frames, read left to right, top to bottom ».
- **À joindre en référence** : l'image (a), celle qu'on garde (la mieux réussie), et elle seule.

```text
Using the attached reference image, draw the exact same skater (same proportions, same head size, same palette including the exact magenta and cyan mask colors, same outline thickness, same camera angle, same size) in a skating stride toward the right of the image, as a horizontal strip of four animation frames of equal size, side by side, each frame on its own 128 × 192 grid cell, with the skate blades on the same baseline in every frame and the body at the same horizontal position in each cell. Frame 1: the right leg fully extended, pushing out to the side and back, the left skate gliding under the body, body low. Frame 2: the right leg lifting and returning under the body, both knees bent, body at its highest. Frame 3: the left leg fully extended, pushing out to the side and back, the right skate gliding under the body, body low. Frame 4: the left leg lifting and returning under the body, body at its highest. The stick blade stays on the ice in front, swaying slightly with the stride. The four frames must look like one character, only the legs, hips and arms move.

Original pixel art sprite for a top-down ice hockey video game, drawn on a strict 128 × 192 pixel grid where every art pixel is an exact 8 × 8 block of identical color (no sub-pixel detail, no anti-aliasing, crisp square pixels). Restrained, believable, sober look of a 1980s television broadcast, not arcade: adult proportions about six heads tall, head to scale, no chibi, no big head, no exaggerated muscles. Three-quarter top-down view, camera looking down at the player from about 40 degrees above the ice. Muted, slightly desaturated period colors; four flat tones per material with hue-shifted shading; one light from the upper left. A 1-pixel outline that is a darker shade of the material it borders, never a uniform black outline. No dithering, no gradients, no glow, no blur, no motion lines, no shadow on the ground, no ice, no floor. Plain flat solid pure green background (#00FF00) everywhere around the character. No text, no letters, no numbers, no logo, no crest, no brand, no watermark, no border, no other characters. Not a 3D render, not anime, not chibi.
```

### (c) Le gardien en garde

- **Taille à demander** : 1280 × 1536 (5:6) ; sinon 1024 × 1536.
- **À joindre** : rien (ou l'image (a), pour que le style suive ; le gardien n'en reprend pas la pose).

```text
A single adult male ice hockey goaltender in the ready stance, facing straight down toward the camera, seen from above at a three-quarter angle. Crouched, knees bent and together, large leg pads touching at the knees, the catching glove open and held out on the left side of the image, the blocker on the right side of the image holding the goalie stick, its wide paddle flat on the ice in front of the pads. Period 1980s equipment: brown and tan leather leg pads and blocker, a brown leather catching glove, a plain white fiberglass mask with a simple cage. He is centered, about 100 grid pixels tall, skates at two thirds of the image height. Team-color mask: his jersey, sleeves and socks use ONLY these four exact magenta colors: #FF66FF, #FF00FF, #B000B0, #660066; the shoulder yoke and the hem stripe use ONLY #66FFFF and #00B0B0. No number, no logo, no crest.

Original pixel art sprite for a top-down ice hockey video game, drawn on a strict 128 × 192 pixel grid where every art pixel is an exact 8 × 8 block of identical color (no sub-pixel detail, no anti-aliasing, crisp square pixels). Restrained, believable, sober look of a 1980s television broadcast, not arcade: adult proportions about six heads tall, head to scale, no chibi, no big head, no exaggerated muscles. Three-quarter top-down view, camera looking down at the player from about 40 degrees above the ice. Muted, slightly desaturated period colors; four flat tones per material with hue-shifted shading; one light from the upper left. A 1-pixel outline that is a darker shade of the material it borders, never a uniform black outline. No dithering, no gradients, no glow, no blur, no motion lines, no shadow on the ground, no ice, no floor. Plain flat solid pure green background (#00FF00) everywhere around the character. No text, no letters, no numbers, no logo, no crest, no brand, no watermark, no border, no other characters. Not a 3D render, not anime, not chibi.
```

### (d) La glisse, repassée en détail à partir de nos poses

Pour comparer au dessin par code (§ 9) : la même pose et les mêmes couleurs que notre glisse, avec le détail d'un pixel artiste.

- **Taille à demander** : 1024 × 1536 (portrait, 2:3).
- **À joindre en référence** : [reference-glisse.png](https://github.com/ouellettejeanphilippe-source/hockey/blob/claude/etude-animations-glace/docs/cahier-sprites-glace/essai/reference-glisse.png?raw=true) (notre glisse grossie 8 fois, aux couleurs du masque, sur le vert). Au téléphone : ouvrir le lien, garder l'image, la joindre.

```text
Using the attached reference image as the exact pose, silhouette, proportions, camera angle, size and color layout, redraw this same ice hockey skater as a finished, detailed pixel art sprite, as a skilled pixel artist would repaint a rough blockout. Keep his position, his pose and his outline on the canvas exactly where they are; keep the skate blades on the same line. Add detail: two or three cloth folds on the jersey that follow the leaning pose, a shadow under the shoulder yoke and under the arms; leather gloves with visible fingers and a ribbed cuff; a helmet with its brim over the eyes, a couple of vents on top and a chin strap; a readable face in profile (the nose, the eye in the shadow of the brim, the jaw); shin pads bulging under the socks; skates with a black boot, white laces, a light blade holder and a bright steel blade; a wooden stick with a taped knob and a black-taped blade at an angle; hockey pants with a side seam and a hem. Team-color mask: keep the jersey, sleeves, helmet and socks ONLY in the four exact magentas #FF66FF, #FF00FF, #B000B0, #660066, and the shoulder yoke, hem stripe and sock stripes ONLY in the two exact cyans #66FFFF and #00B0B0. Prefer an extra tone over dithering.

Original pixel art sprite for a top-down ice hockey video game, drawn on a strict 128 × 192 pixel grid where every art pixel is an exact 8 × 8 block of identical color (no sub-pixel detail, no anti-aliasing, crisp square pixels). Restrained, believable, sober look of a 1980s television broadcast, not arcade: adult proportions about six heads tall, head to scale, no chibi, no big head, no exaggerated muscles. Three-quarter top-down view, camera looking down at the player from about 40 degrees above the ice. Muted, slightly desaturated period colors; four flat tones per material with hue-shifted shading; one light from the upper left. A 1-pixel outline that is a darker shade of the material it borders, never a uniform black outline. No dithering, no gradients, no glow, no blur, no motion lines, no shadow on the ground, no ice, no floor. Plain flat solid pure green background (#00FF00) everywhere around the character. No text, no letters, no numbers, no logo, no crest, no brand, no watermark, no border, no other characters. Not a 3D render, not anime, not chibi.
```

### Le style commun, seul

```text
Original pixel art sprite for a top-down ice hockey video game, drawn on a strict 128 × 192 pixel grid where every art pixel is an exact 8 × 8 block of identical color (no sub-pixel detail, no anti-aliasing, crisp square pixels). Restrained, believable, sober look of a 1980s television broadcast, not arcade: adult proportions about six heads tall, head to scale, no chibi, no big head, no exaggerated muscles. Three-quarter top-down view, camera looking down at the player from about 40 degrees above the ice. Muted, slightly desaturated period colors; four flat tones per material with hue-shifted shading; one light from the upper left. A 1-pixel outline that is a darker shade of the material it borders, never a uniform black outline. No dithering, no gradients, no glow, no blur, no motion lines, no shadow on the ground, no ice, no floor. Plain flat solid pure green background (#00FF00) everywhere around the character. No text, no letters, no numbers, no logo, no crest, no brand, no watermark, no border, no other characters. Not a 3D render, not anime, not chibi.
```

## 9. L'essai de style, dessiné en pixels (sans générateur)

JP, 20 déc. : *C'est des pixels, t'as besoin de générer comme image?* Non. L'essai est dessiné directement dans la grille du jeu (une lettre par couleur), par un petit outil : `prototypes/glace-sprites/pixel.mjs`.

**Comment il dessine** :
1. **La pose** : un squelette en mètres par temps (le bassin, le tronc penché, les épaules, la tête, les hanches, les chevilles, la lame), les genoux et les coudes par cinématique inverse, aux proportions d'un adulte. Il est projeté en trois quarts du dessus (la caméra à 40° de la glace). Le même squelette sert aux autres directions : une rotation (`face`).
2. **L'habillage**, du fond vers l'avant : les patins et leurs lames, les bas rayés, la culotte, le chandail avec son ourlet et son empiècement, les manches rayées, les revers et les gants de cuir, le casque avec son oreillette, le visage de profil, le bâton et son ruban. Chaque pièce est ombrée en quatre tons, la lumière en haut à gauche.
3. **La finition** : les tons isolés rangés, un trait sombre où un membre passe devant un autre, le contour teinté de la matière qu'il borde, l'ombre au sol.

La sortie se fait en lettres (`essai/*.json`) et en PNG. Les lettres du club sont le masque : chandail `j J d c i`, bande `T a y`, casque `h H A Y Z`, culotte `p P R Q r`.

**Les mesures** :
- la case : 128 × 192 ;
- le joueur qui glisse : ≈ 90 px de haut (penché ; debout, il ferait ≈ 105) ;
- la foulée : 4 temps, tenus 125 ms chacun ;
- le poids : ≈ 0,8 Ko gzip par image ;
- le temps de dessin : moins d'une seconde pour les cinq cases.

**Les images** :
- [planche-x4.png](cahier-sprites-glace/essai/planche-x4.png) : la glisse et les 4 temps, grossis 4 fois.
- [clubs-x4.png](cahier-sprites-glace/essai/clubs-x4.png) : la même glisse en brique, en marine et en blanc, à partir des mêmes lettres (le teint par club).
- [foulee-E.gif](cahier-sprites-glace/essai/foulee-E.gif) : la foulée qui tourne, grossie 3 fois.
- [telephone-390.png](cahier-sprites-glace/essai/telephone-390.png) : au téléphone (390 × 844), La 94. Sur la glace d'une vraie capture : le joueur d'aujourd'hui, puis l'essai (la glisse et deux temps), à la même taille (46 px) et aux mêmes couleurs.
- [ordi-1440.png](cahier-sprites-glace/essai/ordi-1440.png) : à l'ordinateur (1440 × 900), La 94 : le joueur d'aujourd'hui, la glisse et les quatre temps.

Ce sont des maquettes posées sur une capture (`prototypes/glace-sprites/essai.html`, `?ordi`, `?anime`). Le jeu, lui, n'a pas changé.

**Regardé à ×4 et refait avant de montrer** :
- la tête était trop grosse (3,7 têtes) : ramenée à un rayon de 0,118 m ;
- le visage était trop large et grisâtre ;
- l'empiècement blanc couvrait tout le dos ;
- l'ourlet faisait une tache blanche au bas du dos ;
- l'oreillette était une tache grise ;
- la culotte était trop massive ;
- la jambe qui pousse sortait de la case ;
- la lame du bâton dépassait le bord.

**Le verdict, honnête : à la hauteur pour le style, pas encore pour le détail.**

- **Ce qui tient** :
  - le style sobre d'époque : des couleurs ternies, un contour teinté et pas noir, des proportions d'adulte ;
  - la lecture à 46 px : on voit un hockeyeur penché qui patine, le bâton, les bas rayés ;
  - le teint par club, sans une image de plus ;
  - la foulée, qui se lit (la jambe qui pousse dehors et derrière, puis revient) ;
  - le squelette, que les quatre autres vues reprendront sans redessiner.
- **Ce qui ne tient pas encore** :
  - à ×4, on voit que tout est fait de tubes : le chandail est un boudin sans pli, les bras des cylindres, les gants des boules, le visage trois pixels ;
  - les dessins d'aujourd'hui, venus du générateur, ont plus de détail (le visage, les plis, les mains) ;
  - à la taille du jeu, l'essai paraît plus massif et plus « propre » que ses voisins, presque vectoriel ;
  - un pixel artiste ferait mieux les plis, les mains, le visage et le rythme de la foulée (6 temps plutôt que 4).
- **Ce que ça dit pour la méthode** : le dessin par code donne **la charpente** juste et cohérente (les poses, les directions, le masque, la taille). Pour atteindre le niveau de détail d'un sprite fait à la main, il faut une passe à la main par-dessus, ou le générateur à partir de ces poses. Le générateur reste en option si JP lance les invites du § 8.

**Ce qui suit, si JP dit que le style tient** : les 4 autres vues (SE, S, NE, N) par le même squelette, puis la même foulée dans le jeu pour de vrai, derrière un interrupteur.

### La passe de détail (20 déc. 2026 ; JP : *Plus de détail d'abord*)

Sur la même charpente, à la main du code, comme un pixel artiste repasse :
- le chandail : deux plis courbes qui suivent la torsion, l'ombre sous l'empiècement, l'ombre portée sous les bras et sous le menton ;
- les gants : du cuir, les doigts, la manchette côtelée ;
- le casque : le rebord au-dessus des yeux, les aérations, l'oreillette, la mentonnière ;
- le visage : de profil, le nez, l'œil dans l'ombre du rebord, la bouche ; la tête relevée, qui regarde devant ;
- les jambières : la rotule et le tibia bombés sous le bas ;
- les patins : la botte, le lacet clair, le support, la lame d'acier ;
- le bâton : le pommeau au ruban, l'arête claire du manche, la lame en angle ;
- la culotte : la couture, l'ourlet, le pli de l'aine.

Pas de tramage : des tons de plus. Toujours ≈ 0,8 Ko gzip par image.

**Les images** :
- [comparaison-390.png](cahier-sprites-glace/essai/comparaison-390.png) : l'essai d'avant, la passe de détail et le dessin actuel du générateur, grossis puis à la taille du jeu.
- [planche-x4-detail.png](cahier-sprites-glace/essai/planche-x4-detail.png) : la glisse et les 4 temps, grossis 4 fois.
- [foulee-E-detail.gif](cahier-sprites-glace/essai/foulee-E-detail.gif) : la foulée qui tourne.
- [clubs-x4-detail.png](cahier-sprites-glace/essai/clubs-x4-detail.png) : le teint par club.
- [telephone-390-detail.png](cahier-sprites-glace/essai/telephone-390-detail.png) et [ordi-1440-detail.png](cahier-sprites-glace/essai/ordi-1440-detail.png) : dans le jeu, avec La 94.

**Le verdict, honnête : non, le détail n'atteint pas celui des dessins actuels.**

- Grossi, la passe ajoute bien les gants, les lacets, le rebord, le nez et des plis. Mais la forme reste faite de tubes : le dos est un boudin, les bras des cylindres, la culotte deux saucisses.
- Le dessin du générateur a ce que le code ne fait pas : un visage dessiné, un casque modelé, des plis qui tombent, des mains qui tiennent le bâton, une silhouette qui a du caractère.
- À 46 px, l'écart se voit encore. On lit le visage et le casque du dessin actuel ; l'essai reste une forme voûtée, plus massive, presque vectorielle.
- Le dessin par code fait bien **la charpente** : les poses, les proportions, les directions, le masque du club, la taille, la cohérence d'une image à l'autre. **Le détail**, lui, demande une main : un pixel artiste, ou le générateur qui repasse sur ces poses (l'invite (d) du § 8).
- Mon avis : ne pas pousser le code plus loin sur le détail. Chaque ajout donne un gain plus petit que le précédent, et le résultat ne rejoindra pas un dessin fait à la main.

## 10. La méthode retenue : partir des dessins actuels (Codixel)

JP, 20 déc. 2026, sur carte : **« Partir de tes dessins actuels »**. Les planches de 96 px d'aujourd'hui sont à lui (il les a générées) et ont déjà le détail. Pas de photos, pas de pack, pas de générateur. La méthode suit le skill `codixel` : partir d'une référence, la monter à la taille voulue, poser des os, animer, **une étape à la fois, montrée et validée par JP**.

1. **La glisse vers la droite**, refaite à partir de la planche actuelle (`FOULEES_GLACE`, la vue E, le temps 0). Faite, ci-dessous, en attente de JP.
2. La foulée en 4 temps : la même planche, reposée sur le squelette de `pixel.mjs` pour les temps qui manquent.
3. Le gardien en garde : la planche `GESTES_GLACE.garde`.
4. Les autres directions.

### Étape 1 : la glisse refaite (`prototypes/glace-sprites/retrace.mjs`)

**Comment** :
1. **Scale2x (EPX)** sur les lettres de la planche. Chaque pixel devient quatre, les diagonales s'affinent au lieu de faire des marches, aucune couleur n'est inventée. Les lettres restent des lettres : le masque du club tient.
2. **La passe à la main**, à la nouvelle résolution :
   - le contour noir, doublé par Scale2x, revient à 1 px ;
   - le contour du chandail et du casque est teinté de sa matière, ailleurs c'est un brun très foncé plutôt que du noir ;
   - un liseré de lumière en haut à gauche sur le chandail, le casque et la bande ;
   - les tons isolés sont rangés.
3. **La palette sobre** d'époque, aux couleurs du club ternies.

**Les mesures (Codixel)** :
- la case : 128 × 192, les patins à (52, 152) ;
- le joueur : ≈ 110 px de haut ;
- 19 couleurs ;
- le contour : 0 bosse, 0 bande d'un pixel, 0 trou.

**Les images** :
- [cote-a-cote-x4.png](cahier-sprites-glace/etape1/cote-a-cote-x4.png) : la planche d'aujourd'hui grossie 4 fois, Scale2x seul, puis la retracée grossie 2 fois (la même taille à l'écran), et les deux à 1:1.
- [telephone-390.png](cahier-sprites-glace/etape1/telephone-390.png) : au téléphone, La 94, à 46 px. De gauche à droite : aujourd'hui, la glisse refaite, puis aujourd'hui aux couleurs sobres.
- [ordi-1440.png](cahier-sprites-glace/etape1/ordi-1440.png) : la même chose à l'ordinateur.

**Le verdict, honnête : le détail tient, parce que c'est le même dessin ; il n'y en a pas plus.**
- Le visage, le casque modelé, les plis, les gants et les patins sont tous là. À 1:1 et grossis, le trait est plus fin : 1 px au lieu de 2 à l'échelle, les diagonales sans marches.
- **À 46 px au téléphone, les trois se ressemblent presque** : le gain du double de résolution ne se voit qu'en grand (à l'ordinateur avec La 94, ou grossi).
- **Les proportions restent celles d'aujourd'hui** : trapues, la tête grosse. Le style sobre du cahier (≈ 6 têtes) demande de reposer le corps sur le squelette, à l'étape de la foulée ; c'est là que le détail devra se redessiner.
- **Le bâton** n'est pas dans le dessin, comme aujourd'hui : pendant la foulée, le jeu le trace en code jusqu'à la lame du moteur. Les captures ne le montrent donc pas.

## 11. Le mouvement d'abord (20 déc. 2026, JP sur carte)

JP, après l'étape 1 : **« Le mouvement d'abord »**. Le détail en plus ne se voit pas à 46 px au téléphone. On **garde la taille et le détail des planches de 96 px** et on vise ce qui se voit : les poses qui manquent et les animations en plusieurs temps. **La taille × 4 de ce cahier (§ 1, § 9, § 10) est mise de côté.** Le style sobre d'époque reste pour la palette et pour des effets discrets. Les outils de ce cahier restent comme référence : `pixel.mjs` (le squelette), `retrace.mjs` (Scale2x sur les lettres). La décision est dans `docs/decisions.md`.

L'ordre des lots, chacun dans le jeu pour de vrai, jugé à 46 px, une PR prête par lot :
1. le virage penché et ses croisés, le freinage, le corps en arrière : **lot 1, PR #617** (4.191.0) ;
2. le tir en temps, du poignet et frappé ;
3. la réception d'une passe ;
4. le gardien : la glisse latérale, le papillon qui descend et remonte, la mitaine ;
5. la mise en échec donnée et reçue, la chute, le relevé.
