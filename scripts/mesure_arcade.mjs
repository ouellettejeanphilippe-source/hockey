/*
 * MOINS ARCADE, MESURÉ AVEC UN JOUEUR HUMAIN SIMULÉ (V39 ; docs/refonte-v39-sur-glace-complet.md, § 0 et § 3). JP, 20 déc.
 * 2026 : *c'est pas 93 % des passes quand c'est un humain, vise pas trop la perfection, ça doit feel right, pas l'être*.
 * Des matchs de 3 × 2 min, les clubs égaux de check_possession : TOI (le club A, tenu par le joueur simulé de
 * scripts/lib/joueur_glace.mjs ; ses quatre coéquipiers à l'IA) contre EUX (l'IA). Chaque compte est PAR CLUB ET PAR MATCH :
 * un match de Sur glace joue un match entier (§ 3.1). Les fourchettes sont crédibles, pas des cibles au chiffre près (§ 0) ;
 * le dernier mot est au feel de JP.
 *
 *   les échappées      le porteur passé le centre, personne entre lui et le gardien, le plus près à 3 m dans son dos (une
 *                      par possession) ; ACCORDÉES par chaque club : celles de l'IA en défense sont ce que la tranche 2 juge
 *   les tirs           au but, % d'arrêts, buts ; la part des tirs tentés de l'enclave ; les retours (un tir dans les 2 s
 *                      d'un arrêt sans gel)
 *   les passes         réussies (reprises par un coéquipier), de chaque club
 *   les chutes         les contacts qui renversent ; les mises en échec voulues et la part qui renverse
 *   le rythme          la durée d'une possession, les changements de possession par minute de jeu
 *
 *   node scripts/mesure_arcade.mjs        (ARCADE_MATCHS, 10 par défaut ; une minute et demie ; IA=1 : l'IA contre l'IA)
 */
