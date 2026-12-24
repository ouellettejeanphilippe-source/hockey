# 24 déc. 2026 : la qualité, hors de la glace (4.369.0)

JP : *je veux que ça feel plus qualité à tous les niveaux, on peut clairement faire mieux*. Ce lot : tout sauf Sur glace et le son. Méthode : jouer l'accueil, les menus, le 82-0, le Rogue, le match à cartes et Sur table à 390 × 844, classer ce qui a l'air pas fini, corriger dans cet ordre. Aucune règle du jeu ne change.

1. **Les choix à deux lignes** (« Nouvelle partie », la palette des Options) : le texte collait en haut de sa case, parce que l'habillage commun (`body :is(.seg button…)`) écrasait `.seg-wrap`. Cases égales, texte au centre. L'encre du choisi suit la couleur du club (`--sur-club-vif`, posée par `encreSur`) : du noir sur le rouge de Montréal se lisait mal, c'est du blanc maintenant.
2. **L'affiche « Un match »** : l'image était une capture d'avant, avec « DÉVIÉE, LEMAIRE » coupé, les lignes de balayage que JP a fait retirer et l'aide du clavier au bas. Une vraie scène d'aujourd'hui, devant le filet, sans texte. « 03 / 03 » se lit. L'ombre de l'affiche ne salit plus le bouton doré.
3. **Le match à cartes** : Pause et « Passer à la fin » s'écrasaient sur deux lignes à côté des vitesses ; ce sont deux icônes au téléphone (leur mot reste pour le lecteur d'écran). Le petit carré vide au coin d'une carte posée est parti (c'était le signe « pigée », sans sens une fois jouée). « Mise en jeu » est centré.
4. **Le chargement du Rogue** : « 54 saisons sur 55… » et sa roue deviennent l'écusson du club, un mot et une jauge ; elle court en `transform`, donc même pendant que le jeu calcule.
5. **Les tableaux larges et la main** : le bord droit s'estompe tant qu'il reste quelque chose à droite, au lieu de trancher un chiffre.
6. **Le repêchage du 82-0** : l'écusson ne touche plus le nom du club, le plafond prend toute la largeur, le tri « Points / %ARR » se lit au complet.
7. **Les boutons du bas du Rogue** : le mot et sa précision se resserrent (à 360 px, « Prendre la pièce » sortait de son bouton).

Juges : deux vérifications neuves dans `essai_ecrans` (le texte de chaque choix au milieu de sa case ; 4,5 pour 1 sur un club rouge).

Vu, pas touché, à poser à JP : la première ouverture du Rogue après une mise à jour prend de 10 à 15 s à un téléphone lent (classer les clubs de toutes les époques) ; au direct du Rogue, la glace est petite et la moitié de l'écran reste noire au début.
