/*
 * L'ARRÊT DU MATCH À CARTES, À L'ÉCRAN (V35, docs/refonte-v35-beta.md § 3.6) : la feuille d'arrêt (la situation, ce qu'on sait
 * d'eux, tes cartes), le retour des deux cartes, ton paquet, tes unités et les leurs, la fiche d'une unité, le brassage, le banc
 * dans le direct, et les gestes qui y répondent. Une seule maison pour deux écrans : le mode d'essai (js/match-cartes.js) et
 * la run bêta (js/run-jeu.js). Ni l'un ni l'autre ne garde de copie de ces gabarits.
 *
 * Le côté joué est `M.humain` (A ou B). L'écran qui s'en sert se branche (`brancherLArret`) avec :
 *   esc, mug        les outils du jeu ;
 *   court(c), vif(c) le nom court et la couleur d'un club ;
 *   E               l'état de la couche : `M`, `feuille` (ce qui est ouvert par-dessus), `bulle`, `pres`, `tVu`,
 *                   `retour`, `retourArret`, `reprendre`, `minuterie` ;
 *   rendre()        redessiner la couche ; noter(geste) (la run seulement) : garder un geste à mesure ;
 *   apres()         (facultatif) ce qui suit une carte jouée, avant le dessin (la run : le sifflet).
 */
import { badgesDe } from './sim.js';
import { cote20 } from './niveaux.js';
import { estD } from './util.js';
import { avancer, brasserAuMatch, sauterAuMatch, nomCourt, jambesDe, jambesDUnite, enduranceDe, identiteDe, nomUnite, brassageLegal, attaqueDe, defenseDe, carteDuBadge, nomDuBadge,
  axeDe, auCachot, fourchette, brouillardDit, apercuDeCarte, usageDe, prixDe, CARTES, FAMILLE, REGLE, PHASES } from './combat.js';
import { faceDeJeu, dosLisible, ajusterLesDos } from './carte-jeu.js';

let X = null;
export function brancherLArret(x) { X = x; }
const esc = s => X.esc(String(s));
const autre = c => (c === 'A' ? 'B' : 'A');
const PALIERS = ['', 'Bronze', 'Argent', 'Or', 'Platine'];
const ORD = ['1er', '2e', '3e', '4e'];
export const visage = (p, cls = '') => `<span class="vis rond-visage ${cls}">${X.mug(p)}</span>`;
export const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const role = p => { const b = badgesDe(p)[0]; return b ? `${b.court || b.nom} ${PALIERS[b.palier]}` : ''; };
const fr = x => String(Math.round(x * 10) / 10).replace('.', ',');
const pct = x => `${Math.max(1, Math.round(100 * x))} %`;
const calme = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* Les faits d'une saison de club (ce qu'on aura à déjouer). */
export const faitsHtml = (saison, tag) => `<ul class="faits">${identiteDe(saison, tag).faits.map(f => `<li><span>${esc(f.titre)}</span><b>${esc(f.texte)}</b><em>${esc(f.chiffre)}</em></li>`).join('')}</ul>`;
/* Les jambes d'une unité en un mot parmi quatre (le mot du jeu : frais, bon, fatigué, à bout), et sa barre. */
const motJambes = e => (e >= 75 ? 'frais' : e >= 50 ? 'bon' : e >= REGLE.SEUIL_A_BOUT ? 'fatigué' : 'à bout');
const barre = (e, sur) => `<span class="bn-b ${{ frais: 'frais', bon: 'bon', fatigué: 'fatigue', 'à bout': 'about' }[motJambes(e)]} ${sur ? 'sur' : ''}"><i style="width:${Math.round(100 * Math.min(1, e / 100))}%"></i></span>`;

/* Un chiffre de l'adversaire : sa fourchette tant que le brouillard n'est pas levé (js/combat.js `fourchette`), sinon le vrai. */
const flou = (M, v, cle, o) => { const f = fourchette(M, v, cle, o); return f ? `${f[0]} à ${f[1]}` : v == null ? '–' : String(Math.round(v)); };
/* Ce que le brouillard sait d'un de leurs joueurs : son trio (les 3e et 4e, que Le Contremaître lit), s'il est du trio qu'ils envoient, s'il est leur gardien. */
const vuDe = (M, c, p) => { const S = M[c], u = S.U.F.findIndex(js => js.includes(p)), e = M.attente && M.attente.m[M.humain] && M.attente.m[M.humain].eux.unite; return { sorte: p === S.G ? 'gardien' : null, rang: u >= 0 ? u : null, envoi: !!e && u === e.trio }; };
/*
 * LA FEUILLE D'ARRÊT (V35, tranche 2d ; JP, 13 déc. 2026 : *tu la touches, tu lis son détail, puis « Jouer »*). En haut, la
 * situation en une ligne ; puis tes cartes de cet arrêt, de front, la même face partout (`faceDeJeu`, js/carte-jeu.js) ;
 * dessous, ce qu'on sait d'eux tant que rien n'est touché, ou la fiche de la carte touchée : ce qu'elle fait, ce qu'elle
 * vise, ce qu'elle coûte, le duel de cotes, et « Mettre au jeu ». Une carte, un jeu : plus de carte à choix (JP, 14 déc. 2026).
 */
/* Les options d'un arrêt, une face par carte. */
function cartesDeLArret(M) {
  const groupes = new Map();
  for (const o of M.attente.m[M.humain].options) { const cle = o.carte ? `c:${o.carte.id}` : o.cle; if (!groupes.has(cle)) groupes.set(cle, { cle, options: [] }); groupes.get(cle).options.push(o); }
  return [...groupes.values()];
}
const ecartPhase = k => `${k > 1 ? '+' : '−'}${Math.abs(Math.round((k - 1) * 100))} %`;
const cap = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
/*
 * CE QUE LE DOS D'UNE CARTE DIT (V36, la maquette AC ; JP, 18 déc. 2026 : *le UI pour les cartes, c'est épouvantable comme joueur*) : tout se lit de son
 * option à cet arrêt (son seul jeu, ses vrais chiffres), jamais recalculé ; une carte « pas à cet arrêt » se lit de ce qu'elle ferait (`apercuDeCarte`),
 * sa raison dans la boîte. LA LIGNE D'EFFET : sa chance de partir et son danger, ou ce qu'elle change aux tirs, ou ce qu'elle rend ; rien si l'option
 * ne porte aucun chiffre (la carte le dit alors dans sa phrase, en grand).
 */
const fois = x => { for (let n = 2; n <= 5; n++) if (Math.abs(x * n - Math.round(x * n)) < 0.02) return `${Math.round(x * n)} fois sur ${n}`; return pct(x); };
const tirs = (e, suite) => `${e.qui === 'toi' ? (suite ? 'les tiens' : 'Tes tirs') : (suite ? 'les leurs' : 'Leurs tirs')} ${e.k >= 1 ? '+' : '−'}${Math.round(Math.abs(e.k - 1) * 100)} %`;
function ligneDEffet(o) {
  const e = (o.effets || []).filter(x => Math.round(Math.abs(x.k - 1) * 100) > 0);
  const l = o.part ? [pct(o.part), o.danger >= 2 ? 'très dangereuse' : o.danger >= 1.5 ? 'dangereuse' : 'une chance']
    : e.length ? e.map((x, i) => tirs(x, i > 0)) : o.bulle ? ['Le 1er but, sorti'] : o.annule ? [`Annulé ${fois(o.annule)}`] : o.jambes ? [`+${o.jambes} de jambes`] : o.mineure ? ['Une mineure à eux'] : [];
  if (o.mesure) l.push(`vu ${pct(o.mesure)}`);
  return l.join(' · ');
}
/* Ce qu'elle coûte, court : les jambes qu'elle prend (ou rend) ; ce qu'elle risque. Une charge d'adjoint se lit au pied. */
const enJambes = o => { const c = o.cout || '', j = c.match(/^([−+])(\d+) de jambes/), r = o.risque ? `blessure ${pct(o.risque.blessure)}` : null;
  const dit = j ? `${j[1] === '+' ? '+' : ''}${j[2]} de jambes${o.aBout ? ', à bout' : ''}` : /^(rien|sans coût|une charge)/.test(c) ? null : c || null;
  return [dit, r].filter(Boolean).join(' · ') || null; };
