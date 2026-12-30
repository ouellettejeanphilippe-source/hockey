/* Les buts du Rogue se tournent ici (js/mise-en-scene.js), dans un fil à part : des centaines de prises, sans une saccade au direct. */
import { filmer } from './mise-en-scene.js';

onmessage = ({ data: { n, fiche } }) => {
  const { debut } = filmer(fiche);
  postMessage({ n, prise: debut ? { debut } : null });
};
