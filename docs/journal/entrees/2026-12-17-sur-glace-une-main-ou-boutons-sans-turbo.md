# 17 déc. 2026 · Sur glace au doigt : à une main ou aux boutons, et plus de turbo (4.72.0)

JP, après l'essai de la 4.71.0 : *le gamefeel est à chier, le one hand joue pas du tout comme un hockey superstars, aussi, fuck le boost* ; *quitte à avoir dans les paramètres les deux et toggles, pour éviter problèmes de contrôles* ; *l'idée est qu'on veut jamais copier nos inspirations... mais faire mieux !*

## Ce qui clochait

Le coup de doigt et le losange vivaient sur le même écran : lever le pouce pouvait tirer pendant qu'on visait un bouton, et depuis la 4.70.0 seul un coup sec comptait. Un jeu à une main ne demande pas un geste réussi : lever le doigt agit, toujours.

## Deux façons, un interrupteur dans la pause (`choix.uneMain`, retenu)

- **À une main** (le départ au doigt) : tout l'écran est le bâton, le losange est caché. Lever le doigt agit à l'image même. Avec la rondelle : le tir si le bâton pointe le filet, passé le centre, sans allié dans cette direction ; sinon la passe, à celui que le bâton pointe ou au mieux placé. Le tir part plus fort quand le doigt filait en quittant l'écran. Sans la rondelle : le porteur adverse à 5 m, la mise en échec droit sur lui ; sinon ton joueur devient le plus près de la rondelle. À la mise en jeu, lever le doigt la prend.
- **Aux boutons** : le bâton patine, le losange fait les gestes, lever le doigt ne fait rien. `COUP` (le coup sec) est parti.

Ce qu'on fait de mieux que l'inspiration (ma lecture, à juger par JP) : la passe ne part jamais dans le vide, un allié dans l'axe du filet reçoit la passe au lieu d'un tir raté, et le geste vise sur la glace (droit sur le porteur), pas selon l'angle du pouce.

## Le turbo est parti

`PATIN.sprint`, `sprintJambes`, `SOUFFLE.turbo`, les deux turbos de l'IA (`REPLI.turbo`, `REPLI.jambes`, le porteur devant la glace libre) et le mot « Turbo » du losange. Le souffle ne se dépense plus qu'à la charge et à la feinte.

## Juges et mesures

`check_physique` 245 vertes (la scène du turbo prouve maintenant qu'il ne fait plus rien), `tout.mjs`, `check_mort`. Au toucher simulé : six glissés levés sans erreur de page, le losange caché à une main, revenu aux boutons. IA contre IA, 20 matchs : **2,2 buts par match** (2,8 avec le turbo, 3,4 avant le patin plus fort) : le pointage baisse, à reprendre avec JP. Pas jugé : la sensation sur un vrai téléphone. Mes chiffres : `UNE_MAIN.pres` 5 m, `fort` 1,2 px/ms. Une ligne du repli de `defendre` (le turbo) retirée dans le terrain du fil du placement.
