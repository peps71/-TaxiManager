// L'APP SEPARATA «FATTURE TAXI» (cartella fatture/)
// Un'app a se', accanto a TaxiManager: i dati per le fatture dei clienti e
// il messaggio per la segretaria. I dati stanno sul telefono, con un backup
// a file e, con l'accesso Google, sul Cloud di TaxiManager. Qui si prova:
//   1. il modulo DAI TASTI VERI con la fattura della foto (Synthesis SRL,
//      36,50 €, POS): cosa finisce sul disco, il numero proposto, il cliente
//      gia' visto che si ripesca, i dubbi che chiedono, i campi che bloccano,
//      modifica ed eliminazione;
//   2. la bozza: sopravvive ai ridisegni, alla matita, alla chiusura
//      dell'app; «Svuota» e il salvataggio la tolgono;
//   3. il messaggio riga per riga, la condivisione finta (annullata non
//      chiede, riuscita chiede), «Copia il testo», il mese;
//   4. il backup: esce, rientra unendo per identificativo, un file storto o
//      di un'altra app si rifiuta, le righe storte si ripuliscono;
//   5. TaxiManager non si tocca: nessuna chiave «taxi_» scritta, la scheda
//      del tassista si legge soltanto;
//   6. i DUE service worker sullo stesso sito, via HTTP: con TaxiManager gia'
//      installato l'indirizzo fatture/ apre le fatture e non TaxiManager, un
//      aggiornamento di TaxiManager non cancella la copia delle fatture, e
//      le fatture si aprono senza rete;
//   7. l'interfaccia a 320, 390 e 1280 px, chiaro e scuro (nel 6 anche
//      l'avviso «C'e' una versione nuova» con la pagina aperta, Fatture v5);
//   8. il Cloud (Fatture v4), col Firebase finto di prove/_finto: senza
//      accesso le fatture restano qui e aspettano; entrando salgono nella
//      cartella «fatture» dell'account e solo li'; quelle del Mac arrivano,
//      quelle cancellate dal Mac se ne vanno; senza campo si aspetta e la
//      copia in memoria non cancella niente; un altro account chiede;
//   9. i casi della revisione: un backup vecchio al primo accesso, il
//      segno «inviata» messo dal Mac durante una correzione, il ridisegno
//      dal Cloud, un altro account con modifiche ancora da salire.
// Chromium non e' Safari: il foglio di condivisione vero, il salvataggio del
// file di backup su iCloud e i suggerimenti dei campi vanno visti sull'iPhone.
import { fileURLToPath } from 'node:url';
import { dirname, join, extname } from 'node:path';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, statSync, createReadStream } from 'node:fs';
import { tmpdir } from 'node:os';
import http from 'node:http';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'fatture/index.html');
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
const pagina = async (opz = {}) => {
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome', acceptDownloads: true, viewport: { width: 390, height: 900 }, ...opz });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(e.message));
  p.dialoghi = []; p.risposta = true;
  p.on('dialog', d => { p.dialoghi.push(d.message()); p.risposta ? d.accept() : d.dismiss(); });
  return p;
};
// Chromium manda le scritture in localStorage al suo magazzino con un
// attimo di ritardo: ricaricando SUBITO dopo, la pagina nuova a volte
// legge quello di prima (una prova su dieci falliva cosi', anche prima del
// Cloud). Prima di ogni ricarica che segue una scrittura si aspetta un
// poco. Sull'iPhone non succede: la pagina non si ricarica da sola.
// Col giro completo la macchina e' carica e l'attimo si allunga: la
// partenza (iniziaCon) controlla anche che i dati seminati ci siano
// davvero dopo l'apertura, e se no li rimette e riapre.
const posa = (p) => p.waitForTimeout(300);
const ricarica = async (p) => { await posa(p); await p.reload(); await p.waitForSelector('#modulo'); };
const iniziaCon = async (p, chiavi = {}) => {
  const testi = Object.fromEntries(Object.entries(chiavi).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  await p.goto(APP);
  for (let giro = 0; giro < 5; giro++) {
    await p.evaluate((o) => { localStorage.clear(); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); }, testi);
    await posa(p);
    await p.goto(APP);
    const ci = await p.evaluate((o) => Object.entries(o).every(([k, v]) => localStorage.getItem(k) === v), testi);
    if (ci) break;
  }
  await p.waitForSelector('#modulo');
};
const disco = (p) => p.evaluate(() => JSON.parse(localStorage.fatture_archivio || '[]'));
const salva = async (p) => { await p.click('#modulo button[type=submit]'); await p.waitForTimeout(80); };

const scriviFoto = async (p) => {
  await p.fill('#f-data', '2026-04-21'); await p.dispatchEvent('#f-data', 'change');
  await p.fill('#f-ora', '08:30');
  await p.fill('#f-ditta', 'Synthesis SRL');
  await p.fill('#f-indirizzo', 'Via Tiburtina KM 18.300, CAP 00012, Guidonia (RM)');
  await p.fill('#f-piva', '09413051005');
  await p.fill('#f-codice', 'subm7on');
  await p.fill('#f-importo', '36,50');
  await p.selectOption('#f-pagamento', 'POS');
  await p.fill('#f-da', 'Hotel Motel Prestige, Strada del Portone 102, Grugliasco');
  await p.fill('#f-a', 'Via Sestriere 7, Candiolo (TO)');
};

const PROFILO_TAXI = { nome: 'Mario', cognome: 'Rossi', licenza: '123', piva: '01234567890', colore: 'giallo' };
const TESTO_ATTESO = [
  'Dovrei emettere una fattura',
  '',
  'Tipo di Pagamento: POS',
  '',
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
  '- A: Via Sestriere 7, Candiolo (TO)'
].join('\n');

