/*
 * L'ARRÊT DU MATCH À CARTES : QUI SAUTE, ET L'ÉLAN (V35 ; JP, 15 déc. 2026, sur cartes : *tu choisis qui saute* ; le momentum,
 * *les deux* : il fait lancer plus et, plein, il paie un point de budget).
 *
 *   QUI SAUTE   à un arrêt à forces égales, le trio nommé prend la mise en jeu, à tout coup ; la carte de badge offerte est
 *               portée par quelqu'un de l'unité nommée ; ne rien nommer ne déplace aucun dé (le même match, au but près).
 *   L'ÉLAN      une jauge de −100 à 100 qui perd la moitié de ce qu'elle vaut à chaque demi-vie ; un but la pousse vers celui
 *               qui marque ; pleine, elle paie un point de budget au prochain arrêt, puis retombe à zéro.
 *
 * Sans navigateur : le robot bâtisseur joue une run bêta, ses premiers soirs se rejouent au match à cartes.
 *
 *   LE VERDICT  à la seconde où ta carte se règle, son mot (But, Arrêt, Bloquée, Pas partie…) et son nom, dans la ligne sous la glace
 *               (V36 : rien d'écrit sur la glace ; essai_arret le voit à l'écran).
 *   ELLE REVIENT une carte qui a marqué ou fait son travail quitte la défausse pour le dessus du paquet.
 *   RÉGLÉ       en troisième période, à trois buts d'écart ou plus, plus aucun arrêt.
 *
 *   node scripts/check_arret.mjs          # SOIRS=8, GRAINE=7 ; une vingtaine de secondes
 */
import { exiger, informer, verdict } from './verdict.mjs';
import { jouerLaRun, enLisant, DONNEES } from './lib/run_robot.mjs';
import { ouvrirSeance, figer, entamerLeMatch, matchACartes, paquetDuMatch, budgetDuQuart, RUN } from '../js/run.js';
import { avancer, sauterAuMatch, elanDe, ELAN, REGLE, CARTES, pigeDe } from '../js/combat.js';
import { lignesDeCartes, brancherLArret, feuilleHtml, GESTES_DE_L_ARRET, tirsPendant } from '../js/arret.js';
const X = { esc: s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), mug: () => '', court: c => c, vif: () => '#000', E: null };
brancherLArret(X);

const SOIRS = Number(process.env.SOIRS || 8), GRAINE = Number(process.env.GRAINE || 7), ASSEZ = new Error('assez de soirs');
const gardes = [];
try { await jouerLaRun('malin', GRAINE, { beta: true, espion: (m, S) => { if (m !== 'soir') return; gardes.push(JSON.parse(JSON.stringify(figer(S)))); if (gardes.length >= SOIRS) throw ASSEZ; } }); } catch (e) { if (e !== ASSEZ) throw e; }
const ouvrir = R0 => { const S = ouvrirSeance(DONNEES, JSON.parse(JSON.stringify(R0))); entamerLeMatch(S, paquetDuMatch(S.R), S.R.charges || {}); return matchACartes(S); };
// Le total des cartes d'un club : sa pioche, sa main, sa défausse et ses cartes « une fois » jouées (`epuisees`, des clés) font son paquet. Aucune ne se perd.
const total = S => S.pioche.length + S.main.length + S.defausse.length + S.epuisees.length;
const empreinte = M => `${M.pointage.A}-${M.pointage.B}|${M.journal.lancers.length}|${M.des.length}|${M.arrets.length}`;

