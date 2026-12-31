/**
 * SUR GLACE — L'IA DES NEUF AUTRES (31 oct. 2026, améliorée 1er nov.). Le moteur (js/physique.js) joue la glace ;
 * chaque patineur qui n'est pas sous ta manette reçoit d'ici son bâton et ses boutons, comme toi — l'IA ne triche pas,
 * elle pousse le même stick. Des comportements de pilotage à la Reynolds et une lecture de la situation à la Buckland.
 *
 *   le porteur            lance quand le couloir est ouvert et le tir est bon (distance ET angle), passe la transversale
 *                         pour le tir sur réception, cycle derrière le filet quand l'avant est bloqué, dégage au fond
 *                         quand la zone ne s'ouvre pas ; jamais de sa moitié, sauf en désavantage
 *   ses coéquipiers       LA FORMATION (16 déc. 2026, js/formation.js) : la rondelle interpole les cinq postes (AG, C, AD,
 *                         DG, DD) d'une table triangulée, et les joueurs se les partagent par le trajet — l'ailier tient
 *                         son aile, mais prend le poste d'un autre quand c'est nettement plus court, et le joue ; en
 *                         zone, l'avant le plus près de la ligne du tir fait l'écran ; chacun s'ouvre dans la zone de
 *                         son poste ; le joueur qui vient de passer fonce au filet (le give-and-go) ; en deçà de la
 *                         bleue tant que la rondelle n'y est pas (le hors-jeu)
 *   l'équipe sans elle    la même formation, sa table de défense : qui chasse tient le poste de la rondelle, les
 *                         autres se partagent le reste (chez nous l'essaim ou la boîte, chez eux le 2-1-2 ou le
 *                         1-2-2, selon la stratégie) et chacun couvre l'adversaire qui est dans la zone de son poste
 *   les stratégies        `STRATEGIES` : équilibrée, échec avant agressif, la trappe, défensive — l'échec avant (deux qui
 *                         pressent, un qui ralentit devant quatre en zone neutre), la défense de zone, combien les
 *                         défenseurs pincent
 *   la mise en jeu        le centre tient le bâton (sans le bouton : la chute, c'est ton avantage ; `MISE`) vers le
 *                         coéquipier où il veut l'envoyer : son défenseur le plus souvent, sinon l'ailier de la bande
 *   les tirs de barrage   le tireur fonce, feinte et tire de l'autre côté (le tir de punition pareil)
 *   l'avantage numérique  le parapluie ; en désavantage, la boîte
 *   les défenseurs        reculent face au porteur qui descend sur eux ; ne se laissent jamais déborder : entre
 *                         l'attaquant le plus avancé et leur filet, à un écart qui grandit avec sa vitesse (`duBonCote`) ;
 *                         celui qui chasse un porteur lancé le contient au lieu de foncer
 *   seul devant lui       le porteur seul devant le gardien porte la rondelle d'un côté avant de tirer (`JEU_IA`) ; il
 *                         tire au coin du côté que le gardien ouvre (`TIR_IA`), le même bâton que toi
 *   la mise en échec      le chasseur presse le bouton quand le contact tombera au début de l'élan, en arrivant assez
 *                         vite (`CHARGE_IA`, `ECHEC`, js/physique.js) ; il ne s'élance pas sinon
 *   le patin              il freine et s'arrête d'après les lames (`distanceDArret`), jamais d'après un chiffre à lui
 *   la sortie de zone     (2 nov. 2026) le défenseur qui la reprend derrière son filet attend que les siens se placent,
 *                         puis passe à l'ailier sur la bande ou au centre qui revient au milieu (`SORTIE`) ; pressé et
 *                         sans personne d'ouvert, il la dégage le long de la bande vers son ailier
 *   le hors-jeu           (2 nov. 2026) le bras levé, on attend dehors hors de portée de la rondelle (on « tague » la
 *                         bleue) ; pas de passe dans la zone depuis l'extérieur ; on cueille à la bleue du dehors
 *   l'attaque construite  la bleue bouchée devant lui, le porteur la lance au fond, dans le coin le moins gardé, et les
 *                         siens courent après (`FOND`) ; dans le coin, pressé, il la remonte le long de la bande au
 *                         coéquipier qui l'attend en haut (le cycle) ; un joueur fait l'écran devant le gardien, sur la
 *                         ligne du tir (`ECRAN_D`), et tient son bâton quand le tir part (la déviation)
 *   les gestes            (2 nov. 2026, le lot 3) dans le coin, pressé et sans passe, le porteur tourne le dos au
 *                         poursuivant et file lentement le long de la bande, la rondelle protégée, le temps que le cycle
 *                         s'ouvre (`COIN`) ; devant un défenseur seul, il feinte parfois (`FEINTE_IA`) ; (le lot 4)
 *                         collé au porteur, de côté, le chasseur lui soulève le bâton, la rondelle cachée ou pas
 *   les changements       (le lot 3) à la volée : la rondelle loin, la ligne dont les jambes baissent file à la porte
 *                         de son banc s'il y a une ligne fraîche (`JAMBES.volee`, `JAMBES.frais`) ; le gardien
 *                         remis en jeu, le patineur le plus près de la porte lui laisse sa place
 *
 * Pur : les mêmes entrées sur la même graine rendent les mêmes décisions (le hasard vient de `etat.de`). Le moteur
 * la rappelle quelques fois par seconde ; ce qu'elle doit se rappeler vit sur le patineur (`s.memo`).
 */
import { CHALEUR, aideA, coteDePasse, SNIPER, LIGNE_BUT, FILET, BLEUE, BATON, GARDIEN, porteeDuHarpon, PATIN, ECHEC, distanceDArret, coteOuvert, corpsEntre, W, JAMBES, FEINTE, PASSE, surGlace, lame, plier, porteDuBanc, penalisesDe, leveraitLeBaton, auRevers, rudesse, RUDESSE, DOUBLE, miroirDeBande, dansLesPatins, rencontre } from './physique.js';
import { borne as clamp, adverse as autre, surLaLigne, gauss } from './util.js';
import { FORMATIONS, postesDe as postesDeFormation, partager, proprietaire, ROLES } from './formation.js';

const hyp = Math.hypot;

/*
 * LE FILET EST DANS LE CHEMIN (30 déc. 2026) : derrière lui, visant droit au travers, il poussait dedans sans avancer (7,7 s mesurées,
 * et le hors-jeu avec). Il passe par le poteau le plus court. Et devant lui, visant le porteur caché derrière, il restait planté là
 * (31 déc. 2026 : douze secondes sans que personne presse) : il en fait le tour, du côté de ce qu'il vise.
 */
const DETOUR_FILET = { large: FILET.large / 2 + 0.7, fond: 0.3 };
function parLeFilet(s, tx, ty) {
  const g = Math.sign(s.x), x = s.x * g, dos = LIGNE_BUT + FILET.profond;
  if (x < LIGNE_BUT && x > 0 && tx * g > LIGNE_BUT + DETOUR_FILET.fond) {
    const y = s.y + (ty - s.y) * (LIGNE_BUT - x) / (tx * g - x);
    if (Math.abs(y) >= DETOUR_FILET.large) return null;
    const cote = (Math.sign(ty) || Math.sign(s.y) || 1) * (DETOUR_FILET.large + 0.3);
    return { x: g * (Math.abs(s.y - cote) > 0.5 ? LIGNE_BUT - 0.5 : dos + DETOUR_FILET.fond), y: cote };
  }
  if (x < dos + DETOUR_FILET.fond || tx * g > LIGNE_BUT || Math.abs(s.y) >= DETOUR_FILET.large) return null;
  const y = s.y + (ty - s.y) * (x - dos) / (x - tx * g);
  return Math.abs(y) < DETOUR_FILET.large ? { x: g * (dos + DETOUR_FILET.fond), y: (Math.sign(s.y + ty) || 1) * (DETOUR_FILET.large + 0.3) } : null;
}
/*
 * Aller vers un point : à fond loin, en douceur près. AVEC L'ERRE (18 déc. 2026, la glisse de NHL 94) : lâcher le bâton
 * ne ralentit plus guère ; lancé vers le point (sa vitesse vers lui, moins celle du point `cv` s'il bouge), il freine
 * — le bâton à l'envers, comme toi — dès que l'arrêt (`distanceDArret`) prendrait ce qui reste avant d'y être.
 */
function vers(s, tx, ty, arrivee = 1.5, cv = null) {
  const coin = parLeFilet(s, tx, ty);
  if (coin) { const x = coin.x - s.x, y = coin.y - s.y, n = hyp(x, y) || 1; return { x: x / n, y: y / n }; }
  const dx = tx - s.x, dy = ty - s.y, d = hyp(dx, dy);
  const v = hyp(s.vx, s.vy), vr = ((s.vx - (cv ? cv.vx : 0)) * dx + (s.vy - (cv ? cv.vy : 0)) * dy) / (d || 1);
  const stop = distanceDArret(vr) * ARRET_IA + arrivee * 0.3;
  if (vr > PATIN.lent && v > PATIN.lent && d < stop * (s.freine ? TIENT_IA : 1)) return { x: -s.vx / v, y: -s.vy / v };
  if (vr > PATIN.lent && d < stop * GLISSE_IA) return { x: dx / d * 0.12, y: dy / d * 0.12 };
  // Près du point, ce qui reste d'élan se reprend au bâton (à `lent` m/s, la moitié) : sinon il glisse au-delà.
  const m = d < arrivee ? d / arrivee : 1, ux = d < 0.15 ? 0 : dx / d * m, uy = d < 0.15 ? 0 : dy / d * m;
  // … seulement s'il traîne (sous deux fois `PATIN.lent`) : une cible qui court, le poste d'un défenseur qui recule avec le porteur,
  // il la suit au lieu de freiner (19 déc. 2026 : amorti vers l'arrêt, le défenseur qui reculait se laissait distancer).
  if (d >= arrivee || v > 2 * PATIN.lent) return { x: ux, y: uy };
  const wx = s.vx - (cv ? cv.vx : 0), wy = s.vy - (cv ? cv.vy : 0);
  const x = ux - wx / (2 * PATIN.lent), y = uy - wy / (2 * PATIN.lent), n = hyp(x, y);
  return n > 1 ? { x: x / n, y: y / n } : n < 0.1 ? { x: 0, y: 0 } : { x, y };
}
/* Se tenir à distance des coéquipiers, et contourner les adversaires qu'on ne chasse pas : une poussée quand on se marche dessus. */
function espacer(s, miens, e, rayon = 2.2, adv = [], rayonAdv = rayon) {
  let px = 0, py = 0;
  for (const m of [...miens, ...adv]) {
    if (m === s) continue;
    const dx = s.x - m.x, dy = s.y - m.y, d = hyp(dx, dy), r = m.equipe === s.equipe ? rayon : rayonAdv;
    if (d > r || d < 1e-6) continue;
    px += dx / d * (1 - d / r); py += dy / d * (1 - d / r);
  }
  const x = e.x + px * 0.8, y = e.y + py * 0.8, m = hyp(x, y);
  return m > 1 ? { x: x / m, y: y / m } : { x, y };
}
/*
 * LA BLEUE SANS LA DÉPASSER (JP : *trop de hors-jeu*) : un patineur lancé vers la bleue ne s'arrête pas sur un dix
 * cents. La limite qu'il vise recule de sa distance d'arrêt (celle des lames, `distanceDArret`, js/physique.js, avec
 * `ARRET_IA` de marge), et il garde `MARGE_BLEUE` m devant la ligne : il freine à temps, sans entrer avant la rondelle.
 */
export const ECHEC_IA = { avance: 0.35, vitesse: 0.4, cote: 0.6, elance: 4, part: 0.4, devant: 1.2, repit: 0.5, dernier: 1.5 };   // l'erreur de l'IA à la mise en échec : trop tôt de `avance` s au plus (tirée une fois par élan), ou à `vitesse` du rapprochement qui renverse
const erreurDEchec = (etat, memo) => (memo.erreurEchec ??= ECHEC_IA.avance * etat.de());
const CHARGE_IA = 0.85;   // la part de la fenêtre de l'élan où l'IA presse le bouton d'échec
/*
 * IL LAISSE GLISSER AVANT DE FREINER (JP, 28 déc. 2026 : *comportements plus réaliste*). Mesuré, l'IA contre l'IA : chaque joueur
 * freinait 40 fois par minute, 33 fois moins d'un dixième de seconde (à fond, frein, à fond : le tremblement d'une commande tout ou
 * rien autour de sa cible). À moins de `GLISSE_IA` fois sa distance d'arrêt, `vers` laisse filer les lames. Adoucir aussi la direction
 * de son bâton : essayé, l'enclave et les trois couloirs de la zone neutre se vidaient (check_cycle, check_formation).
 */
const GLISSE_IA = 2.8;
const TIENT_IA = 1.3;   // l'hystérésis d'un frein (un thermostat) : mordu à une distance d'arrêt, il ne lâche qu'à `TIENT_IA` fois elle (29 déc. 2026)
const ARRET_IA = 1.15;   // la marge que l'IA se donne sur la distance d'arrêt des lames
// La marge, m, que garde à la bleue celui qui attend que la rondelle entre (0,8, et 0,3 pour `retenir`, avant le 19 déc. 2026 :
// avec l'erre, 0,87 hors-jeu par match contre 0,47 avant la physique façon NHL 94, presque tous des avants qui glissaient dedans).
const MARGE_BLEUE = 1.5;
const HORS_PORTEE = BATON.lame[0] + PATIN.portee + 0.3;   // m : plus loin que ça de la rondelle, la lame ne la touche pas
/* Un coéquipier de `s` (autre que `sauf`) déjà dans la zone d'attaque : y faire entrer la rondelle serait un hors-jeu. */
const unDesNotresDedans = (s, miens, a, sauf = null) => miens.some(m => m !== s && m !== sauf && m.x * a > BLEUE + 0.25);
const avantLaBleue = (s, a, marge) => BLEUE - marge - distanceDArret(Math.max(0, s.vx * a)) * ARRET_IA;
/*
 * RETENU À LA BLEUE (18 déc. 2026) : la rondelle hors de leur zone, lancé vers elle, s'il ne peut plus s'arrêter avant la
 * bleue (`distanceDArret`), il freine, le bâton à l'envers, quoi que vise son bâton : avec l'erre et le virage large de
 * NHL 94, tourner vers une cible de côté ne tue plus sa vitesse vers la zone.
 */
function retenir(s, a, R, e) {
  const vu = s.vx * a, v = hyp(s.vx, s.vy);
  if (R.x * a > BLEUE || s.x * a > BLEUE || vu <= PATIN.lent) return e;
  if (s.x * a + distanceDArret(vu) * ARRET_IA < BLEUE - MARGE_BLEUE) return e;
  return { ...e, x: -s.vx / v, y: -s.vy / v };
}
const dansLaGlace = (x, y) => ({ x: clamp(x, -(LIGNE_BUT - 1), LIGNE_BUT - 1), y: clamp(y, -(W / 2 - 1.2), W / 2 - 1.2) });

/* Le couloir d'un lancer ou d'une passe est-il ouvert ? Aucun adversaire à moins de `marge` de la ligne, passé le premier mètre. */
function couloirOuvert(x0, y0, x1, y1, adv, marge = 1.2, jusqua = 1, depuis = 0.08) {
  for (const o of adv) {
    const { t, ecart } = surLaLigne(o.x, o.y, x0, y0, x1, y1);
    if (t >= depuis && t <= jusqua && ecart < marge) return false;
    // le bâton en garde (`GARDE`, js/physique.js) ferme la ligne lui aussi : il la voit
    if (o.garde) for (const p of [0.6, 1]) { const b = lame(o), q = surLaLigne(o.x + (b.x - o.x) * p, o.y + (b.y - o.y) * p, x0, y0, x1, y1); if (q.t >= depuis && q.t <= jusqua && q.ecart < BATON.coupe) return false; }
  }
  return true;
}

/*
 * DU BON CÔTÉ (JP, 1er nov. : *meilleure position des défenseurs, pour éviter trop d'échappées*) : un défenseur ne se
 * laisse jamais déborder. Il reste entre l'attaquant le plus avancé vers son filet et ce filet, avec un ÉCART qui grandit
 * avec la vitesse de l'attaquant (il recule avant qu'on le dépasse, pas après) ; quand la règle le tire en arrière, il
 * glisse aussi vers le couloir de cet attaquant. `marge` : la profondeur qu'il peut laisser de plus (pincer en zone).
 */
// JP, 27 déc. 2026 : *les défenseurs adverses sont devant le but avant même que le jeu passe la rouge*. L'écart valait 8 m plus 2 par m/s (26 m
// devant un porteur lancé). Maintenant : `base` m, `loin` de plus tant que l'attaquant est loin (la rondelle chez eux, la contre-attaque), et
// ce que son élan lui fera gagner le temps que le défenseur prenne sa vitesse (`perteDElan`) : plus rien, une fois qu'il recule aussi vite que
// lui. Mesuré, un humain simulé passe la rouge : 13,4 m de leur ligne de but avant, 15,4 maintenant ; collés au filet, 20 % → 1 %.
export const ECART_D = { base: 6, loin: 4, avance: 0.5, mord: 8, couloir: 0.5 };
/*
 * LES STRATÉGIES D'ÉQUIPE (JP, 2 nov. : *des joueurs qui se positionnent à de vrais endroits de systèmes défensifs, avec
 * des stratégies à la NHL* ; le 20 déc. 2026, sur carte : *4 stratégies*). Trois réglages d'un club : l'échec avant —
 * le 2-1-2 ; le 1-2-2 (un seul presse chez eux) ; **agressif** (deux avants pressent le porteur jusque dans son coin, les
 * défenseurs pincent à leur bleue, `AGRESSIF`) ; **la trappe** (hors de notre zone, l'avant le plus près ralentit le
 * porteur en le contenant, les quatre autres bouchent la zone neutre, `TRAPPE`) —, la défense de zone (l'essaim : le
 * défenseur fort au coin, l'autre devant le filet, le centre bas, l'ailier fort à la pointe, le faible dans l'enclave
 * haute ; la boîte : tout le monde serré devant le filet), et combien les défenseurs pincent à la bleue en attaque.
 * L'Offensive (deux avants au filet) est partie le 20 déc. 2026 : mesurée, elle ne changeait rien qui sorte du bruit.
 */
export const STRATEGIES = {
  equilibree: { echecAvant: '2-1-2', zone: 'essaim', pince: 1 },   // 3 avant la V39 (tranche 2) : ses défenseurs pinçaient, et les échappées en naissaient
  echecAvant: { echecAvant: 'agressif', zone: 'essaim', pince: 3 },
  trappe: { echecAvant: 'trappe', zone: 'essaim', pince: 0.5 },
  defensive: { echecAvant: '1-2-2', zone: 'boite', pince: 0.5 },
};
/*
 * LA TRAPPE (`TRAPPE`, en unités de zone, js/formation.js) : la rondelle hors de notre zone et à eux, les deux avants qui
 * ne ralentissent pas se tiennent à `avants` (près du centre), à `large` de l'axe, ou au milieu un peu plus bas
 * (`centre`) ; les deux défenseurs juste devant notre bleue (`defenseurs`), à `dLarge` de l'axe.
 * L'ÉCHEC AVANT AGRESSIF (`AGRESSIF`) : la rondelle à eux dans leur zone, les défenseurs tiennent leur bleue en dedans
 * (`bleue`), le deuxième avant presse aussi, le troisième reste haut, à `haut` au plus (le 2-1-2 qui presse).
 */
const TRAPPE = { avants: -0.05, large: 0.6, centre: -0.22, defenseurs: -0.52, dLarge: 0.32 };
const AGRESSIF = { bleue: 0, haut: 0.75 };
/*
 * LA PRESSION (JP, 25 déc. 2026 : *meilleure pression offensive*) : un club perd la rondelle chez l'autre, et pendant `duree` s, quelle
 * que soit sa stratégie, le deuxième avant va aussi au porteur et le troisième l'attend à `porte` m en dedans de la bleue, là où il la
 * croisera. Passé ce temps, ou la rondelle sortie, chacun reprend sa place. Les deux clubs (JP, 27 déc. 2026 : *l'IA de l'équipe joueur et de
 * l'équipe ordi pareils*) ; les défenseurs, eux, contiennent et reculent : à la bleue aussi, des deux bords, les échappées doublaient.
 */
const PRESSION = { duree: 3.5, porte: 1 };
/*
 * LA SORTIE DE ZONE (2 nov. 2026 ; JP : *dix joueurs qui courent*) : le défenseur qui reprend la rondelle derrière son
 * filet, sans personne sur lui à `attenteLibre` m, l'y garde `attente` s, le temps que les siens se placent ; il passe
 * ensuite au coéquipier ouvert (personne à `ouvert` m) devant lui, l'ailier sur la bande (|y| au-delà de `largeBande`,
 * +`bande`) ou le centre qui revient au milieu (+`centre`) ; pressé à moins de `presse` m, sans personne d'ouvert, il
 * la dégage le long de la bande vers son ailier, même couvert (au fond, un dégagement refusé), et au fond s'il est en
 * désavantage (permis).
 */
export const SORTIE = { attente: 0.8, attenteLibre: 5, ouvert: 4, largeBande: 7, bande: 0.6, centre: 0.5, presse: 2.2, filet: 0.3 };
/*
 * LE LANCER AU FOND (le dump-and-chase) : de leur moitié (pas de dégagement refusé), la bleue bouchée — `bouchee`
 * adversaires ou plus devant lui, à `couloir` m de son couloir, de `avant` m avant leur bleue à `dedans` m dedans —
 * personne des siens dans la zone : il la lance au fond, dans le coin le moins gardé, `part` fois sur cent par décision.
 */
export const FOND = { bouchee: 2, couloir: 7, avant: 3, dedans: 6, part: 0.15 };
/* L'ÉCRAN : le joueur au filet se tient sur la ligne de la rondelle au gardien, à `distance` m devant lui. */
export const ECRAN_D = { distance: 1.9, prof: 1.1, large: 2.5 };
const strategieDe = (etat, eq) => STRATEGIES[etat.equipes[eq].strategie] || STRATEGIES.equilibree;
/*
 * LE STYLE D'UN VRAI CLUB (le lot 6) : ses vraies stats de la saison, à côté de la ligue de cette saison-là — ses tirs
 * par match de patineur, ses mises en échec par match de patineur (avant 2005, la ligue ne les comptait pas : ses
 * minutes de punition), les tirs que ses gardiens recevaient par match. Chacun un écart à la moyenne des clubs, borné à
 * ±`borne`. Il déplace des seuils de décision, jamais une cote : un club qui lançait tire de plus loin (la distance du
 * bon tir et du tir pressé, × 1 + `tir` × son écart), un club qui frappait s'élance de plus loin et moins vite
 * (`charge`) ; un club qui accordait `defensif` de tirs de moins que la moyenne joue la défensive (il tient sa zone), ou la
 * trappe s'il lançait aussi `trappe` de moins (il attendait l'erreur) ; un qui lançait `offensif` de plus, l'échec avant. `mots` : à `net` de la moyenne, le style se dit sur l'affiche.
 */
const STYLE = { borne: 0.3, tir: 2, charge: 1.2, defensif: -0.07, offensif: 0.07, trappe: -0.03, net: 0.07 };
const SANS_STYLE = { tir: 0, frappe: 0, contre: 0 };
const styleDe = (etat, eq) => etat.equipes[eq].style || SANS_STYLE;
/** Le style du club `tag` lu dans les joueurs de sa saison (le shard) : { tir, frappe, contre, strategie, mots }. */
export function styleDuClub(tag, joueurs) {
  const C = {};
  for (const p of joueurs) {
    const c = C[p.t] || (C[p.t] = { tirs: 0, frappe: 0, pim: 0, gp: 0, contre: 0, gpG: 0 });
    if (p.p === 'G') { c.contre += p.sa || 0; c.gpG += p.gp || 0; }
    else { c.tirs += p.sh || 0; c.frappe += (p.ht || 0) * (p.gp || 0); c.pim += p.pim || 0; c.gp += p.gp || 0; }
  }
  const clubs = Object.values(C).filter(c => c.gp > 0 && c.gpG > 0);
  const lu = { tirs: c => c.tirs / c.gp, frappe: c => c.frappe / c.gp, pim: c => c.pim / c.gp, contre: c => c.contre / c.gpG };
  const ecart = k => {
    const moy = clubs.reduce((t, c) => t + lu[k](c), 0) / Math.max(1, clubs.length);
    return C[tag] && clubs.includes(C[tag]) && moy > 0 ? clamp(lu[k](C[tag]) / moy - 1, -STYLE.borne, STYLE.borne) : 0;
  };
  const tir = ecart('tirs'), contre = ecart('contre');
  const frappe = clubs.some(c => c.frappe > 0) ? ecart('frappe') : ecart('pim');
  const strategie = contre <= STYLE.defensif ? (tir <= STYLE.trappe ? 'trappe' : 'defensive') : tir >= STYLE.offensif ? 'echecAvant' : 'equilibree';
  const mots = [tir >= STYLE.net && 'lance', frappe >= STYLE.net && 'frappe', contre <= -STYLE.net && 'tient sa zone'].filter(Boolean);
  return { tir, frappe, contre, strategie, mots };
}
/*
 * PAS À RECULONS DEVANT UN PORTEUR LANCÉ (JP, 16 déc. 2026 : *éviter échappées trop faciles*). Mesuré : à la reprise de la
 * rondelle, les deux défenseurs étaient entre elle et leur filet 85 fois sur 100, et 2 s plus tard le porteur les avait
 * passés, à 8,9 m/s contre 5,4 : ils reculaient à reculons. Le porteur qui vient à `RECULONS` m/s ou plus, le défenseur se
 * retourne et patine de face. Essayé par-dessus et écarté : un écart plus grand (`ECART_D` 4 et 1,7), sans effet mesuré.
 */
