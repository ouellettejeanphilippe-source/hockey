# V42 — Le comptoir d'après-match (le petit marché), le devis

*Devis du 22 déc. 2026. Choix 1 retenu le 22 déc. par l'assistant, par délégation de JP (« Pour cette fois, choisis à ma place »).*

## La demande

JP, le 21 déc. : un petit marché après chaque gros match gagné. Le reste vient de l'assistant, pas de JP : deux cartes à 14 jetons, ou une maudite chassée à 20 ; un seul achat, facultatif, à condition que les jetons montrent que ça se paie sans vider le marché du quart. La pochette du quart reste au hasard.

## Ce qui existe déjà

- **Au marché du quart** (js/run.js `apresLeBilan`) : une pièce de banc parmi trois, à 32 jetons (`PRIX_PIECE`), et une carte montée d'une édition, à 20 jetons (`RUN.MONTER`).
- **Après un gros match gagné**, dans l'ordre :
  - les portes : trois joueurs, une relance à 8 jetons, puis 16, puis 32 ;
  - la pièce parmi trois, après un rival ou une élite ;
  - une carte de plus à la prochaine pochette (`R.bonus.plus`).
- **En séries** : un gros match ne paie aucun jeton, et un renfort s'ouvre déjà entre les rondes.
- **Les cartes de la bêta** s'achètent au bureau, en pochette mixte. La Bronze coûte 25 jetons pour deux joueurs et trois cartes au hasard ; son prix monte de moitié à chaque pochette du même quart.
- **Sortir une carte du paquet est déjà gratuit** (Alignement › Paquet, `sortirDuPaquet`). Le seul retrait qui puisse se payer est celui d'une **maudite** : elle entre par un pacte, et seule la carte de l'aumônier la fait sortir.

## Les jetons, mesurés

Le malin, à la bêta, avec la règle A : 64 graines, les mêmes que les juges. C'est un robot ; un joueur relance sans doute moins.

| | Valeur |
|---|---|
| Jetons gagnés par run | 609 |
| Jetons dépensés par run | 608, soit 100 % ; il en reste 41 à la fin (médiane 45), qui deviennent environ 4 médailles |
| Où ils partent, par run | relances des portes 244 · pochettes 174 · marché du quart, pièce et montée, 106 · histoires 46 |
| En main au marché du quart (médiane) | 48 · 48 · 51 · 53 |
| Dépensé au marché du quart | 80 % au 1er quart, 51 % au 2e, 43 % au 3e (le 4e est mal mesuré) |
| Gros matchs gagnés en saison | 2,8 par run (0,9 · 0,9 · 0,6 · 0,5 par quart), tous des rivaux : la mesure ne voit pas les affiches. Un joueur qui gagne ses affiches ouvre le comptoir bien plus souvent, et ce cas se mesure avec le code (§ Après le choix). |
| En main juste après un gros match gagné | médiane 70, 1er quartile 63 ; 32 ou plus dans 100 % des cas |

**Ce que ça dit.**
- **Le comptoir se paie sans vider le marché du quart.** Acheté à chaque gros match gagné, il coûterait 2,8 × 14 = 39 jetons par run, 6 % des gains. Au marché du quart suivant, la médiane passerait d'environ 48 à environ 36 jetons : la pièce (32) reste payable, mais la pièce et la montée ensemble (52) deviennent plus rares.
- **Le vrai arbitrage est avec les relances des portes** : c'est le plus gros poste, et le comptoir s'ouvre juste après elles.
- **Le proprio ne change pas.** Ses objectifs se tiennent à 95 %, 97 %, 69 % et 94 % selon le quart, et le comptoir ne touche pas aux jetons qu'il compte.
- **L'effet sur la Coupe n'est pas mesuré.** Il faut que le robot sache acheter au comptoir, donc du code. Ce sera la première mesure après le choix de JP, à 256 graines, contre les juges de la bêta, sans toucher une borne.

## Les choix pour JP

**1. Le comptoir après chaque gros match gagné en saison (recommandé, retenu).**
- Après un rival, une affiche ou une élite gagnés, avant de rentrer au bureau.
- Deux cartes de la banque, au niveau du quart, à 14 jetons, dont une qui couvre un moment vide de ton paquet si le paquet en a un. Ou bien : chasser une maudite, 20 jetons, si ton paquet en a une ; sinon, une troisième carte.
- Un seul achat, facultatif ; « Continuer » ne coûte rien.
- Les prix : 14 jetons, c'est un peu plus qu'une carte de Bronze au hasard (25 jetons pour cinq), mais tu la choisis, et c'est moins qu'une montée (20). La maudite à 20 vaut une montée.
- Le coût : jusqu'à environ 39 jetons par run.

**2. Le même comptoir, à la place de « une carte de plus à la prochaine pochette ».**
- Un gros match gagné donne toujours une seule récompense en cartes, mais choisie plutôt qu'au hasard.
- La suite d'après-match reste aussi longue qu'aujourd'hui : un écran pour un autre.

**3. Le comptoir après le rival seulement.**
- Au plus une fois par quart.
- Pour le robot, c'est le même chiffre (il ne gagne que des rivaux dans la mesure).
- Pour un joueur qui pose ses trois affiches par quart, c'est au plus quatre comptoirs de moins par quart : moins d'écrans, moins de jetons partis.

**La recommandation : le choix 1, avec la pochette du quart au hasard.** Le comptoir se paie : la médiane est à 70 jetons juste après le match, pour un prix de 14. Il ne prive pas le marché du quart de sa pièce. Et il répond à ce que la règle A ouvre : un moment vide de ton paquet se comble par un choix, plutôt qu'une carte donnée pour un seul match.

## L'écran

La maquette est à 390 × 844 (docs/maquettes/v42-comptoir.html et sa capture, v42-comptoir-390x844.png). Les faces sont celles du jeu (js/carte-jeu.js `faceDeJeu`) et la scène reprend les classes du marché du quart. L'écran se veut simple : les trois articles, leur prix, « Ton paquet » en une ligne, « Continuer » et l'achat.

## Après le choix

- **Le code** : `R.comptoir` à l'ouverture, l'achat, et le robot qui sait acheter ; sur une branche partie de #678.
- **Les mesures** : `check_run`, `check_neuf`, `essai_run`, `check_scene`, puis `mesure_run` à 256 graines avec et sans comptoir (les Coupes, les galons, « ça explose », les jetons), et le cas d'un joueur qui gagne ses affiches, où le comptoir s'ouvre le plus.
- **La PR** : avec `attends-moi` et le tableau. Si le comptoir fait sortir les Coupes de leur borne, les chiffres restent tels quels et la borne ne bouge pas.
- **Les écrits** : la page des règles et la décision.
