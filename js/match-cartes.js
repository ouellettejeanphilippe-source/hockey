/*
 * LE MATCH À CARTES — un mode d'essai, lancé du menu (JP, 10 déc. 2026 : « intègre dans le jeu, pas juste prototype, quitte à
 * créer mode temporaire pour tester » ; « l'idée est que ça rend le jeu plus trading card game »). Les règles :
 * docs/refonte-v35-regles.md. Le moteur à cartes est js/combat.js (pur) ; cet écran est l'adaptation de celui du prototype.
 *
 * Trois pages : l'avant-match (treize clubs-saisons du prototype), ton deck (js/deck.js : une idée et six cartes, docs/refonte-v49-petit-deck.md),
 * puis le match au direct (js/direct.js, son option `moteur`), qui joue ton deck tout seul. La fin est le sommaire du jeu (js/bilan.js).
 * La mini-saison de cinq matchs, son comptoir et son atelier sont partis le 13 déc. 2026 : la saison aux cartes est le Rogue · bêta (JP, 11 déc. 2026).
 *
 * Rien ne s'exécute à l'import : `ouvrirMatchCartes` pose la couche (#cartesModal) et ses écouteurs, la fermeture les enlève
 * et rend la main au menu. Les données passent par le jeu (`ctx.shard`, `ctx.logo`, `ctx.mug`, le contexte du direct).
 */
import { autoRoster, copieDeJoueur, nouvelleGraine } from './sim.js';
import { couleurVive } from './logos.js';
import { creerMatch, jouerLeMatchACartes, lectureDuJeu, feuilleDeFin, identiteDe, nomCourt, SOIRS, soirDeLaGraine, CARTES, FAMILLE, REGLE, RENCONTRES, ELAN, IDEE, TAILLE_DU_DECK, SITUATIONS_DU_MATCH } from './combat.js';
import { chargerOrigines } from './origines.js';
import { actionsDisponibles } from './actions.js';
import { cadre, eq, imageDesClubs, page, peindre } from './cadre.js';
import { lireLeClub, motDesCotes } from './cotes-sur-100.js';
import { coupDEnvoi } from './mouvement.js';
import { diffuserMatch } from './direct.js';
import { deckHtml, placeHtml, placeOuverte, gestesDuDeck, suivreLeDeck } from './deck.js';
import { pluriel } from './util.js';
import { faceDeJeu, bilanDeLaCarte } from './carte-jeu.js';
import { sommaireHtml } from './bilan.js';
import { jeuDuCartable } from './cartable.js';
import { A_COLLECTIONNER, paquetDeDepart, relireLaCollection } from './collection.js';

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
  E = { phase: 'avant', moi: 0, lui: 1, aMort: true, M: null, deck: null, vu: null, feuille: null, local: 'A', graine: null, soir: null };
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
  if (g(b.dataset.v, b.dataset.cote) !== true) rendre();
}
function surTouche(ev) {
  if (ev.key !== 'Escape' || !E) return;
  if (E.feuille || E.vu) { GESTES.fermer(); rendre(); }
  else if (E.phase === 'plan') { GESTES.changer(); rendre(); }
  else if (E.phase === 'choix') { GESTES.recule(); rendre(); }
  else if (E.phase === 'avant') fermerMatchCartes();
}

/* ---------- les clubs : leur saison chargée par le jeu ---------- */
async function chargerLesClubs(ks) {
  const saisons = [...new Set(ks.map(k => CLUBS[k].saison))].filter(s => !SHARDS.has(s));
  try {
    await actionsDisponibles();   // les photos des deux clubs
    for (const s of saisons) { SHARDS.set(s, await ctx.shard(s)); if (E?.phase === 'choix') rendre(); }
  } catch {
    if (E) E.erreur = true;
  }
  if (E && (E.phase === 'avant' || E.phase === 'choix')) rendre();
}
const pret = k => SHARDS.has(CLUBS[k].saison);
const poolDe = k => SHARDS.get(CLUBS[k].saison).byTeam[CLUBS[k].tag] || [];
const clubDe = k => ({ nom: ctx.nom(CLUBS[k].tag), tag: CLUBS[k].tag, saison: CLUBS[k].saison, roster: autoRoster(poolDe(k).map(copieDeJoueur)) });
const indexDuTag = tag => CLUBS.findIndex(c => c.tag === tag);

