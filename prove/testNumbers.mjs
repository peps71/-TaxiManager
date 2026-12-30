// MANDA A NUMBERS: LE RIGHE CHE ESCONO DALL'APP E NON TORNANO PIU' INDIETRO
// (v206)
//
// A fine turno il tassista tocca un tasto, l'app apre il comando rapido iOS
// «Corse a Numbers» e quello accoda una riga per corsa in fondo al foglio
// CORSE APP del suo file Calendario_Lavoro. Quel foglio, parole sue, «mi serve
// come backup se mai dovesse succedere qualcosa di grave».
//
// PERCHE' QUESTA PROVA E' SCRITTA COSI'. L'app non puo' sapere se il comando
// rapido e' andato in fondo: non risponde, e il foglio da qui non si rilegge.
// Percio' dopo l'invio chiede «Sono arrivate in Numbers?», e finche' non
// risponde lui le corse NON sono mandate. I due errori possibili non si
// equivalgono, e tutta la prova e' costruita su questa asimmetria:
//   - un «No» sbagliato costa un DOPPIONE: si vede nel foglio, si cancella in
//     dieci secondi;
//   - un «Si'» sbagliato costa un BUCO nella rete: quelle corse l'app non le
//     ripropone mai piu', e ce se ne accorge mesi dopo, quando il foglio
//     serve.
// Quindi: il formato lo si sbaglia una volta e lo si vede guardando il foglio,
// mentre una corsa segnata «arrivata» che in Numbers non c'e' non la vede
// nessuno. I controlli che valgono di piu', qui dentro, sono quelli della
// sezione 4 (la riga mostrata e' davvero l'ultima partita), della 6 («Si'» non
// segna piu' del dovuto) e della 10 (il conto di controllo non puo' dire un
// numero assurdo).
//
// L'UNICA FINZIONE, e sta scritta qui perche' chi legge sappia cosa NON e'
// provato: Chromium non apre «shortcuts://», che e' un indirizzo di iOS. Si
// sostituisce la sola funzione apriComandoRapido() con una che mette da parte
// l'indirizzo e non naviga. Tutto il resto gira vero: mandaANumbers() vera, i
// tasti veri della pagina, il localStorage vero, i testi disegnati dalle
// funzioni dell'app. Quello che resta da verificare sull'iPhone vero e' il
// passaggio di consegne fra Safari e il comando rapido - che l'indirizzo
// arrivi, che il comando lo legga, che Numbers scriva - ed e' esattamente
// quello che il titolare conferma rispondendo alla domanda.
//
// Orologio fermo dentro una notte, il 29 dicembre 2027 alle 23:50 (Europe/Rome),
// cioe' dentro l'anno del foglio e in mezzo a un turno 19-07: e' l'unica ora in
// cui l'ordine della notte, la data del giorno e l'anno del file si misurano
// tutti insieme.
//
// Chromium non e' Safari: le altezze e i contrasti valgono per il disegno. Il
// tastierino, lo zoom al tocco e il modo in cui iOS porta via dall'app durante
// la navigazione verso il comando rapido vanno visti sull'iPhone vero.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
// Di norma si prova l'app del repository. APP=/percorso/copia.html serve a una
// cosa sola: rimettere a mano un difetto in una COPIA di index.html e
// controllare che questa prova se ne accorga (una prova che non puo' fallire
// non serve a niente). Il file del repository non si tocca mai.
const APP = 'file://' + (process.env.APP && existsSync(process.env.APP) ? process.env.APP : join(RADICE, 'index.html'));
const DOVE_PW = process.env.PLAYWRIGHT || [
  '/opt/node22/lib/node_modules/playwright/index.mjs',
  join(RADICE, 'node_modules/playwright/index.mjs')
].find(existsSync);
if (!DOVE_PW) { console.error('Playwright non trovato: installalo o indicalo con PLAYWRIGHT=...'); process.exit(2); }
const { chromium } = await import(DOVE_PW);

let ok = 0; const ko = [];
const c = (nome, vero, dettaglio) => {
  if (vero) { ok++; console.log('  ok  ' + nome); }
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 600) : '')); }
};
const erroriJS = [];

const QUANDO = '2027-12-29T23:50:00+01:00';
const OGGI = '2027-12-29';
const TURNO_NOTTE = [{ id: 't1', data: OGGI, turno: 'Le otto', inizio: '19:00', fine: '07:00', ore: 12 }];

// Le corse della misura del backend, stessa forma: cosi' le lunghezze del testo
// e dell'indirizzo che lui ha misurato si possono confrontare con le nostre.
const CORSE = (n) => {
  const r = [];
  for (let i = 0; i < n; i++) {
    const g = 29 - Math.floor(i / 8);
    r.push({ id: String(1800000000000000 + i), data: `2027-12-${String(g).padStart(2, '0')}`,
             tipo: 'ENTRATA', categoria: 'Corsa #' + (i + 1),
             metodo: ['Contanti', 'POS', 'Satispay', 'App/Nexi'][i % 4],
             importo: 18.5 + i, ora: String(10 + (i % 12)).padStart(2, '0') + ':35' });
  }
  return r;
};

// L'ARCHIVIO DI UN ANNO INTERO, per il conto di controllo: dodici mesi da
// ventotto giorni, cosi' 318 corse hanno tutte una data vera. CORSE() non
// basterebbe: impila otto corse al giorno all'indietro dal 29 dicembre e dopo
// la 232esima arriverebbe a «2027-12-00».
const ANNO = (n) => {
  const r = [];
  for (let i = 0; i < n; i++) {
    const mese = String(1 + (i % 12)).padStart(2, '0');
    const giorno = String(1 + (Math.floor(i / 12) % 28)).padStart(2, '0');
    r.push({ id: 'a' + i, data: `2027-${mese}-${giorno}`, tipo: 'ENTRATA',
             categoria: 'Corsa #' + (i + 1), metodo: ['Contanti', 'POS', 'Satispay', 'App/Nexi'][i % 4],
             importo: 8 + (i % 37), ora: String(8 + (i % 12)).padStart(2, '0') + ':' + String((i * 7) % 60).padStart(2, '0') });
  }
  return r;
};

// L'ARCHIVIO DELLE LUNGHEZZE: e' lo stesso del copione di misura del backend,
// formula per formula, perche' i numeri dichiarati (50 corse → testo 1.937,
// indirizzo 3.301) si possano confrontare davvero. Con un archivio diverso
// quelle cifre non vogliono dire niente: con le corse di CORSE() le stesse 50
// righe fanno 2.040 e 3.404 caratteri, e nessuno dei due numeri e' sbagliato.
const METODI_TANTE = ['Contanti', 'POS', 'Satispay', 'WeTaxi', 'Buoni', 'Aggiunta importi', 'App/Nexi', 'Conto', 'Bonifico'];
const TANTE = (n) => {
  const r = [];
  for (let i = 1; i <= n; i++) {
    r.push({ id: 'c' + i, data: `2027-02-${String(1 + Math.floor((i - 1) / 10)).padStart(2, '0')}`,
             ora: `${String(8 + ((i - 1) % 10)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}`,
             tipo: 'ENTRATA', categoria: 'Corsa #' + i, metodo: METODI_TANTE[i % METODI_TANTE.length],
             importo: 8 + (i % 37) + (i % 7) / 10 });
  }
  return r;
};

const b = await chromium.launch();

const apri = async ({ larghezza = 390, altezza = 900, quando = QUANDO, tema = 'chiaro' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: larghezza, height: altezza }, locale: 'it-IT',
                                   timezoneId: 'Europe/Rome', acceptDownloads: true });
  // Nessuna rete: Firebase non si tocca mai.
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(quando));
  p.on('pageerror', e => erroriJS.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP);
  await p.evaluate((t) => { localStorage.clear(); localStorage.setItem('taxi_tema', t); }, tema);
  return { p, ctx };
};

// Si semina il disco e POI si ricarica, come fa testEsporta: l'app deve
// ripescare tutto da localStorage da sola, che e' quello che succede quando il
// titolare riapre l'app dopo essere stato nel comando rapido.
const semina = async (p, { corse = [], turni = TURNO_NOTTE, inviate = null, attesa = null,
                           ultimo = null, anno = null, tema = 'chiaro' } = {}) => {
  await p.evaluate((d) => {
    localStorage.setItem('taxi_records', JSON.stringify(d.corse));
    localStorage.setItem('taxi_shifts', JSON.stringify(d.turni));
    localStorage.setItem('taxi_anno', '2027');
    localStorage.setItem('taxi_tema', d.tema);
    localStorage.setItem('taxi_voci_fisse_avviato', '1');
    localStorage.setItem('taxi_profilo', JSON.stringify({ nome: 'Mario', cognome: 'Rossi' }));
    if (d.inviate !== null) localStorage.setItem('taxi_numbers_inviate', JSON.stringify(d.inviate));
    else localStorage.removeItem('taxi_numbers_inviate');
    if (d.attesa !== null) localStorage.setItem('taxi_numbers_attesa', typeof d.attesa === 'string' ? d.attesa : JSON.stringify(d.attesa));
    else localStorage.removeItem('taxi_numbers_attesa');
    if (d.ultimo !== null) localStorage.setItem('taxi_numbers_ultimo', JSON.stringify(d.ultimo));
    else localStorage.removeItem('taxi_numbers_ultimo');
    if (d.anno !== null) localStorage.setItem('taxi_numbers_anno', JSON.stringify(d.anno));
    else localStorage.removeItem('taxi_numbers_anno');
  }, { corse, turni, inviate, attesa, ultimo, anno, tema });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  // LA FINZIONE, UNA SOLA: l'indirizzo si mette da parte invece di aprirlo.
  await p.evaluate(() => {
    window.__urlNumbers = null;
    window.__quanteVolte = 0;
    window.apriComandoRapido = (u) => { window.__urlNumbers = u; window.__quanteVolte++; };
    // I MESSAGGI SI REGISTRANO MENTRE PASSANO, non si guardano dopo.
    // Il messaggio in cima e' uno solo e l'ultimo arrivato copre il
    // precedente: otto secondi dopo l'avvio arriva «Cloud non raggiungibile»
    // (qui la rete e' staccata apposta) e si porta via quello che c'era.
    // Guardando il toast dopo il tocco si legge quello sbagliato - e' gia'
    // successo su una copia sabotata, dove la prova era solo piu' lenta.
    // Niente di finto: si ascolta la scritta vera dell'app, con lo stato del
    // tasto «Annulla» com'era in quel momento.
    window.__messaggi = [];
    const scritta = document.getElementById('toast-text');
    if (scritta) new MutationObserver(() => {
      const t = document.getElementById('toast-annulla');
      window.__messaggi.push({ testo: scritta.textContent,
                               nascosto: !t || t.classList.contains('hidden'),
                               premibile: !!(t && t.onclick) });
    }).observe(scritta, { childList: true, characterData: true, subtree: true });
  });
};

const vaiA = async (p, scheda) => {
  try { await p.evaluate((s) => { switchTab(s); renderContent(); }, scheda); }
  catch (err) { erroriJS.push('disegnando ' + scheda + ': ' + String(err).split('\n')[0]); c('la scheda «' + scheda + '» si disegna senza esplodere', false, String(err).split('\n')[0]); }
  await p.waitForTimeout(250);
};

// Un tasto si preme solo se c'e'. Un click nudo su un tasto sparito non segna
// rosso: va in timeout e porta via con se' tutti i controlli dopo.
const premiSeCe = async (p, nome, perche) => {
  const quanti = await p.getByRole('button', { name: nome }).count();
  c(`si può premere «${perche}»`, quanti > 0, { trovati: quanti });
  if (!quanti) return false;
  await p.getByRole('button', { name: nome }).first().click();
  await p.waitForTimeout(600);
  return true;
};

// Il tasto vero della pagina, premuto come lo preme un dito. Se non c'e' si
// segna un «***» e si tira dritto: un click nudo su un tasto che non esiste
// non segna rosso, fa MORIRE la prova in timeout e tutto quello che viene dopo
// non gira mai (e' gia' successo due volte in questo repository).
const premi = async (p, nome, perche) => {
  const quanti = await p.getByRole('button', { name: nome }).count();
  c(`si può premere «${perche || nome}»`, quanti > 0, { trovati: quanti });
  if (!quanti) return false;
  await p.getByRole('button', { name: nome }).first().click();
  await p.waitForTimeout(500);
  return true;
};

