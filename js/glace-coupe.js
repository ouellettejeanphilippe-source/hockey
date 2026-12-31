/*
 * SUR GLACE, LA FÊTE DE LA COUPE (JP, 30 déc. 2026, sur carte : « Oui, la fête et une bannière »). La saison gagnée, tout le club saute sur la
 * glace, se serre autour du premier porteur, puis fait le tour de la patinoire pendant que la Coupe passe de main en main ; à la fin, la photo
 * au centre. Pur et sans dé : le moteur appelle `pas` à chaque pas de l'arrêt (`etat.arret.fete`, js/physique.js), js/sur-glace.js dessine la
 * Coupe, les confettis et les bannières — `check_glace_saison`.
 */
import { L, W, surGlace } from './physique.js';

/* En secondes : `serre`, tous sur le premier ; `tient`, ce que chacun garde la Coupe ; `porteurs`, combien la portent ; `photo`, la fin. */
export const FETE = { serre: 2.6, tient: 2.4, porteurs: 4, photo: 5, allure: 5.6, pousse: 9 };
export const dureeDeLaFete = F => FETE.serre + FETE.tient * F.porteurs.length + FETE.photo;
const TOUR = { x: L / 2 - 11, y: W / 2 - 5.5 };
const surLeTour = a => ({ x: TOUR.x * Math.cos(a), y: TOUR.y * Math.sin(a) });
/* Combien d'angle fait un mètre du tour, là où on est. */
const parMetre = a => 1 / Math.hypot(TOUR.x * Math.sin(a), TOUR.y * Math.cos(a));

/*
 * `vers` : { droite, devant }, deux vecteurs de la glace, la droite et le devant de l'écran : la photo se prend de face, quelle que soit la
 * caméra. Les porteurs : les étoiles du match d'abord, puis ceux qui ont le plus de points.
 */
