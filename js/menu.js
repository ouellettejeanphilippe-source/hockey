/**
 * L'ÉCRAN TITRE et la PAUSE.
 *
 * Au titre (V35, docs/refonte-v35-accueil.md ; JP, 17 déc. 2026 : *un seul jeu
 * à plusieurs modes*, *menu digne de jeu AAA*, « B · Les affiches ») : un jeu,
 * trois affiches qu'on glisse du pouce — La saison (le Rogue, js/run-jeu.js,
 * sa run hors de l'index), Le 82-0, Un match et ses façons de le jouer (Sur
 * glace, Sur table, À cartes, Simulé). Chaque affiche porte son image, son
 * état et son bouton. Dessous : les parties, puis la sauvegarde qui suit.
 *
 * En partie : ce n'est plus le lanceur. Retour à la partie, Options,
 * Règles, Parties, puis « Quitter vers le titre ».
 *
 * Parties : chaque partie s'exporte en fichier (à transférer sur un autre
 * appareil, un téléphone ou un ordinateur) et un tel fichier s'importe sous
 * la liste. Dessous, « D'un appareil à l'autre » : la sauvegarde qui suit
 * toute seule, par GitHub (js/synchro.js).
 */
import { lireIndex, partieActive, partiesDuGenre, GENRES, copier, supprimer, exporter, importer, estVide, runEnCours, carriereDuRogue } from './sauvegardes.js';
import { esc } from './util.js';
import { appliquerAuTitre } from './mise-a-jour.js';
import { VERSION } from './version.js';
import { etatDeLaSynchro, synchroniser, brancher, debrancher, lienPourBrancher, aProteger } from './synchro.js';
import { svgDuQr } from './qr.js';
import { consigneHtml, fermerLaConsigne, installer, surInvite, protegerLaSauvegarde } from './garde.js';
/*
 * LE FICHIER SORT (1.0) : un lien `download` ; le navigateur l'enregistre.
 * Rend le mot à afficher.
 */
function livrer(nom, texte) {
  const fichier = new File([texte], nom, { type: 'application/json' });
  const url = URL.createObjectURL(fichier);
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return `${nom} téléchargé.`;
}
/* Un fichier entre : une partie de plus au menu, ou le mot qui dit pourquoi non. Une run de l'ancien Rogue se solde aussitôt. */
async function recevoir(texte) {
  if (!importer(texte)) return 'Ce fichier n\'est pas une partie de Cap 82-0.';
  if (ctxCourant.charger) ctxCourant = await ctxCourant.charger();
  return (ctxCourant.rogue && ctxCourant.rogue.solder()) || 'Partie importée.';
}

function quand(t) {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return 'à l\'instant';
  if (d < 3600) return `il y a ${Math.floor(d / 60)} min`;
  if (d < 86400) return `il y a ${Math.floor(d / 3600)} h`;
  if (d < 172800) return 'hier';
  return new Date(t).toLocaleDateString('fr-CA', { day: 'numeric', month: 'long' });
}
const ligneResume = p => [p.resume && p.resume.etape, p.resume && p.resume.qui].filter(Boolean).join(' · ');

let ctxCourant = null;

/*
 * D'UN APPAREIL À L'AUTRE (js/synchro.js ; JP, 25 nov. 2026 : *Github sync*, *toute seule*). Une section du menu, qui dit
 * où en est la sauvegarde en ligne et ne porte que le geste du moment : brancher GitHub ; choisir entre deux sauvegardes qui
 * ont avancé chacune de leur côté ; changer un jeton refusé. Sinon rien à faire : elle suit seule ; branchée, elle offre le
 * code QR qui branche l'appareil suivant (JP, 3 déc. 2026).
 */
