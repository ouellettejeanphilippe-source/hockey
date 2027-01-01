// Sur glace, dessin Nouveau. Les décisions appartiennent à physique.js :
// on lit son résultat et on garde seulement le temps du geste à l'écran.
import { L, W, COIN, PASSE, BATON, lame, TAMPON, HARPON } from './physique.js';
import { toucher } from './glace-maniement.js';
import { gesteDuCorps } from './glace-corps.js';

export function noterAction(etat,s,v,now) {
  const noter=(q,nom,duree)=>{
    if(q)(q.anim ||= {}).actionNeuve={nom,debut:now,duree};
  };
  const autre=()=>etat.patineurs.find(q=>q.id===v.sur);
  switch(v.type) {
    case 'tir': noter(s,v.uneTemps?'receptionTir':v.snap?'sec':'tir',320);break;
    case 'deviation': noter(s,v.voulue?'redirige':'ricochet',210);break;
    case 'bloc': noter(s,'bloc',520);break;
    case 'botte': noter(s,v.ramene?'ramene':'pied',265);break;
    case 'punition': noter(s,'proteste',1900);break;
    case 'leve':
      noter(s,'souleve',205);
      if(v.ok)noter(autre(),'perdBaton',240);
      break;
    case 'prise': if(v.passe)noter(s,'amorti',AMORTI.duree);break;
    case 'echec':
      // D'où vient le coup : le corps frappé part de ce côté-là.
      if(v.poids>0) {
        const o=autre(),x=o ? o.x-s.x : 0,y=o ? o.y-s.y : 0,d=Math.hypot(x,y) || 1;
        noter(o,'vacille',520);
        const force=v.voulue || v.fort ? 1 : .6;   // un simple contact le dérange, une vraie mise en échec le plie
        if(o)o.anim.coupRecu={x:x/d,y:y/d,force};
      }
      break;
  }
}

const PAR_METRE=45;   // les pixels de planche dans un mètre de glace
const borne=x=>Math.min(1,Math.max(0,x));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function lutte(s,etat) {
  const r=etat.rondelle;
  if(distance(s,r)>2.1)return 0;
  // Même arrondi que la patinoire, y compris derrière le filet.
  const x=Math.max(0,Math.abs(s.x)-L/2+COIN),y=Math.max(0,Math.abs(s.y)-W/2+COIN);
  if(Math.hypot(x,y)<COIN-1.65)return 0;
  const o=etat.patineurs.find(q=>q.surGlace && q.equipe!==s.equipe && !(q.auSol>0) &&
    (!r.porteur || r.porteur===s.id || r.porteur===q.id) && distance(q,r)<2.1 &&
    distance(q,s)<q.rayon+s.rayon+.24);
  if(!o)return 0;
  return Math.sign((o.y-s.y)*Math.cos(s.cap)-(o.x-s.x)*Math.sin(s.cap)) || 1;
}

// LA RÉCEPTION : la palette recule avec la passe et se referme dessus, plus loin pour une passe plus vive, puis revient.
const AMORTI={duree:430,recul:23,monte:.24,plein:18};
function amortir(s,t) {
  const p=s.anim.passeVue || {x:0,y:0},v=Math.hypot(p.x,p.y) || 1,c=Math.cos(s.cap),n=Math.sin(s.cap);
  const part=t<AMORTI.monte ? Math.sin(Math.PI/2*t/AMORTI.monte) : Math.cos(Math.PI/2*(t-AMORTI.monte)/(1-AMORTI.monte))**2;
  const k=AMORTI.recul*Math.min(1,v/AMORTI.plein)*part/v;
  return {avance:(p.x*c+p.y*n)*k,cote:(p.y*c-p.x*n)*k,part};
}
// LE PORTEUR : la lame va où ta main l'envoie (`s.lat`, js/physique.js) ; laissée tranquille, les touches la promènent.
// Vu de dos (`dos`, 0 à 1), elle ne traverse pas : son corps cacherait la rondelle.
function porter(s,etat,now,dos) {
  const main=s.p?.main || -1,demande=s.lat-main*BATON.cote;
  const presse=etat.patineurs.some(q=>q.surGlace && q.equipe!==s.equipe && !(q.auSol>0) && distance(q,s)<3);
  const g=toucher(s,now,presse,Math.abs(demande)>.12 || s.freine);
  const x=g.loin*PAR_METRE,y=(demande-main*g.cote*(1-.65*dos))*PAR_METRE;
  return {mains:[x*.5,y*.5,0,4*g.leve,x*.5,y*.5,g.devance*PAR_METRE,-main*g.avance*(1-.65*dos)*PAR_METRE],
    suivi:true,pli:2+2*g.leve,rotation:.03*y/PAR_METRE};
}

