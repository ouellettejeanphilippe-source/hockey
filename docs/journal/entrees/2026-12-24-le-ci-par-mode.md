# 24 déc. 2026 — Les tests : une PR ne passe que ce qu'elle touche, la nuit passe tout (4.374.0)

**Une PR de Sur glace n'attend plus les tests du Rogue et du 82-0 ; chaque nuit, tout passe au complet sur main** (JP : *c'est moi où les tests sont trop longs et complexes* ; sur carte : « Par mode, et tout la nuit »).

- scripts/lib/groupes.mjs (les juges par groupe), scripts/lib/terrains.mjs (le tri par le graphe des `import`), scripts/terrains.mjs, scripts/tout.mjs (plusieurs à la fois), .github/workflows/verifier.yml (710 lignes à moins de 300) ; `check_terrains`.
- Aucun juge retiré, aucune borne touchée. Plus rien ne roule à la fusion ; la bêta mesurée ne roule que la nuit.
- Mesuré ici : le commun, 59 juges, 2 min 47 à trois de front pour 8 min 12 de calcul.
- check_encadres, rouge sur main depuis la 4.370.0 : ses quatre matchs n'annonçaient plus aucun trio à l'arrêt ; il en joue jusqu'à huit tant qu'il n'en a pas un, la même exigence.
- Un bogue du jeu trouvé en route : au dessin lisse, un marqueur qui venait de donner ou d'encaisser un coup n'avait pas d'image pour fêter, et le dessin plantait à chaque image de sa fête — js/glace-lisse.js `imageLisse` ; `check_glace_lisse`, `essai_glace_doigt`.
- Reste : mesurer les vraies durées sur les prochaines PR, et lire la première nuit.
