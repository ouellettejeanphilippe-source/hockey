# 17 déc. 2026 · Sur glace à un doigt : seul un coup sec compte (4.70.0)

JP : *améliorer contrôle à un doigt* ; sur carte : *garder le coup de doigt, plus sûr* ; puis : *si vers filet et allié, faire passe*.

Avant, lever le pouce avec la rondelle tirait (vers le filet) ou passait à tout coup, et sans la rondelle le doigt seul ne faisait rien.

- **Seul un coup sec compte** (`COUP`, js/sur-glace.js) : le doigt a couru plus de 22 px à plus de 0,5 px/ms dans les 100 ms d'avant le lâcher. Levé doucement, rien ne part. Le sens est celui du coup, plus celui du doigt par rapport à son point de départ.
- **Vers le filet, le tir ; vers un allié, la passe**, même devant le filet (un coéquipier à `PASSE.pointe`, 26°, du coup).
- **Sans la rondelle, le coup sec charge** dans ce sens (`COUP.charge` 0,2 s de bouton).

Les trois chiffres de `COUP` sont les miens. Verts : `tout.mjs`, `check_mort` ; un essai au toucher simulé (levé lent, puis coup sec) passe sans erreur de page. Pas jugé : le doigté sur un vrai téléphone, ni que le seuil du coup sec est le bon.

Poussé après la fusion de la PR 525 (JP, sur carte).
