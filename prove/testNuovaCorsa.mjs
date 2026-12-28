// LA CORSA DAL COMANDO RAPIDO (widget-iphone/NuovaCorsa.js)
// Il titolare voleva registrare una corsa da Comandi Rapidi di Apple: scrive
// incasso, pagamento e tratta senza aprire TaxiManager. Il comando passa il
// testo a Scriptable, e questo programma crea la corsa sul Cloud. Sono conti
// veri, scritti senza che l'app li controlli. Questa prova difende:
//  - la riga creata e' la stessa che scrive il tasto veloce dell'app (stessi
//    campi, stessi tipi, stessa giornata, stesso «Corsa #N»);
//  - si crea e basta: mai una modifica o una cancellazione;
//  - un importo ambiguo, zero o un pagamento sconosciuto non passano; sopra
//    i 300 € serve ripetere;
//  - senza campo la corsa resta sul telefono e parte dopo, una volta sola,
//    con la sua giornata e la sua ora; se la risposta si era persa, niente
//    doppione;
//  - le funzioni ricopiate dal widget sono ancora identiche.
// Scriptable, Comandi Rapidi e Firestore qui sono imitati: il giro vero va
// provato sul telefono.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
process.env.TZ = 'Europe/Rome';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
const APP = 'file://' + join(RADICE, 'index.html');
const PROGRAMMA = readFileSync(join(RADICE, 'widget-iphone/NuovaCorsa.js'), 'utf8');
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.stack || e).split('\n').slice(0, 2).join(' ') + ' ***'); }
};

const CODICE = 'TMW1.' + Buffer.from(JSON.stringify({ k: 'AIzaProva', u: 'uid-prova', r: 'rinnovo-prova' })).toString('base64');
const CARTELLA = '/projects/taximanager-5ac5b/databases/(default)/documents/artifacts/taximanager-2026/users/uid-prova';
const semplice = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : v.doubleValue]));
const tipato = (o) => ({ document: { fields: Object.fromEntries(Object.entries(o).map(([k, v]) =>
  [k, typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : { integerValue: String(v) }])) } });

// Un telefono con Scriptable e un Cloud finto. `guasto(req)` puo' rispondere
// al posto suo: 'giu' (niente rete), 'persa' (arriva, ma la risposta no),
// oppure uno stato HTTP.
function telefono({ turni = [], corse = [], codice = CODICE } = {}) {
  const chiavi = new Map(); if (codice) chiavi.set('taximanager_widget_codice', codice);
  const file = new Map(); const archivio = new Map(corse.map((x, i) => ['v' + i, x]));
  const T = { chiavi, file, archivio, turni, richieste: [], guasto: () => null, uscita: null, avvisi: [], risposte: [] };
  T.attesa = () => JSON.parse(file.get('/doc/taximanager-corse-in-attesa.json') || '[]');
  T.create = () => [...archivio].filter(([k]) => !k.startsWith('v')).map(([, v]) => v);
  const cloud = (r) => {
    if (r.url.startsWith('https://securetoken.googleapis.com/')) return { stato: 200, json: { id_token: 'g' + T.richieste.length, expires_in: '3600', user_id: 'uid-prova' } };
    const [dove, query] = r.url.replace('https://firestore.googleapis.com/v1', '').split('?');
    const corpo = JSON.parse(r.body);
    if (dove === CARTELLA + ':runQuery') {
      const da = corpo.structuredQuery.where.fieldFilter.value.stringValue;
      if (corpo.structuredQuery.from[0].collectionId === 'taxi_records')
        return { stato: 200, json: [...archivio.values()].filter(x => x.data === da).map(tipato).concat([{ readTime: 'x' }]) };
      return { stato: 200, json: T.turni.filter(t => t.data >= da).map(tipato).concat([{ readTime: 'x' }]) };
    }
    if (dove === CARTELLA + ':runAggregationQuery') {
      const f = corpo.structuredAggregationQuery.structuredQuery.where.compositeFilter.filters.map(x => x.fieldFilter);
      const n = [...archivio.values()].filter(x => f.every(y => x[y.field.fieldPath] === y.value.stringValue)).length;
      return { stato: 200, json: [{ result: { aggregateFields: { n: { integerValue: String(n) } } } }] };
    }
    if (dove === CARTELLA + '/taxi_records' && r.method === 'POST') {
      const id = new URLSearchParams(query).get('documentId');
      if (archivio.has(id)) return { stato: 409, json: { error: { status: 'ALREADY_EXISTS' } } };
      archivio.set(id, semplice(corpo.fields));
      return { stato: 200, json: {} };
    }
    return { stato: 404, json: {} };
  };
  T.S = {
    Keychain: { contains: k => chiavi.has(k), get: k => chiavi.get(k), set: (k, v) => chiavi.set(k, v), remove: k => chiavi.delete(k) },
    FileManager: { local: () => ({ documentsDirectory: () => '/doc', joinPath: (a, b) => a + '/' + b, fileExists: p => file.has(p),
      readString: p => file.get(p), writeString: (p, v) => file.set(p, v), remove: p => file.delete(p),
      listContents: d => [...file.keys()].filter(k => k.startsWith(d + '/')).map(k => k.slice(d.length + 1)) }) },
    Request: class {
      constructor(url) { this.url = url; }
      async loadJSON() {
        T.richieste.push(this);
        const g = T.guasto(this);
        if (g === 'giu') throw new Error('offline');
        if (g && g.json) { this.response = { statusCode: g.stato }; return g.json; }
        if (typeof g === 'number') { this.response = { statusCode: g }; return { error: {} }; }
        const r = cloud(this);
        if (g === 'persa') throw new Error('timeout');
        this.response = { statusCode: r.stato }; return r.json;
      }
    },
    Alert: class {
      addAction() {} addDestructiveAction() {} addCancelAction() {}
      async presentAlert() { T.avvisi.push(this.title + ' | ' + this.message); return T.risposte.length ? T.risposte.shift() : -1; }
    },
    config: { runsInApp: false }, args: { shortcutParameter: null },
    Script: { complete() { T.finito = true; }, setShortcutOutput(t) { T.uscita = t; } }
  };
  T.avvia = async (prova) => {
    globalThis.__taximanagerProva = prova;
    const nomi = Object.keys(T.S);
    const fn = new (Object.getPrototypeOf(async function () {}).constructor)(...nomi, PROGRAMMA);
    await fn(...nomi.map(n => T.S[n]));
    return globalThis.__taximanagerCorsa;
  };
  return T;
}
const TURNO = [{ data: '2026-12-22', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true, turno: 'Le otto' }];
const ORA = new Date('2026-12-22T10:15:00');
const crea = (r) => r.url.includes('/taxi_records?documentId=');

await caso('le funzioni ricopiate dal widget sono identiche', async () => {
  const pezzo = (t, n) => {
    const m = t.match(new RegExp('^(?:async )?(?:function|class) ' + n + '\\b.*$', 'm'));
    if (!m) return (t.match(new RegExp('^const ' + n + ' = .*$', 'm')) || [])[0];
    return m[0].endsWith('}') ? m[0] : t.slice(m.index, t.indexOf('\n}\n', m.index) + 2);
  };
  for (const n of ['PROGETTO', 'APP_ID', 'SITO', 'CHIAVE_CODICE', 'CHIAVE_TOKEN', 'SPEZZATO', 'due', 'isoDi', 'spostaGiorno', 'importoDi', 'isRiposo', 'pausaDelTurno', 'oreFinora',
    'turnoVivo', 'giornoDiLavoro', 'ripartenzaLimite', 'euro', 'daBase64', 'leggiCodice', 'Fermo', 'gettone', 'valore', 'interroga', 'filtro']) {
    const a = pezzo(WIDGET, n), b = pezzo(PROGRAMMA, n);
    if (!a || a !== b) c('identica: ' + n, false, { a: a && a.slice(0, 80), b: b && b.slice(0, 80) }); else ok++;
  }
  const W = await telefono().avvia(true);
  c('sotto il quarto d\'ora niente media, come l\'app', HTML.includes('const ORE_MINIME_EURO_ORA = 0.25;') && PROGRAMMA.includes('const ORE_MINIME_EURO_ORA = 0.25;'));
  c('la soglia e\' quella dell\'app', HTML.includes(`const SOGLIA_CORSA_STRANA = ${W.SOGLIA_CORSA_STRANA};`));
});

