/*
 * LE FICHIER TRANSFÉRABLE (1.0). Une partie exportée (js/sauvegardes.js,
 * `exporter`) doit revenir intacte par `importer`, sur un stockage vide comme
 * sur un autre appareil ; et un fichier qui n'est pas une partie doit être
 * refusé, jamais écrit. Le stockage est un faux `localStorage` en mémoire :
 * le module ne touche pas au DOM, il n'a besoin que de ça. Et une partie d'avant la V16, qui nomme des cartes
 * parties, se relit et se rejoue. Et une run de l'ancien Rogue (V28, tranche 4) se solde : elle quitte l'index, verse une
 * fois les médailles qu'elle avait gagnées sans les toucher, et aucune clé de sauvegarde ne change de nom.
 *
 *   node scripts/check_sauvegardes.mjs
 */
import { exiger, verdict } from './verdict.mjs';

const memoire = new Map();
globalThis.localStorage = {
  getItem: k => (memoire.has(k) ? memoire.get(k) : null),
  setItem: (k, v) => { memoire.set(k, String(v)); },
  removeItem: k => { memoire.delete(k); },
};
const { ecrirePartieActive, lireIndex, lirePartieActive, exporter, importer, activer, supprimer } = await import('../js/sauvegardes.js');

// Une partie Rogue en cours, comme `saveGame` l'écrit : un tirage vide, un roster, une run.
const partie = { moteur: 'S82', bonus: 'ROGUE', tirage: [], roster: { 0: { n: 'Untel', s: '1993-94', _renfort: true }, 1: null }, mode: 'CLASSIQUE', rogue: { run: 3, jetons: 12 }, dette: 0, lignes: null };
ecrirePartieActive(partie, { etape: 'Saison 2', qui: 'NHL Stars' });
const source = lireIndex().parties[0];
const f = exporter(source.id);
exiger('exporter rend un nom et un texte', f && /^cap82-rogue-\d{4}-\d{2}-\d{2}\.json$/.test(f.nom) && typeof f.texte === 'string', f ? f.nom : 'rien');
exiger('exporter d\'un id inconnu rend null', exporter('inconnu') === null);

// Un autre appareil : stockage vide, on relit le fichier.
memoire.clear();
const id = importer(f.texte);
exiger('importer crée une partie', !!id);
const ix = lireIndex();
const p = ix.parties.find(x => x.id === id);
exiger('la partie importée est épinglée et marquée', p && p.copie === true && p.importee === true && p.genre === 'rogue' && p.titre === source.titre, p ? `${p.genre} · ${p.titre}` : 'absente');
exiger('son résumé suit', p && p.resume && p.resume.etape === 'Saison 2');
exiger('elle n\'est pas active d\'elle-même', ix.actif !== id);
activer(id);
exiger('la partie relue est identique', JSON.stringify(lirePartieActive()) === JSON.stringify(partie));

// Le même fichier importé deux fois : deux parties, pas une écrasée.
const id2 = importer(f.texte);
exiger('importer deux fois fait deux parties', id2 && id2 !== id && lireIndex().parties.length === 2);
supprimer(id2);

// Ce qui doit être refusé, sans rien écrire.
const avant = lireIndex().parties.length;
const refus = ['', 'pas du JSON', '{}', JSON.stringify({ format: 'autre', partie }), JSON.stringify({ format: 'cap82-partie' }),
  JSON.stringify({ format: 'cap82-partie', partie: { bonus: 'SAISON', roster: {} } }),
  JSON.stringify({ format: 'cap82-partie', partie: { bonus: 'SAISON', tirage: [] } })];
exiger('les faux fichiers sont refusés', refus.every(t => importer(t) === null));
exiger('un refus n\'écrit rien', lireIndex().parties.length === avant && [...memoire.keys()].filter(k => k.startsWith('cap82_partie_')).length === avant);

// Le genre vient de la partie, pas de l'en-tête du fichier.
const menteur = importer(JSON.stringify({ format: 'cap82-partie', genre: 'table', titre: '  ', partie: { ...partie, bonus: 'SAISON', tirage: [{ season: '1993-94', team: 'MTL' }] } }));
const pm = lireIndex().parties.find(x => x.id === menteur);
exiger('le genre se relit dans la partie, le titre vide prend celui du genre', pm && pm.genre === 'saison' && pm.titre === 'Le 82-0', pm ? `${pm.genre} · ${pm.titre}` : 'absente');

/*
 * UNE PARTIE D'AVANT LA V16 (le grand départ, docs/refonte-v16.md) : ses décisions nomment des places, de l'équipement,
 * des clauses et le feu de l'atelier, que la banque et le moteur ne connaissent plus. Elle se relit sans planter : une
 * modif inconnue ne joue pas ; un effet déjà joué porte ses chiffres et se rejoue ; la saison se rejoue au but près.
 * (« Tes cartes » et les cases du verso, où une carte inconnue ne devait plus se montrer, sont partis avec l'ancien Rogue.)
 */
{
  const { autoRoster, registerHiddenRatings, createTeam, simulateLeague, SLOTS, getPlayerKey } = await import('../js/sim.js');
  const { TEMOINS, equipeReelle } = await import('./lib/vestiaires.mjs');
  const club = ([lab, sa, t]) => { const ps = equipeReelle(sa, t).flat().map(x => ({ ...x })); ps.forEach(registerHiddenRatings); return createTeam(lab, t, autoRoster(ps), { season: sa }); };
  const ligue = () => TEMOINS.map(club);
  const k = getPlayerKey(SLOTS.filter(sl => !sl.scratch && sl.group === 'F').map(sl => ligue()[0].roster[sl.i]).find(Boolean));
  const effet = { jour: 3, equipe: 0, joue: { src: 'partie', ref: '1:0', id: 'consommable:centTirs' }, effet: { nom: 'Les cent tirs', ico: '🎯', duree: 6, volume: 1.05 } };
  const inconnues = [
    { jour: 0, equipe: 0, palier: 'k:1', achat: { pack: 'mixte', n: 1, prix: 25, sorte: 'cartes', cartes: ['consommable:centTirs', 'joueur:rubanBlanc', 'consommable:physio'] } },
    { jour: 0, equipe: 0, poche: ['consommable:retourFoule'], report: true },
    { jour: 5, equipe: 0, joue: { src: 'partie', ref: '1:1', id: 'joueur:rubanBlanc' }, mutation: { cle: 'rubanBlanc', joueur: k } },
    { jour: 8, equipe: 0, palier: 9, deck: 'atelier', garde: 'joueur:etincelle' },
    { jour: 9, equipe: 0, palier: 'pp:9', place: 'consommable:quatriemeTrio' },
    { jour: 10, equipe: 0, mutation: { cle: 'contrat_bonus', joueur: k } },
  ];
  const vieille = [...inconnues, effet];
  const fiche = decisions => { const t = ligue(); simulateLeague(t, 82, { graine: 'reprise-v16', decisions: decisions.map(d => ({ ...d })) }); return t.map(x => `${x.W}-${x.L}-${x.OTL} ${x.GF}-${x.GA}`).join(' '); };
  const a = fiche(vieille), b = fiche(vieille), sans = fiche([effet]);
  exiger('une partie d\'avant la V16 se rejoue au but près, son effet déjà joué compris', a === b, `${a.split(' ').slice(0, 2).join(' ')} …`);
  exiger('ses places, son équipement et ses clauses ne jouent plus', a === sans, a === sans ? 'la même saison que sans elles' : `${a} contre ${sans}`);
}