const minutes = o => { const m = Math.max(0, ...(o.effets || []).map(x => x.min || 0), o.bulle || 0); return m ? `${fr(m)} min` : null; };
function dosDe(M, x) {
  const h = M.humain, S = M[h], o = x.g ? x.g.options[0] : x.c ? apercuDeCarte(M, S, x.c) : null, cle = x.c ? x.c.cle : o && o.carte ? o.carte.cle : null, def = cle ? CARTES[cle] : null;
  const fam = def ? (def.sorte === 'maudite' ? 'maudite' : FAMILLE[cle] || 'base') : o.sorte === 'adjoint' ? 'adj' : 'base';
  const charges = o && o.sorte === 'adjoint' ? S.ceinture[o.cle] || 1 : 0, usage = def ? usageDe(cle) : o.sorte === 'adjoint' ? 'adjoint' : 'base';
  // Ses moments, les premiers qui tiennent en deux lignes et le compte des autres (la maquette : « Se joue : Le désavantage, La prolongation +4 ») ; la liste entière est en grand.
  const moments = x.raison && x.raison.match(/^se joue à : (.*)$/), liste = moments ? moments[1].split(', ') : [];
  const lus = liste.reduce((a, g) => (!a.length || `${a.join(', ')}, ${g}`.length <= 26 ? [...a, g] : a), []);
  // Chaque boîte a sa forme courte, que le dos prend quand son carton est plein (`ajusterLesDos`) ; la phrase entière reste dans la carte en grand.
  const boite = x.raison ? { ton: 'non', texte: moments ? `Se joue : ${lus.join(', ')}${liste.length > lus.length ? ` +${liste.length - lus.length}` : ''}` : cap(x.raison), court: 'Pas à cet arrêt' } : !o ? null
    : o.condition ? { ton: o.condition.ok ? 'oui' : 'non', texte: `${o.condition.ok ? '✓' : '✗'} ${cap(o.condition.dit)}`, court: o.condition.ok ? '✓ Condition remplie' : '✗ Pas remplie' }
    : o.phase && o.phase.k !== 1 ? { ton: o.phase.k > 1 ? 'oui' : 'non', texte: `${o.phase.k > 1 ? 'Dans sa phase' : 'À contre-pied'} : ${ecartPhase(o.phase.k)}` }
    : o.metier ? { ton: 'oui', texte: `★ ${nomCourt(o.metier.joueur)}, ${nomDuBadge(o.metier.badge)}`, court: `★ ${nomCourt(o.metier.joueur)}` } : charges ? { ton: '', texte: `Il te reste ${pluriel(charges, 'charge')}` } : null;
  // Le tableau a deux rangées au plus (vise, puis coûte ou durée) : une durée qui ne trouve pas sa rangée finit la ligne d'effet.
  const fx0 = o ? ligneDEffet(o) : '', coute = o ? enJambes(o) : null, duree0 = o ? minutes(o) : null, deux = !!(o && o.vise) && !!coute && !!duree0 && !!fx0;
  const nom = def ? (o && o.forte && !x.raison ? `${def.nom} ★` : def.nom) : o.nom, fx = deux ? `${fx0} · ${duree0}` : fx0, duree = deux ? null : duree0, vise = o && o.vise ? o.vise.nom : null;
  return { fam, prix: def ? (x.g ? o.prix : prixDe(cle)) : 0, nom, fx, vise, coute, duree, boite, niveau: def ? def.niveau || 1 : 0, morte: !!x.raison,
    usage: charges ? pluriel(charges, 'charge') : { paquet: 'pigée', unefois: 'une fois', maudite: 'maudite', base: 'toujours là' }[usage] };
}
/* Ce qu'une option dit quand on l'a touchée (JP, 14 déc. 2026 : *raccourcir les infos d'effet*) : son effet en une phrase, puis UNE ligne de
   faits (qui elle vise, ce qu'elle coûte s'il y a un coût, sa chance de partir, son duel de cotes), et le bouton. */
function detailHtml(o) {
  const L = o.lecture || [], val = l => (l[2] ? `${l[2][0]} à ${l[2][1]}` : l[1] == null ? '–' : typeof l[1] === 'number' ? fr(l[1]) : l[1]);
  const faits = [o.metier ? `forte : ${nomCourt(o.metier.joueur)}, ${nomDuBadge(o.metier.badge)}` : null, o.vise ? `vise ${o.vise.nom}` : null, o.porteur && !(o.vise && o.vise.nom === nomCourt(o.porteur)) ? `par ${nomCourt(o.porteur)}` : null, /^sans|^rien/.test(o.cout || 'rien') ? null : o.cout,
    o.part ? `part ${pct(o.part)}` : null, o.mesure ? `${o.vuDit || 'vu par l\'arbitre'} ${pct(o.mesure)}${o.sanction ? ` · ${o.sanction}` : ''}` : null,
    o.risque ? `blessure ${pct(o.risque.blessure)}` : null, o.elan === 'coupe' ? 'coupe leur élan de moitié' : o.elan ? `élan +${o.elan}` : null, o.phase && o.phase.sienne && o.phase.k === 1 ? `sa phase : ${PHASES[o.phase.sienne]}` : null].filter(Boolean), mot = l => String(l[0]).replace(' · ', ', ');
  const duel = L.length === 2 ? `${mot(L[0])} ${val(L[0])} contre ${mot(L[1])} ${val(L[1])}` : '';
  const ph = o.phase && o.phase.k !== 1 ? `<p class="fj-cond ${o.phase.k > 1 ? 'oui' : 'non'}">${o.phase.k > 1 ? 'Dans sa phase' : `À contre-pied (sa phase : ${PHASES[o.phase.sienne]})`} · ${ecartPhase(o.phase.k)} de chance et de durée</p>` : '';
  const cond = o.condition ? `<p class="fj-cond ${o.condition.ok ? 'oui' : 'non'}">${o.condition.ok ? 'Condition remplie' : 'Condition pas remplie'} : ${esc(o.condition.dit)}</p>` : '';
  return `<div class="fj-choix"><p class="fj-tx">${esc(o.texte.charAt(0).toUpperCase() + o.texte.slice(1))}</p>${cond}${ph}${faits.length ? `<p class="fj-ligne">${esc(faits.join(' · ').replace(/^v/, 'V'))}</p>` : ''}${duel ? `<p class="fj-ligne">${esc(duel.charAt(0).toUpperCase() + duel.slice(1))}</p>` : ''}</div>`;
}
/* LA CARTE EN GRAND (le toucher long ; à la souris le clic droit, au clavier la flèche du haut). JP, 15 déc. 2026 : *la carte a le texte, c'est juste la carte, juste
   le texte* : rien autour, ses mots sont imprimés sur elle (le dos du carton, `texteHtml`), et pourquoi elle ne se joue pas si elle est éteinte. Elle a deux côtés et se
   manipule (JP : *la carte a deux côtés, se manipule* ; *au-dessus de l'interface et un x léger pour revenir derrière*) : elle s'ouvre du côté de ses mots, la toucher la
   retourne et elle penche sous le doigt (`brancherInclinaison`, js/cartes.js) ; le ✕ léger, le fond ou Échap la referment. */
