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
import { autoRoster, copieDeJoueur, badgesDe, nouvelleGraine } from './sim.js';
import { cote20 } from './niveaux.js';
import { estD } from './util.js';
import { couleurVive } from './logos.js';
import { creerMatch, avancer, rafraichir, feuilleDeFin, nomCourt, jambesDe, identiteDe, nomUnite, brassageLegal, brasser, SOIRS, soirDeLaGraine, attaqueDe, defenseDe,
  quiPorte, carteDuBadge, nomDuBadge, axeDe, auCachot, ADJOINTS, CARTES, FAMILLE, REGLE, RENCONTRES } from './combat.js';
import { diffuserMatch } from './direct.js';
import { sommaireHtml } from './bilan.js';
import { jeuDuCartable, garderLeJeu } from './cartable.js';
import { COLLECTION, A_COLLECTIONNER, CHANCES_DE_NIVEAU, CHANCES_DU_BANC, POCHETTES, BONUS, collectionNeuve, relireLaCollection, changerAuPaquet, tailleDuPaquet,
  paquetDeLaCollection, ouvrirPochette, acheterBonus, apresLesCharges } from './collection.js';

/* Les treize clubs-saisons du prototype, d'époques différentes (son scripts/clubs.mjs), et leur nom court. */
const CLUBS = [['1976-77', 'MTL', 'Canadiens'], ['1974-75', 'PHI', 'Flyers'], ['1984-85', 'EDM', 'Oilers'], ['1992-93', 'PIT', 'Penguins'], ['2001-02', 'DET', 'Red Wings'],
  ['2018-19', 'TBL', 'Lightning'], ['2001-02', 'NJD', 'Devils'], ['1998-99', 'BUF', 'Sabres'], ['2010-11', 'BOS', 'Bruins'], ['1974-75', 'WSH', 'Capitals'],
  ['1992-93', 'SJS', 'Sharks'], ['2006-07', 'ANA', 'Ducks'], ['2003-04', 'CGY', 'Flames']].map(([saison, tag, court]) => ({ saison, tag, court, vif: couleurVive(tag) }));
const PALIERS = ['', 'Bronze', 'Argent', 'Or', 'Platine'], ORD = ['1er', '2e', '3e', '4e'];

let ctx = null, el = null, E = null;
const SHARDS = new Map();
const esc = s => ctx.esc(String(s));
const calme = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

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
/* Le banc vit dans le direct (#liveModal .live-etat), hors de la couche : il a son écouteur le temps du match. */
let banc = null;
function lacherLeBanc() { if (banc) banc.removeEventListener('click', surClic); banc = null; }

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
const visage = (p, cls = '') => `<span class="vis rond-visage ${cls}">${ctx.mug(p)}</span>`;
const visages = (js, cls = '') => `<span class="pile ${cls}">${js.map(p => visage(p)).join('')}</span>`;
const noms = (js, sep = ' · ') => (js || []).map(nomCourt).join(sep);
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const role = p => { const b = badgesDe(p)[0]; return b ? `${b.court || b.nom} ${PALIERS[b.palier]}` : ''; };
const fr = x => String(Math.round(x * 10) / 10).replace('.', ',');
const pct = x => `${Math.max(1, Math.round(100 * x))} %`;
const fermerBtn = '<button type="button" class="aide-b" data-a="quitter" aria-label="Retour au menu">✕</button>';
/* Les faits d'un club (sa saison, dans le shard) : la fiche et les tendances. */
function faitsHtml(k) {
  if (!pret(k)) return '<p class="rien">Sa saison se charge…</p>';
  return `<ul class="faits">${identiteDe(CLUBS[k].saison, CLUBS[k].tag).faits.map(f => `<li><span>${esc(f.titre)}</span><b>${esc(f.texte)}</b><em>${esc(f.chiffre)}</em></li>`).join('')}</ul>`;
}
/* Les jambes d'une unité en un mot parmi quatre (le mot du jeu : frais, bon, fatigué, à bout), et sa barre. */
const motJambes = e => (e >= 3 ? 'frais' : e >= 2 ? 'bon' : e >= REGLE.SEUIL_A_BOUT ? 'fatigué' : 'à bout');
const barre = (e, sur) => `<span class="bn-b ${{ frais: 'frais', bon: 'bon', fatigué: 'fatigue', 'à bout': 'about' }[motJambes(e)]} ${sur ? 'sur' : ''}"><i style="width:${Math.round(100 * Math.min(1, e / REGLE.SOUFFLE_MAX))}%"></i></span>`;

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

