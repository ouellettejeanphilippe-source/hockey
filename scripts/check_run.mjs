/*
 * LA SAISON DU ROGUE TIENT SES RÈGLES (V30, docs/refonte-v30-2.md § 3, § 9). Le robot bâtisseur (scripts/lib/run_robot.mjs)
 * joue une run entière par les fonctions du jeu (js/run.js), deux fois la même graine — la seconde gardée puis relue de sa
 * sauvegarde en pleine saison — et on lit ses runs contre les invariants :
 *
 *   LE REPÊCHAGE   trois pièces sur le banc avant le premier tour ; vingt-trois joueurs, personne deux fois, les cases du jeu
 *                  tenues (13 ou 14 avants, 7 ou 8 défenseurs, 2 ou 3 gardiens), la masse sous le plafond moins l'espace gardé ; au
 *                  premier soir, chaque patineur habillé joue à sa position (JP, 13 déc. 2026) ;
 *   LA LIGUE       trente et un clubs, un par franchise ; rien n'est joué d'avance (avant ton match, aucun jour à venir n'est
 *                  joué) ; à la fin, 82 matchs par club, autant de victoires que de défaites, autant de buts pour que contre ;
 *                  ta fiche se recompte de tes matchs, tes buts de ceux de tes joueurs ;
 *   LES STATS      ce que chacun a fait chez toi (ses matchs, ses points, son +/−, ses minutes, ses mises en échec…) se
 *                  recompte des feuilles par le compte du moteur ; chaque but hors de l'avantage dit qui était sur la glace ;
 *                  en séries, la saison et les séries se lisent à part (`statsDe`) : les séries recomptées de leurs feuilles ;
 *   LE SOIR        les faits de Ce soir (le comparatif, la forme, vos matchs, les clés) se recomptent de ce qui est déjà
 *                  joué ; une à trois clés, toutes différentes ;
 *   CE SOIR (V34)  le soir naît au bureau et porte ses gestes : une affiche posée, l'auxiliaire choisi et ta chance écrite
 *                  survivent à une pochette ouverte et à garder-relire ; poser puis retirer une affiche laisse la sauvegarde
 *                  identique ; ta chance s'écrit une fois (ni le gardien ni un échange de cases ne la changent) et le soir
 *                  suivant n'en a pas ; un soir de trou, « Au match » ouvre le ballottage et la réponse lance le match, un
 *                  trou refusé ne se redemande pas, de sa ligne rouge la réponse ramène au bureau ; une histoire pas ouverte
 *                  tombe quand le match part, et la suivante attend son repos ; une sauvegarde d'avant la V34 se relit (à
 *                  la feuille avec son affiche posée, à l'ouverture d'un quart, au bureau, au ballottage) ; le gardien que
 *                  « Leur alignement » nomme est celui que le match envoie (la feuille du match le dit) ; leur numéro un
 *                  garde sa vraie part des matchs en saison (jamais l'auxiliaire tous les soirs), et chaque match en séries ;
 *                  à la cédule (tranche 2 bis), un soir du quart posé d'avance réserve une affiche, retiré il rend la même
 *                  sauvegarde, jamais le rival, l'élite ni un autre quart, et le soir venu il est en affiche ;
 *   LE QUART       quatre quarts de 21, 20, 21 et 20 matchs ; trois objectifs, recomptés des matchs joués ; deux manqués coûtent
 *                  un cœur, sauf au dernier quart pour un club des seize ; jamais sous zéro cœur ;
 *   LES GROS       au plus trois affiches posées par quart ; un gros match gagné ouvre trois portes dont le club battu ;
 *                  la caisse jamais sous zéro, le plafond jamais dépassé, une pochette de chaque sorte au plus par quart ;
 *   LE GARDIEN     après chaque match, le filet revient au partant (le jeu ne choisit pas à ta place, il n'oublie pas non plus) ;
 *                  ce que Ce soir dit de chacun (son départ de suite, le départ où il s'use, ses jambes) est ce que le moteur lira ;
 *   LES SÉRIES     les seize premiers, huit séries puis quatre, deux, une ; quatre victoires pour passer ; une série perdue finit
 *                  la run ; hors des seize, pas de séries ;
 *   LA FIN         les médailles recomptées (les quarts, les rondes, la caisse à dix jetons pour une) ;
 *   LA GRAINE      la même graine rejoue la même run, gardée et relue ou non, quelle que soit celle jouée avant elle.
 *
 *   node scripts/check_run.mjs            (une vingtaine de secondes, dans `tout.mjs` ; `GRAINE`, 7 ; `ROBOT`, malin)
 */
import { SLOTS, getPersonKey, getPlayerKey, getPositionPenalty, penaliteAdaptee, compterFeuilles, jambesGardien, activeLineup, PART_AUX_MIN, PART_AUX_MAX } from '../js/sim.js';
import { groupeDuJoueur as groupeDe } from '../js/niveaux.js';
import { RUN, GALONS, MISSIONS, missionDuMoment, STATS, STATS_G, CLUB, LIGUEUR, statsDe, faitsDuSoir, caseApresSignature, remplacantsDuSoir, retoursDuJour, ceQuiCloche, coteDe, CLOCHE, derniersMatchsDe, echangerDeuxCases, refusDe, siTenu, accordsDe, effectifDe, masseDe, medaillesDe, classement, matchPasse, dernierMatch,
  rangerAuMieux, garderLaCarte, prixDeLaPochette, nombreDeCartes, cartesDeLaRun, preparerAuxCartes, figer, ouvrirSeance, trouDuSoir, ouvrirLeBallottage, reclamer, offresVues, poserLAffiche, encercler, soirsAPoser, affichesLibres, choisirLeFilet, leurFilet, ecrireLaChance, etatDuFilet, estUnDuel, histoireDuJour, jouerLeMatch, conclure, continuer, pieceReglee, apresLesPortes, apresLeBilan, quitterLeMarche, lireLeQuart, acheterLaPochette, prixDe, signer, sortantsPour, masseApres, DESTIN, destinDuJour, dechirable, dechirer, echangeDuSiecle, faireLEchangeDuSiecle, finir, pointsDe } from '../js/run.js';
import { CARTES } from '../js/combat.js';
import { CAP, CASES_DE_BASE as CASES_RUN } from '../js/sim.js';
import { jouerLaRun, DONNEES, soirsDuMalin, rouvrir } from './lib/run_robot.mjs';
import { creerLaRun, gratuitsDe, ouvrirSansJetons, prendSaPlace, donnables, sejourDe } from '../js/run.js';
import { PIECE_DU_COACH } from '../js/pieces.js';
import { controleDuMeta } from '../js/rogue.js';
import { collectionNeuve, paquetDeDepart, COLLECTION } from '../js/collection.js';
import { exiger, informer, verdict } from './verdict.mjs';

// La run à cartes (le seul Rogue depuis le 31 déc. 2026) ; BETA=0 : une run d'avant, sans cartes, qui se finit encore avec ses règles. Ses gros matchs sont joués au match à cartes (au hasard de la graine) et comptés au sifflet.
const GRAINE = Number(process.env.GRAINE ?? 7), ROBOT = process.env.ROBOT || 'malin', BETA = process.env.BETA !== '0';
// POSEE=navette|deuxvolets|directeur (V35) : la même run, la carte de run posée au départ ; le plafond tient pareil.
const POSEE = process.env.POSEE || null;
const fautes = {};
const faute = (k, mot) => { (fautes[k] = fautes[k] || []).push(mot); };
const ok = k => !(fautes[k] || []).length;
const dit = k => (fautes[k] || []).slice(0, 3).join(' · ');
const copie = x => JSON.parse(JSON.stringify(x));