function grandHtml(M, x) {
  if (!x) return '';
  const o = x.g ? x.g.options[0] : null, def = x.c ? CARTES[x.c.cle] : null, morte = o ? null : M.attente.m[M.humain].main.find(y => y.carte === x.c);
  const texteHtml = o ? detailHtml(o) : `<p class="fj-tx">${esc(def.texte)}</p><p class="fj-cond non">Pas à cet arrêt : ${esc(morte ? morte.raison : 'elle reste dans ta main')}.</p>`;
  const face = o && !o.carte ? { ...(o.sorte === 'adjoint' ? { cle: o.cle, sorte: 'adjoint', charges: M[M.humain].ceinture[o.cle] } : { cle: o.cle, sorte: 'base', nom: o.nom, ico: o.ico }), texteHtml } : { cle: (o ? o.carte : x.c).cle, sorte: 'carte', forte: !!o && o.forte, texteHtml };
  return `<div class="cj-grand" data-v="${esc(x.cle)}" role="dialog" aria-label="${esc(def ? def.nom : o.nom)}, en grand"><button type="button" class="cj-grand-fond" data-a="petit" aria-label="Revenir à l'arrêt"></button>
    <div class="cj-grand-face">${faceDeJeu(face).replace('class="tc-face" aria-pressed="false"', 'class="tc-face au-verso" aria-pressed="true"')}</div><button type="button" class="cj-grand-x" data-a="petit" aria-label="Fermer la carte">✕</button></div>`;
}
function momentHtml(M) {
  const h = M.humain, o = autre(h), m = M.attente.m[h], O = M[o], u = m.eux.unite, I = m.eux.intention, f = X.E.feuille;
  // D'office : ce que l'arrêt offre hors du paquet. Ta main : tout ce que tu as pigé et pas joué, en éventail au bas (JP, 14 déc. 2026 : *juste la main* ;
  // *de vraies cartes style hockey*) ; une carte qui ne se joue pas à cet arrêt y reste, éteinte, et dit pourquoi quand on la touche.
  const pris = f.pris || [], prises = m.options.filter(y => pris.includes(y.cle)), reste = m.budget - prises.reduce((a, y) => a + (y.sorte === 'carte' ? y.prix : 0), 0), auJeu = g => g.options.some(y => pris.includes(y.cle));
  const groupes = cartesDeLArret(M), main = M[h].main;
  const def = Object.entries(m.eux.defausse).map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', ');
  // QUI SAUTE SUR LA GLACE, en deux rangées (JP, 14 déc. 2026 : *montrer lignes sur deux lignes pour savoir qui est sur la glace*) : ton unité,
  // puis la leur si tu la vois (chez toi, le dernier changement est à toi) ; pendant une punition, les unités spéciales jouent.
  const noms = (S, v) => `${ORD[v.trio]} trio · ${[...S.U.F[v.trio], ...(S.U.D[v.paire] || [])].map(p => esc(nomCourt(p))).join(', ')}`;
  const glace = `<div class="mc-glace"><p><b>Toi</b>${m.mineure ? (m.mineure.cote === h ? 'en avantage numérique, tes unités spéciales' : 'à court d\'un homme, tes unités spéciales') : noms(M[h], m.toi)}</p><p><b>Eux</b>${m.mineure ? (m.mineure.cote === h ? 'à court d\'un homme' : 'en avantage numérique') : u ? `${noms(O, u)} · Att. ${flou(M, attaqueDe(O.U.F[u.trio]), `F${u.trio}:att`, { sorte: 'attaque', rang: u.trio, envoi: true })} · Déf. ${flou(M, defenseDe(O.U.F[u.trio]), `F${u.trio}:def`, { rang: u.trio, envoi: true })}` : 'sur la route, ils envoient leur unité après la tienne'}</p></div>`;
  // LE DERNIER CHANGEMENT (V35) : chez toi tu choisis en dernier, l'arrêt dit ce qu'ils jouent ; sur la route, c'est eux qui lisent ta classe.
  // Ce qu'ils jouent se lit dans la zone de jeu, une ligne ; le pourquoi est derrière « Détail ».
  const joue = I ? null : m.eux.joue, leurJeu = joue ? `<p class="cj-pied">${joue.length ? `Ils jouent ${joue.map(y => `${y.ico} <b>${esc(y.nom)}</b>`).join(' et ')}` : 'Ils laissent leur coach faire'}</p>` : '';
  const dernier = I ? '' : joue ? ' Chez toi, tu choisis en dernier : tu vois leurs cartes avant de jouer les tiennes.' : ' Sur la route, tu choisis en premier : ils lisent si tu attaques, fermes ou frappes.';
  const eux = `${I ? 'Leur carte, ils l\'ont annoncée' : `Eux : ${pluriel(m.eux.paquet, 'carte')} au paquet${def ? ` ; déjà jouées : ${esc(def)}` : ''}`}.${dernier}`;
  // TOUTES LES CARTES SONT DANS LA RANGÉE DU BAS (JP, 14 déc. 2026 : *cartes seulement dans le bas* ; V36, 18 déc. : *la rangée de A, le verso de C*), à plat,
  // par leur dos lisible, en trois groupes : ta main (ce que tu as pigé et qui se joue ici), le d'office gratuit (le coach décide sans carte : « Au jeu »
  // suffit), puis, au bout, « Pas à cet arrêt », éteintes, leur raison dans la boîte. Pourquoi au bout : la raison se lit sans toucher, et elles ne prennent
  // jamais la place d'une carte jouable ; le compteur de la tête y mène, la tuile du bout ramène au début. Une carte posée reste à sa place, soulevée, cadre d'or.
  const raison = c => (m.main.find(y => y.carte === c) || {}).raison;
  const cartes = [...main.map(c => { const g = groupes.find(y => y.cle === `c:${c.id}`) || groupes.find(y => y.options[0].carte && y.options[0].carte.cle === c.cle);
      // un doublon se joue comme sa jumelle ; une fois la jumelle au jeu, il attend au bout, éteint
      return g && g.options[0].carte !== c && auJeu(g) ? { g: null, c, cle: `c:${c.id}`, raison: 'sa jumelle est déjà posée' } : g ? { g, c, cle: g.cle } : { g: null, c, cle: `c:${c.id}`, raison: raison(c) || 'pas à cet arrêt' }; }),
    ...groupes.filter(g => !g.options[0].carte && g.options[0].sorte !== 'coach').map(g => ({ g, cle: g.cle, office: true }))];
  const jouables = cartes.filter(x => x.g && !x.office), office = cartes.filter(x => x.office), pas = cartes.filter(x => !x.g);
  const posees = cartes.filter(x => x.g && auJeu(x.g));
  const bouton = x => { const d = dosDe(M, x), mise = !!x.g && auJeu(x.g);
    return `<button type="button" class="cj-carte${mise ? ' choisie' : ''}" data-a="grand" data-v="${esc(x.cle)}" aria-pressed="${mise}" aria-label="${esc(x.raison ? `${d.nom} · pas à cet arrêt : ${x.raison}` : `${d.nom} · ${d.prix ? pluriel(d.prix, 'point') : 'gratuite'}${d.fx ? ` · ${d.fx}` : ''}${d.vise ? ` · vise ${d.vise}` : ''}`)}">${dosLisible(d)}</button>`; };
  const groupe = (sorte, titre, liste, tete = '') => (liste.length ? `<div class="cj-groupe ${sorte}"><p class="cj-gtete">${titre} <span>(${liste.length})</span>${tete}</p><div class="cj-rang">${liste.map(bouton).join('')}</div></div>` : '');
  const laRangee = `<div class="cj-rangee" role="group" aria-label="Ta main">${groupe('main', 'Ta main', jouables, pas.length ? `<button type="button" class="cj-vers-pas" data-a="versPas">Pas à cet arrêt <b>${pas.length}</b> ›</button>` : '')}${groupe('office', 'D\'office · gratuit', office)}`
    + `${pas.length && jouables.length + office.length ? `<button type="button" class="cj-retour" data-a="debut" aria-label="Revenir au début de la main : ${pluriel(jouables.length + office.length, 'jouable')}"><span aria-hidden="true">‹</span>${pluriel(jouables.length + office.length, 'jouable')}</button>` : ''}${groupe('pas', 'Pas à cet arrêt', pas)}</div>`;
  // QUI SAUTE (JP, 15 déc. 2026 : *tu choisis qui saute*) : au bas de la glace, ton bout, tes quatre trios puis tes trois paires, chacun son rang et ses jambes ;
  // celui qui prend la mise en jeu est plein, en toucher un autre l'envoie, et tes cartes se refont sur lui. Pendant une punition, les unités spéciales jouent : rien à choisir.
  const famille = p => esc(nomCourt(p).split(' ').slice(-1)[0]);
  const rangee = g => { const k = g === 'F' ? m.toi.trio : m.toi.paire, S = M[h];
    return `<div class="cj-su"><small>${g === 'F' ? 'Trio' : 'Paire'} · ${(S.U[g][k] || []).map(famille).join(', ')}</small><span>${S.U[g].map((js, u) => (js.length ? `<button type="button" class="cj-u${u === k ? ' choisi' : ''}" data-a="sauter" data-v="${g}:${u}" aria-pressed="${u === k}" aria-label="${esc(nomUnite(g, u))} : ${js.map(famille).join(', ')} · ${motJambes(jambesDUnite(S, g, u))}">${u + 1}${barre(jambesDUnite(S, g, u), false)}</button>` : '')).join('')}</span></div>`; };
  const saute = m.mineure ? '' : `<div class="cj-saute" role="group" aria-label="Qui saute sur la glace">${rangee('F')}${rangee('D')}</div>`;
  // En face, dans leur bout : le trio qu'ils envoient, quand tu le vois (chez toi, le dernier changement est à toi). C'est contre lui que tu nommes le tien.
  const enFace = !m.mineure && u ? `<p class="cj-eux">Leur ${ORD[u.trio]} trio · Att. ${flou(M, attaqueDe(O.U.F[u.trio]), `F${u.trio}:att`, { sorte: 'attaque', rang: u.trio, envoi: true })} · Déf. ${flou(M, defenseDe(O.U.F[u.trio]), `F${u.trio}:def`, { rang: u.trio, envoi: true })}</p>` : '';
  const change = !m.mineure && (m.toi.trio !== m.coach.trio || m.toi.paire !== m.coach.paire);
  const plus = f.plus ? `<div class="fc cj-detail"><div class="fh"><h3>${esc(m.nom)}</h3><button type="button" class="btn" data-a="plus">Fermer</button></div><p class="sit">${esc(m.situation)}</p>${m.phase ? `<p class="eux">Mise en jeu ${PHASES[m.phase]} : une carte de cette phase vaut ${ecartPhase(REGLE.PHASE_FORTE)}.</p>` : ''}${I ? `<p class="eux intention"><b>${I.ico} ${esc(I.nom)}</b> ${esc(I.texte)}</p>` : ''}${glace}${(M.ceSoir || []).map(x => `<p class="eux"><b>${esc(x.mot)}</b> : ${esc(x.texte)}</p>`).join('')}<p class="eux">${eux}</p>${brouillardDit(M) ? `<p class="eux">${esc(brouillardDit(M))}</p>` : ''}
      <p class="liens"><button type="button" class="mc-lien" data-a="lignes" data-v="${h}">Tes unités ›</button><button type="button" class="mc-lien" data-a="lignes" data-v="${o}">Leurs unités et leurs faits ›</button>${u ? `<button type="button" class="mc-lien" data-a="fiche" data-v="${o}:F:${u.trio}">Le trio qu'ils envoient ›</button>` : ''}</p></div>` : '';
  return `<div class="feuille moment" role="dialog" aria-label="${esc(m.nom)} · ${esc(m.situation)}">${plus}
    <div class="cj-zone${posees.length ? ' pleine' : ''}">${enFace}<i class="cj-invite">${posees.length ? `${pluriel(posees.length, 'carte')} sur la glace` : 'Dépose tes cartes sur la glace'}</i>
      ${f.refus ? `<p class="cj-pied">${esc(f.refus)}</p>` : leurJeu}
      <div class="cj-jouer"><span class="cj-pts" role="img" aria-label="Budget : ${reste} sur ${m.budget}">${Array.from({ length: m.budget }, (_, i) => `<i${i < reste ? ' class="plein"' : ''}></i>`).join('')}</span><button type="button" class="btn go" data-a="jouer">${posees.length || change ? 'Au jeu' : 'Passer'}</button></div>
      ${saute}
      <p class="cj-liens"><button type="button" class="mc-lien" data-a="plus" aria-expanded="${!!f.plus}">${f.plus ? 'Moins' : 'Détail'}</button><button type="button" class="mc-lien" data-a="main">Paquet ${M[h].pioche.length}</button></p></div>
    ${laRangee}
    ${m.brassage ? `<button type="button" class="btn brasser" data-a="brassage">Brasser tes trios d'abord · ${pluriel(M[h].echanges, 'échange')}</button>` : ''}${grandHtml(M, cartes.find(x => x.cle === f.grand))}</div>`;
}
/* Les deux cartes jouées, face à face. */
function retourHtml(M) {
  const h = M.humain, A = X.E.feuille.arret, moi = M[h];
  const face = (x, qui) => `<span class="cj-duo"><small>${qui}</small>${faceDeJeu(x.carte ? { cle: x.carte, sorte: 'carte', sous: x.porteur ? nomCourt(x.porteur) : null } : x.sorte === 'adjoint' ? { cle: x.cle, sorte: 'adjoint' } : { cle: x.cle, sorte: 'base', nom: x.nom, ico: x.ico })}</span>`;
  return `<div class="feuille retour" role="dialog" aria-label="Les deux cartes"><div class="fh"><h3>Les deux cartes</h3><button type="button" class="btn go petit" data-a="continuer">Au jeu</button></div>
    <div class="pa-c">${face(A.cartes[h], 'Toi')}<i>contre</i>${face(A.cartes[autre(h)], 'Eux')}</div><p class="pa-r">${esc(A.texte)}</p>${[[h, 'Tu joues aussi'], [autre(h), 'Ils jouent aussi']].map(([c, mot]) => (A.cartes[c].plus.length ? `<p class="eux">${mot} : ${A.cartes[c].plus.map(y => `<b>${esc(y.nom)}</b>`).join(', ')}.</p>` : '')).join('')}
    ${moi.echanges > 0 && A.cartes[h].carte === 'arret' ? `<button type="button" class="btn brasser" data-a="brassage">Brasser : ${pluriel(moi.echanges, 'échange')}</button>` : ''}</div>`;
}
/* « Mon paquet », pendant le match : ce qui est pigé à cet arrêt, ce qui reste, la défausse ; les mêmes faces, une par carte. */
function mainHtml(M) {
  const h = M.humain, m = M.attente ? M.attente.m[h] : null, S = M[h];
  const tas = (titre, liste, dit = null) => { const n = new Map(); for (const c of liste) { const x = n.get(c.cle) || { c, fois: 0 }; x.fois++; n.set(c.cle, x); }
    return `<div class="mc-lg"><h4>${titre} · ${pluriel(liste.length, 'carte')}</h4>${liste.length ? `<div class="cj-table">${[...n.values()].map(({ c, fois }) => `<span class="cj-case">${faceDeJeu({ cle: c.cle, sorte: 'carte', fois, sous: dit ? dit(c) : null })}</span>`).join('')}</div>` : '<p class="rien">Aucune.</p>'}</div>`; };
  const ici = c => (m && m.options.some(o => o.carte === c) ? 'jouable ici' : m ? 'pas maintenant' : null);
  return `<div class="feuille haute" role="dialog" aria-label="Mon paquet"><div class="fh"><h3>Mon paquet · ${pluriel(S.paquet.length, 'carte')}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">À chaque arrêt, ${pluriel(REGLE.PIGE, 'carte')} du paquet rejoint ta main. Une carte reste en main tant que tu ne l'as pas jouée ; jouée, elle va à la défausse, ou sort du match si elle est « une fois par match ». Quand le paquet est vide, la défausse est rebrassée.</p>
    <div class="fc">${tas('Ta main', S.main, ici)}${tas('Encore dans le paquet', S.pioche)}${tas('À la défausse', S.defausse)}</div></div>`;
}
/* Une ligne de joueur dans une feuille : le visage, le nom, ses badges (un toucher dit le nom et la carte), sa cote sur 20, « usé » si ses jambes comptent. */
function joueurLigne(p, etat = '', vu = null) {
  return `<li>${visage(p)}<b>${esc(nomCourt(p))}</b><span class="bs">${badgesDe(p).map(b => `<button type="button" class="bdg pal-${b.palier}" data-a="badge" data-v="${b.cle}:${b.palier}" aria-label="${esc(b.nom)} ${PALIERS[b.palier]}">${b.ico}</button>`).join('')}</span>${p.p !== 'G' && jambesDe(p) < REGLE.SEUIL_BLESSURE ? '<span class="jm">usé</span>' : ''}${p.p !== 'G' && enduranceDe(p) <= 0.9 ? '<span class="jm">endurant</span>' : ''}${etat ? `<span class="jm">${etat}</span>` : ''}<span class="c20">${vu ? flou(vu.M, cote20(p), `j:${nomCourt(p)}`, vu) : cote20(p) ?? '–'}<small>/20</small></span></li>`;
}
const bulleHtml = () => `<p class="bulle ${X.E.bulle ? 'dit' : ''}" aria-live="polite">${X.E.bulle ? esc(X.E.bulle) : 'Touche un badge pour savoir son nom et la carte qu\'il donne.'}</p>`;
function lignesHtml(M, c) {
  const S = M[c], moi = c === M.humain;
  const bloc = (g, u) => `<div class="mc-lg"><h4>${g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`} · ${motJambes(jambesDUnite(S, g, u))} <button type="button" class="mc-lien" data-a="fiche" data-v="${c}:${g}:${u}">Sa fiche ›</button></h4><ul>${S.U[g][u].map(p => joueurLigne(p, '', moi ? null : { M, ...vuDe(M, c, p) })).join('')}</ul></div>`;
  const jouees = Object.entries(S.jouees).sort((a, b) => b[1] - a[1]);
  const inf = S.blesses.map(b => `<li><b>${esc(nomCourt(b.joueur))}</b><span>${esc(b.nom)}${b.fini ? ' · fini pour la run' : ''}</span></li>`);
  return `<div class="feuille haute" role="dialog" aria-label="${moi ? 'Tes unités' : 'Leurs unités'}"><div class="fh"><h3>${moi ? 'Tes unités' : 'Leurs unités'} · ${esc(X.court(c))} ${esc(S.saison)}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <div class="fc">
    ${moi ? '' : `<div class="mc-lg"><h4>Les faits de leur saison</h4>${faitsHtml(S.saison, S.tag)}</div>
    <div class="mc-lg"><h4>Ce qu'ils ont joué · ${pluriel(S.paquet.length, 'carte')} dans leur paquet</h4>${jouees.length ? `<ul class="jouees">${jouees.map(([cle, n]) => `<li class="fam-${FAMILLE[cle]}"><b>${esc(CARTES[cle].nom)}</b><span>×${n}</span></li>`).join('')}</ul>` : '<p class="rien">Rien encore.</p>'}
    <p class="rien">Adjoints qu'il leur reste : vidéo ${S.ceinture.video}, préparateur ${S.ceinture.physio}.</p></div>`}
    ${bulleHtml()}
    ${[0, 1, 2, 3].map(u => bloc('F', u)).join('')}${[0, 1, 2].map(u => bloc('D', u)).join('')}
    <div class="mc-lg"><h4>Gardien · ${pluriel(M.journal.arrets[c], 'arrêt')}</h4><ul>${joueurLigne(S.G, '', moi ? null : { M, sorte: 'gardien' })}</ul></div>
    ${inf.length ? `<div class="mc-lg"><h4>À l'infirmerie</h4><ul class="inf">${inf.join('')}</ul></div>` : ''}</div></div>`;
}
function brassageHtml(M) {
  const h = M.humain, S = M[h], pris = X.E.feuille.pris, cle = p => Object.keys(S.L).find(k => S.L[k] === p);
  const j = p => { const k = cle(p), non = pris != null && pris !== k && !!brassageLegal(M, h, S.L[pris], p); return `<button type="button" class="bj ${pris === k ? 'pris' : ''}" data-a="echange" data-v="${k}" ${non ? 'disabled' : ''} aria-pressed="${pris === k}">${visage(p)}<b>${esc(nomCourt(p))}</b><small>${cote20(p) ?? '–'}/20 · ${esc(role(p)) || '–'}</small></button>`; };
  const bloc = (g, u) => `<div class="mc-lg"><h4>${nomUnite(g, u)} · Jambes ${jambesDUnite(S, g, u)} sur 100${g === 'F' ? ` · Attaque ${attaqueDe(S.U[g][u]) ?? '–'} · Défense ${defenseDe(S.U[g][u]) ?? '–'}` : ` · Défense ${defenseDe(S.U[g][u]) ?? '–'}`}</h4><div class="bjs">${S.U[g][u].map(j).join('')}</div></div>`;
  return `<div class="feuille haute" role="dialog" aria-label="Brasser tes trios"><div class="fh"><h3>Brasser tes trios · ${pluriel(S.echanges, 'échange')}</h3><button type="button" class="btn" data-a="fermer">Fini</button></div>
    <p class="adt">${pris != null ? `Contre qui échanger ${esc(nomCourt(S.L[pris]))} ? Un joueur d'${S.L[pris] && estD(S.L[pris]) ? 'une autre paire' : 'un autre trio'}.` : S.echanges > 0 ? 'Touche un joueur, puis celui dont il prend la place. Ceux qui jouent ensemble changent, et les cartes que chaque trio porte aussi.' : 'Plus d\'échange à faire : tes trios sont placés.'}</p>
    ${X.E.feuille.dit ? `<p class="adt fait">${esc(X.E.feuille.dit)}</p>` : ''}
    <div class="fc">${[0, 1, 2, 3].map(u => bloc('F', u)).join('')}${[0, 1, 2].map(u => bloc('D', u)).join('')}</div></div>`;
}

/* ---------- le banc, dans le direct, sous la glace debout : une ligne par club (JP, 16 déc. 2026 : *mettre les joueurs sous la glace sur une ligne, pas à côté
   en colonnes*), eux puis toi ; les cinq qui sont sur la glace, et dessous les jambes de chaque trio et de chaque paire, l'unité sur la glace cerclée.
   Un toucher ouvre les unités du club. ---------- */
function bancHtml(M) {
  const E = X.E, l = E.pres, plein = S => ({ F: S.U.F.map(() => 100), D: S.U.D.map(() => 100) });
  const en = (l && l.en) || { A: plein(M.A), B: plein(M.B) };
  const club = c => {
    const S = M[c], x = l ? l[c] : null, fe = x && x.sit === 'FE';
    const cinq = fe ? [...S.U.F[x.u], ...(S.U.D[x.pd] || [])].map(p => esc(nomCourt(p).split(' ').slice(-1)[0])).join(' · ') : !x ? 'Au vestiaire' : x.sit === 'AN' ? 'En avantage numérique' : 'À quatre, en désavantage';
    const barres = g => S.U[g].map((js, u) => (js.length ? barre(en[c][g][u] ?? 100, fe && (g === 'F' ? x.u : x.pd) === u) : '')).join('');
    return `<div class="bn-c" style="--vif:${X.vif(c)}" role="button" tabindex="0" data-a="lignes" data-v="${c}" aria-label="${c === M.humain ? 'Tes unités' : 'Leurs unités'}"><b>${esc(S.tag)}</b><span class="bn-j">${cinq}</span>
      <span class="bn-m">${barres('F')}<i></i>${barres('D')}</span></div>`;
  };
  return `<div class="cartes-banc">${club(autre(M.humain || 'A'))}${club(M.humain || 'A')}</div>`;
}
/*
 * LA FICHE D'UNE UNITÉ, la même partout : les joueurs et leur cote sur 20, l'attaque et la défense, deux axes, les jambes,
 * qui est usé, blessé ou au cachot, les cartes qu'elle rend jouables, ce qu'elle a fait ce soir (jusqu'à l'instant montré, pas
 * plus loin). Chez toi, quand on connaît l'unité qu'ils envoient, les chiffres qui s'affrontent sont alignés.
 */
const chiffre = x => (x == null ? '–' : String(Math.round(x)));
const moy = (js, k) => { const v = js.map(p => axeDe(p, k)).filter(x => x != null); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
function ficheHtml(M, c, g, u) {
  const E = X.E, h = M.humain, S = M[c], O = M[autre(c)], js = S.U[g][u] || [], t = M.attente ? M.horloge : (E.tVu ?? M.horloge), J = M.journal;
  const en = (E.pres && E.pres.en && !M.attente ? E.pres.en[c][g][u] : jambesDUnite(S, g, u)) ?? 100;
  const nom = g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`, assis = auCachot(M, c).map(a => a.joueur);
  const surGlace = P => P[c] && P[c].sit === 'FE' && (g === 'F' ? P[c].u === u : P[c].pd === u);
  const pres = M.presences.filter(P => P.t1 != null && P.t0 < t && surGlace(P)), ns = new Set(pres.map(P => P.n));
  const glace = pres.reduce((a, P) => a + Math.min(P.t1, t) - P.t0, 0);
  const lancers = J.lancers.filter(l => l.instant <= t && ns.has(l.presence)), buts = J.buts.filter(b => b.instant <= t && ns.has(b.presence));
  const cartes = [...new Set(js.flatMap(p => badgesDe(p).filter(b => b.palier >= 2).map(b => carteDuBadge(b.cle)).filter(Boolean).map(d => d.nom)))];
  const etat = p => (S.blesses.some(b => b.joueur === p) ? 'blessé' : assis.includes(p) ? 'au cachot' : '');
  const ligne = (lib, v) => `<tr><th>${lib}</th><td>${v}</td></tr>`;
  // Leur unité se lit dans le brouillard ; la tienne, en clair.
  const envoye = M.attente && M.attente.m[h] && M.attente.m[h].eux.unite, lu = (v, k, sorte = null) => (c === h || !h ? chiffre(v) : flou(M, v, `${g}${u}:${k}`, { sorte, rang: g === 'F' ? u : null, envoi: g === 'F' && !!envoye && envoye.trio === u }));
  const eux = c === h && g === 'F' && M.attente && M.attente.m[h].eux.unite ? M.attente.m[h].eux.unite : null;
  const face = eux ? `<div class="mc-lg"><h4>Face à ce qu'ils envoient : leur ${ORD[eux.trio]} trio et leur ${ORD[eux.paire]} paire</h4><table class="per face"><thead><tr><th></th><th>Ton ${nom}</th><th>Eux</th></tr></thead><tbody>
      <tr><th>Ton attaque contre leur défense</th><td>${chiffre(attaqueDe(js))}</td><td>${flou(M, (defenseDe(O.U.F[eux.trio]) + defenseDe(O.U.D[eux.paire])) / 2, `face:${eux.trio}:${eux.paire}`, { rang: eux.trio, envoi: true })}</td></tr>
      <tr><th>Ta défense contre leur attaque</th><td>${chiffre(defenseDe(js))}</td><td>${flou(M, attaqueDe(O.U.F[eux.trio]), `F${eux.trio}:att`, { sorte: 'attaque', rang: eux.trio, envoi: true })}</td></tr>
      <tr><th>Jambes</th><td>${motJambes(en)}</td><td>${motJambes(jambesDUnite(O, 'F', eux.trio))}</td></tr></tbody></table></div>` : '';
  return `<div class="feuille haute fiche" role="dialog" aria-label="La fiche du ${nom}"><div class="fh"><h3>${c === h ? 'Ton' : 'Leur'} ${nom} · ${esc(S.tag)}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <div class="fc"><p class="fi-e" style="--vif:${X.vif(c)}">Jambes ${barre(en, false)} <b>${motJambes(en)}</b></p>
    <div class="mc-lg"><table class="per"><tbody>${ligne('Attaque', lu(attaqueDe(js), 'att', 'attaque'))}${ligne('Défense', lu(defenseDe(js), 'def'))}${ligne('Tir', lu(moy(js, 'tir'), 'tir'))}${ligne('Jeu', lu(moy(js, 'jeu'), 'jeu'))}</tbody></table><p class="rien">Sur 20 : la moyenne des joueurs de l'unité, les chiffres que le moteur lit.${c !== h && M.brouillard ? ' Une fourchette : tu ne les as pas encore assez vus.' : ''}</p></div>
    <div class="mc-lg"><h4>Les joueurs</h4><ul>${js.map(p => joueurLigne(p, etat(p), c === h || !h ? null : { M, ...vuDe(M, c, p) })).join('') || '<li>Personne.</li>'}</ul></div>
    ${face}
    <div class="mc-lg"><h4>Les cartes qu'elle rend jouables</h4><p class="rien">${cartes.length ? esc(cartes.join(' · ')) : 'Aucune carte de badge : seulement les cartes de base.'}</p></div>
    <div class="mc-lg"><h4>Ce soir, jusqu'ici</h4><table class="per"><tbody>${ligne('Temps de glace à forces égales', `${Math.floor(glace)} min ${String(Math.round((glace % 1) * 60)).padStart(2, '0')} s`)}${ligne('Lancers pour · contre', `${lancers.filter(l => l.cote === c).length} · ${lancers.filter(l => l.cote !== c).length}`)}${ligne('Buts pour · contre', `${buts.filter(b => b.cote === c).length} · ${buts.filter(b => b.cote !== c).length}`)}</tbody></table></div></div></div>`;
}