export function commencerLaFete(etat, eq, vers) {
  const miens = etat.patineurs.filter(s => s.equipe === eq), porte = { x: (eq === 'A' ? -1 : 1) * 8, y: W / 2 - 1 };
  const enMatch = new Set(surGlace(etat, eq).map(s => s.id)), points = s => s.stats.buts * 2 + s.stats.aides;
  const etoiles = (etat.match.etoiles || []).filter(e => e.equipe === eq && !e.gardien).map(e => e.id);
  const porteurs = [...new Set([...etoiles, ...miens.slice().sort((a, b) => points(b) - points(a)).map(s => s.id)])].slice(0, FETE.porteurs);
  let n = 0;
  for (const s of etat.patineurs) {
    if (s.equipe === eq && !enMatch.has(s.id)) Object.assign(s, { x: porte.x + (n % 5 - 2) * 1.2, y: porte.y - Math.floor(n++ / 5) * 1.1, vx: 0, vy: 0, cap: -Math.PI / 2 });
    Object.assign(s, { surGlace: s.equipe === eq, boxe: false, auSol: 0, couche: 0, charge: 0, elan: 0, harpon: 0, petit: 0, feinte: 0, freine: false, protege: false, virage: 0 });
  }
  const Gd = etat.gardiens.find(g => g.equipe === eq);
  for (const g of etat.gardiens) g.retire = g !== Gd;
  const gens = [...miens, Gd], premier = miens.find(s => s.id === porteurs[0]);
  const F = { eq, qui: premier.id, fin: 0, reste: 0, t: 0, i: 0, porteurs, gens, vers, angle: Math.atan2(premier.y / TOUR.y, premier.x / TOUR.x), photo: false };
  F.pas = dt => avancerLaFete(etat, F, dt);
  etat.arret.fete = F;
  return F;
}
function avancerLaFete(etat, F, dt) {
  F.t += dt;
  const tenu = F.t - FETE.serre, i = Math.max(0, Math.min(F.porteurs.length - 1, Math.floor(tenu / FETE.tient)));
  F.i = i; F.qui = F.porteurs[i];
  F.photo = tenu > FETE.tient * F.porteurs.length;
  const porteur = F.gens.find(s => s.id === F.qui), autres = F.gens.filter(s => s !== porteur);
  if (tenu > 0 && !F.photo) F.angle += FETE.allure * parMetre(F.angle) * dt;
  const { droite: d, devant: v } = F.vers;
  const place = (s, k) => {
    if (F.photo) {   // trois rangées de face, le porteur au milieu de la première
      const rang = s === porteur ? 0 : 1 + Math.floor((k + 1) / 7), colonne = s === porteur ? 0 : (k + 1) % 7 - 3;
      return { x: d.x * colonne * 1.35 - v.x * rang * 1.3, y: d.y * colonne * 1.35 - v.y * rang * 1.3 };
    }
    if (tenu <= 0) { if (s === porteur) return { x: s.x, y: s.y }; const a = k * 2.4, r = 1.3 + 0.55 * Math.sqrt(k); return { x: porteur.x + r * Math.cos(a), y: porteur.y + r * Math.sin(a) }; }
    if (s === porteur) return surLeTour(F.angle);
    const a = F.angle - (1.7 + Math.floor(k / 3) * 1.7) * parMetre(F.angle), p = surLeTour(a), n = Math.hypot(p.x, p.y) || 1, cote = (k % 3 - 1) * 1.6;   // le peloton, trois de front
    return { x: p.x + p.x / n * cote, y: p.y + p.y / n * cote };
  };
  autres.forEach((s, k) => rejoindre(s, place(s, k), F, dt));
  rejoindre(porteur, place(porteur, -1), F, dt);
  for (let a = 0; a < F.gens.length; a++) for (let b = a + 1; b < F.gens.length; b++) {   // serrés, pas empilés
    const p = F.gens[a], q = F.gens[b], dx = q.x - p.x, dy = q.y - p.y, e = Math.hypot(dx, dy) || 1e-9;
    if (e < 1.1) { const c = (1.1 - e) / 2 / e * Math.min(1, 8 * dt); p.x -= dx * c; p.y -= dy * c; q.x += dx * c; q.y += dy * c; }
  }
  Object.assign(etat.rondelle, { x: porteur.x, y: porteur.y, vx: porteur.vx, vy: porteur.vy, z: 0, vz: 0 });   // la caméra la suit
}
/* Il patine vers sa place, freine en y arrivant, et regarde où il va ; arrêté, il regarde le porteur, ou nous à la photo. */
function rejoindre(s, p, F, dt) {
  const dx = p.x - s.x, dy = p.y - s.y, e = Math.hypot(dx, dy), voulue = Math.min(8.5, e * 2.6), k = e > 1e-6 ? voulue / e : 0;
  const ax = dx * k - s.vx, ay = dy * k - s.vy, a = Math.hypot(ax, ay), q = a > FETE.pousse * dt ? FETE.pousse * dt / a : 1;
  s.vx += ax * q; s.vy += ay * q; s.x += s.vx * dt; s.y += s.vy * dt;
  const v = Math.hypot(s.vx, s.vy);
  s.pousse = v > 1.2 ? 0.6 : 0;
  if (s.foulee != null) s.foulee = (s.foulee + v * dt / 5) % 1;
  if (s.cap == null) return;
  const porteur = F.gens.find(g => g.id === F.qui), vise = v > 1.2 ? Math.atan2(s.vy, s.vx) : F.photo || s === porteur ? Math.atan2(F.vers.devant.y, F.vers.devant.x) : Math.atan2(porteur.y - s.y, porteur.x - s.x);
  const tourne = Math.atan2(Math.sin(vise - s.cap), Math.cos(vise - s.cap));
  s.cap += tourne * Math.min(1, 7 * dt);
}

/* LA COUPE en pixels : le bol, le col, les anneaux, la base ; a l'argent, b le reflet, o l'ombre, n le contour. Une coupe à nous, pas la vraie. */
export const COUPE = [
  '..nnnnnnnnn..',
  'nnnabbbaaonnn',
  'n.naabbaaon.n',
  'nnnaabbaaonnn',
  '..naabaaoon..',
  '...naabaon...',
  '....naaon....',
  '...nabaaon...',
  '...nnnnnnn...',
  '..nabbaaoon..',
  '..nnnnnnnnn..',
  '..nabbaaoon..',
  '..nnnnnnnnn..',
  '..nabbaaoon..',
  '..naabaaoon..',
  '.nnnnnnnnnnn.',
  '.nabbbaaaoon.',
  '.nnnnnnnnnnn.',
];

/* ---------- les bannières ---------- */
/* Celles d'un club, de la plus vieille année à la plus récente : [{ club, annee }], une par saison gagnée. */
export const bannieresDe = (gagnees, club) => gagnees.filter(b => b.club === club).sort((a, b) => a.annee.localeCompare(b.annee));
/* Celles d'ici et celles venues d'un autre appareil avec la saison : chacune une seule fois. */
export const rassembler = (ici, venues) => [...ici, ...venues.filter(b => b?.club && b.annee && !ici.some(x => x.graine === b.graine && x.club === b.club && x.annee === b.annee))];
/* `gagnees` avec celle de cette saison, si elle est gagnée et pas déjà là. */
export function accrocher(gagnees, S) {
  if (!S?.fin || S.fin.coupe !== S.toi || gagnees.some(b => b.graine === S.graine)) return gagnees;
  return [...gagnees, { club: S.toi, annee: S.annee, graine: S.graine }];
}
