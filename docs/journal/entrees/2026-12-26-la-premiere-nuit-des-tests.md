# 26 déc. 2026 — La première nuit des tests

**Le passage de nuit part tout seul ; il a trouvé un test d'écran de Sur glace qui rougissait au hasard, réparé sans toucher à son exigence.**

- Prévu à 3 h 17 (Montréal), parti à 10 h 41 le 25 déc. : GitHub lance les tâches planifiées de ce dépôt avec des heures de retard. 22 minutes. Tout vert, sauf `essai_glace_encadres` (et la bêta, non bloquante).
- `essai_glace_encadres`, « la stat reste au tableau plus d'une seconde » : 18 images au lieu d'environ 170. Un sifflet ou une échappée fait partir la stat, c'est voulu ; l'essai le comptait comme une faute. Il prend maintenant un autre moment du match dans ce cas seulement, trois fois au plus — `seul` dans ce que js/sur-glace.js rapporte aux juges.
- Prouvé : une stat qui part trop vite sans raison le rougit ; coupée par le jeu, il recommence ; toujours coupée, il rougit au dernier essai.
- Pas prouvé : que c'est bien un sifflet qui a coupé cette nuit-là (le journal du CI ne le disait pas ; l'essai le dira la prochaine fois).
- Depuis le 25 déc., 23 versions se sont posées toutes seules à la fusion (4.397.0 à 4.419.0).
