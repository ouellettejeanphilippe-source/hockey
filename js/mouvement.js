/**
 * LE MOUVEMENT DE L'INTERFACE (S77) — les chiffres qui se comptent.
 *
 * JP : *Interface plus premium, cherche sur le Web pour images
 * d'inspiration*. Ce qui sépare un tableur d'un jeu de gestion à la Football
 * Manager, ce n'est pas qu'un chiffre soit juste : c'est qu'on le VOIE
 * changer. Le plafond qui descend à la signature, les points et le rang
 * d'une journée à l'autre, la fiche du bilan qui se compte. Balatro le fait
 * avec un ressort — la courbe dépasse un peu sa cible et revient — et c'est
 * ce qui donne du poids à un nombre : cubic-bezier(0.34, 1.56, 0.64, 1),
 * 400 ms, rien du tout sous `prefers-reduced-motion`.
 *
 * LE TEXTE DU DOM EST TOUJOURS LE VRAI CHIFFRE. L'animation ne touche jamais
 * `textContent` : elle écrit la valeur de passage dans `data-compte-vu`, que
 * la feuille de style peint PAR-DESSUS (::after) pendant que le vrai texte
 * est rendu transparent (`-webkit-text-fill-color`, qui ne bouge pas la
 * boîte). La raison est mesurable : le test de fumée lit le plafond entre
 * deux signatures pour décider la suivante, et un lecteur d'écran lit ce qui
 * est écrit — un chiffre à mi-course leur mentirait à tous les deux.
 *
 * Deux façons de brancher un chiffre, et aucune ne demande au contrôleur de
 * savoir qu'une animation existe :
 *   - `data-compte-suivi` dans la coquille (index.html) : le texte est
 *     surveillé, chaque changement se compte depuis la valeur d'avant
 *     (le plafond restant de la barre du haut) ;
 *   - `data-compte="clé"` dans un gabarit refait à chaque rendu (une tuile de
 *     l'écran de saison, la fiche du bilan) : `animerComptes(racine)` compte
 *     depuis la dernière valeur vue sous la même clé, ou depuis
 *     `data-compte-depart` la première fois.
 */

import { mouvementReduit as reduit, vibrer as vibrerLeTelephone } from './util.js';

const DUREE = 400;

/* Le mouvement réduit coupe tout : le chiffre final s'affiche tout de suite. */

/*
 * LA COURBE DU RESSORT, la même que `--e-ressort` dans style.css : une
 * cubique de Bézier (0, 0) (0,34, 1,56) (0,64, 1) (1, 1). On cherche le `t`
 * dont l'abscisse vaut la fraction de temps écoulée (Newton, quatre pas
 * suffisent à cette précision), et on rend son ordonnée — qui dépasse 1 un
 * moment, c'est le rebond.
 */
const X1 = 0.34, Y1 = 1.56, X2 = 0.64, Y2 = 1;
const bez = (t, a, b) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
const dBez = (t, a, b) => 3 * (1 - t) * (1 - t) * a + 6 * (1 - t) * t * (b - a) + 3 * t * t * (1 - b);
function ressort(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let t = x;
  for (let i = 0; i < 4; i++) {
    const d = dBez(t, X1, X2);
    if (Math.abs(d) < 1e-6) break;
    t -= (bez(t, X1, X2) - x) / d;
  }
  return bez(Math.min(1, Math.max(0, t)), Y1, Y2);
}

/*
 * LIRE UN CHIFFRE DANS SON TEXTE : « $73.9M », « 32e », « 18 », « −4 ».
 * On garde ce qui l'entoure et son nombre de décimales, pour réécrire la
 * valeur de passage dans le même costume. Un texte sans chiffre rend null :
 * il ne se compte pas.
 */
function lire(texte) {
  const m = /^(.*?)(-?\d+(?:[.,]\d+)?)(.*)$/s.exec(String(texte || '').trim());
  if (!m) return null;
  const brut = m[2];
  const sep = brut.includes(',') ? ',' : '.';
  const dec = (brut.split(/[.,]/)[1] || '').length;
  return { avant: m[1], n: Number(brut.replace(',', '.')), dec, sep, apres: m[3] };
}
const ecrire = (l, v) => `${l.avant}${v.toFixed(l.dec).replace('.', l.sep)}${l.apres}`;

