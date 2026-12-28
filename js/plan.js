/*
 * TON PLAN DE MATCH, À L'ÉCRAN (docs/refonte-v43-plan-de-match.md ; JP, 28 déc. 2026 : *sélectionner les « cartes du match » en amont*, puis, sur
 * maquettes, *un plan de match*). Une seule maison pour deux écrans, le mode d'essai (js/match-cartes.js) et la run bêta (js/run-jeu.js) :
 *   AVANT le match, dix moments, une carte chacun (`planHtml`) ; un moment touché ouvre les cartes qui s'y jouent, la plus forte pour ton club
 *   en premier, et les joueurs qui peuvent la porter (`choixHtml`) ;
 *   PENDANT, rien à gérer : la carte qui vient de partir en grand, ce qu'elle a donné, et tes dix moments en pastilles (`suivreLePlan`).
 * Les chiffres sont ceux que le moteur lit (js/combat.js `apercuDeCarte`), jamais recalculés ici.
 */
import { MOMENTS_DU_PLAN, CARTE_DU_MOMENT, CARTES, REGLE, vaAuMoment, porteursAuPlan, leurCarte, apercuDeCarte, valeurDe, jambesDUnite, nomCourt } from './combat.js';
import { getPlayerKey } from './sim.js';
import { esc, pluriel } from './util.js';

const autre = c => (c === 'A' ? 'B' : 'A');
const visage = (p, mug) => (p ? `<span class="pm-vis">${mug(p)}</span>` : '');

/* ---------- ce qu'une carte fait, en un nom et un chiffre ---------- */
const surN = p => (p >= 0.45 ? '1 sur 2' : p < 0.02 ? 'presque jamais' : `1 sur ${Math.round(1 / p)}`);
const fois = x => { for (let n = 2; n <= 5; n++) if (Math.abs(x * n - Math.round(x * n)) < 0.02) return `${Math.round(x * n)} sur ${n}`; return `${Math.round(100 * x)} %`; };
const ecart = k => `${k >= 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)} %`;
const duree = min => (min >= 60 ? 'tout le match' : min >= 20 ? 'toute la période' : `${String(Math.round(min * 10) / 10).replace('.', ',')} min`);
/* `o` : l'option de la carte, ou rien quand sa condition n'est pas remplie. Rend { dit, fx } : qui ou quoi, et un seul chiffre. */
function enBref(o, cle) {
  if (!o) return { dit: CARTES[cle].si ? `Il faut : ${CARTES[cle].si}` : CARTES[cle].texte, fx: '' };
  const qui = o.porteur ? nomCourt(o.porteur) : '', cible = o.vise && o.vise.sorte === 'joueur' ? o.vise.nom : qui, avec = qui ? `${qui} · ` : '';
  const e = (o.effets || []).filter(x => Math.round(Math.abs(x.k - 1) * 100) > 0)[0];
  if (o.but) return { dit: qui && cible !== qui ? `${qui} sert ${cible}` : `${cible} tire`, fx: surN(o.but) };
  if (e) return { dit: `${avec}${e.qui === 'toi' ? 'tes tirs' : 'leurs tirs'}, ${duree(e.min)}`, fx: ecart(e.k) };
  if (o.gagnee) return { dit: `${avec}leurs tirs, s'il gagne`, fx: ecart(o.gagnee.k) };
  if (o.bulle) return { dit: `Leur 1er but arrêté, ${duree(o.bulle)}`, fx: o.sauve ? fois(o.sauve) : '' };
  if (o.mineure) return { dit: `${avec}une punition à eux`, fx: o.mesure ? fois(1 - o.mesure) : '' };
  if (o.part) return { dit: `${avec}${cle === 'coin' ? 'une punition à eux' : 'une chance énorme'}`, fx: fois(o.part) };
  if (o.jambes) return { dit: 'Des jambes pour tout ton club', fx: `+${o.jambes}` };
  return { dit: `${avec}${o.bref || o.texte}`, fx: '' };
}
const carton = (cle, o, mug, { cls = '', attr = '', forte = '' } = {}) => {
  const b = enBref(o, cle);
  return `<button type="button" class="pm-carte fam-${CARTES[cle].famille}${cls}" ${attr}>${visage(o && o.porteur, mug)}<span class="pm-nom"><b>${esc(CARTES[cle].nom)}${forte}</b><small>${esc(b.dit.charAt(0).toUpperCase() + b.dit.slice(1))}</small></span>${b.fx ? `<em>${b.fx.replace(/ %/, ' %')}</em>` : ''}</button>`;
};
const option = (M, cle, qui) => apercuDeCarte(M, M[M.humain], { id: 'apercu', cle, qui });

