/*
 * LES MAQUETTES V41 : A « La une » et B « Les cases », face à l'écran d'aujourd'hui. Vraies cartes, vrais écussons, vraies
 * couleurs, par les modules du jeu ; les contenus sont ceux des captures de l'inventaire. Se rend par planches.mjs.
 * maquettes.html?p=accueil | glace | rogue | table | pause | pauses
 */
import { getShard, cartonDe, varsEquipe } from '../../../js/repechage.js';
import { getTeamBand, getTeamLogoHtml } from '../../../js/logos.js';
import { appliquerClub } from '../../../js/club.js';

appliquerClub();
const CLUBS = {
  mtl: ['MTL', '1976-77', 'Canadiens de Montréal'], bos: ['BOS', '1976-77', 'Bruins de Boston'],
  nyi: ['NYI', '2003-04', 'Islanders'], buf: ['BUF', '1976-77', 'Sabres de Buffalo'], moi: ['YOU', '2003-04', 'NHL Stars'],
};
const band = k => { const b = getTeamBand(CLUBS[k][0], CLUBS[k][1]); return `--bg:${b.bg};--ink:${b.ink};--st:${b.stripe}`; };
const ecu = k => `<span class="ecu">${getTeamLogoHtml(CLUBS[k][0], 48, CLUBS[k][1]).replace(/ style="[^"]*"/, '')}</span>`;
const joueurs = {};
async function charger(cle, saison, club, nom) { const s = await getShard(saison); joueurs[cle] = Object.values(s.byTeam).flat().find(p => p.t === club && p.n === nom); if (!joueurs[cle]) throw new Error('absent : ' + nom); }
await charger('dryden', '1976-77', 'MTL', 'Ken Dryden'); await charger('cheevers', '1976-77', 'BOS', 'Gerry Cheevers');
await charger('perreault', '1976-77', 'BUF', 'Gilbert Perreault'); await charger('janecyk', '1984-85', 'LAK', 'Bob Janecyk');
const carte = (k, mot = '') => `<div class="carte"><div class="sg-but-carton" style="${varsEquipe(joueurs[k])}">${cartonDe(joueurs[k], { rar: 'commune' })}</div>${mot ? `<small>${mot}</small>` : ''}</div>`;

const haut = (t, { retour = '', droite = '', menu = 'Menu' } = {}) => `<div class="haut">${retour ? `<span class="carre">${retour}</span>` : ''}<span class="t">${t}</span>${droite ? `<span class="droite">${droite}</span>` : ''}${menu ? `<span class="menu">${menu}</span>` : ''}</div>`;
const ligne = (b, v = '') => `<div class="ligne${b.startsWith('Quitter') ? ' fin' : ''}"><b>${b}</b><span>${v}</span></div>`;
const principal = (t, s = '') => `<div class="principal">${t}${s ? `<small>${s}</small>` : ''}</div>`;
const pied = (second, p) => `<div class="pied"><div class="second">${second}</div>${p}</div>`;
const kase = (q, v, s = '', mot = true) => `<div class="case"><span class="q">${q}</span><div><div class="v${mot ? ' mot' : ''}">${v}</div>${s ? `<small>${s}</small>` : ''}</div></div>`;
const raies = (a, b) => `<div class="duel">${[a, b].map(k => `<div class="raies" style="${band(k)};padding:0"></div>`).join('')}</div>`;
const moitie = (k, n, s) => `<div class="band" style="${band(k)}">${ecu(k)}${n ? `<span class="n">${n}</span><span class="ov">OV</span>` : ''}<b>${CLUBS[k][2]}</b><small>${s}</small></div>`;
const clubcase = (k, n, s, j) => `<div class="case large band clubcase" style="${band(k)}"><span style="flex:1"><span style="display:flex;gap:16px;align-items:center;margin-bottom:10px">${ecu(k).replace('class="ecu"', 'class="ecu" style="width:72px;height:72px"')}${n}</span><b>${CLUBS[k][2]}</b><small>${s}</small></span>${carte(j)}</div>`;
const pointage = (a, x, b, y) => `<div class="pointage">${[[a, x], [b, y]].map(([k, n]) => `<div class="band" style="${band(k)}">${ecu(k)}<span class="n">${n}</span></div>`).join('')}</div>${raies(a, b)}`;
const photo = (src, c = 'fond', st = '') => `<img class="${c}" src="${src}" alt="" style="${st}">`;

