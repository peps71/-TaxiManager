// UN GIORNO DI UN ALTRO ANNO NON SI BUTTA VIA
// «Nella schermata Giornate non riesco a selezionare il giorno, in qualunque
// giorno dell'anno precedente. Mi si azzera e va in anno corrente totale.»
// Era vero dalla v166: l'app guarda un anno di esercizio alla volta (le tasse
// si contano per anno solare) e il giorno di un altro anno, invece di essere
// seguito in quell'anno, veniva spento in silenzio - restavi sul totale
// dell'anno in corso senza una parola che te lo dicesse.
// Il tasto «Oggi» la strada giusta ce l'aveva gia': prima cambiaAnno(), che
// sa tutto quello che il cambio d'anno deve azzerare, poi il giorno.
// Qui si misura che quella strada valga anche per il campo della data e per
// le frecce ‹ ›, nelle Giornate e nelle Spese, e che l'unico caso in cui il
// giorno non si segue - un anno senza nemmeno una corsa, che la pastiglia
// dell'anno non saprebbe mostrare - venga DETTO, non taciuto.
// Si tocca tutto dai tasti veri: il campo della data si compila, le frecce e
// il tasto «Oggi» si premono.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const DOVE_PW = process.env.PLAYWRIGHT || [
  '/opt/node22/lib/node_modules/playwright/index.mjs',
  join(RADICE, 'node_modules/playwright/index.mjs')
].find(existsSync);
if (!DOVE_PW) { console.error('Playwright non trovato'); process.exit(2); }
const { chromium } = await import(DOVE_PW);

let guai = 0;
const ok = (c, testo, dettaglio) => {
  if (!c) guai++;
  console.log(`  ${c ? 'ok  ' : '*** '}${testo}${dettaglio ? '  (' + dettaglio + ')' : ''}${c ? '' : ' ***'}`);
};

// L'ora ferma, come nelle altre prove del giorno: «oggi» per la pagina (fuso
// di Roma) e «oggi» per i conti della prova devono essere lo stesso giorno,
// anche se la prova gira all'una di notte UTC.
const GIORNO_ROMA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ORA_FISSA = new Date(GIORNO_ROMA + 'T11:00:00Z');
const OGGI = GIORNO_ROMA;
const ANNO = OGGI.slice(0, 4);
const PRIMA = String(Number(ANNO) - 1);        // l'anno precedente: ha dati
const VUOTO = String(Number(ANNO) - 3);        // un anno senza nulla, mai aperto

// Le giornate si seminano attorno all'anno di oggi, non su date fisse: una
// prova che vale solo nel dicembre 2026 non e' una prova.
const corse = [
  { id: 'c-oggi', data: OGGI, importo: 30 },
  { id: 'c-cap', data: `${ANNO}-01-01`, importo: 25 },
  { id: 'c-vecchia', data: `${PRIMA}-06-15`, importo: 42 },
  { id: 'c-silvestro', data: `${PRIMA}-12-31`, importo: 77 }
].map(c => Object.assign({ tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'Contanti', ora: '10:00' }, c));
const spese = [
  { id: 's-vecchia', data: `${PRIMA}-06-15`, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 55, ora: '11:00' },
  { id: 's-silvestro', data: `${PRIMA}-12-31`, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 88, ora: '18:00' },
  { id: 's-oggi', data: OGGI, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 61, ora: '12:00' }
];
const turni = [OGGI, `${ANNO}-01-01`, `${PRIMA}-06-15`, `${PRIMA}-12-31`].map(d => ({
  id: 't' + d, data: d, turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true, kmTot: 180
}));

const b = await chromium.launch();

