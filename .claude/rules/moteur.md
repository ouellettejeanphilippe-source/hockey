---
paths:
  - "js/sim.js"
  - "js/game.js"
  - "js/impact.js"
  - "js/causes.js"
  - "js/greffes.js"
  - "js/direct.js"
  - "js/glace.js"
  - "js/commentaire.js"
  - "js/recit.js"
  - "js/apres-match.js"
  - "js/exhibition.js"
  - "scripts/calibrate_sim.mjs"
  - "scripts/mock_*.mjs"
  - "scripts/*_calibre.mjs"
  - "scripts/check_graine.mjs"
  - "scripts/check_feuilles.mjs"
  - "scripts/check_parts.mjs"
  - "scripts/check_causes.mjs"
  - "scripts/check_empreinte.mjs"
  - "scripts/check_gestes.mjs"
  - "scripts/check_prolongation.mjs"
  - "scripts/check_ballottage.mjs"
  - "MOTEUR.md"
  - "docs/moteur-recalibrer.md"
---

# Le moteur des matchs

Chaque règle est une ligne ; le script qui la prouve est nommé quand il existe. Le pourquoi de chacune est dans `docs/decisions.md` : avant de défaire une règle, lis sa décision. Avant de toucher à `js/sim.js` : `MOTEUR.md`, et `docs/moteur-recalibrer.md` pour la recalibration. Si un match ne se rejoue plus pareil : `VERSION_MOTEUR` monté dans `js/game.js`, et `EMPREINTE=ecrire node scripts/check_empreinte.mjs`.

