/*
 * SUR GLACE — LES BOUTONS OÙ TU LES VEUX (JP, 22 déc. 2026 : « boutons deplacables et peuvent changer d'action,
 * redimensionnable »). Aux boutons, au doigt : les quatre ronds (Passe, Tir, Échec, Changer) et l'anneau du manche se placent
 * où l'on veut, chaque rond a sa taille, et deux ronds échangent leur action. Ce module garde la disposition, la pose à
 * l'écran (`appliquerLesBoutons`) et ouvre l'écran « Placer les boutons » (`ouvrirLePlaceur`) ; js/sur-glace.js l'appelle.
 *
 *   La disposition   par action : { x, y } le centre en part de l'écran (0 à 1), `d` le diamètre en px ; le manche, { x, y }.
 *                    Une pour l'écran debout, une pour l'écran couché (`choix.boutons.debout`, `.couche`). Sans disposition,
 *                    rien ne change : le losange de la feuille de style reste.
 *   L'action         un rond porte la paire de son action selon le contexte (Tir · Harpon, Changer · Feinte · Trio…). Changer
 *                    l'action d'un rond échange les places de deux actions : aucune ne peut disparaître.
 *   Les limites      `BOUTON.min` px au moins ; dans l'écran, hors des zones sûres et de la bande du haut (la pause, le
 *                    plein écran, le tableau), hors des zones que js/sur-glace.js interdit (le radar, la barre du nom) ;
 *                    deux ronds, ou un rond et l'anneau, ne se chevauchent pas. Le rond lâché où il
 *                    ne peut pas être s'écarte vers la place libre la plus proche, ou revient d'où il partait.
 */
const ACTIONS = ['passe', 'tir', 'echec', 'changer'];
export const MOTS = { passe: 'Passe', tir: 'Tir', echec: 'Échec', changer: 'Changer' };
const PAIRES = { passe: 'Passe ; à la mise au jeu, la mise', tir: 'Tir avec la rondelle ; Harpon sans elle', echec: 'Échec sans la rondelle', changer: 'Changer de joueur ; Feinte avec la rondelle ; Trio à l\'arrêt' };
const BOUTON = { min: 44, max: 120, pas: 4, ecart: 4 };
const MANCHE = 48;   // le rayon de l'anneau du manche, px (js/sur-glace.js, le bâton au repos)

/* Une disposition lue de la mémoire : complète et dans ses bornes, sinon null (la disposition d'origine). */
export function lireDisposition(m) {
  if (!m || typeof m !== 'object') return null;
  const part = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
  const out = {};
  for (const a of ACTIONS) {
    const b = m[a];
    if (!b || !part(b.x) || !part(b.y) || !(typeof b.d === 'number' && b.d >= BOUTON.min && b.d <= BOUTON.max)) return null;
    out[a] = { x: b.x, y: b.y, d: Math.round(b.d) };
  }
  if (!m.manche || !part(m.manche.x) || !part(m.manche.y)) return null;
  out.manche = { x: m.manche.x, y: m.manche.y };
  return out;
}
export const orientation = (w, h) => (w > h ? 'couche' : 'debout');

/* Les cercles de la disposition à l'écran, en px : { a: { x, y, r } } (le manche compris). */
const enPx = (D, w, h) => Object.fromEntries([...ACTIONS.map(a => [a, { x: D[a].x * w, y: D[a].y * h, r: D[a].d / 2 }]), ['manche', { x: D.manche.x * w, y: D.manche.y * h, r: MANCHE }]]);
/* Les zones permises de l'écran : le cadre moins les zones sûres et la bande du haut. */
function cadreDe(racine, interdits = null) {
  const r = racine.getBoundingClientRect(), s = zonesSures();
  let haut = s.haut + 72;
  for (const b of racine.querySelectorAll('.sg-haut button, .sg-haut .sg-btn')) { const q = b.getBoundingClientRect(); if (q.width) haut = Math.max(haut, q.bottom - r.top + BOUTON.ecart); }
  const c = { w: r.width, h: r.height, x0: s.gauche, x1: r.width - s.droite, y0: haut, y1: r.height - s.bas, sures: s };
  c.interdits = interdits ? interdits(c) : [];
  return c;
}
function zonesSures() {
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(p);
  const c = getComputedStyle(p), v = k => parseFloat(c[k]) || 0;
  const s = { haut: v('paddingTop'), droite: v('paddingRight'), bas: v('paddingBottom'), gauche: v('paddingLeft') };
  p.remove();
  return s;
}
/* Ce qui cloche pour le cercle `a` : 'dehors', le nom de ce qu'il chevauche, ou null. */
function faute(C, a, cadre) {
  const c = C[a];
  if (c.x - c.r < cadre.x0 || c.x + c.r > cadre.x1 || c.y - c.r < cadre.y0 || c.y + c.r > cadre.y1) return 'dehors';
  // une zone interdite : le point du rectangle le plus proche du centre, à moins du rayon
  for (const z of cadre.interdits) if (Math.hypot(c.x - Math.max(z.x0, Math.min(c.x, z.x1)), c.y - Math.max(z.y0, Math.min(c.y, z.y1))) < c.r + BOUTON.ecart) return z.nom || 'interdit';
  for (const [b, q] of Object.entries(C)) if (b !== a && Math.hypot(c.x - q.x, c.y - q.y) < c.r + q.r + BOUTON.ecart) return b;
  return null;
}
export const valide = (D, cadre) => { const C = enPx(D, cadre.w, cadre.h); return Object.keys(C).every(a => !faute(C, a, cadre)); };