import { borne, informer, verdict } from './verdict.mjs';
import { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { joueurHumain } from './lib/joueur_glace.mjs';

// HUMAIN=patient : l'humain simulé qui garde la rondelle chez eux 2 à 3 s (scripts/lib/joueur_glace.mjs) ; le fonceur sinon
const HUMAIN = process.env.HUMAIN || 'fonceur';
const N = +(process.env.ARCADE_MATCHS || 10), IA = process.env.IA === '1', PAS = 1 / 120;
const hyp = Math.hypot;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const par = () => ({ echappees: 0, auBut: 0, buts: 0, arrets: 0, tentes: 0, enclave: 0, retours: 0, passes: 0, passesOk: 0, sautille: 0, contacts: 0, renverses: 0, voulues: 0, voulRenv: 0,
  // LE SOUTIEN (la revue au doigt, 21 déc. 2026) : les hors-jeu sifflés, dont ceux d'un coéquipier de l'IA (pas celui que tu tiens) ;
  // les passes reçues dans l'enclave ; les tirs de la pointe (à moins de 5 m de leur bleue, dans leur zone)
  horsjeu: 0, horsjeuIA: 0, recuesEnclave: 0, pointe: 0, surReception: 0 });
// quand tu portes la rondelle dans leur zone (un pas sur douze) : tes coéquipiers dans la zone, démarqués (personne à 2,5 m, la ligne
// de passe libre à 1,3 m), et les pas où aucun ne l'est
const ZONE = { pas: 0, dedans: 0, demarques: 0, aucun: 0 };
// … et selon le temps depuis que tu l'as dans leur zone : à 1 s et plus, 2 s et plus, 3 s et plus
const APRES = [1, 2, 3].map(s => ({ s, pas: 0, dedans: 0, demarques: 0 }));
let zoneDepuis = null, recue = null;
const libre = (p, m, adv) => adv.every(o => { const dx = m.x - p.x, dy = m.y - p.y, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((o.x - p.x) * dx + (o.y - p.y) * dy) / L2)); return hyp(o.x - p.x - k * dx, o.y - p.y - k * dy) > 1.3; });
const S = { A: par(), B: par(), jeu: 0, chgt: 0, poss: [] };
const DEBUT = +(process.env.ARCADE_DEBUT || 0);   // ARCADE_DEBUT=20 : les matchs de 20 à 20 + N (une mesure en deux processus)
for (let g = DEBUT; g < DEBUT + N; g++) {
  const e = nouveauMatch({ graine: `arcade-${g}`, A: club('TOI', 100), B: club('EUX', 200), periode: 120, humain: IA ? null : 'A', ia: decisionIA });
  // STRATEGIE=trappe (ou equilibree, defensive, echecAvant ; js/glace-ia.js `STRATEGIES`) : celle des deux clubs, l'Équilibrée sinon
  if (process.env.STRATEGIE) for (const eq of ['A', 'B']) e.equipes[eq].strategie = process.env.STRATEGIE;
  const robot = joueurHumain(`humain-${g}`, HUMAIN);
  const qui = id => e.patineurs.find(p => p.id === id);
  let P = null, echappee = false, arretSansGel = -9, passe = null, k = 0;
  while (!e.match.fini && k < 120 * 60 * 25) {
    k++;
    const ev = avancer(e, IA ? {} : robot(e, 'A'), PAS);
    for (const v of ev) {
      if (v.type === 'but' && v.equipe) { S[v.equipe].buts++; S[v.equipe].auBut++; }
      if (v.type === 'arret') { const tireur = v.equipe === 'A' ? 'B' : 'A'; S[tireur].arrets++; S[tireur].auBut++; if (!v.gele) arretSansGel = e.t; }
      if (v.type === 'echec') { const s = qui(v.qui); if (!s) continue; const c = S[s.equipe]; c.contacts++; if (v.fort) c.renverses++; if (v.voulue) { c.voulues++; if (v.fort) c.voulRenv++; } }
      if (v.type === 'passe') { const s = qui(v.qui); if (s) { S[s.equipe].passes++; passe = s.equipe; } }
      if (v.type === 'horsjeu') { const c = S[v.equipe]; if (c) { c.horsjeu++; if (v.qui !== e.controles[v.equipe]) c.horsjeuIA++; } }
      if (v.type === 'sautille') { const s = qui(v.qui); if (s) S[s.equipe].sautille++; }
      if (v.type === 'tir' && !v.fond) {
        const s = qui(v.qui); if (!s) continue;
        const c = S[s.equipe], a = e.equipes[s.equipe].attaque, d = hyp(a * LIGNE_BUT - s.x, s.y);
        c.tentes++; if (d < 9 && Math.abs(s.y) < 4.5) c.enclave++; if (e.t - arretSansGel < 2) c.retours++;
        if (s.x * a > BLEUE && s.x * a < BLEUE + 5) c.pointe++;
        if (recue && recue.id === s.id && e.t - recue.t < 0.6 && s.x * a > BLEUE) c.surReception++;
      }
      if (v.type === 'prise') {
        const s = qui(v.qui); if (!s) continue;
        if (passe) { if (passe === s.equipe) { recue = { id: s.id, t: e.t }; S[s.equipe].passesOk++; const a = e.equipes[s.equipe].attaque; if (hyp(a * LIGNE_BUT - s.x, s.y) < 9 && Math.abs(s.y) < 4.5) S[s.equipe].recuesEnclave++; } passe = null; }
        if (P && P.eq !== s.equipe) { S.chgt++; S.poss.push(e.t - P.t); P = null; }
        if (!P) { P = { eq: s.equipe, t: e.t }; echappee = false; }
      }
      if (['but', 'gel', 'horsjeu', 'degagement', 'vitre', 'punition', 'periode', 'fin', 'butRefuse'].includes(v.type)) { if (P) S.poss.push(e.t - P.t); P = null; passe = null; }
    }
    if (!e.enJeu || e.mej || e.arret || e.match.ronde) continue;
    S.jeu += PAS;
    const R = e.rondelle, porteur = R.porteur ? qui(R.porteur) : null;
    const tienChezEux = !IA && porteur && porteur.id === e.controles.A && porteur.x * e.equipes.A.attaque > BLEUE;
    zoneDepuis = tienChezEux ? (zoneDepuis ?? e.t) : null;
    if (tienChezEux && k % 12 === 0) {
      const a = e.equipes.A.attaque, adv = surGlace(e, 'B'), F = surGlace(e, 'A').filter(m => m !== porteur);
      const dedans = F.filter(m => m.x * a > BLEUE), dem = dedans.filter(m => Math.min(...adv.map(o => hyp(o.x - m.x, o.y - m.y))) > 2.5 && libre(porteur, m, adv));
      ZONE.pas++; ZONE.dedans += dedans.length; ZONE.demarques += dem.length; if (!dem.length) ZONE.aucun++;
      for (const q of APRES) if (e.t - zoneDepuis >= q.s) { q.pas++; q.dedans += dedans.length; q.demarques += dem.length; }
    }
    if (P && porteur && porteur.equipe === P.eq && !echappee) {
      const a = e.equipes[P.eq].attaque;
      if (porteur.x * a > 0 && porteur.x * a < LIGNE_BUT - 3) {
        const adv = surGlace(e, P.eq === 'A' ? 'B' : 'A');
        if (!adv.some(o => o.x * a > porteur.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - porteur.x, o.y - porteur.y))) > 3) { echappee = true; S[P.eq].echappees++; }
      }
    }
  }
}

