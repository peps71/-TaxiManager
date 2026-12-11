// «Fattura Taxi Torino» nel filtro per metodo (versione 186) e nei corrispettivi (versione 187).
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
// I corrispettivi (versione 187): la stessa cifra, giorno per giorno, nella
// tabella, nel suo tasto e nel prospetto .csv. Il bonifico resta nella colonna
// App, come sempre, ma in fattura non entra.
for (const [w, h] of [[390, 844], [1280, 800]]) {
  console.log(`\n  corrispettivi ${w} x ${h}`);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768,
                                   locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  const errori = []; p.on('pageerror', e => errori.push(String(e)));
  await p.clock.setFixedTime(new Date('2026-11-25T12:00:00+01:00'));
  await p.addInitScript((corse) => {
    if (localStorage.getItem('__seminato')) return;
    localStorage.setItem('__seminato', '1');
    const r = corse.map(([metodo, importo], i) => ({ id: 'c' + i, data: '2026-11-20', tipo: 'ENTRATA', categoria: 'Corsa #' + (i + 1), metodo, importo }));
    r.push({ id: 'd1', data: '2026-11-21', tipo: 'ENTRATA', categoria: 'Corsa #1', metodo: 'Contanti', importo: 30 });
    r.push({ id: 'd2', data: '2026-11-22', tipo: 'ENTRATA', categoria: 'Corsa #1', metodo: 'Buoni', importo: 12 });
    localStorage.setItem('taxi_records', JSON.stringify(r));
  }, CORSE);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { localStorage.setItem('taxi_apri_corrisp', '1'); switchTab('dashboard'); cambiaPeriodoDash('mese'); setDashMese('2026-11'); });
  await p.waitForTimeout(400);
  const tabella = () => p.evaluate(() => {
    const t = [...document.querySelectorAll('details table')].find(x => /giorno/i.test(x.innerText) && /corrispettivi/i.test(x.closest('details').innerText));
    if (!t) return null;
    const testate = [...t.querySelectorAll('thead th')].map(x => x.innerText.trim());
    const righe = [...t.querySelectorAll('tbody tr')].map(tr => [...tr.querySelectorAll('td')].map(x => x.innerText.replace(/\s+/g, ' ').trim()));
    const piede = [...t.querySelectorAll('tfoot td')].map(x => x.innerText.trim());
    return { testate, righe, piede, sborda: document.documentElement.scrollWidth > window.innerWidth };
  });
  let t = await tabella();
  ok(!!t, 'la tabella dei corrispettivi c\'e\'');
  if (t) {
    const i = t.testate.findIndex(x => /fattura taxi torino/i.test(x));
    ok(i > 0 && /totale/i.test(t.testate[i + 1] || ''), 'colonna «Fattura Taxi Torino» prima del Totale', JSON.stringify(t.testate));
    ok(/110,00/.test(t.righe[0][i]) && /0,00/.test(t.righe[1][i]) && /12,00/.test(t.righe[2][i]),
       'giorno per giorno: 110 il 20 (senza il bonifico), 0 il 21, 12 il 22', JSON.stringify(t.righe.map(r => r[i])));
    ok(/122,00/.test(t.piede[i]), 'totale del mese: 122,00', JSON.stringify(t.piede));
    const iApp = t.testate.findIndex(x => /^app$/i.test(x));
    ok(iApp > 0 && /90,00/.test(t.righe[0][iApp]), 'la colonna App resta com\'era (40 + 50 di bonifico)', t.righe[0][iApp]);
    ok(!t.sborda, 'la pagina non sborda (la tabella scorre dentro il suo riquadro)');
  }
  // il tasto
  ok(await p.evaluate(() => !!document.querySelector('[data-tasto-fattura-tt]')), 'c\'e\' il tasto «Fattura Taxi Torino» accanto ai metodi');
  await p.click('[data-tasto-fattura-tt]');
  await p.waitForTimeout(300);
  t = await tabella();
  if (t) {
    ok(JSON.stringify(t.testate.map(x => x.toLowerCase())) === JSON.stringify(['giorno', 'fattura taxi torino', 'wetaxi', 'buoni', 'importi', 'app']),
       'col tasto: la somma subito dopo il giorno, poi WeTaxi, Buoni, Importi, App, niente Totale', JSON.stringify(t.testate));
    // dalla v188 ci sono tutti i giorni dal 20 a oggi (25): quelli senza incassi in grigio
    ok(t.righe.length === 6 && /110,00/.test(t.righe[0][1]) && /0,00/.test(t.righe[1][1]) && /12,00/.test(t.righe[2][1]),
       'tutti i giorni dal 20 al 25: 110 il 20, 0 il 21 (solo contanti), 12 il 22', JSON.stringify(t.righe.map(r => r[1])));
    // le colonne tornano con la somma: App qui sono solo le App vere (40), non il bonifico
    const n = (x) => parseFloat(String(x).replace(/[^\d,]/g, '').replace(',', '.')) || 0;
    const r20 = t.righe[0];
    ok(/40,00/.test(r20[5]) && Math.abs(n(r20[2]) + n(r20[3]) + n(r20[4]) + n(r20[5]) - n(r20[1])) < 0.001,
       'il 20: App 40 (senza il bonifico) e le colonne sommano 110', JSON.stringify(r20));
    ok(/5 corse in fattura/.test(r20[0]), 'sotto il giorno: «5 corse in fattura»', r20[0]);
    const p = t.piede;
    ok(Math.abs(n(p[2]) + n(p[3]) + n(p[4]) + n(p[5]) - n(p[1])) < 0.001, 'anche nel totale del mese le colonne tornano', JSON.stringify(p));
    ok(/122,00/.test(t.piede[1]), 'nel totale del mese 122,00', JSON.stringify(t.piede));
  }
  ok(await p.evaluate(() => localStorage.getItem('taxi_metodo_corrisp') === 'FatturaTT'), 'la scelta si ricorda');
  // il prospetto .csv
  const csv = await p.evaluate(async () => {
    let testo = '';
    const vero = window.scaricaFile;
    window.scaricaFile = async (blob) => { testo = await blob.text(); };
    scaricaCorrispettivi('2026-11');
    await new Promise(r => setTimeout(r, 100));
    window.scaricaFile = vero;
    return testo;
  });
  const righeCsv = csv.replace(/^﻿/, '').split('\r\n').map(r => r.split(';').map(v => v.replace(/^"|"$/g, '')));
  const iCsv = (righeCsv[0] || []).indexOf('Fattura Taxi Torino');
  ok(iCsv > 0 && righeCsv[0][iCsv + 1] === 'Totale', 'nel .csv la colonna c\'e\', prima del Totale', JSON.stringify(righeCsv[0]));
  ok(iCsv > 0 && righeCsv[1][iCsv] === '110,00' && righeCsv[righeCsv.length - 1][iCsv] === '122,00', 'nel .csv: 110,00 il 20 e 122,00 in fondo',
     JSON.stringify(righeCsv.map(r => r[iCsv])));
  ok(errori.length === 0, 'nessun errore JS', errori.join(' | '));
  await ctx.close();
}

