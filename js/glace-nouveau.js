function transition(f,id,grilles) {
  const t=id%25===24?0:id%25;
  const phase=Math.floor(t/6),part=t/6-phase;
  const base=Math.floor(id/25)*4;
  const a=(base+phase)*760,b=(base+(phase+1)%4)*760;
  const champ=new Float32Array(760);
  for(let k=0;k<760;k++)champ[k]=(grilles[a+k]*(1-part)+grilles[b+k]*part)/16;
  const w=f.w+16,h=f.h+16,x=f.x-8,y=f.y-8;
  const pixels=new Uint8Array(w*h),rang=new Float32Array(38);
  // Le champ se fond d'abord en hauteur, une fois par rangée ; il ne reste qu'un mélange par pixel.
  for(let j=0;j<h;j++){
    const v=Math.max(0,Math.min(18.99,(y+j-8)/8)),l=v|0,r=v-l;
    for(let k=0;k<38;k++)rang[k]=(1-r)*champ[l*38+k]+r*champ[l*38+38+k];
    for(let i=0;i<w;i++){
      const u=Math.max(0,Math.min(17.99,(x+i-36)/8)),k=(u|0)*2,s=u-(u|0);
      const xx=Math.round(i-8-(1-s)*rang[k]-s*rang[k+2]),yy=Math.round(j-8-(1-s)*rang[k+1]-s*rang[k+3]);
      if(xx>=0&&xx<f.w&&yy>=0&&yy<f.h)pixels[j*w+i]=f.pixels[yy*f.w+xx];
    }
  }
  return {...f,w,h,x,y,pixels,remonte:(f.remonte||0)+8};
}

import { mouvementDeFoulee } from './glace-lisse.js';
import { chandail, motif } from './glace-chandails.js';
import { ouvrirGestes } from './glace-poses.js';
import { BATON, POIGNET } from './physique.js';
import { lesBras } from './glace-bras.js';
import { OS, articuler, ecartDePose, enFile, enPose, peindreLeCorps, pieds, suivreLaPose, vigueur, viser } from './glace-squelette.js';
import { planchePliee } from './glace-gestes.js';
import { noterAction, actionDuJeu } from './glace-actions.js';

// Déplacement des deux mains en pixels de planche, dans le sens du jeu
// puis de côté. Le dernier nombre est la rotation du manche en radians.
function mainsDuGeste(pose) {
  const k=Number(pose.at(-1));
  const temps=(...valeurs)=>valeurs[k-1] || 0;
  if(/^(tir|passe)/.test(pose)) {
    const revers=pose.includes('Revers'),tir=pose.startsWith('tir');
    const geste=revers ? temps(-.5,.55,1,.45,.12) : temps(-.25,1,.32);
    return [geste*(tir ? 11 : 8),revers ? temps(-12,-8,3,2,0) : 0,
      geste*(tir ? .72 : .27)*(revers ? -1 : 1)];
  }
  if(pose.startsWith('recoit'))return k===1 ? [11,0,0] : [-8,0,0];
  if(pose==='harpon')return [19,0,0];
  if(pose==='protege')return [-5,13,0];
  if(pose.startsWith('feinte'))return [temps(2,6,2),temps(7,19,5)*(pose.startsWith('feinteD') ? 1 : -1),0];
  if(pose.startsWith('mejTape'))return [temps(5,-12,-4),temps(-3,8,3),0];
  if(pose.startsWith('appel'))return [2,0,temps(.06,.34,.04,.3)];
  return null;
}

// UN GESTE NE SAUTE PAS D'UN TEMPS À L'AUTRE (JP, 29 déc. 2026 : *plus naturel, plus fluide*). Les tables ci-dessus donnent deux à cinq
// temps par geste ; les mains vont de l'un à l'autre, vite pour un tir ou une passe, et reviennent à leur place au lieu d'y sauter.
const SUITE = {coup:36, geste:21, corps:19, lame:28, range:9, fini:.5};   // par seconde ; `range` : la palette étirée qui revient, la rondelle dessus ; `fini` : en pixels, sous lequel les mains sont revenues
function mainsSuivies(avant,cible,pose,dt,suivi) {
  if(!avant && !cible)return null;
  const part=1-Math.exp(-dt*(/^(tir|passe|mejTape)/.test(pose) ? SUITE.coup : SUITE.geste));
  const range=suivi ? part : 1-Math.exp(-dt*SUITE.range);
  const mains=[0,1,2,3,4,5,6,7].map(i=>{const de=avant?.[i] || 0,a=cible?.[i] || 0;return de+(a-de)*(i>3 && Math.abs(a)<Math.abs(de) ? range : part);});
  return cible || Math.max(Math.abs(mains[0]),Math.abs(mains[1]),Math.abs(mains[2])*30,Math.abs(mains[3]),Math.abs(mains[4]),Math.abs(mains[5]))>SUITE.fini ? mains : null;
}

// LA PALETTE DESSINÉE VA OÙ EST LA VRAIE (JP, 2 janv. 2027 : *la puck se téléporte, le magnétisme est weird*) : la planche la tenait à 55 cm de là, et la
// rondelle faisait ce bout de chemin à chaque prise et à chaque départ. Vu de dos, moins : son corps la cacherait.
function caler(m,s,r) {
  if(m.instantCale!==m.now) {
    const dt=Math.max(0,m.now-(m.instantCale ?? m.now))/1000,p=s?.palette,c=Math.cos(r.cap),n=Math.sin(r.cap),av=m.cale || [0,0];
    const x=p ? p.x-(r.px-112) : 0,y=p ? (p.y-(r.py-140))/.58 : 0,k=1-.75*Math.max(0,-n);
    const but=[(x*c+y*n)*k,(y*c-x*n)*k],part=1-Math.exp(-dt*SUITE.geste);
    m.cale=s?.tendu && !p ? av : av.map((v,i)=>v+(but[i]-v)*part);m.instantCale=m.now;
  }
  const [a,b]=m.cale;
  if(Math.hypot(a,b)<SUITE.fini)return m.mains;
  const q=[0,1,2,3,4,5,6,7].map(i=>m.mains?.[i] || 0);
  // Étirée, `tendu` compte depuis le repos du moteur : le décalage s'y ajoute sans le compter deux fois.
  q[4]=a+(s?.tendu ? 0 : q[4]);q[5]=b+(s?.tendu ? 0 : q[5]);
  if(s?.tendu)q[0]=q[1]=0;
  return q;
}

// Le moteur lâche la rondelle à l'événement tir. Pendant l'armé la rondelle
// reste à son point de contact sur la glace, même quand la palette monte.
function balancier(s,pose,now) {
  const courbe=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
  const recul=q=>courbe((q-POIGNET.a)/.39);
  if(pose.startsWith('charge'))return -recul((s.charge || 0)/BATON.charge);
  if(!pose.startsWith('frappe'))return 0;
  const ms=now-(s.anim?.tir ?? now);
  const arme=recul(s.anim?.forceFrappe ?? 1);
  if(ms<60)return -arme*(1-courbe(ms/60));
  if(ms<163)return courbe((ms-60)/103);
  return 1-courbe((ms-163)/157);
}