/*
 * UN MÉTA D'AVANT LA V28 (tranche 5, docs/refonte-v28-5.md § 3.5) : ses déblocages, son inventaire de cartes rares et ses
 * cartes d'avant sont lus tels quels (aucune clé ne change de nom, rien ne plante), puis soldés une fois : les déblocages
 * remboursés à leur prix d'alors, l'inventaire effacé (le remboursement des cartes parties à la V16, `rembourserLesPartis`,
 * est parti avec lui). Le détail du solde se juge dans `check_meta`.
 */
{
  const { lireMeta, ecrireMeta, solderLesDeblocages } = await import('../js/rogue.js');
  ecrireMeta({ ecussons: 10, deblocages: ['caisse1'], inventaire: { 'plafond:grosEspace': 2, 'consommable:congediement': 1, 'consommable:chirurgie': 1 }, cartes: ['x'] });
  const lu = lireMeta();
  exiger('un méta d\'avant la V28 se lit tel quel : ses médailles, ses déblocages, son inventaire', lu.ecussons === 10 && lu.deblocages.join() === 'caisse1' && Object.keys(lu.inventaire).length === 3 && [...memoire.keys()].includes('cap82_rogue'));
  const s = solderLesDeblocages(), m = lireMeta();
  exiger('il se solde une fois : la caisse de départ remboursée (30), l\'inventaire et les déblocages partis, sous la même clé',
    !!s && s.rendu === 30 && m.ecussons === 40 && !m.inventaire && !m.deblocages && !m.cartes && solderLesDeblocages() === null && lireMeta().ecussons === 40, `${m.ecussons} 🏅 · ${Object.keys(m).join(', ')}`);
}

/*
 * UNE PARTIE D'AVANT LA V21 (docs/refonte-v21.md ; JP : *on s'en fout de briser les saves*) : le méta se convertit
 * une fois (le personnel et ses doublons partent), et une vieille saison qui porte un adjoint (`patron`) et un coach à
 * paliers se rejoue sans eux : le moteur ne les lit plus, et elle se rejoue au but près.
 */
{
  const { convertirAuJeuNeuf } = await import('../js/rogue.js');
  const vieux = { ecussons: 40, personnel: { per_physioDeRoute: 2 }, copiesPerso: { per_physioDeRoute: 1 }, inventaire: { 'consommable:chirurgie': 1 }, cartes: ['x'] };
  const { meta: neuf } = convertirAuJeuNeuf(vieux);
  exiger('un méta d\'avant la V21 se convertit une fois : le personnel part, les médailles restent',
    neuf && !neuf.personnel && !neuf.copiesPerso && neuf.ecussons === 40 && !Object.keys(neuf.inventaire).length && convertirAuJeuNeuf(neuf) === null);
  /*
   * UNE RUN D'AVANT LA V27 (docs/refonte-v27.md § 6) : la saison en actes ne la rejoue pas. Elle se retire au démarrage
   * (js/game.js) et verse ses médailles comme une saison finie, la moitié de ses points lus dans son résumé ; un méta de
   * la V21 garde son inventaire ; la conversion ne se fait qu'une fois.
   */
  const v21 = { ecussons: 10, ecussonsAVie: 30, inventaire: { a: 1 }, jeu: 'v21' };
  const c = convertirAuJeuNeuf(v21, [{ etape: 'Run 3 · Journée 40 / 165 · 21-15-4' }, { etape: 'Run 2 · Repêchage · 12/23 signés' }, null]);
  exiger('une run d\'avant la V27 verse ses médailles (la moitié de ses points) et la conversion ne se refait pas',
    c && c.verse === 23 && c.meta.ecussons === 33 && c.meta.ecussonsAVie === 53 && c.meta.inventaire.a === 1 && convertirAuJeuNeuf(c.meta) === null,
    `${c ? c.verse : '?'} médailles versées (21-15-4 : 46 points)`);
  const { autoRoster, registerHiddenRatings, createTeam, simulateLeague } = await import('../js/sim.js');
  const { TEMOINS, equipeReelle } = await import('./lib/vestiaires.mjs');
  const club = ([lab, sa, t]) => { const ps = equipeReelle(sa, t).flat().map(x => ({ ...x })); ps.forEach(registerHiddenRatings); return createTeam(lab, t, autoRoster(ps), { season: sa }); };
  const vieille = [
    { jour: 0, equipe: 0, coach: { cle: 'tortue', palier: 2, nom: 'La Tortue II', ico: '🐢' } },
    { jour: 0, equipe: 0, patron: { cle: 'per_physioDeRoute', role: 'physique', defense: 0.95 } },
  ];
  const fiche = decisions => { const t = TEMOINS.map(club); simulateLeague(t, 82, { graine: 'reprise-v21', decisions: decisions.map(d => ({ ...d })) }); return t.map(x => `${x.W}-${x.L}-${x.OTL} ${x.GF}-${x.GA}`).join(' '); };
  const a = fiche(vieille), b = fiche(vieille), sans = fiche(vieille.slice(0, 1));
  exiger('une vieille saison se rejoue au but près, sans son adjoint', a === b && b === sans, `${a.split(' ').slice(0, 2).join(' ')} …`);
}