/* ---------- avant le match ---------- */
/* Les dix moments et leur carte. `M` : le match de ce soir, prêt et pas joué (js/run.js `preparerAuxCartes`). */
export function planHtml(M, mug) {
  const S = M[M.humain];
  const rang = ([k, m]) => {
    const maudite = S.maudits[k], x = S.plan[k];
    const carte = maudite ? `<div class="pm-carte pm-prise"><span class="pm-nom"><b>${esc(CARTES[maudite].nom)}</b><small>Une maudite prend ce moment ce soir</small></span></div>`
      : x ? carton(x.cle, option(M, x.cle, x.qui), mug, { attr: `data-a="plan-moment" data-v="${k}" aria-label="${esc(`${m.nom} : ${CARTES[x.cle].nom}. Changer`)}"` })
        : `<button type="button" class="pm-carte pm-vide" data-a="plan-moment" data-v="${k}">Choisir une carte</button>`;
    return `<li class="pm-rang"><span class="pm-quand"><b>${esc(m.nom)}</b><small>${esc(m.quand)}</small></span>${carte}</li>`;
  };
  return `<ol class="pm-plan">${Object.entries(MOMENTS_DU_PLAN).map(rang).join('')}</ol>`;
}
/*
 * CHANGER UNE CARTE. `vu` : { k, cle, qui }, le moment ouvert, la carte et le joueur touchés. La carte propose son meilleur porteur ; tu en
 * nommes un autre d'un toucher (JP : *un moyen de privilégier un joueur*), et son trio saute avec lui.
 */
export function choixHtml(M, vu, mug) {
  const S = M[M.humain], { k } = vu, pose = S.plan[k] || {}, base = CARTE_DU_MOMENT[k];
  const cartes = [...new Set([...S.paquet.map(x => x.cle), base])].filter(cle => vaAuMoment(cle, k)).map(cle => {
    const L = porteursAuPlan(M, M.humain, cle), o = L[0] ? L[0].op : option(M, cle);
    return { cle, L, o, v: o && (L[0] || !CARTES[cle].badges) ? valeurDe(o) : -1 };
  }).sort((a, b) => b.v - a.v);
  const cle = vu.cle || pose.cle || (cartes[0] && cartes[0].cle);
  // Une carte dont tous les exemplaires servent déjà ailleurs quitte cet autre moment : dit avant de la prendre.
  const ailleurs = c => { const o = Object.keys(S.plan).filter(m => m !== k && S.plan[m].cle === c && !S.plan[m].base); return c !== base && o.length >= S.paquet.filter(x => x.cle === c).length ? o[0] : null; };
  const une = c => {
    const ici = c.cle === cle, qui = ici ? vu.qui || (pose.cle === cle ? pose.qui : null) : null, porte = c.L.find(x => getPlayerKey(x.p) === qui) || c.L[0], o = porte ? porte.op : c.o, prise = ailleurs(c.cle);
    const joueurs = ici && c.L.length > 1 ? `<div class="pm-qui" role="group" aria-label="Qui la joue">${c.L.map(x => `<button type="button" data-a="plan-qui" data-v="${esc(getPlayerKey(x.p))}" aria-pressed="${x === porte}">${visage(x.p, mug)}<b>${esc(nomCourt(x.p))}</b><small>${enBref(x.op, c.cle).fx}</small></button>`).join('')}</div>` : '';
    const cout = o && /^−/.test(o.cout || '') ? ` Coûte ${o.cout.slice(1)}.` : '';
    return `${carton(c.cle, o, mug, { cls: ici ? ' pm-ici' : '', forte: o && o.forte ? ' ★' : '', attr: `data-a="plan-carte" data-v="${c.cle}" aria-pressed="${ici}"` })}${ici ? `<p class="pm-detail">${esc((o ? o.texte : CARTES[c.cle].texte).replace(/([^.!?])$/, '$1.'))}${esc(cout)}${prise ? ` <b>Elle quitte « ${esc(MOMENTS_DU_PLAN[prise].nom)} ».</b>` : ''}</p>${joueurs}` : ''}`;
  };
  const eux = leurCarte(M, k);
  return `<div class="pm-voile" data-a="plan-fermer"></div><section class="pm-feuille" role="dialog" aria-modal="true" aria-label="${esc(MOMENTS_DU_PLAN[k].nom)}">
    <header><h3>${esc(MOMENTS_DU_PLAN[k].nom)}</h3><button type="button" class="pm-x" data-a="plan-fermer" aria-label="Fermer">✕</button><p>Tes cartes de ce moment, la plus forte pour ton club en premier.</p><p class="pm-eux">Leur carte : ${eux ? `<b>${esc(CARTES[eux].nom)}</b> · ${esc(enBref(option(M, eux), eux).dit)}` : 'cachée'}</p></header>
    <div class="pm-choix" data-defile="plan-choix">${cartes.map(une).join('')}</div>
    <button type="button" class="btn gold pm-garder" data-a="plan-garder">${pose.cle === cle ? 'Garder' : 'Prendre'} ${esc(CARTES[cle].nom)}</button></section>`;
}
/*
 * LES GESTES DU PLAN, les mêmes aux deux écrans. `E.vu` est le moment ouvert ; `poser(k, cle, qui)` garde le choix et prépare le match de nouveau.
 */
