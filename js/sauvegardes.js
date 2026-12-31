/**
 * LES PARTIES SAUVEGARDÉES (S77) — plusieurs, rangées par mode.
 *
 * JP : *chaque mode de jeu a ses saves et possibilité de sauvegarder les saves
 * et les reprendre, un menu au départ pour choisir*. Il n'y avait qu'UNE
 * sauvegarde (`cap82_save`) : commencer une partie effaçait la précédente, et
 * jouer sur table effaçait la saison en cours.
 *
 * Maintenant : un INDEX (`cap82_parties`) — quelle partie est active, et pour
 * chacune son mode, son titre et un résumé lisible au menu — et une clé par
 * partie (`cap82_partie_<id>`) qui porte exactement ce que `saveGame`
 * écrivait avant. Une partie pèse une quinzaine de ko (elle se rejoue de sa
 * graine) : on en garde une vingtaine sans s'approcher du plafond du stockage.
 *
 * Ce module ne touche pas au DOM : il lit et écrit le stockage, le menu
 * (js/menu.js) et le contrôleur (js/game.js) décident quoi en faire. Une
 * partie qui ne s'écrit pas se dit (js/stockage.js).
 */
import { garderOuDire } from './stockage.js';

const INDEX = 'cap82_parties';
const ANCIENNE = 'cap82_save';
const cle = id => `cap82_partie_${id}`;
const MAX_PARTIES = 24;

/* Les trois modes, tels que le menu les range. Le 82-0 et Sur table gardent leurs parties ici ; le Rogue garde sa run à part
   (`cap82_run`, js/run-jeu.js) : une partie du genre `rogue` est une run de l'ancien Rogue, soldée au démarrage (`retirerLesRuns`). */
export const GENRES = {
  saison: { ico: '🏒', nom: 'Le 82-0' },
  table: { ico: '🎲', nom: 'Sur table' },
  rogue: { ico: '💀', nom: 'Le mode Rogue' },
};
/* Le genre d'une sauvegarde, lu dans ce qu'elle porte. */
const genreDe = data => (data && data.bonus === 'TABLE' ? 'table' : data && data.bonus === 'ROGUE' ? 'rogue' : 'saison');

const lire = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
/* Un identifiant que l'index ne porte pas déjà : deux parties créées dans la même milliseconde tiraient la même fin une fois sur 1 296, et la seconde écrasait la première (17 nov. 2026). */
function idNeuf() {
  const pris = new Set(lireIndex().parties.map(p => p.id)), t = Date.now().toString(36);
  for (let n = Math.floor(Math.random() * 1296); ; n++) { const id = `${t}${n.toString(36).padStart(2, '0')}`; if (!pris.has(id)) return id; }
}

export function lireIndex() {
  const ix = lire(INDEX);
  return ix && Array.isArray(ix.parties) ? ix : { actif: null, parties: [] };
}
function ecrireIndex(ix) { ecrire(INDEX, ix); }

/*
 * UN TOURNOI SUR TABLE FINI SE DIT FINI (la revue du 21 déc. 2026 : le menu offrait « Continuer » à un tournoi qui avait son
 * champion). `resumePartie` (js/game.js) le marque désormais ; un tournoi fini avant, chez le joueur, garde son vieux
 * résumé : on le relit une fois au démarrage, de sa sauvegarde (son champion, 0 étant toi), sans toucher au reste.
 */
function marquerLesTournoisFinis(ix) {
  let change = false;
  for (const p of ix.parties) {
    if (p.genre !== 'table' || (p.resume && p.resume.fini)) continue;
    const d = lirePartie(p.id), c = d && d.tournoi ? d.tournoi.champion : null;   // `tournoi` ne s'écrit qu'une fois le repêchage fini
    if (!Number.isInteger(c)) continue;
    p.resume = { ...(p.resume || {}), etape: `Tournoi fini · ${c === 0 ? 'gagné' : 'perdu'}`, fini: true };
    change = true;
  }
  if (change) ecrireIndex(ix);
}
export function migrer() {
  const ix = lireIndex();
  marquerLesTournoisFinis(ix);
  if (ix.parties.length) return;
  const vieille = lire(ANCIENNE);
  if (!vieille) return;
  const id = idNeuf();
  if (!ecrire(cle(id), vieille)) return;
  const g = genreDe(vieille);
  ix.parties.push({ id, genre: g, titre: GENRES[g].nom, cree: Date.now(), maj: Date.now(), resume: null });
  ix.actif = id;
  ecrireIndex(ix);
  try { localStorage.removeItem(ANCIENNE); } catch { /* ignore */ }
}

export const partieActive = () => { const ix = lireIndex(); return ix.parties.find(p => p.id === ix.actif) || null; };
const lirePartie = id => (id ? lire(cle(id)) : null);
export const lirePartieActive = () => { const a = partieActive(); return a ? lirePartie(a.id) : null; };

