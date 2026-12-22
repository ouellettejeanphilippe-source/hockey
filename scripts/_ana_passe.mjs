// node ana_passe.mjs a.json,b.json : les tableaux de la sonde des passes
import fs from 'node:fs';
const L = process.argv[2].split(',').flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const pc = (a, n) => (n ? `${Math.round(100 * a / n)} %` : '-'), f1 = x => (Math.round(x * 10) / 10).toFixed(1), med = l => { const s = l.slice().sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const groupes = [['toi (le pouce)', p => p.humain], ['tes coéquipiers IA', p => p.eq === 'A' && !p.humain], ["l'IA d'en face", p => p.eq === 'B']];
console.log(`${L.length} passes`);
console.log('\n1a. OÙ ELLE ARRIVE (les passes reçues par le receveur visé ; dans son repère au dernier pas avant la prise)');
console.log('qui | direction | n | reçue | derrière son corps | entre corps et palette | devant la palette | côté palette | dist. à la lame (méd.) | vitesse du receveur : au départ → à la prise (min en vol)');
for (const [nom, f] of groupes) for (const dir of ['avant', 'laterale', 'arriere']) {
  const G = L.filter(p => f(p) && p.vers && p.dir === dir), R = G.filter(p => p.issue === 'reçue' && p.dernier);
  if (!G.length) continue;
  const d = R.map(p => p.dernier);
  console.log([nom, dir, G.length, pc(R.length, G.length), pc(d.filter(x => x.av < 0).length, d.length), pc(d.filter(x => x.av >= 0 && x.av < 0.8).length, d.length), pc(d.filter(x => x.av >= 0.8).length, d.length),
    pc(d.filter(x => x.lat > 0).length, d.length), f1(med(d.map(x => x.dl))), `${f1(med(R.map(p => p.vRec0)))} → ${f1(med(R.map(p => p.vPrise)))} (${f1(med(R.map(p => p.vMin)))})`].join(' | '));
}
console.log('\n   le receveur pendant le vol : va-t-il vers elle ? (cos, 1 = droit sur elle ; au point le plus proche) ; la rondelle par rapport à sa course (m, < 0 : derrière)');
for (const [nom, f] of groupes) for (const dir of ['avant', 'laterale', 'arriere']) {
  const R = L.filter(p => f(p) && p.vers && p.dir === dir && p.proche);
  if (!R.length) continue;
  console.log(`${nom} | ${dir} | vers elle ${f1(med(R.map(p => p.proche.versElle)))} | derrière sa course au plus proche ${pc(R.filter(p => p.proche.avCourse < 0).length, R.length)} | au plus proche, du corps ${f1(med(R.map(p => p.proche.dc)))} m`);
}
console.log('\n1b. CE QU\'ELLE DEVIENT, PAR ZONE (de → vers ; « entrée » : de la neutre vers un receveur à moins de 4 m de leur bleue ou dedans)');
const cause = p => p.issue === 'reçue' || p.issue === 'reçue (un autre)' ? 'réussie' : p.issue === 'coupée' ? (p.depasse ? (p.depasse.avCourse < 0 ? 'ratée dans le dos, puis prise par eux' : 'ratée devant, puis prise par eux') : p.morte ? `${p.morte}, puis prise par eux` : 'coupée') : p.issue === 'libre, 4 s' ? (p.depasse ? (p.depasse.avCourse < 0 ? 'ratée dans le dos' : 'ratée devant') : 'libre') : p.issue;
const zone = p => (p.zDe === 'neutre' && p.uVers != null && p.uVers > 3.5 ? 'entrée de zone' : `${p.zDe} → ${p.zVers}`);
for (const [nom, f] of groupes) {
  const G = L.filter(f), Z = {};
  for (const p of G) (Z[zone(p)] ||= []).push(p);
  for (const [z, l] of Object.entries(Z).sort((a, b) => b[1].length - a[1].length)) {
    if (l.length < 15) continue;
    const c = {}; for (const p of l) c[cause(p)] = (c[cause(p)] || 0) + 1;
    const arr = l.filter(p => p.vRec0 < 2).length;
    console.log(`${nom} | ${z} | ${l.length} | réussies ${pc(c['réussie'] || 0, l.length)} | ${Object.entries(c).filter(([k]) => k !== 'réussie').sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${pc(n, l.length)}`).join(', ')} | receveur arrêté (< 2 m/s) au départ ${pc(arr, l.length)} | longueur ${f1(med(l.map(p => p.d0)))} m`);
  }
}
console.log('\n   les entrées de zone : la vitesse du receveur au départ, sa place (m de leur bleue, + dedans), réussite selon');
for (const [nom, f] of groupes) {
  const l = L.filter(p => f(p) && zone(p) === 'entrée de zone'); if (!l.length) continue;
  const bas = l.filter(p => p.vRec0 < 4), haut = l.filter(p => p.vRec0 >= 4);
  const ok = q => q.filter(p => cause(p) === 'réussie').length;
  console.log(`${nom} | ${l.length} | vitesse méd. ${f1(med(l.map(p => p.vRec0)))} m/s | place méd. ${f1(med(l.map(p => p.uVers - 7.5)))} m | réussies, receveur < 4 m/s : ${pc(ok(bas), bas.length)} (${bas.length}) ; ≥ 4 m/s : ${pc(ok(haut), haut.length)} (${haut.length})`);
}
