/*
 * LES CINQ FAÇONS DE TENIR LE JEU (JP, 31 déc. 2026 : *faire que tous les modes de contrôles se valent*). Le même joueur simulé, la
 * même tête (ce qu'il voit, ce qu'il veut, son retard, son erreur de visée), et cinq mains : `deux`, `une`, `boutons` (le doigt),
 * `manette`, `clavier`. La main ne parle pas au moteur : elle pose des doigts, pousse des bâtons, enfonce des touches, et c'est le VRAI
 * code de l'écran (js/sur-glace.js `entrees`, `brancherDoigt`) qui en fait des entrées. Ce qui sépare deux modes est donc dans le jeu.
 *
 * Pas une vraie main : ses temps (un pouce qui change de rond, un doigt qui se repose) sont au jugé. Il classe les modes, il ne les note pas.
 */
import { registerHooks } from 'node:module';
import { recoitUnePasse, batonPorterait, cibleDuTir, surGlace, LIGNE_BUT, BLEUE } from '../../js/physique.js';
import { travers, enLong } from '../../js/glace-camera.js';
import { generateur } from '../../js/util.js';

export const MODES = ['deux', 'une', 'boutons', 'manette', 'clavier'];
const hyp = Math.hypot, TAILLE = { w: 844, h: 390, dpr: 1, large: false };
const RONDS = { passe: [760, 330], tir: [800, 270], echec: [700, 290], changer: [740, 220] };

/* ---------- l'écran de poche : ce qu'il faut du DOM pour que js/sur-glace.js lise un doigt ---------- */
let maintenant = 0, pad = null;
performance.now = () => maintenant;
const faux = plus => { const H = {}; return { hidden: false, dataset: {}, style: {}, classList: { add() {}, remove() {}, contains: () => false, toggle() {} }, addEventListener: (t, f) => { (H[t] ||= []).push(f); }, dire: (t, ev) => (H[t] || []).forEach(f => f({ type: t, timeStamp: maintenant, pointerType: 'touch', preventDefault() {}, ...ev })), setPointerCapture() {}, querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ x: 0, y: 0, width: TAILLE.w, height: TAILLE.h }), ...plus }; };
globalThis.document ||= { body: faux(), documentElement: faux(), querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, createElement: () => faux() };
Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => (pad ? [pad] : []), configurable: true });
registerHooks({ load(url, ctx, suite) {
  const r = suite(url, ctx);
  if (!/js\/sur-glace\.js/.test(url)) return r;
  return { ...r, source: `${r.source}\nexport const __mains = { entrees, brancherDoigt, geo: () => G, touche, partFrappee,
    poser(e, c, cv, t) { etat = e; choix = c; canvas = cv; el = cv; taille = t; pause = false; enfin = false; muets = {}; pads = {}; doigt = droit = second = elan = relachement = fonce = reprise = null; appuis = {}; pressions.clear(); batons = { A: { x: 0, y: 0 }, B: { x: 0, y: 0 } }; Object.assign(touche, { haut: 0, bas: 0, gauche: 0, droite: 0, passe: false, tir: false, echec: false, changer: false, recul: false }); for (const k in boutons) boutons[k] = false; },
    vu() { relachement = null; appuis = {}; for (const d of Object.values(pads)) d.geste = null; } };` };
} });
const { __mains: J } = await import('../../js/sur-glace.js');
const rond = (quoi, [x, y]) => faux({ dataset: { doigt: quoi }, getBoundingClientRect: () => ({ x: x - 30, y: y - 30, width: 60, height: 60 }) });

