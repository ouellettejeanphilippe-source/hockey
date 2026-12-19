# 19 déc. 2026 — Main refusionnée une deuxième fois : tu patines le receveur (4.97.0)

Le lot 13 de l'amélioration continue. Main avait avancé de cinq PR (554, 556, 557, 558, 559 ; 4.96.0), dont l'écran épuré de
Sur glace (`ecranDuJeu`) et un juge neuf : tourné d'un côté ou de l'autre, le receveur tire du coup droit ou du revers.

**Ce qui part de mon lot du 18 déc.** Les jambes du receveur menées par l'IA pendant que la passe roule (`entreesDe`, le
champ `baton`) : main fait patiner le receveur par le joueur (*comme NHL 94*), et se tourner choisit le revers. Les deux ne
tiennent pas ensemble ; celui de main, tranché par JP après le mien, reste. Le tir et la passe sur réception sont visés par
ton bâton, comme sur main.

**Ce qui reste du mien** : le bouton tenu qui ne change qu'une fois, le joueur qui arrivera le premier (`premiersArrives`,
l'hystérésis), l'appui daté pendant le vol (`TAMPON_VOL`), le pouce levé à une main, le DOM qui ne s'écrit que s'il change
(remis sur `hud` avec `ecranDuJeu` : 4 écritures par seconde en match), l'accueil et l'écran relus, les badges du Rogue.

**Prouvé.** check_physique 293 verts, tout.mjs 49, check_mort, le navigateur sans erreur.
