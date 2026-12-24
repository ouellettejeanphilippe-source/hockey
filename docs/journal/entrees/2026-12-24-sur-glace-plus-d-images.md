# 24 déc. 2026 — Sur glace : plus d'images d'animation (4.361.0)

JP, 23 déc. 2026 : *ajouter frames aux joueurs, gardiens, arbitre, foule, etc*.

Aucune planche de plus à télécharger : `js/glace-pantin.js` tire les images neuves de celles qu'on a, en déplaçant des pixels sans en mélanger.

- **Les joueurs** : la foulée passe de 6 images et 8 temps à 12 images et 16 temps (la jambe à mi-chemin, le patin levé au retour, les genoux qui plient au départ, le tronc qui passe sur la jambe d'appui). Trouvé en chemin : de face, la poussée de la jambe gauche n'existait pas, et de dos un patin manquait ; ces jambes sont maintenant celles de l'autre côté, retournées. Le plus grand saut d'une jambe entre deux temps : 14 → 7 px de face, 13 → 7 de dos, 16 → 9 de profil.
- **Qui attend** respire, plus vite à bout de souffle, et suit la rondelle de la tête.
- **Le gardien** : pareil, des petits pas quand il glisse de côté, les jambières à moitié ouvertes en descendant et en remontant du papillon.
- **L'arbitre** patine en quatre temps dans toutes les vues ; il n'avait qu'un pas, de face et de profil.
- **La foule** : un partisan sur quatre bouge, chacun à son heure, plus à l'arrêt du jeu. Un but des visiteurs la fige toujours.
- Rien de tout ça ne bouge pour qui demande moins de mouvement. Le moteur n'en sait rien.

Juges : `check_pantin` (neuf), `check_foule` (trois exigences de plus).

`check_couverture` (neuf) juge la couverture du 24 déc. : sur trois jeux de graines, trois défenseurs à la rondelle 3,9 à 5,2 % (11,6 avant), l'homme laissé seul devant le filet 31 à 36 % (59 avant ; 44 à la livraison, avant les vraies positions), les attaquants ouverts 20 à 21 %.