/*
 * UNE PARTIE D'AVANT LA V22 (docs/refonte-v22.md ; la banque d'événements est partie, le système reste) : ses décisions
 * nomment un dilemme (`m:`), une séquence (`s:`), un courriel ou un point de presse (`vie:`), un fil et un dossier dont
 * la clé n'existe plus. La porte (`appliquerChoix`, js/greffes.js) n'en pose aucun effet, et la saison se rejoue sans planter, au but près, comme
 * si elles n'avaient pas été prises.
 */
{
  const { autoRoster, registerHiddenRatings, createTeam, simulateLeague, SLOTS, getPlayerKey } = await import('../js/sim.js');
  const { appliquerChoix } = await import('../js/greffes.js');   // V25 : les histoires sont une greffe du Rogue
  const { TEMOINS, equipeReelle } = await import('./lib/vestiaires.mjs');
  const club = ([lab, sa, t]) => { const ps = equipeReelle(sa, t).flat().map(x => ({ ...x })); ps.forEach(registerHiddenRatings); return createTeam(lab, t, autoRoster(ps), { season: sa }); };
  const ligue = () => TEMOINS.map(club);
  const k = getPlayerKey(SLOTS.filter(sl => !sl.scratch && sl.group === 'F').map(sl => ligue()[0].roster[sl.i]).find(Boolean));
  const vieilles = [
    { jour: 14, equipe: 0, palier: 'm:14', moment: { famille: 'moment', cle: 'tropdejoueurs', choix: 'simplifier' } },
    { jour: 25, equipe: 0, palier: 's:25', moment: { famille: 'sequence', cle: 'defaites', choix: 'cap' } },
    { jour: 33, equipe: 0, palier: 'vie:33', moment: { famille: 'vie', cle: 'e3', choix: 'parler', joueur: k, joueurs: [k] } },
    { jour: 42, equipe: 0, palier: 'fil:42', moment: { famille: 'fil', cle: 'cheechoo', choix: 'monter', joueur: k, joueurs: [k] } },
    { jour: 51, equipe: 0, palier: 'do:7', moment: { famille: 'dossier', cle: 'laPratique', choix: 'systeme', joueur: k, joueurs: [k] } },
  ];
  const equipe = ligue()[0];
  const rienPose = d => { const a = (equipe.effets || []).length, b = (equipe.effetsCibles || []).length, c = (equipe.suivis || []).length; appliquerChoix(equipe, d, 'g'); return (equipe.effets || []).length === a && (equipe.effetsCibles || []).length === b && (equipe.suivis || []).length === c; };
  exiger('une partie d\'avant la V22 : un moment, une séquence, un courriel, un fil et un dossier inconnus ne posent aucun effet (V25 C1 : la porte les ignore)', vieilles.every(rienPose), vieilles.map(d => d.moment.famille).join(', '));
  const fiche = decisions => { const t = ligue(); simulateLeague(t, 82, { graine: 'reprise-v22', decisions: decisions.map(d => ({ ...d, moment: d.moment && { ...d.moment } })) }); return t.map(x => `${x.W}-${x.L}-${x.OTL} ${x.GF}-${x.GA}`).join(' '); };
  const a = fiche(vieilles), b = fiche(vieilles), sans = fiche([]);
  exiger('elle se rejoue au but près, deux passes identiques', a === b, `${a.split(' ').slice(0, 2).join(' ')} …`);
  exiger('ses choix d\'une banque partie ne jouent plus rien : la même saison que sans eux', a === sans, a === sans ? 'la même saison que sans eux' : `${a} contre ${sans}`);
}

