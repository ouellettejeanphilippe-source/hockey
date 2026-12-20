/*
 * VOIE C, LE PROTOTYPE (docs/etude-animations-glace.md) : des joueurs en 3D, en temps réel, rendus bas puis agrandis au
 * plus proche. Le modèle est fait de primitives (des capsules, des boîtes) : aucun fichier téléchargé, aucune licence. Les
 * articulations sont animées en code (la foulée, la penche) : c'est ce qu'un squelette de Mixamo ou de Quaternius
 * remplacerait. Le matériau a trois tons (`MeshToonMaterial`), le contour est une coque inversée noire.
 */
import * as THREE from 'three';

const q = new URLSearchParams(location.search);
const FIN = Number(q.get('fin') || 1.5);       // pixels CSS par pixel de rendu
const CONTOUR = q.get('contour') !== '0';
const TRICHE = Number(q.get('triche') ?? 0.6);   // rad : le joueur basculé vers la caméra, comme les sprites des jeux 16 bits (0 : la vraie plongée)
const PLONGEE = 0.45;                          // rad depuis la verticale, celle du jeu
const K = 20;                                  // px CSS par mètre, l'échelle du jeu au téléphone

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1 / FIN);
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x0a0b0e);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();

/* ---------- les matières : trois tons, et le contour ---------- */
const rampe = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]), 3, 1);
rampe.magFilter = rampe.minFilter = THREE.NearestFilter; rampe.needsUpdate = true;
const matieres = new Map();
const mat = c => { if (!matieres.has(c)) matieres.set(c, new THREE.MeshToonMaterial({ color: c, gradientMap: rampe })); return matieres.get(c); };
const NOIR = new THREE.MeshBasicMaterial({ color: 0x101014, side: THREE.BackSide });
const lumiere = new THREE.DirectionalLight(0xffffff, 2.2); lumiere.position.set(-6, 14, 8); scene.add(lumiere);
scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x8090a0, 1.1));

/* Une pièce : la forme, sa matière, et sa coque noire un peu plus grosse (le contour posé dehors). */
function piece(geo, couleur, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat(couleur)); m.position.set(x, y, z); parent.add(m);
  if (CONTOUR) { const c = new THREE.Mesh(geo, NOIR); c.scale.setScalar(1.12); m.add(c); }
  return m;
}
const capsule = (r, l) => new THREE.CapsuleGeometry(r, l, 2, 8);
const boite = (x, y, z) => new THREE.BoxGeometry(x, y, z);

/* ---------- le joueur ---------- */
function joueur(couleurs, gardien = false) {
  const { chandail, epaule, pantalon, casque } = couleurs;
  const racine = new THREE.Group(), vue = new THREE.Group();
  vue.add(racine); vue.rotation.x = -TRICHE;   // la triche : le corps basculé loin de la caméra autour des patins, il se dresse à l'écran ; la glace ne bouge pas
  const bassin = new THREE.Group(); bassin.position.y = gardien ? 0.62 : 0.82; racine.add(bassin);
  piece(capsule(0.2, 0.08), pantalon, bassin).scale.set(1.25, 1, 1);
  const torse = new THREE.Group(); bassin.add(torse);
  piece(capsule(gardien ? 0.27 : 0.23, 0.3), chandail, torse, 0, 0.32, 0).scale.set(1.15, 1, 0.85);
  piece(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 10), epaule, torse, 0, 0.5, 0).scale.set(1.12, 1, 0.82);
  const tete = piece(new THREE.SphereGeometry(gardien ? 0.15 : 0.16, 10, 8), casque, torse, 0, 0.72, 0.02);
  piece(new THREE.SphereGeometry(0.09, 8, 6), gardien ? 0xf2f4f7 : 0xe8c39e, tete, 0, -0.02, 0.1);
  const jambes = [-1, 1].map(c => {
    const hanche = new THREE.Group(); hanche.position.set(c * 0.12, -0.05, 0); bassin.add(hanche);
    piece(capsule(0.1, 0.24), pantalon, hanche, 0, -0.18, 0);
    const genou = new THREE.Group(); genou.position.y = -0.38; hanche.add(genou);
    piece(capsule(gardien ? 0.14 : 0.075, 0.28), gardien ? 0xf2f4f7 : chandail, genou, 0, -0.2, gardien ? 0.05 : 0);
    piece(boite(0.1, 0.09, 0.28), 0x15161c, genou, 0, -0.4, 0.05);
    return { hanche, genou, c };
  });
  const bras = [-1, 1].map(c => {
    const epau = new THREE.Group(); epau.position.set(c * 0.3, 0.46, 0); torse.add(epau);
    piece(capsule(0.065, 0.22), chandail, epau, 0, -0.16, 0);
    const coude = new THREE.Group(); coude.position.y = -0.3; epau.add(coude);
    piece(capsule(0.058, 0.18), chandail, coude, 0, -0.13, 0);
    piece(gardien && c < 0 ? new THREE.SphereGeometry(0.13, 8, 6) : gardien ? boite(0.08, 0.26, 0.2) : new THREE.SphereGeometry(0.07, 6, 5), gardien ? 0xf2f4f7 : epaule, coude, 0, -0.27, 0);
    return { epau, coude, c };
  });
  // le bâton : un manche et une lame, posés entre la main et la glace à chaque image
  const manche = piece(boite(0.035, 1, 0.035), 0x9a6a34, racine), lame = piece(boite(0.06, 0.04, 0.3), 0x1c1c22, racine);
  return { vue, racine, bassin, torse, jambes, bras, manche, lame, gardien };
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);
function entre(m, a, b) { m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.y = a.distanceTo(b); m.quaternion.setFromUnitVectors(HAUT, B.copy(b).sub(a).normalize()); }