/* ---------- les petits outils de l'écran ---------- */
const ecusson = (k, t = 28) => ctx.logo(CLUBS[k].tag, t, CLUBS[k].saison);
const vifDe = c => CLUBS[c === 'A' ? E.moi : E.lui].vif;
/* Les faits d'un club (sa saison, dans le shard) : la fiche et les tendances. */
function faitsHtml(k) {
  if (!pret(k)) return '<p class="rien">Sa saison se charge…</p>';
  return `<ul class="faits">${identiteDe(CLUBS[k].saison, CLUBS[k].tag).faits.map(f => `<li><span>${esc(f.titre)}</span><b>${esc(f.texte)}</b><em>${esc(f.chiffre)}</em></li>`).join('')}</ul>`;
}
/* ---------- avant le match ---------- */
/* Les deux clubs, le soir, le lieu et « À mort » (le cadre des menus, js/cadre.js) ; dessous, ce qu'on sait de l'adversaire. */
const C = cadre('a'), LUS = new Map();
const cotesDe = k => { if (!LUS.has(k)) LUS.set(k, lireLeClub(SHARDS.get(CLUBS[k].saison), CLUBS[k].tag).cotes); return LUS.get(k); };
function avantHtml() {
  const soir = SOIRS[E.soir], dom = E.local === 'A';
  const camp = (qui, mot) => {
    const c = CLUBS[E[qui]], cotes = pret(E[qui]) ? cotesDe(E[qui]) : null;
    return { k: qui, qui: mot, nom: `${c.court} ${c.saison}`, saison: '', ecu: ecusson(E[qui], 38), ov: cotes?.ov, dit: cotes ? `${mot}, ${motDesCotes(cotes)}` : `${mot}, sa saison se charge`, band: ctx.band(c.tag, c.saison) };
  };
  return C.tete({ retour: 'quitter', dit: 'Retour au menu', titre: 'Un match', sous: 'À cartes', aide: { geste: 'regles', dit: 'Les règles' } })
    + `<div class="cd-corps">${page(imageDesClubs([E.moi, E.lui].map(k => ({ joueurs: pret(k) ? poolDe(k) : [], vif: CLUBS[k].vif }))), (E.erreur ? '<p class="aide">Une saison n\'a pas pu se charger. Vérifie la connexion, puis rouvre le mode.</p>' : '')
      + C.clubs([camp('moi', 'Toi'), camp('lui', 'Eux')]) + C.ligne(soir.nom, soir.texte)
      + C.ligne('Où', dom ? 'Ton coach répond à leur carte en la voyant' : 'Leur coach répond à ta carte en la voyant', dom ? 'À domicile' : 'Sur la route', 'lieu'),
    `<h2>Ce qu'on sait d'eux</h2>${faitsHtml(E.lui)}<p class="note">Un club joue comme il a joué : ces faits pèsent sur la façon dont son coach répond.</p>
      ${C.ligne('À mort', 'Un joueur usé qui se blesse peut être perdu pour la saison, deux fois plus souvent', E.aMort ? 'Oui' : 'Non', 'amort')}${C.porte('collection', 'Ta collection', 'Toutes les cartes du mode')}`)}</div>`
    + C.pied(C.bouton('hasard', 'Au hasard'), C.bouton('partir', pret(E.moi) && pret(E.lui) ? 'Plan de match' : 'La saison se charge…', { plein: true, eteint: !pret(E.moi) || !pret(E.lui) }));
}
/* Les treize clubs du mode ; un toucher prend et revient. */
function choixDuClub() {
  const k = E.cote, b = CLUBS[E[k]];
  return C.tete({ retour: 'recule', dit: 'Revenir', titre: k === 'moi' ? 'Ton club' : 'Leur club', sous: 'À cartes' })
    + `<div class="cd-corps" style="${eq(ctx.band(b.tag, b.saison))}"><div class="cd-lecture">${C.grille(k, CLUBS.map((c, i) => ({ v: i, nom: c.court, dit: c.saison, ov: pret(i) ? cotesDe(i).ov : '', ecu: ecusson(i, 40), ici: i === E[k], pris: i === E[k === 'moi' ? 'lui' : 'moi'] })), 'Les clubs du mode')}</div></div>`;
}