let synchroOccupee = false;
function synchroHtml() {
  const s = etatDeLaSynchro();
  const bouton = (quoi, mot, cls = '') => `<button type="button" class="btn small${cls}" data-synchro="${quoi}">${mot}</button>`;
  if (!s.branchee) return `<p class="ms-mot" role="status">${s.mot ? esc(s.mot) : `Ta run, tes médailles, ton cartable et tes parties te suivent du téléphone à l'ordinateur, par ton compte GitHub.`}</p>
    <div class="ms-actions">${bouton('ouvrir', 'Brancher GitHub')}</div>`;
  if (synchroOccupee) return '<p class="ms-mot" role="status">Synchronisation…</p>';
  if (s.conflit) return `<p class="ms-mot" role="status">Deux appareils ont avancé chacun de leur côté. Laquelle garder ? L'autre s'efface des deux ; GitHub en garde une copie.</p>
    <div class="ms-choix">
      <button type="button" class="btn" data-synchro="ici"><b>Celle d'ici</b><small>${esc(s.conflit.ici.resume)}</small></button>
      <button type="button" class="btn" data-synchro="la"><b>Celle d'${esc(s.conflit.la.appareil)}</b><small>${esc(s.conflit.la.resume)} · ${esc(quand(s.conflit.la.quand))}</small></button>
    </div>
    <div class="ms-actions">${bouton('debrancher', 'Débrancher')}</div>`;
  // 401, 403, 404 : GitHub dit non à ce jeton (faux, expiré, sans le droit « gist ») ; tout autre accroc se réessaie.
  const geste = [401, 403, 404].includes(s.refus) ? bouton('ouvrir', 'Changer le jeton', ' go') : bouton('synchroniser', 'Synchroniser') + bouton('qr', 'Brancher un autre appareil');
  return `<p class="ms-mot" role="status">${esc(s.mot || (s.sale ? 'Des changements à envoyer.' : `À jour${s.source ? `, reçue d'${s.source}` : ''} · ${quand(s.quand)}`))}</p>
    <div class="ms-actions">${geste}${bouton('debrancher', 'Débrancher')}</div>`;
}
/* La section se redessine seule (le menu autour ne bouge pas) ; le focus qu'elle portait revient à son premier bouton. */
export function dessinerLaSynchro() {
  const c = document.querySelector('#menuDepart .menu-synchro-corps');
  if (!c) return;
  const avaitLeFocus = c.contains(document.activeElement);
  c.innerHTML = synchroHtml();
  const b = c.querySelector('button');
  if (avaitLeFocus && b) b.focus({ preventScroll: true });
}
async function gesteDeSynchro(b) {
  const quoi = b.dataset.synchro;
  if (quoi === 'ouvrir') { preparerLeJeton(); ctxCourant.jeton.ouvrir(); return; }
  // Le code QR : le lien qui branche l'autre appareil, dessiné à la demande ; la fenêtre l'efface en se fermant (js/game.js).
  if (quoi === 'qr') {
    document.getElementById('synchroQr').innerHTML = svgDuQr(lienPourBrancher(location.href), 'Le code QR qui branche un autre appareil');
    ctxCourant.qr.ouvrir(); return;
  }
  if (quoi === 'debrancher') {
    if (b.dataset.confirme !== '1') { b.dataset.confirme = '1'; b.textContent = 'Débrancher ?'; setTimeout(() => { if (b.isConnected) { b.dataset.confirme = ''; b.textContent = 'Débrancher'; } }, 2500); return; }
    debrancher(); dessinerLaSynchro(); return;
  }
  synchroOccupee = true; dessinerLaSynchro();
  const r = await synchroniser(quoi === 'ici' || quoi === 'la' ? { garder: quoi } : {});
  synchroOccupee = false;
  // La sauvegarde reçue est au stockage ; le jeu en mémoire est celui d'avant : on recharge.
  if (r.etat === 'recue') location.reload(); else dessinerLaSynchro();
}
/* LE JETON se colle dans sa fenêtre (index.html, #synchroModal) ; il s'essaie avant de se garder, et un refus se dit sous le champ. */
function preparerLeJeton() {
  const f = document.getElementById('synchroForm');
  if (!f || f.onsubmit) return;
  f.onsubmit = async ev => {
    ev.preventDefault();
    const champ = f.elements.jeton, mot = f.querySelector('.synchro-mot'), b = f.querySelector('[type="submit"]');
    b.disabled = true; mot.textContent = 'On essaie le jeton…';
    const r = await brancher(champ.value);
    b.disabled = false; mot.textContent = '';
    if (!etatDeLaSynchro().branchee) { mot.textContent = r.mot; champ.focus(); champ.select(); return; }
    champ.value = '';
    ctxCourant.jeton.fermer();
    if (r.etat === 'recue') location.reload(); else dessinerLaSynchro();
  };
}

/*
 * LES IMAGES DES AFFICHES. La saison : une photo de match du jeu (img/actions), une par jour, teintée aux couleurs de ton
 * club. Le 82-0 : le mur des visages qu'on repêche (img/mugs). Un match : Sur glace, en pixels (img/affiches).
 */
const PHOTOS = [8450070, 8448000, 8448782, 8471214];
const VISAGES = [8447400, 8448782, 8450070, 8448000, 8451033, 8471675, 8471214, 8478402, 8449573, 8445550, 8448091, 8446098, 8452122, 8451101, 8447687, 8448208, 8455710, 8456283, 8459670, 8470612];
/* Les façons de jouer un match : le mot de la pastille, puis ce qu'elle promet. « Sur table » garde ses parties ; les autres n'en ont pas. */
const FACONS = {
  glace: ['Sur glace', 'À la manette, toi sur la patinoire'],
  table: ['Sur table', 'En jeu de plateau, geste par geste'],
  cartes: ['À cartes', 'Aux arrêts, chaque club joue ses cartes'],
  exhibition: ['Simulé', 'Un match ou une série, au direct'],
};
let facon = 'glace';

// La dernière partie VRAIE du genre : une vide plus récente (un « Commencer » sans pige) ne cache plus celle qu'on jouait.
const repriseDe = g => partiesDuGenre(g).find(p => !estVide(p)) || null;
const boutonsDePartie = g => {
  const r = repriseDe(g);
  return r
    ? `<button type="button" class="btn gold" data-menu="reprendre" data-id="${r.id}">${r.resume && r.resume.fini ? 'Revoir' : 'Continuer'}</button><button type="button" class="btn" data-menu="nouvelle" data-genre="${g}">Nouvelle</button>`
    : `<button type="button" class="btn gold" data-menu="nouvelle" data-genre="${g}">Commencer</button>`;
};
const etatDePartie = g => { const r = repriseDe(g); return r ? esc(ligneResume(r) || quand(r.maj)) : ''; };

/* Les trois affiches, dans l'ordre : ce que chacune dit, montre et lance. */
function lesAffiches(ctx) {
  const offertes = Object.keys(FACONS).filter(f => f === 'table' || ctx[f]);
  if (!offertes.includes(facon)) facon = 'table';
  return [
    {
      id: 'rogue', nom: 'La<br>saison', mot: 'Tu es le DG. 82 soirs, un plafond qui mord, les séries.', etat: carriereDuRogue(),
      image: `<img src="img/actions/${PHOTOS[Math.floor(Date.now() / 864e5) % PHOTOS.length]}.webp" alt="" fetchpriority="high">`,
      actions: `<button type="button" class="btn gold" data-menu="rogue">${runEnCours('cap82_run') ? 'Continuer' : 'Commencer'}</button>`
        + (ctx.beta ? `<button type="button" class="btn" data-menu="beta">${runEnCours('cap82_beta') ? 'Continuer la bêta' : 'Bêta · à cartes'}</button>` : ''),
    },
    {
      id: 'saison', nom: 'Le<br>82-0', mot: 'La roulette sort un vestiaire, tu piges 23 joueurs, la saison se joue d\'un coup.', etat: etatDePartie('saison'),
      image: VISAGES.map(v => `<img src="img/mugs/${v}.webp" alt="" loading="lazy">`).join(''),
      actions: boutonsDePartie('saison'),
    },
    {
      id: 'match', nom: 'Un<br>match', mot: 'Deux vrais clubs, ce soir. Choisis comment tu le joues.',
      etat: esc((facon === 'table' && etatDePartie('table')) || FACONS[facon][1]),
      image: '<img src="img/affiches/match.webp" alt="">',
      facons: offertes.map(f => `<button type="button" class="placard-facon" data-facon="${f}" aria-pressed="${f === facon}">${FACONS[f][0]}</button>`).join(''),
      actions: facon === 'table' ? boutonsDePartie('table') : `<button type="button" class="btn gold" data-menu="${facon}">Jouer</button>`,
    },
  ];
}
const afficheHtml = (a, i, n) => `<article class="placard" data-affiche="${a.id}">
    <div class="placard-carton">
      <div class="placard-image" aria-hidden="true">${a.image}</div>
      <div class="placard-no" aria-hidden="true">0${i + 1} / 0${n}</div>
      <div class="placard-bas">
        <h2 class="placard-nom">${a.nom}</h2>
        <p class="placard-mot">${a.mot}</p>
        ${a.facons ? `<div class="placard-facons" role="group" aria-label="Comment le jouer">${a.facons}</div>` : ''}
        ${a.etat ? `<p class="placard-etat">${a.etat}</p>` : ''}
      </div>
    </div>
    <div class="placard-actions">${a.actions}</div>
  </article>`;

/* L'affiche qu'on a devant soi : la plus proche du milieu du rail ; ses points la disent. */
function suivreLeRail(m) {
  const rail = m.querySelector('.placards'), points = [...m.querySelectorAll('.placards-points i')];
  if (!rail) return;
  const dire = () => {
    const milieu = rail.scrollLeft + rail.clientWidth / 2;
    let ici = 0, pres = Infinity;
    [...rail.children].forEach((a, i) => { const d = Math.abs(a.offsetLeft + a.offsetWidth / 2 - milieu); if (d < pres) { pres = d; ici = i; } });
    points.forEach((p, i) => p.classList.toggle('on', i === ici));
  };
  rail.addEventListener('scroll', dire, { passive: true });
  dire();
}

/*
 * LE TITRE N'ATTEND PAS LE JEU (JP, 24 déc. 2026 : *Charge juste le menu?*). Ouvert par js/titre.js, il n'a que `ctx.charger` : le
 * premier bouton qui a besoin du jeu le charge, un trait courant dessus pendant ce temps, puis fait son geste. Le reste (les
 * parties, l'import, la synchro) vit ici et n'attend rien. `ctx.absent(bouton)` : le jeu n'est pas venu, faute de réseau.
 */
const SANS_LE_JEU = new Set(['parties', 'synchro', 'copier', 'exporter', 'importer', 'supprimer', 'installer', 'consigne-fermer', 'titre']);
let enAttente = null;
async function quandLeJeuEstLa(b, besoin, geste) {
  const ctx = ctxCourant;
  if (!besoin || !ctx.charger) { geste(); return; }
  if (enAttente) return;   // un bouton attend déjà
  enAttente = b; b.setAttribute('aria-busy', 'true');
  try { poserLeJeu(await ctx.charger()); } catch { ctx.absent(b); return; } finally { enAttente = null; b.removeAttribute('aria-busy'); }
  if (b.isConnected) geste();
}
/* Le jeu est là : le titre fait ses gestes lui-même, sans se redessiner. */
export function poserLeJeu(ctx) { if (ctx) ctxCourant = ctx; }

export function fermerMenu() {
  const m = document.getElementById('menuDepart');
  if (m) m.remove();
  document.body.classList.remove('menu-ouvert');
}

export function afficherMenu(ctx) {
  ctxCourant = ctx;
  // Au titre seulement (JP : *toujours revenir au menu initial*, hors partie) : un rechargement y revient. Le menu PAUSE,
  // ouvert en pleine partie, garde la session — recharger retombe dans la partie (les séries rouvrent, smoke).
  if (!ctx.enJeu) try { sessionStorage.removeItem('cap82_session'); } catch { /* ignore */ }
  let m = document.getElementById('menuDepart');
  if (!m) {
    m = document.createElement('div');
    m.id = 'menuDepart';
    m.className = 'menu-depart';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-label', ctx.enJeu ? 'Pause' : 'Cap 82-0');
    document.body.appendChild(m);
    m.onclick = ev => {
      const s = ev.target.closest('[data-synchro]'), f = ev.target.closest('[data-facon]'), b = ev.target.closest('[data-menu]');
      if (s) quandLeJeuEstLa(s, ['ouvrir', 'qr'].includes(s.dataset.synchro), () => gesteDeSynchro(s));
      else if (f) choisirLaFacon(m, f.dataset.facon);
      else if (b) quandLeJeuEstLa(b, !SANS_LE_JEU.has(b.dataset.menu), () => gesteDuMenu(m, b));
    };
    m.onchange = ev => {
      const f = ev.target.files && ev.target.files[0];
      if (f) f.text().then(recevoir).then(mot => { dessiner(m); dire(m, mot); }).catch(() => dire(m, 'Ce fichier ne se lit pas.'));
    };
  }
  m.classList.toggle('en-jeu', !!ctx.enJeu);
  document.body.classList.add('menu-ouvert');
  dessiner(m);
  // On arrive devant l'affiche de la partie en cours (le 82-0, Sur table), sinon devant La saison ; le focus sur son bouton.
  const active = !ctx.enJeu && partieActive();
  const devant = m.querySelector(`.placard[data-affiche="${active && !estVide(active) ? (active.genre === 'table' ? 'match' : active.genre) : 'rogue'}"]`);
  if (devant) devant.scrollIntoView({ inline: 'center', block: 'nearest' });
  const h = m.querySelector('.menu-continuer') || (devant && devant.querySelector('.btn.gold'));
  if (h) h.focus({ preventScroll: true });
  // LA SAUVEGARDE PROTÉGÉE (js/garde.js) : au titre, quand il y a une partie à perdre, le stockage persistant se demande.
  if (!ctx.enJeu && aProteger()) protegerLaSauvegarde();
}
/* L'invite d'installation arrive quand le navigateur veut : au titre, sa ligne se pose sous les points, le rail ne bouge pas. */
surInvite(() => {
  const m = document.getElementById('menuDepart'), points = m && !m.classList.contains('en-jeu') && m.querySelector('.placards-points');
  if (points && !m.querySelector('.menu-consigne')) points.insertAdjacentHTML('afterend', consigneHtml(aProteger()));
});

/* Les parties, rangées par mode, l'import, puis la sauvegarde qui suit : sous les affiches au titre, sous le pied à la pause. */
function partiesHtml(ctx) {
  const ix = lireIndex();
  const ligne = p => {
    const G = GENRES[p.genre] || GENRES.saison;
    const estActive = p.id === ix.actif;
    return `<div class="menu-partie${estActive ? ' active' : ''}">
      <div class="mp-tete"><span class="mp-ico" aria-hidden="true">${G.ico}</span><b class="mp-titre">${esc(p.titre)}</b>${estActive ? '<span class="mp-badge">En cours</span>' : ''}${p.importee ? '<span class="mp-badge copie">Importée</span>' : p.copie ? '<span class="mp-badge copie">Copie</span>' : ''}</div>
      <div class="mp-etape">${esc(ligneResume(p) || 'Pas commencée')} · ${esc(quand(p.maj))}</div>
      <div class="mp-actions">
        <button type="button" class="btn small go" data-menu="reprendre" data-id="${p.id}">${estActive && ctx.enJeu ? 'Y retourner' : p.resume && p.resume.fini ? 'Revoir' : 'Continuer'}</button>
        <button type="button" class="btn small" data-menu="copier" data-id="${p.id}">Dupliquer</button>
        <button type="button" class="btn small" data-menu="exporter" data-id="${p.id}" title="Un fichier à transférer sur un autre appareil">📤 Exporter</button>
        <button type="button" class="btn small danger" data-menu="supprimer" data-id="${p.id}" aria-label="Supprimer ${esc(p.titre)}"${estActive && ctx.enJeu ? ' disabled title="Partie en cours"' : ''}>✕</button>
      </div>
    </div>`;
  };
  const groupes = Object.keys(GENRES).map(g => {
    const ps = partiesDuGenre(g).filter(p => !estVide(p));   // une partie vide (rien de pigé) n'est pas une partie à reprendre
    return ps.length ? `<div class="menu-groupe"><div class="menu-groupe-t">${GENRES[g].ico} ${esc(GENRES[g].nom)} · ${ps.length}</div>${ps.map(ligne).join('')}</div>` : '';
  }).join('');
  return `<section class="menu-parties" tabindex="-1" aria-labelledby="menuPartiesT"><h2 id="menuPartiesT" class="menu-parties-t">Parties · ${ix.parties.filter(p => !estVide(p)).length}</h2>${groupes}
      <div class="menu-transfert">
        <button type="button" class="btn small" data-menu="importer" title="Une partie exportée d'un autre appareil">📁 Importer une partie</button>
        <input type="file" class="menu-fichier" accept=".json,application/json" hidden>
        <span class="menu-transfert-mot" role="status"></span>
      </div>
    </section>
    <section class="menu-synchro" tabindex="-1" aria-labelledby="menuSynchroT">
      <h2 class="menu-parties-t" id="menuSynchroT">D'un appareil à l'autre</h2>
      <div class="menu-synchro-corps">${synchroHtml()}</div>
    </section>`;
}

function dessiner(m) {
  const ctx = ctxCourant;
  const active = partieActive();
  const pied = (...avant) => `<nav class="menu-pied" aria-label="Réglages">
      ${avant.join('')}
      <button type="button" class="menu-pied-lien" data-menu="options">Options</button>
      <button type="button" class="menu-pied-lien" data-menu="regles">Règles</button>
      <span class="menu-version">${esc(VERSION)}</span>
    </nav>`;
  if (ctx.enJeu) {
    m.innerHTML = `<div class="menu-feuille">
        <header class="menu-tete">
          <div class="menu-logo">CAP <b>82-0</b></div>
          <div class="menu-sous">Pause.</div>
        </header>
        <button type="button" class="menu-continuer" data-menu="continuer">
          <span class="mc-mot">Retour à la partie</span>
          ${active ? `<span class="mc-quoi">${GENRES[active.genre] ? GENRES[active.genre].ico : ''} ${esc(active.titre)}${ligneResume(active) ? ' · ' + esc(ligneResume(active)) : ''}</span>` : ''}
        </button>
        ${pied()}
        ${partiesHtml(ctx)}
        <button type="button" class="btn menu-quitter" data-menu="titre">Quitter vers le titre</button>
      </div>`;
    return;
  }
  const affiches = lesAffiches(ctx);
  m.innerHTML = `<div class="menu-ecran">
      <header class="menu-tete"><h1 class="menu-logo">CAP <b>82-0</b></h1></header>
      <section class="placards" aria-label="Modes">${affiches.map((a, i) => afficheHtml(a, i, affiches.length)).join('')}</section>
      <div class="placards-points" aria-hidden="true">${affiches.map(() => '<i></i>').join('')}</div>
      ${consigneHtml(aProteger())}
      ${pied(`<button type="button" class="menu-pied-lien" data-menu="parties">Parties · ${lireIndex().parties.filter(p => !estVide(p)).length}</button>`, '<button type="button" class="menu-pied-lien" data-menu="synchro">Synchro</button>')}
    </div>
    <div class="menu-feuille">${partiesHtml(ctx)}</div>`;
  suivreLeRail(m);
  // LA MISE À JOUR (js/mise-a-jour.js) : une version neuve déjà prise s'applique dès le titre.
  appliquerAuTitre();
}

/* Une façon de jouer le match se choisit : son affiche seule se redessine, le rail ne bouge pas. */
function choisirLaFacon(m, f) {
  facon = f;
  const a = lesAffiches(ctxCourant), i = a.findIndex(x => x.id === 'match');
  m.querySelector('.placard[data-affiche="match"]').outerHTML = afficheHtml(a[i], i, a.length);
  m.querySelector(`[data-facon="${f}"]`).focus({ preventScroll: true });
}

function gesteDuMenu(m, b) {
  const ctx = ctxCourant, quoi = b.dataset.menu, id = b.dataset.id;
  if (quoi === 'continuer') ctx.continuer();
  else if (quoi === 'titre') { fermerMenu(); if (ctx.titre) ctx.titre(); else afficherMenu({ ...ctx, enJeu: false }); }
  else if (quoi === 'reprendre') { if (ctx.enJeu && id === lireIndex().actif) ctx.continuer(); else ctx.reprendre(id); }
  else if (quoi === 'nouvelle') ctx.nouvelle(b.dataset.genre);
  else if (quoi === 'rogue' || quoi === 'beta') ctx[quoi].ouvrir();
  else if (quoi in FACONS) ctx[quoi]();
  else if (quoi === 'options') ctx.options();
  else if (quoi === 'regles') ctx.regles();
  else if (quoi === 'installer' || quoi === 'consigne-fermer') {
    // Installer ou fermer : la ligne part. Fermée, elle ne revient plus ; installée, le jeu s'ouvre hors de l'onglet.
    if (quoi === 'installer') installer(); else fermerLaConsigne();
    const c = m.querySelector('.menu-consigne');
    if (c) c.remove();
  }
  else if (quoi === 'parties' || quoi === 'synchro') { const ou = m.querySelector(`.menu-${quoi}`); ou.scrollIntoView({ block: 'start' }); ou.focus({ preventScroll: true }); }   // le clavier et le lecteur d'écran y arrivent aussi
  else if (quoi === 'copier') { copier(id); dessiner(m); }
  else if (quoi === 'exporter') { const f = exporter(id); if (f) dire(m, livrer(f.nom, f.texte)); }
  else if (quoi === 'importer') m.querySelector('.menu-fichier').click();
  else if (quoi === 'supprimer') {
    if (b.dataset.confirme !== '1') {
      const nom = b.getAttribute('aria-label');   // l'étiquette suit ce que le bouton dit : la confirmation s'entend aussi
      b.dataset.confirme = '1'; b.textContent = 'Supprimer ?'; b.setAttribute('aria-label', `${nom} ? Appuie encore pour confirmer`);
      setTimeout(() => { if (b.isConnected) { b.dataset.confirme = ''; b.textContent = '✕'; b.setAttribute('aria-label', nom); } }, 2500);
      return;
    }
    supprimer(id); dessiner(m);
  }
}
/* Le mot du transfert, sous les boutons ; vide, rien ne se voit. */
const dire = (m, mot) => { const s = m.querySelector('.menu-transfert-mot'); if (s) s.textContent = mot || ''; };