const RECULONS = 0.4 * PATIN.vMax;   // 0,4 depuis le 21 déc. 2026 (0,5 à la tranche 2 de la V39, 0,68 avant) ; m/s : 6,5 à la pointe de 9,5 (5,5 avant le jeu 10 % plus lent : à 5,5 l'enclave se vidait, 27 % pour 28 attendus ; à 6,5, 30 %, et 6,5 échappées par match contre 9,6 sans) ; une part de la pointe depuis le 18 déc. 2026
// L'écart du défenseur qui contient le porteur, m (et par m/s du porteur). LE DÉFENSEUR VA AU PORTEUR (JP, 24 déc. 2026 : « Leur
// donner un vrai rôle ») : l'écart se ferme en approchant de notre filet, `serre` fois ce qu'il reste au porteur au-delà de
// `ferme` m ; loin, il recule encore selon sa vitesse. Avant, il gardait jusqu'à 8 m, et le tir de 5 à 9 m partait à 5 m du défenseur le plus proche.
// `elan` : la part de `perteDElan` qu'il ajoute ; `travers` : ce qu'il suit de sa vitesse de côté (JP, 27 déc. 2026 : *trop facile de déjouer en gauche-droite de loin* ; 1 avant : chaque zigzag l'emportait).
/*
 * LE DÉFENSEUR MONTE SUR LE PORTEUR (JP, 30 déc. 2026 : *plus d'espace pour aider visibilité, mais plus use gap close*). Sur la glace plus large, le
 * porteur entrait chez nous à son aise. Dès qu'il passe `des` m (de notre côté de la rouge si négatif) et jusqu'à `jusque` m dans notre zone, le
 * défenseur devant lui, à `pres` m au plus, referme l'écart (`CONTENIR`), le bâton sorti ; jamais sans un coéquipier derrière lui.
 */
const MONTE = { des: 8, jusque: 6, pres: 14, couvre: 0.5 };
const CONTENIR = { amorti: 0.7, doux: 1, pivote: 7, base: 1.4, parVitesse: 0.12, elan: 0, travers: 0.3, max: 10, ferme: 9, serre: 0.8 };
// … et devant notre filet, c'est lui qui prend le porteur : à moins de `pres` m du filet, `avance` s d'avance sur un avant qui arriverait en même temps.
const DEVANT_FILET = { pres: 14, avance: 0.35 };
/*
 * LE JEU DÉFENSIF LU PAR L'IA (le lot 5 du branchement des cotes, la défense ; JP, 21 déc. 2026 : *améliorer le AI et
 * positionnement, selon les côtés off et def* ; sur carte : « Les six, défense d'abord », « Modérée », la moyenne « à part,
 * après son essai », ses coéquipiers aussi). Chaque patineur joué par l'IA lit sa Défense sur 20 (`s.p.cotes`, js/physique.js),
 * et celle de l'adversaire qu'il couvre, son Tir. `selon(c)` : ce qu'une cote fait d'un comportement, × 1 à 10 (le jeu
 * d'avant), × 1,5 à 20, × 0,6 à 4, droit de chaque côté de 10. Ce qu'elle règle :
 *
 * Les leviers sont ceux qui comptent dans ce moteur (JP, sur carte : *Modérée, d'autres leviers* ; chacun poussé à fond, un à
 * la fois, 80 matchs de vrais clubs : l'écart du dernier défenseur fait 1,18 à 1,84 échappée par match, la lecture à 0 fait
 * 23,8 tirs de l'enclave accordés au lieu de 21,2, le repli × 2,5 fait 1,25 échappée et 2,2 buts au lieu de 2,65 ; contenir,
 * la part dont on couvre son homme et le harpon ne bougeaient presque rien et ne lisent pas la cote) :
 *
 *   l'écart du dernier   l'écart du défenseur entre l'attaquant le plus avancé et son filet (`ECART_D`, `duBonCote`) : le
 *                        faible (× sa Défense) se laisse prendre de vitesse ; le bon garde sa profondeur (× sa Défense)
 *                        devant un attaquant lancé, sinon il ferme l'enclave (÷ sa Défense) ;
 *   lire le porteur      le temps de lecture (`LECTURE.duree`) × sa Défense : le bon lit au lieu de se jeter sur lui ;
 *   qui chasse           entre deux qui arrivent presque ensemble, le meilleur défenseur (`CHASSE_COTE` s d'avance par
 *                        point de `selon`) ;
 *   l'homme dangereux    dans notre zone, l'adversaire au meilleur Tir passe avant un plus proche et se prend de plus loin.
 */
const SELON = { haut: 0.05, bas: 0.4 / 6 };
export const selon = c => (c >= 10 ? 1 + SELON.haut * (c - 10) : 1 - SELON.bas * (10 - c));
// s par point de `selon` : un 20 (× 1,5) « arrive » 0,25 s plus tôt pour choisir qui chasse, un 4, 0,2 s plus tard
// … et celui qui y est déjà la garde (`CHASSE_TIENT` s) : deux chasseurs ne se la passent pas
const CHASSE_COTE = 0.5, CHASSE_TIENT = 0.15;
// la boîte du désavantage, ÷ la DN de chacun : un 20 la serre à × 0,7 (et pas plus), un 4 et moins l'ouvre à × 1,4
const BOITE_DN = { min: 0.7, max: 1.4 };
const coteDe = (s, k) => (s && s.p && s.p.cotes && s.p.cotes[k]) || 10;
// en désavantage numérique (`s.situ`, js/physique.js `enSituation`), sa DN tient lieu de sa Défense (JP, 21 déc. 2026, sur carte :
// *L'ordinateur place selon la DN*)
const defenseDe = s => selon(s && s.situ === 'dn' ? coteDe(s, 'dn') : coteDe(s, 'defense'));
const tirDe = s => selon(coteDe(s, 'tir'));
const jeuDe = s => selon(coteDe(s, 'jeu'));
/*
 * SON STYLE CHOISIT SON JEU (JP, 28 déc. 2026 : *plus gros impacts des styles de joueurs et traits*). La force d'un trait du Rogue
 * (`s.p.traits`, js/glace-traits.js), 0 sans lui, penche la décision, jamais une règle à part : le power forward fonce et passe par le
 * filet (`jeux`), et c'est lui qui va voiler le gardien (`ecran` m de plus près) ; le passeur donne plus tôt (`passe`), et un sniper
 * dans l'enclave l'attire (`cible`) ; le défenseur offensif tire de plus loin à la pointe (`pointe`) ; le checker, le
 * bagarreur et le défenseur physique s'élancent plus souvent (`frappe`).
 */
const trait = (s, k) => s.p?.traits?.[k] || 0;
const STYLE_IA = { jeux: { fonce: ['power', 4], frein: ['passeur', 0.5], filet: ['power', 1.5], laissee: ['passeur', 1.5], unedeux: ['passeur', 1.5], pointe: ['checker', 1] }, ecran: 5, passe: 0.8, cible: 0.6, pointe: 0.3, frappe: 1.5 };
/*
 * LE REPLI (7 nov. 2026 ; JP : *pis surtout, meilleure défensive*). Mesuré (check_possession) : l'adversaire installé
 * depuis 2 s dans notre zone, 61 % de nos patineurs étaient encore dehors, et 10 % des possessions finissaient en
 * échappée - personne ne revenait. Un patineur sans la rondelle qui n'est plus à `marge` m entre le porteur adverse et
 * notre filet revient : à `devant` m devant le porteur, vers le couloir de celui-ci (`couloir` de son écart), à `large` m
 * de l'axe au plus. (Le turbo, qu'il pressait distancé, est parti le 17 déc. 2026.)
 */
const REPLI = { depuis: LIGNE_BUT, marge: 0.5, devant: 2.5, couloir: 0.5, large: 8 };
// LE DÉFENSEUR PRUDENT (V39) : la rondelle libre à plus de `libre` m dans leur zone, il ne la chasse pas (4 à la tranche 2 ; 0, dès
// leur bleue, depuis le 21 déc. 2026 : refusionné avec #609, 4 laissait 2,5 échappées par match à l'Équilibrée).
/* FONCER AU FILET (JP, 24 déc. 2026 : *ya pas de foncer au filet, les rebonds sont pas pris*) : dès `vite` m/s vers le filet, à `devant` m de la ligne, à `large` m de l'axe. */
export const FONCE = { vite: 12, devant: 2.6, large: 1.9, retour: 9 };
const PRUDENT = { libre: 0 };
/* Ce qu'un attaquant qui descend à `fonce` m/s gagne sur le défenseur `s` le temps qu'il prenne sa vitesse, m : (l'écart de leurs vitesses)² / 2 `mord`. */
const perteDElan = (fonce, s, a) => Math.max(0, fonce - Math.max(0, -(s.vx * a))) ** 2 / (2 * ECART_D.mord);
function duBonCote(cible, a, u, adv, marge, s) {
  let plusLoin = null;
  for (const o of adv) if (!plusLoin || u(o.x) < u(plusLoin.x)) plusLoin = o;
  if (!plusLoin) return cible;
  const fonce = Math.max(0, -(plusLoin.vx * a));   // sa vitesse vers notre filet
  // le lot 5 : le faible se laisse prendre de vitesse (moins de profondeur) ; le bon garde la sienne devant un attaquant lancé
  // (`RECULONS`), sinon il ferme l'enclave (JP, 21 déc. 2026 : *Corriger le haut* ; à 20, la profondeur partout ouvrait l'enclave)
  const d = defenseDe(s), f = d < 1 || fonce >= RECULONS ? d : 1 / d;
  const limite = Math.max(-(LIGNE_BUT - 2.5), u(plusLoin.x) - (ECART_D.base + ECART_D.loin * clamp(u(plusLoin.x) / BLEUE + ECART_D.avance, 0, 1) + perteDElan(fonce, s, a)) * f + marge);
  if (u(cible.x) <= limite) return cible;
  const tire = Math.min(1, (u(cible.x) - limite) / 6);
  return { x: a * limite, y: cible.y + (plusLoin.y * 0.8 - cible.y) * ECART_D.couloir * tire };
}

/** L'entrée d'un patineur joué par l'IA : { x, y, passe, tir, echec }, en coordonnées de glace. */
/*
 * LE TIR SUR RÉCEPTION DE L'IA (7 nov. 2026 ; la revue de novembre, § 9 : « le tir sur réception de la passe d'un côté à
 * l'autre serait le prochain levier »). Avant, l'IA recevait toujours la passe, puis réfléchissait : le gardien avait le
 * temps de se replacer. Maintenant, le receveur d'une passe des siens, dans la zone d'attaque, bien placé (à `loin` m du
 * filet au plus, à `angle` rad au plus de son axe, à `lateral` m au plus du centre, le couloir ouvert), la rondelle à
 * `avant` s au plus de lui : il tient X, le bâton vers le poteau d'en face — la même commande que la manette ; le moteur
 * lance s'il la prend du coup droit (BATON.uneTemps). Du revers, il ne tient rien : il la reçoit.
 */
export const UNE_TEMPS = { loin: 11, angle: 0.8, lateral: 7, avant: 0.3, travers: 0.6, baton: 0.15 };
function uneTemps(etat, s, but, u, adv, M) {
  if (M && M.ronde) return null;
  const R = etat.rondelle, vr = hyp(R.vx, R.vy);
  if (u(s.x) <= BLEUE + 1 || Math.abs(s.y) > UNE_TEMPS.lateral) return null;
  const dx = but.x - s.x, dy = but.y - s.y, d = hyp(dx, dy) || 1;
  if (d > UNE_TEMPS.loin || Math.atan2(Math.abs(dy), Math.abs(dx)) > UNE_TEMPS.angle) return null;
  if ((hyp(R.x - s.x, R.y - s.y) - PASSE.tendue) / Math.max(vr, 1) > UNE_TEMPS.avant) return null;   // sa lame tendue la prend à `PASSE.tendue` m : le bouton se presse d'autant plus tôt
  if (auRevers(s, Math.atan2(dy, dx)) || !couloirOuvert(s.x, s.y, but.x, but.y, adv, 1.1, 0.75)) return null;
  // Le poteau d'en face : le bâton penché du côté opposé à sa position (`viseeAssistee` en fait le coin).
  const pench = -Math.sign(s.y || 1) * Math.sign(dx) * UNE_TEMPS.travers * d;
  const bx = dx, by = dy + pench, n = hyp(bx, by) || 1;
  return { x: bx / n * UNE_TEMPS.baton, y: by / n * UNE_TEMPS.baton, tir: true };
}

/*
 * L'OBSTRUCTION SUR LE GARDIEN (7 nov. 2026 ; `OBSTRUCTION`, js/physique.js) : l'IA contourne le gardien adverse. Lancée vers
 * lui à plus de `lent` m/s, si elle ne peut plus s'arrêter avant de le toucher (`distanceDArret`, plus `marge`
 * m), elle pousse à l'envers (`recul`) ; à `marge` m de lui, elle retire de son bâton ce qui la pousse vers lui. Le même bâton
 * que la manette, jamais un raccourci du moteur ; l'écran devant lui ne bouge pas : il y arrive lentement.
 */
// le gardien plus près que ça (m, de l'axe, du côté où le porteur ressort) de ce poteau : il y est, on ressort
const CONTOUR_IA = 0.3;
/*
 * SE JETER DEVANT UN TIR (PLONGE, js/physique.js) : le porteur adverse charge son lancer (`JETER.charge` s au moins),
 * dans notre moitié ; on est entre lui et notre filet, à `JETER.pres` à `JETER.loin` m de lui, à `JETER.ligne` m de la
 * ligne de son tir au plus : on se couche dessus, LB et B, comme toi.
 */
const JETER = { charge: 0.15, pres: 1.5, loin: 6, ligne: 0.6 };
function seJeter(etat, s) {
  const R = etat.rondelle, p = R.porteur ? etat.patineurs.find(q => q.id === R.porteur) : null;
  if (!p || p.equipe === s.equipe || p.charge < JETER.charge || s.auSol > 0 || s.elanRepos > 0) return false;
  const a = etat.equipes[s.equipe].attaque, xb = -a * LIGNE_BUT;
  if (p.x * a > 0) return false;
  const dx = xb - p.x, dy = -p.y, d = hyp(dx, dy) || 1e-9, t = ((s.x - p.x) * dx + (s.y - p.y) * dy) / d;
  const ecart = Math.abs((s.x - p.x) * dy - (s.y - p.y) * dx) / d;
  return t > JETER.pres && t < Math.min(JETER.loin, d - 1) && ecart < JETER.ligne;
}
const BOTTE_IA = 1, BOTTE_IA_BLEUE = 3;   // m/s, m
const CONTOURNE = { marge: 0.2, lent: 0.3, recul: 0.6 };   // (le freinage, 9 m/s² en dur avant le 18 déc. 2026 : c'est `distanceDArret`)
/*
 * LA RONDELLE SE PORTE AVANT DE SE PASSER (JP, 16 déc. 2026 : *moins de ping pong, plus lent et logique, un rythme plus proche
 * d'un NHL 94, avec intention*). Mesuré, l'IA contre l'IA : la moitié des portées finissaient par une passe, à la médiane
 * 0,03 s après la prise ; 61 % des portées duraient moins d'un quart de seconde. Le porteur garde donc la rondelle `passe` s
 * après l'avoir prise avant de la repasser (`presse` s si un adversaire est à `pres` m de lui) : il continue sur son élan,
 * la tête haute. `tir` : pareil avant de tirer (JP, 24 déc. 2026 : *tirs rapides*), sauf devant le filet ou la période qui finit.
 * Le tir sur réception n'est pas une prise et n'attend pas ; la mise en jeu non plus.
 */
export const PATIENCE = { passe: 0.5, presse: 0.2, pres: 2, tir: 0.8 };
function patienter(etat, s, c) {
  if (!c || !c.passe || etat.rondelle.porteur !== s.id || etat.arret || etat.mej) return c;
  const depuis = etat.t - (s.priseT ?? -Infinity);
  if (depuis >= PATIENCE.passe) return c;
  // Dans sa zone, la passe sort tout de suite : c'est la sortie de zone, pas du ping-pong.
  if (s.x * etat.equipes[s.equipe].attaque < -BLEUE) return c;
  if (depuis >= PATIENCE.presse && etat.patineurs.some(o => o.equipe !== s.equipe && o.surGlace && o.auSol <= 0 && hyp(o.x - s.x, o.y - s.y) < PATIENCE.pres)) return c;
  const v = hyp(s.vx, s.vy);
  return v > 1 ? { x: s.vx / v, y: s.vy / v } : { x: Math.cos(s.cap), y: Math.sin(s.cap) };
}
export function decisionIA(etat, s) {
  const c0 = patienter(etat, s, decider(etat, s));
  const a = etat.equipes[s.equipe].attaque, g = etat.gardiens.find(q => q.sens === a && !q.retire);
  if (c0 && c0.echec && etat.t - (s.harponT ?? -Infinity) < DOUBLE.fenetre) c0.echec = false;   // pas de double-échec : l'IA ne s'élance pas le bâton levé (`DOUBLE`)
  if (c0 && c0.tir && (s.elan > 0 || c0.echec) && etat.rondelle.porteur !== s.id) c0.tir = false;   // … ni ne harponne pendant son élan
  if (c0 && !etat.arret && !etat.mej && seJeter(etat, s)) return { x: 0, y: 0, recul: true, echec: true };
  // LA PASSE DANS SES PATINS (`BOTTE`) : celle d'un coéquipier qui lui arrive dans le dos et qu'il distance (elle
  // recule par rapport à lui de plus de `BOTTE_IA` m/s) : sa lame ne la rattrapera pas ; le même Y que toi, le bâton au
  // neutre, la ramène sur sa lame. Une rondelle qui le rattrape, sa lame la prend toute seule. Loin des bleues
  // (`BOTTE_IA_BLEUE` m) : la ramener à sa lame en entrant dans la zone serait un hors-jeu.
  const R = etat.rondelle, deLaPasse = R.passeVers === s.id || (R.dernier && R.dernier.equipe === s.equipe && R.dernier.id !== s.id && !R.dernier.tir);
  const cc = Math.cos(s.cap), cn = Math.sin(s.cap);
  const distancee = (R.x - s.x) * cc + (R.y - s.y) * cn < 0 && (R.vx - s.vx) * cc + (R.vy - s.vy) * cn < -BOTTE_IA && Math.abs(Math.abs(s.x) - BLEUE) > BOTTE_IA_BLEUE;
  if (c0 && !etat.arret && !etat.mej && deLaPasse && distancee && dansLesPatins(etat, s)) return { x: 0, y: 0, pied: true };
  if (!c0 || !g || etat.mej) return c0;
  const dx = g.x - s.x, dy = g.y - s.y, d = hyp(dx, dy) || 1e-9;
  if (d > 5) return c0;
  const vn = (s.vx * dx + s.vy * dy) / d;   // sa vitesse vers lui
  const ecart = d - s.rayon - 0.45;         // ce qui reste avant le contact (le gardien fait 0,45 m de rayon)
  const c = { ...c0 }, nx = dx / d, ny = dy / d;
  const vers = (c.x || 0) * nx + (c.y || 0) * ny;
  const fonce = vn > CONTOURNE.lent && distanceDArret(vn) * ARRET_IA > ecart - CONTOURNE.marge;
  if (vers > 0 && (fonce || ecart < CONTOURNE.marge)) { c.x = (c.x || 0) - vers * nx; c.y = (c.y || 0) - vers * ny; }
  // Collé à lui, encore un peu lancé vers lui : les lames reprennent ce reste (l'erre ne l'éteint plus d'elle-même, 18 déc. 2026).
  if (vn > 0 && ecart < 2 * CONTOURNE.marge + 0.3) { c.x = (c.x || 0) - nx * vn / PATIN.lent; c.y = (c.y || 0) - ny * vn / PATIN.lent; }
  // trop lancée pour s'arrêter avant lui : elle pousse à l'envers, le bâton tiré vers elle
  if (fonce) { c.x -= nx * CONTOURNE.recul; c.y -= ny * CONTOURNE.recul; const m0 = hyp(c.x, c.y) || 1; c.x /= m0 * 0.999; c.y /= m0 * 0.999; }   // à fond : distanceDArret suppose le bâton au bout
  const m = hyp(c.x, c.y);
  if (m > 1) { c.x /= m; c.y /= m; }
  return c;
}
/* IL SAUTE SUR LA GLACE : `SAUTE` s droit vers le large, la porte libre pour ceux qui le suivent et ceux qui rentrent. */
const SAUTE = 0.6;
function decider(etat, s) {
  if (!s.memo) { const porte = porteDuBanc(s.equipe); s.memo = hyp(s.x - porte.x, s.y - porte.y) < 1 ? { saute: etat.t + SAUTE } : {}; }
  const memo = s.memo;
  const R = etat.rondelle;
  const eq = s.equipe, a = etat.equipes[eq].attaque;
  const but = { x: a * LIGNE_BUT, y: 0 }, monBut = { x: -a * LIGNE_BUT, y: 0 };
  const u = x => x * a;   // la profondeur vers le filet attaqué
  const miens = surGlace(etat, eq), adv = surGlace(etat, autre(eq));
  const porteur = R.porteur ? etat.patineurs.find(p => p.id === R.porteur) : null;
  const M = etat.match;

  // APRÈS LE SIFFLET (`RUDESSE`) : un dur, près d'un adversaire, le bouscule parfois — une fois par arrêt de jeu au plus.
  if (etat.arret) {
    if (memo.arret !== etat.arret) { memo.arret = etat.arret; memo.rude = rudesse(s) > 0 && etat.de() < RUDESSE.ia * rudesse(s); }
    const pres = memo.rude && surGlace(etat, autre(eq)).some(o => hyp(o.x - s.x, o.y - s.y) < RUDESSE.portee);
    if (pres) memo.rude = false;
    return { x: 0, y: 0, echec: pres };
  }
  if (porteur === s) { if (!(memo.dernierePossession > etat.t - 0.1)) memo.dernierePrise = etat.t; memo.dernierePossession = etat.t; }

  // LA MISE EN JEU : le centre tient le bâton vers où il l'envoie ; les autres attendent.
  if (etat.mej) {
    if (etat.mej.centres[eq] !== s.id) return { x: 0, y: 0 };
    return miseEnJeu(etat, s, memo, a, miens);
  }

  // LE HORS-JEU DIFFÉRÉ contre nous : on ressort de la zone, vite, et personne n'y entre tant que le bras est levé.
  if (M && M.horsJeuDiffere === eq && porteur !== s) {
    // on ressort en contournant la rondelle : la toucher dedans, c'est le sifflet ; on s'écarte d'elle, et de sa route
    if (u(s.x) > BLEUE - 0.6) {
      const e = vers(s, a * (BLEUE - 2), s.y, 0.5);
      let dx = s.x - R.x, dy = s.y - R.y, d = hyp(dx, dy) || 1;
      const vr = hyp(R.vx, R.vy);
      if (vr > 2) {
        // le point de sa route le plus près de moi, dans la seconde qui vient
        const t = clamp((-dx * -R.vx + -dy * -R.vy) / (vr * vr), 0, 1);
        dx = s.x - (R.x + R.vx * t); dy = s.y - (R.y + R.vy * t); d = hyp(dx, dy) || 1;
      }
      if (d < 5) { e.x += dx / d * (5 - d) * 0.5; e.y += dy / d * (5 - d) * 0.5; const m = hyp(e.x, e.y); if (m > 1) { e.x /= m; e.y /= m; } }
      return e;
    }
    // … et on attend à la bleue que la zone se vide (on « tague » la bleue), hors de portée de la rondelle : la lame
    // devant soi, la prise porte à `HORS_PORTEE` de son corps.
    if (u(R.x) > BLEUE) return vers(s, a * (BLEUE - HORS_PORTEE), clamp(R.y, -8, 8), 1);
  }

  // UN TIR EN CHARGE : on tient, puis on lâche.
  if (memo.tir && porteur === s) {
    memo.tir.reste -= 4 / 120;
    if (memo.tir.reste > 0) return { x: memo.tir.x, y: memo.tir.y, tir: true };
    memo.tir = null;
    // LA HAUTEUR (`HAUTEUR`, js/physique.js) : le bas quand le gardien glisse de côté ou qu'un coéquipier le masque (l'écran,
    // `GARDIEN.ecran`) ; sinon, comme toi, le temps tenu (tenu, en haut ; tapé, en bas). Le haut forcé partout ailleurs
    // vidait la zone neutre (check_formation, trois couloirs : 0,506 sur 72 matchs, 0,513 sur main).
    const Gd = etat.gardiens.find(g => g.sens === a && !g.retire);
    const masque = !!Gd && miens.some(m => m !== s && hyp(m.x - Gd.x, m.y - Gd.y) < 3.5 && hyp(m.x - Gd.x, m.y - Gd.y) > GARDIEN.ecranPres
      && Math.abs((Gd.x - s.x) * (m.y - s.y) - (Gd.y - s.y) * (m.x - s.x)) / (hyp(Gd.x - s.x, Gd.y - s.y) || 1) < 0.6);
    const haut = !Gd || masque || Math.abs(Gd.vy) >= GARDIEN.trous.glisse ? false : undefined;   // le filet désert : au ras de la glace, de loin le haut passe par-dessus
    return { x: memo.dirX || 0, y: memo.dirY || 0, tir: false, haut };
  }
  memo.tir = null;

  const banc = porteur === s ? null : auBanc(etat, s, memo, a, miens, porteur);
  if (banc) return banc;
  if (memo.saute > etat.t && porteur !== s && !etat.mej) return { x: 0, y: -Math.sign(s.y || 1) };
  if (porteur === s) return juger(etat, s, memo, a, but, u, miens, adv, avecLaRondelle(etat, s, memo, a, but, u, miens, adv, M));
  // NOTRE TIR EN ROUTE : celui qui est au filet tient sa place, le bâton sur la glace (la déviation, le retour).
  const tirEnRoute = !porteur && R.dernier && R.dernier.equipe === eq && R.dernier.tir && hyp(R.vx, R.vy) > 12;
  if (tirEnRoute && u(s.x) > LIGNE_BUT - 6 && Math.abs(s.y) < 4) return { ...vers(s, s.x, s.y, 1), tir: true };   // tenir sa place : avec l'erre, le bâton lâché glissait dans le gardien
  const pointe = R.passeVers === s.id ? null : pincer(etat, s, a, u, miens, adv, porteur);
  if (pointe) return pointe.va ? mettreEnEchec(etat, s, memo, adv, porteur, pointe.e) : pointe.e;
  if (porteur && porteur.equipe === eq) return soutenir(etat, s, a, but, u, miens, adv, porteur);
  // UNE PASSE DES NÔTRES EN ROUTE : le receveur va la chercher ; les autres prennent déjà leur poste autour de lui, au
  // lieu de foncer tous sur la rondelle (JP : *le positionnement des joueurs*). Ratée (elle file ailleurs ou meurt), on chasse.
  const receveur = !porteur && R.passeVers ? miens.find(m => m.id === R.passeVers) : null;
  const enRoute = receveur && hyp(R.vx, R.vy) > PASSE.vive && (receveur.x - R.x) * R.vx + (receveur.y - R.y) * R.vy > 0;
  if (enRoute && receveur === s) {
    const r = uneTemps(etat, s, but, u, adv, M); if (r) return r;
    // LA PASSE VIVE (18 déc. 2026) : il va au-devant d'elle, sur sa route, au lieu de l'attendre où elle était menée.
    const vr = hyp(R.vx, R.vy), t = ((s.x - R.x) * R.vx + (s.y - R.y) * R.vy) / (vr * vr);
    if (t > 0 && vr > BATON.laisse) {
      let x = R.x + R.vx * t;
      if (u(R.x) <= BLEUE) x = a * Math.min(u(x), avantLaBleue(s, a, MARGE_BLEUE));
      return retenir(s, a, R, vers(s, x, R.y + R.vy * t, 0.8));
    }
  }
  if (enRoute && receveur !== s) return soutenir(etat, s, a, but, u, miens, adv, receveur);
  return mettreEnEchec(etat, s, memo, adv, porteur, defendre(etat, s, memo, a, but, monBut, u, miens, adv, porteur));
}

