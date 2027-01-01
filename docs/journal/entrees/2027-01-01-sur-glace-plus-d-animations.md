# Sur glace : beaucoup plus d'animations (1er janv. 2027)

- JP : *Ajouter beaucoup d'animation et améliorer celles qui existent déjà*. Treize gestes repris et une douzaine de neufs (`js/glace-corps.js`, la liste dans `docs/decisions.md`) ; le gardien bouge plus.
- Vu dans un match simulé de 50 secondes de jeu : le bras levé se coupait dès que le joueur virait ou freinait ; une fois parti, il se rend maintenant au bout.
- JP, devant la première vidéo : *ça a des limites des membres, tout peut pas 360*. Refait sur un seul squelette articulé (`js/glace-squelette.js`), poke check compris ; `js/glace-fente.js` est parti. `check_squelette` est neuf ; `check_glace_fente` lit le squelette, mêmes bornes.
- Connu : le passage de la planche au squelette change un peu le dessin du chandail. Rien d'essayé sur un vrai téléphone.
