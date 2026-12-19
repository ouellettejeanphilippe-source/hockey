/*
 * L'ADAPTATEUR — code jetable (voir LISEZ-MOI).
 *
 * Il lit js/table.js TEL QUEL, remplace une quinzaine de morceaux nommés
 * (chacun doit se trouver exactement une fois, sinon tout s'arrête), et écrit
 * la copie dans .gen/table-tour.mjs. Rien dans js/ n'est touché : les pièces,
 * les stats, les dés, les modificateurs et l'IA restent ceux du jeu.
 *
 * Les règles de tour se lisent à chaque appel dans `globalThis.__TOUR` :
 * `{ equipe: false }` (ou rien) rend le moteur d'aujourd'hui, au dé près —
 * `node match.mjs --verifier` le prouve contre le vrai js/table.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(ICI, '..', '..', 'js', 'table.js');
const SORTIE = path.join(ICI, '.gen', 'table-tour.mjs');

/* [nom, ce qu'on cherche, ce qu'on met] — chaque cherche doit être unique. */
const PATCHES = [
  ['les réglages du tour',
    "const MESURE = typeof process !== 'undefined' && process.env ? process.env : {};",
    "const MESURE = typeof process !== 'undefined' && process.env ? process.env : {};\n"
    + "const T = () => globalThis.__TOUR || { equipe: false };\n"
    + "const ST = () => (globalThis.__STATS ||= { revirements: 0, coupes: 0, revContact: 0, esquivesRatees: 0, contacts: { sol: 0, pousse: 0, rate: 0 } });"],

  ['agir : en tour d\'équipe, l\'action est à la pièce, pas à la main',
    'const agir = (m, piece) => { piece.agi = true; piece.libre = false; m.main.agi = true; depenser(m, piece); };',
    'const agir = (m, piece) => { piece.agi = true; piece.libre = false; if (!T().equipe) m.main.agi = true; depenser(m, piece); };'],

  ['depenser : le souffle par activation (le pilote le prend)',
    'function depenser(m, piece) {\n  if (!piece.p || piece.gardien) return;',
    "function depenser(m, piece) {\n  if (!piece.p || piece.gardien) return;\n  if (T().equipe && T().souffle === 'activation') return;"],

  ['peutBouger : une pièce, une activation',
    'export const peutBouger = (m, x) => !x.etourdi && !x.deplace &&',
    'export const peutBouger = (m, x) => T().equipe ? (!x.etourdi && !x.deplace && !x.fait) : !x.etourdi && !x.deplace &&'],

  ['peutAgir : une pièce, une activation',
    'export const peutAgir = (m, x) => !x.etourdi && !x.agi && !m.main.agi;',
    'export const peutAgir = (m, x) => !x.etourdi && !x.agi && (T().equipe ? !x.fait : !m.main.agi);'],

  ['revirement : dur (finit le tour) ou doux (le tour continue)',
    "  eq.revirements++;\n  dire(m, `${texte} Revirement.`, 'revirement');\n  finirMain(m);",
    "  eq.revirements++;\n  ST().revirements++;\n  dire(m, `${texte} Revirement.`, 'revirement');\n"
    + "  if (T().equipe && !T().revirement) return;\n  if (T().equipe) { m.__coupe = true; ST().coupes++; }\n  finirMain(m);"],

  ['finirMain : compte le tour d\'équipe, remet les activations à zéro',
    '  if (m.fini) return;\n  m.mains[m.tour]++;',
    '  if (m.fini) return;\n  if (T().equipe) { compterTour(m, m.tour); m.actif = null; }\n  m.mains[m.tour]++;'],
  ['finirMain : la pièce redevient activable',
    'for (const x of eqDe(m, m.tour).pieces) { x.agi = false; x.deplace = false; x.libre = false; x.echappee = false; x.patine = 0; }\n  const autre = adverse(m.tour);\n  if (aLaMain(m, autre)) { m.tour = autre; sortieDeZone(m); return; }\n  finirPresence(m);',
    'for (const x of eqDe(m, m.tour).pieces) { x.agi = false; x.deplace = false; x.libre = false; x.echappee = false; x.patine = 0; x.fait = false; }\n  const autre = adverse(m.tour);\n  if (aLaMain(m, autre)) { m.tour = autre; sortieDeZone(m); return; }\n  m.__dejaCompte = true;\n  finirPresence(m);'],

  ['finirPresence : un sifflet ou un but compte aussi le tour coupé',
    'export function finirPresence(m, butMarque = false) {',
    'export function finirPresence(m, butMarque = false) {\n  if (T().equipe) { if (!m.__dejaCompte) compterTour(m, m.tour); m.__dejaCompte = false; m.actif = null; }'],
  ['finirPresence : remise à zéro des pièces',
    'for (const x of eq.pieces) { x.agi = false; x.deplace = false; x.libre = false; }',
    'for (const x of eq.pieces) { x.agi = false; x.deplace = false; x.libre = false; x.fait = false; x.echappee = false; x.patine = 0; }'],
  ['finirPresence : la période en tours fixes',
    'const possessionsFaites = m.possessions >= (m.prolongation ? POSSESSIONS_PROLONGATION : POSSESSIONS_PAR_PERIODE);',
    'const possessionsFaites = (T().equipe && T().tours && !m.prolongation)\n    ? (((m.tEq && m.tEq.A) || 0) >= T().tours && ((m.tEq && m.tEq.B) || 0) >= T().tours)\n    : m.possessions >= (m.prolongation ? POSSESSIONS_PROLONGATION : POSSESSIONS_PAR_PERIODE);'],
  ['finirPresence : le compte repart à chaque période',
    '    m.periode++;\n    m.presence = 1;\n    m.possessions = 0;',
    '    m.periode++;\n    m.presence = 1;\n    m.possessions = 0;\n    m.tEq = { A: 0, B: 0 };'],
  ['finirPresence : en tours fixes, le camp en retard ouvre',
    '  m.tour = adverse(m.dernier || adverse(m.premier));',
    "  m.tour = adverse(m.dernier || adverse(m.premier));\n  if (T().equipe && T().tours && m.tEq && m.tEq.A !== m.tEq.B && !m.prolongation) m.tour = m.tEq.A < m.tEq.B ? 'A' : 'B';"],

  ['le filet désert : au dernier tour, en tours fixes',
    '  return POSSESSIONS_PAR_PERIODE - m.possessions <= DESERT_POSSESSIONS;',
    '  if (T().equipe && T().tours) return T().tours - ((m.tEq && m.tEq[cote]) || 0) <= DESERT_POSSESSIONS;\n  return POSSESSIONS_PAR_PERIODE - m.possessions <= DESERT_POSSESSIONS;'],

  ['tropLoin : le contact sur place, et le blitz',
    'const tropLoin = (m, piece) => enCourse(m, piece) && (piece.patine || 0) > PATIN_CONTACT;',
    'const tropLoin = (m, piece) => enCourse(m, piece) && (piece.patine || 0) > limiteContact() && !(T().equipe && T().blitz && !m.__blitz);'],

  ['modEchec : les soutiens',
    'export function modEchec(m, piece, cible) {',
    'export function modEchec(m, piece, cible) {\n  if (T().equipe && T().soutiens) return modEchecSoutiens(m, piece, cible);'],
  ['appliquerEchec : les trois issues',
    '  eq.echecs++;\n  if (jet.reussi) {',
    '  eq.echecs++;\n  if (T().equipe && T().soutiens) return appliquerEchecSoutiens(m, piece, cible, jet, solide, avaitLaRondelle, eq);\n  if (jet.reussi) {'],
  ['appliquerEchec : le contact raté peut finir le tour',
    "  dire(m, `${nomDe(piece)} manque ${nomDe(cible)}${solide ? ', mais reste debout' : ' et se retrouve hors position'}.`, 'rate');\n  return false;",
    "  dire(m, `${nomDe(piece)} manque ${nomDe(cible)}${solide ? ', mais reste debout' : ' et se retrouve hors position'}.`, 'rate');\n  ST().contacts.rate++;\n  contactRate(m);\n  return false;"],
  ['appliquerVol : le harponnage raté peut finir le tour',
    "  dire(m, `${nomDe(cible)} contourne le bâton de ${nomDe(piece)} — hors position.`, 'rate');\n  return false;",
    "  dire(m, `${nomDe(cible)} contourne le bâton de ${nomDe(piece)} — hors position.`, 'rate');\n  contactRate(m);\n  return false;"],

  ['le retour d\'un tir peut finir le tour',
    '      if (!jet.reprise) { const l = libre(m); m.retour = { eq: piece.eq, tireur: piece, r: l.r, c: l.c }; }\n      return false;',
    '      if (!jet.reprise) { const l = libre(m); m.retour = { eq: piece.eq, tireur: piece, r: l.r, c: l.c }; }\n      if (T().equipe && T().retourFinit) { m.retour = null; finTourDur(m); }\n      return false;'],

  ["l'esquive pour tout le monde",
    'export const esquiveRequise = (m, piece, vers) =>\n  porteur(m) === piece && !piece.libre',
    'export const esquiveRequise = (m, piece, vers) =>\n  (porteur(m) === piece || (T().equipe && T().esquiveTous && !piece.gardien)) && !piece.libre'],
  ["l'esquive ratée sans la rondelle : au sol, et le tour finit",
    '  const voleur = meilleurBaton(qui);\n  if (LIBRE_SUR_PERTE || !voleur) {',
    "  if (porteur(m) !== piece) { piece.etourdi = 1; ST().esquivesRatees++; dire(m, `${nomDe(piece)} trébuche en se défaisant du bâton.`, 'rate'); finTourDur(m); return false; }\n  const voleur = meilleurBaton(qui);\n  if (LIBRE_SUR_PERTE || !voleur) {"],
];

