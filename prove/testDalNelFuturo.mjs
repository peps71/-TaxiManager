// SE SPOSTI «DAL» NEL FUTURO, IL RIQUADRO DEVE COMPARIRE LO STESSO
// Difetto PREESISTENTE: c'e' dalla v201, quindi era gia' pubblicato sul
// telefono. Corretto nella v205.
//
// COS'ERA. La domanda «da quando vale questo importo» si apriva solo se la voce
// copriva giorni gia' passati, e a dirlo era il «Dal» che sta nel campo ADESSO:
//     if (!voceCopreIlPassato(dal)) return false;
// Per l'importo quel paletto e' giusto - una voce che comincia domani non ha una
// previsione vecchia da difendere - ma «Dal» puo' essere stato spostato in
// QUELLA STESSA APERTURA, e allora la voce dagli anni chiusi non ci entra piu':
// ci stava, e adesso ne esce. Il paletto guardava il dopo e rispondeva del
// prima.
// MISURATO sulla v204 (3b7b0d9), orologio al 15 giugno 2027, archivio di due
// voci «sempre» (assicurazione 1.387 + radio taxi 3.151 = 4.538 l'anno):
// portando l'assicurazione a 1.500 e «Dal» al 1° luglio 2027 nella stessa
// apertura, il budget del 2026 e del 2025 passa da 4.538,00 a 3.151,00 € -
// l'assicurazione li' dentro non vale piu' niente - e di riquadri non ne
// compare nessuno. Con «Dal» al 1° marzo 2027 invece il riquadro usciva: lo
// stesso danno, avvertito in un caso e muto nell'altro.
//
// IL DISCRIMINANTE NON E' L'OROLOGIO, E' LA FOTOGRAFIA. Legandosi a «oggi» il
// confine cadrebbe sul giorno sbagliato: con «Dal» portato a IERI il paletto
// lasciava gia' passare e il riquadro usciva, col danno identico. A decidere e'
// il tratto che pesava sugli anni chiusi, prima (window.dalVocePrima /
// alVocePrima, fotografate all'apertura della scheda) e adesso:
//     uscitaDagliChiusi = pezzoPrima !== null && pezzoPrima !== '' && pezzoAdesso === ''
// Senza fotografia - scheda mai aperta da li' - non si inventa niente.
//
// QUELLO CHE QUESTA PROVA INCHIODA, in ordine di quanto vale:
//  1. IL CASO DEL TITOLARE, dai tasti veri: «Dal» al 1° luglio 2027 con
//     l'importo, «Fatto», e il riquadro COMPARE. Il testo intero carattere per
//     carattere, e il 2025 e il 2026 LETTI A VIDEO fermi a 4.538,00 € finche'
//     non si tocca un tasto: il riquadro avverte prima, non dopo.
//  2. I TRE TASTI, uno per contesto pulito, misurati a video:
//       «Vale dal 1° gennaio 2028» ...... 3.151 / 3.151 / 3.850,20 / 4.651
//       «Cambia l'importo di questa voce»  3.151 / 3.151 / 3.907,16 / 4.651
//       «Lascia stare» .................. niente, impronta del disco IDENTICA
//     E il controllo che dice che il riquadro AVVERTE E NON IMPEDISCE, che non
//     si da' per detto: dopo «Lascia stare» la data nuova resta nel campo e al
//     «Fatto» successivo cade dentro in silenzio (2026 a 3.151,00 €, nessun
//     riquadro la seconda volta, perche' la fotografia e' stata rifatta).
//  3. IL CONFINE, camminato: «Dal» a OGGI (15/06/2027) compare - l'uguale sta
//     dentro - e «Dal» a IERI compare come gia' nella v204, ma con la frase
//     giusta.
//  4. Le due date dell'orologio che ribaltano lo stacco: il 1° gennaio (quota
//     dell'anno tutta da fare) e il 20 ottobre (quota oltre l'80%, lo stacco e'
//     gia' l'anno prossimo). In tutt'e due «Vale dal 1° gennaio 2028».
//  5. «Dal» E «Al» tutt'e due nel futuro: ramo 3, e il tasto dello stacco c'e'
//     nel markup ma e' «hidden», non occupa un rettangolo e non risponde al
//     tocco - quello stacco verrebbe rifiutato.
//  6. PERIODO ROVESCIATO (dal 01/07/2027, al 01/05/2026): il riquadro compare,
//     e il tasto che salva viene RIFIUTATO - sul disco non cambia un byte.
//     E li' si incontra un difetto PREESISTENTE, trovato scrivendo questa prova
//     e DICHIARATO, NON CORRETTO: il rifiuto salva il disco ma non la memoria,
//     perche' leggiVociFisse() riscrive l'elenco prima che
//     salvaModificheVociFisse controlli le date. Al primo ridisegno (qui basta
//     cambiare anno con la tendina) a video compare 3.151,00 € dove sul disco
//     ci sono 4.538,00. Quel numero la prova LO STAMPA E NON LO PRETENDE:
//     pretenderlo inchioderebbe il difetto, e il giorno in cui qualcuno
//     rimette il controllo delle date prima della riscrittura la prova
//     accuserebbe la correzione. A essere preteso e' il disco: la prova
//     RICARICA LA PAGINA e verifica che riaperta l'app il numero torni giusto.
//     Non e' nato con la v205: fino alla v204 allo stesso punto ci si arrivava
//     da «Salva il budget» con le date rovesciate (misurato).
//  7. I TRE CASI IN CUI LA DOMANDA NON DEVE ARRIVARE: voce appena creata da
//     «+ Inserisci una voce», scheda senza fotografia, e voce che gli anni
//     chiusi non li copriva nemmeno prima (dal 01/09/2027 al 01/10/2027).
//     Senza questi tre, «compare sempre» passerebbe per una correzione.
//  8. La strada del gesto (la matita di un'altra voce) su un caso.
//  9. Le altezze a 320x568 e a 390 px.
// 10. Il riquadro del caso «uscita» a 320 px, di giorno e al buio: i tre
//     tasti dentro la scatola, in colonna, alti 44, i campi a 16 px e
//     contrasto 4,5 sulla frase nuova e su ogni etichetta. E' l'unico posto
//     dove la coda nuova e «Cambia l'importo di questa voce» si leggono
//     insieme, e un riquadro che compare solo dopo un tocco non lo
//     incontrano ne' sbordo.mjs ne' testScuro.mjs.
//
// GLI IMPORTI SI LEGGONO A VIDEO: il totale del budget e' il nodo «4.538,00 €
// nel 2027» della schermata Budget, e l'anno si cambia col menu a tendina vero
// («scelta-anno-spese»). Perche' la tendina offra il 2025 e il 2026 ci vuole
// almeno un movimento in quegli anni: due lavaggi da 10 €, che con le voci del
// budget non c'entrano niente e il totale non lo toccano (misurato: 4.538,00 €
// in tutt'e tre gli anni, come senza). Il 2028 la tendina non lo offre - non ha
// movimenti - e si legge con budgetAnno(), ed e' l'unico numero di questa prova
// che non viene dallo schermo.
//
// Orologio fermo al 15 giugno 2027 (Europe/Rome), tranne dove scritto.
// Chromium non e' Safari: le altezze valgono per il disegno, il tastierino, lo
// zoom al tocco e il modo in cui Safari disegna un <input type="date"> vanno
// visti sull'iPhone vero.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
// Di norma si prova l'app del repository. APP=/percorso/copia.html serve a una
// cosa sola: rimettere a mano il difetto in una COPIA di index.html e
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 500) : '')); }
};
const erroriJS = [];

