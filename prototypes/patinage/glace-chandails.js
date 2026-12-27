// Saison de début, coupe du chandail, puis couleurs qui diffèrent du bandeau du club.
// Les petits détails sont simplifiés à la taille d'un patineur (nhluniforms.com, par équipe).
const noir='#111117', or='#ffb81c', blanc='#f6f7fb', marine='#092453';
const coupes={
  MTL:'ceinture', TOR:'double', BOS:'epaules', NYR:'triple', DET:'simple', CHI:'triple',
  EDM:'epaules', CGY:'triple', VAN:'double', QUE:'lys', HFD:'double', MNS:'epaules',
  WIN:'triple', WPG:'manches', PIT:'manches', PHI:'manches', STL:'double', LAK:'simple',
  BUF:'double', NYI:'triple', WSH:'flancs', NJD:'epaules', COL:'montagne', DAL:'double',
  SJS:'triple', TBL:'simple', OTT:'large', FLA:'ceinture', ANA:'flancs', MDA:'diagonale',
  NSH:'large', CBJ:'flancs', MIN:'ceinture', CAR:'large', VGK:'large', SEA:'large',
  ARI:'frise', PHX:'frise', UTA:'double', ATL:'manches', CLR:'triple', AFM:'double',
  CLE:'large', KCS:'triple', CGS:'double', OAK:'double', YOU:'epaules'
};
const eres={
  TOR:[[1970,'manches'],[1992,'double'],[2007,'uni'],[2010,'double'],[2016,'simple']],
  BOS:[[1970,'epaules',noir,or],[1995,'large',noir,or],[2007,'epaules',noir,or],[2023,'triple',noir,'#bc9a60'],[2024,'epaules',noir,or]],
  EDM:[[1979,'epaules'],[1996,'triple'],[2007,'flancs'],[2011,'epaules'],[2017,'large'],[2022,'epaules']],
  VAN:[[1970,'double'],[1978,'chevron',noir,'#ff591b','#ffcc19'],[1985,'vManches',noir,'#ff591b','#ffcc19'],[1989,'triple',noir,'#ed3024','#ffc827'],[1997,'large'],[2007,'double']],
  BUF:[[1970,'double'],[1996,'diagonale'],[2006,'flancs'],[2010,'double']],
  PIT:[[1970,'large'],[1980,'manches',noir,'#fcb514'],[1992,'diagonale',noir,'#fcb514'],[1997,'epaules',noir,'#fcb514'],[2002,'flancs',noir,'#cfc493'],[2016,'manches',noir,'#fcb514']],
  LAK:[[1970,'large'],[1988,'triple'],[1998,'epaules'],[2007,'flancs'],[2011,'simple']],
  FLA:[[1993,'epaules'],[2007,'flancs'],[2016,'ceinture','#c8102e',marine,'#b9975b']],
  ANA:[[1993,'diagonale'],[2006,'flancs'],[2014,'diagonale'],[2024,'large']],
  DAL:[[1993,'triple'],[1997,'etoile'],[2007,'uni'],[2013,'double']],
  CGY:[[1980,'triple'],[1994,'diagonale'],[1998,'large'],[2007,'flancs'],[2020,'triple']],
  STL:[[1970,'double'],[1984,'triple'],[1994,'diagonale'],[1998,'epaules'],[2007,'flancs'],[2014,'epaules']],
  NYI:[[1972,'triple'],[1995,'vague'],[1997,'large'],[2007,'flancs'],[2010,'triple']],
  WSH:[[1974,'etoiles'],[1995,'diagonale'],[2000,'large',noir,'#005b99','#b08d57'],[2007,'flancs','#c8102e','#041e42']],
  NJD:[[1982,'epaules'],[2017,'uni']],
  OTT:[[1992,'large'],[1997,'vague','#c8102e',noir],[2007,'flancs'],[2020,'large']],
  COL:[[1995,'montagne'],[2007,'flancs'],[2017,'montagne']],
  MIN:[[2000,'double'],[2007,'large','#a6192e','#154734'],[2017,'ceinture','#154734','#eed9b8']],
  ARI:[[2014,'manches'],[2021,'frise']], PHX:[[1996,'frise'],[2003,'simple']],
  SJS:[[1991,'triple'],[1998,'manches'],[2007,'epaules'],[2013,'uni'],[2022,'triple']],
  TBL:[[1992,'epaules'],[2007,'flancs'],[2011,'simple']],
  VGK:[[2017,'large','#333f48','#b4975a'],[2022,'large']],
  HFD:[[1979,'double'],[1992,'triple']], MNS:[[1967,'double'],[1981,'epaules'],[1991,'large']],
  NSH:[[1998,'flancs'],[2011,'large'],[2017,'simple']]
};

