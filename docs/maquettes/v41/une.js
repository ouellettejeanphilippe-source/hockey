/* LA UNE DANS SUR GLACE, MAQUETTÉE AVANT LE CODE (22 déc. 2026) : la pause et l'avant-match, par le module et la feuille du jeu. une.html?p=pause | avant */
import { uneHtml } from '../../../js/une.js';
import { getTeamBand, getTeamLogoHtml } from '../../../js/logos.js';
import { getShard, cartonDe, varsEquipe } from '../../../js/repechage.js';
const p = new URLSearchParams(location.search).get('p') || 'pause', E = document.getElementById('e');
const club = (c, s, nom, n, mot, attr) => ({ band: getTeamBand(c, s), logo: getTeamLogoHtml(c, 96, s), nom, n, mot, attr });
if (p === 'pause') E.innerHTML = uneHtml({
  gauche: { mot: 'Quitter', attr: {} }, titre: 'Pause', droite: '2e, 0:57',
  clubs: [club('MTL', '1976-77', 'Canadiens de Montréal', 2), club('BOS', '1976-77', 'Bruins de Boston', 1)],
  chiffres: [[14, 'Tirs', 9], [6, 'Mises en échec', 11], [8, 'Mises en jeu gagnées', 5]],
  lignes: [['Le match', 'Par période', 1], ['Joueurs', 'Leurs chiffres', 1], ['Trios', '1er trio sur la glace', 1], ['Stratégie', 'Défensive', 1], ['Retirer le gardien', 'Dryden'], ['Commandes', 'Aux boutons', 1]].map(([mot, valeur, ouvre]) => ({ mot, valeur, ouvre, attr: {} })),
  barre: { mot: 'Reprendre', attr: {} },
});
else {
  E.innerHTML = uneHtml({
    gauche: { mot: 'Menu', retour: true, attr: {} }, titre: 'Avant le match', droite: { mot: 'Au hasard', attr: {} },
    clubs: [club('MTL', '1976-77', 'Canadiens de Montréal', 94, 'Toi, à domicile, 1976-77', {}), club('BOS', '1976-77', 'Bruins de Boston', 76, 'Visiteur, 1976-77', {})],
    lignes: [['Trios et stratégie', 'Défensive'], ['Le match', '1 min, difficile'], ['Entraînement', 'Seul sur la glace'], ['Match gardé', '2 à 1, 2e période']].map(([mot, valeur]) => ({ mot, valeur, ouvre: true, attr: {} })),
    barre: { mot: 'Au jeu', attr: {} },
  });
  const T = Object.values((await getShard('1976-77')).byTeam).flat();
  ['Ken Dryden', 'Gerry Cheevers'].forEach((n, i) => { const j = T.find(x => x.n === n); E.querySelectorAll('.une-club')[i].insertAdjacentHTML('beforeend', `<span class="m-carte" style="${varsEquipe(j)}">${cartonDe(j, { rar: 'commune' })}</span>`); });
}
document.body.dataset.pret = '1';
