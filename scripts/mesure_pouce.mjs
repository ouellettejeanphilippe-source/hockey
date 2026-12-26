// node scripts/mesure_pouce.mjs [racine] [N] [REGLE json] : l'échappée et le tir de barrage joués « au pouce » (JP, 21 déc. 2026 :
// « Les échappées et shootout, c'est pas scorable »). Un manche flottant bruité : la direction voulue ±15°, un délai de réaction
// de 150 à 250 ms sur chaque décision, un changement de direction qui prend 80 à 120 ms, le tir lâché 50 à 150 ms en retard.
// Cinq façons (la feinte Y en plus, pour comparer au robot de #631), contre un gardien faible (Arrêts 7), moyen (11), fort (15),
// en échappée de match (un vrai match, le porteur lancé de la bleue, tous les autres loin derrière) et en tir de barrage (la
// ronde du moteur, `placerRonde`, provoquée par un tir de punition). REGLE : {"GARDIEN":{"demi":0.9}} etc., appliqué au moteur.
import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
const args = process.argv.slice(2);
const racine = args[0] && !/^\d+$/.test(args[0]) && !args[0].startsWith('{') ? args.shift() : path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [N0, REGLE] = args, N = Number(N0 || 500);
const imp = f => import(pathToFileURL(path.join(racine, f)).href);
const PH = await imp('js/physique.js');
const { nouveauMatch, avancer, surGlace, parametresDuPatineur, parametresDuGardien, lame, LIGNE_BUT, BLEUE, FILET, GARDIEN, RONDELLE } = PH;
const { decisionIA } = await imp('js/glace-ia.js');
const { generateur } = await imp('js/util.js');
if (REGLE) for (const [k, v] of Object.entries(JSON.parse(REGLE))) { for (const [a, b] of Object.entries(v)) { if (b && typeof b === 'object' && !Array.isArray(b)) Object.assign(PH[k][a], b); else PH[k][a] = b; } }
const DT = 1 / 60, hyp = Math.hypot, DEG = Math.PI / 180;
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag}${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({}) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag}D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({}) }))),
], gardien: { nom: `${tag}G`, p: parametresDuGardien({ arrets: 10 }) } });

/* LE POUCE : des intentions (un angle, une force) appliquées après son délai de réaction, rejointes en `tau` s ; le tir tenu. */
function pouce(de) {
  const entre = (a, b) => a + de() * (b - a);
  let out = { x: 0, y: 0 }, de0 = out, vers = out, t0 = 0, tau = 0.1;
  const file = [];   // { t, f } : ce qui arrive après le délai
  const P = {
    tir: false, feinte: false,
    vouloir(t, ang, force = 1) { const a = ang + entre(-15, 15) * DEG; file.push({ t: t + entre(0.15, 0.25), f: tt => { de0 = P.manche(tt); vers = { x: Math.cos(a) * force, y: Math.sin(a) * force }; t0 = tt; tau = entre(0.08, 0.12); } }); },
    tirer(t, tenu) { const t1 = t + entre(0.15, 0.25); file.push({ t: t1, f: () => { P.tir = true; } }); file.push({ t: t1 + tenu + entre(0.05, 0.15), f: () => { P.tir = false; } }); },
    feinter(t) { const t1 = t + entre(0.15, 0.25); file.push({ t: t1, f: () => { P.feinte = true; } }); file.push({ t: t1 + 2 * DT, f: () => { P.feinte = false; } }); },
    manche(t) { const k = Math.min(1, (t - t0) / tau); return { x: de0.x + (vers.x - de0.x) * k, y: de0.y + (vers.y - de0.y) * k }; },
    entree(t) { while (file.length && file[0].t <= t) { file.sort((a, b) => a.t - b.t); file.shift().f(t); } file.sort((a, b) => a.t - b.t); out = P.manche(t); return { x: out.x, y: out.y, tir: P.tir, feinte: P.feinte }; },
    occupe() { return file.length > 0; },
  };
  return P;
}

