# Sur glace : les stats de tes joueurs (1er janv. 2027)

JP, sur carte : « Les stats de tes joueurs » (buts, passes et arrêts s'additionnent sur ta saison, avec tes meneurs et des trophées à la fin).

- **Le compte** (js/glace-stats.js) : après chaque match de la saison, les buts, passes et tirs de tes patineurs, les arrêts, buts contre et blanchissages de tes gardiens. La saison et les séries à part. Tout vit dans la saison gardée, donc ça suit d'un appareil à l'autre.
- **« Meneurs »**, à côté de « Classement » : toute l'équipe, du plus de points au moins, puis les gardiens. Une vue ouverte prend la place de la phrase et des soirs, son bouton « Fermer » au-dessus.
- **Un joueur chaud** : un but à trois matchs de suite ou plus, et la phrase de ce soir le dit.
- **Les trophées**, à la fin : le moteur (points), la gâchette (buts), le général (défenseur), le mur (gardien), le héros des séries. Personne n'en prend deux de la saison. « En vrai » donne sa vraie année à côté.

Une saison déjà partie compte à partir de son prochain match, et l'écran le dit. Jugé par `check_glace_stats` et `essai_glace_saison`. Jamais essayé sur un vrai téléphone.
