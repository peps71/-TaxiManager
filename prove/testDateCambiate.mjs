// SE CAMBI ANCHE LE DATE, IL RIQUADRO NON PUO' PROMETTERE CHE GLI ANNI CHIUSI
// NON SI MUOVONO
// Difetto PREESISTENTE: c'e' dalla v201, quindi era gia' pubblicato. Trovato in
// revisione e corretto DENTRO la v204, con l'autorizzazione del titolare - la
// versione non cambia, percio' «v204» qui vuol dire due cose, e dove serve si
// scrive «v204 pubblicata (d7303bc)» per l'app di prima.
//
// La domanda «da quando vale questo importo» esiste per una promessa sola: che
// il conguaglio degli anni gia' chiusi - quello che il commercialista ha
// davanti - non si muova. I tre tasti del riquadro pero' decidono SOLO
// DELL'IMPORTO: «Dal» e «Al» li salva comunque leggiVociFisse(), da cui passano
// sia salvaModificheVociFisse sia sdoppiaVoceFissa. Cambiando le date nella
// stessa apertura, quindi, gli anni chiusi si muovevano lo stesso - e il
// riquadro, nella riga sotto, continuava a giurare di no.
// Misurato: assicurazione «sempre» a 1.387, «Dal» spostato al 1° giugno 2026 e
// importo a 1.500 → budgetAnno('2026') passa da 1.387,00 a 813,20 (sette mesi
// su dodici). IL NUMERO E' GIUSTO - il titolare ha appena detto che la voce
// comincia a giugno - e non si tocca: sbagliata era solo la frase.
//
// Adesso, quando le date nei campi differiscono da quelle FOTOGRAFATE
// all'apertura della scheda (window.dalVocePrima / alVocePrima) e il tratto che
// cade negli anni chiusi cambia davvero (pezzoNegliAnniChiusi), in coda a tutti
// e quattro i rami del testo si legge:
//   «Hai cambiato anche le date, e le date questi tasti non le decidono: gli
//    anni chiusi si muovono lo stesso. Rimetti «Dal» e «Al» com'erano.»
// e nei due rami dello stacco la rassicurazione cambia oggetto («Negli anni
// chiusi resta 1.387,00 €»), cosi' a video il verbo «muoversi» compare una
// volta sola e non in due versi opposti.
//
// QUELLO CHE QUESTA PROVA INCHIODA, in ordine di quanto vale:
//  3. LA NON-REGRESSIONE, che e' il controllo piu' importante: con le date
//     FERME i quattro testi sono identici CARATTERE PER CARATTERE a quelli
//     della v204 PUBBLICATA (d7303bc). Il caso di tutti i giorni e' «cambio solo una cifra», e una
//     modifica al testo del riquadro non deve averlo toccato.
//  1. Niente contraddizione, meccanicamente: con le date cambiate il testo non
//     contiene ne' «non si muovono» ne' «non si muove», in nessuno dei quattro
//     rami; e la frase nuova c'e' in tutti e quattro.
//     E NON dice «qualunque tasto»: «Lascia stare» non scrive niente sul disco,
//     quindi quella parola sarebbe falsa nell'istante in cui la si legge.
//  2. La misura al posto delle parole: con le date cambiate «Lascia stare»
//     lascia il 2026 a 1.387 e NON SCRIVE NIENTE sul disco (impronta al byte),
//     ma la data nuova resta nel campo e cade dentro al salvataggio successivo.
//  4. IL FALSO POSITIVO che la fotografia esiste per evitare:
//     applicaSnapshotArchivio aggiorna la voce in memoria anche a scheda
//     aperta, mentre i campi a video restano quelli battuti (li difende
//     formConDatiNonSalvati, la voce in memoria no). Chiamandolo con la scheda
//     aperta e le date NON toccate la frase non deve comparire, se no l'app
//     accusa il titolare di aver cambiato una data che non ha toccato. E' il
//     terzo inganno della stessa famiglia su questa scheda: prima l'importo
//     (v201), poi la promessa falsa, ora questo.
//  5. Il periodo che si allarga sul passato: «Dal» da 2027-01-01 a 2020-01-01,
//     la frase c'e', e dopo il tasto budgetAnno('2025') e budgetAnno('2026')
//     passano da 0 a 1.387. Senza la frase, quel salto arriverebbe muto.
//  6. Date cambiate ma nessun anno chiuso in ballo - dentro l'anno in corso, o
//     solo «Al» spostato dentro l'anno: nessuna frase in piu'. La frase deve
//     comparire quando serve, non ogni volta che si tocca una data.
//  4bis. LA DATA STORTA IN ARCHIVIO: con `dataInizio: 'abc'` il campo «Dal» a
//     video e' vuoto, quindi la fotografia dev'essere vuota anche lei e la coda
//     NON deve comparire su chi ha toccato solo l'importo («rimetti la data
//     com'era» su un campo gia' vuoto non e' nemmeno eseguibile). E si misura
//     il SILENZIO che resta: salvando, 'abc' diventa '' e la voce si prende
//     tutti gli anni chiusi - budgetAnno('2026') da 3.169,00 a 4.556,00, i
//     1.387 interi - mentre il riquadro ha appena promesso di no. Archivio corrotto, non una
//     strada normale: difetto dichiarato e NON corretto.
//  7. Che la fotografia non sporchi la voce dopo: aperta una voce con le date,
//     cambiate, «Lascia stare», aperta un'altra voce senza date → niente frase.
//  8. Le altezze a 320 px e lo schermo da 320x568, misurate: nessuno dei
//     quattro rami oltre i 534 px.
//
// Orologio fermo al 15 giugno 2027 (Europe/Rome): e' l'unica data in cui i
// quattro rami esistono tutti insieme (lo stacco dell'anno in corso e' gia'
// passato, e una voce nata a marzo 2027 si stacca ancora al 2028).
// Chromium non e' Safari: le altezze valgono per il disegno, il tastierino e lo
// zoom di Safari vanno visti sull'iPhone vero.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 500) : '')); }
};
const erroriJS = [];

