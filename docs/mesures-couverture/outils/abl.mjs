import fs from 'node:fs'; const [,,neuf,vieux,dest,mode]=process.argv; const L=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'); let t=L(neuf), v=L(vieux);
const fn=(s,d)=>{const i=s.indexOf(d), j=s.indexOf('\n}\n',i)+3; if(i<0) throw new Error(d); return [i,j];};
const swap=n=>{const [i,j]=fn(t,`function ${n}(`),[a,b]=fn(v,`function ${n}(`); t=t.slice(0,i)+v.slice(a,b)+t.slice(j);};
if(mode==='attaque-vieille'){ swap('souvrir'); swap('soutenir'); }
if(mode==='defense-vieille'){ const [i,j]=fn(v,'function couvrir('); const k=v.indexOf('const COUVRIR'), k2=v.indexOf('\n',k)+1; swap('defendre'); t+= '\n'+v.slice(k,k2)+v.slice(i,j); t=t.replace('pres: 1.6, approche','pres: 1.6, portee: 6, approche'); }
if(mode==='lecture-vieille'){ t=t.replace('if (lu && chasse) {','if (lu && (chasse || hyp(lu.x - s.x, lu.y - s.y) < 6)) {'); }
fs.writeFileSync(dest,t);
