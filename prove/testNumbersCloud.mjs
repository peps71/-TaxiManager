// L'ELENCO DELLE GIA' MANDATE A NUMBERS PASSA DAL CLOUD (versione 209)
// Il 31 dicembre 2026: mandato tutto l'anno dal Mac, la sera l'iPhone
// riproponeva tutto da gennaio. Qui ci sono due dispositivi veri (due
// archivi separati) e un Cloud finto solo, quello di prove/_finto/, che la
// prova porta dall'uno all'altro. Il Cloud vero non si tocca mai.
// Due errori, e non si equivalgono: una riga che riparte e' un doppione nel
// foglio; una riga segnata e mai mandata e' un buco. Si difendono tutti e due.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + (process.env.APP || join(RADICE, 'index.html'));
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
const VUOTA = 'file://' + join(RADICE, 'prove', 'LEGGIMI.md');
const BASE = 'artifacts/taximanager-2026/users/u1/';
const DOC = BASE + 'numbers/inviate';
const erroriJS = [];
const b = await chromium.launch();

async function dispositivo(nome) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  for (const [n, f] of [['firebase-app.js', 'app.js'], ['firebase-auth.js', 'auth.js'], ['firebase-firestore.js', 'firestore.js']])
    await ctx.route('**/firebasejs/11.6.1/' + n, r => r.fulfill({ contentType: 'application/javascript', body: readFileSync(join(FINTO, f), 'utf8') }));
  const p = await ctx.newPage();
  const d = { nome, p, domande: [], rispondi: true };
  p.on('pageerror', e => erroriJS.push(nome + ': ' + String(e.message || e)));
  p.on('dialog', x => { d.domande.push(x.message()); return d.rispondi ? x.accept() : x.dismiss(); });
  await p.addInitScript(() => {
    const vero = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if ((Storage.prototype.getItem.call(this, '__pieni') || '').split(',').includes(k)) throw new DOMException('quota', 'QuotaExceededError');
      return vero.call(this, k, v);
    };
  });
  await p.clock.setFixedTime(new Date('2026-12-31T20:00:00+01:00'));
  await p.goto(VUOTA);
  return d;
}
const spegni = (d) => d.p.goto(VUOTA);
const accendi = async (d) => {
  d.domande.length = 0; d.rispondi = true;
  await d.p.goto(APP);
  await d.p.waitForFunction(() => window.moduloFirebaseVivo === true && window.__authFatto === true, null, { timeout: 15000 });
  await d.p.evaluate(() => { window.__url = []; window.apriComandoRapido = (u) => window.__url.push(u); });
  await d.p.waitForTimeout(250);
};
const cloudDi = (d) => d.p.evaluate(() => localStorage.__cloud || '{}');
const porta = async (da, a) => { const x = await cloudDi(da); await a.p.evaluate((x) => { localStorage.__cloud = x; if (window.__tornaRete) window.__tornaRete(); }, x); await a.p.waitForTimeout(60); };
const documento = (d) => d.p.evaluate((D) => JSON.parse(localStorage.__cloud || '{}')[D] || null, DOC);
const stato = (d) => d.p.evaluate(() => ({
  corse: [...inviateNumbers()].sort(), spese: [...speseInviateNumbers()].sort(), turni: [...turniInviatiNumbers()].sort(),
  disco: JSON.parse(localStorage.taxi_numbers_inviate || '[]').sort(),
  da: corseDaMandare().map(r => String(r.id)).sort(), appunto: JSON.parse(localStorage.taxi_numbers_cloud || 'null'), controlla: numbersDaControllare()
}));
const manda = (d) => d.p.evaluate(() => { window.__url = []; const r = mandaANumbers(); return { r, righe: window.__url.length ? decodeURIComponent(window.__url[0].split('text=').pop()).split('\n') : [] }; });
const uguale = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const corsa = (id, data) => ({ id, data, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 10, ora: '09:00', note: id });
const spesa = (id, data) => ({ id, data, tipo: 'USCITA', categoria: 'Ristoro', metodo: 'POS', importo: 5, ora: '13:00' });
const turno = (id, data) => ({ id, data, turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12, km: 100, lavorato: true });
const VECCHIE = ['a1', 'a2', 'a3', 'a4', 'a5'];
const RIGHE = [...VECCHIE.map((x, i) => corsa(x, '2026-0' + (i + 1) + '-10')), spesa('s1', '2026-03-10'), corsa('oggi1', '2026-12-31')];
const semina = async (d, { corse = [], spese = [], turni = [], righe = RIGHE, doc = null, altro = {} } = {}) => {
  await spegni(d);
  await d.p.evaluate(({ B, D, corse, spese, turni, righe, doc, t, altro }) => {
    localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    const o = {}; righe.forEach(x => { o[B + 'taxi_records/' + x.id] = x; }); o[B + 'taxi_shifts/t1'] = t;
    if (doc) o[D] = doc;
    localStorage.__cloud = JSON.stringify(o);
    localStorage.taxi_numbers_anno = '"2026"'; localStorage.taxi_numbers_spese_on = 'true'; localStorage.taxi_numbers_turni_on = 'true';
    if (corse.length) localStorage.taxi_numbers_inviate = JSON.stringify(corse);
    if (spese.length) localStorage.taxi_numbers_spese_inviate = JSON.stringify(spese);
    if (turni.length) localStorage.taxi_numbers_turni_inviati = JSON.stringify(turni);
    Object.entries(altro).forEach(([k, v]) => { localStorage[k] = v; });
  }, { B: BASE, D: DOC, corse, spese, turni, righe, doc, t: turno('t1', '2026-03-10'), altro });
};
const mac = await dispositivo('Mac'), tel = await dispositivo('iPhone');
const PIENO = { corse: VECCHIE, spese: ['s1'], turni: ['t1'] };

