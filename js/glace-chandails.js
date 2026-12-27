// Saison de début, coupe du chandail, puis couleurs qui diffèrent du bandeau du club.
// Les petits détails sont simplifiés à la taille d'un patineur (nhluniforms.com, par équipe).
const noir='#111117', or='#ffb81c', blanc='#f6f7fb', marine='#092453';
export const clubEnBlanc=locaux=>locaux==='A' ? 'B' : 'A';
const eres={
  TOR:[[1970,'manches'],[1992,'double'],[2007,'uni'],[2010,'double'],[2016,'double']],
  BOS:[[1970,'epaules',noir,or],[1995,'large',noir,or],[2007,'epaules',noir,or],[2023,'triple',noir,'#bc9a60'],[2024,'epaules',noir,or]],
  EDM:[[1979,'epaules'],[1996,'triple'],[2007,'flancs'],[2011,'epaules'],[2017,'large'],[2022,'epaules']],
  VAN:[[1970,'double'],[1978,'chevron',noir,'#ff591b','#ffcc19'],[1985,'vManches',noir,'#ff591b','#ffcc19'],[1989,'triple',noir,'#ed3024','#ffc827'],[1997,'large'],[2007,'double']],
  BUF:[[1970,'double'],[1996,'diagonale'],[2006,'flancs'],[2010,'double']],
  PIT:[[1970,'large'],[1979,'manches',noir,'#fcb514'],[1992,'diagonale',noir,'#fcb514'],[1997,'epaules',noir,'#fcb514'],[2002,'flancs',noir,'#cfc493'],[2016,'manches',noir,'#fcb514']],
  LAK:[[1970,'large'],[1988,'triple'],[1998,'epaules'],[2007,'flancs'],[2011,'simple']],
  FLA:[[1993,'epaules'],[2007,'flancs'],[2016,'ceinture','#c8102e',marine,'#b9975b']],
  ANA:[[1993,'diagonale'],[2006,'flancs'],[2014,'diagonale',noir,'#fc4c02','#b9975b'],[2024,'large','#fc4c02',noir,'#b9975b']],
  DAL:[[1993,'triple'],[1997,'etoile'],[2007,'uni'],[2013,'double']],
  CGY:[[1980,'triple'],[1994,'diagonale'],[1998,'large'],[2007,'flancs'],[2020,'triple']],
  STL:[[1970,'double'],[1984,'triple'],[1994,'diagonale'],[1998,'epaules'],[2007,'flancs'],[2014,'epaules']],
  NYI:[[1972,'triple'],[1995,'vague'],[1997,'large'],[2007,'flancs'],[2010,'triple']],
  WSH:[[1974,'etoiles'],[1995,'diagonale'],[2000,'large',noir,'#005b99','#b08d57'],[2007,'flancs','#c8102e','#041e42']],
  ATL:[[1999,'diagonale','#002d62','#b86125','#ffb81c'],[2006,'manches','#5c88aa','#002d62','#eaaa00']],
  CAR:[[1997,'frise'],[2013,'double'],[2017,'frise'],[2022,'large',noir,'#cc0000'],[2025,'frise','#cc0000',noir]],
  CBJ:[[2000,'epaules'],[2007,'flancs']],
  PHI:[[1967,'manches'],[2001,'manches',noir,'#f74902'],[2010,'manches','#f74902',noir]],
  WPG:[[2011,'manches','#041e42','#004c97','#a2aaad']],
  SEA:[[2021,'large','#001628','#99d9d9','#68a2b9']],
  UTA:[[2024,'double',noir,'#69b3e7']],
  QUE:[[1979,'lys','#00529b','#e31837']],
  CLR:[[1976,'triple','#00205b','#c8102e','#ffc72c']],
  KCS:[[1974,'triple','#0038a8','#c8102e','#ffc72c']],
  NYR:[[1967,'triple'],[1976,'epaules'],[1978,'triple']],
  WIN:[[1979,'epaules'],[1990,'triple']],
  NJD:[[1982,'epaules'],[2017,'uni']],
  OTT:[[1992,'large'],[1997,'vague','#c8102e',noir],[2007,'flancs','#c8102e',noir],[2020,'large']],
  COL:[[1995,'montagne'],[2007,'flancs'],[2017,'montagne']],
  MIN:[[2000,'double'],[2007,'large','#a6192e','#154734'],[2017,'ceinture','#154734','#eed9b8']],
  ARI:[[2014,'manches'],[2021,'frise']], PHX:[[1996,'frise'],[2003,'simple']],
  SJS:[[1991,'triple'],[1998,'manches'],[2007,'epaules'],[2013,'uni'],[2022,'triple']],
  TBL:[[1992,'epaules'],[2007,'flancs'],[2011,'simple']],
  VGK:[[2017,'large','#333f48','#b4975a','#c8102e'],[2022,'large','#b4975a','#333f48','#c8102e']],
  HFD:[[1979,'double'],[1992,'triple']], MNS:[[1967,'double'],[1981,'epaules'],[1991,'large']],
  NSH:[[1998,'flancs'],[2011,'large'],[2017,'simple']],
  MTL:[[1970,'ceinture','#c8102e','#192168']],
  CHI:[[1970,'triple','#cf0a2c',noir]],
  DET:[[1970,'simple','#ce1126',blanc]],
  AFM:[[1972,'double','#c8102e','#ffc72c']],
  CLE:[[1976,'large','#c8102e',noir]],
  CGS:[[1970,'double','#00843d','#ffc72c'],[1974,'double','#009ca6','#ffd100']]
};

