# 12 déc. 2026 · La carte maudite (V35, mécanique 6 sur 14)

JP : *Fais les toutes.* Sixième des quatorze mécaniques neuves de la banque de cartes : la malédiction de Slay the Spire, au paquet du match.

- **Une sorte neuve, `maudite`** : elle ne se joue jamais (`optionDeCarte` la refuse), elle prend une place à la pige et se montre en gris dans ta main, à sa couleur (`--carte-maudite`). Elle n'est pas à collectionner : elle vit à part dans la collection (`J.maudites`), va toujours au paquet, en tête (`paquetDeLaCollection`), et se relit (`relireLaCollection`).
- **Deux maudites** : Le mauvais bond 🕳 (elle reste) et La crampe 🦿 (elle quitte le match quand tu joues deux cartes de suite, `S.deSuite`).
- **Elle entre par un pacte, elle part par l'aumônier** : Le pacte 📜 donne une très grosse chance tout de suite, puis se brise (il quitte le match et la collection) et une maudite au hasard entre dans ta pioche et dans ta collection, pour de bon ; L'aumônier ⛪ en sort une, du match et de la collection. Le match tient le compte (`S.collection` : entrées, sorties, brisées), la collection le relit après le match (`resumeDuMatch`, `nourrirLaCollection`).
- La collection de l'exhibition montre « Tes cartes maudites ». Les maudites posées pour la run (famille 24 : Le boulet, Le vestiaire divisé, 1940…) demandent la run elle-même ; elles viendront avec leurs mécaniques.

Mesuré : 40 matchs de robots, le pacte et l'aumônier au paquet avec une crampe : aucune erreur, 5,83 buts par match ; les maudites entrent, passent et sortent, la collection relue garde tout. `check_sauvegardes` : deux juges neufs (le pacte brisé et sa maudite gardée au paquet ; l'aumônier qui la sort), 48 vertes.
