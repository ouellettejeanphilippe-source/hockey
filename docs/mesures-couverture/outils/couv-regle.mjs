// mesure_couverture avec un réglage essayé sans toucher au code : REGLE='{"HOMME":{"ecart":2}}' node couv-regle.mjs (HUMAIN, COUV_MATCHS)
import * as IA from '../../../js/glace-ia.js';
import { mesurer, dire } from '../../../scripts/mesure_couverture.mjs';
for (const [k, v] of Object.entries(JSON.parse(process.env.REGLE || '{}'))) Object.assign(IA[k], v);
const humain = process.env.HUMAIN || null, t0 = Date.now();
dire(mesurer({ n: +(process.env.COUV_MATCHS || 24), humain }), humain ? [[`le joueur simulé (${humain}) et ses coéquipiers`, ['A']], ['l\'IA en face', ['B']]] : undefined);
console.log(`\n${process.env.REGLE || ''} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
