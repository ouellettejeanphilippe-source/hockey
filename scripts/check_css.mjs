/*
 * UNE DÉFINITION PAR COMPOSANT (1.0, jalon 3). Chaque couche redéfinissait un
 * composant par-dessus au lieu de le modifier, et la cascade tranchait en
 * silence : `:root` six fois, `.topbar` cinq fois. Ce script compte, par
 * contexte (la même chaîne de @media / @container / @supports) :
 *
 *   1. les sélecteurs déclarés deux fois ou plus. Ceux qui restent ne se
 *      fusionnent pas sans changer le rendu : une règle entre les deux vise le
 *      même élément avec la même spécificité. Le nombre ne doit pas monter ;
 *   2. les `!important` hors des blocs `prefers-reduced-motion`, où couper toute
 *      animation pour qui le demande est l'usage voulu du mot. Même plafond.
 *
 * Il imprime aussi la taille du fichier.
 *
 *   node scripts/check_css.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exiger, informer, verdict } from './verdict.mjs';
import { regles } from './lib/css.mjs';

// Les plafonds : le compte à la fusion (J3-3). On les baisse, on ne les monte pas.
const PLAFOND_DOUBLONS = 20;
const PLAFOND_IMPORTANT = 6;

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const src = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
const rs = regles(src);

// 1. Les doublons, par contexte.
const vus = new Map();
for (const r of rs) {
  const k = `${r.contexte} ¦ ${r.selecteur}`;
  if (!vus.has(k)) vus.set(k, []);
  vus.get(k).push(r.ligne);
}
const doublons = [...vus].filter(([, l]) => l.length > 1);
{ // Une accolade de trop coupe la règle qui suit, sans un mot : le fil du direct a perdu sa hauteur et caché les vitesses (30 déc. 2026).
  let ouvertes = 0, bas = 0;
  for (const c of src.replace(/\/\*[\s\S]*?\*\//g, '')) { if (c === '{') ouvertes++; else if (c === '}') bas = Math.min(bas, --ouvertes); }
  exiger('chaque accolade se ferme, aucune de trop', ouvertes === 0 && bas === 0, `${ouvertes}, ${bas}`);
}
exiger(`${PLAFOND_DOUBLONS} sélecteurs en double au plus dans un même contexte`, doublons.length <= PLAFOND_DOUBLONS,
  `${doublons.length}${doublons.length ? ' : ' + doublons.slice(0, 4).map(([k, l]) => `${k.split(' ¦ ')[1]} (l. ${l.join(', ')})`).join(' · ') + (doublons.length > 4 ? ' …' : '') : ''}`);

// 2. Les !important, hors prefers-reduced-motion.
const compte = t => (t.replace(/\/\*[\s\S]*?\*\//g, '').match(/!\s*important/g) || []).length;
const imp = rs.filter(r => !/prefers-reduced-motion/.test(r.contexte)).reduce((a, r) => a + compte(r.corps), 0);
const impRm = rs.filter(r => /prefers-reduced-motion/.test(r.contexte)).reduce((a, r) => a + compte(r.corps), 0);
exiger(`${PLAFOND_IMPORTANT} \`!important\` au plus (hors prefers-reduced-motion)`, imp <= PLAFOND_IMPORTANT, `${imp} (et ${impRm} dans les blocs prefers-reduced-motion)`);

/*
 * LE TEXTE SUR UNE COULEUR DE CLUB (26 déc. 2026) : l'encre pleine se lit sur tous les clubs (4,5 de contraste et plus) ; pâlie à
 * 80 %, elle passait dessous pour onze clubs sur 47. Une ligne aux couleurs d'un club garde donc son encre pleine.
 */
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { TEAM_COLORS, getTeamBand } = await import('../js/logos.js');
const lum = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const lisible = ({ bg, ink }) => { const [a, b] = [lum(bg), lum(ink)].sort((x, y) => y - x); return (a + 0.05) / (b + 0.05); };
const clubs = Object.keys(TEAM_COLORS).map(t => [t, lisible(getTeamBand(t))]).sort((x, y) => x[1] - y[1]);
exiger(`l'encre se lit sur la couleur des ${clubs.length} clubs (4,5 de contraste au moins)`, clubs.length > 40 && clubs[0][1] >= 4.5, `${clubs[0][0]} ${clubs[0][1].toFixed(1)}`);
const SUR_UN_CLUB = /\.but-eq|\.som-ligne-eq|\.eq-tete-|\.exh-(?:qui|changer)|\.pt-(?:eq|tag|buts)|\.spin-(?:kicker|code|season|full)/;
const palies = rs.filter(r => (SUR_UN_CLUB.test(r.selecteur) && /(?:^|[;\s{])opacity\s*:/.test(r.corps)) || /(?:^|[;\s{])color\s*:[^;]*var\(--eq-ink\)\s*\d+%/.test(r.corps));
exiger('aucun texte pâli sur une couleur de club', palies.length === 0, palies.map(r => `${r.selecteur.trim().slice(0, 40)} (l. ${r.ligne})`).join(' ; ') || 'aucun');

/* Le texte pâle et l'encre des pastilles (26 déc. 2026, 25 textes mesurés sous 4,5 à 390 px) : chaque valeur écrite d'un jeton, les trois palettes comprises, tient sur le fond le plus clair qui la porte. */
const valeurs = jeton => [...src.matchAll(new RegExp(`${jeton}: (#[0-9a-f]{6})`, 'g'))].map(m => m[1]);
const PAIRES = [['--encre-3', '#1f242d'], ['--niv-pilier', '#f2f4f7'], ['--carte-def', '#ffffff'], ['--bon-sur-carton', '#ffffff'], ['--live', '#ffffff']];
const palis = PAIRES.flatMap(([jeton, autre]) => valeurs(jeton).map(v => [jeton, v, lisible({ bg: v, ink: autre })])).sort((x, y) => x[2] - y[2]);
exiger('les textes pâles et les pastilles se lisent (4,5 de contraste au moins)', palis.length >= PAIRES.length && palis[0][2] >= 4.5, `le plus juste : ${palis[0][0]} ${palis[0][1]}, ${palis[0][2].toFixed(1)}`);

informer('la feuille', `${(Buffer.byteLength(src) / 1024).toFixed(0)} Ko · ${rs.length} règles`);

/*
 * 3. LE SYSTÈME DE DESIGN (1.0, la refonte — docs/refonte-ui.md) : sept
 * tailles, trois rayons, une vingtaine de couleurs, toutes des jetons. On
 * compte ce qui s'en écarte HORS des jetons (:root) : une taille écrite en
 * px, un rayon en px, une couleur en hexadécimal ou en rgba.
 *
 * R5, la peau (oct.) : AUCUN écart dans l'interface. Deux blocs ont leurs
 * propres règles et leurs propres plafonds, qui ne montent pas : le carton de
 * collection (4b, ses séries : le papier, le chrome, l'or — des palettes
 * de cartes, pas des couleurs d'écran) et le plateau de Sur table (10, ses
 * tailles suivent la case, `--tcell`). Le carton se borne PAR SÉRIE : dix
 * séries tenaient en 301 couleurs, une par saison (oct. 2026, JP : *chaque
 * année devra être différente*) garde la même densité, 32 par série
 * (`SERIES`, js/cartes.js, plus la glace des cartes de jeu).
 */
const SERIES = (fs.readFileSync(path.join(ROOT, 'js', 'cartes.js'), 'utf8').match(/^ {2}\w+: \{ nom: '.*', saison: '\d{4}-\d\d'[^}]* \},$/gm) || []).length + 1;
const PLAFOND_COULEURS_CARTON = Number(process.env.PLAFOND_COULEURS_CARTON ?? 32 * SERIES);
const PLAFOND_TAILLES_PLATEAU = Number(process.env.PLAFOND_TAILLES_PLATEAU ?? 6);
const bloc = (debut, fin) => {
  const i = src.indexOf(debut), j = fin ? src.indexOf(fin, i) : src.length;
  if (i < 0 || j < 0) throw new Error(`style.css : le bloc « ${debut} » est introuvable`);
  return [i, j];
};
const CARTON = bloc('4b. LE CARTON DE COLLECTION', '(B) LA FICHE DU JOUEUR');
const PLATEAU = bloc('/* == 10. SUR TABLE', null);
const sansJetons = t => t.replace(/:root[^{]*\{[^}]*\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
const mesurer = t => ({
  tailles: (t.match(/font(?:-size)?:[^;]*?\b\d+(?:\.\d+)?px/g) || []).length,
  rayons: (t.match(/border-radius:[^;]*?\b\d+(?:\.\d+)?px/g) || []).filter(x => !/50%/.test(x)).length,
  couleurs: (t.match(/#[0-9a-fA-F]{3,8}\b|\brgba?\(/g) || []).length,
});
const [a0, b0] = CARTON, [a1, b1] = PLATEAU;
const interface_ = mesurer(sansJetons(src.slice(0, a0) + src.slice(b0, a1) + src.slice(b1)));
const carton = mesurer(sansJetons(src.slice(a0, b0))), plateau = mesurer(sansJetons(src.slice(a1, b1)));
exiger('aucune taille de police en px dans l\'interface (les sept tailles sont --t-1 à --t-7)', interface_.tailles === 0, `${interface_.tailles}`);
exiger('aucun rayon en px dans l\'interface (--r-0, --r-1, --r-2)', interface_.rayons === 0, `${interface_.rayons}`);
exiger('aucune couleur écrite en dur dans l\'interface (toutes des jetons)', interface_.couleurs === 0, `${interface_.couleurs}`);
exiger(`le carton : ${PLAFOND_COULEURS_CARTON} couleurs de ses séries au plus, aucune taille ni rayon en px`, carton.couleurs <= PLAFOND_COULEURS_CARTON && !carton.tailles && !carton.rayons,
  `${carton.couleurs} couleurs · ${carton.tailles} tailles · ${carton.rayons} rayons`);
exiger(`le plateau : ${PLAFOND_TAILLES_PLATEAU} tailles bornées en px au plus (elles suivent la case), aucune couleur ni rayon en px`, plateau.tailles <= PLAFOND_TAILLES_PLATEAU && !plateau.couleurs && !plateau.rayons,
  `${plateau.tailles} tailles · ${plateau.couleurs} couleurs · ${plateau.rayons} rayons`);
// La carte imprime sa saison, seule, dans chaque série : aucun numéro (JP, 22 déc. 2026 : « L'enlever »), et aucune série ne cache la saison.
const gabarits = ['cartes.js', 'fiche.js', 'repechage.js'].map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
const cachees = [...src.matchAll(/^(\.cs-\w+) \.carton-imprime[^{]*span[^{]*\{[^}]*(?:display: none|visibility: hidden)/gm)].map(m => m[1]);
exiger('une carte imprime sa saison, jamais un numéro', !/Nº|N°/.test(gabarits) && !cachees.length, cachees.join(' ') || 'aucune série ne la cache');
/*
 * 3. AUCUNE VARIABLE QUI N'EXISTE PAS (oct. 2026 : `var(--texte, inherit)` dans un `font:` annulait la déclaration entière —
 * un `inherit` en repli n'est pas valide dans un raccourci — et la valeur d'une barre tombait dans la police par défaut).
 * Chaque `var(--x)` de la feuille est défini dans la feuille, ou posé par le JS ou la page (`--part`, en ligne).
 * Les marges sûres du téléphone (la barre d'état, la barre de gestes) se posent par-dessus leur repli `env()`.
 */
const DE_L_APPAREIL = new Set(['--safe-area-inset-top', '--safe-area-inset-bottom']);
const definies = new Set([...src.matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1]));
for (const f of [...fs.readdirSync(path.join(ROOT, 'js')).map(x => path.join('js', x)), 'index.html'])
  for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/(--[a-z][\w-]*)/g)) definies.add(m[1]);
const inconnues = [...new Set([...src.matchAll(/var\((--[\w-]+)/g)].map(m => m[1]))].filter(v => !definies.has(v) && !DE_L_APPAREIL.has(v));
exiger('chaque var(--x) existe (dans la feuille, ou posé par le JS)', !inconnues.length, inconnues.join(', ') || `${definies.size} définies`);
verdict('Le CSS');
