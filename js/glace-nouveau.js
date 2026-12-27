import { tenueLisse, mouvementDeFoulee } from './glace-lisse.js';
// Quatre hauteurs du bâton sur le même cycle de 24 appuis, puis douze temps de glisse.
const TEMPS = 4*24+12, POSTURE = 8*TEMPS;
// Chaque case de 224 × 176 est rangée sans ses marges transparentes.
let planches;
async function ouvrir() {
  const r = await fetch(new URL('../data/glace-foulees.bin',import.meta.url));
  if (!r.ok) throw Error('Planches indisponibles');
  const flux = r.body.pipeThrough(new DecompressionStream('gzip'));
  const octets = new Uint8Array(await new Response(flux).arrayBuffer());
  let n = 0;
  const cases = Array.from({length:5*POSTURE}, () => {
    const [x,y,w,h,px,py,nx,ny,pente] = octets.subarray(n,n+9);
    n += 9;
    const pixels = octets.subarray(n,n+w*h);
    n += w*h;
    return {x,y,w,h,px,py,nx,ny,pente:(pente-128)/100,pixels};
  });
  if (n !== octets.length) throw Error('Planches incomplètes');
  return cases;
}

function palette(club) {
  const tons = '000000 100d23 191533 282348 403a5c 143474 234f9c 3470c5 70aae3 b3d9ef f5ffff 730e30 9c122d d31832 ef2638 ff5046 a34935 e39051 ffc481 ffe8ae 88889e 28234a'.split(' ');
  const couleurs = tons.map(t => t.match(/../g).map(c => parseInt(c,16)));
  function tissu(i,hex,teintes) {
    const rgb = hex.slice(1).match(/../g).map(c => parseInt(c,16));
    teintes.forEach((part,j) => {
      couleurs[i+j] = rgb.map((c,k) => Math.round(c+(part<0 ? couleurs[1][k]-c : 255-c)*Math.abs(part)));
    });
  }
  const tenue = tenueLisse(club);
  const marine = club.code === 'MTL' && club.seconde;
  const fonce = marine || (club.code === 'BOS' ? '#121212' : tenue.pantalon);
  const reflets = [-.24,0,.23,.49];
  tissu(11,tenue.chandail,[-.48,-.21,0,.14,.31]);
  tissu(5,fonce,reflets);
  tissu(22,club.club ? '#f4f8ff' : marine || tenue.casque,reflets);
  tissu(26,tenue.blanc,reflets);
  tissu(30,tenue.lisere,[-.14,0]);
  return couleurs.map(([r,g,b],i) => [r,g,b,i ? 255 : 0]);
}

function teindre(f,tons,numero,club,vue) {
  const c = document.createElement('canvas');
  c.width = f.w; c.height = f.h;
  const g = c.getContext('2d'), im = g.createImageData(f.w,f.h), pixels = new Uint32Array(im.data.buffer);
  for (let i=0;i<f.pixels.length;i++) {
    let ton = f.pixels[i];
    if (!ton) continue;
    const y = Math.floor(i/f.w);
    if (ton>=5 && ton<=8) {
      if (y<18) ton += 17; // casque
      else if (y<44 || y>69) ton += 21; // bandes du chandail et des bas
    } else if ((ton===9 || ton===10) && y>=18 && y<80) ton += 21;
    pixels[i] = tons[ton];
  }
  g.putImageData(im,0,0);
  if (vue===4 && club.ecusson) {
    g.save(); g.translate(112-f.x,38); g.scale(1.1,1.1);
    club.peindreEcusson(g,club.ecusson,0,0); g.restore();
  }
  if (f.nx && Number.isInteger(numero)) {
    g.setTransform(1,f.pente,0,1,f.nx-f.x,f.ny-f.y);
    g.font = 'bold 17px Arial'; g.textAlign = 'center';
    g.lineWidth = 3; g.strokeStyle = '#101227'; g.fillStyle = '#fff';
    g.strokeText(numero,0,6,18); g.fillText(numero,0,6,18);
  }
  return c;
}

