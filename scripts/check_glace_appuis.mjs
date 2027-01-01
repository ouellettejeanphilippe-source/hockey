// Le choix des images peut se vérifier sans canevas. On charge les deux
// planches du jeu depuis le disque pour exercer le vrai sélecteur.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ouvrirNouveau} from '../js/glace-nouveau.js';
import {BATON,POIGNET,MEJ,partDuBonus,W,lame} from '../js/physique.js';
import {chandail,clubEnBlanc,motif,motifs} from '../js/glace-chandails.js';
import {getTeamBand,TEAM_COLORS} from '../js/logos.js';
import {actionDuJeu,noterAction} from '../js/glace-actions.js';

const reseau=globalThis.fetch;
globalThis.fetch=async url=>new Response(await readFile(url));
const rendu=await ouvrirNouveau().finally(()=>{globalThis.fetch=reseau;});
assert.equal(MEJ.plateau,.04);
for(const signe of [-1,1]) {
  assert.equal(partDuBonus(signe*.04),1);
  assert.ok(partDuBonus(signe*.08)<.8 && partDuBonus(signe*.08)>0);
}
assert.equal(partDuBonus(null),0);
assert.equal(clubEnBlanc('A'),'B');
assert.equal(clubEnBlanc('B'),'A');
function tenue(code,clair,saison='2025-26') {
  const {bg,stripe}=getTeamBand(code,saison);
  return chandail({code,saison,bg,seconde:stripe,club:clair?bg:null});
}
for(const code of Object.keys(TEAM_COLORS))for(const an of [1976,1996,2007,2025]) {
  const a=tenue(code,true,an),b=tenue(code,false,an);
  assert.equal(a.fond,'#f6f7fb',`${code} visiteur ${an}`);
  assert.notEqual(a.fond,b.fond,code);
  for(const u of [a,b])for(const cle of ['fond','bande','filet','epaule','pantalon','casque','gant','numero'])
    assert.match(u[cle],/^#[a-f0-9]{6}$/i,`${code} ${an} ${cle}`);
}
assert.equal(motif(tenue('MTL',false),0,0,false),37);
for(const an of [1976,1993,2007,2025]) {
  const ch=tenue('MTL',false,an);
  assert.equal(ch.fond,'#c8102e');
  assert.equal(ch.bande,'#192168');
  assert.equal(ch.epaule,ch.fond);
  for(const manche of [true,false]) {
    const tons=Array.from({length:35},(_,i)=>motif(ch,0,i-17,manche));
    assert.ok(tons.filter(t=>t===32).length>=23 && tons.includes(42) && tons.includes(37));
  }
}
assert.equal(tenue('MTL',true).epaule,tenue('MTL',true).fond);
assert.equal(tenue('NYR',false).pantalon,'#ce1126');
assert.equal(tenue('BOS',true).epaule,tenue('BOS',false).fond);
assert.equal(tenue('DET',false).pantalon,tenue('DET',false).fond);
assert.notEqual(tenue('COL',false,2019).pantalon,tenue('COL',false,2020).pantalon);
const donnees=async nom=>JSON.parse(await readFile(new URL(`../data/${nom}.json`,import.meta.url),'utf8'));
const index=await donnees('index'),clubs=new Set();
let uniformes=0;
for(const saison of index.seasons) {
  const {players}=await donnees(`seasons/${saison}`);
  for(const code of new Set(players.map(p=>p.t))) {
    clubs.add(code);
    for(const clair of [false,true]) {
      const m=tenue(code,clair,saison),qui=`${code} ${saison} ${clair?'visiteur':'domicile'}`;
      assert.ok(m.style && motifs[m.coupe] && m.manche.length,qui);
      assert.equal(m.fond==='#f6f7fb',clair,qui);
      assert.notEqual(m.fond,m.numero,qui);
      assert.notEqual(m.fond,m.bande,qui);
      for(const u of [-23,-14,0,14,23])for(let v=-18;v<=17;v++) {
        const ton=motif(m,u,v,Math.abs(u)>18);
        assert.ok([32,37,42,47,56].includes(ton),`${qui} : ${u}, ${v}`);
      }
      uniformes++;
    }
  }
}
assert.deepEqual(clubs,new Set(index.teams));
assert.equal(tenue('NYR',false).inscription,'RANGERS');
assert.equal(tenue('CAR',true).inscription,'CANES');
assert.equal(tenue('QUE',false,1994).style,'lys');
assert.notEqual(tenue('ANA',false,1997).fond,tenue('ANA',false,2025).fond);
assert.notEqual(tenue('VAN',false,1980).style,tenue('VAN',false,2008).style);
console.log(`${clubs.size} clubs, ${uniformes} uniformes vérifiés sur ${index.seasons.length} saisons.`);
{
  const s={id:'A',equipe:'A',x:0,y:0,cap:0,rayon:.5,surGlace:true},o={...s,id:'B',equipe:'B',x:1};
  const r={...lame(s),passeVers:'A'},e={rondelle:r,patineurs:[s,o],t:1};
  r.x+=4;s.tenaitTir=true;
  assert.equal(actionDuJeu(s,'recoit1',e,0).frappe,-1);
  s.tenaitTir=false;r.x-=2;
  assert.equal(actionDuJeu(s,'recoit1',e,0).uneMain,1);
  r.passeVers=null;s.petit=.12;
  assert.ok(actionDuJeu(s,'harpon',e,0).mains[0]<10);
  assert.equal(actionDuJeu(s,'repos',e,0),undefined);
  s.y=o.y=r.y=W/2-.65;r.x=.5;
  assert.ok(actionDuJeu(s,'repos',e,0).pas);
  s.y=o.y=r.y=0;
  for(const [type,options,pose,cle] of [
    ['tir',{snap:true},'tir2','geste'],['tir',{uneTemps:true},'frappe2','frappe'],
    ['botte',{ramene:true},'repos','pas'],['deviation',{voulue:true},'repos','mains'],
    ['bloc',{},'repos','geste'],['leve',{ok:true},'repos','auSol'],['echec',{poids:100},'repos','geste']]) {
    noterAction(e,s,{type,sur:o.id,...options},0);
    assert.ok(actionDuJeu(type==='echec'?o:s,pose,e,80)[cle],type);
    if(type==='leve')assert.ok(actionDuJeu(o,pose,e,80).mains[3]>0);
  }
}
{
  // LE BÂTON VIT (JP, 31 déc. 2026) : porté, il va du coup droit au revers et revient, sans saut ; la main du joueur l'emporte ; la réception recule avec la passe.
  for(const main of [-1,1]) for(const vite of [2,9.5]) {
    const s={id:'A',equipe:'A',x:0,y:0,vx:vite,vy:0,cap:0,lat:main*.25,rayon:.5,surGlace:true,p:{main,maniement:.6}},e={rondelle:{porteur:'A',x:1,y:0},patineurs:[s],t:1};
    const suivre=(de,n,dos)=>Array.from({length:n},(_,i)=>{const m=actionDuJeu(s,'glisse',e,de+i*1000/60,dos).mains;return {cote:(m[1]+m[5])*-main,loin:m[0]+m[4],rondelle:(m[1]+m[5]+m[7])*-main};});
    const vus=suivre(1000,240),large=Math.max(...vus.map(v=>v.cote)),saut=Math.max(...vus.slice(1).map((v,i)=>Math.hypot(v.cote-vus[i].cote,v.loin-vus[i].loin,v.rondelle-vus[i].rondelle)));
    assert.ok(large>(vite<8?25:12),`la palette ne va pas au revers : ${large.toFixed(1)} px à ${vite} m/s`);
    assert.ok(Math.min(...vus.map(v=>v.cote))>-1 && vus.filter(v=>v.cote<3).length>20,'elle revient au coup droit');
    assert.ok(saut<8,`la palette saute de ${saut.toFixed(1)} px`);
    assert.ok(vus.some(v=>v.rondelle>v.cote+2),'la rondelle part avant la palette');
    if(vite>8)assert.ok(Math.max(...vus.map(v=>v.loin))>8,'lancé, il la pousse devant');
    assert.ok(Math.max(...suivre(5000,240,1).map(v=>v.cote))<large*.5,'vu de dos, la rondelle reste à côté du corps');
    s.lat=-main*.6;
    const mene=suivre(9000,90).slice(-20);
    assert.ok(mene.every(v=>Math.abs(v.cote-.85*45)<1.5),'la main du joueur mène la palette');
    s.lat=main*.25;
    s.anim={passeVue:{x:-20,y:0}};noterAction(e,s,{type:'prise',passe:true},20000);
    const recul=Array.from({length:26},(_,i)=>{const m=actionDuJeu(s,'recoit2',e,20000+i*16).mains;return m[0]+m[4];});
    assert.ok(Math.min(...recul)<-15 && Math.abs(recul[25])<3,`la réception recule de ${Math.min(...recul).toFixed(1)} px, finit à ${recul[25].toFixed(1)}`);
  }
}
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
for(const main of [-1,1])for(let i=0;i<96;i++) {
  const dir=i/12;
  const s={p:{main,vMax:9},vx:0,vy:0,cap:dir*Math.PI/4,anim:{tir:1000,forceFrappe:1}};
  function pose(nom,ms,force=0) {
    s.charge=force*BATON.charge;
    const k=rendu.choisir(s,nom,dir,ms<0,1+ms/1000,false,1000+ms);
    const a=rendu.angle(k,dir,main,s);
    const reprise={dessinNeuf:k,balancier:a.frappe,mainsNeuves:a.mains,pliNeuf:a.baisse,leveNeuf:a.leve,lameNeuve:a.retard};
    const revu=rendu.angle(k,dir,main,reprise).tir;
    assert.equal(!!revu,!!a.tir);
    if(revu)for(const cle of Object.keys(a.tir))assert.ok(Math.abs(revu[cle]-a.tir[cle])<1e-6,'même frappé en reprise');
    if(a.tir) {
      const {hx,hy,bx,by,x,y}=a.tir;
      assert.ok(Math.abs((hx-x)*(by-y)-(hy-y)*(bx-x))<1e-6,'deux mains sur le manche');
    }
    return a;
  }
  assert.ok(!pose('charge2',-300,POIGNET.a).tir);
  const arme=pose('charge3',-30,1);
  assert.ok(arme.tir.y<arme.lameY-140-35,'palette levée derrière');
  assert.equal(arme.leve,0,'rondelle sur la glace');
  assert.equal(pose('frappe1',0).frappe,-1);
  assert.ok(!pose('frappe2',60).tir,'contact');
  const suivi=pose('frappe3',163);
  assert.ok(Math.abs(suivi.tir.x-arme.tir.x)>55,'traversée du bâton');
  assert.ok(!pose('repos',321).tir && pose('tir1',330).frappe===0,'retour et poignet sans armé de frappé');
}
console.log(`${images} images : série A, cycle complet et retour au repos.`,{lourd,vif});
