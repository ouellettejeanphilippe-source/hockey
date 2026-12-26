// Sur glace, dessin Pixels. Les gants et les appuis sont dans la case de 80 points.
import { teindre, decalages } from './glace-planches.js';
import { GARDIEN } from './physique.js';

// Retirer le bois sous le gant : le manche rejoint la lame du moteur, même en reprise.
const prises = {
  pas: [[49,45],[42,47],[50,45],[41,47],[51,44],[44,44],[51,42],[45,43],
    [49,47],[42,47],[48,48],[41,48],[53,32],[48,36],[56,36],[43,39]]
    .map(([x,y],i) => [x,y,(a,b) => i === 13 ? false : i === 12 || i === 14 ? a > x+1 :
      i === 15 ? a > 44 && b >= 39 && b <= 48 : b >= y+2 && a >= x-1]),
  angles: [
    [50,26], [46,34,(x,y) => x >= 48 && y < 40], [47,45,(x,y) => y >= 47 && x >= 49 || y >= 50 && x >= 46],
    [49,46,(x,y) => y >= 48 && x >= 48], [35,44,(x,y) => y >= 46 && x <= 37],
    [32,48,(x,y) => y >= 50 && x <= 31], [32,41,(x,y) => x < 30 && y < 48], [27,24,(x,y) => x <= 25 && y <= 24]
  ],
  avant: [30,30,38,45,45,45,38,30].map(x => [x,37,(a,y) => y >= 45 || (y >= 38 && a >= x-6 && a <= x+2)]),
  foulee: [57,53,52,51,49,53,52,57].map(x => [x,26]),
  virage: [
    [55,30], [55,31,(x,y) => x > 55 && y < 32], [50,35,x => x >= 52],
    [48,40,x => x >= 50], [46,44,x => x >= 48], [42,45,(x,y) => y >= 47 && x >= 42],
    [41,44,(x,y) => y >= 46 && x >= 40], [40,43,(x,y) => y >= 45 && x >= 39]
  ]
};
const clubs = new WeakMap();
let brouillon;
const capacite = 96;
function planche(club) {
  if (!clubs.has(club)) clubs.set(club, { cache:new Map(), libres:[] });
  return clubs.get(club);
}
// Pendant les arrêts, réserver une seule case par tour. En jeu, recycler la plus ancienne.
export function reserverPose(club) {
  const {cache,libres} = planche(club);
  if (cache.size + libres.length >= capacite) return;
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  libres.push(c);
}
// Les repères des poses restent en points. Seule la source est à double résolution.
function poser(cx, im, x, y, largeur, hauteur, ...destination) {
  if (!destination.length) cx.drawImage(im,x,y,im.width/2,im.height/2);
  else cx.drawImage(im,x*2,y*2,largeur*2,hauteur*2,...destination);
}
function image(club, s, nom, i, miroir, couper) {
  const {cache,libres} = planche(club);
  const numero = teindre.numeroVisible(nom,i) && Number.isInteger(s.numero) && s.numero >= 0 && s.numero <= 99 ? String(s.numero) : '';
  const ecusson = club.ecusson && ((nom === 'angles' && i === 4) || (nom === 'filet' && i < 4));
  const cle = `${nom}:${i}:${numero}:${+(!!(numero || ecusson) && miroir)}:${+!!ecusson}`;
  if (!cache.has(cle)) {
    const centre = club.code === 'MTL' && !club.club;
    const bande = club.club || (centre ? club.seconde : club.epaule) || club.epaule;
    const palette = [club.bg, bande, club.club ? club.seconde || '#192140' : '#ffffff'];
    const materiel = centre ? bande : club.club || club.pantalon;
    const brut = teindre(nom, i, { palette, materiel, numero, miroir, couper, motif: centre ? 0 : club.club ? 2 : 1 }, brouillon ||= document.createElement('canvas'));
    // Les limites de l'encre changent avec la jambe libre. La case, elle, reste centrée sur le joueur.
    if (!libres.length && cache.size === capacite) {
      const ancien = cache.keys().next().value;
      libres.push(cache.get(ancien));
      cache.delete(ancien);
    }
    if (!libres.length) reserverPose(club);
    const [dx,dy] = decalages[nom][i], c = libres.pop();
    const g = c.getContext('2d');
    g.clearRect(0,0,c.width,c.height);
    g.save();
    g.scale(2,2);
    // De dos, laisser de la place au masque au-dessus de la case. On retire cette marge à l’écran.
    poser(g,brut,8+dx,dy+(nom === 'filet' && i >= 4 ? margeMasque : 0));
    if (ecusson) {
      const y = dy + (nom === 'angles' ? 30 : i === 2 ? 29 : 24);
      g.translate(48+dx,y); g.scale(miroir ? -.65 : .65,.65);
      club.peindreEcusson(g,club.ecusson,0,0);
    }
    g.restore();
    cache.set(cle,c);
  }
  return cache.get(cle);
}