/* Le banc vit dans le direct (#liveModal .live-etat), hors de la couche : il a son écouteur le temps du match. */
let banc = null, ecoute = null;
export function brancherLeBanc(surClic) {
  lacherLeBanc();
  banc = document.querySelector('#liveModal .live-etat');
  ecoute = surClic;
  if (banc) banc.addEventListener('click', ecoute);
  majBanc(0, true);
}
export function lacherLeBanc() { if (banc) banc.removeEventListener('click', ecoute); banc = null; }
export function majBanc(t, force = false) {
  const E = X && X.E, M = E && E.M; if (!M) return;
  let l = null; for (let i = M.lignes.length - 1; i >= 0; i--) { const x = M.lignes[i]; if (x.sorte === 'presence' && x.t <= t + 1e-9) { l = x; break; } }
  if (l === E.pres && !force) return;
  E.pres = l; E.tVu = t;
  if (banc) banc.innerHTML = bancHtml(M);
}

/*
 * LE VERDICT DE TA CARTE (JP, 17 déc. 2026 : les quatre idées, « dans l'ordre ») : au moment où elle se règle, son mot et son nom, pour que tu voies ce que ton
 * choix a donné sans lire le fil. Il se dit dans la ligne sous la glace, jamais sur elle (V36 ; JP, 18 déc. 2026 : *pas de texte par dessus le jeu*).
 * Seulement tes cartes : la tienne qui marque, qu'on arrête, qu'on bloque ou qui ne part pas, et celle qui a contré la leur. Une ligne d'effet (« il se jette
 * devant leurs lancers ») n'est pas un verdict. Rend { mot, ton, nom, texte } : `ton` est bon, moins ou rien.
 */