// ------------------------------------------------------------------
await caso('1. IL MODULO DAI TASTI VERI', async () => {
  const p = await pagina();
  await iniziaCon(p);
  await p.fill('#f-importo', '36,50'); await salva(p);
  ok((await disco(p)).length === 0, 'senza ditta non si salva');
  await p.fill('#f-ditta', 'Prova'); await p.fill('#f-importo', ''); await salva(p);
  ok((await disco(p)).length === 0, 'senza totale non si salva');
  await p.fill('#f-importo', 'abc'); await salva(p);
  ok((await disco(p)).length === 0, '«abc» come totale non si salva');
  await scriviFoto(p);
  ok(await p.inputValue('#f-numero') === '01/2026', 'data nel 2026: il numero proposto e\' 01/2026', await p.inputValue('#f-numero'));
  await salva(p);
  const f = (await disco(p))[0];
  ok(f && f.ditta === 'Synthesis SRL' && f.indirizzo === 'Via Tiburtina KM 18.300, CAP 00012, Guidonia (RM)' && f.piva === '09413051005'
     && f.codice === 'SUBM7ON' && f.importo === 36.5 && f.data === '2026-04-21' && f.ora === '08:30' && f.pagamento === 'POS'
     && f.numero === '01/2026' && f.inviata === '' && f.a === 'Via Sestriere 7, Candiolo (TO)', 'sul disco la fattura della foto, campo per campo', f);
  ok(p.dialoghi.length === 0, 'dati giusti: nessuna domanda', p.dialoghi);
  ok(await p.locator(`[data-fattura="${f.id}"]`, { hasText: 'Da inviare' }).count() === 1, 'compare nell\'elenco, «Da inviare»');
  ok(await p.inputValue('#f-ditta') === '' && (await p.inputValue('#f-numero')).startsWith('0'), 'il modulo torna vuoto col numero dopo');

  // Il cliente gia' visto
  await p.click('.clienti button:has-text("Synthesis SRL")');
  ok(await p.inputValue('#f-ditta') === 'Synthesis SRL' && await p.inputValue('#f-piva') === '09413051005' && await p.inputValue('#f-codice') === 'SUBM7ON'
     && (await p.inputValue('#f-indirizzo')).startsWith('Via Tiburtina'), 'toccato il cliente: ditta, indirizzo, P.IVA e codice riempiti');
  await p.fill('#f-ditta', ''); await p.fill('#f-piva', '11111111111'); await p.fill('#f-codice', ''); await p.fill('#f-indirizzo', '');
  await p.fill('#f-ditta', 'synthesis srl'); await p.dispatchEvent('#f-ditta', 'change');
  ok(await p.inputValue('#f-piva') === '11111111111' && await p.inputValue('#f-codice') === 'SUBM7ON', 'scritto a mano: la P.IVA corretta resta, il codice vuoto si riempie');

  // I dubbi in una domanda sola; con «no» non si salva
  await p.fill('#f-data', '2026-04-22'); await p.fill('#f-importo', '20');
  await p.fill('#f-piva', '0941305'); await p.fill('#f-codice', 'ABCDE'); await p.fill('#f-numero', '1/2026');
  p.risposta = false; p.dialoghi = []; await salva(p);
  ok(p.dialoghi.length === 1 && /11 cifre/.test(p.dialoghi[0]) && /7 caratteri/.test(p.dialoghi[0]) && /già una fattura numero 1\/2026/.test(p.dialoghi[0]),
     'P.IVA corta, codice di 5 e «1/2026» doppio di «01/2026»: una domanda', p.dialoghi);
  ok((await disco(p)).length === 1, 'con «no» non si salva');
  p.risposta = false; p.dialoghi = [];
  await p.fill('#f-piva', '09413051006'); await p.fill('#f-codice', 'SUBM7ON'); await p.fill('#f-numero', '02/2026'); await salva(p);
  ok(p.dialoghi.length === 1 && /09413051006» non torna/.test(p.dialoghi[0]), 'P.IVA di 11 cifre con la cifra di controllo sbagliata: chiede', p.dialoghi);
  p.risposta = true;
  await p.fill('#f-importo', '20,004');
  await p.fill('#f-piva', '09413051005'); await p.fill('#f-codice', 'SUBM7ON'); await p.fill('#f-numero', '02/2026');
  p.dialoghi = []; await salva(p);
  ok(p.dialoghi.length === 0 && (await disco(p)).length === 2, 'corretta, la seconda si salva senza domande', p.dialoghi);
  ok((await disco(p)).find(x => x.numero === '02/2026').importo === 20, '«20,004» si salva ai centesimi: 20');

  // Modifica e numero che non si inventa
  const id2 = (await disco(p)).find(x => x.numero === '02/2026').id;
  await p.click(`[data-fattura="${id2}"] .matita`);
  ok(await p.inputValue('#f-importo') === '20' && await p.locator('#modulo.in-modifica').count() === 1, 'la matita riapre la fattura');
  await p.fill('#f-numero', ''); await p.fill('#f-data', '2027-01-03'); await p.dispatchEvent('#f-data', 'change');
  ok(await p.inputValue('#f-numero') === '', 'in modifica, cambiata la data, il numero vuoto resta vuoto');
  await p.fill('#f-numero', '02/2026'); await p.fill('#f-data', '2026-04-22'); await p.fill('#f-importo', '22,40'); await salva(p);
  const d2 = (await disco(p)).find(x => x.id === id2);
  ok(d2.importo === 22.4 && (await disco(p)).length === 2, 'modificata: stesso id, 22,40 €', d2);
  // Eliminazione
  p.risposta = false;
  await p.click(`[data-fattura="${id2}"] .matita`); await p.click('[data-azione="elimina"]'); await p.waitForTimeout(80);
  ok((await disco(p)).length === 2, 'eliminare con «no»: resta');
  p.risposta = true; await p.click('[data-azione="elimina"]'); await p.waitForTimeout(80);
  ok((await disco(p)).length === 1, 'con «si\'» se ne va');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('2. LA BOZZA', async () => {
  const p = await pagina();
  await iniziaCon(p, { fatture_archivio: [{ id: '1', data: '2026-03-02', numero: '01/2026', ditta: 'Altra', importo: 10, inviata: '' }] });
  ok(await p.locator('[data-azione="svuota"]').isHidden(), 'modulo vuoto: «Svuota» non si vede');
  await p.fill('#f-ditta', 'Bozza SRL');
  ok(await p.locator('[data-azione="svuota"]').isVisible(), 'appena si scrive, «Svuota» compare');
  await p.fill('#f-piva', '09413051005'); await p.fill('#f-importo', '36,50'); await p.selectOption('#f-pagamento', 'Contanti');
  await p.selectOption('#scelta', '2026-03'); await p.waitForTimeout(80);
  ok(await p.inputValue('#f-ditta') === 'Bozza SRL' && await p.inputValue('#f-importo') === '36,50' && await p.inputValue('#f-pagamento') === 'Contanti',
     'cambiato «Quali fatture»: il modulo scritto resta');
  await p.click('[data-fattura="1"] .matita'); await p.click('[data-azione="annulla"]');
  ok(await p.inputValue('#f-ditta') === 'Bozza SRL', 'aperta un\'altra fattura e annullato: torna la bozza');
  // Le correzioni a una fattura aperta non si perdono al ridisegno
  await p.click('[data-fattura="1"] .matita'); await p.fill('#f-ditta', 'Altra corretta'); await p.fill('#f-importo', '11');
  await p.selectOption('#scelta', 'da-inviare'); await p.waitForTimeout(80);
  ok(await p.inputValue('#f-ditta') === 'Altra corretta' && await p.inputValue('#f-importo') === '11' && await p.locator('#modulo.in-modifica').count() === 1,
     'in modifica, cambiato «Quali fatture»: le correzioni restano');
  await p.evaluate(() => { document.querySelector('details').open = true; }); await p.click('[data-azione="profilo"]'); await p.waitForTimeout(80);
  ok(await p.inputValue('#f-ditta') === 'Altra corretta', 'e restano anche dopo «Salva i tuoi dati»');
  await p.click('[data-azione="annulla"]');
  ok(await p.inputValue('#f-ditta') === 'Bozza SRL' && (await disco(p))[0].ditta === 'Altra', 'Annulla: la fattura resta com\'era, torna la bozza nuova');
  await ricarica(p);
  ok(await p.inputValue('#f-ditta') === 'Bozza SRL' && await p.inputValue('#f-piva') === '09413051005', 'chiusa e riaperta l\'app: la bozza c\'e\' ancora');
  await p.click('[data-azione="svuota"]');
  ok(await p.inputValue('#f-ditta') === '' && await p.evaluate(() => localStorage.fatture_bozza === undefined), '«Svuota» la toglie');
  await p.fill('#f-ditta', 'Da salvare'); await p.fill('#f-importo', '5'); await salva(p);
  ok(await p.evaluate(() => localStorage.fatture_bozza === undefined), 'salvata la fattura, la bozza se ne va');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('3. IL MESSAGGIO PER LA SEGRETARIA', async () => {
  const p = await pagina();
  await iniziaCon(p, { taxi_profilo: PROFILO_TAXI });
  await scriviFoto(p); await salva(p);
  ok(await p.inputValue('#testo-messaggio') === TESTO_ATTESO, 'il testo e\' quello del suo modello, riga per riga: niente intestazione, niente numero', await p.inputValue('#testo-messaggio'));
  await p.evaluate(() => {
    window.__condivisi = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => {
      if (window.__annulla) { const e = new Error('no'); e.name = 'AbortError'; throw e; }
      window.__condivisi.push(d);
    } });
  });
  await p.evaluate(() => { window.__annulla = true; }); p.dialoghi = [];
  await p.click('[data-azione="invia"]'); await p.waitForTimeout(80);
  ok(p.dialoghi.length === 0 && (await disco(p))[0].inviata === '', 'condivisione chiusa senza scegliere: nessuna domanda, resta da inviare');
  await p.evaluate(() => { window.__annulla = false; });
  p.risposta = false; await p.click('[data-azione="invia"]'); await p.waitForTimeout(80);
  ok((await p.evaluate(() => window.__condivisi))[0]?.text === TESTO_ATTESO, 'alla condivisione arriva esattamente quel testo');
  ok(p.dialoghi.length === 1 && /Segno questa fattura come inviata/.test(p.dialoghi[0]) && (await disco(p))[0].inviata === '', 'poi chiede; con «no» resta da inviare', p.dialoghi);
  p.risposta = true; await p.click('[data-azione="invia"]'); await p.waitForTimeout(80);
  ok(/^\d{4}-\d{2}-\d{2}$/.test((await disco(p))[0].inviata), 'con «si\'» segnata inviata con la data');
  ok(await p.locator('#testo-messaggio').count() === 0 && await p.locator('text=Nessuna fattura da inviare').count() === 1, 'fra quelle da inviare non resta niente');
  await p.selectOption('#scelta', '2026-04'); await p.waitForTimeout(80);
  ok(await p.inputValue('#testo-messaggio') === TESTO_ATTESO, 'scelto aprile 2026: il messaggio torna, uguale');
  await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copiato = t; } } }); });
  p.dialoghi = []; await p.click('[data-azione="copia"]'); await p.waitForTimeout(80);
  ok(await p.evaluate(() => window.__copiato) === await p.inputValue('#testo-messaggio') && p.dialoghi.length === 0, 'copia il testo mostrato; gia\' inviata: nessuna domanda');
  // La scheda propria vince su quella di TaxiManager
  await p.evaluate(() => { document.querySelector('details').open = true; });
  await p.fill('#p-nome', 'Giuseppe Verdi'); await p.click('[data-azione="profilo"]'); await p.waitForTimeout(80);
  ok(await p.inputValue('#testo-messaggio') === TESTO_ATTESO, 'i dati del tassista non entrano nel messaggio');
  ok(JSON.parse(await p.evaluate(() => localStorage.fatture_profilo)).nome === 'Giuseppe Verdi', 'ma restano salvati, per il backup');
  // L'esempio mandato da lui, carattere per carattere, e due fatture insieme
  const IL_MARGINE = { id: '1765270000000001', data: '2026-12-09', ora: '10:00', numero: '', ditta: 'IL MARGINE S.C.S.', indirizzo: 'Via Eritrea 20', piva: '02430520011', codice: 'SUBM7ON', importo: 13, da: 'Via Giovanni Battista e Carlo Felice Biscarra 12', a: 'corso giordano Bruno 195 Torino', pagamento: 'POS', nota: '', inviata: '', creato: '' };
  const ESEMPIO = 'Dovrei emettere una fattura\n\nTipo di Pagamento: POS\n\nDATI CLIENTE\nDitta: IL MARGINE S.C.S.\nIndirizzo: Via Eritrea 20\nP.IVA: 02430520011\nCodice Unico: SUBM7ON\n\nDATI CORSA\nData: 09/12/26 - 10:00\nTotale Corsa: 13,00€\nPercorso:\n- Da: Via Giovanni Battista e Carlo Felice Biscarra 12\n- A: corso giordano Bruno 195 Torino';
  await p.evaluate((f) => { const a = JSON.parse(localStorage.fatture_archivio); a.unshift(f); localStorage.fatture_archivio = JSON.stringify(a); }, IL_MARGINE);
  await ricarica(p);
  await p.selectOption('#scelta', 'da-inviare'); await p.waitForTimeout(80);
  ok(await p.inputValue('#testo-messaggio') === ESEMPIO, 'il suo esempio esce identico', await p.inputValue('#testo-messaggio'));
  await p.selectOption('#scelta', '2026'); await p.waitForTimeout(80);
  const due = await p.inputValue('#testo-messaggio');
  ok(due.startsWith('Dovrei emettere 2 fatture\n\n————————————\n\nTipo di Pagamento: POS\n\nDATI CLIENTE\nDitta: Synthesis SRL') && due.endsWith(ESEMPIO.split('\n').slice(1).join('\n')) && (due.match(/Tipo di Pagamento/g) || []).length === 2, 'due fatture: «Dovrei emettere 2 fatture», un blocco ciascuna dalla piu\' vecchia, ognuna col suo pagamento', due);
  // Senza pagamento la riga sparisce con la sua riga vuota; la nota chiude il blocco
  await p.evaluate(() => { const a = JSON.parse(localStorage.fatture_archivio); a[0].pagamento = ''; a[1].nota = 'Fattura intestata al reparto'; localStorage.fatture_archivio = JSON.stringify(a); });
  await ricarica(p);
  await p.selectOption('#scelta', '2026'); await p.waitForTimeout(80);
  const varie = await p.inputValue('#testo-messaggio');
  ok((varie.match(/Tipo di Pagamento/g) || []).length === 1 && !/\n\n\n/.test(varie) && varie.endsWith(ESEMPIO.split('\n').slice(3).join('\n')) && varie.includes('- A: Via Sestriere 7, Candiolo (TO)\nNote: Fattura intestata al reparto\n\n————————————\n\nDATI CLIENTE'), 'senza pagamento niente riga ne\' vuoto doppio; la nota chiude il suo blocco', varie);
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('4. IL BACKUP', async () => {
  const p = await pagina();
  const F1 = { id: '1745210000000001', data: '2026-04-21', ora: '08:30', numero: '01/2026', ditta: 'Synthesis SRL', indirizzo: 'Via Tiburtina', piva: '09413051005', codice: 'SUBM7ON', importo: 36.5, da: 'Grugliasco', a: 'Candiolo', pagamento: 'POS', nota: '', inviata: '', creato: '' };
  await iniziaCon(p, { fatture_archivio: [F1] });
  ok(await p.locator('.avviso', { hasText: 'Non hai ancora fatto un backup' }).count() === 1, 'con fatture e nessun backup, l\'avviso c\'e\'', await p.evaluate(() => [location.href, Object.keys(localStorage).join(','), document.querySelectorAll('.voce').length, (document.querySelector('.avviso') || {}).textContent, document.readyState]));
  await p.evaluate(() => { navigator.canShare = undefined; });
  const [scarico] = await Promise.all([p.waitForEvent('download'), p.click('[data-azione="backup"]')]);
  const cartella = mkdtempSync(join(tmpdir(), 'fatt-'));
  const file = join(cartella, scarico.suggestedFilename());
  await scarico.saveAs(file);
  const pacco = JSON.parse(readFileSync(file, 'utf8'));
  ok(/^fatture-taxi_\d{4}-\d{2}-\d{2}\.json$/.test(scarico.suggestedFilename()) && pacco.app === 'fatture-taxi' && pacco.fatture.length === 1 && pacco.fatture[0].ditta === 'Synthesis SRL',
     'il backup esce in un file col giorno nel nome, con le fatture', scarico.suggestedFilename());
  await p.waitForTimeout(600);
  ok(p.dialoghi.some(d => /Hai salvato il file «fatture-taxi_/.test(d)), 'dopo lo scarico chiede se il file e\' salvato davvero', p.dialoghi);
  ok(await p.locator('.avviso').count() === 0, 'detto di si\', l\'avviso se ne va');
  // Detto di no: il backup non si segna
  await p.evaluate(() => { localStorage.removeItem('fatture_ultimo_backup'); }); await ricarica(p);
  await p.evaluate(() => { navigator.canShare = undefined; });
  p.risposta = false;
  await Promise.all([p.waitForEvent('download'), p.click('[data-azione="backup"]')]); await p.waitForTimeout(600);
  ok(await p.evaluate(() => localStorage.fatture_ultimo_backup === undefined) && await p.locator('.avviso').count() === 1, 'detto di no: il backup non si segna e l\'avviso resta');
  p.risposta = true;
  // Rientra: svuotato e rimesso
  await p.evaluate(() => { localStorage.fatture_archivio = '[]'; }); await ricarica(p);
  p.dialoghi = [];
  await p.setInputFiles('#scegli-backup', file); await p.waitForTimeout(200);
  ok(p.dialoghi.length === 1 && /1 fatture: 1 nuove/.test(p.dialoghi[0]), 'prima chiede, dicendo quante entrano', p.dialoghi);
  ok((await disco(p)).length === 1 && (await disco(p))[0].ditta === 'Synthesis SRL', 'e rientra');
  // Segnata inviata dopo il backup: rimettere il backup vecchio non la fa tornare «da inviare»
  await p.evaluate(() => { const a = JSON.parse(localStorage.fatture_archivio); a[0].inviata = '2026-04-25'; localStorage.fatture_archivio = JSON.stringify(a); });
  await ricarica(p);
  p.dialoghi = []; await p.setInputFiles('#scegli-backup', file); await p.waitForTimeout(200);
  ok((await disco(p))[0].inviata === '2026-04-25' && /già inviata resta inviata/.test(p.dialoghi[0] || ''), 'un backup di prima dell\'invio non toglie il segno «inviata» (niente fatture doppie)', await disco(p));
  // Righe storte e un'altra fattura in piu'
  const storto = { app: 'fatture-taxi', versione: 1, fatture: [
    { id: '2', data: '2026-05-02', ditta: '  Ditta\ncon a capo  ', importo: '12,50', ora: '25:99', inviata: 'ieri', piva: 9413051005, nota: { x: 1 } },
    { id: '3', data: '2026-05-03', ditta: '', importo: 5 },
    { id: '4', data: 'ieri', ditta: 'X', importo: 5 },
    { id: "5');alert(1);('", data: '2026-05-04', ditta: 'Y', importo: 5 },
    { id: '6', data: '2026-05-05', ditta: 'Z'.repeat(500), importo: 'abc' }
  ] };
  writeFileSync(join(cartella, 'storto.json'), JSON.stringify(storto));
  p.dialoghi = []; await p.setInputFiles('#scegli-backup', join(cartella, 'storto.json')); await p.waitForTimeout(200);
  ok(/3 righe del file sono incomplete/.test(p.dialoghi[0] || ''), 'la domanda dice quante righe restano fuori', p.dialoghi);
  const ids = (await disco(p)).map(x => x.id).sort();
  ok(JSON.stringify(ids) === '["1745210000000001","2","6"]', 'entrano le buone, quelle di prima restano', ids);
  const d2 = (await disco(p)).find(x => x.id === '2');
  ok(d2.ditta === 'Ditta con a capo' && d2.importo === 12.5 && d2.ora === '' && d2.inviata === '' && d2.piva === '9413051005' && d2.nota === '', 'una riga storta si ripulisce', d2);
  ok((await disco(p)).find(x => x.id === '6').ditta.length === 200, 'una ditta lunghissima si taglia a 200');
  // File che non sono backup delle fatture
  for (const [nome, testo] of [['rotto.json', '{non e json'], ['taxi.json', JSON.stringify({ versione: 3, records: [], shifts: [] })]]) {
    writeFileSync(join(cartella, nome), testo);
    const prima = await p.evaluate(() => localStorage.fatture_archivio);
    p.dialoghi = []; await p.setInputFiles('#scegli-backup', join(cartella, nome)); await p.waitForTimeout(200);
    ok(p.dialoghi.length === 0 && await p.evaluate(() => localStorage.fatture_archivio) === prima
       && /non è un backup delle fatture/.test(await p.textContent('#messaggio-toast')), `${nome}: rifiutato senza toccare niente`);
  }
  ok(await p.evaluate(() => !/undefined|NaN|\[object/.test(document.body.innerText)), 'a video niente «undefined», «NaN», «[object»');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('5. TAXIMANAGER NON SI TOCCA', async () => {
  const p = await pagina();
  const TAXI = { taxi_profilo: PROFILO_TAXI, taxi_records: [{ id: 'e1', data: '2026-04-21', tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 36.5 }], taxi_tab: 'giornata' };
  await iniziaCon(p, TAXI);
  const prima = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => !k.startsWith('fatture_')).map(k => [k, localStorage[k]])));
  await scriviFoto(p); await salva(p);
  await p.evaluate(() => { document.querySelector('details').open = true; }); await p.click('[data-azione="profilo"]'); await p.waitForTimeout(80);
  const dopo = await p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => !k.startsWith('fatture_')).map(k => [k, localStorage[k]])));
  ok(JSON.stringify(prima) === JSON.stringify(dopo), 'le chiavi di TaxiManager sono identiche, byte per byte, e non ne nascono di nuove');
  ok(await p.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('fatture_') && !k.startsWith('taxi_')).length) === 0, 'tutto quello che scrive comincia con «fatture_»');
  const html = readFileSync(join(RADICE, 'fatture/index.html'), 'utf8');
  const codice = html.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/.*$/gm, '');
  ok((codice.match(/collection\(|doc\(db/g) || []).length === 2 && /'users', uid, 'fatture'\)/.test(codice) && /'users', uid, 'fatture', m\.id\)/.test(codice), 'sul Cloud l\'app conosce una cartella sola: «fatture» dell\'account');
  ok(!/taxi_records|taxi_shifts|taxi_foto|'users', uid, '(?!fatture')|deleteDoc|getDocs/.test(codice), 'e non nomina le cartelle di TaxiManager');
  await p.context().close();
});

