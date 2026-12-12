/*
 * LE MATCH À CARTES — un mode d'essai, lancé du menu (JP, 10 déc. 2026 : « intègre dans le jeu, pas juste prototype, quitte à
 * créer mode temporaire pour tester » ; « l'idée est que ça rend le jeu plus trading card game »). Les règles :
 * docs/refonte-v35-regles.md. Le moteur à cartes est js/combat.js (pur) ; cet écran est l'adaptation de celui du prototype.
 *
 * La page du match est celle du match au direct (js/direct.js, son option `moteur`) : le moteur à cartes joue jusqu'à un
 * arrêt, le direct montre la feuille jusqu'à cette seconde et s'arrête, la feuille d'arrêt monte par-dessus ; le choix fait,
 * le moteur joue la suite et le direct reprend. La fin est le sommaire du jeu (js/bilan.js). Autour : l'avant-match (treize
 * clubs-saisons du prototype), et la mini-saison de cinq matchs avec son comptoir et son atelier.
 *
 * Rien ne s'exécute à l'import : `ouvrirMatchCartes` pose la couche (#cartesModal) et ses écouteurs, la fermeture les enlève
 * et rend la main au menu. Les données passent par le jeu (`ctx.shard`, `ctx.logo`, `ctx.mug`, le contexte du direct).
 */
import { autoRoster, copieDeJoueur, nouvelleGraine } from './sim.js';
import { cote20 } from './niveaux.js';
import { couleurVive } from './logos.js';
import { creerMatch, avancer, feuilleDeFin, nomCourt, SOIRS, soirDeLaGraine, ADJOINTS, CARTES, FAMILLE, REGLE, RENCONTRES } from './combat.js';
import { chargerOrigines } from './origines.js';
import { diffuserMatch } from './direct.js';
import { brancherLArret, brancherLeBanc, lacherLeBanc, majBanc, lignesDeCartes, feuilleHtml, faitsHtml as faitsDuClub, GESTES_DE_L_ARRET, visage, pluriel, coutHtml, joueurLigne, bulleHtml } from './arret.js';
import { sommaireHtml } from './bilan.js';
import { jeuDuCartable, garderLeJeu } from './cartable.js';
import { COLLECTION, A_COLLECTIONNER, CHANCES_DE_NIVEAU, CHANCES_DU_BANC, POCHETTES, BONUS, collectionNeuve, relireLaCollection, changerAuPaquet, tailleDuPaquet,
  paquetDeLaCollection, ouvrirPochette, acheterBonus, apresLesCharges, nourrirLaCollection, resumeDuMatch } from './collection.js';

/* Les treize clubs-saisons du prototype, d'époques différentes (son scripts/clubs.mjs), et leur nom court. */
const CLUBS = [['1976-77', 'MTL', 'Canadiens'], ['1974-75', 'PHI', 'Flyers'], ['1984-85', 'EDM', 'Oilers'], ['1992-93', 'PIT', 'Penguins'], ['2001-02', 'DET', 'Red Wings'],
  ['2018-19', 'TBL', 'Lightning'], ['2001-02', 'NJD', 'Devils'], ['1998-99', 'BUF', 'Sabres'], ['2010-11', 'BOS', 'Bruins'], ['1974-75', 'WSH', 'Capitals'],
  ['1992-93', 'SJS', 'Sharks'], ['2006-07', 'ANA', 'Ducks'], ['2003-04', 'CGY', 'Flames']].map(([saison, tag, court]) => ({ saison, tag, court, vif: couleurVive(tag) }));

let ctx = null, el = null, E = null;
const SHARDS = new Map();
const esc = s => ctx.esc(String(s));

/* ---------- l'ouverture et la fermeture ---------- */
export function ouvrirMatchCartes(c) {
  ctx = c;
  el = document.createElement('div');
  el.id = 'cartesModal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Le match à cartes');
  document.body.appendChild(el);
  document.body.classList.add('cartes-ouvert');
  el.addEventListener('click', surClic);
  window.addEventListener('keydown', surTouche);
  E = { phase: 'avant', moi: 0, lui: 1, aMort: true, M: null, feuille: null, minuterie: null, bulle: '', local: 'A', graine: null, soir: null, retour: null, suite: null, charge: true };
  brancherLArret({ esc: x => ctx.esc(x), mug: p => ctx.mug(p), court: c => CLUBS[c === 'A' ? E.moi : E.lui].court, vif: c => vifDe(c), E, rendre });
  nouveauSoir(false);
  rendre();
  chargerLesClubs([E.moi, E.lui]);
}
function fermerMatchCartes() {
  if (!el) return;
  clearTimeout(E.minuterie);
  lacherLeBanc();
  el.removeEventListener('click', surClic);
  window.removeEventListener('keydown', surTouche);
  el.remove(); el = null; E = null;
  document.body.classList.remove('cartes-ouvert');
  if (ctx && ctx.onFerme) ctx.onFerme();
}
function surClic(ev) {
  const b = ev.target.closest('[data-a]');
  if (!b || !b.dataset.a || b.disabled) return;
  const g = GESTES[b.dataset.a];
  if (!g) return;
  if (g(b.dataset.v) !== true) rendre();
}
function surTouche(ev) {
  if (ev.key !== 'Escape' || !E) return;
  if (E.feuille) { if (GESTES.fermer() !== true) rendre(); }
  else if (E.phase === 'avant') fermerMatchCartes();
}

