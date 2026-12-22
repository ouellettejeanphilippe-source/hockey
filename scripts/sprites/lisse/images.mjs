/* Un PNG sans dépendance. */
import zlib from 'node:zlib';
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const bloc = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
export function png(w, h, rgba) {
  const L = [];
  for (let y = 0; y < h; y++) {   // le meilleur filtre par ligne (somme des écarts)
    let best = null;
    for (const f of [0, 1, 2, 4]) {
      const o = Buffer.alloc(w * 4 + 1); o[0] = f; let s = 0;
      for (let i = 0; i < w * 4; i++) {
        const p = y * w * 4 + i, a = i >= 4 ? rgba[p - 4] : 0, b = y ? rgba[p - w * 4] : 0, c = y && i >= 4 ? rgba[p - w * 4 - 4] : 0;
        const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
        const v = (rgba[p] - (f === 1 ? a : f === 2 ? b : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0)) & 255;
        o[i + 1] = v; s += v < 128 ? v : 256 - v;
      }
      if (!best || s < best.s) best = { s, o };
    }
    L.push(best.o);
  }
  const H = Buffer.alloc(13); H.writeUInt32BE(w); H.writeUInt32BE(h, 4); H[8] = 8; H[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', H), bloc('IDAT', zlib.deflateSync(Buffer.concat(L), { level: 9 })), bloc('IEND', Buffer.alloc(0))]);
}
