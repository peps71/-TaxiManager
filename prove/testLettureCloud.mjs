// POCHE LETTURE DAL CLOUD (versione 199)
// Il 21 e il 22 dicembre 2026 il Cloud si e' fermato: finite le 50.000
// letture gratuite del giorno. A ogni apertura da zero l'app rileggeva tutto
// l'archivio. Ora, dopo una lettura intera, per una settimana ascolta solo le
// righe recenti. Questa prova difende il risparmio e, soprattutto, che non
// si perda e non resti indietro niente:
//  - quante letture costano la prima apertura e le successive;
//  - le righe vecchie restano sul telefono, anche se l'elenco non le ha;
//  - una riga tolta sul Mac sparisce, una spostata a una data vecchia no;
//  - righe vecchie aggiunte o tolte sul Mac si vedono dal conto, gli importi
//    corretti dalla somma, il resto entro la settimana o col tasto;
//  - corse senza campo, disco pieno, uscita, altro account, archivio azzerato.
// Cloud finto di prove/_finto/: quello vero non si tocca.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const FINTO = join(RADICE, 'prove', '_finto');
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
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0]); }
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
await ctx.route(/^https?:\/\//, r => r.abort());
for (const [n, f] of [['firebase-app.js', 'app.js'], ['firebase-auth.js', 'auth.js'], ['firebase-firestore.js', 'firestore.js']])
  await ctx.route('**/firebasejs/11.6.1/' + n, r => r.fulfill({ contentType: 'application/javascript', body: readFileSync(join(FINTO, f), 'utf8') }));
const p = await ctx.newPage();
const erroriJS = []; p.on('pageerror', e => erroriJS.push(String(e.message || e)));
p.on('dialog', d => d.accept());
await p.addInitScript(() => {
  const vero = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if ((Storage.prototype.getItem.call(this, '__pieni') || '').split(',').includes(k)) throw new DOMException('quota', 'QuotaExceededError');
    return vero.call(this, k, v);
  };
});
const VUOTA = 'file://' + join(RADICE, 'prove', 'LEGGIMI.md');
const ADESSO = new Date('2026-12-22T12:00:00+01:00').getTime();
const ora = (ore) => p.clock.setFixedTime(new Date(ADESSO + ore * 3600000));
const apri = async () => {
  await p.goto(APP);
  await p.waitForFunction(() => window.moduloFirebaseVivo === true && window.__authFatto === true, null, { timeout: 15000 });
  await p.waitForTimeout(600);
};
// Il Mac: scrive sul Cloud mentre il telefono e' chiuso (una pagina senza l'app).
const chiusa = async (fn, x) => { await p.goto(VUOTA); return p.evaluate(fn, x); };
const BASE = 'artifacts/taximanager-2026/users/u1/';
const corsa = (id, data, importo = 10, altro = {}) => ({ id, data, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo, ora: '09:00', ...altro });
const turno = (id, data) => ({ id, data, turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12, km: 100, lavorato: true });
// 300 corse vecchie, 40 del mese scorso, 10 degli ultimi giorni; 60 turni.
const giorno = (indietro) => new Date(ADESSO - indietro * 86400000).toISOString().slice(0, 10);
const CORSE = [
  ...Array.from({ length: 300 }, (_, i) => corsa('v' + i, giorno(60 + i))),
  ...Array.from({ length: 40 }, (_, i) => corsa('m' + i, '2026-11-' + String(1 + i % 28).padStart(2, '0'))),
  ...Array.from({ length: 10 }, (_, i) => corsa('r' + i, giorno(i % 5)))
];
const TURNI = [...Array.from({ length: 55 }, (_, i) => turno('tv' + i, giorno(60 + i))), ...Array.from({ length: 5 }, (_, i) => turno('tr' + i, giorno(i + 1)))];
const semina = async (corse = CORSE, turni = TURNI) => {
  await ora(0);
  await chiusa(({ B, corse, turni }) => {
    localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    const o = {}; corse.forEach(x => { o[B + 'taxi_records/' + x.id] = x; }); turni.forEach(x => { o[B + 'taxi_shifts/' + x.id] = x; });
    localStorage.setItem('__cloud', JSON.stringify(o));
  }, { B: BASE, corse, turni });
};
// ops: [id, riga o null] sulle corse del Cloud
const dalMac = (ops) => chiusa(({ B, ops }) => {
  const o = JSON.parse(localStorage.__cloud);
  ops.forEach(([id, x]) => { if (x) o[B + 'taxi_records/' + id] = x; else delete o[B + 'taxi_records/' + id]; });
  localStorage.__cloud = JSON.stringify(o);
}, { B: BASE, ops });
const stato = () => p.evaluate(() => ({
  n: dailyRecords.length, t: shifts.length, disco: JSON.parse(localStorage.taxi_records || '[]').length,
  letture: window.__letture, ascolti: window.__ascoltati.filter(x => /taxi_(records|shifts)/.test(x)), note: JSON.parse(localStorage.taxi_letture_cloud || 'null'),
  scritte: window.__scritture.filter(x => /taxi_(records|shifts)/.test(x[1]))
}));
const riga = (id) => p.evaluate((id) => dailyRecords.find(r => r.id === id) || null, id);
const uguali = () => p.evaluate((B) => {
  const o = JSON.parse(localStorage.__cloud);
  const su = Object.keys(o).filter(k => k.startsWith(B + 'taxi_records/')).map(k => JSON.stringify(Object.entries(o[k]).sort())).sort().join();
  return su === dailyRecords.map(r => JSON.stringify(Object.entries(r).sort())).sort().join();
}, BASE);
const intere = (s) => s.ascolti.filter(x => !x.includes(' ')).length;