/* ---------- les clubs : leur saison chargée par le jeu ---------- */
async function chargerLesClubs(ks) {
  const saisons = [...new Set(ks.map(k => CLUBS[k].saison))].filter(s => !SHARDS.has(s));
  if (!saisons.length) { if (E && E.charge) { E.charge = false; rendre(); } return; }
  E.charge = true;
  try {
    for (const s of saisons) SHARDS.set(s, await ctx.shard(s));
  } catch {
    if (E) { E.erreur = true; rendre(); }
    return;
  }
  if (E) { E.charge = false; rendre(); }
}
const pret = k => SHARDS.has(CLUBS[k].saison);
const poolDe = k => SHARDS.get(CLUBS[k].saison).byTeam[CLUBS[k].tag] || [];
const clubDe = k => ({ nom: ctx.nom(CLUBS[k].tag), tag: CLUBS[k].tag, saison: CLUBS[k].saison, roster: autoRoster(poolDe(k).map(copieDeJoueur)) });
const indexDuTag = tag => CLUBS.findIndex(c => c.tag === tag);

/* ---------- les petits outils de l'écran ---------- */
const ecusson = (k, t = 28) => ctx.logo(CLUBS[k].tag, t);
const vifDe = c => CLUBS[c === 'A' ? E.moi : E.lui].vif;
const visages = (js, cls = '') => `<span class="pile ${cls}">${js.map(p => visage(p)).join('')}</span>`;
const noms = (js, sep = ' · ') => (js || []).map(nomCourt).join(sep);
const fr = x => String(Math.round(x * 10) / 10).replace('.', ',');
const fermerBtn = '<button type="button" class="aide-b" data-a="quitter" aria-label="Retour au menu">✕</button>';
/* Les faits d'un club (sa saison, dans le shard) : la fiche et les tendances. */
function faitsHtml(k) {
  if (!pret(k)) return '<p class="rien">Sa saison se charge…</p>';
  return faitsDuClub(CLUBS[k].saison, CLUBS[k].tag);
}
/* ---------- avant le match ---------- */
/*
 * Les deux clubs face à face, avec leur vraie fiche et trois visages : ce qui donne le goût. Sous l'affiche, le soir et le
 * lieu, les faits de l'adversaire (ce qu'on aura à déjouer), puis le choix des clubs et la règle « À mort ».
 */
function avantHtml() {
  const tetes = k => { if (!pret(k)) return []; const pool = poolDe(k); const pat = pool.filter(p => p.p !== 'G').sort((a, b) => (b.pt || 0) - (a.pt || 0)).slice(0, 2), g = pool.filter(p => p.p === 'G').sort((a, b) => (b.gp || 0) - (a.gp || 0))[0]; return [...pat, g].filter(Boolean); };
  const cote = (k, qui) => { const c = CLUBS[k]; return `<div class="aff-club" style="--vif:${c.vif}"><span class="et">${qui}</span>${ecusson(k, 54)}<b>${esc(c.court)}</b><small>${esc(c.saison)}</small>${visages(tetes(k), 'grande')}<small class="qui">${esc(noms(tetes(k), ', '))}</small></div>`; };
  const liste = (qui, choisi, autre) => CLUBS.map((c, k) => `<button type="button" class="club ${k === choisi ? 'choisi' : ''}" data-a="${qui}" data-v="${k}" ${k === autre ? 'disabled' : ''} aria-pressed="${k === choisi}" style="--vif:${c.vif}">${ecusson(k, 26)}<span><b>${esc(c.tag)}</b><small>${c.saison}</small></span></button>`).join('') + `<button type="button" class="club hasard" data-a="hasard" data-v="${qui}"><span><b>Au hasard</b><small>un des ${CLUBS.length}</small></span></button>`;
  const soir = SOIRS[E.soir], dom = E.local === 'A';
  return `<div class="avant">
    <header class="av-tete"><h1>Le match à cartes <small>un essai</small></h1><span class="av-b"><button type="button" class="aide-b" data-a="collection" aria-label="Ta collection">🃏</button><button type="button" class="aide-b" data-a="regles" aria-label="Les règles">?</button>${fermerBtn}</span></header>
    ${E.erreur ? '<p class="aide">Une saison n\'a pas pu se charger. Vérifie la connexion, puis rouvre le mode.</p>' : ''}
    <section class="affiche">${cote(E.moi, dom ? 'Toi, à domicile' : 'Toi, sur la route')}<span class="vs">contre</span>${cote(E.lui, dom ? 'Eux, en visite' : 'Eux, chez eux')}</section>
    <section class="bloc soir"><h2>Ce soir <small>une situation par match</small></h2><p class="soir-nom"><b>${esc(soir.nom)}</b><em>${esc(soir.chiffre)}</em></p><p class="note">${esc(soir.texte)}</p>
      <div class="lieu" role="group" aria-label="Où se joue le match"><button type="button" class="${dom ? 'choisi' : ''}" data-a="lieu" data-v="A" aria-pressed="${dom}">À domicile</button><button type="button" class="${dom ? '' : 'choisi'}" data-a="lieu" data-v="B" aria-pressed="${!dom}">Sur la route</button></div>
      <p class="note">${dom ? 'À domicile, aux arrêts, tu vois l\'unité que leur coach s\'apprête à envoyer.' : 'Sur la route, tu joues ta carte sans voir leur unité.'} Le lieu alterne d'un match à l'autre.</p></section>
    <section class="bloc"><h2>Ce qu'on sait d'eux <small>${esc(CLUBS[E.lui].court)} ${esc(CLUBS[E.lui].saison)}</small></h2>${faitsHtml(E.lui)}<p class="note">Un club joue comme il a joué : ces faits pèsent sur la carte qu'il joue à chaque arrêt.</p></section>
    <section class="bloc"><h2>Ton club</h2><div class="clubs">${liste('moi', E.moi, E.lui)}</div><h2>L'adversaire</h2><div class="clubs">${liste('lui', E.lui, E.moi)}</div></section>
    <label class="amort"><input type="checkbox" data-a="amort" ${E.aMort ? 'checked' : ''}><span><b>À mort</b><small>Un joueur usé qui se blesse peut être perdu pour la run, deux fois plus souvent qu'en match ordinaire. La carte te dit son risque de blessure et le risque de le perdre avant que tu la joues.</small></span></label>
  </div>
  <div class="bas deux"><button type="button" class="btn" data-a="partir" ${E.charge ? 'disabled' : ''}>Un seul match</button><button type="button" class="btn go" data-a="suite" ${E.charge ? 'disabled' : ''}>${E.charge ? 'Les saisons se chargent…' : 'Mini-saison de cinq matchs'}</button></div>`;
}

