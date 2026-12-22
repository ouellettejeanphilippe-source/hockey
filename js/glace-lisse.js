/*
 * LE PATINEUR LISSE DE SUR GLACE (un essai ; JP, 22 déc. 2026 : « Le b est le mieux à date », « je préfère que ça jure et que
 * ça anime clair », « Essaie b »). Un dessin animé aux contours d'encre, à la place des planches en pixels, quand le réglage
 * « Dessin des joueurs » est à Lisse. Chargé seulement là ; rien que de l'image : il lit ce que le moteur écrit déjà
 * (`foulee`, `charge`, `auSol`, `anim`…) et n'y touche jamais. Le gardien et l'arbitre restent en pixels.
 *
 * Les planches (data/glace-lisse.bin, écrites par scripts/sprites/lisse/rendu.mjs) ne portent que des numéros de matière, un
 * octet par pixel : un seul fichier pour tous les clubs, teint ici. Tout y est dessiné droitier, en huit vues ; un gaucher est
 * le miroir de la vue d'en face. Le bâton n'y est pas dans la plupart des gestes : on le trace des gants à la lame DU MOTEUR.
 */
export const MATIERES = ['peau', 'visiere', 'botte', 'event', 'porte', 'acier', 'manche', 'ruban', 'pli', 'chandail', 'bas', 'blanc', 'pantalon', 'casque', 'gant', 'lisere', 'epaule', 'ecusson'];
export const INDICES = { encre: 120, fonce: 121, traine: [122, 123] };
export const VUES = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];   // dans l'ordre des directions de l'écran (0 = la droite, puis horaire)
const CASE = 320, APPUI = [160, 200], PAR_METRE = 3.9;   // la case d'une planche, les patins dedans, sa taille en m de glace
const ENCRE = '#161222', BATON = { manche: '#e2a551', lame: '#262a42' };
/* Les couleurs qui ne changent pas d'un club à l'autre : ombre, moyen, clair. */
const COMMUNES = {
  peau: ['#c98663', '#f0bd95', '#f8d2ae'], visiere: ['#6f8fae', '#a5c8de', '#e8f6fd'], botte: ['#1b1e33', '#30354f', '#58618a'], event: ['#0e1020', '#15182b', '#15182b'],
  porte: ['#aab3cc', '#e9ecf4', '#ffffff'], acier: ['#8793ad', '#c3ccdd', '#ffffff'], manche: ['#a8662c', '#e2a551', '#f8cd80'], ruban: ['#15172a', '#262a42', '#454c6c'], pli: ['#0e1020', '#171a2e', '#171a2e'],
};
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const vers = (c, cible, k) => c.map((v, i) => Math.round(v + (cible[i] - v) * k));
const lum = ([r, v, b]) => (0.3 * r + 0.59 * v + 0.11 * b) / 255;
/* Une couleur de club en trois tons : l'ombre tire vers le bleu nuit, le clair vers le blanc ; un blanc s'ombre plus pâle. Un
   chandail presque noir monte : l'encre du contour et les bras s'y perdaient. */
const tons = h => { let c = rvb(h), l = lum(c); if (l < 0.2) { c = vers(c, [122, 134, 170], 0.3 * (1 - l / 0.2) + 0.06); l = lum(c); } return [vers(c, l > 0.75 ? [96, 116, 170] : [16, 12, 44], l > 0.75 ? 0.42 : 0.38), c, vers(c, [255, 255, 255], l < 0.24 ? 0.3 : 0.22)]; };
/*
 * LA TENUE (JP, 22 déc. 2026 : « Fusionne, puis corrige » ; Boston était presque tout jaune). Le club a une couleur et une
 * SECONDE couleur (`club.seconde`, le liseré du bandeau) : elle prend les larges bandes et l'écusson ; pâle, elle
 * prend aussi les épaules ; foncée, la culotte, le casque et les gants, comme sur la glace (Boston, Chicago, Montréal). Une seconde trop proche de la
 * première (Toronto, Detroit) cède au blanc. Blanche ou presque (Detroit,
 * Toronto, Los Angeles), elle reste en bandes : aux épaules, le chandail foncé passait pour le blanc. En blanc, le
 * chandail et ses épaules sont blancs (des épaules de couleur, vues de face et penchées, cachaient tout le blanc : Edmonton en
 * blanc passait pour Vancouver) et les deux couleurs font le reste.
 */