function auSolOuEnFete(cx,s,pose,o) {
  const {p,club,dir,angle,g} = o;
  const fete = pose.startsWith('fete'), gauche = dir >= 3 && dir <= 5;
  const t = pose === 'tombe1' ? (o.age < 70 ? 0 : 1) : pose === 'releve' ? 3 : 2;
  const i = fete ? [13,14,15,14,13,12,12,12][dir] :
    (dir === 6 || dir === 7 || dir === 5 ? 4 : dir === 2 || dir === 1 || dir === 3 ? 8 : 0) + t;
  const sprite = image(club,s,'chute',i,gauche);
  const k = o.k / 31.25, saut = fete && !o.calme ? [0,2,4,2,0,0][Math.floor(o.now/95)%6] : 0;
  cx.save(); cx.imageSmoothingEnabled = false; cx.translate(p.x,p.y);
  cx.fillStyle = '#13265136'; cx.beginPath();
  cx.ellipse(0,0,(fete ? 13 : 21)*k,(fete ? 4 : 7)*k,fete ? 0 : angle,0,Math.PI*2); cx.fill();
  if (!fete && t === 2 && dir%2) cx.rotate(Math.sin(2*angle) * -.52);
  cx.scale((gauche ? -1 : 1)*k*g.sx,k*g.sy);
  poser(cx,sprite,-48,-48-saut); cx.restore();
}

