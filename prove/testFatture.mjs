// LE FATTURE DA FAR EMETTERE (v188)
// Il cliente chiede la fattura: in macchina si scrivono ditta, indirizzo,
// partita IVA, codice unico, data, totale, percorso e pagamento; alla fine si
// manda alla segretaria un messaggio con tutte quelle ancora da mandare, con
// gli stessi blocchi della nota che usava prima («DATI CLIENTE», «DATI
// CORSA»). Qui si prova:
//   1. il modulo DAI TASTI VERI con la fattura della foto (Synthesis SRL,
//      36,50 €, POS): cosa finisce in archivio, il numero proposto, il
//      registro delle modifiche in attesa; il cliente gia' visto che si
//      ripesca con un tocco; i dubbi (partita IVA corta, codice unico,
//      numero doppio) che chiedono e con «no» non salvano; i campi
//      indispensabili che bloccano; modifica ed eliminazione;
//   2. il testo del messaggio, riga per riga, e il tasto «Invia» con la
//      condivisione dell'iPhone finta: mandate si segnano inviate, chiusa
//      senza scegliere non si segna niente, «Copia il testo» chiede;
//   3. NON E' UN CONTO: incassi, utile e tasse identici prima e dopo;
//   4. il backup: esce con le fatture, rientra, un backup vecchio senza
//      fatture lascia quelle di adesso byte per byte, le righe storte si
//      ripuliscono o si scartano;
//   5. due dispositivi col Firestore finto: scritta sul telefono arriva sul
//      Mac, la cancellazione anche;
//   6. l'interfaccia a 320, 390 e 1280 px, chiaro e scuro: niente sborda, i
//      campi a 16 px, il codice scritto nella ditta resta testo.
// Ogni caso gira dentro una protezione: sulla versione di prima (dove le
// funzioni non ci sono) segna «***» invece di morire al primo errore.
// Chromium non e' Safari: il foglio di condivisione vero dell'iPhone, e i
// suggerimenti dei campi (datalist) sulla tastiera, vanno visti sul telefono.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const FINTO = join(RADICE, 'prove/_finto') + '/';
const DOVE_PW = process.env.PLAYWRIGHT || [
  '/opt/node22/lib/node_modules/playwright/index.mjs',
  join(RADICE, 'node_modules/playwright/index.mjs')
].find(existsSync);
if (!DOVE_PW) { console.error('Playwright non trovato'); process.exit(2); }
const { chromium } = await import(DOVE_PW);

let guai = 0, passati = 0;
const ok = (c, testo, dettaglio) => {
  if (c) passati++; else guai++;
  const d = dettaglio === undefined ? '' : (typeof dettaglio === 'string' ? dettaglio : JSON.stringify(dettaglio));
  console.log(`  ${c ? 'ok  ' : '*** '}${testo}${d && !c ? '  (' + d.slice(0, 400) + ')' : ''}${c ? '' : ' ***'}`);
};
const caso = async (titolo, fn) => {
  console.log('\n' + titolo);
  try { await fn(); }
  catch (e) { guai++; console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

const b = await chromium.launch();
const U = 'artifacts/taximanager-2026/users/';
const REGISTRO = { v: 1, uid: 'u1', n: 0, dal: null, per: {} };

const paginaSenzaCloud = async (opz = {}) => {
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: true, viewport: { width: 390, height: 900 }, ...opz });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(e.message));
  p.dialoghi = []; p.risposta = true;
  p.on('dialog', d => { p.dialoghi.push(d.message()); p.risposta ? d.accept() : d.dismiss(); });
  return p;
};
const iniziaCon = async (p, chiavi) => {
  await p.goto(APP);
  await p.evaluate((o) => {
    localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
  }, chiavi);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.waitForTimeout(300);
};
const apriFatture = async (p) => { await p.evaluate(() => { window.annoScelto = '2026'; switchTab('fatture'); }); await p.waitForTimeout(150); };

