**L'accueil relu contre les Web Interface Guidelines** (`/web-design-guidelines js/menu.js`, la section des affiches de style.css ; JP, 18 déc. : *continue, arrête pas*). Six constats, six correctifs, aucun choix de design :
- `js/menu.js` (la ligne d'une partie) : le bouton « ✕ » n'avait pas de nom ; il s'appelle « Supprimer » suivi du titre de la partie, et son étiquette suit la confirmation (« … ? Appuie encore pour confirmer »).
- `js/menu.js` (`.mp-ico`) : l'emoji du mode, décoratif, est caché aux lecteurs d'écran.
- `js/menu.js` (le pied, « Parties » et « Synchro ») : le lien faisait défiler la page sans y mener le focus ; les deux sections le reçoivent (`tabindex="-1"`, nommées par leur titre).
- `js/menu.js` (l'affiche de La saison) : la première image de l'écran se charge d'abord (`fetchpriority="high"`).
- `style.css` (`.placard-facon`) : les pastilles « Sur glace, Sur table, À cartes, Simulé » n'avaient aucun état au survol.
Relu et laissé : `suivreLeRail` lit des mesures au défilement (trois affiches, négligeable) ; les images sans `width` ni `height` sont en position absolue dans un carton à hauteur fixe (aucun saut) ; « cède devant : interface.md » pour l'anneau du focus (clavier et manette seulement) et la casse de phrase. `color-scheme: dark` sur la racine n'est pas posé : la palette « glace » n'a pas été regardée.
Version 4.78.0.