const REGLES = () => [
  'Le match roule tout seul, sur une seule horloge de 0:00 à 60:00 : le moteur tire chaque lancer, chaque punition et chaque changement selon les joueurs qui sont sur la glace. Chaque club change à son rythme.',
  'ARRÊT : le match t\'appelle. Six rendez-vous à chaque match (la première présence de chaque période, la mi-période au premier arrêt de jeu à partir de 10:00) et les moments que le match amène (l\'avantage, le désavantage, après un but, une mise en jeu de zone, un coup, la fin serrée, la prolongation). Jamais deux arrêts à moins de deux minutes, sauf en fin de match.',
  `À chaque arrêt, les DEUX clubs jouent UNE carte en même temps, sans voir celle de l'autre. Tu as les cartes de base de l'arrêt, dont « Laisser le coach faire », et ${REGLE.PIGE} cartes pigées de ton paquet. Une carte pigée qui ne peut pas se jouer est grisée et dit pourquoi.`,
  `Une CARTE change des chances, elle ne garantit rien. Une carte d'attaque tente un jeu : il part ${Math.round(100 * REGLE.P_DEPART)} fois sur 100 (${Math.round(100 * REGLE.P_DEPART_ECHAPPEE)} pour l'échappée) ; s'il part, le lancer se tire comme tout lancer, avec les cotes du tireur et du gardien.`,
  'Le résultat vient de la paire. Une carte ne bat pas l\'autre : la paire déplace des chances.',
  ...Object.values(RENCONTRES).map(r => `· ${r.texte}`),
  'PRÉSENCE : le temps qu\'une unité passe sur la glace avant de changer, 40 à 70 secondes le plus souvent.',
  'UNITÉ : un trio ou une paire. JAMBES : la jauge d\'une unité pendant le match ; elles baissent sur la glace et remontent au banc. Quatre mots : frais, bon, fatigué, à bout. Une unité à bout joue moins bien et ses joueurs s\'usent.',
  'USÉ : l\'étiquette d\'un joueur que la saison a fatigué. Il peut se blesser quand une carte le pousse ; la carte donne alors son risque de blessure et, s\'il y a lieu, le risque de le perdre.',
  'COTE : la valeur d\'un joueur sur 20. Attaque et Défense d\'une unité sont les moyennes de ses joueurs. On ne te dit jamais qui va gagner : les cotes sont côte à côte, tu déduis.',
  'NIVEAU : ◆ à ◆◆◆◆◆, celui d\'une carte de jeu ; les plus hauts sortent moins souvent des pochettes.',
  'Une carte dont le jeu n\'a pas pu être tenté (porteur au cachot, pas de présence à temps) retourne sur le paquet, les jambes sont rendues.',
  'À domicile, tu vois l\'unité que leur coach s\'apprête à envoyer. Sur la route, non. Leurs faits de saison disent ce qu\'ils jouent souvent.',
];
function reglesHtml() {
  return `<div class="feuille" role="dialog" aria-label="Les règles"><div class="fh"><h3>Les règles</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div><ol class="regles fc">${REGLES().map(r => `<li>${esc(r)}</li>`).join('')}</ol></div>`;
}
/* Le sommaire du jeu (js/bilan.js), sur la feuille du moteur à cartes. */
function sommaireDuJeu(M) {
  const S = sommaireHtml({ f: M.journal, A: M.A.T, B: M.B.T, mode: 'saison', lien: (p, t, html) => html ?? esc(p.n) });
  return `<section class="som"><h2>Le sommaire du match</h2>${S.corps}</section>`;
}
function finHtml(M) {
  const F = feuilleDeFin(M), gagne = F.vainqueur === 'A';
  const donne = d => [d.buts ? pluriel(d.buts, 'but') : '', d.utile ? ({ ombre: pluriel(d.utile, 'chance étouffée'), bloc: pluriel(d.utile, 'tir bloqué'), coin: pluriel(d.utile, 'mineure provoquée'), policier: pluriel(d.utile, 'bagarre gagnée'), vol: 'un but volé', ecran: pluriel(d.utile, 'chance rendue plus dangereuse') }[d.cle] || '') : ''].filter(Boolean).join(', ') || 'rien';
  const cartes = c => (F.rendement[c].length ? `<ul class="rend">${F.rendement[c].map(d => `<li class="fam-${FAMILLE[d.cle]}"><b>${esc(d.nom)}</b><span>jouée ${d.n} fois</span><em>${donne(d)}</em></li>`).join('')}</ul>` : '<p class="rien">Aucune carte jouée.</p>');
  const bl = F.blessures.length ? `<ul class="inf">${F.blessures.map(b => `<li class="${b.fini ? 'fini' : ''}">${visage(b.joueur)}<b>${esc(nomCourt(b.joueur))} <small>${esc(M[b.cote].tag)}</small></b><span>${b.fini ? `${b.civiere ? 'sorti sur une civière' : esc(b.nom)} · fini pour la run` : `${esc(b.nom)} · ${pluriel(b.matchs, 'match')}`}</span></li>`).join('')}</ul>` : '<p class="rien">Personne.</p>';
  return `<div class="fin">
    <header class="f-tete ${gagne ? 'v' : 'd'}"><h1>${gagne ? 'Victoire' : 'Défaite'}${F.barrage ? ' aux tirs de barrage' : F.prolongation ? ' en prolongation' : ''}</h1>
      <p class="score">${ecusson(E.moi, 44)}<b>${esc(M.A.tag)}</b><strong>${F.pointage.A} – ${F.pointage.B}</strong><b>${esc(M.B.tag)}</b>${ecusson(E.lui, 44)}</p></header>
    ${sommaireDuJeu(M)}
    <section><h2>Ce que tes cartes ont donné</h2>${cartes('A')}<h2>Les leurs</h2>${cartes('B')}</section>
    <section><h2>L'infirmerie</h2>${bl}</section>
    ${E.suite ? bonusGagnesHtml(E.suite) : ''}
  </div>
  ${E.suite ? `<div class="bas"><button type="button" class="btn go" data-a="comptoir">${E.suite.k >= SUITE.MATCHS ? 'La feuille de la mini-saison' : `Au comptoir · +${E.suite.gain} 🪙`}</button></div>` : '<div class="bas deux"><button type="button" class="btn" data-a="changer">Changer de clubs</button><button type="button" class="btn go" data-a="rejouer">Rejouer</button></div>'}`;
}