// LA PLANCHE ET LE SQUELETTE SE PASSENT LE JOUEUR : la posture d'où le geste part et où il revient est celle qu'elle montre, les deux mains et la
// palette au même point de l'écran. Partis de là, ni le corps ni la rondelle ne sautent.
const PLONGEE=.4;   // celle des planches, plus basse que la patinoire : un corps penché vers nous garde sa taille
function postureDe(r,m) {
  const c=Math.cos(r.miroir ? Math.PI-r.cap : r.cap),s=Math.sin(r.cap),sens=r.miroir ? -1 : 1;
  const sol=(x,y,z)=>{const g=(y+z)/PLONGEE;return [x*c+g*s,g*c-x*s,z];};
  // La planche ne dit pas la profondeur : sur la ligne de l'œil, le point le plus près de là où il tient son bâton pour vrai.
  const pres=(x,y,vrai,max)=>{
    const bas=sol(x,y,0),pente=sol(x,y,1).map((v,i)=>v-bas[i]),z=vrai.reduce((n,v,i)=>n+(v-bas[i])*pente[i],0)/pente.reduce((n,v)=>n+v*v,0);
    return bas.map((v,i)=>v+pente[i]*Math.max(0,Math.min(max,z)));
  };
  const main=pres(r.prise.hx-112,r.prise.hy-140+r.baisse,[18,-7,50],70).map((v,i)=>(v+[16,-8,50][i])/2),lame=viserLaVraie(r,m,c,s,sens) || pres((r.lameX-112)*sens-r.dx,r.lameY-140-r.dy,[54,16,0],14);
  // La tête reste où la planche la montre : le bassin monte ou descend de ce qu'il faut, les pieds ne bougent pas.
  const dos=.5+m.avant,bassin=[-3,0,43-.6*r.baisse],T=m.tete;
  if(T) {
    const p=r.penche*sens,x=T.x,y=T.y+r.baisse,a=bassin[0]+OS.dos*Math.sin(dos)+3,z=bassin[2]+OS.dos*Math.cos(dos)+12*Math.cos(dos)+4;
    const dx=r.transfert*sens+x*Math.cos(p)-y*Math.sin(p)-(a+12*Math.sin(dos))*c,dy=r.assise+x*Math.sin(p)+y*Math.cos(p)-(PLONGEE*(a+12*Math.sin(dos))*s-z);
    const av=Math.max(-9,Math.min(9,dx*c));bassin[0]+=av;bassin[2]=Math.max(28,Math.min(49,bassin[2]+PLONGEE*av*s-dy));
  }
  return {bassin,dos,cote:0,vrille:.12,nuque:0,roulis:Math.max(-.3,Math.min(.3,m.carre)),main,lame,manche:Math.hypot(...main.map((v,i)=>v-lame[i])),
    posee:1,seule:0,libre:[4,8,-30],...pieds(m.u,m.foule),ouvreG:-.12,ouvreD:.3};
}
// Le porteur, lui, a sa palette où est la vraie (`caler`), plus la touche qui promène la rondelle ; pas plus loin que son bâton.
function viserLaVraie(r,m,c,s,sens) {
  const p=r.joueur?.palette;
  if(!p || r.joueur.tendu)return null;
  const P=m.plongee || PLONGEE,x=p.x*sens,y=p.y/P,q=m.mains || [],a=x*c+y*s+(q[0] || 0)+(q[4] || 0),l=y*c-x*s+((q[1] || 0)+(q[5] || 0))*sens,d=Math.hypot(a,l) || 1,k=Math.min(1,LOIN/d)*(1-8/Math.max(20,d));
  return [a*k,l*k,0];
}
const LOIN=78;
// Le corps du geste en cours, avancé une fois par image ; null dès qu'il est revenu à la planche.
function animer(m,r) {
  if(m.instantCorps===m.now)return m.corps?.pose;
  const dt=Math.max(0,m.now-(m.instantCorps ?? m.now))/1000,base=postureDe(r,m);
  m.instantCorps=m.now;
  // Fendu, il va chercher un point de la glace : on le voit de la hauteur de la patinoire, sinon sa palette tomberait à côté.
  m.fendu=(m.fendu || 0)+((m.geste?.fendu || (r.joueur?.palette ? .6 : 0))-(m.fendu || 0))*(1-Math.exp(-dt*16));m.plongee=PLONGEE+Math.max(0,(m.hauteur || .58)-PLONGEE)*m.fendu;
  if(!m.geste && !m.corps)return null;
  const repos=enFile(base);
  if(!m.geste) {
    // Le geste fini, c'est l'ÉCART avec la planche qui fond, jamais le corps qui court après : en patinant, il restait en retard sur sa propre
    // foulée, comme un élastique, et ne revenait jamais à la planche (JP, 2 janv. 2027 : *les corps sont étrangement élastiques*).
    const c=m.corps;
    c.ecart||=c.pose.map((v,i)=>v-m.repos[i]);
    const e={pose:c.ecart,elan:c.elan},reste=suivreLaPose(e,repos.map(()=>0),dt,vigueur(null));
    c.pose=repos.map((v,i)=>v+c.ecart[i]);m.repos=repos;
    if(reste<2.5 || dt>.25)m.corps=null;
    return m.corps?.pose;
  }
  const cible=viser(m.geste,base);
  if(!m.corps || dt>.25)m.corps={pose:m.geste.net || dt>.25 ? cible : repos,elan:cible.map(()=>0)};
  m.corps.ecart=null;m.repos=repos;
  suivreLaPose(m.corps,cible,dt,vigueur(m.geste),!!r.joueur?.palette);
  return m.corps.pose;
}

// Coordonnées dans le dessin avant miroir. Les deux gants et la lame
// tournent ensemble, autour du milieu des mains.
function fouetter(r) {
  const {prise:f,frappe:t,baisse,miroir,cap}=r;
  const sens=miroir ? -1 : 1, part=Math.abs(t);
  const x=(r.lameX-112)*sens-r.dx,y=r.lameY-140-r.dy;
  const mx=(f.hx+f.bx)/2-112,my=(f.hy+f.by)/2-140+baisse;
  const depart=Math.atan2(x-mx,y-my);
  if(r.mains) {
    const [avance,cote,arc,haut=0,plusLoin=0,plusACote=0]=r.mains;
    const a=depart+arc*Math.sign(x-mx || 1);
    const ux=Math.sin(a),uy=Math.cos(a);
    const dx=(avance*Math.cos(cap)-cote*Math.sin(cap))*sens;
    const dy=(avance*Math.sin(cap)+cote*Math.cos(cap))*.58-haut;
    const l=Math.hypot(x-mx,y-my),d=Math.hypot(f.hx-f.bx,f.hy-f.by)/2;
    if(plusLoin || plusACote) {   // la palette va plus loin que les mains (`tendu`) : le manche se couche et pointe vers elle
      const X=mx+dx+ux*l+(plusLoin*Math.cos(cap)-plusACote*Math.sin(cap))*sens,Y=my+dy+uy*l+(plusLoin*Math.sin(cap)+plusACote*Math.cos(cap))*.58;
      const hx=mx+dx-ux*d,hy=my+dy-uy*d,lx=X-hx,ly=Y-hy,L=Math.hypot(lx,ly) || 1,vx=lx/L,vy=ly/L;
      return {hx,hy,bx:hx+vx*d*2,by:hy+vy*d*2,x:X,y:Y,ux:vx,uy:vy,ex:r.dx*2,ey:r.dy*2};
    }
    return {hx:mx+dx-ux*d,hy:my+dy-uy*d,bx:mx+dx+ux*d,by:my+dy+uy*d,
      x:mx+dx+ux*l,y:my+dy+uy*l,ux,uy,ex:r.dx*2,ey:r.dy*2};
  }
  const avant=Math.cos(cap)*sens;
  const cote=Math.abs(avant)<.1 ? Math.sign(Math.sin(cap)) : Math.sign(avant);
  const angle=depart*(1-part)+cote*t*(t<0 ? 2.38 : 2.08);
  const ux=Math.sin(angle),uy=Math.cos(angle);
  const demi=Math.hypot(f.hx-f.bx,f.hy-f.by)/2;
  // Le raccourci d'une lame pointée en profondeur disparaît quand le
  // manche se présente de côté, à la hauteur de l'épaule.
  const repos=Math.hypot(x-mx,y-my);
  const longueur=repos+part*Math.max(0,45-repos);
  const cx=mx*(1-part)+cote*t*16,cy=my-part*(t<0 ? 27 : 18);
  const pivot=depart-angle;
  return {hx:cx-ux*demi,hy:cy-uy*demi,bx:cx+ux*demi,by:cy+uy*demi,
    x:cx+ux*longueur,y:cy+uy*longueur,ux,uy,
    ex:2*(r.dx*Math.cos(pivot)-r.dy*Math.sin(pivot)),ey:2*(r.dx*Math.sin(pivot)+r.dy*Math.cos(pivot))};
}
// Même appui vu sous les angles voisins. Au passage du dos au trois
// quarts, le patin ne doit pas sauter du fond de la glace à l'avant.
function ajusterAppui(f,sol) {
  let bas=f.h-1;
  while(bas>0 && !f.pixels.subarray(bas*f.w,(bas+1)*f.w).some(Boolean))bas--;
  const ecart=Math.round(sol-f.y-bas-1);
  if(!ecart)return f;
  const h=f.h+Math.max(0,ecart),pixels=new Uint8Array(h*f.w);
  const debut=Math.min(bas-14,Math.max(f.by+6,97)-f.y);
  for(let y=0;y<h;y++) {
    const part=Math.max(0,Math.min(1,(y-debut)/Math.max(1,bas+ecart-10-debut)));
    const src=(y-Math.round(ecart*part))*f.w;
    pixels.set(f.pixels.subarray(src,src+f.w),y*f.w);
  }
  return {...f,h,pixels};
}
// Quatre hauteurs du bâton sur le même cycle de 24 appuis, puis douze temps de glisse.
const TEMPS = 4*24+12;
const GARDES={patrons:1400,teintes:90};   // par club : un patron pèse environ 8 Ko, une teinte 30 et sa toile 100
const VUES=48, APPUIS=25;
// Un tour de 24 appuis, puis le dessin des deux lames posées.
const pasDe = i => i>=96 ? 24 : i%24;
let planches;
async function ouvrir() {
  const [r,gestes] = await Promise.all([fetch(new URL('../data/glace-foulees.bin',import.meta.url)),ouvrirGestes()]);
  if (!r.ok) throw Error('Planches indisponibles');
  const flux = r.body.pipeThrough(new DecompressionStream('gzip'));
  const octets = new Uint8Array(await new Response(flux).arrayBuffer());
  let n = 0;
  const cases = Array.from({length:VUES*APPUIS}, () => {
    const [x,y,w,h,hx,hy,bx,by,tx,ty,nx,ny,pente] = octets.subarray(n,n+13);
    n += 13;
    const pixels = octets.subarray(n,n+w*h);
    n += w*h;
    // Le bas de la case touche la lame. Repérer l'appui avant la teinture.
    let somme=0,nombre=0;
    for (let i=(h-3)*w;i<pixels.length;i++) if (pixels[i]) {
      somme+=x+i%w-112;
      nombre++;
    }
    return {x,y,w,h,appui:somme/nombre,hx,hy,bx,by,tx,ty,nx,ny,pente:(pente-128)/100,pixels};
  });
  for(const sens of [-1,1]) for (const [indice,f] of cases.entries()) {
    if(indice%25===24)continue;
    const taille=(octets[n]+octets[n+1]*256)*3;
    n+=2;f[sens]=octets.subarray(n,n+taille);n+=taille;
  }
  cases.grilles=new Int8Array(octets.buffer,n,760*4*VUES);n+=cases.grilles.length;
  if (n !== octets.length) throw Error('Planches incomplètes');
  cases.gestes=gestes;
  for(const [id,f] of cases.entries()) {
    const debut=id-id%(VUES*APPUIS);
    f.sol=0;
    for(let i=-3;i<=3;i++) {
      const voisin=cases[debut+(id-debut+(VUES+i)*APPUIS)%(VUES*APPUIS)];
      f.sol+=(voisin.y+voisin.h)*(4-Math.abs(i))/16;
    }
  }
  return cases;
}