const urlPreso = (p) => p.evaluate(() => window.__urlNumbers);
const disco = (p, chiave) => p.evaluate((k) => localStorage.getItem(k), chiave);
const inviateSulDisco = async (p) => JSON.parse((await disco(p, 'taxi_numbers_inviate')) || '[]');
const domandaATesto = (p) => p.evaluate(() => {
  const d = document.getElementById('numbers-domanda');
  return d ? d.innerText.replace(/\u00a0/g, ' ').replace(/\n+/g, ' | ').trim() : null;
});
const rigaMostrata = (p) => p.evaluate(() => {
  const d = document.getElementById('numbers-domanda');
  if (!d) return null;
  const r = d.querySelector('p.riga-mandata');
  return r ? r.textContent.replace(/\u00a0/g, ' ').trim() : null;
});
// Le righe come le ha calcolate l'app, per poter scrivere un'attesa a mano con
// le righe VERE invece di inventarsele.
const righeDi = (p, corse) => p.evaluate((cc) => {
  const o = {};
  cc.forEach(r => { o[String(r.id)] = rigaNumbers(r); });
  return o;
}, corse);

// ============================================================
// 1. IL FORMATO DELLA RIGA
//    Sette colonne, i codici del foglio, la data a pezzi e le note ripulite.
//    Si sbaglia una volta sola e lo si vede guardando il foglio - ma intanto
//    nel foglio dei conti c'e' una riga sbagliata.
// ============================================================
console.log('\n--- 1. il formato della riga ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: [] });

  // LE NOVE FAMIGLIE DI famigliaMetodo SI RIDUCONO A QUATTRO LETTERE.
  // Il foglio conosce C, S, P, I: le altre sei famiglie - App, WeTaxi, Buoni,
  // Aggiunta, Conto e Bonifico - cadono tutte su «I». Il Bonifico e' quello
  // che a occhio sembrerebbe un caso a parte, e non lo e'.
  const METODI = [
    ['Contanti', 'C'], ['Satispay', 'S'], ['POS', 'P'], ['Carta di credito', 'P'],
    ['App/Nexi', 'I'], ['WeTaxi', 'I'], ['Buoni taxi', 'I'], ['Aggiunta importi', 'I'],
    ['Conto', 'I'], ['Fattura', 'I'], ['Bonifico', 'I']
  ];
  for (const [metodo, atteso] of METODI) {
    const riga = await p.evaluate((m) => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: m, importo: 10, ora: '08:00' }), metodo);
    c(`«${metodo}» → «${atteso}»`, riga.split(';')[4] === atteso,
      { riga, famiglia: await p.evaluate((m) => famigliaMetodo(m), metodo) });
  }

  // La data a pezzi: mese e giorno SENZA zero davanti, perche' sono i due
  // numeri che le formule dei dodici fogli mensili usano.
  const r1 = await p.evaluate(() => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'Aeroporto', metodo: 'Contanti', importo: 1234.5, ora: '08:07' }));
  console.log('  riga: ' + JSON.stringify(r1));
  c('la data esce come 05/10/2027', r1.split(';')[0] === '05/10/2027', r1);
  c('il mese esce «10» e il giorno «5», senza zeri', r1.split(';')[2] === '10' && r1.split(';')[3] === '5', r1);
  c('1234.5 diventa «1234,50», due decimali e la virgola', r1.split(';')[5] === '1234,50', r1);
  c('i campi sono sette', r1.split(';').length === 7, r1);

  // LE NOTE RIPULITE. Un punto e virgola in nota spezzerebbe le colonne; un
  // a-capo spezzerebbe la riga; un «=» in testa arriva nella cella come
  // formula. Lo spazio davanti e' la trappola: « =SOMMA(…)» va pulito lo
  // stesso, se no la difesa si aggira con un carattere.
  const NOTE = [
    // Il «;» diventa UNO spazio e lo spazio che c'era dopo resta: due spazi
    // in mezzo alla nota. E' cosmetico e va bene cosi' - quello che conta e'
    // che il punto e virgola non arrivi nel foglio, dove spezzerebbe le
    // colonne - ma si scrive il valore VERO invece di quello che verrebbe da
    // immaginare, se no la prova inchioda un desiderio.
    ['Aeroporto; Caselle', 'Aeroporto  Caselle'],
    ['prima\nseconda', 'prima seconda'],
    ['con\til tabulatore', 'con il tabulatore'],
    ['=SOMMA(A1:A9)', 'SOMMA(A1:A9)'],
    [' =SOMMA(A1:A9)', 'SOMMA(A1:A9)'],
    ['+39 333 1234567', '39 333 1234567'],
    ['-sconto', 'sconto'],
    ['@cliente', 'cliente'],
    ['   @cliente   ', 'cliente'],
    ['a-b=c non in testa', 'a-b=c non in testa'],
    ['Corsa #3', 'Corsa #3'],
    // La difesa si aggirava con UN carattere: lo spoglio dei segni era una
    // passata sola su una classe senza lo spazio, e il «trim» dopo rimetteva
    // in testa quello che restava. I due casi col «;» e col tabulatore sono i
    // piu' plausibili, perche' li' lo spazio lo crea il passo prima.
    ['= =SOMMA(A1:A9)', 'SOMMA(A1:A9)'],
    ['+;=SOMMA(A1:A9)', 'SOMMA(A1:A9)'],
    ['@\t=SOMMA(A1:A9)', 'SOMMA(A1:A9)'],
    ['-\t-1', '1'],
    // Gli a-capo che non sono «\n»: per iOS la tabulazione verticale, NEL e i
    // due separatori Unicode sono a capo lo stesso, e dentro il foglio
    // spezzerebbero la riga in due. «\u000b» e' quello che arriva incollando
    // un'interruzione morbida da Note, da Mail o da un PDF.
    ['prima\u000bseconda', 'prima seconda'],
    ['prima\u2028seconda', 'prima seconda'],
    ['prima\u0085seconda', 'prima seconda'],
    ['prima\u000cseconda', 'prima seconda'],
    // Mezza coppia di caratteri: encodeURIComponent LANCIA, e il tasto
    // restava muto per sempre senza dire niente.
    ['rotta \ud800 qui', 'rotta  qui'],
    // Le emoji invece sono coppie intere e devono passare.
    ['taxi \u{1F695} ok', 'taxi \u{1F695} ok']
  ];
  for (const [dentro, fuori] of NOTE) {
    const riga = await p.evaluate((n) => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', nota: n, metodo: 'Contanti', importo: 10, ora: '08:00' }), dentro);
    const campi = riga.split(';');
    c(`nota ${JSON.stringify(dentro)} → ${JSON.stringify(fuori)}`,
      campi[6] === fuori && campi.length === 7, { riga, campi: campi.length });
  }

  // Senza ora la cella resta VUOTA e i campi restano sette: «00:00» in un
  // foglio di conti sarebbe un dato falso.
  const senzOra = await p.evaluate(() => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 'Contanti', importo: 10 }));
  c('senza ora la cella e\' vuota e i campi sono sempre sette',
    senzOra.split(';').length === 7 && senzOra.split(';')[1] === '', senzOra);

  // L'ORA SPORCA. Era l'unico campo che finiva nella riga senza nessun
  // controllo, e basta un «;» per slittare tutte le colonne: con ora «12;30»
  // la riga usciva con OTTO campi, l'importo sotto «Tipo», e nel foglio dei
  // conti non se ne accorgeva nessuno. Con un a-capo era peggio: una corsa
  // sola diventava due righe, e la domanda «devono esserci 8 righe nuove» ne
  // faceva trovare 9 - cioe' si rompeva l'unico controllo che esiste, e lui
  // rispondeva «Non ancora» a un invio riuscito. L'app scrive sempre «HH:MM»,
  // ma un backup rattoppato a mano no, e «pulisciCampiBackup» controlla che
  // «ora» sia una stringa, non che sia un orario.
  // Nel foglio l'ora NON ci va: scelta del titolare. Il campo pero' resta,
  // vuoto, perche' le colonne di CORSE APP sono sette e il comando rapido
  // conta i pezzi - togliere il campo invece di svuotarlo farebbe slittare
  // tutto di una colonna e l'importo finirebbe sotto «Tipo». Quindi
  // l'invariante da difendere e' doppia: la cella e' SEMPRE vuota, e
  // qualunque porcheria ci sia dentro «ora» non puo' aggiungere un campo ne'
  // spezzare la riga. Il secondo pezzo conta anche a ora spenta, perche' il
  // giorno che si decidesse di rimetterla (il commento nel codice dice come)
  // la difesa dev'essere gia' qui.
  const ORE = ['12;30', '1\n2:3', '12\t30', '=A1+1', 'abc', '7:5', '', '08:00', '08:00:59', '23:59'];
  for (const dentro of ORE) {
    const riga = await p.evaluate((o) => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 'Contanti', importo: 10, ora: o }), dentro);
    const campi = riga.split(';');
    c(`ora ${JSON.stringify(dentro)}: la cella resta vuota e i campi sono sette`,
      campi[1] === '' && campi.length === 7 && !/\n/.test(riga), { riga, campi: campi.length });
  }
  // E un metodo che non e' una stringa non deve far LANCIARE: rigaNumbers la
  // chiama anche attesaNumbers(), e un'eccezione li' dentro e' la schermata
  // Giornate bianca in mezzo al turno.
  const metodoStorto = await p.evaluate(() => {
    try { return { riga: rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 5, importo: 10, ora: '08:00' }) }; }
    catch (err) { return { errore: String(err) }; }
  });
  c('un metodo che non e\' una stringa non fa lanciare rigaNumbers',
    !metodoStorto.errore && String(metodoStorto.riga).split(';').length === 7, metodoStorto);

  // Nessun a capo in fondo: il comando rapido prenderebbe la riga vuota per
  // una corsa senza niente dentro.
  const testo3 = await p.evaluate(() => testoNumbers([
    { id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'a', metodo: 'Contanti', importo: 1, ora: '01:00' },
    { id: '2', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'b', metodo: 'POS', importo: 2, ora: '02:00' },
    { id: '3', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'c', metodo: 'Satispay', importo: 3, ora: '03:00' }
  ]));
  c('tre corse fanno tre righe, senza a capo in fondo',
    testo3.split('\n').length === 3 && !/\n$/.test(testo3), JSON.stringify(testo3));
  c('e nessuna riga e\' vuota', testo3.split('\n').every(r => r.trim() !== ''), testo3.split('\n'));
  c('il testo di zero corse e\' la stringa vuota', (await p.evaluate(() => testoNumbers([]))) === '');
  await ctx.close();
}