await caso('importi e pagamenti', async () => {
  const W = await telefono().avvia(true);
  const buoni = { '23,50': 23.5, '23.5': 23.5, '20': 20, ' 1.234,50 € ': 1234.5, '2.350': 2350, '1 500,50': 1500.5, '0,50': 0.5 };
  for (const [t, v] of Object.entries(buoni)) c(`«${t}» = ${v}`, W.leggiImporto(t) === v, W.leggiImporto(t));
  for (const t of ['', 'abc', '-5', '1,234.50', '12,345', '12,50,30', '1e3', '1 50', '23 abc', 'Infinity']) c(`«${t}» si rifiuta`, Number.isNaN(W.leggiImporto(t)), W.leggiImporto(t));
  // ogni pagamento si salva con un nome che l'app offre nelle corse
  const blocco = HTML.slice(HTML.indexOf('function opzioniMetodo('));
  const offerti = [...blocco.slice(blocco.indexOf(": [['Contanti'"), blocco.indexOf('];')).matchAll(/\['([^']+)', '([^']+)'\]/g)];
  c('i 7 pagamenti dell\'app', offerti.length === 7, offerti.map(x => x[1]));
  for (const [, salva, legge] of offerti) c(`«${legge}» -> ${salva}`, W.METODI[legge.toLowerCase()] === salva, W.METODI[legge.toLowerCase()]);
  const T = telefono({ turni: TURNO }); const N = await T.avvia(true);
  for (const t of ['0\nPOS\n', 'abc\nPOS\n', '20\nBancomat\n', '20', '']) {
    const r = await N.nuovaCorsa(t, ORA);
    c(`${JSON.stringify(t)}: non salvata, e lo dice`, /^(NON salvata|Ripeti|Annullata)/.test(r), r);
  }
  c('e niente e\' partito ne\' resta in attesa', T.richieste.length === 0 && T.attesa().length === 0);
});

const b = await chromium.launch();
await caso('la frase detta a Siri', async () => {
  const P = await telefono().avvia(true);
  const f = (x) => { const r = P.leggiRichiesta(x); return r.annullata ? 'annullata' : r.ripeti ? 'ripeti' : [r.importo, r.metodo, r.tratta].join('|'); };
  const attesi = {
    '23,50 POS': '23.5|POS|', '23,50 € pos.': '23.5|POS|', '€23,50 Pos': '23.5|POS|', '23.50 P.O.S.': '23.5|POS|', '23:50 POS': '23.5|POS|',
    '23 e 50 POS': '23.5|POS|', '23 euro e 50 centesimi con carta di credito': '23.5|POS|', '23 euro 50 bancomat': '23.5|POS|',
    'ventitré e cinquanta contanti': '23.5|Contanti|', 'otto e mezzo satispay': '8.5|Satispay|', 'Otto euro in contanti': '8|Contanti|', 'centoventotto euro conto': '128|Conto|',
    '8 virgola 5 contanti': '8.5|Contanti|', '8 e 5 centesimi contanti': '8.05|Contanti|', '20 euro Satis Pay': '20|Satispay|', '20 we taxi': '20|WeTaxi|', '20 ui taxi': '20|WeTaxi|',
    '20 buono': '20|Buoni|', '20 importi': '20|Aggiunta importi|', '20 a conto': '20|Conto|', '1.250,00 pos': '1250|POS|',
    'POS 23,50': '23.5|POS|', 'pagamento contanti 15 euro stazione': '15|Contanti|Stazione', 'corsa da 15 euro POS': '15|POS|',
    '20 contanti aeroporto': '20|Contanti|Aeroporto', '20 POS da via Roma 15 a corso Venti Settembre': '20|POS|Da via Roma 15 a corso Venti Settembre',
    '20 POS nessuna tratta': '20|POS|', '20 POS senza tratta': '20|POS|', '20 POS, tratta nessuna.': '20|POS|', '20 POS tratta Porta Nuova': '20|POS|Porta Nuova', '20 POS no': '20|POS|',
    '': 'annullata', '  ': 'annullata', 'Annulla': 'annullata', 'niente': 'annullata',
    '23 50 POS': 'ripeti', '23 e 5 POS': 'ripeti', '23,505 POS': 'ripeti', '1,234.50 POS': 'ripeti', '20': 'ripeti', '20 euro': 'ripeti', 'POS': 'ripeti', '20 aeroporto': 'ripeti',
    '20 contanti no POS': 'ripeti', '0 contanti': 'ripeti', 'aeroporto 20 POS': 'ripeti', '-20 POS': 'ripeti', '20 30 contanti': 'ripeti', 'cento venti contanti': 'ripeti', '20 postino': 'ripeti', '20,50,10 POS': 'ripeti', '12:5 POS': 'ripeti', '2e3 POS': 'ripeti', '20 euro 150 POS': 'ripeti', '20 POS 50': 'ripeti', '20 POS e cinquanta': 'ripeti',
    // i rilievi della revisione: importi e pagamenti sbagliati che passavano
    ...Object.fromEntries(['20 euro, no, 25 POS', '20 euro, anzi 25 POS', '20 contanti, no, 25', '20 euro, scusa, 25 euro contanti', 'POS 20 anzi 25', '50 centesimi contanti', 'POS 50 centesimi',
      'due corse da 20 euro POS', 'POS due corse da 20', '2 per 20 euro contanti', '20 mila POS', 'POS 20 mila', '20 POS e 50 centesimi aeroporto', '20 POS e mezzo', '20 POS e 50 aeroporto', '20 POS 50 aeroporto',
      '23\'50 POS', '23/50 POS', 'POS 23/50', 'POS 23\'50', '8½ contanti', 'contanti 8½', '20+5 POS', 'POS 20+5', '20 euro no POS', '20 niente POS', '20 euro non contanti', '23,50 via del Conto', '23,50 ristorante Buono',
      '20 euro aeroporto POS', 'duecento e venti POS', '200 e 20 POS', '8:05 POS', '20 contanti anzi POS', '20 POS contanti', '20 POS aeroporto contanti', '20 POS per 2', '20 POS non lo so', 'contanti 20 POS', '20 POS aeroporto 25 euro'].map(x => [x, 'ripeti'])),
    ...Object.fromEntries(['un euro POS 8 Gallery', 'un euro contanti 20 settembre', ...['cioè 25', 'facciamo 25', 'aspetta 25', 'meglio 25', 'macché 25', 'diventa trenta', 'o 25', 'più 5', 'meno 5', 'e poi 5', 'aeroporto 25,50', 'via Roma 25,50',
      'aeroporto 23:50', 'aeroporto 25', 'aeroporto venticinque', 'via Roma o 25', 'via Roma 15, 25', 'via Roma fai 25', 'aeroporto e mezzo', '8 Gallery', 'del contanti', 'via contanti', 'stazione satispay'].map(x => '20 POS ' + x), '20 contanti del POS', '20 contanti via POS'].map(x => [x, 'ripeti'])),
    'un euro contanti': '1|Contanti|', 'Un euro contanti prova': '1|Contanti|Prova', '20 POS corsa aeroporto': '20|POS|Aeroporto', 'euro 23,50 contanti': '23.5|Contanti|', '18,50 - POS': '18.5|POS|', '18,50: POS': '18.5|POS|',
    '20 POS cancello aeroporto': '20|POS|Cancello aeroporto', '20 POS Santa Maria delle Grazie': '20|POS|Santa Maria delle Grazie', '20 POS aeroporto grazie': '20|POS|Aeroporto', '20 POS via 20 Settembre': '20|POS|Via 20 Settembre', '20 POS terminal 2': '20|POS|Terminal 2',
    '20\nPOS\nSanta Maria delle Grazie 8,50': '20|POS|Santa Maria delle Grazie 8,50',
    '20 POS annulla': 'annullata', '20 euro cancella': 'annullata',
    ...Object.fromEntries(['e nessuna tratta', 'nessuna destinazione', 'senza destinazione', 'non c\'è tratta', 'nessuna tratta grazie', 'grazie', 'per favore', 'e basta con carta'.slice(8)].map(x => ['20 POS ' + x, '20|POS|'])),
    '23,50 con la carta': '23.5|POS|', '20 sul POS': '20|POS|', '20 al pos': '20|POS|', '20 pagati in contanti': '20|Contanti|', '20 pos/carta': '20|POS|', '20 POS bancomat': '20|POS|', '20 con un buono': '20|Buoni|',
    '23,50 POS via Conto Verde': '23.5|POS|Via Conto Verde', '20 contanti via della Posta': '20|Contanti|Via della Posta', '20 contanti piazza XX Settembre': '20|Contanti|Piazza XX Settembre', '20 POS Porta Nuova': '20|POS|Porta Nuova',
    'ventun euro contanti': '21|Contanti|', 'ho fatto 20 euro POS': '20|POS|', 'segna 20 euro POS': '20|POS|', '20 satispei': '20|Satispay|', '20 satisfy': '20|Satispay|', '220 POS': '220|POS|', '200 euro e 20 POS': '200.2|POS|', '20 Pos.': '20|POS|', '20, POS': '20|POS|', '20 euro, contanti, hotel Conte Verde': '20|Contanti|Hotel Conte Verde'
  };
  for (const [x, v] of Object.entries(attesi)) if (f(x) === v) ok++; else c('frase: «' + x + '»', false, [f(x), v]);
  c(Object.keys(attesi).length + ' frasi provate', true);
  c('tre righe: «nessuna» come tratta', f('20\nPOS\nNessuna tratta') === '20|POS|', f('20\nPOS\nNessuna tratta'));
  const T = telefono({ turni: TURNO, corse: [{ data: '2026-12-22', tipo: 'ENTRATA' }] }); const Q = await T.avvia(true);
  c('non capita: comincia con «Ripeti», niente salvato e niente al Cloud', (await Q.nuovaCorsa('20 aeroporto', ORA)).startsWith('Ripeti: ') && T.richieste.length === 0 && T.attesa().length === 0);
  c('annullata: niente salvato', (await Q.nuovaCorsa('', ORA)).startsWith('Annullata') && T.richieste.length === 0);
  let r = await Q.nuovaCorsa('ventitré e cinquanta POS', ORA);
  c('capita: salvata, col numero in sequenza', r.startsWith('Salvata: 23,50 € · POS · Corsa #2') && T.create().length === 1 && T.create()[0].importo === 23.5 && T.create()[0].metodo === 'POS', r);
  r = await Q.nuovaCorsa('2350 POS', ORA);
  c('virgola persa: chiede di ripetere', r.startsWith('Ripeti: 2.350,00 €') && T.create().length === 1, r);
  r = await Q.nuovaCorsa('23,50 POS', new Date(ORA.getTime() + 20000));
  c('e la frase corretta passa', r.startsWith('Salvata: 23,50 €') && T.create().length === 2, r);
});