// L'ARCHIVIO DEL TITOLARE, due voci «sempre»: 1.387 + 3.151 = 4.538,00 € in
// ogni anno, chiusi compresi. E' l'archivio su cui sono misurati tutti i numeri
// di questa prova, compresi quelli scritti qui sopra.
const VOCI = [
  { slug: 'assic', nome: 'Assicurazione auto', importo: 1387, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  { slug: 'radio', nome: 'Radio taxi',         importo: 3151, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
];
// Una voce che negli anni chiusi non entra ne' prima ne' dopo: serve al caso in
// cui la domanda NON deve arrivare.
const VOCE_FUTURA = { slug: 'abb', nome: 'Abbonamento parcheggi', importo: 60, unita: 'mese', tipo: 'scadenza', scadenza: '', dataInizio: '2027-09-01', dataFine: '' };
// Due movimenti negli anni chiusi, solo perche' la tendina degli anni li offra.
// La categoria non e' nessuna delle voci del budget: il totale non si muove.
const SPESE = [
  { id: 'lav25', data: '2025-05-10', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 10 },
  { id: 'lav26', data: '2026-05-10', tipo: 'USCITA', categoria: 'Lavaggio', metodo: 'Contanti', importo: 10 }
];

const b = await chromium.launch();

const apri = async ({ larghezza = 390, altezza = 1400, quando = '2027-06-15T10:00:00Z' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: larghezza, height: altezza }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(quando));
  p.on('pageerror', e => erroriJS.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP); await p.evaluate(() => localStorage.clear()); await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  return { p, ctx };
};

const semina = async (p, voci, anno = '2027') => {
  await p.evaluate(({ voci, spese, anno }) => {
    window.vociFisse = JSON.parse(JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse', JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse_avviato', '1');  // e' il valore che scrive l'app: 'si' si trasformerebbe in '1' alla prima apertura e l'impronta del disco cambierebbe da sola
    localStorage.setItem('taxi_apri_budget', '1');
    // Le proposte dal registro non c'entrano con questa prova e riempirebbero
    // la schermata.
    localStorage.setItem('taxi_budget_proposte_no', JSON.stringify(['carburante', 'inps-rate-fisse']));
    window.dailyRecords = JSON.parse(JSON.stringify(spese));
    localStorage.setItem('taxi_records', JSON.stringify(spese));
    window.shifts = []; window.scadenze = []; window.veicoli = [];
    window.annoScelto = anno; window.versioneDati = (window.versioneDati || 0) + 1;
    window.voceFissaInModifica = null; window.domandaQuandoVale = null;
    window.importoVocePrima = null; window.nomeVocePrima = null;
    window.dalVocePrima = null; window.alVocePrima = null;
    switchTab('categorie'); renderContent();
  }, { voci, spese: SPESE, anno });
  await p.waitForTimeout(400);
};

// La matita della voce, che e' il gesto vero. Le voci chiuse stanno nel
// pieghevole «Voci di altri anni»: si apre, se no il tasto c'e' ma nessun dito
// ci arriva.
const apriScheda = async (p, nome) => {
  const ci = await p.evaluate((n) => {
    const t = document.querySelector('[aria-label="Modifica ' + n + '"]');
    if (!t) return false;
    const det = t.closest('details');
    if (det) det.open = true;
    return true;
  }, nome);
  c(`c'e' la matita di «${nome}»`, ci);
  if (!ci) return false;
  await p.click(`[aria-label="Modifica ${nome}"]`);
  await p.waitForTimeout(350);
  return true;
};

const batti = async (p, slug, { importo, dal, al } = {}) => {
  if (importo !== undefined) await p.fill('#cf-imp-' + slug, importo);
  if (dal !== undefined) await p.fill('#cf-dal-' + slug, dal);
  if (al !== undefined) await p.fill('#cf-al-' + slug, al);
};
const premiFatto = async (p, slug) => {
  const scheda = p.locator(`xpath=//*[@id="cf-imp-${slug}"]/ancestor::div[contains(@class,'border-2')][1]`);
  await scheda.getByRole('button', { name: 'Fatto', exact: true }).click();
  await p.waitForTimeout(400);
};

// Il riquadro com'e' a video. Se non c'e' torna null e la prova tira dritto
// stampando tutti i «***» invece di morire al primo.
const domanda = (p, slug) => p.evaluate((s) => {
  const r = document.getElementById('cf-quando-' + s);
  if (!r || r.classList.contains('hidden')) return null;
  const visibile = (el) => !el.classList.contains('hidden') && el.getClientRects().length > 0;
  const bx = r.getBoundingClientRect();
  return {
    testo: String((document.getElementById('cf-quando-testo-' + s) || {}).textContent || '').replace(/\u00a0/g, ' '),
    tasti: [...r.querySelectorAll('button')].filter(visibile).map(t => ({
      id: t.id, testo: t.textContent.trim(),
      cima: Math.round(t.getBoundingClientRect().top), fondoY: Math.round(t.getBoundingClientRect().bottom)
    })),
    alto: Math.round(bx.height), cima: Math.round(bx.top), fondoY: Math.round(bx.bottom),
    barra: (() => { const n = document.getElementById('barra-basso'); return n ? Math.round(n.getBoundingClientRect().top) : null; })()
  };
}, slug);

// SI PREME UN TASTO DEL RIQUADRO, MA PRIMA SI GUARDA SE C'E'. Un «p.click»
// nudo su un tasto che non esiste non segna rosso: la prova MUORE in timeout
// dopo 30 secondi e tutto quello che veniva dopo non gira mai. E' gia'
// successo in questa famiglia di prove, ed e' il difetto piu' brutto che una
// prova possa avere. Qui il tasto si cerca come lo cerca un dito - esistere,
// non essere «hidden», occupare un rettangolo - si segna un «***» se non c'e',
// e si tira dritto.
const premiNelRiquadro = async (p, id, perche) => {
  const come = await p.evaluate((x) => {
    const t = document.getElementById(x);
    if (!t) return 'non c\'è nel DOM';
    if (t.classList.contains('hidden')) return 'c\'è ma è «hidden»';
    if (!t.getClientRects().length) return 'c\'è ma non occupa un rettangolo';
    return '';
  }, id);
  c(`si può premere «${id}»${perche ? ' (' + perche + ')' : ''}`, come === '', come);
  if (come !== '') return false;
  await p.click('#' + id);
  await p.waitForTimeout(700);
  return true;
};

// L'archivio al byte: «sul disco non cambia niente» si misura cosi'.
const impronta = (p) => p.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return JSON.stringify(o);
});