/* ---------- la feuille d'arrêt : la situation, ce qu'on sait d'eux, tes cartes (deux de base, puis celles de ta main qui conviennent) ---------- */
const miniCarte = (f, qui) => `<span class="mc ${qui} fam-${f.carte ? FAMILLE[f.carte] : f.sorte === 'adjoint' ? 'jeu' : 'base'}"><small>${qui === 'moi' ? 'Toi' : 'Eux'}</small><b>${f.ico ? `${f.ico} ` : ''}${esc(f.nom)}</b>${f.porteur ? `<em>${esc(nomCourt(f.porteur))}</em>` : ''}</span>`;
function optionHtml(o) {
  const fam = o.carte ? FAMILLE[o.carte.cle] : o.sorte === 'adjoint' ? 'jeu' : 'base', L = o.lecture || [];
  const val = v => (v == null ? '–' : typeof v === 'number' ? fr(v) : esc(v));
  const duel = L.length === 2 ? `<span class="c-duel"><span>${esc(L[0][0])}<b>${val(L[0][1])}</b></span><i>contre</i><span>${esc(L[1][0])}<b>${val(L[1][1])}</b></span></span>` : '';
  const rq = o.risque ? `<span class="c-rq">${esc(nomCourt(o.porteur))} · usé : risque de blessure ${pct(o.risque.blessure)}${o.risque.perte >= 0.005 ? `, de le perdre ${pct(o.risque.perte)}` : ''}</span>` : '';
  const part = o.part ? `<span class="c-rq part">Chance que le jeu parte : ${pct(o.part)}</span>` : '';
  const cond = o.condition ? `<span class="c-cond ${o.condition.ok ? 'oui' : 'non'}">${o.condition.ok ? '✔ Condition remplie' : '✘ Condition pas remplie'} : ${esc(o.condition.dit)}</span>` : '';
  const niv = o.niveau ? `<span class="c-niv" aria-label="niveau ${o.niveau}">${'◆'.repeat(o.niveau)}</span>` : '';
  return `<button type="button" class="carte opt fam-${fam} ${o.carte && o.carte.forte ? 'forte' : ''} ${o.choix ? 'choix' : ''}" data-a="jouer" data-v="${esc(o.cle)}">
    <span class="c-tete"><span class="mc-ico" aria-hidden="true">${o.ico || ''}</span><b>${esc(o.choix ? CARTES[o.carte.cle].nom : o.nom)} ${niv}</b><em>${o.sorte === 'carte' ? (o.choix ? 'pigée · un choix' : 'pigée') : o.sorte === 'adjoint' ? 'adjoint' : 'de base'}</em></span>
    ${o.choix ? `<span class="c-choix">${esc(o.choix)}</span>` : ''}<span class="c-cout">${o.porteur ? `${esc(nomCourt(o.porteur))} · ` : ''}${esc(o.cout)}</span><span class="c-tx">${esc(o.texte.charAt(0).toUpperCase() + o.texte.slice(1))}</span>${cond}${part}${rq}${duel}</button>`;
}
function momentHtml(M) {
  const m = M.attente.m.A, O = M.B, u = m.eux.unite;
  const def = Object.entries(m.eux.defausse).map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', ');
  const eux = `${u ? `Leur coach s'apprête à envoyer leur ${ORD[u.trio]} trio (Attaque ${attaqueDe(O.U.F[u.trio]) ?? '–'} · Défense ${defenseDe(O.U.F[u.trio]) ?? '–'}).` : 'Sur la route, tu ne vois pas leur unité.'} Ils jouent une carte en même temps que toi : ${pluriel(m.eux.paquet, 'carte')} dans leur paquet${def ? ` ; déjà jouées : ${esc(def)}` : ''}.`;
  return `<div class="feuille moment" role="dialog" aria-label="${esc(m.nom)}"><div class="fh"><h3>${esc(m.nom)}</h3><button type="button" class="btn" data-a="main">Mon paquet · ${M.A.paquet.length}</button></div>
    <p class="sit">${esc(m.situation)}</p><p class="eux">${eux}</p><p class="liens"><button type="button" class="mc-lien" data-a="lignes" data-v="A">Tes unités ›</button><button type="button" class="mc-lien" data-a="lignes" data-v="B">Leurs unités et leurs faits ›</button>${u ? `<button type="button" class="mc-lien" data-a="fiche" data-v="B:F:${u.trio}">Le trio qu'ils envoient ›</button>` : ''}</p>
    <div class="opts">${m.options.map(optionHtml).join('')}${m.main.map(x => `<div class="carte opt grise fam-${FAMILLE[x.carte.cle]}" aria-disabled="true"><span class="c-tete"><span class="mc-ico" aria-hidden="true">${CARTES[x.carte.cle].ico || ''}</span><b>${esc(CARTES[x.carte.cle].nom)}</b><em>pigée</em></span><span class="c-non">Pas maintenant : ${esc(x.raison)}.</span></div>`).join('')}</div>
    ${m.brassage ? `<button type="button" class="btn brasser" data-a="brassage">Brasser tes trios d'abord · ${pluriel(M.A.echanges, 'échange')}</button>` : ''}</div>`;
}
function retourHtml(M) {
  const A = E.feuille.arret, moi = M.A;
  return `<div class="feuille retour" role="dialog" aria-label="Les deux cartes"><div class="fh"><h3>Les deux cartes</h3><button type="button" class="btn go petit" data-a="continuer">Au jeu</button></div>
    <div class="pa-c">${miniCarte(A.cartes.A, 'moi')}<i>contre</i>${miniCarte(A.cartes.B, 'lui')}</div><p class="pa-r">${esc(A.texte)}</p>
    ${moi.echanges > 0 && A.cartes.A.carte === 'arret' ? `<button type="button" class="btn brasser" data-a="brassage">Brasser : ${pluriel(moi.echanges, 'échange')}</button>` : ''}</div>`;
}
/* Le coût d'une carte en jambes, et qui peut la porter. */
const coutHtml = (cle, d) => `${d.cout ? `−${d.cout} de jambes · ` : ''}${esc(quiPorte(cle))}`;
function mainHtml(M) {
  const m = M.attente ? M.attente.m.A : null, S = M.A;
  const une = c => { const d = CARTES[c.cle], off = m && m.options.some(o => o.carte === c), r = m ? (m.main.find(x => x.carte === c) || {}).raison : null;
    return `<div class="carte fam-${FAMILLE[c.cle]} ${c.forte ? 'forte' : ''}" ${m && !off ? 'aria-disabled="true"' : ''}><span class="c-tete"><span class="mc-ico" aria-hidden="true">${d.ico}</span><b>${esc(d.nom)}${c.forte ? ' ★' : ''}</b></span><span class="c-cout">${coutHtml(c.cle, d)}</span><span class="c-tx">${esc(c.forte && d.fort ? d.fort : d.texte)}</span><span class="c-non">${off ? 'Jouable à cet arrêt.' : r ? `Pas maintenant : ${esc(r)}.` : ''}</span></div>`; };
  const tas = (titre, liste) => { const n = {}; for (const c of liste) { const k = `${CARTES[c.cle].nom}${c.forte ? ' ★' : ''}`; n[k] = (n[k] || 0) + 1; }
    return `<div class="mc-lg"><h4>${titre} · ${pluriel(liste.length, 'carte')}</h4>${liste.length ? `<ul class="jouees">${Object.entries(n).map(([k, v]) => `<li><b>${esc(k)}</b><span>×${v}</span></li>`).join('')}</ul>` : '<p class="rien">Aucune.</p>'}</div>`; };
  return `<div class="feuille haute" role="dialog" aria-label="Mon paquet"><div class="fh"><h3>Mon paquet · ${pluriel(S.paquet.length, 'carte')}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">À chaque arrêt, ${REGLE.PIGE} cartes sortent du paquet ; celle que tu joues va à la défausse, les autres aussi. Quand le paquet est vide, la défausse est rebrassée.</p>
    <div class="fc"><div class="mc-lg"><h4>Pigées à cet arrêt</h4><div class="mains">${S.main.map(une).join('') || '<p class="rien">Aucune carte.</p>'}</div></div>${tas('Encore dans le paquet', S.pioche)}${tas('À la défausse', S.defausse)}</div></div>`;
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
/* Une ligne de joueur dans une feuille : le visage, le nom, ses badges (un toucher dit le nom et la carte), sa cote sur 20, « usé » si ses jambes comptent. */
function joueurLigne(p, etat = '') {
  return `<li>${visage(p)}<b>${esc(nomCourt(p))}</b><span class="bs">${badgesDe(p).map(b => `<button type="button" class="bdg pal-${b.palier}" data-a="badge" data-v="${b.cle}:${b.palier}" aria-label="${esc(b.nom)} ${PALIERS[b.palier]}">${b.ico}</button>`).join('')}</span>${p.p !== 'G' && jambesDe(p) < REGLE.SEUIL_BLESSURE ? '<span class="jm">usé</span>' : ''}${etat ? `<span class="jm">${etat}</span>` : ''}<span class="c20">${cote20(p) ?? '–'}<small>/20</small></span></li>`;
}
const bulleHtml = () => `<p class="bulle ${E.bulle ? 'dit' : ''}" aria-live="polite">${E.bulle ? esc(E.bulle) : 'Touche un badge pour savoir son nom et la carte qu\'il donne.'}</p>`;
function lignesHtml(M, c) {
  const S = M[c], k = c === 'A' ? E.moi : E.lui;
  const bloc = (g, u) => `<div class="mc-lg"><h4>${g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`} · ${motJambes(S.souffle[g][u])} <button type="button" class="mc-lien" data-a="fiche" data-v="${c}:${g}:${u}">Sa fiche ›</button></h4><ul>${S.U[g][u].map(p => joueurLigne(p)).join('')}</ul></div>`;
  const jouees = Object.entries(S.jouees).sort((a, b) => b[1] - a[1]);
  const inf = S.blesses.map(b => `<li><b>${esc(nomCourt(b.joueur))}</b><span>${esc(b.nom)}${b.fini ? ' · fini pour la run' : ''}</span></li>`);
  return `<div class="feuille haute" role="dialog" aria-label="${c === 'A' ? 'Tes unités' : 'Leurs unités'}"><div class="fh"><h3>${c === 'A' ? 'Tes unités' : 'Leurs unités'} · ${esc(CLUBS[k].court)} ${esc(S.saison)}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <div class="fc">
    ${c === 'B' ? `<div class="mc-lg"><h4>Les faits de leur saison</h4>${faitsHtml(k)}</div>
    <div class="mc-lg"><h4>Ce qu'ils ont joué · ${pluriel(S.paquet.length, 'carte')} dans leur paquet</h4>${jouees.length ? `<ul class="jouees">${jouees.map(([cle, n]) => `<li class="fam-${FAMILLE[cle]}"><b>${esc(CARTES[cle].nom)}</b><span>×${n}</span></li>`).join('')}</ul>` : '<p class="rien">Rien encore.</p>'}
    <p class="rien">Adjoints qu'il leur reste : vidéo ${S.ceinture.video}, préparateur ${S.ceinture.physio}.</p></div>` : ''}
    ${bulleHtml()}
    ${[0, 1, 2, 3].map(u => bloc('F', u)).join('')}${[0, 1, 2].map(u => bloc('D', u)).join('')}
    <div class="mc-lg"><h4>Gardien · ${pluriel(M.journal.arrets[c], 'arrêt')}</h4><ul>${joueurLigne(S.G)}</ul></div>
    ${inf.length ? `<div class="mc-lg"><h4>À l'infirmerie</h4><ul class="inf">${inf.join('')}</ul></div>` : ''}</div></div>`;
}
function brassageHtml(M) {
  const S = M.A, pris = E.feuille.pris, cle = p => Object.keys(S.L).find(k => S.L[k] === p);
  const j = p => { const k = cle(p), non = pris != null && pris !== k && !!brassageLegal(M, 'A', S.L[pris], p); return `<button type="button" class="bj ${pris === k ? 'pris' : ''}" data-a="echange" data-v="${k}" ${non ? 'disabled' : ''} aria-pressed="${pris === k}">${visage(p)}<b>${esc(nomCourt(p))}</b><small>${cote20(p) ?? '–'}/20 · ${esc(role(p)) || '–'}</small></button>`; };
  const bloc = (g, u) => `<div class="mc-lg"><h4>${nomUnite(g, u)} · Jambes ${fr(S.souffle[g][u])}/${REGLE.SOUFFLE_MAX}${g === 'F' ? ` · Attaque ${attaqueDe(S.U[g][u]) ?? '–'} · Défense ${defenseDe(S.U[g][u]) ?? '–'}` : ` · Défense ${defenseDe(S.U[g][u]) ?? '–'}`}</h4><div class="bjs">${S.U[g][u].map(j).join('')}</div></div>`;
  return `<div class="feuille haute" role="dialog" aria-label="Brasser tes trios"><div class="fh"><h3>Brasser tes trios · ${pluriel(S.echanges, 'échange')}</h3><button type="button" class="btn" data-a="fermer">Fini</button></div>
    <p class="adt">${pris != null ? `Contre qui échanger ${esc(nomCourt(S.L[pris]))} ? Un joueur d'${S.L[pris] && estD(S.L[pris]) ? 'une autre paire' : 'un autre trio'}.` : S.echanges > 0 ? 'Touche un joueur, puis celui dont il prend la place. Ceux qui jouent ensemble changent, et les cartes que chaque trio porte aussi.' : 'Plus d\'échange à faire : tes trios sont placés.'}</p>
    ${E.feuille.dit ? `<p class="adt fait">${esc(E.feuille.dit)}</p>` : ''}
    <div class="fc">${[0, 1, 2, 3].map(u => bloc('F', u)).join('')}${[0, 1, 2].map(u => bloc('D', u)).join('')}</div></div>`;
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

/* ---------- le banc, dans le direct : une ligne par trio et par paire, la barre des jambes, l'unité sur la glace marquée ---------- */
function bancHtml(M) {
  const l = E.pres, plein = S => ({ F: S.U.F.map(() => REGLE.SOUFFLE_MAX), D: S.U.D.map(() => REGLE.SOUFFLE_MAX) });
  const en = (l && l.en) || { A: plein(M.A), B: plein(M.B) };
  const club = c => {
    const S = M[c], x = l ? l[c] : null, fe = x && x.sit === 'FE';
    const rangee = (g, u) => { const js = S.U[g][u]; if (!js.length) return ''; const e = en[c][g][u] ?? REGLE.SOUFFLE_MAX, sur = fe && (g === 'F' ? x.u === u : x.pd === u);
      return `<li class="${sur ? 'sur' : ''}" role="button" tabindex="0" data-a="fiche" data-v="${c}:${g}:${u}"><span class="bn-n"><b>${g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`}</b> ${esc(js.map(nomCourt).join(' · '))}</span>${barre(e, sur)}<em>${sur ? 'sur la glace · ' : ''}${motJambes(e)}</em></li>`; };
    const quoi = !x ? 'au vestiaire' : x.sit === 'AN' ? `en avantage, ${x.nom}` : x.sit === 'DN' ? 'à quatre' : `${ORD[x.u]} trio et ${ORD[x.pd]} paire sur la glace`;
    const tete = `<p class="bn-t"><b>${esc(S.tag)}</b> <span>${esc(quoi)}</span>${E.bancOuvert ? '' : `<span class="bn-m">${S.U.F.map((js, u) => (js.length ? barre(en[c].F[u] ?? REGLE.SOUFFLE_MAX, fe && x.u === u) : '')).join('')}</span>`}</p>`;
    return `<div class="bn-c" style="--vif:${vifDe(c)}">${tete}${E.bancOuvert ? `<ul>${S.U.F.map((_, u) => rangee('F', u)).join('')}${S.U.D.map((_, u) => rangee('D', u)).join('')}</ul>` : ''}</div>`;
  };
  return `<div class="cartes-banc ${E.bancOuvert ? 'ouvert' : ''}"><button type="button" class="bn-plie" data-a="banc" aria-expanded="${!!E.bancOuvert}">Le banc ${E.bancOuvert ? '▴ replier' : '▾ déplier'}</button>${club('A')}${club('B')}</div>`;
}
/*
 * LA FICHE D'UNE UNITÉ, la même partout : les joueurs et leur cote sur 20, l'attaque et la défense, deux axes, les jambes,
 * qui est usé, blessé ou au cachot, les cartes qu'elle rend jouables, ce qu'elle a fait ce soir (jusqu'à l'instant montré, pas
 * plus loin). Chez toi, quand on connaît l'unité qu'ils envoient, les chiffres qui s'affrontent sont alignés.
 */