await caso('la stessa riga del tasto veloce dell\'app', async () => {
  const scenari = [
    { nome: 'di giorno', ora: '2026-12-22T10:15:00', turni: TURNO, corse: 2, importo: '23,50', metodo: 'POS' },
    { nome: 'cifra tonda, Importi', ora: '2026-12-22T10:15:00', turni: TURNO, corse: 0, importo: '20', metodo: 'Aggiunta importi' },
    { nome: 'di notte sul turno di ieri', ora: '2026-12-23T02:05:00', turni: [{ data: '2026-12-22', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true, turno: 'La notte' }], corse: 1, importo: '18,5', metodo: 'Contanti' },
    { nome: 'notte di capodanno', ora: '2027-01-01T01:30:00', turni: [{ data: '2026-12-31', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true, turno: 'La notte' }], corse: 0, importo: '40', metodo: 'Satispay' }
  ];
  for (const s of scenari) {
    const gia = Array.from({ length: s.corse }, (_, i) => ({ id: 'g' + i, data: '2026-12-22', tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 10 }))
      .concat([{ id: 'u', data: '2026-12-22', tipo: 'USCITA', categoria: 'Carburante', metodo: 'POS', importo: 50 }]);
    const ctx = await b.newContext({ locale: 'it-IT', timezoneId: 'Europe/Rome' });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(new Date(s.ora));
    await p.goto(APP);
    await p.evaluate(({ gia, turni }) => {
      localStorage.clear(); localStorage.setItem('taxi_voci_fisse_avviato', 'si');
      localStorage.setItem('taxi_records', JSON.stringify(gia));
      localStorage.setItem('taxi_shifts', JSON.stringify(turni.map((t, i) => ({ id: 't' + i, ...t }))));
    }, { gia, turni: s.turni });
    await p.goto(APP);
    await p.waitForFunction(() => typeof window.switchTab === 'function');
    const app = await p.evaluate(async ({ importo, metodo }) => {
      switchTab('giornata');
      await new Promise(r => setTimeout(r, 300));
      const prima = new Set(window.dailyRecords.map(x => x.id));
      document.getElementById('corsa-lampo').value = importo;
      corsaLampo(metodo);
      return window.dailyRecords.find(x => !prima.has(x.id));
    }, s);
    await ctx.close();
    const T = telefono({ turni: s.turni, corse: gia });
    const frase = await (await T.avvia(true)).nuovaCorsa(`${s.importo}\n${s.metodo}\n`, new Date(s.ora));
    const mia = T.create()[0] || {};
    const senzaId = ({ id, ...r }) => JSON.stringify(Object.entries(r).sort());
    c(`${s.nome}: ${frase}`, app && senzaId(app) === senzaId(mia), { app, mia });
    c('   identificativo della stessa forma', app && /^\d{16}$/.test(app.id) && /^\d{16}$/.test(mia.id), [app && app.id, mia.id]);
    c('   niente resta in attesa', T.attesa().length === 0);
  }
});
await b.close();

await caso('tratta, fuori turno, solo creazioni', async () => {
  const T = telefono({ turni: TURNO }); const W = await T.avvia(true);
  const f = await W.nuovaCorsa('23,50\npos\n  Porta Nuova –\n Caselle ', ORA);
  c('la tratta scritta e\' il nome', T.create()[0].categoria === 'Porta Nuova – Caselle' && f === 'Salvata: 23,50 € · POS · Porta Nuova – Caselle.', f);
  const chi = T.richieste.map(r => r.method + ' ' + r.url.split('?')[0].split('/').pop());
  c('gettone, turni, creazione: tutte POST', chi.join() === 'POST token,POST uid-prova:runQuery,POST taxi_records,POST uid-prova:runAggregationQuery', chi);
  const f2 = await W.nuovaCorsa('10\nPOS\n', new Date('2026-12-22T21:00:00'));
  c('fuori turno si salva e lo dice', T.create().length === 2 && f2.includes('fuori turno'), f2);
  c('nessuna modifica o cancellazione', !T.richieste.some(r => r.method !== 'POST' || /:commit|:batchWrite/.test(r.url)));
  const T2 = telefono({ turni: TURNO }); T2.guasto = r => r.url.includes('Aggregation') ? 400 : null;
  await (await T2.avvia(true)).nuovaCorsa('10\nPOS\n', ORA);
  c('se il conto non riesce la corsa si salva lo stesso', T2.create().length === 1 && T2.create()[0].categoria === 'Corsa', T2.create());
});

await caso('la virgola dimenticata', async () => {
  const T = telefono({ turni: TURNO }); const W = await T.avvia(true);
  const min = (n) => new Date(ORA.getTime() + n * 60000);
  const f = await W.nuovaCorsa('2350\nPOS\n', ORA);
  c('2350 la prima volta non si salva', f.startsWith('NON salvata: 2.350,00 €') && T.create().length === 0 && T.attesa().length === 0, f);
  await W.nuovaCorsa('2350\nContanti\n', min(1));
  c('con un altro pagamento si richiede', T.create().length === 0);
  await W.nuovaCorsa('2350\nContanti\n', min(2));
  c('ripetuta uguale si salva', T.create().length === 1);
  await W.nuovaCorsa('2350\nContanti\n', min(3));
  c('la conferma vale una volta', T.create().length === 1);
  await W.nuovaCorsa('2350\nContanti\n', min(9));
  c('dopo 5 minuti si richiede', T.create().length === 1);
  await W.nuovaCorsa('300\nPOS\n', min(10));
  c('300 € passa subito', T.create().length === 2);
});