// IL TOTALE DEL BUDGET LETTO A VIDEO. L'anno si cambia col menu a tendina vero
// della schermata, non riscrivendo window.annoScelto: e' il gesto del titolare.
const aVideo = async (p, anno) => {
  const tendina = await p.evaluate(() => {
    const s = [...document.querySelectorAll('select[id^="scelta-anno-"]')].find(x => x.getClientRects().length);
    return s ? s.id : null;
  });
  if (!tendina) return '(nessuna tendina degli anni)';
  const offerto = await p.evaluate((x) => [...document.getElementById(x).options].map(o => o.value), tendina);
  if (!offerto.includes(String(anno))) return `(la tendina non offre il ${anno}: ${offerto.join(',')})`;
  await p.selectOption('#' + tendina, String(anno));
  await p.waitForTimeout(600);
  return await p.evaluate((a) => {
    const re = new RegExp('^([\\d.]+,\\d\\d) € nel ' + a + '$');
    let v = null;
    document.querySelectorAll('p,span,div').forEach(n => {
      if (n.children.length) return;
      const t = String(n.textContent || '').replace(/\u00a0/g, ' ').trim();
      const m = t.match(re);
      if (m) v = m[1];
    });
    return v;
  }, String(anno));
};
// Il 2028 la tendina non lo offre (non ha movimenti): e' l'unico numero che non
// viene dallo schermo, e si dichiara.
const budget = (p, anno) => p.evaluate((a) => Math.round(budgetAnno(a) * 100) / 100, anno);

// I TESTI INTERI, carattere per carattere. Sono tre perche' i rami del riquadro
// che si possono toccare spostando «Dal» nel futuro sono tre.
const CODA_USCITA = 'Negli anni chiusi questa voce non vale più niente: hai cambiato anche le date, e le date questi tasti non le decidono. Rimetti «Dal» e «Al» com\'erano.';
const CODA_V204 = 'Hai cambiato anche le date, e le date questi tasti non le decidono: gli anni chiusi si muovono lo stesso. Rimetti «Dal» e «Al» com\'erano.';
const TESTO_STACCO = '«Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Dal 1° gennaio 2028 vale 1.500,00 €. ' + CODA_USCITA;
const TESTO_DENTRO = '«Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Questa voce sta tutta dentro il 2027: non c\'è un 1° gennaio dove dividerla, quindi il nuovo importo vale su tutto il suo periodo e il conguaglio del 2027 cambia. ' + CODA_USCITA;
const TESTO_PASSATI = '«Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Questa voce vale solo su giorni già passati: cambiarle l\'importo cambia la previsione di quegli anni e il conguaglio che ne esce. ' + CODA_USCITA;

// Le parole che in questo caso sarebbero FALSE, tutte insieme: si pretende che
// non ce ne sia nemmeno una. Sono quattro e non cinque: «qualunque tasto» -
// che e' falso perche' «Lascia stare» non scrive niente, e sta fra i controlli
// di testDateCambiate - in tutta l'app non compare nemmeno una volta, quindi
// qui non misurerebbe niente. Una guardia che non puo' accendersi e' peggio di
// nessuna guardia: fa numero e non fa prova.
const bugie = (testo) => [
  ['«non si muovono»', /non si muovono/],
  ['«non si muove»', /non si muove/],
  ['«si muovono lo stesso»', /si muovono lo stesso/],
  ['«fino al ... resta ...»', /fino al \d\d\/\d\d\/\d{4} resta/]
].filter(([, re]) => re.test(testo)).map(([x]) => x);

