# Sur glace : l'ordi feinte aux tirs de barrage (31 déc. 2026)

Trouvé à l'audit : aux tirs de barrage, l'ordi fonçait et tirait droit, et le gardien arrête ce tir-là 97 fois sur cent. Il marquait 3 % du temps (LNH : environ 32 %), une séance entre ordis a pris 149 tireurs, et la tienne était presque gagnée d'avance.

- Il fait ton geste : la feinte d'un côté, le tir de l'autre (`BARRAGE`, js/glace-ia.js). Le tir de punition pareil.
- Le gardien repart à neuf au début de la séance, le tien comme le sien : ce qu'il a appris de tes feintes pendant le match ne compte plus, il réapprend d'un tireur à l'autre (`commencerFusillade`, js/physique.js).

Mesuré, 200 tirs par paire : 30 % entre deux gardiens ordinaires, 16 % quand un des deux est très grand, 7 % entre Fuhr et Dryden. Essayé et écarté : le bâton d'un côté puis de l'autre (1 %, il dérivait trop large) ; le gardien à neuf à chaque tireur (48 %).