/* Ce que la copie ajoute à la fin : les règles neuves, et l'accès à l'IA. */
const AJOUT = `

/* ====== AJOUT DU PROTOTYPE (prototypes/sur-table-tour-equipe) ====== */
const limiteContact = () => (T().equipe && T().patinContact !== undefined ? T().patinContact : PATIN_CONTACT);
function compterTour(m, cote) { m.tEq = m.tEq || { A: 0, B: 0 }; m.tEq[cote]++; m.__blitz = false; }
function finTourDur(m) {
  if (!(T().equipe && T().revirement) || m.fini) return;
  m.__coupe = true; ST().coupes++;
  finirMain(m);
}
function contactRate(m) { if (T().equipe && T().contactRevirement) { ST().revContact++; finTourDur(m); } }
/* Le contact à soutiens : chaque coéquipier collé à la cible aide, chaque adversaire collé au frappeur nuit (deux au plus). */
function modEchecSoutiens(m, piece, cible) {
  const sout = eqDe(m, piece.eq).pieces.filter(x => x !== piece && !x.gardien && !x.etourdi && dist(x, cible) === 1).length;
  const nuis = eqDe(m, cible.eq).pieces.filter(x => x !== cible && !x.gardien && !x.etourdi && dist(x, piece) === 1).length;
  const bande = porteur(m) === cible && surLaBande(cible.r, cible.c) ? 1 : 0;
  const prix = T().prixContact || 0;
  return duel(piece.st.FO + (bonFrappeur(piece.p) ? 1 : 0) + malusSouffle(m, piece) + enMouvement(m, piece) + Math.min(2, sout) - prix,
    cible.st.FO + Math.min(2, nuis) - bande, true, ['FO', 'FO'], false, [piece.st.FO, cible.st.FO]);
}
/* Trois issues : au sol (2 de plus), poussé (0 ou 1 de plus), le frappeur hors position (moins). Les naturels tranchent. */
function appliquerEchecSoutiens(m, piece, cible, jet, solide, avaitLaRondelle, eq) {
  const n = naturel(jet.de, jet.de2);
  const diff = jet.total - jet.total2;
  const issue = n === true ? 'sol' : n === false ? 'rate' : diff >= 2 ? 'sol' : diff >= 0 ? 'pousse' : 'rate';
  ST().contacts[issue]++;
  if (issue === 'sol') {
    fiche(eq, piece.p).echecs++;
    cible.etourdi = avaitLaRondelle ? (cible.st.gb === GABARIT_PETIT ? 3 : 2) : 1;
    if (avaitLaRondelle) { donner(m, piece, true, 'arrache'); piece.deplace = false; piece.echappee = true; }
    pousser(m, piece, cible);
    dire(m, \`\${nomDe(piece)} frappe \${nomDe(cible)}\${avaitLaRondelle ? ' et récupère' : ''}.\`, 'echec');
    return true;
  }
  if (issue === 'pousse') {
    pousser(m, piece, cible);
    dire(m, \`\${nomDe(piece)} repousse \${nomDe(cible)}, qui reste debout.\`, 'echec');
    return false;
  }
  if (punir(m, piece, jet)) return false;
  if (!solide) piece.etourdi = 1;
  dire(m, \`\${nomDe(piece)} manque \${nomDe(cible)}.\`, 'rate');
  contactRate(m);
  return false;
}
export { optionsDe, jouerGeste, iaChanger, iaDesert };
`;

export function generer() {
  let src = fs.readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  const avant = src.match(/from '\.\//g) || [];
  if (avant.length < 5) throw new Error(`les imports de js/table.js ont changé (${avant.length})`);
  src = src.replace(/from '\.\//g, "from '../../../js/");
  for (const [nom, cherche, met] of PATCHES) {
    const n = src.split(cherche).length - 1;
    if (n !== 1) throw new Error(`patch « ${nom} » : trouvé ${n} fois au lieu d'une — js/table.js a changé, l'adaptateur est à revoir`);
    src = src.replace(cherche, () => met);
  }
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  fs.writeFileSync(SORTIE, src + AJOUT);
  return pathToFileURL(SORTIE).href;
}

export const NB_PATCHES = PATCHES.length;
