/*
 * LE MATCH À CARTES — un mode d'essai, lancé du menu (JP, 10 déc. 2026 : « intègre dans le jeu, pas juste prototype, quitte à
 * créer mode temporaire pour tester » ; « l'idée est que ça rend le jeu plus trading card game »). Les règles :
 * docs/refonte-v35-regles.md. Le moteur à cartes est js/combat.js (pur) ; cet écran est l'adaptation de celui du prototype.
 *
 * La page du match est celle du match au direct (js/direct.js, son option `moteur`) : le moteur à cartes joue jusqu'à un
 * arrêt, le direct montre la feuille jusqu'à cette seconde et s'arrête, la feuille d'arrêt monte par-dessus ; le choix fait,
 * le moteur joue la suite et le direct reprend. La fin est le sommaire du jeu (js/bilan.js). Autour : l'avant-match (treize
 * clubs-saisons du prototype). La mini-saison de cinq matchs, son comptoir et son atelier sont partis le 13 déc. 2026 : la
 * saison aux cartes est le Rogue · bêta (JP, 11 déc. 2026).
 *
 * Rien ne s'exécute à l'import : `ouvrirMatchCartes` pose la couche (#cartesModal) et ses écouteurs, la fermeture les enlève
 * et rend la main au menu. Les données passent par le jeu (`ctx.shard`, `ctx.logo`, `ctx.mug`, le contexte du direct).
 */
import { autoRoster, copieDeJoueur, nouvelleGraine } from './sim.js';
import { couleurVive } from './logos.js';
import { creerMatch, avancer, lectureDuJeu, feuilleDeFin, nomCourt, SOIRS, soirDeLaGraine, CARTES, FAMILLE, REGLE, RENCONTRES, ELAN } from './combat.js';
import { chargerOrigines } from './origines.js';
import { diffuserMatch } from './direct.js';
import { brancherLArret, brancherLaMain, brancherLeBanc, lacherLeBanc, majBanc, lignesDeCartes, feuilleHtml, faitsHtml as faitsDuClub, GESTES_DE_L_ARRET, visage, pluriel } from './arret.js';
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
  brancherLaMain(el, rendre);
  window.addEventListener('keydown', surTouche);
  E = { phase: 'avant', moi: 0, lui: 1, aMort: true, M: null, feuille: null, bulle: '', local: 'A', graine: null, soir: null, retour: null, charge: true };
  brancherLArret({ esc: x => ctx.esc(x), mug: p => ctx.mug(p), court: c => CLUBS[c === 'A' ? E.moi : E.lui].court, vif: c => vifDe(c), E, rendre });
  nouveauSoir(false);
  rendre();
  chargerLesClubs([E.moi, E.lui]);
}
function fermerMatchCartes() {
  if (!el) return;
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
const ecusson = (k, t = 28) => ctx.logo(CLUBS[k].tag, t, CLUBS[k].saison);
const vifDe = c => CLUBS[c === 'A' ? E.moi : E.lui].vif;
const visages = (js, cls = '') => `<span class="pile ${cls}">${js.map(p => visage(p)).join('')}</span>`;
const noms = (js, sep = ' · ') => (js || []).map(nomCourt).join(sep);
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
  const liste = (qui, choisi, autre) => CLUBS.map((c, k) => `<button type="button" class="club ${k === choisi ? 'choisi' : ''}" data-a="${qui}" data-v="${k}" ${k === autre ? 'disabled' : ''} aria-pressed="${k === choisi}" style="--vif:${c.vif}">${ecusson(k, 26)}<span><b>${esc(c.tag)}</b><small>${c.saison}</small></span></button>`).join('') + `<button type="button" class="club hasard" data-a="hasard" data-v="${qui}" aria-label="${qui === 'moi' ? 'Ton club au hasard' : 'L\'adversaire au hasard'}"><span><b>Au hasard</b><small>un des ${CLUBS.length}</small></span></button>`;
  const soir = SOIRS[E.soir], dom = E.local === 'A';
  return `<div class="avant">
    <header class="av-tete"><h1>Le match à cartes <small>un essai</small></h1><span class="av-b"><button type="button" class="aide-b" data-a="collection" aria-label="Ta collection">🃏</button><button type="button" class="aide-b" data-a="regles" aria-label="Les règles">?</button>${fermerBtn}</span></header>
    ${E.erreur ? '<p class="aide">Une saison n\'a pas pu se charger. Vérifie la connexion, puis rouvre le mode.</p>' : ''}
    <section class="affiche">${cote(E.moi, dom ? 'Toi, à domicile' : 'Toi, sur la route')}<span class="vs">contre</span>${cote(E.lui, dom ? 'Eux, en visite' : 'Eux, chez eux')}</section>
    <section class="bloc soir"><h2>Ce soir <small>une situation par match</small></h2><p class="soir-nom"><b>${esc(soir.nom)}</b><em>${esc(soir.chiffre)}</em></p><p class="note">${esc(soir.texte)}</p>
      <div class="lieu" role="group" aria-label="Où se joue le match"><button type="button" class="${dom ? 'choisi' : ''}" data-a="lieu" data-v="A" aria-pressed="${dom}">À domicile</button><button type="button" class="${dom ? '' : 'choisi'}" data-a="lieu" data-v="B" aria-pressed="${!dom}">Sur la route</button></div>
      <p class="note">${dom ? 'À domicile, aux arrêts, tu vois l\'unité que leur coach s\'apprête à envoyer.' : 'Sur la route, tu joues ta carte sans voir leur unité, et ils lisent ton genre de jeu.'} Le lieu alterne d'un match à l'autre.</p></section>
    <section class="bloc"><h2>Ce qu'on sait d'eux <small>${esc(CLUBS[E.lui].court)} ${esc(CLUBS[E.lui].saison)}</small></h2>${faitsHtml(E.lui)}<p class="note">Un club joue comme il a joué : ces faits pèsent sur la carte qu'il joue à chaque arrêt.</p></section>
    <section class="bloc"><h2>Ton club</h2><div class="clubs">${liste('moi', E.moi, E.lui)}</div><h2>L'adversaire</h2><div class="clubs">${liste('lui', E.lui, E.moi)}</div></section>
    <label class="amort"><input type="checkbox" data-a="amort" ${E.aMort ? 'checked' : ''}><span><b>À mort</b><small>Un joueur usé qui se blesse peut être perdu pour la saison, deux fois plus souvent qu'en match ordinaire. La carte te dit son risque de blessure et le risque de le perdre avant que tu la joues.</small></span></label>
  </div>
  <div class="bas"><button type="button" class="btn go" data-a="partir" ${E.charge ? 'disabled' : ''}>${E.charge ? 'Les saisons se chargent…' : 'Au match'}</button></div>`;
}

