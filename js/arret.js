/*
 * L'ARRÊT DU MATCH À CARTES, À L'ÉCRAN (V35, docs/refonte-v35-beta.md § 3.6 ; V36, docs/refonte-v36-main-lisible.md) : la feuille
 * d'arrêt sous la glace (qui saute, la rangée des dos, le bas) et ce que la glace en dit (la situation, l'aperçu, la ligne), ton
 * paquet, tes unités et les leurs, la fiche d'une unité, le brassage, le banc dans le direct, et les gestes qui y répondent. Une seule maison pour deux écrans : le mode d'essai (js/match-cartes.js) et
 * la run bêta (js/run-jeu.js). Ni l'un ni l'autre ne garde de copie de ces gabarits.
 *
 * Le côté joué est `M.humain` (A ou B). L'écran qui s'en sert se branche (`brancherLArret`) avec :
 *   esc, mug        les outils du jeu ;
 *   court(c), vif(c) le nom court et la couleur d'un club ;
 *   E               l'état de la couche : `M`, `feuille` (ce qui est ouvert par-dessus), `bulle`, `pres`, `tVu`,
 *                   `retour`, `reprendre`, `glace` (celle du direct, que l'arrêt allume sans rien y écrire) ;
 *   rendre()        redessiner la couche ; noter(geste) (la run seulement) : garder un geste à mesure ;
 *   apres()         (facultatif) ce qui suit une carte jouée, avant le dessin (la run : le sifflet).
 */
import { badgesDe } from './sim.js';
import { cote20 } from './niveaux.js';
import { estD } from './util.js';
import { avancer, brasserAuMatch, sauterAuMatch, nomCourt, jambesDe, jambesDUnite, enduranceDe, identiteDe, nomUnite, brassageLegal, attaqueDe, defenseDe, carteDuBadge, nomDuBadge,
  axeDe, auCachot, fourchette, brouillardDit, apercuDeCarte, usageDe, prixDe, CARTES, FAMILLE, REGLE, PHASES, pigeDe } from './combat.js';
import { faceDeJeu, dosLisible, ajusterLesDos, USAGES } from './carte-jeu.js';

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
/*
 * LE CARTON DE FIN (la revue jouée, 21 déc. 2026 : le match fini, le direct ne disait ni le gain ni quelle carte avait marqué).
 * `A` : ce que `conclure` a gardé du soir (`R.apres`) ; `M` : le match à cartes ; `serie` : la série après ce match, s'il en est un.
 * Le pointage, ce que le soir rapporte (points et jetons, ou la série), et chacune de tes cartes qui a marqué, avec son marqueur.
 */
const echap = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function cartonDeFin(A, M, serie = null) {
  if (!A || !M) return '';
  const h = M.humain || 'A', parCarte = new Map();
  for (const b of M.journal.buts) if (b.cote === h && b.carte && !b.fusillade) parCarte.set(b.carte, [...(parCarte.get(b.carte) || []), b.marqueur]);
  const cartes = [...parCarte].map(([cle, qui]) => `${(CARTES[cle] || {}).nom || cle} (${qui.map(p => (p ? nomCourt(p) : '?')).join(', ')})`);
  const j = (A.jetons || 0) + (A.prime || 0);
  const gain = serie ? `La série : ${serie.w}-${serie.l}` : [A.pts ? `+${pluriel(A.pts, 'point')}` : null, j ? `${j > 0 ? '+' : '−'}${Math.abs(j)} jetons` : null].filter(Boolean).join(' · ') || 'Rien au classement';
  return `<div class="live-carton ${A.gagne ? 'gagne' : 'perdu'}" role="status"><b>${A.gagne ? 'Victoire' : 'Défaite'} ${A.gf}-${A.ga}${A.ot ? ' en prolongation' : ''}</b><span>${echap(gain)}</span>`
    + `<span>${cartes.length ? `Tes cartes qui ont marqué : ${echap(cartes.join(' · '))}` : 'Aucune de tes cartes n\'a marqué ce soir'}</span></div>`;
}
/* Une chance de but, dite comme on la sent : « 1 sur 6 » (la revue jouée, 21 déc. 2026 ; sans « environ », pour tenir sur deux lignes au dos, `check_dos`). */
export const surN = p => (p >= 0.45 ? '1 sur 2' : p < 0.02 ? 'presque jamais' : `1 sur ${Math.round(1 / p)}`);
/* La ligne d'effet : les chiffres de l'option ; sans chiffre (« Pousser », « Le polissage »), ses mots courts (`bref`). Jamais rien. */
function ligneDEffet(o) {
  const e = (o.effets || []).filter(x => Math.round(Math.abs(x.k - 1) * 100) > 0);
  // Sans chance de but lue ni danger, la part se dit seule (« une chance » ne disait rien, et ne tenait pas au dos à 128 px).
  const l = o.part ? [`part ${pct(o.part)}`, ...(o.but ? [`but ${surN(o.but)}`] : o.danger >= 2 ? ['très dangereuse'] : o.danger >= 1.5 ? ['dangereuse'] : [])]
    : e.length ? e.map((x, i) => tirs(x, i > 0)) : o.bulle ? [o.sauve ? `Le 1er but, sorti ${fois(o.sauve)}` : 'Le 1er but, sorti'] : o.annule ? [`Annulé ${fois(o.annule)}`] : o.jambes ? [`+${o.jambes} de jambes`] : o.mineure ? ['Une mineure à eux'] : o.gagnee ? [`Gagnée : ${tirs(o.gagnee).toLowerCase()}`] : o.bref ? [o.bref] : [];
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
  // Ses moments, écrits sur la carte (`quand`, V36 tranche 4 : la situation en clair, sans sa condition, qui a sa boîte) ; sa forme courte, quand le carton
  // est plein, les noms des moments qui tiennent en deux lignes et le compte des autres (la maquette : « Se joue : Le désavantage, La prolongation +4 »).
  const moments = x.raison && /^se joue à : /.test(x.raison) && def ? def.quand.split(' — ')[0] : null, liste = moments ? x.raison.replace(/^se joue à : /, '').split(', ') : [];
  const lus = liste.reduce((a, g) => (!a.length || `${a.join(', ')}, ${g}`.length <= 26 ? [...a, g] : a), []), enListe = lus.length ? `Se joue : ${lus.join(', ')}${liste.length > lus.length ? ` +${liste.length - lus.length}` : ''}` : null;
  // Chaque boîte a sa forme courte, que le dos prend quand son carton est plein (`ajusterLesDos`) ; la phrase entière reste dans la carte en grand.
  // Une carte de badge dont le porteur n'est pas dans l'unité qui saute dit qui la porte chez toi et quoi envoyer (tranche 4 : « Stone la porte : envoie ton 2e trio »).
  const boite = x.raison ? { ton: 'non', texte: moments ? `Se joue : ${moments[0].toLowerCase()}${moments.slice(1)}` : cap(x.raison), court: x.porteur ? `${nomCourt(x.porteur)} la porte` : enListe || 'Pas à cet arrêt' } : !o ? null
    : o.condition ? { ton: o.condition.ok ? 'oui' : 'non', texte: `${o.condition.ok ? '✓' : '✗'} ${cap(o.condition.dit)}`, court: o.condition.ok ? `✓ ${(def && def.siCourt) || 'Condition remplie'}` : '✗ Pas remplie' }
    : o.phase && o.phase.k !== 1 ? { ton: o.phase.k > 1 ? 'oui' : 'non', texte: `${o.phase.k > 1 ? 'Dans sa phase' : 'À contre-pied'} : ${ecartPhase(o.phase.k)}` }
    : o.metier ? { ton: 'oui', texte: `★ ${nomCourt(o.metier.joueur)}, ${nomDuBadge(o.metier.badge)}`, court: `★ ${nomCourt(o.metier.joueur)}` } : charges ? { ton: '', texte: `Il te reste ${pluriel(charges, 'charge')}` } : null;
  // Le tableau a deux rangées au plus (vise, puis coûte ou durée) : une durée qui ne trouve pas sa rangée finit la ligne d'effet.
  const fx0 = o ? ligneDEffet(o) : '', coute = o ? enJambes(o) : null, duree0 = (o ? minutes(o) : null) || (def && def.duree && !['—', '-'].includes(def.duree) ? def.duree : null), deux = !!(o && o.vise) && !!coute && !!duree0 && !!fx0;
  const nom = def ? (o && o.forte && !x.raison ? `${def.nom} ★` : def.nom) : o.nom, fx = deux ? `${fx0} · ${duree0}` : fx0, duree = deux ? null : duree0, vise = o && o.vise ? o.vise.nom : null;
  return { fam, prix: def ? (x.g ? o.prix : prixDe(cle)) : 0, nom, fx, vise, coute, duree, boite, niveau: def ? def.niveau || 1 : 0, morte: !!x.raison,
    usage: charges ? pluriel(charges, 'charge') : { paquet: 'pigée', unefois: 'une fois', maudite: 'maudite', base: 'toujours là' }[usage] };
}
/* LA CARTE EN GRAND (le toucher long ; à la souris le clic droit, au clavier la flèche du haut). JP, 15 déc. 2026 : *la carte a le texte, c'est juste la carte, juste
   le texte* : rien autour, ses mots sont imprimés sur elle (le dos du carton, `texteHtml`) — sa phrase, sa condition, sa phase —, et pourquoi elle ne se joue pas si elle
   est éteinte. Elle a deux côtés et se manipule (JP : *la carte a deux côtés, se manipule* ; *au-dessus de l'interface et un x léger pour revenir derrière*) : elle s'ouvre
   du côté de ses mots, la toucher la retourne et elle penche sous le doigt (`brancherInclinaison`, js/cartes.js) ; le ✕ léger, le fond ou Échap la referment. C'est là,
   pendant l'arrêt, que son illustration se voit. */