const m = x => x / N, f1 = x => (Math.round(x * 10) / 10).toLocaleString('fr-CA'), pc = x => `${Math.round(100 * x)} %`;
const poss = S.poss.filter(d => d > 0.05);
const lig = (mot, f) => informer(mot, `toi ${f(S.A)} · eux ${f(S.B)}`);
informer(`${N} matchs de 3 × 2 min, ${IA ? 'l\'IA contre l\'IA' : 'toi (le joueur simulé) contre l\'IA'}`, `${f1(S.jeu / 60)} min de jeu`);
lig('échappées, par match', c => f1(m(c.echappees)));
lig('tirs au but, par match ; buts ; % d\'arrêts du gardien d\'en face', c => `${f1(m(c.auBut))} ; ${f1(m(c.buts))} ; ${(c.arrets / Math.max(1, c.auBut)).toFixed(3).replace('0.', ',')}`);
lig('tirs tentés de l\'enclave ; retours', c => `${pc(c.enclave / Math.max(1, c.tentes))} ; ${pc(c.retours / Math.max(1, c.tentes))}`);
lig('passes, par match ; réussies ; réceptions qui sautillent', c => `${f1(m(c.passes))} ; ${pc(c.passesOk / Math.max(1, c.passes))} ; ${f1(m(c.sautille))}`);
lig('contacts qui renversent, par match ; échecs voulus ; qui renversent', c => `${f1(m(c.renverses))} ; ${f1(m(c.voulues))} ; ${pc(c.voulRenv / Math.max(1, c.voulues))}`);
lig('le soutien : hors-jeu par match (dont un coéquipier de l\'IA) ; passes reçues dans l\'enclave ; tirs sur réception ; tirs de la pointe', c => `${f1(m(c.horsjeu))} (${f1(m(c.horsjeuIA))}) ; ${f1(m(c.recuesEnclave))} ; ${f1(m(c.surReception))} ; ${f1(m(c.pointe))}`);
if (!IA) informer(`l'humain simulé : ${HUMAIN}`, `${N} matchs`);
if (!IA) for (const q of APRES) informer(`toi qui l'as dans leur zone depuis ${q.s} s ou plus : tes coéquipiers dans la zone ; démarqués`, `${(q.dedans / Math.max(1, q.pas)).toFixed(2)} ; ${(q.demarques / Math.max(1, q.pas)).toFixed(2)} (${q.pas} pas)`);
if (!IA) informer('toi qui portes dans leur zone : tes coéquipiers dans la zone ; démarqués ; le temps sans aucun démarqué', `${(ZONE.dedans / Math.max(1, ZONE.pas)).toFixed(2)} ; ${(ZONE.demarques / Math.max(1, ZONE.pas)).toFixed(2)} ; ${pc(ZONE.aucun / Math.max(1, ZONE.pas))} (${ZONE.pas} pas)`);
informer('le rythme : une possession, en moyenne ; changements de possession par minute de jeu', `${f1(poss.reduce((t, d) => t + d, 0) / Math.max(1, poss.length))} s ; ${f1(S.chgt / (S.jeu / 60))}`);

