// DUE TURNI NELLO STESSO GIORNO: L'INCASSO DELLA GIORNATA SI DIVIDE
// La tabella «Per tipo di turno» di «Andamento → anno» incrocia gli incassi
// con il turno svolto. L'incasso pero' e' registrato alla DATA, non al
// turno: se in un giorno sono stati lavorati «Le otto» la mattina e «La
// notte» la sera, quei soldi li hanno portati in due. Fino alla correzione
// ogni turno di quella giornata si prendeva l'incasso INTERO: con 100 €
// incassati, 100 € a «Le otto» e 100 € a «La notte», e la colonna «€ a
// giornata» usciva gonfia. Su un archivio di prova la somma dei turni
// diceva 2.640 € contro 2.010 € veri: 630 € di troppo. Quella tabella
// finisce nel foglio di fine anno che si stampa per il commercialista,
// quindi non e' una sbavatura di disegno: e' una cifra sbagliata su un
// documento.
//
// La correzione divide incasso e corse della giornata fra i turni lavorati
// di quel giorno in proporzione alle ore dichiarate; se per quel giorno le
// ore mancano o sono tutte a zero, in parti uguali. Le ore negative o
// storte pesano zero. `gg` e `ore` non si toccano: due turni in un giorno
// restano due righe da una giornata ciascuna, perche' e' quello che e'
// successo davvero.
//
// Quello che questa prova difende, in ordine di importanza:
//
//  1. CON UN TURNO AL GIORNO NON CAMBIA NIENTE. E' il caso di quasi tutto
//     l'archivio vero. Un'annata intera, un turno al giorno, quattro tipi di
//     turno a rotazione, ore diverse e importi con i decimali: le cifre
//     attese sono scritte qui sotto a mano (misurate PRIMA della correzione,
//     cioe' i conti che l'utente gia' conosce) e si ricalcolano anche per
//     una strada indipendente dentro la prova. E' la rete che impedisce a
//     questa correzione - o a una futura - di spostare di un centesimo una
//     cifra gia' vista.
//  2. LA SOMMA TORNA. Sommando `tot` su tutti i turni, compreso il mucchio
//     «Senza turno registrato», deve venire esattamente l'incasso dell'anno
//     delle giornate con almeno un incasso. E' l'invariante che il difetto
//     rompeva: una divisione non puo' creare ne' perdere soldi. Si prova su
//     un archivio che mette insieme tutti i casi scomodi (un giorno a due
//     turni, uno a tre, un turno senza incassi, incassi senza turno,
//     incassi con solo un riposo segnato). Il confronto e' con uno scarto
//     minuscolo: le divisioni in virgola mobile non tornano al bit.
//  3. I casi singoli, uno per volta, con le cifre misurate a mano: le
//     proporzioni, le parti uguali quando le ore non ci sono, le ore
//     negative che pesano zero (e a video «0,00 €», non «-0,00 €»), due
//     turni dello stesso tipo che restano una riga sola con due giornate, e
//     i giorni a due o tre turni senza nessun incasso, dove non deve
//     comparire nessun errore ne' nessuna divisione per zero.
//  4. A VIDEO. Con un giorno a due turni, la tabella dentro «Andamento →
//     anno» non deve mostrare - sommando le righe, cioe' «€ a giornata» per
//     «Giorni» - piu' dell'incasso dell'anno; e niente `NaN`, `Infinity`,
//     `undefined` o «-0,00» nella schermata. Si legge dalla tabella vera,
//     disegnata dai comandi veri dell'app, a 320, 390 e 1280 px, di giorno
//     e al buio.
//
// I dati si seminano SEMPRE attorno a oggi: l'annata «normale» del punto 1 e
// i casi che hanno bisogno di piu' giorni stanno nell'anno scorso - un anno
// chiuso, tutto nel passato in qualsiasi giorno si lanci la prova - mentre i
// casi di un giorno solo stanno su oggi. L'orologio e il fuso sono fermi a
// mezzogiorno del giorno vero di Roma, se no fra mezzanotte e l'una la
// pagina (Roma) e la prova (UTC) vedrebbero due «oggi» diversi.
//
// Chromium non e' Safari: le misure di disegno valgono come indizio, il
// carattere di sistema dell'iPhone e' un altro e va guardato sul telefono.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

