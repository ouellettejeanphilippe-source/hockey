/* Les buts du Rogue se tournent ici (js/mise-en-scene.js), dans un fil à part : des centaines de prises, sans une saccade au direct.
   Un but à la fois ; ses fiches dans l'ordre, la première qui donne une prise est la bonne. */
import { filmer } from './mise-en-scene.js';

onmessage = ({ data: { n, fiches } }) => {
  for (const F of fiches) { const { debut, but, genre } = filmer(F); if (debut) { postMessage({ n, prise: { debut, but, genre, fautif: F.fautif, at: F.at } }); return; } }
  postMessage({ n, prise: null });
};