// La fattura della foto, scritta dai campi veri.
const scriviFoto = async (p) => {
  await p.fill('#fatt-data', '2026-04-21');
  await p.dispatchEvent('#fatt-data', 'change');
  await p.fill('#fatt-ora', '08:30');
  await p.fill('#fatt-ditta', 'Synthesis SRL');
  await p.fill('#fatt-indirizzo', 'Via Tiburtina KM 18.300, CAP 00012, Guidonia (RM)');
  await p.fill('#fatt-piva', '09413051005');
  await p.fill('#fatt-codice', 'subm7on');
  await p.fill('#fatt-importo', '36,50');
  await p.selectOption('#fatt-pagamento', 'POS');
  await p.fill('#fatt-da', 'Hotel Motel Prestige, Strada del Portone 102, Grugliasco');
  await p.fill('#fatt-a', 'Via Sestriere 7, Candiolo (TO)');
};

const MOVIMENTI = [
  { id: 'e1', data: '2026-04-21', tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 36.5 },
  { id: 'e2', data: '2026-04-21', tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'Contanti', importo: 120 },
  { id: 'u1', data: '2026-04-21', tipo: 'USCITA', categoria: 'Carburante', metodo: 'POS', importo: 40 }
];

const TESTO_ATTESO = [
  'FATTURE DA EMETTERE (da inviare)',
  'Mario Rossi · licenza 123 · P.IVA 01234567890',
  '1 fattura · totale 36,50€',
  '', '————————————', '',
  'FATTURA 01/2026', '',
  'DATI CLIENTE',
  'Ditta: Synthesis SRL',
  'Indirizzo: Via Tiburtina KM 18.300, CAP 00012, Guidonia (RM)',
  'P.IVA: 09413051005',
  'Codice Unico: SUBM7ON',
  '', 'DATI CORSA',
  'Data: 21/04/26 - 08:30',
  'Totale Corsa: 36,50€',
  'Percorso:',
  '- Da: Hotel Motel Prestige, Strada del Portone 102, Grugliasco',
  '- A: Via Sestriere 7, Candiolo (TO)',
  'Tipo di Pagamento: POS'
].join('\n');