await caso('quanto costa aprire', async () => {
  await semina(); await apri();
  let s = await stato();
  c('la prima volta legge tutto', s.n === 350 && s.t === 60 && s.letture >= 410 && intere(s) === 2, s);
  c('e poi passa ai recenti', s.ascolti.includes('taxi_records data>=2026-12-14'), s.ascolti);
  await ora(1); await apri(); s = await stato();
  c(`riaperta dopo un'ora: ${s.letture} letture, archivio intero sul telefono`, s.letture < 40 && s.n === 350 && s.t === 60 && s.disco === 350 && intere(s) === 0, s);
  c('ascolta gli ultimi otto giorni', s.ascolti.includes('taxi_records data>=2026-12-14') && s.ascolti.includes('taxi_shifts data>=2026-12-14'), s.ascolti);
  c('non riscrive niente sul Cloud', s.scritte.length === 0, s.scritte.slice(0, 3));
  await ora(4); await apri(); s = await stato();
  c(`dopo quattro ore ancora otto giorni: ${s.letture} letture`, s.ascolti.every(x => x.includes('2026-12-14')) && s.letture < 40, s.ascolti);
  await ora(24.5); await apri(); s = await stato();
  c(`dopo un giorno dal primo del mese scorso: ${s.letture} letture, non tutto`, s.ascolti.includes('taxi_records data>=2026-11-01') && s.letture < 120 && intere(s) === 0 && s.n === 350, s);
  c('...e poi si stringe agli otto giorni', s.ascolti[s.ascolti.length - 1].includes('2026-12-15'), s.ascolti);
  await ora(25); await apri(); s = await stato();
  c('...e per un giorno resta li\'', s.ascolti.every(x => x.includes('2026-12-15')), s.ascolti);
  await ora(24 * 7 + 1); await apri(); s = await stato();
  c('dopo una settimana rilegge tutto', intere(s) === 2 && s.n === 350, s.ascolti);
  c('telefono e Cloud uguali', await uguali());
});