const FACONS = (process.env.FACONS || 'devant,coin,coinBas,coinHaut,feinte,lateral,pres,feinteY').split(',');
const GARDIENS = { faible: 7, moyen: 11, fort: 15 };
function essai(cadre, facon, arrets, i) {
  const de = generateur(`pouce-${cadre}-${facon}-${arrets}-${i}`), entre = (a, b) => a + de() * (b - a);
  const e = nouveauMatch({ graine: `pouce-${cadre}-${i}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: 'A', ia: decisionIA });
  for (let t = 0; t < 0.6; t += DT) avancer(e, {}, DT);
  e.mej = null; e.enJeu = true; e.arret = null;
  const sg = e.equipes.A.attaque, Gd = e.gardiens.find(g => g.equipe === 'B');
  Gd.p = parametresDuGardien({ arrets });
  const toi = surGlace(e, 'A').find(s => s.poste === 'C');
  if (cadre === 'echappee') {
    for (const s of e.patineurs) if (s.surGlace && s !== toi) Object.assign(s, { x: sg * (s.equipe === 'A' ? -6 : -1) , y: (s.equipe === 'A' ? -6 : 6) + (surGlace(e, s.equipe).indexOf(s) - 2) * 2, vx: 0, vy: 0 });
    Object.assign(toi, { x: sg * (BLEUE + 1), y: entre(-3, 3), vx: sg * 7, vy: 0, cap: sg > 0 ? 0 : Math.PI });
    const lm = lame(toi); Object.assign(e.rondelle, { x: lm.x, y: lm.y, z: 0, vx: sg * 7, vy: 0, vz: 0, porteur: toi.id, dernier: null });
    Object.assign(Gd, { x: sg * (LIGNE_BUT - GARDIEN.sortie), y: 0, vx: 0, vy: 0, memoire: [] });
    e.controles.A = toi.id;
  } else {
    e.match.tirDePunition = { eq: 'A', tireur: toi.id, fautif: surGlace(e, 'B')[0].id };
    e.arret = { genre: 'tirpunition', reste: DT / 2, point: null };
    for (let k = 0; k < 3 && !e.match.ronde; k++) avancer(e, {}, DT);
  }
  const P = pouce(de), c = de() < 0.5 ? 1 : -1, xb = sg * LIGNE_BUT;
  const dBut = () => hyp(xb - toi.x, toi.y), axe = () => Math.atan2(-toi.y, xb - toi.x);
  let phase = 'approche', tReAim = -1, tPhase = 0, D = null, rel = null, fin = null, mesure = null, tirT = null;
  const R = e.rondelle;
  const out = { but: false, arret: false, tire: false, perdue: false, jambieres: false };
  for (let k = 0; k < 60 * 14 && !fin; k++) {
    const t = e.t, tient = R.porteur === toi.id;
    // les décisions (prises sur ce qu'il voit maintenant, appliquées après son délai)
    if (phase === 'approche') {
      if (!tient && !out.tire && cadre === 'barrage' && !R.porteur) { if (t > tReAim) { P.vouloir(t, Math.atan2(R.y - toi.y, R.x - toi.x)); tReAim = t + 0.3; } }
      else if (t > tReAim) { P.vouloir(t, axe(), 1); tReAim = t + 0.3; }
      if (tient) {
        D ??= facon === 'coin' || facon === 'devant' ? entre(5, 9) : facon === 'feinte' ? entre(7, 10) : facon === 'lateral' ? entre(6, 9) : facon === 'pres' ? entre(2, 3.5) : entre(6, 9);
        if (dBut() < D + 0.45 * hyp(toi.vx, toi.vy)) { phase = 'geste'; tPhase = t; }   // il anticipe son délai : le tir part vers D
      }
    }
    if (phase === 'geste') {
      phase = 'attend';
      const a = axe(), coin = a + c * entre(35, 60) * DEG;
      if (facon === 'devant') { P.vouloir(t, a); P.tirer(t + entre(0.0, 0.1), entre(0.08, 0.25)); }
      else if (facon === 'coin' || facon === 'pres') { P.vouloir(t, coin); P.tirer(t + entre(0.0, 0.1), entre(0.08, 0.25)); }
      // la hauteur choisie (23 déc. 2026, `HAUTEUR`) : le coin au ras (tapé), le coin en haut (tenu)
      else if (facon === 'coinBas') { P.vouloir(t, coin); P.tirer(t + entre(0.0, 0.1), entre(0.04, 0.12)); }
      else if (facon === 'coinHaut') { P.vouloir(t, coin); P.tirer(t + entre(0.0, 0.1), entre(0.3, 0.45)); }
      else if (facon === 'feinte') { const t1 = entre(0.2, 0.4); P.vouloir(t, a - c * 70 * DEG); P.vouloir(t + t1, a + c * 70 * DEG); P.tirer(t + t1 + entre(0.1, 0.25), entre(0.08, 0.2)); }
      else if (facon === 'lateral') { const t1 = entre(0.3, 0.6); P.vouloir(t, a + c * 80 * DEG); P.tirer(t + t1, entre(0.08, 0.2)); }
      else { P.feinter(t); P.vouloir(t, a - c * 60 * DEG, 0.6); const t1 = entre(0.15, 0.35); P.vouloir(t + t1, coin); P.tirer(t + t1, entre(0.08, 0.2)); }
    }
    const ent = P.entree(t);
    const ev = avancer(e, { [toi.id]: ent }, DT);
    for (const x of ev) {
      if (x.type === 'tir' && x.qui === toi.id && !out.tire) { out.tire = true; tirT = e.t; out.aMesurer = true; }
      if (false) {
        const lm = { x: R.x, y: R.y }, gx = Gd.x, gy = Gd.y, demi = Gd.p.demi + RONDELLE.rayon;
        const k1 = (xb - lm.x) / (gx - lm.x), cov = [lm.y + (gy - demi - lm.y) * k1, lm.y + (gy + demi - lm.y) * k1];
        const H = FILET.large / 2, ouvG = Math.max(0, Math.min(H, cov[0]) + H), ouvD = Math.max(0, H - Math.max(-H, cov[1]));
        const yVise = R.vx ? R.y + R.vy * (xb - R.x) / R.vx : 0;
        // le côté visé (vu de la lame, celui de la rondelle à la ligne), et la place du gardien sur la ligne rondelle-filet
        const yl = lm.y + (gx - lm.x) * (0 - lm.y) / ((xb - lm.x) || 1e-9);
        mesure = { d: hyp(xb - lm.x, lm.y), ouvert: ouvG + ouvD, ouvVise: yVise * sg > 0 ? (sg > 0 ? ouvD : ouvG) : (sg > 0 ? ouvG : ouvD), yVise, horsFilet: Math.abs(yVise) > H, decal: gy - yl, gVy: Math.abs(Gd.vy), pousse: Gd.pousse > 0, sortie: Math.abs(xb - gx), vTir: hyp(R.vx, R.vy), vol: Math.abs((gx - lm.x) / (R.vx || 1e-9)) };
      }
      if (x.type === 'but' && x.equipe === 'A') { out.but = true; fin = 'but'; }
      if (x.type === 'arret' && x.equipe === 'B') { out.arret = true; out.arretHaut = x.part !== 'jambiere'; fin = 'arret'; }
      if (x.type === 'jambieres') { out.jambieres = true; fin = 'jambieres'; }
      if (x.type === 'ronde') { if (x.but) out.but = true; fin = fin || 'ronde'; }
      if (x.type === 'poteau') out.poteau = true;
    }
    if (out.aMesurer) {
        out.aMesurer = false;
        const lm = { x: R.x - R.vx * DT, y: R.y - R.vy * DT }, gx = Gd.x, gy = Gd.y, demi = Gd.p.demi + RONDELLE.rayon;
        const k1 = (xb - lm.x) / (gx - lm.x), cov = [lm.y + (gy - demi - lm.y) * k1, lm.y + (gy + demi - lm.y) * k1];
        const H = FILET.large / 2, ouvBas = Math.max(0, Math.min(H, cov[0]) + H), ouvHaut = Math.max(0, H - Math.max(-H, cov[1]));
        const yVise = R.vx ? R.y + R.vy * (xb - R.x) / R.vx : 0;
        const yl = lm.y + (gx - lm.x) * (0 - lm.y) / ((xb - lm.x) || 1e-9);
        mesure = { d: hyp(xb - lm.x, lm.y), ouvert: (gx - lm.x) * sg > 0.3 ? ouvBas + ouvHaut : NaN, ouvVise: (gx - lm.x) * sg > 0.3 ? (yVise > 0 ? ouvHaut : ouvBas) : NaN, yVise, horsFilet: Math.abs(yVise) > H, decal: gy - yl, gVy: Math.abs(Gd.vy), pousse: Gd.pousse > 0, papillon: Gd.papillon > 0, sortie: Math.abs(xb - gx), vTir: hyp(R.vx, R.vy), vol: (gx - lm.x) / (R.vx || 1e-9), angle: Math.abs(Math.atan2(lm.y, xb - lm.x)) / DEG };
    }
    if (mesure && mesure.zG == null && (R.x - Gd.x) * sg >= 0) { mesure.zG = R.z; mesure.dyG = R.y - Gd.y; }
    if (!out.tire && phase !== 'approche' && !tient && R.porteur !== toi.id && e.t - tPhase > 0.3) { out.perdue = true; fin = fin || 'perdue'; }
    if (tirT && e.t - tirT > 1.5) fin = fin || 'fini';
    if (cadre === 'echappee' && !out.tire && R.porteur && R.porteur !== toi.id) { out.perdue = true; fin = 'perdue'; }
  }
  return { ...out, m: mesure };
}

const pc = (x, n) => (n ? `${(100 * x / n).toFixed(1)} %` : '-');
const moy = (L, f) => { const v = L.map(f).filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : NaN; };   // la médiane
const f2 = x => (Number.isFinite(x) ? x.toFixed(2) : '-');
console.log(`pouce · ${N} essais par case${REGLE ? ' · ' + REGLE : ''}`);
for (const cadre of ['echappee', 'barrage']) {
  for (const facon of FACONS) {
    const lig = [];
    const diag = [];
    for (const [nom, a] of Object.entries(GARDIENS)) {
      const L = Array.from({ length: N }, (_, i) => essai(cadre, facon, a, i));
      const tires = L.filter(r => r.tire), M = tires.map(r => r.m).filter(Boolean);
      lig.push(`${nom} ${pc(L.filter(r => r.but).length, L.length)}`);
      if (nom === 'moyen') diag.push(`tirés ${pc(tires.length, L.length)}, arrêts ${pc(L.filter(r => r.arret).length, L.length)}, jambières ${L.filter(r => r.jambieres).length}, perdues ${L.filter(r => r.perdue).length} · (médianes) au tir : ${f2(moy(M, m => m.d))} m du filet, filet ouvert ${f2(moy(M, m => m.ouvert))} m (du côté visé ${f2(moy(M, m => m.ouvVise))}), à ${f2(moy(M, m => m.angle))}° de l'axe, à côté du filet ${pc(M.filter(m => m.horsFilet).length, M.length)} · le gardien décalé de la ligne ${f2(moy(M, m => Math.abs(m.decal)))} m, ${f2(moy(M, m => m.gVy))} m/s de côté, sorti ${f2(moy(M, m => m.sortie))} m, en poussée ${pc(M.filter(m => m.pousse).length, M.length)}, en papillon ${pc(M.filter(m => m.papillon).length, M.length)} · le tir ${f2(moy(M, m => m.vTir))} m/s, ${f2(moy(M, m => m.vol))} s jusqu'à lui, à ${f2(moy(M.filter(m => m.zG != null), m => m.zG))} m de haut (au-dessus de 0,85 m : ${pc(M.filter(m => m.zG > 0.85).length, M.length)})`);
    }
    console.log(`${cadre} · ${facon} : ${lig.join(' · ')}`);
    console.log(`   (moyen) ${diag[0]}`);
  }
}
