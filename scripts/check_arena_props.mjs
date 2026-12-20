/* Les accessoires ne deviennent pas des corps : pixels, ancrage et déplacement visuel. */
import { ANCRE_ARBITRE, ATLAS_ARBITRE, PALETTE_ARBITRE, filetIndexe, IMPACTS, FLOCON, VOYANTS, placerArbitre, occupantsDeBanc } from '../js/arena-props.js';
import { L, W, COIN, FILET } from '../js/physique.js';
import { exiger, verdict } from './verdict.mjs';
const n=14,cos=Math.cos(.45),sin=Math.sin(.45);
exiger('arbitre : neuf poses, ancre et palette fixes', ATLAS_ARBITRE.length===9 && ANCRE_ARBITRE.join(',')==='24,52' && ATLAS_ARBITRE.every(s=>s.length===56&&s.every(r=>r.length===48&&[...r].every(c=>c==='.'||/^#[\da-f]{6}$/i.test(PALETTE_ARBITRE[c]||'')))));
exiger('arbitre : neuf silhouettes réellement distinctes', new Set(ATLAS_ARBITRE.map(s=>s.join(''))).size===9 && ATLAS_ARBITRE.every(s=>s.join('').replaceAll('.','').length>300));
for(const sg of [1,-1]){
 const f=filetIndexe(FILET,sg,n,(dx,dy,z)=>[dy,dx*cos+z*sin]), [ax,ay]=f.ancre;
 const w=Math.round(FILET.large/2*n);
 exiger('filet '+sg+' : les deux poteaux reposent sur la ligne', f.poteaux[0].join(',')===(-w+',0') && f.poteaux[1].join(',')===(w+',0') && f.rangs[ay][ax-w]==='r' && f.rangs[ay][ax+w]==='r');
 exiger('filet '+sg+' : mailles, cadre et transparence', ['.','m','w','r','d'].every(k=>f.rangs.join('').includes(k)));
 exiger('filet '+sg+' : barre à la hauteur du moteur', f.rangs[ay-Math.round(FILET.haut*sin*n)][ax]==='r');
}
exiger('effets : trois impacts et deux voyants distincts', IMPACTS.length===3&&IMPACTS.every(s=>s.length===9&&s.every(r=>r.length===9))&&new Set(IMPACTS.map(s=>s.join(''))).size===3&&VOYANTS.length===2&&VOYANTS.every(s=>s.length===7&&s.every(r=>r.length===7))&&FLOCON.length===3);
const rondelle={x:0,y:0}, corps=[{x:0,y:W/2-3},{x:6,y:W/2-5}];
const copie=JSON.stringify({rondelle,corps}), limites={L,W,COIN};
let a=placerArbitre(null,rondelle,corps,limites,0), dedans=true, vitesse=true;
for(let i=0;i<1200;i++){
 const p={x:(L/2-1)*Math.sin(i/80),y:(W/2-1)*Math.cos(i/71)};
 const b=placerArbitre(a,p,corps,limites,1/60);
 const u=Math.abs(b.x)-(L/2-COIN),v=Math.abs(b.y)-(W/2-COIN);
 dedans&&=Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)-COIN<=-1+1e-8;
 vitesse&&=Math.hypot(b.x-a.x,b.y-a.y)<=6/60+1e-8;
 a=b;
}
exiger('arbitre : patine dans la glace arrondie sans téléportation', dedans&&vitesse);
exiger('arbitre : aucun changement dans la rondelle et les corps', JSON.stringify({rondelle,corps})===copie);
const joueurs=[{equipe:'A',surGlace:true},{equipe:'A',surGlace:false},{equipe:'A',surGlace:false,boxe:true},{equipe:'B',surGlace:false}];
const avant=JSON.stringify(joueurs), bancs=occupantsDeBanc(joueurs);
exiger('bancs : le vrai nombre de réservistes et de punis, sans modification', bancs.A.banc===1&&bancs.A.cachot===1&&bancs.B.banc===1&&bancs.B.cachot===0&&JSON.stringify(joueurs)===avant);
verdict('Sur glace — filets, arbitre et effets indexés');
