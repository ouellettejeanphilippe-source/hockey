/*
 * LES BUTS DU ROGUE EN REPRISE (JP, 30 déc. 2026, sur carte : « Toute seule, à chaque but » ; « Oui, la faute selon les cotes »).
 *
 * Le match est déjà joué quand le direct commence : sa feuille part ici, chaque but devient une FICHE DE TOURNAGE en texte pur,
 * un fil à part (js/mise-en-scene-fil.js) les tourne dans l'ordre pendant que le match roule, et js/sur-glace.js montre la
 * prise. Rien ne remonte à la feuille, à la run ni au dé du moteur — scripts/check_reprises.mjs.
 *
 * LA SORTE DE BUT vient de ce que la feuille en dit : sa phrase (`recitDeBut`, la même que le sommaire), l'accord du trio,
 * l'avantage. LA FAUTE est tirée selon les cotes de défense de ceux qui étaient sur la glace : le faible se fait prendre plus
 * souvent, le bon à l'occasion. Le reste du temps, c'est l'attaquant qui est allé le chercher.
 */
import { lireLeJoueur } from './cotes-sur-100.js';
import { parametresDuPatineur, parametresDuGardien } from './physique.js';
import { positionDuTir, ZONES } from './glace.js';
import { alluresDuClub } from './glace-allures.js';
import { GENRES, roles } from './mise-en-scene.js';
import { adverse, borne, estD, generateur, nomCourt } from './util.js';

const PIED = 0.3048, PATIENCE = 2500;   // ms : la bannière du but attend sa prise jusque-là, puis le match repart sans elle
/* La phrase du but dit parfois tout : ces sortes-là passent avant le dé de la faute. */
const DU_TEXTE = [
  [/retour|cueille/, 'retour'], [/dévi|ricoche/, 'deviation'], [/revirement|volé/, 'perdue'], [/échappée|de vitesse|en trombe/, 'vitesse'],
];
const DU_GESTE = [
  [/feinte|déjoue|faufile|contourne|déborde|attire|patiente|revers/, 'feinte'], [/mêlée|cohue|acharne|pince|rondelle libre|sur la bande/, 'bataille'],
  [/séquence|passes|triangle|transversale|réception/, 'passes'], [/lucarne|boulet|canonne|poignet|vise|frappé|barre|petit côté/, 'tir'],
];
const DE_L_ACCORD = { filet: ['deviation', 'retour', 'bataille'], rebonds: ['retour', 'bataille'], echec: ['bataille', 'perdue'], energie: ['bataille', 'perdue'], trappe: ['perdue', 'vitesse'], sortie: ['vitesse', 'passes'], tir: ['tir', 'passes'], pointe: ['deviation', 'tir'] };
/* `part` : la chance d'une faute devant cinq défenseurs moyens (cote 10) ; `pente` : ce qu'un point de défense change au poids ; `special` : en avantage, la boîte est débordée plus que fautive. */
const FAUTE = { part: 0.4, pente: 0.16, bornes: [0.15, 0.75], special: 0.5 };

const uniques = l => [...new Map(l.filter(Boolean).map(p => [p.id, p])).values()];
/* `n` patineurs de la liste, `devant` d'abord (un changement à la volée peut les avoir sortis de la feuille). */
function patineurs(liste, devant, n) {
  const t = uniques([...devant, ...liste]), nD = Math.max(n === 3 ? 1 : 2, devant.filter(estD).length);
  const pris = [...devant, ...t.filter(p => estD(p) && !devant.includes(p)).slice(0, nD - devant.filter(estD).length)];
  return uniques([...pris, ...t.filter(p => !estD(p)), ...t]).slice(0, n);
}

/* Qui était sur la glace : la feuille le dit à forces égales ; en avantage, les alignements, sans les punis. */
function surLaGlace(f, b) {
  const autre = adverse(b.cote), auteurs = uniques([b.marqueur, ...b.passeurs]);
  const nb = b.an ? [5, 4] : b.dn ? [4, 5] : b.instant >= 60 && !f.otLongue ? [3, 3] : [5, b.desert ? 6 : 5];
  const auCachot = cote => f.punitions.filter(p => p.cote === cote && p.instant < b.instant && p.fin >= b.instant).map(p => p.joueur);
  const banc = cote => {
    const l = f.alignes[cote].filter(p => p && !auCachot(cote).includes(p)), av = l.filter(p => !estD(p)), de = l.filter(estD), g = generateur(`${b.instant}|${cote}`);
    const k = Math.max(0, av.findIndex(p => p.id === b.marqueur.id)), trio = cote === b.cote ? Math.floor(k / 3) : Math.floor(g() * 3), paire = Math.floor(g() * 2);
    return [...av.slice(trio * 3, trio * 3 + 3), ...de.slice(paire * 2, paire * 2 + 2), ...av, ...de];
  };
  const pour = patineurs([...(b.pour || []), ...banc(b.cote)], auteurs, nb[0]), contre = patineurs([...(b.contre || []), ...banc(autre)], [], nb[1]);
  // le puni de la feuille ; à défaut (une majeure, une infériorité héritée), le premier qui n'est pas sur la glace
  const puni = (cote, l, moins) => (moins ? uniques([...auCachot(cote), ...f.alignes[cote]]).filter(p => !l.includes(p)).slice(0, 1) : []);
  return { pour, contre, puniPour: puni(b.cote, pour, b.dn), puniContre: puni(autre, contre, b.an) };
}

