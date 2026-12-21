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
 * Pur et semé : `joueurHumain(graine)` rend une fonction `(etat, eq) → entrees`, le même jeu à la même graine.
 */
import { LIGNE_BUT, surGlace, recoitUnePasse } from '../../js/physique.js';
import { generateur } from '../../js/util.js';

const J = { relit: 0.2, vise: 0.22, presse: 2.4, tirDe: 13, tirAngle: 0.9, charge: [0.15, 0.5], echec: 3.2, repos: 1.5, harpon: 1.6, passeLoin: 22 };
const hyp = Math.hypot;

export function joueurHumain(graine = 'humain') {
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
      if (porteur && porteur.id === ctl) {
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
      } else if (porteur && porteur.equipe !== eq) {
        const d = hyp(porteur.x - moi.x, porteur.y - moi.y);
        memo.but = vers(porteur.x + porteur.vx * 0.4, porteur.y + porteur.vy * 0.4);
        // l'échec, une fois en arrivant sur lui (il se rapproche), pas plus d'un par `J.repos` s ; sinon le harpon, de près
        const rapproche = ((porteur.x - moi.x) * (moi.vx - porteur.vx) + (porteur.y - moi.y) * (moi.vy - porteur.vy)) / (d || 1);
        if (d < J.echec && rapproche > 2 && etat.t - (memo.echecT ?? -9) > J.repos) { memo.echec = true; memo.echecT = etat.t; }
        else if (d < J.harpon && de() < 0.4) memo.harponT = etat.t;
      } else memo.but = vers(R.x + R.vx * 0.3, R.y + R.vy * 0.3);
    }
    const e = { x: memo.but ? memo.but.x : 0, y: memo.but ? memo.but.y : 0, passe: memo.passe, echec: memo.echec, tir: false, changer: false };
    memo.passe = false; memo.echec = false;   // un appui, une image
    if (memo.tir > 0) { e.tir = true; memo.tir -= 1 / 120; if (memo.tir <= 0) memo.tir = 0; }   // tenu, il charge ; lâché, il part
    if (memo.harponT != null && etat.t - memo.harponT < 0.05 && R.porteur !== ctl) e.tir = true;
    return { [ctl]: e };
  };
}
const clampY = y => Math.max(-9, Math.min(9, y));