/*
 * LA MISE EN JEU de l'IA : le bâton vers le coéquipier qu'elle vise - un défenseur derrière elle `versD` fois sur cent,
 * sinon l'ailier du côté de la bande -, sans le bouton : le moment de la chute, c'est ton avantage, le cercle qui se referme
 * (JP, 24 déc. 2026 ; jusque-là elle pressait à 0,15 s près d'une chute qu'elle connaissait). Sa force et le dé font le
 * reste (`MEJ`). Une fois par mise en jeu.
 */
const MISE = { versD: 0.75 };
function miseEnJeu(etat, s, memo, a, miens) {
  const M = etat.mej, P = M.point;
  if (memo.mejPour !== M) {
    memo.mejPour = M;
    // le dé qu'elle tirait pour son instant reste tiré, et jeté : le hasard du reste du match ne se décale pas (quatre scènes de
    // scripts/check_physique.mjs, la passe tenue, le tir sur réception, l'élan trop tôt et le bâton soulevé, suivent l'ordre des dés)
    etat.de();
    const autres = miens.filter(m => m !== s);
    const D = autres.filter(m => m.poste === 'D'), F = autres.filter(m => m.poste !== 'D');
    const bande = Math.sign(P.y) || 1;
    // le défenseur le plus près de l'axe derrière le point ; l'ailier le plus près de la bande
    const derriere = m => Math.abs(m.y - P.y) - (P.x - m.x) * a * 0.5;
    const versD = etat.de() < MISE.versD;
    const cible = (versD && D.length ? D.slice().sort((p, q) => derriere(p) - derriere(q))[0] : F.slice().sort((p, q) => (q.y - p.y) * bande)[0]) || autres[0];
    const dx = cible ? cible.x - P.x : -a, dy = cible ? cible.y - P.y : 0, d = hyp(dx, dy) || 1;
    memo.mejX = dx / d; memo.mejY = dy / d;
  }
  return { x: memo.mejX, y: memo.mejY };
}

/*
 * LE CHANGEMENT À LA VOLÉE (le lot 3) : la rondelle loin (dans leur moitié, hors de leur zone, et pas à eux), un
 * patineur sous `JAMBES.frais` dont le groupe (les avants, les défenseurs) passe en moyenne sous `JAMBES.volee` file
 * à la porte de son banc, si une ligne de ce groupe y attend avec `JAMBES.frais` ; le moteur le fait sortir à la porte
 * et entrer le remplaçant. Une fois parti, on y va, sauf si l'adversaire porte la rondelle chez nous. Le gardien remis
 * en jeu attend à la porte : le patineur le plus près (pas celui que tu joues) lui laisse sa place.
 */
/*
 * LE BON MOMENT (JP, 24 déc. 2026, au téléphone : *changements mal timés*). Mesuré : 38 fois par match un coéquipier partait au banc pendant
 * TA montée, et 42 % du temps dans leur zone, quelqu'un était en route vers la porte : tu attaquais à court. On ne part plus quand on
 * attaque (la rondelle à nous chez eux, ou le porteur qui file à `file` m/s passé notre bleue), sauf à moins de `mort` jambes ; celui
 * qui était parti revient, à plus de `porte` m du banc. On change quand la rondelle est à eux à `fond` m et plus du centre, ou qu'on
 * regroupe passé le centre (dès notre bleue, les couloirs de la zone neutre se vidaient : `check_formation`, 0,507) ; un groupe à la fois.
 */
const VOLEE_IA = { mort: 25, file: 2, porte: 5, fond: 12 };
function auBanc(etat, s, memo, a, miens, porteur) {
  const M = etat.match, R = etat.rondelle;
  if (!M || M.ronde || !etat.enJeu || etat.mej) return null;
  const porte = porteDuBanc(s.equipe), allerA = () => ({ ...vers(s, porte.x, porte.y, 0.6), banc: true });
  const Gd = etat.gardiens.find(g => g.equipe === s.equipe);
  if (Gd && Gd.retour) {
    const toi = etat.controles[s.equipe];
    const pres = miens.filter(m => m !== porteur && m.id !== toi).sort((p, q) => hyp(p.x - porte.x, p.y - porte.y) - hyp(q.x - porte.x, q.y - porte.y))[0];
    return pres === s ? allerA() : null;
  }
  const danger = porteur && porteur.equipe !== s.equipe && porteur.x * a < 0;
  const aNous = porteur ? porteur.equipe === s.equipe : !!R.dernier && R.dernier.equipe === s.equipe;
  const attaque = aNous && (R.x * a > BLEUE || (porteur && R.x * a > -BLEUE && porteur.vx * a > VOLEE_IA.file));
  if (memo.banc && (danger || s.jambes >= JAMBES.frais || (attaque && s.jambes > VOLEE_IA.mort && hyp(s.x - porte.x, s.y - porte.y) > VOLEE_IA.porte))) memo.banc = false;
  if (!memo.banc) {
    if (s.jambes >= JAMBES.frais || R.x * a <= (aNous ? 0 : porteur ? VOLEE_IA.fond : 0) || (attaque && s.jambes > VOLEE_IA.mort)) return null;
    const d = s.poste === 'D', groupe = miens.filter(m => (m.poste === 'D') === d);
    if (miens.some(m => (m.poste === 'D') !== d && m.memo && m.memo.banc)) return null;
    if (groupe.reduce((t, m) => t + m.jambes, 0) / Math.max(1, groupe.length) >= JAMBES.volee) return null;
    const E = etat.equipes[s.equipe], boxe = new Set(M.penalites.map(p => p.id));
    const par = id => etat.patineurs.find(p => p.id === id);
    const fraiche = E.lignes[d ? 'D' : 'F'].some(l => l.length && l.every(id => !par(id).surGlace && !boxe.has(id)) && l.reduce((t, id) => t + par(id).jambes, 0) / l.length >= JAMBES.frais);
    if (!fraiche) return null;
    memo.banc = true;
  }
  return allerA();
}

/* ---------- le porteur ---------- */
/*
 * PROTÉGER DANS LE COIN (le lot 3 ; JP veut un cycle qui vit) : au coin, pressé à `pres` m, sans passe, il tourne le dos
 * au poursuivant et file le long de la bande, lentement (le bâton à `lent` : sous `PROTEGE.vitesse`, la lame passe de
 * l'autre côté de son corps), `duree` s au plus, le temps qu'un coéquipier s'ouvre en haut.
 */
const COIN = { pres: 3.2, lent: 0.3, duree: 1.6, presse: 3.5 };   // `presse` : pressé à moins de ça, m, il cycle vers le haut de la bande
/*
 * LA FEINTE de l'IA : un seul défenseur devant lui, entre `pres` et `loin` m, personne d'autre à `seul` m : `part` fois sur
 * cent par décision ; jamais moins de `espace` s après la précédente.
 * Depuis le 17 déc. 2026 (*ce que l'autre fait décide*), il répond aussi : un adversaire à `FEINTE.pres` m dont le harpon ou la
 * charge est en cours, il feinte `repond` fois sur cent, un seul dé par geste (celui vu il y a moins de `memeGeste` s est déjà jugé).
 */
const FEINTE_IA = { pres: 1.8, loin: 3.4, seul: 5, part: 0.12, espace: 3, repond: 0.35, memeGeste: 0.15 };
/*
 * LE CYCLE (JP, 24 déc. 2026 : *je veux des vrais schémas de jeu genre cycling*). Mesuré avant, 60 matchs de l'IA contre l'IA : une
 * présence chez eux durait 1,5 s (médiane), et deux relais de suite sur la bande, une fois aux trois matchs. Le porteur fonçait dans
 * la défense placée. Maintenant, le chemin de l'enclave fermé, l'avant garde la rondelle le long de la bande (à `bande` m d'elle) :
 * il descend au coin (`bas` m de la ligne des buts), tourne, et remonte (jusqu'à `haut` m de la bleue). Pendant qu'il remonte, un
 * coéquipier descend derrière lui au coin (`dessous` m plus bas que lui, à `dedans` m de la bande : collé à elle, celui qui suit le porteur coupait la passe) ; pressé à `presse` m ou monté de `monte` m, il la lui laisse
 * et file au filet ; celui du filet descend à son tour. À chaque instant, l'enclave d'abord : la passe ouverte devant le filet, ou
 * lui-même quand le chemin s'ouvre (`marge` m). Au plus `duree` s, puis on attaque. Pressé, il patine à `allure` (la rondelle protégée).
 * Le même triangle se forme autour de toi : `sens` se lit alors dans ton patin (`vif` m/s).
 */
const CYCLE = { bande: 2, bas: 4.5, haut: 5, dessous: 4.5, dedans: 3.5, presse: 2.6, monte: 3.5, marge: 1.5, duree: 9, allure: 0.62, large: 5, entre: 2.5, tir: 8, vif: 1.5, relais: [2.8, 10], ouvert: 1.5 };
/* Le cycle de ce club, tenu à jour avec son porteur : { cote, sens (1 vers le fond, −1 il remonte), t0, u0, id }, ou rien. */
function cycleDe(etat, p, a) {
  const T = etat.cycle || (etat.cycle = {}), up = p.x * a, C = T[p.equipe];
  if (p.poste === 'D' || up < BLEUE + 1 || Math.abs(p.y) < CYCLE.entre) { if (C && up < BLEUE) T[p.equipe] = null; return null; }
  const cote = Math.sign(p.y), v = p.vx * a;
  if (!C || C.cote !== cote || etat.t - C.vu > 2.5) return (T[p.equipe] = { cote, sens: up > LIGNE_BUT - CYCLE.bas - 2 ? -1 : 1, t0: etat.t, vu: etat.t, u0: up, id: p.id });
  C.vu = etat.t;
  if (C.id !== p.id) Object.assign(C, { id: p.id, u0: up, sens: up > BLEUE + CYCLE.haut + 2 ? -1 : 1 });
  else if (etat.controles[p.equipe] === p.id) { if (Math.abs(v) > CYCLE.vif) C.sens = Math.sign(v); }
  else if (C.sens > 0 && up > LIGNE_BUT - CYCLE.bas) { C.sens = -1; C.u0 = up; }
  else if (C.sens < 0 && up < BLEUE + CYCLE.haut) { C.sens = 1; C.u0 = up; }
  return C;
}
/* Où l'attend son coéquipier : derrière lui au coin quand il remonte, plus haut sur la bande quand il descend. */
const relaisDuCycle = (C, p, a) => (C.sens < 0 ? { x: a * Math.min(LIGNE_BUT + 1.5, p.x * a + CYCLE.dessous), y: C.cote * (W / 2 - CYCLE.dedans) } : enHaut(p, a));
function cycler(etat, s, memo, a, but, u, miens, adv, pression) {
  const C = cycleDe(etat, s, a);
  if (!C || etat.t - C.t0 > CYCLE.duree) return null;
  const R = etat.rondelle, enclave = { x: but.x - a * 5.5, y: C.cote * 2 };
  if (couloirOuvert(s.x, s.y, enclave.x, enclave.y, adv, CYCLE.marge, 1, 0)) return null;   // le chemin est ouvert : il attaque
  const libre = m => Math.min(Infinity, ...adv.map(o => hyp(o.x - m.x, o.y - m.y)));
  const devant = miens.filter(m => m !== s && m.auSol <= 0 && hyp(but.x - m.x, m.y) < 10 && Math.abs(m.y) < 5 && u(m.x) < LIGNE_BUT - 0.5 && libre(m) > PASSE_IA.ouvert && passeSure(R, m, hyp(m.x - s.x, m.y - s.y), adv))
    .sort((p, q) => libre(q) - libre(p))[0];
  if (devant) return passerA(memo, s, devant);
  // LE RELAIS : à celui qui le suit au coin (ou qui l'attend en haut), le long de la bande.
  if (pression < CYCLE.presse || (C.sens < 0 && C.u0 - u(s.x) > CYCLE.monte)) {
    const ou = relaisDuCycle(C, s, a);
    const lui = ou && miens.filter(m => m !== s && m.auSol <= 0 && Math.sign(m.y) === C.cote && Math.abs(m.y) > CYCLE.large - 1 && libre(m) > CYCLE.ouvert)
      .map(m => ({ m, d: hyp(m.x - s.x, m.y - s.y) })).filter(o => o.d > CYCLE.relais[0] && o.d < CYCLE.relais[1] && couloirOuvert(R.x, R.y, o.m.x, o.m.y, adv, 0.8, 1, 0.15)).sort((p, q) => p.d - q.d)[0];
    if (lui) return passerA(memo, s, lui.m);
  }
  const pt = dansLaGlace(a * (C.sens > 0 ? LIGNE_BUT - 0.5 : BLEUE + CYCLE.haut - 1), C.cote * (W / 2 - CYCLE.bande));
  // le poursuivant sur sa route, sans relais : il lui tourne le dos (PROTÉGER, TENIR), il ne patine pas dedans
  if (pression < COIN.pres && adv.some(o => hyp(o.x - s.x, o.y - s.y) < COIN.pres && (o.x - s.x) * (pt.x - s.x) + (o.y - s.y) * (pt.y - s.y) > 0)) return null;
  const e = vers(s, pt.x, pt.y, 0.5), k = pression < CYCLE.presse + 1 ? CYCLE.allure : 1;
  memo.dirX = e.x; memo.dirY = e.y;
  return { ...e, x: e.x * k, y: e.y * k };
}
/*
 * AUX TIRS DE BARRAGE, L'ORDI FEINTE (31 déc. 2026) : il fonçait et tirait droit, un tir que le gardien arrête 97 fois sur cent ; une séance a
 * pris 149 tireurs, et la tienne était presque gagnée d'avance. Ton geste à toi (`mesure_maniement`) : à `des` m, la feinte (Y) d'un côté,
 * `attend` s, puis le tir de l'autre, penché de `vise`. Au bâton (d'un côté puis de l'autre), essayé : il dérivait trop large, 1 %.
 */
const BARRAGE = { des: [6, 8], attend: [0.25, 0.4], vise: [0.5, 1], travers: 0.6 };
const entre = (etat, [min, max]) => min + etat.de() * (max - min);
const JEU_IA = { loin: 9, pres: 4, part: 0.5, duree: 0.35, travers: 0.8 };
/*
 * L'AVANTAGE NUMÉRIQUE (le lot 6 ; mesuré, il ne valait rien : le club à cinq marquait 0,9 fois son rythme à forces
 * égales, le club à quatre aussi). En zone, le porteur lance de la pointe à travers l'écran — un coéquipier devant le
 * gardien, à `ecran` m de la ligne des buts, à moins de `pointe` m du filet, le couloir ouvert à `marge` m — `part` fois
 * sur cent par décision ; il cherche la passe d'un côté à l'autre (+`travers` à son choix), et passe dès `seuil` ; sinon il
 * tient le tour de la zone, à `tour` m de l'axe au moins, sans foncer dans la boîte.
 * LE DÉSAVANTAGE : le porteur la dégage au fond de sa zone ou de la neutre (permis), sauf seul devant ; sans elle, pas
 * d'échec avant : personne ne presse le porteur hors de notre zone (le plus près chasse la rondelle libre, s'il y est à
 * `libre` s), les autres attendent dans notre zone, les avants à `attente` m de la bleue.
 */
const AVANTAGE = { pointe: 16, ecran: 4, marge: 0.8, part: 0.25, travers: 0.6, seuil: 1.2, tour: 6, attente: 1.5, libre: 1 };
/*
 * LE 1-3-1 (24 déc. 2026, avec le cycle : de vrais schémas de jeu). Mesuré avant, 80 punitions de 24 s : une passe en zone par
 * avantage, 37 % du temps chez eux ; chacun avait un poste fixe, quel que soit le porteur, et le porteur lançait dès la pointe.
 * Un à la pointe, un à chaque demi-bande, un dans l'enclave, un devant le filet ; chacun prend le poste le plus près
 * (`partager`), le porteur tient le sien. La rondelle fait le tour : tenue `tient` s, ou pressée à `presse` m, elle va au
 * joueur ouvert le plus loin de la boîte ; elle revient à celui qui l'a donnée seulement s'il n'y a que lui (`retour`), et la passe
 * de travers, d'une demi-bande à l'autre, vaut `travers` m de plus. Le tir
 * vient de près (`tir` m du filet, à `axe` m de l'axe au plus), sur réception, ou de la pointe à travers l'écran.
 */
const TOUR = { pointe: 2, demi: 7, large: 7.5, enclave: 6.5, filet: 1.9, tient: 0.55, presse: 2.8, retour: 2.5, travers: 2, ligne: 1.1, libre: 2, tir: 8.5, axe: 5, bouge: 1.6 };
const postesDuTour = (a, cote) => [['DG', BLEUE + TOUR.pointe, 0], ['AG', LIGNE_BUT - TOUR.demi, -a * TOUR.large], ['DD', LIGNE_BUT - TOUR.demi, a * TOUR.large], ['C', LIGNE_BUT - TOUR.enclave, 0], ['AD', LIGNE_BUT - TOUR.filet, cote]]
  .map(([role, u, y]) => ({ role, x: a * u, y }));
/* Le poste de `s` : le porteur garde le plus près de lui, les autres se partagent le reste. */
function posteDuTour(s, a, miens, porteur) {
  const postes = postesDuTour(a, -Math.sign(porteur.y || 1));
  const sien = postes.slice().sort((p, q) => hyp(p.x - porteur.x, p.y - porteur.y) - hyp(q.x - porteur.x, q.y - porteur.y))[0];
  if (s === porteur) return sien;
  const libres = miens.filter(m => m !== porteur && !(m.memo && m.memo.banc)).slice(0, 4);
  const p = partager(libres.map(m => ({ id: m.id, x: m.x, y: m.y, role: m.memo && m.memo.role, naturel: naturelDe(m) })), postes.filter(q => q !== sien))[s.id];
  if (p) (s.memo || (s.memo = {})).role = p.role;
  return p || { x: s.x, y: s.y };
}
function faireLeTour(etat, s, memo, a, but, u, miens, adv, pression) {
  const R = etat.rondelle, T = etat.tour || (etat.tour = {}), tenue = etat.t - (memo.dernierePrise ?? etat.t);
  if (T.id !== s.id) { T.de = T.eq === s.equipe ? T.id : null; T.id = s.id; T.eq = s.equipe; }
  if (tenue > TOUR.tient || pression < TOUR.presse) {
    const libre = m => Math.min(OUVRIR.loin, ...adv.map(o => hyp(o.x - m.x, o.y - m.y)));
    const choix = miens.filter(m => m !== s && m.auSol <= 0 && u(m.x) > BLEUE + 1).map(m => ({ m, d: hyp(m.x - R.x, m.y - R.y), l: libre(m) }))
      .filter(o => o.d > PASSE_IA.pres && o.l > TOUR.libre && couloirOuvert(R.x, R.y, o.m.x, o.m.y, adv, TOUR.ligne) && passeSure(R, o.m, o.d, adv))
      .map(o => ({ m: o.m, note: o.l - (o.m.id === T.de ? TOUR.retour : 0) + (o.m.y * s.y < 0 && Math.abs(o.m.y) > 4 ? TOUR.travers : 0) + (hyp(but.x - o.m.x, o.m.y) < 9 ? 2 : 0) }))
      .sort((p, q) => q.note - p.note)[0];
    if (choix) return passerA(memo, s, choix.m);
  }
  const p = posteDuTour(s, a, miens, s), e = vers(s, p.x, p.y, 1);
  memo.dirX = e.x; memo.dirY = e.y;
  return e;
}
/*
 * LANCER ? (`LANCER_IA`) Le bon tir : à `bon` m du filet au plus (un club qui lançait, plus loin), à `lateral` m de l'axe au
 * plus, à `angle` rad au plus de l'axe du filet, le couloir ouvert (personne à `couloir` m de la ligne, sur ses `jusqua`
 * premiers). Il lance aussi à moins de `pres` m, ou pressé à `presse` m jusqu'à `presseLoin` m. Le coin : à `coinProf` m de
 * la ligne des buts, à plus de `coinLarge` m de l'axe. La charge du tir monte de `chargeMin` à `chargeMax` entre `chargeDe` et
 * `chargeDe` + `chargeSur` m. Le filet désert, du centre, personne à `vide` m de la ligne.
 */
const LANCER_IA = { bon: 11, lateral: 8, angle: 0.9, couloir: 1.1, jusqua: 0.75, pres: 6, presse: 2.2, presseLoin: 17, coinProf: 6, coinLarge: 4.5, chargeDe: 4, chargeSur: 14, chargeMin: 0.05, chargeMax: 0.9, vide: 1 };
// Près du filet, elle ne monte pas à `POIGNET.a` (js/physique.js) : c'est le poignet, sans charge ; de loin, le frappé.
const chargeDuTir = dBut => clamp((dBut - LANCER_IA.chargeDe) / LANCER_IA.chargeSur, LANCER_IA.chargeMin, LANCER_IA.chargeMax);
/*
 * LE CHASSEUR (`CHASSE_IA`), sur le porteur : il arrive à `arrivee` m en freinant ; contenant, à moins de `reculPres` m, il
 * patine à reculons dès que son bâton va vers son filet de plus de `reculCap`. Le porteur est `devant` lui à moins de ce
 * nombre de rad de son cap ; il est dans son dos au-delà de `dos` de la distance, et à moins de `dosPres` m il ralentit à
 * `dosLent` (la charge par-derrière, c'est deux minutes). Il soulève le bâton `leve` fois sur un, harponne à la portée plus
 * `harponMarge` m `harpon` fois sur un, et s'élance à `charge` m au plus (un club qui frappe, plus loin).
 */
const CHASSE_IA = { arrivee: 2.2, reculPres: 8, reculCap: 0.2, devant: 0.7, dos: 0.3, dosPres: 3.5, dosLent: 0.25, leve: 0.3, harponMarge: 0.3, harpon: 0.5, charge: 2.6, garde: 5 };
/*
 * LE TEMPS DE LECTURE (20 déc. 2026 ; JP, sur carte : *un court temps de lecture*, « moins arcade »). Mesuré avant : à la
 * réception d'une passe, un adversaire était sur le receveur en 0,28 s, et une possession durait 2,4 s (≈ 4,8 s dans
 * NHL 94). Pendant `duree` s après une prise (`s.priseT`, js/physique.js), le chasseur lit le jeu au lieu de foncer : il se
 * place entre le porteur et son filet, à la distance où il était, sans fermer l'écart ; déjà à `pres` m de lui, il presse
 * comme avant. Ni harpon ni mise en échec pendant la lecture — scripts/mesure_lecture.mjs.
 */
export const LECTURE = { duree: 0.45, pres: 1.6, approche: 1 };
/*
 * Celui qu'on lit, ou null : le porteur adverse qui l'a prise il y a moins de `duree` s ; ou, la passe en route, son receveur
 * quand on n'y sera pas avant elle (la couper reste permis). Déjà à `pres` m de lui, on presse comme avant. Mesuré : le
 * chasseur courait la passe et arrivait lancé à la réception (un adversaire à 2,5 m du receveur en 0,35 s, l'erre portant
 * ~2 m même en freinant) — lire seulement à la prise ne changeait rien.
 */
function lecture(etat, s, porteur, adv, tempsVers) {
  if (!LECTURE.duree) return null;
  const R = etat.rondelle;
  let lu = null;
  if (porteur) lu = porteur.equipe !== s.equipe && etat.t - (porteur.priseT ?? -Infinity) < LECTURE.duree * defenseDe(s) + aideA(etat, porteur).temps ? porteur : null;   // le bon défenseur lit, le faible se jette (le lot 5)
  else if (R.passeVers) {
    const r = adv.find(o => o.id === R.passeVers), v = hyp(R.vx, R.vy);
    if (r && v > 0.5 && tempsVers(s) > hyp(r.x - R.x, r.y - R.y) / v) lu = r;
  }
  return lu && hyp(lu.x - s.x, lu.y - s.y) > (porteur ? aideA(etat, porteur).pres || LECTURE.pres : LECTURE.pres) ? lu : null;
}
/*
 * PASSER ? (`PASSE_IA`) Chaque coéquipier debout, de `pres` à `loin` m, la ligne ouverte (`couloir` m) et sûre, pas hors-jeu,
 * reçoit une note : ouvert (personne à `ouvert` m), plus `avance` par mètre gagné vers le filet, moins `distance` par mètre de
 * passe, plus `presse` si le porteur est pressé à `pressePres` m, plus `enclave` dans l'enclave (à `enclaveD` m du filet)
 * ouvert, plus `travers` pour la transversale. Au-dessus de `plancher` seulement ; la passe part au-dessus de `seuil`
 * (pressé à `presseTenir` m, de `TENIR.seuil`), ou `hasard` fois sur cent.
 */