const chiffre = x => (x == null ? '–' : String(Math.round(x)));
const moy = (js, k) => { const v = js.map(p => axeDe(p, k)).filter(x => x != null); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
function ficheHtml(M, c, g, u) {
  const S = M[c], O = M[c === 'A' ? 'B' : 'A'], js = S.U[g][u] || [], t = M.attente ? M.horloge : (E.tVu ?? M.horloge), J = M.journal;
  const en = (E.pres && E.pres.en && !M.attente ? E.pres.en[c][g][u] : S.souffle[g][u]) ?? REGLE.SOUFFLE_MAX;
  const nom = g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`, assis = auCachot(M, c).map(a => a.joueur);
  const surGlace = P => P[c] && P[c].sit === 'FE' && (g === 'F' ? P[c].u === u : P[c].pd === u);
  const pres = M.presences.filter(P => P.t1 != null && P.t0 < t && surGlace(P)), ns = new Set(pres.map(P => P.n));
  const glace = pres.reduce((a, P) => a + Math.min(P.t1, t) - P.t0, 0);
  const lancers = J.lancers.filter(l => l.instant <= t && ns.has(l.presence)), buts = J.buts.filter(b => b.instant <= t && ns.has(b.presence));
  const cartes = [...new Set(js.flatMap(p => badgesDe(p).filter(b => b.palier >= 2).map(b => carteDuBadge(b.cle)).filter(Boolean).map(d => d.nom)))];
  const etat = p => (S.blesses.some(b => b.joueur === p) ? 'blessé' : assis.includes(p) ? 'au cachot' : '');
  const ligne = (lib, v) => `<tr><th>${lib}</th><td>${v}</td></tr>`;
  const eux = c === 'A' && g === 'F' && M.attente && M.attente.m.A.eux.unite ? M.attente.m.A.eux.unite : null;
  const face = eux ? `<div class="mc-lg"><h4>Face à ce qu'ils envoient : leur ${ORD[eux.trio]} trio et leur ${ORD[eux.paire]} paire</h4><table class="per face"><thead><tr><th></th><th>Ton ${nom}</th><th>Eux</th></tr></thead><tbody>
      <tr><th>Ton attaque contre leur défense</th><td>${chiffre(attaqueDe(js))}</td><td>${chiffre((defenseDe(O.U.F[eux.trio]) + defenseDe(O.U.D[eux.paire])) / 2)}</td></tr>
      <tr><th>Ta défense contre leur attaque</th><td>${chiffre(defenseDe(js))}</td><td>${chiffre(attaqueDe(O.U.F[eux.trio]))}</td></tr>
      <tr><th>Jambes</th><td>${motJambes(en)}</td><td>${motJambes(O.souffle.F[eux.trio])}</td></tr></tbody></table></div>` : '';
  return `<div class="feuille haute fiche" role="dialog" aria-label="La fiche du ${nom}"><div class="fh"><h3>${c === 'A' ? 'Ton' : 'Leur'} ${nom} · ${esc(S.tag)}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <div class="fc"><p class="fi-e" style="--vif:${vifDe(c)}">Jambes ${barre(en, false)} <b>${motJambes(en)}</b></p>
    <div class="mc-lg"><table class="per"><tbody>${ligne('Attaque', chiffre(attaqueDe(js)))}${ligne('Défense', chiffre(defenseDe(js)))}${ligne('Tir', chiffre(moy(js, 'tir')))}${ligne('Jeu', chiffre(moy(js, 'jeu')))}</tbody></table><p class="rien">Sur 20 : la moyenne des joueurs de l'unité, les chiffres que le moteur lit.</p></div>
    <div class="mc-lg"><h4>Les joueurs</h4><ul>${js.map(p => joueurLigne(p, etat(p))).join('') || '<li>Personne.</li>'}</ul></div>
    ${face}
    <div class="mc-lg"><h4>Les cartes qu'elle rend jouables</h4><p class="rien">${cartes.length ? esc(cartes.join(' · ')) : 'Aucune carte de badge : seulement les cartes de base.'}</p></div>
    <div class="mc-lg"><h4>Ce soir, jusqu'ici</h4><table class="per"><tbody>${ligne('Temps de glace à forces égales', `${Math.floor(glace)} min ${String(Math.round((glace % 1) * 60)).padStart(2, '0')} s`)}${ligne('Lancers pour · contre', `${lancers.filter(l => l.cote === c).length} · ${lancers.filter(l => l.cote !== c).length}`)}${ligne('Buts pour · contre', `${buts.filter(b => b.cote === c).length} · ${buts.filter(b => b.cote !== c).length}`)}</tbody></table></div></div></div>`;
}
function majBanc(t, force = false) {
  const M = E && E.M; if (!M) return;
  let l = null; for (let i = M.lignes.length - 1; i >= 0; i--) { const x = M.lignes[i]; if (x.sorte === 'presence' && x.t <= t + 1e-9) { l = x; break; } }
  if (l === E.pres && !force) return;
  E.pres = l; E.tVu = t;
  if (banc) banc.innerHTML = bancHtml(M);
}

/* ---------- le direct : la feuille du moteur, dans les mots que le direct et le sommaire lisent ---------- */
function sceller(M) { const J = M.journal; J.A = M.pointage.A; J.B = M.pointage.B; J.gfA = M.pointage.A; J.gfB = M.pointage.B; J.ot = !!M.prolongation; J.gardienA = M.A.G; J.gardienB = M.B.G; if (M.fini) J.vainqueur = M.vainqueur; }
/* Les entrées de cartes du fil : l'arrêt et ses deux cartes, puis ce que chaque carte a tenté, étouffé, rendu. */
function lignesDeCartes(M) {
  const out = [];
  M.lignes.forEach((l, i) => {
    if (l.sorte === 'paire') { const c = l.arret.cartes; out.push({ type: 'carte', instant: l.t, cote: null, cle: `l${i}`, pause: 900, html: `<b class="live-jeu-mot">🃏 ${esc(l.texte)}</b> Toi : <b>${esc(c.A.nom)}</b> · eux : <b>${esc(c.B.nom)}</b>. ${esc(l.arret.texte || '')}` }); }
    else if (l.carte) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 350, fort: !!l.but, html: `<b class="live-jeu-mot">🃏 ${esc(l.carte)}</b> ${l.but ? 'Le jeu de la carte a donné ce but.' : esc(l.texte)}` });
    else if (l.enferme) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 0, html: `<b class="live-jeu-mot">⛓ ENFERMÉ</b> ${esc(l.texte)}` });
  });
  return out;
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
      auBout: () => { let garde = 0; while (!M.fini && garde++ < 60) avancer(M, M.attente ? 'coach' : null); sceller(M); E.feuille = null; E.reprendre = null; rendre(); },
    } });
  banc = document.querySelector('#liveModal .live-etat');
  if (banc) banc.addEventListener('click', surClic);
  majBanc(0, true);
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
const SUITE = { VICTOIRE: 40, PROLONGATION: 25, DEFAITE: 15, PAQUET_MIN: 12, PAQUET_MAX: 20, MATCHS: 5, VICTOIRES: 3 };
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
  const bonus = Object.entries(BONUS).map(([k, b]) => `<li><b>${esc(b.nom)}</b><span>×${J ? J.bonus[k] : 0}</span><em>${esc(b.dit)} ${esc(b.gagne)}</em></li>`).join('');
  return `<div class="feuille collection" role="dialog" aria-label="Ta collection"><div class="fh"><h3>Ta collection</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">${esc(tete)}</p>${sorte('jeu', 'Les jeux sur glace')}${sorte('cond', 'Les cartes à conditions')}
    <h4>Tes adjoints</h4>${adj}<h4>Tes bonus</h4><ul class="jouees">${bonus}</ul></div>`;
}

