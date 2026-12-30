/*
 * LA SAUVEGARDE PROTÉGÉE (js/garde.js ; l'audit des modes, 19 déc. 2026). Sans navigateur : quand la consigne
 * d'installation se montre (l'iPhone et l'iPad par le geste de Safari, ailleurs par l'invite du navigateur ; jamais sans
 * partie, jamais dans le jeu installé, jamais une fois fermée), ce qu'elle dit, et le stockage persistant demandé une fois,
 * jamais redemandé quand il est déjà accordé. Dans la page : le titre ne la pose qu'avec une partie à perdre, et ne demande
 * le stockage persistant qu'à ce moment-là.
 *
 *   node scripts/check_garde.mjs        (une demi-seconde, dans `tout.mjs`)
 */
import { readFileSync } from 'node:fs';
import { exiger, verdict } from './verdict.mjs';

const stockage = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
globalThis.localStorage = stockage();
const persistes = [];
const faux = ({ deja = false, accorde = true } = {}) => ({ persisted: async () => deja, persist: async () => { persistes.push(accorde); return accorde; } });
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari', maxTouchPoints: 5 }, configurable: true });
globalThis.matchMedia = () => ({ matches: false });

const G = await import('../js/garde.js');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari', IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari', PC = 'Mozilla/5.0 (Windows NT 10.0) Chrome/130';
const c = o => G.consigneAMontrer({ aProteger: true, ...o });

exiger('sans partie à perdre, aucune consigne, sur aucun appareil', [IPHONE, IPAD, PC].every(ua => G.consigneAMontrer({ ua, tactile: 5, invite: true, aProteger: false }) === null));
exiger('un iPhone en onglet : le geste de Safari', c({ ua: IPHONE }) === 'ios');
exiger('un iPad (il se dit Macintosh, mais son écran est tactile) : le geste de Safari', c({ ua: IPAD, tactile: 5 }) === 'ios');
exiger('un Mac sans écran tactile n\'est pas un iPad', c({ ua: IPAD, tactile: 0 }) === null);
exiger('ailleurs, seulement quand le navigateur offre son invite', c({ ua: PC }) === null && c({ ua: PC, invite: true }) === 'invite');
exiger('le jeu déjà sur l\'écran d\'accueil : rien', c({ ua: IPHONE, autonome: true }) === null && c({ ua: PC, invite: true, autonome: true }) === null);
exiger('fermée, elle ne revient plus', c({ ua: IPHONE, fermee: true }) === null && c({ ua: PC, invite: true, fermee: true }) === null);

// Ce qu'elle dit, sur l'iPhone : le pourquoi, le geste en deux temps, et le ✕ nommé qui la ferme.
const ios = G.consigneHtml(true);
exiger('sur l\'iPhone, la ligne dit pourquoi et le geste : Partager, puis « Sur l\'écran d\'accueil »', /sept jours/.test(ios) && /Partager, puis « Sur l'écran d'accueil »/.test(ios));
exiger('… et son ✕ porte un nom et une cible du menu', /data-menu="consigne-fermer"/.test(ios) && /aria-label="Ne plus le dire"/.test(ios));
exiger('sans partie, la ligne n\'existe pas', G.consigneHtml(false) === '');
G.fermerLaConsigne();
exiger('fermée, elle est gardée à l\'appareil (cap82_consigne) et ne se redessine plus', localStorage.getItem('cap82_consigne') === '1' && G.consigneHtml(true) === '');

// « Installer le jeu », dans les Options : là même fermée et sans partie ; le bouton seulement quand il peut servir.
const r = o => G.rangeeInstaller({ ua: PC, tactile: 0, autonome: false, invite: false, installe: false, ...o });
exiger('les Options : le bouton quand le navigateur offre son invite', r({ invite: true }).bouton === true);
exiger('… sinon le geste, sans bouton mort : le menu du navigateur, ou Partager sur l\'iPhone et l\'iPad', !r({}).bouton && /menu du navigateur/.test(r({}).texte) && [r({ ua: IPHONE }), r({ ua: IPAD, tactile: 5 })].every(x => !x.bouton && /Partager/.test(x.texte)));
exiger('… installé à l\'instant, elle le dit ; dans le jeu installé, elle n\'existe pas', /installé/.test(r({ installe: true }).texte) && r({ autonome: true, invite: true }) === null);
exiger('… et la consigne du titre fermée ne l\'éteint pas', G.rangeeInstaller() !== null);

// Le stockage persistant : demandé une fois par page, pas redemandé s'il est déjà là.
exiger('un navigateur qui ne le connaît pas : rien ne casse', await G.protegerLaSauvegarde(null) === 'absent' && await G.protegerLaSauvegarde({}) === 'absent');
exiger('déjà accordé : il ne se redemande pas', await G.protegerLaSauvegarde(faux({ deja: true })) === 'deja' && persistes.length === 0);
const G2 = await import('../js/garde.js?accorde');
exiger('demandé, accordé', await G2.protegerLaSauvegarde(faux()) === 'accorde' && persistes.length === 1);
exiger('… et une seule fois par page', await G2.protegerLaSauvegarde(faux()) === 'deja' && persistes.length === 1);
const G3 = await import('../js/garde.js?refuse');
exiger('refusé, le jeu continue', await G3.protegerLaSauvegarde(faux({ accorde: false })) === 'refuse');
const G4 = await import('../js/garde.js?erreur');
exiger('un navigateur qui lève une erreur compte pour un refus', await G4.protegerLaSauvegarde({ persisted: async () => false, persist: async () => { throw new Error('non'); } }) === 'refuse');

// Dans la page : le menu ne demande et ne pose qu'avec une partie à perdre, et au titre seulement (pas à la pause).
const menu = readFileSync(new URL('../js/menu.js', import.meta.url), 'utf8');
exiger('le titre demande le stockage persistant quand il y a une partie à perdre, jamais à la pause', /if \(!ctx\.enJeu && aProteger\(\)\) protegerLaSauvegarde\(\)/.test(menu));
exiger('la ligne du titre se dessine de ce qu\'il y a à perdre', /consigneHtml\(aProteger\(\)\)/.test(menu));
exiger('« Installer » et le ✕ ont leur geste au menu', /quoi === 'installer'/.test(menu) && /fermerLaConsigne\(\)/.test(menu));
// Une partie à perdre : ce que le résumé d'une sauvegarde nomme (js/synchro.js).
const { aProteger } = await import('../js/synchro.js');
globalThis.localStorage = stockage();
const vide = aProteger();
localStorage.setItem('cap82_rogue', JSON.stringify({ runs: 1, ecussons: 12 }));
exiger('un appareil neuf n\'a rien à perdre ; une run jouée, oui', vide === false && aProteger() === true);

verdict('la sauvegarde protégée');
