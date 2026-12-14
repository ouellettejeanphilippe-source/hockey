/*
 * L'ARRÊT DU MATCH À CARTES, À L'ÉCRAN (V35, docs/refonte-v35-beta.md § 3.6) : la feuille d'arrêt (la situation, ce qu'on sait
 * d'eux, tes cartes), le retour des deux cartes, ton paquet, tes unités et les leurs, la fiche d'une unité, le brassage, le banc
 * dans le direct, et les gestes qui y répondent. Une seule maison pour deux écrans : le mode d'essai (js/match-cartes.js) et
 * la run bêta (js/run-jeu.js). Ni l'un ni l'autre ne garde de copie de ces gabarits.
 *
 * Le côté joué est `M.humain` (A ou B). L'écran qui s'en sert se branche (`brancherLArret`) avec :
 *   esc, mug        les outils du jeu ;
 *   court(c), vif(c) le nom court et la couleur d'un club ;
 *   E               l'état de la couche : `M`, `feuille` (ce qui est ouvert par-dessus), `bulle`, `pres`, `tVu`, `bancOuvert`,
 *                   `retour`, `retourArret`, `reprendre`, `minuterie` ;
 *   rendre()        redessiner la couche ; noter(geste) (la run seulement) : garder un geste à mesure ;
 *   apres()         (facultatif) ce qui suit une carte jouée, avant le dessin (la run : le sifflet).
 */
import { badgesDe } from './sim.js';
import { cote20 } from './niveaux.js';
import { estD } from './util.js';
import { avancer, brasserAuMatch, nomCourt, jambesDe, identiteDe, nomUnite, brassageLegal, attaqueDe, defenseDe, quiPorte, carteDuBadge, nomDuBadge,
  axeDe, auCachot, usageDe, fourchette, brouillardDit, CARTES, FAMILLE, REGLE } from './combat.js';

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
const motJambes = e => (e >= 3 ? 'frais' : e >= 2 ? 'bon' : e >= REGLE.SEUIL_A_BOUT ? 'fatigué' : 'à bout');
const barre = (e, sur) => `<span class="bn-b ${{ frais: 'frais', bon: 'bon', fatigué: 'fatigue', 'à bout': 'about' }[motJambes(e)]} ${sur ? 'sur' : ''}"><i style="width:${Math.round(100 * Math.min(1, e / REGLE.SOUFFLE_MAX))}%"></i></span>`;