/* La pose d'une image : la foulée (`phase` de 0 à 1), la vitesse, le virage. Ce qu'un clip d'animation ferait. */
function poser(j, phase, v, virage) {
  const s = Math.sin(phase * 2 * Math.PI), pousse = Math.min(1, v / 6);
  if (j.gardien) {
    j.bassin.position.y = 0.6; j.torse.rotation.x = 0.35;
    for (const { hanche, genou, c } of j.jambes) { hanche.rotation.set(-0.5, 0, c * 0.35); genou.rotation.x = 0.9; }
    for (const { epau, coude, c } of j.bras) { epau.rotation.set(-0.7, 0, c * 0.6); coude.rotation.x = -0.6; }
  } else {
    j.bassin.position.y = 0.78 - 0.04 * Math.abs(s) * pousse;
    j.torse.rotation.set(0.55 + 0.1 * pousse, 0.15 * s * pousse, 0);
    j.racine.rotation.z = 0;
    for (const { hanche, genou, c } of j.jambes) {
      const p = Math.max(0, s * c) * pousse;        // la jambe qui pousse : dehors et derrière, tendue
      hanche.rotation.set(-0.5 + 0.9 * p, 0, c * 0.6 * p);
      genou.rotation.x = 0.9 - 0.7 * p;
    }
    for (const { epau, coude, c } of j.bras) { epau.rotation.set(-1.0 - 0.15 * s * c, 0, c * 0.25); coude.rotation.x = -0.5; }
  }
  // la penche : tout le corps couché vers le centre du virage
  j.bassin.rotation.z = -virage * 0.06 * v;
  // le bâton : de la main au repos jusqu'à la glace, un mètre devant, du côté de la main
  j.racine.updateMatrixWorld(true);
  j.bras[1].coude.children[1].getWorldPosition(A); j.racine.worldToLocal(A);
  B.set(0.25 + 0.1 * s, 0.03, j.gardien ? 0.55 : 1.0);
  entre(j.manche, A, B); j.lame.position.set(B.x - 0.08, 0.03, B.z); j.lame.rotation.y = 0.2;
}

/* ---------- la glace ---------- */
function glace() {
  const c = document.createElement('canvas'); c.width = 260; c.height = 600;
  const g = c.getContext('2d'); g.fillStyle = '#eef3f7'; g.fillRect(0, 0, 260, 600);
  const m = 10;   // px de texture par mètre
  g.fillStyle = '#d0021b'; g.fillRect(0, 298, 260, 4);
  g.fillStyle = '#1f4fbf'; g.fillRect(0, 300 - 75, 260, 5); g.fillRect(0, 300 + 70, 260, 5);
  g.strokeStyle = '#1f4fbf'; g.lineWidth = 2; g.beginPath(); g.arc(130, 300, 4.5 * m, 0, 7); g.stroke();
  g.strokeStyle = '#d0021b'; for (const y of [60, 540]) for (const x of [60, 200]) { g.beginPath(); g.arc(x, y, 4.5 * m, 0, 7); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(26, 60), new THREE.MeshLambertMaterial({ map: t }));
  p.rotation.x = -Math.PI / 2; scene.add(p);
}
glace();