await caso('il 31 dicembre: tutto l\'anno dal Mac, la sera dall\'iPhone', async () => {
  await semina(mac, PIENO); await semina(tel);
  await accendi(mac);
  let d = await documento(mac), s = await stato(mac);
  c('il Mac porta su l\'elenco che aveva gia\' (nato con la v208)', d && uguale([...d.corse].sort(), VECCHIE) && uguale(d.spese, ['s1']) && uguale(d.turni, ['t1']), d);
  c('e non gli resta niente da spedire', s.appunto && s.appunto.uid === 'u1' && !s.appunto.piu.corse.length && !s.appunto.meno.corse.length, s.appunto);
  c('sul Mac l\'elenco e\' quello di prima', uguale(s.corse, VECCHIE) && uguale(s.da, ['oggi1']), s);
  const x = await cloudDi(mac); await tel.p.evaluate((x) => { localStorage.__cloud = x; }, x);
  await accendi(tel); s = await stato(tel);
  c('sull\'iPhone resta da mandare solo la corsa di oggi', uguale(s.da, ['oggi1']) && uguale(s.disco, VECCHIE), s);
  c('anche spese e turni risultano mandati', uguale(s.spese, ['s1']) && uguale(s.turni, ['t1']), s);
  const m = await manda(tel);
  c('e parte una corsa sola, senza domande', m.r === true && m.righe.filter(r => r.includes(';')).length === 1 && m.righe[0].startsWith('31/12/2026') && tel.domande.length === 0, { m, d: tel.domande });
  await tel.p.evaluate(() => confermaNumbers(true)); await tel.p.waitForTimeout(40);
  d = await documento(tel);
  c('il «si\'» arriva sul Cloud', d.corse.includes('oggi1') && d.corse.length === 6, d);
  await porta(tel, mac); s = await stato(mac);
  c('e il Mac, aperto, non la ripropone', s.da.length === 0 && s.disco.length === 6, s);
  const altre = await mac.p.evaluate(() => window.__scritture.concat([]).map(x => x[1]).filter(x => /numbers/.test(x)));
  c('sul Cloud si scrive solo numbers/inviate, in unione', altre.length > 0 && altre.every(x => x === DOC), altre);
});