- **Le moteur est pur, le Rogue s'y greffe** (V25 A1, docs/refonte-v25.md § 4 A ; 5 nov. 2026) : `js/sim.js` n'importe aucun module du Rogue ; `js/greffes.js` importe le moteur et se branche par `brancherGreffes` (le contrat en tête du fichier : ce qu'il pose avant le match, période par période, après, au matin, à une décision) ; une ligue du Rogue sans greffes refuse de jouer (`exigerGreffes`). Un seul chemin de match, `jouerEnPeriodes`, pour tous les modes : trois tranches de vingt minutes (`jouerPlage`), les greffes lues entre chacune ; le gros match du 82-0 se regarde en périodes vues, sans choix — `check_couches`, `check_gros`, `check_feuilles`.
- Tout le hasard du moteur passe par `hasard()`, et le générateur n'a qu'une définition (V25 A2 : `generateur`, `gauss`, `entierDeGraine`, `hache` dans js/util.js, lus par le moteur, Sur table, Sur glace, le direct et le commentateur ; aucune copie — `check_couches`) ; la même graine et les mêmes dés du jour rejouent la même saison, et chaque journée tire ses dés quand elle arrive (`deDuJour`) — `check_graine` ; un tirage pur (un dilemme, une situation, une offre) lit la graine par `entierDeGraine`, jamais par `Number(graine)` — `check_verite`.
- La ligue se joue au jour le jour : rien n'est simulé d'avance, une décision s'applique au jour dit, et les journées d'avant ne bougent pas — `check_graine`, `check_ballottage`. **Le Rogue a sa propre ligue** (V30, docs/refonte-v30-2.md § 3.2 ; JP, 16 nov. 2026 : *les 82 soirs, joués*) : sa run joue 82 soirs d'une ligue de 32 par le même moteur (`playGame`, `simulerGrosMatch`), sur la cédule du 82-0 (`ceduleDe`, exportée), mais chaque match sur ses propres dés et sans rien rejouer pour se relire (js/run.js `jouerLaLigueJusqua`) — elle n'appelle ni `creerLigue` ni `jouerJournee` ; elle pose elle-même le soir sur les deux clubs le temps du match (`poserLeSoir` : le rival, le jeu d'en face, la suite, le dos-à-dos lu dans la cédule) et note le départ de ton gardien (`noterDepart`, exportée) ; le moteur n'importe toujours rien du Rogue, et aucun match ne change (`check_empreinte`). Le calendrier placé (la décision `cedule`, le crochet `placer` de `creerLigue`) est parti avec la run sur la cédule de la V27 — `check_run`, `check_couches`.
- Une saison en cours se REJOUE plutôt qu'elle ne se relit ; les séries aussi — `check_graine`. L'instantané du matin d'un duel (l'entracte rembobiné, `check_instantane`) est parti avec l'entracte et l'ancien Rogue.
- L'auxiliaire imposé (une carte, un ajustement : `gardienAux`) ne vaut que pour un club qui a un jour courant (`auxImpose`, js/sim.js) : un club sans `jourCourant` — ceux de la ligue du Rogue — suit sa rotation, jamais l'auxiliaire tous les soirs — `check_run`.
- Les égalités de la feuille de match tiennent — `check_feuilles` (sur table : `check_table`). Un match nul après soixante minutes va en prolongation de cinq minutes, où un sur deux se règle ; l'autre va aux tirs de barrage, dont le but fait gagner sans être marqué par personne (`fusillade`, ni aux buts de l'équipe ni à ceux contre son gardien). En séries, la mort subite se joue en périodes de vingt minutes, autant qu'il en faut (`otLongue`) — `check_prolongation`.
- Ce qui a fait le match se dit cause par cause : une carte, un badge, l'affinité, le gardien n'est dit que si, retiré seul, il changeait le lancer, avec le même dé — `check_causes`.
- La production se répartit comme la vraie saison l'a répartie — `check_parts`.
- Un geste que la ligue ne comptait pas (le temps de glace avant 1997-98, les mises en échec et les blocs avant 2005-06, les punitions tirées avant 2009-10) ne se joue que s'il s'estime en retenue, vers le passé, sur les saisons qui ont la réponse (JP, 31 oct. 2026 : *tout ce qui est logique et mathématiquement acceptable*) : le temps de glace s'écrit dans le shard (R² 0,80, `toiE`, « ≈ » à l'écran), les trois autres sont des POIDS du moteur (`zGeste`, qui frappe, qui bloque, qui attire la punition ; rang 0,53 à 0,65), jamais une stat affichée ; la fiche et Joueurs ne montrent que ce que la ligue a compté — `inferer_glace`, `inferer_gestes`, `check_gestes`. Les tirs bloqués se comptent dans la feuille sans changer le volume de lancers (0,5 par lancer au but ; un bloc blesse, le pied) ; une punition nomme qui l'a tirée, et l'alignement qui attire prend plus d'avantages (`K_TIRAGE`, la ligue ne bouge pas) — `check_gestes`, `check_feuilles` (MOTEUR.md § 4.8).
- Le direct, le sommaire et le bilan disent les mêmes buts, au caractère près — smoke.
- **Une feuille dit qui était sur la glace à chaque but** (25 nov. 2026 ; JP : *stats super détaillées*) : le match suivi joueur par joueur le tire de ses dés, comme avant ; un match qu'on ne suit pas (les séries, un gros match, chaque match du Rogue) le tire d'un hasard à part semé sur l'instant du but (`avecHasardIsole`), donc sans un dé de plus : aucun match ne change, et sa feuille porte le +/− de chacun (`pour`, `contre`) — `check_empreinte`, `check_run` (la même run ; chaque but hors de l'avantage dit sa glace).
- Aucune cote neuve, aucune mécanique neuve : une carte, un trait, un effet passent par les canaux existants — `check_traits`, `check_pouvoirs` (chaque pièce de banc multiplie un canal que le moteur lit déjà : tes tirs, ta précision, les leurs ; V29). Les systèmes de ligne, la glace de chaque trio, l'appariement et la consigne du match sont partis (V18, docs/refonte-v18.md ; JP : *enlever partout*) ; la chimie d'une ligne vient de l'affinité de ses joueurs — les badges qui s'accordent (`AFFINITES`, `accordsDeLigne`), un accord au plus petit des deux —, par les canaux de la chimie (son bonus, l'action spéciale), partout, et rien ne se règle — `check_affinite`.
- On mesure une carte EN PAIRES, sinon on ne mesure rien — `check_effets` (V25 B1 : `check_cartes` est parti, ses deux règles y vivent).
- **Au 82-0, un passif se nomme et ne joue pas** (JP, 1er janv. 2027, sur carte : *Ils jouent, sauf au 82-0*) : `passifsDesButs` (js/passifs.js) lit la feuille après coup et met le nom sous le but ; aucun dé, aucun résultat ne bouge — `check_passifs_modes`.
