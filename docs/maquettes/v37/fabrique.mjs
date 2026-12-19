/*
 * LES MAQUETTES DE LA V37 — l'écran du tour d'équipe de Sur table, en trois partis pris.
 *
 *   node docs/maquettes/v37/fabrique.mjs      réécrit docs/maquettes/v37-tour-{a,b,c}.html
 *
 * Un fichier par parti pris, un état par ancre (#debut, #choisie, #contact, #revirement, #adverse, #trios).
 * Le moment est vrai : Canadiens 1976-77 contre Bruins 1976-77, leurs premiers trios et leurs premières paires
 * tels que `autoRoster` les aligne, leurs nombres de table tels que `statsDeTable` les donne, et chaque chance
 * telle que le moteur la calcule (le prototype de la V37 pour le contact à soutiens). Rien n'est écrit SUR la
 * glace (JP, 18 déc. 2026 : *pas de texte par dessus le jeu*) : les visages, des anneaux, des cases teintées, des
 * traits. Les mots vont dessous.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SORTIE = path.join(ICI, '..');

/* ---------- les joueurs ---------- */
const J = {
  shutt: { n: 'Steve Shutt', c: 'Shutt', id: 8451354, role: 'AG', eq: 'A', st: 'PA 6 · MA 4 · TI 5 · FO 4 · DE 5' },
  lafleur: { n: 'Guy Lafleur', c: 'Lafleur', id: 8448624, role: 'C', eq: 'A', st: 'PA 6 · MA 6 · TI 6 · FO 5 · DE 5' },
  lemaire: { n: 'Jacques Lemaire', c: 'Lemaire', id: 8448756, role: 'AD', eq: 'A', st: 'PA 6 · MA 4 · TI 4 · FO 2 · DE 6' },
  robinson: { n: 'Larry Robinson', c: 'Robinson', id: 8450936, role: 'DG', eq: 'A', st: 'PA 3 · MA 5 · TI 5 · FO 4 · DE 6' },
  lapointe: { n: 'Guy Lapointe', c: 'Lapointe', id: 8448694, role: 'DD', eq: 'A', st: 'PA 3 · MA 4 · TI 5 · FO 5 · DE 5' },
  dryden: { n: 'Ken Dryden', c: 'Dryden', id: 8446490, role: 'G', eq: 'A' },
  mcnab: { n: 'Peter McNab', c: 'McNab', id: 8449525, role: 'AG', eq: 'B' },
  ratelle: { n: 'Jean Ratelle', c: 'Ratelle', id: 8450646, role: 'C', eq: 'B' },
  schmautz: { n: 'Bobby Schmautz', c: 'Schmautz', id: 8451204, role: 'AD', eq: 'B' },
  park: { n: 'Brad Park', c: 'Park', id: 8450206, role: 'DG', eq: 'B' },
  smith: { n: 'Rick Smith', c: 'R. Smith', id: 8451538, role: 'DD', eq: 'B' },
  cheevers: { n: 'Gerry Cheevers', c: 'Cheevers', id: 8449853, role: 'G', eq: 'B' },
};
const NOTRE = ['shutt', 'lafleur', 'lemaire', 'robinson', 'lapointe'];
const LEUR = ['mcnab', 'ratelle', 'schmautz', 'park', 'smith'];
const TRIOS = [
  { nom: '1er trio', qui: 'Shutt · Lafleur · Lemaire', j: 31 },
  { nom: '2e trio', qui: 'Houle · Mahovlich · Cournoyer', j: 92 },
  { nom: '3e trio', qui: 'Lambert · Risebrough · Tremblay', j: 100 },
  { nom: '4e trio', qui: 'Gainey · Jarvis · Wilson', j: 100 },
];
const PAIRES = [
  { nom: '1re paire', qui: 'Robinson · Lapointe', j: 58 },
  { nom: '2e paire', qui: 'Savard · Nyrop', j: 100 },
  { nom: '3e paire', qui: 'Bouchard · Chartraw', j: 100 },
];

