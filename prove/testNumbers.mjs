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
// formula per formula, perche' i numeri dichiarati (50 corse → testo 1.637,
// indirizzo 2.801) si possano confrontare davvero. Con un archivio diverso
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
// Dalla v208 le chiavi da seminare sono quattro in piu': i due elenchi di
// gia' mandati (spese e turni) e i due interruttori. Si scrivono con la stessa
// regola delle corse - null vuol dire "togli la chiave", cioe' telefono appena
// aggiornato - perche' il caso che conta di piu' e' proprio quello: la prima
// apertura della v208, dove gli interruttori devono risultare SPENTI senza che
// nessuno li abbia mai toccati.
const semina = async (p, { corse = [], turni = TURNO_NOTTE, inviate = null, attesa = null,
                           ultimo = null, anno = null, tema = 'chiaro',
                           speseInviate = null, turniInviati = null,
                           speseOn = null, turniOn = null } = {}) => {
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
    if (d.speseInviate !== null) localStorage.setItem('taxi_numbers_spese_inviate', JSON.stringify(d.speseInviate));
    else localStorage.removeItem('taxi_numbers_spese_inviate');
    if (d.turniInviati !== null) localStorage.setItem('taxi_numbers_turni_inviati', JSON.stringify(d.turniInviati));
    else localStorage.removeItem('taxi_numbers_turni_inviati');
    // L'interruttore si scrive GREZZO quando e' una stringa: serve a provare i
    // valori storti sul disco ('true', 1, {}), che devono valere spento.
    if (d.speseOn !== null) localStorage.setItem('taxi_numbers_spese_on', typeof d.speseOn === 'string' ? d.speseOn : JSON.stringify(d.speseOn));
    else localStorage.removeItem('taxi_numbers_spese_on');
    if (d.turniOn !== null) localStorage.setItem('taxi_numbers_turni_on', typeof d.turniOn === 'string' ? d.turniOn : JSON.stringify(d.turniOn));
    else localStorage.removeItem('taxi_numbers_turni_on');
  }, { corse, turni, inviate, attesa, ultimo, anno, tema, speseInviate, turniInviati, speseOn, turniOn });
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
    c(`«${metodo}» → «${atteso}»`, riga.split(';')[3] === atteso,
      { riga, famiglia: await p.evaluate((m) => famigliaMetodo(m), metodo) });
  }

  // La data a pezzi: mese e giorno SENZA zero davanti, perche' sono i due
  // numeri che le formule dei dodici fogli mensili usano.
  const r1 = await p.evaluate(() => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'Aeroporto', metodo: 'Contanti', importo: 1234.5, ora: '08:07' }));
  console.log('  riga: ' + JSON.stringify(r1));
  c('la data esce come 05/10/2027', r1.split(';')[0] === '05/10/2027', r1);
  c('il mese esce «10» e il giorno «5», senza zeri', r1.split(';')[1] === '10' && r1.split(';')[2] === '5', r1);
  c('1234.5 diventa «1234,50», due decimali e la virgola', r1.split(';')[4] === '1234,50', r1);
  c('i campi sono sei', r1.split(';').length === 6, r1);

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
      campi[5] === fuori && campi.length === 6, { riga, campi: campi.length });
  }

  // Senza ora la riga e' identica: nel foglio l'ora non ci va piu' per niente.
  const senzOra = await p.evaluate(() => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 'Contanti', importo: 10 }));
  const conOra = await p.evaluate(() => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 'Contanti', importo: 10, ora: '08:00' }));
  c('con l\'ora o senza, la riga e\' la stessa: nel foglio l\'ora non c\'e\'',
    senzOra === conOra && senzOra.split(';').length === 6, { senzOra, conOra });

  // L'ORA NON VA PIU' NEL FOGLIO - il titolare ha tolto la colonna dal file e
  // dal comando rapido, quindi la riga ha SEI campi e l'ora non ne occupa
  // piu' nessuno. Questo giro resta lo stesso, e difende una cosa che conta
  // di piu' di prima: niente di quello che c'e' dentro «ora» puo' uscire
  // nella riga. Finche' l'ora era un campo, un «;» li' dentro faceva uscire
  // la riga con OTTO campi e l'importo sotto «Tipo»; con un a-capo una corsa
  // sola diventava DUE righe, e la domanda «devono esserci 8 righe nuove» ne
  // faceva trovare 9 - cioe' si rompeva l'unico controllo che esiste, e la
  // risposta era «Non ancora» a un invio riuscito. Adesso quel campo non
  // c'e', ma il giorno che qualcuno lo rimettesse la prova e' gia' qui.
  const ORE = ['12;30', '1\n2:3', '12\t30', '=A1+1', 'abc', '7:5', '', '08:00', '08:00:59', '23:59'];
  for (const dentro of ORE) {
    const riga = await p.evaluate((o) => rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 'Contanti', importo: 10, ora: o }), dentro);
    const campi = riga.split(';');
    c(`ora ${JSON.stringify(dentro)}: non esce dalla riga, che resta di sei campi`,
      riga === conOra && campi.length === 6 && !/\n/.test(riga), { riga, campi: campi.length });
  }
  // E un metodo che non e' una stringa non deve far LANCIARE: rigaNumbers la
  // chiama anche attesaNumbers(), e un'eccezione li' dentro e' la schermata
  // Giornate bianca in mezzo al turno.
  const metodoStorto = await p.evaluate(() => {
    try { return { riga: rigaNumbers({ id: '1', data: '2027-10-05', tipo: 'ENTRATA', categoria: 'x', metodo: 5, importo: 10, ora: '08:00' }) }; }
    catch (err) { return { errore: String(err) }; }
  });
  c('un metodo che non e\' una stringa non fa lanciare rigaNumbers',
    !metodoStorto.errore && String(metodoStorto.riga).split(';').length === 6, metodoStorto);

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
    // IL CONTO DELLE RIGHE ATTESE, CHE E' IL MOTIVO PER CUI LA DOMANDA ESISTE.
    // Dalla v208 l'introduzione e' tagliata all'osso e il conto sta in un
    // blocco per foglio: «CORSE APP · 4 righe nuove, l'ultima:». Quello che
    // si difende non cambia - devono restare QUATTRO, qualunque porcheria
    // abbia dentro il campo «ordine» - e adesso si pretende anche il nome
    // del foglio, perche' con tre fogli aperti un «4 righe nuove» che non
    // dice dove non serve a niente.
    c(`${nome}: e la domanda dice «CORSE APP · 4 righe nuove»`,
      /CORSE APP · 4 righe nuove/.test(String(await domandaATesto(p))), await domandaATesto(p));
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
      c('il tasto «Manda a Numbers» e\' tornato', /Manda a Numbers/.test(String(tasto)), tasto);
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
    c('il conto delle righe attese resta 8, non 7', /CORSE APP · 8 righe nuove/.test(testo), testo);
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
    c('con sette righe tutte intere, sei campi ciascuna',
      tornato.split('\n').length === 7 && tornato.split('\n').every(r => r.split(';').length === 6),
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
      (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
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
//     una e le lunghezze si STAMPANO: 50 corse → testo 1.637, indirizzo 2.801
//     (erano 1.937 e 3.301 quando l'ora andava nel foglio).
// ============================================================
console.log('\n--- 13. il volume ---');
{
  const { p, ctx } = await apri({});
  for (const n of [50, 100, 200]) {
    await semina(p, { corse: TANTE(n), turni: [] });
    await vaiA(p, 'giornata');
    const quanti = await p.getByRole('button', { name: /^Manda a Numbers$/ }).count();
    c(`${n} corse: il tasto c'e'`, quanti > 0, quanti);
    if (!quanti) continue;
    await p.getByRole('button', { name: /^Manda a Numbers$/ }).first().click();
    await p.waitForTimeout(900);
    const url = String(await urlPreso(p));
    const testo = await p.evaluate(() => testoNumbers(corseDaMandare()));
    const tornato = decodeURIComponent(url.split('&text=')[1] || '');
    console.log(`  ${n} corse: testo ${testo.length} caratteri · indirizzo ${url.length} caratteri`);
    c(`${n} corse: le righe sono ${n}, contate una per una`, tornato.split('\n').length === n, tornato.split('\n').length);
    c(`${n} corse: ogni riga ha sei campi`, tornato.split('\n').every(r => r.split(';').length === 6));
    c(`${n} corse: l'ultima riga è intera`, /;[\d,]+;Corsa #\d+$/.test(tornato.split('\n').pop()), tornato.split('\n').pop());
    c(`${n} corse: andata e ritorno dell'indirizzo sono identici`, tornato === testo,
      { tornato: tornato.length, testo: testo.length });
    const attesa = JSON.parse(await disco(p, 'taxi_numbers_attesa'));
    c(`${n} corse: nell'attesa ci sono ${n} righe e ${n} id nell'ordine`,
      Object.keys(attesa.righe).length === n && Array.isArray(attesa.ordine) && attesa.ordine.length === n,
      { righe: Object.keys(attesa.righe).length, ordine: attesa.ordine && attesa.ordine.length });
    if (n === 50) {
      // Erano 1.937 e 3.301 quando l'ora andava nel foglio. Togliendo la
      // colonna si risparmiano sei caratteri per riga nel testo (i cinque
      // dell'orario piu' il «;») e dieci nell'indirizzo, perche' i due punti
      // e il punto e virgola si codificano in tre caratteri ciascuno.
      c('50 corse: il testo misura 1.637 caratteri', testo.length === 1637, testo.length);
      c('50 corse: l\'indirizzo misura 2.801 caratteri', url.length === 2801, url.length);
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
    (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
  c('e non la riga dell\'altro anno', !/non c'è più niente da mandare/.test(await schermata()));

  // b) niente in quest'anno, 12 corse nel 2028 → LA RIGA DELL'ALTRO ANNO
  const del2028 = CORSE(12).map((r, i) => Object.assign({}, r, { data: '2028-01-0' + (1 + (i % 9)) }));
  // L'orologio va avanti: dalla v210 una corsa di domani non aspetta nessun
  // foglio, aspetta il suo giorno. Il file pero' e' ancora quello del 2027.
  await p.clock.setFixedTime(new Date('2028-01-10T12:00:00+01:00'));
  await semina(p, { corse: del2028, anno: '2027' });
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

  await p.clock.setFixedTime(new Date(QUANDO));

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

// ============================================================
//  DALLA v208 LO STESSO TASTO MANDA ANCHE LE SPESE E I TURNI
//  Tre blocchi dentro UN testo solo, separati da «---SPESE---» e
//  «---TURNI---», e due interruttori in Gestione spenti di nascita: finche' il
//  titolare non aggiorna il comando rapido sull'iPhone, accenderli vuol dire
//  far finire spese e turni in fondo a CORSE APP, in mezzo agli incassi - cioe'
//  spazzatura dentro la contabilita' vera, da cancellare a mano una riga per
//  volta. Per questo il controllo che vale di piu' di tutta la v208 e' quello
//  della sezione 22: A INTERRUTTORI SPENTI IL TESTO DEV'ESSERE IDENTICO
//  CARATTERE PER CARATTERE A QUELLO DELLA v207.
//  Le stringhe del foglio - le undici categorie di SPESE PER MESE, i cinque
//  orari del menu dei turni, «Recupero Festivo» con la F grande - sono state
//  LETTE DAL FILE VERO (Calendario_Lavoro_2027.numbers del titolare), non
//  dedotte dalla consegna: una «G» di troppo in «Spese gestione» non fa
//  arrivare il totale da nessuna parte, e lui se ne accorge mesi dopo.
// ============================================================

// LE SPESE VERE, COSI' COME SONO SALVATE IN ARCHIVIO.
// Il punto non e' decorativo: nell'app una spesa non si chiama «Carburante»,
// si chiama «Carburante - Q8 corso Francia» oppure «Carburante / Diesel
// (233362 Km)». Un confronto diretto (r.categoria === 'Carburante')
// manderebbe solo le spese lampo e lascerebbe fuori, in silenzio, quasi tutte
// le altre: il foglio direbbe che il carburante e' costato un terzo di quello
// che e' costato.
const SPESE_VERE = [
  // id, data, categoria, metodo, importo, extra
  { id: 'sp01', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8 corso Francia', metodo: 'Contanti', importo: 45, fattura: true },
  { id: 'sp02', data: '2027-12-28', tipo: 'USCITA', categoria: 'Carburante / Diesel (233362 Km)', metodo: 'POS', importo: 62.4 },
  { id: 'sp03', data: '2027-12-27', tipo: 'USCITA', categoria: 'Manutenzione - Tagliando olio e filtri', metodo: 'POS', importo: 180, nota: 'Officina Bianchi', fattura: true },
  { id: 'sp04', data: '2027-12-26', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 12 },
  { id: 'sp05', data: '2027-12-25', tipo: 'USCITA', categoria: 'Parcheggio / Pedaggio', metodo: 'Contanti', importo: 3.5 },
  { id: 'sp06', data: '2027-12-24', tipo: 'USCITA', categoria: 'Multa', metodo: 'Bonifico', importo: 42 },
  { id: 'sp07', data: '2027-12-23', tipo: 'USCITA', categoria: 'Ristoro - Pranzo in piazza', metodo: 'Contanti', importo: 9 },
  // Da qui in giu' NON devono partire.
  { id: 'sp08', data: '2027-12-22', tipo: 'USCITA', categoria: 'Assicurazione - RCA annuale', metodo: 'Bonifico', importo: 1200 },
  { id: 'sp09', data: '2027-12-21', tipo: 'USCITA', categoria: 'Radio taxi - quota mensile', metodo: 'Bonifico', importo: 325 },
  { id: 'sp10', data: '2027-12-20', tipo: 'USCITA', categoria: 'Bollo / Tasse auto', metodo: 'Bonifico', importo: 180 },
  { id: 'sp11', data: '2027-12-19', tipo: 'USCITA', categoria: 'Commercialista - dichiarazione', metodo: 'Bonifico', importo: 500 },
  { id: 'sp12', data: '2027-12-18', tipo: 'USCITA', categoria: 'Costi fissi - Radio taxi (31 gg x 10,50 €)', metodo: 'Bonifico', importo: 325.5 },
  { id: 'sp13', data: '2027-12-17', tipo: 'USCITA', categoria: 'Altro - non so dove metterla', metodo: 'Contanti', importo: 20 },
  // Una manutenzione in garanzia: si registra a 0 € solo per far ripartire il
  // conto alla rovescia del Parco Auto, e nel foglio delle spese non ha
  // niente da dire.
  { id: 'sp14', data: '2027-12-16', tipo: 'USCITA', categoria: 'Manutenzione - tagliando in garanzia', metodo: 'Contanti', importo: 0 },
  // Data con la forma giusta ma impossibile, e anno diverso.
  { id: 'sp15', data: '2027-13-45', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 10 },
  { id: 'sp16', data: '2026-12-10', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 10 }
];
// Un incasso con la data dentro l'anno del foglio: le ENTRATE non sono spese e
// nel foglio delle spese non ci vanno nemmeno per sbaglio. Sta FUORI da
// SPESE_VERE e si aggiunge solo dov'e' il filtro a essere in prova, perche' in
// archivio un'ENTRATA e' anche una CORSA mandabile: tenendolo nel mucchio
// avrebbe falsato tutti i conti delle corse delle sezioni dopo.
const UN_INCASSO = { id: 'sp17', data: '2027-12-15', tipo: 'ENTRATA', categoria: 'Corsa #99', metodo: 'Contanti', importo: 30 };
// LA DATA IMPOSSIBILE PARTE, ED E' VOLUTO. «2027-13-45» ha la forma giusta ma
// il 45 tredicesimo non esiste: l'app non la puo' scrivere, ci si arriva solo
// da un backup rattoppato. Scartarla farebbe sparire una riga dal foglio che
// serve da rete di sicurezza, IN SILENZIO; cosi' invece la riga parte, non si
// incolonna in nessun mese e il foglio CONTROLLO lo fa notare. E' la stessa
// scelta gia' dichiarata per le corse nella v206, e qui si misura che le spese
// la seguano invece di inventarsi una regola loro.
const SPESE_CHE_PARTONO = ['sp01', 'sp02', 'sp03', 'sp04', 'sp05', 'sp06', 'sp07', 'sp15'];

// TUTTE LE VOCI DEL MENU DEI TURNI, PIU' QUELLO CHE NEL MENU NON C'E'.
// Le etichette sono quelle vere di SHIFT_PRESETS: in archivio un turno
// conserva l'ETICHETTA, non la chiave, e «Rinforzo (13:00 - 1:00)» e «L'una
// (13:00 - 1:00)» hanno gli stessi orari - dagli orari non si distinguono.
const TURNI_TUTTI = [
  { id: 'tu01', data: '2027-12-01', turno: 'Le sei e trenta (6:30 - 18:30)', lavorato: true },
  { id: 'tu02', data: '2027-12-02', turno: 'Le otto (8:00 - 20:00)', lavorato: true },
  { id: 'tu03', data: '2027-12-03', turno: "L'una (13:00 - 1:00)", lavorato: true },
  { id: 'tu04', data: '2027-12-04', turno: 'La notte (19:00 - 7:00)', lavorato: true },
  { id: 'tu05', data: '2027-12-05', turno: 'Lo spezzato (7:30-13:00 / 15:00-21:30)', lavorato: true },
  { id: 'tu06', data: '2027-12-06', turno: 'Rinforzo (13:00 - 1:00)', lavorato: true },
  { id: 'tu07', data: '2027-12-07', turno: 'Festivo', lavorato: false },
  { id: 'tu08', data: '2027-12-08', turno: 'Recupero festivo', lavorato: false },
  { id: 'tu09', data: '2027-12-09', turno: 'Malattia', lavorato: false },
  { id: 'tu10', data: '2027-12-10', turno: 'Sciopero', lavorato: false },
  { id: 'tu11', data: '2027-12-11', turno: 'Personalizzato', lavorato: true },
  // Etichette che il menu non conosce: da un backup rattoppato o da una
  // versione piu' nuova.
  { id: 'tu12', data: '2027-12-12', turno: 'Mezza giornata', lavorato: true },
  { id: 'tu13', data: '2027-12-13', turno: 'Giornata strana', lavorato: false },
  // Le due chiavi che pescano dal prototipo: senza Object.keys,
  // SHIFT_PRESETS['__proto__'] torna qualcosa di vero e di la' arriverebbe
  // «undefined» scritto in una cella.
  { id: 'tu14', data: '2027-12-14', turno: '__proto__', lavorato: true },
  { id: 'tu15', data: '2027-12-15', turno: 'constructor', lavorato: false },
  // Data storta: fuori come per le corse.
  { id: 'tu16', data: 'domani', turno: 'Festivo', lavorato: false },
  { id: 'tu17', data: '2026-12-10', turno: 'Festivo', lavorato: false }
];
const TURNI_CHE_PARTONO = ['tu01', 'tu02', 'tu03', 'tu04', 'tu05', 'tu06', 'tu07',
                           'tu08', 'tu09', 'tu10', 'tu11', 'tu12', 'tu14'];

// Le undici colonne di SPESE PER MESE, lette dal file vero del titolare.
// Una categoria che non e' ESATTAMENTE una di queste non fa arrivare il
// totale da nessuna parte.
const COLONNE_FOGLIO = ['Carb P', 'Carb C', 'Ristoro', 'Manutenzione', 'Spese gestione',
                        'Tasse', 'IRPEF', 'Radio taxi', 'Assicurazione auto',
                        'Assicurazione infortuni', 'Finanziamento'];

const testoPartito = async (p) => {
  const url = String(await urlPreso(p));
  const pezzo = url.split('&text=')[1] || '';
  try { return decodeURIComponent(pezzo); }
  catch (err) { c('l\'indirizzo si lascia decodificare', false, String(err)); return ''; }
};

// ============================================================
// 19. LE SPESE DEL TURNO VERSO «DETTAGLIO SPESE»
//     La mappa si legge con categoriaBase, non con un confronto diretto: le
//     spese vere in archivio si chiamano «Carburante - Q8 corso Francia», e un
//     r.categoria === 'Carburante' le lascerebbe fuori tutte in silenzio.
//     E ogni valore che esce nella colonna «Categoria» dev'essere esattamente
//     una delle undici colonne del foglio: «Spese Gestione» con la G grande
//     non somma da nessuna parte.
// ============================================================
console.log('\n--- 19. le spese del turno ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: SPESE_VERE.concat([UN_INCASSO]), speseOn: true, turniOn: false });

  // 19a. LA MAPPA SULLE CATEGORIE VERE.
  const MAPPA = [
    ['Carburante - Q8 corso Francia', 'Contanti', 'Carb C'],
    ['Carburante - Q8 corso Francia', 'POS', 'Carb P'],
    ['Carburante / Diesel (233362 Km)', 'Contanti', 'Carb C'],
    ['Carburante / Diesel (233362 Km)', 'Carta di credito', 'Carb P'],
    ['Carburante / Diesel (233362 Km)', 'Satispay', 'Carb P'],
    ['Carburante / Diesel (233362 Km)', 'Conto', 'Carb P'],
    ['Carburante / Diesel (233362 Km)', 'Bonifico', 'Carb P'],
    // IL PIENO SENZA METODO SCRITTO STA NEI CONTANTI, come dappertutto
    // nell'app. Prima qui c'era famigliaMetodo(...) === 'Contanti': su una
    // stringa vuota famigliaMetodo cade nel ripiego e torna «App», quindi lo
    // stesso pieno da 45 € stava fra i contanti nel registro spese (che scrive
    // proprio «contanti o senza metodo») e in «Carb P» nel foglio - il foglio
    // diceva una cosa che l'app negava, su una cifra che si legge per fare i
    // conti dell'anno. Senza questi due casi il difetto appena chiuso non
    // avrebbe niente che lo tenga chiuso.
    ['Carburante - Q8 corso Francia', '', 'Carb C'],
    ['Carburante / Diesel (233362 Km)', '   ', 'Carb C'],
    ['Manutenzione - Tagliando olio e filtri', 'POS', 'Manutenzione'],
    ['Lavaggio', 'Contanti', 'Manutenzione'],
    ['Lavaggio - Lavaggio completo', 'Contanti', 'Manutenzione'],
    ['Parcheggio / Pedaggio', 'Contanti', 'Spese gestione'],
    ['Multa', 'Bonifico', 'Spese gestione'],
    ['Ristoro - Pranzo in piazza', 'Contanti', 'Ristoro']
  ];
  for (const [categoria, metodo, atteso] of MAPPA) {
    const col = await p.evaluate((d) => colonnaSpesaNumbers({ id: 'x', data: '2027-12-29', tipo: 'USCITA', categoria: d.categoria, metodo: d.metodo, importo: 10 }), { categoria, metodo });
    c(`«${categoria}» pagata ${metodo.trim() ? metodo : 'SENZA METODO SCRITTO'} → «${atteso}»`, col === atteso, { col, atteso });
  }
  // Il metodo che non c'e' PROPRIO - la proprieta' mancante, un null, un
  // numero arrivato da un backup rattoppato - e non soltanto vuoto. Anche li'
  // il pieno sta nei contanti, e colonnaSpesaNumbers non deve lanciare: di qui
  // passa anche attesaNumbers(), e un'eccezione dentro quella e' la schermata
  // Giornate bianca in mezzo al turno.
  // Un metodo che NON E' UNA STRINGA ma nemmeno vuoto (un 5 arrivato da un
  //  backup rattoppato) resta tracciato come dappertutto nell'app: quello che
  //  si pretende qui non e' una colonna scelta a mano, e' che il foglio dica
  //  la STESSA cosa di metodoTracciato e che non lanci mai.
  for (const [come, dati, atteso] of [
    ['senza la proprietà «metodo»', { categoria: 'Carburante - Q8 corso Francia' }, 'Carb C'],
    ['con metodo null', { categoria: 'Carburante - Q8 corso Francia', metodo: null }, 'Carb C'],
    ['con metodo false', { categoria: 'Carburante - Q8 corso Francia', metodo: false }, 'Carb C'],
    ['con metodo 5', { categoria: 'Carburante / Diesel (233362 Km)', metodo: 5 }, 'Carb P']
  ]) {
    const col = await p.evaluate((x) => {
      try {
        const r = Object.assign({ id: 'x', data: '2027-12-29', tipo: 'USCITA', importo: 10 }, x);
        return { colonna: colonnaSpesaNumbers(r), tracciato: metodoTracciato(r.metodo) };
      } catch (e) { return { colonna: 'ECCEZIONE: ' + e.message, tracciato: null }; }
    }, dati);
    c(`un pieno ${come} va in «${atteso}»`, col.colonna === atteso, col);
    c(`e un pieno ${come} dice quello che dice metodoTracciato`,
      col.colonna === (col.tracciato ? 'Carb P' : 'Carb C'), col);
  }
  // LO STESSO PIENO, LA STESSA REGOLA: a decidere e' metodoTracciato, la
  // regola fiscale dell'app scritta in un posto solo, non un confronto
  // riscritto dentro il foglio. Questi tre controlli dicono PERCHE' le due
  // righe qui sopra valgono «Carb C» e non «Carb P».
  const senzaMetodo = await p.evaluate(() => ({
    tracciato: metodoTracciato(''),
    famiglia: famigliaMetodo(''),
    colonna: colonnaSpesaNumbers({ id: 'x', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8 corso Francia', metodo: '', importo: 45 })
  }));
  console.log('  senza metodo: ' + JSON.stringify(senzaMetodo));
  c('metodoTracciato(\'\') e\' falso apposta: di una spesa senza metodo non si sa come e\' stata pagata',
    senzaMetodo.tracciato === false, senzaMetodo);
  c('mentre famigliaMetodo(\'\') ripiega su «App»: e\' la trappola che mandava il pieno in «Carb P»',
    senzaMetodo.famiglia === 'App', senzaMetodo);
  c('e il foglio segue metodoTracciato, non famigliaMetodo: «Carb C»',
    senzaMetodo.colonna === 'Carb C', senzaMetodo);

  // 19b. CHI NON PARTE. La mappa e' anche l'elenco di chi parte: quello che
  //      non c'e' dentro torna '', e quel '' e' il modo con cui tutto il resto
  //      sa che quella spesa non ha una riga.
  const FUORI = ['Assicurazione - RCA annuale', 'Radio taxi - quota mensile',
                 'Bollo / Tasse auto', 'Commercialista - dichiarazione',
                 'Costi fissi - Radio taxi (31 gg x 10,50 €)',
                 'Costi fissi - Finanziamento licenza (rata mensile)',
                 'Altro - non so dove metterla', '', 'Qualcosa di nuovo'];
  for (const categoria of FUORI) {
    const col = await p.evaluate((x) => colonnaSpesaNumbers({ id: 'x', data: '2027-12-29', tipo: 'USCITA', categoria: x, metodo: 'Contanti', importo: 10 }), categoria);
    c(`«${categoria || '(vuota)'}» non ha una colonna nel foglio: resta fuori`, col === '', col);
  }

  // 19c. CHI ENTRA, SULL'ARCHIVIO VERO.
  const mandabili = await p.evaluate(() => speseMandabili().map(r => String(r.id)));
  console.log('  mandabili: ' + JSON.stringify(mandabili));
  c('partono esattamente le otto righe di spesa del turno (sette buone piu\' la data impossibile)',
    JSON.stringify(mandabili.slice().sort()) === JSON.stringify(SPESE_CHE_PARTONO.slice().sort()), mandabili);
  for (const fuori of ['sp08', 'sp09', 'sp10', 'sp11', 'sp12', 'sp13']) {
    c(`la spesa fissa «${fuori}» non parte: nel file sta in COSTI FISSI, a stima`, !mandabili.includes(fuori));
  }
  c('la manutenzione in garanzia da 0 € non parte', !mandabili.includes('sp14'));
  // DICHIARATO E NON CORRETTO, come per le corse nella v206: la data con la
  // forma giusta ma impossibile PARTE. Scartarla sarebbe una riga che sparisce
  // dal foglio di sicurezza senza che nessuno lo sappia.
  c('la data impossibile «2027-13-45» parte lo stesso, come le corse', mandabili.includes('sp15'));
  c('la spesa del 2026 non parte: il foglio e\' quello del 2027', !mandabili.includes('sp16'));
  c('e un incasso non finisce nel foglio delle spese', !mandabili.includes('sp17'));

  // 19d. LE SEI COLONNE, UNA PER UNA.
  const righe = await p.evaluate(() => speseMandabili().map(r => ({ id: String(r.id), riga: rigaSpesaNumbers(r) })));
  righe.forEach(x => console.log('  ' + x.id + ': ' + JSON.stringify(x.riga)));
  const ATTESE = {
    sp01: '29/12/2027;Q8 corso Francia;45,00;Carb C;Sì;',
    sp02: '28/12/2027;Carburante / Diesel;62,40;Carb P;;',
    sp03: '27/12/2027;Officina Bianchi;180,00;Manutenzione;Sì;',
    // LE TRE CATEGORIE CHE CAMBIANO NOME PER STRADA tengono il «Dettaglio»:
    // nel foglio la colonna dice «Manutenzione» o «Spese gestione», quindi li'
    // non c'e' nessuna intestazione da non ripetere. Confrontando con
    // categoriaBase un pedaggio da 3,50 € e una multa da 42 € arrivavano
    // IDENTICI - «;;3,50;Spese gestione;;» e «;;42,00;Spese gestione;;» - cioe'
    // si buttava via l'unica cella che distingue un pedaggio da una multa.
    sp04: '26/12/2027;Lavaggio;12,00;Manutenzione;;',
    sp05: '25/12/2027;Parcheggio / Pedaggio;3,50;Spese gestione;;',
    sp06: '24/12/2027;Multa;42,00;Spese gestione;;',
    sp07: '23/12/2027;Pranzo in piazza;9,00;Ristoro;;',
    // La data impossibile esce com'e': nessun mese del foglio la raccoglie, e
    // il foglio CONTROLLO fa notare che una riga non torna. Meglio una riga
    // che non si incolonna di una riga che sparisce.
    sp15: '45/13/2027;Lavaggio;10,00;Manutenzione;;'
  };
  for (const x of righe) {
    c(`la riga di ${x.id} e' quella del foglio`, x.riga === ATTESE[x.id], { avuta: x.riga, attesa: ATTESE[x.id] });
    c(`la riga di ${x.id} ha sei campi, cinque «;»`, x.riga.split(';').length === 6, x.riga);
  }
  // LA COLONNA «Categoria» NON PUO' CONTENERE NIENT'ALTRO CHE LE UNDICI DEL
  // FOGLIO. E' il controllo che prende la dodicesima categoria inventata -
  // «Lavaggio» mandato come «Lavaggio», «Spese Gestione» con la G grande -
  // cioe' il totale che non arriva da nessuna parte.
  const colonne = righe.map(x => x.riga.split(';')[3]);
  c('ogni valore della colonna Categoria e\' ESATTAMENTE una delle undici del foglio',
    colonne.every(x => COLONNE_FOGLIO.includes(x)),
    { trovate: [...new Set(colonne)], ammesse: COLONNE_FOGLIO });
  c('la data e\' gg/mm/aaaa come la colonna del foglio',
    righe.every(x => /^\d{2}\/\d{2}\/2027$/.test(x.riga.split(';')[0])), righe.map(x => x.riga.split(';')[0]));
  c('il costo ha due decimali e la virgola, mai il punto',
    righe.every(x => /^\d+,\d{2}$/.test(x.riga.split(';')[2])), righe.map(x => x.riga.split(';')[2]));
  c('la colonna Fattura e\' «Sì» o vuota, mai altro',
    righe.every(x => ['Sì', ''].includes(x.riga.split(';')[4])), righe.map(x => x.riga.split(';')[4]));
  c('e la colonna Esercente resta sempre vuota: l\'app non ha quel campo',
    righe.every(x => x.riga.split(';')[5] === ''), righe.map(x => x.riga.split(';')[5]));
  c('la fattura c\'e\' dove la spunta c\'e\' (sp01 e sp03) e non dove non c\'e\'',
    righe.filter(x => x.riga.split(';')[4] === 'Sì').map(x => x.id).join(',') === 'sp01,sp03',
    righe.filter(x => x.riga.split(';')[4] === 'Sì').map(x => x.id));

  // 19e. LA COLONNA «DETTAGLIO»: PRIMA LA NOTA, POI LA DESCRIZIONE.
  const DETTAGLI = [
    [{ categoria: 'Carburante - Q8 corso Francia', nota: 'pieno prima del turno' }, 'pieno prima del turno'],
    [{ categoria: 'Carburante - Q8 corso Francia' }, 'Q8 corso Francia'],
    [{ categoria: 'Carburante - Q8 corso Francia', nota: '   ' }, 'Q8 corso Francia'],
    // La nota passa dalla stessa pulizia delle corse: il «;» diventa spazio
    // (se no spezza le colonne) e un «=» in testa non arriva come formula.
    [{ categoria: 'Lavaggio', nota: 'con;punto e virgola' }, 'con punto e virgola'],
    [{ categoria: 'Lavaggio', nota: '=SOMMA(A1:A9)' }, 'SOMMA(A1:A9)'],
    [{ categoria: 'Lavaggio', nota: ' =SOMMA(A1:A9)' }, 'SOMMA(A1:A9)'],
    [{ categoria: 'Lavaggio', nota: 'prima\u000bseconda' }, 'prima seconda'],
    // LA CELLA SI SVUOTA SOLO QUANDO RIPETEREBBE DAVVERO L'INTESTAZIONE, e
    // l'intestazione e' la COLONNA DEL FOGLIO, non la categoria dell'app. Il
    // confronto era con categoriaBase, e li' tre categorie cambiano nome per
    // strada - Lavaggio → Manutenzione, Parcheggio / Pedaggio e Multa → Spese
    // gestione - quindi la cella si svuotava dove non ripeteva niente: nel
    // foglio restavano un pedaggio e una multa indistinguibili.
    [{ categoria: 'Lavaggio' }, 'Lavaggio'],
    [{ categoria: 'Multa' }, 'Multa'],
    [{ categoria: 'Parcheggio / Pedaggio' }, 'Parcheggio / Pedaggio'],
    // IL QUARTO CASO, che la revisione non aveva nominato: «Carburante»
    // scritto nudo e' la spesa lampo, quella battuta di corsa senza
    // descrizione. Anche lei cambia nome per strada - la colonna e' «Carb C»
    // o «Carb P» - quindi adesso il Dettaglio dice «Carburante», ed e' voluto:
    // nel foglio quella cella e' l'unica che distingue il pieno battuto di
    // fretta da una riga qualunque della colonna.
    [{ categoria: 'Carburante' }, 'Carburante'],
    [{ categoria: 'Carburante', metodo: 'POS' }, 'Carburante'],
    // Mentre dove la categoria dell'app e la colonna del foglio si chiamano
    // davvero uguali la cella resta vuota, che e' la meta' buona della regola:
    // senza questi due il controllo direbbe soltanto «non svuotare mai».
    [{ categoria: 'Manutenzione' }, ''],
    [{ categoria: 'Ristoro' }, ''],
    [{ categoria: 'Manutenzione - Gomme nuove' }, 'Gomme nuove']
  ];
  for (const [dati, atteso] of DETTAGLI) {
    const d = await p.evaluate((x) => dettaglioSpesaNumbers(Object.assign({ id: 'x', data: '2027-12-29', tipo: 'USCITA', metodo: 'Contanti', importo: 10 }, x)), dati);
    c(`dettaglio di ${JSON.stringify(dati)} → ${JSON.stringify(atteso)}`, d === atteso, d);
  }

  // 19f. L'ORDINE: per data, come le corse, e la lista dell'archivio non si tocca.
  const ordine = await p.evaluate(() => speseDaMandare().map(r => String(r.id)));
  console.log('  da mandare: ' + JSON.stringify(ordine));
  c('le spese escono in ordine di data, dalla piu' + ' vecchia (la data impossibile in fondo)',
    JSON.stringify(ordine) === JSON.stringify(['sp07', 'sp06', 'sp05', 'sp04', 'sp03', 'sp02', 'sp01', 'sp15']), ordine);
  // Un metodo che non e' una stringa: da qui passa anche attesaNumbers(), che
  // non deve lanciare mai - un'eccezione li' dentro e' la schermata Giornate
  // bianca in mezzo al turno.
  const quantiPrima = erroriJS.length;
  const storta = await p.evaluate(() => {
    try { return rigaSpesaNumbers({ id: 'x', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8', metodo: 5, importo: 10 }); }
    catch (e) { return 'ECCEZIONE: ' + e.message; }
  });
  c('un metodo che non e\' una stringa non fa lanciare rigaSpesaNumbers',
    !/^ECCEZIONE/.test(storta) && storta.split(';').length === 6, storta);
  c('e non ha lasciato errori in pagina', erroriJS.length === quantiPrima, erroriJS.slice(quantiPrima));
  await ctx.close();
}

// ============================================================
// 20. I TURNI VERSO «TURNI APP»
//     Tre colonne sole, perche' il comando rapido sa solo accodare righe in
//     fondo a una tabella. La mappa e' indicizzata sulla CHIAVE del modello e
//     non sull'etichetta ne' sugli orari: «Rinforzo (13:00 - 1:00)» e «L'una
//     (13:00 - 1:00)» hanno gli stessi orari, e una mappa che guardasse quelli
//     farebbe diventare «Lavoro» una giornata di rinforzo - cioe' nel foglio
//     il titolare perderebbe le giornate pagate di piu'.
// ============================================================
console.log('\n--- 20. i turni ---');
{
  const { p, ctx } = await apri({});
  await semina(p, { corse: [], turni: TURNI_TUTTI, speseOn: false, turniOn: true });

  const mandabili = await p.evaluate(() => turniMandabili().map(t => String(t.id)));
  console.log('  mandabili: ' + JSON.stringify(mandabili));
  c('partono esattamente i tredici turni del 2027 con un\'etichetta utilizzabile',
    JSON.stringify(mandabili.slice().sort()) === JSON.stringify(TURNI_CHE_PARTONO.slice().sort()), mandabili);
  c('una giornata NON lavorata con un\'etichetta che il menu non conosce resta fuori: non sapremmo cosa scrivere in «Tipo giorno»',
    !mandabili.includes('tu13'), mandabili);
  c('e nemmeno «constructor», che non e\' un turno', !mandabili.includes('tu15'), mandabili);
  c('la data storta resta fuori', !mandabili.includes('tu16'), mandabili);
  c('e il turno del 2026 pure: il foglio e\' quello del 2027', !mandabili.includes('tu17'), mandabili);

  const righe = await p.evaluate(() => turniMandabili().map(t => ({ id: String(t.id), riga: rigaTurnoNumbers(t) })));
  righe.forEach(x => console.log('  ' + x.id + ': ' + JSON.stringify(x.riga)));
  // Gli orari sono COPIATI DAL MENU DEL FILE, carattere per carattere: lo
  // spezzato non ha spazi attorno al primo trattino e ha le ore abbreviate
  // («7:30-13 / 15-21:30»), e scritto diversamente il menu non lo riconosce.
  // «Recupero Festivo» ha la F grande come nel file. «Sciopero» nel file ha
  // uno spazio in fondo: l'app lo manda PULITO, perche' il titolare lo toglie
  // dai dodici menu dei mesi.
  const ATTESI = {
    tu01: '01/12/2027;Lavoro;6:30 - 18:30',
    tu02: '02/12/2027;Lavoro;8:00 - 20:00',
    tu03: '03/12/2027;Lavoro;13:00 - 1:00',
    tu04: '04/12/2027;Lavoro;19:00 - 7:00',
    tu05: '05/12/2027;Lavoro;7:30-13 / 15-21:30',
    tu06: '06/12/2027;Rinforzo;13:00 - 1:00',
    tu07: '07/12/2027;Festivo;',
    tu08: '08/12/2027;Recupero Festivo;',
    tu09: '09/12/2027;Malattia;',
    tu10: '10/12/2027;Sciopero;',
    tu11: '11/12/2027;Lavoro;',
    tu12: '12/12/2027;Lavoro;',
    tu14: '14/12/2027;Lavoro;'
  };
  for (const x of righe) {
    c(`la riga di ${x.id} e' quella del foglio`, x.riga === ATTESI[x.id], { avuta: x.riga, attesa: ATTESI[x.id] });
    c(`la riga di ${x.id} ha tre campi, due «;»`, x.riga.split(';').length === 3, x.riga);
  }
  c('«Sciopero» parte PULITO, senza lo spazio che ha nel file',
    (ATTESI.tu10 === (righe.find(x => x.id === 'tu10') || {}).riga) && !/Sciopero ;/.test(String((righe.find(x => x.id === 'tu10') || {}).riga)),
    (righe.find(x => x.id === 'tu10') || {}).riga);
  c('un\'etichetta «__proto__» non fa uscire «undefined» da nessuna parte',
    righe.every(x => !/undefined/.test(x.riga)), righe.map(x => x.riga));
  c('«Tipo giorno» non e\' mai vuoto: di la\' quella colonna decide tutto',
    righe.every(x => x.riga.split(';')[1] !== ''), righe.map(x => x.riga.split(';')[1]));

  // 20b. RINFORZO CONTRO L'UNA NELLO STESSO GIORNO. E' il caso che distingue
  //      la mappa sull'etichetta da una mappa sugli orari: stessa data, stessi
  //      orari, due righe con «Tipo giorno» DIVERSO.
  const coppia = [
    { id: 'r1', data: '2027-11-10', turno: "L'una (13:00 - 1:00)", lavorato: true },
    { id: 'r2', data: '2027-11-10', turno: 'Rinforzo (13:00 - 1:00)', lavorato: true }
  ];
  await semina(p, { corse: [], turni: coppia, turniOn: true });
  const due = await p.evaluate(() => turniDaMandare().map(t => rigaTurnoNumbers(t)));
  console.log('  stesso giorno, stessi orari: ' + JSON.stringify(due));
  c('due righe, non una: in TURNI APP una riga e\' un turno, non un giorno', due.length === 2, due);
  c('stessa data e stesso orario', due.every(x => x.startsWith('10/11/2027;')) && due.every(x => x.endsWith(';13:00 - 1:00')), due);
  c('ma «Tipo giorno» e\' diverso: Lavoro e Rinforzo',
    JSON.stringify(due.map(x => x.split(';')[1]).slice().sort()) === JSON.stringify(['Lavoro', 'Rinforzo']), due);

  // 20c. Due turni nello stesso giorno, ordine per data su piu' giorni.
  const sparsi = [
    { id: 'd1', data: '2027-03-05', turno: 'Le otto (8:00 - 20:00)', lavorato: true },
    { id: 'd2', data: '2027-01-02', turno: 'Festivo', lavorato: false },
    { id: 'd3', data: '2027-03-05', turno: 'La notte (19:00 - 7:00)', lavorato: true },
    { id: 'd4', data: '2027-02-09', turno: 'Malattia', lavorato: false }
  ];
  await semina(p, { corse: [], turni: sparsi, turniOn: true });
  const inOrdine = await p.evaluate(() => turniDaMandare().map(t => String(t.id)));
  console.log('  ordine: ' + JSON.stringify(inOrdine));
  c('i turni escono in ordine di data', JSON.stringify(inOrdine.slice(0, 2)) === JSON.stringify(['d2', 'd4']), inOrdine);
  c('e i due dello stesso giorno ci sono tutti e due, di fila',
    inOrdine.slice(2).slice().sort().join(',') === 'd1,d3', inOrdine);

  // 20d. LA COPERTURA DELLA MAPPA: UNA RIGA PER OGNI MODELLO DI TURNO.
  //      TURNI_NUMBERS e SHIFT_PRESETS hanno oggi le stesse undici chiavi, ma
  //      finora non lo controllava niente, e la tabella ATTESI qui sopra
  //      inchioda le undici righe A MANO: un modello aggiunto domani non la
  //      farebbe cadere. Ed e' gia' successo - il rinforzo e' arrivato dopo -
  //      quindi non e' un'ipotesi. Quel turno uscirebbe nel foglio come
  //      «Lavoro» con la casella dell'orario vuota, IN SILENZIO: nel foglio
  //      sparirebbe proprio la giornata che si distingue dalle altre, e il
  //      titolare se ne accorgerebbe mesi dopo, facendo i conti dell'anno.
  const chiavi = await p.evaluate(() => ({ presets: Object.keys(SHIFT_PRESETS), numbers: Object.keys(TURNI_NUMBERS) }));
  console.log('  SHIFT_PRESETS: ' + JSON.stringify(chiavi.presets));
  console.log('  TURNI_NUMBERS: ' + JSON.stringify(chiavi.numbers));
  const senzaRiga = chiavi.presets.filter(k => !chiavi.numbers.includes(k));
  const inPiu = chiavi.numbers.filter(k => !chiavi.presets.includes(k));
  c('ogni modello di turno del menu ha la sua riga in TURNI_NUMBERS',
    senzaRiga.length === 0, { mancano_in_TURNI_NUMBERS: senzaRiga });
  c('e TURNI_NUMBERS non nomina modelli che nel menu non esistono',
    inPiu.length === 0, { in_piu_in_TURNI_NUMBERS: inPiu });
  c('le due mappe hanno esattamente le stesse chiavi, nello stesso numero',
    chiavi.presets.length === chiavi.numbers.length
    && JSON.stringify(chiavi.presets.slice().sort()) === JSON.stringify(chiavi.numbers.slice().sort()),
    chiavi);
  c('nessuna riga della mappa lascia «Tipo giorno» vuoto: li\' una cella vuota non si incolonna in nessun mese',
    (await p.evaluate(() => Object.keys(TURNI_NUMBERS).filter(k => !TURNI_NUMBERS[k] || !TURNI_NUMBERS[k].giorno))).length === 0,
    await p.evaluate(() => Object.keys(TURNI_NUMBERS).filter(k => !TURNI_NUMBERS[k] || !TURNI_NUMBERS[k].giorno)));
  // E la copertura si guarda anche dal lato dell'uso, senza nessun elenco
  // scritto a mano: per ogni modello del menu si fabbrica un turno con la SUA
  // etichetta e si pretende che ritrovi la sua chiave e esca con le celle
  // della mappa, invece di cascare nel ripiego «Lavoro» con l'orario vuoto.
  // Questo controllo resta vero anche il giorno in cui si aggiunge un modello.
  const giro = await p.evaluate(() => Object.keys(SHIFT_PRESETS).map(k => {
    const t = { id: 'cp-' + k, data: '2027-05-04', turno: SHIFT_PRESETS[k].label,
                lavorato: SHIFT_PRESETS[k].lavorato !== false };
    const v = vociTurnoNumbers(t);
    const m = TURNI_NUMBERS[k];
    return { k, etichetta: t.turno, chiave: chiaveDelPreset(t.turno), riga: rigaTurnoNumbers(t),
             uguale: !!v && !!m && v.giorno === m.giorno && v.turno === m.turno };
  }));
  giro.forEach(x => console.log(`  ${x.k} («${x.etichetta}»): ${JSON.stringify(x.riga)}`));
  c('ogni etichetta del menu ritrova la sua chiave',
    giro.every(x => x.chiave === x.k), giro.filter(x => x.chiave !== x.k));
  c('e ogni modello esce con le due celle della SUA riga di TURNI_NUMBERS, mai per ripiego',
    giro.every(x => x.uguale), giro.filter(x => !x.uguale));
  await ctx.close();
}

// ============================================================
// 21. UN TESTO SOLO, TRE TABELLE
//     I due separatori non contengono NESSUN «;», ed e' questo che li rende
//     impossibili da confondere con un dato: ogni riga di dati ha cinque «;»
//     (corse e spese) o due (turni). Chi legge conta i «;» e sa dove si trova.
//     La trappola che conta e' l'ultima: una nota che contiene «---SPESE---»,
//     un «;», un «\u000b» e mezza coppia di surrogati non deve generare ne' un
//     separatore falso ne' una riga in piu' - se no la domanda «devono
//     esserci N righe» ne fa trovare N+1 e il titolare risponde «Non ancora»
//     a un invio riuscito, cioe' si fa un doppione per colpa nostra.
// ============================================================
console.log('\n--- 21. un testo solo, tre tabelle ---');
{
  const { p, ctx } = await apri({});
  const corse = CORSE(3);
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const testo = await testoPartito(p);
    const righe = testo.split('\n');
    console.log('  ' + righe.length + ' righe, ' + testo.length + ' caratteri');
    righe.slice(0, 6).forEach(r => console.log('    ' + JSON.stringify(r)));
    c('il testo non finisce con un a-capo', !/\n$/.test(testo), JSON.stringify(testo.slice(-20)));
    c('e non contiene nessuna riga vuota', righe.every(r => r !== ''), righe.map((r, i) => [i, r]).filter(x => x[1] === ''));
    const iSpese = righe.indexOf('---SPESE---');
    const iTurni = righe.indexOf('---TURNI---');
    c('c\'e\' un «---SPESE---», uno solo', righe.filter(r => r === '---SPESE---').length === 1, iSpese);
    c('c\'e\' un «---TURNI---», uno solo', righe.filter(r => r === '---TURNI---').length === 1, iTurni);
    c('le corse stanno prima di «---SPESE---», che sta prima di «---TURNI---»',
      iSpese === 3 && iTurni === 3 + 1 + 8, { iSpese, iTurni });
    const riga = (i) => String(righe[i] === undefined ? '' : righe[i]);
    c('nessuno dei due separatori contiene un «;»',
      iSpese >= 0 && iTurni >= 0 && !riga(iSpese).includes(';') && !riga(iTurni).includes(';'),
      [riga(iSpese), riga(iTurni)]);
    // 5 / 5 / 2 PUNTI E VIRGOLA, RIGA PER RIGA: e' il conto su cui il comando
    // rapido decide in quale tabella sta scrivendo.
    const blocco = (da, a) => righe.slice(da, a);
    const puntiVirgola = (r) => (r.match(/;/g) || []).length;
    c('ogni riga di CORSE APP ha 5 punti e virgola',
      blocco(0, iSpese).every(r => puntiVirgola(r) === 5), blocco(0, iSpese).map(puntiVirgola));
    c('ogni riga di DETTAGLIO SPESE ha 5 punti e virgola',
      blocco(iSpese + 1, iTurni).every(r => puntiVirgola(r) === 5), blocco(iSpese + 1, iTurni).map(puntiVirgola));
    c('ogni riga di TURNI APP ha 2 punti e virgola',
      blocco(iTurni + 1, righe.length).every(r => puntiVirgola(r) === 2), blocco(iTurni + 1, righe.length).map(puntiVirgola));
    c('le righe sono 3 corse + 8 spese + 13 turni + 2 separatori = 26', righe.length === 26, righe.length);
    // L'indirizzo decodificato dev'essere IDENTICO al testo: senza
    // encodeURIComponent su tutto, un «#» lo taglia al primo frammento e nel
    // foglio arriva mezza riga.
    const atteso = await p.evaluate(() => testoNumbersCompleto(corseDaMandare(), speseDaMandare(), turniDaMandare()));
    c('l\'indirizzo decodificato e\' identico al testo che l\'app dice di mandare', testo === atteso,
      { testo: testo.length, atteso: atteso.length });
    const parteTesto = String(await urlPreso(p)).split('&text=')[1] || '';
    c('e dopo «&text=» non c\'e\' nessun «#», «&» o «=» non codificato', !/[#&=]/.test(parteTesto), parteTesto.slice(0, 120));
  }

  // 21b. LA TRAPPOLA. Una nota che prova a fabbricarsi un separatore.
  const cattiva = [{ id: 'z1', data: '2027-12-29', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 10,
                     nota: 'prima ---SPESE--- dentro;e\u000bdopo \ud800 mezzo' }];
  await semina(p, { corse: cattiva, turni: [], speseOn: true, turniOn: true });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const testo = await testoPartito(p);
    const righe = testo.split('\n');
    console.log('  trappola: ' + JSON.stringify(testo));
    c('la nota avvelenata non fabbrica un separatore in piu\'',
      righe.filter(r => r === '---SPESE---').length === 1
      && righe.filter(r => r === '---TURNI---').length === 1, righe);
    c('e non fabbrica una riga in piu\': una spesa resta UNA riga',
      righe.length === 3 && righe[0] === '---SPESE---' && righe[2] === '---TURNI---', righe);
    const quella = String(righe[1] === undefined ? '' : righe[1]);
    c('la riga della spesa ha ancora cinque «;»', (quella.match(/;/g) || []).length === 5, quella);
    c('il «\\u000b» e\' diventato uno spazio, non un a-capo', !/[\u000b\u000c\u0085\u2028\u2029]/.test(testo), JSON.stringify(testo));
    c('e il «---SPESE---» dentro la nota e\' rimasto dentro la riga',
      quella.includes('---SPESE---'), quella);
    c('nessun surrogato spaiato e\' sopravvissuto: encodeURIComponent non ha lanciato',
      (await urlPreso(p)) !== null, await urlPreso(p));
  }
  await ctx.close();
}

// ============================================================
// 22. I DUE INTERRUTTORI
//     E' IL CONTROLLO PIU' IMPORTANTE DELLA v208. Finche' il comando rapido
//     sull'iPhone non sa leggere i blocchi nuovi, accendere vuol dire far
//     finire spese e turni in fondo a CORSE APP in mezzo agli incassi, e le
//     righe in piu' si cancellano a mano una per una - al primo invio possono
//     essere centinaia. Quindi: spenti di nascita, e SPENTI IL TESTO DEV'ESSERE
//     IDENTICO CARATTERE PER CARATTERE A QUELLO DELLA v207. Il confronto si fa
//     con la stringa attesa scritta qui dentro, e con le spese e i turni
//     PRESENTI IN ARCHIVIO: su un archivio di sole corse il controllo sarebbe
//     vuoto e passerebbe anche se gli interruttori non esistessero.
// ============================================================
console.log('\n--- 22. i due interruttori ---');
{
  const { p, ctx } = await apri({});
  const corse = CORSE(2);
  // 22a. SPENTI ALLA PRIMA APERTURA, senza che nessuno li abbia mai toccati.
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI });
  c('appena aggiornata l\'app, le spese NON partono', (await p.evaluate(() => speseNumbersAccese())) === false);
  c('e nemmeno i turni', (await p.evaluate(() => turniNumbersAccesi())) === false);
  c('sul disco le due chiavi non esistono proprio',
    (await disco(p, 'taxi_numbers_spese_on')) === null && (await disco(p, 'taxi_numbers_turni_on')) === null);

  // 22b. IL TESTO DELLA v207, CARATTERE PER CARATTERE.
  // Le due corse di CORSE(2) sono del 29 dicembre 2027, 18,50 € in contanti e
  // 19,50 € col POS: questa e' esattamente la stringa che mandava la v207.
  const V207 = '29/12/2027;12;29;C;18,50;Corsa #1\n29/12/2027;12;29;P;19,50;Corsa #2';
  const quante = await p.evaluate(() => ({ spese: speseMandabili().length, turni: turniMandabili().length }));
  console.log('  in archivio: ' + JSON.stringify(quante));
  c('nell\'archivio ci sono davvero spese e turni da mandare, se no il confronto sarebbe vuoto',
    quante.spese === 8 && quante.turni === 13, quante);
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const testo = await testoPartito(p);
    console.log('  spento: ' + JSON.stringify(testo));
    c('a interruttori spenti il testo e\' IDENTICO a quello della v207, carattere per carattere',
      testo === V207, { avuto: testo, atteso: V207 });
    c('nessun separatore', !/---SPESE---|---TURNI---/.test(testo), testo);
    c('e nell\'attesa non risulta partita nessuna spesa ne\' nessun turno',
      JSON.stringify(await p.evaluate(() => { const a = attesaNumbers(); return [a.mandate, a.mandateSpese, a.mandatiTurni, a.totaleRighe]; })) === '[2,0,0,2]',
      await p.evaluate(() => { const a = attesaNumbers(); return [a.mandate, a.mandateSpese, a.mandatiTurni]; }));
    // IL VECCHIO NOME NON DEVE ESISTERE PIU'. attesaNumbers() esponeva
    // «mandateTurni» e contoNumbers() «mandatiTurni»: due nomi a un carattere
    // di distanza letti dallo stesso disegno a venti righe di distanza, e chi
    // sbaglia prende undefined - che e' falso, non da' errore e fa sparire in
    // silenzio il blocco dei turni dalla domanda. Adesso e' «mandatiTurni»
    // dappertutto, e questo controllo e' quello che inchioda la trappola: se
    // qualcuno rimettesse il vecchio nome accanto al nuovo «per compatibilita'»
    // la confusione tornerebbe identica.
    c('l\'attesa NON espone piu\' il vecchio nome «mandateTurni»',
      (await p.evaluate(() => { const a = attesaNumbers(); return ['mandateTurni' in a, 'mandatiTurni' in a, JSON.stringify(a).includes('mandateTurni')]; })).join(',') === 'false,true,false',
      await p.evaluate(() => Object.keys(attesaNumbers())));
    // E la domanda dice ancora quello che diceva: un foglio solo, «nel foglio».
    const dom = String(await domandaATesto(p));
    c('la domanda nomina solo CORSE APP', /CORSE APP · 2 righe nuove/.test(dom) && !/DETTAGLIO SPESE|TURNI APP/.test(dom), dom);
    c('e il tasto del «Sì» e\' al singolare, «nel foglio»',
      (await p.getByRole('button', { name: /Sì, le vedo nel foglio/ }).count()) === 1
      && (await p.getByRole('button', { name: /Sì, le vedo nei fogli/ }).count()) === 0);
    await premi(p, 'Non ancora', 'Non ancora');
  }

  // 22c. ACCESI UNO PER VOLTA.
  for (const caso of [
    { nome: 'solo le spese', speseOn: true, turniOn: false, sep: ['---SPESE---'], no: ['---TURNI---'] },
    { nome: 'solo i turni', speseOn: false, turniOn: true, sep: ['---TURNI---'], no: ['---SPESE---'] },
    { nome: 'tutti e due', speseOn: true, turniOn: true, sep: ['---SPESE---', '---TURNI---'], no: [] }
  ]) {
    await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: caso.speseOn, turniOn: caso.turniOn });
    await vaiA(p, 'giornata');
    if (await premi(p, /Manda a Numbers/, `Manda a Numbers (${caso.nome})`)) {
      const testo = await testoPartito(p);
      const righe = testo.split('\n');
      console.log(`  ${caso.nome}: ${righe.length} righe`);
      c(`${caso.nome}: il testo comincia con le due corse della v207`,
        testo.startsWith(V207), testo.slice(0, 80));
      caso.sep.forEach(s => c(`${caso.nome}: c'e' «${s}»`, righe.includes(s), righe));
      caso.no.forEach(s => c(`${caso.nome}: e NON c'e' «${s}»`, !righe.includes(s), righe));
      c(`${caso.nome}: le righe sono quelle attese`,
        righe.length === 2 + (caso.speseOn ? 9 : 0) + (caso.turniOn ? 14 : 0), righe.length);
      await premi(p, 'Non ancora', 'Non ancora');
    }
  }

  // 22d. UN VALORE STORTO SUL DISCO VALE SPENTO. L'errore caro e' da una parte
  //      sola: accendere per sbaglio sporca il foglio, quindi nel dubbio spento.
  for (const storto of ['"true"', '1', '{}', '"si"', '[true]', 'null', '0', 'non-json']) {
    await semina(p, { corse, speseOn: storto, turniOn: storto });
    const stato = await p.evaluate(() => [speseNumbersAccese(), turniNumbersAccesi()]);
    c(`il valore ${storto} sul disco vale SPENTO`, JSON.stringify(stato) === '[false,false]', stato);
  }
  // Mentre il true vero accende.
  await semina(p, { corse, speseOn: true, turniOn: true });
  c('solo un true vero accende', JSON.stringify(await p.evaluate(() => [speseNumbersAccese(), turniNumbersAccesi()])) === '[true,true]');

  // 22e. SOPRAVVIVONO AL RICARICAMENTO, e non entrano nel backup.
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  c('riaperta l\'app, gli interruttori sono ancora accesi',
    JSON.stringify(await p.evaluate(() => [speseNumbersAccese(), turniNumbersAccesi()])) === '[true,true]');
  await ctx.close();
}
{
  // 22f. GLI INTERRUTTORI DAI TASTI VERI, in Gestione.
  const { p, ctx } = await apri({});
  await semina(p, { corse: CORSE(2).concat(SPESE_VERE), turni: TURNI_TUTTI });
  await vaiA(p, 'cloud');
  const spunte = await p.evaluate(() => ['numbers-spese', 'numbers-turni'].map(id => {
    const i = document.getElementById(id);
    if (!i) return null;
    const l = i.closest('label');
    const r = l.getBoundingClientRect();
    return { id, spuntato: i.checked, alto: Math.round(r.height), largo: Math.round(r.width) };
  }));
  console.log('  spunte: ' + JSON.stringify(spunte));
  c('i due interruttori ci sono', spunte.every(x => !!x), spunte);
  c('e nascono SPENTI', spunte.every(x => x && x.spuntato === false), spunte);
  // Il bersaglio del tocco e' l'etichetta intera, non il quadratino da 20 px.
  spunte.forEach(x => c(`il bersaglio di «${x && x.id}» e' alto almeno 44 px`, !!x && x.alto >= 44, x));
  // Da spento la riga sotto dice quante ne partiranno al primo invio.
  const sezione = await p.evaluate(() => document.getElementById('numbers-sezione').innerText);
  c('da spento si legge quante spese partiranno al primo invio',
    /Al primo invio partiranno anche le 8 spese del 2027 già registrate/.test(sezione), sezione.slice(0, 600));
  c('e quanti turni', /Al primo invio partiranno anche i 13 turni del 2027 già registrati/.test(sezione), sezione.slice(0, 600));

  // ANNULLANDO LA DOMANDA, LA SPUNTA TORNA DOV'E' DAVVERO: se no lo schermo
  // dice una cosa e il disco un'altra, e qui la differenza e' un foglio sporco.
  p.removeAllListeners('dialog');
  p.on('dialog', d => d.dismiss());
  await p.click('#numbers-spese');
  await p.waitForTimeout(500);
  c('rispondendo «no» alla domanda l\'interruttore NON si accende',
    (await p.evaluate(() => speseNumbersAccese())) === false);
  c('e la spunta a video e\' tornata spenta',
    (await p.evaluate(() => { const i = document.getElementById('numbers-spese'); return i ? i.checked : null; })) === false);
  c('sul disco non c\'e\' scritto «acceso»', JSON.parse((await disco(p, 'taxi_numbers_spese_on')) || 'null') !== true);

  // Rispondendo «sì» si accende per davvero.
  p.removeAllListeners('dialog');
  const chieste = [];
  p.on('dialog', d => { chieste.push(d.message()); d.accept(); });
  await p.click('#numbers-spese');
  await p.waitForTimeout(600);
  console.log('  domanda: ' + JSON.stringify(chieste[chieste.length - 1]));
  c('accendendo si chiede, e la domanda nomina il comando rapido da aggiornare',
    /comando rapido «Corse a Numbers»/.test(String(chieste[chieste.length - 1])), chieste);
  c('e dice quante ne partono al primo invio',
    /al primo invio ne partono 8/.test(String(chieste[chieste.length - 1])), chieste);
  c('adesso le spese partono', (await p.evaluate(() => speseNumbersAccese())) === true);
  await p.click('#numbers-turni');
  await p.waitForTimeout(600);
  c('la domanda dei turni nomina anche il foglio TURNI APP da aggiungere al file',
    /foglio TURNI APP/.test(String(chieste[chieste.length - 1])), chieste[chieste.length - 1]);
  c('e i turni partono', (await p.evaluate(() => turniNumbersAccesi())) === true);

  // SPEGNERE NON CHIEDE: smette e basta, e quello che e' partito resta segnato.
  const prima = chieste.length;
  await p.click('#numbers-spese');
  await p.waitForTimeout(600);
  c('spegnere non chiede niente', chieste.length === prima, chieste.slice(prima));
  c('e le spese non partono piu\'', (await p.evaluate(() => speseNumbersAccese())) === false);

  // 22g. NON ENTRANO NEL BACKUP. Rimettere un backup non deve poter accendere
  //      l'invio alle spalle di un comando rapido non ancora aggiornato.
  await p.evaluate(() => { salvaSpeseNumbersAccese(true); salvaTurniNumbersAccesi(true); });
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 15000 }),
    p.click('button[onclick="exportBackup()"]')
  ]);
  const dati = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  c('i due interruttori NON entrano nel backup',
    !('numbersSpeseOn' in dati) && !('numbersTurniOn' in dati)
    && !JSON.stringify(dati).includes('taxi_numbers_spese_on'), Object.keys(dati));
  c('mentre i due elenchi di gia\' mandati ci sono',
    'numbersSpeseInviate' in dati && 'numbersTurniInviati' in dati, Object.keys(dati));
  c('e la versione del backup resta 3', dati.versione === 3, dati.versione);
  await ctx.close();
}

// ============================================================
// 23. UN «SÌ» SOLO SEGNA TUTTI E TRE
//     Tre elenchi separati, mai uno solo: gli id di corse, spese e turni
//     escono tutti da nuovoId(), e un insieme unico farebbe «spegnere» la
//     corsa che per caso ha lo stesso id di un turno gia' mandato - quella
//     corsa non verrebbe riproposta mai piu'.
//     E il caso che chiude il buco piu' grosso: UN INVIO DI SOLE SPESE DEVE
//     LASCIARE LA DOMANDA APERTA. Un giorno di riposo con un pieno di gasolio
//     non ha nessuna corsa: con il «se non ci sono corse non c'e' domanda»
//     della v207 la domanda spariva subito dopo la partenza, lui non vedeva
//     niente, rimandava, e nel foglio quel pieno finiva due volte.
// ============================================================
console.log('\n--- 23. un «Sì» solo segna tutti e tre ---');
const elenchiSulDisco = async (p) => ({
  corse: JSON.parse((await disco(p, 'taxi_numbers_inviate')) || '[]'),
  spese: JSON.parse((await disco(p, 'taxi_numbers_spese_inviate')) || '[]'),
  turni: JSON.parse((await disco(p, 'taxi_numbers_turni_inviati')) || '[]')
});
{
  const { p, ctx } = await apri({});
  const corse = CORSE(3);
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    // 23a. «NON ANCORA» NON SEGNA NIENTE, in nessuno dei tre elenchi.
    await premi(p, 'Non ancora', 'Non ancora');
    const dopoNo = await elenchiSulDisco(p);
    console.log('  dopo «Non ancora»: ' + JSON.stringify(dopoNo));
    c('«Non ancora» non segna nessuna corsa', dopoNo.corse.length === 0, dopoNo.corse);
    c('«Non ancora» non segna nessuna spesa', dopoNo.spese.length === 0, dopoNo.spese);
    c('«Non ancora» non segna nessun turno', dopoNo.turni.length === 0, dopoNo.turni);
    c('e tutto e\' di nuovo da mandare',
      JSON.stringify(await p.evaluate(() => [corseDaMandare().length, speseDaMandare().length, turniDaMandare().length])) === '[3,8,13]',
      await p.evaluate(() => [corseDaMandare().length, speseDaMandare().length, turniDaMandare().length]));
  }
  // 23b. «SÌ» SEGNA TUTTI E TRE, e ognuno nel PROPRIO elenco.
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    if (await premi(p, /Sì, le vedo nei fogli/, 'Sì, le vedo nei fogli')) {
      const dopoSi = await elenchiSulDisco(p);
      console.log('  dopo «Sì»: ' + JSON.stringify(dopoSi).slice(0, 300));
      c('«Sì» segna le 3 corse', dopoSi.corse.length === 3, dopoSi.corse);
      c('«Sì» segna le 8 spese', dopoSi.spese.length === 8, dopoSi.spese);
      c('«Sì» segna i 13 turni', dopoSi.turni.length === 13, dopoSi.turni);
      c('e nessun id di spesa e\' finito nell\'elenco delle corse',
        !dopoSi.corse.some(x => SPESE_CHE_PARTONO.includes(x)), dopoSi.corse);
      c('ne\' nessun id di turno', !dopoSi.corse.some(x => TURNI_CHE_PARTONO.includes(x)), dopoSi.corse);
      c('e le spese stanno nel loro elenco, non in quello dei turni',
        SPESE_CHE_PARTONO.every(x => dopoSi.spese.includes(x) && !dopoSi.turni.includes(x)), dopoSi.turni);
      const detti = await p.evaluate(() => window.__messaggi);
      const messaggio = detti.filter(x => /segnat/.test(x.testo)).pop() || null;
      console.log('  messaggio: ' + JSON.stringify(messaggio));
      c('il messaggio conta in RIGHE, non in corse: 24 righe segnate',
        /^24 righe segnate come inviate\.$/.test(String(messaggio && messaggio.testo)), messaggio || detti);
      // 23c. L'ANNULLO DEI SEI SECONDI RIMETTE TUTTI E TRE.
      c('e offre l\'Annulla', !!messaggio && !messaggio.nascosto && messaggio.premibile, messaggio);
      if (messaggio && messaggio.premibile) {
        await p.evaluate(() => document.getElementById('toast-annulla').click());
        await p.waitForTimeout(700);
        const dopoAnnulla = await elenchiSulDisco(p);
        console.log('  dopo l\'Annulla: ' + JSON.stringify(dopoAnnulla));
        c('l\'Annulla svuota tutti e tre gli elenchi',
          dopoAnnulla.corse.length === 0 && dopoAnnulla.spese.length === 0 && dopoAnnulla.turni.length === 0, dopoAnnulla);
        c('e tutte e 24 le righe sono di nuovo da mandare',
          JSON.stringify(await p.evaluate(() => [corseDaMandare().length, speseDaMandare().length, turniDaMandare().length])) === '[3,8,13]');
      }
    }
  }
  await ctx.close();
}
{
  // 23d. «RIMETTI LE ULTIME N» rimette tutti e tre. Il numero nel tasto sono
  //      le RIGHE, non le corse: dire «3» e rimetterne in coda 23 sarebbe la
  //      stessa bugia del conto.
  const { p, ctx } = await apri({});
  const corse = CORSE(3);
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true });
  await vaiA(p, 'giornata');
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    await premi(p, /Sì, le vedo nei fogli/, 'Sì, le vedo nei fogli');
    await vaiA(p, 'cloud');
    const u = await p.evaluate(() => ultimoInvioNumbers());
    console.log('  ultimo invio: ' + JSON.stringify({ q: u && u.quante, c: u && u.ids.length, s: u && u.idsSpese.length, t: u && u.idsTurni.length }));
    c('l\'ultimo invio ricorda tutti e tre gli elenchi',
      !!u && u.ids.length === 3 && u.idsSpese.length === 8 && u.idsTurni.length === 13, u && u.quante);
    c('e «quante» sono le righe in tutto, 24', !!u && u.quante === 24, u && u.quante);
    if (await premiSeCe(p, /Rimetti da mandare le ultime 24/, 'Rimetti da mandare le ultime 24')) {
      const dopo = await elenchiSulDisco(p);
      console.log('  dopo: ' + JSON.stringify(dopo));
      c('rimette in coda tutti e tre gli elenchi',
        dopo.corse.length === 0 && dopo.spese.length === 0 && dopo.turni.length === 0, dopo);
      const detti = await p.evaluate(() => window.__messaggi);
      const m = detti.filter(x => /tornate|tornata/.test(x.testo)).pop() || null;
      c('e il messaggio parla di righe, non di corse',
        /^Le 24 righe dell'ultimo invio sono tornate da mandare\.$/.test(String(m && m.testo)), m || detti);
    }
  }
  await ctx.close();
}
{
  // 23e. L'ATTREZZO SVUOTA TUTTI E TRE: lasciarne uno pieno vorrebbe dire
  //      rimettere in coda le corse e non le spese dello stesso turno, cioe'
  //      lasciare l'app e il foglio d'accordo a meta'.
  const { p, ctx } = await apri({});
  const corse = CORSE(3);
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                    inviate: corse.map(r => String(r.id)), speseInviate: SPESE_CHE_PARTONO,
                    turniInviati: TURNI_CHE_PARTONO });
  await vaiA(p, 'cloud');
  const sezione = await p.evaluate(() => document.getElementById('numbers-sezione').innerText);
  c('il tasto dell\'attrezzo dice 24 RIGHE, non 3 corse',
    /Rimetti in coda le 24 righe già segnate/.test(sezione), sezione.slice(-700));
  if (await premiSeCe(p, /Rimetti in coda le 24 righe già segnate/, 'Rimetti in coda le 24 righe già segnate')) {
    const dopo = await elenchiSulDisco(p);
    console.log('  dopo l\'attrezzo: ' + JSON.stringify(dopo));
    c('l\'attrezzo svuota tutti e tre gli elenchi',
      dopo.corse.length === 0 && dopo.spese.length === 0 && dopo.turni.length === 0, dopo);
    c('e tutte e 24 le righe tornano da mandare',
      JSON.stringify(await p.evaluate(() => [corseDaMandare().length, speseDaMandare().length, turniDaMandare().length])) === '[3,8,13]');
  }
  await ctx.close();
}
{
  // 23f. IL CONTO NON PUO' DIRE UN NUMERO ASSURDO SU NESSUNO DEI TRE.
  //      «mandate + daMandare === totali», la proprieta' che toglie di mezzo
  //      il «312 su 311».
  const { p, ctx } = await apri({});
  const corse = CORSE(8);
  const CASI = [
    { nome: 'niente mandato', inviate: [], spese: [], turni: [] },
    { nome: 'tutto mandato', inviate: corse.map(r => String(r.id)), spese: SPESE_CHE_PARTONO, turni: TURNI_CHE_PARTONO },
    { nome: 'a meta\'', inviate: corse.slice(0, 4).map(r => String(r.id)), spese: SPESE_CHE_PARTONO.slice(0, 3), turni: TURNI_CHE_PARTONO.slice(0, 6) },
    { nome: 'con degli orfani in tutti e tre', inviate: ['mai-esistita'], spese: ['mai-esistita-2'], turni: ['mai-esistito-3'] }
  ];
  for (const caso of CASI) {
    await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                      inviate: caso.inviate, speseInviate: caso.spese, turniInviati: caso.turni });
    const q = await p.evaluate(() => contoNumbers());
    console.log(`  ${caso.nome}: ` + JSON.stringify(q));
    c(`${caso.nome}: corse, mandate + daMandare fa totali`, q.mandate + q.daMandare === q.totali, q);
    c(`${caso.nome}: spese, mandate + daMandare fa totali`, q.mandateSpese + q.daMandareSpese === q.totaliSpese, q);
    c(`${caso.nome}: turni, mandati + daMandare fa totali`, q.mandatiTurni + q.daMandareTurni === q.totaliTurni, q);
    c(`${caso.nome}: nessuno dei tre dice piu' mandate di quante ce ne siano`,
      q.mandate <= q.totali && q.mandateSpese <= q.totaliSpese && q.mandatiTurni <= q.totaliTurni, q);
    const frase = await p.evaluate(() => contoNumbersScritto());
    console.log('    «' + frase + '»');
    c(`${caso.nome}: la frase non contiene NaN, undefined o un numero negativo`,
      !/NaN|undefined|-\d/.test(frase), frase);
  }
  // Gli orfani dei turni si cercano fra i TURNI, non fra i movimenti:
  // cercandoli li' risulterebbero orfani tutti e tredici.
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                    inviate: [], speseInviate: [], turniInviati: TURNI_CHE_PARTONO });
  const q2 = await p.evaluate(() => contoNumbers());
  console.log('  turni tutti mandati: ' + JSON.stringify(q2));
  c('con tutti i turni mandati gli orfani sono ZERO, non tredici', q2.orfaniTurni === 0, q2.orfaniTurni);
  c('e risultano mandati tutti e tredici', q2.mandatiTurni === 13, q2.mandatiTurni);
  const frase2 = await p.evaluate(() => contoNumbersScritto());
  console.log('  «' + frase2 + '»');
  c('e la frase lo dice', /Mandati a Numbers tutti i 13 turni del 2027\./.test(frase2), frase2);
  await ctx.close();
}
{
  // 23g. IL CASO CHE CHIUDE IL BUCO: UN INVIO DI SOLE SPESE.
  //      Un giorno di riposo con un pieno di gasolio: nessuna corsa, una
  //      spesa. Fino alla v207 la domanda sarebbe sparita subito dopo la
  //      partenza - lui non vede niente, rimanda, e nel foglio quel pieno c'e'
  //      due volte.
  const { p, ctx } = await apri({});
  const riposo = [{ id: 'rp', data: '2027-12-29', turno: 'Festivo', lavorato: false }];
  const pieno = [{ id: 'pieno', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8 corso Francia', metodo: 'Contanti', importo: 45, fattura: true }];
  await semina(p, { corse: pieno, turni: riposo, speseOn: true, turniOn: false });
  await vaiA(p, 'giornata');
  c('in un giorno di riposo con un pieno il tasto COMPARE lo stesso',
    (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
  c('e non c\'e\' nessuna corsa da mandare', (await p.evaluate(() => corseDaMandare().length)) === 0);
  if (await premi(p, /Manda a Numbers/, 'Manda a Numbers')) {
    const testo = await testoPartito(p);
    console.log('  testo: ' + JSON.stringify(testo));
    c('parte un testo di sole spese, senza righe di corse',
      testo === '---SPESE---\n29/12/2027;Q8 corso Francia;45,00;Carb C;Sì;', testo);
    const dom = String(await domandaATesto(p));
    console.log('  ' + dom);
    c('LA DOMANDA RESTA APERTA', dom !== 'null' && /Sono arrivate in Numbers\?/.test(dom), dom);
    c('e nomina DETTAGLIO SPESE con una riga sola',
      /DETTAGLIO SPESE · una riga nuova, questa:/.test(dom), dom);
    c('mentre CORSE APP, che non ha righe, NON si nomina affatto',
      !/CORSE APP/.test(dom), dom);
    c('e da nessuna parte si legge «0 righe»', !/0 righe/.test(dom), dom);
    if (await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio')) {
      const dopo = await elenchiSulDisco(p);
      c('«Sì» segna la spesa', dopo.spese.length === 1 && dopo.spese[0] === 'pieno', dopo);
      c('e non segna niente nell\'elenco delle corse', dopo.corse.length === 0, dopo.corse);
      // E la via d'uscita c'e' lo stesso: un «Sì» sbagliato su un invio di
      // sole spese si disfa come gli altri.
      await vaiA(p, 'cloud');
      const u = await p.evaluate(() => ultimoInvioNumbers());
      c('l\'ultimo invio esiste anche se era di sole spese', !!u && u.quante === 1, u);
      c('e la via delle 24 ore si offre',
        (await p.getByRole('button', { name: /Rimetti da mandare l'ultima/ }).count()) > 0);
      // DECISIONE 1 DEL TITOLARE, dalla v206: un solo dispositivo, niente
      // sincronizzazione. I tre elenchi e i due interruttori NON devono
      // partire per Firestore - iPhone e iPad che si passassero l'elenco a
      // meta' farebbero arrivare nel foglio le stesse righe due volte. Si
      // misura che dopo un invio e un «si'» il registro delle scritture in
      // sospeso verso il Cloud sia ancora vuoto.
      const registro = await disco(p, 'taxi_in_sospeso');
      c('niente delle chiavi di Numbers e\' finito nel registro delle scritture in sospeso verso il Cloud',
        registro === null || registro === '{}' || registro === '[]'
        || !/numbers/i.test(String(registro)), registro);
    }
  }
  await ctx.close();
}

// ============================================================
// 24. COMPATIBILITA' CON QUELLO CHE C'ERA
//     Il titolare puo' aggiornare l'app CON UNA DOMANDA APERTA: l'attesa e
//     l'ultimo invio sul suo telefono sono scritti nella forma della v207, e
//     devono continuare a leggersi tali e quali. E un backup fatto prima della
//     v208 non ha i due campi nuovi: non deve cancellare niente.
// ============================================================
console.log('\n--- 24. compatibilità con la v207 ---');
{
  const { p, ctx } = await apri({});
  const corse = CORSE(4);
  const ids = corse.map(r => String(r.id));
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true });
  const righe = await righeDi(p, corse);
  // L'ATTESA NELLA FORMA v207: quattro campi e basta, nessuno dei quattro
  // nuovi.
  const quantiPrima = erroriJS.length;
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                    attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: ids, righe } });
  await vaiA(p, 'giornata');
  const dom = String(await domandaATesto(p));
  console.log('  ' + dom);
  c('un\'attesa scritta dalla v207 si disegna lo stesso', dom !== 'null' && /Sono arrivate in Numbers\?/.test(dom), dom);
  c('e dice CORSE APP · 4 righe nuove', /CORSE APP · 4 righe nuove/.test(dom), dom);
  c('senza inventare blocchi per spese e turni', !/DETTAGLIO SPESE|TURNI APP/.test(dom), dom);
  c('nessuna eccezione in pagina', erroriJS.length === quantiPrima, erroriJS.slice(quantiPrima));
  const letta = await p.evaluate(() => { const a = attesaNumbers(); return [a.mandate, a.mandateSpese, a.mandatiTurni, a.totaleRighe]; });
  c('i numeri sono giusti: 4 corse, 0 spese, 0 turni, 4 righe in tutto',
    JSON.stringify(letta) === '[4,0,0,4]', letta);
  if (await premi(p, /Sì, le vedo nel foglio/, 'Sì, le vedo nel foglio')) {
    const dopo = await elenchiSulDisco(p);
    console.log('  dopo: ' + JSON.stringify(dopo));
    c('«Sì» su un\'attesa della v207 segna SOLO le corse', dopo.corse.length === 4, dopo.corse);
    c('e non segna nessuna spesa', dopo.spese.length === 0, dopo.spese);
    c('ne\' nessun turno', dopo.turni.length === 0, dopo.turni);
  }
  // L'ULTIMO INVIO NELLA FORMA v207: solo «ids», niente «idsSpese» e
  // «idsTurni». La via delle 24 ore deve funzionare lo stesso.
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                    inviate: ids,
                    ultimo: { quando: '2027-12-29T23:40', ms: new Date(QUANDO).getTime() - 3600000, ids } });
  const u = await p.evaluate(() => ultimoInvioNumbers());
  console.log('  ultimo invio v207: ' + JSON.stringify(u && { q: u.quante, s: u.idsSpese, t: u.idsTurni }));
  c('un ultimo invio della v207 si legge lo stesso, con quante = 4',
    !!u && u.quante === 4 && u.idsSpese.length === 0 && u.idsTurni.length === 0, u && u.quante);
  await vaiA(p, 'cloud');
  c('e il tasto dice ancora «nel foglio», non «nei fogli»',
    (await p.getByRole('button', { name: /Non le trovi nel foglio\? Rimetti da mandare le ultime 4/ }).count()) > 0,
    await p.evaluate(() => [...document.querySelectorAll('button')].map(b2 => b2.textContent.trim()).filter(t => /Rimetti/.test(t))));
  if (await premiSeCe(p, /Rimetti da mandare le ultime 4/, 'Rimetti da mandare le ultime 4')) {
    const dopo = await elenchiSulDisco(p);
    c('e rimette in coda le 4 corse', dopo.corse.length === 0, dopo);
  }
  await ctx.close();
}
{
  // IL BACKUP. Un backup senza i due campi nuovi non cancella gli elenchi, e
  // l'unione somma invece di sostituire.
  const { p, ctx } = await apri({});
  const corse = CORSE(3);
  await semina(p, { corse: corse.concat(SPESE_VERE), turni: TURNI_TUTTI, speseOn: true, turniOn: true,
                    inviate: corse.map(r => String(r.id)),
                    speseInviate: SPESE_CHE_PARTONO.slice(0, 4), turniInviati: TURNI_CHE_PARTONO.slice(0, 5) });
  await vaiA(p, 'cloud');
  const [dl] = await Promise.all([
    p.waitForEvent('download', { timeout: 15000 }),
    p.click('button[onclick="exportBackup()"]')
  ]);
  const dati = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  c('il backup porta le 4 spese gia\' mandate',
    Array.isArray(dati.numbersSpeseInviate) && dati.numbersSpeseInviate.length === 4, dati.numbersSpeseInviate);
  c('e i 5 turni',
    Array.isArray(dati.numbersTurniInviati) && dati.numbersTurniInviati.length === 5, dati.numbersTurniInviati);
  // Un backup di PRIMA della v208: i due campi non ci sono.
  const vecchio = JSON.parse(JSON.stringify(dati));
  delete vecchio.numbersSpeseInviate;
  delete vecchio.numbersTurniInviati;
  await p.evaluate((d) => { applicaBackup(d); }, vecchio);
  await p.waitForTimeout(900);
  const dopoVecchio = await elenchiSulDisco(p);
  console.log('  dopo un backup senza i campi nuovi: ' + JSON.stringify({ s: dopoVecchio.spese.length, t: dopoVecchio.turni.length }));
  c('un backup senza i campi nuovi NON cancella l\'elenco delle spese mandate',
    dopoVecchio.spese.length === 4, dopoVecchio.spese);
  c('ne\' quello dei turni', dopoVecchio.turni.length === 5, dopoVecchio.turni);
  // E l'unione somma.
  const altro = JSON.parse(JSON.stringify(dati));
  altro.numbersSpeseInviate = SPESE_CHE_PARTONO.slice(4);
  altro.numbersTurniInviati = TURNI_CHE_PARTONO.slice(5);
  await p.evaluate((d) => { applicaBackup(d); }, altro);
  await p.waitForTimeout(900);
  const unito = await elenchiSulDisco(p);
  console.log('  dopo l\'unione: ' + JSON.stringify({ s: unito.spese.length, t: unito.turni.length }));
  c('l\'unione somma invece di sostituire: 8 spese', unito.spese.length === 8, unito.spese);
  c('e 13 turni', unito.turni.length === 13, unito.turni);
  c('ogni id e\' finito nel PROPRIO elenco: nessun id di turno fra le spese',
    !unito.spese.some(x => TURNI_CHE_PARTONO.includes(x)) && !unito.turni.some(x => SPESE_CHE_PARTONO.includes(x)),
    { spese: unito.spese, turni: unito.turni });
  // La domanda di conferma del ripristino dice quante righe tornano fra le
  // gia' mandate: non dirlo e' la strada per cui una riga non viene
  // riproposta mai piu' senza che nessuno l'abbia chiesto.
  await p.evaluate(() => { scriviSpeseInviateNumbers(new Set()); scriviTurniInviatiNumbers(new Set()); scriviInviateNumbers(new Set()); });
  const frase = await p.evaluate((d) => testoConfermaBackup(riepilogoBackup(d)), dati);
  console.log('  conferma: ' + JSON.stringify(String(frase).split('\n\n').filter(x => /Numbers/.test(x))));
  c('la conferma del ripristino conta le righe che tornano segnate, con il dettaglio',
    /già mandate a Numbers 12 righe che adesso non risultano \(3 corse, 4 spese e 5 turni\)/.test(String(frase)),
    String(frase).slice(-700));
  await ctx.close();
}

// ============================================================
// 24bis. IL DISEGNO DEI TRE BLOCCHI
//     A 320x568 la domanda con tre blocchi e' la piu' alta che la v208 possa
//     disegnare, e i due tasti della risposta devono restare sopra la barra in
//     basso, che li' comincia a 503 px. E' il motivo per cui l'introduzione e'
//     tagliata all'osso: qualunque coda la manda a due righe, e due righe
//     spingono «Non ancora» sotto la barra.
// ============================================================
console.log('\n--- 24bis. il disegno dei tre blocchi ---');
for (const larghezza of [320, 390, 1280]) {
  const altezza = larghezza === 320 ? 568 : 844;
  for (const tema of ['chiaro', 'scuro']) {
    const dove = `${larghezza}/${tema}`;
    const { p, ctx } = await apri({ larghezza, altezza, tema });
    // La nota lunga 54 caratteri SENZA SPAZI va sulla spesa che esce ULTIMA,
    // cioe' quella che il riquadro scrive per esteso: messa su un'altra non
    // comparirebbe e il controllo misurerebbe il vuoto.
    const spese = [
      { id: 'q1', data: '2027-12-20', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 12 },
      { id: 'q2', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8', metodo: 'Contanti', importo: 45,
        nota: 'ViaPietroMicca12interno3scalaBcitofonoRossiMarioGiusep' }
    ];
    await semina(p, { corse: CORSE(8).concat(spese), turni: TURNI_TUTTI, speseOn: true, turniOn: true, tema });
    await vaiA(p, 'giornata');
    if (!(await premi(p, /Manda a Numbers/, `${dove}: Manda a Numbers`))) { await ctx.close(); continue; }
    const m = await p.evaluate(() => {
      const d = document.getElementById('numbers-domanda');
      if (!d) return null;
      d.scrollIntoView({ block: 'end' });
      const box = d.getBoundingClientRect();
      const barra = document.getElementById('barra-basso');
      return {
        alto: Math.round(box.height), fondoY: Math.round(box.bottom),
        barra: barra ? Math.round(barra.getBoundingClientRect().top) : null,
        testo: d.innerText.replace(/\n+/g, ' | '),
        tasti: [...d.querySelectorAll('button')].map(t => {
          const r = t.getBoundingClientRect();
          return { testo: t.textContent.trim(), cima: Math.round(r.top), fondoY: Math.round(r.bottom), alto: Math.round(r.height) };
        }),
        righe: [...d.querySelectorAll('.riga-mandata')].map(r => ({
          dentro: Math.round(r.clientWidth), serve: Math.round(r.scrollWidth),
          sbordo: Math.round(r.getBoundingClientRect().right - box.right), testo: r.textContent.trim()
        })),
        sbordoPagina: document.documentElement.scrollWidth - innerWidth
      };
    });
    if (!m) { c(`${dove}: la domanda si disegna`, false); await ctx.close(); continue; }
    console.log(`  ${dove}: riquadro alto ${m.alto}, fondo a ${m.fondoY}, barra a ${m.barra}`);
    m.tasti.forEach(t => console.log(`      «${t.testo.slice(0, 24)}» da ${t.cima} a ${t.fondoY}`));
    c(`${dove}: i tre blocchi ci sono tutti e tre`,
      /CORSE APP/.test(m.testo) && /DETTAGLIO SPESE/.test(m.testo) && /TURNI APP/.test(m.testo), m.testo.slice(0, 300));
    c(`${dove}: e nessun blocco dice «0 righe»`, !/0 righe/.test(m.testo), m.testo.slice(0, 300));
    c(`${dove}: ci sono tre righe per esteso, una per foglio`, m.righe.length === 3, m.righe.map(r => r.testo.slice(0, 30)));
    // LA NOTA DI 54 CARATTERI SENZA SPAZI dentro «.riga-mandata»: senza
    // «overflow-wrap: anywhere» esce dal riquadro e si porta dietro la pagina.
    const lunga = m.righe.find(r => /ViaPietroMicca/.test(r.testo));
    c(`${dove}: la nota di 54 caratteri senza spazi va a capo invece di uscire`,
      !!lunga && lunga.serve <= lunga.dentro + 1,
      lunga ? { serve: lunga.serve, dentro: lunga.dentro } : m.righe.map(r => r.testo.slice(0, 40)));
    c(`${dove}: nessuna riga per esteso sborda dal riquadro`, m.righe.every(r => r.sbordo <= 1), m.righe.map(r => r.sbordo));
    c(`${dove}: niente sborda dalla pagina`, m.sbordoPagina <= 0, m.sbordoPagina);
    const si = m.tasti.find(t => /^Sì/.test(t.testo));
    const no = m.tasti.find(t => /^Non ancora/.test(t.testo));
    c(`${dove}: ci sono tutti e due i tasti della decisione`, !!si && !!no, m.tasti.map(t => t.testo));
    if (si && no) {
      c(`${dove}: «Non ancora» sta più in basso del «Sì»`, no.cima > si.cima, { si: si.cima, no: no.cima });
      c(`${dove}: tutti e due alti almeno 44 px`, si.alto >= 44 && no.alto >= 44, { si: si.alto, no: no.alto });
      if (larghezza === 320) {
        // Con la barra in basso che comincia a 503 px: tutti e due i tasti
        // della risposta devono finire sopra.
        c(`${dove}: col riquadro portato in fondo allo schermo il «Sì» finisce entro i 503 px della barra`,
          si.fondoY <= 503, si.fondoY);
        c(`${dove}: e «Non ancora» pure`, no.fondoY <= 503, no.fondoY);
      }
    }
    await ctx.close();
  }
}
{
  // IL TASTO CON ZERO CORSE E UNA SPESA SOLA, e con zero corse e un turno solo:
  // sono i due casi in cui contare le sole corse lascia l'app muta.
  const { p, ctx } = await apri({});
  const pieno = [{ id: 'pieno', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8', metodo: 'Contanti', importo: 45 }];
  const riposo = [{ id: 'rp', data: '2027-12-29', turno: 'Festivo', lavorato: false }];
  await semina(p, { corse: pieno, turni: riposo, speseOn: true, turniOn: false });
  await vaiA(p, 'giornata');
  c('zero corse e una spesa sola: il tasto c\'è in Giornate',
    (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
  await vaiA(p, 'cloud');
  c('e c\'è anche in Gestione: il conto è lo stesso nelle due schermate',
    (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
  await semina(p, { corse: [], turni: riposo, speseOn: false, turniOn: true });
  await vaiA(p, 'giornata');
  c('zero corse e un turno solo: il tasto c\'è', (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) > 0);
  // E a interruttori spenti, con solo una spesa in archivio, l'app resta muta
  // come la v207: quelle righe non partono da nessuna parte.
  await semina(p, { corse: pieno, turni: riposo, speseOn: false, turniOn: false });
  await vaiA(p, 'giornata');
  c('a interruttori spenti, invece, il tasto NON c\'è: quelle righe non partono',
    (await p.getByRole('button', { name: /Manda a Numbers/ }).count()) === 0);
  await ctx.close();
}

// ============================================================
// 25. LE DUE CORREZIONI DI VELOCITA' NON DEVONO CAMBIARE I CONTI
//     Due cose sole sono diventate piu' svelte dopo la revisione, e tutte e
//     due stanno su una strada dove un errore non si vede: il numero che
//     accende il tasto e lo stato delle righe in attesa. Qui non si misura il
//     tempo - quello cambia da macchina a macchina - si misura che il
//     RISULTATO sia identico a quello di prima, compresi i casi storti.
// ============================================================
console.log('\n--- 25. le due correzioni di velocità non cambiano i conti ---');
{
  // 25a. IL TASTO CONTA ANCORA LE STESSE RIGHE.
  //      daMandareNumbers() costruiva e ORDINAVA le tre liste (corseDaMandare
  //      e compagne) per rispondere «quante ce ne sono?»: ordinare quattromila
  //      righe costava venti millisecondi a ogni disegno di Giornate e di
  //      Gestione, interruttori spenti compresi, e l'ordine li' non si mostra
  //      mai. Adesso i tre numeri arrivano da contoNumbers(). La somma dev'essere
  //      la STESSA della somma delle tre liste: se fosse piu' alta il tasto
  //      comparirebbe per niente, se fosse piu' bassa - ed e' il danno vero -
  //      sparirebbe con delle righe ancora da mandare, e quelle righe non
  //      partirebbero mai piu' senza che nessuno se ne accorga.
  const { p, ctx } = await apri({});
  const corse8 = CORSE(8);
  const corse50 = TANTE(50);
  const ARCHIVI = [
    { nome: 'archivio vuoto', corse: [], turni: [] },
    { nome: 'niente ancora mandato', corse: corse8.concat(SPESE_VERE), turni: TURNI_TUTTI },
    { nome: 'tutto mandato', corse: corse8.concat(SPESE_VERE), turni: TURNI_TUTTI,
      inviate: corse8.map(r => String(r.id)), speseInviate: SPESE_CHE_PARTONO, turniInviati: TURNI_CHE_PARTONO },
    { nome: 'a metà', corse: corse8.concat(SPESE_VERE), turni: TURNI_TUTTI,
      inviate: corse8.slice(0, 5).map(r => String(r.id)), speseInviate: SPESE_CHE_PARTONO.slice(0, 3),
      turniInviati: TURNI_CHE_PARTONO.slice(0, 6) },
    { nome: 'con degli orfani in tutti e tre', corse: corse8.concat(SPESE_VERE), turni: TURNI_TUTTI,
      inviate: ['mai-esistita'], speseInviate: ['mai-esistita-2'], turniInviati: ['mai-esistito-3'] },
    { nome: 'cinquanta corse e nessun turno', corse: corse50.concat(SPESE_VERE), turni: [] }
  ];
  for (const a of ARCHIVI) {
    for (const [speseOn, turniOn] of [[false, false], [true, false], [false, true], [true, true]]) {
      const dove = `${a.nome} · spese ${speseOn ? 'ON' : 'off'} / turni ${turniOn ? 'ON' : 'off'}`;
      await semina(p, { corse: a.corse, turni: a.turni, speseOn, turniOn,
                        inviate: a.inviate || null, speseInviate: a.speseInviate || null,
                        turniInviati: a.turniInviati || null });
      const m = await p.evaluate(() => {
        // Le tre liste, costruite e ordinate come faceva daMandareNumbers
        // prima della correzione.
        const liste = corseDaMandare().length
          + (speseNumbersAccese() ? speseDaMandare().length : 0)
          + (turniNumbersAccesi() ? turniDaMandare().length : 0);
        const c2 = contoNumbers();
        return { liste, veloce: daMandareNumbers(),
                 pezzi: [c2.daMandare, c2.daMandareSpese, c2.daMandareTurni] };
      });
      console.log(`  ${dove}: liste ${m.liste}, contoNumbers ${m.veloce} ${JSON.stringify(m.pezzi)}`);
      c(`${dove}: il conto svelto e\' la somma delle tre liste`, m.veloce === m.liste, m);
      // E quello che si vede: il tasto c'e' se e solo se c'e' qualcosa da
      // mandare. E' lo stesso numero, letto dalla schermata invece che dalla
      // funzione.
      await vaiA(p, 'giornata');
      const tasto = await p.getByRole('button', { name: /^Manda a Numbers$/ }).count();
      c(`${dove}: il tasto c\'è se e solo se il conto è maggiore di zero`,
        (tasto > 0) === (m.veloce > 0), { tasto, conto: m.veloce });
    }
  }
  await ctx.close();
}
{
  // 25b. L'INDICE «Map» AL POSTO DI movimentoPerId: STESSO RISULTATO, ANCHE
  //      COI DOPPIONI.
  //      rileggi() chiede un movimento per ogni riga in attesa, e
  //      movimentoPerId e' un .find() su tutto l'archivio: con 700 righe aperte
  //      e 4.300 movimenti fanno tre milioni di confronti a ogni disegno, e la
  //      domanda resta aperta per ore mentre lui continua a registrare corse.
  //      LA TRAPPOLA DA INCHIODARE: una Map costruita con set() secco tiene
  //      l'ULTIMO doppione, mentre .find() teneva il PRIMO. Con due movimenti
  //      dello stesso id - backup rattoppato, sincronizzazione storta - la riga
  //      cambierebbe stato da «cambiata» a «uguale», cioe' l'app direbbe «la
  //      riga nel foglio e' giusta» di una riga che nel foglio e' sbagliata, e
  //      quella correzione lui non la farebbe mai. Nel codice c'e' la guardia
  //      «if (!perId.has(k))»: questi controlli si accendono se qualcuno la
  //      toglie.
  const { p, ctx } = await apri({});
  const primo = { id: 'dup', data: '2027-12-29', tipo: 'ENTRATA', categoria: 'Corsa vera',
                  metodo: 'Contanti', importo: 18.5, ora: '10:35' };
  const secondo = { id: 'dup', data: '2027-12-28', tipo: 'ENTRATA', categoria: 'Corsa doppia',
                    metodo: 'POS', importo: 99, ora: '11:35' };
  await semina(p, { corse: [primo, secondo] });
  const r = await p.evaluate(() => ({
    tutte: dailyRecords.filter(x => String(x.id) === 'dup').map(x => rigaNumbers(x)),
    perId: rigaNumbers(movimentoPerId('dup'))
  }));
  console.log('  i due doppioni: ' + JSON.stringify(r.tutte));
  c('in archivio ci sono davvero due movimenti con lo stesso id', r.tutte.length === 2, r.tutte);
  c('e fanno due righe DIVERSE, se no il caso non direbbe niente', r.tutte[0] !== r.tutte[1], r.tutte);
  c('movimentoPerId tiene il PRIMO dei due, come ha sempre fatto: e\' quello che leggono gli altri nove posti dell\'app',
    r.perId === r.tutte[0], r);
  for (const caso of [
    { nome: 'nel foglio c\'è la riga del PRIMO', riga: r.tutte[0], stato: 'uguale' },
    { nome: 'nel foglio c\'è la riga del DOPPIONE', riga: r.tutte[1], stato: 'cambiata' }
  ]) {
    await semina(p, { corse: [primo, secondo],
                      attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: ['dup'], righe: { dup: caso.riga } } });
    const x = await p.evaluate(() => { const a = attesaNumbers(); return a && a.righe[0]; });
    console.log(`  ${caso.nome}: ` + JSON.stringify(x));
    c(`${caso.nome}: lo stato e\' «${caso.stato}»`, !!x && x.stato === caso.stato, x);
    c(`${caso.nome}: e «adesso» e\' la riga del PRIMO, identica a quella di movimentoPerId`,
      !!x && x.adesso === r.tutte[0], x);
  }
  // Lo stesso indice serve anche le SPESE: li' un doppione fa dire «la riga
  // del pieno nel foglio e' giusta» di un importo che non e' quello.
  const spesaA = { id: 'dups', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8 corso Francia', metodo: 'Contanti', importo: 45 };
  const spesaB = { id: 'dups', data: '2027-12-29', tipo: 'USCITA', categoria: 'Carburante - Q8 corso Francia', metodo: 'POS', importo: 62.4 };
  await semina(p, { corse: [spesaA, spesaB], speseOn: true });
  const rs = await p.evaluate(() => dailyRecords.filter(x => String(x.id) === 'dups').map(x => rigaSpesaNumbers(x)));
  console.log('  i due doppioni di spesa: ' + JSON.stringify(rs));
  c('anche le due righe di spesa sono diverse', rs[0] !== rs[1], rs);
  for (const caso of [
    { nome: 'spesa, nel foglio c\'è la riga del PRIMO', riga: rs[0], stato: 'uguale' },
    { nome: 'spesa, nel foglio c\'è la riga del DOPPIONE', riga: rs[1], stato: 'cambiata' }
  ]) {
    await semina(p, { corse: [spesaA, spesaB], speseOn: true,
                      attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: [], righe: {},
                                ordineSpese: ['dups'], righeSpese: { dups: caso.riga } } });
    const x = await p.evaluate(() => { const a = attesaNumbers(); return a && a.spese[0]; });
    console.log(`  ${caso.nome}: ` + JSON.stringify(x));
    c(`${caso.nome}: lo stato e\' «${caso.stato}»`, !!x && x.stato === caso.stato, x);
    c(`${caso.nome}: e «adesso» e\' la riga del PRIMO`, !!x && x.adesso === rs[0], x);
  }
  // E SUL CASO NORMALE L'INDICE DEV'ESSERE INDISTINGUIBILE da movimentoPerId:
  // cinquanta corse in attesa, e per ognuna la riga ricalcolata dev'essere
  // esattamente quella che darebbe movimentoPerId. E' l'equivalenza che la
  // correzione prometteva.
  const tante = TANTE(50);
  const idsTante = tante.map(x => String(x.id));
  await semina(p, { corse: tante });
  const righeTante = await righeDi(p, tante);
  await semina(p, { corse: tante,
                    attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: idsTante, righe: righeTante } });
  const conf = await p.evaluate(() => {
    const a = attesaNumbers();
    if (!a) return null;
    return { quante: a.righe.length,
             diverse: a.righe.filter(x => x.adesso !== rigaNumbers(movimentoPerId(x.id))).map(x => x.id),
             nonUguali: a.righe.filter(x => x.stato !== 'uguale').map(x => x.id) };
  });
  console.log('  cinquanta righe in attesa: ' + JSON.stringify(conf));
  c('le cinquanta righe in attesa si rileggono tutte', !!conf && conf.quante === 50, conf);
  c('e per ognuna l\'indice dice ESATTAMENTE quello che dice movimentoPerId',
    !!conf && conf.diverse.length === 0, conf && conf.diverse);
  c('nessuna risulta cambiata: l\'archivio e\' quello di prima',
    !!conf && conf.nonUguali.length === 0, conf && conf.nonUguali);
  // E la riga cancellata dopo l'invio resta «cancellata»: l'indice non deve
  // inventarsi un movimento che non c'e'.
  await semina(p, { corse: tante.slice(1),
                    attesa: { quando: '2027-12-29T23:40', anno: '2027', ordine: idsTante, righe: righeTante } });
  const persa = await p.evaluate(() => { const a = attesaNumbers(); return a && a.righe.find(x => x.id === 'c1'); });
  c('una riga cancellata dopo l\'invio resta «cancellata», con la riga per esteso',
    !!persa && persa.stato === 'cancellata' && persa.adesso === null && typeof persa.riga === 'string', persa);
  await ctx.close();
}

console.log('');
// ============================================================
// 26. LA NOTTE DI CAPODANNO (v210)
//     Il 1° gennaio 2027 alle 00:43, finito il turno di San Silvestro, il
//     titolare tocca «Manda a Numbers»: l'anno del foglio e' appena diventato
//     il 2027 da se', e nei fogli arrivano un festivo di febbraio e una
//     revisione di novembre. Le corse del 31 restano indietro, senza una parola.
// ============================================================
console.log('\n--- 26. la notte di Capodanno ---');
{
  const { p, ctx } = await apri({ quando: '2027-01-01T00:43:00+01:00' });
  const E = (id, data) => ({ id, data, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 10, ora: '10:00' });
  const U = (id, data) => ({ id, data, tipo: 'USCITA', categoria: 'Manutenzione - Revisione', metodo: 'POS', importo: 79, ora: '10:00' });
  const T = (id, data, turno = 'Festivo') => ({ id, data, turno, inizio: '', fine: '', ore: 0 });
  const corse = [E('v1', '2026-12-30'), E('v2', '2026-12-31')];
  const futuri = { corse: corse.concat([U('rev', '2027-11-23')]), turni: [T('t30', '2026-12-30'), T('t31', '2026-12-31'), T('f1', '2027-02-20'), T('f2', '2027-02-28')],
                   speseOn: true, turniOn: true, inviate: ['v1'], turniInviati: ['t30'] };
  const liste = () => p.evaluate(() => ({ corse: corseDaMandare().map(r => r.id), spese: speseDaMandare().map(r => r.id), turni: turniDaMandare().map(t => t.id), n: daMandareNumbers(), conto: contoNumbers() }));
  const giornate = () => p.evaluate(() => document.getElementById('main-container').innerText.replace(/\n+/g, ' | '));
  await semina(p, futuri); await vaiA(p, 'giornata');
  let l = await liste(), t = await giornate();
  c('del 2027 non c\'è niente da mandare: il futuro aspetta', l.n === 0 && !l.corse.length && !l.spese.length && !l.turni.length, l);
  c('il tasto non c\'è', (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) === 0);
  c('e si dice che il 31 dicembre è rimasto indietro', /ci sono 1 corsa e 1 turno del 2026/.test(t), t.slice(0, 500));
  const parte = await p.evaluate(() => mandaANumbers());
  c('anche chiamato a mano, l\'invio non parte', parte === false && (await p.evaluate(() => window.__quanteVolte)) === 0);
  await p.evaluate(() => cambiaAnnoNumbers('2026')); l = await liste();
  c('scelto il 2026 parte solo il 31 dicembre', JSON.stringify([l.corse, l.spese, l.turni]) === '[["v2"],[],["t31"]]', l);

  // la mattina dopo: una corsa del 2027 fa tornare il tasto, e il 2026 si dice
  await p.clock.setFixedTime(new Date('2027-01-01T18:00:00+01:00'));
  await semina(p, Object.assign({}, futuri, { corse: futuri.corse.concat([E('n1', '2027-01-01')]) })); await vaiA(p, 'giornata');
  l = await liste(); t = await giornate();
  c('la corsa di oggi parte', JSON.stringify([l.corse, l.spese, l.turni]) === '[["n1"],[],[]]', l);
  c('e sotto il tasto si legge cosa resta del 2026', /Questo tasto manda il 2027\. Da mandare anche: 1 corsa e 1 turno del 2026\./.test(t), t.slice(0, 500));
  c('col collegamento per cambiare anno', (await p.getByRole('button', { name: /Cambia l'anno del file/ }).count()) === 1);
  await vaiA(p, 'cloud'); t = await giornate();
  c('lo dice anche Gestione', /Da mandare anche: 1 corsa e 1 turno del 2026/.test(t));

  // chi il 2026 l'ha riempito a mano non si trova l'avviso ogni sera
  await semina(p, Object.assign({}, futuri, { corse: futuri.corse.concat([E('n1', '2027-01-01')]), inviate: [], turniInviati: [] })); await vaiA(p, 'giornata');
  c('se del 2026 non è mai partito niente, non si dice niente', !/Da mandare anche/.test(await giornate()));

  await semina(p, Object.assign({}, futuri, { corse: futuri.corse.concat([E('n1', '2027-01-01')]), turniInviati: [] })); await vaiA(p, 'giornata'); t = await giornate();
  c('mandate le sole corse del 2026, i turni tenuti a mano non si contano', /Da mandare anche: 1 corsa del 2026\./.test(t), t.slice(0, 500));

  // disegnato alle 23:50, premuto alle 00:43 senza che niente ridisegni
  await p.clock.setFixedTime(new Date('2026-12-31T23:50:00+01:00'));
  await semina(p, futuri); await vaiA(p, 'giornata');
  await p.clock.setFixedTime(new Date('2027-01-01T00:43:00+01:00'));
  await premiSeCe(p, /^Manda a Numbers$/, 'Manda a Numbers, disegnato prima di mezzanotte');
  const detti = await p.evaluate(() => window.__messaggi.map(m => m.testo));
  c('non parte niente, e dice che c\'è il 31 dicembre', (await p.evaluate(() => window.__quanteVolte)) === 0 && detti.some(x => /1 corsa e 1 turno del 2026/.test(x)), detti);
  c('e la schermata si rifà, col collegamento per cambiare anno', (await p.getByRole('button', { name: /^Manda a Numbers$/ }).count()) === 0 && (await p.getByRole('button', { name: /Cambia l'anno del file/ }).count()) === 1);

  // il giorno arriva
  await p.clock.setFixedTime(new Date('2027-02-20T00:05:00+01:00'));
  await semina(p, futuri); l = await liste();
  c('il festivo del 20 febbraio parte il 20 febbraio, e non prima', JSON.stringify(l.turni) === '["f1"]' && !l.spese.length, l);

  // una riga futura gia' mandata con la v209 non torna e non diventa orfana
  await semina(p, Object.assign({}, futuri, { speseInviate: ['rev'], turniInviati: ['t30', 'f1', 'f2'] })); l = await liste();
  c('una riga futura già segnata mandata non si ripropone e non conta come sparita', l.n === 0 && l.conto.orfaneSpese === 0 && l.conto.orfaniTurni === 0, l.conto);
  await ctx.close();
}

c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS.slice(0, 5));
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
