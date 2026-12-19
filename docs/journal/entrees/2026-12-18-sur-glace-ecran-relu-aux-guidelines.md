**L'écran de Sur glace relu contre les Web Interface Guidelines** (`/web-design-guidelines js/sur-glace.js`, le gabarit du match et sa pause). Six constats, six correctifs, aucun choix de design :
- `.sg-tableau` portait `role="status"` : une zone lue à voix haute à chaque changement, et l'horloge y change chaque seconde. C'est un groupe nommé « Le pointage » ; ce qui s'annonce reste `.sg-flash` (`aria-live`).
- Les boutons en icône « ⤢ » et « ↺ » n'avaient qu'un `title` : ils ont leur nom (`aria-label`).
- La pause est une fenêtre : `role="dialog"`, `aria-modal`, nommée ; sa carte ne fait plus défiler ce qui est derrière (`overscroll-behavior: contain`).
- Le canevas nommé « La patinoire » est une image (`role="img"`).
- La secousse de l'écran (un but, un poteau, une mise en échec) ne joue pas pour qui a demandé moins de mouvement (`mouvementReduit`, js/util.js).
Essayé le même soir, rien à corriger : les passes « sans receveur » à une main (2 sur 44 doigts levés avec la rondelle, aux événements du moteur ; le 4 sur 25 du lot d'avant comptait des passes coupées ou déjà reçues).
Version 4.82.0.
