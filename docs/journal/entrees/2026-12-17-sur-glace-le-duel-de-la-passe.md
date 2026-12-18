# 17 déc. 2026 · Sur glace : la passe à travers un adversaire se joue en duel (4.74.0)

JP : *une passe à travers un adversaire devrait pas toujours être interceptée, selon le niveau de passeur du passeur et le niveau défensif du joueur devant*. Sur carte : « Un duel passeur contre défenseur ».

## Ce qui clochait

Une passe qui touchait la lame (à `BATON.coupe`, 0,55 m) ou le corps d'un adversaire était coupée à tout coup, que le passeur soit Gretzky ou un plombier, que le joueur devant sache défendre ou non.

## Le duel (`chanceDeCouper`, js/physique.js)

La passe qui touche la lame ou le corps d'un adversaire lance un dé, une seule fois par adversaire et par passe (`R.duels`) : coupée 50 % du temps à cotes égales, 4 % de plus ou de moins par point d'écart entre la Défense de celui qui est devant et le Jeu du passeur, bornée de 10 à 90 % (`PASSE.duel`, `duelMin`, `duelMax`). Le duel perdu, il ne la touche plus : elle lui passe entre les patins (l'événement `traversee`). Le duel gagné, rien ne change : la lame la prend, le corps la fait dévier. Le gardien, un tir et une rondelle libre ne sont pas touchés. La phrase est dans les règles de l'écran.

## Juges et mesures

`check_physique` 249 vertes, quatre de plus : un adversaire planté sur la ligne, 60 passes par cas. Jeu 20 contre Défense 4 : 54 rendues ; 10 contre 10 : 24 ; Jeu 4 contre Défense 20 : 7 ; chaque duel gagné arrive au coéquipier visé. `tout.mjs` et `check_mort` verts.

IA contre IA, 20 matchs, avant et après : **2,2 → 3,4 buts par match** (le pointage perdu avec le patin plus fort et la fin du turbo est revenu), 17,0 → 13,2 changements de club par minute, 32 → 25 tirs au but. Le club « humain » joué par un script : bâton laissé dans le sens du patin (comme un pouce), la passe va à un coéquipier 65 → 72 %, à l'adversaire 32 → 24 % ; bâton pointé sur un coéquipier, au joueur visé 56 → 65 %, à l'adversaire 30 → 20 %. Ce sont des robots : la main de JP n'est pas mesurée.

Pas jugé : la sensation au téléphone ; `check_possession` pas relancé. Rien de touché dans js/glace-ia.js ni dans le placement (PR 530 en cours, qui porte la 4.73.0).
