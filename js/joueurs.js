/*
 * LES JOUEURS (V7, docs/refonte-v7.md). JP : *même EHM, qui a cent fois plus d'infos, est plus clair*. Une question :
 * qui j'ai, et dans quel état ? L'effectif en un tableau, à la EHM : où il joue, ses jambes, ce qu'il a fait (ta saison
 * à ce jour, ou sa vraie saison), son salaire. Les avants, les défenseurs, les gardiens. Un en-tête trie ; un nom
 * ouvre la fiche. Rien d'autre : les lignes se règlent dans l'onglet Lignes.
 *
 * Des vraies stats seulement (PJ, B, A, PTS, +/−, tirs, précision, mises en échec et blocs quand la ligue les comptait ;
 * V, D, % d'arrêts, moyenne, et les départs de qualité comptés dans tes feuilles), jamais une cote.
 */
import { SLOTS, badgesDe, PALIERS, getPlayerKey } from './sim.js';
import { esc, money, pct3, virgule } from './util.js';
import { $, G, blessesAuJour, capHitDuJour, displayStats, headshotHtml } from './game.js';
import { compteRevele, ouvrirFiche, porteeRevele, showPlayerModal } from './fiche.js';
import { slotShort } from './repechage.js';
import { MT } from './charge-table.js';

const GROUPES = [['F', 'Avants'], ['D', 'Défenseurs'], ['G', 'Gardiens']];
const etat = { groupe: 'F', source: 'saison', tri: { F: ['pts', false], D: ['pts', false], G: ['pctArr', false] } };

const pct1 = x => `${virgule((x * 100).toFixed(1))}`;
/* Ce qu'il a fait : ta saison à ce jour (les feuilles révélées), sinon sa vraie saison. */
function statsDe(p, compte) {
  const c = compte && compte.get(p);
  if (c) {
    return p.p === 'G'
      ? { pj: c.gp, v: c.w, d: c.l, pctArr: c.sa ? c.sv / c.sa : null, moy: c.gp ? c.ga / c.gp : null, dq: c.dq }
      : { pj: c.gp, b: c.g, a: c.a, pts: c.pts, pm: c.pm, tirs: c.sh, pctTir: c.sh ? c.g / c.sh : null, coups: c.coups, blocs: c.blocs, tg: c.gp && c.toi ? c.toi / c.gp : null };
  }
  if (compte) return p.p === 'G' ? { pj: 0, v: 0, d: 0, pctArr: null, moy: null, dq: 0 } : { pj: 0, b: 0, a: 0, pts: 0, pm: 0, tirs: 0, pctTir: null, coups: 0, blocs: 0, tg: null };
  const st = displayStats(p);
  return p.p === 'G'
    ? { pj: st.gp, v: st.w, d: st.l, pctArr: p.sv ?? null, moy: p.ga ?? null }
    // Sa vraie saison : les mises en échec et les blocs seulement si la ligue les comptait (2005-06+) — jamais l'estimation du moteur.
    : { pj: st.gp, b: st.g, a: st.a, pts: st.pt, pm: st.pm, tirs: p.sh ?? 0, pctTir: p.sh ? (p.g || 0) / p.sh : null, coups: p.ht != null ? Math.round(p.ht * st.gp) : null, blocs: p.bl != null ? Math.round(p.bl * st.gp) : null, tg: p.toi > 0 ? p.toi : null, tgE: !!p.toiE };
}