// L'archivio: una voce «sempre» da sdoppiare, una seconda che serve da bersaglio
// al gesto (la matita di un'altra voce), una nata dentro l'anno in corso, una
// che nasce e muore dentro l'anno in corso e una gia' finita in un anno chiuso.
const VOCI = [
  { slug: 'assic',    nome: 'Assicurazione auto',    importo: 1387,  unita: 'anno',  tipo: 'scadenza', scadenza: '', dataInizio: '',           dataFine: '' },
  { slug: 'radio',    nome: 'Radio taxi',            importo: 3151,  unita: 'anno',  tipo: 'scadenza', scadenza: '', dataInizio: '',           dataFine: '' },
  { slug: 'abb',      nome: 'Abbonamento parcheggi', importo: 60,    unita: 'mese',  tipo: 'scadenza', scadenza: '', dataInizio: '2027-03-01', dataFine: '' },
  { slug: 'abbfin',   nome: 'Posteggio coperto',     importo: 60,    unita: 'mese',  tipo: 'scadenza', scadenza: '', dataInizio: '2027-03-01', dataFine: '2027-10-31' },
  { slug: 'telepass', nome: 'Telepass',              importo: 3,     unita: 'mese',  tipo: 'scadenza', scadenza: '', dataInizio: '',           dataFine: '2026-06-30' }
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

const semina = async (p, voci) => {
  await p.evaluate((voci) => {
    window.vociFisse = JSON.parse(JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse', JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_apri_budget', '1');
    // Le proposte dal registro non c'entrano con questa prova e riempirebbero
    // la schermata.
    localStorage.setItem('taxi_budget_proposte_no', JSON.stringify(['carburante', 'inps-rate-fisse']));
    window.dailyRecords = []; localStorage.setItem('taxi_records', '[]');
    window.shifts = []; window.scadenze = []; window.veicoli = [];
    window.annoScelto = '2027'; window.versioneDati = (window.versioneDati || 0) + 1;
    window.voceFissaInModifica = null; window.domandaQuandoVale = null;
    window.importoVocePrima = null; window.nomeVocePrima = null;
    window.dalVocePrima = null; window.alVocePrima = null;
    switchTab('categorie'); renderContent();
  }, voci);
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

// Importo e date si battono nei campi veri e si conferma con «Fatto», il tasto
// della scheda: e' da li' che il titolare passa.
const batti = async (p, slug, { importo, dal, al }) => {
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

// L'archivio al byte: «sul disco non cambia niente» si misura cosi'.
const impronta = (p) => p.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return JSON.stringify(o);
});
const budget = (p, anno) => p.evaluate((a) => Math.round(budgetAnno(a) * 100) / 100, anno);
const rigaConguaglio = (p, anno, slug) => p.evaluate(({ a, s }) => {
  const r = (conguaglioAnno(a).righe || []).find(x => x.slug === s);
  return r ? Math.round(r.budget * 100) / 100 : null;
}, { a: anno, s: slug });

// I QUATTRO RAMI, e come si arriva a ognuno con le date cambiate.
// Lo stacco non si sceglie: lo decide annoStaccoDellaVoce sulle date che stanno
// nei campi ADESSO, percio' ogni ramo nasce da una combinazione precisa.
const RAMI = [
  { nome: '1. stacco gia\' passato («Vale su tutto il 2027»)',
    slug: 'assic', nomeVoce: 'Assicurazione auto', batti: { importo: '1500', dal: '2026-06-01' },
    segno: 'Il 1° gennaio 2027 è già passato', tastoStacco: 'Vale su tutto il 2027' },
  { nome: '2. stacco ancora da venire («Vale dal 1° gennaio 2028»)',
    slug: 'assic', nomeVoce: 'Assicurazione auto', batti: { importo: '1500', dal: '2027-03-01' },
    segno: 'Dal 1° gennaio 2028 vale 1.500,00 €', tastoStacco: 'Vale dal 1° gennaio 2028' },
  { nome: '3. tutta dentro l\'anno in corso (nessuno stacco)',
    slug: 'assic', nomeVoce: 'Assicurazione auto', batti: { importo: '1500', dal: '2027-03-01', al: '2027-10-31' },
    segno: 'Questa voce sta tutta dentro il 2027', tastoStacco: null },
  { nome: '4. solo su giorni gia\' passati',
    slug: 'telepass', nomeVoce: 'Telepass', batti: { importo: '5', al: '2026-08-31' },
    segno: 'Questa voce vale solo su giorni già passati', tastoStacco: null }
];
const CODA = 'Hai cambiato anche le date, e le date questi tasti non le decidono: gli anni chiusi si muovono lo stesso. Rimetti «Dal» e «Al» com\'erano.';

// ============================================================
// 1. I QUATTRO RAMI CON LE DATE CAMBIATE
//    Nessuna contraddizione, la frase c'e', e niente «qualunque tasto».
// ============================================================
console.log('\n--- 1. i quattro rami con le date cambiate ---');
{
  const { p, ctx } = await apri({});
  for (const ramo of RAMI) {
    console.log(`\n  ${ramo.nome}`);
    await semina(p, VOCI);
    if (!(await apriScheda(p, ramo.nomeVoce))) continue;
    await batti(p, ramo.slug, ramo.batti);
    await premiFatto(p, ramo.slug);
    const q = await domanda(p, ramo.slug);
    console.log('  testo: ' + (q && q.testo));
    c(`${ramo.nome}: il riquadro compare`, !!q, q);
    if (!q) continue;
    c(`${ramo.nome}: e' proprio questo ramo («${ramo.segno}»)`,
      q.testo.includes(ramo.segno), q.testo);
    // IL CONTROLLO MECCANICO: la contraddizione non si puo' nemmeno scrivere.
    c(`${ramo.nome}: NIENTE «non si muovono» ne' «non si muove» nel testo`,
      !/non si muovono/.test(q.testo) && !/non si muove/.test(q.testo), q.testo);
    c(`${ramo.nome}: la frase c'e', parola per parola`,
      q.testo.includes('gli anni chiusi si muovono lo stesso'), q.testo);
    c(`${ramo.nome}: e dice anche come tornare indietro`,
      q.testo.includes('Rimetti «Dal» e «Al» com\'erano'), q.testo);
    c(`${ramo.nome}: la coda e' esattamente quella, e sta in fondo`,
      q.testo.endsWith(CODA), q.testo.slice(-200));
    // LA TRAPPOLA: «qualunque tasto» sarebbe falso. «Lascia stare» non scrive
    // niente sul disco - si misura nella sezione 2 - quindi in quel caso gli
    // anni chiusi NON si muovono affatto, e la parola mentirebbe subito.
    c(`${ramo.nome}: non dice «qualunque tasto», che sarebbe falso con «Lascia stare»`,
      !/qualunque tasto/.test(q.testo), q.testo);
    // Il tasto dello stacco: c'e' quando c'e' uno stacco, e dice l'anno giusto.
    const stacco = q.tasti.find(t => t.id === 'cf-quando-stacco-' + ramo.slug);
    c(`${ramo.nome}: il tasto dello stacco ${ramo.tastoStacco ? 'dice «' + ramo.tastoStacco + '»' : 'non si vede'}`,
      ramo.tastoStacco ? (!!stacco && stacco.testo === ramo.tastoStacco) : !stacco, q.tasti);
  }
  await ctx.close();
}

// ============================================================
// 2. LA MISURA AL POSTO DELLE PAROLE
//    Con le date cambiate «Lascia stare» non scrive niente: il 2026 resta a
//    1.387. Ma la data nuova resta nel campo, e il salvataggio successivo se la
//    porta dentro - ed e' per questo che il riquadro dice «Rimetti «Dal» e
//    «Al» com'erano» invece di far finta di niente.
// ============================================================
console.log('\n--- 2. «Lascia stare» non scrive niente, ma la data resta nel campo ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  const prima2026 = await rigaConguaglio(p, '2026', 'assic');
  const primaTotale = await budget(p, '2026');
  c('all\'inizio nel 2026 l\'assicurazione vale 1.387,00 €', prima2026 === 1387, prima2026);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2026-06-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    c('il riquadro avverte che le date muovono gli anni chiusi',
      !!q && q.testo.includes('gli anni chiusi si muovono lo stesso'), q && q.testo);
    const discoPrima = await impronta(p);
    await p.click('#cf-quando-niente-assic');
    await p.waitForTimeout(500);
    c('«Lascia stare» NON SCRIVE NIENTE sul disco, nemmeno un byte',
      (await impronta(p)) === discoPrima);
    c('e il 2026 resta a 1.387,00 €', (await rigaConguaglio(p, '2026', 'assic')) === 1387,
      await rigaConguaglio(p, '2026', 'assic'));
    c('e con lui il budget 2026 per intero', (await budget(p, '2026')) === primaTotale, await budget(p, '2026'));
    const campi = await p.evaluate(() => [document.getElementById('cf-imp-assic').value,
                                          document.getElementById('cf-dal-assic').value]);
    console.log('  campi dopo «Lascia stare»: ' + JSON.stringify(campi));
    c('l\'importo torna a 1.387 nel campo', campi[0] === '1387', campi);
    c('MA LA DATA NUOVA RESTA NEL CAMPO: e\' questo che la frase avverte',
      campi[1] === '2026-06-01', campi);
    // Il salvataggio successivo se la porta dentro: 1.387 su 214 giorni (dal 1°
    // giugno al 31 dicembre) fanno 813,20 nel 2026.
    await premiFatto(p, 'assic');
    const dopo = await rigaConguaglio(p, '2026', 'assic');
    console.log('  2026 dopo il salvataggio successivo: ' + dopo);
    c('e il salvataggio successivo muove il 2026 per davvero (813,20 €, sette mesi su dodici)',
      dopo === 813.2, dopo);
    c('il numero e\' GIUSTO: la voce comincia il 01/06/2026, e sul disco c\'e\' quella data',
      (await p.evaluate(() => (JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]')
        .find(v => v.slug === 'assic') || {}).dataInizio)) === '2026-06-01');
  }
  await ctx.close();
}