export const motifs={auto:'Selon la saison',simple:'Une bande',double:'Deux bandes',triple:'Trois bandes',
  epaules:'Épaulettes',ceinture:'Bande centrale',flancs:'Flancs',diagonale:'Diagonale',chevron:'Chevron'};
export const cleTenue=c=>`${c.code}:${c.saison}:${c.club ? 'blanc' : 'couleur'}`;
// Les huit choix manuels restent disponibles. En auto, le nom du choix
// le plus proche sert de libellé et le dessin garde la coupe historique.
const familles={uni:'simple',lys:'simple',frise:'triple',large:'triple',etoiles:'triple',
  manches:'epaules',vManches:'chevron',montagne:'chevron',etoile:'chevron',vague:'diagonale'};
function coupeDuClub(code,clair,historique) {
  if (code==='MTL') return clair ? 'triple' : 'ceinture';
  if (code==='DET') return clair ? 'epaules' : 'simple';
  return familles[historique] || historique;
}
export function chandail(club) {
  const code=club.code, an=parseInt(club.saison,10) || 9999, clair=!!club.club;
  const [,historique,base,accent,bord]=eres[code]?.findLast(e=>an>=e[0]) || eres[code]?.[0] || [0,code==='MDA'?'diagonale':'double'];
  const auto=!Object.hasOwn(motifs,club.motif) || club.motif==='auto';
  const coupe=auto ? coupeDuClub(code,clair,historique) : club.motif;
  const couleur=base || club.club || club.bg;
  const deux=accent || (code==='TOR' || code==='TBL' && an>=2011 ? blanc : club.seconde || blanc);
  const fond=clair ? blanc : couleur;
  const lisereCH=clair && code==='MTL' && coupe==='triple';
  const bande=lisereCH ? deux : clair ? couleur : deux;
  const filet=lisereCH ? couleur : bord || (clair ? deux : blanc);
  const m={code,coupe,fond,bande,filet,epaule:coupe==='epaules'?bande:fond,
    numero:clair?couleur:blanc,clair,pantalon:couleur,casque:couleur,gant:couleur};
  if(eres[code])habiller(m,an,historique,couleur,deux,auto);
  if(clair)m.casque=blanc;
  return m;
}