const CLE_DU_NOM = new Map(Object.entries(CARTES).map(([k, d]) => [d.nom, k]));
function verdictDe(l, h) {
  const mienne = l.cote === h, nom = mienne ? l.carte : l.contre ? l.par : null, cle = nom && CLE_DU_NOM.get(nom.replace(/ ★$/, ''));
  if (!cle) return null;
  const v = !mienne ? ['Contré', 'bon'] : l.but ? ['But', 'bon'] : l.contre ? ['Bloquée', 'moins'] : l.rendu || l.avorte ? ['Pas partie', ''] : l.cq ? ['Arrêt', 'moins'] : l.fort ? ['Gagnée', 'bon'] : l.rate ? ['Ratée', 'moins'] : null;
  return v && { mot: v[0], ton: v[1], nom: CARTES[cle].nom, texte: l.but ? 'Le jeu de ta carte a donné ce but.' : l.texte || '' };
}

/* Les entrées de cartes du fil : l'arrêt et ses deux cartes, puis ce que chaque carte a tenté, étouffé, rendu. */
export function lignesDeCartes(M) {
  const out = [], h = M.humain || 'A';
  M.lignes.forEach((l, i) => {
    if (l.sorte === 'paire') { const c = l.arret.cartes; out.push({ type: 'carte', instant: l.t, cote: null, cle: `l${i}`, pause: 900, html: `<b class="live-jeu-mot">🃏 ${esc(l.texte)}</b> Toi : <b>${esc(c[h].nom)}</b> · eux : <b>${esc(c[autre(h)].nom)}</b>. ${esc(l.arret.texte || '')}` }); }
    else if (l.carte) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 350, fort: !!l.but, verdict: verdictDe(l, h), html: `<b class="live-jeu-mot">🃏 ${esc(l.carte)}</b> ${l.but ? 'Le jeu de la carte a donné ce but.' : esc(l.texte)}` });
    else if (l.revient) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 0, html: `<b class="live-jeu-mot">↩ ${esc(CARTES[l.revient].nom)}</b> ${l.cote === h ? 'Elle a servi : elle revient sur ton paquet, tu la repiges au prochain arrêt.' : 'Elle a servi : elle revient sur leur paquet.'}` });
    else if (l.enferme) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 0, html: `<b class="live-jeu-mot">⛓ ENFERMÉ</b> ${esc(l.texte)}` });
  });
  return out;
}

