// «DA QUANDO VALE QUESTO IMPORTO»: LE SEI STRADE, LE TRE RISPOSTE (v201)
// Cambiare l'importo di una voce che vale «sempre» riscriveva anche il
// passato: alzando l'assicurazione per il 2027 cambiava il budget del 2026, e
// con lui il conguaglio di un anno gia' chiuso. E' successo davvero, e il
// titolare ha dovuto rimettere tutto a mano.
// Adesso, se l'importo cambia su una voce che copre giorni gia' passati, prima
// si chiede, con tre tasti: «Vale dal 1° gennaio AAAA», «Era sbagliato:
// correggi anche gli anni già passati», «Lascia stare». FINCHE' NON SI
// RISPONDE NON SI SALVA NIENTE: e' il cuore della correzione, ed e' quello che
// qui si misura sul disco (localStorage), non a parole.
// Le strade che portavano a salvare l'importo nuovo erano sei, e cinque
// salvavano di straforo - senza che nessuno avesse chiesto di salvare:
//   «Fatto» e «Salva il budget» (i due tasti che salvano apposta),
//   e, tramite primaChiediPoiFai, la matita di un'altra voce, «+ Inserisci una
//   voce di budget», il cestino di un'altra voce e «Aggiungi» di una proposta:
//   tutte passano da leggiVociFisse() + salvaVociFisse(), cioe' fanno valere
//   quello che sta nei campi della scheda aperta. Era la strada piu' comune di
//   tutte: cambio l'assicurazione, tocco la matita del radio taxi per
//   guardarlo, e intanto il 2026 si e' riscritto.
// Da quelle quattro il gesto chiesto dal titolare SI FA COMUNQUE, qualunque
// cosa si risponda sull'importo: e' suo ed e' esplicito. Per questo il terzo
// tasto, li', dice «Lascia l'importo com'era» e non «Lascia stare» - se no
// farebbe credere di aver annullato anche il gesto.
// IL TESTO DEL RIQUADRO SI CONTROLLA IN DUE FACCE, perche' le strade qui
// sotto battono l'importo INSIEME A UNA DATA: con «Dal» spostato la promessa
// «gli anni passati non si muovono» sarebbe falsa (corretto dentro la v204: il
// riquadro avverte invece di promettere), e con le date ferme - il caso di
// tutti i giorni - il testo dev'essere ancora quello di prima, lettera per
// lettera (letto dalla v204 pubblicata, d7303bc).
// Si misurano tutt'e due: senza la seconda si perderebbe la prova che il caso
// normale non e' cambiato, che e' quella che conta di piu'.
// Si controlla anche chi NON deve chiedere (una voce nata adesso, una che
// comincia nel futuro, il cestino e la riapertura della stessa voce) e il
// riquadro a 320 px, di giorno e al buio: e' un riquadro che compare solo dopo
// un'interazione, quindi le prove che girano la pagina a vuoto - testScuro,
// sbordo - non lo vedono mai.
// Orologio fermo al 28/12/2026 (Europe/Rome): e' quando si imposta il budget
// dell'anno nuovo, ed e' l'unico modo perche' lo stacco proposto sia sempre il
// 1° gennaio 2027 in qualunque giorno la prova venga lanciata.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync } from 'node:fs';
const RADICE = dirname(dirname(fileURLToPath(import.meta.url)));
// Di norma si prova l'app del repository. APP=/percorso/copia.html serve a una
// cosa sola: rimettere a mano un difetto in una COPIA di index.html e
// controllare che questa prova se ne accorga. Il file del repository non si
// tocca mai.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 300) : '')); }
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 320, height: 900 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
const p = await ctx.newPage();
await p.clock.setFixedTime(new Date('2026-12-28T11:00:00Z'));   // 12:00 a Torino
const erroriJS = []; p.on('pageerror', e => erroriJS.push(String(e.message || e)));
p.on('dialog', d => d.accept());
await p.goto(APP); await p.evaluate(() => localStorage.clear()); await p.goto(APP);
await p.waitForFunction(() => typeof window.switchTab === 'function');