function palette(modele) {
  const tons = '000000 100d23 191533 282348 403a5c 143474 234f9c 3470c5 70aae3 b3d9ef f5ffff 730e30 9c122d d31832 ef2638 ff5046 a34935 e39051 ffc481 ffe8ae 88889e 28234a'.split(' ');
  const couleurs = tons.map(t => t.match(/../g).map(c => parseInt(c,16)));
  function tissu(i,hex,teintes) {
    const rgb = hex.slice(1).match(/../g).map(c => parseInt(c,16));
    teintes.forEach((part,j) => {
      couleurs[i+j] = rgb.map((c,k) => Math.round(c+(part<0 ? couleurs[1][k]-c : 255-c)*Math.abs(part)));
    });
  }
  const reflets = [-.24,0,.23,.49];
  const plis=[-.48,-.21,0,.14,.31];
  tissu(11,modele.fond,plis);
  tissu(5,modele.pantalon,reflets);
  tissu(52,modele.gant,reflets);
  tissu(56,'#f6f7fb',plis);
  tissu(22,modele.casque,reflets);
  tissu(26,modele.bande,reflets);
  tissu(30,modele.filet,[-.14,0]);
  [modele.fond,modele.bande,modele.filet,modele.epaule].forEach((couleur,i)=>tissu(32+i*5,couleur,plis));
  return couleurs.map(([r,g,b],i) => [r,g,b,i ? 255 : 0]);
}

// Chiffres de la planche Lisse, quatre colonnes sur six. Le contour d'un
// pixel suit la pente du dos, sans texte lissé par le navigateur.
const chiffres=['F9999F','622227','F11F8F','F1711F','999F11','F8F11F','F8F99F','F11222','F9F99F','F99F1F']
  .map(c=>[...c].map(h=>parseInt(h,16)));
function dossard(g,f,numero,miroir,modele) {
  const rangs=[...String(numero)].map(n=>chiffres[n]);
  const debut=1-5*rangs.length;
  for (const bord of [1,0]) {
    g.fillStyle=bord ? modele.clair && modele.coupe!=='ceinture' ? '#ffffff' : '#101227' : modele.numero;
    rangs.forEach((lignes,i)=>lignes.forEach((bits,y)=>{
      for(let x=0;x<4;x++) if(bits & (8>>x)) {
        const u=(debut+i*10+x*2+1)*(miroir ? -1 : 1);
        g.fillRect(Math.round(f.nx-f.x+u)-1-bord,Math.round(f.ny-f.y+u*f.pente)+y*2-6-bord,2+2*bord,2+2*bord);
      }
    }));
  }
}

// Une seule réduction par écusson de saison. À cette échelle les traits
// fins se fondent dans les couleurs dominantes de l'écusson.
const insignes=new WeakMap();
// Le lettrage doit garder son sens, même quand la planche est retournée
// pour un gaucher. Les lettres restent droites le long de la diagonale.
function poitrine(g,club,modele) {
  const texte=modele.inscription;
  if(!texte){g.drawImage(insigne(club),-8,-6,16,12);return;}
  const pas=Math.min(4,28/texte.length);
  g.font='900 7px Arial';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=1.4;g.lineJoin='round';
  g.strokeStyle=modele.clair?'#ffffff':modele.code==='NYR'?'#ce1126':'#121225';
  g.fillStyle=modele.clair?modele.numero:'#ffffff';
  for(let i=0;i<texte.length;i++) {
    const x=(i-(texte.length-1)/2)*pas,y=Math.round(x*.48);
    g.strokeText(texte[i],x,y,pas);g.fillText(texte[i],x,y,pas);
  }
}
function insigne(club) {
  if(insignes.has(club.ecusson)) return insignes.get(club.ecusson);
  const c=document.createElement('canvas');
  c.width=14; c.height=11;
  const g=c.getContext('2d');
  g.scale(14/15,11/12);
  club.peindreEcusson(g,club.ecusson,7.5,6);
  const im=g.getImageData(0,0,c.width,c.height), d=im.data;
  for(let i=0;i<d.length;i+=4) {
    d[i+3]=d[i+3]<100 ? 0 : 255;
    for(let j=i;j<i+3;j++) d[j]=Math.round(((d[j]-128)*1.45+128)/51)*51;
  }
  g.putImageData(im,0,0);
  insignes.set(club.ecusson,c);
  return c;
}

// Sous les gants du dessin de repos, repeindre le flanc : le chandail et
// ses bandes jusqu'à l'ourlet, puis la culotte, avec le même éclairage.
// `t` : le centre du torse sur la planche, sa pente, sa demi-largeur.
function degagerLesBras(f,pixels,tons,modele,t) {
  const {w,h}=f,OURLET=18;
  let haut=h,bas=-1;
  for(let i=0;i<f.pixels.length;i++)if(f.pixels[i]&32) {
    haut=Math.min(haut,Math.floor(i/w));bas=Math.max(bas,Math.floor(i/w));
  }
  if(bas<0)return;
  let gauche=w,droite=0;
  for(let x=0;x<w;x++)if(pixels[(bas+1)*w+x]){gauche=Math.min(gauche,x);droite=x;}
  const hanche=(gauche+droite)/2+f.x-t.x,pose=new Uint8Array(w*h);
  let vide=null;
  for(let x=gauche,d=0;x<=droite;x++) {
    if(pixels[(bas+1)*w+x])d=x;
    else if(pixels[(bas+1)*w+x+1] && x-d>(vide ? vide[1]-vide[0] : 1))vide=[d,x+1];
  }
  // La couleur du bas sur un rang : la plus fréquente parmi les visibles.
  const rangs=[[],[]];
  function basDuRang(y,cote) {
    if(rangs[cote][y])return rangs[cote][y];
    const milieu=vide ? (vide[0]+vide[1])/2 : gauche;
    let c=0;
    // Un genou tout caché prend la couleur de l'autre, au même rang.
    for(let r=y,autre=false;r<h && !c;autre ? r++ : 0,autre=!autre) {
      const compte=new Map();
      for(let x=0;x<w;x++) {
        const code=f.pixels[r*w+x];
        if(code<3 || code&32 || (x<milieu ? 0 : 1)!==(autre ? 1-cote : cote))continue;
        compte.set(pixels[r*w+x],(compte.get(pixels[r*w+x])||0)+1);
      }
      let n=2;
      for(const [ton,fois] of compte)if(fois>n){n=fois;c=ton;}
    }
    return rangs[cote][y]=c || tons[1];
  }
  // Le dernier pixel visible du rang, à droite.
  const bordDuGenou=y=>{for(let x=w-1;x>0;x--)if(f.pixels[y*w+x])return f.pixels[y*w+x]&32 ? 0 : x;return 0;};
  for(let y=haut;y<=bas;y++)for(let x=0;x<w;x++) {
    const i=y*w+x;
    if(!(f.pixels[i]&32))continue;
    pixels[i]=0;
    const u=x+f.x-t.x,v=y+f.y-t.y-t.pente*u;
    const part=Math.max(0,Math.min(1,(y+f.y-t.y)/Math.max(1,bas+1+f.y-t.y)));
    // La culotte s'évase de la taille aux cuisses.
    const large=(u-hanche*part)/(t.demi+t.evase*Math.max(0,Math.min(9,v-OURLET)));
    // Derrière, de profil, le gant touchait le dos : pas de trou entre les deux.
    if((large>1 || large< -1.6) && v<=27) {
      // Le genou levé dépasse de la culotte : ce qu'il a gardé de son bord se referme jusqu'à elle.
      if(large>1 && v>OURLET && bordDuGenou(y)>x){pixels[i]=basDuRang(y,1);pose[i]=1;}
      continue;
    }
    const q=Math.max(-1,large);
    // Sous la culotte, le gant cachait l'intérieur des jambes : l'espace
    // entre elles s'ouvre en ligne droite, de l'entrejambe aux bas visibles.
    if(v>27) {
      if(t.evase<.3)continue;   // de profil, rien n'est caché : la jambe est devant
      const k=Math.min(1,(v-27)/Math.max(1,v+bas+1-y-27)),milieu=(gauche+droite)/2;
      if(vide && x>milieu+(vide[0]-milieu)*k && x<milieu+(vide[1]-milieu)*k || x<gauche-6 || x>droite+6)continue;
      const cote=vide && x<(vide[0]+vide[1])/2 ? 0 : 1;
      // L'autre jambe, vue en miroir au même rang, donne la culotte, les rayures et l'ombre ; à défaut, la couleur du rang.
      const autre=y*w+gauche+droite-x,code=gauche+droite-x>=0 && gauche+droite-x<w ? f.pixels[autre] : 0;
      pixels[i]=code>2 && !(code&32) ? pixels[autre] : v<32 ? tons[5] : basDuRang(y,cote);
      pose[i]=1;
      continue;
    }
    const clair=-.5*q+.75*Math.sqrt(1-q*q)-(v<OURLET ? .25 : .42)-(v>OURLET-4 && v<OURLET+2 ? .16 : 0);
    const n=clair<.02 ? 0 : clair<.3 ? 1 : clair<.62 ? 2 : 3;
    pixels[i]=v<=OURLET ? tons[motif(modele,u,Math.min(v,17),false)+n] : tons[5+Math.min(n,1)];
    pose[i]=1;
  }
  // Le bord repeint retrouve son trait ; les miettes du bâton s'en vont.
  for(let i=w;i<w*(h-1);i++)if(pose[i] && (!pixels[i-1] || !pixels[i+1] || !pixels[i-w] || !pixels[i+w]))pose[i]=2;
  for(let i=0;i<w*h;i++)if(pose[i]===2)pixels[i]=tons[1];
  // Un bout de trait du bâton, épais d'un à trois pixels, resterait accroché au flanc.
  const fils=[];
  for(let x=0;x<w;x++)for(let y=Math.max(1,haut-2),n=0;y<Math.min(h,bas+4);y++) {
    if(pixels[y*w+x])n++;
    else {if(n && n<4)for(let k=1;k<=n;k++)fils.push((y-k)*w+x);n=0;}
  }
  for(const i of fils)pixels[i]=0;
  const vu=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++) {
    if(vu[i] || !pixels[i])continue;
    const amas=[i];vu[i]=1;
    for(let k=0;k<amas.length;k++)for(const d of [-1,1,-w,w]) {
      const j=amas[k]+d;
      if(j>=0 && j<w*h && pixels[j] && !vu[j]){vu[j]=1;amas.push(j);}
    }
    if(amas.length<30)for(const j of amas)pixels[j]=0;
  }
}
function appuisDuGeste(m,phase,hanches,pas) {
  const recul=m.recul,travail=Math.abs(m.croise);
  if(Math.max(recul,travail,Math.abs(hanches),Math.abs(pas))<.02)return null;
  const c=Math.sin(phase),arc=Math.sin(2*phase);
  const croise=travail*Math.max(0,c*Math.sign(m.croise))**2;
  // Un seul patin décolle. Sur l'autre, la carre reste à sa hauteur.
  const pied=pas || (croise>.01 ? m.croise : c);
  return {pied:Math.sign(pied) || 1,croise,
    lateral:pas+recul*(9*c+4*arc),leve:Math.abs(pas)*.38+croise*6+recul*3*Math.abs(arc),
    bassin:hanches*7};
}