// Les bandes se lisent de l'épaule au poignet, ou du numéro à l'ourlet.
// Chaque lettre vaut un pixel de la planche. Une rayure étroite reste
// distincte d'un panneau de tissu, même sur les manches mobiles.
function habiller(m,an,style,couleur,deux,auto) {
  const {code,clair}=m;
  const equiper=(pantalon,casque=pantalon,gant=casque)=>Object.assign(m,{pantalon,casque,gant});
  const rouge='#ce1126',bleu='#041e42';
  let bas='bbffffbb',bras,epaules=false;
  const empiecement=c=>{epaules=true;m.epaule=c;};
  switch(code) {
    case 'MTL':
      equiper(deux);
      bas=clair?'bbffffbb':'ww';bras=clair?bas:'wwbbbbbww';
      break;
    case 'TOR':
      bas=style==='uni'?'':'bbb...bbb';bras='bbb...bbb';
      if(style==='manches')empiecement(m.bande);
      break;
    case 'BOS':
      equiper(noir);m.numero=clair?noir:deux;
      if(style==='epaules')empiecement(m.bande);
      bas=clair?'ffbbbbbbff':'wwbbbbbbww';break;
    case 'NYR':
      equiper(rouge,couleur);m.numero=clair?couleur:deux;
      if(style==='epaules')empiecement(m.bande);
      else m.inscription=an>=1978 && an<1987 && !clair?'NEW YORK':'RANGERS';
      bas=clair?'ffbbffbbff':'wwbbwwbbww';break;
    case 'DET':
      bas='bbbbb';
      if(clair){empiecement(couleur);bras='wwww';}
      break;
    case 'CHI':
      equiper(noir);bas=clair?'ffbbbbff':'wwbbwwbbww';bras=clair?'ffbbbbff':'wwbbbbww';break;
    case 'EDM':
      if(an>=2017 && an<2022)equiper(bleu);
      if(style==='epaules')empiecement(clair?couleur:deux);
      bas=clair?'bbffffbb':'bbwwwwbb';break;
    case 'CGY':
      if(an>=1994 && an<2020){equiper(noir);m.numero=clair?couleur:noir;m.filet='#f1be48';}
      bas=clair?'ffbbbbff':'wwbbbbww';break;
    case 'VAN':
      bas=clair?'ffbbbbff':'wwbbbbww';
      if(style==='chevron' || style==='vManches'){m.bande=deux;bas='';bras='ffffbbbb';}
      break;
    case 'QUE':
      m.bande=clair?couleur:blanc;m.filet=deux;bas='bbbb';bras='bbbbffbb';break;
    case 'HFD':
      equiper(an<1992?deux:couleur);bas=clair?'ffbbbbff':'wwbbbbww';break;
    case 'MNS':
      if(an>=1981)equiper(noir);
      if(style==='epaules')empiecement(clair?couleur:noir);
      bas=clair?'ffbbbbff':'bbwwwwbb';break;
    case 'WIN':
      equiper(rouge,couleur);if(style==='epaules')empiecement(clair?couleur:deux);
      bas=clair?'bbffffbb':'wwbbbbww';break;
    case 'WPG':
      empiecement(clair?couleur:deux);bas=clair?'bbbbbff':'wwwwbb';bras='bbffffbb';break;
    case 'PIT':
      if(an>=1979)equiper(noir);
      if(style==='diagonale' && !clair)m.inscription='PITTSBURGH';
      if(style==='epaules')empiecement(m.bande);
      bas=clair?'ffbbbbbb':'wwbbbbbb';bras=clair?'bbbbfffff':'wwbbbbbbb';break;
    case 'PHI':
      equiper(noir);empiecement(clair?noir:blanc);
      if(an>=2001 && an<2010)m.epaule=deux;
      bas=clair?'bbbbbbb':'wwwwwww';bras=clair?'bbbbbbff':'bbbbbbww';break;
    case 'STL':
      equiper(marine);if(style==='epaules')empiecement(marine);
      m.numero=clair?couleur:or;bas=clair?'ffbbbeeee':'bbwwbeeee';m.epaule=marine;break;
    case 'LAK':
      bas=an<1988?'bbbbbb':clair?'ffbbbbff':'bbwwwwbb';
      if(style==='epaules')empiecement(m.bande);break;
    case 'BUF':
      if(an>=1996 && an<2006)equiper(noir);
      m.numero=clair?couleur:an>=2020?deux:blanc;
      bas=clair?'bbffffbb':'bbb..bbbb';break;
    case 'NYI':
      bas=clair?'bbffffbb':'wwbbbbww';if(style==='vague')m.filet='#f47d30';break;
    case 'WSH':
      equiper(an<1995?deux:an<2007?noir:bleu);
      bas=style==='flancs'?'':clair?'ffbbbbff':'wwbbbbww';bras='bbbffbbb';break;
    case 'NJD':
      equiper(deux);empiecement(deux);bas=style==='uni'?'':clair?'bbffffbb':'wwbbbbww';
      bras=clair?'bbffffbb':'wwbbbbww';break;
    case 'COL':
      equiper(an>=2020?deux:noir);empiecement(clair?couleur:deux);m.filet='#a2aaad';
      bas='ffbbbbbb';break;
    case 'DAL':
      equiper(noir);bas=style==='uni'?'':clair?'ffbbbbff':'bbwwwwbb';bras='bbbffbbb';
      if(style==='etoile')m.epaule=noir;
      if(an>=2013){m.bande=clair?couleur:noir;m.filet=clair?noir:blanc;}
      break;
    case 'SJS':
      if(an<2022)equiper(noir);
      if(style==='epaules')empiecement(noir);
      if(an>=2022){m.bande=clair?couleur:noir;m.filet=clair?noir:blanc;}
      bas=style==='uni'?'':'bbffffbb';bras='bbffffbb';break;
    case 'TBL':
      if(an<2011)equiper(noir);
      if(style==='epaules')empiecement(clair?couleur:blanc);
      bas=an>=2011?'bbbbb':'bbffffbb';break;
    case 'OTT':
      equiper(noir);bas=clair?'ffbbbbbb':'bbbbbbb';break;
    case 'FLA':
      equiper(bleu);
      if(style==='epaules')empiecement(deux);
      bas=style==='ceinture'?'ffbbbb':'bbffffbb';bras='ffbbbbbbff';break;
    case 'ANA':
      equiper(an<2006?couleur:noir,an>=2024?couleur:an<2006?couleur:noir);
      if(an<2006)m.filet='#a2aaad';
      bas='ffbbbbbbff';break;
    case 'NSH':
      equiper(bleu);m.numero=clair || an>=2011 ? bleu : blanc;bas=clair?'ffbbbbbb':'wwbbbbbb';break;
    case 'CBJ':
      equiper(rouge,couleur);if(clair || style==='epaules')empiecement(clair?couleur:deux);
      bas=clair?'ffbbbbb':'bbwwwww';break;
    case 'MIN':
      equiper('#154734');if(an>=2017 && clair)m.filet=rouge;
      if(an>=2017 && !clair)m.numero=deux;
      bas=an>=2017 && !clair?'':'bbffffbb';bras=clair?'ffbbbbbbff':'bbbbbbb';break;
    case 'CAR':
      if(clair && an>=2019){m.inscription='CANES';m.numero=noir;}
      equiper(noir);bas=clair?'ffbbbbff':'wwbbbbww';bras=bas;break;
    case 'VGK':
      equiper(noir,'#333f48');m.numero=clair || an>=2022?'#333f48':blanc;
      if(clair){m.bande='#333f48';m.filet='#b4975a';}
      bas='ffbbbbbb';bras='bbffffbbbb';break;
    case 'SEA':
      if(clair)empiecement(couleur);
      bas='ffbbbbbbff';bras='bbbbffbbb';break;
    case 'ARI': case 'PHX':
      equiper(style==='frise'?noir:couleur);
      if(style==='frise'){m.epaule='#006341';m.filet='#8c2633';m.bande='#ddcba4';m.numero=clair?noir:m.bande;}
      bas=style==='simple'?'bbbbb':'bbffffbb';break;
    case 'UTA':
      if(an===2024)m.inscription='UTAH';
      bas='ffbbbbff';if(clair)empiecement(couleur);break;
    case 'ATL':
      equiper('#002d62');bas='ffbbbbff';break;
    case 'CLR': case 'KCS':
      equiper(rouge,couleur);bas='ffbbbbff';break;
    case 'AFM': bas=clair?'ffbbbbff':'wwbbbbww';break;
    case 'CLE': equiper(noir);bas=clair?'ffbbbbff':'wwbbbbww';break;
    case 'CGS': bas=clair?'bbffffbb':'bbb..bbb';break;
  }
  if(!auto)return;
  const tons={'.':32,b:37,f:42,e:47,w:56};
  const rayures=s=>Array.from(s,c=>tons[c]);
  m.style=style;m.epaulettes=epaules;m.ourlet=rayures(bas);m.manche=rayures(bras??bas);
}

