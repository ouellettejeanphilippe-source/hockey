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
  return (habiller,dossard,insigne)=>{
    const officiels=new Map();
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
        g.drawImage(insigne(club),-8,-6,16,12);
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
      const arret=!profil && gant ? (dos ? -gant : gant)*([0,4,18,8][t] || 0) : 0;
      const im=caseDe(i,club,numero,inverse,false,arret), [ancre,sol,echelle]=reperes[i];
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
        if(/^(regarde|attend|gglisse|garde)/.test(pose)) g.rotate(.025*Math.sin(now*.009)+(/regarde/.test(pose) ? cote*.08 : 0));
        if(pose==='gglisse')g.translate(4*Math.sin(now*.019),2);
        if(pose.startsWith('tape'))g.rotate((t%2 ? -.055 : .06)*(dos ? -1 : 1));
        if(pose.startsWith('joue'))g.rotate([0,-.09,.14,.05][t]);
        if(pose.startsWith('pique')) {
          const avance=[0,4,13,3][t];
          g.translate(profil ? avance : 0,profil ? 0 : (dos ? -1 : 1)*avance*.55);
          g.rotate(profil ? avance*.012 : -.045);
        }
        if(/^(couvre|decuG)/.test(pose)) g.rotate(.07*Math.sin(t*.9));
        if(pose.startsWith('gagne')) g.translate(0,-Math.abs(Math.sin(now*.009))*7);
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
    function auSol(g,p,k,club,numero,pose,dir,age,now,calme,reste=.24,couche=0) {
      const fete=pose.startsWith('fete'), inverse=dir>=3 && dir<=5;
      now+=(numero || 0)*97;
      // De profil, repasser par le genou fléchi avant de se redresser.
      const profil=dir===0 || dir===4;
      const plonge=couche>0 && !calme;
      const t=plonge ? age<85 ? 1 : couche<.16 ? 3 : 2 :
        pose==='tombe1' ? age<70 ? 0 : 1 : pose==='releve' ? profil && reste<.12 ? 0 : 3 : 2;
      const i=fete ? [37,38,39,38,37,36,36,36][dir] : (dir>=5 ? 28 : dir>=1 && dir<=3 ? 32 : 24)+t;
      const [ancre,sol,echelle]=reperes[i];
      placer(g,p,k/56*echelle,inverse,fete ? 29 : t===2 ? 48 : 36);
      if(plonge) {
        const extension=Math.min(1,age/175,couche/.2);
        if(dir%2)g.rotate((dir===1 || dir===3 ? -1 : 1)*.6*extension);
        g.translate(0,-5*extension);
        g.rotate(-.12*(1-extension));
      } else if(!fete && dir%2 && !calme) {
        const part=pose==='releve' ? Math.max(0,(reste-.12)/.12) : Math.max(0,Math.min(1,(age-70)/140));
        g.rotate((dir===1 || dir===3 ? -1 : 1)*.6*part);
      }
      const saut=fete && !calme ? Math.max(0,Math.sin(now*.014))*10 : 0;
      g.drawImage(caseDe(i,club,numero,inverse),-ancre,-sol+(fete ? 0 : t===2 ? i===34 ? 28 : 13 : 5)-saut);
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
      const elan=frappe ? [0,-4,5,2][t] : 0;
      const [ancre,sol,echelle]=reperes[i];
      placer(g,p,k/56*echelle,inverse,29);
      // Plus grands, les deux reculent un peu pour garder leurs poings à leur place.
      if(profil) g.translate(elan-4,0);
      else g.translate(0,dos ? -elan : elan);
      if(!calme && !coup) {
        const pas=Math.sin(now*.012+(numero || 0));
        g.translate(profil ? pas*1.5 : pas*2.5,0);
        if(profil) g.rotate(frappe ? elan*.02 : .035*pas);
      }
      if(coup && profil) g.rotate(droite ? .08 : .16);
      const im=caseDe(i,club,numero,inverse,false,0,profil ? coup ? droite ? 15 : 11 : 0 : coup ? droite===dos ? 1 : 2 : 3);
      g.drawImage(im,-ancre,-sol);
      g.restore();
    }
    return {gardien,officiel,auSol,combat};
  };
}
