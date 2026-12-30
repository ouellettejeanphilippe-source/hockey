/*
 * LES BUTS DU ROGUE EN REPRISE (JP, 30 déc. 2026, sur carte : « Toute seule, à chaque but » ; « Oui, la faute selon les cotes »).
 *
 * Le match est déjà joué quand le direct commence : sa feuille part ici, chaque but devient une FICHE DE TOURNAGE en texte pur,
 * un fil à part (js/mise-en-scene-fil.js) les tourne dans l'ordre pendant que le match roule, et js/sur-glace.js montre la
 * prise. Rien ne remonte à la feuille, à la run ni au dé du moteur — scripts/check_reprises.mjs.
 *
 * LE GESTE EST CELUI DE LA PHRASE DU SOMMAIRE (`gesteDuBut`, js/recit.js) : ses preuves partent dans la fiche, et la prise les
 * montre toutes ou ne se montre pas (js/mise-en-scene.js). L'endroit est le point du but sur la glace du sommaire (js/glace.js).
 * LA FAUTE est tirée selon les cotes de défense de ceux qui étaient sur la glace : le faible se fait prendre plus souvent, le bon
 * à l'occasion. Le reste du temps, c'est l'attaquant qui est allé le chercher.
 */
import { lireLeJoueur } from './cotes-sur-100.js';
import { BLEUE, LIGNE_BUT, W, parametresDuPatineur, parametresDuGardien } from './physique.js';
import { positionDuTir, LARGEUR, LONGUEUR } from './glace.js';
import { alluresDuClub } from './glace-allures.js';
import { etiquette, roles } from './mise-en-scene.js';
import { gesteDuBut, recitDeBut } from './recit.js';
import { adverse, borne, estD, generateur, nomCourt } from './util.js';

const PATIENCE = 2500;   // ms : la bannière du but attend sa prise jusque-là, puis le match repart sans elle
/* `part` : la chance d'une faute devant cinq défenseurs moyens (cote 10) ; `pente` : ce qu'un point de défense change au poids ; `special` : en avantage, la boîte est débordée plus que fautive. */
const FAUTE = { part: 0.4, pente: 0.16, bornes: [0.15, 0.75], special: 0.5 };
/* Le but de prolongation a ses propres mots (« donne la victoire aux siens ») : l'accord du trio dit alors comment il est venu. */
const EN_PROLONGATION = { sortie: ['course'], rebonds: ['retour'], filet: ['contour'], pointe: ['ecran'], tir: ['enclave'], echec: ['revirement'] };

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
  const nb = b.an ? [5, 4] : b.dn ? [4, 5] : b.instant >= 60 && !f.otLongue ? [3, 3] : [b.pour?.length === 6 ? 6 : 5, b.desert ? 6 : 5];   // six patineurs : le gardien est au banc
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

/* La faute, ou pas, et celui qui la fait : le poids de chacun selon sa défense. Une rondelle volée a toujours son perdant. */
function laFaute(b, preuves, contre, defense, de) {
  const poids = contre.map(p => Math.exp((10 - defense(p)) * FAUTE.pente)), somme = poids.reduce((s, y) => s + y, 0);
  let x = de() * somme;
  const qui = contre[Math.max(0, poids.findIndex(y => (x -= y) < 0))], part = FAUTE.part * somme / poids.length * (b.an || b.dn ? FAUTE.special : 1);
  return { qui, faute: de() < borne(part, ...FAUTE.bornes) || preuves.includes('revirement') || preuves.includes('vole') };
}

/**
 * La fiche de tournage d'un but. `tous(p)` : les joueurs de sa saison (le shard, déjà chargé). null : un but des tirs de barrage
 * n'a pas de reprise.
 */
