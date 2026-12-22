// IL WIDGET PER IPHONE CON SCRIPTABLE (versione 197)
// Il titolare voleva corse e incasso sulla schermata Home anche dell'iPhone.
// Un'app vera per iPhone chiede l'account sviluppatore di Apple; la strada
// gratuita e' l'app Scriptable, che fa widget con un programma JavaScript:
// widget-iphone/TaxiManager.js. TaxiManager gli passa un codice
// (Gestione > Backup e impostazioni). Questa prova difende:
//  - i conti del widget sono quelli dell'app: giornata di lavoro con il turno
//    di notte, capodanno, pausa dello Spezzato, ore scritte a mano, cambio
//    d'ora (confrontati con giornoDiLavoroAdesso() dentro la pagina vera) e
//    corse e incasso della giornata come li mostra la scheda «Oggi»;
//  - il widget LEGGE soltanto: verso Firestore solo «runQuery», nessuna
//    scrittura; il gettone si riusa e si rinnova una volta sola se scade;
//  - senza rete restano i numeri di prima con l'ora; con il codice rifiutato
//    no (potrebbero essere di un altro account); «nascondi» mette asterischi;
//  - il codice che fa l'app e' quello che il widget sa leggere;
//  - in TaxiManager il blocco «Widget per la schermata Home» c'e' solo
//    sull'iPhone e solo da entrati; il tasto copia il codice negli appunti,
//    e se il telefono rifiuta lo mostra in un campo da 16 punti.
// Scriptable non gira qui: le sue funzioni (Request, Keychain, ListWidget...)
// sono imitate. Il widget vero va guardato sul telefono.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const WIDGET = readFileSync(join(RADICE, 'widget-iphone/TaxiManager.js'), 'utf8');
const HTML = readFileSync(join(RADICE, 'index.html'), 'utf8');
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

// ---------- Scriptable imitato ----------
// Si carica il programma con __taximanagerProva acceso: definisce le
// funzioni e non parte da solo. Request risponde con quello che dice `rete`.
function scriptable() {
  const testi = []; const conta = { orizzontali: 0 };
  const pila = () => ({
    addText(t) { const o = { text: t, rightAlignText() {}, centerAlignText() {} }; testi.push(t); return o; },
    addStack() { return pila(); }, addSpacer() {}, layoutVertically() {}, layoutHorizontally() { conta.orizzontali++; }, setPadding() {}
  });
  const chiavi = new Map(); const file = new Map();
  const S = {
    testi, chiavi, file, richieste: [], rete: null, get orizzontali() { return conta.orizzontali; },
    Keychain: { contains: k => chiavi.has(k), get: k => chiavi.get(k), set: (k, v) => chiavi.set(k, v), remove: k => chiavi.delete(k) },
    FileManager: { local: () => ({
      documentsDirectory: () => '/doc', joinPath: (a, b) => a + '/' + b,
      fileExists: p => file.has(p), readString: p => file.get(p), writeString: (p, v) => file.set(p, v), remove: p => file.delete(p)
    }) },
    ListWidget: class { constructor() { Object.assign(this, pila()); } },
    Color: class { constructor(h, a) { this.h = h; this.a = a; } },
    Font: new Proxy({}, { get: () => () => ({}) }),
    // I nomi delle misure sono quelli di Scriptable (small, medium, ...),
    // non quelli di WidgetKit (systemSmall): con quelli il piccolo non si vedrebbe mai.
    config: { widgetFamily: 'medium' }, args: { widgetParameter: null }
  };
  S.Request = class {
    constructor(url) { this.url = url; this.method = 'GET'; this.headers = {}; }
    async loadJSON() {
      S.richieste.push({ url: this.url, method: this.method, body: this.body, headers: this.headers });
      const r = S.rete(this);
      if (r === 'giu') throw new Error('The Internet connection appears to be offline.');
      this.response = { statusCode: r.stato };
      return r.json;
    }
  };
  return S;
}
async function carica(S) {
  const nomi = ['Keychain', 'FileManager', 'ListWidget', 'Color', 'Font', 'config', 'args', 'Request'];
  globalThis.__taximanagerProva = true;
  const fn = new (Object.getPrototypeOf(async function () {}).constructor)(...nomi, 'Script', 'Alert', 'Pasteboard', WIDGET);
  await fn(...nomi.map(n => S[n]), {}, class {}, {});
  return globalThis.__taximanagerWidget;
}
// Un documento come lo restituisce runQuery.
const doc = (campi) => ({ document: { fields: Object.fromEntries(Object.entries(campi).map(([k, v]) =>
  [k, typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }])) } });
const CODICE = 'TMW1.' + Buffer.from(JSON.stringify({ k: 'AIzaProva', u: 'uid-prova', r: 'rinnovo-prova' })).toString('base64');

// ---------- i conti, confrontati con l'app vera ----------
const b = await chromium.launch();
process.env.TZ = 'Europe/Rome';

