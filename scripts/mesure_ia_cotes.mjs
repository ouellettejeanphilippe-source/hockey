/*
 * SUR GLACE - L'IA QUI LIT LES COTES, MESURÉE SUR DE VRAIS CLUBS (le lot 5 du branchement des cotes, la défense ; JP, 21 déc.
 * 2026 : *améliorer le AI et positionnement, selon les côtés off et def* ; sur carte : « Les six, défense d'abord »,
 * « Modérée », la moyenne « à part, après son essai »). Des paires de vrais clubs (une par saison tirée, bâtis comme l'écran
 * les bâtit : scripts/lib/clubs_glace.mjs), chacune jouée deux fois sur les mêmes graines :
 *
 *   les cotes    l'IA lit les cotes de chacun (`s.p.cotes`, js/physique.js) ;
 *   neutres      toutes les cotes que l'IA lit à 10 : l'IA d'avant le lot 5, à l'identique (un 10 joue comme avant).
 *
 * Deux cas : l'IA contre l'IA, et l'humain simulé (scripts/lib/joueur_glace.mjs) qui tient le club A, ses coéquipiers à l'IA.
 * On lit, par cas :
 *
 *   les buts      par club et par match ; avec l'humain, les siens et ceux de l'IA ;
 *   les échappées celles que chaque club accorde (la définition de mesure_arcade) ;
 *   revenir       la part du temps où un avant de l'IA est entre le porteur adverse et son filet, le porteur dans sa moitié,
 *                 par tiers de Défense de l'avant (≤ 8, 9 à 12, ≥ 13) ;
 *   contenir      les tirs de l'enclave accordés par match, selon la Défense moyenne des défenseurs du club (tiers) ;
 *   l'homme       la part des tirs de l'enclave dans les tirs d'un tireur, par tiers de son Tir ;
 *   les clubs     chaque club, par match : la Défense moyenne de ses patineurs, et ce qu'il accorde (les tirs de l'enclave,
 *                 les échappées, les buts) ; rangés en trois tiers de clubs (les moins défensifs, le milieu, les plus
 *                 défensifs). Avec l'humain, ses buts contre chaque tiers de clubs de l'IA.
 *
 *   node scripts/mesure_ia_cotes.mjs      (PAIRES 30, MATCHS 2 par paire, cas et mode ; CAS=ia ou humain ; PARTIE=0/2 ;
 *                                          SORTIE=f.json garde les comptes, RELIRE=a.json,b.json les additionne)
 */
