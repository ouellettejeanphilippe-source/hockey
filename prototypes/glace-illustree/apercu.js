(() => {
  const $ = id => document.getElementById(id);
  const boutons = id => [...$(id).querySelectorAll('button')];
  const actuel = new Image(), gestes = new Image(), reduire = matchMedia('(prefers-reduced-motion: reduce)');
  const couleurs = [...$('couleurs').querySelectorAll('input')];
  const echelleMatch = 844 / (.45 * 52 * Math.cos(.45) * 1.6); // La 94, téléphone 390 × 844
  const pistes = [
    { nom: 'foulee', duree: 800, note: 'Deux poussées à 5 m/s' },
    { nom: 'angles', duree: 4000, note: 'Huit directions · Mets sur pause pour choisir un angle.' },
    { nom: 'virage', duree: 1200, note: 'Demi-tour à droite · 22,5° par pose', debuts: [0,180,300,420,540,660,780,900,1020] },
    { nom: 'tir', duree: 1400, note: 'Lancer frappé · 550 ms d’élan avant le contact', debuts: [0,388,560,707,790,850,1005,1150] },
    { nom: 'filet', duree: 1360, note: 'En garde · Les patins restent en place.', debuts: [0,340,680,1020] },
    { nom: 'filet', duree: 1440, note: 'Papillon · 600 ms avant le retour en garde', debuts: [0,440,530,920,1040] },
    { nom: 'chute', debut: 0, n: 12, duree: 3300, note: 'Chute de profil, de dos et de face', debuts: [0,70,140,820,1100,1170,1240,1920,2200,2270,2340,3020] },
    { nom: 'chute', debut: 12, n: 4, duree: 2000, note: 'But · Quatre vues de la célébration' },
    { nom: 'garde', debut: 16, n: 8, duree: 3200, note: 'De profil · Papillon, mitaine, bloqueur, plongeon et relance' },
    { nom: 'garde', debut: 24, n: 8, duree: 3200, note: 'Cinq directions, attente, pénalité et but' },
    { nom: 'pas', debut: 32, n: 12, duree: 2400, note: 'Une foulée par angle · Profil, trois quarts dos et trois quarts face' },
    { nom: 'pas', debut: 44, n: 4, duree: 2000, note: 'Passe, mise en échec, harpon et freinage' }
  ];
  for (const p of pistes) p.debuts ||= Array.from({length: p.n || 8}, (_, i) => i * p.duree / (p.n || 8));
  const sources = pistes.length;
  pistes.push({ nom:'solo', duree:6000, debuts:[0,2000,4000], note:'Même résolution finale · À droite, une illustration entière par pose.' });
  const gardien = () => geste === 4 || geste === 5 || geste === 8 || (geste === sources && etape() === 2);
  // Enveloppe des deux séquences réunies : largeur, hauteur, position des appuis par rapport au centre.
  // On conserve le même grossissement du premier au dernier temps, jusqu'au bout de la palette.
  const cadres = {
    solo: [86,82,0,10],
    foulee: [62,72,0,17], avant: [68,80,0,3], angles: [90,88,0,7], virage: [82,86,-7,6],
    tir: [90,84,-6,17], filet: [82,76,0,13], arriere: [82,78,0,23],
    chute: [96,94,0,12], garde: [100,94,-5,14], pas: [112,90,-10,14]
  };
  // Décalages du point d’appui dans les cases de 80 px. Le joueur s’incline autour de ses lames.
  const decalages = {
    foulee: [[-3,-3],[0,-5],[1,-7],[-1,-4],[-1,-3],[-2,-6],[-1,-7],[-3,-4]],
    avant: [[6,13],[7,13],[0,12],[-5,13],[-4,13],[-5,13],[0,12],[7,13]],
    angles: [[0,-8],[11,-6],[12,-2],[7,9],[0,12],[-10,6],[-11,-3],[-6,-8]],
    virage: [[2,-4],[4,-4],[9,-4],[13,-4],[15,-3],[14,2],[8,7],[2,11]],
    tir: [[7,-1],[-6,-1],[-9,-2],[-7,-8],[-5,-1],[6,-2],[9,-5],[8,-1]],
    filet: [[0,1],[0,2],[0,4],[1,2],[0,-9],[1,-7],[0,-4],[-1,-8]],
    chute: [[7,-6],[6,-3],[4,7],[6,-3],[1,-4],[4,1],[2,7],[4,0],[2,0],[2,1],[4,7],[4,-5],
      [1,-9],[2,-8],[1,-9],[0,-10]],
    garde: [[5,-8],[5,-7],[3,-5],[3,-7],[8,-8],[8,-8],[0,7],[4,-7],
      [0,-14],[3,-14],[4,-14],[3,-14],[1,-14],[0,-16],[0,-23],[-5,-16]],
    pas: [[6,-8],[8,-11],[4,-7],[7,-11],[1,-8],[5,-10],[0,-8],[4,-10],
      [5,-6],[7,-9],[5,-7],[7,-9],[6,-8],[1,-9],[5,-7],[3,-11]]
  };
  const tenues = [
    couleurs.map(c => c.value), ['#f3f5fc','#1952a4','#e73441'],
    ['#282441','#f7b433','#fff8e7'], ['#108273','#183149','#ffdb88'],
    ['#fa721f','#272d3b','#fffaea'], ['#2067ac','#152844','#f8f8ff']
  ];
  let geste = 0, motif = 0, tenue = 0, dos = false, deFace = false, t = 0, lecture = !reduire.matches, dernier, raf;
  const memo = new Map(), piste = () => pistes[geste];
  const numero = () => $('no').value;
  const etape = () => piste().debuts.findLastIndex(d => t >= d);
  function options(id, choisi) {
    boutons(id).forEach((b, i) => b.setAttribute('aria-pressed', i === choisi));
  }
  function chandails() {
    const modele = [
      '.....kkkkkkkkkk.....','...kkrrrkkkkrrrkk...','..krrsrrwwwwrrsrrk..',
      '.krrrsrrrrrrrrsrrrk.','.krrrsrrrrrrrrsrrrk.','krrrsrrrrrrrrrrsrrrk','krrrsrrrrrrrrrrsrrrk',
      'krrksrrrrrrrrrrskrrk','krrksrrrrrrrrrrskrrk','kssksrrrrrrrrrrskssk',
      'kkkksrrrrrrrrrrskkkk','.kkksrrrrrrrrrrskkk.','...ksrrrrrrrrrrsk...','...ksrrrrrrrrrrsk...',
      '...kssssssssssssk...','....kkkkkkkkkkkk....'
    ];
    const [r, b, w] = couleurs.map(c => c.value);
    boutons('motifs').forEach((bouton, m) => {
      const c = bouton.firstElementChild; c.width = 20; c.height = 16;
      const g = c.getContext('2d');
      modele.forEach((ligne, y) => [...ligne].forEach((p, x) => {
        if (p === '.') return;
        const d = x < 4 || x > 15 ? 7 : 10;
        let couleur = p === 'k' ? '#10142d' : p === 'w' ? w : r;
        if (p === 'r' || p === 's') {
          if (m === 0) {
            const bord = x < 4 || x > 15 ? 1 : 2;
            if (Math.abs(y - 7) <= bord) couleur = Math.abs(y - 7) === bord ? w : b;
          }
          if (m === 1 && y <= 4) couleur = y === 4 ? w : b;
          if (m === 2 && (y === d - 1 || y === d + 2)) couleur = w;
          if (m === 2 && (y === d || y === d + 3)) couleur = b;
        }
        g.fillStyle = couleur; g.fillRect(x, y, 1, 1);
        if (p === 's') { g.fillStyle = '#100a3577'; g.fillRect(x, y, 1, 1); }
      }));
    });
  }
  function anciennePose(j) {
    if (piste().n) return piste().debut + j;
    if (geste === 0) return (deFace ? 80 : 0) + (2 + Math.floor(t * 24 / 800)) % 24;
    if (geste === 1) return 64 + j;
    if (geste === 2) return j === 8 ? 68 : 72 + j;
    if (geste === 3) {
      const delais = [300,333,388,454,531,613.5,707,850,895,925,960,1005,1075,1130,1250];
      return 24 + delais.filter(v => t >= v).length;
    }
    const base = dos ? 52 : 40;
    if (geste === 4) return base + 8 + j;
    const delais = [440,485,530,770,920,960,1000,1040];
    return base + delais.filter(v => t >= v).length % 8;
  }
  // La tête suit le jeu, le torse se soulève. Le bas des jambières reste fixé à la glace.
  function enGarde(sprite, j) {
    const c = document.createElement('canvas'); c.width = c.height = sprite.width;
    const g = c.getContext('2d'), cote = [0,1,0,-1][j], souffle = [0,1,0,-1][j];
    const bas = dos ? 48 : 40;
    for (let y = 0; y < 80; y++) {
      const decalage = y < 28 ? 2 * cote : y < bas ? cote : 0;
      const source = y < bas ? y - souffle : y;
      g.drawImage(sprite,0,source*2,160,2,decalage*2,y*2,160,2);
    }
    return c;
  }
  function nouvellePose(j) {
    let {nom} = piste(), i = j;
    if (geste === sources) {
      const [planche, pose, decalage] = [['foulee',0,[-3,-3]],['pas',8,[5,-6]],['filet',2,[0,4]]][j];
      const colorer = (n,k) => teindre(n,k,{ palette: couleurs.map(c => c.value), motif, numero: numero() });
      if (!memo.has(nom+j)) memo.set(nom+j, [
        { sprite:colorer(planche,pose), decalage:decalages[planche][pose] },
        { sprite:colorer(nom,j), decalage }
      ]);
      return memo.get(nom+j);
    }
    if (geste === 0 && deFace) nom = 'avant';
    if (geste === 2 && j === 8) { nom = 'angles'; i = 4; }
    if (piste().n) i = piste().debut % 16 + j;
    else if (geste >= 4) i = (dos ? 4 : 0) + (geste === 4 ? 0 : [0,1,2,3,0][j]);
    const cle = nom + i + (geste === 4 ? ':' + j : '');
    if (!memo.has(cle)) {
      const dessin = teindre(nom, i, { palette: couleurs.map(c => c.value), motif, numero: numero() });
      memo.set(cle, geste === 4 ? enGarde(dessin, j) : dessin);
    }
    return { sprite: memo.get(cle), decalage: decalages[nom][i] };
  }
  // Une tuile de traces fixes sur la glace, dans le repère du patineur suivi par la caméra.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 384;
  const h = grain.getContext('2d');
  let graine = 81;
  function hasard() { graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0; return graine / 4294967296; }
  for (let i = 0; i < 370; i++) {
    const x = hasard() * 384, y = hasard() * 384, a = hasard() * 6.28, l = 10 + hasard() * 85;
    h.strokeStyle = i % 3 ? '#ffffff85' : '#6283aa23';
    h.beginPath(); h.moveTo(x,y); h.lineTo(x+l*Math.cos(a),y+l*Math.sin(a)); h.stroke();
  }
  function glace(g, w, H, k) {
    const m = geste === 0 ? (deFace ? 1 - t / 800 : t / 800) : 0, r = k * 4 * Math.cos(.45);
    g.fillStyle = '#e6f2fa'; g.fillRect(0,0,w,H);
    g.save(); g.translate(w * .5, H * .56);
    if (gardien()) {
      g.scale(1, dos && piste().nom === 'filet' ? -1 : 1);
      g.beginPath(); g.ellipse(0, -k * .45, k * 1.62, k * 1.45, 0, 0, Math.PI);
      g.closePath(); g.fillStyle = '#bde3f7'; g.fill();
      g.strokeStyle = '#da717d'; g.lineWidth = Math.max(1, k * .028); g.stroke();
    } else if (geste !== 0) {
      g.beginPath(); g.ellipse(w*.70, -H*.46, w*.63, w*.63 * Math.cos(.45), 0, 0, Math.PI*2);
      g.lineWidth = Math.max(2, k * .05); g.strokeStyle = '#e8b1bc'; g.stroke();
    }
    g.restore();
    for (let x = 0; x < w; x += r) for (let y = r * (m - 1); y < H; y += r) g.drawImage(grain,x,y,r,r);
  }
  function peindre(c, grand, avant, dessins) {
    const g = c.getContext('2d'), w = c.width / 2, H = c.height;
    const vue = geste === 0 && deFace ? 'avant' : piste().nom === 'filet' && dos ? 'arriere' : piste().nom;
    const [large, haut, dx, dy] = cadres[vue], densite = gardien() ? 69 / 2.08 : 25;
    const maxi = Math.min(w / large, H / haut);
    const pixel = grand ? (maxi < 2 ? maxi : Math.floor(maxi)) : echelleMatch * devicePixelRatio / densite;
    const k = pixel * densite;
    const cx = Math.round(w / 2 + dx * pixel), cy = Math.round(H / 2 + dy * pixel);
    for (let cote = 0; cote < 2; cote++) {
      g.save(); g.translate(w * cote, 0); g.beginPath(); g.rect(0,0,w,H); g.clip();
      g.imageSmoothingEnabled = true; glace(g,w,H,k);
      if (!cote && geste !== sources) {
        const f = k / (piste().n ? 54 : 68);
        g.imageSmoothingQuality = 'high';
        if (piste().n) g.drawImage(gestes, avant % 8 * 320, Math.floor(avant / 8) * 320, 320, 320, cx - 160*f, cy - 190*f, 320*f, 320*f);
        else g.drawImage(actuel, avant % 8 * 256, Math.floor(avant / 8) * 256, 256, 256, cx - 128*f, cy - 166*f, 256*f, 256*f);
      } else {
        const {sprite, decalage} = geste === sources ? dessins[cote] : dessins;
        g.fillStyle = '#13265136'; g.beginPath();
        g.ellipse(cx,cy, k * (gardien() ? .9 : .58), k*.18, 0, 0, Math.PI*2); g.fill();
        g.imageSmoothingEnabled = false;
        const [x, y] = decalage;
        const X = Math.round(cx + (x-40)*pixel), Y = Math.round(cy + (y-48)*pixel);
        g.drawImage(sprite,X,Y,80*pixel,80*pixel);
      }
      g.restore();
    }
    g.fillStyle = '#abc3d8'; g.fillRect(Math.floor(w),0,Math.ceil(devicePixelRatio),H);
  }
  function afficher() {
    if (!actuel.naturalWidth || (piste().n && !gestes.naturalWidth)) return;
    const j = etape(), p = piste(), nouveau = nouvellePose(j), ancien = anciennePose(j);
    $('temps').value = Math.floor(t);
    $('pose').value = geste === 1 ? ['N','NE','E','SE','S','SO','O','NO'][j] : `${j+1} / ${p.debuts.length}`;
    peindre($('grand'), true, ancien, nouveau);
    peindre($('match'), false, ancien, nouveau);
  }
  function cadre() {
    for (const c of [$('grand'),$('match')]) {
      c.width = 2 * Math.round(c.clientWidth * devicePixelRatio / 2);
      c.height = Math.round(c.clientHeight * devicePixelRatio);
    }
    afficher();
  }
  function animation(now) {
    t = (t + (dernier === undefined ? 0 : Math.min(100, now - dernier)) * +$('vitesse').value) % piste().duree;
    dernier = now; afficher(); raf = requestAnimationFrame(animation);
  }
  function jouer(oui) {
    lecture = oui;
    $('jouer').textContent = oui ? 'Ⅱ' : '▶';
    $('jouer').setAttribute('aria-label', oui ? 'Pause' : 'Jouer');
    cancelAnimationFrame(raf); dernier = undefined;
    if (oui && !document.hidden) raf = requestAnimationFrame(animation);
  }
  function aller(ms) { jouer(false); t = ms; afficher(); }
  function pas(d) {
    const debuts = piste().debuts;
    aller(debuts[(etape() + d + debuts.length) % debuts.length]);
  }
  function choisir(i) {
    geste = i; t = 0; dernier = undefined;
    $('sources').setAttribute('aria-pressed', i === sources);
    const [gauche,droite] = document.querySelectorAll('.legende b');
    gauche.textContent = i === sources ? 'Planche HD' : 'Lisse';
    droite.textContent = i === sources ? 'Pose seule HD' : 'Pixels HD';
    $('temps').max = piste().duree - 1;
    $('dos').hidden = geste !== 0 && piste().nom !== 'filet';
    actualiserVue();
    $('message').textContent = piste().note;
    options('gestes', i); afficher();
  }
  function habiller() {
    memo.clear(); chandails(); options('motifs', motif); afficher();
  }
  boutons('gestes').forEach((b,i) => b.onclick = () => choisir(i));
  $('sources').onclick = () => choisir(geste === sources ? 0 : sources);
  boutons('motifs').forEach((b,i) => b.onclick = () => { motif = i; habiller(); });
  function actualiserVue() {
    $('dos').textContent = (geste === 0 ? !deFace : dos) ? 'Voir de face' : 'Voir de dos';
  }
  $('dos').onclick = () => {
    if (geste === 0) deFace = !deFace;
    else dos = !dos;
    actualiserVue(); afficher();
  };
  $('avant').onclick = () => pas(-1);
  $('apres').onclick = () => pas(1);
  $('jouer').onclick = () => jouer(!lecture);
  $('temps').oninput = () => aller(+$('temps').value);
  $('changer').onclick = () => {
    tenue = (tenue + 1) % tenues.length;
    couleurs.forEach((c, i) => c.value = tenues[tenue][i]);
    habiller();
  };
  couleurs.forEach(c => c.oninput = habiller);
  $('no').oninput = () => { $('no').value = $('no').value.replace(/\D/g, '').slice(0, 2); habiller(); };
  $('no').onfocus = () => $('no').select();
  function compter(d) { $('no').value = (+numero() + d + 100) % 100; habiller(); }
  $('plus').onclick = () => compter(1);
  $('moins').onclick = () => compter(-1);
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,select,button') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ') { e.preventDefault(); jouer(!lecture); }
    if (e.key === 'ArrowRight') pas(1);
    if (e.key === 'ArrowLeft') pas(-1);
  });
  document.addEventListener('visibilitychange', () => jouer(lecture));
  reduire.addEventListener('change', () => { if (reduire.matches) jouer(false); });
  new ResizeObserver(cadre).observe($('grand'));
  actuel.onload = () => { cadre(); jouer(lecture); };
  actuel.onerror = () => { $('message').textContent = 'Impossible de charger la planche du jeu.'; };
  gestes.onload = afficher; gestes.onerror = actuel.onerror;
  habiller(); choisir(0); actuel.src = 'actuel.webp'; gestes.src = 'gestes.webp';
})();