await caso('quello che cambia sul Mac, a telefono chiuso', async () => {
  await semina(); await apri(); await ora(1);
  await dalMac([['r0', corsa('r0', giorno(0), 99)], ['r1', null], ['r2', corsa('r2', '2026-01-10', 33)], ['nuova', corsa('nuova', giorno(1), 7)]]);
  await apri();
  c('corretta: arriva', (await riga('r0')).importo === 99);
  c('tolta: sparisce', (await riga('r1')) === null);
  c('nuova: arriva', (await riga('nuova')) !== null);
  c('spostata a gennaio: resta, con la data nuova', ((await riga('r2')) || {}).data === '2026-01-10', await riga('r2'));
  c('telefono e Cloud uguali, anche sul disco', await uguali() && (await stato()).disco === 350, await stato());

  // una vecchia portata a oggi: non deve restare doppia
  await dalMac([['v5', corsa('v5', giorno(0), 5)]]); await ora(1.2); await apri();
  c('vecchia spostata a oggi: una sola, con la data nuova', await uguali(), await riga('v5'));

  await dalMac([['v7', null]]); await ora(1.5); await apri();
  let s = await stato();
  c('vecchia tolta: il conto non torna e rilegge tutto', (await riga('v7')) === null && await uguali() && s.ascolti.includes('taxi_records'), s.ascolti);
  c('solo le corse, non i turni', !s.ascolti.includes('taxi_shifts'), s.ascolti);
  await dalMac([['vv', corsa('vv', '2026-02-02', 8)]]); await ora(2); await apri();
  c('vecchia aggiunta: arriva subito', (await riga('vv')) !== null && await uguali());

  await dalMac([['v9', corsa('v9', giorno(69), 77)]]); await ora(2.5); await apri(); await p.waitForTimeout(3400);
  c('vecchia con l\'importo corretto: la somma non torna e arriva', (await riga('v9')).importo === 77 && await uguali());
  await dalMac([['v9', corsa('v9', giorno(69), 77, { metodo: 'Contanti' })]]); await ora(2.8); await apri(); await p.waitForTimeout(3400);
  c('vecchia a cui cambia solo il pagamento: per ora no (il limite dichiarato)', (await riga('v9')).metodo === 'POS' && intere(await stato()) === 0);
  await p.evaluate(() => switchTab('cloud')); await p.waitForTimeout(200);
  await p.locator('button[onclick="rileggiTutto()"]').click(); await p.waitForTimeout(400);
  c('col tasto «Rileggi tutto dal Cloud» arriva', (await riga('v9')).metodo === 'Contanti' && await uguali());
  s = await stato();
  c('e poi torna ai recenti', s.ascolti[s.ascolti.length - 1].includes('data>='), s.ascolti);
});

await caso('ad app aperta', async () => {
  await semina(); await apri(); await ora(1); await apri();
  const vivo = (ops) => p.evaluate(async ({ B, ops }) => {
    const o = JSON.parse(localStorage.__cloud);
    ops.forEach(([id, x]) => { if (x) o[B + 'taxi_records/' + id] = x; else delete o[B + 'taxi_records/' + id]; });
    localStorage.__cloud = JSON.stringify(o); window.__tornaRete(); await new Promise(r => setTimeout(r, 300));
  }, { B: BASE, ops });
  await vivo([['r3', null], ['r4', corsa('r4', giorno(0), 44)]]);
  c('tolta e corretta sul Mac: subito', (await riga('r3')) === null && (await riga('r4')).importo === 44 && await uguali());
  await p.evaluate(() => { localStorage.__getDocMuto = '1'; });
  await vivo([['r5', null]]);
  c('se il Cloud non risponde sulla riga, la riga resta', (await riga('r5')) !== null);
  await p.evaluate(() => { localStorage.removeItem('__getDocMuto'); });
  await vivo([]);
  c('e alla prima risposta sparisce', (await riga('r5')) === null && await uguali());
  await p.evaluate(() => deleteRecordFromCloud('r6')); await p.waitForTimeout(200);
  await p.evaluate((x) => saveRecordToCloud(x), corsa('q1', giorno(0), 12)); await p.waitForTimeout(200);
  await p.evaluate(() => deleteRecordFromCloud('v20')); await p.waitForTimeout(300);
  c('scritte e tolte da qui, recenti e vecchie: uguali', await uguali() && (await riga('q1')) !== null && (await riga('v20')) === null);
  // l'app resta aperta oltre il giorno
  await ora(24 * 7 + 2);
  const prima = (await stato()).ascolti.length;
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400);
  c('ripresa dopo una settimana: rilegge tutto', (await stato()).ascolti.slice(prima).includes('taxi_records'), (await stato()).ascolti);
});