function grandHtml(M, x) {
  if (!x) return '';
  const o = x.g ? x.g.options[0] : null, def = x.c ? CARTES[x.c.cle] : null;
  const cond = y => (y.condition ? `<p class="fj-cond ${y.condition.ok ? 'oui' : 'non'}">${y.condition.ok ? 'Condition remplie' : 'Condition pas remplie'} : ${esc(y.condition.dit)}</p>` : '')
    + (y.phase && y.phase.k !== 1 ? `<p class="fj-cond ${y.phase.k > 1 ? 'oui' : 'non'}">${y.phase.k > 1 ? 'Dans sa phase' : `À contre-pied (sa phase : ${PHASES[y.phase.sienne]})`} · ${ecartPhase(y.phase.k)} de chance et de durée</p>` : '');
  const texteHtml = o ? `<p class="fj-tx">${esc(cap(o.texte))}</p>${cond(o)}` : `<p class="fj-tx">${esc(def.texte)}</p><p class="fj-cond non">Pas à cet arrêt : ${esc(x.raison || 'elle reste dans ta main')}.</p>`;
  const face = o && !o.carte ? { ...(o.sorte === 'adjoint' ? { cle: o.cle, sorte: 'adjoint', charges: M[M.humain].ceinture[o.cle] } : { cle: o.cle, sorte: 'base', nom: o.nom, ico: o.ico }), texteHtml } : { cle: (o ? o.carte : x.c).cle, sorte: 'carte', forte: !!o && o.forte, texteHtml };
  return `<div class="cj-grand" data-v="${esc(x.cle)}" role="dialog" aria-label="${esc(def ? def.nom : o.nom)}, en grand"><button type="button" class="cj-grand-fond" data-a="petit" aria-label="Revenir à l'arrêt"></button>
    <div class="cj-grand-face">${faceDeJeu(face).replace('class="tc-face" aria-pressed="false"', 'class="tc-face au-verso" aria-pressed="true"')}</div><button type="button" class="cj-grand-x" data-a="petit" aria-label="Fermer la carte">✕</button></div>`;
}
/*
 * LES CARTES DE L'ARRÊT, EN TROIS GROUPES (V36 ; JP, 14 déc. 2026 : *cartes seulement dans le bas* ; 18 déc. : *la rangée de A, le verso de C*) : ta main (ce que tu as
 * pigé et qui se joue ici), le d'office gratuit (le coach décide sans carte : « Mise en jeu » suffit), puis, au bout, « Pas à cet arrêt », éteintes, leur raison dans la
 * boîte. Pourquoi au bout : la raison se lit sans toucher, et elles ne prennent jamais la place d'une carte jouable. Un doublon se joue comme sa jumelle ; une fois la
 * jumelle choisie, il attend au bout.
 */
function lesCartes(M) {
  const h = M.humain, m = M.attente.m[h], pris = X.E.feuille.pris || [], groupes = cartesDeLArret(M), auJeu = g => g.options.some(y => pris.includes(y.cle));
  const raison = c => (m.main.find(y => y.carte === c) || {}).raison;
  const cartes = [...M[h].main.map(c => { const g = groupes.find(y => y.cle === `c:${c.id}`) || groupes.find(y => y.options[0].carte && y.options[0].carte.cle === c.cle);
      // Une carte qui n'est pas à son moment porte sa page à tourner (`t`, V36 tranche 4) : la toucher la choisit pour la tourner.
      return g && g.options[0].carte !== c && auJeu(g) ? { g: null, c, cle: `c:${c.id}`, raison: 'sa jumelle est déjà choisie' } : g ? { g, c, cle: g.cle } : { g: null, c, cle: `c:${c.id}`, raison: raison(c) || 'pas à cet arrêt', porteur: (m.main.find(y => y.carte === c) || {}).porteur || null, t: groupes.find(y => y.options[0].sorte === 'geste' && y.options[0].carteId === c.id) || null }; }),
    ...groupes.filter(g => !g.options[0].carte && !['coach', 'geste'].includes(g.options[0].sorte)).map(g => ({ g, cle: g.cle, office: true }))];
  return { cartes, auJeu, choisies: cartes.filter(x => (x.g && auJeu(x.g)) || (x.t && auJeu(x.t))), jouables: cartes.filter(x => x.g && !x.office), office: cartes.filter(x => x.office), pas: cartes.filter(x => !x.g) };
}
/*
 * L'ARRÊT (V36, docs/refonte-v36-main-lisible.md ; la maquette AC, docs/maquettes/v36-main-ac.html ; JP, 18 déc. 2026 : *le UI pour les cartes, c'est épouvantable
 * comme joueur* ; *pas de texte par dessus le jeu*). La feuille, sous la glace : qui saute (une rangée de jetons), la rangée des dos, le bas — « Paquet », les points
 * du budget (celui que la carte choisie réserve, rayé) et le bouton qui finit l'arrêt : « Mise en jeu » sans carte, « Jouer · mise en jeu » avec. La glace, elle, dit
 * l'arrêt sans rien écrire dessus (`glaceDeLArret`). UN TOUCHER CHOISIT, UN SECOND JOUE (`toucher`) : lire puis jouer une carte tient en deux touchers.
 */