export function chandail(club) {
  const code=club.code, an=parseInt(club.saison,10) || 9999, clair=!!club.club;
  const [,coupe,base,accent,bord]=eres[code]?.findLast(e=>an>=e[0]) || [0,coupes[code] || 'double'];
  const couleur=base || club.club || club.bg;
  const deux=accent || (['TOR','DET','TBL'].includes(code) ? blanc : club.seconde || blanc);
  const jaune=code==='VAN' && an>=1978 && an<=1984;
  const fond=clair ? jaune ? '#ffcc19' : blanc : couleur;
  const bande=clair ? couleur : deux;
  const filet=bord || (clair ? deux : blanc);
  const epaule=code==='DET' ? couleur : code==='PHI' ? clair ? couleur : blanc : clair && code==='BOS' ? blanc : bande;
  const numero=clair ? couleur : code==='BOS' ? deux : blanc;
  return {coupe,fond,bande,filet,epaule,numero,clair,casque:clair ? blanc : code==='MTL' ? deux : couleur};
}

// u et v : position par rapport au centre du numéro ou de l'écusson, dans le repère du torse.
// Les quatre rampes de cinq tons conservent les plis de l'image d'origine.
export function motif(modele,u,v,manche) {
  const x=Math.abs(u), {coupe,clair}=modele;
  if (clair && coupe==='epaules' && !manche && v<11) return 32;
  if (coupe==='ceinture' && !clair) return Math.abs(v)<6 ? 37 : Math.abs(v)<8 ? 42 : 32;
  if (coupe==='chevron') {
    const d=v+x*.83;
    return d<1 ? 32 : d<6 ? 37 : d<11 ? 42 : 32;
  }
  if (coupe==='manches' && (manche || x>16)) return 47;
  if (coupe==='epaules' && v< -8+Math.max(0,x-10)*.45) return 47;
  if (coupe==='flancs' && x>16-v*.26) return 37;
  if (coupe==='uni' && !manche) return 32;
  if (coupe==='vManches' && x>15 && v< -1) return v<-6 ? 37 : 42;
  if (coupe==='etoiles' && v< -7 && x%8<4) return 42;
  if (coupe==='lys' && v>=9 && (x%9<2 || (v<13 && x%9<6))) return 42;
  if (coupe==='frise' && v>7) return (x+v)%8<4 ? 37 : 42;
  let h=v;
  if (coupe==='diagonale') h+=u*.48;
  if (coupe==='vague') h+=Math.sin(u*.2)*4;
  if (coupe==='montagne') h+=Math.abs((x%16)-8)*.7;
  if (coupe==='etoile') h+=x*.7;
  if (manche) h+=7;
  if (coupe==='simple') return h>10 && h<15 ? 37 : 32;
  if (coupe==='double') return h>7 && h<10 || h>12 && h<15 ? 37 : 32;
  if (coupe==='triple') return h>7 && h<16 ? h>9 && h<14 ? 42 : 37 : 32;
  return h>6 && h<16 ? h>8 && h<14 ? 37 : 42 : 32;
}