// Due voci: quella che si tocca e una seconda che serve da bersaglio per la
// matita e per il cestino. L'INPS a rate serve alla proposta: e' l'unica
// proposta che nasce senza spese in archivio.
const semina = async () => {
  await p.evaluate(() => {
    window.vociFisse = [
      { slug: 'assic', nome: 'Assicurazione auto', importo: 1387, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
      { slug: 'radio', nome: 'Radio taxi',         importo: 3151, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
    ];
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_apri_budget', '1');
    localStorage.setItem('taxi_budget_proposte_no', JSON.stringify([]));
    localStorage.setItem('taxi_voci_fisse', JSON.stringify(window.vociFisse));
    window.fiscalSettings = Object.assign({}, window.fiscalSettings, { inpsRata: 500, inpsNumeroRate: 4 });
    window.dailyRecords = []; window.shifts = []; window.scadenze = []; window.veicoli = [];
    window.annoScelto = '2026'; window.versioneDati = (window.versioneDati || 0) + 1;
    window.voceFissaInModifica = null; window.domandaQuandoVale = null;
    window.importoVocePrima = null; window.nomeVocePrima = null;
    switchTab('categorie'); renderContent();
  });
  await p.waitForTimeout(350);
};

// Quello che sta SUL DISCO, che e' l'unica cosa che conta: la memoria si
// perde riaprendo l'app, il disco no.
const suDisco = () => p.evaluate(() => JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]')
  .map(v => ({ slug: v.slug, nome: v.nome, importo: v.importo, da: v.dataInizio || '', a: v.dataFine || '' })));

// La scheda si apre con la matita vera e l'importo si batte nel campo vero,
// insieme a una data: la data e' quello che l'app ha sempre salvato senza
// chiedere, e deve continuare a comportarsi come prima.
// ATTENZIONE A COSA FA QUESTO AIUTANTE: sposta anche «Dal», da «sempre» al
// 1° marzo 2020. Spostare «Dal» muove da solo il conguaglio degli anni
// chiusi - i tre tasti decidono dell'importo, le date le salva comunque
// leggiVociFisse() - e dentro la v204 il riquadro ha smesso di prometterlo: lo
// dice in coda al testo.
// Percio' da qui NON si puo' pretendere la promessa «gli anni passati non si
// muovono»: in questo caso si muovono. Il caso con le date FERME, dove quella
// promessa e' vera ed e' il caso normale, sta in apriECambiaSoloImporto.
const apriECambia = async () => {
  await p.evaluate(() => document.querySelector('[aria-label="Modifica Assicurazione auto"]').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    document.getElementById('cf-imp-assic').value = '1500';
    document.getElementById('cf-dal-assic').value = '2020-03-01';
  });
};
// Il gemello: stesso importo nuovo, DATE FERME. E' il caso di tutti i giorni -
// si cambia solo una cifra - ed e' quello su cui il testo del riquadro si
// controlla carattere per carattere.
const apriECambiaSoloImporto = async () => {
  await p.evaluate(() => document.querySelector('[aria-label="Modifica Assicurazione auto"]').click());
  await p.waitForTimeout(300);
  await p.evaluate(() => { document.getElementById('cf-imp-assic').value = '1500'; });
};

const domanda = () => p.evaluate(() => {
  const r = document.getElementById('cf-quando-assic');
  if (!r || r.classList.contains('hidden')) return null;
  return {
    origine: (window.domandaQuandoVale || {}).origine,
    testo: (document.getElementById('cf-quando-testo-assic') || {}).textContent.replace(/\u00a0/g, ' '),
    tasti: [...r.querySelectorAll('button')].map(t => t.textContent.trim())
  };
});
// Si preme il tasto della risposta. Se il riquadro non c'e' non si solleva
// un'eccezione: la prova deve continuare e stampare tutti i «***», non morire
// al primo - e' cosi' che si legge quanto e' grosso un guasto.
const rispondi = async (pezzo) => {
  const premuto = await p.evaluate((t) => {
    const b2 = [...document.querySelectorAll('#cf-quando-assic button')].find(x => new RegExp(t).test(x.textContent));
    if (!b2) return false;
    b2.click();
    return true;
  }, pezzo);
  await p.waitForTimeout(700);
  return premuto;
};