/*
 * UNE RUN DE L'ANCIEN ROGUE (V28, tranche 4, docs/refonte-v28.md § 6 ; JP, 9 nov. 2026 : *les runs en cours perdues, les
 * médailles et le cartable gardés*). L'ancien Rogue est parti : au démarrage, ou quand un fichier d'avant s'importe,
 * `solderLAncienRogue` (js/rogue.js) retire chaque partie du genre `rogue` de l'index et verse ce qu'elle avait gagné sans
 * l'avoir touché — ses rondes de séries, payées d'un coup à la fin des séries par le jeu d'avant. Ce qu'on exige :
 *   — la run quitte l'index et sa clé s'efface ; les parties des autres modes ne bougent pas, au caractère près ;
 *   — ses rondes gagnées se versent au barème d'avant (20 la ronde, 40 la Coupe, au multiple de ses exigences) ;
 *   — une fois : un deuxième démarrage ne verse rien, le même fichier réimporté non plus, et des séries que le jeu d'avant
 *     avait déjà payées (la même clé, la graine de la run et l'étape `series`) ne se paient pas deux fois ;
 *   — une run d'avant la saison en actes (un méta d'avant la V27) verse la moitié de ses points, lus dans son résumé ;
 *   — le cartable et la run neuve ne sont pas touchés ; aucune clé de sauvegarde ne change de nom.
 */
{
  const { lireMeta, ecrireMeta, solderLAncienRogue, ecussonsDesSeries, PRIME_EXIGENCE } = await import('../js/rogue.js');
  const lireSource = async f => (await import('node:fs')).readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  const depart = () => { memoire.clear(); memoire.set('cap82_cartable', JSON.stringify({ v: 1, joueurs: { '1993-94_MTL_8470000': { v: { commune: 1 }, n: 1 } }, migre: true })); };
  const saison82 = { moteur: 'S148', bonus: 'SAISON', tirage: [{ season: '1993-94', team: 'MTL' }], roster: { 0: { n: 'Untel', s: '1993-94' } }, mode: 'CLASSIQUE', partie: { graine: 'g82', journee: 82, decisions: [] } };
  // Une run en actes (V27) laissée en séries : deux rondes gagnées, elle regardait la troisième ; cran d'exigence 2.
  const enSeries = { moteur: 'S148', bonus: 'ROGUE', tirage: [], roster: { 0: { n: 'Untel', s: '1993-94' } }, mode: 'CLASSIQUE',
    rogue: { numero: 4, exigence: 2, coach: { cle: 'essaim' } }, partie: { graine: 'gRun1', journee: 82, decisions: [{ jour: 0, equipe: 0, coach: { cle: 'essaim' } }], series: { ronde: 2, revele: [] } } };
  // Une run finie sur la Coupe, que le jeu d'avant n'a pas eu le temps de payer.
  const coupe = { ...enSeries, rogue: { numero: 5, exigence: 0, series: { rondes: 4, coupe: true } }, partie: { ...enSeries.partie, graine: 'gRun2', series: { ronde: 3, revele: [] } } };
  // Une run en saison : ses actes ont versé leurs médailles le soir même, rien ne reste à verser.
  const enSaison = { ...enSeries, rogue: { numero: 6 }, partie: { graine: 'gRun3', journee: 31, decisions: [] } };

  depart();
  ecrireMeta({ ...lireMeta(), jeu: 'v27', ecussons: 10, ecussonsAVie: 25, runs: 6, deblocages: ['caisse1'] });
  ecrirePartieActive(saison82, { etape: 'Bilan', qui: 'NHL Stars' });
  const id82 = lireIndex().actif, texte82 = memoire.get(`cap82_partie_${id82}`);
  const fichiers = [];
  for (const run of [enSeries, coupe, enSaison]) { const id = importer(JSON.stringify({ format: 'cap82-partie', partie: run })); activer(id); fichiers.push(exporter(id).texte); }
  const idsRuns = lireIndex().parties.filter(x => x.genre === 'rogue').map(x => x.id);
  exiger('la vieille sauvegarde porte trois runs de l\'ancien Rogue et une partie du 82-0', idsRuns.length === 3 && lireIndex().parties.length === 4, lireIndex().parties.map(x => x.genre).join(', '));

  const multiple = 1 + PRIME_EXIGENCE * 2;
  const attendu = Math.round(ecussonsDesSeries(2, false) * multiple) + ecussonsDesSeries(4, true);
  const r1 = solderLAncienRogue(), m1 = lireMeta(), ix1 = lireIndex();
  exiger('les runs de l\'ancien Rogue quittent l\'index, leurs clés s\'effacent, l\'index ne pointe vers aucune partie retirée',
    r1.runs === 3 && !ix1.parties.some(x => x.genre === 'rogue') && idsRuns.every(id => !memoire.has(`cap82_partie_${id}`)) && (ix1.actif === null || ix1.parties.some(x => x.id === ix1.actif)),
    `${r1.runs} runs arrêtées · ${ix1.parties.length} partie(s) restent`);
  exiger('la partie du 82-0 ne bouge pas, au caractère près', ix1.parties.length === 1 && ix1.parties[0].id === id82 && memoire.get(`cap82_partie_${id82}`) === texte82);
  exiger(`leurs rondes de séries se versent au barème d'avant : 2 rondes au cran 2 (×${multiple}), la Coupe en 4 rondes, rien pour la run en saison`,
    r1.verse === attendu && attendu === 52 + 120 && m1.ecussons === 10 + attendu && m1.ecussonsAVie === 25 + attendu && m1.coupes === 1 && m1.exigence === 0 && m1.jalons.finale === true,
    `${r1.verse} médailles versées (attendu ${attendu}) · ${m1.ecussons} 🏅 · ${m1.coupes} Coupe`);
  exiger('le reste du méta ne bouge pas : les runs comptées, les déblocages', m1.runs === 6 && m1.deblocages.join() === 'caisse1' && m1.jeu === 'v27');
  const r2 = solderLAncienRogue();
  exiger('un deuxième démarrage ne solde plus rien', r2.runs === 0 && r2.verse === 0 && lireMeta().ecussons === m1.ecussons, `${r2.runs} run, ${r2.verse} médaille`);
  // Le même fichier réimporté (un autre appareil, une copie gardée) : la run se solde encore, ses médailles non.
  const idRe = importer(fichiers[0]);
  const r3 = solderLAncienRogue();
  exiger('le même fichier réimporté se solde sans verser deux fois', !!idRe && r3.runs === 1 && r3.verse === 0 && lireMeta().ecussons === m1.ecussons && !lireIndex().parties.some(x => x.genre === 'rogue'), `${r3.runs} run, ${r3.verse} médaille`);
  exiger('le cartable et la run neuve ne sont pas touchés', JSON.parse(memoire.get('cap82_cartable')).joueurs['1993-94_MTL_8470000'].n === 1 && !memoire.has('cap82_run'));

  // Des séries que le jeu d'avant avait déjà payées à leur fin : la même clé, rien de plus.
  depart();
  ecrireMeta({ ...lireMeta(), jeu: 'v27', ecussons: 200, recompenses: { 'gRun2:series': true } });
  importer(JSON.stringify({ format: 'cap82-partie', partie: coupe }));
  const r4 = solderLAncienRogue();
  exiger('des séries déjà payées par le jeu d\'avant ne se paient pas deux fois', r4.runs === 1 && r4.verse === 0 && lireMeta().ecussons === 200, `${r4.verse} médaille`);

  // Un méta d'avant la V27 : la run verse la moitié de ses points, lus dans son résumé, et le méta se convertit une fois.
  depart();
  ecrireMeta({ ecussons: 10, ecussonsAVie: 30, inventaire: {}, jeu: 'v21' });
  ecrirePartieActive({ ...enSaison, partie: null }, { etape: 'Run 3 · Journée 40 / 165 · 21-15-4', qui: 'NHL Stars' });
  const r5 = solderLAncienRogue(), m5 = lireMeta();
  exiger('une run d\'avant la saison en actes verse la moitié de ses points, une fois', r5.runs === 1 && r5.verse === 23 && m5.ecussons === 33 && m5.jeu === 'v27' && solderLAncienRogue().verse === 0 && lireMeta().ecussons === 33,
    `${r5.verse} médailles (21-15-4 : 46 points)`);

  // Un joueur neuf : rien à solder, le méta prend la marque du jeu d'aujourd'hui sans rien inventer.
  depart();
  const r6 = solderLAncienRogue(), m6 = lireMeta();
  exiger('sans vieille run, rien ne se solde et rien ne se verse', r6.runs === 0 && r6.verse === 0 && m6.ecussons === 0 && m6.runs === 0);

  // Les clés de sauvegarde gardent leur nom : celles que le stockage a vues ici, et celles que les modules écrivent.
  const vues = [...memoire.keys()].filter(k => !/^cap82_(parties|partie_[a-z0-9]+|rogue|cartable|beta)$/.test(k));
  const CLES = [['js/sauvegardes.js', /const INDEX = 'cap82_parties'/], ['js/sauvegardes.js', /const ANCIENNE = 'cap82_save'/], ['js/sauvegardes.js', /const cle = id => `cap82_partie_\$\{id\}`/],
    ['js/rogue.js', /const CLE_META = 'cap82_rogue'/], ['js/cartable.js', /const CLE_CARTABLE = 'cap82_cartable'/], ['js/run-jeu.js', /const CLE = 'cap82_run'/], ['js/run-jeu.js', /const CLE_BETA = 'cap82_beta'/],
    ['js/sur-glace.js', /const CLE_MATCH = 'cap82_glace_match'/], ['js/sur-glace.js', /const CLE_SAISON = 'cap82_glace_saison'/]];
  const bougees = [];
  for (const [f, re] of CLES) if (!re.test(await lireSource(f))) bougees.push(`${f} ${re}`);
  exiger('aucune clé de sauvegarde ne change de nom', !vues.length && !bougees.length, [...vues, ...bougees].join(' · ') || `${CLES.length} clés en place`);
}

