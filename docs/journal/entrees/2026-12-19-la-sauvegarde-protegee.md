# 19 déc. 2026 - La sauvegarde protégée (4.105.0)

**Ta partie ne s'efface plus d'elle-même : au titre, dès qu'il y a une partie à perdre, le jeu demande au navigateur de garder son stockage ; et une ligne discrète, sous les affiches, dit comment poser le jeu sur l'écran d'accueil (sur iPhone et iPad : Partager, puis « Sur l'écran d'accueil » ; ailleurs, le bouton « Installer » quand le navigateur l'offre). Son ✕ la ferme pour de bon.**

- js/garde.js (neuf : `consigneAMontrer`, `consigneHtml`, `protegerLaSauvegarde`, `installer`), js/menu.js (le titre), js/synchro.js (`aProteger`), style.css (`.menu-consigne`), sw.js. Le pourquoi : docs/decisions.md ; le constat 10 de l'audit des modes.
- Juge : `check_garde` (neuf, dans `tout.mjs`, 21 vérifications). Pas vu au navigateur : Playwright n'est pas installé ici ; le CI joue le smoke (le titre tient en un écran).
