---
paths:
  - "js/table.js"
  - "js/plateau.js"
  - "js/tournoi.js"
  - "js/modes-table.js"
  - "js/charge-table.js"
  - "scripts/smoke_table.mjs"
  - "scripts/check_table.mjs"
  - "scripts/check_regles.mjs"
---

# Sur table

Chaque règle est une ligne ; le script qui la prouve est nommé quand il existe. Le pourquoi de chacune est dans `docs/decisions.md` : avant de défaire une règle, lis sa décision.

- Les règles du plateau sont ÉCRITES DANS LE CODE (`reglesDuPlateau()`) et affichées de là ; le moteur ne les viole jamais — `check_regles`.
- La rondelle ne se téléporte pas : chaque déplacement est une étape bornée — `check_regles`.
- Les nombres d'une pièce viennent des cotes sur 20 de la fiche (`axes20`, js/niveaux.js : le rang du joueur dans sa saison), sur un dé par une seule table (`surDe`), et son souffle de l'usure que le moteur lit ; aucune conversion à part, aucune cote neuve (V25 A2) ; le dé est celui de js/util.js, et une punition se siffle au rythme de l'époque du fautif (`facteurPunitionsEpoque`, les chiffres du moteur) — `check_table`, `check_couches`.
- Le poste d'une pièce vient de la formation (js/formation.js, les mêmes tables que Sur glace ; JP, 16 déc. 2026 : *lié à leur position et leurs zones d'influence*, *ils se remplacent*) : `formationDe` partage les cinq postes au plus court, la gauche est celle du club face au filet qu'il attaque, jamais celle de l'écran, et chaque pièce passe le poste qu'elle tient (`piece.poste`) pour qu'il colle — `check_table` (l'ailier de son côté, pour les deux clubs ; le poste qui change à rondelle immobile).
- La cote d'un geste, le dé qu'il tire et ce que l'IA pèse lisent le même duel, habileté comprise (`duelTir`, `duelPasse`…, `HABILETES_DU_GESTE`) ; l'écran ne recopie aucune règle du moteur (le compte du cachot : `patineursEnJeu`) — `check_regles`.
- Une étape du trajet (`m.trajet`) ne garde que des cases, jamais une pièce — `check_regles`.
- La sensation visée (JP, 18 déc. 2026) : *comme une version plus simple de Blood Bowl*. Le tour d'équipe et le revirement qui le finit défont le choix de la S36 (*un déplacement et une action*) : à reposer à JP avant tout devis (CLAUDE.md, « Un interdit d'avant se redemande ») ; ses questions, chiffrées par un prototype hors du jeu, sont la partie 0 de docs/refonte-v37-sur-table-tour-equipe.md.