const REGLES = () => [
  'Le match roule tout seul, sur une seule horloge de 0:00 à 60:00 : le moteur tire chaque lancer, chaque punition et chaque changement selon les joueurs qui sont sur la glace. Chaque club change à son rythme.',
  `ARRÊT : le match t'appelle. Six rendez-vous à chaque match (la première présence de chaque période, la mi-période au premier arrêt de jeu à partir de 10:00) et les moments que le match amène (l'avantage, le désavantage, après un but, une mise en jeu de zone, un coup, la fin serrée, la prolongation), ${REGLE.MOMENTS_DU_MATCH} au plus par match : passé ce compte, un avantage numérique se joue sans arrêt. Jamais deux arrêts à moins de deux minutes, sauf en fin de match.`,
  `À chaque arrêt, le dernier changement, comme au hockey : à domicile, tu vois la carte qu'ils jouent avant de choisir la tienne ; sur la route, tu choisis en premier, et ils lisent ton genre de jeu (attaque, fermer, frapper), jamais ta carte. Tu as ${REGLE.BUDGET} points à dépenser en cartes de ta main (une carte coûte 1 point, 2 à partir de ◆◆◆◆), plus une carte d'office gratuite si tu veux (une carte de base de l'arrêt ou un adjoint) ; chacune de tes cartes rencontre chacune des leurs. Un toucher choisit une carte, un second la joue, un toucher ailleurs la repose ; sans carte, « Mise en jeu » laisse le coach faire. Ta main : ${REGLE.MAIN_DEPART} cartes au coup d'envoi, puis ${REGLE.PIGE === 1 ? 'une carte s\'y ajoute' : `${REGLE.PIGE} cartes s'y ajoutent`} à chaque arrêt, pigées de ton paquet, tant qu'elle en a moins de ${REGLE.MAIN_MAX} ; tu les gardes tant que tu ne les joues pas. Une carte qui ne peut pas se jouer à cet arrêt attend au bout de ta main, grisée, et dit pourquoi.`,
  ...(REGLE.COUVRIR ? ['CHAQUE MOMENT A SA CARTE : au coup d\'envoi, chaque moment du match (après ton but, le coup, la fin serrée, la prolongation…) dont ton paquet n\'a aucune carte en reçoit une pour ce match, et l\'adversaire aussi.'] : []),
  ...(REGLE.PIGE_CIBLEE ? ['RIEN NE SE JOUE ? À un arrêt où ta main n\'a aucune carte jouable, tu piges la première carte de ton paquet, puis de ta défausse, qui s\'y joue. Ta main à sept, sa plus vieille carte qui ne se joue pas va à la défausse.'] : []),
  `TOURNER LA PAGE : à la place de la carte d'office, la plus vieille carte de ta main qui n'est pas à son moment va à la défausse ; ton prochain trio reprend ${REGLE.TOURNER * REGLE.JAMBES_CRAN} de jambes et tu piges une carte. Elle reviendra quand le paquet se rebrassera.`,
  `Une CARTE change des chances, elle ne garantit rien. Une carte d'attaque tente un jeu : il part ${Math.round(100 * REGLE.P_DEPART)} fois sur 100 (${Math.round(100 * REGLE.P_DEPART_ECHAPPEE)} pour l'échappée) ; s'il part, le lancer se tire comme tout lancer, avec les cotes du tireur et du gardien. Son dos dit les deux : « part 65 % · but 1 sur 7 ».`,
  'Le résultat vient de la paire. Une carte ne bat pas l\'autre : la paire déplace des chances.',
  ...Object.values(RENCONTRES).map(r => `· ${r.texte}`),
  'QUI SAUTE : à un arrêt à forces égales, tu touches le trio et la paire qui prennent la mise en jeu, sous la glace. Une carte de badge est alors jouée par un joueur de cette unité, ou elle attend. Cette présence est en plus de la rotation : en abuser vide ses jambes.',
  'LE VERDICT : quand ta carte se règle, son mot s\'écrit sous la glace avec son nom : But, Arrêt, Bloquée, Pas partie. Une carte qui marque ou qui fait son travail (un tir bloqué, une mineure provoquée, une bagarre gagnée) revient sur ton paquet : tu la repiges au prochain arrêt.',
  `LE MATCH RÉGLÉ : en troisième période, à ${REGLE.REGLE_ECART} buts d'écart ou plus, plus d'arrêt : les coachs finissent le match. Si l'écart retombe, les arrêts reprennent.`,
  `L'ÉLAN : la barre sous la glace, de −100 à 100. Un but le pousse de ${ELAN.BUT} vers le club qui marque, une punition tuée de ${ELAN.TENU}, une bagarre gagnée de ${ELAN.BAGARRE}, une carte de foule ou de vestiaire de ${ELAN.CARTE}, un coup ou une rondelle gelée de ${ELAN.GEL} ; il perd la moitié de ce qu'il vaut à chaque ${ELAN.DEMI_VIE} minutes de jeu. Le club qui l'a lance jusqu'à ${Math.round(100 * ELAN.TIRS)} % de plus. Plein, il te donne un point de budget de plus au prochain arrêt, puis il retombe à zéro. Le temps d'arrêt coupe le leur de moitié.`,
  'PRÉSENCE : le temps qu\'une unité passe sur la glace avant de changer, 40 à 70 secondes le plus souvent.',
  'UNITÉ : un trio ou une paire. JAMBES : la jauge d\'une unité pendant le match ; elles baissent sur la glace et remontent au banc. Quatre mots : frais, bon, fatigué, à bout. Une unité à bout joue moins bien et ses joueurs s\'usent.',
  'USÉ : l\'étiquette d\'un joueur que la saison a fatigué. Il peut se blesser quand une carte le pousse ; la carte donne alors son risque de blessure et, s\'il y a lieu, le risque de le perdre.',
  'COTE : la valeur d\'un joueur sur 20. Attaque et Défense d\'une unité sont les moyennes de ses joueurs. On ne te dit jamais qui va gagner : les cotes sont côte à côte, tu déduis.',
  'NIVEAU : ◆ à ◆◆◆◆◆, celui d\'une carte de jeu ; les plus hauts sortent moins souvent des pochettes.',
  'Une carte dont le jeu n\'a pas pu être tenté (porteur au cachot, pas de présence à temps) retourne sur le paquet, les jambes sont rendues.',
  `LES JAMBES : une seule barre par joueur, sur 100, celle de ta saison. Chaque minute de glace en coûte ${String(REGLE.COUT_F).replace('.', ',')} à un attaquant et ${String(REGLE.COUT_D).replace('.', ',')} à un défenseur (moins à un joueur endurant, celui qui jouait de grosses minutes dans sa vraie saison) ; une carte d'effort en coûte ${REGLE.JAMBES_CRAN} par cran ; une carte dure d'en face en enlève jusqu'à ${REGLE.COUP_JAMBES} à ton trio, moins à des costauds. Rien ne remonte au banc ni à l'entracte : seuls le temps d'arrêt et tes adjoints en rendent. Moins de jambes, moins de tirs et de finition, et plus de blessures. Ce que tu laisses sur la glace te suit demain ; la nuit en rend les trois quarts.`,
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
  const cartes = c => (F.rendement[c].length ? `<ul class="rend">${F.rendement[c].filter(d => d.n > 0).map(d => `<li class="fam-${FAMILLE[d.cle]}"><b>${esc(d.nom)}</b><span>jouée ${d.n} fois</span><em>${esc(bilanDeLaCarte(d).texte)}</em></li>`).join('')}</ul>` : '<p class="rien">Aucune carte jouée.</p>');
  const bl = F.blessures.length ? `<ul class="inf">${F.blessures.map(b => `<li class="${b.fini ? 'fini' : ''}">${visage(b.joueur)}<b>${esc(nomCourt(b.joueur))} <small>${esc(M[b.cote].tag)}</small></b><span>${b.fini ? `${b.civiere ? 'sorti sur une civière' : esc(b.nom)} · fini pour la saison` : `${esc(b.nom)} · ${pluriel(b.matchs, 'match')}`}</span></li>`).join('')}</ul>` : '<p class="rien">Personne.</p>';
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
  const M = E.M;
  E.pres = null; E.reprendre = null;
  diffuserMatch({ feuille: M.journal, A: { ...M.A.T, isPlayer: true }, B: { ...M.B.T, isPlayer: false }, titre: SOIRS[E.soir] ? SOIRS[E.soir].nom : 'Un match', sousTitre: E.local === 'A' ? 'À domicile' : 'Sur la route',
    etat: 'Le match roule ; aux arrêts, chaque club joue ses cartes', graine: Math.abs([...String(E.graine)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)) || 1, ctx: ctxDuDirect(), sansSortie: true,
    onTermine: () => {
      if (!E) return;
      lacherLeBanc();
      E.phase = 'fin'; E.feuille = null; rendre(); },
    moteur: {
      borne: () => (M.fini ? Infinity : M.horloge), fini: () => !!M.fini, lignes: () => lignesDeCartes(M), surTemps: t => majBanc(t), jeu: t => lectureDuJeu(M, t), humain: M.humain || 'A',
      onArret: (reprendre, glace) => { E.reprendre = reprendre; E.glace = glace; E.feuille = { sorte: 'moment' }; rendre(); },
      auBout: () => { let garde = 0; while (!M.fini && garde++ < 60) avancer(M, M.attente ? 'coach' : null); E.feuille = null; E.reprendre = null; rendre(); },
    } });
  brancherLeBanc(surClic);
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

