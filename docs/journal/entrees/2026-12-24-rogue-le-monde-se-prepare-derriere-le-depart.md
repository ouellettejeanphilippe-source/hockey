# Rogue : le monde se prépare derrière « Le départ » (4.382.0)

Suite de la demande de JP du 24 déc. (*que ça feel plus qualité à tous les niveaux*). Après chaque mise à jour, ouvrir le Rogue faisait attendre : charger 55 saisons, puis classer 1 366 clubs d'un bloc, l'écran figé. Pendant ce temps, « Le départ » (l'entraîneur à lire) laissait le téléphone à ne rien faire.

**Fait** (js/run-jeu.js, js/run.js).
- `preparerLeMonde` : dès « Le départ », les saisons se chargent et se classent une à la fois, une image rendue entre deux. « Commencer » n'attend que ce qui reste, et sa jauge avance pendant le classement.
- Une run en cours garde le classement de sa version tant que les cotes et le nombre de saisons sont les mêmes (`lireLesForces`). Avant, chaque numéro de version la faisait reclasser. Une run neuve se classe toujours avec la version du jour.

**Mesuré** (téléphone simulé, processeur ralenti 4 fois, serveur local, une passe chacun ; d'une passe à l'autre, le même code varie de 1 à 2 s).

| | Avant | Après |
|---|---|---|
| « Commencer » après 10 s de lecture | 10,7 s | 1,2 s |
| « Commencer » sans rien lire | 7,2 et 8,4 s | 7,9 et 8,8 s |
| Une run en cours, après une mise à jour | 6,7 s | 2,7 s |

Les forces des 1 366 clubs sont identiques avant et après (même empreinte). Pendant la lecture, la plus longue image dure 150 ms, 12 images passent 100 ms.

**Les juges** : trois vérifications de plus dans `essai_run`.

**Reste** : qui touche « Commencer » sans rien lire attend autant qu'avant.