/* Un chiffre de l'adversaire : sa fourchette tant que le brouillard n'est pas levé (js/combat.js `fourchette`), sinon le vrai. */
const flou = (M, v, cle, o) => { const f = fourchette(M, v, cle, o); return f ? `${f[0]} à ${f[1]}` : v == null ? '–' : String(Math.round(v)); };
/* Ce que le brouillard sait d'un de leurs joueurs : son trio (les 3e et 4e, que Le Contremaître lit), s'il est du trio qu'ils envoient, s'il est leur gardien. */
const vuDe = (M, c, p) => { const S = M[c], u = S.U.F.findIndex(js => js.includes(p)), e = M.attente && M.attente.m[M.humain] && M.attente.m[M.humain].eux.unite; return { sorte: p === S.G ? 'gardien' : null, rang: u >= 0 ? u : null, envoi: !!e && u === e.trio }; };
/* L'usage d'une carte, en mots (js/combat.js `usageDe`). */
const USAGES = { toujours: 'de ton club', paquet: 'pigée', unefois: 'une fois par match', maudite: 'maudite' };
/* ---------- la feuille d'arrêt : la situation, ce qu'on sait d'eux, tes cartes (deux de base, puis celles de ta main qui conviennent) ---------- */
const miniCarte = (f, qui) => `<span class="mc ${qui} fam-${f.carte ? FAMILLE[f.carte] : f.sorte === 'adjoint' ? 'jeu' : 'base'}"><small>${qui === 'moi' ? 'Toi' : 'Eux'}</small><b>${f.ico ? `${f.ico} ` : ''}${esc(f.nom)}</b>${f.porteur ? `<em>${esc(nomCourt(f.porteur))}</em>` : ''}</span>`;
function optionHtml(o) {
  const fam = o.carte ? FAMILLE[o.carte.cle] : o.sorte === 'adjoint' ? 'jeu' : 'base', L = o.lecture || [];
  const val = l => (l[2] ? `${l[2][0]}–${l[2][1]}` : l[1] == null ? '–' : typeof l[1] === 'number' ? fr(l[1]) : esc(l[1]));
  const duel = L.length === 2 ? `<span class="c-duel"><span>${esc(L[0][0])}<b>${val(L[0])}</b></span><i>contre</i><span>${esc(L[1][0])}<b class="${L[1][2] ? 'flou' : ''}">${val(L[1])}</b></span></span>` : '';
  const rq = o.risque ? `<span class="c-rq">${esc(nomCourt(o.porteur))} · usé : risque de blessure ${pct(o.risque.blessure)}${o.risque.perte >= 0.005 ? `, de le perdre ${pct(o.risque.perte)}` : ''}</span>` : '';
  const part = o.part ? `<span class="c-rq part">Chance que le jeu parte : ${pct(o.part)}</span>` : '';
  const vu = o.mesure ? `<span class="c-rq">${esc(o.vuDit || 'Vu par l\'arbitre')} : ${pct(o.mesure)}${o.prix ? ` · ${esc(o.prix)}` : ''}</span>` : '';
  const cond = o.condition ? `<span class="c-cond ${o.condition.ok ? 'oui' : 'non'}">${o.condition.ok ? '✔ Condition remplie' : '✘ Condition pas remplie'} : ${esc(o.condition.dit)}</span>` : '';
  const niv = o.niveau ? `<span class="c-niv" aria-label="niveau ${o.niveau}">${'◆'.repeat(o.niveau)}</span>` : '';
  return `<button type="button" class="carte opt fam-${fam} ${o.carte && o.carte.forte ? 'forte' : ''} ${o.choix ? 'choix' : ''}" data-a="jouer" data-v="${esc(o.cle)}">
    <span class="c-tete"><span class="mc-ico" aria-hidden="true">${o.ico || ''}</span><b>${esc(o.choix ? CARTES[o.carte.cle].nom : o.nom)} ${niv}</b><em>${o.sorte === 'carte' ? `${USAGES[o.usage] || 'pigée'}${o.choix ? ' · un choix' : ''}` : o.sorte === 'adjoint' ? 'adjoint · une charge' : 'toujours là'}</em></span>
    ${o.choix ? `<span class="c-choix">${esc(o.choix)}</span>` : ''}<span class="c-cout">${o.vise ? `Vise ${esc(o.vise.nom)} · ` : ''}${o.porteur && !(o.vise && o.vise.nom === nomCourt(o.porteur)) ? `${esc(nomCourt(o.porteur))} · ` : ''}${esc(o.cout)}</span><span class="c-tx">${esc(o.texte.charAt(0).toUpperCase() + o.texte.slice(1))}</span>${cond}${part}${vu}${rq}${duel}</button>`;
}
function momentHtml(M) {
  const h = M.humain, o = autre(h), m = M.attente.m[h], O = M[o], u = m.eux.unite, I = m.eux.intention;
  const def = Object.entries(m.eux.defausse).map(([k, n]) => `${k}${n > 1 ? ` ×${n}` : ''}`).join(', ');
  const eux = `${u ? `Leur coach s'apprête à envoyer leur ${ORD[u.trio]} trio (Attaque ${flou(M, attaqueDe(O.U.F[u.trio]), `F${u.trio}:att`, { sorte: 'attaque', rang: u.trio, envoi: true })} · Défense ${flou(M, defenseDe(O.U.F[u.trio]), `F${u.trio}:def`, { rang: u.trio, envoi: true })}).` : 'Sur la route, tu ne vois pas leur unité.'} ${I ? 'Leur carte, ils l\'ont annoncée' : `Ils jouent une carte en même temps que toi : ${pluriel(m.eux.paquet, 'carte')} dans leur paquet${def ? ` ; déjà jouées : ${esc(def)}` : ''}`}.`;
  return `<div class="feuille moment" role="dialog" aria-label="${esc(m.nom)}"><div class="fh"><h3>${esc(m.nom)}</h3><button type="button" class="btn" data-a="main">Mon paquet · ${M[h].paquet.length}</button></div>
    <p class="sit">${esc(m.situation)}</p>${(M.ceSoir || []).map(x => `<p class="eux"><b>${esc(x.mot)}</b> : ${esc(x.texte)}</p>`).join('')}<p class="eux">${eux}</p>${brouillardDit(M) ? `<p class="eux">${esc(brouillardDit(M))}</p>` : ''}${I ? `<p class="eux intention"><b>${I.ico} ${esc(I.nom)}</b> ${esc(I.texte)}</p>` : ''}<p class="liens"><button type="button" class="mc-lien" data-a="lignes" data-v="${h}">Tes unités ›</button><button type="button" class="mc-lien" data-a="lignes" data-v="${o}">Leurs unités et leurs faits ›</button>${u ? `<button type="button" class="mc-lien" data-a="fiche" data-v="${o}:F:${u.trio}">Le trio qu'ils envoient ›</button>` : ''}</p>
    <div class="opts">${m.options.map(optionHtml).join('')}${m.main.map(x => `<div class="carte opt grise fam-${FAMILLE[x.carte.cle]}" aria-disabled="true"><span class="c-tete"><span class="mc-ico" aria-hidden="true">${CARTES[x.carte.cle].ico || ''}</span><b>${esc(CARTES[x.carte.cle].nom)}</b><em>pigée</em></span><span class="c-non">Pas maintenant : ${esc(x.raison)}.</span></div>`).join('')}</div>
    ${m.brassage ? `<button type="button" class="btn brasser" data-a="brassage">Brasser tes trios d'abord · ${pluriel(M[h].echanges, 'échange')}</button>` : ''}</div>`;
}
function retourHtml(M) {
  const h = M.humain, A = X.E.feuille.arret, moi = M[h];
  return `<div class="feuille retour" role="dialog" aria-label="Les deux cartes"><div class="fh"><h3>Les deux cartes</h3><button type="button" class="btn go petit" data-a="continuer">Au jeu</button></div>
    <div class="pa-c">${miniCarte(A.cartes[h], 'moi')}<i>contre</i>${miniCarte(A.cartes[autre(h)], 'lui')}</div><p class="pa-r">${esc(A.texte)}</p>
    ${moi.echanges > 0 && A.cartes[h].carte === 'arret' ? `<button type="button" class="btn brasser" data-a="brassage">Brasser : ${pluriel(moi.echanges, 'échange')}</button>` : ''}</div>`;
}
/* Le coût d'une carte en jambes, et qui peut la porter. */
const coutHtml = (cle, d) => `${d.cout ? `−${d.cout} de jambes · ` : ''}${esc(quiPorte(cle))}`;
function mainHtml(M) {
  const h = M.humain, m = M.attente ? M.attente.m[h] : null, S = M[h];
  const une = c => { const d = CARTES[c.cle], off = m && m.options.some(o => o.carte === c), r = m ? (m.main.find(x => x.carte === c) || {}).raison : null;
    return `<div class="carte fam-${FAMILLE[c.cle]} ${c.forte ? 'forte' : ''}" ${m && !off ? 'aria-disabled="true"' : ''}><span class="c-tete"><span class="mc-ico" aria-hidden="true">${d.ico}</span><b>${esc(d.nom)}${c.forte ? ' ★' : ''}</b><em>${USAGES[usageDe(c.cle)]}</em></span><span class="c-cout">${coutHtml(c.cle, d)}</span><span class="c-tx">${esc(c.forte && d.fort ? d.fort : d.texte)}</span><span class="c-non">${off ? 'Jouable à cet arrêt.' : r ? `Pas maintenant : ${esc(r)}.` : ''}</span></div>`; };
  const tas = (titre, liste) => { const n = {}; for (const c of liste) { const k = `${CARTES[c.cle].nom}${c.forte ? ' ★' : ''}`; n[k] = (n[k] || 0) + 1; }
    return `<div class="mc-lg"><h4>${titre} · ${pluriel(liste.length, 'carte')}</h4>${liste.length ? `<ul class="jouees">${Object.entries(n).map(([k, v]) => `<li><b>${esc(k)}</b><span>×${v}</span></li>`).join('')}</ul>` : '<p class="rien">Aucune.</p>'}</div>`; };
  return `<div class="feuille haute" role="dialog" aria-label="Mon paquet"><div class="fh"><h3>Mon paquet · ${pluriel(S.paquet.length, 'carte')}</h3><button type="button" class="btn" data-a="fermer">Fermer</button></div>
    <p class="adt">À chaque arrêt, ${REGLE.PIGE} cartes sortent du paquet ; celle que tu joues va à la défausse, les autres aussi ; une carte « une fois par match » jouée sort du match. Quand le paquet est vide, la défausse est rebrassée. Les cartes de tes joueurs n'y sont pas : elles s'offrent quand leur joueur saute.</p>
    <div class="fc"><div class="mc-lg"><h4>Pigées à cet arrêt</h4><div class="mains">${S.main.map(une).join('') || '<p class="rien">Aucune carte.</p>'}</div></div>${tas('Encore dans le paquet', S.pioche)}${tas('À la défausse', S.defausse)}</div></div>`;
}
/* Une ligne de joueur dans une feuille : le visage, le nom, ses badges (un toucher dit le nom et la carte), sa cote sur 20, « usé » si ses jambes comptent. */
function joueurLigne(p, etat = '', vu = null) {
  return `<li>${visage(p)}<b>${esc(nomCourt(p))}</b><span class="bs">${badgesDe(p).map(b => `<button type="button" class="bdg pal-${b.palier}" data-a="badge" data-v="${b.cle}:${b.palier}" aria-label="${esc(b.nom)} ${PALIERS[b.palier]}">${b.ico}</button>`).join('')}</span>${p.p !== 'G' && jambesDe(p) < REGLE.SEUIL_BLESSURE ? '<span class="jm">usé</span>' : ''}${etat ? `<span class="jm">${etat}</span>` : ''}<span class="c20">${vu ? flou(vu.M, cote20(p), `j:${nomCourt(p)}`, vu) : cote20(p) ?? '–'}<small>/20</small></span></li>`;
}
const bulleHtml = () => `<p class="bulle ${X.E.bulle ? 'dit' : ''}" aria-live="polite">${X.E.bulle ? esc(X.E.bulle) : 'Touche un badge pour savoir son nom et la carte qu\'il donne.'}</p>`;
function lignesHtml(M, c) {
  const S = M[c], moi = c === M.humain;
  const bloc = (g, u) => `<div class="mc-lg"><h4>${g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`} · ${motJambes(S.souffle[g][u])} <button type="button" class="mc-lien" data-a="fiche" data-v="${c}:${g}:${u}">Sa fiche ›</button></h4><ul>${S.U[g][u].map(p => joueurLigne(p, '', moi ? null : { M, ...vuDe(M, c, p) })).join('')}</ul></div>`;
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
  const bloc = (g, u) => `<div class="mc-lg"><h4>${nomUnite(g, u)} · Jambes ${fr(S.souffle[g][u])}/${REGLE.SOUFFLE_MAX}${g === 'F' ? ` · Attaque ${attaqueDe(S.U[g][u]) ?? '–'} · Défense ${defenseDe(S.U[g][u]) ?? '–'}` : ` · Défense ${defenseDe(S.U[g][u]) ?? '–'}`}</h4><div class="bjs">${S.U[g][u].map(j).join('')}</div></div>`;
  return `<div class="feuille haute" role="dialog" aria-label="Brasser tes trios"><div class="fh"><h3>Brasser tes trios · ${pluriel(S.echanges, 'échange')}</h3><button type="button" class="btn" data-a="fermer">Fini</button></div>
    <p class="adt">${pris != null ? `Contre qui échanger ${esc(nomCourt(S.L[pris]))} ? Un joueur d'${S.L[pris] && estD(S.L[pris]) ? 'une autre paire' : 'un autre trio'}.` : S.echanges > 0 ? 'Touche un joueur, puis celui dont il prend la place. Ceux qui jouent ensemble changent, et les cartes que chaque trio porte aussi.' : 'Plus d\'échange à faire : tes trios sont placés.'}</p>
    ${X.E.feuille.dit ? `<p class="adt fait">${esc(X.E.feuille.dit)}</p>` : ''}
    <div class="fc">${[0, 1, 2, 3].map(u => bloc('F', u)).join('')}${[0, 1, 2].map(u => bloc('D', u)).join('')}</div></div>`;
}

/* ---------- le banc, dans le direct : une ligne par trio et par paire, la barre des jambes, l'unité sur la glace marquée ---------- */
function bancHtml(M) {
  const E = X.E, l = E.pres, plein = S => ({ F: S.U.F.map(() => REGLE.SOUFFLE_MAX), D: S.U.D.map(() => REGLE.SOUFFLE_MAX) });
  const en = (l && l.en) || { A: plein(M.A), B: plein(M.B) };
  const club = c => {
    const S = M[c], x = l ? l[c] : null, fe = x && x.sit === 'FE';
    const rangee = (g, u) => { const js = S.U[g][u]; if (!js.length) return ''; const e = en[c][g][u] ?? REGLE.SOUFFLE_MAX, sur = fe && (g === 'F' ? x.u === u : x.pd === u);
      return `<li class="${sur ? 'sur' : ''}" role="button" tabindex="0" data-a="fiche" data-v="${c}:${g}:${u}"><span class="bn-n"><b>${g === 'F' ? `${ORD[u]} trio` : `${ORD[u]} paire`}</b> ${esc(js.map(nomCourt).join(' · '))}</span>${barre(e, sur)}<em>${sur ? 'sur la glace · ' : ''}${motJambes(e)}</em></li>`; };
    const quoi = !x ? 'au vestiaire' : x.sit === 'AN' ? `en avantage, ${x.nom}` : x.sit === 'DN' ? 'à quatre' : `${ORD[x.u]} trio et ${ORD[x.pd]} paire sur la glace`;
    const tete = `<p class="bn-t"><b>${esc(S.tag)}</b> <span>${esc(quoi)}</span>${E.bancOuvert ? '' : `<span class="bn-m">${S.U.F.map((js, u) => (js.length ? barre(en[c].F[u] ?? REGLE.SOUFFLE_MAX, fe && x.u === u) : '')).join('')}</span>`}</p>`;
    return `<div class="bn-c" style="--vif:${X.vif(c)}">${tete}${E.bancOuvert ? `<ul>${S.U.F.map((_, u) => rangee('F', u)).join('')}${S.U.D.map((_, u) => rangee('D', u)).join('')}</ul>` : ''}</div>`;
  };
  return `<div class="cartes-banc ${E.bancOuvert ? 'ouvert' : ''}"><button type="button" class="bn-plie" data-a="banc" aria-expanded="${!!E.bancOuvert}">Le banc ${E.bancOuvert ? '▴ replier' : '▾ déplier'}</button>${club(M.humain || 'A')}${club(autre(M.humain || 'A'))}</div>`;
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
  const en = (E.pres && E.pres.en && !M.attente ? E.pres.en[c][g][u] : S.souffle[g][u]) ?? REGLE.SOUFFLE_MAX;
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
      <tr><th>Jambes</th><td>${motJambes(en)}</td><td>${motJambes(O.souffle.F[eux.trio])}</td></tr></tbody></table></div>` : '';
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

