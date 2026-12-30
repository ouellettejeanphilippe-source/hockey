// Le contexte de travail est réservé au cadre. Le résultat peut être mis en cache par palette.
export function teinter(ctx, fiche, cadre, masque, couleurs = fiche.colors) {
  const { width: w, height: h } = fiche;
  const rgb = hex => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error('Couleur attendue en #RRGGBB');
    return hex.slice(1).match(/../g).map(v => parseInt(v, 16));
  };
  const ecarts = fiche.colors.map((origine, i) => {
    const base = rgb(origine);
    return rgb(couleurs[i] ?? origine).map((v, j) => v - base[j]);
  });
  ctx.canvas.width = w;
  ctx.canvas.height = h;
  ctx.drawImage(masque, 0, 0, w, h);
  const m = ctx.getImageData(0, 0, w, h).data;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(cadre, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < m.length; i += 4) {
    if (!image.data[i + 3]) continue;
    for (let j = 0; j < 3; j++) {
      image.data[i + j] += (m[i] * ecarts[0][j] + m[i + 1] * ecarts[1][j] + m[i + 2] * ecarts[2][j]) / 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

export function composer(ctx, fiche, { cadre, photo, logo, textes, couleurs = fiche.colors, encres = {}, foyer = fiche.foyer ?? [0.5, 0.5] }) {
  const { width: w, height: h, logo: l } = fiche;
  const couleur = c => typeof c === 'number' ? couleurs[c] ?? fiche.colors[c] : c;
  ctx.save();
  ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h);
  ctx.clearRect(0, 0, w, h);
  if (photo) {
    ctx.fillStyle = fiche.fond ?? "#acc5d7"; ctx.fillRect(0, 0, w, h);
    const [x, y, a, b] = fiche.photo;
    const u = photo.naturalWidth || photo.width, v = photo.naturalHeight || photo.height;
    const k = Math.max(a / u, b / v);
    const pos = (longueur, taille, f) => Math.max(longueur - taille, Math.min(0, longueur / 2 - taille * f));
    ctx.drawImage(photo, x + pos(a, k*u, foyer[0]), y + pos(b, k*v, foyer[1]), k*u, k*v);
  }
  ctx.drawImage(cadre, 0, 0, w, h);
  if (logo) {
    const u = logo.naturalWidth || logo.width, v = logo.naturalHeight || logo.height;
    const k = Math.min(l.w / u, l.w * 2 / (3 * v));
    if (l.halo) { ctx.shadowColor = l.halo; ctx.shadowBlur = 3; }
    ctx.drawImage(logo, l.x - u*k/2, l.y - v*k/2, u*k, v*k);
    ctx.shadowBlur = 0;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const a of fiche.labels) {
    let s = String(textes[a.key] ?? "").trim().normalize("NFC");
    if (!s) continue;
    if (a.spaced) s = [...s].join(' ');
    ctx.font = a.h + 'px "' + a.font + '"';
    function ligne(t, x, y, largeur, angle, encre) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle * Math.PI / 180);
      ctx.transform(1, 0, Math.tan((a.sk || 0) * Math.PI / 180), 1, 0, 0);
      const mesures = ctx.measureText(t);
      const avance = Math.max(1, mesures.width);
      if (a.fit) {
        const titre = a.fit === 'titre';
        const lettres = Array.from(t);
        const taille = lettres.reduce((s, ch) => s + ctx.measureText(ch).width, 0);
        const pas = Math.max(0, Math.min((largeur - taille) / Math.max(1, lettres.length - 1), a.h * (a.tracking ?? (titre ? .085 : .19))));
        const suivi = pas > .3 && lettres.length > 1;
        const total = suivi ? taille + pas * (lettres.length - 1) : avance;
        const sx = Math.min(titre ? 1.05 : 1.02, largeur / total);
        const sy = Math.min(1, .72 * a.h / Math.max(1, mesures.actualBoundingBoxAscent));
        ctx.scale(sx, sy);
        if (Number.isInteger(a.fond) && encres[a.key] == null) {
          const [r,g,b] = couleur(a.fond).slice(1).match(/../g).map(x => parseInt(x,16));
          encre = .26*r + .60*g + .14*b > 149 ? '#10151f' : '#fff';
        }
        if (a.metal) {
          const g = ctx.createLinearGradient(0, -a.h * .77, 0, a.h * .08);
          a.metal.forEach((c,i) => g.addColorStop(i/(a.metal.length-1),c));
          ctx.fillStyle = g;
        } else ctx.fillStyle = couleur(encre);
        function imprimer(t, x) {
          if (a.bord) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = a.trait || 2;
            ctx.strokeStyle = a.bord;
            ctx.strokeText(t,x,0);
          }
          ctx.fillText(t,x,0);
        }
        if (suivi) {
          let pos = -total / 2;
          for (const ch of lettres) {
            const largeurLettre = ctx.measureText(ch).width;
            imprimer(ch, pos + largeurLettre / 2);
            pos += largeurLettre + pas;
          }
        } else imprimer(t, 0);
      } else {
        ctx.scale(largeur / avance, 1);
        ctx.fillStyle = couleur(encre);
        ctx.fillText(t, 0, 0);
      }
      ctx.restore();
    }
    const encre = encres[a.key] ?? a.c;
    if (!a.arc) ligne(s, a.x, a.y, a.w, a.rot, encre);
    else {
      const lettres = [...s];
      const avances = lettres.map(ch => a.proportionnel ? ctx.measureText(ch).width + a.h * .045 : 1);
      const total = avances.reduce((s, n) => s + n, 0);
      let curseur = 0;
      lettres.forEach((ch, i) => {
        const pas = a.w * avances[i] / total;
        const t = (2*curseur + pas)/a.w - 1;
        curseur += pas;
        const x = a.x + t*a.w/2, y = a.y + t*t*a.arc;
        ligne(ch, x+2, y+4, pas, t*10, a.shadow);
        ligne(ch, x, y, pas, t*10, encre);
      });
    }
  }
  ctx.restore();
}
