function transition(f,id,grilles) {
  const t=id%25===24?0:id%25;
  const phase=Math.floor(t/6),part=t/6-phase;
  const base=Math.floor(id/25)*4;
  const a=(base+phase)*760,b=(base+(phase+1)%4)*760;
  const champ=new Float32Array(760);
  for(let k=0;k<760;k++)champ[k]=(grilles[a+k]*(1-part)+grilles[b+k]*part)/16;
  const w=f.w+16,h=f.h+16,x=f.x-8,y=f.y-8;
  const pixels=new Uint8Array(w*h);
  for(let j=0;j<h;j++){
    const v=Math.max(0,Math.min(18.99,(y+j-8)/8)),l=v|0,r=v-l;
    for(let i=0;i<w;i++){
      const u=Math.max(0,Math.min(17.99,(x+i-36)/8)),k=u|0,s=u-k;
      const p=(l*19+k)*2;
      const dx=(1-r)*((1-s)*champ[p]+s*champ[p+2])+r*((1-s)*champ[p+38]+s*champ[p+40]);
      const dy=(1-r)*((1-s)*champ[p+1]+s*champ[p+3])+r*((1-s)*champ[p+39]+s*champ[p+41]);
      const xx=Math.round(i-8-dx),yy=Math.round(j-8-dy);
      if(xx>=0&&xx<f.w&&yy>=0&&yy<f.h)pixels[j*w+i]=f.pixels[yy*f.w+xx];
    }
  }
  return {...f,w,h,x,y,pixels,remonte:(f.remonte||0)+8};
}

import { tenueLisse, mouvementDeFoulee } from '../../js/glace-lisse.js';
import { chandail, motif } from './glace-chandails.js';
// Quatre hauteurs du bâton sur le même cycle de 24 appuis, puis douze temps de glisse.
const TEMPS = 4*24+12, POSTURE = 8*TEMPS;
const VUES=48, APPUIS=25;
// Les deux demi-foulées partagent le même dessin au passage du pied sous le joueur.
const pasDe = i => i>=96 ? 24 : i%24;
let planches;
async function ouvrir() {
  const r = await fetch(new URL('./angles.bin',import.meta.url));
  if (!r.ok) throw Error('Planches indisponibles');
  const flux = r.body.pipeThrough(new DecompressionStream('gzip'));
  const octets = new Uint8Array(await new Response(flux).arrayBuffer());
  let n = 0;
  const cases = Array.from({length:5*VUES*APPUIS}, () => {
    const [x,y,w,h,hx,hy,bx,by,tx,ty,nx,ny,pente] = octets.subarray(n,n+13);
    n += 13;
    const pixels = octets.subarray(n,n+w*h);
    n += w*h;
    return {x,y,w,h,hx,hy,bx,by,tx,ty,nx,ny,pente:(pente-128)/100,pixels};
  });
  for(const sens of [-1,1]) for (const [indice,f] of cases.entries()) {
    if(indice%25===24)continue;
    const taille=(octets[n]+octets[n+1]*256)*3;
    n+=2;f[sens]=octets.subarray(n,n+taille);n+=taille;
  }
  cases.grilles=new Int8Array(octets.buffer,n,760*960);n+=760*960;
  if (n !== octets.length) throw Error('Planches incomplètes');
  return cases;
}

function palette(club,modele) {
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
  const plis=[-.48,-.21,0,.14,.31];
  tissu(11,modele.fond,plis);
  tissu(5,fonce,reflets);
  tissu(22,modele.casque,reflets);
  tissu(26,modele.bande,reflets);
  tissu(30,modele.filet,[-.14,0]);
  [modele.fond,modele.bande,modele.filet,modele.epaule].forEach((couleur,i)=>tissu(32+i*5,couleur,plis));
  return couleurs.map(([r,g,b],i) => [r,g,b,i ? 255 : 0]);
}

