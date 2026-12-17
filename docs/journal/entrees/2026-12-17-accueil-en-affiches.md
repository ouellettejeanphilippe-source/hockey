### 17 déc. 2026 · L'écran titre en affiches : un seul jeu, trois modes (4.62.0)

JP : *repenser l'écran initial pour plus visuellement attrayant et comme si ça devenait un seul jeu à plusieurs modes* ; *Menu digne de jeu AAA* ; sur maquettes : *B · Les affiches*.

**Ce qui a changé, en mots de joueur** : le titre tient en un écran. Trois grandes affiches qu'on glisse du pouce, chacune son image et son bouton doré : La saison (le Rogue, la bêta à côté), Le 82-0, Un match (Sur glace, Sur table, À cartes ou Simulé, en pastilles). Les parties et la sauvegarde d'un appareil à l'autre sont juste dessous. À l'ordinateur, les trois affiches se voient d'un coup.

**Les fichiers** : `js/menu.js` réécrit (`lesAffiches`, `afficheHtml`, `suivreLeRail`, `choisirLaFacon`, `gesteDuMenu`, `partiesHtml` ; les cartons `.menu-mode`, les liens `.menu-lien` et la glace du décor sont partis), `style.css` (section 3), `js/sauvegardes.js` (les mots des genres, périmés, partis), `img/affiches/match.webp`. Le devis : `docs/refonte-v35-accueil.md` ; la décision : `docs/decisions.md`.

**La preuve** : `check_refonte docs/refonte-v35-accueil.md`, `tout.mjs`, `check_mort` ; les juges mis aux affiches : `smoke`, `smoke_table`, `essai_exhibition`, `essai_synchro`, `mesure_defilement`, `planche_cartes`.

**Point de reprise** : commis en local seulement sur `claude/project-thread-3lqzvp`, rien de poussé (l'accord de JP pour pousser est attendu). À lui poser : les images choisies, Le club en quatrième affiche (la règle « entre deux runs » le retient), la photo de la saison prise dans sa run.