/* ---------- le rendu ---------- */
const lesSiennes = f => (f.sorte === 'regles' ? reglesHtml() : f.sorte === 'collection' ? collectionHtml() : '');
function rendre() {
  if (!el) return;
  const M = E.M;
  el.style.setProperty('--club-vif', CLUBS[E.moi].vif);
  if (E.phase === 'match') { el.className = 'surdirect'; el.innerHTML = feuilleHtml(M, lesSiennes); return; }
  const corps = E.phase === 'avant' ? avantHtml() : finHtml(M);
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
    if (!pret(E.moi) || !pret(E.lui)) return true;
    if (!E.origines) { chargerOrigines().then(() => { if (!E) return; E.origines = true; GESTES.partir(); }); return true; }
    E.M = creerMatch({ clubA: clubDe(E.moi), clubB: clubDe(E.lui), graine: E.graine, aMort: E.aMort, local: E.local, soir: E.soir, humain: 'A' });
    E.phase = 'match'; E.feuille = null;
    avancer(E.M); rendre(); lancerDirect();
    return true;
  },
  ...GESTES_DE_L_ARRET,
  regles() { E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'regles' }; },
  collection() { E.retour = null; E.feuille = { sorte: 'collection' }; },
  rejouer() { nouveauSoir(true); GESTES.partir(); return true; },
  changer() { nouveauSoir(true); E.phase = 'avant'; E.M = null; E.feuille = null; },
};