function teindre(f,tons,numero,club,vue,miroir,modele) {
  const c = document.createElement('canvas');
  c.origineX=f.x;
  c.origineY=f.y;
  // Deux rangées transparentes empêchent le filtrage de copier le bas du
  // patin au-dessus du casque en prélevant la couche des gants.
  c.width=f.w; c.height=f.h*2+2;
  const g=c.getContext('2d'), im=g.createImageData(f.w,c.height), pixels=new Uint32Array(im.data.buffer);
  const sin=Math.sin(vue*Math.PI/24),cos=Math.cos(vue*Math.PI/24);
  // Les marges transparentes du regard et des vues intermédiaires ne font pas partie du torse.
  const centreX=f.nx || 112+sin*5,centreY=f.ny || f.y+(f.remonte||0)+33;
  const pente=f.nx ? f.pente : .32*sin*cos;
  // Le bit 5 marque les gants et l'avant-bras qui recouvrent le manche.
  for (let i=0;i<f.pixels.length;i++) {
    const code=f.pixels[i];
    if (!code) continue;
    const ton=code&31;
    let couleur=tons[ton];
    const gant=(code&32) && ton>=26 && ton<=29 && Math.hypot(f.x+i%f.w-f.bx,f.y+Math.floor(i/f.w)-f.by)<10;
    if (gant) couleur=tons[ton-21];
    else if ((ton>=11 && ton<=15 || ton>=26) && !(modele.coupe==='ceinture' && !modele.clair)) {
      const u=f.x+i%f.w-centreX, v=f.y+Math.floor(i/f.w)-centreY-pente*u;
      if (v>=-18 && v<=17) {
        const ombre=ton<=15 ? ton-11 : ton<30 ? ton-25 : ton-28;
        couleur=tons[motif(modele,u,v,!!(code&32) || Math.abs(u)>18)+ombre];
      }
    }
    pixels[i]=couleur;
    if (code&32) pixels[i+f.pixels.length+2*f.w]=couleur;
  }
  g.putImageData(im,0,0);
  if (Math.abs(vue-24)<=3 && club.ecusson && modele.coupe!=='chevron') {
    g.save(); g.translate(112-f.x+(24-vue)*3,36+(f.remonte||0)); g.scale(miroir ? -1.1 : 1.1,1.1);
    club.peindreEcusson(g,club.ecusson,0,0); g.restore();
  }
  if (f.nx && Number.isInteger(numero)) {
    g.setTransform(1,f.pente,0,1,f.nx-f.x,f.ny-f.y);
    if (miroir) g.scale(-1,1);
    g.font = 'bold 17px Arial'; g.textAlign = 'center';
    g.lineWidth = 3; g.strokeStyle = modele.clair ? '#ffffff' : '#101227'; g.fillStyle = modele.numero;
    g.strokeText(numero,0,6,18); g.fillText(numero,0,6,18);
  }
  return c;
}

