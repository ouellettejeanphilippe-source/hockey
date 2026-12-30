/* Les rectos verticaux. Un fichier par période de deux saisons, puis les deux
 * PNG de la carte visible. La série habituelle reste en place en cas de panne. */
import { couperLeNom, esc } from './util.js';

const dossier = 'img/collections/';
const periodes = new Map(), polices = new Map(), encadrements = new Map();

function retenir(cache, cle, charger, limite = Infinity) {
  if (!cache.has(cle)) {
    if (cache.size >= limite) cache.delete(cache.keys().next().value);
    const demande = charger().catch(erreur => {
      if (cache.get(cle) === demande) cache.delete(cle);
      throw erreur;
    });
    cache.set(cle, demande);
  }
  return cache.get(cle);
}

export function impression(c, rang, graine) {
  const an = parseInt(c.saison, 10);
  if (!(an >= 1970 && an <= 2029) || !c.joueur) return '';
  const donnees = { an, rang, graine, nom: c.joueur, club: c.equipe, sigle: c.club, encres: c.encres, foyer: c.cadre };
  return `<carte-imprimee aria-hidden="true" data-fiche="${esc(JSON.stringify(donnees))}"></carte-imprimee>`;
}

// Même joueur, saison, club et édition, même dessin. Les derniers modèles
// de chaque période sont les séries spéciales. Aucun tirage du moteur.
function choisirDessin(liste, rang, graine, an) {
  const debut = rang < 1 ? 0 : rang < 3 ? 2 : liste.length - 3;
  const nombre = rang === 0 ? 4 : rang < 3 ? liste.length - 3 : 3;
  return liste[debut + ((graine + rang + an % 2) % nombre)];
}

async function chargerImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

async function chargerPolice(nom) {
  const police = new FontFace(nom, 'url("fonts/' + nom + '-latin.woff2")');
  await police.load();
  document.fonts.add(police);
}

function toile() {
  return document.createElement('canvas');
}

function encadrement(fiche, couleurs) {
  return retenir(encadrements, fiche.frame + couleurs.join(''), async () => {
    const [cadre, masque] = await Promise.all([fiche.frame, fiche.mask].map(src => chargerImage(dossier + src)));
    return teinter(toile().getContext('2d'), fiche, cadre, masque, couleurs);
  }, 16);
}

async function peindre(element) {
  const parent = element.parentElement;
  const { an, rang, graine, nom, club, sigle, encres, foyer } = JSON.parse(element.dataset.fiche);
  const annee = an - an % 2;
  const liste = await retenir(periodes, annee, async () => {
    const reponse = await fetch(dossier + annee + '.json');
    if (!reponse.ok) throw new Error('Collection indisponible');
    return reponse.json();
  });
  if (!element.isConnected) return;
  const f = choisirDessin(liste, rang, graine, an);
  const photoAction = parent.querySelector('.carton-action');
  const portrait = parent.querySelector('.carton-photo img:not(.carton-action)');
  const ecusson = parent.querySelector('.carton-club img');
  if (!ecusson || !(photoAction || portrait)) return;
  const image = async img => { img.loading = 'eager'; await img.decode(); return img; };
  const [photo, logo, cadre] = await Promise.all([
    photoAction ? image(photoAction).catch(() => image(portrait)) : image(portrait),
    image(ecusson), encadrement(f, encres),
    ...f.labels.map(a => retenir(polices, a.font, () => chargerPolice(a.font))),
  ]);
  if (!element.isConnected || element.parentElement !== parent) return;
  const [prenom, famille] = couperLeNom(nom);
  const [equipe, ville] = (club || sigle).replace(/ \(\d{4}-\d+\)$/, '').split(/ de la | de l’| de l'| du | de | d'| d’/);
  const tirage = parent.querySelector('.carton-tirage');
  const textes = {
    first: prenom.toUpperCase(), last: famille.toUpperCase(),
    player: f.labels.some(a => a.mixte) ? nom : nom.toUpperCase(),
    sigle, brand: f.brand, club: club.toUpperCase(), city: (ville || equipe).toUpperCase(),
    team: equipe.toUpperCase(), pos: parent.querySelector('.carton-pos').textContent,
    edition: tirage?.textContent || parent.querySelector('.carton-imprime').textContent,
  };
  const surface = toile();
  surface.width = f.width;
  surface.height = f.height;
  composer(surface.getContext('2d'), f, { cadre, photo, logo, textes, couleurs: encres,
    foyer: photo === portrait ? [.5, 0] : foyer || f.foyer });
  element.imprimee = true;
  element.replaceChildren(surface);
  parent.dataset.collection = f.name;
}

if (globalThis.customElements && globalThis.IntersectionObserver) {
  const proches = new IntersectionObserver(entrees => {
    for (const { target, isIntersecting } of entrees) {
      if (!isIntersecting || !target.isConnected) continue;
      proches.unobserve(target);
      peindre(target).catch(() => { /* Le carton en HTML reste entièrement jouable hors ligne. */ });
    }
  }, { rootMargin: '120px' });
  customElements.define('carte-imprimee', class extends HTMLElement {
    connectedCallback() {
      if (!this.imprimee && this.parentElement) {
        this.parentElement.removeAttribute('data-collection');
        proches.observe(this);
      }
    }
    disconnectedCallback() { proches.unobserve(this); }
  });
}

// Le contexte de travail est réservé au cadre. Le résultat peut être mis en cache par palette.
function teinter(ctx, fiche, cadre, masque, couleurs = fiche.colors) {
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

function composer(ctx, fiche, { cadre, photo, logo, textes, couleurs = fiche.colors, encres = {}, foyer = fiche.foyer ?? [0.5, 0.5] }) {
  const { width: w, height: h, logo: l } = fiche;
  const couleur = c => typeof c === 'number' ? couleurs[c] ?? fiche.colors[c] : c;
  ctx.save();
  ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h);
  ctx.clearRect(0, 0, w, h);
  if (photo) {
    ctx.fillStyle = fiche.fond ?? "#acc5d7"; ctx.fillRect(0, 0, w, h);
    const [x, y, a, b] = fiche.photo;
    const u = photo.naturalWidth || photo.width, v = photo.naturalHeight || photo.height;
    // La bande de jeu prend 6 % de la hauteur. Garder les proportions du joueur.
    const k = Math.max(a / u, b * .94 / v);
    const largeur = u * k, hauteur = v * k / .94;
    const pos = (longueur, taille, f) => Math.max(longueur - taille, Math.min(0, longueur / 2 - taille * f));
    ctx.drawImage(photo, x + pos(a, largeur, foyer[0]), y + pos(b, hauteur, foyer[1]), largeur, hauteur);
  }
  ctx.drawImage(cadre, 0, 0, w, h);
  if (logo) {
    const u = logo.naturalWidth || logo.width, v = logo.naturalHeight || logo.height;
    const k = Math.min(l.w / u, l.w * 2 * .94 / (3 * v));
    if (l.halo) { ctx.shadowColor = l.halo; ctx.shadowBlur = 3; }
    ctx.drawImage(logo, l.x - u*k/2, l.y - v*k/1.88, u*k, v*k/.94);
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
