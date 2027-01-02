/*
 * TON DECK, À L'ÉCRAN (docs/refonte-v49-petit-deck.md ; JP, 30 déc. 2026 : *c'est trop d'options et de choix là, simplifier le système* ; sur maquettes,
 * *Six cartes, une idée*). Une seule maison pour deux écrans, le mode d'essai (js/match-cartes.js) et la run bêta (js/run-jeu.js) :
 *   AVANT le match, une idée et six cartes (`deckHtml`), puis ce que tu laisses aller et leur idée ; une carte touchée ouvre celles qui peuvent prendre
 *   sa place et les joueurs qui peuvent la porter (`placeHtml`) ; un choix se prend tout de suite, rien à confirmer ;
 *   PENDANT, rien à gérer : la carte qui vient de partir en grand, ton idée qui grandit, et tes six cartes en pastilles (`suivreLeDeck`).
 * Les chiffres sont ceux que le moteur lit (js/combat.js `apercuDeCarte`, `IDEE`), jamais recalculés ici.
 */
import { SITUATIONS_DU_MATCH, IDEES, IDEE, TAILLE_DU_DECK, CARTES, REGLE, situationsDe, laisseAller, porteursDeLaCarte, leursCartesVues, apercuDeCarte, valeurDe, jambesDUnite, nomCourt, deckDOffice, placesLibres } from './combat.js';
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
  if (e) return { dit: `${avec}${e.qui === 'toi' ? 'tes tirs' : o.vise && o.vise.leur ? o.vise.nom : 'leurs tirs'}, ${duree(e.min)}`, fx: ecart(e.k) };
  if (o.gagnee) return { dit: `${avec}leurs tirs, s'il gagne`, fx: ecart(o.gagnee.k) };
  if (o.bulle) return { dit: `Leur 1er but arrêté, ${duree(o.bulle)}`, fx: o.sauve ? fois(o.sauve) : '' };
  if (o.mineure) return { dit: `${avec}une punition à eux`, fx: o.mesure ? fois(1 - o.mesure) : '' };
  if (o.part) return { dit: `${avec}${cle === 'coin' ? 'une punition à eux' : 'une chance énorme'}`, fx: fois(o.part) };
  if (o.jambes) return { dit: 'Des jambes pour tout ton club', fx: `+${o.jambes}` };
  return { dit: `${avec}${o.bref || o.texte}`, fx: '' };
}
const option = (M, cle, qui, cote = M.humain) => apercuDeCarte(M, M[cote], { id: 'apercu', cle, qui, compte: M[cote].paquet.find(x => x.cle === cle && x.compte)?.compte });

/* Quand elle part, en trois mots : ses situations ; une carte de tous les pointages le dit d'un coup. */
const POINTAGES = ['mene', 'traine', 'egal'];
function quandPart(cle) {
  const l = situationsDe(cle), tous = POINTAGES.every(k => l.includes(k));
  return [...(tous ? ['à tout pointage'] : []), ...l.filter(k => !tous || ![...POINTAGES, 'sanstir'].includes(k)).map(k => SITUATIONS_DU_MATCH[k].quand)].join(' ou ');
}

