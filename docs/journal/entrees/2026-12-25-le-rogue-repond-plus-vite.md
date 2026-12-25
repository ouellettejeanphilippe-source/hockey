# Le Rogue répond plus vite au doigt

Chaque toucher de la bêta mesuré du doigt à l'écran qui change, à 390 px, processeur ralenti quatre fois (un téléphone lent, simulé ; pas un vrai).

| Le toucher | Avant | Après |
|---|---|---|
| « Au match » (match à cartes), l'écran figé | 0,8 à 1,1 s | 0,3 à 0,4 s |
| L'onglet Alignement, la première fois | 0,9 s | 0,5 s |
| Ses lignes, la première fois | 0,7 s | 0,4 s |

**La cause** : l'échelle des cotes d'une saison (`saisonDe`, js/niveaux.js) se bâtit la première fois qu'on la demande, et l'adversaire apporte une saison neuve chaque soir.
- Ses listes d'axes se bâtissent poste par poste, à la première carte qui les demande (`listesDe`) : l'onglet Alignement ne paie plus pour rien.
- À la bêta, celles des deux clubs se préparent pendant qu'on lit Ce soir (`preparerLesNiveaux`, js/run-jeu.js). Un toucher dans la première seconde attend encore comme avant.
- À un arrêt, les cartes de la main se mesurent ensemble (`ajusterLesDos`, js/carte-jeu.js).

Aucun chiffre du jeu ne change. **Laissé** : l'écran du paquet prend 0,3 à 0,4 s à se dessiner ; c'est le dessin, pas le calcul.
