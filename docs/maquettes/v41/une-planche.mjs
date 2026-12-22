/* node docs/maquettes/v41/une-planche.mjs http://127.0.0.1:PORT <dossier> : les deux unes, debout, couché, grand écran. */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, BASE, D] = process.argv, b = await chromium.launch();
for (const [k, width, height] of [['debout', 390, 844], ['couche', 844, 390], ['grand', 1280, 800]]) for (const p of ['pause', 'avant']) {
  const q = await b.newPage({ viewport: { width, height } }); q.on('pageerror', e => console.log(String(e)));
  await q.goto(`${BASE}/docs/maquettes/v41/une.html?p=${p}`); await q.waitForSelector('body[data-pret]'); await q.waitForTimeout(700);
  await q.screenshot({ path: `${D}/une-${p}-${k}.png` }); await q.close();
}
await b.close();