await caso('senza campo: resta in attesa e parte una volta sola', async () => {
  const notte = [{ data: '2026-12-22', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true }];
  const T = telefono({ turni: notte }); const W = await T.avvia(true);
  T.guasto = () => 'giu';
  const f = await W.nuovaCorsa('15\nPOS\nMolinette', new Date('2026-12-23T01:10:00'));
  c('dice che e\' in attesa e di non riscriverla', f.startsWith('In attesa: 15,00 €') && f.includes('non riscriverla') && T.attesa().length === 1, f);
  T.guasto = () => null;
  const f2 = await W.nuovaCorsa('30\nContanti\nCaselle', new Date('2026-12-23T12:00:00'));
  const vecchia = T.create().find(x => x.importo === 15);
  c('parte con la giornata e l\'ora sue', vecchia && vecchia.data === '2026-12-22' && vecchia.ora === '01:10', vecchia);
  c('la risposta la nomina', f2.includes('quelle in attesa: 15,00 € · POS (22/12)'), f2);
  c('due corse e attesa vuota', T.create().length === 2 && T.attesa().length === 0);

  const P = telefono({ turni: TURNO }); const X = await P.avvia(true);
  P.guasto = r => crea(r) ? 'persa' : null;
  const fp = await X.nuovaCorsa('12\nPOS\nA', ORA);
  c('e dice che potrebbe essere arrivata', fp.includes('Potrebbe essere già arrivata'), fp);
  c('risposta persa: e\' arrivata ma resta in attesa', P.create().length === 1 && P.attesa().length === 1);
  P.guasto = () => null;
  await X.nuovaCorsa('14\nPOS\nB', new Date('2026-12-22T11:00:00'));
  c('nessun doppione', P.create().length === 2 && P.attesa().length === 0, P.create());
});

await caso('«Ripeti» dice cosa ha sentito', async () => {
  const T = telefono({ turni: TURNO }); const W = await T.avvia(true);
  const di = (x) => W.nuovaCorsa(x, ORA);
  for (const x of ['14 50 POS', '14, 50 POS', 'POS 14, 50', '14, 50 € POS']) {
    const r = await di(x);
    c(`«${x}»`, r === `Ripeti: ho sentito «${x}». Se è 14,50 di' 14 euro e 50, e subito dopo il pagamento.`, r);
  }
  let r = await di('14,50 aeroporto');
  c('manca il pagamento: frase e motivo', r.startsWith('Ripeti: ho sentito «14,50 aeroporto». Non ho capito il pagamento'), r);
  r = await di('20 POS via Roma ' + 'x'.repeat(80) + ' anzi 25');
  c('frase lunga: tagliata', r.startsWith('Ripeti: ho sentito «20 POS via Roma') && r.includes('…».') && r.length < 260, r);
  for (const [x, motivo] of [['20 POS via Roma 15 25', 'Non sono sicuro'], ['14,50 aeroporto 10 30', 'Non ho capito il pagamento'], ['20 POS contanti via Roma 15 20', 'Ho sentito due pagamenti']]) {
    r = await di(x);
    c(`«${x}»: i numeri della via non sono l'incasso`, r.includes(`». ${motivo}`) && !r.includes('Se è'), r);
  }
  r = await di('100 50 POS');
  c('centinaia tonde: suggerisce una frase che funziona', r.includes('di\' 100 euro e 50') && W.leggiRichiesta('100 euro e 50 POS').importo === 100.5, r);
  c('niente salvato, niente in attesa, niente rete', T.create().length === 0 && T.attesa().length === 0 && T.richieste.length === 0);
  r = await di('14 euro e 50 POS');
  c('ridetta come suggerito: salvata 14,50', r.startsWith('Salvata: 14,50 € · POS') && T.create()[0].importo === 14.5, r);
});

await caso('WeTaxi come lo scrive Siri', async () => {
  const W = await telefono({}).avvia(true);
  for (const x of ['WeTaxi', 'We-Taxi', 'Wii Taxi', 'Way taxi', 'Hey taxi', 'Ehi taxi', 'e taxi', 'è taxi', 'With taxi', 'Week taxi', 'Oui taxi', 'Ue taxi', 'By taxi', 'quei taxi', 'Guitaxi', 'taxi', 'in taxi', 'e tassì', 'we tax', 'con we taxi', 'euro way taxi']) {
    const r = W.leggiRichiesta('14,50 € ' + x), q = W.leggiRichiesta('14 e 50 ' + x + ' aeroporto');
    c(`«${x}»`, r.metodo === 'WeTaxi' && r.importo === 14.5 && r.tratta === '' && q.metodo === 'WeTaxi' && q.importo === 14.5 && q.tratta === 'Aeroporto', { r, q });
  }
  for (const [x, metodo] of [['14,50 buoni taxi', 'Buoni'], ['14,50 conto taxi', 'Conto'], ['14,50 POS posteggio taxi', 'POS'], ['14,50 contanti stazione taxi', 'Contanti'],
    ['14,50 radio taxi', undefined], ['14,50 posteggio taxi', undefined], ['14,50 via taxi', undefined], ['14,50 no taxi', undefined], ['taxi 20 euro', undefined], ['14,50 Hey taxi contanti', undefined], ['14,50 contanti we taxi', undefined], ['14,50 via Tasso', undefined],
    ['un taxi', undefined], ['ho fatto un taxi', undefined], ['un taxi per l\'aeroporto', undefined], ['sei taxi', undefined], ['14,50 it taxi', undefined], ['14,50 uber taxi', undefined], ['14,50 Asti taxi', undefined], ['20 mila taxi', undefined], ['14,50 mica taxi', undefined], ['14,50 taxi visa', undefined],
    ['otto euro taxi', 'WeTaxi'], ['8 taxi', 'WeTaxi'], ['otto e mezzo taxi', 'WeTaxi'], ['otto WeTaxi', 'WeTaxi']])
    c(`«${x}»: ${metodo || 'chiede'}`, W.leggiRichiesta(x).metodo === metodo, W.leggiRichiesta(x));
});

await caso('WeTaxi: la tratta resta intera', async () => {
  const W = await telefono({}).avvia(true);
  for (const [x, tratta] of [['14,50 WeTaxi zona taxi Porta Nuova', 'Zona taxi Porta Nuova'], ['WeTaxi 14,50 area taxi Lingotto', 'Area taxi Lingotto'], ['14,50 WeTaxi taxi Lingotto', 'Taxi Lingotto']])
    c(`«${x}»`, W.leggiRichiesta(x).metodo === 'WeTaxi' && W.leggiRichiesta(x).tratta === tratta, W.leggiRichiesta(x));
});