await caso('rimettere in coda vale su tutti e due', async () => {
  await tel.p.evaluate(() => rimettiUltimoInvio()); await tel.p.waitForTimeout(40);
  let d = await documento(tel);
  c('la tolta arriva sul Cloud', !d.corse.includes('oggi1') && d.corse.length === 5, d);
  await porta(tel, mac); let s = await stato(mac);
  c('il Mac la rimette da mandare', uguale(s.da, ['oggi1']), s);
  await porta(mac, tel); s = await stato(tel);
  c('e un Mac rimasto indietro non la fa risorgere', uguale(s.da, ['oggi1']), s);
  await mac.p.evaluate(() => dimenticaInviate()); await mac.p.waitForTimeout(40);
  d = await documento(mac);
  c('«Rimetti in coda» svuota le tre liste, e restano liste', uguale([d.corse, d.spese, d.turni], [[], [], []]), d);
  await porta(mac, tel); s = await stato(tel);
  c('e l\'iPhone le ha tutte da mandare', s.da.length === 6 && !s.spese.length && !s.turni.length, s);
});

await caso('senza campo: il «si\'» non si perde', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await tel.p.evaluate(() => { window.__offline = true; localStorage.__offline = '1'; });
  await manda(tel); await tel.p.evaluate(() => confermaNumbers(true)); await tel.p.waitForTimeout(40);
  let s = await stato(tel);
  c('resta segnato fra le cose da spedire', uguale(s.appunto.piu.corse, ['oggi1']) && !s.da.length, s);
  await accendi(tel); s = await stato(tel);
  c('riaperta senza campo: la corsa e\' ancora mandata', !s.da.length && s.controlla === true, s);
  await spegni(tel); await tel.p.evaluate(() => { delete localStorage.__offline; });
  await accendi(tel); s = await stato(tel); const d = await documento(tel);
  c('riaperta col campo: arriva sul Cloud e l\'appunto si vuota', d.corse.includes('oggi1') && !s.appunto.piu.corse.length && !s.da.length, { d, s });
});

await caso('l\'elenco non aggiornato si dice prima di mandare', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await spegni(tel); await tel.p.evaluate(() => { localStorage.__offline = '1'; });
  await accendi(tel); let s = await stato(tel);
  c('la copia in memoria, vuota, non toglie niente', uguale(s.disco, VECCHIE), s);
  tel.rispondi = false; let m = await manda(tel);
  c('chiede, e con «Annulla» non parte niente', tel.domande.length === 1 && /Cloud/.test(tel.domande[0]) && m.r === false && !m.righe.length, { d: tel.domande, m });
  c('e non resta nessuna attesa', await tel.p.evaluate(() => attesaNumbers() === null));
  tel.rispondi = true; m = await manda(tel);
  c('con «OK» parte', m.r === true && m.righe.length >= 1, m);
  await tel.p.evaluate(() => { confermaNumbers(false); window.__tornaRete(); }); await tel.p.waitForTimeout(60);
  tel.domande.length = 0; m = await manda(tel);
  c('tornata la rete non chiede piu\'', m.r === true && tel.domande.length === 0, tel.domande);
});

await caso('l\'iPhone aperto prima del Mac', async () => {
  await semina(tel); await accendi(tel); tel.rispondi = false; const m = await manda(tel);
  c('nessun elenco da nessuna parte: chiede prima di mandare tutto', m.r === false && !m.righe.length && tel.domande.length === 1 && /prima apri TaxiManager/.test(tel.domande[0]), { m, d: tel.domande });
  await semina(mac, PIENO); await accendi(mac); await porta(mac, tel); tel.domande.length = 0; tel.rispondi = true;
  const s = await stato(tel), m2 = await manda(tel);
  c('aperto il Mac, parte solo quello che manca e non chiede', uguale(s.da, ['oggi1']) && m2.r === true && !tel.domande.length, { s, m2 });
});

