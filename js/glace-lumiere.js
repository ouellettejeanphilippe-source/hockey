/*
 * LA LUMIÈRE, L'USURE ET LES COUPS (JP, 24 déc. 2026 : *je veux que ça feel plus qualité à tous les niveaux*). Trouvé en jouant
 * au format téléphone : une glace également blanche, sans rien dessus ; un trou noir sous les gradins de près ; un coup
 * qui secoue l'écran pareil dans tous les sens. Rien du moteur ici : que de l'image, et rien de neuf pour qui a demandé
 * moins de mouvement.
 *
 *   L'ÉCLAIRAGE   des plafonniers se reflètent dans la glace, qui s'assombrit vers la bande. Peint une fois, avec la surface.
 *   L'USURE       les lames marquent la glace où l'on a vraiment patiné ; elle s'use au fil de la période, l'entracte la refait.
 *   LE COUP       la caméra part du côté du coup et revient en s'amortissant (`ebranlement`).
 */
export const LUMIERE = { bord: 'rgba(38,74,118,0.26)', coeur: 0.62, lampe: 'rgba(255,255,255,0.55)', rayon: 3.1, reflet: 0.13, refletHaut: 0.55, refletBande: 2.2 };
/* Sur la surface de la glace, un canevas de `w` × `h`, `n` px par mètre : jamais hors de ce qui est déjà peint. */
export function eclairer(g, w, h, n, lieu = {}) {
  g.save(); g.globalCompositeOperation = 'source-atop';
  // l'ombre vers la bande : une ellipse claire au cœur, étirée aux proportions de la glace
  g.save(); g.translate(w / 2, h / 2); g.scale(w / 2, h / 2);
  const o = g.createRadialGradient(0, 0, LUMIERE.coeur, 0, 0, 1.3); o.addColorStop(0, 'rgba(38,74,118,0)'); o.addColorStop(1, lieu.bord || LUMIERE.bord);
  g.fillStyle = o; g.fillRect(-1, -1, 2, 2); g.restore();
  const r = LUMIERE.rayon * n, colonnes = w > h ? 5 : 2, rangs = w > h ? 2 : 5;
  for (let i = 0; i < colonnes; i++) for (let k = 0; k < rangs; k++) {
    g.save(); g.translate((i + 0.5) * w / colonnes, (k + 0.5) * h / rangs); g.scale(1, 0.62);
    const l = g.createRadialGradient(0, 0, 0, 0, 0, r); l.addColorStop(0, lieu.lampe || LUMIERE.lampe); l.addColorStop(0.45, lieu.reflet || 'rgba(255,255,255,0.22)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
  }
  // LA FUMÉE du vieux forum : des nappes chaudes, peintes une fois avec le reste ; mobile, elle coûtait une image sur vingt
  if (lieu.air === 'fumee') { g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) {
    const x = (i * 0.6180339887 % 1) * w, y = (i * 0.7548776662 % 1) * h, r = (5 + i % 4) * n, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(255,226,170,0.15)'); d.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  } }
  g.restore();
}

export const USURE = { vite: 1.5, pas: 0.12, saut: 1.5, ecart: 0.13, creux: 'rgba(104,146,184,0.13)', frein: 'rgba(255,255,255,0.32)' };   // 0,30 et 0,75 jusqu'au 24 déc. 2026 (JP : *traces de patins moins visibles*)   // `vite` m/s au moins ; un trait tous les `pas` m ; plus de `saut` m d'un coup, il a été déplacé
/*
 * Ce que ses lames viennent de tracer depuis `avant` ({ x, y }, ou rien) : { ici, traits: [[x1, y1, x2, y2], …], frein }. Deux
 * lames, l'une après l'autre selon la foulée ; en freinant, les deux, de travers et blanches.
 */
export function tracer(s, avant) {
  const ici = { x: s.x, y: s.y };
  if (!avant) return { ici, traits: [] };
  const dx = s.x - avant.x, dy = s.y - avant.y, d = Math.hypot(dx, dy);
  if (d < USURE.pas) return { ici: avant, traits: [] };
  if (d > USURE.saut || s.auSol > 0 || Math.hypot(s.vx, s.vy) < USURE.vite) return { ici, traits: [] };
  const nx = -dy / d * USURE.ecart, ny = dx / d * USURE.ecart, lames = s.freine ? [-1, 1] : [Math.sin(2 * Math.PI * (s.foulee || 0)) < 0 ? -1 : 1];
  return { ici, frein: !!s.freine, traits: lames.map(c => [avant.x + nx * c, avant.y + ny * c, s.x + nx * c, s.y + ny * c]) };
}

/* LE COUP À LA CAMÉRA : `c` { t0, dur, amp, dx, dy } (la direction du coup à l'écran, unitaire, ou rien), à l'heure `now` : un écart en px. */
export function ebranlement(c, now) {
  const t = c ? (now - c.t0) / c.dur : 1;
  if (t < 0 || t >= 1) return { x: 0, y: 0 };
  const f = (1 - t) ** 2 * c.amp;
  if (c.dx == null) return { x: Math.sin(now / 7) * f, y: Math.cos(now / 9) * f };
  const onde = Math.cos(t * 3 * Math.PI) * f;   // pousse, dépasse au retour, se pose
  return { x: c.dx * onde, y: c.dy * onde };
}
