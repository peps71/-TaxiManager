// I CONTI DELLA RESA DENTRO IL RIEPILOGO DELL'ANNO
// Erano la scheda «Rendimento», che non esiste piu': i suoi due conti - «Per
// tipo di turno» e «Per giorno della settimana» - stanno in «Andamento →
// anno», in fondo, dentro un pieghevole. Quello che questa prova misura non
// e' cambiato di una virgola: e' cambiato solo DOVE si guarda, cioe'
// Andamento sull'anno invece della scheda che non c'e' piu'.
//
// Ed e' il motivo per cui il file e' stato ripuntato invece che cancellato:
// aprire la scheda che non c'e' piu' adesso non da' errore, l'app ricade su
// Andamento in silenzio - e per giunta sul periodo salvato, che di norma e'
// «giorno». Lasciata com'era, questa prova avrebbe continuato a passare
// misurando la schermata sbagliata.
//
// Due difetti della scheda, corretti nella fase 3 della v176 (8a954f0), che
// restano difetti dei conti e percio' si continuano a controllare:
//  7. senza turni la schermata diceva solo «Nessuna giornata lavorata»: chi
//     apriva l'app la prima volta non sapeva da dove cominciare. Ora dice
//     che i conti partono dal primo turno e ha un tasto che apre il
//     Calendario, dove i turni si segnano. Si tocca il tasto vero e si
//     guarda dove si arriva.
//  8. una data storta nell'archivio («2026-xx», arrivata da un backup
//     vecchio o scritta a mano) faceva cadere TUTTA la schermata nel conto
//     per giorno della settimana («Cannot read properties of undefined
//     (reading 'gg')»): la scheda restava vuota. Ora quella riga si salta.
//     E con le date buone i numeri devono restare quelli di prima: il
//     risultato di statsRendimento su un archivio fisso e' scritto qui
//     sotto, misurato sulla v175 (589628d) e identico sulla v176.
//  9. (nuovo, con l'accorpamento) migliorTurno e migliorGiorno escono da
//     statsRendimento una volta sola, e le due tabelle li disegnano: la riga
//     del turno vincente e la riga del giorno vincente devono dire
//     esattamente quelle cifre. Niente misure sulla larghezza delle barre -
//     quella e' disegno, e cambia: qui si guardano solo le cifre.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '')); }
};
const b = await chromium.launch();