// LES FOURCHETTES (§ 0 : crédibles, jamais au chiffre près). La tranche 2 (20 déc. 2026, 24 matchs) : les échappées que
// l'IA accorde à ton club, 3,6 → 2,2 par match (JP : *environ 1* ; le reste attend le patin de l'agent de la physique) ;
// celles que ton club accorde, 5,3 → 3,2 : le joueur simulé chasse et ne se replie jamais, comme beaucoup d'humains.
const T = { A: S.A, B: S.B };
borne('les échappées que l\'IA accorde à ton club, par match (JP : environ 1 ; 3,6 avant la V39)', m(T.A.echappees), 0, 2.6);
// celles que ton club accorde se lisent sans borne : c'est le joueur simulé qui ne se replie jamais, pas le jeu (3 à 5 par match)
informer('les échappées que ton club accorde (tes coéquipiers à l\'IA, toi qui chasses), par match (5,3 avant la V39)', f1(m(T.B.echappees)));
borne('les buts de chaque club, par match (JP, 18 déc. : deux à trois)', (m(T.A.buts) + m(T.B.buts)) / 2, 1.5, 3.5);
// La tranche 3 (20 déc. 2026, 24 matchs) : les passes réussies, toi 89 → 79 %, l'IA 92 → 88 % (la LNH : environ 73 % ; JP : *pas 93 %*).
borne('les passes réussies de ton club (le joueur simulé)', T.A.passesOk / Math.max(1, T.A.passes), 0.7, 0.88);
borne('les passes réussies de l\'IA', T.B.passesOk / Math.max(1, T.B.passes), 0.72, 0.9);
// La tranche 4 (20 déc. 2026) : la collision de course ne renverse plus ; l'échec voulu renverse environ 20 % du temps (JP).
const voul = T.A.voulues + T.B.voulues, renv = T.A.voulRenv + T.B.voulRenv;
borne('les joueurs renversés sans le bouton d\'élan (une collision de course), par match', m(T.A.renverses - T.A.voulRenv + T.B.renverses - T.B.voulRenv), 0, 0);
borne('les échecs voulus qui renversent, les deux clubs (JP : environ 20 %)', renv / Math.max(1, voul), 0.12, 0.32);
// LE SOUTIEN (21 déc. 2026, la revue au doigt), sur 40 matchs, avant → après les correctifs. Le fonceur : tes hors-jeu 1,85 → 1,6
// par match, tes coéquipiers dans leur zone quand tu y portes 0,70 → 0,92, les passes que l'IA reçoit dans l'enclave 2,2 → 3,35.
// Le patient (HUMAIN=patient) : tes coéquipiers dans la zone après 1 s de possession 0,84 → 1,56, après 2 s 1,04 → 2,05 ; les passes
// que tu fais recevoir dans l'enclave 4,75 → 8,1 par match.
const zoneApres = s => { const q = APRES.find(x => x.s === s); return q.dedans / Math.max(1, q.pas); };
if (!IA && HUMAIN === 'fonceur') {
  borne('le soutien : les hors-jeu de ton club, par match', m(T.A.horsjeu), 0, 2.2);
  borne('le soutien : tes coéquipiers dans leur zone quand tu y portes la rondelle', ZONE.dedans / Math.max(1, ZONE.pas), 0.8, 4);
  borne('le soutien : les passes que l\'IA reçoit dans l\'enclave, par match', m(T.B.recuesEnclave), 2.6, 6);
}
if (!IA && HUMAIN === 'patient') {
  borne('le soutien : tes coéquipiers dans leur zone, toi qui l\'y as depuis 1 s', zoneApres(1), 1.25, 4);
  borne('le soutien : … depuis 2 s', zoneApres(2), 1.6, 4);
  borne('le soutien : les passes que tu fais recevoir dans l\'enclave, par match', m(T.A.recuesEnclave), 6, 14);   // 7,6 à 8,1 sur 40 matchs, 6,5 sur les 10 par défaut
}
verdict(`Sur glace - moins arcade (${IA ? 'IA contre IA' : 'avec un joueur simulé'})`);