function jouer(relireA) {
  const vu = { repeches: 0, bancAuPremierTour: null, portes: 0, grosGagnes: 0, pochettes: {}, feuilles: 0, coeurs: RUN.COEURS, galons: 0, stats: {}, glace: [0, 0], cles: {}, jeu: 0, subs: 0, retours: 0, cloche: {}, marques: 0, soirs: 0, lancees: [0, 0], echanges: 0, gardes: {}, filets: [0, 0], leurG: null, leursFilets: 0, numerosUn: 0, filetsUn: null, moments: {} };
  const garde = (nom, S, plus = {}) => { if (!vu.gardes[nom]) vu.gardes[nom] = { R: copie(figer(S)), ...plus }; };
  return jouerLaRun(ROBOT, GRAINE, { relireA, beta: BETA, posee: POSEE, espion: (m, S, x) => {
    const R = S.R;
    // La première run (V34, tranche 4) : la mission du moment est pas encore faite, et sa fonction sert là ; signer aux trois
    // joueurs la fait.
    const mi = missionDuMoment(S);
    if (mi) { if (R.missions.includes(mi.cle) || !mi.sert(S)) faute('missions', `${mi.cle} au match ${R.matchs.length}`); if ((vu.missions = vu.missions || []).at(-1) !== mi.cle) vu.missions.push(mi.cle); }
    if (m === 'signe' && R.missions && R.phase === 'portes' && !R.portes.pochette && !R.missions.includes('signer')) faute('missions', 'signer sans la mission');
    // Le club-école (V35) : posée pour un instant, la navette retranche la moitié de chaque réserviste ; remonter un réserviste
    // qui ferait déborder le plafond est refusé, et refusé, l'échange ne bouge rien.
    if (m === 'match' && !vu.ecole && R.phase !== 'repechage' && R.matchs.length >= 10) {
      const avant = R.regles.posee; delete R.regles.posee;
      const plein = masseDe(S), civils = effectifDe(S).filter(p => CASES_RUN.find(c => S.roster[c.i] === p).scratch);
      R.regles.posee = 'navette';
      const moitie = masseDe(S), attendu = plein - civils.reduce((t, p) => t + RUN.ECOLE * prixDe(S, p), 0);
      const plafond = R.plafond, civ = CASES_RUN.find(c => c.scratch && S.roster[c.i] && !S.toi.injured.has(S.roster[c.i]));
      R.plafond = Infinity;
      const hab = civ && CASES_RUN.find(c => !c.scratch && S.roster[c.i] && !S.toi.injured.has(S.roster[c.i]) && prixDe(S, S.roster[c.i]) !== prixDe(S, S.roster[civ.i]) && refusDe(S, civ.i, c.i) == null);
      // Le plus cher des deux part en civil d'abord ; puis, le plafond posé à la masse, le remonter déborderait.
      const tourne = hab && prixDe(S, S.roster[civ.i]) < prixDe(S, S.roster[hab.i]) && echangerDeuxCases(S, civ.i, hab.i);
      let ref = null, bouge = null, pareil = false;
      if (hab) {
        R.plafond = masseDe(S);
        const avantCases = JSON.stringify(CASES_RUN.map(c => S.roster[c.i] && S.roster[c.i].n));
        ref = refusDe(S, civ.i, hab.i); bouge = echangerDeuxCases(S, civ.i, hab.i);
        pareil = avantCases === JSON.stringify(CASES_RUN.map(c => S.roster[c.i] && S.roster[c.i].n));
        R.plafond = Infinity;
        if (tourne) echangerDeuxCases(S, civ.i, hab.i);
      }
      R.plafond = plafond; if (avant) R.regles.posee = avant; else delete R.regles.posee;
      vu.ecole = [civils.length > 0 && Math.abs(moitie - attendu) < 1 && moitie < plein && !!hab && !!ref && !!ref.plafond && bouge === false && pareil,
        `${civils.length} réserviste(s) : ${Math.round(plein / 1e5) / 10} M$ puis ${Math.round(moitie / 1e5) / 10} M$ ; ${hab ? `remonter le plus cher au plafond plein : ${ref && ref.plafond ? 'refusé' : 'accepté'}${pareil ? ', rien ne bouge' : ''}` : 'aucune paire à essayer'}`];
    }
    // UNE HISTOIRE SORT À SON MOMENT (l'audit des modes, 19 déc. 2026) : celle d'un gros match le matin d'un gros match que le
    // quart annonce, celle d'une ronde le matin du premier match d'une ronde, celle du lundi en saison.
    if (m === 'histoire') {
      const n = R.matchs.length, mo = x.H.moment;
      vu.moments[mo] = (vu.moments[mo] || 0) + 1;
      const juste = mo === 'ronde' ? !!R.series && !R.series.moi.w && !R.series.moi.l : mo === 'gros' ? !R.series && !!R.quart.gros[n] : !R.series;
      if (!juste) faute('histoire', `« ${x.cle} » (${mo}) au match ${n + 1}`);
    }
    if (m === 'repeche') {
      if (vu.repeches === 0) vu.bancAuPremierTour = R.banc.length;
      vu.repeches++;
      if (masseDe(S) > CAP - RUN.ESPACE) faute('repechage', `masse ${masseDe(S)} au tour ${vu.repeches}`);
    } else if (m === 'quart' && R.quart.n === 1) garde('quart', S);
    else if (m === 'ballottage') garde('ballottage', S);
    else if (m === 'bureau' && !R.series && R.soir) {
      // Des matins gardés pour les éprouver à part, sur une copie (plus bas) : un trou, une histoire qui attend, un soir ordinaire.
      const trou = trouDuSoir(S), h = trou ? null : histoireDuJour(S), loin = R.matchs.length < R.quart.fin - RUN.REPOS_HISTOIRE - 1;
      if (R.derniere && !trou) garde('dechire', S);
      if (trou) garde('trou', S);
      else if (h && R.soir.sorte === 'match' && loin) garde('histoire', S, { cle: h.cle });
      else if (!h && R.soir.sorte === 'match' && R.quart.affiches > 0 && loin && R.matchs.length > 5 && !R.soir.chance) garde('ordinaire', S);
    } else if (m === 'quart' && R.quart.n === 0) {
      const js = effectifDe(S), n = { F: 0, D: 0, G: 0 };
      for (const p of js) n[groupeDe(p)]++;
      if (js.length !== 23 || new Set(js.map(getPersonKey)).size !== 23) faute('repechage', `${js.length} joueurs`);
      if (n.F < 13 || n.F > 14 || n.D < 7 || n.D > 8 || n.G < 2 || n.G > 3) faute('repechage', `composition ${n.F}-${n.D}-${n.G}`);
      // Chacun à sa position au départ (JP, 13 déc. 2026) : aucune case de patineur habillé vide ni tenue hors position.
      for (const s of SLOTS) { if (s.scratch || s.extra || s.group === 'G') continue; const p = S.roster[s.i]; if (!p || getPositionPenalty(p, s) > 0) faute('positions', `${p ? p.n : 'personne'} à ${s.role} (${s.label})`); }
      if (R.ligue.clubs.length !== RUN.LIGUE.CLUBS || new Set(R.ligue.clubs.map(c => c.t)).size !== RUN.LIGUE.CLUBS) faute('ligue', 'les clubs de la ligue');
    } else if (m === 'soir') {
      vu.feuilles++;
      vu.leurG = leurFilet(S);
      // Le renfort : au premier match d'une ronde après la première, il a eu lieu ; la caisse n'est jamais sous zéro.
      const X = R.series;
      if (X && X.ronde > 0 && !X.moi.w && !X.moi.l && X.renfort !== X.ronde) faute('renfort', `ronde ${X.ronde + 1} sans renfort`);
      if (R.jetons < 0) faute('renfort', `caisse ${R.jetons}`);
      // En séries, leur numéro un garde chaque match (JP, 7 déc. 2026).
      if (R.soir.sorte === 'serie') { vu.numerosUn++; if (vu.leurG !== activeLineup(S.equipes[R.soir.i])[SLOTS.find(s => s.group === 'G' && !s.scratch).i]) faute('leurFilet', `en séries, ${vu.leurG ? vu.leurG.n : 'personne'} au lieu de leur numéro un`); }
      // Rien n'est joué d'avance : la ligue en est au plus au jour de ton match.
      if (!R.series && R.ligue.jour > R.soir.jour) faute('avance', `la ligue au jour ${R.ligue.jour} avant ton match du jour ${R.soir.jour}`);
      // Les faits du soir (3 déc. 2026) : chaque chiffre du comparatif et chaque clé se recompte de ce qui est déjà joué.
      const T = faitsDuSoir(S), F = R.ligue.fiches, i = R.soir.i, mj = f => f[0] + f[1] + f[2], de = k => T.lignes.find(x => x.k === k);
      const an = j => (F[j][CLUB.OAN] ? F[j][CLUB.BAN] / F[j][CLUB.OAN] : null), rangAN = j => (an(j) == null ? null : 1 + F.filter((_, k) => an(k) != null && an(k) > an(j)).length);   // aucun avantage encore : aucun rang, à l'écran non plus
      if (T.mj[0] !== mj(F[0]) || T.mj[1] !== mj(F[i])) faute('soir', `${T.mj} matchs pour ${mj(F[0])} et ${mj(F[i])}`);
      if (mj(F[i]) && Math.abs(de('bp').eux - F[i][CLUB.BP] / mj(F[i])) > 1e-9) faute('soir', 'leurs buts par match');
      if (an(0) != null && (de('an').rangMoi !== rangAN(0) || de('an').rangEux !== rangAN(i))) faute('soir', `le rang de l'avantage : ${de('an').rangMoi} et ${de('an').rangEux}, ${rangAN(0)} et ${rangAN(i)} recomptés`);
      if (T.forme.moi.length !== Math.min(10, R.matchs.length) || (T.forme.eux.match(/V/g) || []).length > F[i][0] || T.forme.eux.length > mj(F[i])) faute('soir', `la forme : ${T.forme.moi} · ${T.forme.eux}`);
      if (T.contre.length !== R.matchs.filter(y => y.i === i).length) faute('soir', 'vos matchs');
      if (!T.cles.length || T.cles.length > 3 || new Set(T.cles.map(x => x.sorte)).size !== T.cles.length) faute('soir', `les clés : ${T.cles.map(x => x.sorte)}`);
      for (const x of T.cles) {
        vu.cles[x.sorte] = (vu.cles[x.sorte] || 0) + 1;
        if (x.sorte === 'meneur' && (x.r < 1 || x.r > 15 || (R.ligue.pts[getPlayerKey(x.p)] || [])[0] !== x.g)) faute('soir', 'leur meneur');
        if (x.sorte === 'suiteEux' && !new RegExp(`${x.n > 0 ? 'V' : '[DP]'}{${Math.abs(x.n)}}$`).test(T.forme.eux)) faute('soir', `leur séquence : ${x.n} pour ${T.forme.eux}`);
        if ((x.sorte === 'dos' && !R.soir.dos) || (x.sorte === 'leurDos' && !R.soir.leurDos)) faute('soir', 'le dos-à-dos');
      }
      if (T.cles.length === 3 && T.cles.some(x => x.sorte === 'jeu')) vu.jeu++;
      // Les lignes (3 déc. 2026) : dire où un arrivant jouerait ne bouge rien ; qui joue pour un blessé est chez toi (un prêt compris), en santé.
      const avant = JSON.stringify(Object.values(S.roster).map(p => p && getPlayerKey(p))), sortant = effectifDe(S).find(p => p.p !== 'G'), neuf = S.ligue[0].pool.find(p => groupeDe(p) === groupeDe(sortant));
      const ou = caseApresSignature(S, neuf, sortant);
      if (!ou || !ou.cas || ou.avec.includes(neuf) || JSON.stringify(Object.values(S.roster).map(p => p && getPlayerKey(p))) !== avant) faute('lignes', 'dire où il jouerait a bougé tes lignes');
      // Un échange ne bouge que ses deux cases (5 déc. 2026 : tes trios restent où tu les mets) ; défait, tout est comme avant ; un gardien à l'avant se refuse, et dit pourquoi.
      const cles = () => SLOTS.map(s => { const p = S.roster[s.i]; return p ? getPlayerKey(p) : ''; }), A0 = cles();
      const liens = () => accordsDe(S).flatMap((l, u) => l.map(x => `${u}:${x.aff.cle}`)).sort();
      const prevu = siTenu(S, 0, 9), depart = liens();
      if (JSON.stringify(prevu) !== JSON.stringify(siTenu(S, 9, 0)) || cles().join() !== A0.join()) faute('lignes', 'prévision différente en sens inverse ou non réversible');
      if (echangerDeuxCases(S, 0, 9)) {
        const attendus = new Set(depart);
        for (const x of [...prevu.moins, ...prevu.deplaces]) attendus.delete(`${x.de ?? x.u}:${x.cle}`);
        for (const x of [...prevu.plus, ...prevu.deplaces]) attendus.add(`${x.u}:${x.cle}`);
        if ([...attendus].sort().join() !== liens().join()) faute('lignes', 'les accords promis diffèrent de ceux des quatre trios');
        const A1 = cles();
        if (A1.some((k, i) => k !== A0[i] && i !== 0 && i !== 9) || A1[0] !== A0[9] || A1[9] !== A0[0]) faute('lignes', 'un échange a bougé une autre case');
        echangerDeuxCases(S, 0, 9);
        if (cles().join() !== A0.join()) faute('lignes', 'défaire ne ramène pas tes lignes');
        vu.echanges++;
      }
      const G = SLOTS.find(s => s.group === 'G' && !s.scratch);
      if (S.roster[0] && S.roster[G.i] && (echangerDeuxCases(S, 0, G.i) || !refusDe(S, 0, G.i))) faute('lignes', 'un avant devant le filet');
      for (const x of remplacantsDuSoir(S)) {
        vu.subs++;
        if (!S.toi.injured.has(x.blesse) || (x.pour && (S.toi.injured.has(x.pour) || !Object.values(S.roster).includes(x.pour)))) faute('lignes', `${x.blesse.n} : son remplaçant`);
      }
      vu.retours += retoursDuJour(S).length;
      // Devant le filet (V34) : ce que Ce soir dit de chaque gardien est ce que le moteur lira — son départ dans sa suite, ses
      // jambes de ce soir, et le départ où il s'use : le premier où `jambesGardien` lui en retire.
      for (const g of SLOTS.filter(c => c.group === 'G' && !c.scratch).map(c => S.roster[c.i]).filter(Boolean)) {
        const e = etatDuFilet(g), au = k => jambesGardien({ ...g, _suite: k - 1, _aine: 0 });
        vu.filets[e.jambes < 100 ? 1 : 0]++;
        if (e.depart !== (g._suite || 0) + 1 || e.jambes !== Math.round(jambesGardien(g)) || !(au(e.use) < 100) || au(e.use - 1) !== 100 || ((g._aine || 0) === 0 && (e.jambes < 100) !== (e.depart >= e.use))) faute('phrase', `${g.n} : ${JSON.stringify(e)}, ${g._suite || 0} départs de suite`);
      }
      // Ce qui cloche : une marque sur un habillé en santé, à son seuil ; le réserviste qui le dépasse est en civil, en santé, du même groupe, et jouerait sa case à sa position.
      vu.soirs++;
      // LES NOUVELLES SEULEMENT (JP, 20 déc. 2026, sur carte : « Compter les nouvelles ») : une marque qui persiste — la même case, la
      // même sorte, le même joueur — compte une fois tant qu'elle dure ; ce robot ne corrige rien, elle revenait chaque soir.
      const hier = vu.hier || new Set(), ce = new Set();
      for (const [i, c] of ceQuiCloche(S)) {
        const p = S.roster[i], cle = `${i}|${c.sorte}|${p ? getPlayerKey(p) : ''}`;
        ce.add(cle);
        vu.cloche[c.sorte] = (vu.cloche[c.sorte] || 0) + 1; if (!hier.has(cle)) vu.marques++;
        if (!p || S.toi.injured.has(p) || SLOTS[i].scratch) faute('cloche', `la case ${i}`);
        if (c.sorte === 'jambes' && !(c.n < CLOCHE.JAMBES)) faute('cloche', `des jambes à ${c.n}`);
        if (c.sorte === 'panne' && derniersMatchsDe(S, p, 10).some(m => m.b)) faute('cloche', `${p.n} en panne, un but à ses dix derniers`);
        if (c.sorte === 'mieux' && (S.toi.injured.has(c.p) || groupeDe(c.p) !== groupeDe(p) || coteDe(S, c.p) - coteDe(S, p) < CLOCHE.MIEUX || penaliteAdaptee(c.p, SLOTS[i]) >= CLOCHE.POSITION || !SLOTS.some(x => x.scratch && S.roster[x.i] === c.p))) faute('cloche', `${c.p.n} meilleur que ${p.n}`);
      }
      vu.hier = ce;
    } else if (m === 'match') {
      // Leur gardien (V34) : celui que « Leur alignement » nommait avant le match est celui de la feuille du match.
      const gEux = x.feuille[x.cote === 'A' ? 'gardienB' : 'gardienA'];
      vu.leursFilets++;
      if (!gEux || vu.leurG !== gEux) faute('leurFilet', `match ${R.matchs.length} : annoncé ${vu.leurG ? vu.leurG.n : 'personne'}, dans le filet ${gEux ? gEux.n : 'personne'}`);
      // La lancée des deux côtés (4 déc. 2026) : des joueurs sur leur lancée chez toi et en face, dans la saison.
      const LL = x.feuille.lancees; if (LL) { vu.lancees[0] += LL[x.cote].length; vu.lancees[1] += LL[x.cote === 'A' ? 'B' : 'A'].length; }
      // Les galons du soir : ceux d'un match, dans un gros match seulement, chacun à son seuil ; ceux de la saison, à leur seuil.
      for (const g of R.apres.galons || []) {
        const SEUIL = { chapeau: GALONS.CHAPEAU, jeuBlanc: GALONS.JEU_BLANC, grandMatch: GALONS.GRAND_SOIR, mur: GALONS.MUR, cinquanteButs: GALONS.BUTS, centPoints: GALONS.POINTS }[g.type];
        if (['chapeau', 'grandMatch', 'jeuBlanc', 'mur'].includes(g.type) && !x.duel) faute('galons', `${g.type} gravé un soir ordinaire (match ${R.matchs.length})`);
        if (SEUIL != null && !(g.extra >= SEUIL)) faute('galons', `${g.type} sous son seuil (${g.extra})`);
        vu.galons++;
      }
      // Les stats de chacun, recomptées à côté : le compte du moteur sur chaque feuille, pour tes habillés et ton gardien.
      {
        const f = x.feuille, C = compterFeuilles([f]), plus = (p, v) => { const k = getPlayerKey(p), l = vu.stats[k] = vu.stats[k] || v.map(() => 0); v.forEach((n, i) => { l[i] += n; }); };
        for (const p of f.alignes[x.cote]) { const c = C.get(p); plus(p, [c.gp, c.g, c.a, c.sh, c.pm, c.pim, c.coups, c.blocs, c.toi, c.ppp, c.shp, c.gwg]); }
        const g = x.cote === 'A' ? f.gardienA : f.gardienB, cg = g && C.get(g);
        if (g) plus(g, [1, 0, 0, 0, 0, 0, cg.bl, cg.dq]);
        // Chaque but hors de l'avantage numérique dit qui était sur la glace : le +/− de la feuille.
        for (const b of f.buts) if (!b.an && !b.fusillade) { vu.glace[1]++; if ((b.pour || []).length) vu.glace[0]++; }
      }
      // La feuille de match gardée (JP, 25 nov. 2026 : *la feuille de match, partout*) : relue des archives, elle compte
      // de chacun ce que la feuille complète comptait, et dit les mêmes buts, les mêmes tirs, les mêmes arrêts.
      {
        const f = x.feuille, k = R.matchs.length - 1, M = matchPasse(S, k), dit = `match ${k + 1}`;
        if (!M) faute('archives', `${dit} : rien aux archives`);
        else {
          // Côté par côté : un joueur signé depuis chez le club affronté porte la même clé des deux bords.
          const C = compterFeuilles([f]), D = compterFeuilles([M.f]);
          for (const cote of ['A', 'B']) {
            const relus = new Map([...M.f.alignes[cote], cote === 'A' ? M.f.gardienA : M.f.gardienB].filter(Boolean).map(p => [getPlayerKey(p), p]));
            for (const p of [...f.alignes[cote], cote === 'A' ? f.gardienA : f.gardienB].filter(Boolean)) {
              const c = C.get(p), q = relus.get(getPlayerKey(p)), d = q && D.get(q);
              if (!d) { faute('archives', `${dit} : ${p.n} absent`); continue; }
              const autres = ['gp', 'g', 'a', 'pts', 'sh', 'pm', 'pim', 'coups', 'blocs', 'ppp', 'shp', 'gwg', 'w', 'l', 'sa', 'sv', 'ga', 'bl', 'dq'].filter(k2 => c[k2] !== d[k2]);
              if (autres.length || Math.abs(c.toi - d.toi) > 0.051) faute('archives', `${dit} : ${p.n} ${autres.join(',') || 'toi'}`);
            }
          }
          const buts = F => F.buts.map(b => [b.cote, b.instant, b.marqueur && getPlayerKey(b.marqueur), (b.passeurs || []).map(getPlayerKey), !!b.an, !!b.dn, !!b.fusillade]);
          if (JSON.stringify(buts(f)) !== JSON.stringify(buts(M.f))) faute('archives', `${dit} : les buts`);
          if (JSON.stringify([f.tirs, f.arrets.A, f.arrets.B, f.vainqueur, !!f.ot, f.gfA, f.gfB]) !== JSON.stringify([M.f.tirs, M.f.arrets.A, M.f.arrets.B, M.f.vainqueur, M.f.ot, M.f.gfA, M.f.gfB])) faute('archives', `${dit} : les tirs, les arrêts ou le pointage`);
          // « (12e) » : avant ce match, chaque pointeur du soir avait ce que le dernier match dit de lui, de son côté (la même clé peut jouer des deux bords).
          const avant = dernierMatch(S).avant, pointeurs = new Set(f.buts.flatMap(b => [b.marqueur, ...(b.passeurs || [])]).filter(Boolean));
          for (const p of pointeurs) { const a = avant.get(p), cote = F => q => F.alignes.A.includes(q) || q === F.gardienA, chezA = cote(f)(p), b = [...M.avant].find(([q]) => getPlayerKey(q) === getPlayerKey(p) && cote(M.f)(q) === chezA); if (a && (!b || b[1].g !== a.g || b[1].a !== a.a)) faute('archives', `${dit} : avant, ${p.n}`); }
          if ((M.e.cote === 'A' ? M.A : M.B) !== S.toi || M.e.gf !== x.gf || M.e.ga !== x.ga) faute('archives', `${dit} : sa tête`);
          vu.archives = (vu.archives || 0) + 1;
        }
      }
      if (S.toi._filetMatch !== 'partant') faute('filet', `match ${R.matchs.length}`);
      if (R.jetons < 0) faute('caisse', `${R.jetons} jetons au match ${R.matchs.length}`);
      if (masseDe(S) > R.plafond) faute('plafond', `match ${R.matchs.length}`);
      if (x.duel && x.gagne && !R.series) { vu.grosGagnes++; if (!R.suite.includes('portes')) faute('portes', `gros match gagné sans portes (match ${R.matchs.length})`); }
      if (!R.series && R.suite.includes('portes') && R.portes.affronte !== `${R.apres.s}:${R.apres.t}`) faute('portes', 'le club battu n\'est pas une des portes');
    } else if (m === 'portes') {
      if (!R.portes.pochette && (R.portes.offerts || []).filter(Boolean).length === 3) garde('siecle', S);
      if (!R.portes.pochette) { vu.portes++; if (R.portes.clubs.length !== RUN.PORTES) faute('portes', `${R.portes.clubs.length} portes`); }
      if (masseDe(S) > R.plafond) faute('plafond', 'aux portes');
    } else if (m === 'pochette') {
      const k = `${R.quart.n}:${x}`;
      vu.pochettes[k] = (vu.pochettes[k] || 0) + 1;
      // Le Rogue : une de chaque sorte par quart. La bêta : sans limite, la pochette est mixte et son prix monte dans le quart.
      if (!BETA && vu.pochettes[k] > 1) faute('pochettes', k);
      // Sans jetons (1er janv. 2027) : trois joueurs au plus, aucune carte, rien à payer ; et le donné tient encore son contrat jusqu'à l'échange.
      if (BETA && !RUN.MIXTE[x]) { const P = R.portes; if (P.prix || P.cartes || !P.joueurs.length || P.joueurs.length > 3 || (x === 'j:echange') !== !!P.donne) faute('pochettes', `${k} : ${P.prix} jetons, ${P.joueurs.length} joueur(s)`); }
      else if (BETA) { const M = RUN.MIXTE[x], P = R.portes, du = Math.round(M.base * (1 + RUN.MIXTE.PAS * (vu.pochettes[k] - 1)));
        if (P.prix !== du || P.joueurs.length > M.joueurs || !(P.cartes || []).length || P.cartes.some(c => c.cle && c.niv < M.plancher)) faute('pochettes', `${k} : ${P.prix} jetons pour ${du}, ${P.joueurs.length} joueur(s), ${(P.cartes || []).length} carte(s)`); }
    } else if (m === 'bilan') {
      const Q = R.quart, ms = R.matchs.slice(Q.debut, Q.fin), pts = ms.reduce((a, y) => a + (y.gagne ? 2 : y.ot ? 1 : 0), 0);
      const rival = ms.find(y => y.sorte === 'rival'), affiches = ms.filter(y => y.sorte === 'affiche');
      if (ms.length !== RUN.QUARTS[Q.n] || R.matchs.length !== Q.fin) faute('quart', `quart ${Q.n + 1} : ${ms.length} matchs`);
      if (affiches.length > RUN.AFFICHES) faute('affiches', `${affiches.length} au quart ${Q.n + 1}`);
      if (!rival || ms.filter(y => y.sorte === 'rival').length !== 1) faute('quart', `quart ${Q.n + 1} : le rival`);
      const valeurs = { points: pts, rival: rival && rival.gagne ? 1 : 0, place: x.rang, gros: ms.filter(y => (y.sorte === 'affiche' || y.enjeu) && y.gagne).length };
      for (const o of x.objectifs) {
        if (o.sorte in valeurs && o.valeur !== valeurs[o.sorte]) faute('objectifs', `quart ${Q.n + 1}, ${o.sorte} : ${o.valeur} au bilan, ${valeurs[o.sorte]} recompté`);
        if (o.tenu !== (o.sorte === 'place' ? o.valeur <= o.cible : o.valeur >= o.cible)) faute('objectifs', `quart ${Q.n + 1}, ${o.sorte} : tenu mal jugé`);
      }
      const tenus = x.objectifs.filter(o => o.tenu).length, qualifie = Q.n === 3 && x.rang <= RUN.LIGUE.PLACES;
      if (x.objectifs.length !== 3 || x.tenus !== tenus || x.tenu !== (tenus >= 2 || qualifie)) faute('objectifs', `quart ${Q.n + 1} : le bilan`);
      if (vu.coeurs - R.coeurs !== (x.tenu ? 0 : 1) || R.coeurs < 0) faute('coeurs', `quart ${Q.n + 1} : ${vu.coeurs} → ${R.coeurs}`);
      vu.coeurs = R.coeurs;
      if (Q.n === 3) {
        // La saison finie : 82 matchs par club, la ligue en équilibre, ta fiche et tes buts recomptés.
        const F = R.ligue.fiches, saison = R.matchs.slice(0, RUN.LIGUE.MATCHS);
        if (F.some(f => f[0] + f[1] + f[2] !== RUN.LIGUE.MATCHS)) faute('ligue', 'un club n\'a pas joué 82 matchs');
        if (F.reduce((a, f) => a + f[0], 0) !== F.reduce((a, f) => a + f[1] + f[2], 0)) faute('ligue', 'les victoires et les défaites');
        if (F.reduce((a, f) => a + f[3], 0) !== F.reduce((a, f) => a + f[4], 0)) faute('ligue', 'les buts pour et contre');
        const v = saison.filter(y => y.gagne).length, dp = saison.filter(y => !y.gagne && y.ot).length;
        if (F[0][0] !== v || F[0][2] !== dp || F[0][1] !== RUN.LIGUE.MATCHS - v - dp) faute('fiche', `${F[0].slice(0, 3).join('-')} au classement, ${v}-${RUN.LIGUE.MATCHS - v - dp}-${dp} recompté`);
        const buts = Object.values(R.stats).filter(s => s.length === 12).reduce((a, s) => a + s[STATS.B], 0);
        if (buts !== F[0][3]) faute('fiche', `${buts} buts chez tes joueurs, ${F[0][3]} au classement`);
        // Ce que la ligue garde de chacun s'équilibre : un tir pour est un tir contre, un but en avantage est un but accordé en
        // désavantage, une occasion de l'un est celle de l'autre.
        const tot = k => F.reduce((a, f) => a + (f[k] || 0), 0), G = Object.values(R.ligue.gardiens || {}), totG = k => G.reduce((a, g) => a + g[k], 0);
        if (tot(CLUB.TP) !== tot(CLUB.TC) || tot(CLUB.BAN) !== tot(CLUB.BDN) || tot(CLUB.OAN) !== tot(CLUB.ODN) || !(tot(CLUB.TP) > 0 && tot(CLUB.OAN) > 0 && tot(CLUB.PUN) > 0)) faute('ligue', `les stats des clubs : ${tot(CLUB.TP)} tirs pour, ${tot(CLUB.TC)} contre ; ${tot(CLUB.BAN)} buts en avantage, ${tot(CLUB.BDN)} accordés`);
        // Chaque match a son gardien gagnant : ceux des autres clubs à la ligue, les tiens dans tes stats (une seule maison chacun).
        // (Tes gardiens d'aujourd'hui et ceux qui sont sortis : un gardien échangé garde ses victoires chez toi.)
        const miensG = Object.keys(R.stats).filter(k => { const q = S.trouver(k); return q && q.p === 'G'; }).map(k => R.stats[k] || []), totM = k => miensG.reduce((a, g) => a + (g[k] || 0), 0);
        if (totG(STATS_G.V) + totM(STATS_G.V) !== tot(CLUB.V) || totG(STATS_G.D) + totM(STATS_G.D) !== tot(CLUB.V) + tot(CLUB.P) + tot(CLUB.DP) || totG(STATS_G.BC) + totM(STATS_G.BC) !== tot(CLUB.BC)) faute('ligue', `les gardiens : ${totG(STATS_G.V) + totM(STATS_G.V)} victoires pour ${tot(CLUB.V)}, ${totG(STATS_G.D) + totM(STATS_G.D)} départs`);
        // Tes joueurs ne sont pas comptés une deuxième fois à la ligue : personne de ton effectif n'y a plus de matchs que son club n'en a joué.
        for (const [k, l] of Object.entries(R.ligue.pts)) if ((l[LIGUEUR.PJ] || 0) > RUN.LIGUE.MATCHS) faute('ligue', `${k} : ${l[LIGUEUR.PJ]} matchs à la ligue`);
        vu.rangFinal = classement(S).indexOf(0) + 1;
      }
    } else if (m === 'fin') {
      const X = R.series, F = R.fin;
      // Leur filet en saison : dans chaque club de la ligue, le numéro un a gardé sa part des matchs, entre la moitié et
      // ce que la part d'un auxiliaire laisse (`PART_AUX_MAX`, `PART_AUX_MIN`), à un match près ; l'auxiliaire a gardé le reste.
      if (R.matchs.length >= 82) {
        const G1 = SLOTS.find(s => s.group === 'G' && !s.scratch), D = p => ((R.ligue.gardiens || {})[getPlayerKey(p)] || [])[STATS_G.D] || 0;
        const parts = S.equipes.slice(1).map((t, k) => { const f = R.ligue.fiches[k + 1], mj = f[0] + f[1] + f[2], un = t.roster[G1.i]; return un && mj ? D(un) / mj : null; }).filter(x => x != null);
        vu.filetsUn = [Math.min(...parts), Math.max(...parts), parts.length];
        if (vu.filetsUn[0] < 1 - PART_AUX_MAX - 0.02 || vu.filetsUn[1] > 1 - PART_AUX_MIN + 0.02) faute('rotation', `la part du numéro un va de ${Math.round(100 * vu.filetsUn[0])} à ${Math.round(100 * vu.filetsUn[1])} %`);
      }
      if (X) {
        if (X.tetes.length !== 16 || !X.tetes.includes(0)) faute('series', 'les seize');
        X.rondes.forEach((r, k) => { if (r.length !== 8 >> k) faute('series', `ronde ${k + 1} : ${r.length} séries`); });
        if (X.faites.some(f => f.w !== RUN.SERIE) || F.rondes !== X.faites.length || F.coupe !== (X.faites.length === 4)) faute('series', 'les rondes gagnées');
        if (!F.coupe && F.cause !== 'serie') faute('series', `fin ${F.cause} en séries`);
        if (vu.rangFinal > RUN.LIGUE.PLACES) faute('series', `${vu.rangFinal}e en séries`);
      } else if (F.cause === 'saison' && vu.rangFinal <= RUN.LIGUE.PLACES) faute('series', 'un club des seize sans séries');
      if (F.cause === 'congedie' && R.coeurs !== 0) faute('coeurs', 'congédié avec un cœur');
      if (F.medailles !== medaillesDe(R, F.rondes, F.coupe) || F.caisse !== Math.floor(Math.max(0, R.jetons) / RUN.JETONS_PAR_MEDAILLE)) faute('medailles', `${F.medailles}`);
      if (new Set(R.vus).size !== R.vus.length) faute('vus', 'une personne deux fois dans la run');
      if ((R.galons || []).filter(g => g.type !== 'coupe').length !== vu.galons) faute('galons', `${(R.galons || []).length} galons gardés pour ${vu.galons} vus aux matchs`);
      // Les stats de chacun se recomptent des feuilles : un patineur, ses douze chiffres ; un gardien, ses départs, ses blanchissages, ses départs de qualité.
      for (const [k, l] of Object.entries(vu.stats)) {
        const s = R.stats[k] || [];
        const ecart = l.length === 12 ? l.findIndex((n, i) => Math.abs(n - (s[i] || 0)) > (i === STATS.TG ? 0.6 : 0)) : [[0, STATS_G.D], [6, STATS_G.BL], [7, STATS_G.DQ]].findIndex(([i, j]) => l[i] !== (s[j] || 0));
        if (ecart >= 0) faute('stats', `${k} : ${JSON.stringify(l)} recompté, ${JSON.stringify(s)} gardé`);
      }
      // La saison et les séries à part (3 déc. 2026) : les séries recomptées de leurs feuilles de match, la saison ce qui reste.
      const enSeries = R.matchs.filter(y => y.sorte === 'serie'), Ps = statsDe(S, 'series'), Pr = statsDe(S, 'saison'), gardien = k => { const q = S.trouver(k); return q && q.p === 'G'; };
      const somme = (T, garde, i) => Object.keys(T).filter(k => !!gardien(k) === garde).reduce((a, k) => a + (T[k][i] || 0), 0);
      vu.parts = enSeries.length;
      if (somme(Ps, true, STATS_G.D) !== enSeries.length || somme(Pr, true, STATS_G.D) !== R.matchs.length - enSeries.length) faute('parts', `${somme(Ps, true, STATS_G.D)} départs en séries pour ${enSeries.length} matchs, ${somme(Pr, true, STATS_G.D)} en saison pour ${R.matchs.length - enSeries.length}`);
      if (somme(Ps, false, STATS.B) !== enSeries.reduce((a, y) => a + y.gf, 0)) faute('parts', `${somme(Ps, false, STATS.B)} buts en séries chez tes joueurs, ${enSeries.reduce((a, y) => a + y.gf, 0)} à tes matchs`);
      for (const [k, x] of Object.entries(Ps)) { const i = x.findIndex((v, j) => !(gardien(k) ? false : j === STATS.PM) && v > ((R.stats[k] || [])[j] || 0) + (j === STATS.TG && !gardien(k) ? 0.6 : 0)); if (i >= 0) faute('parts', `${k} : plus en séries qu'en tout (${JSON.stringify(x)})`); }
      if (vu.glace[0] !== vu.glace[1]) faute('stats', `${vu.glace[0]} buts sur ${vu.glace[1]} disent qui était sur la glace`);
      vu.fin = true;
    }
  } }).then(r => ({ r, vu }));
}
const t0 = Date.now();
const A = await jouer(null), B = await jouer(30);
/*
 * CE SOIR (V34, docs/refonte-v34.md § 9), éprouvé à part : des matins de la run A, gardés puis rouverts en copie
 * (`ouvrirSeance`), où l'on fait les gestes de l'écran par les fonctions du cœur. La run A n'en sait rien.
 */