const COLONNES = {
  F: [['jambes', 'Jambes'], ['pj', 'PJ'], ['tg', 'TG'], ['b', 'B'], ['a', 'A'], ['pts', 'PTS'], ['pm', '+/−'], ['tirs', 'Tirs'], ['pctTir', '% tir'], ['coups', 'MÉ'], ['blocs', 'BL'], ['sal', '$']],
  G: [['jambes', 'Jambes'], ['pj', 'PJ'], ['v', 'V'], ['d', 'D'], ['pctArr', '% arr.'], ['moy', 'Moy.'], ['dq', 'DQ'], ['sal', '$']],
};
/* Au tournoi Sur table (31 déc. 2026) : ce qu'il y a fait, puis ses nombres du plateau, qu'on lit pour choisir un geste. */
const AU_TOURNOI = {
  F: [['b', 'B'], ['a', 'A'], ['pts', 'PTS'], ['coups', 'MÉ'], ['vols', 'Vols'], ['TI', 'TI'], ['MA', 'MA'], ['PA', 'PA'], ['DE', 'DE'], ['FO', 'FO']],
  G: [['arrets', 'ARR'], ['alloues', 'BA'], ['pctArr', '% arr.'], ['AR', 'AR']],
};
function statsAuTournoi(p, x) {
  const { B = 0, A = 0, 'MÉ': coups = 0, vols = 0, arrets = 0, alloues = 0 } = x || {};
  return { ...MT.statsDeTable(p), b: B, a: A, pts: B + A, coups, vols, arrets, alloues, pctArr: arrets + alloues ? arrets / (arrets + alloues) : null };
}
const FORMAT = {
  pm: x => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0'),
  pctTir: x => (x == null ? '—' : pct1(x)),
  pctArr: x => (x == null ? '—' : pct3(x)),
  moy: x => (x == null ? '—' : virgule(x.toFixed(2))),
  tg: (x, st) => (x == null ? '—' : `${st && st.tgE ? '≈ ' : ''}${virgule(x.toFixed(1))}`),
  coups: x => (x == null ? '—' : x),
  blocs: x => (x == null ? '—' : x),
  dq: x => (x == null ? '—' : x),
  sal: x => money(x),
  jambes: x => (x == null ? '—' : `<span class="jr-jambes ${x >= 80 ? 'frais' : x < 60 ? 'use' : ''}">${Math.round(x)}</span>`),
};