/* ---------- la tête : ce qu'il veut, relu aux 0,2 s ---------- */
const T = { relit: 0.2, vise: 0.16, presse: 3, harpon: 2.6, echec: 2.6, echecRepos: 5, change: 5 };
function tete(de) {
  const bruit = s => (de() - 0.5) * 2 * s;
  let m = { t: -1, dir: { x: 0, y: 0 } };
  return (etat, eq) => {
    const ctl = etat.controles[eq], moi = etat.patineurs.find(s => s.id === ctl), R = etat.rondelle, a = etat.equipes[eq].attaque;
    if (!moi) return { dir: { x: 0, y: 0 } };
    if (etat.mej) {
      if (m.mej !== etat.mej) m = { ...m, mej: etat.mej, appui: bruit(0.09), t: etat.t };
      const acte = etat.mej.reste <= Math.max(0, m.appui) && !etat.mej.appuis[eq] && !m.pris ? (m.pris = true, { quoi: 'mej' }) : null;
      return { dir: { x: 0, y: 0 }, acte };
    }
    m.pris = false;
    if (etat.arret) return { dir: { x: 0, y: 0 } };
    let acte = null;
    if (etat.t - m.t >= T.relit || m.ctl !== ctl) {
      if (m.ctl !== ctl) m.zone = null;
      m = { ...m, t: etat.t, ctl, harpon: false };
      const vers = (x, y) => { const g = Math.atan2(y - moi.y, x - moi.x) + bruit(T.vise); return { x: Math.cos(g), y: Math.sin(g) }; };
      const but = { x: a * LIGNE_BUT, y: 0 }, adv = surGlace(etat, eq === 'A' ? 'B' : 'A').filter(s => s.auSol <= 0), miens = surGlace(etat, eq).filter(s => s.id !== ctl && s.auSol <= 0);
      const loin = (p, q) => hyp(p.x - q.x, p.y - q.y), p = R.porteur && etat.patineurs.find(s => s.id === R.porteur), u = moi.x * a;
      if (R.porteur === ctl) {
        if (m.eue !== ctl) { m.eue = ctl; m.eueT = etat.t; }
        m.zone = u > BLEUE ? m.zone ?? etat.t : null;
        const plus = adv.slice().sort((x, y) => loin(x, moi) - loin(y, moi))[0], presse = plus ? loin(plus, moi) : 99, dNet = loin(moi, but), c = cibleDuTir(etat, moi, null);
        const libre = q => { const L = loin(q, moi); return !adv.some(o => { const k = ((o.x - moi.x) * (q.x - moi.x) + (o.y - moi.y) * (q.y - moi.y)) / (L * L); return loin(o, q) < 2 || (k > 0.08 && k < 1 && hyp(moi.x + k * (q.x - moi.x) - o.x, moi.y + k * (q.y - moi.y) - o.y) < 1.1); }); };
        const offerts = miens.filter(q => loin(q, moi) < 16 && loin(q, moi) > 2.5 && libre(q) && !(u <= BLEUE && q.x * a > BLEUE) && (q.x - moi.x) * a > (presse < 1.8 ? -6 : -1)).sort((x, y) => (y.x - x.x) * a);
        const ouvert = c && !c.bloque;
        if (m.zone !== null && dNet < 9 && Math.abs(moi.y) < 5 && ouvert) acte = { quoi: 'poignet', vers: vers(but.x, (de() < 0.5 ? -1 : 1) * 0.7) };
        else if (m.zone !== null && dNet < 16 && ouvert && presse > 3.5 && de() < 0.35) acte = { quoi: 'frappe', vers: vers(but.x, 0) };
        else if (m.zone !== null && etat.t - m.zone > 7) acte = { quoi: 'poignet', vers: vers(but.x, 0) };
        else if (presse < T.presse && offerts.length && etat.t - (m.eueT ?? 0) > 0.6) acte = { quoi: 'passe', vers: vers(offerts[0].x + offerts[0].vx * 0.2, offerts[0].y + offerts[0].vy * 0.2) };
        else if (presse < 2.6 && plus && (plus.x - moi.x) * a > 0 && etat.t - (m.feinteT ?? -9) > 2 && de() < 0.5) { m.feinteT = etat.t; const s = Math.sign(moi.y - plus.y) || 1, n = hyp(moi.vx, moi.vy) || 1; acte = { quoi: 'feinte', vers: { x: -moi.vy / n * s * a, y: moi.vx / n * s * a } }; }
        m.dir = u > BLEUE ? vers(a * Math.min(LIGNE_BUT - 5, u + 4), presse < 4 ? Math.sign(moi.y || 1) * 7 : moi.y * 0.7) : vers(moi.x + a * 8, moi.y * 0.9 + (presse < 4 && plus ? Math.sign(moi.y - plus.y || 1) * 4 : 0));
      } else if (m.eue = null, recoitUnePasse(etat, moi)) {
        m.dir = vers(R.x, R.y);
        if (u > BLEUE && loin(moi, but) < 12 && de() < 0.4 && m.recu !== R.passeT) { m.recu = R.passeT; acte = { quoi: 'reception', vers: vers(but.x, 0) }; }
      } else if (p && p.equipe !== eq) {
        const d = loin(p, moi), k = Math.min(0.3, d / 9), rap = ((p.x - moi.x) * (moi.vx - p.vx) + (p.y - moi.y) * (moi.vy - p.vy)) / (d || 1);
        m.dir = vers(R.x + p.vx * k, R.y + p.vy * k);
        const autre = miens.some(q => loin(q, p) < d - T.change);
        if (autre && etat.t - (m.changeT ?? -9) > 1.2) { m.changeT = etat.t; acte = { quoi: 'changer' }; }
        else if (d < T.echec && rap > 3 && etat.t - (m.echecT ?? -9) > T.echecRepos) { m.echecT = etat.t; acte = { quoi: 'echec', vers: vers(p.x + p.vx * 0.12, p.y + p.vy * 0.12) }; }
        else if (loin(R, moi) < T.harpon + 0.8) m.harpon = true;
      } else {
        m.dir = p ? vers(p.x + a * 6, moi.y) : vers(R.x + R.vx * 0.3, R.y + R.vy * 0.3);
        if (!p && miens.some(q => loin(q, R) < loin(moi, R) - T.change) && etat.t - (m.changeT ?? -9) > 1.2) { m.changeT = etat.t; acte = { quoi: 'changer' }; }
      }
    }
    return { dir: m.dir, acte, harpon: m.harpon };
  };
}