// ============================================================
// 2. CHI ENTRA E CHI NO
//    Una spesa in mezzo agli incassi, o una corsa dell'anno sbagliato, nel
//    foglio dei conti non ci devono finire.
// ============================================================
console.log('\n--- 2. chi entra e chi no ---');
{
  const { p, ctx } = await apri({});
  const MISTE = [
    { id: 'buona', data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa buona', metodo: 'Contanti', importo: 20, ora: '20:00' },
    { id: 'spesa', data: OGGI, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 50, ora: '21:00' },
    { id: 'altroanno', data: '2028-01-02', tipo: 'ENTRATA', categoria: 'Corsa 2028', metodo: 'Contanti', importo: 30, ora: '22:00' },
    { id: 'zero', data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa annullata', metodo: 'Contanti', importo: 0, ora: '22:30' },
    { id: 'datastorta', data: '29/12/2027', tipo: 'ENTRATA', categoria: 'Corsa storta', metodo: 'Contanti', importo: 25, ora: '23:00' },
    { id: 'giainviata', data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa già mandata', metodo: 'POS', importo: 40, ora: '23:30' }
  ];
  await semina(p, { corse: MISTE, inviate: ['giainviata'] });
  const ids = await p.evaluate(() => corseDaMandare().map(r => String(r.id)));
  console.log('  da mandare: ' + JSON.stringify(ids));
  c('la corsa buona entra', ids.includes('buona'), ids);
  c('la SPESA non entra', !ids.includes('spesa'), ids);
  c('la corsa di un altro anno non entra', !ids.includes('altroanno'), ids);
  c('la corsa da 0,00 € non entra', !ids.includes('zero'), ids);
  c('la data senza la forma ISO non entra', !ids.includes('datastorta'), ids);
  c('la corsa già inviata non entra', !ids.includes('giainviata'), ids);
  c('e non entra nient\'altro: una sola', ids.length === 1, ids);
  await ctx.close();
}

// ============================================================
// 3. L'ORDINE DELLA NOTTE
//    Nel foglio le righe si accodano, quindi l'ordine del testo E' l'ordine
//    nel foglio. Su un turno 19-07 la corsa delle 20:00 viene prima di quella
//    delle 02:00, che e' di dopo mezzanotte.
// ============================================================
console.log('\n--- 3. l\'ordine della notte ---');
{
  const { p, ctx } = await apri({});
  await semina(p, {
    corse: [
      { id: '1800000000000002', data: OGGI, tipo: 'ENTRATA', categoria: 'Dopo mezzanotte', metodo: 'POS', importo: 22, ora: '02:00' },
      { id: '1800000000000001', data: OGGI, tipo: 'ENTRATA', categoria: 'Di sera', metodo: 'Contanti', importo: 18.5, ora: '20:00' }
    ],
    turni: TURNO_NOTTE
  });
  const ordine = await p.evaluate(() => corseDaMandare().map(r => r.ora));
  console.log('  turno 19-07: ' + JSON.stringify(ordine));
  c('su un turno 19-07 le 20:00 vengono prima delle 02:00', ordine.join(',') === '20:00,02:00', ordine);

  // LA TRAPPOLA VERA: confrontare con l'ORA D'INIZIO del turno invece che con
  // la fine. Sul turno di notte qui sopra non si vede - con l'inizio alle
  // 19:00 le 20:00 restano comunque prima delle 02:00 - e un turno di giorno
  // non entra nemmeno nel conto. Si vede solo con una corsa di MATTINA nello
  // stesso giorno di un turno di notte, che e' il giorno doppio: chiusa la
  // notte alle 07:00 ci si rimette in strada, oppure si fa mattina e poi si
  // riattacca la sera (vedi testTurniDoppi). Con la fine giusta le 10:00 sono
  // di giorno e stanno in testa; col confronto sull'inizio diventerebbero
  // «dopo mezzanotte» e scivolerebbero dietro alle 20:00.
  await semina(p, {
    corse: [
      { id: '1800000000000021', data: OGGI, tipo: 'ENTRATA', categoria: 'Di mattina', metodo: 'Contanti', importo: 15, ora: '10:00' },
      { id: '1800000000000022', data: OGGI, tipo: 'ENTRATA', categoria: 'Di sera', metodo: 'POS', importo: 25, ora: '20:00' },
      { id: '1800000000000023', data: OGGI, tipo: 'ENTRATA', categoria: 'Dopo mezzanotte', metodo: 'Contanti', importo: 35, ora: '02:00' }
    ],
    turni: TURNO_NOTTE
  });
  const mattina = await p.evaluate(() => corseDaMandare().map(r => r.ora));
  console.log('  turno 19-07 con una di mattina: ' + JSON.stringify(mattina));
  c('con un turno 19-07 la corsa delle 10:00 resta IN TESTA, prima delle 20:00',
    mattina.join(',') === '10:00,20:00,02:00', mattina);

  // E l'altra meta' della trappola: un turno di giorno 08-20 non sposta
  // niente, nemmeno una corsa delle 7:50, che col confronto sull'inizio
  // finirebbe in fondo alla giornata.
  await semina(p, {
    corse: [
      { id: '1800000000000003', data: OGGI, tipo: 'ENTRATA', categoria: 'Presto', metodo: 'Contanti', importo: 10, ora: '07:50' },
      { id: '1800000000000004', data: OGGI, tipo: 'ENTRATA', categoria: 'A pranzo', metodo: 'POS', importo: 20, ora: '13:00' },
      { id: '1800000000000005', data: OGGI, tipo: 'ENTRATA', categoria: 'Di sera', metodo: 'Contanti', importo: 30, ora: '19:00' }
    ],
    turni: [{ id: 't2', data: OGGI, turno: 'Di giorno', inizio: '08:00', fine: '20:00', ore: 12 }]
  });
  const giorno = await p.evaluate(() => corseDaMandare().map(r => r.ora));
  console.log('  turno 08-20: ' + JSON.stringify(giorno));
  c('su un turno di giorno 08-20 nessuno sposta niente, nemmeno le 7:50',
    giorno.join(',') === '07:50,13:00,19:00', giorno);

  // Giorno senza turno: ora semplice, niente da correggere.
  await semina(p, {
    corse: [
      { id: '1800000000000007', data: OGGI, tipo: 'ENTRATA', categoria: 'Tardi', metodo: 'Contanti', importo: 10, ora: '23:00' },
      { id: '1800000000000006', data: OGGI, tipo: 'ENTRATA', categoria: 'Presto', metodo: 'POS', importo: 20, ora: '09:00' }
    ],
    turni: []
  });
  const senzaTurno = await p.evaluate(() => corseDaMandare().map(r => r.ora));
  c('un giorno senza turno si ordina per ora semplice', senzaTurno.join(',') === '09:00,23:00', senzaTurno);

  // LA CORSA SENZA ORARIO: resta all'inizio del suo giorno. E' un difetto
  // vero, trovato misurando: senza il riempimento dell'ora a cinque caratteri
  // la chiave diventava «2027-12-290» + l'id, e l'ordine lo decidevano le
  // cifre dell'id - una corsa senza ora con id che comincia per 17 finiva
  // ordinata fra le 10 e le 18, cioe' in mezzo al pomeriggio.
  await semina(p, {
    corse: [
      { id: '1800000000000010', data: OGGI, tipo: 'ENTRATA', categoria: 'Delle dieci', metodo: 'Contanti', importo: 10, ora: '10:00' },
      { id: '1700000000000011', data: OGGI, tipo: 'ENTRATA', categoria: 'Senza orario', metodo: 'POS', importo: 20 },
      { id: '1800000000000012', data: OGGI, tipo: 'ENTRATA', categoria: 'Delle diciotto', metodo: 'Contanti', importo: 30, ora: '18:00' }
    ],
    turni: []
  });
  const conSenzOra = await p.evaluate(() => corseDaMandare().map(r => String(r.categoria)));
  console.log('  con una senza orario: ' + JSON.stringify(conSenzOra));
  c('la corsa senza orario resta ALL\'INIZIO del suo giorno, non in mezzo al pomeriggio',
    conSenzOra[0] === 'Senza orario', conSenzOra);
  await ctx.close();
}

// ============================================================
// 4. «L'ULTIMA È QUESTA»
//    La riga per esteso che la domanda mostra dev'essere davvero l'ultima
//    partita, cioe' quella in fondo al foglio. QUESTA SEZIONE VALE DOPPIO: se
//    la riga mostrata non e' l'ultima, il titolare guarda il foglio, non la
//    riconosce e risponde «Non ancora» a un invio RIUSCITO - un doppione per
//    colpa dell'app, proprio sulla funzione che esiste per non lasciare buchi.
//    L'ARCHIVIO CON GLI ID PICCOLI e' il caso che lo scopre, ed e' un difetto
//    vero e riprodotto: quattro corse con id 30, 4, 2, 1 mandate in
//    quest'ordine uscivano dalle chiavi dell'oggetto come 1, 2, 4, 30, perche'
//    una chiave che sembra un intero sotto 2^32 il motore la rimette in testa
//    in ordine di valore. Per questo l'ordine di partenza si SCRIVE, in un
//    campo «ordine» dentro l'attesa, e non si ricalcola.
// ============================================================
console.log('\n--- 4. «l\'ultima è questa» ---');
for (const [nome, ids] of [
  ['id veri, sedici cifre', ['1800000000000001', '1800000000000002', '1800000000000003']],
  ['ID PICCOLI, da un\'importazione vecchia', ['30', '4', '2']]
]) {
  const { p, ctx } = await apri({});
  // Le ore crescono con l'elenco, cosi' l'ordine di partenza e' quello
  // dell'elenco: gli id scendono, le ore salgono, e i due ordini sono
  // all'opposto. Se qualcuno riordinasse per id, si vedrebbe subito.
  const corse = ids.map((id, i) => ({
    id, data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa ' + (i + 1), metodo: 'Contanti',
    importo: 10 * (i + 1), ora: ['20:00', '21:00', '22:00'][i]
  }));
  await semina(p, { corse });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const attesa = JSON.parse(await disco(p, 'taxi_numbers_attesa'));
    const letta = await p.evaluate(() => attesaNumbers().righe.map(x => x.id));
    const atteso = corse.map(x => String(x.id));
    console.log(`  ${nome}: ordine scritto ` + JSON.stringify(attesa.ordine) + ' · letto ' + JSON.stringify(letta));
    c(`${nome}: l'ordine di partenza e' SCRITTO nell'attesa`,
      JSON.stringify(attesa.ordine) === JSON.stringify(atteso), attesa.ordine);
    c(`${nome}: attesaNumbers() le rilegge nell'ordine di partenza`,
      JSON.stringify(letta) === JSON.stringify(atteso), { letta, atteso });
    const riga = await rigaMostrata(p);
    console.log(`  ${nome}: la riga mostrata e' «${riga}»`);
    // Senza l'ora nel foglio la riga per esteso la salta da se' (il pezzo
    // vuoto non si stampa), quindi quello che la distingue dalle altre e'
    // l'importo e la categoria: «Corsa 3» a 30,00 e' la corsa delle 22:00.
    c(`${nome}: la riga mostrata e' quella delle 22:00, cioe' l'ULTIMA partita`,
      riga === '29/12/2027 · C · 30,00 · Corsa 3', riga);
    // E dev'essere l'ultima anche del TESTO partito: e' il foglio a decidere
    // cos'e' «l'ultima», e il foglio accoda nell'ordine del testo.
    const testo = decodeURIComponent(String(await urlPreso(p)).split('&text=')[1] || '');
    c(`${nome}: ed e' davvero l'ultima riga del testo partito`,
      testo.split('\n').pop() === attesa.righe[atteso[atteso.length - 1]], testo.split('\n').pop());
  }
  await ctx.close();
}
{
  // LE FORME STORTE DEL CAMPO «ordine». Quella MANCANTE ce l'ha qualunque
  // attesa scritta prima di oggi, ed e' la piu' importante: li' l'ordine non
  // si puo' piu' sapere, ma nessuna riga si deve perdere ne' duplicare -
  // perdere una riga qui vorrebbe dire sbagliare il conto delle righe mandate,
  // che e' il numero che deve far stare tranquilli.
  const { p, ctx } = await apri({});
  const corse = ['30', '4', '2', '1'].map((id, i) => ({
    id, data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa ' + (i + 1), metodo: 'Contanti',
    importo: 10 * (i + 1), ora: ['20:00', '21:00', '22:00', '23:00'][i]
  }));
  await semina(p, { corse });
  const righe = await righeDi(p, corse);
  const STORTE = [
    ['«ordine» mancante del tutto (un\'attesa di prima)', undefined],
    ['«ordine» a metà: nomina solo due id su quattro', ['30', '4']],
    ['«ordine» che non e\' un elenco', 'trenta,quattro'],
    ['«ordine» con doppioni', ['30', '30', '4', '2', '1', '4']],
    ['«ordine» con id finti, «__proto__» e la stringa vuota compresi', ['__proto__', '', 'mai-esistito', '30', '4', '2', '1']]
  ];
  for (const [nome, ordine] of STORTE) {
    const quantiPrima = erroriJS.length;
    const attesa = { quando: '2027-12-29T23:40', anno: '2027', righe };
    if (ordine !== undefined) attesa.ordine = ordine;
    await semina(p, { corse, attesa });
    await vaiA(p, 'giornata');
    const letta = await p.evaluate(() => {
      const a = attesaNumbers();
      return a ? a.righe.map(x => x.id) : null;
    });
    console.log(`  ${nome}: ` + JSON.stringify(letta));
    c(`${nome}: nessuna eccezione`, erroriJS.length === quantiPrima, erroriJS.slice(quantiPrima));
    c(`${nome}: le righe ci sono tutte e quattro`, !!letta && letta.length === 4, letta);
    c(`${nome}: nessun doppione`, !!letta && new Set(letta).size === letta.length, letta);
    c(`${nome}: nessun id inventato`, !!letta && letta.every(x => ['30', '4', '2', '1'].includes(x)), letta);
    c(`${nome}: e la domanda dice «4 righe nuove»`,
      /devono esserci 4 righe nuove/.test(String(await domandaATesto(p))), await domandaATesto(p));
    if (Array.isArray(ordine) && ordine.length === 2) {
      // La forma a meta': i due nominati vengono per primi, in quell'ordine, e
      // gli altri si accodano invece di sparire.
      c(`${nome}: i due nominati vengono per primi, in quell'ordine`,
        letta[0] === '30' && letta[1] === '4', letta);
    }
  }
  await ctx.close();
}

// ============================================================
// 5. «NON ANCORA» RIPROPONE, E NON SEGNA NIENTE
// ============================================================
console.log('\n--- 5. «Non ancora» ripropone ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8), inviate: [] });
  await vaiA(p, 'giornata');
  const primaDiTutto = await inviateSulDisco(p);
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    c('la domanda c\'e\'', (await domandaATesto(p)) !== null);
    c('e il tasto «Manda» non si vede piu\': non parlano mai delle stesse righe insieme',
      (await p.getByRole('button', { name: /^Manda a Numbers/ }).count()) === 0);
    // LO STESSO IN GESTIONE, che e' il posto dichiarato per controllare: si
    // manda da Giornate, iOS porta nel comando rapido, si torna, non si e'
    // sicuri e si viene qui. Finche' il tasto c'era anche qui, premendolo nel
    // foglio arrivavano sedici righe per otto corse - e la nuova attesa
    // prendeva il posto della vecchia, portandosi via gli avvisi delle corse
    // toccate nel frattempo.
    await vaiA(p, 'cloud');
    c('e nemmeno in Gestione, dove il conto non cala finche\' non si risponde',
      (await p.getByRole('button', { name: /^Manda a Numbers/ }).count()) === 0);
    const dettoLi = await p.evaluate(() => {
      const s = document.getElementById('numbers-sezione');
      return s ? s.innerText : '';
    });
    c('e Gestione dice che ci sono righe in attesa di risposta',
      /8 righe sono partite verso Numbers/.test(dettoLi) && /aspettano la tua risposta/.test(dettoLi), dettoLi.slice(0, 200));
    c('con il rimando alla domanda', /Vai alla domanda, in Giornate/.test(dettoLi), dettoLi.slice(0, 200));
    await vaiA(p, 'giornata');
    if (await premi(p, 'Non ancora', 'Non ancora')) {
      const resta = await disco(p, 'taxi_numbers_attesa');
      c('l\'attesa e\' sparita dal disco', resta === null || resta === 'null', resta);
      c('la domanda non c\'e\' piu\'', (await domandaATesto(p)) === null);
      const ancora = await p.evaluate(() => corseDaMandare().length);
      c('le 8 corse sono tornate tutte da mandare', ancora === 8, ancora);
      const dopo = await inviateSulDisco(p);
      c('e l\'elenco delle già mandate e\' rimasto IDENTICO',
        JSON.stringify(dopo) === JSON.stringify(primaDiTutto), { prima: primaDiTutto, dopo });
      const tasto = await p.evaluate(() => {
        const t = [...document.querySelectorAll('#main-container button')].find(x => /Manda a Numbers/.test(x.textContent));
        return t ? t.textContent.replace(/\s+/g, ' ').trim() : null;
      });
      c('il tasto «Manda a Numbers» e\' tornato, con tutte e 8 le corse', /tutte e 8 le corse/.test(String(tasto)), tasto);
    }
  }
  await ctx.close();
}

// ============================================================
// 6. «SÌ» NON SEGNA PIÙ DEL DOVUTO
//    E' IL DISASTRO INVISIBILE CHE QUESTA PROVA ESISTE PER FERMARE. Fra
//    l'invio e la risposta si registrano altre tre corse: nel foglio non ci
//    sono, e devono restare da mandare. Implementare «Sì» come «segna tutte
//    quelle mandabili adesso» e' una riga sola, e quelle tre non arrivano mai
//    in Numbers senza che nessuno se ne accorga.
// ============================================================
console.log('\n--- 6. «Sì» segna solo quelle di QUEL invio ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8), inviate: [] });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const scritta = JSON.parse((await disco(p, 'taxi_numbers_attesa')) || 'null') || {};
    const partite = Array.isArray(scritta.ordine) ? scritta.ordine : [];
    c('sono partite 8 righe, e l\'invio se le ricorda', partite.length === 8, scritta.ordine);
    // Tre corse nuove DOPO l'invio, come succede se si lavora ancora mezz'ora.
    await p.evaluate(() => {
      const nuove = [1, 2, 3].map(i => ({ id: 'nuova' + i, data: '2027-12-29', tipo: 'ENTRATA',
        categoria: 'Dopo l\'invio ' + i, metodo: 'Contanti', importo: 10 + i, ora: '23:5' + i }));
      window.dailyRecords = (window.dailyRecords || []).concat(nuove);
      localStorage.setItem('taxi_records', JSON.stringify(window.dailyRecords));
      renderContent();
    });
    await p.waitForTimeout(300);
    c('adesso le corse mandabili sono 11', (await p.evaluate(() => corseMandabili().length)) === 11);
    if (await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio')) {
      const segnate = await inviateSulDisco(p);
      console.log('  segnate: ' + segnate.length);
      c('le 8 di quell\'invio sono segnate', segnate.length === 8, segnate.length);
      c('e sono proprio quelle, id per id',
        JSON.stringify(segnate.slice().sort()) === JSON.stringify(partite.slice().sort()), { segnate, partite });
      const restano = await p.evaluate(() => corseDaMandare().map(r => String(r.id)));
      console.log('  restano da mandare: ' + JSON.stringify(restano));
      c('LE TRE NUOVE RESTANO DA MANDARE', restano.length === 3 && restano.every(x => /^nuova/.test(x)), restano);
      const conto = await p.evaluate(() => contoNumbers());
      c('e il conto dice 8 su 11', conto.mandate === 8 && conto.totali === 11 && conto.daMandare === 3, conto);
    }
  }
  await ctx.close();
}