// ============================================================
// 3. LA NON-REGRESSIONE: CON LE DATE FERME, I TESTI DELLA v204
//    E' il controllo che vale di piu'. Il caso di tutti i giorni e' «cambio
//    solo una cifra»: li' la promessa e' vera, e il testo dev'essere ancora
//    quello di prima lettera per lettera - virgole, punto e virgola e spazi
//    compresi. Le quattro stringhe sono state lette dalla v204 PUBBLICATA
//    (git show d7303bc:index.html) con lo stesso archivio e lo stesso
//    orologio, e riscritte qui a mano.
// ============================================================
console.log('\n--- 3. con le date FERME, i quattro testi della v204 carattere per carattere ---');
const FERMI = [
  { nome: 'stacco gia\' passato', slug: 'assic', nomeVoce: 'Assicurazione auto', importo: '1500',
    atteso: '«Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Il 1° gennaio 2027 è già passato: 1.500,00 € vale su tutto il 2027, giorni già fatti compresi, e il conguaglio del 2027 cambia. Fino al 31/12/2026 resta 1.387,00 €, e gli anni chiusi non si muovono.' },
  { nome: 'stacco ancora da venire', slug: 'abb', nomeVoce: 'Abbonamento parcheggi', importo: '70',
    atteso: '«Abbonamento parcheggi»: da 60,00 € a 70,00 €. Dal 1° gennaio 2028 vale 70,00 €; fino al 31/12/2027 resta 60,00 €, e il conguaglio degli anni già passati non si muove.' },
  { nome: 'tutta dentro l\'anno in corso', slug: 'abbfin', nomeVoce: 'Posteggio coperto', importo: '70',
    atteso: '«Posteggio coperto»: da 60,00 € a 70,00 €. Questa voce sta tutta dentro il 2027: non c\'è un 1° gennaio dove dividerla, quindi il nuovo importo vale su tutto il suo periodo e il conguaglio del 2027 cambia.' },
  { nome: 'solo su giorni gia\' passati', slug: 'telepass', nomeVoce: 'Telepass', importo: '5',
    atteso: '«Telepass»: da 3,00 € a 5,00 €. Questa voce vale solo su giorni già passati: cambiarle l\'importo cambia la previsione di quegli anni e il conguaglio che ne esce.' }
];
{
  const { p, ctx } = await apri({});
  for (const caso of FERMI) {
    await semina(p, VOCI);
    if (!(await apriScheda(p, caso.nomeVoce))) continue;
    await batti(p, caso.slug, { importo: caso.importo });
    await premiFatto(p, caso.slug);
    const q = await domanda(p, caso.slug);
    console.log(`  ${caso.nome}: ` + (q && q.testo));
    c(`date ferme, ${caso.nome}: il testo e' IDENTICO CARATTERE PER CARATTERE alla v204 pubblicata`,
      !!q && q.testo === caso.atteso, q && { atteso: caso.atteso, trovato: q.testo });
    c(`date ferme, ${caso.nome}: nessuna coda sulle date, che nessuno ha toccato`,
      !!q && !q.testo.includes('Hai cambiato anche le date'), q && q.testo);
  }
  await ctx.close();
}