// I tasti si premono per davvero, cercandoli come li trova un dito: dentro la
// scheda aperta per «Fatto», per etichetta per la matita e il cestino.
const premiNellaScheda = (testo) => p.evaluate((t) => {
  const scheda = document.getElementById('cf-imp-assic').closest('div.border-2');
  const b2 = [...scheda.querySelectorAll('button')].find(x => x.textContent.trim() === t);
  if (!b2) throw new Error('tasto «' + t + '» non trovato nella scheda');
  b2.click();
}, testo);
const premiTesto = (testo) => p.evaluate((t) => {
  const b2 = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === t);
  if (!b2) throw new Error('tasto «' + t + '» non trovato');
  b2.click();
}, testo);
const premiEtichetta = (et) => p.evaluate((e) => {
  const b2 = document.querySelector('[aria-label="' + e + '"]');
  if (!b2) throw new Error('comando «' + e + '» non trovato');
  b2.click();
}, et);

const STRADE = [
  { nome: '«Fatto»', origine: 'scheda', terzo: 'Lascia stare',
    premi: () => premiNellaScheda('Fatto') },
  { nome: '«Salva il budget»', origine: 'tasto', terzo: 'Lascia stare',
    premi: () => premiTesto('Salva il budget') },
  { nome: 'la matita di un\'altra voce', origine: 'gesto', terzo: 'Lascia l\'importo com\'era',
    premi: () => premiEtichetta('Modifica Radio taxi'),
    fatto: () => p.evaluate(() => window.voceFissaInModifica === 'radio') },
  { nome: '«+ Inserisci una voce»', origine: 'gesto', terzo: 'Lascia l\'importo com\'era',
    premi: () => premiTesto('+ Inserisci una voce di budget'),
    fatto: () => p.evaluate(() => (window.vociFisse || []).some(v => v.nome === '' && v.slug === window.voceFissaInModifica)) },
  { nome: 'il cestino di un\'altra voce', origine: 'gesto', terzo: 'Lascia l\'importo com\'era',
    premi: () => premiEtichetta('Elimina Radio taxi'),
    fatto: () => p.evaluate(() => !(window.vociFisse || []).some(v => v.slug === 'radio')) },
  { nome: '«Aggiungi» di una proposta', origine: 'gesto', terzo: 'Lascia l\'importo com\'era',
    premi: () => premiTesto('Aggiungi'),
    fatto: () => p.evaluate(() => (window.vociFisse || []).some(v => v.nome === 'Contributi INPS' && v.importo === 2000)) }
];

const RISPOSTE = [
  { nome: 'Vale dal 1° gennaio', pezzo: 'Vale dal 1° gennaio' },
  { nome: 'Era sbagliato',       pezzo: 'Era sbagliato' },
  { nome: 'lascia l\'importo',   pezzo: '(Lascia stare|Lascia l\'importo)' }
];