// ------------------------------------------------------------------
await caso('1. IL MODULO DAI TASTI VERI', async () => {
  const p = await paginaSenzaCloud();
  await iniziaCon(p, { taxi_in_sospeso: REGISTRO, taxi_records: MOVIMENTI,
    taxi_profilo: { nome: 'Mario', cognome: 'Rossi', licenza: '123', piva: '01234567890' } });
  const contiPrima = await p.evaluate(() => JSON.stringify([getStats(), aggrega('2026')]));
  await apriFatture(p);
  ok(await p.locator('h2', { hasText: 'Fatture' }).count() === 1, 'la scheda «Fatture» si apre');
  ok(await p.evaluate(() => SCHEDE_SECONDARIE.some(t => t.id === 'fatture')), 'ed e\' nell\'indice di Gestione');
  ok(await p.inputValue('#fatt-numero') === '01/2026' || await p.evaluate(() => new Date().getFullYear() !== 2026), 'il numero proposto e\' 01 dell\'anno', await p.inputValue('#fatt-numero'));

  // Indispensabili: senza ditta o senza totale non si salva niente
  await p.fill('#fatt-importo', '36,50');
  await p.click('#fatt-modulo button[type=submit]');
  ok(await p.evaluate(() => (window.fatture || []).length) === 0, 'senza ditta non si salva');
  await p.fill('#fatt-ditta', 'Prova'); await p.fill('#fatt-importo', '');
  await p.evaluate(() => document.getElementById('fatt-modulo').requestSubmit ? salvaFatturaDalModulo() : 0);
  ok(await p.evaluate(() => (window.fatture || []).length) === 0, 'senza totale non si salva');
  await p.fill('#fatt-ditta', '');

  await scriviFoto(p);
  ok(await p.inputValue('#fatt-numero') === '01/2026', 'cambiata la data al 2026, il numero proposto e\' 01/2026', await p.inputValue('#fatt-numero'));
  await p.click('#fatt-modulo button[type=submit]');
  await p.waitForTimeout(150);
  const f = await p.evaluate(() => JSON.parse(localStorage.taxi_fatture)[0]);
  ok(f && f.ditta === 'Synthesis SRL' && f.indirizzo === 'Via Tiburtina KM 18.300, CAP 00012, Guidonia (RM)'
     && f.piva === '09413051005' && f.codice === 'SUBM7ON' && f.importo === 36.5 && f.data === '2026-04-21'
     && f.ora === '08:30' && f.pagamento === 'POS' && f.numero === '01/2026' && f.inviata === ''
     && f.da.startsWith('Hotel Motel Prestige') && f.a === 'Via Sestriere 7, Candiolo (TO)',
     'sul disco la fattura della foto, campo per campo (codice unico in maiuscolo)', f);
  ok(p.dialoghi.length === 0, 'dati giusti: nessuna domanda', p.dialoghi);
  const reg = await p.evaluate(() => (JSON.parse(localStorage.taxi_in_sospeso).per || {}).taxi_fatture || {});
  ok(/^s\d+$/.test(reg[f.id] || ''), 'il registro delle modifiche in attesa la segna da spedire al Cloud', reg);
  ok(await p.locator(`[data-fattura="${f.id}"]`).count() === 1, 'compare nell\'elenco sotto');
  ok(await p.locator(`[data-fattura="${f.id}"]`, { hasText: 'Da inviare' }).count() === 1, 'segnata «Da inviare»');

  // Il cliente gia' visto: un tocco e i suoi dati sono al loro posto
  ok(await p.inputValue('#fatt-numero') === '02/2026' || await p.evaluate(() => new Date().getFullYear() !== 2026), 'il numero dopo e\' 02/2026');
  await p.click('button:has-text("Synthesis SRL")');
  ok(await p.inputValue('#fatt-ditta') === 'Synthesis SRL' && await p.inputValue('#fatt-piva') === '09413051005'
     && await p.inputValue('#fatt-codice') === 'SUBM7ON' && (await p.inputValue('#fatt-indirizzo')).startsWith('Via Tiburtina'),
     'toccato «Synthesis SRL»: ditta, indirizzo, P.IVA e codice unico riempiti');
  // Scrivendo il nome a mano si riempiono solo i campi vuoti
  await p.fill('#fatt-ditta', ''); await p.fill('#fatt-piva', '11111111111'); await p.fill('#fatt-codice', ''); await p.fill('#fatt-indirizzo', '');
  await p.fill('#fatt-ditta', 'synthesis srl'); await p.dispatchEvent('#fatt-ditta', 'change');
  ok(await p.inputValue('#fatt-piva') === '11111111111' && await p.inputValue('#fatt-codice') === 'SUBM7ON',
     'scritto il nome a mano: la P.IVA corretta resta, il codice vuoto si riempie');

  // I dubbi: partita IVA corta, codice di 5, numero doppio. Con «no» non si salva.
  await p.fill('#fatt-data', '2026-04-22'); await p.fill('#fatt-importo', '20');
  await p.fill('#fatt-piva', '0941305'); await p.fill('#fatt-codice', 'ABCDE'); await p.fill('#fatt-numero', '01/2026');
  p.risposta = false; p.dialoghi = [];
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  ok(p.dialoghi.length === 1 && /11 cifre/.test(p.dialoghi[0]) && /7 caratteri/.test(p.dialoghi[0]) && /già una fattura numero 01\/2026/.test(p.dialoghi[0]),
     'una domanda sola con i tre dubbi', p.dialoghi);
  ok(await p.evaluate(() => window.fatture.length) === 1, 'con «no» non si salva');
  p.risposta = true;
  await p.fill('#fatt-piva', '09413051005'); await p.fill('#fatt-codice', 'SUBM7ON'); await p.fill('#fatt-numero', '02/2026');
  await p.fill('#fatt-da', 'Torino Porta Nuova'); await p.fill('#fatt-a', 'Aeroporto di Caselle');
  p.dialoghi = [];
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  ok(p.dialoghi.length === 0 && await p.evaluate(() => window.fatture.length) === 2, 'corretti i dati, la seconda si salva senza domande', p.dialoghi);
  ok(await p.evaluate(() => window.fatture[0].numero) === '02/2026', 'in archivio la piu\' recente sta in cima');

  // Modifica dal tasto della riga
  const id2 = await p.evaluate(() => window.fatture[0].id);
  await p.click(`[data-fattura="${id2}"] button`);
  ok(await p.inputValue('#fatt-ditta') === 'synthesis srl' && await p.inputValue('#fatt-importo') === '20', 'la matita riapre la fattura nel modulo');
  await p.fill('#fatt-importo', '22,40'); await p.fill('#fatt-ditta', 'Synthesis SRL');
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  const dopo = await p.evaluate((id) => window.fatture.find(x => x.id === id), id2);
  ok(dopo.importo === 22.4 && dopo.ditta === 'Synthesis SRL' && dopo.id === id2 && await p.evaluate(() => window.fatture.length) === 2,
     'modificata: stesso id, 22,40 €, nessuna fattura in piu\'', dopo);
  ok(await p.evaluate(() => window.fatturaInModifica) === null, 'e il modulo torna vuoto');

  // NON E' UN CONTO
  const contiDopo = await p.evaluate(() => JSON.stringify([getStats(), aggrega('2026')]));
  ok(contiPrima === contiDopo, 'incassi, utile, tasse e conteggi identici prima e dopo le fatture');

  // Eliminazione: con «no» resta, con «si'» se ne va e il registro la segna
  p.risposta = false;
  await p.click(`[data-fattura="${id2}"] button`); await p.click('#fatt-modulo button:has-text("Elimina")'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatture.length) === 2, 'eliminare con «no»: resta');
  p.risposta = true;
  await p.click('#fatt-modulo button:has-text("Elimina")'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatture.length) === 1, 'con «si\'» se ne va');
  ok(/^d\d+$/.test(await p.evaluate((id) => ((JSON.parse(localStorage.taxi_in_sospeso).per || {}).taxi_fatture || {})[id] || '', id2)), 'e il registro la segna come cancellazione');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('2. IL MESSAGGIO PER LA SEGRETARIA', async () => {
  const p = await paginaSenzaCloud();
  await iniziaCon(p, { taxi_records: MOVIMENTI, taxi_profilo: { nome: 'Mario', cognome: 'Rossi', licenza: '123', piva: '01234567890' } });
  await apriFatture(p);
  await scriviFoto(p);
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  const testo = await p.inputValue('#fatt-report-testo');
  ok(testo === TESTO_ATTESO, 'il testo e\' quello della nota di prima, riga per riga', testo);

  // La condivisione dell'iPhone, finta. Chiusa senza scegliere: niente segnato.
  await p.evaluate(() => {
    window.__condivisi = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => {
      if (window.__annulla) { const e = new Error('annullato'); e.name = 'AbortError'; throw e; }
      window.__condivisi.push(d);
    } });
  });
  await p.evaluate(() => { window.__annulla = true; });
  await p.click('button[onclick="inviaFattureSegretaria()"]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatture[0].inviata) === '', 'chiusa la condivisione senza scegliere: resta da inviare');
  await p.evaluate(() => { window.__annulla = false; });
  await p.click('button[onclick="inviaFattureSegretaria()"]'); await p.waitForTimeout(150);
  const cond = await p.evaluate(() => window.__condivisi);
  ok(cond.length === 1 && cond[0].text === TESTO_ATTESO, 'alla condivisione arriva esattamente quel testo', cond);
  ok(/^\d{4}-\d{2}-\d{2}$/.test(await p.evaluate(() => window.fatture[0].inviata)), 'mandata: segnata inviata con la data di oggi');
  ok(await p.locator('#fatt-report-testo').count() === 0 && await p.locator('text=Nessuna fattura da inviare').count() === 1,
     'fra quelle da inviare non resta niente');
  ok(await p.locator('[data-fattura]', { hasText: 'Inviata il' }).count() === 1, 'e nell\'elenco dice «Inviata il ...»');
  // Il mese: si possono rimandare anche quelle gia' mandate
  await p.selectOption('#fatt-report-scelta', '2026-04'); await p.waitForTimeout(100);
  ok((await p.inputValue('#fatt-report-testo')).startsWith('FATTURE DA EMETTERE (aprile 2026)'), 'scelto aprile 2026: il messaggio c\'e\' di nuovo, col mese nel titolo');
  // Copia: chiede se segnarle, e una gia' inviata non cambia data
  await p.evaluate(() => { window.fatture[0].inviata = '2026-04-25'; salvaFatture(); renderContent(); });
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copiato = t; } } }); });
  p.dialoghi = [];
  await p.click('button:has-text("Copia il testo")'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.__copiato) === (await p.inputValue('#fatt-report-testo')), '«Copia il testo» copia il testo mostrato');
  ok(p.dialoghi.length === 0 && await p.evaluate(() => window.fatture[0].inviata) === '2026-04-25', 'gia\' inviata: nessuna domanda, la data resta', p.dialoghi);
  // Una nuova, copiata: la domanda; con «no» resta da inviare
  await p.fill('#fatt-ditta', 'Altra SpA'); await p.fill('#fatt-importo', '15'); await p.fill('#fatt-data', '2026-04-28');
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  await p.selectOption('#fatt-report-scelta', 'da-inviare'); await p.waitForTimeout(100);
  const t2 = await p.inputValue('#fatt-report-testo');
  ok(t2.includes('Ditta: Altra SpA') && !t2.includes('Synthesis') && !t2.includes('Percorso:') && !t2.includes('Indirizzo:'),
     'il messaggio porta solo la nuova, e senza le righe vuote', t2);
  p.risposta = false; p.dialoghi = [];
  await p.click('button:has-text("Copia il testo")'); await p.waitForTimeout(100);
  ok(p.dialoghi.length === 1 && /Segno questa fattura come inviata/.test(p.dialoghi[0]), 'copiata: chiede se segnarla inviata', p.dialoghi);
  ok(await p.evaluate(() => window.fatture.find(f => f.ditta === 'Altra SpA').inviata) === '', 'con «no» resta da inviare');
  p.risposta = true;
  await p.click('button:has-text("Copia il testo")'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatture.find(f => f.ditta === 'Altra SpA').inviata) !== '', 'con «si\'» segnata inviata');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('3. IL BACKUP', async () => {
  const p = await paginaSenzaCloud();
  const F1 = { id: '1745210000000001', data: '2026-04-21', ora: '08:30', numero: '01/2026', ditta: 'Synthesis SRL', indirizzo: 'Via Tiburtina', piva: '09413051005', codice: 'SUBM7ON', importo: 36.5, da: 'Grugliasco', a: 'Candiolo', pagamento: 'POS', nota: '', inviata: '', creato: '2026-04-21T06:40:00.000Z' };
  await iniziaCon(p, { taxi_records: MOVIMENTI, taxi_fatture: [F1] });
  const pacco = await p.evaluate(() => datiDaSalvare());
  ok(Array.isArray(pacco.fatture) && pacco.fatture.length === 1 && pacco.fatture[0].ditta === 'Synthesis SRL', 'il backup porta le fatture');
  // Un backup vecchio, senza fatture: quelle di adesso restano byte per byte
  const primaDisco = await p.evaluate(() => localStorage.taxi_fatture);
  await p.evaluate(() => applicaBackup({ versione: 3, records: [{ id: 'z9', data: '2026-05-01', tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 10 }], shifts: [] }));
  ok(await p.evaluate(() => localStorage.taxi_fatture) === primaDisco, 'un backup senza fatture lascia quelle di adesso identiche');
  // Rientra: svuotato e rimesso, identico
  await p.evaluate(() => { window.fatture = []; salvaFatture(); });
  await p.evaluate((d) => applicaBackup(d), pacco);
  // I campi sono gli stessi con gli stessi valori; l'ordine in cui stanno
  // scritti nel file e' quello della pulizia, e non conta.
  const ordinato = (t) => JSON.stringify(JSON.parse(t).map(x => Object.fromEntries(Object.entries(x).sort())));
  ok(ordinato(await p.evaluate(() => localStorage.taxi_fatture)) === ordinato(primaDisco), 'svuotato e ripristinato: identico, campo per campo');
  // Righe storte
  await p.evaluate(() => applicaBackup({ versione: 3, records: [], shifts: [], fatture: [
    { id: '2', data: '2026-05-02', ditta: '  Ditta con spazi  ', importo: '12,50', ora: '25:99', inviata: 'ieri', piva: 9413051005, nota: { x: 1 } },
    { id: '3', data: '2026-05-03', ditta: '', importo: 5 },                 // senza ditta: non e' una fattura
    { id: '4', data: '2026-02-30x', ditta: 'X', importo: 5 },               // data storta
    { id: "5');alert(1);('", data: '2026-05-04', ditta: 'Y', importo: 5 },  // id con apici
    { id: '6', data: '2026-05-05', ditta: 'Z'.repeat(500), importo: 'abc' }
  ] }));
  const r = await p.evaluate(() => JSON.parse(localStorage.taxi_fatture).map(x => x.id).sort());
  ok(JSON.stringify(r) === '["1745210000000001","2","6"]', 'entrano solo le righe con id, data e ditta buoni', r);
  const d2 = await p.evaluate(() => JSON.parse(localStorage.taxi_fatture).find(x => x.id === '2'));
  ok(d2.ditta === 'Ditta con spazi' && d2.importo === 12.5 && d2.ora === '' && d2.inviata === '' && d2.piva === '9413051005' && d2.nota === '',
     'una riga storta si ripulisce: spazi tolti, «12,50» letto, ora e invio storti tolti, numero in testo, oggetto vuoto', d2);
  const d6 = await p.evaluate(() => JSON.parse(localStorage.taxi_fatture).find(x => x.id === '6'));
  ok(d6.ditta.length === 200 && d6.importo === 0, 'ditta tagliata a 200, importo non numerico a zero', d6);
  await apriFatture(p);
  ok(await p.evaluate(() => !/undefined|NaN|\[object/.test(document.getElementById('main-container').innerText)), 'la scheda si disegna senza «undefined», «NaN» ne\' «[object»');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
const B = U + 'u1/taxi_fatture/';
const dispositivo = async () => {
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  for (const [n, f] of [['firebase-app.js', 'app.js'], ['firebase-auth.js', 'auth.js'], ['firebase-firestore.js', 'firestore.js']])
    await ctx.route('**/firebasejs/11.6.1/' + n, r => r.fulfill({ contentType: 'application/javascript', body: readFileSync(FINTO + f, 'utf8') }));
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(e.message));
  p.dialoghi = []; p.on('dialog', d => { p.dialoghi.push(d.message()); d.accept(); });
  await p.goto(APP);
  return p;
};
const ini = (p, o) => p.evaluate((o) => {
  localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si');
  Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)));
}, o);
const ricarica = async (p) => {
  await p.goto(APP);
  await p.waitForFunction(() => window.moduloFirebaseVivo === true && window.__authFatto === true, null, { timeout: 15000 });
  await p.waitForTimeout(700);
};
const sulServer = async (p) => Object.fromEntries(Object.entries(await p.evaluate(() => JSON.parse(localStorage.__cloud || '{}')))
  .filter(([k]) => k.startsWith(B)).map(([k, v]) => [k.slice(B.length), v]));