export function patinIllustre(cx, s, pose, o) {
  if (/^(tombe|chute|releve|fete)/.test(pose)) return auSolOuEnFete(cx,s,pose,o);
  const { dir, p, club, main, g, baton, lame, angle, penche, reflet } = o;
  const miroir = main < 0, sens = miroir ? -1 : 1;
  const vue = ((dir + 2) * sens + 16) % 8;
  const phase = Math.floor((s.foulee || 0) * 8) % 8;
  const pousse = /^(patin|virage[DG][1-8])/.test(pose);
  let nom = 'angles', i = vue;
  const profil = vue === 2 || vue === 6;
  if (profil && /^(passe\d|recoit|epaule|harpon|freinage|bouscule|coup[DG])/.test(pose)) {
    nom = 'pas';
    i = pose.startsWith('freinage') ? 15 : pose === 'harpon' ? 14 : /^(passe|recoit)/.test(pose) ? 12 : 13;
  } else if (pose.startsWith('virage') && vue < 4) {
    nom = 'virage'; i = Math.max(0, Math.min(7, Math.round(Math.atan2(Math.cos(angle)*sens,-Math.sin(angle)) * 8 / Math.PI)));
  } else if (pousse && (vue === 0 || vue === 4)) {
    nom = vue ? 'avant' : 'foulee'; i = phase;
  } else if (pousse) {
    nom = 'pas'; i = (profil ? 0 : vue === 1 || vue === 7 ? 4 : 8) + Math.floor(phase/2);
  } else if (profil && /^(charge|frappe|tir[123])/.test(pose)) {
    nom = 'tir'; i = pose.startsWith('charge') ? +pose.at(-1) : pose.startsWith('tir') ? [0,0,5,7][+pose.at(-1)] : [0,5,6,7][+pose.at(-1)];
  }
  // Les planches de profil sont dessinées vers la droite. Le crochet suit toujours la main du moteur.
  const retourne = nom === 'pas' || nom === 'tir' ? Math.cos(angle) < 0 : miroir;
  const [gx, gy, couper] = prises[nom]?.[i] || [];
  const dessin = image(club, s, nom, i, retourne, couper);
  const [dx,dy] = decalages[nom][i], x = -48, y = -48;
  const k = o.k / 31.25, rot = penche?.rot || 0, tasse = penche?.tasse || 0;
  const sx = (retourne ? -1 : 1) * k * g.sx, sy = k * g.sy * (1-tasse);
  const decalage = (penche?.dx || 0) * k;
  const [pli=0, regard=0, baisse=0, epaule=0] = penche?.corps || o.vie || [];
  const mene = nom === 'angles' ? Math.round((o.mene || 0) * sens) + epaule : 0;
  function manche() {
    if (gx == null) return;
    const a = (dx - 40 + gx + mene) * sx, b = (dy - 48 + gy + pli) * sy;
    const gant = [p.x + decalage + a*Math.cos(rot) - b*Math.sin(rot), p.y + a*Math.sin(rot) + b*Math.cos(rot)];
    // Après le lâcher seulement, la palette accompagne la passe ou remonte sur le tir.
    const suite = /^(tir|frappe|passe)([123])$/.exec(pose);
    const suivi = suite ? [0,1,.45][suite[2]-1] * (suite[1] === 'frappe' ? 13 : suite[1] === 'tir' ? 8 : 4) : 0;
    const bout = [lame.x + suivi*k*Math.cos(angle-main*.6),lame.y + suivi*k*(Math.sin(angle-main*.6)-.7)];
    const crochet = angle - main * .85;
    baton(gant, [bout[0] - 5*k*Math.cos(crochet),bout[1] - 5*k*Math.sin(crochet)], bout, p.x,p.y,k,'#e99a56');
  }
  cx.save(); cx.imageSmoothingEnabled = false;
  cx.fillStyle = '#13265136'; cx.beginPath(); cx.ellipse(p.x,p.y,14*k*g.sx,4*k,0,0,Math.PI*2); cx.fill();
  if (reflet) {
    cx.save(); cx.translate(p.x,p.y); cx.scale(sx,-sy*reflet.haut); cx.globalAlpha = reflet.alpha;
    poser(cx,dessin,x,y); cx.restore();
  }
  // De dos et de trois quarts dos, les mains sont devant le corps : le manche passe derrière lui.
  // Il n'en reste que la poignée à côté du casque et la palette quand elle dépasse des épaules.
  const derriere = vue === 0 || vue === 1 || vue === 7;
  if (derriere) manche();
  cx.save(); cx.translate(p.x+decalage,p.y); cx.rotate(rot); cx.scale(sx,sy);
  if (nom === 'angles' && (pli || regard || baisse || mene)) {
    const cou = 28+dy, hanche = 44+dy;
    poser(cx,dessin,0,0,96,cou,x+mene+regard,y+pli+baisse,96,cou-baisse);
    poser(cx,dessin,0,cou,96,hanche-cou,x+mene,y+cou+pli,96,hanche-cou-pli);
    poser(cx,dessin,0,hanche,96,96-hanche,x,y+hanche,96,96-hanche);
  } else if (nom === 'angles') {
    // Le gabarit allonge le torse au-dessus de l'appui. En dessous, la distance sur la glace
    // reste en mètres, même pour le plus grand joueur et lorsque le chandail est grossi.
    poser(cx,dessin,0,0,96,48,x,y,96,48);
    poser(cx,dessin,0,48,96,48,x,0,96,48*o.glace/25/sy);
  } else poser(cx,dessin,x,y);
  cx.restore();
  if (!derriere) manche();
  cx.restore();
}

