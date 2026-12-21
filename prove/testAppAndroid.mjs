// L'APP ANDROID, UN PO' PIU' STRETTA (versione 196)
// Il titolare, guardando TaxiManager dentro l'app per Android (TaxiManager-
// Android, che apre il sito a tutto schermo): «si puo' compattare un po' la
// videata?». Solo su Android, un po' tutto, senza toccare l'iPhone. Questa
// prova difende:
//  - iPhone, e Android nel browser normale: nessun data-app, i tasti dei
//    pagamenti alti 56 come sempre;
//  - Android aperto a tutto schermo (display-mode: standalone, come la
//    Trusted Web Activity dell'app): data-app="android", che resta dopo un
//    ricaricamento anche se lo standalone non si vedesse piu';
//  - li' gli spazi sono piu' stretti (i tasti scendono a 46, mai sotto i 44
//    del dito; la scheda «Aggiungi spesa» sale), le scritte no (stesso corpo
//    del nome del metodo e della data della giornata);
//  - a 320 e 412 px, chiaro e scuro, niente sborda, nessun errore.
// Chromium non e' la Chrome dell'app: qui lo standalone si imita
// rispondendo si' a matchMedia('(display-mode: standalone)'), e il referrer
// android-app:// (l'altra strada) non si puo' mandare da un file://. Sul
// telefono vero si e' guardato a occhio.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const DOVE_PW = process.env.PLAYWRIGHT || [
  '/opt/node22/lib/node_modules/playwright/index.mjs',
  join(RADICE, 'node_modules/playwright/index.mjs')
].find(existsSync);
if (!DOVE_PW) { console.error('Playwright non trovato: installalo o indicalo con PLAYWRIGHT=...'); process.exit(2); }
const { chromium } = await import(DOVE_PW);

let ok = 0; const ko = [];
const c = (nome, vero, dettaglio) => {
  if (vero) { ok++; console.log('  ok  ' + nome); }
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 300) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; SM-A566B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
};
const OGGI = '2026-12-21';

const b = await chromium.launch();
// dall'app: la pagina si crede aperta a tutto schermo
async function apri({ ua, w = 412, tema = 'chiaro', dallApp = false }) {
  const ctx = await b.newContext({ viewport: { width: w, height: 915 }, locale: 'it-IT', timezoneId: 'Europe/Rome', userAgent: UA[ua] });
  if (dallApp) await ctx.addInitScript(() => {
    if (sessionStorage.getItem('prova_senza_standalone') === '1') return;
    const vero = window.matchMedia.bind(window);
    window.matchMedia = (q) => /display-mode:\s*standalone/.test(q)
      ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }
      : vero(q);
  });
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.clock.setFixedTime(new Date(OGGI + 'T10:00:00Z'));
  await p.goto(APP);
  await p.evaluate(({ tema, oggi }) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', tema);
    localStorage.setItem('taxi_shifts', JSON.stringify([{ id: 't1', data: oggi, turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true }]));
    const rec = [];
    for (let i = 0; i < 11; i++) rec.push({ id: 'e' + i, data: oggi, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'Contanti', importo: 12.5, ora: '09:1' + (i % 10) });
    localStorage.setItem('taxi_records', JSON.stringify(rec));
  }, { tema, oggi: OGGI });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => switchTab('giornata'));
  await p.waitForTimeout(250);
  return { p, ctx };
}
const misura = (p) => p.evaluate(() => {
  const tasto = document.querySelector('.tasto-metodo');
  const spesa = [...document.querySelectorAll('button')].find(x => /Aggiungi spesa/.test(x.textContent));
  const data = document.querySelector('.eroe .prima-maiuscola');
  return {
    app: document.documentElement.getAttribute('data-app'),
    tasto: Math.round(tasto.getBoundingClientRect().height),
    corpoTasto: getComputedStyle(tasto).fontSize,
    corpoData: data ? getComputedStyle(data).fontSize : null,
    spesa: Math.round(spesa.getBoundingClientRect().top + scrollY),
    sborda: document.documentElement.scrollWidth > document.documentElement.clientWidth
  };
});