/* Les animations en cours, par élément : une nouvelle valeur remplace l'ancienne course. */
const courses = new WeakMap();

function compter(el, de, l) {
  const a = l.n;
  const prec = courses.get(el);
  if (prec) cancelAnimationFrame(prec);
  if (reduit() || de === a || !Number.isFinite(de)) { finir(el); return; }
  const t0 = performance.now();
  const pas = maintenant => {
    const x = Math.min(1, (maintenant - t0) / DUREE);
    if (x >= 1 || !el.isConnected) { finir(el); return; }
    el.dataset.compteVu = ecrire(l, de + (a - de) * ressort(x));
    courses.set(el, requestAnimationFrame(pas));
  };
  el.dataset.compteVu = ecrire(l, de);
  courses.set(el, requestAnimationFrame(pas));
}
function finir(el) {
  courses.delete(el);
  delete el.dataset.compteVu;
}

/* La dernière valeur vue sous chaque clé : un gabarit refait chaque jour
   compte depuis hier, pas depuis zéro. */
const memoire = new Map();

/**
 * Compte chaque `[data-compte]` de `racine` depuis sa dernière valeur vue.
 * À appeler après un `innerHTML`. Sans valeur connue, `data-compte-depart`
 * dit d'où partir (0 pour une fiche qui se révèle) ; sans lui, rien ne bouge.
 */
export function animerComptes(racine) {
  if (!racine || typeof racine.querySelectorAll !== 'function') return;
  for (const el of racine.querySelectorAll('[data-compte]')) {
    const l = lire(el.textContent);
    if (!l) continue;
    const cle = el.dataset.compte;
    const depart = el.dataset.compteDepart;
    const de = memoire.has(cle) ? memoire.get(cle) : (depart != null ? Number(depart) : l.n);
    memoire.set(cle, l.n);
    compter(el, de, l);
  }
}

/**
 * Surveille le texte d'un élément de la coquille et compte chaque changement.
 * Le contrôleur continue d'écrire `textContent` comme avant ; c'est le
 * changement lui-même qui se voit.
 */
function suivreChiffre(el) {
  if (!el || el._compteSuivi || typeof MutationObserver !== 'function') return;
  el._compteSuivi = true;
  let dernier = lire(el.textContent);
  new MutationObserver(() => {
    const l = lire(el.textContent);
    // Le contrôleur réécrit le plafond à CHAQUE rendu, même inchangé : un
    // texte identique ne doit pas couper le compte en cours.
    if (l && dernier && l.n === dernier.n && l.avant === dernier.avant && l.apres === dernier.apres) return;
    // Un costume qui change (le signe, l'unité) ne se compte pas : il se lit.
    const meme = l && dernier && l.avant === dernier.avant && l.apres === dernier.apres;
    if (meme) compter(el, dernier.n, l);
    else finir(el);
    dernier = l;
  }).observe(el, { childList: true, characterData: true, subtree: true });
}

// LA COQUILLE DÉCLARE SES CHIFFRES : ce qui porte `data-compte-suivi` dans
// index.html est branché dès le chargement du module. Garde pour Node : les
// scripts de mesure importent js/saison.js, qui importe ce module.
if (typeof document !== 'undefined') {
  for (const el of document.querySelectorAll('[data-compte-suivi]')) suivreChiffre(el);
}

/*
 * LES PALIERS DU JUS (V23 G, docs/refonte-v23.md § G ; JP : *du juice, mais sport et dramatique*). Trois paliers, et
 * rien d'autre : l'ordinaire (un jour sans choix, un onglet) ne vibre jamais ; le notable (une carte jouée, le dé qui
 * tombe, le banc qui s'allume) vibre un coup court ; le pic (la carte rare, le gros match gagné, le talent du coach,
 * la Coupe, le congédiement) vibre trois coups, secoue l'écran de 4 px et lâche douze particules, jamais plus. Sous
 * `prefers-reduced-motion`, rien ne bouge et rien ne vibre : l'état final tout de suite. Le DOM porte toujours le vrai
 * chiffre : le jus se pose par-dessus, il ne remplace rien.
 * Les durées sont celles de style.css (`--t-secousse`, `--t-eclat`) : le module ne fait que retirer ce qu'il a posé.
 */
