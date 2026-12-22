# 22 déc. 2026 - Sur glace, le dessin lisse corrigé

**Sur glace, en dessin lisse : chaque club a ses deux couleurs, on voit qui frappe et qui est frappé, un joueur couché a l'air couché, et il ne tressaute plus au bord d'un virage. Pixels reste d'office** (JP : *Fusionne, puis corrige*).

- js/glace-lisse.js `tenueLisse`, `sensMontre`, `choc` ; js/sur-glace.js (l'instant du contact, l'ordre des corps) ; scripts/sprites/lisse/ ; data/glace-lisse.bin refait.
- Juge : `check_glace_lisse`, cinq vérifications de plus (les deux couleurs des 47 clubs, le foncé qui ne passe pas pour le blanc, les bandes visibles, le contact, l'hésitation). Version (4.303.0).