// ============================================================
// 1. IL CASO DEL TITOLARE
//    15 giugno 2027, assicurazione «sempre» a 1.387: si porta a 1.500 e nella
//    stessa apertura si sposta «Dal» al 1° luglio 2027. Fino alla v204 il
//    riquadro non compariva e il 2025 e il 2026 calavano di 1.387 € in
//    silenzio.
// ============================================================
console.log('\n--- 1. il caso del titolare: «Dal» al 1° luglio 2027 ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  const prima = { a2025: await aVideo(p, '2025'), a2026: await aVideo(p, '2026'), a2027: await aVideo(p, '2027') };
  console.log('  prima, a video: ' + JSON.stringify(prima));
  c('di partenza il budget e\' 4.538,00 € in tutt\'e tre gli anni, letto a video',
    prima.a2025 === '4.538,00' && prima.a2026 === '4.538,00' && prima.a2027 === '4.538,00', prima);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + JSON.stringify(q && q.testo));
    // IL CONTROLLO CHE SI ACCENDE RIMETTENDO IL DIFETTO: nella v204 qui non
    // c'e' niente da leggere.
    c('IL RIQUADRO COMPARE (nella v204 non compariva affatto)', !!q, q);
    if (q) {
      c('il testo intero e\' questo, carattere per carattere',
        q.testo === TESTO_STACCO, { atteso: TESTO_STACCO, trovato: q.testo });
      c('e non contiene nessuna delle parole che qui sarebbero false',
        bugie(q.testo).length === 0, bugie(q.testo));
      c('la coda e\' quella del caso «uscita», e sta in fondo',
        q.testo.endsWith(CODA_USCITA), q.testo.slice(-200));
      c('e NON c\'e\' quella della v204, che qui direbbe una mezza verita\'',
        !q.testo.includes(CODA_V204), q.testo);
      c('i tasti sono tre', q.tasti.length === 3, q.tasti.map(t => t.testo));
      c('il primo dice «Vale dal 1° gennaio 2028»',
        (q.tasti[0] || {}).testo === 'Vale dal 1° gennaio 2028', q.tasti);
      c('quello di mezzo dice «Cambia l\'importo di questa voce», non «correggi anche gli anni chiusi»',
        (q.tasti[1] || {}).testo === "Cambia l'importo di questa voce", q.tasti);
      c('il terzo dice «Lascia stare»',
        (q.tasti[2] || {}).testo === 'Lascia stare', q.tasti);
    }
    // IL RIQUADRO AVVERTE PRIMA, NON DOPO: finche' non si tocca un tasto gli
    // anni chiusi sono ancora quelli di prima, letti a video.
    const fermi = { a2025: await aVideo(p, '2025'), a2026: await aVideo(p, '2026') };
    console.log('  col riquadro aperto, a video: ' + JSON.stringify(fermi));
    c('col riquadro aperto il 2025 e il 2026 sono ancora 4.538,00 €, letti a video',
      fermi.a2025 === '4.538,00' && fermi.a2026 === '4.538,00', fermi);
  }
  await ctx.close();
}

// ============================================================
// 2. I TRE TASTI, UNO PER CONTESTO PULITO
//    Ogni tasto riparte da un archivio nuovo: premuto uno, la voce e' cambiata
//    e il secondo non proverebbe piu' la stessa cosa.
// ============================================================
console.log('\n--- 2. i tre tasti, uno per contesto pulito ---');
const TASTI = [
  { id: 'stacco', etichetta: 'Vale dal 1° gennaio 2028',       a2025: '3.151,00', a2026: '3.151,00', a2027: '3.850,20', b2028: 4651 },
  { id: 'anche',  etichetta: "Cambia l'importo di questa voce", a2025: '3.151,00', a2026: '3.151,00', a2027: '3.907,16', b2028: 4651 },
  { id: 'niente', etichetta: 'Lascia stare',                   a2025: '4.538,00', a2026: '4.538,00', a2027: '4.538,00', b2028: 4538 }
];
for (const t of TASTI) {
  console.log(`\n  tasto «${t.etichetta}»`);
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  const impPrima = await impronta(p);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await premiFatto(p, 'assic');
    if (await premiNelRiquadro(p, 'cf-quando-' + t.id + '-assic', t.etichetta)) {
      // L'IMPRONTA SI PRENDE SUBITO, PRIMA DI LEGGERE A VIDEO: cambiare l'anno
      // con la tendina vera passa da cambiaAnno(), che sul disco il giorno e il
      // periodo scelti li riscrive. Sono i suoi, non quelli delle voci, ma
      // un'impronta e' un'impronta e il confronto al byte salterebbe.
      const impDopo = await impronta(p);
      const dopo = { a2025: await aVideo(p, '2025'), a2026: await aVideo(p, '2026'), a2027: await aVideo(p, '2027'), b2028: await budget(p, '2028') };
      console.log('  dopo, a video: ' + JSON.stringify(dopo));
      c(`«${t.etichetta}»: il 2025 a video dice ${t.a2025} €`, dopo.a2025 === t.a2025, dopo);
      c(`«${t.etichetta}»: il 2026 a video dice ${t.a2026} €`, dopo.a2026 === t.a2026, dopo);
      c(`«${t.etichetta}»: il 2027 a video dice ${t.a2027} €`, dopo.a2027 === t.a2027, dopo);
      c(`«${t.etichetta}»: il 2028 vale ${t.b2028} € (letto da budgetAnno, la tendina non offre il 2028)`,
        dopo.b2028 === t.b2028, dopo);
      // «Lascia stare» non scrive niente: si misura al byte, non si crede.
      const uguale = impDopo === impPrima;
      if (t.id === 'niente') {
        c('«Lascia stare»: sul disco non e\' cambiato NIENTE, impronta identica al byte', uguale);
      } else {
        c(`«${t.etichetta}»: il disco e' cambiato, come dev'essere`, !uguale);
      }
    }
  }
  await ctx.close();
}