/* ---------- la pause : le même squelette, ce que le mode en dit ---------- */
const CHIFFRES = `<div class="pousse chiffres">${[[0, 'Tirs', 0], [0, 'Mises en échec', 0], [0, 'Mises en jeu gagnées', 1]].map(([a, m, b]) => `<b>${a}</b><span>${m}</span><b>${b}</b>`).join('')}</div>`;
const faits = (t, l) => `<div class="pousse demandes"><span>${t}</span><span></span>${l.map(([a, b]) => `<b>${a}</b><b>${b}</b>`).join('')}</div>`;
const DEMANDES = faits('Le proprio veut 2 de ces 3', [['Points', '13 sur 24'], ['Battre le rival', 'match 18'], ['Son hockey', '3 sur 7']]);
const SAISON = faits('Ta saison', [['Rang', '15e sur 32'], ['Points', '89'], ['Buts', '251 pour, 263 contre']]);
const PAUSES = {
  glace: { tete: pointage('mtl', 0, 'bos', 0), t: 'Pause', droite: '1re, 0:57', milieu: CHIFFRES, choix: [['Trios', '1er trio sur la glace'], ['Stratégie', 'Défensive'], ['Gardien', 'Dryden'], ['Joueurs', 'Leurs chiffres ce soir'], ['Commandes', 'Boutons'], ['Quitter', '']] },
  rogue: { tete: `<div class="band" style="${band('moi')};padding:14px 16px;display:flex;gap:14px;align-items:center"><span class="ecu" style="width:76px;height:76px">${ecu('moi').replace(/^<span class="ecu">|<\/span>$/g, '')}</span><span><b style="font-size:27px;font-weight:800">NHL Stars, 11e</b><small style="display:block">6-5-1, 2 cœurs, 45 jetons</small></span></div><div class="raies" style="${band('moi')}"></div>`,
    t: 'Pause', droite: 'Match 13 de 82', milieu: DEMANDES, choix: [['Ligue', '11e, 13 points'], ['Mon club', ''], ['Le carnet', '0 vue, 11 à venir'], ['Réglages', ''], ['Quitter la run', 'Elle est gardée']] },
  saison: { tete: `<div class="band" style="${band('moi')};padding:14px 16px;display:flex;gap:14px;align-items:center"><span class="ecu" style="width:76px;height:76px">${ecu('moi').replace(/^<span class="ecu">|<\/span>$/g, '')}</span><span><b style="font-size:27px;font-weight:800">NHL Stars, 42-35-5</b><small style="display:block">La saison est jouée, les séries attendent</small></span></div><div class="raies" style="${band('moi')}"></div>`,
    t: 'Pause', droite: 'Le 82-0', milieu: SAISON, choix: [['Mes parties', '1 gardée'], ['Synchro', 'Pas branchée'], ['Réglages', ''], ['Règles', ''], ['Quitter vers le titre', 'La partie est gardée']] },
};
const pauseA = m => { const P = PAUSES[m]; return `${P.tete}${haut(P.t, { droite: P.droite, menu: '' })}${P.milieu}${P.choix.map(c => ligne(...c)).join('')}${principal('Reprendre')}`; };