const margeMasque = 6;
export function filetIllustre(cx, s, pose, { p, club, dir, miroir, k, penche, vie }) {
  const dos = dir === 6, profil = dir === 0 || dir === 4;
  const temps = Number(pose.at(-1)) || 2;
  const bas = pose.startsWith('papillon') ? temps : pose.startsWith('remonte') ? [0,2,3,0][temps] :
    /^(glissade|couvre)/.test(pose) ? 2 : 0;
  const arret = /^(mitaine|bloqueur)/.test(pose) && temps === 2;
  const i = profil ? (arret ? (pose.startsWith('mitaine') ? 4 : 5) :
    pose.startsWith('plonge') && (temps === 2 || temps === 3) ? 6 : /^(joue|pique)/.test(pose) ? 7 : bas) : (dos ? 4 : 0) + bas;
  const inverse = profil ? dir === 4 : miroir;
  const dessin = image(club,s,profil ? 'garde' : 'filet',i,inverse);
  const pixel = k * 2 * GARDIEN.demi / 69;
  cx.save(); cx.translate(p.x,p.y); cx.imageSmoothingEnabled = false;
  cx.fillStyle = '#13265136'; cx.beginPath(); cx.ellipse(0,0,26*pixel,6*pixel,0,0,Math.PI*2); cx.fill();
  cx.rotate(penche?.rot || 0); cx.scale(inverse ? -pixel : pixel,pixel*(1-(penche?.tasse || 0)));
  cx.translate((penche?.dx || 0)*(inverse ? -1 : 1),dos ? -margeMasque : 0);
  const [pli, regard] = penche?.corps || vie || [0,0];
  const gant = /^(mitaine|bloqueur)/.test(pose) ? (pose.startsWith('mitaine') !== dos ? 1 : -1) : 0;
  if (!profil && gant && temps === 2) {
    // L'avant-bras monte avec le gant, sans soulever la jambière du même côté.
    const bord = gant > 0 ? 64 : 32, bas = 38;
    const gauche = gant > 0 ? bord : 0, corps = gant > 0 ? 0 : bord;
    poser(cx,dessin,corps,0,64,bas,corps-48,-48,64,bas);
    for (let j=0; j<32; j++) {
      const a = gauche+j, h = Math.min(9,Math.round(Math.abs(a-bord)*.65));
      poser(cx,dessin,a,0,1,bas,a-48,-48-h,1,bas+h*.45);
    }
    poser(cx,dessin,0,bas,96,96-bas,-48,bas-48,96,96-bas);
  } else if (pli || regard || penche?.jambe === 1 || penche?.jambe === -1) {
    const cou = dos ? 16 : 22, genou = dos ? 41 : 39;
    poser(cx,dessin,0,0,96,cou,-48+regard,-48+pli,96,cou);
    poser(cx,dessin,0,cou,96,genou-cou,-48,cou-48+pli,96,genou-cou-pli);
    for (const a of [0,48]) {
      const lever = penche?.jambe === (a ? 1 : -1) ? 3 : 0;
      poser(cx,dessin,a,genou,48,96-genou,a-48,genou-48,48,96-genou-lever);
    }
  } else poser(cx,dessin,-48,-48);
  cx.restore();
}

const officiels = new Map();
export function officielIllustre(cx,role,dir,signal,miroir,temps,p,k) {
  const vue = [10,11,12,11,10,9,8,9][dir];
  const i = signal ? (signal === 8 ? 15 : 14) : temps == null && dir === 2 ? 13 : vue;
  const cle = role+i;
  if (!officiels.has(cle)) officiels.set(cle,teindre('garde',i,{
    juge: role === 'juge', palette: ['#ffffff','#182040','#ff881d'], motif: 3, numero: ''
  }));
  const im = officiels.get(cle), [dx,dy] = decalages.garde[i];
  const inverse = signal ? miroir : (dir >= 3 && dir <= 5) || ((dir === 2 || dir === 6) && temps >= 2);
  cx.save(); cx.translate(p.x,p.y); cx.imageSmoothingEnabled = false;
  cx.scale((inverse ? -1 : 1)*k/31.25,k/31.25);
  cx.fillStyle = '#13265136'; cx.beginPath(); cx.ellipse(0,0,10,3,0,0,Math.PI*2); cx.fill();
  const x = dx-40, y = dy-48;
  if (temps == null || signal) poser(cx,im,x,y);
  else {
    const pli = temps%2, pas = [0,3,0,-3][temps];
    poser(cx,im,0,0,80,40,x+Math.sign(pas),y+pli,80,40-pli);
    for (const a of [0,40]) {
      const leve = Math.max(0,a ? pas : -pas);
      poser(cx,im,a,40,40,40,x+a,y+40,40,40-leve*2);
    }
  }
  cx.restore();
}
