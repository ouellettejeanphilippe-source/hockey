/* Le plan d'ensemble de l'aréna (js/glace-arene.js) se peint ici, dans un fil à part : une demi-seconde de calcul, sans une saccade au match.
   Les plans arrivent à la suite ; `glace` et `pubs` ne sont envoyées qu'une fois, nulles ensuite. */
import { peindreLePlan } from './glace-arene.js';

let glace = null, pubs = null;
onmessage = ({ data }) => { glace = data.glace || glace; pubs = data.pubs || pubs; const d = peindreLePlan(data.C, glace, data.clubs, pubs); postMessage(d, [d.buffer]); };