/* Ce qui est ouvert par-dessus le direct ; `autre(f)` rend ce que l'écran ouvre de plus (les règles, la collection). */
export function feuilleHtml(M, plus = () => '') {
  const f = X.E.feuille;
  if (!f) return '';
  // À l'arrêt, pas de voile : la glace est la zone de jeu, et le banc reste à portée (JP, 15 déc. 2026 : *pas besoin de rendre le fond noir*).
  const fond = f.sorte === 'moment' ? '' : f.sorte === 'retour' ? '<div class="mc-voile fixe"></div>' : '<div class="mc-voile" data-a="fermer"></div>';
  return fond + (f.sorte === 'lignes' ? lignesHtml(M, f.cote) : f.sorte === 'brassage' ? brassageHtml(M) : f.sorte === 'main' ? mainHtml(M) : f.sorte === 'fiche' ? ficheHtml(M, f.cote, f.g, f.u) : f.sorte === 'retour' ? retourHtml(M) : f.sorte === 'moment' ? momentHtml(M) : plus(f));
}

/* Le choix fait et la feuille refermée, le direct reprend. */
export const relancer = () => { const E = X.E; clearTimeout(E.minuterie); if (E.reprendre && !E.feuille) { const r = E.reprendre; E.reprendre = null; r(); } };

