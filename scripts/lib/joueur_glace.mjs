/*
 * UN JOUEUR HUMAIN SIMULÉ POUR SUR GLACE (V39 ; JP, 20 déc. 2026 : *c'est pas 93 % des passes quand c'est un humain* ;
 * on ne calibre plus sur l'IA contre l'IA). Il tient le joueur que le jeu lui donne (`etat.controles`, le changement
 * automatique du moteur), et pousse les mêmes entrées qu'une manette : le bâton (x, y), la passe, le tir tenu puis lâché,
 * l'échec, le changement. Il joue comme un humain moyen, pas comme l'IA :
 *
 *   il voit en retard      il ne relit le jeu que tous les `relit` s (un temps de réaction), et garde sa décision entre deux ;
 *   il vise mal            sa direction et sa passe partent avec un écart (`vise` rad), son tir est chargé au jugé ;
 *   il fonce               avec la rondelle, droit au filet ; pressé, il passe au plus démarqué devant lui ou tire de loin ;
 *   il chasse              sans elle, il court au porteur adverse ou à la rondelle, et s'élance en échec à `echec` m ;
 *   il ne se replie pas    il ne revient pas à son poste : c'est ce qu'un humain fait, et c'est ce que l'IA doit couvrir.
 *
 * TROIS PROFILS (`profil`, le second argument ; les scripts le prennent de HUMAIN=patient ou HUMAIN=jp) :
 *
 *   fonceur (le défaut)    ce qui précède : entré chez eux, il tire tout de suite (0,67 s dans leur zone, en médiane) ;
 *   patient                entré chez eux, il garde la rondelle `P.garde` s (tirées une fois par possession), en haut de
 *                          zone ou le long de la bande, dos au presseur ; il passe au coéquipier démarqué dans la zone s'il
 *                          y en a un (personne à `P.libre` m, la ligne libre), sinon, le temps fini, il tire. Il mesure le
 *                          soutien : un vrai joueur laisse aux siens le temps de venir (la revue au doigt, 21 déc. 2026).
 *   jp                     JP au téléphone (22 déc. 2026 : *je dois voler genre dix rondelles par match* ; « Je suis quand même
 *                          aggresif » ; « Mais juste le bâton, et une quinzaine de mises en échec » ; « 2 ou 4 » punitions) :
 *                          la rondelle perdue, il fonce sur le porteur, vise où il sera (`JP.avance`), se met dans son
 *                          couloir et harponne dès que la rondelle est devant sa lame (`JP.portee`, `JP.cone`), un appui
 *                          aux `JP.cadence` s (le bouton repose 0,7 s) ; il enchaîne la mise en échec en arrivant sur lui ;
 *                          il change de joueur pour rester sur la rondelle (`JP.change`) et ne recule pas. Avec elle, le
 *                          fonceur. Il ne lit que ce qu'un joueur voit : les positions, les vitesses, son propre cap ;
 *                          jamais un dé, un repos du moteur ni une décision de l'IA. Visé : dix vols au bâton et quinze
 *                          mises en échec qui touchent par match ; il en vole 5,65 au plus (JP_, ci-dessous).
 *                          Accepté tel quel (22 déc. 2026, par délégation de JP). CE QUI EST INVENTÉ : sa cadence
 *                          d'appuis (`cadence`), son cône de visée (`cone`), sa portée (`portee`), quand il charge
 *                          (`echec`, `rapproche`, `repos`) et quand il change de joueur (`change`) ; tout calé sur 20 matchs
 *                          de robots, rien sur un vrai match de JP. DEUX COMPTES DIFFÉRENTS : le robot compte ses reprises
 *                          (la rondelle passée à son club après son harpon ou son bâton soulevé : 6,25 par match sur 40 matchs) ;
 *                          le sommaire du jeu compte le vol dès que le porteur la perd (7,1 au joueur tenu, 10,4 au club, les
 *                          mêmes matchs). On ne le force pas plus haut : on le recale sur les vrais sommaires de JP.
 *
 * Pur et semé : `joueurHumain(graine)` rend une fonction `(etat, eq) → entrees`, le même jeu à la même graine.
 */
import { LIGNE_BUT, surGlace, recoitUnePasse } from '../../js/physique.js';
import { generateur } from '../../js/util.js';

const P = { garde: [2, 3], libre: 2.5, ligne: 1.3, haut: 3, large: 8, tirePres: 5, apres: 0.5 };
const J = { relit: 0.2, vise: 0.22, presse: 2.4, tirDe: 13, tirAngle: 0.9, charge: [0.15, 0.5], echec: 3.2, repos: 1.5, harpon: 1.6, passeLoin: 22 };
// Calé sur main 4.315.0 (20 matchs de vrais clubs) : 5,65 vols au bâton par match (harpon 4,0, bâton soulevé 1,65), 17 mises en échec
// qui touchent (4,2 renversent), 1,5 punition ; dix au bâton restent hors d'atteinte : même en martelant (49 appuis le porteur là,
// `cone` 3,2), 5,25. Un appui sur six prend la rondelle.
const JP_ = { avance: 0.3, portee: 2.2, cone: 1.2, cadence: 0.72, echec: 2.5, rapproche: 3.5, repos: 4, change: 5, changeRepos: 1.2 };
const hyp = Math.hypot;

