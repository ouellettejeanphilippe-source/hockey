// Sur glace, dessin Nouveau. Les décisions appartiennent à physique.js :
// on lit son résultat et on garde seulement le temps du geste à l'écran.
import { L, W, COIN, PASSE, lame, TAMPON, HARPON } from './physique.js';

export function noterAction(etat,s,v,now) {
  const noter=(q,nom,duree)=>{
    if(q)(q.anim ||= {}).actionNeuve={nom,debut:now,duree};
  };
  const autre=()=>etat.patineurs.find(q=>q.id===v.sur);
  switch(v.type) {
    case 'tir': noter(s,v.uneTemps?'receptionTir':v.snap?'sec':'tir',320);break;
    case 'deviation': noter(s,v.voulue?'redirige':'ricochet',210);break;
    case 'bloc': noter(s,'bloc',260);break;
    case 'botte': noter(s,v.ramene?'ramene':'pied',265);break;
    case 'leve':
      noter(s,'souleve',205);
      if(v.ok)noter(autre(),'perdBaton',240);
      break;
    case 'echec':
      if(!v.fort && v.poids>0)noter(autre(),'vacille',350);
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

// Les mains sont décrites dans le repère du patineur (avance, côté,
// rotation, hauteur). La reprise les reprojette dans sa propre caméra.
export function actionDuJeu(s,pose,etat,now) {
  if(s.auSol>0 || etat.arret || etat.mej || /^(boxe|coup|fete|leve|releve)/.test(pose))return;
  const a=s.anim?.actionNeuve;
  const t=a ? (now-a.debut)/a.duree : 1;
  const onde=Math.sin(Math.PI*t);
  if(t>=0 && t<1) {
    if(/^tir|^frappe/.test(pose)) {
      if(a.nom==='receptionTir')return {frappe:Math.sin(Math.PI*Math.sqrt(t)),pli:6*(1-t)};
      if(a.nom==='sec') {
        const coup=Math.sin(Math.PI*borne(t*1.8)**.65);
        return {mains:t<.56?[9*coup,0,.48*coup,5*coup]:null,pli:3*coup};
      }
      return;
    }
    if(!/^(charge|passe|feinte)/.test(pose))switch(a.nom) {
      case 'redirige': return {mains:[12*onde,9*(1-2*t),.22*onde,5*onde],pli:5*onde};
      case 'ricochet': return {mains:[-5*onde,3*onde,0],pli:2*onde};
      case 'bloc': return {pli:10*onde,rotation:-.13*onde,mains:[-8*onde,0,.2*onde]};
      case 'vacille': return {pli:7*onde,rotation:.19*Math.sin(2*Math.PI*t)*(1-t),pas:12*onde};
      case 'ramene': case 'pied': return {pas:(a.nom==='ramene'?-1:1)*15*onde,pli:4*onde};
      case 'souleve': return {mains:[10*onde,0,.38*onde,15*onde],auSol:true};
      case 'perdBaton': return {mains:[-4*onde,0,.52*onde,19*onde],rotation:-.12*onde};
    }
  }
  // LE BÂTON S'ÉTIRE (`TEND`, js/physique.js ; JP, 29 déc. 2026 : *on dirait que la puck se téléporte*) : la prise, le poke check et la garde. Les
  // mains font une part du chemin, la palette va jusqu'au point du moteur ; une main lâche quand c'est loin.
  if(s.tendu && !/^(tir|frappe|passe|charge)/.test(pose)) {
    const x=s.tendu.av*PAR_METRE,y=s.tendu.lat*PAR_METRE,d=Math.hypot(x,y),q=Math.min(1,22/d);
    return {mains:[x*q,y*q,0,0,x*(1-q),y*(1-q)],uneMain:borne((d-14)/20),pli:6*borne(d/40)};
  }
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
    if(d>1 && d<PASSE.tendue+1.6) {
      const q=borne((PASSE.tendue+1.6-d)/1.6);
      return {mains:[13*q,Math.max(-15,Math.min(15,cote*10))*q,0],uneMain:q,pli:6*q};
    }
  }
  if(/^(glisse|repos|patin|protege|virage|freinage)/.test(pose)) {
    const cote=lutte(s,etat);
    if(cote) {
      const effort=.5+.5*Math.sin(etat.t*17);
      return {pli:5+4*effort,rotation:cote*(.09+.08*effort),pas:cote*8*effort,
        mains:[-4,cote*(5+7*effort),0]};
    }
  }
}