await caso('i conti: piccoli pezzi', async () => {
  const W = await carica(scriptable());
  c('importoDi come parseFloat', [W.importoDi('18,50'), W.importoDi('  7€'), W.importoDi('abc'), W.importoDi(12.5), W.importoDi(true), W.importoDi('1e3')].join() === '18,7,0,12.5,0,1000');
  c('euro all\'italiana', W.euro(1234.5) === '1.234,50 €' && W.euro(0) === '0,00 €' && W.euro(-12) === '−12,00 €', [W.euro(1234.5), W.euro(-12)]);
  c('lunedi\' a cavallo d\'anno', W.lunediDi('2027-01-02') === '2026-12-28' && W.lunediDi('2026-12-21') === '2026-12-21');
  c('il codice dell\'app si legge', JSON.stringify(W.leggiCodice(CODICE)) === JSON.stringify({ apiKey: 'AIzaProva', refresh: 'rinnovo-prova', uid: 'uid-prova', testo: CODICE }));
  const finto = (o) => 'TMW1.' + Buffer.from(JSON.stringify(o)).toString('base64');
  c('un codice con pezzi storti no', W.leggiCodice(finto({ k: 'xx', u: 'a', r: 'b' })) === null && W.leggiCodice(finto({ k: 'AIza1', u: 5, r: 'b' })) === null);
  c('un testo qualunque no', W.leggiCodice('ciao') === null && W.leggiCodice('TMW1.@@@') === null);
  // il codice si fa nell'app con questa riga esatta (il modulo Firebase qui non si carica)
  c('l\'app fa il codice nello stesso formato', HTML.includes("'TMW1.' + btoa(JSON.stringify({ k: firebaseConfig.apiKey, u: u.uid, r: u.refreshToken }))"));
});

await caso('la giornata di lavoro come l\'app (giornoDiLavoroAdesso)', async () => {
  const scenari = [
    { nome: 'notte 22-06, alle 03', ora: '2026-12-23T03:00:00', turni: [{ data: '2026-12-22', inizio: '22:00', fine: '06:00', ore: 8, lavorato: true }] },
    { nome: 'notte 22-06, alle 07', ora: '2026-12-23T07:00:00', turni: [{ data: '2026-12-22', inizio: '22:00', fine: '06:00', ore: 8, lavorato: true }] },
    { nome: 'ore a mano finite prima', ora: '2026-12-23T00:30:00', turni: [{ data: '2026-12-22', inizio: '22:00', fine: '06:00', ore: 2, lavorato: true }] },
    { nome: 'capodanno resta nell\'anno nuovo', ora: '2027-01-01T01:30:00', turni: [{ data: '2026-12-31', inizio: '22:00', fine: '06:00', ore: 8, lavorato: true }] },
    { nome: 'riposo', ora: '2026-12-23T03:00:00', turni: [{ data: '2026-12-22', inizio: '', fine: '', ore: 0, lavorato: false }] },
    { nome: 'spezzato con la pausa, notte a cavallo', ora: '2026-12-22T01:00:00', turni: [{ data: '2026-12-21', turno: 'Personalizzato', inizio: '15:00', fine: '03:00', ore: 9, lavorato: true, pausaInizio: '18:00', pausaFine: '21:00' }] },
    { nome: 'turno di oggi vivo vince su quello di ieri', ora: '2026-12-22T06:00:00', turni: [{ data: '2026-12-22', inizio: '05:00', fine: '17:00', ore: 12, lavorato: true }, { data: '2026-12-21', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true }] },
    { nome: 'cambio d\'ora 31/10/2027 alle 07', ora: '2027-10-31T07:00:00', turni: [{ data: '2027-10-30', inizio: '20:00', fine: '08:00', ore: 12, lavorato: true }] },
    { nome: 'cambio d\'ora 31/10/2027 alle 06:30', ora: '2027-10-31T06:30:00', turni: [{ data: '2027-10-30', inizio: '20:00', fine: '08:00', ore: 12, lavorato: true }] }
  ];
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.giornoDiLavoroAdesso === 'function' || typeof giornoDiLavoroAdesso === 'function');
  const W = await carica(scriptable());
  for (const s of scenari) {
    const ora = new Date(s.ora); // TZ=Europe/Rome qui come nella pagina
    await p.clock.setFixedTime(ora);
    const app = await p.evaluate((turni) => {
      window.shifts = turni.map((t, i) => ({ id: 't' + i, ...t }));
      if (window.svuotaMemo) window.svuotaMemo();
      if (window.memoCache) window.memoCache = {};
      return giornoDiLavoroAdesso();
    }, s.turni);
    const widget = W.giornoDiLavoro(s.turni, ora);
    c(`${s.nome}: ${widget}`, app === widget, { app, widget });
    // Firestore li manda per data crescente: il widget deve dare lo stesso giorno
    if (s.turni.length > 1) {
      const rovescio = W.giornoDiLavoro(s.turni.slice().reverse(), ora);
      c(`${s.nome}, turni in ordine crescente: ${rovescio}`, app === rovescio, { app, rovescio });
    }
  }
  await ctx.close();
});

