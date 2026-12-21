# 21 déc. 2026 - Un glissement n'est jamais un toucher

**À l'arrêt d'un match à cartes (le Rogue bêta, le match à cartes du menu), glisser le doigt sur la rangée ne choisit plus de carte, et un second glissement ne la joue plus ; le toucher qui arrête la rangée qui file ne choisit rien.**

- js/arret.js : `TOUCHER` (10 px, 350 ms, 150 ms d'inertie) ; `brancherLaMain` suit le doigt sur la page et avale le clic d'un geste qui n'est pas un toucher (rien de choisi, joué ni reposé). Le clavier passe.
- Juges : `essai_glisser` (neuf, dans `verifier.yml` : 8 vertes ; sur le js/arret.js d'avant, le premier glissement choisit et le second joue), `essai_arret`, `check_dos`, `tout.mjs`, `check_mort`.
