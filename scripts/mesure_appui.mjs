/*
 * L'APPUI AUTOUR DU PORTEUR, vu par la main (JP, 24 déc. 2026, au téléphone : *encore frénétique, sans support, tirs rapides*).
 * IA contre IA, personne ne garde la rondelle assez longtemps pour le voir. Ici une main qui BÂTIT tient le club A : elle porte vers
 * le filet à 80 % de sa vitesse, passe au coéquipier libre quand un adversaire est à moins de 3 m, tire de l'enclave la ligne ouverte,
 * ou après 7 s en zone. Libre : un coéquipier de 2,5 à 11 m, sans adversaire à 2 m, la ligne de passe ouverte à 1,1 m.
 * MATCHS=12 node scripts/mesure_appui.mjs (une minute et demie). À lancer à la main quand `APPUI` ou `AIDE` bouge.
 */
import { shard } from './lib/shards.mjs';
import { clubDeGlace } from './lib/clubs_glace.mjs';
import { joueurHumain } from './lib/joueur_glace.mjs';
import { nouveauMatch, avancer, cibleDuTir, LIGNE_BUT, BLEUE } from '../js/physique.js';
import { decisionIA } from '../js/glace-ia.js';
import { exiger, verdict } from './verdict.mjs';

const MATCHS = +(process.env.MATCHS || 8), DT = 1 / 60;
const PAIRES = [['2021-22', 'PIT', '1998-99', 'DAL'], ['1984-85', 'EDM', '1976-77', 'MTL'], ['1992-93', 'PIT', '1993-94', 'NYR'], ['2009-10', 'CHI', '2006-07', 'ANA']];
const club = (saison, t) => { const e = shard(saison); return clubDeGlace(t, e.byTeam[t], e.players); };
const loin = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const libre = (p, m, adv) => {
  const L = loin(m, p);
  return !adv.some(o => {
    const t = ((o.x - p.x) * (m.x - p.x) + (o.y - p.y) * (m.y - p.y)) / (L * L);
    return loin(o, m) < 2 || (t > 0.08 && t < 1 && Math.hypot(p.x + t * (m.x - p.x) - o.x, p.y + t * (m.y - p.y) - o.y) < 1.1);
  });
};
const lu = { zone: 0, seul: 0, neutre: 0, seulNeutre: 0, nous: 0, eux: 0, banc: 0, occasions: 0 };
for (let g = 0; g < MATCHS; g++) {
  const [s1, t1, s2, t2] = PAIRES[g % PAIRES.length];
  const e = nouveauMatch({ graine: `b${g}`, A: club(s1, t1), B: club(s2, t2), periode: 120, humain: 'A', ia: decisionIA });
  const main = joueurHumain(`h${g}`, 'jp'), a = () => e.equipes.A.attaque;
  let geste = null, relire = 0, enZone = null, vue = -9;
  for (let i = 0; i < 60 * 1500 && !e.match.fini; i++) {
    const en = main(e, 'A'), ctl = e.controles.A, moi = e.patineurs.find(s => s.id === ctl);
    const joue = !e.match.ronde && !e.arret && !e.mej && moi && e.rondelle.porteur === ctl;
    if (joue) {
      const adv = e.patineurs.filter(s => s.surGlace && s.equipe === 'B' && s.auSol <= 0), miens = e.patineurs.filter(s => s.surGlace && s.equipe === 'A' && s.id !== ctl && s.auSol <= 0);
      const u = moi.x * a(), but = { x: a() * LIGNE_BUT, y: 0 };
      if (i % 15 === 0 && u > -BLEUE) {
        const seul = !miens.some(m => loin(m, moi) < 11 && loin(m, moi) > 2.5 && libre(moi, m, adv));
        if (u > BLEUE) {
          lu.zone++; lu.seul += seul; lu.banc += miens.some(m => m.memo && m.memo.banc);
          // UNE OCCASION : un coéquipier libre à moins de 10 m du filet, la passe ouverte ; une nouvelle après une seconde sans
          const offre = miens.some(m => m.x * a() < LIGNE_BUT - 1 && loin(m, { x: a() * LIGNE_BUT, y: 0 }) < 10 && Math.abs(m.y) < 6.5 && loin(m, moi) > 2.5 && loin(m, moi) < 16 && libre(moi, m, adv));
          if (offre) { if (e.t - vue > 1) lu.occasions++; vue = e.t; }
        } else { lu.neutre++; lu.seulNeutre += seul; }
      }
      enZone = u > BLEUE ? enZone ?? e.t : null;
      if (e.t >= relire || !geste) {
        relire = e.t + 0.2;
        const presse = Math.min(...adv.map(o => loin(o, moi))), c = cibleDuTir(e, moi, null);
        const offerts = miens.filter(m => loin(m, moi) < 16 && loin(m, moi) > 2.5 && libre(moi, m, adv) && !(u <= BLEUE && m.x * a() > BLEUE)).sort((p, q) => (q.x - p.x) * a());
        if (c && ((!c.bloque && loin(moi, but) < 9 && Math.abs(moi.y) < 5) || (enZone !== null && e.t - enZone > 7))) geste = { x: a(), y: 0, tir: true };
        else if (presse < 3 && offerts.length && e.t - (moi.priseT || 0) > 0.4) { const m = offerts[0], L = loin(m, moi); geste = { x: (m.x - moi.x) / L, y: (m.y - moi.y) / L, passe: true }; }
        else {
          const x = u > BLEUE ? a() * Math.min(LIGNE_BUT - 5, u + 4) : moi.x + a() * 8, y = u > BLEUE && presse < 4 ? Math.sign(moi.y || 1) * 7 : moi.y * 0.9, L = Math.hypot(x - moi.x, y - moi.y) || 1;
          geste = { x: 0.8 * (x - moi.x) / L, y: 0.8 * (y - moi.y) / L };
        }
      }
      en[ctl] = { ...geste };
      if (geste.tir || geste.passe) geste = { ...geste, tir: false, passe: false };
    } else geste = null;
    avancer(e, en, DT);
  }
  lu.nous += e.match.pointage.A; lu.eux += e.match.pointage.B;
}
const part = (n, d) => n / Math.max(1, d);
exiger('dans leur zone, le porteur que tu tiens a un coéquipier libre près de lui plus d\'une fois sur deux (35 % avant)', part(lu.seul, lu.zone) < 0.5, `personne ${Math.round(100 * part(lu.seul, lu.zone))} % du temps`);
exiger('… et en zone neutre, trois fois sur quatre', part(lu.seulNeutre, lu.neutre) < 0.25, `personne ${Math.round(100 * part(lu.seulNeutre, lu.neutre))} % du temps`);
exiger('… personne ne file au banc pendant que tu attaques (JP, 24 déc. 2026 : *changements mal timés* ; 42 % du temps avant)', part(lu.banc, lu.zone) < 0.25, `${Math.round(100 * part(lu.banc, lu.zone))} % du temps en zone`);
exiger('… un coéquipier s\'offre devant leur filet (*les occasions de bon jeux sont rares*)', part(lu.occasions, MATCHS) > 10, `${part(lu.occasions, MATCHS).toFixed(1)} occasions par match`);
exiger('… sans que la main écrase l\'ordinateur', part(lu.nous, MATCHS) < 5, `${part(lu.nous, MATCHS).toFixed(1)} buts contre ${part(lu.eux, MATCHS).toFixed(1)} par match`);
verdict('Sur glace : l\'appui autour du porteur');
