# 17 déc. 2026 · Sur glace : la passe qu'un coéquipier laisse passer, l'écran du téléphone au plus de glace lisible (4.68.0)

JP, 17 déc. : *Améliorer les mécaniques sur glace, visibilité sur mobile, arena* ; puis : *je veux que l'écran donne le meilleur rapport glace et espace de jeu visible par lisibilité* ; *[les mécaniques] sont encore barebones et pas logiques, genre le passing qui est pas assez précis pour faire des jeux de passe, la gestion de l'énergie, les feintes*.

## Mesuré (8 matchs, le club A joué par un script qui vise un coéquipier dont la ligne est libre)

- Sur 1 092 passes : 44 % au joueur visé, 24 % à un autre coéquipier, 29 % à l'adversaire.
- Des 235 passes prises par un autre coéquipier, 114 l'étaient en moins de 0,4 s : un troisième joueur, près du porteur, la cueillait au passage.
- La feinte : 60 « mordu » sur 395, tirés au dé de la Défense. La fatigue : 12 % de vitesse au pire, rien à l'écran.

## Fait

- **Un coéquipier laisse passer la passe visée à un autre** (`BATON.laisse` 6 m/s, js/physique.js), tant qu'elle va encore vers le joueur visé. Au joueur visé : 44 → 55 %. `check_physique` : une scène neuve (elle échoue sans la règle), 244 vérifications.
- **L'écran : le plus de glace possible tant qu'on lit les joueurs** (`LISIBLE` 36 px, `TAILLE_JOUEUR`, js/sur-glace.js). L'échelle montre toute la largeur, sauf si un joueur ferait moins de 36 px de haut ; au téléphone de 412 px, 27 px avant, 21 m des 26 de large à l'écran maintenant. De côté, la caméra s'arrête à la bande (plus d'écran dépensé en gradins). Au doigt, le bout de près monte de `SOUS_LE_POUCE` (150 px) : ton filet se joue au-dessus du losange.

## Posé à JP sur cartes, rien de codé

- La passe : dosée (tape ou tiens), dosée avec le passe-et-va, ou juste plus vive (à 65 km/h, 58 % au visé).
- L'énergie : souffle et jambes, les jambes seules qui mordent, ou tel quel.
- La feinte : ce que l'autre fait décide (plus de dé), pareil et dirigée par le bâton, ou garder le dé.

## Ce que JP peut régler d'un chiffre

`LISIBLE` (36 : plus bas, plus de glace ; plus haut, plus gros), `SOUS_LE_POUCE` (150), `BATON.laisse` (6).

## À savoir

- Les rayures grises sur la glace sont les lignes de balayage voulues (`.sg-crt`, *feel plus old school*), pas un défaut ; proposé à JP de les retirer au téléphone, pas de réponse.
- Pas vérifié : le bout de près à l'écran (la capture automatique ne joue pas), la sensation en main.