/*
 * LA POINTE (JP, 24 déc. 2026, sur carte : « Leur donner un vrai rôle ») : la rondelle à nous chez eux, à `fond` m et plus de leur
 * bleue, nos deux défenseurs tiennent la ligne, à `dedans` m d'elle et à `large` m de l'axe, chacun de son côté ; ils y sont une
 * passe ouverte (`passe`), et de là ils tirent dès que le couloir s'ouvre, sinon ils glissent le long de la ligne. Un adversaire
 * qui traîne à plus de `traine` m derrière la bleue garde le défenseur du côté faible avec lui. Avant, ils restaient en zone
 * neutre : un défenseur avait la rondelle chez eux moins d'une fois par match, et ses cotes ne servaient à rien.
 */
const SUIT = { fort: 8, faible: 14 };
const POINTE = { fond: 1.5, dedans: 1.8, large: 5.5, traine: 3, passe: 0.75, tir: 16.5, couloir: 0.9 };
const PASSE_IA = { plancher: 0.6, pres: 3, loin: 28, ouvert: 2.2, couloir: 1.3, avance: 0.12, distance: 0.02, presse: 0.6, pressePres: 2.5, enclave: 0.8, enclaveD: 14, travers: 0.7, seuil: 1.6, presseTenir: 3, hasard: 0.02 };
function meilleurePasse(s, R, a, but, u, miens, adv, pression, enAvantage) {
  let meilleur = null, score = PASSE_IA.plancher;
  for (const m of u(s.x) < -BLEUE ? [] : miens) {   // de notre zone, la sortie a déjà choisi : pas de passe forcée
    if (m === s || m.auSol > 0) continue;
    const d = hyp(m.x - s.x, m.y - s.y);
    if (d < PASSE_IA.pres || d > PASSE_IA.loin) continue;
    const ouvert = Math.min(Infinity, ...adv.map(o => hyp(o.x - m.x, o.y - m.y))) > PASSE_IA.ouvert;
    const ligne = couloirOuvert(R.x, R.y, m.x, m.y, adv, PASSE_IA.couloir) && passeSure(R, m, d, adv);
    if (!ligne) continue;
    const avance = u(m.x) - u(s.x);
    // La rondelle hors de la zone (la passe part de la lame : c'est elle qui compte), pas de passe à qui est déjà dedans,
    // ni à qui y sera quand elle arrivera (la passe est menée : elle entrerait après lui), ni vers la bleue quand un
    // coéquipier est dedans (ratée, elle y glisserait : le hors-jeu différé).
    const mene = u(m.x + m.vx * d / BATON.passe * 0.8);
    const versLaBleue = (m.x - s.x) * a > 0 && mene > BLEUE - 6 && unDesNotresDedans(s, miens, a, m);
    const horsJeu = Math.min(u(R.x), u(lame(s).x)) < BLEUE && (u(m.x) > BLEUE + 0.2 || mene > BLEUE - 1 || versLaBleue);
    if (horsJeu) continue;
    const dansEnclave = u(m.x) > BLEUE && hyp(but.x - m.x, but.y - m.y) < PASSE_IA.enclaveD;
    const transversale = dansEnclave && ouvert && Math.sign(m.y) !== Math.sign(s.y);
    const sc = (ouvert ? 1 : 0) + avance * PASSE_IA.avance - d * PASSE_IA.distance + (pression < PASSE_IA.pressePres ? PASSE_IA.presse : 0)
      + (ouvert ? STYLE_IA.passe * Math.max(trait(s, 'passeur'), trait(s, 'manieur')) : 0) + (dansEnclave && ouvert ? PASSE_IA.enclave + STYLE_IA.cible * trait(m, 'sniper') : 0) + (transversale ? PASSE_IA.travers : 0)
      + (m.poste === 'D' && s.poste !== 'D' && ouvert && avance < 0 && u(m.x) > BLEUE + 0.5 ? POINTE.passe - avance * PASSE_IA.avance : 0)
      + (enAvantage && ouvert && u(m.x) > BLEUE && Math.sign(m.y) !== Math.sign(s.y) ? AVANTAGE.travers : 0);
    if (sc > score) { score = sc; meilleur = m; }
  }
  return { meilleur, score };
}
/*
 * LES JEUX DESSINÉS (JP, 25 déc. 2026 : *l'IA en attaque pas assez créatif*). Mesuré (scripts/mesure_attaque.mjs) : l'ordinateur gardait
 * la rondelle 1,5 s chez l'autre, une demi-passe par présence, et la moitié finissaient par le même tir au bout de la même montée. En
 * entrant, à forces égales et quelqu'un devant lui, le porteur choisit maintenant un jeu parmi ceux que la glace permet, jamais deux
 * fois de suite le même ; les deux qui le jouent avec lui y vont tout de suite :
 *   laissee   il laisse la rondelle à celui qui suit et continue au filet, dans les jambes du gardien
 *   frein     il coupe à la bande, laisse passer la défense et attend le coéquipier qui arrive en retard dans le haut de l'enclave
 *   unedeux   il donne sur le côté et file au filet ; l'autre la lui remet si la ligne s'ouvre
 *   filet     il passe derrière le but, et deux coéquipiers se présentent devant
 *   pointe    il remet au défenseur à la ligne, et les avants voilent la vue
 *   fonce     tout droit, comme avant
 * `poids` : la chance de chacun ; `duree` : ce qu'on lui laisse, s ; après, ou la rondelle perdue, chacun reprend son poste ; `encore` s plus tard, toujours
 * chez l'autre, un autre jeu.
 */
const JEUX = { poids: { laissee: 1.2, frein: 1.2, unedeux: 1.2, filet: 0.8, pointe: 0.7, fonce: 0.5 }, duree: { laissee: 2.4, frein: 2.6, unedeux: 2.6, filet: 3.6, pointe: 2.4, fonce: 0 }, marge: 1.1, bande: 2.2, coupe: 3.5, suit: [2.5, 10], encore: 2.5 };
const ouverte = (R, m, adv) => m.auSol <= 0 && couloirOuvert(R.x, R.y, m.x, m.y, adv, JEUX.marge);
function choisirLeJeu(etat, s, u, miens, adv) {
  const E = etat.equipes[s.equipe], R = etat.rondelle, c = Math.sign(s.y || 1), J = { genre: 'fonce', qui: s.id, avec: null, cote: c, t0: etat.t, fin: etat.t };
  const devant = adv.filter(o => u(o.x) > u(s.x) - 0.5).length, autres = miens.filter(m => m !== s && m.auSol <= 0 && !(m.memo && m.memo.banc));
  if (!devant) return J;   // seul devant : il y va
  const loin = m => hyp(m.x - s.x, m.y - s.y), pres = l => l.sort((p, q) => loin(p) - loin(q))[0], F = autres.filter(m => m.poste !== 'D');
  const suit = pres(autres.filter(m => u(m.x) < u(s.x) - 1.5 && loin(m) > JEUX.suit[0] && loin(m) < JEUX.suit[1])), voisin = pres(F.filter(m => Math.abs(m.y - s.y) > 4 && u(m.x) > u(s.x) - 5 && loin(m) < 16)), D = pres(autres.filter(m => m.poste === 'D' && u(m.x) > 0));
  const avec = { laissee: suit, frein: suit || pres(F.slice()), unedeux: voisin, filet: F.length > 1 ? pres(F.slice()) : null, pointe: s.poste !== 'D' && D, fonce: s };
  const l = Object.keys(JEUX.poids).filter(k => avec[k] && k !== E.jeuDavant && (devant > 1 || ['unedeux', 'laissee', 'fonce'].includes(k)));   // un seul défenseur devant : on ne ralentit pas
  if (!l.length) return J;
  const poids = k => JEUX.poids[k] * (1 + STYLE_IA.jeux[k][1] * trait(s, STYLE_IA.jeux[k][0]));
  let de = etat.de() * l.reduce((t, k) => t + poids(k), 0), genre = l[l.length - 1];
  for (const k of l) { de -= poids(k); if (de <= 0) { genre = k; break; } }
  E.jeuDavant = genre;
  return { ...J, genre, avec: avec[genre].id, fin: etat.t + JEUX.duree[genre] };
}
const leJeu = (etat, eq) => { const J = etat.equipes[eq].jeu; return J && etat.t < J.fin && !etat.arret ? J : null; };
/* Le porteur joue le jeu choisi : son geste, ou null (le jeu est fini, ou c'est à lui de lire la suite). */
function jouerLeJeu(etat, s, memo, J, but, a, u, miens, adv) {
  const R = etat.rondelle, m = miens.find(q => q.id === (s.id === J.qui ? J.avec : J.qui)), t = etat.t - J.t0;
  const aller = (x, y) => { const p = dansLaGlace(x, y), e = vers(s, p.x, p.y, 1); memo.dirX = e.x; memo.dirY = e.y; return e; };
  if (s.id !== J.qui) {
    // l'une-deux : il la remet à celui qui file au filet, s'il est devant et seul sur sa ligne
    J.donnee = true;
    if (J.genre === 'unedeux' && s.id === J.avec && m && u(m.x) > BLEUE + 1 && hyp(but.x - m.x, m.y) < 9 && ouverte(R, m, adv)) return passerA(memo, s, m);
    return null;
  }
  if (J.donnee || !m) return null;
  if (J.genre === 'filet' && u(s.x) > LIGNE_BUT + 0.8) {
    // derrière le but : le premier qui se montre devant ; sinon il ressort de l'autre côté, la lame au poteau
    const la = miens.find(q => q !== s && u(q.x) > LIGNE_BUT - 9 && Math.abs(q.y) < 6 && ouverte(R, q, adv));
    return la ? passerA(memo, s, la) : s.y * J.cote > -2 ? aller(a * (LIGNE_BUT + 1.6), -J.cote * 3) : null;
  }
  if (J.genre === 'filet') return u(s.x) > LIGNE_BUT - 4 ? aller(a * (LIGNE_BUT + 1.6), J.cote * 3.2) : aller(a * (LIGNE_BUT - 1), J.cote * 7);
  if (J.genre === 'frein') {
    if (t > 0.6 && u(m.x) > BLEUE + 1 && u(m.x) > u(s.x) - 3 && ouverte(R, m, adv)) return passerA(memo, s, m);
    return aller(a * (BLEUE + JEUX.coupe), J.cote * (W / 2 - JEUX.bande));
  }
  if (ouverte(R, m, adv) && (J.genre !== 'pointe' || u(m.x) > BLEUE + 0.6) && (u(m.x) > BLEUE + 0.3 || u(R.x) > BLEUE + 1.2 && J.genre === 'laissee' && u(m.x) > BLEUE - 1)) return passerA(memo, s, m);
  return t > 1.4 ? null : aller(s.x + a * 3, s.y);
}
/* Où va un coéquipier pendant le jeu ; null : à son poste. */
function placeDuJeu(J, s, porteur, a) {
  const au = (loin, y) => ({ x: a * (LIGNE_BUT - loin), y });
  if (s === porteur) return null;
  if (porteur.id !== J.qui) J.donnee = true;   // la passe est partie
  if (s.id === J.qui) return J.donnee ? (J.genre === 'unedeux' ? au(3.5, -J.cote * 1.5) : J.genre === 'frein' ? null : au(2.6, J.cote * 0.8)) : null;
  if (s.id !== J.avec) return J.genre === 'filet' && s.poste !== 'D' ? au(6.5, J.cote * 2.5) : null;
  return J.genre === 'laissee' ? { x: porteur.x - a * 4, y: porteur.y * 0.7 } : J.genre === 'frein' ? au(7.5, -J.cote * 1.5) : J.genre === 'filet' ? au(4, -J.cote * 2) : null;
}
/*
 * TES COÉQUIPIERS JOUENT AVEC TOI (30 déc. 2026). Les jeux dessinés ne se choisissaient que quand l'ordinateur portait la rondelle : avec toi,
 * personne n'en jouait un. Ici c'est toi qui le choisis, en patinant ; les deux avants lisent ce que tu fais et y vont :
 *   la descente   tu fonces : un avant file au poteau éloigné, l'autre arrive en retard dans le haut de l'enclave
 *   le frein      tu ralentis à la bande : un devant le filet, l'autre entre dans l'enclave
 *   le filet      tu passes derrière le but ou au coin : deux se présentent devant, un par poteau
 * `tient` s : le même jeu tant que tu n'as pas vraiment changé d'idée ; `bouge` m : ils se démarquent autour de leur place au lieu d'y attendre.
 */
const AVEC_TOI = { lent: 5, large: 5.5, bas: 4, tient: 0.5, bouge: 3, places: { descente: [[2.8, -2.6], [9, -1]], frein: [[3, -1], [7.5, -2]], filet: [[4, -2.2], [6.5, 2.5]] } };
function placeAvecToi(etat, s, porteur, a, u, miens, adv) {
  const E = etat.equipes[s.equipe], av = miens.filter(m => m !== porteur && m.poste !== 'D' && m.auSol <= 0 && !(m.memo && m.memo.banc));
  if (av.length !== 2 || !av.includes(s) || miens.length !== adv.length || porteur.poste === 'D') return null;
  // tu remontes la bande : le relais au coin (`CYCLE`) passe devant
  const C = u(porteur.x) < LIGNE_BUT && Math.abs(porteur.y) > AVEC_TOI.large && cycleDe(etat, porteur, a);
  if (C && C.sens < 0) return null;
  let J = E.avecToi;
  if (!J || J.t !== etat.t) {
    const genre = u(porteur.x) > LIGNE_BUT - AVEC_TOI.bas ? 'filet' : Math.abs(porteur.y) > AVEC_TOI.large && hyp(porteur.vx, porteur.vy) < AVEC_TOI.lent ? 'frein' : 'descente';
    const garde = J && J.qui === porteur.id && etat.t - J.t < 0.1;
    J = garde && (J.genre === genre || etat.t - J.t0 < AVEC_TOI.tient) ? { ...J, t: etat.t } : { genre, qui: porteur.id, cote: Math.sign(porteur.y || 1), t0: etat.t, t: etat.t };
    const place = ([loin, y]) => ({ x: a * (LIGNE_BUT - loin), y: y * J.cote }), [p, q] = AVEC_TOI.places[J.genre].map(place), d = (m, c) => hyp(m.x - c.x, m.y - c.y);
    const [m, n] = av, droit = d(m, p) + d(n, q) - (J.pris && J.pris[m.id] === 0 ? 3 : 0), croise = d(m, q) + d(n, p) - (J.pris && J.pris[m.id] === 1 ? 3 : 0);
    J.pris = droit <= croise ? { [m.id]: 0, [n.id]: 1 } : { [m.id]: 1, [n.id]: 0 };
    J.places = [p, q]; E.avecToi = J;
  }
  // sauf au filet, un seul joue la place dangereuse : l'autre reste ton appui, près de toi (`APPUI`)
  if (J.genre !== 'filet' && J.pris[s.id] === 1) return null;
  return souvrir(etat, s, J.places[J.pris[s.id]], {}, porteur, adv, AVEC_TOI.bouge, 8);
}
function avecLaRondelle(etat, s, memo, a, but, u, miens, adv, M) {
  const R = etat.rondelle;
  const dBut = hyp(but.x - s.x, but.y - s.y);
  const pression = Math.min(Infinity, ...adv.map(o => hyp(o.x - s.x, o.y - s.y)));
  const enDesavantage = M && penalisesDe(etat, s.equipe) > penalisesDe(etat, autre(s.equipe));
  const enAvantage = M && penalisesDe(etat, autre(s.equipe)) > penalisesDe(etat, s.equipe);
  const fusillade = M && M.ronde;
  const couloir = couloirOuvert(R.x, R.y, but.x, but.y, adv, LANCER_IA.couloir, LANCER_IA.jusqua);
  // Les tirs de barrage, le tir de punition : foncer, puis tromper le gardien (`BARRAGE`).
  if (fusillade) {
    const B = fusillade.plan ||= { cote: etat.de() < 0.5 ? -1 : 1, des: entre(etat, BARRAGE.des), attend: entre(etat, BARRAGE.attend), vise: entre(etat, BARRAGE.vise) };
    if (B.t0 == null && dBut < B.des) { B.t0 = etat.t; return { x: a, y: -B.cote * BARRAGE.travers, feinte: true }; }
    if (B.t0 != null) {
      if (etat.t - B.t0 < B.attend) return { x: a, y: -s.y * 0.25 };
      const m = hyp(1, B.vise), x = a / m, y = B.cote * B.vise / m;
      memo.tir = { reste: 0.02, x, y }; memo.dirX = x; memo.dirY = y;
      return { x, y, tir: true };
    }
    const e = vers(s, but.x - a * 4, (etat.de() - 0.5) * 2);
    memo.dirX = e.x; memo.dirY = e.y;
    return e;
  }
  // LE FILET DÉSERT (JP, 30 déc. 2026) : passé le centre (avant, ce serait un dégagement refusé), la ligne libre jusqu'au filet, il
  // tire. Avant, il entrait, cyclait et cherchait l'enclave comme si le gardien y était.
  if (filetVide(etat, a) && u(R.x) > 0.5 && u(lame(s).x) < LIGNE_BUT - 0.05 && couloirOuvert(R.x, R.y, but.x, but.y, adv, LANCER_IA.vide)) return charger(memo, s, but, a, chargeDuTir(dBut), etat);
  // LE JEU DESSINÉ (`JEUX`), choisi en entrant ; la rondelle ressortie ou à l'autre club, il s'oublie.
  const E = etat.equipes[s.equipe]; etat.equipes[autre(s.equipe)].jeu = null;
  if (u(etat.rondelle.x) < BLEUE) E.jeu = null;
  else if (!enAvantage && !enDesavantage && miens.length === adv.length) {
    if (E.jeu && etat.t > E.jeu.fin + JEUX.encore) E.jeu = null;
    if (s.poste !== 'D') E.jeu ||= choisirLeJeu(etat, s, u, miens, adv);   // le défenseur, lui, tient sa pointe (`POINTE`)
    const J = leJeu(etat, s.equipe), c = J && jouerLeJeu(etat, s, memo, J, but, a, u, miens, adv);
    if (c) return c;
  }
  // LANCER ? La qualité du tir : la distance ET l'angle. Jamais de sa moitié, sauf en désavantage.
  const deSaMoitie = u(s.x) < 0, fini = M && M.reste < 3;
  const peutLancer = !deSaMoitie || enDesavantage;
  const lateral = Math.abs(s.y);
  const angleFilet = Math.abs(Math.atan2(s.y, but.x - s.x));
  // Un club qui lançait (son style) tire de plus loin.
  const loin = 1 + STYLE.tir * styleDe(etat, s.equipe).tir;
  // LE SNIPER TENTE PLUS (JP, 23 déc. 2026 : *des joueurs différents* ; `SNIPER`) : plus de travers, un peu plus loin. Pas « le bon
  // tireur lance de plus loin » (× son Tir, la branche 7bb68024) : essayé, ses clubs forts marquaient moins (de plus loin, de moins
  // bons tirs) et battaient les faibles 79 % du temps au lieu de 88.
  const sn = SNIPER.ia * (s.p.sniper || 0);
  const bonTir = dBut < LANCER_IA.bon * loin * (1 + sn / 3) && lateral < LANCER_IA.lateral * (1 + sn) && couloir && angleFilet < LANCER_IA.angle * (1 + sn);
  // Au coin, pressé, il ne lance pas de là (le lot 3) : il protège, le temps du cycle.
  const enCoin = u(s.x) > LIGNE_BUT - LANCER_IA.coinProf && Math.abs(s.y) > LANCER_IA.coinLarge;
  // La lame derrière la ligne des buts, le tir n'irait que dans le dos du filet : on le contourne d'abord (plus bas).
  const derriereLigne = u(lame(s).x) > LIGNE_BUT - 0.05;
  // SEUL DEVANT LE GARDIEN (JP, 18 déc. 2026 : *que le bâton, de gauche à droite, trompe le gardien*) : de `loin` à `pres` m du
  // filet, personne entre lui et le filet, il porte la rondelle d'un côté `duree` s (`part` fois sur cent, une fois par
  // échappée), le bâton penché de `travers` ; puis il tire, du côté que le gardien ouvre (`charger`). Le même bâton que toi.
  const seulDevant = u(s.x) > BLEUE && dBut < JEU_IA.loin && dBut > JEU_IA.pres && !adv.some(o => u(o.x) > u(s.x) && hyp(o.x - s.x, o.y - s.y) < dBut);
  if (!seulDevant) memo.jeu = null;
  else {
    if (memo.jeu === undefined || memo.jeu === null) memo.jeu = etat.de() < JEU_IA.part ? { cote: etat.de() < 0.5 ? -1 : 1, fin: etat.t + JEU_IA.duree } : false;
    if (memo.jeu && etat.t < memo.jeu.fin) {
      const dx = but.x - s.x, dy = but.y - s.y, d = hyp(dx, dy) || 1, k = memo.jeu.cote * JEU_IA.travers;
      return { x: dx / d - dy / d * k, y: dy / d + dx / d * k };
    }
  }
  const auTour = enAvantage && u(s.x) > BLEUE + 1 && miens.length > adv.length;   // en avantage, on s'installe : seul le bon tir part (`TOUR`)
  const aCycler = s.poste !== 'D' && !enAvantage && !enDesavantage && u(s.x) > BLEUE + 1;   // de la bande, pressé, il ne lance pas dans les jambes : il cycle
  const pose = dBut < LANCER_IA.pres || fini || etat.t - (s.priseT ?? -Infinity) >= PATIENCE.tir;
  if (peutLancer && pose && !derriereLigne && ((bonTir && !(aCycler && dBut > CYCLE.tir && lateral > CYCLE.entre) && !(auTour && (dBut > TOUR.tir || lateral > TOUR.axe))) || dBut < LANCER_IA.pres || (pression < LANCER_IA.presse && dBut < LANCER_IA.presseLoin * loin && couloir && u(s.x) > BLEUE && !enCoin && !auTour && !(aCycler && lateral > CYCLE.entre)))) {
    const charge = chargeDuTir(dBut);
    return charger(memo, s, but, a, charge, etat);
  }
  // L'AVANTAGE NUMÉRIQUE : le tir de la pointe, à travers l'écran (`AVANTAGE`).
  if (enAvantage && u(s.x) > BLEUE && dBut < AVANTAGE.pointe && !enCoin
    && miens.some(m => m !== s && u(m.x) > LIGNE_BUT - AVANTAGE.ecran && Math.abs(m.y) < 2.5)
    && couloirOuvert(R.x, R.y, but.x, but.y, adv, AVANTAGE.marge, 0.75) && etat.de() < AVANTAGE.part) {
    return charger(memo, s, but, a, chargeDuTir(dBut), etat);
  }
  if (auTour) return faireLeTour(etat, s, memo, a, but, u, miens, adv, pression);
  // LE TIR DE LA POINTE (`POINTE`) : le défenseur, le couloir ouvert devant sa lame.
  const aLaPointe = s.poste === 'D' && !enAvantage && u(s.x) > BLEUE && u(s.x) < BLEUE + 6 && !enCoin;
  if (aLaPointe && dBut < POINTE.tir * (1 + STYLE_IA.pointe * trait(s, 'offensif')) && couloirOuvert(R.x, R.y, but.x, but.y, adv, POINTE.couloir, 0.6)) return charger(memo, s, but, a, chargeDuTir(dBut), etat);
  // LE DÉSAVANTAGE : de sa zone ou de la neutre, la rondelle au fond, dans le coin le moins gardé (permis), sauf seul devant.
  if (enDesavantage && u(s.x) < BLEUE - 1 && adv.some(o => u(o.x) > u(s.x) - 1)) {
    const coin = adv.filter(o => o.y > 0).length < adv.filter(o => o.y < 0).length ? 1 : -1;
    const fond = { x: a * (LIGNE_BUT + 1.5), y: coin * (W / 2 - 2) };
    const r = lancerVers(memo, s, fond);
    if (r) return r;
    const e = vers(s, fond.x, fond.y, 1);
    memo.dirX = e.x; memo.dirY = e.y;
    return e;
  }
  // LE CYCLE (`CYCLE`) : le chemin de l'enclave fermé, à forces égales ; avant le reste, qui fonçait.
  if (!enAvantage && !enDesavantage) { const c = cycler(etat, s, memo, a, but, u, miens, adv, pression); if (c) return c; }
  // DERRIÈRE LE FILET : chercher une passe devant (l'enclave, le devant du filet) ou ressortir de l'autre côté.
  // (Pressé au coin, c'est le cycle et la protection d'en bas qui jouent.)
  const derriere = u(s.x) > LIGNE_BUT - 2.5 && (dBut > 4 || derriereLigne) && !(enCoin && pression < COIN.pres);
  if (derriere) {
    for (const m of miens) {
      if (m === s || m.auSol > 0) continue;
      const ouvert = Math.min(Infinity, ...adv.map(o => hyp(o.x - m.x, o.y - m.y))) > 2.5;
      if (!ouvert) continue;
      const devantFilet = u(m.x) > BLEUE && hyp(but.x - m.x, but.y - m.y) < 10 && Math.abs(m.y) < 6;
      if (devantFilet && couloirOuvert(R.x, R.y, m.x, m.y, adv, 1.3)) {
        const dx = m.x - s.x, dy = m.y - s.y, d = hyp(dx, dy) || 1;
        memo.dirX = dx / d; memo.dirY = dy / d;
        return { x: dx / d, y: dy / d, passe: true };
      }
    }
    // LE CONTOURNEMENT DU FILET (`CONTOUR`, js/physique.js) : le gardien pas encore au poteau de l'autre côté, on y file,
    // la lame au ras du poteau, et le tir de près part de là ; sinon on ressort de l'autre côté.
    const cote = -Math.sign(s.y || 1), Gd = etat.gardiens.find(g => g.sens === a && !g.retire);
    const cible = Gd && Gd.y * cote < CONTOUR_IA && u(s.x) > LIGNE_BUT ? { x: a * (LIGNE_BUT - 0.5), y: cote * 1.6 } : { x: but.x - a * 5, y: cote * 5 };
    const e = vers(s, cible.x, cible.y, 1);
    memo.dirX = e.x; memo.dirY = e.y;
    return e;
  }
  // LA SORTIE DE ZONE, de notre zone.
  if (u(s.x) < -BLEUE) {
    const r = sortieDeZone(etat, s, memo, a, u, miens, adv, pression);
    if (r) return r;
  }
  // LE CYCLE : dans le coin, pressé, sans tir, on la remonte le long de la bande au coéquipier qui attend en haut.
  if (enCoin && pression < COIN.presse) {
    const haut = miens.find(m => m !== s && m.auSol <= 0 && Math.sign(m.y) === Math.sign(s.y) && Math.abs(m.y) > 5 && u(m.x) < u(s.x) - 2.5 && u(m.x) > BLEUE + 1
      && Math.min(Infinity, ...adv.map(o => hyp(o.x - m.x, o.y - m.y))) > 2 && couloirOuvert(R.x, R.y, m.x, m.y, adv, 1.1));
    if (haut) return passerA(memo, s, haut);
  }
  // PROTÉGER : au coin, pressé, sans passe : dos au poursuivant, le long de la bande, lentement.
  if (enCoin && pression < COIN.pres) {
    if (!(memo.protegeDepuis > etat.t - 0.2 - COIN.duree)) memo.protegeDebut = etat.t;
    memo.protegeDepuis = etat.t;
    if (etat.t - memo.protegeDebut < COIN.duree) {
      const o = adv.slice().sort((p, q) => hyp(p.x - s.x, p.y - s.y) - hyp(q.x - s.x, q.y - s.y))[0];
      let ex = s.x - o.x, ey = s.y - o.y;
      // le long de la bande : ce qui pousse dans la bande ne compte pas
      if (Math.abs(s.y) > W / 2 - 2.5 && ey * Math.sign(s.y) > 0) ey = 0;
      if (u(s.x) > LIGNE_BUT + 1.5 && ex * a > 0) ex = 0;
      const m = hyp(ex, ey) || 1;
      memo.dirX = ex / m; memo.dirY = ey / m;
      return { x: ex / m * COIN.lent, y: ey / m * COIN.lent };
    }
  }
  // LA FEINTE : un seul défenseur devant, à portée de son harpon.
  // Un seul dé par geste adverse (18 déc. 2026) : tiré à chaque décision de l'élan, `repond` faisait 52 feintes sur 60 charges.
  const geste = adv.find(o => (o.harpon > 0 || o.elan > 0) && hyp(o.x - s.x, o.y - s.y) < FEINTE.pres);
  if (geste) {
    const neuf = !(memo.gesteVu === geste.id && etat.t - memo.gesteT < FEINTE_IA.memeGeste);
    memo.gesteVu = geste.id; memo.gesteT = etat.t;
    if (neuf && s.feinteRepos <= 0 && !s.aBout && etat.de() < FEINTE_IA.repond) return { x: Math.cos(s.cap), y: Math.sin(s.cap), feinte: true };
  }
  if (s.feinteRepos <= 0 && !s.aBout && etat.t - s.feinteT >= FEINTE_IA.espace && u(s.x) > -BLEUE) {
    const devant = adv.filter(o => { const dx = o.x - s.x, dy = o.y - s.y, d = hyp(dx, dy); return d < FEINTE_IA.seul && dx * Math.cos(s.cap) + dy * Math.sin(s.cap) > 0.5 * d; });
    const proches = adv.filter(o => hyp(o.x - s.x, o.y - s.y) < FEINTE_IA.seul);
    const d0 = devant.length ? hyp(devant[0].x - s.x, devant[0].y - s.y) : 0;
    if (devant.length === 1 && proches.length === 1 && d0 > FEINTE_IA.pres && d0 < FEINTE_IA.loin && etat.de() < FEINTE_IA.part) {
      return { x: Math.cos(s.cap), y: Math.sin(s.cap), feinte: true };
    }
  }
  // PASSER ? La transversale pour le tir sur réception, un coéquipier ouvert et bien placé (de notre zone, la sortie
  // a déjà choisi : pas de passe forcée).
  const { meilleur, score } = meilleurePasse(s, R, a, but, u, miens, adv, pression, enAvantage);
  if (meilleur && (score > (enAvantage ? AVANTAGE.seuil : PASSE_IA.seuil) || (pression < PASSE_IA.presseTenir && score > TENIR.seuil) || etat.de() < PASSE_IA.hasard)) {
    const dx = meilleur.x - s.x, dy = meilleur.y - s.y, d = hyp(dx, dy) || 1;
    memo.dirX = dx / d; memo.dirY = dy / d;
    return { x: dx / d, y: dy / d, passe: true };
  }
  // TENIR LA RONDELLE : pressé, sans passe sûre, hors de notre zone : dos au presseur, lentement (`PROTEGE`), le temps
  // qu'un coéquipier s'ouvre ; puis on repart.
  if (pression < TENIR.pres && u(s.x) > -BLEUE && u(s.x) < BLEUE && !enCoin) {
    if (!(memo.tientDepuis > etat.t - 0.2 - TENIR.duree)) memo.tientDebut = etat.t;
    memo.tientDepuis = etat.t;
    if (etat.t - memo.tientDebut < TENIR.duree) {
      const o = adv.slice().sort((p, q) => hyp(p.x - s.x, p.y - s.y) - hyp(q.x - s.x, q.y - s.y))[0];
      let ex = s.x - o.x, ey = s.y - o.y;
      if (Math.abs(s.y) > W / 2 - 2.5 && ey * Math.sign(s.y) > 0) ey = 0;
      // jamais vers notre filet : on tient la glace gagnée
      if (ex * a < 0) ex *= 0.3;
      const m = hyp(ex, ey) || 1;
      memo.dirX = ex / m; memo.dirY = ey / m;
      return { x: ex / m * COIN.lent, y: ey / m * COIN.lent };
    }
  }
  // LE LANCER AU FOND quand la bleue est bouchée : dans le coin le moins gardé, puis la course.
  const devantLaBleue = u(s.x) > 0.5 && u(s.x) < BLEUE - 0.5;
  const bouchee = adv.filter(o => u(o.x) > u(s.x) && u(o.x) > BLEUE - FOND.avant && u(o.x) < BLEUE + FOND.dedans && Math.abs(o.y - s.y) < FOND.couloir).length >= FOND.bouchee;
  if (devantLaBleue && bouchee && !enDesavantage && !unDesNotresDedans(s, miens, a) && etat.de() < FOND.part) {
    const gardes = c => adv.filter(o => Math.sign(o.y) === c && u(o.x) > BLEUE).length;
    const coin = gardes(-1) < gardes(1) ? -1 : gardes(1) < gardes(-1) ? 1 : (Math.sign(s.y) || 1);
    const r = lancerVers(memo, s, { x: a * (LIGNE_BUT + 1.5), y: coin * (W / 2 - 2) });
    if (r) return r;
  }
  // PATINER : vers le filet par le côté le plus libre ; derrière le filet, on ressort devant.
  let cible;
  // Un coéquipier déjà dans la zone : on n'entre pas (le hors-jeu), on tient la bleue le long de la bande le temps qu'il
  // ressorte. C'est la rondelle qui compte, pas le porteur : reprise juste hors de la zone, on ressort avec elle.
  const unDedans = u(R.x) < BLEUE && u(R.x) > BLEUE - 6 - distanceDArret(Math.max(0, s.vx * a)) && miens.some(m => m !== s && u(m.x) > BLEUE + 0.25);
  // La lame est devant lui : c'est elle, pas son corps, qui doit rester hors de la zone.
  if (unDedans) cible = { x: a * Math.min(BLEUE - 1.5 - BATON.lame[0], avantLaBleue(s, a, 1 + BATON.lame[0])), y: Math.sign(s.y || 1) * 9 };
  else if (u(s.x) > LIGNE_BUT - 1) cible = { x: but.x - a * 4, y: Math.sign(s.y || 1) * 5 };
  else if (u(s.x) < BLEUE) {
    if (memo.cote == null || etat.t - (memo.coteT || -9) > 2) {
      const gauche = adv.filter(o => o.y < 0).length, droite = adv.length - gauche;
      memo.cote = gauche === droite ? (s.y < 0 ? -1 : 1) : (gauche < droite ? -1 : 1);
      memo.coteT = etat.t;
    }
    cible = { x: a * (BLEUE + 4), y: memo.cote * 7 };
  } else if (enAvantage) {
    // En avantage, en zone : il ne fonce pas dans la boîte ; il tient le tour de la zone (la pointe, la demi-bande), le
    // temps que la passe d'un côté à l'autre ou le tir à travers l'écran s'ouvre.
    cible = { x: a * clamp(u(s.x), BLEUE + 1.5, LIGNE_BUT - 5), y: (Math.sign(s.y) || 1) * Math.max(Math.abs(s.y), AVANTAGE.tour) };
  } else if (aLaPointe) {
    // À la pointe : il ne descend pas, il glisse le long de la ligne vers le côté le moins gardé.
    const pres = adv.slice().sort((p, q) => hyp(p.x - s.x, p.y - s.y) - hyp(q.x - s.x, q.y - s.y))[0];
    cible = { x: a * (BLEUE + POINTE.dedans), y: clamp(s.y + (pres && pres.y > s.y ? -4 : 4), -POINTE.large, POINTE.large) };
  } else {
    // En zone : couper vers l'enclave en contournant les défenseurs.
    const coteY = Math.sign(s.y || (etat.de() < 0.5 ? -1 : 1));
    cible = { x: but.x - a * 5.5, y: coteY * clamp(Math.abs(s.y) - 1.5, 0, 3) };
    for (const o of adv) {
      const dx = o.x - s.x, dy = o.y - s.y, d = hyp(dx, dy);
      if (d < 3.5 && dx * a > 0) { cible.y = s.y + (dy > 0 ? -4 : 4); cible.x = s.x + a * 3; break; }
    }
  }
  cible = dansLaGlace(cible.x, cible.y);
  const e = vers(s, cible.x, cible.y, 1);
  memo.dirX = e.x; memo.dirY = e.y;
  return e;
}
/*
 * LA PASSE SÛRE (7 nov. 2026 ; JP : *moins ping pong, plus réfléchi*). Mesuré (check_possession) : 39 % des possessions
 * finissaient sur une passe perdue, 70 % des passes partaient sous pression. Le couloir se lisait sur les adversaires
 * où ils sont ; il se lit maintenant où ils seront quand la rondelle passera (leur vitesse, `avance` de ce temps), à
 * `marge` m de la ligne (la lame et le bras). Pressé, le porteur ne passe plus qu'à un coéquipier ouvert (`seuil`) ;
 * sinon il TIENT : dos au presseur, lentement (la rondelle passe de l'autre côté du corps, `PROTEGE`), `duree` s au plus.
 */
