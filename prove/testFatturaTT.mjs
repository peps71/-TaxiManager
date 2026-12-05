// «Fattura Taxi Torino» nel filtro per metodo (versione 186).
// Importi, WeTaxi e Buoni restano divisi nei loro riquadri, ma a fine mese si
// fatturano insieme a Taxi Torino: sotto i riquadri c'e' la cifra unica, e
// toccandola il registro mostra solo quelle corse. Dentro ci sono anche le
// corse vecchie «App / Voucher», che prima della separazione erano proprio
// queste (tutto il 2025 importato e' cosi'). Contanti, POS, Satispay e Conto
// restano fuori. Nessuna corsa cambia metodo: e' un filtro, non un metodo.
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

let storte = 0;
const ok = (bene, nome, dettaglio = '') => {
  if (!bene) storte++;
  console.log(`  ${bene ? 'ok ' : '***'} ${nome}${dettaglio && !bene ? '  -> ' + dettaglio : ''}`);
};

const CORSE = [
  ['Contanti', 20], ['POS', 15], ['Satispay', 8], ['Conto', 30],
  ['WeTaxi', 22], ['WeTaxi', 18], ['Buoni', 25], ['Aggiunta importi', 5], ['App/Nexi', 40],
  // un incasso «Bonifico» (si sceglie solo per le spese, ma da un backup puo'
  // arrivare): non va nella fattura, ne' nella cifra ne' nel filtro
  ['Bonifico', 50]
];
// 22 + 18 + 25 + 5 + 40
const ATTESO = 110;   // il bonifico da 50 resta fuori

