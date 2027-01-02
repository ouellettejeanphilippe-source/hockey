# Sur glace : les corps élastiques (2 janv. 2027)

- JP : *les corps sont étrangement élastiques, j'aime pas les sprites*. La cause venait de la PR 916 : après un geste, le joueur restait pris dans le squelette, 88 % du temps de jeu ; il redevient maintenant la planche en un quart de seconde (le détail dans `docs/decisions.md`).
- Une vérification de plus dans `check_glace_fente` (1,5 s et plus avant, 0,25 s après). Aucune borne existante n'a changé.
- Reste : les sprites eux-mêmes, des directions à montrer à JP. Rien d'essayé sur un vrai téléphone.
