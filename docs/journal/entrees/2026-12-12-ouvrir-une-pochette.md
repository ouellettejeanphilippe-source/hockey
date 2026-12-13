# 12 déc. 2026 — Ouvrir une pochette : déchirer, puis retourner

**Une pochette se déchire du pouce, et ses cartes se retournent une à une ; une rare tremble avant, puis éclate. Pareil pour les pochettes de joueurs, les cartes de jeu de la bêta et les récompenses (la pièce d'un rival, les trois joueurs d'un gros match gagné, le marché du quart).** JP : *je veux des vraies ouvertures de pack avec juice*.

- `js/ouverture.js` (neuf) : le rituel, un seul composant ; `js/run-scenes.js` `ceQuiSort`, `sceneOuverture` ; `js/run-jeu.js` (le glisser qui déchire, ce qui sort se révèle) ; `js/cartes.js` `dosDeJeu` ; `js/sons.js` (`dechire`, `retourne`) ; style.css (`.ov`) ; sw.js 4.19.0.
- Corrigé : la pochette de cartes de jeu de la bêta plantait après avoir pris 30 jetons (`acheterPochetteDeCartes`, js/run.js : payée seulement si elle s'ouvre).
- `essai_run` (39, le rituel jugé d'un vrai doigt), `check_scene` (43), `tout.mjs` (39), `check_mort`, `check_css`, `check_coquille` verts. La décision : docs/decisions.md.