// ============================================================
// 7. LA DOMANDA SOPRAVVIVE
//    iOS porta via dall'app durante la navigazione verso il comando rapido, e
//    si rientra dieci minuti dopo. Se la domanda non sopravvive, al rientro si
//    rivede il tasto «Manda» e si manda tutto una seconda volta.
// ============================================================
console.log('\n--- 7. la domanda sopravvive ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8) });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const testo1 = await domandaATesto(p);
    const riga1 = await rigaMostrata(p);
    for (const giro of ['una ricarica', 'una seconda ricarica']) {
      await p.reload();
      await p.waitForFunction(() => typeof window.switchTab === 'function');
      await vaiA(p, 'giornata');
      const testo = await domandaATesto(p);
      c(`dopo ${giro} la domanda c'e' ancora`, testo !== null, testo);
      c(`dopo ${giro} dice le stesse parole`, testo === testo1, { prima: testo1, dopo: testo });
      c(`dopo ${giro} con la stessa riga per esteso`, (await rigaMostrata(p)) === riga1, await rigaMostrata(p));
      c(`dopo ${giro} il tasto «Manda» non e' tornato`,
        (await p.getByRole('button', { name: /^Manda a Numbers/ }).count()) === 0);
    }
    // IL RIENTRO DALLO SFONDO SENZA RICARICA. Senza il «visibilitychange» la
    // funzione e' rotta proprio nella sua strada normale: iOS congela la
    // pagina, al rientro non si riesegue niente, e quello che c'e' a video
    // resta vecchio. Si svuota il contenitore e si spara l'evento vero.
    await p.evaluate(() => { document.getElementById('main-container').innerHTML = '<p>svuotato</p>'; });
    c('svuotato il contenitore la domanda non c\'e\'', (await domandaATesto(p)) === null);
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForTimeout(500);
    const dopoSfondo = await domandaATesto(p);
    c('al rientro dallo sfondo la domanda si ridisegna da sola', dopoSfondo !== null, dopoSfondo);
    c('con le stesse parole', dopoSfondo === testo1, { prima: testo1, dopo: dopoSfondo });
  }
  await ctx.close();
}
{
  // E NON SCADE: un'attesa di tre giorni fa e' ancora li'. Una domanda che si
  // chiude da sola deciderebbe «sì» al posto suo, ed e' il buco che non si
  // vede.
  const { p, ctx } = await apri({});
  const corse = CORSE(8);
  await semina(p, { corse });
  const righe = await righeDi(p, corse);
  await semina(p, { corse, attesa: { quando: '2027-12-26T23:40', anno: '2027', ordine: corse.map(r => String(r.id)), righe } });
  await vaiA(p, 'giornata');
  const t = await domandaATesto(p);
  console.log('  tre giorni fa: ' + t);
  c('un\'attesa di tre giorni fa e\' ancora aperta', t !== null, t);
  c('e la data si legge per esteso, non «3 giorni fa»', /il 26 dicembre alle 23:40/.test(String(t)), t);
  c('e il tasto «Manda» non si vede', (await p.getByRole('button', { name: /^Manda a Numbers/ }).count()) === 0);
  await ctx.close();
}

// ============================================================
// 8. CANCELLATA O CORRETTA DOPO L'INVIO
//    Nel foglio la riga vecchia e' rimasta e l'app non la puo' piu' toccare:
//    deve dire quante sono e QUALE riga cercare, per esteso. Senza le righe
//    salvate nell'attesa - solo gli id - l'app non se ne puo' nemmeno
//    accorgere.
// ============================================================
console.log('\n--- 8. cancellata o corretta dopo l\'invio ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8) });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const attesaPrima = JSON.parse(await disco(p, 'taxi_numbers_attesa'));
    const vecchie = attesaPrima.righe;
    const ordinePrima = Array.isArray(attesaPrima.ordine) ? attesaPrima.ordine : Object.keys(vecchie);
    c('l\'invio si ricorda l\'ordine delle 8 righe', Array.isArray(attesaPrima.ordine) && attesaPrima.ordine.length === 8, attesaPrima.ordine);
    const viaId = ordinePrima[2], cambiaId = ordinePrima[5];
    await p.evaluate(({ via, cambia }) => {
      window.dailyRecords = window.dailyRecords.filter(r => String(r.id) !== String(via));
      const r = window.dailyRecords.find(x => String(x.id) === String(cambia));
      r.metodo = 'POS'; r.importo = 99.5;
      localStorage.setItem('taxi_records', JSON.stringify(window.dailyRecords));
      renderContent();
    }, { via: viaId, cambia: cambiaId });
    await p.waitForTimeout(400);
    const testo = String(await domandaATesto(p));
    console.log('  ' + testo);
    c('la domanda dice che 2 corse sono state toccate dopo',
      /2 di queste corse le hai toccate dopo/.test(testo), testo);
    const cancellataLeggibile = await p.evaluate((t) => rigaNumbersLeggibile(t), vecchie[viaId]);
    c('la cancellata si legge per esteso, con la riga vecchia',
      testo.includes('Cancellata: ' + cancellataLeggibile), { cercata: cancellataLeggibile });
    c('e dice che nel foglio la riga e\' rimasta',
      /Nel foglio la riga è rimasta: toglila a mano/.test(testo), testo);
    const vecchiaLeggibile = await p.evaluate((t) => rigaNumbersLeggibile(t), vecchie[cambiaId]);
    const nuovaLeggibile = await p.evaluate((id) => rigaNumbersLeggibile(rigaNumbers(movimentoPerId(id))), cambiaId);
    c('la corretta mostra la VECCHIA e la NUOVA affiancate',
      testo.includes(vecchiaLeggibile) && testo.includes(nuovaLeggibile),
      { vecchia: vecchiaLeggibile, nuova: nuovaLeggibile });
    c('e sono due righe diverse, se no il confronto non direbbe niente', vecchiaLeggibile !== nuovaLeggibile);
    // IL CONTO DELLE RIGHE ATTESE NON CALA: nel foglio quella riga c'e'
    // ancora, e il numero che serve e' quante righe cercare.
    c('il conto delle righe attese resta 8, non 7', /devono esserci 8 righe nuove/.test(testo), testo);
    if (await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio')) {
      const segnate = await inviateSulDisco(p);
      c('«Sì» segna anche l\'id della corsa cancellata: la sua riga nel foglio c\'è',
        segnate.includes(String(viaId)) && segnate.length === 8, { quante: segnate.length, viaId });
    }
  }
  await ctx.close();
}