export const gestesDuPlan = (E, M, poser) => ({
  'plan-moment': k => { E().vu = { k }; },
  'plan-carte': cle => { const e = E(); e.vu = { k: e.vu.k, cle }; },
  'plan-qui': qui => { const e = E(), S = M()[M().humain]; e.vu = { ...e.vu, cle: e.vu.cle || S.plan[e.vu.k].cle, qui }; },
  'plan-garder': () => { const { k, cle, qui } = E().vu; E().vu = null; if (cle) poser(k, cle, qui || null); },
  'plan-fermer': () => { E().vu = null; },
});

/* ---------- pendant le match ---------- */
/* Une pastille par moment, son nom court. */
const COURT = { p1: '1re pér.', p2: '2e pér.', p3: '3e pér.', avantage: 'Avantage', desavantage: 'Désav.', marque: 'Tu marques', contre: 'Réplique', zone: 'Mise au jeu', brasse: 'Ça brasse', fin: 'Fin serrée' };
const mmss = m => `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
/* Les tirs de chaque club pendant qu'une carte court, toi d'abord, et les buts, lus au journal jusqu'à l'horloge du direct. */
const tirsPendant = (M, h, t0, t1) => { const L = M.journal.lancers.filter(l => l.instant >= t0 - 1e-9 && l.instant <= t1 + 1e-9 && !l.retire), n = c => L.filter(l => l.cote === c).length, b = L.filter(l => l.but).length;
  return `Tirs ${n(h)}–${n(autre(h))}${b ? ` · ${pluriel(b, 'but')}` : ''}`; };
/* Ce qu'une ligne du moteur dit de ta carte : son mot, et si c'est bon pour toi. */
const CLE_DU_NOM = new Map(Object.entries(CARTES).map(([k, d]) => [d.nom, k]));
function verdictDe(l, h) {
  const mienne = l.cote === h, nom = mienne ? l.carte : l.contre ? l.par : null, cle = nom && CLE_DU_NOM.get(nom.replace(/ ★$/, ''));
  if (!cle) return null;
  const v = !mienne ? ['Contré', 'bon'] : l.but ? ['BUT', 'bon'] : l.contre ? ['Bloquée', 'moins'] : l.rendu || l.avorte ? ['Pas partie', ''] : l.cq ? ['Arrêt', 'moins'] : l.fort ? ['Gagnée', 'bon'] : l.rate ? ['Ratée', 'moins'] : null;
  return v && { cle, mot: v[0], ton: v[1], texte: l.but ? '' : l.texte || '' };
}
/* Chaque carte de ton plan partie ou retenue ce soir, dans l'ordre, avec la ligne qui dit ce qu'elle a donné. */
function cartesDuSoir(M) {
  const h = M.humain, dites = M.lignes.map(l => ({ t: l.t, v: verdictDe(l, h) })).filter(x => x.v);
  return M[h].planJoue.map((j, i, tous) => {
    const suite = tous.slice(i + 1).find(y => y.cle === j.cle && !y.raison), d = j.raison ? null : dites.find(x => x.v.cle === j.cle && x.t >= j.t - 1e-9 && (!suite || x.t < suite.t + 1e-9));
    return { ...j, min: Math.max(0, ...((j.option && j.option.effets) || []).map(e => e.min)), fin: d ? d.t : null, v: d ? d.v : null };
  });
}
const barre = (e, sur) => `<i class="pm-j${e < REGLE.SEUIL_A_BOUT ? ' bout' : e < 50 ? ' bas' : ''}${sur ? ' sur' : ''}"><b style="width:${Math.round(Math.max(0, Math.min(100, e)))}%"></b></i>`;
/*
 * LE PLAN SOUS LA GLACE, à la seconde du direct : `X` = { mug, vif(c) }. Rend `surTemps(t)`, qui ne redessine que ce qui change. Rien ne se lit
 * d'avance : le sort d'une carte attend la seconde où le direct la règle. En pause, le banc des deux clubs et ses jambes se lisent dessous.
 */
export function suivreLePlan(M, X) {
  const h = M.humain, soir = cartesDuSoir(M), presences = M.lignes.filter(l => l.sorte === 'presence');
  let zone = null, vu = '';
  const grande = (j, t) => {
    if (!j) return '';
    const v = j.fin != null && j.fin <= t + 1e-9 ? j.v : null, reste = j.min ? j.min - (t - j.t) : 0, court = !v && !j.raison && reste > 0;
    const mot = j.raison ? 'Pas partie' : v ? v.mot : court ? mmss(reste) : j.min ? 'Fini' : '';
    const dit = j.raison ? `Pas jouée : ${j.raison}` : v && v.texte ? v.texte : j.min ? tirsPendant(M, h, j.t, Math.min(t, j.t + j.min)) : j.option.texte;
    return `<div class="pm-grande fam-${CARTES[j.cle].famille}">${visage(j.qui, X.mug)}<div><small>${esc(MOMENTS_DU_PLAN[j.moment] ? MOMENTS_DU_PLAN[j.moment].nom : '')} · ta carte</small><b>${esc(CARTES[j.cle].nom)}</b><span>${esc(dit)}</span></div><em class="${v ? v.ton : ''}">${mot}</em></div>`;
  };
  const pastille = (k, t, ici) => {
    const L = soir.filter(j => j.moment === k && j.t <= t + 1e-9), parties = L.filter(j => !j.raison && !(j.v && j.fin <= t + 1e-9 && j.v.mot === 'Pas partie')), but = L.some(j => j.v && j.v.mot === 'BUT' && j.fin <= t + 1e-9), x = M[h].plan[k];
    const mot = M[h].maudits[k] ? '✕' : but ? 'BUT' : parties.length > 1 ? `✓ ${parties.length}` : parties.length ? '✓' : L.length ? '–' : '·';
    return `<li class="${x ? `fam-${CARTES[x.cle].famille}` : ''}${ici ? ' ici' : ''}${but || parties.length ? ' fait' : ''}">${COURT[k]}<b>${mot}</b></li>`;
  };
  const banc = t => {
    let l = null; for (const x of presences) { if (x.t > t + 1e-9) break; l = x; }
    const club = c => {
      const S = M[c], x = l && l[c], fe = x && x.sit === 'FE', en = (l && l.en && l.en[c]) || { F: S.U.F.map((_, u) => jambesDUnite(S, 'F', u)), D: S.U.D.map((_, u) => jambesDUnite(S, 'D', u)) };
      const cinq = fe ? [...S.U.F[x.u], ...(S.U.D[x.pd] || [])].map(p => esc(nomCourt(p))).join(' · ') : !x ? 'Au vestiaire' : x.sit === 'AN' ? 'En avantage numérique' : 'À quatre, en désavantage';
      return `<div style="--vif:${X.vif(c)}"><b>${esc(S.tag)}</b><span>${cinq}</span><p>${['F', 'D'].map(g => S.U[g].map((js, u) => (js.length ? barre(en[g][u] ?? 100, fe && (g === 'F' ? x.u : x.pd) === u) : '')).join('')).join('<u></u>')}</p></div>`;
    };
    return `<div class="pm-banc" aria-label="Les jambes des deux clubs">${club(autre(h))}${club(h)}</div>`;
  };
  return {
    /* Rend ton côté tant qu'une de tes cartes court : la glace allume tes patineurs. */
    surTemps(t) {
      zone = zone && zone.isConnected ? zone : document.querySelector('#liveModal .live-etat');
      const ici = soir.filter(j => j.t <= t + 1e-9).pop() || null;
      const html = `${grande(ici, t)}<ol class="pm-suite" aria-label="Ton plan, moment par moment">${Object.keys(MOMENTS_DU_PLAN).map(k => pastille(k, t, ici && ici.moment === k)).join('')}</ol>${banc(t)}`;
      if (zone && html !== vu) { zone.innerHTML = html; vu = html; }
      return ici && !ici.raison && t < ici.t + ici.min ? h : null;
    },
    /* Les cartes des deux clubs au fil du match : les deux qui se jouent, puis ce que chacune a tenté, étouffé ou rendu. */
    lignes: () => M.lignes.flatMap((l, i) => {
      const e = { type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}` };
      if (l.sorte === 'paire') { const c = l.arret.cartes, dit = x => (x.sorte === 'carte' ? `<b>${esc(x.nom)}</b>` : 'sans carte'); return c[h].sorte === 'carte' || c[autre(h)].sorte === 'carte' ? [{ ...e, cote: null, pause: c[h].sorte === 'carte' ? 900 : 0, html: `<b class="live-jeu-mot">🃏 ${esc(l.texte)}</b> Toi : ${dit(c[h])} · eux : ${dit(c[autre(h)])}. ${esc(l.arret.texte || '')}` }] : []; }
      return l.carte ? [{ ...e, pause: verdictDe(l, h) ? 1100 : 350, fort: !!l.but, html: `<b class="live-jeu-mot">🃏 ${esc(l.carte)}</b> ${l.but ? 'Le jeu de la carte a donné ce but.' : esc(l.texte)}` }] : [];
    }),
  };
}