const TENIR = { pres: 2.4, duree: 1.2, seuil: 1.3, marge: 1.6, avance: 0.7 };
function passeSure(R, m, d, adv) {
  const t = d / BATON.passe;
  return couloirOuvert(R.x, R.y, m.x, m.y, adv.map(o => ({ x: o.x + o.vx * t * TENIR.avance, y: o.y + o.vy * t * TENIR.avance })), TENIR.marge, 1.05, 0.05);
}
/* Une passe à `m` : le bâton vers lui. */
function passerA(memo, s, m) {
  // De la lame, pas du corps : le moteur donne la passe à celui que le bâton pointe au plus près (16 déc. 2026).
  const lm = lame(s), dx = m.x - lm.x, dy = m.y - lm.y, d = hyp(dx, dy) || 1;
  memo.dirX = dx / d; memo.dirY = dy / d;
  return { x: dx / d, y: dy / d, passe: true };
}
/*
 * Un lancer vers un point, hors de la zone d'attaque (là, le tir part où pointe le bâton) : un tir du poignet, à condition
 * que le point soit dans ce que le bâton peut viser de son cap (`BATON.visee`) ; sinon rien, il tourne d'abord.
 */
function lancerVers(memo, s, cible) {
  const dx = cible.x - s.x, dy = cible.y - s.y, d = hyp(dx, dy) || 1;
  if (Math.abs(plier(Math.atan2(dy, dx) - s.cap)) > BATON.visee) return null;
  memo.tir = { reste: 0.03, x: dx / d, y: dy / d };
  memo.dirX = dx / d; memo.dirY = dy / d;
  return { x: dx / d, y: dy / d, tir: true };
}
/* Le segment d'une passe croise-t-il le filet qu'on défend (sa boîte, `SORTIE.filet` m autour) ? En x vers l'attaque. */
function croiseSonFilet(x0, y0, x1, y1) {
  const fond = -(LIGNE_BUT + FILET.profond) - SORTIE.filet, devant = -LIGNE_BUT + SORTIE.filet, demi = FILET.large / 2 + SORTIE.filet;
  // échantillonné aux 0,25 m : la boîte fait un mètre de profond
  const d = hyp(x1 - x0, y1 - y0) || 1e-9, n = Math.ceil(d / 0.25);
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n; if (x > fond && x < devant && Math.abs(y) < demi) return true; }
  return false;
}
/* La sortie de zone (`SORTIE`) : attendre derrière le filet, la passe à l'ailier sur la bande ou au centre, le dégagement. */
// LA RELANCE (JP, 24 déc. 2026 : « Leur donner un vrai rôle ») : le défenseur bon passeur trouve l'ailier plus loin, passé le centre, `parPoint` m par point de Passe au-dessus de 10.
const RELANCE_D = { parPoint: 0.6, max: 6 };
function sortieDeZone(etat, s, memo, a, u, miens, adv, pression) {
  const R = etat.rondelle;
  const derriere = u(s.x) < -(LIGNE_BUT - 0.3);
  if (memo.sortiePour !== memo.dernierePrise) { memo.sortiePour = memo.dernierePrise; memo.sortieT = etat.t; }
  const loin = s.poste === 'D' ? Math.max(0, Math.min(RELANCE_D.max, (coteDePasse(s.p) - 10) * RELANCE_D.parPoint)) : 0;
  let meilleur = null, score = 0, parSonFilet = false;
  for (const m of miens) {
    if (m === s || m.auSol > 0) continue;
    const avance = u(m.x) - u(s.x);
    if (avance < 1.5 || u(m.x) > loin) continue;
    const ouvert = Math.min(Infinity, ...adv.map(o => hyp(o.x - m.x, o.y - m.y)));
    // le couloir ouvert dès la lame : un adversaire tout près de lui sur la ligne coupe la passe aussi
    if (ouvert < SORTIE.ouvert || !couloirOuvert(R.x, R.y, m.x, m.y, adv, 1.4, 1, 0)) continue;
    // … et jamais à travers son propre filet : de derrière, la passe qui le croise s'y arrête (16 déc. 2026).
    if (croiseSonFilet(u(R.x), R.y, u(m.x), m.y)) { parSonFilet = true; continue; }
    const sc = 0.2 * Math.min(ouvert, 6) + (Math.abs(m.y) > SORTIE.largeBande ? SORTIE.bande : 0) + (m.poste === 'C' && Math.abs(m.y) < 5 ? SORTIE.centre : 0)
      + 0.03 * avance - 0.02 * hyp(m.x - s.x, m.y - s.y);
    if (sc > score) { score = sc; meilleur = m; }
  }
  // Derrière son filet, libre : il attend que les siens se placent.
  if (derriere && pression > SORTIE.attenteLibre && etat.t - memo.sortieT < SORTIE.attente) return { x: 0, y: 0 };
  if (meilleur) return passerA(memo, s, meilleur);
  // CACHÉ PAR SON FILET (23 déc. 2026, le patin qui glisse moins) : derrière lui, toutes les passes le croisent ; il sort par le
  // côté où il penche, à hauteur de sa ligne. Avant, il poussait dans le dos de son filet, et la glisse seule l'en décollait.
  if (derriere && parSonFilet && pression >= SORTIE.presse) return vers(s, -a * (LIGNE_BUT - 0.5), (Math.sign(s.y) || 1) * (FILET.large / 2 + 1.5), 1);
  if (pression >= SORTIE.presse) return null;
  // Pressé, personne d'ouvert : le dégagement le long de la bande, vers l'ailier de ce côté même couvert (la passe
  // soulevée passe le bâton) ; en désavantage, le dégagement est permis : au fond.
  const cote = Math.sign(s.y) || 1;
  const ailier = miens.find(m => m !== s && m.poste !== 'D' && Math.sign(m.y) === cote && Math.abs(m.y) > 4 && u(m.x) > u(s.x) + 2);
  if (ailier) {
    // LA PASSE PAR LA BANDE (`BANDE_PASSE`, js/physique.js) : la ligne vers lui barrée, le bâton vers son reflet dans la bande.
    const P = miroirDeBande(s.x, s.y, ailier, cote * (W / 2 - 0.04));
    if (P.ok && !couloirOuvert(s.x, s.y, ailier.x, ailier.y, adv, 1.3) && couloirOuvert(s.x, s.y, P.xh, cote * W / 2, adv, 1.3)) return passerA(memo, s, P);
    return passerA(memo, s, ailier);
  }
  const M = etat.match, enDesavantage = M && penalisesDe(etat, s.equipe) > penalisesDe(etat, autre(s.equipe));
  if (enDesavantage) return lancerVers(memo, s, { x: a * 1, y: cote * (W / 2 - 0.8) });
  return null;
}
/*
 * CE QUE VAUT CHAQUE CHOIX (JP, 29 déc. 2026 : *l'ordinateur devrait toujours prendre décision logique selon la situation, bonne ou mauvaise
 * selon ses cotes off et def*). La valeur attendue d'une possession : chez eux, tirer vaut ses chances de but, passer vaut les chances du
 * receveur fois celles que la passe se rende, moins ce que coûte une rondelle perdue, garder vaut `garde`. Les chances viennent du moteur,
 * pas d'une opinion : deux régressions logistiques sur 96 matchs de l'IA contre l'IA (6 000 tirs, 18 000 passes), dans l'ordre de `traits`
 * plus bas. `VALEUR.tir` : la distance, l'angle, la ligne libre, le gardien qui glisse, son Tir, le presseur ; `VALEUR.passe` : la distance,
 * la ligne libre, le receveur libre, le presseur, son Jeu.
 *
 * Le jeu d'avant (`avecLaRondelle`) propose, ceci corrige : il ne tire pas quand un coéquipier a nettement mieux, il ne garde ni ne passe une
 * vraie chance. CE QU'IL VOIT dépend de lui (le choix bruité, la réponse quantale de McKelvey et Palfrey) : à chaque lecture (`lit` s), chaque
 * valeur se voit fausse, d'une part `flou` ÷ sa cote. Un 20 prend presque toujours le meilleur choix, un 4 se trompe souvent. Le même pour
 * les deux clubs ; seul le joueur que tu tiens n'y passe pas.
 */
const VALEUR = { tir: [-2.44, -0.17, -0.73, 0.34, 0.4, 0.54, 0.14], passe: [0.57, -0.075, 0.32, 0.31, 0.1, 0.66], reception: 0.6, garde: 0.045, perte: 0.03, flou: [0.1, 0.75], lit: 0.5, mieux: 1.25, net: 0.02, tente: 0.09, angle: 1.8 };
const chance = (w, x) => 1 / (1 + Math.exp(-w.reduce((n, k, i) => n + k * (i ? x[i - 1] : 1), 0)));
/* La place libre autour d'une ligne : l'adversaire le plus près d'elle, en m. */
function degagee(x0, y0, x1, y1, adv) {
  let m = 9;
  for (const o of adv) { const { t, ecart } = surLaLigne(o.x, o.y, x0, y0, x1, y1); if (t > 0.05 && t < 1) m = Math.min(m, ecart); if (o.garde) { const b = lame(o), q = surLaLigne(b.x, b.y, x0, y0, x1, y1); if (q.t > 0.05 && q.t < 1) m = Math.min(m, q.ecart); } }
  return m;
}
const autour = (s, adv) => adv.reduce((m, o) => Math.min(m, hyp(o.x - s.x, o.y - s.y)), 9);
/* Les chances de but d'un tir de `s`, où il est ; 0 d'où le filet ne se voit pas. */
function chanceDeBut(etat, s, but, adv) {
  const dx = Math.abs(but.x) - s.x * Math.sign(but.x), Gd = etat.gardiens.find(g => g.sens === Math.sign(but.x) && !g.retire);
  if (dx < 0.4) return 0;
  return chance(VALEUR.tir, [hyp(dx, s.y), Math.min(1.5, Math.abs(Math.atan2(s.y, dx))), Math.min(2, degagee(s.x, s.y, but.x, 0, adv)), Math.min(4, Gd ? Math.abs(Gd.vy) : 0), (coteDe(s, 'tir') - 10) / 10, Math.min(4, autour(s, adv))]);
}
/* Ce que valent ses choix : { tir, passe (au meilleur receveur), a (lui) }, les vraies valeurs ; `voit` les fausse. */
export function valeursDe(etat, s, but, a, u, miens, adv, voit = v => v) {
  const lm = lame(s), pr = Math.min(4, autour(s, adv)), jeu = (coteDe(s, 'jeu') - 10) / 10;
  let passe = -1, a2 = null;
  for (const m of miens) {
    const d = hyp(m.x - s.x, m.y - s.y);
    if (m === s || m.auSol > 0 || d < PASSE_IA.pres || u(m.x) < BLEUE + 0.8) continue;
    const libre = degagee(lm.x, lm.y, m.x, m.y, adv);
    if (libre < TENIR.marge * 0.75) continue;
    const rendue = chance(VALEUR.passe, [d, Math.min(3, libre), Math.min(5, autour(m, adv)), pr, jeu]);
    const surLui = 1 - (1 - chanceDeBut(etat, m, but, adv)) ** (1 + VALEUR.reception);   // le gardien se déplace : le tir sur réception entre plus souvent
    const v = voit(rendue * Math.max(VALEUR.garde, surLui) - (1 - rendue) * VALEUR.perte, m.id);
    if (v > passe) { passe = v; a2 = m; }
  }
  return { tir: voit(u(lm.x) > LIGNE_BUT - 0.05 ? 0 : chanceDeBut(etat, s, but, adv), 'tir'), passe, a: a2 };
}
function juger(etat, s, memo, a, but, u, miens, adv, c) {
  const M = etat.match, V = VALEUR;
  if (!c || c.feinte || (c.tir && filetVide(etat, a)) || (M && (M.ronde || M.reste < 3)) || u(etat.rondelle.x) < BLEUE + 0.3 || u(s.x) < BLEUE) return c;
  // sa lecture tient `lit` s : il ne change pas d'idée à chaque pas
  if (!(memo.lu && memo.lu.fin > etat.t)) memo.lu = { fin: etat.t + V.lit, vu: {} };
  const oeil = (coteDe(s, 'jeu') * 2 + coteDe(s, 'tir')) / 3, flou = V.flou[0] + (V.flou[1] - V.flou[0]) * clamp((20 - oeil) / 16, 0, 1);
  const vu = (v, k) => v * Math.max(0, 1 + flou * (memo.lu.vu[k] ??= gauss(etat.de)));
  const X = valeursDe(etat, s, but, a, u, miens, adv, vu), pret = etat.t - (s.priseT ?? -Infinity);
  if (c.tir) {
    // le tir de la pointe à travers l'écran (`POINTE`) vaut aussi le rebond et la déviation, que `VALEUR.tir` ne compte pas : il reste
    if (s.poste === 'D' && miens.some(m => m !== s && u(m.x) > LIGNE_BUT - AVANTAGE.ecran && Math.abs(m.y) < 2.5)) return c;
    if (!X.a || X.passe < X.tir * V.mieux + V.net) return c;
    memo.tir = null;
    return passerA(memo, s, X.a);
  }
  // … et jamais de l'angle fermé (le coin) : sa mauvaise lecture l'y ferait lancer de nulle part
  if (X.tir > V.tente && X.tir * V.mieux > X.passe && Math.abs(s.y) < V.angle * Math.abs(but.x - s.x) && (pret >= PATIENCE.tir / 2 || hyp(but.x - s.x, s.y) < LANCER_IA.pres)) return charger(memo, s, but, a, chargeDuTir(hyp(but.x - s.x, s.y)), etat);
  // garder a son plan (le cycle, la protection au coin) : seule une vraie chance l'interrompt
  if (!c.passe && X.a && X.passe > V.tente) return passerA(memo, s, X.a);
  return c;
}

const filetVide = (etat, a) => !!etat.match && etat.gardiens.some(g => g.sens === a && g.retire);
/* Tenir le tir le temps de la charge, puis lâcher (la visée assistée fait le reste ; le bâton choisit le coin). */
/*
 * LE COIN DE L'IA (la visée légèrement assistée, `VISEE`, js/physique.js ; 18 déc. 2026) : le même bâton que toi, penché de
 * `penche` en travers de la ligne du filet (une zone de coin), du côté que le gardien ouvre `ouvert` fois sur cent, de
 * l'autre sinon ; c'est la cote Tir de son joueur qui l'étale autour.
 */
const TIR_IA = { penche: 0.6, ouvert: 0.75, coin: 0.5 };
function charger(memo, s, but, a, part, etat) {
  const Gd = etat.gardiens.find(g => g.sens === a && !g.retire);
  const ouvert = Gd ? coteOuvert(Gd, s.x, s.y, but.x) : (etat.de() < 0.5 ? -1 : 1);
  const coin = etat.de() < TIR_IA.ouvert ? ouvert : -ouvert;
  // Le bâton penché vers un coin, par rapport à la ligne du filet : la composante en travers choisit où.
  const dx = but.x - s.x, dy = but.y - s.y, d = hyp(dx, dy) || 1;
  const k = Gd && etat.de() < TIR_IA.coin ? a * coin * TIR_IA.penche : 0;   // le bâton droit, le milieu du côté ouvert ; penché, le coin ; le filet désert, le milieu
  const x = dx / d - dy / d * k, y = dy / d + dx / d * k, m = hyp(x, y) || 1;
  memo.tir = { reste: part * BATON.charge + 0.02, x: x / m, y: y / m };
  if (!Gd) { memo.dirX = x / m; memo.dirY = y / m; }   // hors de leur zone, le tir part où pointe le bâton au lâcher : au filet désert, pas au coin
  return { x: x / m, y: y / m, tir: true };
}