await caso('conti che non tornano mai, e il contatore', async () => {
  await semina(); await apri();
  await p.evaluate(() => { localStorage.__sommaStorta = '5'; });
  const viste = [];
  for (const h of [1, 2, 3]) { await ora(h); await dalMac([['nn' + h, corsa('nn' + h, giorno(0), 7 + h)]]); await apri(); await p.waitForTimeout(3400); viste.push(intere(await stato())); }
  c('una somma storta fa rileggere tutto una volta sola, anche riaprendo con corse nuove', viste.join() === '2,0,0', viste);
  await p.evaluate(() => { localStorage.removeItem('__sommaStorta'); }); await ora(4); await apri();
  c('...tornati i conti, l\'appunto si toglie', !(await stato()).note.per.taxi_records.visto, (await stato()).note);
  await dalMac([['v11', corsa('v11', giorno(71), 15)]]); await ora(4.2); await apri();
  await p.evaluate((k) => { const o = JSON.parse(localStorage.__cloud); o[k].importo = 10; localStorage.__cloud = JSON.stringify(o); }, BASE + 'taxi_records/v11'); await p.waitForTimeout(3400);
  c('...una differenza di un momento non fa rileggere niente', intere(await stato()) === 0, (await stato()).ascolti);
  // prima apertura del giorno: mesi, otto giorni e subito il controllo
  await semina(); await apri();
  await dalMac([['v12', corsa('v12', giorno(72), 77)], ['v13', null]]); await ora(25); await apri(); await p.waitForTimeout(300);
  c('prima apertura del giorno: vecchia tolta e vecchia corretta arrivano', (await riga('v13')) === null && (await riga('v12')).importo === 77 && await uguali());
  // due di fila con lo stesso scarto
  await semina(); await apri(); const arrivate = [];
  for (const [h, id, imp] of [[1, 'k1', 9], [2, 'k2', 9]]) { await dalMac([[id, corsa(id, '2026-02-02', imp)]]); await ora(h); await apri(); await p.waitForTimeout(200); arrivate.push(!!(await riga(id))); }
  for (const [h, id] of [[3, 'v15'], [4, 'v16']]) { await dalMac([[id, corsa(id, giorno(60 + Number(id.slice(1))), 15)]]); await ora(h); await apri(); await p.waitForTimeout(3400); arrivate.push((await riga(id)).importo === 15); }
  c('due aggiunte e due correzioni uguali, una alla volta: arrivano tutte', arrivate.every(Boolean) && await uguali(), arrivate);
  // il foglio per il commercialista
  await semina(); await apri(); await ora(2); await apri();
  await p.evaluate(() => switchTab('report')); await p.waitForTimeout(300);
  c('foglio per il commercialista: letto da poco, non rilegge', intere(await stato()) === 0);
  await dalMac([['v14', corsa('v14', giorno(74), 10, { data: '2025-12-31' })]]); await p.evaluate(() => localStorage.setItem('taxi_tab', 'giornata')); await ora(26); await apri();
  await p.evaluate(() => switchTab('report')); await p.waitForTimeout(400);
  c('...oltre un giorno: rilegge, e la data cambiata arriva', intere(await stato()) === 2 && (await riga('v14')).data === '2025-12-31' && await uguali(), (await stato()).ascolti);
  await p.evaluate(() => switchTab('giornata'));
  // ad app aperta: i mesi una volta al giorno
  await semina(); await apri(); await ora(1); await apri();
  await ora(30); const prima = (await stato()).ascolti.length;
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(300);
  const nuovi = (await stato()).ascolti.slice(prima);
  c('ripresa dopo un giorno: i mesi, non tutto, e poi otto giorni', nuovi.includes('taxi_records data>=2026-11-01') && nuovi[nuovi.length - 1].includes('2026-12-15') && nuovi.every(x => x.includes(' ')), nuovi);
  await semina(); await apri();
  const conto = () => p.evaluate(() => JSON.parse(localStorage.taxi_letture_conto || '{}'));
  let k = await conto();
  c('il contatore: tutto l\'archivio', k.giorno === '2026-12-22' && k.per.Movimenti === 350 && k.per.Turni === 60, k);
  await p.evaluate(() => switchTab('cloud')); await p.waitForTimeout(200);
  c('...e si legge nella scheda Cloud', /almeno 410 righe \(Movimenti 350, Turni 60\)/.test(await p.locator('#cloud-letture').innerText()), await p.locator('#cloud-letture').innerText());
  await ora(22); await apri(); k = await conto();
  c('...e alle nove del mattino riparte', k.giorno === '2026-12-23' && k.per.Movimenti < 60, k);
});