/* ---------- qui saute ---------- */
let nommes = 0, partis = 0, hors = 0, refaites = 0, refus = 0;
const pareils = [];
gardes.forEach((R0, n) => {
  // Le même soir deux fois par le même robot : rien de nommé, le match est le même.
  const [a, b] = [0, 1].map(() => { const M = ouvrir(R0), lire = enLisant(`arret:${n}`); for (let k = 0; !M.fini && k < 300; k++) avancer(M, lire(M)); return empreinte(M); });
  pareils.push(a === b);
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`arret:${n}`);
  for (let k = 0; !M.fini && k < 300; k++) {
    const u = k % 4, avant = M.attente.m[h].options.map(o => `${o.cle}${o.forte ? '*' : ''}`).join();
    const fait = sauterAuMatch(M, 'F', u);
    if (M.mineure) { if (fait) refus++; avancer(M, lire(M)); continue; }
    if (!fait) { avancer(M, lire(M)); continue; }
    const m = M.attente.m[h];
    if (m.toi.trio !== u) refus++;
    if (m.options.map(o => `${o.cle}${o.forte ? '*' : ''}`).join() !== avant) refaites++;
    // Une carte de badge offerte est portée par un attaquant du trio nommé, ou par un défenseur (la paire n'est pas nommée ici).
    for (const o of m.options) if (o.sorte === 'carte' && o.porteur && o.unite && o.unite.g === 'F' && o.unite.u !== u) hors++;
    const np = M.presences.length;
    avancer(M, 'coach');
    nommes++;
    const P = M.presences.slice(np).find(x => x[h] && x[h].sit === 'FE');
    if (P && P[h].u === u) partis++;
  }
});
exiger('sans rien nommer, le même soir se rejoue pareil', pareils.every(Boolean), `${pareils.filter(Boolean).length} soirs sur ${pareils.length}`);
exiger('le trio nommé prend la mise en jeu', nommes > 20 && partis === nommes, `${partis} fois sur ${nommes}`);
exiger('nommer un trio pendant une punition ne fait rien, et l\'arrêt dit le trio nommé', refus === 0, `${refus} écarts`);
exiger('une carte de badge offerte est portée par le trio nommé', hors === 0, `${hors} portées d'ailleurs`);
informer('arrêts où nommer un trio a changé les cartes offertes', `${refaites} sur ${nommes}`);

/* ---------- l'élan ---------- */
let bornes = true, versLeMarqueur = true, buts = 0, pleins = 0, payes = 0, retombes = 0;
gardes.forEach((R0, n) => {
  const M = ouvrir(R0), lire = enLisant(`elan:${n}`);
  let du = { A: false, B: false };
  for (let k = 0; !M.fini && k < 300; k++) {
    for (const c of ['A', 'B']) {
      if (M[c].elanPlein && !du[c]) { pleins++; du[c] = true; }
      if (du[c] && M.attente.m[c].budget === M[c].budget + 1) payes++;
    }
    const avant = { ...du };
    avancer(M, lire(M));
    for (const c of ['A', 'B']) if (avant[c] && !M[c].elanPlein) { du[c] = false; if (M.elans.some(e => e.v === 0)) retombes++; }
  }
  for (const e of M.elans) if (!(Math.abs(e.v) <= 100)) bornes = false;
  for (const b of M.journal.buts) { buts++; const i = M.elans.findIndex(e => e.t === b.instant); if (i < 0) continue; const d = M.elans[i].v - (i ? M.elans[i - 1].v * Math.pow(0.5, (M.elans[i].t - M.elans[i - 1].t) / ELAN.DEMI_VIE) : 0); if ((b.cote === 'A' ? d : -d) < -1e-9) versLeMarqueur = false; }
});
const M0 = { elans: [{ t: 10, v: 80 }], horloge: 10 };
exiger('l\'élan perd la moitié de ce qu\'il vaut à chaque demi-vie', Math.abs(elanDe(M0, 10 + ELAN.DEMI_VIE) - 40) < 1e-9 && elanDe(M0, 5) === 0, `${elanDe(M0, 10 + ELAN.DEMI_VIE)} après ${ELAN.DEMI_VIE} min`);
exiger('la jauge reste entre −100 et 100', bornes);
exiger('un but pousse l\'élan vers le club qui marque', buts > 10 && versLeMarqueur, `${buts} buts`);
exiger('plein, l\'élan paie un point de budget au prochain arrêt, puis retombe', pleins === 0 || (payes >= pleins && retombes >= pleins), `${pleins} fois plein, ${payes} payé, ${retombes} retombé`);
informer('jauges pleines', `${pleins} en ${gardes.length} soirs`);

