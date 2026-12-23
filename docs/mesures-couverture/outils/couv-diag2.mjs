// diagnostic : où est chaque défenseur par rapport à son homme, et d'où viennent les buts
import { pathToFileURL } from 'node:url';
const d = process.argv[2], N = +(process.argv[3] || 8);
const P = await import(pathToFileURL(d + '/js/physique.js')), { decisionIA } = await import(pathToFileURL(d + '/js/glace-ia.js'));
const { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE } = P, hyp = Math.hypot;
function club(tag, k0) {
  const p = (o, poste) => parametresDuPatineur(o);
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: tag + poste + l, poste, ligne: l, p: p({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
    ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: tag + 'D' + l + i, poste: 'D', ligne: l, p: p({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
  ], gardien: { nom: tag + 'G', p: parametresDuGardien({ arrets: 12 }) } };
}
const c = {}; const add = (k, v = 1) => { (c[k] ||= [0, 0]); c[k][0] += v; c[k][1]++; };
const buts = []; const fins={}; let suite=[]; let trace=0;
for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `couverture-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  let tir = null;
  for (let pas = 0; !e.match.fini && pas < 54000; pas++) {
    const ev = avancer(e, {}, 1 / 60);
    for (const v of ev) {
      if(v.type==='tir') suite=[]; suite.push(v.type+(v.uneTemps?'1T':'')+(v.qui?(e.patineurs.find(p=>p.id===v.qui)||{equipe:'g'}).equipe:''));
      if(v.type==='but'){ const eq=v.equipe; const k=suite.map(x=>x.endsWith(eq)?x.slice(0,-1)+'+':/[AB]$/.test(x)?x.slice(0,-1)+'-':x).slice(0,7).join(' '); fins[k]=(fins[k]||0)+1; }
      const s = v.qui && e.patineurs.find(p => p.id === v.qui);
      if (v.type === 'tir' && s) {
        const a = e.equipes[s.equipe].attaque, D = surGlace(e, s.equipe === 'A' ? 'B' : 'A'), O = surGlace(e, s.equipe);
        const L = hyp(a * LIGNE_BUT - s.x, s.y), pres = Math.min(...D.map(o => hyp(o.x - s.x, o.y - s.y))), entre = D.filter(o => o.x * a > s.x * a && hyp(o.x - a * LIGNE_BUT, o.y) < L).length;
        tir = { ecran: !!v.ecran, L, pres, entre, forces: `${O.length}c${D.length}` };
        if (!v.fond) { add('tir: écran', v.ecran ? 1 : 0); add('tir: distance', L); add('tir: défenseur le plus près', pres); add('tir: défenseurs entre', entre); add('tir: personne entre', entre ? 0 : 1); }
      }
      if (v.type === 'but' && tir) buts.push(tir);
    }
    if (pas % 15 || e.arret || e.mej || !e.enJeu || !e.rondelle.porteur) continue;
    const p = e.patineurs.find(q => q.id === e.rondelle.porteur), a = e.equipes[p.equipe].attaque;
    const D = surGlace(e, p.equipe === 'A' ? 'B' : 'A'), O = surGlace(e, p.equipe);
    if (D.length !== 5 || O.length !== 5 || p.x * a < BLEUE) continue;
    if (process.env.TRACE && g===0 && ++trace<40) { const r=x=>x.toFixed(1); console.log('t',r(e.t),'P',p.nom,r(p.x*a),r(p.y*a),'cote',r(a)); for(const s of D){const h=e.patineurs.find(o=>o.id===(s.memo||{}).homme); console.log('  ',s.nom,s.memo.role,'en',r(s.x*a),r(s.y*a),'v',r(s.vx*a),r(s.vy*a),'e',s.entree?JSON.stringify(s.entree):'','homme',h?h.nom+' '+r(h.x*a)+' '+r(h.y*a)+' v '+r(h.vx*a)+' '+r(h.vy*a):'-', s.memo.chasseT>e.t-0.2?'CHASSE':'');} }
    const L0 = hyp(a * LIGNE_BUT - p.x, p.y);
    add('porteur: le plus près', Math.min(...D.map(o => hyp(o.x - p.x, o.y - p.y))));
    add('porteur: personne entre', D.some(o => hyp(o.x - a * LIGNE_BUT, o.y) < L0) ? 0 : 1);
    for (const s of D) {
      const h = s.memo && s.memo.homme && O.find(o => o.id === s.memo.homme);
      add('défenseur avec un homme', h ? 1 : 0); if (!h) continue;
      const dd = hyp(h.x - s.x, h.y - s.y), Lh = hyp(a * LIGNE_BUT - h.x, h.y), k = Lh < 12 ? 'près du filet' : 'loin';
      add(`son homme (${k}) à, m`, dd); add(`(${k}) du bon côté`, hyp(a * LIGNE_BUT - s.x, s.y) < Lh ? 1 : 0); add(`(${k}) à 3 m`, dd < 3 ? 1 : 0); add('vitesse de l\'homme', hyp(h.vx, h.vy));
    }
  }
}
for (const k in c) console.log(k.padEnd(34), (c[k][0] / c[k][1]).toFixed(2), `(${c[k][1]})`);
const m = f => (buts.reduce((s, b) => s + f(b), 0) / buts.length).toFixed(2);
console.log(`buts ${(buts.length / N / 2).toFixed(2)} par club · distance ${m(b => b.L)} · plus près ${m(b => b.pres)} · personne entre ${m(b => +!b.entre)} · écran ${m(b => +b.ecran)} · inégal ${m(b => +(b.forces !== '5c5'))}`);

console.log(Object.entries(fins).sort((a,b)=>b[1]-a[1]).slice(0,22).map(x=>x[1]+'  '+x[0]).join('\n'));
