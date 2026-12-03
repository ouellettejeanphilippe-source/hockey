/*
 * UN CODE QR, DESSINÉ ICI (JP, 3 déc. 2026 : *rendre possible de QR code pour git sync*). L'appareil déjà branché à GitHub
 * montre un lien que l'autre scanne avec son appareil photo (js/synchro.js `lienPourBrancher`, js/menu.js). Aucune
 * dépendance : le texte en octets (UTF-8), la correction d'erreurs la plus basse (L : un écran net, lu de près, et le code
 * le moins dense), les versions 1 à 15 (jusqu'à 520 octets ; le lien en fait moins de 200). La méthode est celle de la
 * norme (ISO 18004) : les octets, les blocs de Reed-Solomon entrelacés, les motifs fixes, le zigzag, le meilleur des
 * huit masques.
 */
const EC_PAR_BLOC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22];
const BLOCS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6];
const VERSION_MAX = 15;

/* Les modules qui portent des données ou leur correction, pour une version : tout sauf les motifs fixes. */
function modulesLibres(v) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; }
  return n;
}
const motsDeDonnees = v => Math.floor(modulesLibres(v) / 8) - EC_PAR_BLOC[v] * BLOCS[v];

/* Le corps de Galois à 256 éléments (x⁸ + x⁴ + x³ + x² + 1), et le reste de Reed-Solomon d'un bloc. */
function fois(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
  return z;
}
function diviseur(degre) {
  const r = new Array(degre).fill(0);
  r[degre - 1] = 1;
  let racine = 1;
  for (let i = 0; i < degre; i++) {
    for (let j = 0; j < degre; j++) { r[j] = fois(r[j], racine); if (j + 1 < degre) r[j] ^= r[j + 1]; }
    racine = fois(racine, 2);
  }
  return r;
}
function reste(mots, div) {
  const r = div.map(() => 0);
  for (const m of mots) { const f = m ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= fois(c, f); }); }
  return r;
}

/* Les mots du code, dans l'ordre où ils se posent : les données coupées en blocs, chacun sa correction, le tout entrelacé. */
function entrelacer(donnees, v) {
  const nb = BLOCS[v], ec = EC_PAR_BLOC[v], total = Math.floor(modulesLibres(v) / 8);
  const courts = nb - total % nb, long = Math.floor(total / nb), div = diviseur(ec), blocs = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = donnees.slice(k, k + long - ec + (i < courts ? 0 : 1));
    k += d.length;
    const c = reste(d, div);
    if (i < courts) d.push(0);          // la place vide d'un bloc court, sautée à l'entrelacement
    blocs.push(d.concat(c));
  }
  const mots = [];
  for (let i = 0; i < blocs[0].length; i++) blocs.forEach((b, j) => { if (i !== long - ec || j >= courts) mots.push(b[i]); });
  return mots;
}

const MASQUES = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
  (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
];

