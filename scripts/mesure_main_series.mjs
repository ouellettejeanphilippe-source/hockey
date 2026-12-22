/*
 * D'OÙ VIENNENT LES COUPES QUI TOMBENT ? (22 déc. 2026 ; JP accepte la règle A de scripts/lib/essai_main.mjs à condition qu'on le
 * trouve avant de la coder.) Avec A, le malin de la bêta gagne la Coupe 6 fois sur 64 au lieu de 18 ; match par match, il gagne
 * pourtant plus. Le malin joue ses runs à bêta, les mêmes graines pour chaque règle ; chaque gros match (les duels de la saison et
 * les séries, ronde par ronde) relève, pour TON club et pour LEUR robot : les arrêts sans carte jouable, les cartes jouées, leur
 * niveau et leur étage (générale, club, pointue), les cartes fortes (club ou pointue, niveau 3 et plus) que la règle jette de la
 * main, et qui gagne. Rien du jeu ne change : la règle se pose par la porte de mesure du moteur (js/combat.js `ESSAI`).
 *
 *   GRAINES=64 node scripts/mesure_main_series.mjs base,couvrelegere,couvrelegerejoueur
 */
import { informer, verdict } from './verdict.mjs';
import { jouerLaRun } from './lib/run_robot.mjs';
import { ESSAI, CARTES } from '../js/combat.js';
import { poser, jouables, COMPTE } from './lib/essai_main.mjs';

const GRAINES = Number(process.env.GRAINES || 64), G0 = Number(process.env.GRAINE0 || 0);
const NOMS = (process.argv[2] || 'base,couvrelegere,couvrelegerejoueur').split(',');
const pc = (a, b) => `${b ? Math.round((100 * a) / b) : 0} %`, un = x => x.toFixed(1).replace('.', ','), moy = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const forte = cle => { const c = CARTES[cle] || {}; return (c.etage === 'club' || c.etage === 'pointue') && (c.niveau || 1) >= 3; };

async function mesurer(nom) {
  poser(nom);
  const regle = { arret: ESSAI.arret, apres: ESSAI.apres };
  const matchs = [], runs = [];
  let ctx = null, cur = null;
  const neuf = () => ({ arrets: { moi: 0, eux: 0 }, vides: { moi: 0, eux: 0 }, jouees: { moi: [], eux: [] }, jetees: { moi: [], eux: [] } });
  // Les lectures, posées par-dessus la règle : avant le choix, la main de chaque club ; après, ce qui en est sorti (joué ou tourné).
  ESSAI.arret = (M, x, refaire) => {
    const n0 = COMPTE.jetees.length;
    if (regle.arret) regle.arret(M, x, refaire);
    if (!cur) return;
    for (const j of COMPTE.jetees.slice(n0)) cur.jetees[j.c === M.humain ? 'moi' : 'eux'].push(j.cle);
    for (const c of ['A', 'B']) {
      const qui = c === M.humain ? 'moi' : 'eux';
      cur.arrets[qui]++; if (!jouables(x, c).size) cur.vides[qui]++;
      M[c]._avant = { main: M[c].main.slice(), tournees: M[c].tournees || 0 };
    }
  };
  ESSAI.apres = (M, x) => {
    if (regle.apres) regle.apres(M, x);
    if (!cur) return;
    for (const c of ['A', 'B']) {
      const a = M[c]._avant; if (!a) continue;
      const sorties = a.main.filter(k => !M[c].main.includes(k)), tournees = (M[c].tournees || 0) - a.tournees;
      cur.jouees[c === M.humain ? 'moi' : 'eux'].push(...sorties.slice(0, Math.max(0, sorties.length - tournees)).map(k => k.cle));
    }
  };
  for (let g = G0; g < G0 + GRAINES; g++) {
    const r = await jouerLaRun('malin', g, { beta: true, espion: (m, S, res) => {
      if (m === 'soir') { const c = S.R.soir; ctx = { serie: c.sorte === 'serie', ronde: c.sorte === 'serie' ? S.R.series.ronde : null, sorte: c.sorte, quart: (S.R.quarts || []).length + 1 }; cur = neuf(); }
      if (m === 'match' && cur) {
        if (cur.arrets.moi) matchs.push({ ...ctx, ...cur, gagne: !!(res && (res.gagne ?? res.victoire ?? (res.w > 0))), res });
        cur = null;
      }
    } });
    runs.push({ g, coupe: r.coupe, rondes: r.rondes, pts: r.pts });
  }
  ESSAI.arret = null; ESSAI.apres = null;
  return { matchs, runs };
}

const res = {};
for (const nom of NOMS) res[nom] = await mesurer(nom);

// Qui gagne : la clé du résultat d'un match, lue une fois.
const exemple = res[NOMS[0]].matchs[0];
informer('Le résultat d\'un match (ses clés)', exemple ? Object.keys(exemple.res || {}).slice(0, 12).join(', ') : 'aucun match');

for (const nom of NOMS) {
  const { matchs, runs } = res[nom];
  const lire = (l, qui) => {
    const n = l.length, j = l.flatMap(x => x.jouees[qui]);
    const nv = j.map(k => (CARTES[k] || {}).niveau || 1), et = k => (CARTES[k] || {}).etage || 'base';
    const parEt = ['generale', 'club', 'pointue', 'base'].map(e => `${e} ${un(j.filter(k => et(k) === e).length / Math.max(1, n))}`).join(', ');
    return `${pc(l.reduce((a, x) => a + x.vides[qui], 0), l.reduce((a, x) => a + x.arrets[qui], 0))} d'arrêts vides · ${un(j.length / Math.max(1, n))} cartes jouées par match (${parEt}) · niveau moyen ${un(moy(nv))} · fortes jouées ${un(j.filter(forte).length / Math.max(1, n))} · fortes jetées par la règle ${un(l.flatMap(x => x.jetees[qui]).filter(forte).length / Math.max(1, n))}`;
  };
  const series = matchs.filter(m => m.serie), duels = matchs.filter(m => !m.serie);
  informer(`${nom} · les runs`, `${runs.length} runs · Coupes ${runs.filter(r => r.coupe).length} · points ${un(moy(runs.map(r => r.pts || 0)))}`);
  for (const [mot, l] of [['les duels de la saison', duels], ['les séries', series]]) {
    informer(`${nom} · ${mot} · ${l.length} matchs, ${pc(l.filter(m => m.gagne).length, l.length)} gagnés`, `toi : ${lire(l, 'moi')}`);
    informer(`${nom} · ${mot} · leur robot`, lire(l, 'eux'));
  }
  const parRonde = [...new Set(series.map(m => m.ronde))].sort((a, b) => a - b).map(r => { const l = series.filter(m => m.ronde === r); return `ronde ${r} : ${l.length} matchs, ${pc(l.filter(m => m.gagne).length, l.length)} gagnés`; });
  informer(`${nom} · les séries, ronde par ronde`, parRonde.join(' · ') || '—');
  const parQuart = [1, 2, 3, 4].map(q => { const l = duels.filter(m => m.quart === q); return `quart ${q} : ${un(moy(l.map(m => m.jouees.moi.length)))} toi, ${un(moy(l.map(m => m.jouees.eux.length)))} eux`; });
  informer(`${nom} · cartes jouées par gros match, par quart`, parQuart.join(' · '));
}
verdict();