export function joueurHumain(graine = 'humain', profil = 'fonceur', reglage = null) {
  const patient = profil === 'patient', jp = profil === 'jp', JP = { ...JP_, ...(reglage || {}) };
  const de = generateur(graine);
  const bruit = s => (de() - 0.5) * 2 * s;
  let memo = { t: -1, ctl: null, but: null, tir: 0, passe: false, echec: false, charge: 0 };
  return function entrees(etat, eq) {
    const ctl = etat.controles[eq];
    if (!ctl) return {};
    const moi = etat.patineurs.find(s => s.id === ctl);
    if (!moi) return {};
    const a = etat.equipes[eq].attaque, R = etat.rondelle;
    // il relit le jeu en retard ; entre deux, il garde sa décision (le tir tenu continue de charger)
    if (etat.t - memo.t >= J.relit || memo.ctl !== ctl) {
      memo = { ...memo, t: etat.t, ctl, passe: false, echec: false, changer: false };
      const porteur = R.porteur && etat.patineurs.find(s => s.id === R.porteur);
      const leurs = surGlace(etat, eq === 'A' ? 'B' : 'A'), miens = surGlace(etat, eq).filter(s => s.id !== ctl);
      const net = { x: a * LIGNE_BUT, y: 0 };
      const vers = (x, y) => { const d = hyp(x - moi.x, y - moi.y) || 1, ang = Math.atan2(y - moi.y, x - moi.x) + bruit(J.vise); return { x: Math.cos(ang) * Math.min(1, d / 2), y: Math.sin(ang) * Math.min(1, d / 2) }; };
      // LE PATIENT, la rondelle dans leur zone : il garde, cherche le démarqué, et ne tire qu'au bout de son temps
      const chezEux = porteur && porteur.id === ctl && moi.x * a > 7.5;
      if (!patient || !chezEux) memo.zone = null;
      else if (!memo.zone) memo.zone = { t: etat.t, garde: P.garde[0] + de() * (P.garde[1] - P.garde[0]) };
      if (patient && chezEux && memo.tir <= 0) {
        const depuis = etat.t - memo.zone.t, dNet = hyp(net.x - moi.x, net.y - moi.y);
        const libreDe = m => Math.min(...leurs.map(o => hyp(o.x - m.x, o.y - m.y)));
        const ligneLibre = m => leurs.every(o => { const dx = m.x - moi.x, dy = m.y - moi.y, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((o.x - moi.x) * dx + (o.y - moi.y) * dy) / L2)); return hyp(o.x - moi.x - k * dx, o.y - moi.y - k * dy) > P.ligne; });
        const dem = miens.filter(m => m.x * a > 7.5 && libreDe(m) > P.libre && ligneLibre(m)).sort((p, q) => hyp(net.x - p.x, net.y - p.y) - hyp(net.x - q.x, net.y - q.y));
        const presseur = leurs.slice().sort((p, q) => hyp(p.x - moi.x, p.y - moi.y) - hyp(q.x - moi.x, q.y - moi.y))[0];
        if (depuis > P.apres && dem.length) { memo.but = vers(dem[0].x, dem[0].y); memo.passe = true; }
        else if (depuis >= memo.zone.garde || dNet < P.tirePres) { memo.tir = J.charge[0] + de() * (J.charge[1] - J.charge[0]); memo.but = vers(net.x, net.y + bruit(1.2)); }
        // dos au presseur, sans ressortir de leur zone (il ne recule pas en deçà de `P.haut` m dans la zone)
        else if (presseur && hyp(presseur.x - moi.x, presseur.y - moi.y) < J.presse) memo.but = vers(a * Math.max(7.5 + P.haut, (moi.x - (presseur.x - moi.x)) * a), clampY(moi.y + Math.sign(moi.y || 1) * 2 - (presseur.y - moi.y)));
        else memo.but = vers(a * (7.5 + P.haut), Math.sign(moi.y || 1) * P.large);
      } else if (porteur && porteur.id === ctl) {
        const dNet = hyp(net.x - moi.x, net.y - moi.y), presse = leurs.some(o => hyp(o.x - moi.x, o.y - moi.y) < J.presse);
        const face = Math.abs(Math.atan2(net.y - moi.y, net.x - moi.x) - Math.atan2(moi.vy, moi.vx || 1e-9)) < J.tirAngle;
        if (memo.tir > 0) { /* le tir en charge : il le tient */ }
        else if (dNet < J.tirDe && (face || presse)) { memo.tir = J.charge[0] + de() * (J.charge[1] - J.charge[0]); memo.but = vers(net.x, net.y + bruit(1.2)); }
        else if (presse) {
          // pressé : la passe au plus démarqué devant lui, sinon il fonce quand même
          const ouverts = miens.filter(m => (m.x - moi.x) * a > -3 && hyp(m.x - moi.x, m.y - moi.y) < J.passeLoin)
            .map(m => ({ m, libre: Math.min(...leurs.map(o => hyp(o.x - m.x, o.y - m.y))) })).sort((p, q) => q.libre - p.libre);
          if (ouverts.length && de() < 0.75) { memo.but = vers(ouverts[0].m.x, ouverts[0].m.y); memo.passe = true; }
          else memo.but = vers(net.x, net.y + bruit(4));
        } else memo.but = vers(net.x, clampY(moi.y * 0.7 + bruit(3)));
      } else if (recoitUnePasse(etat, moi)) {
        // la passe vient à lui : il va la chercher, et tient le tir s'il est près du filet (le tir sur réception)
        memo.but = vers(R.x, R.y);
        if (hyp(net.x - moi.x, net.y - moi.y) < J.tirDe && de() < 0.5) memo.tir = 0.2;
      } else if (jp && porteur && porteur.equipe !== eq) {
        // JP, sans la rondelle : sur le porteur, où il sera ; le bâton dès qu'elle est devant sa lame, la charge en arrivant
        const d = hyp(porteur.x - moi.x, porteur.y - moi.y), k = Math.min(JP.avance, d / 9);
        const cible = { x: R.x + porteur.vx * k, y: R.y + porteur.vy * k };
        const ang = Math.atan2(cible.y - moi.y, cible.x - moi.x) + bruit(J.vise);
        memo.but = { x: Math.cos(ang), y: Math.sin(ang) };
        const dR = hyp(R.x - moi.x, R.y - moi.y), devant = Math.abs(plier(Math.atan2(R.y - moi.y, R.x - moi.x) - moi.cap)) < JP.cone;
        const rapproche = ((porteur.x - moi.x) * (moi.vx - porteur.vx) + (porteur.y - moi.y) * (moi.vy - porteur.vy)) / (d || 1);
        if (d < JP.echec && rapproche > JP.rapproche && etat.t - (memo.echecT ?? -9) > JP.repos) { memo.echec = true; memo.echecT = etat.t; }
        else if (dR < JP.portee && devant && etat.t - (memo.harponT ?? -9) > JP.cadence) memo.harponT = etat.t;
        // un coéquipier bien plus près du porteur : il change de joueur pour rester sur la rondelle
        const proche = miens.filter(m => hyp(porteur.x - m.x, porteur.y - m.y) < d - JP.change);
        if (proche.length && etat.t - (memo.changeT ?? -9) > JP.changeRepos) { memo.changer = true; memo.changeT = etat.t; }
      } else if (porteur && porteur.equipe !== eq) {
        const d = hyp(porteur.x - moi.x, porteur.y - moi.y);
        memo.but = vers(porteur.x + porteur.vx * 0.4, porteur.y + porteur.vy * 0.4);
        // l'échec, une fois en arrivant sur lui (il se rapproche), pas plus d'un par `J.repos` s ; sinon le harpon, de près
        const rapproche = ((porteur.x - moi.x) * (moi.vx - porteur.vx) + (porteur.y - moi.y) * (moi.vy - porteur.vy)) / (d || 1);
        if (d < J.echec && rapproche > 2 && etat.t - (memo.echecT ?? -9) > J.repos) { memo.echec = true; memo.echecT = etat.t; }
        else if (d < J.harpon && de() < 0.4) memo.harponT = etat.t;
      } else memo.but = vers(R.x + R.vx * 0.3, R.y + R.vy * 0.3);
    }
    const e = { x: memo.but ? memo.but.x : 0, y: memo.but ? memo.but.y : 0, passe: memo.passe, echec: memo.echec, tir: false, changer: !!memo.changer };
    memo.passe = false; memo.echec = false; memo.changer = false;   // un appui, une image
    if (memo.tir > 0) { e.tir = true; memo.tir -= 1 / 120; if (memo.tir <= 0) memo.tir = 0; }   // tenu, il charge ; lâché, il part
    if (memo.harponT != null && etat.t - memo.harponT < 0.05 && R.porteur !== ctl) e.tir = true;
    return { [ctl]: e };
  };
}
const plier = a => Math.atan2(Math.sin(a), Math.cos(a));
const clampY = y => Math.max(-9, Math.min(9, y));
