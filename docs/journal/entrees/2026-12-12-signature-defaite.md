# 12 déc. 2026 · La signature défaite et l'échange du siècle (V35, mécanique 14 sur 14)

JP, sur la carte de décision : *Oui, par les portes, sans club.* Aucun club de ta ligue ne reçoit personne ; « aucun échange avec les autres clubs » tient.

- **Deux cartes de run de plus** (la case du départ, `CARTES_DE_RUN`) : Le contrat déchiré ✂ et L'échange du siècle 📦, chacune une fois dans la run.
- **Le contrat déchiré** (`dechirable`, `dechirer`, js/run.js) : à la Masse, ton dernier joueur sorti (`R.derniere`, posée par `signer`) revient à la case de celui qui l'avait remplacé, qui repart. Ce que le revenant laissait au plafond s'efface, celui qui repart y laisse sa part (`RACHAT`). « Aucun joueur ne revient deux fois » plie pour lui seul, une fois. Il revient à sa carte de base.
- **L'échange du siècle** (`echangeDuSiecle`, `faireLEchangeDuSiecle`) : aux portes, quand trois joueurs sont tendus, ton meilleur joueur sort pour celui des trois de son groupe ; les deux autres prennent la case du plus faible de leur groupe ; `RUN.SIECLE` (30) jetons. Le plafond tient, sinon la carte ne s'offre pas ce soir.
- **Écartée** : L'offre hostile (signer chez un club de ta ligue : c'est l'échange que JP n'a pas rouvert).

Mesuré : `check_run` 37 vérifications vertes (deux neuves, sur des copies de la run : un bureau après une signature, des portes à trois joueurs). `tout.mjs` 39 verts, `check_mort` vert.