/* ---------- les états : où chacun est, ce qu'il a fait ---------- */
// La glace : 13 colonnes, 23 rangées ; tu attaques vers le haut (le filet des Bruins à la rangée 1, le tien à la 21).
const POS_DEBUT = { shutt: [11, 2], lafleur: [12, 6], lemaire: [11, 10], robinson: [16, 3], lapointe: [15, 9], mcnab: [13, 10], ratelle: [10, 6], schmautz: [10, 3], park: [7, 4], smith: [7, 8] };
const POS_CHOISIE = { ...POS_DEBUT, shutt: [9, 2], robinson: [14, 4] };
const POS_CONTACT = { ratelle: [12, 6], lemaire: [11, 7], shutt: [11, 5], park: [10, 8], lafleur: [14, 6], robinson: [16, 4], lapointe: [16, 8], mcnab: [9, 9], schmautz: [9, 3], smith: [7, 6] };
const POS_ADVERSE = { ...POS_CHOISIE, schmautz: [12, 2], ratelle: [13, 5], mcnab: [14, 9] };
const POS_TRIOS = { shutt: [10, 3], lafleur: [11, 6], lemaire: [10, 9], robinson: [14, 4], lapointe: [14, 8], mcnab: [12, 3], ratelle: [12, 6], schmautz: [12, 9], park: [16, 4], smith: [16, 8] };

const ETATS = {
  debut: {
    titre: 'Le début de ton tour', pos: POS_DEBUT, rondelle: 'lapointe', tour: 6, a: 'A',
    joue: {}, actif: null,
    ligne: ['Ton tour · 6 sur 14', 'Cinq à jouer. Le sûr d\'abord, le pari ensuite.'],
  },
  choisie: {
    titre: 'Lapointe choisi : ses gestes sûrs, ses paris', pos: POS_CHOISIE, rondelle: 'lapointe', tour: 6, a: 'A',
    joue: { robinson: 'patin', shutt: 'patin' }, actif: 'lapointe',
    cases: true, lignes: [['lapointe', 'lafleur', 83], ['lapointe', 'lemaire', 67], ['lapointe', 'shutt', 58]], esquive: [13, 9],
    risque: ['lafleur', 'lemaire'],
    ligne: ['Lapointe · porteur · PA 3 · MA 4', 'Raté : ton tour finit, Lafleur et Lemaire ne joueront pas.'],
    gestes: [
      { quoi: 'Patiner', det: '3 pas, aucun bâton collé', sur: true },
      { quoi: 'Passer à Lafleur', pct: 83 },
      { quoi: 'Passer à Lemaire', pct: 67 },
      { quoi: 'Passer à Shutt', pct: 58 },
      { quoi: 'Patiner près de McNab', det: 'esquive', pct: 67 },
    ],
  },
  contact: {
    titre: 'Le contact : ses soutiens, ses trois issues', pos: POS_CONTACT, rondelle: 'ratelle', tour: 7, a: 'A',
    joue: { lafleur: 'patin' }, actif: 'shutt', cible: 'ratelle', soutiens: ['lemaire'], nuisent: [],
    risque: ['robinson', 'lapointe', 'lemaire'],
    issues: [58, 14, 28],
    ligne: ['Shutt frappe Ratelle · FO 4 +1 soutien c. FO 3', 'Raté : ton tour finit, Lemaire, Robinson et Lapointe ne joueront pas.'],
    gestes: [
      { quoi: 'Frapper Ratelle', det: '+1 : Lemaire', issues: [58, 14, 28] },
      { quoi: 'Lemaire le frappe', det: '+1 Shutt, −1 Park', issues: [28, 14, 58] },
      { quoi: 'Lemaire le harponne', det: 'DE 6 c. MA 5', pct: 75 },
    ],
  },
  revirement: {
    titre: 'Le revirement : ton tour coupé, ce qui est perdu', pos: { ...POS_CHOISIE, schmautz: [9, 3] }, rondelle: 'schmautz', tour: 6, a: 'A',
    joue: { robinson: 'patin', shutt: 'patin', lapointe: 'rate' }, perdus: ['lafleur', 'lemaire'], actif: null,
    trait: ['lapointe', 'schmautz'],
    ligne: ['Revirement · Schmautz intercepte', 'Lapointe à Shutt, 58 % : le dé dit 2. Lafleur et Lemaire n\'ont pas joué.'],
  },
  adverse: {
    titre: 'Leur tour, pendant que tu regardes', pos: POS_ADVERSE, rondelle: 'schmautz', tour: 6, a: 'B',
    joue: { schmautz: 'patin', ratelle: 'patin' }, actif: 'mcnab', trait: ['mcnab', 'lapointe'],
    ligne: ['Leur tour · 3 sur 5', 'McNab frappe Lapointe : 42 %.'],
  },
  trios: {
    titre: 'Le changement de trio, au début du tour', pos: POS_TRIOS, rondelle: 'lafleur', tour: 8, a: 'A',
    joue: {}, actif: null, fatigues: ['shutt', 'lafleur', 'lemaire'],
    ligne: ['Ton tour · 8 sur 14 · après la mise au jeu', 'Ton 1er trio est à 31 de jambes. Change avant ton premier geste.'],
  },
};