await caso('senza campo e disco pieno', async () => {
  await semina(); await apri(); await ora(1);
  await chiusa(() => { localStorage.__offline = '1'; });
  await apri();
  let s = await stato();
  c('aperta senza campo: c\'e\' tutto', s.n === 350 && s.t === 60 && s.disco === 350, s);
  await p.evaluate((x) => { saveRecordToCloud(x); deleteRecordFromCloud('r7'); deleteRecordFromCloud('v30'); }, corsa('senza', giorno(0), 21));
  await p.waitForTimeout(200);
  await chiusa(() => { localStorage.removeItem('__offline'); }); await apri(); await p.waitForTimeout(300);
  c('riaperta col campo: la corsa parte, le tolte si tolgono', (await riga('senza')) !== null && (await riga('r7')) === null && (await riga('v30')) === null && await uguali());

  await chiusa(() => { localStorage.__pieni = 'taxi_records'; });
  await dalMac([['r8', corsa('r8', giorno(0), 88)]]); await apri();
  s = await stato();
  c('disco pieno: a video c\'e\', e la lettura si dimentica', (await riga('r8')).importo === 88 && !(s.note && s.note.per.taxi_records), s.note);
  await chiusa(() => { localStorage.removeItem('__pieni'); }); await apri();
  s = await stato();
  c('alla riapertura rilegge tutto', s.ascolti.includes('taxi_records') && await uguali(), s.ascolti);
});