// ============================================================
// 4. IL FALSO POSITIVO CHE LA FOTOGRAFIA ESISTE PER EVITARE
//    applicaSnapshotArchivio riscrive la voce in memoria anche a scheda aperta
//    (i campi a video li difende formConDatiNonSalvati, la voce no). Se il
//    confronto leggesse le date dalla voce invece che dalla fotografia presa
//    all'apertura, il riquadro accuserebbe il titolare di aver cambiato una
//    data che non ha mai toccato - ed e' il terzo inganno di questa scheda
//    sulla stessa famiglia di difetti.
// ============================================================
console.log('\n--- 4. l\'istantanea dal Cloud a scheda aperta non deve accusare nessuno ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500' });   // SOLO l'importo: le date non si toccano
    const esito = await p.evaluate(async () => {
      // Le stesse opzioni con cui l'app ascolta l'archivio delle voci di budget
      // (nome, chiave, campoId: 'slug', maiVuoto). Di Firebase qui non c'e'
      // niente: arriva un elenco, si guarda cosa ne fa l'app.
      const dalCloud = (window.vociFisse || []).map(v => Object.assign({}, v,
        v.slug === 'assic' ? { dataInizio: '2020-01-01' } : {}));
      const r = await window.applicaSnapshotArchivio(
        { nome: 'vociFisse', chiave: 'taxi_voci_fisse', etichetta: 'Voci Fisse', campoId: 'slug', maiVuoto: true, conNav: false },
        dalCloud, false, async () => {}, false, null);
      return { esito: r,
               voceInMemoria: ((window.vociFisse || []).find(v => v.slug === 'assic') || {}).dataInizio,
               campi: [document.getElementById('cf-imp-assic').value, document.getElementById('cf-dal-assic').value],
               fotografia: [window.dalVocePrima, window.alVocePrima] };
    });
    console.log('  ' + JSON.stringify(esito));
    c('l\'istantanea arriva e la scheda resta aperta («inAttesa»)', esito.esito === 'inAttesa', esito);
    c('la voce IN MEMORIA e\' stata riscritta dal Cloud (dataInizio 2020-01-01)',
      esito.voceInMemoria === '2020-01-01', esito);
    c('ma i campi a video restano quelli battuti: «Dal» e\' ancora vuoto', esito.campi[1] === '', esito);
    c('e la fotografia presa all\'apertura non si e\' mossa', esito.fotografia[0] === '' && esito.fotografia[1] === '', esito);
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    c('il riquadro compare lo stesso (l\'importo e\' cambiato davvero)', !!q, q);
    c('LA FRASE SULLE DATE NON C\'E\': nessuno ha toccato una data',
      !!q && !q.testo.includes('Hai cambiato anche le date'), q && q.testo);
    c('e torna la promessa di sempre, che qui e\' vera',
      !!q && /gli anni chiusi non si muovono/.test(q.testo), q && q.testo);
  }
  await ctx.close();
}