// Trouver la séparation des jambières dans la planche une seule fois.
// Si elles se cachent de profil, elles pivotent ensemble au lieu de
// couper une lame en deux. Le haut du short reste soudé au chandail.
function jambesDe(f,dessin) {
  const {w}=f,haut=100-f.y,h=f.h-haut;
  if(haut<=0 || h<12)return null;
  let milieu=112-f.x,ecart=0,n=0;
  const limites=[];
  for(let y=0;y<h;y++) {
    const debut=(haut+y)*w;
    let a=0,b=w-1;
    while(a<w && !dessin[debut+a])a++;
    while(b>a && !dessin[debut+b])b--;
    let trou=0;
    for(let j=a+5;j<b-4;j++) {
      if(dessin[debut+j])continue;
      const i=j;
      while(j<b && !dessin[debut+j])j++;
      if(j-i>trou && b-j>=4) {trou=j-i;milieu=(i+j)>>1;}
    }
    if(trou && y>8){ecart+=b-a;n++;}
    limites.push(milieu);
  }
  const deux=n>=6;
  return {haut,h,deux,limites,largeur:deux ? Math.min(32,ecart/n-9) : 0};
}

function dessinerJambes(cx,im,x,r) {
  const {h,deux,largeur}=im.jambes,{c,w}=toileDe(im);
  const {pied,croise,lateral,leve,bassin}=r.jambes;
  const cote=r.miroir?-1:1;
  const mobile=pied*cote;
  function jambe(d,active) {
    const dx=active ? lateral*cote-d*croise*.5*largeur : 0;
    const dy=active && deux ? leve : 0;
    cx.save();
    cx.translate(x+bassin*.45,r.baisse-40);
    cx.transform(1,0,(dx-bassin)/40,(1-dy/40)*(1-r.baisse/40),0,0);   // les genoux plient : la jambe raccourcit sous le corps qui descend
    cx.drawImage(c,0,2*im.h+4+(d>0?h+2:0),w,h,0,0,w,h);
    cx.restore();
  }
  if(deux)jambe(-mobile,false);
  jambe(deux?mobile:-1,true);
}

// LA PLANCHE HABILLÉE D'UN CLUB : pour chaque pixel, le rang de sa couleur
// (le motif du chandail, les gants). Sans numéro ni sens, tout le club la
// partage ; elle ne se calcule qu'une fois. C'est la part lente de la teinture.
function patronDe(f,vue,modele) {
  const carte=new Uint8Array(f.pixels.length),gants=[];
  const sin=Math.sin(vue*Math.PI/24),cos=Math.cos(vue*Math.PI/24);
  // Les marges transparentes du regard et des vues intermédiaires ne font pas partie du torse.
  const centreX=f.nx || 112+sin*5,centreY=f.ny || f.y+(f.remonte||0)+33;
  const pente=f.nx ? f.pente : .32*sin*cos;
  // Le bit 5 marque les gants et l'avant-bras qui recouvrent le manche.
  for (let i=0;i<f.pixels.length;i++) {
    const code=f.pixels[i];
    if (!code) continue;
    if(code&32)gants.push(i);
    const ton=code&31;
    let rang=ton;
    const x=f.x+i%f.w,y=f.y+Math.floor(i/f.w);
    const gant=(code&32) && (ton>=26 && ton<=29 || ton>=5 && ton<=8) &&
      (Math.hypot(x-f.bx,y-f.by)<10 || Math.hypot(x-f.hx,y-f.hy)<10);
    if (gant) rang=52+ton-(ton>=26?26:5);
    else if (ton>=11 && ton<=15 || ton>=26) {
      const u=x-centreX, v=y-centreY-pente*u;
      if (v>=-18 && v<=17) {
        const ombre=ton<=15 ? ton-11 : ton<30 ? ton-25 : ton-28;
        rang=motif(modele,u,v,!!(code&32) || Math.abs(u)>18)+ombre;
      }
    }
    carte[i]=rang;
  }
  return {f,carte,gants,tete:teteDe(f,carte,vue),jambes:jambesDe(f,f.pixels),torse:{x:centreX,y:centreY,pente,demi:12+5*Math.abs(cos),evase:cos*cos}};
}
/*
 * À CHACUN SA TÊTE (JP, 30 déc. 2026 : *que les joueurs soient plus facile à distinguer* ; « Qui est qui dans mon club »). Nouveau peignait
 * le même visage à tous, quand Lisse avait celui de chacun. Où sont, dans une pose, la peau, la barbe, les cheveux courts et longs et le
 * casque : lu une fois par patron, teint par joueur selon son `allure` (js/glace-allures.js). Une allure inconnue garde le visage de la planche.
 */