const allinea = async (da, a) => {
  const s = await da.evaluate(() => localStorage.__cloud || '{}');
  await a.evaluate((s) => { localStorage.__cloud = s; window.__tornaRete(); }, s);
  await a.waitForTimeout(500);
};

await caso('4. DUE DISPOSITIVI COL CLOUD FINTO: TELEFONO E MAC', async () => {
  const A = await dispositivo(), M = await dispositivo();
  await ini(A, { __uid: 'u1', taxi_in_sospeso: REGISTRO });
  await ricarica(A);
  await ini(M, { __uid: 'u1', taxi_in_sospeso: REGISTRO });
  await ricarica(M);
  await A.evaluate(() => { window.annoScelto = '2026'; switchTab('fatture'); }); await A.waitForTimeout(150);
  await scriviFoto(A);
  await A.click('#fatt-modulo button[type=submit]'); await A.waitForTimeout(500);
  const srv = await sulServer(A);
  const ids = Object.keys(srv);
  ok(ids.length === 1 && srv[ids[0]].ditta === 'Synthesis SRL' && srv[ids[0]].importo === 36.5, 'scritta sul telefono: sale sul Cloud', srv);
  await allinea(A, M);
  ok(await M.evaluate(() => (window.fatture || []).map(x => x.ditta).join()) === 'Synthesis SRL', 'e arriva sul Mac');
  await M.evaluate((id) => { window.fatturaInModifica = null; window.confirm = () => true; eliminaFattura(id); }, ids[0]); await M.waitForTimeout(500);
  ok(Object.keys(await sulServer(M)).length === 0, 'eliminata dal Mac: se ne va dal server');
  await allinea(M, A);
  ok(await A.evaluate(() => (window.fatture || []).length) === 0, 'e sparisce dal telefono');
  ok(!A.errori.length && !M.errori.length, 'nessun errore JS sui due dispositivi', [A.errori, M.errori]);
  await A.context().close(); await M.context().close();
});

