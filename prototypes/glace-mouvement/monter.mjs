/*
 * MONTER LE FILM (filmer.mjs) : le joueur retrouvé dans chaque image par l'arc jaune de son souffle (`COULEURS.passe`), un
 * cadre découpé autour de lui, puis une planche numérotée (pour regarder chaque temps), un GIF à la taille du téléphone (les
 * pixels de l'appareil, tels que l'écran les montre) et un GIF × 4 (quatre pixels par pixel CSS). Avec la bibliothèque de
 * Codixel (`P.load`, `P.crop`, `P.sheet`, `P.gif`).
 *
 *   node prototypes/glace-mouvement/monter.mjs <dossier des images> <sortie> <nom>     CODIXEL=<…/core/pixel.js>
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const [, , SOURCE, SORTIE, NOM = 'film'] = process.argv;
const P = createRequire(import.meta.url)(process.env.CODIXEL || path.join(os.homedir(), '.claude/skills/codixel/core/pixel.js'));
const DPR = Number(process.env.DPR || 3), CADRE = Number(process.env.CADRE || 90);   // le cadre, en px CSS
fs.mkdirSync(SORTIE, { recursive: true });
const images = fs.readdirSync(SOURCE).filter(f => f.endsWith('.png')).sort().map(f => P.load(path.join(SOURCE, f)));
if (process.env.PLEIN) {   // PLEIN=1 : tout l'écran, ramené aux pixels CSS (un match, où rien ne suit ton joueur)
  fs.writeFileSync(path.join(SORTIE, `${NOM}-plein.gif`), P.gif(images.map(b => P.resize(b, Math.round(b.w / DPR), Math.round(b.h / DPR))), { delay: 120 }));
  console.log(SORTIE, images.length, 'images (plein écran)'); process.exit(0);
}
/* L'arc du souffle : le jaune de `COULEURS.passe` (#ffe14d) ; son centre est sous les patins. */
function centre(b) {
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const c = b.px[y * b.w + x], r = c & 255, g = (c >> 8) & 255, bl = (c >> 16) & 255;
    // le jaune de l'arc, ou son rouge à bout de souffle (#ff2a2a, plus vif que le rouge des lignes de la glace, #d0021b)
    if ((r > 235 && g > 205 && g < 240 && bl < 120) || (r > 245 && g > 25 && g < 70 && bl > 25 && bl < 70)) { sx += x; sy += y; n++; }
  }
  return n > 20 ? [sx / n, sy / n] : null;
}
let dernier = [images[0].w / 2, images[0].h / 2];
const cadres = images.map(b => {
  const c = centre(b) || dernier; dernier = c;
  const w = CADRE * DPR, x = Math.round(c[0] - w / 2), y = Math.round(c[1] - w * 0.62);
  return P.crop(b, Math.max(0, Math.min(b.w - w, x)), Math.max(0, Math.min(b.h - w, y)), w, w);
});
// le GIF à la taille du téléphone : les pixels de l'appareil tels quels
fs.writeFileSync(path.join(SORTIE, `${NOM}-telephone.gif`), P.gif(cadres, { delay: 120 }));
// le GIF × 4 : un cadre plus serré (54 px CSS, de la tête aux patins), quatre pixels par pixel CSS, au plus proche
const S = 54, serre = cadres.map(b => { const w = S * DPR, o = (b.w - w) / 2; const c = P.crop(b, Math.round(o), 4 * DPR, w, w); return P.resize(c, S * 4, S * 4, { mode: true }); });
fs.writeFileSync(path.join(SORTIE, `${NOM}-x4.gif`), P.gif(serre, { delay: 120 }));
// la planche numérotée, pour regarder chaque temps
P.save(P.sheet(serre.map((b, i) => ({ buf: b, label: String(i) })), { cols: 6, scale: 1 }), path.join(SORTIE, `${NOM}-planche.png`));
console.log(SORTIE, cadres.length, 'images');