const BLANC = '#f6f5f2', NUIT = '#26304e';
const loin = (a, b) => Math.hypot(...rvb(a).map((v, i) => v - rvb(b)[i])) / 441;   // 0 pareil, 1 noir contre blanc
const CULOTTE_VIVE = new Set(['NYR', 'COL']);   // leur culotte est de la seconde couleur, même plus pâle que le chandail
export function tenueLisse(club) {
  const enBlanc = !!club.club, une = club.club || club.bg, dite = club.seconde || club.epaule, deux = dite && loin(une, dite) > 0.22 ? dite : lum(rvb(une)) > 0.6 ? NUIT : BLANC;
  const sombre = lum(rvb(deux)) < 0.2, culotte = sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon;
  const bande = enBlanc ? une : deux, fond = enBlanc ? club.bg : une;
  const filet = [enBlanc ? deux : BLANC, BLANC].find(c => loin(c, bande) > 0.36 && loin(c, fond) > 0.15) || une;
  return { chandail: fond, bas: fond, blanc: bande, lisere: filet, epaule: !enBlanc && !sombre && loin(deux, BLANC) > 0.36 ? bande : fond, ecusson: bande, pantalon: culotte, casque: sombre ? deux : une, gant: sombre || CULOTTE_VIVE.has(club.code) ? deux : club.pantalon };
}
/* La palette d'un club : quatre octets par numéro. `club` : { bg, epaule, casque, pantalon, seconde, club, code }, en hexadécimal. */
export function paletteLisse(club) {
  const p = new Uint8ClampedArray(128 * 4), met = (i, c, a = 255) => p.set([...c, a], i * 4);
  const eq = tenueLisse(club);
  MATIERES.forEach((m, i) => {
    const t = eq[m] ? tons(eq[m]) : COMMUNES[m].map(rvb);
    t.forEach((c, k) => { met(1 + i * 3 + k, c); met(1 + (i + MATIERES.length) * 3 + k, vers(c, [24, 24, 56], 0.44)); });   // la jambe du fond, enfoncée
  });
  tons(eq.casque).forEach((c, k) => met(1 + MATIERES.indexOf('event') * 3 + k, vers(c, [16, 12, 44], 0.45)));   // les évents : l'ombre du casque (noirs sur un casque jaune, on lisait des yeux)
  met(INDICES.encre, rvb(ENCRE)); met(INDICES.fonce, vers(rvb(eq.chandail), [16, 12, 44], 0.62));
  met(INDICES.traine[0], [150, 182, 220], 130); met(INDICES.traine[1], [200, 220, 244], 190);
  return p;
}