await caso('ripresa dallo sfondo: il Mac ha mandato mentre l\'iPhone era in tasca', async () => {
  const doc = { corse: ['a1'], spese: ['s1'], turni: ['t1'] };
  await semina(tel, { ...doc, doc }); await accendi(tel);
  // il server cambia e l'ascolto non lo sa: la connessione e' morta
  const cambia = () => tel.p.evaluate(({ D, V }) => { const o = JSON.parse(localStorage.__cloud); o[D] = { corse: V, spese: ['s1'], turni: ['t1'] }; localStorage.__cloud = JSON.stringify(o); }, { D: DOC, V: VECCHIE });
  await cambia(); tel.rispondi = false;
  const m = await tel.p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.__url = []; const r = mandaANumbers(); return { r, n: window.__url.length }; });
  c('un «Manda» svelto chiede prima', m.r === false && m.n === 0 && tel.domande.length === 1 && /controllare sul Cloud/.test(tel.domande[0]), { m, d: tel.domande });
  await tel.p.waitForTimeout(80); let s = await stato(tel);
  c('un attimo dopo l\'elenco e\' quello nuovo, senza piu\' domande', uguale(s.da, ['oggi1']) && s.controlla === false, s);
  await tel.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await tel.p.waitForTimeout(80); s = await stato(tel);
  c('ripresa senza novita\': la spia si riaccende lo stesso', s.controlla === false, s);
});

await caso('l\'iPhone con una riga sola, aperto prima del Mac', async () => {
  await semina(tel, { corse: ['a1'] }); await accendi(tel); tel.rispondi = false; let m = await manda(tel);
  c('chiede anche se qui qualcosa risulta mandato', m.r === false && tel.domande.length === 1 && /nessun altro dispositivo/.test(tel.domande[0]), { m, d: tel.domande });
  await tel.p.evaluate(({ D, V }) => { const o = JSON.parse(localStorage.__cloud); o[D] = { corse: V, spese: ['s1'], turni: ['t1'] }; localStorage.__cloud = JSON.stringify(o); window.__tornaRete(); }, { D: DOC, V: VECCHIE });
  await tel.p.waitForTimeout(80); tel.domande.length = 0; m = await manda(tel);
  c('arrivato l\'elenco del Mac non chiede piu\'', m.r === true && !tel.domande.length && m.righe[0].startsWith('31/12/2026'), { m, d: tel.domande });
  await semina(tel, { corse: ['a1'] }); await accendi(tel); await manda(tel);
  await tel.p.evaluate(() => confermaNumbers(false)); tel.domande.length = 0; m = await manda(tel);
  c('e dopo un «OK» non lo richiede', m.r === true && !tel.domande.length, tel.domande);
});

await caso('un\'altra finestra scrive mentre la domanda e\' a video', async () => {
  await semina(tel, { corse: ['a1'] }); await accendi(tel);
  await tel.p.evaluate(() => { window.confirm = () => { const x = JSON.parse(localStorage.taxi_numbers_cloud); x.piu.corse.push('a2'); localStorage.taxi_numbers_cloud = JSON.stringify(x); return true; }; mandaANumbers(); });
  const s = await stato(tel);
  c('quello che ha segnato l\'altra resta', s.appunto.piu.corse.includes('a2') && s.appunto.solo === false, s.appunto);
});

await caso('sul Cloud c\'e\' un elenco, ma vuoto', async () => {
  await semina(tel, { doc: { corse: [], spese: [], turni: [] } }); await accendi(tel); tel.rispondi = false; const m = await manda(tel);
  c('niente risulta mandato da nessuno: chiede', m.r === false && tel.domande.length === 1, { m, d: tel.domande });
});

await caso('appena passati alla v209, senza campo', async () => {
  await semina(tel, { corse: ['a1'], altro: { taxi_in_sospeso: JSON.stringify({ uid: 'u1', n: 0, per: {} }), taxi_records: JSON.stringify(RIGHE) } });
  await tel.p.route('**/firebasejs/**', r => r.abort());
  await tel.p.goto(APP); await tel.p.waitForTimeout(300); tel.domande.length = 0; tel.rispondi = false;
  const m = await manda(tel);
  c('sa di avere un account, e chiede', m.r === false && tel.domande.length === 1, { m, d: tel.domande });
  await tel.p.unroute('**/firebasejs/**');
});

