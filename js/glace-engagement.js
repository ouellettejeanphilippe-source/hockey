import { MEJ } from './physique.js';

// La bande verte correspond exactement au maximum du bonus. Le curseur
// traverse son milieu à la chute et s'immobilise à l'appui du joueur.
export function jauge(cx, point, largeur, hauteur, reste, appui, consigne, haut) {
  const court=hauteur<430;
  const longueur=Math.min(largeur-48,Math.max(170,Math.min(292,largeur*.56,hauteur*.52)));
  const x=Math.round(Math.max(24,Math.min(largeur-longueur-24,point.x-longueur/2)));
  const ecart=Math.max(70,Math.min(148,hauteur*.14));
  const minimum=haut+(court ? 31 : 38);
  const y=Math.round(Math.min(hauteur-38,point.y-minimum<58 ? point.y+ecart : Math.max(minimum,point.y-ecart)));
  const position=t=>Math.round(x+longueur*Math.max(0,Math.min(1,(MEJ.chute+t)/(MEJ.chute+MEJ.tard))));
  const t=appui?.t ?? -reste, bon=Math.abs(t)<=MEJ.plateau;
  const texte=appui ? (bon ? 'PILE À TEMPS' : t<0 ? 'TROP TÔT' : 'TROP TARD') :
    bon ? 'MAINTENANT !' : t>0 ? 'TROP TARD' : consigne;
  cx.save();
  const rect=(a,b,w,h,c)=>{cx.fillStyle=c; cx.fillRect(a,b,w,h);};
  rect(x-11,y-(court ? 29 : 32),longueur+22,court ? 44 : 51,'#101c31');
  rect(x,y-5,longueur,10,'#63758c');
  const gauche=position(-MEJ.plateau),droite=position(MEJ.plateau);
  rect(gauche,y-9,droite-gauche,18,'#48ec98');
  rect(position(0)-1,y-9,2,18,'#125039');
  const curseur=position(t);
  rect(curseur-4,y-11,8,22,'#091225');
  rect(curseur-2,y-10,4,20,'#fff');
  cx.fillStyle=bon ? '#69ffb2' : '#ffffff';
  cx.textAlign='center'; cx.textBaseline='middle';
  cx.font=`800 ${longueur>250 ? 15 : 13}px Manrope, sans-serif`;
  cx.fillText(texte,x+longueur/2,y-(court ? 18 : 20),longueur);
  cx.restore();
  return {x,y,curseur,gauche,droite,reste,texte,x0:x-11,x1:x+longueur+11,y0:y-(court ? 29 : 32),y1:y+(court ? 15 : 19)};
}
