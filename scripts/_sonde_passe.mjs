// node sonde_passe.mjs <racine> : chaque passe vers un coéquipier, où elle arrive par rapport au receveur, et ce qu'elle devient.
// HUMAIN=fonceur|patient, N matchs (DEBUT), SORTIE=f.json
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const ROOT = process.argv[2], N = +(process.env.N || 20), D0 = +(process.env.DEBUT || 0), HUMAIN = process.env.HUMAIN || 'fonceur';
const imp = p => import(pathToFileURL(ROOT + '/' + p).href);
const { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE, lame } = await imp('js/physique.js');
const { decisionIA } = await imp('js/glace-ia.js');
const { joueurHumain } = await imp('scripts/lib/joueur_glace.mjs');
const { recoitUnePasse } = await imp('js/physique.js');
// POUCE=fige : pendant le vol de ta passe, le pouce reste où il était (un vrai pouce ne va pas chercher la rondelle)
const FIGE = process.env.POUCE === 'fige';
const hyp = Math.hypot, PAS = 1 / 120;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });
const zoneDe = u => (u > 7.5 ? 'off' : u < -7.5 ? 'def' : 'neutre');
const L = [];
for (let g = D0; g < D0 + N; g++) {
  const e = nouveauMatch({ graine: `arcade-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: 'A', ia: decisionIA });
  const robot0 = joueurHumain(`humain-${g}`, HUMAIN); let pouce = null;
  const robot = (e, eq) => { const x = robot0(e, eq); if (!FIGE) return x; const ctl = e.controles[eq], s = e.patineurs.find(p => p.id === ctl); const q = x[ctl]; if (!q) return x; if (s && recoitUnePasse(e, s) && pouce) return { [ctl]: { ...q, x: pouce.x, y: pouce.y } }; if (e.rondelle.porteur === ctl) pouce = { x: q.x, y: q.y }; return x; };
  const qui = id => e.patineurs.find(p => p.id === id);
  let cur = null, k = 0;
  const fin = (issue, extra = {}) => { if (cur) { L.push({ ...cur, issue, ...extra }); cur = null; } };
  while (!e.match.fini && k++ < 120 * 60 * 25) {
    const ctlAvant = e.controles.A;
    const ev = avancer(e, robot(e, 'A'), PAS);
    const R = e.rondelle;
    for (const v of ev) {
      if (v.type === 'passe') {
        fin('remplacee');
        const s = qui(v.qui); if (!s || v.laissee) continue;
        const a = e.equipes[s.equipe].attaque, m = v.vers ? qui(v.vers) : null;
        const ang = Math.atan2(R.vy, R.vx), versAv = Math.cos(ang) * a;   // la direction de la passe : vers leur filet, de côté, vers le nôtre
        const dir = versAv > 0.5 ? 'avant' : versAv < -0.5 ? 'arriere' : 'laterale';
        cur = { eq: s.equipe, humain: s.equipe === 'A' && ctlAvant === s.id, de: s.id, vers: m && m.id, dir, zDe: zoneDe(s.x * a), zVers: m ? zoneDe(m.x * a) : null,
          uDe: s.x * a, uVers: m ? m.x * a : null, v0: hyp(R.vx, R.vy), vRec0: m ? hyp(m.vx, m.vy) : 0, d0: m ? hyp(m.x - s.x, m.y - s.y) : 0,
          soulevee: !!v.soulevee, t0: e.t, vMin: m ? hyp(m.vx, m.vy) : 0, passe: false, proche: null };
        if (!m) fin('aucune cible');
        continue;
      }
      if (!cur) continue;
      if (v.type === 'horsjeu' || v.type === 'horsjeuDiffere') { fin('hors-jeu'); continue; }
      if (v.type === 'degagement') { fin('trop longue (dégagement)'); continue; }
      if (['but', 'gel', 'vitre', 'punition', 'periode', 'fin', 'butRefuse', 'arret'].includes(v.type)) { fin('arrêt'); continue; }
      if (v.type === 'sautille' && v.qui === cur.vers) { cur.sautille = true; }
    }
    if (!cur) continue;
    const m = qui(cur.vers);
    if (m) cur.vMin = Math.min(cur.vMin, hyp(m.vx, m.vy));
    // le point le plus proche : la rondelle par rapport au receveur, dans son repère (son cap ; le côté de sa palette, sa main)
    if (m && !R.porteur) {
      const lm = lame(m), dl = hyp(R.x - lm.x, R.y - lm.y), dc = hyp(R.x - m.x, R.y - m.y);
      {
        const c = Math.cos(m.cap), n = Math.sin(m.cap), dx = R.x - m.x, dy = R.y - m.y, main = m.p.main || -1;
        const vm = hyp(m.vx, m.vy), cv = vm > 0.5 ? m.vx / vm : c, nv = vm > 0.5 ? m.vy / vm : n;
        const snap = { dc, dl, av: dx * c + dy * n, lat: (-dx * n + dy * c) * main, avCourse: dx * cv + dy * nv, vRec: vm,
          // le receveur va-t-il vers la rondelle (sa vitesse contre elle) ?
          versElle: vm > 0.5 ? (m.vx * (R.x - m.x) + m.vy * (R.y - m.y)) / (vm * (dc || 1)) : 0 };
        cur.dernier = snap; if (!cur.proche || dc < cur.proche.dc) cur.proche = snap;
      }
    }
    if (R.porteur) {
      const p = qui(R.porteur), a = e.equipes[cur.eq].attaque;
      const ok = p.equipe === cur.eq;
      const rec = p.id === cur.vers;
      const x = { prisPar: rec ? 'receveur' : ok ? 'coéquipier' : 'adversaire', vPrise: hyp(p.vx, p.vy), uPrise: p.x * a, tPrise: e.t - cur.t0 };
      fin(rec ? 'reçue' : ok ? 'reçue (un autre)' : 'coupée', x);
      continue;
    }
    if (!R.passeVers || R.passeVers !== cur.vers) {
      // plus une passe : morte (sous `PASSE.vive`), sautée de la lame, harponnée ; on attend qui la prend, mais on garde la cause
      if (!cur.morte) cur.morte = cur.sautille ? 'sautille' : 'morte';
    }
    if (m && !cur.depasse && hyp(R.vx, R.vy) > 1 && (m.x - R.x) * R.vx + (m.y - R.y) * R.vy <= 0) cur.depasse = { ...cur.proche };
    if (e.t - cur.t0 > 4) fin('libre, 4 s');
  }
  fin('fin');
}
if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(L));
else console.log(L.length);
