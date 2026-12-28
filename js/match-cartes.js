/*
 * LE MATCH À CARTES — un mode d'essai, lancé du menu (JP, 10 déc. 2026 : « intègre dans le jeu, pas juste prototype, quitte à
 * créer mode temporaire pour tester » ; « l'idée est que ça rend le jeu plus trading card game »). Les règles :
 * docs/refonte-v35-regles.md. Le moteur à cartes est js/combat.js (pur) ; cet écran est l'adaptation de celui du prototype.
 *
 * Trois pages : l'avant-match (treize clubs-saisons du prototype), ton plan de match (js/plan.js : une carte par moment, docs/refonte-v43-plan-de-match.md),
 * puis le match au direct (js/direct.js, son option `moteur`), qui joue ton plan tout seul. La fin est le sommaire du jeu (js/bilan.js).
 * La mini-saison de cinq matchs, son comptoir et son atelier sont partis le 13 déc. 2026 : la saison aux cartes est le Rogue · bêta (JP, 11 déc. 2026).
 *
 * Rien ne s'exécute à l'import : `ouvrirMatchCartes` pose la couche (#cartesModal) et ses écouteurs, la fermeture les enlève
 * et rend la main au menu. Les données passent par le jeu (`ctx.shard`, `ctx.logo`, `ctx.mug`, le contexte du direct).
 */
import { autoRoster, copieDeJoueur, nouvelleGraine } from './sim.js';
import { couleurVive } from './logos.js';
import { creerMatch, jouerLeMatchACartes, lectureDuJeu, feuilleDeFin, identiteDe, nomCourt, SOIRS, soirDeLaGraine, CARTES, FAMILLE, REGLE, RENCONTRES, ELAN, MOMENTS_DU_PLAN } from './combat.js';
import { chargerOrigines } from './origines.js';
import { actionsDisponibles, faceAFaceHtml } from './actions.js';
import { coupDEnvoi } from './mouvement.js';
import { diffuserMatch } from './direct.js';
import { planHtml, choixHtml, gestesDuPlan, suivreLePlan } from './plan.js';
import { poserAuPlan } from './run.js';
import { pluriel } from './util.js';
import { faceDeJeu, bilanDeLaCarte } from './carte-jeu.js';
import { sommaireHtml } from './bilan.js';
import { jeuDuCartable } from './cartable.js';
import { A_COLLECTIONNER, relireLaCollection } from './collection.js';

/* Les treize clubs-saisons du prototype, d'époques différentes (son scripts/clubs.mjs), et leur nom court. */
const CLUBS = [['1976-77', 'MTL', 'Canadiens'], ['1974-75', 'PHI', 'Flyers'], ['1984-85', 'EDM', 'Oilers'], ['1992-93', 'PIT', 'Penguins'], ['2001-02', 'DET', 'Red Wings'],
  ['2018-19', 'TBL', 'Lightning'], ['2001-02', 'NJD', 'Devils'], ['1998-99', 'BUF', 'Sabres'], ['2010-11', 'BOS', 'Bruins'], ['1974-75', 'WSH', 'Capitals'],
  ['1992-93', 'SJS', 'Sharks'], ['2006-07', 'ANA', 'Ducks'], ['2003-04', 'CGY', 'Flames']].map(([saison, tag, court]) => ({ saison, tag, court, vif: couleurVive(tag, saison) }));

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
  E = { phase: 'avant', moi: 0, lui: 1, aMort: true, M: null, plan: {}, vu: null, feuille: null, local: 'A', graine: null, soir: null, charge: true };
  nouveauSoir(false);
  rendre();
  chargerLesClubs([E.moi, E.lui]);
}
function fermerMatchCartes() {
  if (!el) return;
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
  if (E.feuille || E.vu) { GESTES.fermer(); rendre(); }
  else if (E.phase === 'plan') { GESTES.changer(); rendre(); }
  else if (E.phase === 'avant') fermerMatchCartes();
}

