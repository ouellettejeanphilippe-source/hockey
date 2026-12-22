/*
 * LA MAIN QUI SE BLOQUE, LES RÈGLES À L'ESSAI (22 déc. 2026 ; JP, 21 déc., après la revue jouée du Rogue bêta). Chaque règle se pose
 * par la porte de mesure du moteur (js/combat.js `ESSAI`), pour les deux clubs, sans toucher au jeu. `ESSAI_MAIN=<nom>` la pose dès
 * l'import : `NODE_OPTIONS=--import=./scripts/lib/essai_main.mjs` la fait suivre jusque dans les fils de scripts/mesure_run.mjs.
 *
 * DEPUIS LE 22 DÉC. 2026, LA RÈGLE A EST AU JEU (js/combat.js `REGLE.COUVRIR`, `REGLE.PIGE_CIBLEE`) : `jeu` la mesure telle quelle ;
 * toutes les autres partent de la règle d'avant (les deux réglages éteints), `base` comprise, et `couvrelegere` y rejoue A par le harnais.
 *
 *   jp        à la fin d'un arrêt, les cartes de ta main qui ne s'y jouaient pas retournent sous le paquet, sauf deux que tu gardes
 *             (le robot garde celles qui se jouent au plus de moments) ;
 *   jpniveau  la même, les deux gardées de plus haut niveau (celle de scripts/mesure_revue_jouee.mjs, PR #662) ;
 *   cible     à un arrêt sans carte jouable, tu piges la première carte de ton paquet qui s'y joue (la plus vieille de ta main va à
 *             la défausse si la main est à sept) ;
 *   jusqua3   à un arrêt sans carte jouable, tu piges une carte à la fois, jusqu'à trois, jusqu'à en tenir une qui s'y joue ; les
 *             autres vont à la défausse ;
 *   echange   à un arrêt sans carte jouable, ta plus vieille carte va à la défausse et tu en piges une, une fois.
 */
import { ESSAI, REGLE, CARTES } from '../../js/combat.js';
import { COMBAT_MOTEUR as MOTEUR } from '../../js/sim.js';