/* Les noms que le direct affiche, comme au Rogue : le sigle au bandeau (« MTL »), et sous lui le nom court et la saison (« Canadiens 1976-77 ») ;
   ceux de ces clubs-saisons, jamais ceux d'une partie du 82-0 (le jeu nomme « ton club » celui qui a isPlayer). */
const courtDe = t => (CLUBS[indexDuTag(t.tag)] || { court: t.tag }).court;
const ctxDuDirect = () => ({ ...ctx.direct, teamLabel: t => `${courtDe(t)} ${t.season || ''}`.trim(), teamShort: courtDe, tagCourt: t => t.tag });
function lancerDirect() {
  const M = E.M;
  E.pres = null; E.reprendre = null;
  diffuserMatch({ feuille: M.journal, A: { ...M.A.T, isPlayer: true }, B: { ...M.B.T, isPlayer: false }, titre: SOIRS[E.soir] ? SOIRS[E.soir].nom : 'Un match', sousTitre: E.local === 'A' ? 'À domicile' : 'Sur la route',
    etat: 'Le match roule ; aux arrêts, chaque club joue une carte', graine: Math.abs([...String(E.graine)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) || 1, ctx: ctxDuDirect(), sansSortie: true,
    onTermine: () => {
      if (!E) return;
      lacherLeBanc();
      if (E.suite) apresLeMatchDeLaSuite(M);
      E.phase = 'fin'; E.feuille = null; rendre(); },
    moteur: {
      borne: () => (M.fini ? Infinity : M.horloge), fini: () => !!M.fini, lignes: () => lignesDeCartes(M), surTemps: t => majBanc(t),
      onArret: reprendre => { E.reprendre = reprendre; E.feuille = { sorte: 'moment' }; rendre(); },
      auBout: () => { let garde = 0; while (!M.fini && garde++ < 60) avancer(M, M.attente ? 'coach' : null); E.feuille = null; E.reprendre = null; rendre(); },
    } });
  brancherLeBanc(surClic);
}

/* ====================================================================================================================
 * L'ENTRE-DEUX : cinq matchs du plus faible au plus fort, le comptoir (des pochettes et des bonus en jetons, prix et chances
 * affichés avant d'acheter), l'atelier en trois volets (l'alignement, le banc, le paquet). Deux objets, ni l'un ni l'autre
 * l'écran (le volet ouvert, la pochette qu'on vient d'ouvrir sont dans `E`) :
 *   — `E.J`, TA COLLECTION (js/collection.js ; JP, 10 déc. 2026 : *la collection se garde*) : tes cartes de jeu, tes charges
 *     d'adjoint, tes jetons, tes bonus, ton paquet. Elle vit au cartable et s'y garde à chaque geste qui la change (une
 *     pochette, un bonus, le paquet, un match joué) : ouvrir le mode ou une mini-saison n'écrit rien ;
 *   — `E.suite`, LA MINI-SAISON : { k (matchs joués), adversaires (index dans CLUBS), gain, club [{ cle, forte, dedans }] (les
 *     cartes que ton club donne : celles des badges de tes joueurs, le temps d'arrêt, la mise en place, le réservoir), ceinture
 *     (les charges du match), resultats, gagnes (les bonus gagnés au dernier match) }.
 * ==================================================================================================================== */
const SUITE = { VICTOIRE: 40, PROLONGATION: 25, DEFAITE: 15, PAQUET_MIN: 12, PAQUET_MAX: COLLECTION.PAQUET_MAX, MATCHS: 5, VICTOIRES: 3 };
const NIV = n => '◆'.repeat(n);
const POCHE_DIT = {
  jeu: () => `${COLLECTION.PAR_POCHETTE} cartes de jeu pour ta collection.`,
  banc: () => `${COLLECTION.CHARGES_PAR_POCHETTE} charges d'adjoint pour ta collection.`,
};
const CHANCES = {
  jeu: () => `Le niveau de chaque carte : ${CHANCES_DE_NIVEAU.map((p, i) => `${NIV(i + 1)} ${Math.round(100 * p)} %`).join(', ')}. Dans un niveau, chaque carte de jeu sur glace ou à conditions sort à chances égales.`,
  banc: () => `Chaque charge : ${CHANCES_DU_BANC.map(([k, p]) => `${ADJOINTS[k].nom.charAt(0).toLowerCase()}${ADJOINTS[k].nom.slice(1)} ${Math.round(100 * p)} %`).join(', ')}.`,
};
const forceDuClub = k => { const js = poolDe(k).map(p => cote20(p) ?? 0).sort((a, b) => b - a).slice(0, 18); return js.reduce((a, x) => a + x, 0) / js.length; };
const hasardDe = cle => { let h = 2166136261; for (const ch of cle) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; };
/* Garder la collection au cartable ; l'accueil du lot de départ s'efface : elle est à toi pour de bon. */
const garder = () => { garderLeJeu(E.J); E.neuve = 0; };
/* Ta collection telle que le cartable la garde ; null avant ta première mini-saison. */
const laCollection = () => E.J || relireLaCollection(jeuDuCartable());
const dansLeClub = () => E.suite.club.filter(c => c.dedans);
const tailleTotale = () => dansLeClub().length + tailleDuPaquet(E.J);
async function ouvrirLaSuite() {
  const de = hasardDe(`${E.graine}:suite`), autres = CLUBS.map((_, k) => k).filter(k => k !== E.moi);
  for (let i = autres.length - 1; i > 0; i--) { const j = Math.floor(de() * (i + 1)); [autres[i], autres[j]] = [autres[j], autres[i]]; }
  const cinq = autres.slice(0, SUITE.MATCHS);
  await chargerLesClubs([E.moi, ...cinq]);
  if (!E || E.erreur) return;
  const adversaires = cinq.sort((a, b) => forceDuClub(a) - forceDuClub(b));
  const lue = relireLaCollection(jeuDuCartable());
  E.J = lue || collectionNeuve(); E.neuve = lue ? 0 : tailleDuPaquet(E.J);
  // Ce que ton club donne, hors de la collection : le paquet d'office moins ses cartes à collectionner. Trop épais avec la
  // collection, il laisse au vestiaire ses dernières cartes (les moins fortes) jusqu'à la borne.
  const M0 = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(adversaires[0]), graine: `${E.graine}:base`, humain: null, cartes: false });
  const club = M0.A.paquet.filter(c => !A_COLLECTIONNER.includes(c.cle)).map(c => ({ cle: c.cle, forte: !!c.forte, dedans: true }));
  const ceinture = { ...REGLE.CEINTURE };
  for (const [k, n] of Object.entries(E.J.adjoints)) ceinture[k] = (ceinture[k] || 0) + n;
  E.suite = { k: 0, adversaires, gain: 0, club, ceinture, resultats: [], gagnes: [] };
  for (let i = club.length - 1; i >= 0 && tailleTotale() > SUITE.PAQUET_MAX; i--) club[i].dedans = false;
  E.volet = 'paquet'; E.ouverte = null;
  E.lui = adversaires[0]; E.phase = 'atelier';
  rendre();
}
/* Le match fini : les jetons, les charges dépensées, les bonus gagnés, tout à la collection, et la collection au cartable. */
function apresLeMatchDeLaSuite(M) {
  const S = E.suite, J = E.J, v = M.vainqueur === 'A', gain = v ? SUITE.VICTOIRE : (M.prolongation ? SUITE.PROLONGATION : SUITE.DEFAITE);
  S.resultats.push({ v, score: `${M.pointage.A}-${M.pointage.B}`, nom: `${ctx.nom(CLUBS[E.lui].tag)} ${CLUBS[E.lui].saison}`, gain });
  J.jetons += gain; S.gain = gain; S.ceinture = { ...M.A.ceinture }; apresLesCharges(J, M.A.ceinture);
  nourrirLaCollection(J, resumeDuMatch(M, 'A'), `${E.graine}:m${S.k}`);
  S.gagnes = [];
  if (v && forceDuClub(E.lui) > forceDuClub(E.moi)) { J.bonus.plus++; S.gagnes.push('plus'); }
  S.k++;
  if (S.k >= SUITE.MATCHS && S.resultats.filter(r => r.v).length >= SUITE.VICTOIRES) { J.bonus.garantie++; S.gagnes.push('garantie'); }
  E.ouverte = null;
  garder();
}
const resultatsHtml = S => `<ol class="res">${S.resultats.map(r => `<li class="${r.v ? 'v' : 'd'}"><b>${r.v ? 'Victoire' : 'Défaite'} ${r.score}</b> contre ${esc(r.nom)} <span>+${r.gain} 🪙</span></li>`).join('')}</ol>`;
const bonusGagnesHtml = S => (S.gagnes.length ? `<section class="gagnes"><h2>Bonus gagné</h2>${S.gagnes.map(k => `<p><b>${esc(BONUS[k].nom)}</b> ${esc(BONUS[k].dit)}</p>`).join('')}</section>` : '');
/* Une carte de jeu de la collection, en tuile : son icône, son nom, son niveau, puis ce qu'on en dit (`bas`). */
const tuile = (cle, bas, cls = '', attrs = '') => { const d = CARTES[cle]; return `<${attrs ? 'button type="button"' : 'div'} class="tuile fam-${FAMILLE[cle]} ${cls}" ${attrs}><span class="mc-ico" aria-hidden="true">${d.ico}</span><b>${esc(d.nom)}</b><span class="c-niv" aria-label="niveau ${d.niveau || 1}">${NIV(d.niveau || 1)}</span><em>${bas}</em></${attrs ? 'button' : 'div'}>`; };
/* Ce qui vient de sortir d'une pochette, carte par carte : nouvelle à ta collection, ou un doublon de plus. */
function ouverteHtml() {
  const o = E.ouverte; if (!o) return '';
  const lignes = o.sorte === 'jeu'
    ? `<div class="tuiles sorties">${o.sorties.map(x => tuile(x.cle, x.sort === 'nouvelle' ? 'Nouvelle' : `Doublon · ×${x.n}`, x.sort === 'nouvelle' ? 'neuve' : '')).join('')}</div>`
    : `<ul class="jouees">${o.sorties.map(x => `<li><b>${ADJOINTS[x.adjoint].ico} ${esc(ADJOINTS[x.adjoint].nom)}</b><span>×${x.n}</span><em>une charge de plus</em></li>`).join('')}</ul>`;
  return `<div class="mc-lg ouverte" aria-live="polite"><h4>Dans la pochette</h4>${lignes}${o.sorte === 'jeu' ? '<p class="rien">Elles sont à ta collection : mets-les au paquet à l\'atelier.</p>' : ''}</div>`;
}
function comptoirHtml() {
  const S = E.suite, J = E.J, prochain = CLUBS[S.adversaires[S.k]];
  const une = ([cle, p]) => `<div class="poc"><h4><span aria-hidden="true">${p.ico}</span> ${esc(p.nom)}</h4><p>${esc(POCHE_DIT[cle]())}</p><p class="rien">${esc(CHANCES[cle]())}</p><button type="button" class="btn ${J.jetons >= p.prix ? 'go' : ''}" data-a="acheter" data-v="${cle}" ${J.jetons >= p.prix ? '' : 'disabled'}>${J.jetons >= p.prix ? `Ouvrir · ${p.prix} 🪙` : `Il te manque ${p.prix - J.jetons} 🪙`}</button></div>`;
  const bonus = ([cle, b]) => `<div class="poc"><h4>${esc(b.nom)}${J.bonus[cle] ? ` <small>×${J.bonus[cle]} en réserve</small>` : ''}</h4><p>${esc(b.dit)}</p><p class="rien">${esc(b.gagne)} Ou il s'achète ici.</p><button type="button" class="btn" data-a="bonus" data-v="${cle}" ${J.jetons >= b.prix ? '' : 'disabled'}>${J.jetons >= b.prix ? `Acheter · ${b.prix} 🪙` : `Il te manque ${b.prix - J.jetons} 🪙`}</button></div>`;
  return `<div class="avant entre"><header class="f-tete"><span class="av-b">${fermerBtn}</span><h1>Le comptoir</h1><p class="score"><span>${S.k ? `Match ${S.k} sur ${SUITE.MATCHS} joué` : 'Avant le premier match'} · <b>${J.jetons} 🪙</b></span></p></header>
    ${S.resultats.length ? `<section><h2>Les résultats</h2>${resultatsHtml(S)}</section>` : ''}
    <section><h2>Les pochettes <button type="button" class="mc-lien" data-a="collection">Ta collection ›</button></h2><div class="pocs">${Object.entries(POCHETTES).map(une).join('')}</div>${ouverteHtml()}<p class="rien">Une pochette de joueurs n'est pas encore au comptoir de cet essai.</p></section>
    <section><h2>Les bonus</h2><div class="pocs">${Object.entries(BONUS).map(bonus).join('')}</div></section>
    <section><h2>Le prochain adversaire</h2><p><b>${esc(ctx.nom(prochain.tag))} ${esc(prochain.saison)}</b></p>${faitsHtml(S.adversaires[S.k])}</section></div>
    <div class="bas"><button type="button" class="btn go" data-a="atelier">À l'atelier</button></div>`;
}
function atelierHtml() {
  const S = E.suite, J = E.J, prochain = CLUBS[S.adversaires[S.k]], n = tailleTotale(), ok = n >= SUITE.PAQUET_MIN && n <= SUITE.PAQUET_MAX;
  const onglets = [['alignement', 'L\'alignement'], ['banc', 'Le banc'], ['paquet', `Le paquet · ${n}`]].map(([k, t]) => `<button type="button" class="btn ${E.volet === k ? 'on' : ''}" data-a="volet" data-v="${k}" aria-pressed="${E.volet === k}">${t}</button>`).join('');
  let corps = '';
  if (E.volet === 'paquet') {
    const vue = n ? Math.round(10 * REGLE.PIGE * 9.6 / n) / 10 : 0;
    const mienne = Object.keys(J.cartes).sort((a, b) => (CARTES[a].niveau || 1) - (CARTES[b].niveau || 1) || CARTES[a].nom.localeCompare(CARTES[b].nom));
    corps = `${E.neuve ? `<p class="adt accueil">Ta collection commence : ${pluriel(E.neuve, 'carte')} de départ, toutes au paquet, et ${COLLECTION.JETONS_DE_DEPART} 🪙. Elle se garde d'une partie à l'autre.</p>` : ''}
      <p class="adt">Entre ${SUITE.PAQUET_MIN} et ${SUITE.PAQUET_MAX} cartes. À chaque arrêt, ${REGLE.PIGE} cartes sortent du paquet ; un match compte environ dix arrêts. Avec ${n} cartes, chaque carte passe sous ta main environ <b>${fr(vue)} fois par match</b> : un paquet mince revoit ses meilleures cartes, un paquet épais a réponse à tout.</p>
      <h3 class="sous">De ta collection <small>${tailleDuPaquet(J)} au paquet · un exemplaire par carte que tu as, ${COLLECTION.PAR_CARTE} au plus</small> <button type="button" class="mc-lien" data-a="collection">Toute ta collection ›</button></h3>
      <div class="tuiles">${mienne.map(cle => { const x = J.cartes[cle], k = J.paquet[cle] || 0; return tuile(cle, `${k} au paquet sur ${x.n}`, k ? '' : 'hors', `data-a="auPaquet" data-v="${cle}" aria-label="${esc(CARTES[cle].nom)} : ${k} au paquet sur ${x.n}"`); }).join('')}</div>
      <h3 class="sous">De ton club <small>les badges de tes joueurs, et ce que tout club a</small></h3>
      <div class="mains">${S.club.map((c, i) => { const d = CARTES[c.cle]; return `<button type="button" class="carte fam-${FAMILLE[c.cle]} ${c.forte ? 'forte' : ''} ${c.dedans ? '' : 'hors'}" data-a="bascule" data-v="${i}" aria-pressed="${c.dedans}"><span class="c-tete"><span class="mc-ico" aria-hidden="true">${d.ico}</span><b>${esc(d.nom)}${c.forte ? ' ★' : ''}</b><em>${c.dedans ? 'dans le paquet' : 'laissée au vestiaire'}</em></span><span class="c-cout">${coutHtml(c.cle, d)}</span><span class="c-tx">${esc(c.forte && d.fort ? d.fort : d.texte)}</span></button>`; }).join('')}</div>`;
  } else if (E.volet === 'banc') {
    corps = `<p class="adt">Les adjoints sont des charges : chacune sert une fois, à l'arrêt qui lui convient. Ton club en donne quelques-unes ; celles de ta collection s'y ajoutent, et celles du club partent d'abord.</p><ul class="jouees">${['physio', 'gardiens', 'avantage', 'desavantage', 'mises', 'video', 'eclaireur'].map(k => `<li><b>${ADJOINTS[k].ico} ${esc(ADJOINTS[k].nom)}</b><span>×${S.ceinture[k] || 0}</span><em>${esc(ADJOINTS[k].texte)}</em></li>`).join('')}<li><b>${ADJOINTS.arret.ico} ${esc(ADJOINTS.arret.nom)}</b><span>carte</span><em>Le huitième adjoint voyage dans ton paquet : ${esc(CARTES.arret.texte)}</em></li></ul><p class="rien">Le coach passif à choisir parmi quatre ou cinq n'est pas dans cet essai.</p>`;
  } else {
    const js = poolDe(E.moi).slice().sort((a, b) => (cote20(b) ?? 0) - (cote20(a) ?? 0)).slice(0, 20);
    corps = `<p class="adt">Tes joueurs amènent leurs badges, donc leurs cartes de badge. Les trios et les paires se brassent au match, à l'entracte. Changer un joueur de l'alignement ici n'est pas encore possible dans cet essai.</p><div class="mc-lg"><ul>${js.map(p => joueurLigne(p)).join('')}</ul></div>${bulleHtml()}`;
  }
  return `<div class="avant entre"><header class="f-tete"><span class="av-b">${fermerBtn}</span><h1>L'atelier</h1><p class="score"><span>Match ${S.k + 1} sur ${SUITE.MATCHS} · ${J.jetons} 🪙<br>contre ${esc(ctx.nom(prochain.tag))} ${esc(prochain.saison)}</span></p></header>
    <div class="volets">${onglets}</div><section>${corps}</section>
    <section><h2>L'adversaire qui vient</h2>${faitsHtml(S.adversaires[S.k])}</section></div>
    <div class="bas deux"><button type="button" class="btn" data-a="comptoir">Au comptoir</button><button type="button" class="btn go" data-a="partir" ${ok ? '' : 'disabled'}>${ok ? 'Au match' : `Paquet : ${SUITE.PAQUET_MIN} à ${SUITE.PAQUET_MAX} cartes`}</button></div>`;
}
function bilanHtml() {
  const S = E.suite, v = S.resultats.filter(r => r.v).length;
  return `<div class="avant entre"><header class="f-tete ${v >= SUITE.VICTOIRES ? 'v' : 'd'}"><h1>La mini-saison : ${v} victoire${v > 1 ? 's' : ''} sur ${SUITE.MATCHS}</h1><p class="score"><span>${E.J.jetons} 🪙 en poche · ${pluriel(Object.keys(E.J.cartes).length, 'carte')} sur ${A_COLLECTIONNER.length} dans ta collection</span></p></header>
    <section><h2>Les cinq matchs</h2>${resultatsHtml(S)}</section>${bonusGagnesHtml(S)}</div>
    <div class="bas deux"><button type="button" class="btn" data-a="quitter">Retour au menu</button><button type="button" class="btn go" data-a="changer">Recommencer</button></div>`;
}
/*
 * TA COLLECTION, en feuille : chaque carte à collectionner, par sorte puis par niveau, celles que tu as avec leurs exemplaires
 * et ce qui en est au paquet, celles qui manquent en gris ; tes charges d'adjoint, tes bonus et tes jetons. Avant ta
 * première mini-saison, la même grille, toute grise, et ce qui t'attend.
 */