// L'ORA FERMA: mezzogiorno del giorno vero di Roma.
const GIORNO_ROMA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ORA_FISSA = new Date(GIORNO_ROMA + 'T11:00:00Z');
const OGGI = GIORNO_ROMA;                     // la giornata di oggi, per i casi di un giorno solo
const ANNO = Number(GIORNO_ROMA.slice(0, 4));
const CHIUSO = ANNO - 1;                      // l'anno scorso: chiuso e tutto nel passato

const pad = (x) => String(x).padStart(2, '0');
const TURNI = ['Le otto', 'La notte', 'Spezzato', 'L\'una'];
// Le due righe che costruiscono un archivio: un turno lavorato e n corse
// dello stesso importo in un giorno.
const turno = (tur, d, nome, ore) => tur.push({ id: 't' + tur.length + '-' + d + '-' + nome, data: d, turno: nome, inizio: '08:00', fine: '20:00', ore, lavorato: true, kmTot: 150 });
const riposo = (tur, d, nome) => tur.push({ id: 'r' + tur.length + '-' + d, data: d, turno: nome, inizio: '', fine: '', ore: 0, lavorato: false });
const corse = (rec, d, importo, n = 1) => { for (let i = 0; i < n; i++) rec.push({ id: 'e' + rec.length + '-' + d + '-' + i, data: d, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo, ora: '10:00' }); };

const b = await chromium.launch();

// Un contesto nuovo, i dati in archivio e la pagina ricaricata: i conti
// partono da `localStorage`, come quando l'app si apre davvero.
async function apri({ w = 390, tema = 'chiaro', dati, anno } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(ORA_FISSA);
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.goto(APP);
  await p.evaluate(({ tema, dati }) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', tema);
    // L'occhio aperto: qui si leggono gli importi a video.
    localStorage.setItem('taxi_incasso_visibile', 'si');
    localStorage.setItem('taxi_records', JSON.stringify(dati.rec));
    localStorage.setItem('taxi_shifts', JSON.stringify(dati.tur));
  }, { tema, dati });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  if (anno) await p.evaluate((a) => cambiaAnno(String(a)), anno);
  await p.waitForTimeout(150);
  return { p, ctx };
}

// Le righe di `listaTurni`, come le calcola l'app.
const listaTurni = (p) => p.evaluate(() => statsRendimento().listaTurni.map(t => ({
  nome: t.nome, gg: t.gg, tot: t.tot, ore: t.ore,
  perGg: t.perGg, perOra: t.perOra, corseGg: t.corseGg, perCorsa: t.perCorsa
})));
const trova = (lista, nome) => lista.find(t => t.nome === nome) || null;
// Gli importi sono divisioni: si confrontano con uno scarto minuscolo, mai
// con l'uguaglianza esatta (la virgola mobile non e' associativa).
const SCARTO = 1e-9;
const vicino = (a, bb, eps = SCARTO) => Number.isFinite(a) && Math.abs(a - bb) <= eps;
const somma = (lista) => lista.reduce((s, t) => s + t.tot, 0);
const f2 = (x) => Number(x).toFixed(2);

// La tabella a video: si trova dall'etichetta che porta in testa, non da una
// classe di Tailwind che domani puo' cambiare.
const TROVA_BLOCCO = `(titolo) => {
  const et = [...document.querySelectorAll('#main-container p')]
    .find(x => x.innerText.trim().toLowerCase() === titolo);
  return et ? et.parentElement : null;
}`;
const tabellaTurni = (p) => p.evaluate((t) => {
  const blocco = eval(t)('per tipo di turno');
  const tb = blocco && blocco.querySelector('table tbody');
  if (!tb) return null;
  const pul = (e) => e.innerText.trim().replace(/[  ]/g, ' ');
  return [...tb.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('td')].map(pul));
}, TROVA_BLOCCO);
const testo = (p) => p.evaluate(() => document.getElementById('main-container').innerText.replace(/[  ]/g, ' '));
const apriResa = (p) => p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('anno'); });
// «1.234,56 €» letto come numero: la cifra che l'utente vede, non quella che
// l'app ha in pancia.
const numeroIt = (s) => {
  const t = String(s).replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.');
  return parseFloat(t);
};