const b = await chromium.launch();
for (const [w, h] of [[320, 568], [390, 844], [1280, 800]]) {
  console.log(`\n  ${w} x ${h}`);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768,
                                   locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  const errori = []; p.on('pageerror', e => errori.push(String(e)));
  await p.clock.setFixedTime(new Date('2026-11-20T12:00:00+01:00'));
  await p.addInitScript((corse) => {
    if (localStorage.getItem('__seminato')) return;
    localStorage.setItem('__seminato', '1');
    localStorage.setItem('taxi_shifts', JSON.stringify([{ id: 't1', data: '2026-11-20', turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12 }]));
    localStorage.setItem('taxi_records', JSON.stringify(corse.map(([metodo, importo], i) => (
      { id: 'c' + i, data: '2026-11-20', tipo: 'ENTRATA', categoria: 'Corsa #' + (i + 1), metodo, importo }))));
  }, CORSE);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { switchTab('giornata'); applyFilterGiornoGiornate('2026-11-20'); });
  await p.waitForTimeout(300);

  const tessera = () => p.evaluate(() => {
    const t = document.querySelector('[data-fattura-tt]');
    if (!t) return null;
    const r = t.getBoundingClientRect();
    return { testo: t.innerText.replace(/\s+/g, ' ').trim(), premuto: t.getAttribute('aria-pressed'), alto: r.height, largo: r.width,
             sborda: document.documentElement.scrollWidth > window.innerWidth };
  });
  // il pannello sta chiuso finche' non si filtra: lo si apre come fa il dito
  await p.evaluate(() => { const d = document.querySelector('details.eroe'); if (d) d.open = true; });
  let t = await tessera();
  ok(!!t, 'sotto i riquadri c\'e\' «Fattura Taxi Torino»');
  if (t) {
    ok(/FATTURA TAXI TORINO/i.test(t.testo) && /110,00/.test(t.testo) && /5 corse/.test(t.testo),
       'la cifra unica: 110,00 € in 5 corse (WeTaxi, Buoni, Importi e le App vecchie)', t.testo);
    ok(/Importi \+ WeTaxi \+ Buoni \+ App/.test(t.testo), 'dice cosa c\'e\' dentro', t.testo);
    ok(t.alto >= 44, 'il tasto e\' alto almeno 44 punti', String(t.alto));
    ok(!t.sborda, 'niente sborda di lato');
  }
  // i riquadri divisi restano
  const divisi = await p.evaluate(() => [...document.querySelectorAll('details.eroe .grid button')].map(x => x.innerText.split('\n')[0].trim()));
  ok(['WeTaxi', 'Buoni', 'Importi', 'App / Voucher'].every(n => divisi.some(d => d.toLowerCase() === n.toLowerCase())),
     'i riquadri divisi restano', JSON.stringify(divisi));

  // il tocco filtra
  await p.click('[data-fattura-tt]');
  await p.waitForTimeout(250);
  const filtrato = await p.evaluate(() => {
    const testo = document.getElementById('main-container').innerText;
    return { metodo: window.filterMetodoGiornate, salvato: localStorage.getItem('taxi_metodo_giornate'), testo,
             sel: document.getElementById('filtro-metodo-giornate').value };
  });
  ok(filtrato.metodo === 'FatturaTT' && filtrato.salvato === 'FatturaTT' && filtrato.sel === 'FatturaTT',
     'toccandolo si accende il filtro, anche nel menu', JSON.stringify([filtrato.metodo, filtrato.salvato, filtrato.sel]));
  ok(/incassato in Fattura Taxi Torino · 5 corse/.test(filtrato.testo), 'in cima: «incassato in Fattura Taxi Torino · 5 corse»');
  t = await tessera();
  ok(t && t.premuto === 'true', 'il tasto si vede premuto');
  // nell'elenco della giornata restano solo quelle cinque: si contano le righe
  // disegnate, non la funzione con se stessa
  const disegnate = await p.evaluate(() => [...document.querySelectorAll('[onclick^="apriModificaRecord(\'"]')]
    .map(b => b.getAttribute('onclick').match(/'([^']+)'/)[1])
    .map(id => (window.dailyRecords.find(r => r.id === id) || {}).metodo).sort());
  ok(JSON.stringify(disegnate) === JSON.stringify(['Aggiunta importi', 'App/Nexi', 'Buoni', 'WeTaxi', 'WeTaxi']),
     'nel registro restano solo WeTaxi, Buoni, Importi e App (niente Bonifico)', JSON.stringify(disegnate));
  // la cifra della testata e' quella del riquadro
  const testata = await p.evaluate(() => (document.getElementById('main-container').innerText.match(/incassato in Fattura Taxi Torino[^\n]*/) || [''])[0]);
  ok(/5 corse/.test(testata) && /22,00/.test(testata), 'testata e riquadro dicono la stessa cifra (110 € in 5 corse)', testata);
  // il €/h che si aggiorna da solo segue lo stesso filtro
  const euroOra = await p.evaluate(() => {
    const incasso = (window.dailyRecords || []).filter(r => r.tipo === 'ENTRATA' && r.data === '2026-11-20'
      && corsaNelFiltroMetodo(r, window.filterMetodoGiornate)).reduce((a, r) => a + importoDi(r.importo), 0);
    return incasso;
  });
  ok(euroOra === 110, 'il €/h vivo conta gli stessi 110 €', String(euroOra));
  // ritoccando torna tutto
  await p.click('[data-fattura-tt]');
  await p.waitForTimeout(250);
  ok(await p.evaluate(() => window.filterMetodoGiornate === 'ALL' && !localStorage.getItem('taxi_metodo_giornate')),
     'ritoccandolo torna tutto');
  // dal menu (il pannello, senza filtro, si e' richiuso: lo si riapre)
  await p.evaluate(() => { document.querySelector('details.eroe').open = true; });
  await p.selectOption('#filtro-metodo-giornate', 'FatturaTT');
  await p.waitForTimeout(250);
  ok(await p.evaluate(() => window.filterMetodoGiornate === 'FatturaTT'), 'si sceglie anche dal menu «Come hanno pagato»');
  // gli altri metodi filtrano come prima
  await p.selectOption('#filtro-metodo-giornate', 'WeTaxi');
  await p.waitForTimeout(250);
  ok(/incassato in WeTaxi · 2 corse/.test(await p.evaluate(() => document.getElementById('main-container').innerText)),
     'WeTaxi da solo resta WeTaxi da solo (2 corse)');
  // nessuna corsa ha cambiato metodo
  const metodi = await p.evaluate(() => dailyRecords.map(r => r.metodo));
  ok(JSON.stringify(metodi.slice().sort()) === JSON.stringify(CORSE_METODI()), 'nessuna corsa cambia metodo', JSON.stringify(metodi));
  ok(errori.length === 0, 'nessun errore JS', errori.join(' | '));
  await ctx.close();
}

// senza corse di quei tipi il riquadro non c'e'
{
  console.log('\n  senza WeTaxi, Buoni, Importi e App');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-20T12:00:00+01:00'));
  await p.addInitScript(() => {
    localStorage.setItem('taxi_records', JSON.stringify([{ id: 'x1', data: '2026-11-20', tipo: 'ENTRATA', categoria: 'Corsa #1', metodo: 'Contanti', importo: 12 }]));
  });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { switchTab('giornata'); applyFilterGiornoGiornate('2026-11-20'); });
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => !document.querySelector('[data-fattura-tt]')), 'il riquadro non compare a 0,00 €');
  await ctx.close();
}
await b.close();
console.log(`\n  ${storte === 0 ? 'TUTTO BENE' : storte + ' COSE NON TORNANO'}`);
process.exit(storte ? 1 : 0);

function CORSE_METODI() { return CORSE.map(c => c[0]).sort(); }
