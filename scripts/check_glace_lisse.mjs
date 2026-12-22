/*
 * SUR GLACE : LE DESSIN LISSE (22 déc. 2026, un essai ; JP : « Essaie b », « je préfère que ça jure et que ça anime clair »).
 * Ce que le réglage « Dessin des joueurs : Lisse » doit tenir, sans navigateur :
 *
 *   1. chaque geste que l'écran peut demander (les poses de `poseDe`, lues dans js/sur-glace.js) a son image dans toutes ses
 *      vues (seize pour ce qui patine, huit pour le reste), droitier et gaucher ; un geste neuf qu'on n'a pas dessiné fait échouer ;
 *   2. dans un vrai match des clones, le vrai `poseDe` et le vrai moteur : jamais une image absente, et l'état n'est pas touché ;
 *   3. l'image du contact tombe à l'instant où la rondelle part, et la lame dessinée suit celle du moteur ;
 *   4. la foulée avance avec celle du moteur, dans l'ordre, sans sauter ;
 *   5. en Pixels (d'office), rien du dessin lisse n'est demandé.
 *
 *   node scripts/check_glace_lisse.mjs      (quelques secondes)
 */
import fs from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, lame, parametresDuPatineur, parametresDuGardien, BATON, ECHEC } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { lirePlanches, imageLisse, paletteLisse, tenueLisse, tenuesDuMatch, placeEcusson, loin, LOIN, VUES, VUES16, TEMPS, MATIERES, INDICES } from '../js/glace-lisse.js';
import { CHANDAILS, ZONES, chandailDe } from '../js/chandails.js';
import { choixDeLAffiche } from '../js/sur-glace.js';
import { TEAM_COLORS, getTeamBand } from '../js/logos.js';
import { SEIZE } from './sprites/lisse/gestes.mjs';

const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url));
const ecran = lire('js/sur-glace.js').toString('utf8').replace(/\r\n/g, '\n');
const planches = await lirePlanches(new Response(lire('data/glace-lisse.bin')));
const sans = nom => (SEIZE.test(nom) ? VUES16 : VUES).filter(v => !planches.has(`${nom}-${v}`));

