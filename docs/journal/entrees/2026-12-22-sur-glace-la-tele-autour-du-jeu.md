# 22 déc. 2026 - Sur glace, la télé autour du jeu

**Sur glace : avant le match, l'aréna s'éteint et les deux clubs se présentent. Pendant, de petits encadrés montrent les trios et les stats. La reprise d'un but a ses bandes noires, se rapproche du tir et passe derrière l'écusson** (JP : *avoir plus de package style télé* ; *choisis à ma place*).

- js/glace-encadres.js (neuf : la file, ce qui se dit, la place, le dessin) ; js/glace-tele.js `presentation`, `balai`, `approche`, `bandesDeReprise` ; js/sur-glace.js `encadrer`, `ceQuiBouge`, le réglage « Encadrés » ; js/physique.js `trioALaRemise` (le trio de la prochaine mise en jeu, lu sans rien changer).
- Juges : `check_encadres` et `essai_glace_encadres`, neufs ; `check_tele` et `essai_glace_but`, six vérifications de plus chacun. L'empreinte n'a pas bougé. Version (4.324.0).