await caso('corse e incasso come la scheda «Oggi»', async () => {
  const OGGI = '2026-12-21';
  const rec = [];
  for (let i = 0; i < 11; i++) rec.push({ id: 'e' + i, data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'Contanti', importo: i === 3 ? '18,50' : 12.5, ora: '09:1' + (i % 10) });
  rec.push({ id: 'u1', data: OGGI, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 60 });
  const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(OGGI + 'T11:00:00+01:00'));
  await p.goto(APP);
  await p.evaluate((rec) => { localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si'); localStorage.setItem('taxi_records', JSON.stringify(rec)); }, rec);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { window.importiNascosti = false; switchTab('giornata'); });
  await p.waitForTimeout(250);
  const testo = await p.evaluate(() => document.querySelector('.eroe').innerText);
  const W = await carica(scriptable());
  const r = W.riepilogo(rec, OGGI);
  c('stesse corse: ' + r.oggi.corse, new RegExp('\\b' + r.oggi.corse + ' corse').test(testo), testo.slice(0, 120));
  // l'importo nella scheda puo' essere nascosto: si confronta solo se si vede
  const visibile = /\d+,\d\d/.test(testo.split('incassato')[0]);
  c('stesso incasso: ' + W.euro(r.oggi.incasso), !visibile || testo.replace(/\s/g, '').includes(W.euro(r.oggi.incasso).replace(/\s|€/g, '')), testo.slice(0, 120));
  c('la spesa non e\' una corsa', r.oggi.corse === 11 && Math.abs(r.oggi.incasso - 143) < 1e-9, r.oggi);
  await ctx.close();
});

// ---------- il widget con il Cloud imitato ----------
function cloud(S, { turni = [], movimenti = [], token = 200, query = 200 } = {}) {
  S.rete = (req) => {
    if (req.url.startsWith('https://securetoken.googleapis.com/')) {
      if (token === 'giu') return 'giu';
      return token === 200 ? { stato: 200, json: { id_token: 'gettone-' + S.richieste.length, expires_in: '3600', user_id: 'uid-prova' } }
        : { stato: token, json: { error: { message: 'INVALID_REFRESH_TOKEN' } } };
    }
    if (req.url.endsWith(':runQuery')) {
      if (query === 'giu') return 'giu';
      const q = typeof query === 'function' ? query(req) : query;
      if (q !== 200) return { stato: q, json: { error: { message: 'x' } } };
      const sq = JSON.parse(req.body).structuredQuery;
      const col = sq.from[0].collectionId;
      // i filtri si applicano come fa Firestore: ogni documento restituito e' una lettura
      const filtri = sq.where.fieldFilter ? [sq.where.fieldFilter] : sq.where.compositeFilter.filters.map(f => f.fieldFilter);
      const passa = (o) => filtri.every(f => {
        const v = o[f.field.fieldPath], w = f.value.stringValue;
        return f.op === 'EQUAL' ? v === w : f.op === 'GREATER_THAN_OR_EQUAL' ? v >= w : f.op === 'LESS_THAN_OR_EQUAL' ? v <= w : false;
      });
      const docs = (col === 'taxi_shifts' ? turni : movimenti).filter(passa);
      S.letti = (S.letti || 0) + Math.max(docs.length, 1);
      return { stato: 200, json: docs.map(doc).concat([{ readTime: 'x' }]) };
    }
    return { stato: 404, json: {} };
  };
}
// Le letture fatte «tanto tempo fa»: si spostano indietro le ore salvate
// nei file del widget (copia, giorni passati, limite).
function invecchia(S, ms) {
  for (const [k, v] of S.file) {
    const o = JSON.parse(v);
    if (typeof o.quando === 'number') o.quando -= ms;
    if (typeof o.fino === 'number') o.fino -= ms;
    if (typeof o.nato === 'number') o.nato -= ms;
    S.file.set(k, JSON.stringify(o));
  }
}
const ORA = new Date('2026-12-23T03:00:00'); // mercoledi', di notte
const TURNI = [{ data: '2026-12-22', inizio: '22:00', fine: '06:00', ore: 8, lavorato: true, turno: 'Personalizzato' }];
const MOV = [
  { data: '2026-12-21', tipo: 'ENTRATA', importo: 100 },
  { data: '2026-12-22', tipo: 'ENTRATA', importo: 20.5 },
  { data: '2026-12-22', tipo: 'ENTRATA', importo: '9,50' },
  { data: '2026-12-22', tipo: 'USCITA', importo: 40 }
];

await caso('il widget legge e disegna', async () => {
  const S = scriptable(); cloud(S, { turni: TURNI, movimenti: MOV });
  S.chiavi.set('taximanager_widget_codice', CODICE);
  const W = await carica(S);
  await W.preparaWidget(ORA);
  const t = S.testi.join(' | ');
  c('di notte la giornata e\' quella di ieri, col suo giorno', t.includes('Giornata 22/12'), t);
  c('oggi: 2 corse, 29,50 €', t.includes('2 corse') && t.includes('29,50 €'), t);
  c('settimana: 3 corse, 129,50 €', t.includes('3 corse') && t.includes('129,50 €'), t);
  c('ora dell\'aggiornamento (con la data, se e\' di un altro giorno)', /agg\. (\d\d\/\d\d )?\d\d:\d\d/.test(t), t);
  const metodi = S.richieste.map(r => r.method + ' ' + r.url.replace(/\?.*/, '').replace(/.*\//, ''));
  c('solo il gettone e due runQuery, tutte POST', metodi.join() === 'POST token,POST uid-prova:runQuery,POST uid-prova:runQuery', metodi);
  c('nessuna scrittura (commit, patch, delete)', !S.richieste.some(r => /:commit|:batchWrite|documents\/[^:]*$/.test(r.url) || /PATCH|DELETE|PUT/.test(r.method)));
  const q = S.richieste.filter(r => r.url.endsWith(':runQuery'));
  c('il percorso e\' quello dell\'app', q.every(r => r.url.includes('/projects/taximanager-5ac5b/databases/(default)/documents/artifacts/taximanager-2026/users/uid-prova:runQuery')));
  c('settimana da lunedi\' 21 alla giornata 22', q[1].body.includes('"2026-12-21"') && q[1].body.includes('"2026-12-22"') && q[0].body.includes('"2026-12-22"'));
  c('il gettone va nell\'intestazione', q.every(r => /^Bearer gettone-/.test(r.headers.Authorization)));
  const tk = S.richieste.find(r => r.url.includes('securetoken'));
  c('la richiesta del gettone porta il Referer del sito', tk && tk.headers.Referer === 'https://peps71.github.io/-TaxiManager/', tk && tk.headers);
  // seconda volta: il gettone si riusa
  S.richieste.length = 0;
  await W.preparaWidget(ORA);
  c('il gettone ancora buono non si richiede', S.richieste.filter(r => r.url.includes('securetoken')).length === 0, S.richieste.length);
});

await caso('nascondi, rete giu\', codice rifiutato, gettone scaduto', async () => {
  let S = scriptable(); cloud(S, { turni: TURNI, movimenti: MOV });
  S.chiavi.set('taximanager_widget_codice', CODICE);
  S.args.widgetParameter = 'nascondi';
  let W = await carica(S);
  await W.preparaWidget(ORA);
  let t = S.testi.join(' | ');
  c('«nascondi»: asterischi, le corse restano', t.includes('€ ****') && !t.includes('29,50') && t.includes('2 corse'), t);

  // senza rete: i numeri di prima, con «senza rete»
  S.args.widgetParameter = null; S.testi.length = 0; invecchia(S, 11 * 60000);
  S.chiavi.delete('taximanager_widget_token');
  cloud(S, { token: 'giu' });
  W = await carica(S);
  await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('senza rete restano i numeri con «senza rete»', t.includes('29,50 €') && t.includes('senza rete'), t);

  // codice rifiutato: niente numeri vecchi
  S.testi.length = 0; cloud(S, { token: 400 }); invecchia(S, 11 * 60000);
  W = await carica(S);
  await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('codice rifiutato: niente numeri, «Codice da rifare»', !t.includes('29,50') && t.includes('Codice da rifare'), t);

  // Firestore dice 403: niente numeri
  S.testi.length = 0; cloud(S, { query: 403 }); invecchia(S, 11 * 60000);
  W = await carica(S);
  await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('accesso rifiutato dal Cloud: niente numeri', !t.includes('29,50') && t.includes('rifiuta'), t);

  // gettone scaduto (401 alla prima domanda): si rinnova una volta e va
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE);
  S.chiavi.set('taximanager_widget_token', JSON.stringify({ id: 'vecchio', scade: Date.now() + 3600e3, uid: 'uid-prova' }));
  let prima = true;
  cloud(S, { turni: TURNI, movimenti: MOV, query: (req) => (req.headers.Authorization === 'Bearer vecchio' && prima) ? (prima = false, 401) : 200 });
  W = await carica(S);
  await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('gettone scaduto: rinnovato e numeri giusti', t.includes('29,50 €') && S.richieste.filter(r => r.url.includes('securetoken')).length === 1, t);

  // schermata di blocco: importi nascosti di serie, «mostra» li fa vedere
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE); cloud(S, { turni: TURNI, movimenti: MOV });
  S.config.widgetFamily = 'accessoryRectangular';
  W = await carica(S); await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('schermata di blocco: asterischi di serie', t.includes('€ ****') && !t.includes('29,50'), t);
  S.testi.length = 0; S.args.widgetParameter = 'mostra';
  W = await carica(S); await W.preparaWidget(ORA);
  c('schermata di blocco con «mostra»: importi', S.testi.join().includes('29,50 €'), S.testi);

  // il widget piccolo: tutto in colonna, gli stessi numeri
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE); cloud(S, { turni: TURNI, movimenti: MOV });
  S.config.widgetFamily = 'small';
  W = await carica(S); await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('widget piccolo: in colonna, con oggi e settimana', S.orizzontali === 0 && t.includes('29,50 €') && t.includes('129,50 €'), { o: S.orizzontali, t });
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE); cloud(S, { turni: TURNI, movimenti: MOV });
  W = await carica(S); await W.preparaWidget(ORA);
  c('widget medio: due colonne affiancate', S.orizzontali > 0, S.orizzontali);

  // gettone rinnovato e rifiutato di nuovo: «Il Cloud rifiuta», non un giro senza fine
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE);
  cloud(S, { turni: TURNI, movimenti: MOV, query: 401 });
  W = await carica(S); await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('401 due volte: «rifiuta», niente numeri, due gettoni al massimo', t.includes('rifiuta') && !t.includes('29,50') && S.richieste.filter(r => r.url.includes('securetoken')).length <= 2, { t, n: S.richieste.length });

  // chiave del progetto limitata: non e' «codice da rifare»
  S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE);
  S.rete = (req) => req.url.includes('securetoken') ? { stato: 403, json: { error: { message: 'API_KEY_HTTP_REFERRER_BLOCKED' } } } : { stato: 200, json: [] };
  W = await carica(S); await W.preparaWidget(ORA);
  t = S.testi.join(' | ');
  c('chiave limitata: lo dice, senza chiedere di rifare il codice', t.includes('Chiave del progetto limitata') && !t.includes('Codice da rifare'), t);

  // nessun codice
  S = scriptable(); cloud(S, {});
  W = await carica(S);
  await W.preparaWidget(ORA);
  c('senza codice: «Da collegare»', S.testi.join().includes('Da collegare') && S.richieste.length === 0);
});