// ============================================================
// 9. LE TRE VIE D'USCITA DA UN «SÌ» SBAGLIATO
//    Hanno tre finestre diverse e non si devono accavallare: l'Annulla del
//    messaggio (subito), «Rimetti da mandare le ultime N» (24 ore), l'attrezzo
//    in fondo (sempre, finché c'è qualcosa di segnato).
// ============================================================
console.log('\n--- 9. le tre vie d\'uscita ---');
{
  // 9a. L'Annulla del messaggio.
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8) });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio');
    // IL TASTO «Annulla» STA SEMPRE NEL MARKUP: showToast lo accende e lo
    // spegne con «hidden» e con l'onclick. Cercarlo per presenza direbbe
    // sempre di si', ed e' il modo in cui una prova di questa famiglia ha gia'
    // visto una cosa che non c'era.
    const detti = await p.evaluate(() => window.__messaggi);
    console.log('  messaggi passati: ' + JSON.stringify(detti.map(x => x.testo)));
    const messaggio = detti.filter(x => /segnat/.test(x.testo)).pop() || null;
    console.log('  messaggio: ' + JSON.stringify(messaggio));
    c('il messaggio dice quante ne ha segnate',
      /^8 corse segnate come inviate\.$/.test(String(messaggio && messaggio.testo)), messaggio || detti);
    c('e offre l\'Annulla, perché quel «Sì» ha aggiunto davvero qualcosa',
      !!messaggio && !messaggio.nascosto && messaggio.premibile, messaggio);
    if (messaggio && !messaggio.nascosto && messaggio.premibile) {
      await p.evaluate(() => document.getElementById('toast-annulla').click());
      await p.waitForTimeout(600);
      c('premuto l\'Annulla, l\'elenco e\' tornato vuoto', (await inviateSulDisco(p)).length === 0, await inviateSulDisco(p));
      c('e le 8 corse sono di nuovo da mandare', (await p.evaluate(() => corseDaMandare().length)) === 8);
    }
  }
  await ctx.close();
}
{
  // 9a bis. Il «Sì» che non aggiunge niente (tutte già nell'elenco, come dopo
  //         aver rimesso un backup): niente Annulla, perché non c'è niente da
  //         disfare e prometterlo sarebbe una promessa vuota.
  const { p, ctx } = await apri({});
  const corse = CORSE(4);
  const ids = corse.map(r => String(r.id));
  await semina(p, { corse, inviate: ids });
  const righe = await righeDi(p, corse);
  await semina(p, { corse, inviate: ids, attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: ids, righe } });
  await vaiA(p, 'giornata');
  if (await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio')) {
    const detti = await p.evaluate(() => window.__messaggi);
    const tasto = detti.filter(x => /segnat/.test(x.testo)).pop() || null;
    console.log('  messaggio: ' + JSON.stringify(tasto));
    c('il messaggio c\'è lo stesso: 4 corse segnate',
      /^4 corse segnate come inviate\.$/.test(String(tasto && tasto.testo)), tasto || detti);
    c('un «Sì» che non aggiunge niente NON offre l\'Annulla: è nascosto e non risponde',
      !!tasto && tasto.nascosto && !tasto.premibile, tasto);
    c('e non resta nessun «ultimo invio» da rimettere in coda',
      (await p.evaluate(() => ultimoInvioNumbers())) === null);
  }
  await ctx.close();
}
for (const [ore, visibile] of [[0, true], [23, true], [25, false]]) {
  // 9b. La via di mezzo: visibile solo entro 24 ore. E' il caso vero - «ieri
  //     sera ho risposto sì di corsa, stamattina apro Numbers e le righe non
  //     ci sono» - quando l'Annulla è scaduto da dodici ore.
  const { p, ctx } = await apri({});
  const corse = CORSE(10);
  const mandati = corse.slice(0, 7).map(r => String(r.id));
  await semina(p, {
    corse, inviate: mandati,
    ultimo: { quando: '2027-12-29T23:40', ms: new Date(QUANDO).getTime() - ore * 3600000, ids: mandati }
  });
  await vaiA(p, 'cloud');
  const ci = await p.getByRole('button', { name: /Rimetti da mandare le ultime 7/ }).count();
  c(`a ${ore} ore dal «Sì» la via di mezzo ${visibile ? 'c\'è' : 'NON c\'è più (da lì in poi c\'è l\'attrezzo)'}`,
    (ci > 0) === visibile, { ore, trovati: ci });
  if (visibile && ci > 0) {
    // E toglie SOLO quegli id. Si pianta un orfano nell'elenco - l'id di una
    // corsa che non c'è più - e si verifica che resti: rifare l'elenco per
    // differenza lo cancellerebbe, e il conto delle orfane è l'unica cosa che
    // dice che foglio e app non si possono più rimettere d'accordo da soli.
    await p.evaluate(() => {
      const ins = new Set(inviateNumbers());
      ins.add('orfano-piantato');
      scriviInviateNumbers(ins);
      renderContent();
    });
    await p.waitForTimeout(300);
    await premiSeCe(p, /Rimetti da mandare le ultime 7/, 'Rimetti da mandare le ultime 7');
    const dopo = await inviateSulDisco(p);
    console.log('  dopo la rimessa in coda: ' + JSON.stringify(dopo));
    c('toglie solo i 7 di quell\'invio', mandati.every(id => !dopo.includes(id)), dopo);
    c('e l\'orfano piantato nell\'elenco RESTA', dopo.includes('orfano-piantato'), dopo);
    c('le 10 corse sono tutte da mandare', (await p.evaluate(() => corseDaMandare().length)) === 10);
    c('e la via di mezzo si è chiusa: non c\'è più niente da disfare',
      (await p.getByRole('button', { name: /Rimetti da mandare/ }).count()) === 0);
  }
  await ctx.close();
}
{
  // 9c. L'attrezzo: c'è solo se qualcosa risulta segnato, e chiude anche la
  //     via di mezzo (se no offrirebbe di togliere degli id già tolti).
  const { p, ctx } = await apri({});
  const corse = CORSE(10);
  const mandati = corse.slice(0, 7).map(r => String(r.id));
  await semina(p, { corse, inviate: mandati,
    ultimo: { quando: '2027-12-29T23:40', ms: new Date(QUANDO).getTime() - 3600000, ids: mandati } });
  await vaiA(p, 'cloud');
  c('l\'attrezzo c\'è, e dice quante corse rimetterebbe in coda',
    (await p.getByRole('button', { name: /Rimetti in coda le 7 corse già segnate/ }).count()) > 0);
  await premiSeCe(p, /Rimetti in coda le 7 corse già segnate/, 'Rimetti in coda le 7 corse già segnate');
  c('svuota l\'elenco', (await inviateSulDisco(p)).length === 0, await inviateSulDisco(p));
  c('e chiude anche la via di mezzo', (await p.getByRole('button', { name: /Rimetti da mandare/ }).count()) === 0);
  await vaiA(p, 'cloud');
  c('e sparisce anche lui, perché non risulta più mandata nessuna corsa',
    (await p.getByRole('button', { name: /Rimetti in coda/ }).count()) === 0);
  await ctx.close();
}

// ============================================================
// 10. IL CONTO DI CONTROLLO
//     «mandate + daMandare === totali» su archivi diversi: è la proprietà che
//     toglie di mezzo il numero assurdo. Il modo sbagliato è a un carattere di
//     distanza - mandate = inviate.length - e cancellata una corsa già mandata
//     si leggerebbe «312 su 317», cioè più righe mandate di quante ce ne
//     siano: il numero che deve far stare tranquilli diventa quello che
//     preoccupa.
// ============================================================
console.log('\n--- 10. il conto di controllo ---');
{
  const { p, ctx } = await apri({});
  const CASI = [
    { nome: 'niente mandato', corse: ANNO(318), inviate: [] },
    { nome: 'tutte mandate', corse: ANNO(318), inviate: ANNO(318).map(r => String(r.id)) },
    { nome: '312 su 318', corse: ANNO(318), inviate: ANNO(318).slice(0, 312).map(r => String(r.id)) },
    { nome: 'archivio vuoto', corse: [], inviate: [] },
    { nome: 'con tre orfane', corse: CORSE(50), inviate: CORSE(50).slice(0, 44).map(r => String(r.id)).concat(['o1', 'o2', 'o3']) }
  ];
  for (const caso of CASI) {
    await semina(p, { corse: caso.corse, inviate: caso.inviate });
    const q = await p.evaluate(() => contoNumbers());
    console.log(`  ${caso.nome}: ` + JSON.stringify(q));
    c(`${caso.nome}: mandate + daMandare fa totali`, q.mandate + q.daMandare === q.totali, q);
    c(`${caso.nome}: mandate non supera totali`, q.mandate <= q.totali, q);
  }
  // IL NUMERO ASSURDO: cancellata una corsa già mandata.
  const corse318 = ANNO(318);
  await semina(p, { corse: corse318.slice(1), inviate: corse318.slice(0, 312).map(r => String(r.id)) });
  const storto = await p.evaluate(() => contoNumbers());
  console.log('  cancellata una già mandata: ' + JSON.stringify(storto));
  c('cancellata una già mandata il conto dice 311 su 317, MAI 312 su 317',
    storto.mandate === 311 && storto.totali === 317, storto);
  c('e quella sparita si conta a parte, come orfana', storto.orfane === 1, storto);
  // Le frasi a video.
  const FRASI = [
    { nome: '0 su 0', corse: [], inviate: [], dentro: 'Del 2027 non hai ancora registrato nessuna corsa.', senzaCifre: true },
    { nome: 'niente mandato', corse: ANNO(318), inviate: [], dentro: 'Nessuna delle 318 corse del 2027 è ancora in Numbers.' },
    { nome: 'tutte mandate', corse: ANNO(318), inviate: ANNO(318).map(r => String(r.id)), dentro: 'Mandate a Numbers tutte le 318 corse del 2027.' },
    { nome: '312 su 318', corse: ANNO(318), inviate: ANNO(318).slice(0, 312).map(r => String(r.id)), dentro: 'Mandate a Numbers 312 corse su 318 del 2027.' },
    { nome: 'orfane', corse: CORSE(50), inviate: CORSE(50).slice(0, 44).map(r => String(r.id)).concat(['o1', 'o2', 'o3']), dentro: '3 corse che avevi mandato non ci sono più nell\'app: nel foglio le righe sono rimaste.' }
  ];
  for (const f of FRASI) {
    await semina(p, { corse: f.corse, inviate: f.inviate });
    const frase = await p.evaluate(() => contoNumbersScritto());
    console.log(`  ${f.nome}: «${frase}»`);
    c(`${f.nome}: la frase e' quella giusta`, frase.includes(f.dentro), frase);
    if (f.senzaCifre) c(`${f.nome}: e non dice «0 su 0», che non direbbe niente`, !/\d/.test(frase.replace(/2027/g, '')), frase);
  }
  await ctx.close();
}

