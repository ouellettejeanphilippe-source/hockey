# 19 déc. 2026 - Les règles vraies (4.127.0)

**La page des règles ne ment plus. Pour La saison : l'entraîneur et deux pièces sont tirés pour toi, jusqu'à dix-sept joueurs viennent de ton cartable avant six tours de repêchage dans toute la ligue, on décide à Ce soir et on lit la vue du quart, et la bêta joue ses gros matchs aux cartes. Pour le 82-0 : la fiche montre les cotes sur 20. Trois sections courtes s'ajoutent, pour À cartes, Sur glace et Simulé. Le match au plateau sans repêchage s'appelle maintenant « match rapide » ; « exhibition » ne nomme plus que Simulé.**

- index.html (`#pageRegles`, `#npExhibition`), js/modes-table.js (le titre du match rapide), `.claude/rules/vocabulaire.md` (« exhibition », « match rapide »). Le pourquoi : docs/decisions.md ; le constat 15 de l'audit des modes.
- Juge : `check_clarte` (31 vérifications), qui rougit sur la page d'avant (5 fautes). Il ajoute une phrase qui dit un fait, liée au fait du code qui la rend vraie (15 phrases) ; aucune des 8 phrases devenues fausses n'est redite ; chaque mode du titre a sa section ; « exhibition » ne nomme que Simulé. La borne de mots passe de 2 740 à 2 880.
