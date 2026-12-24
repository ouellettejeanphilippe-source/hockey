/*
 * SUR GLACE · CHACUN SON HOMME, MESURÉ (JP, 23 déc. 2026 : *la défensive, tout le monde chase la puck au lieu de spread entre
 * les joueurs […] ceux en attaque tentent de se démarquer et la cote off et def influence si ça réussit*). Des matchs de
 * 3 × 2 min, les clubs égaux de check_formation ; tout se lit à forces égales, un adversaire en possession de la rondelle :
 *
 *   l'amas          la part du temps où 2, puis 3 défenseurs ou plus sont à 4 m de la rondelle, par zone ;
 *   les oubliés     la part des adversaires sans la rondelle que personne ne garde : aucun défenseur à 3 m d'eux, du côté
 *                   de notre filet ; et l'homme dangereux (à 12 m de notre filet) laissé seul ;
 *   les démarqués   la part des attaquants dans leur zone, personne à 2,5 m, la ligne de passe libre à 1,3 m ;
 *   les passes      de la zone offensive, selon leur sort (reçue, coupée du bâton, coupée du corps, manquée, hors-jeu), la ligne
 *                   ouverte ou « à travers » (un adversaire à 1,3 m d'elle au départ) ; celles du joueur simulé à part ;
 *   les demi-tours  par joueur sans rondelle et par minute : la course tourne de plus de 100° en un quart de seconde.
 *
 *   node scripts/mesure_couverture.mjs                     (COUV_MATCHS, 24 par défaut ; l'IA contre l'IA)
 *   HUMAIN=patient node scripts/mesure_couverture.mjs      (le joueur simulé tient le club A : ses passes chez eux)
 *   COTE=defense node scripts/mesure_couverture.mjs        (le club A à 20, le club B à 4, le reste à 10 ; ou COTE=jeu)
 *
 * POSTE=F ou D : la cote chez les avants ou les défenseurs seulement ; VALS=18,10 : un two-way contre un joueur moyen.
 * COUV_GRAINE change le jeu de graines. Rien n'est jugé ici : le juge est check_couverture.
 */
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';

const hyp = Math.hypot, DT = 1 / 60;

/** Deux clubs égaux ; avec `cote`, tout à 10 sauf elle : 20 chez A, 4 chez B. */
function club(tag, k0, cote, val, qui) {
  const p = (o, poste) => parametresDuPatineur(cote && qui && (qui === 'D') !== (poste === 'D') ? { poidsLb: poste === 'D' ? 210 : null } : cote ? { [cote]: val, poidsLb: poste === 'D' ? 210 : null } : o);
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: p({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }, poste) }))),
    ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: p({ cote: 9, robustesse: 14, poidsLb: 210 }, 'D') }))),
  ], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } };
}
const libre = (p, m, adv) => adv.every(o => { const dx = m.x - p.x, dy = m.y - p.y, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((o.x - p.x) * dx + (o.y - p.y) * dy) / L2)); return hyp(o.x - p.x - k * dx, o.y - p.y - k * dy) > 1.3; });