function collectionHtml() {
  const J = laCollection();
  const tete = J ? `${Object.keys(J.cartes).length} sur ${A_COLLECTIONNER.length} cartes · ${pluriel(Object.values(J.cartes).reduce((a, x) => a + x.n, 0), 'exemplaire')} · ${J.jetons} 🪙` : `Elle commence à ta première mini-saison : ${pluriel(tailleDuPaquet(collectionNeuve()), 'carte')} de départ et ${COLLECTION.JETONS_DE_DEPART} 🪙.`;
  const sorte = (s, titre) => `<h4>${titre}</h4>${[1, 2, 3, 4, 5].map(niv => { const ks = A_COLLECTIONNER.filter(k => CARTES[k].sorte === s && (CARTES[k].niveau || 1) === niv); if (!ks.length) return '';
    return `<div class="tuiles">${ks.map(k => { const x = J && J.cartes[k]; return tuile(k, x ? `×${x.n}${J.paquet[k] ? ` · ${J.paquet[k]} au paquet` : ''}` : 'à trouver', x ? '' : 'manque'); }).join('')}</div>`; }).join('')}`;
  const adj = J && Object.keys(J.adjoints).length ? `<ul class="jouees">${Object.entries(J.adjoints).map(([k, n]) => `<li><b>${ADJOINTS[k].ico} ${esc(ADJOINTS[k].nom)}</b><span>×${n}</span><em>${esc(ADJOINTS[k].texte)}</em></li>`).join('')}</ul>` : '<p class="rien">Aucune charge à toi : elles sortent de la pochette du banc.</p>';
  const M = J && J.maudites ? Object.entries(J.maudites) : [];
  const maudites = M.length ? `<h4>Tes cartes maudites</h4><div class="tuiles">${M.map(([k, n]) => tuile(k, `×${n} · toujours au paquet`)).join('')}</div>` : '';
  const bonus = Object.entries(BONUS).map(([k, b]) => `<li><b>${esc(b.nom)}</b><span>×${J ? J.bonus[k] : 0}</span><em>${esc(b.dit)} ${esc(b.gagne)}</em></li>`).join('');
  return `<div class="feuille collection" role="dialog" aria-label="Ta collection"><div class="fh"><h3>Ta collection</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">${esc(tete)}</p>${sorte('jeu', 'Les jeux sur glace')}${sorte('cond', 'Les cartes à conditions')}${maudites}
    <h4>Tes adjoints</h4>${adj}<h4>Tes bonus</h4><ul class="jouees">${bonus}</ul></div>`;
}