/* Les entrées de cartes du fil : l'arrêt et ses deux cartes, puis ce que chaque carte a tenté, étouffé, rendu. */
export function lignesDeCartes(M) {
  const out = [], h = M.humain || 'A';
  M.lignes.forEach((l, i) => {
    if (l.sorte === 'paire') { const c = l.arret.cartes; out.push({ type: 'carte', instant: l.t, cote: null, cle: `l${i}`, pause: 900, html: `<b class="live-jeu-mot">🃏 ${esc(l.texte)}</b> Toi : <b>${esc(c[h].nom)}</b> · eux : <b>${esc(c[autre(h)].nom)}</b>. ${esc(l.arret.texte || '')}` }); }
    else if (l.carte) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 350, fort: !!l.but, html: `<b class="live-jeu-mot">🃏 ${esc(l.carte)}</b> ${l.but ? 'Le jeu de la carte a donné ce but.' : esc(l.texte)}` });
    else if (l.enferme) out.push({ type: 'carte', instant: l.t, cote: l.cote, cle: `l${i}`, pause: 0, html: `<b class="live-jeu-mot">⛓ ENFERMÉ</b> ${esc(l.texte)}` });
  });
  return out;
}

/* Ce qui est ouvert par-dessus le direct ; `autre(f)` rend ce que l'écran ouvre de plus (les règles, la collection). */
export function feuilleHtml(M, plus = () => '') {
  const f = X.E.feuille;
  if (!f) return '';
  const fond = f.sorte === 'moment' || f.sorte === 'retour' ? '<div class="mc-voile fixe"></div>' : '<div class="mc-voile" data-a="fermer"></div>';
  return fond + (f.sorte === 'lignes' ? lignesHtml(M, f.cote) : f.sorte === 'brassage' ? brassageHtml(M) : f.sorte === 'main' ? mainHtml(M) : f.sorte === 'fiche' ? ficheHtml(M, f.cote, f.g, f.u) : f.sorte === 'retour' ? retourHtml(M) : f.sorte === 'moment' ? momentHtml(M) : plus(f));
}

