/*
 * LE TEXTE RÉENCODÉ DE TRAVERS (22 déc. 2026). Un fichier UTF-8 relu dans la page de code OEM de Windows en français
 * (CP850, celle de la console PowerShell) puis réécrit en UTF-8 : chaque caractère accentué devient deux ou trois signes,
 * « é » → « ├® », « à » → « ├á », « « » → « ┬½ », « — » → « ÔÇö ». Ce module reconnaît ces séquences (une tête d'octet
 * UTF-8 suivie de ses octets de suite, lus en CP850) et les redécode, segment par segment : le texte sain autour ne
 * bouge pas. Un « ├ » d'arbre de dossiers (« ├── ») n'est pas une séquence : « ─ » n'est pas un octet de suite.
 * Utilisé par check_encodage (le juge) et repare_encodage (la réparation).
 */
const HAUT = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµÞþÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0';
/* CP437 (la page de code OEM d'origine) diffère en partie : « é » y devient « ├⌐ », « — » « ΓÇö ». Les deux sont jugées. */
const HAUT437 = 'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0';
for (const [nom, t] of [['CP850', HAUT], ['CP437', HAUT437]]) if ([...t].length !== 128) throw new Error(`la table ${nom} n'a pas 128 signes`);
const TABLES = [HAUT, HAUT437].map(t => new Map([...t].map((c, i) => [c, 0x80 + i])));
/* Les têtes d'octet du français seulement : C2 « ┬ » (« », espaces, °), C3 « ├ » (les lettres accentuées), C5 « ┼ » (œ),
   E2 « Ô » (— ’ … €). Les autres (« ─ » C4, « ┘ » D9…) sont des traits d'arbre de dossiers : « ─┐ » n'est pas du texte abîmé. */
const TETES = new Map([[0xc2, 2], [0xc3, 2], [0xc5, 2], [0xe2, 3]]);
const decodeur = new TextDecoder('utf-8', { fatal: true });

/* La séquence qui commence à cs[i] dans une table, ou null : une tête du français, ses octets de suite, de l'UTF-8 valide. */
function lire(cs, i, O) {
  const n = TETES.get(O.get(cs[i])) || 0;
  if (!n || i + n > cs.length) return null;
  const octets = cs.slice(i, i + n).map(c => O.get(c));
  if (octets.slice(1).some(b => b === undefined || b < 0x80 || b > 0xbf)) return null;
  try { return { n, lu: cs.slice(i, i + n).join(''), vrai: decodeur.decode(Uint8Array.from(octets)) }; } catch { return null; }
}

/* Les séquences abîmées d'un texte : [{ i, lu, vrai }] (l'index, le mojibake, le caractère qu'il était). */
export function sequences(texte) {
  const r = [], cs = [...texte];
  let pos = 0;
  for (let i = 0; i < cs.length; i++) {
    const s = TABLES.map(O => lire(cs, i, O)).find(Boolean);
    if (s) { r.push({ i: pos, lu: s.lu, vrai: s.vrai }); pos += s.lu.length; i += s.n - 1; continue; }
    pos += cs[i].length;
  }
  return r;
}

/* Le texte réparé : chaque séquence redécodée, le reste intact. Répété tant qu'il en reste (un texte abîmé deux fois). */
export function reparer(texte) {
  for (let k = 0; k < 4; k++) {
    const s = sequences(texte);
    if (!s.length) return texte;
    let out = '', j = 0;
    for (const { i, lu, vrai } of s) { out += texte.slice(j, i) + vrai; j = i + lu.length; }
    texte = out + texte.slice(j);
  }
  return texte;
}