// ==================================================================
// 1. UN TURNO AL GIORNO: LE CIFRE NON SI MUOVONO
// L'annata «normale»: l'anno scorso, sei giorni al mese, un turno al giorno,
// quattro tipi a rotazione, ore da 6 a 14 e importi coi decimali. Le cifre
// attese sono scritte a mano: sono quelle misurate prima della correzione.
const ATTESO_NORMALE = [
  // nome, gg, tot, ore, perGg, perOra, corseGg, perCorsa
  ['Le otto', 16, 797.37, 142, 49.835625, 5.615281690140845, 1.875, 26.579],
  ['La notte', 16, 1150.04, 206, 71.8775, 5.582718446601942, 2.875, 25.00086956521739],
  ['Spezzato', 16, 1531.57, 190, 95.723125, 8.060894736842107, 3.875, 24.702741935483875],
  ['L\'una', 16, 1941.96, 110, 121.3725, 17.654181818181822, 4.875, 24.89692307692308]
];
function annoNormale() {
  const rec = [], tur = [];
  let i = 0;
  for (let m = 1; m <= 12; m++) for (const g of [3, 8, 13, 18, 23, 28]) {
    const d = CHIUSO + '-' + pad(m) + '-' + pad(g);
    // Una domenica di riposo ogni tanto: non entra nei conti dei turni, ma
    // un archivio senza riposi non somiglia a un archivio vero.
    if (i % 9 === 8) { riposo(tur, d, 'Riposo'); i++; continue; }
    // Ore diverse per tipo di turno (la notte e' lunga, lo spezzato anche) e
    // importi con i decimali: cifre che si muoverebbero subito se qualcuno
    // cominciasse a dividere o a moltiplicare dove non serve.
    turno(tur, d, TURNI[i % 4], [8, 12, 11, 6][i % 4] + (i % 3));
    corse(rec, d, Math.round((13.37 + (i % 23) * 1.11) * 100) / 100, 1 + ((i % 4) + (i % 3)));
    i++;
  }
  return { rec, tur };
}
// La stessa tabella per una strada indipendente, qui nella prova: con un
// turno al giorno ogni giornata appartiene tutta al suo turno, e non c'e'
// niente da dividere. Serve a non leggere soltanto cifre congelate.
function attesoAMano(dati) {
  const perData = {};
  dati.rec.forEach(r => {
    if (r.tipo !== 'ENTRATA' || !String(r.data).startsWith(String(CHIUSO))) return;
    if (!perData[r.data]) perData[r.data] = { tot: 0, n: 0 };
    perData[r.data].tot += r.importo; perData[r.data].n++;
  });
  const per = {};
  dati.tur.filter(t => t.lavorato !== false && String(t.data).startsWith(String(CHIUSO))).forEach(t => {
    const g = perData[t.data] || { tot: 0, n: 0 };
    const k = t.turno;
    if (!per[k]) per[k] = { nome: k, gg: 0, tot: 0, n: 0, ore: 0 };
    per[k].gg++; per[k].tot += g.tot; per[k].n += g.n; per[k].ore += Number(t.ore);
  });
  return Object.values(per).map(v => ({
    nome: v.nome, gg: v.gg, tot: v.tot, ore: v.ore,
    perGg: v.tot / v.gg, perOra: v.ore ? v.tot / v.ore : 0,
    corseGg: v.n / v.gg, perCorsa: v.n ? v.tot / v.n : 0
  }));
}