const PEAUX=['#f6cfae','#eab88f','#d39a6c','#b27a4d','#86552f','#5b3821'],CHEVEUX=['#2b2222','#5a3a24','#8a5c36','#d8ab5c','#b8541f'];
const RELIEF_PEAU=[-.42,-.2,0,.22],RELIEF_POIL=[-.34,-.08,.1,.3];
function teteDe(f,carte,vue) {
  const {w,h}=f,haut=f.remonte||0,T={peau:[],barbe:[],courts:[],longs:[],casque:[]};
  let g=w,d=-1;
  for(let y=haut;y<haut+18;y++)for(let x=0;x<w;x++) {
    const i=y*w+x,c=carte[i];
    if(c<22 || c>25)continue;
    T.casque.push(i);
    if(y<haut+10){g=Math.min(g,x);d=Math.max(d,x);}
  }
  const dos=Math.min(vue,48-vue)<14,face=[];
  let bas=0,front=h;
  for(let y=haut+8;y<Math.min(h,haut+30);y++)for(let x=Math.max(0,g-2);x<=Math.min(w-1,d+2);x++) {
    const i=y*w+x,c=carte[i];
    if(c>=16 && c<=19 && Math.min(vue,48-vue)>7) {
      face.push(i);bas=Math.max(bas,y);front=Math.min(front,y);
    } else if(c && y>=haut+(dos ? 12 : 14)) {
      const rentre=2+Math.max(0,y-haut-19);   // les cheveux longs s'amincissent vers la pointe
      const cote=dos || x<g+6 || x>d-6,sombre=c>=2 && c<=4;
      if(sombre && cote && y<haut+18)T.courts.push(i);
      else if(cote && y<haut+(dos ? 24 : 25) && (sombre && y<haut+18 || y>haut+15 && x>g+rentre && x<d-rentre && (c<16 || c>25)))T.longs.push(i);
    }
  }
  for(const i of face)(face.length>25 && Math.floor(i/w)>front+(bas-front)*.52 ? T.barbe : T.peau).push(i);
  return {...T,w};
}
const numeroDeTete=a=>a && (a.peau!=null || a.casque===false) ? 1+(((a.peau ?? 1)*5+(a.cheveux ?? 1))*2+(a.longs ? 1 : 0))*6+(a.barbe || 0)*2+(a.casque===false ? 1 : 0) : 0;
function coiffer(pixels,carte,T,a) {
  const eclat=(hex,k)=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)).map(v=>Math.round(k<0 ? v*(1+k) : v+(255-v)*k));return (255<<24|c[2]<<16|c[1]<<8|c[0])>>>0;};
  const peau=RELIEF_PEAU.map(k=>eclat(PEAUX[a.peau ?? 1],k)),poil=RELIEF_POIL.map(k=>eclat(CHEVEUX[a.cheveux ?? 1],k));
  const mi=(p,q)=>(255<<24|[16,8,0].reduce((n,b)=>n|Math.round((p>>>b&255)*.62+(q>>>b&255)*.38)<<b,0))>>>0;
  const naissante=peau.map((p,k)=>mi(p,poil[k]));
  if(a.peau!=null) {
    for(const i of T.peau)pixels[i]=peau[carte[i]-16];
    for(const i of T.barbe)pixels[i]=(a.barbe===2 ? poil : a.barbe ? naissante : peau)[carte[i]-16];
    for(const i of a.longs ? [...T.courts,...T.longs] : T.courts)pixels[i]=poil[[2,1,1,0][i%T.w%4]];   // en mèches, de haut en bas
  }
  if(a.casque===false)for(const i of T.casque)pixels[i]=poil[carte[i]-22];
}
const enTon=hex=>{const [r,v,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16));return (255<<24|b<<16|v<<8|r)>>>0;};
// L'écusson ou les lettres de la poitrine, relus une seule fois par club et par sens.
const BLASON={l:48,h:28};
function blasonDe(tenue,club,miroir) {
  if(tenue.ecusson!==club.ecusson){tenue.ecusson=club.ecusson;tenue.blasons=[];}
  return tenue.blasons[miroir ? 1 : 0] ||= (()=>{
    const c=document.createElement('canvas');c.width=BLASON.l;c.height=BLASON.h;
    const g=c.getContext('2d',{willReadFrequently:true});
    g.translate(BLASON.l/2,BLASON.h/2);g.scale(miroir ? -1 : 1,1);
    g.imageSmoothingEnabled=false;
    if(tenue.modele.inscription)poitrine(g,club,tenue.modele);
    else g.drawImage(insigne(club),-9,-7,18,14);
    return g.getImageData(0,0,BLASON.l,BLASON.h).data;
  })();
}
// Les pixels d'un joueur : le patron, ses couleurs, son écusson et son numéro.
function teindre({f,carte,gants,tete,jambes,torse},tenue,numero,club,vue,miroir,arme,allure) {
  const {tons,modele}=tenue,{w,h}=f,pixels=new Uint32Array(w*h);
  for(let i=0;i<pixels.length;i++)pixels[i]=tons[carte[i]];
  if(arme) {
    degagerLesBras(f,pixels,tons,modele,torse);
    jambes=jambesDe(f,pixels);
  }
  if(numeroDeTete(allure))coiffer(pixels,carte,tete,allure);
  if (Math.abs(vue-24)<=3 && club.ecusson) {
    const d=blasonDe(tenue,club,miroir),x0=112-f.x+(24-vue)*3-BLASON.l/2,y0=36+(f.remonte||0)-BLASON.h/2;
    for(let j=0;j<BLASON.h;j++)for(let i=0;i<BLASON.l;i++) {
      const k=(j*BLASON.l+i)*4,part=d[k+3]/255,x=x0+i,y=y0+j;
      if(!part || x<0 || x>=w || y<0 || y>=h)continue;
      const ici=y*w+x,sous=pixels[ici] || 0;
      if(!sous && part<.5)continue;
      const mele=n=>Math.round(sous ? d[k+n]*part+(sous>>>8*n&255)*(1-part) : d[k+n]);
      pixels[ici]=(255<<24|mele(2)<<16|mele(1)<<8|mele(0))>>>0;
    }
  }
  if (f.nx && Number.isInteger(numero) && numero>=0 && numero<=99) {
    // Le même numéro que les gestes, posé dans les pixels au lieu d'un canevas.
    dossard({fillStyle:'',fillRect(x,y,l,m) {
      const ton=enTon(this.fillStyle);
      for(let j=Math.max(0,y);j<Math.min(h,y+m);j++)for(let i=Math.max(0,x);i<Math.min(w,x+l);i++)pixels[j*w+i]=ton;
    }},f,numero,miroir,modele);
  }
  return {w,h,origineX:f.x,origineY:f.y,pixels,carte,gants,tons,tete,jambes,toile:null};
}
// La tête d'une planche, sans le reste : le casque, le visage et les cheveux, rang par rang, et son milieu (js/glace-squelette.js la pose sur le cou).
function teteSeule({w,pixels,tete:{casque,peau,barbe,courts}}) {
  const rangs=new Map();
  const milieu=[...casque].reduce((n,i)=>n+i%w,0)/casque.length;
  for(const i of [...casque,...peau,...barbe,...courts]) {
    const y=Math.floor(i/w),x=i%w,r=rangs.get(y);
    if(Math.abs(x-milieu)>15)continue;   // un pixel égaré de la même couleur, sur une épaule
    if(r){r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x);}else rangs.set(y,[x,x]);
  }
  const prises=[],ys=[...rangs.keys()],G=Math.min(...[...rangs.values()].map(r=>r[0])),D=Math.max(...[...rangs.values()].map(r=>r[1]));
  for(const [y,[a,b]] of rangs)for(let x=a;x<=b;x++)if(pixels[y*w+x])prises.push(y*w+x);
  return {w,image:pixels,pixels:prises,x:(G+D)/2,y:(Math.min(...ys)+Math.max(...ys))/2};
}
// LES CANEVAS SE REPRENNENT (JP, 29 déc. 2026 : *moins de lag sur tablette ou cell*). Un patineur change de dessin vingt fois par seconde :
// un canevas neuf chaque fois en faisait plus de trois cents par seconde, et le téléphone passait son temps à les faire et à les jeter.
// Tous en mémoire ordinaire (`willReadFrequently`) : ils sont remplis de pixels calculés, jamais dessinés par la carte graphique.
const immobiles=new WeakMap();   // le dessin du squelette d'un joueur qui ne bouge presque plus (`peindre`)
const libres=[],brouillons=new Map();
function ecrire(l,h,remplir,toile=null) {
  l=Math.ceil(l/16)*16;h=Math.ceil(h/32)*32;
  if(!toile) {
    const i=libres.findIndex(t=>t.c.width===l && t.c.height===h);
    if(i>=0)[toile]=libres.splice(i,1);
    else {const c=libres.length>40 ? libres.shift().c : document.createElement('canvas');toile={c,g:c.getContext('2d',{willReadFrequently:true})};}
  }
  if(toile.c.width!==l || toile.c.height!==h){toile.c.width=l;toile.c.height=h;}
  const cle=l*4096+h;
  let b=brouillons.get(cle);
  if(!b){const image=new ImageData(l,h);b={image,pixels:new Uint32Array(image.data.buffer)};brouillons.set(cle,b);}
  b.pixels.fill(0);
  remplir(b.pixels,l);
  toile.g.putImageData(b.image,0,0);
  return toile;
}
// Le corps, ses gants devant le manche, puis ses deux jambes. Des rangées transparentes empêchent le
// filtrage de copier le bas du patin au-dessus du casque en prélevant la couche des gants.
function toileDe(im) {
  const {w,h,pixels,jambes}=im;
  im.toile ||= ecrire(w+1,2*h+4+(jambes ? 2*jambes.h+2 : 0),(dest,l)=>{
    for(let y=0;y<h;y++)dest.set(pixels.subarray(y*w,y*w+w),y*l);
    for(const i of im.gants)dest[(h+2+(i/w|0))*l+i%w]=im.tons[im.carte[i]];
    if(jambes)for(let y=0;y<jambes.h;y++) {
      const de=(jambes.haut+y)*w,vers=(2*h+4+y)*l,coupe=jambes.deux ? Math.max(0,Math.min(w,jambes.limites[y])) : w;
      dest.set(pixels.subarray(de,de+coupe),vers);
      dest.set(pixels.subarray(de+coupe,de+w),vers+(jambes.h+2)*l+coupe);
    }
  });
  return {c:im.toile.c,w};
}

