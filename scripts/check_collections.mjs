// node scripts/check_collections.mjs — rectos de la PR, sans navigateur.
import { readFileSync } from 'node:fs';
import { exiger, informer, verdict } from './verdict.mjs';
import { MAISONS, dessinCollection } from '../js/collections.js';
import { cartonHtml, serieDe, photoAction, photoCouchee, cadrePhoto, cadrePhotoCouchee, gemmeJoueur } from '../js/cartes.js';
import { actionsDisponibles } from '../js/actions.js';
import { ecussonDe, getTeamBand, getTeamLogoHtml } from '../js/logos.js';
import { EDITIONS } from '../js/rarete.js';

const lire = fichier => readFileSync(new URL('../' + fichier, import.meta.url));
const fetchInitial = globalThis.fetch;
try {
  globalThis.fetch = async fichier => new Response(lire(fichier));
  await actionsDisponibles();
} finally {
  globalThis.fetch = fetchInitial;
}

const saisons = ['1975-76','1985-86','1996-97','2005-06','2014-15','2023-24'];
const clubs = ['BUF','QUE','PIT','CGY','MTL','EDM'];
const erreurs = [], ids = new Set(), dessins = new Set();
let total = 0;
exiger('Six maisons, cinq collections chacune', MAISONS.length === 6 && MAISONS.every(m => m.length === 6));
for (const [d,saison] of saisons.entries()) {
  const effectif = JSON.parse(lire('data/seasons/' + saison + '.json')).players;
  const p = effectif.find(j => j.t === clubs[d]);
  const c = { saison, serie: serieDe(saison), joueur: p.n, code: p.t, equipe: 'Club de Québec',
    logoHtml: getTeamLogoHtml(p.t, 48, p), portraitHtml: '<img class="visage" src="portrait.webp">',
    pos: 'DG/DD', tirage: '03/25' };
  const simple = cartonHtml(c);
  exiger(saison + ' · sans opt-in, la série existante reste identique', !simple.includes('data-collection') &&
    simple === cartonHtml({ ...c, modele: 31 }) && simple === cartonHtml({ ...c, modele: 0 }));
  const formes = new Set();
  for (let modele = 1; modele <= 30; modele++) {
    const plan = dessinCollection({ ...c, modele });
    formes.add(plan.svg.match(/clip-rule="evenodd" d="([^"]+)"/)[1]);
    dessins.add(plan.svg.replace(/tirage-\d+/g,'tirage').replace(/>[^<>]*</g,'><'));
    for (const edition of EDITIONS) {
      for (const type of ['portrait','match','couchée']) {
        const recto = cartonHtml({ ...c, modele, edition, gemmeHtml: gemmeJoueur(edition),
          actionSrc: type === 'portrait' ? '' : 'action.webp', cadre: [.4,.25],
          couchee: type === 'couchée' ? 'large.webp' : '', cadreCouche: [.6,.3], debout: true });
        const photo = recto.split('class="carton-photo"')[1].split('</span>')[0];
        const visible = photo.split('<template>')[0];
        const cle = [saison,modele,edition,type].join(' ');
        if ((recto.match(/class="carton-photo"/g) || []).length !== 1 ||
            (visible.match(/<img /g) || []).length !== 1 ||
            !visible.includes(({portrait:'portrait', match:'action', couchée:'large'})[type] + '.webp') ||
            (type !== 'portrait' && !(photo.includes('portrait.webp') && photo.includes('replaceChildren'))) ||
            (type === 'couchée' && !recto.includes('--fx:0.6')) ||
            !recto.includes('img/logos/' + ecussonDe(p.t,p) + '.svg') ||
            !recto.includes('tc-' + edition) || /NaN|undefined|Infinity/.test(recto) ||
            (recto.includes('carton-tirage') !== (edition === 'legendaire')) ||
            (recto.includes('carton-relique') !== (edition === 'rare')) ||
            (recto.includes('<mask') !== ['hors','rare','legendaire'].includes(edition))) erreurs.push(cle);
        for (const [,id] of recto.matchAll(/ id="(tirage-[^"]+)"/g)) {
          if (ids.has(id)) erreurs.push(cle + ' identifiant déjà pris');
          ids.add(id);
        }
        total++;
      }
    }
  }
  exiger(saison + ' · 30 tracés de fenêtre distincts', formes.size === 30);
}
exiger('180 dessins après retrait des noms et identifiants', dessins.size === 180, String(dessins.size));
exiger(total + ' rectos, une fenêtre, un écusson et la bonne édition', !erreurs.length, erreurs.slice(0,4).join(', '));
const texte = dessinCollection({modele:1,saison:'1975-76',joueur:'René <script> & A',equipe:'A & B',code:'BUF'});
exiger('Les champs du lettrage restent du texte', !texte.svg.includes('<SCRIPT>') && texte.svg.includes('&amp;'));
const versions = ['1975-76','1996-97'].map(s => [ecussonDe('PIT',s),getTeamBand('PIT',s).bg]);
exiger('Le logo ou les encres suivent la saison', versions[0].join() !== versions[1].join());
const modernes = JSON.parse(lire('data/seasons/2023-24.json')).players;
const large = modernes.find(photoCouchee), action = modernes.find(p => photoAction(p) && !photoCouchee(p));
exiger('Les photos du dépôt se résolvent dans les deux formats', large && action && lire(photoCouchee(large)).length && lire(photoAction(action)).length);
informer('Points de cadrage de deux joueurs du dépôt', JSON.stringify([cadrePhoto(action),cadrePhotoCouchee(large)]));
verdict('Collections de hockey');
