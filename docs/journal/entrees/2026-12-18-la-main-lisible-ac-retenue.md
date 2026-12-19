# 18 déc. 2026 · La main lisible : JP retient AC, la rangée de A et le verso de C (V36)

JP, sur carte, après les trois maquettes : *la rangée de A, le verso de C*.

## Ce qui est fait

- **La maquette AC**, cible du code : `docs/maquettes/v36-main-ac.html` (`#repos`, `#choisie`, `#jouee`, `#duree`, `#vide`, `#pas`). La glace debout, la rangée qui glisse sous elle ; chaque carte s'y montre par son dos lisible, un dos de carte de hockey (le carton brut, le cadre imprimé à la couleur du genre, le prix dans le rond du numéro, le nom, la ligne d'effet chiffrée, le tableau vise · coûte · durée, la boîte de la condition, l'usage au pied). La carte choisie se soulève et son cadre s'allume d'or ; jouée, elle se retourne et montre son illustration. « Pas à cet arrêt » est au bout de la rangée, éteintes avec leur raison, et un compteur de 44 px y mène.
- Les captures : `docs/maquettes/v36/ac-*.png` ; l'index met AC en tête, « retenue par JP ».
- **Le devis** `docs/refonte-v36-main-lisible.md` réécrit autour d'AC : ce qui part (30 noms en `code`, tous présents aujourd'hui, pour `check_refonte`), ce qui reste (une partie à part), cinq tranches et leur juge, dont deux à écrire (`essai_arret`, `check_dos`).

## Mesuré

Dans Chromium, 18 rendus (six états, trois tailles) : aucun texte sous 12 px, aucun nom coupé (39 lettres compris), aucune cible sous 44 × 44, rien qui déborde, aucun texte sur la glace. Carte 128 × 179 (150 × 210 en grand) ; nom 13 px (15), effet 13 px (15), le reste 12 px (13) ; deux cartes entières et la troisième qui dépasse au téléphone, les huit en grand ; lire puis jouer : 2 touchers.

## À trancher par JP

- La glace sans texte vaut-elle pour tous les directs (le 82-0, les matchs du Rogue) ? js/glace.js est partagé ; je recommande oui.
