/*
 * SUR GLACE : LE DESSIN LISSE (22 déc. 2026, un essai ; JP : « Essaie b », « je préfère que ça jure et que ça anime clair »).
 * Ce que le réglage « Dessin des joueurs : Lisse » doit tenir, sans navigateur :
 *
 *   1. chaque geste que l'écran peut demander (les poses de `poseDe`, lues dans js/sur-glace.js) a son image dans toutes ses
 *      vues (seize pour ce qui patine, huit pour le reste), droitier et gaucher ; un geste neuf qu'on n'a pas dessiné fait échouer ;
 *   2. dans un vrai match des clones, le vrai `poseDe` et le vrai moteur : jamais une image absente, et l'état n'est pas touché ;
 *   3. l'image du contact tombe à l'instant où la rondelle part, et la lame dessinée suit celle du moteur ;
 *   4. la foulée avance avec celle du moteur, dans l'ordre, sans sauter ;
 *   5. le gardien et l'arbitre (JP, 23 déc. : « tout au complet ») ont chaque image que leur pose demande ; le maniement va du coup droit
 *      au revers et revient au bâton du moteur ;
 *      le numéro du dos (JP, 25 déc. 2026 : « Oui, tous, avec leur numéro ») : à l'endroit, droitier comme gaucher, lisible, absent si on ne le connaît pas ;
 *   6. Nouveau est d'office, Lisse et Pixels au choix ; en Pixels, rien du dessin lisse n'est demandé.
 *
 *   node scripts/check_glace_lisse.mjs      (quelques secondes)
 */
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, lame, parametresDuPatineur, parametresDuGardien, BATON, ECHEC } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { maniement, MANIE } from '../js/glace-maniement.js';
import { PLUS, DU_GARDIEN, imageDePlus, planchePliee, gesteDePlus, gesteAuRepos, gesteDuGardien } from '../js/glace-gestes.js';
import { lirePlanches, imageLisse, imageDuGardien, imageDeLArbitre, paletteDuGardien, PALETTE_ARBITRE, paletteLisse, tenueLisse, VUES, VUES16, TEMPS, MATIERES, DE_LA_TETE, INDICES, numeroDe, encreDuNumero, contraste } from '../js/glace-lisse.js';
import { casqueEn } from '../js/glace-allures.js';
import { choixDeLAffiche } from '../js/sur-glace.js';
import { TEAM_COLORS, getTeamBand } from '../js/logos.js';
import { SEIZE } from './sprites/lisse/gestes.mjs';

const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url));
const ecran = lire('js/sur-glace.js').toString('utf8').replace(/\r\n/g, '\n');
const planches = await lirePlanches(new Response(lire('data/glace-lisse.bin')));
const ton = (m, k = 5) => MATIERES.indexOf(m) * 8 + k;   // le ton 5 est la couleur même
const sans = nom => (SEIZE.test(nom) ? VUES16 : VUES).filter(v => !planches.has(`${nom}-${v}`));

