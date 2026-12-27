// Reconstruire les poses complémentaires depuis les planches HD du projet.
import {readFileSync,writeFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';
const lire=nom=>readFileSync(new URL(`../glace-illustree/${nom}.js`,import.meta.url),'utf8');
const dessins=runInNewContext(`${lire('dessins')}\n${lire('suite')}\nDESSINS`);
const poses=[];
// Les bagarreurs viennent de la célébration : effacer le bâton
// pixel par pixel, sans toucher aux gants ni au corps. x et y sont ceux
// de la case de 160 pixels.
const sansBaton={
  profil:['chute',13,(x,y)=>y<44 || y<46 && x<71],
  face:['chute',15,(x,y)=>y<45 || y===45 && x<60 || y>58 && y<74 && x<(y>63 ? 50 : 48)],
  dos:['chute',12,(x,y)=>y<45 && x>80 || y>56 && y<73 && x>(y===57 ? 115 : 114)]
};
const encre=c=>c==='.' ? 0 : parseInt(c,36);
for(const nom of ['filet','garde','chute']) {
  for(const [x,y,texte] of dessins[nom]) {
    const lignes=texte.trim().split('\n'), w=Math.max(...lignes.map(l=>l.length)),h=lignes.length;
    const pixels=Buffer.from([...lignes.map(l=>l.padEnd(w,'.')).join('')].map(encre));
    poses.push(Buffer.from([x,y,w,h]),pixels);
  }
}
for(const [planche,rang,baton] of Object.values(sansBaton)) {
  const [x0,y0,texte]=dessins[planche][rang], points=new Map();
  texte.trim().split('\n').forEach((ligne,j)=>[...ligne].forEach((c,i)=>{
    const t=encre(c),x=x0+i,y=y0+j;
    if(t && !baton(x,y)) points.set(y*160+x,t);
  }));
  // Le bout du manche encore pris dans le gant devient son contour.
  for(const [cle,t] of points)
    if(cle<47*160 && t>=20) points.set(cle,2);
  const xs=[...points.keys()].map(c=>c%160), ys=[...points.keys()].map(c=>Math.floor(c/160));
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,h=Math.max(...ys)-y+1;
  const pixels=Buffer.alloc(w*h);
  for(const [cle,t] of points) pixels[(Math.floor(cle/160)-y)*w+cle%160-x]=t;
  poses.push(Buffer.from([x,y,w,h]),pixels);
}
writeFileSync(new URL('./gestes.bin',import.meta.url),gzipSync(Buffer.concat(poses)));