await caso('archivio vuoto, uscita, altro account', async () => {
  // Il Mac azzera tutto mentre qui l'app e' aperta sui recenti
  await semina(); await apri(); await ora(1); await apri();
  await p.evaluate(async () => { const o = JSON.parse(localStorage.__cloud); Object.keys(o).forEach(k => { if (/taxi_(records|shifts)\//.test(k)) delete o[k]; }); localStorage.__cloud = JSON.stringify(o); window.__tornaRete(); await new Promise(r => setTimeout(r, 500)); });
  let s = await stato();
  c('azzerato sul Mac: si azzera anche qui, e non torna su', s.n === 0 && s.t === 0 && s.scritte.length === 0, { n: s.n, t: s.t, scritte: s.scritte.length });

  // Nessuna riga recente (ferie lunghe): le vecchie non si toccano e non si rimandano
  await semina(CORSE.filter(x => x.id[0] === 'v'), TURNI.filter(x => x.id[1] === 'v')); await apri(); await ora(1); await apri();
  s = await stato();
  c('niente di recente: restano le vecchie, nessuna migrazione', s.n === 300 && s.t === 55 && s.scritte.length === 0 && intere(s) === 0, s);

  // Telefono svuotato fuori dal Cloud, poi una corsa: al rientro torna tutto
  await semina(); await apri();
  await p.evaluate(() => esciDalCloud()); await p.waitForTimeout(200);
  c('uscendo la lettura si dimentica', (await stato()).note === null);
  await p.evaluate(async (x) => { await wipeAllData(); saveRecordToCloud(x); await entraConGoogle(); }, corsa('dopo', giorno(0), 3)); await p.waitForTimeout(900);
  c('al rientro c\'e\' tutto', (await stato()).n >= 350 && (await riga('v1')) !== null, await stato());

  await semina(); await apri();
  await chiusa(() => { localStorage.__uid = 'u2'; const o = JSON.parse(localStorage.__cloud); o['artifacts/taximanager-2026/users/u2/taxi_records/v1'] = { id: 'v1', data: '2026-01-01', tipo: 'ENTRATA', categoria: 'Sua', metodo: 'POS', importo: 500 }; localStorage.__cloud = JSON.stringify(o); });
  await apri(); await p.waitForTimeout(400);
  const u2 = await p.evaluate(() => JSON.parse(localStorage.__cloud)['artifacts/taximanager-2026/users/u2/taxi_records/v1']);
  c('altro account: elenco intero, e la sua riga vecchia vince', u2.importo === 500 && (await riga('v1')).importo === 500 && (await stato()).ascolti[0] === 'taxi_records', u2);
});

await caso('i rilievi della revisione', async () => {
  // 1. una rilettura col server muto non accorcia l'archivio
  await semina(); await apri(); await ora(1); await apri();
  await p.evaluate(() => { localStorage.__muto = '1'; switchTab('cloud'); }); await p.waitForTimeout(200);
  await p.locator('button[onclick="rileggiTutto()"]').click(); await p.waitForTimeout(300);
  let s = await stato();
  c('server muto: archivio intero, in memoria e sul disco', s.n === 350 && s.t === 60 && s.disco === 350, s);
  await p.evaluate(() => { localStorage.removeItem('__muto'); window.__tornaRete(); }); await p.waitForTimeout(300);
  c('poi risponde: uguali', await uguali());

  // 2. tante tolte subito dopo una lettura intera
  await semina(CORSE.concat(Array.from({ length: 30 }, (_, i) => corsa('x' + i, giorno(2))))); await apri();
  await p.evaluate(async (B) => { const o = JSON.parse(localStorage.__cloud); for (let i = 0; i < 25; i++) delete o[B + 'taxi_records/x' + i]; localStorage.__cloud = JSON.stringify(o); window.__tornaRete(); await new Promise(r => setTimeout(r, 400)); }, BASE);
  s = await stato();
  c('25 tolte in un colpo, dentro i dieci minuti: spariscono', s.n === 355 && await uguali(), s.n);

  // 3. nessuna riga recente, azzerato sul Mac: non si riporta su
  await semina(CORSE.filter(x => x.id[0] === 'v'), TURNI.filter(x => x.id[1] === 'v')); await apri(); await ora(1); await apri();
  await p.evaluate(async () => { const o = JSON.parse(localStorage.__cloud); Object.keys(o).forEach(k => { if (/taxi_(records|shifts)\//.test(k)) delete o[k]; }); localStorage.__cloud = JSON.stringify(o); rileggiTutto(); await new Promise(r => setTimeout(r, 400)); });
  s = await stato();
  c('azzerato sul Mac senza recenti: vuoto anche qui, niente riscritto', s.n === 0 && s.t === 0 && s.scritte.length === 0, { n: s.n, t: s.t, scritte: s.scritte.length });

  // 4. corretta sul Mac, poi qui se ne cambia un altro campo
  await semina(); await apri(); await ora(1);
  await dalMac([['v3', corsa('v3', giorno(63), 77)], ['v4', corsa('v4', giorno(64), 88)]]); await apri();
  await p.evaluate(() => persistiRecord({ ...dailyRecords.find(r => r.id === 'v3'), metodo: 'Contanti' })); await p.waitForTimeout(200);
  const su = (id) => p.evaluate((k) => JSON.parse(localStorage.__cloud)[k], BASE + 'taxi_records/' + id);
  let x = await su('v3');
  c('il pagamento cambia e l\'importo del Mac resta', x.importo === 77 && x.metodo === 'Contanti' && (await riga('v3')).importo === 77, x);
  await p.evaluate(() => persistiRecord({ ...dailyRecords.find(r => r.id === 'v4'), importo: 12 })); await p.waitForTimeout(200);
  x = await su('v4');
  c('se cambio proprio l\'importo vale il mio', x.importo === 12, x);
  await p.evaluate(() => { localStorage.__getDocMuto = '1'; return persistiRecord({ ...dailyRecords.find(r => r.id === 'v6'), metodo: 'Buoni' }); }); await p.waitForTimeout(200);
  c('se il Cloud non risponde si salva lo stesso', (await riga('v6')).metodo === 'Buoni');
  await p.evaluate(() => localStorage.removeItem('__getDocMuto'));

  // 5. due finestre
  await semina(); await apri(); await ora(1); await apri();
  const p2 = await ctx.newPage(); await p2.clock.setFixedTime(new Date(ADESSO + 2 * 3600000));
  await p2.goto(APP); await p2.waitForFunction(() => window.__authFatto === true); await p2.waitForTimeout(600);
  await p2.evaluate(async (k) => { const o = JSON.parse(localStorage.__cloud); o[k].importo = 77; localStorage.__cloud = JSON.stringify(o); rileggiTutto(); await new Promise(r => setTimeout(r, 500)); }, BASE + 'taxi_records/v8');
  await p.waitForTimeout(300);
  c('l\'altra finestra rilegge: lo sa anche questa', (await riga('v8')).importo === 77, await riga('v8'));
  await p.evaluate((x) => saveRecordToCloud(x), corsa('w1', giorno(0), 4)); await p.waitForTimeout(200);
  c('e non riscrive il disco con la riga vecchia', await p.evaluate(() => JSON.parse(localStorage.taxi_records).find(r => r.id === 'v8').importo === 77));
  await p2.close();

  // ad app aperta una vecchia tolta si vede alla ripresa, dopo un'ora
  await semina(); await apri(); await ora(1); await apri(); await ora(2.1);
  await p.evaluate(async (k) => { const o = JSON.parse(localStorage.__cloud); delete o[k]; localStorage.__cloud = JSON.stringify(o); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 400)); }, BASE + 'taxi_records/v2');
  c('ripresa dopo un\'ora: vecchia tolta, sparisce', (await riga('v2')) === null && await uguali());
});

await caso('correggere una riga vecchia col Cloud lento', async () => {
  const su = (id, col = 'taxi_records') => p.evaluate((k) => JSON.parse(localStorage.__cloud)[k] || null, BASE + col + '/' + id);
  await semina(); await apri(); await ora(1); await apri();
  await p.evaluate(async () => {
    localStorage.__lento = '700'; const pausa = (ms) => new Promise(r => setTimeout(r, ms));
    alternaVerificaCorsa('v3'); alternaVerificaCorsa('v5'); await pausa(300);
    deleteRecordFromCloud('v5');
    persistiRecord({ ...dailyRecords.find(r => r.id === 'v3'), metodo: 'Contanti' }); await pausa(1300);
  });
  let x = await su('v3');
  c('due ritocchi di fila: restano tutti e due', x.daVerificare === true && x.metodo === 'Contanti', x);
  c('eliminata mentre si salvava: non torna', (await su('v5')) === null && (await riga('v5')) === null);
  const durata = await p.evaluate(async () => { const t0 = performance.now(); await persistiMovimenti(dailyRecords.filter(r => /^v[1-4]\d$/.test(r.id)).map(r => ({ ...r, categoria: 'Nuova' }))); return performance.now() - t0; });
  c('quaranta insieme: una attesa sola', durata < 2500 && (await su('v22')).categoria === 'Nuova', durata);
  await p.evaluate(async () => {
    const fine = persistiMovimenti(dailyRecords.filter(r => /^(v5\d|r[34])$/.test(r.id)).map(r => ({ ...r, categoria: 'Altra' })));
    await new Promise(r => setTimeout(r, 200)); deleteRecordFromCloud('r3');
    saveRecordToCloud({ ...dailyRecords.find(r => r.id === 'r4'), importo: 55 }); await fine; await new Promise(r => setTimeout(r, 200));
  });
  x = await su('r4');
  c('in blocco: eliminata nell\'attesa non torna, corretta resta corretta', (await su('r3')) === null && (await riga('r3')) === null && x.importo === 55 && x.categoria === 'Altra', x);
  // L'app va dietro mentre salva e torna: il controllo sul Cloud resta acceso
  await p.evaluate(async (k) => {
    const o = JSON.parse(localStorage.__cloud); o[k].importo = 88; localStorage.__cloud = JSON.stringify(o);
    const fine = persistiRecord({ ...dailyRecords.find(r => r.id === 'v70'), metodo: 'Contanti' });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange')); await fine; delete document.visibilityState;
    await alternaVerificaCorsa('v71'); await new Promise(r => setTimeout(r, 200));
  }, BASE + 'taxi_records/v71');
  x = await su('v71');
  c('andata dietro e tornata: l\'importo del Mac resta', x.importo === 88 && x.daVerificare === true && (await su('v70')).metodo === 'Contanti', x);
  await p.evaluate(async () => { persistiRecord({ ...dailyRecords.find(r => r.id === 'v60'), importo: 55 }); await new Promise(r => setTimeout(r, 200)); });
  await chiusa(() => localStorage.removeItem('__lento')); await apri(); await p.waitForTimeout(200);
  c('app chiusa durante l\'attesa: la correzione c\'e\'', (await riga('v60')).importo === 55 && (await su('v60')).importo === 55, [await riga('v60'), await su('v60')]);

  // I km messi sul Mac su un turno vecchio, poi il modulo di qui
  for (const [nome, km] of [['senza i campi', {}], ['a null', { kmInizio: null, kmFine: null, kmTot: null }]]) {
    await semina(CORSE, TURNI.map(t => /^tv[34]$/.test(t.id) ? { ...t, ...km } : t)); await apri(); await ora(1);
    await chiusa((B) => { const o = JSON.parse(localStorage.__cloud); ['tv3', 'tv4'].forEach(i => Object.assign(o[B + 'taxi_shifts/' + i], { kmInizio: 1000, kmFine: 1200, kmTot: 200 })); localStorage.__cloud = JSON.stringify(o); }, BASE); await apri();
    const modulo = (id, ore, fine) => p.evaluate(async ([id, ore, fine]) => {
      const campi = [['km-ini-', ''], ['km-fine-', fine], ['ore-edit-', ore]].map(([k, v]) => { const e = document.createElement('input'); e.id = k + id; e.value = v; document.body.appendChild(e); return e; });
      await salvaModificaTurno(id); campi.forEach(e => e.remove());
    }, [id, ore, fine]);
    await modulo('tv3', '9', ''); await modulo('tv4', '12', '1250'); await p.waitForTimeout(200);
    x = await su('tv3', 'taxi_shifts'); const y = await su('tv4', 'taxi_shifts');
    c(`turno ${nome}: cambio le ore, i km del Mac restano`, x.ore === 9 && x.kmInizio === 1000 && x.kmFine === 1200 && x.kmTot === 200, x);
    c(`turno ${nome}: cambio i km fine, il totale si rifa'`, y.kmInizio === 1000 && y.kmFine === 1250 && y.kmTot === 250, y);
  }

  // Due finestre: una corregge, l'altra salva altro
  await semina(); await apri(); await ora(1); await apri();
  const p2 = await ctx.newPage(); await p2.clock.setFixedTime(new Date(ADESSO + 3600000));
  await p2.goto(APP); await p2.waitForFunction(() => window.__authFatto === true); await p2.waitForTimeout(600);
  await p2.evaluate(() => persistiRecord({ ...dailyRecords.find(r => r.id === 'v8'), importo: 77 })); await p2.waitForTimeout(300);
  await p.evaluate((x) => saveRecordToCloud(x), corsa('w2', giorno(0), 4)); await p.waitForTimeout(300); await p2.close();
  await apri();
  c('corretta nell\'altra finestra: resta corretta', (await riga('v8')).importo === 77 && (await riga('w2')) !== null && await uguali(), await riga('v8'));
});

c('nessun errore JS', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`\n${ok} ok, ${ko.length} ko`);
if (ko.length) process.exit(1);
