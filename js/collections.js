/*
 * Les collections à l'essai. Six maisons, chacune avec cinq produits.
 * Un dessin de série et une édition sont deux choix indépendants.
 * Une seule réserve dans l'encre. La photo et son secours restent à cartes.js.
 */
import { couperLeNom, esc } from './util.js';
import { getTeamBand } from './logos.js';

export const MAISONS = [
  ['Gradins', 'Affiche', 'Billet', 'Fanion', 'Télé-match', 'Chandail'],
  ['Objectif', 'Reportage', 'Contact', 'Ligne de but', 'Une', 'Panoramique'],
  ['Élan', 'Percée', 'Ruban', 'Relais', 'Échappée', 'Accélération'],
  ['Blason', 'Écusson', 'Cocarde', 'Turbine', 'Honneur', 'Pavillon'],
  ['Platine', 'Galerie', 'Gaufrage', 'Épreuve', 'Poinçon', 'Héritage'],
  ['Boréal', 'Onde', 'Éclipse', 'Orbites', 'Éclats', 'Aurore'],
];

const polices = [
  'Ultra', 'Archivo Black', 'Oswald', 'Anton', 'Barlow Condensed', 'Kanit', 'Exo 2',
  'Bebas Neue', 'Michroma', 'Playfair Display', 'Rajdhani', 'Russo One', 'Teko',
  'Alfa Slab One', 'Righteous', 'Big Shoulders Display', 'Orbitron', 'Graduate', 'Bungee',
];
const voix = [
  [0, 13, 14, 3, 1, 18], [2, 7, 9, 4, 15, 10], [3, 2, 5, 11, 6, 5],
  [17, 1, 11, 11, 4, 16], [9, 9, 9, 8, 9, 15], [14, 3, 18, 16, 6, 16],
];
let numero = 0;
const rep = (n, f) => Array.from({ length: n }, (_, j) => f(j)).join('');
const trait = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const forme = (d, c) => `<path d="${d}" fill="${c}"/>`;
const bloc = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const rond = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const groupe = (tr, dessin) => `<g transform="${tr}">${dessin}</g>`;
const etoile = (x, y, r, c) => groupe(`translate(${x} ${y}) scale(${r/10})`, forme('M0-10L2.4-3 9.6-3 3.9 1.2 6 9 0 5-6 9-3.9 1.2-9.6-3-2.4-3Z', c));
const miroirs = f => f + groupe('translate(500 0) scale(-1 1)', f);
const bord = m => `M${m} ${m}H${500-m}V${700-m}H${m}Z`;