await caso('la corsa detta a meta\'', async () => {
  const giro = async (...frasi) => {
    const T = telefono({ turni: TURNO }); const W = await T.avvia(true); const out = [];
    for (const f of frasi) out.push(typeof f === 'string' ? await W.nuovaCorsa(f, ORA) : await W.nuovaCorsa(f[0], new Date(ORA.getTime() + f[1] * 60000)));
    return { out, corse: T.create().map(x => `${x.importo} ${x.metodo} ${x.categoria}`), attesa: T.attesa().length, meta: [...T.file.keys()].some(k => k.includes('a-meta')) };
  };
  const va = async (nome, frasi, attese) => { const g = await giro(...frasi); c(nome, g.corse.join() === attese.join() && g.attesa === 0, g); return g; };
  let g = await va('«150 €», poi «POS»: 150 POS (la schermata delle 14:06)', ['150 €', 'POS'], ['150 POS Corsa #1']);
  c('...e la cifra non si ricorda piu\'', !g.meta);
  await va('poi «contanti aeroporto»', ['14,50', 'contanti aeroporto'], ['14.5 Contanti Aeroporto']);
  await va('poi «ha pagato con il POS»', ['14 euro e 50', 'ha pagato con il POS'], ['14.5 POS Corsa #1']);
  await va('poi «POS via Roma 15»', ['20', 'POS via Roma 15'], ['20 POS Via Roma 15']);
  await va('poi la frase intera giusta: vale quella', ['150 €', '15 euro POS'], ['15 POS Corsa #1']);
  await va('poi un\'altra cifra sola: vale l\'ultima', ['150 €', '15 €', 'POS'], ['15 POS Corsa #1']);
  await va('pagamento sentito male, poi giusto', ['20 €', 'posto', 'POS'], ['20 POS Corsa #1']);
  await va('poi annulla, poi POS: niente', ['20 €', 'annulla', 'POS'], []);
  await va('dopo tre minuti non vale piu\'', ['20 €', ['POS', 3]], []);
  await va('una correzione non si attacca', ['150 €', 'anzi 25 POS', 'POS'], []);
  await va('ne\' un secondo numero', ['150 €', 'POS 14 50', 'POS'], []);
  await va('ne\' due pagamenti', ['20 €', 'contanti no POS'], []);
  // I rilievi della revisione: nessuna di queste salva una cifra sbagliata
  for (const f of [['14 euro e', 'POS'], ['14 e', 'POS'], ['14 virgola', 'POS'], ['20 euro a testa', 'POS'], ['20 aeroporto', 'POS'], ['150 €', 'un attimo', 'POS'], ['150 €', 'sei sicuro', 'POS'],
    ['14 euro', 'e mezzo POS'], ['14 euro', 'e mezzo', 'POS'], ['14 euro', 'virgola 50 POS'], ['14 euro', 'e 50 POS'], ['14 euro', 'euro e 50 POS'], ['20 €', 'anzi', 'POS'], ['20 €', 'no sbagliato', 'POS'], ['20 €', 'importo sbagliato', 'POS'], ['20 €', 'mille POS', 'POS'],
    ['150 €', 'posso ripetere'], ['150 €', 'importo errato'], ['150 €', 'il conto è errato'], ['150 €', 'due buoni'], ['35 €', 'POS 8 Gallery'], ['35 €', 'contanti venti settembre'],
    ['14 euro e', '50 POS'], ['14 euro e', '50', 'POS'], ['14 euro e', 'cinquanta', 'POS'], ['14 virgola', '50 €', 'POS'], ['80 €', 'otto POS', 'POS'], ['150 €', 'euro quindici POS', 'POS'], ['150 €', '2 buoni', 'POS'], ['150 €', '1 POS', 'POS'], ['150 €', 'importo', '25', 'boh'], ['150 €', 'il POS è rotto'], ['150 €', 'che taxi hai detto'], ['150 €', 'zona taxi'], ['150 €', 'due taxi'], ['150 €', 'taxi visa'], ['150 €\n', 'POS'], ['20 €', '\nPOS\n'], ['20 €', 'lascia stare', 'POS'], ['20 €', 'altro', ['ancora', 1.5], ['POS', 2.5]]])
    await va('niente: ' + f.map(x => '«' + String(typeof x === 'string' ? x : x[0]).trim() + '»').join(' '), f, []);
  await va('«150 €», «un buono»: il pagamento, non un euro', ['150 €', 'un buono'], ['150 Buoni Corsa #1']);
  await va('«150», «euro POS»', ['150', 'euro POS'], ['150 POS Corsa #1']);
  await va('«150 €», «POS 14,50»: frase intera', ['150 €', 'POS 14,50'], ['14.5 POS Corsa #1']);
  await va('«150 €», «un euro POS»: frase intera', ['150 €', 'un euro POS'], ['1 POS Corsa #1']);
  await va('«150 €», «Hey taxi»', ['150 €', 'Hey taxi'], ['150 WeTaxi Corsa #1']);
  await va('«150 €», «way taxi aeroporto»', ['150 €', 'way taxi aeroporto'], ['150 WeTaxi Aeroporto']);
  await va('«150 €», «importi»', ['150 €', 'importi'], ['150 Aggiunta importi Corsa #1']);
  await va('«150 €», «35 POS»: vale la nuova', ['150 €', '35 POS'], ['35 POS Corsa #1']);
  await va('tagliata, poi tutto con euro', ['14 euro e', '14 euro e 50 POS'], ['14.5 POS Corsa #1']);
  await va('«POS» da solo, senza cifra prima: niente', ['POS'], []);
  await va('cifra dubbia: non si ricorda', ['14 50', 'POS'], []);
  g = await giro('350 €', 'POS', '350 euro POS');
  c('sopra i 300 chiede conferma, e dice la frase', g.out[1].startsWith('Ripeti: 350,00 €') && g.out[1].includes('350 euro POS') && g.corse.length === 1, g);
});