function momentHtml(M) {
  const h = M.humain, m = M.attente.m[h], f = X.E.feuille, S = M[h], { cartes, auJeu, choisies, jouables, office, pas } = lesCartes(M);
  const choix = x => (x.g || x.t).options[0], reserve = choisies.reduce((a, x) => a + (choix(x).sorte === 'carte' ? choix(x).prix : 0), 0), reste = m.budget - reserve;
  const bouton = x => { const d = dosDe(M, x), mise = (!!x.g && auJeu(x.g)) || (!!x.t && auJeu(x.t)), tourne = !x.g && mise;
    const dit = x.raison ? `${d.nom} · pas à cet arrêt : ${x.raison}${x.t ? (tourne ? ' · touche encore pour tourner la page' : ' · touche pour tourner la page') : ''}` : `${d.nom} · ${d.prix ? pluriel(d.prix, 'point') : 'gratuite'}${d.fx ? ` · ${d.fx}` : ''}${d.vise ? ` · vise ${d.vise}` : ''}${mise ? ' · touche encore pour la jouer, ailleurs pour la reposer' : ''}`;
    return `<button type="button" class="cj-carte${mise ? ' choisie' : ''}${mise && f.dernier === x.cle ? ' vient' : ''}" data-a="toucher" data-v="${esc(x.cle)}" aria-pressed="${mise}" aria-label="${esc(dit)}">${dosLisible({ ...d, morte: d.morte && !tourne, jouer: tourne ? 'Touche : tourner la page' : mise })}</button>`; };
  const groupe = (sorte, titre, liste, tete = '') => (liste.length ? `<div class="cj-groupe ${sorte}"><p class="cj-gtete">${titre} <span>(${liste.length})</span>${tete}</p><div class="cj-rang">${liste.map(bouton).join('')}</div></div>` : '');
  const nj = jouables.length + office.length;
  const rangee = `<div class="cj-rangee" role="group" aria-label="Ta main">${groupe('main', 'Ta main', jouables, pas.length ? `<button type="button" class="cj-vers-pas" data-a="versPas">Pas à cet arrêt <b>${pas.length}</b> ›</button>` : '')}${groupe('office', 'D\'office · gratuit', office)}`
    + `${pas.length && nj ? `<button type="button" class="cj-retour" data-a="debut" aria-label="Revenir au début de la main : ${pluriel(nj, 'jouable')}"><span aria-hidden="true">‹</span>${pluriel(nj, 'jouable')}</button>` : ''}${groupe('pas', 'Pas à cet arrêt', pas)}</div>`;
  // QUI SAUTE (JP, 15 déc. 2026 : *tu choisis qui saute*) : une rangée sous la ligne de la glace, tes quatre trios puis tes trois paires, chacun son rang et ses jambes ;
  // celui qui prend la mise en jeu est plein, en toucher un autre l'envoie, et tes cartes se refont sur lui. Pendant une punition, les unités spéciales jouent : rien à choisir.
  const famille = p => esc(nomCourt(p));
  const jeton = (g, u, k) => { const js = S.U[g][u]; if (!js.length) return ''; const j = Math.round(jambesDUnite(S, g, u));
    return `<button type="button" class="cj-u${u === k ? ' choisi' : ''}" data-a="sauter" data-v="${g}:${u}" aria-pressed="${u === k}" aria-label="${esc(nomUnite(g, u))}, ${j} de jambes : ${js.map(famille).join(', ')}" style="--j:${Math.max(0, Math.min(100, j))}%">${g === 'F' ? 'T' : 'P'}${u + 1}<i></i></button>`; };
  const saute = m.mineure ? '' : `<div class="cj-unites" role="group" aria-label="Qui saute sur la glace : trio et paire">${S.U.F.map((_, u) => jeton('F', u, m.toi.trio)).join('')}<span class="cj-sep" aria-hidden="true"></span>${S.U.D.map((_, u) => jeton('D', u, m.toi.paire)).join('')}</div>`;
  const change = !m.mineure && (m.toi.trio !== m.coach.trio || m.toi.paire !== m.coach.paire);
  const pts = `<span class="cj-budget" role="img" aria-label="Budget : ${pluriel(m.budget, 'point')}${reserve ? `, ${reserve} réservé${reserve > 1 ? 's' : ''}` : ''}">${Array.from({ length: m.budget }, (_, i) => `<i class="${i < reste ? 'plein' : 'reserve'}"></i>`).join('')}</span>`;
  const noms = choisies.map(x => (x.g ? choix(x).nom.replace(/ ★$/, '') : `Tourner ${CARTES[x.c.cle].nom}`)).join(' + ');
  // Le budget monté dans la run (RUN.BUDGET_DU_QUART) se dit au premier arrêt du match ; ses points, eux, sont là à chaque arrêt.
  const monte = !M.arrets.length && (S.budget ?? REGLE.BUDGET) > REGLE.BUDGET ? `ton budget : ${pluriel(S.budget, 'point')}, ${pigeDe(S)} pigées · ` : '';
  // Aux trois premiers matchs de la run (`X.premiers`, la revue jouée, 21 déc. 2026 : un nouveau lançait des points sans le savoir), un point
  // qui reste et une carte de ta main qu'il paie se disent sur le bouton.
  const oubli = X.premiers && reste > 0 && jouables.some(x => !choisies.includes(x) && (choix(x).prix || 0) <= reste) ? `Il te reste ${pluriel(reste, 'point')} · jouer quand même` : null;
  const sous = oubli || (choisies.length ? `${noms} · ${reserve ? pluriel(reserve, 'point') : 'gratuite'} · il en reste ${reste} · touche ailleurs pour la reposer` : monte + (!nj ? 'le coach décide' : change ? 'sans carte : ton trio saute, le coach décide' : 'sans carte : le coach décide'));
  // Sur un écran court (sous 700 px de haut), qui saute se plie en un bouton du bas, « Saute T1 · P1 » ; le toucher déplie la rangée des jetons.
  const pli = m.mineure ? '' : `<button type="button" class="cj-lien cj-pli" data-a="plier" aria-expanded="${!!f.saute}" aria-label="Qui saute : ${esc(nomUnite('F', m.toi.trio))}, ${esc(nomUnite('D', m.toi.paire))}">Saute <b>T${m.toi.trio + 1} · P${m.toi.paire + 1}</b></button>`;
  const bas = `<div class="cj-bas"><button type="button" class="cj-lien" data-a="main">Paquet <b>${S.pioche.length}</b></button>${pli}${pts}<button type="button" class="btn ${choisies.length ? 'gold' : 'go'} cj-mej" data-a="jouer">${choisies.length ? 'Jouer · mise en jeu' : 'Mise en jeu'}<small>${esc(sous)}</small></button></div>`;
  return `<div class="feuille moment${f.saute ? ' saute-ouvert' : ''}" role="dialog" aria-label="${esc(m.nom)} · ${esc(m.situation)}">${colonneHtml(M)}${saute}${rangee}
    ${m.brassage ? `<button type="button" class="btn brasser" data-a="brassage">Brasser tes trios d'abord · ${pluriel(S.echanges, 'échange')}</button>` : ''}${bas}${grandHtml(M, cartes.find(x => x.cle === f.grand))}</div>`;
}
/*
 * LA GLACE À L'ARRÊT, SANS RIEN ÉCRIRE DESSUS (V36 ; JP, 18 déc. 2026 : *pas de texte par dessus le jeu*) : la situation en une ligne au-dessus (`situer` : le nom de
 * l'arrêt, ce qui vient d'arriver, où se joue la mise en jeu) ; la carte choisie allume son joueur, son trio, leur gardien, et sa flèche (`apercu`) ; dessous, la ligne
 * de la glace (`dire`) : au repos ce qu'on sait d'eux, une carte choisie son aperçu chiffré (« Audette · 80 % · très dangereuse / Tir 16 contre Roy 15 à 19 ·
 * 1er trio : jambes 81 → 73 »), une carte éteinte touchée pourquoi elle ne part pas.
 */