/* ---------- après le sifflet ---------- */
/*
 * LE CARTON DE FIN : le pointage, ce que le soir rapporte (points et jetons, ou la série), et chacune de tes cartes qui a marqué, avec son marqueur.
 * `A` : ce que `conclure` a gardé du soir (`R.apres`) ; `serie` : la série après ce match, s'il en est un.
 */
export function cartonDeFin(A, M, serie = null) {
  if (!A || !M) return '';
  const h = M.humain, parCarte = new Map();
  for (const b of M.journal.buts) if (b.cote === h && b.carte && !b.fusillade) parCarte.set(b.carte, [...(parCarte.get(b.carte) || []), b.marqueur]);
  const cartes = [...parCarte].map(([cle, qui]) => `${(CARTES[cle] || {}).nom || cle} (${qui.map(p => (p ? nomCourt(p) : '?')).join(', ')})`);
  const j = (A.jetons || 0) + (A.prime || 0);
  const gain = serie ? `La série : ${serie.w}-${serie.l}` : [A.pts ? `+${pluriel(A.pts, 'point')}` : null, j ? `${j > 0 ? '+' : '−'}${Math.abs(j)} jetons` : null].filter(Boolean).join(' · ') || 'Rien au classement';
  return `<div class="live-carton ${A.gagne ? 'gagne' : 'perdu'}" role="status"><b>${A.gagne ? 'Victoire' : 'Défaite'} ${A.gf}-${A.ga}${A.ot ? ' en prolongation' : ''}</b><span>${esc(gain)}</span>`
    + `<span>${cartes.length ? `Tes cartes qui ont marqué : ${esc(cartes.join(' · '))}` : 'Aucune de tes cartes n\'a marqué ce soir'}</span></div>`;
}