/* Le poste de `s` parmi `postes`, les candidats se servant du plus près au plus loin (le même calcul chez chacun : la même réponse). */
function posteDe(s, candidats, postes) {
  const libres = postes.slice(), restants = candidats.slice();
  while (libres.length && restants.length) {
    let meilleur = null;
    for (const m of restants) for (const p of libres) { const d = hyp(m.x - p.x, m.y - p.y); if (!meilleur || d < meilleur.d) meilleur = { m, p, d }; }
    if (meilleur.m === s) return meilleur.p;
    restants.splice(restants.indexOf(meilleur.m), 1); libres.splice(libres.indexOf(meilleur.p), 1);
  }
  return postes[postes.length - 1];
}

/*
 * LA FORMATION (16 déc. 2026 ; JP : *le positionnement des joueurs lié à leur position et leurs zones d'influence*, *ils se
 * remplacent constamment selon leur position relative et celle de la rondelle*, *ils jouent leur « nouvelle » position*).
 * Les postes ne sont plus des listes par zone données au plus près : la rondelle interpole les cinq postes (AG, C, AD,
 * DG, DD) d'une table triangulée (js/formation.js, Akiyama et Noda), et les joueurs se les partagent par le trajet,
 * chacun collant au poste qu'il tient (`partager`). `fixes` : ceux dont la place est déjà dite, [lui, où] (le porteur,
 * les chasseurs à la rondelle, l'avant à l'écran) ; chacun tient le poste le plus près de là, et libère le sien aux
 * autres — c'est là qu'on se remplace.
 * Mesuré avant : un ailier était de son côté 48 à 55 % du temps, les ailes croisées 43 à 49 %.
 *
 * Les unités de zone : `u` 0 au centre, ±0,5 aux bleues, ±1,5 aux lignes de but ; `c` −1 à la bande de gauche face au
 * filet attaqué (y × le sens d'attaque), +1 à celle de droite.
 */
const ZONE_P = LIGNE_BUT - BLEUE;
const enUnites = v => { const m = Math.abs(v); return Math.sign(v) * (m <= BLEUE ? m / BLEUE * 0.5 : 0.5 + (m - BLEUE) / ZONE_P); };
const enMetres = z => { const m = Math.abs(z); return Math.sign(z) * (m <= 0.5 ? m * 2 * BLEUE : BLEUE + (m - 0.5) * ZONE_P); };
/*
 * `serre` (la boîte, chez nous) : les postes se rapprochent de l'axe et du filet. `prudent` (le 1-2-2, chez eux) : seul
 * le poste de la rondelle reste dans leur zone ; les avants tiennent leur bleue, les défenseurs le centre.
 */
const FORME = { serre: 0.6, serreProf: 0.06, prudentF: 0.6, prudentD: 0.5, sixieme: 1.35 };
const naturelDe = m => m.poste === 'D' ? m.cote || 'D' : m.poste;   // `cote` : le défenseur de gauche ou de droite de sa paire
function formationDe(s, a, genre, ref, fixes, miens, forme = {}) {
  const ru = enUnites(ref.x * a), rc = clamp(ref.y * a / (W / 2), -1, 1);
  const P = postesDeFormation(FORMATIONS[genre], ru, rc);
  let postes = ROLES.map(r => {
    let pu = P[r].u, pc = P[r].c;
    if (forme.serre && ru < -0.5) { pc *= FORME.serre; pu = Math.max(-1.42, pu - FORME.serreProf); }
    return { role: r, u: pu, c: pc };
  });
  const pres = postes.slice().sort((p, q) => hyp(p.u - ru, (p.c - rc) * 0.6) - hyp(q.u - ru, (q.c - rc) * 0.6))[0];
  if (forme.prudent && ru > 0.5) {
    for (const p of postes) if (p !== pres) p.u = p.role[0] === 'D' ? p.u - FORME.prudentD : Math.min(p.u, FORME.prudentF);
  }
  // LA TRAPPE : le poste de la rondelle ralentit ; les quatre autres bouchent la zone neutre.
  if (forme.trappe && ru > -0.5) {
    for (const p of postes) {
      if (p === pres) continue;
      const cote = p.role === 'AG' || p.role === 'DG' ? -1 : p.role === 'AD' || p.role === 'DD' ? 1 : 0;
      if (p.role[0] === 'D') { p.u = TRAPPE.defenseurs; p.c = cote * TRAPPE.dLarge; }
      else if (cote) { p.u = TRAPPE.avants; p.c = cote * TRAPPE.large; }
      else { p.u = TRAPPE.centre; p.c = 0; }
    }
  }
  // L'ÉCHEC AVANT AGRESSIF : les défenseurs tiennent leur bleue en dedans, le troisième avant reste haut (`haut`).
  if (forme.agressif && ru > 0.5) for (const p of postes) if (p !== pres) p.u = p.role[0] === 'D' ? Math.max(p.u, AGRESSIF.bleue) : Math.min(p.u, AGRESSIF.haut);
  postes = postes.map(p => ({ role: p.role, x: a * enMetres(p.u), y: a * p.c * (W / 2) }));
  // Six patineurs (le gardien retiré) : le sixième devant leur filet.
  if (miens.length > postes.length) postes.push({ role: 'X', x: a * enMetres(FORME.sixieme), y: 0 });
  const tenus = {};
  for (const [f, ou] of fixes) {
    if (!f || !postes.length || tenus[f.id]) continue;
    const p = postes.slice().sort((p1, p2) => hyp(p1.x - ou.x, p1.y - ou.y) - hyp(p2.x - ou.x, p2.y - ou.y))[0];
    tenus[f.id] = p; postes.splice(postes.indexOf(p), 1);
  }
  // Celui qui file au banc ne tient plus de poste : son remplaçant le prendra en sautant sur la glace.
  const libres = miens.filter(m => !tenus[m.id] && !(m.memo && m.memo.banc)).slice(0, postes.length);
  const partage = partager(libres.map(m => ({ id: m.id, x: m.x, y: m.y, role: m.memo && m.memo.role, naturel: naturelDe(m) })), postes);
  const tous = { ...tenus, ...partage };
  // Il joue son nouveau poste : le sien se retient, jusqu'au prochain échange.
  if (tous[s.id]) (s.memo || (s.memo = {})).role = tous[s.id].role;
  return tous;
}
/*
 * S'OUVRIR DANS SA ZONE (la cellule de Voronoï de son poste) : autour de son poste, sur deux anneaux (`rayon` m, puis le
 * double), le coéquipier prend le point où la ligne de passe du porteur est ouverte (`ligne`, ce qui compte le plus) et
 * l'adversaire le plus loin (jusqu'à `loin` m), sans quitter ce qui est à lui — un point plus près du poste d'un
 * coéquipier que du sien n'est pas le sien. Son poste gagne à égalité (`reste`). Les défenseurs s'ouvrent aussi.
 * (JP, 17 déc. 2026 : *ya plus assez de joueurs qui sont démarqués*. Mesuré avec un porteur qui garde la rondelle comme
 * un joueur, en zone offensive : un anneau de 2,4 m pour les avants seuls laissait 1,0 coéquipier ouvert sur 4, aucun
 * 51 % du temps ; deux anneaux de 3,5 m, tous : 1,4 et 23 %. Desserrer la couverture adverse n'ajoutait rien.)
 */
/*
 * LE SOUTIEN DU PORTEUR (21 déc. 2026 ; la revue au doigt, cinq matchs : le porteur chez eux avait 0,4 à 0,9 coéquipier dans la
 * zone, aucun démarqué 67 à 84 % du temps, et chaque hors-jeu sifflé avait un coéquipier de l'IA passé avant lui). Le porteur à `porteur` m dans
 * leur zone, un deuxième avant s'offre dans l'enclave (à `enclave` m du filet, à `large` m de l'axe, de l'autre côté). (Les défenseurs qui tenaient la bleue offensive, installés chez eux,
 * sont retirés, et le trio retenu sur la glace pendant notre attaque aussi : les échappées accordées à l'humain simulé montaient
 * de 1,55 à 2,35 — JP, 21 déc. 2026 : « Les échappées d'abord ».) La rondelle entrée, les avants qui ne la
 * portent pas vont `devant` m plus loin que le porteur au moins (ils restaient à la bleue : 8,4 m de la rouge en moyenne).
 */
// (23 déc. 2026) Le porteur déjà à `pres` m du filet, il s'offre au poteau éloigné (`poteau` m) : ils visaient la même place.
const SOUTIEN = { porteur: 0, enclave: 5.8, pres: 9, poteau: 3.2, large: 2, devant: 3 };
/*
 * LE DÉCROCHAGE (23 déc. 2026) : la rondelle à `prof` m du fond le long de la bande, un avant monte sur la même bande, à `haut` m
 * d'elle vers la bleue et à `bande` m de la bande, pour lui offrir la passe d'en haut (le cycle) ; la rondelle libre là, le deuxième
 * avant y va au lieu de la chasser aussi. Avec un homme chacun, le coin n'avait plus de sortie : 0,8 cycle par match au lieu de 2.
 */
const DECROCHE = { prof: 9, haut: 5, bande: 2.5 };
const enHaut = (p, a) => (p.x * a > LIGNE_BUT - DECROCHE.prof && Math.abs(p.y) > LANCER_IA.coinLarge ? { x: a * Math.max(BLEUE + 1.5, p.x * a - DECROCHE.haut), y: Math.sign(p.y) * (W / 2 - DECROCHE.bande) } : null);
const LANCE = { marge: 1, couloir: 0.3 };   // l'ailier qui part en avance : à `marge` m de leur bleue, dans son couloir (part de la largeur)
const OUVRIR = { rayon: 3.5, loin: 6, ligne: 3, libre: 0.35, reste: 0.3, filet: 4.5, coude: 1.2 };
/*
 * SE DÉMARQUER, UNE COURSE À LA FOIS (JP, 23 déc. 2026 : *ceux en attaque tentent de se démarquer*). Le point se choisissait
 * à chaque décision, sans savoir qui le gardait. Maintenant il choisit une course et la finit : jusqu'à `arrive` m du point,
 * `duree` s au plus ; puis il s'arrête `pause` s ÷ son Jeu avant d'en choisir une autre (un 20 repart plus souvent, un 4 se
 * laisse garder). La note d'un point : la ligne de passe, la distance au plus près des autres, et son couvreur (à `garde` m
 * de lui au plus), × son Jeu : `avance` par mètre où il y sera avant lui (dans l'enclave, à `enclave` m de son poste au plus), `dos` si c'est dans le dos de la course du couvreur.
 */
const COURSE = { duree: 1.3, arrive: 0.8, pause: 0.35, garde: 5, avance: 0.45, dos: 0.8, enclave: 1 };
function souvrir(etat, s, cible, tous, porteur, adv, rayon = OUVRIR.rayon, points = 16) {
  const memo = s.memo, postes = Object.values(tous), moi = postes.indexOf(cible), C = memo.course;
  // la course tient tant que son poste n'a pas trop bougé
  if (C && hyp(C.px - cible.x, C.py - cible.y) < OUVRIR.rayon) {
    if (C.rendu === null && (hyp(C.x - s.x, C.y - s.y) < COURSE.arrive || etat.t > C.t + COURSE.duree)) C.rendu = etat.t;
    if (C.rendu === null || etat.t < C.rendu + COURSE.pause / jeuDe(s)) return { x: C.x, y: C.y };
  }
  let g = null, dg = COURSE.garde;
  for (const o of adv) { const d = hyp(o.x - s.x, o.y - s.y); if (d < dg) { dg = d; g = o; } }
  const j = jeuDe(s), vg = g ? hyp(g.vx, g.vy) : 0;
  let mieux = cible, note0 = -Infinity;
  for (let k = -1; k < points; k++) {
    const r = rayon * (k < 8 ? 1 : 2);
    const q = k < 0 ? cible : dansLaGlace(cible.x + Math.cos(k * Math.PI / 4) * r, cible.y + Math.sin(k * Math.PI / 4) * r);
    if (k >= 0 && moi >= 0 && proprietaire(postes, q) !== moi) continue;
    let pres = OUVRIR.loin;
    for (const o of adv) pres = Math.min(pres, hyp(o.x - q.x, o.y - q.y));
    let note = (couloirOuvert(porteur.x, porteur.y, q.x, q.y, adv, 1.1) ? OUVRIR.ligne : 0) + pres * OUVRIR.libre + (k < 0 ? OUVRIR.reste : 0);
    if (g) {
      note += j * COURSE.avance * clamp(hyp(q.x - g.x, q.y - g.y) - hyp(q.x - s.x, q.y - s.y), -4, 4);
      if (vg > 1 && (q.x - g.x) * g.vx + (q.y - g.y) * g.vy < 0) note += j * COURSE.dos;
    }
    if (note > note0) { note0 = note; mieux = q; }
  }
  memo.course = { x: mieux.x, y: mieux.y, px: cible.x, py: cible.y, t: etat.t, rendu: null };
  return { x: mieux.x, y: mieux.y };
}
/*
 * CHACUN SON HOMME (JP, 23 déc. 2026 : *la défensive, tout le monde chase la puck au lieu de spread entre les joueurs […]
 * l'équipe en défense tente de couvrir vers les joueurs […] et la côte off et def influence si ça réussis*). Mesuré avant
 * (scripts/mesure_couverture.mjs) : dans sa zone, 87 % des adversaires sans la rondelle n'avaient personne entre eux et le
 * filet. Un seul va au porteur ; les autres se partagent ses coéquipiers, un chacun, sans doublon (`attribuer`) : le trajet,
 * la distance de l'homme au poste que la formation lui donne (`poste`), et `garde` m de prix pour lâcher le sien — on ne
 * change pas d'homme pour un mètre. À court de défenseurs, c'est le moins dangereux qu'on laisse (`libre`, × son danger : près
 * de notre filet, selon son Tir, la ligne de passe ouverte). Celui qui traîne à `traine` m derrière le jeu n'est à personne : sans
 * homme, un défenseur tient son poste (suivre leurs défenseurs restés au centre vidait l'enclave : 2,9 buts par club au lieu de 1,9).
 *
 * Il se place entre son homme et notre filet, à `ecart` m de lui ÷ sa Défense (plus loin quand l'homme l'est du filet,
 * `recul` par mètre au-delà de `loin`), là où l'homme sera dans `suit` s : un bon défenseur le devance (`lit` s de plus par
 * point de `selon`), un faible le suit en retard. Aucun dé : la cote fait la distance et le retard, l'attaquant fait le reste.
 * `prise` : la part de l'homme contre le poste de la formation, dans notre zone, au centre et dans leur zone (en ligne droite
 * entre les trois) ; × `boite` pour la boîte, × `trappe` pour la trappe, × `disputee` la rondelle libre ; dépassé, il revient
 * sur son homme, `repli` au moins. L'homme à plus de `pointe` m du filet se garde de plus loin (`sag` par mètre).
 *
 * UN SEUL AU PORTEUR (JP : *tout le monde chase la puck*) : dans notre zone, les autres visent à `large` m de lui au moins s'ils n'ont
 * pas d'homme, et s'écartent de lui en patinant (`ecarter` : `tient`, `pousse`). Dépassé et sans homme, on ne revient vers le porteur
 * que s'il en reste moins de `retour` derrière lui. Mesuré : trois défenseurs à 4 m de la rondelle, 11 % du temps, puis 5.
 */
const HOMME = { ecart: 1.3, recul: 0.2, loin: 8, suit: 0.2, lit: 0.6, prise: [0.92, 0.5, 0.2], boite: 0.6, trappe: 0.4, disputee: 0.6, repli: 0.75, poste: 0.35, garde: 3, libre: 20, traine: 5, elan: 0.5, serre: 1.5, danger: 1.2, ligne: 0.3, humain: 4, aide: 11, aidePart: 0.65, sag: 0.2, pointe: 11, large: 4.6, ferme: 1.2, retour: 2, tient: 7, pousse: 4 };
const priseDe = ur => { const [chez, centre, leur] = HOMME.prise; return ur < 0 ? centre + (chez - centre) * Math.min(1, -ur / BLEUE) : centre + (leur - centre) * Math.min(1, ur / BLEUE); };
/* Le point d'où `s` garde `o` : du côté de notre filet, à l'écart que sa Défense lui donne, là où il le voit aller. */
function devantLui(s, o, monBut) {
  const d = defenseDe(s), t = HOMME.suit + HOMME.lit * (d - 1);
  const x = o.x + o.vx * t, y = o.y + o.vy * t, lx = monBut.x - x, ly = monBut.y - y, L = hyp(lx, ly) || 1;
  const e = Math.min((HOMME.ecart + HOMME.recul * Math.max(0, L - HOMME.loin) + HOMME.sag * Math.max(0, L - HOMME.pointe)) / d, L * 0.6);
  return { x: x + lx / L * e, y: y + ly / L * e };
}
/*
 * L'AIDE : à un homme chacun, le chasseur battu laissait le porteur seul devant le filet (2,9 buts par club au lieu de 1,9). Le porteur à
 * `aide` m de notre filet et plus près de lui que son chasseur, le coéquipier le mieux placé lâche son homme et ferme la ligne du
 * filet, à `aidePart` du chemin ; les autres se repartagent les hommes, le moins dangereux reste libre.
 */
function aideDe(miens, chasseur, porteur, monBut) {
  const L = hyp(porteur.x - monBut.x, porteur.y);
  if (L > HOMME.aide || hyp(chasseur.x - monBut.x, chasseur.y) < L - 0.3) return null;
  // derrière la ligne des buts, ou la ligne du filet déjà fermée par un des nôtres (à `ferme` m d'elle) : personne ne lâche son homme
  if (Math.abs(porteur.x) > LIGNE_BUT - 0.5 || miens.some(m => m !== chasseur && m.auSol <= 0 && !couloirOuvert(porteur.x, porteur.y, monBut.x, monBut.y, [m], HOMME.ferme, 1, 0.15))) return null;
  const x = porteur.x + (monBut.x - porteur.x) * HOMME.aidePart, y = porteur.y * (1 - HOMME.aidePart);
  let qui = null, d0 = Infinity;
  for (const m of miens) { const d = hyp(m.x - x, m.y - y); if (m !== chasseur && m.auSol <= 0 && !(m.memo && m.memo.banc) && d < d0) { d0 = d; qui = m; } }
  return qui && { qui, x, y };
}
/* Le suivre : vers le point, en prenant sa vitesse (`elan` s d'écart de vitesse valent autant de mètres), à fond passé `serre` m. */
function suivre(s, c, o, k) {
  const x = (c.x - s.x + (o.vx * k - s.vx) * HOMME.elan) / HOMME.serre, y = (c.y - s.y + (o.vy * k - s.vy) * HOMME.elan) / HOMME.serre, n = hyp(x, y);
  return n > 1 ? { x: x / n, y: y / n } : { x, y };
}
/* Le porteur est à son chasseur : à moins de `tient` m de lui, les autres s'en écartent en patinant. */
function ecarter(s, p, e) {
  const dx = p ? s.x - p.x : 0, dy = p ? s.y - p.y : 0, d = hyp(dx, dy);
  if (!p || d >= HOMME.tient || d < 1e-6) return e;
  const k = HOMME.pousse * (1 - d / HOMME.tient) / d, x = e.x + dx * k, y = e.y + dy * k, n = hyp(x, y);
  return n > 1 ? { x: x / n, y: y / n } : { x, y };
}
/* Qui garde qui : { id du défenseur: l'adversaire }. `pris` : ceux qui sont à la rondelle ; `tous` : les postes de la formation. */
function attribuer(etat, eq, miens, pris, adv, porteur, tous, monBut) {
  const R = etat.rondelle, toi = etat.humains && etat.humains.includes(eq) ? etat.controles[eq] : null;
  const G = miens.filter(m => !pris.includes(m) && m.auSol <= 0 && !(m.memo && m.memo.banc)), chez = Math.sign(monBut.x);
  // ceux qui menacent : celui qui file au banc, ou qui traîne à plus de `traine` m derrière la rondelle et notre bleue, on le laisse
  const haut = Math.min(R.x * chez, BLEUE) - HOMME.traine;
  const O = adv.filter(o => o !== porteur && !(o.memo && o.memo.banc) && o.auSol <= 0 && o.x * chez > haut);
  const poids = O.map(o => 1 + HOMME.danger * clamp((16 - hyp(o.x - monBut.x, o.y)) / 12, 0, 1) * tirDe(o) + (couloirOuvert(R.x, R.y, o.x, o.y, miens, 1.1) ? HOMME.ligne : 0));
  const cout = G.map(m => O.map(o => {
    const d = hyp(o.x - m.x, o.y - m.y), p = tous[m.id];
    if (m.id === toi) return d < HOMME.humain ? d : Infinity;   // celui que tu tiens garde qui il veut : on ne compte sur lui que s'il y est
    return d + (p ? HOMME.poste * hyp(o.x - p.x, o.y - p.y) : 0) + (m.memo && m.memo.homme && m.memo.homme !== o.id ? HOMME.garde : 0);
  }));
  const choix = new Array(G.length).fill(-1), reste = O.map(() => true);
  let mieux = Infinity, garde = choix.slice();
  const essayer = (i, somme) => {
    if (somme >= mieux) return;
    if (i === G.length) {
      let total = somme;
      for (let k = 0; k < O.length; k++) if (reste[k]) total += HOMME.libre * poids[k];
      if (total < mieux) { mieux = total; garde = choix.slice(); }
      return;
    }
    for (let k = 0; k < O.length; k++) if (reste[k] && cout[i][k] < Infinity) { reste[k] = false; choix[i] = k; essayer(i + 1, somme + cout[i][k]); reste[k] = true; }
    choix[i] = -1; essayer(i + 1, somme);
  };
  essayer(0, 0);
  const H = {};
  G.forEach((m, i) => { if (garde[i] >= 0) H[m.id] = O[garde[i]]; });
  return H;
}

/* ---------- les coéquipiers du porteur ---------- */
/*
 * L'APPUI (JP, 24 déc. 2026, au téléphone : *encore frénétique, sans support, tirs rapides*). Mesuré avec une main qui bâtit
 * (scripts/mesure_appui.mjs) : une fois en zone, 65 % du temps aucun coéquipier libre à moins de 11 m. Le triangle du hockey : deux
 * coéquipiers (en zone neutre, un seul : les autres tiennent les couloirs) viennent près du porteur, chacun sur une ligne de passe ouverte, écartés l'un de l'autre. Autour de l'endroit où sera
 * le porteur dans `avance` s, des points à `rayons` m tous les 30° ; chacun vaut son ouverture (la ligne, puis l'adversaire le
 * plus près), ce qu'il gagne vers le filet, moins le chemin pour y aller ; le deuxième à `angle` rad du premier au moins. Le même
 * placement pour les deux clubs (JP, 27 déc. 2026 : *pareils, foncent au filet, cycle*) : jusque-là, tes coéquipiers n'avaient pas le relais
 * du cycle, et ceux de l'ordinateur ni la montée de front ni l'homme devant le filet. Un
 * défenseur reste toujours derrière ; `tient` : ce que vaut le point qu'on visait déjà, pour ne pas courir partout.
 */
