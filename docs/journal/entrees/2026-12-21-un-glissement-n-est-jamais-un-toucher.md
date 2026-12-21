# 21 déc. 2026 - Un glissement n'est jamais un toucher

**À l'arrêt d'un match à cartes (le Rogue bêta, le match à cartes du menu), glisser le doigt sur la rangée ne choisit plus de carte, un second glissement ne la joue plus, une diagonale qui monte défile la rangée au lieu de jouer la carte ; le toucher qui arrête la rangée qui file ne choisit rien. Glisser une carte bien droit vers le haut la joue toujours d'un geste (JP : « Ça devrait juste la mettre en jeu sans confirmer »).**

- js/arret.js : `TOUCHER` (10 px, 350 ms, 150 ms d'inertie) ; `brancherLaMain` suit le doigt sur la page et avale le clic d'un geste qui n'est pas un toucher (rien de choisi, joué ni reposé). `LANCER` (12 px de côté au plus avant de monter, 20° de la verticale). Le clavier passe.
- Juges : `essai_glisser` (neuf, dans `verifier.yml` : 10 vertes ; sur le js/arret.js d'avant, le premier glissement choisit, le second joue, et 30/70 joue), `essai_arret`, `check_dos`, `tout.mjs`, `check_mort`. Version 4.228.0.