/** Joue `n` matchs et rend les comptes de chaque club ; `ia` se remplace pour comparer deux versions. */
export function mesurer({ n = 24, graine = 'couverture', cote = null, qui: postes = null, vals = [20, 4], humain = null, ia = decisionIA } = {}) {
  const sorts = () => ({ ouverte: {}, travers: {} });
  const zone = () => ({ n: 0, deux: 0, trois: 0, adv: 0, seuls: 0 });
  // les comptes de la défense vont au club qui défend ; ceux de l'attaque, à celui qui attaque
  const par = () => ({ zones: { chez: zone(), neutre: zone(), leur: zone() }, danger: 0, dangerSeul: 0, dedans: 0, dedansSeul: 0, off: 0, demarques: 0, passes: sorts(), moi: sorts(), buts: 0, tirs: 0, enclave: 0, demi: 0, patine: 0, coupees: 0, harpons: 0, voles: 0, gardes: 0, punitions: 0 });
  const S = { A: par(), B: par(), n, jeu: 0 };
  for (let g = 0; g < n; g++) {
    const e = nouveauMatch({ graine: `${graine}-${g}`, A: club('AAA', 100, cote, vals[0], postes), B: club('BBB', 200, cote, vals[1], postes), periode: 120, humain: humain ? 'A' : null, ia });
    const robot = humain ? joueurHumain(`${graine}-h-${g}`, humain) : null;
    let vol = null, vole = null; const cap = {}, repos = {};
    const finir = sort => { if (!vol) return; for (const c of vol.moi ? [S[vol.eq].passes, S[vol.eq].moi] : [S[vol.eq].passes]) c[vol.ligne][sort] = (c[vol.ligne][sort] || 0) + 1; vol = null; };
    for (let pas = 0; !e.match.fini && pas < 60 * 60 * 15; pas++) {
      const tenu = humain ? e.controles.A : null, enVol = !!e.rondelle.passeVers, porteurAvant = e.rondelle.porteur, passeurAvant = e.rondelle.passeDe;
      const ev = avancer(e, robot ? robot(e, 'A') : {}, DT), R = e.rondelle;
      const qui = id => e.patineurs.find(p => p.id === id);
      for (const v of ev) {
        const s = v.qui ? qui(v.qui) : null, eq = s && s.equipe, a = eq && e.equipes[eq].attaque;
        // les harpons : celui qui vole la rondelle, et qui la tient ensuite (dans les 3 s)
        if ((v.type === 'harpon' && !v.gardien && (!v.main || v.ok)) || (v.type === 'leve' && v.ok)) { if (eq && porteurAvant && qui(porteurAvant).equipe !== eq) { S[eq].voles++; vole = { eq, t: e.t }; } }
        if (v.type === 'punition' && eq) S[eq].punitions++;
        if (v.type === 'prise' && eq && enVol && passeurAvant && qui(passeurAvant) && qui(passeurAvant).equipe !== eq) S[eq].coupees++;
        if (v.type === 'but' && v.equipe) S[v.equipe].buts++;
        if (v.type === 'passe' && s) {
          finir('manquee');
          const m = v.vers && qui(v.vers);
          if (m && s.x * a > BLEUE) vol = { eq, moi: s.id === tenu, ligne: libre(s, m, surGlace(e, eq === 'A' ? 'B' : 'A')) ? 'ouverte' : 'travers' };
        } else if (v.type === 'prise' && vol) finir(eq === vol.eq ? 'recue' : enVol ? 'baton' : vol.corps ? 'corps' : 'manquee');
        if (v.type === 'horsjeu') finir('horsjeu');
        if (v.type === 'tir' && !v.fond && s) { S[eq].tirs++; if (hyp(a * LIGNE_BUT - s.x, s.y) < 9 && Math.abs(s.y) < 4.5) S[eq].enclave++; }
        if (['but', 'gel', 'degagement', 'vitre', 'punition', 'periode', 'fin', 'butRefuse', 'arret'].includes(v.type)) finir('manquee');
      }
      // le corps d'un adversaire l'a déviée : elle n'est plus une passe, personne ne l'a prise, il l'a touchée en dernier
      if (vol && enVol && !R.passeVers && !R.porteur && R.dernier && R.dernier.equipe !== vol.eq) vol.corps = true;
      if (vole && (e.arret || e.t - vole.t > 3)) vole = null;
      if (vole && R.porteur) { if (qui(R.porteur).equipe === vole.eq) S[vole.eq].gardes++; vole = null; }
      for (const s of e.patineurs) { if (s.surGlace && s.harponRepos > (repos[s.id] || 0) + 0.2) S[s.equipe].harpons++; repos[s.id] = s.harponRepos; }
      if (e.arret || e.mej || !e.enJeu || e.match.ronde) continue;
      S.jeu += DT;
      if (pas % 15) continue;
      const P = R.porteur ? qui(R.porteur) : null;
      for (const s of e.patineurs) {
        if (!s.surGlace || s === P || s.id === (humain && e.controles.A)) { delete cap[s.id]; continue; }
        const v = hyp(s.vx, s.vy), c = v > 1.2 ? Math.atan2(s.vy, s.vx) : null, av = cap[s.id];
        S[s.equipe].patine += 15 * DT;
        if (c !== null && av != null && Math.abs(Math.atan2(Math.sin(c - av), Math.cos(c - av))) > 1.75) S[s.equipe].demi++;
        if (c !== null) cap[s.id] = c;
      }
      const att = P ? P.equipe : null; if (!att) continue;
      const def = att === 'A' ? 'B' : 'A', D = surGlace(e, def), O = surGlace(e, att), a = e.equipes[att].attaque;
      if (D.length !== 5 || O.length !== 5) continue;
      const ur = R.x * a, Z = S[def].zones[ur > BLEUE ? 'chez' : ur < -BLEUE ? 'leur' : 'neutre'];
      const pres = D.filter(d => hyp(d.x - R.x, d.y - R.y) < 4).length;
      Z.n++; if (pres >= 2) Z.deux++; if (pres >= 3) Z.trois++;
      const bx = a * LIGNE_BUT;
      for (const o of O) {
        if (o === P) continue;
        const L = hyp(bx - o.x, o.y) || 1, nx = (bx - o.x) / L, ny = -o.y / L;
        const garde = D.some(d => hyp(d.x - o.x, d.y - o.y) < 3 && (d.x - o.x) * nx + (d.y - o.y) * ny > -0.3);
        Z.adv++; if (!garde) Z.seuls++;
        if (ur > BLEUE && o.x * a > BLEUE) { S[def].dedans++; if (!garde) S[def].dedansSeul++; }
        if (L < 12 && ur > BLEUE) { S[def].danger++; if (!garde) S[def].dangerSeul++; }
        if (ur > BLEUE && o.x * a > BLEUE) { S[att].off++; if (D.every(d => hyp(d.x - o.x, d.y - o.y) > 2.5) && libre(P, o, D)) S[att].demarques++; }
      }
    }
  }
  return S;
}

