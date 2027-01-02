/*
 * LES PASSIFS DANS LES AUTRES MODES (js/passifs.js ; JP, 1er janv. 2027, sur carte : *Ils jouent, sauf au 82-0*). Ce qui doit tenir :
 *
 *   82-0       rien : ses modules ne les lisent pas ;
 *   Sur table  +2 au dé, une fois par match et par joueur, et l'habileté de la pièce reste ; un vieux tournoi, sauvé sans eux, finit sans eux ;
 *   le relais  celui qui part appelle le suivant de son trio, jamais un autre métier ; un tournoi d'avant le relais se rejoue sans lui ;
 *   le type    un trio reçoit le plus et le moins de son type (`TYPES_TABLE`, `TYPES_GLACE`), un défenseur et un trio sans type, rien ;
 *   Sur glace  ses paramètres montent dans son moment, puis reviennent exactement ; un seul à la fois ; sans passif, rien ne part ; un match repris
 *              de sa sauvegarde finit pareil.
 *
 *   node scripts/check_passifs_modes.mjs     (une quinzaine de secondes)
 */
import fs from 'node:fs';
import { SAISONS, shard } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { autoRoster, copieDeJoueur, SLOTS } from '../js/sim.js';
import { passifDe, metierDe, SUIVANT } from '../js/passifs.js';
import * as T from '../js/table.js';
import { nouveauMatch, avancer, figer, degeler } from '../js/physique.js';
import { TYPES_GLACE } from '../js/glace-passifs.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, verdict } from './verdict.mjs';

const clubs = [];
for (let i = 2; i < SAISONS.length; i += 17) for (const [t, l] of Object.entries(shard(SAISONS[i]).byTeam).slice(0, 5)) {
  const r = autoRoster(l.map(copieDeJoueur));
  if (SLOTS.every((s, k) => s.scratch || r[k])) clubs.push({ nom: t, tag: t, roster: r, saison: SAISONS[i] });
}
const paire = k => [clubs[(k * 37) % clubs.length], clubs[(k * 53 + 1) % clubs.length]];

// LE 82-0 (JP, 1er janv. 2027 : *pas intégrer dans 82-0 standard*) : ni ses écrans ni son moteur ne lisent les passifs.
const au820 = ['sim', 'game', 'bilan', 'direct', 'saison'].filter(f => /from '\.\/(glace-)?passifs/.test(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')));
exiger('82-0 : aucun de ses modules ne lit les passifs', !au820.length, au820.join(', ') || 'aucun');

// SUR TABLE
let servis = 0, malServis = 0, servisAvant = 0, partis = 0, doubles = 0, mauvais = 0, trop2 = 0, jets = 0, sansEux = 0;
for (let k = 0; k < 12; k++) {
  const [A, B] = paire(k + 3); if (A === B) continue;
  const ouvrir = passifs => T.nouveauMatch(T.equipeDeTable(A.nom, A.tag, A.roster, 'A'), T.equipeDeTable(B.nom, B.tag, B.roster, 'B'), `pm-${k}`, { periodes: T.PERIODES_ECLAIR, passifs });
  const m = ouvrir('relais'), noms = [];
  for (let g = 0; !m.fini && g < 4000; g++) {
    T.iaTour(m);
    // Le même tir, avec son passif et sans : 2 de plus, ou 0 s'il remplace l'habileté, jamais 4.
    for (const q of [...m.A.pieces, ...m.B.pieces]) {
      if (m.fini || q.gardien || !q.p || !T.enJeu(m, q)) continue;
      const avec = T.duelTir(m, q); m.passifs = false; const sans = T.duelTir(m, q); m.passifs = true;
      if (avec && sans && avec.passif) { jets++; if (![0, 2].includes(avec.a - sans.a)) trop2++; }
    }
  }
  for (const e of m.fil) if (e.genre === 'passif') noms.push(e.texte);
  for (const t of noms) { const x = t.match(/ : (.+?), \+2, servi par (.+)\.$/), qui = n => [...m.suivi.A.partis, ...m.suivi.B.partis].find(p => p.n === n); if (x) { servis++; if (SUIVANT[metierDe(qui(x[2]))] !== metierDe(qui(x[1]))) malServis++; } }
  const v = ouvrir(true); for (let g = 0; !v.fini && g < 4000; g++) T.iaTour(v);
  servisAvant += v.fil.filter(e => /servi par/.test(e.texte)).length;
  partis += noms.length; doubles += noms.length - new Set(noms).size;
  if (m.suivi.A.partis.size + m.suivi.B.partis.size !== noms.length) mauvais++;
  const s = ouvrir(false); for (let g = 0; !s.fini && g < 4000; g++) T.iaTour(s);
  sansEux += s.fil.filter(e => e.genre === 'passif').length;
}
exiger('table : il en part, une fois chacun', partis > 0 && !doubles && !mauvais, `${partis} partis, ${doubles} doublés, ${mauvais} match(s) mal comptés`);
exiger('table : le relais appelle le métier suivant', servis > 0 && !malServis, `${servis} servi(s), ${malServis} mal`);
exiger('table : un tournoi d\'avant le relais se rejoue sans lui', !servisAvant, `${servisAvant}`);
exiger('table : éteints, il n\'en part aucun', !sansEux, `${sansEux}`);
exiger('table : au dé, 2 de plus au maximum (l\'habileté ne s\'ajoute pas)', jets > 0 && !trop2, `${jets} tir(s) comparé(s), ${trop2} de trop`);