// ============================================================
// 4bis. LA DATA STORTA IN ARCHIVIO, E IL SILENZIO CHE RESTA
//    Un <input type="date"> con dentro una data illeggibile mostra VUOTO: con
//    `dataInizio: 'abc'` il campo «Dal» a video e' vuoto e il titolare, che
//    tocca solo l'importo, non ha cambiato nessuna data. Fotografando la voce
//    com'e' in archivio la coda compariva lo stesso, e gli diceva «Rimetti
//    «Dal» e «Al» com'erano» su un campo gia' vuoto: un'accusa sbagliata, e
//    nemmeno eseguibile. Adesso la fotografia si prende COME LA LEGGE IL CAMPO
//    (una data non ISO vale ''), percio' qui la coda non c'e'.
//    MA QUELLO CHE RESTA VA DETTO, se no fra sei mesi lo si riscopre credendolo
//    nuovo: salvando, 'abc' diventa '' e la voce si prende TUTTI gli anni
//    chiusi - misurato qui sotto: su questo archivio budgetAnno('2026') passa da
//    3.169,00 a 4.556,00, cioe' i 1.387 interi dell'assicurazione - mentre il
//    riquadro ha appena promesso che non si muovono. E' un SILENZIO,
//    non una bugia: peggio della coda giusta, meglio dell'accusa sbagliata, e
//    identico a quello che facevano la v201, la v202 e la v203 (che anzi li'
//    promettevano «non si muove»). Succede solo su un archivio corrotto, non su
//    una strada normale: difetto DICHIARATO e NON CORRETTO, scritto nella PR.
// ============================================================
console.log('\n--- 4bis. data storta in archivio: niente accusa, ma il silenzio si misura ---');
{
  const { p, ctx } = await apri({});
  const VOCI_STORTA = VOCI.map(v => v.slug === 'assic' ? Object.assign({}, v, { dataInizio: 'abc' }) : v);
  await semina(p, VOCI_STORTA);
  const prima = [await rigaConguaglio(p, '2026', 'assic'), await budget(p, '2026')];
  console.log('  prima: riga assic nel 2026 ' + prima[0] + ' · budgetAnno 2026 ' + prima[1]);
  c('con la data storta la voce non pesa sul 2026', prima[0] === null || prima[0] === 0, prima);
  if (await apriScheda(p, 'Assicurazione auto')) {
    const stato = await p.evaluate(() => ({
      campoDal: document.getElementById('cf-dal-assic').value,
      fotografia: [window.dalVocePrima, window.alVocePrima],
      inArchivio: ((window.vociFisse || []).find(v => v.slug === 'assic') || {}).dataInizio
    }));
    console.log('  ' + JSON.stringify(stato));
    c('in archivio la data e\' ancora «abc»', stato.inArchivio === 'abc', stato);
    c('ma il campo «Dal» a video e\' VUOTO: e\' cosi\' che Safari e Chromium mostrano una data illeggibile',
      stato.campoDal === '', stato);
    c('e la fotografia si e\' presa come la legge il campo, cioe\' vuota',
      stato.fotografia[0] === '' && stato.fotografia[1] === '', stato);
    // Il titolare tocca SOLO l'importo: le date non le sfiora nessuno.
    await batti(p, 'assic', { importo: '1500' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    c('il riquadro compare', !!q, q);
    c('NESSUNA accusa sulle date: il titolare ha toccato solo l\'importo',
      !!q && !q.testo.includes('Hai cambiato anche le date'), q && q.testo);
    c('e nemmeno «Rimetti «Dal» e «Al» com\'erano», che su un campo vuoto non si puo\' fare',
      !!q && !q.testo.includes('Rimetti «Dal» e «Al»'), q && q.testo);
    c('il testo e\' quello del caso normale, promessa compresa',
      !!q && q.testo === FERMI[0].atteso, q && { atteso: FERMI[0].atteso, trovato: q.testo });
    // LA MISURA DEL SILENZIO, nero su bianco.
    await p.click('#cf-quando-stacco-assic');
    await p.waitForTimeout(600);
    const dopo = [await rigaConguaglio(p, '2026', 'assic'), await budget(p, '2026')];
    console.log('  dopo:  riga assic nel 2026 ' + dopo[0] + ' · budgetAnno 2026 ' + dopo[1]);
    c('IL SILENZIO DICHIARATO: salvando, «abc» diventa «» e nel 2026 la voce vale 1.387,00 €',
      dopo[0] === 1387, dopo);
    c(`e budgetAnno(2026) si muove lo stesso, da ${prima[1].toFixed(2)} a ${dopo[1].toFixed(2)} - difetto dichiarato, NON corretto qui`,
      dopo[1] === prima[1] + 1387, { prima: prima[1], dopo: dopo[1] });
    c('sul disco la data storta e\' diventata vuota: e\' questo che muove gli anni chiusi',
      (await p.evaluate(() => (JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]')
        .find(v => v.slug === 'assic') || {}).dataInizio)) === '');
  }
  await ctx.close();
}

// ============================================================
// 5. IL PERIODO CHE SI ALLARGA SUL PASSATO
//    Una voce che valeva dal 01/01/2027 e che il titolare fa partire dal 2020:
//    anni chiusi che prima non la vedevano affatto se la ritrovano intera. E'
//    il salto piu' grosso che le date possano fare, e senza la frase
//    arriverebbe muto.
// ============================================================
console.log('\n--- 5. «Dal» dal 2027 al 2020: due anni chiusi che prima non la vedevano ---');
{
  const { p, ctx } = await apri({});
  const VOCI_5 = VOCI.map(v => v.slug === 'assic' ? Object.assign({}, v, { dataInizio: '2027-01-01' }) : v);
  await semina(p, VOCI_5);
  const prima = [await rigaConguaglio(p, '2025', 'assic'), await rigaConguaglio(p, '2026', 'assic')];
  const b2025 = await budget(p, '2025'), b2026 = await budget(p, '2026');
  console.log('  prima: 2025 ' + b2025 + ' · 2026 ' + b2026);
  c('prima la voce non pesa un centesimo sul 2025 ne\' sul 2026',
    (prima[0] === null || prima[0] === 0) && (prima[1] === null || prima[1] === 0), prima);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2020-01-01' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    c('la frase c\'e\'', !!q && q.testo.includes('gli anni chiusi si muovono lo stesso'), q && q.testo);
    c('e il testo non promette piu\' niente sugli anni chiusi',
      !!q && !/non si muovono/.test(q.testo) && !/non si muove/.test(q.testo), q && q.testo);
    await p.click('#cf-quando-stacco-assic');
    await p.waitForTimeout(600);
    const dopo = [await rigaConguaglio(p, '2025', 'assic'), await rigaConguaglio(p, '2026', 'assic')];
    console.log('  dopo:  2025 ' + (await budget(p, '2025')) + ' · 2026 ' + (await budget(p, '2026')));
    c('dopo il tasto il 2025 passa da 0 a 1.387,00 €', dopo[0] === 1387, dopo);
    c('e il 2026 pure: e\' il salto che la frase annunciava', dopo[1] === 1387, dopo);
    c('e budgetAnno dice la stessa cifra', (await budget(p, '2025')) === b2025 + 1387
      && (await budget(p, '2026')) === b2026 + 1387, [await budget(p, '2025'), await budget(p, '2026')]);
  }
  await ctx.close();
}

