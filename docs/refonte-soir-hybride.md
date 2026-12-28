# Ce soir · le match et les demandes du quart

## 1. Ce que JP a dit
Le 28 décembre 2026, devant les deux [maquettes](maquettes/soir-decisions.html) : *hybride*.

## 2. Ce que le joueur ressent
Je vois le match qui s’en vient, ce que le proprio attend et qui je peux envoyer devant le filet sans perdre le fil de mon quart.

## 3. Les règles du jeu
Le face-à-face de A garde les accès aux lignes. La projection se lit comme celle du début du soir. La feuille de B montre les trois comptes et ouvre le détail du quart. La mission d’apprentissage se distingue du proprio. L’analyste rapporte la séquence sans donner d’ordre. Deux gardiens côte à côte, un toucher pour choisir. Le bas confirme le gardien et le gain selon l’affiche.

## 4. Les chiffres
Chaque compte vient de l’état du quart. Exemple : 8 points sur 28, une demande à tenir sur trois. La place au classement reste provisoire. La chance reste celle du soir, arrondie à l’unité (65 victoires sur 100 donnent 65 %). Les jambes se lisent sur 100.

## 5. Les cas limites
En séries, la série remplace le quart. Un gardien blessé est indisponible. Le ballottage et le renfort passent avant la confirmation. Les matchs à cartes gardent leurs deux façons de jouer lorsqu’elles sont offertes. Un petit écran réduit la photo en premier. Clavier et manette gardent le bouton choisi.

## 6. Ce qu'il touche
`js/run-scenes.js`, `style.css`, `scripts/essai_run.mjs`. Interface : retour des trois comptes et du choix direct du gardien, à la place des raccourcis du 28 décembre. La projection fixe du 7 décembre reste. Vocabulaire et règles du Rogue respectés. Aucun changement de sauvegarde.

## 7. Ce qui part
`rangeeDuProprio` cède sa place à la feuille du quart. `function devantLeFilet` et son bouton qui inverse les gardiens laissent place à deux choix explicites. La variable locale homonyme de l’IA de Sur glace est indépendante. La mission perd son attribution au proprio. Les photos, les cartes, les gains et les portes restent : on réorganise les décisions déjà offertes.

## 8. Les réglages
Deux colonnes de gardiens, cibles de 44 px au minimum. Aucun réglage du moteur.

## 9. Les critères d'acceptation
- `check_scene` : les gestes restent visibles à 360 × 640, les scènes tiennent aux tailles de référence.
- `essai_run` : trois objectifs, deux gardiens, le choix et la projection persistent après reprise.
- `check_refonte` : les deux fonctions disparaissent, au moins une ligne retirée pour deux ajoutées.
- À juger par JP : le poids de la photo face aux objectifs.