/* Ce qu'un masque coûte à la lecture : les longues bandes, les pavés, les faux motifs de repère, le déséquilibre. */
function penalite(m) {
  const n = m.length, lignes = [];
  for (let i = 0; i < n; i++) { lignes.push(m[i].map(Number).join('')); lignes.push(m.map(r => Number(r[i])).join('')); }
  let p = 0, noirs = 0;
  for (const l of lignes) {
    for (const b of l.match(/0{5,}|1{5,}/g) || []) p += b.length - 2;
    for (const motif of ['10111010000', '00001011101']) for (let i = l.indexOf(motif); i >= 0; i = l.indexOf(motif, i + 1)) p += 40;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) noirs++;
    if (x + 1 < n && y + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  return p + Math.floor(Math.abs(noirs * 20 - n * n * 10) / (n * n)) * 10;
}

/*
 * LE CODE d'un texte : ses rangées de modules (vrai : noir), sans la marge ; nul si le texte ne tient pas dans la version 15.
 */
export function codeQr(texte) {
  const octets = [...new TextEncoder().encode(String(texte))];
  let v = 1;
  while (v <= VERSION_MAX && 4 + (v < 10 ? 8 : 16) + octets.length * 8 > motsDeDonnees(v) * 8) v++;
  if (v > VERSION_MAX) return null;

  // Les données : le mode (octets), le compte, les octets, la fin, puis le remplissage jusqu'au dernier mot.
  const bits = [], pousser = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  pousser(4, 4); pousser(octets.length, v < 10 ? 8 : 16);
  for (const o of octets) pousser(o, 8);
  const place = motsDeDonnees(v) * 8;
  pousser(0, Math.min(4, place - bits.length));
  pousser(0, (8 - bits.length % 8) % 8);
  for (let rembourre = 0xEC; bits.length < place; rembourre ^= 0xEC ^ 0x11) pousser(rembourre, 8);
  const donnees = [];
  for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  const mots = entrelacer(donnees, v);

  // Les motifs fixes : les trois repères, les deux lignes de cadence, les mires, la version (dès la 7).
  const n = v * 4 + 17, m = Array.from({ length: n }, () => new Array(n).fill(false)), fixe = m.map(r => r.map(() => false));
  const poser = (x, y, noir) => { if (x >= 0 && x < n && y >= 0 && y < n) { m[y][x] = !!noir; fixe[y][x] = true; } };
  for (let i = 0; i < n; i++) { poser(6, i, i % 2 === 0); poser(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); poser(cx + dx, cy + dy, d !== 2 && d !== 4); }
  const mires = [];
  if (v > 1) {
    const combien = Math.floor(v / 7) + 2, pas = Math.ceil((v * 4 + 4) / (combien * 2 - 2)) * 2;
    for (let pos = n - 7; mires.length < combien - 1; pos -= pas) mires.unshift(pos);
    mires.unshift(6);
  }
  mires.forEach((cx, i) => mires.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === mires.length - 1) || (i === mires.length - 1 && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) poser(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const x = n - 11 + i % 3, y = Math.floor(i / 3), noir = (b >>> i) & 1; poser(x, y, noir); poser(y, x, noir); }
  }
  // Le format (le niveau L et le masque), écrit deux fois autour des repères ; sa place se réserve avant le zigzag.
  const format = masque => {
    const d = (1 << 3) | masque;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => (b >>> i) & 1;
    for (let i = 0; i <= 5; i++) poser(8, i, bit(i));
    poser(8, 7, bit(6)); poser(8, 8, bit(7)); poser(7, 8, bit(8));
    for (let i = 9; i < 15; i++) poser(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) poser(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) poser(8, n - 15 + i, bit(i));
    poser(8, n - 8, true);
  };
  format(0);

  // Le zigzag : deux colonnes à la fois, de la droite vers la gauche, en montant puis en descendant.
  let i = 0;
  for (let droite = n - 1; droite >= 1; droite -= 2) {
    if (droite === 6) droite = 5;
    for (let pas = 0; pas < n; pas++) for (let j = 0; j < 2; j++) {
      const x = droite - j, y = ((droite + 1) & 2) === 0 ? n - 1 - pas : pas;
      if (!fixe[y][x] && i < mots.length * 8) { m[y][x] = ((mots[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
    }
  }

  // Le masque qui se lit le mieux des huit.
  const masquer = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixe[y][x] && MASQUES[k](x, y)) m[y][x] = !m[y][x]; };
  let meilleur = 0, moindre = Infinity;
  for (let k = 0; k < 8; k++) {
    masquer(k); format(k);
    const p = penalite(m);
    if (p < moindre) { moindre = p; meilleur = k; }
    masquer(k);
  }
  masquer(meilleur); format(meilleur);
  return m;
}

/* Le même code en SVG : noir sur blanc quelle que soit la palette, sa marge de quatre modules comprise. Vide s'il ne tient pas. */
export function svgDuQr(texte, etiquette) {
  const m = codeQr(texte);
  if (!m) return '';
  const n = m.length, t = n + 8;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!m[y][x]) continue;
    let l = 1;
    while (x + l < n && m[y][x + l]) l++;
    d += `M${x + 4} ${y + 4}h${l}v1h-${l}z`;
    x += l;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${t} ${t}" role="img" aria-label="${etiquette}" shape-rendering="crispEdges"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