import fs from 'node:fs';
import { informer, verdict } from './verdict.mjs';
import { shard, SAISONS, generateur } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { joueurHumain } from './lib/joueur_glace.mjs';
import { nouveauMatch, avancer, surGlace, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';

const PAS = 1 / 120, NP = +(process.env.PAIRES || 30), MATCHS = +(process.env.MATCHS || 2);
const CAS = process.env.CAS ? [process.env.CAS] : ['ia', 'humain'], MODES = process.env.MODES ? process.env.MODES.split(',') : ['cotes', 'neutres'];
const [ici, parts] = (process.env.PARTIE || '0/1').split('/').map(Number);
const TIRAGE = process.env.TIRAGE || '';   // TIRAGE=b : d'autres paires et d'autres graines (une réplique)
const hyp = Math.hypot;
const tiers = c => (c <= 8 ? 0 : c <= 12 ? 1 : 2);
// ses vraies cotes (en mode neutre, l'IA lit 10, mais on le range par ce qu'il est)
const vraie = (s, k) => ((s.p.vraies || s.p.cotes) || {})[k] ?? 10;
const neutre = club => ({ ...club, patineurs: club.patineurs.map(s => ({ ...s, p: { ...s.p, cotes: { tir: 10, jeu: 10, defense: 10 }, vraies: s.p.cotes } })) });
// SYNTH : la Défense que lit l'IA fixée pour tout le club (le premier club de la paire à 4, le second à 20 ; avec l'humain, seul
// le club de l'IA) ; la physique garde les vraies cotes
// SYNTH_CLES=tir,jeu : les cotes fixées (la Défense par défaut ; la PR attaque : le Tir et le Jeu)
const CLES = (process.env.SYNTH_CLES || 'defense').split(',');
const fixe = (club, d) => ({ ...club, patineurs: club.patineurs.map(s => ({ ...s, p: { ...s.p, cotes: { ...s.p.cotes, ...Object.fromEntries(CLES.map(k => [k, d])) } } })) });
const trois = () => [[0, 0], [0, 0], [0, 0]];
const vide = () => ({ matchs: 0, buts: { A: 0, B: 0 }, echappees: { A: 0, B: 0 }, enclave: { A: 0, B: 0 }, revenir: trois(), contenir: trois(), homme: trois(), clubs: [],
  dernier: { temps: [0, 0, 0], ech: [0, 0, 0], enc: [0, 0, 0] }, retour: trois(),
  // L'ATTAQUE (le lot 5, PR attaque), par joueur de l'IA : le tireur par son Tir (pas de 1/10 s sur la glace, tirs, buts) ; le
  // défenseur par son Jeu (pas sur la glace, ses tirs, et sa profondeur moyenne quand son club a la rondelle dans leur zone) ;
  // la sortie de zone d'un défenseur qui a la rondelle dans la sienne, par son Jeu (réussie, tentée)
  tireur: { temps: [0, 0, 0], tirs: [0, 0, 0], buts: [0, 0, 0] }, dOff: { temps: [0, 0, 0], tirs: [0, 0, 0], prof: [0, 0, 0], n: [0, 0, 0] }, sortie: trois() });

let C;
if (process.env.RELIRE) {
  C = {};
  for (const f of process.env.RELIRE.split(',')) {
    const x = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const [k, v] of Object.entries(x)) {
      if (!C[k]) { C[k] = v; continue; }
      const c = C[k]; c.matchs += v.matchs;
      for (const eq of ['A', 'B']) { c.buts[eq] += v.buts[eq]; c.echappees[eq] += v.echappees[eq]; c.enclave[eq] += v.enclave[eq]; }
      for (const m of ['revenir', 'contenir', 'homme']) for (let t = 0; t < 3; t++) for (let j = 0; j < 2; j++) c[m][t][j] += v[m][t][j];
      c.clubs.push(...v.clubs);
      for (const m of ['temps', 'ech', 'enc']) for (let t = 0; t < 3; t++) c.dernier[m][t] += v.dernier[m][t];
      for (let t = 0; t < 3; t++) for (let j = 0; j < 2; j++) { c.retour[t][j] += v.retour[t][j]; c.sortie[t][j] += v.sortie[t][j]; }
      for (const [g, ks] of [['tireur', ['temps', 'tirs', 'buts']], ['dOff', ['temps', 'tirs', 'prof', 'n']]]) for (const q of ks) for (let t = 0; t < 3; t++) c[g][q][t] += v[g][q][t];
    }
  }
} else {
  const de = generateur('ia-cotes' + TIRAGE), pas = (SAISONS.length - 1) / Math.max(1, NP - 1), paires = [];
  for (let i = 0; i < NP; i++) {
    const s = SAISONS[Math.round(i * pas)], e = shard(s);
    const clubs = Object.keys(e.byTeam).filter(t => habilleUnMatch(e.byTeam[t])).sort();
    const a = clubs[Math.floor(de() * clubs.length)];
    let b = a; while (b === a) b = clubs[Math.floor(de() * clubs.length)];
    paires.push([s, a, b, i]);
  }
  C = {};
  for (const cas of CAS) for (const mode of MODES) C[`${cas}/${mode}`] = vide();
  for (const [s, a, b, i] of paires.filter(p => p[3] % parts === ici)) {
    const e = shard(s), A0 = clubDeGlace(a, e.byTeam[a], e.players), B0 = clubDeGlace(b, e.byTeam[b], e.players);
    for (const cas of CAS) for (const mode of MODES) {
      const A1 = { ...(mode === 'neutres' ? neutre(A0) : A0), orig: 0 }, B1 = { ...(mode === 'neutres' ? neutre(B0) : B0), orig: 1 };
      for (let m = 0; m < MATCHS; m++) {
        let [ca, cb] = m % 2 ? [B1, A1] : [A1, B1];
        if (mode === 'synth') {
          const d = q => (q.orig ? 20 : 4);
          if (cas !== 'humain') ca = { ...fixe(ca, d(ca)), orig: ca.orig };
          cb = { ...fixe(cb, d(cb)), orig: cb.orig };
        }
        jouerUn(C[`${cas}/${mode}`], ca, cb, `iac${TIRAGE}-${i}-${m}`, cas === 'humain');
      }
    }
  }
  if (process.env.SORTIE) fs.writeFileSync(process.env.SORTIE, JSON.stringify(C));
}

