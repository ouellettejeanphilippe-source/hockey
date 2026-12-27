// Le choix des images peut se vérifier sans canevas. On charge les deux
// planches du jeu depuis le disque pour exercer le vrai sélecteur.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ouvrirNouveau} from '../js/glace-nouveau.js';

const reseau=globalThis.fetch;
globalThis.fetch=async url=>new Response(await readFile(url));
const rendu=await ouvrirNouveau().finally(()=>{globalThis.fetch=reseau;});
let images=0;
for(const hz of [30,60,120]) for(const main of [-1,1]) for(const agilite of [.95,1,1.05]) for(const porte of [true,false]) {
  const s={id:'A:1',p:{main,agilite,vMax:9},foulee:0,anim:{},lat:0};
  let precedent;
  const appuis=new Set();
  for(let i=0;i<8*hz;i++) {
    const t=i/hz,dir=(6+Math.min(8,Math.max(0,(t-3)*4)))%8;
    const v=Math.max(0,Math.min(9,(t-.5)*12,(6.5-t)*12));
    s.cap=dir*Math.PI/4;
    s.vx=v*Math.cos(s.cap); s.vy=v*Math.sin(s.cap);
    s.pousse=+(v>0 && t<5.6);
    if(s.pousse)s.foulee=(s.foulee+1.25/hz)%1;
    const pose=s.pousse ? 'patin1' : v>2 ? 'freinage1' : v>0 ? 'glisse' : 'repos';
    const k=rendu.choisir(s,pose,dir,porte,t,false);
    assert.equal(rendu.choisir(s,pose,dir,porte,t,false),k,'deux lectures du même instant');
    const a=rendu.angle(k,dir,main,s);
    if(porte)assert.equal(a.leve,0,'palette au sol');
    assert.ok(a.cle>=0 && a.cle<48*25,'changement de série');
    const phase=a.cle%25;
    if(s.pousse) {
      assert.ok(phase<24);
      appuis.add(phase);
      if(precedent!=null)assert.ok((phase-precedent+24)%24<=3,'rupture de foulée');
      precedent=phase;
    }
    if(t>7)assert.equal(phase,24,'repos');
    images++;
  }
  assert.equal(appuis.size,24);
}
function mesurer(agilite) {
  const s={p:{agilite,main:1,vMax:9},vx:6,vy:0,cap:0,anim:{},pousse:1};
  let precedent,temps=0,penche=0;
  for(let i=0;i<300;i++) {
    s.foulee=i/48%1;
    const k=rendu.choisir(s,'patin1',0,false,i/60,false);
    const a=rendu.angle(k,0,1,s), phase=a.cle%25;
    if(i)temps+=(phase-precedent+24)%24;
    precedent=phase;
    penche=Math.max(penche,a.penche);
  }
  return {temps,penche};
}
const lourd=mesurer(.95),vif=mesurer(1.05);
assert.ok(lourd.temps<vif.temps && lourd.penche>vif.penche,'cadence et épaules à vitesse égale');
console.log(`${images} images : série A, cycle complet et retour au repos.`,{lourd,vif});