// ------------------------------------------------------------------
await caso('5. L\'INTERFACCIA: 320, 390 E 1280 PX, CHIARO E SCURO', async () => {
  const CATTIVA = '<img src=x onerror="window.__bucato=1">Ditta "X" & figli';
  const lunga = 'Via ' + 'Lunghissima '.repeat(15);
  const tante = [];
  for (let i = 0; i < 6; i++) tante.push({ id: String(1745000000000000 + i), data: `2026-0${(i % 3) + 1}-1${i}`, ora: '10:00', numero: `0${i + 1}/2026`,
    ditta: i === 0 ? CATTIVA : 'Cliente ' + i + ' ' + 'S'.repeat(40), indirizzo: lunga, piva: '09413051005', codice: 'SUBM7ON',
    importo: 1234.56 * (i + 1), da: lunga, a: lunga, pagamento: 'POS', nota: 'n', inviata: i % 2 ? '2026-04-01' : '', creato: '' });
  for (const largo of [320, 390, 1280]) {
    for (const tema of ['chiaro', 'scuro']) {
      const p = await paginaSenzaCloud({ viewport: { width: largo, height: 900 } });
      await iniziaCon(p, { taxi_fatture: tante, taxi_tema: tema });
      await apriFatture(p);
      const m = await p.evaluate(() => {
        const piccoli = [...document.querySelectorAll('#fatt-modulo input:not([type=checkbox]), #fatt-modulo select, #fatt-report-testo, #fatt-report-scelta')]
          .filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id);
        const fuori = [...document.querySelectorAll('#main-container *')].filter(e => {
          const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('[data-schede-scorrevoli]');
        }).map(e => e.tagName + '.' + String(e.className).slice(0, 40));
        return { sbordo: document.documentElement.scrollWidth - innerWidth, piccoli, fuori: fuori.slice(0, 5),
                 tasti: [...document.querySelectorAll('#fatt-modulo button, [data-fattura] button')].map(e => e.getBoundingClientRect().height) };
      });
      ok(m.sbordo <= 0 && !m.fuori.length, `${largo} px ${tema}: niente sborda`, m);
      ok(!m.piccoli.length, `${largo} px ${tema}: i campi sono a 16 px (Safari non ingrandisce)`, m.piccoli);
      ok(Math.min(...m.tasti) >= 32, `${largo} px ${tema}: tasti abbastanza alti da toccare`, Math.min(...m.tasti));
      if (largo === 390 && tema === 'chiaro') {
        ok(await p.evaluate(() => !window.__bucato && !document.querySelector('#main-container img[src="x"]')), 'il codice scritto nella ditta resta testo');
        ok(await p.locator('[data-fattura]', { hasText: '<img src=x' }).count() === 1, 'e si legge com\'e\' stato scritto');
        ok((await p.inputValue('#fatt-report-testo')).includes('Ditta: ' + CATTIVA), 'anche nel messaggio, tale e quale');
        await p.click('button:has-text("<img src=x")');
        ok(await p.inputValue('#fatt-ditta') === CATTIVA, 'e il tasto del cliente lo rimette esatto nel campo');
      }
      ok(p.errori.length === 0, `${largo} px ${tema}: nessun errore JS`, p.errori);
      await p.context().close();
    }
  }
});