await caso('1. un turno al giorno: le cifre restano quelle di prima', async () => {
  const dati = annoNormale();
  const { p, ctx } = await apri({ dati, anno: CHIUSO });
  const lista = await listaTurni(p);
  console.log('    (anno ' + CHIUSO + ': ' + dati.tur.length + ' turni, ' + dati.rec.length + ' movimenti)');
  lista.forEach(t => console.log(`    ${t.nome.padEnd(10)} gg=${t.gg} tot=${t.tot} ore=${t.ore} perGg=${t.perGg} perOra=${t.perOra} corseGg=${t.corseGg} perCorsa=${t.perCorsa}`));
  c('quattro tipi di turno, uno per riga', lista.length === 4, lista.map(t => t.nome));
  for (const [nome, gg, tot, ore, perGg, perOra, corseGg, perCorsa] of ATTESO_NORMALE) {
    const t = trova(lista, nome);
    if (!t) { c(`la riga di «${nome}» c'e'`, false, lista.map(x => x.nome)); continue; }
    c(`«${nome}»: gg ${gg} e ore ${ore} (il difetto non li tocca, ma una divisione sbagliata si vedrebbe anche qui)`,
      t.gg === gg && vicino(t.ore, ore), [t.gg, t.ore]);
    c(`«${nome}»: tot ${f2(tot)} €, € a giornata ${f2(perGg)}, € all'ora ${f2(perOra)}`,
      vicino(t.tot, tot, 1e-6) && vicino(t.perGg, perGg, 1e-9) && vicino(t.perOra, perOra, 1e-9), [t.tot, t.perGg, t.perOra]);
    c(`«${nome}»: corse a giornata ${corseGg.toFixed(4)} e € a corsa ${f2(perCorsa)}`,
      vicino(t.corseGg, corseGg, 1e-9) && vicino(t.perCorsa, perCorsa, 1e-9), [t.corseGg, t.perCorsa]);
  }
  // La stessa tabella ricalcolata nella prova, senza passare dal codice
  // dell'app: con un turno al giorno deve coincidere campo per campo.
  const mano = attesoAMano(dati);
  const diff = [];
  mano.forEach(a => {
    const t = trova(lista, a.nome);
    if (!t) return diff.push(a.nome + ' manca');
    for (const k of ['gg', 'tot', 'ore', 'perGg', 'perOra', 'corseGg', 'perCorsa'])
      if (!vicino(t[k], a[k], 1e-9)) diff.push(`${a.nome}.${k}: app ${t[k]} vs prova ${a[k]}`);
  });
  c('la stessa tabella ricalcolata nella prova coincide campo per campo', !diff.length, diff);
  // E la somma torna all'incasso dell'anno anche qui.
  const atteso = dati.rec.reduce((s, r) => s + r.importo, 0);
  c(`la somma dei turni e' l'incasso dell'anno (${f2(atteso)} €)`, vicino(somma(lista), atteso, 1e-6), [somma(lista), atteso]);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
// 2. LA SOMMA TORNA: TUTTI I CASI SCOMODI INSIEME
// Un archivio con dentro tutto quello che puo' capitare in una giornata, e
// l'unica domanda che conta: la divisione non crea e non perde soldi.
function archivioMisto() {
  const rec = [], tur = [];
  const d = (m, g) => CHIUSO + '-' + pad(m) + '-' + pad(g);
  // giornate normali, un turno al giorno
  for (let k = 0; k < 10; k++) { const x = d(2, 1 + k); turno(tur, x, TURNI[k % 4], 8 + (k % 3)); corse(rec, x, 23.45 + k, 1 + (k % 4)); }
  // un giorno a DUE turni
  turno(tur, d(3, 10), 'Le otto', 6); turno(tur, d(3, 10), 'La notte', 4); corse(rec, d(3, 10), 12.5, 8);
  // un giorno a TRE turni
  turno(tur, d(4, 7), 'Le otto', 3); turno(tur, d(4, 7), 'La notte', 5); turno(tur, d(4, 7), 'Spezzato', 4);
  corse(rec, d(4, 7), 13.33, 9);
  // un giorno di turno SENZA incassi
  turno(tur, d(5, 2), 'Le otto', 8);
  // due turni in un giorno senza incassi
  turno(tur, d(5, 20), 'Spezzato', 7); turno(tur, d(5, 20), 'L\'una', 5);
  // una giornata con incassi e NESSUN turno registrato
  corse(rec, d(6, 15), 45.9, 2);
  // una giornata con incassi e SOLO un riposo segnato
  riposo(tur, d(7, 4), 'Ferie'); corse(rec, d(7, 4), 15.75, 1);
  // due turni dello stesso tipo nello stesso giorno
  turno(tur, d(8, 11), 'Spezzato', 8); turno(tur, d(8, 11), 'Spezzato', 2); corse(rec, d(8, 11), 11.11, 3);
  // due turni a zero ore
  turno(tur, d(9, 9), 'Le otto', 0); turno(tur, d(9, 9), 'La notte', 0); corse(rec, d(9, 9), 22.5, 4);
  return { rec, tur };
}

await caso('2. la somma dei turni e\' esattamente l\'incasso dell\'anno', async () => {
  const dati = archivioMisto();
  const { p, ctx } = await apri({ dati, anno: CHIUSO });
  const lista = await listaTurni(p);
  lista.forEach(t => console.log(`    ${t.nome.padEnd(24)} gg=${t.gg} tot=${t.tot.toFixed(6)} ore=${t.ore}`));
  const atteso = dati.rec.reduce((s, r) => s + r.importo, 0);
  const tot = somma(lista);
  console.log('    somma dei turni = ' + tot.toFixed(10) + ' · incasso dell\'anno = ' + atteso.toFixed(10) + ' · scarto = ' + (tot - atteso).toExponential(3));
  c(`la somma di «tot», mucchio «Senza turno registrato» compreso, e' l'incasso dell'anno (${f2(atteso)} €)`,
    vicino(tot, atteso, 1e-6), { somma: tot, atteso });
  c('c\'e\' il mucchio «Senza turno registrato» con la giornata senza turno e quella di solo riposo',
    !!trova(lista, 'Senza turno registrato') && trova(lista, 'Senza turno registrato').gg === 2,
    lista.map(t => [t.nome, t.gg]));
  c('nessun «tot» negativo e nessuna cifra marcia', lista.every(t => Number.isFinite(t.tot) && t.tot >= 0 && Number.isFinite(t.perGg) && Number.isFinite(t.perOra) && Number.isFinite(t.corseGg) && Number.isFinite(t.perCorsa)), lista);
  // E le corse: la divisione vale anche per il conto delle corse.
  const corseTot = lista.reduce((s, t) => s + t.corseGg * t.gg, 0);
  const corseAttese = dati.rec.length;
  c(`anche le corse tornano (${corseAttese})`, vicino(corseTot, corseAttese, 1e-6), [corseTot, corseAttese]);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
// 3. I CASI SINGOLI, UNO PER VOLTA
// Un giorno solo - oggi - con dentro la situazione da misurare. Le cifre
// attese sono quelle calcolate a mano.
async function casoGiorno(titolo, tur, rec, attese, extra) {
  await caso(titolo, async () => {
    const { p, ctx } = await apri({ dati: { rec, tur } });
    const lista = await listaTurni(p);
    lista.forEach(t => console.log(`    ${t.nome.padEnd(16)} gg=${t.gg} tot=${t.tot.toFixed(4)} ore=${t.ore} perGg=${t.perGg.toFixed(4)} perOra=${t.perOra.toFixed(4)} corseGg=${t.corseGg.toFixed(4)} perCorsa=${t.perCorsa.toFixed(4)}`));
    c('tante righe quanti i tipi di turno attesi (' + attese.length + ')', lista.length === attese.length, lista.map(t => t.nome));
    for (const a of attese) {
      const t = trova(lista, a.nome);
      if (!t) { c(`la riga di «${a.nome}» c'e'`, false, lista.map(x => x.nome)); continue; }
      for (const k of Object.keys(a)) {
        if (k === 'nome') continue;
        c(`«${a.nome}» · ${k} = ${typeof a[k] === 'number' ? a[k].toFixed(4) : a[k]}`, vicino(t[k], a[k], 1e-9), { avuto: t[k], atteso: a[k] });
      }
    }
    const atteso = rec.reduce((s, r) => s + r.importo, 0);
    c(`la somma dei turni e' l'incasso del giorno (${f2(atteso)} €)`, vicino(somma(lista), atteso, 1e-9), [somma(lista), atteso]);
    c('nessun errore JS', !p.errori.length, p.errori);
    if (extra) await extra(p);
    await ctx.close();
  });
}

{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 6); turno(tur, OGGI, 'La notte', 4); corse(rec, OGGI, 12.5, 8);
  await casoGiorno('3. due turni lo stesso giorno, 6 h + 4 h, 100 € in 8 corse: 60 € e 4,8 corse al primo, 40 € e 3,2 al secondo', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 60, ore: 6, perGg: 60, perOra: 10, corseGg: 4.8, perCorsa: 12.5 },
    { nome: 'La notte', gg: 1, tot: 40, ore: 4, perGg: 40, perOra: 10, corseGg: 3.2, perCorsa: 12.5 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 3); turno(tur, OGGI, 'La notte', 5); turno(tur, OGGI, 'Spezzato', 4);
  corse(rec, OGGI, 40, 3);
  await casoGiorno('4. tre turni lo stesso giorno, 3 + 5 + 4 h, 120 € in 9 corse: 30 / 50 / 40 €', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 30, ore: 3, perGg: 30, perOra: 10, corseGg: 0.75 },
    { nome: 'La notte', gg: 1, tot: 50, ore: 5, perGg: 50, perOra: 10, corseGg: 1.25 },
    { nome: 'Spezzato', gg: 1, tot: 40, ore: 4, perGg: 40, perOra: 10, corseGg: 1 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 0); turno(tur, OGGI, 'La notte', 0); corse(rec, OGGI, 22.5, 4);
  await casoGiorno('5. due turni a ZERO ore, 90 €: parti uguali, 45 € a testa, nessuna divisione per zero', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 45, ore: 0, perGg: 45, perOra: 0, corseGg: 2 },
    { nome: 'La notte', gg: 1, tot: 45, ore: 0, perGg: 45, perOra: 0, corseGg: 2 }
  ]);
}
{
  // Il caso che capita DAVVERO: le ore del secondo turno lasciate vuote, cioe'
  // zero, accanto a un turno con le ore scritte. Non e' «parti uguali»: le ore
  // su cui pesare ci sono, e un turno a zero ore pesa zero. E' l'unica scelta
  // di significato della correzione che nessun'altra misura fissava.
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 8); turno(tur, OGGI, 'La notte', 0); corse(rec, OGGI, 25, 4);
  await casoGiorno('6bis. 8 ore e ZERO ore, 100 €: prende tutto chi le ore ce le ha', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 100, ore: 8, perGg: 100, perOra: 12.5, corseGg: 4 },
    { nome: 'La notte', gg: 1, tot: 0, ore: 0, perGg: 0, perOra: 0, corseGg: 0 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 'abc');
  tur.push({ id: 'tsenzaore', data: OGGI, turno: 'La notte', inizio: '08:00', fine: '20:00', lavorato: true });
  corse(rec, OGGI, 15, 2);
  await casoGiorno('6. ore «abc» e campo «ore» mancante, 30 €: parti uguali', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 15, perGg: 15, corseGg: 1 },
    { nome: 'La notte', gg: 1, tot: 15, perGg: 15, corseGg: 1 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', -4); turno(tur, OGGI, 'La notte', 8); corse(rec, OGGI, 35, 2);
  await casoGiorno('7. ore NEGATIVE (-4 h) e 8 h, 70 €: il negativo pesa zero, l\'altro prende tutto', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 0, ore: -4, perGg: 0, corseGg: 0 },
    { nome: 'La notte', gg: 1, tot: 70, ore: 8, perGg: 70, perOra: 8.75, corseGg: 2, perCorsa: 35 }
  ], async (p) => {
    // A video quello zero non deve diventare «-0,00 €»: tot/ore con ore
    // negative fa «meno zero», e formatCurrency lo stamperebbe col segno.
    await apriResa(p); await p.waitForTimeout(300);
    const t = await testo(p);
    c('a video nessun «-0,00»', !/-\s?0,00/.test(t), (t.match(/.{0,30}-\s?0,00.{0,10}/) || [])[0]);
    const righe = await tabellaTurni(p);
    const riga = (righe || []).find(r => r[0] === 'Le otto');
    c('la riga di «Le otto» a video dice 0,00 € a giornata', riga && /^0,00 €$/.test(riga[4]), riga);
  });
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 8); turno(tur, OGGI, 'Le otto', 2); corse(rec, OGGI, 25, 2);
  await casoGiorno('8. due turni dello STESSO tipo (8 h + 2 h), 50 €: una riga sola, 2 giornate, 50 € in tutto', tur, rec, [
    { nome: 'Le otto', gg: 2, tot: 50, ore: 10, perGg: 25, perOra: 5, corseGg: 1, perCorsa: 25 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 6); turno(tur, OGGI, 'La notte', 4);
  await casoGiorno('9. due turni e NESSUN incasso: tutto a zero, nessun errore', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 0, ore: 6, perGg: 0, perOra: 0, corseGg: 0, perCorsa: 0 },
    { nome: 'La notte', gg: 1, tot: 0, ore: 4, perGg: 0, perOra: 0, corseGg: 0, perCorsa: 0 }
  ]);
}
{
  const tur = [], rec = [];
  turno(tur, OGGI, 'Le otto', 0); turno(tur, OGGI, 'La notte', 0); turno(tur, OGGI, 'Spezzato', 0);
  await casoGiorno('10. tre turni a zero ore e nessun incasso: tutto a zero, nessuna divisione per zero', tur, rec, [
    { nome: 'Le otto', gg: 1, tot: 0, ore: 0, perGg: 0, perOra: 0, corseGg: 0, perCorsa: 0 },
    { nome: 'La notte', gg: 1, tot: 0, ore: 0, perGg: 0, perOra: 0, corseGg: 0, perCorsa: 0 },
    { nome: 'Spezzato', gg: 1, tot: 0, ore: 0, perGg: 0, perOra: 0, corseGg: 0, perCorsa: 0 }
  ]);
}