let normale = null;
await caso('iPhone installato sulla Home (standalone): come prima', async () => {
  const { p, ctx } = await apri({ ua: 'iphone', dallApp: true });
  const m = await misura(p);
  c('nessun data-app anche a tutto schermo', m.app === null, m.app);
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});
await caso('iPhone: tutto come prima', async () => {
  const { p, ctx } = await apri({ ua: 'iphone' });
  normale = await misura(p);
  c('nessun data-app', normale.app === null, normale.app);
  c('tasti dei pagamenti alti 56', normale.tasto === 56, normale.tasto);
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});

await caso('Android nel browser normale: come prima', async () => {
  const { p, ctx } = await apri({ ua: 'android' });
  const m = await misura(p);
  c('nessun data-app', m.app === null, m.app);
  await p.reload();
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  c('nemmeno dopo un ricaricamento', await p.evaluate(() => document.documentElement.getAttribute('data-app')) === null);
  c('stessa altezza dei tasti dell\'iPhone', m.tasto === normale.tasto, m.tasto);
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});

for (const tema of ['chiaro', 'scuro']) {
  for (const w of [320, 412]) {
    await caso(`Android dall'app, ${w}px, ${tema}`, async () => {
      const { p, ctx } = await apri({ ua: 'android', w, tema, dallApp: true });
      const m = await misura(p);
      c('data-app="android"', m.app === 'android', m.app);
      c('tasti piu\' bassi ma comodi (44..55)', m.tasto >= 44 && m.tasto < 56, m.tasto);
      if (w === 412) {
        c('«Aggiungi spesa» sale di almeno 60 px', normale.spesa - m.spesa >= 60, { prima: normale.spesa, dopo: m.spesa });
        c('le scritte restano della stessa misura', m.corpoTasto === normale.corpoTasto && m.corpoData === normale.corpoData, m);
      }
      c('niente sborda', !m.sborda);
      // in fondo alla pagina l'ultimo pezzo resta sopra la barra in basso
      const fondo = await p.evaluate(() => {
        const main = document.getElementById('main-container');
        main.scrollTop = main.scrollHeight; window.scrollTo(0, document.body.scrollHeight);
        const figli = [...main.querySelectorAll(':scope > * > *')].filter(x => x.getBoundingClientRect().height > 0);
        const ultimo = figli[figli.length - 1].getBoundingClientRect().bottom;
        const barra = document.getElementById('barra-basso').getBoundingClientRect().top;
        return { ultimo: Math.round(ultimo), barra: Math.round(barra) };
      });
      c('l\'ultimo riquadro resta sopra la barra in basso', fondo.ultimo <= fondo.barra, fondo);
      // le altre schede: niente sborda, nessun errore (come senza data-app)
      if (w === 320) {
        const sborda = [];
        for (const t of ['dashboard', 'uscite', 'scadenze', 'auto', 'report', 'cloud', 'altro']) {
          await p.evaluate(x => switchTab(x), t); await p.waitForTimeout(150);
          if (await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) sborda.push(t);
        }
        c('le altre schede si disegnano senza sbordare', sborda.length === 0, sborda);
        await p.evaluate(() => switchTab('giornata'));
      }
      // il foglio stampato non cambia: la regola vale solo a schermo
      await p.emulateMedia({ media: 'print' });
      c('in stampa i tasti tornano quelli di sempre', await p.evaluate(() => {
        const t = document.querySelector('.tasto-metodo'); return !t || getComputedStyle(t).minHeight === '56px';
      }));
      await p.emulateMedia({ media: 'screen' });
      // la memoria di sessione basta da sola: si spegne lo standalone imitato
      await p.evaluate(() => sessionStorage.setItem('prova_senza_standalone', '1'));
      await p.reload();
      await p.waitForFunction(() => typeof window.switchTab === 'function');
      c('resta dopo il ricaricamento', await p.evaluate(() => document.documentElement.getAttribute('data-app')) === 'android');
      c('nessun errore', p.errori.length === 0, p.errori);
      await ctx.close();
    });
  }
}

await b.close();
console.log(`\napp Android piu' stretta: ${ok} ok, ${ko.length} da guardare${ko.length ? ' ***' : ''}`);
if (ko.length) { ko.forEach(x => console.log('  *** ' + x)); console.log('\n  *** QUALCOSA NON TORNA ***'); }
else console.log('\n  TUTTO BENE');
process.exit(ko.length ? 1 : 0);
