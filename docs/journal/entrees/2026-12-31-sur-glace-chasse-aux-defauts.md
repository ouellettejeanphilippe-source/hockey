# Sur glace : la chasse aux défauts (31 déc. 2026)

JP, sur carte : « La chasse aux défauts » (rejouer une saison en simulation, noter ce qui accroche, le réparer). Vingt matchs avec un joueur simulé, puis tous les écrans au téléphone, debout et couché.

- **L'ordi planté devant le filet.** Le porteur derrière son but, l'adversaire qui venait le presser visait à travers le filet et restait devant, jusqu'à quinze secondes. Il en fait le tour (`parLeFilet`, js/glace-ia.js) : 2,6 s au plus sur douze mises en scène.
- **La rondelle que personne ne ramassait.** Une passe coupée à son départ restait une passe pour toujours, et deux joueurs la regardaient à leurs pieds trois secondes. Elle redevient libre après une seconde (`PASSE.laissee`, js/physique.js).
- **Le menu noir à l'ouverture.** L'aréna se peint d'abord en ébauche, au tiers de la taille, puis au net : une seconde de noir de moins, mesurée au processeur ralenti quatre fois.
- **Le début du match, en Lisse**, travaillait pour rien quand on partait un match dès l'arrivée au menu : le dessin du menu préparait encore ses images, une dizaine de toiles par image de jeu. Remplacé, il s'arrête (`fermer`, js/glace-lisse.js). Déjà là avant ; l'aréna qui se peint plus tôt l'a fait sortir au CI.
- **Au téléphone couché** : les icônes des traits ne couvrent plus la dernière cote dans « Tes trios », ton rang n'est plus caché sous le bouton à la saison, et « Tu montes au 6e rang » tient sur une ligne.
- **Les histoires d'avant-match** tournaient en ronde sur les quatre mêmes : la télé se souvient de cinq matchs au lieu de trois et demi (`MEMOIRE`, js/glace-diffusion.js).
- **Aux commandes**, « Le bouton ॥ » au lieu du signe seul, qui ne se lisait pas.

Vu et laissé : les longs dégagements qui glissent quatre secondes sans personne (c'est un dégagement), et l'arrêt de douze secondes avant les tirs de barrage. Jugé par `check_glace_accrocs`. Aucune vérification existante changée. Jamais essayé sur un vrai téléphone.