// Apre l'app con un archivio seminato sul disco, come la troverebbe al
// mattino: i filtri salvati si rileggono all'avvio, quindi vanno scritti
// prima del caricamento buono.
async function apri(semi) {
  const s = semi || {};
  const p = await b.newPage({ viewport: { width: 390, height: 900 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  p.on('dialog', d => d.accept());
  await p.clock.setFixedTime(ORA_FISSA);
  await p.goto(APP);
  await p.evaluate(() => localStorage.clear());
  await p.evaluate(([rec, tur, giorno]) => {
    localStorage.setItem('taxi_records', JSON.stringify(rec));
    localStorage.setItem('taxi_shifts', JSON.stringify(tur));
    if (giorno !== null) localStorage.setItem('taxi_giorno_giornate', giorno);
  }, [s.records || corse.concat(spese), s.turni || turni, s.giorno === undefined ? null : s.giorno]);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.waitForTimeout(300);
  return p;
}

const stato = (p) => p.evaluate(() => ({
  giorno: giornoGiornate(),
  anno: annoAttivo(),
  pastiglia: (document.querySelector('select[id^=scelta-anno]') || {}).value || '',
  disco: localStorage.getItem('taxi_giorno_giornate'),
  campo: (document.querySelector('input[aria-label="Giorno da vedere"]') || {}).value || '',
  eroe: ((document.querySelector('.eroe') || {}).textContent || '').replace(/\s+/g, ' ').trim(),
  elenco: (document.getElementById('main-container') || {}).textContent.replace(/\s+/g, ' '),
  toast: document.getElementById('toast').classList.contains('hidden')
    ? '' : (document.getElementById('toast-text') || {}).textContent
}));

const apriGiornate = async (p) => {
  await p.evaluate(() => { switchTab('giornata'); setVistaGiornata('giornate'); });
  await p.waitForTimeout(250);
};

// ------------------------------------------------------------------
console.log('\n1. SI PARTE DALLA GIORNATA DI OGGI');
// ------------------------------------------------------------------
let p = await apri();
await apriGiornate(p);
let s = await stato(p);
ok(s.giorno === OGGI, 'l\'app si apre sulla giornata di oggi', s.giorno);
ok(s.anno === ANNO, 'nell\'anno di esercizio corrente', s.anno);

// ------------------------------------------------------------------
console.log('\n2. DAL CAMPO DELLA DATA, UN GIORNO DELL\'ANNO PRECEDENTE');
// ------------------------------------------------------------------
// Il difetto segnalato dal titolare, preso dal campo vero: si batte il 15
// giugno dell'anno scorso e ci si deve ritrovare su QUEL giorno.
await p.fill('input[aria-label="Giorno da vedere"]', `${PRIMA}-06-15`);
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === `${PRIMA}-06-15`, 'il giorno scelto resta quello scelto', s.giorno || '(azzerato)');
ok(s.anno === PRIMA, 'e l\'anno di esercizio lo segue', s.anno);
ok(s.pastiglia === PRIMA, 'la pastiglia dell\'anno mostra lo stesso anno', s.pastiglia);
ok(s.disco === `${PRIMA}-06-15`, 'il giorno si ricorda anche alla riapertura', s.disco);
ok(s.campo === `${PRIMA}-06-15`, 'e il campo della data mostra quel giorno', s.campo);
ok(/15 giugno/.test(s.eroe), 'la testata nomina la giornata', s.eroe.slice(0, 60));
// Non basta la data: sotto ci deve essere l'elenco di QUELLA giornata.
ok(/42,00/.test(s.elenco), 'e l\'elenco porta la corsa di quel giorno', '42,00 nella pagina');
// La frase del difetto: «mi si azzera e va in anno corrente totale». Quando
// il giorno si spegne, la testata dice «anno 2026 · tutte le giornate».
ok(!/tutte le giornate/.test(s.eroe), 'non si finisce sul totale dell\'anno');
ok(!/77,00/.test(s.elenco), 'e nemmeno sulle altre giornate');
ok(s.toast === '', 'nessun messaggio: non c\'e\' niente da spiegare', s.toast);

// ------------------------------------------------------------------
console.log('\n3. LA FRECCIA ‹ DAL 1° GENNAIO PORTA AL 31 DICEMBRE DI PRIMA');
// ------------------------------------------------------------------
await p.fill('input[aria-label="Giorno da vedere"]', `${ANNO}-01-01`);
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === `${ANNO}-01-01` && s.anno === ANNO, 'prima si torna al 1° gennaio', `${s.giorno} · ${s.anno}`);
await p.click('button[onclick="scorriGiornoGiornate(-1)"]');
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === `${PRIMA}-12-31`, 'la freccia ‹ scavalca il capodanno', s.giorno || '(azzerato)');
ok(s.anno === PRIMA, 'e porta con se\' l\'anno di esercizio', s.anno);
ok(/31 dicembre/.test(s.eroe), 'la testata e\' quella del 31 dicembre', s.eroe.slice(0, 60));
ok(/77,00/.test(s.elenco), 'con la corsa di quella sera', '77,00 nella pagina');
// E torna indietro: la freccia › rientra nell'anno nuovo.
await p.click('button[onclick="scorriGiornoGiornate(1)"]');
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === `${ANNO}-01-01` && s.anno === ANNO, 'la freccia › riporta nell\'anno nuovo', `${s.giorno} · ${s.anno}`);