/* ---------- 1. chaque pose a son image ---------- */
const debut = ecran.indexOf('\nfunction poseDe('), texte = ecran.slice(debut, ecran.indexOf('\n}\n', debut) + 3);
const POSES = {   // le geste, ses temps, l'image attendue
  repos: [[''], /^repos/], glisse: [[''], /^glisse/], patin: [[1, 2, 3, 4, 5, 6, 7, 8], /^(foulee|depart|mi)/], virage: [['D', 'G'].flatMap(c => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => c + k)), /^(virage|mi)/],
  freinage: [[1, 2, 3], /^frein[eG]/], charge: [[1, 2, 3], /^charge/], tir: [[1, 2, 3], /^poignet/], frappe: [[1, 2, 3], /^frappe/], passe: [[''], /^passe/], recoit: [[1, 2], /^recoit/],
  epaule: [[1, 2, 3], /^epaule/], echec: [[''], /^epaule/], tombe: [[1], /^(tombe|couche)/], chute: [[''], /^(tombe|couche)/], releve: [[''], /^(tombe|releve)/], leve: [[1], /^releve/],
  harpon: [[''], /^harpon/], protege: [[''], /^protege/], fete: [[''], /^fete/],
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
const poseDe = new Function('etat', 'BATON', 'ECHEC', ...Object.keys(table), `${texte}; return poseDe;`)(e, BATON, ECHEC, ...Object.values(table));
const coups = [], fautesDeCoup = [], hesite = [];
let lus = 0;
const vus = {}, manque = new Set(), contacts = [], sauts = [];
let ecrit = '', tirs = 0;
for (let k = 0; k < 60 * 240 && !e.match.fini; k++) {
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
    for (const [f, o] of coups) if ((s === f || s === o) && !s.auSol) { lus++; if (!(s === o ? /^encaisse0/ : /^epaule2|^encaisse0/).test(nom)) fautesDeCoup.push(nom); } else if (s === o) { lus++; if (!/^(tombe|couche|releve)/.test(nom)) fautesDeCoup.push(nom); }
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
{ const s = { x: 3, y: 4, cap: 1, av: 1.2, lat: 0.5 }, l = lame(s); exiger('la lame demandée est celle du moteur', /lame: lame\(s\)/.test(ecran) && Number.isFinite(l.x)); }
{ const t = TEMPS.frappe.reduce((a, b) => a + b, 0), p = TEMPS.poignet.reduce((a, b) => a + b, 0); exiger('le suivi du tir tient dans les 320 ms du geste', t < 320 && p < 320, `frappé ${t} ms, poignet ${p} ms, puis la dernière image`); }

/* ---------- 4. les teintes ---------- */
exiger('chaque matière a ses trois tons à elle, l\'encre et le reste après', Object.values(INDICES).flat().every((i, k, L) => i > (MATIERES.length + LOIN.length) * 3 && i < 128 && L.indexOf(i) === k), JSON.stringify(INDICES));
{
  const HORS = /^(pantalon|casque|gant|filet|sansEcusson|diagonale)$/, zones = t => Object.keys(t).filter(z => !HORS.test(z) && MATIERES.includes(z));
  const saisonDe = a => `${a}-${String((a + 1) % 100).padStart(2, '0')}`, CLAIR = '#f6f5f2';
  const club = (code, saison, blanc) => { const b = getTeamBand(code, saison), o = { bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe, code, saison }; return blanc ? { ...o, bg: '#f4f4f4', club: b.bg } : o; };
  /* La table : chaque ligne complète, et dans l'ordre des années. */
  const lignes = Object.entries(CHANDAILS).flatMap(([code, L]) => L.map((l, i) => ({ code, l, suite: !i || L[i - 1][0] < l[0] })));
  const boiteuses = lignes.filter(({ l, suite, code }) => !suite || [false, true].some(b => { const t = chandailDe(code, saisonDe(l[0]), b); return [...ZONES, 'pantalon', 'casque', 'gant', 'filet'].some(z => !/^#[0-9a-f]{6}$/.test(t[z])); }));
  exiger('la table des chandails est complète : chaque zone de chaque époque a sa couleur', lignes.length > 150 && !boiteuses.length, boiteuses.map(b => b.code + b.l[0]).join(' ') || `${Object.keys(CHANDAILS).length} clubs, ${lignes.length} époques`);
  /* La surface de chaque zone, vue par vue, en course et au repos. */
  const compte = Object.fromEntries(VUES.map(v => [v, {}]));
  for (const [nom, im] of planches) if (/^(foulee|virage|glisse0|repos)/.test(nom)) { const c = compte[nom.split('-')[1]]; if (!c) continue; for (let r = 0; r < im.v.length; r++) { const i = im.v[r] & 127; const q = Math.floor((i - 1) / 3), m = MATIERES[q] || LOIN[q - MATIERES.length]; if (i && m && i < INDICES.encre) { c[m] = (c[m] || 0) + im.n[r]; } } }
  const part = (t, v, oui) => { let a = 0, n = 0; for (const m of zones(t)) { const c = compte[v][m] || 0; n += c; if (oui(t[m])) a += c; } return a / n; };
  const invisibles = ZONES.filter(z => VUES.every(v => !compte[v][z]));
  exiger('chaque zone du chandail se voit quelque part sur les planches', !invisibles.length, invisibles.join(' '));
  /* Clair contre foncé, pour un club sans source : au foncé, la part de clair reste loin de celle du blanc. Un vrai chandail peut avoir de larges épaules blanches (Philadelphie) : lui se juge à l'affiche, plus bas. */
  const tenues = [...lignes.map(({ code, l }) => [code, saisonDe(l[0])]), ...Object.keys(TEAM_COLORS).filter(c => !chandailDe(c, '2025-26')).map(c => [c, '2025-26'])];
  const parts = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), o = { code: '???', saison: '2025-26', bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe }, f = tenueLisse(o), w = tenueLisse({ ...o, bg: '#f4f4f4', club: b.bg }), oui = c => loin(c, CLAIR) < 0.36; return VUES.map(v => ({ qui: code, v, f: part(f, v, oui), r: part(f, v, oui) / part(w, v, oui) })); }).sort((a, b) => b.r - a.r);
  exiger('sans source, au foncé, la part de clair reste sous la moitié de celle du blanc, dans les huit vues', parts.length === Object.keys(TEAM_COLORS).length * 8 && parts[0].r < 1 / 2, `au pire ${parts[0].qui} en ${parts[0].v} : ${Math.round(parts[0].f * 100)} % de clair, ${Math.round(parts[0].r * 100)} % de celui du blanc`);
  const BANDE = ['raie2', 'manche2', 'bas2'], etroite = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), t = tenueLisse({ code: '???', saison: '2025-26', bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe }); return VUES.map(v => { const n = zones(t).reduce((a, z) => a + (compte[v][z] || 0), 0); return { code, v, p: BANDE.reduce((a, z) => a + (compte[v][z] || 0), 0) / n }; }); }).sort((a, b) => a.p - b.p)[0];
  exiger('sans source, les bandes se voient dans les huit vues', etroite.p > 0.06, `au moins ${(etroite.p * 100).toFixed(1)} % de la tenue, ${etroite.code} en ${etroite.v}`);
  /* Deux clubs d'un même match, chaque saison : le chandail des locaux et celui des visiteurs ne se confondent jamais. */
  const colles = []; let matchs = 0;
  for (let a = 1970; a <= 2025; a++) { const an = saisonDe(a), codes = Object.keys(CHANDAILS).filter(c => chandailDe(c, an)); for (const A of codes) for (const B of codes) if (A !== B) { matchs++; const t = tenuesDuMatch({ A: club(A, an, true), B: club(B, an) }); if (loin(t.A.chandail, t.B.chandail) < 0.3) colles.push(`${A}-${B} ${an}`); } }
  exiger('deux clubs d\'un même match se distinguent, chaque saison depuis 1970', matchs > 10000 && !colles.length, colles.slice(0, 5).join(', ') || `${matchs} affiches`);
  /* Et vus de partout : la part des couleurs communes, dans la vue où les deux se ressemblent le plus. */
  const couleursVues = t => VUES.map(v => { const m = new Map(); let n = 0; for (const z of zones(t)) { const c = compte[v][z] || 0; n += c; m.set(t[z], (m.get(t[z]) || 0) + c); } return [...m].map(([c, q]) => [c, q / n]); });
  const gardees = new Map(), vues = (cle, t) => { cle += t.chandail + t.epaule + t.bras; if (!gardees.has(cle)) gardees.set(cle, couleursVues(t)); return gardees.get(cle); };
  let pire = [0, ''], proches = 0; const serrees = [];
  for (let a = 1970; a <= 2025; a++) { const an = saisonDe(a), codes = Object.keys(CHANDAILS).filter(c => chandailDe(c, an)); for (const A of codes) for (const B of codes) if (A !== B) {
    const t = tenuesDuMatch({ A: club(A, an, true), B: club(B, an) }), x = vues(A + an + 'clair', t.A), y = vues(B + an + 'fonce', t.B); let k = 0, ou = '';
    x.forEach((X, i) => { const reste = y[i].map(q => [...q]); let commun = 0; for (let [c, q] of X) for (const r of reste) if (loin(c, r[0]) < 0.2) { const p = Math.min(q, r[1]); commun += p; q -= p; r[1] -= p; } if (commun > k) { k = commun; ou = VUES[i]; } });
    if (k > 0.7) { proches++; serrees.push([k, `${A}|${B}|${an}|${ou}`]); } if (k > pire[0]) pire = [k, `${A} contre ${B} ${an}`];
  } }
  exiger('deux tenues d\'un match ne partagent pas leurs couleurs, dans aucune des huit vues', pire[0] < 0.85 && proches < matchs / 1000, `au pire ${Math.round(100 * pire[0])} % en commun, ${pire[1]} ; plus de 70 % : ${proches} affiches sur ${matchs}`);
  /* Ce qui n'est pas la couleur du chandail se voit d'au moins trois vues : un vrai chandail peut n'avoir presque rien devant (Atlanta, le Colorado en 2007). */
  const minces = tenues.flatMap(([code, an]) => [false, true].map(b => { const t = tenueLisse(club(code, an, b)); return { qui: `${code} ${an}${b ? ' blanc' : ''}`, p: VUES.map(v => part(t, v, c => loin(c, t.chandail) > 0.15)).sort((x, y) => y - x)[2] }; })).sort((x, y) => x.p - y.p), mince = minces[0];
  exiger('un vrai chandail : les bandes se voient d\'au moins trois des huit vues', mince.p > 0.06, `au moins ${(mince.p * 100).toFixed(1)} % de la tenue, ${mince.qui}`);
  /* Un club sans source garde la règle d'avant : deux masses de couleur nettes, la bande détachée de tout chandail. */
  const inconnu = (o, blanc) => tenueLisse({ code: '???', saison: '2025-26', ...o, ...(blanc ? { bg: '#f4f4f4', club: o.bg } : {}) });
  const ternes = Object.keys(TEAM_COLORS).flatMap(code => { const b = getTeamBand(code), o = { bg: b.bg, epaule: b.ink, casque: b.bg, pantalon: b.bg, seconde: b.stripe }; return [false, true].filter(w => { const t = inconnu(o, w); return loin(t.chandail, t.manche2) < 0.2 || [...ZONES, 'pantalon', 'casque', 'gant', 'filet'].some(z => !/^#[0-9a-f]{6}$/i.test(t[z])); }).map(w => code + (w ? ' blanc' : '')); });
  exiger('sans source, un club a deux masses de couleur nettes : le chandail et ses bandes', !ternes.length, ternes.join(' ') || `${Object.keys(TEAM_COLORS).length} clubs, en blanc et en couleur`);
  if (process.env.LISTE) {   // les vrais chandails qui rateraient les règles des clubs sans source : ce que JP tranche
    const t2 = lignes.map(({ code, l }) => { const an = saisonDe(l[0]), k = CHANDAILS[code].indexOf(l), fin = CHANDAILS[code][k + 1]; return { qui: `${code}|${an}|${fin ? 'à ' + saisonDe(fin[0] - 1) : 'et après'}`, f: tenueLisse(club(code, an)), w: tenueLisse(club(code, an, true)) }; }), clairs = c => loin(c, CLAIR) < 0.36;
    const pc = x => (100 * x).toFixed(1), dire = (nom, l) => l.forEach(x => console.log(`${nom}|${x}`));
    dire('AFFICHE', serrees.sort((a, b) => b[0] - a[0]).map(([k, q]) => `${q}|${pc(k)}`));
    dire('CLAIR', t2.map(({ qui, f, w }) => [qui, VUES.map(v => [part(f, v, clairs) / part(w, v, clairs), v, part(f, v, clairs)]).sort((a, b) => b[0] - a[0])]).filter(([, l]) => l[0][0] >= 0.5).sort((a, b) => b[1][0][0] - a[1][0][0]).map(([q, l]) => `${q}|${pc(l[0][0])}|${l[0][1]}|${pc(l[0][2])}|${l.filter(x => x[0] >= 0.5).length}`));
    const bande = (t, v) => part(t, v, c => loin(c, t.chandail) > 0.15);
    for (const [nom, cle] of [['foncé', 'f'], ['clair', 'w']]) {
      dire('BANDES', t2.map(x => [x.qui, VUES.map(v => [bande(x[cle], v), v]).sort((a, b) => a[0] - b[0])]).filter(([, l]) => l[0][0] <= 0.06).sort((a, b) => a[1][0][0] - b[1][0][0]).map(([q, l]) => `${q}|${nom}|${pc(l[0][0])}|${l[0][1]}|${l.filter(x => x[0] <= 0.06).length}|${pc(l[5][0])}`));
      dire('MASSES', t2.filter(x => loin(x[cle].chandail, x[cle].manche2) < 0.2).map(x => `${x.qui}|${nom}|${pc(loin(x[cle].chandail, x[cle].manche2))}`));
    }
  }
  const fautes = [['#001f5b', '#001f5b'], ['#000000', '#111111'], ['#ffffff', '#f4f4f4'], ['#c8102e', '#003087'], ['#fcb514', '#ffffff']].filter(([bg, epaule]) => { const o = { bg, epaule, casque: bg, pantalon: bg }, p = paletteLisse(o), c = m => '#' + [0, 1, 2].map(i => p[(1 + MATIERES.indexOf(m) * 3 + 1) * 4 + i].toString(16).padStart(2, '0')).join(''); return loin(c('chandail'), c('manche2')) < 0.15; });
  exiger('la bande se détache de tout chandail', !fautes.length, fautes.join(' | '));
}
{   // l'écusson : « pas squish le logo dans le milieu » (JP, 22 déc.)
  const avec = [...planches].filter(([, im]) => im.ecu), face = avec.filter(([n]) => /^(repos|glisse)\d-S$/.test(n)), long = (x, y) => Math.hypot(x, y);
  const larges = face.map(([n, { ecu }]) => { const [a, b, c, d] = placeEcusson(ecu, 1.5, false); return [n, long(a, b), long(c, d)]; });
  exiger('de face, un écusson fait trois de large pour deux de haut, et se voit', larges.length >= 4 && larges.every(([, l, h]) => Math.abs(l / h - 1.5) < 0.01 && l > 18), larges.map(([n, l, h]) => `${n} ${l.toFixed(0)}×${h.toFixed(0)}`).join(' '));
  const tors = [];
  for (const [n, { ecu }] of avec) for (const p of [0.6, 1, 1.5, 2.6]) for (const miroir of [false, true]) {
    const [a, b, c, d] = placeEcusson(ecu, p, miroir), [, , dx, dy, hx, hy] = ecu, l = long(a, b), h = long(c, d), plein = 2 * long(dx, dy);
    if (Math.abs(l / h - p) > 1e-6 || l > plein + 1e-6 || h > plein / 1.5 + 1e-6 || Math.abs(a * c + b * d) > 1e-6) tors.push(`${n} ${p}`);
    if (a * d - b * c < 0 === !miroir || c * hx + d * hy > 1e-6) tors.push(`${n} à l'envers`);   // en miroir, l'image entière se retourne ensuite
  }
  exiger('un écusson entre au complet, à ses proportions, jamais à l\'envers, droitier et gaucher', avec.length > 400 && !tors.length, tors.slice(0, 4).join(', ') || `${avec.length} images`);
}

/* ---------- 5. en Pixels, rien ne bouge ---------- */
exiger('Pixels d\'office, une affiche d\'avant aussi ; Lisse choisi reste choisi', choixDeLAffiche(null, []).lisse === false && choixDeLAffiche({ periode: 120 }, []).lisse === false && choixDeLAffiche({ lisse: true }, []).lisse === true);
exiger('le module ne se charge que par le réglage', !/^import .*glace-lisse/m.test(ecran) && ecran.split('./glace-lisse.js').length === 2 && /if \(!choix\.lisse\) return;/.test(ecran));
informer('le poids', `${Math.round(fs.statSync(new URL('../data/glace-lisse.bin', import.meta.url)).size / 1024)} Ko de planches, ${Math.round(lire('js/glace-lisse.js').length / 1024)} Ko de code, chargés seulement si Lisse est choisi`);
verdict('Sur glace : le dessin lisse');