// IL RIQUADRO AVVERTE E NON IMPEDISCE: si misura, non si da' per detto.
// Dopo «Lascia stare» l'importo torna quello di prima ma la DATA NUOVA resta
// nel campo, e al «Fatto» successivo entra in silenzio - la fotografia e'
// stata rifatta, quindi di date cambiate non ce ne sono piu'. E' il
// comportamento voluto (i tre tasti decidono dell'importo, non delle date), ma
// va scritto nero su bianco: chi legge «Lascia stare» non sta annullando le
// date.
console.log('\n  «Lascia stare» e poi «Fatto» di nuovo: la data cade dentro lo stesso');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await premiFatto(p, 'assic');
    if (await premiNelRiquadro(p, 'cf-quando-niente-assic', 'Lascia stare')) {
      const campi = await p.evaluate(() => ({
        importo: (document.getElementById('cf-imp-assic') || {}).value,
        dal: (document.getElementById('cf-dal-assic') || {}).value
      }));
      console.log('  nei campi: ' + JSON.stringify(campi));
      c('l\'importo nel campo e\' tornato 1387', campi.importo === '1387', campi);
      c('ma «Dal» nel campo e\' rimasto al 1° luglio 2027', campi.dal === '2027-07-01', campi);
      await premiFatto(p, 'assic');
      const q2 = await domanda(p, 'assic');
      c('al secondo «Fatto» il riquadro NON torna (la fotografia e\' stata rifatta)', !q2, q2);
      const dopo = { a2026: await aVideo(p, '2026'), a2027: await aVideo(p, '2027') };
      console.log('  dopo il secondo «Fatto», a video: ' + JSON.stringify(dopo));
      c('e il 2026 a video e\' calato lo stesso a 3.151,00 €: il riquadro avverte, non impedisce',
        dopo.a2026 === '3.151,00', dopo);
      c('col 2027 a 3.850,20 €, perche\' la voce vale solo da luglio', dopo.a2027 === '3.850,20', dopo);
    }
  }
  await ctx.close();
}

// ============================================================
// 3. IL CONFINE, CAMMINATO
//    «Dal» a OGGI e «Dal» a IERI. Il primo e' il caso nuovo - l'uguale sta
//    dentro, e un «>» al posto di un «>=» lo lascerebbe fuori - il secondo
//    usciva gia' nella v204, ma con la frase della v204.
// ============================================================
console.log('\n--- 3. «Dal» a oggi e «Dal» a ieri ---');
for (const [giorno, nota] of [['2027-06-15', 'oggi'], ['2027-06-14', 'ieri']]) {
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: giorno });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log(`  «Dal» = ${giorno} (${nota}): ` + JSON.stringify(q && q.testo));
    c(`«Dal» portato a ${nota} (${giorno}): il riquadro compare`, !!q, q);
    c(`«Dal» portato a ${nota}: il testo e' quello del caso «uscita», carattere per carattere`,
      !!q && q.testo === TESTO_STACCO, q && { atteso: TESTO_STACCO, trovato: q.testo });
  }
  await ctx.close();
}

// ============================================================
// 4. LE DUE DATE DELL'OROLOGIO CHE RIBALTANO LO STACCO
//    annoStaccoVoce() dice l'anno in corso finche' la quota trascorsa sta
//    sotto l'80%, poi l'anno prossimo: il primo giorno che ribalta e' il 19
//    ottobre. Con «Dal» spostato al 1° dicembre 2027, in tutt'e due i casi lo
//    stacco e' il 1° gennaio 2028 - nel primo perche' la voce nasce dopo il 1°
//    gennaio 2027, nel secondo perche' la quota e' gia' oltre.
// ============================================================
console.log('\n--- 4. il 1° gennaio e il 20 ottobre ---');
for (const [quando, nota] of [['2027-01-01T09:00:00Z', 'il 1° gennaio'], ['2027-10-20T09:00:00Z', 'il 20 ottobre']]) {
  const { p, ctx } = await apri({ quando });
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-12-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log(`  ${nota}: ` + JSON.stringify(q && q.testo));
    c(`${nota}: il riquadro compare`, !!q, q);
    c(`${nota}: il testo e' quello del caso «uscita», carattere per carattere`,
      !!q && q.testo === TESTO_STACCO, q && { atteso: TESTO_STACCO, trovato: q.testo });
    c(`${nota}: il tasto dello stacco dice «Vale dal 1° gennaio 2028»`,
      !!q && (q.tasti[0] || {}).testo === 'Vale dal 1° gennaio 2028', q && q.tasti);
  }
  await ctx.close();
}

// ============================================================
// 5. «DAL» E «AL» TUTT'E DUE NEL FUTURO
//    La voce nasce e muore dentro il 2027: non c'e' un 1° gennaio dove
//    dividerla, e il tasto dello stacco non deve offrirsi - sdoppiaVoceFissa
//    lo rifiuterebbe. Si cerca «hidden», non l'assenza: un tasto che il
//    markup contiene e che nessuno puo' premere e' la cosa da verificare.
// ============================================================
console.log('\n--- 5. «Dal» e «Al» tutt\'e due nel futuro ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01', al: '2027-12-20' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + JSON.stringify(q && q.testo));
    c('il riquadro compare', !!q, q);
    c('ed e\' il ramo della voce tutta dentro l\'anno, carattere per carattere',
      !!q && q.testo === TESTO_DENTRO, q && { atteso: TESTO_DENTRO, trovato: q.testo });
    c('i tasti visibili sono due', !!q && q.tasti.length === 2, q && q.tasti.map(t => t.testo));
    const st = await p.evaluate(() => {
      const t = document.getElementById('cf-quando-stacco-assic');
      return t ? { ci: true, hidden: t.classList.contains('hidden'), rettangoli: t.getClientRects().length, testo: t.textContent.trim() } : { ci: false };
    });
    console.log('  il tasto dello stacco: ' + JSON.stringify(st));
    c('il tasto dello stacco c\'e\' nel markup, come su ogni voce', st.ci, st);
    c('ma e\' «hidden», perche\' quello stacco verrebbe rifiutato', st.hidden === true, st);
    c('e non occupa nemmeno un rettangolo: a video non c\'e\'', st.rettangoli === 0, st);
    const primaDelTocco = await impronta(p);
    let premibile = true;
    try { await p.locator('#cf-quando-stacco-assic').click({ timeout: 1500 }); }
    catch (e) { premibile = false; }
    c('e NON risponde al tocco: premerlo non si puo\'', !premibile);
    c('e sul disco non e\' cambiato niente', (await impronta(p)) === primaDelTocco);
  }
  await ctx.close();
}