const REGLES = () => [
  `TON DECK : une idée et ${TAILLE_DU_DECK} cartes différentes, choisies avant le match. Une carte part toute seule chaque fois que sa situation arrive ; une carte « une fois », une seule fois par match. Si deux cartes servent à la même situation, la moins jouée part. Ce que tes cartes ne couvrent pas, tu le laisses aller. L'adversaire a son deck, lui aussi.`,
  `LES SITUATIONS : ${Object.values(SITUATIONS_DU_MATCH).map(m => m.nom.charAt(0).toLowerCase() + m.nom.slice(1)).join(', ')}.`,
  `TON IDÉE grandit chaque fois qu'une carte de sa couleur part. L'usure (rouge) : −${IDEE.JAMBES} de jambes à tout leur club, et tes tirs montent de ${Math.round(50 * IDEE.SUIVENT)} % par carte en deuxième, de ${Math.round(100 * IDEE.SUIVENT)} % ensuite. La trappe (bleue) : leurs tirs baissent de ${Math.round(100 * IDEE.TRAPPE)} % pour le reste du match, du double si tu mènes. Le feu (dorée) : chaque chance ratée rend la suivante ${Math.round(100 * IDEE.FEU)} % plus dangereuse, jusqu'à ton prochain but. Le souffle (verte) : +${IDEE.SOUFFLE} de jambes à tout ton club, et ses tirs montent de ${Math.round(100 * (IDEE.POUSSE - 1))} % pendant ${IDEE.MINUTES} minutes.`,
  'QUI LA JOUE : chaque carte propose le joueur de ton club qui en tire le plus. Tu peux en nommer un autre : son trio ou sa paire saute avec lui à ce moment-là, et ses jambes paient. Blessé ou au banc des punitions, un autre prend sa place.',
  `Une CARTE change des chances, elle ne garantit rien. Une carte d'attaque tente un jeu : il part ${Math.round(100 * REGLE.P_DEPART)} fois sur 100 (${Math.round(100 * REGLE.P_DEPART_ECHAPPEE)} pour l'échappée) ; s'il part, le lancer se tire comme tout lancer, avec les cotes du tireur et du gardien. « 1 sur 5 » compte déjà les deux.`,
  'LE DERNIER CHANGEMENT, comme au hockey : le visiteur joue sa carte d\'abord, et le coach du club local y répond en la voyant.',
  'Le résultat vient de la paire. Une carte ne bat pas l\'autre : la paire déplace des chances.',
  ...Object.values(RENCONTRES).map(r => `· ${r.texte}`),
  `L'ÉLAN : la barre sous la glace, de −100 à 100. Un but le pousse de ${ELAN.BUT} vers le club qui marque, une punition tuée de ${ELAN.TENU}, une bagarre gagnée de ${ELAN.BAGARRE}, une carte de foule ou de vestiaire de ${ELAN.CARTE}, un coup ou une rondelle gelée de ${ELAN.GEL} ; il perd la moitié de ce qu'il vaut à chaque ${ELAN.DEMI_VIE} minutes de jeu. Le club qui l'a lance jusqu'à ${Math.round(100 * ELAN.TIRS)} % de plus.`,
  `LES JAMBES : une seule barre par joueur, sur 100. Chaque minute de glace en coûte ${String(REGLE.COUT_F).replace('.', ',')} à un attaquant et ${String(REGLE.COUT_D).replace('.', ',')} à un défenseur (moins à un joueur endurant) ; une carte d'effort en coûte ${REGLE.JAMBES_CRAN} par cran. Une unité à bout joue moins bien, et ses joueurs peuvent se blesser.`,
  'OV : la valeur d\'un joueur, de 51 à 99. NIVEAU : ◆ à ◆◆◆◆◆, celui d\'une carte ; les plus hauts sortent moins souvent des pochettes.',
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
  const M = E.M, deck = suivreLeDeck(M, { mug: ctx.mug, vif: vifDe });
  diffuserMatch({ feuille: M.journal, A: { ...M.A.T, isPlayer: true }, B: { ...M.B.T, isPlayer: false }, titre: SOIRS[E.soir] ? SOIRS[E.soir].nom : 'Un match', sousTitre: E.local === 'A' ? 'À domicile' : 'Sur la route',
    graine: Math.abs([...String(E.graine)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) || 1, ctx: ctxDuDirect(), sansSortie: true,
    onTermine: () => { if (!E) return; E.phase = 'fin'; rendre(); },
    moteur: { lignes: deck.lignes, surTemps: deck.surTemps, jeu: t => lectureDuJeu(M, t), humain: M.humain } });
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

/* Ton deck, avant de jouer : le même qu'au Rogue. */
function planDuSoir(M) {
  return C.tete({ retour: 'changer', dit: 'Changer de clubs', titre: 'Ton deck', sous: `Contre ${CLUBS[E.lui].court} : une idée, six cartes`, aide: { geste: 'regles', dit: 'Les règles' } })
    + `<div class="cd-corps"><div class="cd-lecture pm-milieu">${deckHtml(M, ctx.mug)}</div></div>` + C.pied(C.bouton('jouer-plan', 'Jouer le match', { plein: true })) + (E.vu ? placeHtml(M, placeOuverte(M, E), ctx.mug) : '');
}

/* ---------- le rendu ---------- */
function rendre() {
  if (!el) return;
  const M = E.M, f = E.feuille, defile = el.querySelector('.pm-choix'), ou = defile ? defile.scrollTop : 0;
  el.style.setProperty('--club-vif', CLUBS[E.moi].vif);
  el.className = { avant: 'av cd', choix: 'av cd', plan: 'av cd', match: 'surdirect', fin: 'fn' }[E.phase];
  if (E.phase === 'match') { el.innerHTML = ''; return; }
  peindre(el, E.phase, (E.phase === 'avant' ? avantHtml() : E.phase === 'choix' ? choixDuClub() : E.phase === 'plan' ? planDuSoir(M) : finHtml(M))
    + (f ? `<div class="mc-voile" data-a="fermer"></div>${f === 'regles' ? reglesHtml() : collectionHtml()}` : ''));
  const la = el.querySelector('.pm-choix');
  if (la) la.scrollTop = ou;
}

/* ---------- les gestes ---------- */
function nouveauSoir(alterner) {
  E.graine = nouvelleGraine();
  E.soir = soirDeLaGraine(E.graine);
  E.local = alterner ? (E.local === 'A' ? 'B' : 'A') : 'A';
}
/* Le match de ce soir, prêt et pas joué, avec ton deck ; il se prépare de nouveau à chaque carte choisie. */
const preparer = () => { E.M = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(E.lui), graine: E.graine, aMort: E.aMort, local: E.local, soir: E.soir, humain: 'A', paquets: { A: base => [...base, ...Object.keys(paquetDeDepart()).map(cle => ({ cle }))] }, decks: { A: E.deck } }); };
/* Ton deck est fait pour ton club : un autre repart du sien. */
function prendreLeClub(k, i) { E[k] = i; if (k === 'moi') E.deck = E.decks = null; chargerLesClubs([i]); }
const GESTES = {
  quitter() { fermerMatchCartes(); return true; },
  choisir(_, k) { E.cote = k; E.phase = 'choix'; chargerLesClubs(CLUBS.map((c, i) => i)); },
  recule() { E.phase = 'avant'; },
  prendre(v, k) { E.phase = 'avant'; prendreLeClub(k, Number(v)); },
  voisin(v, k) { const n = CLUBS.length; let i = E[k]; do i = (i + Number(v) + n) % n; while (i === E.moi || i === E.lui); prendreLeClub(k, i); },
  amort() { E.aMort = !E.aMort; },
  lieu() { E.local = E.local === 'A' ? 'B' : 'A'; },
  hasard() { const i = Math.floor(Math.random() * CLUBS.length); prendreLeClub('moi', i); prendreLeClub('lui', (i + 1 + Math.floor(Math.random() * (CLUBS.length - 1))) % CLUBS.length); },
  partir() {
    if (!pret(E.moi) || !pret(E.lui)) return true;
    if (!E.origines) { chargerOrigines().then(() => { if (!E) return; E.origines = true; GESTES.partir(); }); return true; }
    E.phase = 'plan'; E.vu = null;
    preparer(); rendre();
    return true;
  },
  ...gestesDuDeck(() => E, () => E.M, () => E, preparer),
  'jouer-plan'() { E.phase = 'match'; E.feuille = null; jouerLeMatchACartes(E.M); rendre(); lancerDirect(); return true; },
  fermer() { E.feuille = null; E.vu = null; },
  regles() { E.feuille = 'regles'; },
  collection() { E.feuille = 'collection'; },
  rejouer() { nouveauSoir(true); GESTES.partir(); return true; },
  changer() { nouveauSoir(true); E.phase = 'avant'; E.M = null; E.feuille = null; E.vu = null; },
};