// ------------------------------------------------------------------
console.log('\n4. IL TASTO «OGGI» FA QUELLO CHE HA SEMPRE FATTO');
// ------------------------------------------------------------------
await p.fill('input[aria-label="Giorno da vedere"]', `${PRIMA}-06-15`);
await p.waitForTimeout(350);
await p.click('button[onclick^="vaiAOggiGiornate"]');
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === OGGI, 'da un altro anno riporta alla giornata di oggi', s.giorno);
ok(s.anno === ANNO, 'e all\'anno corrente', s.anno);

// ------------------------------------------------------------------
console.log('\n5. UN ANNO SENZA NIENTE: NON CI SI VA, MA SI DICE PERCHE\'');
// ------------------------------------------------------------------
// Un anno senza nemmeno una corsa e nemmeno un turno non e' nell'elenco
// della pastiglia: aprirlo lascerebbe la pastiglia su un anno diverso da
// quello attivo, e di li' non si tornerebbe piu' indietro. Allora non ci si
// muove - ma in silenzio no: un messaggio lo deve dire.
await p.fill('input[aria-label="Giorno da vedere"]', `${VUOTO}-05-03`);
await p.waitForTimeout(350);
s = await stato(p);
ok(s.anno === ANNO, 'l\'anno di esercizio non si muove', s.anno);
ok(s.giorno === OGGI, 'e il giorno nemmeno', s.giorno);
ok(s.campo === OGGI, 'il campo della data torna al giorno vero', s.campo);
ok(s.toast.includes(VUOTO), 'un messaggio dice di che anno si parla', s.toast);
// La frase dice «non c'e' niente registrato», non «non ci sono corse ne'
// turni»: anche una spesa sola fa esistere l'anno (anniDisponibili guarda
// tutti i movimenti), e il messaggio non deve promettere il contrario.
ok(/niente registrato/.test(s.toast), 'e perche\' non si puo\' aprire', s.toast);
await p.close();

// ------------------------------------------------------------------
console.log('\n6. LA FRECCIA ‹ QUANDO L\'ANNO PRIMA NON ESISTE');
// ------------------------------------------------------------------
// Primo anno di lavoro: prima del 1° gennaio non c'e' niente. La freccia non
// deve ne' azzerare il giorno ne' portare in un anno che non c'e'.
p = await apri({
  records: corse.filter(c => c.data.slice(0, 4) === ANNO),
  turni: turni.filter(t => t.data.slice(0, 4) === ANNO)
});
await apriGiornate(p);
await p.fill('input[aria-label="Giorno da vedere"]', `${ANNO}-01-01`);
await p.waitForTimeout(350);
await p.click('button[onclick="scorriGiornoGiornate(-1)"]');
await p.waitForTimeout(350);
s = await stato(p);
ok(s.giorno === `${ANNO}-01-01`, 'si resta sul 1° gennaio', s.giorno || '(azzerato)');
ok(s.anno === ANNO, 'nell\'anno che si stava guardando', s.anno);
ok(s.toast.includes(PRIMA), 'e il messaggio spiega perche\'', s.toast);
await p.close();

// ------------------------------------------------------------------
console.log('\n7. RETE DI SICUREZZA: UN GIORNO RIMASTO SUL DISCO DA PRIMA');
// ------------------------------------------------------------------
// Una versione vecchia su un altro dispositivo puo' aver lasciato nel disco
// un giorno di un anno che qui non si apre. All'avvio quel filtro si deve
// spegnere da solo: meglio l'anno intero che un elenco vuoto senza motivo.
p = await apri({ giorno: `${VUOTO}-05-03` });
await apriGiornate(p);
s = await stato(p);
ok(s.giorno === '', 'il giorno di un anno non apribile si spegne all\'avvio', s.giorno || '(vuoto)');
ok(s.anno === ANNO, 'e si resta nell\'anno corrente', s.anno);
// Anche se l'anno c'e'. L'anno di esercizio non si ricorda fra un'apertura e
// l'altra - l'app si apre sempre su quello corrente, e' li' che si lavora -
// quindi un giorno dell'anno scorso rimasto sul disco resta spento: seguirlo
// vorrebbe dire riaprire l'app nell'anno vecchio ogni mattina. Il giorno si
// segue quando lo chiedi tu, con un tasto.
await p.close();
p = await apri({ giorno: `${PRIMA}-06-15` });
await apriGiornate(p);
s = await stato(p);
ok(s.giorno === '', 'e anche quello di un anno con dati: all\'avvio si resta su oggi', s.giorno || '(vuoto)');
ok(s.anno === ANNO, 'nell\'anno corrente', s.anno);
await p.close();