/*
 * LES GESTES DU DOIGT SUR LA MAIN (JP, 15 déc. 2026 : *taper une fois la carte l'ouvre en grand* ; *si je la glisse pour la jouer, ça doit suivre mon doigt
 * et avoir une zone où c'est joué* ; *les cartes doivent être animées lors des mouvements*). Le toucher est le clic du bouton (`grand`) ; ici, le glissé :
 * la carte suit le doigt, la zone s'allume quand elle est dessus, lâchée là elle est posée (`choisir`), lâchée ailleurs elle revient. Une carte posée
 * ressort de la zone de la même façon. Au clavier et à la manette : la flèche du haut pose la carte, celle du bas la reprend, Échap referme la carte en grand.
 *
 * LES CARTES BOUGENT (`suivre`) : la feuille se redessine d'un bloc, alors chaque carte est suivie par sa clé d'un dessin à l'autre et glisse d'où elle était
 * à où elle est (la pose, la reprise, l'éventail qui se resserre) ; une carte pigée arrive du paquet, la main d'avant monte du bas, la carte en grand grandit
 * depuis sa place et y retourne, les deux cartes jouées partent de la zone et de leur bord. Rien sous prefers-reduced-motion.
 */
const SEUIL = 8, DOUX = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const boite = el => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; };
const posee = el => el.getAttribute('aria-pressed') === 'true';
/* Fait partir `el` de la boîte `de` vers sa place, quel que soit son pivot (l'éventail tourne autour d'un point sous la carte). */
function voler(el, de, duree, delai = 0) {
  const a = boite(el), k = de.w / a.w, s = k > 0.87 && k < 1.15 ? 1 : k, cs = getComputedStyle(el), [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
  const m = /^matrix\(/.test(cs.transform) ? cs.transform.match(/-?[\d.e-]+/g).map(Number) : [1, 0, 0, 1, 0, 0], vx = el.offsetWidth / 2 - ox, vy = el.offsetHeight / 2 - oy;
  const px = a.x - (m[0] * vx + m[2] * vy) - m[4], py = a.y - (m[1] * vx + m[3] * vy) - m[5], tx = de.x - px - s * (a.x - px), ty = de.y - py - s * (a.y - py);
  if (Math.hypot(tx, ty) < 2 && s === 1) return;
  el.animate([{ translate: `${tx}px ${ty}px`, scale: s, zIndex: 7 }, { translate: '0 0', scale: 1, zIndex: 7 }], { duration: duree, delay: delai, easing: DOUX, fill: 'backwards' });
}
export function brancherLaMain(racine, rendre) {
  let d = null, avale = false, vu = { sig: '', sorte: '', r: new Map(), grand: null, connues: new Set(), posees: [] };
  const lire = () => {
    const f = racine.querySelector('.feuille.moment'), cartes = f ? [...f.querySelectorAll('.cj-carte[data-v]:not(.cj-fantome)')] : [], g = f && f.querySelector('.cj-grand');
    const sorte = f ? 'moment' : racine.querySelector('.feuille.retour') ? 'retour' : '';
    return { f, cartes, g, sorte, sig: `${sorte}|${cartes.map(el => el.dataset.v + (posee(el) ? '+' : '')).join()}|${g ? g.dataset.v : ''}` };
  };
  const noter = (L, avant) => ({ sig: L.sig, sorte: L.sorte, r: new Map(L.cartes.map(el => [el.dataset.v, boite(el)])), grand: L.g ? { v: L.g.dataset.v, c: boite(L.g.querySelector('.cj-grand-face')) } : null,
    connues: L.f ? new Set(L.cartes.map(el => el.dataset.v)) : avant.connues, posees: L.cartes.filter(posee).map(el => boite(el)) });
  // La zone de jeu se pose sur la patinoire du direct, qui s'efface un peu dessous le temps de l'arrêt.
  const caler = () => {
    const z = racine.querySelector('.feuille.moment .cj-zone'), g = document.querySelector('#liveModal .live-glace'), c = g && g.querySelector('.gl-cadre');
    if (g) g.classList.toggle('arret', !!z);
    // Sur un écran court, la patinoire est trop petite pour porter la zone (les jetons de 44 px n'y tiennent pas) : la zone prend alors la largeur de l'écran.
    if (z && c) { const b = c.getBoundingClientRect(), court = b.height < 440 || b.width < 190, w = court ? Math.max(b.width, Math.min(420, window.innerWidth - 16)) : b.width, l = court ? Math.max(8, b.left + b.width / 2 - w / 2) : b.left;
      z.classList.toggle('court', court); Object.assign(z.style, { left: `${l}px`, top: `${b.top}px`, width: `${w}px`, height: `${b.height}px` }); }
  };
  // Le dos tient dans son carton : mesuré à chaque dessin, quand ses polices arrivent et quand l'écran change de largeur.
  const ajuster = () => ajusterLesDos(racine);
  window.addEventListener('resize', () => { caler(); ajuster(); });
  if (document.fonts) document.fonts.ready.then(ajuster);
  const suivre = () => {
    ajuster();
    caler();
    const L = lire(); if (L.sig === vu.sig) return;
    const avant = vu, haut = window.innerHeight;
    if (!calme() && L.sorte === 'moment') {
      const paquet = L.f.querySelector('[data-a="main"]'), dePaquet = paquet ? { ...boite(paquet), w: 26 } : null; let neuves = 0;
      L.cartes.forEach((el, i) => {
        const v = el.dataset.v, ici = boite(el);
        if (avant.grand && avant.grand.v === v && !L.g) voler(el, avant.grand.c, 280);
        else if (avant.sorte === 'moment' && avant.r.has(v)) voler(el, avant.r.get(v), 240);
        else if (avant.connues.has(v) || !dePaquet) voler(el, { ...ici, y: haut + ici.h }, 320, i * 45);
        else voler(el, dePaquet, 460, 200 + 130 * neuves++);
      });
      if (L.g && !(avant.grand && avant.grand.v === L.g.dataset.v) && avant.r.has(L.g.dataset.v)) voler(L.g.querySelector('.cj-grand-face'), avant.r.get(L.g.dataset.v), 300);
    }
    if (!calme() && L.sorte === 'retour' && avant.sorte === 'moment') {
      const [moi, eux] = racine.querySelectorAll('.feuille.retour .cj-duo');
      if (moi) { const ici = boite(moi); voler(moi, avant.posees[0] ? { ...avant.posees[0], w: ici.w * avant.posees[0].w / Math.max(1, ici.w) } : { ...ici, y: haut + ici.h }, 380); }
      if (eux) { const ici = boite(eux); voler(eux, { ...ici, y: -ici.h }, 380, 120); }
    }
    vu = noter(L, avant);
  };
  new MutationObserver(suivre).observe(racine, { childList: true, subtree: true });
  const relire = () => { const L = lire(); if (L.sorte !== 'moment') return; vu = noter(L, vu); if (d && d.fantome) vu.r.set(d.v, boite(d.fantome)); };
  const carteDe = e => (e.target.closest ? e.target.closest('.feuille.moment .cj-carte[data-v]:not(.cj-fantome)') : null);
  const zone = () => racine.querySelector('.feuille.moment .cj-zone');
  const dessus = e => { const z = zone(); if (!z) return false; const b = z.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom; };
  // La carte qu'on tient est un double posé par-dessus la feuille (la main défile de côté, elle couperait la carte qui en sort) ; la vraie attend, invisible.
  const prendre = () => {
    const c = boite(d.el), w = d.el.offsetWidth, h = d.el.offsetHeight, g = d.el.cloneNode(true);
    g.classList.add('cj-fantome'); g.removeAttribute('data-a'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true');
    Object.assign(g.style, { left: `${c.x - w / 2}px`, top: `${c.y - h / 2}px`, width: `${w}px` });
    d.el.style.opacity = '0'; d.el.closest('.feuille').append(g); d.fantome = g;
  };
  const rendreLaCarte = x => {
    const z = zone(), fin = () => { x.fantome.remove(); if (x.el.isConnected) x.el.style.opacity = ''; }; if (z) z.classList.remove('vise');
    if (calme() || !x.fantome.isConnected) fin(); else x.fantome.animate([{ translate: x.fantome.style.translate }, { translate: '0 0' }], { duration: 220, easing: DOUX }).finished.then(fin, fin);
    x.fantome.style.translate = '';
  };
  const lacher = () => { if (d && d.fantome) rendreLaCarte(d); d = null; };
  racine.addEventListener('pointerdown', e => { const b = carteDe(e); lacher(); avale = false; relire(); if (b && !racine.querySelector('.cj-grand')) d = { v: b.dataset.v, el: b, x: e.clientX, y: e.clientY, posee: posee(b), fantome: null }; });
  racine.addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    // De côté, le doigt fait glisser la rangée ; vers le haut, il prend la carte.
    if (!d.fantome) { if (Math.hypot(dx, dy) < SEUIL) return; if (e.pointerType !== 'mouse' && Math.abs(dx) > Math.abs(dy)) { d = null; return; } prendre(); try { d.el.setPointerCapture(e.pointerId); } catch { /* le pointeur est déjà parti */ } }
    d.fantome.style.translate = `${dx}px ${dy}px`;
    const z = zone(); if (z) z.classList.toggle('vise', dessus(e) !== d.posee);
  });
  racine.addEventListener('pointerup', e => {
    if (!d || !d.fantome) { d = null; return; }
    const x = d, change = dessus(e) !== x.posee; avale = true;
    if (!change) { d = null; rendreLaCarte(x); return; }
    relire(); d = null; GESTES_DE_L_ARRET.choisir(x.v); rendre(); if (x.fantome.isConnected) rendreLaCarte(x);
  });
  racine.addEventListener('pointercancel', lacher);
  // Le clic qui suit un glissé n'est pas un toucher.
  racine.addEventListener('click', e => { if (avale) { avale = false; e.stopPropagation(); e.preventDefault(); } }, true);
  racine.addEventListener('keydown', e => {
    const b = carteDe(e), f = X.E.feuille;
    if (e.key === 'Escape' && f && f.grand) { GESTES_DE_L_ARRET.petit(); rendre(); }
    else if (b && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && (e.key === 'ArrowDown') === posee(b)) { e.preventDefault(); relire(); GESTES_DE_L_ARRET.choisir(b.dataset.v); rendre(); }
  });
}

const allerDans = sel => {
  const r = document.querySelector('#cartesModal .cj-rangee'), g = r && r.querySelector(sel);
  if (g) { r.scrollTo({ left: g.offsetLeft - parseFloat(getComputedStyle(r).paddingLeft), behavior: calme() ? 'auto' : 'smooth' }); const c = g.querySelector('.cj-carte'); if (c) c.focus({ preventScroll: true }); }
  return true;
};
/* LES GESTES DE L'ARRÊT : `true` veut dire « déjà dessiné ». */
export const GESTES_DE_L_ARRET = {
  /* Mettre une option au jeu, ou l'en retirer : le budget pour les cartes de ta main, une seule option d'office, un seul choix par carte. */
  prendre(v) {
    const f = X.E.feuille, M = X.E.M; if (!f || f.sorte !== 'moment' || !M || !M.attente) return;
    const m = M.attente.m[M.humain], o = m.options.find(y => y.cle === v), pris = f.pris || []; if (!o) return;
    if (pris.includes(v)) { f.pris = pris.filter(k => k !== v); return; }
    const garde = pris.filter(k => { const y = m.options.find(z => z.cle === k); return y && (o.sorte === 'carte' ? y.carte !== o.carte : y.sorte === 'carte'); });
    if (o.sorte === 'carte' && garde.reduce((a, k) => a + (m.options.find(z => z.cle === k).prix || 0), 0) + o.prix > m.budget) return;
    f.pris = [...garde, v];
  },
  jouer() {
    const E = X.E, M = E.M; if (!M || !M.attente) return true;
    const n = M.arrets.length, f = E.feuille, v = f && f.pris && f.pris.length ? f.pris : 'coach';
    if (X.noter) X.noter({ carte: v });
    avancer(M, v);
    E.feuille = { sorte: 'retour', arret: M.arrets[n] };
    if (X.apres) X.apres();
    clearTimeout(E.minuterie); if (!calme()) E.minuterie = setTimeout(() => { if (X.E === E && E.feuille && E.feuille.sorte === 'retour') { E.feuille = null; X.rendre(); relancer(); } }, 3200);
    return undefined;
  },
  /* La carte glissée dans la zone y entre, glissée dehors elle en sort ; trop chère, l'arrêt dit pourquoi ; éteinte, elle s'ouvre en grand et dit pourquoi. */
  choisir(v) {
    const f = X.E.feuille, M = X.E.M; if (!f || f.sorte !== 'moment' || !M || !M.attente) return;
    const g = cartesDeLArret(M).find(y => y.cle === v), avant = (f.pris || []).join();
    f.refus = null;
    if (!g) { f.grand = v; return; }
    const o = g.options.find(y => (f.pris || []).includes(y.cle)) || g.options[0]; GESTES_DE_L_ARRET.prendre(o.cle);
    if ((f.pris || []).join() === avant) f.refus = `Budget dépensé : ${o.nom} coûte ${pluriel(o.prix, 'point')}.`;
  },
  /* Envoyer ce trio ou cette paire à la mise en jeu : gardé à mesure comme un brassage ; une carte posée que l'unité neuve ne porte plus sort de la zone. */
  sauter(v) {
    const E = X.E, M = E.M, f = E.feuille, [g, n] = v.split(':'), u = Number(n); if (!f || f.sorte !== 'moment' || !M || !M.attente || M.mineure) return;
    const toi = M.attente.m[M.humain].toi; if ((g === 'F' ? toi.trio : toi.paire) === u) return;
    if (X.noter) X.noter({ sauter: [g, u] });
    sauterAuMatch(M, g, u);
    const options = M.attente.m[M.humain].options; f.pris = (f.pris || []).filter(k => options.some(y => y.cle === k)); f.refus = null;
  },
  /* La rangée glisse au bout (« Pas à cet arrêt ») ou revient au début : rien ne se redessine, le focus suit. */
  versPas() { return allerDans('.cj-groupe.pas'); },
  debut() { return allerDans('.cj-groupe'); },
  plus() { const f = X.E.feuille; if (f && f.sorte === 'moment') f.plus = !f.plus; },
  grand(v) { const f = X.E.feuille; if (f && f.sorte === 'moment') f.grand = v; },
  petit() { const f = X.E.feuille; if (f) f.grand = null; },
  continuer() { X.E.feuille = null; X.rendre(); relancer(); return true; },
  main() { const E = X.E; E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'main' }; },
  brassage() { const E = X.E; E.retour = E.feuille ? E.feuille.sorte : null; E.retourArret = E.feuille && E.feuille.arret; E.feuille = { sorte: 'brassage', pris: null, dit: '' }; },
  echange(v) {
    const E = X.E, f = E.feuille, M = E.M, S = M[M.humain];
    if (f.pris == null) { f.pris = v; return; }
    if (f.pris === v) { f.pris = null; return; }
    const raison = brassageLegal(M, M.humain, S.L[f.pris], S.L[v]);
    if (!raison && X.noter) X.noter({ brasser: [f.pris, v] });
    const l = raison ? null : brasserAuMatch(M, f.pris, v);
    f.dit = l ? `${l.texte}.` : raison; f.pris = null;
  },
  lignes(v) { const E = X.E; E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'lignes', cote: v }; E.bulle = ''; },
  fiche(v) { const E = X.E, [c, g, u] = v.split(':'); if (!E.feuille || !['fiche', 'lignes'].includes(E.feuille.sorte)) E.retour = E.feuille ? E.feuille.sorte : null; E.feuille = { sorte: 'fiche', cote: c, g, u: Number(u) }; },
  badge(v) {
    const [cle, palier] = v.split(':'), carte = carteDuBadge(cle), p = Number(palier);
    X.E.bulle = `${nomDuBadge(cle)} ${PALIERS[p]}${carte ? (p >= 3 ? ` : il joue « ${carte.nom} » en version forte, quand tu l'as en main.` : ` : il joue « ${carte.nom} » quand tu l'as en main ; Or ou Platine, il la jouerait forte.`) : ' : le badge d\'un gardien ; Or ou Platine, il donne « Le vol ».'}`;
    for (const b of document.querySelectorAll('.bulle')) { b.textContent = X.E.bulle; b.classList.add('dit'); }
    return true;
  },
  fermer() {
    const E = X.E, f = E.feuille; if (f && (f.sorte === 'moment' || f.sorte === 'retour')) return true;
    const r = E.retour; E.retour = null;
    E.feuille = r === 'retour' ? { sorte: 'retour', arret: E.retourArret } : (r === true || r === 'moment') && E.M && E.M.attente ? { sorte: 'moment' } : null;
    if (!E.feuille && E.M && !E.M.fini) relancer();
    return undefined;
  },
};