const APPUI = { rayons: [5, 7, 9], avance: 0.5, angle: 1.2, ligne: 2, libre: 3.5, devant: 0.8, chemin: 0.16, tient: 0.5, couloir: 2.5 };   // `couloir` : en zone neutre, venir en appui en quittant son couloir coûte
const couloirDe = y => (y < -W / 6 ? -1 : y > W / 6 ? 1 : 0);
const DEVANT = { loin: [3, 5, 7, 9], larges: [-5, -2.5, 0, 2.5, 5], ecart: 3.5, ligne: 2, libre: 2, axe: 0.3, chemin: 0.1, tient: 0.4 };
const MONTEE = { des: -7.5, vite: 2.5, couloir: 0.32, devant: 8, apres: 0.25 };
/* Il atteindra la bleue au moins `apres` s après le porteur : il ne freine pas, il entre lancé, sans hors-jeu. */
function entreAvec(s, porteur, a) {
  const tp = (BLEUE - lame(porteur).x * a) / Math.max(1, porteur.vx * a), d = BLEUE - s.x * a;
  return tp <= 0 || d / Math.max(2, s.vx * a + 0.5) >= tp + MONTEE.apres;
}
const appuisVus = new WeakMap();
function appuisDe(etat, porteur, a, u, miens, adv) {
  const vu = appuisVus.get(etat);
  if (vu && vu.t === etat.t && vu.porteur === porteur.id) return vu.pris;
  const pris = {}, enZone = u(etat.rondelle.x) > BLEUE, ax = porteur.x + porteur.vx * APPUI.avance, ay = porteur.y + porteur.vy * APPUI.avance;
  // LA MONTÉE (`MONTEE`) : tu files vers leur bleue, deux avants montent de front dans les deux autres couloirs, lancés, et entrent juste après toi
  if (!enZone && u(porteur.x) > MONTEE.des && porteur.vx * a > MONTEE.vite) {
    const av = miens.filter(m => m !== porteur && m.poste !== 'D' && m.auSol <= 0 && !(m.memo && m.memo.banc)).sort((p, q) => p.y - q.y || (p.id < q.id ? -1 : 1));
    const l = W * MONTEE.couloir, voies = porteur.y > l / 2 ? [-l, 0] : porteur.y < -l / 2 ? [0, l] : [-l, l];
    if (av.length === 2) {
      av.forEach((m, i) => { pris[m.id] = { x: a * (u(porteur.x) + MONTEE.devant), y: voies[i], montee: true }; });
      appuisVus.set(etat, { t: etat.t, porteur: porteur.id, pris }); return pris;
    }
  }
  const D = miens.filter(m => m.poste === 'D' && m !== porteur).sort((p, q) => u(p.x) - u(q.x));
  if (u(porteur.x) < -LIGNE_BUT) { appuisVus.set(etat, { t: etat.t, porteur: porteur.id, pris }); return pris; }   // derrière son filet, la sortie (`SORTIE`)
  const venir = miens.filter(m => m !== porteur && m !== D[0] && m.auSol <= 0 && !(m.memo && m.memo.banc));
  const points = [];
  for (const r of APPUI.rayons) for (let k = 0; k < 12; k++) {
    const ang = k * Math.PI / 6, x = ax + Math.cos(ang) * r, y = ay + Math.sin(ang) * r;
    if (Math.abs(y) > W / 2 - 1.5 || u(x) > LIGNE_BUT - 1.5 || (enZone ? u(x) < BLEUE + 1 : u(x) > BLEUE - MARGE_BLEUE)) continue;
    let ligne = APPUI.ligne, libre = APPUI.libre;
    for (const o of adv) {
      const { t, ecart } = surLaLigne(o.x + o.vx * 0.3, o.y + o.vy * 0.3, ax, ay, x, y);
      if (t > 0.08 && t < 1) ligne = Math.min(ligne, ecart);
      libre = Math.min(libre, hyp(o.x - x, o.y - y));
    }
    points.push({ x, y, ang, vaut: ligne / APPUI.ligne * 2 + libre / APPUI.libre * 1.5 + APPUI.devant * Math.cos(ang) * a });
  }
  // LE CYCLE : le relais au coin, l'avant le plus près qui ne vient pas de la donner  ; l'autre avant va devant le filet
  const C = enZone && miens.length === adv.length && porteur.poste !== 'D' ? cycleDe(etat, porteur, a) : null, ou = C && relaisDuCycle(C, porteur, a);
  const relais = ou ? venir.filter(m => m.poste !== 'D').map(m => ({ m, d: hyp(m.x - ou.x, m.y - ou.y) + (m.memo && etat.t - m.memo.dernierePossession < 1.5 ? 8 : 0) })).sort((p, q) => p.d - q.d)[0]?.m : null;
  if (relais) pris[relais.id] = { x: ou.x, y: ou.y };
  // L'HOMME DEVANT LE FILET (`DEVANT`) : en zone, un avant prend le meilleur point de l'enclave, ouvert à ta passe, avant tout le reste
  // … ton défenseur à la pointe, l'écran et l'enclave ont déjà chacun le leur (`soutenir`)
  const fil = enZone && porteur.poste !== 'D' ? venir.filter(m => m.poste !== 'D' && m !== relais) : [];
  const tenant = fil.length ? fil.find(m => m.memo && m.memo.devant && etat.t - m.memo.devant.t < 0.1) : null;   // le même tant que tu gardes la rondelle : à deux, ils se passaient le rôle en route
  let devant = null, noteD = -Infinity;
  if (fil.length) for (const r of DEVANT.loin) for (const y of DEVANT.larges) {
    const x = a * (LIGNE_BUT - r);
    if (hyp(x - ax, y - ay) < DEVANT.ecart) continue;
    let ligne = APPUI.ligne, libre = APPUI.libre;
    for (const o of adv) {
      const { t, ecart } = surLaLigne(o.x + o.vx * 0.3, o.y + o.vy * 0.3, ax, ay, x, y);
      if (t > 0.08 && t < 1) ligne = Math.min(ligne, ecart);
      libre = Math.min(libre, hyp(o.x + o.vx * 0.3 - x, o.y + o.vy * 0.3 - y));
    }
    const vaut = ligne / APPUI.ligne * DEVANT.ligne + libre / APPUI.libre * DEVANT.libre - (hyp(r, y) - 3) * DEVANT.axe;
    for (const m of tenant ? [tenant] : fil) {
      const avant = m.memo && m.memo.devant && etat.t - m.memo.devant.t < 0.5 ? m.memo.devant : null;
      const v = vaut - DEVANT.chemin * hyp(x - m.x, y - m.y) + (avant && hyp(avant.x - x, avant.y - y) < 0.1 ? DEVANT.tient : avant ? DEVANT.tient / 2 : 0);
      if (v > noteD) { noteD = v; devant = { m, x, y }; }
    }
  }
  if (devant) { pris[devant.m.id] = { x: devant.x, y: devant.y }; (devant.m.memo ||= {}).devant = { x: devant.x, y: devant.y, t: etat.t }; }
  let premier = null;
  for (let n = 0; n < (relais || !enZone ? 1 : 2); n++) {
    let mieux = null, note = -Infinity;
    for (const m of venir) {
      if (pris[m.id]) continue;
      const avant = m.memo && m.memo.appui && etat.t - m.memo.appui.t < 0.5 ? m.memo.appui : null;
      for (const p of points) {
        if (premier && Math.abs(plier(p.ang - premier.ang)) < APPUI.angle) continue;
        const v = p.vaut - APPUI.chemin * hyp(p.x - m.x, p.y - m.y) + (avant && hyp(avant.x - p.x, avant.y - p.y) < 3 ? APPUI.tient : 0) - (!enZone && couloirDe(p.y) !== couloirDe(m.y) ? APPUI.couloir : 0);
        if (v > note) { note = v; mieux = { m, p }; }
      }
    }
    if (!mieux) break;
    premier ||= mieux.p; pris[mieux.m.id] = { x: mieux.p.x, y: mieux.p.y };
    (mieux.m.memo ||= {}).appui = { x: mieux.p.x, y: mieux.p.y, t: etat.t };
  }
  appuisVus.set(etat, { t: etat.t, porteur: porteur.id, pris });
  return pris;
}
/*
 * LE DÉFENSEUR PINCE, UN ATTAQUANT LE COUVRE (JP, 29 déc. 2026 : *plus de pinch des défenseurs et attaquants qui les couvrent*). La rondelle à eux, ou
 * libre, le long de leur bande (`bande` m) et pas derrière leur filet (`fond` m) : le défenseur du côté fort descend la leur fermer s'il y est à temps
 * (la course au point de rencontre, `rencontre`) : libre, au plus `marge` s après le premier des leurs (plus, si sa stratégie ou son style le pousse) ;
 * à eux, en `porteur` s. Jamais sans l'autre défenseur en haut, ni sans un avant qui peut le couvrir. Il y reste `tient` s, puis `repos` s avant le prochain.
 * LA COUVERTURE : dès qu'un défenseur est à `bas` m de la bleue ou plus (le tien aussi), le troisième avant (ni le premier à la rondelle, ni celui du filet) tient
 * sa pointe jusqu'à son retour (la rondelle à nous, `anous` m : il descend, il remonte), pendant que celui du filet attend devant la rondelle regagnée, et recule comme un défenseur si la rondelle sort.
 * LA RONDELLE LIBRE CHEZ EUX, perdue par les nôtres : celui du filet y va aussi, au lieu de la chasser à trois (l'enclave gardée 19,5 → 21 % du temps, 60 matchs).
 */
const PINCE = { bande: 6.5, fond: 4, marge: 0.4, parPince: 0.12, style: 0.2, porteur: 1.4, course: 2.2, tient: 1.8, repos: 0.8, bas: 4, anous: 8, sort: 3, avance: 5, devant: 2.4 };
function pincer(etat, s, a, u, miens, adv, porteur) {
  const E = etat.equipes[s.equipe], R = etat.rondelle, enZone = u(R.x) > BLEUE + 0.3;
  let P = E.pointe;
  if (!P || P.t !== etat.t) {
    P = E.pointe = { ...P, t: etat.t };
    const debout = m => m.auSol <= 0 && !(m.memo && m.memo.banc), D = miens.filter(m => m.poste === 'D' && debout(m)), moi = etat.controles[s.equipe];
    if (enZone) P.zone = etat.t;
    const pasNous = porteur ? porteur.equipe !== s.equipe : !miens.some(m => m.id === R.passeVers);
    const fort = D.slice().sort((p, q) => hyp(p.x - R.x, p.y - R.y) - hyp(q.x - R.x, q.y - R.y))[0], autre = D.find(m => m !== fort);
    if (P.qui && !(enZone && pasNous && etat.t - P.depuis < PINCE.tient && D.some(m => m.id === P.qui && u(m.x) < u(R.x) + 1))) { P.qui = null; P.fini = etat.t; }
    // les trois avants : le premier à la rondelle, celui du filet, et le troisième, qui couvre
    const av = miens.filter(m => m.poste !== 'D' && debout(m)).sort((p, q) => hyp(p.x - R.x, p.y - R.y) - hyp(q.x - R.x, q.y - R.y)), filet = av.slice(1).sort((p, q) => hyp(a * LIGNE_BUT - p.x, p.y) - hyp(a * LIGNE_BUT - q.x, q.y))[0];
    const F = av.slice(1).filter(m => m !== filet && m !== porteur && m.id !== moi && m.id !== R.passeVers);
    if (!P.qui && enZone && pasNous && autre && fort.id !== moi && miens.length >= adv.length && etat.t - (P.fini ?? -99) > PINCE.repos && Math.abs(R.y) > W / 2 - PINCE.bande && u(R.x) < LIGNE_BUT - PINCE.fond
      && u(autre.x) < BLEUE + PINCE.bas && u(fort.x) < u(R.x) + 1 && F.length) {
      const t = rencontre(etat, fort).t, leurs = porteur ? Infinity : Math.min(...adv.map(o => rencontre(etat, o).t));
      if (t < (porteur ? PINCE.porteur : Math.min(PINCE.course, leurs + PINCE.marge)) + PINCE.parPince * (strategieDe(etat, s.equipe).pince - 1) + PINCE.style * trait(fort, 'offensif')) { P.qui = fort.id; P.depuis = etat.t; }
    }
    // qui couvre : tant qu'un défenseur est bas dans leur zone ; la rondelle sortie, `sort` s de plus s'il n'est pas revenu
    const parti = etat.t - (P.zone ?? -99) < PINCE.sort ? D.filter(m => m.id === P.qui || u(m.x) > Math.min(BLEUE, u(R.x)) + (pasNous ? PINCE.bas : PINCE.anous)).sort((p, q) => u(q.x) - u(p.x))[0] : null;
    if (!parti) P.couvre = null;
    else {
      const reste = D.find(m => m !== parti), y = (reste && Math.abs(reste.y) > 1 ? -Math.sign(reste.y) : Math.sign(parti.y) || 1) * POINTE.large, x = a * (BLEUE + POINTE.dedans);
      P.y = y;
      P.couvre = (F.sort((p, q) => hyp(p.x - x, p.y - y) - (p.id === P.couvre ? 3 : 0) - hyp(q.x - x, q.y - y) + (q.id === P.couvre ? 3 : 0))[0] || {}).id || null;
    }
    P.filet = (P.qui || (enZone && !porteur && pasNous && R.dernier && R.dernier.equipe === s.equipe)) && filet && filet.id !== moi ? filet.id : null;
  }
  if (P.qui === s.id) { const r = porteur ? { x: porteur.x + porteur.vx * 0.3, y: porteur.y + porteur.vy * 0.3 } : rencontre(etat, s), c = dansLaGlace(r.x, r.y); return { va: true, e: vers(s, c.x, c.y, porteur ? CHASSE_IA.arrivee : 0.5, porteur) }; }
  if (P.filet === s.id) return { e: retenir(s, a, R, espacer(s, miens, vers(s, a * (LIGNE_BUT - PINCE.devant), -Math.sign(R.y) * 1.2, 1), 2.2, adv)) };
  if (P.couvre !== s.id) return null;
  const cible = duBonCote({ x: a * (enZone ? BLEUE + POINTE.dedans : Math.min(BLEUE - 1, u(R.x) - PINCE.avance)), y: enZone ? P.y : P.y * 0.6 }, a, u, adv, 0, s);
  return { e: retenir(s, a, R, espacer(s, miens, vers(s, cible.x, cible.y, 1.5))) };
}
function soutenir(etat, s, a, but, u, miens, adv, porteur) {
  const R = etat.rondelle;
  const enZone = u(R.x) > BLEUE;
  if (enZone) etat.equipes[s.equipe].chezEux = etat.t;   // `PRESSION`
  const F = miens.filter(m => m.poste !== 'D');
  const memo = s.memo || (s.memo = {});
  let cible, ecran = null;
  const A = !(enZone && miens.length > adv.length && miens.length >= 5) ? appuisDe(etat, porteur, a, u, miens, adv) : {}, dispo = m => m !== porteur && !A[m.id] && !(m.memo && m.memo.banc);
  const J = enZone && leJeu(etat, s.equipe), duJeu = J ? placeDuJeu(J, s, porteur, a) : enZone && etat.humains.includes(s.equipe) && etat.controles[s.equipe] === porteur.id ? placeAvecToi(etat, s, porteur, a, u, miens, adv) : null;
  // L'AVANTAGE NUMÉRIQUE, en zone : le 1-3-1 (`TOUR`).
  if (enZone && miens.length > adv.length && miens.length >= 5) {
    const p = posteDuTour(s, a, miens, porteur);
    // l'enclave et le filet bougent dans leur coin pour se montrer ; les demi-bandes et la pointe tiennent la largeur
    cible = p.role === 'C' ? souvrir(etat, s, p, {}, porteur, adv, TOUR.bouge, 8) : { x: p.x, y: p.y };
  } else if (duJeu) cible = duJeu;
  else if (A[s.id]) cible = { ...A[s.id] };
  else {
    // LE GIVE-AND-GO : le joueur qui vient de passer fonce au filet 1,5 s.
    const vientDePasser = enZone && s.poste !== 'D' && memo.dernierePossession && etat.t - memo.dernierePossession < 1.5 && etat.t - memo.dernierePossession > 0.05;
    if (vientDePasser) {
      cible = { x: but.x - a * 3, y: clamp(s.y * 0.3, -3, 3) };
    } else {
      // LA FORMATION : le porteur tient le poste le plus près de lui ; en zone, l'avant le plus près de la ligne du tir
      // prend l'écran (et le poste du filet avec) ; les autres se partagent le reste.
      const E = !enZone ? null : u(porteur.x) <= LIGNE_BUT - 3 ? posteEcran(etat, s.equipe, a, R) : { x: but.x - a * ECRAN_D.distance, y: -Math.sign(porteur.y || 1) * ECRAN_D.prof };
      const auFiletF = E ? miens.filter(m => dispo(m) && m.poste !== 'D').sort((p, q) => hyp(p.x - E.x, p.y - E.y) - hyp(q.x - E.x, q.y - E.y))[0] : null;
      // LE LANCÉ : tant que la rondelle n'est pas chez eux, l'ailier le plus haut part en avance à leur bleue, de son
      // côté, pour offrir la passe devant le porteur (il tient le poste le plus près de là, les autres se partagent le reste).
      const coteDe = m => { const r = (m.memo && m.memo.role) || m.poste; return r === 'AG' ? -1 : r === 'AD' ? 1 : 0; };
      const lance = enZone ? null : miens.filter(m => dispo(m) && coteDe(m)).sort((p, q) => u(q.x) - u(p.x))[0];
      const ouLance = lance && { x: a * (BLEUE - LANCE.marge), y: a * coteDe(lance) * W * LANCE.couloir };
      // L'ENCLAVE (le soutien) : le porteur dans leur zone, un deuxième avant (le plus près, hors de l'écran) va s'y offrir, du
      // côté opposé au porteur ; la revue au doigt : 0,3 passe reçue dans l'enclave par match pour ton club, 2,2 pour l'IA
      const enclaveP = enZone && u(porteur.x) > BLEUE + SOUTIEN.porteur ? { x: but.x - a * (hyp(but.x - porteur.x, porteur.y) < SOUTIEN.pres ? SOUTIEN.poteau : SOUTIEN.enclave), y: -Math.sign(porteur.y || 1) * SOUTIEN.large } : null;
      const ouHaut = enZone ? enHaut(porteur, a) : null;
      // un avant d'abord (les défenseurs restent du bon côté, `duBonCote` : ils n'y descendent pas), avant le poste de l'enclave
      const decroche = ouHaut ? miens.filter(m => dispo(m) && m !== auFiletF).sort((p, q) => (p.poste === 'D') - (q.poste === 'D') || hyp(p.x - ouHaut.x, p.y - ouHaut.y) - hyp(q.x - ouHaut.x, q.y - ouHaut.y))[0] : null;
      const auSlot = enclaveP ? miens.filter(m => dispo(m) && m !== auFiletF && m !== decroche && m.poste !== 'D').sort((p, q) => hyp(p.x - enclaveP.x, p.y - enclaveP.y) - hyp(q.x - enclaveP.x, q.y - enclaveP.y))[0] : null;
      const tous = formationDe(s, a, 'attaque', porteur, [[porteur, porteur], [auFiletF, E], [lance, ouLance], [auSlot, enclaveP], [decroche, ouHaut], ...miens.filter(m => A[m.id]).map(m => [m, A[m.id]])], miens);
      cible = lance === s ? ouLance : tous[s.id] || { x: s.x, y: s.y };
      if (auFiletF === s) cible = ecran = E;
      if (auSlot === s) cible = souvrir(etat, s, enclaveP, {}, porteur, adv, COURSE.enclave, 8);   // l'enclave se gagne : il y bouge au lieu d'y attendre
      else if (decroche === s) cible = { x: ouHaut.x, y: ouHaut.y };
      else if (enZone && s.poste !== 'D' && cible !== ecran) cible = { x: a * Math.max(u(cible.x), Math.min(LIGNE_BUT - 3, u(porteur.x) + SOUTIEN.devant)), y: cible.y };
      // Celui dont le poste est devant le filet y reste (le retour, la déviation) ; les autres s'ouvrent dans leur zone.
      const devantLeFilet = hyp(but.x - cible.x, but.y - cible.y) < OUVRIR.filet;
      if (cible !== ecran && tous[s.id] === cible && !devantLeFilet) cible = souvrir(etat, s, cible, tous, porteur, adv);
      else if (cible !== ecran) cible = { x: cible.x, y: cible.y };   // copié, l'écran n'était plus l'écran : il contournait les défenseurs du filet au lieu de s'y battre (29 déc. 2026)
    }
  }
  // En deçà de la bleue tant que la rondelle n'y est pas : pas de hors-jeu.
  const lance = !enZone && A[s.id]?.montee && entreAvec(s, porteur, a);
  if (!enZone && !lance) { const lim = avantLaBleue(s, a, MARGE_BLEUE); if (u(cible.x) > lim) cible.x = a * lim; }
  // LES DÉFENSEURS, même à l'attaque, restent du bon côté de l'adversaire qui traîne haut : celui du côté fort peut
  // pincer de quelques mètres, l'autre reste le dernier homme.
  if (s.poste === 'D' && !A[s.id] && !duJeu) {
    const D = miens.filter(m => m.poste === 'D' && m !== porteur);
    const fort = D.slice().sort((p, q) => hyp(p.x - R.x, p.y - R.y) - hyp(q.x - R.x, q.y - R.y))[0] === s && D.length > 1;
    const cote = D.length > 1 ? (D.every(m => m === s || s.y < m.y || (s.y === m.y && s.id < m.id)) ? -1 : 1) : Math.sign(s.y) || 1;
    const traine = adv.some(o => u(o.x) < BLEUE - POINTE.traine);
    if (enZone && u(R.x) > BLEUE + POINTE.fond && miens.length >= adv.length && (fort || !traine)) cible = { x: a * (BLEUE + POINTE.dedans), y: cote * POINTE.large };
    else cible = duBonCote(cible, a, u, adv, fort ? strategieDe(etat, s.equipe).pince : 1, s);
    // ILS SUIVENT LE JEU (JP, 24 déc. 2026 : *les déf souvent loins*) : derrière toi, jamais plus loin que `SUIT`, le côté fort plus près
    { const pres = u(porteur.x) - (fort ? SUIT.fort : SUIT.faible); if (u(cible.x) < pres) cible = { x: a * Math.min(pres, BLEUE + POINTE.dedans), y: cible.y }; }
  }
  if (s.poste !== 'D' && F.length <= 2 && s.poste === 'C' && enZone && !A[s.id] && !duJeu) cible = { x: but.x - a * 6, y: 0 };
  const auFilet = !!ecran && cible === ecran;
  cible = dansLaGlace(cible.x, cible.y);
  // À l'écran, on se bat pour sa place : on ne contourne pas les défenseurs devant le filet.
  const mene = espacer(s, miens, vers(s, cible.x, cible.y), 2.2, auFilet ? [] : adv, enZone ? OUVRIR.coude : 2.2), e = lance ? mene : retenir(s, a, R, mene);
  // Le tir sur réception : une passe vient vers moi dans l'enclave, le bâton est prêt ; devant le filet, la déviation aussi.
  if ((R.passeVers === s.id || hyp(but.x - s.x, but.y - s.y) < 5) && hyp(but.x - s.x, but.y - s.y) < 14 && u(s.x) > BLEUE) e.tir = true;
  return e;
}

/* `s` est-il, parmi les avants de `groupe`, le plus près du poste de l'écran ? */
function plusPresDuFilet(etat, s, groupe, a) {
  const ecran = posteEcran(etat, s.equipe, a, etat.rondelle);
  const F = groupe.filter(m => m.poste !== 'D'), auPoste = p => hyp(p.x - ecran.x, p.y - ecran.y) - STYLE_IA.ecran * trait(p, 'power');
  return F.length > 0 && F.slice().sort((p, q) => auPoste(p) - auPoste(q))[0] === s;
}
/* L'écran : sur la ligne de la rondelle au gardien adverse, à `ECRAN_D.distance` devant lui, hors du demi-cercle. */
function posteEcran(etat, eq, a, R) {
  const Gd = etat.gardiens.find(g => g.equipe !== eq);
  const gx = Gd && !Gd.retire ? Gd.x : a * LIGNE_BUT, gy = Gd && !Gd.retire ? Gd.y : 0;
  const dx = R.x - gx, dy = R.y - gy, d = hyp(dx, dy) || 1;
  return { x: a * Math.min((gx + dx / d * ECRAN_D.distance) * a, LIGNE_BUT - ECRAN_D.prof), y: clamp(gy + dy / d * ECRAN_D.distance, -ECRAN_D.large, ECRAN_D.large) };
}
/*
 * L'ORDINATEUR MET EN ÉCHEC (JP, 25 déc. 2026 : *mise en échec plus fréquentes ai*). Le seul chasseur frappait, de face, et freinait en arrivant :
 * 1,4 charge par match sur le porteur contre 19 à la main. N'importe lequel des cinq frappe le porteur qui passe à sa portée, de face ou de
 * l'épaule, jamais dans son dos : sa place n'est pas derrière lui à plus de `ECHEC_IA.cote` (le cosinus), et il l'a devant lui à `devant` rad. À `elance` m,
 * `part` fois sur une (plus pour un frappeur ; tiré une fois par approche), il ne freine plus : il traverse là où le porteur sera. Le
 * porteur qui vient de prendre la rondelle a son répit (`repit` de `AIDE.temps`).
 */
function mettreEnEchec(etat, s, memo, adv, porteur, e) {
  if (!porteur || porteur.equipe === s.equipe || s.elanRepos > 0 || etat.t - (porteur.priseT ?? -9) < aideA(etat, porteur).temps * ECHEC_IA.repit) return e;
  const dx = porteur.x - s.x, dy = porteur.y - s.y, d = hyp(dx, dy) || 1, vs = hyp(s.vx, s.vy) || 1e-9, cx = Math.cos(porteur.cap), cy = Math.sin(porteur.cap);
  if (d > ECHEC_IA.elance) { memo.frappe = null; return e; }
  // Un autre adversaire sur le chemin, qui nous tourne le dos : on ne s'élance pas (le lot 5 : c'est lui qu'on chargeait
  // par-derrière, 0,35 punition par match).
  const dosSurLeChemin = adv.some(q => q !== porteur && hyp(q.x - s.x, q.y - s.y) < d + 1 && Math.abs(plier(Math.atan2(q.y - s.y, q.x - s.x) - s.cap)) < 0.8
    && ((q.x - s.x) * Math.cos(q.cap) + (q.y - s.y) * Math.sin(q.cap)) > 0);
  if (dosSurLeChemin || dx * cx + dy * cy >= ECHEC_IA.cote * d) return e;
  // Un club qui frappait (son style) s'élance de plus loin, et moins vite.
  const frappe = 1 + STYLE.charge * styleDe(etat, s.equipe).frappe;
  // LE DERNIER HOMME (JP, 29 déc. 2026 : *décision logique selon la situation*) : raté, l'élan laisse le porteur seul devant le gardien. Le bon défenseur (sa Défense) ne le tente pas, le faible, si
  const chez = -etat.equipes[s.equipe].attaque, dernier = !surGlace(etat, s.equipe).some(m => m !== s && m.auSol <= 0 && m.x * chez > s.x * chez + 0.5);
  memo.frappe ??= etat.de() < ECHEC_IA.part * (1 + CHALEUR.frappe * (etat.match?.chaleur || 0)) * (dernier ? clamp(ECHEC_IA.dernier - defenseDe(s), 0, 1) : 1) * frappe * (s.p.echec ?? 1) * (1 + STYLE_IA.frappe * Math.max(trait(s, 'checker'), trait(s, 'bagarreur'), trait(s, 'physique')));
  if (memo.frappe && memo.chasseT === etat.t) {   // les autres gardent leur place : ils ne frappent que celui qui passe à portée
    const tf = Math.min(0.6, d / Math.max(3, vs)), fx = dx + porteur.vx * tf, fy = dy + porteur.vy * tf, fd = hyp(fx, fy) || 1;
    Object.assign(e, { x: fx / fd, y: fy / fd, recul: false });
  }
  // LE BON MOMENT (`ECHEC`, js/physique.js ; 19 déc. 2026) : la charge ne renverse que si le contact tombe au début de l'élan et qu'on arrive vite ;
  // elle presse quand le contact viendra dans `ECHEC.vif` (à `CHARGE_IA` près) et que son rapprochement suffit, sinon elle ne s'élance pas.
  const vc = ((s.vx - porteur.vx) * dx + (s.vy - porteur.vy) * dy) / d, tc = (d - s.rayon - porteur.rayon) / Math.max(vc, 0.1);
  // … ET SE TROMPE COMME UN HUMAIN (V39, tranche 4 ; JP, 20 déc. 2026 : *l'échec voulu renverse environ 20 %*) : elle presse
  // parfois trop tôt (jusqu'à `ECHEC_IA.avance` s), et parfois sans arriver assez vite (`ECHEC_IA.vitesse` du rapprochement voulu) :
  // c'est alors une poussée. Parfaite, elle renversait 50 à 69 % de ses élans ; un humain simulé, 20 %.
  if (d < CHASSE_IA.charge * frappe && Math.abs(plier(Math.atan2(dy, dx) - s.cap)) < ECHEC_IA.devant
    && vc >= ECHEC.arrivee * PATIN.vMax / frappe * ECHEC_IA.vitesse && tc <= ECHEC.vif * CHARGE_IA * frappe + erreurDEchec(etat, memo)) { e.echec = true; memo.erreurEchec = null; }
  return e;
}