// la vibration ne dépend plus de `prefers-reduced-motion` (JP, 20 déc. 2026 : « Vibration marche pas sur mobile » ; Android
// allume ce réglage avec « Supprimer les animations ») : elle ne bouge rien à l'écran ; elle passe par `vibrer` (js/util.js)
const VIBRATION = { notable: [30], pic: [30, 40, 60] };
const SECOUSSE_MS = 420, ECLAT_MS = 900, PARTICULES = 12;

/* Vibre au palier (`notable`, `pic`) ; l'ordinaire et le mouvement réduit ne vibrent pas. */
function vibrer(palier) {
  if (VIBRATION[palier]) vibrerLeTelephone(VIBRATION[palier]);
}

/** Le notable : un coup court, et c'est tout. */
export const notable = () => vibrer('notable');

/**
 * Le pic : trois coups, la secousse de 4 px sur `el` (la feuille du choix, le hub), douze particules de la couleur du
 * club qui partent de son centre. Un pic qui se répète ne s'empile pas : la secousse recommence.
 */
export function pic(el) {
  vibrer('pic');
  if (reduit() || !el || !el.isConnected) return;
  el.classList.remove('secousse');
  void el.offsetWidth;
  el.classList.add('secousse');
  setTimeout(() => el.classList.remove('secousse'), SECOUSSE_MS);
  const r = el.getBoundingClientRect();
  const p = document.createElement('span');
  p.className = 'jus-particules';
  p.setAttribute('aria-hidden', 'true');
  p.style.left = `${r.left + r.width / 2}px`;
  p.style.top = `${r.top + Math.min(r.height / 2, 160)}px`;
  p.innerHTML = Array.from({ length: PARTICULES }, (_, k) => `<i style="--k:${k}"></i>`).join('');
  document.body.appendChild(p);
  setTimeout(() => p.remove(), ECLAT_MS);
}

/*
 * D'UNE PAGE À L'AUTRE (JP, 28 déc. 2026 : *améliorer les animations encore*) : la page neuve glisse du côté d'où elle vient
 * (`sens` : 1 la droite, −1 la gauche, 0 sur place), et les deux joueurs d'un face-à-face entrent chacun par sa bande. Une
 * page refaite sans changer ne rejoue rien : l'appelant ne le demande qu'à une page neuve.
 */