const V34 = {};
{
  const G = A.vu.gardes, ouvrir = R => ouvrirSeance(DONNEES, copie(R)), soir = S => JSON.stringify(S.R.soir);
  // Jusqu'au prochain matin : le match joué, puis tout ce qui s'ouvre de lui, passé.
  const auMatin = S => {
    conclure(S, jouerLeMatch(S));
    for (let k = 0; S.R.phase !== 'bureau' && S.R.phase !== 'fin' && k < 12; k++) ({ resultat: continuer, piece: pieceReglee, portes: apresLesPortes, bilan: apresLeBilan, marche: quitterLeMarche }[S.R.phase] || (() => { throw new Error(`phase ${S.R.phase}`); }))(S);
    if (S.R.phase === 'bureau' && !S.R.quart.lu) lireLeQuart(S);
  };
  if (G.ordinaire) {
    // « Ranger au mieux » (JP, 28 déc. 2026 : *deux gars bon trio, mais mauvaise position*) : tes lignes brouillées, le bouton remet
    // chacun à sa position ; jamais, dans une ligne, deux joueurs qu'un échange placerait mieux.
    const S = ouvrir(G.ordinaire.R), cases = SLOTS.filter(s => S.roster[s.i] && !s.scratch && s.group !== 'G'), mal = (p, s) => getPositionPenalty(p, s);
    const ratees = () => cases.flatMap((s, i) => cases.slice(i + 1).filter(t => t.group === s.group && t.unit === s.unit).filter(t => { const p = S.roster[s.i], q = S.roster[t.i]; return mal(p, t) + mal(q, s) < mal(p, s) + mal(q, t); }));
    for (const g of ['F', 'D']) { const c = cases.filter(s => s.group === g), j = c.map(s => S.roster[s.i]); c.forEach((s, i) => { S.roster[s.i] = j[(i + 1) % j.length]; }); }
    const brouillees = ratees().length, range = rangerAuMieux(S), hors = cases.filter(s => mal(S.roster[s.i], s) > 0).length;
    // Un seul hors position au plus ; davantage seulement si ces joueurs-là ne peuvent pas faire mieux (JP, 30 déc. 2026, sur carte : « Oui, le mieux
    // possible »). `mini` : les cases qu'aucun placement ne remplit à la bonne position (un couplage maximal, joueurs et cases).
    const ici = cases.map(s => S.roster[s.i]), prise = new Map();
    const placer = (p, vues) => cases.some((s, k) => mal(p, s) === 0 && !vues.has(k) && (vues.add(k), !prise.has(k) || placer(prise.get(k), vues)) && (prise.set(k, p), true));
    const mini = cases.length - ici.filter(p => placer(p, new Set())).length;
    V34.ranger = [range && brouillees > 0 && !ratees().length && hors <= Math.max(1, mini), `${brouillees} échanges à faire avant, ${ratees().length} après, ${hors} hors position (au mieux ${mini})`];
  }
  if (G.ordinaire) {
    // Le soir porte ses gestes : l'affiche, l'auxiliaire, ta chance ; une pochette ouverte puis réglée, gardé puis relu, le soir est le même.
    const S = ouvrir(G.ordinaire.R), ne = !!S.R.soir && S.R.soir.k === S.R.matchs.length && S.R.soir.sorte === 'match' && !S.R.soir.chance;
    const a = JSON.stringify(figer(S));
    const posee = poserLAffiche(S, true), b = JSON.stringify(figer(S)), retiree = poserLAffiche(S, false), c = JSON.stringify(figer(S));
    V34.affiche = [ne && posee && retiree && a === c && a !== b, ne ? (a === c ? 'la même sauvegarde' : 'la sauvegarde a changé') : 'le soir n\'est pas né au bureau'];
    poserLAffiche(S, true); choisirLeFilet(S, 'aux'); ecrireLaChance(S, { v: 13, n: 40 });
    const voulu = soir(S);
    // (La caisse garnie, la pochette Bronze du quart encore à l'étal : la copie seulement.)
    S.R.jetons = Math.max(S.R.jetons, RUN.POCHETTES['j:bronze']); S.R.quart.pochettes = S.R.quart.pochettes.filter(k => k !== 'j:bronze');
    const pochette = acheterLaPochette(S, 'j:bronze', S.ligue[0].pool.slice(0, 3)) && S.R.phase === 'portes' && apresLesPortes(S) === 'bureau';
    const S2 = ouvrir(figer(S));
    V34.gestes = [pochette && soir(S) === voulu && soir(S2) === voulu && S2.R.phase === 'bureau' && S2.R.soir.sorte === 'affiche' && estUnDuel(S2.R.soir) && S2.R.soir.filet === 'aux' && S2.toi._filetMatch === 'aux' && S2.R.soir.chance.v === 13,
      `${pochette ? 'une pochette ouverte' : 'la pochette ne s\'ouvre pas'}, gardé puis relu : ${soir(S2) === voulu ? 'le même soir' : `${soir(S2)} au lieu de ${voulu}`}`];
    // Ta chance s'écrit une fois : ni le gardien, ni un échange de cases, ni un second compte ne la changent ; le soir suivant n'en a pas, et son filet est au partant.
    const S3 = ouvrir(G.ordinaire.R);
    ecrireLaChance(S3, { v: 13, n: 40 }); choisirLeFilet(S3, 'aux');
    const echange = echangerDeuxCases(S3, 0, 9) || echangerDeuxCases(S3, 0, 3) || echangerDeuxCases(S3, 12, 14);
    ecrireLaChance(S3, { v: 31, n: 40 }); poserLAffiche(S3, true); poserLAffiche(S3, false); choisirLeFilet(S3, 'partant');
    const fixe = S3.R.soir.chance.v === 13 && S3.R.soir.chance.n === 40;
    auMatin(S3);
    const neuf = S3.R.phase === 'bureau' && !!S3.R.soir && S3.R.soir.k === S3.R.matchs.length && !S3.R.soir.chance && !S3.R.soir.filet && S3.toi._filetMatch === 'partant';
    V34.chance = [fixe && echange && neuf, `${fixe ? 'la même après le gardien, un échange de cases et un second compte' : `elle a bougé : ${JSON.stringify(S3.R.soir.chance)}`} ; le soir suivant : ${neuf ? 'pas encore de chance, le filet au partant' : JSON.stringify(S3.R.soir)}`];
    // Une sauvegarde d'avant la V34, à la feuille du soir, son affiche posée : elle rouvre au bureau, le même soir, en duel.
    const S4 = ouvrir(G.ordinaire.R); poserLAffiche(S4, true);
    const vieille = copie(figer(S4)); vieille.phase = 'feuille'; delete vieille.quart.lu;
    const S5 = ouvrir(vieille), vieux = copie(G.ordinaire.R); vieux.soir = null; delete vieux.quart.lu;
    const S6 = ouvrir(vieux);
    V34.avant = [['à la feuille, son affiche posée', S5.R.phase === 'bureau' && S5.R.soir.sorte === 'affiche' && S5.R.soir.k === S5.R.matchs.length && S5.R.quart.lu === true && estUnDuel(S5.R.soir)],
      ['au bureau', S6.R.phase === 'bureau' && S6.R.quart.lu === true && !!S6.R.soir && S6.R.soir.k === S6.R.matchs.length && S6.R.soir.sorte === 'match']];
    // La cédule (V34, tranche 2 bis) : un soir du quart posé d'avance réserve une affiche, puis retiré rend la même sauvegarde ;
    // ni le rival, ni l'élite, ni un match d'un autre quart, ni plus d'affiches que le quart n'en a ; gardé puis relu, il arrive
    // en affiche le soir venu, et sa réserve devient ce soir-là.
    const S7 = ouvrir(G.ordinaire.R), Q7 = S7.R.quart, k0 = S7.R.soir.k, avant = JSON.stringify(figer(S7)), libres = affichesLibres(S7.R);
    const aPoser = soirsAPoser(S7).filter(m => m.k > k0), cible = aPoser[0];
    const pose = !!cible && encercler(S7, cible.k, true) && affichesLibres(S7.R) === libres - 1, retire = !!cible && encercler(S7, cible.k, false) && JSON.stringify(figer(S7)) === avant;
    const interdits = [...Object.keys(Q7.gros).map(Number).filter(k => k > k0), Q7.fin].every(k => !encercler(S7, k, true));
    aPoser.slice(0, libres).forEach(m => encercler(S7, m.k, true));
    const plein = affichesLibres(S7.R) === libres - Math.min(libres, aPoser.length) && (aPoser.length <= libres || (!poserLAffiche(S7, true) && !encercler(S7, aPoser[libres].k, true)));
    const S8 = ouvrir(G.ordinaire.R);
    if (cible) encercler(S8, cible.k, true);
    const S9 = ouvrir(figer(S8));
    for (let k = 0; S9.R.phase === 'bureau' && S9.R.soir && S9.R.soir.k < (cible ? cible.k : 0) && k < 30; k++) auMatin(S9);
    const arrive = !!cible && S9.R.soir && S9.R.soir.k === cible.k && S9.R.soir.sorte === 'affiche' && estUnDuel(S9.R.soir) && !(S9.R.quart.encercles || []).includes(cible.k) && affichesLibres(S9.R) === S9.R.quart.affiches - 1;
    V34.cedule = [pose && retire && interdits && plein && arrive,
      cible ? `match ${cible.k + 1} : ${pose ? 'posé d\'avance' : 'pas posé'}, ${retire ? 'retiré, la même sauvegarde' : 'retiré, la sauvegarde a changé'} ; ${interdits ? 'le rival, l\'élite et le quart suivant refusés' : 'un soir interdit a été posé'} ; ${plein ? `${libres} au plus` : 'une affiche de trop'} ; ${arrive ? 'gardé, relu, arrivé en affiche' : `le soir venu : ${JSON.stringify(S9.R.soir && S9.R.soir.sorte)}`}` : 'aucun soir à poser d\'avance'];
  }
  if (G.quart && V34.avant) {
    // … à l'ouverture d'un quart (c'était une phase) : au bureau, la vue du quart pas encore lue, le soir né dessous.
    const vieux = copie(G.quart.R); vieux.phase = 'quart'; vieux.soir = null; delete vieux.quart.lu;
    const S = ouvrir(vieux), ouverte = S.R.phase === 'bureau' && S.R.quart.lu === false && !!S.R.soir;
    lireLeQuart(S);
    V34.avant.push(['à l\'ouverture d\'un quart', ouverte && S.R.quart.lu === true && S.R.soir.k === S.R.matchs.length]);
  }
  // Un soir de trou : celui de la run s'il y en a eu un, sinon un soir ordinaire dont cinq ailiers se blessent.
  const troue = G.trou ? G.trou.R : G.ordinaire ? (() => { const R = copie(G.ordinaire.R); for (const i of [11, 9, 8, 6, 5]) { const j = R.joueurs.find(x => x.i === i); if (j) j.bl = 3; } return R; })() : null;
  if (troue && trouDuSoir(ouvrir(troue))) {
    const repondre = (S, prendre) => { let ou = reclamer(S, prendre ? offresVues(S)[0] : null); for (let k = 0; ou === 'ballottage' && k < 8; k++) ou = reclamer(S, prendre ? offresVues(S)[0] : null); return ou; };
    // « Au match » ouvre le ballottage ; la réponse, prise ou refusée, lance le match ; le soir n'a pas bougé.
    const S = ouvrir(troue), avant = soir(S), ouvert = ouvrirLeBallottage(S, { match: true }) && S.R.phase === 'ballottage' && S.R.ballottage.match === true;
    // Gardé au ballottage, relu : la réponse lance encore le match.
    const S1 = ouvrir(figer(S)), pris = repondre(S1, true), prets = S1.R.prets.length;
    const S2 = ouvrir(troue); ouvrirLeBallottage(S2, { match: true });
    const refuse = repondre(S2, false), redemande = !!trouDuSoir(S2) || ouvrirLeBallottage(S2, { match: true });
    // De sa ligne rouge : la réponse ramène au bureau, le match ne part pas.
    const S3 = ouvrir(troue); ouvrirLeBallottage(S3);
    const ligne = reclamer(S3, null);
    V34.trou = [ouvert && pris === 'match' && S1.R.phase === 'bureau' && soir(S1) === avant && prets >= 1 && refuse === 'match' && !redemande && S2.R.refuses.length >= 1 && soir(S2) === avant && ligne === 'bureau',
      `${G.trou ? 'un trou de la run' : 'un trou fabriqué'} : « Au match » ${ouvert ? 'ouvre le ballottage' : 'n\'ouvre rien'} ; réclamé : ${pris}, ${prets} prêt(s) ; refusé : ${refuse}, ${redemande ? 'redemandé' : 'pas redemandé'} ; de sa ligne rouge : ${ligne}`];
    // Une sauvegarde d'avant la V34, au ballottage (il venait avant la feuille, sans soir) : la réponse ramène au bureau, le soir y naît.
    const S4 = ouvrir(troue); ouvrirLeBallottage(S4);
    const vieux = copie(figer(S4)); vieux.soir = null; delete vieux.quart.lu;
    const S5 = ouvrir(vieux), la = S5.R.phase === 'ballottage' && offresVues(S5).length > 0, ou = reclamer(S5, offresVues(S5)[0]);
    if (V34.avant) V34.avant.push(['au ballottage', la && ou === 'bureau' && S5.R.phase === 'bureau' && !!S5.R.soir && S5.R.quart.lu === true]);
  }
  if (G.histoire) {
    // Une histoire pas ouverte : là ce matin, tombée quand le match part ; la suivante attend son repos.
    const S = ouvrir(G.histoire.R), n0 = S.R.matchs.length, h = histoireDuJour(S), la = !!h && h.cle === G.histoire.cle;
    const matins = [];
    // Seule une histoire du lundi attend son repos : un matin de gros match a les siennes.
    const duLundi = () => { const x = histoireDuJour(S); return !!x && x.H.moment === 'lundi'; };
    for (let k = 0; k < RUN.REPOS_HISTOIRE && S.R.phase === 'bureau'; k++) { auMatin(S); if (S.R.phase === 'bureau') matins.push([S.R.matchs.length - n0, duLundi()]); }
    const tot = matins.filter(([d, x]) => x && d < RUN.REPOS_HISTOIRE);
    V34.histoire = [la && S.R.hRepos >= n0 && matins.length === RUN.REPOS_HISTOIRE && !tot.length && !S.R.histoires.includes(G.histoire.cle),
      `${la ? `« ${G.histoire.cle} » au match ${n0 + 1}` : 'pas d\'histoire ce matin-là'} ; les ${matins.length} matins d'après : ${matins.map(([d, x]) => `+${d} ${x ? 'une histoire' : 'rien'}`).join(', ')}`];
  }
}
const empreinte = ({ r }) => JSON.stringify([r.pts, r.rang, r.coeurs, r.fin, r.R.matchs, r.R.ligue && r.R.ligue.fiches, r.R.jetons, r.R.banc, r.R.joueurs.map(j => j.k), r.R.histoires]);