// ============================================================
// 11. L'INDIRIZZO
//     Senza encodeURIComponent su TUTTO il testo, un cancelletto in nota taglia
//     l'indirizzo e nel foglio arriva MEZZA RIGA. E il cancelletto è il caso
//     normale: sulle corse in Note finisce la categoria, cioè «Corsa #3».
// ============================================================
console.log('\n--- 11. l\'indirizzo ---');
{
  const { p, ctx } = await apri({});
  const DIFFICILI = [
    { id: 'u1', data: OGGI, tipo: 'ENTRATA', categoria: 'Corsa #3', metodo: 'Contanti', importo: 18.5, ora: '20:00' },
    { id: 'u2', data: OGGI, tipo: 'ENTRATA', categoria: 'Caselle & ritorno', metodo: 'POS', importo: 42, ora: '20:30' },
    { id: 'u3', data: OGGI, tipo: 'ENTRATA', categoria: 'Prezzo = 50', metodo: 'Satispay', importo: 50, ora: '21:00' },
    { id: 'u4', data: OGGI, tipo: 'ENTRATA', categoria: 'Supplemento + bagagli', metodo: 'App/Nexi', importo: 12, ora: '21:30' },
    { id: 'u5', data: OGGI, tipo: 'ENTRATA', categoria: 'Sconto 10%', metodo: 'Contanti', importo: 9, ora: '22:00' },
    { id: 'u6', data: OGGI, tipo: 'ENTRATA', categoria: "All'aeroporto, città e però", metodo: 'POS', importo: 33, ora: '22:30' },
    { id: 'u7', data: OGGI, tipo: 'ENTRATA', categoria: 'Via Pò 12/A — Caselle', metodo: 'Contanti', importo: 28, ora: '23:00' }
  ];
  await semina(p, { corse: DIFFICILI, turni: [] });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const url = String(await urlPreso(p));
    console.log('  indirizzo lungo ' + url.length + ' caratteri');
    c('l\'indirizzo è quello del comando rapido, col nome esatto',
      url.startsWith('shortcuts://run-shortcut?name=Corse%20a%20Numbers&input=text&text='), url.slice(0, 80));
    c('e il nome del comando non è stato cambiato', url.includes('name=Corse%20a%20Numbers&'), url.slice(0, 80));
    c('l\'ingresso è di tipo testo', url.includes('&input=text&'), url.slice(0, 80));
    // IL CONTROLLO CHE CONTA: niente «#», «&» o «=» non codificato dentro il
    // testo, se no l'indirizzo si spezza e nel foglio arriva mezza riga.
    const parteTesto = url.split('&text=')[1] || '';
    c('dopo «&text=» non c\'è nessun «#», «&» o «=» non codificato', !/[#&=]/.test(parteTesto), parteTesto.slice(0, 120));
    // Se l'indirizzo e' codificato male, decodificarlo lancia. Qui si
    // raccoglie l'eccezione invece di lasciar morire la prova: un indirizzo
    // storto e' proprio il difetto che si sta cercando, e i controlli dopo
    // devono poterlo dire a parole invece di sparire insieme alla prova.
    let tornato;
    try { tornato = decodeURIComponent(parteTesto); }
    catch (err) { tornato = ''; c('l\'indirizzo si lascia decodificare', false, String(err)); }
    const atteso = await p.evaluate(() => testoNumbers(corseDaMandare()));
    c('e il testo decodificato è IDENTICO a quello partito', tornato === atteso,
      { tornato: tornato.length, atteso: atteso.length });
    c('con sette righe tutte intere, sette campi ciascuna',
      tornato.split('\n').length === 7 && tornato.split('\n').every(r => r.split(';').length === 7),
      tornato.split('\n').map(r => r.split(';').length));
    c('il cancelletto di «Corsa #3» è arrivato', tornato.includes('Corsa #3'), tornato.split('\n')[0]);
    c('la «e» commerciale pure', tornato.includes('Caselle & ritorno'), tornato);
    c('e l\'uguale, il più, la percentuale, l\'apostrofo e gli accenti',
      tornato.includes('Prezzo = 50') && tornato.includes('Supplemento + bagagli')
      && tornato.includes('Sconto 10%') && tornato.includes("All'aeroporto, città e però")
      && tornato.includes('Via Pò 12/A — Caselle'), tornato);
  }
  await ctx.close();
}

// ============================================================
// 12. LE CHIAVI STORTE
//     Un'eccezione qui vuol dire la schermata Giornate BIANCA in mezzo al
//     turno. La forma vecchia del prototipo (un semplice elenco di id) è
//     rimasta sul telefono del titolare.
// ============================================================
console.log('\n--- 12. le chiavi storte ---');
{
  const { p, ctx } = await apri({});
  const corse = CORSE(8);
  const ids = corse.map(r => String(r.id));
  const STORTE = [
    ['la forma ARRAY del prototipo', JSON.stringify(ids)],
    ['JSON rotto', '{"quando":"2027-12-29T23:40","righe":{'],
    ['un oggetto senza «righe»', JSON.stringify({ quando: '2027-12-29T23:40', anno: '2027' })],
    ['«righe» che è un array', JSON.stringify({ quando: '2027-12-29T23:40', righe: ['x', 'y'] })],
    ['«righe» vuoto', JSON.stringify({ quando: '2027-12-29T23:40', righe: {} })],
    ['righe che non sono stringhe', JSON.stringify({ quando: '2027-12-29T23:40', righe: { a: 1, b: null } })],
    ['la stringa «null»', 'null'],
    ['un numero', '42']
  ];
  for (const [nome, valore] of STORTE) {
    const quantiPrima = erroriJS.length;
    await semina(p, { corse, inviate: ids.slice(0, 3), attesa: valore });
    await vaiA(p, 'giornata');
    const attesa = await p.evaluate(() => attesaNumbers());
    const disegnato = await p.evaluate(() => (document.getElementById('main-container') || {}).innerHTML || '');
    c(`${nome}: nessuna eccezione`, erroriJS.length === quantiPrima, erroriJS.slice(quantiPrima));
    c(`${nome}: nessuna domanda inventata`, attesa === null, attesa);
    c(`${nome}: Giornate si disegna lo stesso`, disegnato.length > 2000, disegnato.length);
    c(`${nome}: e nessun id dell'elenco si perde`, (await inviateSulDisco(p)).length === 3, await inviateSulDisco(p));
    c(`${nome}: e il tasto «Manda» c'è, con le 5 corse rimaste`,
      (await p.getByRole('button', { name: /Manda a Numbers · tutte e 5 le corse/ }).count()) > 0);
  }
  // Una chiave buona senza «ms»: la via di mezzo non sa quanto tempo è
  // passato, e non deve inventarselo.
  await semina(p, { corse, inviate: ids, ultimo: { quando: '2027-12-29T23:40', ids: ids.slice(0, 3) } });
  const u = await p.evaluate(() => ultimoInvioNumbers());
  console.log('  senza «ms»: ' + JSON.stringify(u));
  c('senza «ms» l\'ultimo invio si legge lo stesso', !!u && u.quante === 3, u);
  c('ma non si dice «recente», perché non si sa', !!u && u.recente === false, u);
  await vaiA(p, 'cloud');
  c('e la via di mezzo non si offre', (await p.getByRole('button', { name: /Rimetti da mandare/ }).count()) === 0);
  // L'anno del foglio storto sul disco non deve far sparire le corse in
  // silenzio: è la famiglia di difetti v201-v205.
  for (const storto of ['2O27', '', '1999', '2030', '27']) {
    await semina(p, { corse, anno: storto });
    const a = await p.evaluate(() => annoNumbers());
    c(`l'anno «${storto}» sul disco non si prende per buono: si torna al 2027`, a === '2027', a);
    c(`e le corse del 2027 restano mandabili`, (await p.evaluate(() => corseDaMandare().length)) === 8);
  }
  await ctx.close();
}

// ============================================================
// 13. IL VOLUME
//     Il prototipo era provato con 8 corse per volta. Il volume vero è una
//     cinquantina (fine turno, al massimo due). Un invio troppo lungo che
//     arriva monco non lo vedrebbe nessuno, quindi le righe si contano una per
//     una e le lunghezze si STAMPANO: il backend ha misurato 50 → testo 1.937,
//     indirizzo 3.301.
// ============================================================
console.log('\n--- 13. il volume ---');
{
  const { p, ctx } = await apri({});
  for (const n of [50, 100, 200]) {
    await semina(p, { corse: TANTE(n), turni: [] });
    await vaiA(p, 'giornata');
    const quanti = await p.getByRole('button', { name: new RegExp('Manda a Numbers · tutte e ' + n + ' le corse') }).count();
    c(`${n} corse: il tasto le conta tutte`, quanti > 0, quanti);
    if (!quanti) continue;
    await p.getByRole('button', { name: new RegExp('Manda a Numbers · tutte e ' + n + ' le corse') }).first().click();
    await p.waitForTimeout(900);
    const url = String(await urlPreso(p));
    const testo = await p.evaluate(() => testoNumbers(corseDaMandare()));
    const tornato = decodeURIComponent(url.split('&text=')[1] || '');
    console.log(`  ${n} corse: testo ${testo.length} caratteri · indirizzo ${url.length} caratteri`);
    c(`${n} corse: le righe sono ${n}, contate una per una`, tornato.split('\n').length === n, tornato.split('\n').length);
    c(`${n} corse: ogni riga ha sette campi`, tornato.split('\n').every(r => r.split(';').length === 7));
    c(`${n} corse: l'ultima riga è intera`, /;[\d,]+;Corsa #\d+$/.test(tornato.split('\n').pop()), tornato.split('\n').pop());
    c(`${n} corse: andata e ritorno dell'indirizzo sono identici`, tornato === testo,
      { tornato: tornato.length, testo: testo.length });
    const attesa = JSON.parse(await disco(p, 'taxi_numbers_attesa'));
    c(`${n} corse: nell'attesa ci sono ${n} righe e ${n} id nell'ordine`,
      Object.keys(attesa.righe).length === n && Array.isArray(attesa.ordine) && attesa.ordine.length === n,
      { righe: Object.keys(attesa.righe).length, ordine: attesa.ordine && attesa.ordine.length });
    if (n === 50) {
      // Erano 1.937 e 3.301 con l'ora dentro: toglierla leva cinque caratteri
      // per riga (l'orario) e ne restano sei meno per riga nell'indirizzo,
      // perche' i due punti si codificano in tre caratteri.
      c('50 corse: il testo misura 1.687 caratteri', testo.length === 1687, testo.length);
      c('50 corse: l\'indirizzo misura 2.951 caratteri', url.length === 2951, url.length);
    }
  }
  await ctx.close();
}

// ============================================================
// 14. NIENTE SI È MOSSO
//     L'unica cosa di esistente che questa versione cambia è il campo
//     «numbersInviate» nel backup. Un backup fatto PRIMA deve rientrare senza
//     cancellare l'elenco di questo telefono: sarebbe il doppione a rovescio,
//     nel foglio ogni corsa dell'anno tornerebbe una seconda volta.
// ============================================================
console.log('\n--- 14. niente si è mosso ---');
{
  const { p, ctx } = await apri({});
  const corse = CORSE(8);
  const ids = corse.map(r => String(r.id));
  await semina(p, { corse, inviate: ids.slice(0, 5) });
  await vaiA(p, 'cloud');
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 15000 }),
    p.click('button[onclick="exportBackup()"]')
  ]);
  const dati = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  console.log('  campi del backup: ' + JSON.stringify(Object.keys(dati)));
  c('il backup esce dal tasto vero', dl.suggestedFilename().startsWith('TaxiManager_Backup_'), dl.suggestedFilename());
  c('la versione del backup resta 3', dati.versione === 3, dati.versione);
  c('c\'è il campo «numbersInviate», con i 5 id',
    Array.isArray(dati.numbersInviate) && dati.numbersInviate.length === 5, dati.numbersInviate);
  c('e sono proprio quelli',
    JSON.stringify(dati.numbersInviate.slice().sort()) === JSON.stringify(ids.slice(0, 5).sort()), dati.numbersInviate);
  c('l\'anno del foglio, la domanda in attesa e l\'ultimo invio NON entrano nel backup',
    !('numbersAnno' in dati) && !('numbersAttesa' in dati) && !('numbersUltimo' in dati), Object.keys(dati));
  // UN BACKUP FATTO PRIMA (senza il campo) non deve cancellare l'elenco.
  const vecchio = JSON.parse(JSON.stringify(dati));
  delete vecchio.numbersInviate;
  await p.evaluate((d) => { applicaBackup(d); }, vecchio);
  await p.waitForTimeout(800);
  const dopoVecchio = await inviateSulDisco(p);
  console.log('  dopo un backup vecchio: ' + dopoVecchio.length + ' id');
  c('un backup senza il campo NON cancella l\'elenco di questo telefono', dopoVecchio.length === 5, dopoVecchio);
  // E l'unione non perde id: un backup con tre id diversi si somma.
  const altro = JSON.parse(JSON.stringify(dati));
  altro.numbersInviate = ids.slice(5, 8);
  await p.evaluate((d) => { applicaBackup(d); }, altro);
  await p.waitForTimeout(800);
  const unito = await inviateSulDisco(p);
  console.log('  dopo l\'unione: ' + unito.length + ' id');
  c('l\'unione somma invece di sostituire: 8 id', unito.length === 8, unito.length);
  c('e ci sono tutti e otto', ids.every(x => unito.includes(x)), unito.length);
  await ctx.close();
}
{
  // Le altre chiavi non si muovono: dopo un invio e dopo le due risposte,
  // «taxi_records», «taxi_shifts» e compagnia devono essere identiche al byte.
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(8) });
  await vaiA(p, 'giornata');
  const altre = () => p.evaluate(() => {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!/^taxi_numbers_/.test(k)) o[k] = localStorage.getItem(k);
    }
    return JSON.stringify(o);
  });
  const prima = await altre();
  await premi(p, /Manda a Numbers/, 'Manda a Numbers');
  c('dopo l\'invio nessuna chiave fuori da «taxi_numbers_*» è cambiata', (await altre()) === prima);
  await premi(p, 'Non ancora', 'Non ancora');
  c('dopo «Non ancora» nemmeno', (await altre()) === prima);
  await premi(p, /Manda a Numbers/, 'Manda a Numbers');
  await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio');
  c('dopo «Sì» nemmeno', (await altre()) === prima);
  // La chiave si chiama «taxi_in_sospeso»: scritta «taxi_attese_cloud» questo
  // controllo era verde per costruzione - leggeva sempre «null» - e sarebbe
  // restato verde anche se un domani ci fosse finito dentro qualcosa davvero.
  const registro = await disco(p, 'taxi_in_sospeso');
  c('e niente è finito nel registro delle scritture in sospeso verso il Cloud',
    registro === null || registro === '{}' || registro === '[]', registro);
  await ctx.close();
}