export async function ouvrirNouveau() {
  planches ||= ouvrir().catch(e => { planches = null; throw e; });
  const cases = await planches, clubs = new WeakMap(), mouvements = new WeakMap();
  function choisir(s,pose,dir,porte,t,calme,now=t*1000) {
    let vue = (Math.round(dir)+2)%8;
    if (s.dessinNeuf != null) return s.dessinNeuf < 0 ? -1 :
      Math.floor(s.dessinNeuf/POSTURE)*POSTURE+vue*TEMPS+s.dessinNeuf%TEMPS;
    if (!/^(repos|glisse|protege|patin\d|virage[DG]\d)$/.test(pose)) return -1;
    const pousse = /^(patin|virage[DG][1-8])/.test(pose);
    const v = Math.hypot(s.vx,s.vy)/(s.p?.vMax || 9);
    const geste = mouvementDeFoulee(s,pose,now,porte);
    const protege = pose === 'protege' || geste.courbe;
    // A : patinage, B : pointe, C : glisse, D : protection, E : départ.
    const cible = protege ? 3 : geste.phase==null ? 2 : geste.depart || v<.38 ? 4 : v>.77 ? 1 : 0;
    let m = mouvements.get(s);
    if (!m || t<m.t || t-m.t>.5) {
      m = {t,posture:cible,depuis:t,leve:0,phase:0,vue};
      mouvements.set(s,m);
    }
    // Comme dans Lisse, un cap qui oscille à la limite de deux vues ne fait pas clignoter le joueur.
    if (Math.abs((dir+14-m.vue)%8-4)<.6) vue=m.vue;
    m.vue=vue;
    if (cible !== m.posture && (protege || t-m.depuis>.12)) {
      m.posture = cible; m.depuis = t;
    }
    const dt = t-m.t;
    m.t = t;
    m.leve = porte ? 0 : Math.min(1,Math.max(0,m.leve+dt*(pousse && v<.86 ? 9 : -7)));
    // Les deux pieds se rejoignent aux temps 0 et 12 de cette planche.
    if (geste.phase!=null) m.phase = Math.round(geste.phase*24)%24;
    const hauteur = Math.round(m.leve*3);
    const i = calme ? 96 : geste.phase!=null || hauteur ? hauteur*24+m.phase : 96+Math.floor(t*12)%12;
    return (m.posture*8+vue)*TEMPS+i;
  }
  function peindre(cx,index,p,club,numero,sx,sy,virage) {
    if (!clubs.has(club)) clubs.set(club,{tons:new Uint32Array(new Uint8Array(palette(club).flat()).buffer),cache:new Map()});
    const {tons,cache} = clubs.get(club), f = cases[index];
    const vue = Math.floor(index/TEMPS)%8;
    const cle = index*101+(f.nx ? numero ?? 100 : 100)+(vue===4 && club.ecusson ? cases.length*101 : 0);
    if (!cache.has(cle)) {
      if (cache.size>=192) cache.delete(cache.keys().next().value);
      cache.set(cle,teindre(f,tons,numero,club,vue));
    }
    cx.save(); cx.translate(p.x,p.y); cx.scale(sx,sy);
    cx.imageSmoothingEnabled = false;
    cx.fillStyle = '#13265136'; cx.beginPath(); cx.ellipse(0,0,33,7,0,0,Math.PI*2); cx.fill();
    // Incliner les épaules autour de la palette sans déplacer la rondelle.
    const penche = Math.max(-1,Math.min(1,virage/5))*Math.cos(vue*Math.PI/4)*.11;
    if (penche) cx.transform(1,0,-penche,1,penche*(f.py-140),0);
    cx.drawImage(cache.get(cle),f.x-112,f.y-140);
    cx.restore();
  }
  return {choisir,peindre,contact:index => cases[index]};
}
