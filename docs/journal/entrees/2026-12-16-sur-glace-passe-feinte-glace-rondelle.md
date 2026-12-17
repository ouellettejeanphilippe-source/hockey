### 16 déc. 2026 · Sur glace : la passe plus sûre, la feinte en pas de côté, la glace de 52 m, la rondelle calmée (4.54.0)

JP, à l'essai : *passer en mode sur glace fonctionne mal présentement, feinter sert à rien* ; *faire glace plus selon taille nhl 94, et éviter que la puck rebondisse trop, puck plus réaliste moins puissant*. Et la direction de fond, le même soir : *je veux pas que tu copies nhl 94, mais de faire la version 2026 de si qq'un faisait le jeu, comme Signalis pour les vieux RE, ou Chained Echoes pour les JRPG des années 90*. Quatre cartes, quatre choix.

**Mesuré avant** (8 matchs, le club A joué par un script qui pointe un coéquipier et passe aux 1,2 s) : sur 1 628 passes, 44 % coupées par l'adversaire, 31 % au joueur visé, 14 % envoyées à un autre que celui pointé. 547 feintes, un adversaire a mordu 97 fois, rien d'autre ne changeait.

**Ce qui change** (js/physique.js, js/glace-ia.js)

- **Passe plus sûre** : le bâton tenu décide du receveur (celui qu'il pointe au plus près, couvert ou loin) ; un adversaire ne cueille une passe en route qu'à 0,55 m de sa lame, devant lui (`BATON.coupe` ; 1,0 m de tous côtés avant). L'IA pointe de sa lame (`passerA`). Par la bande, la passe part 30 % plus fort (`BANDE_PASSE.fort`).
- **La feinte, un vrai pas de côté** (`FEINTE.pas`, `pres`, `fige`, `gardienPres`, `figeGardien`) : le porteur se déporte d'un mètre avec la rondelle ; un adversaire à 3 m qui ne la lit pas reste planté 0,35 s ; le gardien d'en face, à 10 m au plus, garde 0,25 s l'image d'avant. Elle ne ralentit presque plus (`pousse` 0,6 → 0,9).
- **La glace de 52 m** (`ZONE_GLACE` 14,8 → 18,5 ; 44,6 m avant, 61 à la LNH) : la zone neutre garde ses 15 m, chaque zone gagne 3,7 m.
- **La rondelle calmée, « nettement »** : le lancer frappé 151 → 120 km/h, le poignet 86 → 75 (`BATON.tirMax`, `tirMin`), la bande rend 35 % au lieu de 55 % (`RONDELLE.bande`). Pour autant de buts, le gardien réagit d'autant plus tard (`GARDIEN.reaction` 0,17 → 0,21 s).

**Mesuré après** : vers un coéquipier ouvert, 29 % de passes coupées (40 % avant), 43 % au joueur visé (37 %). Dix matchs de l'IA : 3,5 buts par match, 37 tirs au but, 2,0 mises en jeu à la minute, 21,6 changements de club à la minute (25,4 avant).

**Les juges** : `check_physique` 242 vertes, deux neuves (le pas de côté). Des scènes réglées à la glace longue et au gardien plus lent (le plongeon à 7 m, le gardien remis en jeu 6 s, l'adversaire planté de la passe par la bande, le cycle pointé de la lame) ; deux bornes déplacées : la passe réussie 0,7 à 0,9 (la décision de JP), un joueur dans l'enclave 0,24 au lieu de 0,28 (la zone est plus longue ; mesuré 0,256 — à reprendre avec le placement).

Vérifié : `check_physique`, `tout.mjs`, `check_mort`, deux captures (téléphone, ordinateur). Pas vérifié : la manette en main ; ce que la feinte donne contre un vrai défenseur à l'écran.