/* ---------- le verdict, la carte qui revient, le match réglé ---------- */
let revenues = 0, doubles = 0, enRegle = 0, dits = 0, verdicts = 0, sansNom = 0, etrangers = 0;
const mots = {}, MOTS_DU_VERDICT = ['But', 'Arrêt', 'Bloquée', 'Pas partie', 'Gagnée', 'Ratée', 'Contré'], NOMS = new Set(Object.values(CARTES).map(d => d.nom));
gardes.forEach((R0, n) => {
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`suite:${n}`);
  for (let k = 0; !M.fini && k < 300; k++) {
    // Un arrêt offert en troisième à trois buts d'écart : le match réglé ne devait plus arrêter.
    if (M.horloge >= 40 && M.horloge < 60 && Math.abs(M.pointage.A - M.pointage.B) >= REGLE.REGLE_ECART) enRegle++;
    avancer(M, lire(M));
  }
  dits += M.lignes.filter(l => l.regle).length;
  for (const c of ['A', 'B']) {
    const S = M[c], ids = [...S.pioche, ...S.main, ...S.defausse].map(x => x.id);
    revenues += S.revenues; if (new Set(ids).size !== ids.length) doubles++;
  }
  for (const e of lignesDeCartes(M)) if (e.verdict) {
    // Un texte de la ligne sous la glace (V36) : un mot du jeu et le nom d'une vraie carte, jamais du HTML posé sur la patinoire.
    const v = e.verdict; verdicts++; if (!MOTS_DU_VERDICT.includes(v.mot) || !NOMS.has(v.nom) || /</.test(`${v.mot}${v.nom}${v.texte}`)) sansNom++; else mots[v.mot] = (mots[v.mot] || 0) + 1;
    const l = M.lignes[Number(e.cle.slice(1))]; if (l.cote !== h && !(l.contre && l.par)) etrangers++;
  }
});
exiger('en troisième, à trois buts d\'écart, plus aucun arrêt', enRegle === 0, `${enRegle} arrêts offerts, ${dits} matchs réglés dits dans le fil`);
exiger('une carte qui a servi revient sur le paquet, sans se dédoubler', revenues > 0 && doubles === 0, `${revenues} revenues en ${gardes.length} soirs, ${doubles} paquets à doublon`);
exiger('le verdict dit le mot et le nom de ta carte, en texte de la ligne, jamais la carte d\'en face', verdicts > 5 && sansNom === 0 && etrangers === 0, `${verdicts} verdicts : ${Object.entries(mots).map(([m, q]) => `${m} ${q}`).join(', ')}`);

/* ---------- le jeu qui n'a pas lieu : les jambes et la carte reviennent ---------- */
// Chaque pose naît déjà expirée : elle ne se joue jamais, le premier arrêt la rend. Le grand livre dit si le coût d'une carte de jeu
// (ou ce qu'elle donnait de jambes, un coût négatif) est revenu avec elle, au cran près.
let rendus = 0, rendusDonnes = 0, jambesPerdues = 0, nets = [];
gardes.forEach((R0, n) => {
  const M = ouvrir(R0), h = M.humain, lire = enLisant(`rendu:${n}`);
  for (const c of ['A', 'B']) M[c].poses = Object.assign([], { push(...xs) { for (const x of xs) x.expire = -1; return Array.prototype.push.apply(this, xs); } });
  // V36 : au lot épuré, seul le plombier coûte des jambes ; deux cartes qui en coûtent, en main, donnent de quoi juger.
  M[h].main.push({ id: `cout1:${n}`, cle: 'plombier' }, { id: `cout2:${n}`, cle: 'contre' });
  for (let k = 0; !M.fini && k < 300; k++) {
    const m = M.attente.m[h], cartes = m.options.filter(o => o.sorte === 'carte' && o.unite && o.carte), o = cartes.length ? cartes[k % cartes.length] : null;
    if (!o) { avancer(M, lire(M)); continue; }
    const n0 = M.livre.length, l0 = M.lignes.length, nom = CARTES[o.carte.cle].nom;
    avancer(M, o.cle);
    if (!M.lignes.slice(l0).some(l => l.rendu && l.cote === h && l.carte === nom)) continue;
    const e = M.livre.slice(n0).filter(x => x.c === h && x.g === 'F' && x.u === o.unite.u && (x.pourquoi === nom || x.pourquoi === 'rendu'));
    if (!e.some(x => x.pourquoi === nom)) continue;
    const net = e.reduce((a, x) => a + x.d, 0);
    rendus++; if (CARTES[o.carte.cle].cout < 0) rendusDonnes++; if (Math.abs(net) > 1e-9) { jambesPerdues++; nets.push(`${nom} ${net}`); }
  }
});
exiger('une carte de jeu dont la pose expire rend ses jambes avec elle', rendus >= 3 && jambesPerdues === 0, `${rendus} jeux non joués, ${jambesPerdues} sans leurs jambes ${nets.slice(0, 3).join(' ; ')}`);
informer('dont une carte qui donnait des jambes (coût négatif)', `${rendusDonnes}`);

