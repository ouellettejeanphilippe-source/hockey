/*
 * CE QUE CHAQUE CAMÉRA MONTRE, MESURÉ (V39). Des matchs de l'IA contre l'IA (js/glace-ia.js), 3 × 2 min, les clubs égaux de
 * check_possession ; à chaque image, les trois caméras de cameras.mjs cadrent le même jeu, au téléphone debout (390 × 844,
 * au doigt : les 150 px du bas sont sous les pouces), à l'ordinateur (1440 × 900) et au téléphone couché (844 × 390).
 *
 *   l'échelle         px par mètre, la hauteur d'un joueur (1,8 m) en px, la part de la longueur et de la largeur à l'écran ;
 *   le défilement     à la pointe d'un patineur (9,5 m/s), en écrans par seconde — NHL 94 : 0,51 (cote 10) à 0,60 (cote 15),
 *                     mesuré sur la ROM (rapport 1 : la pointe 0,191 à 0,223 longueur/s, 224 px de 600 u à l'écran) ;
 *   devant le porteur la glace à l'écran devant un porteur lancé (plus de 3 m/s) vers le filet qu'il attaque, en mètres,
 *                     jusqu'à la bande du fond au plus ; et la part du temps où ce filet est à l'écran, le porteur passé
 *                     le centre ;
 *   la rondelle       la part du jeu où elle sort de l'écran, et où elle passe sous les pouces ;
 *   le mouvement      la vitesse de la caméra (le 95e centile, en écrans par seconde) et ses à-coups (le 99e centile de
 *                     son accélération, en écrans par seconde²).
 *
 *   node prototypes/glace-cameras/mesure.mjs        (MATCHS, 6 par défaut ; une minute)
 */
import { nouveauMatch, avancer, parametresDuPatineur, parametresDuGardien, premiersArrives, LIGNE_BUT } from '../../js/physique.js';
import { decisionIA } from '../../js/glace-ia.js';
import { nouvelleCamera, cadrer, versEcran, champ, pouces, L, W, COS } from './cameras.mjs';

const DT = 1 / 60, N = +(process.env.MATCHS || 6), POUCE = 150;   // POUCE : ce que la caméra d'aujourd'hui réserve au doigt, debout comme couché (SOUS_LE_POUCE)
const club = (tag, k0) => ({ nom: tag, tag, patineurs: [
  ...[0, 1, 2].flatMap(l => ['AG', 'C', 'AD'].map((poste, i) => ({ id: k0 + l * 3 + i, nom: `${tag} ${poste}${l}`, poste, ligne: l, p: parametresDuPatineur({ cote: 8 + ((l * 3 + i) % 7), tir: 9 + (i * 3) % 8, jeu: 8 + (l * 5) % 9 }) }))),
  ...[0, 1].flatMap(l => [0, 1].map(i => ({ id: k0 + 20 + l * 2 + i, nom: `${tag} D${l}${i}`, poste: 'D', ligne: l, p: parametresDuPatineur({ cote: 9, robustesse: 14, poidsLb: 210 }) }))),
], gardien: { nom: `${tag} G`, p: parametresDuGardien({ arrets: 12 }) } });

const VUES = {
  'téléphone debout 390 × 844': { w: 390, h: 844, dpr: 2, tactile: true },
  'ordinateur 1440 × 900': { w: 1440, h: 900, dpr: 1, tactile: false },
  'téléphone couché 844 × 390': { w: 844, h: 390, dpr: 2, tactile: true },
};
// les caméras comparées : la 94 deux fois, à son échelle et un cran plus loin (35 % de glace de plus en long)
const CAMS = { actuelle: ['actuelle', 1], '94': ['94', 1], '94-loin': ['94', 1.35], tele: ['tele', 1] };
const NOMS = ['actuelle', '94', '94-loin', 'tele'];   // dans l'ordre des colonnes (Object.keys mettrait « 94 » en tête)
const R = {};
for (const vn in VUES) for (const cn of NOMS) R[`${vn}|${cn}`] = { devant: [], netVu: 0, netN: 0, hors: 0, pouce: 0, jeu: 0, vit: [], acc: [], k: 0, champ: null };

const centile = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