/* ---------- l'équipe sans la rondelle ---------- */
/*
 * QUI VA CHERCHER LA RONDELLE LIBRE (`rencontre`, js/physique.js : la même poursuite que le changement de joueur). Le premier des
 * nôtres y va, coupe sa route où il la croisera et y arrive lancé, au lieu de freiner sur elle. Le joueur que tu tiens ne compte pas (JP, 27 déc. 2026 :
 * *cpu de l'équipe du joueur va les faire récupérer*) : tes coéquipiers te la laissaient dès que tu étais le plus près. Chez eux, un
 * avant ; les défenseurs tiennent leur bleue. À moins de `vite` s d'elle, il se pose dessus. Rend le point et le temps, ou null.
 */
const RECUPERE = { vite: 0.2 };
function vaRecuperer(etat, s, miens, chezEux) {
  const qui = miens.filter(m => m.auSol <= 0 && m.id !== etat.controles[s.equipe] && !(chezEux && m.poste === 'D'));
  if (!qui.includes(s)) return null;
  const moi = rencontre(etat, s);
  return qui.every(m => m === s || rencontre(etat, m).t >= moi.t) ? moi : null;
}
function defendre(etat, s, memo, a, but, monBut, u, miens, adv, porteur) {
  const R = etat.rondelle;
  // Qui chasse : le plus proche de la rondelle (par le temps pour y arriver, à la pointe des lames), un deuxième si elle est libre.
  const tempsVers = m => {
    if (porteur) return hyp(porteur.x - m.x, porteur.y - m.y) / PATIN.vMax;
    let meilleur = Infinity;
    for (let t = 0; t <= 2.5; t += 0.25) {
      const f = Math.max(0, 1 - 0.98 * t / Math.max(0.1, hyp(R.vx, R.vy)));
      const px = R.x + R.vx * t * (1 - (1 - f) / 2), py = R.y + R.vy * t * (1 - (1 - f) / 2);
      if (hyp(px - m.x, py - m.y) / PATIN.vMax <= t) { meilleur = t; break; }
      meilleur = Math.min(meilleur, Math.max(t, hyp(px - m.x, py - m.y) / PATIN.vMax));
    }
    return meilleur;
  };
  // QUI CHASSE (le lot 5) : par le temps pour y arriver, le meilleur défenseur avec `CHASSE_COTE` s d'avance par point de `selon`
  // entre avants seulement : le défenseur qui chassait à leur place quittait l'enclave (tous : 23 tirs de l'enclave accordés par
  // match au lieu de 21,3, et l'humain simulé marquait 3,4 au lieu de 2,8)
  const tempsCote = m => tempsVers(m) - (m.poste !== 'D' ? CHASSE_COTE * (defenseDe(m) - 1) : porteur && hyp(porteur.x - monBut.x, porteur.y) < DEVANT_FILET.pres ? DEVANT_FILET.avance : 0) - (porteur && m.memo && m.memo.chasseT > etat.t - 0.25 ? CHASSE_TIENT : 0);
  const ordre = miens.slice().sort((p, q) => tempsCote(p) - tempsCote(q));
  const rang = ordre.indexOf(s);
  const notreZone = u(R.x) < -BLEUE;
  // LE DÉSAVANTAGE, en zone : la boîte devant notre gardien ; le plus proche ne sort que si le porteur entre dans le carré.
  const desavantage = miens.length < adv.length && notreZone && !(porteur && porteur.equipe === s.equipe);
  const dansLeCarre = porteur && u(porteur.x) < -(LIGNE_BUT - 9.5) && Math.abs(porteur.y) < 5;
  // … et hors de notre zone (le lot 6, `AVANTAGE`) : pas d'échec avant ; seul le plus près chasse la rondelle libre ;
  // les autres attendent dans notre zone, la boîte prête.
  const recul = miens.length < adv.length && !notreZone && !(porteur && porteur.equipe === s.equipe);
  // La rondelle libre dans leur zone, à nous en dernier : le deuxième chasseur, s'il est l'avant le plus près du filet,
  // y va plutôt (le retour, l'écran) ; le premier chasse toujours.
  const attaqueLibre = !porteur && R.dernier && R.dernier.equipe === s.equipe && u(R.x) > BLEUE;
  // LE RETOUR (`FONCE.retour`) : libre à moins de ça de leur filet, les deux plus près sautent dessus, sans compter celui que tu tiens
  const retour = attaqueLibre && s.poste !== 'D' && hyp(but.x - R.x, R.y) < FONCE.retour && ordre.filter(m => m.id !== etat.controles[s.equipe] && m.poste !== 'D').indexOf(s) < 2;
  const versLeFilet = attaqueLibre && !retour && rang === 1 && s.poste !== 'D' && plusPresDuFilet(etat, s, miens, a);
  const versLeHaut = attaqueLibre && rang === 1 && !versLeFilet && s.poste !== 'D' ? enHaut(R, a) : null;
  // L'ÉCHEC AVANT (`STRATEGIES`) : agressif, le porteur dans sa zone, le deuxième avant presse aussi ; la trappe, le porteur
  // hors de notre zone, l'avant le plus près le ralentit (il le contient) et les autres bouchent la zone neutre.
  const st = strategieDe(etat, s.equipe), leurs = porteur && porteur.equipe !== s.equipe && !desavantage && !recul;
  // … ou LA PRESSION (`PRESSION`) : on vient de la perdre chez eux, tout de suite deux avants dessus
  const presse = !desavantage && !recul && !(porteur && porteur.equipe === s.equipe) && u(R.x) > BLEUE && etat.t - (etat.equipes[s.equipe].chezEux ?? -99) < PRESSION.duree;
  const pince = leurs && st.echecAvant === 'agressif' && u(R.x) > BLEUE, agressif = pince || (presse && !!porteur);
  const trappe = leurs && !presse && st.echecAvant === 'trappe' && !notreZone;
  const deuxieme = agressif ? ordre.find(m => m !== ordre[0] && m.poste !== 'D') : null;
  const ralentit = trappe ? ordre.find(m => m.poste !== 'D') || ordre[0] : null;
  // LE DÉFENSEUR PRUDENT (V39, tranche 2 ; JP, 20 déc. 2026 : *environ une échappée par club et par match*) : la rondelle
  // libre au fond de leur zone (un retour, un tir dévié), il la laisse aux avants et tient la bleue. Mesuré : les échappées
  // naissaient d'abord d'un tir ou d'un vol chez eux, les défenseurs encore lancés vers leur filet à eux, à 5 m/s.
  const prudent = s.poste === 'D' && !porteur && u(R.x) > BLEUE + PRUDENT.libre && miens.some(m => m.poste !== 'D' && m.auSol <= 0);
  // Il vaut dans chaque stratégie : il ne joue que sur la rondelle LIBRE ; l'échec avant agressif et la trappe, eux, sur un PORTEUR
  // adverse (le deuxième qui presse est un avant) : l'agressif reste agressif sur le porteur, ses défenseurs pincent (`pince`).
  // LEUR PASSE EN ROUTE : un seul la court ; le deuxième garde son homme.
  const receveur = porteur ? null : adv.find(o => o.id === R.passeVers) || null;
  const fige = etat.aide && etat.retour && etat.retour.equipe === s.equipe && !etat.humains.includes(s.equipe) && etat.t - etat.retour.t < etat.aide.retour;
  const recupere = !porteur && !desavantage && !fige && vaRecuperer(etat, s, miens, u(R.x) > BLEUE);
  // LE DÉFENSEUR MONTE SUR LUI (`MONTE`) : devant le porteur qui s'en vient, le plus près des siens, un autre derrière en couverture
  const ecartDe = m => hyp(m.x - porteur.x, m.y - porteur.y), devantLuiD = m => m.auSol <= 0 && u(m.x) < u(porteur.x) - 0.5;
  const face = leurs && !trappe && u(porteur.x) < MONTE.des && u(porteur.x) > -(BLEUE + MONTE.jusque) ? miens.filter(devantLuiD) : [];
  // jamais en laissant un attaquant seul devant le filet : un des siens est plus bas que leur plus avancé
  const bas = Math.min(...adv.map(o => u(o.x)));
  const monteur = face.length > 1 ? face.filter(m => m.poste === 'D' && ecartDe(m) < MONTE.pres && face.some(x => x !== m && u(x.x) < bas + MONTE.couvre)).sort((p, q) => ecartDe(p) - ecartDe(q))[0] : null;
  const chasse = recupere || s === monteur ? true : (fige && !porteur) || (monteur && s.poste === 'D') ? false : desavantage ? (rang === 0 && (dansLeCarre || !porteur))
    : recul ? rang === 0 && !porteur && tempsVers(s) < AVANTAGE.libre
      : trappe ? s === ralentit
        : !prudent && (retour || rang === 0 || (!porteur && rang === 1 && !versLeFilet && !versLeHaut && !receveur) || s === deuxieme);
  // LA LECTURE (`LECTURE`) : sur le porteur qui vient de la prendre, ou sur le receveur d'une passe qu'on ne coupera pas avant lui,
  // le chasseur tient son écart (lui seul depuis le 23 déc. 2026 : les autres lâchaient leur homme) : entre lui et notre filet, à la distance où l'on est.
  if (chasse && porteur) memo.chasseT = etat.t;
  const lu = !desavantage && (!presse || s.poste === 'D') && lecture(etat, s, porteur, adv, tempsVers);
  if (lu && chasse) {
    const lx = monBut.x - lu.x, ly = monBut.y - lu.y, dl = hyp(lx, ly) || 1, d = hyp(lu.x - s.x, lu.y - s.y);
    const c = dansLaGlace(lu.x + lx / dl * d, lu.y + ly / dl * d);
    // il se rapproche de lui plus vite que `approche` m/s : le bâton à l'envers contre sa vitesse relative (l'erre le portait dessus)
    const rx = s.vx - lu.vx, ry = s.vy - lu.vy, ferme = (rx * (lu.x - s.x) + ry * (lu.y - s.y)) / (d || 1), rv = hyp(rx, ry) || 1;
    if (ferme > LECTURE.approche) return { x: -rx / rv, y: -ry / rv };
    return retenir(s, a, R, espacer(s, miens, vers(s, c.x, c.y, 1.5, lu), 2.2, adv.filter(o => o !== lu)));
  }
  // LA PORTE FERMÉE (`PRESSION`) : le porteur vient de nous la prendre chez lui ; un des nôtres l'attend où il croisera la bleue
  if (presse && porteur && !chasse && s.poste !== 'D') {
    const tb = (u(porteur.x) - BLEUE) / Math.max(2, -(porteur.vx * a)), yb = clamp(porteur.y + porteur.vy * Math.min(tb, 1), -W / 2 + 1.5, W / 2 - 1.5), xb = a * (BLEUE + PRESSION.porte);
    const portier = miens.filter(m => m !== ordre[0] && m !== deuxieme && m.poste !== 'D' && m.auSol <= 0 && u(m.x) < u(porteur.x) && m.id !== etat.controles[s.equipe]).sort((p, q) => hyp(xb - p.x, yb - p.y) - hyp(xb - q.x, yb - q.y))[0];
    if (portier === s) { memo.homme = null; memo.chasseT = etat.t; return vers(s, xb, yb, 1, porteur); }
  }
  // FONCER AU FILET (`FONCE`) : notre tir file vers leur filet, les avants qui n'ont pas tiré y vont, un de chaque côté, avant que le retour sorte
  if (!porteur && !desavantage && !recul && s.poste !== 'D' && R.dernier && R.dernier.equipe === s.equipe && !R.passeVers && u(R.x) > BLEUE && R.vx * a > FONCE.vite && R.dernier.id !== s.id) {
    const F = miens.filter(m => m.poste !== 'D' && m.id !== R.dernier.id && m.auSol <= 0).sort((p, q) => p.y - q.y || (p.id < q.id ? -1 : 1));
    const y = (F.length < 2 ? -Math.sign(R.y || 1) : F.indexOf(s) ? 1 : -1) * FONCE.large;
    memo.homme = null; memo.auFilet = etat.t;
    return espacer(s, miens, vers(s, a * (LIGNE_BUT - FONCE.devant), y, 0.8), 2, []);
  }
  if (chasse) {
    memo.homme = null;
    let cible, e;
    if (porteur) {
      cible = { x: porteur.x + porteur.vx * 0.3, y: porteur.y + porteur.vy * 0.3 };
      // LE DÉFENSEUR CONTIENT au lieu de foncer : encore du bon côté du porteur qui monte, hors de notre fond de zone, il
      // se place devant lui sur sa ligne vers notre filet, à un écart qui suit sa vitesse, et l'attend.
      const ligne = { x: monBut.x - porteur.x, y: monBut.y - porteur.y }, dl = hyp(ligne.x, ligne.y) || 1;
      const contient = (s.poste === 'D' || s === ralentit) && u(s.x) < u(porteur.x) && u(porteur.x) > -(LIGNE_BUT - 9);
      if (contient) {
        const fonce = Math.max(0, -(porteur.vx * a));
        const ecart = clamp(Math.min(CONTENIR.base + CONTENIR.parVitesse * fonce + CONTENIR.elan * perteDElan(fonce, s, a), CONTENIR.serre * (dl - CONTENIR.ferme)), CONTENIR.base, CONTENIR.max);
        cible = { x: porteur.x + ligne.x / dl * ecart, y: porteur.y + ligne.y / dl * ecart };
      }
      // il contient au ressort amorti (sa place, et la vitesse du porteur) : il ne freine plus en arrivant, il l'accompagne
      if (contient) {
        const k = CONTENIR.amorti / defenseDe(s), ax = cible.x - s.x + k * (porteur.vx - s.vx), ay = cible.y - s.y + k * (porteur.vy * CONTENIR.travers - s.vy), m = Math.max(CONTENIR.doux, hyp(ax, ay));
        e = { x: ax / m, y: ay / m };
      } else e = vers(s, cible.x, cible.y, CHASSE_IA.arrivee, porteur);   // on arrive en freinant (à sa vitesse à lui) : la charge, c'est le bouton
      const dx = porteur.x - s.x, dy = porteur.y - s.y, d = hyp(dx, dy);
      if (contient && d < CHASSE_IA.reculPres && e.x * -a > CHASSE_IA.reculCap && -(porteur.vx * a) < CONTENIR.pivote) e.recul = true;
      if (d < CHASSE_IA.garde && contient) e.garde = { x: 0, y: 0 };   // il contient, le bâton sorti
      const devant = Math.abs(plier(Math.atan2(dy, dx) - s.cap)) < CHASSE_IA.devant;
      // Dans son dos et près de lui : on ne fonce pas (la charge par-derrière, c'est deux minutes), on se colle et on harponne.
      const dansSonDos = (dx * Math.cos(porteur.cap) + dy * Math.sin(porteur.cap)) > CHASSE_IA.dos * d;
      if (dansSonDos && d < CHASSE_IA.dosPres) { e.x *= CHASSE_IA.dosLent; e.y *= CHASSE_IA.dosLent; }
      // Le harpon à portée, de face ; la mise en échec de face, en fonçant — jamais par-derrière, c'est deux minutes. La
      // rondelle cachée derrière son corps (il protège, le lot 3), on ne harponne pas dans le dos : on le serre et on attend.
      // Collé à lui, de côté (le lot 4) : on lui soulève le bâton, caché ou pas — le même bouton que le harpon.
      const cachee = corpsEntre(s, porteur, R);
      if (s.harponRepos <= 0 && leveraitLeBaton(etat, s)) { if (etat.de() < CHASSE_IA.leve * aideA(etat, porteur).baton) e.tir = true; }
      else if (d < porteeDuHarpon(s) + CHASSE_IA.harponMarge / defenseDe(s) && devant && !cachee && s.harponRepos <= 0 && etat.de() < CHASSE_IA.harpon * aideA(etat, porteur).baton) e.tir = true;
    } else {
      const t = tempsVers(s);
      cible = { x: R.x + R.vx * Math.min(t, 2), y: R.y + R.vy * Math.min(t, 2) };
      // À notre bleue d'attaque, un coéquipier encore dedans : on la cueille du dehors, sans la ramener dans la zone.
      if (u(R.x) <= BLEUE && u(cible.x) > BLEUE - 4 && unDesNotresDedans(s, miens, a)) cible.x = a * Math.min(u(cible.x), BLEUE - 1.2);
      cible = dansLaGlace(cible.x, cible.y);
      // LE SOUTIEN (21 déc. 2026, la revue au doigt) : la rondelle libre hors de leur zone, on la chasse sans glisser dedans
      // avant elle (`retenir`) — elle se décolle un instant de la lame du porteur près de la bleue, et le coéquipier qui la
      // chassait lancé y entrait : 12 des 17 hors-jeu de tes coéquipiers sur 20 matchs
      if (recupere) {
        const q = u(R.x) <= BLEUE && u(recupere.x) > BLEUE - 4 && unDesNotresDedans(s, miens, a) ? a * Math.min(u(recupere.x), BLEUE - 1.2) : recupere.x;
        const d = hyp(q - s.x, recupere.y - s.y) || 1;
        return retenir(s, a, R, recupere.t > RECUPERE.vite ? { x: (q - s.x) / d, y: (recupere.y - s.y) / d } : vers(s, q, recupere.y, 0.5));
      }
      e = retenir(s, a, R, vers(s, cible.x, cible.y, 0.5));
    }
    return e;
  }
  // Les autres se placent : entre la rondelle et notre filet, chacun sur un adversaire.
  const D = miens.filter(m => m.poste === 'D'), iD = D.indexOf(s);
  let cible, homme = null, prise = 0, attaque = false, aide = null;
  if (desavantage) {
    // LA BOÎTE SUIT SA DN (le lot 5 ; JP, 21 déc. 2026, sur carte : *L'ordinateur place selon la DN*) : la bonne unité la serre,
    // la faible l'ouvre, ÷ sa DN entre `BOITE_DN` (poussée à fond, tous à 10, 1 500 punitions de 24 s : × 0,7, 22,5 % d'avantages
    // réussis ; × 1,4, 32,3 % ; 27,3 % telle quelle ; le carré où l'on sort, × 1,5 ou jamais, restait dans le bruit)
    const k = clamp(1 / defenseDe(s), BOITE_DN.min, BOITE_DN.max);
    const coins = [{ x: monBut.x + a * 3.5 * k, y: -2.8 * k }, { x: monBut.x + a * 3.5 * k, y: 2.8 * k }, { x: monBut.x + a * 8.5 * k, y: -3.5 * k }, { x: monBut.x + a * 8.5 * k, y: 3.5 * k }];
    const ordreBoite = miens.slice().sort((p, q) => (p.poste === 'D' ? 0 : 1) - (q.poste === 'D' ? 0 : 1) || p.id.localeCompare(q.id));
    cible = coins[Math.min(ordreBoite.indexOf(s), coins.length - 1)];
    // Le carré glisse vers le côté de la rondelle.
    cible = { x: cible.x, y: cible.y + clamp(R.y, -4, 4) * 0.35 };
  } else if (recul) {
    const postes = [{ x: -a * (BLEUE + AVANTAGE.attente), y: -5 }, { x: -a * (BLEUE + AVANTAGE.attente), y: 5 }, { x: -a * (BLEUE + AVANTAGE.attente + 4.5), y: -3 }, { x: -a * (BLEUE + AVANTAGE.attente + 4.5), y: 3 }];
    const autres = miens.filter(m => m !== ordre[0]), D2 = autres.filter(m => m.poste === 'D'), F2 = autres.filter(m => m.poste !== 'D');
    const hauts = postes.slice(0, 2), bas = postes.slice(2);
    cible = s.poste === 'D' ? posteDe(s, D2, D2.length > bas.length ? [...bas, ...hauts] : bas) : posteDe(s, F2, F2.length > hauts.length ? [...hauts, ...bas] : hauts);
  } else {
    // LA FORMATION : qui chasse tient le poste de la rondelle, les autres se partagent le reste ; chez nous l'essaim ou
    // la boîte, chez eux le 2-1-2 ou le 1-2-2, selon la stratégie. De son poste, chacun couvre l'adversaire de sa zone.
    const leurZone = u(R.x) > BLEUE;
    const fixes = porteur ? [[ralentit || ordre[0], R], [deuxieme, R]] : [[ordre[0], R], [receveur ? null : ordre[1], R]];
    const tous = formationDe(s, a, porteur ? 'tenue' : 'libre', R, fixes, miens, { serre: st.zone === 'boite', prudent: st.echecAvant === '1-2-2', trappe, agressif: pince });
    cible = tous[s.id] || { x: s.x, y: s.y };
    cible = { x: cible.x, y: cible.y };
    // CHACUN SON HOMME (`HOMME`) : la rondelle à eux ou disputée, il glisse de son poste vers l'homme qu'il garde.
    if (!attaqueLibre) {
      const but0 = porteur ? aideDe(miens, ralentit || ordre[0], porteur, monBut) : null;
      if (but0 && but0.qui === s) aide = but0;
      homme = attribuer(etat, s.equipe, miens, [...fixes.map(x => x[0]), but0 && but0.qui].filter(Boolean), adv, porteur || receveur, tous, monBut)[s.id] || null;
      prise = priseDe(u(R.x)) * (st.zone === 'boite' && notreZone ? HOMME.boite : trappe ? HOMME.trappe : 1) * (porteur || receveur ? 1 : HOMME.disputee);
    }
    if (leurZone) {
      // LA RONDELLE LIBRE, À NOUS EN DERNIER (un tir, un retour, une passe ratée) : on attaque encore, un avant qui ne
      // chasse pas va au filet, sur la ligne du tir (le retour, l'écran).
      const F2 = miens.filter(m => m !== ordre[0] && (porteur || m !== ordre[1]) && m.poste !== 'D');
      if (!porteur && R.dernier && R.dernier.equipe === s.equipe && s.poste !== 'D' && (versLeFilet || plusPresDuFilet(etat, s, F2, a))) {
        cible = posteEcran(etat, s.equipe, a, R); memo.auFilet = etat.t; attaque = true;
      } else if (versLeHaut) { cible = versLeHaut; attaque = true; }
    }
  }
  memo.homme = homme ? homme.id : null;
  const repli = porteur && porteur.equipe !== s.equipe && !desavantage && u(porteur.x) < REPLI.depuis && u(s.x) > u(porteur.x) - REPLI.marge;
  // Personne entre le porteur et notre filet : le plus près du filet y va, son homme attendra.
  const seul = repli && !miens.some(m => m !== s && m.auSol <= 0 && u(m.x) < u(s.x));
  const colle = homme && !attaque && !seul ? (repli ? Math.max(prise, HOMME.repli) : prise) : 0;
  if (colle) {
    const g = devantLui(s, homme, monBut), k = colle;
    cible = { x: cible.x + (g.x - cible.x) * k, y: cible.y + (g.y - cible.y) * k };
  }
  // LE HORS-JEU, aussi sans la rondelle : elle est sortie de leur zone, on en sort aussi (on se remet en jeu), pour
  // pouvoir y revenir avec elle ; sinon, la reprendre à la bleue, c'est un hors-jeu.
  if (u(R.x) <= BLEUE) { const lim = avantLaBleue(s, a, MARGE_BLEUE); if (u(cible.x) > lim) cible = { x: a * lim, y: cible.y }; }
  // LES DÉFENSEURS ne se laissent pas déborder : entre l'attaquant le plus avancé et notre filet, l'écart selon sa vitesse.
  if (iD >= 0 && !desavantage && !(homme && notreZone)) cible = duBonCote(cible, a, u, adv, pince ? st.pince : 0, s);   // à l'échec avant agressif, ils pincent
  // LE REPLI : le porteur adverse nous a dépassés, on revient entre lui et notre filet avant de reprendre son poste.
  // (Chacun sur SON homme depuis le 23 déc. 2026 : tous revenaient vers le porteur, c'était la moitié de l'essaim.)
  if (repli && (!homme || seul) && (seul || miens.filter(m => m !== s && m.auSol <= 0 && u(m.x) < u(porteur.x) - REPLI.marge).length < HOMME.retour)) cible = { x: a * Math.max(-(LIGNE_BUT - 2), Math.min(u(cible.x), u(porteur.x) - REPLI.devant)), y: clamp(porteur.y * REPLI.couloir + s.y * (1 - REPLI.couloir), -REPLI.large, REPLI.large) };
  if (aide) cible = { x: aide.x, y: aide.y };
  // sans homme, il tient sa place à `large` m du porteur au moins
  else if (porteur && notreZone && !homme && !seul && !desavantage) {
    const dx = cible.x - porteur.x, dy = cible.y - porteur.y, d = hyp(dx, dy);
    if (d < HOMME.large) {
      const lx = monBut.x - porteur.x, ly = monBut.y - porteur.y, L = hyp(lx, ly) || 1, nx = d > 0.5 ? dx / d : lx / L, ny = d > 0.5 ? dy / d : ly / L;
      cible = { x: a * Math.max(-(LIGNE_BUT - 2), u(porteur.x + nx * HOMME.large)), y: porteur.y + ny * HOMME.large };
    }
  }
  cible = dansLaGlace(cible.x, cible.y);
  const libreDuPorteur = porteur && notreZone && !desavantage && !aide && !seul;
  const e = retenir(s, a, R, espacer(s, miens, ecarter(s, libreDuPorteur ? porteur : null, colle ? suivre(s, cible, homme, colle) : vers(s, cible.x, cible.y, 1)), colle ? 1.4 : 2.2, memo.auFilet === etat.t ? [] : adv.filter(o => o !== porteur && o !== homme)));
  if (memo.auFilet === etat.t && hyp(but.x - s.x, but.y - s.y) < 5) e.tir = true;   // le bâton sur la glace : la déviation
  // (`RECULONS` : pas devant un porteur lancé — à reculons, il lui rendait 3 m/s et se faisait passer.)
  // LE DÉFENSEUR RECULE face au porteur qui descend sur lui, quand il est près : il va vers son filet, le cap tenu vers
  // la rondelle. Loin, il se retourne et patine de face, plus vite, pour garder son écart. Débordé, il ne recule plus : il
  // se retourne et revient de face (à reculons, il va moins vite que le porteur).
  if (iD >= 0 && porteur && !repli && u(porteur.x) < u(s.x) + 7 && e.x * -a > 0.3 && Math.max(0, -(porteur.vx * a)) < RECULONS) e.recul = true;
  return e;
}
