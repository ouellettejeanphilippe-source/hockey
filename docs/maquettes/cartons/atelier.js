// Cartons 5:7. Chaque tracé intérieur est un trou dans le papier.
const epoques = [
 ['Gravure','PlayfairDisplay-700','f4e6c6 35251e 862e23 ac8545','efe4cc 173f39 83422c c0a16b','e8d6ae 282939 624338 bf9450'],
 ['Gradins','AbrilFatface-400','f6e7c2 132d3a a43829 d6a842','f4ddbd 422130 11615c e09d49','ffebca 1b3048 973422 80aca9'],
 ['Programme','Graduate-400','f3ebd1 163552 9c262a d6b66c','eee4c8 223d37 892124 d78d45','ede2cb 3c2825 28506d b33a25'],
 ['Gomme','AlfaSlabOne-400','fff0ca 182e57 cb2d27 fdb931','fff5db 123b46 b72b42 5cc5be','fff1c9 2b2e40 1557a1 e54b31'],
 ['Téléviseur','Righteous-400','fff3d9 122f49 d62e22 41b9b8','fff4d6 123a38 12615d f69122','fff6d9 292249 265896 fcc134'],
 ['Festival','Ultra-400','fff0cc 362435 a93219 ffab1a','fff2cc 192d49 165884 ec5935','fff0cd 491d38 823251 e58423'],
 ['Patinoire','Anton-400','fff9e8 122254 b71b2d 27a3dc','fffaf1 132c41 006855 ffa914','fff8e6 2d1951 244cb1 ff5241'],
 ['Contre-attaque','Kanit-900i','ffffff 161531 6634a4 00dfc4','fffafb 141c42 b51661 ffbd21','fefffb 11263f 006079 ff4c63'],
 ['Métal poli','RussoOne-400','f3f6ff 0e2038 92314a c5d3dd','faffff 111c2c 1d548a d1a369','faffff 141b24 006858 9dc1ce'],
 ['Signature','BarlowCondensed-800','ffffff 0e1d2a 942034 d8b371','faffff 142339 164680 7ab5d5','fffdf8 192830 116059 cdae76'],
 ['Réfraction','Exo2-800i','ffffff 0d1232 542baf 65f9df','f8fcff 081d2e 005876 b9ff41','fffaff 201531 a80a51 ff9151']
]
const formes = [
// Nom, découpe, disposition du lettrage.
 ['Médaillon','M250 51a201 246 0 1 1-.01 0Z',0],
 ['Galerie','M44 526V200C44 10 456 10 456 200V526Z',1],
 ['Billet','M58 84H442Q442 116 476 116V518Q442 518 442 550H58Q58 518 24 518V116Q58 116 58 84Z',2],
 ['Triptyque','M36 542V98H92V62H149V32H351V62H408V98H464V542Z',3],
 ['Écusson','M33 42H467V389Q467 481 250 553Q33 481 33 389Z',4],
 ['Album','M49 53H451V504H49Z',5],
 ['Panorama','M17 143H483V580H17Z',6],
 ['Pignon','M30 117L250 35 470 117V517H30Z',7],
 ['Liseré','M76 26H474V581H76Z',8],
 ['Banderole','M22 45H478V483L22 565Z',9],
 ['Lucarne','M18 240Q18 83 175 83H325Q482 83 482 240V532H18Z',2],
 ['Cimier','M40 37H460V508H331L250 548 169 508H40Z',4],
 ['Cabine','M98 45H402Q478 45 478 121V452Q478 528 402 528H98Q22 528 22 452V121Q22 45 98 45Z',1],
 ['Manchette','M21 119H479V521L250 574 21 521Z',6],
 ['Éventail','M28 526V68L150 38 250 71 350 38 472 68V526Z',7],
 ['Pleine page','M4 4H496V591H283L304 541H4Z',10],
 ['Marquise','M55 23H445L478 56V490H22V56Z',5],
 ['Guichet','M20 87H480V547H20Z',2],
 ['Rempart','M24 26H389L473 110V473L406 540H24Z',3],
 ['Piste','M19 30H429V582H19Z',11],
 ['Flanc','M101 15H485V556H15V101Z',0],
 ['Élan','M11 11H489V555L11 480Z',12],
 ['Bâton','M71 26H476V511H192L146 553H71Z',8],
 ['Prolongation','M15 91L485 14V502L15 577Z',9],
 ['Vague','M12 12H488V478C308 624 161 441 12 546Z',4],
 ['Patinoire','M125 127H375Q477 127 477 229V470Q477 572 375 572H125Q23 572 23 470V229Q23 127 125 127Z',6],
 ['Pointe','M15 16H485V480L280 542H182L15 480Z',10],
 ['Traverse','M23 24H477V469L404 524H23Z',1],
 ['Virage','M24 22H476V374Q476 539 311 539H24Z',3],
 ['Dernière minute','M0 0H500V551H394L353 592H280L311 541H0Z',10]
]
function carton(d,i,nom='NOM DU JOUEUR',club='MONTRÉAL',poste='C',saison=''){
 const [titre,font,...gammes]=epoques[d], [modele,trou,type]=formes[i]
 const [p,n,a,o]=gammes[(i+Math.floor(i/3)+d)%3].split(' ').map(c=>'#'+c)
 const an=1920+d*10, id=an+'-'+String(i+1).padStart(2,'0')
 const ref=x=>'url(#'+x+id+')', or=d>=8?ref('foil'):o
 const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
 const path=(s,c,l='none',w=1)=>`<path d="${s}" fill="${c}" stroke="${l}" stroke-width="${w}"/>`
 const trait=(s,c,w=2)=>path(s,'none',c,w)
 const rond=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const rep=(k,f)=>Array.from({length:k},(_,j)=>f(j)).join('')
 const g=(t,s)=>`<g transform="${t}">${s}</g>`
 const etoile=(x,y,r,c)=>g(`translate(${x} ${y}) scale(${r/10})`,path('M0-10L2.6-3 10-3 4 1 6 9 0 4-6 9-4 1-10-3-2.6-3Z',c))
 const fonce=d>=7&&i%3!==1||i%6===4, papier=fonce?n:p, encre=fonce?p:n
 const filet=fonce?o:a, e=d<3?15:d<7?10:5
 const cadre='M0 0H500V700H0Z'+trou
 const bord=(x,c,w)=>trait(`M${x} ${x}H${500-x}V${700-x}H${x}Z`,c,w)
 let style=[
  bord(9,encre,2)+bord(15,encre,1)+rep(4,j=>g('translate('+(j%2?500:0)+' '+(j>1?700:0)+') scale('+(j%2?-1:1)+' '+(j>1?-1:1)+')',trait('M25 95Q20 23 94 25M23 63Q51 27 76 24',filet,2)+path('M22 22Q42 23 41 41Q20 42 22 22Z',filet)+rond(49,23,4,filet))),
  bord(8,encre,5)+bord(15,o,3)+rep(2,j=>g(j?'translate(500 0) scale(-1 1)':'',rep(5,k=>path(`M${22+k*9} 200v-${148+k*6}h6V200Z`,k%2?o:filet)))),
  bord(11,encre,3)+rep(15,j=>etoile(26+j*32,26,9,filet))+rep(2,j=>rect(j?482:12,80,6,425,filet)),
  rep(2,j=>g(j?'translate(500 0) scale(-1 1)':'',path('M0 0H210L0 162Z',a)+path('M0 10H146L0 120Z',o)+etoile(30,35,20,p)))+bord(7,p,5),
  rect(0,0,500,49,a)+rect(0,50,500,12,o)+rep(2,j=>rect(j?472:10,67,18,485,filet,9)),
  rep(4,j=>trait(`M${10+j*12} 630V130Q${10+j*12} ${9+j*12} 155 ${9+j*12}H500`,[n,a,o,p][j],12)),
  rep(3,j=>path(`M0 ${135+j*36}L190 ${j*36}H272L0 ${195+j*36}Z`,[a,o,n][j]))+bord(8,encre,4),
  rep(17,j=>path(`M${-330+j*55} 550l340-550h${j%3?4:23}l-312 550Z`,j%2?a:o))+path('M500 0L205 0 500 93Z',n),
  bord(12,or,21)+bord(22,encre,2)+path('M0 0H330L0 196ZM500 575L325 529 500 352Z',or),
  bord(7,or,3)+rep(6,j=>trait(`M${12+j*5} 476V${10+j*5}H480`,j%2?o:encre,1.5)),
  rep(7,j=>path(`M${j*72} 0l-170 570h${15+j*7}L${j*72+69} 0Z`,j%2?or:a))+bord(5,o,3)
 ][d]
 const decoupe=`<path fill-rule="evenodd" d="${cadre}" fill="${papier}"/>`
 const base=`<defs><clipPath id="zone${id}"><path clip-rule="evenodd" d="${cadre}"/></clipPath><linearGradient id="foil${id}" x2="100%" y2="35%"><stop stop-color="${o}"/><stop offset=".24" stop-color="#fff"/><stop offset=".39" stop-color="${o}"/><stop offset=".58" stop-color="${d===10?'#e1aaff':'#989da9'}"/><stop offset=".86" stop-color="#fff"/><stop offset="1" stop-color="${o}"/></linearGradient></defs>`+decoupe
 let deco=style+rect(0,540,500,160,papier)+trait(trou,encre,e*2)+trait(trou,d>=8?or:p,e*1.4)+trait(trou,filet,e*.63)
 let mots=''
 const txt=(cle,val,x,y,h,w,c,angle=0,police=font)=>{
  const s=String(val).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  mots+=g(`translate(${x} ${y}) rotate(${angle})`,`<text data-champ="${cle}" font-family="${police}, ${d<4?'Georgia,serif':'Arial,sans-serif'}" font-size="${h}" text-anchor="middle" fill="${c}" textLength="${w}" lengthAdjust="spacingAndGlyphs">${s}</text>`)
 }
 const nommer=(x,y,h,w,c,r)=>txt('nom',nom,x,y,h,w,c,r)
 const ville=(x,y,h,w,c,r)=>txt('club',club,x,y,h,w,c,r,d<3?'Georgia':'BarlowCondensed-700')
 const date=(x,y,c,r)=>txt('saison',saison||an+'–'+String(an+1).slice(-2),x,y,21,86,c,r,'Arial')
 const insigne=(x,y,r)=>{
  deco+=g(`translate(${x} ${y}) scale(${r/40})`,[rond(0,0,40,n)+rond(0,0,36,p)+rond(0,0,32,a),path('M-37-36H37V11L0 43-37 11Z',a,p,4),path('M0-43L43 0 0 43-43 0Z',n,o,5)][(i+d)%3])
  txt('poste',poste,x,y+r*.29,r*.86,r*.63,p)
 }
 const lignes=(y,c)=>rep(2,j=>trait('M30 '+(y+j*6)+'H470',c,j?1:3))
 const bas=()=>{ville(205,668,29,206,encre);date(408,666,encre);insigne(55,657,28)}
 const entete=()=>{deco+=rect(0,0,500,73,n)+rect(0,73,500,8,or);ville(219,53,46,264,p);date(424,45,p);insigne(43,37,28)}
 switch(type){
 case 0:
  deco+=lignes(561,filet)+lignes(628,filet)
  nommer(250,615,50,406,encre);bas();break
 case 1:
  deco+=path('M0 564H500L471 602 500 634H0L29 602Z',a)+rect(34,541,432,78,n)+rect(34,542,432,5,or)
  nommer(250,600,53,386,p);bas();break
 case 2:
  entete();deco+=rect(0,553,500,147,a)+rect(0,560,500,5,or)+lignes(646,p)
  nommer(250,629,58,445,p);rep(5,j=>{deco+=etoile(190+j*30,673,10,p)});break
 case 3:
  deco+=rect(0,550,500,150,n)+rect(0,550,99,150,a)+rect(99,550,7,150,or)
  insigne(49,618,35);nommer(300,620,57,345,p);ville(234,670,32,216,p);date(422,667,p);break
 case 4:
  deco+=path('M0 483L250 563 500 483V700H0Z',n)+trait(trou,or,11)+rect(0,643,500,57,a)
  nommer(250,623,49,405,p);ville(215,683,32,229,p);date(415,678,p);insigne(49,658,29);break
 case 5:
  deco+=lignes(522,encre)+rect(0,626,500,74,n)+rect(0,626,500,7,or)
  nommer(250,600,66,409,encre);ville(202,679,42,261,p);date(418,673,p);insigne(45,654,32);break
 case 6:
  deco+=rect(0,0,500,116,a)+rect(0,104,500,12,or)+rect(0,581,500,119,n)
  ville(250,82,76,415,p);nommer(210,645,50,355,p);insigne(446,635,41);date(213,679,p);break
 case 7:
  deco+=rect(0,532,500,168,n)+rect(0,532,500,43,a)+rect(0,576,500,4,or)
  ville(202,565,34,228,p);date(421,562,p);insigne(40,552,30);nommer(250,661,68,431,p);break
 case 8:case 11:{
  const gauche=type===8, x=gauche?0:431
  deco+=rect(x,0,69,700,n)+rect(gauche?61:431,0,8,700,or)+rect(0,594,500,106,a)
  ville(gauche?48:451,314,48,382,p,gauche?-90:90)
  insigne(gauche?39:461,553,31);nommer(250,655,51,432,p);date(250,687,p);break}
 case 9:
  deco+=path('M0 576L500 487V700H0Z',n)+trait('M0 576L500 487',or,9)+path('M0 672L500 583V700H0Z',a)
  nommer(259,589,54,384,p,-10);ville(273,670,31,188,p,-10);date(436,643,p,-10);insigne(62,656,32);break
 case 10:
  deco+=rect(0,592,500,108,n)+rect(0,592,500,6,or)+path('M0 546H284L256 592H0Z',a)
  ville(133,581,36,207,p);nommer(191,666,59,339,p);date(427,685,p);insigne(425,629,30);break
 case 12:
  deco+=path('M0 481L500 559V700H0Z',a)+path('M0 578L500 656V700H0Z',n)+trait('M0 484L500 562',or,8)
  nommer(238,586,55,389,p,9);ville(130,656,35,191,p,9);date(303,682,p,9);insigne(453,655,32);break
 }
 // La découpe reste la même jusque sous les ornements.
 // Le bas du carton garde un détail de la série, y compris sur une pleine page.
 const tranche=[
  trait('M12 683v7h476v-7M16 686h468',encre,1.5),
  rep(3,j=>rect(5+j*6,695-j*3,490-j*12,2,o)),
  rep(25,j=>etoile(10+20*j,694,4,o)),
  rect(0,693,500,7,o)+rep(24,j=>rond(10+21*j,696,2,n)),
  rect(0,692,500,8,o)+rect(225,692,50,8,a),
  rect(0,689,500,11,o)+rect(0,695,500,5,a),
  rep(2,j=>g(j?'translate(500 0) scale(-1 1)':'',rep(4,k=>path('M'+k*17+' 700l12-10h12l-12 10Z',o)))),
  rep(19,j=>path('M'+j*28+' 700l18-9h9l-9 9Z',j%2?o:a)),
  rect(0,691,500,9,or)+rep(2,j=>rond(10+480*j,695,3,n)),
  rect(23,693,454,2,or)+path('M231 692l19 7 19-7Z',o),
  path('M0 683L118 700H0ZM500 683L382 700H500Z',or)+rect(0,698,500,2,o)
 ][d]
 deco+=tranche
 return {id,titre,modele,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="700" viewBox="0 0 500 700" role="img" aria-label="${id} · ${titre} · ${modele}"><title>${id} · ${titre} · ${modele}</title>${base}<g clip-path="${ref('zone')}">${deco}<g id="texte${id}">${mots}</g></g></svg>`}
}