for (let g = 0; g < N; g++) {
  const e = nouveauMatch({ graine: `cameras-${g}`, A: club('AAA', 100), B: club('BBB', 200), periode: 120, humain: null, ia: decisionIA });
  const cams = {};
  for (const vn in VUES) for (const cn of NOMS) cams[`${vn}|${cn}`] = { c: nouvelleCamera(CAMS[cn][0], e, { zoom: CAMS[cn][1] }), avant: null, vAvant: null };
  let pas = 0;
  while (!e.match.fini && pas < 120 * 60 * 14) {
    pas++;
    avancer(e, {}, DT);
    // « toi » : le joueur que le changement automatique te donnerait au club A (le porteur s'il est à toi)
    const P = e.rondelle, porteur = P.porteur && e.patineurs.find(s => s.id === P.porteur);
    const idToi = porteur && porteur.equipe === 'A' ? porteur.id : premiersArrives(e, 'A')[0];
    const toi = e.patineurs.find(s => s.id === idToi);
    const enJeu = e.enJeu && !e.arret && !e.mej && !(e.match.bagarre || e.match.ronde);
    for (const cle in cams) {
      const [vn] = cle.split('|'), v = VUES[vn], o = cams[cle], c = o.c, r = R[cle];
      cadrer(c, e, v, DT, toi);
      r.k = c.k; r.champ = champ(c, v);
      // le mouvement de la caméra, en px à l'écran
      const ici = { x: -c.q * c.k, y: c.p * c.k };
      if (c.axe === 'couchee') { ici.x = c.p * c.k; ici.y = 0; }
      const ecranPx = c.axe === 'debout' ? v.h : v.w;
      if (o.avant) {
        const vit = Math.hypot(ici.x - o.avant.x, ici.y - o.avant.y) / DT;
        if (enJeu) r.vit.push(vit / ecranPx);
        if (o.vAvant != null && enJeu) r.acc.push(Math.abs(vit - o.vAvant) / DT / ecranPx);
        o.vAvant = vit;
      }
      o.avant = ici;
      if (!enJeu) continue;
      r.jeu++;
      const bas = v.h - (c.nom === 'actuelle' ? (v.tactile ? POUCE : 0) : pouces(v));
      const sp = versEcran(c, v, P.x, P.y);
      if (sp.x < 0 || sp.x > v.w || sp.y < 0 || sp.y > v.h) r.hors++;
      else if (sp.y > bas) r.pouce++;
      if (porteur && Math.abs(porteur.vx) > 3) {
        const dir = e.equipes[porteur.equipe].attaque;
        if (Math.sign(porteur.vx) === dir) {
          // le bord de l'écran du côté où il attaque, en mètres de glace
          let bord;
          if (c.axe === 'debout') { const yEcran = dir > 0 ? 0 : bas; bord = (c.p + (v.h / 2 - yEcran) / c.k) / COS; }
          else bord = c.p + (dir > 0 ? v.w / 2 : -v.w / 2) / c.k;
          const devant = Math.min(dir * (bord - porteur.x), L / 2 - dir * porteur.x);
          r.devant.push(Math.max(0, devant));
          if (dir * porteur.x > 0) {
            r.netN++;
            const n = versEcran(c, v, dir * LIGNE_BUT, 0);
            if (n.x >= 0 && n.x <= v.w && n.y >= 0 && n.y <= bas) r.netVu++;
          }
        }
      }
    }
  }
}

const f1 = x => (Math.round(x * 10) / 10).toLocaleString('fr-CA');
const f2 = x => (Math.round(x * 100) / 100).toLocaleString('fr-CA');
const pc = x => `${Math.round(x * 100)} %`;
const lignes = [];
lignes.push(`${N} matchs de 3 × 2 min, IA contre IA, ${new Date().toISOString().slice(0, 10)}`);
for (const vn in VUES) {
  const v = VUES[vn];
  lignes.push('', `### ${vn}`, '', '| | L\'actuelle | La 94 | La 94, un cran plus loin | La télé |', '|---|---|---|---|---|');
  const col = f => NOMS.map(cn => f(R[`${vn}|${cn}`], v, cn)).join(' | ');
  lignes.push(`| px par mètre | ${col(r => f1(r.k))} |`);
  lignes.push(`| un joueur (1,8 m), en px | ${col(r => Math.round(1.8 * r.k))} |`);
  lignes.push(`| la longueur à l'écran | ${col(r => `${f1(Math.min(L, r.champ.long))} m (${pc(Math.min(1, r.champ.long / L))})`)} |`);
  lignes.push(`| la largeur à l'écran | ${col(r => `${f1(Math.min(W, r.champ.large))} m (${pc(Math.min(1, r.champ.large / W))})`)} |`);
  lignes.push(`| le défilement à la pointe, écrans/s (NHL 94 : 0,51 à 0,60) | ${col((r, vv, cn) => f2(CAMS[cn][0] === 'tele' ? 9.5 * r.k / vv.w : 9.5 * r.k * COS / vv.h))} |`);
  lignes.push(`| devant le porteur lancé, médiane (10e centile) | ${col(r => `${f1(centile(r.devant, 0.5))} m (${f1(centile(r.devant, 0.1))})`)} |`);
  lignes.push(`| le filet attaqué à l'écran, passé le centre | ${col(r => pc(r.netVu / Math.max(1, r.netN)))} |`);
  lignes.push(`| la rondelle hors de l'écran | ${col(r => pc(r.hors / r.jeu))} |`);
  if (v.tactile && v.h > v.w) lignes.push(`| la rondelle sous les pouces (150 px du bas) | ${col(r => pc(r.pouce / r.jeu))} |`);
  lignes.push(`| la caméra, vitesse au 95e centile, écrans/s | ${col(r => f2(centile(r.vit, 0.95)))} |`);
  lignes.push(`| ses à-coups, 99e centile, écrans/s² | ${col(r => f1(centile(r.acc, 0.99)))} |`);
}
console.log(lignes.join('\n'));