/* Deux parties créées au même instant, le même dé : deux identifiants, et la première reste entière (le rouge au hasard du CI du 17 nov. 2026). */
{
  const { importer, lireIndex } = await import('../js/sauvegardes.js');
  const horloge = Date.now, de = Math.random;
  memoire.clear();
  Date.now = () => 1_800_000_000_000; Math.random = () => 0.5;
  const fiche = n => JSON.stringify({ format: 'cap82-partie', partie: { moteur: 'S148', bonus: 'SAISON', tirage: [{ season: '1993-94', team: 'MTL' }], roster: { 0: { n, s: '1993-94' } }, mode: 'CLASSIQUE' } });
  const a = importer(fiche('Un')), texteA = memoire.get(`cap82_partie_${a}`), b = importer(fiche('Deux'));
  Date.now = horloge; Math.random = de;
  exiger('deux parties créées dans la même milliseconde, au même dé, ont deux identifiants, et la première ne bouge pas',
    !!a && !!b && a !== b && lireIndex().parties.length === 2 && memoire.get(`cap82_partie_${a}`) === texteA, `${a} · ${b}`);
}
/*
 * UNE PARTIE NE NAÎT PAS SANS UNE PIGE (la revue du 21 déc. 2026 : quatre « Commencer » de Sur table, « Parties · 5 » ; au-delà
 * de 24, la plus vieille VRAIE partie effacée). Ce que `saveGame` écrit d'une partie qu'on n'a pas touchée : l'Express pose
 * son renfort (17 cases), aucune case n'est à toi, et son résumé le disait « 17/6 signés », pas vierge. Ce qu'on exige :
 *   — commencer quatre fois sans piger laisse UNE partie vide, et le menu n'en compte aucune ;
 *   — 24 vraies parties, puis commencer : les 24 restent, au caractère près ;
 *   — la première pige fait de la vide une vraie : c'est elle, alors, qui pousse la plus vieille (le plafond d'avant) ;
 *   — les fantômes déjà nés (un résumé « 17/6 signés », aucune pige) partent au démarrage ; une vraie, une copie, l'active restent.
 */
{
  const S = await import('../js/sauvegardes.js');
  const pret = ['estVide', 'nettoyerLesFantomes'].every(k => typeof S[k] === 'function');
  const renfort = Object.fromEntries(Array.from({ length: 17 }, (_, i) => [i + 6, { n: `Renfort ${i}`, s: '1993-94', _renfort: true }]));
  const fantome = { moteur: 'S148', bonus: 'SAISON', mode: 'EXPRESS', tirage: [{ season: '2018-19', team: 'NSH' }], roster: { ...renfort }, partie: null };
  const vraie = n => ({ ...fantome, roster: { ...renfort, 0: { n, s: '2018-19' } } });
  const RESUME_D_AVANT = { etape: 'Repêchage · 17/6 signés', qui: 'Express', vierge: false };   // ce que js/game.js écrivait
  const vides = () => S.lireIndex().parties.filter(p => pret && S.estVide(p)).length;
  const aMontrer = () => S.lireIndex().parties.filter(p => !pret || !S.estVide(p)).length;

  memoire.clear();
  for (let k = 0; k < 4; k++) { S.nouvellePartie('table'); S.ecrirePartieActive(fantome, RESUME_D_AVANT); }
  exiger('commencer quatre fois sans piger laisse une seule partie, vide, et le menu n\'en compte aucune', pret && S.lireIndex().parties.length === 1 && vides() === 1 && aMontrer() === 0, `${S.lireIndex().parties.length} partie(s) · ${aMontrer()} au menu`);

  memoire.clear();
  for (let k = 0; k < 24; k++) { S.nouvellePartie('saison'); S.ecrirePartieActive(vraie(`Joueur ${k}`), { etape: 'Repêchage · 1/6 signés', qui: 'Express', vierge: false }); }
  const vraies = S.lireIndex().parties.map(p => [p.id, memoire.get(`cap82_partie_${p.id}`)]);
  S.nouvellePartie('table'); S.ecrirePartieActive(fantome, RESUME_D_AVANT);
  const restees = vraies.filter(([id, txt]) => memoire.get(`cap82_partie_${id}`) === txt).length;
  exiger('24 vraies parties, puis commencer sans piger : les 24 restent, au caractère près', restees === 24, `${restees} sur 24`);
  S.ecrirePartieActive(vraie('La première pige'), { etape: 'Repêchage · 1/6 signés', qui: 'Express', vierge: false });
  const ix = S.lireIndex();
  exiger('la première pige en fait une vraie : alors seulement, la plus vieille part (24 au plus)', ix.parties.length === 24 && !memoire.has(`cap82_partie_${vraies[0][0]}`) && memoire.has(`cap82_partie_${vraies[1][0]}`), `${ix.parties.length} parties`);

  memoire.clear();
  S.nouvellePartie('saison'); S.ecrirePartieActive(vraie('Gardée'), { etape: 'Journée 12', qui: 'Express', vierge: false });
  const idVraie = S.lireIndex().actif, texteVraie = memoire.get(`cap82_partie_${idVraie}`);
  const idCopie = S.copier(idVraie);
  for (let k = 0; k < 3; k++) { S.activer(idVraie); const ixF = S.lireIndex(), id = `fantome${k}`; memoire.set(`cap82_partie_${id}`, JSON.stringify(fantome)); ixF.parties.push({ id, genre: 'saison', titre: 'Le 82-0', cree: k, maj: k, resume: RESUME_D_AVANT }); ixF.actif = id; memoire.set('cap82_parties', JSON.stringify(ixF)); }
  const partis = pret ? S.nettoyerLesFantomes() : 0, apres = S.lireIndex();
  exiger('les fantômes déjà nés partent au démarrage ; la vraie, sa copie et l\'active restent, au caractère près',
    partis === 2 && apres.parties.length === 3 && memoire.get(`cap82_partie_${idVraie}`) === texteVraie && apres.parties.some(p => p.id === idCopie) && apres.actif === 'fantome2' && !memoire.has('cap82_partie_fantome0'),
    `${partis} partis · ${apres.parties.map(p => p.id === idVraie ? 'la vraie' : p.id === idCopie ? 'la copie' : p.id).join(', ')}`);
}

