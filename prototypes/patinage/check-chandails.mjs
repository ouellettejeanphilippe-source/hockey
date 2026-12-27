import assert from 'node:assert/strict';
import index from '../../data/index.json' with {type:'json'};
import {getTeamBand} from '../../js/logos.js';
import {chandail,cleTenue,motif,motifs} from './glace-chandails.js';

const coupes=Object.keys(motifs).filter(m=>m!=='auto');
assert.equal(coupes.length,8);
const dessins=new Set();
for(const coupe of coupes) {
  const pixels=[];
  for(let v=-18;v<=17;v++) for(let u=-24;u<=24;u++) {
    pixels.push(motif({coupe},u,v,Math.abs(u)>18));
  }
  dessins.add(pixels.join(','));
}
assert.equal(dessins.size,8);

const tenues=new Set();
for(const code of index.teams) for(const saison of index.seasons) {
  const {bg,stripe}=getTeamBand(code,saison);
  for(const clair of [false,true]) {
    const club={code,saison,bg,seconde:stripe,club:clair ? bg : null};
    const auto=chandail(club);
    assert.ok(coupes.includes(auto.coupe),cleTenue(club));
    for(const coupe of coupes) assert.equal(chandail({...club,motif:coupe}).coupe,coupe);
    tenues.add(cleTenue(club));
    if(code==='MTL') {
      assert.equal(motif(auto,14,-12,false),32);
      if(!clair) assert.equal(auto.bande,stripe);
      assert.equal(motif(auto,0,0,false),clair ? 32 : 37);
    }
  }
}
assert.equal(tenues.size,index.teams.length*index.seasons.length*2);
console.log(`${index.teams.length} clubs, ${tenues.size} combinaisons de test, huit motifs distincts.`);
