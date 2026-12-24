# Simulé : les tirs de barrage se disent (4.381.0)

**Trouvé en réparant `essai_exhibition`.** Un match réglé aux tirs de barrage s'affichait « Final en prolongation », la liste comptait un but de moins que le pointage, et la fiche du gardien battu lui retirait un arrêt. Le moteur est juste (le but de plus n'a pas de marqueur, comme à la LNH) ; c'est l'écran qui ne le disait pas.

**Fait** (js/exhibition.js) : « Final aux tirs de barrage », une colonne TB au tableau, une ligne sous les buts avec le compte, « (TB) » dans la liste d'une série de matchs, et ce but ne compte plus contre le gardien, ni dans les étoiles.

**`essai_exhibition`** : trois choses périmées, aucun bris pour le joueur. Il attendait 15 s une carte d'identité que le 82-0 n'a plus, pendant qu'un autre message remplaçait le sien ; il cherchait les affiches dans la pause au lieu du titre ; il ne trouvait pas playwright. Il vérifie maintenant les tirs de barrage.

**Mesuré** : 70 matchs simulés au navigateur, les buts listés font le pointage à chacun (un seul allé aux tirs de barrage).

**Pris du fil de Sur glace pour que le CI passe** : le frappé à deux doigts sort même quand une image tarde plus de 100 ms (`bougerLeBaton`, js/glace-doigt.js ; un juge de plus dans `check_doigt`). Le recul du pouce ne se lisait plus sur une machine lente ; `essai_glace_doigt` l'avait attrapé, 1 sur 4.