/* ---------- le rendu ---------- */
const lesSiennes = f => (f.sorte === 'regles' ? reglesHtml() : f.sorte === 'collection' ? collectionHtml() : '');
function rendre() {
  if (!el) return;
  const M = E.M;
  el.style.setProperty('--club-vif', CLUBS[E.moi].vif);
  if (E.phase === 'match') { el.className = 'surdirect'; el.innerHTML = feuilleHtml(M, lesSiennes); return; }
  const corps = E.phase === 'avant' ? avantHtml() : E.phase === 'comptoir' ? comptoirHtml() : E.phase === 'atelier' ? atelierHtml() : E.phase === 'bilan' ? bilanHtml() : finHtml(M);
  el.className = E.phase === 'fin' ? 'fn' : 'av';
  el.innerHTML = corps + (E.phase === 'fin' ? '' : feuilleHtml(M, lesSiennes));
}

/* ---------- les gestes ---------- */
function nouveauSoir(alterner) {
  E.graine = nouvelleGraine();
  E.soir = soirDeLaGraine(E.graine);
  E.local = alterner ? (E.local === 'A' ? 'B' : 'A') : 'A';
}
const GESTES = {
  quitter() { fermerMatchCartes(); return true; },
  moi(v) { E.moi = Number(v); chargerLesClubs([E.moi]); }, lui(v) { E.lui = Number(v); chargerLesClubs([E.lui]); },
  amort() { E.aMort = !E.aMort; },
  lieu(v) { E.local = v; },
  hasard(v) { let k; do k = Math.floor(Math.random() * CLUBS.length); while (k === E.moi || k === E.lui); E[v] = k; chargerLesClubs([k]); },
  partir() {
    const S = E.suite;
    if (!pret(E.moi) || !pret(E.lui)) return true;
    if (!E.origines) { chargerOrigines().then(() => { if (!E) return; E.origines = true; GESTES.partir(); }); return true; }
    E.M = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(E.lui), graine: S ? `${E.graine}:m${S.k}` : E.graine, aMort: E.aMort, local: S ? (S.k % 2 ? 'B' : 'A') : E.local, soir: S ? soirDeLaGraine(`${E.graine}:m${S.k}`) : E.soir, humain: 'A',
      ...(S ? { paquets: { A: [...dansLeClub().map(({ cle, forte }) => ({ cle, forte })), ...paquetDeLaCollection(E.J)] }, ceintures: { A: S.ceinture } } : {}) });
    if (S) { E.soir = E.M.soir; E.local = E.M.local; }
    E.phase = 'match'; E.feuille = null;
    avancer(E.M); rendre(); lancerDirect();
    return true;
  },
  ...GESTES_DE_L_ARRET,
  regles() { E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'regles' }; },
  suite() { E.suite = null; ouvrirLaSuite(); return true; },
  comptoir() { const S = E.suite; if (S.k < SUITE.MATCHS) E.lui = S.adversaires[S.k]; E.phase = S.k >= SUITE.MATCHS ? 'bilan' : 'comptoir'; E.M = null; },
  atelier() { E.phase = 'atelier'; },
  volet(v) { E.volet = v; },
  bascule(v) { const c = E.suite.club[Number(v)]; c.dedans = !c.dedans; },
  auPaquet(v) { changerAuPaquet(E.J, v); garder(); },
  collection() { E.retour = null; E.feuille = { sorte: 'collection' }; },
  bonus(v) { if (acheterBonus(E.J, v)) garder(); },
  acheter(v) {
    const J = E.J, total = Object.values(J.cartes).reduce((a, x) => a + x.n, 0);
    const sorties = ouvrirPochette(J, v, hasardDe(`${E.graine}:poche:${v}:${E.suite.k}:${J.jetons}:${total}`));
    if (!sorties) return;
    if (v === 'banc') for (const x of sorties) E.suite.ceinture[x.adjoint] = (E.suite.ceinture[x.adjoint] || 0) + 1;
    E.ouverte = { sorte: v, sorties };
    garder();
  },
  rejouer() { nouveauSoir(true); GESTES.partir(); return true; },
  changer() { nouveauSoir(true); E.suite = null; E.phase = 'avant'; E.M = null; E.feuille = null; clearTimeout(E.minuterie); },
};