// L'archivio fisso: nove mesi del 2026, quattro giorni al mese, un turno
// e una corsa per giorno; «Le otto» nei mesi dispari e «La notte» nei pari.
const STORTE = ['2026-xx', '2026', '2026-13-45', '2026-1-5', '2026-ab-cd', '2026-02-30'];
function archivio(conStorte) {
  const rec = [], tur = [];
  for (let m = 1; m <= 9; m++) for (const g of [3, 11, 17, 24]) {
    const d = `2026-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
    tur.push({ id: 't' + d, data: d, turno: m % 2 ? 'Le otto' : 'La notte', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true });
    rec.push({ id: 'e' + d, data: d, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 20 + m + g, ora: '10:00' });
  }
  if (conStorte) {
    for (const d of STORTE) rec.push({ id: 's' + d.replace(/[^0-9a-z]/g, ''), data: d, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 50, ora: '10:00' });
    tur.push({ id: 'tstorto', data: '2026-yy', turno: 'Le otto', ore: 12, lavorato: true });
  }
  return { rec, tur };
}
// statsRendimento sull'archivio senza date storte, misurato sulla v175.
// Il confronto piu' sotto guarda SOLO queste chiavi, non l'oggetto intero:
// sono i conti storici, quelli che non devono muoversi di un centesimo. I
// campi derivati aggiunti dopo (migliorTurno, migliorGiorno: chi ha vinto,
// gia' dentro listaTurni e perSettimana) non aggiungono cifre nuove, e una
// prova che confronta la stringa intera suonerebbe a vuoto a ogni campo in
// piu' - costringendo a reincollarci dentro un ATTESO nuovo, che e' proprio
// il modo di perdere l'invariante che qui si vuole difendere.
const CHIAVI_STORICHE = ['listaTurni', 'perSettimana', 'giornoRecord', 'giornoPeggiore', 'giornateLavorate', 'giorniLavorati'];
// Le stesse chiavi, nello stesso ordine, cosi' le due stringhe sono confrontabili.
const soloStoriche = (o) => JSON.stringify(Object.fromEntries(CHIAVI_STORICHE.map(k => [k, o[k]])));
const ATTESO = '{"listaTurni":[{"nome":"Le otto","gg":20,"tot":775,"ore":240,"perGg":38.75,"perOra":3.2291666666666665,"corseGg":1,"perCorsa":38.75},{"nome":"La notte","gg":16,"tot":620,"ore":192,"perGg":38.75,"perOra":3.2291666666666665,"corseGg":1,"perCorsa":38.75}],"perSettimana":[{"nome":"lunedì","gg":4,"tot":164,"perGg":41,"corseGg":1},{"nome":"martedì","gg":7,"tot":262,"perGg":37.42857142857143,"corseGg":1},{"nome":"mercoledì","gg":5,"tot":189,"perGg":37.8,"corseGg":1},{"nome":"giovedì","gg":4,"tot":168,"perGg":42,"corseGg":1},{"nome":"venerdì","gg":7,"tot":281,"perGg":40.142857142857146,"corseGg":1},{"nome":"sabato","gg":5,"tot":180,"perGg":36,"corseGg":1},{"nome":"domenica","gg":4,"tot":151,"perGg":37.75,"corseGg":1}],"giornoRecord":{"data":"2026-09-24","tot":53,"nCorse":1,"turno":"Le otto","ore":12},"giornoPeggiore":{"data":"2026-01-03","tot":24,"nCorse":1,"turno":"Le otto","ore":12},"giornateLavorate":36,"giorniLavorati":36}';

async function apri({ w = 390, tema = 'chiaro', dati = null } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  // 20 ottobre 2026: l'anno di esercizio e' il 2026
  await p.clock.setFixedTime(new Date('2026-10-20T12:00:00+02:00'));
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.goto(APP);
  await p.evaluate(({ tema, dati }) => {
    localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si'); localStorage.setItem('taxi_tema', tema);
    if (dati) { localStorage.setItem('taxi_records', JSON.stringify(dati.rec)); localStorage.setItem('taxi_shifts', JSON.stringify(dati.tur)); }
  }, { tema, dati });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.waitForTimeout(200);
  return { p, ctx };
}
// Gli spazi fissi fra cifra e € (Intl) diventano spazi normali.
const testo = (p) => p.evaluate(() => document.getElementById('main-container').innerText.replace(/[\u00a0\u202f]/g, ' '));
// DOVE SI GUARDA. I due conti stanno in Andamento, periodo «anno», in fondo
// alla scheda del riepilogo. Il pieghevole nasce aperto, quindi non c'e'
// niente da toccare; se un giorno nascesse chiuso il suo contenuto non
// sarebbe nemmeno nell'innerText, e i controlli qui sotto lo direbbero
// subito invece di misurare un buco. Il periodo si sceglie dal comando vero
// (cambiaPeriodoDash), non scrivendo la variabile a mano.
// COME SI LEGGONO LE DUE TABELLE A VIDEO. I blocchi si trovano
// dall'etichetta che portano in testa - maiuscola per CSS, quindi il
// confronto e' senza maiuscole - e non da una classe di Tailwind, che
// domani puo' cambiare. Delle barre si raccolgono tutte le scritte della
// riga, senza badare all'ordine: se il disegno sposta le due colonne di
// destra sotto la barra, queste misure continuano a valere.
const TROVA_BLOCCO = `(titolo) => {
  const et = [...document.querySelectorAll('#main-container p')]
    .find(x => x.innerText.trim().toLowerCase() === titolo);
  return et ? et.parentElement : null;
}`;
const tabellaTurni = (p) => p.evaluate((trova) => {
  const blocco = eval(trova)('per tipo di turno');
  const tb = blocco && blocco.querySelector('table tbody');
  if (!tb) return null;
  const pul = (e) => e.innerText.trim().replace(/[\u00a0\u202f]/g, ' ');
  return [...tb.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td')].map(pul));
}, TROVA_BLOCCO);
const rigaTurno = async (p, nome) => {
  const t = await tabellaTurni(p);
  const r = (t || []).find(x => x[0] === nome);
  return r ? r.slice(0, 6) : null;
};
const righeSettimana = (p) => p.evaluate((trova) => {
  const blocco = eval(trova)('per giorno della settimana');
  const cont = blocco && blocco.lastElementChild;
  if (!cont) return null;
  const pul = (e) => e.innerText.trim().replace(/[\u00a0\u202f]/g, ' ');
  return [...cont.children].map(r => [...r.querySelectorAll('span')].map(pul));
}, TROVA_BLOCCO);

const apriResa = (p) => p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('anno'); });

const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0]); }
};

for (const [w, tema] of [[320, 'chiaro'], [390, 'scuro']]) {
  await caso(`7. senza turni, a ${w} px ${tema}: dice da dove cominciare`, async () => {
    const { p, ctx } = await apri({ w, tema });
    await apriResa(p); await p.waitForTimeout(250);
    const t = await testo(p);
    c('«Nessuna giornata lavorata nel 2026.»', t.includes('Nessuna giornata lavorata nel 2026.'), t.slice(0, 200));
    c('«I conti partono dal primo turno registrato.»', t.includes('I conti partono dal primo turno registrato.'), t.slice(0, 300));
    const tasto = p.locator('button[onclick="apriCalendario()"]', { hasText: 'Apri il Calendario' });
    c('c\'e\' il tasto «Apri il Calendario»', (await tasto.count()) === 1);
    if (await tasto.count()) {
      const q = await tasto.boundingBox();
      c('alto almeno 44 punti e dentro lo schermo', q.height >= 44 && q.x >= 0 && q.x + q.width <= w, q);
      await tasto.click(); await p.waitForTimeout(300);
      const dove = await p.evaluate(() => ({ scheda: window.activeTab, vista: window.vistaGiornata, frecce: !!document.querySelector('button[onclick="scorriMeseCalendario(-1)"]') }));
      c('toccato: si apre il Calendario delle Giornate', dove.scheda === 'giornata' && dove.vista === 'calendario' && dove.frecce, dove);
    }
    c('nessun errore JS', !p.errori.length, p.errori);
    await ctx.close();
  });
}

await caso('8. date storte nell\'archivio: la scheda si disegna lo stesso', async () => {
  const { p, ctx } = await apri({ w: 320, dati: archivio(true) });
  await apriResa(p); await p.waitForTimeout(300);
  const t = await testo(p);
  c('nessun errore JS', !p.errori.length, p.errori);
  c('la scheda non e\' vuota: c\'e\' il conto per turno e per giorno della settimana', t.includes('Le otto') && t.includes('La notte') && /luned/i.test(t), t.slice(0, 300));
  c('nessun «NaN», «undefined», «Infinity» a video', !/NaN|undefined|Infinity/.test(t), (t.match(/.{0,30}(NaN|undefined|Infinity).{0,30}/) || [])[0]);
  const s = await p.evaluate(() => { try { return JSON.stringify(statsRendimento()); } catch (e) { return 'ERRORE ' + e.message; } });
  c('statsRendimento non cade', !s.startsWith('ERRORE') && !/NaN|null,"tot"|undefined/.test(s), s.slice(0, 200));
  const sett = JSON.parse(s.startsWith('ERRORE') ? '{"perSettimana":[]}' : s).perSettimana || [];
  console.log('    (con le date storte il lunedi\' conta ' + ((sett[0] || {}).gg) + ' giorni invece di 4: «2026-1-5» e «2026-02-30» passano per date vere)');
  await ctx.close();
});

await caso('8. con le date buone i numeri sono quelli di prima', async () => {
  const { p, ctx } = await apri({ w: 390, dati: archivio(false) });
  await apriResa(p); await p.waitForTimeout(300);
  const s = await p.evaluate(() => JSON.stringify(statsRendimento()));
  c('statsRendimento identico, cifra per cifra, a quello della v175', soloStoriche(JSON.parse(s)) === ATTESO, s);
  const t = await testo(p);
  // Le stesse cifre a video. Il riquadro «turno migliore» che diceva
  // «3,23 €/ora · 38,75 € a giornata · 20 giorni» non c'e' piu' - era
  // l'informazione doppia che il riepilogo dice gia' - ma le sue cifre sono
  // tutte nella riga della tabella, e li' si vanno a leggere.
  const riga = await rigaTurno(p, 'Le otto');
  c('a video la riga di «Le otto»: 20 giorni, 1.0 corse, 38,75 € a corsa e a giornata, 3,23 € all\'ora',
    JSON.stringify(riga) === JSON.stringify(['Le otto', '20', '1.0', '38,75 €', '38,75 €', '3,23 €']), riga);
  c('e la giornata record da 53,00 €', t.includes('53,00 €'), t.slice(0, 400));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
// 9. CHI HA VINTO: migliorTurno e migliorGiorno sono quelli disegnati
// Sono due campi che statsRendimento() restituisce da quando i due blocchi
// hanno traslocato: servono alla riga dei record del riepilogo per dire a
// parole chi rende di piu'. Se le tabelle scegliessero il vincitore per
// conto loro, la frase e la tabella potrebbero indicare due turni diversi -
// ed e' esattamente quello che succedeva prima dell'accorpamento, con la
// scelta scritta due volte in due posti.
await caso('9. migliorTurno e migliorGiorno sono quelli che le due tabelle mostrano', async () => {
  const { p, ctx } = await apri({ w: 1280, dati: archivio(false) });
  await apriResa(p); await p.waitForTimeout(300);
  const calc = await p.evaluate(() => {
    const r = statsRendimento();
    // Via gli spazi fissi che Intl mette fra la cifra e l'euro, come fa testo().
    const fc = (v) => formatCurrency(v).replace(/[\u00a0\u202f]/g, ' ');
    return {
      turno: r.migliorTurno && { nome: r.migliorTurno.nome, gg: String(r.migliorTurno.gg),
        corseGg: r.migliorTurno.corseGg.toFixed(1), perCorsa: fc(r.migliorTurno.perCorsa),
        perGg: fc(r.migliorTurno.perGg), perOra: fc(r.migliorTurno.perOra) },
      giorno: r.migliorGiorno && { nome: r.migliorGiorno.nome, perGg: fc(r.migliorGiorno.perGg),
        gg: String(r.migliorGiorno.gg), corseGg: r.migliorGiorno.corseGg.toFixed(1) }
    };
  });
  c('statsRendimento dice chi ha vinto', !!(calc.turno && calc.giorno), calc);
  c('su questo archivio il turno migliore e\' «Le otto» e il giorno migliore e\' giovedi\'',
    calc.turno.nome === 'Le otto' && calc.giorno.nome === 'giovedì', [calc.turno.nome, calc.giorno.nome]);

  // La tabella dei turni: la riga del vincitore c'e', dice le sue cifre, ed
  // e' la prima (listaTurni e' ordinata per incasso orario).
  const tabella = await tabellaTurni(p);
  c('la tabella «Per tipo di turno» e\' a video', !!(tabella && tabella.length), tabella);
  if (tabella && tabella.length) {
    const atteso = [calc.turno.nome, calc.turno.gg, calc.turno.corseGg, calc.turno.perCorsa, calc.turno.perGg, calc.turno.perOra];
    const riga = tabella.find(r => r[0] === calc.turno.nome);
    c(`la riga di migliorTurno dice le sue cifre (${atteso.join(' · ')})`,
      riga && JSON.stringify(riga.slice(0, 6)) === JSON.stringify(atteso), [riga, atteso]);
    c('ed e\' la prima della tabella', tabella[0][0] === calc.turno.nome, tabella.map(r => r[0]));
  }

  // Le sette righe del giorno della settimana: niente misure sulla
  // larghezza della barra (quella e' disegno, e cambia), solo le cifre.
  const sett = await righeSettimana(p);
  c('le sette righe del giorno della settimana sono a video', !!(sett && sett.length === 7), sett && sett.length);
  if (sett && sett.length === 7) {
    const riga = sett.find(r => r.some(x => x.toLowerCase() === calc.giorno.nome));
    c(`la riga di migliorGiorno («${calc.giorno.nome}») c'e'`, !!riga, sett.map(r => r[0]));
    if (riga) {
      c(`e dice la sua cifra (${calc.giorno.perGg})`, riga.includes(calc.giorno.perGg), [riga, calc.giorno.perGg]);
      c(`e i suoi giorni e corse (${calc.giorno.gg} gg · ${calc.giorno.corseGg} corse)`,
        riga.includes(`${calc.giorno.gg} gg · ${calc.giorno.corseGg} corse`), [riga, calc.giorno]);
    }
  }
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

console.log(`\n${ok} controlli passati` + (ko.length ? `  *** ${ko.length} FALLITI: ${ko.join(' | ')} ***` : ''));
await b.close();
