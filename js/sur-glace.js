/**
 * SUR GLACE — L'ÉCRAN (31 oct. 2026). JP : *faire un jeu 2D avec une physique crédible, pas refaire un jeu de
 * 30 ans* ; *go* ; puis *avoir toutes les mécaniques de hockey*. Deux vrais clubs, n'importe quelle époque, un match
 * joué à la manette, seul ou à deux ; ou l'entraînement, le terrain de jeu d'un seul patineur. Tout ce qui bouge vit
 * dans js/physique.js (des mètres, des secondes, un pas fixe) et les neuf autres dans js/glace-ia.js ; ici, on lit
 * la manette, le clavier ou le doigt, on dessine au canevas, on fait sonner et vibrer les événements et on tient
 * le tableau. Vue de haut, la caméra suit la rondelle ; debout au téléphone, couchée en mode large, comme la
 * caméra des NHL modernes à la télé. Pendant le jeu, l'écran est épuré comme NHL 94 (JP, 19 déc. 2026) : le pointage,
 * l'horloge et les punitions, ton nom ; les tirs et les invites de boutons attendent l'arrêt de jeu.
 *
 * LES MÊMES PITONS QUE LES NHL CLASSIQUES (JP, 1er nov. 2026) :
 *   le bâton gauche, les flèches ou WASD   patiner (le bâton à l'envers : freiner)
 *   A ou RT, Espace                        la passe ; sans la rondelle, changer de joueur ; à la mise en jeu, quand le curseur est dans le vert
 *                                          (le bâton tenu dit où elle part : derrière, le défenseur ; de côté, l'ailier) ;
 *                                          le bâton tiré vers l'arrière, un coéquipier qui suit : la passe laissée
 *   X tenu, Maj tenue                      charger le tir ; lâché, il part ; sans la rondelle, le harpon ; collé au
 *                                          porteur, de côté, soulever son bâton (le même piton)
 *   RB, X, Maj                             sans la rondelle, le poke check ; tenu, le bâton reste sorti, et le bâton droit le pointe
 *   B, Ctrl                                sans la rondelle, l'élan d'une mise en échec (le turbo est parti le 17 déc. 2026)
 *   Y, E                                   changer de joueur ; avec la rondelle, la feinte (le bâton dit de quel côté) ;
 *                                          sans elle, la rondelle dans tes patins, la pousser du patin (`BOTTE`) ;
 *                                          à l'arrêt de jeu, le trio suivant (comme NHL 94)
 *   (rien)                                 protéger la rondelle : lent, un adversaire collé, la lame passe de l'autre
 *                                          côté du corps ; fatigué à la porte de ton banc, tu sors, le suivant entre
 *   le bâton droit                         le bâton de hockey (js/glace-manette.js) : vers le filet, le poignet ; reculé puis poussé, le frappé ;
 *                                          de côté, la rondelle suit, d'un coup sec la feinte ; sans elle, la mise en échec
 *   LB ou LT, Q                            patiner à reculons (le cap tenu vers le jeu)
 *   Start, Échap, ✕                        la pause : reprendre, retirer le gardien, les règles, quitter
 *   A ou X martelés                        la bagarre (les gants tombés : chaque appui, un coup)
 *   A, X, Start, le bouton à l'écran       passer la reprise d'un but ; fermer les alignements, l'entracte
 */
import { ATTRAPE_DE_LA_DROITE } from '../data/mitaines.js';
import { bleueFermee, seReplacer, cibleDuTir, batonPorterait, nouvelleGlace, nouveauMatch, avancer, remise, figer, degeler, reglesDeLaGlace, partDuBonus, TOUCHES_DU_DOIGT, POIGNET, lame, dansLesPatins, parametresDuPatineur, parametresDuGardien, receveurDePasse, recoitUnePasse, premiersArrives, SOUFFLE, PASSE, plier, retirerGardien, changerDeGardien, porteDuBanc, leveraitLeBaton, DIFFICULTES, MATCH, FORME, mineure, MEJ, L, W, COIN, LIGNE_BUT, BLEUE, POINT, FILET, BATON, BANC, GARDIEN, CELEBRATION, ECHEC, enEchappee, trioALaRemise, PAS as PAS_MOTEUR } from './physique.js';
import { decisionIA, STRATEGIES, styleDuClub } from './glace-ia.js';
import { grainDeGlace } from './arena-art.js';
import { COUPE, accrocher, bannieresDe, commencerLaFete, dureeDeLaFete, rassembler } from './glace-coupe.js';
import { SERIES, jouerLeSoir, nouvelleSaison, prochain, relireLaSaison } from './glace-saison.js';
import { chaleurDe, compteARegler, RIVAUX } from './glace-rivaux.js';
import { noterLesJoueurs } from './glace-stats.js';
import { C, ecranDeLaSaison, ecranDesClubs, ecranDuChoix, ecranDuMenu, motDeLaSaison, poserLesSaisons } from './glace-menus.js';
import { LIEUX, flocons, lieuDuMatch } from './glace-lieux.js';
import { COTE, imageDeRondelle, suiviDeRondelle, animerLaRondelle } from './glace-rondelle.js';
import { jauge } from './glace-engagement.js';
import { motifs,cleTenue,chandail,clubEnBlanc } from './glace-chandails.js';
import { RONDELLE } from './physique.js';
import { passifAllume, aConnaitre } from './glace-passifs.js';
import { maniement, couler } from './glace-maniement.js';
import { LUMIERE, eclairer, USURE, tracer, ebranlement } from './glace-lumiere.js';
import { DOIGT, DROIT, suivreLePouce, courseDuDoigt, viser, feinteDuDoigt, glissade, versLeFilet, MANCHE, axeDuBaton, poserLeBaton, bougerLeBaton, mainsDuBaton } from './glace-doigt.js';
import { course, droitNeuf, bougerLeDroit, mainsDuDroit, nommer } from './glace-manette.js';
import { lesManettes, dirigerLaManette, defiler } from './manette.js';
import { enFete } from './glace-corps.js';
import { gesteDePlus, gesteAuRepos, gesteDuGardien, planchePliee } from './glace-gestes.js';
import { TEMPS as TEMPS_FOULEE, HANCHES, IMAGES as IMAGES_FOULEE, imageDeFoulee as fouleeEnTemps, secroise, gesteQuiVit, vit, pasDArbitre } from './glace-pantin.js';
import { patinIllustre, filetIllustre, officielIllustre, reserverPose } from './glace-illustree.js';
import { VITRE, horsGlace, placesDeFoule, habitDeFoule, etatDeFoule, autreTemps, agite, flashDePhoto } from './glace-foule.js';
import { PARTISAN } from './glace-partisans.js';
import { PANNEAU, peindreLeDecor } from './glace-decor.js';
import { DUREE_CARTE, planSerre, bandeSortie, serrerSur, RALENTI, gesteARevoir, gesteDeLArret, totalDuMarqueur, bandeDuBut, bandeDesPasses, CASQUETTE, tourDuChapeau, lancerLesCasquettes, casquetteA, BALAI, balai, approche, bandeDeReprise, PRESENTATION, presentation } from './glace-tele.js';
import { pointage, poserLePointage, motDePeriode, haut, onglets, comparer, parPeriode, etoiles, titreDeFin } from './pointage.js';
import { nouvelleFile, choisir, montrer, placeDe, poserLaLigne, seTouchent, compterLaZone, plateauDeLArret, premierArret, plateau, vedetteDe, enFiche, enSaison, DUREE_PLATEAU, bande, parNom } from './glace-encadres.js';
import { ouvrirLaScene, sceneOfferte } from './glace-scene.js';
import { plan, surLePlan, peindreLePlan, visages } from './glace-arene.js';
import { anglesDuBut, anglesDeLArret, angleDEnBas, dessinerLeFilet } from './glace-angles.js';
import { pctArrets, sujet } from './glace-analyse.js';
import { noterLeTir, avantMatch, entrePeriodes, apresMatch, retenir } from './glace-diffusion.js';
import { segment, emission, toutesLesStats } from './glace-segments.js';
import { ANCRE_ARBITRE, ATLAS_ARBITRE, PALETTE_ARBITRE, filetIndexe, IMPACTS, FLOCON, VOYANTS, occupantsDeBanc } from './arena-props.js';
import { lesOfficiels, menerLesOfficiels, rendreLesOfficiels } from './glace-officiels.js';
import { GESTES_GLACE } from './gestes-glace.js';
import { FOULEES_GLACE } from './foulees.js';
import { PATINEURS, DROITIERS, GARDIENS, LARGEUR, HAUTEUR, ANCRE } from './sprites.js';
import { cellules, lignes } from './formation.js';
import { nouvelleGraine } from './sim.js';
import { unitesParDefaut, lireLAlignement, lireLeJoueur, joueurSur100, ficheDuJoueur, traitsDeGlace, clubSur100, clubsGarnis, lireLeClub, motDesCotes, NB_TRIOS, NB_PAIRES } from './cotes-sur-100.js';
import { coupDeGlace, fouleReagit, ambianceFoule, couperLaGlace, rangerLOrgue, preparerLaMaison } from './sons-glace.js';
import { chargerLaBanque } from './sons-banque.js';
import { esc, deNom, estD, entierDeGraine, hache, poser, mouvementReduit, borne as clampN, vibrer as vibrerLeTelephone, essayerLaVibration, nomCourt, ord, cap, phraseDeClubs, surCent } from './util.js';
import { VERSION } from './version.js';
import { alluresDuClub } from './glace-allures.js';
import { lireDisposition, orientation, appliquerLesBoutons, bordDesBoutons, ouvrirLePlaceur } from './glace-boutons.js';
import { LECONS, CERCLE_LECON, DUREE_LECON, poserLaLecon, iaDeLaLecon, suivreLaLecon, resteALaLecon, dejaJoueDe } from './glace-lecons.js';
import { codeDuClub, franchiseDuCode } from './franchises.js';
import { CAMERAS, CAMERA_DEFAUT, GRADINS, PIXEL, HAUT, geometrie, travers, enLong, auSol, versGlace as versLaGlace, angleEcran as angleSurLEcran, leve, cameraPour, zoomPour, cadrer, poser as poserLaCamera, enRelief, champ } from './glace-camera.js';

const FOULEES = 8;       // les temps de la foulée du moteur (`s.foulee`)
const VIRAGE_PENCHE = 1.3;   // à partir de ce virage (rad/s), à vitesse, le patineur se couche dans la courbe
const VIRAGE_VITESSE = 4.5;  // … et à partir de cette vitesse, m/s
const DIRECTIONS = 8;    // cinq vues du patineur et trois reflets
const GEL = 0.06;        // l'arrêt sur image d'une mise en échec qui renverse, s (le hit stop)
export const INVITES = 8;   // les invites de boutons restent ça de secondes de jeu au début d'un match, puis seulement aux arrêts
/*
 * LA REPRISE D'UN BUT (le lot 4) : l'écran garde ce qu'il a dessiné des `duree` dernières secondes (un tampon : les
 * positions, les poses, la rondelle — le moteur, lui, ne se rejoue pas : son hasard ne se garde pas) ; `attente` s après
 * le but (la célébration du lot 5 : `CELEBRATION.duree`, les coéquipiers serrés sur le buteur, son bâton levé), le
 * match s'arrête : elles se rejouent au ralenti (`vitesse`), de près, puis la bande du marqueur revient avec ses passeurs
 * (`DUREE_CARTE`, js/glace-tele.js ; JP, 22 déc. 2026 : « Reprise plus courte » : elle et la reprise tiennent dans les
 * 11,5 s d'avant). A, X, Start ou le bouton passent les deux ; à deux, chacun le peut. Aux autres arrêts, le geste des
 * dernières secondes se revoit de la même façon (`RALENTI`), sans cette bande.
 */
const REPRISE = { duree: 3.2, vitesse: 0.4, suivie: 0.55, attente: CELEBRATION.duree };
const COULEURS = {
  ligne: '#d0021b', bande: '#2b2f3a', noir: '#0a0b0e',
  toi: '#f47b20', plot: '#8d939f', blanc: '#f4f4f4', encreBlanc: '#111', contour: '#1b1d24', ombre: 'rgba(0,0,0,0.25)',
  baton: '#9a6a34', lame: '#1c1c22', jambiere: '#f2f4f7', pantalon: '#1f2230',
  or: '#e7a81e', lumiere: '#ff2a2a', lampe: '#5a1414', passe: '#ffe14d', vert: '#46c882',
  trait: '#101014', peau: '#e8c39e', peauOmbre: '#c49672', jambiereOmbre: '#c4c9d2', patin: '#15161c', batonOmbre: '#5f3f1a', ombreSprite: 'rgba(8,20,48,0.26)',
  colonne: '#0b0d12',   // la colonne des boutons à la télé, hors de la glace
  radarFond: 'rgba(10,11,14,0.75)', radarGlace: 'rgba(232,238,243,0.9)', radarBleue: '#1f55b5', radarVue: 'rgba(16,24,48,0.35)', doigt: 'rgba(255,255,255,0.08)', doigtTrait: 'rgba(255,255,255,0.6)', doigtNuit: 'rgba(16,24,48,0.4)', doigtPlein: 'rgba(255,255,255,0.6)',
};
/* Mélanger une couleur hexadécimale vers le blanc (k > 0) ou le noir (k < 0). */
function teinter(hex, k) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const canal = v => { const x = k > 0 ? v + (255 - v) * k : v * (1 + k); return Math.max(0, Math.min(255, Math.round(x))); };
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => canal(v).toString(16).padStart(2, '0')).join('')}`;
}
/*
 * LES RAMPES DES SPRITES (16 déc. 2026 ; JP : *plus beau aussi*, le joueur trapu). Un ton ne fait pas que foncer : le
 * ton éclairé monte et tire vers le jaune de la lumière, le ton d'ombre descend et tire vers le bleu de la glace. Une
 * couleur foncée (le marine, le noir) monte plus fort, sans se délaver : c'est son ton clair qui dessine le joueur.
 */
const rvb = hex => { const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim()), n = m ? parseInt(m[1], 16) : 0x808080; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const clarte = hex => { const [r, v, b] = rvb(hex); return (0.3 * r + 0.59 * v + 0.11 * b) / 255; };
const enHex = c => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const FONCE = 0.24;      // sous cette clarté, un chandail est foncé : ses traits intérieurs s'éclaircissent au lieu de foncer
function ton(hex, k) {
  const c = rvb(hex), l = clarte(hex);
  if (k > 0) { const plus = 255 * k * 0.5 * (1 - l); return enHex([c[0] * (1 + k) + plus * 1.15, c[1] * (1 + k) + plus, c[2] * (1 + k) + plus * 0.8]); }
  const f = 1 + k * (1 - 0.4 * l);
  return enHex([c[0] * f * 0.96, c[1] * f, c[2] * f * 1.06 - 10 * k]);
}
/*
 * LES LOCAUX (JP, 21 déc. 2026 : *toi à domicile par défaut*, une bascule Domicile / Visiteur à l'avant-match) : `locaux`
 * dit qui reçoit, A (toi, d'office) ou B. Le moteur n'en sait rien ; le rendu et le son, si : leurs chandails de couleur,
 * leur écusson au centre, leurs gradins, leur foule qui monte quand ils attaquent, l'orgue à leur but.
 */
let locaux = 'B';   // avant le premier match, celui des chandails de secours ; chaque match le pose (`habillerLesClubs`)
const LOCAUX = c => (c && c.domicile === 'eux' ? 'B' : 'A');
/*
 * Les chandails : le visiteur porte le blanc pour toutes les saisons. La bande
 * (les épaules, l'ourlet, les bas) et les gants prennent la couleur du club qui tranche sur le chandail : son liseré,
 * sinon son encre (Toronto : un liseré marine sur du marine). Le casque porte la vraie couleur, le pantalon son ombre.
 */
const tranche = (fond, b) => (b.stripe && Math.abs(clarte(b.stripe) - clarte(fond)) >= 0.2 ? b.stripe : b.ink);
const enCouleur = b => ({ seconde: b.stripe, bg: b.bg, ink: b.ink, epaule: tranche(b.bg, b), casque: b.bg, pantalon: ton(b.bg, clarte(b.bg) < FONCE ? -0.35 : -0.5), tribune: [b.bg, b.stripe || b.ink] });
const enBlanc = b => ({ seconde: b.stripe, bg: COULEURS.blanc, ink: COULEURS.encreBlanc, epaule: b.bg, club: b.bg, casque: b.bg, pantalon: ton(b.bg, -0.3), tribune: [b.bg, b.stripe || b.ink] });
const chandails = (bandA, bandB, clair = 'B') => ({ A: clair === 'A' ? enBlanc(bandA) : enCouleur(bandA), B: clair === 'B' ? enBlanc(bandB) : enCouleur(bandB) });
const CLE = 'cap82_glace';
// Les planches de 96 pixels et les anciennes poses de secours partagent les teintes du club.
const sprites = new Map();
function teintesDe(eq) {
  const club=couleurs[eq], u=club.uniforme;
  const c=u ? {...club,bg:u.fond,epaule:u.bande,casque:u.casque,pantalon:u.pantalon} : club;
  const fonce = clarte(c.bg) < FONCE;
  return {
    k: COULEURS.trait, J: c.bg, j: ton(c.bg, fonce ? 0.4 : 0.3), d: ton(c.bg, -0.3), c: ton(c.bg, -0.6), i: fonce ? ton(c.bg, 0.75) : ton(c.bg, -0.45),
    T: c.epaule, S: COULEURS.peau, s: COULEURS.peauOmbre, H: c.casque, h: ton(c.casque, fonce || c.club ? 0.6 : 0.35),
    P: c.pantalon, p: ton(c.pantalon, 0.45), G: u?.gant || c.epaule, K: COULEURS.patin,
    B: COULEURS.baton, E: COULEURS.batonOmbre, b: COULEURS.lame, Q: COULEURS.jambiere, q: COULEURS.jambiereOmbre, W: COULEURS.jambiere, o: COULEURS.ombreSprite,
  };
}
/* Les directions de l'écran (0 = vers la droite, puis dans le sens des aiguilles) : huit pour le patineur, quatre pour le gardien. */
const HUIT = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
const QUATRE = ['E', 'S', 'O', 'N'];
/* Une ligne de js/sprites.js dépliée : une suite de vides y est écrite par son nombre (« 12 » pour douze points). */
const deplier = ligne => ligne.replace(/\d+/g, n => '.'.repeat(+n));
/*
 * Le sprite d'un club dans une pose et une direction, teint une fois et gardé. LA MAIN (le lot 5) : `cote` dit de quel
 * côté du corps est la lame (+1 à sa droite : la planche du droitier ; -1 : celle du gaucher) ; une pose que le
 * droitier n'a pas (la chute, l'épaule) prend celle du gaucher.
 */
function spriteDe(eq, genre, pose, dir, cote = -1) {
  const nom = (genre === 'G' ? QUATRE : HUIT)[dir];
  const droite = genre !== 'G' && cote > 0 && !!DROITIERS[nom][pose];
  const cle = `${eq}:${genre}:${pose}:${dir}:${droite ? 'D' : 'G'}`;
  let im = sprites.get(cle);
  if (im) return im;
  const planche = (genre === 'G' ? GARDIENS : droite ? DROITIERS : PATINEURS)[nom];
  const lignes = (planche[pose] || planche.repos || planche.garde).map(deplier);
  const teintes = teintesDe(eq);
  im = document.createElement('canvas');
  im.width = LARGEUR; im.height = HAUTEUR;
  const g = im.getContext('2d');
  lignes.forEach((ligne, y) => [...ligne].forEach((ch, x) => { const t = teintes[ch]; if (t) { g.fillStyle = t; g.fillRect(x, y, 1, 1); } }));
  sprites.set(cle, im);
  return im;
}
/* Les visages : la vraie face d'un joueur à la barre du nom, aux étoiles, aux buts (JP : *rond avec face d'un joueur*). */
const VEDETTES = [8478402, 8471675, 8447400, 8448782, 8471214, 8448624];   // McDavid, Crosby, Gretzky, Lemieux, Ovechkin, Lafleur
const PLOT = 8459455, GARDIEN_VISAGE = 8451033;                             // Pronger ; Roy
const mug = id => (id && ctxJeu && ctxJeu.mug ? `<span class="sg-mug">${ctxJeu.mug({ id })}</span>` : '');

let el = null, canvas = null, cx = null, etat = null, raf = null, dernier = 0, ctxJeu = null;
let cam = { x: 0, y: 0, k: 20, vx: 0, vy: 0, vp: 0, vq: 0 };
let G = geometrie('debout', 1);   // la vue de la caméra : la glace debout ou couchée, et son sens (js/glace-camera.js)
let touche = { haut: 0, bas: 0, gauche: 0, droite: 0, passe: false, tir: false, echec: false, changer: false, recul: false };
const TACTILE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;   // un écran qu'on touche : le losange, le bâton au repos
let manchePose = null;
const pouceInitial = (w,h,gauche=0,bas=0) => ({
  x:gauche+clampN(w*.2,62,104), bas:bas+clampN(h*.16,100,155)
});
const pouce = () => manchePose ? { x: manchePose.x, bas: taille.h - manchePose.y } :
  pouceInitial(taille.w,taille.h,taille.gauche,taille.bas);
let doigt = null;        // le bâton du doigt : { id, x0, y0, x, y }
let boutons = { passe: false, tir: false, echec: false, changer: false };
let flash = { mot: '', reste: 0 };
let debutDuJeu = null;   // l'heure du match (`etat.t`) où le jeu a commencé : les invites s'effacent `INVITES` s plus tard
let vueEntiere = false;
let taille = { w: 1, h: 1, dpr: 1, large: false };
let tonVisage = VEDETTES[0];
const MAINS = ['deux', 'une', 'boutons'];   // les trois façons de jouer au doigt (`choix.mains`)
let choix = null;        // l'affiche : { A: { saison, club }, B: {…}, periode, horsjeu, degagement, series, deux, difficulte, vibration, strategie, mains }
let couleurs = chandails({ bg: COULEURS.toi, ink: COULEURS.blanc, stripe: COULEURS.encreBlanc }, { bg: COULEURS.plot, ink: COULEURS.blanc });
/*
 * LE TRACÉ DU PLACEMENT (16 déc. 2026 ; JP : *leurs zones d'influence*, *des « lignes » entre les joueurs*) : la touche V
 * le montre et le cache. Sous les patineurs, la zone de chacun (sa cellule de Voronoï : ce qui est plus près de lui que
 * de tout autre) à la couleur de son club, et les lignes de son club (la triangulation de Delaunay : qui est voisin de
 * qui). Un outil pour voir la formation, pas un affichage du match : rien ne le montre d'office.
 */
const TRACE_PLACEMENT = { zone: 0.2, bord: 0.5, ligne: 0.85, large: 0.14 };
let voirPlacement = false;
/*
 * LE DESSIN LISSE (JP, 22 déc. 2026 : « Essaie b » ; 23 déc. : « Lisse d'office, tout au complet ») : js/glace-lisse.js dessine
 * les patineurs, les gardiens et l'arbitre. Le réglage passé à Pixels, rien ne se charge et les planches en pixels jouent. Le
 * fichier manque (pas encore arrivé, hors ligne la première fois) : on reste en pixels, et le réglage le dit.
 */
let lisse = null, lisseRate = false;
let nouveau = null, demandeDessin = 0;
const dessins = ['Pixels','Lisse','Nouveau'];
const dessinGarde = m => {
  const pixels = m.lisseDOffice && m.lisse === false && !m.nouveau, nouveau = m.nouveauDOffice ? !!m.nouveau : !pixels;
  return { nouveau, lisse: !nouveau && m.lisse !== false };
};
const dessinChoisi = () => choix.nouveau ? 2 : choix.lisse ? 1 : 0;
const moduleLisse = () => import('./glace-lisse.js');
async function chargerLeDessin() {
  // Le dessin d'avant reste jusqu'à ce que l'autre soit prêt : jamais Pixels
  // entre les deux. Rend faux si une demande plus récente a pris la place.
  const demande = ++demandeDessin, voulu = dessinChoisi();
  lisseRate = false;
  let rendu = null;
  try {
    if (voulu === 2) rendu = await (await import('./glace-nouveau.js')).ouvrirNouveau();
    else if (voulu === 1) rendu = await (await moduleLisse()).ouvrirLeDessin(BATON.charge);
  } catch { /* le menu ou l'écran d'attente le dit */ }
  if (demande !== demandeDessin) return false;
  if (voulu && !rendu) { lisseRate = true; return true; }
  nouveau = voulu === 2 ? rendu : null;
  lisse?.fermer();   // celui du menu continuait de peindre ses images pendant le match (dix par image de jeu) si on partait vite
  lisse = voulu === 1 ? rendu : null;
  lisse?.habiller(couleurs);
  return true;
}
/* Avant la première image du match : les joueurs de Nouveau sont là, ou l'écran le dit et offre de réessayer. */
async function attendreLesJoueurs() {
  const voile = document.createElement('div');
  voile.className = 'sg-attente'; voile.setAttribute('role', 'status');
  voile.textContent = 'Préparation des joueurs…';
  const minuterie = setTimeout(() => el?.append(voile), 150);
  try {
    while (await chargerLeDessin() && el) {
      if (!choix.nouveau || nouveau) return true;
      clearTimeout(minuterie);
      voile.innerHTML = '<p>Les joueurs n\'ont pas chargé. Vérifie ta connexion.</p><button type="button" class="go">Réessayer</button>';
      el.append(voile);
      await new Promise(r => { voile.querySelector('button').onclick = r; });
      voile.textContent = 'Préparation des joueurs…';
    }
    return false;
  } finally { clearTimeout(minuterie); voile.remove(); }
}
let officiels = null, officielsRevus = null, rondelleEnMain = null, bancsReprise = null, casquettes = null; // uniquement le rendu, jamais les corps de la simulation
let anims = [];          // les animations en cours : { type, t0, dur, … }
let noms = { A: 'Toi', B: 'Eux' };
let enfin = false, centresVus = [];
let fete = null, motDuSoir = null;   // LA FÊTE DE LA COUPE (js/glace-coupe.js) ; ce que le match a changé dans la saison, pour le sommaire
let pause = false, gel = 0, secousse = null, tremble = { x: 0, y: 0 };
let manettes = {};       // la manette de chaque humain, ce tour-ci : { A: Gamepad, B: Gamepad }
let pads = {};           // le bâton droit de chaque humain : { A: `droitNeuf()` et `elan`, son frappé lâché trop tôt ; `geste`, ce qui part au prochain pas du moteur }
let muets = null;        // les boutons tenus quand le jeu reprend : rien, jusqu'à ce qu'on les relâche ; { A: Set }, ou null : à relever
let penches = { A: null, B: null };   // où chaque humain tient le bâton à l'instant, ou null (la visée : `dessinerLaVisee`)
let batons = { A: { x: 0, y: 0 }, B: { x: 0, y: 0 } };   // la dernière poussée de chaque humain (le receveur de la passe se lit dessus)
let fonce = null;        // à une main, { x, y } : le cap de la charge en cours, là où était le porteur au lever du doigt
let relachement = null;  // le geste à une main (`UNE_MAIN`), au doigt levé : { tir, passe, echec, changer, force, g } (`g` : où, sur la glace)
let images = [];         // LA REPRISE : les dernières secondes dessinées (`REPRISE`)
let reprise = null;      // { attente, t, de, fin, vitesse, sujet, eq, titre, dit, quand, but, images, carte } : un but (`but` : du journal) ou un geste à rejouer
let gestes = [], tireur = null;   // LES REPRISES AUX ARRÊTS : les gestes des dernières secondes, le dernier tireur ; `decale` : px dont l'image monte sous un gros encadré
let rideau = null;       // 'alignements', 'entracte' ou 'apres' (l'après-match) : un écran entre deux jeux, le match attend
/* CE QUE LE RIDEAU DIFFUSE : { plans, i, reste : s avant le plan suivant }. Le premier avant-match de la visite est au complet ; ensuite, l'histoire seule. */
const PLAN = { alignements: 4, entracte: 7, apres: 5 };
let antenne = null, dejaPresente = false;
let file = nouvelleFile(), encadreIci = null, attendre = 0;   // LES ENCADRÉS (js/glace-encadres.js) : leur file, le rectangle de celui qui se voit, avant de réessayer une place, s
let tenuPasser = true, clique = false;   // le bouton qui passe la reprise ou ferme le rideau (son front), le doigt qui touche
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch { return null; } };
const ecrire = v => { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch { /* rien à retenir */ } };
/*
 * LE MATCH QUI ATTEND (19 déc. 2026 : un rechargement ou un onglet fermé perdait le match). L'état entier s'écrit à
 * chaque sifflet et à la pause (`figer`, js/physique.js), avec les réglages du match et la version du jeu ; à l'affiche,
 * « Reprendre le match » le rouvre en pause, là où il était. Un match fini, ou un autre match commencé, l'efface. Il
 * reste à l'appareil : la synchro ne l'envoie pas (js/synchro.js), comme les réglages de `CLE`. Une version du jeu
 * qui n'est pas celle qui l'a écrit ne le relit pas : le moteur a pu changer sous lui — check_glace_sauvegarde.
 */
const CLE_MATCH = 'cap82_glace_match';
let sifflet = null;      // l'arrêt de jeu déjà gardé
const REGLAGES = ['A', 'B', 'periode', 'horsjeu', 'degagement', 'series', 'deux', 'difficulte', 'strategie', 'strategieB', 'lignes', 'domicile', 'lieu', 'soir'];
export function lireLeMatch() {
  try { const g = JSON.parse(localStorage.getItem(CLE_MATCH) || 'null'); return g && g.version === VERSION && g.etat ? g : null; } catch { return null; }
}
/* Un match gardé, de cette version ou d'une autre (alors il ne se reprend pas, mais il dit qu'on a déjà joué). */
function unMatchGarde() { try { const g = JSON.parse(localStorage.getItem(CLE_MATCH) || 'null'); return !!(g && g.etat); } catch { return false; } }
export function effacerLeMatch() { try { localStorage.removeItem(CLE_MATCH); } catch { /* rien à effacer */ } }
export function garderLeMatch(e, reglages, comptes = null) {
  if (!e || !e.match || e.match.fini) return;
  const resume = { tags: { A: e.equipes.A.tag, B: e.equipes.B.tag }, pointage: { ...e.match.pointage }, periode: e.match.periode, prolongation: e.match.prolongation, fusillade: !!e.match.fusillade };
  // `suivi` : les comptes de l'écran (les tirs par période, l'avantage numérique), qui ne sont pas au match
  try { localStorage.setItem(CLE_MATCH, JSON.stringify({ version: VERSION, reglages, resume, etat: figer(e), suivi: comptes })); } catch { /* le stockage plein : le match ne se reprendra pas */ }
}
const reglagesDuMatch = () => Object.fromEntries(REGLAGES.map(k => [k, choix[k]]));

/* ---------- ouvrir, fermer ---------- */
export function ouvrirSurGlace(ctx) {
  chargerLaBanque();   // les sons, avant la première mise en jeu
  ctxJeu = ctx;
  el = document.createElement('div');
  el.id = 'glaceModal';
  el.className = 'sg';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Sur glace');
  document.body.appendChild(el);
  window.addEventListener('resize', surTailleDuMenu);
  document.body.classList.add('sur-glace');
  dirigerLaManette(gesteDeManette);
  el.addEventListener('keydown', surToucheDuMenu);
  choix = choixDeLAffiche(lire(), ctx.saisons, unMatchGarde());
  if (choix.nouveau) import('./glace-nouveau.js').then(m => m.ouvrirNouveau()).catch(() => { /* `attendreLesJoueurs` le redemandera */ });
  if (choix.lisse) moduleLisse().then(m => m.chargerLesPlanches()).catch(() => { /* `chargerLeDessin` le redemandera au match */ });
  pas = 'menu'; chemin = []; vuTrios = 'A'; tenuTrio = null; motTrios = ''; fond = { cle: '', n: null }; poserLesSaisons(ctx.saisons);
  quitterLaSaison();   // l'affiche d'avant la saison revient, même après une page fermée en plein match
  // Sans réseau, une saison qui ne vient pas (la revue du 21 déc. 2026 : l'écran restait noir) : Sur glace se retire sans
  // rien rappeler, et l'échec remonte à `ouvrirLeMode` (js/game.js), qui dit le réseau et offre « Réessayer » et « Menu ».
  return accueil().catch(e => {
    if (el) { arreterLaBoucle(); el.remove(); el = null; document.body.classList.remove('sur-glace'); dirigerLaManette(null); }
    throw e;
  });
}
/* L'affiche telle que le joueur l'a laissée ; ce qu'il n'a jamais réglé prend le défaut (les périodes : `MATCH.periode`, 2 min).
   LA BASCULE À 2 MIN, UNE FOIS (JP, 19 déc. 2026, sur carte : « Oui, une fois ») : une affiche gardée avant (sans `deuxMinutes`)
   repart à `MATCH.periode`, quelle que soit la durée qu'elle avait ; le drapeau gardé ensuite, la durée qu'il remonte reste la sienne. */
export function choixDeLAffiche(memo, saisons, matchGarde = false) {
  const m = memo || {};
  const valide = x => x && saisons.includes(x.saison) && typeof x.club === 'string';
  return {
    A: valide(m.A) ? m.A : null, B: valide(m.B) ? m.B : null, periode: m.deuxMinutes && m.periode || MATCH.periode, deuxMinutes: true,
    horsjeu: m.horsjeu !== false, degagement: m.degagement !== false, series: !!m.series, deux: !!m.deux,
    difficulte: DIFFICULTES[m.difficulte] ? m.difficulte : 'normal', vibration: m.vibration !== false,
    // LA STRATÉGIE DE CHAQUE CÔTÉ : null, celle du jeu de son club (`styleDuClub`) ; une autre, celle que le joueur a
    // choisie. Une affiche d'avant le 19 déc. 2026 (sans `strategieB`) avait « équilibrée » d'office : elle ne compte pas.
    strategie: 'strategieB' in m && STRATEGIES[m.strategie] ? m.strategie : null,
    strategieB: STRATEGIES[m.strategieB] ? m.strategieB : null,
    lignes: m.lignes && typeof m.lignes === 'object' ? m.lignes : {},
    motifs: m.motifs && typeof m.motifs==='object' ? m.motifs : {},
    // AU DOIGT : 'deux' (deux doigts, le départ depuis le 24 déc. 2026), 'une' ou 'boutons' ; qui avait choisi les boutons les garde
    mains: MAINS.includes(m.mains) ? m.mains : m.uneMain === false ? 'boutons' : 'deux',
    // LE DESSIN (JP, 29 déc. 2026, sur carte : « Nouveau au départ ») : une affiche d'avant passe à Nouveau, sauf qui avait choisi Pixels
    ...dessinGarde(m), nouveauDOffice: true,
    vite: !!m.vite,   // 120 images par seconde, si l'écran les donne
    encadres: m.encadres !== false, rythme: RYTHMES[m.rythme] ? m.rythme : 'pose',
    soir: null, longueur: SERIES[m.longueur] ? m.longueur : 'vraies', avantSaison: m.avantSaison || null,   // LA SAISON (js/glace-saison.js) : le soir que ce match joue, et l'affiche mise de côté
    bannieres: Array.isArray(m.bannieres) ? m.bannieres.filter(b => b?.club && b.annee) : [],   // une par saison gagnée : elles restent quand la saison s'efface
    domicile: m.domicile === 'eux' ? 'eux' : 'toi', lieu: m.lieu === 'dehors' ? 'dehors' : 'arena',
    // LES BOUTONS OÙ TU LES VEUX (JP, 22 déc. 2026 ; js/glace-boutons.js) : debout et couché ; abîmée, la disposition d'origine
    boutons: { debout: lireDisposition(m.boutons && m.boutons.debout), couche: lireDisposition(m.boutons && m.boutons.couche) },
    // LES LEÇONS (JP, 21 déc. 2026) : celles déjà réussies ; `dejaJoue` : le premier match est passé (une affiche gardée d'avant
    // les leçons dit qu'on est déjà venu : on ne lui offre pas les leçons comme à un nouveau)
    lecons: Object.fromEntries(LECONS.map(({ cle }) => [cle, !!(m.lecons && m.lecons[cle])])),
    dejaJoue: dejaJoueDe(m, matchGarde),
    // LES VERROUS DU DÉ (JP, 21 déc. 2026 : *pouvoir bloquer année, club, décennie*), par club ; « même année » pour les deux
    verrous: Object.fromEntries(['A', 'B'].map(k => [k, Object.fromEntries(VERROUS.map(([v]) => [v, !!(m.verrous && m.verrous[k] && m.verrous[k][v])]))])),
    memeAnnee: !!m.memeAnnee,
    // CE QUE LA TÉLÉ A DÉJÀ RACONTÉ (js/glace-diffusion.js) : `n` matchs, les dernières histoires, le dernier résultat
    diffusion: { n: m.diffusion?.n || 0, vus: Array.isArray(m.diffusion?.vus) ? m.diffusion.vus : [], dernier: m.diffusion?.dernier || null },
    // LA CAMÉRA (V39 ; JP, 20 déc. 2026) : La 94 par défaut ; « vers le haut », éteint
    camera: CAMERAS[m.camera] ? m.camera : CAMERA_DEFAUT, versLeHaut: !!m.versLeHaut,
  };
}

/*
 * UN BUT DU ROGUE EN REPRISE (js/reprises.js ; JP, 30 déc. 2026, sur carte : « Toute seule, à chaque but ») : la prise déjà tournée se
 * rejoue au ralenti, une fois, les noms du but au-dessus des casques et un rond sous celui qui l'a causé. Rien ne s'écrit : ni l'affiche,
 * ni le match gardé. `montrerLeBut` promet de rendre la main, la reprise vue ou passée.
 */
let cinema = null;   // { chaine, vedette, mot, faute, debut, reste, sortir }
const CINEMA = { vitesse: 0.6, pose: 0.9, apres: 1.3, max: 15 };   // s : l'image tenue au début, le temps de lire qui est qui ; la fin, après la sirène ; `max`, le filet de sûreté
export async function montrerLeBut(ctx, prise) {
  if (el) return;
  chargerLaBanque();
  ctxJeu = ctx;
  el = document.createElement('div');
  Object.assign(el, { id: 'glaceModal', className: 'sg sg-cinema' });
  for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'La reprise du but']]) el.setAttribute(k, v);
  el.style.visibility = 'hidden';   // jusqu'à sa première image, le direct reste à l'écran
  document.body.appendChild(el);
  document.body.classList.add('sur-glace');
  choix = { ...choixDeLAffiche(lire(), ctx.saisons), ...prise.affiche, vibration: false, encadres: false, camera: innerWidth > innerHeight ? 'tele' : '94', versLeHaut: false };   // toute l'action à l'écran, debout comme couché
  dirigerLaManette(k => { if (cinema && ['a', 'b', 'x', 'start'].includes(k)) cinema.reste = 0; });
  try {
    await chargerLeDessin();
    if (choix.nouveau && !nouveau) choix.nouveau = false;   // hors ligne : le dessin en pixels est toujours là
    await habillerLesClubs();
    const e = degeler(prise.debut, prise.roles);
    for (const s of [...e.patineurs, ...e.gardiens]) Object.assign(s, prise.habits.get(String(s.visage)));
    await new Promise((sortir, rate) => {
      cinema = { chaine: [...e.scene.aides, e.scene.S], vedette: prise.vedette, mot: prise.mot, faute: prise.faute, debut: CINEMA.pose, reste: CINEMA.max, sortir, rate };
      lancer(e).then(() => habiller(bandeDeReprise({ ...bandeDe(prise.but), titre: prise.titre, dit: prise.dit }))).catch(rate);
    });
  } finally {
    arreterLaBoucle(); cinema = null;
    el.remove(); el = null;
    document.body.classList.remove('sur-glace'); dirigerLaManette(null);
  }
}
/* Une image de la reprise : le moteur avance au ralenti, rien ne compte, rien ne se garde. */
function jouerLaPrise(now) {
  if (!el || !etat || !cinema) return;
  try { uneImage(now); } catch (e) { cinema.rate(e); return; }   // un pépin de dessin ne retient jamais le match
  if (cinema.reste <= 0) cinema.sortir(); else raf = requestAnimationFrame(jouerLaPrise);
}
function uneImage(now) {
  const dt = Math.min(0.1, (now - dernier) / 1000);
  dernier = now;
  cinema.reste -= dt;
  const ev = (cinema.debut -= dt) > 0 ? [] : avancerPasAPas({}, dt * CINEMA.vitesse);
  for (const v of ev) { sonner(v); animer(v, now); if (v.type === 'but') cinema.reste = CINEMA.apres; }
  for (const id of new Set([...cinema.chaine, cinema.vedette])) nomsAMontrer.set(id, now);
  for (const s of etat.patineurs) neige(s, now);
  const r = avant.pret ? Math.min(1, etat.reste / PAS_MOTEUR) : 1;
  if (r < 1) entreLesPas(r);
  camera(dt);
  dessiner(now);
  hud();
  if (r < 1) remettreLesPas();
  el.style.visibility = '';
}

function fermerSurGlace() {
  if (!el) return;
  arreterLaBoucle();
  window.removeEventListener('resize', surTailleDuMenu);
  el.remove(); el = null;
  document.body.classList.remove('sur-glace');
  dirigerLaManette(null);
  if (ctxJeu && ctxJeu.onFerme) ctxJeu.onFerme();
}
function arreterLaBoucle() {
  if (raf) cancelAnimationFrame(raf);
  raf = null;
  window.removeEventListener('keydown', surTouche, true);
  window.removeEventListener('keyup', surTouche, true);
  window.removeEventListener('resize', mesurer);
  fermerLaScene(); relief = null;
  canvas = null; cx = null; etat = null; officiels = officielsRevus = rondelleEnMain = bancsReprise = null; pause = false; gel = 0; secousse = auFond = null; lecon = null;
  images = []; reprise = null; rideau = null;
  couperLaGlace();
  touche = { haut: 0, bas: 0, gauche: 0, droite: 0, passe: false, tir: false, echec: false, changer: false, recul: false };
  doigt = null; second = null; droit = null; elan = null; boutons = { passe: false, tir: false, echec: false, changer: false }; appuis = {}; pressions.clear(); pads = {}; muets = null;
}

/* ---------- les menus ---------- */
/*
 * LES MENUS DANS L'ARÉNA (JP, 29 déc. 2026, sur maquettes ; docs/refonte-v45-sur-glace-menus.md ; le HTML : js/glace-menus.js). Le menu est
 * posé sur la vraie glace (`peindreLeFond`). Un écran s'ouvre par-dessus un autre (`aller`), ‹, B et Échap reviennent d'un cran (`reculer`) :
 *   menu      un match, une saison, l'entraînement ; un match gardé passe devant
 *   clubs     les deux clubs, leur saison, « Au jeu » ; toucher un club ouvre `choix` : ses voisins de l'année, le dé et ses verrous
 *   trios     tes quatre trios, tes trois paires, tes gardiens, les unités ; deux touchers échangent deux joueurs
 *   regles    la durée, la difficulté, le lieu, les stratégies, les règles
 *   saison    ton prochain match, tes soirs, le classement, les séries (js/glace-saison.js)
 */
const CLUBS = new Map();
async function clubsDe(saison) {
  if (CLUBS.has(saison)) return CLUBS.get(saison);
  const codes = clubsGarnis(await ctxJeu.shard(saison), ctxJeu.nom, [9, 4, 1]);
  CLUBS.set(saison, codes);
  return codes;
}
/*
 * LE DÉ (JP, 21 déc. 2026 : *possible de random les deux ou juste un et choisir side* ; *pouvoir bloquer année, club,
 * décennie*). Un dé sur chaque club, un pour les deux. Le tirage est honnête et le même partout : une saison au hasard,
 * chacune à chances égales parmi celles que les verrous laissent, puis un club au hasard, chacun à chances égales parmi
 * ceux de cette saison (un club complet : `clubsDe`). Jamais le club-saison d'en face ; un dé change toujours quelque chose.
 *   l'année tenue      un autre club de cette saison
 *   le club tenu       une autre saison de cette franchise, sous le nom qu'elle portait (js/franchises.js : les Nordiques
 *                      de 1985 et l'Avalanche de 2001 sont une franchise) ; un code hors des franchises reste lui-même
 *   la décennie tenue  n'importe quel club de ces dix saisons (1980-81 à 1989-90)
 *   l'année et le club rien à tirer : le dé de ce club s'éteint et le dit
 * L'année et la décennie ne se tiennent pas ensemble : poser l'une enlève l'autre. « Même année » : les deux clubs dans une
 * saison commune (le match d'époque) ; le dé d'un club tire dans la saison de l'autre.
 */
const VERROUS = [['annee', 'Année'], ['club', 'Club'], ['decennie', 'Décennie']];
const enFace = k => (k === 'A' ? 'B' : 'A');
const auHasard = L => L[Math.floor(Math.random() * L.length)];
const anDe = saison => parseInt(String(saison).slice(0, 4), 10);
const decennieDe = saison => Math.floor(anDe(saison) / 10) * 10;
const verrousDe = k => (choix.verrous && choix.verrous[k]) || {};
const pareil = (a, b) => !!(a && b && a.saison === b.saison && a.club === b.club);
export function rienATirer(c, v, memeAnnee) { return !!(c && v.club && (v.annee || memeAnnee)); }
// les saisons que les verrous de ce club laissent
export function saisonsDuDe(c, v, saisons) {
  if (!c) return saisons.slice();
  let L = v.annee ? [c.saison] : v.decennie ? saisons.filter(x => decennieDe(x) === decennieDe(c.saison)) : saisons.slice();
  if (v.club) L = L.filter(x => !!codeDuClub(c.club, x));
  return L;
}
async function candidats(k, saison) {
  const codes = await clubsDe(saison), c = choix[k];
  if (c && verrousDe(k).club) { const x = codeDuClub(c.club, saison); return x && codes.includes(x) ? [x] : []; }
  return codes;
}
const deEteint = k => rienATirer(choix[k], verrousDe(k), choix.memeAnnee);
async function tirer(k) {
  if (deEteint(k)) return false;
  const autre = choix[enFace(k)];
  const saisons = choix.memeAnnee && autre && choix[k] ? [autre.saison] : saisonsDuDe(choix[k], verrousDe(k), ctxJeu.saisons);
  for (let i = 0; i < 40 && saisons.length; i++) {
    const saison = auHasard(saisons);
    const cs = (await candidats(k, saison)).filter(club => !pareil({ saison, club }, choix[k]) && !pareil({ saison, club }, autre));
    if (cs.length) { changerDeClub(k, { saison, club: auHasard(cs) }); return true; }
    if (saisons.length === 1) return false;
  }
  return false;
}
async function tirerLesDeux() {
  if (!choix.memeAnnee) { const a = await tirer('A'), b = await tirer('B'); return a || b; }
  // le match d'époque : une saison que les verrous des deux laissent, puis un club chacun
  const deB = new Set(saisonsDuDe(choix.B, verrousDe('B'), ctxJeu.saisons));
  const communes = saisonsDuDe(choix.A, verrousDe('A'), ctxJeu.saisons).filter(x => deB.has(x));
  for (let i = 0; i < 40 && communes.length; i++) {
    const saison = auHasard(communes);
    const ca = await candidats('A', saison), a = auHasard(ca);
    const b = auHasard((await candidats('B', saison)).filter(c => c !== a));
    if (!a || !b || (pareil({ saison, club: a }, choix.A) && pareil({ saison, club: b }, choix.B))) continue;
    if (!pareil({ saison, club: a }, choix.A)) changerDeClub('A', { saison, club: a });
    if (!pareil({ saison, club: b }, choix.B)) changerDeClub('B', { saison, club: b });
    return true;
  }
  return false;
}
/* CHOISIR SON CÔTÉ (NHL 94) : « Toi » passe à l'autre club, sans rechoisir les clubs ; sa stratégie, ses trios et ses
   verrous le suivent. Le domicile reste à toi (la bascule du pas du match). */
function changerDeCote() {
  [choix.A, choix.B] = [choix.B, choix.A];
  [choix.strategie, choix.strategieB] = [choix.strategieB, choix.strategie];
  choix.lignes = { A: (choix.lignes || {}).B, B: (choix.lignes || {}).A };
  choix.verrous = { A: verrousDe('B'), B: verrousDe('A') };
}
function poserUnVerrou(k, v) {
  const x = { ...verrousDe(k) };
  x[v] = !x[v];
  if (x[v] && v === 'annee') x.decennie = false;   // l'année et la décennie ne se tiennent pas ensemble
  if (x[v] && v === 'decennie') x.annee = false;
  choix.verrous = { ...choix.verrous, [k]: x };
}
/* Un club neuf d'un côté : il arrive avec la stratégie de son jeu, et son alignement d'origine. */
function changerDeClub(k, c) {
  choix[k] = c;
  choix[CLE_STRATEGIE[k]] = null;
  if (choix.lignes) delete choix.lignes[k];
}
const CLE_STRATEGIE = { A: 'strategie', B: 'strategieB' };
/* Le match qui attend, en une ligne : « MTL 2 – 1 BOS · 2e période ». */
const motDuMatch = r => `${r.tags.A} ${r.pointage.A} – ${r.pointage.B} ${r.tags.B} · ${r.fusillade ? 'tirs de barrage' : r.prolongation ? 'prolongation' : `${r.periode}${r.periode === 1 ? 're' : 'e'} période`}`;
/*
 * LE RYTHME DU MATCH (JP, 24 déc. 2026, au téléphone : *pas tant, encore frénétique*). Le temps du match contre celui de ta montre :
 * tout ralentit ensemble (les patins, la rondelle, l'ordinateur, le chrono), la physique ne change pas, et l'œil a le temps de lire.
 * Posé au départ ; Normal est la vitesse d'avant. L'écran seul : le moteur, les juges et les mesures jouent à leur pas.
 */
const RYTHMES = { pose: { mot: 'Posé', dit: 'tu as le temps de lire le jeu', vitesse: 0.88 }, normal: { mot: 'Normal', dit: 'comme avant', vitesse: 1 }, rapide: { mot: 'Rapide', dit: 'pour les réflexes', vitesse: 1.12 } };
const DIFFICULTE_MOTS = { facile: 'Facile', normal: 'Normale', difficile: 'Difficile' };
/* Chaque stratégie, son nom et ce qu'elle fait au jeu (`STRATEGIES`, js/glace-ia.js), en mots. */
const STRATEGIE_MOTS = {
  equilibree: ['Équilibrée', 'Un avant presse chez eux, deux suivent ; un défenseur pince un peu à la bleue.'],
  echecAvant: ['Échec avant agressif', 'Deux avants pressent jusque dans le coin ; les défenseurs pincent à la bleue.'],
  trappe: ['La trappe', 'Un avant ralentit le porteur ; les quatre autres bouchent la zone neutre.'],
  defensive: ['Défensive', 'Un seul avant presse chez eux ; chez nous, tout le monde serré devant le filet.'],
};
/*
 * L'ALIGNEMENT D'UN CÔTÉ (`alignementDeGlace`, js/cotes-sur-100.js), lu une fois par club-saison, puis tes échanges
 * (`choix.lignes[k]` : la clé du club, les vingt places — quatre trios, trois paires, le partant et l'auxiliaire, dans
 * l'ordre — et les unités spéciales) ; un échange d'un autre club, ou qui ne tient plus, ne s'applique pas.
 */
const ALIGNES = new Map();
const cleJ = p => String(p.id ?? p.n);
const DEBUT_D = NB_TRIOS * 3, DEBUT_G = DEBUT_D + NB_PAIRES * 2, PLACES = DEBUT_G + 2;   // 4 trios de 3, 3 paires de 2, le partant et l'auxiliaire
const sorteDeLaPlace = i => (i < DEBUT_D ? 'F' : i < DEBUT_G ? 'D' : 'G');
const sorteDuJoueur = p => (p.p === 'G' ? 'G' : estD(p) ? 'D' : 'F');
// une place vide reste une place (null) : l'ordre des places ne glisse jamais
const placesDe = al => [...al.trios.flatMap(t => [0, 1, 2].map(i => t[i] || null)), ...al.paires.flatMap(t => [0, 1].map(i => t[i] || null)), al.gardien || null, al.auxiliaire || null];
function reordonner(base, ids) {
  const tous = [...placesDe(base), ...base.banc.F, ...base.banc.D, ...base.banc.G].filter(Boolean);
  const par = new Map(tous.map(p => [cleJ(p), p]));
  if (!ids || ids.length !== PLACES || new Set(ids).size !== PLACES || !ids.every(i => par.has(i))) return null;
  const pris = ids.map(i => par.get(i)), reste = tous.filter(p => !pris.includes(p));
  return { trios: Array.from({ length: NB_TRIOS }, (_, l) => pris.slice(l * 3, l * 3 + 3)), paires: Array.from({ length: NB_PAIRES }, (_, l) => pris.slice(DEBUT_D + l * 2, DEBUT_D + l * 2 + 2)), gardien: pris[DEBUT_G], auxiliaire: pris[DEBUT_G + 1], banc: { F: reste.filter(p => sorteDuJoueur(p) === 'F'), D: reste.filter(p => sorteDuJoueur(p) === 'D'), G: reste.filter(p => sorteDuJoueur(p) === 'G') } };
}
/* Un club-saison, lu une fois : son meilleur alignement, son style, ses cotes sur 100. */
async function alignementDe(saison, code) {
  const cle = `${saison}|${code}`;
  if (!ALIGNES.has(cle)) {
    const lu = lireLeClub(await ctxJeu.shard(saison), code);
    ALIGNES.set(cle, { ...lu, style: styleDuClub(code, lu.tous) });
  }
  return ALIGNES.get(cle);
}
async function alignementDuCote(k) {
  const { saison, club: code } = choix[k], cle = `${saison}|${code}`, A = await alignementDe(saison, code), l = choix.lignes && choix.lignes[k];
  const al = (l && l.cle === cle && reordonner(A.base, l.ids)) || A.base;
  // LES UNITÉS : les tiennes si chacun y est habillé, sinon celles des cotes (`unitesParDefaut`)
  const habilles = new Map([...al.trios.flat(), ...al.paires.flat()].filter(Boolean).map(p => [cleJ(p), p]));
  const tiennes = l && l.cle === cle && l.unites && ['an', 'dn'].every(g => (l.unites[g] || []).every(u => u.every(id => habilles.has(id))));
  const unites = tiennes ? { an: l.unites.an.map(u => u.map(id => habilles.get(id))), dn: l.unites.dn.map(u => u.map(id => habilles.get(id))) } : unitesParDefaut(al, A.tous);
  return { ...A, cle, al, unites, cotes: al === A.base ? A.cotes : clubSur100(lireLAlignement(al, A.tous), A.tous, code, A.an) };
}
const strategieDuCote = (k, style) => choix[CLE_STRATEGIE[k]] || style.strategie;
/* Qui joue ce côté : toi, le joueur 2, ou eux. */
const quiJoue = k => (k === 'A' ? 'Toi' : choix.deux ? 'Joueur 2' : 'Eux');
const peutChanger = k => k === 'A' || !!choix.deux;

let pas = 'menu', chemin = [];   // l'écran du menu, et ceux d'où l'on vient
let coteChoisi = 'A';     // au choix d'un club, lequel des deux
let vueSaison = '';       // à la saison : '' en court, 'classement' au complet, 'meneurs'
let vuTrios = 'A';        // l'alignement qu'on lit aux trios
let tenuTrio = null;      // aux trios, le premier joueur touché : { k, place } (une place de 0 à 13, ou 'b:' et sa clé au banc)
let avertirLeGarde = false;   // « Mise au jeu » touchée une fois avec un match gardé : le mot qui le dit, avant d'effacer
let motTrios = '';        // aux trios, ce que le dernier toucher a fait (ou pourquoi il n'a rien fait)
const aller = p => { if (p !== pas) chemin.push(pas); pas = p; };
function reculer() {
  pas = chemin.pop() || 'menu';
  if (pas === 'menu' && choix.avantSaison) quitterLaSaison(); tenuTrio = tenuUnite = ficheTrios = null; motTrios = ''; avertirLeGarde = false;
}
/* Le titre de chaque écran ; sous lui, « Sur glace », sauf à l'accueil. */
const TITRES = { menu: 'Sur glace', clubs: 'Un match', saison: 'Une saison', choix: 'Le club', trios: 'Tes trios', regles: 'Réglages', commandes: 'Commandes', image: 'Caméra et image', lecons: 'L\'entraînement', premier: 'Ton premier match', 'lecon-fin': 'L\'entraînement' };
const SUR_LA_GLACE = ['menu', 'clubs', 'saison'];   // l'aréna se voit au-dessus du menu ; ailleurs, on lit

async function accueil() {
  if (!el) return;
  if (!choix.A) await tirer('A');
  if (!choix.B) await tirer('B');
  if (!el) return;
  const cotes = { A: await alignementDuCote('A'), B: await alignementDuCote('B') };
  if (!el) return;
  const corps = await ({ menu: pasDuMenu, clubs: () => pasDesClubs(cotes), choix: pasDuChoix, trios: () => pasDesTrios(cotes), regles: () => pasDesRegles(cotes), commandes: pasDesCommandes, image: pasDeLImage, saison: pasDeLaSaison, lecons: pasDesLecons, premier: pasDuPremier, 'lecon-fin': pasDeLaFin })[pas]();
  if (!el || etat) return;
  const focus = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
  const b = ctxJeu.band(choix.A.club, choix.A.saison), n = document.createElement('div'), haut = el.querySelector('.cd-corps'), defile = haut?.parentNode.dataset.pas === pas ? haut.scrollTop : 0;
  n.className = 'sg-accueil cd'; n.dataset.pas = pas; n.style.setProperty('--eq-bg', b.bg); n.style.setProperty('--eq-ink', b.ink);
  n.innerHTML = C.tete({ retour: ficheTrios ? 'fiche-fermer' : pas === 'menu' ? 'fermer' : 'recule', dit: ficheTrios ? 'Fermer la fiche' : pas === 'menu' ? 'Quitter Sur glace' : 'Revenir', titre: TITRES[pas], sous: pas === 'menu' ? '' : 'Sur glace', aide: pas === 'commandes' ? null : { geste: 'commandes', dit: 'Les commandes' } })
    + `<div class="cd-corps">${SUR_LA_GLACE.includes(pas) ? corps : `<div class="cd-lecture">${corps}</div>`}</div><div class="cd-pied">${basDuPas()}</div>`;
  fond.n ||= Object.assign(document.createElement('div'), { className: 'sg-fond', innerHTML: '<canvas></canvas><canvas></canvas>' });
  if (fond.n.parentNode === el) { for (const x of [...el.children]) if (x !== fond.n) x.remove(); el.append(n); } else el.replaceChildren(fond.n, n);
  n.querySelector('.cd-corps').scrollTop = defile;
  peindreLeFond();
  brancherLAccueil(cotes);
  // le focus revient où il était (le même geste) ; au clavier ou à la manette, sinon au premier
  const f = (focus && el.querySelector(`[data-focus="${focus}"]`)) || (document.body.classList.contains('nav-clavier') && el.querySelector('[data-focus-premier]'));
  if (f) f.focus({ preventScroll: true });
}
/*
 * L'ARÉNA DERRIÈRE LE MENU : le plan d'ensemble du match (js/glace-arene.js), ses deux clubs à la mise au jeu, peint une fois dans le fil à
 * part, puis plus rien ne bouge (la pile). Le club changé, l'ancienne reste jusqu'à ce que la neuve soit prête ; on attend que les flèches se taisent.
 */
let fond = { cle: '', n: null };
async function peindreLeFond() {
  const r = el.getBoundingClientRect(), cle = [choix.A.club, choix.A.saison, choix.B.club, choix.B.saison, choix.domicile, choix.lieu, Math.round(r.width), Math.round(r.height)].join('|');
  if (fond.cle === cle || !r.width) return;
  const F = fond, tot = !F.cle, bon = () => el && !etat && fond === F && F.cle === cle;
  F.cle = cle;
  if (!tot) await new Promise(ok => { setTimeout(ok, 220); });
  if (!bon()) return;
  const A = await club('A'), B = await club('B');
  if (!bon() || !await habillerLesClubs() || !bon()) return;
  if (!nouveau && !lisse) await chargerLeDessin();
  if (!bon()) return;
  taille = { ...taille, w: r.width, h: r.height, dpr: Math.min(2, window.devicePixelRatio || 1), large: r.width > r.height };
  G = geometrie(r.width > r.height ? 'couchee' : 'debout', 1); relief = null;
  const e = nouveauMatch({ graine: 'menu', A, B, periode: 60, humains: ['A'], ia: null }), gens = lesOfficiels(choix[locaux].saison);
  const vue = n => Object.assign(plan(Math.round(r.width / n), Math.round(r.height / n), G.axe === 'debout', (a, l) => auSol(G, a, l), mesBannieres().length > 0), { libre: taille.large ? 0.23 : 0.5 }), C = vue(1);
  // `libre` : couché, le panneau couvre la droite, les bannières pendent au milieu de ce qui reste.
  // L'ébauche d'abord, au tiers de la taille (neuf fois moins de points) : au téléphone, le menu restait noir le temps de peindre l'image nette.
  for (const n of [3, 1]) peindreUnPlan(vue(n), im => {
    if (!bon()) return;
    const [glace, monde] = F.n.children;
    glace.width = im.width; glace.height = im.height; glace.getContext('2d').putImageData(im, 0, 0);
    if (F.peuple === cle) return;   // les joueurs y sont depuis l'ébauche
    F.peuple = cle;
    etat = e; officiels = gens;   // le temps de dessiner : le menu n'a pas de match
    try { peupler(C, monde, performance.now()); } finally { etat = officiels = null; }
    F.n.classList.add('sg-peint');
  });
}
const surTailleDuMenu = () => { if (el && !etat && fond.n?.isConnected) peindreLeFond(); };

function basDuPas() {
  const go = (sg, mot, plus = '') => `<button type="button" class="btn go" data-sg="${sg}" data-focus="avance"${plus}>${mot}</button>`;
  if (pas === 'lecons') return go('lecon', 'Les cinq leçons', ' data-v="0" data-serie="1"');
  if (pas === 'premier') return `<button type="button" class="btn" data-sg="jouer-premier" data-focus="jouer">Jouer</button>${go('lecon', 'Apprendre d\'abord', ' data-v="0" data-serie="1"')}`;
  if (pas === 'lecon-fin') return finDeLecon && finDeLecon.toutes
    ? `<button type="button" class="btn" data-sg="lecons" data-focus="recule-bas">Les leçons</button>${go('match', 'Jouer le match')}`
    : `<button type="button" class="btn" data-sg="lecons" data-focus="recule-bas">Les leçons</button>${finDeLecon && finDeLecon.i + 1 < LECONS.length ? `<button type="button" class="btn" data-sg="lecon" data-v="${finDeLecon.i + 1}" data-serie="${finDeLecon.serie ? 1 : ''}" data-focus="suivante">La suivante</button>` : ''}${go('lecon', 'Encore', ` data-v="${finDeLecon ? finDeLecon.i : 0}" data-serie="${finDeLecon && finDeLecon.serie ? 1 : ''}"`)}`;
  // Un match gardé que la mise au jeu effacerait : on le dit d'abord, et « Le garder » ramène au menu, où « Reprendre » attend.
  const efface = avertirLeGarde && lireLeMatch();
  if (efface) return `<p class="sg-avertir" role="alert">La mise au jeu efface ton match gardé : <b>${esc(motDuMatch(efface.resume))}</b>.</p><button type="button" class="btn" data-sg="garder" data-focus="recule-bas">Le garder</button>${go('match', 'Effacer et jouer', ' data-v="efface"')}`;
  if (pas === 'clubs') return `<button type="button" class="btn" data-sg="hasard" data-focus="hasard">Au hasard</button>${go('match', 'Au jeu')}`;
  if (pas === 'choix') return `<button type="button" class="btn" data-sg="de" data-cote="${coteChoisi}" data-focus="de"${eteint(coteChoisi) ? ' disabled' : ''}>${eteint(coteChoisi) ? 'Rien à tirer' : 'Au hasard'}</button>` + (!pourLaSaison() ? go('recule', 'C\'est lui') : go('commencer-saison', saison ? 'Effacer l\'ancienne et commencer' : 'Commencer la saison'));
  if (pas === 'saison') return saison.fin ? go('nouvelle-saison', 'Une autre saison') : go('match', 'Jouer ce match');
  return pas === 'trios' || pas === 'regles' ? go('recule', 'C\'est bon') : '';
}
/* « Bruins », de « Bruins de Boston ». */
const surnom = code => ctxJeu.nom(code).split(/ (?:de|du|des) | d'/)[0];
function pasDuMenu() {
  const g = lireLeMatch(), n = LECONS.filter(({ cle }) => choix.lecons[cle]).length;
  return ecranDuMenu({ affiche: `${surnom(choix.A.club)} ${choix.A.saison} contre ${surnom(choix.B.club)} ${choix.B.saison}`, band: ctxJeu.band(choix.A.club, choix.A.saison), garde: g && motDuMatch(g.resume), saison: motDeLaSaison(saison), lecons: n ? `${n} leçons réussies sur ${LECONS.length}` : 'Cinq leçons, puis la glace libre' });
}

/* ---------- la saison courte ---------- */
/*
 * L'affiche du joueur se met de côté (`choix.avantSaison`) le temps d'une saison et revient quand il en sort : les deux clubs, le lieu et les
 * règles du soir viennent du calendrier. `choix.soir` nomme le soir que le match joue ; il se garde avec le match, et le pointage ne compte
 * qu'une fois, pour ce soir-là.
 * Cette clé suit d'un appareil à l'autre (js/synchro.js), et les bannières voyagent dedans ; l'affiche et le match qui attend restent ici.
 */
const CLE_SAISON = 'cap82_glace_saison', PRETES = ['A', 'B', 'domicile', 'lieu', 'series', 'strategie', 'strategieB', 'lignes', 'deux'];
let saison = null;
const lireLaSaison = () => { try { return relireLaSaison(localStorage.getItem(CLE_SAISON)); } catch { return null; } };
const garderLaSaison = () => { try { localStorage.setItem(CLE_SAISON, JSON.stringify({ ...saison, bannieres: choix.bannieres })); } catch { /* elle vit jusqu'à la fermeture */ } };
const pourLaSaison = () => chemin.includes('saison') || (pas === 'choix' && !chemin.includes('clubs'));
const cleDuSoir = S => `${S.graine}|${S.tiens.length}`;
function quitterLaSaison() {
  saison = lireLaSaison();
  if (Array.isArray(saison?.bannieres)) choix.bannieres = rassembler(choix.bannieres, saison.bannieres);
  if (choix.avantSaison) { Object.assign(choix, choix.avantSaison); choix.avantSaison = null; }
  choix.soir = null;
  ecrire(choix);
}
function mettreDeCote() { if (!choix.avantSaison) { choix.avantSaison = Object.fromEntries(PRETES.map(k => [k, choix[k]])); choix.strategie = choix.strategieB = null; choix.deux = false; } }
/* Le prochain soir devient l'affiche ; tes trios et ta stratégie de la saison restent. */
function poserLeSoir() {
  const p = prochain(saison);
  mettreDeCote();
  const change = choix.A?.club !== saison.toi || choix.A.saison !== saison.annee, al = saison.lignes;
  choix.A = { saison: saison.annee, club: saison.toi };
  if (change) choix.strategie = saison.strategie || null;
  if (p) { choix.B = { saison: saison.annee, club: p.contre }; choix.domicile = p.chez ? 'toi' : 'eux'; choix.lieu = p.lieu; choix.series = !!p.ronde; choix.soir = cleDuSoir(saison); }
  else choix.domicile = 'toi';   // la saison finie, derrière le menu : ton aréna et ses bannières
  choix.lignes = al ? { A: al } : {}; choix.strategieB = null;
}
async function commencerLaSaison() {
  const { saison: annee, club: toi } = choix.A, codes = await clubsDe(annee), clubs = [];
  for (const code of codes) clubs.push({ code, ov: (await alignementDe(annee, code)).cotes.ov });
  saison = nouvelleSaison({ graine: nouvelleGraine(), annee, toi, clubs, series: choix.longueur });
  garderLaSaison(); poserLeSoir();
  pas = 'saison'; chemin = ['menu']; vueSaison = '';
}
const pasDeLaSaison = () => ecranDeLaSaison(saison, surnom, vueSaison, mug);
/* Le match fini : s'il jouait ce soir-ci, son pointage entre dans la saison. Rend le mot du sommaire, null hors de la saison. */
function compterLeSoir(M) {
  if (!choix.soir || !saison) return null;
  if (choix.soir !== cleDuSoir(saison)) { choix.soir = null; return 'Ta saison a avancé'; }   // joué sur l'autre appareil pendant que celui-ci attendait
  const compte = !saison.series && M.pointage.A > M.pointage.B && compteARegler(saison, choix.B.club);
  const { avant, apres } = jouerLeSoir(saison, { pour: M.pointage.A, contre: M.pointage.B, dp: !!(M.prolongation || M.fusillade), coups: M.echecs.B, gants: M.bagarres.length > 0 });
  const vrais = ALIGNES.get(`${saison.annee}|${saison.toi}`)?.tous;
  noterLesJoueurs(saison, etat, 'A', id => { const p = vrais?.find(x => x.id === id); return p?.gp && p.g != null ? [p.gp, p.g, p.pt] : null; });
  choix.soir = null; choix.bannieres = accrocher(choix.bannieres, saison); garderLaSaison(); ecrire(choix);
  if (saison.fin) return saison.fin.coupe === saison.toi ? 'La Coupe est à toi' : 'Ta saison est finie';
  if (saison.series) return saison.series.passes.length || saison.tiens.at(-1).ronde ? 'Les séries continuent' : `${ord(apres)} : tu vas en séries`;
  if (compte?.coin) return 'Compte réglé';
  return apres === avant ? `Toujours ${ord(apres)}` : apres < avant ? `Tu montes au ${ord(apres).replace('1er', 'premier')} rang` : `Tu descends au ${ord(apres)} rang`;
}
/*
 * L'ENTRAÎNEMENT, CINQ LEÇONS (JP, 21 déc. 2026 : *leçons à l'entraînement + rappel* ; js/glace-lecons.js). La liste : chaque
 * leçon, ce qui la réussit, un ✓ quand elle l'est ; « Les cinq » les enchaîne ; « Glace libre », l'ancien terrain de jeu d'un
 * seul patineur. Au tout premier match, « Apprendre d'abord » ou « Jouer » (`pasDuPremier`). Après une leçon ratée ou seule,
 * « Encore », « La suivante » ; après les cinq, « Jouer le match » (`pasDeLaFin`).
 */
let finDeLecon = null;   // { i, reussie, serie, toutes, ms } : ce que l'écran d'après une leçon dit
function pasDesLecons() {
  const ligne = ({ cle, titre, but }, i) => `<button type="button" class="sg-reglage" data-sg="lecon" data-v="${i}" data-focus="lecon-${i}"${i ? '' : ' data-focus-premier'}><span>${i + 1}. ${esc(titre)}<small>${esc(but)}</small></span><i aria-label="${choix.lecons[cle] ? 'réussie' : 'pas encore'}">${choix.lecons[cle] ? '✓' : '›'}</i></button>`;
  return `<h3 class="sg-titre-u">L'entraînement · ${DUREE_LECON} s par leçon</h3>
    <div class="sg-reglages">${LECONS.map(ligne).join('')}</div>
    <div class="sg-reglages"><button type="button" class="sg-reglage" data-sg="glace-libre" data-focus="glace-libre"><span>Glace libre<small>un patineur, le gardien et le plot, sans horloge</small></span><i aria-hidden="true">›</i></button></div>`;
}
function pasDuPremier() {
  return `<h3 class="sg-titre-u">Ton premier match</h3>
    <div class="sg-reglages"><p class="sg-premier">Cinq leçons de ${DUREE_LECON} secondes : patiner, passer, tirer, la mise en échec, la mise au jeu. Chacune se réussit en faisant le geste.</p></div>`;
}
function pasDeLaFin() {
  const F = finDeLecon || { i: 0, reussie: false };
  const x = LECONS[F.i];
  const mot = F.toutes ? 'Les cinq leçons sont réussies.' : F.reussie ? `${x.titre} : réussie.` : `${x.titre} : pas encore. ${x.but}${F.ms != null ? ` (ton appui : ${Math.abs(F.ms)} ms ${F.ms < 0 ? 'trop tôt' : 'trop tard'})` : ''}.`;
  return `<h3 class="sg-titre-u">L'entraînement</h3><div class="sg-reglages"><p class="sg-premier" data-focus-premier tabindex="-1">${esc(mot)}</p></div>`;
}
const eteint = k => deEteint(k);
function pasDesClubs(cotes) {
  return ecranDesClubs(['A', 'B'].map(k => {
    const { club, saison } = choix[k], c = cotes[k].cotes;
    return { k, qui: quiJoue(k), nom: surnom(club), ecu: ctxJeu.logo(club, 38, saison), ov: c.ov, dit: `${quiJoue(k)}, ${motDesCotes(c)}`, band: ctxJeu.band(club, saison), saison };
  }));
}
async function pasDuChoix() {
  const k = coteChoisi, { club, saison: an } = choix[k];
  return ecranDuChoix({ k, qui: quiJoue(k), saison: an, clubs: await Promise.all((await clubsDe(an)).map(async code => ({ v: code, nom: surnom(code), ov: (await alignementDe(an, code)).cotes.ov, ecu: ctxJeu.logo(code, 40, an), ici: code === club }))),
    verrous: VERROUS.map(([v, mot]) => [v, mot, !!verrousDe(k)[v]]), memeAnnee: choix.memeAnnee, series: pourLaSaison() ? choix.longueur : null });
}
/* La stratégie d'un côté : celle du vrai jeu de son club, ou celle qu'on lui donne ; « Eux » gardent la leur, sauf à deux. */
function tourneStrategie(k, { style: st }) {
  const s = strategieDuCote(k, st), dit = s === st.strategie ? `son jeu de ${choix[k].saison}${st.mots.length ? ` : ${st.mots.join(', ')}` : ''}` : `son jeu : ${STRATEGIE_MOTS[st.strategie][0].toLowerCase()}`;
  const fl = (v, mot, sens) => (peutChanger(k) ? `<button type="button" class="cd-fleche" data-sg="strat" data-cote="${k}" data-v="${v}" tabindex="-1" aria-label="La stratégie ${mot}">${sens}</button>` : '');
  return `<div class="sg-strat"${peutChanger(k) ? ` tabindex="0" data-gd="strat" data-cote="${k}" data-focus="strat-${k}"` : ''}><span>${esc(surnom(choix[k].club))}<small>${esc(dit)}</small></span><span class="sg-strat-v">${fl(-1, 'd\'avant', '‹')}<b>${STRATEGIE_MOTS[s][0]}</b>${fl(1, 'suivante', '›')}</span></div>`;
}
/*
 * LES TRIOS, EN TROIS ONGLETS (20 déc. 2026 ; JP, sur carte : *4 trios, 3 paires, 2 gardiens* et *unités spéciales*) :
 *   Avants      les quatre trios, chaque joueur son OV et les trois cotes de son poste, le banc des avants
 *   Défense     les trois paires, le partant et l'auxiliaire, le banc des défenseurs et des gardiens
 *   Unités      deux unités d'avantage numérique (5) et deux de désavantage (4), chacune sa cote AN ou DN sur 100
 * Deux touchers échangent deux joueurs de la même sorte, aussi avec le banc ; aux unités, touche une place puis le joueur
 * habillé qui la prend (ou une autre place : elles s'échangent). Leur alignement se lit, sans se changer.
 */
const ONGLETS_TRIOS = [['avants', 'Avants'], ['defense', 'Défense'], ['unites', 'Unités']];
let ongletDesTrios = 'avants';
/*
 * LA FICHE D'UN JOUEUR (20 déc. 2026 ; JP : *les stats des joueurs plus complètes que les trois côtés, faut passe, etc*,
 * comme NHL 94 et EA NHL). Ses cotes sur 100, chacune avec ce qu'elle joue, puis ses faits (le poids, la main, le trait,
 * ses punitions à la LNH) : seulement ce que le moteur de glace lit (js/cotes-sur-100.js `FICHE`, scripts/check_fiche.mjs).
 * Elle prend la place de la liste (aux trios, dans la pause, au sommaire) : tout se lit à 390 × 844 sans défiler.
 */
function vueDeLaFiche({ nom, poste, club, fiche }, boutons) {
  const barre = n => `<span class="sg-fiche-barre" aria-hidden="true"><i style="--v:${Math.round((n - 40) / 59 * 100)}%"></i></span>`;
  return `<section class="sg-fiche" aria-label="La fiche ${esc(deNom(nom))}">
    <header class="sg-fiche-tete"><span><small>${esc(poste)}${club ? ` · ${esc(club)}` : ''}</small><b>${esc(nom)}</b></span><b class="sg-fiche-ov">${fiche.ov}<small>OV</small></b></header>
    <ul class="sg-fiche-cotes">${fiche.cotes.map(c => `<li><span class="sg-fiche-m">${esc(c.mot)}<small>${esc(c.joue)}</small></span>${barre(c.n)}<b>${c.n}</b></li>`).join('')}</ul>
    ${fiche.faits.length ? `<ul class="sg-fiche-faits">${fiche.faits.map(x => `<li><span class="sg-fiche-m">${esc(x.mot)}<small>${esc(x.joue)}</small></span><b>${esc(x.v)}</b></li>`).join('')}</ul>` : ''}
    <div class="sg-fiche-bas">${boutons}</div>
  </section>`;
}
const MOT_DU_POSTE = { AG: 'Ailier gauche', C: 'Centre', AD: 'Ailier droit', D: 'Défenseur', G: 'Gardien' };
let ficheTrios = null;    // { k, place } : le joueur des trios dont la fiche est ouverte
function pasDesTrios(cotes) {
  const k = vuTrios, { al, tous, unites } = cotes[k], change = peutChanger(k);
  if (ficheTrios && ficheTrios.k === k) {
    const places = placesDe(al), place = ficheTrios.place;
    const p = typeof place === 'number' ? places[place] : [...al.banc.F, ...al.banc.D, ...al.banc.G].find(x => `b:${cleJ(x)}` === place);
    if (p) {
      const sorte = typeof place === 'number' ? sorteDeLaPlace(place) : sorteDuJoueur(p);
      const poste = typeof place === 'number' && sorte === 'F' ? ['AG', 'C', 'AD'][place % 3] : sorte;
      const ou = typeof place !== 'number' ? 'au banc' : place === DEBUT_G ? 'partant' : place === DEBUT_G + 1 ? 'auxiliaire' : '';
      return vueDeLaFiche({ nom: p.n, poste: `${MOT_DU_POSTE[poste]}${ou ? ` · ${ou}` : ''}`, club: ctxJeu.nom(choix[k].club), fiche: ficheDuJoueur(lireLeJoueur(p, tous), sorte) },
        `${change ? '<button type="button" class="btn go" data-sg="fiche-echange" data-focus="fiche-echange" data-focus-premier>Changer de place</button>' : ''}<button type="button" class="btn" data-sg="fiche-fermer" data-focus="fiche-fermer"${change ? '' : ' data-focus-premier'}>Retour</button>`);
    }
    ficheTrios = null;
  }
  const tuile = (p, i) => {
    if (!p) return '<span class="sg-j sg-j-vide"></span>';
    const sorte = sorteDeLaPlace(i), c = joueurSur100(lireLeJoueur(p, tous), sorte);
    const poste = sorte === 'F' ? ['AG', 'C', 'AD'][i % 3] : sorte === 'D' ? 'D' : i === DEBUT_G ? 'Partant' : 'Auxiliaire';
    const traits = traitsDeGlace(p);
    const tenuIci = tenuTrio && tenuTrio.k === k && tenuTrio.place === i;
    return `<button type="button" class="sg-j${tenuIci ? ' sg-tenu' : ''}" data-sg="place" data-v="${i}" data-focus="place-${i}"${i === (ongletDesTrios === 'defense' ? DEBUT_D : 0) ? ' data-focus-premier' : ''}${change ? '' : ' disabled'} aria-label="${esc(poste)} ${esc(p.n)}, OV ${c.ov}${c.cotes.map(([m, n]) => `, ${m} ${n}`).join('')}${traits.map(t => `, ${esc(t.nom)}`).join('')}"><span class="sg-j-p"><span>${poste}</span> ${traits.map(t => t.ico).join('')}</span><b class="sg-j-ov">${c.ov}</b><span class="sg-j-nom">${esc(nomCourt(p.n))}</span><span class="sg-j-c">${c.cotes.map(([, n]) => `<span>${n}</span>`).join('')}</span></button>`;
  };
  const places = placesDe(al);
  const auBanc = p => {
    const s = sorteDuJoueur(p), c = joueurSur100(lireLeJoueur(p, tous), s), cle = `b:${cleJ(p)}`;
    const tenuIci = tenuTrio && tenuTrio.k === k && tenuTrio.place === cle;
    return `<button type="button" class="sg-banc-j${tenuIci ? ' sg-tenu' : ''}" data-sg="place" data-v="${esc(cle)}" data-focus="${esc(cle)}"${change ? '' : ' disabled'} aria-label="Au banc : ${esc(p.n)}, ${s === 'G' ? 'gardien' : s === 'D' ? 'défenseur' : 'avant'}, OV ${c.ov}">${esc(nomCourt(p.n))}<small>${s === 'F' ? '' : s} ${c.ov}</small></button>`;
  };
  const banc = L => (L.length ? `<h3 class="sg-titre-u">Au banc</h3><div class="sg-banc">${L.map(auBanc).join('')}</div>` : '');
  let corps;
  if (ongletDesTrios !== 'unites') {
    // les deux colonnes sont toujours là : debout, l'onglet n'en montre qu'une ; couché, l'alignement entier tient côte à côte
    const trio = l => `<h3 class="sg-titre-u">${l + 1}${l ? 'e' : 'er'} trio${l ? '' : '<small>OV · TIR · JEU · VIT · DÉF</small>'}</h3><div class="sg-unite sg-u3">${[0, 1, 2].map(j => tuile(places[l * 3 + j], l * 3 + j)).join('')}</div>`;
    const paire = l => `<h3 class="sg-titre-u">${l + 1}${l ? 'e' : 're'} paire${l ? '' : '<small>OV · DÉF · ROB · JEU · VIT</small>'}</h3><div class="sg-unite sg-u2">${[0, 1].map(j => tuile(places[DEBUT_D + l * 2 + j], DEBUT_D + l * 2 + j)).join('')}</div>`;
    const colonne = (o, html) => `<div class="sg-colonne${o === ongletDesTrios ? ' sg-vue' : ''}">${html}</div>`;
    corps = `<div class="sg-alignement">${colonne('avants', Array.from({ length: NB_TRIOS }, (_, l) => trio(l)).join('') + banc(al.banc.F))}${colonne('defense', Array.from({ length: NB_PAIRES }, (_, l) => paire(l)).join('')
      + `<h3 class="sg-titre-u">Les gardiens<small>OV · ARR</small></h3><div class="sg-unite sg-u2">${tuile(places[DEBUT_G], DEBUT_G)}${tuile(places[DEBUT_G + 1], DEBUT_G + 1)}</div>`
      + banc([...al.banc.D, ...al.banc.G]))}</div>`;
  } else {
    const coteU = (p, genre) => surCent(lireLeJoueur(p, tous)[genre === 'an' ? 'avantage' : 'desavantage']);
    const unite = (genre, u, n) => `<h3 class="sg-titre-u">${genre === 'an' ? 'Avantage numérique' : 'Désavantage numérique'} · ${n + 1}${n ? 'e' : 're'} unité${n ? '' : `<small>${genre === 'an' ? 'AN' : 'DN'} sur 100</small>`}</h3>
      <div class="sg-unite sg-u${u.length}">${u.map((p, j) => {
        const v = `${genre}:${n}:${j}`, tenuIci = tenuUnite && tenuUnite.k === k && tenuUnite.v === v, s = sorteDuJoueur(p);
        return `<button type="button" class="sg-ju${tenuIci ? ' sg-tenu' : ''}" data-sg="unite" data-v="${v}" data-focus="u-${v}"${change ? '' : ' disabled'} aria-label="${esc(p.n)}, ${s === 'D' ? 'défenseur' : 'avant'}, ${genre === 'an' ? 'Avantage' : 'Désavantage'} ${coteU(p, genre)}"><span class="sg-j-p">${s === 'D' ? 'D' : 'A'}</span><b class="sg-j-ov">${coteU(p, genre)}</b><span class="sg-j-nom">${esc(nomCourt(p.n))}</span></button>`;
      }).join('')}</div>`;
    const habilles = tenuUnite && tenuUnite.k === k ? [...al.trios.flat(), ...al.paires.flat()].filter(Boolean) : [];
    const genre = tenuUnite && tenuUnite.v.split(':')[0];
    // une place tenue : seulement les unités de son genre, puis qui peut la prendre (tout tient à 390 × 844)
    corps = '<div class="sg-unites">' + (genre !== 'dn' ? unites.an.map((u, n) => unite('an', u, n)).join('') : '') + (genre !== 'an' ? unites.dn.map((u, n) => unite('dn', u, n)).join('') : '')
      + (habilles.length ? `<h3 class="sg-titre-u">Qui prend la place</h3><div class="sg-banc">${habilles.map(p => `<button type="button" class="sg-banc-j" data-sg="habille" data-v="${esc(cleJ(p))}" data-focus="h-${esc(cleJ(p))}">${esc(nomCourt(p.n))}<small>${sorteDuJoueur(p) === 'D' ? 'D ' : ''}${coteU(p, genre)}</small></button>`).join('')}</div>` : '') + '</div>';
  }
  const segment = ['A', 'B'].map(x => `<button type="button" class="sg-seg${x === k ? ' sg-ici' : ''}" data-sg="vu" data-v="${x}" data-focus="vu-${x}" aria-pressed="${x === k}" style="--eq-bg:${ctxJeu.band(choix[x].club, choix[x].saison).bg};--eq-ink:${ctxJeu.band(choix[x].club, choix[x].saison).ink}">${esc(ctxJeu.nom(choix[x].club))}</button>`).join('');
  const onglets = ONGLETS_TRIOS.map(([o, m]) => `<button type="button" class="sg-seg${o === ongletDesTrios ? ' sg-ici sg-ici-neutre' : ''}" data-sg="ongletT" data-v="${o}" data-focus="ot-${o}" aria-pressed="${o === ongletDesTrios}">${o === 'avants' ? '<span class="sg-debout">Avants</span><span class="sg-couche">Trios</span>' : m}</button>`).join('');
  const dit = motTrios || (!change ? 'Leur alignement : il se lit, il ne se change pas.'
    : ongletDesTrios === 'unites' ? (tenuUnite ? 'Touche le joueur qui prend cette place, ou une autre place.' : 'Touche une place, puis le joueur qui la prend.')
      : tenuTrio ? 'Touche celui avec qui il change de place.' : 'Touche un joueur, puis un autre : ils changent de place. Un appui long (F, Y) : sa fiche.');
  return `<div class="sg-segs">${segment}</div><div class="sg-segs sg-segs3">${onglets}</div>${corps}<p class="sg-dit" aria-live="polite">${esc(dit)}</p>`;
}
/*
 * Un toucher aux trios : le premier tient un joueur, le second l'échange avec lui (les avants entre eux, les défenseurs, les
 * gardiens). L'APPUI LONG ouvre sa fiche (JP, 20 déc. 2026 : *appui long pour la fiche* ; l'échange reste à deux touchers) ;
 * au clavier, F ; à la manette, Y (`ouvrirLaFiche`).
 */
const APPUI_LONG = 450;   // ms : un doigt tenu sur un joueur des trios ouvre sa fiche
let appuiLong = 0;        // l'heure du dernier appui long : le clic qui le suit au lever ne compte pas
async function ouvrirLaFiche(v) {
  ficheTrios = { k: vuTrios, place: /^\d+$/.test(v) ? Number(v) : v };
  tenuTrio = null; motTrios = '';
  await accueil();
  // le focus dans la fiche : Échap (B) la referme, comme le reste de l'avant-match
  const f = el && el.querySelector('.sg-fiche [data-focus-premier]');
  if (f) f.focus({ preventScroll: true });
}
async function toucherUnePlace(v) {
  const k = vuTrios, place = /^\d+$/.test(v) ? Number(v) : v;
  motTrios = '';
  if (!tenuTrio || tenuTrio.k !== k) { tenuTrio = { k, place }; return; }
  if (tenuTrio.place === place) { tenuTrio = null; return; }
  const { al, cle } = await alignementDuCote(k);
  const ids = placesDe(al).map(p => (p ? cleJ(p) : ''));
  const banc = new Map([...al.banc.F, ...al.banc.D, ...al.banc.G].map(p => [`b:${cleJ(p)}`, p]));
  const sorte = x => (typeof x === 'number' ? sorteDeLaPlace(x) : sorteDuJoueur(banc.get(x)));
  const [a, b] = [tenuTrio.place, place];
  tenuTrio = null;
  if (typeof a !== 'number' && typeof b !== 'number') { motTrios = 'Deux joueurs du banc : l\'un des deux doit être dans l\'alignement.'; return; }
  if (sorte(a) !== sorte(b)) { motTrios = { F: 'Un avant', D: 'Un défenseur', G: 'Un gardien' }[sorte(a)] + ' ne prend que la place d\'' + { F: 'un avant', D: 'un défenseur', G: 'un gardien' }[sorte(a)] + '.'; return; }
  if (typeof a === 'number' && typeof b === 'number') [ids[a], ids[b]] = [ids[b], ids[a]];
  else { const i = typeof a === 'number' ? a : b, j = typeof a === 'number' ? b : a; ids[i] = j.slice(2); }
  if (ids.some(x => !x)) { motTrios = 'Cet alignement a une place vide : il ne se change pas.'; return; }
  const avant = choix.lignes && choix.lignes[k];
  choix.lignes = { ...(choix.lignes || {}), [k]: { cle, ids, unites: avant && avant.cle === cle ? avant.unites : null } };
  ecrire(choix);
}
/*
 * Un toucher aux unités spéciales : une place (« an:0:2 »), puis un joueur habillé qui la prend, ou une autre place de la
 * même sorte d'unité (elles s'échangent). Un joueur déjà dans l'unité y change de place avec celui qu'il remplace.
 */
let tenuUnite = null;     // { k, v } : la place d'unité touchée en premier
async function toucherUneUnite(quoi, v) {
  const k = vuTrios;
  motTrios = '';
  const { al, cle, unites } = await alignementDuCote(k);
  const ids = { an: unites.an.map(u => u.map(cleJ)), dn: unites.dn.map(u => u.map(cleJ)) };
  if (quoi === 'unite') {
    if (!tenuUnite || tenuUnite.k !== k) { tenuUnite = { k, v }; return; }
    if (tenuUnite.v === v) { tenuUnite = null; return; }
    const [g1, n1, j1] = tenuUnite.v.split(':'), [g2, n2, j2] = v.split(':');
    tenuUnite = null;
    if (g1 !== g2) { motTrios = 'Une place d\'avantage ne s\'échange qu\'avec une place d\'avantage (de même au désavantage).'; return; }
    [ids[g1][n1][j1], ids[g2][n2][j2]] = [ids[g2][n2][j2], ids[g1][n1][j1]];
  } else {
    if (!tenuUnite || tenuUnite.k !== k) return;
    const [g, n, j] = tenuUnite.v.split(':');
    tenuUnite = null;
    const u = ids[g][n], deja = u.indexOf(v);
    if (deja >= 0) [u[deja], u[j]] = [u[j], u[deja]]; else u[j] = v;
  }
  choix.lignes = { ...(choix.lignes || {}), [k]: { cle, ids: placesDe(al).map(p => (p ? cleJ(p) : '')), unites: ids } };
  ecrire(choix);
}
/* Le réglage Vibration et son bouton « Essayer », la réponse dessous : à l'accueil (`data-sg`) et dans la pause (`data-pause`). */
const avecEssayer = (reglage, attr) => `<div class="sg-vibration">${reglage}<button type="button" class="sg-seg sg-essayer" ${attr}="essayer" data-focus="essayer" aria-label="Essayer la vibration">Essayer</button><p class="sg-essai-dit" role="status"></p></div>`;
const direLEssai = b => { const p = b.parentNode.querySelector('.sg-essai-dit'); p.textContent = essayerLaVibration(); p.scrollIntoView({ block: 'center' }); };
/* Un réglage à plusieurs valeurs, et une bascule : les deux gestes des écrans de réglages. */
const parmi = (cle, valeurs, mot) => `<div class="sg-reglage-l"><span>${esc(mot)}</span><span class="sg-pas-choix" role="group">${valeurs.map(([v, m]) => `<button type="button" class="sg-seg${choix[cle] === v ? ' sg-ici' : ''}" data-sg="reglage" data-cle="${cle}" data-v="${v}" data-focus="${cle}-${v}" aria-pressed="${choix[cle] === v}" aria-label="${esc(mot)} : ${esc(m)}">${esc(m)}</button>`).join('')}</span></div>`;
const bascule = (cle, mot, sous = '') => `<button type="button" class="sg-reglage" role="switch" aria-checked="${!!choix[cle]}" data-sg="bascule" data-cle="${cle}" data-focus="${cle}"><span>${esc(mot)}${sous ? `<small>${esc(sous)}</small>` : ''}</span><i class="sg-bascule" aria-hidden="true"></i></button>`;
/* LES RÈGLES du match, et les stratégies. */
function pasDesRegles(cotes) {
  return `<div class="sg-reglage-cols"><section><h3 class="sg-titre-u">Le match</h3>
    <div class="sg-reglages">
      ${parmi('periode', [60, 120, 180, 300].map(s => [s, `${s / 60}`]), 'Périodes, en minutes')}
      ${parmi('difficulte', Object.keys(DIFFICULTES).map(d => [d, DIFFICULTE_MOTS[d]]), 'Difficulté')}
      ${parmi('rythme', Object.entries(RYTHMES).map(([k, r]) => [k, r.mot]), 'Rythme')}
      ${parmi('lieu', [['arena', 'Aréna'], ['dehors', 'Dehors']], 'Lieu')}
      ${parmi('domicile', [['toi', 'Chez toi'], ['eux', 'Chez eux']], 'Où')}
      <button type="button" class="sg-reglage" data-sg="cote" data-focus="cote"><span>Changer de côté<small>tu prends l'autre club</small></span><i aria-hidden="true">⇄</i></button>
      ${bascule('deux', 'Deux joueurs', 'la deuxième manette joue Eux')}
    </div>
    </section><section><h3 class="sg-titre-u">Les stratégies</h3>
    <div class="sg-reglages">${tourneStrategie('A', cotes.A)}${tourneStrategie('B', cotes.B)}</div>
    <h3 class="sg-titre-u">Les règles</h3>
    <div class="sg-reglages">
      ${bascule('horsjeu', 'Hors-jeu')}${bascule('degagement', 'Dégagement refusé')}${bascule('series', 'Séries', 'la prolongation à cinq, autant qu\'il en faut')}
    </div></section></div>`;
}
function pasDesCommandes() {
  return `${lesCommandes()}<div class="sg-reglages">
      ${parmi('mains', [['deux', 'Deux doigts'], ['une', 'Une main'], ['boutons', 'Boutons']], 'Au doigt')}
      ${TACTILE ? '<button type="button" class="sg-reglage" data-sg="placer" data-focus="placer"><span>Placer les boutons<small>leur place, leur taille, leur action</small></span><i aria-hidden="true">›</i></button>' : ''}
      ${avecEssayer(bascule('vibration', 'Vibration', 'la manette ou le téléphone'), 'data-sg')}
    </div>`;
}
function pasDeLImage() {
  const o = Object.keys(CAMERAS).filter(k => cameraPour(k, vueDuMenu()) === k);
  return `<div class="sg-reglages">${o.map(k => `<button type="button" class="sg-reglage" data-sg="reglage" data-cle="camera" data-v="${k}" data-focus="camera-${k}" aria-pressed="${choix.camera === k}"><span>${esc(CAMERAS[k].nom)}<small>${esc(MOTS_CAMERA[k])}</small></span><i aria-hidden="true">${choix.camera === k ? '✓' : ''}</i></button>`).join('')}</div>
    <div class="sg-reglages">${bascule('versLeHaut', 'Vers le haut', 'ton club attaque toujours vers le haut de l\'écran')}${bascule('vite', '120 images par seconde', 'si ton écran le permet ; use plus la pile')}${bascule('encadres', 'Encadrés', 'les trios et les stats, comme à la télé')}</div>`;
}
const vueDuMenu = () => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, relief: (choix.lisse || choix.nouveau) && sceneOfferte() }; };
function brancherLAccueil() {
  el.querySelectorAll('[data-sg]').forEach(b => {
    b.onclick = async () => {
      const q = b.dataset.sg, k = b.dataset.cote, v = b.dataset.v;
      if (q === 'place' && Date.now() - appuiLong < 800) return;
      if (q === 'fermer') { fermerSurGlace(); return; }
      if (q === 'essayer') { direLEssai(b); return; }
      if (q === 'placer') { placerLesBoutons(); return; }
      // LE TOUT PREMIER MATCH : les leçons offertes d'abord (« Apprendre d'abord » / « Jouer ») ; un match gardé dit qu'on a
      // déjà joué : pas d'offre, l'avertissement tout de suite
      if (q === 'match' && !choix.dejaJoue && unMatchGarde()) { choix.dejaJoue = true; ecrire(choix); }
      if (q === 'match' && !choix.dejaJoue) { aller('premier'); accueil(); return; }
      if (q === 'match' && v !== 'efface' && lireLeMatch()) { avertirLeGarde = true; accueil(); return; }
      if (q === 'match') { avertirLeGarde = false; ecrire(choix); await commencerLeMatch(); return; }
      if (q === 'garder') { quitterLaSaison(); avertirLeGarde = false; pas = 'menu'; chemin = []; accueil(); return; }
      if (q === 'jouer-premier') { choix.dejaJoue = true; ecrire(choix); await commencerLeMatch(); return; }
      if (q === 'lecon') { choix.dejaJoue = true; ecrire(choix); await lancerLaLecon(Number(v), !!b.dataset.serie); return; }
      if (q === 'glace-libre') { commencerLEntrainement(); return; }
      if (q === 'reprendre') { await reprendreLeMatch(); return; }
      avertirLeGarde = false;
      if (q === 'recule') reculer();
      else if (['clubs', 'trios', 'regles', 'commandes', 'image'].includes(q)) aller(q);
      else if (q === 'entrainement' || q === 'lecons') { chemin = ['menu']; pas = 'lecons'; finDeLecon = null; }
      else if (q === 'choisir') { coteChoisi = k; aller('choix'); }
      else if (q === 'prendre') { if (v !== choix[k].club) { changerDeClub(k, { saison: choix[k].saison, club: v }); if (pareil(choix.A, choix.B)) await tirer(enFace(k)); } if (!pourLaSaison()) reculer(); }
      else if (q === 'saison' && saison) { poserLeSoir(); vueSaison = ''; aller('saison'); }
      else if (q === 'saison' || q === 'nouvelle-saison') { mettreDeCote(); coteChoisi = 'A'; chemin = ['menu']; pas = 'choix'; }
      else if (q === 'commencer-saison') await commencerLaSaison();
      else if (q === 'longueur') choix.longueur = v;
      else if (q === 'classement' || q === 'meneurs') vueSaison = vueSaison === q ? '' : q;
      else if (q === 'hasard') await tirerLesDeux();
      else if (q === 'de') await tirer(k);
      else if (q === 'cote') changerDeCote();
      else if (q === 'verrou') poserUnVerrou(k, v);
      else if (q === 'meme-annee') { choix.memeAnnee = !choix.memeAnnee; if (choix.memeAnnee && choix.B.saison !== choix.A.saison) await allerALaSaison('B', choix.A.saison, false); }
      else if (q === 'annee' || q === 'strat') await tourner(q, k, Number(v));
      else if (q === 'voisin') await tourner('club', k, Number(v));
      else if (q === 'saut') await allerALaSaison(k, v);
      else if (q === 'vu') { vuTrios = v; tenuTrio = null; tenuUnite = null; ficheTrios = null; motTrios = ''; }
      else if (q === 'place') await toucherUnePlace(v);
      else if (q === 'fiche-echange') { tenuTrio = ficheTrios; ficheTrios = null; }
      else if (q === 'fiche-fermer') ficheTrios = null;
      else if (q === 'unite' || q === 'habille') await toucherUneUnite(q, v);
      else if (q === 'ongletT') { ongletDesTrios = v; tenuTrio = null; tenuUnite = null; ficheTrios = null; motTrios = ''; }
      else if (q === 'reglage') choix[b.dataset.cle] = b.dataset.cle === 'periode' ? Number(v) : v;
      else if (q === 'bascule') choix[b.dataset.cle] = !choix[b.dataset.cle];
      if (saison && choix.avantSaison && pas !== 'choix') { saison.lignes = choix.lignes?.A || null; saison.strategie = choix.strategie; garderLaSaison(); }
      ecrire(choix);
      accueil();
    };
  });
  el.querySelectorAll('[data-sg="place"]').forEach(b => {
    let minuterie = null;
    const lache = () => { clearTimeout(minuterie); minuterie = null; };
    b.onpointerdown = () => { lache(); minuterie = setTimeout(() => { minuterie = null; appuiLong = Date.now(); ouvrirLaFiche(b.dataset.v); }, APPUI_LONG); };
    b.onpointerup = b.onpointerleave = b.onpointercancel = lache;
    b.oncontextmenu = ev => ev.preventDefault();   // le doigt tenu n'ouvre pas le menu du navigateur
  });
  el.querySelectorAll('[data-saison]').forEach(s => { s.onchange = async () => { await allerALaSaison(s.dataset.saison, s.value); ecrire(choix); accueil(); }; });
}
/* Gauche-droite sur un club, une saison ou une stratégie (la flèche, la croix, le bâton) : le suivant, ou celui d'avant. */
async function tourner(quoi, k, sens) {
  if (quoi === 'club') {
    const codes = await clubsDe(choix[k].saison), i = codes.indexOf(choix[k].club);
    let j = (i + sens + codes.length) % codes.length;
    const autre = choix[k === 'A' ? 'B' : 'A'];
    if (autre.saison === choix[k].saison && codes[j] === autre.club && codes.length > 1) j = (j + sens + codes.length) % codes.length;
    changerDeClub(k, { saison: choix[k].saison, club: codes[j] });
  } else if (quoi === 'annee') {
    const S = ctxJeu.saisons, i = S.indexOf(choix[k].saison);
    await allerALaSaison(k, S[Math.max(0, Math.min(S.length - 1, i + sens))]);
  } else if (quoi === 'strat' && peutChanger(k)) {
    const { style } = await alignementDuCote(k), L = Object.keys(STRATEGIES), i = L.indexOf(strategieDuCote(k, style));
    const s = L[(i + sens + L.length) % L.length];
    choix[CLE_STRATEGIE[k]] = s === style.strategie ? null : s;
  }
}
async function allerALaSaison(k, saison, suivre = true) {
  if (saison === choix[k].saison) return;
  const codes = await clubsDe(saison), sien = codeDuClub(choix[k].club, saison);
  changerDeClub(k, { saison, club: codes.includes(sien) ? sien : codes.includes(choix[k].club) ? choix[k].club : codes[0] });
  if (suivre && choix.memeAnnee && choix[enFace(k)].saison !== saison) await allerALaSaison(enFace(k), saison, false);
  if (pareil(choix.A, choix.B)) await tirer(enFace(k));   // jamais le même club-saison des deux côtés
}
/*
 * LA MANETTE ET LES FLÈCHES À L'AVANT-MATCH : js/manette.js la lit et donne ses gestes (`gesteDeManette`) ;
 * ici, comme les menus d'un jeu de la LNH — la croix ou le bâton va au voisin dans sa direction,
 * gauche-droite tourne ce qui tourne (un club, une saison, une stratégie : `data-gd`), A choisit, B recule, Y tire un
 * adversaire au hasard, Start avance.
 */
const CROIX = ['haut', 'bas', 'gauche', 'droite'];
function gesteDeManette(k, v, dt) {
  if (!el) return;
  if (k === 'defile') { if (!etat || pause || enfin) defiler(etat ? feuille() : el, v, dt); return; }
  if (!etat || pause || enfin) document.body.classList.add('nav-clavier');
  if (k === 'debranchee') { if (etat && !pause && !(reprise && reprise.attente <= 0)) basculerPause(); return; }   // la pile est morte en plein jeu : le match t'attend
  if (!etat) geste(k);
  else if (pause || enfin) { if (k === 'start') { if (pause) basculerPause(); } else menuPause(k); }
  else if (k === 'start') { if (rideau || fete || (reprise && reprise.attente <= 0)) clique = true; else basculerPause(); }
}
function geste(k) {
  if (!el || etat) return;
  const ici = el.contains(document.activeElement) ? document.activeElement : null;
  const clic = s => { const b = el.querySelector(s); if (b) b.click(); };
  if (k === 'a') { if (ici && ici.matches('button')) ici.click(); else if (!ici) voisin('bas'); }
  else if (k === 'b') clic('.cd-tete [data-sg]');
  else if (k === 'y') { if (pas === 'trios' && ici && ici.dataset.sg === 'place') ouvrirLaFiche(ici.dataset.v); else if (pas === 'clubs' && ici?.dataset.cote) tirer(ici.dataset.cote).then(() => { ecrire(choix); accueil(); }); else if (pas === 'clubs' || pas === 'choix') clic(pas === 'choix' ? '[data-sg="de"]' : '[data-sg="hasard"]'); }
  else if (k === 'x' && pas === 'clubs') { changerDeCote(); ecrire(choix); accueil(); }
  else if (k === 'start') clic('.cd-pied .go');
  else if ((k === 'gauche' || k === 'droite') && ici && ici.dataset.gd) tourner(ici.dataset.gd, ici.dataset.cote, k === 'gauche' ? -1 : 1).then(() => { ecrire(choix); accueil(); });
  else if (CROIX.includes(k)) voisin(k);
}
/* Le voisin dans la direction : le plus près dans l'axe, trois fois l'écart dans l'autre (on reste dans sa rangée). */
function voisin(dir, racine = el) {
  const items = [...racine.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), select, [tabindex="0"]')].filter(x => x.getClientRects().length);
  const ici = racine.contains(document.activeElement) ? document.activeElement : null;
  if (!ici) { (racine.querySelector('[data-focus-premier]') || items[0])?.focus({ preventScroll: false }); return; }
  const r = ici.getBoundingClientRect(), cx0 = r.left + r.width / 2, cy0 = r.top + r.height / 2, H = dir === 'gauche' || dir === 'droite', s = dir === 'droite' || dir === 'bas' ? 1 : -1;
  let mieux = null, m = Infinity;
  for (const x of items) {
    if (x === ici) continue;
    const q = x.getBoundingClientRect(), dx = q.left + q.width / 2 - cx0, dy = q.top + q.height / 2 - cy0, avant = (H ? dx : dy) * s;
    if (avant <= 2) continue;
    const d = avant + 3 * Math.abs(H ? dy : dx);
    if (d < m) { m = d; mieux = x; }
  }
  if (mieux) mieux.focus({ preventScroll: false });
}
function surToucheDuMenu(ev) {
  if (!el || ev.defaultPrevented) return;
  // en pause, les flèches vont d'un bouton à l'autre, et tournent les onglets sur les onglets (Échap : js/pile.js reprend)
  if (etat) {
    const dirP = (pause || enfin) && { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' }[ev.key];
    if (!dirP) return;
    ev.preventDefault(); document.body.classList.add('nav-clavier');
    const P = feuille(), ici = document.activeElement;
    if ((dirP === 'gauche' || dirP === 'droite') && ici && ici.dataset.onglet) changerDOnglet(dirP === 'gauche' ? -1 : 1); else voisin(dirP, P);
    return;
  }
  const ici = el.contains(document.activeElement) ? document.activeElement : null;
  if (/^(Arrow|Tab$|Escape$)/.test(ev.key)) document.body.classList.add('nav-clavier');
  if (ev.key === 'Escape') { ev.preventDefault(); geste('b'); return; }
  if ((pas === 'clubs' || pas === 'choix') && !(ici && ici.matches('select')) && /^[dDxX]$/.test(ev.key)) { ev.preventDefault(); geste(/[dD]/.test(ev.key) ? 'y' : 'x'); return; }
  if ((ev.key === 'f' || ev.key === 'F') && pas === 'trios' && ici && ici.dataset.sg === 'place') { ev.preventDefault(); ouvrirLaFiche(ici.dataset.v); return; }
  const dir = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas' }[ev.key];
  if (dir && !(ici && ici.matches('select'))) { ev.preventDefault(); geste(dir); }
}

/* ---------- un club de vrais joueurs ---------- */
/*
 * SES TRAITS À CÔTÉ DE SON NOM (JP, 19 déc. 2026, puis *plusieurs traits possibles*, 28 déc.), dans la barre du bas quand il porte la
 * rondelle : les icônes des traits qu'il joue sur la glace (js/cotes-sur-100.js `traitsDeGlace`, ceux de sa carte au Rogue) ; sans trait, rien.
 */
const iconesDesTraits = p => traitsDeGlace(p).map(t => t.ico).join('') || null;
/*
 * L'alignement de l'avant-match (`alignementDuCote` : celui que la ligue bâtirait, `autoRoster`, et tes échanges) : quatre
 * trios, trois paires, le partant et l'auxiliaire, et les unités spéciales. Ce que le moteur lit de chacun (`lireLeJoueur`, js/cotes-sur-100.js : les cotes sur 20
 * de js/niveaux.js, son poids, sa main, sa rudesse) devient ses paramètres physiques (js/physique.js) — les mêmes que ses
 * cotes sur 100 résument.
 */
async function club(cote) {
  const { saison, club: code } = choix[cote];
  const { al, tous, style, unites } = await alignementDuCote(cote);
  const patineurs = [], allure = await alluresDuClub(saison, code);   // js/glace-allures.js
  const aligner = (p, poste, ligne, cote = null) => { if (p) patineurs.push({ id: p.id, nom: nomCourt(p.n), plein: p.n, visage: p.id, ...allure(p), badge: iconesDesTraits(p), poste, cote, ligne, gabarit: gabaritDessine(p.hgt, p.wgt), p: parametresDuPatineur(lireLeJoueur(p, tous)) }); };
  al.trios.forEach((t, l) => t.forEach((p, i) => aligner(p, ['AG', 'C', 'AD'][i], l)));
  al.paires.forEach((t, l) => t.forEach((p, i) => aligner(p, 'D', l, ['DG', 'DD'][i])));
  const g = al.gardien, x = al.auxiliaire;
  const gardien = q => {
    const tenue=allure(q);
    // L'allure suit le gardien au changement, en reprise et dans le match gardé.
    tenue.allure.gabarit=gabaritDessine(q.hgt,q.wgt);
    return { nom:nomCourt(q.n), plein:q.n, visage:q.id, ...tenue,
      p:parametresDuGardien({...lireLeJoueur(q,tous),droite:ATTRAPE_DE_LA_DROITE.has(q.id)}) };
  };
  return { nom: ctxJeu.nom(code), tag: code, annee: parseInt(saison, 10) || null, patineurs, style, gardien: g ? gardien(g) : { nom: 'le gardien', p: parametresDuGardien() }, auxiliaire: x ? gardien(x) : null,
    unites: { an: unites.an.map(u => u.map(p => p.id)), dn: unites.dn.map(u => u.map(p => p.id)) } };
}
/*
 * DEUX NOMS PAREILS SUR LA GLACE (la revue du 21 déc. 2026 : deux Anderson, deux Smith, deux Howe, qu'on ne distinguait ni à la
 * pause ni au sommaire) : chacun prend l'initiale de son prénom (« J. Hughes », « L. Hughes »), dans les deux clubs à la fois.
 */
function sansHomonymes(...clubs) {
  const tous = clubs.flatMap(c => [...c.patineurs, c.gardien, c.auxiliaire]).filter(q => q && q.plein);
  const par = new Map();
  for (const q of tous) par.set(q.nom, [...(par.get(q.nom) || []), q]);
  for (const L of par.values()) {
    if (L.length < 2 || new Set(L.map(q => q.plein)).size < 2) continue;
    for (const q of L) { const prenom = String(q.plein).trim().split(/\s+/)[0]; q.nom = `${prenom[0]}. ${q.nom}`; }
  }
  return clubs;
}

/* Les chandails, les écussons et les noms des deux clubs de `choix` ; faux si l'écran s'est fermé entre-temps. */
async function habillerLesClubs() {
  locaux = LOCAUX(choix);
  couleurs = chandails(ctxJeu.band(choix.A.club, choix.A.saison), ctxJeu.band(choix.B.club, choix.B.saison), clubEnBlanc(locaux));
  for (const eq of ['A', 'B']) {
    couleurs[eq].code = choix[eq].club;
    couleurs[eq].saison = choix[eq].saison;
    const motif=choix.motifs[cleTenue(couleurs[eq])];
    couleurs[eq].motif=Object.hasOwn(motifs,motif) ? motif : 'auto';
    couleurs[eq].uniforme=chandail(couleurs[eq]);
  }
  for (const eq of ['A', 'B']) {
    const fichier = ctxJeu.ecusson(choix[eq].club, choix[eq].saison);
    if (!fichier) continue;
    const logo = new Image(), tenue = couleurs[eq];
    logo.onload = () => {
      tenue.ecusson = logo;
      tenue.peindreEcusson = ecussonDuChandail;
      viderLesPoses();
    };
    chargerLEcusson(logo, fichier);
  }
  noms = { A: ctxJeu.nom(choix.A.club), B: ctxJeu.nom(choix.B.club) };
  // L'écusson des locaux, chargé avant la mise en jeu : la glace se dessine une fois, avec lui.
  const duCentre = ctxJeu.ecusson(choix[locaux].club, choix[locaux].saison);
  if (duCentre && (!ecusson || ecusson.code !== duCentre)) {
    const im = new Image(); ecusson = { code: duCentre, im };
    try { await chargerLEcusson(im, duCentre); await im.decode(); } catch { /* sans écusson, la glace se fait quand même */ }
  }
  return !!el;
}
async function commencerLeMatch() {
  effacerLeMatch();
  if (!choix.dejaJoue) { choix.dejaJoue = true; ecrire(choix); }
  const A = await club('A'), B = await club('B');
  sansHomonymes(A, B);
  if (!el || !await habillerLesClubs()) return;
  const e = nouveauMatch({
    graine: nouvelleGraine(), A, B, periode: choix.periode, humains: choix.deux ? ['A', 'B'] : ['A'], ia: decisionIA,
    regles: { horsjeu: choix.horsjeu, degagement: choix.degagement }, series: choix.series, difficulte: choix.difficulte,
  });
  if (choix.soir && saison) e.match.chaleur = chaleurDe(saison, choix.B.club) / RIVAUX.max;
  // La stratégie de chaque club : celle de son vrai jeu (le lot 6), ou celle choisie à l'avant-match ; ses joueurs de l'IA
  // la jouent, et l'IA de chaque club tire et charge comme son club le faisait.
  e.equipes.A.strategie = choix.strategie || A.style.strategie; e.equipes.B.strategie = choix.strategieB || B.style.strategie;
  e.equipes.A.style = A.style; e.equipes.B.style = B.style;
  suivi = nouveauSuivi(); onglet = 'match'; vuJoueurs = 'A';
  await lireLesCotesDuMatch();
  if (!el) return;
  lancer(e);
}
/* Le match qui attend : ses réglages redeviennent ceux de l'affiche (« Rejouer » rejoue ces deux clubs), et il s'ouvre en pause. */
async function reprendreLeMatch() {
  const g = lireLeMatch();
  if (!g) { accueil(); return; }
  if (g.reglages.soir) mettreDeCote();   // un soir de la saison : l'affiche d'avant attend, comme si on l'avait commencé d'ici
  Object.assign(choix, g.reglages);
  ecrire(choix);
  if (!await habillerLesClubs()) return;
  suivi = g.suivi || nouveauSuivi(); onglet = 'match'; vuJoueurs = 'A';
  await lireLesCotesDuMatch();
  if (!el) return;
  lancer(degeler(g.etat, decisionIA), true);
}
/*
 * UNE LEÇON SUR LA GLACE : un vrai match des deux clubs de l'affiche, sans IA ni horloge qui compte, où la leçon pose sa
 * scène (js/glace-lecons.js). Le bandeau du haut dit la leçon, ce qui la réussit et les secondes qui restent ; les cercles de
 * la leçon de patinage se dessinent sur la glace. Rien ne se garde comme un match (ni sauvegarde, ni reprise de but).
 */
let lecon = null;   // { i, serie, L, A, B, fini, sortie }
async function lancerLaLecon(i, serie = false, reste = null) {
  const A = lecon && lecon.A ? lecon.A : await club('A'), B = lecon && lecon.B ? lecon.B : await club('B');
  if (!el || !await habillerLesClubs()) return;
  const e = nouveauMatch({ graine: nouvelleGraine(), A, B, periode: 1200, humains: ['A'], ia: null, regles: { horsjeu: false, degagement: false } });
  const L = poserLaLecon(e, LECONS[i].cle);
  if (reste != null) L.debut = e.t - (DUREE_LECON - reste);   // la mise au jeu reprise garde le temps qui restait
  e.ia = iaDeLaLecon(L);
  suivi = null; onglet = 'commandes'; vuJoueurs = 'A';
  await lireLesCotesDuMatch();
  if (!el) return;
  lecon = { i, serie, L, A, B, fini: null, sortie: null };
  lancer(e);
}
function suivreLaLeconDuJeu(ev, now) {
  const Lc = lecon;
  if (Lc.fini) { if (now - Lc.fini > 1300) Lc.sortie = 'reussie'; return; }
  const r = suivreLaLecon(Lc.L, etat, ev);
  if (r === 'phase') { Lc.L = poserLaLecon(etat, Lc.L.cle, 1); etat.ia = iaDeLaLecon(Lc.L); flash = { mot: '✓ Le tir. Maintenant, sur réception', reste: 1.6 }; }
  else if (r === 'encore') { Lc.L = poserLaLecon(etat, Lc.L.cle, Lc.L.phase, Lc.L.debut); etat.ia = iaDeLaLecon(Lc.L); }
  else if (r === 'reussie') {
    Lc.fini = now;
    flash = { mot: `✓ ${LECONS[Lc.i].titre}`, reste: 1.3 };
    vibrer('A', 'butPour');
    choix.lecons = { ...choix.lecons, [Lc.L.cle]: true }; ecrire(choix);
  } else if (Lc.L.rate) { Lc.fini = now - 300; Lc.rejouer = resteALaLecon(Lc.L, etat); Lc.L.rate = false; Lc.L.reussie = true; }
  else if (resteALaLecon(Lc.L, etat) <= 0) Lc.sortie = 'ratee';
}
/* La fin d'une leçon (au début d'une image : rien du jeu ne court après) : la suivante des cinq, ou l'écran d'après. */
async function sortirDeLaLecon() {
  const Lc = lecon, reussie = Lc.sortie === 'reussie' && Lc.rejouer == null, derniere = Lc.i + 1 >= LECONS.length;
  arreterLaBoucle();
  if (Lc.rejouer != null) {   // la mise au jeu ratée : une autre, dans le temps qui reste
    if (Lc.rejouer > 0.5) { lecon = Lc; await lancerLaLecon(Lc.i, Lc.serie, Lc.rejouer); return; }
    finDeLecon = { i: Lc.i, reussie: false, serie: Lc.serie, toutes: false, ms: Lc.L.ms };
  } else if (reussie && Lc.serie && !derniere) { lecon = { A: Lc.A, B: Lc.B }; await lancerLaLecon(Lc.i + 1, true); return; }
  else finDeLecon = { i: Lc.i, reussie, serie: Lc.serie, toutes: reussie && Lc.serie && derniere && LECONS.every(({ cle }) => choix.lecons[cle]), ms: Lc.L.ms };
  lecon = null; pas = 'lecon-fin'; chemin = ['menu', 'lecons'];
  await accueil();
}
function commencerLEntrainement() {
  const e = nouvelleGlace(nouvelleGraine());
  tonVisage = VEDETTES[entierDeGraine(e.graine) % VEDETTES.length];
  e.patineurs[0].visage = tonVisage; e.patineurs[1].visage = PLOT; e.gardiens[0].visage = GARDIEN_VISAGE;
  locaux = 'B';   // à l'entraînement, le plot en blanc
  couleurs = chandails({ bg: COULEURS.toi, ink: COULEURS.blanc, stripe: COULEURS.encreBlanc }, { bg: COULEURS.plot, ink: COULEURS.blanc });
  noms = { A: 'Toi', B: 'Le plot' };
  suivi = null; cotesDuMatch = {};
  lancer(e);
}

/* ---------- la glace ---------- */
async function lancer(e, repris = false) {
  if (!await attendreLesJoueurs()) return;
  etat = e; sifflet = null;
  officiels = e.match ? lesOfficiels(choix[locaux]?.saison || '') : null;
  officielsRevus = rondelleEnMain = bancsReprise = null; accessoires.clear();
  suiviR = suiviDeRondelle(); usure = null; gestesDroits = 0; flash = { mot: '', reste: 0 }; debutDuJeu = null; porteurVu = null; nomsAMontrer.clear(); equipiers.clear(); possession = { eq: null, t: 0 }; actifsVus = {}; nomsPoses = []; obstaclesDesNoms = null; vueEntiere = false; enfin = false; anims = []; pause = false; gel = 0; secousse = null; relachement = null; fonce = null;
  images = []; reprise = null; rideau = null; fete = null; motDuSoir = null; casquettes = null; antenne = null; file = nouvelleFile(); encadreIci = null; attendre = 0; gestes = []; tireur = null;
  // les pictogrammes des badges : le canevas ne dessine qu'une police déjà chargée (Noto Emoji vient par tranches)
  const icones = [...new Set(e.patineurs.map(q => q.badge).filter(Boolean))].join('');
  if (icones && document.fonts) document.fonts.load(BADGE_POLICE, icones).catch(() => {});
  if (e.match) {   // l'effet de la maison à l'entrée des équipes, puis l'orgue ouvre le match, quand l'effet s'éteint
    const chez = e.equipes[locaux].tag, ouvre = !repris && !lecon && !cinema;
    preparerLaMaison(chez).then(s => { if (ouvre && etat === e) { coupDeGlace('maison', 0.2, { chez, moment: 'entree' }); coupDeGlace('orgue', Math.max(0.8, s - 1), { chez }); } });
  }
  viderLesPoses();
  el.classList.remove('sg-habille', 'sg-au-but', 'sg-sort');
  el.innerHTML = `
    <canvas class="sg-canvas" role="img" aria-label="La patinoire"></canvas>
    <div class="sg-angle" aria-hidden="true" hidden><canvas></canvas><canvas></canvas></div>
    <div class="sg-arene" aria-hidden="true" hidden><div class="sg-plan"><canvas></canvas><canvas class="sg-gens"></canvas></div><div class="sg-visages"></div></div>
    <div class="sg-tele" aria-live="polite"></div>
    <div class="sg-haut">
      <button type="button" class="sg-btn sg-fermer" data-sg="pause" aria-label="Pause">॥</button>
      <div class="sg-tableau" role="group" aria-label="Le pointage"></div>
      <button type="button" class="sg-btn" data-sg="vue" aria-pressed="false" title="Toute la glace" aria-label="Toute la glace">⤢</button>
      ${etat.match ? '' : '<button type="button" class="sg-btn" data-sg="centre" title="La rondelle au centre" aria-label="La rondelle au centre">↺</button>'}
    </div>
    <div class="sg-punis" role="group" aria-label="Les punitions"></div>
    <div class="sg-flash" aria-live="polite"></div>
    <div class="sg-puissance" hidden><div class="sg-puissance-plein"></div></div>
    <div class="sg-bas">
      <div class="sg-porteur" aria-live="off"></div>
      <div class="sg-vitesse"></div>
      <div class="sg-invites"></div>
    </div>
    <div class="sg-doigt" aria-hidden="true">
      <button type="button" class="sg-rond sg-rond-changer" data-doigt="changer">Changer</button>
      <button type="button" class="sg-rond sg-rond-echec" data-doigt="echec">Échec</button>
      <button type="button" class="sg-rond sg-rond-tir" data-doigt="tir">Tir</button>
      <button type="button" class="sg-rond sg-rond-passe" data-doigt="passe">Passe</button>
    </div>
    <div class="sg-encadre ligne" aria-hidden="true" hidden></div>
    <div class="sg-balai" aria-hidden="true" hidden></div>
    <button type="button" class="sg-passer">Passer</button>
    <div class="sg-pause" role="dialog" aria-modal="true" aria-label="Pause" hidden><div class="sg-feuille mt"></div></div>
    <div class="sg-rideau" hidden></div>
    <div class="sg-fin" hidden></div>`;
  canvas = el.querySelector('.sg-canvas'); areneVue = '';
  cx = canvas.getContext('2d', { alpha: false });   // opaque : rien à mêler à la page, à chaque image
  el.querySelector('.sg-haut').addEventListener('click', ev => {
    const b = ev.target.closest('[data-sg]');
    if (!b) return;
    const quoi = b.dataset.sg;
    if (quoi === 'pause') basculerPause();
    else if (quoi === 'centre') { remise(etat, 'but'); coupDeGlace('miseEnJeu'); }
    else if (quoi === 'vue') { vueEntiere = !vueEntiere; b.setAttribute('aria-pressed', String(vueEntiere)); }
  });
  el.querySelector('.sg-pause').addEventListener('click', surLaPause);
  brancherDoigt();
  // LA REPRISE SE PASSE PAR SON BOUTON (JP, 24 déc. 2026 : *bouton skip sur reprise au lieu de skip sur touché accidentel*) : les pouces jouaient encore au moment du but
  el.querySelector('.sg-passer').addEventListener('click', () => { if (cinema) cinema.reste = 0; else if (fete || (reprise && reprise.attente <= 0)) clique = true; });
  // un doigt resté sur la glace pendant la carte ne clique pas, en se levant, le bouton revenu dessous (॥, la vue)
  canvas.addEventListener('touchend', ev => { if (ev.cancelable) ev.preventDefault(); }, { passive: false });
  // AU RIDEAU, un toucher passe au plan suivant ; le bouton passe tout
  el.querySelector('.sg-rideau').addEventListener('click', ev => {
    const n = ev.target.closest('.sg-vers-stats');
    if (n) { const vues = n.getAttribute('aria-pressed') !== 'true'; n.setAttribute('aria-pressed', vues); n.textContent = vues ? 'L\'analyse' : 'Toutes les stats'; montrerLePlan(antenne.i, vues); }
    else clique = ev.target.closest('[data-rideau]') ? 'tout' : true;
  });
  el.querySelector('.sg-balai').addEventListener('animationend', ev => { if (ev.target.parentNode === ev.currentTarget) ev.currentTarget.hidden = true; });
  if (etat.match && !repris && !lecon && !cinema) ouvrirRideau('alignements');   // la leçon commence tout de suite
  window.addEventListener('keydown', surTouche, true);
  window.addEventListener('keyup', surTouche, true);
  window.addEventListener('resize', mesurer);
  mesurer();
  if (etat.match && !lecon && !cinema) preparerLArene();   // tout de suite : prêt au premier arrêt, même la présentation passée
  vueDuMoment(); poserLaCamera(cam, G, etat); avant.pret = false; avant.instant = etat.t;
  dernier = performance.now();
  if (repris) basculerPause();
  raf = requestAnimationFrame(cinema ? jouerLaPrise : boucle);
}
/* LA PAUSE (Start, Échap, ॥ ; le retour de js/pile.js clique ॥) : le jeu s'arrête, le menu s'ouvre, le match se garde ; encore, il reprend. */
function basculerPause() {
  if (!el || !etat || enfin || rideau) return;
  pause = !pause;
  const P = el.querySelector('.sg-pause');
  P.hidden = !pause;
  if (pause) {
    if (!lecon) garderLeMatch(etat, reglagesDuMatch(), suivi);
    touche = { haut: 0, bas: 0, gauche: 0, droite: 0, passe: false, tir: false, echec: false, changer: false, recul: false };   // une touche lâchée en pause ne reste pas tenue
    onglet = etat.match ? onglet : 'commandes'; remplirLaPause();
  }
  else { dernier = performance.now(); muets = null; }
}
/*
 * LA PAUSE EN CINQ ONGLETS (19 déc. 2026 ; JP : *un vrai menu avant, pendant et après match* ; depuis le 30 déc., le pointage, les
 * onglets et les tableaux de tous les modes, js/pointage.js) : Match (les stats des deux clubs, par période ; retirer le gardien),
 * Joueurs (chacun son OV et son match), Trios (qui est sur la glace, les jambes de chacun), Stratégie (la tienne se change en plein
 * match), Réglages (les commandes, la caméra, la vibration, ce que la glace fait) ; « Reprendre » sous le pouce. Tous les onglets
 * sont dans le DOM, un seul se voit. À l'entraînement, les réglages seulement.
 */
const ONGLETS = [['match', 'Match'], ['joueurs', 'Joueurs'], ['trios', 'Trios'], ['strategie', 'Stratégie'], ['commandes', 'Réglages']];
let onglet = 'match', vuJoueurs = 'A';
/* Le club sans sa ville, avec sa saison : « Canadiens 1976-77 ». */
const clubDeLAn = eq => `${noms[eq].split(/ (?:de |des |du |d')/)[0]} ${choix[eq].saison}`;
/* Un club au pointage, et ce que l'horloge dit : le temps qui reste, la ronde aux tirs de barrage, « Final » à la fin. */
const clubDuPointage = eq => ({ tag: etat.equipes[eq].tag, nom: noms[eq], bg: bandeDe(eq).bg, ink: bandeDe(eq).ink, ecu: ctxJeu.logo(choix[eq].club, 26, choix[eq].saison), buts: etat.match.pointage[eq] });
const barrageEnCours = () => !!etat.match.fusillade && !etat.match.tirDePunition;
function tempsDuPointage() {
  const M = etat.match;
  if (enfin) return { temps: 'Final', per: M.fusillade ? 'barrage' : M.prolongation ? 'prol.' : '3 pér.' };
  if (barrageEnCours()) return { temps: String(M.fusillade.ronde), per: 'barrage' };
  return { temps: horloge(enVingt(M.reste, M.prolongation)), per: M.ronde && M.ronde.genre === 'punition' ? 'tir de pun.' : M.prolongation ? 'prol.' : motDePeriode(M.periode) };
}
const lePointage = () => pointage(clubDuPointage('A'), clubDuPointage('B'), tempsDuPointage());
const panneau = (k, html) => `<div class="sg-panneau" role="tabpanel" id="mt-p-${k}" aria-labelledby="mt-o-${k}"${k === onglet ? '' : ' hidden'}>${html}</div>`;
const ORDRE_DES_POSTES = ['AG', 'C', 'AD', 'D'];
const parLigne = (a, b) => (a.poste === 'D') - (b.poste === 'D') || a.ligne - b.ligne || ORDRE_DES_POSTES.indexOf(a.poste) - ORDRE_DES_POSTES.indexOf(b.poste);
const ovDe = id => (cotesDuMatch[id] ? cotesDuMatch[id].ov : '—');
const pastille = eq => `<i class="sg-pastille" style="--eq:${couleurs[eq].club || couleurs[eq].bg}"></i>`;
function remplirLaPause() {
  ficheMatch = null;   // la feuille se refait : une fiche ouverte se referme
  const F = el.querySelector('.sg-pause .sg-feuille'), M = etat.match;
  const garde = el.contains(document.activeElement) ? document.activeElement.dataset.focus : null;
  F.innerHTML = `${haut('<button type="button" data-pause="reprendre" aria-label="Reprendre">‹</button>', M ? lePointage() : '<h2>Pause</h2>')}
    ${M ? `<div class="mt-sous"><span>${esc(clubDeLAn('A'))} contre ${esc(clubDeLAn('B'))}</span><span>Tirs ${M.tirs.A} à ${M.tirs.B}</span></div>` : ''}
    <div class="mt-onglets" role="tablist">${onglets(M ? ONGLETS : ONGLETS.slice(-1), onglet)}</div>
    <div class="mt-corps">
      ${M ? panneau('match', ongletMatch()) + panneau('joueurs', ongletJoueurs()) + panneau('trios', ongletTrios()) + panneau('strategie', ongletStrategie()) : ''}
      ${panneau('commandes', ongletCommandes())}
    </div>
    <div class="mt-pied"><button type="button" class="btn" data-pause="quitter" data-focus="quitter">Quitter</button><button type="button" class="btn go" data-pause="reprendre" data-focus="reprendre">Reprendre</button></div>`;
  for(const b of F.querySelectorAll('[data-pause="motif"]')) apercuTenue(b);
  const f = (garde && F.querySelector(`[data-focus="${garde}"]`)) || F.querySelector('.go');
  if (f) f.focus({ preventScroll: true });
}
const feuille = () => el.querySelector(enfin ? '.sg-fin' : '.sg-pause');
function montrerLOnglet(k) {
  onglet = k;
  feuille().querySelectorAll('[role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.onglet === k)));
  feuille().querySelectorAll('[role="tabpanel"]').forEach(p => { p.hidden = p.id !== `mt-p-${k}`; });
}
/* MATCH : les stats des deux clubs côte à côte, l'avantage numérique, les buts et les tirs par période. */
function ongletMatch() {
  const porte = (geste, eq, mot, dit) => `<button type="button" class="mt-ligne" data-pause="${geste}" data-eq="${eq}" data-focus="${geste}-${eq}"><span>${mot}${etat.humains.length > 1 ? ` · ${esc(etat.equipes[eq].tag)}` : ''}<small>${dit}</small></span><b aria-hidden="true">›</b></button>`;
  return `${lesStats()}${tableauDesPeriodes()}
    <div>${etat.humains.map(eq => { const Gd = etat.gardiens.find(g => g.equipe === eq), aux = etat.equipes[eq].auxiliaire; return `${porte('gardien', eq, `${Gd.retire ? 'Remettre' : 'Retirer'} le gardien`, Gd.retire ? 'ton filet est désert' : 'un attaquant de plus, ton filet désert')}${aux ? porte('releve', eq, `${esc(aux.nom)} au filet`, `à la place de ${esc(Gd.nom)}`) : ''}`; }).join('')}</div>`;
}
/* Les buts et les tirs de chaque club, période par période (les tirs comptés par l'écran, `suivi`). */
function tableauDesPeriodes() {
  const M = etat.match, n = Math.max(3, M.periode), per = [...Array(n).keys()];
  const motPer = i => (i < 3 ? `${i + 1}` : n > 4 ? `P${i - 2}` : 'Prol.');
  const butsPer = (eq, i) => M.journal.filter(j => j.equipe === eq && !j.fusillade && j.periode === i + 1).length;
  // les tirs de barrage : une colonne de plus, le but du vainqueur, pour que le total s'additionne
  const tb = M.fusillade && M.fini;
  const ligne = (mot, eq, f, total, barrage) => ({ mot: `${pastille(eq)}${mot} ${esc(etat.equipes[eq].tag)}`, n: [...per.map(i => (i < M.periode ? f(eq, i) : '–')), ...(tb ? [barrage] : [])], total });
  return parPeriode([...per.map(motPer), ...(tb ? ['<abbr title="Tirs de barrage">TB</abbr>'] : [])], [
    ...['A', 'B'].map(eq => ligne('Buts', eq, butsPer, M.pointage[eq], M.vainqueur === eq ? 1 : 0)),
    ...['A', 'B'].map(eq => ligne('Tirs', eq, tirsDeLaPeriode, M.tirs[eq], ''))]);
}
/* JOUEURS : chacun son OV et son match, les patineurs dans l'ordre de la glace, puis le gardien. */
function ongletJoueurs() {
  const table = eq => {
    const S = etat.patineurs.filter(s => s.equipe === eq).sort(parLigne), g = etat.gardiens.find(x => x.equipe === eq), aux = etat.equipes[eq].auxiliaire;
    const rang = s => `<tr${s.poste === 'D' && s.ligne === 0 && s === S.find(x => x.poste === 'D') ? ' class="sg-sep"' : ''}><td>${nomFiche(s.id, s.nom)}</td><td class="sg-ov-c">${ovDe(s.id)}</td><td>${s.stats.buts}</td><td>${s.stats.aides}</td><td>${s.stats.tirs}</td><td>${s.stats.echecs}</td><td>${s.stats.vols || 0}</td><td>${s.stats.blocs}</td><td>${horloge(enVingt(s.stats.tg))}</td></tr>`;
    return `<table class="sg-joueurs" data-eq="${eq}"${eq === vuJoueurs ? '' : ' hidden'}><thead><tr><th>Joueur</th><th>OV</th><th><abbr title="Buts">B</abbr></th><th><abbr title="Passes">A</abbr></th><th><abbr title="Tirs au but">T</abbr></th><th><abbr title="Mises en échec">MÉ</abbr></th><th><abbr title="Rondelles volées">V</abbr></th><th><abbr title="Tirs bloqués">BL</abbr></th><th><abbr title="Temps de glace">TG</abbr></th></tr></thead>
      <tbody>${S.map(rang).join('')}<tr class="sg-sep"><td>${nomFiche(`G:${g.visage}`, g.nom)} <small>${g.arrets} arrêt${g.arrets > 1 ? 's' : ''}</small></td><td class="sg-ov-c">${ovDe(`G:${g.visage}`)}</td><td colspan="7">${pctArrets(etat, eq)}</td></tr>${aux ? `<tr><td>${nomFiche(`G:${aux.visage}`, aux.nom)} <small>${aux.arrets || aux.contre ? `${aux.arrets} arrêt${aux.arrets > 1 ? 's' : ''}, ${aux.contre} but${aux.contre > 1 ? 's' : ''}, ` : ''}au banc</small></td><td class="sg-ov-c">${ovDe(`G:${aux.visage}`)}</td><td colspan="7"></td></tr>` : ''}</tbody></table>`;
  };
  return `<div class="sg-segs">${['A', 'B'].map(eq => `<button type="button" class="sg-seg${eq === vuJoueurs ? ' sg-ici' : ''}" data-pause="vu" data-v="${eq}" data-focus="vu-${eq}" aria-pressed="${eq === vuJoueurs}" style="--eq-bg:${couleurs[eq].bg};--eq-ink:${couleurs[eq].ink}">${esc(noms[eq])}</button>`).join('')}</div>${table('A')}${table('B')}`;
}
/* TRIOS : les trios et les paires de chaque humain, qui est sur la glace, les jambes de chacun ; ils se changent à l'avant-match. */
function ongletTrios() {
  const club = eq => {
    const S = etat.patineurs.filter(s => s.equipe === eq), sur = s => (s.surGlace ? ' sg-sur' : '');
    const unite = (titre, L) => L.length ? `<div class="sg-trio"><span class="sg-trio-t">${titre}</span>${L.map(s => `<button type="button" class="sg-trio-j${sur(s)}" data-pause="fiche" data-id="${esc(s.id)}" data-focus="f-${esc(s.id)}"><b>${esc(s.nom)}</b><small>${ovDe(s.id)} · ${Math.round(s.jambes)}</small></button>`).join('')}</div>` : '';
    return `<h3 class="sg-titre-u">${esc(noms[eq])}<small>OV · jambes</small></h3>
      ${etat.equipes[eq].lignes.F.map((_, l) => unite(`${l + 1}${l ? 'e' : 'er'} trio`, S.filter(s => s.poste !== 'D' && s.ligne === l).sort(parLigne))).join('')}
      ${etat.equipes[eq].lignes.D.map((_, l) => unite(`${l + 1}${l ? 'e' : 're'} paire`, S.filter(s => s.poste === 'D' && s.ligne === l))).join('')}`;
  };
  return `${etat.humains.map(club).join('')}<p class="sg-dit">En vert, ceux qui sont sur la glace ; touche un joueur, sa fiche. Les trios se changent à l'avant-match ; à l'arrêt de jeu, ${auDoigtSeul() ? 'le bouton Trio' : 'Y ou E (« Trio »)'} choisit celui qui saute.</p>`;
}
/* STRATÉGIE : la tienne se change en plein match (`STRATEGIES`, js/glace-ia.js) ; la leur se lit. */
function ongletStrategie() {
  const club = eq => {
    const st = etat.equipes[eq].style || {}, ici = etat.equipes[eq].strategie, humain = etat.humains.includes(eq);
    const choixDe = k => `<button type="button" class="sg-choix-strat${k === ici ? ' sg-ici' : ''}" data-pause="strategie" data-eq="${eq}" data-v="${k}" data-focus="strat-${eq}-${k}" aria-pressed="${k === ici}"${humain ? '' : ' disabled'}><b>${STRATEGIE_MOTS[k][0]}</b><span>${STRATEGIE_MOTS[k][1]}${k === st.strategie ? ` Son jeu de ${esc(choix[eq].saison)}.` : ''}</span></button>`;
    return humain ? `<h3 class="sg-titre-u">${esc(noms[eq])}</h3><div class="sg-strats-p">${Object.keys(STRATEGIES).map(choixDe).join('')}</div>`
      : `<p class="sg-dit">${esc(noms[eq])} : ${STRATEGIE_MOTS[ici] ? STRATEGIE_MOTS[ici][0].toLowerCase() : ''}${ici === st.strategie ? ', son vrai jeu' : ''}.</p>`;
  };
  return ['A', 'B'].map(club).join('');
}
/* RÉGLAGES : les commandes, la caméra et son sens, au doigt (à une main ou aux boutons), la vibration, le placement, ce que la glace fait. */
const MOTS_CAMERA = { 94: 'Rapprochée, elle regarde où ton club attaque', large: 'Elle suit ton joueur autant que la rondelle', tele: 'La glace couchée, vue de côté', derriere: 'Dans son dos, vers le but qu\'il attaque', cote: 'Des gradins, la glace en profondeur' };
/* Les caméras que cet écran offre : La télé seulement quand il est couché (JP, 20 déc. 2026). */
const camerasOffertes = () => Object.keys(CAMERAS).filter(k => cameraPour(k, vue()) === k);
/*
 * LES COMMANDES DE TON APPAREIL, EN HAUT DE L'ONGLET (JP, 21 déc. 2026 : le texte des commandes était à 5 899 px, au bout
 * de « Ce que la glace fait ») : la manette quand il y en a une, sinon le doigt (à une main ou aux boutons) sur un écran
 * qu'on touche, sinon le clavier. Les gestes fins (le harpon, la feinte, le patin, le banc) restent dans le long mot du bas.
 */
const COMMANDES = {
  manette: [['Bâton gauche', 'patiner'], ['A ou RT', 'passer · changer · la mise au jeu'], ['X', 'tirer (touché : le poignet ; tenu : le frappé)'], ['RB', 'poke check ; tenu, le bâton reste sorti'], ['B', 'mise en échec'], ['Y', 'changer · feinte'], ['LB ou LT', 'à reculons'],
    ['Bâton droit vers le filet', 'tirer, le poignet'], ['Reculé, puis poussé', 'le frappé'], ['De côté', 'la rondelle suit ; d\'un coup sec, la feinte'], ['Sans la rondelle', 'mise en échec de ce côté'], ['RB tenu, bâton droit', 'pointer le poke check'], ['Start', 'la pause']],
  clavier: [['Flèches ou WASD', 'patiner'], ['Espace', 'passer · changer · la mise au jeu'], ['Maj', 'tirer (touchée : le poignet ; tenue : le frappé)'], ['Ctrl', 'mise en échec'], ['E', 'changer · feinte'], ['Q', 'à reculons'], ['Échap', 'la pause']],
  deuxDoigts: [['Le pouce gauche', 'patiner'], ['Toucher à droite', 'passer · changer · la mise au jeu'], ['Glisser vers le filet', 'tirer, le poignet'], ['Reculer, puis pousser', 'le frappé'], ['Tenir posé sans la rondelle', 'le harpon, tant que tu tiens'], ['Glisser de côté', 'feinter'], ['Glisser vers l\'arrière', 'passer de ce côté'], ['Glisser sans la rondelle', 'mise en échec'], ['Le bouton ॥', 'la pause']],
  uneMain: [['Le doigt posé', 'patiner (il glisse : le bâton)'], ['Lever vers le filet', 'tirer (le poignet ; d\'un coup vif, le frappé)'], ['Lever vers un coéquipier', 'passer'], ['Lever collé au porteur', 'mise en échec'], ['Glisser un 2e doigt de côté', 'feinter, la rondelle sur ta lame'], ['Tenir un 2e doigt sans la rondelle', 'le harpon, tant que tu tiens'], ['Lever à la mise au jeu', 'la prendre à la chute'], ['Le bouton ॥', 'la pause']],
  boutons: [['Le pouce gauche', 'patiner'], ['Passe', 'passer · changer · la mise au jeu'], ['Tir', 'tirer (touché : le poignet ; tenu : le frappé)'], ['Échec', 'mise en échec'], ['Changer', 'changer · feinte'], ['Le bouton ॥', 'la pause']],
};
const appareil = () => (document.body.classList.contains('manette') ? 'manette' : TACTILE ? (deuxDoigts() ? 'deuxDoigts' : uneMain() ? 'uneMain' : 'boutons') : 'clavier');
const MOTS_APPAREIL = { manette: 'À la manette', clavier: 'Au clavier', deuxDoigts: 'Au doigt, à deux doigts', uneMain: 'Au doigt, à une main', boutons: 'Au doigt, aux boutons' };
function apercuTenue(b) {
  const club=couleurs[b.dataset.eq], toile=b.querySelector('canvas'), g=toile.getContext('2d');
  b.querySelector('small').textContent=(club.motif==='auto' ? 'Auto · ' : '')+motifs[chandail(club).coupe];
  g.clearRect(0,0,toile.width,toile.height);
  for (const [x,dir] of [[64,6],[192,2]]) {
    nouveau.peindre(g,96,{x,y:160},club,14,1.4,1.4,0,nouveau.angle(96,dir));
  }
}
const lesCommandes = (a = appareil()) => `<section class="sg-commandes" aria-label="Les commandes"><h4>${MOTS_APPAREIL[a]}</h4><dl>${COMMANDES[a].map(([k, v]) => `<dt>${esc(a === 'manette' ? nommer(k, lesManettes()[0]?.id) : k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>`;
function ongletCommandes() {
  const c = nomDeCamera();
  return `${lesCommandes()}
    <div class="sg-reglages">
      <button type="button" class="sg-reglage" data-pause="rythme" data-focus="rythme"><span>Rythme : ${RYTHMES[choix.rythme].mot}<small>${RYTHMES[choix.rythme].dit}</small></span><i aria-hidden="true">⇄</i></button>
      <button type="button" class="sg-reglage" data-pause="camera" data-focus="camera"><span>Caméra : ${esc(CAMERAS[c].nom)}<small>${esc(MOTS_CAMERA[c])}</small></span><i aria-hidden="true">⇄</i></button>
      <button type="button" class="sg-reglage" data-pause="vite" data-focus="vite"><span>Images par seconde : ${choix.vite ? 120 : 60}<small>${choix.vite ? 'si ton écran le permet ; use plus la pile' : 'ménage la pile'}</small></span><i aria-hidden="true">⇄</i></button>
      <button type="button" class="sg-reglage" data-pause="dessin" data-focus="dessin"><span>Dessin des joueurs : ${dessins[dessinChoisi()]}<small>${lisseRate ? 'Pas chargé, le dessin d\'avant reste' : 'Passer à ' + dessins[(dessinChoisi()+1)%3]}</small></span><i aria-hidden="true">⇄</i></button>
      ${nouveau && etat.match ? ['A','B'].filter(eq=>couleurs[eq].code).map(eq=>`<button type="button" class="sg-reglage sg-motif" data-pause="motif" data-eq="${eq}" data-focus="motif-${eq}"><span>Chandail · ${esc(couleurs[eq].code)}<small aria-live="polite"></small></span><canvas width="256" height="128" aria-hidden="true"></canvas><i aria-hidden="true">⇄</i></button>`).join('') : ''}
      <button type="button" class="sg-reglage" role="switch" data-pause="haut" data-focus="haut" aria-checked="${!!choix.versLeHaut}"><span>Vers le haut<small>ton club attaque toujours vers le haut de l'écran</small></span><i class="sg-bascule" aria-hidden="true"></i></button>
      <button type="button" class="sg-reglage" data-pause="mains" data-focus="mains" data-mains="${choix.mains}"><span>Au doigt<small>${esc(motDesMains())}</small></span><i aria-hidden="true">⇄</i></button>
      ${TACTILE ? '<button type="button" class="sg-reglage" data-pause="placer" data-focus="placer"><span>Placer les boutons<small>leur place, leur taille, leur action</small></span><i aria-hidden="true">›</i></button>' : ''}
      ${avecEssayer(`<button type="button" class="sg-reglage" role="switch" data-pause="vibration" data-focus="vibration" aria-checked="${!!choix.vibration}"><span>Vibration<small>la manette ou le téléphone</small></span><i class="sg-bascule" aria-hidden="true"></i></button>`, 'data-pause')}
      <button type="button" class="sg-reglage" role="switch" data-pause="encadres" data-focus="encadres" aria-checked="${!!choix.encadres}"><span>Encadrés<small>les trios et les stats, comme à la télé</small></span><i class="sg-bascule" aria-hidden="true"></i></button>
      <button type="button" class="sg-reglage" role="switch" data-pause="placement" data-focus="placement" aria-checked="${voirPlacement}"><span>Voir le placement<small>les zones et les lignes de chaque club${auDoigtSeul() ? '' : ' (V)'}</small></span><i class="sg-bascule" aria-hidden="true"></i></button>
      <button type="button" class="sg-reglage" data-pause="regles" data-focus="regles" aria-expanded="false"><span>Ce que la glace fait</span><i aria-hidden="true">›</i></button>
    </div>
    <aside class="sg-regles" hidden>
      <ul>${reglesDeLaGlace(auDoigtSeul() ? TOUCHES_DU_DOIGT : undefined).map(r => `<li>${esc(r)}</li>`).join('')}</ul>
      <p class="sg-regles-mot">${auDoigtSeul() ? MOT_DU_DOIGT : MOT_DES_COMMANDES}</p>
    </aside>`;
}
/*
 * AU TÉLÉPHONE, LES MOTS DU DOIGT (la revue du 21 déc. 2026 : « (V) », « Y (« Trio ») » au téléphone, des touches qu'il n'a pas) :
 * un écran qu'on touche, sans manette branchée, lit les boutons qu'il voit ; le clavier et la manette gardent les leurs.
 */
const auDoigtSeul = () => !cinema && TACTILE && !document.body.classList.contains('manette');
const MOT_DU_DOIGT = 'Au doigt, trois façons, à choisir ici ou à l\'avant-match. À deux doigts : le pouce gauche patine, le droit fait les gestes n\'importe où à droite. Avec la rondelle, toucher passe où le pouce gauche pointe ; le pouce droit est un bâton : pousse vers le filet, c\'est le tir du poignet ; recule puis pousse, c\'est le frappé (plus tu attends reculé, plus il est fort) ; de côté, la rondelle suit ton pouce, et un coup sec feinte. Sans la rondelle, toucher change de joueur, glisser met en échec de ce côté, garder le pouce posé harponne, encore et encore tant qu\'il reste là, et garde ton bâton sorti entre les coups (glisse le pouce pour choisir de quel côté) : il ferme les lignes de passe ; à la mise en jeu, toucher la prend. Aux boutons : le pouce posé sur la moitié gauche de l\'écran patine (là où il se pose, c\'est le centre) ; tiré à l\'envers, c\'est le frein. Passe passe la rondelle ; à la mise en jeu, Mise la prend quand le curseur est dans le vert, et le pouce dit où tu l\'envoies (vers l\'arrière, ton défenseur ; de côté, ton ailier). Tir touché, c\'est le poignet, précis ; tenu, le frappé, le plus fort ; le pouce choisit le coin ; sans la rondelle, c\'est le harpon, et tenu, ton bâton reste sorti. Échec : la mise en échec, sans la rondelle. Changer change de joueur ; avec la rondelle, Feinte feinte le gardien ; à l\'arrêt de jeu, Trio choisit le trio qui saute. À une main : le doigt posé patine, et le lever passe, tire vers leur filet (le poignet ; d\'un coup vif, le frappé), enlève la rondelle du bâton au porteur à ta portée, met en échec celui qui est tout près (un coup de doigt frappe toujours) ou change de joueur ; l\'anneau dit d\'avance ce qu\'il fera (jaune la passe, vert le tir, blanc le bâton, rouge l\'échec), et un coup de doigt vise où il file ; un deuxième doigt glissé de côté feinte, et tenu sans la rondelle, il harponne et garde ton bâton sorti. Les gants tombés, martèle Passe. Lent, un adversaire collé, tourne-lui le dos : tu protèges la rondelle. Fatigué, patine jusqu\'à la porte de ton banc : le plus reposé saute sur la glace. ॥ en haut : la pause. Touche l\'écran pour passer la reprise d\'un but.';
const MOT_DES_COMMANDES = 'Le bâton gauche, les flèches ou WASD patinent ; à l\'envers, c\'est le frein. A, RT ou Espace passe, change de joueur sans la rondelle, et prend la mise en jeu quand le curseur est dans le vert : le bâton tenu dit où tu l\'envoies (vers l\'arrière, ton défenseur ; de côté, ton ailier) ; le bâton tiré vers l\'arrière, un coéquipier qui te suit, tu lui laisses la rondelle. X ou Maj tire (le bâton choisit le coin ; touché, le poignet, précis ; tenu, le frappé, le plus fort) ; sans la rondelle, RB, X ou Maj fait le poke check, et tenu, ton bâton reste sorti et ferme les lignes de passe ; collé au porteur, de côté, tu lui soulèves le bâton. Les gants tombés, martèle A ou X. B ou Ctrl : la mise en échec, sans la rondelle. Le bâton droit de la manette est ton bâton : pousse vers le filet, c\'est le poignet ; recule puis pousse, le frappé ; de côté, la rondelle suit, et un coup sec feinte ; sans la rondelle, il met en échec de ce côté ; RB tenu, il pointe le poke check. Au doigt, trois façons, à choisir ici ou à l\'avant-match : à deux doigts (le pouce gauche patine, le droit touche pour passer, pousse pour tirer, recule puis pousse pour frapper), à une main (le doigt posé patine, lever le doigt tire, passe ou met en échec) ou aux boutons. Avec la rondelle, change de direction : la lame part de ce côté avant ton corps, et un aller-retour vif de la direction feinte le gardien. Y ou E change de joueur ; avec la rondelle, c\'est la feinte (le bâton dit de quel côté) ; la rondelle dans tes patins, tu la pousses du patin (au neutre, sur ta lame ; le bâton poussé, vers un coéquipier) ; à l\'arrêt de jeu, le trio suivant. Lent, un adversaire collé, tu protèges la rondelle de toi-même : tourne-lui le dos. Fatigué, patine jusqu\'à la porte de ton banc : le plus reposé saute sur la glace. LB, LT ou Q patine à reculons. Start, Échap ou ॥ : la pause ; LB et RB y tournent les onglets. A passe la reprise d\'un but.';
function surLaPause(ev) {
  const t = ev.target.closest('[data-onglet]');
  if (t) { if (ficheMatch) toucherUneFiche({ dataset: {} }, feuille()); montrerLOnglet(t.dataset.onglet); return; }
  const b = ev.target.closest('[data-pause]');
  if (!b) return;
  const quoi = b.dataset.pause;
  if (quoi === 'fiche' || quoi === 'fiche-fermer') { toucherUneFiche(b, feuille()); return; }
  if (quoi === 'reprendre') basculerPause();
  else if (quoi === 'quitter') fermerSurGlace();
  else if (quoi === 'mains') { choix.mains = MAINS[(MAINS.indexOf(choix.mains) + 1) % MAINS.length]; droit = null; second = null; ecrire(choix); remplirLaPause(); }
  else if (quoi === 'rythme') { const o = Object.keys(RYTHMES); choix.rythme = o[(o.indexOf(choix.rythme) + 1) % o.length]; ecrire(choix); remplirLaPause(); }
  else if (quoi === 'placer') placerLesBoutons();
  else if (quoi==='motif' && nouveau) {
    const club=couleurs[b.dataset.eq], liste=Object.keys(motifs);
    club.motif=liste[(liste.indexOf(club.motif)+1)%liste.length];
    club.uniforme=chandail(club);
    choix.motifs[cleTenue(club)]=club.motif;
    ecrire(choix);
    apercuTenue(b);
  }
  else if (quoi === 'essayer') direLEssai(b);
  else if (quoi === 'vibration') { choix.vibration = !choix.vibration; ecrire(choix); remplirLaPause(); }
  else if (quoi === 'encadres') { choix.encadres = !choix.encadres; ecrire(choix); remplirLaPause(); }
  else if (quoi === 'vite') { choix.vite = !choix.vite; ecrire(choix); remplirLaPause(); }
  else if (quoi === 'dessin') {
    const suivant = (dessinChoisi()+1)%3;
    choix.lisse = suivant === 1; choix.nouveau = suivant === 2;
    ecrire(choix); chargerLeDessin().then(() => { if (pause) remplirLaPause(); }); remplirLaPause();
  }
  else if (quoi === 'camera') { const o = camerasOffertes(); choix.camera = o[(o.indexOf(nomDeCamera()) + 1) % o.length]; ecrire(choix); camera(0); remplirLaPause(); }
  else if (quoi === 'haut') { choix.versLeHaut = !choix.versLeHaut; ecrire(choix); camera(0); remplirLaPause(); }
  else if (quoi === 'placement') { voirPlacement = !voirPlacement; remplirLaPause(); }
  else if (quoi === 'regles') { const a = el.querySelector('.sg-pause .sg-regles'); a.hidden = !a.hidden; b.setAttribute('aria-expanded', String(!a.hidden)); }
  else if (quoi === 'vu') { vuJoueurs = b.dataset.v; remplirLaPause(); }
  else if (quoi === 'strategie') {
    const eq = b.dataset.eq, style = etat.equipes[eq].style || {};
    etat.equipes[eq].strategie = b.dataset.v;
    choix[CLE_STRATEGIE[eq]] = b.dataset.v === style.strategie ? null : b.dataset.v;
    ecrire(choix); remplirLaPause();
  } else if (quoi === 'releve') {
    const sort = etat.gardiens.find(g => g.equipe === b.dataset.eq).nom;
    if (changerDeGardien(etat, b.dataset.eq)) flash = { mot: `${nomDe(`G:${b.dataset.eq}`)} remplace ${sort}`, reste: 1.8 };
    remplirLaPause();
  } else if (quoi === 'gardien') {
    const Gd = etat.gardiens.find(g => g.equipe === b.dataset.eq);
    retirerGardien(etat, b.dataset.eq, !Gd.retire);
    flash = { mot: Gd.retire ? `Filet désert, ${noms[b.dataset.eq]}` : `${nomDe(`G:${b.dataset.eq}`) || 'Le gardien'} revient au filet`, reste: 1.6 };
    remplirLaPause();
  }
}
function changerDOnglet(sens) {
  const L = [...feuille().querySelectorAll('[role="tab"]')].map(b => b.dataset.onglet), i = L.indexOf(onglet);
  if (L.length < 2) return;
  montrerLOnglet(L[(i + sens + L.length) % L.length]);
  feuille().querySelector(`[data-onglet="${onglet}"]`).focus({ preventScroll: true });
}
/*
 * LES COMPTES DE L'ÉCRAN (19 déc. 2026) : ce que le moteur ne range pas par période ni par situation, l'écran le compte de
 * ses événements, sans toucher au match — les tirs au but à la fin de chaque période (`tirs`, cumulés), et l'avantage
 * numérique de chaque club, ses occasions (une punition de l'autre) et ses buts (marqués avec plus de punis chez l'autre).
 * Ils se gardent avec le match qui attend (`garderLeMatch`).
 */
let suivi = null;
const nouveauSuivi = () => ({ tirs: [], an: { A: { occ: 0, buts: 0 }, B: { occ: 0, buts: 0 } }, anButs: [], vus: { A: 0, B: 0 } });
/* Le club en avantage numérique à cet instant (plus de punis chez l'autre), ou null. */
function enAvantage(M) {
  const n = eq => M.penalites.filter(p => p.equipe === eq && p.avantage !== 0).length;
  return n('A') > n('B') ? 'B' : n('B') > n('A') ? 'A' : null;
}
function compter(v, avantageAvant) {
  if (!suivi || !etat.match) return;
  if (v.type === 'punition') suivi.an[v.equipe === 'A' ? 'B' : 'A'].occ++;
  else if (v.type === 'but' && v.equipe && avantageAvant === v.equipe) { suivi.an[v.equipe].buts++; (suivi.anButs ||= []).push(etat.match.journal.length - 1); }
  else if (v.type === 'periode') suivi.tirs[v.periode - 1] = { ...etat.match.tirs };
}
function tirsDeLaPeriode(eq, i) {
  const fin = suivi && suivi.tirs[i] ? suivi.tirs[i][eq] : etat.match.tirs[eq];
  const debut = i && suivi && suivi.tirs[i - 1] ? suivi.tirs[i - 1][eq] : 0;
  return suivi && (i === 0 || suivi.tirs[i - 1]) ? fin - debut : '—';
}
/* Les cotes sur 100 de chaque joueur du match (js/cotes-sur-100.js), par id du match (`A:8448208`, js/physique.js) ; le gardien, `G:A` ou `G:B`. */
let cotesDuMatch = {};
/* La fiche d'un joueur du match (`id` : `A:8448208`, ou `G:` et son visage), à la place de la feuille ; « Retour » la referme. */
const ficheDuMatch = id => { const c = cotesDuMatch[id]; return c ? vueDeLaFiche({ nom: c.nom, poste: c.poste, club: noms[c.eq], fiche: c.fiche }, '<button type="button" class="btn go" data-pause="fiche-fermer" data-focus="fiche-fermer">Retour</button>') : ''; };
const nomFiche = (id, nom) => (cotesDuMatch[id] ? `<button type="button" class="sg-nom-fiche" data-pause="fiche" data-id="${esc(id)}" data-focus="f-${esc(id)}">${esc(nom)}</button>` : esc(nom));
let ficheMatch = null, corpsAvantLaFiche = '';
/* La fiche dans la pause ou au sommaire : elle prend la place des onglets ; « Retour » les rend tels qu'ils étaient. */
function toucherUneFiche(b, F) {
  const c = F.querySelector('.mt-corps');
  if (b.dataset.pause === 'fiche') { ficheMatch = b.dataset.id; corpsAvantLaFiche = c.innerHTML; c.innerHTML = ficheDuMatch(ficheMatch); }
  else { const id = ficheMatch; ficheMatch = null; c.innerHTML = corpsAvantLaFiche; const r = id && c.querySelector(`[data-id="${CSS.escape(id)}"]`); if (r) { r.focus({ preventScroll: true }); return; } }
  const f = c.querySelector('[data-focus="fiche-fermer"]');
  if (f) f.focus({ preventScroll: true });
}
async function lireLesCotesDuMatch() {
  await lireLesListes();
  cotesDuMatch = {};
  for (const eq of ['A', 'B']) {
    const { al, tous } = await alignementDuCote(eq);
    placesDe(al).forEach((p, i) => {
      if (!p) return;
      const sorte = sorteDeLaPlace(i), j = lireLeJoueur(p, tous), poste = sorte === 'F' ? ['AG', 'C', 'AD'][i % 3] : sorte;
      cotesDuMatch[sorte === 'G' ? `G:${p.id}` : `${eq}:${p.id}`] = { ...joueurSur100(j, sorte), fiche: ficheDuJoueur(j, sorte), nom: p.n, p, poste: MOT_DU_POSTE[poste], eq };
    });
  }
}

// La jauge montre le moment de l'appui ; l'éclat sur la glace en indique la précision.
const CERCLE_MEJ = { touche: 3.5 };
const ECLAT_MEJ = { duree: 350, ouvre: 4 };   // ms ; de combien de pixels de sprite l'éclat s'ouvre
let eclatMej = null, cercleVu = null, derniereMej = null;   // ces deux-là pour les juges (`mesurerLEcran`) : l'anneau dessiné, ta dernière mise en jeu
function tonEclat(timing, now) {
  const eq = etat.humains[0], t = eq && timing ? timing[eq] : null, part = partDuBonus(t), R = etat.rondelle;
  eclatMej = t!=null ? { t0: now, part, t, x: R.x, y: R.y, point:ecran(R.x,R.y) } : null;
  derniereMej = { n: (derniereMej ? derniereMej.n : 0) + 1, t, part };
}
/* Un anneau au sol, autour de (x, y), de `r` px d'écran sur son grand axe, cerné de sombre : la glace vue de biais l'écrase comme elle. */
function peindreAnneau(x, y, r, couleur, alpha, S) {
  const p = ecran(x, y), bord = grainFin(), ep = S * 0.75;
  ellipseAuPixel(p.x, p.y, r + ep / 2 + bord, (r + ep / 2) * G.cos + bord, COULEURS.contour, { ep: ep + 2 * bord, alpha });
  ellipseAuPixel(p.x, p.y, r + ep / 2, (r + ep / 2) * G.cos, couleur, { ep, alpha });
}
function cercleDeMej(now) {
  const S = echelle(), Mj = etat.mej, R = etat.rondelle;
  cx.setTransform(taille.dpr, 0, 0, taille.dpr, 0, 0);
  cercleVu = null;
  if (Mj && etat.humains.some(eq => Mj.centres[eq])) {
    const eq=etat.humains.find(e=>Mj.centres[e]);
    cercleVu=jauge(cx,ecran(R.x,R.y),taille.w-reserveDroite(),taille.h,Mj.reste,Mj.appuis[eq],'APPUIE DANS LE VERT',sousLeTableau());
  }
  if (eclatMej) {
    const u = (now - eclatMej.t0) / ECLAT_MEJ.duree;
    if (u < 0 || u >= 1) eclatMej = null;
    else if (!Mj) {
      cercleVu=jauge(cx,eclatMej.point,taille.w-reserveDroite(),taille.h,0,eclatMej,null,sousLeTableau());
      if (eclatMej.part>0) peindreAnneau(eclatMej.x, eclatMej.y, S * (CERCLE_MEJ.touche + ECLAT_MEJ.ouvre * u), eclatMej.part >= 1 ? COULEURS.blanc : COULEURS.passe, (1 - u) * (0.4 + 0.6 * eclatMej.part), S);
    }
  }
}
function invites() {
  const ctl = etat && etat.controles[etat.humains[0]];
  const porte = etat && etat.rondelle.porteur && etat.rondelle.porteur === ctl;
  const m = document.body.classList.contains('manette'), id = manettes[etat && etat.humains[0]]?.id;
  const k = (pad, clav) => `<kbd>${m ? nommer(pad, id) : clav}</kbd>`;
  const arret = etat && etat.match && (etat.arret || etat.mej);
  if (etat && etat.match && etat.match.bagarre) return `<span>${k('A', 'Espace')} Frappe ! (martèle)</span>`;
  if (reprise && reprise.attente <= 0) return `<span>${k('A', 'Espace')} Passer</span>`;
  const toi = ctl && !porte && etat.patineurs.find(p => p.id === ctl);
  const leve = toi && etat.match && leveraitLeBaton(etat, toi);
  return `<span>${k('⬤', 'Flèches')} Patiner</span><span>${k('A', 'Espace')} ${porte ? 'Passe' : etat && etat.mej ? 'Dans le vert (le bâton : où)' : 'Changer'}</span><span>${k(porte ? 'X' : 'RB', 'Maj')} ${porte ? 'Tir (tenir)' : leve ? 'Soulever le bâton' : 'Poke check'}</span>${porte ? '' : `<span>${k('B', 'Ctrl')} Échec</span>`}${porte ? `<span>${k('Y', 'E')} Feinte</span>` : arret ? `<span>${k('Y', 'E')} ${trioSuivant()}</span>` : ''}<span>${k('LB', 'Q')} Reculer</span><span>${k('Start', 'Échap')} Pause</span>`;
}
/* À l'arrêt de jeu, ce que Y ferait : le trio suivant (celui qui sauterait sur la glace), et ses jambes. */
function trioSuivant() {
  const eq = etat.humains[0], E = etat.equipes[eq], n = E.lignes.F.length;
  if ((etat.arret || etat.mej)?.fautif === eq) return 'Même ligne';
  let k = E.choix != null ? E.choix : E.enPoste.F;
  for (let i = 0; i < n; i++) { k = (k + 1) % n; if (E.lignes.F[k].length) break; }
  const ids = E.lignes.F[k] || [];
  const j = ids.length ? Math.round(ids.reduce((a, id) => a + etat.patineurs.find(p => p.id === id).jambes, 0) / ids.length) : 0;
  return `Trio ${k + 1} (jambes ${j})`;
}

/* ---------- les entrées ---------- */
const CLAVIER = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', w: 'haut', s: 'bas', a: 'gauche', d: 'droite', ' ': 'passe', j: 'passe', Shift: 'tir', k: 'tir', Control: 'echec', l: 'echec', e: 'changer', i: 'changer', q: 'recul', u: 'recul' };
function surTouche(ev) {
  if (cinema) { if (ev.type === 'keydown' && ['Escape', ' ', 'Enter'].includes(ev.key)) { cinema.reste = 0; ev.preventDefault(); ev.stopImmediatePropagation(); } return; }
  if (ev.key === 'Escape' || pause || enfin) return;   // en pause et au sommaire, les touches vont au menu (`surToucheDuMenu`)
  if (ev.key.toLowerCase() === 'v') { if (ev.type === 'keydown' && !ev.repeat) voirPlacement = !voirPlacement; return; }
  const k = CLAVIER[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
  if (!k) return;
  touche[k] = ev.type === 'keydown';
  ev.preventDefault();
}

/*
 * TROIS FAÇONS DE JOUER AU DOIGT, UN CHOIX DANS LA PAUSE (JP, 17 déc. 2026 : *le one hand joue pas du tout comme un
 * hockey superstars* ; *quitte à avoir dans les paramètres les deux et toggles, pour éviter problèmes de contrôles*).
 *
 * À DEUX DOIGTS (`choix.mains`, le départ au doigt ; JP, 24 déc. 2026 : *mode à deux doigts serait mieux*) : le pouce gauche
 * patine sur sa moitié ; le droit fait les gestes n'importe où sur la sienne, sans bouton dessiné. TOUCHER PASSE où le gauche pointe.
 * La rondelle sur ta lame, le pouce droit est UN BÂTON DE CONTRÔLE (JP, 24 déc. 2026 ; js/glace-doigt.js `bougerLeBaton`) : poussé
 * vers le filet, le poignet, aussitôt (avant le centre, la passe de ce côté) ; reculé, le frappé s'arme, et part quand il pousse ou se
 * lève ; de côté, la rondelle le suit (`mains`), un coup sec feinte. Un frappé lâché trop vite finit son élan avant de partir
 * (`elan`), jamais un poignet. Sans la rondelle : toucher change de joueur, glisser met en échec, garder posé harponne.
 * Toucher et garder posé sont les boutons Passe, Changer et Tir : le moteur n'y voit pas de différence.
 *
 * TENIR LE DEUXIÈME DOIGT, C'EST LE POKE CHECK (JP, 28 déc. 2026 : *tenir deuxième doigt égal poke check*), à deux doigts comme à une main,
 * sans la rondelle : posé `DROIT.tenir` ms, le bâton part ; tant qu'il reste là, il repart chaque fois que la rondelle est à sa portée et
 * que le harpon a reposé. Le doigt peut trembler ou glisser, il harponne encore ; levé, il ne fait plus rien, et la rondelle gagnée non plus.
 *
 * À UNE MAIN : tout l'écran est le bâton, le losange est caché. Le doigt posé
 * patine ; LEVER LE DOIGT AGIT, toujours, à l'image même (`e.vif`). Avec la rondelle : le tir si le bâton pointe le filet,
 * passé le centre, sans allié dans cette direction (à `PASSE.pointe` rad près) ; sinon la passe, à celui que le bâton
 * pointe (ou que le doigt vise, s'il file : js/glace-doigt.js) ou au mieux placé. Le tir part d'autant plus fort que le doigt filait en quittant l'écran (`fort` px/ms : le
 * frappé chargé). Sans la rondelle : le porteur adverse à `pres` m, la mise en échec, droit sur lui ; sinon, ton joueur
 * devient celui qui sera le premier à la rondelle (s'il l'est déjà, rien ne change) ; la passe en route vers toi, c'est le tir sur réception (chez eux) ou
 * le une-deux. À la mise en jeu, lever le doigt la prend quand le curseur est dans le vert.
 *
 * AUX BOUTONS : le bâton patine, le losange fait les gestes ; lever le doigt ne fait rien.
 */
const UNE_MAIN = { fort: 1.2, pres: 5 };
const uneMain = () => !!choix && choix.mains === 'une', deuxDoigts = () => !!choix && choix.mains === 'deux', auxBoutons = () => !uneMain() && !deuxDoigts();
const motDesMains = () => (deuxDoigts() ? 'À deux doigts : à droite, toucher passe, pousser tire, reculer puis pousser frappe' : uneMain() ? 'À une main : lever le doigt agit' : 'Aux boutons');
/*
 * CHAQUE TOUCHER COMPTE (JP, 19 déc. 2026, au téléphone : *les contrôles register pas toujours*). Trois fuites à l'écran,
 * mesurées au navigateur (`essai_glace_doigt`) — et trois au moteur, pour toi seulement (js/physique.js `TAMPON_GESTE`,
 * le tir armé qui suit la passe, la passe qui ne vient plus) :
 *   — un bouton n'était qu'un état « tenu », lu une fois par image : un toucher posé et levé entre deux images (16 ms)
 *     n'existait pas. Un appui est maintenant gardé (`appuis`) jusqu'à ce qu'un pas du moteur l'ait vu ;
 *   — le pouce qui tombe à côté du rond dessiné touchait la glace, que le bâton tenait déjà : perdu. À `PRES_DU_ROND` px
 *     d'un rond, la glace le lui rend ;
 *   — à une main, un deuxième doigt était ignoré pendant que le premier patine : son toucher agit maintenant comme lever
 *     le doigt, vers où le bâton du premier pointe.
 * Et ce que le moteur refuse à cet instant (l'élan qui repose, l'échec la rondelle sur ta lame, un toucher sans rien à faire)
 * se sent : la vibration et le son sourd du refus (`refus`), jamais rien.
 */
const PRES_DU_ROND = 24;
const TOUCHER = { ms: 250, px: 12 };   // un toucher délibéré, à une main : court et presque immobile (lever le doigt après avoir patiné n'en est pas un)
let appuis = {};                       // les boutons touchés qu'aucun pas du moteur n'a encore vus
const pressions = new Map();           // quel doigt tient quel bouton (un pointeur, un rond)
let second = null;                     // à une main, le deuxième doigt posé : { id, trace, poke (il est tenu : le harpon), fait }
let droit = null;                      // à deux doigts, le pouce droit : { id, trace, t0, tenu (il arme), fait (son geste est parti), poke (tenu sans la rondelle : le harpon), baton (la rondelle sur ta lame) }
let elan = null;                       // un frappé lâché avant d'être chargé : { qui, g, t }, il finit son élan (`g` : `ouTirer` ; `t` : l'heure du moteur au lever)
let frappeSenti = false;               // la charge en cours a déjà passé le poignet
function presser(quoi, id, doigte) {
  boutons[quoi] = true; appuis[quoi] = true; pressions.set(id, quoi);
  if (!doigte || !etat) return;
  auDoigt = true;
  const eq = etat.humains[0], ctl = etat.controles[eq];
  // l'échec la rondelle sur ta lame : le rond est vide, et le toucher se sent refusé
  vibrer(eq, quoi === 'echec' && ctl && etat.rondelle.porteur === ctl && !(etat.match && (etat.arret || etat.mej)) ? 'refus' : 'bouton');
}
function relacherLeBouton(id) {
  const q = pressions.get(id);
  if (!q) return false;
  pressions.delete(id);
  boutons[q] = [...pressions.values()].includes(q);
  return true;
}
/* Le rond dessiné le plus près du doigt, à `PRES_DU_ROND` px de son bord au plus (aux boutons). */
function rondProche(x, y) {
  let mieux = null, dm = Infinity;
  for (const b of el.querySelectorAll('.sg-doigt:not([hidden]) [data-doigt]')) {
    const r = b.getBoundingClientRect();
    if (!r.width) continue;
    const d = Math.hypot(x - (r.x + r.width / 2), y - (r.y + r.height / 2)) - r.width / 2;
    if (d < dm) { dm = d; mieux = b.dataset.doigt; }
  }
  return dm <= PRES_DU_ROND ? mieux : null;
}
/* À une main, ce que fait un doigt qui se lève : `d` porte le bâton (`x0`, `y0`, `x`, `y`) et la trace du doigt levé. `prevu` : ce qu'il ferait, sans rien sentir. */
function gesteAuLever(d, fin, prevu = false) {
  const eq = etat && etat.humains[0], ctl = etat && etat.controles[eq], moi = ctl && etat.patineurs.find(q => q.id === ctl);
  if (!moi || pause) return null;
  // À la mise en jeu, lever le doigt (ou toucher l'écran) prend la rondelle quand le curseur est dans le vert.
  if (etat.mej) return { passe: true, g: null };
  if (etat.match && etat.arret) return null;
  const R = etat.rondelle, a = etat.equipes[eq].attaque;
  // où pointait le bâton en quittant l'écran (posé sans glisser : nulle part), et à quelle vitesse filait le doigt
  const vise = viser(d, d.trace, fin), g = vise ? versGlace(vise.x, vise.y) : null;
  if (R.porteur === ctl) {
    const lm = lame(moi), ang = g ? Math.atan2(g.y, g.x) : 0;
    const allie = !!g && etat.patineurs.some(q => q.surGlace && q.equipe === eq && q.id !== ctl && q.auSol <= 0 && Math.abs(plier(Math.atan2(q.y - lm.y, q.x - lm.x) - ang)) <= PASSE.pointe);
    return g && g.x * a > 0.3 && moi.x * a > 0 && !allie ? { tir: true, force: Math.min(1, courseDuDoigt(d.trace, fin).vitesse / UNE_MAIN.fort), g } : { passe: true, g };
  }
  const p = R.porteur ? etat.patineurs.find(q => q.id === R.porteur) : null, dp = p ? Math.hypot(p.x - moi.x, p.y - moi.y) : 0;
  // la passe roule vers celui que tu tiens (`recoitUnePasse`) : chez eux, le tir sur réception ; ailleurs, elle repart aussitôt (le une-deux)
  if (recoitUnePasse(etat, moi)) return moi.x * a > BLEUE ? { tir: true, force: 1, g } : { passe: true, g };
  // tout près, le bâton à portée : le doigt levé prend la rondelle ; un coup de doigt frappe toujours
  if (p && p.equipe !== eq && !courseDuDoigt(d.trace, fin).vers && batonPorterait(etat, moi)) return { tir: true, baton: true, force: 0, g: null };
  if (p && p.equipe !== eq && dp < UNE_MAIN.pres) return { echec: true, g: { x: (p.x - moi.x) / (dp || 1), y: (p.y - moi.y) / (dp || 1) } };
  if (prevu) return null;
  // déjà celui qui y sera le premier : le pouce qui se replace ne te donne pas un moins bien placé (17 fois sur 27 avant) ;
  // un toucher voulu (court, presque immobile) qui n'a rien à faire se sent refusé
  if (premiersArrives(etat, eq)[0] === ctl) {
    const t0 = d.trace[0];
    if (fin.t - t0.t < TOUCHER.ms && Math.hypot(fin.x - t0.x, fin.y - t0.y) < TOUCHER.px) vibrer(eq, 'refus');
    return null;
  }
  return { changer: true, g: null };
}
/* À une main, le deuxième doigt glissé en travers de ta course, la rondelle sur ta lame : la feinte de ce côté (js/glace-doigt.js). */
function feinteAuDoigt(trace) {
  const eq = etat && etat.humains[0], ctl = etat && etat.controles[eq], moi = ctl && etat.patineurs.find(q => q.id === ctl);
  if (!moi || pause || !uneMain() || etat.rondelle.porteur !== ctl || (etat.match && (etat.arret || etat.mej))) return null;
  const a = ecran(moi.x, moi.y), b = ecran(moi.x + Math.cos(moi.cap), moi.y + Math.sin(moi.cap)), n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const f = feinteDuDoigt(trace, { x: (b.x - a.x) / n, y: (b.y - a.y) / n });
  return f && { changer: true, g: versGlace(f.x, f.y) };
}
const DROIT_APPRIS = 6;
let gestesDroits = 0;
/* À deux doigts, le pouce droit se pose : à la mise en jeu et aux coups, il agit à l'instant même. */
function poserLeDroit(id, p) {
  gestesDroits++;
  const presse = !!(etat && !pause && (etat.mej || (etat.match && etat.match.bagarre)));
  if (presse) appuis.passe = true;
  droit = { id, trace: [p], t0: p.t, tenu: false, fait: presse };
}
/* Le bouton Tir tenu, tant que le pouce est posé : le frappé s'arme, ou le harpon sans la rondelle. */
function armerLeDroit() { droit.tenu = true; vibrer(etat.humains[0], 'bouton'); }
/*
 * TENU OU GLISSÉ, C'EST L'HEURE DU DOIGT QUI LE DIT, pas celle de l'image : le téléphone qui gèle un instant livre le doigt posé et sa
 * glissade d'un coup, et tenir partait en mise en échec ; à l'inverse, une glissade ou un toucher court livrés en retard ne faisaient qu'un harpon (au CI, 29 déc. 2026).
 */
const sansPasse = () => { const moi = etat && etat.patineurs.find(q => q.id === etat.controles[etat.humains[0]]); return !!moi && !recoitUnePasse(etat, moi); };
const tenuAvantDeGlisser = ev => droit.tient || (!droit.baton && !droit.tenu && ev.timeStamp - droit.t0 >= DROIT.tenir && !!glissade(droit.trace) && sansPasse());
const avantDeTenir = ev => ev.timeStamp - droit.t0 < DROIT.tenir;
/* Le deuxième doigt `d` est tenu sans la rondelle : il harponne. Vrai tant que c'est lui qui tient le bâton. */
function tenirLeHarpon(d) {
  const eq = etat.humains[0], moi = etat.patineurs.find(q => q.id === etat.controles[eq]);
  // armé pour une passe qui ne vient plus : il redevient le bâton, sinon la rondelle gagnée plus tard partait au lever (29 déc. 2026)
  if (moi && d.tenu && d.passe && !toiLePorteur() && !recoitUnePasse(etat, moi)) { d.tenu = d.passe = false; d.poke = true; }
  if (!moi || d.fait || d.tenu || etat.arret || etat.mej || (etat.match && etat.match.bagarre)) return false;
  if (toiLePorteur()) { if (d.poke) d.fait = true; d.passe = false; return false; }   // la rondelle gagnée : ce doigt a fini, il ne tire ni ne passe
  if (recoitUnePasse(etat, moi)) { if (d === droit) { d.poke = false; d.passe = true; } return !!d.poke; }   // une passe s'en vient : le pouce droit tenu arme le tir sur réception
  const debut = !d.poke;
  if (debut) {
    if (performance.now() - (d.t0 ?? d.trace[0].t) < DROIT.tenir || (glissade(d.trace) && !d.tient)) return false;
    d.poke = true; vibrer(eq, 'bouton');
  }
  const p = etat.rondelle.porteur && etat.patineurs.find(q => q.id === etat.rondelle.porteur);
  if ((debut && !(p && p.equipe === eq)) || (!moi.tenaitTir && batonPorterait(etat, moi))) appuis.tir = true;
  return true;
}
/* Vers où le doigt tenu pointe le bâton (`GARDE`, js/physique.js), sur la glace ; pas glissé, { 0, 0 } : le bâton suit la rondelle. */
function gardeAuDoigt(d) { const a = d.trace[0], b = d.trace[d.trace.length - 1], x = b.x - a.x, y = b.y - a.y, m = Math.hypot(x, y); return m < DROIT.glisse / 2 ? { x: 0, y: 0 } : versGlace(x / m, y / m); }
/* La rondelle est-elle sur la lame du joueur que tu diriges ? Lui, ou null. */
function toiLePorteur(eq = etat && etat.humains[0]) { const ctl = etat && etat.controles[eq]; return ctl && etat.rondelle.porteur === ctl ? etat.patineurs.find(q => q.id === ctl) : null; }
/* L'axe du bâton de contrôle, vu de `moi`, à l'écran. */
function axeDuDroit(moi) {
  const a = ecran(moi.x, moi.y), s = etat.equipes[moi.equipe].attaque, vers = (x, y) => { const b = ecran(x, y), n = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: (b.x - a.x) / n, y: (b.y - a.y) / n }; };
  return axeDuBaton(vers(moi.x + s, moi.y), vers(s * LIGNE_BUT, 0));
}
/* Le pouce droit suit la rondelle : elle arrive sur ta lame, il devient le bâton, d'où il est rendu ; elle part, il redevient un doigt. */
function batonDuDroit() {
  const toi = toiLePorteur(), p = droit.trace[droit.trace.length - 1];
  if (!toi) { if (droit.baton) { droit.baton = null; droit.trace = [p]; droit.t0 = performance.now(); } }
  else if (!droit.baton) { droit.baton = poserLeBaton(p, axeDuDroit(toi)); droit.baton.arme = droit.tenu; droit.baton.mene = droit.trace.length > 1 && !!glissade(droit.trace); droit.trace = [p]; }
  return droit.baton;
}
/* Le frappé est lâché : chargé, il part ; sinon il finit son élan d'abord. */
function lacherLeFrappe(v) { const toi = toiLePorteur(), g = toi && ouTirer(toi, v); if (toi && partFrappee(toi) > 0) relachement = g; else if (toi) elan = { qui: toi.id, g, t: etat.t }; }
/* Un frappé lâché avant d'être chargé finit son élan : 'pret', il part ; 'perdu', il ne partira pas ; null, il charge encore. */
function finirLElan(eq, x) {
  const toi = toiLePorteur(eq);
  if (!toi || toi.id !== x.qui || etat.arret) return 'perdu';
  if (partFrappee(toi) > 0) return 'pret';
  // LE TIR ÉTEINT (`sansLesTenus`, js/physique.js) : ton joueur a changé pendant que le pouce armait, rien ne se charge. L'élan attendait
  // une charge qui ne venait pas et tenait le tir pour toujours : ce porteur ne tirait plus (29 déc. 2026). Lâché, et ça se sent.
  if (etat.t > x.t && toi.charge <= 0) { vibrer(eq, 'refus'); return 'perdu'; }
  return null;
}
/*
 * LE BÂTON DROIT DE LA MANETTE (js/glace-manette.js) : les gestes du pouce droit, pour chaque joueur. Rend `tir` (le frappé s'arme),
 * `geste` (gardé jusqu'à ce qu'un pas du moteur l'ait vu), `mains` (où il mène la rondelle) et `vise` (RB ou X tenu : où il pointe
 * le poke check). Un bouton de tir ou de poke check tenu garde le bâton pour lui.
 */
function menerLaManette(eq, p, bouton) {
  const d = pads[eq] ||= droitNeuf(true), q = course(p.axes[2] || 0, p.axes[3] || 0), moi = etat.patineurs.find(s => s.id === etat.controles[eq]);
  if (!moi || etat.arret || etat.mej || (etat.match && etat.match.bagarre)) { Object.assign(d, droitNeuf(true)); d.elan = d.geste = null; return {}; }
  if (d.elan) { const quoi = finirLElan(eq, d.elan); if (quoi === 'pret') d.geste = d.elan.g; if (quoi) d.elan = null; }
  const toi = toiLePorteur(eq), axe = axeDuDroit(moi), n = Math.hypot(q.x, q.y);
  if (bouton) { Object.assign(d, droitNeuf(true), { avec: !!toi }); return { vise: !toi && n > 0.3 ? versGlace(q.x / n, q.y / n) : null }; }
  const quoi = bougerLeDroit(d, q, performance.now(), axe, !!toi), v = n > 0.3 ? versGlace(q.x / n, q.y / n) : null;
  if (quoi === 'pousse') d.geste = gesteDroit({ x: q.x / n, y: q.y / n }, eq);
  else if (quoi === 'feinte') d.geste = { changer: true, g: v };
  else if (quoi === 'arme') { d.frappe = true; vibrer(eq, 'bouton'); }
  else if (quoi === 'tir' && d.frappe) { d.frappe = false; const g = ouTirer(toi, v); if (partFrappee(toi) > 0) d.geste = g; else d.elan = { qui: toi.id, g, t: etat.t }; }
  else if (quoi === 'tir') d.geste = toi.x * etat.equipes[eq].attaque > 0 ? { tir: true, ...ouTirer(toi, v) } : { passe: true, g: v };
  if (!d.arme && quoi !== 'tir') d.frappe = false;
  return { tir: d.arme || !!d.elan, geste: d.geste, mains: toi && !d.elan ? mainsDuDroit(d, q, axe) : null };
}
/* Le jeu commence ou reprend : le bouton qui a fermé le menu, encore tenu, ne passe pas la rondelle. */
function taireLesTenus() {
  muets = {}; pads = {};
  for (const [eq, p] of Object.entries(manettes)) muets[eq] = new Set(p.buttons.map((_, i) => i).filter(i => on(p, i)));
}
/* Dans leur zone, le pouce gauche tient le coin, comme la mire le montre (`dessinerLaVisee`) ; plus loin, le tir part où le droit a poussé. */
const ouTirer = (toi, v) => (toi.x * etat.equipes[toi.equipe].attaque > BLEUE || !v ? { suit: true } : { g: v });
/* Le pouce droit a bougé, la rondelle sur ta lame : ce que fait le bâton. */
function menerLeBaton() {
  const b = batonDuDroit(), quoi = bougerLeBaton(b, droit.trace), p = droit.trace[droit.trace.length - 1], eq = etat.humains[0];
  if (quoi === 'arme') { if (!droit.tenu) armerLeDroit(); return; }
  if (!quoi) return;
  const d0 = droit.trace.find(q => p.t - q.t <= DOIGT.fenetre) || droit.trace[0], n = Math.hypot(p.x - d0.x, p.y - d0.y) || 1, v = versGlace((p.x - d0.x) / n, (p.y - d0.y) / n), toi = toiLePorteur();
  if (quoi === 'feinte') { relachement = { changer: true, g: v }; vibrer(eq, 'bouton'); return; }   // le bâton reste en main : il peut feinter de l'autre côté, ou tirer
  if (droit.tenu) lacherLeFrappe(v);
  else relachement = toi.x * etat.equipes[eq].attaque > 0 ? { tir: true, force: 0, ...ouTirer(toi, v) } : { passe: true, g: v };
  droit.fait = true; vibrer(eq, 'bouton');
}
/* Sans la rondelle, le pouce droit a glissé vers `d` (à l'écran, unitaire) : son geste, au moteur ; null, rien à faire. */
function gesteDroit(d, eq = etat && etat.humains[0]) {
  const ctl = etat && etat.controles[eq], moi = ctl && etat.patineurs.find(q => q.id === ctl);
  if (!moi || pause || etat.mej || (etat.match && etat.arret)) return null;
  const R = etat.rondelle, a = etat.equipes[eq].attaque, v = versGlace(d.x, d.y), n = Math.hypot(a * LIGNE_BUT - moi.x, moi.y) || 1;
  if (recoitUnePasse(etat, moi)) return versLeFilet(v, { x: (a * LIGNE_BUT - moi.x) / n, y: -moi.y / n }) && moi.x * a > BLEUE ? { tir: true, force: 1, g: v } : { passe: true, g: v };
  // l'échec : de ce côté, droit sur le porteur s'il y est
  const p = R.porteur && etat.patineurs.find(q => q.id === R.porteur), dp = p && p.equipe !== eq ? Math.hypot(p.x - moi.x, p.y - moi.y) || 1 : Infinity;
  const lui = dp < UNE_MAIN.pres ? { x: (p.x - moi.x) / dp, y: (p.y - moi.y) / dp } : null;
  return lui && lui.x * v.x + lui.y * v.y > 0.5 ? { echec: true, g: lui } : { echec: true, g: v };
}
/* Le pouce droit se lève : un toucher court passe, ou change de joueur ; armé, le frappé part. */
function leverLeDroit(ev) {
  const d = droit, court = avantDeTenir(ev); droit = null;
  if (!etat || pause || d.fait || (d.poke && !court)) return;
  if (d.tenu) { if (d.baton) lacherLeFrappe(null); return; }
  // un bâton qui a mené la rondelle, ou un pouce resté là longtemps, se lève sans la donner
  if (d.baton && (d.baton.mene || performance.now() - d.t0 > MANCHE.tape)) return;
  const porte = etat.rondelle.porteur === etat.controles[etat.humains[0]], moi = etat.patineurs.find(q => q.id === etat.controles[etat.humains[0]]);
  if (porte || (moi && recoitUnePasse(etat, moi))) appuis.passe = true; else appuis.changer = true;
}
/* Le bâton du doigt : la moitié gauche de l'écran ; là où le doigt se pose, c'est le centre. */
function brancherDoigt() {
  const point = ev => ({ t: ev.timeStamp, x: ev.clientX, y: ev.clientY });
  canvas.addEventListener('pointerdown', ev => {
    if (reprise && reprise.attente <= 0) return;
    if (ev.pointerType === 'mouse') return;
    auDoigt = true;
    if (deuxDoigts() && !droit && (doigt || ev.clientX > taille.w / 2)) { poserLeDroit(ev.pointerId, point(ev)); return; }
    if (auxBoutons()) { const q = rondProche(ev.clientX, ev.clientY); if (q) { presser(q, ev.pointerId, true); return; } }
    if (doigt) { if (uneMain() && !second) second = { id: ev.pointerId, trace: [point(ev)] }; return; }
    doigt = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, trace: [point(ev)] };
    try { canvas.setPointerCapture(ev.pointerId); } catch { /* un pointeur déjà levé */ }
  });
  canvas.addEventListener('pointermove', ev => {
    const d = doigt && ev.pointerId === doigt.id ? doigt : droit && ev.pointerId === droit.id ? droit : second && ev.pointerId === second.id ? second : null;
    if (!d) return;
    if (d === doigt) { doigt.x = ev.clientX; doigt.y = ev.clientY; suivreLePouce(doigt); }
    d.trace.push(point(ev)); if (d.trace.length > 12) d.trace.splice(d === doigt ? 0 : 1, 1);   // le deuxième et le droit gardent d'où il est parti
    if (d === droit && !droit.fait && !(droit.poke && !avantDeTenir(ev)) && !(etat && etat.match && etat.arret)) {
      if (toiLePorteur()) { if (!droit.poke) menerLeBaton(); }
      else if (tenuAvantDeGlisser(ev)) droit.tient = true;
      else if (etat) { batonDuDroit(); const v = glissade(droit.trace), f = v && gesteDroit(v); if (f) { relachement = f; droit.fait = true; vibrer(etat.humains[0], 'bouton'); } }
    }
    if (d === second && !second.fait && !second.poke) { const f = feinteAuDoigt(second.trace); if (f) { relachement = f; second.fait = true; } }
  });
  canvas.addEventListener('pointerup', ev => {
    if (relacherLeBouton(ev.pointerId)) return;
    if (droit && ev.pointerId === droit.id) { leverLeDroit(ev); return; }
    if (second && ev.pointerId === second.id) {
      // le deuxième doigt : son toucher agit vers où le bâton du premier pointe ; le premier patine encore
      if (uneMain() && doigt && !second.fait && !second.poke) relachement = gesteAuLever({ x0: doigt.x0, y0: doigt.y0, x: doigt.x, y: doigt.y, trace: second.trace }, point(ev));
      second = null;
      return;
    }
    if (!doigt || ev.pointerId !== doigt.id) return;
    if (uneMain()) relachement = gesteAuLever(doigt, point(ev));
    doigt = null;
  });
  // un doigt que le système reprend (un geste du téléphone) ne joue rien
  canvas.addEventListener('pointercancel', ev => {
    relacherLeBouton(ev.pointerId);
    if (droit && ev.pointerId === droit.id) droit = null;
    if (second && ev.pointerId === second.id) second = null;
    if (doigt && ev.pointerId === doigt.id) doigt = null;
  });
  for (const b of el.querySelectorAll('[data-doigt]')) {
    const quoi = b.dataset.doigt;
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); presser(quoi, ev.pointerId, ev.pointerType !== 'mouse'); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, ev => relacherLeBouton(ev.pointerId));
  }
}

/* Un vecteur de l'écran vers la glace, selon la vue : le bâton pousse là où on le voit (js/glace-camera.js). */
const versGlace = (sx, sy) => versLaGlace(G, sx, sy);
const on = (p, i) => !!(p && p.buttons[i] && p.buttons[i].pressed);

/*
 * Les entrées de chaque humain, toutes sources confondues : sa manette d'abord si elle pousse, sinon le doigt,
 * sinon le clavier (le doigt et le clavier jouent toujours le premier). À deux joueurs avec une seule manette,
 * elle va au second. Start ouvre la pause ; en pause, la croix et A font le menu.
 */
function entrees() {
  const liste = lesManettes(etat.humains.length);
  manettes = {};
  if (etat.humains.length === 2 && liste.length === 1) manettes.B = liste[0];
  else etat.humains.forEach((eq, i) => { if (liste[i]) manettes[eq] = liste[i]; });
  if (pause || enfin) return {};
  if (!muets) taireLesTenus();
  const out = {};
  for (const eq of etat.humains) {
    const p = manettes[eq];
    let sx = 0, sy = 0, passe = false, tir = false, echec = false, changer = false, recul = false, vif = null, coup = false, vise = null, mains = null, harpon = false;
    if (p) {
      const g0 = course(p.axes[0] || 0, p.axes[1] || 0), M = muets[eq];
      for (const i of M || []) if (!on(p, i)) M.delete(i);
      const la = i => on(p, i) && !(M && M.has(i));
      sx = g0.x; sy = g0.y;
      if (on(p, 12)) sy = -1; if (on(p, 13)) sy = 1; if (on(p, 14)) sx = -1; if (on(p, 15)) sx = 1;
      // LES BOUTONS DES JEUX D'AUJOURD'HUI (JP, 29 déc. 2026, sur carte : « Comme les NHL d'aujourd'hui ») : RT passe (sans la rondelle, il change
      // de joueur, comme A), RB fait le poke check, tenu il garde le bâton sorti ; avec la rondelle, RB ne tire pas
      const moi = etat.patineurs.find(s => s.id === etat.controles[eq]);
      passe = la(0) || la(7); tir = la(2); echec = la(1); changer = la(3); recul = la(4) || la(6);
      harpon = la(5) && !!moi && etat.rondelle.porteur !== moi.id && !recoitUnePasse(etat, moi) && !etat.arret && !etat.mej;
      const d = menerLaManette(eq, p, tir || la(5));
      tir = tir || harpon;
      if (d.tir) tir = true;
      if (d.geste) { tir = tir || !!d.geste.tir; passe = passe || !!d.geste.passe; echec = echec || !!d.geste.echec; changer = changer || !!d.geste.changer; vif = { force: 0, ...d.geste }; }
      vise = d.vise; mains = d.mains;
      if (eq === etat.humains[0] && (sx || sy || passe || tir || echec || changer || recul || vif || mains)) auDoigt = false;   // la manette joue : c'est elle qui vibre
    }
    if (eq === etat.humains[0]) {
      if (!sx && !sy && doigt) {
        const dx = (doigt.x - doigt.x0) / DOIGT.rayon, dy = (doigt.y - doigt.y0) / DOIGT.rayon;
        const m = Math.hypot(dx, dy);
        if (m > 0.1) { sx = dx / Math.max(1, m); sy = dy / Math.max(1, m); }
      }
      if (!sx && !sy) { sx = (touche.droite ? 1 : 0) - (touche.gauche ? 1 : 0); sy = (touche.bas ? 1 : 0) - (touche.haut ? 1 : 0); }
      const poke = coup = droit ? tenirLeHarpon(droit) : second && uneMain() && tenirLeHarpon(second);
      if (droit && !poke && !droit.fait && !etat.arret && !batonDuDroit() && !droit.tenu && performance.now() - droit.t0 >= DROIT.tenir) armerLeDroit();
      // la charge passe du poignet au frappé : le vibreur le dit, même le pouce déjà levé
      if (deuxDoigts()) {
        const toi = toiLePorteur(), pleine = !!toi && partFrappee(toi) > 0;
        if (pleine && !frappeSenti) { vibrer(eq, 'frappe'); if (!choix.frappeVu) { choix.frappeVu = true; ecrire(choix); } }
        frappeSenti = pleine;
      }
      if (elan) {
        const quoi = finirLElan(eq, elan);
        if (quoi === 'pret') relachement = elan.g;
        if (quoi) elan = null;
      }
      // un bouton touché compte jusqu'à ce qu'un pas du moteur l'ait vu (`appuis`), même levé avant l'image
      passe = passe || touche.passe || boutons.passe || !!appuis.passe; tir = tir || touche.tir || boutons.tir || !!appuis.tir || !!(droit && droit.tenu && !droit.fait) || !!elan; echec = echec || touche.echec || boutons.echec || !!appuis.echec;
      changer = changer || touche.changer || boutons.changer || !!appuis.changer; recul = recul || touche.recul;
      // le coup de doigt : le geste part au premier pas du moteur (la boucle l'efface alors)
      if (relachement) {
        tir = tir || !!relachement.tir; passe = passe || !!relachement.passe; echec = echec || !!relachement.echec; changer = changer || !!relachement.changer;
        vif = { vif: true, force: relachement.force || 0, g: relachement.g, suit: relachement.suit, echec: relachement.echec };
      }
    }
    const m = Math.hypot(sx, sy);
    if (m > 1) { sx /= m; sy /= m; }
    let g = vif && vif.g ? vif.g : vif && !vif.suit ? { x: 0, y: 0 } : versGlace(sx, sy);   // le geste à une main vise sur la glace, pas à l'écran
    if (m > 0.1) batons[eq] = g;
    penches[eq] = m > 0.1 ? versGlace(sx, sy) : null;
    const ctl = etat.controles[eq];
    if (!ctl) continue;
    // LA CHARGE À UNE MAIN : le doigt levé, le bâton au neutre ne pousse pas, et elle partait en roue libre (18 déc. 2026). Elle file là où
    // était le porteur au lever ; elle ne le suit plus (JP, 25 déc. 2026 : *mise en échec plus difficiles à faire*). Le doigt reposé reprend la main.
    if (eq === etat.humains[0] && vif && vif.echec) fonce = vif.g;
    if (eq === etat.humains[0] && fonce && !vif) {
      const moi = etat.patineurs.find(p => p.id === ctl);
      if (m > 0.1 || !moi || moi.elan <= 0) fonce = null; else g = fonce;
    }
    const porte = etat.rondelle.porteur === ctl;
    // B : la mise en échec, sans la rondelle. Y : changer de joueur ; avec la
    // rondelle, la feinte ; à l'arrêt de jeu, le trio suivant.
    const arret = !!(etat.match && (etat.arret || etat.mej));
    const sC = etat.patineurs.find(p => p.id === ctl), pied = !!(changer && !porte && !arret && sC && dansLesPatins(etat, sC));
    out[ctl] = { x: g.x, y: g.y, passe, tir, echec: echec && !porte, changer: changer && !porte && !arret && !pied, feinte: changer && porte, ligne: changer && arret, recul, pied, harpon: harpon || (eq === etat.humains[0] && !!coup), garde: eq === etat.humains[0] && coup ? gardeAuDoigt(droit || second) : vise, vif: !!vif, force: vif ? vif.force : 0, dose: true };
    if (porte && mains) out[ctl].mains = versGlace(mains.x, mains.y);
    if (eq === etat.humains[0] && porte && droit && droit.baton && !droit.tenu && !droit.fait) { const m2 = mainsDuBaton(droit.baton); out[ctl].mains = versGlace(m2.x, m2.y); }
  }
  return out;
}
/*
 * La pause à la manette, comme les menus d'un jeu de la LNH : la croix (ou le bâton) va au voisin, gauche-droite sur les
 * onglets les tourne, LB et RB aussi d'où qu'on soit, A choisit, B reprend.
 */
function menuPause(k) {
  const P = feuille(), ici = P.contains(document.activeElement) ? document.activeElement : null;
  if (k === 'a') { if (ici) ici.click(); }
  else if (k === 'b') { if (!enfin) basculerPause(); }
  else if (k === 'lb' || k === 'rb') changerDOnglet(k === 'lb' ? -1 : 1);
  else if ((k === 'gauche' || k === 'droite') && ici && ici.dataset.onglet) changerDOnglet(k === 'gauche' ? -1 : 1);
  else if (CROIX.includes(k)) voisin(k, P);
}
/*
 * L'HAPTIQUE (JP, 1er nov. : *ajouter haptics*) : ce que tes mains sentent du match. À la manette, le dual-rumble du
 * Gamepad API (le moteur fort pour les coups, le faible pour la rondelle) ; au doigt, le vibreur du téléphone
 * (`navigator.vibrate`, par `vibrer` de js/util.js), des impulsions courtes, plus brèves qu'à la manette. Chaque sensation :
 * [fort, faible, durée à la manette (ms), motif au téléphone (ms)].
 * LES MOTIFS QUI SE SENTENT (JP, 20 déc. 2026 : « Vibration marche pas sur mobile ») : au moins 25 ms par coup (`VIBRE`,
 * js/util.js) ; avant, le piton (6 ms), la prise (8), la passe (10), l'élan (12), le refus (10-40-10) ne faisaient pas bouger
 * le vibreur d'un Android, et le piton coupait le tir qui le suivait.
 */
const HAPTIQUE = {
  prise: [0, 0.25, 35, 25],                 // la rondelle arrive sur ta lame
  passe: [0, 0.3, 40, 28],
  tir: [0.15, 0.6, 70, 40],
  poteau: [0.3, 0.6, 110, [30, 50, 30]],
  frappe: [0.1, 0.4, 45, 33],               // la charge vient de passer du poignet au frappé (à deux doigts)
  arretContre: [0.35, 0.5, 90, 27],         // le gardien a ton tir ; plus court que tes gestes : au téléphone, la plus longue passe, et il mangeait ton élan
  arretPour: [0.5, 0.3, 120, 27],           // ton gardien l'a ; court pour la même raison
  harpon: [0.2, 0.5, 60, 30],               // ton harpon qui sort la rondelle
  echecDonne: [0.45, 0.7, 110, 50],
  echecRecu: [0.9, 0.5, 170, [70, 40, 40]],
  butPour: [1, 0.8, 420, [80, 60, 80, 60, 160]],
  butContre: [0.4, 0.8, 300, 70],
  bouton: [0, 0, 0, 25],                    // un piton du doigt sous ton pouce
  elan: [0.2, 0.3, 40, 31],                 // ton élan de mise en échec part ; 31 et non 30 : les essais le distinguent du harpon réussi
  refus: [0.35, 0.1, 60, [30, 50, 30]],     // ton geste n'est pas permis à cet instant : deux coups courts et sourds, jamais rien
};
// le dernier à avoir joué, le doigt ou la manette : c'est lui qui vibre. Une manette seulement présente dans `getGamepads()`
// (un appareil Bluetooth, un capteur qu'Android y range) faisait taire le téléphone pour de bon (JP, 22 déc. 2026).
let auDoigt = false;
function vibrer(eq, quoi) {
  if (!choix || !choix.vibration || !eq || !HAPTIQUE[quoi]) return;
  const [fort, faible, duree, motif] = HAPTIQUE[quoi];
  const p = auDoigt && etat && eq === etat.humains[0] ? null : manettes[eq];
  const v = p && p.vibrationActuator;
  if (v && typeof v.playEffect === 'function' && duree) {
    try { v.playEffect('dual-rumble', { startDelay: 0, duration: duree, strongMagnitude: fort, weakMagnitude: faible }).catch(() => {}); } catch { /* une manette sans moteur */ }
    return;
  }
  // Au doigt, c'est le premier humain qui tient le téléphone.
  if (!p && auDoigt && etat && eq === etat.humains[0]) vibrerLeTelephone(motif);
}
// ton joueur : celui que tu tiens, ou que tu tenais au début de l'image — un coéquipier qui prend le rebond de ton tir dans la même
// image devient ton joueur, et la vibration de ton tir se perdait (le raté « pendant qu'une passe arrivait » de `essai_glace_doigt`)
let tenusAvant = [];
const tonJoueur = id => !!etat && (Object.values(etat.controles).includes(id) || tenusAvant.includes(id));
const equipeDe = id => { const s = etat.patineurs.find(p => p.id === id); return s ? s.equipe : null; };

/* ---------- la boucle ---------- */
/* CE QUI NE BOUGE PAS NE SE REPEINT PAS (JP, 29 déc. 2026 : *moins de ressources de puissance*) : la pause repeignait la glace à pleine cadence
   sous un voile flou, et coûtait autant que le match. La pause se repeint quatre fois par seconde (un réglage change ce qu'on voit derrière) ;
   un visage devant l'aréna, un entracte, trente. Le jeu, 60 sur un écran à 120 Hz, « 120 au choix » dans la pause (JP, le même jour, sur
   carte) : un rappel sur deux. Un écran plus lent que `vif` ms garde sa cadence : à 90 Hz, un sur deux ferait 45. */
/* LE COUP DU TIR (JP, 29 déc. 2026 : *c'est le gameplay et les menus*) : l'arrêt, le poteau et le but arrêtent l'image une fraction de seconde (s) et
   poussent l'écran dans la direction du tir ; `doux`, `fort` : la vitesse d'un tir (m/s) qui ne pousse rien, et celle qui pousse tout. */
const COUP = { arret: 0.055, poteau: 0.05, but: 0.085, doux: 14, fort: 28, bras: 260, fond: 140 };
let envol = { force: 0 };   // le dernier tir : sa force, sa direction à l'écran
let auFond = null;   // la rondelle du but, qui finit sa course au fond du filet : { cote, t0 }
const CADENCE = { pause: 250, carte: 1000 / 30, jeu: 1000 / 60, vif: 9.5 };
let peinte = 0, rappel = { t: 0, ecart: 1000 / 60 };
function boucle(now) {
  if (!el || !etat) return;
  if (now > rappel.t) rappel = { t: now, ecart: rappel.ecart + (Math.min(50, now - rappel.t) - rappel.ecart) * 0.1 };
  if (!choix?.vite && rappel.ecart < CADENCE.vif && now - dernier < CADENCE.jeu - 4) { raf = requestAnimationFrame(boucle); return; }
  if ((rideau && rideau !== 'alignements' || reprise?.carte != null) && now - dernier < CADENCE.carte - 4) { raf = requestAnimationFrame(boucle); return; }
  const dt = Math.min(0.1, (now - dernier) / 1000);
  dernier = now;
  // LA LEÇON QUI FINIT (`suivreLaLeconDuJeu`) : au début d'une image, avant que le jeu ne coure
  if (lecon && lecon.sortie) { sortirDeLaLecon(); return; }
  const e = entrees();
  if (!el || !etat) return;
  // LA REPRISE et LE RIDEAU : le match attend ; A, X, Start ou le bouton passent (au rideau, le doigt aussi).
  if ((reprise && reprise.attente <= 0) || rideau) {
    const p = passer();
    if (rideau && p !== 'tout') changerDePlan(p, dt);
    else if (p) { if (rideau) fermerRideau(); else finDeReprise(true); muets = null; }
    if ((reprise && reprise.attente <= 0) || rideau) {
      if (rideau) peindreLeRideau(dt, now); else if (reprise.carte != null) montrerLaCarte(dt, now); else rejouer(dt, now);
      relachement = null;
      hud(); encadrer(0); mesurerLEcran();
      raf = requestAnimationFrame(boucle);
      return;
    }
  } else if (fete) menerLaFete(); else passer();
  if (pause && now - peinte < CADENCE.pause) { raf = requestAnimationFrame(boucle); return; }
  peinte = now;
  // L'ARRÊT SUR IMAGE d'une mise en échec qui renverse (le hit stop) : quelques images où rien ne bouge.
  if (gel > 0) gel -= dt;
  // Le coup de doigt attend un pas du moteur : à 120 Hz, une image sur quatre n'en fait aucun, et le geste s'y perdait
  // (comme pendant l'arrêt sur image) ; en pause, il ne vaut plus.
  const tAvant = etat.t;
  if (etat.mej) centresVus = Object.values(etat.mej.centres);   // qui a pris la mise en jeu : l'événement arrive une fois qu'elle est tombée
  tenusAvant = Object.values(etat.controles).filter(Boolean);
  const avantageAvant = etat.match ? enAvantage(etat.match) : null;   // le but en avantage numérique se lit avant le pas qui finit la punition
  const ev = pause || gel > 0 ? [] : avancerPasAPas(e, dt * RYTHMES[choix?.rythme || 'pose'].vitesse);
  if (lecon && lecon.L && !pause) suivreLaLeconDuJeu(ev, now);
  if (pause || etat.t !== tAvant) { relachement = null; appuis = {}; for (const d of Object.values(pads)) d.geste = null; }
  if (!pause && etat.match && !fete) {
    rondelleEnMain = menerLesOfficiels(officiels, etat, corpsDeGlace(etat), dt);
  }
  if (reprise && reprise.attente > 0 && !pause) {
    reprise.attente -= dt;
    if (!reprise.balaye && reprise.attente <= BALAI.couvre) { reprise.balaye = true; balayer(reprise.eq); }
    if (reprise.attente <= 0) commencerReprise();
  }
  prisesDeLImage = ev.filter(v => v.type === 'prise').map(v => ({ id: v.qui, passe: !!v.passe }));
  for (const v of ev) {
    sonner(v);
    animer(v, now);
    compter(v, avantageAvant);
    if (suivi && etat.match) noterLeTir(suivi, etat, v, images);
    if (v.type === 'tir') { tireur = v.qui; envol = { force: clampN((v.v - COUP.doux) / (COUP.fort - COUP.doux), 0, 1), ...versLEcran(etat.rondelle.vx, etat.rondelle.vy) }; }
    const geste = etat.match && !lecon && gesteARevoir(v, { t: etat.t, nom: nomDe, gardien: eq => etat.gardiens.find(g => g.equipe === eq), tireur });
    if (geste) gestes.push(geste);
    if (v.type === 'but') nomsAMontrer.clear();   // au but, plus un nom sur la glace
    if (v.type === 'but') {
      gel = COUP.but; secousse = { t0: now, dur: 450, amp: 5, ...envol }; for (const eq of etat.humains) vibrer(eq, eq === v.equipe ? 'butPour' : 'butContre');
      // La reprise, sauf pour un tir de barrage ou de punition ; le but gagnant en prolongation l'a aussi (JP, 24 déc. 2026), avant le sommaire.
      const j = etat.match && etat.match.journal[etat.match.journal.length - 1];
      if (j && !j.fusillade && !j.punition && !lecon) { reprise = { attente: REPRISE.attente, t: 0, de: etat.t - REPRISE.duree + BALAI.couvre * REPRISE.vitesse, fin: etat.t, vitesse: REPRISE.vitesse, sujet: null, images: null, carte: null, eq: j.equipe, but: j, titre: j.qui ? nomDe(j.qui) : 'Le but', dit: duTir(j) }; preparerLesAngles(reprise); }
      if (j?.qui) demanderLesFaces({ ids: [j.qui] });
      casquettes = j && tourDuChapeau(etat.match.journal, etat.match.journal.length - 1, locaux) ? { t0: etat.t, l: lancerLesCasquettes(j.t, etat.equipes[j.equipe].attaque) } : null;
    }
    else if (v.type === 'poteau') { gel = COUP.poteau; secousse = { t0: now, dur: 200, amp: 4, ...envol }; const d = etat.rondelle.dernier; if (d && tonJoueur(d.id)) vibrer(d.equipe, 'poteau'); }
    else if (v.type === 'arret') {   // L'ARRÊT : plus le tir est dur, plus il se sent ; avant, rien ne bougeait ni ne vibrait
      gel = COUP.arret * envol.force; secousse = { t0: now, dur: 170, amp: 1 + 3 * envol.force, ...envol };
      if (tireur && tonJoueur(tireur)) vibrer(equipeDe(tireur), 'arretContre'); else if (etat.humains.includes(v.equipe)) vibrer(v.equipe, 'arretPour');
    }
    else if (v.type === 'horsjeu') flash = { mot: 'Hors-jeu', reste: 1.2 };
    else if (v.type === 'degagement') {
      const suite = !etat.arret?.fautif ? '' : etat.humains.includes(v.equipe) ? ' · même ligne' : ' · vise un cercle';
      flash = { mot: 'Dégagement refusé' + suite, reste: MATCH.pauses.degagement };
    }
    else if (v.type === 'butRefuse') { flash = { mot: `But refusé · ${nomDe(v.qui)} ${v.genre === 'poussée du patin' ? 'l\'a poussée du patin' : 'a gêné le gardien'}`, reste: 2.6 }; secousse = { t0: now, dur: 200, amp: 2 }; }
    else if (v.type === 'vitre') {
      flash = { mot: 'Par-dessus la vitre', reste: 1.2 };
      sortieR={...v.vol,arret:etat.arret,t0:now};
    }
    else if (v.type === 'punition') flash = { mot: `${nomDe(v.qui)} · ${v.genre} · 2 min${v.attente ? ' à retardement' : ''}`, reste: 2.2 };
    else if (v.type === 'passif') { if (flash.reste <= 0) flash = { mot: `${v.nom} · ${nomDe(v.qui)}`, reste: 2 }; }
    else if (v.type === 'leve' && v.ok && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'harpon');
    else if (v.type === 'bloc' && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'echecRecu');
    else if (v.type === 'rudesse') secousse = { t0: now, dur: 120, amp: 2 };
    else if (v.type === 'gants') { secousse = { t0: now, dur: 250, amp: 3 }; for (const eq of etat.humains) vibrer(eq, 'echecRecu'); }
    else if (v.type === 'coup') { secousse = { t0: now, dur: 90, amp: 2 }; if (tonJoueur(v.qui)) vibrer(v.equipe, 'echecDonne'); }
    else if (v.type === 'bagarre') flash = { mot: `${v.gagnant ? `${nomDe(v[v.gagnant])} gagne la bagarre` : 'Bagarre nulle'} · 5 min chacun`, reste: 2.4 };
    else if (v.type === 'tirpunition') flash = { mot: `Tir de punition, ${nomDe(v.qui)}`, reste: 2.2 };
    else if (v.type === 'botte' && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'prise');
    else if (v.type === 'periode') { flash = { mot: etat.match.prolongation ? (etat.match.series ? 'Prolongation' : 'Prolongation, 3 contre 3') : `Fin de la ${v.periode}${v.periode === 1 ? 're' : 'e'} période`, reste: 2.5 }; if (!etat.match.fini) ouvrirRideau('entracte', v.periode); }
    else if (v.type === 'fusillade') flash = { mot: 'Tirs de barrage', reste: 2 };
    else if (v.type === 'ronde') flash = { mot: v.but ? `Compté, ${noms[v.equipe]}` : `Raté, ${noms[v.equipe]}`, reste: 1.5 };
    else if (v.type === 'mej') tonEclat(v.timing, now);
    else if (v.type === 'tir') { if (tonJoueur(v.qui)) { vibrer(equipeDe(v.qui), 'tir'); if (v.charge >= POIGNET.a) secousse = { t0: now, dur: 180, amp: 1 + 3 * v.charge, ...versLEcran(etat.rondelle.vx, etat.rondelle.vy) }; } }
    else if (v.type === 'echec' && v.fort) { gel = GEL; secousse = coupVers(v.qui, v.sur, now, 260, 7); if (tonJoueur(v.sur)) vibrer(equipeDe(v.sur), 'echecRecu'); if (tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'echecDonne'); }
    else if (v.type === 'echec' && v.voulue) secousse = coupVers(v.qui, v.sur, now, 160, 3);
    else if (v.type === 'prise' && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'prise');
    else if (v.type === 'passe' && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'passe');
    else if (v.type === 'trio') flash = { mot: `Trio ${v.ligne + 1} · jambes ${v.jambes}`, reste: 1.2 };
    else if (v.type === 'harpon' && (!v.main || v.ok) && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'harpon');
    else if (v.type === 'elan' && tonJoueur(v.qui)) vibrer(equipeDe(v.qui), 'elan');
    else if (v.type === 'refus' && tonJoueur(v.qui)) { vibrer(equipeDe(v.qui), 'refus'); coupDeGlace('refus'); }
    else if (v.type === 'fin') { if (reprise) effacerLeMatch(); else finDuMatch(); }   // gagné en prolongation : la célébration et la reprise d'abord (`apresLaReprise`)
  }
  // AU SIFFLET, LA TÉLÉ : le plus beau geste des dernières secondes (`gesteDeLArret`, js/glace-tele.js), sinon des visages
  // devant l'aréna et ce qui se dit d'eux (`plateauDeLArret`, js/glace-encadres.js). L'entracte a déjà son écran.
  if (etat.match && !lecon && etat.arret && etat.arret !== sifflet && etat.arret.genre !== 'but') {
    const M = etat.match, permis = choix.encadres && etat.arret.genre !== 'debut' && !reprise && !rideau && !M.fini && !M.ronde && !M.fusillade && !M.bagarre && !M.tirDePunition;
    const pages = permis ? premierArret(file, faitsDuMatch()) : null, g = permis && !pages ? gesteDeLArret(gestes, etat.arret.genre, etat.t) : null, q = pages ? pages[0] : permis && !g ? plateauDeLArret(file, faitsDuMatch()) : null;
    if (g) reprise = { attente: RALENTI.attente, t: 0, de: g.t - RALENTI.avant, fin: g.t + RALENTI.apres, vitesse: RALENTI.vitesse, images: null, carte: null, but: null, eq: g.eq, sujet: g.sujet, genre: g.genre, titre: g.titre, dit: g.dit };
    else if (q) { reprise = { attente: RALENTI.attente, carte: null, but: null, scene: q, suite: pages?.slice(1), eq: q.eq || locaux }; }
    if (g) preparerLesAngles(reprise);
    if (q) { preparerLesVues(reprise); for (const x of pages || [q]) demanderLesFaces(x); }
    gestes = [];
  }
  // LE SIFFLET garde le match, une fois par arrêt de jeu (`garderLeMatch`).
  if (etat.match && !lecon && !etat.match.fini && etat.arret && etat.arret !== sifflet) { sifflet = etat.arret; garderLeMatch(etat, reglagesDuMatch(), suivi); }
  if (flash.reste > 0 && !pause) flash.reste -= dt;
  if (!pause) {
    ambiance(dt);
    for (const s of etat.patineurs) neige(s, now);
    if (!reprise?.images) userLaGlace();
    if (suivi && etat.match && !etat.arret && !etat.mej) compterLaZone(suivi, etat, dt);
    crissementDuFrein(now);
  }
  // L'INTERPOLATION (JP, 20 déc. 2026, au téléphone : *visuellement c'est pas fluide*) : le moteur avance en pas fixes de
  // 1/120 s, l'écran à sa cadence (60, 90, 120 Hz) ; l'image se dessine ENTRE les deux derniers pas, à la part du pas que le
  // temps a déjà mangée (`etat.reste`). Avant, elle extrapolait chaque position par sa vitesse : une rondelle qui rebondit, un
  // patineur qui freine ou la rondelle tirée par la lame dépassaient puis revenaient — mesuré (`essai_glace_fluide`).
  const r = !pause && gel <= 0 && avant.pret ? Math.min(1, etat.reste / PAS_MOTEUR) : 1;
  avant.instant = Math.max(avant.instant, etat.t - (1-r) * PAS_MOTEUR);
  if (r < 1) entreLesPas(r);
  if (!pause) {
    camera(dt);
    // La reprise et le direct doivent lire le même appui, même sur un
    // écran qui dessine deux fois entre deux pas du moteur.
    if (etat.match) garderImage(now);
  }
  dessiner(now);
  hud(); encadrer(dt); cadrerLImage(); mesurerLEcran(e);
  if (r < 1) remettreLesPas();
  raf = requestAnimationFrame(boucle);
}
/*
 * LE PAS D'AVANT : le moteur avance d'un pas à la fois (les mêmes pas qu'`avancer` en un coup, aux mêmes entrées : le match
 * ne change pas), et l'écran garde les positions d'avant le dernier — de quoi dessiner entre les deux. Rien n'entre dans
 * l'état du match : les positions gardées vivent dans un tableau de l'écran, réutilisé d'une image à l'autre.
 */
const avant = { pret: false, xy: new Float64Array(0), ici: new Float64Array(0) };
const SAUT = 3;   // m : plus loin que ça en un pas (un changement de trio, une mise en jeu placée), on ne glisse pas : il y est
// Réutiliser la liste pour les trois lectures d'une même image.
const objetsDuDessin = [];
function noterPose(a, j, q) {
  a[j] = q.x; a[j+1] = q.y; a[j+2] = q.cap; a[j+3] = q.foulee;
}
function garderLePas() {
  const o = objetsDuDessin;
  o.length = 0;
  o.push(...etat.patineurs, ...etat.gardiens, etat.rondelle);
  if (avant.xy.length !== 4 * o.length) { avant.xy = new Float64Array(4 * o.length); avant.ici = new Float64Array(4 * o.length); }
  for (let i = 0; i < o.length; i++) noterPose(avant.xy, 4*i, o[i]);
  avant.z = etat.rondelle.z;
  avant.pret = true;
}
function avancerPasAPas(e, dt) {
  const total = etat.reste + Math.min(0.1, Math.max(0, dt)), n = Math.floor(total / PAS_MOTEUR + 1e-9);
  const ev = [];
  for (let i = 0; i < n; i++) {
    if (i === n - 1) garderLePas();
    etat.reste = 0;
    // Le sifflet remet la hauteur à zéro et le rebond inverse la vitesse.
    // Conserver la trajectoire juste avant ce pas pour le dessin seulement.
    const {vx,vy,z,vz}=etat.rondelle;
    for (const v of avancer(etat, e, PAS_MOTEUR)) {
      if (v.type==='vitre') v.vol={x:etat.rondelle.x,y:etat.rondelle.y,vx,vy,z:Math.max(RONDELLE.vitre,z),vz};
      ev.push(v);
    }
  }
  etat.reste = Math.max(0, total - n * PAS_MOTEUR);
  return ev;
}
function entreLesPas(r) {
  const o = objetsDuDessin;
  avant.hauteur = etat.rondelle.z;
  for (let i = 0; i < o.length; i++) {
    const j = 4*i, q = o[i], x0 = avant.xy[j], y0 = avant.xy[j+1];
    noterPose(avant.ici, j, q);
    if (Math.abs(q.x - x0) > SAUT || Math.abs(q.y - y0) > SAUT) continue;
    q.x = x0 + (q.x - x0) * r; q.y = y0 + (q.y - y0) * r;
    if (q === etat.rondelle) q.z = avant.z + (q.z - avant.z) * r;
    if (q.cap != null) q.cap = plier(avant.xy[j+2] + plier(q.cap - avant.xy[j+2]) * r);
    if (q.foulee != null) {
      const phase = avant.xy[j+3], delta = q.foulee - phase;
      q.foulee = (phase + (delta < -.5 ? delta + 1 : delta) * r) % 1;
    }
  }
}
function remettreLesPas() {
  etat.rondelle.z = avant.hauteur;
  const a = avant.ici;
  for (let i = 0; i < objetsDuDessin.length; i++) {
    const q = objetsDuDessin[i], j = 4*i;
    q.x = a[j]; q.y = a[j+1];
    if (q.cap != null) q.cap = a[j+2];
    if (q.foulee != null) q.foulee = a[j+3];
  }
}
/*
 * LES SONS DU MATCH (js/sons-glace.js) : chaque événement du moteur a son coup, la foule réagit, l'arbitre siffle.
 */
/* LA FIÈVRE de la foule, 0 à 0,25 : chaque bon jeu des locaux l'ajoute, elle retombe de moitié en six secondes. */
let fievre = 0;
const chauffer = q => { fievre = Math.min(0.25, fievre + q); };
function sonner(v) {
  const M = etat.match, { x: ex } = ecran(etat.rondelle.x, etat.rondelle.y), x = ex / taille.w * 2 - 1;   // où est la rondelle à l'écran : le coup vient de là
  if (v.type === 'tir') { coupDeGlace('tir', 0, { v: v.v, x }); fouleReagit('tir'); if (equipeDe(v.qui) === locaux) chauffer(0.03); }
  else if (v.type === 'passe' || v.type === 'jeuDuGardien') coupDeGlace('passe', 0, { x });
  else if (v.type === 'prise' && v.passe) coupDeGlace('reception', 0, { x });
  else if (v.type === 'bande') coupDeGlace('bande', 0, { v: v.v, x });
  else if (v.type === 'vitre') { coupDeGlace('vitre', 0, { x }); coupDeGlace('sifflet', 0.4); }
  else if (v.type === 'poteau') { coupDeGlace('poteau', 0, { x }); coupDeGlace('ohhh', 0, { double: true }); }
  else if (v.type === 'arret') { coupDeGlace('arret', 0, { x, mitaine: v.part === 'mitaine' }); if (v.gele) coupDeGlace('sifflet', 0.3); if (v.plongeon) coupDeGlace('plonge', 0.05, { x });
    // ton gardien l'a volé : l'aréna se lève ; le leur : le « ohhh »
    if (M && v.equipe === locaux) { if (v.plongeon) { coupDeGlace('bravo'); chauffer(0.1); } } else coupDeGlace('ohhh', 0, { double: !!v.plongeon });
  }
  else if (v.type === 'echec' && (v.fort || v.voulue)) {
    const s = etat.patineurs.find(p => p.id === v.sur);
    const bande = s && (Math.abs(s.x) > L / 2 - 1.6 || Math.abs(s.y) > W / 2 - 1.6);
    coupDeGlace('echec', 0, { poids: v.fort ? Math.max(700, v.poids) : v.poids, bande, x }); if (v.fort) fouleReagit('echec');
    if (M && v.fort && equipeDe(v.qui) === locaux) { coupDeGlace('bravo', 0.1, { force: 0.8 }); chauffer(0.1); }
    else if (M && v.fort && M.chaleur >= FOULE_RIVALE.hue) coupDeGlace('huees', 0.2);
  }
  else if (v.type === 'gel' || v.type === 'degagement') coupDeGlace('sifflet');
  else if (v.type === 'horsjeu') coupDeGlace('sifflet', 0, { coups: 2 });
  else if (v.type === 'butRefuse') { coupDeGlace('sifflet', 0, { coups: 2 }); coupDeGlace('ohhh', 0.3, { grave: true }); coupDeGlace('huees', 0.8); }
  else if (v.type === 'punition' && !v.attente) { coupDeGlace('sifflet', 0, { duree: 0.9 }); fouleReagit('punition'); if (M && v.equipe !== locaux) { coupDeGlace('bravo', 0.5); coupDeGlace('orgue', 1.4, { moment: 'punition' }); } else coupDeGlace('huees', 0.6); }
  else if (v.type === 'tirpunition' || v.type === 'fusillade') coupDeGlace('sifflet', 0, { duree: 0.9 });
  else if (v.type === 'but') {
    const chezEux = M && v.equipe === locaux;   // le but des locaux : la clameur, l'orgue ; celui des visiteurs : le gémissement
    coupDeGlace('filet', 0, { x }); coupDeGlace('sirene', 0.4, { chez: chezEux && etat.equipes[locaux].tag });
    if (chezEux) coupDeGlace('maison', 1, { chez: etat.equipes[locaux].tag, moment: 'but' });
    if (chezEux || !M) { coupDeGlace('clameur', 0.2); fouleReagit('butLocaux'); } else { coupDeGlace('ohhh', 0, { grave: true }); fouleReagit('butVisiteurs'); }
    if (M && !M.fini && !M.ronde) coupDeGlace('ovation', 0.9, { fort: chezEux });   // LA CÉLÉBRATION : la foule tape des mains
    if (chezEux && !M.ronde) coupDeGlace('orgue', 3, { moment: 'but', chez: etat.equipes[locaux].tag });   // l'orgue, la sirène éteinte
  }
  else if (v.type === 'periode') { coupDeGlace('sifflet', 0, { duree: 0.9 }); if (!M || !M.fini) coupDeGlace('orgue', 2, { moment: 'entracte' }); }
  else if (v.type === 'fin') { coupDeGlace('sifflet', 0, { duree: 0.5, coups: 3 }); if (v.vainqueur === locaux) coupDeGlace('orgue', 2, { moment: 'victoire', chez: etat.equipes[locaux].tag }); }
  else if (v.type === 'mej') { coupDeGlace('miseEnJeu'); rangerLOrgue(); if (M && M.periode === 1 && M.chaleur >= FOULE_RIVALE.hue && M.duree - M.reste < 1) { coupDeGlace('huees', 0.3); chauffer(0.2); } }
  else if (v.type === 'harpon' && v.main) coupDeGlace('harpon', 0, { discret: true, x });   // le petit harpon : discret, réussi ou non
  else if (v.type === 'harpon' || (v.type === 'leve' && v.ok)) coupDeGlace('harpon', 0, { x });
  else if (v.type === 'gants') { coupDeGlace('sifflet', 0, { duree: 0.6, coups: 2 }); coupDeGlace('clameur', 0.2); fouleReagit('bagarre'); }
  else if (v.type === 'coup') coupDeGlace('poing', 0, { x });
  else if (v.type === 'feinte' || v.type === 'elan' || v.type === 'plonge') coupDeGlace(v.type, 0, { x });
  else if (v.type === 'volee' || v.type === 'liberation') { coupDeGlace('porte'); if (M && v.type === 'liberation' && v.equipe === locaux) { coupDeGlace('bravo', 0.1, { force: 0.6 }); chauffer(0.1); } }
  else if (v.type === 'sautille') coupDeGlace('reception', 0, { x });
  else if (v.type === 'deviation') coupDeGlace('passe', 0, { x });
  else if (v.type === 'bloc') coupDeGlace('arret', 0, { x });
  // L'ORGANISTE meuble l'arrêt (JP, 24 déc. 2026 : *Plus de tounes d'orgue*) ; la fin d'un match serré a ses airs à elle
  if (M && !M.ronde && !M.fini && (['gel', 'degagement', 'horsjeu', 'vitre'].includes(v.type) || (v.type === 'arret' && v.gele)))
    coupDeGlace('orgue', 0.7, { moment: (M.prolongation || (M.periode >= 3 && M.reste < 60)) && Math.abs(M.pointage.A - M.pointage.B) <= 1 ? 'tension' : 'arret' });
}
/* La foule de la soirée : sa base monte avec le moment (la 3e, la prolongation, un pointage serré, les locaux en zone offensive). Les patins ne font aucun son (JP : *pas le bruit de patinage*). */
const FOULE_RIVALE = { base: 0.12, hue: 0.33 };   // un compte à régler (js/glace-rivaux.js) : la foule plus forte tout le match, et les visiteurs hués dès `hue`
function ambiance(dt) {
  const M = etat.match;
  let base = 0.18;
  if (M) {
    if (M.periode >= 3 || M.prolongation) base += 0.08;
    if (Math.abs(M.pointage.A - M.pointage.B) <= 1) base += 0.05;
    if (M.periode >= 3 && M.reste < 60 && Math.abs(M.pointage.A - M.pointage.B) <= 1) base += 0.12;   // la dernière minute d'un match serré : debout
    // LE DANGER (JP, 24 déc. 2026 : *foule plus excitante*) : les locaux en zone, plus fort près du filet, une échappée bien plus ;
    // l'échappée des visiteurs, l'aréna retient son souffle
    const R = etat.rondelle, a = etat.equipes[locaux].attaque, p = R.porteur ? etat.patineurs.find(q => q.id === R.porteur) : null;
    if (R.x * a > BLEUE) base += 0.12 + (p && p.equipe !== locaux ? 0 : 0.24 * Math.max(0, 1 - Math.hypot(LIGNE_BUT - R.x * a, R.y) / (LIGNE_BUT - BLEUE)));
    if (p && etat.enJeu && enEchappee(etat, p)) base = p.equipe === locaux ? Math.max(base, 0.62) : 0.1;
    base += FOULE_RIVALE.base * (M.chaleur || 0);
    fievre *= 0.5 ** (dt / 6);
    base = Math.min(0.7, base + fievre);
  }
  ambianceFoule(base, dt);
}
const nomDe = id => { const s = etat.patineurs.find(p => p.id === id); if (s) return s.nom; const g = etat.gardiens.find(x => `G:${x.equipe}` === id); return g ? g.nom : ''; };
/* Le nom d'un joueur, une seconde (`NOM`) : pas à l'arrêt de jeu, ni pendant la reprise d'un but ; une seule étiquette par joueur. */
function montrerLeNom(id, now) {
  if (!etat.match || etat.arret || enReprise()) return;
  nomsAMontrer.set(id, now);
}
/* Un événement du moteur devient une animation : le fouetté du tir, la poussée de la passe, l'impact, le papillon, la lumière, le nom du porteur. */
const duRevers = s => (s.lat ?? 0) * ((s.p && s.p.main) || -1) < -0.1;   // la rondelle de l'autre côté du corps
function animer(v, now) {
  const s = v.qui ? etat.patineurs.find(p => p.id === v.qui) : null;
  if(nouveau && s)nouveau.noterAction(etat,s,v,now);
  if (v.type === 'tir' && s) {   // un tir lâché après une longue charge est un frappé (`TIR_FRAPPE`), sinon un poignet
    const a = s.anim || (s.anim = {});
    a.tir = now; a.frappe = v.charge > TIR_FRAPPE; a.revers = !a.frappe && duRevers(s);
    a.forceFrappe = v.charge;
  }
  else if (v.type === 'passe' && s) { const a = s.anim || (s.anim = {}); a.passe = now; a.passeRevers = duRevers(s); }
  else if (v.type === 'mej') { for (const q of etat.patineurs) if (centresVus.includes(q.id)) (q.anim || (q.anim = {})).mej = now; }
  else if ((v.type === 'harpon' && v.gardien) || v.type === 'jeuDuGardien') { const Gd = etat.gardiens.find(g => g.equipe === (v.equipe || v.qui.slice(2))); if (Gd) Gd[v.gardien ? 'piqueT' : 'joueT'] = now; }
  else if (v.type === 'prise' && s) {   // la prise d'une passe : l'amorti (`RECEPTION`) ; toute prise : le nom
    if (v.passe) (s.anim || (s.anim = {})).recu = now;
    montrerLeNom(s.id, now);
  } else if (v.type === 'coup' && s) {
    s.anim.coup = now; s.anim.poing = !s.anim.poing;   // un poing, puis l'autre
    anims.push({ type: 'impact', x: s.x + Math.cos(s.cap) * 0.5, y: s.y + Math.sin(s.cap) * 0.5, t0: now, dur: 160, equipe: s.equipe });
  } else if (v.type === 'echec' && (v.fort || v.voulue) && s) {
    const o = etat.patineurs.find(p => p.id === v.sur);
    (s.anim || (s.anim = {})).contact = now; if (o) Object.assign(o.anim || (o.anim = {}), { encaisse: now, dos: Math.cos(o.cap - Math.atan2(o.y - s.y, o.x - s.x)) > 0.5 });   // qui frappe, qui est frappé, et si le coup vient de derrière
    if (v.fort) anims.push({ type: 'impact', x: o ? (s.x + o.x) / 2 : s.x, y: o ? (s.y + o.y) / 2 : s.y, t0: now, dur: 260, equipe: s.equipe });
  } else if (v.type === 'arret' || v.type === 'gel') {
    if (v.type === 'arret') { const R = etat.rondelle; anims.push({ type: 'eclat', x: R.x, y: R.y, z: R.z || 0.3, t0: now, dur: 150 + 90 * envol.force, force: envol.force }); if (envol.force > 0.3) neigeDuChoc(R, now); }
    const Gd = etat.gardiens.find(g => g.equipe === v.equipe) || etat.gardiens[0];
    // L'ARRÊT se voit (JP : *gardiens qui bougent et font des saves*) : la mitaine ou le bouclier en haut, le papillon en bas.
    if (Gd) Gd.couvreT = (v.type === 'gel' || v.gele) && !GESTE_DE_LARRET[v.part] ? now : 0;   // il la couvre, jusqu'au prochain jeu
    if (Gd) Gd.gant = v.type === 'gel' || v.gele || Gd.tient > 0 ? { t0: now, pris: v.part === 'mitaine', cote: Math.sign(etat.rondelle.y - Gd.y) || 1 } : null;
    if (Gd && !Gd.couvreT) { Gd.anim = now; Gd.animPose = GESTE_DE_LARRET[v.part] || 'papillon'; }
  } else if (v.type === 'poteau') { const R = etat.rondelle; anims.push({ type: 'eclat', x: R.x, y: R.y, z: R.z || 0.3, t0: now, dur: 260, force: 1, or: true });
  } else if (v.type === 'punition') {
    anims.push({ type: 'signalArbitre', pose: 7, t0: now, dur: 1400 });
  } else if ((v.type === 'horsjeu' || v.type === 'degagement') && officiels) {
    const R = etat.rondelle, qui = officiels.filter(o => o.role === 'juge').reduce((a, b) => (Math.hypot(b.x - R.x, b.y - R.y) < Math.hypot(a.x - R.x, a.y - R.y) ? b : a));
    anims.push({ type: 'signalArbitre', pose: 7, qui, t0: now, dur: 1100 });
  } else if (v.type === 'but') {
    anims.push({ type: 'signalArbitre', pose: 8, t0: now, dur: 1200 });
    const cote = v.cote || (etat.match ? etat.equipes[v.equipe].attaque : 1);
    anims.push({ type: 'lumiere', cote, equipe: v.equipe, t0: now, dur: 2500 });
    auFond = { cote, t0: now };
    anims.push({ type: 'lueur', cote, t0: now, dur: 900 }, { type: 'filet', cote, t0: now, dur: 520, y: etat.rondelle.y });
  }
}

const PIXELS_AU_DOIGT = 2.2e6;   // un cellulaire en peint 1,4 à 1,6 million à deux pixels par point
function mesurer() {
  if (!canvas) return;
  const r = el.getBoundingClientRect();
  // OLD SCHOOL (JP : *feel plus old school*) : des sprites en pixels entiers. Les lignes de balayage sont parties (JP, 17 déc. 2026 :
  // *enlever effet scanline*) : au téléphone, elles rayaient la glace de gris.
  // La glace est DEBOUT partout (JP : *jeu vertical*), comme à la console.
  // une tablette a presque trois fois les pixels d'un cellulaire : au-delà de `PIXELS_AU_DOIGT`, l'image s'agrandit au lieu de se peindre plus fine (JP, 29 déc. 2026 : *moins de lag sur tablette ou cell*)
  const dpr = Math.min(2, window.devicePixelRatio || 1, TACTILE ? Math.max(1, Math.sqrt(PIXELS_AU_DOIGT / (r.width * r.height || 1))) : 2);   // en pixels de l'appareil (deux au plus : la vitesse) : l'échelle de la glace peut être exacte, les sprites restent nets
  taille = { w: r.width, h: r.height, dpr, large: r.width > r.height };
  const barre=el.querySelector('.sg-haut'), bas=el.querySelector('.sg-bas');
  const b=barre?.getBoundingClientRect();
  taille.gauche=b?.width ? Math.max(0,b.left-r.left-8) : 0;
  taille.droite=b?.width ? Math.max(0,r.right-b.right-8) : 0;
  taille.bas=bas ? Math.max(0,r.bottom-bas.getBoundingClientRect().bottom-8) : 0;
  taille.radar=b?.width ? b.top-r.top+56 : 64;
  basDuTableau = null;
  poserLesBoutons();
  canvas.width = Math.round(r.width * dpr);
  canvas.height = Math.round(r.height * dpr);
}

/*
 * LES CAMÉRAS (V39, tranche 1 ; JP, 20 déc. 2026, sur carte) : La 94 (par défaut ; un cran plus loin au téléphone debout),
 * La large (celle d'avant), La télé (la glace couchée, seulement sur un écran couché) ; et « vers le haut » (`choix.versLeHaut`,
 * éteint) : ton club attaque toujours vers le haut de l'écran, ou vers la droite à la télé — la glace se retourne quand les
 * clubs changent de côté. Elles se cadrent dans js/glace-camera.js, pur et mesuré (`check_camera`).
 */
const nomDeCamera = () => cameraPour((choix && choix.camera) || CAMERA_DEFAUT, { w: taille.w, h: taille.h, relief: enReliefIci() });
/* Les deux caméras en relief : une carte graphique qui peint, et les joueurs de Lisse ou de Nouveau (les pixels ne se cuisent pas à dix tailles). */
const enReliefIci = () => !!(lisse || nouveau) && sceneOfferte();
/*
 * LA TÉLÉ AU DOIGT : LES BOUTONS HORS DE LA GLACE (la revue du 21 déc. 2026 : le losange était posé sur le filet de droite et
 * son gardien). La glace couchée remplissait toute la largeur ; elle s'arrête maintenant avant la colonne du losange, à
 * `RESERVE.marge` px de son bouton le plus à gauche, comme les gradins de La 94 couchée le laissent au bord. La caméra cadre
 * dans ce qui reste (`vue`). Le bâton de gauche reste sur la glace : on le pose où l'on veut.
 */
const RESERVE = { marge: 8 };
/*
 * Où les ronds placés ne vont pas : le radar (`carreDuRadar`, au doigt sous le bouton du haut ; ses deux sens, puisqu'il se
 * tourne avec la caméra) et la barre du nom en bas, centrée sur les écrans couchés courts. Les mêmes à l'avant-match
 * et en jeu : une disposition gardée de l'un vaut dans l'autre.
 */
function sansBouton(c) {
  const R = 132 + 10 + 3, large = c.w > c.h;
  const centre=large && c.h<=540;
  const basRadar=Math.min(64+132+3,c.h-c.sures.bas-225+3);
  return [{ nom: 'le radar', x0: c.w - R - c.sures.droite, y0: 61, x1: c.w, y1: basRadar },
    { nom: 'la barre du nom', x0: centre ? c.w*.32 : 0, y0: c.h - c.sures.bas - (large ? 76 : 52), x1: centre ? c.w*.68 : c.sures.gauche + 8 + 200, y1: c.h }];
}
function poserLesBoutons() { manchePose = appliquerLesBoutons(el, choix.boutons && choix.boutons[orientation(taille.w, taille.h)], sansBouton); bordDuLosange = null; }
/* L'écran « Placer les boutons » (js/glace-boutons.js), de la pause ou de l'avant-match : le jeu reste figé dessous. */
function placerLesBoutons() {
  const P = etat && el.querySelector('.sg-pause'), r = el.getBoundingClientRect(), o = orientation(r.width, r.height);
  if (P) P.hidden = true;
  const initial=pouceInitial(r.width,r.height,etat ? taille.gauche : 0,etat ? taille.bas : 0);
  ouvrirLePlaceur(el, { disposition: choix.boutons[o], manche: { x: initial.x, y: r.height - initial.bas }, interdits: sansBouton, glace: !etat,
    garder: D => { choix.boutons = { ...choix.boutons, [o]: D }; ecrire(choix); if (etat) poserLesBoutons(); },
    fini: () => { if (P && pause) { P.hidden = false; remplirLaPause(); } } });
}
let bordDuLosange = null;   // le bord gauche du losange, en px CSS depuis la droite de l'écran (mesuré une fois par taille)
function reserveDroite() {
  if (!auDoigtSeul() || !el || nomDeCamera() !== 'tele' || !auxBoutons()) return 0;
  if (bordDuLosange == null) {
    const bord = bordDesBoutons(el);   // le bord gauche des ronds, où qu'ils soient (js/glace-boutons.js)
    if (bord == null) return 0;
    bordDuLosange = bord;
  }
  return Math.round(bordDuLosange + RESERVE.marge);
}
const enReprise = () => !!(reprise && (reprise.images || (reprise.scene && reprise.attente <= 0)));
let basDuTableau = null;   // px : ce que le pointage prend en haut de l'écran, mesuré une fois par taille ; la caméra pose la bande du fond dessous
const sousLeTableau = () => { if (basDuTableau == null) { const r = el && etat.match && el.querySelector('.sg-tableau').getBoundingClientRect(); if (r && r.height < 20) return 0; basDuTableau = r ? r.bottom - el.getBoundingClientRect().top + 4 : 0; } return basDuTableau; };
const vue = () => ({ w: taille.w - reserveDroite(), h: taille.h, dpr: taille.dpr, tactile: TACTILE, haut: sousLeTableau(), relief: enReliefIci() });
/* La vue du moment : l'axe de la caméra choisie et le sens ; changée, la caméra se repose sur la rondelle. */
function vueDuMoment() {
  const eq = etat.humains[0] || 'A';
  const nom = nomDeCamera(), sens = choix && (choix.versLeHaut || nom === 'derriere') && etat.equipes[eq] ? etat.equipes[eq].attaque : 1;
  const axe = CAMERAS[nom].axe;
  if (G.axe === axe && G.sens === sens) return false;
  G = geometrie(axe, sens); relief = null; cam.r = null;
  return true;
}
function camera(dt) {
  if (vueDuMoment()) poserLaCamera(cam, G, etat);
  const nom = nomDeCamera(), v = vue();
  // LA BAGARRE : la caméra va aux deux qui se battent, pas à la rondelle.
  const B = etat.match && etat.match.bagarre;
  const deux = B && [B.A, B.B].map(id => etat.patineurs.find(s => s.id === id));
  const toi = !deux && etat.humains.length === 1 && etat.patineurs.find(p => p.id === etat.controles[etat.humains[0]]);
  cadrer(cam, G, etat, v, dt, nom, { toi, deux, entiere: vueEntiere, zoom: zoomPour(v) });
  relief = CAMERAS[nom].relief ? enRelief(cam, G, etat, v, dt, nom, deux ? null : etat.patineurs.find(p => p.id === etat.controles[etat.humains[0] || 'A'])) : null;
}
/* Une direction de la glace, à l'écran, unitaire : { dx, dy }. */
function versLEcran(vx, vy) { const a = travers(G, vx, vy), l = -enLong(G, vx, vy) * G.cos, n = Math.hypot(a, l) || 1; return { dx: a / n, dy: l / n }; }
/* Le coup de l'un sur l'autre pousse la caméra de ce côté. */
function coupVers(qui, sur, now, dur, amp) {
  const a = etat.patineurs.find(s => s.id === qui), b = etat.patineurs.find(s => s.id === sur);
  return { t0: now, dur, amp, ...(a && b ? versLEcran(b.x - a.x, b.y - a.y) : {}) };
}
/* L'origine de la glace à l'écran, arrondie au pixel : la glace et les sprites tombent sur la même grille, sans scintiller. */
// … au pixel de L'APPAREIL (`auPixel`), pas au pixel CSS : à deux pixels d'appareil par pixel CSS, la glace avançait d'un ou de
// deux pixels CSS par image en défilant lentement, une saccade mesurée (`essai_glace_fluide`, 20 déc. 2026).
const auPixel = v => Math.round(v * taille.dpr) / taille.dpr;
const origine = () => ({ e: auPixel((taille.w - reserveDroite()) / 2 - cam.y * cam.k + tremble.x), f: auPixel(taille.h / 2 + cam.x * cam.k + tremble.y) });
/* Un point de la glace (et sa hauteur) à l'écran, en pixels CSS. */
const ecran = (x, y, z = 0) => { if (relief) return enProfondeur(x, y, z); const o = origine(); return { x: o.e + travers(G, x, y) * cam.k, y: o.f - (enLong(G, x, y) * G.cos + z * G.sin) * cam.k }; };
/* Le repère du plan de la glace sur le canevas : la projection, l'échelle, la caméra, la vue. */
/*
 * EN RELIEF (« Derrière ton joueur », « De côté ») : la caméra du moment, null ailleurs. Un point se projette en perspective, et ce qui
 * se dessine quelque part y prend sa taille : `surPlace` prête à `cam.k` les pixels par mètre de cet endroit, le temps de le dessiner.
 */
let relief = null, ici = null, scene = null;   // `scene` : { cle, S, cv }, l'aréna peinte par la carte graphique (js/glace-scene.js)
const ROND_RELIEF = 0.75;   // vus de si près, les ronds au sol se font plus petits
const PRES_DE = 60;   // px par m au plus près : plus gros, c'est contre la caméra
function enProfondeur(x, y, z = 0) {
  const p = surLePlan(relief, x, y, z);
  return p.k > 0 && p.k < relief.k * relief.w ? { x: p.x + tremble.x, y: p.y + tremble.y } : { x: -9999, y: 9999 };
}
function surPlace(x, y, dessiner) {
  if (!relief) return dessiner();
  const p = surLePlan(relief, x, y), k = cam.k, avant = ici;
  if (!(p.k > 0 && p.k < PRES_DE * 4) || p.x < -300 || p.x > taille.w + 300) return undefined;   // derrière elle, ou loin hors de l'image
  cam.k = p.k; ici = { x, y };
  const rendu = dessiner(); cam.k = k; ici = avant;
  return rendu;
}
/* À plat sur la glace, ce qu'un mètre de profondeur garde de haut à cet endroit : la part d'un rond. */
const aplati = (x, y) => { const f = relief.f, p = surLePlan(relief, x, y), q = surLePlan(relief, x + f[0] / Math.hypot(f[0], f[1]), y + f[1] / Math.hypot(f[0], f[1])); return Math.abs(p.y - q.y) / p.k; };
/* La glace de l'aréna en relief : celle du match vue de haut, l'écusson peint dans son sens. */
function glaceDuRelief() {
  const { data, nx, ny, n } = glaceDeHaut(), tout = document.createElement('canvas'), c = document.createElement('canvas');
  tout.width = nx; tout.height = ny; tout.getContext('2d').putImageData(new ImageData(data, nx, ny), 0, 0);
  c.width = Math.round(L * n) * 2; c.height = Math.round(W * n) * 2;
  const g = c.getContext('2d'), im = ecusson?.im; g.imageSmoothingEnabled = false;
  g.drawImage(tout, (nx - L * n) / 2, (ny - W * n) / 2, L * n, W * n, 0, 0, c.width, c.height);
  if (im?.complete && im.naturalWidth) {
    const e = 1.6 * POINT.r * 2 * n / Math.max(im.naturalHeight, im.naturalWidth), d = auSol(G, 1, 0), h = auSol(G, 0, 1), l = im.naturalWidth * e, t = im.naturalHeight * e;
    g.setTransform(d.x, d.y, -h.x, -h.y, c.width / 2, c.height / 2); g.imageSmoothingEnabled = true; g.globalAlpha = 0.5; g.drawImage(im, -l / 2, -t / 2, l, t);
  }
  return c;
}
function fermerLaScene() { scene?.S?.fermer(); scene = null; }
function patinoireEnRelief() {
  const cle = `${lieuDIci().cle}|${etat.graine}|${locaux}|${couleurs.A.tribune}|${couleurs.B.tribune}|${ecusson?.im?.complete && ecusson.im.naturalWidth ? ecusson.code : ''}|${G.cle}`;
  if (scene?.cle !== cle) {
    fermerLaScene();
    const cv = document.createElement('canvas'), clair = eq => couleurs[eq].tribune;
    scene = { cle, cv, S: ouvrirLaScene(cv, glaceDuRelief(), { locaux: clair(locaux), eux: clair(locaux === 'A' ? 'B' : 'A'), lieu: lieuDIci() }) };
  }
  if (!scene.S) return;
  scene.S.peindre(relief, taille.dpr);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.imageSmoothingEnabled = true;
  cx.drawImage(scene.cv, Math.round(tremble.x * taille.dpr), Math.round(tremble.y * taille.dpr), canvas.width, canvas.height);
  cx.setTransform(taille.dpr, 0, 0, taille.dpr, 0, 0);
  accrocherLesBannieres(cx, relief, enProfondeur, BANNIERE.relief);
  ecussonDuCentre();
}
function repereGlace() {
  const o = origine(), k = cam.k * taille.dpr, s = G.sens;
  if (G.axe === 'debout') cx.setTransform(0, -s * k * G.cos, s * k, 0, o.e * taille.dpr, o.f * taille.dpr);
  else cx.setTransform(s * k, 0, 0, -s * k * G.cos, o.e * taille.dpr, o.f * taille.dpr);
}
/*
 * UNE ELLIPSE AU PIXEL, sur la glace : les ronds, les anneaux et les ombres au grain des joueurs (deux pixels par pixel de la bande),
 * jamais un trait vectoriel. En px d'écran : son centre, ses deux rayons. `ep` : l'épaisseur d'un anneau (absente, un rond plein) ;
 * `part` : ce qu'on en voit, d'en haut et dans le sens de l'horloge ; `tirets` : combien autour ; `rot` : tournée d'autant.
 */
const grainFin = () => Math.max(1, Math.round(echelle() * taille.dpr / 2)) / taille.dpr;
function ellipseAuPixel(px, py, rx, ry, couleur, { alpha = 1, ep = 0, part = 1, tirets = 0, rot = 0 } = {}) {
  if (relief) {   // vus de près, les pixels feraient des marches : un vrai trait
    const pas = tirets ? Math.PI * (rx + ry - ep) / tirets / 2 : 0;
    cx.beginPath(); cx.ellipse(px, py, Math.max(0.5, rx - ep / 2), Math.max(0.5, ry - ep / 2), rot, -Math.PI / 2, (part - 0.25) * 2 * Math.PI);
    cx.globalAlpha = alpha; cx.setLineDash(pas ? [pas, pas] : []);
    if (ep) { cx.lineWidth = ep; cx.strokeStyle = couleur; cx.stroke(); } else { cx.fillStyle = couleur; cx.fill(); }
    cx.setLineDash([]); cx.globalAlpha = 1; return;
  }
  const g = grainFin(), x0 = auPixel(px), y0 = auPixel(py), m = Math.ceil(Math.max(rx, ry) / g), c = Math.cos(rot), s = Math.sin(rot), ix = rx - ep, iy = ry - ep;
  const partiel = part < 1 || tirets || rot;
  const dedans = (x, y) => {
    const u = x * c + y * s, v = -x * s + y * c;
    if ((u / rx) ** 2 + (v / ry) ** 2 > 1 || (ep && ix > 0 && iy > 0 && (u / ix) ** 2 + (v / iy) ** 2 <= 1)) return false;
    const tour = (Math.atan2(u / rx, -v / ry) / (2 * Math.PI) + 1) % 1;
    return tour <= part && !(tirets && (tour * tirets) % 1 > 0.5);
  };
  cx.beginPath();
  for (let j = -m; j < m; j++) {
    const y = (j + 0.5) * g, bande = (a, b) => { if (b > a) cx.rect(x0 + a * g, y0 + j * g, (b - a) * g, g); };
    if (!partiel) {
      const demi = (a, b) => (Math.abs(y) < b ? Math.round(a * Math.sqrt(1 - (y / b) ** 2) / g) : 0), n = demi(rx, ry), k = ep && ix > 0 && iy > 0 ? demi(ix, iy) : 0;
      if (k) { bande(-n, -k); bande(k, n); } else bande(-n, n);
    } else for (let i = -m, de = null; i <= m; i++) {
      const la = i < m && dedans((i + 0.5) * g, y);
      if (la && de === null) de = i; else if (!la && de !== null) { bande(de, i); de = null; }
    }
  }
  cx.globalAlpha = alpha; cx.fillStyle = couleur; cx.fill(); cx.globalAlpha = 1;
}
/* La flèche au-dessus de ton joueur, la pointe en (x, y), `f` px de haut : des rangs de pixels, un contour sombre. */
function flecheAuPixel(x, y, f) {
  const g = grainFin(), n = Math.round(f / g), x0 = auPixel(x), y0 = auPixel(y);
  for (const [couleur, bord] of [[COULEURS.contour, 1], [COULEURS.toi, 0]]) {
    cx.fillStyle = couleur; cx.beginPath();
    for (let j = -bord; j < n + bord; j++) { const demi = Math.min(n, n - j) + bord; if (demi > 0) cx.rect(x0 - demi * g, y0 - (n - j) * g, 2 * demi * g, g); }
    cx.fill();
  }
}
/* La même, autour d'un point de la glace, `r` et `ep` en mètres ; `sol` : son air à l'écran (`G.cos`, un vrai cercle peint). */
function rondAuSol(x, y, r, couleur, { ep = 0, sol = MARQUE.sol, ...reste } = {}) {
  if (relief) { r *= ROND_RELIEF; ep *= ROND_RELIEF; }
  surPlace(x, y, () => { const p = ecran(x, y); ellipseAuPixel(p.x, p.y, r * cam.k, r * cam.k * (relief ? aplati(x, y) : sol), couleur, { ep: ep * cam.k, ...reste }); });
}

/* ---------- le dessin ---------- */
/* Le tracé du placement, dans le repère de la glace : les zones des dix patineurs, puis les lignes de chaque club. */
function placement() {
  const sur = etat.patineurs.filter(s => s.surGlace);
  const teinte = s => couleurs[s.equipe].club || couleurs[s.equipe].bg;
  cx.lineJoin = 'round';
  cellules(sur, { x0: -L / 2, y0: -W / 2, x1: L / 2, y1: W / 2 }).forEach((poly, i) => {
    if (poly.length < 3) return;
    cx.beginPath(); poly.forEach((q, k) => (k ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y))); cx.closePath();
    cx.globalAlpha = TRACE_PLACEMENT.zone; cx.fillStyle = teinte(sur[i]); cx.fill();
    cx.globalAlpha = TRACE_PLACEMENT.bord; cx.strokeStyle = COULEURS.blanc; cx.lineWidth = 0.06; cx.stroke();
  });
  cx.globalAlpha = TRACE_PLACEMENT.ligne; cx.lineWidth = TRACE_PLACEMENT.large;
  for (const eq of ['A', 'B']) {
    const club = sur.filter(s => s.equipe === eq);
    if (club.length < 2) continue;
    cx.strokeStyle = teinte(club[0]);
    cx.beginPath();
    for (const [i, j] of lignes(club)) { cx.moveTo(club[i].x, club[i].y); cx.lineTo(club[j].x, club[j].y); }
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
/* L'anneau du pouce et son bâton, cernés de nuit : blanc seul, il ne se voyait pas sur la glace (JP, 24 déc. 2026 : *sur écran*). */
function anneauDuPouce(x, y, dx, dy, teinte, tenu) {
  cercle(x, y, DOIGT.rayon, COULEURS.doigt, COULEURS.doigtNuit, teinte ? 8 : 5);
  cercle(x, y, DOIGT.rayon, null, teinte || COULEURS.doigtTrait, teinte ? 4 : 2);
  cercle(x + dx, y + dy, 18, tenu ? COULEURS.doigtPlein : COULEURS.doigtTrait, COULEURS.doigtNuit, 2);
}
function cercle(x, y, r, remplir, trait, large) {
  cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2);
  if (remplir) { cx.fillStyle = remplir; cx.fill(); }
  if (trait) { cx.strokeStyle = trait; cx.lineWidth = large || 0.05; cx.stroke(); }
}
/*
 * LA GLACE EN 16 BITS (JP, 1er nov. : *glace et cie plus 16-bit*). La patinoire, la bande, la baie vitrée, les gradins,
 * la foule, les filets et l'écusson du centre sont rendus UNE fois, pixel par pixel, à la résolution des sprites
 * (`PIXEL` : quatorze pixels par mètre), dans une palette courte et tramée (la matrice de Bayer, comme les dégradés de
 * la Super Nintendo) ; le canevas les agrandit d'un nombre entier de pixels, sans lissage, sur la même grille que les
 * joueurs. Deux images : la foule assise, la foule debout (elle saute sur un but).
 */
const PAL = {
  glace: ['#f5f9fc', '#e8f1f8', '#dce9f2', '#bfd4e4'],   // du plus clair au plus sombre : la glace, l'ombre de la bande
  rouge: '#c8102e', rougeSombre: '#8e0b21', bleu: '#1c4db5', bleuSombre: '#123479',
  enclave: '#8fc1ec', enclaveClair: '#a9d0f1',
  plinthe: '#e9bb1c', plintheSombre: '#a9850f', bande: '#f3f2ec', bandeOmbre: '#d7d6cf', lisse: '#24272f',
  vitre: '#a9c8d9', vitreSombre: '#7398b2', banc: '#26304a', bancBois: '#5b3d22',
  maille: '#f5f6f8', vitreReflet: '#d8ecf8', montant: '#526778',
};
// Petits atlas de l'aréna : conversion index → canevas une fois par dessin/palette.
const accessoires = new Map();
function imageAccessoire(cle, rangs, palette) {
  if (accessoires.has(cle)) return accessoires.get(cle);
  const c = document.createElement('canvas'); c.width = rangs[0].length; c.height = rangs.length;
  const g = c.getContext('2d');
  for (let y = 0; y < rangs.length; y++) for (let x = 0; x < rangs[y].length; x++) {
    const ton = palette[rangs[y][x]];
    if (ton) { g.fillStyle = ton; g.fillRect(x, y, 1, 1); }
  }
  accessoires.set(cle, c);
  return c;
}
/* La rondelle (js/glace-rondelle.js), et la neige qu'elle soulève en cognant : quelques flocons, comme un frein. */
let suiviR = suiviDeRondelle();
let sortieR = null;
const tailleRondelle=12/COTE;
// Sur téléphone, la vitre peut être à moins d'une rondelle du bord.
// Donner du champ au vol, puis revenir au cadrage du prochain engagement.
function suivreLaSortie(now) {
  const a=sortieR;
  if (!a || !etat.arret || a.arret!==etat.arret || relief || reprise?.images || calme) return;
  const age=now-a.t0;
  if (age<0 || age>=870) return;
  const p=ecran(a.x,a.y,a.z), w=taille.w-reserveDroite(), h=taille.h;
  const marge=Math.min(w*.27,cam.k*4);
  const f=clampN(Math.min(age/210,(870-age)/450),0,1), part=f*f*(3-2*f);
  tremble.x+=clampN(clampN(p.x,marge,w-marge)-p.x,-marge,marge)*part;
  tremble.y+=clampN(clampN(p.y,marge,h-marge)-p.y,-marge,marge)*part;
}
function volDansLesGradins(now) {
  const a=sortieR;
  if (!a || !etat.arret || a.arret!==etat.arret || reprise?.images) return;
  const u=clampN((now-a.t0)/420,0,1);
  if (u>=1 || mouvementReduit()) return;
  const temps=Math.min(.42,3.6/Math.max(1,Math.hypot(a.vx,a.vy)));
  cx.save();
  cx.setTransform(taille.dpr,0,0,taille.dpr,0,0);
  cx.imageSmoothingEnabled=false;
  const cote=grainFin()*tailleRondelle*(COTE+10);
  for(let i=4;i>=0;i--) {
    const f=u-i*.045;
    if(f<0) continue;
    const t=f*temps;
    const p=ecran(a.x+t*a.vx,a.y+t*a.vy,a.z+a.vz*t-4.905*t*t);
    // Accentuer la courbe du vol dans la vue plongeante de La 94.
    p.y-=Math.min(18,cam.k*.65)*4*f*(1-f);
    cx.globalAlpha=Math.min(1,(1-u)*5)*(i ? .36-i*.07 : 1);
    if (!i) cercle(p.x,p.y,cote*.51,null,COULEURS.passe,2);
    cx.drawImage(imageRondelle(Math.floor(f*12)%8,Math.floor(f*8)%4),auPixel(p.x-cote/2),auPixel(p.y-cote/2),cote,cote);
  }
  cx.restore();
}
const TONS_RONDELLE = { r: '#7d8494', m: '#d7dee6', c: '#23262f', n: '#0a0b0e' };
const imageRondelle = (pente, tour) => imageAccessoire(`rondelle:${pente}:${tour}`, imageDeRondelle(pente, tour), TONS_RONDELLE);
function neigeDuChoc(R, now) {
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2, w = NEIGE.vitesse * (0.4 + 0.5 * Math.random());
    anims.push({ type: 'neige', t0: now, dur: NEIGE.duree * 1000 * (0.6 + 0.6 * Math.random()), x: R.x, y: R.y, vx: Math.cos(a) * w, vy: Math.sin(a) * w });
  }
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const hex = c => { const v = parseInt(c.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
/* La foule et le bruit doux de la glace (des valeurs sur une grille, interpolées) tirent de `hache` (js/util.js), jamais d'un seul ton. */
const anneau = (x, y, cx0, cy0, r, ep) => Math.abs(Math.hypot(x - cx0, y - cy0) - r) < ep;
/*
 * LE TON D'UN POINT DE LA GLACE : la surface tramée, puis les lignes, les cercles, l'enclave et le trapèze. Deux grains la lisent :
 * la glace vue de haut (`n`, ce que les bandes et les vitres reflètent) et la surface fine, au grain des joueurs (`FIN`).
 */
function peintreDeGlace(n, C) {
  const X = L / 2, Y = W / 2, px = 1 / n, ep = PIXEL;   // `px` : un pixel de ce grain, les bords ; `ep` : la demi-épaisseur d'un trait, la même aux deux grains
  // le bruit doux, ses valeurs de grille calculées une fois (la boucle passe sur chaque pixel)
  const gx = Math.ceil(X / 3) + 2, gy = Math.ceil(Y / 3) + 2, grille = new Float32Array((2 * gx + 1) * (2 * gy + 1));
  for (let a = -gx; a <= gx; a++) for (let b = -gy; b <= gy; b++) grille[(a + gx) * (2 * gy + 1) + b + gy] = hache(a, b);
  const g0 = (a, b) => grille[(a + gx) * (2 * gy + 1) + b + gy];
  const bruit = (u, v) => {
    const a = Math.floor(u), b = Math.floor(v), fu = u - a, fv = v - b, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
    const h0 = g0(a, b) + (g0(a + 1, b) - g0(a, b)) * su, h1 = g0(a, b + 1) + (g0(a + 1, b + 1) - g0(a, b + 1)) * su;
    return h0 + (h1 - h0) * sv;
  };
  return (x, y, i, j, h) => {
    const bayer = BAYER[(j & 3) * 4 + (i & 3)];
    // LA GLACE : quatre tons tramés, un bruit doux, l'ombre de la bande sur le premier mètre.
    const ombre = Math.max(0, 1 + h / 0.9);
    // Larges aplats froids, sans grain aléatoire pixel par pixel : les patineurs restent le point focal.
    const grain = grainDeGlace(i, j);
    const t = clampN(0.38 + (bruit(x / 3, y / 3) - 0.5) * 0.32 + (2 - grain) * 0.24 + ombre * 1.7, 0, 2.99);
    let col = C.glace[Math.floor(t) + (t % 1 > bayer ? 1 : 0)] || C.glace[3];
    const ax = Math.abs(x), ay = Math.abs(y);
    const dansEnclave = ax < LIGNE_BUT && ax > LIGNE_BUT - FILET.enclave && Math.hypot(ax - LIGNE_BUT, y) < FILET.enclave;
    if (dansEnclave) col = Math.hypot(ax - LIGNE_BUT, y) > FILET.enclave - 2 * ep ? C.rouge : bayer < 0.3 ? C.enclaveClair : C.enclave;
    // Les lignes : la rouge du centre et les bleues (quatre pixels, bordées d'un pixel sombre), les lignes des buts.
    if (ax < 0.15) col = ax > 0.15 - px ? C.rougeSombre : C.rouge;
    if (Math.abs(ax - BLEUE) < 0.15) col = Math.abs(ax - BLEUE) > 0.15 - px ? C.bleuSombre : C.bleu;
    if (Math.abs(ax - LIGNE_BUT) < ep && ay < Y - 0.4) col = C.rouge;
    // LE TRAPÈZE derrière chaque filet (le lot 5, `GARDIEN.jouer.trapeze`) : hors de lui, le gardien ne joue pas la rondelle.
    if (ax > LIGNE_BUT) { const [a, b] = GARDIEN.jouer.trapeze; if (Math.abs(ay - (a + (b - a) * (ax - LIGNE_BUT) / (X - LIGNE_BUT))) < ep) col = C.rouge; }
    // Les cercles et les points (seulement près d'eux : la boucle passe sur chaque pixel).
    if (ax < POINT.r + 0.1 && ay < POINT.r + 0.1) { if (anneau(x, y, 0, 0, POINT.r, ep)) col = C.bleu; if (Math.hypot(x, y) < 0.16) col = C.bleu; }
    if (ay > POINT.y - POINT.r - 0.7 && ay < POINT.y + POINT.r + 0.7 && (Math.abs(ax - POINT.x) < POINT.r + 0.7 || Math.abs(ax - POINT.neutre) < 0.4)) for (const sx of [1, -1]) for (const sy of [1, -1]) {
      if (anneau(x, y, sx * POINT.x, sy * POINT.y, POINT.r, ep)) col = C.rouge;
      // les traits de mise en jeu, de chaque côté du cercle
      const dx = Math.abs(x - sx * POINT.x), dy = Math.abs(y - sy * POINT.y);
      if (dx > 0.3 && dx < 0.3 + 2 * ep && dy > POINT.r - 0.05 && dy < POINT.r + 0.6) col = C.rouge;
      if (Math.hypot(x - sx * POINT.x, y - sy * POINT.y) < 0.3) col = C.rouge;
      if (Math.hypot(x - sx * POINT.neutre, y - sy * POINT.y) < 0.3) col = C.rouge;
    }
    return col;
  };
}
/* La glace vue de haut, sans rien autour : ce que le plan d'ensemble et les caméras en relief filment. */
let vueDeHaut = null;   // une fois par match : la repeindre à chaque sifflet figeait l'image
function glaceDeHaut() {
  const C = TONS_GLACE(), cle = Object.values(C).join();
  if (vueDeHaut?.cle === cle) return vueDeHaut;
  const n = Math.round(1 / PIXEL), nx = 2 * Math.ceil((L / 2 + GRADINS) * n), ny = 2 * Math.ceil((W / 2 + GRADINS) * n), data = new Uint8ClampedArray(nx * ny * 4), surface = peintreDeGlace(n, C);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5 - nx / 2) / n, y = (j + 0.5 - ny / 2) / n, h = horsGlace(x, y), o = (j * nx + i) * 4;
    if (h < 0) data.set(surface(x, y, i, j, h), o);
    data[o + 3] = 255;
  }
  return vueDeHaut = { cle, data, nx, ny, n };
}
/* La hauteur de ce qui est debout autour de la glace : la bande et ses vitres, les gradins qui montent. Au bout de près,
   tout est aplati (`debout`), comme dans les jeux de hockey : rien ne cache la glace, on y voit la bande de haut. */
function hauteurAutour(l, d) {
  if (d < 0) return 0;
  if (d < VITRE.vitre) return HAUT.bande * leve(G, l);
  return (HAUT.gradins + (d - VITRE.vitre) * HAUT.pente) * leve(G, l);
}
/*
 * L'ARÉNA EN PLONGÉE, au grain des joueurs (JP, 23 déc. 2026 : *Uniformiser la glace avec le style des joueurs* ; 28 déc. : tout le reste
 * aussi) : js/glace-decor.js peint la glace et ce qui l'entoure à `FIN` pixels par mètre, une fois par match. Puis les marques des lames,
 * l'éclairage, l'écusson, les buts. La foule se pose par-dessus, pose par pose (`asseoirLaFoule`).
 */
const FIN = 2 / PIXEL;
const MARQUES_DE_LAMES = { nombre: 420, long: [0.6, 3.2], courbe: 0.55 };   // sur toute la glace ; m ; rad par m, au plus
const TONS_GLACE = () => { const T = { ...PAL, glace: lieuDIci().glace || PAL.glace }; return Object.fromEntries(['glace', 'rouge', 'rougeSombre', 'bleu', 'bleuSombre', 'enclave', 'enclaveClair'].map(k => [k, Array.isArray(T[k]) ? T[k].map(hex) : hex(T[k])])); };
/* Le lieu du match : ses tons, ses annonces, son air (js/glace-lieux.js). */
const lieuDIci = () => { const k = lieuDuMatch(choix?.[locaux]?.saison, choix?.lieu); return { cle: k, ...LIEUX[k] }; };
let arena = null;   // une seule à la fois : { cle, c, w, h, places, habit, planche }
/* LES ANNONCES DE LA BANDE : le jeu, le club de la place, son écusson, tour à tour. Aucune vraie marque. */
function affiches() {
  const faites = new Map(), [un, deux] = couleurs[locaux].tribune, nom = (noms[locaux] || '').toUpperCase(), w = Math.round(PANNEAU * FIN);
  const { bande } = lieuDIci(), blanche = ['#f3f2ec', un, null], noire = '#0c0f1a';
  const SUITE = bande === 'nue' ? [blanche] : bande === 'ecran' ? [[un, '#ffffff', nom], [noire, '#ffffff', 'CAP 82-0'], [un, '#ffffff', ''], [noire, '#f0c419', '82-0'], [un, '#ffffff', nom], [noire, '#ffffff', 'SUR GLACE']] : [['#f3f2ec', un, nom], [un, '#f3f2ec', 'CAP 82-0'], ['#f3f2ec', '#1d2230', 'SUR GLACE'], ['#1d2230', '#f0c419', '82-0'], ['#f3f2ec', un, ''], [un, '#f3f2ec', nom], ['#f3f2ec', '#c8102e', 'CAP 82-0'], ['#123479', '#f3f2ec', '82 MATCHS']];
  return (k, h) => {
    const [fond, encre, mot] = SUITE[k % SUITE.length], cle = `${k % SUITE.length}/${h}`;
    if (faites.has(cle)) return faites.get(cle);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }), im = ecusson?.im;
    g.fillStyle = '#f3f2ec'; g.fillRect(0, 0, w, h); g.fillStyle = fond; g.fillRect(5, 0, w - 10, h);
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 ${Math.round(h * (/[À-Ý]/.test(mot) ? 1.06 : 1.3))}px "Barlow Condensed", sans-serif`;   // un accent demande sa place au-dessus de la lettre
    if (mot) g.fillText(mot, w / 2, h * 0.96, w - 20);
    else if (mot === '' && im?.complete && im.naturalWidth) { const l = Math.round(h * im.naturalWidth / im.naturalHeight); g.imageSmoothingQuality = 'high'; for (const x of [0.25, 0.5, 0.75]) g.drawImage(im, Math.round(w * x - l / 2), 0, l, h); }
    const a = { data: g.getImageData(0, 0, w, h).data, w, h };
    faites.set(cle, a);
    return a;
  };
}
function fondDeGlace() {
  const logo = ecusson && ecusson.im.complete && ecusson.im.naturalWidth ? ecusson.code : '';
  const series = !!(etat.match && etat.match.series), cle = `${locaux}|${couleurs.A.tribune}|${couleurs.B.tribune}|${logo}|${G.cle}|${series}|${lieuDIci().cle}`, lieu = lieuDIci();
  if (arena?.cle === cle) return arena;
  const C = TONS_GLACE(), { data, w, h, nue } = peindreLeDecor({ G, n: FIN, surface: peintreDeGlace(FIN, C), affiche: affiches(), locaux: couleurs[locaux].tribune, clubs: ['A', 'B'].map(eq => couleurs[eq].tribune[0]), estNue: c => C.glace.includes(c), lieu });
  // les marques des lames : un creux bleuté et son bord clair, jamais sur un trait peint
  const { nombre, long, courbe } = MARQUES_DE_LAMES, creux = hex('#cfe1ee'), bord = hex('#ffffff');
  for (let i = 0; i < nombre; i++) {
    let x = (hache(i, 1) - 0.5) * L, y = (hache(i, 2) - 0.5) * W, cap = hache(i, 3) * 2 * Math.PI;
    const vire = (hache(i, 4) - 0.5) * 2 * courbe, bout = long[0] + hache(i, 5) * (long[1] - long[0]);
    for (let m = 0; m < bout; m += 0.7 / FIN) {
      cap += vire * 0.7 / FIN; x += Math.cos(cap) * 0.7 / FIN; y += Math.sin(cap) * 0.7 / FIN;
      const j = Math.floor(travers(G, x, y) * FIN + w / 2), r = Math.floor((G.pMax - enLong(G, x, y) * G.cos) * FIN), o = r * w + j;
      if (j < 0 || j >= w || r < 0 || r >= h - 1 || !nue[o]) continue;
      data.set(creux, o * 4); if (nue[o + w]) data.set(bord, (o + w) * 4);
    }
  }
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.putImageData(new ImageData(data, w, h), 0, 0);
  eclairer(g, w, h, FIN, lieu);
  // L'ÉCUSSON DES LOCAUX au centre (JP : *logo de l'équipe à domicile dans le centre de la glace*), droit pour qui regarde, jamais
  // étiré (JP, 17 déc. 2026 : *pas squash le logo central*) : la plongée est déjà faite, il se pose à ses proportions.
  if (logo) {
    const im = ecusson.im, k = Math.min(1 / im.naturalWidth, 1 / im.naturalHeight) * 6.4 * FIN, lw = Math.round(im.naturalWidth * k), lh = Math.round(im.naturalHeight * k);
    g.globalAlpha = 0.5; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(im, Math.round((w - lw) / 2), Math.round(G.pMax * FIN - lh / 2), lw, lh);
    g.globalAlpha = 1;
  }
  for (const sg of [1, -1]) dessinerBut(g, sg, w);
  const places = placesDeFoule(G);
  for (const q of places) { q.px = Math.round(travers(G, q.x, q.y) * FIN + w / 2) - PARTISAN.l / 2; q.py = Math.round((G.pMax - enLong(G, q.x, q.y) * G.cos - q.z * G.sin) * FIN) - PARTISAN.h; }
  arena = { cle, c, w, h, places, habit: habitDeFoule({ locaux: couleurs[locaux].tribune, visiteurs: couleurs[locaux === 'A' ? 'B' : 'A'].tribune, series, lieu }), planche: null };
  return arena;
}
/* Le dessin d'un partisan dans une pose, sur la planche de ce match : une case par dessin, faite à la première demande. Les cases neuves se
   peignent en mémoire et vont au canevas d'un seul coup, juste avant qu'on copie la première : une à la fois, la foule figeait l'image. */
const CASES = { cols: 50, rangs: 56 };
function caseDe(f, q, pose) {
  const d = f.habit(q, pose);
  if (!f.planche || (!f.planche.ou.has(d.cle) && f.planche.ou.size >= CASES.cols * CASES.rangs)) {   // pleine : on repart à neuf
    const c = document.createElement('canvas'); c.width = CASES.cols * PARTISAN.l; c.height = CASES.rangs * PARTISAN.h;
    f.planche = { c, im: new ImageData(c.width, c.height), ou: new Map(), posees: 0 };
  }
  const { im, c, ou } = f.planche;
  if (!ou.has(d.cle)) {
    const k = ou.size;
    d.peindre(im.data, im.width, im.height, k % CASES.cols * PARTISAN.l, Math.floor(k / CASES.cols) * PARTISAN.h); ou.set(d.cle, k);
  }
  const k = ou.get(d.cle);
  return { im: c, k, sx: k % CASES.cols * PARTISAN.l, sy: Math.floor(k / CASES.cols) * PARTISAN.h, haut: d.haut };
}
function poserLesCases({ planche: p }) {
  const de = Math.floor(p.posees / CASES.cols) * PARTISAN.h, a = Math.ceil(p.ou.size / CASES.cols) * PARTISAN.h;
  p.c.getContext('2d').putImageData(p.im, 0, 0, 0, de, p.c.width, a - de); p.posees = p.ou.size;
}
/* LA FOULE D'UN BUT, d'avance : quelques dessins par image pendant que le jeu roule, en mémoire seulement ; le but n'a plus qu'à les poser. */
const DAVANCE = { poses: ['fete0', 'fete1'], parImage: 6 };
function dessinerDavance(f) {
  f.davance ??= 0;
  for (let n = 0; n < DAVANCE.parImage && f.davance < f.places.length * DAVANCE.poses.length; n++, f.davance++) caseDe(f, f.places[f.davance % f.places.length], DAVANCE.poses[Math.floor(f.davance / f.places.length)]);
}
/* Un partisan sur `g`, `r` pixels d'écran par pixel de dessin ; `coupe` : combien de ses rangées, du haut. */
function asseoir(g, f, q, pose, r, x0, y0, coupe = PARTISAN.h) {
  const { im, k, sx, sy, haut } = caseDe(f, q, pose);
  if (k >= f.planche.posees) poserLesCases(f);
  const x = Math.round(x0 + q.px * r), y = Math.round(y0 + (q.py - haut) * r);
  g.drawImage(im, sx, sy, PARTISAN.l, coupe, x, y, Math.round(x0 + (q.px + PARTISAN.l) * r) - x, Math.round(y0 + (q.py - haut + coupe) * r) - y);
}
/* Filets en pixels indexés, deux vues. La bouche et les poteaux ont pour ancre la ligne physique. */
function dessinerBut(g, sg, w) {
  // le filet vu par la caméra : un point à (dx, dy, z) de sa bouche, à droite et en haut de l'écran
  const f = filetIndexe(FILET, sg, FIN, (dx, dy, z) => [travers(G, dx, dy), enLong(G, dx, dy) * G.cos + z * G.sin]);
  const im = imageAccessoire('filet:' + sg + G.cle, f.rangs, {
    d: PAL.rougeSombre, r: PAL.rouge, l: '#ffbd9c', s: '#899db0', w: PAL.maille, m: '#9eafc3',
  });
  const x = travers(G, sg * LIGNE_BUT, 0) * FIN + w / 2, y = (G.pMax - enLong(G, sg * LIGNE_BUT, 0) * G.cos) * FIN;
  g.imageSmoothingEnabled = false;
  g.drawImage(im, Math.round(x) - f.ancre[0], Math.round(y) - f.ancre[1]);
}
/* La glace À L'ÉCHELLE DE L'ÉCRAN : agrandie et tournée une fois (à chaque changement d'échelle), pour qu'une image ne
   fasse qu'une copie un pour un, en pixels de l'appareil — rien à agrandir soixante fois par seconde. */
let fondEcran = null;   // { kd, source, w, h, prets: une pose → son canevas }
const POSES_PRETES = 3;   // l'assise et les deux temps du moment : pas un canevas d'écran par pose, un téléphone n'en garde pas sept
function glaceALEchelle(pose) {
  const f = fondDeGlace(), kd = cam.k * taille.dpr, r = kd / FIN;
  if (!fondEcran || fondEcran.kd !== kd || fondEcran.source !== f) fondEcran = { kd, source: f, w: Math.round(f.w * r), h: Math.round(f.h * r), prets: new Map() };
  const { w, h, prets } = fondEcran;
  if (!prets.has(pose)) {
    // la place de la plus vieille, sauf l'assise, qui revient toujours
    let c = null;
    if (prets.size >= POSES_PRETES) { const vieille = [...prets.keys()].find(k => k !== 'assise'); c = prets.get(vieille); prets.delete(vieille); }
    if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; }
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(f.c, 0, 0, w, h);
    if (usure && usure.cle === G.cle) g.drawImage(usure.c, 0, 0, w, h);
    const autre = autreTemps(pose);
    for (const q of f.places) { caseDe(f, q, pose); if (autre && q.vif) caseDe(f, q, autre); }   // les dessins d'abord, ceux qui bougeront aussi ; la planche ensuite, d'un coup
    for (const q of f.places) asseoir(g, f, q, pose, r, 0, 0);
    prets.set(pose, c);
  }
  fondEcran.pose = pose;
  return { im: prets.get(pose), w, h, places: f.places, pose, decor: f, r };
}
/*
 * LA FOULE QUI NE TIENT PAS EN PLACE (`agite`, js/glace-foule.js) : par-dessus les gradins déjà peints, la tête et les épaules de ceux qui
 * bougent, dans leur autre dessin (`autreTemps`). Quelques petites copies par image, seulement ceux qu'on voit. Qui bouge se
 * retire dix fois par seconde, pas à chaque image : le tirage, spectateur par spectateur, coûtait plus que les copies.
 */
let agites = { t: -1, f: null, l: [] };
function animerLaFoule(f, x0, y0, now) {
  const autre = autreTemps(f.pose), arret = !!(etat.arret || etat.mej);
  if (!autre || calme) return;
  dessinerDavance(f.decor);
  cx.imageSmoothingEnabled = false;
  const t = Math.floor(now / 100);
  if (agites.t !== t || agites.f !== f.places) agites = { t, f: f.places, l: f.places.filter(q => q.vif && agite(q, now, arret)) };
  for (const q of agites.l) {
    const x = x0 + q.px * f.r, y = y0 + q.py * f.r;
    if (x + PARTISAN.l * f.r < 0 || y + PARTISAN.h * f.r < 0 || x > canvas.width || y > canvas.height) continue;
    asseoir(cx, f.decor, q, autre, f.r, x0, y0, 24);
  }
}
/*
 * L'USURE DE LA GLACE (js/glace-lumiere.js) : une couche transparente au grain de la surface, où chaque lame laisse son trait ;
 * remise à neuf à chaque période. Une couche de plus à copier à chaque image coûtait 40 % de fil principal sans carte graphique : les
 * traits vont donc aussi droit sur la glace déjà mise à l'échelle (`fondEcran`), mais PAR LOTS, toutes les `LOT` images. Écrire
 * dans un canevas grand comme l'écran juste après l'avoir montré le fait recopier au complet par la carte graphique (JP, 29 déc. 2026 :
 * *moins de lag sur tablette ou cell*) ; en attendant leur lot, les traits frais se peignent à l'écran. En reprise, rien ne se marque.
 */
const LOT = 30;
let usure = null;   // { c, g, cle, periode, ou: joueur → où était sa dernière marque, frais: ses traits pas encore posés, age: en images }
function userLaGlace() {
  const P = etat.match ? etat.match.periode : 0;
  if (!usure || usure.cle !== G.cle) { const c = document.createElement('canvas'); c.width = Math.round(2 * G.demiTravers * FIN); c.height = Math.round((G.pMax - G.pMin) * FIN); usure = { c, g: c.getContext('2d'), cle: G.cle, periode: P, ou: new Map(), frais: [], age: 0 }; }
  const { c, g, ou } = usure;
  if (usure.periode !== P) { g.clearRect(0, 0, c.width, c.height); usure.periode = P; ou.clear(); usure.frais = []; fondEcran = null; }
  for (const s of etat.patineurs) {
    if (!s.surGlace) { ou.delete(s.id); continue; }
    const t = tracer(s, ou.get(s.id)); ou.set(s.id, t.ici);
    if (t.traits.length) usure.frais.push(t);
  }
  if (++usure.age < LOT) return;
  usure.age = 0;
  if (!usure.frais.length) return;
  rayer(g, 1, 0, 0);
  if (fondEcran) for (const t of fondEcran.prets.values()) rayer(t.getContext('2d'), t.width / c.width, 0, 0);
  usure.frais = [];
}
/* Les traits frais sur `g`, `k` pixels par pixel de la couche, le coin de la glace en (x0, y0). */
function rayer(g, k, x0, y0) {
  const { c, frais } = usure, px = (x, y) => [x0 + (travers(G, x, y) * FIN + c.width / 2) * k, y0 + (G.pMax - enLong(G, x, y) * G.cos) * FIN * k];
  g.lineWidth = k;
  for (const frein of [false, true]) {
    g.strokeStyle = frein ? USURE.frein : USURE.creux; g.beginPath();
    for (const t of frais) if (!!t.frein === frein) for (const [a, b, d, e] of t.traits) { g.moveTo(...px(a, b)); g.lineTo(...px(d, e)); }
    g.stroke();
  }
}
/*
 * LES GRADINS CONTINUENT SOUS LES POUCES (24 déc. 2026) : debout, au bout de près, la caméra monte au-dessus des pouces et l'image
 * finissait dans un trou noir, trois rangs sous la bande. Les mêmes rangs reprennent, décalés, et se perdent dans l'ombre.
 */
const RANGS_DE_PRES = 1.7;   // m de gradins repris à la fois, du bas de l'image
function gradinsDePres(x0, y) {
  const F = fondEcran;
  if (y >= canvas.height || G.axe !== 'debout') return;
  if (!F.pres) {   // peints une fois par échelle : une seule copie par image
    const haut = Math.round(RANGS_DE_PRES * cam.k * taille.dpr), n = 5, c = document.createElement('canvas'), im = F.prets.get(F.pose);
    c.width = F.w; c.height = haut * n;
    const g = c.getContext('2d'), d = g.createLinearGradient(0, 0, 0, haut * 3);
    for (let k = 0; k < n; k++) g.drawImage(im, 0, F.h - haut, F.w, haut, (k % 2 ? 1 : -1) * Math.round(0.4 * cam.k * taille.dpr), k * haut, F.w, haut);
    d.addColorStop(0, 'rgba(6,8,12,0.1)'); d.addColorStop(0.4, 'rgba(6,8,12,0.7)'); d.addColorStop(1, 'rgba(6,8,12,0.94)');
    g.fillStyle = d; g.fillRect(0, 0, F.w, c.height);
    F.pres = c;
  }
  cx.drawImage(F.pres, x0, y, F.w, F.pres.height);   // à cinq arguments : la glace seule se pose à trois, et `essai_glace_ecussons` la reconnaît à ça
}
/* Un flash de photo dans les gradins (`flashDePhoto`) : une étoile de pixels, sur quelqu'un qu'on voit. */
let photo = null;   // { k, q } : la place tirée pour ce flash
function photos(places, now) {
  const M = etat.match;
  if (reprise?.images || !M || M.fini || !(etat.mej || M.fusillade)) return;
  const f = flashDePhoto(now, mouvementReduit());
  if (!f) return;
  if (!photo || photo.k !== f.k) {
    const vus = places.filter(q => { const p = ecran(q.x, q.y, q.z); return p.x > 8 && p.y > 8 && p.x < taille.w - 8 && p.y < taille.h - 8; });
    photo = { k: f.k, q: vus[Math.floor(f.lequel * vus.length)] };
  }
  if (!photo.q) return;
  const p = ecran(photo.q.x, photo.q.y, photo.q.z), S = echelle(), x = auPixel(p.x), y = auPixel(p.y);
  cx.fillStyle = COULEURS.blanc; cx.globalAlpha = f.force;
  cx.fillRect(x - 3 * S, y, 7 * S, S); cx.fillRect(x, y - 3 * S, S, 7 * S); cx.fillRect(x - S, y - S, 3 * S, 3 * S);
  cx.globalAlpha = 1;
}
function patinoire() {
  const now = performance.now(), dpr = taille.dpr, o = origine(), lumiere = anims.find(a => a.type === 'lumiere'), F = !reprise?.images && etat.arret && etat.arret.fete;
  const f = glaceALEchelle(etatDeFoule({ match: etat.match, locaux, t: now, reduit: mouvementReduit(),
    but: lumiere ? lumiere.equipe || locaux : F && etat.arret.reste > F.fin ? F.eq : null, arret: !reprise?.images && !!(etat.arret || etat.mej) }));
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const x0 = Math.round(o.e * dpr - f.w / 2), y0 = Math.round((o.f - G.pMax * cam.k) * dpr);
  cx.drawImage(f.im, x0, y0);
  if (usure?.frais.length && usure.cle === G.cle) rayer(cx, f.w / usure.c.width, x0, y0);
  animerLaFoule(f, x0, y0, now);
  gradinsDePres(x0, y0 + f.h);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  photos(f.places, now);
  // LE FILET QUI GONFLE : au but, la maille part vers le fond, puis revient en balançant
  for (const a of anims) if (a.type === 'filet' && !calme && now - a.t0 < a.dur) {
    const u = (now - a.t0) / a.dur, pas = Math.round(Math.cos(u * 3 * Math.PI) * (1 - u) ** 2 * 5) * echelle(), d = versLEcran(a.cote, 0), f = filetIndexe(FILET, a.cote, FIN, (dx, dy, z) => [travers(G, dx, dy), enLong(G, dx, dy) * G.cos + z * G.sin]);
    const im = imageAccessoire('maille:' + a.cote + G.cle, f.rangs, { w: '#ffffff', m: '#cfdbe8' }), q = ecran(a.cote * LIGNE_BUT, 0), k = cam.k / FIN;
    cx.imageSmoothingEnabled = false; cx.drawImage(im, q.x - f.ancre[0] * k + d.dx * pas, q.y - f.ancre[1] * k + d.dy * pas, im.width * k, im.height * k);
  }
  // La lumière du but, sur la vitre derrière chaque filet : rouge et qui clignote après un but.
  const t = Math.max(7 * echelle(), Math.round(0.7 * cam.k));
  for (const s of [1, -1]) {
    const lum = anims.find(a => a.type === 'lumiere' && a.cote === s);
    const allumee = !!lum && Math.sin((performance.now() - lum.t0) / 90) > 0;
    const q = ecran(s * (L / 2 + 0.7), 0, leve(G, enLong(G, s * (L / 2 + 0.7), 0)) > 0.5 ? HAUT.vitre + 0.2 : 0);   // sur la vitre ; au bout de près, aplatie avec elle
    const im = imageAccessoire('voyant:' + allumee, VOYANTS[allumee ? 1 : 0], {
      c: COULEURS.contour, s: '#41414a', a: allumee ? COULEURS.lumiere : COULEURS.lampe, b: '#ffe3b3',
    });
    cx.imageSmoothingEnabled = false;
    cx.drawImage(im, Math.round(q.x - t / 2), Math.round(q.y - t / 2), t, t);
  }
  repereGlace();
  ecussonDuCentre();
}
/* Des bustes tirés de la planche de joueurs : uniquement les joueurs effectivement au banc ou au cachot.
 * Ils sont derrière la bande, assis à leur place, et reprennent la palette et l'écusson de leur club.
 */
function busteDuBanc(eq, banc) {   // le haut de la planche, gardé à sa taille : la planche, elle, sert à toutes
  const cle = `buste/${eq}/${banc}`;
  if (sprites.has(cle)) return sprites.get(cle);
  const c = document.createElement('canvas'); c.width = 64; c.height = 39;
  c.getContext('2d').drawImage(imageDeFoulee(eq, 2, 'repos', banc, GESTES_GLACE.repos[2][2]), -16, -7);   // profils opposés vers la glace
  sprites.set(cle, c);
  return c;
}
// Qui est assis où, avec son numéro : une reprise ne garde que les joueurs sur la glace.
const auxBancs = patineurs => ({ ...occupantsDeBanc(patineurs), assis: patineurs.filter(s => !s.surGlace).map(s => ({ equipe: s.equipe, numero: s.numero, puni: !!s.boxe })) });
function dessinerBancs() {
  if (!etat.match) return;
  const compte = reprise?.images ? bancsReprise : auxBancs(etat.patineurs);
  if (!compte) return;
  cx.setTransform(taille.dpr, 0, 0, taille.dpr, 0, 0);
  cx.imageSmoothingEnabled = false;
  const k = cam.k * 1.8 / 96;
  for (const eq of ['A','B']) for (const type of ['banc','cachot']) {
    const q = compte[eq][type]; if (!q) continue;
    const banc = type === 'banc', sens = eq === 'A' ? -1 : 1;
    const im = lisse || nouveau ? null : busteDuBanc(eq, banc);
    const assis=nouveau && compte.assis.filter(s=>s.equipe===eq && s.puni!==banc);
    const y = (banc ? 1 : -1) * (W / 2 + 1.85);
    for (let i = 0; i < q; i++) {
      const x = sens * (banc ? 2.7 + 10.6 * (i+.5)/q : 1.3 + 3.4 * (i+.5)/q);
      const p = ecran(x, y, hauteurAutour(enLong(G, x, y), horsGlace(x, y)));
      if(nouveau) {
        const dir=(angleEcran(-Math.sign(y)*Math.PI/2)*4/Math.PI+8)%8;
        const echelle=cam.k/64;
        cx.save(); cx.beginPath(); cx.rect(p.x-32*k,p.y-50*k,64*k,50*k); cx.clip();
        nouveau.peindre(cx,96,{x:p.x,y:p.y+53*echelle},couleurs[eq],assis[i].numero,echelle,echelle,0,nouveau.angle(96,dir));
        cx.restore(); continue;
      }
      if (lisse) {   // le banc garde sa taille, mais tire ses images de la réserve des patineurs (`GROSSEUR`) : à deux tailles, elle se refaisait à chaque image
        cx.save(); cx.translate(p.x, p.y); cx.scale(1 / GROSSEUR.joueur, 1 / GROSSEUR.joueur);
        lisse.buste(cx, eq, banc, { x: 0, y: 0 }, cam.k * GROSSEUR.joueur, taille.dpr, etat.patineurs.filter(s => s.equipe === eq && !s.surGlace)[i]?.allure); cx.restore(); continue;
      }
      const w = Math.round(64*k), h = Math.round(39*k);
      cx.drawImage(im, auPixel(p.x-w/2), auPixel(p.y-h), w,h);
    }
  }
}
/* LES PORTES DES BANCS (le lot 3) : sur la bande, aux couleurs du club ; un patineur y sort, le suivant y entre (`porteDuBanc`). */
function portes() {
  if (!etat.match) return;
  cx.setTransform(taille.dpr, 0, 0, taille.dpr, 0, 0);
  cx.lineWidth = Math.max(2, Math.round(0.22 * cam.k));
  for (const eq of ['A', 'B']) {
    const p = porteDuBanc(eq), a = ecran(p.x - BANC.porte, W / 2), b = ecran(p.x + BANC.porte, W / 2);
    cx.strokeStyle = couleurs[eq].club || couleurs[eq].bg;
    cx.beginPath(); cx.moveTo(Math.round(a.x), Math.round(a.y)); cx.lineTo(Math.round(b.x), Math.round(b.y)); cx.stroke();
  }
}
/* Les cercles de la leçon de patinage, sur la glace : le prochain pulse en or, ceux qui sont faits passent au vert. */
function ciblesDeLaLecon(now) {
  if (cinema) { const s = etat.patineurs.find(p => p.id === cinema.vedette); if (s && !etat.arret) rondAuSol(s.x, s.y, 0.95, cinema.faute ? COULEURS.ligne : COULEURS.passe, { ep: 0.2, sol: G.cos }); return; }
  if (!lecon || !lecon.L || !lecon.L.cibles.length) return;
  const prochaine = lecon.L.cibles.find(c => !c.faite), pulse = mouvementReduit() ? 1 : 0.75 + 0.25 * Math.sin(now / 180);
  for (const c of lecon.L.cibles) {
    rondAuSol(c.x, c.y, CERCLE_LECON, c.faite ? COULEURS.vert : COULEURS.passe, { ep: c === prochaine ? 0.22 : 0.14, sol: G.cos, alpha: c.faite ? 0.45 : c === prochaine ? pulse : 0.35 });
  }
}
/*
 * UN ÉCUSSON À DESSINER (JP, 25 déc. 2026, sur son téléphone : *Logo écrasé*). Nos SVG disent leurs proportions (`viewBox`), pas leur taille ;
 * certains navigateurs les dessinent alors dans une page de 300 × 150 en annonçant 225 × 150 : la largeur perd le quart (mesuré sur sa
 * capture). On écrit la taille dans le fichier avant de le charger : tous les navigateurs lisent la même.
 */
async function chargerLEcusson(im, code) {
  const src = `img/logos/${code}.svg`;
  try {
    const t = ctxJeu.dessinDuClub?.(code) || await (await fetch(src)).text(), [, w, h] = t.match(/viewBox="0 0 (\d+) (\d+)"/);
    im.dataset.ecusson = code; im.src = URL.createObjectURL(new Blob([t.replace('<svg ', `<svg width="${w}" height="${h}" `)], { type: 'image/svg+xml' }));
  } catch { im.src = src; }   // hors ligne sans l'écusson en réserve : tel quel, ou rien
}
/* L'écusson des locaux se charge une fois ; la glace se refait quand il arrive. */
let ecusson = null;   // { code, im }
function ecussonDuCentre() {
  const code = etat.match && ctxJeu.ecusson(etat.equipes[locaux].tag, choix[locaux] && choix[locaux].saison);
  if (!code) return;
  if (!ecusson || ecusson.code !== code) { const im = new Image(); chargerLEcusson(im, code); ecusson = { code, im }; }
}

/* L'échelle d'un sprite à l'écran : un nombre entier de pixels de l'appareil par pixel de sprite. */
const echelle = () => Math.max(1, Math.round(cam.k * PIXEL * taille.dpr)) / taille.dpr;
/* L'angle d'un cap sur l'écran (y vers le bas), selon la vue. */
const angleEcran = cap => { if (!relief || !ici) return angleSurLEcran(G, cap); const p = surLePlan(relief, ici.x, ici.y), q = surLePlan(relief, ici.x + 0.5 * Math.cos(cap), ici.y + 0.5 * Math.sin(cap)); return Math.atan2(q.y - p.y, q.x - p.x); };
/* La direction d'un cap, en huitièmes de tour de l'écran (0 = vers la droite), ou en quarts pour le gardien. */
const directionDe = (cap, n = DIRECTIONS) => ((Math.round(angleEcran(cap) / (2 * Math.PI) * n) % n) + n) % n;
/* L'arbitre décoratif n'est ni un patineur ni une collision du moteur. */
function corpsDeGlace(e) {
  return [...e.patineurs.filter(s => s.surGlace), ...e.gardiens.filter(g => !g.retire)];
}
const MEMOIRES = [{}, {}, {}, {}];   // la mémoire de leur dessin : une reprise en montre des copies
const PALETTE_JUGE = { ...PALETTE_ARBITRE, 4: PALETTE_ARBITRE[0], 7: PALETTE_ARBITRE[6] };   // le juge de lignes n'a pas le brassard orange
/* Le signal de cet officiel, ou rien : l'arbitre du jeu lève le bras ou montre le filet ; le juge de lignes `qui` lève le sien au hors-jeu. */
const signalDe = (a, now) => !reprise?.images && !a.bout && anims.findLast(v => v.type === 'signalArbitre' && (v.qui ? v.qui === a : a.role === 'arbitre') && now - v.t0 < v.dur);
const imageDOfficiel = (role, pose, pas) => imageAccessoire(role + ':' + pose, pas ? pas.rangs : ATLAS_ARBITRE[pose], role === 'juge' ? PALETTE_JUGE : PALETTE_ARBITRE);
function dessinerOfficiel(a, i, now) {
  const dir = directionDe(a.cap), vues = [2, 1, 0, 1, 2, 3, 4, 3];
  let pose = vues[dir], miroir = dir >= 3 && dir <= 5, pas = null;
  const signal = signalDe(a, now), qui = a.role;
  if (signal) { pose = signal.pose; miroir = pose === 8 && travers(G, etat.rondelle.x, etat.rondelle.y) > travers(G, a.x, a.y); }
  else if (relief && !lisse && !nouveau && a.vitesse > 1) {   // quatre temps de patin, dans chacune des vues ; plus vite quand il file
    const temps = calme ? 0 : Math.floor(now / (a.vitesse > 4 ? 110 : 150)) % 4;
    pas = pasDArbitre(ATLAS_ARBITRE, pose, temps);
    pose = `pas${pose}-${temps}`; miroir = miroir !== pas.retourne;
  }
  // Quand le jeu traverse sa place, il s'efface légèrement : aucun obstacle fantôme.
  // En relief, il s'efface aussi devant ce qu'il cache : la rondelle ou ton joueur, juste derrière lui dans l'image.
  const cache = q => { if (!q) return false; const o = ecran(a.x, a.y), p = ecran(q.x, q.y); return p.y < o.y + 2 && o.y - p.y < 2.4 * cam.k && Math.abs(o.x - p.x) < cam.k; };
  const distance = etat.arret || etat.mej ? 9 : relief && (cache(etat.rondelle) || etat.humains.some(eq => cache(etat.patineurs.find(s => s.id === etat.controles[eq])))) ? 0.75 : Math.min(Math.hypot(a.x - etat.rondelle.x, a.y - etat.rondelle.y), ...corpsDeGlace(etat).map(c => Math.hypot(c.x-a.x,c.y-a.y)));
  if(nouveau) {
    cx.save(); cx.globalAlpha=clampN((distance-.45)/1.2,.12,1);
    nouveau.officiel(cx,ecran(a.x,a.y),cam.k*GROSSEUR.joueur,qui,dir,signal?.pose,miroir,calme ? 0 : a.vitesse,etat.instantNeuf ?? now);
    cx.restore(); return;
  }
  if (lisse) {
    cx.save(); cx.globalAlpha = clampN((distance - .45) / 1.2, .12, 1);
    // un signal se fait face à nous, le bras du côté du but ; sinon il regarde où il va
    lisse.officiel(cx, MEMOIRES[i], qui, lisse.arbitre(a, now, signal?.pose, signal ? now - signal.t0 : 0), { k: cam.k * GROSSEUR.joueur, cuit: tailleCuite(), dpr: taille.dpr, p: ecran(a.x, a.y), angle: signal ? Math.PI / 2 : angleEcran(a.cap), miroir: signal ? miroir : false });
    cx.restore(); return;
  }
  if (!relief) {
    const temps = calme || a.vitesse <= 1 ? null : Math.floor(now / (a.vitesse > 4 ? 110 : 150)) % 4;
    cx.save(); cx.globalAlpha = clampN((distance - .45) / 1.2, .12, 1);
    officielIllustre(cx,qui,dir,signal?.pose,miroir,temps,ecran(a.x,a.y),cam.k*GROSSEUR.joueur);
    cx.restore(); return;
  }
  const im = imageDOfficiel(qui, pose, pas);
  const p = ecran(a.x, a.y), k = cam.k * 2.25 * GROSSEUR.joueur / im.height;
  cx.save(); cx.globalAlpha = clampN((distance - .45) / 1.2, .12, 1);
  cx.imageSmoothingEnabled = false;
  ellipseAuPixel(p.x, p.y, k * 10, k * 3, COULEURS.ombreSprite, { alpha: cx.globalAlpha });
  cx.globalAlpha = clampN((distance - .45) / 1.2, .12, 1);
  cx.translate(auPixel(p.x), auPixel(p.y)); if (miroir) cx.scale(-1,1);
  cx.drawImage(im, -Math.round(ANCRE_ARBITRE[0] * k), -Math.round(ANCRE_ARBITRE[1] * k), Math.round(im.width * k), Math.round(im.height * k));
  cx.restore();
}
/* Le corps, en pixels d'écran : son sprite dans sa pose et sa direction, les patins au point du patineur, aligné sur la grille, sans lissage. */
function corps(x, y, eq, genre, pose, dir, cote) {
  const im = spriteDe(eq, genre, pose, dir, cote);
  const S = echelle(), p = ecran(x, y);
  cx.imageSmoothingEnabled = false;
  cx.drawImage(im, auPixel(p.x) - ANCRE[0] * S, auPixel(p.y) - ANCRE[1] * S, LARGEUR * S, HAUTEUR * S);
}

/*
 * LES ANIMATIONS (JP : *animations, etc.*) : la foulée du sprite, le bâton qui se charge en arrière et fouette en
 * avant au tir, la poussée de la passe, l'allongé du harpon, la chute (le sprite couché, le bâton par terre),
 * l'étoile d'un impact et l'arrêt sur image, la secousse de l'écran, le papillon du gardien, la lumière du but et
 * le flash, la rondelle qui tombe à la mise en jeu, le nom du porteur à la prise.
 */
/*
 * LA TAILLE DES JOUEURS SUR LA PATINOIRE (JP, 22 déc. 2026 : « Joueurs plus gros », « Grossir Les joueurs sur la taille de
 * patinoire ») : la part dont le DESSIN est agrandi, en Pixels comme en Lisse ; la glace, la caméra et le moteur (les portées,
 * les contacts) ne bougent pas. Tout ce qui tient au corps suit : son ombre, son rond, l'anneau du receveur, la flèche. Le
 * bâton se trace toujours jusqu'à la lame du moteur, donc la rondelle reste dessus. LE GARDIEN reste à 1 : son dessin (1,88 m
 * en garde, 2,2 m en papillon) est la largeur qu'il couvre (`GARDIEN.demi`, 2 m) ; à 1,25 il paraîtrait boucher tout le filet.
 */
const GROSSEUR = { joueur: 1.25, gardien: 1, haut: 1.86 };   // `haut` : la hauteur dessinée d'un patineur à 1, m
/*
 * LA TAILLE ET LE POIDS DESSINÉS (JP, 23 déc. 2026 : *varier taille des sprites selon taille et poids* ; choix de l'assistant,
 * délégué par JP). Au dessin seulement : le rayon, la portée du bâton, les contacts et les boîtes du moteur ne bougent pas.
 * La taille (`hgt`, pouces) fait la hauteur : l'écart à `moyen` (6 pi 1 po) compté `exagere` fois, pour qu'un petit se
 * distingue d'un géant sur un téléphone (le vrai écart, ±8 %, ne se voyait pas), entre `bas` et `haut`. Le poids pour la taille
 * (`wgt` contre `livres` lb à 6 pi 1 po, au carré de la taille) fait la carrure, compté `carrure` fois, entre `mince` et
 * `large`. Une mesure absente : la taille normale, rien d'inventé. Les gardiens restent à 1 : leur dessin est ce qu'ils couvrent.
 * Le dessin s'étire autour des patins (les patins au sol) ; le bâton va toujours à la lame du moteur (la rondelle dessus).
 */
export const GABARIT = { moyen: 73, exagere: 2, bas: 0.86, haut: 1.16, livres: 200, carrure: 1.5, mince: 0.88, large: 1.14 };
export function gabaritDessine(hgt, wgt) {
  const G = GABARIT, h = hgt > 0 ? clampN(1 + G.exagere * (hgt - G.moyen) / G.moyen, G.bas, G.haut) : 1;
  const attendu = G.livres * ((hgt > 0 ? hgt : G.moyen) / G.moyen) ** 2;
  const c = wgt > 0 ? clampN(1 + G.carrure * (wgt / attendu - 1), G.mince, G.large) : 1;
  return { sx: +(h * c).toFixed(3), sy: +h.toFixed(3) };
}
/* Le gabarit d'un patineur sur la glace (une reprise ou un match gardé d'avant : 1). */
const gabaritDe = s => {
  if (!s?.gabarit || s.gardien) return { sx: 1, sy: 1 };
  if (!nouveau) return s.gabarit;
  // Nouveau : les deux tiers de l'écart, en taille comme en carrure (30 déc. 2026 : à 40 %, et 5 % au plus, tout le monde avait la même taille).
  const part = v => clampN(1 + (v - 1) * .66, .9, 1.12);
  return { sx: part(s.gabarit.sx), sy: part(s.gabarit.sy) };
};
/* Sous les patineurs, sur la glace (en mètres) : l'anneau de celui que tu contrôles, l'arc de la charge. */
/*
 * LE NOM SUR LA GLACE, UNE SECONDE (JP, 22 déc. 2026 : « Remettre le nom du porteur de rondelles et joueur actif et les
 * badges » ; sur carte : « Une seconde »). À la prise de la rondelle (les deux clubs, une passe reçue aussi) et quand le
 * joueur que tu diriges change, son nom, l'icône de son badge devant, `NOM` ms. Il revient après son retrait du 21 déc. (il
 * tombait sur ton curseur ou sur le gardien à l'instant d'un but) avec une place choisie (`nomsSurLaGlace`) : jamais sur la
 * rondelle, un filet, un gardien ni un curseur, jamais sur un autre nom, dans l'écran ; il part au but et au coup de sifflet.
 */
const NOM = 1200;        // ms
const BADGE_POLICE = '600 12px "Noto Emoji"';   // l'icône du badge devant le nom, en pictogramme monochrome
const NOM_POLICE = '400 11px "Bungee", monospace';
/*
 * LE NOM DE TES COÉQUIPIERS, QUAND TON CLUB A LA RONDELLE (JP, 30 déc. 2026 : *que les joueurs soient plus facile à distinguer* ; sur
 * carte : « Qui est qui dans mon club », puis « Nom, quand on a la rondelle ») : petit, sans boîte, sous les patins, pour savoir à qui
 * on passe. Jamais en défense, à l'arrêt ni en reprise ; jamais sur ce qu'évitent les autres noms, ni à moins de `loin` px d'un autre
 * joueur, qu'on croirait nommé : sans place, il s'efface. Il garde sa place d'une image à l'autre tant qu'elle est libre, et vient et part en fondu (`fondu` ms). Libre, la rondelle est
 * encore à ton club `garde` ms : une passe n'éteint rien. Chaque mot se peint une fois (`etiquetteDe`), puis se copie.
 */
const EQUIPIER = { police: '400 9px "Bungee", monospace', haut: 13, loin: 6, fondu: 160, garde: 1500 };
const etiquettes = new Map(), equipiers = new Map();   // mot → son canevas ; joueur → { place, alpha }
let possession = { eq: null, t: 0 }, equipiersPoses = [], equipiersVus = 0;
const largeurDe = mot => { const avant = cx.font; cx.font = EQUIPIER.police; const l = Math.ceil(cx.measureText(mot).width) + 6; cx.font = avant; return l; };
function etiquetteDe(mot, large) {
  const cle = mot + taille.dpr;
  let im = etiquettes.get(cle);
  if (!im) {
    im = document.createElement('canvas'); const g = im.getContext('2d'), d = taille.dpr;
    im.width = Math.ceil(large * d); im.height = Math.ceil(EQUIPIER.haut * d);
    g.setTransform(d, 0, 0, d, 0, 0); g.font = EQUIPIER.police; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 3.5; g.strokeStyle = COULEURS.contour; g.strokeText(mot, 3, EQUIPIER.haut / 2); g.fillStyle = COULEURS.blanc; g.fillText(mot, 3, EQUIPIER.haut / 2);
    if (document.fonts.check(EQUIPIER.police)) etiquettes.set(cle, im);   // la police pas encore là : on repeindra
  }
  return im;
}
/* Ton club a la rondelle : son porteur, ou elle est libre depuis peu et il l'avait. */
function clubEnPossession(now) {
  const q = etat.rondelle.porteur, eq = q && etat.patineurs.find(s => s.id === q)?.equipe;
  if (eq) possession = { eq, t: now };
  return now - possession.t < EQUIPIER.garde ? possession.eq : null;
}
/*
 * LE JOUEUR DESSINÉ, en mètres à l'échelle de la caméra, avant `GROSSEUR` (le sprite : 32 pixels au-dessus des patins, `ANCRE` de js/sprites.js ;
 * une constante, pas le sprite lui-même : un autre dessin des patineurs garde la même place) : le haut du casque, la
 * demi-largeur du corps, le casque, les patins.
 */
const DESSIN = { tete: 32 * PIXEL, demi: 10 * PIXEL, casque: 12 * PIXEL, pied: 4 * PIXEL };
/* La pointe de la flèche de ton joueur, px CSS : elle monte avec le corps (`GROSSEUR`). `p` : ses patins à l'écran. */
const auDessus = (s, p) => p.y - (s.rayon + (GROSSEUR.joueur * gabaritDe(s).sy - 1) * GROSSEUR.haut) * cam.k - (relief ? 1.25 * cam.k + 6 : 42);
/* Le corps d'un patineur à l'écran (px CSS), et son casque. */
function silhouette(s) { return surPlace(s.x, s.y, () => corpsAlEcran(s)) || corpsAlEcran(s); }
function corpsAlEcran(s) {
  const g = gabaritDe(s), p = ecran(s.x, s.y), k = cam.k * GROSSEUR.joueur * g.sy, kx = cam.k * GROSSEUR.joueur * g.sx, haut = p.y - DESSIN.tete * k;
  return { x0: p.x - DESSIN.demi * kx, y0: haut, x1: p.x + DESSIN.demi * kx, y1: p.y + DESSIN.pied * k,
    tete: { x0: p.x - DESSIN.demi * kx * 0.7, y0: haut, x1: p.x + DESSIN.demi * kx * 0.7, y1: haut + DESSIN.casque * k } };
}
const MARQUE = { rayon: 0.9, sol: 0.72, cercle: 0.14, couleur: 0.24, fleche: 9, halo: 0.62, ombre: 0.1, bord: 0.07, souffle: 0.3 };   // l'ellipse de ton joueur, m ; raccourcie en travers de l'écran comme la profondeur du sol des sprites (PROFONDEUR de scripts/sprites/rendu.mjs)
function marques(s) {
  const toi = Object.values(etat.controles).includes(s.id);
  // TON JOUEUR : une ellipse au sol, aux couleurs de son club, sous ses patins (JP : *gros rond ombre en dessous, couleur de
  // l'équipe*) ; à plat comme le sol des sprites (`MARQUE`), et à moitié transparente : le joueur, lui, reste devant.
  if (toi) {
    const c = couleurs[s.equipe];
    const R = MARQUE.rayon * GROSSEUR.joueur, demi = MARQUE.cercle / 2, teinte = c.club || c.bg;
    // le rond EST à la couleur du club (JP, 24 déc. 2026 : *rond sous le joueur couleur de son équipe*) : à 30 %, sous un cercle blanc épais, elle ne se voyait pas
    rondAuSol(s.x, s.y, R - MARQUE.couleur, teinte, { alpha: 0.45 });
    rondAuSol(s.x, s.y, R, teinte, { ep: MARQUE.couleur });
    // … cerclée de blanc puis de noir (JP, 16 déc. 2026 : *ajouter visibilité du joueur contrôlé*) : le rond se lit sur la glace comme sur une ligne peinte.
    rondAuSol(s.x, s.y, R + demi, COULEURS.blanc, { ep: demi });
    rondAuSol(s.x, s.y, R + demi + MARQUE.bord, COULEURS.contour, { ep: MARQUE.bord });
    // LE SOUFFLE (JP, 17 déc. 2026, sur carte : *une jauge de souffle sous ton joueur*) : un arc autour de son rond. Pâle, ce
    // que ses jambes lui laissent (le plafond) ; plein, ce qu'il lui reste ; rouge, à bout de souffle.
    const arc = (part, couleur, alpha) => rondAuSol(s.x, s.y, R + MARQUE.souffle + demi, couleur, { ep: MARQUE.cercle, part, alpha });
    arc(Math.max(SOUFFLE.plancher, s.jambes) / 100, COULEURS.contour, 0.3);
    if (s.souffle > 0) arc(s.souffle / 100, s.aBout ? COULEURS.lumiere : COULEURS.passe, 1);
  }
  if (partFrappee(s) > 0 && etat.rondelle.porteur === s.id) {
    rondAuSol(s.x, s.y, s.rayon * GROSSEUR.joueur + 0.25, COULEURS.ligne, { ep: 0.12, sol: G.cos, part: partFrappee(s) });
  }
}
/* La charge du frappé, de 0 à 1 : avant `POIGNET.a`, c'est le poignet, sans charge, et rien ne se dessine. */
const partFrappee = s => Math.max(0, Math.min(1, (s.charge / BATON.charge - POIGNET.a) / (1 - POIGNET.a)));
/* Un patineur, en pixels d'écran : sa pose du moment (la chute, le lancer, la passe, l'épaule, la foulée, le repos). */
// Repères de chaque vue dans la case de 96 pixels : appui, gant et centre de l’écusson.
const REPERES = [
  [48, 76, 42, 48, 48, 34], [51, 76, 34, 44], [39, 76, 54, 51],
  [39, 76, 51, 56, 49, 39], [44, 73, 61, 44],
];
const VUES = [2, 3, 0, 3, 2, 4, 1, 4];
const GESTES = { charge: 6, tir: 7, freinage: 8 };
// Le centre de l’écusson dépend de l’inclinaison du torse. Les poses de dos
// et celles où les bras cachent le chandail n’ont aucun repère.
const ECUSSONS = {
  repos: [[48, 36], , , [47, 35]], fete: [[48, 40], , , [47, 39]],
  echec: [[53, 37]], protege: [[47, 35]], harpon: [[48, 35]],
  releve: [[48, 36]], garde: [[48, 42]], papillon: [[48, 43]],
  mitaine: [[47, 44]], bloqueur: [[44, 43]],
};
let planche = null;   // la planche de 96 px qu'on réduit : un seul canevas, réutilisé, seule sa version réduite se garde
/*
 * L'ÉCUSSON DU CHANDAIL garde ses proportions (JP, 22 déc. 2026 : *pas squish le logo*) : il était peint dans un carré de 12,
 * alors que les fichiers sont en 3:2, donc écrasé du tiers. Il tient maintenant dans `ECUSSON` pixels de la planche, mesuré et
 * centré sur son encre (les fichiers ont des marges vides, pas toujours égales), jamais étiré — `essai_glace_ecussons`.
 */
const ECUSSON = { l: 15, h: 12 };
const encres = new WeakMap();   // par image : le centre et la taille de son encre, en part de l'image
function encreDe(im) {
  if (encres.has(im)) return encres.get(im);
  const w = 192, h = Math.max(1, Math.round(w * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const e = x1 < 0 ? { x: 0.5, y: 0.5, l: 1, h: 1 } : { x: (x0 + x1 + 1) / 2 / w, y: (y0 + y1 + 1) / 2 / h, l: (x1 + 1 - x0) / w, h: (y1 + 1 - y0) / h };
  encres.set(im, e);
  return e;
}
function ecussonDuChandail(g, im, x, y) {
  const e = encreDe(im), r = Math.min(ECUSSON.l / (e.l * im.naturalWidth), ECUSSON.h / (e.h * im.naturalHeight)), w = im.naturalWidth * r, h = im.naturalHeight * r;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(im, x - e.x * w, y - e.y * h, w, h);
}
/*
 * LES RANGÉES D'UNE POSE, à plat. `phase` : une image de la planche (6 l'armé, 7 le fouetté, 8 le freinage), `foulee~n` une des
 * douze images de la foulée, ou un geste, `garde~souffle,tete,jambe` quand il vit, puis `pli,baisse,epaules` quand il se plie (js/glace-pantin.js).
 */
const aPlat = dessin => dessin.split('|').map(l => deplier(l).padEnd(96, '.'));
const planchesDeFoulee = [];   // par vue, ses six images à plat : douze images en sortent
function rangeesDe(vue, phase, dessin) {
  const [geste, mouvement] = String(phase).split('~');
  if (geste === 'foulee') return fouleeEnTemps(planchesDeFoulee[vue] ||= FOULEES_GLACE[vue].slice(0, 6).map(aPlat), vue, ...mouvement.split(',').map(Number));
  const r = aPlat(dessin ?? FOULEES_GLACE[vue][phase]);
  return mouvement ? gesteQuiVit(r, geste, vue, ...mouvement.split(',').map(Number)) : r;
}
function imageDeFoulee(eq, vue, phase, miroir, dessin) {
  const im = planche ||= document.createElement('canvas');
  im.width = im.height = 96;
  const g = im.getContext('2d'), club = couleurs[eq];
  const palette = { ...teintesDe(eq), A: ton(club.casque, -0.4), U: ton(club.casque, 0.85),
    u: ton(club.bg, 0.65), a: ton(club.epaule, -0.35), W: '#fff3d8', r: '#9faaca', v: BATON_DESSINE.manche };
  rangeesDe(vue, phase, dessin).forEach((l, y) => {
    // d'une couleur à l'autre, une seule bande : les mêmes pixels, quatre fois moins d'appels
    for (let x = 0, n; x < l.length; x += n) {
      for (n = 1; l[x + n] === l[x]; n++);
      if (l[x] === '.') continue;
      g.fillStyle = palette[l[x]];
      g.fillRect(miroir ? 96 - x - n : x, y, n, 1);
    }
  });
  const centre = dessin ? ECUSSONS[phase.split('~')[0]]?.[vue] : String(phase).startsWith('foulee') && REPERES[vue].slice(4);
  if (centre?.length && club.ecusson) {
    const [x, y] = centre;
    ecussonDuChandail(g, club.ecusson, miroir ? 96 - x : x, y);
  }
  return im;
}
/*
 * LA NETTETÉ (JP, 19 déc. 2026, sur carte : « Réduit une fois, lissé » ; docs/etude-animations-glace.md) : une planche de
 * 96 px se dessine en `cote` px CSS, soit 147 px d'appareil au téléphone (× 1,53). Au plus proche, à chaque image, des
 * pixels du dessin doublaient et d'autres non : les contours et les lames scintillaient. Elle est mise UNE fois à sa taille
 * en pixels de l'appareil, gardée, puis copiée un pour un : agrandie d'abord au plus proche jusqu'au multiple entier
 * au-dessus (le pixel reste carré), puis ramenée lissée à la taille juste. Une seule taille gardée par planche.
 */
let brouillon = null;   // l'agrandie, le temps d'une réduction : un seul canevas, réutilisé
const poseEstCuite = (cle, cote) => sprites.get(cle)?.width === Math.max(1, Math.round(cote * taille.dpr));
function poseCuite(cote, ...pose) {
  const cle = pose.slice(0, 4).join('/');   // le club, la vue, la phase, le miroir
  if (poseEstCuite(cle, cote)) return sprites.get(cle);
  const n = Math.max(1, Math.round(cote * taille.dpr)), im = imageDeFoulee(...pose);
  const m = Math.max(1, Math.ceil(n / im.width)) * im.width;
  const net = brouillon ||= document.createElement('canvas'); net.width = net.height = m;   // la taille posée le vide
  const gn = net.getContext('2d'); gn.imageSmoothingEnabled = false; gn.drawImage(im, 0, 0, m, m);
  const c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(net, 0, 0, n, n);
  sprites.set(cle, c);
  return c;
}
/*
 * LES POSES CUITES D'AVANCE (JP, 22 déc. 2026 : *60 images par seconde*) : une pose se peignait à sa première apparition, en
 * plein jeu, et l'image d'un démarrage en attendait plusieurs. La caméra garde son échelle pendant le jeu : les foulées et
 * les gestes des deux clubs se préparent un par image dès que la rondelle est arrêtée (le rideau, un arrêt, la mise en jeu,
 * la carte du but), les plus fréquents d'abord.
 */
let aCuire = null;   // { k, dpr, suite } : ce qui reste à préparer, à cette échelle
const cotePatineur = () => Math.round(cam.k * 2.45 * GROSSEUR.joueur), coteGeste = (pose, gardien) => Math.round(cam.k * (gardien ? 3 * GROSSEUR.gardien : (pose === 'chute' || pose === 'fete' ? 2.45 : 2.25) * GROSSEUR.joueur));   // la taille du jeu fois GROSSEUR (les joueurs plus gros)
const COURANTS = { P: ['repos', 'passe', 'echec'] };   // les gestes de tous les instants ; les autres se cuisent à la demande, un téléphone n'a pas à tout garder
function* posesACuire() {
  const deux = function* (cote, vue, phase, dessin) { for (const miroir of [false, true]) for (const eq of ['A', 'B']) yield [cote, eq, vue, phase, miroir, dessin]; };
  // le gardien ne se retourne que de profil (de face, c'est sa mitaine qui le dit : `attrapeADroite`) ; sa garde respire, regarde des deux côtés et fait ses petits pas
  const garde = ['0,0,0', '1,0,0', '0,-1,0', '1,-1,0', '0,1,0', '1,1,0', '0,0,-1', '0,0,1'].map(v => `garde~${v}`), papillon = ['0,0,0', '1,0,0', '0,0,2'].map(v => `papillon~${v}`);
  if (lisse) return;   // le dessin lisse a ses images à lui
  for (const { role } of officiels || []) for (const vue of [0, 1, 2, 3, 4]) for (let t = 0; t < 4; t++) imageDOfficiel(role, `pas${vue}-${t}`, pasDArbitre(ATLAS_ARBITRE, vue, t));
  for (const phase of [...garde, ...papillon]) for (let vue = 0; vue < 3; vue++) for (const v of deux(coteGeste('garde', true), vue, phase, GESTES_GLACE[phase.split('~')[0]][vue][2])) if (vue === 2 || v[4] === attrapeADroite(etat.gardiens.find(g => g.equipe === v[1]))) yield v;
  for (const phase of [...Array.from({ length: IMAGES_FOULEE }, (_, n) => `foulee~${n}`), 6, 7, 8]) for (let vue = 0; vue < FOULEES_GLACE.length; vue++) yield* deux(cotePatineur(), vue, phase);
  for (const dedans of [-1, 1]) for (let n = 0; n < IMAGES_FOULEE; n++) for (let vue = 0; vue < FOULEES_GLACE.length; vue++) if (secroise(vue, n, dedans)) yield* deux(cotePatineur(), vue, `foulee~${n},${dedans}`);
  for (const pose of COURANTS.P) for (let vue = 0; vue < 5; vue++) for (const phase of vit(pose) ? [`${pose}~0,0,0`, `${pose}~1,0,0`] : [pose]) yield* deux(coteGeste(pose), vue, phase, GESTES_GLACE[pose][vue][2]);
}
function cuireDAvance() {
  if (lisse || nouveau) return;
  if (!relief) {
    reserverPose(couleurs.A);
    reserverPose(couleurs.B);
    return;
  }
  if (!aCuire || aCuire.k !== cam.k || aCuire.dpr !== taille.dpr) aCuire = { k: cam.k, dpr: taille.dpr, suite: posesACuire() };
  let v;
  do v = aCuire.suite.next().value; while (v && poseEstCuite(v.slice(1, 5).join('/'), v[0]));   // celles déjà prêtes ne prennent pas le tour d'une autre
  if (v) poseCuite(...v);
}
/* Les poses rejetées (d'autres couleurs, un écusson arrivé) : tout se recuit. */
function viderLesPoses() { sprites.clear(); aCuire = null; }
/*
 * LE BÂTON AU PIXEL (la revue du 21 déc. 2026 : « une ligne vectorielle noire sur un pixel art ») : du gant au talon, puis du
 * talon à la pointe, tracé sur la grille de la planche (`x0`, `y0`, un pixel du dessin = `k` px), dans les couleurs du bâton
 * que les poses dessinées tiennent (la garde, la mise en jeu : `v` le manche, son contour, la lame au trait) — un joueur qui
 * passe de la foulée à la garde garde le même bâton ; chaque pixel calé sur ceux de l'appareil.
 */
const BATON_DESSINE = { manche: '#374063', contour: COULEURS.trait, lame: COULEURS.trait };
function batonAuPixel(gant, talon, pointe, x0, y0, k, bois = BATON_DESSINE.manche) {
  const vers = ([px, py]) => [Math.round((px - x0) / k), Math.round((py - y0) / k)];
  let pixels = new Map();   // la rangée et la colonne en un seul nombre → sa couleur
  const la = (i, j) => (j + 4096) * 8192 + i + 4096;
  const tracer = ([ax, ay], [bx, by], coeur, bord) => {
    const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
    const [ox, oy] = dx >= -dy ? [0, 1] : [1, 0];   // l'épaisseur, en travers du trait : dessous s'il est couché, à droite s'il est debout
    let e = dx + dy, i = ax, j = ay;
    for (let n = 0; n < 400; n++) {
      if (!pixels.has(la(i + ox, j + oy))) pixels.set(la(i + ox, j + oy), bord);
      pixels.set(la(i, j), coeur);
      if (i === bx && j === by) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; i += sx; }
      if (e2 <= dx) { e += dx; j += sy; }
    }
  };
  const g = vers(gant), t = vers(talon), p = vers(pointe);
  tracer(g, t, bois, BATON_DESSINE.contour);
  tracer(t, p, BATON_DESSINE.lame, BATON_DESSINE.lame);
  const d = taille.dpr, cale = v => Math.round(v * d) / d;
  // un grain plus fin que l'appareil : plusieurs tombent sur le même pixel, le dernier posé reste
  if (k * d < 1) {
    const vus = new Map();
    for (const [cle, couleur] of pixels) vus.set(la(Math.round((x0 + (cle % 8192 - 4096) * k) * d), Math.round((y0 + (Math.floor(cle / 8192) - 4096) * k) * d)), couleur);
    pixels = vus; x0 = y0 = 0; k = 1 / d;
  }
  // les voisins d'une même couleur, sur une rangée, en une seule bande ; la même bande à la rangée d'après l'allonge vers le bas
  // (un manche presque debout : les mêmes pixels, bien moins d'appels)
  const suite = [...pixels.keys()].sort((a, b) => a - b), bandes = [], ouvertes = new Map();
  for (let q = 0, n; q < suite.length; q += n) {
    const cle = suite[q], couleur = pixels.get(cle);
    for (n = 1; suite[q + n] === cle + n && pixels.get(cle + n) === couleur; n++);
    const j = Math.floor(cle / 8192) - 4096, i = cle % 8192 - 4096, forme = i + ' ' + n + couleur, o = ouvertes.get(forme);
    if (o && o.fin === j) { o.fin++; continue; }
    const bande = { i, n, j, fin: j + 1, couleur };
    bandes.push(bande); ouvertes.set(forme, bande);
  }
  for (const { i, n, j, fin, couleur } of bandes) {
    const X = cale(x0 + i * k), Y = cale(y0 + j * k);
    cx.fillStyle = couleur;
    cx.fillRect(X, Y, Math.max(1 / d, cale(x0 + (i + n) * k) - X), Math.max(1 / d, cale(y0 + fin * k) - Y));
  }
}
// Une pose complète inclut son bâton. Son ancre suit les appuis ou le centre du corps au sol.
/*
 * CE QUI BOUGE CHEZ QUI ATTEND (js/glace-pantin.js) : il respire, plus vite à bout de souffle, chacun à son heure ; sa tête suit
 * la rondelle quand on le voit de face ou de dos, et de tous les côtés pour le gardien. Rien pour qui demande moins de mouvement.
 */
const VIE = { souffle: 900, court: 380, regard: 24 };   // ms par demi-souffle, reposé puis à bout ; px : la rondelle de côté
function vieDuGeste(s, p, gardien, miroir, vue, jambe = 0) {
  const dx = ecran(etat.rondelle.x, etat.rondelle.y).x - p.x, cote = jambe || vue > 1 && !gardien || Math.abs(dx) < VIE.regard ? 0 : Math.sign(dx) * (miroir ? -1 : 1);
  if (calme) return `0,${cote},${jambe}`;
  const pas = s.souffle == null ? VIE.souffle : VIE.court + (VIE.souffle - VIE.court) * s.souffle / 100, decalage = 137 * (String(s.id ?? s.equipe).charCodeAt(String(s.id ?? s.equipe).length - 1) % 13);
  return `${jambe ? 0 : Math.floor((performance.now() + decalage) / pas) % 2},${cote},${jambe}`;
}
function gesteSurGlace(s, pose, dir, gardien = false, penche = null, now = 0) {
  if (!gardien) penche = calme ? null : { ...penche, ...couler(s.id, penche?.rot || 0, penche?.tasse || 0, now) };
  const vue = VUES[dir], casePose = GESTES_GLACE[pose]?.[vue];
  if (!casePose) {
    // Une ancienne reprise peut encore demander une pose de la première planche.
    corps(s.x, s.y, s.equipe, gardien ? 'G' : 'P', pose, gardien ? dir / 2 : dir, s.cote);
    return;
  }
  const [ax, ay, dessin] = casePose;
  const miroir = dir > 2 && dir < 6 || ((dir === 2 || dir === 6) && (gardien ? attrapeADroite(s) : (s.cote ?? coteDeLame(s)) > 0));
  const p = ecran(s.x, s.y), auSol = pose === 'chute', corpsPlie = penche?.corps, sens = miroir ? -1 : 1;
  const phase = corpsPlie ? `${pose}~0,${corpsPlie[1] * sens},0,${corpsPlie[0]},${corpsPlie[2]},${corpsPlie[3] * sens}` : vit(pose) ? `${pose}~${vieDuGeste(s, p, gardien, miroir, vue, penche?.jambe)}` : pose;
  const tailleCase = coteGeste(pose, gardien);
  const k = tailleCase / 96;
  cx.save();
  cx.imageSmoothingEnabled = false;
  ellipseAuPixel(p.x, p.y, (auSol ? 24 : gardien ? 27 : 20) * k, (auSol ? 10 : 5) * k, COULEURS.ombreSprite, { rot: auSol ? dir * Math.PI / 4 : 0 });
  // `penche` { rot, tasse, dx } : le geste en temps (le lot 3 et suivants), autour des patins, comme `dessinerFoulee`
  if (penche) { cx.translate(p.x + (penche.dx || 0) * k, p.y); cx.rotate(penche.rot || 0); cx.scale(1, 1 - (penche.tasse || 0)); cx.translate(-p.x, -p.y); cx.imageSmoothingEnabled = true; }
  const g = gardien ? { sx: 1, sy: 1 } : gabaritDe(s);
  if (g.sx !== 1 || g.sy !== 1) { cx.translate(p.x, p.y); cx.scale(g.sx, g.sy); cx.translate(-p.x, -p.y); cx.imageSmoothingEnabled = true; }   // étiré, lissé comme la penche : au plus proche, des rangées de pixels sautaient
  cx.drawImage(poseCuite(tailleCase, s.equipe, vue, phase, miroir, dessin), auPixel(p.x - (miroir ? 96 - ax : ax) * k), auPixel(p.y - ay * k), tailleCase, tailleCase);
  cx.restore();
}
/*
 * LE MOUVEMENT D'ABORD (JP, 20 déc. 2026, sur carte : « Le mouvement d'abord » ; docs/cahier-sprites-glace.md § 11) : les
 * planches de 96 px gardent leur taille et leur détail ; ce qui change, ce sont les temps.
 *   LE VIRAGE (`virageD1`…`8`, `virageG0`…) : la foulée continue (les croisés) et le corps se couche vers le centre de la
 *   courbe, de `PENCHE.virage` rad au plus, autour des patins ; à l'écran, la penche se voit d'autant plus que le patineur
 *   monte ou descend la glace (de profil, elle se fait vers nous et ne se voit pas).
 *   LE FREINAGE (`freinage1` l'entrée, `2` en travers, `3` la sortie) : les lames en travers, le corps retenu en arrière,
 *   contre le sens de la glisse, un peu tassé à l'entrée.
 * Rien que de l'image : le moteur n'en sait rien (`s.virage`, `s.freine`, `s.foulee` sont ce qu'il écrit déjà).
 */
const PENCHE = { virage: 0.2, frein: [0.1, 0.17, 0.07], tasse: [0.06, 0.03, 0], entree: 0.14, sortie: 3 };   // rad ; la part tassée ; s ; m/s
/*
 * LE TIR EN TEMPS (le lot 2 ; JP, 20 déc. 2026 : « Ça tient, lot 2 ») : armer, frapper, suivre. Chaque temps : l'image de la
 * planche (6 l'armé, 7 le fouetté), la penche vers l'avant du patineur (négative : vers l'arrière), le tassement, sa durée en
 * ms. Le poignet (`tir1`…`3`) part vite d'un armé court ; le frappé (`frappe1`…`3`) frappe plus fort et suit plus loin, après
 * une charge qui se tasse et recule en trois temps (`charge1`…`3`, la part de `BATON.charge`). Les durées font 320 ms, comme
 * l'ancien `tir` d'une seule image.
 */
const TEMPS_TIR = {
  tir: [[6, -0.08, 0.03, 70], [7, 0.1, 0, 100], [7, 0.16, 0, 150]],
  frappe: [[6, -0.06, 0.02, 40], [7, 0.16, 0, 110], [7, 0.24, 0, 170]],
  charge: [[6, -0.06, 0.03], [6, -0.12, 0.05], [6, -0.18, 0.07]],
};
const TIR_FRAPPE = 0.45;   // la part de `BATON.charge` au-delà de laquelle un tir lâché est un frappé (`POIGNET.a`, js/physique.js)
const EPAULES = 0.12;   // la part du chemin de la rondelle, de côté, que font les épaules du porteur
function dessinerFoulee(s, pose, dir, now, ecran) {
  const vue = VUES[dir], cote = s.cote ?? coteDeLame(s);
  const miroir = dir === 2 ? cote < 0 : dir === 6 ? cote > 0 : dir > 2 && dir < 6;
  const virage = pose.startsWith('virage'), temps = Number(pose.replace(/\D/g, '')) || 0;
  const geste = TEMPS_TIR[pose.replace(/\d+$/, '')]?.[temps - 1];
  // LA FOULÉE EN SEIZE TEMPS (js/glace-pantin.js) : l'image suit la phase du moteur ; une glisse, un virage sans pousser, les pieds joints
  const foule = temps && (virage || pose.startsWith('patin')) ? TEMPS_FOULEE[Math.floor((s.foulee ?? (temps - 0.5) / FOULEES) * TEMPS_FOULEE.length) % TEMPS_FOULEE.length] : 0;
  let phase = geste ? geste[0] : GESTES[pose.replace(/\d+$/, '')] ?? `foulee~${foule}`;
  const enFoulee = typeof phase === 'string';
  const [ax, ay, gx, gy] = REPERES[vue], p = ecran(s.x, s.y);
  const tailleCase = cotePatineur(), k = tailleCase / 96;
  const x = auPixel(p.x - (miroir ? 96 - ax : ax) * k), y = auPixel(p.y - ay * k);
  // la penche, en radians à l'écran (horaire positif), et le tassement, autour des patins
  let rot = 0, tasse = 0;
  if (virage) {
    // le sens du virage À L'ÉCRAN (la glace peut y être tournée) : horaire, le centre de la courbe est à droite du cap
    const a = angleEcran(s.cap), tourne = Math.sin(angleEcran(s.cap + 0.01 * (pose[6] === 'D' ? 1 : -1)) - a);
    rot = PENCHE.virage * -Math.sin(a) * Math.sign(tourne);
    const dedans = Math.sign(rot) * (miroir ? -1 : 1);
    if (temps && Math.abs(rot) > 0.06 && secroise(vue, foule, dedans)) phase += `,${dedans}`;   // LES CROISÉS : la jambe de dehors passe par-dessus (js/glace-pantin.js)
  } else if (pose.startsWith('freinage') && temps) {
    const a = angleEcran(Math.atan2(s.vy, s.vx));
    rot = -PENCHE.frein[temps - 1] * Math.cos(a); tasse = PENCHE.tasse[temps - 1];
  } else if (geste) {   // le tir : penché vers l'avant du patineur (son cap à l'écran), ou vers l'arrière à l'armé
    const a = angleEcran(s.cap);
    // de profil, la penche se voit ; de face ou de dos, elle se ferait vers nous : le fouetté s'étire, l'armé se tasse
    rot = geste[1] * Math.cos(a); tasse = geste[2] - 0.25 * geste[1] * Math.abs(Math.sin(a));
  }
  if (!calme) ({ rot, tasse } = couler(s.id, rot, tasse, now)); else rot = tasse = 0;
  if (Math.abs(rot) < 0.004) rot = 0;
  if (Math.abs(tasse) < 0.004) tasse = 0;
  // LE HAUT DU CORPS SUIT : la rondelle qu'il manie (`LARGE_EPAULES` pixel de planche par pixel de côté), le centre de la courbe
  const mene = enFoulee && porteLaRondelle(s) ? (ecran(...Object.values(lameVue(s, now))).x - ecran(...Object.values(lame({ ...s, lat: 0 }))).x) / k * EPAULES : 0;
  const epaules = Math.max(-3, Math.min(3, Math.round(mene + rot * 12)));
  const g = gabaritDe(s);
  const tourner = (qx, qy) => { qx = p.x + (qx - p.x) * g.sx; qy = p.y + (qy - p.y) * g.sy; return [p.x + (qx - p.x) * Math.cos(rot) - (qy - p.y) * (1 - tasse) * Math.sin(rot), p.y + (qx - p.x) * Math.sin(rot) + (qy - p.y) * (1 - tasse) * Math.cos(rot)]; };
  cx.save();
  cx.imageSmoothingEnabled = false;
  ellipseAuPixel(p.x, p.y, 20 * k * g.sx, 5 * k, COULEURS.ombreSprite);
  // La lame suit celle du moteur, même en feinte et pendant la reprise.
  function baton() {
    const l = lameVue(s, now), b = ecran(l.x, l.y);
    const gant = tourner(x + ((miroir ? 96 - gx : gx) + Math.trunc(epaules / 2)) * k, y + gy * k);
    const vu = angleEcran(s.cap) + Math.PI / 2;   // le crochet de la lame, tourné comme le patineur à l'écran
    batonAuPixel(gant, [b.x + Math.cos(vu) * cote * 6 * k, b.y + Math.sin(vu) * cote * 6 * k], [b.x, b.y], x, y, k);
  }
  const im = poseCuite(tailleCase, s.equipe, vue, phase, miroir);
  if (refletIci(s)) { cx.save(); cx.globalAlpha = LUMIERE.reflet; cx.translate(p.x, p.y); cx.scale(1, -LUMIERE.refletHaut); cx.drawImage(im, x - p.x, y - p.y, tailleCase, tailleCase); cx.restore(); }
  if (enFoulee && (vue === 1 || vue === 4)) baton();
  // les épaules et la tête d'un pixel ou trois, le ventre de la moitié, les jambes restent : trois bandes de la même image, rien à recuire
  const peindre = () => {
    if (!epaules) { cx.drawImage(im, x, y, tailleCase, tailleCase); return; }
    const h = HANCHES[vue], e = im.width / 96;
    for (const [a, b, dx] of [[0, h - 14, epaules], [h - 14, h - 5, Math.trunc(epaules / 2)], [h - 5, 96, 0]]) {
      const A = Math.round(a * e), B = Math.round(b * e);
      cx.drawImage(im, 0, A, im.width, B - A, x + dx * k, y + A / e * k, tailleCase, (B - A) / e * k);
    }
  };
  if (rot || tasse) {   // penché : l'image (déjà à la taille de l'appareil) tourne autour des patins, lissée
    cx.save(); cx.translate(p.x, p.y); cx.rotate(rot); cx.scale(g.sx, (1 - tasse) * g.sy); cx.translate(-p.x, -p.y);
    cx.imageSmoothingEnabled = true; peindre(); cx.restore();
  } else if (g.sx !== 1 || g.sy !== 1) { cx.save(); cx.translate(p.x, p.y); cx.scale(g.sx, g.sy); cx.translate(-p.x, -p.y); cx.imageSmoothingEnabled = true; peindre(); cx.restore(); }
  else peindre();
  if (enFoulee && vue !== 1 && vue !== 4) baton();
  cx.restore();
}

/* Son reflet dans la glace, sauf couché, ou si près de la bande de près qu'il tomberait dans les gradins. */
const refletIci = s => !(s.auSol > 0) && enLong(G, s.x, s.y) > -G.demiGlace + LUMIERE.refletBande;
/* LE MANIEMENT DESSINÉ (js/glace-maniement.js) : la lame et la rondelle du porteur, promenées ; une reprise garde ce qu'on a vu. */
const porteLaRondelle = s => etat.rondelle.porteur === s.id && !etat.mej;
const latVu = (s, now) => (s.lat ?? BATON.lame[1]) + (reprise?.images ? 0 : maniement(s, porteLaRondelle(s), now, calme));
const lameVue = (s, now) => lame({ x: s.x, y: s.y, cap: s.cap, av: s.av, lat: latVu(s, now) });
/* Couché, ou qui saute après son but : Nouveau a des planches à part ; les autres fêtes se font debout, avec ses bras (`enFete`, js/glace-corps.js). */
const dansSaPlanche = (s, pose) => /^(tombe|chute|releve)/.test(pose) || (/^fete/.test(pose) && (calme || !etat.arret?.fete || !!etat.arret.fete.pas || (etat.arret.fete.qui === s.id && !enFete(s, pose, etat))));
function poseNouvelle(s,pose,now) {
  const dir = (angleEcran(s.cap)*4/Math.PI+8)%8;
  const index = nouveau.choisir(s,pose,dir,porteLaRondelle(s),avant.instant ?? etat.t,calme,now,!!(etat.mej || etat.arret),etat);
  const g = gabaritDe(s), k = cam.k*GROSSEUR.joueur/56;
  const sx=g.sx*k, sy=g.sy*k;
  if (s.tendu || porteLaRondelle(s)) {   // où le moteur a sa palette, en pixels de planche depuis ses patins, et de combien cette caméra écrase la profondeur : il se fend jusque-là
    const p=ecran(s.x,s.y), b=porteLaRondelle(s) && !s.tend ? etat.rondelle : lame(s), q=ecran(b.x,b.y), u=ecran(s.x+1,s.y), v=ecran(s.x,s.y+1);
    s.palette={x:(q.x-p.x)/sx, y:(q.y-p.y)/sy, plongee:clampN(Math.hypot(u.y-p.y,v.y-p.y)/Math.max(1,Math.hypot(u.x-p.x,v.x-p.x)),.4,1)};
  } else s.palette=null;
  let pli=0;
  if (pose==='leve1') {
    const age=now-(s.anim?.leve ?? now);
    pli=8*clampN(1-age/CHUTE_TEMPS.redresse,0,1);
  } else if (pose.startsWith('decu')) pli=6;
  // Arrêté, il attend penché et il souffle : jamais une statue. Chacun son souffle.
  else if (!calme && s.surGlace && Math.hypot(s.vx,s.vy)<.3 && /^(repos|glisse|mej)/.test(pose)) pli=1.2+1.2*Math.sin(now*.0042+(s.numero||0)*1.7);
  const rotation=nouveau.angle(index,dir,s.p?.main ?? s.mainTir ?? s.cote ?? -1,s,pli);
  return {index,rotation,sx,sy};
}
/*
 * LA RONDELLE NE SAUTE PAS À L'ÉCRAN (JP, 29 déc. 2026 : *on dirait que la puck se téléporte*). Portée, on la dessine sur la palette de l'image, d'un demi à
 * deux mètres de celle du moteur : elle y sautait à la prise (2,3 m) et en sautait au départ d'une passe ou au vol (1,5 m). Le bâton qui s'étire
 * (`tend`, js/physique.js), on la voit où elle est ; et à chaque changement de main, l'écart entre ce qu'on voyait et ce qu'on doit voir fond en `REJOINT` s
 * (le lissage des jeux en réseau : corriger sans claquer).
 */
const REJOINT = 0.16, BRUSQUE = 0.06;   // `BRUSQUE` : m, moins que ça ne se voit pas
let suivie = null;   // { cle, t, x, y, ex, ey, t0 } : la main qui la tient, où on l'a suivie, l'écart à fondre et depuis quand
/*
 * ELLE RESTE DANS LE GANT (JP, 2 janv. 2027 : *les arrêts aussi* sont bizarres) : attrapée, la rondelle retombait sur la glace devant lui pendant que
 * sa mitaine montait vide ; couverte, elle restait à la vue. Elle file au gant (`va` ms, à `loin` m de lui, à `haut` m), ou sous lui, et n'en sort qu'au
 * jeu suivant. Rien que de l'image.
 */
const GANT = { va: 90, loin: 0.6, haut: 1.3, bas: 0.9 };
const quiLaTient = () => (etat.mej ? null : etat.gardiens?.find(g => g.gant && (etat.arret ? !etat.arret.fete : g.tient > 0)));
function auGant(g, V, now) {
  const P = g.gant, q = 1 - (1 - clampN((now - P.t0) / GANT.va, 0, 1)) ** 2, de = P.de ||= { x: suivie?.x ?? V.x, y: suivie?.y ?? V.y, z: P.pris ? Math.max(0.45, V.z) : V.z };
  const a = { x: g.x - g.sens * (P.pris ? 0.3 : 0.1), y: g.y + (P.pris ? P.cote * GANT.loin : 0), z: P.pris ? (g.papillon > 0 ? GANT.bas : GANT.haut) : 0 };
  return { ...V, x: de.x + (a.x - de.x) * q, y: de.y + (a.y - de.y) * q, z: de.z + (a.z - de.z) * q, cachee: q >= 1 };
}
function rondelleVue(R, now) {
  const g = quiLaTient();
  if (g) { const V = auGant(g, R, now); suivie = null; return V; }
  for (const q of etat.gardiens || []) if (q.gant && !(etat.arret && !etat.mej)) q.gant = null;
  const s = R.porteur && etat.patineurs.find(q => q.id === R.porteur), V = s?.tend ? R : tenue(R, rondelleAuBaton(R, now)), cle = `${R.porteur}${s?.tend ? '+' : ''}`, t = etat.t;
  if (!suivie || t < suivie.t || t - suivie.t > 0.1 || etat.mej) suivie = { cle, ex: 0, ey: 0, t0: t };
  const reste = () => { const q = clampN((t - suivie.t0) / REJOINT, 0, 1); return 1 - q * q * (3 - 2 * q); };
  if (cle !== suivie.cle) {   // ce qu'elle a avancé depuis l'image d'avant n'est pas un écart
    const d = t - suivie.t, ex = suivie.x + R.vx * d - V.x, ey = suivie.y + R.vy * d - V.y;
    suivie = { cle, ex, ey, t0: t };
    if (Math.hypot(ex, ey) > 3) suivie.ex = suivie.ey = 0;   // une remise en jeu, pas une passe
  }
  // Libre, tout ce qui la déplace sans que sa vitesse le dise (le gardien qui la ramène devant lui, un corps d'où elle sort) fond pareil.
  else if (!R.porteur && t > suivie.t) {
    const d = t - suivie.t, ex = suivie.rx + (suivie.vx + R.vx) / 2 * d - R.x, ey = suivie.ry + (suivie.vy + R.vy) / 2 * d - R.y, e = Math.hypot(ex, ey);
    if (e > BRUSQUE + Math.hypot(R.vx - suivie.vx, R.vy - suivie.vy) * d / 2 && e < 3) { const k = reste(); Object.assign(suivie, { ex: suivie.ex * k + ex, ey: suivie.ey * k + ey, t0: t }); }
  }
  Object.assign(suivie, { rx: R.x, ry: R.y, vx: R.vx, vy: R.vy });
  const k = reste(), x = V.x + suivie.ex * k, y = V.y + suivie.ey * k;
  suivie.t = t; suivie.x = x; suivie.y = y;
  return suivie.ex || suivie.ey ? { ...V, x, y } : V;
}
/*
 * LA RONDELLE PORTÉE EST OÙ LE MOTEUR LA PORTE (JP, 2 janv. 2027 : *la puck se téléporte*), à `loin` m au plus : ce que la palette dessinée a d'écart,
 * elle le prend en glissant (`suit`, par seconde), jamais d'un coup quand le corps change de pose.
 */
const LAISSE = { loin: 0.5, suit: 9 };
let ecartTenu = null;   // { qui, t, x, y }
function tenue(R, V) {
  if (!R.porteur || etat.mej) { ecartTenu = null; return V; }
  const t = etat.t, E = ecartTenu?.qui === R.porteur && t >= ecartTenu.t && t - ecartTenu.t < 0.1 ? ecartTenu : { qui: R.porteur, t, x: 0, y: 0 };
  const x = V.x - R.x, y = V.y - R.y, k = Math.min(1, LAISSE.loin / (Math.hypot(x, y) || 1)), part = 1 - Math.exp(-(t - E.t) * LAISSE.suit);
  ecartTenu = { qui: R.porteur, t, x: E.x + (x * k - E.x) * part, y: E.y + (y * k - E.y) * part };
  return { ...V, x: R.x + ecartTenu.x, y: R.y + ecartTenu.y };
}
function rondelleAuBaton(R, now) {
  const s = R.porteur && (!reprise?.images || nouveau) && etat.patineurs.find(q => q.id === R.porteur);
  if (!s && auFond && !reprise?.images && etat.arret?.fete) return { ...R, x: R.x + auFond.cote * FILET.profond * 0.55 * clampN((now - auFond.t0) / COUP.fond, 0, 1) };
  if (!s || !s.surGlace) return R;
  if (nouveau && !relief && !etat.mej) {
    const f=poseNouvelle(s,s.pose || poseDe(s,now),now), {px,py}=f.rotation;
    const d=auSol(G,(px-112)*f.sx/cam.k,(140-py)*f.sy/(cam.k*G.cos));
    return {...R,x:s.x+d.x,y:s.y+d.y};
  }
  if (nouveau && relief && !etat.mej) {   // en relief : le point de la glace que l'image montre sous la palette
    return surPlace(s.x, s.y, () => {
      const f=poseNouvelle(s,s.pose || poseDe(s,now),now), {px,py}=f.rotation, u=(px-112)*f.sx, v=(py-140)*f.sy;
      const o=surLePlan(relief,s.x,s.y), a=surLePlan(relief,s.x+.1,s.y), b=surLePlan(relief,s.x,s.y+.1), d=(a.x-o.x)*(b.y-o.y)-(b.x-o.x)*(a.y-o.y);
      return Math.abs(d)<1e-6 ? R : {...R,x:s.x+.1*(u*(b.y-o.y)-v*(b.x-o.x))/d,y:s.y+.1*(v*(a.x-o.x)-u*(a.y-o.y))/d};
    }) || R;
  }
  if (reprise?.images) return R;
  const a = lame(s), b = lameVue(s, now);
  return { ...R, x: R.x + b.x - a.x, y: R.y + b.y - a.y };
}
/* En relief, chacun a sa taille : les images se cuisent à une seule, celle d'un joueur au milieu du jeu ; ailleurs, à la taille du moment. */
const tailleCuite = () => (relief ? CUIT_RELIEF * GROSSEUR.joueur : undefined), CUIT_RELIEF = 34;
/*
 * LE BÂTON GARDE SA LONGUEUR (JP, 1er janv. 2027 : *pokecheck étire pas le bâton, mais animation que le joueur s'étire*), dans Lisse et dans Pixels :
 * leurs planches n'ont qu'une image du harpon, alors tout le dessin se couche vers la palette (`couche` m au plus à la hauteur des gants), puis
 * avance d'un pas (`pas` m au plus). Nouveau se fend pour vrai (`seFendre`, js/glace-nouveau.js). Rend une matrice de canevas, ou null.
 */
const FENTE = { part: 0.35, couche: 0.6, bras: 0.6, pas: 1.2, gants: 1.1, plat: 0.78 };
function seFendre(s) {
  const loin = s.tendu ? Math.hypot(s.tendu.av, s.tendu.lat) : 0;
  if (nouveau || loin < 0.05 || s.auSol > 0) return null;
  const p = ecran(s.x, s.y), b = lame(s), a = lame({ ...s, av: s.av - s.tendu.av, lat: s.lat - s.tendu.lat }), A = ecran(a.x, a.y), B = ecran(b.x, b.y);
  const ux = (B.x - A.x) / loin, uy = (B.y - A.y) / loin, couche = Math.min(FENTE.couche, loin * FENTE.part), pas = clampN(loin - couche - FENTE.bras, 0, FENTE.pas), h = FENTE.gants * cam.k;
  const c = -couche * ux / h, d = Math.max(FENTE.plat, 1 - 0.22 * couche - couche * uy / h), e = pas * ux - c * p.y, f = p.y * (1 - d) + pas * uy;
  return { m: [1, 0, c, d, e, f], vers: (x, y) => { const q = ecran(x, y); if (x === s.x && y === s.y) return q; const Y = (q.y - f) / d; return { x: q.x - e - c * Y, y: Y }; } };
}
function patineur(s, now) {
  const fente = seFendre(s);
  if (!fente) { dessinerLePatineur(s, now, ecran); return; }
  cx.save(); cx.transform(...fente.m);
  dessinerLePatineur(s, now, fente.vers);
  cx.restore();
}
function dessinerLePatineur(s, now, ecran) {
  const v = Math.hypot(s.vx, s.vy);
  const pose = s.pose || poseDe(s, now);
  // Un plongeon bloque le tir en travers de la trajectoire. Une chute suit la glissade.
  const cap = s.couche > 0 ? s.coucheCap + Math.PI / 2
    : (pose === 'chute' || ((lisse || !relief) && pose === 'tombe1')) && v > 0.3 ? Math.atan2(s.vy, s.vx) : s.cap;
  if (lisse) { const g = gabaritDe(s); lisse.dessiner(cx, s, pose, now, { cadre: taille, k: cam.k * GROSSEUR.joueur, cuit: tailleCuite(), reflet: !relief && refletIci(s), sx: g.sx, sy: g.sy, dpr: taille.dpr, angle: angleEcran(cap), ecran, lame: lameVue(s, now), lat: latVu(s, now), porte: porteLaRondelle(s) }); return; }
  const dir = directionDe(cap);
  if (nouveau) {
    const f=poseNouvelle(s,pose,now), p=ecran(s.x,s.y);
    if(dansSaPlanche(s,pose)) {
      nouveau.auSol(cx,p,f.sy*56,couleurs[s.equipe],s.numero,pose,dir,s.ageChute ?? now-(s.anim?.tombe ?? now),etat.instantNeuf ?? now,calme,s.auSol,s.couche);
      return;
    }
    if(/^(boxe|coup)/.test(pose)) {
      nouveau.combat(cx,p,f.sy*56,couleurs[s.equipe],s.numero,pose,dir,etat.instantNeuf ?? now,calme);
      return;
    }
    // Le corps et la lame ont la même origine entre deux pixels. Arrondir
    // ici faisait alterner deux longueurs de pas à vitesse constante.
    nouveau.peindre(cx,f.index,p,couleurs[s.equipe],s.numero,f.sx,f.sy,calme ? 0 : s.virage || 0,f.rotation);
    return;
  }
  const geste = GESTE_EN_TEMPS[pose.replace(/\d+$/, '')], plus = planchePliee(pose, angleEcran(cap));
  // Les poses de La 94 ont une plongée fixe. En perspective, garder les vues d'origine.
  if (!relief) {
    const angle = angleEcran(cap), temps = +pose.at(-1), tir = TEMPS_TIR[pose.slice(0,-1)]?.[temps-1];
    let penche = plus || geste?.penche(s,temps);
    if (tir) penche = { rot: tir[1]*Math.cos(angle), tasse: tir[2]-.25*tir[1]*Math.abs(Math.sin(angle)) };
    if (pose.startsWith('freinage')) penche = { rot: -PENCHE.frein[temps-1]*Math.cos(angleEcran(Math.atan2(s.vy,s.vx))), tasse: PENCHE.tasse[temps-1] };
    if (pose.startsWith('virage')) penche = { rot: -PENCHE.virage*Math.sin(angle)*Math.sign(Math.sin(angleEcran(cap+(pose[6] === 'D' ? .01 : -.01))-angle)) };
    if (!calme) penche = { ...penche, ...couler(s.id,penche?.rot || 0,penche?.tasse || 0,now) };
    const l = lameVue(s,now), b = ecran(l.x,l.y), p = ecran(s.x,s.y), main = s.cote ?? coteDeLame(s);
    const axe = !calme && porteLaRondelle(s) && lame({ ...s, lat: 0 });
    const mene = axe ? Math.max(-2, Math.min(2, (b.x-ecran(axe.x,axe.y).x)*EPAULES*25/cam.k)) : 0;
    const vie = !calme && pose === 'repos' ? vieDuGeste(s,p,false,main<0,VUES[dir]).split(',').map(Number) : null;
    patinIllustre(cx,s,pose,{ dir, angle, club: couleurs[s.equipe], p, main, mene, vie, calme, now,
      age: s.ageChute ?? now-(s.anim?.tombe || now),
      k: cam.k*GROSSEUR.joueur, glace: cam.k, g: gabaritDe(s), lame: b, baton: batonAuPixel, penche: calme ? null : penche,
      reflet: !relief && refletIci(s) && { haut: LUMIERE.refletHaut, alpha: LUMIERE.reflet } });
    return;
  }
  if (plus) gesteSurGlace(s, plus.planche, dir, false, plus, now);
  else if (geste) gesteSurGlace(s, geste.planche, dir, false, geste.penche(s, Number(pose.replace(/\D/g, '')) || 1), now);
  else if (GESTES_GLACE[pose]) gesteSurGlace(s, pose, dir, false, null, now);
  else dessinerFoulee(s, pose, dir, now, ecran);
}
/*
 * LES GESTES EN TEMPS sur une planche de `GESTES_GLACE` (le lot 3 ; JP, 20 déc. 2026) : la pose dit le geste et son temps
 * (`recoit1`), `planche` l'image, `penche(s, temps)` la penche et le tassement autour des patins.
 *   LA RÉCEPTION : 1, l'attente (la passe vient à lui : la lame ouverte sur la glace, le corps penché vers la rondelle) ;
 *   2, l'amorti (`RECEPTION.amorti` ms après la prise d'une passe : tassé, un peu retenu).
 */
const RECEPTION = { loin: 7, penche: 0.09, amorti: 160 };   // m ; rad ; ms
/* LA MISE EN ÉCHEC ET LA CHUTE EN TEMPS (le lot 5) : la bascule dure `bascule` ms avant la planche couchée ; le redressement, `redresse` ms. */
const CHUTE_TEMPS = { bascule: 140, redresse: 160, penche: 0.4 };
const GESTE_EN_TEMPS = {
  epaule: { planche: 'echec', penche(s, t) {   // l'armé (un peu en arrière, tassé), l'impact (couché vers l'avant), le suivi
    const a = angleEcran(s.cap), k = [-0.05, 0.16, 0.08][t - 1];
    return { rot: k * Math.cos(a), tasse: (t === 1 ? 0.04 : 0) - 0.25 * k * Math.abs(Math.sin(a)) };
  } },
  tombe: { planche: 'repos', penche(s) {   // il bascule dans le sens où il glisse, avant d'être couché
    const a = ecran(s.x, s.y), b = ecran(s.x + s.vx * 0.1, s.y + s.vy * 0.1);
    return { rot: CHUTE_TEMPS.penche * (Math.sign(b.x - a.x) || 1), tasse: 0.08 };
  } },
  leve: { planche: 'repos', penche: () => ({ tasse: 0.08 }) },
  passe: { planche: 'passe', penche(s, t) {   // il pousse la rondelle, le poids la suit, il se redresse
    const a = angleEcran(s.cap), k = [0.05, 0.17, 0.06][t - 1];
    return { rot: k * Math.cos(a), tasse: [0.07, 0.01, 0][t - 1] - 0.25 * k * Math.abs(Math.sin(a)) };
  } },
  recoit: { planche: 'passe', penche(s, t) {
    if (t === 2) return { rot: -0.06 * Math.cos(angleEcran(s.cap)), tasse: 0.06 };
    const R = etat.rondelle, dx = ecran(R.x, R.y).x - ecran(s.x, s.y).x;   // vers la rondelle qui vient, à l'écran
    return { rot: RECEPTION.penche * Math.sign(dx) * Math.min(1, Math.abs(dx) / 40), tasse: 0.02 };
  } },
};
/* Le côté de sa lame, celui du moteur (`s.lat`, + à sa droite) : sa main, ou l'autre côté quand il protège ou feinte. */
const coteDeLame = s => Math.sign(s.lat || (s.p && s.p.main) || -1);
function poseDe(s, now) {
  const v = Math.hypot(s.vx, s.vy);
  const anim = s.anim || (s.anim = {});
  const dePlus = gesteDePlus(s, etat, now);
  let pose = 'repos';
  if (!(s.freine && v > 1.5)) anim.frein = 0;   // un freinage fini : le prochain recommence par son entrée
  if (s.auSol > 0 && !anim.tombe) anim.tombe = now;   // LA CHUTE EN TEMPS : il bascule (	ombe1), couché, se relève, se redresse (leve1)
  if (s.auSol <= 0 && anim.tombe) { anim.tombe = 0; anim.leve = now; }
  if (s.auSol > 0) pose = !(s.couche > 0) && now - anim.tombe < CHUTE_TEMPS.bascule ? 'tombe1' : s.auSol <= 0.24 && !(s.couche > 0) ? 'releve' : 'chute';
  else if (anim.leve && now - anim.leve < CHUTE_TEMPS.redresse) pose = 'leve1';
  else if (etat.arret?.fete?.qui === s.id && !(auFond && now - auFond.t0 < COUP.bras)) pose = 'fete';   // la rondelle entre d'abord, les bras montent ensuite
  else if (dePlus) pose = dePlus;   // la feinte, le revers, la bagarre, la mise en jeu, la fête des autres (js/glace-gestes.js)
  else if (s.harpon > 0 || s.petit > 0) pose = 'harpon';
  else if (anim.tir && now - anim.tir < 320) {   // LE TIR EN TEMPS : armer, frapper, suivre (`TEMPS_TIR`)
    const T = TEMPS_TIR[anim.frappe ? 'frappe' : 'tir'];
    let t = now - anim.tir, k = 0;
    while (k < T.length - 1 && t >= T[k][3]) t -= T[k++][3];
    pose = `${anim.frappe ? 'frappe' : 'tir'}${k + 1}`;
  }
  else if (s.charge > 0 && etat.rondelle.porteur === s.id) {   // la charge du frappé, en trois temps
    pose = `charge${1 + Math.min(2, Math.floor(3 * s.charge / BATON.charge))}`;
  }
  else if (anim.passe && now - anim.passe < 240) pose = `passe${now - anim.passe < 60 ? 1 : now - anim.passe < 160 ? 2 : 3}`;   // LA PASSE EN TEMPS : il pousse, il accompagne, il revient
  else if (anim.recu && now - anim.recu < RECEPTION.amorti) pose = 'recoit2';   // LA RÉCEPTION : l'amorti, puis l'attente
  else if (etat.rondelle.passeVers === s.id && etat.rondelle.porteur !== s.id && Math.hypot(etat.rondelle.x - s.x, etat.rondelle.y - s.y) < RECEPTION.loin) pose = 'recoit1';
  else if (s.elan > 0) { const t = ECHEC.duree - s.elan; pose = `epaule${t < 0.08 ? 1 : t < 0.2 ? 2 : 3}`; }   // LA MISE EN ÉCHEC EN TEMPS : l'armé, l'impact, le suivi
  else if (s.protege) pose = 'protege';   // la lame loin de côté, là où le moteur tient la rondelle
  else if (s.freine && v > 1.5) {   // L'ARRÊT HOCKEY : les lames en travers, en trois temps (`PENCHE`)
    if (!anim.frein) anim.frein = now;
    pose = `freinage${now - anim.frein < PENCHE.entree * 1000 ? 1 : v > PENCHE.sortie ? 2 : 3}`;
  }
  else if (Math.abs(s.virage) > VIRAGE_PENCHE && v > VIRAGE_VITESSE)   // couché dans la courbe, la foulée qui continue (les croisés)
    pose = `virage${s.virage > 0 ? 'D' : 'G'}${s.pousse > 0.1 ? 1 + Math.floor(s.foulee * FOULEES) % FOULEES : 0}`;
  else if (s.pousse > 0.1 && v > 0.3) pose = `patin${1 + Math.floor(s.foulee * FOULEES) % FOULEES}`;   // LA FOULÉE : la phase du moteur, la jambe tendue au coup de patin
  else if (v > 1.2 || etat.rondelle.porteur === s.id) pose = 'glisse';   // il ne pousse plus : les deux lames sur la glace
  else pose = (!s.garde && gesteAuRepos(s, etat, now)) || pose;
  return pose;
}
/* LA NEIGE (JP : *ça feel zéro comme patiner*) : un arrêt hockey, ou un virage sec à vitesse, fait gicler la glace
   des lames devant le patineur, en grains blancs qui s'éteignent. Rien que de l'image : le moteur n'en sait rien. */
const NEIGE = { duree: 0.35, vitesse: 4.5, grains: 2, alpha: 0.65 };   // discrète (JP, 20 déc. 2026 : le style sobre, des effets discrets) : 3 grains à 0,9 avant
/* LE FREIN QUI CRISSE (JP, 19 déc. 2026 : « Le frein seulement ») : quand TON joueur plante ses lames (le bâton à l'envers,
   au-dessus de `FREIN.v` m/s), un crissement, une fois par freinage, pas plus d'un par `FREIN.ecart` s ; le coup de patin et
   le chuintement de la course restent muets (JP, 1er nov. : *pas le bruit de patinage*). */
const FREIN = { v: 3, ecart: 0.45 };
let freinait = false, dernierFrein = -Infinity;
function crissementDuFrein(now) {
  const toi = etat.humains.length && etat.patineurs.find(q => q.id === etat.controles[etat.humains[0]]);
  const v = toi ? Math.hypot(toi.vx, toi.vy) : 0, freine = !!toi && toi.surGlace && !toi.auSol && toi.freine && v > FREIN.v;
  if (freine && !freinait && now - dernierFrein > FREIN.ecart * 1000) { dernierFrein = now; coupDeGlace('frein', 0, { v }); }
  freinait = freine;
}
function neige(s, now) {
  const v = Math.hypot(s.vx, s.vy);
  const fort = s.surGlace && !s.auSol && (s.freine && v > 3 ? 1 : Math.abs(s.virage) > 2.2 && v > 6 ? 0.5 : 0);
  if (!fort) return;
  const a0 = Math.atan2(s.vy, s.vx);
  for (let k = 0; k < NEIGE.grains; k++) {
    const a = a0 + (Math.random() - 0.5) * 1.6, w = NEIGE.vitesse * fort * (0.5 + Math.random());
    anims.push({ type: 'neige', t0: now, dur: NEIGE.duree * 1000 * (0.6 + 0.6 * Math.random()), x: s.x + Math.cos(a0) * 0.3, y: s.y + Math.sin(a0) * 0.3, vx: Math.cos(a) * w + s.vx * 0.3, vy: Math.sin(a) * w + s.vy * 0.3 });
  }
}
/* SON PASSIF EST ALLUMÉ (js/glace-passifs.js) : un anneau doré sous ses patins, qui se vide avec le temps qui reste. */
function passifsSurLaGlace() {
  if (enReprise()) return;
  for (const eq of ['A', 'B']) {
    const a = passifAllume(etat, eq), s = a && (etat.patineurs.find(q => q.id === a.id && q.surGlace) || etat.gardiens.find(g => a.id === `G:${g.equipe}` && !g.retire));
    if (s) rondAuSol(s.x, s.y, MARQUE.rayon * GROSSEUR.joueur + 0.62, COULEURS.or, { ep: 0.16, part: a.reste });   // hors du rond et du souffle de ton joueur
  }
}
/* LE RECEVEUR : quand tu portes la rondelle, l'anneau jaune dit à qui la passe irait ; pointillé, la ligne est barrée (elle sera soulevée). */
function receveur() {
  for (const eq of etat.humains) {
    const ctl = etat.controles[eq];
    if (!ctl || etat.rondelle.porteur !== ctl) continue;
    const toi = etat.patineurs.find(p => p.id === ctl);
    const r = toi && receveurDePasse(etat, toi, batons[eq]);
    if (!r || !r.vers) continue;
    rondAuSol(r.vers.x, r.vers.y, r.vers.rayon * GROSSEUR.joueur + 0.28, COULEURS.passe, { ep: 0.12, sol: G.cos, tirets: r.barree ? 12 : 0 });
  }
}

function gardien(Gd, now) {
  if (Gd.retire) return;
  const R = etat.rondelle;
  // LE PAPILLON : les jambières à plat sur un arrêt, un demi-seconde ; sinon la garde, tourné vers la rondelle.
  // collé au poteau, il reste face au jeu : tourné vers une rondelle derrière le filet, il montrait son dos
  const pose = Gd.pose || poseDuGardien(Gd, now), cap = pose.startsWith('poteau') || nouveau && /^(plonge|glissade)/.test(pose) ? Math.atan2(0, -(Gd.sens || Math.sign(Gd.x))) : faceALaRondelle(Gd, R), dir = 2 * directionDe(cap, 4), miroir = attrapeADroite(Gd);
  if (lisse) {
    // au même agrandi que les patineurs : son papillon y couvre les 2 m qu'il couvre au moteur (`GARDIEN.demi`)
    lisse.officiel(cx, Gd, 'g' + Gd.equipe, Gd.lisse || lisse.gardien(Gd, pose, now, (Gd.vy * Math.cos(cap) - Gd.vx * Math.sin(cap)) * (miroir ? -1 : 1)), { miroir, k: cam.k * GROSSEUR.joueur, cuit: tailleCuite(), dpr: taille.dpr, p: ecran(Gd.x, Gd.y), angle: angleEcran(cap) });
    return;
  }
  if(nouveau) {
    nouveau.gardien(cx,ecran(Gd.x,Gd.y),cam.k*gabaritDe(Gd.allure).sy,couleurs[Gd.equipe],Gd.numero,pose,dir,miroir,etat.instantNeuf ?? now,calme,Gd.masque);
    return;
  }
  const plus = planchePliee(pose, miroir ? Math.PI - angleEcran(cap) : angleEcran(cap));
  if (plus && miroir) { plus.rot *= -1; plus.dx *= -1; }
  const g = GESTE_GARDIEN[pose.replace(/\d+$/, '')], t = Number(pose.replace(/\D/g, '')) || 1;
  if (!relief) {
    const p = ecran(Gd.x,Gd.y), penche = calme ? null : plus || g?.penche(Gd,t);
    const vie = !calme && pose === 'garde' ? vieDuGeste(Gd,p,true,miroir,VUES[dir]).split(',').map(Number) : null;
    filetIllustre(cx,Gd,pose,{p,club:couleurs[Gd.equipe],dir,miroir,k:cam.k,penche,vie});
    return;
  }
  if (plus) { gesteSurGlace(Gd, plus.planche, dir, true, plus); return; }
  if (g) gesteSurGlace(Gd, g.planche(t), dir, true, g.penche(Gd, t)); else gesteSurGlace(Gd, pose, dir, true);
}
/*
 * LE GARDIEN EN TEMPS (le lot 4 ; JP, 20 déc. 2026 : « Le mouvement d'abord ») : la glisse latérale (`gglisse` : la garde
 * penchée vers où il glisse, au-delà de `GARDIEN_TEMPS.glisse` m/s) ; le papillon qui descend (`papillon1` : les
 * jambières à moitié ouvertes, les `descente` premières s), tient (`2`), remonte (`3`, les `remontee` dernières s de `Gd.papillon`) ; l'arrêt
 * (`mitaine1`… et `bloqueur1`…) : l'élan vers la rondelle sur la garde, l'extension, puis le retour. Tout se lit de ce que
 * le moteur écrit déjà (`Gd.papillon` décompte `GARDIEN.papillon.duree`, `Gd.anim` date l'arrêt).
 */
const GARDIEN_TEMPS = { glisse: 0.5, penche: 0.07, pas: 0.22, descente: 0.09, remontee: 0.12, elan: 70, extension: 200 };   // m/s ; rad ; m ; s ; ms
const GESTE_DE_LARRET = { mitaine: 'mitaine', bouclier: 'bloqueur' };   // ce qui arrête (js/physique.js `partTouchee`), et la pose qui le montre ; le reste, le papillon
/*
 * LES DEUX CÔTÉS (JP, 26 déc. 2026 : *avoir deux côtés de gardiens selon*) : celui qui attrape de la droite (data/mitaines.js) est l'image dans le
 * miroir de l'autre. Ses gestes de côté se demandent donc à l'envers : l'image retournée les remet du bon bord.
 */
const attrapeADroite = Gd => (Gd.main ?? Gd.p.main) > 0;
const DE_COTE = /^(plonge|glissade|poteau)([DG])/;
const versLaRondelle = Gd => Math.sign(ecran(etat.rondelle.x, etat.rondelle.y).x - ecran(Gd.x, Gd.y).x) || 1;
const GESTE_GARDIEN = {
  gglisse: { planche: () => 'garde', penche: Gd => {
    const a = ecran(Gd.x, Gd.y), b = ecran(Gd.x + Gd.vx * 0.1, Gd.y + Gd.vy * 0.1);
    // les petits pas : une jambière puis l'autre revient sous lui, tous les `pas` mètres
    return { rot: GARDIEN_TEMPS.penche * Math.sign(b.x - a.x), tasse: 0.03, jambe: [-1, 0, 1, 0][Math.floor((Gd.x + Gd.y + 100) / GARDIEN_TEMPS.pas) % 4] };
  } },
  papillon: { planche: () => 'papillon', penche: (Gd, t) => (t === 2 ? null : { tasse: -0.06, jambe: 2 }) },   // les jambières à moitié ouvertes, en descendant et en remontant
  mitaine: { planche: t => (t === 1 ? 'garde' : 'mitaine'), penche: (Gd, t) => ({ rot: [0.06, 0.1, 0.03][t - 1] * versLaRondelle(Gd), tasse: t === 1 ? 0.03 : 0 }) },
  bloqueur: { planche: t => (t === 1 ? 'garde' : 'bloqueur'), penche: (Gd, t) => ({ rot: [0.06, 0.1, 0.03][t - 1] * versLaRondelle(Gd), tasse: t === 1 ? 0.03 : 0 }) },
};
/* Où il fait face. Dans ses jambières, la rondelle change d'angle d'un coup : il se retournait de profil deux images à chaque arrêt. Il la juge à `FACE` m au moins. */
const FACE = 2.5;
function faceALaRondelle(Gd, R) {
  const s = Gd.sens || Math.sign(Gd.x), devant = (Gd.x - R.x) * s;
  return Math.atan2(R.y - Gd.y, devant > -0.6 ? -s * Math.max(devant, FACE) : R.x - Gd.x);
}
function poseDuGardien(Gd, now) {
  if (Gd.gant?.pris && !(Gd.papillon > 0) && quiLaTient() === Gd) return `mitaine${now - Gd.gant.t0 < GARDIEN_TEMPS.elan ? 1 : now - Gd.gant.t0 < 700 ? 2 : 3}`;   // il la montre, dans son gant
  const P = GARDIEN.papillon, T = GARDIEN_TEMPS, dePlus = gesteDuGardien(Gd, etat, now, LIGNE_BUT, Gd.vy * -Gd.sens);
  if (dePlus) return attrapeADroite(Gd) ? dePlus.replace(DE_COTE, (_, g, c) => g + (c === 'D' ? 'G' : 'D')) : dePlus;
  if (Gd.papillon > 0) return `papillon${etat.t - (Gd.papillonT ?? -9) < T.descente ? 1 : Gd.papillon < T.remontee ? 3 : 2}`;
  if (Gd.anim && now - Gd.anim < 450) {
    const quoi = Gd.animPose || 'papillon', t = now - Gd.anim;
    return quoi === 'papillon' ? 'papillon2' : `${quoi}${t < T.elan ? 1 : t < T.extension ? 2 : 3}`;
  }
  return Math.hypot(Gd.vx, Gd.vy) > T.glisse ? 'gglisse' : 'garde';
}

/* ---------- la reprise d'un but (le lot 4, `REPRISE`) ---------- */
/* Ce qu'on vient de dessiner, gardé : les patineurs sur la glace (leur pose), les gardiens, la rondelle. */
function fouleeEnReprise(s,now) {
  const {index,rotation}=poseNouvelle(s,poseDe(s,now),now);
  return {dessinNeuf:index,dirNeuve:rotation.dir,corpsNeuf:rotation.corps && [...rotation.corps],regardNeuf:rotation.regard*(rotation.miroir ? -1 : 1),balancier:rotation.frappe,mainsNeuves:rotation.mains,
    uneMainNeuve:rotation.uneMain,plongeeNeuve:rotation.plongee,jambesNeuves:rotation.jambes,lameAuSol:rotation.auSol,lameNeuve:rotation.retard,
    pliNeuf:rotation.baisse,leveNeuf:rotation.leve,pencheNeuf:rotation.penche,transfertNeuf:rotation.transfert,assiseNeuve:rotation.assise,
    gabarit:s.gabarit,virage:s.virage,mainTir:s.p?.main};
}
function garderImage(now) {
  const R = rondelleVue(etat.rondelle, now);
  images.push({
    t: etat.t, instantNeuf:now, controles: { ...etat.controles }, officiels: officiels?.map(o => ({ ...o })), bancs: auxBancs(etat.patineurs),
    rondelle: { x: R.x, y: R.y, z: R.z, vx: R.vx, vy: R.vy, porteur: R.porteur, cachee: R.cachee },
    patineurs: etat.patineurs.filter(s => s.surGlace).map(s => ({ id: s.id, numero: s.numero, allure: s.allure, foulee: s.foulee, equipe: s.equipe, nom: s.nom, x: s.x, y: s.y, vx: s.vx, vy: s.vy, cap: s.cap, auSol: s.auSol, couche: s.couche, coucheCap: s.coucheCap, rayon: s.rayon, surGlace: true, charge: 0, pose: poseDe(s, now), ageChute: now - (s.anim?.tombe || now), av: s.av, lat: latVu(s, now), tendu: s.tendu, tend: s.tend, cote: coteDeLame(s),
      ...(nouveau && fouleeEnReprise(s,now)),
      ...(lisse && { lisse: lisse.image(s, poseDe(s, now), now, latVu(s, now), porteLaRondelle(s)) }) })),
    gardiens: etat.gardiens.map(g => ({ equipe: g.equipe, numero: g.numero, allure: g.allure, sens: g.sens, x: g.x, y: g.y, vx: g.vx, vy: g.vy, main: g.p.main, retire: g.retire, masque:g.masque, pose: poseDuGardien(g, now), ...(lisse && { lisse: lisse.vuDuGardien(g) }) })),
  });
  while (images.length && etat.t - images[0].t > Math.max(REPRISE.duree + REPRISE.attente, RALENTI.frais + RALENTI.avant + RALENTI.attente) + 0.3) images.shift();
}
function commencerReprise() {
  if (reprise.scene) { commencerLaCarte(); tenuPasser = true; return; }
  const I = images.filter(f => f.t >= reprise.de && f.t <= reprise.fin);
  if (I.length < 10) { finDeReprise(true); return; }
  reprise.images = I; reprise.t = 0; reprise.neuve = true; tenuPasser = true;
}
/* LE PLAN SERRÉ de la célébration (`planSerre`, js/glace-tele.js), sur le marqueur, et sa bande. */
function cadrerLImage() {
  if (reprise && reprise.attente <= 0) return;   // le balayage la couvre : la reprise prend le cadre à l'image suivante
  let mot = '';
  if (reprise && reprise.but) {
    const t = REPRISE.attente - reprise.attente, z = planSerre(t, mouvementReduit()), s = etat.patineurs.find(p => p.id === reprise.but.qui && p.surGlace) || etat.rondelle;
    if (bandeSortie(t) && !el.classList.contains('sg-au-but')) { const c = bandeDe(reprise.eq); el.style.setProperty('--but', c.bg); el.style.setProperty('--but-ink', c.ink); el.classList.add('sg-au-but'); habiller(bandeDuBut(leBut(reprise.but))); }
    mot = z > 1 ? cadre(ecran(s.x, s.y), z, el.querySelector('.sg-tele').offsetHeight) : '';
  }
  if (canvas.style.transform !== mot) canvas.style.transform = mot;
}
const BAS_DE_REPRISE = 44;   // px : la bande du bas moins le tableau
function cadre(p, z, bas) {
  const [x, y] = serrerSur(p, z, taille, bas);
  return `translate(${x}px, ${y}px) scale(${z})`;
}
/* D'où et comment le but est parti : le tir du marqueur, si c'est le dernier. */
const duTir = j => { const s = j.qui && etat.patineurs.find(p => p.id === j.qui); return s ? `${s.stats.buts} but${s.stats.buts > 1 ? 's' : ''} sur ${s.stats.tirs} tir${s.stats.tirs > 1 ? 's' : ''}` : ''; };
/* LA BANDE DE LA TÉLÉ (js/glace-encadres.js), une à la fois, par-dessus la glace ; vide, elle part et le jeu retrouve ses boutons. */
function habiller(html, milieu = false) {   // `milieu` : une stat, au milieu de l'écran, jamais sous les pouces
  el.querySelector('.sg-tele').innerHTML = html;
  el.classList.toggle('sg-au-milieu', milieu); el.classList.toggle('sg-habille', !!html); el.classList.remove('sg-sort');
}
const bandeDe = eq => ctxJeu.band(choix[eq].club, choix[eq].saison);
const ecussonDe = eq => { const f = ctxJeu.ecusson(choix[eq].club, choix[eq].saison); return !f ? '' : ctxJeu.dessinDuClub?.(f) ? `data:image/svg+xml,${encodeURIComponent(ctxJeu.dessinDuClub(f))}` : `img/logos/${f}.svg`; };
const leNom = id => cotesDuMatch[id.startsWith('G:') ? `G:${gardienDe(id).visage}` : id]?.nom || nomDe(id);   // au complet, « Wayne Gretzky »
const gardienDe = id => etat.gardiens.find(g => `G:${g.equipe}` === id);
const laFace = id => ctxJeu.mug({ id: (id.startsWith('G:') ? gardienDe(id) : etat.patineurs.find(p => p.id === id)).visage });
function leBut(j) {
  const eq = j.equipe, J = etat.match.journal;
  return { ...bandeDe(eq), visage: j.qui ? laFace(j.qui) : `<img src="${ecussonDe(eq)}" alt="">`, club: noms[eq], quand: quandLeBut(j), total: totalDuMarqueur(J, J.indexOf(j)), marqueur: j.qui && leNom(j.qui), passes: j.aides.map(leNom) };
}
const faitsDuMatch = () => ({ etat, suivi, nom: nomDe, quand: quandLeBut, annee, trio: eq => trioALaRemise(etat, eq) });
const decor = () => ({ bg: eq => bandeDe(eq).bg, ink: eq => bandeDe(eq).ink, ecusson: ecussonDe, photo: laFace, nom: leNom, an: eq => choix[eq].saison, saison: laSaison });
/* CETTE ANNÉE-LÀ : la vraie fiche des clubs (data/fiches.json) et la vraie saison de chacun (son shard), pour js/glace-encadres.js. */
let fiches = null, faces = null;
const saVraieSaison = id => cotesDuMatch[id.startsWith('G:') ? `G:${gardienDe(id).visage}` : id]?.p || null;
const laSaison = id => { const p = saVraieSaison(id); return p && { an: p.s, dit: enSaison(p) }; };
const annee = { fiche: eq => { const { club, saison } = choix[eq], l = fiches?.[saison]?.[club]; return l ? { l, saison } : null; }, saison: saVraieSaison };
/* Les deux listes se demandent une fois ; sans réseau, ni fiche ni détourage : les portraits gardent leur cadre. */
async function lireLesListes() {
  const lire = f => fetch(f).then(r => (r.ok ? r.json() : null)).catch(() => null);
  if (!fiches) fiches = await lire('data/fiches.json');
  if (!faces) { const l = await lire('data/faces.json'); faces = l && { detoures: new Set(l.detoures), cadres: new Set(l.cadres) }; }
}
/* Le visage de `id` pour l'aréna : détouré, tel quel s'il est déjà sans fond, dans un cadre sinon ; l'écusson pour qui n'a pas de portrait. */
function visageDe(id) {
  const eq = id.startsWith('G:') ? id[2] : id[0], qui = String((id.startsWith('G:') ? gardienDe(id) : etat.patineurs.find(p => p.id === id)).visage), bg = bandeDe(eq).bg;
  if (!/img\/mugs\/\d/.test(laFace(id))) return { src: ecussonDe(eq), cadre: true, bg };
  return faces?.detoures.has(qui) ? { src: `img/faces/${qui}.webp`, bg } : { src: `img/mugs/${qui}.webp`, cadre: !faces || faces.cadres.has(qui), bg };
}
const visagesDe = q => (q.ids ? q.ids.map(visageDe) : q.genre === 'but' ? [{ src: ecussonDe(q.eq), cadre: true, bg: bandeDe(q.eq).bg }] : []);
const demanderLesFaces = q => { for (const v of visagesDe(q)) new Image().src = v.src; };
/*
 * LE PLAN D'ENSEMBLE DE L'ARÉNA (js/glace-arene.js) : la glace du match, ses gradins, peints une fois par match et par taille d'écran dans un
 * fil à part, dès la présentation ; les joueurs du match, dessinés dessus là où le sifflet les a laissés. `q` : de qui on parle, null : fermé.
 */
let areneVue = '', planVu = null, planPeint = null, vueDeCarte = null, planPret = false;   // pas encore peint : la glace du match reste derrière les visages
function preparerLArene() {
  const w = Math.round(taille.w), h = Math.round(taille.h), cle = `${w}x${h}|${G.cle}`;
  if (areneVue === cle || !w) return;
  areneVue = cle; planPret = false;
  const cv = el.querySelector('.sg-arene canvas');
  const V = CAMERAS[nomDeCamera()].relief ? geometrie(h > w ? 'debout' : 'couchee', G.sens) : G;   // « De côté » couche la glace même au téléphone debout ; le plan large, lui, suit l'écran
  peindreUnPlan(planVu = plan(w, h, V.axe === 'debout', (a, l) => auSol(V, a, l)), im => { if (areneVue === cle && cv.isConnected) { planPeint = im; planPret = true; if (!vueDeCarte) poserLeDecor(im); } });
}
/* Le décor d'une caméra, peint dans un fil à part ; `recu` a son image. UN SEUL fil, qui les peint à la suite et garde la glace et les
   annonces : un fil par angle, ils en ouvraient trois au même sifflet et le jeu n'avait plus de processeur. */
let filDesPlans = null;   // { f, attente : [{ fini, ici }], glace, pubs : ce qu'il a déjà reçu }
function peindreUnPlan(C, recu) {
  const glace = glaceDeHaut(), clair = eq => couleurs[eq].tribune, clubs = { locaux: clair(locaux), eux: clair(locaux === 'A' ? 'B' : 'A'), lieu: lieuDIci() };
  const cle = `${clubs.lieu.cle}|${locaux}|${noms[locaux]}|${clubs.locaux}|${ecusson?.im.complete && ecusson.code}`;
  if (pubsDuPlan?.cle !== cle) { const affiche = affiches(); pubsDuPlan = { cle, pubs: Array.from({ length: 8 }, (_, k) => affiche(k, 20)) }; }
  const { pubs } = pubsDuPlan, fini = d => recu(new ImageData(d, C.w, C.h)), ici = () => fini(peindreLePlan(C, glace, clubs, pubs));
  try {
    const F = filDesPlans ||= ouvrirLeFil();
    F.f.postMessage({ C, clubs, glace: F.glace === glace ? null : glace, pubs: F.pubs === pubs ? null : pubs });
    Object.assign(F, { glace, pubs }); F.attente.push({ fini, ici });
  } catch { ici(); }   // un navigateur sans fil de module : tout de suite
}
let pubsDuPlan = null;   // { cle, pubs }
function ouvrirLeFil() {
  const F = { f: new Worker(new URL('./glace-arene-fil.js', import.meta.url), { type: 'module' }), attente: [] };
  F.f.onmessage = ev => F.attente.shift().fini(ev.data);
  F.f.onerror = () => { F.f.terminate(); filDesPlans = null; for (const { ici } of F.attente.splice(0)) ici(); };
  return F;
}
/* Les joueurs, les gardiens et la rondelle dans l'image d'une caméra, du plus loin au plus proche, à leur taille ; `vif` : leurs gestes (une
   reprise), sinon debout, en garde ; `vide` : les filets seuls, l'entracte. */
function peupler(C, cv, now, vif, vide) {
  const ech = Math.min(2, taille.dpr), g = cv.getContext('2d'), P = etat.rondelle;
  if (cv.width !== Math.round(C.w * ech)) { cv.width = Math.round(C.w * ech); cv.height = Math.round(C.h * ech); }
  g.setTransform(ech, 0, 0, ech, 0, 0); g.clearRect(0, 0, C.w, C.h);
  if (globalThis.__sgMesure) aMesurer = { carre: null, res: reserveDroite(), couverte: true };
  const lieu = (x, y, z = 0) => surLePlan(C, x, y, z), bas = lieu(P.x, P.y), R = lieu(P.x, P.y, vif ? P.z : 0);
  const rond = (q, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(q.x, q.y, Math.max(0.8, a * q.k), Math.max(0.5, a / 2 * q.k), 0, 0, 7); g.fill(); };
  // l'écusson des locaux, à ses proportions (JP, 17 déc. 2026 : *pas squash le logo central*), dans la hauteur du cercle
  const im = ecusson?.im, m = lieu(0, 0);
  if (im?.complete && im.naturalWidth && m.k > 0) {
    const e = 1.6 * Math.min(...[[0, POINT.r], [POINT.r, 0]].map(([x, y]) => Math.hypot(lieu(x, y).x - m.x, lieu(x, y).y - m.y))) / im.naturalHeight, lw = im.naturalWidth * e, lh = im.naturalHeight * e;
    g.globalAlpha = 0.5; g.drawImage(im, m.x - lw / 2, m.y - lh / 2, lw, lh); g.globalAlpha = 1;
  }
  if (!vif) accrocherLesBannieres(g, C, lieu);
  if (!lisse && !nouveau && !vide) return;
  const dedans = q => q.p.k > 0 && q.p.k < PRES * C.w && q.p.x > -C.w && q.p.x < 2 * C.w;   // derrière la caméra, ou le nez dessus : rien
  const buts = [1, -1].map(but => ({ but, p: lieu(but * LIGNE_BUT, 0) })), rondelle = { rond: true, p: bas };
  for (const { s: q, but, p, i } of [...buts, ...(vide ? [] : [rondelle, ...corpsDeGlace(etat).map(s => ({ s, p: lieu(s.x, s.y) })), ...((vif ? officielsRevus : officiels) || []).map((s, i) => ({ s, i, p: lieu(s.x, s.y) }))])].filter(dedans).sort((a, b) => a.p.k - b.p.k)) {
    if (but) { dessinerLeFilet(g, lieu, but, { rouge: PAL.rouge, sombre: '#c3cedb', maille: '#8c9db0' }); continue; }
    if (!q) { if (!vif && rondelleEnMain) continue; if (P.z > 0.15 && vif) rond(bas, 0.15, COULEURS.ombre); rond(R, vif ? 0.22 : 0.17, COULEURS.contour); continue; }
    const b = lieu(q.x + 0.5 * Math.cos(q.cap ?? 0), q.y + 0.5 * Math.sin(q.cap ?? 0)), angle = Math.atan2(b.y - p.y, b.x - p.x);
    if (nouveau) { peuplerEnNouveau(g, q, p, angle, now); continue; }
    const o = { k: p.k * GROSSEUR.joueur, cuit: cam.k * GROSSEUR.joueur, dpr: ech, angle };
    if (q.role) { lisse.officiel(g, vif ? vif['O' + i] ||= {} : q, q.role, lisse.arbitre(q, now), { ...o, p }); continue; }
    if (q.sens != null && !q.id) lisse.officiel(g, vif ? vif['G' + q.equipe] ||= {} : {}, 'g' + q.equipe, vif && q.lisse || lisse.gardien(q, 'garde', now, 0), { ...o, p, miroir: attrapeADroite(q), angle: Math.atan2(R.y - p.y, R.x - p.x) });
    else { const m = gabaritDe(q); lisse.dessiner(g, q, vif ? 'garde' : poseDe(q, now), now, { ...o, reflet: false, sx: m.sx, sy: m.sy, ecran: lieu, lame: lameVue(q, now), lat: vif ? q.lat : latVu(q, now), porte: false }); }
  }
}
/*
 * LES BANNIÈRES DE TES COUPES (js/glace-coupe.js), au plafond de l'aréna, du côté que la caméra regarde : chez toi seulement, jamais dehors ;
 * les plus récentes, `BANNIERE.max` au plus. On les voit derrière le menu et des caméras en relief ; celles d'en haut ne voient pas le plafond.
 */
const BANNIERE = { max: 5, large: 4.6, haute: 6.4, bas: 8.5, relief: 10.5, loin: 5, ecart: 1.1 };
const mesBannieres = () => (locaux !== 'A' || lieuDIci().neige ? [] : bannieresDe(choix.bannieres, choix.A.club).slice(-BANNIERE.max));
function accrocherLesBannieres(g, C, lieu, bas = BANNIERE.bas) {
  const l = mesBannieres(), B = BANNIERE, long = Math.abs(C.f[0]) > Math.abs(C.f[1]), fx = long ? Math.sign(C.f[0]) : 0, fy = long ? 0 : Math.sign(C.f[1]), d = (long ? L : W) / 2 + B.loin, milieu = C.libre ? (C.libre - 0.5) * C.w / lieu(fx * d, fy * d, bas).k : 0;
  const dx = fy * Math.sign(C.u[0] * fy - C.u[1] * fx), dy = -fx * Math.sign(C.u[0] * fy - C.u[1] * fx);   // la droite de l'image, que la vue soit retournée ou non
  l.forEach(({ annee: an }, i) => {
    const t = milieu + (i - (l.length - 1) / 2) * (B.large + B.ecart), coin = (a, z) => lieu(fx * d + dx * (t + a), fy * d + dy * (t + a), z);
    const o = coin(-B.large / 2, bas + B.haute), x = coin(B.large / 2, bas + B.haute), y = coin(-B.large / 2, bas), im = tissu(an);
    g.save(); g.transform((x.x - o.x) / im.width, (x.y - o.y) / im.width, (y.x - o.x) / im.height, (y.y - o.y) / im.height, o.x, o.y);
    g.imageSmoothingEnabled = true; g.drawImage(im, 0, 0); g.restore();
  });
}
/* La bannière d'une année, peinte une fois par match : le club, son écusson, la Coupe. */
function tissu(an) {
  const pret = ecusson?.im.complete && ecusson.im.naturalWidth ? ecusson.im : null, cle = `banniere/${an}/${!!pret}`;
  if (accessoires.has(cle)) return accessoires.get(cle);
  const c = document.createElement('canvas'), q = c.getContext('2d'), { bg, ink, stripe } = bandeDe('A');
  c.width = 230; c.height = 320;
  q.beginPath(); q.moveTo(0, 0); q.lineTo(230, 0); q.lineTo(230, 280); q.lineTo(115, 320); q.lineTo(0, 280); q.closePath(); q.clip();
  q.fillStyle = stripe || ink; q.fillRect(0, 0, 230, 320);
  q.fillStyle = bg; q.beginPath(); q.moveTo(12, 0); q.lineTo(218, 0); q.lineTo(218, 271); q.lineTo(115, 307); q.lineTo(12, 271); q.closePath(); q.fill();
  if (pret) { const e = Math.min(140 / pret.naturalWidth, 110 / pret.naturalHeight), l = pret.naturalWidth * e, h = pret.naturalHeight * e; q.drawImage(pret, 115 - l / 2, 74 - h / 2, l, h); }
  q.fillStyle = ink; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.font = '700 50px "Barlow Condensed", sans-serif'; q.fillText('LA COUPE', 115, 164);
  q.font = '700 72px "Barlow Condensed", sans-serif'; q.fillText(an, 115, 226, 200);
  accessoires.set(cle, c);
  return c;
}
/* Un corps du plan large au dessin « Nouveau », le même que dans le match. */
function peuplerEnNouveau(g, q, p, angle, now) {
  const k = p.k * GROSSEUR.joueur, dir = (Math.round(angle * 4 / Math.PI) + 8) % 8;
  if (q.role) nouveau.officiel(g, p, k, q.role, dir, null, false, calme ? 0 : q.vitesse, now);
  else if (q.sens != null && !q.id) nouveau.gardien(g, p, p.k * gabaritDe(q.allure).sy, couleurs[q.equipe], q.numero, 'garde', 2 * (Math.round(dir / 2) % 4), attrapeADroite(q), now, calme);
  else {
    const pose = poseDe(q, now), f = poseNouvelle(q, pose, now), e = p.k / cam.k;
    if (dansSaPlanche(q, pose)) nouveau.auSol(g, p, k, couleurs[q.equipe], q.numero, pose, dir, now - (q.anim?.tombe ?? now), now, calme, q.auSol, q.couche);
    else nouveau.peindre(g, f.index, p, couleurs[q.equipe], q.numero, f.sx * e, f.sy * e, 0, f.rotation);
  }
}
const PRES = 0.55;
/* LES ANGLES D'UNE REPRISE (js/glace-angles.js) : leur décor se peint dès le geste ; celui qui n'est pas prêt à son tour est sauté. */
const decors = new Map();   // la clé d'un angle → son image ; le filet et le plafond resservent
function preparerLesAngles(R) {
  const s = R.but ? etat.equipes[R.eq].attaque : R.genre === 'arret' ? -etat.equipes[R.eq].attaque : R.genre === 'poteau' ? etat.equipes[R.eq].attaque : 0;
  const ou = etat.patineurs.find(p => p.id === R.sujet) || etat.rondelle, e = { w: Math.round(taille.w), h: Math.round(taille.h) };
  R.angles = !lisse || mouvementReduit() ? [] : R.but ? anglesDuBut(s, e) : [angleDEnBas(s, ou, e)];
  if (R.but && R.angles.length) R.vitesse = REPRISE.suivie;
  peindreLesDecors(R.angles);
}
function peindreLesDecors(l) {
  if (decors.size > 6) decors.clear();
  for (const a of l) if (!decors.has(a.cle)) { decors.set(a.cle, null); peindreUnPlan(a.C, im => decors.set(a.cle, im)); }
}
/* LES CAMÉRAS D'UNE CARTE (JP, 25 déc. 2026 : *plus utiliser les caméras différentes lors de stats*) : le plan large d'abord, puis une coupe au point
   de la mise en jeu, d'en bas derrière un centre ou de côté ; jamais la même deux cartes de suite. */
let derniereVue = '';
function preparerLesVues(R) {
  const p = etat.arret.point;
  if (!lisse || !p) return;
  R.vues = anglesDeLArret(p, { w: Math.round(taille.w), h: Math.round(taille.h) }).sort((a, b) => (a.genre === derniereVue) - (b.genre === derniereVue));
  peindreLesDecors(R.vues);
}
function poserLeDecor(im) {
  const cv = el.querySelector('.sg-plan canvas');
  cv.width = im.width; cv.height = im.height; cv.getContext('2d').putImageData(im, 0, 0);
}
/* La caméra `a` d'une carte ; null : le plan large. */
function changerDeVue(a) {
  if (vueDeCarte === a) return;
  vueDeCarte = a; if (a) derniereVue = a.genre;
  const im = a ? decors.get(a.cle) : planPeint;
  if (im) poserLeDecor(im);
}
/* L'angle suivant, s'il est prêt : l'action repart de plus tard, l'image change d'un coup, comme une coupe à la télé. */
function angleSuivant(duree) {
  let a;
  while ((a = reprise.angles?.shift()) && !decors.get(a.cle));
  if (!a) return false;
  const A = el.querySelector('.sg-angle'), fond = A.querySelector('canvas'), im = decors.get(a.cle);
  fond.width = im.width; fond.height = im.height; fond.getContext('2d').putImageData(im, 0, 0);
  A.hidden = false; Object.assign(reprise, { angle: a, memoire: {}, t: Math.max(0, duree - a.avant), vitesse: a.vitesse, tient: null });
  return true;
}
function montrerLArene(q) {
  const A = el.querySelector('.sg-arene');
  A.hidden = !q;
  if (!q) return;
  preparerLArene();
  const l = visagesDe(q), V = A.querySelector('.sg-visages');
  V.className = `sg-visages sg-v${l.length}`; V.innerHTML = visages(l);
  V.querySelectorAll('img').forEach((i, k) => { i.onerror = () => { i.onerror = null; i.parentNode.className = 'sg-cadre'; i.src = ecussonDe(q.ids ? q.ids[k].replace('G:', '')[0] : q.eq); }; });   // sans réseau : l'écusson de son club
  V.style.setProperty('--bande', `${taille.h - el.querySelector('.sg-tele').getBoundingClientRect().top}px`);   // deux ou trois visages s'assoient sur leur tableau
}
/* Une bande, `duree` s : les passeurs du but, ou un plateau. Elle redescend juste avant la fin. */
const SORTIE = 0.3;
function commencerLaCarte() {
  reprise.carte = 0; reprise.rendu = reprise.coupe = false; anims = [];
  changerDeVue(null);
  canvas.style.transform = ''; el.querySelector('.sg-angle').hidden = true;
  const j = reprise.but;
  habiller(j ? bandeDesPasses({ ...leBut(j), saison: j.qui && laSaison(j.qui) }) : plateau(reprise.scene, decor()), true);
  montrerLArene(j ? { genre: 'but', eq: j.equipe, ids: j.qui ? [j.qui] : null } : reprise.scene);   // sous le balayage, comme un changement de caméra
}
/* PENDANT UNE CARTE, l'horloge du match arrêtée, la glace vit : ils patinent à leur place, le juge de lignes porte la rondelle au point. */
function avancerLArret(dt) {
  if (!etat.arret?.point) return;
  for (let t = Math.min(0.1, dt) + (reprise.pas || 0); (reprise.pas = t) >= PAS_MOTEUR; t -= PAS_MOTEUR) seReplacer(etat);
  rondelleEnMain = menerLesOfficiels(officiels, etat, corpsDeGlace(etat), dt);
}
/* La carte ou la reprise finie, ou passée : tout le monde est rendu, la mise en jeu peut se faire. */
function finirDeSePlacer() {
  if (!etat.arret?.point || etat.match?.fini) return;
  for (let i = 0; i < 1500 && !seReplacer(etat); i++);
  if (officiels) rendreLesOfficiels(officiels, etat, corpsDeGlace(etat));
  avant.pret = false; etat.arret.reste = Math.min(etat.arret.reste, 2 * BALAI.duree - BALAI.couvre);   // le balayage a fini sa course avant la mise en jeu
}
function montrerLaCarte(dt, now) {
  const duree = reprise.suite ? DUREE_PLATEAU - 1 : reprise.scene ? DUREE_PLATEAU : DUREE_CARTE;
  reprise.carte += dt;
  if (!reprise.rendu && reprise.carte >= duree - BALAI.couvre) { reprise.rendu = true; balayer(reprise.eq); }
  if (reprise.carte >= duree && reprise.suite?.length) { reprise.scene = reprise.suite.shift(); commencerLaCarte(); return; }
  if (reprise.carte >= duree) { finDeReprise(); return; }
  if (!reprise.coupe && reprise.carte >= duree / 2) {
    reprise.coupe = true;
    const a = reprise.vues?.find(x => decors.get(x.cle));
    if (a) { reprise.vues.splice(reprise.vues.indexOf(a), 1); changerDeVue(a); }
  }
  el.classList.toggle('sg-sort', reprise.carte >= duree - SORTIE);
  avancerLArret(dt); bancsReprise = auxBancs(etat.patineurs);
  camera(dt);
  const plein = planPret && lisse;   // en Pixels, les joueurs n'ont pas de dessin pour cette caméra : la glace du match
  el.querySelector('.sg-plan').hidden = !plein;
  if (!plein) dessiner(now); else peupler(vueDeCarte?.C || planVu, el.querySelector('.sg-gens'), now);
  bancsReprise = null;
}
/* Le balayage du club `eq` (null : retiré). Sans mouvement, l'image change d'un coup. */
function balayer(eq) {
  const B = el.querySelector('.sg-balai');
  B.hidden = !eq || mouvementReduit();
  if (!B.hidden) B.innerHTML = balai({ ...bandeDe(eq), ecusson: ecussonDe(eq) });
}
/* Les casquettes d'un tour du chapeau des locaux : celles qui volent passent par-dessus les joueurs, les autres sont sur la glace. */
function dessinerLesCasquettes(enVol) {
  if (!casquettes || (enReprise() && reprise.carte == null)) return;
  if (!etat.arret) { casquettes = null; return; }
  const b = bandeDe(locaux), S = echelle(), sans = mouvementReduit();
  for (const q of casquettes.l) {
    const v = casquetteA(q, etat.t - casquettes.t0, etat.arret.reste, sans);
    if (!v || (v.z > 0) !== enVol) continue;
    const c = [b.bg, b.stripe || b.ink, '#d9dde2'][q.teinte], visiere = q.teinte ? b.bg : b.ink, p = ecran(v.x, v.y, v.z);
    cx.globalAlpha = v.alpha;
    cx.drawImage(imageAccessoire(`casquette:${c}:${visiere}`, CASQUETTE, { k: COULEURS.contour, c, l: teinter(c, 0.35), o: teinter(c, -0.3), v: visiere }), auPixel(p.x - CASQUETTE[0].length / 2 * S), auPixel(p.y - CASQUETTE.length / 2 * S), CASQUETTE[0].length * S, CASQUETTE.length * S);
  }
  cx.globalAlpha = 1;
}
/* `passee` : par le bouton, ou sans image à montrer ; rien ne traîne. Sinon, le balayage finit sa course par-dessus le match. */
function finDeReprise(passee = false) {
  if (passee) balayer(null);
  el.classList.remove('sg-au-but'); habiller(''); montrerLArene(null); el.querySelector('.sg-angle').hidden = true; canvas.style.transform = '';
  finirDeSePlacer();
  if (!reprise?.scene) camera(5);   // la reprise l'avait emmenée ailleurs
  reprise = null; flash = { mot: '', reste: 0 };
  dernier = performance.now();
  apresLaReprise();
}
const apresLaReprise = () => { if (etat.match.fini) finDuMatch(); };
/* Une image de la reprise : les deux images gardées qui l'entourent, mélangées ; dessinée comme le match, puis le vrai match revient. */
const TIENT = 0.3;   // s : la dernière image d'un angle, avant la coupe
function rejouer(dt, now) {
  if (reprise.neuve) { reprise.neuve = false; dt = 5; anims = []; el.classList.remove('sg-au-but'); habiller(bandeDeReprise({ ...bandeDe(reprise.eq), titre: reprise.titre, dit: reprise.dit })); }   // la caméra saute d'un coup au début
  const I = reprise.images, t0 = I[0].t;
  reprise.t += Math.min(dt, 0.1) * reprise.vitesse;
  const tc = Math.min(t0 + reprise.t, I[I.length - 1].t);
  let k = 0;
  while (k < I.length - 2 && I[k + 1].t <= tc) k++;
  const a = I[k], b = I[k + 1] || a, f = b.t > a.t ? Math.min(1, (tc - a.t) / (b.t - a.t)) : 0;
  const mel = (p, q) => (q ? { ...p, x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f } : p);
  const vrai = etat;
  etat = {
    ...vrai, humains: [], mej: null, controles: a.controles, instantNeuf:a.instantNeuf,
    rondelle: { ...mel(a.rondelle, b.rondelle), z: a.rondelle.z + (b.rondelle.z - a.rondelle.z) * f },
    patineurs: a.patineurs.map(s => mel(s, b.patineurs.find(q => q.id === s.id))),
    gardiens: a.gardiens.map(g => mel(g, b.gardiens.find(q => q.equipe === g.equipe))),
  };
  const fin = I[I.length - 1].t, auBut = tc >= fin, A = reprise.angle;
  if (auBut && reprise.sortie == null && (reprise.tient = (reprise.tient ?? TIENT) - dt) > 0) { /* l'image du bout tient un instant */ }
  else if (auBut && reprise.sortie == null && angleSuivant(fin - t0)) { etat = vrai; return; }
  else if (auBut && reprise.sortie == null) {
    reprise.sortie = mouvementReduit() ? 0 : BALAI.couvre; balayer(reprise.eq);   // l'image du but tient le temps que le panneau la couvre
    if (reprise.but) anims.push({ type: 'lumiere', cote: vrai.equipes[reprise.eq].attaque, equipe: reprise.eq, t0: now, dur: 2500 });
  }
  if (!A) camera(dt > 1 ? dt : dt * reprise.vitesse);
  officielsRevus = a.officiels?.map((o, i) => mel(o, b.officiels[i])); bancsReprise = a.bancs;
  if (A) peupler(A.C, el.querySelector('.sg-angle canvas + canvas'), now, reprise.memoire); else dessiner(now);
  // LE CADRE SUIT la rondelle, ou le joueur du geste, sans à-coup : la cible glisse
  const q = etat.patineurs.find(p => p.id === reprise.sujet) || etat.rondelle, vif = dt > 1 ? 1 : Math.min(1, dt * 7), V = reprise.vise ||= { x: q.x, y: q.y };
  V.x += (q.x - V.x) * vif; V.y += (q.y - V.y) * vif;
  const z = approche(reprise.t / (fin - t0), mouvementReduit());
  if (A) el.querySelector('.sg-angle').style.transform = cadre(surLePlan(A.C, V.x, V.y, 0.8), 1 + (A.fois - 1) * Math.min(1, Math.max(0, 1 - (fin - tc) / A.avant)), BAS_DE_REPRISE);
  else canvas.style.transform = z > 1 ? cadre(ecran(V.x, V.y), z, BAS_DE_REPRISE) : '';
  officielsRevus = bancsReprise = null; etat = vrai;
  if (auBut && reprise.sortie != null && (reprise.sortie -= dt) <= 0) { if (reprise.but) commencerLaCarte(); else finDeReprise(); }
}
/* Ce qui passe : un front de A ou X ; Start et le bouton « Passer » font `clique`. */
function passer() {
  const appui = Object.values(manettes).some(p => on(p, 0) || on(p, 2)) || touche.passe || touche.tir || boutons.passe || boutons.tir;
  const front = clique || (appui && !tenuPasser);
  tenuPasser = appui; clique = false;
  return front;
}

/* ---------- la diffusion : l'avant-match, l'entracte, l'après-match ---------- */
/* Les stats du match, côte à côte : l'entracte et la fin les lisent. */
function statsDuMatch() {
  const M = etat.match, an = eq => (suivi ? `${suivi.an[eq].buts} en ${suivi.an[eq].occ}` : '—');
  return [['Tirs', M.tirs.A, M.tirs.B], ['Avantage numérique', an('A'), an('B')], ['Tirs bloqués', M.blocs.A, M.blocs.B], ['Mises en échec', M.echecs.A, M.echecs.B], ['Rondelles volées', M.vols?.A || 0, M.vols?.B || 0],
    ['Mises en jeu gagnées', M.mej.A, M.mej.B], ['% d\'arrêts', pctArrets(etat, 'A'), pctArrets(etat, 'B')], ['Minutes de punition', M.pim.A, M.pim.B]];
}
const lesStats = () => comparer(statsDuMatch().map(([mot, a, b]) => [a, mot, b]));
/* Ce que js/glace-diffusion.js raconte : les deux clubs, leur vraie saison ; pendant et après le match, les comptes du moteur et de l'écran. */
const clubDe = eq => `${choix[eq].club}|${choix[eq].saison}`;
/* LA PRÉSENTATION (js/glace-tele.js) : les écussons, le gardien partant, le trio qui commence. */
function clubsPresentes() {
  const ordre = ['AG', 'C', 'AD'];
  return Object.fromEntries(['A', 'B'].map(eq => {
    const sur = etat.patineurs.filter(s => s.equipe === eq && s.surGlace && s.poste !== 'D').sort((a, b) => ordre.indexOf(a.poste) - ordre.indexOf(b.poste));
    const g = etat.gardiens.find(x => x.equipe === eq), q = cotesDuMatch[`G:${g.visage}`], an = annee.fiche(eq);
    return [eq, { ...bandeDe(eq), nom: noms[eq], saison: choix[eq].saison, tag: etat.equipes[eq].tag, ecusson: ecussonDe(eq), fiche: an && `${enFiche(an.l, choix[eq].saison)} · ${an.l[4]} points`, gardien: g.nom, visage: mug(g.visage), arr: q && q.cotes[0][1], trio: sur.map(s => nomDe(s.id)).join(' – ') }];
  }));
}
const compteDuSoir = () => (choix.soir && saison ? compteARegler(saison, choix.B.club) : null);
function faitsDesClubs() {
  const D = choix.diffusion, saison = id => ({ id, nom: nomDe(id), p: saVraieSaison(id) });
  const meneur = eq => etat.patineurs.filter(s => s.equipe === eq && saVraieSaison(s.id)?.pt != null).reduce((m, s) => (!m || saVraieSaison(s.id).pt > m.p.pt ? saison(s.id) : m), null);
  const connus = eq => aConnaitre([...etat.patineurs.filter(s => s.equipe === eq).map(s => ({ id: s.id, nom: s.nom, ov: Number(ovDe(s.id)) || 0, passif: s.p.passif })),
    ...etat.gardiens.filter(g => g.equipe === eq).map(g => ({ id: `G:${eq}`, nom: g.nom, ov: Number(ovDe(`G:${g.visage}`)) || 0, passif: g.p.passif }))]);
  return { nom: eq => noms[eq], connus, saison: eq => choix[eq].saison, fiche: eq => annee.fiche(eq)?.l || null, dit: eq => { const l = annee.fiche(eq); return l ? enFiche(l.l, l.saison) : ''; }, gardien: eq => saison(`G:${eq}`), meneur,
    franchise: eq => franchiseDuCode(choix[eq].club) || choix[eq].club, depart: eq => [...etat.patineurs.filter(s => s.equipe === eq && s.surGlace).map(s => ({ nom: s.nom, poste: s.poste })), { nom: nomDe(`G:${eq}`), poste: 'G' }], cle: clubDe, clubs: clubsPresentes(), n: D.n, vus: D.vus, dernier: D.dernier, compte: compteDuSoir() };
}
function faitsDeLaPeriode(periode) {
  const M = etat.match, S = suivi || nouveauSuivi(), qui = p => p && { id: p.id, nom: nomDe(p.id), eq: p.equipe, ...p.stats };
  return { ...faitsDesClubs(), periode, pointage: M.pointage, journal: M.journal, tirs: eq => { const n = tirsDeLaPeriode(eq, periode - 1); return typeof n === 'number' ? n : M.tirs[eq]; }, tirsDuMatch: M.tirs, lances: S.lances || [], traces: S.traces || {}, an: S.an, zone: S.zone, echecs: M.echecs, mej: M.mej,
    gardien: eq => { const g = etat.gardiens.find(x => x.equipe === eq); return { id: `G:${eq}`, nom: g.nom, arrets: g.arrets, contre: g.contre || 0 }; }, joueur: id => ({ nom: nomDe(id), eq: id[0] }), vedette: eq => qui(vedetteDe(faitsDuMatch(), eq)), quand: quandLeBut,
    toi: etat.humains.length === 1 ? etat.humains[0] : null, suite: M.fusillade ? 'fusillade' : M.prolongation ? 'prolongation' : 'periode',
    vainqueur: M.vainqueur, etoiles: (M.etoiles || []).map(e => ({ ...e, eq: e.equipe })), fusillade: !!M.fusillade, prolongation: !!M.prolongation };
}
/*
 * DERRIÈRE L'HABILLAGE : le plan large de l'aréna. Avant et après le match, les joueurs y sont. ENTRE LES PÉRIODES (JP, 1er janv. 2027 :
 * *caméra full aréna sans joueurs*), ils sont au vestiaire : la glace vide, les deux filets, la foule. Rien n'y bouge : elle se peint une fois.
 */
function peindreLeRideau(dt, now) {
  const vide = rideau === 'entracte', plan = el.querySelector('.sg-plan');
  plan.hidden = !planPret;
  if (!vide || !planPret) { camera(dt); dessiner(now); }
  if (!planPret || vide && antenne.vide === planPeint) return;
  peupler(planVu, el.querySelector('.sg-gens'), now, null, vide);
  if (vide) antenne.vide = planPeint;
}
function ouvrirRideau(genre, periode = 0) {
  const R = el.querySelector('.sg-rideau'), M = etat.match, court = dejaPresente || !choix.encadres;
  let plans, suite;
  if (genre === 'alignements') { plans = avantMatch(faitsDesClubs(), court); if (!choix.encadres) plans = plans.slice(0, 1); plans[0].duree = court ? PRESENTATION.courte : PRESENTATION.pleine; dejaPresente = true; suite = 'Au jeu'; }
  else if (genre === 'entracte') { plans = entrePeriodes(faitsDeLaPeriode(periode)); suite = M.fusillade ? 'Les tirs de barrage' : M.prolongation ? 'La prolongation' : `La ${M.periode}e période`; }
  else { plans = apresMatch(faitsDeLaPeriode(M.periode)); suite = 'Le sommaire'; }
  R.className = `sg-rideau sg-diffuse sg-${genre}`; R.style.setProperty('--haut', `${el.querySelector('.sg-tableau').getBoundingClientRect().bottom}px`);
  R.innerHTML = emission({ nombre: plans.length, suite, stats: genre === 'entracte' });
  R.hidden = false;
  montrerLArene({});
  rideau = genre; antenne = { plans, i: 0, reste: 0 }; tenuPasser = true;
  montrerLePlan(0);
}
/* Le plan `i` à l'écran, et retenu : il passera en dernier la prochaine fois. `stats` : la table au complet à sa place. */
function montrerLePlan(i, stats = false) {
  const R = el.querySelector('.sg-rideau'), D = choix.diffusion;
  if (i !== antenne.i || !antenne.reste) { D.vus = retenir(D.vus, [antenne.plans[i]]); ecrire(choix); }
  Object.assign(antenne, { i, reste: antenne.plans[i].duree || PLAN[rideau], stats });
  R.classList.toggle('sg-presente', antenne.plans[i].type === 'presentation');
  R.querySelector('.sg-ecran').innerHTML = stats ? toutesLesStats(lesStats()) : segment(antenne.plans[i], decor());
  R.querySelectorAll('.sg-points i').forEach((n, k) => n.classList.toggle('sg-ici', k === i));
}
/* Le temps du plan passe, ou on le passe (`oui`) ; au dernier, l'entracte attend le bouton, le reste se ferme seul. */
function changerDePlan(oui, dt) {
  if (antenne.stats) return;
  antenne.reste -= dt;
  if (!oui && antenne.reste > 0) return;
  if (antenne.i + 1 < antenne.plans.length) montrerLePlan(antenne.i + 1);
  else if (rideau !== 'entracte') fermerRideau();
}
function fermerRideau() {
  const final = rideau === 'apres';
  if (rideau === 'entracte') coupDeGlace('maison', 0.2, { chez: etat.equipes[locaux].tag, moment: 'periode' });
  el.querySelector('.sg-rideau').hidden = true; montrerLArene(null);
  rideau = antenne = null;
  dernier = performance.now();
  if (final) leSommaire();
}

/* L'AIR DU LIEU, par-dessus la glace et sous l'habillage : la neige qui tombe et le souffle des joueurs. Rien ne bouge en mouvement réduit. */
function dessinerLAir(now) {
  const { air } = lieuDIci(), { w, h, dpr } = taille;
  if (air !== 'neige') return;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const o = relief ? { e: 0, f: 0 } : origine(), t = calme ? 0 : now, S = Math.max(1, Math.round(echelle() / 1.5));
  cx.fillStyle = COULEURS.blanc;
  for (const q of etat.patineurs) {   // LE SOUFFLE : il fait froid, chacun le sien, plus vite quand il patine
    if (!q.surGlace || q.auSol > 0) continue;
    const v = Math.hypot(q.vx, q.vy), f = (t / (v > 4 ? 900 : 1500) + hache(q.id, 'souffle')) % 1; if (f > 0.55) continue;
    const u = f / 0.55, p = ecran(q.x, q.y, 1.55), d = Math.round(p.x + Math.cos(angleEcran(q.cap || 0)) * (6 + 10 * u) * S), r = (2 + Math.round(3 * u)) * S;
    cx.globalAlpha = 0.5 * (1 - u); cx.fillRect(d - r / 2, Math.round(p.y - 4 * S * u), r, Math.max(S, r - S));
  }
  for (const f of flocons(t, w, h, o.e, o.f)) { cx.globalAlpha = f.a; cx.fillRect(Math.round(f.x), Math.round(f.y), f.c * S, f.c * S); }
  cx.globalAlpha = 1;
}
/* LEUR BLEUE FERMÉE (`bleueFermee`) : rouge vif et plus large, d'un bord à l'autre, sous les joueurs ; elle vient et part en une dizaine d'images. */
const FERMEE = { large: 0.28, pas: 0.12 };
let fermee = { cote: 0, a: 0 };
function dessinerLaBleueFermee() {
  const cote = enReprise() ? 0 : bleueFermee(etat);
  fermee = { cote: cote || fermee.cote, a: clampN(fermee.a + (cote ? FERMEE.pas : -FERMEE.pas), 0, 1) };
  if (!fermee.a) return;
  const x = fermee.cote * BLEUE, y = W / 2 - (relief ? 1.2 : 0.05), coins = [[x - FERMEE.large, -y], [x + FERMEE.large, -y], [x + FERMEE.large, y], [x - FERMEE.large, y]];
  if (relief && coins.some(([a, b]) => surLePlan(relief, a, b).k <= 0)) return;
  cx.beginPath();
  for (const [a, b] of coins) { const p = ecran(a, b); cx.lineTo(p.x, p.y); }
  cx.closePath(); cx.globalAlpha = 0.9 * fermee.a; cx.fillStyle = COULEURS.lumiere; cx.fill(); cx.globalAlpha = 1;
}
let calme = false;   // le téléphone demande moins de mouvement : lu une fois par image, pas à chaque corps
function dessiner(now) {
  calme = mouvementReduit();
  if (rideau || etat.arret || etat.mej || enReprise()) { cuireDAvance(); lisse?.avancer(4); lisse?.avancerLesTetes(1, etat.patineurs.filter(s => s.surGlace)); }
  if (rideau) { cuireDAvance(); cuireDAvance(); lisse?.avancer(16); lisse?.avancerLesTetes(4, etat.patineurs.filter(s => s.surGlace)); }   // derrière le rideau rien ne bouge : trois à la fois, et le match commence avec tout
  const { w, h, dpr } = taille;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.fillStyle = COULEURS.noir; cx.fillRect(0, 0, w, h);
  // LA SECOUSSE : l'écran tremble sur un but, une barre, une mise en échec qui renverse.
  tremble = { x: 0, y: 0 };
  if (secousse && now - secousse.t0 < secousse.dur && !mouvementReduit()) {   // l'écran ne tremble pas pour qui a demandé moins de mouvement
    tremble = ebranlement(secousse, now);
  }
  suivreLaSortie(now);
  if (relief) patinoireEnRelief(); else { repereGlace(); patinoire(); dessinerBancs(); portes(); }
  repereGlace();   // `portes` dessine en pixels d'écran : sans ça, la trace, l'anneau du receveur, la neige, ton rond et l'arc de charge partaient dans le coin de l'écran
  const R = rondelleVue(etat.rondelle, now);
  if (voirPlacement && !relief) placement();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dessinerLaBleueFermee();
  receveur();
  passifsSurLaGlace();
  ciblesDeLaLecon(now);
  const flocon = imageAccessoire('flocon', FLOCON, { b: '#ffffff', a: '#b1d5f1' }), pasNeige = echelle();
  cx.imageSmoothingEnabled = false;
  for (const a of anims) {
    if (a.type !== 'neige') continue;
    const t = (now - a.t0) / 1000, f = 1 - (now - a.t0) / a.dur;
    if (f <= 0) continue;
    const p = ecran(a.x + a.vx * t, a.y + a.vy * t), d = pasNeige * 3;
    cx.globalAlpha = NEIGE.alpha * f;
    cx.drawImage(flocon, auPixel(p.x - d / 2), auPixel(p.y - d / 2), d, d);
  }
  cx.globalAlpha = 1;
  dessinerLesCasquettes(false);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!fete) for (const s of etat.patineurs) if (s.surGlace) marques(s);
  const enMain = rondelleEnMain && etat.arret && !reprise?.images;   // le juge de lignes la porte au point
  const dehors=etat.arret && (etat.arret.genre==='vitre' || sortieR?.arret===etat.arret) && !reprise?.images;
  if (!enMain && !dehors && !fete && !R.cachee) surPlace(R.x, R.y, () => {
  // LE HALO DE LA RONDELLE (JP, 16 déc. 2026 : *visibilité… rondelles*) : un rond jaune au sol sous elle, plein quand elle n'est à personne.
  const halo=MARQUE.halo*tailleRondelle;
  rondAuSol(R.x, R.y, halo, COULEURS.passe, { alpha: R.porteur ? 0.4 : 0.75 });
  // … cerné d'une ombre plus large (JP, 17 déc. 2026 : *grossir ombre autour du puck*) : on la retrouve d'un coup d'œil.
  rondAuSol(R.x, R.y, halo + MARQUE.ombre / 2, COULEURS.contour, { ep: MARQUE.ombre });
  // LA RONDELLE : à la mise en jeu, elle tombe ; en l'air, elle grossit et laisse son ombre au sol.
  const chute = etat.mej ? Math.max(0, etat.mej.reste / MEJ.chute) : 0;
  const z = Math.max(chute * 0.6, R.z || 0);
  // En pixels de sprite, sur la grille (js/glace-rondelle.js) : elle tourne, culbute au choc, flotte en l'air ; elle y grossit et son ombre reste au sol.
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.imageSmoothingEnabled = false;
  const fin = grainFin()*tailleRondelle, sol = ecran(R.x, R.y), haut = ecran(R.x, R.y, z), pose = animerLaRondelle(suiviR, { x: R.x, y: R.y, z, porteur: R.porteur }, now, mouvementReduit());
  if (pose.neige && !pause) neigeDuChoc(R, now);
  for (const c of pose.copies) {
    const p = ecran(c.x, c.y, z), cote = fin * c.px;
    const x = p.x - cote / 2, y = p.y - cote / 2;
    cx.globalAlpha = c.alpha; cx.drawImage(imageRondelle(c.pente, pose.tour), nouveau ? x : auPixel(x), nouveau ? y : auPixel(y), cote, cote);
  }
  cx.globalAlpha = 1;
  const cote = fin * (COTE + Math.min(10,Math.round(z * 7))), loin = 1 - 0.35 * Math.min(1, z / 1.5);
  if (z > 0.05) ellipseAuPixel(sol.x, sol.y, fin * 8 * loin, fin * 4 * loin, COULEURS.ombre);
  cx.drawImage(imageRondelle(pose.pente, pose.tour), auPixel(haut.x - cote / 2), auPixel(haut.y - cote / 2), cote, cote);
  });
  if (lisse) for (const a of anims) if (a.type === 'impact' && now - a.t0 < a.dur) lisse.choc(cx, ecran(a.x, a.y), clampN((now - a.t0) / a.dur, 0, 1), cam.k * GROSSEUR.joueur, couleurs[a.equipe]?.club || couleurs[a.equipe]?.bg || '#e7b344');
  // LES CORPS, en pixels d'écran, du fond de l'écran vers l'avant (le plus bas à l'écran par-dessus).
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const corpsAVoir = [...etat.gardiens.filter(g => !g.retire).map(g => ({ y: ecran(g.x, g.y).y, g })), ...etat.patineurs.filter(s => s.surGlace).map(s => ({ y: ecran(s.x, s.y).y, s }))];
  for (const [i, officiel] of ((reprise?.images ? officielsRevus : officiels) || []).entries()) corpsAVoir.push({ y: ecran(officiel.x, officiel.y).y, officiel, i });
  // Au contact, en lisse : celui qui frappe passe devant celui qu'il frappe.
  if (lisse) for (const c of corpsAVoir) if (c.s && !c.s.auSol && c.s.anim) c.y += now - c.s.anim.contact < 250 ? 0.6 * cam.k : now - c.s.anim.encaisse < 250 ? -0.3 * cam.k : 0;
  if (relief) for (const but of [1, -1]) if (surLePlan(relief, but * LIGNE_BUT, 0).k > 0) corpsAVoir.push({ y: ecran(but * LIGNE_BUT, 0).y, but });
  corpsAVoir.sort((a, b) => a.y - b.y);
  for (const c of corpsAVoir) {
    const q = c.g || c.officiel || c.s;
    if (c.but) dessinerLeFilet(cx, (x, y, z = 0) => ({ ...ecran(x, y, z), k: surLePlan(relief, x, y, z).k }), c.but, { rouge: PAL.rouge, sombre: '#c3cedb', maille: '#8c9db0' });
    else surPlace(q.x, q.y, () => { if (c.g) gardien(q, now); else if (c.officiel) dessinerOfficiel(q, c.i, now); else patineur(q, now); });
  }
  if (dehors) volDansLesGradins(now);
  dessinerLaCoupe();
  dessinerLaVisee(now);
  // LA FLÈCHE AU-DESSUS DE TON JOUEUR, par-dessus les corps : dans une mêlée, c'est elle qu'on retrouve.
  if (!fete) for (const eq of etat.humains) {
    const toi = etat.patineurs.find(q => q.id === etat.controles[eq]);
    if (!toi || !toi.surGlace) continue;
    const p = ecran(toi.x, toi.y), f = MARQUE.fleche, y = Math.round(surPlace(toi.x, toi.y, () => auDessus(toi, p)) ?? -99), x = Math.round(p.x);   // au-dessus du sprite, et de son nom quand il s'affiche
    flecheAuPixel(x, y, f);
  }
  for (const a of anims) {   // L'ÉCLAT d'un arrêt ou d'un poteau : des traits courts qui s'ouvrent, au pixel
    const t = (now - a.t0) / a.dur; if (a.type !== 'eclat' || t >= 1 || calme) continue;
    const p = ecran(a.x, a.y, a.z), S = echelle(), n = a.or ? 8 : 6, r0 = (3 + (5 + 7 * a.force) * t) * S, l = (1 - t) * (2 + 4 * a.force) * S;
    cx.fillStyle = a.or ? COULEURS.toi : COULEURS.contour;   // foncé : du blanc sur la glace ne se voyait pas
    for (let i = 0; i < n; i++) { const g = (i + 0.5) * 2 * Math.PI / n; for (let q = 0; q <= l; q += S) cx.fillRect(auPixel(p.x + Math.cos(g) * (r0 + q) - S / 2), auPixel(p.y + Math.sin(g) * (r0 + q) - S / 2), S, S); }
  }
  dessinerLAir(now);
  // Les impacts, trois images pixelisées et un accent du club; mêmes événements et durées qu'avant.
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.imageSmoothingEnabled = false;
  for (const a of anims) {
    if (a.type !== 'impact' || lisse) continue;
    const t = clampN((now - a.t0) / a.dur, 0, 1);
    if (t >= 1) continue;
    const phase = Math.min(2, Math.floor(t * 3)), accent = couleurs[a.equipe]?.club || couleurs[a.equipe]?.bg || '#e7b344';
    const im = imageAccessoire('impact:' + phase + ':' + accent, IMPACTS[phase], { a: accent, b: '#ffffff' });
    const p = ecran(a.x, a.y), d = Math.max(9 * echelle(), Math.round(cam.k * (1 + 2.4 * t)));
    cx.globalAlpha = 1 - t;
    cx.drawImage(im, Math.round(p.x - d / 2), Math.round(p.y - d / 2), d, d);
  }
  cx.globalAlpha = 1;
  dessinerLesCasquettes(true);
  cercleDeMej(now);
  dessinerLesConfettis(now);
  nomsSurLaGlace(now);
  // LA LUEUR DU BUT : la lampe rougit la glace autour du filet ; avant, un flash blanc sur tout l'écran cachait la rondelle qui entre
  const lueur = !calme && anims.find(a => a.type === 'lueur' && now - a.t0 < a.dur);
  if (lueur) {
    const p = ecran(lueur.cote * (LIGNE_BUT + FILET.profond), 0), r = 7 * cam.k, d = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    d.addColorStop(0, COULEURS.lumiere); d.addColorStop(1, 'rgba(255,40,40,0)');
    cx.globalAlpha = 0.4 * (1 - (now - lueur.t0) / lueur.dur); cx.fillStyle = d; cx.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
    cx.globalAlpha = 1;
  }
  // LA COLONNE DES BOUTONS, À LA TÉLÉ AU DOIGT : la glace s'arrête avant elle (`reserveDroite`), comme les gradins de La 94 couchée.
  const res = reserveDroite();
  if (res) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = COULEURS.colonne; cx.fillRect(w - res, 0, res, h); }
  const carre = vueEntiere || cinema || fete ? null : radar(now);
  if (globalThis.__sgMesure) aMesurer = { carre, res };
  // ton joueur qui change (à la main, tout seul, au début d'une présence) : son nom ; à la même image que sa prise, une seule étiquette
  if (etat.arret) nomsAMontrer.clear();
  // (à l'arrêt, le changement attend : le nom du nouveau se montre quand le jeu reprend, au début de sa présence)
  if (!etat.arret && !enReprise()) for (const eq of etat.humains) { const c = etat.controles[eq]; if (c !== actifsVus[eq]) { actifsVus[eq] = c; if (c) montrerLeNom(c, now); } }   // mesuré au bout de l'image, après `hud` : ce que le navigateur peindra
  // LE BÂTON AU REPOS (JP, 16 déc. 2026 : *les boutons… pas utilisables efficacement*) : au doigt, un anneau pâle dit où poser le pouce gauche.
  if (!doigt && auDoigtSeul() && !rideau && !fete && !enReprise()) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); const pc = pouce(); anneauDuPouce(pc.x, h - pc.bas, 0, 0, null, false); }
  // À DEUX DOIGTS, l'anneau du pouce droit : pâle au repos ; posé, il prend la couleur du geste, et se remplit avec le frappé
  if (deuxDoigts() && auDoigtSeul() && !rideau && !fete && !enReprise()) dessinerLeDroit(dpr);
  if (doigt) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = el.getBoundingClientRect();
    // à une main, l'anneau dit ce que ferait le doigt en se levant : le tir, la passe ou la mise en échec
    const prevu = uneMain() && !enReprise() ? gesteAuLever(doigt, { t: now, x: doigt.x, y: doigt.y }, true) : null, teinte = prevu && (prevu.baton ? COULEURS.blanc : prevu.tir ? COULEURS.vert : prevu.echec ? COULEURS.lumiere : COULEURS.passe);
    const dx = doigt.x - doigt.x0, dy = doigt.y - doigt.y0, m = Math.hypot(dx, dy), cc = Math.min(DOIGT.rayon, m) / (m || 1);
    anneauDuPouce(doigt.x0 - r.left, doigt.y0 - r.top, dx * cc, dy * cc, teinte, true);
  }
  if (!pause) anims = anims.filter(a => now - a.t0 < a.dur);
}
/* Où l'anneau du pouce droit attend : celui du gauche, dans le miroir. */
const placeDuDroit = () => { const p = pouce(); return { x: taille.w - p.x, y: taille.h - p.bas }; };
/* Un mot au-dessus de l'anneau du pouce, ramené dans l'écran. */
function motDuPouce(x, y, mot) {
  cx.font = '700 15px Manrope, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const l = cx.measureText(mot).width / 2 + 8, X = Math.min(x, taille.w - l - 8);
  cx.fillStyle = COULEURS.radarFond; cx.fillRect(X - l, y - 12, 2 * l, 24); cx.fillStyle = COULEURS.blanc; cx.fillText(mot, X, y + 1);
}
/*
 * LA VISÉE SE VOIT (JP, 24 déc. 2026 : *montrer où ça va tirer quand position de tir*) : la rondelle sur ta lame dans leur zone, un
 * pointillé sur la glace et une mire sur le filet, là où le moteur viserait à l'instant (`cibleDuTir`). La mire est grande comme l'écart
 * du tir : de loin, du revers ou au frappé, elle s'élargit. UN CORPS SUR LA LIGNE (JP, le même soir : 10 tirs bloqués contre 1) : le
 * pointillé s'arrête sur lui, barré de rouge, et la mire pâlit : passe, ou change de coin. À une main, seulement quand le doigt levé tirerait. Elle glisse d'un coin à l'autre.
 * LA MIRE RONDE, SEULE (JP, 26 déc. 2026 : *garder la visée ronde sur le but*) : les neuf zones se lisent à sa place sur le vrai filet, sans filet quadrillé à côté.
 */
let mire = null;   // { y, z, large, t }
function dessinerLaVisee(now) {
  const eq = etat.humains[0], toi = !enReprise() && !etat.arret && !etat.mej && toiLePorteur();
  let baton = penches[eq];
  if (toi && uneMain() && auDoigt) {
    const f = doigt && gesteAuLever(doigt, { t: now, x: doigt.x, y: doigt.y }, true);
    if (!f || !f.tir) { mire = null; return; }
    baton = f.g;
  }
  const c = toi ? cibleDuTir(etat, toi, baton, toi.charge / BATON.charge) : null;
  if (!c) { mire = null; return; }
  const k = mire ? 1 - Math.exp(-(now - mire.t) / 60) : 1;
  mire = { y: mire ? mire.y + (c.y - mire.y) * k : c.y, z: mire ? mire.z + (c.z - mire.z) * k : c.z, large: mire ? mire.large + (c.large - mire.large) * k : c.large, t: now };
  const lm = lame(toi), a = ecran(lm.x, lm.y), ferme = c.bloque && ecran(c.bloque.x, c.bloque.y), b = ferme || ecran(c.x, mire.y), h = ecran(c.x, mire.y, mire.z), r = Math.max(7, Math.min(FILET.large / 2, 1.5 * mire.large) * cam.k), part = partFrappee(toi);
  cx.save();
  cx.setLineDash([4, 7]); cx.lineCap = 'round';
  const trait = (l, coul, f) => { cx.beginPath(); f(); cx.lineWidth = l; cx.strokeStyle = coul; cx.stroke(); };
  const fil = () => { cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); }, rond = () => cx.arc(h.x, h.y, r, 0, 2 * Math.PI);
  cx.globalAlpha = 0.55; trait(3, COULEURS.radarFond, fil); trait(1.5, COULEURS.blanc, fil);
  cx.setLineDash([]); cx.globalAlpha = 1;
  if (ferme) {
    const x = () => { cx.moveTo(b.x - 7, b.y - 7); cx.lineTo(b.x + 7, b.y + 7); cx.moveTo(b.x + 7, b.y - 7); cx.lineTo(b.x - 7, b.y + 7); };
    trait(6, COULEURS.radarFond, x); trait(3, COULEURS.lumiere, x); cx.globalAlpha = 0.4;
  }
  const teinte = part > 0 ? COULEURS.passe : COULEURS.vert;
  trait(5, COULEURS.radarFond, rond); trait(2.5, teinte, rond);
  cx.beginPath(); cx.arc(h.x, h.y, 2.5, 0, 2 * Math.PI); cx.fillStyle = COULEURS.blanc; cx.fill();
  cx.restore();
}
function dessinerLeDroit(dpr) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!droit) {   // au repos ; appris (`DROIT_APPRIS` gestes), il se fait discret : il couvrait tes défenseurs
    const p = placeDuDroit(); cx.globalAlpha = gestesDroits < DROIT_APPRIS ? 1 : 0.35; anneauDuPouce(p.x, p.y, 0, 0, null, false); cx.globalAlpha = 1;
    // tant que tu n'as pas chargé un frappé, l'anneau dit comment, la rondelle sur ta lame
    if (!choix.frappeVu && !etat.arret && !etat.mej && etat.rondelle.porteur === etat.controles[etat.humains[0]]) motDuPouce(p.x, p.y - DOIGT.rayon - 16, 'Recule, puis pousse : frappé');
    return;
  }
  const r = el.getBoundingClientRect(), a = droit.baton ? { x: droit.baton.x0, y: droit.baton.y0 } : droit.trace[0], b = droit.trace[droit.trace.length - 1], dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy), cc = Math.min(DOIGT.rayon, m) / (m || 1);
  const f = m > 8 && !droit.baton && !droit.poke ? gesteDroit({ x: dx / m, y: dy / m }) : null, toi = etat.patineurs.find(p => p.id === etat.controles[etat.humains[0]]);
  const teinte = droit.poke && !droit.fait ? COULEURS.blanc : droit.tenu && toi && etat.rondelle.porteur === toi.id ? COULEURS.vert : f && (f.tir ? COULEURS.vert : f.echec ? COULEURS.lumiere : COULEURS.passe);
  anneauDuPouce(a.x - r.left, a.y - r.top, dx * cc, dy * cc, teinte || null, true);
  const part = toi && droit.tenu && etat.rondelle.porteur === toi.id ? partFrappee(toi) : 0;
  if (toi && droit.tenu && !droit.fait && etat.rondelle.porteur === toi.id) {
    // LA CHARGE SE VOIT AUTOUR DU POUCE, qui cache l'anneau : la piste pâle dès qu'il arme, elle se remplit ; le mot dit où on en est
    const X = a.x - r.left, Y = a.y - r.top, R = DOIGT.rayon + 14, plein = part >= 1, tour = (p, l, c) => { cx.beginPath(); cx.arc(X, Y, R, -Math.PI / 2, -Math.PI / 2 + p * 2 * Math.PI); cx.lineWidth = l; cx.strokeStyle = c; cx.stroke(); };
    tour(1, 12, COULEURS.doigtNuit); if (part > 0) tour(part, 8, plein ? COULEURS.vert : COULEURS.passe);
    motDuPouce(X, Y - R - 18, part > 0 ? (plein ? 'Pousse !' : 'Frappé') : 'Il arme…');
  }
}
/* Un volume de la glace (x, y, z de chaque coin) à l'écran : son rectangle en px CSS. */
function boite(xs, ys, zs) {
  const pts = [];
  for (const x of xs) for (const y of ys) for (const z of zs) pts.push(ecran(x, y, z));
  return { x0: Math.min(...pts.map(p => p.x)), y0: Math.min(...pts.map(p => p.y)), x1: Math.max(...pts.map(p => p.x)), y1: Math.max(...pts.map(p => p.y)) };
}
/*
 * LES NOMS SUR LA GLACE (`NOM`), placés d'après la position du joueur sur la glace et la hauteur dessinée (`DESSIN`), pas
 * d'après son sprite (un autre dessin des patineurs ne les déplace pas). Pour chacun, du plus ancien au plus récent : les
 * places au-dessus de son casque, au-dessus de ta flèche, à sa droite, à sa gauche, sous ses patins, plus haut, puis à
 * ses pieds et en coin (30 déc. 2026 : au CI, couché, 3 noms sur 36 n'avaient aucune place) ; ramenées dans
 * l'écran (à 8 px des bords, hors de la colonne des boutons). Interdit : la rondelle, les filets, les gardiens, les curseurs,
 * les noms déjà posés (à 2 px près) et le casque du joueur nommé. Parmi les places permises, celle qui couvre le moins les
 * autres joueurs (JP, 22 déc. 2026, sur #671 : une étiquette cachait presque tout un joueur) ; à égalité, la première. Couvrir
 * un joueur reste permis en dernier recours, sinon le nom manquerait dans une mêlée. Sans place permise, il attend l'image
 * suivante.
 */
function nomsSurLaGlace(now) {
  nomsPoses = []; nomsSansPlace = []; obstaclesDesNoms = null;
  const eqA = etat.match && !etat.arret && !etat.mej && !enReprise() && !cinema ? clubEnPossession(now) : null, avec = etat.humains.includes(eqA);
  const dt = now - equipiersVus; equipiersVus = now; equipiersPoses = [];
  if (!avec) equipiers.clear();
  if (!nomsAMontrer.size && !avec || etat.arret || enReprise()) return;
  const { w, h, dpr } = taille, res = reserveDroite(), R = etat.rondelle, r = ecran(R.x, R.y, R.z || 0);
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const curseurs = etat.humains.map(eq => etat.patineurs.find(q => q.id === etat.controles[eq])).filter(q => q && q.surGlace).map(q => {
    const p = ecran(q.x, q.y), fl = MARQUE.fleche, y = Math.round(auDessus(q, p)), x = Math.round(p.x);   // la flèche (`dessiner`)
    return { x0: x - fl - 1, y0: y - fl - 1, x1: x + fl + 1, y1: y + 1 };
  });
  const O = {
    rondelle: { x0: r.x - 7, y0: r.y - 7, x1: r.x + 7, y1: r.y + 7 },
    filets: [1, -1].map(sg => boite([sg * LIGNE_BUT, sg * (LIGNE_BUT + FILET.profond)], [-FILET.large / 2, FILET.large / 2], [0, FILET.haut])),
    gardiens: etat.gardiens.filter(g => !g.retire).map(g => boite([g.x - 0.7, g.x + 0.7], [g.y - 0.9, g.y + 0.9], [0, 1.6])),
    curseurs,
  };
  obstaclesDesNoms = O;
  O.joueurs = etat.patineurs.filter(q => q.surGlace).map(q => ({ id: q.id, ...silhouette(q) }));
  const pris = [O.rondelle, ...O.filets, ...O.gardiens, ...O.curseurs];
  if (cercleVu) pris.push(cercleVu);
  const libre = b => !pris.some(o => seCroisent({ x0: b.x0 - 2, y0: b.y0 - 2, x1: b.x1 + 2, y1: b.y1 + 2 }, o)) && !nomsPoses.some(o => seCroisent(b, o));
  cx.textAlign = 'left'; cx.textBaseline = 'middle';
  for (const [id, t0] of [...nomsAMontrer].sort((a, b) => a[1] - b[1])) {
    if (now - t0 >= NOM) { nomsAMontrer.delete(id); continue; }
    const s = etat.patineurs.find(q => q.id === id);
    if (!s || !s.surGlace) continue;
    cx.font = BADGE_POLICE; const bw = s.badge ? cx.measureText(s.badge).width + 4 : 0;
    cx.font = NOM_POLICE;
    const vedette = cinema?.vedette === id, mot = (vedette ? `${s.nom} · ${cinema.mot}` : s.nom).toUpperCase(), lw = Math.ceil(cx.measureText(mot).width + 10 + bw), lh = 16;
    const p = ecran(s.x, s.y), lui = O.joueurs.find(j => j.id === id), haut = lui.y0, fleche = auDessus(s, p) - MARQUE.fleche;
    const places = [[p.x - lw / 2, haut - 3 - lh], [p.x - lw / 2, fleche - 3 - lh], [lui.x1 + 4, haut + 2], [lui.x0 - 4 - lw, haut + 2], [p.x - lw / 2, lui.y1 + 2], [p.x - lw / 2, haut - 3 - 2 * lh - 6],
      [lui.x1 + 4, lui.y1 - lh], [lui.x0 - 4 - lw, lui.y1 - lh], [lui.x1 + 4, haut - 3 - lh], [lui.x0 - 4 - lw, haut - 3 - lh], [p.x - lw / 2, lui.y1 + 6 + lh]];
    let b = null, moins = Infinity;
    for (const [x, y] of places) {
      const x0 = Math.round(clampN(x, 8, w - res - 8 - lw)), y0 = Math.round(clampN(y, 8, h - 8 - lh));
      const c = { x0, y0, x1: x0 + lw, y1: y0 + lh };
      if (x0 < 8 || !libre(c) || seCroisent(c, lui.tete)) continue;
      const couvre = O.joueurs.reduce((n, j) => n + (j.id === id ? 0 : Math.max(0, Math.min(c.x1, j.x1) - Math.max(c.x0, j.x0)) * Math.max(0, Math.min(c.y1, j.y1) - Math.max(c.y0, j.y0))), 0);
      if (couvre < moins) { moins = couvre; b = c; }
      if (!couvre) break;
    }
    if (!b) { nomsSansPlace.push(id); continue; }
    nomsPoses.push({ ...b, id, mot, badge: s.badge || '' });
    cx.globalAlpha = Math.min(1, (NOM - (now - t0)) / 250);
    cx.fillStyle = !vedette ? couleurs[s.equipe].bg : cinema.faute ? COULEURS.ligne : COULEURS.passe; cx.fillRect(b.x0, b.y0, lw, lh);
    cx.strokeStyle = COULEURS.contour; cx.lineWidth = 1; cx.strokeRect(b.x0 + 0.5, b.y0 + 0.5, lw - 1, lh - 1);   // cerné : le chandail blanc se lit sur la glace
    cx.fillStyle = !vedette ? couleurs[s.equipe].ink : cinema.faute ? COULEURS.blanc : COULEURS.noir;
    if (s.badge) { cx.font = BADGE_POLICE; cx.fillText(s.badge, b.x0 + 5, b.y0 + 9); cx.font = NOM_POLICE; }
    cx.fillText(mot, b.x0 + 5 + bw, b.y0 + 8);
    cx.globalAlpha = 1;
  }
  if (avec) nommerLesEquipiers(eqA, O, libre, dt, w - res, h);
}
function nommerLesEquipiers(eq, O, libre, dt, w, h) {
  const radar = carreDuRadar()?.cadre;
  for (const s of etat.patineurs) {
    const lui = s.equipe === eq && O.joueurs.find(j => j.id === s.id);
    if (!lui || Object.values(etat.controles).includes(s.id) || nomsPoses.some(n => n.id === s.id)) { equipiers.delete(s.id); continue; }
    const mot = s.nom.toUpperCase(), lw = largeurDe(mot), lh = EQUIPIER.haut, m = (lui.x0 + lui.x1) / 2, E = equipiers.get(s.id) || { place: 0, alpha: 0 };
    const places = [[m - lw / 2, lui.y1 + 1], [m - lw / 2, lui.y0 - 2 - lh], [lui.x1 + 2, lui.y1 - lh], [lui.x0 - 2 - lw, lui.y1 - lh]].map(([x, y]) => ({ x0: x, y0: y, x1: x + lw, y1: y + lh }));
    const va = b => b.x0 >= 4 && b.y0 >= 4 && b.x1 <= w - 4 && b.y1 <= h - 4 && libre(b) && !(radar && seCroisent(b, radar)) && !equipiersPoses.some(o => seCroisent(b, o)) && !O.joueurs.some(j => (j.id === s.id ? seCroisent(b, j.tete) : seCroisent({ x0: b.x0 - EQUIPIER.loin, y0: b.y0 - EQUIPIER.loin, x1: b.x1 + EQUIPIER.loin, y1: b.y1 + EQUIPIER.loin }, j)));
    const place = va(places[E.place]) ? E.place : places.findIndex(va);
    if (place < 0) { equipiers.delete(s.id); continue; }
    const alpha = place === E.place ? Math.min(1, E.alpha + dt / EQUIPIER.fondu) : 0, b = places[place];
    equipiers.set(s.id, { place, alpha });
    equipiersPoses.push({ ...b, id: s.id, mot });
    const im = etiquetteDe(mot, lw);
    cx.globalAlpha = alpha; cx.drawImage(im, Math.round(b.x0 * taille.dpr) / taille.dpr, Math.round(b.y0 * taille.dpr) / taille.dpr, im.width / taille.dpr, im.height / taille.dpr); cx.globalAlpha = 1;
  }
}
/* Le radar : toute la glace, en petit, dans le coin du bas à droite (du haut, au doigt) ; debout ou couchée, comme l'écran. */
const RADAR_VOIT = 0.85;   // l'écran montre déjà cette part de la longueur de la glace : le radar ne dirait rien de plus, il cacherait un coin
/*
 * LE RADAR NE CACHE RIEN QUI COMPTE (la revue du 21 déc. 2026 : debout, il couvrait le filet qu'on vise au moment du tir). Il
 * s'efface d'un coup quand son carré toucherait un filet, son enclave et son gardien (`zonesDesFilets`) ou la rondelle, à
 * `RADAR_JEU.marge` px près ; il revient en fondu (`RADAR_JEU.retour` ms) quand la place est libre. Quand un filet est à l'écran,
 * l'écran dit déjà où l'on est. Pendant la reprise d'un but, il n'est pas là.
 */
const RADAR_JEU = { marge: 8, retour: 300 };
let radarLibre = 0;   // l'heure où la place du radar s'est libérée
/* Les filets à l'écran, chacun avec son enclave et la hauteur de son gardien : des rectangles en px CSS. */
function zonesDesFilets() {
  return [1, -1].map(sg => {
    const pts = [];
    for (const x of [sg * (LIGNE_BUT - FILET.enclave), sg * (LIGNE_BUT + FILET.profond)]) for (const y of [-FILET.enclave, FILET.enclave]) for (const z of [0, 1.9]) pts.push(ecran(x, y, z));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  });
}
const seCroisent = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/* Le carré du radar à l'écran (son cadre compris), ou null quand la vue n'en a pas besoin. */
function carreDuRadar() {
  const { w, h } = taille;
  if (champ(cam, G, vue()).long >= L * RADAR_VOIT) return null;
  const debout = G.axe === 'debout';
  if (TACTILE && (etat.mej || eclatMej) && (w<390 || h<430)) return null;
  const y=relief && !debout && h>w || w<360 ? sousLeTableau()+12 : taille.radar;
  const libre=h-y-taille.bas-(auxBoutons() ? 225 : 105);
  const grand=TACTILE ? Math.min(132,libre*(debout ? 1 : 132/56),w*.34) : 132;
  if (grand<76) return null;
  const petit=grand*56/132,larg=debout ? petit : grand,haut=debout ? grand : petit;
  const x0 = w - larg - 10 - taille.droite, y0 = TACTILE ? y : h - haut - (taille.large ? 60 : 96);
  return { x0, y0, larg, haut, cadre: { x0: x0 - 3, y0: y0 - 3, x1: x0 + larg + 3, y1: y0 + haut + 3 } };
}
/*
 * LA STAT EN JEU (js/glace-encadres.js décide laquelle, quand et où ; ici, les faits et les places prises). Le DOM ne s'écrit
 * que quand elle vient ou part. Couché, elle part aussi dès qu'un joueur ou la rondelle approche.
 */
const APPROCHE_ENCADRE = 14;   // px autour de la rondelle ; un joueur, la moitié
function ceQuiBouge(marge = APPROCHE_ENCADRE) {
  const R = etat.rondelle, r = ecran(R.x, R.y, R.z || 0), m = marge + 5, j = marge / 2;
  return [...etat.patineurs.filter(s => s.surGlace).map(silhouette), ...etat.gardiens.filter(g => !g.retire).map(g => boite([g.x - 0.7, g.x + 0.7], [g.y - 0.9, g.y + 0.9], [0, 1.9]))]
    .map(q => ({ x0: q.x0 - j, y0: q.y0 - j, x1: q.x1 + j, y1: q.y1 + j })).concat({ x0: r.x - m, y0: r.y - m, x1: r.x + m, y1: r.y + m });
}
function encadrer(dt) {
  const M = etat.match;
  if (!M) return;
  const n = H.en, avant = file.actif, { jeu } = ecranDuJeu(etat, { reprise }), porteur = etat.rondelle.porteur && etat.patineurs.find(p => p.id === etat.rondelle.porteur);
  const permis = choix.encadres && !pause && !rideau && !reprise && !M.fini && !M.fusillade && !M.ronde && !M.bagarre && !(porteur && enEchappee(etat, porteur))
    && !(avant && encadreIci && ceQuiBouge().some(q => seTouchent(encadreIci, q)));
  const q = choisir(file, faitsDuMatch(), pause ? 0 : dt, { enJeu: jeu && !pause, permis });
  if (avant && !file.actif) { n.hidden = true; encadreIci = null; }
  if (!q || (attendre -= dt) > 0) return;
  attendre = 0.3;
  const rect = x => { const r = x.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; }, voir = s => [...el.querySelectorAll(s)].map(rect).filter(r => r.x1 > r.x0);
  const radar = carreDuRadar(), P = placeDe({ w: taille.w, h: taille.h, tableau: rect(H.T), radar: radar && radar.cadre });
  const r = poserLaLigne(n, q, { bg: eq => bandeDe(eq).bg, ink: eq => bandeDe(eq).ink, ecusson: ecussonDe }, P, P.sous ? voir('.sg-punis, .sg-flash') : [...voir('.sg-rond, .sg-haut > *, .sg-punis, .sg-flash, .sg-bas > *'), ...(radar ? [radar.cadre] : []), ...ceQuiBouge()]);
  if (r) { encadreIci = P.sous ? null : r; montrer(file, q); }
}
/*
 * CE QUE L'ÉCRAN A POSÉ, POUR LES JUGES (scripts/essai_glace_ecran.mjs) : seulement quand un juge le demande
 * (`globalThis.__sgMesure`, un tableau), une ligne par image — le cadre du radar s'il est dessiné, les filets, la rondelle, le
 * bout de la glace dessinée, les boutons du doigt s'ils se voient, la reprise, les gestes donnés au moteur. Jamais en jeu.
 */
let aMesurer = null;
function mesurerLEcran(entrees = null) {
  if (!aMesurer || !etat) return;
  const { carre: radarDessine, res, couverte } = aMesurer;   // `couverte` : une autre caméra montre la scène, les gradins du match n'y sont pas
  aMesurer = null;
  const { w, h } = taille, R = etat.rondelle, coins = [[-L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2], [L / 2, -W / 2]].map(([x, y]) => ecran(x, y));
  const rect = n => { const r = n.getBoundingClientRect(); return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom }; };
  const dg = el.querySelector('.sg-doigt'), voit = dg && getComputedStyle(dg).display !== 'none' && getComputedStyle(dg).visibility !== 'hidden';
  const m = globalThis.__sgMesure;
  const M = etat.match;
  m.push({ gestes: Object.values(entrees || {}).flatMap(q => ['passe', 'tir', 'echec', 'changer', 'feinte', 'ligne', 'recul', 'pied', 'vif'].filter(k => q[k])), camera: nomDeCamera(), w, h, res, reprise: enReprise(), carte: enReprise() ? reprise.carte : null, casquettes: casquettes ? casquettes.l.length : 0, horloge: M ? `P${M.periode} ${Math.round(M.reste)} s, ${M.pointage.A}-${M.pointage.B}${etat.arret ? `, arrêt ${etat.arret.genre || ''}` : ''}${etat.mej ? ', mise en jeu' : ''}${pause ? ', pause' : ''}${rideau ? ', rideau' : ''}` : '', radar: radarDessine, filets: zonesDesFilets(), foule: { pose: fondEcran.pose, prets: fondEcran.prets.size, locaux, but: !couverte && anims.find(a => a.type === 'lumiere')?.equipe || null }, rondelle: ecran(R.x, R.y, R.z || 0),
    glace: { x0: Math.max(0, Math.min(...coins.map(p => p.x))), x1: Math.min(w - res, Math.max(...coins.map(p => p.x))) },
    boutons: voit ? [...dg.querySelectorAll('.sg-rond')].map(rect) : [], pouce: !doigt && auDoigtSeul() && !rideau && !enReprise(),
    plateau: reprise && reprise.scene && reprise.carte != null ? reprise.scene.cle || reprise.scene.genre : null, encadre: file.actif ? { cle: file.actif.cle, reste: file.actif.reste, ...encadreIci } : null, mobiles: globalThis.__sgEncadres ? ceQuiBouge(0) : null,
    anneau: (pc => ({ x0: pc.x - 48, y0: h - pc.bas - 48, x1: pc.x + 48, y1: h - pc.bas + 48 }))(pouce()),
    cercleMej: cercleVu, mejFin: derniereMej,
    arret: !!etat.arret, seul: (p => !!p && enEchappee(etat, p))(etat.patineurs.find(p => p.id === R.porteur)), actif: etat.controles[etat.humains[0]] || null, porteurId: R.porteur || null, prises: prisesDeLImage,
    noms: nomsPoses, equipiers: equipiersPoses, enPossession: equipiersVus && possession.eq, sansPlace: nomsSansPlace, attendus: [...nomsAMontrer.keys()], obstacles: obstaclesDesNoms,
    pres: (() => { const q = nomsPoses.map(n => etat.patineurs.find(p => p.id === n.id)).filter(Boolean); return q.some(p => Math.abs(p.x) > LIGNE_BUT - 8 && Math.abs(p.y) < 8); })(),
    porteur: (etat.patineurs.find(p => p.id === R.porteur) || {}).nom || null, barre: (() => { const b = el.querySelector('.sg-porteur'); return b && b.textContent ? { mot: b.textContent, ...rect(b.firstElementChild || b) } : null; })() });
  if (m.length > 4000) m.splice(0, m.length - 4000);
}
/* Ce que le radar couvrirait : un filet ou la rondelle. */
function radarCouvre(c) {
  const m = RADAR_JEU.marge, z = { x0: c.cadre.x0 - m, y0: c.cadre.y0 - m, x1: c.cadre.x1 + m, y1: c.cadre.y1 + m };
  const R = etat.rondelle, p = ecran(R.x, R.y, R.z || 0);
  return zonesDesFilets().some(f => seCroisent(z, f)) || seCroisent(z, { x0: p.x - 6, y0: p.y - 6, x1: p.x + 6, y1: p.y + 6 });
}
function radar(now) {
  const { dpr } = taille;
  const c = carreDuRadar();
  if (!c || enReprise() || (reprise && reprise.but) || radarCouvre(c)) { radarLibre = 0; return null; }
  if (!radarLibre) radarLibre = now;
  const { x0, y0, larg, haut } = c;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.globalAlpha = Math.min(1, (now - radarLibre) / RADAR_JEU.retour);
  // une vraie petite patinoire : ses coins ronds, ses lignes, et le cadre de ce que l'écran montre
  const k = Math.max(larg, haut) / L, coin = COIN * k, forme = (m, r) => { cx.beginPath(); cx.roundRect(x0 - m, y0 - m, larg + 2 * m, haut + 2 * m, r); };
  cx.fillStyle = COULEURS.radarFond; forme(3, coin + 3); cx.fill();
  cx.fillStyle = COULEURS.radarGlace; forme(0, coin); cx.fill();
  cx.save(); cx.clip();
  const pt = (x, y) => [x0 + larg / 2 + travers(G, x, y) * k, y0 + haut / 2 - enLong(G, x, y) * k];
  cx.fillStyle = COULEURS.ligne;
  const [cx1, cy1] = pt(0, -W / 2), [cx2, cy2] = pt(0, W / 2);
  cx.fillRect(Math.min(cx1, cx2) - 0.5, Math.min(cy1, cy2) - 0.5, Math.abs(cx2 - cx1) + 1, Math.abs(cy2 - cy1) + 1);
  cx.fillStyle = COULEURS.radarBleue;
  for (const b of [BLEUE, -BLEUE]) { const [a1, b1] = pt(b, -W / 2), [a2, b2] = pt(b, W / 2); cx.fillRect(Math.min(a1, a2) - 0.5, Math.min(b1, b2) - 0.5, Math.abs(a2 - a1) + 1, Math.abs(b2 - b1) + 1); }
  if (!relief) { const V = vue(), dl = V.h / cam.k / G.cos / 2 * k, da = V.w / cam.k / 2 * k, mx = x0 + larg / 2 + cam.y * k, my = y0 + haut / 2 - cam.x / G.cos * k;
    const g = Math.max(x0, mx - da), h = Math.max(y0, my - dl), d = Math.min(x0 + larg, mx + da), b = Math.min(y0 + haut, my + dl);
    cx.strokeStyle = COULEURS.radarVue; cx.lineWidth = 1; cx.strokeRect(g + 0.5, h + 0.5, d - g - 1, b - h - 1); }
  cx.restore();
  const controles = Object.values(etat.controles);
  for (const s of etat.patineurs) {
    if (!s.surGlace) continue;
    const [px, py] = pt(s.x, s.y);
    const toi = controles.includes(s.id);
    cx.fillStyle = couleurs[s.equipe].bg; cx.beginPath(); cx.arc(px, py, toi ? 3.2 : 2.2, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = toi ? COULEURS.blanc : couleurs[s.equipe].epaule; cx.lineWidth = 1; cx.stroke();
  }
  const [rx, ry] = pt(etat.rondelle.x, etat.rondelle.y);
  cx.fillStyle = COULEURS.rondelle; cx.beginPath(); cx.arc(rx, ry, 1.8, 0, Math.PI * 2); cx.fill();
  cx.globalAlpha = 1;
  return c.cadre;
}

/* ---------- le tableau, la fin ---------- */
// les secondes arrondies vers le haut d'abord (2:59,99 se lit 3:00, jamais 2:60)
const horloge = s => { const t = Math.ceil(Math.max(0, s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/*
 * L'ÉCRAN ÉPURÉ, FAÇON NHL 94 (JP, 19 déc. 2026 : *pas de texte par dessus le jeu, visuel plus clean et lisible* ; *pense NHL
 * 94*) : pendant le jeu d'un match, presque que la glace ; ce qui se lit à loisir attend l'arrêt de jeu (le sifflet, la mise en
 * jeu, le tir de barrage, la bagarre, la reprise d'un but). `debut` : l'heure du match où le jeu a commencé (null avant).
 * Rend `jeu` (le jeu court), `invites` (les invites de boutons visibles), `kmh` (la
 * vitesse dans la barre du nom : à l'entraînement seulement, c'est là qu'on mesure). Pure : le juge la rejoue.
 */
export function ecranDuJeu(etat, { reprise = null, debut = null } = {}) {
  const M = etat.match;
  const jeu = !!M && !(etat.arret || etat.mej || M.fusillade || M.ronde || M.bagarre || reprise);
  return { jeu, invites: !jeu || debut == null || etat.t - debut < INVITES, kmh: !M };
}
/*
 * LE DOM NE S'ÉCRIT QUE QUAND IL CHANGE (18 déc. 2026). Mesuré pendant un match au téléphone : 334 écritures et 202
 * nœuds créés par seconde — la barre du nom refaite, sa face comprise, chaque fois que la vitesse changeait d'un km/h,
 * et le mot des quatre boutons réécrit à chaque image. `poser` (js/util.js) compare d'abord ; la barre ne se refait que si le
 * joueur change, sa vitesse va dans son propre nœud ; les éléments se cherchent une fois par écran (`H`).
 */
let H = null;
let porteurVu = null;   // le dernier porteur de la rondelle, pour la barre du bas
const nomsAMontrer = new Map();   // les noms à montrer sur la glace : id → l'heure de la prise ou du changement
let actifsVus = {};       // le joueur que chaque humain dirigeait à l'image d'avant
let nomsPoses = [], nomsSansPlace = [], obstaclesDesNoms = null, prisesDeLImage = [];   // pour les juges (`mesurerLEcran`)
function hud() {
  const M = etat.match;
  if (!H || H.el !== el || !H.T.isConnected) {
    const q = x => el.querySelector(x), clubs = M && ['A', 'B'].map(clubDuPointage);
    H = { el, tableau: M && poserLePointage(q('.sg-tableau'), ...clubs), T: q('.sg-tableau'), P: q('.sg-punis'), Po: q('.sg-porteur'), V: q('.sg-vitesse'), barre: q('.sg-puissance'), f: q('.sg-flash'), inv: q('.sg-invites'), dg: q('.sg-doigt'), en: q('.sg-encadre'), b: Object.fromEntries(['passe', 'tir', 'echec', 'changer'].map(k => [k, q(`[data-doigt="${k}"]`)])) };
  }
  const T = H.T;
  const vu = ecranDuJeu(etat, { reprise, debut: lecon ? null : debutDuJeu });   // à la leçon, les invites restent
  if (vu.jeu && debutDuJeu == null) debutDuJeu = etat.t;
  if (lecon && lecon.L) {
    // LE BANDEAU DE LA LEÇON, à la place du pointage : son numéro, son nom, ce qui la réussit, les secondes qui restent
    const x = LECONS[lecon.i], L = lecon.L, mot = L.cle === 'tirer' && L.phase === 1 ? x.but2 : x.but;
    const faits = L.cibles.length ? ` ${L.cibles.filter(c => c.faite).length}/${L.cibles.length}` : '';
    const html = `<span class="sg-lecon"><b><small>${lecon.i + 1}/${LECONS.length}</small> ${esc(x.titre)}</b><span>${esc(mot)}${faits}</span></span><span class="sg-temps">${Math.ceil(resteALaLecon(L, etat))}</span>`;
    if (T.dataset.html !== html) { T.innerHTML = html; T.dataset.html = html; }
  } else if (M) {
    const punis = M.penalites.map(p => `<span class="sg-puni" style="--eq:${couleurs[p.equipe].bg}">${esc(nomDe(p.id))} ${horloge(p.reste * VRAIE.mineure / mineure(M))}</span>`).join('')
      + etat.gardiens.filter(g => g.retire).map(g => `<span class="sg-puni" style="--eq:${couleurs[g.equipe].bg}">Filet désert</span>`).join('');
    // LE POINTAGE DE TOUS LES MODES (js/pointage.js ; JP, 30 déc. 2026, sur carte : « Oui, partout ») : 48 px ; les tirs sont à la pause.
    H.tableau({ ...(barrageEnCours() && !M.fini ? M.fusillade.buts : M.pointage), ...tempsDuPointage() });
    // LES PUNITIONS, SUR LEUR LIGNE (la revue du 21 déc. 2026 : debout, « Linseman 0: » était coupé sous ⤢) : sous le tableau, jamais dedans.
    if (H.P.dataset.html !== punis) { H.P.innerHTML = punis; H.P.dataset.html = punis; }
  } else {
    const c = etat.compte;
    poser(T, `Tirs ${c.tirs} · Buts ${c.buts} · Arrêts ${c.arrets}${c.poteaux ? ` · Poteaux ${c.poteaux}` : ''}`);
  }
  if (cinema) return;   // une reprise n'a ni manette ni boutons : le pointage suffit
  // LA BARRE DU NOM : la face et le nom de ton patineur (ceux des deux, à deux), ses jambes quand elles baissent. Sa vitesse et
  // celle du dernier tir, en km/h, seulement à l'entraînement : c'est là qu'on mesure ; en match, un chiffre qui défile se lit pas.
  const V = H.V;
  const tenus = etat.humains.map(eq => etat.patineurs.find(p => p.id === etat.controles[eq])).filter(Boolean);
  const barres = tenus.map(toi => `<span class="sg-nom" style="--eq:${couleurs[toi.equipe].bg}">${mug(toi.visage)}<span>${esc(toi.nom)}<span data-chiffres></span></span></span>`).join('');
  // TU AS LA RONDELLE : ton nom s'écrivait deux fois, l'un sur l'autre ; la barre du porteur prend ta face, et la tienne attend
  const cEstToi = !!M && tenus.length === 1 && porteurVu === tenus[0].id && !(tenus[0].jambes < FORME.seuil);
  if (V.hidden !== cEstToi) V.hidden = cEstToi;
  if (V.dataset.html !== barres) { V.innerHTML = barres; V.dataset.html = barres; H.chiffres = [...V.querySelectorAll('[data-chiffres]')]; }
  tenus.forEach((toi, i) => poser(H.chiffres[i], `${!vu.kmh ? '' : ` · ${Math.round(Math.hypot(toi.vx, toi.vy) * 3.6)} km/h`}${!M && etat.dernierTir ? ` · dernier tir ${Math.round(etat.dernierTir * 3.6)} km/h` : ''}${M && toi.jambes < FORME.seuil ? ` · jambes ${Math.round(toi.jambes)}` : ''}`));
  // LE PORTEUR, DANS LA BARRE DU BAS (JP, 21 déc. 2026, sur carte : « dans la barre du bas ») : hors de la glace, toujours au
  // même endroit, au-dessus de ton nom ; sa couleur, son badge, son nom. La rondelle libre, le dernier qui l'a eue reste, pâli.
  if (M) {
    const R = etat.rondelle, s = R.porteur && etat.patineurs.find(p => p.id === R.porteur);
    if (s) porteurVu = s.id;
    const q = porteurVu && etat.patineurs.find(p => p.id === porteurVu);
    const html = q ? `<span class="sg-nom" style="--eq:${couleurs[q.equipe].bg}">${cEstToi && s ? mug(q.visage) : ''}${q.badge ? `<span class="sg-badge" aria-hidden="true">${q.badge}</span>` : ''}<span>${esc(q.nom)}</span></span>` : '';
    if (H.Po.dataset.html !== html) { H.Po.innerHTML = html; H.Po.dataset.html = html; }
    H.Po.classList.toggle('sg-libre', !s);
  }
  const toi = etat.patineurs.find(p => p.id === etat.controles[etat.humains[0]]);
  const barre = H.barre;
  const charge = toi ? partFrappee(toi) : 0;
  const cache = !(charge > 0 && etat.rondelle.porteur === toi.id), auRond = auDoigt && !uneMain(), large = `${Math.round(charge * 100)}%`;
  if (barre.hidden !== (cache || auRond)) barre.hidden = cache || auRond;   // la charge est dans le rond du tir, ou autour du pouce droit ; la barre passait sous Échec
  if (barre.firstElementChild.style.width !== large) barre.firstElementChild.style.width = large;
  if (M && M.bagarre) { const B = M.bagarre; flash = { mot: `Bagarre ! ${nomDe(B.A)} ${Math.round(B.coups.A)} – ${Math.round(B.coups.B)} ${nomDe(B.B)}`, reste: 0.2 }; }
  poser(H.f, flash.reste > 0 && !rideau ? flash.mot : '');
  // LES INVITES DE BOUTONS (`ecranDuJeu`) : en match, les `INVITES` premières secondes de jeu, puis seulement à l'arrêt, quand le
  // geste change (la mise en jeu, le trio suivant, le tir de barrage, la bagarre, la reprise d'un but). À l'entraînement, toujours.
  const inv = H.inv;
  const html = invites();
  if (inv.dataset.html !== html) { inv.innerHTML = html; inv.dataset.html = html; }
  inv.classList.toggle('sg-efface', !vu.invites);
  const dg = H.dg;
  const porte = toi && etat.rondelle.porteur === toi.id;
  poser(H.b.passe, porte ? 'Passe' : etat.mej ? 'Mise' : 'Passe');
  poser(H.b.tir, porte ? 'Tir' : 'Harpon');
  poser(H.b.echec, porte ? '' : 'Échec'); H.b.echec.classList.toggle('sg-dort', !!porte);
  if (dg.hidden === auxBoutons()) dg.hidden = !auxBoutons();
  // Pendant la reprise d'un but, rien par-dessus : les boutons s'effacent sans quitter leur place (la colonne de la télé reste).
  dg.classList.toggle('sg-efface', enReprise());
  const bloque = !!(M && (etat.arret || etat.mej)?.fautif === etat.humains[0] && etat.humains.length);
  poser(H.b.changer, bloque ? 'Bloqué' : porte ? 'Feinte' : M && (etat.arret || etat.mej) ? 'Trio' : 'Changer');
  if (H.b.changer && H.b.changer.disabled !== bloque) H.b.changer.disabled = bloque;
  // À LA LEÇON, AUX BOUTONS : celui du geste pulse (la passe, le tir, l'échec, la mise au jeu)
  const aFaire = lecon && lecon.L ? { passer: 'passe', tirer: porte && lecon.L.phase === 1 ? 'passe' : 'tir', echec: 'echec', mej: 'passe' }[lecon.L.cle] : null;
  for (const [k, b] of Object.entries(H.b)) if (b) { b.classList.toggle('sg-a-faire', k === aFaire); b.classList.toggle('sg-tenu', !!boutons[k]); }   // tenu : aussi le toucher à côté du rond
  // LE ROND DU TIR SE REMPLIT avec la charge, dès qu'elle passe le poignet : c'est le frappé
  const chargeVue = cache ? '0' : charge.toFixed(2);
  if (H.b.tir.dataset.charge !== chargeVue) { H.b.tir.dataset.charge = chargeVue; H.b.tir.style.setProperty('--charge', chargeVue); }
}
/*
 * LE SOMMAIRE D'APRÈS-MATCH (20 déc. 2026 ; JP : *un vrai menu avant, pendant et après match* ; la maquette
 * docs/maquettes/glace-menus.html) : le pointage final entre les deux écussons, puis trois onglets — Sommaire (les buts et
 * les tirs par période, les stats côte à côte et l'avantage numérique, les trois étoiles), Joueurs (le tableau de la
 * pause, les deux clubs), Buts (chacun, sa période et son heure, ses passes, en avantage numérique) ; en bas, Rejouer,
 * Revanche (les mêmes clubs, tu prends le leur), Autres clubs, Menu. À la manette, la croix va d'un bouton à l'autre, LB
 * et RB tournent les onglets, A choisit.
 */
/* TOUJOURS VINGT MINUTES, EN ACCÉLÉRÉ (JP, 27 déc. 2026 : *toujours avoir le temps en 20 minutes accélère* ; le 23, au sommaire seulement) :
   l'horloge du match, l'heure d'un but et le temps de glace se lisent sur des périodes de 20 min (la prolongation à 3 contre 3, 5 min),
   qui défilent aussi vite que la vraie durée le demande. Une mineure se lit 2:00, une majeure 5:00, à leur propre allure (js/physique.js `mineure`). */
const VRAIE = { periode: 1200, prolongation: 300, mineure: 120 };
const enVingt = (s, prol = false) => { const M = etat.match; return prol && !M.series ? s * VRAIE.prolongation / M.dureeOT : s * VRAIE.periode / M.duree; };
/* Quand un but s'est compté, à l'heure de la LNH : le temps écoulé de sa période. */
const quandLeBut = j => { const M = etat.match, prol = j.periode > 3, ecoule = (prol && !M.series ? M.dureeOT : M.duree) - j.reste; return j.fusillade ? 'tirs de barrage' : `${j.periode > 3 ? 'prol.' : `${j.periode}${j.periode === 1 ? 're' : 'e'}`} · ${horloge(enVingt(ecoule, prol))}${j.punition ? ' · tir de punition' : ''}`; };
const ONGLETS_FIN = [['etoiles', 'Étoiles'], ['buts', 'Buts'], ['chiffres', 'Chiffres'], ['joueurs', 'Joueurs']];
/* La fin : l'après-match à la télé, puis le sommaire ; le réglage « Encadrés » fermé, le sommaire tout de suite. */
function finDuMatch() {
  if (enfin || rideau || fete || !etat.match) return;
  effacerLeMatch();
  const M = etat.match, D = choix.diffusion, g = M.vainqueur, p = g === 'A' ? 'B' : 'A';
  // la saison le compte tout de suite : fermer pendant la fête ou l'après-match ne perd pas le match
  const compte = !!saison && choix.soir === cleDuSoir(saison); motDuSoir = compterLeSoir(M);
  if (compte && saison.fin?.coupe === saison.toi) feterLaCoupe(); else apresLeMatch();
  Object.assign(D, { n: D.n + 1, dernier: { clubs: [clubDe('A'), clubDe('B')], pointage: `${M.pointage[g]} à ${M.pointage[p]}`, vainqueur: clubDe(g) } });
  ecrire(choix);
}
const apresLeMatch = () => { if (choix.encadres) ouvrirRideau('apres'); else leSommaire(); };
/*
 * LA FÊTE DE LA COUPE (JP, 30 déc. 2026, sur carte : « Oui, la fête et une bannière ») : sur la glace du match, avant l'après-match ; le bouton
 * « Passer », A ou X la finit. Les pas des joueurs sont à js/glace-coupe.js ; ici, la Coupe, les confettis et le nom de qui la porte.
 */
function feterLaCoupe() {
  const o = auSol(G, 0, 0), v = (a, l) => { const p = auSol(G, a, l); return { x: p.x - o.x, y: p.y - o.y }; };
  fete = commencerLaFete(etat, 'A', { droite: v(1, 0), devant: v(0, -1) });
  fete.nomme = -1; fete.t0 = performance.now(); officiels = null; tenuPasser = true;
  coupDeGlace('clameur', 0.1); coupDeGlace('orgue', 1.2, { moment: 'victoire' }); coupDeGlace('ovation', 3, { fort: true });
}
function menerLaFete() {
  const F = fete;
  if (!F.photo && F.nomme !== F.i) {
    F.nomme = F.i; for (const eq of etat.humains) etat.controles[eq] = F.qui;   // la caméra derrière un joueur suit le porteur
    habiller(bande({ ...bandeDe(F.eq), visage: laFace(F.qui), ...parNom(leNom(F.qui)), dit: esc(F.i ? 'À son tour de la soulever' : `La Coupe de ${choix[F.eq].saison} est à toi`) }));
    if (F.i) coupDeGlace('bravo', 0);
  }
  if (F.photo && F.nomme !== 'photo') {
    F.nomme = 'photo';
    habiller(bande({ ...bandeDe(F.eq), visage: `<img src="${ecussonDe(F.eq)}" alt="">`, petit: 'Champions', gros: noms[F.eq], dit: esc(choix[F.eq].saison) }));
    coupDeGlace('ovation', 0, { fort: true });
  }
  if (!passer() && F.t < dureeDeLaFete(F)) return;
  fete = null; habiller(''); etat.arret.fete = null;
  apresLeMatch();
}
/* La Coupe, à bout de bras, ou sur la glace devant la photo. */
function dessinerLaCoupe() {
  if (!fete) return;
  const s = etat.patineurs.find(p => p.id === fete.qui), v = fete.vers.devant, ou = fete.photo ? { x: s.x + v.x * 1.1, y: s.y + v.y * 1.1, z: 0 } : { x: s.x, y: s.y, z: TENUE.haut };
  const im = imageAccessoire('coupe', COUPE, { n: '#2b313d', a: '#c4ccd8', b: '#ffffff', o: '#8791a3' });
  cx.setTransform(taille.dpr, 0, 0, taille.dpr, 0, 0); cx.imageSmoothingEnabled = false;
  surPlace(s.x, s.y, () => { const p = ecran(ou.x, ou.y, ou.z), h = TENUE.taille * GROSSEUR.joueur * cam.k, l = h * im.width / im.height; cx.drawImage(im, auPixel(p.x - l / 2), auPixel(p.y - h), l, h); });
}
const TENUE = { haut: 2.3, taille: 1.15 };   // m : où il la tient au-dessus de la glace, et sa grandeur
/* Les confettis aux couleurs du club : ils tombent dans l'écran, à la même place pour la même fête ; aucun en mouvement réduit. */
const CONFETTIS = { nombre: 70, chute: 5.5, cote: 5 };
function dessinerLesConfettis(now) {
  if (!fete || calme) return;
  const { bg, stripe } = bandeDe(fete.eq), tons = [bg, stripe || COULEURS.blanc, COULEURS.blanc], { w, h, dpr } = taille;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (let i = 0; i < CONFETTIS.nombre; i++) {
    const de = hache(i, 1), t = (now - fete.t0) / 1000 - de * CONFETTIS.chute, u = t / (CONFETTIS.chute * (0.8 + 0.5 * hache(i, 2)));
    if (t < 0) continue;
    const y = (u % 1) * (h + 20) - 10, x = hache(i, 3 + Math.floor(u)) * w + 14 * Math.sin(t * 2 + i), l = CONFETTIS.cote * Math.abs(Math.cos(t * 3 + i));
    cx.fillStyle = tons[i % 3]; cx.fillRect(x - l / 2, y, Math.max(1, l), CONFETTIS.cote);
  }
}
function leSommaire() {
  enfin = true;
  const M = etat.match, F = el.querySelector('.sg-fin');
  onglet = 'etoiles';
  const soir = motDuSoir;
  const anButs = new Set((suivi && suivi.anButs) || []);
  const buts = M.journal.map((j, i) => `<li>${pastille(j.equipe)}<b>${esc(j.qui ? nomDe(j.qui) : 'But')}</b>${anButs.has(i) ? ' <span class="sg-an">AN</span>' : ''}${j.aides && j.aides.length ? ` <small>${esc(j.aides.map(nomDe).join(', '))}</small>` : ''}<span class="sg-quand">${esc(quandLeBut(j))}</span></li>`).join('');
  const statsDe = e => (e.gardien ? `${e.stats.arrets} arrêt${e.stats.arrets > 1 ? 's' : ''}` : [e.stats.buts ? `${e.stats.buts} B` : '', e.stats.aides ? `${e.stats.aides} A` : '', `${e.stats.tirs} tir${e.stats.tirs > 1 ? 's' : ''}`].filter(Boolean).join(' · '));
  const L = M.etoiles.map(e => ({ visage: mug(e.visage), nom: nomFiche(e.gardien ? `G:${e.visage}` : e.id, e.nom), dit: `${esc(clubDeLAn(e.equipe))} · ${esc(statsDe(e))}` }));
  const geste = (fin, mot, go = '') => `<button type="button" class="btn${go}" data-fin="${fin}">${mot}</button>`;
  F.innerHTML = `<div class="sg-feuille mt">
    ${haut('<button type="button" data-fin="menu" aria-label="Le menu de Sur glace">‹</button>', lePointage())}
    <div class="mt-titre">${titreDeFin(cap(phraseDeClubs('{le V} {V:gagne|gagnent}', { V: clubDeLAn(M.vainqueur) })), `Tirs ${M.tirs.A} à ${M.tirs.B}`)}</div>
    <div class="mt-onglets" role="tablist">${onglets(ONGLETS_FIN, onglet)}</div>
    <div class="mt-corps">
      ${panneau('etoiles', `${etoiles(L)}${tableauDesPeriodes()}${soir ? '' : '<button type="button" class="mt-ligne" data-fin="revanche"><span>Revanche<small>le même match, tu prends leur club</small></span><b aria-hidden="true">›</b></button>'}`)}
      ${panneau('buts', buts ? `<ul class="sg-buts">${buts}</ul>` : '<p class="sg-dit">Aucun but.</p>')}
      ${panneau('chiffres', lesStats())}
      ${panneau('joueurs', ongletJoueurs())}
    </div>
    <div class="mt-pied">${soir ? geste('menu', 'Menu') + geste('saison', soir, ' go') : geste('accueil', 'Autres clubs') + geste('rejouer', 'Rejouer le match', ' go')}</div>
  </div>`;
  F.hidden = false;
  F.onclick = async ev => {
    const t = ev.target.closest('[data-onglet]');
    if (t) { if (ficheMatch) toucherUneFiche({ dataset: {} }, F); montrerLOnglet(t.dataset.onglet); return; }
    const fi = ev.target.closest('[data-pause="fiche"], [data-pause="fiche-fermer"]');
    if (fi) { toucherUneFiche(fi, F); return; }
    const vu = ev.target.closest('[data-pause="vu"]');
    if (vu) {
      vuJoueurs = vu.dataset.v;
      F.querySelectorAll('.sg-joueurs').forEach(x => { x.hidden = x.dataset.eq !== vuJoueurs; });
      F.querySelectorAll('[data-pause="vu"]').forEach(x => { x.classList.toggle('sg-ici', x === vu); x.setAttribute('aria-pressed', String(x === vu)); });
      return;
    }
    const b = ev.target.closest('[data-fin]');
    if (!b) return;
    const q = b.dataset.fin;
    if (q === 'menu') { fermerSurGlace(); return; }
    arreterLaBoucle();
    if (q === 'revanche') {
      // LA REVANCHE : les mêmes deux clubs, les côtés échangés — tu prends leur club, avec sa stratégie et ses trios.
      [choix.A, choix.B] = [choix.B, choix.A];
      [choix.strategie, choix.strategieB] = [choix.strategieB, choix.strategie];
      choix.lignes = { A: (choix.lignes || {}).B, B: (choix.lignes || {}).A };
      ecrire(choix);
    }
    if (q === 'rejouer' || q === 'revanche') await commencerLeMatch();
    else { chemin = ['menu']; pas = q === 'saison' ? 'saison' : 'clubs'; if (q === 'saison') poserLeSoir(); accueil(); }
  };
  const go = F.querySelector('.go');
  if (go && document.body.classList.contains('nav-clavier')) go.focus({ preventScroll: true });
}