// ============================================================
// 6. DATE CAMBIATE, MA NESSUN ANNO CHIUSO IN BALLO: NIENTE FRASE
//    La frase deve comparire quando serve, non ogni volta che si tocca una
//    data. Se comparisse sempre, si imparerebbe a non leggerla.
// ============================================================
console.log('\n--- 6. date cambiate dentro l\'anno in corso: nessuna frase in piu\' ---');
{
  const { p, ctx } = await apri({});
  // (a) una voce che nasce e muore dentro il 2027, spostata dentro il 2027.
  await semina(p, VOCI);
  if (await apriScheda(p, 'Posteggio coperto')) {
    await batti(p, 'abbfin', { importo: '70', dal: '2027-04-01' });
    await premiFatto(p, 'abbfin');
    const q = await domanda(p, 'abbfin');
    console.log('  dentro il 2027: ' + (q && q.testo));
    c('spostando «Dal» dentro l\'anno in corso la frase NON compare',
      !!q && !q.testo.includes('Hai cambiato anche le date'), q && q.testo);
    await p.click('#cf-quando-niente-abbfin');
    await p.waitForTimeout(400);
  }
  // (b) il caso simmetrico: solo «Al», portato dentro l'anno in corso. Il
  //     tratto che pesa sugli anni chiusi e' lo stesso di prima - finiva
  //     comunque dopo il 31/12/2026 - quindi non c'e' niente da dire.
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', al: '2027-09-30' });
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  solo «Al» dentro il 2027: ' + (q && q.testo));
    c('spostando solo «Al» dentro l\'anno in corso la frase NON compare',
      !!q && !q.testo.includes('Hai cambiato anche le date'), q && q.testo);
    c('e la promessa di sempre c\'e\' ancora, perche\' li\' e\' vera',
      !!q && /gli anni chiusi non si muovono/.test(q.testo), q && q.testo);
  }
  await ctx.close();
}

