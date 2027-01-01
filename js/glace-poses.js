import {motif} from './glace-chandails.js';

// Repères du torse dans les illustrations HD : face, dos, profil, puis
// les trois directions de chute, les quatre poses de célébration et les
// trois de bagarre (profil, face, dos).
const centres=[
  [80,48],[80,48],[80,55],[78,48],[80,52],[78,58],[80,70],[80,50],
  [72,58],[72,58],[76,72],[76,60],[70,62],[74,56],[86,78],[74,60],
  [72,62],[74,76],[72,76],[68,76],[78,58],[72,70],[78,66],[72,68],
  [76,64],[78,66],[68,76],[64,70],[76,84],[76,78],[80,76],[80,76],
  [76,78],[80,76],[76,84]
];
// [corps x, sol y, échelle] : les illustrations n'ont ni la même marge ni la
// même grandeur. L'échelle ramène le casque et la hauteur à ceux de Nouveau
// (ou du masque en garde), pareille en largeur et en hauteur. Le sol est sous
// les patins ou les jambières, jamais sous la lame du bâton. Le corps, et non
// la boîte agrandie par le bâton, reste au point du joueur.
const reperes={
  0:[80,125,.97],1:[80,117,.97],2:[80,107,.97],3:[78,118,.97],
  4:[80,128,.97],5:[78,124,.97],6:[80,116,.97],7:[80,128,.97],
  8:[76,138,1],9:[76,136,.96],10:[80,117,1.1],11:[80,130,1],
  12:[75,139,1],13:[78,139,1],14:[80,108,1.15],15:[78,128,1],
  24:[79,122,1.14],25:[82,108,1.1],26:[79,98,1.12],27:[80,106,1.16],
  28:[77,134,1],29:[74,116,1.1],30:[78,120,1],31:[73,120,1.06],
  32:[73,120,1.04],33:[78,120,1.04],34:[72,114,1],35:[70,122,1],
  36:[76,142,1.13],37:[77,142,1.13],38:[80,140,1.13],39:[80,140,1.13],
  40:[77,142,1.13],41:[80,140,1.13],42:[76,142,1.13]
};
const brassards=[[64,70,98,70],[66,66,100,74],[86,70],[60,68,98,68],
  [62,70,96,70],[62,68,96,68],[64,56,98,68],[74,58,108,70]];
const encres='000000 100d23 191533 282348 18213d 253661 435887 799dcc b3d9ef f5ffff 403a5c 77728e b7bccf f5f7ff 48213b 721f40 ab2541 da3441 f34b42 ff7955 ffab77 a34935 e39051 ffbb72 ffc481 ffe8ae ff781e'.split(' ');
const tons=new Uint32Array(Uint8Array.from(encres.flatMap(s=>[...s.match(/../g).map(h=>parseInt(h,16)),255])).buffer);