// LES TYPES DE TRIOS, AU DÉ : chaque type forcé sur le premier club, comparé au même tir sans type.
{
  const [A, B] = paire(5), ouvrir = passifs => T.nouveauMatch(T.equipeDeTable(A.nom, A.tag, A.roster, 'A'), T.equipeDeTable(B.nom, B.tag, B.roster, 'B'), 'types', { periodes: T.PERIODES_ECLAIR, passifs }), faux = [];
  const m = ouvrir('relais'), avant = l => l.find(q => q.p && q.p.p === 'F'), tirs = (m, t) => { m.suivi.A.type = l => (l.length ? t : null); m.suivi.B.type = () => null; return [avant(m.A.pieces), m.A.pieces.find(q => q.p && q.p.p === 'D'), avant(m.B.pieces)].map(q => T.duelTir(m, q).a); };
  const nu = tirs(m, null), ecarts = (m, t) => tirs(m, t).map((v, i) => v - nu[i]).join();
  for (const [t, veut] of [['tire', '1,0,1'], ['passe', '0,0,0'], ['recupere', '-1,0,0'], ['reveille', '0,0,0'], ['relais', '0,0,0']]) if (ecarts(m, t) !== veut) faux.push(`${t} ${ecarts(m, t)}`);
  if (ecarts(ouvrir(true), 'tire') !== '0,0,0') faux.push('un tournoi d\'avant en reçoit');
  exiger('table : au tir, le type du trio donne et coûte ce qu\'il dit, aux avants seulement', !faux.length, faux.join(' ; ') || 'les cinq');
}

// SUR GLACE
{
  const e = shard('1992-93'), L = Object.keys(e.byTeam).sort().filter(t => habilleUnMatch(e.byTeam[t]));
  const ouvrir = (passifs = true, graine = 'pm') => nouveauMatch({ graine, A: clubDeGlace('MTL', e.byTeam.MTL, e.players), B: clubDeGlace(L.find(t => t !== 'MTL'), e.byTeam[L.find(t => t !== 'MTL')], e.players), periode: 60, humain: null, ia: decisionIA, passifs });
  const jouer = (x, max = Infinity, voir = () => {}) => { for (let k = 0; !x.match.fini && k < Math.min(max, 60 * 60 * 20); k++) voir(avancer(x, {}, 1 / 60) || [], x); return x; };
  const fin = x => `${x.match.pointage.A}-${x.match.pointage.B} ${x.match.tirs.A}-${x.match.tirs.B} ${x.rondelle.x.toFixed(6)}`;
  const trio = (x, s) => x.patineurs.filter(y => y.equipe === s.equipe && y.poste !== 'D' && y.ligne === s.ligne);
  let passes = 0, malPasses = 0, evs = 0, trop = 0, monte = 0, vus = new Map(), pasRendus = 0;
  const voir = (ev, x) => {
    for (const v of ev) if (v.type === 'passif') {
      evs++; vus.set(v.qui, (vus.get(v.qui) || 0) + 1);
      const s = x.patineurs.find(y => y.id === v.qui), par = v.servi && x.patineurs.find(y => y.id === v.servi), M = s && s.p.passif.metier;
      if (par) { passes++; if (!trio(x, s).includes(par) || SUIVANT[par.p.passif.metier] !== M) malPasses++; }
    }
    for (const eq of ['A', 'B']) if (x.patineurs.filter(s => s.equipe === eq && s.passifActif).length > 1) trop++;
    for (const s of x.patineurs) { if (s.avecPassif && JSON.stringify(s.p) !== JSON.stringify(s.pBase)) monte++; if (!s.avecPassif && !s.passifActif && s.p.passif && s.situ === 'ev' && JSON.stringify(s.p) !== JSON.stringify(s.pBase)) pasRendus++; }
  };
  const x = jouer(ouvrir(), Infinity, voir), parMatch = [...vus.values()];
  exiger('glace : il en part, une fois chacun, un seul à la fois par club', evs > 0 && !trop && parMatch.every(v => v === 1), `${evs} partis`);
  // Un match peut n'en avoir aucun : on en joue jusqu'à en voir un.
  for (let k = 1; !passes && k < 8; k++) { vus.clear(); jouer(ouvrir(true, `pm-${k}`), Infinity, voir); }
  exiger('glace : le relais va au métier suivant du même trio', passes > 0 && !malPasses, `${passes} relais, ${malPasses} mal`);
  const types = ouvrir(), nus = ouvrir(false), malTypes = types.patineurs.filter((s, i) => (JSON.stringify(s.p) !== JSON.stringify(nus.patineurs[i].p)) !== !!(s.typeTrio && TYPES_GLACE[s.typeTrio].params));
  exiger('glace : un trio reçoit le plus et le moins de son type, les autres rien', types.patineurs.some(s => s.typeTrio) && !malTypes.length && types.patineurs.every(s => s.poste !== 'D' || !s.typeTrio), [...new Set(types.patineurs.map(s => s.typeTrio).filter(Boolean))].join(', '));
  exiger('glace : ses paramètres montent, puis reviennent', monte > 0 && !pasRendus, `${pasRendus} image(s) pas rendues`);
  exiger('glace : éteints, il n\'en part aucun', !jouer(ouvrir(false)).match.passifs, '');
  const moitie = jouer(ouvrir(), 60 * 75), repris = degeler(figer(moitie), decisionIA);
  exiger('glace : repris de sa sauvegarde, le même match', fin(jouer(repris)) === fin(x), `${fin(repris)} contre ${fin(x)}`);
}
exiger('un joueur sans saison n\'a pas de passif', passifDe({ n: 'X' }) === null, '');
verdict('Les passifs dans les autres modes');