export async function ouvrirNouveau() {
  planches ||= ouvrir().catch(e => { planches = null; throw e; });
  const cases = await planches, clubs = new WeakMap(), mouvements = new WeakMap(), precedents = new WeakMap();
  function choisir(s,pose,dir,porte,t,calme,now=t*1000) {
    let vue = (Math.round(dir)+2)%8;
    if (s.dessinNeuf != null) return s.dessinNeuf < 0 ? -1 :
      Math.floor(s.dessinNeuf/POSTURE)*POSTURE+vue*TEMPS+s.dessinNeuf%TEMPS;
    if (!/^(repos|glisse|protege|patin\d|virage[DG]\d|freinage\d|recoit\d)$/.test(pose)) return -1;
    const frein = pose.startsWith('freinage'), recoit = pose.startsWith('recoit');
    const pousse = /^(patin|virage[DG][1-8])/.test(pose);
    const v = Math.hypot(s.vx,s.vy)/(s.p?.vMax || 9);
    const geste = mouvementDeFoulee(s,frein || recoit ? 'glisse' : pose,now,porte);
    const protege = frein || pose === 'protege' || geste.courbe;
    // A : patinage, B : pointe, C : glisse, D : protection, E : départ.
    const cible = protege ? 3 : !pousse ? (v>.42 ? 0 : 2) : geste.depart || v<.38 ? 4 : v>.77 ? 1 : 0;
    let m = mouvements.get(s);
    if (!m || t<m.t || t-m.t>.5) {
      m = {t,now,posture:cible,cible,depuis:t,leve:0,u:pousse ? geste.phase ?? 0 : 0,
        moteur:s.foulee,course:pousse,glisse:0,vue,dir};
      mouvements.set(s,m);
    }
    const ecart = Math.abs((dir+14-m.vue)%8-4);
    if (ecart<.54) vue=m.vue;
    m.vue=vue;
    // Un seul instant de freinage ne doit pas intercaler une silhouette accroupie.
    if (cible!==m.cible) { m.cible=cible; m.depuis=t; }
    const fige=t===m.t;
    const dt = fige ? Math.min(.05,Math.max(0,now-m.now)/1000) : t-m.t;
    const delta=(dir-m.dir+12)%8-4;
    if (Math.abs(delta)>.22) {m.regard=Math.sign(delta);m.fin=now+120;}
    else if(now>=m.fin)m.regard=0;
    m.dir=(m.dir+8+delta*(calme ? 1 : 1-Math.exp(-dt*37)))%8;
    m.now=now;
    m.t = t;
    // Le moteur cesse d'avancer la foulée quand la poussée s'arrête. Finir le tour
    // à la cadence de Lisse et reprendre par les écarts du moteur, jamais sa phase absolue.
    const pas = ((s.foulee ?? 0)-(m.moteur ?? 0)+1)%1;
    m.moteur=s.foulee;
    const stable = t-m.depuis>=(cible===2 ? .32 : protege ? .11 : .14);
    // De debout à accroupi, passer par les genoux fléchis. Garder la même
    // échelle et le même appui, même si le joueur repart pendant la transition.
    function changerPosture() {
      if (!stable || cible===m.posture || t<m.prochain) return;
      const basse = p => p===1 || p===3;
      m.posture = (m.posture===2 && basse(cible)) || (cible===2 && basse(m.posture)) ? 0 : cible;
      m.prochain=t+.12;
    }
    if (m.course) {
      m.u += pousse && pas<.5 && !(fige && pas===0) ? pas : dt*(geste.cadence ?? 1.3);
      if (m.u>=1-1e-8) {
        m.u=Math.max(0,m.u-1);
        changerPosture();
        if (!pousse) { m.course=false; m.u=0; m.glisse=0; }
      }
    } else {
      changerPosture();
      if (pousse) m.course=true;
      else m.glisse=(m.glisse+dt*12)%12;
    }
    m.leve = porte || recoit ? 0 : Math.min(1,Math.max(0,m.leve+dt*(pousse && v<.86 ? 9 : -7)));
    const hauteur = Math.round(m.leve*3);
    const phase = Math.floor(m.u*24+1e-8)%24;
    const i = calme ? 96 : m.course || hauteur ? hauteur*24+phase : 96+Math.floor(m.glisse);
    return (m.posture*8+vue)*TEMPS+i;
  }
  function angle(index,dir,main=1,s) {
    dir=mouvements.get(s)?.dir ?? dir;
    const cap=dir*Math.PI/4, miroir=main<0;
    const tour=((miroir ? 4-dir : dir)+10)%8*6;
    const m=mouvements.get(s);
    let pas=Math.round(tour*2)%96;
    if(m){
      const distance=Math.abs((tour*2-m.pas+144)%96-48);
      if(distance<.74)pas=m.pas;
      m.pas=pas;
    }
    const demi=pas%2,vue=Math.floor(pas/2);
    const base=Math.floor(index/POSTURE)*VUES*APPUIS+pasDe(index%TEMPS);
    const cle=base+vue*APPUIS;
    const leve=index%TEMPS>=96 ? 0 : Math.floor(index%TEMPS/24)/3;
    const i=Math.floor(tour), part=tour-i;
    const A=cases[base+i*APPUIS], B=cases[base+((i+1)%VUES)*APPUIS];
    let tx=A.tx+(B.tx-A.tx)*part, ty=A.ty+(B.ty-A.ty)*part;
    const gauche=cases[cle],droite=cases[cle+((vue+1)%48-vue)*25];
    const prise=demi ? {hx:(gauche.hx+droite.hx)/2,hy:(gauche.hy+droite.hy)/2,bx:(gauche.bx+droite.bx)/2,by:(gauche.by+droite.by)/2,tx:(gauche.tx+droite.tx)/2,ty:(gauche.ty+droite.ty)/2} : gauche;
    for(let i=0;i<12;i++){
      const vx=prise.hx+prise.bx-2*tx,vy=prise.hy+prise.by-2*ty;
      if(Math.abs(vx*(prise.hy-ty)-vy*(prise.hx-tx))<=4.3*Math.hypot(vx,vy))break;
      tx+=(prise.tx-tx)*.2;ty+=(prise.ty-ty)*.2;
    }
    const dx=8*Math.tanh((tx-112)/16), dy=2+3*Math.sin(cap);
    const px=112+(tx+dx-112)*(miroir?-1:1);
    const f=prise;
    let hausse=leve*17;
    // Limiter le soulèvement à ce que les deux gants peuvent retenir.
    for(;hausse>0;hausse=Math.max(0,hausse-1)){
      const vx=f.hx+f.bx-2*tx,vy=f.hy+f.by-2*(ty-hausse);
      if(Math.abs(vx*(f.hy-ty+hausse)-vy*(f.hx-tx))<=4.3*Math.hypot(vx,vy))break;
    }
    const py=ty+dy-hausse;
    return {demi,prise,regard:(mouvements.get(s)?.regard || 0)*(miroir?-1:1),cle,vue,cap,miroir,leve,px,py,dx,dy,joueur:s};
  }
  function contact(index,r=angle(index,Math.floor(index/TEMPS)%8-2)) {
    return {px:r.px,py:r.py,pixels:cases[r.cle].pixels};
  }
  function peindre(cx,index,p,club,numero,sx,sy,virage,r) {
    if (!clubs.has(club)) {
      const modele=chandail(club);
      clubs.set(club,{modele,tons:new Uint32Array(new Uint8Array(palette(club,modele).flat()).buffer),cache:new Map()});
    }
    const {tons,cache,modele}=clubs.get(club), f=cases[r.cle], sens=r.miroir ? -1 : 1;
    const cle=r.demi*5e7+((r.regard||0)+1)*1e7+(r.cle*101+(f.nx ? numero ?? 100 : 100))*4+(r.miroir ? 2 : 0)+(club.ecusson ? 1 : 0);
    if (!cache.has(cle)) {
      if (cache.size>=240) cache.delete(cache.keys().next().value);
      let pose=f;
      const diff=f[r.regard];
      if(diff?.length){
        const w=f.w+20,h=f.h+8,x=f.x-10,y=f.y-5,pixels=new Uint8Array(w*h);
        for(let j=0;j<f.h;j++)pixels.set(f.pixels.subarray(j*f.w,(j+1)*f.w),(j+5)*w+10);
        for(let j=0;j<diff.length;j+=3)pixels[(diff[j+1]-y)*w+diff[j]-x]=diff[j+2];
        pose={...f,x,y,w,h,pixels,remonte:5};
      }
      if(r.demi)pose=transition(pose,r.cle,cases.grilles);
      cache.set(cle,teindre(pose,tons,numero,club,r.vue,r.miroir,modele));
    }
    cx.save(); cx.translate(p.x,p.y); cx.scale(sx*sens,sy);
    cx.imageSmoothingEnabled=true;
    cx.fillStyle='#13265136'; cx.beginPath(); cx.ellipse(0,Math.min(2,f.y+f.h-140),33,7,0,0,Math.PI*2); cx.fill();
    // Stabiliser la couleur à l'intérieur de la silhouette courante seulement.
    // La palette, le manche et l'ombre ne font jamais partie de l'image mémorisée.
    const joueur=r.joueur;
    function corps(devant) {
      if (!devant && joueur && joueur.dessinNeuf==null) {
        const im=cache.get(cle),w=im.width,h=(im.height-2)/2;
        const x=im.origineX,y=im.origineY;
        const avant=precedents.get(joueur),phase=index%24;
        const delta=avant ? Math.abs(Math.atan2(Math.sin(r.cap-avant.cap),Math.cos(r.cap-avant.cap))) : Math.PI;
        const posture=Math.floor(index/POSTURE);
        const fixe=avant?.cle===cle && avant.club===club ? avant.fixe+1 : 0;
        if (fixe>4) {
          cx.drawImage(im,0,0,w,h,x-112,y-140,w,h);
          return;
        }
        let g=avant?.autre;
        if (!g) {
          const c=document.createElement('canvas'); c.width=224; c.height=176;
          g=c.getContext('2d');
        }
        g.clearRect(0,0,224,176);
        g.drawImage(im,0,0,w,h,x,y,w,h);
        if (delta<.25 && avant.club===club && avant.posture===posture &&
            Math.abs((phase-avant.phase+36)%24-12)<3 && avant.miroir===r.miroir) {
          g.globalCompositeOperation='source-atop';
          g.globalAlpha=.55;
          g.drawImage(avant.g.canvas,0,0);
          g.globalAlpha=1;g.globalCompositeOperation='source-over';
        }
        precedents.set(joueur,{autre:avant?.g,g,club,posture,phase,cap:r.cap,miroir:r.miroir,cle,fixe});
        cx.drawImage(g.canvas,-112,-140);
        return;
      }
      const im=cache.get(cle),w=im.width,h=(im.height-2)/2;
      cx.drawImage(im,0,devant?h+2:0,w,h,f.x-112-(w-f.w)/2,f.y-140-((h-f.h===24?13:h-f.h===16?8:h-f.h===8?5:0)),w,h);
    }
    const dos=Math.sin(r.cap)<-.36;
    if (!dos) corps(false);
    const x=(r.px-112)*sens,y=r.py-140,dx=r.dx,dy=r.dy;
    const X=x-dx,Y=y-dy;
    const trait=(w,col,x0,y0,x1,y1)=>{
      cx.beginPath(); cx.strokeStyle=col; cx.lineWidth=w;
      cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke();
    };
    cx.lineCap='round';
    const voisin=cases[r.cle+((r.vue+1)%48-r.vue)*25];
    const hx=(f.hx+voisin.hx*r.demi)/(1+r.demi)-112,hy=(f.hy+voisin.hy*r.demi)/(1+r.demi)-140,bx=(f.bx+voisin.bx*r.demi)/(1+r.demi)-112,by=(f.by+voisin.by*r.demi)/(1+r.demi)-140;
    // Pondérer les deux prises par leur distance au talon quand la lame monte.
    const l=Math.hypot(hx-X,hy-Y);
    const vx=hx-X+bx-X, vy=hy-Y+by-Y;
    const u=(l+2)/Math.max(1,Math.hypot(vx,vy));
    const hautX=X+vx*u,hautY=Y+vy*u;
    trait(5,'#100d23',hautX,hautY,X,Y);
    trait(2.5,'#ffbb72',hautX,hautY,X,Y);
    trait(7,'#100d23',X,Y,x+dx,y+dy);
    trait(4,'#282348',X,Y,x+dx,y+dy);
    trait(1,'#88889e',X,Y-1,x+dx,y+dy-1);
    corps(!dos);
    cx.restore();
  }
  return {choisir,peindre,contact,angle};
}