// ------------------------------------------------------------------
console.log('\n8. LE SPESE: STESSO CAMPO, STESSA REGOLA');
// ------------------------------------------------------------------
// Nel registro delle spese il giorno di un altro anno non si azzerava, ma
// l'elenco e' filtrato per anno di esercizio e usciva vuoto: il campo diceva
// il 15 giugno dell'anno scorso e sotto non c'era niente, mentre il pieno di
// quel giorno e' li' nell'archivio.
p = await apri();
await p.evaluate(() => switchTab('uscite'));
await p.waitForTimeout(300);
await p.fill('input[aria-label="Giorno da vedere"]', `${PRIMA}-06-15`);
await p.waitForTimeout(350);
// La riga della spesa si riconosce dal suo identificativo, non da una cifra
// che potrebbe comparire altrove nella pagina (un totale, una media).
const righeSpese = () => p.evaluate(() => Array.from(document.querySelectorAll('button[onclick^="apriModificaRecord"]'))
  .map(x => (x.getAttribute('onclick').match(/'([^']*)'/) || [])[1]));
let u = await p.evaluate(() => ({
  giorno: giornoFiltroUscite(),
  anno: annoAttivo(),
  campo: (document.querySelector('input[aria-label="Giorno da vedere"]') || {}).value || '',
  elenco: (document.getElementById('main-container') || {}).textContent.replace(/\s+/g, ' '),
  toast: document.getElementById('toast').classList.contains('hidden')
    ? '' : (document.getElementById('toast-text') || {}).textContent
}));
let righe = await righeSpese();
ok(u.giorno === `${PRIMA}-06-15`, 'il giorno scelto nelle spese resta quello', u.giorno || '(vuoto)');
ok(u.anno === PRIMA, 'e l\'anno di esercizio lo segue', u.anno);
ok(righe.includes('s-vecchia'), 'la spesa di quel giorno e\' in elenco', righe.join(' ') || '(elenco vuoto)');
ok(!righe.includes('s-oggi'), 'e non ci sono quelle dell\'altro anno', righe.join(' '));
ok(/55,00/.test(u.elenco), 'col suo importo', '55,00 nella pagina');

// E le frecce ‹ ›, che qui sono codice toccato come il campo: dal 1° gennaio
// la ‹ deve portare al 31 dicembre dell'anno prima, con l'anno dietro.
await p.fill('input[aria-label="Giorno da vedere"]', `${ANNO}-01-01`);
await p.waitForTimeout(350);
await p.click('button[onclick="scorriGiornoUscite(-1)"]');
await p.waitForTimeout(350);
u = await p.evaluate(() => ({
  giorno: giornoFiltroUscite(),
  anno: annoAttivo(),
  elenco: (document.getElementById('main-container') || {}).textContent.replace(/\s+/g, ' ')
}));
righe = await righeSpese();
ok(u.giorno === `${PRIMA}-12-31`, 'la freccia ‹ delle spese scavalca il capodanno', u.giorno || '(vuoto)');
ok(u.anno === PRIMA, 'e porta con se\' l\'anno di esercizio', u.anno);
ok(righe.length === 1 && righe[0] === 's-silvestro', 'in elenco c\'e\' la spesa di quella sera', righe.join(' ') || '(elenco vuoto)');
ok(/88,00/.test(u.elenco), 'col suo importo', '88,00 nella pagina');
// E la › rientra nell'anno nuovo, senza lasciare per strada niente.
await p.click('button[onclick="scorriGiornoUscite(1)"]');
await p.waitForTimeout(350);
u = await p.evaluate(() => ({ giorno: giornoFiltroUscite(), anno: annoAttivo() }));
ok(u.giorno === `${ANNO}-01-01` && u.anno === ANNO, 'la freccia › riporta nell\'anno nuovo', `${u.giorno} · ${u.anno}`);
await p.fill('input[aria-label="Giorno da vedere"]', `${PRIMA}-06-15`);
await p.waitForTimeout(350);

// L'anno che non si puo' aprire: lo stesso messaggio, anche qui.
await p.fill('input[aria-label="Giorno da vedere"]', `${VUOTO}-05-03`);
await p.waitForTimeout(350);
u = await p.evaluate(() => ({
  anno: annoAttivo(),
  giorno: giornoFiltroUscite(),
  toast: document.getElementById('toast').classList.contains('hidden')
    ? '' : (document.getElementById('toast-text') || {}).textContent
}));
ok(u.anno === PRIMA && u.giorno === `${PRIMA}-06-15`, 'niente si muove', `${u.giorno} · ${u.anno}`);
ok(u.toast.includes(VUOTO), 'e il messaggio lo dice', u.toast);
await p.close();

// ------------------------------------------------------------------
console.log('\n9. DAL CALENDARIO: «APRI NELLE GIORNATE» SU UN ALTRO ANNO');
// ------------------------------------------------------------------
// La quarta strada, ed e' quella che il titolare racconta parola per parola:
// il calendario sfoglia i mesi senza badare all'anno di esercizio (mostra i
// turni veri di quel mese, ed e' giusto cosi'), quindi di li' si arriva
// davvero al giugno dell'anno scorso. Si tocca il giorno, il pannello dice
// «15 giugno · 42,00 €», si preme «Apri nelle giornate» - e fino alla v202 il
// giorno veniva spento un istante dopo, con la giornata aperta su un giorno
// che in elenco non c'era: non si apriva niente.
p = await apri();
// Il tasto della scheda c'e' due volte - nella barra in basso e nel menu
// chiuso: si preme quello che si vede davvero.
await p.locator('button[onclick="switchTab(\'giornata\')"]:visible').first().click();
await p.waitForTimeout(250);
await p.click('button[onclick="setVistaGiornata(\'calendario\')"]');
await p.waitForTimeout(250);
// Indietro un mese alla volta, dal tasto vero, fino al giugno dell'anno
// scorso: cosi' si passa davvero dal gennaio di quest'anno.
for (let giri = 0; giri < 30; giri++) {
  if (await p.evaluate(() => meseCalendarioAttivo()) === `${PRIMA}-06`) break;
  await p.click('button[onclick="scorriMeseCalendario(-1)"]');
  await p.waitForTimeout(120);
}
const cal = await p.evaluate(() => ({
  mese: meseCalendarioAttivo(),
  anno: annoAttivo(),
  intestazione: ((document.getElementById('main-container') || {}).textContent || '').replace(/\s+/g, ' ')
}));
ok(cal.mese === `${PRIMA}-06`, 'il calendario arriva al giugno dell\'anno scorso', cal.mese);
ok(/Giugno 2|giugno 2/.test(cal.intestazione), 'e lo scrive in testa', (cal.intestazione.match(/[Gg]iugno \d{4}/) || [''])[0]);
ok(cal.anno === ANNO, 'l\'anno di esercizio e\' ancora quello corrente: si sta guardando', cal.anno);
await p.click(`button[onclick="toccaGiornoCalendario('${PRIMA}-06-15')"]`);
await p.waitForTimeout(300);
const pannello = await p.evaluate(() => ((document.getElementById('pannello-giorno') || {}).textContent || '').replace(/\s+/g, ' '));
ok(/15 giugno/.test(pannello), 'il pannello si apre su quella giornata', pannello.slice(0, 50));
ok(/42,00/.test(pannello), 'e porta l\'incasso vero di quel giorno', '42,00 nel pannello');
ok(await p.evaluate(() => !!document.querySelector('button[onclick^="apriNellElenco"]')), 'col tasto «Apri nelle giornate»');
await p.click('button[onclick^="apriNellElenco"]');
await p.waitForTimeout(400);
s = await stato(p);
const aperta = await p.evaluate(() => window.giornataAperta);
const righeCorse = await p.evaluate(() => Array.from(document.querySelectorAll('button[onclick^="apriModificaRecord"]'))
  .map(x => (x.getAttribute('onclick').match(/'([^']*)'/) || [])[1]));
ok(s.giorno === `${PRIMA}-06-15`, 'il giorno e\' quello toccato sul calendario', s.giorno || '(azzerato)');
ok(s.anno === PRIMA, 'e l\'anno di esercizio lo segue', s.anno);
ok(s.pastiglia === PRIMA, 'la pastiglia dell\'anno e\' d\'accordo', s.pastiglia);
ok(s.campo === `${PRIMA}-06-15`, 'il campo della data mostra quel giorno', s.campo);
ok(!/tutte le giornate/.test(s.eroe), 'non si finisce sul totale dell\'anno', s.eroe.slice(0, 50));
// Il tasto promette di APRIRE la giornata, non solo di filtrarla: cambiaAnno()
// azzera giornataAperta, quindi se il cambio d'anno arrivasse dopo la
// giornata si richiuderebbe subito.
ok(aperta === `${PRIMA}-06-15`, 'e la giornata resta aperta in elenco', aperta || '(nessuna)');
ok(righeCorse.includes('c-vecchia'), 'con dentro la corsa di quel giorno', righeCorse.join(' ') || '(niente aperto)');
await p.close();

await b.close();
console.log(guai ? `\n${guai} cose da sistemare` : '\nTutto in ordine');
process.exit(guai ? 1 : 0);
