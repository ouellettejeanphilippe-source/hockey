// Un pixel indique la matière et la lumière. Aucune couleur de club ni aucun chiffre dans les poses.
const teindre = (() => {
  const couleurs = '000000 100e20 201837 332344 1d2850 293f70 435e92 6790b6 a3d0e0 e7ffff 53435d 888198 c5bcc5 fff4db 48213b 721f40 ab2541 da3441 f34b42 ff7955 ffab77 874338 bf6848 eb9856 ffcd82 ffe5b2'.split(' ').map(c => '#' + c);
  const rvb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const rgba = c => [...rvb(c),255];
  const encres = couleurs.map(rgba);
  const melange = (a, b, part) => [...a.map((v, i) => Math.round(v + (b[i] - v) * part)),255];
  function tons(c) {
    const a = rvb(c), nuit = [26, 14, 50], jour = a[2] > a[0] ? [172, 233, 255] : [255, 214, 146];
    return [.83, .62, .36, .13, 0].map(t => melange(a, nuit, t)).concat(melange(a, jour, .37));
  }
  // Centre, angle des épaules (degrés), demi-largeur et visibilité du numéro.
  const coupe = {
    solo: [[43,29,-4,10],[40,30,24,10,0],[40,29,0,12,0]],
    chute: [[36,31,18,9,0],[37,38,20,9,0],[36,38,77,8,0],[34,38,20,9,0],
      [39,29,-4],[36,35,14],[39,33,2],[36,34,14],
      [38,32,10,9,0],[39,33,0,9,0],[34,38,0,9,0],[32,35,0,9,0],
      [38,42,0],[38,39,50,8,0],[40,38,20,8,0],[40,38,0,9,0]],
    garde: [[36,29],[36,29],[38,36],[38,30],[35,31],[37,28],[43,39],[37,30]].map(([x,y]) => [x,y,18,10,0])
      .concat(Array.from({length:8}, () => [40,34,0,9,0])),
    pas: [[38,32,32,9,0],[31,30,30,9,0],[41,32,30,9,0],[32,30,30,9,0],
      [42,31,28],[35,32,23],[43,31,28],[36,32,23],
      [38,31,15,9,0],[32,29,15,9,0],[39,30,15,9,0],[33,29,15,9,0],
      [33,32,35,9,0],[44,28,5,9,0],[36,34,48,9,0],[25,29,-20,9,0]],
    foulee: [[45,33,-4],[40,34,-3],[38,35,0],[36,32,3],[35,32,4],[39,34,2],[40,35,-1],[45,32,-4]],
    avant: [31,31,40,46,46,46,40,31].map(x => [x,25,0,8,0]),
    angles: [[41,35,-2],[28,31,34],[29,36,52,9,0],[34,27,68,9,0],[40,26,0,9,0],[48,30,-57,9,0],[49,36,-54,9,0],[44,35,-33,10]],
    virage: [[41,33,10],[40,34,22],[36,34,35],[32,36,43],[29,37,56,9,0],[28,33,65,9,0],[34,29,0,10,0],[40,25,0,9,0]],
    tir: [[36,32,10,9,0],[46,33,14,9,0],[47,32,10,10,0],[45,39,5,9,0],[44,32,5,9,0],[39,31,28,9,0],[36,34,38],[35,32,10,9,0]],
    filet: [[40,21,0,12,0],[40,21,0,12,0],[40,26,0,12,0],[39,21,0,12,0],[40,26,0,11],[39,29,1,11],[40,35,0,11],[40,25,-3,11]]
  };
  const chiffres = [
    '0eee0 e000e e000e e000e e000e e000e 0eee0','00e00 0ee00 eee00 00e00 00e00 00e00 eeeee',
    '0eee0 e000e 0000e 00ee0 0e000 e0000 eeeee','eeee0 0000e 0000e 0eee0 0000e 0000e eeee0',
    'e000e e000e e000e eeeee 0000e 0000e 0000e','eeeee e0000 e0000 eeee0 0000e 0000e eeee0',
    '0eeee e0000 e0000 eeee0 e000e e000e 0eee0','eeeee 0000e 000e0 00e00 00e00 0e000 0e000',
    '0eee0 e000e e000e 0eee0 e000e e000e 0eee0','0eee0 e000e e000e 0eeee 0000e 0000e eeee0'
  ].map(d => d.split(' '));
  const motifs = (type, {u, v, rang}, largeur, dos) => {
    if (type === 3) return 0;
    const bras = Math.abs(u) > largeur, bas = v > 13;
    // La bande des Canadiens traverse le torse à la hauteur du numéro.
    // Dans le dos, ses deux filets suivent exactement la pente des chiffres.
    if (type === 0) {
      const distance = bas ? v - 18 : bras ? v + 1 : dos ? rang : v + (u / largeur) ** 2;
      const bord = bas || bras ? 2 : dos ? 5 : 4;
      const d = Math.abs(Math.round(distance));
      return d === bord ? 2 : d < bord ? 1 : 0;
    }
    // Les autres modèles ont leurs bandes au bas du chandail.
    const d = Math.round(bas ? v - 18 : bras ? v + 1 : v + 2 * (u / largeur) ** 2 - 8);
    if (type === 1) {
      const epaule = v - Math.max(0, Math.abs(u) - 4) * .36;
      if (!bas && epaule < -4.5) return epaule < -5.5 ? 1 : 2;
      return Math.abs(d) < 1 ? 2 : 0;
    }
    return d === -2 || d === 1 ? 2 : d === -1 || d === 2 ? 1 : 0;
  };
  // Cartographie faite une fois par pose. Le même tissu suit les torsions, indépendamment des couleurs.
  const cache = new Map();
  // Les coordonnées vont du bout du manche au talon puis à la pointe.
  // Le gant et le corps passent devant le bois. De dos, la poignée dépasse l'épaule.
  function bois(nom,i) {
    if (nom === 'garde' && i === 6) return [[39,38],[64,55],[75,54]];
    if (nom === 'pas' && i === 13) return [[35,31],[58,52],[68,51]];
    if (nom === 'solo' && i === 0) return [[61,13],[53,24]];
    if (nom === 'angles' && i === 0) return [[50,8],[50,26]];
    if (nom === 'virage' && i < 2) return i ? [[62,12],[54,31]] : [[56,9],[56,30]];
    if (nom === 'foulee') {
      const x = [57,53,52,51,49,53,52,57][i]+1;
      return [[x,7],[x,27]];
    }
    return null;
  }
  function tracerBois(pixels,points,gardien) {
    function trait([x,y],[u,v],rayon,ton) {
      const n = 2*Math.max(Math.abs(u-x),Math.abs(v-y));
      for (let j=0;j<=n;j++) {
        const a = Math.round(2*x+2*(u-x)*j/n), b = Math.round(2*y+2*(v-y)*j/n);
        for (let dy=-rayon;dy<=rayon;dy++) for (let dx=-rayon;dx<=rayon;dx++)
          pixels.data.set(encres[ton],4*((b+dy)*160+a+dx));
      }
    }
    const [haut,talon,pointe] = points;
    trait(haut,talon,2,1);
    trait(haut,talon,1,23);
    trait(haut,talon,0,24);
    if (pointe) {
      trait(talon,pointe,gardien ? 4 : 3,1);
      trait(talon,pointe,gardien ? 2 : 1,gardien ? 13 : 3);
    }
  }
  function patron(nom, i) {
    const cle = nom + i;
    if (cache.has(cle)) return cache.get(cle);
    const [x0, y0, dessin] = DESSINS[nom][i], lignes = dessin.trim().split('\n');
    const [cx, cy, deg, largeur = 9, dos = 1] = coupe[nom][i];
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), points = [];
    lignes.forEach((ligne, j) => [...ligne].forEach((car, k) => {
      if (car === '.') return;
      // Les repères du moteur restent en cases de 80. Chaque point couvre maintenant 2 × 2 pixels.
      const x = x0 + k, y = y0 + j, dx = (x-.5)/2 - cx, dy = (y-.5)/2 - cy;
      const u = dx*c + dy*s, v = dy*c - dx*s, encre = parseInt(car, 36);
      const tissu = encre >= 14 && encre <= 19 && !(nom === 'avant' && Math.abs(dx) <= 3 && y < 56);
      const gardien = nom === 'filet' || nom === 'garde' || (nom === 'solo' && i === 2);
      const equipement = encre >= 4 && encre <= 7 && (!gardien || dy > 0) && dy < 21;
      // Décaler les colonnes entières conserve chaque point du numéro, même quand le torse pivote.
      const col = dx, rang = dy - Math.round(dx * s * 1.24)/2;
      points.push({ x, y, encre, tissu, equipement, u, v, col, rang });
    }));
    const p = { points, dos, largeur };
    cache.set(cle, p);
    return p;
  }
  function dessiner(nom, i, { palette, motif, numero, miroir = false, materiel = palette[1], couper, juge = false }, toile = document.createElement('canvas')) {
    const { points, dos, largeur } = patron(nom, i), tonsDuClub = palette.map(tons);
    if (toile.width !== 160 || toile.height !== 160) toile.width = toile.height = 160;
    const g = toile.getContext('2d'), pixels = g.createImageData(160,160);
    const milieu = numero.length === 1 ? 4.5 : 10.5;
    function chiffre(x, y) {
      if (x < 0 || x >= 12 * numero.length || y < 0 || y >= 14) return false;
      const forme = chiffres[+numero[Math.floor(x / 12)]], u = x%12;
      if (u >= 10) return false;
      const plein = (a,b) => forme[b >> 1]?.[a >> 1] === 'e';
      if (plein(u,y)) return true;
      // Chanfrein d'un pixel aux coins des chiffres du chandail.
      const dx = u%2 ? 1 : -1, dy = y%2 ? 1 : -1;
      return plein(u+dx,y) && plein(u,y+dy) && !plein(u+dx,y+dy);
    }
    const luminance = col => rvb(col).reduce((t, p, k) => t + p * [.21, .72, .07][k], 0);
    const contraste = (c, d) => Math.abs(luminance(c) - luminance(d));
    const fondNumero = palette[motif === 0 ? 1 : 0];
    const encre = contraste(fondNumero, palette[2]) > 85 ? palette[2] : luminance(fondNumero) > 140 ? '#111a3c' : '#fff9e8';
    const ombre = rgba(luminance(encre) > 128 ? '#281c39' : '#fcf6de'), chiffreClair = rgba(encre);
    const brassard = rgba(juge ? '#262039' : '#ff881d');
    const baton = bois(nom,i);
    // En match, le patineur qui frappe de l'épaule a déjà le bâton relié à la lame du moteur.
    if (baton && !(nom === 'pas' && couper)) tracerBois(pixels,baton,nom === 'garde');
    const eclat = melange(rvb(materiel), [185,235,255], .68), accessoires = tons(materiel);
    for (const p of points) {
      if (couper?.(p.x >> 1, p.y >> 1)) continue;
      let couleur = encres[p.encre];
      if (nom === 'garde' && i >= 8) {
        // Le juge de lignes porte les mêmes rayures sans le brassard orange.
        const manche = [[32,35,49,35],[33,33,50,37],[43,35],[30,34,49,34],[31,35,48,35],
          [31,34,48,34],[32,28,49,34],[37,29,54,35]][i-8];
        if (p.encre >= 14 && manche.some((x,j) => j%2 === 0 && Math.abs(x-p.x/2)<=4 && Math.abs(manche[j+1]-p.y/2)<=3))
          couleur = brassard;
        pixels.data.set(couleur,4*(160*p.y+p.x));
        continue;
      }
      if (p.equipement) couleur = p.encre === 7 ? eclat : accessoires[[1,4,5][p.encre-4]];
      if (p.tissu) {
        const teinte = motifs(motif, p, largeur, dos);
        couleur = tonsDuClub[teinte][p.encre - 14];
      }
      if (dos && numero && (p.tissu || (Math.abs(p.col)<5.5 && Math.abs(p.rang)<4))) {
        const x = (miroir ? -p.col : p.col)*2 + milieu, y = p.rang*2 + 6.5;
        if (chiffre(x, y)) couleur = chiffreClair;
        else if (chiffre(x, y - 1)) couleur = ombre;
      }
      pixels.data.set(couleur,4*(160*p.y+p.x));
    }
    g.putImageData(pixels,0,0);
    return toile;
  }
  dessiner.numeroVisible = (nom,i) => coupe[nom][i][4] !== 0;
  return dessiner;
})();