/* ---------- 1. chaque pose a son image ---------- */
const debut = ecran.indexOf('\nfunction poseDe('), texte = ecran.slice(debut, ecran.indexOf('\n}\n', debut) + 3);
const POSES = {   // le geste, ses temps, l'image attendue
  repos: [[''], /^repos/], glisse: [[''], /^glisse/], patin: [[1, 2, 3, 4, 5, 6, 7, 8], /^(foulee|depart|mi)/], virage: [['D', 'G'].flatMap(c => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => c + k)), /^(virage|mi)/],
  freinage: [[1, 2, 3], /^frein[eG]/], charge: [[1, 2, 3], /^charge/], tir: [[1, 2, 3], /^poignet/], frappe: [[1, 2, 3], /^frappe/], passe: [[1, 2, 3], /^passe/], recoit: [[1, 2], /^recoit/],
  epaule: [[1, 2, 3], /^epaule/], echec: [[''], /^epaule/], tombe: [[1], /^(tombe|couche)/], chute: [[''], /^(tombe|couche)/], releve: [[''], /^(tombe|releve)/], leve: [[1], /^releve/],
  harpon: [[''], /^harpon/], protege: [[''], /^protege/], fete: [[''], /^fete/],
  ...Object.fromEntries(Object.entries(PLUS).filter(([g]) => !DU_GARDIEN.test(g)).map(([g, G]) => [g, [G.temps.map((_, i) => i + 1), new RegExp(`^${g.replace(/[DG]$/, '')}`)]])),   // js/glace-gestes.js
};
const dites = [...new Set([...texte.matchAll(/'([a-z]+)\d*'|`([a-z]+)\d?\$\{|\? 'frappe' : 'tir'/g)].map(m => m[1] || m[2]).filter(Boolean))].filter(p => p !== 'undefined');
const inconnues = dites.filter(p => !POSES[p]);
exiger('chaque geste de l\'écran est dessiné en lisse', dites.length >= 15 && !inconnues.length, inconnues.join(' ') || `${dites.length} gestes`);
const patineur = (o = {}) => ({ id: 'x', equipe: 'A', x: 0, y: 0, vx: 5, vy: 0, cap: 0, foulee: 0.3, charge: 0.2, auSol: 0, couche: 0, harpon: 0, lat: 0.4 * (o.main || 1), p: { main: o.main || 1 }, anim: { tir: 1000, passe: 1000, tombe: 1000, frein: 900 }, ...o });
const trous = [], detours = [];
let combien = 0;
for (const [geste, [temps, attendu]] of Object.entries(POSES)) for (const k of temps) for (const main of [1, -1]) for (const age of [0, 60, 150, 300]) {
  const { nom } = imageLisse(patineur({ main, vx: geste === 'repos' ? 0.2 : 5, auSol: /tombe|chute/.test(geste) ? 1 : geste === 'releve' ? 0.2 : 0 }), geste + k, 1000 + age, BATON.charge);
  combien++;
  if (sans(nom).length) trous.push(`${geste}${k} → ${nom} (${sans(nom).join(' ')})`);
  if (!attendu.test(nom)) detours.push(`${geste}${k} → ${nom}`);
}
/* Le marqueur frappé juste avant son but : le coup se montre d'abord, sa fête a quand même son image (24 déc. 2026 : elle n'en avait pas, l'écran se figeait). */
for (const coup of ['contact', 'encaisse']) {
  const s = patineur({ anim: { [coup]: 1000 } });
  for (const age of [100, 200, 300, 400]) { const { nom } = imageLisse(s, 'fete', 1000 + age, BATON.charge); if (sans(nom).length) trous.push(`fete après ${coup} → ${nom}`); }
}
exiger('chaque geste a son image dans toutes ses vues, gaucher et droitier', !trous.length, trous.slice(0, 4).join(', ') || `${combien} cas, ${planches.size} images`);
exiger('chaque geste prend SON dessin, jamais le repos à sa place', !detours.length, detours.slice(0, 4).join(', '));
{   // les dos de la reprise : l'écran n'y garde ni foulée, ni animation
  const nus = Object.entries(POSES).flatMap(([g, [t]]) => t.map(k => imageLisse({ vx: 3, vy: 0, cap: 0, lat: 0.4, cote: 1, auSol: 0, couche: 0, charge: 0 }, g + k, 5000, BATON.charge).nom)).filter(n => sans(n).length);
  exiger('un patineur sans ses temps (une reprise gardée) a quand même son image', !nus.length, nus.slice(0, 4).join(' '));
}

/* ---------- 2 et 3. un vrai match ---------- */
const nombre = nom => Number(new RegExp(`(?:const |[ ,])${nom} = ([\\d.]+)`).exec(ecran)?.[1]);
const objet = nom => new Function(`return (${new RegExp(`const ${nom} = (\\{[\\s\\S]*?\\});?(?:   //|\\n)`).exec(ecran)[1]})`)();
const table = { CHUTE_TEMPS: objet('CHUTE_TEMPS'), RECEPTION: objet('RECEPTION'), PENCHE: objet('PENCHE'), TEMPS_TIR: new Function(`return (${/const TEMPS_TIR = (\{[\s\S]*?\n\});/.exec(ecran)[1]})`)(), VIRAGE_PENCHE: nombre('VIRAGE_PENCHE'), VIRAGE_VITESSE: nombre('VIRAGE_VITESSE'), FOULEES: nombre('FOULEES'), TIR_FRAPPE: nombre('TIR_FRAPPE') };
const absents = Object.entries(table).filter(([, v]) => v === undefined || Number.isNaN(v)).map(([k]) => k);
exiger('les réglages de l\'écran se lisent (sinon ce juge est à refaire)', !absents.length, absents.join(' '));
const club = (tag, k0) => ({ nom: tag, tag, annee: 1987, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 9 + i, tir: 14, jeu: 11, robustesse: 13, main: (l + i) % 2 ? 'G' : 'D' }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 15, poidsLb: 215, main: i ? 'G' : 'D' }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const e = nouveauMatch({ graine: 'dessin-lisse', A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
// `auFond` (la rondelle entre d'abord, le marqueur fête ensuite) : null, le marqueur fête tout de suite
const poseDe = new Function('etat', 'BATON', 'ECHEC', 'gesteDePlus', 'gesteAuRepos', 'auFond', 'COUP', ...Object.keys(table), `${texte}; return poseDe;`)(e, BATON, ECHEC, gesteDePlus, gesteAuRepos, null, objet('COUP'), ...Object.values(table));
const coups = [], fautesDeCoup = [], hesite = [];
let lus = 0;
const vus = {}, manque = new Set(), contacts = [], sauts = [];
let ecrit = '', tirs = 0;
// quatre minutes, ou jusqu'à trois mises en échec vues (24 déc. 2026 : la défense qui couvre en donne moins, deux en quatre minutes)
for (let k = 0; (k < 60 * 240 || lus <= 5) && !e.match.fini; k++) {
  const now = 1000 + k * 1000 / 60, evenements = avancer(e, {}, 1 / 60);
  for (const v of evenements) if (v.type === 'tir') {
    const s = e.patineurs.find(p => p.id === v.qui); if (!s) continue;
    const a = s.anim || (s.anim = {});
    a.tir = now; a.frappe = v.charge > table.TIR_FRAPPE; a.armee = 0;
    s.tirVu = true; tirs++;
  } else if (v.type === 'echec' && (v.fort || v.voulue)) {
    const s = e.patineurs.find(p => p.id === v.qui), o = e.patineurs.find(p => p.id === v.sur);
    if (s) (s.anim || (s.anim = {})).contact = now; if (o) (o.anim || (o.anim = {})).encaisse = now;
    if (s && o) coups.push([s, o]);
  }
  for (const s of e.patineurs) if (s.surGlace) {
    const pose = poseDe(s, now), avant = JSON.stringify(s), { nom } = imageLisse(s, pose, now, BATON.charge);
    if (JSON.stringify(s) !== avant) ecrit = nom;
    vus[nom.replace(/\d+$/, '')] = (vus[nom.replace(/\d+$/, '')] || 0) + 1;
    if (sans(nom).length) manque.add(`${pose} → ${nom}`);
    for (const [f, o] of coups) if ((s === f || s === o) && !(s.auSol > 0)) { lus++; if (!(s === o ? /^encaisse0/ : /^epaule2|^encaisse0/).test(nom)) fautesDeCoup.push(nom); } else if (s === o) { lus++; if (!/^(tombe|couche|releve)/.test(nom)) fautesDeCoup.push(nom); }
    { const c = /^(virage|mi)/.test(nom); if (s.courbe && s.courbe.c !== c) { if (k - s.courbe.k < 4 && /^(virage|foulee|revers|glisse)/.test(nom) && s.courbe.libre && /^(virage|foulee|revers|glisse)/.test(s.courbe.nom)) hesite.push(`${s.courbe.nom} → ${nom}`); s.courbe = { c, k, nom, libre: /^(virage|foulee|revers|glisse)/.test(s.courbe.nom) }; } else s.courbe = { c, k: s.courbe ? s.courbe.k : k, nom, libre: s.courbe?.libre }; }
    if (s.tirVu) { s.tirVu = false; if (/^(tir|frappe)/.test(pose)) contacts.push(nom); }
    const u = /^foulee(\d+)$/.exec(nom), d = u && s.dernierPas;
    if (d && d.k === k - 1 && /^patin/.test(pose)) { const pas = (Number(u[1]) - d.u + 24) % 24; if (pas > 2) sauts.push(`${d.u} → ${u[1]}`); }
    s.dernierPas = u && /^patin/.test(pose) ? { u: Number(u[1]), k } : null;
  }
  coups.length = 0;
}
exiger('un vrai match : jamais une image absente', !manque.size, [...manque].slice(0, 4).join(', ') || Object.entries(vus).map(([n, c]) => `${n} ${c}`).join(' · '));
exiger('le dessin n\'écrit rien dans l\'état du match', !ecrit, ecrit);
exiger('à l\'instant où la rondelle part, l\'image est celle du contact', contacts.length > 5 && contacts.every(n => n === 'frappe0' || n === 'poignet0'), `${contacts.length} tirs sur ${tirs} : ${[...new Set(contacts)].join(' ')}`);
exiger('la foulée passe ses vingt-quatre images dans l\'ordre, au pas du moteur', !sauts.length, sauts.slice(0, 5).join(', '));
exiger('au contact d\'une mise en échec, l\'un frappe de l\'épaule, l\'autre encaisse ou tombe', lus > 5 && !fautesDeCoup.length, `${lus} dessins lus ${[...new Set(fautesDeCoup)].slice(0, 5).join(' ')}`);
exiger('il ne se couche pas dans un virage pour une image ou deux quand le moteur hésite', !hesite.length, `${hesite.length} : ${hesite.slice(0, 4).join(', ')}`);
const libres = ['foulee0', 'foulee12', 'depart2', 'glisse0', 'repos0', 'frappe0', 'poignet0', 'passe0', 'recoit2', 'protege0', 'freine1', 'freinG2', 'virageD3', 'miG2', 'recule2', 'revers2'];
const colles = libres.filter(n => VUES.some(v => !planches.get(`${n}-${v}`)?.gants));
exiger('avec la rondelle et au contact, le bâton va des gants à la lame du moteur (l\'élan et le suivi la lèvent)', !colles.length, colles.join(' '));
{ const s = { x: 3, y: 4, cap: 1, av: 1.2, lat: 0.5 }, l = lame(s); exiger('la lame demandée est celle du moteur, plus le seul maniement', /lame: lameVue\(s, now\)/.test(ecran) && /const lameVue = \(s, now\) => lame\(\{ x: s\.x, y: s\.y, cap: s\.cap, av: s\.av, lat: latVu\(s, now\) \}\);/.test(ecran) && /const latVu = .*\(s\.lat \?\? BATON\.lame\[1\]\) \+ \(reprise\?\.images \? 0 : maniement\(/.test(ecran) && Number.isFinite(l.x)); }
{ const t = TEMPS.frappe.reduce((a, b) => a + b, 0), p = TEMPS.poignet.reduce((a, b) => a + b, 0); exiger('le suivi du tir tient dans les 320 ms du geste', t < 320 && p < 320, `frappé ${t} ms, poignet ${p} ms, puis la dernière image`); }

/* ---------- 4. les teintes ---------- */
exiger('chaque matière a ses huit tons à elle dans un octet, la traînée et l\'effacement avant, le numéro après', MATIERES.length === 32 && DE_LA_TETE === MATIERES.indexOf('event') + 1 && [...INDICES.traine, INDICES.efface].every((i, k, L) => i > 0 && i < 8 && L.indexOf(i) === k) && INDICES.numero === MATIERES.length * 8, JSON.stringify(INDICES));
{
  const ecart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])) / 441, rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const fautes = [['#001f5b', '#001f5b'], ['#000000', '#111111'], ['#ffffff', '#f4f4f4'], ['#c8102e', '#003087'], ['#fcb514', '#ffffff']].filter(([bg, epaule]) => { const p = paletteLisse({ bg, epaule, casque: bg, pantalon: bg }); return ecart([1, 1, 1].map((_, i) => p[ton('chandail') * 4 + i]), [1, 1, 1].map((_, i) => p[ton('blanc') * 4 + i])) < 0.15; });
  const ternes = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), o = { bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe, code }; return [o, { ...o, bg: '#f4f4f4', club: b.bg }].filter(c => { const t = tenueLisse(c); return ecart(rvb(t.chandail), rvb(t.blanc)) < 0.2 || Object.values(t).some(h => !/^#[0-9a-f]{6}$/i.test(h)); }).map(c => code + (c.club ? ' blanc' : '')); });
  /* La part de clair dans la tenue, vue par vue : le blanc et ce qui en est proche. Au-dessus de la moitié de celle du chandail blanc, le foncé se confond avec lui. */
  const compte = Object.fromEntries(VUES.map(v => [v, {}]));
  for (const [nom, im] of planches) if (/^(foulee|virage|glisse0|repos)/.test(nom)) { const c = compte[nom.split('-')[1]]; if (!c) continue; for (let r = 0; r < im.v.length; r++) { const i = im.v[r]; if (i >= 8) { const m = MATIERES[i >> 3]; c[m] = (c[m] || 0) + im.n[r]; } } }
  const clair = (t, v) => { let a = 0, n = 0; for (const m in t) { const c = compte[v][m] || 0; n += c; if (ecart(rvb(t[m]), [246, 245, 242]) < 0.36) a += c; } return a / n; };
  const parts = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), o = { bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe, code }, f = tenueLisse(o), w = tenueLisse({ ...o, bg: '#f4f4f4', club: b.bg }); return VUES.map(v => ({ code, v, f: clair(f, v), b: compte[v].blanc / Object.keys(f).reduce((a, m) => a + (compte[v][m] || 0), 0), r: clair(f, v) / clair(w, v) })); }).sort((a, b) => b.r - a.r);
  exiger('au foncé, la part de clair reste sous la moitié de celle du blanc, dans les huit vues', parts.length === Object.keys(TEAM_COLORS).length * 8 && parts[0].r < 1 / 2, `au pire ${parts[0].code} en ${parts[0].v} : ${Math.round(parts[0].f * 100)} % de clair, ${Math.round(parts[0].r * 100)} % de celui du blanc`);
  const mince = [...parts].sort((a, b) => a.b - b.b)[0];
  exiger('les bandes se voient dans les huit vues', mince.b > 0.06, `au moins ${Math.round(mince.b * 100)} % de la tenue, en ${mince.v}`);
  exiger('chaque club a deux masses de couleur nettes : le chandail et ses bandes', !ternes.length, ternes.join(' ') || `${Object.keys(TEAM_COLORS).length} clubs, en blanc et en couleur`);
  exiger('la bande se détache de tout chandail', !fautes.length, fautes.join(' | '));
}

/* ---------- 5. le gardien, l'arbitre, le maniement ---------- */
{
  const noms = new Set(), lus = [...ecran.slice(ecran.indexOf('\nfunction poseDuGardien('), ecran.indexOf('/* ---------- la reprise d\'un but')).matchAll(/'([a-z]+)\d?'|`([a-z]+)\$\{/g)].map(m => m[1] || m[2]);
  exiger('les poses du gardien sont celles qu\'on dessine', lus.length >= 5 && lus.every(p => /^(garde|gglisse|papillon|mitaine|bloqueur)$/.test(p)), [...new Set(lus)].join(' '));
  for (const pose of ['garde', 'gglisse', ...Object.keys(PLUS).filter(g => DU_GARDIEN.test(g)).flatMap(g => PLUS[g].temps.map((_, i) => g + (i + 1))), ...['papillon', 'mitaine', 'bloqueur'].flatMap(g => [1, 2, 3].map(k => g + k))]) for (const cote of [-2, 2]) { const g = { equipe: 'A' }; for (let t = 0; t < 1600; t += 20) noms.add(imageDuGardien(g, pose, 1000 + t, cote)); }
  const gardien = noms.size;
  for (const [vitesse, signal] of [[0, 0], [2, 0], [6, 0], [0, 7], [0, 8]]) for (let t = 0; t < 1700; t += 20) noms.add(imageDeLArbitre({ vitesse }, 1000 + t, signal, t));
  const manque = [...noms].filter(n => VUES.some(v => !planches.has(`${n}-${v}`))), prevues = new Set([...planches.keys()].filter(k => /^[ga][A-Z]/.test(k)).map(k => k.split('-')[0]));
  exiger('le gardien et l\'arbitre ont toutes leurs images, et aucune ne dort', gardien >= 25 && !manque.length && [...prevues].every(n => noms.has(n)), manque.join(' ') || [...prevues].filter(n => !noms.has(n)).join(' ') || `${gardien} et ${noms.size - gardien} images`);
  const pale = (p, m) => { const i = ton(m) * 4; return (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255; };
  const confus = Object.keys(TEAM_COLORS).filter(code => { const b = getTeamBand(code), p = paletteDuGardien({ bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe, code }); return pale(p, 'cuir') < 0.85 || pale(p, 'blanc') > 0.8; });
  exiger('les jambières du gardien sont claires et leurs bandes se voient, chez tous les clubs ; l\'arbitre est rayé', !confus.length && pale(PALETTE_ARBITRE, 'chandail') - pale(PALETTE_ARBITRE, 'blanc') > 0.6, confus.join(' '));
  const s = { p: { main: 1 }, vx: 5, vy: 0, lat: 0.25 }, vus = [];
  let t = 1000, d = 0, pire = 0;
  for (; t < 3000; t += 16) { const n = maniement(s, true, t); pire = Math.max(pire, Math.abs(n - d)); d = n; vus.push(imageLisse({ ...s, cap: 0, foulee: (t / 700) % 1, charge: 0, auSol: 0, id: 'm' }, 'patin1', t, BATON.charge, s.lat + n, true).nom.replace(/\d+$/, '')); }
  s.charge = 0.2; const depart = maniement(s, true, t += 16); for (let k = 0; k < 12; k++) d = maniement(s, true, t += 16);
  exiger('le maniement va du coup droit au revers, sans saut, et la lame revient au moteur dès qu\'il tire', ['foulee', 'porte', 'revers'].every(g => vus.includes(g)) && pire <= MANIE.vite * 0.016 + 1e-9 && Math.abs(d) < 1e-9, `${[...new Set(vus)].join(' ')}, ${pire.toFixed(3)} m par image, ${depart.toFixed(2)} → ${d.toFixed(2)}`);
  exiger('sans la rondelle, ou le mouvement réduit, la lame dessinée est celle du moteur', maniement({ vx: 0, vy: 0 }, false, 500) === 0 && [0, 16, 400, 416].every(q => Math.abs(maniement(s.calme ||= { vx: 0, vy: 0, p: { main: 1 } }, true, 5000 + q, true)) < 1e-9));
}

/* ---------- 5 bis. le numéro du dos ---------- */
{
  /* L'image montrée : le « 71 » lu sur le dos, dans le repère de l'écran (un gaucher est retourné au dessin). Le 7 est à la gauche du 1, sa barre en haut. */
  const lu = (im, texte, miroir) => { const o = []; encreDuNumero(im, texte, miroir, (x, y, part) => o.push([miroir ? im.w - x : x, y, part])); return o; };
  const centre = o => { const n = o.reduce((a, q) => a + q[2], 0); return [0, 1].map(i => o.reduce((a, q) => a + q[i] * q[2], 0) / n); };
  const dos = [...planches].filter(([, im]) => im.dos), envers = [], vides = [], hors = [];
  for (const [nom, im] of dos) for (const miroir of [false, true]) {
    // la droite et le bas du chiffre, à l'écran, d'après la place que dit la planche
    const [a, b, , d, e] = im.dos, D = a * e - b * d, bas = [-b / D * (miroir ? -1 : 1), a / D], droite = [e / D, -d / D * (miroir ? -1 : 1)];
    // « 7 » et « 1 » écrits seuls en deux chiffres : 71 moins 11 et 17 moins 11 donnent la barre du 7, à gauche puis à droite
    const barre = texte => { const uns = new Set(lu(im, '11', miroir).filter(q => q[2] === 1).map(q => q[0] + ' ' + q[1])); return lu(im, texte, miroir).filter(q => q[2] === 1 && !uns.has(q[0] + ' ' + q[1])); };
    const g = barre('71'), r = barre('17'), L = lu(im, '88', miroir);
    if (L.length < 60) { vides.push(nom); continue; }
    if (g.length > 6 && r.length > 6) { const [G, R] = [centre(g), centre(r)]; if (!((R[0] - G[0]) * droite[0] + (R[1] - G[1]) * droite[1] > 0) || R[0] <= G[0]) envers.push(nom + (miroir ? ' gaucher' : '')); }
    if (!(D > 0 && bas[1] > 0 && droite[0] > 0)) envers.push(nom + (miroir ? ' gaucher, la tête en bas' : ' la tête en bas'));
  }
  // rien que sur le dos : ni sur un bras, ni sur la glace
  for (const [nom, im] of dos) { const px = new Uint8Array(im.w * im.h); for (let r = 0, k = 0; r < im.v.length; k += im.n[r++]) px.fill(im.v[r], k, k + im.n[r]); encreDuNumero(im, '88', false, (x, y) => { if (MATIERES[px[y * im.w + x] >> 3] !== 'dos') hors.push(nom); }); }
  exiger('le numéro du dos est à l\'endroit, jamais en miroir ni la tête en bas, droitier comme gaucher', dos.length > 900 && !envers.length, envers.slice(0, 5).join(', ') || `${dos.length} images où le dos se voit, chacune des deux mains`);
  exiger('il s\'écrit au complet et seulement sur le dos', !vides.length && !hors.length, [...vides.slice(0, 3), ...new Set(hors.slice(0, 3))].join(' '));
  const sans = ['foulee6', 'glisse0', 'repos0', 'gGarde0'].flatMap(n => ['N', 'NE', 'NO'].filter(v => !planches.get(`${n}-${v}`).dos).map(v => `${n}-${v}`)), deFace = ['foulee6', 'glisse0', 'repos0', 'gGarde0'].flatMap(n => ['S', 'SE', 'SO'].filter(v => planches.get(`${n}-${v}`).dos).map(v => `${n}-${v}`));
  exiger('de dos et de trois quarts, patineur et gardien le portent ; de face, non', !sans.length && !deFace.length, [...sans, ...deFace].join(' '));
  let encre = 0; encreDuNumero(planches.get('repos0-N'), numeroDe({}), false, () => encre++);
  exiger('sans numéro connu, le dos reste nu ; de 1 à 99, le sien', !encre && [{}, { numero: null }, { numero: 0 }, { numero: 100 }, { numero: NaN }].every(s => numeroDe(s) === '') && numeroDe({ numero: 4 }) === '4' && numeroDe({ numero: 99 }) === '99');
  const peinte = (p, i) => [...p.slice(i * 4, i * 4 + 3)], pire = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), o = { bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe, code }; return [o, { ...o, bg: '#f4f4f4', club: b.bg }].flatMap(c => [paletteLisse(c), paletteDuGardien(c)].map(p => [contraste(peinte(p, INDICES.numero + 5), peinte(p, ton('dos'))), code + (c.club ? ' blanc' : '')])); }).sort((a, b) => a[0] - b[0])[0];
  exiger('le numéro se lit sur le chandail de chaque club, foncé et blanc', pire[0] >= 3, `au pire ${pire[1]} : ${pire[0].toFixed(1)} pour un`);
  exiger('l\'écran donne le numéro et l\'allure à la reprise aussi', /patineurs: etat\.patineurs\.filter\([^\n]*numero: s\.numero, allure: s\.allure/.test(ecran) && /gardiens: etat\.gardiens\.map\([^\n]*numero: g\.numero, allure: g\.allure/.test(ecran));
}

/* ---------- 5 ter. l'allure de chacun (js/glace-allures.js, data/allures.json, data/numeros.json) ---------- */
{
  const club = { bg: '#c8102e', epaule: '#ffffff', casque: '#c8102e', pantalon: '#1a2c66', seconde: '#192168' }, lit = (a, m) => { const p = paletteLisse(club, a), i = ton(m) * 4; return [p[i], p[i + 1], p[i + 2]]; }, L = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], pareil = (a, b) => String(a) === String(b);
  const peaux = [0, 1, 2, 3, 4, 5].map(peau => L(lit({ peau }, 'peau'))), poils = [0, 1, 2, 3, 4].map(cheveux => lit({ cheveux }, 'cheveux').map(Math.round).join());
  exiger('six teints du plus pâle au plus foncé, cinq cheveux différents', peaux.every((v, i) => !i || peaux[i - 1] - v > 10) && new Set(poils).size === 5, peaux.map(Math.round).join(' '));
  exiger('la barbe, les cheveux longs, la visière et la tête nue se teignent, le chandail jamais', !pareil(lit({}, 'barbe'), lit({ barbe: 2 }, 'barbe')) && !pareil(lit({}, 'meche'), lit({ longs: true }, 'meche')) && !pareil(lit({}, 'bord'), lit({ visiere: true }, 'bord')) && pareil(lit({ casque: false }, 'casque'), lit({}, 'cheveux')) && pareil(lit({}, 'chandail'), lit({ peau: 5, barbe: 2, casque: false }, 'chandail')));
  exiger('une allure absente ou abîmée prend la neutre', [undefined, null, {}, { peau: 9, cheveux: 'x' }].every(a => pareil(lit(a, 'peau'), lit({ peau: 1 }, 'peau')) && pareil(lit(a, 'cheveux'), lit({ cheveux: 1 }, 'cheveux'))));
  const patineurs = [...planches].filter(([n]) => !/^[ga][A-Z]/.test(n)), tete = v => v >= 8 && v < DE_LA_TETE * 8, sansTete = patineurs.filter(([, im]) => im.v.some(tete) && !im.nu).map(x => x[0]), casques = patineurs.filter(([, im]) => im.nu?.v.some(v => MATIERES[v >> 3] === 'casque' || MATIERES[v >> 3] === 'event')).map(x => x[0]);
  exiger('chaque patineur a sa tête nue, sans un pixel de casque', !sansTete.length && !casques.length, [...sansTete.slice(0, 3), ...casques.slice(0, 3)].join(' ') || `${patineurs.length} images`);
  const allures = JSON.parse(lire('data/allures.json')), numeros = JSON.parse(lire('data/numeros.json')), N = Object.values(numeros).flatMap(c => Object.values(c)).flatMap(o => Object.values(o));
  exiger('data/allures.json et data/numeros.json sont lisibles : des chiffres dans leurs bornes', Object.keys(allures).length > 2000 && Object.values(allures).every(a => /^[0-5][0-4][01][0-2]$/.test(a)) && N.length > 30000 && N.every(n => Number.isInteger(n) && n >= 1 && n <= 99), `${Object.keys(allures).length} allures, ${N.length} numéros`);
  const de = (s, c, id) => numeros[s]?.[c]?.[id];
  exiger('le numéro est celui de la saison, pas celui de la carrière : Coffey 7 à Edmonton, Bourque 7 puis 77, Gretzky 99, Lafleur 10', de('1984-85', 'EDM', 8446117) === 7 && de('1980-81', 'BOS', 8445621) === 7 && de('1995-96', 'BOS', 8445621) === 77 && de('1984-85', 'EDM', 8447400) === 99 && de('1976-77', 'MTL', 8448624) === 10);
  const part = an => Array.from({ length: 2000 }, (_, i) => casqueEn(8445000 + i, an)).filter(Boolean).length / 2000;
  exiger('le casque se répand de 1970 à 1979, puis tout le monde ; qui l\'a mis le garde', part(1970) < 0.3 && part(1978) > 0.6 && part(1979) === 1 && part(1975) > part(1972) && Array.from({ length: 200 }, (_, i) => 8446000 + i).every(id => ![1971, 1973, 1976, 1978].some((an, k, A) => k && casqueEn(id, A[k - 1]) && !casqueEn(id, an))), `${[1970, 1974, 1978].map(a => Math.round(part(a) * 100) + ' %').join(', ')}`);
}

/* ---------- 6. les gestes de plus (js/glace-gestes.js) ---------- */
{
  const R = { x: 0, y: 0, porteur: null }, etat = (o = {}) => ({ match: {}, arret: null, mej: null, rondelle: { ...R }, patineurs: [], equipes: { A: { attaque: 1 }, B: { attaque: -1 } }, ...o });
  const s = (o = {}) => ({ id: 'A1', equipe: 'A', x: 0, y: 0, vx: 0, vy: 0, cap: 0, souffle: 90, jambes: 90, p: { main: 1 }, ...o }), G = (o = {}) => ({ equipe: 'A', sens: -1, x: -25, y: 0, vy: 0, papillon: 0, ...o });
  const dure = (f, n = 14000) => { const vus = new Set(); for (let t = 0; t < n; t += 20) { const p = f(20000 + t); if (p) vus.add(p.replace(/\d+$/, '')); } return [...vus].sort().join(' '); };
  const fete = { fete: { eq: 'A', qui: 'A9' } }, loin = { patineurs: [{ id: 'A9', x: 20, y: 0 }] };
  const cas = [
    ['il fige après la feinte qui le prend', () => gesteDePlus(s({ fige: 0.2 }), etat(), 20000), 'fige2'],
    ['la feinte, vers sa droite', () => gesteDePlus(s({ feinte: 0.2, feinteCote: 1 }), etat({ rondelle: { ...R, porteur: 'A1' } }), 20000), 'feinteD2'],
    ['le tir du revers', () => gesteDePlus(s({ anim: { tir: 20000, revers: true } }), etat(), 20000), 'tirRevers1'],
    ['frappé de dos, il part vers l\'avant', () => gesteDePlus(s({ anim: { encaisse: 20000, dos: true } }), etat(), 20000), 'bouscule1'],
    ['le centre attend la mise en jeu, penché', () => gesteDePlus(s(), etat({ mej: { centres: { A: 'A1' } } }), 20000)?.slice(0, 3), 'mej'],
    ['la bagarre, un poing puis l\'autre', () => [false, true].map(poing => gesteDePlus(s({ anim: { coup: 20000, poing } }), etat({ match: { bagarre: { A: 'A1', B: 'B1' } } }), 20000)).join(' '), 'coupG1 coupD1'],
    ['après un but, les siens courent au marqueur, les autres baissent la tête', () => [s(), s({ id: 'B1', equipe: 'B' })].map(q => gesteDePlus(q, etat({ arret: fete, ...loin }), 20000).replace(/\d+$/, '')).join(' '), 'feteCourse decu'],
    ['au coup de sifflet, il replace son casque et s\'étire', () => dure(t => gesteAuRepos(s(), etat({ arret: {} }), t)), 'ajuste etire'],
    ['à bout de souffle, il s\'appuie', () => dure(t => gesteAuRepos(s({ souffle: 10 }), etat(), t)), 'souffle'],
    ['en zone offensive, il demande la rondelle', () => dure(t => gesteAuRepos(s({ x: 15 }), etat({ rondelle: { ...R, porteur: 'A2' }, patineurs: [{ id: 'A2', equipe: 'A' }] }), t)), 'appel'],
    ['le gardien plonge, il se couche, il se relève', () => [G({ plonge: 0.4 }), G({ plonge: 0.1 }), G({ auSol: 0.4 }), G({ auSol: 0.1 })].map(g => gesteDuGardien(g, etat(), 20000, 25, 0)).join(' '), 'plongeD1 plongeD2 plongeD3 plongeD4'],
    ['il se colle au poteau quand la rondelle passe derrière', () => [-3, 3].map(y => gesteDuGardien(G(), etat({ rondelle: { ...R, x: -27, y } }), 20000, 25, 0).replace(/\d+$/, '')).join(' '), 'poteauG poteauD'],
    ['un écran devant lui, il regarde des deux côtés', () => dure(t => gesteDuGardien(G({ masque: true }), etat({ rondelle: { ...R, x: -15 } }), t, 25, 0)), 'regardeD regardeG'],
    ['il couvre la rondelle, puis reste dessus', () => dure(t => gesteDuGardien(G({ couvreT: 20000 }), etat({ arret: {} }), t, 25, 0)), 'couvre'],
    ['il joue la rondelle, il la pique', () => [{ joueT: 20000 }, { piqueT: 20000 }].map(o => gesteDuGardien(G(o), etat(), 20000, 25, 0)).join(' '), 'joue1 pique1'],
    ['en papillon, il se pousse de côté puis remonte', () => [[0.4, 2], [0.1, 0]].map(([papillon, c]) => gesteDuGardien(G({ papillon }), etat(), 20000, 25, c).replace(/\d+$/, '')).join(' '), 'glissadeD remonte'],
    ['un but : l\'un lève les bras, l\'autre baisse la tête', () => ['A', 'B'].map(equipe => gesteDuGardien(G({ equipe }), etat({ arret: fete }), 20000, 25, 0).replace(/\d+$/, '')).join(' '), 'gagne decuG'],
    ['seul au loin, il se redresse ; à la mise en jeu, il tape ses poteaux', () => [{ rondelle: { ...R, x: 20 } }, { mej: {}, rondelle: { ...R, x: 20 } }].map(o => gesteDuGardien(G(), etat(o), 20000, 25, 0).replace(/\d+$/, '')).join(' '), 'attend tape'],
  ];
  for (const [quoi, f, attendu] of cas) { let lu; try { lu = f(); } catch (e) { lu = String(e); } exiger(quoi, lu === attendu, lu); }
  exiger('sans rien qui le commande, aucun geste de plus', gesteDePlus(s(), etat(), 20000) === null && gesteAuRepos(s({ vx: 5 }), etat(), 20000) === null && gesteDuGardien(G(), etat({ rondelle: { ...R, x: -10 } }), 20000, 25, 0) === null);
  const dansLePixel = Object.entries(PLUS).filter(([g, P]) => P.temps.some((_, i) => { const q = planchePliee(g + (i + 1), 0.3); return !q || ![q.rot, q.tasse, q.dx].every(Number.isFinite) || Math.abs(q.rot) > 0.6; }) || new Set(P.temps.map(String)).size !== P.temps.length);
  exiger('chaque geste a ses temps en Pixels aussi, tous différents', Object.keys(PLUS).length >= 30 && !dansLePixel.length, dansLePixel.map(x => x[0]).join(' ') || `${Object.keys(PLUS).length} gestes, ${Object.values(PLUS).reduce((n, P) => n + P.temps.length, 0)} temps`);
  exiger('un gaucher tourne sa feinte de l\'autre côté du miroir', imageDePlus('feinteD1', false, true) === 'feinteG0' && imageDePlus('feinteD1', false) === 'feinteD0');
}

/* ---------- 7. en Pixels, rien ne bouge ---------- */
// Nouveau est le dessin de départ (JP, 29 déc. 2026, sur carte : « Nouveau au départ ») ; Lisse et Pixels restent au choix.
const dessinDe = m => { const c = choixDeLAffiche(m, []); return c.nouveau ? 'Nouveau' : c.lisse ? 'Lisse' : 'Pixels'; };
const rechoisi = d => dessinDe({ ...choixDeLAffiche(null, []), nouveau: d === 'Nouveau', lisse: d === 'Lisse' });
exiger('Nouveau d\'office, aussi pour qui avait Lisse ; Pixels déjà choisi reste, et un choix fait ensuite reste choisi',
  dessinDe(null) === 'Nouveau' && dessinDe({ lisse: false }) === 'Nouveau' && dessinDe({ lisseDOffice: true, lisse: true }) === 'Nouveau'
  && dessinDe({ lisseDOffice: true, lisse: false }) === 'Pixels' && ['Pixels', 'Lisse', 'Nouveau'].every(d => rechoisi(d) === d));
exiger('le module ne se charge que par le réglage', !/^import .*glace-lisse/m.test(ecran) && ecran.split('./glace-lisse.js').length === 2
  && ecran.includes('const dessinChoisi = () => choix.nouveau ? 2 : choix.lisse ? 1 : 0;')
  && ecran.includes('voulu = dessinChoisi();') && ecran.includes('else if (voulu === 1) rendu = await (await moduleLisse())')
  && ecran.split('moduleLisse()').length === 3 && /if \(choix\.lisse\) moduleLisse\(\)/.test(ecran));   // deux demandes, l'accueil et le match, chacune derrière le réglage
informer('le poids', `${Math.round(fs.statSync(new URL('../data/glace-lisse.bin', import.meta.url)).size / 1024)} Ko de planches, ${Math.round(lire('js/glace-lisse.js').length / 1024)} Ko de code, pas chargés quand Pixels est choisi`);
verdict('Sur glace : le dessin lisse');
