/*
 * CE QUE L'ORDINATEUR TENTE EN ATTAQUE (JP, 25 déc. 2026 : *l'IA en attaque pas assez créative*). IA contre IA, à forces égales. Chaque
 * présence avec la rondelle chez l'adversaire s'écrit en une suite de gestes : l'entrée (portée au large, au centre, une passe, au fond),
 * les passes (vers le filet, en travers, en arrière, d'en bas), et ce qui la finit. Deux chiffres : le nombre EFFECTIF de façons d'entrer
 * et d'enchaîner (l'exponentielle de leur entropie : dix suites égales valent 10, une seule qui revient toujours vaut 1), et ce que ça donne.
 *   MATCHS=12 node scripts/mesure_attaque.mjs (une demi-minute, à lancer à la main quand l'attaque de js/glace-ia.js bouge)
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { nouveauMatch, avancer, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, informer, verdict } from './verdict.mjs';

const MATCHS = +(process.env.MATCHS || 12), DEPART = +(process.env.DEPART || 0), DT = 1 / 60;
const PAIRES = [['2021-22', 'PIT', '1998-99', 'DAL'], ['1984-85', 'EDM', '1976-77', 'MTL'], ['1992-93', 'PIT', '1993-94', 'NYR'], ['2009-10', 'CHI', '2006-07', 'ANA']];
const club = (saison, t) => { const e = shard(saison); return clubDeGlace(t, e.byTeam[t], e.players); };
const suites = new Map(), entrees = new Map(), jeux = new Map(), reussis = new Map(), tires = new Map(), marques = new Map(), n = { presences: 0, tirs: 0, enclave: 0, buts: 0, passes: 0, perdues: 0, horsJeu: 0, seconds: 0 };
const compter = (M, k) => M.set(k, (M.get(k) || 0) + 1);
const effectif = M => { const t = [...M.values()].reduce((a, b) => a + b, 0); return Math.exp(-[...M.values()].reduce((s, v) => s + v / t * Math.log(v / t), 0)); };
for (let g = DEPART; g < DEPART + MATCHS; g++) {
  const [s1, t1, s2, t2] = PAIRES[g % PAIRES.length];
  const e = nouveauMatch({ graine: `a${g}`, A: club(s1, t1), B: club(s2, t2), periode: 120, ia: decisionIA });
  let p = null, avant = null, dernier = null;   // la présence en cours, le dernier porteur, le dernier tir
  const finir = quoi => { if (!p) return; n.presences++; n.seconds += e.t - p.t0; n.passes += p.gestes.length - 1; p.gestes.push(quoi); compter(entrees, p.gestes[0]); compter(suites, p.gestes.slice(0, 4).join(' > ')); for (const j of p.jeux) compter(jeux, j); if (p.jeu?.donnee || p.jeu?.genre === 'filet' && p.bas) compter(reussis, p.jeu.genre); p = null; };
  for (let i = 0; i < 60 * 1500 && !e.match.fini; i++) {
    const ev = avancer(e, {}, DT);
    if (e.match.ronde) break;
    n.horsJeu += ev.filter(v => v.type === 'horsjeu' || v.type === 'hors-jeu').length;
    const tir = ev.find(v => v.type === 'tir'), but = ev.find(v => v.type === 'but'), R = e.rondelle, q = R.porteur && e.patineurs.find(s => s.id === R.porteur);
    if (but && dernier && dernier.eq === but.equipe && e.t - dernier.t < 4) { n.buts++; compter(marques, dernier.jeu); }
    if (e.arret || e.mej || e.match.penalites.length) { finir('sifflet'); avant = null; continue; }
    if (tir && p && tir.qui[0] === p.eq) {
      const s = avant && avant.s, d = s ? Math.hypot(LIGNE_BUT - s.x * p.a, s.y) : 99; n.tirs++; n.enclave += d < 9 && Math.abs(s.y) < 5; dernier = { eq: p.eq, t: e.t, jeu: [...p.jeux][0] || 'aucun' }; compter(tires, dernier.jeu);
      finir(s.x * p.a > LIGNE_BUT - 2 ? 'tir du contour' : d > 13 ? 'tir de loin' : Math.abs(s.y) > 5 ? 'tir du large' : 'tir de l\'enclave');
    }
    if (!q) continue;
    const a = e.equipes[q.equipe].attaque, u = R.x * a;
    if (p && q.equipe !== p.eq) { n.perdues++; finir('perdue'); }
    if (p && u < BLEUE - 0.5) finir('ressortie');
    const jeu = e.equipes[q.equipe].jeu;
    if (!p && u > BLEUE + 0.3) {
      const passe = avant && avant.s.id !== q.id && avant.s.equipe === q.equipe && e.t - avant.t < 2;
      p = { eq: q.equipe, a, t0: e.t, jeux: new Set(), gestes: [avant && avant.s.equipe === q.equipe && avant.s.id === q.id || !avant ? (Math.abs(R.y) > 4.5 ? 'portée au large' : 'portée au centre') : passe ? 'passe en entrée' : 'reprise au fond'] };
    } else if (p && avant && avant.s.id !== q.id) {
      const du = (q.x - avant.x) * a, dy = Math.abs(q.y - avant.y);
      p.gestes.push(avant.x * a > LIGNE_BUT - 1 ? 'passe d\'en bas' : du > 4 ? 'passe au filet' : du < -3 ? 'passe en retrait' : dy > 6 ? 'passe en travers' : 'passe courte');
    }
    if (p && jeu) { p.jeux.add(jeu.genre); p.jeu = jeu; p.bas ||= u > LIGNE_BUT; }
    avant = { s: q, x: q.x, y: q.y, t: e.t };
  }
}
const dire = M => { const t = [...M.values()].reduce((a, b) => a + b, 0); return [...M].sort((x, y) => y[1] - x[1]).slice(0, 7).map(([k, v]) => `${k} ${Math.round(100 * v / t)} %`).join(' ; '); };
const m = v => (v / MATCHS).toFixed(1);
informer('les entrées', dire(entrees));
informer('les suites les plus fréquentes', dire(suites));
if (jeux.size) informer('les jeux dessinés, sur cent joués', dire(jeux));
if (jeux.size) informer('les jeux menés à leur passe (ou derrière le filet)', [...reussis].map(([k, v]) => `${k} ${Math.round(100 * v / jeux.get(k))} %`).join(' ; '));
if (jeux.size) informer('les tirs, les buts, par jeu', [...tires].map(([k, v]) => `${k} ${v}, ${marques.get(k) || 0}`).join(' ; '));
informer('façons différentes, en nombre effectif', `${effectif(entrees).toFixed(1)} entrées, ${effectif(suites).toFixed(1)} suites`);
informer('par match, les deux clubs', `${m(n.presences)} présences de ${(n.seconds / n.presences).toFixed(1)} s, ${(n.passes / n.presences).toFixed(2)} passe chacune, ${m(n.tirs)} tirs dont ${m(n.enclave)} de l'enclave, ${m(n.buts)} buts, ${m(n.perdues)} perdues, ${m(n.horsJeu)} hors-jeu`);
exiger('assez de présences pour que ça se mesure', n.presences > 20 * MATCHS, `${n.presences}`);
exiger('les suites ne se ressemblent pas (37 en nombre effectif avant les jeux dessinés)', effectif(suites) > 48, effectif(suites).toFixed(1));
verdict('Ce que l\'ordinateur tente en attaque');