const ARRET={vite:3.5,tenu:110};   // m/s en plantant ses lames ; ms
export async function ouvrirNouveau() {
  planches ||= ouvrir().catch(e => { planches = null; throw e; });
  const cases = await planches, clubs = new WeakMap(), mouvements = new WeakMap(), precedents = new WeakMap();
  function choisir(s,pose,dir,porte,t,calme,now=t*1000,arret=false,etat) {
    let vue = (Math.round(dir)+2)%8;
    if (s.dessinNeuf != null && s.dessinNeuf>=0)
      return vue*TEMPS+s.dessinNeuf%TEMPS;
    const vitesseGlace=Math.hypot(s.vx,s.vy);
    // L'ordinateur lève le pied sans arrêt, souvent six images ou moins : s'accroupir chaque fois le faisait rebondir. Un arrêt se montre
    // quand il en est un : lancé, et tenu.
    const a=s.anim;
    if(a?.frein && pose.startsWith('freinage')) {
      if(a.freinVu!==a.frein){a.freinVu=a.frein;a.freinVite=vitesseGlace;}
      if(a.freinVite<ARRET.vite || now-a.frein<ARRET.tenu)pose='glisse';
    }
    // Les gestes d'attente gardent le corps et les appuis de repos.
    const gesteEcran=pose;
    const attente=/^(ajuste|etire|souffle)(\d)$/.exec(pose);
    if (attente) pose='repos';
    const centre=/^mej\d$/.test(pose);
    const place=centre || (arret && vitesseGlace<.35);
    // Garder le corps et les gants du patineur pendant les gestes courts.
    const action=/^(passeRevers|tirRevers|tir|frappe|charge|passe|harpon|epaule|encaisse|bouscule|fige|feinte[DG]|appel|mejTape|mej)(\d*)$/.exec(pose);
    // Les gestes sans planche dédiée s'appliquent au même corps après
    // le choix des appuis. Même une pose future reste dans ce dessin.
    if (!action && !/^(repos|glisse|protege|patin\d+|virage[DG]\d+|freinage\d+|recoit\d+)$/.test(pose))
      pose=s.auSol>0 ? 'protege' : vitesseGlace>1.2 ? 'glisse' : 'repos';
    const frein = pose.startsWith('freinage'), recoit = pose.startsWith('recoit');
    const pousse = !place && (/^(patin|virage[DG][1-8])/.test(pose) || !!(action && s.pousse>.1));
    const v = vitesseGlace/(s.p?.vMax || 9);
    const geste = mouvementDeFoulee(s,frein || recoit || action ? 'glisse' : pose,now,porte);
    const protege = frein || pose === 'protege';
    // Une seule série (A) du repos à la pointe. Le patineur charge
    // davantage son appui sans échanger ses jambes en cours de poussée.
    let m = mouvements.get(s);
    if (!m || t<m.t || t-m.t>.5) {
      m = {t,now,leve:0,u:pousse ? geste.phase ?? .25 : .25,pointe:0,protection:0,
        moteur:s.foulee,course:pousse,glisse:0,vue,dir,rotation:0,penche:0,transfert:0,dernier:dir,effort:0,pliRepos:0,elan:0};
      mouvements.set(s,m);
    }
    const ecart = Math.abs((dir+14-m.vue)%8-4);
    if (ecart<.54) vue=m.vue;
    m.vue=vue;
    const fige=t===m.t;
    const dt = fige ? Math.min(.05,Math.max(0,now-m.now)/1000) : t-m.t;
    const delta=(dir-m.dir+12)%8-4;
    const tourne=(dir-m.dernier+12)%8-4;
    m.dernier=dir;
    const vitesse=dt>0 ? Math.max(-12,Math.min(12,tourne/dt)) : 0;
    m.rotation+=(vitesse-m.rotation)*(1-Math.exp(-dt*18));
    if (place) {
      // Le placement au point peut modifier le cap en une seule image.
      // Ne pas interpréter ce saut comme un pivot lancé.
      m.rotation=0; m.course=false; m.leve=0; m.regard=0;
    }
    const pivot=!calme && !arret && Math.abs(m.rotation)>(m.pivot ? .65 : 1.25);
    m.pivot=pivot;
    if (!place && (pivot || Math.abs(delta)>.22)) {m.regard=Math.sign(pivot?m.rotation:delta);m.fin=now+120;}
    else if(now>=m.fin)m.regard=0;
    const main=s.p?.main ?? s.mainTir ?? s.cote ?? -1;
    // Presque arrêté, il se retourne sur ses patins : le corps met un cinquième de seconde, pas une image. Le porteur, lui, suit ta main.
    // L'arrêt met les lames en travers : tout le corps tourne, moins s'il a la rondelle.
    // De profil, il se tourne vers nous : on voit son visage et sa palette.
    if(!frein)m.sensFrein=Math.abs(Math.cos(s.cap))>.4 ? Math.sign(Math.cos(s.cap)) : main<0 ? -1 : 1;
    const travers=frein && !calme ? (porte ? .7 : 1.5)*(m.sensFrein || 1) : 0;
    m.dir=(m.dir+8+((delta+travers+12)%8-4)*(calme ? 1 : 1-Math.exp(-dt*(porte ? 37 : 14+23*Math.min(1,vitesseGlace/3)))))%8;
    m.now=now;
    m.t = t;
    // Petits pas sur les carres même quand le moteur ne pousse plus.
    const agilite=s.p?.agilite || 1;
    // L'agilité du moteur va de .95 à 1.05. À vitesse égale, les plus
    // lourds gardent l'appui plus longtemps et engagent davantage l'épaule.
    const vif=Math.max(-1,Math.min(1,(agilite-1)*20));
    const cadencePivot=Math.min(2.25,.8+.15*Math.abs(m.rotation))*agilite;
    const actif=pousse || pivot;
    // Accélérer seulement le dessin. Multiplier l'écart et non la phase
    // pour que le pied continue sa course quand le moteur repasse à zéro.
    const pas = ((s.foulee ?? 0)-(m.moteur ?? 0)+1)%1;
    m.moteur=s.foulee;
    m.pointe+=((pousse ? Math.max(0,Math.min(1,(v-.68)/.32)) : 0)-m.pointe)*(1-Math.exp(-dt*10));
    m.protection+=((protege ? 1 : 0)-m.protection)*(1-Math.exp(-dt*14));
    if (m.course) {
      const avance=pousse && pas<.5 && !fige ? pas : dt*(geste.cadence ?? 1.3);
      const precedent=m.u;
      m.u += pivot ? 1.20*Math.max(avance,cadencePivot*dt) : (1.35+.09*m.pointe+.11*vif)*avance;
      // Sur l'erre, poser le pied au prochain appui. Repartir de ce côté
      // plutôt que d'ajouter une poussée après le relâchement du pouce.
      const joint=precedent<.25 ? .25 : precedent<.75 ? .75 : 1.25;
      if (!actif && m.u>=joint) {
        m.course=false; m.u=joint%1; m.glisse=0;
      }
      if (m.u>=1-1e-8) {
        m.u=Math.max(0,m.u-1)%1;
      }
    } else {
      if (actif) m.course=true;
      else m.glisse=(m.glisse+dt*12)%12;
    }
    // Le poids passe sur le patin intérieur ; le regard précède les épaules.
    // Poussée vive puis retour plus long. Les deux demi-tours gardent
    // leurs limites et leur durée, même quand le joueur cesse de pousser.
    const attaque=pousse && !pivot && !arret ? Math.max(0,1-v) : 0;
    m.elan+=(attaque-m.elan)*(1-Math.exp(-dt*15));
    const cycle=m.u+.032*m.elan*Math.sin(4*Math.PI*m.u);
    const cap=m.dir*Math.PI/4, phasePoids=2*Math.PI*cycle;
    // De dos, le poids passe sur le genou fléchi pendant que l'autre
    // jambe s'étend. En miroir les deux jambes échangent leur rôle.
    const appui=Math.sin(phasePoids+.45+.95*Math.max(0,-Math.sin(cap)))*(main<0 ? -1 : 1);
    // Charger le genou avant l'extension, puis laisser filer le patin.
    const effort=pousse ? Math.min(1,.5+.5*(s.pousse ?? 1)) : pivot ? .45 : 0;
    m.effort+=(effort-m.effort)*(1-Math.exp(-dt*(actif ? 16 : 7)));
    const charge=.5+.5*Math.cos(2*phasePoids-.7);
    // Les épaules restent en avant en glisse rapide et remontent avec la
    // perte de vitesse. Les carres restent libres de prendre le virage.
    const glisse=!calme && !place && !action && !frein ? Math.min(1,v)*(.045*(1-m.effort)) : 0;
    const avant=glisse+m.effort*(.062+(.048-.032*vif)*charge+m.elan*(.1+.085*charge)+.055*m.pointe);
    const temps=Number(attente?.[2]);
    const repos=centre ? (pose==='mej1'?6:8) : attente?.[1]==='souffle' ? [0,1,4,6,3][temps] :
      attente?.[1]==='ajuste' ? [0,0,2,4,1][temps] : 0;
    m.pliRepos+=((calme ? 0 : repos)-m.pliRepos)*(1-Math.exp(-dt*12));
    m.flex=m.pliRepos+4*m.protection+m.effort*(2+3*m.pointe+(4+3*m.elan)*charge)*(.4+.6*Math.abs(Math.sin(cap)));
    const virage=pose.startsWith('virage') && !calme ? (pose[6]==='D'?1:-1) : 0;
    const carre=Math.tanh(m.rotation/5+virage*.42);
    // Les plis d'un geste (le virage, le frein, le choc, la réception) arrivent d'un coup : le corps y descend et s'en relève.
    let plie=virage ? 2+Math.abs(carre)*5 : 0;
    const [,nom,k]=action || [];
    const extra=calme ? null : planchePliee(gesteEcran,cap);
    const choc=/^(encaisse|bouscule|fige|etire|decu|ajuste)/.test(gesteEcran);
    const impact=nom==='epaule' ? [0,.24,1,.38][+k] : 0;
    const pli=frein ? [0,3,7,2][Number(pose.at(-1))] : impact*8;
    m.flex+=calme ? 0 : glisse*68;
    plie+=calme ? 0 : pli+(extra ? Math.max(0,extra.tasse*55) : 0);
    const suivi=/^(passe|tir|frappe)/.test(nom);
    const coup=suivi ? [0,-.55,1,.55,.15][+k] ?? 0 :
      nom==='mejTape' ? [0,-.4,.85,.25][+k] : centre ? .65 :
      attente?.[1]==='etire' && !calme ? [0,0,-.15,-.3,-.12][temps] :
      nom==='appel' ? .2*Math.sin(now*.02) :
      nom==='charge' ? -.25*k : nom==='harpon' ? .9 :
      nom==='epaule' ? 1.5*impact : 0;
    const feinte=nom==='feinteD' ? 1 : nom==='feinteG' ? -1 : 0;
    const lateral=carre*(.25+.032*vif)+feinte*.12+m.effort*.024*appui;
    const pliChoc=choc && extra ? extra.rot : 0;
    const jeu=!calme && etat && actionDuJeu(s,gesteEcran,etat,now,Math.max(0,-Math.sin(cap)));
    if(s.palette?.plongee)m.hauteur=s.palette.plongee;
    m.geste=jeu?.geste || null;   // un geste du corps entier (js/glace-corps.js) : le squelette prend la place de la planche
    m.carre=lateral*(main<0 ? -1 : 1);m.avant=avant;m.foule=pousse || virage ? m.effort : 0;
    let inclinaison=Math.max(-.34,Math.min(.34,(avant+coup*.108)*Math.cos(cap)-lateral*Math.sin(cap)+pliChoc+virage*.035*Math.cos(cap)+(jeu?.rotation || 0)));
    if(choc && extra)plie+=Math.abs(extra.rot)*12+Math.abs(extra.corps?.[0] || 0)*2;
    m.penche+=(inclinaison-m.penche)*(1-Math.exp(-dt*23));
    m.transfert+=(1.2*m.effort*appui-m.transfert)*(1-Math.exp(-dt*26));
    plie+=jeu?.pli || 0;
    const suit=k=>calme || place && !action && !attente ? 1 : 1-Math.exp(-dt*k);
    m.plie=(m.plie || 0)+(plie-(m.plie || 0))*suit(SUITE.corps);
    m.flex+=m.plie;
    m.frappe=calme ? 0 : jeu?.frappe ?? balancier(s,pose,now);
    m.mains=calme || jeu?.frappe!=null || m.frappe ? null : mainsSuivies(m.mains,jeu && 'mains' in jeu ? jeu.mains : mainsDuGeste(pose),pose,dt,jeu?.suivi);
    m.uneMain=(m.uneMain || 0)+((jeu?.uneMain || 0)-(m.uneMain || 0))*suit(SUITE.geste);
    if(!m.mains || m.uneMain<.02)m.uneMain=0;
    m.auSol=!!jeu?.auSol;
    if(jeu?.regard && !place) {m.regard=jeu.regard;m.fin=now+120;}   // il regarde venir la passe
    m.leve = porte || jeu || recoit || nom==='harpon' || nom==='frappe' ? 0 : Math.min(1,Math.max(0,m.leve+dt*(suivi ? 16 : pousse && !pivot && v<.86 ? 9 : -7)));
    // La projection de la vitesse sur le cap distingue le recul de la
    // glisse. On garde le même cycle, même au milieu d'un changement de sens.
    const long=s.vx*Math.cos(s.cap)+s.vy*Math.sin(s.cap);
    const sens=main<0?-1:1;
    const recul=!calme && pousse && long<-.45;
    const hanches=pivot ? Math.tanh(m.rotation/6)*sens : 0;
    const croise=virage && pousse ? virage*sens : 0;
    const cible=recul ? 1 : 0;
    m.recul=(m.recul || 0)+(cible-(m.recul || 0))*(1-Math.exp(-dt*17));
    m.croise=(m.croise || 0)+(croise-(m.croise || 0))*(1-Math.exp(-dt*19));
    m.jambes=calme ? null : appuisDuGeste(m,phasePoids,hanches,jeu?.pas || 0);
    const hauteur = Math.round(m.leve*3);
    const phase = Math.floor(cycle*24+1e-8)%24;
    const i = calme ? 96 : m.course || hauteur ? hauteur*24+phase : 96+Math.floor(m.glisse);
    return vue*TEMPS+i;
  }
  function angle(index,dir,main=1,s,pli=0) {
    dir=mouvements.get(s)?.dir ?? s?.dirNeuve ?? dir;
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
    const base=pasDe(index%TEMPS);
    const cle=base+vue*APPUIS;
    // La tête et le chandail descendent ensemble. Les patins restent à
    // leur appui et le bas du chandail recouvre la culotte pendant la flexion.
    const baisse=s?.pliNeuf ?? Math.round((m?.flex || 0)+pli);
    const leve=m?.leve ?? s?.leveNeuf ?? (index%TEMPS>=96 ? 0 : Math.floor(index%TEMPS/24)/3);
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
    // Amener le talon avec les mains, en glissant le long du manche
    // jusqu'à la glace quand sa pente le permet.
    const milieu=(prise.hy+prise.by)*.5;
    const fraction=Math.min(.28,baisse/Math.max(1,ty-milieu));
    tx+=((prise.hx+prise.bx)*.5-tx)*fraction;
    ty+=baisse+(milieu-ty)*fraction;
    const dx=8*Math.tanh((tx-112)/16), dy=2+3*Math.sin(cap);
    let px=112+(tx+dx-112)*(miroir?-1:1);
    const f=prise;
    let hausse=leve*17;
    // Limiter le soulèvement à ce que les deux gants peuvent retenir.
    for(;hausse>0;hausse=Math.max(0,hausse-1)){
      const vx=f.hx+f.bx-2*tx,vy=f.hy+f.by+2*baisse-2*(ty-hausse);
      if(Math.abs(vx*(f.hy+baisse-ty+hausse)-vy*(f.hx-tx))<=4.3*Math.hypot(vx,vy))break;
    }
    let py=ty+dy-hausse;
    // D'un angle au voisin, la palette de la planche se déplace parfois de dix pixels : elle y glisse, et la rondelle avec elle.
    // La reprise revoit ce retard (`lameNeuve`), sauf sous un autre angle : elle n'a pas la même palette à suivre.
    const juste={x:px,y:py};
    if(m) {
      if(m.instantLame!==m.now) {
        const part=m.lame ? 1-Math.exp(-Math.max(0,m.now-m.instantLame)*SUITE.lame/1000) : 1;
        m.lame={x:(m.lame?.x ?? px)+(px-(m.lame?.x ?? px))*part,y:(m.lame?.y ?? py)+(py-(m.lame?.y ?? py))*part};
        m.instantLame=m.now;
      }
      px=m.lame.x;py=m.lame.y;
    } else if(s?.lameNeuve && Math.abs((s.lameNeuve.pas-pas+144)%96-48)<2) {px+=s.lameNeuve.x;py+=s.lameNeuve.y;}
    const penche=m?.penche ?? s?.pencheNeuf ?? 0, transfert=m ? -m.transfert*Math.sin(cap) : s?.transfertNeuf || 0;
    // Pencher sur le patin qui porte le poids. Reporter le même déplacement
    // sur la rondelle pour que la palette ne glisse pas sous elle.
    const appui=(gauche.appui+droite.appui*demi)/(1+demi);
    // Au changement de patin porteur, le repère de la lame passe d'un
    // côté à l'autre. Amortir la hauteur une seule fois par image pour
    // que le corps, les gants et la rondelle suivent la même courbe.
    const cible=Math.max(-3,Math.min(3,-appui*Math.sin(penche)*(miroir?-1:1)));
    if (m && m.instantAssise!==m.now) {
      const dt=Math.max(0,m.now-m.instantAssise);
      m.assise=m.assise==null ? cible : m.assise+(cible-m.assise)*(1-Math.exp(-dt/48));
      m.instantAssise=m.now;
    }
    const assise=m?.assise!=null ? m.assise : s?.assiseNeuve ?? cible;
    const contactX=112+transfert+(px-112)*Math.cos(penche)-(py-140)*Math.sin(penche);
    const contactY=140+assise+(px-112)*Math.sin(penche)+(py-140)*Math.cos(penche);
    const frappe=m?.frappe ?? s?.balancier ?? 0;
    const r={frappe,demi,prise,regard:(m?.regard ?? s?.regardNeuf ?? 0)*(miroir?-1:1),cle,vue,cap,dir,miroir,leve,px:contactX,py:contactY,lameX:px,lameY:py,dx,dy,joueur:s,penche,transfert,baisse,assise,appui};
    r.retard={x:px-juste.x,y:py-juste.y,pas};
    r.mains=m ? caler(m,s,r) : s?.mainsNeuves;
    r.uneMain=m?.uneMain ?? s?.uneMainNeuve ?? 0;
    r.jambes=m?.jambes ?? s?.jambesNeuves;
    r.auSol=m?.auSol ?? s?.lameAuSol;
    const corps=m ? animer(m,r) : s?.corpsNeuf;
    if(corps) {
      // Le corps entier se dessine à part : rien de la planche ne le penche ni ne le pousse, et la rondelle suit sa vraie palette.
      const plongee=m?.plongee ?? s.plongeeNeuve ?? PLONGEE,c=miroir ? Math.PI-cap : cap;
      Object.assign(r,{corps,penche:0,transfert:0,assise:0,plongee,squelette:articuler(enPose(corps))});
      const {talon,bout}=r.squelette.baton,a=talon[0]*.45+bout[0]*.55,b=talon[1]*.45+bout[1]*.55,bas=Math.min(14,talon[2])*enPose(corps).posee;
      r.px=112+(a*Math.cos(c)-b*Math.sin(c))*(miroir ? -1 : 1);r.py=140+plongee*(a*Math.sin(c)+b*Math.cos(c))-bas;
      return r;
    }
    if(frappe || r.mains)r.tir=fouetter(r);
    if(r.mains && !r.auSol) {
      // Pendant une feinte ou une protection, la rondelle suit la palette.
      // La palette se lève par-dessus elle en traversant ; elle reste sur la glace, un peu en avance.
      const [,,,haut=0,,,devant=0,aCote=0]=r.mains;
      const x=(r.tir.x+dx)*(miroir?-1:1)+devant*Math.cos(cap)-aCote*Math.sin(cap),y=r.tir.y+dy+haut+(devant*Math.sin(cap)+aCote*Math.cos(cap))*.58;
      r.px=112+transfert+x*Math.cos(penche)-y*Math.sin(penche);
      r.py=140+assise+x*Math.sin(penche)+y*Math.cos(penche);
    }
    return r;
  }
  function contact(index,r=angle(index,Math.floor(index/TEMPS)%8-2)) {
    return {px:r.px,py:r.py,pixels:cases[r.cle].pixels};
  }
  function habiller(club) {
    if (!clubs.has(club) || clubs.get(club).motif!==club.motif) {
      const modele=chandail(club);
      clubs.set(club,{modele,motif:club.motif,tons:new Uint32Array(new Uint8Array(palette(modele).flat()).buffer),cache:new Map(),patrons:new Map(),teintes:new Map()});
    }
    return clubs.get(club);
  }
  // Le dessin d'avant reste à 55 % sous le nouveau, à l'intérieur de la silhouette, le temps que la couleur se pose : dans
  // les pixels, sur la seule toile du joueur. Le même dessin quatre images de suite : le mélange est fini.
  function fondu(joueur,im,r,phase,club) {
    const {w,h,pixels}=im;
    let F=precedents.get(joueur);
    if(!F)precedents.set(joueur,F={toile:null});
    const pareil=F.im===im;
    F.fixe=pareil ? F.fixe+1 : 0;
    if(!pareil || F.fixe<=5) {
      const delta=F.im ? Math.abs(Math.atan2(Math.sin(r.cap-F.cap),Math.cos(r.cap-F.cap))) : Math.PI;
      const garde=F.fixe<5 && delta<.25 && F.club===club && Math.abs((phase-F.phase+36)%24-12)<3 && F.miroir===r.miroir;
      let vus=pixels;
      if(garde) {
        vus=new Uint32Array(pixels);
        const {im:A,vus:avant}=F,dx=im.origineX-A.origineX,dy=im.origineY-A.origineY;
        for(let y=Math.max(0,-dy);y<Math.min(h,A.h-dy);y++)for(let x=Math.max(0,-dx),i=y*w+x,j=(y+dy)*A.w+x+dx;x<Math.min(w,A.w-dx);x++,i++,j++) {
          const n=vus[i],a=avant[j];
          if(!n || !a || n===a)continue;
          const rb=((a&0xff00ff)*141+(n&0xff00ff)*115>>>8)&0xff00ff,v=((a>>>8&255)*141+(n>>>8&255)*115)&0xff00;
          vus[i]=(0xff000000|rb|v)>>>0;
        }
      }
      F.vus=vus;
      F.toile=ecrire(w+1,h+1,(dest,l)=>{for(let y=0;y<h;y++)dest.set(vus.subarray(y*w,y*w+w),y*l);},F.toile);
      Object.assign(F,{im,phase,cap:r.cap,miroir:r.miroir,club});
    }
    return F;
  }
  function peindre(cx,index,p,club,numero,sx,sy,virage,r) {
    const tenue=habiller(club), {tons,modele,patrons,teintes}=tenue, f=cases[r.cle], sens=r.miroir ? -1 : 1;
    const allure=r.joueur?.allure;
    const cle=((r.tir ? 6 : 0)+((r.regard||0)+1)*2+(r.demi ? 1 : 0))*2e8+((r.cle*361+numeroDeTete(allure))*101+(f.nx ? numero ?? 100 : 100))*4+(r.miroir ? 2 : 0)+(club.ecusson ? 1 : 0);
    const niveau=r.demi ? (f.sol+cases[r.cle+(r.vue===47 ? 1-VUES : 1)*APPUIS].sol)/2 : f.sol;
    let im=teintes.get(cle);
    if (im)teintes.delete(cle);
    else {
      const clePatron=r.cle*6+((r.regard||0)+1)*2+r.demi;
      let patron=patrons.get(clePatron);
      if(patron)patrons.delete(clePatron);
      else {
        let pose=f;
        const diff=f[r.regard];
        if(diff?.length){
          const w=f.w+20,h=f.h+8,x=f.x-10,y=f.y-5,pixels=new Uint8Array(w*h);
          for(let j=0;j<f.h;j++)pixels.set(f.pixels.subarray(j*f.w,(j+1)*f.w),(j+5)*w+10);
          for(let j=0;j<diff.length;j+=3)pixels[(diff[j+1]-y)*w+diff[j]-x]=diff[j+2];
          pose={...f,x,y,w,h,pixels,remonte:5};
        }
        if(r.demi)pose=transition(pose,r.cle,cases.grilles);
        patron=patronDe(ajusterAppui(pose,niveau),r.vue,modele);
      }
      patrons.set(clePatron,patron);   // la plus récente à la fin : la plus vieille part la première
      if(patrons.size>GARDES.patrons)patrons.delete(patrons.keys().next().value);
      im=teindre(patron,tenue,numero,club,r.vue,r.miroir,r.tir,allure);
    }
    im.seule ||= teteSeule(im);
    teintes.set(cle,im);
    if(teintes.size>GARDES.teintes) {
      const [vieille,{toile}]=teintes.entries().next().value;
      teintes.delete(vieille);if(toile)libres.push(toile);
    }
    const m=mouvements.get(r.joueur);
    if(m)m.tete={x:im.origineX-112+im.seule.x,y:im.origineY-140+im.seule.y};
    cx.save(); cx.translate(p.x,p.y); cx.scale(sx*sens,sy);
    cx.imageSmoothingEnabled=true;
    const sol=niveau-140;
    cx.fillStyle='#13265136'; cx.beginPath();
    if(r.squelette) {
      const {jambeG,jambeR}=r.squelette,c=Math.cos(r.cap),q=Math.sin(r.cap),a=(jambeG.bout[0]+jambeR.bout[0])/2,l=(jambeG.bout[1]+jambeR.bout[1])/2*sens;
      cx.ellipse((a*c-l*q)*sens,r.plongee*(a*q+l*c),33,10,0,0,Math.PI*2);cx.fill();
    } else {
      cx.ellipse(r.appui*.35,Math.min(2,sol),33,7,0,0,Math.PI*2);cx.fill();
      cx.beginPath();cx.ellipse(r.appui+r.transfert*sens,sol,10,2.5,0,0,Math.PI*2);cx.fill();
    }
    const peindreEntier=quoi=>{   // tout le corps d'un seul morceau : rien de la planche, sauf sa tête
      const F=peindreLeCorps({...quoi,tons,modele,tete:im.seule,numero,chiffres,miroir:r.miroir,blason:club.ecusson && blasonDe(tenue,club,r.miroir)});
      cx.drawImage(F.c,F.sx,F.sy,F.w,F.h,F.x,F.y,F.w,F.h);cx.restore();
      return F;
    };
    if(r.squelette) {
      // Presque immobile (le souffle au sifflet), son dessin se garde : on ne repeint que ce qui a bougé d'un demi-pixel.
      let g=immobiles.get(r.joueur);
      if(!g)immobiles.set(r.joueur,g={fixe:false,toile:null});
      const ecart=g.cle===cle && Math.abs(g.cap-r.cap)<.02 ? ecartDePose(g.pose,r.corps) : 9;
      if(g.fixe && ecart<.5){const {c,x,y}=g.toile;cx.drawImage(c,x,y);cx.restore();return;}
      const F=peindreEntier({cap:r.miroir ? Math.PI-r.cap : r.cap,plongee:r.plongee,pose:r.squelette});
      if(g.fixe=ecart<.2) {
        const c=g.toile?.c || document.createElement('canvas');c.width=F.w;c.height=F.h;
        c.getContext('2d').drawImage(F.c,-F.sx,-F.sy);g.toile={c,x:F.x,y:F.y};
      }
      g.cle=cle;g.cap=r.cap;g.pose=[...r.corps];
      return;
    }
    cx.translate(r.transfert*sens,r.assise);
    cx.rotate(r.penche*sens);
    // Stabiliser la couleur à l'intérieur de la silhouette courante seulement.
    // La palette, le manche et l'ombre ne font jamais partie de l'image mémorisée.
    const joueur=r.joueur;
    const {w,h}=im,X0=im.origineX-112,Y0=im.origineY-140;
    const trait=(w,col,x0,y0,x1,y1)=>{
      cx.beginPath(); cx.strokeStyle=col; cx.lineWidth=w;
      cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke();
    };
    function corps(devant) {
      if(!devant && r.jambes && im.jambes) {
        const haut=im.jambes.haut;
        dessinerJambes(cx,im,X0,r);
        cx.drawImage(toileDe(im).c,0,0,w,haut+1,X0,Y0+r.baisse,w,haut+1);
        return;
      }
      if(r.baisse && r.tir && im.jambes) {
        // Les genoux plient : les jambes se tassent entre la taille et les patins, qui gardent leur forme.
        const {c}=toileDe(im),{haut}=im.jambes,patins=Math.max(haut+4,h-13);
        cx.drawImage(c,0,patins,w,h-patins,X0,Y0+patins,w,h-patins);
        cx.drawImage(c,0,haut,w,patins-haut,X0,Y0+haut+r.baisse,w,patins-haut-r.baisse+.5);
        cx.drawImage(c,0,0,w,haut+1,X0,Y0+r.baisse,w,haut+1);   // un rang de plus : la taille couvre la couture
        return;
      }
      if (r.baisse) {
        const {c}=toileDe(im),sy=devant?h+2:0;
        const taille=Math.min(h-1,Math.max(f.hy,f.by,f.y+48)-im.origineY+6);
        if (!devant)cx.drawImage(c,0,taille,w,h-taille,X0,Y0+taille,w,h-taille);
        cx.drawImage(c,0,sy,w,taille,X0,Y0+r.baisse,w,taille);
        return;
      }
      if (!devant && joueur && joueur.dessinNeuf==null && !r.tir) {
        const {toile}=fondu(joueur,im,r,index%24,club);
        cx.drawImage(toile.c,0,0,w,h,X0,Y0,w,h);
        return;
      }
      cx.drawImage(toileDe(im).c,0,devant?h+2:0,w,h,X0,Y0,w,h);
    }
    const dos=Math.sin(r.cap)<-.36;
    const x=(r.lameX-112)*sens,y=r.lameY-140,dx=r.dx,dy=r.dy;
    const X=x-dx,Y=y-dy;
    cx.lineCap='round';
    if(r.tir) {
      const {hx,hy,bx,by,x:tx,y:ty,ux,uy,ex,ey}=r.tir,encre='#100d23';
      const lancer=bout=>{
        trait(5,encre,hx-ux*bout,hy-uy*bout,tx,ty);
        trait(2.5,'#ffbb72',hx-ux*bout,hy-uy*bout,tx,ty);
        trait(7,encre,tx,ty,tx+ex,ty+ey);
        trait(4,'#403a5c',tx,ty,tx+ex,ty+ey);
      };
      if (!dos) corps(false);
      const reposX=(r.prise.bx-112)*.8,reposY=-47+r.baisse;
      const libreX=bx+r.uneMain*(reposX-bx);
      const libreY=by+r.uneMain*(reposY-by);
      const gestes={cap:r.miroir ? Math.PI-r.cap : r.cap,mains:{h:{x:hx,y:hy},b:{x:libreX,y:libreY}},ux,uy,baisse:r.baisse,tons,modele};
      const poserLesBras=etage=>{const b=lesBras(etage,gestes);cx.drawImage(b.c,b.x,b.y);};
      poserLesBras('manches');
      lancer(6-3*r.uneMain);
      poserLesBras('gants');
      if(dos)corps(false);
      cx.restore();
      return;
    }
    if (!dos) corps(false);
    const hx=r.prise.hx-112,hy=r.prise.hy-140+r.baisse,bx=r.prise.bx-112,by=r.prise.by-140+r.baisse;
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
  return {choisir,peindre,contact,angle,noterAction,...cases.gestes(habiller,dossard,poitrine)};
}