await caso('poche letture: giorni passati ricordati, riposo, Cloud al limite', async () => {
  const MOV2 = MOV.slice();
  const S = scriptable(); S.chiavi.set('taximanager_widget_codice', CODICE);
  cloud(S, { turni: TURNI, movimenti: MOV2 });
  const W = await carica(S);
  const corpiMov = () => S.richieste.filter(r => r.url.endsWith(':runQuery') && r.body.includes('taxi_records')).map(r => r.body);
  const testo = () => S.testi.join(' | ');

  let w = await W.preparaWidget(ORA);
  c('prima lettura: tutta la settimana', corpiMov().length === 1 && corpiMov()[0].includes('GREATER_THAN_OR_EQUAL') && testo().includes('129,50 €'), corpiMov());
  c('turno in corso: ridisegno fra 15 minuti', Math.round((w.refreshAfterDate - ORA) / 60000) === 15, w.refreshAfterDate);

  // subito dopo: nessuna domanda, gli stessi numeri
  S.richieste.length = 0; S.testi.length = 0;
  await W.preparaWidget(ORA);
  c('letto da meno di 10 minuti: nessuna domanda al Cloud', S.richieste.length === 0 && testo().includes('129,50 €'), S.richieste.length);

  // dopo 11 minuti: solo la giornata
  invecchia(S, 11 * 60000); S.richieste.length = 0; S.testi.length = 0; S.letti = 0;
  await W.preparaWidget(ORA);
  const b = corpiMov();
  c('dopo 11 minuti: solo le corse della giornata (EQUAL 22/12)', b.length === 1 && b[0].includes('"EQUAL"') && b[0].includes('"2026-12-22"') && !b[0].includes('GREATER'), b);
  c('...e la settimana e\' la stessa: 3 corse, 129,50 €', testo().includes('3 corse') && testo().includes('129,50 €') && testo().includes('2 corse') && testo().includes('29,50 €'), testo());
  c('...con poche letture (turni + corse della giornata): ' + S.letti, S.letti <= 4, S.letti);

  // nelle prime ore i giorni passati valgono un'ora (corse di ieri sincronizzate tardi)
  invecchia(S, 61 * 60000); S.richieste.length = 0;
  await W.preparaWidget(ORA);
  c('nelle prime 3 ore: dopo un\'ora i giorni passati si rileggono', corpiMov().some(x => x.includes('GREATER_THAN_OR_EQUAL')), corpiMov());
  invecchia(S, 61 * 60000); invecchia(S, 61 * 60000); invecchia(S, 61 * 60000);
  const nato0 = JSON.parse(S.file.get('/doc/taximanager-widget-settimana.json'));
  c('...«nato» resta quello della prima somma', nato0.quando - nato0.nato >= 61 * 60000, nato0);
  S.richieste.length = 0;
  await W.preparaWidget(ORA);   // oltre le 6 ore dal «nato»+1h: rilegge, poi vale 6 ore
  invecchia(S, 61 * 60000); S.richieste.length = 0;
  await W.preparaWidget(ORA);
  c('...passate le prime 3 ore valgono 6 ore: dopo un\'ora solo la giornata', corpiMov().length === 1 && corpiMov()[0].includes('"EQUAL"'), corpiMov());

  // una corsa nuova oggi si vede al giro dopo
  MOV2.push({ data: '2026-12-22', tipo: 'ENTRATA', importo: 10 });
  invecchia(S, 11 * 60000); S.testi.length = 0;
  await W.preparaWidget(ORA);
  c('corsa nuova nella giornata: si vede subito (3 corse, 39,50 €; settimana 139,50 €)', testo().includes('39,50 €') && testo().includes('139,50 €'), testo());

  // una correzione di lunedi': si vede dopo 6 ore, o subito aprendo Scriptable
  MOV2.push({ data: '2026-12-21', tipo: 'ENTRATA', importo: 5 });
  invecchia(S, 11 * 60000); S.testi.length = 0;
  await W.preparaWidget(ORA);
  c('correzione di un giorno passato: entro 6 ore resta il conto di prima', testo().includes('139,50 €'), testo());
  S.testi.length = 0; S.richieste.length = 0;
  await W.preparaWidget(ORA, true);
  c('aperto a mano in Scriptable: rilegge tutta la settimana (144,50 €)', testo().includes('144,50 €') && corpiMov().some(x => x.includes('GREATER_THAN_OR_EQUAL')), testo());
  MOV2.push({ data: '2026-12-21', tipo: 'ENTRATA', importo: 1 });
  invecchia(S, 7 * 3600000); S.testi.length = 0; S.richieste.length = 0;
  await W.preparaWidget(ORA);
  c('dopo 6 ore la settimana si rilegge da sola (145,50 €)', testo().includes('145,50 €') && corpiMov().some(x => x.includes('GREATER_THAN_OR_EQUAL')), testo());

  // il lunedi' la settimana e' la giornata: una domanda sola sulla giornata
  const S2 = scriptable(); S2.chiavi.set('taximanager_widget_codice', CODICE);
  cloud(S2, { turni: [], movimenti: MOV });
  const W2 = await carica(S2);
  w = await W2.preparaWidget(new Date('2026-12-21T12:00:00'));
  const b2 = S2.richieste.filter(r => r.url.endsWith(':runQuery') && r.body.includes('taxi_records')).map(r => r.body);
  c('lunedi\': solo la giornata, settimana = oggi (100,00 €)', b2.length === 1 && b2[0].includes('"EQUAL"') && (S2.testi.join().match(/100,00 €/g) || []).length === 2, { b2, t: S2.testi });
  c('fuori turno: ridisegno fra un\'ora', Math.round((w.refreshAfterDate - new Date('2026-12-21T12:00:00')) / 60000) === 60, w.refreshAfterDate);

  // Il Cloud dice «limite» (429): numeri di prima, e si riprova presto. Il
  // 22/12/2026 il widget restava fermo fino alle 9 del giorno dopo.
  const dopo = (min) => new Date(ORA.getTime() + min * 60000);
  cloud(S, { turni: TURNI, movimenti: MOV2, query: 429 });
  invecchia(S, 11 * 60000); S.testi.length = 0; S.richieste.length = 0;
  w = await W.preparaWidget(ORA);
  const hm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  c('429: restano i numeri, «riprovo» fra un quarto d\'ora', testo().includes('145,50 €') && testo().includes('Cloud occupato, riprovo alle ' + hm(dopo(15))) && !testo().includes('non raggiungibile'), testo());
  c('...ridisegno chiesto per allora', w.refreshAfterDate.getTime() === dopo(16).getTime(), w.refreshAfterDate);
  S.testi.length = 0; S.richieste.length = 0;
  await W.preparaWidget(dopo(14));
  c('...prima di allora nessuna domanda', S.richieste.length === 0 && testo().includes('Cloud occupato'), S.richieste.length);
  const fino = () => (JSON.parse(S.file.get('/doc/taximanager-widget-limite.json')).fino - ORA.getTime()) / 60000;
  await W.preparaWidget(dopo(16)); const f2 = fino(); await W.preparaWidget(dopo(47)); const f3 = fino(); await W.preparaWidget(dopo(108)); const f4 = fino();
  c('...poi mezz\'ora, un\'ora, e mai di piu\'', [f2, f3, f4].join() === '46,107,168', [f2, f3, f4]);
  const presto = new Date('2026-12-23T08:40:00'); S.file.delete('/doc/taximanager-widget-limite.json');
  for (let i = 0; i < 3; i++) await W.preparaWidget(presto, false, true);
  c('...mai oltre la ripartenza delle 9', new Date(JSON.parse(S.file.get('/doc/taximanager-widget-limite.json')).fino).getHours() === 9);
  S.file.delete('/doc/taximanager-widget-limite.json'); await W.preparaWidget(ORA);
  cloud(S, { turni: TURNI, movimenti: MOV2 }); S.richieste.length = 0; S.testi.length = 0;
  await W.preparaWidget(dopo(1), false, true);
  c('col tasto ↻ si legge subito, e il fermo sparisce', S.richieste.length === 2 && !testo().includes('occupato') && ![...S.file.keys()].some(k => k.includes('limite')), S.richieste.length);
  c('...solo la giornata: i giorni passati restano buoni', corpiMov().length === 1 && corpiMov()[0].includes('"EQUAL"'), corpiMov());
  // il fermo fino a domani scritto dalla versione di prima non vale piu'
  S.file.set('/doc/taximanager-widget-limite.json', JSON.stringify({ uid: 'uid-prova', fino: ORA.getTime() + 20 * 3600000 }));
  invecchia(S, 11 * 60000); S.richieste.length = 0;
  await W.preparaWidget(ORA);
  c('il fermo lungo di prima non vale piu\': si legge', S.richieste.length > 0, S.richieste.length);
  const voce = await W.aggiornaAVoce(ORA);
  c('dal comando rapido: i numeri in una frase', /^(Oggi|Giornata del \d\d\/\d\d:) [\d.,]+ €, \d+ cors[ae]\. Settimana 145,50 €, \d+ corse\.$/.test(voce), voce);
  // il tasto ↻: solo dove iOS accetta due tocchi, e il resto apre l'app
  const link = []; const SW = { ...S, URLScheme: { forRunningScript: () => 'scriptable:///run/TaxiManager' } };
  const avvia = async (prova, config, args) => {
    globalThis.__taximanagerProva = prova; const usc = { voce: null, widget: 0, avvisi: 0, mostrato: 0 };
    const Pila = () => ({ addText: () => ({ rightAlignText() {}, centerAlignText() {} }), addSpacer() {}, layoutVertically() {}, layoutHorizontally() {}, setPadding() {}, async presentMedium() { usc.mostrato++; },
      addStack() { return Pila(); }, set url(u) { link.push(u); } });
    const amb = { ...SW, Keychain: S.Keychain, FileManager: S.FileManager, Color: S.Color, Font: S.Font, Request: S.Request, ListWidget: class { constructor() { return Pila(); } }, config, args,
      Script: { setWidget() { usc.widget++; }, setShortcutOutput(x) { usc.voce = x; }, complete() {} }, Alert: class { addAction() {} addCancelAction() {} async presentAlert() { usc.avvisi++; return -1; } }, Pasteboard: {} };
    const nomi = ['Keychain', 'FileManager', 'ListWidget', 'Color', 'Font', 'config', 'args', 'Request', 'Script', 'Alert', 'Pasteboard', 'URLScheme'];
    await new (Object.getPrototypeOf(async function () {}).constructor)(...nomi, WIDGET)(...nomi.map(n => amb[n]));
    globalThis.__taximanagerProva = true; return usc;
  };
  let a = await avvia(false, { runsInWidget: true, widgetFamily: 'medium' }, {});
  c('widget medio: tocco ↻ e tocco per l\'app', a.widget === 1 && link.join() === 'https://peps71.github.io/-TaxiManager/,scriptable:///run/TaxiManager?aggiorna=1', link);
  link.length = 0; await avvia(false, { runsInWidget: true, widgetFamily: 'small' }, {});
  c('widget piccolo: un tocco solo', link.length === 1, link);
  a = await avvia(false, { runsInApp: true }, { queryParameters: { aggiorna: '1' } });
  c('dal tasto ↻: mostra i numeri, senza menu', a.mostrato === 1 && a.avvisi === 0, a);
  a = await avvia(false, { runsInApp: true }, { queryParameters: {} });
  c('aperto a mano: il menu di sempre', a.avvisi === 1, a);
  a = await avvia(false, { runsInApp: false }, { shortcutParameter: null });
  c('dal comando rapido: una frase, senza finestre', typeof a.voce === 'string' && a.voce.includes('Settimana') && a.avvisi === 0, a);
  cloud(S, { turni: TURNI, movimenti: MOV2, query: 429 }); invecchia(S, 11 * 60000);
  const voce2 = await W.aggiornaAVoce(ORA);
  c('...e se il Cloud dice no lo dice, con l\'ora dei numeri', voce2.startsWith('Il Cloud non risponde. Numeri delle '), voce2);
  S.chiavi.set('taximanager_widget_nascosti', 'si');
  const voce3 = await W.aggiornaAVoce(ORA); S.chiavi.delete('taximanager_widget_nascosti');
  c('...importi nascosti: a voce solo le corse', !voce3.includes('€') && /Settimana \d+ corse/.test(voce3), voce3);
  cloud(S, { turni: TURNI, movimenti: MOV2, query: 403 });
  const voce4 = await W.aggiornaAVoce(ORA);
  c('...codice rifiutato: lo dice, senza numeri', voce4.startsWith('Il Cloud rifiuta il codice') && !voce4.includes('€'), voce4);

  // al limite senza numeri di prima, e il limite sul gettone
  const S3 = scriptable(); S3.chiavi.set('taximanager_widget_codice', CODICE);
  S3.rete = (req) => req.url.includes('securetoken') ? { stato: 429, json: { error: { message: 'QUOTA_EXCEEDED' } } } : { stato: 200, json: [] };
  const W3 = await carica(S3); await W3.preparaWidget(ORA);
  const t3 = S3.testi.join(' | ');
  c('limite anche sul gettone: non e\' «Codice da rifare»', t3.includes('Cloud occupato: riprovo alle') && !t3.includes('Codice da rifare'), t3);

  // la ripartenza: mezzanotte in California
  const rip = (iso) => { const d = new Date(W.ripartenzaLimite(new Date(iso).getTime())); return `${d.getDate()}/${d.getMonth() + 1} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  c('ripartenza d\'inverno: alle 9 del giorno dopo', rip('2026-12-21T21:00:00') === '22/12 9:00', rip('2026-12-21T21:00:00'));
  c('ripartenza la mattina presto: alle 9 dello stesso giorno', rip('2026-12-22T03:00:00') === '22/12 9:00', rip('2026-12-22T03:00:00'));
  c('ripartenza d\'estate: alle 9', rip('2027-07-01T10:00:00') === '2/7 9:00', rip('2027-07-01T10:00:00'));
  c('ripartenza a marzo, ora legale americana gia\' cambiata: alle 8', rip('2027-03-20T12:00:00') === '21/3 8:00', rip('2027-03-20T12:00:00'));

  // scollegando si cancellano anche i giorni passati e il limite
  c('i file del widget sono tre, tutti noti', [...S.file.keys()].every(k => /taximanager-widget-(ultimo|settimana|limite)\.json$/.test(k)), [...S.file.keys()]);
});

// ---------- il tasto in TaxiManager ----------
const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; SM-A566B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
};
async function cloudScheda(ua, { entrato, w = 390, tema = 'chiaro' }) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, locale: 'it-IT', userAgent: UA[ua] });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'null' }).catch(() => {});
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.goto(APP);
  await p.evaluate((tema) => { localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si'); localStorage.setItem('taxi_tema', tema); }, tema);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate((entrato) => { if (entrato) { window.cloudUtente = { email: 'prova@example.com' }; window.isCloudSyncing = true; } switchTab('cloud'); }, entrato);
  await p.waitForTimeout(200);
  return { p, ctx };
}

await caso('il tasto in TaxiManager', async () => {
  for (const [ua, entrato, atteso] of [['iphone', true, true], ['iphone', false, false], ['android', true, false]]) {
    const { p, ctx } = await cloudScheda(ua, { entrato });
    const c0 = await p.evaluate(() => !!document.getElementById('blocco-widget-iphone'));
    c(`${ua}, ${entrato ? 'entrato' : 'fuori'}: blocco ${atteso ? 'presente' : 'assente'}`, c0 === atteso);
    await ctx.close();
  }
  for (const tema of ['chiaro', 'scuro']) for (const w of [320, 390]) {
    const { p, ctx } = await cloudScheda('iphone', { entrato: true, w, tema });
    // senza il modulo Firebase (qui non si scarica) non c'e' codice: lo dice
    await p.evaluate(() => copiaCodiceWidgetIphone());
    c(`${w}px ${tema}: senza accesso vero lo dice`, /serve l'accesso al Cloud/.test(await p.evaluate(() => document.getElementById('toast-text').textContent)));
    // con il codice: appunti
    await p.evaluate(() => { window.codiceWidgetIphone = () => 'TMW1.provacodice'; });
    const appunti = await p.evaluate(async () => {
      let scritto = null;
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (x) => { scritto = x; return Promise.resolve(); } } });
      copiaCodiceWidgetIphone(); await new Promise(r => setTimeout(r, 50));
      return { scritto, toast: document.getElementById('toast-text').textContent, campo: document.getElementById('codice-widget-iphone').classList.contains('hidden') };
    });
    c(`${w}px ${tema}: codice negli appunti, nessun campo a vista`, appunti.scritto === 'TMW1.provacodice' && /Codice copiato/.test(appunti.toast) && appunti.campo, appunti);
    // appunti rifiutati: il campo
    const aMano = await p.evaluate(async () => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } });
      copiaCodiceWidgetIphone(); await new Promise(r => setTimeout(r, 50));
      const campo = document.getElementById('codice-widget-iphone');
      return { valore: campo.value, visibile: !campo.classList.contains('hidden'), corpo: getComputedStyle(campo).fontSize };
    });
    c(`${w}px ${tema}: appunti rifiutati, codice nel campo da 16 punti`, aMano.valore === 'TMW1.provacodice' && aMano.visibile && aMano.corpo === '16px', aMano);
    const sparito = await p.evaluate(() => { const campo = document.getElementById('codice-widget-iphone'); campo.blur(); return { valore: campo.value, nascosto: campo.classList.contains('hidden') }; });
    c(`${w}px ${tema}: uscendo dal campo il codice sparisce`, sparito.valore === '' && sparito.nascosto, sparito);
    c(`${w}px ${tema}: niente sborda`, await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    c(`${w}px ${tema}: nessun errore`, p.errori.length === 0, p.errori);
    await ctx.close();
  }
});

await b.close();
console.log(`\nwidget iPhone con Scriptable: ${ok} ok, ${ko.length} da guardare${ko.length ? ' ***' : ''}`);
if (ko.length) { ko.forEach(x => console.log('  *** ' + x)); console.log('\n  *** QUALCOSA NON TORNA ***'); }
else console.log('\n  TUTTO BENE');
process.exit(ko.length ? 1 : 0);