export function entrerEnScene(racine, sens = 0) {
  if (reduit()) return;
  const milieu = racine.querySelector('.rn-milieu');
  if (milieu && sens) milieu.animate([{ opacity: 0, transform: `translateX(${sens * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  const une = racine.querySelector('.rn-une img');
  if (une) une.animate([{ opacity: 0, transform: 'scale(1.14)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  racine.querySelectorAll('.face-a-face img').forEach((x, i) => x.animate([{ opacity: 0, transform: `translateX(${i % 2 ? 60 : -60}px) scale(1.12)` }, { opacity: 1, transform: 'none' }], { duration: 640, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }));
}
/*
 * LE COUP D'ENVOI : les couleurs des deux clubs prennent l'écran, coupées en diagonale, leurs écussons frappent, puis les deux
 * moitiés s'ouvrent sur le match. Une seconde, sans rien retenir : le match est déjà dessous et aucun toucher n'est pris.
 * `cotes` : deux { vif, ecusson } (l'écusson en HTML), dans l'ordre où l'écran les met.
 */
export function coupDEnvoi(cotes) {
  if (reduit()) return;
  const e = document.createElement('div');
  e.className = 'coup-d-envoi';
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = cotes.map(c => `<div style="--vif:${c.vif}"><span>${c.ecusson}</span></div>`).join('');
  document.body.append(e);
  const fin = [...e.children].map((x, i) => {
    const s = i ? 1 : -1;
    x.firstElementChild.animate([{ opacity: 0, transform: 'scale(1.9)' }, { opacity: 1, transform: 'scale(0.94)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 300, delay: i * 90, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'backwards' });
    return x.animate([{ transform: 'none' }, { transform: `translate(${s * 104}%, ${s * 12}%)` }], { duration: 460, delay: 640, easing: 'cubic-bezier(0.7, 0, 0.3, 1)', fill: 'forwards' }).finished;
  });
  Promise.all(fin).then(() => e.remove());
}
/*
 * LA CARTE JOUÉE VA SUR LA GLACE : une copie de chaque carte choisie monte de ta main jusqu'à la patinoire et s'y fond. Prise
 * avant que la feuille se refasse, elle part de l'appel rendu, une fois la feuille refaite ; le match est déjà reparti dessous
 * et aucun toucher n'est pris.
 */
export function lancerLesCartes() {
  // Les juges jouent l'arrêt sans navigateur : pas d'écran, pas de vol.
  const page = typeof document === 'undefined' ? null : document;
  const couche = page?.getElementById('cartesModal'), glace = page?.querySelector('#liveModal .gl-cadre');
  if (!couche || !glace || reduit()) return () => {};
  const g = glace.getBoundingClientRect(), vols = [...couche.querySelectorAll('.cj-carte.choisie')].map(x => ({ r: x.getBoundingClientRect(), c: x.cloneNode(true) })).filter(v => v.r.width && g.width);
  return () => vols.forEach(({ r, c }, i) => {
    c.classList.add('cj-vole');
    c.inert = true;
    c.removeAttribute('data-a');
    c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    couche.append(c);
    const dx = g.left + g.width / 2 - r.left - r.width / 2, dy = g.top + g.height / 2 - r.top - r.height / 2, sens = i % 2 ? 1 : -1;
    c.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.7}px, ${dy * 0.8}px) scale(0.9) rotate(${sens * 7}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.28)`, opacity: 0 },
    ], { duration: 620, delay: i * 90, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'both' }).finished.then(() => c.remove());
  });
}
/* TA MAIN SE DISTRIBUE, à un arrêt neuf : chaque carte monte à sa place, l'une après l'autre. */
export function distribuer(racine) {
  if (reduit()) return;
  racine.querySelectorAll('.cj-carte').forEach((c, i) => c.animate([{ opacity: 0, transform: `translate(${-14 * i}px, 70px) rotate(4deg)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: Math.min(i, 6) * 55, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.15)', fill: 'backwards' }));
}
/* LA LUMIÈRE DU BUT : derrière la glace, la salle s'allume trois fois à la couleur du club qui marque, puis s'éteint. Rien ne passe devant le jeu. */
export function allumerLeBut(zone, cote) {
  if (reduit()) return;
  const e = document.createElement('i');
  e.className = `lumiere-du-but ${cote === 'A' ? 'a' : 'b'}`;
  zone.prepend(e);
  e.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.35, offset: 0.3 }, { opacity: 1, offset: 0.4 }, { opacity: 0.35, offset: 0.62 }, { opacity: 0.9, offset: 0.72 }, { opacity: 0 }], { duration: 1900, easing: 'ease-in-out' }).finished.then(() => e.remove());
}
/*
 * LA ROULETTE ROULE : par-dessus le bandeau du vestiaire sorti, une bobine de clubs défile, ralentit, et s'arrête sur lui.
 * `bandes` : [{ bg, ink, html }], les clubs qui passent. Le vrai bandeau est déjà dessous : qui n'attend pas signe tout de suite.
 */
export function rouler(bandeau, bandes) {
  if (reduit() || !bandeau) return;
  const h = bandeau.clientHeight, e = document.createElement('div');
  e.className = 'bobine';
  e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<div>${bandes.map(b => `<span style="height:${h}px;background:${b.bg};color:${b.ink}">${b.html}</span>`).join('')}</div>`;
  bandeau.append(e);
  e.firstElementChild.animate([{ transform: 'none' }, { transform: `translateY(${-h * bandes.length}px)` }], { duration: 900, easing: 'cubic-bezier(0.12, 0.7, 0.15, 1)', fill: 'forwards' }).finished.then(() => e.remove());
}