// Les mains sont décrites dans le repère du patineur (avance, côté,
// rotation, hauteur). La reprise les reprojette dans sa propre caméra.
export function actionDuJeu(s,pose,etat,now,dos=0) {
  if(s.auSol>0 || /^(boxe|coup|releve)/.test(pose))return;
  const a=s.anim?.actionNeuve;
  const t=a ? (now-a.debut)/a.duree : 1;
  const geste=gesteDuCorps(s,pose,etat,now,t,a?.nom);
  if(geste)return {geste};
  if(etat.arret || etat.mej)return;
  const onde=Math.sin(Math.PI*t);
  if(t>=0 && t<1) {
    if(/^tir|^frappe/.test(pose)) {
      if(a.nom==='receptionTir')return {frappe:Math.sin(Math.PI*Math.sqrt(t)),pli:6*(1-t)};
      return;
    }
    if(!/^(charge|passe|feinte)/.test(pose))switch(a.nom) {
      case 'redirige': return {mains:[12*onde,9*(1-2*t),.22*onde,5*onde],pli:5*onde};
      case 'ricochet': return {mains:[-5*onde,3*onde,0],pli:2*onde};
      case 'ramene': case 'pied': return {pas:(a.nom==='ramene'?-1:1)*15*onde,pli:4*onde};
      case 'souleve': return {mains:[10*onde,0,.38*onde,15*onde],auSol:true};
      case 'perdBaton': return {mains:[-4*onde,0,.52*onde,19*onde],rotation:-.12*onde};
    }
  }
  // LA PALETTE VA PLUS LOIN (`TEND`, js/physique.js) : de près, les mains l'y mènent ; plus loin, c'est le corps (`fendre`, js/glace-corps.js).
  const amorti=t<1 && a.nom==='amorti' && !/^(tir|frappe|passe|charge|feinte)/.test(pose) && amortir(s,Math.max(0,t));
  if(s.tendu && !/^(tir|frappe|passe|charge)/.test(pose)) {
    const x=s.tendu.av*PAR_METRE+(amorti?.avance || 0),y=s.tendu.lat*PAR_METRE+(amorti?.cote || 0);
    return {mains:[x,y,0],pli:5*borne(Math.hypot(x,y)/40)};
  }
  if(amorti)return {mains:[amorti.avance*.6,amorti.cote*.6,0,0,amorti.avance*.4,amorti.cote*.4],pli:3+6*amorti.part};
  if(pose==='harpon' && s.petit>0 && !(s.harpon>0))return {mains:[5+4*Math.sin(Math.PI*s.petit/HARPON.duree),0,0]};
  const r=etat.rondelle;
  if(r.passeVers===s.id && !r.porteur && !/^(tir|frappe|passe|charge)/.test(pose)) {
    const d=distance(r,lame(s));
    if(s.tenaitTir || etat.t-s.tamponTir<=TAMPON) {
      const monte=borne((9-d)/4)*borne((d-.9)/2);
      return {frappe:-monte,pli:7*monte};
    }
    // La passe dépasse la prise ordinaire. Présenter le bout du bâton
    // du bon côté, puis refermer la deuxième main à la réception.
    const cote=(r.y-s.y)*Math.cos(s.cap)-(r.x-s.x)*Math.sin(s.cap);
    (s.anim ||= {}).passeVue={x:r.vx,y:r.vy};
    const regard=Math.abs(cote)>1 ? Math.sign(cote) : 0;
    if(d>1 && d<PASSE.tendue+1.6) {
      const q=borne((PASSE.tendue+1.6-d)/1.6);
      return {mains:[13*q,Math.max(-15,Math.min(15,cote*10))*q,0],uneMain:q,pli:6*q,regard};
    }
    // Plus loin, il l'attend : la palette posée devant, ouverte du côté d'où elle vient, les genoux qui plient.
    if(d>1) {
      const q=borne((11-d)/5);
      return {mains:[12*q,Math.max(-15,Math.min(15,cote*5))*q,0],pli:5*q,regard};
    }
  }
  if(/^(glisse|repos|patin|protege|virage|freinage)/.test(pose)) {
    const cote=lutte(s,etat);
    if(cote) {
      const effort=.5+.5*Math.sin(etat.t*17);
      return {pli:5+4*effort,rotation:cote*(.09+.08*effort),pas:cote*8*effort,
        mains:[-4,cote*(5+7*effort),0]};
    }
    if(r.porteur===s.id)return porter(s,etat,now,dos);
  }
}
