### 16 déc. 2026 · Sur glace : moins de pertes de contrôle (4.42.0)

JP, après la première passe : *plus beau aussi, et moins de perte de contrôle*.

**Mesuré avant** (6 matchs de l'IA contre l'IA, 3 × 3 min) : la rondelle changeait de club 27,9 fois à la minute de jeu ; 5,7 fois après un contact, 2,5 après un bâton soulevé (qui réussissait 98 fois sur 100), 1,3 après une rondelle « perdue ». Sur 38 rondelles perdues dans un match, 37 l'étaient moins d'un dixième de seconde après la prise : prise au bout de la lame (à 1,9 m), elle en repartait à l'image suivante.

**Ce qui change** (js/physique.js, js/glace-ia.js)

- **La rondelle prise tient** (`PATIN.tenue` 1,3) : elle ne se perd qu'à 1,3 fois la portée de la prise. 38 → 2 perdues par match.
- **Une collision de course ne renverse plus comme une mise en échec** (`CHUTE.course` 1,6) : sans le bouton d'élan, il faut 1,6 fois le seuil pour tomber ; la mise en échec voulue garde le sien.
- **Le bâton soulevé réussit moins** (`LEVE.force` 0,8 → 0,55), et l'IA le tente moins (3 images sur 10 au lieu de 5).
- **La lame manie plus fort** (`BATON.maniement` 75 → 95) : la rondelle suit mieux dans un virage.

**Mesuré après** : 22,7 changements de club à la minute ; après un contact 4,5, après un bâton soulevé 1,5, perdue 0,1. Sur 16 matchs : 4,0 buts, 45 tirs au but, 2,4 mises en jeu à la minute.

Vérifié : `check_physique` (235 vertes), `tout.mjs`, `check_mort`. Pas vérifié : la manette en main. *Plus beau* : à poser à JP (quoi embellir d'abord).