export function ficheDuBut(f, b, tous, tags = { A: 'A', B: 'B' }) {
  if (b.fusillade || !b.marqueur || !f.alignes) return null;
  const cle = `${b.marqueur.id}|${b.instant.toFixed(3)}`, de = generateur(cle), pos = positionDuTir({ type: 'but', cote: b.cote, instant: b.instant, but: b });
  const lu = p => lireLeJoueur(p, tous(p)), { pour, contre, puniPour, puniContre } = surLaGlace(f, b), at = b.cote, df = adverse(at);
  const periode = Math.floor(b.instant / 20) + 1, sens = (at === 'A') === (Math.min(periode, 4) !== 2) ? 1 : -1;
  // le point du sommaire, à la taille de la patinoire de Sur glace : `u` jusqu'à la bleue, `v` jusqu'à la bande
  const point = [(sens > 0 ? LONGUEUR - 11 - pos.x : pos.x - 11) * (LIGNE_BUT - BLEUE) / 64, (pos.y - LARGEUR / 2) * sens * W / LARGEUR];
  point[0] = borne(point[0], 1.6, 14.2);
  const preuves = gesteDuBut(b)?.preuves || (b.passeurs.length && EN_PROLONGATION[b.acc]) || [];
  const { faute, qui } = laFaute(b, preuves, contre, p => lu(p).defense, de);
  const club = (cote, l, G) => {
    let av = 0, d = 0;
    return {
      tag: tags[cote],
      patineurs: l.map(p => ({ id: p.id, visage: p.id, nom: nomCourt(p.n), poste: estD(p) ? 'D' : ['AG', 'C', 'AD'][av++ % 3], cote: estD(p) ? ['DG', 'DD'][d++ % 2] : null, p: parametresDuPatineur(lu(p)) })),
      gardien: G && { nom: nomCourt(G.n), visage: G.id, p: parametresDuGardien(lu(G)) },
    };
  };
  return {
    cle, at, point, preuves, faute, sorti: { [at]: pour.length > 5, [df]: !!b.desert }, punis: { [at]: puniPour.map(p => p.id), [df]: puniContre.map(p => p.id) }, periode, prolongation: b.instant >= 60, series: !!f.otLongue,
    pointage: Object.fromEntries(['A', 'B'].map(c => [c, f.buts.filter(x => x.cote === c && x.instant < b.instant).length])), reste: Math.floor(Math.max(0, (b.instant >= 60 && !f.otLongue ? 65 - b.instant : 20 - b.instant % 20)) * 60 + 1e-6) - 0.5,   // l'heure du sommaire (`tempsRestant`)
    clubs: { [at]: club(at, [...pour, ...puniPour], f[`gardien${at}`]), [df]: club(df, [...contre, ...puniContre], b.gardien || f[`gardien${df}`]) }, pour: pour.map(p => p.id), contre: contre.map(p => p.id),
    chaine: [...b.passeurs].reverse().concat(b.marqueur).map(p => p.id), fautif: qui.id,
  };
}

/**
 * Les reprises d'un match qui commence : `montrer(but)` promet de rendre la main une fois la reprise vue (ou tout de suite,
 * quand elle n'est pas prête ou n'existe pas) ; `fermer()` arrête de tourner. `shard(saison)` : ses joueurs, à charger.
 */
export function preparerLesReprises({ feuille: f, A, B, ctx, shard, tagCourt }) {
  const clubs = { A, B }, code = c => (clubs[c].isPlayer ? 'YOU' : clubs[c].tag), tags = { A: tagCourt(A), B: tagCourt(B) }, saisons = new Map(), prises = new Map(), fiches = new Map(), attente = new Map();
  let fil = null, ferme = false;
  const livrer = (n, prise) => { prises.set(n, prise); attente.get(n)?.(prise); attente.delete(n); suivant(n + 1); };
  // UN BUT À LA FOIS : sa fiche s'écrit quand le fil est libre
  function suivant(n) {
    if (ferme || n >= f.buts.length) return;
    const fiche = ficheDuBut(f, f.buts[n], p => saisons.get(p.s), tags);
    if (fiche) { fiches.set(n, fiche); fil.postMessage({ n, fiche }); } else livrer(n, null);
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
      const n = f.buts.indexOf(b), fiche = fiches.get(n);
      if (n < 0 || ferme && !prises.has(n)) return;
      const prise = prises.has(n) ? prises.get(n) : await Promise.race([new Promise(ok => attente.set(n, ok)), new Promise(ok => setTimeout(ok, PATIENCE, null))]), jeu = prise && await glace;
      if (!jeu) return;
      const habits = new Map(await Promise.all(tous.map(async p => [String(p.id), (await alluresDuClub(p.s, p.t))(p)])));
      await jeu.montrerLeBut(duJeu, { ...prise, roles, habits, mot: etiquette(fiche), faute: fiche.faute, vedette: fiche.faute ? `${adverse(b.cote)}:${fiche.fautif}` : `${b.cote}:${b.marqueur.id}`, titre: b.marqueur.n, dit: recitDeBut(b), but: b.cote,
        affiche: { A: { club: code('A'), saison: saison('A') }, B: { club: code('B'), saison: saison('B') }, domicile: B.isPlayer ? 'eux' : 'toi' } });
    },
  };
}