function jouerUn(c, A, B, graine, humain) {
  const x = nouveauMatch({ graine, A, B, periode: 120, humain: humain ? 'A' : null, ia: decisionIA });
  const robot = humain ? joueurHumain(`h-${graine}`) : null;
  const qui = id => x.patineurs.find(p => p.id === id);
  const defMoy = {}, defClub = {}, echC = { A: 0, B: 0 }, butsC = { A: 0, B: 0 };
  for (const eq of ['A', 'B']) { const T = x.patineurs.filter(p => p.equipe === eq); defClub[eq] = T.reduce((t, p) => t + vraie(p, 'defense'), 0) / Math.max(1, T.length); }
  for (const eq of ['A', 'B']) { const D = x.patineurs.filter(p => p.equipe === eq && p.poste === 'D'); defMoy[eq] = D.reduce((t, p) => t + vraie(p, 'defense'), 0) / Math.max(1, D.length); }
  const enclaveContre = { A: 0, B: 0 };
  // LE DERNIER DÉFENSEUR (par joueur) : le patineur du club qui défend le plus près de son filet, s'il est à l'IA ; on range
  // par sa Défense le temps qu'il passe dernier, le porteur adverse dans sa moitié, et ce qui arrive alors
  const dernier = eq => {
    const a = x.equipes[eq].attaque, l = surGlace(x, eq);
    if (!l.length) return null;
    const d = l.reduce((p, q) => (q.x * a < p.x * a ? q : p));
    return d.id === x.controles[eq] ? null : d;
  };
  const auDernier = (eq, m) => { const d = dernier(eq); if (d) c.dernier[m][tiers(vraie(d, 'defense'))]++; };
  // LE RETOUR À TEMPS (par joueur) : quand le porteur adverse passe notre bleue, chaque avant de l'IA est-il déjà entre lui et
  // notre filet ?
  let avant = null, sortie = null;
  const estIA = s => s && s.id !== x.controles[s.equipe];
  let P = null, echappee = false, k = 0;
  while (!x.match.fini && k++ < 120 * 60 * 25) {
    const ev = avancer(x, robot ? robot(x, 'A') : {}, PAS);
    for (const v of ev) {
      if (v.type === 'but' && v.equipe) { c.buts[v.equipe]++; butsC[v.equipe === 'A' ? 'B' : 'A']++; const m = qui(v.qui); if (estIA(m)) c.tireur.buts[tiers(vraie(m, 'tir'))]++; }
      if (v.type === 'tir' && !v.fond) {
        const t = qui(v.qui); if (!t) continue;
        if (estIA(t)) { c.tireur.tirs[tiers(vraie(t, 'tir'))]++; if (t.poste === 'D') c.dOff.tirs[tiers(vraie(t, 'jeu'))]++; }
        const a = x.equipes[t.equipe].attaque, enclave = hyp(a * LIGNE_BUT - t.x, t.y) < 9 && Math.abs(t.y) < 4.5;
        const h = c.homme[tiers(vraie(t, 'tir'))]; h[1]++; if (enclave) { h[0]++; enclaveContre[t.equipe === 'A' ? 'B' : 'A']++; auDernier(t.equipe === 'A' ? 'B' : 'A', 'enc'); }
      }
      if (v.type === 'prise') { const t = qui(v.qui); if (t && (!P || P.eq !== t.equipe)) { P = { eq: t.equipe }; echappee = false; } }
      if (['but', 'gel', 'horsjeu', 'degagement', 'vitre', 'punition', 'periode', 'fin', 'butRefuse'].includes(v.type)) { P = null; sortie = null; }
    }
    if (!x.enJeu || x.mej || x.arret || x.match.ronde) continue;
    const R = x.rondelle, porteur = R.porteur ? qui(R.porteur) : null;
    if (P && porteur && porteur.equipe === P.eq && !echappee) {
      const a = x.equipes[P.eq].attaque;
      if (porteur.x * a > 0 && porteur.x * a < LIGNE_BUT - 3) {
        const adv = surGlace(x, P.eq === 'A' ? 'B' : 'A');
        if (!adv.some(o => o.x * a > porteur.x * a - 0.5) && Math.min(...adv.map(o => hyp(o.x - porteur.x, o.y - porteur.y))) > 3) { echappee = true; c.echappees[P.eq === 'A' ? 'B' : 'A']++; echC[P.eq === 'A' ? 'B' : 'A']++; auDernier(P.eq === 'A' ? 'B' : 'A', 'ech'); }
      }
    }
    // LA SORTIE : un défenseur de l'IA avec la rondelle dans sa zone ; réussie si elle passe sa bleue à son club, ratée si l'autre la prend
    if (sortie) {
      const a = x.equipes[sortie.eq].attaque;
      if (porteur && porteur.equipe !== sortie.eq) { c.sortie[sortie.t][1]++; sortie = null; }
      else if (R.x * a > -BLEUE && (porteur ? porteur.equipe === sortie.eq : R.dernier && R.dernier.equipe === sortie.eq)) { c.sortie[sortie.t][0]++; c.sortie[sortie.t][1]++; sortie = null; }
    } else if (porteur && porteur.poste === 'D' && estIA(porteur) && porteur.x * x.equipes[porteur.equipe].attaque < -BLEUE) sortie = { eq: porteur.equipe, t: tiers(vraie(porteur, 'jeu')) };
    if (k % 12 === 0) for (const s of x.patineurs) {
      if (!s.surGlace || !estIA(s)) continue;
      c.tireur.temps[tiers(vraie(s, 'tir'))]++;
      if (s.poste !== 'D') continue;
      const tj = tiers(vraie(s, 'jeu')), a = x.equipes[s.equipe].attaque;
      c.dOff.temps[tj]++;
      if (porteur && porteur.equipe === s.equipe && R.x * a > BLEUE) { c.dOff.prof[tj] += s.x * a; c.dOff.n[tj]++; }
    }
    if (porteur) {
      const eq = porteur.equipe === 'A' ? 'B' : 'A', a = x.equipes[eq].attaque, u = porteur.x * a;
      if (avant && avant.id === porteur.id && avant.u >= -BLEUE && u < -BLEUE) for (const f of surGlace(x, eq)) {
        if (f.poste === 'D' || f.id === x.controles[eq]) continue;
        const r = c.retour[tiers(vraie(f, 'defense'))]; r[1]++; if (f.x * a < u) r[0]++;
      }
      avant = { id: porteur.id, u };
    } else avant = null;
    // REVENIR : un pas sur douze, les avants de l'IA du club qui défend, le porteur adverse dans leur moitié
    if (porteur && k % 12 === 0) {
      const eq = porteur.equipe === 'A' ? 'B' : 'A', a = x.equipes[eq].attaque, tenu = x.controles[eq];
      if (porteur.x * a < 0) auDernier(eq, 'temps');
      if (porteur.x * a < 0) for (const f of surGlace(x, eq)) {
        if (f.poste === 'D' || f.id === tenu) continue;
        const r = c.revenir[tiers(vraie(f, 'defense'))]; r[1]++; if (f.x * a < porteur.x * a) r[0]++;
      }
    }
  }
  for (const eq of ['A', 'B']) { const t = c.contenir[tiers(Math.round(defMoy[eq]))]; t[0] += enclaveContre[eq]; t[1]++; c.enclave[eq] += enclaveContre[eq]; }
  // chaque club : sa Défense moyenne, ce qu'il accorde ; `ia` : joué par l'IA (avec l'humain, le club B)
  for (const eq of ['A', 'B']) c.clubs.push({ def: Math.round(defClub[eq] * 100) / 100, enclave: enclaveContre[eq], echappees: echC[eq], buts: butsC[eq], ia: !humain || eq === 'B', orig: (eq === 'A' ? A : B).orig });
  c.matchs++;
}