// Les coordonnées de composition sont sur 500 × 700. Le carton couché a sa
// propre proportion de lettres et d'écusson, même rangé de côté au vestiaire.
export function dessinCollection(c) {
  const an = parseInt(c.saison, 10);
  const d = Math.floor((an - 1970) / 10);
  const i = c.modele;
  if (!Number.isInteger(i) || i < 1 || i > 30 || !(d >= 0 && d < 6)) return null;
  const maison = Math.floor((i - 1) / 5), produit = (i - 1) % 5 + 1;
  const titre = MAISONS[maison][0] + ' · ' + MAISONS[maison][produit];
  const { bg: a, ink: ia, stripe: b, stripeInk: ib } = c.encres || getTeamBand(c.code, c.saison);
  const p = ['#fff2ce','#fffbec','#f9f9f4','#edf0f5','#fff','#f7fbff'][d];
  const n = ['#241d20','#102039','#121118','#151820','#102439','#0c142a'][d];
  const [prenom, nom] = couperLeNom(c.joueur || '');
  const [club, lieu] = (c.equipe || c.code || '').split(/ (?:de la |de l['’]|du |des |de |d['’])/i);
  const ville = (lieu || c.code || '').replace(/ \(.+\)$/, '');
  const millesime = String(c.saison).slice(d < 2 ? 2 : 0);
  const f = voix[maison][d], sous = [1, 4, 7, 10, 15, 10][d];
  const uid = 'tirage-' + (++numero);
  let defs = '', dessin = '', mots = '', zone = '', ecusson;
  let haut = 0, bas = 700, gauche = 0, droite = 500;
  const degrade = (id, couleurs, y = '15%') => {
    defs += `<linearGradient id="${uid}-${id}" x2="100%" y2="${y}">${couleurs.map((coul, j) => `<stop offset="${j/(couleurs.length-1)}" stop-color="${coul}"/>`).join('')}</linearGradient>`;
    return `url(#${uid}-${id})`;
  };
  const metal = d < 2 ? b : degrade('filet', [
    ['#a2782e','#ffec98','#fff8d6','#be8237','#ffdc88','#94673a'],
    ['#616978','#cad6de','#fff','#7b8a98','#f1ffff','#8394ad','#485465'],
    ['#a6acb4','#fff','#c2ccd9','#fff','#95a7b7'],
    ['#8f77d6','#97ecff','#ffefd1','#ffa881','#fffdff','#56cafa','#7780d4'],
  ][d-2], d === 5 ? '73%' : '15%');
  const filet = d < 2 ? a : metal;
  const fond = c => { dessin += bloc(0, 0, 500, 700, c); };
  const logo = (x, y, taille) => { ecusson = [x, y, taille]; };
  const medaille = (x, y, r) => {
    dessin += rond(x,y,r,n) + rond(x,y,r-2,metal) + rond(x,y,r-7,p);
    logo(x,y,2.55*r);
  };
  function texte(champ, valeur, x, y, largeur, h, police, couleur, angle = 0, pente = 0) {
    if (!valeur) return;
    const w = Math.min(largeur, Math.max(h * .55, Array.from(valeur).length * h * .93));
    const gras = [4,6].includes(police) ? 800 : police === 5 ? 900 : [9,10,15,16].includes(police) ? 700 : 400;
    const style = [5,6,9].includes(police) ? 'italic' : 'normal';
    const taille = h;
    mots += groupe(`translate(${x} ${y}) rotate(${angle}) skewX(${pente})`,
      `<text data-champ="${champ}" style="font-family:'${polices[police]}','Barlow Condensed',sans-serif;font-style:${style};font-weight:${gras};font-size:${taille}px;letter-spacing:0;text-transform:none" text-anchor="middle" fill="${couleur}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${esc(valeur)}</text>`);
  }
  const joueur = (...args) => texte('joueur', (c.joueur || '').toUpperCase(), ...args);
  const equipe = (...args) => texte('club', club.toUpperCase(), ...args);
  const villeDe = (...args) => texte('ville', ville.toUpperCase(), ...args);
  const annee = (...args) => texte('saison', millesime, ...args);
  const famille = (...args) => texte('nom', nom.toUpperCase(), ...args);
  const petit = (...args) => texte('prenom', prenom.toUpperCase(), ...args);
  const marque = (...args) => texte('marque', MAISONS[maison][0].toUpperCase(), ...args);
  // La boîte de cadrage reste indépendante du tracé. La réserve peut être
  // ovale, en biais, etc. Le centre du visage se calcule dans cette boîte.
  function photo(tracé, y, fin, x = 0, max = 500, épaisseur = 0) {
    zone = tracé;
    haut = y; bas = fin; gauche = x; droite = max;
    if (épaisseur) dessin += trait(zone, n, épaisseur + 5) + trait(zone, p, épaisseur + 2) + trait(zone, filet, épaisseur / 2);
  }
  // Les encres et le travail du support sont propres à chaque époque.
  fond(p);
  const ornement = (couleur, autre) => {
    fond(couleur);
    if (d === 0) dessin += rep(4,j => bloc(6+j*10,0,10,700,[a,b,p,n][j]));
    if (d === 1) dessin += trait(bord(10),autre,7) + trait(bord(18),p,4) + trait(bord(23),a,2);
    if (d === 2) dessin += rep(28,j => forme(`M${j*26-210} 0l-210 700h${j%4?3:13}l230-700Z`, j%4 ? autre : metal));
    if (d === 3) dessin += rep(40,j => trait(`M0 ${j*18-60}Q250 ${j*18+100} 500 ${j*18-60}`,j%6 ? autre : metal, j%6 ? 1 : 4));
    if (d === 4) dessin += forme('M0 0H315L0 145ZM500 700H109L500 461Z',autre) + trait('M0 156L350 0M500 436L72 700',metal,4);
    if (d === 5) dessin += miroirs(rep(14,j => forme(`M0 ${j*52}l${j%2?62:118}-113L0 ${j*52+86}Z`,[metal,autre,a,n][j%4]) + trait(`M0 ${j*52+31}l97-119`,metal,2)));
  };
  // Gradins : le nom du club s'imprime comme une affiche.
  switch (i) {
    case 1: {
      ornement(p,b);
      dessin += forme('M14 160V111Q18 14 121 14H486V143Z',a) + forme('M23 139V107Q28 22 118 22H477V133Z',b);
      dessin += bloc(468,111,17,488,a) + bloc(17,594,469,87,a) + bloc(126,655,360,26,b);
      const courbe = [43,14,0,21,0,35][d];
      photo(`M35 118Q250 ${118-courbe} 465 118V566Q465 588 441 588H162A79 79 0 0 0 35 544Z`,118-courbe/2,588,35,465,8);
      medaille(84,606,73);
      const lettres = Array.from(club.toUpperCase()), pas = Math.min(83,401/lettres.length);
      lettres.forEach((l,j) => {
        const dx = (j-(lettres.length-1)/2)*pas;
        const y = 91 + courbe*.28*(dx/200)**2;
        if (d === 0) texte('ombre',l,256+dx,y+4,pas,76,f,'#d96424',dx/20);
        texte('club',l,253+dx,y,pas,76,f,ib,dx*courbe/860);
      });
      joueur(317,641,306,45,3,ia,0,-6); villeDe(238,675,137,20,1,ib); annee(420,675,91,19,sous,ib);
      break;
    }
    case 2:
      ornement(a,b);
      dessin += bloc(12,14,476,672,p) + bloc(38,95,424,7,b) + bloc(348,15,3,76,n);
      photo('M28 115H472V514Q441 519 441 546H59Q59 519 28 514Z',115,546,28,472,4);
      dessin += rep(25,j => bloc(32+18*j,567,9,3,n));
      equipe(201,79,280,59,f,n); annee(408,76,94,31,7,n);
      joueur(202,632,332,51,4,n); villeDe(218,667,210,27,1,n); logo(431,629,116);
      break;
    case 3:
      ornement(b,p);
      dessin += forme('M0 0H108V568L55 637 0 568Z',a) + trait('M9 0V557L55 618 98 557V0',p,4);
      photo('M114 16H484V593H114Z',16,593,114,484,5);
      equipe(75,330,376,57,f,ia,-90); medaille(54,77,43);
      dessin += bloc(104,607,396,93,p);
      joueur(296,669,365,57,7,n); dessin += bloc(0,645,100,55,b); annee(52,681,81,26,2,ib);
      break;
    case 4:
      ornement(a,b);
      photo('M44 146Q44 75 114 63Q250 39 386 63Q456 75 456 146V470Q456 545 376 551H124Q44 545 44 470Z',50,551,44,456,16);
      dessin += bloc(0,0,500,47,a) + bloc(0,575,500,125,p) + bloc(142,578,7,115,a);
      logo(74,637,137); equipe(325,622,294,40,f,n); joueur(324,676,317,51,4,n);
      annee(250,39,117,30,1,ia); break;
    case 5:
      ornement(p,b);
      dessin += forme('M0 0H500V86L250 142 0 86Z',a) + trait('M0 80L250 136 500 80',b,12);
      photo('M8 106L250 161 492 106V559H8Z',106,559,8,492,4);
      equipe(250,78,342,60,f,ia);
      dessin += bloc(0,571,500,95,a) + bloc(0,666,500,17,b);
      medaille(409,606,66); joueur(175,634,309,47,3,ia);
      break;

    // Objectif : la scène occupe tout le champ, parfois jusqu'à la coupe.
    case 6:
      fond(n);
      photo('M0 0H500V541L445 557 480 561 378 572 419 575 267 590 292 584 26 608 61 599 0 602V105L46 88 96 36V0Z',0,608);
      dessin += forme('M0 0H96V36L46 88 0 105Z',metal)+forme('M0 0H88V33L41 82 0 95Z',n);
      texte('marque','O',34,54,47,60,5,p,-14); marque(37,71,64,14,1,p,-14);
      dessin += forme('M0 612L500 544V583L374 614 445 611 0 680Z',metal)+forme('M0 615L407 574 379 605 450 598 368 640 0 673Z',a);
      dessin += rep(6,j => trait(`M0 ${611+j*3}L${89+j*39} ${594+j*2}`,j%2?n:b,2));
      petit(93,651,143,30,f,ia,-6); famille(259,636,174,41,f,ia,-6);
      equipe(170,684,286,23,1,p,-3); logo(428,644,146);
      break;
    case 7:
      fond(n);
      photo('M0 56H500V616H0Z',56,616);
      dessin += rep(15,j => bloc(j*35+1,8,22,11,p)+bloc(j*35+1,682,22,11,p));
      marque(118,46,147,21,8,p); annee(411,48,114,27,10,p);
      dessin += bloc(403,583,89,89,p); logo(448,629,109);
      joueur(202,661,371,39,4,p); break;
    case 8:
      dessin += forme('M0 472L500 504V545L0 665Z',a)+forme('M0 510L256 546 0 615Z',b);
      photo('M0 0H500V470L419 527H199L126 550 87 518 0 542Z',0,550);
      dessin += forme('M0 621L500 487V700H0Z',p) + trait('M0 621L500 487',metal,5) + forme('M500 518V700H414Z',a);
      medaille(74,620,54); petit(191,646,103,36,15,n); famille(335,647,158,50,4,n);
      equipe(284,680,195,27,10,n); annee(465,670,58,16,4,ia,-60); break;
    case 9:
      dessin += bloc(0,0,500,8,a)+bloc(16,116,468,5,n);
      texte('joueur',c.joueur,249,96,446,75,9,n); annee(420,35,90,22,10,n);
      marque(84,35,123,21,1,n);
      photo('M16 136H484V651H16Z',136,651,16,484);
      equipe(239,686,327,29,1,n); medaille(428,623,47); break;
    case 10:
      fond(n); photo('M0 0H500V578H0Z',0,578);
      dessin += bloc(0,578,500,122,n) + bloc(0,584,136,116,p) + bloc(0,578,499,7,b) + bloc(136,585,364,80,a);
      logo(68,643,132); joueur(318,638,334,44,f,ia);
      dessin += bloc(136,665,310,35,n); equipe(285,691,242,24,1,p);
      break;
    // Élan : diagonales, bandes de chandail et décalages du point de fuite.
    case 11:
      fond(a); photo('M0 102L500 0V500L0 609Z',0,609);
      dessin += forme('M0 0H500L0 102ZM0 601L500 492V700H0Z',a)+trait('M0 103L500 0M0 610L500 501',p,8)+forme('M0 692L500 583V700H0Z',p);
      equipe(147,55,230,28,1,ia,-11); joueur(213,614,363,39,f,ia,-12,-8);
      medaille(438,645,43); annee(260,681,95,22,10,n);
      break;
    case 12:
      fond(n); photo('M15 15H368L483 127V675H361L15 460Z',15,675,15,483,6);
      dessin += forme('M0 482L355 700H0Z',b)+forme('M0 462L397 700H286L0 531Z',a);
      joueur(154,601,316,33,f,ia,31); logo(84,624,138); annee(212,682,76,20,10,ib);
      break;
    case 13:
      dessin += trait(bord(17),a,9)+trait(bord(25),b,3);
      photo('M35 35H465V518H158L119 555H35Z',35,555,35,465,10);
      dessin += forme('M17 564H129L168 528H483V598H17Z',b)+bloc(17,605,466,79,a);
      dessin += rep(3,j => forme(`M${129+j*19} 678l42-68h11l-42 68Z`,j%2?p:b));
      medaille(77,613,61);
      texte('joueur',c.joueur,321,580,290,49,2,ib,0,-9); equipe(349,664,238,44,f,ia);
      break;
    case 14:
      ornement(b,p); photo('M0 0H360L384 253 350 700H0Z',0,700,0,410);
      dessin += trait('M360 0L384 253 350 700',n,7)+forme('M365 151H500V700H351Z',a);
      famille(473,443,367,47,7,ia,-90); petit(421,469,243,23,4,ia,-90);
      medaille(424,75,53); break;
    case 15:
      ornement(a,n);
      photo('M0 0H500V467L365 524 388 480 0 573Z',0,573);
      dessin += forme('M0 590L330 510 308 557 500 480V588L0 648Z',p)+forme('M0 652L500 592V700H0Z',n);
      famille(186,611,322,53,f,n,-9); petit(164,669,267,32,1,p,-6); medaille(420,597,62);
      break;
    // Blason : l'écusson fait partie de la structure de la carte.
    case 16:
      ornement(a,b);
      photo('M43 80Q250 162 457 80V366Q457 504 250 586Q43 504 43 366Z',80,586,43,457,18);
      dessin += bloc(0,593,500,66,a); medaille(250,70,45); joueur(250,640,430,50,f,ia);
      dessin += bloc(0,657,500,43,p); equipe(250,690,304,31,7,n); break;
    case 17:
      ornement(p,b); photo('M250 50A219 257 0 1 1 249.99 50Z',50,564,31,469,19);
      dessin += bloc(0,575,500,125,n)+bloc(0,579,500,12,b);
      medaille(250,549,56);
      joueur(250,653,420,46,f,p); annee(250,684,100,23,1,p);
      dessin += miroirs(rep(2,j => etoile(38+j*50,547,12,a)));
      break;
    case 18:
      ornement(a,n);
      photo('M48 20H452Q408 199 480 364L414 550 250 569 86 550 20 364Q92 199 48 20Z',20,569,20,480,18);
      dessin += miroirs(forme('M0 49L23 126 8 310 0 328Z',metal)+forme('M0 393L79 540 43 513Z',n));
      dessin += forme('M0 552L250 591 500 552V700H0Z',n)+bloc(0,614,500,60,metal)+bloc(0,618,500,52,n);
      petit(103,654,161,31,f,p,0,-8); famille(395,655,162,36,f,p,0,-8);
      equipe(104,599,139,19,8,p,9); annee(397,599,98,22,10,p,-9); medaille(250,630,61);
      break;
    case 19:
      ornement(n,a); dessin += bloc(0,0,500,172,n);
      dessin += miroirs(rep(4,j => trait(`M16 ${42+14*j}H${146+j*10}`,metal,9-j)));
      medaille(250,87,70);
      photo('M10 134L250 189 490 134V623H10Z',134,623,10,490,6);
      dessin += bloc(0,627,500,73,n); joueur(250,679,441,50,4,p);
      break;
    case 20:
      ornement(b,a);
      photo('M32 31H468V595H336L250 491 164 595H32Z',31,595,32,468,14);
      dessin += forme('M0 610H172L250 515 328 610H500V700H0Z',a);
      logo(250,591,132); joueur(250,679,409,43,1,ia);
      break;

    // Platine : papeterie, épreuves sur blanc, filets et petites dorures.
    case 21:
      dessin += trait(bord(13),n,2)+trait(bord(21),filet,4);
      photo('M49 58H451V489H49Z',58,489,49,451,3);
      logo(248,529,111); texte('joueur',c.joueur,250,619,394,54,f,n);
      dessin += trait('M55 639H445',n,1);
      villeDe(157,668,194,21,1,n); annee(381,668,105,21,1,n); break;
    case 22:
      ornement(n,a); dessin += trait(bord(16),metal,4)+bloc(35,35,430,110,n);
      photo('M39 145H461V655H39Z',145,655,39,461,7);
      famille(202,119,292,61,f,p); petit(202,65,222,28,8,p); medaille(403,91,49);
      break;
    case 23:
      dessin += forme('M0 0H500V178H0Z',a)+trait('M29 32H471V678H29Z',filet,5);
      photo('M78 84H422V537L250 591 78 537Z',84,591,78,422,12);
      medaille(250,66,48);
      equipe(50,355,283,32,7,n,-90); annee(452,364,124,29,10,n,90);
      joueur(250,651,404,49,f,n); break;
    case 24:
      ornement(n,a);
      dessin += trait(bord(10),metal,2);
      photo('M46 61Q94 61 94 24H406Q406 61 454 61V503Q406 503 406 542H94Q94 503 46 503Z',24,542,46,454,9);
      dessin += bloc(20,552,460,128,p)+trait('M145 575H461M145 654H461',n);
      logo(86,615,118); texte('joueur',c.joueur,303,628,303,42,9,n); break;
    case 25:
      fond(p); dessin += bloc(0,0,500,700,a)+bloc(8,8,484,684,p);
      photo('M20 531V219A230 199 0 0 1 480 219V531Z',20,531,20,480,6);
      dessin += forme('M0 518L250 566 500 518V540L250 592 0 540Z',a);
      medaille(250,555,53); joueur(250,649,410,43,9,n); equipe(250,681,242,22,1,n);
      break;
    // Boreal : cartes spéciales, espace négatif et découpes asymétriques.
    case 26:
      ornement(a,n);
      photo('M0 83C170-12 273 161 500 15V505C276 679 186 434 0 579Z',15,583,0,500,12);
      dessin += forme('M0 611Q104 526 219 572T500 540V700H0Z',n);
      medaille(84,626,51); famille(311,670,323,49,f,p); dessin += bloc(148,580,352,43,n); petit(310,611,221,27,10,p);
      break;
    case 27:
      ornement(n,a);
      photo('M499 58C-93-90-128 701 499 554Z',36,579,39,499,18);
      dessin += bloc(0,591,500,109,n);
      joueur(213,669,374,56,f,p); medaille(425,581,54);
      dessin += rep(3,j => etoile(39+j*38,68-j*13,13,metal)); break;
    case 28:
      ornement(a,n);
      photo('M15 15H485V301Q485 532 15 627Z',15,672,15,485,12);
      dessin += forme('M500 430Q410 548 0 641V700H500Z',n);
      medaille(430,524,47); famille(312,665,308,47,f,p,-6); petit(321,611,184,24,10,p,-6); break;
    case 29:
      ornement(n,b);
      photo('M65 0H410L468 88 446 86 493 245 450 379 475 362 403 533 333 515 250 560 98 530 35 425 57 435 4 263 37 178 18 192Z',0,560,4,493,16);
      dessin += forme('M0 526L250 560 500 507V700H0Z',metal)+forme('M0 548L250 575 500 528V700H0Z',n);
      dessin += forme('M0 577L500 539 500 548 0 592Z',b)+trait('M0 671L500 647',metal,3);
      dessin += forme('M0 568L144 589 95 700H0Z',metal)+forme('M0 580L133 596 88 700H0Z',a);
      logo(62,636,144); petit(220,601,151,21,8,p,-4,-8); famille(301,647,313,54,f,p,-3);
      equipe(265,687,219,19,10,p,-2); break;
    case 30:
      ornement(n,a);
      dessin += bloc(0,0,500,86,n);
      photo('M3 159L85 76 166 140 343 73 497 131V560L397 496 239 598 117 524 3 580Z',73,598,3,497,10);
      dessin += forme('M0 606L112 550 241 623 399 521 500 583V700H0Z',a);
      marque(250,57,197,37,16,p); logo(410,606,135); joueur(187,674,329,42,5,ia);
      break;
  }
  // Une seule ouverture, y compris pour la série Relais. Le décor entier est
  // découpé avant le lettrage. La photo reste un élément HTML du jeu.
  // Le Hors-cadre laisse la scène passer sous les encres. Les plaques
  // portant l'identité restent opaques, le décor de bord devient translucide.
  const repere = Math.max(Math.round(haut / 7), ({3:20, 4:16, 6:16, 8:3, 11:17, 14:21, 16:19, 17:14, 19:27, 22:22, 25:18, 26:15, 30:25})[i] || 0);
  const libre = ['hors','rare','legendaire'].includes(c.edition);
  if (libre) {
    haut = 0; bas = 700; gauche = 0; droite = 500;
    const limite = [0,148,145,165,126,155,115,65,0,150,0,104,0,0,0,0,140,60,0,162,0,0,160,119,0,0,0,115,0,0,90][i];
    const pied = [0,525,514,570,540,543,542,573,468,601,565,498,452,509,0,470,571,487,534,620,490,480,0,530,490,490,480,518,480,503,477][i];
    const opacite = uid + '-hors';
    const cote = i === 3 ? 'M0 0H112V700H0Z' : i === 14 ? 'M350 0H500V700H350Z' : i === 23 ? 'M0 0H78V700H0ZM422 0H500V700H422Z' : '';
    defs += `<mask id="${opacite}" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="700">${bloc(0,0,500,700,'#555')}${bloc(0,0,500,limite,'white')}${pied ? bloc(0,pied,500,700-pied,'white') : ''}${cote ? forme(cote,'white') : ''}</mask>`;
    dessin = `<g mask="url(#${opacite})">${dessin}</g>`;
  }
  const reserve = uid + '-photo';
  const w = c.couchee ? 700 : 500, h = c.couchee ? 500 : 700;
  const [x,y,taille] = ecusson;
  const large = taille / 500 * (c.couchee ? .83 : 1);
  const logoStyle = `position:absolute;right:auto;bottom:auto;display:grid;place-items:center;left:${x/5}%;top:${y/7}%;width:${100*large}%;height:${100*large*w/h*2/3}%;transform:translate(-50%,-50%);z-index:4;pointer-events:none`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 500 700" preserveAspectRatio="none" role="img" aria-label="${esc(c.joueur)} · ${esc(c.equipe)} · ${esc(c.saison)}" style="position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none"><title>${titre}</title><defs>${defs}<clipPath id="${reserve}"><path clip-rule="evenodd" d="${bord(0)+zone}"/></clipPath></defs><g clip-path="url(#${reserve})">${dessin}</g>${mots}</svg>`;
  return {
    titre, svg, logoStyle, repere,
    photoStyle: `inset:${haut/7}% ${(500-droite)/5}% ${(700-bas)/7}% ${gauche/5}%;background:linear-gradient(130deg,${p},${b})`,
  };
}