/* Une lecture à deux : un duel (« Tir 16 contre Roy 15 »), ou un avant-après (« jambes 73 → 81 »). */
export const duelDeLaLecture = L => (L.length !== 2 ? '' : String(L[1][0]) === 'après' ? `${String(L[0][0]).split(' · ').pop()} ${lu(L[0])} → ${lu(L[1])}` : `${String(L[0][0]).split(' · ').pop()} ${lu(L[0])} contre ${String(L[1][0]).split(' · ')[0]} ${lu(L[1])}`);
const lu = l => (l[2] ? `${l[2][0]} à ${l[2][1]}` : l[1] == null ? '–' : typeof l[1] === 'number' ? fr(l[1]) : l[1]);
function apercuChiffre(M, o) {
  const S = M[M.humain], L = o.lecture || [], j = (o.cout || '').match(/^−(\d+) de jambes/);
  const duel = duelDeLaLecture(L);
  const jambes = j && o.unite ? (b => `<span class="moins">${esc(nomUnite(o.unite.g, o.unite.u))} : jambes ${b} → ${Math.max(0, b - Number(j[1]))}</span>`)(Math.round(jambesDUnite(S, o.unite.g, o.unite.u))) : '';
  const fx = ligneDEffet(o);
  return { fort: `${o.vise && o.vise.sorte === 'joueur' ? `<span class="vise">${esc(o.vise.nom)}</span> · ` : ''}${esc(fx || o.nom.replace(/ ★$/, ''))}`, detail: [esc(duel), jambes].filter(Boolean).join(' · ') };
}
/* Le trio qu'ils envoient, quand tu le vois (chez toi, le dernier changement est à toi), en fourchette. */
function enFaceDe(M) {
  const m = M.attente.m[M.humain], O = M[autre(M.humain)], u = m.eux.unite;
  return u && !m.mineure ? `Leur ${ORD[u.trio]} trio · Att. ${flou(M, attaqueDe(O.U.F[u.trio]), `F${u.trio}:att`, { sorte: 'attaque', rang: u.trio, envoi: true })} · Déf. ${flou(M, defenseDe(O.U.F[u.trio]), `F${u.trio}:def`, { rang: u.trio, envoi: true })}` : '';
}
/*
 * LA COLONNE DU GRAND ÉCRAN (V36, dès 1000 px ; la maquette AC) : à gauche de la glace, ce que « Détail » disait — l'arrêt, eux, ton paquet, et les liens vers les
 * unités —, et une carte choisie, cette carte en entier : sa phrase, sa condition, sa phase, son usage. Au téléphone elle n'est pas montrée : la glace et sa ligne
 * en disent l'essentiel, la carte en grand le reste.
 */
