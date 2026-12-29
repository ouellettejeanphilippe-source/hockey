# Sur glace : le tir ne reste plus pris (29 déc. 2026)

Trouvé par un essai rouge sur une autre PR : un porteur dont le geste vibrait, sans tir ni passe. À deux doigts, ton joueur changeait pendant que le pouce armait un frappé ; le moteur éteint alors le bouton déjà tenu (JP, 22 déc. 2026). Au lever, le frappé attendait une charge qui ne venait jamais et tenait le tir pour toujours : ce porteur ne tirait plus. Il se lâche maintenant dès le pas suivant et le refus se sent (`entrees`, js/sur-glace.js). `essai_glace_doigt` le refait : 3 fois sur 3 avant, 0 sur 4 après.

Le même jour, « la rondelle gagnée en tenant ne part pas au lever » a rougi aussi, pour deux causes. La rondelle prise au milieu de l'image du coup de bâton partait en tir à l'image d'après (20 fois sur 20 en scène) : le coup du doigt tenu se dit maintenant au moteur (`harpon`), et le lâcher ne tire pas. Et un pouce armé pour une passe qui ne venait plus restait armé : il redevient le bâton. `check_physique` et `essai_glace_doigt` le jugent.

« Placer les boutons » : juste après un glissé, le navigateur avalait parfois le toucher suivant (« Terminé », « Passe »). Le doigt levé sur un bouton le presse maintenant lui-même (`touchend`, js/glace-boutons.js) — `essai_glace_boutons`, processeur freiné compris.
- À deux doigts, un glissé sec que le téléphone livrait en retard harponnait au lieu de mettre en échec : le pouce se lit à l'heure du doigt, plus à celle de l'image (`essai_glace_doigt`, « le glissé sec reçu en retard » : 1 sur 4 avant, 4 sur 4 après).
