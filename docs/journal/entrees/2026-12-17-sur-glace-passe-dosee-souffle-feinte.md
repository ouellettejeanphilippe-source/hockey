# 17 déc. 2026 · Sur glace : la passe dosée qui ne part plus dans le vide, le souffle, la feinte que l'autre décide (4.69.0)

JP : *les mécaniques sont encore barebones et pas logiques, genre le passing qui est pas assez précis pour faire des jeux de passe, la gestion de l'énergie, les feintes* ; *les passes doivent être plus précises et attrapées facilement* ; puis, à l'essai : *je sais pas comment tu testes, mais je réussis beaucoup moins de passes que ça*. Tranché sur trois cartes : *Dosée : tape ou tiens*, *Souffle et jambes*, *Ce que l'autre fait décide*.

## Pourquoi JP ratait ses passes

Le robot de mesure pointait le bâton sur le coéquipier. Au doigt, le bâton est là où l'on patine. Rejoué ainsi (8 matchs, le bâton vers le filet, Passe pressée sans viser) : **une passe sur trois partait dans le vide** (226 sur 695, personne dans le cône de 70° du bâton), 46 % arrivaient à un coéquipier, 45 % à l'adversaire. Le fil du placement a mesuré la même chose de son côté (34 % au bon joueur).

- **Le bâton ne jette plus la rondelle** (`receveurDePasse`, `PASSE.pointe` 0,45 rad, `detour`, `couvert`) : pointé à 26° près d'un coéquipier, il décide, comme avant ; sinon la passe va au mieux placé (ouvert, proche, pas trop loin du bâton). Après : 65 % à un coéquipier, 33 % à l'adversaire, aucune dans le vide.
- **Le joueur visé présente sa lame** (`PASSE.tendue` 2,3 m) : il la prend de tous les côtés, pas seulement devant lui.
- **La passe dosée** (`PASSE.tape` 0,15 s, `plein` 0,5 s, `fort` 30 %, `espace` 3 m) : touchée, sur la lame ; tenue, elle part au relâchement, plus fort et devant lui. L'IA ne fait que la passe touchée.
- Passe visée par le robot, un coéquipier tiré au sort (couvert ou non) : 45 → 60 % au joueur visé, 37 → 27 % à l'adversaire. Tenue 0,5 s : 20 % à l'adversaire.

## Le souffle

`SOUFFLE` : une jauge de 0 à 100, en arc autour du rond de ton joueur (`MARQUE.souffle`). Le turbo en prend 25 par seconde, une charge 20, une feinte 15 ; elle remonte 0,5 s après, en 3 s, jusqu'aux jambes de la présence (au moins 30). Vidée : ni turbo, ni charge, ni feinte avant 20 (l'arc passe au rouge). L'IA joue sous la même règle.

## La feinte

Plus de dé : `litLaFeinte`, `lue`, `FEINTE.lit`, `aveugle`, `usee`, `relue` et l'événement `feinteLue` sont partis. Un harpon, un bâton soulevé ou une charge, en cours quand la feinte part ou lancés pendant elle, ratent, et celui qui s'est commis reste planté 0,35 s. Le défenseur qui attend n'est pas pris. L'IA répond à un geste commis 35 fois sur cent par décision (`FEINTE_IA.repond`).

## Essayé, retiré

Le receveur de l'IA qui allait couper la route de la passe (`recevoir`) : aucune passe de plus, et les buts tombaient de 3,6 à 2,1 par match (il cassait sa course). Retiré.

## Mes chiffres, pas ceux de JP

Tous ceux de `PASSE` et de `SOUFFLE` sauf le retour en 3 s, et `FEINTE_IA.repond`. La Défense d'un joueur ne sert plus à lire une feinte.

## Juges

`check_physique` 245 vertes (scènes de la feinte refaites, la passe touchée part au relâchement, le tir sur réception de l'IA recalé sur la lame tendue), `tout.mjs`, `check_mort`. IA contre IA, 20 matchs : 3,4 buts par match (3,5 avant), 17,3 changements de club par minute. Pas jugé : le doigté sur un vrai téléphone ; `check_possession` pas relancé.

Commis en local, pas poussé. Capture : `/mnt/project-files/sur-glace/tel-souffle-pointage.png`.