function colonneHtml(M) {
  const h = M.humain, o = autre(h), m = M.attente.m[h], S = M[h], f = X.E.feuille, I = m.eux.intention, joue = I ? null : m.eux.joue, { choisies } = lesCartes(M);
  const x = choisies.find(y => y.cle === f.dernier) || choisies[choisies.length - 1], y = x && (x.g || x.t).options.find(z => (f.pris || []).includes(z.cle));
  if (y) {
    const usage = y.carte ? USAGES[usageDe(y.carte.cle)] : y.sorte === 'adjoint' ? USAGES.adjoint : USAGES.base;
    const si = [y.condition && ['Si', `${y.condition.ok ? 'remplie' : 'pas remplie'} : ${y.condition.dit}`, y.condition.ok ? 'bon' : 'moins'],
      y.phase && y.phase.k !== 1 && ['Phase', `${y.phase.k > 1 ? 'dans sa phase' : `à contre-pied (sa phase : ${PHASES[y.phase.sienne]})`} · ${ecartPhase(y.phase.k)}`, y.phase.k > 1 ? 'bon' : 'moins'], ['Usage', usage, '']].filter(Boolean);
    return `<aside class="cj-colonne" aria-label="La carte choisie"><p class="cj-k">La carte choisie</p><h2>${esc(y.nom.replace(/ ★$/, ''))}</h2><p class="cj-tx">${esc(cap(y.texte))}</p>`
      + `<ul class="cj-si">${si.map(([k, v, ton]) => `<li><span>${k}</span><b${ton ? ` class="${ton}"` : ''}>${esc(v)}</b></li>`).join('')}</ul></aside>`;
  }
  const deja = Object.entries(m.eux.defausse || {}).map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', '), voile = brouillardDit(M);
  const eux = [I ? `Ils annoncent ${I.nom} : ${I.texte}` : joue ? `Chez toi, tu choisis en dernier : ${joue.length ? `ils jouent ${joue.map(z => z.nom).join(' et ')}` : 'ils laissent leur coach faire'}.` : 'Sur la route, tu choisis en premier : ils lisent si tu attaques, fermes ou frappes.',
    enFaceDe(M) && `${enFaceDe(M)}.`, `${pluriel(m.eux.paquet, 'carte')} à leur paquet${deja ? ` ; déjà jouée${Object.keys(m.eux.defausse).length > 1 ? 's' : ''} : ${deja}` : ''}.`, voile].filter(Boolean);
  return `<aside class="cj-colonne" aria-label="L'arrêt, eux, ton paquet"><p class="cj-k">L'arrêt</p><h2>${esc(m.nom)}</h2><p class="cj-tx">${esc(cap(m.situation))}.${m.phase ? ` On joue ${PHASES[m.phase]} : une carte de cette phase y vaut ${ecartPhase(REGLE.PHASE_FORTE)} de chance et de durée.` : ''}</p>`
    + `<p class="cj-k">Eux</p><p class="cj-tx">${eux.map(esc).join(' ')}</p>`
    + `<p class="cj-k">Ton paquet</p><p class="cj-tx">${S.pioche.length} au paquet, ${S.defausse.length} à la défausse, ${pluriel(S.main.length, 'carte')} en main.</p>`
    + `<p class="cj-renvois"><button type="button" class="cj-lien" data-a="lignes" data-v="${h}">Tes unités ›</button><button type="button" class="cj-lien" data-a="lignes" data-v="${o}">Leurs unités ›</button></p></aside>`;
}
function glaceDeLArret(M) {
  const G = X.E.glace, f = X.E.feuille; if (!G) return;
  const h = M.humain, m = M.attente.m[h], O = M[autre(h)], I = m.eux.intention, { choisies, jouables, office } = lesCartes(M);
  // En une ligne : ce qui vient d'arriver (le premier fait de la situation ; l'heure et le pointage sont au tableau), et où se joue la mise en jeu.
  G.situer(`<b>${esc(m.nom)}</b>${esc(cap([m.situation.split(' · ')[2], ...(m.phase ? [`on joue ${PHASES[m.phase]}`] : [])].filter(Boolean).join(' · ')))}`);
  const x = choisies.find(y => y.cle === f.dernier) || choisies[choisies.length - 1], y = x && (x.g || x.t).options.find(z => (f.pris || []).includes(z.cle));
  if (y) {
    const tireur = y.cible || y.porteur, club = y.vise && y.vise.sorte === 'club';
    G.apercu({ cote: h, vise: tireur && !club ? [tireur] : [], club, trio: y.unite ? M[h].U[y.unite.g][y.unite.u] || [] : [], contre: y.part ? [O.G] : [], fleche: !!y.part && !!tireur });
  } else G.apercu(null);
  if (f.refus) return G.dire(esc(f.refus.fort), esc(f.refus.detail), 0);
  if (y) { const a = apercuChiffre(M, y); return G.dire(a.fort, `${f.remplace ? `Elle remplace ${esc(f.remplace)} · ` : ''}${a.detail}`, 0); }
  const pages = lesCartes(M).pas.filter(z => z.t).length;
  if (!jouables.length && !office.length) return G.dire('Rien de ta main ne se joue ici', pages ? 'Touche une carte de « Pas à cet arrêt » pour tourner la page, ou la mise en jeu : le coach décide' : 'La mise en jeu : le coach décide', 0);
  if (!jouables.length) return G.dire('Rien de ta main ne se joue ici', `${esc(office.map(z => z.g.options[0].nom).join(', '))} est offert, ou la mise en jeu du coach`, 0);
  const enFace = enFaceDe(M), joue = I ? null : m.eux.joue;
  if (I) return G.dire(`Ils annoncent ${esc(I.nom)}`, esc(I.texte), 0);
  if (m.mineure) return G.dire(m.mineure.cote === h ? 'Tu pars en avantage numérique' : 'Tu joues à court d\'un homme', 'Tes unités spéciales sautent', 0);
  // Le brouillard (eux en fourchette) se dit à la suite, en une phrase (`brouillardDit`).
  const voile = brouillardDit(M) ? ` · ${esc(brouillardDit(M))}` : '';
  if (joue) return G.dire(joue.length ? `Ils jouent ${esc(joue.map(z => z.nom).join(' et '))}` : 'Ils laissent leur coach faire', `${enFace ? `${enFace} · ` : ''}chez toi, tu choisis en dernier${voile}`, 0);
  return G.dire(enFace || 'Leur unité saute après la tienne', `Sur la route : ils choisissent après toi${voile}`, 0);
}
/* « Mon paquet », pendant le match : ce qui est pigé à cet arrêt, ce qui reste, la défausse ; les mêmes faces, une par carte. */
function mainHtml(M) {
  const h = M.humain, m = M.attente ? M.attente.m[h] : null, S = M[h];
  const tas = (titre, liste, dit = null) => { const n = new Map(); for (const c of liste) { const x = n.get(c.cle) || { c, fois: 0 }; x.fois++; n.set(c.cle, x); }
    return `<div class="mc-lg"><h4>${titre} · ${pluriel(liste.length, 'carte')}</h4>${liste.length ? `<div class="cj-table">${[...n.values()].map(({ c, fois }) => `<span class="cj-case">${faceDeJeu({ cle: c.cle, sorte: 'carte', fois, sous: dit ? dit(c) : null })}</span>`).join('')}</div>` : '<p class="rien">Aucune.</p>'}</div>`; };
  const ici = c => (m && m.options.some(o => o.carte === c) ? 'jouable ici' : m ? 'pas maintenant' : null);
  return `<div class="feuille haute" role="dialog" aria-label="Mon paquet"><div class="fh"><h3>Mon paquet · ${pluriel(S.paquet.length, 'carte')}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">Au coup d'envoi, ${pluriel(REGLE.MAIN_DEPART, 'carte')} ${REGLE.MAIN_DEPART > 1 ? 'sont' : 'est'} en main ; à chaque arrêt, ${pluriel(REGLE.PIGE, 'carte')} du paquet ${REGLE.PIGE > 1 ? 'la rejoignent' : 'la rejoint'}, tant qu'elle en a moins de ${REGLE.MAIN_MAX}.${REGLE.PIGE_CIBLEE ? ' Si rien de ta main ne se joue à un arrêt, tu piges la première carte de ton paquet, puis de ta défausse, qui s\'y joue.' : ''}${REGLE.COUVRIR && S.paquet.some(k => k.duMatch) ? ` Ce match, ${pluriel(S.paquet.filter(k => k.duMatch).length, 'carte')} de plus ${S.paquet.filter(k => k.duMatch).length > 1 ? 'couvrent' : 'couvre'} un moment dont ton paquet n'avait aucune carte.` : ''} Une carte qui n'est pas à son moment peut se tourner : touche-la dans « Pas à cet arrêt », elle va à la défausse, ton prochain trio reprend ${REGLE.TOURNER * REGLE.JAMBES_CRAN} de jambes et tu piges. Une carte reste en main tant que tu ne l'as pas jouée ; jouée, elle va à la défausse, ou sort du match si elle est « une fois par match ». Quand le paquet est vide, la défausse est rebrassée.</p>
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
  const inf = S.blesses.map(b => `<li><b>${esc(nomCourt(b.joueur))}</b><span>${esc(b.nom)}${b.fini ? ' · fini pour la saison' : ''}</span></li>`);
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
   Un toucher ouvre les unités du club. Tant que tes cartes jouées sont en jeu, elles prennent sa place (la maquette AC, #jouee). ---------- */
/*
 * APRÈS L'ARRÊT (V36, tranche 4 ; la maquette AC, #jouee et #duree) : à la place du banc, jusqu'au prochain arrêt, les cartes que tu viens de jouer, retournées —
 * leur recto, l'illustration et le nom (`faceDeJeu`) — et sous chacune son sort (« But · 2-2 », « Arrêt », « Pas partie ») ou l'anneau de sa durée, qui suit
 * l'horloge du direct. Rien ne se lit avant d'arriver : le sort d'une carte attend la seconde où le direct la règle. Une durée qui court allume tes patineurs.
 */
const mmss = m => `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
/*
 * LE VERDICT D'UNE CARTE DE TIRS (V36, les retouches de l'arrêt ; l'audit du 19 déc. 2026 : 25 cartes « tes tirs × », « leurs tirs × » n'avaient que l'anneau de leur
 * durée) : les tirs de chaque club pendant qu'elle court, toi d'abord, et les buts, lus au journal du match jusqu'à l'horloge du direct — sous la carte, jamais sur la glace.
 */
export const tirsPendant = (M, h, t0, t1) => { const L = M.journal.lancers.filter(l => l.instant >= t0 - 1e-9 && l.instant <= t1 + 1e-9 && !l.retire), n = c => L.filter(l => l.cote === c).length, b = L.filter(l => l.but).length;
  return `Tirs ${n(h)}–${n(autre(h))}${b ? ` · ${b} but${b > 1 ? 's' : ''}` : ''}`; };
function enJeuHtml(M) {
  const E = X.E, J = E.enJeu, h = M.humain, t = E.tVu ?? M.horloge;
  const pointage = l => ['A', 'B'].map(c => M.journal.buts.filter(b => b.cote === c && b.instant <= l.t + 1e-9).length), score = l => { const p = pointage(l); return h === 'A' ? `${p[0]}-${p[1]}` : `${p[1]}-${p[0]}`; };
  const carte = c => {
    const sienne = y => String((y.cote === h ? y.carte : y.par) || '').replace(/ ★$/, '');
    const l = M.lignes.find(y => y.carte && y.t >= J.t - 1e-9 && y.t <= t + 1e-9 && sienne(y) === c.nom && verdictDe(y, h)), v = l && verdictDe(l, h), reste = c.duree ? c.duree - (t - J.t) : 0;
    const dessous = v ? `<span class="cj-sort ${v.ton}">${esc(v.mot)}${v.mot === 'But' ? ` · ${score(l)}` : ''}</span>`
      : reste > 0 ? `<span class="cj-anneau" style="--p:${Math.round(100 * reste / c.duree)}" role="img" aria-label="Il reste ${mmss(reste)}${c.tirs ? `, ${tirsPendant(M, h, J.t, t)}` : ''}"><span>${mmss(reste)}</span></span>`
      : `<span class="cj-sort">${c.tirs ? tirsPendant(M, h, J.t, J.t + c.duree) : c.duree ? 'Fini' : 'En jeu'}</span>`;
    const face = c.sorte === 'carte' ? { cle: c.cle, sorte: 'carte', forte: c.forte } : c.sorte === 'adjoint' ? { cle: c.cle, sorte: 'adjoint' } : { cle: c.cle, sorte: 'base', nom: c.nom, ico: c.ico };
    return `<div class="cj-joue">${faceDeJeu(face)}${dessous}</div>`;
  };
  return `<div class="cj-enjeu" role="group" aria-label="Tes cartes de cet arrêt, retournées">${J.cartes.map(carte).join('')}</div>`;
}
/* Une durée court-elle encore, à l'horloge du direct ? */
const courtEncore = M => { const J = X.E.enJeu, t = X.E.tVu ?? M.horloge; return !!J && J.cartes.some(c => c.duree && c.duree - (t - J.t) > 0); };

function bancHtml(M) {
  if (X.E.enJeu) return enJeuHtml(M);
  const E = X.E, l = E.pres, plein = S => ({ F: S.U.F.map(() => 100), D: S.U.D.map(() => 100) });
  const en = (l && l.en) || { A: plein(M.A), B: plein(M.B) };
  const club = c => {
    const S = M[c], x = l ? l[c] : null, fe = x && x.sit === 'FE';
    const cinq = fe ? [...S.U.F[x.u], ...(S.U.D[x.pd] || [])].map(p => esc(nomCourt(p))).join(' · ') : !x ? 'Au vestiaire' : x.sit === 'AN' ? 'En avantage numérique' : 'À quatre, en désavantage';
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
  const pas = E.enJeu ? Math.floor(t * 12) : null;   // un dessin par cinq secondes de jeu
  if (l === E.pres && pas === E.pas && !force) return;
  E.pres = l; E.tVu = t; E.pas = pas;
  if (banc) banc.innerHTML = bancHtml(M);
  if (E.glace) E.glace.boost(courtEncore(M) ? M.humain : null);
  rangerLeDirect();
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
  const f = X.E.feuille, G = X.E.glace;
  // La glace dit l'arrêt tant qu'il dure (la situation, l'aperçu, la ligne) ; le match reparti, elle se tait.
  if (G && f && f.sorte === 'moment' && M && M.attente) glaceDeLArret(M); else if (G && !(M && M.attente)) { G.apercu(null); G.situer(''); }
  if (!f) return '';
  // À l'arrêt, pas de voile : la feuille est sous la glace (JP, 15 déc. 2026 : *pas besoin de rendre le fond noir*).
  return (f.sorte === 'moment' ? '' : '<div class="mc-voile" data-a="fermer"></div>') + (f.sorte === 'lignes' ? lignesHtml(M, f.cote) : f.sorte === 'brassage' ? brassageHtml(M) : f.sorte === 'main' ? mainHtml(M) : f.sorte === 'fiche' ? ficheHtml(M, f.cote, f.g, f.u) : f.sorte === 'moment' ? momentHtml(M) : plus(f));
}

/* Le choix fait et la feuille refermée, le direct reprend. */
export const relancer = () => { const E = X.E; if (E.reprendre && !E.feuille) { const r = E.reprendre; E.reprendre = null; r(); } };

/*
 * LES GESTES DU DOIGT SUR LA RANGÉE (V36 ; JP, 18 déc. 2026, la maquette AC). Le toucher est le clic du bouton (`toucher` : choisir, puis jouer) ; ici, le reste :
 * le toucher long (au clavier la flèche du haut, à la souris le clic droit) ouvre la carte en grand ; glisser une carte vers le haut la joue (le glisser reste en
 * option, sans double qui suit le doigt) ; de côté, le doigt fait défiler la rangée. Au clavier : les flèches passent d'une carte à l'autre, Entrée choisit puis joue,
 * Échap défait le choix. Le focus ne tombe pas d'un rendu à l'autre : il revient au bouton qu'on tenait. Pendant l'arrêt, le direct se range (`a-l-arret`) et sa
 * glace prend la hauteur qui reste au-dessus de la feuille.
 */
const SEUIL = 8, GLISSE = 56, LONG = 520;
/*
 * UN GLISSEMENT N'EST JAMAIS UN TOUCHER (JP, 21 déc. 2026, au téléphone : *je joue des cartes par accident en swipant dans les matchs du Rogue
 * bêta*). Un téléphone envoie un clic à la carte où le doigt s'est levé, même après avoir fait défiler la rangée, ou après avoir arrêté son
 * inertie. Un toucher n'est un toucher que si le doigt a bougé de moins de `TOUCHER.PX`, est resté posé moins de `TOUCHER.MS`, que la rangée
 * n'a pas défilé pendant ce temps ni dans les `TOUCHER.INERTIE` d'avant (elle filait encore), et que le clic tombe sur ce qu'il a touché en
 * se posant. Sinon le clic est avalé : rien n'est choisi, rien n'est joué, rien n'est reposé. Un clic sans doigt (detail 0 : le clavier, un .click() du code) passe. Le doigt se suit sur tout le document : le toucher qui repose une carte se fait sur la glace.
 */
const TOUCHER = { PX: 10, MS: 350, INERTIE: 150 };
/*
 * LE LANCER EST NETTEMENT VERTICAL (JP, 21 déc. 2026, sur carte : « Ça devrait juste la mettre en jeu sans confirmer ») : glisser une carte vers le
 * haut la joue d'un geste, mais le défilement de la rangée ne doit jamais le déclencher. Il ne compte que si le doigt n'est pas parti de côté de plus
 * de `LANCER.COTE` avant de monter, et finit à moins de `LANCER.ANGLE` de la verticale (30 px de côté pour 70 de montée, 23°, défile ; 10 pour 60 joue).
 */
const LANCER = { COTE: 12, ANGLE: 20 };
const droit = (d, dx, dy) => !d.cote && dy < 0 && Math.abs(dx) <= -dy * Math.tan(LANCER.ANGLE * Math.PI / 180);
export function brancherLaMain(racine, rendre) {
  let d = null, avale = false, long = null, tenu = null;
  // Le doigt du toucher en cours ou du dernier (`doigt`), et le dernier défilement de la rangée (`defileAu`).
  let doigt = null, defileAu = -1e9;
  const net = e => e.detail === 0 || (!!doigt && !doigt.sale && doigt.max < TOUCHER.PX && (doigt.fin ?? performance.now()) - doigt.t < TOUCHER.MS && (!doigt.cible || doigt.cible.contains(e.target) || e.target.contains(doigt.cible)));
  racine.addEventListener('scroll', e => { if (e.target.closest && e.target.closest('.cj-rangee')) { defileAu = performance.now(); if (doigt && doigt.fin == null) doigt.sale = true; } }, true);
  document.addEventListener('pointerdown', e => { doigt = { x: e.clientX, y: e.clientY, t: performance.now(), max: 0, fin: null, cible: e.target.closest ? e.target.closest('[data-a]') : null, sale: performance.now() - defileAu < TOUCHER.INERTIE }; }, true);
  document.addEventListener('pointermove', e => { if (doigt && doigt.fin == null) doigt.max = Math.max(doigt.max, Math.hypot(e.clientX - doigt.x, e.clientY - doigt.y)); }, true);
  document.addEventListener('pointerup', e => { if (doigt && doigt.fin == null) { doigt.max = Math.max(doigt.max, Math.hypot(e.clientX - doigt.x, e.clientY - doigt.y)); doigt.fin = performance.now(); } }, true);
  document.addEventListener('pointercancel', () => { if (doigt) { doigt.sale = true; doigt.fin = performance.now(); } }, true);
  // Le clic d'un glissement, sur une carte de la rangée ou dans la feuille : avalé avant que le geste ne le lise.
  racine.addEventListener('click', e => { if (e.target.closest && e.target.closest('.feuille.moment') && !net(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  const carteDe = e => (e.target.closest ? e.target.closest('.feuille.moment .cj-carte[data-v]') : null);
  // Le dos tient dans son carton : mesuré à chaque dessin, quand ses polices arrivent et quand l'écran change de largeur ; le direct se range.
  const ajuster = () => ajusterLesDos(racine);
  suivreLeDirect = new ResizeObserver(rangerLeDirect);
  window.addEventListener('resize', () => { rangerLeDirect(); ajuster(); });
  if (document.fonts) document.fonts.ready.then(ajuster);
  new MutationObserver(() => {
    ajuster();
    rangerLeDirect();
    // Le focus revient au bouton qu'on tenait (le même geste, la même valeur), sinon à celui qui finit l'arrêt.
    if (tenu && !racine.contains(document.activeElement)) { const b = racine.querySelector(`[data-a="${tenu.a}"]${tenu.v ? `[data-v="${CSS.escape(tenu.v)}"]` : ''}`) || racine.querySelector('.feuille.moment [data-a="jouer"]'); if (b) b.focus({ preventScroll: true }); }
  }).observe(racine, { childList: true, subtree: true });
  racine.addEventListener('focusin', e => { const b = e.target.closest('[data-a]'); tenu = b ? { a: b.dataset.a, v: b.dataset.v || '' } : null; });
  const grand = v => { clearTimeout(long); avale = true; d = null; GESTES_DE_L_ARRET.grand(v); rendre(); };
  racine.addEventListener('pointerdown', e => { const b = carteDe(e); avale = false; clearTimeout(long); d = b && !racine.querySelector('.cj-grand') ? { b, x: e.clientX, y: e.clientY } : null; if (d) long = setTimeout(() => grand(b.dataset.v), LONG); });
  racine.addEventListener('pointermove', e => {
    if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > SEUIL) clearTimeout(long);
    // Parti de côté avant de monter : c'est un défilement de la rangée, jamais un lancer.
    if (!d.monte && Math.abs(dx) > LANCER.COTE) d.cote = true;
    if (dy < -SEUIL && !d.cote) d.monte = true;
    d.b.classList.toggle('leve', droit(d, dx, dy) && dy < -SEUIL);
  });
  racine.addEventListener('pointerup', e => {
    clearTimeout(long); if (!d) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y, lance = droit(d, dx, dy) && dy < -GLISSE, { b } = d; d = null; b.classList.remove('leve');
    if (lance) { avale = true; if (GESTES_DE_L_ARRET.lancer(b.dataset.v) !== true) rendre(); }
  });
  racine.addEventListener('pointercancel', () => { clearTimeout(long); if (d) d.b.classList.remove('leve'); d = null; });
  racine.addEventListener('contextmenu', e => { const b = carteDe(e); if (b) { e.preventDefault(); grand(b.dataset.v); } });
  // Le clic qui suit un glissé ou un toucher long n'est pas un toucher.
  racine.addEventListener('click', e => { if (avale) { avale = false; e.stopPropagation(); e.preventDefault(); } }, true);
  // REPOSER LA CARTE AU DOIGT (V36, les retouches de l'arrêt ; l'audit du 19 déc. 2026 : seul Échap défaisait le choix) : une carte choisie, un toucher
  // hors de tout bouton — sur la glace, dans un vide de la feuille, sur un titre de groupe — la repose ; rien n'est joué. Le second toucher sur la carte la joue toujours.
  document.addEventListener('click', e => {
    const f = X.E && X.E.feuille; if (!f || f.sorte !== 'moment' || !(f.pris || []).length || f.grand || !racine.querySelector('.feuille.moment')) return;
    if (!net(e)) return;
    if (e.target.closest && e.target.closest('[data-a], button, a, input, select, .cj-grand')) return;
    GESTES_DE_L_ARRET.defaire(); rendre();
  });
  racine.addEventListener('keydown', e => {
    const b = carteDe(e), f = X.E.feuille;
    if (e.key === 'Escape' && f && f.grand) { e.stopPropagation(); GESTES_DE_L_ARRET.petit(); rendre(); }
    else if (e.key === 'Escape' && f && f.sorte === 'moment' && (f.pris || []).length) { e.stopPropagation(); GESTES_DE_L_ARRET.defaire(); rendre(); }
    else if (b && e.key === 'ArrowUp') { e.preventDefault(); grand(b.dataset.v); }
    else if (b && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const l = [...racine.querySelectorAll('.feuille.moment .cj-rangee .cj-carte')], i = l.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1);
      if (l[i]) { e.preventDefault(); l[i].focus(); l[i].scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: calme() ? 'auto' : 'smooth' }); }
    }
  });
}
/*
 * LE DIRECT SE RANGE (V36) : pendant l'arrêt, ses onglets, son banc et ses commandes passent sous la feuille et sa glace prend la hauteur qui reste au-dessus
 * d'elle (`a-l-arret`) ; après, la glace raccourcit d'autant qu'il faut pour que rien ne déborde (`serre`) : tes cartes jouées à la place du banc, l'avantage
 * numérique qui allonge le tableau, « Continuer » à la fin. `suivreLeDirect` la remesure chaque fois qu'un de ces blocs change de hauteur.
 */
let suivreLeDirect = null;
function rangerLeDirect() {
  const L = document.querySelector('#liveModal'), f = document.querySelector('#cartesModal .feuille.moment'), g = L && L.querySelector('.live-glace'), c = g && g.querySelector('.gl-cadre'), S = L && L.querySelector('.live-sheet');
  if (!L || !S.classList.contains('debout')) return;
  for (const x of S.children) if (x !== g && suivreLeDirect) suivreLeDirect.observe(x);
  L.classList.toggle('a-l-arret', !!f); L.classList.remove('serre'); L.style.removeProperty('--gl-h');
  if (!c || !c.getClientRects().length) return;
  if (f) {
    L.style.setProperty('--gl-h', `${Math.max(96, Math.floor(c.getBoundingClientRect().height + f.getBoundingClientRect().top - 8 - g.getBoundingClientRect().bottom))}px`);
    // La colonne du grand écran tient entre le tableau et la feuille.
    const col = f.querySelector('.cj-colonne'), haut = L.querySelector('.live-board');
    if (col && haut) { col.style.top = `${Math.round(haut.getBoundingClientRect().bottom)}px`; col.style.bottom = `${Math.round(innerHeight - f.getBoundingClientRect().top)}px`; }
    return;
  }
  // La place de la glace : la hauteur du direct, moins tout ce qui n'est pas elle (le tableau, la ligne, l'élan, les cartes en jeu, les commandes). La feuille de
  // style prend la plus petite des deux, sa hauteur de toujours ou cette place : comparées ici, la première se lisait encore à sa valeur d'avant (mouvement réduit).
  const autres = [...S.children].filter(x => x !== g && x.getClientRects().length).reduce((a, x) => a + x.getBoundingClientRect().height, 0);
  const place = Math.floor(S.clientHeight - autres - (g.getBoundingClientRect().height - c.getBoundingClientRect().height));
  L.classList.add('serre'); L.style.setProperty('--gl-h', `${Math.max(64, place)}px`);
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
  /* « Mise en jeu » (ou retoucher la carte choisie) : les cartes choisies partent, le coach fait le reste, et le direct reprend tout de suite (V36 : deux touchers
     jusqu'à la reprise ; « Les deux cartes » face à face et leur minuterie sont parties — le sort de ta carte se dit sous la glace, et leur carte dans le fil). */
  jouer() {
    const E = X.E, M = E.M; if (!M || !M.attente) return true;
    const f = E.feuille, v = f && f.pris && f.pris.length ? f.pris : 'coach', m = M.attente.m[M.humain];
    // Les cartes jouées restent en jeu, retournées, jusqu'au prochain arrêt (tranche 4) : leur nom, leur face, et la durée de leur effet.
    const jouees = v === 'coach' ? [] : v.map(k => m.options.find(y => y.cle === k)).filter(Boolean);
    E.enJeu = jouees.length ? { t: M.horloge, cartes: jouees.map(o => ({ cle: o.carte ? o.carte.cle : o.cle, sorte: o.carte ? 'carte' : o.sorte === 'adjoint' ? 'adjoint' : 'base', nom: o.nom.replace(/ ★$/, ''), forte: !!o.forte, ico: o.ico, duree: Math.max(0, ...(o.effets || []).map(x => x.min || 0), o.bulle || 0), tirs: (o.effets || []).length > 0 })) } : null;
    if (X.noter) X.noter({ carte: v });
    avancer(M, v);
    E.feuille = null;
    if (E.glace) { E.glace.apercu(null); E.glace.situer(''); }
    if (X.apres) X.apres();
    X.rendre(); relancer();
    return true;
  },
  /* UN TOUCHER CHOISIT, UN SECOND JOUE (V36 ; la maquette AC) : touchée, la carte se soulève et la glace montre ce qu'elle ferait ; retouchée, elle se joue. Une
     autre carte touchée s'ajoute si le budget le permet, sinon elle remplace la première choisie, et la ligne le dit. Une carte éteinte dit pourquoi, rien ne part. */
  toucher(v) {
    const E = X.E, f = E.feuille, M = E.M; if (!f || f.sorte !== 'moment' || !M || !M.attente) return;
    const x = lesCartes(M).cartes.find(y => y.cle === v); f.refus = null; f.remplace = null; if (!x) return;
    // Une carte qui n'est pas à son moment : touchée, elle se choisit pour tourner la page (une option d'office, gratuite) ; retouchée, elle se tourne.
    if (!x.g && x.t) { const k = x.t.options[0].cle; if ((f.pris || []).includes(k)) return GESTES_DE_L_ARRET.jouer(); GESTES_DE_L_ARRET.prendre(k); f.dernier = v; return; }
    if (!x.g) { f.refus = { fort: `${CARTES[x.c.cle].nom} · pas à cet arrêt`, detail: cap(x.raison) }; return; }
    if (x.g.options.some(y => (f.pris || []).includes(y.cle))) return GESTES_DE_L_ARRET.jouer();
    const m = M.attente.m[M.humain], o = x.g.options[0], avant = (f.pris || []).slice();
    GESTES_DE_L_ARRET.prendre(o.cle);
    const premiere = !(f.pris || []).includes(o.cle) && avant.find(k => { const y = m.options.find(z => z.cle === k); return y && y.sorte === 'carte'; });
    if (premiere) { f.pris = avant.filter(k => k !== premiere); GESTES_DE_L_ARRET.prendre(o.cle); f.remplace = m.options.find(z => z.cle === premiere).nom; }
    if ((f.pris || []).includes(o.cle)) f.dernier = v; else { f.pris = avant; f.refus = { fort: 'Budget dépensé', detail: `${o.nom} coûte ${pluriel(o.prix, 'point')}` }; }
  },
  /* Le glisser vers le haut (une option) : la carte se choisit et se joue d'un geste. */
  lancer(v) {
    const f = X.E.feuille, M = X.E.M; if (!f || f.sorte !== 'moment' || !M || !M.attente) return;
    const x = lesCartes(M).cartes.find(y => y.cle === v), g = x && (x.g || x.t); if (!g) return GESTES_DE_L_ARRET.toucher(v);
    if (!g.options.some(y => (f.pris || []).includes(y.cle))) GESTES_DE_L_ARRET.toucher(v);
    return g.options.some(y => (f.pris || []).includes(y.cle)) ? GESTES_DE_L_ARRET.jouer() : undefined;
  },
  /* Échap : le choix se défait, rien n'est joué. */
  defaire() { const f = X.E.feuille; if (f && f.sorte === 'moment') { f.pris = []; f.refus = null; f.remplace = null; f.dernier = null; } },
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
  /* Sur écran court : « Saute T1 · P1 » déplie la rangée des jetons, ou la replie. */
  plier() { const f = X.E.feuille; if (f && f.sorte === 'moment') f.saute = !f.saute; },
  debut() { return allerDans('.cj-groupe'); },
  grand(v) { const f = X.E.feuille; if (f && f.sorte === 'moment') f.grand = v; },
  petit() { const f = X.E.feuille; if (f) f.grand = null; },
  main() { const E = X.E; E.retour = E.feuille && E.feuille.sorte === 'moment'; E.feuille = { sorte: 'main' }; },
  brassage() { const E = X.E; E.retour = E.feuille ? E.feuille.sorte : null; E.feuille = { sorte: 'brassage', pris: null, dit: '' }; },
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
    const E = X.E, f = E.feuille; if (f && f.sorte === 'moment') return true;
    const r = E.retour; E.retour = null;
    E.feuille = (r === true || r === 'moment') && E.M && E.M.attente ? { sorte: 'moment' } : null;
    if (!E.feuille && E.M && !E.M.fini) relancer();
    return undefined;
  },
};
