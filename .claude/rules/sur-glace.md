---
paths:
  - "js/physique.js"
  - "js/glace-ia.js"
  - "js/sur-glace.js"
  - "js/sprites.js"
  - "js/sons-glace.js"
  - "js/sons.js"
  - "scripts/sprites/**"
  - "scripts/check_physique.mjs"
  - "docs/sur-glace.md"
---

# Sur glace

Chaque règle est une ligne ; le script qui la prouve est nommé quand il existe. Le pourquoi de chacune est dans `docs/decisions.md` : avant de défaire une règle, lis sa décision. L'inventaire de toutes les fonctions d'un jeu de hockey 2D, faites ou à faire, et l'ordre de travail : `docs/sur-glace.md`. Les sprites : `scripts/sprites/GUIDE.md` ; `js/sprites.js` est écrit par `node scripts/sprites/rendu.mjs`, jamais à la main.

- Sur glace (js/physique.js) : chaque chiffre qu'une phrase de l'écran affirme (une vitesse, un rayon, un rebond, un retard) est une constante du moteur et se rejoue en Node sur un pas fixe ; la même graine et les mêmes entrées rendent la même empreinte, IA comprise ; une règle (le hors-jeu, le dégagement, la punition, l'avantage) se siffle sur un fait mis en scène dans le check ; l'IA (js/glace-ia.js) pousse le même bâton que toi, jamais un raccourci du moteur ; un vrai joueur n'apporte que ses cotes sur 20 et son poids de la LNH, aucune cote neuve — `check_physique`. Le moteur de la saison (js/sim.js) reste le moteur des matchs du jeu. Son dé et sa gaussienne sont ceux de js/util.js, les mêmes que le moteur, et ses fautes de bâton se sifflent au rythme de l'époque du club (`facteurPunitionsEpoque`, js/sim.js) (V25 A2) — `check_couches`. Une scène du juge règle la règle qu'elle juge, jamais le dé (`FOND.part` à 1 pour le lancer au fond).
- Le placement sans la rondelle vient de la formation (js/formation.js ; JP, 16 déc. 2026 : *lié à leur position et leurs zones d'influence*, *ils se remplacent*, *ils jouent leur « nouvelle » position*) : un poste par rôle (AG, C, AD, DG, DD) interpolé selon la rondelle dans une table triangulée, partagé par le trajet (`partager` : on colle à son poste, on joue le nouveau), jamais une liste de postes de plus dans js/glace-ia.js ; un réglage de placement est une ligne de table ; la touche V trace les zones et les lignes — `check_formation`.
- La formation a trois états de possession, chacun sa table par zone (js/formation.js ; JP, 17 déc. 2026 : *des positionnements standards pour chaque zone, selon possession ou non […] et même chose si personne a la puck*) : `attaque` (on l'a), `defense` (ils l'ont), `libre` (personne) ; rondelle libre, les défenseurs ne montent pas plus que ceux de la défense hors de chez eux — `check_formation`.
- Tant que la rondelle n'est pas chez eux, l'ailier le plus haut du club qui l'a part en avance à leur bleue, de son côté (`LANCE`, js/glace-ia.js ; JP, 18 déc. 2026) : le porteur qui monte a une passe devant lui. Il se mesure avec un porteur qui garde la rondelle, pas IA contre IA.
- Une passe plus lente que `PASSE.vive` (js/physique.js) n'est plus une passe : rondelle libre, à qui la prend, sans duel ni `BATON.coupe` ; ce qui se pose sur la rondelle pour une passe (`passeDe`, `passeVers`, `duels`) s'efface ensemble, au sifflet aussi (18 déc. 2026) — `check_physique`.
- La sensation visée est celle de NHL 94 (JP, 18 déc. 2026 : *faut vraiment que ça feel comme nhl 94* ; le 16 déc. : pas une copie, *la version 2026*) : à la passe, tu joues le receveur (`passer`, js/physique.js), et son tir tenu pendant qu'elle arrive part sur réception, du revers aussi, aussi fort et aussi juste qu'un frappé chargé (`BATON.uneTemps`) — `check_physique` ; il se marque deux à trois buts par club par match de 6 min, IA contre IA (JP, 18 déc.) — `check_possession`, hors CI, sur 30 matchs.
- Le patin a la sensation de NHL 94, mesurée dans le jeu d'EA en rapports sans unité (JP, 18 déc. 2026 : *adapter physique style nhl 94*) : le bâton lâché, la moitié de sa vitesse en une seconde et le tiers de la glace en glissant ; l'arrêt en 0,85 s ; le virage à pleine vitesse à un quart de la largeur ; d'un but à l'autre en 4,4 à 5,0 s, le départ vif ; la passe à 2,2 fois la pointe, le poignet à 1,5, le frappé à 3 ; l'IA freine et s'arrête d'après les lames (`distanceDArret`, js/physique.js), jamais d'après un chiffre à elle — `check_physique`.
- Pas de texte par-dessus le jeu (JP, 18 déc. 2026 : *visuel plus clean et lisible*) : rien d'écrit en travers de la glace ; l'annonce de l'arbitre (`.sg-flash`) est une ligne sous le tableau, pour ce qui se décide ou ne se voit pas autrement (un sifflet et sa raison, une punition, la période) ; un arrêt, un but, un poteau, une vitesse se disent par le son, la secousse et le tableau.
