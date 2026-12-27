/*
 * Lot D : la mise en jeu de l'humain, sur le vrai moteur (diagnostic, ne change rien).
 * Ton centre presse la Mise à l'instant `t` (s, par rapport à la chute ; négatif : avant), l'IA fait la sienne.
 * node scripts/mesure_mej_doigt.mjs [racine]      (MEJS=240 par case : la table complète, une vingtaine de minutes)
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const racine = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, MEJ, PAS } = await imp('js/physique.js');
const { decisionIA } = await imp('js/glace-ia.js');
const MEJS = +(process.env.MEJS || 240);
const BASE = { cote: 10, tir: 10, jeu: 10, defense: 10, robustesse: 10, finition: 10, creation: 10, coups: 10, fo: 3 };
function club(tag, k0, foC) {
  return { nom: tag, tag, patineurs: [
    ...[0, 1, 2, 3].flatMap(l => ['AG', 'C', 'AD'].map((ps, i) => ({ id: k0 + l * 3 + i, nom: `${tag}${ps}${l}`, poste: ps, ligne: l, p: parametresDuPatineur({ ...BASE, fo: ps === 'C' ? foC : 3 }) }))),
    ...[0, 1, 2].flatMap(l => [0, 1].map(i => ({ id: k0 + 40 + l * 2 + i, nom: `${tag}D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur(BASE) }))),
  ], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } };
}
// un scénario : `t` l'instant de ton appui (null : jamais), `fo` la force de ton centre (l'IA : 3)
function scenario(nom, t, fo = 3, foIA = 3, humain = 'A') {
  const R = { A: 0, B: 0, libre: 0, n: 0, tIA: [], tA: [] };
  for (let g = 0; R.n < MEJS && g < 40; g++) {
    const e = nouveauMatch({ graine: `mej-${nom}-${g}`, A: club('TOI', 100, fo), B: club('EUX', 300, foIA), periode: 120, humain, ia: decisionIA });
    let k = 0;
    while (!e.match.fini && R.n < MEJS && k++ < 120 * 60 * 12) {
      const ent = {}, M = e.mej, c = M && M.centres.A;
      if (c != null && humain) ent[c] = t != null && -(M.reste - PAS) >= t - 1e-9 ? { passe: true } : {};
      else if (e.controles.A != null) ent[e.controles.A] = {};
      for (const v of avancer(e, ent, PAS)) if (v.type === 'mej') {
        R.n++; if (v.equipe) R[v.equipe]++; else R.libre++;
        if (v.timing && v.timing.B != null) R.tIA.push(v.timing.B);
        if (v.timing) R.tA.push(v.timing.A);
      }
    }
  }
  const pc = x => `${Math.round(100 * x / R.n)} %`;
  const tA = R.tA.filter(x => x != null), moyA = tA.length ? Math.round(1000 * tA.reduce((s, x) => s + x, 0) / tA.length) : null;
  console.log(`| ${nom} | ${t == null ? 'jamais' : Math.round(t * 1000) + ' ms'} | ${fo} contre ${foIA} | ${R.n} | **${pc(R.A)}** | ${pc(R.B)} | ${pc(R.libre)} | ${moyA == null ? 'aucun appui compté' : moyA + ' ms'} |`);
  return R;
}
console.log(`MEJ : chute ${MEJ.chute} s, plateau ±${MEJ.plateau} s, fenêtre ±${MEJ.fenetre} s, tard ${MEJ.tard} s, bonus ${MEJ.timing}, jeu ${MEJ.jeu}, hasard ${MEJ.hasard}, nette ${MEJ.nette}\n`);
console.log('| scénario | ton appui / la chute | force des centres (FO) | mises en jeu | toi | l\'IA | libre | ton instant compté (moyenne) |');
console.log('|---|---|---|---|---|---|---|---|');
const S = [['pile', 0], ['bord tôt', -MEJ.plateau], ['bord tard', MEJ.plateau], ['80 ms tôt', -0.08], ['80 ms tard', 0.08], ['150 ms tôt', -0.15], ['150 ms tard', 0.15], ['250 ms tard', 0.25], ['350 ms tard', 0.35], ['450 ms tard', 0.45], ['bien trop tôt (500 ms)', -0.5], ['jamais', null]];
for (const [n, t] of S) scenario(n, t);
for (const [a, b] of [[6, 1], [1, 6]]) { scenario(`pile, FO ${a} contre ${b}`, 0, a, b); scenario(`150 ms tard, FO ${a} contre ${b}`, 0.15, a, b); scenario(`jamais, FO ${a} contre ${b}`, null, a, b); }
scenario('l\'IA contre l\'IA', null, 3, 3, null);