/* La sorte de but et celui qu'on montre : le fautif (`fautif`), ou l'attaquant qui est allé le chercher (`heros`). */
function laSorte(b, pos, contre, defense, de) {
  const texte = pos.texte || '', passes = b.passeurs.length, lu = l => l.find(([r]) => r.test(texte))?.[1], poids = contre.map(p => Math.exp((10 - defense(p)) * FAUTE.pente));
  const tirer = l => { let x = de() * l.reduce((s, y) => s + y, 0); return Math.max(0, l.findIndex(y => (x -= y) < 0)); };
  // le retour et la déviation demandent un premier tireur : sans passe, c'est la bataille ; devant un filet désert, un tir
  const jouable = g => (b.desert ? 'tir' : (g === 'retour' || g === 'deviation') && !passes ? 'bataille' : g === 'passes' && !passes ? 'tir' : g);
  let genre = lu(DU_TEXTE);
  if (!genre) {
    const p = FAUTE.part * poids.reduce((s, y) => s + y, 0) / poids.length * (b.an || b.dn ? FAUTE.special : 1);
    if (de() < borne(p, ...FAUTE.bornes)) genre = pos.zone === 'echappee' ? 'vitesse' : !passes && de() < 0.5 ? 'perdue' : 'place';
    else { const l = DE_L_ACCORD[b.acc] || ['passes', 'tir', 'feinte', 'bataille']; genre = b.special ? 'passes' : lu(DU_GESTE) || l[Math.floor(de() * l.length)]; }
  }
  return { genre: jouable(genre), qui: contre[tirer(poids)] };
}

/**
 * Les fiches de tournage d'un but, la bonne d'abord ; les suivantes sont le plan B, quand la première n'a pas de prise.
 * `tous(p)` : les joueurs de sa saison (le shard, déjà chargé). null : un but des tirs de barrage n'a pas de reprise.
 */
export function fichesDuBut(f, b, tous, tags = { A: 'A', B: 'B' }) {
  if (b.fusillade || !b.marqueur || !f.alignes) return null;
  const cle = `${b.marqueur.id}|${b.instant.toFixed(3)}`, de = generateur(cle), pos = positionDuTir({ type: 'but', cote: b.cote, instant: b.instant, but: b }), Z = ZONES[pos.zone];
  const lu = p => lireLeJoueur(p, tous(p)), { pour, contre, puniPour, puniContre } = surLaGlace(f, b), at = b.cote, df = adverse(at);
  const { genre, qui } = laSorte(b, pos, contre, p => lu(p).defense, de);
  const club = (cote, l, G) => {
    let av = 0, d = 0;
    return {
      tag: tags[cote],
      patineurs: l.map(p => ({ id: p.id, visage: p.id, nom: nomCourt(p.n), poste: estD(p) ? 'D' : ['AG', 'C', 'AD'][av++ % 3], cote: estD(p) ? ['DG', 'DD'][d++ % 2] : null, p: parametresDuPatineur(lu(p)) })),
      gardien: G && { nom: nomCourt(G.n), visage: G.id, p: parametresDuGardien(lu(G)) },
    };
  };
  const chaine = [...b.passeurs].reverse().concat(b.marqueur).map(p => p.id).slice(-3);
  const base = {
    cle, at, zone: pos.zone, u: Z.u.map(x => x * PIED), v: Z.v.map(x => x * PIED), cote: pos.cote, course: pos.zone === 'echappee' || b.acc === 'sortie', desert: !!b.desert, punis: { [at]: puniPour.map(p => p.id), [df]: puniContre.map(p => p.id) },
    periode: Math.floor(b.instant / 20) + 1, prolongation: b.instant >= 60, series: !!f.otLongue,
    pointage: Object.fromEntries(['A', 'B'].map(c => [c, f.buts.filter(x => x.cote === c && x.instant < b.instant).length])), reste: Math.max(1, (b.instant >= 60 && !f.otLongue ? 65 - b.instant : 20 - b.instant % 20) * 60 + 2),
    clubs: { [at]: club(at, [...pour, ...puniPour], f[`gardien${at}`]), [df]: club(df, [...contre, ...puniContre], b.gardien || f[`gardien${df}`]) }, pour: pour.map(p => p.id), contre: contre.map(p => p.id), chaine, fautif: qui.id,
  };
  // LE PLAN B : le même but raconté plus simplement, sans rien dire que la glace n'aurait pas montré
  return [...new Set([genre, genre === 'passes' || !b.passeurs.length ? 'tir' : 'passes', 'vitesse', 'place'])].map(g => ({ ...base, cle: `${cle}|${g}`, genre: g }));
}