/* Le choix fait et la feuille refermée, le direct reprend. */
export const relancer = () => { const E = X.E; clearTimeout(E.minuterie); if (E.reprendre && !E.feuille) { const r = E.reprendre; E.reprendre = null; r(); } };

/* LES GESTES DE L'ARRÊT : `true` veut dire « déjà dessiné ». */
export const GESTES_DE_L_ARRET = {
  jouer(v) {
    const E = X.E, M = E.M; if (!M || !M.attente) return true;
    const n = M.arrets.length;
    if (X.noter) X.noter({ carte: v });
    avancer(M, v);
    E.feuille = { sorte: 'retour', arret: M.arrets[n] };
    if (X.apres) X.apres();
    clearTimeout(E.minuterie); if (!calme()) E.minuterie = setTimeout(() => { if (X.E === E && E.feuille && E.feuille.sorte === 'retour') { E.feuille = null; X.rendre(); relancer(); } }, 3200);
    return undefined;
  },
  continuer() { X.E.feuille = null; X.rendre(); relancer(); return true; },
  banc() { X.E.bancOuvert = !X.E.bancOuvert; majBanc(X.E.tVu || 0, true); return true; },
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
    X.E.bulle = `${nomDuBadge(cle)} ${PALIERS[p]}${carte ? (p >= 2 ? ` : quand il saute, il t'offre « ${carte.nom} »${p >= 3 ? ', en version forte' : ''}.` : ` : à partir d'Argent, il donnerait « ${carte.nom} ».`) : ' : le badge d\'un gardien ; Or ou Platine, il donne « Le vol ».'}`;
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
