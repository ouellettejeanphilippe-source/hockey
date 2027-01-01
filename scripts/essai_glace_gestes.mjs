// Lire les pixels à taille de match. Une pose peut charger sans erreur
// tout en dessinant exactement la même chose qu'au repos.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const navigateur=await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
try {
  const page=await navigateur.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  await page.goto(process.argv[2] || 'http://localhost:8000');
  const bilan=await page.evaluate(async()=>{
    const {PLUS,DU_GARDIEN}=await import('./js/glace-gestes.js');
    const {ouvrirNouveau}=await import('./js/glace-nouveau.js');
    const {BATON,W}=await import('./js/physique.js');
    const {getTeamBand}=await import('./js/logos.js');
    const {teams}=await (await fetch('./data/index.json')).json();
    const r=await ouvrirNouveau();
    const club={code:'MTL',bg:'#af1e2d',seconde:'#192168'};
    const c=document.createElement('canvas');
    c.width=128;c.height=100;
    const g=c.getContext('2d',{willReadFrequently:true}),p={x:64,y:78};
    const groupes={patin:8,glisse:1,freinage:3,virageD:8,virageG:8,charge:3,frappe:3,tir:3,passe:3,
      recoit:2,harpon:1,protege:1,epaule:3,tombe:1,chute:1,releve:1,leve:1,fete:1,
      gglisse:1,papillon:3,mitaine:3,bloqueur:3};
    for(const [nom,v] of Object.entries(PLUS))groupes[nom]=v.temps.length;
    const mesures={},lisibles={},identiques=[],absents=[];
    let images=0,reprises=0;
    function pixels(){
      const a=new Uint32Array(g.getImageData(0,0,128,100).data.buffer);
      if(!a.some(v=>(v>>>24)>180))throw Error('Image vide');
      images++;return a;
    }
    function ecart(a,b){
      let n=0;
      for(let j=0;j<a.length;j++)if(a[j]!==b[j] && Math.abs((a[j]>>>24)-(b[j]>>>24))>50)n++;
      return n;
    }
    // Mesurer la couleur du tissu aussi : l'alpha seul ne verrait pas
    // deux versions du même chandail où seul le logo a changé.
    const derniere={AFM:1979,ARI:2023,ATL:2010,CGS:1975,CLE:1977,CLR:1981,HFD:1996,KCS:1975,MNS:1992,PHX:2013,QUE:1994,WIN:1995};
    for(const code of teams) {
      const saison=derniere[code] || 2025,{bg,stripe}=getTeamBand(code,saison);
      const paire=[false,true].map(clair=>({code,saison,bg,seconde:stripe,club:clair?bg:null}));
      for(const pose of ['dos','face','tir','gardien']) {
        const [local,visiteur]=paire.map(club=>{
          g.clearRect(0,0,128,100);
          if(pose==='gardien')r.gardien(g,p,28,club,31,'garde',2,false,1000,false);
          else {
            const dir=pose==='dos'?6:2;
            const s={p:{main:1,vMax:9},vx:0,vy:0,cap:dir*Math.PI/4,foulee:0,anim:{}};
            const k=r.choisir(s,pose==='tir'?'tir2':'repos',dir,false,1,false,1000);
            r.peindre(g,k,p,club,14,.5,.5,0,r.angle(k,dir,1,s));
          }
          return pixels();
        });
        let changes=0;
        for(let i=0;i<local.length;i++)if((local[i]>>>24)>180 && (visiteur[i]>>>24)>180 &&
          Math.abs((local[i]&255)-(visiteur[i]&255))+Math.abs((local[i]>>8&255)-(visiteur[i]>>8&255))+
          Math.abs((local[i]>>16&255)-(visiteur[i]>>16&255))>150)changes++;
        if(changes<30)throw Error(`${code} ${pose} : seulement ${changes} pixels distinguent les tenues`);
      }
    }
    for(const main of [-1,1])for(let dir=0;dir<8;dir++) {
      function officiel(signal,vitesse,now) {
        g.clearRect(0,0,128,100);
        r.officiel(g,p,28,main<0?'juge':'arbitre',dir,signal,main<0,vitesse,now);
        return pixels();
      }
      if(!ecart(officiel(7,0,0),officiel(8,0,0)))throw Error('Signaux identiques');
      if(!ecart(officiel(0,5,100),officiel(0,5,320)))throw Error('Officiel figé');
      const cap=dir*Math.PI/4;
      const joueur=()=>({id:'A:1',p:{main,vMax:9},cap,vx:0,vy:0,foulee:0,anim:{tir:1000},lat:0});
      // Comparer les gestes de situation avec leur pose de base au même
      // instant. Un joueur tronqué à la taille perd ses deux appuis.
      function situation(nom) {
        g.clearRect(0,0,128,100);
        if(nom==='masque' || nom==='garde')r.gardien(g,p,28,club,31,'garde',dir,main===1,1100,false,nom==='masque');
        else if(nom==='plonge' || nom==='chute')r.auSol(g,p,28,club,14,'chute',dir,50,1100,false,1,nom==='plonge'?1:0);
        else {
          const s={...joueur(),x:0,y:0,rayon:.5,equipe:'A',surGlace:true};
          const o={...s,id:'B:1',equipe:'B',x:1,anim:{}};
          const e={patineurs:[s,o],t:1,rondelle:{x:10,y:0}};
          if(nom==='bande'){s.y=o.y=W/2-.95;e.rondelle={x:.5,y:s.y};}
          if(nom==='petit')s.petit=.12;
          if(nom==='allonge' || nom==='arme') {
            const d=nom==='arme'?5:3;
            e.rondelle={x:d*Math.cos(cap),y:d*Math.sin(cap),passeVers:s.id};
            s.tenaitTir=nom==='arme';
          }
          const pose=({sec:'tir2',poignet:'tir2',petit:'harpon',harpon:'harpon',allonge:'recoit1',arme:'recoit1',
            recoit:'recoit1',recul:'patin1',avant:'patin1',croise:'virageD1',pivot:'glisse',epaule:'epaule2',freinage:'freinage2',souffle:'souffle1',decu:'decu1',etire:'etire2',ajuste:'ajuste1',mej:'mej1',bras:'glisse',balaie:'glisse',
            marqueur1:'fete',marqueur2:'fete',marqueur3:'fete',ami:'feteCourse1'})[nom] || 'repos';
          if(/^(marqueur|ami)/.test(nom)){const fete={eq:'A',qui:nom==='ami'?'A:2':s.id};e.arret={fete};Object.assign(s.anim,{feteVue:fete,fetes:+nom.at(-1)||0});}
          if(nom==='bras'){e.equipes={A:{attaque:1}};s.x=12;s.numero=3800/613;s.anim.bras=400;o.equipe='A';o.x=24;e.rondelle.porteur=o.id;}   // sa fenêtre commence à 400 ms, pour 1,2 s
          if(nom==='balaie'){o.x=4*Math.cos(cap);o.y=4*Math.sin(cap);e.rondelle.porteur=o.id;}
          const v={type:nom,snap:nom==='sec',voulue:true,ramene:true,ok:true,poids:120,sur:o.id};
          if(v.snap)v.type='tir';
          if(nom==='proteste')v.type='punition';
          if(nom==='echec')v.sur=s.id;
          r.noterAction(e,nom==='echec'?o:s,v,1000);
          let a,k;
          for(let j=0;j<=15;j++) {
            const d=nom==='pivot' ? (dir+8-(15-j)/8)%8 : dir;
            s.foulee=j/20;s.pousse=pose.startsWith('patin') || nom==='croise'?1:0;
            const vitesse=s.pousse*(nom==='recul'?-5:5);
            s.vx=vitesse*Math.cos(cap);s.vy=vitesse*Math.sin(cap);
            k=r.choisir(s,pose,d,false,.8+j*.02,false,800+j*20,false,e);
            a=r.angle(k,d,main,s);
          }
          if(['recul','croise','pivot','botte','echec','bande'].includes(nom) && !a.jambes && !a.squelette)throw Error(`Appui absent : ${nom}`);
          r.peindre(g,k,p,club,14,.5,.5,0,a);
        }
        const im=pixels();
        if(!['plonge','chute','garde','masque'].includes(nom) && !im.subarray(68*128).some(v=>(v>>>24)>190))throw Error(`Patins absents : ${nom}`);
        return im;
      }
      for(const [nom,base] of Object.entries({sec:'poignet',arme:'recoit',allonge:'recoit',petit:'harpon',deviation:'repos',
        bloc:'repos',recul:'avant',croise:'avant',pivot:'repos',botte:'repos',leve:'repos',echec:'repos',bande:'repos',plonge:'chute',masque:'garde'})) {
        if(!ecart(situation(nom),situation(base)))identiques.push([nom,base,dir,main]);
      }
      // Un geste du corps se reconnaît de tous les côtés (JP, 1er janv. 2027 : *plus réalistes et lisibles*) : sa silhouette s'écarte du repos.
      for(const nom of ['epaule','freinage','echec','souffle','decu','proteste','etire','ajuste','mej','marqueur1','marqueur2','marqueur3','ami','bras','balaie']) {
        const n=ecart(situation(nom),situation('repos'));
        lisibles[nom]=Math.min(lisibles[nom] ?? 1e9,n);
      }
      function rendre(nom,k,s,goal) {
        const pose=nom+(/^(glisse|protege|harpon|repos|chute|releve|fete|garde|gglisse)$/.test(nom)?'':k);
        const now=nom==='frappe' ? [0,1000,1060,1163][k] : 1000+k*80;
        g.clearRect(0,0,128,100);
        if(goal)r.gardien(g,p,28,club,31,pose,dir,main===1,now,false);
        else if(/^(tombe|chute|releve|fete)/.test(nom))r.auSol(g,p,28,club,14,pose,dir,100,now,false);
        else if(/^(boxe|coup)/.test(nom))r.combat(g,p,28,club,14,pose,dir,now,false);
        else {
          s.charge=nom==='charge' ? k/3*BATON.charge : 0;
          const roule=/^(patin|virage|glisse|freinage)/.test(nom);
          s.vx=roule?6*Math.cos(cap):0;s.vy=roule?6*Math.sin(cap):0;
          s.foulee=k/9;s.virage=nom==='virageD'?3:nom==='virageG'?-3:0;
          const porte=/^(charge|feinte|protege|recoit)/.test(nom);
          const index=r.choisir(s,pose,dir,porte,now/1000,false,now);
          const a=r.angle(index,dir,main,s,nom==='leve'?8:nom==='decu'?6:0);
          r.peindre(g,index,p,club,14,.5,.5,s.virage,a);
          const direct=pixels();
          const copie={dessinNeuf:index,dirNeuve:a.dir,regardNeuf:a.regard*(a.miroir?-1:1),balancier:a.frappe,mainsNeuves:a.mains,corpsNeuf:a.corps,plongeeNeuve:a.plongee,pliNeuf:a.baisse,
            jambesNeuves:a.jambes,uneMainNeuve:a.uneMain,lameAuSol:a.auSol,
            leveNeuf:a.leve,pencheNeuf:a.penche,transfertNeuf:a.transfert,assiseNeuve:a.assise,lameNeuve:a.retard};
          const revu=r.angle(index,dir,main,copie);
          g.clearRect(0,0,128,100);
          r.peindre(g,index,p,club,14,.5,.5,s.virage,revu);
          const delta=ecart(direct,pixels());
          // En direct le lissage entre deux appuis passe par un canevas
          // intermédiaire. Comparer aussi la géométrie avant filtrage.
          const ecarts=Object.keys(a).filter(k=>typeof a[k]==='number' && !(Math.abs(a[k]-revu[k])<1e-6));
          if(ecarts.length || delta>(a.baisse || a.tir ? 4 : 32))throw Error(`Reprise différente : ${pose}, ${dir}, ${main}, ${delta} pixels, ${ecarts.join(',')}`);
          reprises++;
          return direct;
        }
        return pixels();
      }
      for(const [nom,n] of Object.entries(groupes)) {
        const goal=DU_GARDIEN.test(nom)||/^(gglisse|papillon|mitaine|bloqueur)$/.test(nom);
        if(goal && dir%2)continue;
        const s=joueur(),ref=rendre(goal?'garde':'repos',0,s,goal);
        const suite=[];
        for(let k=1;k<=n;k++)suite.push(rendre(nom,k,s,goal));
        const max=Math.max(...suite.map(a=>ecart(ref,a)));
        const variation=Math.max(...suite.map(a=>ecart(suite[0],a)));
        const q=mesures[nom]??={vues:0,fixes:0,faibles:0};
        q.vues++;
        if(max===0)absents.push([nom,dir,main]);
        if(max<25)q.faibles++;
        if(n>1 && !variation)q.fixes++;
        const oppose={tirRevers:'tir',passeRevers:'passe',pique:'joue',bouscule:'encaisse',tape:'attend',
          passe:'tir',feinteD:'feinteG',virageD:'virageG',coupD:'coupG',bloqueur:'mitaine'}[nom];
        if(oppose) {
          const autre=joueur();rendre(goal?'garde':'repos',0,autre,goal);
          const ecarts=suite.slice(0,groupes[oppose]).map((a,j)=>ecart(a,rendre(oppose,j+1,autre,goal)));
          if(!Math.max(...ecarts))identiques.push([nom,oppose,dir,main]);
        }
      }
    }
    return {images,reprises,mesures,absents,identiques,lisibles};
  });
  console.log(bilan.images,'rendus,',Object.keys(bilan.mesures).length,'gestes,',bilan.reprises,'comparaisons avec la reprise');
  console.table(Object.fromEntries(Object.entries(bilan.mesures).filter(([,q])=>q.fixes||q.faibles)));
  for(const [k,v] of Object.entries({absents:bilan.absents,identiques:bilan.identiques}))
    console.log(k,v.length,[...new Set(v.map(q=>q[0]))]);
  console.log('gestes du corps, pixels qui changent contre le repos, au pire des huit directions',bilan.lisibles);
  assert.ok(Object.entries(bilan.lisibles).every(([nom,n])=>n>(/^(epaule|freinage|echec|souffle|decu)$/.test(nom) ? 450 : 250)),'un geste du corps se confond avec le repos');
  assert.equal(bilan.absents.length,0);
  assert.equal(bilan.identiques.length,0);
  assert.ok(Object.values(bilan.mesures).every(q=>!q.fixes),'un geste à plusieurs temps reste figé');
} finally {await navigateur.close();}