const COTES = ['A', 'B'];
export const jouables = (x, c) => new Set(x.m[c].options.filter(o => o.sorte === 'carte').map(o => o.carte.id));
const melanger = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(MOTEUR.de() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/* Une carte du dessus du paquet (la défausse rebrassée s'il est vide), ou null. */
function tirer(S) {
  if (!S.pioche.length) { S.pioche = melanger(S.defausse); S.defausse = []; }
  return S.pioche.length ? S.pioche.pop() : null;
}
const maudite = c => (CARTES[c.cle] || {}).sorte === 'maudite';
/* Place dans la main : à sept, la plus vieille qui ne se joue pas ici va à la défausse. */
function fairePlace(S, ici) {
  if (!(REGLE.MAIN_MAX > 0) || S.main.length < REGLE.MAIN_MAX) return true;
  const k = S.main.findIndex(c => !ici.has(c.id) && !maudite(c));
  if (k < 0) return false;
  const j = S.main.splice(k, 1)[0]; S.defausse.push(j); COMPTE.jetees.push({ c: S.c, cle: j.cle });
  return true;
}
const parMoments = (a, b) => ((CARTES[b.cle] || {}).moments || []).length - ((CARTES[a.cle] || {}).moments || []).length || ((CARTES[b.cle] || {}).niveau || 0) - ((CARTES[a.cle] || {}).niveau || 0);
const parNiveau = (a, b) => ((CARTES[b.cle] || {}).niveau || 0) - ((CARTES[a.cle] || {}).niveau || 0);

export const COMPTE = { renvoyees: 0, pigees: 0, defaussees: 0, jetees: [] };
function sousLePaquet(tri) {
  return (M, x) => {
    for (const c of COTES) {
      const S = M[c], ici = jouables(x, c);
      const hors = S.main.filter(k => !ici.has(k.id)).sort(tri);
      const parties = new Set(hors.slice(2));
      if (parties.size) { S.main = S.main.filter(k => !parties.has(k)); S.pioche.unshift(...parties); COMPTE.renvoyees += parties.size; }
    }
  };
}
export const VARIANTES = {
  base: {},
  jp: { apres: sousLePaquet(parMoments) },
  jpniveau: { apres: sousLePaquet(parNiveau) },
  cible: { arret: (M, x, refaire) => {
    for (const c of COTES) {
      const S = M[c];
      if (jouables(x, c).size) continue;
      if (!S.pioche.length) { S.pioche = melanger(S.defausse); S.defausse = []; }
      for (let i = S.pioche.length - 1; i >= 0; i--) {
        const k = S.pioche[i];
        S.main.push(k); refaire(c);
        if (jouables(x, c).has(k.id)) {
          S.pioche.splice(i, 1); COMPTE.pigees++;
          if (REGLE.MAIN_MAX > 0 && S.main.length > REGLE.MAIN_MAX) { S.main.pop(); const ici = jouables(x, c); fairePlace(S, ici); S.main.push(k); COMPTE.defaussees++; refaire(c); }
          break;
        }
        S.main.pop(); refaire(c);
      }
    }
  } },
  jusqua3: { arret: (M, x, refaire) => {
    for (const c of COTES) {
      const S = M[c];
      for (let n = 0; n < 3 && !jouables(x, c).size; n++) {
        if (!fairePlace(S, jouables(x, c))) break;
        const k = tirer(S); if (!k) break;
        S.main.push(k); refaire(c); COMPTE.pigees++;
        if (!jouables(x, c).has(k.id)) { S.main.splice(S.main.indexOf(k), 1); S.defausse.push(k); COMPTE.defaussees++; refaire(c); }
      }
    }
  } },
  echange: { arret: (M, x, refaire) => {
    for (const c of COTES) {
      const S = M[c];
      if (jouables(x, c).size) continue;
      const k = S.main.findIndex(y => !maudite(y));
      const nouvelle = tirer(S);
      if (k >= 0) { S.defausse.push(S.main.splice(k, 1)[0]); COMPTE.defaussees++; }
      if (nouvelle) { S.main.push(nouvelle); COMPTE.pigees++; }
      refaire(c);
    }
  } },
};
/*
 * LE PAQUET COUVRE CHAQUE MOMENT : au coup d'envoi, pour chaque moment de hockey dont ton paquet n'a aucune carte, une carte de ce
 * moment entre au paquet du match (la générale de la banque d'abord, sans condition ; sinon une de club), mêlée à la pioche.
 */
// La fin serrée se couvre des deux côtés du pointage (`finserree+` quand tu mènes, `finserree-` quand tu tires de l'arrière).
const MOMENTS = ['ouverture', 'mi', 'avantage', 'desavantage', 'reponse', 'clou', 'zone', 'tenir', 'garder', 'coup', 'finserree+', 'finserree-', 'derniere', 'prolongation', 'echappee'];
const couvre = (cle, g) => ((CARTES[cle] || {}).moments || []).some(m => m === g || m.replace(/[+-]$/, '') === g || (/[+-]$/.test(g) && m === g.slice(0, -1)));
// D'abord une carte qui revient au paquet (pas « une fois »), sans condition, sans badge à porter, la générale avant celle de club.
const rangDe = k => { const c = CARTES[k]; return (c.usage === 'unefois' ? 8 : 0) + (c.sorte === 'cond' ? 4 : 0) + (c.badges ? 2 : 0) + (c.etage === 'generale' ? 0 : c.etage === 'club' ? 1 : 3); };
export const COUVERTURE = Object.fromEntries(MOMENTS.map(g => [g, Object.keys(CARTES).filter(k => CARTES[k].sorte !== 'maudite' && couvre(k, g)).sort((a, b) => rangDe(a) - rangDe(b))[0] || null]));
function couvrir(M, { legere = false, cotes = COTES } = {}) {
  if (M._couvert) return; M._couvert = true;
  for (const c of cotes) {
    const S = M[c], tout = [...S.main, ...S.pioche, ...S.defausse];
    MOMENTS.forEach((g, i) => {
      const cle = COUVERTURE[g];
      // Une carte « une fois » ne couvre pas son moment : jouée, il redevient vide.
      // `legere` : une carte « une fois » couvre aussi son moment (moins de cartes ajoutées, le moment redevient vide une fois jouée).
      if (!cle || tout.some(k => couvre(k.cle, g) && (legere || CARTES[k.cle].usage !== 'unefois'))) return;
      const k = { id: `${c}couv${i}`, cle }; tout.push(k);
      S.pioche.splice(Math.floor(MOTEUR.de() * (S.pioche.length + 1)), 0, k); COMPTE.ajoutees = (COMPTE.ajoutees || 0) + 1;
    });
  }
}
VARIANTES.couvre = { arret: (M, x, refaire) => { if (!M._couvert) { couvrir(M); refaire('A'); refaire('B'); } } };
/* La pige ciblée qui cherche aussi dans la défausse (la carte trouvée en sort). */
function cibleLarge(M, x, refaire, cotes = COTES) {
  for (const c of cotes) {
    const S = M[c];
    if (jouables(x, c).size) continue;
    let trouve = false;
    for (const L of [S.pioche, S.defausse]) {
      for (let i = L.length - 1; i >= 0 && !trouve; i--) {
        const k = L[i];
        S.main.push(k); refaire(c);
        if (jouables(x, c).has(k.id)) {
          L.splice(i, 1); COMPTE.pigees++; trouve = true;
          if (REGLE.MAIN_MAX > 0 && S.main.length > REGLE.MAIN_MAX) { S.main.pop(); fairePlace(S, jouables(x, c)); S.main.push(k); COMPTE.defaussees++; refaire(c); }
        } else { S.main.pop(); refaire(c); }
      }
      if (trouve) break;
    }
  }
}
VARIANTES.ciblelarge = { arret: cibleLarge };
VARIANTES.couvrelarge = { arret: (M, x, refaire) => { if (!M._couvert) { couvrir(M); refaire('A'); refaire('B'); } cibleLarge(M, x, refaire); } };
VARIANTES.couvrelegere = { arret: (M, x, refaire) => { if (!M._couvert) { couvrir(M, { legere: true }); refaire('A'); refaire('B'); } cibleLarge(M, x, refaire); } };
// A pour ton club seulement (`M.humain`) : séparer ce que la règle te donne de ce qu'elle donne à leur robot.
VARIANTES.couvrelegerejoueur = { arret: (M, x, refaire) => { const moi = [M.humain]; if (!M._couvert) { couvrir(M, { legere: true, cotes: moi }); refaire(M.humain); } cibleLarge(M, x, refaire, moi); } };
VARIANTES.couvrecible = { arret: (M, x, refaire) => { if (!M._couvert) { couvrir(M); refaire('A'); refaire('B'); } VARIANTES.cible.arret(M, x, refaire); } };
VARIANTES.jeu = {};
export function poser(nom) {
  const v = VARIANTES[nom];
  if (!v) throw new Error(`ESSAI_MAIN inconnue : ${nom} (${Object.keys(VARIANTES).join(', ')})`);
  REGLE.COUVRIR = nom === 'jeu'; REGLE.PIGE_CIBLEE = nom === 'jeu';
  ESSAI.arret = v.arret || null; ESSAI.apres = v.apres || null;
}
if (process.env.ESSAI_MAIN) poser(process.env.ESSAI_MAIN);