// ============================================================
// 7. LA FOTOGRAFIA NON SPORCA LA VOCE DOPO
//    Le date fotografate sono di una voce sola. Lasciate in giro dopo un
//    «Lascia stare», la voce aperta subito dopo si vedrebbe accusata delle
//    date di quella di prima.
// ============================================================
console.log('\n--- 7. aperta un\'altra voce, la fotografia di prima non la accusa ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI);
  if (await apriScheda(p, 'Telepass')) {
    await batti(p, 'telepass', { importo: '5', al: '2026-08-31' });
    await premiFatto(p, 'telepass');
    const q1 = await domanda(p, 'telepass');
    c('sulla prima voce la frase c\'e\'', !!q1 && q1.testo.includes('gli anni chiusi si muovono lo stesso'), q1 && q1.testo);
    await p.click('#cf-quando-niente-telepass');
    await p.waitForTimeout(500);
    // La matita di un'altra voce: il gesto vero, come lo fa un dito.
    await p.click('[aria-label="Modifica Assicurazione auto"]');
    await p.waitForTimeout(500);
    c('la scheda aperta adesso e\' quella dell\'assicurazione',
      (await p.evaluate(() => window.voceFissaInModifica)) === 'assic');
    await batti(p, 'assic', { importo: '1500' });
    await premiFatto(p, 'assic');
    const q2 = await domanda(p, 'assic');
    console.log('  seconda voce: ' + (q2 && q2.testo));
    c('e sulla seconda voce, date ferme, NESSUNA frase sulle date',
      !!q2 && !q2.testo.includes('Hai cambiato anche le date'), q2 && q2.testo);
  }
  await ctx.close();
}