// un mese senza quei metodi: niente colonna, niente tasto, .csv come prima
{
  console.log('\n  corrispettivi con soli contanti');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2026-11-25T12:00:00+01:00'));
  await p.addInitScript(() => {
    localStorage.setItem('taxi_records', JSON.stringify([
      { id: 'x1', data: '2026-11-20', tipo: 'ENTRATA', categoria: 'Corsa #1', metodo: 'Contanti', importo: 12 },
      { id: 'x2', data: '2026-11-20', tipo: 'ENTRATA', categoria: 'Corsa #2', metodo: 'Contanti', importo: 20 }]));
    localStorage.setItem('taxi_apri_corrisp', '1');
    localStorage.setItem('taxi_metodo_corrisp', 'FatturaTT');
  });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('mese'); setDashMese('2026-11'); });
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({ col: !!document.querySelector('[data-col-fattura-tt]'), tasto: !!document.querySelector('[data-tasto-fattura-tt]'),
                                      testo: document.getElementById('main-container').innerText }));
  ok(!r.col && !r.tasto, 'niente colonna e niente tasto');
  ok(/non ci sono incassi da Fattura Taxi Torino/.test(r.testo), 'con la scelta rimasta da un altro mese lo dice');
  ok(await p.evaluate(() => !!document.querySelector('[onclick="cambiaMetodoCorrispettivi(\'ALL\')"]')), 'e il tasto «Tutti» per tornare c\'e\'');
  const csv = await p.evaluate(async () => {
    let testo = ''; window.scaricaFile = async (blob) => { testo = await blob.text(); };
    scaricaCorrispettivi('2026-11'); await new Promise(r => setTimeout(r, 100)); return testo;
  });
  ok(csv.replace(/^﻿/, '').split('\r\n')[0] === '"Data";"Contanti";"Totale";"Corse";"Note"', 'il .csv non ha la colonna fattura (solo le Note dei giorni vuoti, v188)', csv.split('\r\n')[0]);
  await ctx.close();
}
await b.close();
console.log(`\n  ${storte === 0 ? 'TUTTO BENE' : storte + ' COSE NON TORNANO'}`);
process.exit(storte ? 1 : 0);

function CORSE_METODI() { return CORSE.map(c => c[0]).sort(); }
