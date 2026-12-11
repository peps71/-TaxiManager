/* Disegna le icone dell'app Fatture Taxi (cartella fatture/): una ricevuta
   nera su fondo giallo, come i colori di TaxiManager. Il disegno sta tutto
   dentro il cerchio centrale (80%), cosi' l'icona 512 va bene anche
   «ritagliabile» (maskable) su Android.
   Uso:  node strumenti/iconeFatture.mjs      (serve Playwright con Chromium) */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = await import('playwright')
  .catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const cartella = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'fatture');

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#facc15"/>
  <path d="M166 112h180v288l-30-20-30 20-30-20-30 20-30-20-30 20z" fill="#111827"/>
  <rect x="196" y="160" width="120" height="16" rx="8" fill="#facc15"/>
  <rect x="196" y="204" width="120" height="16" rx="8" fill="#facc15"/>
  <rect x="196" y="248" width="76" height="16" rx="8" fill="#facc15"/>
  <text x="256" y="345" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="900" font-size="62" fill="#facc15">€</text>
</svg>`;

const b = await chromium.launch();
const p = await b.newPage();
for (const lato of [180, 192, 512]) {
  await p.setViewportSize({ width: lato, height: lato });
  await p.setContent(`<html><body style="margin:0">${SVG.replace('<svg ', `<svg width="${lato}" height="${lato}" `)}</body></html>`);
  fs.writeFileSync(path.join(cartella, `icona-${lato}.png`), await p.screenshot({ type: 'png', omitBackground: false }));
}
await b.close();
console.log('icone scritte in', cartella);