await caso('«Si\'», «Annulla», «Si\'» di fila', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await tel.p.evaluate(() => { localStorage.__passano = '2'; localStorage.__passanoSu = 'numbers/inviate';
    const f = (g) => { const x = new Set(inviateNumbers()); g(x); scriviInviateNumbers(x); };
    f(x => x.add('oggi1')); f(x => x.delete('oggi1')); f(x => x.add('oggi1')); });
  await tel.p.waitForTimeout(80); let s = await stato(tel);
  c('la conferma del primo non depenna il terzo', uguale(s.appunto.piu.corse, ['oggi1']), s);
  await spegni(tel); await tel.p.evaluate(() => { delete localStorage.__passano; delete localStorage.__passanoSu; });
  await accendi(tel); s = await stato(tel);
  c('e alla riapertura la riga resta mandata', !s.da.length && (await documento(tel)).corse.includes('oggi1'), s);
});

await caso('due dispositivi scrivono insieme', async () => {
  const doc = { corse: VECCHIE.slice(0, 1), spese: ['s1'], turni: ['t1'] };
  await semina(mac, { corse: ['a1'], spese: ['s1'], turni: ['t1'], doc }); await semina(tel, { corse: ['a1'], spese: ['s1'], turni: ['t1'], doc });
  await accendi(mac); await accendi(tel);
  await tel.p.evaluate(() => { window.__offline = true; const x = new Set(inviateNumbers()); x.add('a2'); scriviInviateNumbers(x); });
  await mac.p.evaluate(() => { const x = new Set(inviateNumbers()); x.add('a3'); x.delete('a1'); scriviInviateNumbers(x); }); await mac.p.waitForTimeout(40);
  await porta(mac, tel);
  const d = await documento(tel), s = await stato(tel);
  c('restano le aggiunte di tutti e due, e la tolta resta tolta', uguale([...d.corse].sort(), ['a2', 'a3']) && uguale(s.disco, ['a2', 'a3']), { d, s });
});

await caso('ripensarci mentre viaggia', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await tel.p.evaluate(() => { window.__offline = true;
    const x = new Set(inviateNumbers()); x.add('oggi1'); scriviInviateNumbers(x);
    const y = new Set(inviateNumbers()); y.delete('oggi1'); scriviInviateNumbers(y); window.__tornaRete(); });
  await tel.p.waitForTimeout(80);
  const d = await documento(tel), s = await stato(tel);
  c('vale l\'ultima parola', !d.corse.includes('oggi1') && uguale(s.da, ['oggi1']) && !s.appunto.meno.corse.length, { d, s });
});

await caso('sul Cloud manca o e\' storto: non si toglie niente', async () => {
  for (const [nome, doc] of [['documento cancellato', null], ['campo mancante', { spese: ['s1'], turni: ['t1'] }], ['campo che non e\' una lista', { corse: 'boh', spese: ['s1'], turni: ['t1'] }]]) {
    await semina(tel, { ...PIENO, doc, altro: { taxi_numbers_cloud: JSON.stringify({ uid: 'u1', piu: {}, meno: {} }) } });
    await accendi(tel); const s = await stato(tel), d = await documento(tel);
    c(nome + ': l\'elenco resta, e torna su', uguale(s.disco, VECCHIE) && uguale([...d.corse].sort(), VECCHIE), { s, d });
  }
  await semina(tel, { ...PIENO, corse: [...VECCHIE, 'v.ecchio/1'], doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } });
  await accendi(tel); const s = await stato(tel), d = await documento(tel);
  c('un id di forma strana resta sul telefono e non sale', s.disco.includes('v.ecchio/1') && !d.corse.includes('v.ecchio/1'), { s, d });
  await semina(tel, { ...PIENO, doc: { corse: [...VECCHIE, '"><img src=x onerror=alert(1)>', { a: 1 }, null], spese: ['s1'], turni: ['t1'] } });
  await accendi(tel); const s2 = await stato(tel);
  c('e uno storto che arriva dal Cloud non entra', uguale(s2.disco, VECCHIE), s2);
});

