/*
 * SUR GLACE — LA PHYSIQUE ET LES RÈGLES SE MESURENT (31 oct. 2026). JP : *faire un jeu 2D avec une physique
 * crédible, pas refaire un jeu de 30 ans* ; *avoir toutes les mécaniques de hockey*. Chaque chiffre que
 * js/physique.js promet se rejoue ici, en Node, sans écran, sur un pas fixe :
 *
 *   la rondelle   une passe meurt où le frottement le dit, un rebond garde sa vitesse le long de la bande et rend
 *                 55 % en travers, le coin la garde dans la patinoire ;
 *   le patineur   une pointe autour de 38 km/h en moins de trois secondes, un arrêt en moins d'une seconde et
 *                 demie, un virage à pleine vitesse qui fait des mètres de rayon ; depuis le 18 déc. 2026, la sensation
 *                 de NHL 94 en rapports sans unité : l'erre, l'arrêt, le virage, la traversée, la passe et les tirs ;
 *   la lame       la rondelle reste à la lame en ligne droite, la passe et le tir partent à la vitesse dite, le
 *                 bâton droit vise le centre et à fond de côté rate le filet ;
 *   le filet      un but se compte quand la rondelle entière passe la ligne, le poteau se compte, le gardien gèle
 *                 ou rend un retour, et la remise suit ;
 *   le choc       l'élan se conserve, le plot tombe sous une vraie mise en échec et reste debout sous un frôlement ;
 *   le gardien    des tirs de l'enclave le battent parfois, des tirs de la bleue presque jamais ; il colle au
 *                 poteau à angle fermé, couvre la rondelle lente, envoie ses rebonds au coin, harponne le porteur ;
 *   le match      deux clubs joués par l'IA (js/glace-ia.js) vont au bout : trois périodes, des mises en jeu, des
 *                 tirs, des buts, des changements de ligne ; le hors-jeu, le dégagement refusé, la punition et son
 *                 avantage numérique se sifflent quand leur fait est là ; la prolongation à trois, les tirs de
 *                 barrage décident un match nul ; la même graine rend la même empreinte ;
 *   la hauteur    la rondelle retombe et rebondit, passe par-dessus la barre, sonne la barre, se soulève quand la
 *                 passe est barrée ; le patin recule, coupe à prix, sprinte ; les passes décisives, les trois
 *                 étoiles, le gardien retiré, le tir de punition, la prolongation des séries, deux humains, la
 *                 difficulté ; une collision de course n'est jamais punie (1er nov. 2026) ;
 *   la mise en jeu  le placement de la LNH à chaque point (personne dans le cercle, les défenseurs dans la zone, le
 *                 hors-jeu tenu), un duel : le bouton à la chute, le bâton qui dit où, le Jeu, la rondelle libre ;
 *                 l'IA presse le même bouton ; la passe en route, la bleue qu'on ne dépasse pas (2 nov. 2026) ;
 *   le lot 2      la prise qui serait hors-jeu, l'IA qui tague la bleue, le lancer au fond, la sortie de zone, le
 *                 dégagement, le cycle, l'écran et la déviation, l'avant au filet ; des matchs de l'IA mesurés : le
 *                 hors-jeu, la passe, la sortie, l'enclave, les buts (2 nov. 2026) ;
 *   le lot 3      protéger la rondelle (le harpon qui passe moins, l'IA dans le coin), la feinte (le harpon et la
 *                 charge qui mordent, l'IA qui feinte), le revers et la main du joueur, la passe laissée, le trio
 *                 choisi à l'arrêt de jeu, le changement à la volée par la porte du banc, le gardien remis qui attend
 *                 qu'un patineur sorte ; dans les matchs mesurés, le cycle et jamais un patineur de trop (2 nov. 2026) ;
 *   le lot 4      soulever le bâton (il vole la rondelle d'un porteur qui protège, sans punition), les fautes de bâton
 *                 (l'accrochage, le cinglage, le bâton élevé : chacune son fait et son dé), la bagarre (les durs
 *                 seulement, le duel au bouton, cinq minutes chacun, les deux clubs à cinq) ; dans les matchs mesurés,
 *                 les punitions par match (2 nov. 2026).
 *
 *   node scripts/check_physique.mjs
 */
import { exiger, borne, informer, verdict } from './verdict.mjs';
import { BATTU, DESERT, bleueFermee, cibleDuTir, nouvelleGlace, nouveauMatch, avancer, remise, empreinte, reglesDeLaGlace, lame, bander, surGlace, droitSurGlace, retirerGardien, parametresDuPatineur, parametresDuGardien, chargeVise, SPECIALES, couvre, chanceDeCouper, POIGNET, chanceDeSautiller, SAUTILLE, porteDuBanc, leveraitLeBaton, DIFFICULTES, L, W, LIGNE_BUT, BLEUE, POINT, FILET, PATIN, FOULEE, BATON, RONDELLE, GARDIEN, CHUTE, MATCH, MEJ, REVERS, PROTEGE, FEINTE, LAISSEE, BANC, JAMBES, HARPON, FAUTES, BAGARRE, LEVE, CELEBRATION, OBSTRUCTION, CONTOUR, DOUBLE, RUDESSE, PLONGE, PLONGEON, PUNITION, PETIT_HARPON, mineure, VISEE_ECHEC, miroirDeBande, SNAP, BOTTE, dansLesPatins, VISEE, PASSE, ECHEC, premiersArrives, ARRIVEE } from '../js/physique.js';
import { GESTES_GLACE } from '../js/gestes-glace.js';
import { surLaLigne } from '../js/util.js';
import { ecranDuJeu, INVITES, choixDeLAffiche } from '../js/sur-glace.js';
import { PATINEURS, DROITIERS, ANCRE } from '../js/sprites.js';
import { TRAITS_GLACE } from '../js/glace-traits.js';
import { decisionIA, styleDuClub, ECART_D, SORTIE, ECRAN_D, FOND, UNE_TEMPS, PATIENCE, ECHEC_IA } from '../js/glace-ia.js';

const t0 = Date.now();
const G = 9.81;
const DT = 1 / 60;
const v = o => Math.hypot(o.vx, o.vy);
const dec1 = x => x.toFixed(1).replace('.', ',');
const BOUT = L / 2;   // la bande du fond : les positions des essais se disent à leur distance d'elle, quelle que soit la glace

/* Une glace où personne ne gêne : toi et le plot loin dans le coin gauche, le plot sans poste. */
function glaceVide(graine = 'mesure') {
  const e = nouvelleGlace(graine);
  const [toi, plot] = e.patineurs;
  Object.assign(toi, { x: -(BOUT - 6.5), y: 9 }); Object.assign(plot, { x: -(BOUT - 4.5), y: -10, poste0: null });
  return e;
}
/* Jouer `s` secondes avec les mêmes entrées, en ramassant les événements. */
function jouer(e, entrees, s) {
  const ev = [];
  for (let t = 0; t < s - 1e-9; t += DT) ev.push(...avancer(e, entrees, DT));
  return ev;
}

/* ---------- la rondelle ---------- */
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: -(BOUT - 2.5), y: 6, vx: 10, vy: 0 });
  jouer(e, {}, 14);
  const d = e.rondelle.x + (BOUT - 2.5);
  borne('une rondelle à 36 km/h glisse ce que le frottement dit (v² / 2µg)', d, 10 * 10 / (2 * RONDELLE.frottement * G) - 2, 10 * 10 / (2 * RONDELLE.frottement * G) + 2, ' m');
  exiger('… et elle finit immobile', v(e.rondelle) < 0.01, `${v(e.rondelle).toFixed(3)} m/s`);
}
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: 0, y: 0, vx: 7, vy: 7 });
  let apres = null, avant = null;
  for (let t = 0; t < 4 && !apres; t += DT) {
    const juste = { vx: e.rondelle.vx, vy: e.rondelle.vy };
    const ev = avancer(e, {}, DT);
    if (ev.some(x => x.type === 'bande')) { avant = juste; apres = { vx: e.rondelle.vx, vy: e.rondelle.vy }; }
  }
  exiger('la bande se fait entendre', !!apres, apres ? `vx ${apres.vx.toFixed(2)} vy ${apres.vy.toFixed(2)}` : 'aucun événement « bande »');
  if (apres) {
    // Le long de la bande, elle perd `longe` × la poussée qui la frappe ((1 + bande) × la vitesse en travers ; ici, en travers = le long).
    const garde = 1 - RONDELLE.longe * (1 + RONDELLE.bande);
    borne(`le rebond garde la vitesse le long de la bande, moins le frottement contre elle (${Math.round(garde * 100)} % à 45°)`, apres.vx / avant.vx, garde - 0.02, garde + 0.005);
    borne('… et rend 55 % en travers, dans l\'autre sens', -apres.vy / avant.vy, RONDELLE.bande - 0.03, RONDELLE.bande + 0.01);
  }
}
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: 20, y: 8, vx: 12, vy: 6 });
  const v0 = v(e.rondelle);
  let dehors = false, bandes = 0;
  for (let t = 0; t < 5; t += DT) {
    bandes += avancer(e, {}, DT).filter(x => x.type === 'bande').length;
    if (Math.abs(e.rondelle.x) > L / 2 || Math.abs(e.rondelle.y) > W / 2) dehors = true;
  }
  exiger('le coin garde la rondelle dans la patinoire', !dehors && bandes >= 1, `${bandes} bande(s), fin à (${e.rondelle.x.toFixed(1)}, ${e.rondelle.y.toFixed(1)})`);
  exiger('… et elle y a perdu de la vitesse', v(e.rondelle) < v0 * 0.7, `${v0.toFixed(1)} → ${v(e.rondelle).toFixed(1)} m/s`);
}
{
  const o = { x: L / 2 - 0.2, y: W / 2 - 0.2, vx: 5, vy: 5 };
  bander(o, 0.04, 0.5);
  exiger('un cercle poussé dans le coin en ressort vers le centre', o.vx < 0 && o.vy < 0 && Math.hypot(o.x, o.y) < Math.hypot(L / 2, W / 2), `v (${o.vx.toFixed(1)}, ${o.vy.toFixed(1)})`);
}

{
  // LA RONDELLE QUI LONGE LA BANDE : elle la frôle (moins de `colle` m/s en travers) : elle y reste collée et roule le long.
  const e = glaceVide();
  Object.assign(e.rondelle, { x: -5, y: W / 2 - 0.4, vx: 10, vy: 1 });
  let touche = false, n = 0, colle = 0;
  for (let t = 0; t < 1.2; t += DT) {
    avancer(e, {}, DT);
    if (!touche && e.rondelle.y >= W / 2 - RONDELLE.rayon - 1e-6) touche = true;
    if (touche) { n++; if (W / 2 - e.rondelle.y < 0.1) colle++; }
  }
  exiger('la rondelle qui frôle la bande la longe, collée, au lieu de repartir net', touche && colle === n && e.rondelle.vx > 6, touche ? `${colle}/${n} pas collée, ${e.rondelle.vx.toFixed(1)} m/s le long` : 'elle n\'a pas touché la bande');
}

/* ---------- le patineur ---------- */
/* Le bâton est l'allure (JP, 25 déc. 2026 : *vitesse de patin selon distance du joystick*) : la même course de pouce, la même vitesse,
   d'un arrêt comme d'un plein élan ramené ; au bord, toute la pointe, et l'ordinateur (sans `dose`) patine comme avant. */
{
  const allure = (b, dose, elan) => {
    const e = glaceVide(), toi = e.patineurs[0];
    Object.assign(toi, { x: -(BOUT - 3.5), y: 0, cap: 0, vx: elan });
    let m = 0;
    for (let t = 0; t < 2.6; t += DT) { avancer(e, { toi: { x: b, y: 0, dose } }, DT); if (t > 1.6) m = Math.max(m, v(toi)); }
    return m / PATIN.vMax;
  };
  borne('le bâton à mi-course : la part de la pointe', allure(0.5, true, 0), 0.38, 0.55, '');
  borne('… ramené à mi-course en plein élan, il ralentit', allure(0.5, true, PATIN.vMax), 0.38, 0.6, '');
  borne('… au tiers', allure(0.3, true, 0), 0.15, 0.35, '');
  borne('… aux neuf dixièmes, toute la pointe', allure(0.9, true, 0) / allure(1, false, 0), 0.93, 1.01, '');
  exiger('… et chaque cran va plus vite que le précédent', [0.3, 0.45, 0.6, 0.75, 0.9].map(b => allure(b, true, 0)).every((x, i, a) => !i || x > a[i - 1] + 0.03), [0.3, 0.45, 0.6, 0.75, 0.9].map(b => allure(b, true, 0).toFixed(2)).join(' '));
}
{
  const e = glaceVide();
  const toi = e.patineurs[0];
  Object.assign(toi, { x: -(BOUT - 3.5), y: 9, cap: 0 });
  let vmax = 0, t95 = null, t = 0;
  for (; t < 4; t += DT) { avancer(e, { toi: { x: 1, y: 0 } }, DT); vmax = Math.max(vmax, v(toi)); if (t95 === null && v(toi) >= 0.95 * PATIN.vMax) t95 = t; }
  borne('la pointe d\'un patineur, en ligne droite', vmax * 3.6, PATIN.vMax * 3.6 - 1, PATIN.vMax * 3.6 + 4, ' km/h');
  exiger('… atteinte à 95 % en moins de trois secondes (arcade)', t95 !== null && t95 < 3, t95 === null ? 'jamais' : `${t95.toFixed(1)} s`);
  // Le frein : le bâton à l'envers, jusqu'à ce qu'il n'avance plus (ensuite, il repart dans l'autre sens).
  const x0 = toi.x, tf = e.t;
  while (toi.vx > 0.3 && e.t - tf < 5) avancer(e, { toi: { x: -1, y: 0 } }, DT);
  borne('le frein : de la pointe à l\'arrêt', e.t - tf, 0.3, 1.5, ' s');   // 0,4 avant le 17 déc. 2026 : le frein à 24 m/s² (JP : *pas assez snappy*)
  borne('… sur quelques mètres', toi.x - x0, 1, 8, ' m');
}
/*
 * LA SENSATION DE NHL 94 (JP, 18 déc. 2026 : *adapter physique style nhl 94*). Mesurée dans le jeu d'EA, en rapports sans
 * unité (la glace, la pointe d'un patineur), et rejouée ici. Avant ce jour, la roue libre s'arrêtait « vite » (de 1 à 3,5 s,
 * JP : *ça glisse trop*, mesuré 1,4 s) : c'est l'erre de NHL 94 qui la remplace, à sa demande.
 */
{
  const lance = (y = 5) => {
    const e = glaceVide('nhl94'), toi = e.patineurs[0];
    Object.assign(toi, { x: -(BOUT - 2), y, cap: 0, vx: 0, vy: 0 });
    jouer(e, { toi: { x: 1, y: 0 } }, 2.5);
    return { e, toi };
  };
  {
    const { e, toi } = lance(), v0 = v(toi), x0 = toi.x, t0 = e.t;
    let demi = null;
    while (v(toi) > 0.05 && e.t - t0 < 12) { avancer(e, { toi: { x: 0, y: 0 } }, DT); if (demi === null && v(toi) <= v0 / 2) demi = e.t - t0; }
    // MOINS DE GLISSE (JP, 23 déc. 2026 : *plus de feel de patin et moins de glisse*) : les cinq bornes de l'erre de NHL 94 se reposent
    // sur la nouvelle cible. Avant → après : la moitié de la vitesse 0,9-1,15 s → 0,65-0,8 s ; la glisse 25-33 % de la glace → 17-23 % ;
    // l'arrêt 0,77-0,95 s → 0,6-0,75 s, sur 6-9 % → 4,5-6,5 % ; le virage 21-27 % de la largeur → 17-22 %.
    borne('l\'erre : le bâton lâché à pleine vitesse, la moitié de sa vitesse en 0,7 s (NHL 94 : 1,0 s)', demi, 0.65, 0.8, ' s');
    borne('… il glisse le cinquième de la glace (NHL 94 : 31 % de sa longueur)', (toi.x - x0) / L, 0.17, 0.23);
  }
  {
    const { e, toi } = lance(), x0 = toi.x, t0 = e.t;
    while (toi.vx > 0.02 && e.t - t0 < 4) avancer(e, { toi: { x: -1, y: 0 } }, DT);
    borne('l\'arrêt, le bâton à l\'envers, de la pointe à zéro (NHL 94 : 0,85 s ; ici plus court)', e.t - t0, 0.6, 0.75, ' s');
    borne('… sur 5 à 6 % de la glace (NHL 94 : 8,3 %)', (toi.x - x0) / L, 0.045, 0.065);
  }
  {
    const { e, toi } = lance(-8), h = [];
    for (let t = 0; t < 2; t += DT) { avancer(e, { toi: { x: 0, y: 1 } }, DT); h.push({ ang: Math.atan2(toi.vy, toi.vx), x: toi.x, y: toi.y }); }
    const i60 = h.findIndex(p => p.ang >= Math.PI / 3);
    let arc = 0; for (let i = 1; i <= i60; i++) arc += Math.hypot(h[i].x - h[i - 1].x, h[i].y - h[i - 1].y);
    // contre la largeur de la LNH, 85 pieds, pas la nôtre, élargie sans que le patin change, et loin du plot, qu'il heurtait ; la borne n'a pas bougé
    // (JP, 31 déc. 2026, sur carte : « Oui, adapter ce test »)
    borne('le virage à pleine vitesse : son rayon, en part de la largeur de la glace de la LNH (NHL 94 : 22 à 26 % ; ici plus serré)', arc / h[i60].ang / 25.91, 0.17, 0.22);
  }
  {
    const e = glaceVide('nhl94'), toi = e.patineurs[0];
    Object.assign(toi, { x: -LIGNE_BUT, y: 5, cap: 0, vx: 0, vy: 0 });
    let t = 0, t95 = null;
    for (; toi.x < LIGNE_BUT && t < 8; t += DT) { avancer(e, { toi: { x: 1, y: 0 } }, DT); if (t95 === null && v(toi) >= 0.95 * PATIN.vMax) t95 = t; }
    borne('d\'un but à l\'autre, départ arrêté (NHL 94 : 4,4 s pour le plus rapide, 5,0 pour un joueur moyen)', t, 4.4, 5.0, ' s');
    borne('… le départ reste vif : 95 % de la pointe (JP, 17 déc. : *pas assez snappy* ; NHL 94 : 0,5 à 0,6 s)', t95, 0.5, 0.8, ' s');
  }
  borne('la passe, en multiples de la pointe (NHL 94 : 2,26)', BATON.passe / PATIN.vMax, 2.1, 2.35, '×');
  exiger('le tir du poignet part moins vite qu\'une passe (NHL 94), bien moins que le frappé', BATON.tirMax * POIGNET.vitesse < BATON.passe && POIGNET.vitesse > 0.65 && POIGNET.vitesse < 0.85, `${dec1(BATON.tirMax * POIGNET.vitesse)} contre ${dec1(BATON.passe)} m/s`);
  borne('le lancer frappé chargé, en multiples de la pointe (NHL 94 : 2,98)', BATON.tirMax / PATIN.vMax, 2.85, 3.1, '×');
}
{
  // LA FOULÉE (1er nov. 2026) : on pousse par coups de patin, une jambe puis l'autre, au rythme que les règles disent ;
  // la vitesse y monte par à-coups, et la phase s'arrête quand on glisse.
  const e = glaceVide('foulee');
  const toi = e.patineurs[0];
  Object.assign(toi, { x: -(BOUT - 3.5), y: 9, cap: 0 });
  let avant = 0;
  const acc = [];
  for (let t = 0; t < 2; t += DT) { avancer(e, { toi: { x: 1, y: 0 } }, DT); acc.push((v(toi) - avant) / DT); avant = v(toi); }
  const coups = acc.filter((a, i) => i > 0 && i < acc.length - 1 && a > acc[i - 1] && a >= acc[i + 1]).length;   // chaque sommet de l'accélération, un coup de patin
  const aMin = Math.min(...acc.slice(6)), aMax = Math.max(...acc.slice(6));
  const attendu = 2 * 2 * (FOULEE.cadence + FOULEE.parVitesse * PATIN.vMax / 2);
  borne('la poussée vient par coups de patin, au rythme dit', coups, attendu - 2, attendu + 2, ' coups en 2 s');
  exiger('… la vitesse monte par à-coups, pas comme un moteur', aMax > 1.8 * Math.max(0.5, aMin), `de ${aMin.toFixed(1)} à ${aMax.toFixed(1)} m/s²`);
  const phase = toi.foulee;
  jouer(e, { toi: { x: 0, y: 0 } }, 0.5);
  exiger('… et la foulée s\'arrête quand il glisse', toi.foulee === phase && toi.pousse === 0, `phase ${phase.toFixed(3)} → ${toi.foulee.toFixed(3)}`);
}
{
  const e = glaceVide();
  const toi = e.patineurs[0];
  Object.assign(toi, { x: -(BOUT - 3.5), y: -8, cap: 0 });
  jouer(e, { toi: { x: 1, y: 0 } }, 4);
  const xv = toi.x, vv = v(toi);
  let maxX = -1e9;
  for (let t = 0; t < 3; t += DT) { avancer(e, { toi: { x: 0, y: 1 } }, DT); maxX = Math.max(maxX, toi.x); }
  borne('à pleine vitesse, le virage le plus serré a un rayon de quelques mètres (arcade, mais pas sur place)', maxX - xv, 2.5, 8, ' m');
  exiger('… et il a bel et bien tourné vers le bâton', Math.abs(toi.cap - Math.PI / 2) < 0.3, `cap ${toi.cap.toFixed(2)} rad à ${(vv * 3.6).toFixed(0)} km/h`);
}
{
  const e = glaceVide();
  const toi = e.patineurs[0];
  Object.assign(toi, { x: -(BOUT - 8), y: 0, cap: 0, vx: 0, vy: 0 });
  let tPivot = null;
  for (let t = 0; t < 2; t += DT) { avancer(e, { toi: { x: -1, y: 0.01 } }, DT); if (tPivot === null && Math.abs(Math.abs(toi.cap) - Math.PI) < 0.3) tPivot = t; }
  exiger('à l\'arrêt, il pivote d\'un demi-tour en moins d\'une demi-seconde', tPivot !== null && tPivot < 0.5, tPivot === null ? 'jamais' : `${tPivot.toFixed(2)} s`);
}

/* ---------- la lame ---------- */
{
  const e = glaceVide();
  const toi = e.patineurs[0];
  Object.assign(toi, { x: -(BOUT - 3.5), y: 9, cap: 0 });
  Object.assign(e.rondelle, { x: -(BOUT - 4.6), y: 9.3 });
  let gardee = true, loin = 0;
  for (let t = 0; t < 5; t += DT) {
    avancer(e, { toi: { x: 1, y: 0 } }, DT);
    if (e.rondelle.porteur !== 'toi') gardee = false;
    const lm = lame(toi); loin = Math.max(loin, Math.hypot(e.rondelle.x - lm.x, e.rondelle.y - lm.y));
  }
  exiger('en ligne droite, la rondelle reste à la lame', gardee && loin < PATIN.portee, `au plus ${loin.toFixed(2)} m de la lame`);
  const e2 = glaceVide();
  Object.assign(e2.patineurs[0], { x: -(BOUT - 8), y: 0, cap: 0 });
  Object.assign(e2.rondelle, { x: -(BOUT - 9.1), y: 0.3 });
  avancer(e2, { toi: { x: 0, y: 0 } }, DT);
  const evP = avancer(e2, { toi: { x: 0, y: 0, passe: true } }, DT);
  exiger('la passe part', evP.some(x => x.type === 'passe') && e2.rondelle.porteur === null, evP.map(x => x.type).join(' '));
  // LE TIR VIF (le coup de doigt, `e.vif`) : il part au pas même de l'appui, à la force donnée.
  const vif = entree => { const g = glaceVide(); Object.assign(g.patineurs[0], { x: -(BOUT - 8), y: 0, cap: 0 }); Object.assign(g.rondelle, { x: -(BOUT - 9.1), y: 0.3 }); avancer(g, { toi: { x: 0, y: 0 } }, DT); return { ev: avancer(g, { toi: { x: 1, y: 0, vif: true, ...entree } }, DT), g }; };
  const tf = vif({ tir: true, force: 1 }), td = vif({ tir: true, force: 0 });
  exiger('le tir vif (le coup de doigt) part au pas même de l\'appui, plus fort à pleine force qu\'à force nulle', tf.ev.some(x => x.type === 'tir') && td.ev.some(x => x.type === 'tir') && v(tf.g.rondelle) > v(td.g.rondelle) * 1.2, `${(v(tf.g.rondelle) * 3.6).toFixed(0)} km/h à pleine force, ${(v(td.g.rondelle) * 3.6).toFixed(0)} à force nulle`);
  borne('… à la vitesse de la passe (sans coéquipier, un renvoi dans le bâton)', v(e2.rondelle), BATON.passe - 0.5, BATON.passe + 0.5, ' m/s');
  const tir = (charge, tombe = false) => {
    const g = glaceVide('tir');
    Object.assign(g.patineurs[0], { x: -(BOUT - 8), y: 0, cap: 0 });
    Object.assign(g.rondelle, { x: -(BOUT - 9.1), y: 0.3 });
    if (tombe) { g.patineurs[0].auSol = 0.2005; jouer(g, { toi: { x: 0, y: 0 } }, 0.3); }   // tombé, puis relevé
    jouer(g, { toi: { x: 0, y: 0 } }, SNAP.fenetre + 0.1);   // la rondelle prise, puis le temps du tir instantané passé
    jouer(g, { toi: { x: 0, y: 0, tir: true } }, charge);
    const ev = avancer(g, { toi: { x: 0, y: 0, tir: false } }, DT);
    const t = ev.find(x => x.type === 'tir');
    return t ? t.v : 0;
  };
  const poignet = tir(DT), frappe = tir(1);
  borne('le tir du poignet part à la vitesse dite', poignet, BATON.tirMax * POIGNET.vitesse - 0.5, BATON.tirMax * POIGNET.vitesse + 3, ' m/s');
  borne('le lancer frappé chargé, plus vite', frappe, BATON.tirMax - 0.5, BATON.tirMax + 3, ' m/s');
  // Au CI de la PR 767 (26 déc. 2026) : son temps au sol finissait à −0,01, et le joueur relevé ne chargeait plus aucun frappé.
  borne('… et le même, une fois relevé d\'une chute', tir(1, true), BATON.tirMax - 0.5, BATON.tirMax + 3, ' m/s');
  const ou = (bx, by) => {
    const g = glaceVide('ou');
    g.gardien.x = LIGNE_BUT + 4; g.gardien.y = 10;
    Object.assign(g.patineurs[0], { x: LIGNE_BUT - 5, y: 0, cap: 0 }); g.patineurs[0].p = { ...g.patineurs[0].p, precision: 0 };
    Object.assign(g.rondelle, { x: LIGNE_BUT - 3.9, y: 0.3 });
    avancer(g, { toi: { x: 0, y: 0 } }, DT);
    avancer(g, { toi: { x: 0, y: 0, tir: true } }, DT);
    avancer(g, { toi: { x: bx, y: by, tir: false } }, DT);
    const R = g.rondelle, t = (LIGNE_BUT - R.x) / R.vx;
    return R.y + R.vy * t;
  };
  const centre = ou(1, 0), cote = ou(0, 1);   // la visée sans son écart : la scène juge où le bâton vise, pas le tireur
  // Avant le 18 déc. 2026 (JP : *tu choisis coin à peu près, selon tir du joueur*), la visée était continue et le bâton à fond de
  // côté visait 0,4 m au-delà du poteau (borne : à côté du filet, de 0,914 à 1,814 m) : trois zones maintenant, rater vient du tireur.
  borne('le bâton droit vers le but : le milieu d\'un côté du filet', Math.abs(centre), 0, FILET.large / 2 * VISEE.ouvert + 0.05, ' m');
  borne('le bâton à fond de côté : le coin, en dedans du poteau', Math.abs(cote), FILET.large / 2 - VISEE.coin - 0.05, FILET.large / 2 - VISEE.coin + 0.05, ' m');
}

/* ---------- le filet et le gardien ---------- */
// `KF` : le filet d'aujourd'hui rapporté à celui de la LNH (6 pi) pour lequel ces scènes ont été posées ; une fois et demie depuis
// le 20 déc. 2026 (JP : *agrandir la sprite du but*). Les tirs visent la même part du filet.
const KF = FILET.large / (6 * 0.3048);
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: LIGNE_BUT - 2, y: 0.78 * KF, vx: 30, vy: 0 });
  const ev = jouer(e, {}, 0.5);
  exiger('un tir au ras du poteau, trop vite pour le gardien, est un but', ev.some(x => x.type === 'but') && e.compte.buts === 1, ev.map(x => x.type).join(' ') || 'rien');
  const ev2 = jouer(e, {}, 2.1);
  exiger('… et la remise suit, au centre', ev2.some(x => x.type === 'remise') && e.rondelle.x === 0 && e.rondelle.y === 0 && !e.arret, `rondelle à (${e.rondelle.x}, ${e.rondelle.y})`);
}
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: LIGNE_BUT - 2, y: FILET.large / 2 + 0.01, vx: 30, vy: 0 });
  const ev = jouer(e, {}, 0.5);
  exiger('le poteau se compte, et la rondelle reste en jeu', ev.some(x => x.type === 'poteau') && e.compte.poteaux === 1 && e.compte.buts === 0, ev.map(x => x.type).join(' ') || 'rien');
}
{
  const e = glaceVide();
  Object.assign(e.rondelle, { x: LIGNE_BUT - 8, y: 0, vx: 25, vy: 0 });
  const ev = jouer(e, {}, 1);
  const a = ev.find(x => x.type === 'arret');
  exiger('un tir droit sur le gardien est un arrêt', !!a && e.compte.arrets === 1 && e.compte.buts === 0, ev.map(x => x.type).join(' ') || 'rien');
  if (a) exiger('… gelé (la remise au point) ou rendu (la rondelle repart vers la glace)', a.gele ? !!e.arret && e.arret.genre === 'gel' : e.rondelle.vx < 0, a.gele ? 'gelé' : `retour à ${v(e.rondelle).toFixed(1)} m/s`);
}
{
  const taux = (dist, vit, n, graine) => {
    const e = glaceVide(graine);
    let buts = 0, arrets = 0;
    for (let i = 0; i < n; i++) {
      remise(e, 'but');
      const y = (e.de() - 0.5) * 6, cible = (e.de() - 0.5) * 1.7 * KF;
      const x = LIGNE_BUT - dist;
      const dx = LIGNE_BUT - x, dy = cible - y, d = Math.hypot(dx, dy);
      Object.assign(e.rondelle, { x, y, vx: 0, vy: 0, porteur: null });
      jouer(e, {}, 0.5);
      Object.assign(e.rondelle, { x, y, vx: dx / d * vit, vy: dy / d * vit, dernier: { equipe: 'A', id: 'toi', t: e.t, x, lance: true, tir: true } });   // un vrai tir (18 déc. 2026)
      let fini = false;
      for (let t = 0; t < 2 && !fini; t += DT) {
        for (const x of avancer(e, {}, DT)) { if (x.type === 'but') { buts++; fini = true; } if (x.type === 'arret') { arrets++; fini = true; } }
      }
    }
    return { buts, arrets, part: arrets / Math.max(1, buts + arrets) };
  };
  const aLaBleue = Math.round(LIGNE_BUT - BLEUE);   // la bleue, à son mètre près (la glace de Sur glace est plus courte que celle de la LNH)
  const enclave = taux(8, 32, 120, 'enclave'), bleue = taux(aLaBleue, 40, 120, 'bleue');
  informer('les tirs de l\'enclave (8 m, 115 km/h)', `${enclave.buts} buts, ${enclave.arrets} arrêts`);
  // 0,95 au plus avant le 18 déc. 2026 : JP (*gardiens plus dynamiques, mais aussi déjouables*) veut que, de face, bien placé et pas
  // engagé, il arrête presque tout ; ces tirs partent sans jeu préalable (mesuré 0,958). Ce qui le bat vient du jeu : les scènes plus bas.
  borne('le gardien arrête la plupart des tirs de l\'enclave, pas tous', enclave.part, 0.55, 0.98);
  informer(`les tirs de la bleue (${aLaBleue} m, 144 km/h)`, `${bleue.buts} buts, ${bleue.arrets} arrêts`);
  borne('… et presque tous ceux de la bleue', bleue.part, 0.85, 1);
  exiger('la bleue est plus facile à arrêter que l\'enclave', bleue.part > enclave.part, `${(bleue.part * 100).toFixed(0)} % contre ${(enclave.part * 100).toFixed(0)} %`);
}

/* ---------- le gardien, mieux (JP, 1er nov. : *améliorer comportement des gardiens*) ---------- */
{
  // À angle fermé, il colle au poteau : la rondelle portée sur la ligne des buts, de côté.
  const e = glaceVide('angle');
  const [toi] = e.patineurs;
  Object.assign(toi, { x: LIGNE_BUT - 1, y: 7, cap: Math.PI / 2 });
  Object.assign(e.rondelle, { x: LIGNE_BUT - 0.3, y: 7, porteur: 'toi' });
  jouer(e, { toi: { x: 0, y: 0 } }, 1.5);
  // son corps (`demi`) ferme le poteau, et lui ne passe pas au-delà
  exiger('à angle fermé, le gardien colle au poteau, sans le dépasser', e.gardien.y + e.gardien.p.demi >= FILET.large / 2 && e.gardien.y <= FILET.large / 2 + 0.05, `centre à ${e.gardien.y.toFixed(2)} m, bord à ${(e.gardien.y + e.gardien.p.demi).toFixed(2)} m, le poteau à ${(FILET.large / 2).toFixed(2)} m`);
}
{
  // La rondelle libre et lente dans son demi-cercle, personne autour : il va la couvrir.
  const e = glaceVide('couvrir');
  Object.assign(e.rondelle, { x: LIGNE_BUT - 1.3, y: 0.9, vx: 0.4, vy: 0, porteur: null });
  const ev = jouer(e, {}, 1.5);
  exiger('une rondelle libre et lente dans son demi-cercle, il va la couvrir', ev.some(x => x.type === 'gel') && !!e.arret, ev.map(x => x.type).join(' ') || 'rien');
}
{
  // CE QUI L'ARRÊTE DIT OÙ ELLE VA (JP, 26 déc. 2026 : *gants, plus de chance d'arrêt de jeu, bloquer vers le coin, pad vers l'enclave* ;
  // *avoir deux côtés de gardiens selon*) : le même tir, à une hauteur et d'un côté, sur un gardien qui attrape de la gauche (−1) ou de la droite.
  const tirs = (y, z, { controle = 0.5, main = -1, sens = 1, n = 80 } = {}) => {
    const e = glaceVide('rebond'), r = { parts: new Set(), gele: 0, n: 0, angles: [], cotes: [], vites: [] };
    if (sens < 0) e.gardien.sens = -1;
    e.gardien.p = { ...e.gardien.p, controle, main };
    for (let i = 0; i < n; i++) {
      remise(e, 'but');
      Object.assign(e.gardien, { x: sens * (LIGNE_BUT - 1), y: 0, vx: 0, vy: 0, memoire: [], papillon: 0, trouPour: null });
      Object.assign(e.rondelle, { x: sens * (LIGNE_BUT - 3), y, z, vz: G * 2 / 25 / 2, vx: sens * 25, vy: 0, porteur: null });
      for (let t = 0; t < 0.4; t += DT) {
        const a = avancer(e, {}, DT).find(x => x.type === 'arret'), R = e.rondelle;
        if (!a) continue;
        r.n++; r.parts.add(a.part); if (a.gele) r.gele++; else { r.angles.push(Math.abs(Math.atan2(R.vy, -sens * R.vx))); r.cotes.push(Math.sign(R.vy)); r.vites.push(v(R)); }
        break;
      }
    }
    e.gardien.sens = 1;
    return r;
  };
  const moy = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), COTE = 0.5, HAUT = 1.1;
  const gant = tirs(COTE, HAUT), bouclier = tirs(-COTE, HAUT), pad = tirs(COTE, 0.05), tronc = [1, 0].map(controle => tirs(0, HAUT, { controle }));
  exiger('la mitaine d\'un côté, le bouclier de l\'autre, la jambière en bas', [gant, bouclier, pad].map(q => [...q.parts].join()).join(' ') === 'mitaine bouclier jambiere', [gant, bouclier, pad].map(q => [...q.parts].join()).join(' '));
  exiger('… celui qui attrape de la droite, l\'inverse, dans les deux filets', [...tirs(COTE, HAUT, { main: 1 }).parts].join() === 'bouclier' && [...tirs(-COTE, HAUT, { main: 1 }).parts].join() === 'mitaine' && [...tirs(-COTE, HAUT, { sens: -1 }).parts].join() === 'mitaine');
  exiger('la mitaine arrête le jeu bien plus souvent que le bouclier et la jambière', gant.gele / gant.n > 0.4 && bouclier.gele / bouclier.n < 0.15 && pad.gele / pad.n < 0.2, `${gant.gele}, ${bouclier.gele} et ${pad.gele} arrêts de jeu sur ${gant.n}, ${bouclier.n} et ${pad.n}`);
  exiger('le bouclier renvoie au coin, de son côté', Math.min(...bouclier.angles) >= GARDIEN.coin[0] - 0.05 && bouclier.cotes.every(c => c === -1), `au moins ${Math.min(...bouclier.angles).toFixed(2)} rad de l'axe`);
  exiger('la jambière la rend devant, dans l\'enclave', Math.max(...pad.angles) <= GARDIEN.enclave + 0.05, `au plus ${Math.max(...pad.angles).toFixed(2)} rad de l'axe`);
  { const [grand, petit] = [1, 0].map(controle => moy(tirs(COTE, 0.05, { controle }).vites)); exiger('… et le grand gardien l\'étouffe', grand < petit * 0.7, `${grand.toFixed(1)} m/s contre ${petit.toFixed(1)}`); }
  const [tout, rien] = tronc.map(q => moy(q.angles));
  exiger('sur le tronc, un rebond contrôlé part de côté, vers le coin, loin de l\'enclave', tout >= GARDIEN.coin[0] && tout > rien + 0.3, `${tout.toFixed(2)} rad de l'axe, contre ${rien.toFixed(2)} sans contrôle`);
}
{
  // Le harpon du gardien : le porteur qui arrive seul sur lui, à portée de son bâton.
  const e = glaceVide('harpon');
  e.gardien.p = { ...e.gardien.p, harpon: 1 };
  const [toi] = e.patineurs;
  Object.assign(toi, { x: LIGNE_BUT - 4, y: 0, cap: 0, vx: 3, vy: 0 });
  Object.assign(e.rondelle, { x: LIGNE_BUT - 3, y: 0, porteur: 'toi' });
  const ev = jouer(e, { toi: { x: 0.3, y: 0 } }, 1.5);
  exiger('le gardien harponne le porteur qui arrive seul sur lui', ev.some(x => x.type === 'harpon' && x.gardien) && e.rondelle.porteur !== 'toi', ev.map(x => x.type).join(' ') || 'rien');
}

/* ---------- la vitesse : des joueurs différenciés (JP, 16 déc. 2026, sur carte : *le patin et les mains* ; le 1er nov. : *pas trop différents côté vitesse*) ---------- */
{
  const lent = parametresDuPatineur({ cote: 1, poidsLb: 235 }), vite = parametresDuPatineur({ cote: 20, poidsLb: 165, traits: [{ cle: 'VITESSE', g: 'F', force: 1 }] });
  // 1,45 au plus jusqu'au 20 déc. 2026 ; depuis, le profil fait le patin (JP : « Par le profil ») : le poids et le trait Vitesse s'ajoutent
  borne('le plus vite et le plus lent : leur pointe s\'écarte, sans rendre un club injouable', vite.vMax / lent.vMax, 1.2, 1.55, '×');
  const p4 = parametresDuPatineur({ cote: 4, tir: 4 }), p20 = parametresDuPatineur({ cote: 20, tir: 20 });
  // En part de la pointe du milieu depuis le 18 déc. 2026 (JP : *adapter physique style nhl 94* : la pointe 9,5 → 10,5 m/s) ;
  // avant, en km/h : un 4 de 31 à 33, un 20 de 37 à 39 — les mêmes rapports, 0,94 et 1,105.
  borne('… un 4 patine 6 % moins vite qu\'un joueur du milieu, un 20 10 % plus vite', p4.vMax / PATIN.vMax, 0.93, 0.945, '×');
  borne('… le 20', p20.vMax / PATIN.vMax, 1.095, 1.115, '×');
  // (JP, 23 déc. 2026 : *des joueurs différents* : `BATON.ecartTir` 0,25 → 0,33 ; la borne avant : 0,39 à 0,41, +25 % et −15 %)
  borne('… et le lancer d\'un 20 part 33 % plus vite que celui du milieu, celui d\'un 4 20 % moins vite', p20.tir - p4.tir, 0.52, 0.54);
  borne('… et leur virage aussi, le poids n\'y fait presque rien', vite.agilite / lent.agilite, 1, 1 + 2.2 * PATIN.agilite, '×');
  const d = parametresDuPatineur({ cote: 10, poidsLb: 215 }), f = parametresDuPatineur({ cote: 10, poidsLb: 180 });
  // JP, 20 déc. 2026, sur carte : « Par le profil » (avant : *aussi vite*)
  exiger('un défenseur plus lourd, à la même cote, patine un peu moins vite qu\'un avant (le même départ), et frappe plus fort', d.vMax < f.vMax && f.vMax / d.vMax <= 1 + 2 * PATIN.ecartPoids + 1e-9 && d.accel === f.accel && d.masse > f.masse, `${(d.vMax * 3.6).toFixed(1)} et ${(f.vMax * 3.6).toFixed(1)} km/h, ${d.masse.toFixed(0)} et ${f.masse.toFixed(0)} kg`);
}

/* ---------- la mise en échec ---------- */
{
  const choc = (vit, elan = false) => {
    const e = glaceVide('choc');
    const [toi, plot] = e.patineurs;
    Object.assign(toi, { x: -10, y: 0, cap: 0, vx: vit, vy: 0 });
    Object.assign(plot, { x: -8, y: 0, cap: Math.PI, vx: 0, vy: 0, poste0: null });
    Object.assign(e.rondelle, { x: 10, y: 10 });
    let avant = null, apres = null, echec = false;
    for (let t = 0; t < 0.6; t += DT) {
      const juste = toi.masse * toi.vx + plot.masse * plot.vx;
      const ev = avancer(e, { toi: { x: 0, y: 0, echec: elan } }, DT);
      if (ev.some(x => x.type === 'echec')) { echec = echec || ev.some(x => x.fort); if (avant === null) { avant = juste; apres = toi.masse * toi.vx + plot.masse * plot.vx; } }
    }
    return { avant: avant ?? 0, apres: apres ?? 0, tombe: plot.auSol > 0, echec };
  };
  // 7 m/s (25 km/h) avant le 19 déc. 2026 : la charge voulue se chronomètre et demande un rapprochement de `ECHEC.arrivee` de la pointe.
  const vCharge = ECHEC.arrivee * PATIN.vMax + 1;
  const fort = choc(vCharge, true), course = choc(vCharge), doux = choc(1.5);
  exiger(`un plot frappé à ${Math.round(vCharge * 3.6)} km/h, le bouton d'élan pressé juste avant le contact, tombe`, fort.tombe && fort.echec, `rapprochement ${dec1(vCharge)} m/s contre ${dec1(ECHEC.arrivee * PATIN.vMax)}`);
  exiger('… à la même vitesse sans le bouton, une collision de course, il reste debout', !course.tombe, `${(85 * vCharge).toFixed(0)} kg·m/s, sans le bouton (V39 : jamais)`);
  exiger('… et l\'élan s\'est conservé (à la glisse près)', fort.avant > 0 && Math.abs(fort.apres - fort.avant) / fort.avant < 0.05, `${fort.avant.toFixed(0)} → ${fort.apres.toFixed(0)} kg·m/s`);
  exiger('un frôlement à 5 km/h ne renverse personne', !doux.tombe, doux.tombe ? 'tombé' : 'debout');
}

/* ---------- la graine (l'entraînement) ---------- */
{
  const partie = graine => {
    const e = nouvelleGlace(graine);
    const plan = t => (t < 3 ? { x: 1, y: 0 } : t < 4 ? { x: 0, y: 1, tir: true } : t < 4.5 ? { x: 1, y: 0.3 } : t < 6 ? { x: 1, y: 0, passe: t > 5.5 } : { x: -1, y: 0 });
    for (let t = 0; t < 8; t += DT) avancer(e, { toi: plan(t) }, DT);
    return empreinte(e);
  };
  exiger('les mêmes entrées sur la même graine rejouent la même glace', partie('abc') === partie('abc'), partie('abc'));
}

/* ---------- le match : deux clubs joués par l'IA ---------- */
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const matchComplet = (graine, periode = 120, prolongation = MATCH.prolongation) => {
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode, prolongation, humain: null, ia: decisionIA });
  const compte = {};
  let pas = 0;
  while (!e.match.fini && pas < 120 * 60 * 30) {
    for (const x of avancer(e, {}, DT)) { compte[x.type] = (compte[x.type] || 0) + 1; if (x.type === 'tir' && x.uneTemps) compte.uneTemps = (compte.uneTemps || 0) + 1; }
    pas++;
  }
  return { e, compte };
};
{
  // LA RONDELLE SE PORTE AVANT DE SE PASSER (`PATIENCE`, js/glace-ia.js ; JP, 16 déc. 2026 : *moins de ping pong*) : hors de sa zone,
  // le porteur de l'IA ne la repasse jamais avant `presse` s, et la garde `passe` s si personne ne le presse.
  const e = nouveauMatch({ graine: 'patience', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  const prise = new Map(), delais = [];
  for (let pas = 0; !e.match.fini && pas < 120 * 60 * 30; pas++) {
    for (const x of avancer(e, {}, DT)) {
      if (x.type === 'prise') prise.set(x.qui, e.t);
      if (x.type === 'passe' && prise.has(x.qui)) { const s = e.patineurs.find(q => q.id === x.qui); if (s.x * e.equipes[s.equipe].attaque > -BLEUE + 1) delais.push(e.t - prise.get(x.qui)); prise.delete(x.qui); }
    }
  }
  const tri = delais.slice().sort((a, b) => a - b);
  exiger('l\'IA porte la rondelle avant de la repasser : hors de sa zone, jamais avant ' + dec1(PATIENCE.presse) + ' s', tri.length > 20 && tri[0] >= PATIENCE.presse - 2 * DT, `${tri.length} passes, la plus vive ${(tri[0] ?? 0).toFixed(2)} s après la prise`);
  borne('… et la passe médiane part après ' + dec1(PATIENCE.passe) + ' s (0,03 s avant)', tri[tri.length >> 1] ?? 0, PATIENCE.passe - 2 * DT, 5, ' s');
}
{
  const { e, compte } = matchComplet('mesure', 120);
  const M = e.match;
  exiger('un match de l\'IA contre l\'IA va au bout : trois périodes et un vainqueur', M.fini && M.periode >= 3 && !!M.vainqueur, `${M.pointage.A}–${M.pointage.B}, ${M.periode} période(s)${M.prolongation ? ', prolongation' : ''}${M.fusillade ? ', tirs de barrage' : ''}`);
  borne('… avec des tirs des deux côtés (3 × 2 min)', M.tirs.A + M.tirs.B, 12, 160, ' tirs');
  borne('… des buts, mais pas une pluie', M.pointage.A + M.pointage.B, 1, 12, ' buts');
  borne('… des mises en jeu gagnées des deux côtés', Math.min(M.mej.A, M.mej.B), 1, 60);
  exiger('… des passes, des prises, des mises en échec', (compte.passe || 0) > 10 && (compte.prise || 0) > 20 && (compte.echec || 0) > 0, `${compte.passe || 0} passes, ${compte.prise || 0} prises, ${compte.echec || 0} contacts`);
  borne('… et pas plus de punitions qu\'un match de la LNH n\'en voit (par 6 min ; JP : *ya trop de pénalités*)', compte.punition || 0, 0, 4);
  // Un tir sur réception par match environ (mesuré sur 8 matchs, le 16 déc. 2026 : 8, avant comme après) : un seul match en a souvent zéro, on en compte quatre.
  const surReception = (compte.uneTemps || 0) + ['mesure-2', 'mesure-3', 'mesure-4'].reduce((n, g) => n + (matchComplet(g, 120).compte.uneTemps || 0), 0);
  borne('… des tirs sur réception de l\'IA (quatre matchs de 3 × 2 min)', surReception, 1, 40, ' tirs');
  informer('ce que le match a vu', Object.entries(compte).map(([k, n]) => `${k} ${n}`).join(' · '));
  const lignes = e.equipes.A.lignes.F;
  exiger('les trois trios sont là, et les deux paires', lignes.every(l => l.length === 3) && e.equipes.A.lignes.D.every(l => l.length === 2), `${lignes.map(l => l.length).join('+')} avants, ${e.equipes.A.lignes.D.map(l => l.length).join('+')} défenseurs`);
  const ontJoue = e.patineurs.filter(s => s.stats.tg > 10).length;
  exiger('les jambes ont joué : les lignes ont changé, et personne n\'a joué seul tout le match', ontJoue > 10 && e.patineurs.some(s => s.jambes < 100), `${ontJoue} patineurs ont plus de 10 s de glace`);
}
/* ---------- l'IA : le défenseur ne se laisse pas déborder (JP, 1er nov. : *éviter trop d'échappées*) ---------- */
{
  const e = nouveauMatch({ graine: 'ecart', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  for (let t = 0; t < 10 && (e.mej || e.arret || !e.enJeu); t += DT) avancer(e, {}, DT);   // la rondelle tombe, le jeu commence
  const aA = e.equipes.A.attaque;
  const porteur = surGlace(e, 'A').find(s => s.poste === 'C');
  const D = surGlace(e, 'B').filter(s => s.poste === 'D');
  // Le porteur part du centre à pleine vitesse vers leur filet ; les deux défenseurs l'attendent à leur bleue, immobiles,
  // les autres sont loin derrière lui.
  Object.assign(porteur, { x: 0, y: 0, vx: aA * 11, vy: 0, cap: aA > 0 ? 0 : Math.PI });
  Object.assign(e.rondelle, { x: aA * 1, y: 0, vx: 0, vy: 0, z: 0, porteur: porteur.id });
  D.forEach((d, i) => Object.assign(d, { x: aA * (BLEUE + 1), y: i ? 4.5 : -4.5, vx: 0, vy: 0 }));
  for (const s of e.patineurs) if (s.surGlace && s !== porteur && !D.includes(s)) Object.assign(s, { x: -aA * 20, y: s.y, vx: 0, vy: 0 });
  const recule = D.map(d => decisionIA(e, d)).map(r => r.x * aA);
  exiger('le porteur arrive à pleine vitesse : les défenseurs reculent avant d\'être dépassés', recule.every(v => v > 0.2), `${recule.map(v => v.toFixed(2)).join(' et ')} vers leur filet (l'écart : ${ECART_D.base} m, plus ce que l'élan du porteur lui fait perdre)`);
}

/* … ni ne file devant son filet (JP, 27 déc. 2026 : *les défenseurs adverses sont devant le but avant même que le jeu passe la rouge*) ---------- */
{
  // Le porteur part de derrière sa bleue, lancé, et zigzague ; leurs défenseurs, au centre, le voient venir. Où sont-ils quand il passe la rouge ?
  const loin = [];
  for (let g = 0; g < 8; g++) {
    const e = nouveauMatch({ graine: `rouge-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
    for (let t = 0; t < 10 && (e.mej || e.arret || !e.enJeu); t += DT) avancer(e, {}, DT);
    const aA = e.equipes.A.attaque, toi = surGlace(e, 'A').find(s => s.poste === 'C'), D = surGlace(e, 'B').filter(s => s.poste === 'D');
    Object.assign(toi, { x: -aA * (BLEUE + 5), y: 0, vx: aA * 7, vy: 0, cap: aA > 0 ? 0 : Math.PI });
    Object.assign(e.rondelle, { x: -aA * (BLEUE + 4), y: 0, vx: 0, vy: 0, z: 0, porteur: toi.id });
    e.controles.A = toi.id;
    D.forEach((d, i) => Object.assign(d, { x: aA * 1, y: i ? 4 : -4, vx: 0, vy: 0 }));
    for (const s of surGlace(e, 'B')) if (!D.includes(s)) Object.assign(s, { x: -aA * 20, vx: 0, vy: 0 });
    for (let t = 0; t < 4 && toi.x * aA < 0 && e.rondelle.porteur === toi.id; t += DT) avancer(e, { [toi.id]: { x: aA * 0.8, y: Math.sin(t * 6) * 0.5 } }, DT);
    if (toi.x * aA >= 0) loin.push(...D.map(d => LIGNE_BUT - d.x * aA));
  }
  borne('le porteur passe la rouge : leurs défenseurs l\'attendent à leur bleue, pas devant leur filet', loin.reduce((p, x) => p + x, 0) / Math.max(1, loin.length), LIGNE_BUT - BLEUE - 1.6, LIGNE_BUT - 1, ` m de leur ligne de but (${loin.length} lus)`);
}

/* ---------- l'IA : le tir sur réception (la revue de novembre, § 9) ---------- */
{
  // Une passe des siens arrive au receveur dans l'enclave, ou loin du filet ; personne d'autre près.
  const scene = (loin) => {
    const e = nouveauMatch({ graine: 'unetemps', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    for (let t = 0; t < 10 && (e.mej || e.arret || !e.enJeu); t += DT) avancer(e, {}, DT);
    const aA = e.equipes.A.attaque, A = surGlace(e, 'A'), B = surGlace(e, 'B');
    const passeur = A.find(s => s.poste === 'D'), recoit = A.find(s => s.poste === 'AD');
    Object.assign(recoit, { x: aA * (LIGNE_BUT - loin), y: 2.5, vx: 0, vy: 0, cap: aA > 0 ? 0 : Math.PI });
    const dep = { x: aA * (LIGNE_BUT - 9), y: -6 };
    Object.assign(passeur, { x: -aA * 15, y: dep.y, vx: 0, vy: 0 });   // il a passé et file au banc : loin de la rondelle
    for (const s of [...A, ...B]) if (s !== passeur && s !== recoit) Object.assign(s, { x: -aA * 15, y: s.y, vx: 0, vy: 0 });
    const dx = recoit.x - dep.x, dy = recoit.y - dep.y, d = Math.hypot(dx, dy);
    Object.assign(e.rondelle, { x: dep.x, y: dep.y, z: 0, vz: 0, vx: dx / d * 12, vy: dy / d * 12, porteur: null, passeDe: passeur.id, passeVers: recoit.id, dernier: { equipe: 'A', id: passeur.id, t: e.t, x: dep.x, lance: false } });
    let pas = [];
    for (let t = 0; t < 1.5; t += DT) { pas = avancer(e, {}, DT); if (pas.some(x => x.type === 'prise')) break; }
    const prise = pas.find(x => x.type === 'prise'), tir = pas.find(x => x.type === 'tir');
    return { prise, tir, recoit };
  };
  const pres = scene(7), dehors = scene(16);
  exiger(`la passe des siens dans l'enclave (à ${UNE_TEMPS.loin} m du filet au plus) : l'IA la lance sur réception`, !!pres.prise && pres.prise.qui === pres.recoit.id && !!pres.tir && pres.tir.uneTemps && pres.tir.qui === pres.recoit.id, pres.prise ? (pres.tir ? `tir à ${Math.round(pres.tir.v * 3.6)} km/h` : 'reçue, pas de tir') : 'pas reçue');
  exiger('… et loin du filet, elle la reçoit', !!dehors.prise && dehors.prise.qui === dehors.recoit.id && !dehors.tir, dehors.prise ? (dehors.tir ? 'un tir' : 'reçue') : 'pas reçue');
}

/* ---------- la mise en jeu : le placement de la LNH (JP, 2 nov. : *les défenseurs sont pas dans la zone à la mise au jeu*) ---------- */
/* Une mise en jeu au point dit : le sifflet tout juste fini, tout le monde placé, la rondelle pas encore tombée. */
const auPoint = (graine, point, humain = null, clubs = {}) => {
  const e = nouveauMatch({ graine, A: clubs.A || club('AAA', 100), B: clubs.B || club('BBB', 200), periode: 120, humain, ia: decisionIA });
  jouer(e, {}, 0.6);
  e.mej = null; e.enJeu = false; e.arret = { genre: 'essai', reste: 1e-6, point };
  avancer(e, {}, 1 / 120);
  return e;
};
{
  const POINTS = [
    ['le centre', { x: 0, y: 0 }, true],
    ['la zone de B, à droite', { x: POINT.x, y: POINT.y }, true], ['la zone de B, à gauche', { x: POINT.x, y: -POINT.y }, true],
    ['la zone de A, à droite', { x: -POINT.x, y: POINT.y }, true], ['la zone de A, à gauche', { x: -POINT.x, y: -POINT.y }, true],
    ['la neutre, près de B', { x: POINT.neutre, y: POINT.y }, false], ['la neutre, près de A', { x: -POINT.neutre, y: -POINT.y }, false],
  ];
  const fautes = { centres: [], cercle: [], horsjeu: [], zone: [], deca: [], traits: [] };
  for (const [nom, P, cercle] of POINTS) {
    const e = auPoint(`placement-${nom}`, P);
    for (const eq of ['A', 'B']) {
      const s = e.equipes[eq].attaque, sur = surGlace(e, eq), c = sur.find(p => p.id === e.mej.centres[eq]);
      if (!c || Math.abs(Math.hypot(c.x - P.x, c.y - P.y) - MEJ.face) > 0.01 || (P.x - c.x) * s <= 0) fautes.centres.push(`${nom} ${eq}`);
      for (const p of sur) {
        const d = Math.hypot(p.x - P.x, p.y - P.y);
        if (p !== c && cercle && d < POINT.r) fautes.cercle.push(`${nom} ${eq} ${p.poste} à ${d.toFixed(2)} m`);
        // le hors-jeu : jamais dans sa zone d'attaque si le point n'y est pas ; au centre, chacun dans sa moitié
        const zoneAttaque = P.x * s > BLEUE;
        if ((!zoneAttaque && p.x * s > BLEUE) || (Math.abs(P.x) < 0.5 && p.x * s > 0)) fautes.horsjeu.push(`${nom} ${eq} ${p.poste}`);
        if (p.poste === 'D' && Math.abs(P.x) > BLEUE && !(p.x * Math.sign(P.x) > BLEUE)) fautes.zone.push(`${nom} ${eq} D à x ${p.x.toFixed(1)}`);
        if (p.poste === 'D' && !(p.x * s < c.x * s)) fautes.deca.push(`${nom} ${eq}`);
        if ((p.poste === 'AG' || p.poste === 'AD') && cercle && Math.abs(Math.abs(p.y - P.y) - (POINT.r + MEJ.horsCercle)) > 0.01) fautes.traits.push(`${nom} ${eq} ${p.poste}`);
      }
    }
  }
  exiger('à la mise en jeu, les deux centres face à face au point, chacun de son côté', !fautes.centres.length, fautes.centres.join(', ') || `${POINTS.length} points, à ${MEJ.face} m du point`);
  exiger('… personne d\'autre dans le cercle', !fautes.cercle.length, fautes.cercle.join(', ') || `rayon ${POINT.r.toFixed(2)} m`);
  exiger('… les ailiers sur les traits du cercle', !fautes.traits.length, fautes.traits.join(', ') || 'au rayon, de part et d\'autre');
  exiger('… personne hors-jeu (sa zone d\'attaque seulement si le point y est ; au centre, sa moitié)', !fautes.horsjeu.length, fautes.horsjeu.join(', ') || 'aucun');
  exiger('… dans une zone, les quatre défenseurs dedans — ceux de l\'attaque à la bleue', !fautes.zone.length, fautes.zone.join(', ') || `${MEJ.bleue} m en dedans de la bleue`);
  exiger('… et chaque défenseur en deçà de son centre', !fautes.deca.length, fautes.deca.join(', ') || 'partout');
}

/* ---------- la mise en jeu : un duel (JP, 2 nov. : *l'absence de mécanique de mise au jeu*) ---------- */
/*
 * Toi au centre de A, contre l'IA : la rondelle tombe `MEJ.chute` s après le placement ; `appui` : quand tu presses,
 * en s par rapport à la chute (null : jamais) ; `baton` : où tu le tiens. Rend la mise en jeu et la première prise.
 */
const duel = (graine, point, appui, baton, clubs) => {
  const e = auPoint(graine, point, 'A', clubs);
  const c = e.mej.centres.A;
  let mej = null, prise = null;
  for (let k = 0; k < 120 * 4 && !prise; k++) {
    const t = e.mej ? MEJ.chute - e.mej.reste : 9;
    const ev = avancer(e, { [c]: { x: baton.x, y: baton.y, passe: appui != null && t >= MEJ.chute + appui - 1e-9 } }, 1 / 120);
    for (const v of ev) { if (v.type === 'mej') mej = v; else if (v.type === 'prise' && mej && !prise) prise = e.patineurs.find(p => p.id === v.qui); }
  }
  return { e, mej, prise };
};
{
  const N = 60, DZ = { x: -POINT.x, y: -POINT.y };   // ta zone, à gauche : la bande est du côté des −y
  const serie = (appui, baton, point = DZ, clubs) => Array.from({ length: N }, (_, k) => duel(`duel-${k}`, point, appui, baton, clubs));
  const derriere = serie(0, { x: -1, y: 0 }), cote = serie(0, { x: 0, y: -1 }), sans = serie(null, { x: -1, y: 0 });
  const gagne = r => r.mej && r.mej.equipe === 'A' && !r.mej.libre;
  const part = (l, f) => l.filter(f).length / Math.max(1, l.length);
  borne('la mise en jeu : le bouton à la chute pile, tu gagnes la plupart', part(derriere, gagne), 0.6, 0.95);
  borne('… sans le bouton, beaucoup moins (la force et le dé seuls)', part(derriere, gagne) - part(sans, gagne), 0.25, 0.9, ' de moins');
  const auD = derriere.filter(gagne);
  borne('… gagnée le bâton vers l\'arrière, elle va à ton défenseur', part(auD, r => r.prise && r.prise.equipe === 'A' && r.prise.poste === 'D'), 0.8, 1);
  const auAilier = cote.filter(gagne);
  borne('… le bâton vers la bande, à ton ailier de ce côté', part(auAilier, r => r.prise && r.prise.equipe === 'A' && r.prise.poste === 'AG'), 0.7, 1);
  const tous = [...derriere, ...cote, ...sans];
  borne('… serrée, la rondelle reste libre au point : une petite bataille', part(tous, r => r.mej && r.mej.libre), 0.03, 0.3);
  // Le Jeu : deux IA, le centre de A à 18, celui de B à 4 (le reste égal).
  const fort = (tag, k0, jeu) => { const cl = club(tag, k0); cl.patineurs = cl.patineurs.map(j => (j.poste === 'C' ? { ...j, p: parametresDuPatineur({ cote: 10, jeu }) } : j)); return cl; };
  let gA = 0, nettes = 0, appuisIA = 0, mises = 0;
  for (let k = 0; k < N; k++) {
    const e = auPoint(`jeu-${k}`, { x: 0, y: 0 }, null, { A: fort('AAA', 100, 18), B: fort('BBB', 200, 4) });
    for (let i = 0; i < 240; i++) for (const v of avancer(e, {}, 1 / 120)) if (v.type === 'mej') { mises++; if (v.timing.A != null || v.timing.B != null) appuisIA++; if (!v.libre) { nettes++; if (v.equipe === 'A') gA++; } }
  }
  borne('… le Jeu du centre pèse : un 18 bat un 4', gA / Math.max(1, nettes), 0.6, 0.9);
  // LE CERCLE QUI SE REFERME (JP, 24 déc. 2026) : le moment de la chute est l'avantage de qui joue ; l'IA ne presse pas (jusque-là :
  // « l'IA joue la même mise en jeu : elle presse le bouton, à son moment », à 0,15 s près d'une chute qu'elle connaissait)
  exiger('… et l\'IA ne presse pas le bouton : entre deux IA, la force des centres et le dé', appuisIA === 0 && mises === N, `${appuisIA} appuis sur ${mises} mises en jeu`);
}

/* ---------- l'IA : le positionnement (JP, 2 nov. : *le positionnement des joueurs*) ---------- */
{
  // UNE PASSE EN ROUTE : les coéquipiers du receveur prennent leur poste, ils ne foncent pas tous sur la rondelle.
  const e = nouveauMatch({ graine: 'en-route', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of B) Object.assign(s, { x: -18, y: 10, vx: 0, vy: 0 });
  const [passeur, receveur, voisin, ...autres] = A;
  autres.forEach((s, i) => Object.assign(s, { x: -16, y: -8 + i * 4, vx: 0, vy: 0 }));
  Object.assign(passeur, { x: -4, y: -5, vx: 0, vy: 0 }); Object.assign(receveur, { x: 8, y: -5, vx: 0, vy: 0 }); Object.assign(voisin, { x: 3, y: -1.5, vx: 0, vy: 0 });
  Object.assign(e.rondelle, { x: 1, y: -5, vx: 14, vy: 0, z: 0, vz: 0, porteur: null, passeDe: passeur.id, passeVers: receveur.id, dernier: { equipe: 'A', id: passeur.id, t: e.t, x: 1, lance: false } });
  const d = decisionIA(e, voisin);
  // le couloir de la passe est à y = −5, sous lui : y foncer, c'est pousser le bâton vers les −y
  exiger('une passe des siens en route : le coéquipier près du chemin ne fonce pas sur la rondelle, il prend son poste', d.y > -0.3, `${d.y.toFixed(2)} de son bâton vers le couloir de la passe`);
}
{
  // LE HORS-JEU, sans la rondelle : elle vient de sortir de leur zone, l'avant de A qui y traîne en ressort.
  const e = nouveauMatch({ graine: 'remise-en-jeu', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  const ailier = A.find(s => s.poste === 'AG'), chasseur = A.find(s => s.poste === 'C'), porteurB = B[0];
  for (const s of [...A, ...B]) if (s !== ailier && s !== porteurB) Object.assign(s, { x: -16, y: 10, vx: 0, vy: 0 });
  Object.assign(chasseur, { x: BLEUE - 3.5, y: -2 });   // le centre chasse le porteur ; l'ailier, lui, marque
  B[1].x = BLEUE + 8; B[1].y = 4;   // un adversaire au fond de la zone, que l'ailier marquerait
  Object.assign(ailier, { x: BLEUE + 3, y: 4, vx: 0, vy: 0, cap: 0 });
  Object.assign(porteurB, { x: BLEUE - 1.5, y: -2, vx: -3, vy: 0, cap: Math.PI });
  Object.assign(e.rondelle, { x: BLEUE - 2.5, y: -2, vx: -3, vy: 0, porteur: porteurB.id });
  const d = decisionIA(e, ailier);
  exiger('la rondelle sortie de leur zone : l\'avant qui y traîne en ressort, pour ne pas être hors-jeu', d.x < -0.3, `${d.x.toFixed(2)} vers sa bleue`);
}
{
  // … et le porteur qui la reprend juste hors de la zone, un coéquipier encore dedans, ressort avec elle.
  const e = nouveauMatch({ graine: 'ressort', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  const porteur = A[0], dedans = A[1];
  for (const s of [...A, ...B]) if (s !== porteur && s !== dedans) Object.assign(s, { x: -18, y: s.equipe === 'A' ? -10 : 10, vx: 0, vy: 0 });
  Object.assign(dedans, { x: BLEUE + 4, y: 6, vx: 0, vy: 0 });
  Object.assign(porteur, { x: BLEUE + 0.4, y: -4, vx: 0, vy: 0, cap: Math.PI });
  Object.assign(e.rondelle, { x: BLEUE - 0.6, y: -4, vx: 0, vy: 0, porteur: porteur.id });
  const d = decisionIA(e, porteur);
  exiger('… le porteur qui la reprend à la bleue, un coéquipier dedans, ressort avec elle au lieu d\'y rentrer', d.x < 0 && !d.tir, `${d.x.toFixed(2)} vers sa bleue${d.passe ? ', une passe' : ''}`);
}

{
  const e = nouveauMatch({ graine: 'cinq', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6);
  exiger('cinq patineurs par club sur la glace au coup d\'envoi, et un gardien chacun', surGlace(e, 'A').length === 5 && surGlace(e, 'B').length === 5 && e.gardiens.length === 2, `${surGlace(e, 'A').length} et ${surGlace(e, 'B').length}`);
}
{
  const a = matchComplet('graine-x', 60).e, b = matchComplet('graine-x', 60).e;
  exiger('la même graine rejoue le même match, IA comprise', empreinte(a) === empreinte(b), `${empreinte(a)} · ${a.match.pointage.A}–${a.match.pointage.B}`);
}
{
  // La prolongation à trois contre trois, puis les tirs de barrage : des périodes de dix secondes, personne ne marque.
  // Une série fixe de graines ; la première qui finit à égalité ET dont la prolongation reste blanche sert (le même résultat à chaque fois).
  let e = null;
  for (let k = 0; k < 40 && !e; k++) { const essai = matchComplet(`nul-${k}`, 8, 8).e; if (essai.match.prolongation && essai.match.fusillade) e = essai; }
  const M = e ? e.match : { pointage: { A: '?', B: '?' } };
  exiger('un match nul va en prolongation, puis aux tirs de barrage, et finit avec un vainqueur', !!e && M.prolongation && !!M.fusillade && M.fini && !!M.vainqueur, `${M.pointage.A}–${M.pointage.B}, ronde ${M.fusillade ? M.fusillade.ronde : '-'}, ${M.fusillade ? `${M.fusillade.essais.A}+${M.fusillade.essais.B} essais` : ''}`);
  // JP, 24 déc. 2026, un sommaire à 3–1 pour un match nul 1–1 : chaque but de barrage comptait au pointage, plus celui du vainqueur.
  exiger('… et les tirs de barrage donnent un seul but au pointage, au vainqueur', !!e && ['A', 'B'].every(eq => M.pointage[eq] === M.journal.filter(b => b.equipe === eq && !b.fusillade).length + (M.vainqueur === eq ? 1 : 0)), `${M.pointage.A}–${M.pointage.B}`);
  // L'ORDI AUX TIRS DE BARRAGE (31 déc. 2026) : il tirait toujours droit, 3 % de buts, et une séance a pris 149 tireurs ; il feinte.
  let rondes = 0, bons = 0;
  for (let k = 0; rondes < 200 && k < 200; k++) {
    const m = nouveauMatch({ graine: `barrage-${k}`, A: club('AAA', 100), B: club('BBB', 200), periode: 8, humain: null, ia: decisionIA });
    m.match.periode = 3; m.match.reste = 0.1; m.match.prolongation = true;
    for (let t = 0; !m.match.fini && t < 60 * 600; t++) for (const v of avancer(m, {}, 1 / 60)) if (v.type === 'ronde' && v.genre === 'fusillade') { rondes++; if (v.but) bons++; }
  }
  borne('l\'ordinateur marque aux tirs de barrage (LNH : environ 32 %)', bons / Math.max(1, rondes), 0.15, 0.45);
}
{
  // LES RÈGLES, UNE À UNE, sur une glace de match mise en scène.
  const scene = graine => {
    const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    jouer(e, {}, 0.6);   // le coup d'envoi placé
    e.mej = null; e.enJeu = true;
    return e;
  };
  // Le hors-jeu : un attaquant de A déjà dans la zone adverse quand A pousse la rondelle par-dessus la bleue.
  {
    const e = scene('horsjeu');
    const A = surGlace(e, 'A'), porteur = A[0], fautif = A[1];
    for (const s of surGlace(e, 'B')) { s.x = -20; s.y = 10; }
    Object.assign(porteur, { x: BLEUE - 3, y: 0, cap: 0, vx: 0, vy: 0 });
    Object.assign(fautif, { x: BLEUE + 3, y: 5, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: BLEUE - 1.9, y: 0.3, vx: 0, vy: 0 });
    const ev = jouer(e, { [porteur.id]: { x: 1, y: 0 } }, 1.5);
    exiger('le hors-jeu se siffle quand un attaquant précède la rondelle dans la zone', ev.some(x => x.type === 'horsjeu' && x.equipe === 'A' && x.qui === fautif.id) && e.arret && e.arret.genre === 'horsjeu', ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
    exiger('… et la mise en jeu suivante est au point de la zone neutre', e.arret && Math.abs(Math.abs(e.arret.point.x) - POINT.neutre) < 0.01, e.arret ? `(${e.arret.point.x.toFixed(2)}, ${e.arret.point.y.toFixed(2)})` : 'aucun');
  }
  // Le dégagement refusé : A lance de sa moitié, la rondelle passe la ligne de but adverse sans être touchée.
  {
    const e = scene('degagement');
    const A = surGlace(e, 'A'), porteur = A[0];
    for (const s of [...surGlace(e, 'A'), ...surGlace(e, 'B')]) { if (s !== porteur) { s.x = -24; s.y = 10; s.vx = 0; s.vy = 0; } }
    Object.assign(porteur, { x: -24, y: 10, cap: 0, vx: 0, vy: 0 });
    // La rondelle, lancée de sa moitié vers le coin adverse, que personne ne touche (le gardien est hors du chemin).
    const G2 = e.gardiens.find(g => g.equipe === 'B'); G2.x = LIGNE_BUT - 1; G2.y = -8;
    Object.assign(e.rondelle, { x: -5, y: 6, vx: 26, vy: 1.5, porteur: null, dernier: { equipe: 'A', id: porteur.id, t: e.t, x: -5, lance: true } });
    const ev = jouer(e, {}, 3);
    const dg = ev.find(x => x.type === 'remise' && x.point);
    exiger('le dégagement refusé se siffle quand la rondelle lancée de sa moitié passe la ligne de but', ev.some(x => x.type === 'degagement' && x.equipe === 'A'), ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
    exiger('… et la mise en jeu revient dans la zone des fautifs', !!dg && dg.point.x < -POINT.x + 0.01, dg ? `(${dg.point.x.toFixed(2)}, ${dg.point.y.toFixed(2)})` : 'aucune');
  }
  for (const eq of ['A', 'B']) {
    const autre = eq === 'A' ? 'B' : 'A';
    function course(premier) {
      const e = scene('hybride-' + eq), dir = e.equipes[eq].attaque;
      e.ia = null; e.humains = [eq, autre];
      for (const k of [eq, autre]) {
        const cinq = surGlace(e, k);
        cinq.forEach((p, i) => Object.assign(p, { x: -dir * (i + 2), y: k === eq ? -8 : -4, vx: 0, vy: 0 }));
        e.controles[k] = cinq[0].id;
        if (k === premier) Object.assign(cinq[1], { x: dir * (POINT.x + 1), y: 6, vx: dir * 5 });
      }
      Object.assign(e.rondelle, { x: dir * (LIGNE_BUT - 1), y: 7, vx: dir * 20, vy: 0, porteur: null,
        dernier: { equipe: eq, id: e.controles[eq], t: e.t, x: -dir * 4, lance: true } });
      return e;
    }
    const a = course(eq);
    jouer(a, {}, .1);
    exiger(`${eq} : le poursuivant gagne la course, le jeu continue`, a.enJeu && !a.arret && Math.abs(a.rondelle.x) > LIGNE_BUT);
    const b = course(autre), ids = () => surGlace(b, eq).map(p => p.id).join(), depart = ids();
    for (const p of surGlace(b, eq)) p.jambes = 25;
    jouer(b, {}, DT);
    exiger(`${eq} : pas de sifflet aux points avant que la rondelle passe`, !b.arret);
    jouer(b, {}, .1);
    exiger(`${eq} : le défenseur gagne la course`, b.arret?.fautif === eq);
    const ligne = () => ({ [b.controles[eq]]: { ligne: true, y: 1 }, [b.controles[autre]]: { ligne: true, y: -1 } });
    const changements = jouer(b, ligne(), .1);
    jouer(b, {}, MATCH.pauses.degagement - .1);
    const encore = jouer(b, ligne(), DT);
    exiger(`${eq} : le club fautif garde ses cinq fatigués, même sur demande à la remise`,
      b.mej?.fautif === eq && ids() === depart && ![...changements, ...encore].some(v => v.type === 'trio' && v.equipe === eq));
    exiger(`${autre} peut changer après le dégagement adverse`, changements.some(v => v.type === 'trio' && v.equipe === autre));
    exiger(`${autre} choisit le cercle après le dégagement adverse`, b.mej?.point.y === -POINT.y);
    const c = course(autre);
    c.match.penalites.push({ equipe: eq, id: c.controles[eq], avantage: 1, reste: 10 });
    jouer(c, {}, DT);
    c.match.penalites = [];
    jouer(c, {}, .1);
    exiger(`${eq} : le désavantage au lancer compte même s'il finit en chemin`, c.enJeu && !c.arret);
    const d = course(autre);
    d.rondelle.dernier.x = 0;
    jouer(d, {}, .1);
    exiger(`${eq} : ligne rouge atteinte, dégagement permis`, d.enJeu && !d.arret);
    const f = course(autre), sens = f.equipes[eq].attaque;
    f.rondelle.x = sens * (LIGNE_BUT - .01);
    f.rondelle.vx = sens * 2;
    jouer(f, {}, DT);
    exiger(`${eq} : le bord arrière de la rondelle doit aussi franchir la ligne`,
      !f.arret && Math.abs(f.rondelle.x) > LIGNE_BUT && Math.abs(f.rondelle.x) < LIGNE_BUT + RONDELLE.rayon);
    jouer(f, {}, DT);
    exiger(`${eq} : le sifflet suit le passage complet`, f.arret?.genre === 'degagement');
    const g = course(autre);
    g.regles.degagement = false;
    jouer(g, {}, .1);
    exiger(`${eq} : la règle désactivée laisse jouer`, g.enJeu && !g.arret);
  }
  // La punition : B charge par-derrière un joueur de A qui n'a pas la rondelle ; B joue à quatre ; un but de A le libère.
  {
    const e = scene('punition');
    const A = surGlace(e, 'A'), B = surGlace(e, 'B');
    const victime = A[0], frappeur = B[0];
    for (const s of [...A, ...B]) { s.x = -20; s.y = 10; s.vx = 0; s.vy = 0; }
    Object.assign(victime, { x: 0, y: -6, cap: 0, vx: 0, vy: 0 });
    Object.assign(frappeur, { x: -1.6, y: -6, cap: 0, vx: 9, vy: 0, elan: 0.35 });   // le bouton pressé juste avant le contact (à 2,5 m avant le 19 déc. 2026 : la charge se chronomètre, `ECHEC.vif`)
    // Les fautifs ont la rondelle (un coéquipier du frappeur la porte) : la punition tombe tout de suite.
    const porteurB = B[1];
    Object.assign(porteurB, { x: 15, y: 8, cap: 0, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: 16.1, y: 8.3, vx: 0, vy: 0, porteur: porteurB.id });
    const ev = jouer(e, { [frappeur.id]: { x: 1, y: 0 }, [porteurB.id]: { x: 0, y: 0 } }, 1.2);
    const p = ev.find(x => x.type === 'punition');
    exiger('une charge par-derrière sur un joueur sans la rondelle est une punition', !!p && p.equipe === 'B' && p.qui === frappeur.id, p ? p.genre : ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
    const avant = e.match.penalites.length;
    const evR = jouer(e, {}, 2);   // la pause, puis la mise en jeu
    const rm = evR.find(x => x.type === 'remise' && x.point);
    exiger('… le puni est au cachot et son club joue à quatre', avant === 1 && droitSurGlace(e, 'B') === 4 && surGlace(e, 'B').length === 4 && !frappeur.surGlace, `${surGlace(e, 'B').length} B sur la glace, ${e.match.penalites.length} puni(s), ${e.match.pim.B} min`);
    exiger('… la mise en jeu est dans la zone des fautifs', !!rm && rm.point.x * e.equipes.B.attaque < 0, rm ? `(${rm.point.x.toFixed(1)}, ${rm.point.y.toFixed(1)})` : 'aucune');
    // Un but de A en avantage numérique libère le puni.
    e.mej = null; e.enJeu = true;
    for (const s of [...surGlace(e, 'A'), ...surGlace(e, 'B')]) { s.x = -20; s.y = -10; s.vx = 0; s.vy = 0; }
    const G2 = e.gardiens.find(g => g.equipe === 'B'); G2.x = LIGNE_BUT + 2; G2.y = 8;
    Object.assign(e.rondelle, { x: LIGNE_BUT - 3, y: 0, vx: 25, vy: 0, porteur: null, dernier: { equipe: 'A', id: victime.id, t: e.t, x: LIGNE_BUT - 3, lance: true } });
    const ev2 = jouer(e, {}, 0.5);
    exiger('… et un but en avantage numérique le libère', ev2.some(x => x.type === 'but' && x.equipe === 'A') && ev2.some(x => x.type === 'liberation') && e.match.penalites.length === 0, ev2.map(x => x.type).join(' '));
  }
  // La punition à retardement : les fautifs n'ont pas la rondelle, le sifflet attend qu'ils la touchent.
  {
    const e = scene('retard');
    const A = surGlace(e, 'A'), B = surGlace(e, 'B');
    const porteurA = A[2], victime = A[0], frappeur = B[0];
    for (const s of [...A, ...B]) { s.x = -20; s.y = 10; s.vx = 0; s.vy = 0; }
    Object.assign(porteurA, { x: 5, y: 8, cap: 0, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: 6.1, y: 8.3, vx: 0, vy: 0 });
    avancer(e, { [porteurA.id]: { x: 0, y: 0 } }, DT);
    Object.assign(victime, { x: 0, y: -6, cap: 0, vx: 0, vy: 0 });
    Object.assign(frappeur, { x: -1.6, y: -6, cap: 0, vx: 9, vy: 0, elan: 0.35 });   // le bouton pressé juste avant le contact (à 2,5 m avant le 19 déc. 2026 : la charge se chronomètre, `ECHEC.vif`)
    const ev = jouer(e, { [frappeur.id]: { x: 1, y: 0 }, [porteurA.id]: { x: 0, y: 0 } }, 1);
    const p = ev.find(x => x.type === 'punition');
    exiger('la punition à retardement : le sifflet attend tant que l\'équipe lésée a la rondelle', !!p && p.attente && !e.arret && e.match.enAttente && e.match.enAttente.id === frappeur.id, p ? `${p.genre}, en attente` : 'rien');
    // … et tombe à l'instant où les fautifs la touchent : A la lance vers un B placé devant.
    const receveurB = B[2];
    Object.assign(receveurB, { x: 12, y: 8, cap: Math.PI, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: 7, y: 8, vx: 9, vy: 0, z: 0, vz: 0, porteur: null, passeDe: null, dernier: { equipe: 'A', id: porteurA.id, t: e.t, x: 7, lance: true } });
    const ev2 = jouer(e, {}, 1.2);
    exiger('… et tombe dès que les fautifs touchent la rondelle (JP : *pénalité à retardement brisée*)', !e.match.enAttente && e.match.penalites.some(q => q.id === frappeur.id) && e.arret && e.arret.genre === 'punition' && frappeur.boxe, `${e.match.penalites.length} puni(s), ${e.arret ? e.arret.genre : 'le jeu continue'}, ${ev2.filter(x => x.type !== 'prise').map(x => x.type).join(' ')}`);
  }
  // LE HORS-JEU DIFFÉRÉ : la rondelle passée dans la zone avec un attaquant déjà dedans, le bras se lève, le jeu continue.
  {
    const e = scene('differe');
    const A = surGlace(e, 'A'), fautif = A[1], passeur = A[0];
    for (const s of surGlace(e, 'B')) { s.x = -20; s.y = 10; }
    for (const s of A) { s.x = -15; s.y = -8; s.vx = 0; s.vy = 0; }
    Object.assign(fautif, { x: BLEUE + 4, y: 6, cap: Math.PI, vx: 0, vy: 0 });
    Object.assign(passeur, { x: BLEUE - 5, y: -6, cap: 0, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: BLEUE - 2.2, y: -6, vx: 14, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: passeur.id, t: e.t, x: BLEUE - 2.2, lance: true } });   // déjà loin de la lame du passeur
    const ev = jouer(e, { [fautif.id]: { x: -1, y: 0 } }, 0.6);
    exiger('le hors-jeu différé : lancée dans la zone avec un attaquant dedans, le bras se lève et le jeu continue', ev.some(x => x.type === 'horsjeuDiffere' && x.equipe === 'A') && !ev.some(x => x.type === 'horsjeu') && !e.arret && e.match.horsJeuDiffere === 'A', ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
    // L'attaquant ressort : le bras tombe.
    const ev2 = jouer(e, { [fautif.id]: { x: -1, y: 0 } }, 2.5);
    exiger('… il tombe quand les attaquants ressortent de la zone', ev2.some(x => x.type === 'horsjeuLeve') && !e.match.horsJeuDiffere && !ev2.some(x => x.type === 'horsjeu'), ev2.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
  }
  {
    const e = scene('differe-touche');
    const A = surGlace(e, 'A'), fautif = A[1], passeur = A[0];
    for (const s of surGlace(e, 'B')) { s.x = -20; s.y = 10; }
    for (const s of A) { s.x = -15; s.y = -8; s.vx = 0; s.vy = 0; }
    Object.assign(fautif, { x: BLEUE + 6, y: -6, cap: Math.PI, vx: 0, vy: 0, lachee: 0 });
    Object.assign(passeur, { x: BLEUE - 5, y: -6, cap: 0, vx: 0, vy: 0 });
    Object.assign(e.rondelle, { x: BLEUE - 2.2, y: -6, vx: 14, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: passeur.id, t: e.t, x: BLEUE - 2.2, lance: true } });   // déjà loin de la lame du passeur
    const ev = jouer(e, { [fautif.id]: { x: 0, y: 0 } }, 1.5);
    exiger('… et siffle si un attaquant la touche dans la zone pendant ce temps', ev.some(x => x.type === 'horsjeuDiffere') && ev.some(x => x.type === 'horsjeu' && x.genre === 'touche') && e.arret && e.arret.genre === 'horsjeu', ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
  }
}

/* ---------- la hauteur de la rondelle (1er nov. 2026) ---------- */
{
  const e = glaceVide('haut');
  Object.assign(e.rondelle, { x: -20, y: 6, vx: 4, vy: 0, z: 1, vz: 0 });
  let rebond = 0, posee = false;
  for (let t = 0; t < 3; t += DT) { avancer(e, {}, DT); if (e.rondelle.z <= 0) posee = true; if (posee && e.rondelle.z > rebond) rebond = e.rondelle.z; }
  exiger('la rondelle en l\'air retombe sous la gravité et finit au sol', e.rondelle.z === 0 && e.rondelle.vz === 0, `z ${e.rondelle.z}`);
  borne('… après un rebond qui rend ce que le sol dit', rebond, RONDELLE.rebondSol ** 2 * 1 * 0.8, RONDELLE.rebondSol ** 2 * 1 * 1.05, ' m (depuis 1 m)');
}
{
  const tirHaut = z => {
    const e = glaceVide('barre');
    e.gardiens[0].y = -8;
    Object.assign(e.rondelle, { x: LIGNE_BUT - 1, y: 0, vx: 22, vy: 0, z, vz: 0 });   // à un mètre : la gravité n'a pas le temps
    return jouer(e, {}, 0.5);
  };
  const dessus = tirHaut(FILET.haut + 0.3), dedans = tirHaut(0.6), barre = tirHaut(FILET.haut);
  exiger('un tir par-dessus la barre horizontale n\'est pas un but', !dessus.some(x => x.type === 'but') && !dessus.some(x => x.type === 'poteau'), dessus.map(x => x.type).join(' ') || 'rien');
  exiger('… le même tir à 60 cm du sol en est un', dedans.some(x => x.type === 'but'), dedans.map(x => x.type).join(' ') || 'rien');
  exiger('… et juste à la barre, elle sonne et revient', barre.some(x => x.type === 'poteau' && x.barre) && !barre.some(x => x.type === 'but'), barre.map(x => x.type).join(' ') || 'rien');
}
{
  // La passe soulevée : un adversaire couché sur la ligne de passe, la rondelle passe par-dessus.
  const e = nouveauMatch({ graine: 'saucer', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of [...A, ...B]) { s.x = -20; s.y = 10; s.vx = 0; s.vy = 0; }
  const porteur = A[0], receveur = A[1], barreur = B[0];
  Object.assign(porteur, { x: 0, y: -5, cap: 0, vx: 0, vy: 0 });
  Object.assign(receveur, { x: 8, y: -5, cap: 0, vx: 0, vy: 0 });
  Object.assign(barreur, { x: 4, y: -5, cap: Math.PI, vx: 0, vy: 0, lachee: 2 });
  Object.assign(e.rondelle, { x: 1.1, y: -4.7, vx: 0, vy: 0, porteur: porteur.id });
  e.controles.A = porteur.id;
  let zMax = 0;
  const ev = [];
  for (let t = 0; t < 0.8; t += DT) { ev.push(...avancer(e, { [porteur.id]: { x: 1, y: 0, passe: t > 0.05 } }, DT)); zMax = Math.max(zMax, e.rondelle.z); }
  const p = ev.find(x => x.type === 'passe');
  exiger('une passe dont la ligne est barrée se soulève', !!p && p.soulevee && p.vers === receveur.id, p ? `vers ${p.vers}, soulevée ${p.soulevee}` : 'aucune passe');
  borne('… et monte assez pour passer un bâton', zMax, 0.3, 1.2, ' m');
}

{
  // LA DIRECTION D'ABORD (1er nov. 2026) : le coéquipier que le bâton pointe, couvert, contre un autre libre à 35° de là.
  const e = nouveauMatch({ graine: 'visee', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of [...A, ...B]) { s.x = -20; s.y = 10; s.vx = 0; s.vy = 0; }
  const porteur = A[0], vise = A[1], libre = A[2], couvreur = B[0];
  Object.assign(porteur, { x: 0, y: -5, cap: 0 });
  Object.assign(vise, { x: 10, y: -5, cap: 0 });
  Object.assign(libre, { x: 8, y: 0.6, cap: 0 });
  Object.assign(couvreur, { x: 5, y: -5, cap: Math.PI, lachee: 2 });
  Object.assign(e.rondelle, { x: 1.1, y: -4.7, vx: 0, vy: 0, porteur: porteur.id });
  e.controles.A = porteur.id;
  const ev = [];
  for (let t = 0; t < 0.3; t += DT) ev.push(...avancer(e, { [porteur.id]: { x: 1, y: 0, passe: t > 0.05 && t < 0.1 } }, DT));
  const p = ev.find(x => x.type === 'passe');
  exiger('la passe va au coéquipier que le bâton pointe, même couvert, pas au libre à 35°', !!p && p.vers === vise.id, p ? `vers ${p.vers === vise.id ? 'le pointé' : p.vers === libre.id ? 'le libre' : p.vers}` : 'aucune passe');
  // LE DUEL DE LA PASSE (17 déc. 2026) : un adversaire planté sur la ligne ; selon le Jeu du passeur et sa Défense, il la coupe ou non.
  const duel = (jeu, defense, difficulte = 'difficile') => {
    let arrivees = 0, traversees = 0;
    for (let i = 0; i < 60; i++) {
      const g = nouveauMatch({ graine: `duel-${jeu}-${defense}-${i}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA, difficulte });
      jouer(g, {}, 0.6); g.mej = null; g.enJeu = true;
      const GA = surGlace(g, 'A'), GB = surGlace(g, 'B');
      for (const q of [...GA, ...GB]) { q.x = -20; q.y = 10; q.vx = 0; q.vy = 0; }
      const p = GA[0], v = GA[1], o = GB[0];
      p.p = parametresDuPatineur({ jeu }); o.p = parametresDuPatineur({ defense });
      // tout en zone neutre : depuis que tu tiens le receveur et qu'il va chercher la passe (`suivreLaPasse`), une bleue entre eux ferait un hors-jeu
      Object.assign(p, { x: -6, y: -5, cap: 0 }); Object.assign(v, { x: 4, y: -5, cap: Math.PI }); Object.assign(o, { x: -1, y: -5, cap: Math.PI });
      Object.assign(g.rondelle, { x: -4.9, y: -4.7, vx: 0, vy: 0, porteur: p.id });
      g.controles.A = p.id;
      const immobiles = Object.fromEntries([...GA, ...GB].map(q => [q.id, { x: 0, y: 0 }]));
      const evD = [...avancer(g, { ...immobiles, [p.id]: { x: 1, y: 0, passe: true } }, DT)];
      for (let t = 0; t < 1.5; t += DT) evD.push(...avancer(g, immobiles, DT));
      if (evD.some(x => x.type === 'traversee' && x.sur === o.id)) traversees++;
      if (g.rondelle.porteur === v.id) arrivees++;
    }
    return { arrivees, traversees };
  };
  // L'arrivée de la passe s'étale selon le passeur (`PASSE.etale`, 18 déc. 2026) : la scène juge le duel, la passe va droit sur le défenseur.
  // … et la réception ne sautille pas (`SAUTILLE`, V39) : la scène juge le duel, pas la lame du receveur.
  const etale = PASSE.etale, sautille = SAUTILLE.part; PASSE.etale = 0; SAUTILLE.part = 0;
  const bonPasseur = duel(20, 4), egal = duel(10, 10), bonDefenseur = duel(4, 20), aide = duel(10, 10, 'normal');
  PASSE.etale = etale; SAUTILLE.part = sautille;
  const attendu = (jeu, defense) => Math.round(chanceDeCouper({ p: parametresDuPatineur({ defense }) }, { p: parametresDuPatineur({ jeu }) }) * 100);
  exiger('le duel de la passe : un grand passeur (Jeu 20) traverse presque toujours un défenseur faible (Défense 4) planté sur la ligne', bonPasseur.arrivees >= 48, `${bonPasseur.arrivees} passes rendues sur 60 (${attendu(20, 4)} % de coupe au dé)`);
  exiger('… à cotes égales (10 contre 10), une fois sur deux', egal.arrivees >= 20 && egal.arrivees <= 40, `${egal.arrivees} rendues sur 60 (${attendu(10, 10)} %)`);
  exiger('… un grand défenseur (Défense 20) coupe presque toujours un passeur faible (Jeu 4)', bonDefenseur.arrivees <= 12, `${bonDefenseur.arrivees} rendues sur 60 (${attendu(4, 20)} %)`);
  // MONTER UN JEU (`AIDE`, JP, 24 déc. 2026) : ces trois bornes sont la règle nue, à Difficile ; à Normale, tes passes se coupent moins
  exiger('… à Normale, ta passe à cotes égales passe plus souvent qu\'à Difficile, pas toujours', aide.arrivees > egal.arrivees && aide.arrivees <= 50, `${aide.arrivees} rendues sur 60, ${egal.arrivees} à Difficile`);
  exiger('… et une passe qui a gagné son duel arrive au coéquipier visé', bonPasseur.traversees === bonPasseur.arrivees && egal.traversees === egal.arrivees, `${bonPasseur.traversees + egal.traversees} duels gagnés, ${bonPasseur.arrivees + egal.arrivees} rendues`);
  // LA PASSE MORTE (18 déc. 2026) : arrêtée sur la glace, elle n'est plus une passe ; l'adversaire qui patine dessus la prend,
  // duel ou non (22 sur 40 passaient à travers, aussi longtemps qu'elle restait là).
  let ramassees = 0;
  for (let i = 0; i < 40; i++) {
    const g = nouveauMatch({ graine: `morte-${i}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
    jouer(g, {}, 0.6); g.mej = null; g.enJeu = true;
    const GA = surGlace(g, 'A'), GB = surGlace(g, 'B');
    for (const q of [...GA, ...GB]) { q.x = -20; q.y = 10; q.vx = 0; q.vy = 0; }
    const p = GA[0], v = GA[1], o = GB[0];
    Object.assign(o, { x: 1, y: -5, cap: 0 });
    Object.assign(g.rondelle, { x: 5, y: -5, z: 0, vz: 0, vx: 0, vy: 0, porteur: null, duels: null, passeDe: p.id, passeVers: v.id, passeVive: true, dernier: { equipe: 'A', id: p.id, t: g.t, x: 5, lance: true } });
    const immobiles = Object.fromEntries([...GA, ...GB].map(q => [q.id, { x: 0, y: 0 }]));
    for (let t = 0; t < 3 && !g.rondelle.porteur; t += DT) avancer(g, { ...immobiles, [o.id]: { x: Math.sign(g.rondelle.x - o.x) || 1, y: 0 } }, DT);
    if (g.rondelle.porteur === o.id) ramassees++;
  }
  exiger('une passe morte sur la glace n\'est plus une passe : l\'adversaire qui patine dessus la prend', ramassees === 40, `${ramassees} ramassées sur 40`);
  // TU JOUES LE RECEVEUR (18 déc. 2026, *comme NHL 94*) : à la passe, le contrôle va à celui qu'elle vise ; son tir tenu
  // pendant qu'elle arrive ne harponne pas, et part sur réception, du coup droit comme du revers.
  const reception = (cote, tourne = 0) => {
    const g = nouveauMatch({ graine: `receveur-${cote}-${tourne}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
    jouer(g, {}, 0.6); g.mej = null; g.enJeu = true;
    const GA = surGlace(g, 'A'), GB = surGlace(g, 'B'), a = g.equipes.A.attaque;
    for (const q of [...GA, ...GB]) { q.x = -a * 20; q.y = 10; q.vx = 0; q.vy = 0; }
    const p = GA[0], v = GA[1];
    // le passeur dans le coin, le receveur dans l'enclave, face au filet : la passe lui arrive de côté
    Object.assign(p, { x: a * (LIGNE_BUT - 8), y: cote * 9, cap: -cote * Math.PI / 2 }); Object.assign(v, { x: a * (LIGNE_BUT - 8), y: 0, cap: (a > 0 ? 0 : Math.PI) + tourne });
    Object.assign(g.rondelle, { x: p.x, y: p.y - cote, vx: 0, vy: 0, porteur: p.id });
    g.controles.A = p.id;
    const immobiles = Object.fromEntries([...GA, ...GB].filter(q => q !== v).map(q => [q.id, { x: 0, y: 0 }]));   // le receveur n'a d'entrée que lorsqu'on le joue
    const evR = [...avancer(g, { ...immobiles, [p.id]: { x: 0, y: -cote, passe: true } }, DT)];
    const apresLaPasse = g.controles.A;
    for (let t = 0; t < 1.5; t += DT) evR.push(...avancer(g, { ...immobiles, [g.controles.A]: { x: 0, y: 0, tir: true, passe: t < 0.1 } }, DT));
    return { v, apresLaPasse, harpon: v.harponT != null, tir: evR.find(x => x.type === 'tir' && x.qui === v.id) };
  };
  const sautilleR = SAUTILLE.part; SAUTILLE.part = 0;   // la scène juge le contrôle et le tir sur réception, pas la lame qui sautille
  const rA = reception(1), rB = reception(-1), rC = reception(1, 1.7), rD = reception(1, -1.7);
  SAUTILLE.part = sautilleR;
  // LA RÉCEPTION QUI SAUTILLE (V39, tranche 3 ; JP, 20 déc. 2026 : *c'est pas 93 % des passes quand c'est un humain*) : une
  // passe vive saute parfois de la lame, plus souvent pressé, du revers, et chez qui a peu de Jeu ; lente, jamais.
  const seul = { equipe: 'A', x: 0, y: 0, cap: 0, lat: -1, p: parametresDuPatineur({ jeu: 10 }) };
  const glace = (moi, o) => ({ patineurs: [moi, ...(o ? [{ ...o, surGlace: true }] : [])], rondelle: { x: 1, y: 0 } });
  const c = (jeu, presse, v) => { const moi = { ...seul, surGlace: true, p: parametresDuPatineur({ jeu }) }; return chanceDeSautiller(glace(moi, presse ? { equipe: 'B', x: 1.5, y: 0 } : null), moi, v); };
  exiger('la réception qui sautille : lente, jamais ; vive, plus souvent pressé, et chez qui a peu de Jeu', c(10, false, 10) === 0 && c(10, true, 22) > c(10, false, 22) && c(4, false, 22) > c(18, false, 22) && c(4, true, 30) <= SAUTILLE.max, `${Math.round(c(10, false, 22) * 100)} % seul, ${Math.round(c(10, true, 22) * 100)} % pressé ; Jeu 4 ${Math.round(c(4, false, 22) * 100)} %, Jeu 18 ${Math.round(c(18, false, 22) * 100)} %`);
  exiger('à la passe, tu joues le receveur, et le bouton de la passe encore tenu ne te le reprend pas', rA.apresLaPasse === rA.v.id && rB.apresLaPasse === rB.v.id && !!rA.tir && !!rB.tir, `${rA.apresLaPasse === rA.v.id ? 'le receveur' : rA.apresLaPasse}`);
  exiger('… son tir tenu pendant que la passe arrive ne harponne pas : il part sur réception, d\'un côté comme de l\'autre (le revers aussi)', !rA.harpon && !rB.harpon && [rA, rB, rC, rD].every(r => r.tir && r.tir.uneTemps) && !!rC.tir.revers !== !!rD.tir.revers, `tourné d'un côté, ${rC.tir ? (rC.tir.revers ? 'du revers' : 'du coup droit') : 'aucun tir'} ; de l'autre, ${rD.tir ? (rD.tir.revers ? 'du revers' : 'du coup droit') : 'aucun tir'}`);
}

/* ---------- le patin de plus : reculer, couper, sprinter ---------- */
{
  const e = glaceVide('recul');
  const toi = e.patineurs[0];
  Object.assign(toi, { x: BOUT - 12, y: 9, cap: 0, vx: 0, vy: 0 });
  jouer(e, { toi: { x: -1, y: 0, recul: true } }, 2);
  let somme = 0, n = 0;   // la vitesse bat au rythme des coups de patin : sa moyenne sur une demi-seconde
  for (let t = 0; t < 0.5; t += DT) { avancer(e, { toi: { x: -1, y: 0, recul: true } }, DT); somme -= toi.vx; n++; }
  exiger('à reculons, on va vers l\'arrière le cap tenu devant', toi.vx < -3 && Math.abs(toi.cap) < 0.3, `vx ${toi.vx.toFixed(1)} m/s, cap ${toi.cap.toFixed(2)} rad`);
  borne('… moins vite qu\'en avant', somme / n / PATIN.vMax, PATIN.recul - 0.12, PATIN.recul + 0.02);
}
{
  const vitesseApres = tourne => {
    const e = glaceVide('coupe');
    const toi = e.patineurs[0];
    Object.assign(toi, { x: -(BOUT - 3.5), y: 6, cap: 0, vx: 0, vy: 0 });   // à côté du filet du fond
    jouer(e, { toi: { x: 1, y: 0 } }, 3);
    jouer(e, { toi: tourne ? { x: 0, y: 1 } : { x: 1, y: 0 } }, 0.5);
    return v(toi);
  };
  const droit = vitesseApres(false), coupe = vitesseApres(true);
  // 0,9 avant le 18 déc. 2026 : à l'adhérence de NHL 94 (le virage large), le cap tourne moins vite et la coupe coûte moins ;
  // dans NHL 94, un virage à 90° ne coûte presque rien (mesuré : 11,0 → 10,8 m/s). Il coûte encore.
  exiger('couper sec coûte de la vitesse', coupe < droit * 0.95, `${(droit * 3.6).toFixed(0)} km/h tout droit, ${(coupe * 3.6).toFixed(0)} km/h en coupant`);
}
{
  // LE TURBO EST PARTI (JP, 17 déc. 2026 : *fuck le boost*) : l'entrée `sprint` ne fait plus rien.
  const course = sprint => {
    const e = glaceVide('turbo');
    const toi = e.patineurs[0];
    Object.assign(toi, { x: -(BOUT - 3.5), y: 9, cap: 0, vx: 0, vy: 0, jambes: 100 });
    let vmax = 0;
    for (let t = 0; t < 3; t += DT) { avancer(e, { toi: { x: 1, y: 0, sprint } }, DT); vmax = Math.max(vmax, v(toi)); }
    return vmax;
  };
  const sans = course(false), avec = course(true);
  exiger('plus de turbo : le bouton tenu ne va pas plus vite que la pointe', Math.abs(avec - sans) < 1e-9, `${(sans * 3.6).toFixed(1)} et ${(avec * 3.6).toFixed(1)} km/h`);
}

/* ---------- ce qui fait qu'un match se raconte ---------- */
{
  const e = nouveauMatch({ graine: 'aides', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of [...A, ...B]) { s.x = -20; s.y = -10; s.vx = 0; s.vy = 0; }
  const passeur = A[0], marqueur = A[1];
  e.match.touches.A = [{ id: passeur.id, t: e.t - 2 }];
  const G2 = e.gardiens.find(g => g.equipe === 'B'); G2.x = LIGNE_BUT + 2; G2.y = 8;
  Object.assign(e.rondelle, { x: LIGNE_BUT - 3, y: 0, vx: 25, vy: 0, z: 0.3, vz: 0, porteur: null, dernier: { equipe: 'A', id: marqueur.id, t: e.t, x: LIGNE_BUT - 3, lance: true } });
  const ev = jouer(e, {}, 0.5);
  const b = ev.find(x => x.type === 'but');
  exiger('un but porte sa passe décisive : le dernier coéquipier à avoir touché la rondelle', !!b && b.qui === marqueur.id && b.aides.length === 1 && b.aides[0] === passeur.id, b ? `${b.qui}, aides ${b.aides.join(',')}` : 'aucun but');
  exiger('… et chacun la compte dans ses stats', marqueur.stats.buts === 1 && passeur.stats.aides === 1 && e.match.journal[0].aides[0] === passeur.id, `${marqueur.stats.buts} B, ${passeur.stats.aides} A`);
}
{
  const { e } = matchComplet('etoiles', 90);
  const E = e.match.etoiles;
  exiger('la fin du match nomme trois étoiles, à leur note', E.length === 3 && E.every(x => x.nom && x.equipe) && E[0].note >= E[1].note && E[1].note >= E[2].note, E.map(x => `${x.nom} ${x.note.toFixed(1)}`).join(' · '));
}
{
  const e = nouveauMatch({ graine: 'desert', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'B', ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  retirerGardien(e, 'B', true);
  const six = surGlace(e, 'B').length;
  exiger('le gardien retiré, un sixième attaquant saute sur la glace', six === 6 && droitSurGlace(e, 'B') === 6 && e.gardiens.find(g => g.equipe === 'B').retire, `${six} B sur la glace`);
  for (const s of [...surGlace(e, 'A'), ...surGlace(e, 'B')]) { s.x = -20; s.y = -10; s.vx = 0; s.vy = 0; }
  const tireur = surGlace(e, 'A')[0];
  Object.assign(e.rondelle, { x: LIGNE_BUT - 6, y: 0, vx: 18, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: tireur.id, t: e.t, x: LIGNE_BUT - 6, lance: true } });
  const ev = jouer(e, {}, 0.8);
  exiger('… et un tir vers le filet désert entre', ev.some(x => x.type === 'but' && x.equipe === 'A') && e.match.pointage.A === 1, ev.map(x => x.type).join(' '));
  jouer(e, {}, 4 + MATCH.pauses.but - 2.5);   // la pause du but (allongée de la célébration au lot 5), la mise en jeu
  // Remis en plein jeu, il attend qu'un patineur sorte par la porte du banc (le lot 3 : il revenait avec les six sur la glace).
  const GdB = e.gardiens.find(g => g.equipe === 'B');
  retirerGardien(e, 'B', false);
  const attend = e.enJeu && GdB.retire && GdB.retour && surGlace(e, 'B').length === 6;
  exiger('… remis en plein jeu, il attend qu\'un patineur sorte par la porte du banc : jamais six patineurs et lui', attend, `${surGlace(e, 'B').length} B, ${GdB.retire ? 'le filet désert' : 'au filet'}`);
  for (let t = 0; t < 40 && GdB.retire && !e.mej; t += DT) avancer(e, {}, DT);
  exiger('… à l\'arrêt de jeu, le gardien remis revient dans son filet', !GdB.retire && droitSurGlace(e, 'B') === 5 && surGlace(e, 'B').length <= 5, `${surGlace(e, 'B').length} B`);
}
{
  // LE FILET DÉSERT DE L'IA (JP, 30 déc. 2026 : *Trop tôt, le remet pas*) : B mené, la rondelle libre chez A.
  const mene = (ecart, periode, reste) => {
    const e = nouveauMatch({ graine: 'desert-ia', A: club('AAA', 100), B: club('BBB', 200), periode, humain: 'A', ia: decisionIA });
    jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
    e.match.periode = 3; e.match.reste = reste; e.match.pointage.A = ecart;
    const Gd = e.gardiens.find(g => g.equipe === 'B'), a = e.equipes.B.attaque;
    Object.assign(e.rondelle, { x: a * 12, y: 0, vx: 0, vy: 0, porteur: null });
    return { e, Gd, a };
  };
  const sort = (ecart, periode, min) => { const { e, Gd } = mene(ecart, periode, min * periode / 20 + 1.1); jouer(e, {}, 1); return Gd.retire; };
  const tot = [120, 180, 300].map(p => [sort(1, p, 5), sort(2, p, 5), sort(3, p, 1), sort(0, p, 1)]), tard = [120, 180, 300].map(p => [sort(1, p, 1.5), sort(2, p, 2.5)]);
  exiger('l\'IA ne sort pas son gardien à cinq minutes au cadran, ni menée de trois buts, ni à égalité, quelle que soit la durée des périodes', !tot.flat().some(Boolean), JSON.stringify(tot));
  exiger('… elle le sort à la fin, menée d\'un but ou de deux', tard.flat().every(Boolean), JSON.stringify(tard));
  const auSifflet = (ecart, ou, reste = 14) => { const { e, Gd, a } = mene(1, 120, reste); retirerGardien(e, 'B', true); e.match.pointage.A = ecart; e.enJeu = false; e.arret = { genre: 'gel', reste: 0.1, point: { x: a * ou * POINT.x, y: POINT.y } }; jouer(e, {}, 0.3); return !!e.mej && !Gd.retire && droitSurGlace(e, 'B') === 5 && surGlace(e, 'B').length === 5; };
  exiger('au sifflet, l\'IA remet son gardien : menée de trois, à égalité, ou la mise en jeu chez elle avec du temps', auSifflet(3, 1) && auSifflet(0, 1) && auSifflet(1, -1));
  exiger('… et le laisse au banc quand elle attaque encore, ou à la dernière seconde', !auSifflet(1, 1) && !auSifflet(1, -1, 3));
  // Devant TON filet désert, l'IA tire du centre, la ligne libre ; avant, elle entrait et cyclait.
  const { e, a } = mene(0, 120, 14), s = surGlace(e, 'B').find(p => p.poste === 'C');
  retirerGardien(e, 'A', true);
  for (const o of e.patineurs) if (o.surGlace && o !== s) Object.assign(o, { x: -a * 14, vx: 0, vy: 0 });
  Object.assign(s, { x: a * 2, y: 3, cap: a > 0 ? 0 : Math.PI, vx: a * 5, vy: 0 });
  const l = lame(s); Object.assign(e.rondelle, { x: l.x, y: l.y, vx: 0, vy: 0, porteur: s.id });
  let ou = null, but = false;
  for (let t = 0; t < 3 && !but; t += DT) for (const x of avancer(e, {}, DT)) { if (x.type === 'tir' && ou === null) ou = Math.abs(s.x); if (x.type === 'but' && x.equipe === 'B') but = true; }
  exiger('devant ton filet désert, l\'IA tire de loin, et ça entre', ou !== null && ou < BLEUE && but, `tiré à ${ou === null ? '—' : dec1(ou)} m du centre`);
}
{
  // LE TIR DE PUNITION : un harpon raté par-derrière accroche le porteur en échappée. Le dé décide ; sur une série
  // fixe de graines, il arrive, et le match reprend après la ronde.
  let trouve = null, essais = 0;
  for (let k = 0; k < 400 && !trouve; k++) {
    const e = nouveauMatch({ graine: `echappee-${k}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'B', ia: decisionIA });
    jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), B = surGlace(e, 'B');
    for (const s of [...A, ...B]) { s.x = -20; s.y = -10; s.vx = 0; s.vy = 0; }
    const porteur = A[0], chasseur = B[0];
    Object.assign(porteur, { x: 6, y: 0, cap: 0, vx: 7, vy: 0 });
    Object.assign(chasseur, { x: 4.95, y: 0.3, cap: 0, vx: 7, vy: 0 });   // dans son dos, à portée de harpon, sans le toucher
    Object.assign(e.rondelle, { x: 7.1, y: 0.3, vx: 7, vy: 0, porteur: porteur.id });
    e.controles.B = chasseur.id;
    const ev = [];
    // Le harpon part à l'appui, pas tenu : on presse par coups, tous les 0,8 s.
    for (let t = 0; t < 2 && !ev.some(x => x.type === 'tirpunition'); t += DT) ev.push(...avancer(e, { [chasseur.id]: { x: 1, y: 0, tir: (t % 0.8) < 0.3 } }, DT));
    essais++;
    if (ev.some(x => x.type === 'tirpunition')) trouve = { e, ev };
  }
  exiger('un harpon raté par-derrière sur une échappée vaut un tir de punition', !!trouve && trouve.e.match.tirDePunition && trouve.e.match.tirDePunition.eq === 'A', trouve ? `à la graine ${essais}` : `jamais en ${essais} essais`);
  if (trouve) {
    const { e } = trouve;
    const ev = jouer(e, {}, 3);
    exiger('… joué seul devant le gardien, comme une ronde', ev.some(x => x.type === 'remise') && e.match.ronde && e.match.ronde.genre === 'punition' && surGlace(e, 'A').length === 1 && surGlace(e, 'B').length === 0, e.match.ronde ? `ronde ${e.match.ronde.genre}, ${surGlace(e, 'A').length} A sur la glace` : 'pas de ronde');
    const ev2 = jouer(e, {}, MATCH.tirDePunition + 4);
    exiger('… puis le match reprend', ev2.some(x => x.type === 'ronde' && x.genre === 'punition') && !e.match.ronde && !e.match.tirDePunition && !e.match.fini && surGlace(e, 'A').length === droitSurGlace(e, 'A'), `${surGlace(e, 'A').length} A sur ${droitSurGlace(e, 'A')} permis (une punition après la reprise en ôte un ; 20 déc. 2026), ronde ${e.match.ronde ? 'encore' : 'finie'}`);
  }
}
{
  // En séries, pas de trois contre trois ni de tirs de barrage : une prolongation à cinq, de la longueur d'une période.
  // Un match nul après le temps réglementaire, cherché graine après graine (le pointage dépend de l'IA, pas la règle).
  let e = null;
  for (let g = 0; g < 40 && !(e && e.match.prolongation && !e.match.penalites.length && !e.match.enAttente); g++) {
    e = nouveauMatch({ graine: `nul${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 8, prolongation: 8, humain: null, ia: decisionIA, series: true });
    let pas = 0;
    while (!e.match.prolongation && !e.match.fini && pas < 120 * 60) { avancer(e, {}, DT); pas++; }
  }
  const M = e.match;
  exiger('en séries, la prolongation se joue à cinq, une période entière, sans tirs de barrage', M.prolongation && !M.fusillade && M.series && M.reste <= 8 && M.reste > 7 && droitSurGlace(e, 'A') === 5, `${M.pointage.A}–${M.pointage.B}, P${M.periode}, ${M.reste.toFixed(1)} s, ${droitSurGlace(e, 'A')} sur la glace`);
}
{
  const e = nouveauMatch({ graine: 'deux', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humains: ['A', 'B'], ia: decisionIA });
  jouer(e, {}, 0.6);
  const a = e.patineurs.find(s => s.id === e.controles.A), b = e.patineurs.find(s => s.id === e.controles.B);
  exiger('à deux joueurs, chacun contrôle un patineur de son club', !!a && !!b && a.equipe === 'A' && b.equipe === 'B' && a.surGlace && b.surGlace, `${e.controles.A} et ${e.controles.B}`);
}
{
  const dur = nouveauMatch({ graine: 'dur', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA, difficulte: 'difficile' });
  const base = club('BBB', 200).patineurs[0].p.vMax;
  const b = dur.patineurs.find(s => s.equipe === 'B'), a = dur.patineurs.find(s => s.equipe === 'A');
  exiger('la difficulté pèse sur le club de l\'IA seulement', Math.abs(b.p.vMax / base - DIFFICULTES.difficile) < 1e-9 && Math.abs(a.p.vMax - club('AAA', 100).patineurs[0].p.vMax) < 1e-9, `B ×${(b.p.vMax / base).toFixed(2)}, A ×${(a.p.vMax / club('AAA', 100).patineurs[0].p.vMax).toFixed(2)}`);
}
{
  // Une collision de course, sans le bouton : elle renverse peut-être, elle n'est jamais punie.
  const e = nouveauMatch({ graine: 'course', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const s of [...A, ...B]) { s.x = -20; s.y = 10; s.vx = 0; s.vy = 0; }
  const victime = A[0], coureur = B[0];
  Object.assign(victime, { x: 0, y: -6, cap: 0, vx: 0, vy: 0 });
  Object.assign(coureur, { x: -2.5, y: -6, cap: 0, vx: 10, vy: 0, elan: 0 });
  const porteurB = B[1];
  Object.assign(porteurB, { x: 15, y: 8, cap: 0, vx: 0, vy: 0 });
  Object.assign(e.rondelle, { x: 16.1, y: 8.3, vx: 0, vy: 0, porteur: porteurB.id });
  const ev = jouer(e, { [coureur.id]: { x: 1, y: 0 }, [porteurB.id]: { x: 0, y: 0 } }, 1.2);
  exiger('une collision de course, par-derrière mais sans le bouton, n\'est pas une punition', ev.some(x => x.type === 'echec' && x.qui === coureur.id) && !ev.some(x => x.type === 'punition'), ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
}

{
  // LE COMPTE DES MISES EN ÉCHEC (22 déc. 2026, JP au sommaire : « Je suis sûr que ya eu plus de checks que ça ») : la voulue qui
  // touche compte, renversée ou non ; celle qui a mordu sur la feinte, non ; la collision de course, non. Les étoiles gardent
  // les renversements (`renverses`).
  const contact = (graine, { elan = ECHEC.duree, v = 11, mordu = false } = {}) => {
    const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), B = surGlace(e, 'B');
    for (const q of [...A, ...B]) { q.x = -20; q.y = 10; q.vx = 0; q.vy = 0; }
    const victime = A[0], frappeur = B[0];
    Object.assign(victime, { x: 0, y: -6, cap: Math.PI, vx: 0, vy: 0 });
    Object.assign(frappeur, { x: -0.95, y: -6, cap: 0, vx: v, vy: 0, elan, elanRepos: 1, mordu: mordu ? victime.id : null });
    Object.assign(e.rondelle, { x: 15, y: 8, vx: 0, vy: 0, porteur: null });
    const avant = { e: e.match.echecs.B, r: e.match.renverses.B, s: frappeur.stats.echecs };
    const ev = jouer(e, { [frappeur.id]: { x: 1, y: 0 } }, 0.6);
    return { echecs: e.match.echecs.B - avant.e, renverses: e.match.renverses.B - avant.r, joueur: frappeur.stats.echecs - avant.s, tombe: victime.auSol > 0, touche: ev.some(x => x.type === 'echec' && x.qui === frappeur.id) };
  };
  const pousse = contact('compte-pousse', { elan: ECHEC.duree - ECHEC.vif - 0.03, v: 6 }), renv = contact('compte-renverse'), mord = contact('compte-mordu', { mordu: true }), course = contact('compte-course', { elan: 0 });
  exiger('le sommaire compte la mise en échec qui touche sans renverser, et celle qui renverse, une fois chacune, au club et au joueur', pousse.touche && !pousse.tombe && pousse.echecs === 1 && pousse.joueur === 1 && pousse.renverses === 0 && renv.tombe && renv.echecs === 1 && renv.joueur === 1 && renv.renverses === 1, `touche : ${pousse.echecs} (${pousse.renverses} renversé) ; renverse : ${renv.echecs} (${renv.renverses})`);
  exiger('… pas celle qui a mordu sur la feinte, ni la collision de course', mord.touche && mord.echecs === 0 && course.touche && course.echecs === 0, `mordue ${mord.echecs}, course ${course.echecs}`);
  // LES RONDELLES VOLÉES : le harpon qui enlève la rondelle au porteur adverse, au club et au joueur ; rien d'autre.
  const e = nouveauMatch({ graine: 'vol', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  for (const q of [...A, ...B]) { q.x = -20; q.y = 10; q.vx = 0; q.vy = 0; }
  const voleur = A[0], porteur = B[0];
  let vols = 0, sur = 0;
  const v0 = { A: e.match.vols.A, B: e.match.vols.B, s: voleur.stats.vols };
  for (let i = 0; i < 40 && vols === 0; i++) {
    Object.assign(porteur, { x: 1.2, y: -6, cap: Math.PI / 2, vx: 0, vy: 6, auSol: 0, lachee: 0 });
    porteur.lat = (porteur.p.main || -1) * BATON.cote;
    const lm = lame(porteur); porteur.x += 1.2 - lm.x; porteur.y += -6 - lm.y;
    Object.assign(e.rondelle, { x: 1.2, y: -6, vx: 0, vy: 6, porteur: porteur.id });
    Object.assign(voleur, { x: 0, y: -6, cap: 0, vx: 0, vy: 0, harponRepos: 0, harpon: HARPON.duree });
    const ev = jouer(e, {}, DT);
    sur++; if (ev.some(x => x.type === 'harpon' && x.qui === voleur.id)) vols++;
  }
  exiger('le sommaire compte la rondelle volée au harpon, au club et au joueur', vols === 1 && e.match.vols.A - v0.A === 1 && voleur.stats.vols - v0.s === 1 && e.match.vols.B === v0.B, `${e.match.vols.A - v0.A} pour A, ${voleur.stats.vols - v0.s} au joueur, en ${sur} essais`);
}

/* ---------- le lot 2 (2 nov. 2026) : que ça joue comme du hockey, pas comme dix joueurs qui courent ---------- */
/* Une glace de match mise en scène : le coup d'envoi placé, puis tout le monde loin, A attaque vers les +x. */
{
  // LE CONTRÔLE SUIT LE JEU (18 déc. 2026) : la passe donne le receveur, le bouton tenu ne change qu'une fois, le
  // changement prend celui qui arrivera le premier (`premiersArrives`), pas le plus proche à vol d'oiseau.
  const scene = (graine, cote) => {
    const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
    jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), B = surGlace(e, 'B'), a = e.equipes.A.attaque;
    for (const s of [...A, ...B]) Object.assign(s, { x: -a * 20, y: 10, vx: 0, vy: 0 });
    return { e, A, B, a, cote };
  };
  const passeTenue = cote => {
    const { e, A, a } = scene(`suit-${cote}`, cote);
    const porteur = A[0], receveur = A[1];
    Object.assign(porteur, { x: a * 9, y: -6 * cote, cap: a > 0 ? 0 : Math.PI });
    Object.assign(receveur, { x: a * 13, y: 2 * cote, cap: a > 0 ? 0 : Math.PI });
    Object.assign(e.rondelle, { x: porteur.x + a * 1.1, y: porteur.y, vx: 0, vy: 0, porteur: porteur.id });
    e.controles.A = porteur.id;
    const ev = [], tenus = [];
    // comme l'écran : tes boutons vont à celui que tu tiens au début de l'image ; la passe tenue 0,2 s, puis le tir tenu
    for (let t = 0; t < 1.2; t += DT) {
      ev.push(...avancer(e, { [e.controles.A]: { x: 0, y: 0, passe: t > 0.05 && t < 0.25, tir: t >= 0.25 } }, DT));
      if (t < 0.25) tenus.push(e.controles.A);
    }
    const p = ev.find(x => x.type === 'passe'), tir = ev.find(x => x.type === 'tir');
    return { p, tir, receveur, changements: ev.filter(x => x.type === 'changement' && ev.indexOf(x) < ev.findIndex(y => y.type === 'prise' || y.type === 'tir')).length, tenus: tenus.slice(tenus.indexOf(receveur.id)) };
  };
  const essais = [passeTenue(1), passeTenue(-1)];
  exiger('ta passe partie, tu tiens celui qu\'elle vise, et le bouton encore tenu ne te le reprend pas', essais.every(x => x.p && x.p.vers === x.receveur.id && x.changements === 1 && x.tenus.length > 5 && x.tenus.every(id => id === x.receveur.id)), essais.map(x => `${x.changements} changement(s)`).join(', '));
  exiger('… et le tir que tu tiens pendant qu\'elle roule part sur réception, de son coup droit', essais.some(x => x.tir && x.tir.uneTemps && x.tir.qui === x.receveur.id), essais.map(x => (x.tir ? (x.tir.uneTemps ? 'sur réception' : 'un tir chargé') : 'aucun tir')).join(', '));
  {
    const { e, A, B, a } = scene('tenu', 1);
    const porteur = B[0], loin = A[0], pres = A[1], autre = A[2];
    Object.assign(porteur, { x: 0, y: 0, cap: 0 });
    Object.assign(pres, { x: -a * 3, y: 2 }); Object.assign(autre, { x: -a * 4, y: -3 }); Object.assign(loin, { x: -a * 12, y: 8 });
    Object.assign(e.rondelle, { x: 0.9, y: 0, vx: 0, vy: 0, porteur: porteur.id });
    e.controles.A = pres.id;
    const immobiles = Object.fromEntries(B.map(q => [q.id, { x: 0, y: 0 }]));
    const ev = [];
    for (let t = 0; t < 0.2; t += DT) ev.push(...avancer(e, { ...immobiles, [e.controles.A]: { x: 0, y: 0, changer: true } }, DT));
    exiger('le bouton du changement tenu 0,2 s change de joueur une seule fois', ev.filter(x => x.type === 'changement').length === 1 && e.controles.A === autre.id, `${ev.filter(x => x.type === 'changement').length} changement(s)`);
    // SUR PASSE OU BOUTON (JP, 20 déc. 2026) : tout seul, le jeu ne te reprend jamais ton joueur, même loin du jeu
    const seul = [];
    for (let t = 0; t < 0.9; t += DT) seul.push(...avancer(e, { ...immobiles, [e.controles.A]: { x: 0, y: 0 } }, DT));
    exiger('en défense, à peu près aussi bien placé qu\'un autre, le jeu te laisse ton joueur', !seul.some(x => x.type === 'changement') && e.controles.A === autre.id, `${seul.filter(x => x.type === 'changement').length} changement(s)`);
    Object.assign(loin, { x: -a * 14, y: 9, vx: 0, vy: 0 });
    e.controles.A = loin.id; e.changeT.A = e.t;
    Object.assign(immobiles, Object.fromEntries(A.map(q => [q.id, { x: 0, y: 0 }])));   // personne ne va lui prendre la rondelle pendant qu'on compte
    const tot = [];
    for (let t = 0; t < 3; t += DT) tot.push(...avancer(e, { ...immobiles, [e.controles.A]: { x: 0, y: 0 } }, DT));
    exiger('… et à 16 m du porteur, 3 s sans toucher à rien, il te laisse ton joueur : il ne change que sur passe ou bouton (comme NHL 94 en manuel)', !tot.some(x => x.type === 'changement') && e.controles.A === loin.id, `${tot.filter(x => x.type === 'changement').length} changement(s)`);
  }
  {
    const { e, A, B, a } = scene('arrive', 1);
    const porteur = B[0], dansLeDos = A[0], devant = A[1];
    Object.assign(porteur, { x: 0, y: 0, vx: -a * 8, vy: 0, cap: a > 0 ? Math.PI : 0 });
    Object.assign(dansLeDos, { x: a * 2, y: 0.5 }); Object.assign(devant, { x: -a * 7, y: 1 });
    Object.assign(e.rondelle, { x: -a * 0.9, y: 0, vx: -a * 8, vy: 0, porteur: porteur.id });
    const ordre = premiersArrives(e, 'A');
    exiger(`le porteur lancé vers ton filet : le premier arrivé est celui qui l'attend à 7 m devant, pas celui qu'il vient de semer à 2 m dans son dos (${ARRIVEE.horizon} s d'horizon)`, ordre[0] === devant.id, ordre[0] === dansLeDos.id ? 'celui du dos' : ordre[0]);
    Object.assign(porteur, { vx: 0 }); Object.assign(e.rondelle, { vx: 0 });
    exiger('… arrêté, c\'est le plus proche', premiersArrives(e, 'A')[0] === dansLeDos.id, premiersArrives(e, 'A')[0]);
  }
}
const enScene = (graine, humain = null, bx = 15) => {
  const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain, ia: decisionIA });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  for (const s of surGlace(e, 'A')) Object.assign(s, { x: -15, y: -8 + surGlace(e, 'A').indexOf(s) * 3, vx: 0, vy: 0, cap: 0 });
  for (const s of surGlace(e, 'B')) Object.assign(s, { x: bx, y: -8 + surGlace(e, 'B').indexOf(s) * 3, vx: 0, vy: 0, cap: Math.PI });
  return e;
};
const ailierDe = (e, eq) => surGlace(e, eq).filter(s => s.poste === 'AG' || s.poste === 'AD');
{
  // LE HORS-JEU DES MÊLÉES (mesuré : 4,3 à 5,9 par match de 6 min, l'IA contre l'IA). Le bras levé, la rondelle passe à la
  // lame d'un attaquant resté dans la zone, à côté de son corps : s'il ne la vise pas, il ne la prend pas ; s'il la vise, il
  // la prend, et c'est le sifflet.
  const essai = vise => {
    const e = enScene(`vise-${vise}`, null, -18);
    const A = surGlace(e, 'A'), fautif = A[1], passeur = A[0];
    Object.assign(fautif, { x: BLEUE + 6, y: -6, cap: Math.PI, lachee: 0 });
    Object.assign(passeur, { x: BLEUE - 5, y: -5.1, cap: 0 });
    Object.assign(e.rondelle, { x: BLEUE - 2.2, y: -5.1, vx: 14, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: passeur.id, t: e.t, x: BLEUE - 2.2, lance: true } });
    return jouer(e, { [fautif.id]: vise ? { x: -1, y: 0.5 } : { x: 0, y: 0 } }, 1.2);
  };
  const sans = essai(false), avec = essai(true);
  exiger('le bras levé, un attaquant dans la zone ne prend pas la rondelle qui passe à sa lame s\'il ne la vise pas', sans.some(x => x.type === 'horsjeuDiffere') && !sans.some(x => x.type === 'horsjeu') && !sans.some(x => x.type === 'prise'), sans.filter(x => x.type !== 'bande').map(x => x.type).join(' ') || 'rien');
  exiger('… et la prend s\'il la vise : le sifflet', avec.some(x => x.type === 'horsjeu' && x.genre === 'touche'), avec.filter(x => x.type !== 'bande').map(x => x.type).join(' ') || 'rien');
  // La rondelle hors de la zone, sa lame dedans, un coéquipier dedans : la prendre la ramènerait dans la zone, il ne la prend pas.
  const ramene = dedans => {
    const e = enScene(`ramene-${dedans}`);
    const A = surGlace(e, 'A'), d = A.find(s => s.poste === 'D'), autre = A.find(s => s.poste !== 'D');
    Object.assign(d, { x: BLEUE - 0.5, y: 3, cap: 0 });
    Object.assign(autre, { x: dedans ? BLEUE + 6 : BLEUE - 8, y: -6 });
    Object.assign(e.rondelle, { x: BLEUE - 0.25, y: 3.4, vx: 0, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'B', id: surGlace(e, 'B')[0].id, t: e.t, x: BLEUE, lance: false } });
    return { ev: jouer(e, { [d.id]: { x: 0, y: 0 } }, 0.3), d, e };
  };
  const r1 = ramene(true), r2 = ramene(false);
  exiger('la rondelle hors de la zone, un coéquipier dedans : la lame encore dans la zone ne la ramène pas', !r1.ev.some(x => x.type === 'prise') && !r1.ev.some(x => x.type === 'horsjeu'), r1.ev.map(x => x.type).join(' ') || 'rien');
  exiger('… personne dedans, la même lame la prend', r2.e.rondelle.porteur === r2.d.id && !r2.ev.some(x => x.type === 'horsjeu'), r2.ev.map(x => x.type).join(' ') || 'rien');
  // L'IA, le bras levé : celui qui est dehors attend à la bleue hors de portée (il « tague » la bleue), personne ne siffle.
  const e = enScene('tague', null, -18);
  const A = surGlace(e, 'A'), dehors = A[0], dedans = A[1];
  Object.assign(dehors, { x: BLEUE - 1.2, y: 0.5, cap: 0 }); Object.assign(dedans, { x: BLEUE + 11, y: 8, cap: Math.PI });
  Object.assign(e.rondelle, { x: BLEUE + 1.8, y: 0, vx: 0, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: dedans.id, t: e.t - 1, x: BLEUE - 1, lance: true } });
  e.match.horsJeuDiffere = 'A';
  const evT = jouer(e, {}, 1.2);
  borne('… et l\'IA, le bras levé, attend dehors hors de portée de la rondelle (elle « tague » la bleue)', BLEUE - dehors.x, BATON.lame[0] + PATIN.portee, 6, ' m de la bleue');
  exiger('… sans toucher la rondelle', !evT.some(x => x.type === 'horsjeu'), evT.filter(x => x.type !== 'bande').map(x => x.type).join(' ') || 'rien');
}
{
  // HORS DE LA ZONE, le tir part où pointe le bâton (le lancer au fond) ; dans la zone, la visée assistée le ramène au filet.
  const ou = x0 => {
    const g = glaceVide('fond');
    g.gardien.x = LIGNE_BUT + 4; g.gardien.y = 10;
    Object.assign(g.patineurs[0], { x: x0, y: 0, cap: 0.45 });
    const lm = lame(g.patineurs[0]);
    Object.assign(g.rondelle, { x: lm.x, y: lm.y });
    avancer(g, { toi: { x: 0, y: 0 } }, DT);
    avancer(g, { toi: { x: 0, y: 0, tir: true } }, DT);
    const ev = avancer(g, { toi: { x: Math.cos(0.45), y: Math.sin(0.45), tir: false } }, DT);
    return { ang: Math.atan2(g.rondelle.vy, g.rondelle.vx), fond: (ev.find(x => x.type === 'tir') || {}).fond };
  };
  const neutre = ou(1), zone = ou(LIGNE_BUT - 9);
  exiger('de la zone neutre, le tir part où pointe le bâton : le lancer au fond, pas un tir au but', Math.abs(neutre.ang - 0.45) < 0.12 && neutre.fond === true, `${neutre.ang.toFixed(2)} rad (le bâton à 0,45)`);
  exiger('… de la zone, le même bâton, le tir va au filet', Math.abs(zone.ang - 0.45) > 0.2 && zone.fond === false, `${zone.ang.toFixed(2)} rad`);
}
{
  // UN COÉQUIPIER LAISSE PASSER LA PASSE D'UN AUTRE (`BATON.laisse`) : le passeur, un troisième sur la ligne, le joueur visé au bout.
  const e = enScene('laisse', null, 18);
  const [p, tiers, vise] = surGlace(e, 'A');
  for (const o of surGlace(e, 'B')) Object.assign(o, { x: 20, y: 10, vx: 0, vy: 0 });
  Object.assign(p, { x: -6, y: 0, cap: 0, vx: 0, vy: 0 });
  Object.assign(tiers, { x: 0, y: -0.9, cap: Math.PI / 2, vx: 0, vy: 0 });
  Object.assign(vise, { x: 6, y: 0, cap: Math.PI, vx: 0, vy: 0 });
  for (const s of surGlace(e, 'A')) if (![p, tiers, vise].includes(s)) Object.assign(s, { x: -20, y: -10, vx: 0, vy: 0 });
  const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: p.id });
  Object.assign(e.rondelle, { vx: BATON.passe, vy: 0, porteur: null, passeDe: p.id, passeVers: vise.id }); p.lachee = BATON.lachee;
  const im = Object.fromEntries(e.patineurs.map(q => [q.id, { x: 0, y: 0 }]));
  let prise = null;
  const sautille = SAUTILLE.part; SAUTILLE.part = 0;   // la scène juge le troisième, pas la lame du joueur visé (V39)
  for (let t = 0; t < 1.5 && !prise; t += DT) prise = avancer(e, im, DT).find(x => x.type === 'prise') || null;
  SAUTILLE.part = sautille;
  exiger('une passe visée à un coéquipier ne s\'arrête pas sur la lame d\'un troisième qui croise sa route', !!prise && prise.qui === vise.id, prise ? (prise.qui === vise.id ? 'le joueur visé la prend' : 'le troisième l\'a prise') : 'personne');
}
{
  // LA SORTIE DE ZONE : le défenseur derrière son filet, libre, attend que les siens se placent, puis passe à un avant.
  const e = enScene('sortie');
  const A = surGlace(e, 'A'), d = A.find(s => s.poste === 'D');
  Object.assign(d, { x: -(LIGNE_BUT + FILET.profond + 0.9), y: 0.4, cap: Math.PI / 2 });
  const lm = lame(d); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: d.id });
  let passe = null, prise = null;
  for (let t = 0; t < 4 && !prise; t += DT) for (const x of avancer(e, {}, DT)) { if (x.type === 'passe' && x.qui === d.id && !passe) passe = { ...x, t }; if (x.type === 'prise' && passe && !prise) prise = x; }
  const recu = prise && e.patineurs.find(s => s.id === prise.qui);
  exiger('la sortie de zone : le défenseur libre derrière son filet attend que les siens se placent', !!passe && passe.t >= SORTIE.attente - 0.05, passe ? `il passe après ${passe.t.toFixed(2)} s` : 'aucune passe');
  exiger('… puis passe à un avant, qui la reçoit', !!recu && recu.equipe === 'A' && recu.poste !== 'D', recu ? `${recu.poste} à (${recu.x.toFixed(1)}, ${recu.y.toFixed(1)})` : 'personne');
  // Pressé dans son coin, personne d'ouvert : il la dégage le long de la bande, vers son ailier même couvert.
  const e2 = enScene('degage');
  const A2 = surGlace(e2, 'A'), B2 = surGlace(e2, 'B'), d2 = A2.find(s => s.poste === 'D'), ail = ailierDe(e2, 'A').find(s => s.poste === 'AG');
  Object.assign(d2, { x: -(LIGNE_BUT - 1), y: -9, cap: Math.PI });
  const lm2 = lame(d2); Object.assign(e2.rondelle, { x: lm2.x, y: lm2.y, vx: 0, vy: 0, porteur: d2.id });
  Object.assign(B2[0], { x: d2.x - 1.3, y: -8.6, cap: 0 });
  Object.assign(ail, { x: -(BLEUE + 3), y: -11 }); Object.assign(B2[1], { x: -(BLEUE + 3.8), y: -10.6 });
  for (const s of A2) if (s !== d2 && s !== ail) Object.assign(s, { x: 5, y: s.y });
  const dec = decisionIA(e2, d2);
  // … droit sur lui, ou par la bande vers son reflet quand la ligne est barrée (la glace de 52 m, 16 déc. 2026).
  const reflet = miroirDeBande(d2.x, d2.y, ail, -(W / 2 - 0.04)), versReflet = Math.atan2(reflet.y - d2.y, reflet.x - d2.x);
  const versAilier = Math.atan2(ail.y - d2.y, ail.x - d2.x), angle = Math.atan2(dec.y, dec.x);
  exiger('… pressé dans son coin, personne d\'ouvert : il la dégage le long de la bande, vers son ailier couvert', !!dec.passe && (Math.abs(angle - versAilier) < 0.05 || Math.abs(angle - versReflet) < 0.05), `${dec.passe ? 'une passe' : 'pas de passe'}, ${angle.toFixed(2)} rad (l'ailier à ${versAilier.toFixed(2)})`);
}
{
  // LE LANCER AU FOND : la bleue bouchée par leurs deux défenseurs, personne des siens dedans : au fond, puis la course.
  // La scène juge la RÈGLE, pas le dé : `FOND.part` (le lancer au fond, une décision sur trois) est mis à 1 le temps de la
  // scène, sinon un autre générateur (V25 A2) la faisait réussir ou rater selon le tirage — une loterie, pas un test.
  const partAvant = FOND.part; FOND.part = 1;
  const e = enScene('fond', null, -18);
  const A = surGlace(e, 'A'), B = surGlace(e, 'B'), porteur = A.find(s => s.poste === 'C');
  Object.assign(porteur, { x: 2.5, y: -1, cap: 0, vx: 5 });
  const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 5, vy: 0, porteur: porteur.id });
  B.filter(s => s.poste === 'D').forEach((s, i) => Object.assign(s, { x: BLEUE + 0.5, y: i ? 4 : 1, cap: Math.PI }));
  for (const s of A) if (s !== porteur) Object.assign(s, { x: -1 - A.indexOf(s), y: s.y });
  let fond = null, profond = false, horsjeu = false;
  for (let t = 0; t < 3; t += DT) for (const x of avancer(e, {}, DT)) {
    if (x.type === 'tir' && x.qui === porteur.id && !fond) fond = x;
    if (fond && e.rondelle.x > LIGNE_BUT - 2) profond = true;
    if (x.type === 'horsjeu') horsjeu = true;
  }
  const chasseurs = A.filter(s => s.poste !== 'D' && s.x > BLEUE).length;
  exiger('le lancer au fond : la bleue bouchée, le porteur la lance dans le coin, pas au filet', !!fond && fond.fond && profond, fond ? `${Math.round(fond.v * 3.6)} km/h, ${profond ? 'au fond' : 'pas au fond'}` : 'aucun lancer');
  exiger('… et les siens courent après, sans hors-jeu', chasseurs >= 1 && !horsjeu, `${chasseurs} avant(s) dans la zone après 3 s${horsjeu ? ', hors-jeu' : ''}`);
  FOND.part = partAvant;
}
{
  // LE CYCLE : au coin, pressé, il la remonte le long de la bande au coéquipier qui l'attend en haut.
  const e = enScene('cycle', null, -18);
  const A = surGlace(e, 'A'), B = surGlace(e, 'B'), porteur = A.find(s => s.poste === 'AG'), haut = A.find(s => s.poste === 'C');
  Object.assign(porteur, { x: LIGNE_BUT - 2.8, y: -8.3, cap: 0 });
  const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
  Object.assign(B[0], { x: LIGNE_BUT - 0.6, y: -6.4, cap: Math.PI });
  Object.assign(haut, { x: LIGNE_BUT - 8, y: -9.5 });
  for (const s of A) if (s !== porteur && s !== haut) Object.assign(s, { x: BLEUE + 2.5, y: 4 + A.indexOf(s) });
  const dec = decisionIA(e, porteur);
  const lmP = lame(porteur), versHaut = Math.atan2(haut.y - lmP.y, haut.x - lmP.x), angle = Math.atan2(dec.y, dec.x);   // de la lame : c'est d'elle que l'IA pointe sa passe
  exiger('le cycle : au coin et pressé, il remonte la rondelle le long de la bande au coéquipier en haut', !!dec.passe && Math.abs(angle - versHaut) < 0.05, `${dec.passe ? 'une passe' : 'pas de passe'}, ${angle.toFixed(2)} rad (le coéquipier à ${versHaut.toFixed(2)})`);
}
{
  // L'ÉCRAN : le même tir, du même point, à la même vitesse ; un plot sur la ligne du gardien, à côté du chemin du tir.
  const taux = avecEcran => {
    const e = glaceVide('ecran');
    const plot = e.patineurs[1];
    let arrets = 0, buts = 0;
    for (let i = 0; i < 80; i++) {
      remise(e, 'but');
      const y0 = -3 + (i % 8) * 0.75, x0 = LIGNE_BUT - 10;
      const cible = { x: LIGNE_BUT, y: (i % 2 ? 1 : -1) * (GARDIEN.demi + 0.1 + 0.05 * (i % 5)) };   // hors de ce qu'il couvre sans bouger : il doit glisser, et le retard de l'écran se paie
      Object.assign(e.rondelle, { x: x0, y: y0, vx: 0, vy: 0, porteur: null });
      // le plot à 2 m devant le gardien, sur la ligne rondelle-gardien, décalé du côté opposé au tir (le tir passe à côté)
      const gx = LIGNE_BUT - GARDIEN.sortie, gdx = x0 - gx, gdy = y0, gd = Math.hypot(gdx, gdy), cote = cible.y > 0 ? 1 : -1;
      const px = gx + gdx / gd * 2 - gdy / gd * 0.62 * cote, py = gdy / gd * 2 + gdx / gd * 0.62 * cote;
      Object.assign(plot, avecEcran ? { x: px, y: py, cap: Math.atan2(gdx / gd * cote, -gdy / gd * cote), vx: 0, vy: 0, poste0: null } : { x: -(BOUT - 4.5), y: -10, poste0: null });
      jouer(e, {}, 0.5);
      const dx = cible.x - x0, dy = cible.y - y0, d = Math.hypot(dx, dy);
      Object.assign(e.rondelle, { x: x0, y: y0, vx: dx / d * 36, vy: dy / d * 36, dernier: { equipe: 'A', id: 'toi', t: e.t, x: x0, lance: true, tir: true } });   // un vrai tir (18 déc. 2026 : le gardien ne glisse que lentement sur un tir)
      let fini = false;
      for (let t = 0; t < 1.5 && !fini; t += DT) for (const x of avancer(e, {}, DT)) { if (x.type === 'but') { buts++; fini = true; } if (x.type === 'arret') { arrets++; fini = true; } if (x.type === 'bloc' || x.type === 'deviation') fini = true; }
    }
    return { arrets, buts, part: arrets / Math.max(1, arrets + buts) };
  };
  const sans = taux(false), avec = taux(true);
  exiger('l\'écran : le même tir, du même point, à la même vitesse, est arrêté plus souvent sans écran qu\'avec', sans.part > avec.part + 0.05,   /* 0,08 avant le 18 déc. 2026 : le gardien couvre 0,50 m au lieu de 0,58 (JP : deux à trois buts par club), l'écran lui coûte 5 arrêts sur 78 au lieu de 7 sur 72 */ `${(sans.part * 100).toFixed(0)} % d'arrêts sans écran (${sans.arrets} sur ${sans.arrets + sans.buts}), ${(avec.part * 100).toFixed(0)} % avec (${avec.arrets} sur ${avec.arrets + avec.buts}), le gardien ${Math.round(GARDIEN.ecran * 1000)} ms plus lent à voir`);
}
{
  // LA DÉVIATION : un tir qui frappe une lame devant le filet change de route.
  const route = avecBaton => {
    const e = glaceVide('devie');
    const plot = e.patineurs[1];
    e.gardien.x = LIGNE_BUT + 4; e.gardien.y = 10;
    // la lame du plot à 3 m du filet, juste sur le chemin du tir ; le corps à côté
    Object.assign(plot, avecBaton ? { x: LIGNE_BUT - 3, y: 1.0, cap: -Math.PI / 2, poste0: null } : { x: -(BOUT - 4.5), y: -10, poste0: null });
    Object.assign(e.rondelle, { x: LIGNE_BUT - 10, y: 0.05, vx: 28, vy: 0, z: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: 'toi', t: e.t, x: LIGNE_BUT - 10, lance: true, tir: true } });
    const ev = jouer(e, {}, 0.35);
    return { ang: Math.atan2(e.rondelle.vy, e.rondelle.vx), dev: ev.find(x => x.type === 'deviation') };
  };
  const droit = route(false), devie = route(true);
  exiger('la déviation : un tir qui frappe une lame devant le filet change de route', !!devie.dev && devie.dev.voulue === false && Math.abs(devie.ang - droit.ang) > 0.03, `${droit.ang.toFixed(3)} rad sans bâton, ${devie.ang.toFixed(3)} rad après la lame`);
}
{
  // LE COUP DE BÂTON DU DOIGT TENU (29 déc. 2026) : la rondelle prise au milieu de l'image du coup reste sur la lame, le lâcher ne tire pas ; le bouton Tir, lui, tire toujours
  const part = harpon => {
    const e = enScene('coup-tenu', 'A', 20), s = surGlace(e, 'A')[0];
    Object.assign(s, { x: 0, y: 3, cap: 0, harponRepos: 0.5 }); e.controles.A = s.id;
    const lm = lame(s); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: null, passeDe: null, passeVers: null });
    return [...jouer(e, { [s.id]: { x: 0, y: 0, tir: true, harpon } }, 0.05), ...jouer(e, { [s.id]: { x: 0, y: 0 } }, 0.05)].some(v => v.type === 'tir');
  };
  exiger('le poke check qui gagne la rondelle la garde : elle ne part pas en tir (le bouton Tir tenu tire encore au lâcher)', !part(true) && part(false), `${part(true) ? 'tir' : 'gardée'} au poke check, ${part(false) ? 'tir' : 'gardée'} au bouton`);
}
{
  // L'IA AU FILET : le porteur à la pointe, un avant va se placer devant le gardien, sur la ligne du tir.
  const e = enScene('au-filet', 'A', -18);
  for (const s of surGlace(e, 'A')) Object.assign(s, { x: 2 });
  const A = surGlace(e, 'A'), porteur = A.find(s => s.poste === 'D');
  Object.assign(porteur, { x: BLEUE + 2.5, y: 6, cap: 0 });
  const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
  e.controles.A = porteur.id;
  for (const s of surGlace(e, 'B')) Object.assign(s, { x: -18, y: s.y });
  jouer(e, { [porteur.id]: { x: 0, y: 0 } }, 3);
  const Gd = e.gardiens.find(g => g.equipe === 'B');
  // la même ligne que le moteur (`surLaLigne`) : `t` en mètres devant le gardien, l'écart à la ligne
  const ligne = s => { const { t, ecart } = surLaLigne(s.x, s.y, Gd.x, Gd.y, e.rondelle.x, e.rondelle.y); return { t: t * Math.hypot(e.rondelle.x - Gd.x, e.rondelle.y - Gd.y), ecart }; };
  const auFilet = A.filter(s => s !== porteur && s.poste !== 'D').map(s => ({ s, ...ligne(s) })).sort((p, q) => p.ecart - q.ecart)[0];
  exiger('l\'IA envoie un avant au filet, sur la ligne de la rondelle au gardien : l\'écran', auFilet.ecart < GARDIEN.ecranLarge + PATIN.rayon && auFilet.t > GARDIEN.ecranPres && auFilet.t < 3.5, `${auFilet.s.poste} à ${auFilet.t.toFixed(1)} m devant le gardien, ${auFilet.ecart.toFixed(2)} m de la ligne (le poste : ${ECRAN_D.distance} m)`);
}
{
  // LES MATCHS DE L'IA CONTRE L'IA, mesurés (GLACE_MATCHS, 30 par défaut depuis le 2 janv. 2027, JP sur carte : « Oui, avec plus d'essais », même exigence : à 10, l'enclave tombait de 0,18 à 0,20 au tirage ; à 6, la part du temps dans l'enclave flottait de ±0,04 d'une graine à l'autre, le 7 nov. ; 24 pour le rapport) : le hors-jeu, la passe, la
  // sortie de zone, l'enclave, les buts.
  const N = +(process.env.GLACE_MATCHS || 30);
  const S = { hj: 0, passes: 0, passesOk: 0, sortT: 0, sortOk: 0, oz: 0, ozFilet: 0, buts: 0, tirs: 0, fonds: 0, masques: 0, cycles: 0, trop: 0, revers: 0, volees: 0, punitions: 0, leves: 0, gants: 0, auBut: 0, ecarts: [], joue: 0, refuses: 0, obstrue: 0, contours: 0, rudesses: 0, doubles: 0, plonges: 0, blocs: 0, plongeons: 0, parBande: 0, snaps: 0, bottes: 0 };
  for (let g = 0; g < N; g++) {
    const e = nouveauMatch({ graine: `serie-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
    let passe = null, sortie = null, k = 0;
    while (!e.match.fini && k < 120 * 60 * 20) {
      k++;
      for (const v of avancer(e, {}, DT)) {
        if (v.type === 'horsjeu') S.hj++;
        if (v.type === 'tir') { if (v.fond) S.fonds++; else { S.tirs++; if (v.ecran) S.masques++; } }
        if (v.type === 'passe') {
          S.passes++;
          const s = e.patineurs.find(p => p.id === v.qui), r = v.vers && e.patineurs.find(p => p.id === v.vers), a = e.equipes[s.equipe].attaque;
          passe = s.equipe;
          // le cycle : du coin, le long de la bande, au coéquipier qui attend en haut
          if (r && s.x * a > LIGNE_BUT - 6 && Math.abs(s.y) > 4.5 && Math.sign(r.y) === Math.sign(s.y) && Math.abs(r.y) > 5 && r.x * a < s.x * a - 2.5 && r.x * a > BLEUE) S.cycles++;
        }
        if (v.type === 'tir' && !v.fond && v.revers) S.revers++;
        if (v.type === 'volee') S.volees++;
        if (v.type === 'punition') S.punitions++;
        if (v.type === 'leve') S.leves++;
        if (v.type === 'gants') S.gants++;
        if (v.type === 'jeuDuGardien') S.joue++;
        if (v.type === 'butRefuse') S.refuses++;
        if (v.type === 'tir' && v.contour) S.contours++;
        if (v.type === 'rudesse') S.rudesses++;
        if (v.type === 'plonge') S.plonges++;
        if (v.type === 'plongeon') S.plongeons++;
        if (v.type === 'passe' && v.bande) S.parBande++;
        if (v.type === 'tir' && v.snap) S.snaps++;
        if (v.type === 'botte') S.bottes++;
        if (v.type === 'bloc') S.blocs++;
        if (v.type === 'punition' && v.genre === 'double-échec') S.doubles++;
        if (v.type === 'obstrue') S.obstrue++;
        if (v.type === 'prise') {
          const s = e.patineurs.find(p => p.id === v.qui);
          if (passe) { if (s.equipe === passe) S.passesOk++; passe = null; }
          // une sortie : prise dans sa zone ; réussie si la rondelle en sort à elle et qu'elle la reprend dehors
          if (sortie && sortie.dehors) { if (s.equipe === sortie.eq) S.sortOk++; sortie = null; }
          else if (sortie && s.equipe !== sortie.eq) sortie = null;
          if (!sortie && e.rondelle.x * e.equipes[s.equipe].attaque < -BLEUE) { sortie = { eq: s.equipe, dehors: false }; S.sortT++; }
        }
        if (['horsjeu', 'degagement', 'gel', 'but', 'vitre', 'punition', 'periode'].includes(v.type) && sortie) { if (!sortie.dehors) S.sortT--; else if (v.type !== 'degagement') S.sortOk++; sortie = null; }
      }
      for (const eq of ['A', 'B']) if (surGlace(e, eq).length > MATCH.surglace + (e.gardiens.find(g => g.equipe === eq).retire ? 1 : 0)) S.trop++;
      if (!e.enJeu || e.mej || e.arret || e.match.ronde) continue;
      const R = e.rondelle;
      if (sortie && !sortie.dehors && R.x * e.equipes[sortie.eq].attaque > -BLEUE && R.dernier && R.dernier.equipe === sortie.eq) sortie.dehors = true;
      const porteur = R.porteur && e.patineurs.find(p => p.id === R.porteur);
      for (const eq of ['A', 'B']) {
        const a = e.equipes[eq].attaque;
        if (R.x * a > BLEUE && R.dernier && R.dernier.equipe === eq) {
          S.oz++;
          if (surGlace(e, eq).some(s => s !== porteur && s.x * a > LIGNE_BUT - 4.5 && s.x * a < LIGNE_BUT - 0.6 && Math.abs(s.y) < 2.5)) S.ozFilet++;
        }
      }
    }
    S.buts += e.match.pointage.A + e.match.pointage.B;
    // LE COMPTE DES TIRS (le lot 5) : pour chaque club, ses tirs au but = les arrêts du gardien d'en face + ses buts (hors tirs de barrage).
    for (const eq of ['A', 'B']) {
      const arrets = e.gardiens.find(x => x.equipe !== eq).arrets, buts = e.match.journal.filter(j => j.equipe === eq && !j.fusillade).length;
      S.auBut += e.match.tirs[eq];
      if (e.match.tirs[eq] !== arrets + buts) S.ecarts.push(`${g}${eq} : ${e.match.tirs[eq]} tirs, ${arrets} arrêts, ${buts} buts`);
    }
  }
  informer(`${N} matchs de l'IA contre l'IA (3 × 2 min)`, `${(S.buts / N).toFixed(1)} buts, ${(S.tirs / N).toFixed(0)} tirs (${(100 * S.masques / Math.max(1, S.tirs)).toFixed(0)} % masqués), ${(S.fonds / N).toFixed(0)} lancers au fond par match`);
  // Au plus deux (1,5 avant le 20 déc. 2026 : le gardien un peu moins large et qui pousse fait un peu plus de mêlées, 16 contre 13
// en dix matchs, dans le bruit) ; le défaut que la borne garde, c'était 4,3 à 5,9.
borne('le hors-jeu des mêlées : au plus deux par match de 6 min (4,3 à 5,9 avant)', S.hj / N, 0, 2, ' par match');
  borne('… et la passe réussit plus souvent (64 % au lot 2 ; JP, 16 déc. 2026, sur carte : *passe plus sûre*)', S.passesOk / Math.max(1, S.passes), 0.7, 0.94);   // 0,9 jusqu'au 18 déc. : l'ailier lancé offre une passe devant, 89,5 → 92,1 %
  // 0,17 depuis le 7 nov. 2026 (0,22 avant) : l'adversaire revient en zone neutre (`REPLI`, js/glace-ia.js), et une sortie qui y est reprise se compte ratée ; check_possession mesure ce que la défensive y gagne.
  borne('la sortie de zone réussie : la rondelle sortie et reprise dehors (13 à 15 % avant)', S.sortOk / Math.max(1, S.sortT), 0.17, 0.6);
  // La glace de 52 m (16 déc. 2026) : la zone fait 18,5 m au lieu de 14,8, on met plus de temps à gagner l'enclave (0,28 sur la glace courte, 0,256 mesuré).
  // 0,22 depuis le 17 déc. 2026 (0,28 sur la glace de 44,6 m, 0,24 sur celle de 52 m) : sans les chutes de course, on reste
  // plus longtemps en zone, donc plus souvent loin du filet (mesuré 0,235) ; à reprendre avec le placement.
  // 0,19 depuis le 19 déc. 2026 (le bas du lot 2) : la mise en échec chronométrée renverse moins les défenseurs devant le filet,
  // l'attaquant y est moins souvent seul (0,277 sur la #554, 0,282 après le point des échappées, 0,209 avec la mise en échec).
  // 0,17 depuis le 2 janv. 2027 (JP, sur carte : « Oui, publie et ajuste les tests ») : sur 60 matchs, main à 0,189 et la rondelle qui ne saute plus à 0,184, au hasard du tirage.
  borne('en zone offensive, un joueur dans l\'enclave (19 à 25 % du temps au lot 2)', S.ozFilet / Math.max(1, S.oz), 0.17, 0.8);
  borne('… et des buts, mais pas une pluie (5 par match au plus, environ)', S.buts / N, 2, 7, ' par match');
  // 0 à 1,5 depuis le 20 déc. 2026 (0,2 à 1,5 avant) : une punition est rare (0,5 par match sur 40 matchs, avec comme sans le temps
  // de lecture de l'IA), et 10 matchs en comptent 2 à 8 au tirage ; main y tombait pile à 0,2, la lecture y en voyait 0. Le haut
  // garde la pluie de punitions ; le rythme se mesure sur plus de matchs (GLACE_MATCHS=40), les règles sur des faits mis en scène.
  borne('les punitions, au rythme de la LNH : ≈ 0,6 par club et par 6 min de jeu, donc vers 0,6 à 0,9 par match (1,9 après le lot 4)', S.punitions / N, 0, 1.5, ' par match');
  exiger('les tirs au but se comptent comme la LNH : pour chaque club, tirs = arrêts du gardien adverse + buts (2 tirs pour 1 but et 0 arrêt avant le lot 5)', S.ecarts.length === 0, S.ecarts.length ? S.ecarts.slice(0, 3).join(' ; ') : `${2 * N} clubs, ${(S.auBut / N).toFixed(0)} tirs au but par match (${(S.tirs / N).toFixed(0)} tentés de la zone)`);
  informer('… le gardien joue la rondelle derrière son filet (le lot 5)', `${S.joue} fois en ${N} matchs`);
  informer('… le tir instantané', `${S.snaps} en ${N} matchs (${(100 * S.snaps / Math.max(1, S.tirs)).toFixed(0)} % des tirs)`);
  informer('… la passe par la bande, voulue', `${S.parBande} en ${N} matchs`);
  informer('… le plongeon du gardien', `${S.plongeons} en ${N} matchs`);
  informer('… se jeter devant un tir', `${S.plonges} plongeons, ${S.blocs} tirs bloqués en ${N} matchs`);
  informer('… le double-échec et la rudesse après le sifflet', `${S.doubles} et ${S.rudesses} en ${N} matchs`);
  informer('… la rondelle poussée du patin', `${S.bottes} en ${N} matchs`);
  informer('… le contournement du filet, la lame au poteau', `${S.contours} tirs en ${N} matchs`);
  borne("… l'IA ne fonce pas dans le gardien : les buts refusés pour obstruction restent rares (la LNH : un sur dix matchs, environ)", S.refuses / N, 0, 0.35, ` par match (${S.obstrue} contacts dans l'enclave en ${N} matchs)`);
  borne("… et l'IA soulève le bâton du porteur, collée à lui", S.leves / N, 5, 60, ' par match');
  informer('… les bagarres (des clubs inventés, des défenseurs de Robustesse 14 : rares)', `${S.gants} en ${N} matchs`);
  informer('… les gestes du lot 3', `${(100 * S.revers / Math.max(1, S.tirs)).toFixed(0)} % des tirs du revers, ${(S.volees / N).toFixed(0)} changements à la volée par match`);
  borne('le cycle vit : la rondelle remontée du coin le long de la bande (1,0 à 1,4 par match avant)', S.cycles / N, 1.5, 12, ' par match');
  exiger('… et jamais un patineur de trop sur la glace (le gardien remis revenait avec six)', S.trop === 0, `${S.trop} images`);
}

/* ---------- le lot 3 (2 nov. 2026) : le porteur a des gestes, et on choisit ses lignes ---------- */
/* Toi, la rondelle à la lame, immobile au milieu de la glace d'entraînement, le cap dit ; le plot loin. */
const tonPorteur = (graine, cap, main = 'G') => {
  const e = glaceVide(graine);
  const [toi, plot] = e.patineurs;
  toi.p = parametresDuPatineur({ main }); toi.lat = toi.p.main * BATON.cote;
  Object.assign(toi, { x: 0, y: 0, vx: 0, vy: 0, cap });
  const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: 'toi' });
  e.gardien.x = LIGNE_BUT + 4; e.gardien.y = 10;
  return { e, toi, plot };
};
/* Le plot, à (x, y), harponne la rondelle (son bâton pointé vers elle) ; `avant` : ce que toi fais d'abord. Réussi ? */
const harponDuPlot = (graine, cap, x, y, avant = null, regler = null) => {
  const { e, toi, plot } = tonPorteur(graine, cap);
  Object.assign(plot, { x, y, vx: 0, vy: 0, poste0: null });
  if (regler) regler(e, toi, plot);
  jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0 } }, 0.3);   // la lame se place
  if (avant) avancer(e, { toi: avant, plot: { x: 0, y: 0 } }, DT);
  plot.cap = Math.atan2(e.rondelle.y - plot.y, e.rondelle.x - plot.x);
  const protege = toi.protege, lat = toi.lat;
  const ev = [...avancer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0, tir: true } }, DT), ...jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0 } }, 0.3)];
  return { ok: ev.some(x => x.type === 'harpon' && x.qui === 'plot'), mordu: ev.some(x => x.type === 'mordu'), protege, lat, toi, plot, e };
};
{
  // PROTÉGER : le même harpon, du même mètre et demi, dans ton dos (ton corps entre lui et la rondelle) ou de face.
  const N = 60;
  let dos = 0, face = 0, protege = 0, cache = 0;
  for (let i = 0; i < N; i++) {
    const a = harponDuPlot(`protege-dos-${i}`, 0, -1.3, 0.3), b = harponDuPlot(`protege-face-${i}`, Math.PI, -1.3, 0.3);
    if (a.ok) dos++; if (b.ok) face++;
    if (a.protege) protege++;
    // la lame de l'autre côté du corps : la rondelle à l'opposé du plot, en travers du cap
    if (Math.sign(a.lat) === -Math.sign(0.3) && Math.abs(a.lat) > 0.9 * PROTEGE.cote) cache++;
  }
  exiger('protéger la rondelle : lent, un adversaire collé, le porteur passe sa lame de l\'autre côté de son corps, de lui-même', protege === N && cache === N, `${protege} fois sur ${N} il protège, la lame à ${PROTEGE.cote} m de l'autre côté`);
  exiger('… et le harpon qui doit passer par son corps réussit moins (le dos tourné au poursuivant) que de face', dos / N < 0.6 * face / N && face / N > 0.3, `${dos} harpons réussis sur ${N} dans son dos, ${face} sur ${N} de face (× ${PROTEGE.harpon})`);
}
{
  // LE PETIT HARPON (JP, 22 déc. 2026 : *harponnage automatique en une main, sans trop abuser* ; « Un petit harpon seul ») :
  // toi, sans toucher à un bouton, le porteur adverse qui passe devant toi, sa rondelle dans ton couloir de harpon, lancé à
  // 6 m/s en travers (il ne protège pas). Le même passage, ton bouton harpon pressé : le vrai coup.
  const N = 300;
  const passe = (graine, { bouton = false, feinte = false, dos = false } = {}) => {
    const e = glaceVide(graine), [toi, plot] = e.patineurs;
    Object.assign(toi, { x: 0, y: 0, vx: dos ? 7 : 0, vy: 0, cap: 0 });
    plot.p = parametresDuPatineur({}); plot.lat = plot.p.main * BATON.cote;
    Object.assign(plot, { x: 1.2, y: 0, cap: dos ? 0 : Math.PI / 2, vx: dos ? 6 : 0, vy: dos ? 0 : 6, poste0: null });
    const lm = lame(plot); plot.x += 1.2 - lm.x; plot.y -= lm.y;
    Object.assign(e.rondelle, { x: 1.2, y: 0, vx: plot.vx, vy: plot.vy, porteur: 'plot' });
    if (feinte) { plot.feinte = FEINTE.duree; plot.feinteCote = 1; }
    const v0 = Math.hypot(toi.vx, toi.vy);
    const ev = [...avancer(e, { toi: { x: dos ? 1 : 0, y: 0, tir: bouton } }, DT)];
    const v1 = Math.hypot(toi.vx, toi.vy), fige = toi.fige > 0, repos = toi.harponRepos, premier = ev.filter(x => x.type === 'harpon' && x.main === 1).length;
    ev.push(...jouer(e, { toi: { x: dos ? 1 : 0, y: 0 } }, 1.5));
    const petits = ev.filter(x => x.type === 'harpon' && x.main === 1 && x.qui === 'toi');
    return { petits, premier, ok: bouton ? ev.some(x => x.type === 'harpon' && !x.main && x.qui === 'toi') : petits.some(x => x.ok), ev, fige, v0, v1, repos, plot };
  };
  let petit = 0, bouton = 0, essais = 0, plusDUn = 0, figes = 0, ralenti = 0, repos = 0, avecBouton = 0, feintes = 0, feinteRate = 0, chutes = 0, fautes = 0;
  for (let i = 0; i < N; i++) {
    const a = passe(`petit-${i}`), b = passe(`petit-${i}`, { bouton: true }), c = passe(`petit-feinte-${i}`, { feinte: true }), d = passe(`petit-dos-${i}`, { dos: true });
    if (a.ok) petit++; if (b.ok) bouton++;
    if (a.petits.length) essais++; if (a.petits.length > 1) plusDUn++;
    if (a.fige) figes++; if (a.repos > 0) repos++;
    if (b.premier) avecBouton++;   // à l'image du bouton ; s'il a raté, le petit peut revenir ensuite (il ne prend pas son repos)
    if (c.petits.length) { feintes++; if (c.petits.every(x => !x.ok && x.mordu) && !c.fige) feinteRate++; }
    if (d.v1 < d.v0 - 0.5) ralenti++;
    if (d.plot.auSol > 0 || d.ev.some(x => x.type === 'punition' || x.type === 'tirpunition')) chutes++;
    if (a.ev.some(x => x.type === 'punition')) fautes++;
  }
  exiger('le petit harpon : sans bouton, le porteur adverse qui passe devant toi, ton bâton y va de lui-même, une fois aux deux secondes', essais === N && plusDUn === 0, `${essais} passages sur ${N} tentés, ${plusDUn} plus d'une fois en 1,5 s`);
  borne('… il prend la rondelle moins que le bouton : la part de ce que le bouton réussit sur le même passage', petit / Math.max(1, bouton), PETIT_HARPON.chance * 0.6, PETIT_HARPON.chance * 1.4, ` (${petit} contre ${bouton} sur ${N})`);
  exiger('… sans te figer, sans te ralentir, sans prendre le repos du bouton, et ton bouton passe devant lui', figes === 0 && ralenti === 0 && repos === 0 && avecBouton === 0, `${figes} figés, ${ralenti} ralentis, ${repos} reposes pris, ${avecBouton} petits harpons à l'image du bouton`);
  exiger('… jamais de faute : par-derrière, sur un porteur lancé, ni trébuchement ni punition', chutes === 0 && fautes === 0, `${chutes} chutes ou punitions sur ${N} par-derrière`);
  exiger('… et le porteur qui feinte le fait rater, sans te figer', feintes === N && feinteRate === N, `${feinteRate} ratés sur ${feintes} feintés`);
  // EN MATCH, il compte dans la ligne « Rondelles volées » du sommaire, et à part (`volsPetit`)
  {
    const e = nouveauMatch({ graine: 'petit-vol', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
    jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), B = surGlace(e, 'B');
    for (const q of [...A, ...B]) { q.x = -20; q.y = 10; q.vx = 0; q.vy = 0; }
    const moi = e.patineurs.find(q => q.id === e.controles.A), porteur = B[0];
    const v0 = { vols: e.match.vols.A, petit: (e.match.volsPetit || { A: 0 }).A };
    let reussis = 0, essais = 0;
    for (let i = 0; i < 300 && reussis < 3; i++) {
      Object.assign(porteur, { x: 1.2, y: -6, cap: Math.PI / 2, vx: 0, vy: 6, auSol: 0, lachee: 0 });
      porteur.lat = (porteur.p.main || -1) * BATON.cote;
      const lm = lame(porteur); porteur.x += 1.2 - lm.x; porteur.y += -6 - lm.y;
      Object.assign(e.rondelle, { x: 1.2, y: -6, z: 0, vx: 0, vy: 6, porteur: porteur.id, passeDe: null, passeVers: null });
      Object.assign(moi, { x: 0, y: -6, cap: 0, vx: 0, vy: 0, petitRepos: 0, harpon: 0, elan: 0, auSol: 0, fige: 0 });
      const ev = avancer(e, { [moi.id]: { x: 0, y: 0 } }, DT);
      for (const x of ev) if (x.type === 'harpon' && x.main === 1 && x.qui === moi.id) { essais++; if (x.ok) reussis++; }
    }
    const vols = e.match.vols.A - v0.vols, petits = e.match.volsPetit.A - v0.petit;
    exiger('… en match, ses rondelles volées comptent au sommaire, avec celles du bouton, et à part', reussis === 3 && vols === 3 && petits === 3, `${reussis} réussis en ${essais} essais ; au sommaire ${vols}, à part ${petits}`);
  }
  // L'IA n'en a pas : le plot, collé devant toi qui portes la rondelle, ne la prend jamais de lui-même
  let ia = 0;
  for (let i = 0; i < 40; i++) {
    const { e, plot } = tonPorteur(`petit-ia-${i}`, 0);
    Object.assign(plot, { x: 1.4, y: 0.2, cap: Math.PI, vx: 0, vy: 0, poste0: null });
    const ev = jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0 } }, 2);
    if (ev.some(x => x.type === 'harpon' && x.main)) ia++;
  }
  exiger('… seul le joueur que tient un humain en a un : l\'autre, même dans tes entrées, jamais', ia === 0, `${ia} sur 40`);
}
{
  // LE PORTEUR CHOISIT CE QUI VAUT LE PLUS, SELON SES COTES (`VALEUR`, js/glace-ia.js ; JP, 29 déc. 2026 : *l'ordinateur devrait toujours prendre
  // décision logique selon la situation, bonne ou mauvaise selon ses cotes off et def*) : de l'angle, un coéquipier seul devant le filet, il la donne ;
  // seul dans l'enclave, il lance. Le fort se trompe moins que le faible, dans les deux clubs.
  const choix = (eq, cote, seul) => {
    let bons = 0;
    for (let k = 0; k < 60; k++) {
      const e = enScene(`choix-${eq}-${k}`, null, 0), a = e.equipes[eq].attaque, les = surGlace(e, eq), autres = surGlace(e, eq === 'A' ? 'B' : 'A');
      const s = les.find(q => q.poste === 'AD'), m = les.find(q => q.poste === 'C');
      for (const q of les) Object.assign(q, { x: a * (BLEUE + 1), y: -9 + les.indexOf(q) * 0.5 });
      for (const q of autres) Object.assign(q, { x: a * (BLEUE - 3), y: 9 });
      Object.assign(autres[0], { x: a * (LIGNE_BUT - 6.5), y: 9 });
      s.p = { ...s.p, cotes: { ...s.p.cotes, tir: cote, jeu: cote } };
      Object.assign(s, seul ? { x: a * (LIGNE_BUT - 4.5), y: 1 } : { x: a * (LIGNE_BUT - 6), y: 6.5 }, { cap: a > 0 ? 0 : Math.PI, vx: 0, vy: 0, priseT: e.t - 1 });
      if (!seul) Object.assign(m, { x: a * (LIGNE_BUT - 4), y: -1 });
      const lm = lame(s); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: s.id });
      const c = decisionIA(e, s);
      if (seul ? c.tir : c.passe) bons++;
    }
    return bons;
  };
  const L = ['A', 'B'].map(eq => ({ passe: choix(eq, 19, false), faible: choix(eq, 4, false), tir: choix(eq, 19, true) }));
  exiger('l\'IA choisit ce qui vaut le plus, et le fort mieux que le faible, dans les deux clubs', L.every(l => l.passe >= 54 && l.tir >= 54 && l.faible < l.passe), L.map(l => `la passe au joueur seul : ${l.passe} sur 60 (cote 19), ${l.faible} (cote 4) ; seul, le tir : ${l.tir}`).join(' · '));
}
{
  // L'IA PROTÈGE DANS LE COIN : pressé, sans passe, elle tourne le dos au poursuivant et file lentement le long de la bande.
  const e = enScene('coin', null, -18);
  const A = surGlace(e, 'A'), B = surGlace(e, 'B'), porteur = A.find(s => s.poste === 'AD');
  Object.assign(porteur, { x: LIGNE_BUT - 2.5, y: 9, cap: 0, vx: 0, vy: 0 });
  const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
  Object.assign(B[0], { x: LIGNE_BUT - 4, y: 8, cap: 0, vx: 0, vy: 0 });
  for (const s of A) if (s !== porteur) Object.assign(s, { x: -2, y: -6 + A.indexOf(s) });
  const dec = decisionIA(e, porteur);
  const loin = (dec.x * (porteur.x - B[0].x) + dec.y * (porteur.y - B[0].y)) > 0;
  let protegees = 0, images = 0, v = 0;
  for (let t = 0; t < 0.5; t += DT) { avancer(e, { [B[0].id]: { x: 0, y: 0 } }, DT); images++; if (porteur.protege) protegees++; if (Math.hypot(porteur.x - B[0].x, porteur.y - B[0].y) < 3) v = Math.max(v, Math.hypot(porteur.vx, porteur.vy)); }
  exiger('l\'IA protège dans le coin : pressée, sans passe, elle file lentement, dos au poursuivant, la lame cachée', loin && Math.hypot(dec.x, dec.y) < 0.5 && e.rondelle.porteur === porteur.id && protegees >= images / 2 && v < PROTEGE.vitesse, `le bâton à ${Math.hypot(dec.x, dec.y).toFixed(2)}, ${loin ? 'loin de lui' : 'vers lui'}, au plus ${(v * 3.6).toFixed(0)} km/h pressée, elle protège ${protegees} images sur ${images}`);
}
{
  // LA FEINTE, CE QUE L'AUTRE FAIT DÉCIDE (17 déc. 2026) : le même harpon, de face, lancé pendant la feinte (Y) ou sans
  // elle, par un défenseur faible (Défense 6 sur 20) ou fort (18) : plus de dé, les deux mordent. Lancé après elle, il se joue.
  const N = 60;
  const defenseur = def => (e, toi, plot) => { plot.p = parametresDuPatineur({ defense: def }); };
  const essais = (nom, def, feinte = true) => {
    let ok = 0, mordus = 0, figes = 0;
    for (let i = 0; i < N; i++) {
      const r = harponDuPlot(`${nom}-${i}`, Math.PI, -1.4, 0.2, feinte ? { x: 0, y: 0, feinte: true } : null, defenseur(def));
      if (r.ok) ok++; if (r.mordu) mordus++;
      if (r.plot.fige > 0 || r.mordu) figes++;
    }
    return { ok, mordus, figes, passe: N - ok };
  };
  const faible = essais('feinte-faible', 6), fort = essais('feinte-forte', 18), sansF = essais('feinte-sans', 18, false);
  // Le défenseur qui attend : la feinte d'abord, finie, puis son harpon.
  let attend = 0, attendMordu = 0;
  for (let i = 0; i < N; i++) {
    const r = harponDuPlot(`feinte-attend-${i}`, Math.PI, -1.4, 0.2, null, (e, toi, plot) => { plot.p = parametresDuPatineur({ defense: 18 }); avancer(e, { toi: { x: 0, y: 0, feinte: true }, plot: { x: 0, y: 0 } }, DT); jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0 } }, FEINTE.duree + 0.1); Object.assign(toi, { x: 0, y: 0, vx: 0, vy: 0 }); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0 }); });
    if (r.ok) attend++; if (r.mordu) attendMordu++;
  }
  // Le harpon déjà en cours quand la feinte part (hors de portée de la rondelle, à moins de `FEINTE.pres` m) : il reste planté.
  let enCours = 0;
  { const { e, toi, plot } = tonPorteur('feinte-en-cours', Math.PI); Object.assign(plot, { x: 2.6, y: 0.2, cap: 0, vx: 0, vy: 0, poste0: null });
    avancer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0, tir: true } }, DT);
    avancer(e, { toi: { x: 0, y: 0, feinte: true }, plot: { x: 0, y: 0 } }, DT); enCours = plot.fige; void toi; }
  let ecart = 0;
  { const { e, toi } = tonPorteur('feinte-lame', 0); const lat0 = toi.lat; jouer(e, { toi: { x: 0, y: 0, feinte: true } }, 0.15); ecart = Math.abs(toi.lat - lat0); }
  // LE PAS DE CÔTÉ (16 déc. 2026) : à l'arrêt, la feinte déporte le porteur de `FEINTE.pas` m, la rondelle avec lui.
  { const { e, toi } = tonPorteur('feinte-pas', 0); const x0 = toi.x, y0 = toi.y; jouer(e, { toi: { x: 0, y: 0, feinte: true } }, DT); jouer(e, { toi: { x: 0, y: 0 } }, FEINTE.duree + 0.1);
    borne('la feinte déporte le porteur d\'un pas de côté, la rondelle avec lui', Math.hypot(toi.x - x0, toi.y - y0), 0.8 * FEINTE.pas, 1.2 * FEINTE.pas, ' m');
    exiger('… et il la porte encore', e.rondelle.porteur === toi.id, e.rondelle.porteur ? 'portée' : 'perdue'); }
  exiger('la feinte (Y) déporte la lame d\'un mètre, un instant', ecart > 0.8 * FEINTE.ecart && ecart <= FEINTE.ecart + 0.01, `${ecart.toFixed(2)} m en 0,15 s (${FEINTE.ecart} m, ${FEINTE.duree} s)`);
  exiger('… un harpon lancé pendant la feinte rate : un défenseur faible (Défense 6) mord toujours', faible.ok === 0 && faible.mordus === N, `la feinte passe ${faible.passe} fois sur ${N} (${faible.mordus} ont mordu)`);
  exiger('… un défenseur fort (Défense 18) mord tout autant : ce que l\'autre fait décide, plus de dé', fort.ok === 0 && fort.mordus === N && fort.figes === N, `la feinte passe ${fort.passe} fois sur ${N}, il reste planté ${fort.figes} fois (${FEINTE.fige} s)`);
  exiger('… le défenseur qui attend la fin de la feinte n\'est pas pris : son harpon se joue comme sans elle', attendMordu === 0 && attend > 0.6 * sansF.ok, `${attend} harpons réussis sur ${N} après la feinte, ${sansF.ok} sans feinte ; ${attendMordu} ont mordu`);
  exiger('… un harpon déjà en cours quand la feinte part : celui qui s\'est commis reste planté', enCours > 0, `planté ${enCours.toFixed(2)} s`);
  // La charge lancée pendant la feinte : le plot fonce sur toi, l'élan pressé, à 9 m/s.
  const charge = feinte => {
    const { e, toi, plot } = tonPorteur(`charge-${feinte}`, 0);
    plot.p = parametresDuPatineur({ defense: 18 });   // même un bon défenseur : lancée pendant la feinte, sa charge a mordu
    Object.assign(plot, { x: -1.9, y: 0, vx: 9, vy: 0, cap: 0, poste0: null });   // le contact juste après l'élan (à 3 m avant le 19 déc. 2026 : la charge se chronomètre, `ECHEC.vif`)
    if (feinte) avancer(e, { toi: { x: 0, y: 0, feinte: true } }, DT);
    const ev = jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 1, y: 0, echec: true } }, 0.6);
    return { tombe: toi.auSol > 0 || ev.some(x => x.type === 'echec' && x.fort && x.sur === toi.id), mordu: ev.some(x => x.type === 'mordu' && x.geste === 'echec'), fige: plot.fige };
  };
  const cs = charge(false), ca = charge(true);
  exiger('… une mise en échec lancée pendant la feinte ne le renverse pas (sans elle, il tombe)', cs.tombe && !ca.tombe && ca.mordu, `sans la feinte, ${cs.tombe ? 'il tombe' : 'il reste debout'} ; avec, ${ca.tombe ? 'il tombe' : 'il reste debout'}${ca.mordu ? ' (le chargeur a mordu)' : ''}`);
  // L'IA feinte parfois devant un défenseur seul.
  const e = enScene('feinte-ia', null, 18);
  const A = surGlace(e, 'A'), B = surGlace(e, 'B'), porteur = A.find(s => s.poste === 'C');
  Object.assign(porteur, { x: 4, y: 0, cap: 0, vx: 6, vy: 0 });
  const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 6, vy: 0, porteur: porteur.id });
  Object.assign(B[0], { x: 6.7, y: 0.3, cap: Math.PI });
  for (const s of A) if (s !== porteur) Object.assign(s, { x: -20, y: s.y });
  let n = 0;
  for (let k = 0; k < 60; k++) { porteur.memo = {}; if (decisionIA(e, porteur).feinte) n++; }
  exiger('… et l\'IA feinte parfois devant un défenseur seul', n > 0 && n < 30, `${n} décisions sur 60`);
}
{
  // LE STYLE D'UN VRAI CLUB (le lot 6), lu dans les joueurs de sa saison : trois clubs de dix patineurs et un gardien,
  // pareils sauf un trait — LAN lance 30 % de plus, FRA frappe 30 % de plus, TIE reçoit 15 % de tirs de moins (et lance un
  // peu plus), TRA reçoit 15 % de tirs de moins et lance 15 % de moins (la trappe, 20 déc. 2026).
  const saison = [];
  for (const [t, sh, ht, sa] of [['LAN', 130, 2, 2000], ['FRA', 100, 2.6, 2000], ['TIE', 110, 2, 1700], ['TRA', 85, 2, 1700], ['MOY', 100, 2, 2000], ['AUT', 100, 2, 2000]]) {
    for (let i = 0; i < 10; i++) saison.push({ t, p: i < 6 ? 'F' : 'D', gp: 60, sh, ht, pim: 30 });
    saison.push({ t, p: 'G', gp: 60, sa });
  }
  const sLan = styleDuClub('LAN', saison), sFra = styleDuClub('FRA', saison), sTie = styleDuClub('TIE', saison), sTra = styleDuClub('TRA', saison), sMoy = styleDuClub('MOY', saison);
  exiger('le style d\'un vrai club se lit dans ses vraies stats : qui lance (l\'échec avant), qui frappe, qui tient sa zone (la défensive, ou la trappe s\'il lance peu)', sLan.tir > 0.15 && sLan.strategie === 'echecAvant' && sFra.frappe > 0.15 && sFra.tir < 0 && sTie.contre < -0.07 && sTie.strategie === 'defensive' && sTra.strategie === 'trappe' && sMoy.mots.length === 0 && sMoy.strategie === 'equilibree',
    `LAN : tirs +${Math.round(sLan.tir * 100)} %, ${sLan.strategie} (${sLan.mots}) ; FRA : mises en échec +${Math.round(sFra.frappe * 100)} % (${sFra.mots}) ; TIE : tirs contre ${Math.round(sTie.contre * 100)} %, ${sTie.strategie} (${sTie.mots}) ; TRA : ${sTra.strategie} ; MOY : ${sMoy.strategie}`);
  // Le même porteur, à 11,2 m du filet, le couloir libre : le club qui lance tire, l'autre non.
  const tire = style => {
    const e = enScene('style-tir', null, -18);
    const porteur = surGlace(e, 'A').find(s => s.poste === 'C');
    e.equipes.A.style = style;
    Object.assign(porteur, { x: 8.5, y: 4, cap: 0, vx: 2, vy: 0 });
    const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 2, vy: 0, porteur: porteur.id });
    return !!decisionIA(e, porteur).tir;
  };
  exiger('… le porteur d\'un club qui lance tire de plus loin', tire(sLan) && !tire(sMoy), `à 11,2 m du filet : le club qui lance ${tire(sLan) ? 'tire' : 'ne tire pas'}, le club ordinaire ${tire(sMoy) ? 'tire' : 'ne tire pas'}`);
  // Le même chasseur, de face, à 2 m du porteur qui vient sur lui : le club qui frappe s'élance, l'autre non (à 3,2 m avant le 19 déc.
  // 2026 : la charge se chronomètre, `ECHEC.vif` ; le club qui frappe presse plus tôt dans la fenêtre).
  const charge = (style, k = '') => {
    const e = enScene(`style-charge${k}`, null, 18);
    const A = surGlace(e, 'A'), B = surGlace(e, 'B'), s = A.find(q => q.poste === 'C'), porteur = B.find(q => q.poste === 'C');
    e.equipes.A.style = style;
    for (const q of [...A, ...B]) Object.assign(q, { x: 15, y: 10 + [...A, ...B].indexOf(q) % 3, vx: 0, vy: 0 });
    Object.assign(porteur, { x: -5, y: 0, cap: Math.PI, vx: -4, vy: 0 });
    Object.assign(s, { x: -7, y: 0, cap: 0, vx: 3.5, vy: 0, elanRepos: 0 });
    const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: -4, vy: 0, porteur: porteur.id });
    return !!decisionIA(e, s).echec;
  };
  // la scène juge le style, pas l'erreur de l'IA (`ECHEC_IA`, V39) : elle presse au bon moment
  const erreur = { ...ECHEC_IA }; Object.assign(ECHEC_IA, { avance: 0, vitesse: 1 });
  const fra = charge(sFra), moy = charge(sMoy);
  Object.assign(ECHEC_IA, erreur);
  // … et l'IA se trompe comme un humain (V39, tranche 4 ; JP : *l'échec voulu renverse environ 20 %*) : le club ordinaire, à 2 m, s'élance parfois trop tôt
  let tot = 0; for (let k = 0; k < 40; k++) if (charge(sMoy, `-${k}`)) tot++;
  exiger('… l\'IA s\'élance parfois trop tôt, comme un humain (son erreur tirée une fois par élan)', tot > 0 && tot < 40, `${tot} fois sur 40 à 2 m`);
  exiger('… et le chasseur d\'un club qui frappe s\'élance de plus loin', fra && !moy, `à 2 m, de face : le club qui frappe ${charge(sFra) ? "s'élance" : "ne s'élance pas"}, le club ordinaire ${charge(sMoy) ? "s'élance" : "ne s'élance pas"}`);
}
{
  // L'AVANTAGE NUMÉRIQUE ET LE DÉSAVANTAGE (le lot 6 ; mesuré, l'avantage ne valait rien : le club à cinq marquait 0,9 fois
  // son rythme à forces égales, le club à quatre aussi). Un ailier du club `eq` au cachot, deux minutes.
  const aQuatre = (e, eq) => {
    const s = surGlace(e, eq).find(q => q.poste === 'AG');
    Object.assign(s, { surGlace: false, boxe: true, x: 3, y: -(W / 2 + 1.2), vx: 0, vy: 0 });
    e.match.penalites.push({ id: s.id, equipe: eq, genre: 'accrochage', reste: mineure(e.match), avantage: mineure(e.match) });
  };
  // Le porteur à la pointe, à 12,5 m du filet, un coéquipier devant le gardien, personne sur lui : en avantage, il lance à
  // travers l'écran ; à forces égales aussi, dès que le couloir s'ouvre (`POINTE` ; JP, 24 déc. 2026, sur carte : « Leur donner un vrai rôle… tirent
  // de la pointe » ; « non » jusque-là).
  const pointe = (avantage, ecran) => {
    let n = 0;
    for (let k = 0; k < 40; k++) {
      const e = enScene(`pointe-${k}`, null, 18);
      if (avantage) aQuatre(e, 'B');
      const A = surGlace(e, 'A'), porteur = A.find(q => q.poste === 'D'), devant = A.find(q => q.poste === 'C');
      for (const q of surGlace(e, 'B')) Object.assign(q, { x: 2 + surGlace(e, 'B').indexOf(q) * 2, y: -11 });
      Object.assign(porteur, { x: BLEUE + 0.5, y: 6, cap: -0.5, vx: 0, vy: 0 });
      if (ecran) Object.assign(devant, { x: LIGNE_BUT - 2, y: 0.5 });
      const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
      if (decisionIA(e, porteur).tir) n++;
    }
    return n;
  };
  const pp = pointe(true, true), ppSans = pointe(true, false), egal = pointe(false, true);
  exiger('le tir de la pointe : en avantage, à travers l\'écran seulement ; à forces égales, le couloir ouvert', pp > 5 && ppSans === 0 && egal > 5, `sur 40 décisions, à 12,5 m : ${pp} tirs en avantage avec l'écran, ${ppSans} sans écran, ${egal} à forces égales`);
  // Le porteur dans sa zone, deux adversaires devant : en désavantage, il la dégage au fond ; à forces égales, non.
  const degage = desavantage => {
    const e = enScene('degage', null, 18);
    if (desavantage) aQuatre(e, 'A');
    const A = surGlace(e, 'A'), porteur = A.find(q => q.poste === 'D');
    for (const q of A) if (q !== porteur) Object.assign(q, { x: -10, y: -8 + A.indexOf(q) * 4 });
    surGlace(e, 'B').forEach((q, i) => Object.assign(q, { x: -9 + i, y: 6 - i * 3 }));
    Object.assign(porteur, { x: -15, y: 3, cap: 0, vx: 0, vy: 0 });
    const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
    const d = decisionIA(e, porteur);
    return !!d.tir && d.x > 0.5;
  };
  exiger('… le désavantage : de sa zone, le porteur la dégage au fond', degage(true) && !degage(false), `en désavantage, ${degage(true) ? 'il la dégage' : 'il la garde'} ; à forces égales, ${degage(false) ? 'il la dégage' : 'il la garde'}`);
  // L'autre club la porte dans sa zone : à quatre, pas d'échec avant, on l'attend en deçà de notre bleue ; à cinq, on presse.
  const attend = desavantage => {
    const e = enScene('attend', null, 18);
    if (desavantage) aQuatre(e, 'A');
    const B = surGlace(e, 'B'), porteur = B.find(q => q.poste === 'D');
    Object.assign(porteur, { x: 15, y: 3, cap: Math.PI, vx: 0, vy: 0 });
    const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: porteur.id });
    jouer(e, { [porteur.id]: { x: 0, y: 0 } }, 3.5);
    return Math.max(...surGlace(e, 'A').map(q => q.x));
  };
  const xPK = attend(true), xEgal = attend(false);
  exiger('… et sans la rondelle, pas d\'échec avant : on attend en deçà de sa bleue', xPK < 0 && xEgal > BLEUE, `le plus avancé des siens après 3,5 s : à ${xPK.toFixed(1)} m à quatre, à ${xEgal.toFixed(1)} m à cinq (la bleue à ${BLEUE} m)`);
}
{
  // LE REVERS ET LA MAIN : le même tir du poignet, du même point, le même cap, le filet à 86° à sa gauche : un droitier le
  // lance du coup droit, un gaucher du revers.
  const salve = main => {
    const vit = [], ang = [];
    let revers = 0;
    for (let i = 0; i < 60; i++) {
      const { e, toi } = tonPorteur(`revers-${main}-${i}`, -1.5, main);
      Object.assign(toi, { x: LIGNE_BUT - 9, y: 0 });
      const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y });
      avancer(e, { toi: { x: 0, y: 0, tir: true } }, DT);
      const ev = avancer(e, { toi: { x: 0, y: 0, tir: false } }, DT);
      const t = ev.find(x => x.type === 'tir');
      if (!t) continue;
      if (t.revers) revers++;
      vit.push(Math.hypot(e.rondelle.vx, e.rondelle.vy)); ang.push(Math.atan2(e.rondelle.vy, e.rondelle.vx));
    }
    const m = a => a.reduce((x, y) => x + y, 0) / a.length;
    const ma = m(ang), sd = Math.sqrt(m(ang.map(a => (a - ma) ** 2)));
    return { v: m(vit), sd, revers, n: vit.length };
  };
  const droit = salve('D'), gauche = salve('G');
  exiger('la main du joueur : le filet sur sa gauche, un droitier tire du coup droit, un gaucher du revers', droit.revers === 0 && gauche.revers === gauche.n && gauche.n === 60, `${droit.revers} revers sur ${droit.n} pour le droitier, ${gauche.revers} sur ${gauche.n} pour le gaucher`);
  exiger('… et le tir du revers part moins fort et moins précis', gauche.v < droit.v * (REVERS.tir + 0.05) && gauche.sd > droit.sd * 1.3, `${(droit.v * 3.6).toFixed(0)} km/h du coup droit, ${(gauche.v * 3.6).toFixed(0)} du revers ; un écart de ${(droit.sd * 57.3).toFixed(1)}° contre ${(gauche.sd * 57.3).toFixed(1)}°`);
}
{
  // LA PASSE LAISSÉE : tu files à 7 m/s, un coéquipier te suit à 3 m ; A, le bâton tiré vers l'arrière.
  const laisse = suit => {
    const e = enScene(`laissee-${suit}`, 'A', 18);
    const A = surGlace(e, 'A'), porteur = A.find(s => s.poste === 'C'), suiveur = A.find(s => s.poste === 'AG');
    Object.assign(porteur, { x: -2, y: 0, cap: 0, vx: 7, vy: 0 });
    const lm = lame(porteur); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 7, vy: 0, porteur: porteur.id });
    Object.assign(suiveur, { x: -5, y: 0.4, cap: 0, vx: suit ? 7 : 0, vy: 0 });
    for (const s of A) if (s !== porteur && s !== suiveur) Object.assign(s, { x: -18, y: s.y });
    e.controles.A = porteur.id;
    const ev = [...avancer(e, { [porteur.id]: { x: -1, y: 0, passe: true } }, DT), ...jouer(e, { [porteur.id]: { x: 1, y: 0 } }, 1.5)];
    const p = ev.find(x => x.type === 'passe');
    const prise = ev.find(x => x.type === 'prise');
    return { p, prise, suiveur, porteur };
  };
  const a = laisse(true), b = laisse(false);
  exiger('la passe laissée : A, le bâton vers l\'arrière, la rondelle reste derrière toi au coéquipier qui suit, qui la prend', !!a.p && a.p.laissee && !!a.prise && a.prise.qui === a.suiveur.id, a.p ? `${a.p.laissee ? 'laissée' : 'une passe'}, prise par ${a.prise ? (a.prise.qui === a.suiveur.id ? 'celui qui suit' : a.prise.qui) : 'personne'}` : 'aucune passe');
  exiger('… personne ne te suit : c\'est une passe, pas une rondelle laissée', !!b.p && !b.p.laissee, b.p ? (b.p.laissee ? 'laissée' : 'une passe') : 'aucune passe');
}
{
  // CHOISIR SON TRIO : à l'arrêt de jeu, Y passe au trio suivant ; il saute sur la glace, même fatigué.
  const e = nouveauMatch({ graine: 'trio', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
  const E = e.equipes.A;
  for (const id of E.lignes.F[1]) e.patineurs.find(s => s.id === id).jambes = 40;
  const y = on => ({ [e.controles.A]: { x: 0, y: 0, ligne: on } });
  avancer(e, y(true), DT); avancer(e, y(false), DT);
  for (let t = 0; t < 2 && !e.mej; t += DT) avancer(e, {}, DT);
  const avants = () => surGlace(e, 'A').filter(s => s.poste !== 'D').map(s => s.id).sort().join(',');
  const deux = avants() === E.lignes.F[1].slice().sort().join(',');
  avancer(e, y(true), DT); avancer(e, y(false), DT);
  const trois = avants() === E.lignes.F[2].slice().sort().join(',') && e.mej && e.mej.reste > MEJ.chute - 0.1;
  exiger('choisir son trio : à l\'arrêt de jeu, Y, et le trio choisi est celui qui joue, même à 40 jambes', deux, `le trio 2 sur la glace : ${deux ? 'oui' : 'non'}`);
  exiger('… encore Y pendant la mise en jeu : le trio suivant saute sur la glace, la mise en jeu se replace', trois, `le trio 3 : ${trois ? 'oui' : 'non'}`);
}
{
  // UN TOUCHER, UN TRIO, MÊME TENU (22 déc. 2026) : l'écran adresse tes boutons à celui que tu tenais au début de l'image ; le
  // trio changé, le nouveau centre n'avait pas d'entrée au deuxième pas, et chaque image passait au trio suivant.
  const DEUX_PAS = 1 / 60;
  const ouvrir = () => {
    const e = nouveauMatch({ graine: 'un trio', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA }), ev = [];
    // une image comme js/sur-glace.js `entrees` : Y est le trio à l'arrêt et à la mise en jeu, sinon la feinte, le patin ou le changement
    const image = (y, plus = {}) => {
      const ctl = e.controles.A, R = e.rondelle, porte = R.porteur === ctl, arret = !!(e.arret || e.mej), s = e.patineurs.find(p => p.id === ctl);
      const pied = y && !porte && !arret && !!s && dansLesPatins(e, s);
      const l = avancer(e, ctl ? { [ctl]: { x: 0, y: 0, ligne: y && arret, feinte: y && porte && !arret, pied, changer: y && !porte && !arret && !pied, ...plus } } : {}, DEUX_PAS);
      ev.push(...l); return l;
    };
    for (let k = 0; k < 600 && !e.mej; k++) image(false);
    ev.length = 0;
    return { e, ev, image };
  };
  const trios = ev => ev.filter(v => v.type === 'trio').length;
  for (const [ms, n] of [[80, 5], [400, 24]]) {
    const { ev, image } = ouvrir();
    for (let k = 0; k < n; k++) image(true);
    const un = trios(ev);
    image(false); for (let k = 0; k < n; k++) image(true);
    exiger(`à la mise en jeu, Y tenu ${ms} ms : un seul trio ; relâché puis repesé, encore un`, un === 1 && trios(ev) === 2, `${un}, puis ${trios(ev) - un}`);
  }
  // tenu jusqu'en jeu : ni changement demandé, ni feinte, ni coup de patin, qu'importe où tombe la rondelle ; relâché puis repesé, il agit
  const { e, ev, image } = ouvrir();
  while (e.mej && ev.length < 999) image(true);
  const aMoi = v => (v.type === 'changement' && v.demande) || ((v.type === 'feinte' || v.type === 'botte') && v.qui.startsWith('A'));
  let gestes = 0, feintes = 0;
  for (let k = 0; k < 90 && !e.arret; k++) { gestes += image(true).filter(aMoi).length; feintes += surGlace(e, 'A').filter(s => s.feinte > 0).length; }
  exiger('Y tenu de la mise en jeu jusqu\'en jeu : un seul trio, puis rien', trios(ev) === 1 && !gestes && !feintes, `${trios(ev)} trio(s), ${gestes} geste(s), ${feintes} image(s) de feinte`);
  let k = 0; image(false); while (k++ < 600 && (e.arret || e.mej || e.rondelle.porteur === e.controles.A || dansLesPatins(e, e.patineurs.find(p => p.id === e.controles.A)))) image(false);
  const l = image(true);
  exiger('… relâché puis repesé en jeu, il change de joueur', l.some(v => v.type === 'changement' && v.demande), l.map(v => v.type).join(' ') || 'rien');
}
{
  // LE BOUTON DÉJÀ TENU NE FAIT RIEN (JP, 22 déc. 2026) : ton joueur change, le jeu s'arrête ou repart, il attend d'être relâché.
  const ouvrir = graine => {
    const e = nouveauMatch({ graine, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA }), ev = [];
    // une image comme js/sur-glace.js `entrees` : deux pas, tes boutons à celui que tu tiens au début, aucune entrée sans joueur
    const image = (b = {}, n = 1) => {
      const debut = ev.length;
      for (let k = 0; k < n; k++) {
        const ctl = e.controles.A, porte = e.rondelle.porteur === ctl, arret = !!(e.arret || e.mej), s = e.patineurs.find(p => p.id === ctl);
        const pied = !!b.y && !porte && !arret && !!s && dansLesPatins(e, s);
        ev.push(...avancer(e, ctl ? { [ctl]: { x: 0, y: 0, passe: !!b.passe, tir: !!b.tir, echec: !!b.echec && !porte, ligne: !!b.y && arret, feinte: !!b.y && porte, pied, changer: !!b.y && !porte && !arret && !pied } } : {}, 1 / 60));
      }
      return ev.slice(debut);
    };
    return { e, ev, image };
  };
  const compte = (l, type) => l.filter(v => v.type === type && (v.equipe === 'A' || String(v.qui || '').startsWith('A'))).length;
  const demandes = l => l.filter(v => v.type === 'changement' && v.demande).length;
  // la mise en jeu, la passe pesée juste avant la chute et encore tenue : perdue, puis gagnée
  const auPoint = (graine, mej) => {
    const o = ouvrir(graine); while (!o.e.mej) o.image();
    o.e.patineurs.find(s => s.id === o.e.mej.centres.A).p.mej = mej;
    while (o.e.mej.reste > 0.05) o.image();
    while (o.e.mej) o.image({ passe: true });
    return o;
  };
  {
    const { e, ev, image } = auPoint('tenu-perdue', -20), avant = ev.find(v => v.type === 'mej');
    image({ passe: true }, 24); const l = ev.slice(ev.indexOf(avant));   // dès le pas de la chute
    image(); const l2 = e.rondelle.porteur === e.controles.A ? null : image({ passe: true }, 2);
    exiger('la passe tenue quand la rondelle tombe, la mise en jeu perdue : tu gardes ton joueur ; relâchée puis repesée, elle en change', avant.equipe === 'B' && demandes(l) === 0 && !!l2 && demandes(l2) === 1, `${demandes(l)} changement(s) demandé(s), puis ${l2 ? demandes(l2) : 'la rondelle est à toi'}`);
  }
  {
    const { e, ev, image } = auPoint('tenu-gagnee', 20), avant = ev.find(v => v.type === 'mej');
    let k = 0; while (k++ < 90 && !(e.rondelle.porteur && e.rondelle.porteur === e.controles.A)) image({ passe: true });
    const aToi = e.rondelle.porteur === e.controles.A && !demandes(ev.slice(ev.indexOf(avant))); image(); const l = image({ passe: true }, 2);
    exiger('… gagnée : elle va au coéquipier, que tu joues ; relâchée puis repesée, il passe', avant.equipe === 'A' && aToi && compte(l, 'passe') === 1, `${avant.equipe}, à toi : ${aToi}, ${compte(l, 'passe')} passe(s)`);
  }
  // en jeu, loin de tout : le bouton tenu, puis ton joueur changé
  for (const [bouton, nom, geste] of [['echec', 'Échec', s => s.elan > 0], ['tir', 'Tir', s => s.harponT != null]]) {
    const { e, image } = ouvrir(`tenu-${bouton}`); while (!e.mej) image(); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), B = surGlace(e, 'B'), a = e.equipes.A.attaque;
    A.forEach((s, i) => Object.assign(s, { x: -a * (8 + 2 * i), y: -8 + 4 * i })); B.forEach((s, i) => Object.assign(s, { x: a * 20, y: -8 + 4 * i }));
    Object.assign(e.rondelle, { x: a * 21, y: -8, vx: 0, vy: 0, porteur: B[0].id }); e.controles.A = A[0].id;
    image(); image({ [bouton]: true }, 3); const premier = geste(A[0]);
    image({ [bouton]: true, y: true }); const neuf = e.patineurs.find(s => s.id === e.controles.A);
    let parti = false; for (let k = 0; k < 20; k++) { image({ [bouton]: true }); parti ||= geste(neuf); }
    image(); image({ [bouton]: true });
    exiger(`${nom} tenu quand ton joueur change : le nouveau ne part pas ; relâché puis repesé, il part`, premier && neuf !== A[0] && !parti && geste(neuf), `le premier ${premier ? 'parti' : 'non'}, le nouveau ${parti ? 'parti aussi' : 'non'}, repesé ${geste(neuf) ? 'parti' : 'non'}`);
  }
  // le même joueur, sans arrêt : le tir qui se charge part au relâchement
  {
    const { e, image } = ouvrir('tenu-charge'); while (!e.mej) image(); e.mej = null; e.enJeu = true;
    const A = surGlace(e, 'A'), a = e.equipes.A.attaque;
    surGlace(e, 'B').forEach((s, i) => Object.assign(s, { x: -a * 20, y: -8 + 4 * i })); Object.assign(A[0], { x: a * 15, y: 0, cap: a > 0 ? 0 : Math.PI });
    Object.assign(e.rondelle, { x: a * 16, y: 0, vx: 0, vy: 0, porteur: A[0].id }); e.controles.A = A[0].id;
    const l = image({ tir: true }, 18), charge = A[0].charge; const t = image().find(v => v.type === 'tir');
    exiger('… le même joueur garde son action : le tir qui se charge part au relâchement', !compte(l, 'tir') && charge > 0.2 && !!t && t.qui === A[0].id, `charge ${charge.toFixed(2)} s, ${t ? 'parti' : 'rien'}`);
  }
  // après le sifflet : ton joueur bouscule, puni ; Échec encore tenu, celui que tu reçois ne frappe pas
  const siffler = o => { while (!o.e.mej) o.image(); o.e.mej = null; o.e.enJeu = true; o.image(); o.e.rondelle.porteur = null; o.e.arret = { genre: 'gel', reste: 1.2, point: { x: POINT.x, y: POINT.y } }; };
  {
    const o = ouvrir('tenu-rudesse'), { e, image } = o; siffler(o); image();
    const s = e.patineurs.find(p => p.id === e.controles.A), q = surGlace(e, 'B')[0]; Object.assign(q, { x: s.x + 1, y: s.y, auSol: 0 });
    const l = image({ echec: true }), elans = []; const encore = () => { const toi = e.controles.A, x = image({ echec: true }); l.push(...x); elans.push(...x.filter(v => v.type === 'elan' && (v.qui === toi || v.qui === e.controles.A))); };
    while (e.arret || e.mej) encore(); for (let k = 0; k < 20; k++) encore();
    exiger('Échec tenu après le sifflet : une seule punition, et ton nouveau joueur ne s\'élance pas à la reprise', compte(l, 'punition') === 1 && !elans.length, `${compte(l, 'punition')} punition(s), ${elans.length} élan(s) de ton joueur`);
  }
  {
    const o = ouvrir('tenu-trio'), { e, image } = o; while (!e.mej) image(); e.mej = null; e.enJeu = true;
    image({ y: true }, 2); e.arret = { genre: 'gel', reste: 1.2, point: { x: POINT.x, y: POINT.y } };
    const l = image({ y: true }, 12); image(); const l2 = image({ y: true }, 3);
    exiger('Changer tenu au sifflet : aucun trio choisi ; relâché puis repesé, un seul', compte(l, 'trio') === 0 && compte(l2, 'trio') === 1, `${compte(l, 'trio')}, puis ${compte(l2, 'trio')}`);
  }
}
{
  // LE CHANGEMENT À LA VOLÉE : les trois avants de A à 45 jambes, un trio frais au banc, la rondelle à leur défenseur
  // au-delà du centre ; B se tient loin, immobile.
  const e = enScene('volee', null, 16);
  const A = surGlace(e, 'A'), E = e.equipes.A, d = A.find(s => s.poste === 'D');
  const fatigues = A.filter(s => s.poste !== 'D');
  for (const s of e.patineurs.filter(p => p.equipe === 'A')) s.jambes = 100;
  for (const s of fatigues) Object.assign(s, { jambes: 45, x: 6, y: -6 + fatigues.indexOf(s) * 6 });
  Object.assign(d, { x: 1, y: 0, cap: 0 });
  const lm = lame(d); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: d.id });
  const immobiles = { [d.id]: { x: 0, y: 0 } };
  for (const s of surGlace(e, 'B')) immobiles[s.id] = { x: 0, y: 0 };
  const porte = porteDuBanc('A');
  let plus = 0, entrees = [], sorties = 0;
  for (let t = 0; t < 8; t += DT) {
    for (const x of avancer(e, immobiles, DT)) if (x.type === 'volee' && x.equipe === 'A') { sorties++; const r = e.patineurs.find(s => s.id === x.entre); entrees.push(Math.hypot(r.x - porte.x, r.y - porte.y)); }
    plus = Math.max(plus, surGlace(e, 'A').length);
  }
  const frais = surGlace(e, 'A').filter(s => s.poste !== 'D');
  const uneLigne = E.lignes.F.some(l => frais.every(s => l.includes(s.id))) && !frais.some(s => fatigues.includes(s));
  exiger('le changement à la volée : la rondelle loin, les avants fatigués filent au banc et un trio frais saute sur la glace', sorties === 3 && uneLigne, `${sorties} changements, les avants : ${frais.map(s => s.nom).join(', ')}`);
  exiger('… par la porte du banc, pas téléportés : chacun entre à la porte', entrees.length === 3 && entrees.every(x => x < 0.1), `à ${entrees.map(x => x.toFixed(2)).join(', ')} m de la porte`);
  exiger('… jamais un patineur de trop sur la glace', plus <= 5, `au plus ${plus}`);
  exiger('… et au banc, les jambes du trio qui sort remontent', fatigues.every(s => !s.surGlace && s.jambes > 45 + JAMBES.repos), fatigues.map(s => Math.round(s.jambes)).join(', ') + ` jambes (le banc en rend ${JAMBES.repos} par seconde)`);
}
{
  // LE GARDIEN REMIS EN JEU attend qu'un patineur sorte par la porte : il revient alors, de la porte à son filet.
  const e = enScene('retour', null, 16);
  retirerGardien(e, 'A', true);
  const d = surGlace(e, 'A').find(s => s.poste === 'D');
  Object.assign(d, { x: 1, y: 0, cap: 0 });
  const lm = lame(d); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: d.id });
  const immobiles = { [d.id]: { x: 0, y: 0 } };
  for (const s of surGlace(e, 'B')) immobiles[s.id] = { x: 0, y: 0 };
  retirerGardien(e, 'A', false);
  const Gd = e.gardiens.find(g => g.equipe === 'A');
  let trop = false, revenu = null;
  for (let t = 0; t < 10 && !revenu; t += DT) {
    for (const x of avancer(e, immobiles, DT)) if (x.type === 'volee' && x.gardien) revenu = x;
    if (surGlace(e, 'A').length + (Gd.retire ? 0 : 1) > 6) trop = true;
  }
  jouer(e, immobiles, 6);   // la glace de 52 m : son filet est plus loin du banc
  exiger('le gardien remis en jeu : un patineur sort par la porte, et le gardien revient à son filet, jamais un de trop', !!revenu && !trop && !Gd.retire && surGlace(e, 'A').length === 5 && Math.abs(Gd.x) > LIGNE_BUT - 2, revenu ? `${surGlace(e, 'A').length} patineurs, le gardien à x ${Gd.x.toFixed(1)}` : 'il attend toujours');
}

/* ---------- le lot 4 (2 nov. 2026) : le jeu physique et les fautes ---------- */
/* Une glace de match où personne ne bouge : chacun reçoit un bâton au neutre (`immobiles`), sauf ceux qu'on joue. */
const immobilesDe = e => Object.fromEntries(e.patineurs.filter(s => s.surGlace).map(s => [s.id, { x: 0, y: 0 }]));
{
  // LEUR BLEUE FERMÉE (JP, 30 déc. 2026) : ce que la ligne dit, c'est ce que l'arbitre siffle.
  const e = enScene('bleue', 'A', 18), a = e.equipes.A.attaque, [p, m] = surGlace(e, 'A');
  const essai = (dedans, x = 5, tenu = p.id) => {
    e.controles.A = tenu; e.arret = null; e.match.horsJeuDiffere = null;
    for (const s of surGlace(e, 'A')) s.x = -a * 4;
    m.x = a * (BLEUE + dedans); m.y = 9; Object.assign(p, { x: a * x, y: 0, cap: a > 0 ? 0 : Math.PI, vx: a * 8, vy: 0 });
    const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, z: 0, vx: p.vx, vy: 0, porteur: p.id, passeDe: null, passeVers: null, dernier: { equipe: 'A', id: p.id, t: e.t, x: lm.x, lance: false } });
    return bleueFermee(e);
  };
  const ferme = essai(2), ouvert = essai(-1), chezNous = essai(2, -6), ordi = essai(2, 5, m.id);
  exiger('leur bleue est fermée quand tu portes la rondelle et qu\'un des tiens est dedans ; pas autrement', ferme === a && !ouvert && !chezNous && !ordi, `${ferme}, ${ouvert}, ${chezNous}, ${ordi}`);
  const siffle = d => { essai(d, BLEUE - 1.6); return jouer(e, { ...immobilesDe(e), [p.id]: { x: a, y: 0 } }, 0.5).some(x => x.type === 'horsjeu'); };
  exiger('… et y entrer fermée se siffle, ouverte non', siffle(2) && !siffle(-1));
}
{
  // SANS PERSONNE SUR LUI, IL RELANCE (`GARDIEN.relance`, JP, 30 déc. 2026) : le même tir à la mitaine, l'adversaire à 9 m ou à 2 m.
  const mitaine = pres => {
    const e = enScene('relance', null, 18), Gd = e.gardiens.find(g => g.equipe === 'B'), s = Gd.sens, n = { arrets: 0, gele: 0, aux: 0 }, im = immobilesDe(e), D = surGlace(e, 'B').find(q => q.poste === 'D');
    for (let i = 0; i < 80; i++) {
      Object.assign(e, { arret: null, enJeu: true, mej: null }); e.match.enAttente = null;
      surGlace(e, 'A').forEach((q, k) => Object.assign(q, { x: s * (LIGNE_BUT - (k ? 20 : pres)), y: k ? k * 2 - 6 : -2, vx: 0, vy: 0, auSol: 0 }));
      surGlace(e, 'B').forEach((q, k) => Object.assign(q, { x: q === D ? s * (LIGNE_BUT - 5) : 0, y: q === D ? 8 : k * 2 - 5, vx: 0, vy: 0, auSol: 0, lachee: 0 }));
      Object.assign(Gd, { x: s * (LIGNE_BUT - 1), y: 0, vx: 0, vy: 0, memoire: [], papillon: 0, plonge: 0, auSol: 0, tient: 0, trouPour: null, p: { ...Gd.p, main: -1 } });
      Object.assign(e.rondelle, { x: s * (LIGNE_BUT - 3), y: 0.5, z: 1.1, vz: G * 2 / 25 / 2, vx: s * 25, vy: 0, porteur: null, passeDe: null, passeVers: null, dernier: { equipe: 'A', id: surGlace(e, 'A')[0].id, t: e.t, x: 0, lance: true, tir: true } });
      const ev = jouer(e, im, 1.5);
      if (ev.some(x => x.type === 'arret')) n.arrets++;
      if (ev.some(x => x.gele || x.type === 'gel')) n.gele++; else if (ev.some(x => x.type === 'jeuDuGardien') && e.rondelle.porteur === D.id) n.aux++;
    }
    return n;
  };
  const seul = mitaine(9), presse = mitaine(2);
  exiger('personne à 3 m, la mitaine relance à son défenseur au lieu de geler ; pressé, il gèle', seul.arrets > 60 && !seul.gele && seul.aux > 0.4 * seul.arrets && presse.gele > 0.4 * presse.arrets, `seul : ${seul.gele} gels, ${seul.aux} relances prises sur ${seul.arrets} ; pressé : ${presse.gele} gels sur ${presse.arrets}`);
}
{
  // SOULEVER LE BÂTON : A porte la rondelle, lent, et la protège de B collé à lui ; B presse X. De côté, c'est le bâton
  // soulevé ; dans son dos, le harpon (qui doit passer par son corps).
  const essai = (graine, dx, dy) => {
    const e = enScene(graine, null, 18);
    const p = surGlace(e, 'A').find(s => s.poste === 'C'), b = surGlace(e, 'B').find(s => s.poste === 'D');
    Object.assign(p, { x: 0, y: 0, cap: 0, vx: 0, vy: 0 });
    const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: p.id });
    Object.assign(b, { x: dx, y: dy, vx: 0, vy: 0, cap: Math.atan2(-dy, -dx) });
    const im = immobilesDe(e);
    jouer(e, im, 0.3);   // la lame se cache de l'autre côté de son corps
    b.cap = Math.atan2(e.rondelle.y - b.y, e.rondelle.x - b.x);
    const leve = !!leveraitLeBaton(e, b), protege = p.protege;
    const ev = [...avancer(e, { ...im, [b.id]: { x: 0, y: 0, tir: true } }, DT), ...jouer(e, im, 0.5)];
    return { leve, protege, vole: e.rondelle.porteur === b.id, punition: ev.some(x => x.type === 'punition'), harpon: ev.some(x => x.type === 'harpon' && x.qui === b.id) };
  };
  const N = 60;
  let cote = 0, dos = 0, leves = 0, proteges = 0, punis = 0;
  for (let i = 0; i < N; i++) {
    const a = essai(`leve-${i}`, 0.2, -1.2), h = essai(`leve-dos-${i}`, -1.3, 0.3);
    if (a.vole) cote++; if (h.vole || h.harpon) dos++; if (a.leve && !h.leve) leves++; if (a.protege) proteges++; if (a.punition) punis++;
  }
  exiger('soulever le bâton : collé au porteur, de côté, X lui lève le bâton (dans son dos, c\'est le harpon)', leves === N && proteges === N, `${leves} fois sur ${N} (à ${dec1(LEVE.pres)} m de lui au plus), le porteur protégeant ${proteges} fois`);
  exiger('… contre un porteur qui protège, il vole la rondelle plus souvent que le harpon', cote > 2 * dos && cote >= N * 0.25, `${cote} rondelles volées sur ${N} de côté, ${dos} harpons réussis sur ${N} dans son dos`);
  exiger('… sans contact ni punition', punis === 0, `${punis} punition(s)`);
}
{
  // LES FAUTES DE BÂTON : un harpon raté sur le porteur, mis en scène des centaines de fois. Le porteur a le Jeu d'un 20 et le
  // harponneur la Défense d'un 10 : le harpon rate trois fois sur quatre (le plancher, comme un 1), à la portée et au dé d'avant (`HARPON_COTE`) ; chaque essai, un seul appui, et le dé dit la faute.
  const essais = (graine, N, place) => {
    const e = enScene(graine, null, 18), M = e.match;
    const p = surGlace(e, 'A').find(s => s.poste === 'C'), h = surGlace(e, 'B').find(s => s.poste === 'D');
    p.p = { ...p.p, passe: parametresDuPatineur({ jeu: 20 }).passe }; h.p = { ...h.p, defense: 10 / 20 };
    const im = immobilesDe(e);
    const n = { rates: 0, genres: {} };
    for (let i = 0; i < N; i++) {
      M.enAttente = null; M.penalites = []; e.arret = null; e.enJeu = true; e.mej = null;
      for (const s of [p, h]) Object.assign(s, { surGlace: true, boxe: false, auSol: 0, harponRepos: 0, harpon: 0, tenaitTir: false, lachee: 0, protege: false, feinte: 0, lat: s.p.main * BATON.cote, av: BATON.lame[0] });
      place(p, h);
      const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, z: 0, vx: p.vx, vy: p.vy, porteur: p.id, passeDe: null, passeVers: null });
      const ev = avancer(e, { ...im, [p.id]: { x: Math.cos(p.cap), y: Math.sin(p.cap) }, [h.id]: { x: Math.cos(h.cap), y: Math.sin(h.cap), tir: true } }, DT);
      if (!ev.some(x => x.type === 'harpon')) n.rates++;
      for (const x of ev) if (x.type === 'punition') n.genres[x.genre] = (n.genres[x.genre] || 0) + 1;
    }
    return n;
  };
  const taux = (n, g) => (n.genres[g] || 0) / Math.max(1, n.rates);
  // L'ACCROCHAGE : par-derrière, le porteur lancé à 8 m/s (à 3 m/s, il ne l'est pas).
  const derriere = v => (p, h) => { Object.assign(p, { x: 0, y: 0, cap: 0, vx: v, vy: 0 }); Object.assign(h, { x: -1.15, y: 0, cap: 0, vx: v, vy: 0 }); };
  const vite = essais('accroche', 400, derriere(8)), lent = essais('accroche-lent', 400, derriere(3));
  const attendu = FAUTES.accroche * (1 - HARPON.trebuche);
  exiger('l\'accrochage : un harpon raté par-derrière sur un porteur lancé, au dé', taux(vite, 'accrochage') > 0.6 * attendu && taux(vite, 'accrochage') < 1.5 * attendu && !lent.genres.accrochage, `${vite.genres.accrochage || 0} sur ${vite.rates} harpons ratés à 8 m/s (le dé : ${Math.round(attendu * 100)} %), ${lent.genres.accrochage || 0} à 3 m/s`);
  // LE BÂTON ÉLEVÉ : le même harpon par-derrière, le porteur lent qui protège : le harpon passe par son corps.
  exiger('le bâton élevé : un harpon raté à travers le corps du porteur, au dé', taux(lent, 'bâton élevé') > 0.6 * FAUTES.eleve * (1 - HARPON.trebuche) && taux(lent, 'bâton élevé') < 1.5 * FAUTES.eleve, `${lent.genres['bâton élevé'] || 0} sur ${lent.rates} (le dé : ${Math.round(FAUTES.eleve * 100)} %)`);
  // LE CINGLAGE : de face, en fonçant sur lui à 8 m/s, le porteur qui vient à 3 m/s ; arrêté, jamais.
  const face = v => (p, h) => { Object.assign(p, { x: 0, y: 0, cap: Math.PI, vx: -3, vy: 0 }); Object.assign(h, { x: -3.0, y: 0.25, cap: 0, vx: v, vy: 0 }); };
  const fonce = essais('cingle', 9000, face(8)), arrete = essais('cingle-arrete', 300, face(0));
  exiger('le cinglage : un harpon raté en fonçant sur le porteur, au dé', taux(fonce, 'cinglage') > 0.5 * FAUTES.cinglage && taux(fonce, 'cinglage') < 1.7 * FAUTES.cinglage && !arrete.genres.cinglage, `${fonce.genres.cinglage || 0} sur ${fonce.rates} en fonçant (le dé : ${dec1(FAUTES.cinglage * 100)} %), ${arrete.genres.cinglage || 0} arrêté`);
  // LE BATTU (`BATTU`, JP, 30 déc. 2026) : tu le passes de vitesse, il t'accroche au dé, le faible en Défense plus que le bon ; jamais quand l'ordinateur porte.
  const battus = (graine, N, defense, toi) => {
    const e = enScene(graine, null, 18), M = e.match, p = surGlace(e, 'A').find(s => s.poste === 'C'), h = surGlace(e, 'B').find(s => s.poste === 'D'), im = immobilesDe(e);
    e.humains = toi ? ['A'] : []; h.p = { ...h.p, defense: defense / 20 };
    let n = 0, garde = 0;
    for (let i = 0; i < N; i++) {
      M.enAttente = null; M.penalites = []; e.arret = null; e.enJeu = true; e.mej = null; e.controles.A = p.id;
      const a = e.equipes.A.attaque, cap = a > 0 ? 0 : Math.PI;
      for (const s of [p, h]) Object.assign(s, { surGlace: true, boxe: false, auSol: 0, elan: 0, harpon: 0, harponRepos: 9, lachee: 0, protege: false, feinte: 0, devantT: -9, lat: s.p.main * BATON.cote, av: BATON.lame[0] });
      for (const [k, s] of e.patineurs.filter(s => s.surGlace && s !== p && s !== h).entries()) Object.assign(s, { x: -a * 20, y: -8 + k * 2, vx: 0, vy: 0 });   // les autres au loin : un passant harponnait la rondelle dans la même image (2 janv. 2027)
      Object.assign(p, { x: -a * 1.5, y: 0, cap, vx: a * 9, vy: 0 }); Object.assign(h, { x: 0, y: 1.5, cap, vx: 0, vy: 0 });
      const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, z: 0, vx: p.vx, vy: 0, porteur: p.id, passeDe: null, passeVers: null });
      for (let k = 0; k < 20; k++) if (avancer(e, { ...im, [p.id]: { x: a, y: 0 }, [h.id]: { x: 0, y: 0 } }, DT).some(x => x.type === 'punition' && x.qui === h.id && x.genre === 'accrochage')) { n++; if (e.rondelle.porteur === p.id) garde++; break; }
    }
    return { taux: n / N, garde: garde / Math.max(1, n) };
  };
  const moyen = battus('battu', 1500, 10, true), faible = battus('battu-faible', 1500, 2, true), bon = battus('battu-bon', 1500, 20, true), ordi = battus('battu-ordi', 300, 2, false);
  exiger('le défenseur que tu bats t\'accroche, au dé', moyen.taux > 0.6 * BATTU.chance && moyen.taux < 1.5 * BATTU.chance && moyen.garde === 1, `${dec1(moyen.taux * 100)} % (le dé : ${Math.round(BATTU.chance * 100)} %), la rondelle gardée ${Math.round(moyen.garde * 100)} %`);
  exiger('… le faible en Défense plus que le bon, et jamais quand l\'ordinateur porte', faible.taux > 1.3 * bon.taux && !ordi.taux, `${dec1(faible.taux * 100)} % à 2, ${dec1(bon.taux * 100)} % à 20, ${ordi.taux} à l'ordinateur`);
}
{
  // LA BAGARRE : un gros coup (plus de BAGARRE.gros fois le seuil de chute) entre deux durs à cuire (Robustesse 18, trois
  // minutes de punition par match), toi qui martèles A huit fois par seconde ; ou deux joueurs ordinaires.
  const gros = (graine, dur, appuis, dos = false) => {
    const e = enScene(graine, 'A', 18);
    const victime = surGlace(e, 'A').find(s => s.poste === 'D'), frappeur = surGlace(e, 'B').find(s => s.poste === 'D');
    for (const s of [victime, frappeur]) s.p = { ...s.p, robuste: dur ? 0.9 : 0.5, pim: dur ? 3 : 0.5 };
    e.controles.A = victime.id;
    Object.assign(victime, { x: 0, y: W / 2 - 1.2, cap: dos ? 0 : Math.PI, vx: 0, vy: 0 });   // de face : par-derrière, c'est deux minutes de plus
    Object.assign(frappeur, { x: -1.3, y: W / 2 - 1.2, cap: 0, vx: 10, vy: 0, masse: 110 });
    // la victime porte la rondelle : la mise en échec est permise (sans elle, deux minutes de plus au frappeur)
    const lmV = lame(victime); Object.assign(e.rondelle, { x: lmV.x, y: lmV.y, vx: 0, vy: 0, porteur: victime.id });
    const im = immobilesDe(e);
    // une mise en échec voulue (le bouton d'élan) : sans lui, une collision de course ne renverse plus (V39)
    const ev = [...avancer(e, { ...im, [frappeur.id]: { x: 1, y: 0, echec: true } }, DT), ...jouer(e, { ...im, [frappeur.id]: { x: 1, y: 0 } }, 0.2)];
    const g = ev.find(x => x.type === 'gants');
    if (!g) return { g, ev, e, poids: Math.max(0, ...ev.filter(x => x.type === 'echec').map(x => x.poids || 0)) };
    let k = 0, dehors = 0;
    for (let t = 0; t < BAGARRE.duree + 0.5; t += DT, k++) { if (e.match.bagarre && !(victime.surGlace && frappeur.surGlace)) dehors++; ev.push(...avancer(e, { [victime.id]: { x: 0, y: 0, passe: appuis && k % 8 === 0 } }, DT)); }
    ev.push(...jouer(e, {}, MATCH.pauses.bagarre + 0.5));
    return { g, ev, e, dehors, victime, frappeur, fin: ev.find(x => x.type === 'bagarre') };
  };
  {   // le puni se bat aussi (24 déc. 2026) : déjà au cachot, il n'était pas sur la glace, et l'autre frappait dans le vide
    const dos = Array.from({ length: 12 }, (_, i) => gros(`bagarre-dos-${i}`, true, false, true)).filter(o => o.g && o.ev.some(x => x.type === 'punition'));
    exiger('… puni avant que les gants tombent, il est quand même sur la glace le temps du duel, puis au cachot', dos.length > 0 && dos.every(o => !o.dehors && !o.frappeur.surGlace), `${dos.length} bagarres d'un puni ; images à un seul : ${dos.map(o => o.dehors).join(', ')}`);
  }
  const a = gros('bagarre', true, true), b = gros('bagarre-sans', true, false);
  exiger('la bagarre : un gros coup entre deux durs à cuire, les gants tombent et le jeu s\'arrête', !!a.g && !!a.fin, a.g ? `${a.fin ? 'le duel est allé au bout' : 'le duel ne finit pas'}` : `pas de bagarre (le coup : ${a.poids} kg·m/s)`);
  if (a.fin && b.fin) {
    exiger('… le duel au bouton : toi qui martèles A la gagnes, sans le bouton tu la perds', a.fin.gagnant === 'A' && b.fin.gagnant === 'B', `en martelant, ${a.fin.gagnant || 'nulle'} ; sans, ${b.fin.gagnant || 'nulle'} (${JSON.stringify(a.e.match.bagarres[0].coups)} contre ${JSON.stringify(b.e.match.bagarres[0].coups)})`);
    const M = a.e.match;
    exiger('… cinq minutes chacun au cachot, et les deux clubs restent à cinq', M.pim.A === BAGARRE.minutes && M.pim.B === BAGARRE.minutes && a.victime.boxe && a.frappeur.boxe && droitSurGlace(a.e, 'A') === 5 && droitSurGlace(a.e, 'B') === 5 && surGlace(a.e, 'A').length === 5 && surGlace(a.e, 'B').length === 5, `${M.pim.A} et ${M.pim.B} minutes, ${surGlace(a.e, 'A').length} contre ${surGlace(a.e, 'B').length} à la mise en jeu`);
    // Les cinq minutes faites, ils rentrent au banc : leur club est déjà à cinq.
    a.e.mej = null; a.e.enJeu = true;
    for (const p of M.penalites) p.reste = 0.05;
    jouer(a.e, {}, 0.2);
    exiger('… et sortis du cachot, ils rentrent au banc : jamais un patineur de trop', !a.victime.boxe && !a.victime.surGlace && surGlace(a.e, 'A').length === 5 && surGlace(a.e, 'B').length === 5, `${surGlace(a.e, 'A').length} contre ${surGlace(a.e, 'B').length}`);
  }
  let ordinaires = 0, essais = 0;
  for (let i = 0; i < 30; i++) { const o = gros(`bagarre-ordinaire-${i}`, false, false); if (o.g) ordinaires++; if (o.ev.some(x => x.type === 'echec' && x.poids > CHUTE.seuil * BAGARRE.gros)) essais++; }
  exiger('… deux joueurs ordinaires (Robustesse 10) ne se battent jamais', ordinaires === 0 && essais === 30, `${ordinaires} bagarres en ${essais} gros coups`);
}

/* ---------- le lot 5 (2 nov. 2026) : la charge, le compte des tirs, la main des sprites, le gardien qui joue la rondelle, la célébration ---------- */
{
  // LA CHARGE PAR-DERRIÈRE, SEULEMENT SUR UN DOS DÉJÀ TOURNÉ (mesuré au lot 4 : 0,8 punition par match sur 1,9, chaque
  // fois un joueur chargé de face qui venait de passer et se détournait). Le même coup que la punition du lot 1 (plus
  // haut), mais la victime ne lui montrait pas le dos quand il s'est élancé : le coup porte, pas de punition.
  const e = enScene('detourne', null, -18);
  const A = surGlace(e, 'A'), B = surGlace(e, 'B');
  const victime = A[0], frappeur = B[0];
  for (const q of [...A, ...B]) Object.assign(q, { x: -20, y: 10, vx: 0, vy: 0 });
  Object.assign(B[1], { x: 15, y: 8, cap: 0 });
  Object.assign(e.rondelle, { x: 16.1, y: 8.3, vx: 0, vy: 0, porteur: B[1].id });
  Object.assign(victime, { x: 0, y: -6, cap: 0, vx: 0, vy: 0, touche: e.t });   // il vient de passer : pas d'obstruction
  Object.assign(frappeur, { x: -1.6, y: -6, cap: 0, vx: 9, vy: 0, elan: 0.35, elanDos: [] });   // juste avant le contact (`ECHEC.vif`)
  const ev = jouer(e, { [frappeur.id]: { x: 1, y: 0 }, [B[1].id]: { x: 0, y: 0 } }, 1.2);
  exiger('la charge par-derrière ne se siffle que sur un dos déjà tourné quand le frappeur s\'élance : celui qui se détourne pendant l\'élan ne la vaut pas', ev.some(x => x.type === 'echec' && x.qui === frappeur.id && x.fort) && !ev.some(x => x.type === 'punition'), ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
  informer('les dés des fautes de bâton (le lot 5 : 25, 3,5 et 10 % au lot 4)', `l'accrochage ${Math.round(FAUTES.accroche * 100)} %, le cinglage ${dec1(FAUTES.cinglage * 100)} %, le bâton élevé ${Math.round(FAUTES.eleve * 100)} %`);
}
{
  // LE COMPTE DES TIRS : un tir au but est un arrêt ou un but, comme la LNH le compte. A attaque vers les +x ; la rondelle
  // part de 8 m, lancée par un avant de A ; le gardien de B l'attend.
  const tir = (graine, y, vise, avant = () => {}) => {
    const e = enScene(graine, null, -18);
    const tireur = surGlace(e, 'A')[0], Gd = e.gardiens.find(g => g.equipe === 'B');
    const x0 = Gd.sens * (LIGNE_BUT - 8), d = Math.hypot(Gd.sens * LIGNE_BUT - x0, vise - y);
    Object.assign(tireur, { x: x0 - Gd.sens * 4, y, vx: 0, vy: 0 });   // loin derrière : sa lame ne la reprend pas
    Object.assign(e.rondelle, { x: x0, y, z: 0, vz: 0, vx: (Gd.sens * LIGNE_BUT - x0) / d * 25, vy: (vise - y) / d * 25, porteur: null, dernier: { equipe: 'A', id: tireur.id, t: e.t, x: x0, lance: true, tir: true } });
    avant(e, Gd);
    // le tir sur le poteau se juge au poteau : le rebond que le gardien arrête ensuite est un autre fait
    const ev = [];
    for (let t = 0; t < 1 && !ev.some(x => x.type === 'poteau'); t += DT) ev.push(...avancer(e, {}, DT));
    return { e, ev, M: e.match, Gd, tireur };
  };
  const auGardien = tir('sog-arret', 0, 0), aCote = tir('sog-cote', 0, FILET.large / 2 + 1.2), bloque = tir('sog-bloc', 0, 0, e => Object.assign(surGlace(e, 'B')[0], { x: e.rondelle.x + Math.sign(e.rondelle.vx) * 1.5, y: 0, vx: 0, vy: 0, cap: e.rondelle.vx > 0 ? 0 : Math.PI }));   // dos au tireur : le corps dans la ligne, la lame au-delà
  const dedans = tir('sog-but', 0, 0.6, (e, Gd) => Object.assign(Gd, { y: -FILET.large / 2 - 1.5, memoire: [] }));
  const poteau = tir('sog-poteau', FILET.large / 2 + 0.01, FILET.large / 2 + 0.01, (e, Gd) => Object.assign(Gd, { y: -FILET.large / 2 - 1.5, memoire: [] }));
  exiger('un tir arrêté est un tir au but, et un arrêt', auGardien.ev.some(x => x.type === 'arret') && auGardien.M.tirs.A === 1 && auGardien.Gd.arrets === 1 && auGardien.tireur.stats.tirs === 1, `${auGardien.M.tirs.A} tir, ${auGardien.Gd.arrets} arrêt`);
  exiger('… un but aussi', dedans.ev.some(x => x.type === 'but') && dedans.M.tirs.A === 1 && dedans.Gd.arrets === 0, `${dedans.M.tirs.A} tir, ${dedans.M.pointage.A} but`);
  exiger('… mais pas le tir à côté, sur le poteau ou bloqué : tenté, pas au but', aCote.M.tirs.A === 0 && poteau.M.tirs.A === 0 && bloque.M.tirs.A === 0 && bloque.M.blocs.B === 1 && poteau.ev.some(x => x.type === 'poteau'), `à côté ${aCote.M.tirs.A}, poteau ${poteau.M.tirs.A}, bloqué ${bloque.M.tirs.A} (${bloque.M.blocs.B} bloc)`);
}
{
  // LA MAIN DES SPRITES : la lame dessinée tombe où le moteur tient la rondelle (`lame`), du côté de la main — le gaucher
  // à sa gauche (PATINEURS), le droitier à sa droite (DROITIERS) ; au repos et à la foulée, dans les huit directions.
  // Le jeu dessine la glace à quatorze pixels par mètre, tassée en long par la plongée (cos 0,45).
  const deplier = l => l.replace(/\d+/g, n => '.'.repeat(+n));
  // Les vues opposées reprennent les dessins en miroir.
  const caseValide = ([x, y, pixels]) => {
    const lignes = pixels.split('|').map(deplier);
    return [x, y].every(n => Number.isInteger(n) && n >= 0 && n < 96)
      && lignes.length === 96 && lignes.every(l => l.length <= 96) && pixels.length > 500;
  };
  for (const [vues, poses] of [[5, ['repos', 'chute', 'releve', 'passe', 'echec', 'protege', 'harpon', 'fete']],
    [3, ['garde', 'papillon', 'mitaine', 'bloqueur']]]) {
    const dessins = poses.flatMap(p => Array.from(GESTES_GLACE[p] || []));
    exiger(`les gestes de Sur glace en ${vues} vues : cases distinctes de 96 pixels avec appui`,
      poses.every(p => GESTES_GLACE[p]?.length === vues) && dessins.every(d => d && caseValide(d))
        && new Set(dessins.map(d => d[2])).size === dessins.length, `${dessins.length} dessins`);
  }
  const lameDessinee = lignes => { let sx = 0, sy = 0, n = 0; lignes.map(deplier).forEach((l, y) => [...l].forEach((ch, x) => { if (ch === 'b') { sx += x; sy += y; n++; } })); return n >= 2 ? { x: sx / n - ANCRE[0], y: sy / n - ANCRE[1] } : null; };
  const HUIT = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];
  let ecartMax = 0, vus = 0, cotes = 0;
  const pire = [];
  for (const [main, planche] of [[-1, PATINEURS], [1, DROITIERS]]) for (const pose of ['repos', 'patin1', 'patin5', 'glisse']) HUIT.forEach((dir, k) => {
    const b = lameDessinee(planche[dir][pose]);
    if (!b) return;
    const cap = k * Math.PI / 4 + Math.PI / 2, s = { x: 0, y: 0, cap, av: BATON.lame[0], lat: main * BATON.cote };
    const l = lame(s), ex = l.y * 14, ey = -l.x * Math.cos(0.45) * 14;   // l'écran : y en travers, x en long
    const ecart = Math.hypot(b.x - ex, b.y - ey);
    vus++; if (ecart > ecartMax) ecartMax = ecart;
    // le côté : la lame dessinée est du même côté de l'axe du patineur que celle du moteur
    const ax = Math.cos(cap - Math.PI / 2), ay = Math.sin(cap - Math.PI / 2), cote = v => Math.sign(ax * v.y - ay * v.x);
    if (cote(b) === cote({ x: ex, y: ey })) cotes++; else pire.push(`${main > 0 ? 'droitier' : 'gaucher'} ${dir} ${pose}`);
  });
  exiger('les sprites tiennent le bâton de la bonne main : la lame dessinée est du côté de la lame du moteur', vus >= 40 && cotes === vus, `${cotes} sur ${vus} images où la lame se voit${pire.length ? ` ; à revoir : ${pire.slice(0, 4).join(', ')}` : ''}`);
  borne('… et à quelques pixels de la rondelle', ecartMax, 0, 4.5, ' pixels au plus');
  exiger('… le droitier a ses poses avec la rondelle, et protéger la sienne', ['repos', 'patin1', 'glisse', 'protege', 'charge', 'tir', 'passe'].every(p => DROITIERS.S[p]) && !!PATINEURS.S.protege, Object.keys(DROITIERS.S).length + ' poses');
}
{
  // LE GARDIEN JOUE LA RONDELLE. Une rondelle immobile derrière le filet de B, dans le trapèze ; les patineurs de A loin
  // (à 15 m de leur bleue), ceux de B près de la ligne rouge : il sort, la remet au défenseur ouvert, et revient.
  const derriere = (graine, y, bx, avant = () => {}) => {
    const e = enScene(graine, null, bx);
    const Gd = e.gardiens.find(g => g.equipe === 'B'), s = Gd.sens;
    Object.assign(e.rondelle, { x: s * (LIGNE_BUT + 1.6), y, vx: 0, vy: 0, z: 0, vz: 0, porteur: null, dernier: null });
    avant(e, Gd);
    // Où sa rondelle est allée : là où quelqu'un la prend après lui (ou à 3 s), pas où le jeu qui suit la laisse.
    const ev = []; let loin = -Infinity, ou = null;
    for (let t = 0; t < 3; t += DT) {
      const pas = avancer(e, {}, DT); ev.push(...pas); loin = Math.max(loin, Gd.x * s - LIGNE_BUT);
      if (!ou && pas.some(x => x.type === 'prise') && ev.some(x => x.type === 'jeuDuGardien')) ou = { x: e.rondelle.x, y: e.rondelle.y };
    }
    ou = ou || { x: e.rondelle.x, y: e.rondelle.y };
    ev.push(...jouer(e, {}, 3));
    return { e, ev, Gd, s, loin, ou, j: ev.find(x => x.type === 'jeuDuGardien') };
  };
  const r = derriere('g-remise', 1, 8), b = derriere('g-bande', -1.2, -12), dehors = derriere('g-dehors', GARDIEN.jouer.trapeze[1] + 0.8, 8);
  const D = r.j && r.e.patineurs.find(p => p.id === r.j.vers);
  exiger('le gardien sort jouer la rondelle lente derrière son filet, dans le trapèze : une remise à son défenseur', !!r.j && r.j.equipe === 'B' && !!D && D.poste === 'D' && r.loin > 0.5, r.j ? `vers ${D ? D.nom : r.j.vers}, sorti à ${dec1(r.loin)} m derrière sa ligne` : r.ev.map(x => x.type).join(' ') || 'rien');
  // Devant sa ligne et entre ses poteaux : 0,1 m suffit, il colle au poteau quand le jeu qui suit ramène la rondelle dans son coin (16 déc. 2026 : le porteur de l'IA garde la rondelle, `PATIENCE`).
  exiger('… puis il revient devant son filet', r.Gd.x * r.s < LIGNE_BUT - 0.1 && Math.abs(r.Gd.y) < FILET.large / 2, `à ${dec1(LIGNE_BUT - r.Gd.x * r.s)} m devant sa ligne`);
  exiger('… personne d\'ouvert, il la dégage le long de la bande, vers le haut de la glace', !!b.j && !b.j.vers && Math.abs(b.ou.y) > 5 && b.ou.x * b.s < LIGNE_BUT - 4, b.j ? `la rondelle prise à (${dec1(b.ou.x)}, ${dec1(b.ou.y)})` : 'il ne la joue pas');
  exiger('… hors du trapèze, il ne la joue pas', !dehors.j && dehors.loin < 0.3, `sorti à ${dec1(dehors.loin)} m`);
  // LE TRAPÈZE (la règle de 2005) : il l'a vue dedans (sa mémoire, 170 ms en retard), elle a glissé dehors : deux minutes,
  // purgées par un patineur de son club, le jeu arrêté sur-le-champ.
  const e = enScene('g-trapeze', null, 8);
  const Gd = e.gardiens.find(g => g.equipe === 'B'), s = Gd.sens, u = 1.6;
  const bord = GARDIEN.jouer.trapeze[0] + (GARDIEN.jouer.trapeze[1] - GARDIEN.jouer.trapeze[0]) * u / (L / 2 - LIGNE_BUT);
  Object.assign(e.rondelle, { x: s * (LIGNE_BUT + u), y: bord + 0.15, vx: 0, vy: 0, z: 0, vz: 0, porteur: null, dernier: null });
  Object.assign(Gd, { x: s * (LIGNE_BUT + u), y: bord - 0.55, vx: 0, vy: 0, memoire: Array(40).fill({ x: s * (LIGNE_BUT + u), y: bord - 0.3, vx: 0, vy: 0, libre: true }) });
  const ev = jouer(e, {}, 1);
  const p = ev.find(x => x.type === 'punition');
  exiger('le gardien qui joue la rondelle hors du trapèze : deux minutes, purgées par un patineur', !!p && p.gardien && p.equipe === 'B' && e.match.pim.B === 2 && !e.patineurs.find(q => q.id === p.qui).surGlace && droitSurGlace(e, 'B') === 4, p ? `${p.genre}, ${e.match.pim.B} min, ${droitSurGlace(e, 'B')} B à la mise en jeu` : ev.map(x => x.type).join(' ') || 'rien');
}
{
  // LA CÉLÉBRATION : un but de A ; le jeu arrêté, ses coéquipiers patinent au buteur et s'y serrent, ceux de B non.
  const e = enScene('fete', null, -18);
  const A = surGlace(e, 'A'), buteur = A[0], Gd = e.gardiens.find(g => g.equipe === 'B');
  A.forEach((q, i) => Object.assign(q, { x: Gd.sens * (LIGNE_BUT - 6 - 3 * i), y: i % 2 ? 7 : -7, vx: 0, vy: 0 }));
  Object.assign(buteur, { x: Gd.sens * (LIGNE_BUT - 5), y: 2, vx: 0, vy: 0 });
  Object.assign(Gd, { y: -FILET.large / 2 - 1.5, memoire: [] });
  Object.assign(e.rondelle, { x: Gd.sens * (LIGNE_BUT - 3), y: 0, z: 0, vz: 0, vx: Gd.sens * 20, vy: 0, porteur: null, dernier: { equipe: 'A', id: buteur.id, t: e.t, x: 0, lance: true, tir: true } });
  const loinDe = (eq, q) => surGlace(e, eq).filter(x => x !== q).map(x => Math.hypot(x.x - q.x, x.y - q.y));
  let but = false;
  for (let t = 0; t < 1 && !but; t += DT) but = avancer(e, {}, DT).some(x => x.type === 'but');
  const avant = loinDe('A', buteur), avantB = loinDe('B', buteur);
  jouer(e, {}, CELEBRATION.duree);
  const apres = loinDe('A', buteur), apresB = loinDe('B', buteur), moy = l => l.reduce((a, b) => a + b, 0) / l.length;
  exiger('la célébration : après un but, ses coéquipiers se regroupent sur le buteur, les autres non', but && !!e.arret && e.arret.genre === 'but' && moy(apres) < 2.6 && moy(avant) > 5 && Math.abs(moy(apresB) - moy(avantB)) < 2, `${dec1(moy(avant))} → ${dec1(moy(apres))} m du buteur (B : ${dec1(moy(avantB))} → ${dec1(moy(apresB))} m), ${dec1(CELEBRATION.duree)} s`);
  const ev = jouer(e, {}, MATCH.pauses.but);
  exiger('… puis la mise en jeu au centre', ev.some(x => x.type === 'remise' && x.point && x.point.x === 0), ev.map(x => x.type).join(' ') || 'rien');
}

{
  // L'OBSTRUCTION SUR LE GARDIEN ET LE BUT REFUSÉ (7 nov. 2026 ; JP : *l'obstruction sur le gardien*). Un attaquant de A
  // entre dans le gardien de B, dans son enclave ; `apres` s plus tard, un coéquipier marque dans ce filet.
  const obstruer = (graine, { v = 3, pousse = false, apres = 0.3, vientDeTirer = false, elan = false } = {}) => {
    const e = enScene(graine, null, -18);
    const Gd = e.gardiens.find(g => g.equipe === 'B'), sg = Gd.sens, A = surGlace(e, 'A'), fonceur = A[0], tireur = A[1];
    Object.assign(Gd, { x: sg * (LIGNE_BUT - 0.6), y: 0, vx: 0, vy: 0, memoire: [] });
    Object.assign(fonceur, { x: Gd.x - sg * 1.3, y: 0, vx: sg * v, vy: 0, cap: sg > 0 ? 0 : Math.PI });
    if (pousse) surGlace(e, 'B')[0].choc = { [fonceur.id]: e.t };   // un défenseur de B vient de le pousser
    if (vientDeTirer) fonceur.tirT = e.t;   // il vient de lancer : son erre le porte au filet
    if (elan) fonceur.elan = ECHEC.duree;   // une mise en échec lancée sur le gardien
    const ev = jouer(e, { [fonceur.id]: { x: sg, y: 0 } }, 0.35);
    ev.push(...jouer(e, { [fonceur.id]: { x: 0, y: 0 } }, apres));
    // le tir : le fonceur ressorti de l'enclave, le gardien de côté, la rondelle lancée au filet
    Object.assign(fonceur, { x: sg * (LIGNE_BUT - 5), y: -6, vx: 0, vy: 0 });
    Object.assign(Gd, { y: -FILET.large / 2 - 1.5, vx: 0, vy: 0, memoire: [] });
    Object.assign(e.rondelle, { x: sg * (LIGNE_BUT - 3), y: 0.3, z: 0, vz: 0, vx: sg * 20, vy: 0, porteur: null, dernier: { equipe: 'A', id: tireur.id, t: e.t, x: 0, lance: true, tir: true } });
    for (let t = 0; t < 1 && !ev.some(x => x.type === 'but' || x.type === 'butRefuse'); t += DT) ev.push(...avancer(e, {}, DT));
    return { e, ev, sg, fonceur, refuse: ev.find(x => x.type === 'butRefuse'), but: ev.some(x => x.type === 'but'), punition: ev.find(x => x.type === 'punition') };
  };
  const r = obstruer('obstruction');
  exiger("l'obstruction sur le gardien : un attaquant entre dans le gardien dans l'enclave, le but qui suit est refusé", !!r.refuse && !r.but && r.refuse.qui === r.fonceur.id && r.e.match.pointage.A === 0 && r.e.match.refuses.A === 1, r.refuse ? `refusé, ${r.e.match.pointage.A} but` : r.ev.filter(x => x.type !== 'prise').map(x => x.type).join(' ') || 'rien');
  exiger('… le sifflet, et le tir ne compte pas au but', !!r.e.arret && r.e.arret.genre === 'refuse' && r.e.match.tirs.A === 0, r.e.arret ? `${r.e.arret.genre}, ${r.e.match.tirs.A} tir` : 'le jeu continue');
  exiger("… la mise en jeu au point de la zone neutre, du côté de ce filet", !!r.e.arret && r.e.arret.point && Math.abs(r.e.arret.point.x - r.sg * POINT.neutre) < 0.01, r.e.arret && r.e.arret.point ? `(${r.e.arret.point.x.toFixed(2)}, ${r.e.arret.point.y.toFixed(2)})` : 'aucune');
  exiger('… un contact léger : pas de punition', !r.punition, r.punition ? r.punition.genre : 'aucune');
  const pousse = obstruer('obstruction-poussee', { pousse: true });
  exiger("… poussé dedans par un défenseur, il n'y est pour rien : le but compte", pousse.but && !pousse.refuse && pousse.e.match.pointage.A === 1, pousse.refuse ? 'refusé' : `${pousse.e.match.pointage.A} but`);
  const tard = obstruer('obstruction-tard', { apres: OBSTRUCTION.fenetre + 0.2 });
  exiger(`… le but marqué plus de ${dec1(OBSTRUCTION.fenetre)} s après le contact compte`, tard.but && !tard.refuse, tard.refuse ? 'refusé' : 'compté');
  const fort = obstruer('obstruction-forte', { v: 6.5 });
  exiger(`… entré à plus de ${Math.round(OBSTRUCTION.fort * 3.6)} km/h : deux minutes pour obstruction sur le gardien`, !!fort.punition && fort.punition.genre === 'obstruction sur le gardien' && fort.punition.qui === fort.fonceur.id, fort.punition ? fort.punition.genre : fort.ev.filter(x => x.type === 'obstrue').map(x => `contact à ${x.v} m/s`).join(' ') || 'aucun contact');
  // JP, 19 déc. 2026 : *Éviter pénalités sur gardien après tir, que ça pense qu'on veut le frapper*. Le contact voulu seulement.
  const erre = obstruer('obstruction-erre', { v: 6.5, vientDeTirer: true });
  exiger(`… mais le tireur sur son erre, moins de ${dec1(OBSTRUCTION.grace)} s après son tir, n'est pas puni (le but refusé suffit)`, !erre.punition && erre.ev.some(x => x.type === 'obstrue'), erre.punition ? erre.punition.genre : 'aucune punition');
  const charge = obstruer('obstruction-charge', { v: 3, elan: true });
  exiger('… une mise en échec lancée sur le gardien, même lente, est punie', !!charge.punition && charge.punition.genre === 'obstruction sur le gardien' && charge.punition.qui === charge.fonceur.id, charge.punition ? charge.punition.genre : 'aucune punition');
  // LA MISE EN ÉCHEC QUI LE VISE (21 déc. 2026, la règle de JP du 19 déc. : *une mise en échec lancée sur lui*) : punie même juste
  // après son tir (la grâce de l'erre ne vaut pas pour elle) ; celle qui visait un autre et dont l'erre le touche, le but refusé suffit.
  const chargeApres = obstruer('obstruction-charge-apres-tir', { v: 6.5, elan: true, vientDeTirer: true });
  exiger('… et juste après son tir aussi (la grâce de l\'erre ne vaut pas pour elle)', !!chargeApres.punition && chargeApres.punition.genre === 'obstruction sur le gardien' && chargeApres.punition.qui === chargeApres.fonceur.id, chargeApres.punition ? chargeApres.punition.genre : chargeApres.ev.filter(x => x.type === 'obstrue').map(x => `contact à ${x.v} m/s`).join(' ') || 'aucun contact');
  // LA CHARGE SUR UN AUTRE QUI FRÔLE LE GARDIEN : le défenseur de B a la rondelle à côté de son gardien ; l'attaquant de A
  // s'élance sur lui à 6,5 m/s et touche le gardien en passant. Le contact compte (le but refusé), la punition non.
  {
    const e = enScene('obstruction-sur-un-autre', null, -18);
    const Gd = e.gardiens.find(g => g.equipe === 'B'), sg = Gd.sens, fonceur = surGlace(e, 'A')[0], d = surGlace(e, 'B').find(q => q.poste === 'D');
    Object.assign(Gd, { x: sg * (LIGNE_BUT - 0.6), y: 0, vx: 0, vy: 0, memoire: [] });
    Object.assign(d, { x: Gd.x + sg * 0.3, y: 1.2, vx: 0, vy: 0, cap: sg > 0 ? Math.PI : 0, p: { ...d.p, equilibre: 5 } });   // à côté de son gardien, solide : il encaisse et garde la rondelle (pas de gel)
    Object.assign(e.rondelle, { x: d.x, y: d.y, z: 0, vx: 0, vy: 0, porteur: d.id });
    const ux = sg, uy = 0.1, u = Math.hypot(ux, uy);   // sur le défenseur ; son erre le porte dans le gardien
    Object.assign(fonceur, { x: Gd.x - sg * 2.2, y: 0.5, vx: 8 * ux / u, vy: 8 * uy / u, cap: Math.atan2(uy, ux), elan: ECHEC.duree });
    let vise = null;
    const ev = [];
    for (let t = 0; t < 0.6; t += DT) { const vx = fonceur.vx, vy = fonceur.vy, x = avancer(e, { [fonceur.id]: { x: ux / u, y: uy / u } }, DT); if (vise == null && x.some(y => y.type === 'obstrue')) vise = chargeVise(e, fonceur, Gd, vx, vy); ev.push(...x); }
    const frappe = ev.find(x => x.type === 'echec' && x.qui === fonceur.id && x.sur === d.id), touche = ev.find(x => x.type === 'obstrue' && x.qui === fonceur.id), pun = ev.find(x => x.type === 'punition' && x.qui === fonceur.id);
    exiger(`… la mise en échec sur le défenseur à côté du gardien, que son erre porte dans le gardien, ne punit pas (le contact compte : le but qui suivrait est refusé)`, !!frappe && !vise && !!touche && !pun && !!Gd.obstrue && Gd.obstrue.qui === fonceur.id, `${frappe ? 'le défenseur frappé' : 'le défenseur manqué'} ; elle vise ${vise ? 'le gardien' : 'le défenseur'} ; ${touche ? `contact à ${touche.v} m/s` : 'aucun contact'} ; ${pun ? pun.genre : 'pas de punition'}`);
  }
}

{
  // LE CONTOURNEMENT DU FILET (7 nov. 2026) : le centre de A sort de derrière le filet de B, vers l'axe, la lame à côté du
  // poteau (0,3 m devant la ligne, 0,4 m au-dehors) ; un tir du poignet, au bouton (toi) ou à l'IA.
  const contour = (graine, gardienY, humain) => {
    const e = enScene(graine, humain, -18);
    const Gd = e.gardiens.find(g => g.equipe === 'B'), sg = Gd.sens, p = surGlace(e, 'A').find(q => q.poste === 'C');
    Object.assign(p, { x: sg * (LIGNE_BUT + 0.2), y: -2.2, cap: Math.PI / 2, vx: 0, vy: 2.5, p: { ...p.p, tir: 1, precision: 0 } });   // la scène règle la règle, jamais le dé ni la cote : un lancer du milieu, la visée sans son écart
    const cible = { x: sg * (LIGNE_BUT - 0.3), y: -(FILET.large / 2 + 0.4) }, lm = lame(p);
    p.x += cible.x - lm.x; p.y += cible.y - lm.y;
    Object.assign(e.rondelle, { x: cible.x, y: cible.y, z: 0, vx: 0, vy: 2.5, vz: 0, porteur: p.id, dernier: { equipe: 'A', id: p.id, t: e.t, x: cible.x, lance: false } });
    Object.assign(Gd, { x: sg * (LIGNE_BUT - 0.4), y: gardienY, vx: 0, vy: 0, memoire: [] });
    if (humain) e.controles.A = p.id;
    const ev = humain ? jouer(e, { [p.id]: { x: 0, y: 1, tir: true } }, DT) : [];
    ev.push(...jouer(e, humain ? { [p.id]: { x: 0, y: 1, tir: false } } : {}, 1));
    const tir = ev.find(x => x.type === 'tir' && x.qui === p.id);
    return { tir, but: ev.some(x => x.type === 'but' && x.equipe === 'A'), arret: ev.some(x => x.type === 'arret' || x.type === 'poteau'), ev };
  };
  const ouvert = contour('contour', 0.75, 'A'), ferme = contour('contour-ferme', -0.6, 'A'), ia = contour('contour-ia', 0.75, null);
  exiger(`le contournement du filet : la lame à côté du poteau, le gardien à l'autre, le tir la glisse au ras du poteau`, !!ouvert.tir && ouvert.tir.contour && ouvert.but, ouvert.tir ? `${ouvert.tir.contour ? 'au poteau' : 'pas au contour'}, ${ouvert.but ? 'but' : 'pas de but'}` : ouvert.ev.map(x => x.type).join(' ') || 'pas de tir');
  exiger("… le gardien qui couvre ce poteau l'arrête", !!ferme.tir && ferme.tir.contour && !ferme.but, ferme.but ? 'but' : ferme.arret ? 'arrêt' : 'rien');
  exiger("… l'IA la glisse aussi, du même bouton", !!ia.tir && ia.tir.contour && ia.but, ia.tir ? `${ia.tir.contour ? 'au poteau' : 'pas au contour'}, ${ia.but ? 'but' : 'pas de but'}` : 'pas de tir');
}

{
  // LE DOUBLE-ÉCHEC (7 nov. 2026) : un avant de B charge de face le porteur de A, le bouton d'échec pendant le coup de
  // bâton (l'élan et le harpon en même temps) ; les mêmes scènes sans le bâton levé.
  const charge = (graine, deuxMains) => {
    const e = enScene(graine, null, 15);
    const A = surGlace(e, 'A'), B = surGlace(e, 'B'), victime = A.find(q => q.poste !== 'D'), frappeur = B.find(q => q.poste !== 'D');
    for (const q of [...A, ...B]) Object.assign(q, { x: -20, y: 10, vx: 0, vy: 0 });
    Object.assign(victime, { x: 0, y: -6, cap: 0, vx: 0, vy: 0 });
    const lm = lame(victime); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: victime.id });
    Object.assign(frappeur, { x: 1.7, y: -6, cap: Math.PI, vx: -9, vy: 0, elan: 0.35 });   // juste avant le contact (2,6 m avant le 19 déc. 2026, `ECHEC.vif`)
    if (deuxMains) frappeur.harponT = e.t;   // le coup de bâton vient de partir
    const ev = jouer(e, { [frappeur.id]: { x: -1, y: 0 }, [victime.id]: { x: 0, y: 0 } }, 0.4);
    const ch = ev.find(x => x.type === 'echec' && x.qui === frappeur.id);
    return { poids: ch ? ch.poids : 0, double: ev.some(x => x.type === 'punition' && x.genre === 'double-échec') };
  };
  const NC = 40, avec = Array.from({ length: NC }, (_, i) => charge(`double-${i}`, true)), sans = Array.from({ length: NC }, (_, i) => charge(`double-${i}`, false));
  const moy = l => l.reduce((a, b) => a + b, 0) / l.length;
  borne(`le double-échec : la charge donnée le bâton levé à deux mains se siffle ${Math.round(DOUBLE.siffle * 100)} fois sur 100`, avec.filter(r => r.double).length / NC, DOUBLE.siffle - 0.2, DOUBLE.siffle + 0.2, ` (${NC} charges)`);
  exiger('… la même charge sans le bâton levé : jamais', sans.every(r => !r.double), `${sans.filter(r => r.double).length} sur ${NC}`);
  borne(`… et le manche pèse : le coup ${dec1(DOUBLE.force)} fois plus lourd`, moy(avec.map(r => r.poids)) / Math.max(1, moy(sans.map(r => r.poids))), DOUBLE.force - 0.1, DOUBLE.force + 0.1, ' fois');
}
{
  // LA RUDESSE APRÈS LE SIFFLET : le jeu arrêté, ton joueur presse l'échec à 1 m d'un adversaire ; puis à 3 m.
  const bouscule = (graine, d) => {
    const e = enScene(graine, 'A', 15);
    const s = surGlace(e, 'A').find(q => q.poste !== 'D'), q = surGlace(e, 'B').find(o => o.poste !== 'D');
    Object.assign(s, { x: 10, y: 0, vx: 0, vy: 0 }); Object.assign(q, { x: 10 + d, y: 0, vx: 0, vy: 0 });
    e.controles.A = s.id;
    e.enJeu = false; e.arret = { genre: 'gel', reste: 1.2, point: { x: POINT.x, y: POINT.y } };
    const ev = jouer(e, { [s.id]: { x: 0, y: 0, echec: true } }, DT);
    const pn = ev.find(x => x.type === 'punition' && x.qui === s.id);
    ev.push(...jouer(e, {}, 1.4));
    return { e, s, pn, ev, recul: q.x - 10 };
  };
  const pres = bouscule('rudesse', 1), loin = bouscule('rudesse-loin', 3);
  exiger("la rudesse après le sifflet : le bouton d'échec près d'un adversaire le bouscule, deux minutes sur-le-champ", !!pres.pn && pres.pn.genre === 'rudesse' && !pres.e.patineurs.find(x => x.id === pres.s.id).surGlace && pres.e.match.pim.A === 2 && pres.recul > 1 + RUDESSE.recul - 0.05, pres.pn ? `${pres.pn.genre}, ${pres.e.match.pim.A} min, reculé de ${dec1(pres.recul - 1)} m` : pres.ev.map(x => x.type).join(' ') || 'rien');
  exiger('… la mise en jeu, son club à quatre', droitSurGlace(pres.e, 'A') === 4 && surGlace(pres.e, 'A').length === 4, `${surGlace(pres.e, 'A').length} de A sur la glace`);
  exiger(`… à plus de ${dec1(RUDESSE.portee)} m de tout adversaire, rien`, !loin.pn, loin.pn ? loin.pn.genre : 'rien');
}

{
  // SE JETER DEVANT UN TIR (7 nov. 2026) : un défenseur de B, à 0,7 m de côté de la ligne d'un tir bas de A ; debout, le
  // tir le frôle ; couché (LB et B), son corps le bloque ; un tir haut passe par-dessus.
  const jeter = (graine, couche, z) => {
    const e = enScene(graine, 'B', -18);
    const d = surGlace(e, 'B').find(q => q.poste === 'D'), tireur = surGlace(e, 'A')[0];
    Object.assign(d, { x: 11, y: 0.7, cap: Math.PI, vx: 0, vy: 0 });
    e.controles.B = d.id;
    const ev = jouer(e, { [d.id]: couche ? { x: 0, y: 0, recul: true, echec: true } : { x: 0, y: 0 } }, DT);
    Object.assign(e.rondelle, { x: 8, y: 0, z, vz: 0, vx: 25, vy: 0, porteur: null, dernier: { equipe: 'A', id: tireur.id, t: e.t, x: 8, lance: true, tir: true } });
    ev.push(...jouer(e, { [d.id]: { x: 0, y: 0 } }, 0.3));
    return { couche: ev.some(x => x.type === 'plonge' && x.qui === d.id), bloc: ev.some(x => x.type === 'bloc' && x.qui === d.id), auSol: d.auSol };
  };
  const debout = jeter('jeter-debout', false, 0.1), couche = jeter('jeter', true, 0.1), haut = jeter('jeter-haut', true, PLONGE.haut + 0.3);
  exiger('se jeter devant un tir : LB et B le couchent, et son corps bloque le tir bas qui le frôlait debout', couche.couche && couche.bloc && !debout.bloc, `debout : ${debout.bloc ? 'bloqué' : 'passé'} ; couché : ${couche.bloc ? 'bloqué' : 'passé'}`);
  exiger(`… un tir plus haut que ${Math.round(PLONGE.haut * 100)} cm passe par-dessus`, haut.couche && !haut.bloc, haut.bloc ? 'bloqué' : 'passé');
  exiger('… et il reste au sol : le prix du geste', couche.auSol > 0.4, `encore ${dec1(couche.auSol)} s au sol`);
  // L'IA : le porteur de A charge son lancer dans la moitié de B ; un défenseur de B est sur la ligne, à 3 m de lui.
  const e = enScene('jeter-ia', null, 15);
  const p = surGlace(e, 'A')[0], d = surGlace(e, 'B').find(q => q.poste === 'D');
  Object.assign(p, { x: 8, y: 0, cap: 0, vx: 0, vy: 0, charge: 0.3 });
  const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: p.id });
  Object.assign(d, { x: 11, y: 0.2, cap: Math.PI, vx: 0, vy: 0 });
  const ev = jouer(e, { [p.id]: { x: 1, y: 0, tir: true } }, 0.15);
  exiger("… l'IA se jette devant le lancer qu'elle voit se charger, du même bouton", ev.some(x => x.type === 'plonge' && x.qui === d.id), ev.filter(x => x.type === 'plonge').length + ' plongeon(s)');
}

{
  // LE PLONGEON DÉSESPÉRÉ DU GARDIEN (7 nov. 2026) : le gardien de B décalé de 0,3 m, un tir bas de 7 m à 30 m/s (7 m ; 6 avant que le gardien réagisse à 0,21 s) vers le
  // coin d'en face ; les mêmes tirs, le plongeon retiré (`PLONGEON.portee` à 0, la scène seulement) ; un tir hors d'atteinte.
  const tirAuCoin = (graine, yBut, y0 = 0.3) => {
    const e = enScene(graine, null, -18);
    const Gd = e.gardiens.find(g => g.equipe === 'B'), sg = Gd.sens, tireur = surGlace(e, 'A')[0];
    Object.assign(Gd, { x: sg * (LIGNE_BUT - 0.4), y: -0.3 * KF, vx: 0, vy: 0, memoire: [] });
    const x0 = sg * (LIGNE_BUT - 7), dx = sg * LIGNE_BUT - x0, dy = yBut - y0, d = Math.hypot(dx, dy);
    Object.assign(e.rondelle, { x: x0, y: y0, z: 0.1, vz: 0, vx: dx / d * 30, vy: dy / d * 30, porteur: null, dernier: { equipe: 'A', id: tireur.id, t: e.t, x: x0, lance: true, tir: true } });
    const ev = [];
    let yCouche = null, bouge = 0;
    for (let t = 0; t < 1; t += DT) {
      ev.push(...avancer(e, {}, DT));
      if (Gd.auSol > 0.1) { if (yCouche == null) yCouche = Gd.y; bouge = Math.max(bouge, Math.abs(Gd.y - yCouche)); }
    }
    return { plonge: ev.some(x => x.type === 'plongeon' && x.equipe === 'B'), but: ev.some(x => x.type === 'but'), gele: ev.some(x => (x.type === 'arret' && x.gele) || x.type === 'gel'), couche: yCouche != null, bouge };
  };
  const NP = 40, ys = i => (0.62 + 0.2 * (i % 5) / 4) * KF;
  const avec = Array.from({ length: NP }, (_, i) => tirAuCoin(`plongeon-${i}`, ys(i)));
  const portee = PLONGEON.portee; PLONGEON.portee = 0;
  const sans = Array.from({ length: NP }, (_, i) => tirAuCoin(`plongeon-${i}`, ys(i)));
  PLONGEON.portee = portee;
  const arrets = l => l.filter(r => !r.but).length;
  exiger('le plongeon du gardien : le tir au coin d\'en face, hors de sa glisse, le fait plonger', avec.filter(r => r.plonge).length >= NP * 0.8, `${avec.filter(r => r.plonge).length} plongeons sur ${NP}`);
  exiger(`… il en arrête, pas tous (tendu, il en laisse passer ${Math.round(PLONGEON.trou * 100)} %) ; sans le plongeon, moins`, arrets(avec) > arrets(sans) + 3 && arrets(avec) < NP, `${arrets(avec)} arrêts sur ${NP} avec le plongeon, ${arrets(sans)} sans`);
  // Parmi les plongeons où le jeu continue (18 déc. 2026 : avant, parmi tous les tirs, 0,6 au moins) : le but ou le gel arrête le jeu, et lui avec.
  const continue_ = avec.filter(r => r.plonge && !r.but && !r.gele), couches = avec.filter(r => r.couche);
  exiger(`… puis il reste couché ${dec1(PLONGEON.sol)} s, glissant sur son élan sans se replacer`, couches.length >= continue_.length * 0.8 && couches.length >= 5 && couches.every(r => r.bouge < PLONGEON.elan / PLONGEON.frein + 0.05), `${couches.length} couchés, il glisse de ${dec1(Math.max(0, ...couches.map(r => r.bouge)))} m au plus`);
  const centre = tirAuCoin('plongeon-centre', -0.3 * KF, -0.3 * KF);
  exiger('… un tir droit sur lui : pas de plongeon', !centre.plonge, centre.plonge ? 'il plonge' : 'il reste debout');
}

{
  // LA PASSE PAR LA BANDE, VOULUE (7 nov. 2026) : ton passeur à 4 m de la bande, un coéquipier 9 m plus loin sur la même
  // ligne, un adversaire entre les deux ; le bâton vers la bande, là où la rondelle rebondie le trouvera.
  const parLaBande = (graine, versLaBande) => {
    const e = enScene(graine, 'A', -18);
    const A = surGlace(e, 'A'), p = A.find(q => q.poste === 'C'), m = A.find(q => q.poste === 'AG'), o = surGlace(e, 'B').find(q => q.poste !== 'D');
    const yb = W / 2 - 4;
    Object.assign(p, { x: -4, y: yb, cap: 0, vx: 0, vy: 0 }); Object.assign(m, { x: 5, y: yb, cap: Math.PI, vx: 0, vy: 0 }); Object.assign(o, { x: 0.5, y: yb, vx: 0, vy: 0 });
    const lm = lame(p); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: p.id });
    e.controles.A = p.id;
    const P = miroirDeBande(lm.x, lm.y, m, W / 2 - RONDELLE.rayon), cible = versLaBande ? P : m;
    const dx = cible.x - lm.x, dy = cible.y - lm.y, d = Math.hypot(dx, dy);
    // l'adversaire reste planté sur la ligne : la scène juge le rebond, pas sa course
    const ev = jouer(e, { [p.id]: { x: dx / d, y: dy / d, passe: true }, [o.id]: { x: 0, y: 0 } }, DT);
    ev.push(...jouer(e, { [p.id]: { x: 0, y: 0 }, [o.id]: { x: 0, y: 0 } }, 2));
    const passe = ev.find(x => x.type === 'passe' && x.qui === p.id), prise = ev.find(x => x.type === 'prise');
    return { passe, recu: !!prise && prise.qui === m.id, bande: ev.some(x => x.type === 'bande'), prise };
  };
  const b = parLaBande('par-la-bande', true), droit = parLaBande('par-la-bande-droit', false);
  exiger('la passe par la bande : le bâton vers la bande, la rondelle rebondit et trouve le coéquipier derrière l\'adversaire', !!b.passe && b.passe.bande && b.bande && b.recu, b.passe ? `${b.passe.bande ? 'par la bande' : 'directe'}, ${b.recu ? 'reçue' : b.prise ? 'prise par ' + b.prise.qui : 'perdue'}` : 'pas de passe');
  exiger('… le bâton pointé droit sur lui, la passe reste directe (et se soulève, la ligne barrée)', !!droit.passe && !droit.passe.bande && droit.passe.soulevee, droit.passe ? (droit.passe.bande ? 'par la bande' : droit.passe.soulevee ? 'soulevée' : 'directe') : 'pas de passe');
}

{
  // LE TIR INSTANTANÉ (7 nov. 2026) : ton joueur prend une rondelle libre à sa lame, puis touche X d'un coup, `apres` s plus tard.
  const instant = (graine, apres, tenu = DT) => {
    const e = enScene(graine, 'A', -18);
    const t = surGlace(e, 'A').find(q => q.poste === 'C');
    Object.assign(t, { x: 8, y: 2, cap: 0, vx: 0, vy: 0 });
    e.controles.A = t.id;
    const lm = lame(t); Object.assign(e.rondelle, { x: lm.x, y: lm.y, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, dernier: null });
    const ev = jouer(e, { [t.id]: { x: 0, y: 0 } }, apres);
    ev.push(...jouer(e, { [t.id]: { x: 1, y: 0, tir: true } }, tenu));
    ev.push(...jouer(e, { [t.id]: { x: 1, y: 0, tir: false } }, 0.1));
    return { pris: ev.some(x => x.type === 'prise' && x.qui === t.id), tir: ev.find(x => x.type === 'tir' && x.qui === t.id), p: t.p };
  };
  const vite = instant('snap', 0.15), tard = instant('snap-tard', SNAP.fenetre + 0.4);
  exiger(`le tir instantané : X touché d'un coup moins de ${dec1(SNAP.fenetre)} s après la prise part sans armer, plus fort que le poignet`, vite.pris && !!vite.tir && vite.tir.snap && Math.abs(vite.tir.v - BATON.tirMax * SNAP.vitesse * vite.p.tir) < 1.5, vite.tir ? `${Math.round(vite.tir.v * 3.6)} km/h${vite.tir.snap ? ', instantané' : ''}` : 'pas de tir');
  exiger('… le même appui plus tard est un poignet, moins fort', !!tard.tir && !tard.tir.snap && tard.tir.poignet && tard.tir.v < vite.tir.v - 1, tard.tir ? `${Math.round(tard.tir.v * 3.6)} km/h` : 'pas de tir');
  // LE TIR DU POIGNET (JP, 24 déc. 2026 : *précis et fort, mais moins fort que slap*) : puis *c'est le tir sans charge*) : la même scène, le bouton touché, un peu tenu, puis tenu.
  const moyen = instant('poignet', SNAP.fenetre + 0.4, POIGNET.a * 0.8 * BATON.charge), frappe = instant('frappe', SNAP.fenetre + 0.4, BATON.charge + 0.05), km = x => (x.tir ? Math.round(x.tir.v * 3.6) : 0);
  exiger('le tir du poignet : touché, sans charge ; un peu tenu, le même ; tenu, le frappé, plus fort', !!moyen.tir && moyen.tir.poignet && !!frappe.tir && !frappe.tir.poignet && !!tard.tir && tard.tir.poignet && Math.abs(km(tard) - km(moyen)) < 3 && km(moyen) + 15 < km(frappe), `${km(tard)}, ${km(moyen)}, ${km(frappe)} km/h`);
  exiger('… et le plus juste des trois', POIGNET.ecart < 1 && POIGNET.ecart < SNAP.ecart);
}

{
  // POUSSER LA RONDELLE DU PATIN (7 nov. 2026) : une passe arrive de derrière dans les patins de ton joueur immobile, là
  // où sa lame ne la prend pas. Y pressé quand elle y est (comme un joueur le fait) : son patin la ramène sur sa lame.
  // `distancee` : il file à 7 m/s, la passe arrive dans son dos à 3 m/s — sa lame ne la rattrapera pas.
  const dansLesPieds = (graine, humain, presse, distancee = false) => {
    const e = enScene(graine, humain, 15);
    const t = surGlace(e, 'A').find(q => q.poste === 'C');
    Object.assign(t, { x: 0, y: 0, cap: 0, vx: distancee ? 7 : 0, vy: 0 });
    if (humain) e.controles.A = t.id;
    // une passe d'un coéquipier, partie de derrière lui
    Object.assign(e.rondelle, { x: distancee ? -0.6 : -4, y: 0.25, z: 0, vx: distancee ? 3 : 8, vy: 0, vz: 0, porteur: null, dernier: { equipe: 'A', id: 'A:passeur', t: e.t, x: -4, lance: false } });
    const ev = [];
    let vu = false;
    for (let k = 0; k < 90; k++) {
      const pres = dansLesPatins(e, t); vu = vu || pres;
      ev.push(...avancer(e, humain ? { [t.id]: { x: 0, y: 0, pied: presse && pres } } : {}, DT));
    }
    return { vu, botte: ev.find(x => x.type === 'botte' && x.qui === t.id), prise: ev.some(x => x.type === 'prise' && x.qui === t.id) || e.rondelle.porteur === t.id };
  };
  const avec = dansLesPieds('botte', 'A', true), sans = dansLesPieds('botte', 'A', false), ia = dansLesPieds('botte-ia', null, false, true), iaSans = dansLesPieds('botte-ia', null, false);
  exiger(`pousser la rondelle du patin : la passe dans ses patins, Y la ramène sur sa lame et il la prend`, avec.vu && !!avec.botte && avec.botte.ramene && avec.prise, `${avec.vu ? 'dans les patins' : 'jamais dans les patins'}, ${avec.botte ? 'poussée' : 'pas de coup de patin'}, ${avec.prise ? 'prise' : 'pas prise'}`);
  exiger('… sans Y, elle frappe ses patins et lui échappe', sans.vu && !sans.botte && !sans.prise, sans.prise ? 'prise quand même' : 'échappée');
  exiger('… l\'IA presse le même Y sur la passe qu\'elle distance, et la reprend', !!ia.botte && ia.prise, `${ia.botte ? 'poussée' : 'pas de coup de patin'}, ${ia.prise ? 'prise' : 'pas prise'}`);
  exiger('… la passe qui la rattrape, l\'IA la prend à la lame sans coup de patin', !iaSans.botte && iaSans.prise, `${iaSans.botte ? 'poussée' : 'pas de coup de patin'}, ${iaSans.prise ? 'prise' : 'pas prise'}`);

  // Le bâton poussé : du patin à un coéquipier à 6 m de côté.
  const e = enScene('botte-passe', 'A', 15);
  const A = surGlace(e, 'A'), t = A.find(q => q.poste === 'C'), m = A.find(q => q.poste === 'AG');
  Object.assign(t, { x: 0, y: 0, cap: 0, vx: 0, vy: 0 }); Object.assign(m, { x: 0, y: 6, cap: -Math.PI / 2, vx: 0, vy: 0 });
  e.controles.A = t.id;
  Object.assign(e.rondelle, { x: -0.2, y: 0.3, z: 0, vx: 0, vy: 0, vz: 0, porteur: null, dernier: null });
  const ev = jouer(e, { [t.id]: { x: 0, y: 1, pied: true }, [m.id]: { x: 0, y: 0 } }, DT);
  ev.push(...jouer(e, { [t.id]: { x: 0, y: 0 }, [m.id]: { x: 0, y: 0 } }, 2));
  const b = ev.find(x => x.type === 'botte'), prise = ev.find(x => x.type === 'prise');
  exiger(`… le bâton poussé, son patin l'envoie à ${Math.round(BOTTE.vitesse * 3.6)} km/h au coéquipier, qui la prend`, !!b && !b.ramene && !!prise && prise.qui === m.id, `${b ? 'poussée' : 'pas de coup de patin'}, ${prise ? 'prise par ' + prise.qui : 'personne ne la prend'}`);

  // Poussée du patin dans le filet désert : le but est refusé ; la même rondelle partie du bâton compte.
  const auFilet = (graine, duPatin) => {
    const e = enScene(graine, 'A', 15);
    retirerGardien(e, 'B', true);
    const t = surGlace(e, 'A').find(q => q.poste === 'C');
    Object.assign(t, { x: LIGNE_BUT - 2, y: 0.6, cap: Math.PI / 2, vx: 0, vy: 0 });
    e.controles.A = t.id;
    Object.assign(e.rondelle, { x: LIGNE_BUT - 2, y: 0.1, z: 0, vx: duPatin ? 0 : BOTTE.vitesse, vy: 0, vz: 0, porteur: null, dernier: duPatin ? null : { equipe: 'A', id: t.id, t: e.t, x: LIGNE_BUT - 2, lance: true } });
    if (!duPatin) t.lachee = 1;
    const ev = jouer(e, { [t.id]: { x: 1, y: 0, pied: duPatin } }, DT);
    ev.push(...jouer(e, { [t.id]: { x: 0, y: 0 } }, 1.5));
    return { refuse: ev.find(x => x.type === 'butRefuse'), but: ev.some(x => x.type === 'but'), pointage: e.match.pointage.A };
  };
  const pied = auFilet('botte-but', true), baton = auFilet('botte-but-baton', false);
  exiger('… poussée du patin dans le filet, le but est refusé', !!pied.refuse && pied.refuse.genre === 'poussée du patin' && !pied.but && pied.pointage === 0, pied.refuse ? `refusé (${pied.refuse.genre})` : pied.but ? 'compté' : 'pas entrée');
  exiger('… la même rondelle partie du bâton compte', baton.but && !baton.refuse && baton.pointage === 1, baton.but ? 'compté' : baton.refuse ? 'refusé' : 'pas entrée');
}

/* ---------- la visée légèrement assistée (JP, 18 déc. 2026 : *léger autoaim à la nhl (genre, tu choisis coin à peu près, selon tir du joueur) et passes*) ---------- */
{
  // Cent frappés chargés du même point vers le même coin, le gardien en place : c'est la cote Tir qui décide où ils vont.
  const tirs = cote => {
    const n = { but: 0, tiers: 0, gardien: 0, cote: 0 };
    for (let i = 0; i < 100; i++) {
      const e = glaceVide(`visee-${cote}-${i}`), toi = e.patineurs[0];
      toi.p = parametresDuPatineur({ tir: cote });
      Object.assign(toi, { x: LIGNE_BUT - 9, y: 2, cap: 0, vx: 0, vy: 0 });   // du côté du coin visé : de l'autre, le gardien, à 1,2 m de sa ligne, couvre tout le coin loin
      const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: 'toi' });
      jouer(e, { toi: { x: 0, y: 0 } }, 1.2);
      jouer(e, { toi: { x: 1, y: 0.8, tir: true } }, BATON.charge);
      const R = e.rondelle; let fin = null, yLigne = null;
      for (let t = 0; t < 1.5 && !fin; t += DT) {
        const xAv = R.x, yAv = R.y;
        for (const x of avancer(e, { toi: { x: 1, y: 0.8, tir: false } }, DT)) { if (x.type === 'but') fin = 'but'; else if (x.type === 'arret' || x.type === 'gel') fin = 'gardien'; }
        if (yLigne === null && xAv < LIGNE_BUT && R.x >= LIGNE_BUT) yLigne = yAv + (R.y - yAv) * (LIGNE_BUT - xAv) / ((R.x - xAv) || 1e-9);
      }
      if (fin === 'but') { n.but++; if (yLigne > FILET.large / 6) n.tiers++; }
      else if (fin === 'gardien') n.gardien++;
      else if (yLigne !== null && Math.abs(yLigne) > FILET.large / 2) n.cote++;
    }
    return n;
  };
  const t20 = tirs(20), t10 = tirs(10), t4 = tirs(4), dit = n => `${n.but} buts (${n.tiers} dans le tiers visé), ${n.gardien} sur le gardien, ${n.cote} à côté`;
  informer('cent frappés vers le même coin : Tir 20, 10, 4', `${dit(t20)} ; ${dit(t10)} ; ${dit(t4)}`);
  // Entre un 10 et un 4, l'écart se voit surtout à côté du filet : le 4 rate plus, le gardien arrête autant les deux.
  exiger('la visée : le bâton choisit le coin, la cote Tir décide où la rondelle va — trois tireurs, trois résultats, dans l\'ordre', t20.but > t10.but + 15 && t10.but > t4.but + 3 && t20.cote + 10 < t10.cote, `${t20.but}, ${t10.but} et ${t4.but} buts sur 100`);
  exiger('… un grand tireur la met dans le coin choisi, un mauvais à côté plus souvent', t20.tiers >= 0.9 * t20.but && t4.cote > t20.cote + 10, `${t20.tiers} sur ${t20.but} dans le tiers visé ; à côté : ${t20.cote} contre ${t4.cote}`);
  // Cent passes à un coéquipier qui attend à 12 m : où elle passe par rapport à sa lame (il ne la prend pas : on lit où elle va).
  const passes = jeu => {
    const d = [];
    for (let i = 0; i < 100; i++) {
      const e = glaceVide(`passe-${jeu}-${i}`), [toi, plot] = e.patineurs;
      toi.p = parametresDuPatineur({ jeu });
      Object.assign(toi, { x: -6, y: -6, cap: 0, vx: 0, vy: 0 });
      Object.assign(plot, { x: 6, y: -6, cap: Math.PI, vx: 0, vy: 0, poste0: null, equipe: toi.equipe });
      const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: 'toi' });
      avancer(e, { toi: { x: 0, y: 0 } }, DT);
      avancer(e, { toi: { x: 1, y: 0, passe: true } }, DT);
      plot.auSol = 9;
      let dmin = 1e9; const lp = lame(plot);
      for (let t = 0; t < 1; t += DT) { avancer(e, {}, DT); dmin = Math.min(dmin, Math.hypot(e.rondelle.x - lp.x, e.rondelle.y - lp.y)); }
      d.push(dmin);
    }
    return { moy: d.reduce((a, b) => a + b, 0) / d.length, lame: d.filter(x => x < 0.5).length };
  };
  const p20 = passes(20), p10 = passes(10), p4 = passes(4);
  exiger('la passe : un grand passeur la met sur la lame, un ordinaire un peu à côté — l\'écart à l\'arrivée suit la cote Jeu', p20.moy + 0.1 < p10.moy && p10.moy + 0.1 < p4.moy && p20.lame > p4.lame + 20, `Jeu 20 : ${p20.moy.toFixed(2)} m (${p20.lame} sur la lame) ; 10 : ${p10.moy.toFixed(2)} m (${p10.lame}) ; 4 : ${p4.moy.toFixed(2)} m (${p4.lame})`);
}

/* ---------- le gardien qui s'engage, et qu'on déjoue (JP, 18 déc. 2026 : *je veux gardiens plus dynamiques, mais aussi déjouables* ; *que le bâton, de gauche à droite, trompe le gardien*) ---------- */
{
  // LE VA-ET-VIENT (NHL 94, mesuré : il suit en entier une demi-seconde par côté, à peine quatre allers par seconde).
  const vaEtVient = (hz, arrets = 10) => {
    const e = glaceVide(`vev-${hz}`); e.gardien.p = parametresDuGardien({ arrets });
    const R = e.rondelle, place = y => Object.assign(R, { x: LIGNE_BUT - 6, y, z: 0, vx: 0, vy: 0, porteur: null });
    for (let t = 0; t < 3; t += DT) { place(1.2); avancer(e, {}, DT); }
    const statique = Math.abs(e.gardien.y);
    let mn = 1e9, mx = -1e9;
    for (let t = 0; t < 4 + 2 / hz; t += DT) { place(1.2 * Math.cos(2 * Math.PI * hz * t)); avancer(e, {}, DT); if (t > 2 / hz) { mn = Math.min(mn, e.gardien.y); mx = Math.max(mx, e.gardien.y); } }
    return (mx - mn) / 2 / statique;
  };
  const v05 = vaEtVient(0.5), v1 = vaEtVient(1), v2 = vaEtVient(2), v4 = vaEtVient(4);
  borne('le gardien suit un va-et-vient lent de la rondelle presque en entier (NHL 94, une demi-seconde par côté : 90 à 100 %)', v05, 0.8, 1.05);
  borne('… à 1 par seconde, les deux tiers (NHL 94 : 65 %)', v1, 0.55, 0.75);
  borne('… à 2 par seconde, moins de la moitié (NHL 94 : 30 à 50 %)', v2, 0.3, 0.5);
  borne('… et à 4 par seconde, à peine (NHL 94 : 12 à 30 %) : le côté quitté reste ouvert', v4, 0.12, 0.3);
  // LE PORTEUR ARRIVE SUR LUI (à 7 m, le tir au coin des +y) : de face ; LA FEINTE À LA DIRECTION (JP, 20 déc. 2026, sur carte : la
  // direction elle-même, `MANIEMENT`) : la direction poussée vers les −y `jeu` s, la lame y part avant le corps et le gardien pousse
  // (`GARDIEN.poussee`), puis ramenée vers les +y 0,2 s, et le tir de ce côté ; de loin ; le bouton Y.
  const scene = ({ D = 7, jeu = 0, arrets = 10, bouton = false, vues = 0 }) => {
    let buts = 0;
    for (let i = 0; i < 100; i++) {
      const e = glaceVide(`deke-${D}-${jeu}-${arrets}-${bouton}-${i}`), toi = e.patineurs[0];
      e.gardien.p = parametresDuGardien({ arrets }); e.gardien.feintesVues = vues;
      Object.assign(toi, { x: LIGNE_BUT - D - 3, y: 0, cap: 0, vx: 0, vy: 0 });
      const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: 'toi' });
      const ev = [...jouer(e, { toi: { x: 0, y: 0 } }, 0.6), ...jouer(e, { toi: { x: 1, y: 0 } }, 0.5)];
      if (jeu) { ev.push(...jouer(e, { toi: { x: 0.45, y: -0.9 } }, jeu)); ev.push(...jouer(e, { toi: { x: 0.45, y: 0.9 } }, 0.2)); }
      if (bouton) { ev.push(...jouer(e, { toi: { x: 1, y: -0.6, feinte: true } }, DT)); ev.push(...jouer(e, { toi: { x: 1, y: 0 } }, FEINTE.duree + 0.2)); }
      ev.push(...jouer(e, { toi: { x: 1, y: 0.8, tir: true } }, DT), ...jouer(e, { toi: { x: 1, y: 0.8, tir: false } }, 1.2));
      if (ev.some(x => x.type === 'but')) buts++;
    }
    return buts;
  };
  const face = scene({}), jeu = scene({ jeu: 0.3 }), jeuLoin = scene({ D: 16, jeu: 0.3 }), jeu18 = scene({ jeu: 0.3, arrets: 18 }), jeu8 = scene({ jeu: 0.3, arrets: 8 }), bouton = scene({ bouton: true }), b18 = scene({ bouton: true, arrets: 18 }), b8 = scene({ bouton: true, arrets: 8 });
  informer('seul devant le gardien, 100 tirs au coin chaque fois', `de face ${face} buts ; la rondelle portée de l'autre côté d'abord ${jeu} (de loin ${jeuLoin}) ; Arrêts 18 ${jeu18}, Arrêts 8 ${jeu8} ; le bouton de feinte ${bouton} (18 : ${b18}, 8 : ${b8})`);
  borne('de face, la rondelle immobile, un gardien placé arrête presque tout', face, 0, 25, ' buts sur 100');
  exiger('le bâton le trompe : la rondelle portée d\'un côté, il y pousse, ramenée de l\'autre, le tir de ce côté : nettement plus de buts', jeu >= face + 8, `${jeu} contre ${face} de face`);
  // IL APPREND (JP, 27 déc. 2026 : *trop facile de déjouer en gauche-droite*) : le même geste refait le bat de moins en moins, sans jamais mourir
  const usee = scene({ jeu: 0.3, vues: 4 });
  exiger('… le même gauche-droite refait encore et encore le bat nettement moins souvent, mais encore', usee <= 0.75 * jeu && usee > face, `${usee} buts sur 100 à la cinquième fois, ${jeu} à la première`);
  exiger('… de loin, le même jeu ne rapporte presque rien', jeuLoin <= 5, `${jeuLoin} buts sur 100`);
  exiger('… et un grand gardien (Arrêts 18) s\'y laisse moins prendre qu\'un ordinaire (8)', jeu18 + 8 <= jeu8 && b18 + 8 <= b8, `le bâton : ${jeu18} contre ${jeu8} ; le bouton : ${b18} contre ${b8}`);
  exiger('le bouton de feinte, le grand pas de côté, le trompe aussi, par la même physique (plus d\'image figée)', bouton >= face + 15, `${bouton} contre ${face}`);
  // LA MISE EN ÉCHEC (JP, 24 déc. 2026 : *je frappe plus, mais je récupère vraiment moins la puck*) : bousculé sans tomber, le porteur la
  // perd souvent, et elle roule vers qui frappe ; un frappeur coincé entre deux corps ne compte chaque adversaire qu'une fois.
  {
    const club2 = (tag, k0) => ({ nom: tag, tag, patineurs: [...['AG', 'C', 'AD'].map((poste, i) => ({ id: `${tag}${i}`, nom: `${tag}${poste}`, poste, ligne: 0, p: parametresDuPatineur({}) })), ...[0, 1].map(i => ({ id: `${tag}D${i}`, nom: `${tag}D${i}`, poste: 'D', ligne: 0, p: parametresDuPatineur({}) }))], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } });
    const scene2 = (graine, deux) => {
      const e = nouveauMatch({ graine, A: club2('A', 0), B: club2('B', 0), periode: 120, humain: 'A', ia: () => ({ x: 0, y: 0 }) }), A = e.patineurs.filter(q => q.equipe === 'A'), B = e.patineurs.filter(q => q.equipe === 'B');
      e.mej = null; e.arret = null; e.enJeu = true;
      e.patineurs.forEach((q, i) => Object.assign(q, { x: -15, y: -10 + 2 * i, vx: 0, vy: 0, cap: 0 }));
      Object.assign(A[0], { x: 0, y: 0, vx: 4, vy: 0, cap: 0 }); e.controles.A = A[0].id;
      const dx = A[0].rayon + B[0].rayon + 0.9;
      Object.assign(B[0], { x: dx, y: deux ? 0.35 : 0, cap: Math.PI }); if (deux) Object.assign(B[1], { x: dx, y: -0.35, cap: Math.PI });
      const lm = lame(B[0]); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: B[0].id });
      const chocs = []; let vers = null;
      for (let t = 0; t < 0.45; t += DT) for (const v of avancer(e, { [A[0].id]: { x: 1, y: 0, echec: t < 0.05 } }, DT)) if (v.type === 'echec' && v.voulue) { chocs.push(v); if (v.sur === B[0].id && e.rondelle.porteur !== B[0].id && !vers) vers = e.rondelle; }
      return { chocs, perdue: e.rondelle.porteur !== B[0].id, e };
    };
    const S = Array.from({ length: 60 }, (_, i) => scene2(`deloge-${i}`, false)).filter(x => x.chocs.length && !x.chocs[0].fort), p = S.filter(x => x.perdue).length / Math.max(1, S.length);
    exiger('une mise en échec qui bouscule sans renverser enlève souvent la rondelle au porteur, pas toujours', S.length >= 20 && p > 0.45 && p < 0.9, `${Math.round(100 * p)} % de ${S.length}`);
    const D = Array.from({ length: 20 }, (_, i) => scene2(`deux-${i}`, true)), max = Math.max(...D.map(x => x.e.match.echecs.A));
    exiger('… et coincé entre deux adversaires, une charge ne compte chacun qu\'une fois', D.some(x => x.chocs.length === 2) && max <= 2, `${max} au plus`);
  }
  // OÙ LE TIR VA PARTIR (`cibleDuTir`) : la mire dit où le moteur vise.
  {
    const vise = (x, y, baton) => { const e = glaceVide('mire'), toi = e.patineurs[0]; Object.assign(toi, { x, y, cap: 0, vx: 0, vy: 0 }); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, porteur: 'toi' }); return cibleDuTir(e, toi, baton); };
    const g = vise(LIGNE_BUT - 9, 0, { x: 0, y: 1 }), d = vise(LIGNE_BUT - 9, 0, { x: 0, y: -1 }), loin = vise(LIGNE_BUT - 15, 0, { x: 0, y: 1 });
    exiger('la mire : le bâton penché d\'un côté, ce coin, en dedans du filet ; rien hors de leur zone ni derrière le filet', g && d && loin && g.y > 0.3 && d.y < -0.3 && g.y < FILET.large / 2 && vise(0, 0, null) === null && vise(LIGNE_BUT + 1, 0, null) === null, `${g && g.y.toFixed(2)} et ${d && d.y.toFixed(2)} m`);
    // LE MANCHE GAUCHE VISE PLUS (JP, 24 déc. 2026) : en diagonale, il choisit déjà le coin ; juste après une feinte, non
    const diago = y => vise(LIGNE_BUT - 9, 0, { x: 0.77, y: 0.64 * y }), a = diago(1), b = diago(-1);
    exiger('la mire : le manche en diagonale (40°) choisit déjà le coin, de chaque côté', a.y > 0.6 && b.y < -0.6, `${a.y.toFixed(2)} et ${b.y.toFixed(2)} m`);
    // … ET DE L'AUTRE BORD DE LA GLACE (25 déc. 2026) : le club qui attaque vers la gauche vise aussi le côté où son manche penche
    const gauche = y => { const e = glaceVide('mire-gauche'), toi = e.patineurs[0]; e.equipes.A.attaque = -1; Object.assign(toi, { x: 9 - LIGNE_BUT, y: 0, cap: Math.PI, vx: 0, vy: 0 }); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, porteur: 'toi' }); return cibleDuTir(e, toi, { x: -0.77, y: 0.64 * y }).y; };
    exiger('… et pareil en attaquant de l\'autre bord', gauche(1) > 0.6 && gauche(-1) < -0.6, `${gauche(1).toFixed(2)} et ${gauche(-1).toFixed(2)} m`);
    // LES NEUF ZONES (JP, 25 déc. 2026 : *neuf zones possibles de tir* ; *la puck devrait monter si top corner*)
    const cases = [-1, 0, 1].flatMap(v => [-1, 0, 1].map(t => { const n = Math.hypot(v, t) || 1; return { v, t, c: vise(LIGNE_BUT - 9, 0, { x: v / n, y: t / n }) }; }));
    exiger('neuf zones : le bâton vers le filet vise le haut, ramené vers toi le ras de la glace, de travers le côté ; chacune sa case', cases.every(q => q.c.zone.col === q.t && q.c.zone.rang === q.v), cases.map(q => `${q.c.zone.col},${q.c.zone.rang}`).join(' '));
    const passeA = (v, t) => { let n = 0, z = 0; for (let i = 0; i < 12; i++) { const e = glaceVide(`zone-${v}-${t}-${i}`), toi = e.patineurs[0]; e.gardien.retire = true; for (const g of e.gardiens) g.retire = true; Object.assign(toi, { x: LIGNE_BUT - 8, y: 0, cap: 0, vx: 0, vy: 0 }); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: 'toi' });
      const m = Math.hypot(v, t) || 1, en = tir => ({ toi: { x: v / m, y: t / m, tir } }); for (let k = 0; k < 8; k++) avancer(e, en(true), 1 / 120);
      let av = null; for (let k = 0; k < 120; k++) { avancer(e, en(false), 1 / 120); const R = e.rondelle; if (R.x > LIGNE_BUT - 0.6 && R.x < LIGNE_BUT + 0.3) { av = R.z; break; } } if (av !== null) { n++; z += av; } } return n ? z / n : null; };
    const H = [-1, 0, 1].map(v => [-1, 1].map(t => passeA(v, t)));
    exiger('… et la rondelle y va : au ras en bas, à mi-hauteur au milieu, sous la barre aux coins du haut', H[0].every(z => z !== null && z < 0.3) && H[1].every(z => z > 0.7 && z < 1.25) && H[2].every(z => z > 1.25 && z < FILET.haut), H.map(l => l.map(z => z === null ? '?' : z.toFixed(2)).join('/')).join(' · '));
    const garde = (x, y) => { const e = glaceVide('mire-corps'), toi = e.patineurs[0], lui = structuredClone(toi); Object.assign(toi, { x: LIGNE_BUT - 9, y: 0, cap: 0, vx: 0, vy: 0 }); e.patineurs.push(Object.assign(lui, { id: 'lui', equipe: 'B', x, y })); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, porteur: 'toi' }); return cibleDuTir(e, toi, { x: 0, y: 1 }).bloque; };
    exiger('… un adversaire sur la ligne la ferme, à côté non', !!garde(LIGNE_BUT - 6, 0.3) && !garde(LIGNE_BUT - 6, 4) && g.bloque === null, JSON.stringify(garde(LIGNE_BUT - 6, 0.3)));
  }
  // LE BÂTON DE CONTRÔLE (JP, 24 déc. 2026) : `mains` mène la rondelle de côté, les jambes vont tout droit.
  {
    const mener = y => { const e = glaceVide('mains'), toi = e.patineurs[0]; Object.assign(toi, { x: 0, y: 0, cap: 0, vx: 5, vy: 0 }); const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 5, vy: 0, porteur: 'toi' }); jouer(e, { toi: { x: 1, y: 0, mains: { x: 0, y } } }, 0.5); return { r: e.rondelle.y, y: toi.y, porte: e.rondelle.porteur === 'toi' }; };
    const g = mener(0.9), d = mener(-0.9);
    exiger('le bâton de contrôle porte la rondelle d\'un côté ou de l\'autre sans dévier le patin', g.porte && d.porte && g.r > 0.4 && d.r < -0.4 && Math.abs(g.y) < 0.1 && Math.abs(d.y) < 0.1, `rondelle ${g.r.toFixed(2)} et ${d.r.toFixed(2)} m, corps ${g.y.toFixed(2)} et ${d.y.toFixed(2)} m`);
  }
  // FONCER AU FILET AVEC LA RONDELLE, SANS TIRER (20 déc. 2026) : elle traversait le gardien, 145 « buts » sur 200 ; elle
  // s'arrête maintenant dans ses jambières. De la bleue, lancé, de −1 à 1 m de l'axe, Arrêts 8 à 16.
  {
    let buts = 0, jambieres = 0;
    for (let i = 0; i < 200; i++) {
      const e = glaceVide(`foncer-${i}`), [toi, plot] = e.patineurs;
      e.gardien.p = parametresDuGardien({ arrets: 8 + (i % 9) });
      const y0 = ((i * 37) % 21 - 10) / 10;
      Object.assign(toi, { x: BLEUE + 1, y: y0, cap: 0, vx: 7, vy: 0 }); Object.assign(plot, { x: -(BOUT - 4.5), y: -10, poste0: null });
      const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 7, vy: 0, porteur: 'toi' });
      const ev = [];
      // jusqu'au but ou au sifflet (le gel : dans un match, la mise en jeu ; ici, à l'Entraînement, le jeu reprendrait)
      for (let t = 0; t < 5 && !ev.some(x => x.type === 'but' || x.type === 'gel'); t += DT) ev.push(...avancer(e, { toi: { x: 1, y: (y0 * 0.3 - toi.y) * 0.3 } }, DT));
      if (ev.some(x => x.type === 'but')) buts++;
      if (ev.some(x => x.type === 'jambieres')) jambieres++;
    }
    exiger('foncer au filet avec la rondelle sans tirer ne marque pas : elle s\'arrête dans ses jambières, il la couvre (145 sur 200 avant le 20 déc. 2026)', buts === 0, `${buts} buts sur 200 ; ${jambieres} fois dans ses jambières`);
  }
  // LA TRANSVERSALE : la passe d'un côté à l'autre, le tir sur réception du côté qu'il doit traverser ; contre le tir du même point.
  const transversale = (avecPasse, arrets = 10, essais = 100) => {
    // la réception qui sautille (tranche 3) n'est pas le gardien : ces essais-là ne comptent pas ; des buts pour 100 tirs reçus
    let buts = 0, n = 0;
    for (let i = 0; i < essais; i++) {
      const e = glaceVide(`trans-${avecPasse}-${arrets}-${i}`), [toi, plot] = e.patineurs;
      e.gardien.p = parametresDuGardien({ arrets });
      Object.assign(toi, { x: LIGNE_BUT - 7, y: -4, cap: Math.PI / 2, vx: 0, vy: 0 });
      Object.assign(plot, { x: LIGNE_BUT - 6, y: 2.5, cap: 0, vx: 0, vy: 0, poste0: null, equipe: toi.equipe });
      const tireur = avecPasse ? toi : plot, lm = lame(tireur);
      Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: 0, vy: 0, porteur: tireur.id });
      const vise = { x: 1, y: 0.8 }, ev = jouer(e, { toi: { x: 0, y: 0 }, plot: { x: 0, y: 0 } }, 1.0);
      if (avecPasse) { ev.push(...jouer(e, { toi: { x: 0, y: 1, passe: true }, plot: { ...vise, tir: true } }, DT), ...jouer(e, { toi: { x: 0, y: 0 }, plot: { ...vise, tir: true } }, 1.2)); }
      else ev.push(...jouer(e, { plot: { ...vise, tir: true } }, DT), ...jouer(e, { plot: { ...vise, tir: false } }, 1.2));
      if (ev.some(x => x.type === 'sautille')) continue;
      n++;
      if (ev.some(x => x.type === 'but')) buts++;
    }
    return Math.round(buts / Math.max(1, n) * 100);
  };
  const tr = transversale(true), sans = transversale(false), tr18 = transversale(true, 18, 300), tr8 = transversale(true, 8, 300);   // 300 tirs pour deux gardiens qui se ressemblent (JP, 2 janv. 2027, sur carte ; même exigence)
  exiger('la transversale et le tir sur réception le prennent à contre-pied : nettement plus de buts que le même tir sans passe (NHL 94 : 3 sur 30 contre 0 sur 10)', tr >= sans + 20, `${tr} contre ${sans} sur 100`);
  exiger('… moins contre un grand gardien (Arrêts 18) que contre un ordinaire (8)', tr18 + 5 <= tr8, `${tr18} contre ${tr8}`);
  // AU SOL (le papillon) : le même tir à côté de sa tête, haut contre bas ; debout, le tir haut passe moins.
  const auSol = (haut, sol) => {
    let buts = 0;
    for (let i = 0; i < 100; i++) {
      const e = glaceVide(`sol-${haut}-${sol}-${i}`), Gd = e.gardien;
      Object.assign(Gd, { x: LIGNE_BUT - 0.8, y: 0, vx: 0, vy: 0, memoire: [] });
      const y = (i % 2 ? 1 : -1) * 0.5, x0 = LIGNE_BUT - 6, v = 25, t = (Gd.x - x0) / v, vz = haut ? (0.75 + G * t * t / 2) / t : 0;
      Object.assign(e.rondelle, { x: x0, y, z: 0.02, vx: v, vy: 0, vz, porteur: null, dernier: { equipe: 'A', id: 'toi', t: e.t, x: x0, lance: true, tir: true } });
      let but = false;
      for (let k = 0; k < 40 && !but; k++) { Gd.papillon = sol ? 1 : 0; but = avancer(e, {}, DT).some(x => x.type === 'but'); }
      if (but) buts++;
    }
    return buts;
  };
  const solHaut = auSol(true, true), solBas = auSol(false, true), deboutHaut = auSol(true, false);
  exiger('au sol, il couvre le bas, pas le haut : le tir haut à côté de sa tête passe, le bas non', solHaut >= solBas + 15 && solHaut >= deboutHaut + 10, `au sol : ${solHaut} hauts, ${solBas} bas ; debout : ${deboutHaut} hauts, sur 100`);
}
/* ---------- la mise en échec se chronomètre (NHL 94 ; JP, 18 déc. 2026 : *T'as la rom, reproduis au mieux les mécaniques, mais avec une twist 60 fps 2026*) ---------- */
{
  // Toi (A) et le porteur (B), face à face sur la même ligne : toi à `vToi`, lui à `vLui` ; le bouton d'échec pressé pour que le
  // contact vienne `apres` s plus tard ; `lourd` : un porteur de 245 lb, Robustesse 18, contre toi à 165 lb ; `bande` : le long d'elle.
  const charge = ({ vToi = 6, vLui = 5, apres = 0.08, lourd = false, bande = false }) => {
    const e = glaceVide('echec'), [toi, lui] = e.patineurs;
    toi.p = parametresDuPatineur(lourd ? { poidsLb: 165 } : {}); toi.masse = toi.p.masse;
    lui.p = parametresDuPatineur(lourd ? { poidsLb: 245, robustesse: 18 } : {}); lui.masse = lui.p.masse;
    const y = bande ? W / 2 - 1.0 : 0, ecart = toi.rayon + lui.rayon + (vToi + vLui) * apres;
    Object.assign(toi, { x: -2, y, cap: 0, vx: vToi, vy: 0, auSol: 0 });
    Object.assign(lui, { x: -2 + ecart, y, cap: Math.PI, vx: -vLui, vy: 0, auSol: 0, poste0: null });
    const lm = lame(lui); Object.assign(e.rondelle, { x: lm.x, y: lm.y, vx: lui.vx, vy: 0, porteur: lui.id });
    const ev = [...avancer(e, { toi: { x: 1, y: 0, echec: true }, [lui.id]: { x: -1, y: 0 } }, DT), ...jouer(e, { toi: { x: 1, y: 0 }, [lui.id]: { x: -1, y: 0 } }, 0.6)];
    const c = ev.find(x => x.type === 'echec' && x.voulue);
    return { renverse: lui.auSol > 0 || !!(c && c.fort), contact: !!c, perdue: e.rondelle.porteur !== lui.id };
  };
  const juste = charge({}), tot = charge({ apres: 0.3 }), doux = charge({ vToi: 3, vLui: 0, lourd: true }), centre = charge({ vToi: 2, vLui: 2, apres: 0.03 }), bande = charge({ vToi: 2, vLui: 2, apres: 0.03, bande: true });
  exiger('la mise en échec de face sur un porteur lancé, le bouton pressé juste avant le contact : il tombe et perd la rondelle', juste.renverse && juste.perdue, `${juste.contact ? 'contact' : 'aucun contact'}, ${juste.renverse ? 'renversé' : 'debout'}`);
  exiger(`… pressée trop tôt (le contact ${Math.round(0.3 * 1000)} ms après, au-delà des ${Math.round(ECHEC.vif * 1000)} premières de l'élan) : une poussée, il reste debout`, tot.contact && !tot.renverse, `${tot.contact ? 'contact' : 'aucun contact'}, ${tot.renverse ? 'renversé' : 'debout'}`);
  exiger('… un léger qui arrive doucement sur un lourd et robuste ne le renverse pas, même chronométrée', doux.contact && !doux.renverse, `${doux.contact ? 'contact' : 'aucun contact'}, ${doux.renverse ? 'renversé' : 'debout'}`);
  exiger('… et contre la bande, la même charge, trop douce au centre, renverse', !centre.renverse && bande.renverse, `au centre ${centre.renverse ? 'renversé' : 'debout'}, contre la bande ${bande.renverse ? 'renversé' : 'debout'}`);
  borne('… le renversé reste au sol deux secondes (NHL 94 : 2,3 à 2,5 s ; 1,4 s avant le 19 déc. 2026)', PATIN.sol, 1.8, 2.2, ' s');
}
/* ---------- l'écran épuré, façon NHL 94 (js/sur-glace.js, `ecranDuJeu`) ---------- */
{
  const e = nouveauMatch({ graine: 'ecran', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  const mej = ecranDuJeu(e);
  let debut = null, tot = null, tard = null, arret = null;
  for (let k = 0; k < 400 * 60 && !(tard && arret) && !e.match.fini; k++) {
    avancer(e, {}, 1 / 60);
    const v = ecranDuJeu(e, { debut });
    if (v.jeu && debut == null) debut = e.t;
    if (v.jeu && e.t - debut < 1) tot ||= v;
    if (v.jeu && e.t - debut > INVITES + 1) tard ||= v;
    if (!v.jeu && debut != null) arret ||= v;
  }
  exiger('l\'écran épuré : à la mise en jeu, les invites', !mej.jeu && mej.invites, JSON.stringify(mej));
  exiger('. en match, jamais les km/h', tot && !tot.kmh && tard && !tard.kmh, JSON.stringify({ tot, tard }));
  exiger(`. les invites, les ${INVITES} premières secondes de jeu, puis plus en jeu`, tot && tot.invites && tard && !tard.invites, JSON.stringify({ tot, tard }));
  exiger('. au sifflet, les invites reviennent', arret && arret.invites, JSON.stringify(arret));
  const g = ecranDuJeu(nouvelleGlace());
  exiger('. à l\'entraînement, tout reste : les km/h (c\'est là qu\'on mesure) et les invites', g.kmh && g.invites, JSON.stringify(g));
}

/* ---------- la visée de la mise en échec (JP, 19 déc. 2026 : au doigt, l'élan part souvent à côté) ---------- */
{
  // Toi à 4 m d'un adversaire qui file de côté à 5 m/s ; tu vises là où tu le vois (`dev` rad de travers), l'élan pressé.
  const scene = (dev, courbe = VISEE_ECHEC.courbe) => {
    const garde = VISEE_ECHEC.courbe; VISEE_ECHEC.courbe = courbe;
    const e = nouvelleGlace('visee-echec'), [toi, plot] = e.patineurs;
    plot.poste0 = null; Object.assign(plot, { x: 0, y: 0, vx: 0, vy: 5, cap: Math.PI / 2 });
    Object.assign(toi, { x: -4, y: -0.5, vx: 0, vy: 0, cap: 0, souffle: 100, jambes: 100 });
    e.rondelle.x = 20; e.rondelle.y = 10;
    let touche = false;
    for (let k = 0; k < 45 && !touche; k++) {
      plot.vy = 5; plot.vx = 0;
      const ang = Math.atan2(plot.y - toi.y, plot.x - toi.x) + dev;
      for (const x of avancer(e, { toi: { x: Math.cos(ang), y: Math.sin(ang), echec: k >= 2 && k < 6 } }, DT)) if (x.type === 'echec' && x.qui === 'toi') touche = true;
    }
    VISEE_ECHEC.courbe = garde;
    return touche;
  };
  exiger('la mise en échec visée là où on voit l\'adversaire qui file : sans l\'aide elle le manque, avec elle elle le touche', !scene(0, 0) && scene(0), `sans l'aide ${scene(0, 0) ? 'touche' : 'manque'}, avec ${scene(0) ? 'touche' : 'manque'}`);
  exiger('… mais l\'élan qui part à 60° de lui ne se courbe pas jusqu\'à lui : l\'échec n\'est jamais automatique', !scene(1.05), scene(1.05) ? 'touche' : 'manque');
}

/* ---------- le badge à côté du nom du porteur (JP, 19 déc. 2026) ---------- */
{
  const A = club('AAA', 100); A.patineurs[0].badge = '🎯';
  const e = nouveauMatch({ A, B: club('BBB', 200), periode: 60, humain: null, ia: decisionIA });
  const s = e.patineurs.find(q => q.id === `A:${A.patineurs[0].id}`), sans = e.patineurs.find(q => q.equipe === 'B');
  exiger('le badge d\'un vrai joueur entre au patineur du match (son nom l\'affiche à la prise) ; sans badge, rien', s.badge === '🎯' && sans.badge === null, `${s.badge} · ${sans.badge}`);
}

/* ---------- la relance à la main (JP, 19 déc. 2026 : *Pas trop sec, juste plus facile de patiner dans une nouvelle direction*) ---------- */
{
  // Lancé à la pointe vers +x, le bâton tourne d'un coup de `deg` ; à la main (`dose`) ou à l'ordinateur.
  const essai = (deg, dose) => {
    const e = nouvelleGlace('relance'), [toi, plot] = e.patineurs;
    plot.surGlace = false; plot.x = 99; e.gardiens.forEach(g => { g.x = 99; }); e.rondelle.x = 40; e.rondelle.y = 12;
    Object.assign(toi, { x: -20, y: 0, vx: 0, vy: 0, cap: 0, jambes: 100, souffle: 100 });
    const PAS = 1 / 120, pousse = a => avancer(e, { toi: { x: Math.cos(a), y: Math.sin(a), dose } }, PAS);
    for (let t = 0; Math.hypot(toi.vx, toi.vy) < 0.97 * PATIN.vMax && t < 6; t += PAS) pousse(0);
    const a = deg * Math.PI / 180, x0 = toi.x;
    let t = 0;
    if (deg === 180) { while (toi.vx > 0.3 && t < 5) { pousse(a); t += PAS; } return { t, d: toi.x - x0 }; }
    while (toi.vx * Math.cos(a) + toi.vy * Math.sin(a) < 5 && t < 5) { pousse(a); t += PAS; }
    return { t, d: toi.x - x0 };
  };
  const v90 = essai(90, true), m90 = essai(90, false), a180 = essai(180, true), m180 = essai(180, false);
  exiger('à la main (doigt, manette, clavier), un virage de 90° à la pointe glisse moins loin que l\'ordinateur (la relance), et repart', v90.d < 0.8 * m90.d && v90.t <= m90.t + 0.01, `glisse ${dec1(v90.d)} m à la main, ${dec1(m90.d)} m à l'ordinateur`);
  exiger('… et le bâton à l\'envers s\'arrête un peu plus court à la main, jamais sec (au moins les trois quarts du temps et 70 % de la distance de l\'ordinateur ; 0,6 s au moins avant le 23 déc. 2026, l\'arrêt de NHL 94)', a180.t < m180.t && a180.t >= 0.75 * m180.t && a180.d >= 0.7 * m180.d, `${dec1(a180.t)} s et ${dec1(a180.d)} m à la main, ${dec1(m180.t)} s et ${dec1(m180.d)} m à l'ordinateur`);
}

/* ---------- ce qu'on voit est ce qui compte : le filet et le gardien (JP, 19 déc. 2026 : *des tailles plus logiques*) ---------- */
{
  // La largeur dessinée d'une pose de gardien, vue de face : ses pixels pleins dans la case de 96, dessinée sur 3 m (js/sur-glace.js).
  const large = pose => { const l = GESTES_GLACE[pose][0][2].split('|').map(x => x.replace(/\d+/g, n => '.'.repeat(+n))); let a = 96, b = -1; for (const x of l) [...x].forEach((c, i) => { if (c !== '.') { a = Math.min(a, i); b = Math.max(b, i); } }); return (b - a + 1) / 96 * 3; };
  const garde = large('garde'), papillon = large('papillon');
  exiger('le filet est plus large que le gardien dessiné, il se voit autour de lui', FILET.large > garde + 0.5, `filet ${dec1(FILET.large)} m, gardien ${dec1(garde)} m`);
  exiger('… et le gardien couvre ce qu\'il dessine : entre sa garde et son papillon (JP, 20 déc. 2026 : *large comme avant*)', 2 * GARDIEN.demi >= garde - 0.05 && 2 * GARDIEN.demi <= papillon + 0.05, `${dec1(2 * GARDIEN.demi)} m couverts, ${dec1(garde)} m en garde, ${dec1(papillon)} m en papillon`);
}

/* ---------- le profil fait le patin (JP, 20 déc. 2026, sur carte : « Par le profil ») ---------- */
{
  const leger = parametresDuPatineur({ cote: 10, poidsLb: 170 }), lourd = parametresDuPatineur({ cote: 10, poidsLb: 230 }), trait = parametresDuPatineur({ cote: 10, traits: [{ cle: 'VITESSE', g: 'F', force: 1 }] }), moyen = parametresDuPatineur({ cote: 10 });
  const kmh = p => (p.vMax * 3.6).toFixed(1);
  exiger('à cote égale, le léger file plus vite que le lourd, d\'au moins 6 % (le lourd, plus dur à renverser)', leger.vMax >= 1.06 * lourd.vMax && lourd.masse > leger.masse && leger.tir === lourd.tir, `${kmh(leger)} km/h à 170 lb, ${kmh(lourd)} à 230`);
  exiger(`… le trait Vitesse ajoute ${Math.round(TRAITS_GLACE.reputations.VITESSE.params.vMax[1] * 100)} % à la pointe, et le tir ne change pas`, Math.abs(trait.vMax / moyen.vMax - 1 - TRAITS_GLACE.reputations.VITESSE.params.vMax[1]) < 1e-9 && trait.tir === moyen.tir, `${kmh(trait)} km/h contre ${kmh(moyen)}`);
}

/* ---------- la durée d'un match (JP, 19 déc. 2026, sur carte : « 2 minutes ») ---------- */
{
  const neuf = choixDeLAffiche(null, ['1993-94']), garde = choixDeLAffiche({ periode: 180, deuxMinutes: true }, ['1993-94']), vieux = choixDeLAffiche({ periode: 300 }, ['1993-94']), e = nouveauMatch({ A: club('AAA', 100), B: club('BBB', 200), humain: null, ia: decisionIA });
  exiger('un joueur neuf joue des périodes de 2 min, le moteur aussi par défaut', neuf.periode === 120 && MATCH.periode === 120 && e.match.duree === 120 && e.match.reste === 120, `l'affiche ${neuf.periode} s, le moteur ${e.match.duree} s`);
  // JP, 19 déc. 2026, sur carte : « Oui, une fois » — tout le monde passe une fois à 2 min, chacun peut remonter ensuite.
  exiger('… une affiche gardée d\'avant la bascule (5 min) passe une fois à 2 min, et le retient', vieux.periode === 120 && vieux.deuxMinutes === true, `${vieux.periode} s, drapeau ${vieux.deuxMinutes}`);
  exiger('… et un réglage remonté après la bascule reste celui du joueur', garde.periode === 180 && choixDeLAffiche(garde, ['1993-94']).periode === 180, `${garde.periode} s`);
  // LA PUNITION SUIT LA PÉRIODE (JP, 19 déc. 2026 : *pénalités plus courtes*) : une mineure est `PUNITION.part` de la période.
  const court = nouveauMatch({ A: club('AAA', 100), B: club('BBB', 200), periode: 60, humain: null, ia: decisionIA });
  exiger('une mineure dure sa part de la période (moins qu\'une période), la majeure 5/2 de plus', mineure(e.match) === 120 * PUNITION.part && mineure(court.match) === 60 * PUNITION.part && mineure(e.match) < e.match.duree / 2 && PUNITION.majeure === 2.5,
    `${mineure(e.match)} s à 2 min, ${mineure(court.match)} s à 1 min, la majeure ${mineure(e.match) * PUNITION.majeure} s`);
}

/* ---------- les règles, écrites de là ---------- */
{
  const r = reglesDeLaGlace();
  exiger('les règles de la glace se lisent du code', r.length >= 11 && r.every(l => /\d/.test(l)), `${r.length} lignes`);
  exiger('… et disent les constantes', r.some(l => l.includes(`${Math.round(RONDELLE.masse * 1000)} g`)) && r.some(l => l.includes(`${Math.round(GARDIEN.reaction * 1000)} ms`)) && r.some(l => l.includes(`${PATIN.masse} kg`)) && r.some(l => l.includes('deux minutes')) && r.some(l => l.includes(`${Math.round(MATCH.periode * PUNITION.part)} s de jeu`)) && r.some(l => l.includes(`${Math.round(GARDIEN.trous.haut * 100)} %`)) && r.some(l => l.includes(`${dec1(DESERT.depuis[1] * 20)} dernières minutes`)), 'la masse, la réaction, le poids, la punition, les trous, le retrait');
}

/* ---------- AN et DN en situation (JP, 21 déc. 2026, sur carte : « En situation ») ---------- */
{
  // B est puni : A est en avantage, sa passe et son lancer prennent son Avantage ; B, en désavantage, sa Défense prend son
  // Désavantage ; la punition finie, chacun reprend ses paramètres. Tous à 20 : ±15 % (`SPECIALES.ecart`).
  const e = nouveauMatch({ graine: 'en-situation', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  for (const s of e.patineurs) s.p = parametresDuPatineur({ avantage: 20, desavantage: 20 });
  jouer(e, {}, 0.6); e.mej = null; e.enJeu = true;
  const a = surGlace(e, 'A')[0], b = surGlace(e, 'B')[0], base = { a: a.p, b: b.p };
  e.match.penalites.push({ id: surGlace(e, 'B')[1].id, equipe: 'B', genre: 'accrochage', reste: 5, avantage: 5 });
  avancer(e, {}, DT);
  const enAN = a.p.precision / base.a.precision, passeAN = a.p.passe / base.a.passe, enDN = b.p.defense / base.b.defense, couvreDN = couvre(b), couvreAN = couvre(a);
  e.match.penalites.length = 0;
  avancer(e, {}, DT);
  const revient = a.p === base.a && b.p === base.b && couvre(b) === 1;
  exiger('en avantage, l\'écart de la passe et du lancer se divise par son Avantage ; en désavantage, sa Défense et ce qu\'il couvre (la portée de son bâton, la largeur de son corps) se multiplient par son Désavantage ; à forces égales, tout revient',
    Math.abs(enAN - 1 / (1 + SPECIALES.ecart)) < 1e-9 && Math.abs(passeAN - enAN) < 1e-9 && Math.abs(enDN - (1 + SPECIALES.ecart)) < 1e-9 && Math.abs(couvreDN - (1 + SPECIALES.ecart)) < 1e-9 && couvreAN === 1 && revient,
    `lancer ×${enAN.toFixed(3)}, passe ×${passeAN.toFixed(3)} ; Défense ×${enDN.toFixed(3)}, couverture ×${couvreDN.toFixed(3)} (en avantage ×${couvreAN}) ; ${revient ? 'revenus' : 'pas revenus'}`);
}
verdict(`La physique de Sur glace · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