/*
 * UNE PARTIE VIDE (la revue du 21 déc. 2026 : quatre ouvertures de Sur table, « Parties · 5 », et au-delà de 24 la plus
 * vieille VRAIE partie effacée). Vide : rien n'y est pigé, ni saison ni tournoi joués ; le renfort de l'Express, posé par le
 * jeu, n'est pas une pige. Une telle partie ne compte pas : elle se réutilise, elle n'en chasse jamais une vraie, et une
 * vieille, qui n'est ni l'active ni une copie, se nettoie au démarrage (`nettoyerLesFantomes`).
 */
const sansPige = data => !!data && typeof data === 'object' && !data.partie && !data.tournoi
  && !Object.values(data.roster || {}).some(p => p && !p._renfort);
export function estVide(p) {
  if (!p || p.copie || p.importee || p.genre === 'rogue') return false;
  if (p.resume && p.resume.vierge) return true;
  const data = lirePartie(p.id);
  return !data || sansPige(data);
}
/* Le plafond de l'index : les vides partent d'abord ; une vraie ne part que pour faire place à une vraie (`garde`). */
function tenirLePlafond(ix, garde, pourUneVraie) {
  while (ix.parties.length > MAX_PARTIES) {
    const autres = ix.parties.filter(p => p.id !== garde).sort((x, y) => x.maj - y.maj);
    const v = autres.find(estVide) || (pourUneVraie ? autres.find(p => !p.copie) || autres[0] : null);
    if (!v) break;
    ix.parties = ix.parties.filter(p => p.id !== v.id);
    if (ix.actif === v.id) ix.actif = garde;
    try { localStorage.removeItem(cle(v.id)); } catch { /* ignore */ }
  }
}

export function ecrirePartieActive(data, resume = null) {
  const ix = lireIndex();
  let a = ix.parties.find(p => p.id === ix.actif);
  if (!a) {
    const g = genreDe(data);
    a = { id: idNeuf(), genre: g, titre: GENRES[g].nom, cree: Date.now(), maj: Date.now(), resume: null };
    ix.parties.push(a);
    ix.actif = a.id;
  }
  a.genre = genreDe(data);
  a.maj = Date.now();
  if (resume) a.resume = resume;
  garderOuDire(cle(a.id), JSON.stringify(data));
  // La partie devient vraie (une première pige) : c'est là, et là seulement, qu'elle peut pousser une vieille vraie dehors.
  tenirLePlafond(ix, a.id, !sansPige(data));
  ecrireIndex(ix);
}

export function nouvellePartie(genre, titre = null) {
  const ix = lireIndex();
  // Une partie vide se réutilise, l'active d'abord, sinon n'importe laquelle : commencer ne fait jamais naître une deuxième vide.
  const a = [ix.parties.find(p => p.id === ix.actif), ...ix.parties].find(p => p && estVide(p));
  if (a) {
    try { localStorage.removeItem(cle(a.id)); } catch { /* ignore */ }
    a.genre = genre; a.titre = titre || GENRES[genre].nom; a.maj = Date.now(); a.resume = { vierge: true };
    ix.actif = a.id;
    ecrireIndex(ix);
    return a.id;
  }
  const id = idNeuf();
  ix.parties.push({ id, genre, titre: titre || GENRES[genre].nom, cree: Date.now(), maj: Date.now(), resume: { vierge: true } });
  ix.actif = id;
  // Une partie neuve est vide : elle ne chasse aucune vraie (au-delà du plafond, l'index attend sa première pige).
  tenirLePlafond(ix, id, false);
  ecrireIndex(ix);
  return id;
}

/*
 * LES FANTÔMES DÉJÀ NÉS (avant le 21 déc. 2026, chaque « Commencer » de Sur table en laissait un) : au démarrage, chaque
 * partie vide qui n'est ni l'active ni une copie quitte l'index. Une partie où l'on a pigé ne bouge pas. Rend combien.
 */
export function nettoyerLesFantomes() {
  const ix = lireIndex(), partent = ix.parties.filter(p => p.id !== ix.actif && estVide(p));
  if (!partent.length) return 0;
  ix.parties = ix.parties.filter(p => !partent.includes(p));
  for (const p of partent) { try { localStorage.removeItem(cle(p.id)); } catch { /* ignore */ } }
  ecrireIndex(ix);
  return partent.length;
}

export function activer(id) {
  const ix = lireIndex();
  if (!ix.parties.some(p => p.id === id)) return false;
  ix.actif = id;
  ecrireIndex(ix);
  return true;
}