// u et v : position par rapport au centre du numéro ou de l'écusson, dans le repère du torse.
// Les quatre rampes de cinq tons conservent les plis de l'image d'origine.
export function motif(modele,u,v,manche) {
  const x=Math.abs(u), {coupe}=modele;
  if(modele.code==='MTL' && coupe==='ceinture' && !modele.clair) {
    const d=Math.abs(v-(manche ? 3 : 0));
    const demi=manche ? 2.5 : 4.5;
    return d<demi ? 37 : d<demi+1.5 ? 42 : 32;
  }
  if(modele.style) {
    const {style,code,clair}=modele;
    if(modele.epaulettes) {
      const bas=-9+Math.max(0,x-9)*.49;
      if(v<bas)return 47;
      if(v<bas+1.6 && (code==='BOS'||code==='EDM'||code==='STL'))return 42;
    }
    if(manche) {
      const rayure=modele.manche[Math.floor(v+modele.manche.length/2-2)];
      if(rayure)return rayure;
      if(code==='DET' && clair || code==='PHI' && v<0)return 47;
      if(code==='ATL' && style==='manches' && u>0)return 37;
      if(code==='PIT' && style==='manches' && v>4)return clair?42:37;
      return 32;
    }
    if(style==='ceinture' && !(code==='MIN' && clair))return Math.abs(v)<6?37:Math.abs(v)<8?42:32;
    if(style==='chevron') {
      const h=v+x*.85;
      return h<2?32:h<6?37:h<11?42:32;
    }
    if(style==='flancs' && x>15-v*.24)return x>17-v*.24?37:42;
    if(style==='etoiles' && v< -8 && Math.abs(u%9)<2)return 37;
    if(style==='lys' && v>5 && v<11 && (x%10<2 || Math.abs(v-8)<1 && x%10<5))return 37;
    if(style==='frise' && v>=8 && v<16) {
      const dent=Math.abs((x%10)-5)+Math.abs(v-12);
      return dent<3?32:dent<5?37:code==='CAR'?37:42;
    }
    let h=v;
    if(style==='diagonale')h+=u*.48;
    if(style==='vague')h+=4*Math.sin(u*.21);
    if(style==='montagne')h+=Math.abs(x-10)*.58;
    if(style==='etoile')h+=Math.abs(x-13)*.9;
    if(style==='montagne' && h>=14)return 37;
    if(style==='etoile' && h>=14)return 47;
    return modele.ourlet[Math.floor(h-16+modele.ourlet.length)]??32;
  }
  if (coupe==='ceinture') return Math.abs(v)<7 ? 37 : Math.abs(v)<9 ? 42 : 32;
  if (coupe==='chevron') {
    const d=v+x*.83;
    return d<1 ? 32 : d<6 ? 37 : d<11 ? 42 : 32;
  }
  if (coupe==='epaules') {
    const bas=-8+Math.max(0,x-10)*.45;
    if(v<bas)return 47;
    if(modele.code==='BOS' && v<bas+2)return 42;
  }
  if (coupe==='flancs' && x>16-v*.26) return 37;
  let h=v;
  if (coupe==='diagonale') h+=u*.48;
  if (manche) h+=7;
  if (coupe==='simple') return h>10 && h<15 ? 37 : 32;
  if (coupe==='double') return h>7 && h<10 || h>12 && h<15 ? 37 : 32;
  if (coupe==='triple') return h>7 && h<16 ? h>9 && h<14 ? 42 : 37 : 32;
  return h>6 && h<16 ? h>8 && h<14 ? 37 : 42 : 32;
}