/* Le mot de la bande : qui a fait le but, qui l'a servi, et celui que la reprise montre. */
function legende(b, prise) {
  const { mot, faute } = GENRES[prise.genre], heros = prise.genre === 'bataille' && b.passeurs[0] ? b.passeurs[0].id : b.marqueur.id;
  return { mot, faute: !!faute, vedette: faute ? `${adverse(b.cote)}:${prise.fautif}` : `${b.cote}:${heros}` };
}

/**
 * Les reprises d'un match qui commence : `montrer(but)` promet de rendre la main une fois la reprise vue (ou tout de suite,
 * quand elle n'est pas prête ou n'existe pas) ; `fermer()` arrête de tourner. `shard(saison)` : ses joueurs, à charger.
 */
export function preparerLesReprises({ feuille: f, A, B, ctx, shard, tagCourt }) {
  const clubs = { A, B }, code = c => (clubs[c].isPlayer ? 'YOU' : clubs[c].tag), tags = { A: tagCourt(A), B: tagCourt(B) }, saisons = new Map(), prises = new Map(), attente = new Map();
  let fil = null, ferme = false;
  const livrer = (n, prise) => { prises.set(n, prise); attente.get(n)?.(prise); attente.delete(n); suivant(n + 1); };
  // UN BUT À LA FOIS : sa fiche s'écrit quand le fil est libre
  function suivant(n) {
    if (ferme || n >= f.buts.length) return;
    const fiches = fichesDuBut(f, f.buts[n], p => saisons.get(p.s), tags);
    if (fiches) fil.postMessage({ n, fiches }); else livrer(n, null);
  }
  const tous = uniques([...f.alignes.A, ...f.alignes.B, f.gardienA, f.gardienB, ...f.buts.flatMap(b => [b.gardien, b.marqueur, ...b.passeurs, ...(b.pour || []), ...(b.contre || [])])]);
  Promise.all([...new Set(tous.map(p => p.s))].map(async s => saisons.set(s, (await shard(s)).players))).then(() => {
    if (ferme) return;
    fil = new Worker(new URL('./mise-en-scene-fil.js', import.meta.url), { type: 'module' });
    fil.onmessage = ({ data }) => livrer(data.n, data.prise);
    fil.onerror = () => fermer();
    suivant(0);
  }).catch(() => fermer());   // une saison hors ligne, un vieux navigateur : le match se regarde sans reprise
  const glace = import('./sur-glace.js').catch(() => null);
  function fermer() { ferme = true; fil?.terminate(); fil = null; for (const rendre of attente.values()) rendre(null); attente.clear(); }
  const saison = c => clubs[c].season || ctx.saisons.at(-1), qui = x => (x === code('A') || x === tags.A ? A : B);
  const duJeu = {
    ...ctx, band: x => ctx.band(qui(x).tag, qui(x)), logo: (x, taille) => ctx.logo(qui(x).tag, taille, qui(x)), nom: x => ctx.teamShort(qui(x)), ecusson: x => (qui(x).isPlayer ? 'YOU' : ctx.ecusson(qui(x).tag, qui(x).season)),
  };
  return {
    fermer,
    async montrer(b) {
      const n = f.buts.indexOf(b);
      if (n < 0 || ferme && !prises.has(n)) return;
      const prise = prises.has(n) ? prises.get(n) : await Promise.race([new Promise(ok => attente.set(n, ok)), new Promise(ok => setTimeout(ok, PATIENCE, null))]), jeu = prise && await glace;
      if (!jeu) return;
      const habits = new Map(await Promise.all(tous.map(async p => [String(p.id), (await alluresDuClub(p.s, p.t))(p)])));
      await jeu.montrerLeBut(duJeu, { ...prise, roles, ...legende(b, prise), habits, titre: b.marqueur.n, dit: b.passeurs.length ? `${b.passeurs.length > 1 ? 'Passes' : 'Passe'} : ${b.passeurs.map(p => nomCourt(p.n)).join(', ')}` : 'Sans aide', but: b.cote,
        affiche: { A: { club: code('A'), saison: saison('A') }, B: { club: code('B'), saison: saison('B') }, domicile: B.isPlayer ? 'eux' : 'toi' } });
    },
  };
}
