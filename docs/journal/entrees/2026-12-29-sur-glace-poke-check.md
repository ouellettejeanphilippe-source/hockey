# Sur glace : le poke check qui tient l'espace, la rondelle qui ne saute plus (29 déc. 2026)

JP : *Poke check plus similaire aux jeux modernes, genre, c'est aussi outil de spacing, pis l'aimant est trop fort présentement, on dirait que la puck se téléporte*.

- La rondelle prise au bout du bâton garde son erre, et c'est la lame qui s'étire vers elle (`TEND`, js/physique.js). À l'écran, elle glisse sur la palette au lieu d'y sauter (`rondelleVue`, js/sur-glace.js).
- Le poke check tenu garde le bâton sorti (`GARDE`) : il coupe les passes sur sa ligne ; au doigt, glisser choisit le côté. L'ordinateur des deux clubs s'en sert et l'évite.
- À l'entracte, une histoire déjà vue souvent coûte plus cher : il en faut cinq sortes en huit matchs (`usure`, js/glace-diffusion.js).
- L'ordinateur freine moins par à-coups (`TIENT_IA`, js/glace-ia.js).
- Trois juges neufs dans `check_naturel`. Le pourquoi et les mesures : docs/decisions.md.
- Ensuite : les défenseurs qui pincent, un attaquant qui couvre (JP, le même soir).
