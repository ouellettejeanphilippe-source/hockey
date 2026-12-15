### 15 déc. 2026 · La carte ouverte : juste la carte (4.34.0)

JP, devant la carte ouverte de la 4.33.0 (la face, puis une fiche de papier dessous et deux boutons) : *non, mais la carte a le texte, c'est juste la carte, juste le texte*.

- `grandHtml` (js/arret.js) ne rend plus que la carte, en grand (84 % de la largeur, 330 px au plus) : ses mots sont imprimés sur elle, au dos du carton que js/cartes.js sait déjà dessiner (`texteHtml`, passé par `faceDeJeu`). La phrase d'effet, la condition, la phase, puis la ligne de faits et le duel de cotes.
- Partis : la fiche de papier sous la carte, « Mettre au jeu » et « Refermer » de la carte ouverte, le geste `mettre`. On joue de la main : toucher court, ou glisser vers le haut.
- Deux côtés (JP, ensuite : *la carte a deux côtés, se manipule, pense Pokémon Pocket TCG* ; *elle est au-dessus de l'interface et un x léger pour revenir derrière*) : elle s'ouvre du côté de ses mots, la toucher la retourne vers sa face, et elle penche sous le doigt, avec le geste que les cartes du jeu ont déjà (`brancherInclinaison`, js/cartes.js). Elle flotte au-dessus de l'arrêt, sans voile noir derrière (JP : *pas besoin de rendre le fond noir comme la carte est pas transparente*), une ombre portée la détache ; un ✕ léger en haut à droite, le fond ou Échap la referment. Rien n'est copié de l'interface de ce jeu : seulement le geste d'une carte qu'on tient.

**Vérifié** au navigateur à 390 × 844 : toucher long, la carte seule avec son texte ; un toucher la retourne, le ✕ la referme ; toucher court et glissé inchangés ; aucune erreur de page.