// ==================================================================
// 11. A VIDEO: LA TABELLA NON MOSTRA PIU' SOLDI DI QUELLI INCASSATI
// Si legge la tabella vera, disegnata dai comandi veri dell'app, e si
// rifanno le somme dalle cifre scritte nelle celle: «€ a giornata» per
// «Giorni» e' l'incasso attribuito a quel turno. Col difetto in piedi la
// somma delle righe superava l'incasso dell'anno - ed era proprio la cifra
// che finiva sul foglio stampato.
function archivioVideo() {
  const rec = [], tur = [];
  // Qualche giornata normale nei giorni appena passati, perche' la tabella
  // abbia piu' righe. Se oggi e' a inizio gennaio i giorni di prima stanno
  // nell'anno scorso e qui non servono: si saltano, e restano le due righe
  // del giorno doppio - che sono quelle che la misura guarda.
  for (let k = 1; k <= 6; k++) {
    const dt = new Date(OGGI + 'T12:00:00Z');
    dt.setUTCDate(dt.getUTCDate() - k);
    const x = dt.toISOString().slice(0, 10);
    if (Number(x.slice(0, 4)) !== ANNO) break;
    turno(tur, x, TURNI[k % 4], 9); corse(rec, x, 30.25, 2);
  }
  // e il giorno a due turni, oggi
  turno(tur, OGGI, 'Le otto', 6); turno(tur, OGGI, 'La notte', 4);
  corse(rec, OGGI, 12.5, 8);
  return { rec, tur };
}

