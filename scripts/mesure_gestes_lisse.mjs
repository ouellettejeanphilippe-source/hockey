/*
 * CE QUI PARAÎT DU DESSIN LISSE DANS UN MATCH (22 déc. 2026 ; JP : « ça manque de frames différentes »). Une mesure, pas un juge :
 * des matchs des clones, le vrai moteur et le vrai `poseDe`, soixante images par seconde. Pour chaque geste : les images
 * dessinées, celles qui paraissent, sa part du temps, combien de fois, et combien de temps une image reste à l'écran.
 *
 *   node scripts/mesure_gestes_lisse.mjs [matchs=4] [secondes=240]
 */
import fs from 'node:fs';
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, BATON, ECHEC } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { lirePlanches, imageLisse } from '../js/glace-lisse.js';
const [matchs = 4, secondes = 240] = process.argv.slice(2).map(Number);
const lire = f => fs.readFileSync(new URL(`../${f}`, import.meta.url));
const ecran = lire('js/sur-glace.js').toString('utf8').replace(/\r\n/g, '\n'), planches = await lirePlanches(new Response(lire('data/glace-lisse.bin')));
const debut = ecran.indexOf('\nfunction poseDe('), texte = ecran.slice(debut, ecran.indexOf('\n}\n', debut) + 3);
const nombre = nom => Number(new RegExp(`(?:const |[ ,])${nom} = ([\\d.]+)`).exec(ecran)?.[1]);
const objet = nom => new Function(`return (${new RegExp(`const ${nom} = (\\{[\\s\\S]*?\\});?(?:   //|\\n)`).exec(ecran)[1]})`)();
const table = { CHUTE_TEMPS: objet('CHUTE_TEMPS'), RECEPTION: objet('RECEPTION'), PENCHE: objet('PENCHE'), TEMPS_TIR: new Function(`return (${/const TEMPS_TIR = (\{[\s\S]*?\n\});/.exec(ecran)[1]})`)(), VIRAGE_PENCHE: nombre('VIRAGE_PENCHE'), VIRAGE_VITESSE: nombre('VIRAGE_VITESSE'), FOULEES: nombre('FOULEES'), TIR_FRAPPE: nombre('TIR_FRAPPE') };
const club = (tag, k0) => ({ nom: tag, tag, annee: 1987, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 9 + i, tir: 14, jeu: 11, robustesse: 13, main: (l + i) % 2 ? 'G' : 'D' }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 15, poidsLb: 215, main: i ? 'G' : 'D' }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const famille = n => n.replace(/\d+$/, ''), G = {}, geste = f => (G[f] ||= { vues: new Set(), images: 0, fois: 0, tenues: [], entier: [] });
let total = 0, paires = 0, pareilles = 0, tours = 0, virevues = 0;
for (let m = 0; m < matchs; m++) {
  const e = nouveauMatch({ graine: `gestes-${m}`, A: club('AAA', 100), B: club('BBB', 200), periode: Math.round(secondes / 3), humain: null, ia: decisionIA });
  const poseDe = new Function('etat', 'BATON', 'ECHEC', ...Object.keys(table), `${texte}; return poseDe;`)(e, BATON, ECHEC, ...Object.values(table)), suivi = new Map();
  for (let k = 0; k < 60 * secondes * 1.5 && !e.match.fini; k++) {
    const now = 1000 + k * 1000 / 60;
    for (const v of avancer(e, {}, 1 / 60)) {
      const s = v.qui && e.patineurs.find(p => p.id === v.qui); if (!s) continue;
      const a = s.anim || (s.anim = {});
      if (v.type === 'tir') { a.tir = now; a.frappe = (a.armee || 0) > table.TIR_FRAPPE * BATON.charge && now - (a.armeeA || 0) < 200; a.armee = 0; }
      else if (v.type === 'passe') a.passe = now; else if (v.type === 'prise' && v.passe) a.recu = now;
      else if (v.type === 'echec' && (v.fort || v.voulue)) { a.contact = now; const o = e.patineurs.find(p => p.id === v.sur); if (o) (o.anim || (o.anim = {})).encaisse = now; }
    }
    const la = [];
    for (const s of e.patineurs) {
      if (!s.surGlace) { suivi.delete(s.id); continue; }
      const nom = imageLisse(s, poseDe(s, now), now, BATON.charge).nom, f = famille(nom), g = geste(f); let q = suivi.get(s.id);
      total++; g.images++; g.vues.add(nom);
      if (!q || q.nom !== nom) { if (q) geste(famille(q.nom)).tenues.push(now - q.t); q = { ...q, nom, t: now }; }
      if (q.f !== f) { if (q.f) geste(q.f).entier.push(now - q.tf); g.fois++; q.f = f; q.tf = now; }
      const d = Math.round(s.cap / (Math.PI / 4)); if (q.d !== undefined && q.d !== d) virevues++; q.d = d; tours++;
      suivi.set(s.id, q); la.push([f, nom, s.equipe]);
    }
    for (let i = 0; i < la.length; i++) for (let j = 0; j < i; j++) if (la[i][0] === 'foulee' && la[j][0] === 'foulee') { paires++; if (la[i][1] === la[j][1]) pareilles++; }
  }
}
const q = (a, x) => { if (!a.length) return '–'; a = [...a].sort((u, v) => u - v); return Math.round(a[Math.floor((a.length - 1) * x)]); }, dites = {};
for (const n of planches.keys()) if (n.endsWith('-E')) (dites[famille(n.slice(0, -2))] ||= []).push(n);
console.log('| Geste | Images dessinées | Vues en match | Part du temps | Fois par minute de patineur | Une image reste (médiane, 9 sur 10) | Le geste dure (médiane, 9 sur 10) |\n|---|---|---|---|---|---|---|');
for (const [f, l] of Object.entries(dites).sort((a, b) => (G[b[0]]?.images || 0) - (G[a[0]]?.images || 0))) { const g = G[f] || geste(f); console.log(`| ${f} | ${l.length} | ${g.vues.size} | ${(100 * g.images / total).toFixed(1)} % | ${(g.fois / (total / 3600)).toFixed(2)} | ${q(g.tenues, 0.5)} · ${q(g.tenues, 0.9)} ms | ${q(g.entier, 0.5)} · ${q(g.entier, 0.9)} ms |`); }
console.log(`\nDeux patineurs en foulée au même instant montrent la même image ${(100 * pareilles / paires).toFixed(1)} % du temps (au hasard, vingt-quatre images : 4,2 %).`);
console.log(`Un patineur change de vue (huit) ${(virevues / (tours / 60)).toFixed(2)} fois par seconde.`);
