/* Le plan d'ensemble de l'aréna (js/glace-arene.js) se peint ici, dans un fil à part : une demi-seconde de calcul, sans une saccade au match. */
import { peindreLePlan } from './glace-arene.js';

onmessage = ({ data: { C, glace, clubs, pubs } }) => { const d = peindreLePlan(C, glace, clubs, pubs); postMessage(d, [d.buffer]); };