export async function ouvrirGestes() {
  const r=await fetch(new URL('../data/glace-poses.bin',import.meta.url));
  if(!r.ok) throw Error('Gestes indisponibles');
  const d=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  let n=0;
  const poses=Array.from({length:43},()=>{
    const [x,y,w,h]=d.subarray(n,n+4); n+=4;
    const pixels=d.subarray(n,n+w*h); n+=w*h;
    return {x,y,w,h,pixels};
  });
  if(n!==d.length) throw Error('Gestes incomplets');
  return (habiller,dossard,poitrine)=>{
    const officiels=new Map(),mouvements=new WeakMap();
    function caseDe(i,club,numero,inverse,juge=false,arret=0,poings=0) {
      const tenue=club && habiller(club), cache=tenue?.cache || officiels;
      const dos=i>=4 && i<=7 || i>=28 && i<=31 || i===36 || i===42;
      const face=i<4 || i===38 || i===39 || i===41;
      const cle=`g${i}:${dos ? numero : ''}:${+inverse}:${+juge}:${+!!club?.ecusson}:${arret}:${poings}`;
      if(cache.has(cle)) return cache.get(cle);
      const f=poses[i], c=document.createElement('canvas');
      c.width=c.height=160;
      const g=c.getContext('2d'), im=g.createImageData(160,160), dest=new Uint32Array(im.data.buffer);
      const [cx,cy]=club ? centres[i<16 ? i : i-8] : [80,68];
      for(let j=0;j<f.pixels.length;j++) {
        const t=f.pixels[j];
        if(!t) continue;
        const x=f.x+j%f.w,y=f.y+Math.floor(j/f.w),u=x-cx,v=y-cy;
        let couleur=tons[t];
        if(!club) {
          if(t>=14 && brassards[i-16].some((a,k,l)=>!(k%2) && Math.abs(a-x)<=8 && Math.abs(l[k+1]-y)<=6))
            couleur=tons[juge ? 3 : 26];
        } else if(t>=14 && t<=19) {
          const manche=Math.abs(u)>(i<16 ? 23 : 18);
          const base=v>23 ? 32 : motif(tenue.modele,u,v,manche);
          couleur=tenue.tons[base+Math.max(0,t-15)];
        } else if(t>=4 && t<=7 && (i>=24 || v>0)) {
          // Les bras levés portent les gants à la hauteur du casque.
          const casque=i>=24 && v< -10 && (i<36 || Math.abs(u)<=17);
          const gant=!casque && Math.abs(u)>16 && v<26;
          couleur=tenue.tons[(casque ? 22 : gant ? 52 : 5)+t-4];
        }
        dest[y*160+x]=couleur;
      }
      g.putImageData(im,0,0);
      if(dos && Number.isInteger(numero) && numero>=0 && numero<=99)
        dossard(g,{nx:cx,ny:cy,x:0,y:0,pente:0},numero,inverse,tenue.modele);
      if(face && club.ecusson) {
        g.translate(cx,cy+3); g.scale(inverse ? -1 : 1,1); g.imageSmoothingEnabled=false;
        poitrine(g,club,tenue.modele);
      }
      // Tirer le gant et le haut du bâton ensemble. La position du bas
      // de chaque colonne reste fixe, y compris à la jointure de la manche.
      if(arret) {
        const source=g.getImageData(0,0,160,160);
        const src=new Uint32Array(source.data.buffer);
        for(let x=0;x<160;x++) {
          const lever=Math.round(Math.abs(arret)*Math.min(1,Math.max(0,((x-80)*Math.sign(arret)-21)/23)));
          for(let y=0;y<128;y++) {
            const delta=Math.round(lever*Math.min(1,(128-y)/85));
            dest[y*160+x]=src[(y+delta)*160+x];
          }
        }
        g.putImageData(im,0,0);
      }
      // De profil, tendre la manche et avancer le gant devant le visage.
      if(poings>3) {
        const src=new Uint32Array(g.getImageData(0,0,160,160).data.buffer);
        for(let y=0;y<82;y++) for(let x=86;x<160;x++) {
          const de=x>=90+poings ? x-poings : y<69 ? x<90 ? x : 89 : 86+Math.floor((x-86)*4/(4+poings));
          dest[y*160+x]=src[y*160+de];
        }
        g.putImageData(im,0,0);
      // De face et de dos, ramener les poings de la célébration à la
      // garde. Celui qui frappe reste haut.
      } else if(poings) {
        const src=new Uint32Array(g.getImageData(0,0,160,160).data.buffer);
        for(let x=0;x<160;x++) {
          const u=x-cx, haut=poings===(u>0 ? 1 : 2);
          const bas=Math.round((haut ? 3 : 14)*Math.min(1,Math.max(0,(Math.abs(u)-14)/14)));
          for(let y=0;y<96;y++) {
            const delta=Math.round(bas*Math.min(1,(96-y)/30));
            const serre=Math.round(Math.max(0,Math.abs(u)-14)*.3*Math.min(1,Math.max(0,(90-y)/18)))*Math.sign(u);
            dest[y*160+x]=y<delta || x+serre<0 || x+serre>159 ? 0 : src[(y-delta)*160+x+serre];
          }
        }
        g.putImageData(im,0,0);
      }
      if(cache.size>=240) cache.delete(cache.keys().next().value);
      cache.set(cle,c);
      return c;
    }
    function placer(g,p,k,inverse,largeur) {
      g.save(); g.translate(p.x,p.y); g.scale(inverse ? -k : k,k);
      g.imageSmoothingEnabled=true;
      g.fillStyle='#13265136'; g.beginPath(); g.ellipse(0,0,largeur,7,0,0,Math.PI*2); g.fill();
    }
    // Le même dessin en mouvement, par rangs et par colonnes entières : les genoux plient de `pli` pixels, une jambe lève (`pas` :
    // moins, la gauche ; plus, la droite) et chaque bras monte ou descend depuis l'épaule. Les patins restent sur la glace.
    function bouger(im,i,{pli=0,pas=0,gauche=0,droite=0}) {
      if(!pli && !pas && !gauche && !droite)return im;
      const cle=`${pli}:${pas}:${gauche}:${droite}`;
      // Ses pixels se relisent une seule fois : relire un canevas coûte cher sur un téléphone.
      if(!mouvements.has(im))mouvements.set(im,{faits:new Map(),src:new Uint32Array(im.getContext('2d').getImageData(0,0,160,160).data.buffer)});
      const {faits,src}=mouvements.get(im);
      if(faits.has(cle))return faits.get(cle);
      const c=document.createElement('canvas');c.width=c.height=160;
      const g=c.getContext('2d'),image=g.createImageData(160,160),dest=new Uint32Array(image.data.buffer),[milieu,sol]=reperes[i],hanche=sol-46;
      for(let x=0;x<160;x++) {
        const u=x-milieu,bras=Math.round((u<0 ? gauche : droite)*Math.min(1,Math.max(0,(Math.abs(u)-15)/14)));
        const leve=Math.round(Math.max(0,u<0 ? -pas : pas)*Math.min(1,Math.abs(u)/12));   // rien au milieu : la palette du gardien ne se casse pas
        for(let y=0;y<160;y++) {
          let de=y-pli;
          if(y>hanche+pli)de=hanche+Math.round((y-hanche-pli)*(160-hanche)/(160-hanche-pli-leve));
          else de-=Math.round(bras*Math.min(1,Math.max(0,(hanche-de)/26)));
          if(de>=0 && de<160)dest[y*160+x]=src[de*160+x];
        }
      }
      g.putImageData(image,0,0);faits.set(cle,c);
      return c;
    }
    // Trois pixels à la fois : quelques dessins par geste, comme des images clés, et la mémoire reste petite.
    const cran=v=>Math.round(v/3)*3;
    // Le corps du gardien, image par image : il respire en garde, il piétine en se déplaçant, il se ramasse avant de partir et s'écrase en se posant.
    function gesteDuGardienNeuf(pose,t,profil,now) {
      const phase=now*.019;
      const lent=Math.sin(now*.0035),vite=Math.sin(now*.016);
      if(pose==='garde')return {pli:Math.round(1.5+1.5*Math.sin(now*.005)),gauche:cran(3*lent),droite:cran(-3*lent)};
      if(pose.startsWith('regarde'))return {pli:6,gauche:cran(3*lent),droite:cran(-3*lent)};   // il se penche pour voir derrière l'écran
      if(pose.startsWith('attend'))return {pli:cran(3+3*lent),pas:profil ? 0 : cran(10*lent),gauche:cran(9*lent),droite:cran(-9*lent)};   // il délie une jambe, puis l'autre
      if(pose==='gglisse')return {pli:cran(5*Math.abs(Math.cos(phase))),pas:profil ? 0 : cran(12*Math.sin(phase)),gauche:cran(4*Math.sin(phase)),droite:cran(-4*Math.sin(phase))};
      if(/^(mitaine|bloqueur)/.test(pose))return {pli:[0,5,0,3][t]};
      if(/^(papillon1|plonge[DG]1|remonte3)/.test(pose))return {pli:6};
      if(/^(papillon3|remonte2)/.test(pose))return {pli:3};
      if(pose.startsWith('tape'))return {pli:cran(3+3*vite),gauche:cran(12*vite),droite:cran(-12*vite)};   // son bâton va d'un poteau à l'autre
      if(/^(joue|pique)/.test(pose))return {pli:[0,6,9,3][t],gauche:[0,-9,12,3][t],droite:[0,6,-9,0][t]};
      if(pose.startsWith('decu'))return {pli:cran(12+3*lent),gauche:12,droite:12};   // les bras pendent, la tête basse
      if(pose.startsWith('gagne')){const haut=Math.max(0,Math.sin(now*.011));return {pli:cran(8*Math.max(0,-Math.sin(now*.011))),gauche:cran(-3-9*haut),droite:cran(-3-9*haut)};}
      return {};
    }
    function gardien(g,p,k,club,numero,pose,dir,main,now,calme,masque=false) {
      const t=Number(pose.at(-1)) || 2, profil=dir===0 || dir===4, dos=dir===6;
      const plonge=pose.startsWith('plonge') && (t===2 || t===3);
      // Le nom suit l'image d'un gaucher : pour l'autre main il est déjà
      // inversé. Sa droite est à gauche de l'écran s'il nous fait face.
      const vers=/^(plonge|glissade|poteau|regarde)/.test(pose) && !profil ? (/^[a-z]+D/.test(pose)!==(main && !pose.startsWith('regarde'))===dos ? 1 : -1) : 0;
      const inverse=profil ? dir===4 : plonge ? vers<0 : main;
      const bas=pose.startsWith('papillon') ? t : pose.startsWith('remonte') ? [0,2,3,0][t] :
        pose.startsWith('plonge') ? t===1 ? 1 : 3 :
        /^(glissade|couvre)/.test(pose) ? 2 : 0;
      const gant=pose.startsWith('mitaine') ? 1 : pose.startsWith('bloqueur') ? -1 : 0;
      const i=plonge ? 14 : profil ? gant && t===2 ? gant>0 ? 12 : 13 :
        /^(joue|pique)/.test(pose) ? 15 : 8+bas : (dos ? 4 : 0)+bas;
      // Après une victoire, la mitaine monte au ciel et redescend entre deux sauts.
      const joie=pose.startsWith('gagne') && !calme ? cran(12+8*Math.sin(now*.011)) : 0;
      const arret=profil ? 0 : gant ? (dos ? -gant : gant)*([0,8,27,12][t] || 0) : dos ? -joie : joie;
      const [ancre,sol,echelle]=reperes[i],dessin=caseDe(i,club,numero,inverse,false,arret);
      const im=calme || plonge ? dessin : bouger(dessin,i,{...gesteDuGardienNeuf(pose,t,profil,now),...(profil && {gauche:0,droite:0})});   // de profil, lever un bras tordrait le masque
      placer(g,p,k/52*echelle,inverse,bas===2 || plonge ? 58 : 38);
      const cote=vers*(inverse ? -1 : 1);
      if(!calme) {
        if(masque && /^(garde|gglisse|regarde|attend)/.test(pose)) {
          // Chercher de chaque côté du joueur écran, patins au même endroit.
          const cherche=Math.tanh(2*Math.sin(now*.008));
          g.transform(1,0,-.115*cherche,1,0,0);
        }
        if(/^(glissade|poteau|plonge)/.test(pose) && !plonge) {
          g.rotate(cote*(t===1 ? .08 : .15));
          if(!pose.startsWith('plonge'))g.translate(0,t===1 ? 1 : 4);
        }
        if(/^(regarde|attend|gglisse|garde)/.test(pose)) g.rotate(.025*Math.sin(now*.009)+(/regarde/.test(pose) ? cote*.15 : 0));
        if(pose==='gglisse')g.translate(4*Math.sin(now*.019),0);
        if(pose.startsWith('tape'))g.rotate(.11*Math.sin(now*.016)*(dos ? -1 : 1));
        if(pose.startsWith('joue'))g.rotate([0,-.13,.2,.07][t]);
        if(gant)g.rotate((profil ? -1 : gant*(dos ? -1 : 1))*[0,.03,.1,.04][t]);   // tout le corps va chercher le tir
        if(pose.startsWith('pique')) {
          const avance=[0,4,13,3][t];
          g.translate(profil ? avance : 0,profil ? 0 : (dos ? -1 : 1)*avance*.55);
          g.rotate(profil ? avance*.012 : -.045);
        }
        if(/^(couvre|decuG)/.test(pose)) g.rotate(.07*Math.sin(t*.9));
        if(pose.startsWith('gagne')) g.translate(0,-Math.max(0,Math.sin(now*.011))*12);
        if(pose.startsWith('decu')) g.rotate(profil ? .17 : .08*Math.sin(now*.002));
      }
      const y=3-sol;
      if(plonge) {
        g.strokeStyle='#171429';g.lineWidth=6;g.beginPath();g.moveTo(0,y+76);g.lineTo(48,y+110);g.lineTo(70,y+108);g.stroke();
      }
      g.drawImage(im,-ancre,y);
      g.restore();
    }
    function officiel(g,p,k,role,dir,signal,miroir,vitesse,now) {
      const avance=!signal && vitesse>1, phase=avance ? now*(vitesse>4 ? .014 : .01) : 0;
      const i=signal ? signal===8 ? 23 : 22 : !avance && dir===2 ? 21 : [18,19,20,19,18,17,16,17][dir];
      const inverse=signal ? miroir : dir>=3 && dir<=5;
      const im=caseDe(i,null,null,inverse,role==='juge');
      placer(g,p,k/46*(i===22 ? .9 : 1),inverse,24);
      const y=-poses[i].y-poses[i].h, x=i===23 ? -90 : -80;
      const pas=Math.round(6*Math.sin(phase));
      g.drawImage(im,0,0,160,86,x,y,160,86);
      for(const a of [0,80]) {
        const leve=Math.max(0,a ? pas : -pas);
        g.drawImage(im,a,86,80,74,x+a,y+86,80,74-leve);
      }
      g.restore();
    }
    function celebrer(g,p,k,club,numero,pose,dir,now,calme) {
      const i=[37,38,39,38,37,36,36,36][dir],inverse=dir>=3 && dir<=5,[ancre,sol,echelle]=reperes[i];
      const profil=dir===0 || dir===4,tour=now/560,t=tour%1,cote=Math.floor(tour)%2 ? 1 : -1;
      let geste={},saut=0,penche=0;
      if(!calme && pose!=='fete') {
        // Il court rejoindre le marqueur : une jambe, puis l'autre, le poing qui pompe.
        const phase=now*.016,pas=Math.sin(phase);
        geste={pli:cran(3*Math.abs(Math.cos(phase))),pas:profil ? 0 : cran(9*pas),droite:cran(-5*pas),gauche:cran(4*pas)};
        penche=.05*pas;
      } else if(!calme) {
        // Il se ramasse, il saute les bras au ciel, il retombe sur ses genoux.
        if(t<.24) {
          const a=Math.sin(Math.PI*t/.24);
          geste={pli:cran(8*a),gauche:cran(8*a),droite:cran(8*a)};
        } else if(t<.7) {
          const a=(t-.24)/.46;
          saut=15*4*a*(1-a);penche=.07*cote*Math.sin(Math.PI*a);
          geste={pas:profil ? 0 : cran(cote*7*Math.sin(Math.PI*a)),gauche:cran(-6*Math.sin(Math.PI*a)),droite:cran(-6*Math.sin(Math.PI*a))};
        } else {
          const a=Math.sin(Math.PI*Math.min(1,(t-.7)/.2));
          geste={pli:cran(7*a),droite:cran(5*a)};
        }
      }
      // L'ombre reste sur la glace et rapetisse pendant qu'il est en l'air.
      placer(g,p,k/56*echelle,inverse,29-saut*.5);
      g.rotate(penche);
      g.drawImage(bouger(caseDe(i,club,numero,inverse),i,geste),-ancre,-sol-saut);
      g.restore();
    }
    // La chute en temps : il part vers l'avant, un genou cogne, il s'étale et glisse, puis genoux, patin, debout.
    const CHUTE={part:60,genou:150,rebond:300,genoux:.62,patin:.32,debout:.12};
    function auSol(g,p,k,club,numero,pose,dir,age,now,calme,reste=.24,couche=0) {
      now+=(numero || 0)*97;
      if(pose.startsWith('fete'))return celebrer(g,p,k,club,numero,pose,dir,now,calme);
      const inverse=dir>=3 && dir<=5,profil=dir===0 || dir===4,bloque=couche>0 && !calme;
      const releve=!bloque && age>=CHUTE.genou && reste<CHUTE.genoux;
      const t=bloque ? age<85 ? 1 : couche<.16 ? 3 : 2 :
        releve ? reste<CHUTE.debout && profil ? 0 : reste<CHUTE.patin ? 3 : 1 :
        age<CHUTE.part ? 0 : age<CHUTE.genou ? 1 : 2;
      const i=(dir>=5 ? 28 : dir>=1 && dir<=3 ? 32 : 24)+t,[ancre,sol,echelle]=reperes[i];
      placer(g,p,k/56*echelle,inverse,t===2 ? 48 : 36);
      const biais=dir%2 ? (dir===1 || dir===3 ? -1 : 1)*.6 : 0;
      let geste={},dy=0;
      if(bloque) {
        const extension=Math.min(1,age/175,couche/.2);
        g.rotate(biais*extension);
        g.translate(0,-5*extension);
        g.rotate(-.12*(1-extension));
      } else if(!calme) {
        if(releve) {
          // Il pousse sur ses bras : le corps se replace, puis les genoux se déplient.
          const a=(CHUTE.genoux-reste)/(CHUTE.genoux-CHUTE.patin),b=(CHUTE.patin-reste)/(CHUTE.patin-CHUTE.debout);
          if(a<1) {
            g.rotate(biais*.6*Math.max(0,1-a*1.6)+(profil ? .1*(1-a) : 0));
            geste={pli:cran(9*(1-a))};
          } else geste={pli:cran(8*Math.max(0,1-b))};
        } else if(t<2) {
          const a=Math.min(1,age/CHUTE.genou);
          g.rotate(profil ? .3*a*a : biais*.5*a);
          geste={pli:cran(t ? 6*(age-CHUTE.part)/(CHUTE.genou-CHUTE.part) : 6*a)};
        } else {
          // Le corps rebondit une fois sur la glace, puis finit de tourner pendant qu'il glisse.
          const b=Math.min(1,(age-CHUTE.genou)/CHUTE.rebond),tourne=Math.exp(-(age-CHUTE.genou)/260);
          dy=-7*Math.sin(Math.PI*b)*(1-b);
          g.rotate(biais*(1-.4*tourne)+(dir%2 ? 0 : (numero%2 ? 1 : -1)*(profil ? .1 : .22)*tourne));
        }
      }
      g.drawImage(bouger(caseDe(i,club,numero,inverse),i,geste),-ancre,-sol+(t===2 ? i===34 ? 28 : 13 : 5)+dy);
      g.restore();
    }
    // Les deux bagarreurs se font face. De profil, le bras se
    // tend vers l'autre ; de face et de dos, les poings montent
    // et descendent à partir de l'épaule.
    function combat(g,p,k,club,numero,pose,dir,now,calme) {
      const droite=pose.startsWith('coupD'), frappe=pose.startsWith('coup'), t=Number(pose.at(-1));
      const profil=dir!==2 && dir!==6, dos=dir===6, inverse=dir>=3 && dir<=5;
      const coup=frappe && t===2;
      const i=profil ? 40 : dos ? 42 : 41;
      const elan=frappe ? [0,-6,8,3][t] : 0;
      const [ancre,sol,echelle]=reperes[i];
      placer(g,p,k/56*echelle,inverse,29);
      // Plus grands, les deux reculent un peu pour garder leurs poings à leur place.
      if(profil) g.translate(elan-4,0);
      else g.translate(0,dos ? -elan : elan);
      // Il s'assoit pour armer, il plonge dans son coup ; entre deux, il danse d'un patin à l'autre.
      let geste={};
      if(frappe && !calme) geste={pli:[0,6,3,3][t]};
      else if(!calme) {
        const phase=now*.012+(numero || 0),pas=Math.sin(phase);
        g.translate(profil ? pas*1.5 : pas*2.5,0);
        if(profil) g.rotate(.035*pas);
        geste={pli:cran(4*Math.abs(Math.cos(phase))),pas:profil ? 0 : cran(5*pas)};
      }
      if(profil && frappe) g.rotate([0,-.1,droite ? .14 : .2,.06][t]);
      else if(coup && !calme) g.rotate(droite===dos ? -.09 : .09);
      const im=caseDe(i,club,numero,inverse,false,0,profil ? coup ? droite ? 15 : 11 : 0 : coup ? droite===dos ? 1 : 2 : 3);
      g.drawImage(bouger(im,i,geste),-ancre,-sol);
      g.restore();
    }
    return {gardien,officiel,auSol,combat};
  };
}