/* ---------- la glace ---------- */
const COLS = 13, RANGS = 23;
const xy = ([r, c]) => [((c + 0.5) / COLS) * 100, ((r + 0.5) / RANGS) * 100];
function glace(e, parti) {
  const P = { ...e.pos, dryden: [21, 6], cheevers: [1, 6] };
  const out = [];
  // Les cases où Lapointe peut patiner : teintées, sans chiffre.
  if (e.cases) {
    const [r0, c0] = P[e.actif];
    for (let r = r0 - 3; r <= r0 + 3; r++) for (let c = c0 - 3; c <= c0 + 3; c++) {
      const dr = Math.abs(r - r0), dc = Math.abs(c - c0);
      const cout = Math.min(dr, dc) * 1.5 + Math.abs(dr - dc);
      if (!cout || cout > 3 || c < 0 || c >= COLS) continue;
      if (Object.values(P).some(([pr, pc]) => pr === r && pc === c)) continue;
      const esq = e.esquive && Math.abs(r - P.mcnab[0]) <= 1 && Math.abs(c - P.mcnab[1]) <= 1;
      out.push(`<i class="case${esq ? ' de' : ''}" style="--r:${r};--c:${c}"></i>`);
    }
  }
  // Les traits : une passe envisagée (pointillé, son épaisseur dit sa chance), un geste joué (plein).
  const svg = [];
  for (const [de, a, pct] of e.lignes || []) {
    const [x1, y1] = xy(P[de]), [x2, y2] = xy(P[a]);
    svg.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="passe" style="--w:${(0.4 + pct / 100 * 1.1).toFixed(2)}"/>`);
  }
  if (e.trait) { const [x1, y1] = xy(P[e.trait[0]]), [x2, y2] = xy(P[e.trait[1]]); svg.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="fait${e.a === 'B' ? ' eux' : ''}"/>`); }
  for (const s of e.soutiens || []) { const [x1, y1] = xy(P[s]), [x2, y2] = xy(P[e.cible]); svg.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="soutien"/>`); }
  for (const [k, [r, c]] of Object.entries(P)) {
    const j = J[k];
    const cl = ['jeton', j.eq === 'B' ? 'eux' : 'nous', j.role === 'G' ? 'g' : ''];
    const etatPiece = e.a === j.eq && j.role !== 'G'
      ? (e.perdus || []).includes(k) ? 'perdu' : e.joue[k] === 'rate' ? 'rate' : e.joue[k] ? 'joue' : e.actif === k ? 'actif' : 'ajouer'
      : '';
    if (etatPiece) cl.push(etatPiece);
    if ((e.risque || []).includes(k)) cl.push('risque');
    if ((e.soutiens || []).includes(k)) cl.push('aide');
    if (e.cible === k) cl.push('cible');
    if ((e.fatigues || []).includes(k)) cl.push('fatigue');
    if (e.rondelle === k) cl.push('porteur');
    const ombre = parti === 'b' && etatPiece && j.eq === e.a ? `<i class="socle" aria-hidden="true"><i class="p ${e.joue[k] || etatPiece === 'perdu' ? '' : 'on'}"></i><i class="a ${e.joue[k] || etatPiece === 'perdu' ? '' : 'on'}"></i></i>` : '';
    out.push(`<span class="${cl.filter(Boolean).join(' ')}" style="--r:${r};--c:${c}">${ombre}<img src="../../img/mugs/${j.id}.webp" alt="${j.n}"></span>`);
  }
    /*
   * LES CIBLES DE TOUCHER (l'audit du 19 déc. : une case de 26 à 29 px au téléphone, sous les 44 pt et 48 dp publiés).
   * Chaque parti pris les règle à sa façon : A et C font une LOUPE de 7 colonnes sur la portée de la pièce choisie
   * (au téléphone, 9 rangées ; sur un écran court, 5) ; B RECADRE la glace en tout temps sur 7 colonnes autour du jeu
   * (10 rangées ; 5 sur un écran court). À l'ordinateur, la patinoire entière.
   */
  const loupe = (parti === 'a' || parti === 'c') && e.actif && e.gestes;
  const [cols, visT, visC] = parti === 'b' ? [7, 10, 5] : loupe ? [7, 9, 5] : [13, 17, 9];
  const [rc, cc] = P[(loupe || parti === 'b') && e.actif ? e.actif : e.rondelle];
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const c0 = borne(cc - Math.floor(cols / 2), 0, 13 - cols);
  const r0 = borne(rc - Math.floor(visT / 2), 0, 23 - visT), r0c = borne(rc - Math.floor(visC / 2), 0, 23 - visC);
  return `<div class="glace-boite" style="--cols-t:${cols};--vis-t:${visT};--vis-c:${visC};--c0:${c0};--r0:${r0};--r0c:${r0c}"><div class="glace" role="img" aria-label="La glace">
    <i class="l g" style="--r:1"></i><i class="l g" style="--r:21"></i><i class="l b" style="--r:8.5"></i><i class="l b" style="--r:14.5"></i><i class="l rouge" style="--r:11.5"></i>
    <i class="rond" style="--r:11;--c:6"></i><i class="filet" style="--r:1;--c:6"></i><i class="filet" style="--r:21;--c:6"></i>
    <svg class="traits" viewBox="0 0 100 100" preserveAspectRatio="none">${svg.join('')}</svg>
    ${out.join('')}<i class="rondelle" style="--r:${P[e.rondelle][0]};--c:${P[e.rondelle][1]}"></i>
  </div></div>`;
}

/* ---------- les morceaux communs ---------- */
const pips = (n, de = 14) => `<span class="pips" role="img" aria-label="Tour ${n} sur ${de}">${Array.from({ length: de }, (_, i) => `<i class="${i < n - 1 ? 'fait' : i === n - 1 ? 'ici' : ''}"></i>`).join('')}</span>`;
const entete = e => `<header class="pt"><div><img class="ecu" src="../../img/logos/MTL.svg" alt="">MTL <b>1</b></div><div class="h">2e période<strong>Tour ${e.tour} / 14</strong>${pips(e.tour)}</div><div class="eux"><b>1</b> BOS<img class="ecu" src="../../img/logos/BOS.svg" alt=""></div></header>`;
const ligne = e => `<p class="ligne" role="status"><strong>${e.ligne[0]}</strong>${e.ligne[1]}</p>`;
const visage = (k, cl = '') => `<img class="vis ${cl}" src="../../img/mugs/${J[k].id}.webp" alt="${J[k].n}">`;
const issuesHtml = ([s, p, r]) => `<span class="issues" role="img" aria-label="Au sol ${s} %, poussé ${p} %, raté ${r} %"><i class="s" style="--v:${s}">${s}</i><i class="p" style="--v:${p}">${p}</i><i class="r" style="--v:${r}">${r}</i></span>`;
function gesteHtml(g) {
  const droite = g.sur ? '<span class="sur">sûr</span>' : g.issues ? issuesHtml(g.issues) : `<span class="pct">${g.pct} %</span>`;
  return `<button type="button" class="geste${g.sur ? ' g-sur' : ' g-de'}"><span class="q">${g.quoi}${g.det ? `<small>${g.det}</small>` : ''}</span>${droite}</button>`;
}
const legendeIssues = '<p class="leg-issues"><i class="s"></i>au sol <i class="p"></i>poussé <i class="r"></i>raté : ton tour finit</p>';
const etatDe = (e, k) => ((e.perdus || []).includes(k) ? 'perdu' : e.joue[k] === 'rate' ? 'rate' : e.joue[k] ? 'joue' : e.actif === k ? 'actif' : 'ajouer');
const MOT_ETAT = { ajouer: 'à jouer', actif: 'en cours', joue: 'a joué', rate: 'raté', perdu: 'perdu' };
const bas = (e, mot = 'Finir mon tour') => e.a === 'B'
  ? '<div class="bas"><button type="button" class="btn">Plus vite</button></div>'
  : `<div class="bas"><button type="button" class="btn${e === ETATS.revirement ? ' go' : ''}">${e === ETATS.revirement ? 'Voir leur tour' : mot}</button></div>`;

/* ---------- A : la porte du banc ---------- */
function panneauA(e) {
  const qui = e.a === 'B' ? LEUR : NOTRE;
  const tuiles = qui.map(k => {
    const et = e.a === 'B' ? (e.joue[k] ? 'joue' : e.actif === k ? 'actif' : 'ajouer') : etatDe(e, k);
    const risque = (e.risque || []).includes(k) ? ' risque' : '';
    return `<button type="button" class="tuile ${et}${risque}${(e.fatigues || []).includes(k) ? ' fatigue' : ''}" aria-label="${J[k].n}, ${MOT_ETAT[et]}">${visage(k)}<b>${J[k].c}</b><span class="et">${risque ? 'en jeu' : MOT_ETAT[et]}</span></button>`;
  }).join('');
  let corps = '';
  if (e.gestes) corps = `<div class="gestes">${e.gestes.map(gesteHtml).join('')}</div>${e.issues ? legendeIssues : ''}`;
  if (e === ETATS.trios) corps = trios();
  return `<div class="panneau pa"><div class="porte" role="group" aria-label="${e.a === 'B' ? 'Leurs cinq' : 'Tes cinq'}">${tuiles}</div>${corps}${bas(e)}</div>`;
}
function trios() {
  const u = (x, i, cl) => `<button type="button" class="u${i === 0 ? ' choisi' : ''}" aria-pressed="${i === 0}"><span>${x.nom}</span><small>${x.qui}</small><i class="jambes" style="--j:${x.j}%"></i><em>${x.j}</em></button>`;
  return `<div class="trios"><p class="k">Qui saute · avant ton premier geste</p><div class="rang">${TRIOS.map((x, i) => u(x, i)).join('')}</div><div class="rang">${PAIRES.map((x, i) => u(x, i)).join('')}</div></div>`;
}

/* ---------- B : le socle ---------- */
function panneauB(e) {
  let corps = '';
  const restent = NOTRE.filter(k => etatDe(e, k) === 'ajouer');
  if (e.gestes) corps = `<div class="gestes rangee">${e.gestes.map(gesteHtml).join('')}</div>${e.issues ? legendeIssues : ''}`;
  else if (e === ETATS.trios) corps = trios();
  else if (e.a === 'A' && !e.perdus) corps = `<p class="reste">${restent.map(k => visage(k, 'mini')).join('')}<span>${restent.length} à jouer · touche une pièce</span></p>`;
  if (e.perdus) corps = `<p class="reste perdu">${e.perdus.map(k => visage(k, 'mini')).join('')}<span>perdus pour ce tour</span></p>`;
  if (e.risque && e.gestes) corps += `<p class="reste risque">${e.risque.map(k => visage(k, 'mini')).join('')}<span>en jeu si un dé rate</span></p>`;
  return `<div class="panneau pb">${corps}${bas(e)}</div>`;
}

/* ---------- C : le carnet du tour ---------- */
const ICONE = { patin: '⛸', passe: '↗', frappe: '💥', rate: '✕' };
function panneauC(e) {
  const fait = Object.entries(e.joue).filter(([k]) => J[k].eq === e.a);
  const cases = [];
  for (let i = 0; i < 5; i++) {
    const f = fait[i];
    if (f) { const [k, quoi] = f; cases.push(`<li class="${quoi === 'rate' ? 'rate' : 'fait'}">${visage(k)}<span>${quoi === 'rate' ? 'passe ratée' : quoi === 'patin' ? 'patin, sûr' : quoi}</span></li>`); continue; }
    if (i === fait.length && e.actif) { cases.push(`<li class="ici">${visage(e.actif)}<span>${e.gestes ? 'ton choix' : e.a === 'B' ? 'en cours' : ''}</span></li>`); continue; }
    const perdu = e.perdus && i >= fait.length;
    const enJeu = e.risque && i > fait.length;
    cases.push(`<li class="vide${perdu ? ' perdu' : ''}${enJeu ? ' risque' : ''}"><b>${i + 1}</b><span>${perdu ? 'perdue' : enJeu ? 'en jeu' : ''}</span></li>`);
  }
  let corps = '';
  if (e.gestes) corps = `<div class="gestes">${e.gestes.map(gesteHtml).join('')}</div>${e.issues ? legendeIssues : ''}`;
  if (e === ETATS.trios) corps = trios();
  // Choisir la pièce : une rangée de visages de 44 px sous le carnet, plutôt qu'un visage de 25 px sur la glace.
  const reste = e.a === 'A' && !e.gestes && e !== ETATS.trios && !e.perdus ? `<p class="reste choisir">${NOTRE.filter(k => etatDe(e, k) === 'ajouer').map(k => `<button type="button" class="choix" aria-label="Jouer ${J[k].n}">${visage(k)}</button>`).join('')}<span>à jouer</span></p>` : '';
  return `<div class="panneau pc"><ol class="carnet${e.a === 'B' ? ' eux' : ''}" aria-label="${e.a === 'B' ? 'Leur tour' : 'Ton tour'}, dans l'ordre">${cases.join('')}</ol>${reste}${corps}${bas(e)}</div>`;
}

/* ---------- la page ---------- */
const PARTIS = {
  a: { nom: 'A · La porte du banc', panneau: panneauA, idee: 'Tes cinq, en tuiles sous la glace, comme à la porte du banc : chacune dit à jouer, en cours, a joué, perdu.' },
  b: { nom: 'B · Le socle', panneau: panneauB, idee: 'Tout sur la figurine, comme le socle d\'une figurine de Blood Bowl : deux crans allumés (le patin, l\'action), éteints quand elle a joué. La glace prend la place.' },
  c: { nom: 'C · Le carnet du tour', panneau: panneauC, idee: 'Le tour s\'écrit dans l\'ordre, cinq cases numérotées : ce qui est joué, ton choix, ce qui reste en jeu si un dé rate.' },
};

const CSS = fs.readFileSync(path.join(ICI, 'maquette.css'), 'utf8');
for (const [cle, parti] of Object.entries(PARTIS)) {
  const etats = Object.entries(ETATS).map(([id, e]) =>
    `<section class="etat parti-${cle}" id="${id}" aria-label="${e.titre}">${entete(e)}<div class="milieu">${glace(e, cle)}${ligne(e)}</div>${parti.panneau(e)}</section>`).join('\n');
  fs.writeFileSync(path.join(SORTIE, `v37-tour-${cle}.html`),
    `<!doctype html><html lang="fr-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>V37 · ${parti.nom}</title><style>\n${CSS}\n</style></head><body>\n<!-- ${parti.idee} États : #debut #choisie #contact #revirement #adverse #trios. Fabriqué par docs/maquettes/v37/fabrique.mjs. -->\n${etats}\n</body></html>\n`);
  console.log(`v37-tour-${cle}.html`);
}