/* ---------- les clubs : leur saison chargée par le jeu ---------- */
async function chargerLesClubs(ks) {
  const saisons = [...new Set(ks.map(k => CLUBS[k].saison))].filter(s => !SHARDS.has(s));
  if (!saisons.length) { if (E && E.charge) { E.charge = false; rendre(); } return; }
  E.charge = true;
  try {
    await actionsDisponibles();   // les photos du face-à-face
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
const ecusson = (k, t = 28) => ctx.logo(CLUBS[k].tag, t, CLUBS[k].saison);
const vifDe = c => CLUBS[c === 'A' ? E.moi : E.lui].vif;
const fermerBtn = '<button type="button" class="aide-b" data-a="quitter" aria-label="Retour au menu">✕</button>';
/* Les faits d'un club (sa saison, dans le shard) : la fiche et les tendances. */
function faitsHtml(k) {
  if (!pret(k)) return '<p class="rien">Sa saison se charge…</p>';
  return `<ul class="faits">${identiteDe(CLUBS[k].saison, CLUBS[k].tag).faits.map(f => `<li><span>${esc(f.titre)}</span><b>${esc(f.texte)}</b><em>${esc(f.chiffre)}</em></li>`).join('')}</ul>`;
}
/* ---------- avant le match ---------- */
/*
 * Les deux clubs face à face, leur meilleur pointeur en photo : ce qui donne le goût. Sous l'affiche, le soir et le
 * lieu, les faits de l'adversaire (ce qu'on aura à déjouer), puis le choix des clubs et la règle « À mort ».
 */
function avantHtml() {
  const cote = (k, qui) => { const c = CLUBS[k]; return `<div class="aff-club" style="--vif:${c.vif}"><span class="et">${qui}</span>${ecusson(k, 54)}<b>${esc(c.court)}</b><small>${esc(c.saison)}</small></div>`; };
  const liste = (qui, choisi, autre) => CLUBS.map((c, k) => `<button type="button" class="club ${k === choisi ? 'choisi' : ''}" data-a="${qui}" data-v="${k}" ${k === autre ? 'disabled' : ''} aria-pressed="${k === choisi}" style="--vif:${c.vif}">${ecusson(k, 26)}<span><b>${esc(c.tag)}</b><small>${c.saison}</small></span></button>`).join('') + `<button type="button" class="club hasard" data-a="hasard" data-v="${qui}" aria-label="${qui === 'moi' ? 'Ton club au hasard' : 'L\'adversaire au hasard'}"><span><b>Au hasard</b><small>un des ${CLUBS.length}</small></span></button>`;
  const soir = SOIRS[E.soir], dom = E.local === 'A';
  return `<div class="avant">
    <header class="av-tete"><h1>Le match à cartes <small>un essai</small></h1><span class="av-b"><button type="button" class="aide-b" data-a="collection" aria-label="Ta collection">🃏</button><button type="button" class="aide-b" data-a="regles" aria-label="Les règles">?</button>${fermerBtn}</span></header>
    ${E.erreur ? '<p class="aide">Une saison n\'a pas pu se charger. Vérifie la connexion, puis rouvre le mode.</p>' : ''}
    <section class="affiche">${faceAFaceHtml([E.moi, E.lui].map(k => ({ joueurs: pret(k) ? poolDe(k) : [], vif: CLUBS[k].vif })))}${cote(E.moi, dom ? 'Toi, à domicile' : 'Toi, sur la route')}<span class="vs">contre</span>${cote(E.lui, dom ? 'Eux, en visite' : 'Eux, chez eux')}</section>
    <section class="bloc soir"><h2>Ce soir <small>une situation par match</small></h2><p class="soir-nom"><b>${esc(soir.nom)}</b><em>${esc(soir.chiffre)}</em></p><p class="note">${esc(soir.texte)}</p>
      <div class="lieu" role="group" aria-label="Où se joue le match"><button type="button" class="${dom ? 'choisi' : ''}" data-a="lieu" data-v="A" aria-pressed="${dom}">À domicile</button><button type="button" class="${dom ? '' : 'choisi'}" data-a="lieu" data-v="B" aria-pressed="${!dom}">Sur la route</button></div>
      <p class="note">${dom ? 'À domicile, ton coach répond à leur carte en la voyant.' : 'Sur la route, leur coach répond à ta carte en la voyant.'} Le lieu alterne d'un match à l'autre.</p></section>
    <section class="bloc"><h2>Ce qu'on sait d'eux <small>${esc(CLUBS[E.lui].court)} ${esc(CLUBS[E.lui].saison)}</small></h2>${faitsHtml(E.lui)}<p class="note">Un club joue comme il a joué : ces faits pèsent sur la façon dont son coach répond.</p></section>
    <section class="bloc"><h2>Ton club</h2><div class="clubs">${liste('moi', E.moi, E.lui)}</div><h2>L'adversaire</h2><div class="clubs">${liste('lui', E.lui, E.moi)}</div></section>
    <label class="amort"><input type="checkbox" data-a="amort" ${E.aMort ? 'checked' : ''}><span><b>À mort</b><small>Un joueur usé qui se blesse peut être perdu pour la saison, deux fois plus souvent qu'en match ordinaire.</small></span></label>
  </div>
  <div class="bas"><button type="button" class="btn go" data-a="partir" ${E.charge ? 'disabled' : ''}>${E.charge ? 'Les saisons se chargent…' : 'Ton plan de match'}</button></div>`;
}

const REGLES = () => [
  `TON PLAN DE MATCH : ${Object.keys(MOMENTS_DU_PLAN).length} moments, une carte chacun, choisies avant le match. Quand le moment arrive, ta carte part toute seule ; tu n'as rien à faire pendant le match. L'adversaire a son plan, lui aussi.`,
  `LES MOMENTS : ${Object.values(MOMENTS_DU_PLAN).map(m => `${m.nom} (${m.quand})`).join(', ')}. Une carte de tous les jours rejoue chaque fois que son moment revient ; une carte « une fois » joue une fois par match.`,
  'QUI LA JOUE : chaque carte propose le joueur de ton club qui en tire le plus. Tu peux en nommer un autre : son trio ou sa paire saute avec lui à ce moment-là, et ses jambes paient. Blessé ou au banc des punitions, un autre prend sa place.',
  `Une CARTE change des chances, elle ne garantit rien. Une carte d'attaque tente un jeu : il part ${Math.round(100 * REGLE.P_DEPART)} fois sur 100 (${Math.round(100 * REGLE.P_DEPART_ECHAPPEE)} pour l'échappée) ; s'il part, le lancer se tire comme tout lancer, avec les cotes du tireur et du gardien. « 1 sur 5 » compte déjà les deux.`,
  'LE DERNIER CHANGEMENT, comme au hockey : le visiteur joue sa carte d\'abord, et le coach du club local y répond en la voyant.',
  'Le résultat vient de la paire. Une carte ne bat pas l\'autre : la paire déplace des chances.',
  ...Object.values(RENCONTRES).map(r => `· ${r.texte}`),
  `L'ÉLAN : la barre sous la glace, de −100 à 100. Un but le pousse de ${ELAN.BUT} vers le club qui marque, une punition tuée de ${ELAN.TENU}, une bagarre gagnée de ${ELAN.BAGARRE}, une carte de foule ou de vestiaire de ${ELAN.CARTE}, un coup ou une rondelle gelée de ${ELAN.GEL} ; il perd la moitié de ce qu'il vaut à chaque ${ELAN.DEMI_VIE} minutes de jeu. Le club qui l'a lance jusqu'à ${Math.round(100 * ELAN.TIRS)} % de plus.`,
  `LES JAMBES : une seule barre par joueur, sur 100. Chaque minute de glace en coûte ${String(REGLE.COUT_F).replace('.', ',')} à un attaquant et ${String(REGLE.COUT_D).replace('.', ',')} à un défenseur (moins à un joueur endurant) ; une carte d'effort en coûte ${REGLE.JAMBES_CRAN} par cran. Une unité à bout joue moins bien, et ses joueurs peuvent se blesser.`,
  'COTE : la valeur d\'un joueur sur 20. NIVEAU : ◆ à ◆◆◆◆◆, celui d\'une carte ; les plus hauts sortent moins souvent des pochettes.',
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
  const cartes = c => (F.rendement[c].length ? `<ul class="rend">${F.rendement[c].filter(d => d.n > 0).map(d => `<li class="fam-${FAMILLE[d.cle]}"><b>${esc(d.nom)}</b><span>jouée ${d.n} fois</span><em>${esc(bilanDeLaCarte(d).texte)}</em></li>`).join('')}</ul>` : '<p class="rien">Aucune carte jouée.</p>');
  const bl = F.blessures.length ? `<ul class="inf">${F.blessures.map(b => `<li class="${b.fini ? 'fini' : ''}"><span class="vis rond-visage">${ctx.mug(b.joueur)}</span><b>${esc(nomCourt(b.joueur))} <small>${esc(M[b.cote].tag)}</small></b><span>${b.fini ? `${b.civiere ? 'sorti sur une civière' : esc(b.nom)} · fini pour la saison` : `${esc(b.nom)} · ${pluriel(b.matchs, 'match')}`}</span></li>`).join('')}</ul>` : '<p class="rien">Personne.</p>';
  return `<div class="fin">
    <header class="f-tete ${gagne ? 'v' : 'd'}"><h1>${gagne ? 'Victoire' : 'Défaite'}${F.barrage ? ' aux tirs de barrage' : F.prolongation ? ' en prolongation' : ''}</h1>
      <p class="score">${ecusson(E.moi, 44)}<b>${esc(M.A.tag)}</b><strong>${F.pointage.A} – ${F.pointage.B}</strong><b>${esc(M.B.tag)}</b>${ecusson(E.lui, 44)}</p></header>
    ${sommaireDuJeu(M)}
    <section><h2>Ce que tes cartes ont donné</h2>${cartes('A')}<h2>Les leurs</h2>${cartes('B')}</section>
    <section><h2>L'infirmerie</h2>${bl}</section>
  </div>
  <div class="bas deux"><button type="button" class="btn" data-a="changer">Changer de clubs</button><button type="button" class="btn go" data-a="rejouer">Rejouer</button></div>`;
}

/* Les noms que le direct affiche, comme au Rogue : le sigle au bandeau (« MTL »), et sous lui le nom court et la saison (« Canadiens 1976-77 ») ;
   ceux de ces clubs-saisons, jamais ceux d'une partie du 82-0 (le jeu nomme « ton club » celui qui a isPlayer). */
const courtDe = t => (CLUBS[indexDuTag(t.tag)] || { court: t.tag }).court;
const ctxDuDirect = () => ({ ...ctx.direct, teamLabel: t => `${courtDe(t)} ${t.season || ''}`.trim(), teamShort: courtDe, tagCourt: t => t.tag });
function lancerDirect() {
  const M = E.M, plan = suivreLePlan(M, { mug: ctx.mug, vif: vifDe });
  diffuserMatch({ feuille: M.journal, A: { ...M.A.T, isPlayer: true }, B: { ...M.B.T, isPlayer: false }, titre: SOIRS[E.soir] ? SOIRS[E.soir].nom : 'Un match', sousTitre: E.local === 'A' ? 'À domicile' : 'Sur la route',
    graine: Math.abs([...String(E.graine)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) || 1, ctx: ctxDuDirect(), sansSortie: true,
    onTermine: () => { if (!E) return; E.phase = 'fin'; rendre(); },
    moteur: { lignes: plan.lignes, surTemps: plan.surTemps, jeu: t => lectureDuJeu(M, t), humain: M.humain } });
  coupDEnvoi([E.moi, E.lui].map(k => ({ vif: ctx.band(CLUBS[k].tag, CLUBS[k].saison).bg, ecusson: ecusson(k, 120) })));
}

/*
 * TA COLLECTION, en feuille : chaque carte à collectionner, par sorte puis par niveau, celles que tu as avec leurs exemplaires
 * celles qui manquent en gris. L'album, et rien d'autre (V36, tranche 2) : les charges d'adjoint, les maudites et les bonus
 * vivent dans la run. Elle se remplit au Rogue · bêta, par ses pochettes ; avant ta première, la même grille, toute grise.
 */
function collectionHtml() {
  const J = relireLaCollection(jeuDuCartable());
  const tete = J ? `${Object.keys(J.cartes).length} sur ${A_COLLECTIONNER.length} cartes · ${pluriel(Object.values(J.cartes).reduce((a, x) => a + x.n, 0), 'exemplaire')}` : 'Elle commence à ta première pochette, au Rogue · bêta.';
  const sorte = (s, titre) => `<h4>${titre}</h4>${[1, 2, 3, 4, 5].map(niv => { const ks = A_COLLECTIONNER.filter(k => (CARTES[k].sorte || 'badge') === s && (CARTES[k].niveau || 1) === niv); if (!ks.length) return '';
    return `<div class="cj-table">${ks.map(k => { const x = J && J.cartes[k]; return `<span class="${x ? '' : 'cj-manque'}">${faceDeJeu({ cle: k, sorte: 'carte', fois: x ? x.n : 0 })}</span>`; }).join('')}</div>`; }).join('')}`;
  return `<div class="feuille collection" role="dialog" aria-label="Ta collection"><div class="fh"><h3>Ta collection</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">${esc(tete)}</p>${sorte('badge', 'Les cartes de badge')}${sorte('jeu', 'Les jeux sur glace')}${sorte('cond', 'Les cartes à conditions')}</div>`;
}

/* Ton plan, avant de jouer : le même qu'au Rogue. */
function planDuSoir(M) {
  return `<header class="pm-tete"><button type="button" class="aide-b" data-a="changer" aria-label="Changer de clubs">‹</button><span><b>Ce soir · contre ${esc(CLUBS[E.lui].court)}</b><small>Une carte par moment. Elle part toute seule.</small></span>${ecusson(E.lui, 38)}</header>
    <div class="pm-milieu">${planHtml(M, ctx.mug)}</div><div class="bas"><button type="button" class="btn go" data-a="jouer-plan">Jouer le match</button></div>${E.vu ? choixHtml(M, E.vu, ctx.mug) : ''}`;
}

/* ---------- le rendu ---------- */
function rendre() {
  if (!el) return;
  const M = E.M, f = E.feuille, defile = el.querySelector('.pm-choix'), ou = defile ? defile.scrollTop : 0;
  el.style.setProperty('--club-vif', CLUBS[E.moi].vif);
  el.className = { avant: 'av', plan: 'av', match: 'surdirect', fin: 'fn' }[E.phase];
  if (E.phase === 'match') { el.innerHTML = ''; return; }
  el.innerHTML = (E.phase === 'avant' ? avantHtml() : E.phase === 'plan' ? planDuSoir(M) : finHtml(M))
    + (f ? `<div class="mc-voile" data-a="fermer"></div>${f === 'regles' ? reglesHtml() : collectionHtml()}` : '');
  const la = el.querySelector('.pm-choix');
  if (la) la.scrollTop = ou;
}

/* ---------- les gestes ---------- */
function nouveauSoir(alterner) {
  E.graine = nouvelleGraine();
  E.soir = soirDeLaGraine(E.graine);
  E.local = alterner ? (E.local === 'A' ? 'B' : 'A') : 'A';
}
/* Le match de ce soir, prêt et pas joué, avec ton plan ; il se prépare de nouveau à chaque carte posée. */
const preparer = () => { E.M = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(E.lui), graine: E.graine, aMort: E.aMort, local: E.local, soir: E.soir, humain: 'A', plans: { A: E.plan } }); };
const GESTES = {
  quitter() { fermerMatchCartes(); return true; },
  moi(v) { E.moi = Number(v); E.plan = {}; chargerLesClubs([E.moi]); }, lui(v) { E.lui = Number(v); chargerLesClubs([E.lui]); },
  amort() { E.aMort = !E.aMort; },
  lieu(v) { E.local = v; },
  hasard(v) { let k; do k = Math.floor(Math.random() * CLUBS.length); while (k === E.moi || k === E.lui); E[v] = k; chargerLesClubs([k]); },
  partir() {
    if (!pret(E.moi) || !pret(E.lui)) return true;
    if (!E.origines) { chargerOrigines().then(() => { if (!E) return; E.origines = true; GESTES.partir(); }); return true; }
    E.phase = 'plan'; E.vu = null;
    preparer(); rendre();
    return true;
  },
  ...gestesDuPlan(() => E, () => E.M, (k, cle, qui) => { poserAuPlan({ R: E }, k, cle, qui, E.M.A.paquet.filter(x => x.cle === cle).length || Infinity); preparer(); }),
  'jouer-plan'() { E.phase = 'match'; E.feuille = null; jouerLeMatchACartes(E.M); rendre(); lancerDirect(); return true; },
  fermer() { E.feuille = null; E.vu = null; },
  regles() { E.feuille = 'regles'; },
  collection() { E.feuille = 'collection'; },
  rejouer() { nouveauSoir(true); GESTES.partir(); return true; },
  changer() { nouveauSoir(true); E.phase = 'avant'; E.M = null; E.feuille = null; E.vu = null; },
};