for (const [w, tema] of [[320, 'chiaro'], [390, 'scuro'], [1280, 'chiaro']]) {
  await caso(`11. a video a ${w} px ${tema}: le righe sommate non superano l'incasso dell'anno`, async () => {
    const dati = archivioVideo();
    const { p, ctx } = await apri({ w, tema, dati });
    await apriResa(p); await p.waitForTimeout(350);
    const righe = await tabellaTurni(p);
    c('la tabella «Per tipo di turno» e\' a video', !!(righe && righe.length), righe);
    const atteso = dati.rec.reduce((s, r) => s + r.importo, 0);
    if (righe && righe.length) {
      righe.forEach(r => console.log('    ' + r.slice(0, 6).join(' | ')));
      // «€ a giornata» x «Giorni»: l'incasso che la tabella attribuisce a
      // quel turno, letto dalle celle e non dai conti.
      const sommaVideo = righe.reduce((s, r) => s + numeroIt(r[4]) * Number(r[1]), 0);
      // A video gli importi sono arrotondati al centesimo: la somma puo'
      // scostarsi di mezzo centesimo per giornata, non di piu'.
      const tolleranza = 0.005 * righe.reduce((s, r) => s + Number(r[1]), 0) + 0.01;
      console.log('    somma letta a video = ' + sommaVideo.toFixed(2) + ' € · incasso dell\'anno = ' + atteso.toFixed(2) + ' €');
      c(`sommando le righe a video non esce piu' dell'incasso dell'anno (${f2(atteso)} €)`,
        Number.isFinite(sommaVideo) && sommaVideo <= atteso + tolleranza, { sommaVideo, atteso, tolleranza });
      c('e nemmeno di meno: la divisione non perde soldi', sommaVideo >= atteso - tolleranza, { sommaVideo, atteso, tolleranza });
      const due = righe.filter(r => r[0] === 'Le otto' || r[0] === 'La notte');
      c('le due righe del giorno doppio ci sono tutte e due', due.length === 2, righe.map(r => r[0]));
    }
    const t = await testo(p);
    c('nessun «NaN», «Infinity», «undefined» nella schermata', !/NaN|Infinity|undefined/.test(t), (t.match(/.{0,30}(NaN|Infinity|undefined).{0,30}/) || [])[0]);
    c('nessun «-0,00» nella schermata', !/-\s?0,00/.test(t), (t.match(/.{0,30}-\s?0,00.{0,10}/) || [])[0]);
    c('nessun errore JS', !p.errori.length, p.errori);
    await ctx.close();
  });
}

console.log(`\n${ok} controlli passati` + (ko.length ? `  *** ${ko.length} FALLITI: ${ko.join(' | ')} ***` : ''));
await b.close();