export function remplirJoueurs() {
  const host = $('pageJoueursCorps');
  if (!host) return;
  const L = G.ligue, jour = Math.min(G.journee || 0, L && L.calendrier ? L.calendrier.length : 0);
  const enSaison = !!(L && L.you && jour > 0), T = G.bonus === 'TABLE' && G.done && MT.pret ? G.tournoi : null;
  const roster = T ? MT.rosterDe(T, 0) : G.roster, auTournoi = T && etat.source === 'saison' ? MT.statsDuTournoi(T, 0) : null;
  const compte = enSaison && etat.source === 'saison' ? compteRevele('jour') : null;
  const energie = (L && L.you && ((L.you.jourLignes || [])[jour] || {}).energie) || null;
  const blesses = new Map(enSaison ? blessesAuJour(jour).map(b => [b.p, b.reste]) : []);
  const rangees = SLOTS.filter(s => roster[s.i]).map(s => {
    const p = roster[s.i];
    return { p, s, st: { ...(auTournoi ? statsAuTournoi(p, auTournoi.get(p)) : statsDe(p, compte)), jambes: energie ? (energie[getPlayerKey(p)] ?? 100) : null, sal: capHitDuJour(p) } };
  });
  const groupeDe = r => (r.p.p === 'G' ? 'G' : r.p.p === 'D' ? 'D' : 'F');
  const g = etat.groupe;
  // Les départs de qualité se comptent dans tes feuilles : la vraie saison d'un gardien ne les a pas.
  const cols = (auTournoi ? AU_TOURNOI : COLONNES)[g === 'G' ? 'G' : 'F'].filter(([k]) => (k !== 'jambes' || energie) && (k !== 'dq' || compte));
  // Un tri d'une colonne absente (« Vraie saison », puis « Tournoi ») retombe sur les points, ou le % d'arrêts.
  const [cle, asc] = cols.some(([k]) => k === etat.tri[g][0]) ? etat.tri[g] : [g === 'G' ? 'pctArr' : 'pts', false];
  const val = r => { const v = r.st[cle]; return v == null ? -Infinity : v; };
  const vues = rangees.filter(r => groupeDe(r) === g).sort((x, y) => (asc ? val(x) - val(y) : val(y) - val(x)) || x.s.i - y.s.i);
  // Le visage du joueur (le prototype, oct. : *ça lie au vrai monde*), puis son nom, son poste et ses badges.
  const nom = r => {
    const [b, b2] = auTournoi ? [] : badgesDe(r.p), bl = blesses.get(r.p), mal = T ? MT.etatAuTournoi(T, r.p) : '';
    return `<div class="jr-qui"><span class="rond-visage jr-visage" aria-hidden="true">${headshotHtml(r.p)}</span><div class="jr-qui-txt"><button type="button" class="jr-nom" data-i="${r.s.i}"><b>${esc(r.p.n)}</b>${bl ? ` <span class="jr-bl" title="Blessé">🩹 ${bl} m.</span>` : ''}${mal ? ` <span class="jr-bl" title="${mal === 'mort' ? 'Mort, parti du tournoi' : 'Il rate le prochain match'}">${mal === 'mort' ? '†' : '🩹'}</span>` : ''}</button>
      <small class="jr-sous">${esc(slotShort(r.s))}${auTournoi ? ` ${MT.habiletesAuTournoi(T, r.p)}` : ''}${b ? ` <i class="badge pal-${b.palier}" title="${esc(`${b.nom} ${PALIERS[b.palier].nom}`)}">${b.ico}</i>` : ''}${b2 ? ` <i class="badge pal-${b2.palier}" title="Second badge">${b2.ico}</i>` : ''}</small></div></div>`;
  };
  const barre = `<div class="jr-barre">
      <div class="seg" role="tablist">${GROUPES.map(([k, t]) => `<button type="button" role="tab" data-groupe="${k}" class="${k === g ? 'on' : ''}" aria-selected="${k === g}">${t} <span>${rangees.filter(r => groupeDe(r) === k).length}</span></button>`).join('')}</div>
      ${enSaison || T ? `<div class="seg jr-source">${[['saison', T ? 'Tournoi' : 'Cette saison'], ['vraie', 'Vraie saison']].map(([k, t]) => `<button type="button" data-source="${k}" class="${etat.source === k ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
    </div>`;
  host.innerHTML = `${barre}
    <div class="jr-scroll"><table class="jr-table${auTournoi ? ' au-tournoi' : ''}">
      <thead><tr><th class="jr-col-nom">Joueur</th>${cols.map(([k, t]) => `<th data-tri="${k}" class="${k === cle ? 'on' : ''}" role="button" tabindex="0">${t}${k === cle ? (asc ? ' ▲' : ' ▼') : ''}</th>`).join('')}</tr></thead>
      <tbody>${vues.map(r => `<tr class="${r.s.scratch ? 'reserve' : ''}${blesses.has(r.p) ? ' blesse' : ''}"><td class="jr-col-nom">${nom(r)}</td>${cols.map(([k]) => `<td${k === cle ? ' class="on"' : ''}>${FORMAT[k] ? FORMAT[k](r.st[k], r.st) : r.st[k] ?? '—'}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>
    <p class="jr-pied">${auTournoi ? 'Le tournoi à ce jour, puis ses nombres sur la glace.' : compte ? `Ta saison à ce jour, journée ${jour}.` : 'Sa vraie saison.'}${rangees.some(r => r.s.scratch) ? ' En gris : la réserve.' : ''}</p>`;
  host.querySelectorAll('[data-groupe]').forEach(b => { b.onclick = () => { etat.groupe = b.dataset.groupe; remplirJoueurs(); }; });
  host.querySelectorAll('[data-source]').forEach(b => { b.onclick = () => { etat.source = b.dataset.source; remplirJoueurs(); }; });
  host.querySelectorAll('[data-tri]').forEach(th => {
    const trier = () => { const k = th.dataset.tri, [c0, a0] = [cle, asc]; etat.tri[g] = [k, c0 === k ? !a0 : k === 'moy']; remplirJoueurs(); };
    th.onclick = trier;
    th.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trier(); } };
  });
  host.querySelectorAll('.jr-nom').forEach(b => {
    b.onclick = () => {
      const p = roster[Number(b.dataset.i)];
      if (!p) return;
      if (L) ouvrirFiche(p, L.you, porteeRevele('saison') === 'jour' ? 'jour' : 'saison');
      else showPlayerModal(p, {});
    };
  });
}