/* ---------- avant le match ---------- */
const liste = l => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l.at(-1)}` : l[0] || '');
function leurSoir(M) {
  const X = M[autre(M.humain)], vues = leursCartesVues(M);
  return `Leur idée ce soir : <b>${esc(IDEES[X.deck.idee].nom)}</b>.${vues.length ? ` Tu as vu ${esc(liste(vues.map(x => CARTES[x.cle].nom)))}.` : ''}`;
}
/* L'idée, ses six cartes, ce que tu laisses aller. `ici` : la place ouverte à côté, à l'ordinateur. */
export function deckHtml(M, mug, ici = null) {
  const S = M[M.humain], D = S.deck, I = IDEES[D.idee], libres = placesLibres(S), actives = D.cartes.slice(0, libres), n = actives.filter(x => CARTES[x.cle].famille === I.famille).length;
  const place = (_, i) => {
    if (i >= libres) return `<div class="dk-carte dk-prise"><b>${esc(CARTES[S.maudites[i - libres]].nom)}</b><small>prend cette place ce soir</small></div>`;
    const x = D.cartes[i], attr = `data-a="deck-place" data-v="${i}"${ici == null ? '' : ` aria-pressed="${i === ici}"`}`;
    if (!x) return `<button type="button" class="dk-carte dk-vide" ${attr}>Choisir une carte</button>`;
    const o = option(M, x.cle, x.qui);
    return `<button type="button" class="dk-carte fam-${CARTES[x.cle].famille}" ${attr} aria-label="${esc(`${CARTES[x.cle].nom}, ${quandPart(x.cle)}. Changer`)}">${visage(o?.porteur, mug) || `<span class="pm-vis dk-ico">${CARTES[x.cle].ico}</span>`}<b>${esc(CARTES[x.cle].nom)}</b><small>${quandPart(x.cle)}</small><em>${enBref(o, x.cle).fx}</em></button>`;
  };
  // Le même tireur sur plusieurs cartes : leur défense le surveille (`REGLE.DEJA_SERVI`), l'écran le dit avant le match.
  const tireurs = actives.map(x => option(M, x.cle, x.qui)?.tireur).filter(Boolean), servi = tireurs.find((p, i) => tireurs.indexOf(p) !== i);
  const garde = servi ? `<b>${esc(nomCourt(servi))}</b> tire sur ${tireurs.filter(p => p === servi).length} cartes : surveillé, chaque chance de plus baisse de ${Math.round(100 * (1 - REGLE.DEJA_SERVI))} %. ` : '';
  const laisse = laisseAller(actives.map(x => x.cle)).map(k => SITUATIONS_DU_MATCH[k].reste);
  return `<div class="dk"><div class="dk-idees" role="group" aria-label="Ton idée ce soir">${Object.entries(IDEES).map(([k, x]) => `<button type="button" class="fam-${x.famille}" data-a="deck-idee" data-v="${k}" aria-pressed="${k === D.idee}">${esc(x.nom)}</button>`).join('')}</div>
    <div class="dk-idee fam-${I.famille}" aria-live="polite"><b>${esc(I.nom)}</b><p>${esc(I.dit)}</p><small>${n ? (n > 1 ? `${n} cartes ${I.couleur}s` : `1 carte ${I.couleur}`) : `Aucune carte ${I.couleur}`} sur ${libres}</small></div>
    <div class="dk-grille">${Array.from({ length: TAILLE_DU_DECK }, place).join('')}</div>
    <p class="dk-reste">${garde}${laisse.length ? `<b>Tu laisses aller :</b> ${esc(liste(laisse))}. ` : ''}${leurSoir(M)}</p></div>`;
}
/* Ce qui peut prendre cette place : la carte qui y est, puis les tiennes, la couleur de ton idée d'abord, la plus forte en premier. Le joueur nommé change son chiffre, jamais sa place. */
export function placeHtml(M, i, mug, pc = false) {
  const S = M[M.humain], D = S.deck, x = D.cartes[i], famille = IDEES[D.idee].famille, prises = D.cartes.map(y => y.cle);
  const ligne = (cle, o, ici) => {
    const b = enBref(o, cle);
    return `<button type="button" class="pm-carte fam-${CARTES[cle].famille}${ici ? ' pm-ici' : ''}" data-a="deck-carte" data-v="${cle}" aria-pressed="${ici}">${visage(o?.porteur, mug)}<span class="pm-nom"><b>${esc(CARTES[cle].nom)}${o?.forte ? ' ★' : ''}</b><small>${quandPart(cle)}</small></span>${b.fx ? `<em>${b.fx}</em>` : ''}</button>`;
  };
  const L = x ? porteursDeLaCarte(M, M.humain, x.cle) : [], porte = L.find(y => getPlayerKey(y.p) === x.qui) || L[0], o = x && (porte?.op || option(M, x.cle));
  const cout = /^−/.test(o?.cout || '') ? ` Coûte ${o.cout.slice(1)}.` : '', aucun = x && !L.length && CARTES[x.cle].badges ? ' Aucun joueur ne peut la porter ce soir.' : '';
  const joueurs = L.length > 1 ? `<div class="pm-qui" role="group" aria-label="Qui la joue"${pc ? '' : ` data-defile="joueurs-${x.cle}"`}>${L.map(y => `<button type="button" data-a="deck-qui" data-v="${esc(getPlayerKey(y.p))}" aria-pressed="${y === porte}">${visage(y.p, mug)}<b>${esc(nomCourt(y.p))}</b><small>${enBref(y.op, x.cle).fx}</small></button>`).join('')}</div>` : '';
  const tienne = x ? `${ligne(x.cle, o, true)}<p class="pm-detail" aria-live="polite">${esc((o?.texte || CARTES[x.cle].texte).replace(/([^.!?])$/, '$1.'))}${esc(cout)}${aucun}</p>${joueurs}` : '';
  const autres = [...new Set(S.paquet.map(y => y.cle))].filter(c => !prises.includes(c) && CARTES[c].sorte !== 'maudite').map(c => { const P = porteursDeLaCarte(M, M.humain, c)[0], op = P?.op || option(M, c); return { c, op, v: op && (P || !CARTES[c].badges) ? valeurDe(op) : -1 }; })
    .sort((a, b) => (CARTES[b.c].famille === famille) - (CARTES[a.c].famille === famille) || b.v - a.v);
  const corps = `${tienne}${autres.length ? `<h4>${x ? 'À sa place' : 'Tes cartes'}</h4>${autres.map(y => ligne(y.c, y.op, false)).join('')}` : ''}`, titre = x ? esc(CARTES[x.cle].nom) : 'Choisir une carte';
  if (pc) return `<h3>${titre}<small>${(autres.length > 1 ? `${autres.length} autres cartes` : `${autres.length} autre carte`)} à toi</small></h3><div class="pm-choix">${corps}</div>`;
  return `<div class="pm-voile" data-a="deck-fermer"></div><section class="pm-feuille" role="dialog" aria-modal="true" aria-label="${titre}"><header><h3>${titre}</h3><button type="button" class="pm-x" data-a="deck-fermer" aria-label="Fermer">✕</button></header>
    <div class="pm-choix" data-defile="deck-choix">${corps}</div></section>`;
}
/* À l'ordinateur, une place est toujours ouverte à droite ; au téléphone, seulement quand tu la touches. */
export const placeOuverte = (M, e) => Math.min(Math.max(0, placesLibres(M[M.humain]) - 1), Number.isInteger(e.vu?.k) ? e.vu.k : e.place || 0);
/* Les gestes, sur la mémoire de l'écran (`E`), le match préparé (`M`) et ce qui garde le deck (`R`, `R.deck`). Chaque idée retrouve les six cartes que tu lui avais laissées. */
export const gestesDuDeck = (E, M, R, garder) => {
  const mien = () => { const { idee, cartes } = M()[M().humain].deck, nommes = R().deck?.cartes || []; return { idee, cartes: cartes.map(({ cle }) => ({ cle, ...nommes.find(y => y.cle === cle) })) }; };
  const poser = change => { const d = mien(); change(d.cartes, placeOuverte(M(), E())); R().deck = d; garder(); };
  return {
    'deck-idee': idee => {
      const e = E(), d = mien(), S = M()[M().humain]; if (idee === d.idee || !IDEES[idee]) return;
      e.decks = { ...e.decks, [d.idee]: d }; e.vu = null; e.place = 0;
      R().deck = e.decks[idee] || { idee, cartes: deckDOffice(M(), S.c, S.paquet.map(x => x.cle), idee).cartes.map(({ cle }) => ({ cle })) }; garder();
    },
    'deck-place': i => { const e = E(); e.place = Number(i); e.vu = { k: e.place }; },
    'deck-carte': cle => poser((l, i) => { if (l[i]?.cle !== cle) l[i] = { cle }; }),
    'deck-qui': qui => poser((l, i) => { l[i] = { cle: l[i].cle, qui }; }),
    'deck-fermer': () => { E().vu = null; },
  };
};

/* ---------- pendant le match ---------- */
const pourcent = k => `${Math.round(100 * k)} %`;
/* Ton idée à la seconde du direct : combien de cartes l'ont nourrie, et ce que ça donne en ce moment. */
function ideeLue(S, t) {
  const pas = S.ideeAu.filter(x => x.t <= t + 1e-9).pop(), n = pas ? pas.n : 0, i = S.deck.idee;
  if (i === 'feu') return n ? `${(n > 1 ? `${n} chances ratées` : '1 chance ratée')} : la prochaine est ${pourcent(n * IDEE.FEU)} plus dangereuse` : 'il repart de zéro';
  if (!n) return 'pas encore commencé';
  if (i === 'usure') { const k = n * IDEE.SUIVENT * Math.min(1, Math.floor((t + 1e-7) / 20) / 2); return k ? `tes tirs +${pourcent(k)}` : 'ça va paraître en deuxième'; }
  if (i === 'trappe') return `leurs tirs −${pourcent(1 - pas.k)} jusqu'à la fin`;
  return t < pas.t + IDEE.MINUTES ? `tes tirs +${pourcent(IDEE.POUSSE - 1)}, encore ${mmss(pas.t + IDEE.MINUTES - t)}` : 'ton club a repris son souffle';
}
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
/* Chaque carte de ton deck partie ou retenue ce soir, dans l'ordre, avec la ligne qui dit ce qu'elle a donné. */
function cartesDuSoir(M) {
  const h = M.humain, dites = M.lignes.map(l => ({ t: l.t, v: verdictDe(l, h) })).filter(x => x.v);
  return M[h].cartesDuSoir.map((j, i, tous) => {
    const suite = tous.slice(i + 1).find(y => y.cle === j.cle && !y.raison), d = j.raison ? null : dites.find(x => x.v.cle === j.cle && x.t >= j.t - 1e-9 && (!suite || x.t < suite.t + 1e-9));
    return { ...j, min: Math.max(0, ...((j.option && j.option.effets) || []).map(e => e.min)), fin: d ? d.t : null, v: d ? d.v : null };
  });
}
const barre = (e, sur) => `<i class="pm-j${e < REGLE.SEUIL_A_BOUT ? ' bout' : e < 50 ? ' bas' : ''}${sur ? ' sur' : ''}"><b style="width:${Math.round(Math.max(0, Math.min(100, e)))}%"></b></i>`;
/*
 * LE DECK SOUS LA GLACE, à la seconde du direct : `X` = { mug, vif(c) }. Rend `surTemps(t)`, qui ne redessine que ce qui change. Rien ne se lit
 * d'avance : le sort d'une carte attend la seconde où le direct la règle. En pause, le banc des deux clubs et ses jambes se lisent dessous.
 */