/*
 * LA COLLECTION DU MATCH À CARTES, AU CARTABLE (V35 ; JP, 10 déc. 2026 : *la collection vit dans ton cartable*). Un cartable
 * d'avant, sans elle, se relit tel quel et la lire n'écrit rien (la synchro croirait l'appareil changé) ; gardée, elle revient
 * entière à côté des joueurs, sous la même clé. Depuis le 18 déc. 2026 (V36, tranche 2 ; JP : *la force ne passe pas d'une run
 * à l'autre : tout repart à zéro*), elle n'est que l'album : une pochette y verse ses cartes (nouvelle, puis doublon), mais ses
 * charges d'adjoint et les bonus sont à la run ; une collection d'avant se relit sans sa force, qu'une run en cours reçoit une
 * fois ; au sifflet, la run nourrit sa force à elle (js/run.js `nourrirLaRun`). Les deux runs de suite : check_repart.
 */
{
  const { jeuDuCartable, garderLeJeu } = await import('../js/cartable.js');
  const { COLLECTION, collectionNeuve, relireLaCollection, tirerLesCartes, A_COLLECTIONNER, paquetDeDepart } = await import('../js/collection.js');
  const { cartesDeLaRun, nourrirLaRun, heriterDeLaCollection, nombreDeCartes } = await import('../js/run.js');
  const exemplaires = J => Object.values(J.cartes).reduce((s, x) => s + x.n, 0), album = J => Object.keys(J).sort().join() === 'cartes,jetons';
  memoire.clear();
  const avant = JSON.stringify({ v: 1, joueurs: { '1993-94_MTL_8470000': { v: { commune: 1 }, n: 1 } }, migre: true });
  memoire.set('cap82_cartable', avant);
  const lu = jeuDuCartable();
  exiger('un cartable d\'avant, sans collection, se relit tel quel, et le lire n\'écrit rien', lu === null && relireLaCollection(lu) === null && memoire.get('cap82_cartable') === avant && memoire.size === 1);
  const J = collectionNeuve();
  exiger('la collection neuve : le lot de départ à l\'album, tous ses exemplaires (quinze depuis la V36), et rien d\'autre que ses jetons', exemplaires(J) === Object.values(paquetDeDepart()).reduce((a, n) => a + n, 0) && exemplaires(J) === 15 && J.jetons === COLLECTION.JETONS_DE_DEPART && album(J), `${exemplaires(J)} exemplaires`);
  garderLeJeu(J);
  const c = JSON.parse(memoire.get('cap82_cartable')), relue = relireLaCollection(jeuDuCartable());
  exiger('gardée, la collection revient entière, et les joueurs du cartable ne bougent pas', JSON.stringify(relue) === JSON.stringify(J) && c.joueurs['1993-94_MTL_8470000'].n === 1 && [...memoire.keys()].join() === 'cap82_cartable');
  // UNE COLLECTION D'AVANT (V36, tranche 2) : sa force (charges, maudites, comptes, bonus, le paquet d'avant le 12 déc.) ne se relit pas.
  const vieille = { cartes: { gloria: { n: 1, niv: 3, compte: 4 }, inconnue: { n: 2 }, deuxun: { n: 1 } }, adjoints: { physio: 2, parti: 1 }, maudites: { crampe: 1 }, bonus: { plus: 1, garantie: 2 }, paquet: { gloria: 1, deuxun: 5 }, jetons: -3 };
  const x = relireLaCollection(vieille);
  exiger('une collection d\'avant se relit sans sa force (charges, maudites, comptes, bonus, paquet), sans les cartes parties, ses jetons bornés',
    album(x) && !x.cartes.inconnue && JSON.stringify(x.cartes.gloria) === '{"n":1,"niv":3}' && x.jetons === 0, JSON.stringify(x));
  // Une run · bêta entamée avant la reçoit, une fois, avec les bonus gagnés juste avant et pas encore versés ; une run neuve ou finie, rien.
  const R0 = { cartes: true, phase: 'bureau', paquet: { gloria: 1, deuxun: 2 }, achetees: { gloria: 1 }, apres: { bonusCarte: 'plus' }, bonusBilan: 'garantie' };
  const recu = heriterDeLaCollection(R0, vieille), encore = heriterDeLaCollection(R0, vieille), auMatch = cartesDeLaRun(R0);
  exiger('une run · bêta entamée avant la reçoit une fois : ses charges, ses maudites, le compte de ses cartes, ses bonus (et ceux pas encore versés)',
    recu && !encore && JSON.stringify(R0.charges) === '{"physio":2}' && R0.maudites.crampe === 1 && R0.comptes.gloria === 4 && R0.bonus.plus === 2 && R0.bonus.garantie === 3 && !R0.apres.bonusCarte && !('bonusBilan' in R0)
      && !auMatch.some(y => y.cle === 'crampe') && auMatch.find(y => y.cle === 'gloria').compte === 4,
    `charges ${JSON.stringify(R0.charges)} · maudites ${JSON.stringify(R0.maudites)} · comptes ${JSON.stringify(R0.comptes)} · bonus ${JSON.stringify(R0.bonus)}`);
  const Rn = { cartes: true, phase: 'bureau', deck: null, paquet: { deuxun: 2 }, achetees: {}, charges: {}, maudites: {}, comptes: {}, bonus: { plus: 0, garantie: 0 } }, Rf = { cartes: true, phase: 'fin', paquet: {} };
  exiger('une run neuve, ou finie, ne reçoit rien de la collection', !heriterDeLaCollection(Rn, vieille) && !heriterDeLaCollection(Rf, vieille) && JSON.stringify(Rn.charges) === '{}' && !('charges' in Rf));
  // L'ÉPURATION (V36, § 3.8) : une run · bêta qui nomme des cartes parties les voit devenir celles qui les absorbent (une seule
  // par carte) ; une carte qu'aucune n'absorbe quitte la run ; une fois.
  { const { convertirLaRun } = await import('../js/run.js'), fs = await import('node:fs');
    const table = JSON.parse(fs.readFileSync(new URL('../data/cartes-absorbees.json', import.meta.url), 'utf8'));
    const Rv = { cartes: true, phase: 'bureau', paquet: { transversale: 1, deuxun: 2, michigan: 1, egal: 1 }, achetees: { transversale: 1, michigan: 1, egal: 1 }, comptes: { trentecinq: 3 }, maudites: {},
      enCours: { paquet: [{ cle: 'transversale' }] } };
    const cv = convertirLaRun(Rv, table), encore = convertirLaRun(Rv, table), neuve = convertirLaRun({ cartes: true, paquet: { deuxun: 2 }, achetees: {} }, table);
    exiger('une run d\'avant l\'épuration : ses cartes parties deviennent celles qui les absorbent, une seule de la même ; la carte morte part ; une fois',
      !!cv && JSON.stringify(Rv.paquet) === '{"deuxun":1,"relais":1}' && Rv.achetees.deuxun === 1 && Rv.achetees.relais === 1 && !Rv.achetees.michigan && cv.n === 2 && cv.parties === 1 && cv.devenues.includes('relais')
        && !('trentecinq' in Rv.comptes) && encore === null && neuve === null,
      cv ? `${cv.n} devenues (${cv.devenues.join(', ')}), ${cv.parties} partie ; paquet ${JSON.stringify(Rv.paquet)}` : 'rien converti'); }
  // Les cartes d'une pochette (js/collection.js `tirerLesCartes`) : un dé fixe sort la même carte, nouvelle puis doublon.
  const K = { cartes: {}, jetons: 0 };
  const de = (() => { let i = 0; return () => (i++ === 0 ? 0.99 : i % 2 === 0 ? 0.99 : 0); })();
  const s1 = tirerLesCartes(K, de);
  exiger('une pochette verse ses cartes à la collection : nouvelle, puis doublon', s1.length === COLLECTION.PAR_POCHETTE && s1[0].sort === 'nouvelle' && s1[1].sort === 'doublon' && K.cartes[s1[0].cle].n === COLLECTION.PAR_POCHETTE,
    s1.map(y => `${y.cle} ${y.sort}`).join(', '));
  // Les huit cartes de badge sortent des pochettes comme les autres (JP, 14 déc. 2026) : sur 400 pochettes d'une graine, chacune est sortie.
  { const { DU_BADGE } = await import('../js/combat.js'), { generateur } = await import('../js/util.js');
    const B = collectionNeuve(), jet = generateur('badges:pochettes'), vues = new Set();
    for (let i = 0; i < 400; i++) for (const y of tirerLesCartes(B, jet)) if (DU_BADGE.has(y.cle)) vues.add(y.cle);
    exiger('les huit cartes de badge sortent des pochettes, et se gardent à la collection', vues.size === 8 && [...DU_BADGE].every(k => A_COLLECTIONNER.includes(k) && B.cartes[k]), `${vues.size} sur 8 en 400 pochettes`); }
  const bonus = { plus: 1, garantie: 1 };
  const s2 = tirerLesCartes(K, () => 0.5, { bonus });
  exiger('les bonus de la run se consomment à sa pochette suivante : une carte de plus, et la première au niveau garanti', s2.length === COLLECTION.PAR_POCHETTE + 1 && s2[0].niv >= COLLECTION.GARANTIE_NIVEAU && s2[1].niv === 2 && bonus.plus === 0 && bonus.garantie === 0 && album(K),
    s2.map(y => y.niv).join(' '));
  const s3 = tirerLesCartes(K, () => 0.1);
  exiger('une fois sur quatre, une des cartes est une charge d\'adjoint, que la collection ne garde pas', s3.length === COLLECTION.PAR_POCHETTE && s3.filter(y => y.adjoint).length === 1 && album(K), s3.map(y => y.adjoint || y.cle).join(', '));
  const s4 = tirerLesCartes(K, () => 0.3, { plancher: 2 });
  exiger('le plancher d\'une pochette tient : aucune carte sous son niveau', s4.every(y => y.adjoint || y.niv >= 2), s4.map(y => y.niv).join(' '));
  // NOURRIR LA RUN, au sifflet : les charges jouées en sortent, celles du club d'abord (il en reste au plus ce que la ceinture garde).
  const v = { gagne: true, ot: false, gf: 3, ga: 0, local: false }, run = (paquet, plus = {}) => ({ graine: 'g', matchs: [], cartes: true, paquet, achetees: { ...paquet }, charges: {}, maudites: {}, comptes: {}, bonus: { plus: 0, garantie: 0 }, ...plus });
  const Rc = run({ gloria: 1 }, { charges: { physio: 2, video: 1 }, achetees: { gloria: 1, batonchanceux: 1 } });
  nourrirLaRun(Rc, { r: v, ceinture: { physio: 1, video: 3 } });
  exiger('les charges jouées sortent de la run, celles du club d\'abord', JSON.stringify(Rc.charges) === '{"physio":1,"video":1}', JSON.stringify(Rc.charges));
  // LA CARTE QUI GRANDIT (V35, mécanique 2) : son compte se nourrit au paquet de la run, part au match, et se brise.
  nourrirLaRun(Rc, { r: v, ceinture: {} });
  exiger('une carte qui grandit au paquet compte ses victoires à la run, et le compte part au match', Rc.comptes.gloria === 2 && cartesDeLaRun(Rc).find(y => y.cle === 'gloria').compte === 2, JSON.stringify(Rc.comptes));
  exiger('hors du paquet, elle ne grandit pas', !Rc.comptes.batonchanceux);
  nourrirLaRun(Rc, { r: { ...v, gagne: false }, ceinture: {} });
  exiger('une défaite brise Gloria', !Rc.comptes.gloria);
  // LA CARTE MAUDITE (V35, mécanique 6) : le pacte signé se brise et fait entrer une maudite, qui prend une place du deck ; l'aumônier la sort.
  const Rp = run({ pacte: 1 });
  nourrirLaRun(Rp, { r: { ...v, collection: { entrees: ['crampe'], sorties: [], brisees: ['pacte'] } }, ceinture: {} });
  exiger('le pacte signé se brise, sa maudite entre à la run, hors de tes cartes : elle prendra une place du deck', !Rp.paquet.pacte && !Rp.achetees.pacte && Rp.maudites.crampe === 1 && !cartesDeLaRun(Rp).some(y => y.cle === 'crampe'));
  nourrirLaRun(Rp, { r: { ...v, collection: { entrees: [], sorties: ['crampe'], brisees: [] } }, ceinture: {} });
  exiger('l\'aumônier sort la maudite pour de bon', !Rp.maudites.crampe);
  // UN DECK (V43, V49) : une run d'avant garde toutes ses cartes, celles qui attendaient à l'atelier comprises, et un match à cartes commencé se rejoue du début ; une fois.
  const Ra = run({ deuxun: 1 }, { achetees: { gloria: 1, riposte: 2 }, enCours: { graine: 'x' }, plan: { marque: { cle: 'sortie' } } }), prises = heriterDeLaCollection(Ra, null), un = JSON.stringify(Ra), attendu = Object.entries({ ...paquetDeDepart() }).reduce((a, [, k]) => a + k, 0);
  exiger('une run d\'avant le deck garde toutes ses cartes, l\'atelier compris, et part d\'un deck d\'office ; son plan s\'en va, une fois', prises === true && Ra.deck === null && !('plan' in Ra) && !('enCours' in Ra) && Ra.paquet.gloria >= 1 && Ra.paquet.riposte === 1 && nombreDeCartes(Ra) > attendu && !heriterDeLaCollection(Ra, null) && JSON.stringify(Ra) === un, `${nombreDeCartes(Ra)} cartes, le lot de départ en a ${attendu}`);
}
/*
 * UN TOURNOI SUR TABLE FINI SE DIT FINI (la revue du 21 déc. 2026 : le menu offrait « Continuer » à un tournoi qui avait son
 * champion). Un fini d'avant, au résumé « Le tournoi sur table », se marque au démarrage (`migrer`) ; un tournoi en cours et
 * un 82-0 ne bougent pas. Le menu lit `fini` et offre « Revoir » (js/menu.js).
 */
{
  memoire.clear();
  const { migrer } = await import('../js/sauvegardes.js');
  const poser = (id, genre, resume, data) => { memoire.set(`cap82_partie_${id}`, JSON.stringify(data)); return { id, genre, titre: genre, cree: 1, maj: 1, resume }; };
  memoire.set('cap82_parties', JSON.stringify({ actif: 'a', parties: [
    poser('a', 'table', { etape: 'Le tournoi sur table', qui: 'Express' }, { bonus: 'TABLE', tournoi: { champion: 3, series: {} } }),
    poser('b', 'table', { etape: 'Le tournoi sur table', qui: 'Express' }, { bonus: 'TABLE', tournoi: { champion: null, series: null } }),
    poser('c', 'table', { etape: 'Le tournoi sur table', qui: 'Express' }, { bonus: 'TABLE', tournoi: { champion: 0, series: {} } }),
    poser('d', 'saison', { etape: 'Bilan · 50-25-7', qui: 'Vestiaire' }, { bonus: 'SAISON', partie: { graine: 1 } }),
  ] }));
  migrer();
  const r = Object.fromEntries(lireIndex().parties.map(x => [x.id, x.resume]));
  exiger('un tournoi sur table fini d\'avant se marque fini au démarrage, perdu ou gagné', r.a.fini === true && r.a.etape === 'Tournoi fini · perdu' && r.c.fini === true && r.c.etape === 'Tournoi fini · gagné', `${r.a.etape} · ${r.c.etape}`);
  exiger('un tournoi en cours et un 82-0 ne bougent pas', !r.b.fini && r.b.etape === 'Le tournoi sur table' && !r.d.fini && r.d.etape === 'Bilan · 50-25-7');
  const menu = (await import('node:fs')).readFileSync(new URL('../js/menu.js', import.meta.url), 'utf8');
  exiger('le menu offre « Revoir » à une partie finie, au front et dans la liste', (menu.match(/resume\.fini \? 'Revoir'/g) || []).length === 2);
}
verdict('Le fichier transférable');