/* Deux exemplaires de la même carte en main : en poser un n'en pose qu'un, la jumelle garde sa place dans la rangée, éteinte, et dit pourquoi. */
{
  // Le premier arrêt où une carte s'offre (V36 : une carte a un seul moment, le premier arrêt n'en offre pas toujours).
  const carteA = M => M.attente && M.attente.m[M.humain].options.find(y => y.sorte === 'carte' && y.carte);
  const M = (() => { for (const R0 of gardes) { const M = ouvrir(R0), lire = enLisant('jumelle'); for (let k = 0; !M.fini && k < 300 && !carteA(M); k++) avancer(M, lire(M)); if (carteA(M)) return M; } return null; })();
  const h = M.humain, S = M[h], m = M.attente.m[h], o = carteA(M);
  const html = pris => { X.E = { feuille: { sorte: 'moment', pris } }; return feuilleHtml(M); };
  const posees = s => (s.match(/<div class="cj-rangee"(.*)/s) || ['', ''])[1].split('aria-pressed="true"').length - 1, eteintes = s => (s.match(/<button type="button" class="cj-carte[^"]*"[\s\S]*?<\/button>/g) || []).filter(b => /class="cj-dos [^"]*morte/.test(b) && b.includes('sa jumelle est déjà choisie')).length;
  S.main.push({ id: 'jumelle', cle: o.carte.cle });
  const avant = html([]), apres = html([o.cle]);
  exiger('deux exemplaires en main : un seul se choisit, la jumelle reste à sa place, éteinte, et dit pourquoi', posees(avant) === 0 && posees(apres) === 1 && eteintes(avant) === 0 && eteintes(apres) === 1,
    `${posees(apres)} carte posée, ${eteintes(apres)} jumelle éteinte`);
}

/* APRÈS L'ARRÊT (V36, tranche 4) : la carte jouée reste en jeu jusqu'au prochain arrêt (son nom, sa face, la durée de son effet) ; jouer sans carte n'en garde aucune. */
{
  // Le premier soir qui offre une carte à effet (le vestiaire du robot change avec le repêchage : un seul soir fixe finissait sans en offrir).
  const aEffet = M => M.attente && M.attente.m[M.humain].options.some(y => y.sorte === 'carte' && (y.effets || []).length);
  const M = (() => { for (const R0 of gardes.slice(1)) { const M = ouvrir(R0); for (let k = 0; !M.fini && k < 60 && !aEffet(M); k++) avancer(M, 'coach'); if (aEffet(M)) return M; } return ouvrir(gardes[1]); })(), h = M.humain;
  const m = M.attente.m[h], o = m.options.find(y => y.sorte === 'carte' && (y.effets || []).length) || m.options.find(y => y.sorte === 'carte');
  X.rendre = () => {}; X.E = { M, feuille: { sorte: 'moment', pris: o ? [o.cle] : [] } };
  GESTES_DE_L_ARRET.jouer();
  const J = X.E.enJeu, c = J && J.cartes[0], duree = o ? Math.max(0, ...(o.effets || []).map(x => x.min || 0), o.bulle || 0) : 0;
  X.E.feuille = { sorte: 'moment', pris: [] }; if (M.attente) GESTES_DE_L_ARRET.jouer();
  exiger('la carte jouée reste en jeu jusqu\'au prochain arrêt, sa durée avec elle ; sans carte, rien', !!o && !!c && c.nom === o.nom.replace(/ ★$/, '') && c.duree === duree && X.E.enJeu === null, o ? `${c ? `${c.nom}, ${c.duree} min` : 'rien gardé'} ; puis sans carte : ${X.E.enJeu ? 'encore en jeu' : 'rien'}` : 'aucune carte offerte');
}

/* LE VERDICT D'UNE CARTE DE TIRS (V36, les retouches de l'arrêt) : jouée, elle porte ses tirs ; finie, elle dit les tirs de chaque club et les buts pendant sa durée,
   comptés au journal du match. */
{
  const tirsDe = M => M.attente && M.attente.m[M.humain].options.find(y => y.sorte === 'carte' && (y.effets || []).length && !y.part);
  const M = (() => { for (const R0 of gardes) { const M = ouvrir(R0); for (let k = 0; !M.fini && k < 40 && !tirsDe(M); k++) avancer(M, 'coach'); if (tirsDe(M)) return M; } return ouvrir(gardes[0]); })(), h = M.humain, tirs = () => tirsDe(M);
  const o = tirs(); X.rendre = () => {}; X.E = { M, feuille: { sorte: 'moment', pris: o ? [o.cle] : [] } };
  if (o) GESTES_DE_L_ARRET.jouer();
  const c = X.E.enJeu && X.E.enJeu.cartes[0], t0 = X.E.enJeu ? X.E.enJeu.t : 0;
  for (let n = 0; !M.fini && n < 60 && M.horloge < t0 + (c ? c.duree : 0); n++) avancer(M, 'coach');
  const L = M.journal.lancers.filter(l => l.instant >= t0 - 1e-9 && l.instant <= t0 + (c ? c.duree : 0) + 1e-9 && !l.retire);
  const attendu = c ? `Tirs ${L.filter(l => l.cote === h).length}–${L.filter(l => l.cote !== h).length}${L.some(l => l.but) ? ` · ${L.filter(l => l.but).length} but${L.filter(l => l.but).length > 1 ? 's' : ''}` : ''}` : '';
  const dit = c ? tirsPendant(M, h, t0, t0 + c.duree) : '';
  exiger('une carte de tirs a son verdict : les tirs de chaque club et les buts pendant sa durée', !!o && !!c && c.tirs === true && dit === attendu && /^Tirs \d+–\d+/.test(dit), o ? `${o.nom} : « ${dit} » sur ${c ? c.duree : 0} min` : 'aucune carte de tirs offerte en 80 arrêts');
}

/* TOURNER LA PAGE SUR LA CARTE CHOISIE (V36, tranche 4) : « Changer », à côté d'une carte qui attend (« Mon paquet »), la choisit pour tourner la page — la sienne, pas
   la plus vieille —, son dos dit « Touche : tourner la page » ; jouée, elle va à la défausse et une carte se pige. */
{
  const M = ouvrir(gardes[0]), h = M.humain, S = M[h];
  let k = 0; const tournables = () => M.attente.m[h].options.filter(y => y.sorte === 'geste');
  while (!M.fini && k++ < 80 && tournables().length < 2) avancer(M, 'coach');
  const pages = tournables(), cible = pages[pages.length - 1], carte = cible && S.main.find(c => c.id === cible.carteId);
  X.rendre = () => {}; X.E = { M, feuille: { sorte: 'moment', pris: [] } };
  X.E.feuille = { sorte: 'main' }; const offerts = cible ? (feuilleHtml(M).match(/data-a="tourner"/g) || []).length : 0;
  if (cible) GESTES_DE_L_ARRET.tourner(`c:${cible.carteId}`);
  const pris = (X.E.feuille.pris || []).slice(), dos = cible ? feuilleHtml(M) : '', main0 = S.main.length;
  if (cible) avancer(M, pris);
  exiger('une carte qui attend, « Changer » touché, se tourne elle-même : elle va à la défausse, une carte se pige à sa place',
    pages.length >= 2 && offerts === pages.length && JSON.stringify(pris) === JSON.stringify([cible.cle]) && /Touche : tourner la page/.test(dos) && S.defausse.includes(carte) && !S.main.includes(carte),
    cible ? `${pages.length} pages offertes, la dernière choisie (${CARTES[cible.carteTournee].nom}) ; ${pris.join(', ')} ; main ${main0} → ${S.main.length}` : 'aucun arrêt à deux pages en 80');
}

/* La carte rendue ne se dédouble pas : déjà en main (la défausse rebrassée, la carte repigée avant l'expiration), elle n'est pas remise sur le paquet.
   Elle peut quitter la main par la règle A (JP, 22 déc. 2026) : la pige ciblée la porte à sept, et la plus vieille carte qui ne se joue
   pas - celle-ci, la première de la main - est cédée à la défausse (`S.cedees`). Jamais perdue : le total des cartes ne bouge pas. */
{
  const M = ouvrir(gardes[0]), S = M[M.humain];
  if (!S.main.length) S.main.push(S.pioche.pop());
  const carte = S.main[0], t0 = total(S), cedees0 = S.cedees || 0;
  S.poses.push({ S, sorte: 'chance', acteur: null, origine: 'carte', nom: 'La carte repigée', carte, expire: -1, paye: null, p: 0, cq: { tireur: null, q: 1, pMax: 1, cle: carte.cle } });
  avancer(M, M.attente.m[M.humain].options[0].cle);
  const ids = [...S.pioche, ...S.main, ...S.defausse].map(x => x.id), cedee = S.defausse.includes(carte) && (S.cedees || 0) === cedees0 + 1;
  exiger('une carte rendue déjà en main ne se remet pas sur le paquet : elle reste en main, ou la main à sept la cède à la défausse ; aucune carte perdue',
    S.rendues >= 1 && (S.main.includes(carte) || cedee) && !S.pioche.includes(carte) && new Set(ids).size === ids.length && total(S) === t0 && t0 === S.paquet.length,
    `rendues ${S.rendues}, en main ${S.main.includes(carte)}, cédée ${cedee}, au paquet ${S.pioche.includes(carte)} ; ${total(S)} cartes pour ${t0}, paquet ${S.paquet.length}`);
}
/* LE BUDGET QUI MONTE (JP, 14 et 19 déc. 2026 ; RUN.BUDGET_DU_QUART) : le même soir, rejoué à chaque quart, donne à ton club le budget du quart et laisse
   REGLE.BUDGET au club d'en face ; le robot ne dépense jamais plus que l'arrêt n'offre ; le premier arrêt dit le budget monté, les suivants non. */
{
  const B = RUN.BUDGET_DU_QUART, marches = B.slice(1).map((b, i) => b - B[i]);
  exiger('le budget part de celui de la règle, ne baisse jamais, et monte d\'un point à la fois ; les séries gardent celui du dernier quart',
    B[0] === REGLE.BUDGET && marches.every(d => d === 0 || d === 1) && budgetDuQuart({ series: {}, quart: { n: 0 } }) === B[B.length - 1], `${B.join(', ')} ; en séries ${budgetDuQuart({ series: {}, quart: { n: 0 } })}`);
  const vus = [], ecarts = [], depenses = [], dits = [], piges = [], pigesFaux = [];
  B.forEach((b, n) => {
    const R0 = JSON.parse(JSON.stringify(gardes[2])); R0.quart.n = n;
    const M = ouvrir(R0), h = M.humain, o = h === 'A' ? 'B' : 'A', lire = enLisant(`budget:${n}`);
    vus.push(`${M[h].budget}/${M[o].budget}`);
    if (M[h].budget !== b || M[o].budget !== REGLE.BUDGET) ecarts.push(`quart ${n + 1} : ${M[h].budget} pour ${b}`);
    // LA PIGE SUIT LE BUDGET (JP, 19 déc. 2026 : budget + une carte à la pige) : une carte de plus par point, la main à MAIN_MAX au plus ; le leur à REGLE.PIGE.
    if (pigeDe(M[h]) !== REGLE.PIGE + b - REGLE.BUDGET || pigeDe(M[o]) !== REGLE.PIGE) pigesFaux.push(`quart ${n + 1} : ${pigeDe(M[h])}/${pigeDe(M[o])}`);
    let max = 0, pigees = [];
    for (let k = 0; !M.fini && k < 300; k++) {
      const m = M.attente.m[h];
      if (m.budget !== M[h].budget + (M[h].elanPlein ? 1 : 0)) ecarts.push(`quart ${n + 1}, arrêt ${k} : ${m.budget} offerts`);
      if (k < 2) { X.E = { M, feuille: { sorte: 'moment', pris: [] } }; const dit = /ton budget : \d+ points, \d+ pigées/.test(feuilleHtml(M)); if (dit !== (k === 0 && b > REGLE.BUDGET)) dits.push(`quart ${n + 1}, arrêt ${k + 1} : ${dit ? 'dit' : 'muet'}`); }
      // Deux arrêts par quart, la main ramenée à deux cartes (les autres sous le paquet) et le coach qui joue sans carte : la pige se compte sans main pleine.
      const vide = k === 3 || k === 6;
      if (vide) M[h].pioche.unshift(...M[h].main.splice(2));
      const choix = vide ? 'coach' : lire(M), prix = [choix].flat().map(c => m.options.find(y => y.cle === c)).filter(y => y && y.sorte === 'carte').reduce((a, y) => a + (y.prix || 0), 0);
      if (prix > m.budget) ecarts.push(`quart ${n + 1} : ${prix} dépensés pour ${m.budget}`);
      max = Math.max(max, prix);
      const avant = new Set(M[h].main.map(x => x.id));
      avancer(M, choix);
      // Les cartes neuves en main à l'arrêt suivant : la pige, quand la main n'est pas pleine (une carte rendue retourne au paquet, pas en main).
      // Plus une par la pige ciblée (la règle A, JP, 22 déc. 2026) quand rien de la pige ne se jouait : elle est alors la seule carte jouable
      // de la main, et elle est neuve. Le total des cartes ne bouge pas.
      const neuves = M[h].main.filter(x => !avant.has(x.id)), jouables = M.attente ? M.attente.m[h].options.filter(o => o.sorte === 'carte') : [];
      const ciblee = REGLE.PIGE_CIBLEE && neuves.length === pigeDe(M[h]) + 1 && jouables.length === 1 && neuves.includes(jouables[0].carte);
      if (vide && !M.fini && M.attente) { pigees.push(neuves.length); if (neuves.length !== pigeDe(M[h]) && !ciblee) pigesFaux.push(`quart ${n + 1}, arrêt ${k + 1} : ${neuves.length} pigées pour ${pigeDe(M[h])}`); }
      if (total(M[h]) !== M[h].paquet.length) pigesFaux.push(`quart ${n + 1}, arrêt ${k + 1} : ${total(M[h])} cartes pour un paquet de ${M[h].paquet.length}`);
      if (M[h].main.length > REGLE.MAIN_MAX) pigesFaux.push(`quart ${n + 1} : main à ${M[h].main.length}`);
    }
    depenses.push(max); piges.push(pigees.length ? `${pigees[0]}×${pigees.length}` : '—');
  });
  exiger('chaque quart donne son budget à ton club, REGLE.BUDGET au leur, et le robot n\'en dépense jamais plus', ecarts.length === 0, ecarts.slice(0, 3).join(' ; ') || `toi/eux, quart par quart : ${vus.join(' · ')}`);
  exiger('le premier arrêt dit le budget monté, les suivants n\'en disent rien', dits.length === 0, dits.join(' ; ') || 'dit au premier arrêt des quarts où il dépasse la règle');
  exiger('la pige suit le budget : une carte de plus par point gagné (et une de la pige ciblée quand rien ne se joue), la main à 7 au plus, aucune carte perdue ; la leur reste à 2', pigesFaux.length === 0, pigesFaux.slice(0, 3).join(' ; ') || `cartes pigées par arrêt, quart par quart : ${piges.join(' · ')}`);
  informer('le plus dépensé en un arrêt par le robot, quart par quart', depenses.join(' · '));
}
verdict();