exiger('le repêchage : trois pièces avant le premier tour, vingt-trois tours', A.vu.bancAuPremierTour === 3 && A.vu.repeches === 23, `${A.vu.bancAuPremierTour} pièces, ${A.vu.repeches} tours`);
{
  // Le cartable de départ (JP, 19 déc. 2026 : *cartable de départ*, *fournis au plancher*) : à la toute première run, sous la
  // retenue du club poche, un club modeste fournit dix-sept joueurs, chacun au salaire du plancher ; six tours restent.
  const D = creerLaRun(DONNEES, { graine: 'v30:depart', coach: { cle: Object.keys(PIECE_DU_COACH)[0] }, controle: controleDuMeta({}), depart: true });
  const fournis = effectifDe(D), auPlancher = fournis.every(p => prixDe(D, p) === RUN.REPECHAGE.PLANCHER), club = D.R.depart && D.clubs.find(c => c.s === D.R.depart.s && c.t === D.R.depart.t);
  exiger('le cartable de départ : un club modeste fournit dix-sept joueurs au plancher, six tours restent',
    !!club && club.rang <= RUN.DEPART.BANDE[1] && fournis.length === 17 && D.R.imposes.length === 17 && auPlancher && 23 - fournis.length === 6,
    club ? `${club.t} ${club.s} (rang ${Math.round(100 * club.rang)} %) : ${fournis.length} fournis${auPlancher ? ', tous au plancher' : ''}` : 'aucun club');
}
{
  // Le départ monte d'une run à l'autre (JP, 1er janv. 2027 : *vraiment moins bonne, les premières runs*) : les vestiaires de la run 1 sont les plus pauvres, ceux de la run 5 sont libres.
  const bouts = [1, 2, 3, 4, 5].map(numero => { const D = creerLaRun(DONNEES, { graine: 'v30:montee', coach: { cle: Object.keys(PIECE_DU_COACH)[0] }, depart: true, numero }); return [D.R.regles.vestiaires || 1, D.clubs.find(c => c.s === D.R.rep.club.s && c.t === D.R.rep.club.t)?.rang ?? 0]; });
  exiger('le départ monte d\'une run à l\'autre : les vestiaires du repêchage, du bas de la ligue à la ligue entière', bouts.every(([max, rang], i) => rang <= max && (!i || max > bouts[i - 1][0])) && bouts[4][0] === 1, bouts.map(([m, r], i) => `run ${i + 1} : ${Math.round(100 * r)} % sous ${Math.round(100 * m)} %`).join(', '));
}
{
  // Les deux packs sans jetons (JP, 1er janv. 2027) : un gratuit tous les dix matchs, un joueur donné par soir, et le donné ne se reprend pas.
  const soirs = await soirsDuMalin(11, 12), S = rouvrir(soirs.at(-1)), R = S.R;
  R.gratuits = 0;
  const trois = (d, n) => S.clubs.flatMap(c => c.pool).filter(p => !R.vus.includes(getPersonKey(p)) && (!d || prendSaPlace(S, d, p))).slice(0, n), jetons = R.jetons;
  const avantG = gratuitsDe(R), ouvert = ouvrirSansJetons(S, trois(null, 3)), apresG = gratuitsDe(R); apresLesPortes(S);
  const d = donnables(S)[0], offerts = trois(d, 3), donne = ouvrirSansJetons(S, offerts, d), sortants = sortantsPour(S, offerts[0]), deux = ouvrirSansJetons(S, trois(d, 3), d), cle = getPlayerKey(d);
  apresLesPortes(S);
  const parti = !effectifDe(S).some(p => getPlayerKey(p) === cle), arrive = offerts.find(p => effectifDe(S).some(x => getPersonKey(x) === getPersonKey(p)));
  exiger('le pack gratuit : un tous les dix matchs, sans jeton, et il ne s\'ouvre qu\'une fois', avantG === 1 && ouvert && apresG === 0, `au match ${R.matchs.length} : ${avantG} à ouvrir, puis ${apresG}`);
  exiger('un joueur contre un pack : lui seul sort, il ne revient pas, un seul par soir, et son remplaçant attend cinq matchs', donne && !deux && sortants.length === 1 && sortants[0] === d && parti && !!arrive && !donnables(S).length && sejourDe(S, effectifDe(S).find(x => getPersonKey(x) === getPersonKey(arrive))) === RUN.SEJOUR && masseDe(S) <= R.plafond && R.jetons === jetons,
    `${d.n} donné, ${arrive ? arrive.n : 'personne'} à sa place, ${R.jetons} jetons avant et après`);
}
exiger('le repêchage tient ses cases et son plafond', ok('repechage'), dit('repechage') || 'vingt-trois joueurs, personne deux fois');
exiger('au départ, chaque patineur habillé joue à sa position', ok('positions'), dit('positions') || 'dix-huit cases, aucune hors position');
exiger('la ligue : trente et un clubs, 82 matchs chacun, en équilibre, ses stats aussi (les tirs, les unités spéciales, les gardiens, tes joueurs)', ok('ligue'), dit('ligue'));
exiger('rien n\'est joué d\'avance', ok('avance'), dit('avance') || `${A.vu.feuilles} feuilles lues`);
exiger('ta fiche et tes buts se recomptent de tes matchs et de tes joueurs', ok('fiche'), dit('fiche'));
exiger('les stats de chacun se recomptent des feuilles, et chaque but hors de l\'avantage dit qui était sur la glace', ok('stats'), dit('stats') || `${Object.keys(A.vu.stats).length} joueurs, ${A.vu.glace[1]} buts`);
exiger('la saison et les séries à part : les séries se recomptent de leurs feuilles de match, la saison est ce qui reste', ok('parts') && A.vu.parts > 0, dit('parts') || `${A.vu.parts} matchs de séries`);
exiger('les faits du soir se recomptent de ce qui est joué ; une à trois clés, au moins six sortes dans la saison', ok('soir') && Object.keys(A.vu.cles).length >= 6, dit('soir') || Object.entries(A.vu.cles).map(([k, n]) => `${k} ${n}`).join(' · '));
exiger('la lancée joue des deux côtés : des joueurs sur leur lancée chez toi et en face, dans la saison', A.vu.lancees[0] > 0 && A.vu.lancees[1] > 0, `${A.vu.lancees[0]} soirs-joueurs chez toi, ${A.vu.lancees[1]} en face`);
exiger('ce qui cloche : une marque par habillé en santé, à son seuil, deux sortes au moins dans la saison, trois marques nouvelles par soir au plus chez un robot qui ne corrige rien (une marque qui persiste compte une fois)', ok('cloche') && Object.keys(A.vu.cloche).length >= 2 && A.vu.marques / A.vu.soirs <= 3, dit('cloche') || `${Object.entries(A.vu.cloche).map(([k, n]) => `${k} ${n}`).join(' · ')} ; ${(A.vu.marques / A.vu.soirs).toFixed(1)} par soir`);
exiger('les lignes : dire où un arrivant jouerait ne bouge rien ; un échange ne bouge que ses deux cases et se défait ; qui joue pour un blessé est un des tiens, en santé ; un blessé revient', ok('lignes') && A.vu.subs > 0 && A.vu.retours > 0 && A.vu.echanges > 0, dit('lignes') || `${A.vu.subs} soirs avec un remplaçant, ${A.vu.retours} retours, ${A.vu.echanges} échanges de deux cases défaits`);
exiger('quatre quarts, un rival chacun', ok('quart'), dit('quart'));
exiger('les trois objectifs se recomptent des matchs joués', ok('objectifs'), dit('objectifs') || `${A.r.quarts.length} bilans`);
exiger('deux objectifs manqués coûtent un cœur, jamais sous zéro', ok('coeurs'), dit('coeurs'));
exiger('au plus trois affiches posées par quart', ok('affiches'), dit('affiches'));
exiger('un gros match gagné ouvre trois portes, dont le club battu', ok('portes') && A.vu.portes === A.vu.grosGagnes, dit('portes') || `${A.vu.grosGagnes} gros matchs gagnés, ${A.vu.portes} fois trois portes`);
exiger('la caisse jamais sous zéro, le plafond jamais dépassé', ok('caisse') && ok('plafond'), dit('caisse') || dit('plafond'));
exiger(BETA ? 'la pochette mixte : ses joueurs, ses cartes à leur plancher, et son prix qui monte dans le quart' : 'une pochette de chaque sorte au plus par quart', ok('pochettes'), dit('pochettes') || `${A.r.pochettes} pochettes`);
exiger('après chaque match, le filet revient au partant', ok('filet'), dit('filet'));
exiger('devant le filet : ce que Ce soir dit de chaque gardien (son départ de suite, le départ où il s\'use, ses jambes) est ce que le moteur lira', ok('phrase') && A.vu.filets[0] > 0 && A.vu.filets[1] > 0, dit('phrase') || `${A.vu.filets[0]} soirs-gardiens reposés, ${A.vu.filets[1]} usés`);
exiger('« Leur alignement » nomme le gardien que le match envoie, en saison comme en séries', ok('leurFilet') && A.vu.leursFilets >= 82, dit('leurFilet') || `${A.vu.leursFilets} matchs, le même gardien annoncé et joué`);
exiger('leur filet : en saison, le numéro un de chaque club garde sa vraie part des matchs (de la moitié à 88 %), jamais l\'auxiliaire tous les soirs ; en séries, leur numéro un garde chaque match', ok('rotation') && !!A.vu.filetsUn && A.vu.filetsUn[2] >= 31 && A.vu.numerosUn > 0, dit('rotation') || `${A.vu.filetsUn ? `${A.vu.filetsUn[2]} clubs : de ${Math.round(100 * A.vu.filetsUn[0])} à ${Math.round(100 * A.vu.filetsUn[1])} % des matchs` : 'aucune saison finie'} ; ${A.vu.numerosUn} matchs de séries`);
exiger('le soir porte ses gestes : une affiche posée, l\'auxiliaire et ta chance survivent à une pochette ouverte et à garder-relire', !!V34.gestes && V34.gestes[0], V34.gestes ? V34.gestes[1] : 'aucun soir ordinaire gardé');
exiger('« Ranger au mieux » met chacun à sa position : dans une ligne, aucun échange de deux joueurs ne ferait mieux', !!V34.ranger && V34.ranger[0], V34.ranger ? V34.ranger[1] : 'aucun soir ordinaire gardé');
exiger('poser puis retirer une affiche laisse la sauvegarde identique', !!V34.affiche && V34.affiche[0], V34.affiche ? V34.affiche[1] : 'aucun soir ordinaire gardé');
exiger('à la cédule, un soir du quart se pose d\'avance et se retire (la même sauvegarde), jamais le rival, l\'élite ni un autre quart, jamais plus que le quart n\'en a ; le soir venu, il est en affiche', !!V34.cedule && V34.cedule[0], V34.cedule ? V34.cedule[1] : 'aucun soir ordinaire gardé');
exiger('ta chance s\'écrit une fois : ni le gardien, ni un échange de cases ne la changent ; le soir suivant naît sans elle', !!V34.chance && V34.chance[0], V34.chance ? V34.chance[1] : 'aucun soir ordinaire gardé');
exiger('un soir de trou : « Au match » ouvre le ballottage et la réponse lance le match ; refusé, il ne se redemande pas ; de sa ligne rouge, la réponse ramène au bureau', !!V34.trou && V34.trou[0], V34.trou ? V34.trou[1] : 'aucun trou à éprouver');
exiger('une histoire pas ouverte tombe quand le match part, et la suivante attend son repos', !!V34.histoire && V34.histoire[0], V34.histoire ? V34.histoire[1] : 'aucun matin d\'histoire gardé');
exiger('une sauvegarde d\'avant la V34 se relit : à la feuille avec son affiche posée, au bureau, à l\'ouverture d\'un quart, au ballottage', !!V34.avant && V34.avant.length === 4 && V34.avant.every(x => x[1]), V34.avant ? V34.avant.map(([mot, bon]) => `${mot} : ${bon ? 'relue' : 'NON'}`).join(' · ') : 'aucun soir ordinaire gardé');
exiger('une histoire sort à son moment : un gros match annoncé, le premier match d\'une ronde, sinon le lundi', ok('histoire'), dit('histoire') || Object.entries(A.vu.moments).map(([k, v]) => `${v} ${k}`).join(', ') || 'aucune histoire');
exiger('le club-école : un réserviste n\'y compte qu\'en partie, et le remonter ne fait jamais déborder le plafond', !!A.vu.ecole && A.vu.ecole[0], A.vu.ecole ? A.vu.ecole[1] : 'aucun match vu');
// Le paquet de la run · bêta (JP, 12 déc. 2026 : la force ne passe pas d'une run à l'autre), sur la copie d'un soir ordinaire
// passée en bêta : il part du lot de départ, chaque carte gardée y entre (une seule de la même : un deck a
// six cartes différentes), prend une place du deck, et le match les a toutes. Plus de charge d'adjoint nulle part (31 déc. 2026 : les passifs les remplacent).
{
  const G = A.vu.gardes;
  let ok = false, dit = 'aucun soir ordinaire gardé';
  if (G.ordinaire) {
    const S = ouvrirSeance(DONNEES, copie(G.ordinaire.R)), J = collectionNeuve(), depart = Object.values(paquetDeDepart()).reduce((a, n) => a + n, 0);
    S.R.cartes = true; delete S.R.paquet; delete S.R.achetees; S.R.jetons = 5000; S.R.quart.pochettes = [];
    // Huit pochettes mixtes d'affilée, chaque carte gardée : le prix monte, deux joueurs au plus.
    const n0 = nombreDeCartes(S.R), prix = [], cartes = [];
    let joueurs = 0, regle = true;
    for (let k = 0; k < 8; k++) {
      const du = prixDeLaPochette(S, 'j:bronze'), avant = S.R.jetons;
      if (!acheterLaPochette(S, 'j:bronze', S.ligue[k].pool.slice(0, 3), J)) { regle = false; break; }
      prix.push(avant - S.R.jetons); if (avant - S.R.jetons !== du) regle = false;
      joueurs = Math.max(joueurs, S.R.portes.joueurs.length);
      if (S.R.portes.cartes.some(c => !CARTES[c.cle])) regle = false;
      S.R.portes.cartes.forEach((c, i) => { if (c.cle) { garderLaCarte(S, i); cartes.push(c); } });
      if (k === 7) { // la dernière : une carte gardée puis laissée ne reste pas à la run
        const i = S.R.portes.cartes.findIndex(c => c.cle), c = S.R.portes.cartes[i], a0 = S.R.achetees[c.cle];
        garderLaCarte(S, i); if ((S.R.achetees[c.cle] || 0) !== a0 - 1 || S.R.portes.gardees.includes(i)) regle = false;
        garderLaCarte(S, i);
      }
      if (apresLesPortes(S) !== 'bureau') regle = false;
    }
    const n = nombreDeCartes(S.R), borne = Object.values(S.R.paquet).every(k => k <= COLLECTION.PAR_CARTE), entrees = Object.entries(S.R.achetees).every(([cle, k]) => S.R.paquet[cle] === Math.min(COLLECTION.PAR_CARTE, (paquetDeDepart()[cle] || 0) + k));
    const M = preparerAuxCartes(S), miennes = M[M.humain].paquet.map(x => x.cle), cle = cartes[0].cle;
    S.R.deck = { idee: 'feu', cartes: [{ cle }] };
    const posee = preparerAuxCartes(S)[M.humain].deck.cartes[0].cle === cle;
    const match = cartesDeLaRun(S.R).every(x => miennes.includes(x.cle)) && cartes.every(c => miennes.includes(c.cle)), aLaRun = !('charges' in S.R) && Object.keys(J).sort().join() === 'cartes,jetons';
    const monte = prix.length === 8 && prix.every((p, k) => p === Math.round(RUN.MIXTE['j:bronze'].base * (1 + RUN.MIXTE.PAS * k)));
    ok = regle && monte && joueurs <= RUN.MIXTE['j:bronze'].joueurs && n0 === depart && n > n0 && borne && entrees && posee && match && aLaRun;
    dit = `le lot ${n0}, ${cartes.length} cartes gardées, ${n} à la run ; les prix ${prix.join(' ')} ; ${joueurs} joueurs au plus ; ${CARTES[cle].nom} au deck${posee ? '' : ' : NON'} ; ${aLaRun ? 'aucune charge' : 'aucune charge, la collection intacte : NON'}${match ? '' : ' ; le match n\'a pas toutes ces cartes'}${regle ? '' : ' ; une pochette se règle mal'}`;
  }
  exiger('la pochette mixte et les cartes de la run : le prix monte, deux joueurs au plus, chaque carte gardée est à la run (une seule de la même), prend une place du deck et part au match, plus aucune charge d\'adjoint', ok, dit);
}
// Le pont des jetons vers le plafond (V35, mécanique 11 ; JP, 12 déc. : alléger un salaire, jamais le plafond), sur des
// copies de portes ouvertes : le boni allège l'arrivant contre ses jetons, l'adoucissant ne laisse que le quart de celui qui sort,
// le gars des bonis allège ton mieux payé, l'avance retient son espace ; le plafond ne bouge jamais.
{
  const G = A.vu.gardes, ouvrir = R => ouvrirSeance(DONNEES, copie(R)), fautesP = [];
  let dit = 'aucunes portes à trois joueurs';
  if (G.siecle) {
    const essai = (cle, faire) => { const S = ouvrir(G.siecle.R); S.R.regles.posee = cle; S.R.jetons = 100; const plafond = S.R.plafond; faire(S); if (S.R.plafond !== plafond) fautesP.push(`${cle} : le plafond a bougé`); };
    const paire = S => { const k = S.R.portes.offerts.find(Boolean), p = S.trouver(k); const q = sortantsPour(S, p).find(x => masseApres(S, p, x, { geste: true }) <= S.R.plafond); return q ? [p, q] : null; };
    const dits = [];
    for (const cle of ['boni', 'adoucissant']) essai(cle, S => {
      const pq = paire(S);
      if (!pq) return void dits.push(`${cle} : personne`);
      const [p, q] = pq, sans = masseApres(S, p, q), avec = masseApres(S, p, q, { geste: true }), mort = S.R.mort;
      if (!(avec < sans)) fautesP.push(`${cle} : le geste n'allège rien`);
      if (!signer(S, p, q, { geste: true })) return void fautesP.push(`${cle} : la signature refusée`);
      if (S.R.jetons !== 100 - (cle === 'boni' ? RUN.BONI.JETONS : RUN.ADOUCIR.JETONS)) fautesP.push(`${cle} : ${S.R.jetons} jetons`);
      if (Math.abs(masseDe(S) - avec) > 1) fautesP.push(`${cle} : la masse n'est pas celle promise`);
      // L'adoucissant (JP, 12 déc. 2026 : 75 % libéré) : celui qui sort laisse le quart de son salaire, pas la moitié.
      if (cle === 'adoucissant' && Math.abs(S.R.mort - mort - RUN.ADOUCIR.RESTE * prixDe(S, q)) > 1) fautesP.push(`adoucissant : il laisse ${Math.round((S.R.mort - mort) / 1e5) / 10} M$, pas le quart`);
      dits.push(`${cle} ${Math.round((sans - avec) / 1e5) / 10} M$ de moins`);
    });
    essai('bonis', S => {
      const plein = (() => { delete S.R.regles.posee; const m = masseDe(S); S.R.regles.posee = 'bonis'; return m; })();
      const top = effectifDe(S).reduce((m, p) => (!m || prixDe(S, p) > prixDe(S, m) ? p : m), null);
      if (Math.abs(plein - masseDe(S) - RUN.BONIS.PART * prixDe(S, top)) > 1) fautesP.push('bonis : le mieux payé ne compte pas la moitié');
      dits.push(`bonis ${top.n}`);
    });
    essai('avance', S => { const m = masseDe(S); S.R.avance = RUN.AVANCE.RETENUE; if (Math.abs(masseDe(S) - m - RUN.AVANCE.RETENUE) > 1) fautesP.push('avance : l\'espace n\'est pas retenu'); });
    dit = fautesP.slice(0, 3).join(' · ') || dits.join(' ; ');
  }
  exiger('le pont des jetons : le boni, l\'adoucissant, le gars des bonis et l\'avance allègent ou retiennent, et le plafond ne bouge pas', !!G.siecle && !fautesP.length, dit);
}
// LA SAISON RATÉE DIT DE COMBIEN (l'audit des modes, 19 déc. 2026) : sur une copie d'un soir ordinaire, la run finie à son
// rang ne dit rien de plus ; vidée de ses points, hors des seize, elle dit l'écart au dernier club des séries.
{
  const G = A.vu.gardes, ouvrir = R => ouvrirSeance(DONNEES, copie(R));
  if (G.ordinaire) {
    const S1 = ouvrir(G.ordinaire.R), dedans = classement(S1).indexOf(0) < RUN.LIGUE.PLACES;
    finir(S1, 'quitte');
    const S2 = ouvrir(G.ordinaire.R), F = S2.R.ligue.fiches[0];
    F[1] += F[0] + F[2]; F[0] = 0; F[2] = 0; if (F[CLUB.VP]) F[CLUB.VP] = 0;
    const seizieme = S2.R.ligue.fiches[classement(S2)[RUN.LIGUE.PLACES - 1]];
    finir(S2, 'saison');
    exiger('une saison ratée dit de combien : l\'écart au dernier club des séries ; dedans, rien', (dedans ? S1.R.fin.retard === null : S1.R.fin.retard >= 0) && S2.R.fin.retard === pointsDe(seizieme, S2.R) && S2.R.fin.retard > 0,
      `${dedans ? 'dedans : rien' : `dehors : ${S1.R.fin.retard}`} ; vidée : à ${S2.R.fin.retard} points`);
  } else exiger('une saison ratée dit de combien', false, 'aucun soir ordinaire gardé');
}
// Le destin, petit (V35, mécanique 12) : sur une copie, en bêta, sa chance forcée chaque matin. Chaque tuile se pose sans
// briser la cédule (82 matchs par club, personne deux fois le même jour), fait ce qu'elle dit, et la run gardée puis relue
// relit la même cédule.
{
  const G = A.vu.gardes, ouvrir = R => ouvrirSeance(DONNEES, copie(R));
  const auMatin = S => {
    conclure(S, jouerLeMatch(S));
    for (let k = 0; S.R.phase !== 'bureau' && S.R.phase !== 'fin' && k < 12; k++) ({ resultat: continuer, piece: pieceReglee, portes: apresLesPortes, bilan: apresLeBilan, marche: quitterLeMarche }[S.R.phase] || (() => { throw new Error(`phase ${S.R.phase}`); }))(S);
    if (S.R.phase === 'bureau' && !S.R.quart.lu) lireLeQuart(S);
  };
  let ok = !!G.ordinaire, dit = 'aucun soir ordinaire gardé';
  if (G.ordinaire) {
    const garde = { ...DESTIN }, tuiles = { ...DESTIN.TUILES }, S = ouvrir(G.ordinaire.R), vues = {}, fautesD = [];
    Object.assign(DESTIN, { CHANCE: 1, PAR_QUART: 99 });
    S.R.cartes = true;
    try {
      for (let n = 0; n < 30 && S.R.phase === 'bureau' && !S.R.series; n++) {
        auMatin(S);
        const x = destinDuJour(S);
        if (!x) continue;
        vues[x.cle] = (vues[x.cle] || 0) + 1;
        // Une inondation retourne la semaine : vue une fois, elle se retire, pour que la panne (un soir chez toi) ait sa chance.
        if (x.cle === 'inonde') delete DESTIN.TUILES.inonde;
        if (S.jours.some(j => j.length !== RUN.LIGUE.MATCHS)) fautesD.push(`${x.cle} : un club sans ses 82 matchs`);
        if (S.cedule.some(jour => new Set(jour.flatMap(m => [m.a, m.b])).size !== jour.length * 2)) fautesD.push(`${x.cle} : un club deux fois le même jour`);
        if (x.cle === 'inonde' && S.cedule.slice(x.d, x.f).some(jour => jour.some(m => m.a === 0))) fautesD.push('inonde : un match encore chez toi');
        if (x.cle !== 'inonde') {
          const m = S.cedule[x.v].find(y => (y.a === 0 && y.b === x.i) || (y.b === 0 && y.a === x.i));
          if (!m || S.cedule[x.d].some(y => (y.a === 0 && y.b === x.i) || (y.b === 0 && y.a === x.i))) fautesD.push(`${x.cle} : le match n'a pas bougé`);
          if (x.cle === 'panne' && m && m.b !== 0) fautesD.push('panne : pas rejoué chez eux');
          if (x.cle === 'tempete' && !S.jours[0].includes(x.v - 1) && !S.jours[0].includes(x.v + 1)) fautesD.push('tempete : pas en dos-à-dos');
        }
        const relu = ouvrir(figer(S));
        if (JSON.stringify(relu.cedule) !== JSON.stringify(S.cedule)) fautesD.push(`${x.cle} : relue, la cédule n'est plus la même`);
      }
    } finally { Object.assign(DESTIN, garde); Object.assign(DESTIN.TUILES, tuiles); }
    ok = Object.keys(vues).length === 3 && !fautesD.length;
    dit = fautesD.slice(0, 3).join(' · ') || Object.entries(vues).map(([k, n]) => `${k} ${n}`).join(', ');
  }
  exiger('le destin : la tempête, la panne et l\'aréna inondé déplacent ton match sans briser la cédule, et la run relue relit la même', ok, dit);
}
// La signature défaite et l'échange (V35, mécanique 14), sur des copies : le contrat déchiré ramène le dernier sorti et fait
// repartir celui qui l'avait remplacé, une fois ; l'échange du siècle fait sortir ton meilleur pour les trois tendus, avec la caisse.
{
  const G = A.vu.gardes, ouvrir = R => ouvrirSeance(DONNEES, copie(R)), cle = p => p && getPlayerKey(p), dans = (S, k) => effectifDe(S).some(p => cle(p) === k);
  let dit1 = 'aucun bureau après une signature', ok1 = false;
  if (G.dechire) {
    const S = ouvrir(G.dechire.R), D = S.R.derniere;
    S.R.regles.posee = 'dechire';
    const d = dechirable(S), fait = d && dechirer(S), encore = dechirable(S);
    ok1 = !!fait && dans(S, D.sort) && !dans(S, D.entre) && !encore && masseDe(S) <= S.R.plafond && effectifDe(S).length === 23;
    dit1 = d ? `${d.revient.n} revient, ${d.repart.n} repart ; la masse ${Math.round(masseDe(S) / 1e5) / 10} M$ ; une seconde fois : ${encore ? 'permise' : 'refusée'}` : 'pas déchirable (le plafond ?)';
  }
  exiger('le contrat déchiré : le dernier sorti revient, celui qui l\'avait remplacé repart, une fois, sous le plafond', ok1, dit1);
  let dit2 = 'aucunes portes à trois joueurs', ok2 = false;
  if (G.siecle) {
    const S = ouvrir(G.siecle.R);
    S.R.regles.posee = 'siecle';
    const e = echangeDuSiecle(S), jetons = S.R.jetons, meilleur = e && cle(e.paires[0][1]);
    const fait = e && faireLEchangeDuSiecle(S);
    ok2 = !e || (!!fait && !dans(S, meilleur) && e.paires.every(([p]) => dans(S, cle(p))) && S.R.jetons === jetons + RUN.SIECLE && !echangeDuSiecle(S) && masseDe(S) <= S.R.plafond && effectifDe(S).length === 23);
    dit2 = e ? `${e.paires.map(([p, q]) => `${p.n} pour ${q.n}`).join(' · ')} ; +${RUN.SIECLE} jetons` : 'le plafond ne tient pas : la carte ne se joue pas';
  }
  exiger('l\'échange du siècle : ton meilleur sort, les trois tendus entrent, avec la caisse, une fois, sous le plafond', ok2, dit2);
}
{
  // Le renfort entre les rondes (JP, 19 déc. 2026) : chaque ronde après la première a eu le sien, une fois, avant son premier match.
  const X = A.r.R.series;
  exiger('le renfort entre les rondes : une fois avant chaque ronde après la première, la caisse jamais sous zéro', !X || (X.ronde === 0 ? X.renfort == null : X.renfort === X.ronde) && ok('renfort'),
    !X ? 'pas de séries' : X.ronde === 0 ? 'sorti à la première ronde, pas de renfort' : `${X.ronde} renfort(s) ; ${dit('renfort') || 'la caisse tient'}`);
}
exiger('les séries sont les vraies : seize clubs, quatre victoires, une série perdue finit la run', ok('series'), dit('series') || (A.r.R.series ? `${A.r.rondes} ronde(s) gagnée(s)` : `pas de séries (${A.r.fin.cause})`));
exiger('les médailles et les galons se recomptent ; personne deux fois dans la run', ok('medailles') && ok('galons') && ok('vus') && A.vu.fin, dit('medailles') || dit('galons') || dit('vus') || `${A.r.fin.medailles} médailles`);
{
  const R = A.r.R, n = R.matchs.length, poids = JSON.stringify(R.archives).length, tout = JSON.stringify(R).length;
  exiger('chaque match joué garde sa feuille de match, qui compte de chacun ce que la feuille complète comptait', ok('archives') && A.vu.archives === n && R.archives.length === n && R.archives.every(Boolean), dit('archives') || `${A.vu.archives} matchs relus des archives`);
  exiger('… en moins de 2,5 Ko par match, et du journal la sauvegarde ne garde que la feuille complète du dernier', poids / n < 2500 && R.journal.length === 1 && !!R.journal[0].F, `${Math.round(poids / n)} octets par match, ${Math.round(poids / 1024)} Ko pour ${n} matchs ; la sauvegarde entière : ${Math.round(tout / 1024)} Ko (${R.cles.length} joueurs dans la table)`);
  // Sauf la durée d'une blessure chez l'adversaire : le moteur la tire de ce qu'il se rappelle de ce joueur dans la séance (ses
  // commotions d'avant), que la sauvegarde ne garde pas pour les autres clubs ; elle ne change ni un match ni un classement.
  const sansDuree = r => JSON.stringify(r.R.archives.map(a => ({ ...a, b: { ...a.b, i: a.b.i.map(x => x.slice(0, 3)) } })));
  exiger('… et gardée puis relue au trentième match, la run a les mêmes archives', sansDuree(A.r) === sansDuree(B.r) && JSON.stringify(A.r.R.cles) === JSON.stringify(B.r.R.cles));
}
{
  const faites = A.r.R.missions || [], cles = MISSIONS.map(m => m.cle), montrees = A.vu.missions || [];
  exiger('la première run : une mission à la fois, pas encore faite, au moment où sa fonction sert ; chacune se fait par son geste (V34, tranche 4)',
    ok('missions') && A.r.R.numero === 1 && faites.includes('gagner') && faites.every(k => cles.includes(k)) && new Set(faites).size === faites.length && montrees.length >= 3,
    ok('missions') ? `${montrees.length} montrées (${montrees.join(', ')}) ; ${faites.length} faites sur ${cles.length}` : dit('missions'));
}
exiger('la même graine rejoue la même run, gardée et relue au trentième match ou non', empreinte(A) === empreinte(B), empreinte(A) === empreinte(B) ? `${A.r.pts} points, ${A.r.fin.cause}` : `${A.r.pts} points puis ${B.r.pts}`);
informer('la run', `${ROBOT}, graine ${GRAINE} : ${A.r.pts} points, ${A.r.rang}e, ${A.r.fin.cause}, ${A.r.fin.matchs} matchs, ${A.r.signatures} signatures ; ${Math.round((Date.now() - t0) / 1000)} s`);
verdict('La saison du Rogue tient ses règles');