/* ---------- les mains ---------- */
const vEcran = v => { const q = { x: travers(J.geo(), v.x, v.y), y: -enLong(J.geo(), v.x, v.y) }, n = hyp(q.x, q.y); return n > 1e-6 ? { x: q.x / n, y: q.y / n } : { x: 0, y: 0 }; };
const RAYON = 48, COURSE = 0.1, TAPE = 60, CHARGE = 620;   // px ; s pour traverser le bâton ; ms d'un toucher ; ms d'un frappé tenu
export function jouerAvec(mode, etat, graine, eq = 'A') {
  const de = generateur(graine), pense = tete(de), toile = faux(), ronds = Object.fromEntries(Object.entries(RONDS).map(([k, xy]) => [k, rond(k, xy)]));
  toile.querySelectorAll = () => Object.values(ronds);
  pad = mode === 'manette' ? { index: 0, id: 'Xbox', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: null } : null;
  J.poser(etat, { mains: ['deux', 'une', 'boutons'].includes(mode) ? mode : 'deux', periode: 120, frappeVu: true }, toile, TAILLE);
  J.brancherDoigt();
  let baton = { x: 0, y: 0 }, vise = null, file = [], pouceG = null, pouceD = null, dernier = null, tenu = null, prochainHarpon = 0;
  const plus = (ms, f) => file.push({ t: maintenant + ms, f });
  const doigt = (type, id, x, y) => toile.dire(type, { pointerId: id, clientX: x, clientY: y });
  const glisser = (id, x0, y0, d, px, dt, debut = 0) => { for (let k = 1; k <= 4; k++) plus(debut + dt * k / 4, () => doigt('pointermove', id, x0 + d.x * px * k / 4, y0 + d.y * px * k / 4)); };
  const relever = () => { if (tenu) { tenu(); tenu = null; } };
  const appuyer = (quoi, ms) => {   // un bouton, une touche ou un rond ; le pouce qui change de rond prend 90 ms
    const retard = (mode === 'boutons' && dernier && dernier !== quoi) ? 90 : 0; dernier = quoi;
    const mettre = oui => { if (mode === 'boutons') ronds[quoi].dire(oui ? 'pointerdown' : 'pointerup', { pointerId: 9 }); else if (mode === 'clavier') J.touche[quoi] = oui; else { const b = pad.buttons[{ passe: 7, tir: 2, echec: 1, changer: 3, harpon: 5 }[quoi]]; b.pressed = oui; b.value = oui ? 1 : 0; } };
    plus(retard, () => mettre(true)); if (ms != null) plus(retard + ms, () => mettre(false));
    return () => mettre(false);
  };
  const D0 = [640, 220];   // où se pose le pouce droit
  function agir(acte, moi) {
    const { quoi } = acte, v = acte.vers && vEcran(acte.vers), a = etat.equipes[eq].attaque, net = vEcran({ x: a * LIGNE_BUT - moi.x, y: -moi.y });
    const tenait = !!tenu; relever();
    // au bâton de contrôle, la feinte est de côté par rapport au filet, pas à la course : c'est ce que la commande dit
    if (quoi === 'feinte' && (mode === 'deux' || mode === 'manette')) { const x = vEcran({ x: a, y: 0 }), s = Math.sign(x.x * v.y - x.y * v.x) || 1; v.x = -x.y * s; v.y = x.x * s; }
    if (mode === 'une') {
      if (quoi === 'feinte') { doigt('pointerdown', 2, ...D0); glisser(2, ...D0, v, 40, 70); plus(90, () => doigt('pointerup', 2, D0[0] + v.x * 40, D0[1] + v.y * 40)); return; }
      if (!pouceG) return;
      // lever le doigt : il file vers la cible (vif pour le frappé), quitte l'écran, et se repose 170 ms plus tard
      const g = pouceG, vite = quoi === 'frappe' ? 1.3 : 0.6, dt = 60, vf = v || { x: 0, y: 0 }, px = v ? vite * dt : 0;
      pouceG = null; const x = g.x, y = g.y;
      if (px) glisser(1, x, y, vf, px, dt);
      plus(px ? dt : 0, () => { doigt('pointerup', 1, x + vf.x * px, y + vf.y * px); }); plus((px ? dt : 0) + 170, () => { poserGauche(); });
      libreA = maintenant + (px ? dt : 0) + 170;
      return;
    }
    if (mode === 'deux') {
      const toucher = () => { doigt('pointerdown', 3, ...D0); plus(TAPE, () => doigt('pointerup', 3, ...D0)); };
      if (quoi === 'mej' || quoi === 'changer') toucher();
      else if (quoi === 'passe') { vise = { v, fin: maintenant + 160 }; plus(80, toucher); }
      else if (quoi === 'poignet') { vise = { v, fin: maintenant + 180 }; doigt('pointerdown', 3, ...D0); glisser(3, ...D0, net, 44, 70, 60); plus(160, () => doigt('pointerup', 3, D0[0] + net.x * 44, D0[1] + net.y * 44)); }
      else if (quoi === 'frappe') { vise = { v, fin: maintenant + CHARGE + 260 }; doigt('pointerdown', 3, ...D0); const r = { x: -net.x, y: -net.y }, x = D0[0] + r.x * 40, y = D0[1] + r.y * 40; glisser(3, ...D0, r, 40, 80); glisser(3, x, y, net, 60, 70, 80 + CHARGE); plus(170 + CHARGE, () => doigt('pointerup', 3, x + net.x * 60, y + net.y * 60)); }
      else if (quoi === 'reception') { doigt('pointerdown', 3, ...D0); glisser(3, ...D0, net, 44, 70); plus(90, () => doigt('pointerup', 3, D0[0] + net.x * 44, D0[1] + net.y * 44)); }
      else { doigt('pointerdown', 3, ...D0); glisser(3, ...D0, v, 44, 70); plus(90, () => doigt('pointerup', 3, D0[0] + v.x * 44, D0[1] + v.y * 44)); }
      return;
    }
    if (mode === 'manette' && ['poignet', 'frappe', 'feinte', 'echec', 'reception'].includes(quoi)) {
      const b = (x, y) => { pad.axes[2] = x; pad.axes[3] = y; };
      if (quoi === 'poignet' || quoi === 'reception') { vise = { v, fin: maintenant + 200 }; if (quoi === 'reception') { appuyer('tir', 400); return; } plus(60, () => b(net.x * 0.5, net.y * 0.5)); plus(80, () => b(net.x, net.y)); plus(200, () => b(0, 0)); }
      else if (quoi === 'frappe') { vise = { v, fin: maintenant + CHARGE + 200 }; b(-net.x, -net.y); plus(CHARGE + 60, () => b(net.x, net.y)); plus(CHARGE + 180, () => b(0, 0)); }
      else { const r = tenait ? 40 : 0; plus(r, () => b(v.x, v.y)); plus(r + 120, () => b(0, 0)); }   // RB lâché, puis le bâton poussé
      return;
    }
    // un bouton : le bâton gauche vise d'abord
    if (quoi === 'mej' || quoi === 'changer') { appuyer(quoi === 'mej' ? 'passe' : 'changer', TAPE); return; }
    const n = quoi === 'frappe' ? CHARGE + 60 : quoi === 'reception' ? 400 : TAPE;
    vise = { v, fin: maintenant + 80 + n + 40 };
    plus(quoi === 'echec' ? 0 : 80, () => appuyer({ passe: 'passe', poignet: 'tir', frappe: 'tir', reception: 'tir', echec: 'echec', feinte: 'changer' }[quoi], n));
  }
  let libreA = 0;
  function poserGauche() { pouceG = { x0: 150, y0: 260, x: 150, y: 260 }; doigt('pointerdown', 1, 150, 260); }
  const occupe = () => file.length > 0 || maintenant < libreA;
  /* Une image de 1/60 s : la tête, la main, le vrai code de l'écran ; rend ce que le moteur reçoit. */
  function image(dt) {
    const i = pense(etat, eq), moi = etat.patineurs.find(s => s.id === etat.controles[eq]);
    if (i.acte && moi && !occupe()) agir(i.acte, moi);
    // le harpon : le doigt, la gâchette ou la touche tenus tant que le porteur est là ; relâchés et repris là où tenir n'en donne qu'un
    if (moi && i.harpon && !occupe()) {
      if (!tenu && maintenant >= prochainHarpon) {
        prochainHarpon = maintenant + 720 + de() * 120;
        if (mode === 'deux') { doigt('pointerdown', 3, ...D0); tenu = () => doigt('pointerup', 3, ...D0); }
        else if (mode === 'une') { doigt('pointerdown', 2, ...D0); tenu = () => doigt('pointerup', 2, ...D0); }
        else { const q = mode === 'manette' ? 'harpon' : 'tir'; tenu = appuyer(q); tenu.fin = maintenant + 560; }
      } else if (tenu && tenu.fin && maintenant > tenu.fin) relever();
    } else if (tenu && !i.harpon) relever();
    for (let q; (q = file.filter(x => x.t <= maintenant).sort((x, y) => x.t - y.t)[0]);) { file.splice(file.indexOf(q), 1); q.f(); }
    if (vise && maintenant > vise.fin) vise = null;
    const d = vise ? vise.v : i.dir && hyp(i.dir.x, i.dir.y) > 0.1 ? vEcran(i.dir) : { x: 0, y: 0 };
    if (mode === 'clavier') {
      const n = hyp(d.x, d.y), k = n > 0.1 ? Math.round(Math.atan2(d.y, d.x) / (Math.PI / 4)) * Math.PI / 4 : 0, cx = n > 0.1 ? Math.round(Math.cos(k)) : 0, cy = n > 0.1 ? Math.round(Math.sin(k)) : 0;
      Object.assign(J.touche, { droite: cx > 0 ? 1 : 0, gauche: cx < 0 ? 1 : 0, bas: cy > 0 ? 1 : 0, haut: cy < 0 ? 1 : 0 });
    } else {
      const dx = d.x - baton.x, dy = d.y - baton.y, n = hyp(dx, dy), k = Math.min(1, 2 * dt / COURSE / (n || 1));
      baton = { x: baton.x + dx * k, y: baton.y + dy * k };
      if (mode === 'manette') { pad.axes[0] = baton.x; pad.axes[1] = baton.y; }
      else if (pouceG) { pouceG.x = pouceG.x0 + baton.x * RAYON; pouceG.y = pouceG.y0 + baton.y * RAYON; doigt('pointermove', 1, pouceG.x, pouceG.y); }
      else if (!occupe()) poserGauche();
    }
    const e = J.entrees();
    maintenant += dt * 1000;
    return e;
  }
  return { image, vu: J.vu };
}