const SORTS = ['recue', 'baton', 'corps', 'manquee', 'horsjeu'];
const pc = (x, n) => `${(100 * x / Math.max(1, n)).toFixed(1).replace('.', ',')} %`;
export function dire(S, clubs = [['les deux clubs', ['A', 'B']]]) {
  for (const [mot, eqs] of clubs) {
    const t = f => eqs.reduce((s, q) => s + f(S[q]), 0), par = x => (x / S.n / eqs.length).toFixed(2).replace('.', ',');
    console.log(`\n${mot} · ${S.n} matchs`);
    for (const [z, nom] of [['chez', 'dans sa zone'], ['neutre', 'zone neutre'], ['leur', 'dans leur zone']]) {
      const n = t(c => c.zones[z].n), adv = t(c => c.zones[z].adv);
      console.log(`  ${nom.padEnd(15)} 2+ à 4 m ${pc(t(c => c.zones[z].deux), n)} · 3+ ${pc(t(c => c.zones[z].trois), n)} · adversaires oubliés ${pc(t(c => c.zones[z].seuls), adv)}`);
    }
    console.log(`  l'homme à 12 m de son filet, laissé seul ${pc(t(c => c.dangerSeul), t(c => c.danger))} · n'importe où dans sa zone ${pc(t(c => c.dedansSeul), t(c => c.dedans))}`);
    console.log(`  en attaque      démarqués ${pc(t(c => c.demarques), t(c => c.off))}`);
    for (const [cle, qui] of [['passes', 'passes chez eux'], ['moi', '… du joueur simulé']]) for (const l of ['ouverte', 'travers']) {
      const de = s => t(c => c[cle][l][s] || 0), n = SORTS.reduce((x, s) => x + de(s), 0);
      if (n) console.log(`  ${qui}, ${l === 'travers' ? 'à travers' : 'ligne ouverte'} : ${par(n)} par match · reçues ${pc(de('recue'), n)} · bâton ${pc(de('baton'), n)} · corps ${pc(de('corps'), n)} · manquées ${pc(de('manquee'), n)} · hors-jeu ${pc(de('horsjeu'), n)}`);
    }
    console.log(`  du bâton        passes coupées ${par(t(c => c.coupees))} par match · harpons ${par(t(c => c.harpons))}, volées ${par(t(c => c.voles))}, gardées ${pc(t(c => c.gardes), t(c => c.voles))} · punitions ${par(t(c => c.punitions))}`);
    console.log(`  buts ${par(t(c => c.buts))} · tirs tentés ${par(t(c => c.tirs))} · de l'enclave ${par(t(c => c.enclave))} · demi-tours par joueur et par minute ${(60 * t(c => c.demi) / Math.max(1, t(c => c.patine))).toFixed(1).replace('.', ',')}`);
  }
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('mesure_couverture.mjs')) {
  const t0 = Date.now(), cote = process.env.COTE || null, postes = process.env.POSTE || null, vals = (process.env.VALS || '20,4').split(',').map(Number), humain = process.env.HUMAIN || null;
  const S = mesurer({ n: +(process.env.COUV_MATCHS || (cote ? 48 : 24)), graine: process.env.COUV_GRAINE || (cote ? `couv-${cote}-${postes || ''}` : 'couverture'), cote, qui: postes, vals, humain });
  dire(S, cote ? [[`${cote} ${vals[0]}${postes ? `, les ${postes === 'D' ? 'défenseurs' : 'avants'}` : ''} (club A)`, ['A']], [`${cote} ${vals[1]} (club B)`, ['B']]] : humain ? [[`le joueur simulé (${humain}) et ses coéquipiers`, ['A']], ['l\'IA en face', ['B']]] : undefined);
  console.log(`\n${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