// ============================================================
// 6. IL PERIODO ROVESCIATO
//    «Dal» al 1° luglio 2027 e «Al» al 1° maggio 2026: un periodo che non
//    esiste. Il riquadro compare lo stesso - l'importo e' cambiato e gli anni
//    chiusi si svuotano - ma il salvataggio dev'essere RIFIUTATO, e sul disco
//    non deve cambiare un byte.
// ============================================================
console.log('\n--- 6. il periodo rovesciato ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  const impPrima = await impronta(p);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01', al: '2026-05-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + JSON.stringify(q && q.testo));
    c('il riquadro compare anche col periodo rovesciato', !!q, q);
    c('ed e\' il ramo dei giorni gia\' passati, carattere per carattere',
      !!q && q.testo === TESTO_PASSATI, q && { atteso: TESTO_PASSATI, trovato: q.testo });
    c('il tasto dello stacco non si vede: su un periodo rovesciato non c\'e\' niente da sdoppiare',
      !!q && !q.tasti.some(t => t.id === 'cf-quando-stacco-assic'), q && q.tasti.map(t => t.testo));
    if (await premiNelRiquadro(p, 'cf-quando-anche-assic', "Cambia l'importo di questa voce")) {
      const avviso = await p.evaluate(() => {
        const t = document.getElementById('toast');
        return t ? String(t.textContent || '').replace(/\s+/g, ' ').trim() : '(nessun avviso)';
      });
      console.log('  avviso: ' + JSON.stringify(avviso));
      c('l\'app avverte che la data finale viene prima di quella iniziale',
        avviso.includes('la data finale viene prima di quella iniziale'), avviso);
      c('e SUL DISCO NON E\' CAMBIATO UN BYTE: il salvataggio e\' stato rifiutato',
        (await impronta(p)) === impPrima);
      // E ADESSO IL PEZZO SCOMODO. Sul disco non e' cambiato niente, ma la
      // voce IN MEMORIA si', perche' leggiVociFisse() riscrive l'elenco PRIMA
      // che salvaModificheVociFisse controlli le date: il rifiuto arriva dopo.
      // Finche' la schermata non si ridisegna non si vede, ma al primo
      // ridisegno - qui lo fa la tendina degli anni, cioe' un gesto qualunque -
      // a video compare un budget che sul disco non c'e'. Difetto
      // PREESISTENTE (sulla v204 allo stesso punto ci si arriva da «Salva il
      // budget» col periodo rovesciato: misurato, disco pulito e memoria
      // sporca), non nato qui.
      // QUESTO NUMERO SI STAMPA E NON SI PRETENDE, ed e' una scelta precisa.
      // Un controllo che pretendesse «a video dice 3.151,00» inchioderebbe il
      // DIFETTO: il giorno in cui qualcuno mette il controllo delle date prima
      // della riscrittura, la prova si accenderebbe e accuserebbe la
      // correzione. E' lo stesso errore della v204 - una prova che pretende
      // quello che l'app fa invece di quello che deve fare - girato al
      // contrario. Si pretende la verita' del DISCO, qui sotto, col
      // ricaricamento; il valore a video si stampa accanto, come si fa con la
      // barra «barra-basso»: dichiarato e visibile, non preteso.
      const dopoIlRifiuto = await aVideo(p, '2027');
      console.log('  a video dopo il rifiuto, prima di riaprire: ' + JSON.stringify(dopoIlRifiuto)
        + (dopoIlRifiuto !== '4.538,00'
          ? '  (difetto preesistente, dichiarato e non corretto: sul disco ci sono 4.538,00 € - la memoria e\' sporca finche\' non si riapre)'
          : '  (la memoria e\' pulita: leggiVociFisse non riscrive piu\' prima di controllare le date)'));
      // «Basta riaprire l'app» non si dice: si fa. Si ricarica la pagina, che
      // i dati li ripesca dal disco, e il numero torna quello giusto.
      await p.reload();
      await p.waitForFunction(() => typeof window.switchTab === 'function');
      await p.evaluate(() => { switchTab('categorie'); renderContent(); });
      await p.waitForTimeout(500);
      const dopoRiapertura = await aVideo(p, '2027');
      console.log('  a video dopo aver riaperto l\'app: ' + JSON.stringify(dopoRiapertura));
      c('riaperta l\'app il 2027 torna 4.538,00 €: sul disco il rifiuto aveva tenuto',
        dopoRiapertura === '4.538,00', dopoRiapertura);
    }
  }
  await ctx.close();
}

