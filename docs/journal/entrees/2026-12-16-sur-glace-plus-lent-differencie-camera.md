### 16 déc. 2026 · Sur glace : plus lent, des joueurs différenciés, une caméra calme (4.46.0)

JP, sur trois cartes : *10 % plus lent* ; *le patin et les mains* (ce qui différencie les joueurs) ; puis *la caméra est à chier aussi* et, à la question de ce qui cloche, *elle bouge trop, trop brusque*.

**Ce qui change**

- **10 % plus lent** (js/physique.js) : la pointe 38 → 34 km/h (`PATIN.vMax` 9,5), la passe 58 → 52 km/h (`BATON.passe` 14,4, `passeMax` 21,6). Le lancer ne ralentit pas.
- **Des joueurs différenciés** (`parametresDuPatineur`, `PATIN.ecart` 0,105, `ecartDepart` 0,2, `milieu` 10, `BATON.ecartTir` 0,25) : entre une cote de 4 et une de 20, la pointe va de 32 à 38 km/h (37 à 40 avant), le départ s'écarte du double (−12 % à +20 % de poussée), le lancer de −15 % à +25 % (−12 % à +20 % avant). La consigne du 1er nov. (*pas trop différents côté vitesse*) est rouverte par JP. Les deux cartes ensemble donnent 32 à 38 km/h, pas les « 34 à 42 » de la carte, qui partaient de l'ancienne pointe.
- **La caméra** (js/sur-glace.js, `CADRE`) : elle ne suit plus la rondelle seule, mais un point entre la rondelle et ton joueur (`CADRE.toi` 0,6), à sa vitesse de patineur ; elle devance de 2,5 m au plus (5 avant), rattrape moitié moins sec (`SUIVI` 6 → 3), et la rondelle la pousse devant elle à 3 m du bord (`CADRE.bord`) : elle ne sort jamais de l'écran.
- Pour que les juges tiennent : `CHUTE.course` 1,6 → 1,4 (un plot frappé à 25 km/h tombe encore), `SORTIE.ouvert` 3 → 4 m (au jeu plus lent, l'IA sort sa zone vers un coéquipier plus libre : 21 % de sorties réussies, 16 % sinon). La scène du contournement du filet règle le lancer et la visée, plus le dé.

**Mesuré** (16 matchs de l'IA contre l'IA, 3 × 3 min) : 2,1 mises en jeu à la minute (2,4 avant), 24 passes à la minute dont 71 % reçues, 25,4 changements de club à la minute, 3,6 buts par match (4,0 avant), 46 tirs au but. La caméra, rejouée hors écran sur 4 matchs à 1440 × 900 (on y voit 19 m de glace sur 45) : vitesse moyenne 4,8 → 4,2 m/s, à-coups (95e centile) 69 → 32 m/s², rondelle hors de l'écran 0,11 % → 0 du temps.

**Ce qui reste vrai** : sur un écran large, la caméra parcourt encore beaucoup de glace, parce que la glace debout n'y montre que 19 m en long et que le cadre d'une zone (de la bleue aux gradins) la fait voyager près de deux fois plus vite que le jeu en zone neutre. Le vrai levier serait la glace couchée en paysage (refusée le 1er nov., reposée à JP sur la carte, pas choisie).

Vérifié : `check_physique` (238 vertes), `tout.mjs`, `check_mort`. Pas vérifié : la manette en main, la caméra à l'œil.

**Après la fusion du placement (PR 505, 4.44.0)** : ce lot passe à 4.46.0 (la 4.45.0 va à la PR 504). Avec la formation et la passe plus lente, le défenseur derrière son filet passait à travers son propre filet (la rondelle s'y arrêtait, son partenaire la ramassait) : `sortieDeZone` écarte maintenant le receveur dont la passe croise le filet (`croiseSonFilet`, `SORTIE.filet` 0,3 m). Le juge des tirs sur réception de l'IA compte quatre matchs au lieu d'un : il y en a un par match environ (8 sur 8 matchs, sur main comme ici), un seul match en a souvent zéro. Sortie de zone réussie avec la formation : 21 %.