// ============================================================
// 8. LE ALTEZZE, MISURATE A 320 PX
//    Il testo con la coda e' il piu' lungo che il riquadro sappia fare: e' li'
//    che si misura se i tasti restano raggiungibili sullo schermo piu' piccolo
//    su cui l'app gira (320x568, l'iPhone SE di prima generazione).
//    ATTENZIONE A COSA QUESTA MISURA NON DICE: «dentro lo schermo» e' la
//    finestra, non la barra fissa «barra-basso», che a 320x568 comincia a 503
//    px. Il terzo tasto le finisce sotto in tutti e quattro i rami, e il dito
//    non ci arriva senza scorrere: difetto PREESISTENTE, dichiarato nella PR,
//    da non correggere qui. La barra si misura e si stampa lo stesso, cosi' chi
//    legge l'uscita lo vede invece di crederlo coperto.
// ============================================================
console.log('\n--- 8. le altezze dei quattro rami a 320 px, e lo schermo da 568 ---');
{
  const { p, ctx } = await apri({ larghezza: 320, altezza: 568 });
  const altezze = [];
  for (const ramo of RAMI) {
    await semina(p, VOCI);
    if (!(await apriScheda(p, ramo.nomeVoce))) continue;
    await batti(p, ramo.slug, ramo.batti);
    await premiFatto(p, ramo.slug);
    const q = await domanda(p, ramo.slug);
    if (!q) { c(`a 320x568 il riquadro del ramo «${ramo.nome}» non compare`, false); continue; }
    altezze.push([ramo.nome, q.alto]);
    console.log(`  ${ramo.nome}: alto ${q.alto} · da ${q.cima} a ${q.fondoY} · barra a ${q.barra} · ` +
                JSON.stringify(q.tasti.map(t => [t.testo, t.cima, t.fondoY])));
    c(`a 320 px «${ramo.nome}» non supera i 534 px`, q.alto <= 534, q.alto);
    // scrollIntoView l'ha gia' fatto chiediDaQuandoVale: si guarda dov'e'
    // finito il riquadro, non dove si e' fermata la pagina.
    c(`a 320x568 «${ramo.nome}» sta tutto dentro lo schermo`,
      q.cima >= 0 && q.fondoY <= 568, { cima: q.cima, fondoY: q.fondoY, alto: q.alto });
    const sottoLaBarra = q.tasti.filter(t => q.barra !== null && t.fondoY > q.barra).map(t => t.testo);
    if (sottoLaBarra.length) console.log('    (difetto preesistente, non corretto qui: sotto la barra ' + JSON.stringify(sottoLaBarra) + ')');
  }
  console.log('  altezze: ' + JSON.stringify(altezze));
  c('i quattro rami si sono misurati tutti', altezze.length === 4, altezze);
  c('il ramo dello stacco gia\' passato e\' il piu\' alto dei quattro',
    altezze.length === 4 && altezze[0][1] === Math.max(...altezze.map(x => x[1])), altezze);

  // LA VARIANTE DEL GESTO, che nessuno aveva misurato: dalla matita di
  // un'altra voce (e da «+ Inserisci», dal cestino, da «Aggiungi») il terzo
  // tasto dice «Lascia l'importo com'era» invece di «Lascia stare», e a 320 px
  // quell'etichetta va a capo. E' il riquadro piu' alto che l'app sappia fare.
  await semina(p, VOCI);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await batti(p, 'assic', { importo: '1500', dal: '2026-06-01' });
    await p.click('[aria-label="Modifica Radio taxi"]');
    await p.waitForTimeout(500);
    const q = await domanda(p, 'assic');
    if (q) {
      console.log(`  dal gesto (terzo tasto «Lascia l'importo com'era»): alto ${q.alto} · da ${q.cima} a ${q.fondoY} · barra a ${q.barra}`);
      c('dal gesto il terzo tasto dice «Lascia l\'importo com\'era»',
        (q.tasti[q.tasti.length - 1] || {}).testo === "Lascia l'importo com'era", q.tasti);
      c('e dal gesto il riquadro sta comunque dentro uno schermo da 568 px',
        q.cima >= 0 && q.fondoY <= 568, { cima: q.cima, fondoY: q.fondoY, alto: q.alto });
    } else c('dal gesto il riquadro compare', false);
  }
  await ctx.close();
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
