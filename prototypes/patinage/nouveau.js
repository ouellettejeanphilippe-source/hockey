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
import { ouvrirGestes } from './gestes.js';
// Quatre hauteurs du bâton sur le même cycle de 24 appuis, puis douze temps de glisse.
const TEMPS = 4*24+12, POSTURE = 8*TEMPS;
const VUES=48, APPUIS=25;
// Un tour de 24 appuis, puis le dessin des deux lames posées.
const pasDe = i => i>=96 ? 24 : i%24;
let planches;
async function ouvrir() {
  const [r,gestes] = await Promise.all([fetch(new URL('./angles.bin',import.meta.url)),ouvrirGestes()]);
  if (!r.ok) throw Error('Planches indisponibles');
  const flux = r.body.pipeThrough(new DecompressionStream('gzip'));
  const octets = new Uint8Array(await new Response(flux).arrayBuffer());
  let n = 0;
  const cases = Array.from({length:5*VUES*APPUIS}, () => {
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
  cases.grilles=new Int8Array(octets.buffer,n,760*960);n+=760*960;
  if (n !== octets.length) throw Error('Planches incomplètes');
  cases.gestes=gestes;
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
    else if (ton>=11 && ton<=15 || ton>=26) {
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
  if (Math.abs(vue-24)<=3 && club.ecusson) {
    g.save(); g.translate(112-f.x+(24-vue)*3,36+(f.remonte||0)); g.scale(miroir ? -1 : 1,1);
    g.imageSmoothingEnabled=false;
    g.drawImage(insigne(club),-9,-7,18,14);
    g.restore();
  }
  if (f.nx && Number.isInteger(numero) && numero>=0 && numero<=99) dossard(g,f,numero,miroir,modele);
  return c;
}

export async function ouvrirNouveau() {
  planches ||= ouvrir().catch(e => { planches = null; throw e; });
  const cases = await planches, clubs = new WeakMap(), mouvements = new WeakMap(), precedents = new WeakMap();
  function choisir(s,pose,dir,porte,t,calme,now=t*1000,arret=false) {
    let vue = (Math.round(dir)+2)%8;
    if (s.dessinNeuf != null && s.dessinNeuf>=0)
      return Math.floor(s.dessinNeuf/POSTURE)*POSTURE+vue*TEMPS+s.dessinNeuf%TEMPS;
    // Les gestes d'attente gardent le corps et les appuis de repos.
    const attente=/^(ajuste|etire|souffle)(\d)$/.exec(pose);
    if (attente) pose='repos';
    const centre=/^mej\d$/.test(pose);
    const vitesseGlace=Math.hypot(s.vx,s.vy);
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
    // A : patinage, B : pointe, C : glisse, D : protection, E : départ.
    let m = mouvements.get(s);
    // Même seuil que Lisse, y compris quand le porteur utilise sa propre
    // pose. La protection n'est jamais une étape du départ en ligne droite.
    const lancement=geste.depart || vitesseGlace<(m?.cible===4 ? 3.4 : 2.6);
    let cible = protege ? 3 : !pousse ? (v>.15 || porte ? 0 : 2) : lancement ? 4 : v>.9 ? 1 : 0;
    if (!m || t<m.t || t-m.t>.5) {
      m = {t,now,posture:cible,cible,depuis:t,leve:0,u:pousse ? geste.phase ?? 0 : 0,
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
    if (pivot && !protege) cible=0;
    else if (centre) cible=0;
    else if (action) cible=m.posture;
    if (cible!==m.cible) { m.cible=cible; m.depuis=t; }
    if (!place && (pivot || Math.abs(delta)>.22)) {m.regard=Math.sign(pivot?m.rotation:delta);m.fin=now+120;}
    else if(now>=m.fin)m.regard=0;
    m.dir=(m.dir+8+delta*(calme || place ? 1 : 1-Math.exp(-dt*37)))%8;
    m.now=now;
    m.t = t;
    // Petits pas sur les carres même quand le moteur ne pousse plus.
    const cadencePivot=Math.min(2.25,.8+.15*Math.abs(m.rotation));
    const actif=pousse || pivot;
    // Accélérer seulement le dessin. Multiplier l'écart et non la phase
    // pour que le pied continue sa course quand le moteur repasse à zéro.
    const pas = ((s.foulee ?? 0)-(m.moteur ?? 0)+1)%1;
    m.moteur=s.foulee;
    const depart=actif && !m.course;
    const stable = centre || depart || (m.posture===4 && cible===0) || t-m.depuis>=(cible===2 ? .65 : pivot ? .07 : .14);
    // De debout à accroupi, passer par les genoux fléchis. Garder la même
    // échelle et le même appui, même si le joueur repart pendant la transition.
    const main=s.p?.main ?? s.mainTir ?? s.cote ?? -1;
    function changerPosture() {
      if (!stable || cible===m.posture || t<m.prochain) return;
      const rang=[1,3,0,2,1], de=rang[m.posture],vers=rang[cible];
      const suivante=Math.abs(vers-de)<=1 || (pousse && de>0 && vers>0 && !protege) ? cible : [2,0,3,1][de+Math.sign(vers-de)];
      // A et E ont le même rang, mais de dos leurs casques sont décalés.
      // Garder le dessin le plus haut pendant que le torse rejoint l'autre.
      const vueDepart=Math.round(((main<0 ? 14-m.dir : m.dir+2)%8)*6)%VUES;
      const sommet=p=>cases[(p*VUES+vueDepart)*APPUIS+Math.floor(m.u%1*24)].y;
      m.flexion={de:m.posture,vers:suivante,debut:t,descend:sommet(m.posture)<sommet(suivante)};
      m.posture=suivante;
      m.prochain=t+.2;
    }
    if (m.course) {
      const avance=pousse && pas<.5 && !fige ? pas : dt*(geste.cadence ?? 1.3);
      const precedent=m.u;
      m.u += pivot ? 1.20*Math.max(avance,cadencePivot*dt) : 1.35*avance;
      // Sur l'erre, poser le pied au prochain appui. Repartir de ce côté
      // plutôt que d'ajouter une poussée après le relâchement du pouce.
      if (precedent<.5 && m.u>=.5 && m.posture===4) changerPosture();
      const joint=precedent<.25 ? .25 : precedent<.75 ? .75 : 1.25;
      if (!actif && m.u>=joint) {
        m.course=false; m.u=joint%1; m.glisse=0;
        changerPosture();
      }
      if (m.u>=1-1e-8) {
        m.u=Math.max(0,m.u-1)%1;
        changerPosture();
      }
    } else {
      changerPosture();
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
    const avant=glisse+m.effort*(.062+.048*charge+.085*m.elan*charge)*(m.posture===1 ? .48 : 1);
    const temps=Number(attente?.[2]);
    const repos=centre ? 6 : attente?.[1]==='souffle' ? [0,1,3,2,1][temps] :
      attente?.[1]==='ajuste' ? [0,0,1,2,1][temps] : 0;
    m.pliRepos+=((calme ? 0 : repos)-m.pliRepos)*(1-Math.exp(-dt*12));
    m.flex=m.pliRepos+m.effort*(2+(4+3*m.elan)*charge)*(.4+.6*Math.abs(Math.sin(cap)));
    const carre=Math.tanh(m.rotation/5);
    const [,nom,k]=action || [];
    const suivi=/^(passe|tir|frappe)/.test(nom);
    const coup=suivi ? [0,-.55,1,.55,.15][+k] ?? 0 :
      nom==='mejTape' ? [0,-.4,.85,.25][+k] : centre ? .65 :
      attente?.[1]==='etire' && !calme ? [0,0,-.15,-.3,-.12][temps] :
      nom==='appel' ? .2*Math.sin(now*.02) :
      nom==='charge' ? -.25*k : nom==='harpon' ? .9 :
      nom==='epaule' ? .85 : /^(encaisse|bouscule|fige)$/.test(nom) ? -.75 : 0;
    const feinte=nom==='feinteD' ? 1 : nom==='feinteG' ? -1 : 0;
    const lateral=carre*.155+feinte*.12+m.effort*.024*appui;
    const inclinaison=Math.max(-.21,Math.min(.21,(avant+coup*.108)*Math.cos(cap)-lateral*Math.sin(cap)));
    m.penche+=(inclinaison-m.penche)*(1-Math.exp(-dt*23));
    m.transfert+=(1.2*m.effort*appui-m.transfert)*(1-Math.exp(-dt*26));
    m.leve = porte || recoit || nom==='harpon' ? 0 : Math.min(1,Math.max(0,m.leve+dt*(suivi ? 16 : pousse && !pivot && v<.86 ? 9 : -7)));
    const hauteur = Math.round(m.leve*3);
    const phase = Math.floor(cycle*24+1e-8)%24;
    const i = calme ? 96 : m.course || hauteur ? hauteur*24+phase : 96+Math.floor(m.glisse);
    const pli=m.flexion;
    if (pli && t-pli.debut>=.18) m.flexion=null;
    const posture=m.flexion && pli.descend ? pli.de : m.posture;
    return (posture*8+vue)*TEMPS+i;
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
    // La tête et le chandail descendent ensemble. Les patins restent à
    // leur appui et le bas du chandail recouvre la culotte pendant la flexion.
    let baisse=0;
    if (m?.flexion) {
      const {de,vers,debut}=m.flexion;
      const u=Math.min(1,(m.t-debut)/.18), part=u*u*(3-2*u);
      const repere=p=>cases[p*VUES*APPUIS+cle%(VUES*APPUIS)].y;
      const hauteur=repere(de)*(1-part)+repere(vers)*part;
      baisse=Math.max(0,Math.round(hauteur-cases[cle].y));
    }
    baisse=Math.max(baisse,Math.round(m?.flex || 0));
    const leve=m ? m.leve : index%TEMPS>=96 ? 0 : Math.floor(index%TEMPS/24)/3;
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
    const px=112+(tx+dx-112)*(miroir?-1:1);
    const f=prise;
    let hausse=leve*17;
    // Limiter le soulèvement à ce que les deux gants peuvent retenir.
    for(;hausse>0;hausse=Math.max(0,hausse-1)){
      const vx=f.hx+f.bx-2*tx,vy=f.hy+f.by+2*baisse-2*(ty-hausse);
      if(Math.abs(vx*(f.hy+baisse-ty+hausse)-vy*(f.hx-tx))<=4.3*Math.hypot(vx,vy))break;
    }
    const py=ty+dy-hausse;
    const penche=m?.penche || 0, transfert=-(m?.transfert || 0)*Math.sin(cap);
    // Pencher sur le patin qui porte le poids. Reporter le même déplacement
    // sur la rondelle pour que la palette ne glisse pas sous elle.
    const appui=(gauche.appui+droite.appui*demi)/(1+demi);
    const assise=Math.max(-3,Math.min(3,-appui*Math.sin(penche)*(miroir?-1:1)));
    const contactX=112+transfert+(px-112)*Math.cos(penche)-(py-140)*Math.sin(penche);
    const contactY=140+assise+(px-112)*Math.sin(penche)+(py-140)*Math.cos(penche);
    return {demi,prise,regard:(m?.regard || 0)*(miroir?-1:1),cle,vue,cap,miroir,leve,px:contactX,py:contactY,lameX:px,lameY:py,dx,dy,joueur:s,penche,transfert,baisse,assise,appui};
  }
  function contact(index,r=angle(index,Math.floor(index/TEMPS)%8-2)) {
    return {px:r.px,py:r.py,pixels:cases[r.cle].pixels};
  }
  function habiller(club) {
    if (!clubs.has(club) || clubs.get(club).motif!==club.motif) {
      const modele=chandail(club);
      clubs.set(club,{modele,motif:club.motif,tons:new Uint32Array(new Uint8Array(palette(club,modele).flat()).buffer),cache:new Map()});
    }
    return clubs.get(club);
  }
  function peindre(cx,index,p,club,numero,sx,sy,virage,r) {
    const {tons,cache,modele}=habiller(club), f=cases[r.cle], sens=r.miroir ? -1 : 1;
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
    const sol=f.y+f.h-140;
    cx.fillStyle='#13265136'; cx.beginPath(); cx.ellipse(r.appui*.35,Math.min(2,sol),33,7,0,0,Math.PI*2); cx.fill();
    cx.beginPath(); cx.ellipse(r.appui+r.transfert*sens,sol,10,2.5,0,0,Math.PI*2); cx.fill();
    cx.translate(r.transfert*sens,r.assise);
    cx.rotate(r.penche*sens);
    // Stabiliser la couleur à l'intérieur de la silhouette courante seulement.
    // La palette, le manche et l'ombre ne font jamais partie de l'image mémorisée.
    const joueur=r.joueur;
    function corps(devant) {
      if (r.baisse) {
        const im=cache.get(cle),w=im.width,h=(im.height-2)/2,sy=devant?h+2:0;
        const x=im.origineX-112,y=im.origineY-140;
        const taille=Math.min(h-1,Math.max(f.hy,f.by,f.y+48)-im.origineY+6);
        if (!devant) {
          cx.drawImage(im,0,taille,w,h-taille,x,y+taille,w,h-taille);
        }
        cx.drawImage(im,0,sy,w,taille,x,y+r.baisse,w,taille);
        return;
      }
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
    const x=(r.lameX-112)*sens,y=r.lameY-140,dx=r.dx,dy=r.dy;
    const X=x-dx,Y=y-dy;
    const trait=(w,col,x0,y0,x1,y1)=>{
      cx.beginPath(); cx.strokeStyle=col; cx.lineWidth=w;
      cx.moveTo(x0,y0);cx.lineTo(x1,y1);cx.stroke();
    };
    cx.lineCap='round';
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
  return {choisir,peindre,contact,angle,...cases.gestes(habiller,dossard,insigne)};
}
