// La planche source garde les cinq attitudes. Le téléphone ne charge que
// la première, avec ses deux regards et ses demi-angles de rotation.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';

const source=gunzipSync(readFileSync(new URL('../prototypes/patinage/angles.bin',import.meta.url)));
const vues=48, temps=24, morceaux=[];
let n=0;
for(const bloc of ['corps','gauche','droite','rotation']) {
  for(let serie=0;serie<5;serie++) {
    const debut=n;
    if(bloc==='corps') {
      for(let i=0;i<vues*(temps+1);i++)n+=13+source[n+2]*source[n+3];
    } else if(bloc==='rotation')n+=vues*4*760;
    else for(let i=0;i<vues*temps;i++)n+=2+source.readUInt16LE(n)*3;
    if(serie===0)morceaux.push(source.subarray(debut,n));
  }
}
assert.equal(n,source.length);
writeFileSync(new URL('../data/glace-foulees.bin',import.meta.url),gzipSync(Buffer.concat(morceaux),{level:9}));