// ============================================================
// 7. I TRE CASI IN CUI LA DOMANDA NON DEVE ARRIVARE
//    Senza questi tre, «il riquadro compare sempre» passerebbe per una
//    correzione: sono i controlli che tengono onesto il paletto nuovo.
// ============================================================
console.log('\n--- 7. i tre casi in cui la domanda NON deve arrivare ---');
{
  // a) Una voce appena creata: di previsione vecchia non ne ha nessuna.
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  await p.getByRole('button', { name: /Inserisci una voce/ }).click();
  await p.waitForTimeout(500);
  const nuovo = await p.evaluate(() => window.voceFissaInModifica);
  c('«+ Inserisci una voce» ha aperto una scheda nuova', !!nuovo, nuovo);
  if (nuovo) {
    await p.fill('#cf-nome-' + nuovo, 'Deposito attrezzi');
    await batti(p, nuovo, { importo: '100', dal: '2027-07-01' });
    await premiFatto(p, nuovo);
    const q = await domanda(p, nuovo);
    c('su una voce appena creata il riquadro NON compare', !q, q);
  }
  await ctx.close();
}
{
  // b) Nessuna fotografia: la scheda non e' stata aperta dalla matita (o
  //    un'istantanea l'ha azzerata). Senza il prima non si accusa nessuno.
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await p.evaluate(() => { window.dalVocePrima = null; window.alVocePrima = null; });
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    c('senza la fotografia delle date il riquadro NON compare', !q, q);
    // E LA MODIFICA SI SALVA LO STESSO, in silenzio: e' quello che faceva la
    // v204 dappertutto, e senza fotografia resta la cosa giusta - non si puo'
    // avvertire di un cambiamento che non si sa se c'e' stato. Il numero si
    // misura perche' «non compare» da solo non basta: se un giorno il riquadro
    // tornasse a comparire qui, sarebbe questo numero a dire che in cambio il
    // salvataggio si e' fermato.
    const senzaFoto = { a2026: await aVideo(p, '2026'), a2027: await aVideo(p, '2027') };
    console.log('  a video: ' + JSON.stringify(senzaFoto));
    c('e la modifica e\' entrata lo stesso: il 2026 a video dice 3.151,00 €',
      senzaFoto.a2026 === '3.151,00', senzaFoto);
  }
  await ctx.close();
}
{
  // c) Una voce che negli anni chiusi non entrava nemmeno prima: spostarle
  //    «Dal» dentro il futuro non svuota niente.
  const { p, ctx } = await apri({});
  await semina(p, VOCI.concat([VOCE_FUTURA]));
  if (await apriScheda(p, 'Abbonamento parcheggi')) {
    await batti(p, 'abb', { importo: '70', dal: '2027-10-01' });
    await premiFatto(p, 'abb');
    const q = await domanda(p, 'abb');
    c('su una voce che gli anni chiusi non li copriva nemmeno prima il riquadro NON compare', !q, q);
    const dopo = { a2025: await aVideo(p, '2025'), a2026: await aVideo(p, '2026') };
    console.log('  a video: ' + JSON.stringify(dopo));
    c('e infatti gli anni chiusi sono rimasti a 4.538,00 €, letti a video',
      dopo.a2025 === '4.538,00' && dopo.a2026 === '4.538,00', dopo);
    // E l'importo nuovo e' andato sul disco: la stessa ragione di sopra, il
    // riquadro che comparisse qui si mangerebbe il salvataggio.
    const sulDisco = await p.evaluate(() => {
      const v = JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]').find(x => x.slug === 'abb');
      return v ? { importo: v.importo, dal: v.dataInizio } : null;
    });
    console.log('  sul disco: ' + JSON.stringify(sulDisco));
    c('e la voce e\' stata salvata: 70 € dal 1° ottobre 2027',
      !!sulDisco && sulDisco.importo === 70 && sulDisco.dal === '2027-10-01', sulDisco);
  }
  await ctx.close();
}

// ============================================================
// 8. LA STRADA DEL GESTO
//    Il riquadro non esce solo da «Fatto»: esce anche quando si tocca la
//    matita di un'altra voce con le modifiche in sospeso. Li' il terzo tasto
//    si chiama «Lascia l'importo com'era», e il testo dev'essere lo stesso.
// ============================================================
console.log('\n--- 8. la strada del gesto (la matita di un\'altra voce) ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await p.click('[aria-label="Modifica Radio taxi"]');
    await p.waitForTimeout(600);
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + JSON.stringify(q && q.testo));
    c('dal gesto il riquadro compare', !!q, q);
    c('dal gesto il testo e\' identico a quello di «Fatto»',
      !!q && q.testo === TESTO_STACCO, q && { atteso: TESTO_STACCO, trovato: q.testo });
    c('e il terzo tasto dice «Lascia l\'importo com\'era»',
      !!q && (q.tasti[q.tasti.length - 1] || {}).testo === "Lascia l'importo com'era", q && q.tasti.map(t => t.testo));
    c('mentre quello di mezzo dice «Cambia l\'importo di questa voce»',
      !!q && (q.tasti[1] || {}).testo === "Cambia l'importo di questa voce", q && q.tasti.map(t => t.testo));
  }
  await ctx.close();
}

// ============================================================
// 9. LE ALTEZZE
//    A 320x568 (l'iPhone SE di prima generazione) e a 390 px (l'iPhone del
//    titolare). La coda nuova e' 12 caratteri piu' lunga di quella della v204,
//    ma dal ramo dello stacco cade «; fino al 31/12/2027 resta 1.387,00 €»:
//    MISURATO a 320 px, da «Fatto», 532 → 466 px.
//    ATTENZIONE A COSA QUESTA MISURA NON DICE: «dentro lo schermo» e' la
//    finestra, non la barra fissa «barra-basso», che a 320x568 comincia a 503
//    px. Difetto PREESISTENTE e dichiarato: si misura e si stampa lo stesso.
// ============================================================
console.log('\n--- 9. le altezze a 320x568 e a 390 px ---');
const MISURE = [
  { nome: 'lo stacco da venire («Dal» al 1° luglio 2027)', batti: { importo: '1500', dal: '2027-07-01' }, tetti: { 320: 466, 390: 380 }, tasti: 3 },
  { nome: 'tutta dentro l\'anno («Dal» e «Al» nel futuro)', batti: { importo: '1500', dal: '2027-07-01', al: '2027-12-20' }, tetti: { 320: 504, 390: 416 }, tasti: 2 },
  { nome: 'i giorni gia\' passati (periodo rovesciato)', batti: { importo: '1500', dal: '2027-07-01', al: '2026-05-01' }, tetti: { 320: 482, 390: 394 }, tasti: 2 }
];
for (const larghezza of [320, 390]) {
  const altezza = larghezza === 320 ? 568 : 844;
  console.log(`\n  a ${larghezza}x${altezza}`);
  const { p, ctx } = await apri({ larghezza, altezza });
  for (const m of MISURE) {
    await semina(p, VOCI);
    if (!(await apriScheda(p, 'Assicurazione auto'))) continue;
    await batti(p, 'assic', m.batti);
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    if (!q) { c(`a ${larghezza} px «${m.nome}»: il riquadro compare`, false); continue; }
    const fuori = Math.max(0, -q.cima) + Math.max(0, q.fondoY - altezza);
    console.log(`  ${m.nome}: alto ${q.alto} · da ${q.cima} a ${q.fondoY} · ${fuori} px fuori · barra a ${q.barra} · `
      + JSON.stringify(q.tasti.map(t => [t.testo, t.cima, t.fondoY])));
    c(`a ${larghezza} px «${m.nome}» e' alto ${q.alto} px, non piu' di ${m.tetti[larghezza]}`,
      q.alto <= m.tetti[larghezza], q.alto);
    c(`a ${larghezza}x${altezza} «${m.nome}» sta tutto dentro lo schermo`,
      q.cima >= 0 && q.fondoY <= altezza, { cima: q.cima, fondoY: q.fondoY, alto: q.alto });
    // QUELLO CHE CONTA DAVVERO: i bersagli, cioe' le parole della decisione.
    c(`a ${larghezza} px i ${m.tasti} tasti di «${m.nome}» stanno tutti dentro lo schermo`,
      q.tasti.length === m.tasti && q.tasti.every(t => t.cima >= 0 && t.fondoY <= altezza),
      q.tasti.map(t => [t.testo, t.cima, t.fondoY]));
    const sottoLaBarra = q.tasti.filter(t => q.barra !== null && t.fondoY > q.barra).map(t => t.testo);
    if (sottoLaBarra.length) console.log('    (difetto preesistente, non corretto qui: sotto la barra ' + JSON.stringify(sottoLaBarra) + ')');
  }
  await ctx.close();
}