// ============================================================
// 15. GLI STATI A CASCATA IN GIORNATE
//     Tre stati, uno solo per volta. Il ramo di mezzo è il buco più probabile
//     di tutto il disegno: senza, il 1° gennaio 2028 il tasto sparisce e basta
//     - le corse nuove sono del 2028, l'app guarda ancora il file del 2027, e
//     in Giornate non resta niente che parli di Numbers.
// ============================================================
console.log('\n--- 15. gli stati a cascata in Giornate ---');
{
  const { p, ctx } = await apri({});
  const schermata = () => p.evaluate(() => document.getElementById('main-container').innerText.replace(/\n+/g, ' | '));
  // a) da mandare in quest'anno → il tasto
  await semina(p, { corse: CORSE(8) });
  await vaiA(p, 'giornata');
  c('con corse da mandare c\'è il tasto',
    (await p.getByRole('button', { name: /Manda a Numbers · tutte e 8 le corse/ }).count()) > 0);
  c('e non la riga dell\'altro anno', !/non c'è più niente da mandare/.test(await schermata()));

  // b) niente in quest'anno, 12 corse nel 2028 → LA RIGA DELL'ALTRO ANNO
  const del2028 = CORSE(12).map((r, i) => Object.assign({}, r, { data: '2028-01-0' + (1 + (i % 9)) }));
  await semina(p, { corse: del2028 });
  await vaiA(p, 'giornata');
  const testo = await schermata();
  c('niente nel 2027 ma 12 corse nel 2028: la riga lo dice',
    /Nel 2027 non c'è più niente da mandare, ma ci sono 12 corse del 2028/.test(testo), testo.slice(0, 400));
  c('e il tasto «Manda» non c\'è', (await p.getByRole('button', { name: /^Manda a Numbers/ }).count()) === 0);
  c('c\'è invece il collegamento per cambiare l\'anno del file',
    (await p.getByRole('button', { name: /Cambia l'anno del file/ }).count()) > 0);
  await premiSeCe(p, /Cambia l'anno del file/, 'Cambia l\'anno del file');
  c('e porta in Gestione, dove c\'è il campo dell\'anno',
    (await p.evaluate(() => window.activeTab)) === 'cloud'
    && (await p.evaluate(() => !!document.getElementById('numbers-anno'))));
  const ciSonoAnni = await p.evaluate(() => {
    const s2 = document.getElementById('numbers-anno');
    return !!s2 && [...s2.options].some(o => o.value === '2028');
  });
  c('e il campo offre il 2028', ciSonoAnni, await p.evaluate(() => {
    const s2 = document.getElementById('numbers-anno');
    return s2 ? [...s2.options].map(o => o.value) : null;
  }));
  if (ciSonoAnni) { await p.selectOption('#numbers-anno', '2028'); await p.waitForTimeout(600); }
  c('scelto il 2028, l\'anno del foglio è cambiato sul disco',
    JSON.parse(await disco(p, 'taxi_numbers_anno')) === '2028', await disco(p, 'taxi_numbers_anno'));
  c('e adesso ci sono 12 corse da mandare', (await p.evaluate(() => corseDaMandare().length)) === 12);

  // c) niente da nessuna parte → NIENTE disegnato
  await semina(p, { corse: [] });
  await vaiA(p, 'giornata');
  c('senza niente da mandare non si disegna niente di Numbers',
    (await p.getByRole('button', { name: /Manda a Numbers/ }).count()) === 0
    && !/niente da mandare/.test(await schermata()));
  const corse = CORSE(8);
  await semina(p, { corse, inviate: corse.map(r => String(r.id)) });
  await vaiA(p, 'giornata');
  c('e nemmeno quando sono già tutte mandate: un tasto spento direbbe «0 corse» ogni sera',
    (await p.getByRole('button', { name: /Manda a Numbers/ }).count()) === 0);
  c('ma in Gestione il conto si legge lo stesso: una rete si controlla da ferma',
    /Mandate a Numbers tutte le 8 corse del 2027/.test(await p.evaluate(() => contoNumbersScritto())));
  // IL 2026 SI OFFRE, e questa riga e' nata da un difetto vero: il 30
  // dicembre 2026 il titolare ha aggiornato l'app e in «Oggi» non e' comparso
  // NIENTE. Le sue corse erano del 2026, il foglio era fissato al 2027, e il
  // 2026 stava sotto il paletto: niente tasto, e nemmeno la riga «ci sono N
  // corse di un altro anno», perche' un anno sotto il paletto l'app non lo
  // guardava proprio. Due giorni di app muta, senza una parola che dicesse
  // perche'. Adesso il paletto basso e' l'anno in cui la funzione e' nata, e
  // la riga dell'altro anno si accende.
  await semina(p, { corse: CORSE(5).map(r => Object.assign({}, r, { data: '2026-12-10' })) });
  await vaiA(p, 'giornata');
  const detto2026 = await schermata();
  c('con corse del solo 2026 l\'app NON resta muta: lo dice',
    /corse del 2026/.test(detto2026), detto2026.slice(0, 300));
  c('e il 2026 si puo\' scegliere nell\'elenco degli anni',
    await p.evaluate(() => anniDelFoglio().includes('2026')),
    await p.evaluate(() => anniDelFoglio()));
  await ctx.close();
}

// ============================================================
// 16. IL DISEGNO
//     La regola che va difesa da una prova, perché qualcuno fra tre versioni la
//     invertirà per simmetria: IL TASTO GIALLO È «NON ANCORA», e sta PIÙ IN
//     BASSO del «Sì». In quest'app il giallo è il colore di quello che si preme
//     e il tasto più in basso è il più comodo al pollice: tutti e due vanno
//     sulla risposta che non fa danni.
// ============================================================
console.log('\n--- 16. il disegno ---');
const luminanza = (rgb) => {
  const v = rgb.map(x => { const q = x / 255; return q <= 0.03928 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrasto = (a, b2) => {
  const l1 = luminanza(a), l2 = luminanza(b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
for (const larghezza of [320, 390]) {
  const altezza = larghezza === 320 ? 568 : 844;
  for (const tema of ['chiaro', 'scuro']) {
    // DUE CASI, NON UNO. Il caso peggiore - 50 corse, una cancellata e una
    // corretta dopo l'invio - fa il riquadro piu' alto, ma la coda delle corse
    // da sistemare a mano sta DOPO i tasti e li tiene lontani dalla barra di
    // sotto. Il caso stretto per il pollice e' invece la sera normale, senza
    // niente da sistemare: li' i tasti sono quasi in fondo al riquadro e fra
    // «Non ancora» e la barra restano 8 px. Misurato: provando solo il caso
    // peggiore quel controllo non si accende nemmeno spostando i tasti in
    // fondo al riquadro, cioe' non proverebbe niente.
    for (const caso of [{ nome: 'la sera normale', quante: 8, toccate: false },
                        { nome: 'il caso peggiore', quante: 50, toccate: true }]) {
      console.log(`\n  ${larghezza}x${altezza}, ${tema}, ${caso.nome}`);
      const dove = `${larghezza}/${tema}/${caso.nome}`;
      const { p, ctx } = await apri({ larghezza, altezza, tema });
      // Una nota lunga 57 caratteri SENZA SPAZI, che e' quello che spacca un
      // riquadro, sulla corsa che finisce ULTIMA nell'ordine - il 29 dicembre
      // alle 17:35, cioe' l'ottava di CORSE() - perche' e' quella che il
      // riquadro scrive per esteso. Messa su un'altra non comparirebbe, e il
      // controllo misurerebbe il vuoto.
      const corse = CORSE(caso.quante);
      corse[7].categoria = 'ViaPietroMicca12interno3scalaBcitofonoRossiMarioGiuseppe';
      await semina(p, { corse, tema });
      await vaiA(p, 'giornata');
      const ciSta = await p.getByRole('button', { name: /Manda a Numbers/ }).count();
      c(`${dove}: il tasto c'è`, ciSta > 0);
      if (!ciSta) { await ctx.close(); continue; }
      await p.getByRole('button', { name: /Manda a Numbers/ }).first().click();
      await p.waitForTimeout(700);
      if (caso.toccate) {
        await p.evaluate(() => {
          const a = attesaNumbers();
          if (!a || a.righe.length < 8) return;
          const via = a.righe[2].id, cambia = a.righe[4].id;
          window.dailyRecords = window.dailyRecords.filter(r => String(r.id) !== String(via));
          const r = window.dailyRecords.find(x => String(x.id) === String(cambia));
          r.metodo = 'POS'; r.importo = 21.5;
          localStorage.setItem('taxi_records', JSON.stringify(window.dailyRecords));
          renderContent();
        });
        await p.waitForTimeout(500);
      }
      // SI SCORRE IL RIQUADRO IN FONDO ALLO SCHERMO PRIMA DI MISURARE. Appena
      // disegnato sta sopra la parte visibile e i suoi tasti hanno coordinate
      // negative: una misura presa li' direbbe sempre di si' senza guardare
      // niente. Il posto peggiore per il pollice e' questo - il fondo del
      // riquadro contro il fondo dello schermo, con la barra di sotto che
      // copre gli ultimi 65 px.
      const m = await p.evaluate(() => {
        const d = document.getElementById('numbers-domanda');
        if (!d) return null;
        const fondo = (el) => {
          for (let x = el; x; x = x.parentElement) {
            const col = getComputedStyle(x).backgroundColor;
            const n = col.match(/[\d.]+/g);
            if (n && (n.length < 4 || parseFloat(n[3]) > 0.5)) return n.slice(0, 3).map(Number);
          }
          return [255, 255, 255];
        };
        const rgb = (t) => (String(t).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
        const box = d.getBoundingClientRect();
        const barra = document.getElementById('barra-basso');
        return {
          alto: Math.round(box.height), cima: Math.round(box.top), fondoY: Math.round(box.bottom),
          largo: Math.round(box.width), barra: barra ? Math.round(barra.getBoundingClientRect().top) : null,
          scorso: Math.round(window.scrollY), finoA: Math.round(document.documentElement.scrollHeight - innerHeight),
          schermo: window.innerHeight,
          // L'altezza della barra di sotto, non la sua posizione: la posizione
          // dipende da dove sta la pagina in quel momento, l'altezza no.
          altaBarra: barra ? Math.round(barra.getBoundingClientRect().height) : null,
          tasti: [...d.querySelectorAll('button')].map(t => {
            const r = t.getBoundingClientRect();
            return { testo: t.textContent.trim(), cima: Math.round(r.top), fondoY: Math.round(r.bottom),
                     alto: Math.round(r.height), largo: Math.round(r.width),
                     giallo: /bg-yellow-400/.test(t.className),
                     sbordo: Math.round(r.right - box.right),
                     colori: [rgb(getComputedStyle(t).color), fondo(t)] };
          }),
          righe: [...d.querySelectorAll('.riga-mandata')].map(r => {
            const rr = r.getBoundingClientRect();
            // Il testo INTERO, non i primi trenta caratteri: la nota lunga sta
            // in fondo alla riga, e tagliando non la si trova piu' - il
            // controllo misurerebbe il vuoto credendo di misurare il riquadro.
            // E si guarda scrollWidth contro clientWidth, non il rettangolo: il
            // blocco non si allarga, e' il testo che ESCE, e col rettangolo il
            // controllo non si accendeva nemmeno togliendo overflow-wrap.
            return { largo: Math.round(rr.width), sbordo: Math.round(rr.right - box.right),
                     dentro: Math.round(r.clientWidth), serve: Math.round(r.scrollWidth),
                     testo: r.textContent.trim() };
          }),
          titolo: (() => { const q = d.querySelector('p'); return [rgb(getComputedStyle(q).color), fondo(q)]; })(),
          sbordoPagina: document.documentElement.scrollWidth - innerWidth
        };
      });
      if (!m) { c(`${dove}: la domanda si disegna`, false); await ctx.close(); continue; }
      console.log(`    riquadro alto ${m.alto} · da ${m.cima} a ${m.fondoY} · barra a ${m.barra} · scorso ${m.scorso}/${m.finoA} · sbordo pagina ${m.sbordoPagina}`);
      m.tasti.forEach(t => console.log(`      «${t.testo}» ${t.largo}x${t.alto} da ${t.cima} a ${t.fondoY}${t.giallo ? ' GIALLO' : ''}`));
      const si = m.tasti.find(t => /^Sì/.test(t.testo));
      const no = m.tasti.find(t => /^Non ancora/.test(t.testo));
      c(`${dove}: ci sono tutti e due i tasti della decisione`, !!si && !!no, m.tasti.map(t => t.testo));
      if (si && no) {
        // LA REGOLA DA DIFENDERE.
        c(`${dove}: IL GIALLO È «Non ancora», non il «Sì»`, no.giallo && !si.giallo,
          { no: no.giallo, si: si.giallo });
        c(`${dove}: e «Non ancora» sta PIÙ IN BASSO del «Sì»`, no.cima > si.cima,
          { si: si.cima, no: no.cima });
        c(`${dove}: fra i due ci sono almeno 12 px di stacco`, no.cima - si.fondoY >= 12,
          no.cima - si.fondoY);
        c(`${dove}: sono impilati e non affiancati (stessa larghezza, tutta la riga)`,
          Math.abs(si.largo - no.largo) <= 1 && si.largo > m.largo * 0.8, { si: si.largo, no: no.largo, box: m.largo });
        // E NEL POSTO PEGGIORE SI VEDONO TUTT'E DUE, sopra la barra di sotto.
        // La misura si fa DENTRO il riquadro, a distanze, non con le coordinate
        // sullo schermo: dove sta la pagina in quel momento lo decide l'app
        // (misurato: scorre da sola fra un disegno e l'altro, e una misura
        // presa alle coordinate dava otto «***» in un giro e nessuno in
        // quello dopo). La domanda e': portando il fondo del riquadro sul fondo
        // dello schermo - il posto peggiore per il pollice - i due tasti della
        // decisione restano sopra la barra? Allora fra il fondo del riquadro e
        // il fondo di «Non ancora» ci dev'essere almeno l'altezza della barra,
        // e tutta la coppia dev'entrare in uno schermo. Il collegamentino
        // «Mandale di nuovo» puo' finire sotto la barra, e va bene cosi': la
        // pagina scorre ancora, e non e' lui la decisione.
        const sottoNo = m.fondoY - no.fondoY, altaCoppia = m.fondoY - si.cima;
        console.log(`      sotto «Non ancora» restano ${sottoNo} px (barra ${m.altaBarra}) · la coppia occupa ${altaCoppia} px dal fondo (schermo ${m.schermo})`);
        c(`${dove}: col fondo del riquadro sul fondo dello schermo «Non ancora» resta sopra la barra`,
          m.altaBarra !== null && sottoNo >= m.altaBarra, { sottoNo, barra: m.altaBarra });
        c(`${dove}: e si vedono tutti e due insieme`, altaCoppia <= m.schermo, { altaCoppia, schermo: m.schermo });
      }
      // LA SOGLIA, E IL SUO LIMITE DICHIARATO. Sui due tasti della decisione si
      // pretendono i 4,5 di contrasto che testScuro pretende in tutta l'app
      // (gray-800 su grigino e gray-900 sul giallo: passano larghi). Sul
      // collegamentino «Mandale di nuovo» si misura e si STAMPA, ma si pretende
      // 3: usa «text-gray-500», che in quest'app vale --tenue (#8a8578 di
      // giorno), e in modo CHIARO quel grigio sul fondo del riquadro fa 3,68 -
      // misurato. Non e' una cosa di questa versione ne' di questo riquadro:
      // --tenue e' lo stesso grigio di piu' di cento scritte piccole in tutta
      // l'app, e nessuna prova lo vede perche' la spazzolata dei contrasti di
      // testScuro gira solo in modo scuro (di notte --tenue e' #9b9488 e
      // passa). E' riferito al Project Manager come cosa a se': qui si inchioda
      // il 3 per non far finta di niente, e il numero vero si legge nell'uscita.
      m.tasti.forEach(t => {
        const decisione = /^(Sì|Non ancora)/.test(t.testo);
        const quanto = contrasto(t.colori[0], t.colori[1]);
        c(`${dove}: «${t.testo.slice(0, 24)}» è alto almeno 44 px`, t.alto >= 44, t.alto);
        c(`${dove}: «${t.testo.slice(0, 24)}» non sborda dal riquadro`, t.sbordo <= 1, t.sbordo);
        c(`${dove}: «${t.testo.slice(0, 24)}» si legge (contrasto ${quanto.toFixed(2)}, chiesto ${decisione ? '≥ 4,5' : '≥ 3 — vedi sopra'})`,
          quanto >= (decisione ? 4.5 : 3), quanto.toFixed(2));
      });
      c(`${dove}: la domanda si legge (contrasto ≥ 4,5)`,
        contrasto(m.titolo[0], m.titolo[1]) >= 4.5, contrasto(m.titolo[0], m.titolo[1]).toFixed(2));
      c(`${dove}: niente sborda dalla pagina`, m.sbordoPagina <= 0, m.sbordoPagina);
      // LA NOTA LUNGA SENZA SPAZI: senza «.riga-mandata { overflow-wrap: anywhere }»
      // una parola di 57 caratteri esce dal riquadro e si porta dietro la pagina.
      const lunga = m.righe.find(r => /ViaPietroMicca/.test(r.testo));
      c(`${dove}: la nota di 57 caratteri senza spazi va a capo invece di uscire`,
        !!lunga && lunga.serve <= lunga.dentro + 1,
        lunga ? { testo: lunga.testo.slice(0, 60), serve: lunga.serve, dentro: lunga.dentro } : m.righe.map(r => r.testo.slice(0, 40)));
      c(`${dove}: nessuna riga per esteso sborda dal riquadro`, m.righe.every(r => r.sbordo <= 1),
        m.righe.map(r => [r.testo.slice(0, 30), r.sbordo]));
      c(`${dove}: e nessuna chiede più spazio di quello che ha`,
        m.righe.every(r => r.serve <= r.dentro + 1), m.righe.map(r => [r.testo.slice(0, 30), r.serve, r.dentro]));

      // Il campo dell'anno, in Gestione: 16 px di corpo (sotto, Safari
      // ingrandisce la pagina al tocco) e 44 px di altezza.
      await vaiA(p, 'cloud');
      const sel = await p.evaluate(() => {
        const s2 = document.getElementById('numbers-anno');
        if (!s2) return null;
        const r = s2.getBoundingClientRect();
        const sez = document.getElementById('numbers-sezione').getBoundingClientRect();
        return { alto: Math.round(r.height), corpo: parseFloat(getComputedStyle(s2).fontSize),
                 opzioni: [...s2.options].map(o => o.value), scelto: s2.value,
                 sbordo: Math.round(r.right - sez.right) };
      });
      console.log('    select: ' + JSON.stringify(sel));
      c(`${dove}: il campo dell'anno c'è`, !!sel, sel);
      if (sel) {
        c(`${dove}: il campo dell'anno è a 16 px`, sel.corpo >= 16, sel.corpo);
        c(`${dove}: ed è alto almeno 44 px`, sel.alto >= 44, sel.alto);
        // Con l'orologio al 2027 gli anni che si possono scegliere sono il
        // 2026, il 2027 e il 2028: il paletto alto e' l'anno di sistema piu'
        // uno, quello basso e' l'anno in cui questa funzione e' nata.
        c(`${dove}: offre 2026, 2027 e 2028, e non altro`,
          JSON.stringify(sel.opzioni) === JSON.stringify(['2026', '2027', '2028']), sel.opzioni);
        c(`${dove}: e non sborda dalla sezione`, sel.sbordo <= 1, sel.sbordo);
      }
      await ctx.close();
    }
  }
}

// ============================================================
// 18. L'ANNO DEL FOGLIO SI SCEGLIE DA SE', E NON INVECCHIA
//     Nata da un difetto vero, il 30 dicembre 2026: aggiornata l'app, in
//     «Oggi» non compariva NIENTE. L'anno del foglio era una costante fissata
//     al 2027, le corse di quel giorno erano del 2026, e il 2026 stava sotto
//     il paletto - quindi niente tasto, e nemmeno una parola che spiegasse
//     perche'. Una costante invecchia: nel 2029 avrebbe ancora detto 2027.
//     Qui l'orologio si sposta su quattro date vere e si guarda cosa trova
//     uno che apre l'app in quel giorno. La cosa che conta non e' che il
//     tasto ci sia sempre: e' che l'app non resti MAI muta.
// ============================================================
console.log('\n--- 18. l\'anno del foglio nel tempo ---');
for (const caso of [
  { quando: '2026-12-30T09:00:00', corse: '2026-12-30', anno: '2026', tasto: true,
    nome: 'il 30 dicembre 2026, il giorno del difetto' },
  { quando: '2027-01-01T09:00:00', corse: '2026-12-31', anno: '2027', tasto: false, altro: '2026',
    nome: 'la mattina di capodanno, con la notte prima ancora da mandare' },
  { quando: '2027-06-15T09:00:00', corse: '2027-06-15', anno: '2027', tasto: true,
    nome: 'un giorno qualunque del 2027' },
  { quando: '2029-03-04T09:00:00', corse: '2029-03-04', anno: '2029', tasto: true,
    nome: 'fra tre anni, senza che nessuno abbia toccato niente' }
]) {
  const { p, ctx } = await apri({ quando: caso.quando });
  const corse = CORSE(5).map(r => Object.assign({}, r, { data: caso.corse }));
  await p.evaluate((d) => {
    localStorage.setItem('taxi_records', JSON.stringify(d.corse));
    localStorage.setItem('taxi_shifts', '[]');
    localStorage.setItem('taxi_anno', d.corse[0].data.slice(0, 4));
    localStorage.setItem('taxi_voci_fisse_avviato', '1');
  }, { corse });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await vaiA(p, 'giornata');
  const anno = await p.evaluate(() => annoNumbers());
  c(`${caso.nome}: l'anno del foglio e' ${caso.anno}`, anno === caso.anno, anno);
  const quanti = await p.getByRole('button', { name: /^Manda a Numbers/ }).count();
  c(`${caso.nome}: ${caso.tasto ? 'il tasto c\'e\'' : 'il tasto non c\'e\''}`,
    (quanti > 0) === caso.tasto, quanti);
  const detto = await p.evaluate(() => {
    const z = document.getElementById('main-container');
    return z ? z.innerText : '';
  });
  if (!caso.tasto) {
    c(`${caso.nome}: ma l'app NON resta muta, dice che ci sono corse del ${caso.altro}`,
      new RegExp('corse del ' + caso.altro).test(detto), detto.slice(0, 300));
    c(`${caso.nome}: col rimando per cambiare l'anno`,
      /Cambia l'anno del file/.test(detto), detto.slice(0, 300));
  }
  c(`${caso.nome}: l'anno del foglio si puo' scegliere nell'elenco`,
    await p.evaluate(() => anniDelFoglio().includes(annoNumbers())),
    await p.evaluate(() => anniDelFoglio()));
  await ctx.close();
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS.slice(0, 5));
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