const f1 = x => (Math.round(x * 10) / 10).toLocaleString('fr-CA'), pc = ([a, n]) => (n ? `${Math.round(100 * a / n)} %` : '-');
const parMatch = ([a, n]) => (n ? f1(a / n) : '-');
const MOTS = ['bas', 'milieu', 'haut'];
for (const cas of CAS) {
  const K = MODES.map(m => C[`${cas}/${m}`]);
  if (!K[0] || !K[0].matchs) continue;
  const lig = (mot, f) => informer(`${cas === 'ia' ? 'IA contre IA' : 'l\'humain simulé (A) contre l\'IA'} : ${mot}`, MODES.map((m, i) => `${m} ${f(K[i])}`).join(' · '));
  lig(`${K[0].matchs} matchs, les buts par match (A ; B)`, c => `${f1(c.buts.A / c.matchs)} ; ${f1(c.buts.B / c.matchs)}`);
  lig('les échappées accordées par match (A ; B)', c => `${f1(c.echappees.A / c.matchs)} ; ${f1(c.echappees.B / c.matchs)}`);
  lig('les tirs de l\'enclave accordés par match (A ; B)', c => `${f1(c.enclave.A / c.matchs)} ; ${f1(c.enclave.B / c.matchs)}`);
  lig('revenir : un avant entre le porteur et son filet, par tiers de Défense (bas, milieu, haut)', c => c.revenir.map(pc).join(', '));
  lig('contenir : les tirs de l\'enclave accordés par match, selon la Défense de ses défenseurs (bas, milieu, haut)', c => c.contenir.map(parMatch).join(', '));
  lig('l\'homme : la part de ses tirs prise de l\'enclave, par tiers de Tir du tireur (bas, milieu, haut)', c => c.homme.map(pc).join(', '));
  // par joueur : le dernier défenseur (ce qui arrive par 10 min passées dernier, le porteur adverse dans sa moitié), le retour
  const dix = (c, m) => c.dernier[m].map((n, t) => (c.dernier.temps[t] ? f1(n / (c.dernier.temps[t] * 0.1 / 600)) : '-')).join(', ');
  lig('le dernier défenseur, par tiers de SA Défense (≤ 8, 9 à 12, ≥ 13) : les minutes passées dernier', c => c.dernier.temps.map(n => Math.round(n * 0.1 / 60)).join(', '));
  lig('le dernier défenseur : les échappées accordées par 10 min passées dernier (bas, milieu, haut)', c => dix(c, 'ech'));
  lig('le dernier défenseur : les tirs de l\'enclave accordés par 10 min passées dernier (bas, milieu, haut)', c => dix(c, 'enc'));
  lig('le retour à temps : un avant déjà entre le porteur et son filet quand le porteur passe la bleue, par tiers de SA Défense (bas, milieu, haut ; les cas)', c => c.retour.map(r => `${pc(r)} (${r[1]})`).join(', '));
  const par10 = (n, pas) => (pas ? f1(n / (pas * 0.1 / 600)) : '-');
  lig('le tireur, par tiers de SON Tir (≤ 8, 9 à 12, ≥ 13) : tirs ; buts, par 10 min sur la glace', c => [0, 1, 2].map(i => `${par10(c.tireur.tirs[i], c.tireur.temps[i])} ; ${par10(c.tireur.buts[i], c.tireur.temps[i])}`).join(' · '));
  lig('le tireur : la part de ses tirs qui entrent (bas, milieu, haut)', c => [0, 1, 2].map(i => pc([c.tireur.buts[i], c.tireur.tirs[i]])).join(', '));
  lig('le défenseur, par tiers de SON Jeu : ses tirs par 10 min sur la glace', c => [0, 1, 2].map(i => par10(c.dOff.tirs[i], c.dOff.temps[i])).join(', '));
  lig('le défenseur : sa profondeur moyenne (m de la ligne rouge), son club en attaque dans leur zone', c => [0, 1, 2].map(i => (c.dOff.n[i] ? f1(c.dOff.prof[i] / c.dOff.n[i]) : '-')).join(', '));
  lig('la sortie de zone du défenseur, par tiers de SON Jeu : réussie (les tentées)', c => c.sortie.map(r => `${pc(r)} (${r[1]})`).join(', '));
  // SYNTH : le club que l'IA lit à 4 (orig 0) et celui à 20 (orig 1) ; en neutres, les mêmes clubs à 10
  if (MODES.includes('synth')) for (const k of ['enclave', 'echappees', 'buts']) lig(`les clubs de l'IA, ${{ enclave: 'les tirs de l\'enclave accordés', echappees: 'les échappées accordées', buts: 'les buts accordés' }[k]} par match : le premier club (à 4 en synth), le second (à 20 en synth)`, c => [0, 1].map(o => { const l = c.clubs.filter(q => q.ia && q.orig === o); return l.length ? f1(l.reduce((t, q) => t + q[k], 0) / l.length) : '-'; }).join(' ; '));
  if (!K.every(c => c.clubs.some(q => q.ia))) continue;
  // les clubs de l'IA en trois tiers de leur Défense moyenne (les mêmes clubs dans les deux modes : les tiers se coupent sur le premier)
  const ia = K.map(c => c.clubs.filter(q => q.ia)), coupe = ia[0].map(q => q.def).sort((p, q) => p - q), c1 = coupe[Math.floor(coupe.length / 3)], c2 = coupe[Math.floor(2 * coupe.length / 3)];
  const tierC = q => (q.def < c1 ? 0 : q.def < c2 ? 1 : 2), moy = (l, k) => l.length ? f1(l.reduce((t, q) => t + q[k], 0) / l.length) : '-';
  for (const k of ['enclave', 'echappees', 'buts']) lig(`les clubs de l'IA, ${{ enclave: 'les tirs de l\'enclave accordés', echappees: 'les échappées accordées', buts: 'les buts accordés' }[k]} par match, par tiers de leur Défense moyenne (< ${c1.toFixed(1)}, ${c1.toFixed(1)} à ${c2.toFixed(1)}, ≥ ${c2.toFixed(1)})`, c => [0, 1, 2].map(i => moy(ia[K.indexOf(c)].filter(q => tierC(q) === i), k)).join(', '));
}
verdict('Sur glace - l\'IA qui lit les cotes, de vrais clubs');