for (const strada of STRADE) {
  console.log(`\n--- ${strada.nome} ---`);
  for (const risposta of RISPOSTE) {
    await semina();
    await apriECambia();
    await strada.premi();
    await p.waitForTimeout(400);

    const q = await domanda();
    c(`${strada.nome} → chiede prima di salvare`, !!q && q.origine === strada.origine, q);
    c(`${strada.nome} → il terzo tasto dice «${strada.terzo}»`,
      !!q && q.tasti[q.tasti.length - 1] === strada.terzo, q && q.tasti);
    const prima = await suDisco();
    c(`${strada.nome} → e intanto SUL DISCO c'è ancora 1.387`,
      JSON.stringify(prima) === JSON.stringify([
        { slug: 'assic', nome: 'Assicurazione auto', importo: 1387, da: '', a: '' },
        { slug: 'radio', nome: 'Radio taxi', importo: 3151, da: '', a: '' }]), prima);
    if (!q) {
      c(`${strada.nome} + «${risposta.nome}» → senza riquadro non c'è niente da rispondere`, false, prima);
      continue;
    }

    await rispondi(risposta.pezzo);
    const dopo = await suDisco();
    const assic = dopo.find(v => v.slug === 'assic');
    const gemella = dopo.find(v => v.slug !== 'assic' && v.nome === 'Assicurazione auto');
    if (risposta.pezzo.startsWith('Vale')) {
      c(`${strada.nome} + «${risposta.nome}» → sul disco la vecchia si chiude col suo importo`,
        !!assic && assic.importo === 1387 && assic.a === '2026-12-31', dopo);
      c(`${strada.nome} + «${risposta.nome}» → e nasce la gemella da 1.500 dal 01/01/2027`,
        !!gemella && gemella.importo === 1500 && gemella.da === '2027-01-01' && !gemella.a, dopo);
    } else if (risposta.pezzo.startsWith('Era')) {
      c(`${strada.nome} + «${risposta.nome}» → sul disco 1.500 su tutto il periodo, nessuna gemella`,
        !!assic && assic.importo === 1500 && !assic.a && !gemella, dopo);
      c(`${strada.nome} + «${risposta.nome}» → e la data battuta insieme si salva`,
        !!assic && assic.da === '2020-03-01', dopo);
    } else {
      c(`${strada.nome} + «${risposta.nome}» → sul disco resta 1.387, nessuna gemella`,
        !!assic && assic.importo === 1387 && !gemella, dopo);
      // Dal gesto nome e date si salvano come hanno sempre fatto - il gesto si
      // fa, e con lui il salvataggio di sempre; dai due tasti di salvataggio
      // invece non si salva proprio niente, e l'app lo dice.
      c(strada.origine === 'gesto'
          ? `${strada.nome} + «${risposta.nome}» → ma la data battuta insieme si salva lo stesso`
          : `${strada.nome} + «${risposta.nome}» → e non si salva nient'altro, nemmeno la data`,
        !!assic && assic.da === (strada.origine === 'gesto' ? '2020-03-01' : ''), dopo);
    }
    if (strada.fatto) {
      c(`${strada.nome} + «${risposta.nome}» → IL GESTO SI FA LO STESSO`, await strada.fatto(), dopo);
    }
    c(`${strada.nome} + «${risposta.nome}» → il riquadro sparisce`, (await domanda()) === null);
  }
}

// ============================================================
// IL TESTO DEL RIQUADRO: i due importi e la data, in chiaro
// ============================================================
console.log('\n--- quello che c\'è scritto nel riquadro ---');
await semina();
await apriECambia();
await premiNellaScheda('Fatto');
await p.waitForTimeout(400);
const q = await domanda();
console.log('  testo:', q && q.testo);
console.log('  tasti:', q && q.tasti.join(' | '));
c('dice da quanto a quanto, e fino a quando resta il vecchio',
  !!q && /1\.387,00/.test(q.testo) && /1\.500,00/.test(q.testo) && /31\/12\/2026/.test(q.testo), q && q.testo);
// Qui le date SONO cambiate (apriECambia sposta «Dal» al 01/03/2020), e
// allora la promessa non ci deve essere: prometterla sarebbe mentire proprio
// nel caso che fa danno. Fino alla v204 il testo la faceva lo stesso, e due
// righe sotto la coda la smentiva: «non si muovono» e «si muovono lo stesso»
// nello stesso riquadro.
c('con «Dal» spostato la promessa NON c\'è: gli anni chiusi si muovono davvero',
  !!q && !/non si muovono/.test(q.testo) && !/non si muove/.test(q.testo), q && q.testo);
