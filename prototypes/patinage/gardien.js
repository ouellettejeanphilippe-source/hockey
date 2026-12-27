import { filetIllustre } from '../../js/glace-illustree.js';
import { GARDIEN } from '../../js/physique.js';

// Même grossissement du masque aux patins, y compris pendant la descente.
// Au sol, rentrer le bout des deux jambières sur leur partie plate : le
// gardien doit rester dans la largeur qu'il peut réellement défendre.
export function gardienNouveau(cx, s, pose, options) {
  const { p, k, dir, penche } = options;
  const dos=dir===6, profil=dir===0 || dir===4;
  const plat=/^(papillon2?$|remonte1$|glissade|couvre)/.test(pose) && !profil;
  const taille=k*1.12;
  const point=taille*2*GARDIEN.demi/69;
  const position={x:p.x,y:p.y-(dos ? 0 : profil ? .10 : .16)*k};
  const o={...options,p:position,k:taille,penche:penche && {...penche,tasse:0}};
  if (!plat) return filetIllustre(cx,s,pose,o);
  // Un seul dessin, découpé dans les coordonnées du gardien avant inclinaison.
  const rot=penche?.rot || 0;
  cx.save();
  cx.translate(position.x,position.y);
  cx.rotate(rot);
  const centre={...o,p:{x:0,y:0},penche:{...o.penche,rot:0}};
  const genou=dos ? -9 : -4.5;
  for (const cote of [-1,0,1]) {
    cx.save();
    cx.beginPath();
    if (!cote) cx.rect(-48*point,-60*point,96*point,(60+genou)*point);
    cx.rect((cote*50-25)*point,genou*point,50*point,60*point);
    cx.clip();
    cx.translate(-cote*4*point,0);
    filetIllustre(cx,s,pose,centre);
    cx.restore();
  }
  cx.restore();
}