export function supprimer(id) {
  const ix = lireIndex();
  ix.parties = ix.parties.filter(p => p.id !== id);
  if (ix.actif === id) ix.actif = null;
  try { localStorage.removeItem(cle(id)); } catch { /* ignore */ }
  ecrireIndex(ix);
}

/*
 * Les runs de l'ancien Rogue, retirées d'un coup (js/rogue.js `solderLAncienRogue`). Rend, pour chacune, son résumé du menu et
 * ce que sa sauvegarde portait ({ resume, sauvegarde }) : de quoi verser ses médailles.
 */
export function retirerLesRuns() {
  const ix = lireIndex(), runs = ix.parties.filter(p => p.genre === 'rogue').map(p => ({ id: p.id, resume: p.resume || null, sauvegarde: lirePartie(p.id) }));
  for (const r of runs) supprimer(r.id);
  return runs.map(({ resume, sauvegarde }) => ({ resume, sauvegarde }));
}

export function copier(id) {
  const ix = lireIndex();
  const src = ix.parties.find(p => p.id === id);
  const data = lirePartie(id);
  if (!src || !data) return null;
  const nid = idNeuf();
  if (!ecrire(cle(nid), data)) return null;
  const quand = new Date().toLocaleString('fr-CA', { dateStyle: 'short', timeStyle: 'short' });
  ix.parties.push({ ...src, id: nid, titre: `${src.titre} · copie du ${quand}`, cree: Date.now(), maj: Date.now(), copie: true });
  ecrireIndex(ix);
  return nid;
}

export const partiesDuGenre = g => lireIndex().parties.filter(p => p.genre === g).sort((a, b) => b.maj - a.maj);

/*
 * LE FICHIER TRANSFÉRABLE (1.0). Une partie vit dans le stockage du navigateur
 * ou de l'appareil : rien ne la fait passer d'un téléphone à un ordinateur, et
 * un navigateur qui vide ses données l'emporte. `exporter` la met dans un
 * fichier JSON — son entrée d'index (genre, titre, résumé) et ce que
 * `saveGame` a écrit, tel quel — et `importer` relit ce fichier en une partie
 * NEUVE de l'index, épinglée comme une copie : l'original, s'il est encore
 * ici, ne bouge pas. Le genre se relit dans la partie, jamais dans l'en-tête
 * du fichier : c'est la partie qui fait foi.
 */
const FORMAT = 'cap82-partie';
export function exporter(id) {
  const p = lireIndex().parties.find(x => x.id === id);
  const data = lirePartie(id);
  if (!p || !data) return null;
  const jour = new Date().toISOString().slice(0, 10);
  const nom = `cap82-${p.genre}-${jour}.json`;
  const texte = JSON.stringify({ format: FORMAT, version: 1, exporte: jour, genre: p.genre, titre: p.titre, resume: p.resume || null, partie: data });
  return { nom, texte };
}
export function importer(texte) {
  let f = null;
  try { f = JSON.parse(texte); } catch { return null; }
  if (!f || f.format !== FORMAT || !f.partie || typeof f.partie !== 'object') return null;
  const data = f.partie;
  // Ce que `restoreSave` (js/game.js) exige pour reprendre : un tirage. Une run de l'ancien Rogue n'en a pas : elle entre
  // quand même, pour que le menu la solde aussitôt (ses médailles se versent, js/rogue.js `solderLAncienRogue`).
  if (!Array.isArray(data.tirage) || (!data.tirage.length && data.bonus !== 'ROGUE')) return null;
  const ix = lireIndex();
  const id = idNeuf();
  if (!ecrire(cle(id), data)) return null;
  const g = genreDe(data);
  const titre = typeof f.titre === 'string' && f.titre.trim() ? f.titre.trim().slice(0, 80) : GENRES[g].nom;
  const resume = f.resume && typeof f.resume === 'object' ? f.resume : null;
  ix.parties.push({ id, genre: g, titre, cree: Date.now(), maj: Date.now(), resume, copie: true, importee: true });
  ecrireIndex(ix);
  return id;
}

/*
 * CE QUE L'ÉCRAN TITRE DIT DU ROGUE, lu au stockage sans charger son code (24 déc. 2026) : une run est-elle en cours (`cap82_beta`,
 * une run d'avant les cartes `cap82_run`), et la ligne de sa carrière (js/rogue.js `lireMeta`), rien à la première visite.
 */
const lu = cle => { try { return JSON.parse(localStorage.getItem(cle) || 'null'); } catch { return null; } };
export const runEnCours = cle => { const r = lu(cle); return !!r && r.phase !== 'fin'; };
export function carriereDuRogue() {
  const m = lu('cap82_rogue') || {};
  return m.runs > 0 ? `${m.runs} run${m.runs > 1 ? 's' : ''} · 🏅 ${m.ecussons || 0}${m.coupes ? ` · 🏆 ${m.coupes}` : ''}` : '';
}