/*
 * Poser la disposition à l'écran : les ronds de `.sg-doigt` à leur place et leur taille. Sans disposition, ou si elle ne tient
 * pas dans cet écran (un autre téléphone), la feuille de style reprend. Rend le centre de l'anneau du manche, en px, ou null.
 */
export function appliquerLesBoutons(racine, D, interdits = null) {
  const dg = racine && racine.querySelector('.sg-doigt');
  if (!dg) return null;
  const cadre = cadreDe(racine, interdits), ok = D && valide(D, cadre);
  dg.classList.toggle('sgb-libre', !!ok);
  for (const b of dg.querySelectorAll('[data-doigt]')) {
    const q = ok && D[b.dataset.doigt];
    b.style.left = q ? `${Math.round(q.x * cadre.w - q.d / 2)}px` : ''; b.style.top = q ? `${Math.round(q.y * cadre.h - q.d / 2)}px` : '';
    b.style.width = b.style.height = q ? `${q.d}px` : '';
    b.style.fontSize = q ? `${Math.max(9, Math.round(q.d * 0.17))}px` : '';   // le mot tient dans un rond de 44 px
  }
  return ok ? { x: D.manche.x * cadre.w, y: D.manche.y * cadre.h } : null;
}
/* Le bord gauche des ronds, en px du bord droit de `racine`, quand ils tiennent tous dans la moitié droite (La télé : la glace s'arrête avant eux) ; sinon 0. */
export function bordDesBoutons(racine) {
  const r = racine.getBoundingClientRect(), qs = [...racine.querySelectorAll('.sg-doigt [data-doigt]')].map(b => b.getBoundingClientRect()).filter(q => q.width);
  if (!qs.length) return null;
  const g = Math.min(...qs.map(q => q.left));
  return g - r.left > r.width * 0.55 ? r.right - g : 0;
}

/* La disposition d'origine (le losange de la feuille de style), mesurée dans `racine` sur un losange posé pour l'occasion. */
function origine(racine, manche) {
  const cadre = cadreDe(racine), r = racine.getBoundingClientRect();
  const dg = document.createElement('div');
  dg.className = 'sg-doigt sgb-mesure';
  dg.innerHTML = ACTIONS.map(a => `<button type="button" class="sg-rond sg-rond-${a}" data-doigt="${a}"></button>`).join('');
  racine.appendChild(dg);
  const D = {};
  for (const b of dg.querySelectorAll('[data-doigt]')) {
    const q = b.getBoundingClientRect();
    D[b.dataset.doigt] = { x: (q.left - r.left + q.width / 2) / cadre.w, y: (q.top - r.top + q.height / 2) / cadre.h, d: Math.round(q.width) };
  }
  dg.remove();
  D.manche = { x: manche.x / cadre.w, y: manche.y / cadre.h };
  return D;
}

/*
 * L'ÉCRAN « PLACER LES BOUTONS », par-dessus le jeu figé (ou la glace de l'avant-match) : on glisse un rond ou l'anneau ; un
 * toucher choisit un rond, puis sa taille (− +) et son action (les quatre ; choisir celle d'un autre échange les deux).
 * « Remettre comme avant » revient au losange ; « Terminé » garde. Rien n'y touche le jeu : l'écran prend tous les doigts.
 *   o = { disposition, manche (le centre de l'anneau d'origine, px), interdits (cadre → rectangles), glace (pas de jeu dessous : une glace peinte), garder(D|null), fini() }
 */