/* ---------- la caméra du jeu : orthographique, plongée de 26°, 20 px CSS par mètre ---------- */
function camera(cx = 0, cz = 0, k = K, w = innerWidth, h = innerHeight) {
  const cam = new THREE.OrthographicCamera(-w / 2 / k, w / 2 / k, h / 2 / k, -h / 2 / k, 0.1, 200);
  cam.position.set(cx, 60 * Math.cos(PLONGEE), cz + 60 * Math.sin(PLONGEE)); cam.lookAt(cx, 0, cz);
  return cam;
}

const ROUGE = { chandail: 0xc8102e, epaule: 0xf4f4f4, pantalon: 0x3a0812, casque: 0xc8102e };
const BLANC = { chandail: 0xf4f4f4, epaule: 0x1f4fbf, pantalon: 0x1f2230, casque: 0x1f4fbf };

if (q.has('planche')) {
  // 8 directions × 4 temps à l'échelle du jeu, en haut ; 3 directions × 2 temps grossies, en bas
  const tous = [];
  for (let d = 0; d < 8; d++) for (let p = 0; p < 4; p++) {
    const j = joueur(ROUGE); scene.add(j.vue);
    j.vue.position.set(-8.4 + d * 2.4, 0, -12 + p * 2.6); j.racine.rotation.y = d * Math.PI / 4;
    poser(j, p / 4, 7, 0); tous.push(j);
  }
  for (let d = 0; d < 3; d++) for (let p = 0; p < 2; p++) {
    const j = joueur(d === 2 ? BLANC : ROUGE); scene.add(j.vue);
    j.vue.position.set(-2.4 + d * 2.4, 0, 12 + p * 2.6); j.racine.rotation.y = [0, 3, 6][d] * Math.PI / 4;
    poser(j, p / 2 + 0.25, 7, 0);
  }
  const W = innerWidth, H = innerHeight;
  const haut = camera(0, -8.2, K, W, H / 2), bas = camera(0, 13.3, K * 2.5, W, H / 2);
  renderer.setScissorTest(true);
  const dessiner = () => {
    renderer.setViewport(0, H / 2, W, H / 2); renderer.setScissor(0, H / 2, W, H / 2); renderer.render(scene, haut);
    renderer.setViewport(0, 0, W, H / 2); renderer.setScissor(0, 0, W, H / 2); renderer.render(scene, bas);
    requestAnimationFrame(dessiner);
  };
  dessiner();
} else {
  // 10 patineurs qui tournent sur des ovales, 2 gardiens qui glissent devant leur filet
  const joueurs = [];
  for (let i = 0; i < 10; i++) {
    const j = joueur(i < 5 ? ROUGE : BLANC); scene.add(j.vue);
    joueurs.push({ j, r: 3 + (i % 5) * 1.5, vit: 5 + (i % 3), t0: i * 0.7, sens: i % 2 ? 1 : -1, phase: Math.random() });
  }
  const gardiens = [joueur(ROUGE, true), joueur(BLANC, true)];
  gardiens.forEach((g, i) => { scene.add(g.vue); g.vue.position.set(0, 0, i ? -13 : 13); g.racine.rotation.y = i ? 0 : Math.PI; });
  const cam = camera(0, 0);
  let avant = performance.now(), n = 0, somme = 0, pire = 0;
  const boucle = now => {
    const dt = Math.min(0.05, (now - avant) / 1000); avant = now;
    if (now > 1500 && n < 300) { n++; somme += dt; pire = Math.max(pire, dt); }
    if (n === 300) {
      window.__resultat = { ms: +(somme / 300 * 1000).toFixed(2), pire: +(pire * 1000).toFixed(1), appels: renderer.info.render.calls, triangles: renderer.info.render.triangles, rendu: [renderer.domElement.width, renderer.domElement.height], gpu: (() => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?'; })() };
      n++;
    }
    const t = now / 1000;
    for (const p of joueurs) {
      const w = p.sens * p.vit / p.r, a = p.t0 + w * t;
      const x = Math.cos(a) * p.r * 0.8, z = Math.sin(a) * p.r * 1.6;
      p.j.vue.position.set(x, 0, z);
      p.j.racine.rotation.y = Math.atan2(-Math.sin(a) * p.sens * 0.8, Math.cos(a) * p.sens * 1.6);
      p.phase = (p.phase + dt * (1.5 + p.vit * 0.12)) % 1;
      poser(p.j, p.phase, p.vit, w);
    }
    gardiens.forEach((g, i) => { g.vue.position.x = Math.sin(t * 1.3 + i) * 1.2; poser(g, 0, 0, 0); });
    renderer.render(scene, cam);
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
}
