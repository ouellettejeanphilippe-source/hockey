import { ouvrirSurGlace } from './match.js';
import { loadIndex, loadSeason, state } from '../../js/data.js';
import { registerHiddenRatings, retenirMatchsDuShard } from '../../js/sim.js';
import { mesuresDeSaison } from '../../js/ratings.js';
import { getTeamBand, getTeamLogoHtml, ecussonDe } from '../../js/logos.js';
const message = document.querySelector('#etat');
const saisons = new Map();
async function getShard(saison) {
  if (saisons.has(saison)) return saisons.get(saison);
  const donnees = await loadSeason(saison);
  retenirMatchsDuShard(donnees);
  const byTeam = {};
  for (const p of donnees.players) {
    registerHiddenRatings(p);
    (byTeam[p.t] ||= []).push(p);
  }
  const fiche = { ...donnees, byTeam, mesures: mesuresDeSaison(donnees.players) };
  saisons.set(saison, fiche);
  return fiche;
}
try {
  await loadIndex();
  await ouvrirSurGlace({
    saisons: state.index.seasons, shard: getShard, band: getTeamBand,
    logo: getTeamLogoHtml, ecusson: ecussonDe, nom: code => code,
    mug: () => '', onFerme: () => location.assign(document.baseURI),
  });
  message.remove();
} catch (e) {
  message.textContent = 'Chargement interrompu. Recharge la page pour réessayer.';
  console.error(e);
}