const ECRANS = {
  accueil: {
    titre: 'L\'accueil', mot: 'Aujourd\'hui, on glisse d\'une affiche à l\'autre pour découvrir les modes. Dans A et B, les trois modes se voient d\'un coup. Parties, synchro, réglages et règles passent sous Menu.',
    auj: ['accueil-3-match', '9 choix, 37 mots. Le mode se trouve en glissant.'],
    A: ['La dernière partie prend l\'écran.', () => `${haut('Cap 82-0')}<div class="une">${photo('img/actions/8450308.webp', '', 'object-position:50% 20%')}<div class="titre"><b>La saison</b><small>Match 13 de 82, 11e, 2 cœurs</small></div></div>${ligne('Un match', '4 façons de le jouer')}${ligne('Le 82-0', '23 joueurs, une saison')}${principal('Continuer', 'Ce soir, chez les Islanders')}`],
    B: ['Une case par mode. On touche, on joue.', () => `${haut('Cap 82-0')}<div class="cases" style="grid-template-rows:1.55fr 1fr;padding-bottom:3px"><div class="case large">${photo('img/actions/8450308.webp', 'fond', 'object-position:50% 20%')}<div class="sur"><div class="v mot" style="font-size:42px">La saison</div><small>Match 13 de 82, 11e</small></div></div><div class="case">${photo('img/affiches/match.webp')}<div class="sur"><div class="v mot">Un match</div><small>Sur glace</small></div></div><div class="case">${photo('img/actions/8448624.webp', 'fond', 'object-position:50% 15%')}<div class="sur"><div class="v mot">Le 82-0</div><small>23 joueurs</small></div></div></div>${principal('Continuer', 'La saison, chez les Islanders')}`],
  },
  glace: {
    titre: 'Sur glace, l\'avant-match', mot: 'Aujourd\'hui, trois écrans avant la mise au jeu : clubs, trios, match, 67 choix en tout. Dans A et B, un seul : le dernier réglage est déjà là, « Au jeu » suffit.',
    auj: ['glace-1-clubs', '26 choix, et deux autres écrans derrière.'],
    A: ['Les deux clubs, leurs gardiens, deux lignes.', () => `${haut('Avant le match', { retour: '‹', menu: 'Au hasard' })}<div class="duel">${moitie('mtl', 94, 'Toi, à domicile, 1976-77')}${moitie('bos', 76, 'Visiteur, 1976-77')}</div>${raies('mtl', 'bos')}<div class="cartes pousse" style="padding:0;align-items:center">${carte('dryden')}${carte('cheevers')}</div>${ligne('Trios et stratégie', 'Défensive')}${ligne('Le match', '1 période, difficile')}${principal('Au jeu')}`],
    B: ['Chaque case se touche pour changer sa valeur.', () => `${haut('Avant le match', { retour: '‹', menu: 'Au hasard' })}<div class="cases" style="grid-template-rows:1.5fr 1.5fr .8fr .8fr">${clubcase('mtl', '<span class="n">94</span>', 'Toi, à domicile, 1976-77', 'dryden')}${clubcase('bos', '<span class="n">76</span>', 'Visiteur, 1976-77', 'cheevers')}${kase('Périodes', '1', '', false)}${kase('Difficulté', 'Difficile')}${kase('Stratégie', 'Défensive', 'Son jeu de 1976-77')}${kase('Trios', '4 trios', 'Dryden au filet')}</div>${principal('Au jeu')}`],
  },
  rogue: {
    titre: 'Le Rogue, le bureau', mot: 'Aujourd\'hui, le bureau dit tout d\'un coup, en onze blocs. Dans A et B : contre qui, ta chance, ton gardien, et ce qui demande un geste. Ligue, Mon club et le carnet passent sous Menu.',
    auj: ['rogue-1-bureau', '18 choix, 166 mots, 11 blocs.'],
    A: ['Le match de ce soir, puis quatre lignes.', () => `${haut('Match 13 de 82', { droite: '11e, 2 cœurs' })}<div class="duel">${moitie('moi', '', '6-5-1')}${moitie('nyi', '', '4-7-0, ont joué hier')}</div>${raies('moi', 'nyi')}<div class="pousse" style="display:flex;align-items:center;gap:20px;padding:0 16px">${`<div style="width:104px;flex:none">${carte('janecyk').replace('class="carte"', 'class="carte" style="width:104px"')}</div>`}<div><span class="n" style="font-size:64px;font-weight:800;line-height:1">79 %</span><small style="display:block;color:#fff;font-size:16px">de chances si tu simules, Janecyk au filet</small></div></div>${ligne('Gardien', 'Janecyk, reposé')}${ligne('Alignement et masse', '1 à voir')}${ligne('Pochettes et paquet', '45 jetons')}${ligne('Le proprio', '13 points sur 24')}${pied('Simuler', principal('Au match', 'Aux cartes'))}`],
    B: ['Quatre chiffres, quatre portes.', () => `${haut('Match 13 de 82', { droite: '11e, 2 cœurs' })}<div class="cases" style="grid-template-rows:1.6fr 1fr 1fr">${clubcase('nyi', '<span class="n">79 %</span>', '4-7-0, ont joué hier. 79 % de chances si tu simules.', 'janecyk').replace('<b>Islanders', '<b>Chez les Islanders')}${kase('Gardien', 'Janecyk', ',931, reposé')}${kase('Alignement', '1', 'à voir avant le match', false)}${kase('Jetons', '45', 'Pochettes dès 38', false)}${kase('Le proprio', '13 sur 24', 'points<i class="jauge"><i style="width:54%"></i></i>')}</div>${pied('Simuler', principal('Au match', 'Aux cartes'))}`],
  },
  table: {
    titre: 'Sur table, le tournoi', mot: 'Aujourd\'hui, le bouton du match est au milieu de l\'écran et l\'adversaire tient dans une ligne. Dans A et B, l\'adversaire prend l\'écran et le bouton descend sous le pouce.',
    auj: ['table-5-tournoi-bureau', '10 choix, 90 mots, bouton à 43 % de la hauteur.'],
    A: ['L\'adversaire et son joueur à surveiller.', () => `${haut('Journée 1 de 5', { droite: '1re' })}<div class="duel">${moitie('moi', '', '0-0')}${moitie('buf', '', '1976-77, 0-0')}</div>${raies('moi', 'buf')}<div class="pousse" style="display:flex;align-items:center;gap:20px;padding:0 16px">${carte('perreault').replace('class="carte"', 'class="carte" style="width:160px;flex:none"')}<div><b style="font-size:26px;font-weight:800;line-height:1.1;display:block">À surveiller</b><small style="color:#fff;font-size:16px">Gilbert Perreault, 95 points en saison</small></div></div>${ligne('Ton équipe', '4 trios, 23 joueurs')}${ligne('Le tournoi', '4 sur 6 vont en séries')}${ligne('Difficulté', 'Recrue')}${pied('Simuler', principal('Jouer', 'Sur table'))}`],
    B: ['Le match en grand, le reste en cases.', () => `${haut('Journée 1 de 5', { droite: '1re' })}<div class="cases" style="grid-template-rows:1.8fr 1fr 1fr">${`<div class="case large band clubcase" style="${band('buf')}"><span style="display:grid;gap:10px;align-content:center">${ecu('buf').replace('class="ecu"', 'class="ecu" style="width:84px;height:84px"')}<span><b style="font-size:27px;font-weight:800;line-height:1.05;display:block">Sabres de<br>Buffalo</b><small>1976-77, 0-0. À surveiller : Perreault, 95 points.</small></span></span>${carte('perreault').replace('class="carte"', 'class="carte" style="width:160px"')}</div>`}${kase('Ton équipe', '23', 'joueurs, 4 trios', false)}${kase('Le tournoi', '1re', 'sur 6, 4 en séries', false)}${kase('Difficulté', 'Recrue')}${kase('Aujourd\'hui', '3 matchs', 'dont le tien')}</div>${pied('Simuler', principal('Jouer', 'Sur table'))}`],
  },
  pause: {
    titre: 'La pause', mot: 'Trois pauses différentes aujourd\'hui, selon le mode. Une seule demain : où tu en es en haut, ce que tu peux changer au milieu, « Reprendre » sous le pouce.',
    auj: ['glace-6-pause-joueurs', '28 choix, 175 mots, 21 cibles trop petites.'],
    A: ['Une liste, la valeur au bout.', () => pauseA('glace')],
    B: ['Six cases, la valeur en gros.', () => `${pointage('mtl', 0, 'bos', 0)}${haut('Pause', { droite: '1re, 0:57', menu: '' })}${CHIFFRES}<div class="cases" style="flex:0 0 366px;grid-template-rows:1fr 1fr 1fr">${kase('Trios', '1er trio', 'sur la glace')}${kase('Stratégie', 'Défensive')}${kase('Gardien', 'Dryden')}${kase('Joueurs', 'Ce soir', 'leurs chiffres')}${kase('Commandes', 'Boutons')}${kase('Quitter', 'Quitter').replace('<span class="q">Quitter</span>', '<span></span>')}</div>${principal('Reprendre')}`],
  },
};
const q = new URLSearchParams(location.search).get('p') || 'accueil', racine = document.getElementById('p');
const colonne = (nom, mot, html) => `<section class="colonne"><h2>${nom}</h2><p>${mot}</p>${html}</section>`;
const CHARGES = [['rogue-2-alignement', 'Rogue, Alignement'], ['820-6-saison-joueurs', 'Le 82-0, Joueurs'], ['glace-1-clubs', 'Sur glace, Clubs'], ['rogue-2-ligue', 'Rogue, Ligue'], ['table-5-tournoi-joueurs', 'Sur table, Joueurs'], ['rogue-1-bureau', 'Rogue, Ce soir']];
if (q === 'charges') { const C = await (await fetch('docs/maquettes/v41/inventaire.json')).json(); racine.innerHTML = `<h1>Les écrans chargés, aujourd'hui</h1><p>Six écrans parmi les plus lourds. Les autres comptes sont dans le devis.</p><div class="colonnes" style="flex-wrap:wrap;row-gap:32px;width:1222px">${CHARGES.map(([k, n]) => colonne(n, `${C[k].actions} choix, ${C[k].mots} mots, cibles trop petites : ${C[k].petites}.`, `<img class="auj" src="docs/maquettes/v41/auj-${k}.webp" alt="">`)).join('')}</div>`; }
else if (q === 'pauses') racine.innerHTML = `<h1>La même pause dans tous les modes (A)</h1><p>Le squelette ne change pas : seules les lignes changent. Sur table prend celle de Sur glace, avec son pointage.</p><div class="colonnes">${[['Sur glace', 'glace'], ['Le Rogue', 'rogue'], ['Le 82-0', 'saison']].map(([n, m]) => colonne(n, '', `<div class="ecran" data-m="${m}">${pauseA(m)}</div>`)).join('')}</div>`;
else {
  const E = ECRANS[q];
  racine.innerHTML = `<h1>${E.titre}</h1><p>${E.mot}</p><div class="colonnes">${colonne('Aujourd\'hui', E.auj[1], `<img class="auj" src="docs/maquettes/v41/auj-${E.auj[0]}.webp" alt="">`)}${['A', 'B'].map(d => colonne(d === 'A' ? 'A. La une' : 'B. Les cases', E[d][0], `<div class="ecran" data-m="${d}">${E[d][1]()}</div>`)).join('')}</div>`;
}
for (const i of document.images) i.loading = 'eager';
await Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode().catch(() => {}))]);
document.body.dataset.pret = '1';