// ============================================================
// 10. IL RIQUADRO DEL CASO «USCITA» A 320 PX, DI GIORNO E AL BUIO
//     Il riquadro compare solo dopo aver cambiato un importo: nessuna delle
//     prove che girano la pagina da sole lo incontra mai, e questo e' l'unico
//     caso in cui si leggono la coda nuova e l'etichetta «Cambia l'importo di
//     questa voce» insieme. Le classi sono quelle di sempre, ma una frase
//     nuova dentro una scatola stretta e' esattamente il posto dove un testo
//     sborda: si misura invece di darlo per fatto.
// ============================================================
console.log('\n--- 10. il riquadro a 320 px, chiaro e scuro ---');
const luminanza = (rgb) => {
  const v = rgb.map(x => { const q = x / 255; return q <= 0.03928 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrasto = (a, b2) => {
  const l1 = luminanza(a), l2 = luminanza(b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
for (const tema of ['chiaro', 'scuro']) {
  const { p, ctx } = await apri({ larghezza: 320, altezza: 568 });
  await p.evaluate((t) => {
    localStorage.setItem('taxi_tema', t);
    document.documentElement.setAttribute('data-tema', t);
  }, tema);
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2027-07-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    if (!q) { c(`${tema}: il riquadro compare, se no non c'e' niente da misurare`, false); await ctx.close(); continue; }
    const m = await p.evaluate(() => {
      const r = document.getElementById('cf-quando-assic');
      const box = r.getBoundingClientRect();
      // Il fondo vero su cui una scritta e' disegnata: il primo antenato che
      // non sia trasparente. Misurare contro «rgba(0,0,0,0)» non vuol dire niente.
      const fondo = (el) => {
        for (let x = el; x; x = x.parentElement) {
          const col = getComputedStyle(x).backgroundColor;
          const n = col.match(/[\d.]+/g);
          if (n && (n.length < 4 || parseFloat(n[3]) > 0.5)) return n.slice(0, 3).map(Number);
        }
        return [255, 255, 255];
      };
      const rgb = (t) => (String(t).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const testo = document.getElementById('cf-quando-testo-assic');
      return {
        larghezzaBox: Math.round(box.width),
        tasti: [...r.querySelectorAll('button')].filter(t => !t.classList.contains('hidden') && t.getClientRects().length).map(t => {
          const b3 = t.getBoundingClientRect();
          return {
            testo: t.textContent.trim().slice(0, 24),
            alto: Math.round(b3.height), largo: Math.round(b3.width),
            sbordo: Math.round(b3.right - box.right),
            cima: Math.round(b3.top), fondoY: Math.round(b3.bottom),
            contrasto: [rgb(getComputedStyle(t).color), fondo(t)]
          };
        }),
        domanda: { contrasto: [rgb(getComputedStyle(testo).color), fondo(testo)], corpo: parseFloat(getComputedStyle(testo).fontSize) },
        // Sotto i 16 px Safari ingrandisce la pagina al tocco.
        campi: [...document.querySelectorAll('#cf-nome-assic, #cf-imp-assic, #cf-dal-assic, #cf-al-assic')]
          .map(e => parseFloat(getComputedStyle(e).fontSize))
      };
    });
    console.log(`  ${tema}: ` + JSON.stringify(m.tasti.map(t => `${t.testo} ${t.largo}x${t.alto}`)));
    c(`${tema}, 320 px: i tre tasti stanno dentro il riquadro`,
      m.tasti.length === 3 && m.tasti.every(t => t.sbordo <= 1 && t.largo <= m.larghezzaBox), m.tasti);
    c(`${tema}, 320 px: stanno in colonna, uno sotto l'altro`,
      m.tasti.slice(1).every((t, i) => t.cima >= m.tasti[i].fondoY - 1), m.tasti.map(t => [t.cima, t.fondoY]));
    c(`${tema}, 320 px: si toccano comodi, alti almeno 44`,
      m.tasti.every(t => t.alto >= 44), m.tasti.map(t => t.alto));
    c(`${tema}: i campi della voce restano a 16 px`, m.campi.every(x => x >= 16), m.campi);
    c(`${tema}: la frase nuova si legge (contrasto ≥ 4,5)`,
      contrasto(m.domanda.contrasto[0], m.domanda.contrasto[1]) >= 4.5,
      { c: contrasto(m.domanda.contrasto[0], m.domanda.contrasto[1]).toFixed(2), col: m.domanda.contrasto });
    m.tasti.forEach(t => {
      c(`${tema}: «${t.testo}…» si legge (contrasto ≥ 4,5)`,
        contrasto(t.contrasto[0], t.contrasto[1]) >= 4.5,
        { c: contrasto(t.contrasto[0], t.contrasto[1]).toFixed(2), col: t.contrasto });
    });
  }
  await ctx.close();
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