/* ---------- le rendu ---------- */
function feuilleHtml(M) {
  const f = E.feuille;
  if (!f) return '';
  const fond = f.sorte === 'moment' || f.sorte === 'retour' ? '<div class="mc-voile fixe"></div>' : '<div class="mc-voile" data-a="fermer"></div>';
  return fond + (f.sorte === 'regles' ? reglesHtml() : f.sorte === 'lignes' ? lignesHtml(M, f.cote) : f.sorte === 'brassage' ? brassageHtml(M) : f.sorte === 'main' ? mainHtml(M) : f.sorte === 'fiche' ? ficheHtml(M, f.cote, f.g, f.u) : f.sorte === 'collection' ? collectionHtml() : f.sorte === 'retour' ? retourHtml(M) : momentHtml(M));
}
function rendre() {
  if (!el) return;
  const M = E.M;
  el.style.setProperty('--club-vif', CLUBS[E.moi].vif);
  if (E.phase === 'match') { el.className = 'surdirect'; el.innerHTML = feuilleHtml(M); return; }
  const corps = E.phase === 'avant' ? avantHtml() : E.phase === 'comptoir' ? comptoirHtml() : E.phase === 'atelier' ? atelierHtml() : E.phase === 'bilan' ? bilanHtml() : finHtml(M);
  el.className = E.phase === 'fin' ? 'fn' : 'av';
  el.innerHTML = corps + (E.phase === 'fin' ? '' : feuilleHtml(M));
}
/* Le choix fait et la feuille refermée, le direct reprend. */
const relancer = () => { clearTimeout(E.minuterie); if (E.reprendre && !E.feuille) { const r = E.reprendre; E.reprendre = null; r(); } };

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
    E.M = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(E.lui), graine: S ? `${E.graine}:m${S.k}` : E.graine, aMort: E.aMort, local: S ? (S.k % 2 ? 'B' : 'A') : E.local, soir: S ? soirDeLaGraine(`${E.graine}:m${S.k}`) : E.soir, humain: 'A',
      ...(S ? { paquets: { A: [...dansLeClub().map(({ cle, forte }) => ({ cle, forte })), ...paquetDeLaCollection(E.J)] }, ceintures: { A: S.ceinture } } : {}) });
    if (S) { E.soir = E.M.soir; E.local = E.M.local; }
    E.phase = 'match'; E.feuille = null;
    avancer(E.M); sceller(E.M); rendre(); lancerDirect();
    return true;
  },
  jouer(v) {
    const M = E.M; if (!M.attente) return true;
    const n = M.arrets.length;
    avancer(M, v); sceller(M);
    E.feuille = { sorte: 'retour', arret: M.arrets[n] };
    clearTimeout(E.minuterie); if (!calme()) E.minuterie = setTimeout(() => { if (E && E.feuille && E.feuille.sorte === 'retour') { E.feuille = null; rendre(); relancer(); } }, 3200);
    return undefined;
  },
  continuer() { E.feuille = null; rendre(); relancer(); return true; },
  banc() { E.bancOuvert = !E.bancOuvert; majBanc(E.tVu || 0, true); return true; },
  main() { E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'main' }; },
  brassage() { E.retour = E.feuille ? E.feuille.sorte : null; E.retourArret = E.feuille && E.feuille.arret; E.feuille = { sorte: 'brassage', pris: null, dit: '' }; },
  echange(v) {
    const f = E.feuille, S = E.M.A;
    if (f.pris == null) { f.pris = v; return; }
    if (f.pris === v) { f.pris = null; return; }
    const l = brasser(E.M, 'A', S.L[f.pris], S.L[v]);
    f.dit = l ? `${l.texte}.` : brassageLegal(E.M, 'A', S.L[f.pris], S.L[v]); f.pris = null;
    rafraichir(E.M);
  },
  lignes(v) { E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'lignes', cote: v }; E.bulle = ''; },
  fiche(v) { const [c, g, u] = v.split(':'); if (!E.feuille || !['fiche', 'lignes'].includes(E.feuille.sorte)) E.retour = E.feuille ? E.feuille.sorte : null; E.feuille = { sorte: 'fiche', cote: c, g, u: Number(u) }; },
  regles() { E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'regles' }; },
  badge(v) {
    const [cle, palier] = v.split(':'), carte = carteDuBadge(cle), p = Number(palier);
    E.bulle = `${nomDuBadge(cle)} ${PALIERS[p]}${carte ? (p >= 2 ? ` : il met « ${carte.nom} » dans le paquet${p >= 3 ? ', en version forte' : ''}.` : ` : à partir d'Argent, il donnerait « ${carte.nom} ».`) : ' : le badge d\'un gardien ; Or ou Platine, il donne « Le vol ».'}`;
    const b = el.querySelector('.bulle'); if (b) { b.textContent = E.bulle; b.classList.add('dit'); }
    return true;
  },
  fermer() {
    const f = E.feuille; if (f && (f.sorte === 'moment' || f.sorte === 'retour')) return true;
    const r = E.retour; E.retour = null;
    E.feuille = r === 'retour' ? { sorte: 'retour', arret: E.retourArret } : (r === true || r === 'moment') && E.M && E.M.attente ? { sorte: 'moment' } : null;
    if (!E.feuille && E.phase === 'match') relancer();
    return undefined;
  },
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