export function ouvrirLePlaceur(racine, o) {
  const cadre = cadreDe(racine, o.interdits);
  const dOrigine = origine(racine, o.manche);
  let D = JSON.parse(JSON.stringify(o.disposition && valide(o.disposition, cadre) ? o.disposition : dOrigine)), choisi = null;
  const P = document.createElement('div');
  P.className = `sgb-placeur${o.glace ? ' sgb-glace' : ''}`;
  racine.classList.add('sgb-en-cours');   // les vrais ronds se cachent : seuls ceux de l'écran se touchent
  P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Placer les boutons');
  P.innerHTML = `${ACTIONS.map(a => `<div class="sg-rond sg-rond-${a} sgb-pion" data-pion="${a}" role="button" tabindex="0" aria-label="${MOTS[a]}">${MOTS[a]}</div>`).join('')}
    <div class="sgb-pion sgb-manche" data-pion="manche" role="button" tabindex="0" aria-label="Le manche"><i></i></div>
    <div class="sgb-panneau">
      <p class="sgb-titre"></p>
      <div class="sgb-reglage" data-quoi="taille"><span>Taille</span><button type="button" class="sgb-b" data-sgb="moins" aria-label="Plus petit">−</button><output class="sgb-d"></output><button type="button" class="sgb-b" data-sgb="plus" aria-label="Plus grand">+</button></div>
      <div class="sgb-reglage sgb-actions" data-quoi="action" role="group" aria-label="Son action">${ACTIONS.map(a => `<button type="button" class="sgb-b" data-sgb="action" data-v="${a}">${MOTS[a]}</button>`).join('')}</div>
      <div class="sgb-bas"><button type="button" class="sgb-b" data-sgb="origine">Remettre comme avant</button><button type="button" class="sgb-b sgb-go" data-sgb="fini">Terminé</button></div>
    </div>`;
  racine.appendChild(P);
  const pion = a => P.querySelector(`[data-pion="${a}"]`), panneau = P.querySelector('.sgb-panneau');
  const C = () => enPx(D, cadre.w, cadre.h);
  function peindre() {
    const c = C();
    for (const a of [...ACTIONS, 'manche']) {
      const q = c[a], e = pion(a);
      e.style.left = `${Math.round(q.x - q.r)}px`; e.style.top = `${Math.round(q.y - q.r)}px`; e.style.width = e.style.height = `${Math.round(q.r * 2)}px`;
      e.classList.toggle('sgb-choisi', a === choisi); e.classList.toggle('sgb-faute', !!faute(c, a, cadre));
    }
    for (const e of P.querySelectorAll('.sgb-pion.sg-rond')) e.style.fontSize = `${Math.max(9, Math.round(parseFloat(e.style.width) * 0.17))}px`;
    P.querySelector('.sgb-titre').textContent = choisi ? PAIRES[choisi] : 'Glisse un bouton ou le manche ; touche un bouton pour sa taille et son action.';
    for (const r of P.querySelectorAll('.sgb-reglage')) r.hidden = !choisi;
    if (choisi) {
      P.querySelector('.sgb-d').textContent = `${D[choisi].d} px`;
      P.querySelector('[data-sgb="moins"]').disabled = D[choisi].d <= BOUTON.min;
      P.querySelector('[data-sgb="plus"]').disabled = D[choisi].d >= BOUTON.max;
      for (const b of P.querySelectorAll('[data-sgb="action"]')) b.setAttribute('aria-pressed', String(b.dataset.v === choisi));
    }
    // le panneau en haut ou en bas, là où il couvre le moins de ronds (le choisi d'abord)
    const couvre = () => { const p = panneau.getBoundingClientRect(), r = racine.getBoundingClientRect(); return Object.entries(c).reduce((n, [a, q]) => n + ((q.y + q.r > p.top - r.top && q.y - q.r < p.bottom - r.top) ? (a === choisi ? 10 : 1) : 0), 0); };
    panneau.classList.add('sgb-en-haut'); const enHaut = couvre();
    panneau.classList.remove('sgb-en-haut'); if (couvre() > enHaut) panneau.classList.add('sgb-en-haut');
  }
  // LE GLISSER : le rond suit le doigt ; lâché sur une faute, il s'écarte vers la place libre la plus proche, ou revient.
  let tenu = null;
  P.addEventListener('pointerdown', ev => {
    const e = ev.target.closest('[data-pion]');
    if (!e) return;
    ev.preventDefault();
    const a = e.dataset.pion, c = C()[a];
    tenu = { a, id: ev.pointerId, dx: ev.clientX - c.x, dy: ev.clientY - c.y, x0: ev.clientX, y0: ev.clientY, avant: { ...D[a] }, bouge: false };
    try { P.setPointerCapture(ev.pointerId); } catch { /* déjà levé */ }
  });
  P.addEventListener('pointermove', ev => {
    if (!tenu || ev.pointerId !== tenu.id) return;
    if (!tenu.bouge && Math.hypot(ev.clientX - tenu.x0, ev.clientY - tenu.y0) < 8) return;
    tenu.bouge = true;
    const r = racine.getBoundingClientRect(), x = ev.clientX - r.left - tenu.dx, y = ev.clientY - r.top - tenu.dy;
    D[tenu.a].x = Math.min(1, Math.max(0, x / cadre.w)); D[tenu.a].y = Math.min(1, Math.max(0, y / cadre.h));
    peindre();
  });
  const lacher = ev => {
    if (!tenu || ev.pointerId !== tenu.id) return;
    const { a, bouge, avant } = tenu;
    tenu = null;
    if (!bouge) { if (a !== 'manche') choisi = choisi === a ? null : a; peindre(); return; }
    if (faute(C(), a, cadre)) { const p = placeLibre(a); if (p) Object.assign(D[a], p); else D[a] = avant; }
    peindre();
  };
  P.addEventListener('pointerup', lacher); P.addEventListener('pointercancel', lacher);
  /* La place libre la plus proche de `a`, en spirale, à 80 px au plus ; null s'il n'y en a pas. */
  function placeLibre(a) {
    const c = C()[a];
    for (let rayon = 4; rayon <= 80; rayon += 4) for (let k = 0; k < 16; k++) {
      const t = (k / 16) * 2 * Math.PI, x = c.x + rayon * Math.cos(t), y = c.y + rayon * Math.sin(t);
      const essai = { ...D, [a]: { ...D[a], x: x / cadre.w, y: y / cadre.h } }, E = enPx(essai, cadre.w, cadre.h);
      if (!faute(E, a, cadre)) return { x: x / cadre.w, y: y / cadre.h };
    }
    return null;
  }
  // LE DOIGT LEVÉ SUR UN BOUTON LE PRESSE (29 déc. 2026) : juste après un glissé, le navigateur avalait parfois le clic du toucher suivant, et
  // « Terminé » ou « Passe » ne faisait rien. Le vrai clic est retenu : il ne presse pas deux fois, ni ce qu'il y a sous l'écran qui se ferme.
  P.addEventListener('touchend', ev => {
    const b = ev.target.closest('[data-sgb]'), q = ev.changedTouches[0], la = b && q && document.elementFromPoint(q.clientX, q.clientY);
    if (!la || !ev.cancelable || la.closest('[data-sgb]') !== b) return;
    ev.preventDefault(); b.click();
  }, { passive: false });
  P.addEventListener('click', ev => {
    const b = ev.target.closest('[data-sgb]');
    if (!b) return;
    const q = b.dataset.sgb;
    if ((q === 'plus' || q === 'moins') && choisi) {
      const avant = D[choisi].d;
      D[choisi].d = Math.min(BOUTON.max, Math.max(BOUTON.min, avant + (q === 'plus' ? BOUTON.pas : -BOUTON.pas)));
      if (faute(C(), choisi, cadre)) D[choisi].d = avant;   // grandi sur un voisin ou hors de l'écran : il ne grandit pas
    } else if (q === 'action' && choisi && b.dataset.v !== choisi) {
      // l'échange : le rond choisi prend l'action touchée, et celui qui l'avait prend la sienne (leurs places et leurs tailles)
      const v = b.dataset.v;
      [D[choisi], D[v]] = [D[v], D[choisi]];
      choisi = v;
    } else if (q === 'origine') { D = JSON.parse(JSON.stringify(dOrigine)); choisi = null; o.garder(null); }
    else if (q === 'fini') { fermer(true); return; }
    peindre();
  });
  const touche = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fermer(true); } };
  window.addEventListener('keydown', touche, true);
  function fermer(garder) {
    window.removeEventListener('keydown', touche, true);
    P.remove(); racine.classList.remove('sgb-en-cours');
    if (garder) {
      // pareille à l'origine : rien n'est gardé (sans réglage, rien ne change à l'écran)
      const pareil = ACTIONS.every(a => ['x', 'y', 'd'].every(k => Math.abs(D[a][k] - dOrigine[a][k]) < 0.002)) && ['x', 'y'].every(k => Math.abs(D.manche[k] - dOrigine.manche[k]) < 0.002);
      o.garder(pareil ? null : D);
    }
    o.fini();
  }
  peindre();
  P.querySelector('[data-sgb="fini"]').focus();
}