c('e al suo posto la coda dice come stanno le cose, e come tornare indietro',
  !!q && /gli anni chiusi si muovono lo stesso/.test(q.testo)
      && /Rimetti «Dal» e «Al» com'erano/.test(q.testo), q && q.testo);
c('i tasti sono tre, e il primo nomina l\'anno',
  !!q && q.tasti.length === 3 && /^Vale dal 1° gennaio 2027$/.test(q.tasti[0]), q && q.tasti);
await rispondi('Lascia stare');

// IL CASO NORMALE, CHE E' QUELLO CHE CONTA DI PIU': solo l'importo, date
// ferme. Qui la promessa e' vera e il testo deve essere ancora quello di
// prima (v204 pubblicata, d7303bc), lettera per lettera - virgole, spazi e
// punto e virgola compresi. Senza
// questo controllo, la modifica della coda avrebbe potuto riscrivere il testo
// di tutti i giorni senza che nessuna prova se ne accorgesse.
console.log('\n--- e con le date ferme, il testo di sempre ---');
await semina();
await apriECambiaSoloImporto();
await premiNellaScheda('Fatto');
await p.waitForTimeout(400);
const qFerme = await domanda();
console.log('  testo:', qFerme && qFerme.testo);
const ATTESO_DATE_FERME = '«Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Dal 1° gennaio 2027 vale 1.500,00 €; fino al 31/12/2026 resta 1.387,00 €, e il conguaglio degli anni già passati non si muove.';
c('con le date ferme il testo e\' IDENTICO carattere per carattere a quello della v204 pubblicata',
  !!qFerme && qFerme.testo === ATTESO_DATE_FERME,
  qFerme && { atteso: ATTESO_DATE_FERME, trovato: qFerme.testo });
c('e li\' la promessa c\'è, perche\' li\' e\' vera',
  !!qFerme && /il conguaglio degli anni già passati non si muove/.test(qFerme.testo), qFerme && qFerme.testo);
c('e nessuna coda sulle date, che nessuno ha toccato',
  !!qFerme && !/Hai cambiato anche le date/.test(qFerme.testo), qFerme && qFerme.testo);
c('i tasti restano tre, col primo che nomina l\'anno',
  !!qFerme && qFerme.tasti.length === 3 && /^Vale dal 1° gennaio 2027$/.test(qFerme.tasti[0]), qFerme && qFerme.tasti);
await rispondi('Lascia stare');

// ============================================================
// CHI NON DEVE CHIEDERE NIENTE
// ============================================================
console.log('\n--- chi non chiede niente ---');
// Una voce nata adesso non ha una previsione vecchia da difendere.
await semina();
await premiTesto('+ Inserisci una voce di budget');
await p.waitForTimeout(400);
await p.evaluate(() => {
  const s = window.voceFissaInModifica;
  document.getElementById('cf-nome-' + s).value = 'Lavaggio';
  document.getElementById('cf-imp-' + s).value = '240';
  document.getElementById('cf-unita-' + s).value = 'anno';
});
await p.evaluate(() => {
  const scheda = document.getElementById('cf-imp-' + window.voceFissaInModifica).closest('div.border-2');
  [...scheda.querySelectorAll('button')].find(x => x.textContent.trim() === 'Fatto').click();
});
await p.waitForTimeout(500);
c('una voce nata adesso si salva senza domande',
  (await suDisco()).some(v => v.nome === 'Lavaggio' && v.importo === 240), await suDisco());

// Una voce che comincia nel futuro non copre nessun giorno gia' passato.
await p.evaluate(() => {
  window.vociFisse = [{ slug: 'fut', nome: 'Futura', importo: 100, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: '2027-06-01', dataFine: '' }];
  localStorage.setItem('taxi_voci_fisse', JSON.stringify(window.vociFisse));
  window.versioneDati++; window.voceFissaInModifica = null; renderContent();
});
await p.waitForTimeout(300);
await p.evaluate(() => document.querySelector('[aria-label="Modifica Futura"]').click());
await p.waitForTimeout(300);
await p.evaluate(() => { document.getElementById('cf-imp-fut').value = '200'; });
await p.evaluate(() => {
  const scheda = document.getElementById('cf-imp-fut').closest('div.border-2');
  [...scheda.querySelectorAll('button')].find(x => x.textContent.trim() === 'Fatto').click();
});
await p.waitForTimeout(500);
c('una voce che comincia nel futuro si salva e basta',
  (await suDisco()).some(v => v.slug === 'fut' && v.importo === 200), await suDisco());

// Il cestino della voce aperta - dentro la scheda si chiama «Rimuovi»: quella
// voce se ne va, non c'è niente da chiedere sul suo importo.
await semina();
await apriECambia();
await premiNellaScheda('Rimuovi');
await p.waitForTimeout(500);
c('il cestino della voce aperta non chiede l\'importo: la voce se ne va',
  !(await suDisco()).some(v => v.slug === 'assic'), await suDisco());

// E riaprire la stessa voce. Dai tasti non si puo': la voce aperta mostra la
// scheda, e la sua matita non c'e'. La guardia (slugRisparmiato) si chiama
// quindi dalla funzione, com'e' chiamata dall'app.
await semina();
await apriECambia();
await p.evaluate(() => apriVoceFissa('assic'));
await p.waitForTimeout(400);
c('riaprire la stessa voce non chiede niente', (await domanda()) === null);
c('e la scheda resta quella', await p.evaluate(() => window.voceFissaInModifica === 'assic'));

// ============================================================
// IL RIQUADRO A 320 PX, DI GIORNO E AL BUIO
// ============================================================
// Compare solo dopo aver cambiato un importo: nessuna delle prove che girano
// la pagina da sole lo incontra mai, quindi la larghezza e il contrasto si
// misurano qui. Si misura dalla strada di apriECambia, cioe' col testo piu'
// lungo (quello con la coda sulle date): se i tasti stanno dentro li', stanno
// dentro dappertutto. Le altezze dei quattro rami, e quelle con la coda, si
// misurano in testDateCambiate.mjs e in testStaccoAnnoInCorso.mjs.
console.log('\n--- il riquadro a 320 px, chiaro e scuro ---');
const luminanza = (rgb) => {
  const v = rgb.map(x => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrasto = (a, b2) => {
  const l1 = luminanza(a), l2 = luminanza(b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
for (const tema of ['chiaro', 'scuro']) {
  await p.evaluate((t) => {
    localStorage.setItem('taxi_tema', t);
    document.documentElement.setAttribute('data-tema', t);
  }, tema);
  await semina();
  await apriECambia();
  await premiNellaScheda('Fatto');
  await p.waitForTimeout(400);
  if ((await domanda()) === null) { c(`${tema}: il riquadro della domanda non compare, non c'è niente da misurare`, false); continue; }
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
    const rgb = (t) => (t.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const tasti = [...r.querySelectorAll('button')];
    return {
      larghezzaBox: Math.round(box.width),
      tasti: tasti.map(t => {
        const b3 = t.getBoundingClientRect();
        return {
          testo: t.textContent.trim().slice(0, 24),
          alto: Math.round(b3.height), largo: Math.round(b3.width),
          sbordo: Math.round(b3.right - box.right),
          cima: Math.round(b3.top), fondoY: Math.round(b3.bottom),
          corpo: parseFloat(getComputedStyle(t).fontSize),
          contrasto: [rgb(getComputedStyle(t).color), fondo(t)]
        };
      }),
      testoDomanda: {
        contrasto: [rgb(getComputedStyle(document.getElementById('cf-quando-testo-assic')).color),
                    fondo(document.getElementById('cf-quando-testo-assic'))],
        corpo: parseFloat(getComputedStyle(document.getElementById('cf-quando-testo-assic')).fontSize)
      },
      // Il campo dell'importo: sotto i 16 px Safari ingrandisce la pagina al tocco
      campi: [...document.querySelectorAll('#cf-nome-assic, #cf-imp-assic, #cf-dal-assic')]
        .map(e => parseFloat(getComputedStyle(e).fontSize))
    };
  });
  console.log(`  ${tema}:`, JSON.stringify(m.tasti.map(t => `${t.testo} ${t.largo}x${t.alto}`)));
  c(`${tema}, 320px: i tre tasti stanno dentro il riquadro`,
    m.tasti.length === 3 && m.tasti.every(t => t.sbordo <= 1 && t.largo <= m.larghezzaBox), m.tasti);
  c(`${tema}, 320px: stanno in colonna, uno sotto l'altro`,
    m.tasti.slice(1).every((t, i) => t.cima >= m.tasti[i].fondoY - 1), m.tasti.map(t => [t.cima, t.fondoY]));
  c(`${tema}, 320px: si toccano comodi, alti almeno 44`,
    m.tasti.every(t => t.alto >= 44), m.tasti.map(t => t.alto));
  c(`${tema}: i campi della voce restano a 16 px`, m.campi.every(x => x >= 16), m.campi);
  c(`${tema}: la domanda si legge (contrasto ≥ 4,5)`,
    contrasto(m.testoDomanda.contrasto[0], m.testoDomanda.contrasto[1]) >= 4.5,
    { c: contrasto(m.testoDomanda.contrasto[0], m.testoDomanda.contrasto[1]).toFixed(2), col: m.testoDomanda.contrasto });
  m.tasti.forEach(t => {
    c(`${tema}: «${t.testo}…» si legge (contrasto ≥ 4,5)`,
      contrasto(t.contrasto[0], t.contrasto[1]) >= 4.5,
      { c: contrasto(t.contrasto[0], t.contrasto[1]).toFixed(2), col: t.contrasto });
  });
  await rispondi('Lascia stare');
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