// ------------------------------------------------------------------
// Dalla revisione: il modulo mezzo scritto non si perde ai ridisegni della
// sua scheda, la modifica non resta appesa cambiando scheda, la data di una
// fattura senza numero non gliene inventa uno, «1/2026» e «01/2026» sono
// doppi, un a capo nella ditta diventa uno spazio.
await caso('6. LA BOZZA DEL MODULO E I CASI DELLA REVISIONE', async () => {
  const p = await paginaSenzaCloud();
  const F0 = { id: '1745000000000009', data: '2026-03-02', numero: '', ditta: 'Senza\nNumero', importo: 10, inviata: '' };
  await iniziaCon(p, { taxi_fatture: [F0] });
  await apriFatture(p);
  ok(await p.evaluate(() => window.fatture.length === 1 && fattureLette()[0].ditta === 'Senza Numero'), 'un a capo nella ditta si legge come uno spazio');
  await p.fill('#fatt-ditta', 'Bozza SRL'); await p.fill('#fatt-piva', '09413051005'); await p.fill('#fatt-importo', '36,50');
  await p.selectOption('#fatt-pagamento', 'Contanti');
  await p.selectOption('#fatt-report-scelta', '2026-03'); await p.waitForTimeout(100);
  ok(await p.inputValue('#fatt-ditta') === 'Bozza SRL' && await p.inputValue('#fatt-piva') === '09413051005'
     && await p.inputValue('#fatt-importo') === '36,50' && await p.inputValue('#fatt-pagamento') === 'Contanti',
     'cambiato «Quali fatture»: ditta, P.IVA, totale e pagamento restano');
  ok(await p.evaluate(() => formConDatiNonSalvati()), 'col modulo scritto, un elenco dal Cloud non ridisegna');
  // La matita su un'altra fattura, poi Annulla: la bozza torna
  await p.click('[data-fattura] button'); await p.waitForTimeout(100);
  ok((await p.inputValue('#fatt-ditta')) === 'Senza Numero', 'la matita apre la fattura da modificare');
  await p.fill('#fatt-data', '2026-03-05'); await p.dispatchEvent('#fatt-data', 'change');
  ok(await p.inputValue('#fatt-numero') === '', 'in modifica, cambiata la data, il numero vuoto resta vuoto');
  await p.click('#fatt-modulo button:has-text("Annulla")'); await p.waitForTimeout(100);
  ok(await p.inputValue('#fatt-ditta') === 'Bozza SRL', 'Annulla: torna la bozza');
  // Cambiare scheda con una modifica aperta
  await p.click('[data-fattura] button'); await p.waitForTimeout(100);
  await p.evaluate(() => switchTab('giornata')); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatturaInModifica === null && !formConDatiNonSalvati()), 'cambiata scheda: niente resta in modifica, e fuori dalla scheda non si blocca niente');
  await apriFatture(p);
  ok(await p.inputValue('#fatt-ditta') === 'Bozza SRL', 'tornando, il modulo e\' quello nuovo con la bozza');
  // Numero doppio scritto in un'altra forma
  await p.evaluate(() => { window.fatture[0].numero = '01/2026'; salvaFatture(); });
  await p.fill('#fatt-numero', '1/2026');
  p.risposta = false; p.dialoghi = [];
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  ok(p.dialoghi.some(d => /già una fattura numero 1\/2026/.test(d)), '«1/2026» e «01/2026» sono lo stesso numero', p.dialoghi);
  p.risposta = true;
  await p.fill('#fatt-numero', '02/2026');
  await p.click('#fatt-modulo button[type=submit]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.fatture.length === 2 && window.bozzaFattura === null), 'salvata: la bozza se ne va');
  ok(await p.inputValue('#fatt-ditta') === '' && await p.inputValue('#fatt-numero') === '03/2026' || await p.evaluate(() => new Date().getFullYear() !== 2026),
     'e il modulo torna vuoto col numero dopo');
  // Svuota
  await p.fill('#fatt-ditta', 'Da buttare'); await p.selectOption('#fatt-report-scelta', 'da-inviare'); await p.waitForTimeout(100);
  await p.click('#fatt-modulo button:has-text("Svuota")'); await p.waitForTimeout(100);
  ok(await p.inputValue('#fatt-ditta') === '', '«Svuota» toglie la bozza');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

await b.close();
console.log(`\nfatture: ${passati} ok, ${guai} da guardare${guai ? ' ***' : ''}`);
process.exit(0);
