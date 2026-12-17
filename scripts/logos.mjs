/**
 * LES ÉCUSSONS, CHEZ NOUS (S78), ET CEUX DE CHAQUE ÉPOQUE (17 déc. 2026).
 *
 *   node scripts/logos.mjs
 *
 * JP : *premier opening du jeu, télécharger toutes les faces et logos sur le
 * device* ; *j'aimerais que chaque équipe ait ses couleurs de l'année en
 * question, pas des couleurs générales* (et, à la carte : l'écusson aussi).
 *
 * La LNH date chacun de ses écussons (`/stats/rest/en/team?include=logos` :
 * `startSeason`, `endSeason`). Pour chaque club de nos saisons, on copie :
 *   - img/logos/{CODE}.svg, l'écusson qu'on montre quand on ne sait pas
 *     l'année : celui d'aujourd'hui, ou celui qu'on se rappelle pour un club
 *     disparu (`SOUVENIR` : les Nordiques avec le N) ;
 *   - img/logos/{CODE}-{début}.svg, un par ère qui touche une saison du jeu
 *     (deux ères au même dessin partagent un fichier).
 * js/logos_locaux.js reçoit la liste des clubs (`LOGOS_LOCAUX`) et, par club,
 * l'année de début de chaque ère et son fichier (`ERES_LOGOS`).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SORTIE = path.join(ROOT, 'img', 'logos');
fs.mkdirSync(SORTIE, { recursive: true });
const CDN = 'https://assets.nhle.com/logos/nhl/svg/';

/* L'ère de l'écusson qu'on se rappelle d'un club disparu, telle que la LNH la nomme (vérifiée, S78). */
const SOUVENIR = {
  QUE: '19791980-19941995', HFD: '19791980-19911992', MNS: '19851986-19901991', WIN: '19791980-19891990',
  PHX: '19961997-19981999', ATL: '19992000-20102011', AFM: '19721973-19791980', KCS: '19741975-19751976',
  CLR: '19761977-19811982', CLE: '19761977-19771978', CGS: '19701971-19731974', OAK: '19671968-19691970',
};

const annees = {};   // code → les années de début de saison où le club joue dans nos données
for (const f of fs.readdirSync(path.join(ROOT, 'data', 'seasons')).filter(f => f.endsWith('.json'))) {
  const s = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'seasons', f), 'utf8'));
  const an = parseInt(s.season, 10);
  for (const p of s.players) if (p.t) (annees[p.t] ||= new Set()).add(an);
}
annees.OAK ||= new Set();   // les Seals d'avant 1970 : aucun joueur chez nous, mais l'écusson sert

async function svg(nom) {
  const r = await fetch(CDN + nom);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const t = await r.text();
  if (!t.includes('<svg')) throw new Error('pas un SVG');
  return t;
}

const api = await (await fetch('https://api.nhle.com/stats/rest/en/team?include=logos')).json();
const eresDe = {};
for (const t of api.data) {
  for (const l of t.logos || []) {
    if (l.background !== 'light') continue;
    (eresDe[t.triCode] ||= []).push({ debut: Math.floor(l.startSeason / 1e4), fin: Math.floor(l.endSeason / 1e4), nom: l.secureUrl.split('/').pop() });
  }
}

const locaux = [], manques = [], eres = {};
let octets = 0, fichiers = 0;
for (const code of Object.keys(annees).sort()) {
  let defaut;
  try {
    defaut = await svg(SOUVENIR[code] ? `${code}_${SOUVENIR[code]}_light.svg` : `${code}_light.svg`);
    fs.writeFileSync(path.join(SORTIE, `${code}.svg`), defaut);
    locaux.push(code); octets += defaut.length; fichiers++;
  } catch (e) { manques.push(`${code} (${e.message})`); continue; }
  const empreinte = t => crypto.createHash('sha1').update(t).digest('hex');
  const vus = new Map([[empreinte(defaut), code]]);
  // Les ères qui touchent une de nos saisons ; à début égal, le nom de fichier tranche (stable d'une passe à l'autre).
  const liste = (eresDe[code] || []).filter(e => [...annees[code]].some(a => a >= e.debut && a <= e.fin))
    .sort((a, b) => a.debut - b.debut || a.nom.localeCompare(b.nom));
  const table = {};
  for (const e of liste) {
    if (table[e.debut]) continue;
    try {
      const t = await svg(e.nom), h = empreinte(t);
      if (!vus.has(h)) {
        const nom = `${code}-${e.debut}`;
        fs.writeFileSync(path.join(SORTIE, `${nom}.svg`), t);
        vus.set(h, nom); octets += t.length; fichiers++;
      }
      table[e.debut] = vus.get(h);
    } catch (err) { manques.push(`${e.nom} (${err.message})`); }
  }
  if (new Set(Object.values(table)).size > 1 || Object.values(table).some(n => n !== code)) eres[code] = table;
}

fs.writeFileSync(path.join(ROOT, 'js', 'logos_locaux.js'), `/* Écrit par scripts/logos.mjs : les écussons copiés dans img/logos/ (S78). Ne pas éditer à la main. */
export const LOGOS_LOCAUX = new Set(${JSON.stringify(locaux)});
/* Par club, l'année où commence chaque ère d'écusson et son fichier (sans « .svg »). */
export const ERES_LOGOS = ${JSON.stringify(eres).replace(/"(\d+)":/g, '$1:').replace(/\},"/g, '},\n  "').replace(/^\{/, '{\n  ').replace(/\}$/, '\n}')};
`);
console.log(`\n  ${locaux.length} clubs, ${fichiers} écussons copiés (${(octets / 1024).toFixed(0)} Ko)${manques.length ? ` · manquants : ${manques.join(', ')}` : ''}\n`);
process.exit(manques.length ? 1 : 0);