await caso('il Cloud dice no', async () => {
  await semina(tel, { ...PIENO, altro: { __rifiuta: '1' } }); await accendi(tel); await tel.p.waitForTimeout(500);
  let s = await stato(tel); const n = await tel.p.evaluate(() => (window.__blocchi || []).filter(x => x[2] === 'numbers/inviate').length);
  c('un tentativo solo, non un giro senza fine', n === 1, n);
  c('niente si perde e resta da spedire', uguale(s.disco, VECCHIE) && s.appunto.piu.corse.length === 5, s);
  await spegni(tel); await tel.p.evaluate(() => { delete localStorage.__rifiuta; }); await accendi(tel); s = await stato(tel);
  c('alla riapertura parte', !s.appunto.piu.corse.length && (await documento(tel)).corse.length === 5, s);
});

await caso('dopo un no riparte da solo', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await tel.p.evaluate(() => { const vero = window.setTimeout; window.__dopo = []; window.setTimeout = (f, ms, ...x) => ms > 60000 ? (window.__dopo.push(f), 0) : vero(f, ms, ...x);
    localStorage.__rifiuta = '1'; const x = new Set(inviateNumbers()); x.add('oggi1'); scriviInviateNumbers(x); });
  await tel.p.waitForTimeout(80); await tel.p.clock.setFixedTime(new Date('2026-12-31T20:01:01+01:00'));
  await tel.p.evaluate(() => { delete localStorage.__rifiuta; window.__dopo.forEach(f => f()); }); await tel.p.waitForTimeout(60);
  const s = await stato(tel);
  c('passato il minuto, senza toccare niente, arriva', (await documento(tel)).corse.includes('oggi1') && !s.appunto.piu.corse.length, s);
  await tel.p.clock.setFixedTime(new Date('2026-12-31T20:00:00+01:00'));
});

await caso('una tolta che il Cloud non ha ancora accettato', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await tel.p.evaluate(() => { localStorage.__rifiuta = '1'; const x = new Set(inviateNumbers()); x.delete('a5'); scriviInviateNumbers(x); });
  await tel.p.waitForTimeout(60); await accendi(tel); const s = await stato(tel);
  c('l\'elenco vecchio del server non la fa risorgere', s.da.includes('a5') && uguale(s.appunto.meno.corse, ['a5']), s);
});

await caso('disco pieno', async () => {
  await semina(tel, { ...PIENO, doc: { corse: VECCHIE, spese: ['s1'], turni: ['t1'] } }); await accendi(tel);
  await manda(tel);
  for (const k of ['taxi_numbers_cloud', 'taxi_numbers_inviate']) {
    const r = await tel.p.evaluate((k) => { localStorage.__pieni = k; const r = confermaNumbers(true); delete localStorage.__pieni; return { r, aperta: !!attesaNumbers() }; }, k);
    const s = await stato(tel);
    c(k + ' pieno: non dice «segnate» e la domanda resta', r.r === false && r.aperta && uguale(s.da, ['oggi1']) && !s.appunto.piu.corse.length, { r, s });
  }
  await semina(tel, { ...PIENO, doc: { corse: ['a1'], spese: [], turni: [] }, altro: { __pieni: 'taxi_numbers_cloud' } });
  await accendi(tel); const s = await stato(tel);
  c('senza posto per l\'appunto, dal Cloud si aggiunge soltanto', uguale(s.disco, VECCHIE) && uguale(s.spese, ['s1']), s);
});

await caso('un altro account', async () => {
  await semina(tel, { ...PIENO, corse: VECCHIE.slice(1), doc: { corse: VECCHIE, spese: [], turni: [] },
    altro: { taxi_numbers_cloud: JSON.stringify({ uid: 'uALTRO', piu: {}, meno: { corse: ['a1'] } }) } });
  await accendi(tel); const s = await stato(tel), d = await documento(tel);
  c('le tolte fatte con l\'altro account non partono verso questo', d.corse.includes('a1') && s.disco.includes('a1') && s.appunto.uid === 'u1', { s, d });
});