export function suivreLeDeck(M, X) {
  const h = M.humain, soir = cartesDuSoir(M), presences = M.lignes.filter(l => l.sorte === 'presence');
  let zone = null, vu = '';
  const grande = (j, t) => {
    if (!j) return '';
    const v = j.fin != null && j.fin <= t + 1e-9 ? j.v : null, reste = j.min ? j.min - (t - j.t) : 0, court = !v && !j.raison && reste > 0;
    const mot = j.raison ? 'Pas partie' : v ? v.mot : court ? mmss(reste) : j.min ? 'Fini' : '';
    const dit = j.raison ? `Pas jouée : ${j.raison}` : v && v.texte ? v.texte : j.min ? tirsPendant(M, h, j.t, Math.min(t, j.t + j.min)) : j.option.texte;
    return `<div class="pm-grande fam-${CARTES[j.cle].famille}">${visage(j.qui, X.mug)}<div><small>${esc(SITUATIONS_DU_MATCH[j.moment] ? SITUATIONS_DU_MATCH[j.moment].nom : '')} · ta carte</small><b>${esc(CARTES[j.cle].nom)}</b><span>${esc(dit)}</span></div><em class="${v ? v.ton : ''}">${mot}</em></div>`;
  };
  const deck = M[h].deck, I = IDEES[deck.idee], passifs = M.lignes.filter(l => l.passif);
  /* Le relais : devant lui, les visages de ceux qui l'ont appelé, le premier d'abord. */
  const relayeurs = l => {
    const du = M[l.cote].passifsDuSoir, avant = [];
    for (let p = l.passif.fiche.appele; p; p = du.find(x => x.p === p)?.appele) avant.unshift(visage(p, X.mug));
    return avant.join('');
  };
  /* Le passif qui vient de partir, le tien ou le leur, deux minutes à la place de l'idée : le visage de celui qui l'a, son nom, ce qu'il fait. */
  const passif = t => {
    const l = passifs.filter(x => x.t <= t + 1e-9 && t - x.t < 2).pop();
    return l ? `<p class="ps-direct${l.cote === h ? '' : ' eux'}">${relayeurs(l)}${visage(l.passif.p, X.mug)}<span><b>${esc(l.passif.nom)}</b> ${esc(l.texte.replace(`${l.passif.nom} : `, ''))}</span></p>` : '';
  };
  const pastille = (x, t, ici) => {
    const L = soir.filter(j => j.cle === x.cle && j.t <= t + 1e-9), parties = L.filter(j => !j.raison && !(j.v && j.fin <= t + 1e-9 && j.v.mot === 'Pas partie')), but = L.some(j => j.v && j.v.mot === 'BUT' && j.fin <= t + 1e-9);
    const mot = but ? 'BUT' : parties.length > 1 ? `✓ ${parties.length}` : parties.length ? '✓' : L.length ? '–' : '·';
    return `<li class="fam-${CARTES[x.cle].famille}${ici ? ' ici' : ''}${but || parties.length ? ' fait' : ''}">${esc(CARTES[x.cle].nom)}<b>${mot}</b></li>`;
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
      const html = `${grande(ici, t)}${passif(t) || `<p class="dk-jauge fam-${I.famille}"><b>${esc(I.nom)}</b> ${esc(ideeLue(M[h], t))}</p>`}<ol class="pm-suite" aria-label="Tes cartes ce soir">${deck.cartes.slice(0, M[h].placesDuSoir).map(x => pastille(x, t, ici && ici.cle === x.cle)).join('')}</ol>${banc(t)}`;
      if (zone && html !== vu) { zone.innerHTML = html; vu = html; }
      return ici && !ici.raison && t < ici.t + ici.min ? h : null;
    },
    /* Les cartes des deux clubs au fil du match : les deux qui se jouent, puis ce que chacune a tenté, étouffé ou rendu. */
    lignes: () => M.lignes.flatMap((l, i) => {
      const e = { type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}` };
      if (l.sorte === 'paire') { const c = l.arret.cartes, dit = x => (x.sorte === 'carte' ? `<b>${esc(x.nom)}</b>` : 'sans carte'); return c[h].sorte === 'carte' || c[autre(h)].sorte === 'carte' ? [{ ...e, cote: null, pause: c[h].sorte === 'carte' ? 900 : 0, html: `<b class="live-jeu-mot">🃏 ${esc(l.texte)}</b> Toi : ${dit(c[h])} · eux : ${dit(c[autre(h)])}. ${esc(l.arret.texte || '')}` }] : []; }
      if (l.passif) return [{ ...e, passif: true, pause: 700, fort: !!l.but, html: `${relayeurs(l)}${visage(l.passif.p, X.mug)}<span><b>${esc(l.passif.nom)}</b><span>${esc(l.texte.replace(`${l.passif.nom} : `, ''))}</span></span>` }];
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
  const passifs = M[h].passifsDuSoir.filter(x => x.but).map(x => `${x.nom} (${nomCourt(x.p)})`);
  const j = (A.jetons || 0) + (A.prime || 0);
  const gain = serie ? `La série : ${serie.w}-${serie.l}` : [A.pts ? `+${pluriel(A.pts, 'point')}` : null, j ? `${j > 0 ? '+' : '−'}${Math.abs(j)} jetons` : null].filter(Boolean).join(' · ') || 'Rien au classement';
  return `<div class="live-carton ${A.gagne ? 'gagne' : 'perdu'}" role="status"><b>${A.gagne ? 'Victoire' : 'Défaite'} ${A.gf}-${A.ga}${A.ot ? ' en prolongation' : ''}</b><span>${esc(gain)}</span>`
    + (passifs.length ? `<span>Tes passifs qui ont marqué : ${esc(passifs.join(' · '))}</span>` : '')
    + `<span>${cartes.length ? `Tes cartes qui ont marqué : ${esc(cartes.join(' · '))}` : 'Aucune de tes cartes n\'a marqué ce soir'}</span></div>`;
}