await caso('riposo, Cloud al limite, accesso', async () => {
  const T = telefono({ turni: [{ data: '2026-12-22', inizio: '', fine: '', ore: 0, lavorato: false, turno: 'Malattia' }] });
  const f = await (await T.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
  c('giorno di riposo: non si salva', f.startsWith('NON salvata') && f.includes('22/12') && f.includes('Malattia') && T.create().length === 0 && T.attesa().length === 0, f);

  for (const [stato, parola] of [[429, 'al limite'], [403, 'rifiuta'], [500, 'non raggiungibile']]) {
    const Q = telefono({ turni: TURNO }); Q.guasto = r => r.url.includes('firestore') ? stato : null;
    const g = await (await Q.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
    c(`${stato}: resta in attesa`, g.startsWith('In attesa') && g.includes(parola) && Q.attesa().length === 1, g);
  }
  // Letture finite, scritture no: la corsa si registra lo stesso (22/12/2026)
  const soloLetture = r => /runQuery|runAggregation/.test(r.url) ? 429 : null;
  const L = telefono({ turni: TURNO }); L.guasto = soloLetture;
  L.file.set('/doc/taximanager-corse-in-attesa.json', JSON.stringify([{ id: '7', uid: 'uid-prova', quando: new Date('2026-12-22T11:54:00').getTime(), importo: 5, metodo: 'POS', tratta: '' }]));
  const WL = await L.avvia(true);
  const fl = await WL.nuovaCorsa('15\nPOS\n', new Date('2026-12-22T12:30:00'));
  c('letture finite: salvata lo stesso, sulla giornata di oggi', fl.startsWith('Salvata') && fl.includes('non controllati') && L.create().length === 2 && L.create().every(x => x.data === '2026-12-22') && L.attesa().length === 0, { fl, a: L.create() });
  const notturno = [{ data: '2026-12-22', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true, turno: 'La notte' }];
  const Z = telefono({ turni: notturno }); const WZ = await Z.avvia(true);
  await WZ.nuovaCorsa('10\nPOS\nA', new Date('2026-12-22T21:00:00')); Z.guasto = soloLetture;
  await WZ.nuovaCorsa('11\nPOS\nB', new Date('2026-12-23T02:00:00'));
  c('...di notte, coi turni ricordati: sulla giornata di ieri', Z.create().length === 2 && Z.create()[1].data === '2026-12-22', Z.create());
  const Y = telefono({ turni: notturno }); Y.guasto = soloLetture;
  const fy = await (await Y.avvia(true)).nuovaCorsa('11\nPOS\nB', new Date('2026-12-23T02:00:00'));
  c('...di notte, senza saperli: chiede', fy.startsWith('Ripeti: 11,00 € · POS, il turno è cominciato oggi o ieri?') && Y.create().length === 0 && Y.attesa().length === 1, fy);
  const V = telefono({ turni: [{ data: '2026-12-22', inizio: '', fine: '', ore: 0, lavorato: false, turno: 'Riposo' }] }); const WV = await V.avvia(true);
  await WV.nuovaCorsa('11\nPOS\nB', ORA); V.guasto = soloLetture; const fv = await WV.nuovaCorsa('12\nPOS\nB', ORA);
  c('...riposo ricordato: aspetta, non si butta', fv.startsWith('In attesa') && V.attesa().length === 1, fv);
  // Quello che si ricorda di ieri puo' essere cambiato dopo l'ultima lettura
  const letto = new Date('2026-12-22T10:00:00').getTime();
  const mattina = { data: '2026-12-22', inizio: '05:00', fine: '13:00', ore: 8, lavorato: true, turno: 'La mattina' };
  for (const [nome, ricordati, ora, atteso] of [
    ['ieri la mattina, corsa alle 2', [mattina], '02:00', null],
    ['ieri riposo, corsa alle 2', [{ data: '2026-12-22', inizio: '', fine: '', ore: 0, lavorato: false, turno: 'Riposo' }], '02:00', null],
    ['ieri nessun turno, corsa alle 6:30', [], '06:30', null],
    ['ieri notte finita alle 3, corsa alle 4', [{ ...notturno[0], fine: '03:00', ore: 8 }], '04:00', null],
    ['ieri nessun turno, corsa alle 7:30', [], '07:30', '2026-12-23'],
    ['ieri notte fino alle 7, corsa alle 6:30', notturno, '06:30', '2026-12-22']]) {
    const K = telefono({ turni: notturno }); K.guasto = soloLetture;
    K.file.set('/doc/taximanager-corse-turni.json', JSON.stringify({ uid: 'uid-prova', da: '2026-12-21', quando: letto, turni: ricordati }));
    await (await K.avvia(true)).nuovaCorsa('11\nPOS\nB', new Date('2026-12-23T' + ora + ':00'));
    c('...a memoria, ' + nome + ': ' + (atteso ? 'sul ' + atteso : 'aspetta'), atteso ? (K.create()[0] || {}).data === atteso : K.create().length === 0 && K.attesa().length === 1, K.create());
  }
  const U = telefono({ turni: notturno }); const WU = await U.avvia(true);
  await WU.nuovaCorsa('10\nPOS\nA', new Date('2026-12-22T21:00:00')); U.chiavi.set('taximanager_widget_codice', CODICE);
  const fileT = JSON.parse(U.file.get('/doc/taximanager-corse-turni.json')); fileT.uid = 'altro'; U.file.set('/doc/taximanager-corse-turni.json', JSON.stringify(fileT)); U.guasto = soloLetture;
  await WU.nuovaCorsa('11\nPOS\nB', new Date('2026-12-23T02:00:00'));
  c('...i turni di un altro account non valgono', U.create().length === 1 && U.attesa().length === 1);
  const G = telefono({ turni: TURNO }); let volte = 0;
  G.guasto = r => crea(r) && volte++ === 0 ? 401 : null;
  await (await G.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
  c('gettone scaduto: si rinnova e si salva una volta', G.create().length === 1 && G.attesa().length === 0);

  const N = telefono({ codice: null });
  const h = await (await N.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
  c('senza codice: non salvata, dice cosa fare', h.startsWith('NON salvata') && h.includes('TaxiManager') && N.richieste.length === 0, h);

  // la corsa in attesa di un altro account non va in questo
  const A = telefono({ turni: TURNO });
  A.file.set('/doc/taximanager-corse-in-attesa.json', JSON.stringify([{ id: '1', uid: 'altro', quando: ORA.getTime(), importo: 99, metodo: 'POS', tratta: 'x' }]));
  await (await A.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
  c('le attese di un altro account restano ferme', A.create().length === 1 && A.attesa().length === 1);
  // un file di attesa rovinato si mette da parte, non si butta
  const R = telefono({ turni: TURNO }); R.file.set('/doc/taximanager-corse-in-attesa.json', '[{"id":');
  const fr = await (await R.avvia(true)).nuovaCorsa('15\nPOS\n', ORA);
  c('   e lo dice', fr.startsWith('Salvata') && fr.includes('non si legge'), fr);
  c('attesa illeggibile: messa da parte', R.create().length === 1 && [...R.file].some(([k, v]) => k.includes('illeggibili') && v === '[{"id":'));
});

await caso('ci si ferma a pensare al pagamento', async () => {
  const W = await telefono({}).avvia(true); const alle = s => new Date(`2026-12-23T12:00:${s}`);
  const r = [await W.nuovaCorsa('14 euro e 50', alle('00')), await W.nuovaCorsa('boh', alle('10')), await W.nuovaCorsa('POS', alle('20'))];
  c('prima domanda corta, la seconda con l\'elenco, poi salva', r[0] === 'Ripeti il pagamento: 14,50 €.' && r[1].startsWith('Ripeti: ho sentito «boh». Per 14,50 € manca il pagamento') && r[2].startsWith('Salvata: 14,50 € · POS'), r);
});

await caso('il punto ogni cinque corse', async () => {
  const riga = (data, importo, tipo = 'ENTRATA') => ({ data, tipo, importo, metodo: 'POS', categoria: 'x' });
  const prima = (n, data = '2026-12-22', importo = 10) => Array.from({ length: n }, () => riga(data, importo));
  const alle = (o, g = '2026-12-22') => new Date(`${g}T${o}:00`);
  const di = async (T, frase, ora) => (await T.avvia(true)).nuovaCorsa(frase, ora);
  const letteCorse = T => T.richieste.filter(r => /runQuery/.test(r.url) && r.body.includes('taxi_records')).length;

  let T = telefono({ turni: TURNO, corse: prima(3).concat(riga('2026-12-22', 99, 'USCITA'), riga('2026-12-21', 50)) });
  let r = await di(T, '7 euro e 50 POS', alle('09:00'));
  c('alla quarta niente, e le corse non si leggono', !r.includes('Sei a') && r.startsWith('Salvata: 7,50 €') && letteCorse(T) === 0, r);
  r = await di(T, '20 euro contanti', alle('10:00'));
  c('alla quinta totale e media sulle ore fatte finora', r === 'Salvata: 20,00 € · Contanti · Corsa #5. Sei a 5 corse: 57,50 €, media 28,75 € all\'ora.', r);
  r = await di(T, '20 euro contanti aeroporto', alle('10:30'));
  c('alla sesta niente', !r.includes('Sei a') && letteCorse(T) === 1, r);
  for (const x of ['11:00', '11:10', '11:20']) await di(T, '10 POS', alle(x));
  r = await di(T, '12,50 POS aeroporto', alle('12:00'));
  c('alla decima, anche con la tratta', r.endsWith('Sei a 10 corse: 120,00 €, media 30,00 € all\'ora.'), r);

  T = telefono({ turni: TURNO, corse: prima(5) }); r = await di(T, '10 POS', alle('10:00'));
  c('la quinta scritta a mano nell\'app: lo dice alla sesta', r.endsWith('Sei a 6 corse: 60,00 €, media 30,00 € all\'ora.'), r);
  r = await di(T, '10 POS', alle('10:05')); c('...una volta sola', !r.includes('Sei a'), r);

  T = telefono({ turni: TURNO, corse: prima(4) }); T.guasto = q => /runAggregation/.test(q.url) || /runQuery/.test(q.url) && q.body.includes('taxi_records') ? 429 : null;
  r = await di(T, '10 POS', alle('10:00')); c('letture finite: salvata, senza punto e senza errori', r.startsWith('Salvata: 10,00 €') && !r.includes('Sei a') && T.create().length === 1 && !T.attesa().length, r);
  T.guasto = () => null; r = await di(T, '10 POS', alle('10:30')); c('...e lo dice alla prima corsa dopo', r.includes('Sei a 6 corse: 60,00 €, media 24,00 €'), r);
  for (const g of ['giu', 500, 401]) { T = telefono({ turni: TURNO, corse: prima(4) }); T.guasto = q => /runQuery/.test(q.url) && q.body.includes('taxi_records') ? g : null;
    r = await di(T, '10 POS', alle('10:00')); c(`conto mancato (${g}): resta salvata`, r === 'Salvata: 10,00 € · POS · Corsa #5.' && T.create().length === 1 && !T.attesa().length, r); }

  T = telefono({ turni: TURNO, corse: prima(4) }); r = await di(T, '10 POS', alle('08:10')); c('sotto il quarto d\'ora: solo il totale', r.endsWith('Sei a 5 corse: 50,00 €.'), r);
  T = telefono({ turni: TURNO, corse: prima(4) }); r = await di(T, '10 POS', alle('21:00')); c('a turno finito: ore intere', r.endsWith('Sei a 5 corse: 50,00 €, media 4,17 € all\'ora.'), r);
  T = telefono({ turni: TURNO, corse: prima(4) }); r = await di(T, '10 POS', alle('07:30')); c('prima del turno: solo il totale', r.endsWith('Sei a 5 corse: 50,00 €.'), r);
  T = telefono({ turni: [], corse: prima(4) }); r = await di(T, '10 POS', alle('10:00')); c('senza turno: solo il totale', r.endsWith('Sei a 5 corse: 50,00 €.'), r);
  T = telefono({ turni: [{ data: '2026-12-22', inizio: '19:00', fine: '07:00', ore: 12, lavorato: true, turno: 'La notte' }], corse: prima(4) }); r = await di(T, '10 POS', alle('01:00', '2026-12-23'));
  c('di notte sul turno di ieri', r.endsWith('Sei a 5 corse: 50,00 €, media 8,33 € all\'ora.'), r);
  T = telefono({ turni: [{ data: '2026-12-22', inizio: '07:30', fine: '21:30', ore: 12, lavorato: true, turno: 'Lo spezzato (7:30-13:00 / 15:00-21:30)' }], corse: prima(4, '2026-12-22', 16) }); r = await di(T, '11 POS', alle('17:00'));
  c('Spezzato: senza la pausa', r.endsWith('Sei a 5 corse: 75,00 €, media 10,00 € all\'ora.'), r);

  T = telefono({ turni: TURNO, corse: prima(4) }); T.chiavi.set('taximanager_widget_nascosti', 'si'); r = await di(T, '10 POS', alle('10:00'));
  c('importi nascosti nel widget: solo il numero', r === 'Salvata: 10,00 € · POS · Corsa #5. Sei a 5 corse.' && WIDGET.includes("'taximanager_widget_nascosti'"), r);
  T = telefono({ turni: [{ data: '2026-12-22', inizio: '08:00', fine: '12:00', ore: 4, lavorato: true }, { data: '2026-12-22', inizio: '15:00', fine: '19:00', ore: 4, lavorato: true }], corse: prima(4) }); r = await di(T, '10 POS', alle('10:00'));
  c('due turni: il secondo non e\' ancora cominciato', r.endsWith('media 25,00 € all\'ora.'), r);
  T = telefono({ turni: TURNO, corse: prima(3) }); T.guasto = q => q.url.includes('firestore') ? 'giu' : null; await di(T, '10 POS', alle('09:50'));
  T.guasto = () => null; r = await di(T, '10 POS', alle('10:00'));
  c('la quinta era in attesa: contata', r.includes('Sei a 5 corse: 50,00 €, media 25,00 €') && r.includes('Partite anche'), r);
});

await caso('oggi o ieri?', async () => {
  const fermo = r => /runQuery|runAggregation/.test(r.url) ? 429 : null;
  const giro = async (passi, prima) => {
    const T = telefono({ turni: [] }); T.guasto = fermo; if (prima) prima(T); const W = await T.avvia(true); const out = [];
    for (const [f, o] of passi) out.push(await W.nuovaCorsa(f, new Date(/T/.test(o) ? o : `2026-12-23T${o}:00`)));
    return { out, corse: T.create().map(x => `${x.importo} ${x.data.slice(5)} ${x.ora}`), attesa: T.attesa().map(x => x.importo), T };
  };
  const va = async (nome, passi, corse, attesa = [], prima) => { const g = await giro(passi, prima); c(nome, g.corse.join() === corse.join() && g.attesa.join() === attesa.join(), g); return g; };
  let g = await va('alle 7, letture finite: chiede, «oggi», salvata', [['14 euro e 50 POS', '07:00'], ['oggi', '07:01']], ['14.5 12-23 07:00']);
  c('...e lo dice', g.out[0].startsWith('Ripeti: 14,50 € · POS, il turno è cominciato oggi o ieri?') && g.out[1] === 'Salvata: 14,50 € · POS (23/12).', g.out);
  g = await va('la corsa dopo non chiede piu\'', [['14 POS', '07:00'], ['di oggi', '07:01'], ['15 POS', '07:40']], ['14 12-23 07:00', '15 12-23 07:40']);
  c('...e dice la giornata', g.out[2].includes('giornata del 23/12') && g.out[2].startsWith('Salvata'), g.out);
  await va('«ieri»: sulla giornata di ieri, e la volta dopo richiede', [['14 POS', '03:00'], ['quello di ieri', '03:01'], ['15 POS', '06:30']], ['14 12-22 03:00'], [15]);
  await va('«oggi» non sposta la corsa della notte rimasta in attesa', [['14 POS', '03:00'], ['15 POS', '06:30'], ['oggi', '06:31']], ['15 12-23 06:30'], [14]);
  await va('«oggi» di ieri non vale domani', [['14 POS', '07:00'], ['oggi', '07:01'], ['15 POS', '2026-12-24T03:00:00']], ['14 12-23 07:00'], [15]);
  await va('risposta incomprensibile: richiede', [['14 POS', '07:00'], ['boh', '07:01'], ['oggi', '07:02']], ['14 12-23 07:00']);
  await va('«annulla»: tolta', [['14 POS', '07:00'], ['annulla', '07:01']], []);
  await va('un\'altra corsa invece della risposta: annulla poi toglie solo l\'ultima', [['14 POS', '07:00'], ['15 POS', '07:05'], ['annulla', '07:06']], [], [14]);
  await va('una cifra a meta\' chiude la domanda: annulla non tocca la corsa', [['14 POS', '07:00'], ['20 euro', '07:05'], ['annulla', '07:06']], [], [14]);
  await va('dopo dieci minuti «oggi» non e\' piu\' una risposta', [['14 POS', '07:00'], ['oggi', '07:11']], [], [14]);
  await va('«oggi» senza domanda: niente', [['oggi', '07:00']], []);
  await va('capodanno: va sull\'anno nuovo senza chiedere', [['14 POS', '2027-01-01T02:00:00']], ['14 01-01 02:00']);
  await va('rifiutata anche la scrittura: resta in attesa, e poi parte senza richiedere', [['14 POS', '07:00'], ['oggi', '07:01']], [], [14], T => { T.guasto = r => r.url.includes('firestore') ? 429 : null; });
  for (const x of ['', 'no', 'basta', 'stop', 'niente']) { g = await va(`«${x}» non cancella la corsa`, [['14 POS', '07:00'], [x, '07:01']], [], [14]); c('...e non richiede', g.out[1].startsWith('In attesa: 14,00 €'), g.out); }
  await va('«20 POS annulla» non tocca quella di prima', [['14 POS', '07:00'], ['20 POS annulla', '07:01']], [], [14]);
  for (const [x, o, d] of [['14 euro e 50 POS', 'ieri', '12-22'], ['14 euro e 50 POS', 'oggi', '12-23']])
    await va(`ridetta tutta la frase, poi «${o}»: una corsa sola`, [['14 euro e 50 POS', '07:00'], [x, '07:01'], [o, '07:02'], ], [`14.5 ${d} 07:00`]);
  await va('«14 euro e 50 POS oggi»: e\' la risposta', [['14 euro e 50 POS', '07:00'], ['14 euro e 50 POS oggi', '07:01']], ['14.5 12-23 07:00']);
  for (const [n, mezzo] of [['detta a pezzi', ['14 euro e 50', 'POS']], ['sentita male e ridetta', ['14 50 POS', '14 euro e 50 POS']], ['silenzio e ridetta', ['', '14 euro e 50 POS']]])
    await va(`${n}: una corsa sola`, [['14 euro e 50 POS', '07:00'], [mezzo[0], '07:01'], [mezzo[1], '07:02'], ['oggi', '07:03']], ['14.5 12-23 07:00']);
  await va('«oggi alle 6»', [['14 POS', '07:00'], ['oggi alle 6', '07:01']], ['14 12-23 07:00']);
  await va('«ieri alle 19»', [['14 POS', '07:00'], ['ieri alle 19', '07:01']], ['14 12-22 07:00']);
  for (const x of ['ieri no', 'oggi no']) await va(`«${x}»: non salva`, [['14 POS', '07:00'], [x, '07:01']], [], [14]);
  for (const x of ['annulla oggi', 'annulla la corsa di oggi']) await va(`«${x}»: tolta`, [['14 POS', '07:00'], [x, '07:01']], []);
  g = await va('«14 POS annulla» a domanda aperta: resta, e lo dice', [['14 POS', '07:00'], ['14 POS annulla', '07:01']], [], [14]);
  c('...', g.out[1].startsWith('In attesa: 14,00 €') && g.out[1].includes('non è annullata'), g.out);
  await va('due tratte diverse: due corse', [['10 POS Molinette', '07:00'], ['10 POS Porta Nuova', '07:03'], ['oggi', '07:04']], ['10 12-23 07:03'], [10]);
  await va('«10 POS Molinette oggi»: la stessa', [['10 POS Molinette', '07:00'], ['10 POS Molinette oggi', '07:01']], ['10 12-23 07:00']);
  await va('stessa cifra dopo cinque minuti: e\' un\'altra', [['10 POS', '07:00'], ['10 POS', '07:05'], ['oggi', '07:06']], ['10 12-23 07:05'], [10]);
  await va('«oggi» di notte vale solo per quella corsa', [['14 POS', '01:20'], ['oggi', '01:21'], ['15 POS', '02:00']], ['14 12-23 01:20'], [15]);
  for (const [x, d] of [['ieri sera', '22'], ['di ieri sera', '22'], ['oggi grazie', '23'], ['per oggi', '23'], ['oggi oggi', '23'], ['stamattina', '23'], ['È cominciato ieri.', '22']])
    await va(`«${x}»`, [['14 POS', '07:00'], [x, '07:01']], [`14 12-${d} 07:00`]);
  for (const x of ['non oggi', 'oggi o ieri', 'l\'altro ieri', 'ieri l\'altro']) { g = await va(`«${x}»: richiede`, [['14 POS', '07:00'], [x, '07:01']], [], [14]); c('...', g.out[1].startsWith('Ripeti: 14,00 €'), g.out); }
  g = await va('due risposte non capite: smette', [['14 POS', '07:00'], ['non lo so', '07:01'], ['non lo so', '07:02']], [], [14]);
  c('...e il comando rapido si ferma', g.out[2].startsWith('In attesa'), g.out);
  const riposo = T => T.file.set('/doc/taximanager-corse-turni.json', JSON.stringify({ uid: 'uid-prova', da: '2026-12-21', quando: new Date('2026-12-22T20:00:00').getTime(), turni: [{ data: '2026-12-23', inizio: '', fine: '', ore: 0, lavorato: false, turno: 'Riposo' }] }));
  await va('riposo ricordato: «oggi» vale anche dopo', [['14 POS', '06:30'], ['oggi', '06:31'], ['15 POS', '07:30'], ['16 POS', '11:30']], ['14 12-23 06:30', '15 12-23 07:30', '16 12-23 11:30'], [], riposo);
  await va('...e senza averlo detto aspetta', [['15 POS', '07:30']], [], [15], riposo);
  g = await giro([['14 POS', '08:58']]); g.T.guasto = () => null; const W2 = await g.T.avvia(true); await W2.nuovaCorsa('ieri', new Date('2026-12-23T09:01:00'));
  c('«ieri» vale anche se intanto tornano le letture', g.T.create().map(x => x.data).join() === '2026-12-22' && !g.T.attesa().length, g.T.create());
  g = await giro([['14 POS', '01:20'], ['ieri', '01:21']], T => { T.guasto = r => r.url.includes('firestore') ? 429 : null; }); g.T.guasto = () => null; const W3 = await g.T.avvia(true); await W3.nuovaCorsa('15 POS', new Date('2026-12-23T09:30:00'));
  c('...e se la scrittura era rifiutata', g.T.create().map(x => x.importo + ' ' + x.data.slice(5)).sort().join() === '14 12-22,15 12-23', g.T.create());
  g = await giro([['14 POS', '07:00']]); g.T.guasto = () => null; g.T.turni.push({ data: '2026-12-22', inizio: '19:00', fine: '07:30', ore: 12.5, lavorato: true, turno: 'La notte' });
  const W = await g.T.avvia(true); await W.nuovaCorsa('15 POS', new Date('2026-12-23T09:30:00'));
  c('senza risposta, tornate le letture: ognuna sulla giornata giusta', g.T.create().map(x => x.importo + ' ' + x.data.slice(5)).sort().join() === '14 12-22,15 12-23' && g.T.attesa().length === 0, g.T.create());
});

await caso('i rilievi della revisione', async () => {
  // un 409 che non e' ALREADY_EXISTS non ha scritto niente
  const T = telefono({ turni: TURNO });
  T.guasto = r => crea(r) ? { stato: 409, json: { error: { status: 'ABORTED' } } } : null;
  const f = await (await T.avvia(true)).nuovaCorsa('20\nPOS\n', ORA);
  c('409 ABORTED: resta in attesa, non «Salvata»', f.startsWith('In attesa') && T.attesa().length === 1 && T.create().length === 0, f);

  // una corsa rifiutata non tiene ferme quelle dopo
  const D = telefono({ turni: TURNO });
  const v = (id, importo) => ({ id, uid: 'uid-prova', quando: ORA.getTime(), importo, metodo: 'POS', tratta: 'x' });
  D.file.set('/doc/taximanager-corse-in-attesa.json', JSON.stringify([v('storta', 1), v('buona', 2)]));
  D.guasto = r => r.url.includes('documentId=storta') ? 400 : null;
  const g = await (await D.avvia(true)).nuovaCorsa('20\nPOS\n', ORA);
  c('una rifiutata non blocca le altre', D.create().length === 2 && D.attesa().map(x => x.id).join() === 'storta' && g.includes('non accetta'), g);

  // di notte col turno non ancora sul Cloud: il giorno si legge nella risposta
  const n = await (await telefono().avvia(true)).nuovaCorsa('20\nPOS\n', new Date('2026-12-23T01:20:00'));
  c('fuori turno dice la giornata', n.includes('giornata del 23/12') && n.includes('fuori turno'), n);

  // rete lenta: il giro finisce entro il tempo, e la corsa nuova non aspetta le arretrate
  const vero = Date.now; let fine = 0;
  try {
    for (const [secondi, attese] of [[3, 'arretrate rimandate'], [7, 'troppo lenta: in attesa']]) {
      const L = telefono({ turni: TURNO });
      L.file.set('/doc/taximanager-corse-in-attesa.json', JSON.stringify([v('a', 1), v('b', 2), v('c', 3)]));
      let ora = vero(); const inizio = ora; Date.now = () => ora;
      L.guasto = (r) => { const s = Math.min(secondi, r.timeoutInterval); ora += s * 1000; return s < secondi ? 'giu' : null; };
      const r = await (await L.avvia(true)).nuovaCorsa('20\nPOS\n', ORA);
      fine = (ora - inizio) / 1000;
      c(`richieste da ${secondi} s, ${attese}: risposta in ${fine} s`, fine <= 20 && L.attesa().length >= 3 && /^(Salvata|In attesa)/.test(r), r);
    }
  } finally { Date.now = vero; }

  const E = telefono({ turni: TURNO });
  await (await E.avvia(true)).nuovaCorsa('20\nPOS\n' + 'a'.repeat(119) + '🚕🚕', ORA);
  c('una tratta lunga non spezza un\'emoji', E.create()[0].categoria.endsWith('a🚕'), E.create()[0].categoria.slice(-4));
});

await caso('l\'avvio vero: dal comando e a mano', async () => {
  const T = telefono({ turni: TURNO }); T.S.args.shortcutParameter = '15\nPOS\nProva';
  await T.avvia(false);
  c('dal comando rapido: salva e risponde', T.create().length === 1 && /^Salvata: 15,00/.test(T.uscita) && T.finito, T.uscita);
  const V = telefono(); await V.avvia(false);
  c('senza testo: lo dice', V.uscita && V.uscita.startsWith('NON salvata') && V.richieste.length === 0, V.uscita);
  const M = telefono({ turni: TURNO }); M.S.config.runsInApp = true;
  const voce = { id: '1', uid: 'uid-prova', quando: ORA.getTime(), importo: 9, metodo: 'POS', tratta: 'x' };
  const metti = () => M.file.set('/doc/taximanager-corse-in-attesa.json', JSON.stringify([voce]));
  metti(); M.risposte = [1, -1]; await M.avvia(false);
  c('a mano: «Cancella» senza conferma non cancella', M.attesa().length === 1, M.avvisi);
  M.risposte = [0]; await M.avvia(false);
  c('a mano: «Invia adesso»', M.create().length === 1 && M.attesa().length === 0, M.avvisi);
  metti(); M.risposte = [1, 0]; await M.avvia(false);
  c('a mano: cancellata con la conferma', M.attesa().length === 0 && M.create().length === 1);
});

console.log(`\n${ok} ok, ${ko.length} ko`);
if (ko.length) { console.log('*** ' + ko.join('; ') + ' ***'); process.exit(1); }