await caso('il backup', async () => {
  await semina(tel, { doc: { corse: ['a1'], spese: [], turni: [] } }); await accendi(tel);
  const chiavi = await tel.p.evaluate(() => JSON.stringify(datiDaSalvare()).includes('taxi_numbers_cloud'));
  c('l\'appunto del Cloud non entra nel backup', chiavi === false);
  await tel.p.evaluate(async () => { const x = JSON.parse(JSON.stringify(datiDaSalvare())); x.numbersInviate = ['a4']; await applicaBackup(x); }); await tel.p.waitForTimeout(80);
  const d = await documento(tel);
  c('le mandate di un backup rimesso arrivano sul Cloud', uguale([...d.corse].sort(), ['a1', 'a4']), d);
});

await caso('quello che si legge in Gestione', async () => {
  await semina(tel, { ...PIENO }); await accendi(tel);
  const testo = () => tel.p.evaluate(() => { const x = document.createElement('div'); x.innerHTML = sezioneNumbersHTML(); return x.textContent.replace(/\s+/g, ' '); });
  let t = await testo();
  c('col Cloud: si puo\' da tutti e due, rispondendo prima', /da iPhone o da Mac/.test(t) && /finché non rispondi/.test(t) && !/stesso dispositivo/.test(t), t.slice(0, 300));
  c('allineato: nessun avviso', !/non è ancora allineato/.test(t));
  await tel.p.evaluate(() => numbersCloudFermo()); t = await testo();
  c('non allineato: lo dice', /non è ancora allineato/.test(t));
});

await caso('sotto il tasto di Giornate', async () => {
  await semina(tel, { ...PIENO }); await accendi(tel);
  const t = await tel.p.evaluate(() => { switchTab('giornata'); renderContent(); return document.getElementById('main-container').innerText; });
  c('col Cloud non dice piu\' «sempre da questo telefono»', /Manda a Numbers/.test(t) && !/sempre da questo telefono/.test(t), t.slice(0, 200));
});

await caso('senza Cloud non cambia niente', async () => {
  await semina(tel, { ...PIENO, altro: { __utente: 'null' } });
  await tel.p.route('**/firebasejs/**', r => r.abort());
  await tel.p.evaluate((R) => { localStorage.taxi_records = JSON.stringify(R); }, RIGHE);
  await tel.p.goto(APP); await tel.p.waitForTimeout(300);
  await tel.p.evaluate(() => { window.__url = []; window.apriComandoRapido = (u) => window.__url.push(u); }); tel.domande.length = 0;
  const m = await manda(tel); await tel.p.evaluate(() => confermaNumbers(true)); const s = await stato(tel);
  c('manda e segna senza domande e senza appunti', m.r === true && !tel.domande.length && s.appunto === null && s.disco.length === 6, { m, s, d: tel.domande });
  const t = await tel.p.evaluate(() => sezioneNumbersHTML());
  c('e il testo consiglia ancora un dispositivo solo', /stesso dispositivo/.test(t) && !/non è ancora allineato/.test(t));
  await tel.p.unroute('**/firebasejs/**');
});

await caso('diecimila righe', async () => {
  const tante = Array.from({ length: 10000 }, (_, i) => '17353' + String(10000000000 + i));
  await semina(tel, { corse: tante, doc: { corse: tante, spese: [], turni: [] } }); await accendi(tel);
  const ms = await tel.p.evaluate((D) => { const d = JSON.parse(localStorage.__cloud)[D]; const t = performance.now(); for (let i = 0; i < 5; i++) applicaNumbersDalCloud('u1', d, false); return (performance.now() - t) / 5; }, DOC);
  c('un arrivo dal Cloud costa meno di 100 ms (' + ms.toFixed(0) + ')', ms < 100, ms);
});

c('nessun errore JS', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`\n  ${ok} controlli passati`);
if (ko.length) { console.log('  *** ' + ko.length + ' non tornano ***'); process.exit(1); }
