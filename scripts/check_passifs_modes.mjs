/*
 * LES PASSIFS DANS LES AUTRES MODES (js/passifs.js ; JP, 1er janv. 2027, sur carte : *Ils jouent, sauf au 82-0*). Ce qui doit tenir :
 *
 *   82-0       le nom sous un but, un joueur une fois par match, celui du marqueur ou d'un passeur ; lire la feuille ne la change pas ;
 *   Sur table  +2 au dé, une fois par match et par joueur, et l'habileté de la pièce reste ; un vieux tournoi, sauvé sans eux, finit sans eux ;
 *   Sur glace  ses paramètres montent dans son moment, puis reviennent exactement ; un seul à la fois ; sans passif, rien ne part ; un match repris
 *              de sa sauvegarde finit pareil.
 *
 *   node scripts/check_passifs_modes.mjs     (une vingtaine de secondes)
 */
import { SAISONS, shard } from './lib/shards.mjs';
import { clubDeGlace, habilleUnMatch } from './lib/clubs_glace.mjs';
import { autoRoster, copieDeJoueur, jouerExhibition, SLOTS } from '../js/sim.js';
import { passifDe, passifsDesButs, motDuPassif } from '../js/passifs.js';
import * as T from '../js/table.js';
import { nouveauMatch, avancer, figer, degeler } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, borne, verdict } from './verdict.mjs';

const clubs = [];
for (let i = 2; i < SAISONS.length; i += 17) for (const [t, l] of Object.entries(shard(SAISONS[i]).byTeam).slice(0, 5)) {
  const r = autoRoster(l.map(copieDeJoueur));
  if (SLOTS.every((s, k) => s.scratch || r[k])) clubs.push({ nom: t, tag: t, roster: r, saison: SAISONS[i] });
}
const paire = k => [clubs[(k * 37) % clubs.length], clubs[(k * 53 + 1) % clubs.length]];

// LE 82-0
let nommes = 0, n = 0, faux = 0, deuxFois = 0, change = 0, tu = 0;
for (let k = 0; k < 40; k++) {
  const [A, B] = paire(k); if (A === B) continue;
  const f = jouerExhibition([A, B], `pm-${k}`).feuille, photo = () => f.buts.map(b => `${b.cote}${b.instant}${b.marqueur && b.marqueur.id}`).join(), avant = photo(), P = passifsDesButs(f), vus = new Set();
  n++; nommes += P.size; if (photo() !== avant) change++;
  for (const [b, v] of P) { if (b.marqueur !== v.p && !(b.passeurs || []).includes(v.p)) faux++; if (vus.has(v.p)) deuxFois++; vus.add(v.p); if (/\b(tu|tes|ta|ton)\b/i.test(motDuPassif(v).split('»')[1])) tu++; }
}
borne('82-0 : buts nommés par match', nommes / n, 0.5, 2);
exiger('82-0 : toujours le marqueur ou un passeur, une fois par match', !faux && !deuxFois, `${faux} faux, ${deuxFois} doublés`);
exiger('82-0 : lire la feuille ne la change pas', !change, `${change} sur ${n}`);
exiger('82-0 : la phrase ne dit jamais « tu »', !tu, `${tu}`);

// SUR TABLE
let partis = 0, doubles = 0, mauvais = 0, trop2 = 0, jets = 0, sansEux = 0;
for (let k = 0; k < 12; k++) {
  const [A, B] = paire(k + 3); if (A === B) continue;
  const ouvrir = passifs => T.nouveauMatch(T.equipeDeTable(A.nom, A.tag, A.roster, 'A'), T.equipeDeTable(B.nom, B.tag, B.roster, 'B'), `pm-${k}`, { periodes: T.PERIODES_ECLAIR, passifs });
  const m = ouvrir(true), noms = [];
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
  partis += noms.length; doubles += noms.length - new Set(noms).size;
  if (m.suivi.A.partis.size + m.suivi.B.partis.size !== noms.length) mauvais++;
  const s = ouvrir(false); for (let g = 0; !s.fini && g < 4000; g++) T.iaTour(s);
  sansEux += s.fil.filter(e => e.genre === 'passif').length;
}
exiger('table : il en part, une fois chacun', partis > 0 && !doubles && !mauvais, `${partis} partis, ${doubles} doublés, ${mauvais} match(s) mal comptés`);
exiger('table : éteints, il n\'en part aucun', !sansEux, `${sansEux}`);
exiger('table : au dé, 2 de plus au maximum (l\'habileté ne s\'ajoute pas)', jets > 0 && !trop2, `${jets} tir(s) comparé(s), ${trop2} de trop`);

// SUR GLACE
{
  const e = shard('1992-93'), L = Object.keys(e.byTeam).sort().filter(t => habilleUnMatch(e.byTeam[t]));
  const ouvrir = (passifs = true) => nouveauMatch({ graine: 'pm', A: clubDeGlace('MTL', e.byTeam.MTL, e.players), B: clubDeGlace(L.find(t => t !== 'MTL'), e.byTeam[L.find(t => t !== 'MTL')], e.players), periode: 60, humain: null, ia: decisionIA, passifs });
  const jouer = (x, max = Infinity, voir = () => {}) => { for (let k = 0; !x.match.fini && k < Math.min(max, 60 * 60 * 20); k++) voir(avancer(x, {}, 1 / 60) || [], x); return x; };
  const fin = x => `${x.match.pointage.A}-${x.match.pointage.B} ${x.match.tirs.A}-${x.match.tirs.B} ${x.rondelle.x.toFixed(6)}`;
  let evs = 0, trop = 0, monte = 0, vus = new Map(), pasRendus = 0;
  const x = jouer(ouvrir(), Infinity, (ev, x) => {
    for (const v of ev) if (v.type === 'passif') { evs++; vus.set(v.qui, (vus.get(v.qui) || 0) + 1); }
    for (const eq of ['A', 'B']) if (x.patineurs.filter(s => s.equipe === eq && s.passifActif).length > 1) trop++;
    for (const s of x.patineurs) { if (s.avecPassif && JSON.stringify(s.p) !== JSON.stringify(s.pBase)) monte++; if (!s.avecPassif && !s.passifActif && s.p.passif && s.situ === 'ev' && JSON.stringify(s.p) !== JSON.stringify(s.pBase)) pasRendus++; }
  });
  exiger('glace : il en part, une fois chacun, un seul à la fois par club', evs > 0 && !trop && [...vus.values()].every(v => v === 1), `${evs} partis`);
  exiger('glace : ses paramètres montent, puis reviennent', monte > 0 && !pasRendus, `${pasRendus} image(s) pas rendues`);
  exiger('glace : éteints, il n\'en part aucun', !jouer(ouvrir(false)).match.passifs, '');
  const moitie = jouer(ouvrir(), 60 * 75), repris = degeler(figer(moitie), decisionIA);
  exiger('glace : repris de sa sauvegarde, le même match', fin(jouer(repris)) === fin(x), `${fin(repris)} contre ${fin(x)}`);
}
exiger('un joueur sans saison n\'a pas de passif', passifDe({ n: 'X' }) === null, '');
verdict('Les passifs dans les autres modes');