// ------------------------------------------------------------------
await caso('6. I DUE SERVICE WORKER SULLO STESSO SITO (HTTP)', async () => {
  let spento = false;
  const tipi = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon' };
  // Una copia di sw.js di TaxiManager con un numero diverso: l'«aggiornamento»
  let swTaxi = readFileSync(join(RADICE, 'sw.js'), 'utf8');
  let swFatture = readFileSync(join(RADICE, 'fatture/sw.js'), 'utf8');
  const server = http.createServer((req, res) => {
    if (spento) { res.socket.destroy(); return; }
    let rel = decodeURIComponent(req.url.split('?')[0]);
    if (rel.endsWith('/')) rel += 'index.html';
    if (rel === '/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' }); res.end(swTaxi); return; }
    if (rel === '/fatture/sw.js') { res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' }); res.end(swFatture); return; }
    const file = join(RADICE, rel);
    if (!file.startsWith(RADICE) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end('no'); return; }
    res.writeHead(200, { 'Content-Type': tipi[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/`;
  const ctx = await b.newContext({ locale: 'it-IT' });
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(e.message)); p.on('dialog', d => d.accept());
  try {
    // TaxiManager installato per primo, e al comando
    await p.goto(BASE);
    await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await p.reload(); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'TaxiManager installato e al comando');
    // L'indirizzo delle fatture: si apre l'app delle fatture, non TaxiManager
    await p.goto(BASE + 'fatture/'); await p.waitForTimeout(800);
    ok(await p.title() === 'Fatture Taxi', 'con TaxiManager gia\' installato, fatture/ apre le fatture', await p.title());
    await p.waitForFunction(() => caches.keys().then(k => k.some(x => x.startsWith('fatture-'))), null, { timeout: 15000 }).catch(() => {});
    await p.waitForFunction(() => navigator.serviceWorker.controller && /\/fatture\/sw\.js$/.test(navigator.serviceWorker.controller.scriptURL), null, { timeout: 15000 }).catch(() => {});
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => /\/fatture\/sw\.js$/.test((navigator.serviceWorker.controller || {}).scriptURL || '')) && await p.locator('#aggiornamento').isHidden(),
       'prima apertura con TaxiManager gia\' al comando: le fatture prendono il comando, e nessun avviso falso di versione nuova');
    const regs = await p.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.map(x => new URL(x.scope).pathname).sort()));
    ok(JSON.stringify(regs) === '["/","/fatture/"]', 'due service worker, ognuno sulla sua cartella', regs);
    // L'iPhone, toccando «Aggiungi alla schermata Home», apre l'icona:
    // deve ricevere l'icona, non la pagina
    await p.goto(BASE + 'fatture/'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!navigator.serviceWorker.controller), 'la pagina delle fatture e\' servita dal suo service worker');
    const icona = await p.goto(BASE + 'fatture/icona-180.png');
    ok((icona.headers()['content-type'] || '').startsWith('image/png'), 'navigando verso l\'icona arriva una PNG, non la pagina', icona.headers()['content-type']);
    const man = await p.goto(BASE + 'fatture/manifest.webmanifest');
    ok(/Fatture Taxi/.test(await man.text()), 'e verso il manifesto arriva il manifesto');
    // La versione nuova delle fatture, con la pagina aperta (il Mac): avviso e «Aggiorna»
    await p.goto(BASE + 'fatture/'); await p.waitForTimeout(500);
    ok(await p.locator('#aggiornamento').isHidden(), 'pagina servita dalla sua copia: nessun avviso di versione nuova');
    swFatture = swFatture.replace(/const VERSIONE = 'fatture-v\d+'/, "const VERSIONE = 'fatture-v999'");
    await p.evaluate(() => navigator.serviceWorker.getRegistration('./').then(r => r.update()));
    await p.waitForSelector('#aggiornamento:not([hidden])', { timeout: 15000 }).catch(() => {});
    ok(await p.locator('#aggiornamento').isVisible() && /versione nuova/.test(await p.textContent('#aggiornamento')), 'esce una versione nuova con la pagina aperta: compare l\'avviso «C\'è una versione nuova»');
    await p.evaluate(() => { stato.bozzaModifica = { id: 'x' }; window.__restata = 1; });
    p.removeAllListeners('dialog'); p.on('dialog', d => d.dismiss());
    await p.click('[data-azione="aggiorna"]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => window.__restata === 1), 'con correzioni non salvate «Aggiorna» chiede, e con «no» non ricarica');
    p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
    await Promise.all([p.waitForNavigation({ timeout: 15000 }).catch(() => {}), p.click('[data-azione="aggiorna"]')]); await p.waitForTimeout(500);
    ok(await p.locator('#aggiornamento').isHidden() && await p.evaluate(() => caches.keys().then(k => k.includes('fatture-v999') && !k.some(x => /^fatture-v(?!999)/.test(x)))), '«Aggiorna» ricarica: avviso sparito, la copia vecchia se ne e\' andata');
    // Esce un TaxiManager nuovo: si installa e prende il comando
    swTaxi = swTaxi.replace(/const VERSIONE = 'taximanager-v\d+'/, "const VERSIONE = 'taximanager-v999'");
    await p.goto(BASE);
    await p.evaluate(async () => {
      const r = await navigator.serviceWorker.getRegistration('./');
      await r.update();
      const w = r.installing || r.waiting;
      if (w) { await new Promise(ok => { const g = () => w.state === 'installed' || w.state === 'activated' ? ok() : w.addEventListener('statechange', g, { once: true }); g(); }); w.postMessage({ tipo: 'AGGIORNA_SUBITO' }); }
    });
    await p.waitForFunction(() => caches.keys().then(k => k.includes('taximanager-v999') && !k.some(x => /^taximanager-v(?!999)/.test(x))), null, { timeout: 15000 }).catch(() => {});
    const chiavi = await p.evaluate(() => caches.keys());
    ok(chiavi.includes('taximanager-v999') && chiavi.some(k => k.startsWith('fatture-')), 'aggiornato TaxiManager: la sua copia vecchia se ne va, quella delle fatture resta', chiavi);
    // Senza rete: le fatture si aprono lo stesso
    spento = true;
    await p.goto(BASE + 'fatture/').catch(() => {}); await p.waitForTimeout(500);
    ok(await p.title() === 'Fatture Taxi' && await p.locator('#modulo').count() === 1, 'senza rete le fatture si aprono dalla copia salvata');
    await p.goto(BASE).catch(() => {}); await p.waitForTimeout(500);
    ok(/TaxiManager/.test(await p.title()), 'e anche TaxiManager, dalla sua', await p.title());
    // «Butto via la copia salvata» di TaxiManager: tocca solo la sua
    spento = false;
    await p.goto(BASE); await p.waitForFunction(() => typeof window.rifaiCopiaSalvata === 'function', null, { timeout: 15000 });
    await p.evaluate(() => rifaiCopiaSalvata()); await p.waitForTimeout(1500);
    const dopoRifai = await p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).map(x => new URL(x.scope).pathname), chiavi: await caches.keys() }));
    ok(dopoRifai.regs.includes('/fatture/') && dopoRifai.chiavi.some(k => k.startsWith('fatture-')), '«Butto via la copia salvata» di TaxiManager lascia service worker e copia delle fatture', dopoRifai);
    // Senza rete TaxiManager prova ad aggiornarsi e il browser se ne lamenta:
    // e' di TaxiManager, succede anche senza le fatture, e non e' un errore loro.
    const errori = p.errori.filter(e => !/Failed to update a ServiceWorker for scope \('http:\/\/127\.0\.0\.1:\d+\/'\)/.test(e));
    ok(errori.length === 0, 'nessun errore JS delle fatture', errori);
  } finally { await ctx.close(); server.close(); }
});

// ------------------------------------------------------------------
await caso('7. L\'INTERFACCIA: 320, 390 E 1280 PX, CHIARO E SCURO', async () => {
  const CATTIVA = '<img src=x onerror="window.__bucato=1">Ditta "X" & figli';
  const lunga = 'Via ' + 'Lunghissima '.repeat(15);
  const tante = [];
  for (let i = 0; i < 6; i++) tante.push({ id: String(1745000000000000 + i), data: `2026-0${(i % 3) + 1}-1${i}`, ora: '10:00', numero: `0${i + 1}/2026`,
    ditta: i === 0 ? CATTIVA : 'Cliente ' + i + ' ' + 'S'.repeat(60), indirizzo: lunga, piva: '09413051005', codice: 'SUBM7ON',
    importo: 1234.56 * (i + 1), da: lunga, a: lunga, pagamento: 'POS', nota: 'n', inviata: i % 2 ? '2026-04-01' : '', creato: '' });
  for (const largo of [320, 390, 1280]) {
    for (const tema of ['light', 'dark']) {
      const p = await pagina({ viewport: { width: largo, height: 900 }, colorScheme: tema });
      await iniziaCon(p, { fatture_archivio: tante });
      await p.evaluate(() => { document.querySelector('details').open = true; });
      const m = await p.evaluate(() => {
        const piccoli = [...document.querySelectorAll('input:not([type=checkbox]):not([type=file]), select, textarea')]
          .filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id);
        const fuori = [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); })
          .map(e => e.tagName + '.' + e.className).slice(0, 5);
        const tasti = [...document.querySelectorAll('main button')].map(e => e.getBoundingClientRect().height).filter(Boolean);
        const sfondo = getComputedStyle(document.body).backgroundColor;
        return { sbordo: document.documentElement.scrollWidth - innerWidth, piccoli, fuori, minTasto: Math.min(...tasti), sfondo };
      });
      const nome = `${largo} px ${tema === 'light' ? 'chiaro' : 'scuro'}`;
      ok(m.sbordo <= 0 && !m.fuori.length, `${nome}: niente sborda`, m);
      ok(!m.piccoli.length, `${nome}: i campi sono a 16 px`, m.piccoli);
      ok(m.minTasto >= 40, `${nome}: tasti abbastanza alti`, m.minTasto);
      ok(tema === 'light' ? m.sfondo === 'rgb(246, 245, 241)' : m.sfondo === 'rgb(11, 15, 23)', `${nome}: il fondo segue il tema`, m.sfondo);
      if (largo === 390 && tema === 'light') {
        ok(await p.evaluate(() => !window.__bucato && !document.querySelector('main img')), 'il codice scritto nella ditta resta testo');
        ok((await p.inputValue('#testo-messaggio')).includes('Ditta: ' + CATTIVA), 'e nel messaggio si legge com\'e\' stato scritto');
        await p.locator('.clienti button', { hasText: 'Ditta "X"' }).click();
        ok(await p.inputValue('#f-ditta') === CATTIVA, 'il tasto del cliente lo rimette esatto nel campo');
      }
      ok(p.errori.length === 0, `${nome}: nessun errore JS`, p.errori);
      await p.context().close();
    }
  }
});

// ------------------------------------------------------------------
const FINTO = join(RADICE, 'prove', '_finto');
const CARTELLA = 'artifacts/taximanager-2026/users/u1/fatture/';
const paginaCloud = async () => {
  const p = await pagina();
  for (const [n, f] of [['firebase-app.js', 'app.js'], ['firebase-auth.js', 'auth.js'], ['firebase-firestore.js', 'firestore.js']])
    await p.context().route('**/firebasejs/11.6.1/' + n, r => r.fulfill({ contentType: 'application/javascript', body: readFileSync(join(FINTO, f), 'utf8') }));
  return p;
};
const pronta = (p) => p.waitForFunction(() => window.cloudFatture && window.cloudFatture.modulo && window.__authFatto === true, null, { timeout: 15000 }).then(() => p.waitForTimeout(250));
const nuvola = (p) => p.evaluate(() => JSON.parse(localStorage.__cloud || '{}'));
const inAttesa = (p) => p.evaluate(() => Object.keys((JSON.parse(localStorage.fatture_cloud || '{}').attesa) || {}).length);
const scheda = (p) => p.locator('#titolo-cloud').locator('..').innerText();
const riapri = async (p) => { await ricarica(p); await pronta(p); };

await caso('8. IL CLOUD (FIREBASE FINTO)', async () => {
  const p = await paginaCloud();
  await iniziaCon(p, { __uid: '', taxi_profilo: PROFILO_TAXI });
  await pronta(p);
  ok(/Entra con Google/.test(await scheda(p)), 'senza accesso: la scheda Cloud propone «Entra con Google»', await scheda(p));
  await scriviFoto(p); await salva(p);
  const id = (await disco(p))[0].id;
  ok(Object.keys(await nuvola(p)).length === 0, 'senza accesso sul Cloud non va niente');

  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(300);
  const lassu = (await nuvola(p))[CARTELLA + id];
  ok(lassu && lassu.ditta === 'Synthesis SRL' && lassu.importo === 36.5 && lassu.numero === '01/2026', 'entrando, la fattura sale intera in artifacts/…/users/u1/fatture/<id>', await nuvola(p));
  ok(await inAttesa(p) === 0 && /Collegata come u1@esempio\.it/.test(await scheda(p)) && /Tutte le fatture sono anche sul Cloud/.test(await scheda(p)), 'niente in attesa, e la scheda lo dice', await scheda(p));
  ok(!(await p.locator('.avviso').allInnerTexts()).some(t => /solo su questo telefono/.test(t)), 'col Cloud non si avvisa piu\' «stanno solo su questo telefono»');

  // Il Mac aggiunge una fattura: alla riapertura c'e'
  const MAC = { id: '1765270000000001', data: '2026-12-09', ora: '10:00', numero: '02/2026', ditta: 'IL MARGINE S.C.S.', indirizzo: 'Via Eritrea 20', piva: '02430520011', codice: 'SUBM7ON', importo: 13, da: 'Via Biscarra 12', a: 'corso Giordano Bruno 195', pagamento: 'POS', nota: '', inviata: '', creato: '' };
  await p.evaluate(([k, v]) => { const o = JSON.parse(localStorage.__cloud); o[k] = v; localStorage.__cloud = JSON.stringify(o); }, [CARTELLA + MAC.id, MAC]);
  await riapri(p);
  ok((await disco(p)).some(f => f.id === MAC.id && f.ditta === 'IL MARGINE S.C.S.'), 'quella scritta dal Mac arriva sul telefono');
  ok(await inAttesa(p) === 0 && Object.keys(await nuvola(p)).length === 2, 'e non rimbalza: lassu\' sempre due');

  // Il Mac la cancella: se ne va anche qui
  await p.evaluate((k) => { const o = JSON.parse(localStorage.__cloud); delete o[k]; localStorage.__cloud = JSON.stringify(o); }, CARTELLA + MAC.id);
  await riapri(p);
  ok(!(await disco(p)).some(f => f.id === MAC.id) && (await disco(p)).length === 1, 'cancellata dal Mac, sparisce anche dal telefono; l\'altra resta');

  // Senza campo: si corregge, aspetta, poi parte
  await p.evaluate(() => { window.__offline = true; });
  await p.evaluate((i) => apriModifica(i), id);
  await p.fill('#f-importo', '40,00'); await salva(p);
  ok((await nuvola(p))[CARTELLA + id].importo === 36.5 && await inAttesa(p) === 1, 'senza campo la correzione resta sul telefono, in attesa');
  ok(/Una fattura aspetta di salire/.test(await scheda(p)), 'e la scheda lo dice', await scheda(p));
  await p.evaluate(() => window.__tornaRete()); await p.waitForTimeout(300);
  ok((await nuvola(p))[CARTELLA + id].importo === 40 && await inAttesa(p) === 0, 'torna il campo: la correzione sale da sola');

  // Riaperta senza campo: l'elenco vuoto della copia in memoria non cancella
  await p.evaluate(() => { localStorage.__offline = '1'; });
  await riapri(p);
  ok((await disco(p)).length === 1, 'riaperta senza campo, la fattura resta (l\'elenco vuoto «dalla memoria» non conta)', await p.evaluate(() => [localStorage.fatture_archivio, localStorage.fatture_cloud, localStorage.__cloud, localStorage.__offline]));
  await p.evaluate(() => window.__tornaRete()); await p.waitForTimeout(300);
  ok((await disco(p)).length === 1 && Object.keys(await nuvola(p)).length === 1, 'tornata la rete, tutto come prima');

  // Chiusa a meta': la correzione scritta senza campo riparte alla riapertura
  await p.evaluate(() => { window.__offline = true; });
  await p.evaluate((i) => apriModifica(i), id);
  await p.fill('#f-importo', '41,00'); await salva(p);
  await riapri(p);
  ok((await nuvola(p))[CARTELLA + id].importo === 41 && await inAttesa(p) === 0, 'app chiusa senza campo: alla riapertura la correzione parte');

  // Eliminata qui: se ne va anche lassu'
  await p.evaluate((i) => elimina(i), id); await p.waitForTimeout(200);
  ok(!(CARTELLA + id in await nuvola(p)) && await inAttesa(p) === 0, 'eliminata sul telefono, eliminata anche sul Cloud');
  ok((await p.evaluate(() => window.__scritture)).every(([, k]) => k.startsWith(CARTELLA)), 'ogni scrittura va nella cartella «fatture» di u1, e basta', await p.evaluate(() => window.__scritture));

  // Un altro account: si chiede
  await scriviFoto(p); await salva(p);
  await p.waitForTimeout(200);
  await p.click('[data-azione="esci-cloud"]'); await p.waitForTimeout(150);
  ok(/Entra con Google/.test(await scheda(p)), 'uscito: la scheda torna a «Entra con Google»');
  await p.evaluate(() => { localStorage.__prossimo = 'u2'; });
  p.dialoghi = []; p.risposta = false;
  const uscitePrimaU2 = await p.evaluate(() => window.__uscite || 0);
  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(300);
  ok(p.dialoghi.length === 1 && /dell'account di prima/.test(p.dialoghi[0]), 'entrando con un altro account si chiede', p.dialoghi);
  ok(!Object.keys(await nuvola(p)).some(k => k.includes('/users/u2/')) && await p.evaluate(() => window.__uscite || 0) > uscitePrimaU2, 'con «Annulla» si esce, e in u2 non va niente');
  p.risposta = true; p.dialoghi = [];
  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(300);
  ok(Object.keys(await nuvola(p)).some(k => k.startsWith('artifacts/taximanager-2026/users/u2/fatture/')), 'con OK le fatture del telefono salgono anche in u2');
  ok(await p.evaluate(() => Object.keys(localStorage).filter(k => !k.startsWith('fatture_') && !k.startsWith('taxi_') && !k.startsWith('__')).length) === 0, 'sul telefono solo chiavi «fatture_» (piu\' quelle del finto)');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

await caso('9. IL CLOUD: I CASI DELLA REVISIONE', async () => {
  const VECCHIA = { id: '1745210000000001', data: '2026-04-21', ora: '08:30', numero: '01/2026', ditta: 'Synthesis SRL', indirizzo: 'Via Tiburtina', piva: '09413051005', codice: 'SUBM7ON', importo: 36.5, da: 'Grugliasco', a: 'Candiolo', pagamento: 'POS', nota: '', inviata: '2026-04-25', creato: '' };
  const NUOVA = Object.assign({}, VECCHIA, { importo: 50, indirizzo: 'Via Tiburtina KM 18.300', inviata: '' });
  // Telefono nuovo, backup vecchio rimesso, poi il primo accesso
  const p = await paginaCloud();
  await iniziaCon(p, { __uid: '', fatture_archivio: [VECCHIA], __cloud: { [CARTELLA + VECCHIA.id]: NUOVA } });
  await pronta(p);
  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(400);
  const qui = (await disco(p))[0], lassu = (await nuvola(p))[CARTELLA + VECCHIA.id];
  ok(qui.importo === 50 && qui.indirizzo === 'Via Tiburtina KM 18.300' && lassu.importo === 50, 'primo accesso con un backup vecchio: vince la versione del Cloud, lassu\' non si riscrive il vecchio', [qui, lassu]);
  ok(qui.inviata === '2026-04-25' && lassu.inviata === '2026-04-25', 'ma il segno «inviata» resta, e sale (niente fattura mandata due volte)', [qui.inviata, lassu.inviata]);

  // Il Mac la segna inviata mentre qui e' aperta in modifica: correggere l'indirizzo non toglie il segno
  await p.evaluate((i) => { const o = JSON.parse(localStorage.__cloud); o[i].inviata = ''; localStorage.__cloud = JSON.stringify(o); }, CARTELLA + VECCHIA.id);
  await riapri(p);
  ok((await disco(p))[0].inviata === '', 'il Mac toglie il segno: arriva anche qui');
  await p.evaluate((i) => apriModifica(i), VECCHIA.id);
  await p.evaluate(([k, i]) => { const o = JSON.parse(localStorage.__cloud); o[k].inviata = '2026-12-10'; localStorage.__cloud = JSON.stringify(o); window.fattureDalCloud([{ id: i, dati: o[k] }]); }, [CARTELLA + VECCHIA.id, VECCHIA.id]);
  await p.fill('#f-indirizzo', 'Via Tiburtina 1'); await salva(p); await p.waitForTimeout(200);
  ok((await disco(p))[0].inviata === '2026-12-10' && (await nuvola(p))[CARTELLA + VECCHIA.id].indirizzo === 'Via Tiburtina 1', 'spunta non toccata: la correzione sale e il segno messo dal Mac resta', (await disco(p))[0]);

  // Un ridisegno dal Cloud non chiude il riquadro aperto e non perde i dati scritti
  await p.evaluate(() => { document.querySelector('details').open = true; });
  await p.fill('#p-nome', 'Mario Bianchi');
  await p.evaluate(() => document.activeElement.blur());
  await p.evaluate(() => window.fattureDalCloud(Object.entries(JSON.parse(localStorage.__cloud)).map(([k, v]) => ({ id: k.split('/').pop(), dati: v }))));
  await p.evaluate(() => window.ridisegnaQuandoSiPuo());
  ok(await p.evaluate(() => document.querySelector('details').open) && await p.inputValue('#p-nome') === 'Mario Bianchi', 'dopo un ridisegno il riquadro resta aperto e il nome scritto resta');

  // Una modifica in attesa per u1: con un altro account non si entra
  await p.evaluate(() => { window.__offline = true; });
  await p.evaluate((i) => elimina(i), VECCHIA.id); await p.waitForTimeout(150);
  ok(await inAttesa(p) === 1, 'cancellata senza campo: in attesa');
  await p.click('[data-azione="esci-cloud"]'); await p.waitForTimeout(150);
  await p.evaluate(() => { localStorage.__prossimo = 'u2'; });
  p.dialoghi = []; p.risposta = true;
  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(300);
  ok(p.dialoghi.length === 1 && /non è ancora salita/.test(p.dialoghi[0]) && await inAttesa(p) === 1, 'con una cancellazione di u1 in attesa, entrando con u2 si avvisa e non si butta niente', p.dialoghi);
  ok(await p.evaluate(() => JSON.parse(localStorage.fatture_cloud).uid) === 'u1' && /Entra con Google/.test(await scheda(p)), 'e si resta fuori, col telefono ancora di u1');
  // Rientrando con u1 e il campo, la cancellazione parte
  await p.evaluate(() => { localStorage.__prossimo = 'u1'; window.__tornaRete(); });
  await p.click('[data-azione="entra-cloud"]'); await p.waitForTimeout(400);
  ok(await inAttesa(p) === 0 && !(CARTELLA + VECCHIA.id in await nuvola(p)), 'rientrati con u1, la cancellazione arriva lassu\'');
  ok(p.errori.length === 0, 'nessun errore JS', p.errori);
  await p.context().close();
});

await b.close();
console.log(`\nfatture (app separata): ${passati} ok, ${guai} da guardare${guai ? ' ***' : ''}`);
process.exit(0);