/* Le fichier des planches, déplié : { nom-vue : [x, y, largeur, hauteur, gants…] } et leurs octets, à la suite. */
export async function lirePlanches(reponse) {
  const o = new Uint8Array(await new Response(reponse.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const n = new DataView(o.buffer).getUint32(0, true), images = new Map();
  let ou = 4 + n;
  for (const [nom, t] of Object.entries(JSON.parse(new TextDecoder().decode(o.subarray(4, ou))))) {
    const taille = t[2] * t[3];
    images.set(nom, { x: t[0], y: t[1], w: t[2], h: t[3], gants: t.length > 4 ? [[t[4], t[5]], [t[6], t[7]]] : null, px: o.subarray(ou, ou + taille) });
    ou += taille;
  }
  return images;
}

/* ---------- quelle image ---------- */
export const TEMPS = {   // ms, chaque image ; la première commence à l'instant où la rondelle part
  frappe: [60, 45, 60, 85], poignet: [50, 65, 105], passe: [60, 100], tombe: [90, 80], contact: [120, 130], encaisse: [110, 110],
};
const CHARGE = [0.1, 0.25, 0.42, 0.65];   // la part de la charge où l'élan change d'image
const dansLeTemps = (T, t) => { let k = 0; while (k < T.length && t >= T[k]) t -= T[k++]; return k; };
const tour = x => ((x % 1) + 1) % 1;
const PHASE = 0.56;   // la foulée des planches part à la glisse de la droite ; celle du moteur, à la poussée de la gauche
const POSE_PASSIVE = 0.38;   // là, dans chaque demi-tour, les deux lames sont sur la glace : la foulée peut s'y arrêter
const CADENCE = 1.3;   // les tours par seconde de la foulée qui se finit, quand il ne pousse plus
const memoire = new WeakMap();   // ce que le dessin retient d'un patineur : la phase montrée, sa direction (le moteur n'en sait rien)
const memo = s => { let m = memoire.get(s); if (!m) memoire.set(s, m = { u: null, t: 0 }); return m; };
/*
 * LE SENS DU VIRAGE MONTRÉ ('D', 'G', '' tout droit). Le moteur hésite au bord d'un virage, d'une image à l'autre : le dessin
 * attend `TENUE` ms avant de se coucher, un peu plus avant de se redresser, et repasse debout entre deux virages contraires.
 */
const TENUE = { couche: 70, redresse: 130, frein: 100 };
function sensMontre(m, veut, now) {
  if (m.sens === undefined || now - m.vu > 250) { m.sens = m.veut = veut; m.depuis = now; }
  m.vu = now;
  if (veut !== m.veut) { m.veut = veut; m.depuis = now; }
  if (m.sens && veut && veut !== m.sens && now - m.depuis >= TENUE.couche) { m.sens = ''; m.depuis = now; }
  if (veut !== m.sens && now - m.depuis >= (veut ? TENUE.couche : TENUE.redresse)) m.sens = veut;
  return m.sens;
}
/*
 * L'image d'un patineur : { nom, main }. `pose` est celle du dessin en pixels (`poseDe`), qui dit le geste ; les temps fins
 * se lisent de `s`. Un geste qu'on ne connaît pas prend le repos : jamais un trou.
 */
export function imageLisse(s, pose, now, pleineCharge) {
  const m = memo(s), a = s.anim || {}, main = (s.p && s.p.main) || s.cote || -1, v = Math.hypot(s.vx, s.vy);
  const geste = pose.replace(/\d+$/, ''), temps = Number(pose.replace(/\D/g, '')) || 0;
  const foulee = s.foulee ?? (temps - 0.5) / 8, depuis = t0 => (t0 ? now - t0 : (temps - 1) * 100);   // une reprise gardée sans ces temps : ceux de la pose
  const envers = (s.lat ?? 0) * main < -0.1, coule = v > 1 && s.vx * Math.cos(s.cap) + s.vy * Math.sin(s.cap) < -0.3 * v;
  const nom = (() => {
    if (!s.auSol && a.encaisse && now - a.encaisse < 220 && now >= a.encaisse) return 'encaisse' + Math.min(1, dansLeTemps(TEMPS.encaisse, now - a.encaisse));   // frappé, resté debout
    if (!s.auSol && a.contact && now - a.contact < 250 && now >= a.contact) return 'epaule' + (now - a.contact < TEMPS.contact[0] ? 1 : 2);   // le coup se lit au vrai contact, tenu
    if (geste === 'freinage' && m.u !== null && a.frein && now - a.frein < 60) return m.sens ? 'virage' + cote(m.sens, main) + Math.floor(m.u * 8 + 1e-6) % 8 : envers ? 'revers' + Math.floor(m.u * 8) : 'foulee' + Math.floor(m.u * 16);   // un coup de frein d'une image ou deux ne fait pas sauter la foulée, ni la courbe
    if (geste !== 'freinage' && m.freinDe) {   // montré, l'arrêt se tient `TENUE.frein` ms : une image ou deux ne faisaient qu'un tressaut
      if (now - m.freinDe < TENUE.frein && now >= m.freinDe && /^(patin|virage|glisse)/.test(geste)) return m.frein;
      m.freinDe = 0;
    }
    const enCourbe = geste.startsWith('virage'), coulee = geste === 'glisse' || (geste === 'repos' && v > 0.5), sens = enCourbe || geste === 'patin' || coulee ? sensMontre(m, enCourbe ? geste[6] : '', now) : '';
    if (sens && !coule && (coulee || (enCourbe && !temps))) {   // il tourne sans pousser : la jambe finit son geste, puis la courbe tenue
      const u = m.u ?? 0.25, but = Math.ceil((u - 0.25) * 2 - 1e-6) / 2 + 0.25;
      m.u = tour(Math.min(but, u + Math.min(0.1, Math.max(0, now - m.t) / 1000) * CADENCE)); m.t = now;
      return 'virage' + cote(sens, main) + Math.floor(m.u * 8 + 1e-6) % 8;
    }
    if (geste === 'patin' || enCourbe) {
      const u = m.u = tour(foulee + PHASE), huit = Math.floor(u * 8 + 0.5) % 8;
      m.t = now;
      return coule ? 'recule' + huit : sens ? 'virage' + cote(sens, main) + huit : envers ? 'revers' + huit : 'foulee' + Math.floor(u * 16 + 0.5) % 16;
    }
    const u = m.u; m.u = null;
    if (geste === 'glisse' || geste === 'repos') {
      if (u !== null && v > 0.5) {   // la jambe qui poussait revient sous lui avant qu'il glisse
        const suite = u + Math.min(0.1, Math.max(0, now - m.t) / 1000) * CADENCE, but = Math.ceil((u - POSE_PASSIVE) * 2) / 2 + POSE_PASSIVE;
        if (suite < but) { m.u = tour(suite); m.t = now; return coule ? 'recule' + Math.floor(m.u * 8) : envers ? 'revers' + Math.floor(m.u * 8) : 'foulee' + Math.floor(m.u * 16); }
      }
      return coule ? 'recule2' : envers ? 'glisseR0' : geste === 'glisse' ? 'glisse0' : 'repos0';
    }
    if (geste === 'tir' || geste === 'frappe') { const g = geste === 'tir' ? 'poignet' : 'frappe'; return g + dansLeTemps(TEMPS[g], depuis(a.tir)); }
    if (geste === 'charge') return 'charge' + CHARGE.filter(k => s.charge / pleineCharge >= k).length;
    if (geste === 'passe') return 'passe' + dansLeTemps(TEMPS.passe, depuis(a.passe));
    if (geste === 'recoit') return 'recoit' + (temps - 1);
    if (geste === 'epaule') return 'epaule' + (temps - 1);
    if (geste === 'echec') return 'epaule1';
    if (geste === 'freinage') { if (!m.freinDe) m.freinDe = now; return m.frein = 'freine' + (temps - 1); }
    if (geste === 'tombe' || geste === 'chute' || geste === 'releve') {
      if (s.couche > 0) return 'couche0';
      const k = a.tombe ? dansLeTemps(TEMPS.tombe, now - a.tombe) : 2;
      return k < 2 ? 'tombe' + k : now - (a.tombe || 0) < 240 ? 'tombe2' : s.auSol < 0.2 ? 'releve1' : s.auSol < 0.45 ? 'releve0' : 'couche0';
    }
    if (geste === 'leve') return 'releve2';
    if (geste === 'harpon') return 'harpon' + (s.harpon > 0.08 ? 0 : 1);
    if (geste === 'protege') return 'protege' + (envers ? 1 : 0);
    if (geste === 'fete') return 'fete' + Math.floor(now / 260) % 2;
    return 'repos0';
  })();
  return { nom, main };
}
const cote = (sens, main) => (main > 0 ? sens : sens === 'D' ? 'G' : 'D');   // le miroir d'un gaucher retourne aussi son virage

/* ---------- le dessin ---------- */
let planches = null;   // le fichier déplié, gardé d'un match à l'autre
/* Le peintre : les planches d'un match, teintes à la demande et gardées à la taille de l'écran. `pleineCharge` : `BATON.charge`, s. */
export async function ouvrirLeDessin(pleineCharge) {
  if (!planches) {
    const r = await fetch('data/glace-lisse.bin');
    if (!r.ok) throw new Error('planches');
    planches = await lirePlanches(r);
  }
  return peintreLisse(planches, pleineCharge);
}
function peintreLisse(images, pleineCharge) {
  let palettes = {}, teintes = new Map(), taille = 0, file = [], attente = 0;
  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const brouillon = toile(CASE, CASE), gb = brouillon.getContext('2d');
  function couche(im, P, n, devant) {
    const d = new ImageData(im.w, im.h);
    let x0 = im.w, x1 = -1, y0 = im.h, y1 = -1;   // le cadre de ce qu'on peint : les gants devant le bâton n'en sont qu'un coin
    for (let k = 0; k < im.px.length; k++) {
      const v = im.px[k]; if (!v || (devant && v < 128)) continue;
      const i = (v & 127) * 4, q = k * 4;
      d.data[q] = P[i]; d.data[q + 1] = P[i + 1]; d.data[q + 2] = P[i + 2]; d.data[q + 3] = P[i + 3];
      const x = k % im.w, y = (k - x) / im.w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return null;
    gb.clearRect(0, 0, CASE, CASE); gb.putImageData(d, 1 - x0, 1 - y0);
    const f = n / CASE, w = Math.ceil((x1 - x0 + 3) * f), h = Math.ceil((y1 - y0 + 3) * f), c = toile(w, h), g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(brouillon, 0, 0, w / f, h / f, 0, 0, w, h);
    return { c, x: im.x + x0 - 1, y: im.y + y0 - 1 };
  }
  function teinte(eq, nom) {
    const cle = eq + nom; let t = teintes.get(cle);
    if (!t) { const im = images.get(nom); teintes.set(cle, t = { corps: couche(im, palettes[eq], taille, false), devant: im.gants && couche(im, palettes[eq], taille, true) }); }
    return t;
  }
  /* D'avance, dans les temps morts : la foulée, le virage et la glisse des deux clubs. */
  function chauffer(reste) {
    attente = 0;
    while (file.length && reste.timeRemaining() > 3) teinte(...file.pop());
    if (file.length) attente = requestIdleCallback(chauffer);
  }
  function preparer(n) {
    if (Math.abs(n / taille - 1) < 0.08) return;   // la caméra bouge d'un rien : la même image, à peine étirée
    taille = n; teintes = new Map();
    if (typeof requestIdleCallback !== 'function') return;
    file = Object.keys(palettes).flatMap(eq => [...images.keys()].filter(k => /^(foulee|virage|glisse)/.test(k)).map(k => [eq, k]));
    if (!attente) attente = requestIdleCallback(chauffer);
  }
  return {
    habiller(couleurs) { palettes = Object.fromEntries(Object.entries(couleurs).map(([eq, c]) => [eq, paletteLisse(c)])); taille = 0; },
    /*
     * Un patineur. `o` : { k (px CSS par m), dpr, angle (son cap à l'écran), ecran (x, y → px), lame }. `s.lisse` : l'image
     * gardée par la reprise ; elle revoit ce qu'on a vu.
     */
    image: (s, pose, now) => imageLisse(s, pose, now, pleineCharge),
    dessiner(cx, s, pose, now, o) {
      const image = s.lisse || imageLisse(s, pose, now, pleineCharge);
      preparer(Math.round(PAR_METRE * o.k * o.dpr));
      const m = memo(s);
      let dir = tour(o.angle / (2 * Math.PI)) * 8;
      if (m.dir !== undefined && Math.abs(((dir - m.dir + 12) % 8) - 4) < 0.6) dir = m.dir;   // un cap au bord de deux vues ne clignote pas
      if (m.dir !== undefined && m.bas && /^(tombe|couche|releve)/.test(image.nom)) dir = m.dir;   // par terre, il garde la vue de sa chute : elle sautait d'un côté à l'autre
      m.bas = /^(tombe|couche|releve)/.test(image.nom);
      dir = m.dir = Math.round(dir) % 8;
      const miroir = image.main < 0, vue = VUES[miroir ? (12 - dir) % 8 : dir];
      const nom = image.nom + '-' + vue, im = images.get(nom), t = teinte(s.equipe, nom), p = o.ecran(s.x, s.y);
      const f = PAR_METRE * o.k / CASE, sens = miroir ? -1 : 1, X = x => p.x + sens * (x - APPUI[0]) * f, Y = y => p.y + (y - APPUI[1]) * f;
      const couche = /^(couche|tombe2)/.test(image.nom);
      cx.save();
      cx.fillStyle = 'rgba(8,20,48,.22)';
      cx.beginPath(); cx.ellipse(p.x, p.y, (couche ? 62 : 44) * f, (couche ? 26 : 13) * f, 0, 0, 2 * Math.PI); cx.fill();
      cx.imageSmoothingEnabled = true;
      const poser = ({ c, x, y }) => { cx.save(); cx.translate(p.x, p.y); cx.scale(sens, 1); cx.drawImage(c, (x - APPUI[0]) * f, (y - APPUI[1]) * f, c.width * PAR_METRE * o.k / taille, c.height * PAR_METRE * o.k / taille); cx.restore(); };
      poser(t.corps);
      if (im.gants) {
        // LE BÂTON : du gant du haut à celui du bas, puis jusqu'au talon ; la lame autour du point où le moteur tient la rondelle
        const [haut, bas] = im.gants.map(([x, y]) => ({ x: X(x), y: Y(y) }));
        const a = Math.atan2(o.lame.y - s.y, o.lame.x - s.x) - image.main * 0.5, dx = Math.cos(a), dy = Math.sin(a);
        const talon = o.ecran(o.lame.x - dx * 0.14, o.lame.y - dy * 0.14), bout = o.ecran(o.lame.x + dx * 0.14, o.lame.y + dy * 0.14);
        const trait = (l, c, ...pts) => { cx.strokeStyle = c; cx.lineWidth = l * f; cx.beginPath(); pts.forEach((q, i) => (i ? cx.lineTo(q.x, q.y) : cx.moveTo(q.x, q.y))); cx.stroke(); };
        cx.lineCap = cx.lineJoin = 'round';
        trait(9, ENCRE, haut, bas, talon); trait(11, ENCRE, talon, bout);
        trait(4, BATON.manche, haut, bas, talon); trait(6, BATON.lame, talon, bout);
        if (t.devant) poser(t.devant);
      }
      cx.restore();
    },
    /* Le choc : des traits d'encre autour des deux corps, dessinés AVANT eux ; en pixels, l'éclat cachait le contact. `t` : 0 à 1. */
    choc(cx, p, t, k, accent) {
      cx.save(); cx.lineCap = 'round'; cx.globalAlpha = Math.min(1, 2 * (1 - t));
      for (const [l, c] of [[0.17, ENCRE], [0.09, accent]]) {
        cx.strokeStyle = c; cx.lineWidth = l * k * (1 - 0.6 * t);
        cx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = i * 2 * Math.PI / 9 + 0.2, long = i % 2 ? 0.3 : 0.55, r = (1.05 + 0.45 * t) * k, R = r + long * k * (1 - t);
          cx.moveTo(p.x + Math.cos(a) * r, p.y - 0.5 * k + Math.sin(a) * r * 0.85); cx.lineTo(p.x + Math.cos(a) * R, p.y - 0.5 * k + Math.sin(a) * R * 0.85);
        }
        cx.stroke();
      }
      cx.restore();
    },
    /* Un joueur assis au banc : le haut du corps, tourné vers la glace ; `p` : le bas du buste à l'écran. */
    buste(cx, eq, versLaGauche, p, k, dpr) {
      preparer(Math.round(PAR_METRE * k * dpr));
      const nom = 'repos0-' + (versLaGauche ? 'O' : 'E'), im = images.get(nom), { c } = teinte(eq, nom).corps, f = PAR_METRE * k / CASE, haut = 0.56, g = PAR_METRE * k / taille;
      cx.save(); cx.imageSmoothingEnabled = true;
      cx.drawImage(c, 0, 0, c.width, c.height * haut, p.x - im.w * f / 2, p.y - c.height * haut * g, c.width * g, c.height * haut * g);
      cx.restore();
    },
  };
}
