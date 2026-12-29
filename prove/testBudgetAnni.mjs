// IL BUDGET DI UN ANNO CHIUSO NON SI DEVE MUOVERE (v201)
// Il titolare ha impostato il budget del 2027 partendo da quello del 2026 e si
// e' ritrovato cambiato anche il budget del 2026: il conguaglio di un anno
// chiuso - lo storico di quanto aveva sforato rispetto alle previsioni - si e'
// spostato sotto i piedi, e ha dovuto rimettere tutto a mano.
// Adesso una voce puo' avere una GEMELLA: stesso nome, periodo diverso. La
// voce del 2026 si chiude il 31/12/2026 con il suo importo, la gemella
// comincia l'01/01/2027 con quello nuovo. Il nome dev'essere lo stesso perche'
// e' da li' che una spesa si aggancia al budget.
// Questa prova e' il paracadute di quella versione, e inchioda cinque cose:
//  1. IL PASSATO NON SI MUOVE. Dopo lo sdoppiamento il conguaglio del 2026
//     dev'essere identico riga per riga a prima - budget, maturato, speso,
//     differenza - e con lui budgetAnno, budgetDelGiorno e costoGiornata.
//     E' il controllo che vale da solo tutta la prova.
//  2. Nel 2027 comanda l'importo nuovo, e c'e' UNA SOLA riga per nome.
//  3. Una spesa del 2027 si aggancia alla voce DEL 2027 e non viene contata
//     due volte. E' il difetto della v139: una voce rinominata (o, adesso,
//     cercata per nome senza guardare il periodo) scollega le spese, che
//     tornano a pesare sulla giornata mentre la quota del budget pesa lo
//     stesso - la stessa cifra contata due volte.
//  4. Due omonime con periodi diversi si salvano, due sovrapposte no: sarebbero
//     il budget raddoppiato in quei giorni.
//  5. Lo sdoppiamento a un anno GIA' CHIUSO e' rifiutato, perche' sarebbe
//     esattamente il difetto da correggere. (Fino alla v203 il paletto era
//     «un 1° gennaio gia' passato», e vietava anche l'anno in corso: la
//     v204 l'ha stretto al solo caso che fa danno, e qui si controlla
//     tutt'e due i versi - il 2025 no, il 2026 si'.)
// Piu': una scadenza sola nel calendario del 2027, il menu delle spese che non
// ripete il nome, il rinomino che segue la gemella, e la voce chiusa che a
// video finisce nel pieghevole «Voci di altri anni» con l'anno scritto.
// Orologio fermo al 28/12/2026 (Europe/Rome): e' il momento in cui l'errore e'
// successo davvero - si imposta il budget dell'anno che sta per cominciare - ed
// e' l'unico modo perche' lo stacco al 01/01/2027 sia sempre quello giusto,
// in qualunque giorno la prova venga lanciata.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '')); }
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 1200 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
const p = await ctx.newPage();
await p.clock.setFixedTime(new Date('2026-12-28T11:00:00Z'));   // 12:00 a Torino
const erroriJS = []; p.on('pageerror', e => erroriJS.push(String(e.message || e)));
p.on('dialog', d => d.accept());
await p.goto(APP); await p.evaluate(() => localStorage.clear()); await p.goto(APP);
await p.waitForFunction(() => typeof window.switchTab === 'function');

// L'archivio di partenza: il budget com'era alla fine del 2026, con le sue
// spese gia' registrate. L'assicurazione ha anche una scadenza, perche' e' la
// voce su cui si misura che nel 2027 la scadenza resti una sola.
const semina = async (spese) => {
  await p.evaluate((spese) => {
    window.vociFisse = [
      { slug: 'assic', nome: 'Assicurazione auto', importo: 1387, unita: 'anno', tipo: 'scadenza', scadenza: '2026-04-10', dataInizio: '', dataFine: '' },
      { slug: 'radio', nome: 'Radio taxi',         importo: 3151, unita: 'anno', tipo: 'scadenza', scadenza: '',           dataInizio: '', dataFine: '' }
    ];
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_apri_budget', '1');
    // Le proposte non c'entrano con questa prova e riempirebbero la schermata.
    localStorage.setItem('taxi_budget_proposte_no', JSON.stringify(['carburante', 'inps-rate-fisse']));
    window.dailyRecords = spese.slice();
    window.shifts = []; window.scadenze = []; window.veicoli = [];
    window.annoScelto = '2026'; window.versioneDati = (window.versioneDati || 0) + 1;
    window.voceFissaInModifica = null; window.domandaQuandoVale = null;
    window.importoVocePrima = null; window.nomeVocePrima = null;
    window.conguaglioAperto = null;
    switchTab('categorie'); renderContent();
  }, spese);
  await p.waitForTimeout(400);
};

const SPESE_2026 = [
  { id: 'u1', data: '2026-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto', metodo: 'Bonifico', importo: 1387 },
  { id: 'u2', data: '2026-02-03', tipo: 'USCITA', categoria: 'Radio taxi - canone', metodo: 'Bonifico', importo: 3151 },
  { id: 'u3', data: '2026-05-20', tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 60 }
];
const SPESA_2027 = { id: 'u4', data: '2027-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto', metodo: 'Bonifico', importo: 1500 };

const stato = () => p.evaluate(() => (window.vociFisse || [])
  .map(v => ({ slug: v.slug, nome: v.nome, importo: v.importo, unita: v.unita, scadenza: v.scadenza || '', da: v.dataInizio || '', a: v.dataFine || '' })));

// I conti di un anno, presi dal motore. Si arrotonda al milionesimo - molto
// piu' fine del centesimo - solo per non inciampare nel pulviscolo dei
// decimali: quello che si confronta e' «identico», non «simile».
const GIORNI_2026 = ['2026-01-01', '2026-02-28', '2026-04-12', '2026-06-30', '2026-12-31'];
const conti = (anno, giorni) => p.evaluate(({ anno, giorni }) => {
  const tondo = (x) => Math.round(x * 1e6) / 1e6;
  const cong = conguaglioAnno(anno);
  const usciteDi = (g) => (window.dailyRecords || []).filter(r => r.tipo === 'USCITA' && r.data === g);
  return {
    righe: cong.righe.map(r => ({
      slug: r.slug, nome: r.nome, budget: r.budget, maturato: r.maturato,
      speso: r.speso, movimenti: r.movimenti, differenza: tondo(r.budget - r.speso)
    })),
    budget: cong.budget, maturato: cong.maturato, speso: cong.speso, differenza: tondo(cong.differenza),
    budgetAnno: budgetAnno(anno),
    giorni: giorni.map(g => ({
      g,
      budgetGiorno: tondo(budgetDelGiorno(g)),
      costo: tondo(costoGiornata(g, usciteDi(g)).totale),
      fuoriBudget: tondo(costoGiornata(g, usciteDi(g)).fuoriBudget)
    }))
  };
}, { anno, giorni });

// Le cifre come si leggono a video nella sezione del budget: le righe
// dell'elenco dell'anno, quelle del pieghevole «Voci di altri anni», e i
// numeri grossi del sommario.
const vistaBudget = async (anno) => {
  await p.evaluate((a) => { window.annoScelto = a; switchTab('categorie'); renderContent(); }, anno);
  await p.waitForTimeout(400);
  return p.evaluate(() => {
    const det = [...document.querySelectorAll('details')].find(d => /Budget dei costi fissi/.test(d.innerText));
    if (!det) return null;
    // IL PIEGHEVOLE SI AGGANCIA AL SUO <summary>, NON AL TESTO DI TUTTO IL
    // <details>. Con textContent bastava che una frase qualsiasi dentro la
    // sezione nominasse «Voci di altri anni» per dirottare la ricerca su un
    // altro pieghevole: col pannello del budget dell'anno nuovo (v203) e'
    // successo davvero, e quattro controlli sono diventati rossi senza che
    // niente si fosse rotto. Il titolo invece sta nel sommario, e li' resta.
    const altri = [...det.querySelectorAll('details')]
      .find(d => /Voci di altri anni/.test((d.querySelector(':scope > summary') || {}).textContent || ''));
    const righe = [...det.querySelectorAll('.divide-y > div')].filter(r => !altri || !altri.contains(r));
    const som = det.querySelector('summary');
    // Gli importi escono da Intl, che fra la cifra e l'euro mette uno spazio
    // unificatore (U+00A0): qui diventa uno spazio normale, se no ogni
    // confronto scritto a mano fallirebbe per un carattere invisibile.
    const pulito = (t) => String(t || '').replace(/\u00a0/g, ' ');
    return {
      // innerText non legge dentro un <details> chiuso: per il pieghevole
      // serve textContent, per l'elenco visibile va bene innerText.
      inElenco: righe.map(r => pulito(r.innerText).replace(/\s*\n\s*/g, ' § ').trim()),
      // Solo il nome e le cifre: dopo lo sdoppiamento la riga del 2026 dice
      // anche «fino al 31/12», che e' giusto che compaia - la voce adesso si
      // chiude li'. Quello che non deve muoversi di un centesimo sono gli
      // importi: il peso al giorno, il budget, lo speso e la differenza.
      cifre: righe.map(r => (pulito(r.innerText).split('\n')[0] || '').trim()
                            + ' = ' + (pulito(r.innerText).match(/[\d.]+,\d{2} €/g) || []).join(' ')),
      altri: altri ? [...altri.querySelectorAll('.divide-y > div')].map(r => pulito(r.textContent).replace(/\s+/g, ' ').trim()) : null,
      sommario: som ? pulito(som.innerText).replace(/\s*\n\s*/g, ' § ').trim() : ''
    };
  });
};

// ============================================================
// 1. IL PASSATO NON SI MUOVE
// ============================================================
console.log('\n--- 1. il conguaglio del 2026 prima e dopo lo sdoppiamento ---');
await semina(SPESE_2026);
const prima2026 = await conti('2026', GIORNI_2026);
const primaVista = await vistaBudget('2026');
console.log('  2026 prima:', JSON.stringify(prima2026.righe));
c('il conguaglio 2026 ha le sue due righe', prima2026.righe.length === 2, prima2026.righe);
c('con il budget che ci si aspetta (1387 + 3151)', Math.abs(prima2026.budget - 4538) < 0.005, prima2026.budget);

const sdoppiato = await p.evaluate(() => {
  const nuova = sdoppiaVoceFissa('assic', 2027, 1500);
  return nuova ? { slug: nuova.slug, importo: nuova.importo, da: nuova.dataInizio, a: nuova.dataFine, nome: nuova.nome } : null;
});
await p.waitForTimeout(400);
console.log('  gemella nata:', JSON.stringify(sdoppiato));
c('lo sdoppiamento al 01/01/2027 si fa', !!sdoppiato);
c('la gemella porta lo stesso nome', !!sdoppiato && sdoppiato.nome === 'Assicurazione auto', sdoppiato);
c('vale 1500 dal 01/01/2027 e non ha una fine', !!sdoppiato && sdoppiato.importo === 1500 && sdoppiato.da === '2027-01-01' && !sdoppiato.a, sdoppiato);
const dopoSdoppio = await stato();
const vecchia = dopoSdoppio.find(v => v.slug === 'assic');
c('la voce del 2026 tiene 1387 e si chiude il 31/12/2026',
  !!vecchia && vecchia.importo === 1387 && vecchia.a === '2026-12-31', vecchia);
c('e tiene anche la sua scadenza, perche\' e\' la stessa spesa',
  !!vecchia && vecchia.scadenza === '2026-04-10' && sdoppiato.nome === vecchia.nome, { vecchia, sdoppiato });
c('e il disco ha le tre voci', await p.evaluate(() => JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]').length === 3));

const dopo2026 = await conti('2026', GIORNI_2026);
c('IL CONGUAGLIO DEL 2026 E\' IDENTICO RIGA PER RIGA',
  JSON.stringify(dopo2026.righe) === JSON.stringify(prima2026.righe), { prima: prima2026.righe, dopo: dopo2026.righe });
c('e lo sono anche i suoi totali (budget, maturato, speso, differenza)',
  dopo2026.budget === prima2026.budget && dopo2026.maturato === prima2026.maturato
  && dopo2026.speso === prima2026.speso && dopo2026.differenza === prima2026.differenza,
  { prima: prima2026, dopo: dopo2026 });
c('budgetAnno(2026) non si muove di un centesimo',
  dopo2026.budgetAnno === prima2026.budgetAnno, [prima2026.budgetAnno, dopo2026.budgetAnno]);
c('budgetDelGiorno e costoGiornata di cinque giorni del 2026 non si muovono',
  JSON.stringify(dopo2026.giorni) === JSON.stringify(prima2026.giorni), { prima: prima2026.giorni, dopo: dopo2026.giorni });

// Lo stesso, letto a video: le righe dell'elenco del 2026 devono dire le
// stesse identiche cifre. La gemella non deve entrare in quell'elenco.
const dopoVista = await vistaBudget('2026');
console.log('  2026 a video:', JSON.stringify(dopoVista.inElenco));
console.log('  2026 cifre a video:', JSON.stringify(dopoVista.cifre));
// Due elenchi vuoti sarebbero uguali fra loro senza dire niente: prima di
// confrontarli si controlla che le cifre si siano lette davvero.
c('le cifre si leggono davvero a video',
  primaVista.cifre.length === 2 && primaVista.cifre.every(t => /\d,\d{2} €/.test(t)), primaVista.cifre);
c('a video le righe del 2026 dicono le stesse cifre di prima',
  JSON.stringify(dopoVista.cifre) === JSON.stringify(primaVista.cifre),
  { prima: primaVista.cifre, dopo: dopoVista.cifre });
c('e il sommario del 2026 dice la stessa previsione al giorno (12,43 € · 4.538,00 €)',
  /12,43 €/.test(dopoVista.sommario) && /4\.538,00 €/.test(dopoVista.sommario)
  && /12,43 €/.test(primaVista.sommario) && /4\.538,00 €/.test(primaVista.sommario),
  { prima: primaVista.sommario, dopo: dopoVista.sommario });
c('la riga del 2026 adesso dice anche che la voce si chiude («fino al 31/12»)',
  dopoVista.inElenco.some(t => /Assicurazione auto/.test(t) && /fino al 31\/12( |§|$)/.test(t)), dopoVista.inElenco);
c('la gemella del 2027 non e\' nell\'elenco del 2026',
  dopoVista.inElenco.filter(t => /Assicurazione auto/.test(t)).length === 1, dopoVista.inElenco);
c('sta nel pieghevole «Voci di altri anni», e dice da quando vale',
  (dopoVista.altri || []).some(t => /Assicurazione auto/.test(t) && /dal 01\/01\/2027/.test(t)), dopoVista.altri);
c('e nel 2026 non le si attribuisce nessun peso al giorno',
  !(dopoVista.altri || []).some(t => /Assicurazione auto/.test(t) && /\/g/.test(t)), dopoVista.altri);

// ============================================================
// 2. NEL 2027 COMANDA L'IMPORTO NUOVO
// ============================================================
console.log('\n--- 2. il 2027 ---');
const c2027 = await conti('2027', ['2027-01-01']);
console.log('  2027:', JSON.stringify(c2027.righe));
c('nel conguaglio 2027 c\'e\' UNA SOLA riga «Assicurazione auto»',
  c2027.righe.filter(r => r.nome === 'Assicurazione auto').length === 1, c2027.righe);
c('e il suo budget e\' quello nuovo (1.500,00)',
  Math.abs((c2027.righe.find(r => r.nome === 'Assicurazione auto') || {}).budget - 1500) < 0.005, c2027.righe);
c('la voce chiusa nel 2026 non fa una riga nel 2027',
  !c2027.righe.some(r => r.slug === 'assic'), c2027.righe);
c('budgetAnno(2027) e\' 1500 + 3151', Math.abs(c2027.budgetAnno - 4651) < 0.005, c2027.budgetAnno);

// ============================================================
// 3. UNA SPESA DEL 2027 NON SI CONTA DUE VOLTE  (il difetto della v139)
// ============================================================
console.log('\n--- 3. la spesa del 2027 ---');
await p.evaluate((s) => {
  window.dailyRecords = (window.dailyRecords || []).concat([s]);
  window.versioneDati = (window.versioneDati || 0) + 1;
  renderContent();
}, SPESA_2027);
await p.waitForTimeout(300);

const aggancio = await p.evaluate(() => {
  const r = (window.dailyRecords || []).find(x => x.id === 'u4');
  const v = voceBudgetDiRecord(r);
  const gemella = (window.vociFisse || []).find(x => x.slug !== 'assic' && x.nome === 'Assicurazione auto');
  const tondo = (x) => Math.round(x * 1e6) / 1e6;
  const cg = costoGiornata('2027-04-12', [r]);
  return {
    slugTrovato: v && v.slug,
    slugGemella: gemella && gemella.slug,
    coperta: copertaDalBudget(r),
    pagamentiGemella: pagamentiVoce(gemella).map(x => x.data + '|' + x.importo),
    pagamentiVecchia: pagamentiVoce((window.vociFisse || []).find(x => x.slug === 'assic')).map(x => x.data + '|' + x.importo),
    pagatoNel2027: annoDellaVoce(gemella, '2027').pagato,
    fuoriBudget: tondo(cg.fuoriBudget),
    pagateOggiABudget: tondo(cg.pagateOggiABudget),
    quotaBudget: tondo(cg.budget)
  };
});
console.log('  aggancio:', JSON.stringify(aggancio));
c('la spesa del 2027 risulta coperta dal budget', aggancio.coperta, aggancio);
c('e si aggancia alla voce DEL 2027, non a quella chiusa',
  !!aggancio.slugGemella && aggancio.slugTrovato === aggancio.slugGemella, aggancio);
c('il pagamento sta nello scomparto della gemella, da solo',
  JSON.stringify(aggancio.pagamentiGemella) === JSON.stringify(['2027-04-12|1500']), aggancio.pagamentiGemella);
c('e non anche in quello della voce del 2026',
  JSON.stringify(aggancio.pagamentiVecchia) === JSON.stringify(['2026-04-12|1387']), aggancio.pagamentiVecchia);
c('nell\'anno della gemella risulta pagato 1500, non 3000', aggancio.pagatoNel2027 === 1500, aggancio.pagatoNel2027);
c('NON PESA DUE VOLTE SULLA GIORNATA: fuori budget 0,00',
  aggancio.fuoriBudget === 0, aggancio);
c('e il giorno la conta solo come «gia\' a budget»',
  aggancio.pagateOggiABudget === 1500 && aggancio.quotaBudget > 0, aggancio);

const c2027b = await conti('2027', ['2027-04-12']);
console.log('  conguaglio 2027 con la spesa:', JSON.stringify(c2027b.righe));
c('nel conguaglio 2027 la spesa sta nella riga della sua voce',
  (c2027b.righe.find(r => r.nome === 'Assicurazione auto') || {}).speso === 1500, c2027b.righe);
c('con un movimento solo',
  (c2027b.righe.find(r => r.nome === 'Assicurazione auto') || {}).movimenti === 1, c2027b.righe);
c('e non finisce fra le «Altre spese fisse registrate»',
  !c2027b.righe.some(r => r.nome === 'Altre spese fisse registrate'), c2027b.righe);
c('il totale speso del 2027 e\' 1500, non 3000', Math.abs(c2027b.speso - 1500) < 0.005, c2027b.speso);
c('e il 2026, con la spesa del 2027 in archivio, e\' ancora quello di prima',
  JSON.stringify((await conti('2026', GIORNI_2026)).righe) === JSON.stringify(prima2026.righe));

// ============================================================
// 4. DUE OMONIME: PERIODI DIVERSI SI', SOVRAPPOSTI NO
// ============================================================
console.log('\n--- 4. il controllo dei doppioni ---');
const salvataggio = await p.evaluate(() => salvaModificheVociFisse({ silenzioso: true }));
c('due gemelle con periodi diversi si salvano', salvataggio === true, salvataggio);

// Il caso sovrapposto si prova dai tasti veri: si apre «Radio taxi» con la
// matita e la si ribattezza come l'assicurazione. Il suo periodo e' «sempre»,
// quindi si accavallerebbe a tutte e due le gemelle: niente da salvare.
await p.evaluate(() => { window.annoScelto = '2026'; switchTab('categorie'); renderContent(); });
await p.waitForTimeout(300);
await p.evaluate(() => apriVoceFissa('radio'));
await p.waitForTimeout(350);
await p.evaluate(() => { document.getElementById('cf-nome-radio').value = 'Assicurazione auto'; chiudiVoceFissa(); });
await p.waitForTimeout(400);
const doppione = await p.evaluate(() => ({
  toast: (document.getElementById('toast') || {}).innerText || '',
  suDisco: JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]').map(v => v.nome),
  schedaAperta: window.voceFissaInModifica
}));
console.log('  doppione:', JSON.stringify(doppione));
c('due omonime sovrapposte sono rifiutate', /valgono negli stessi giorni/.test(doppione.toast), doppione.toast);
c('e sul disco il nome vecchio e\' ancora li\'', doppione.suDisco.filter(n => n === 'Radio taxi').length === 1, doppione.suDisco);
c('la scheda resta aperta per correggere', doppione.schedaAperta === 'radio', doppione.schedaAperta);

// ============================================================
// 5. A UN ANNO GIA' CHIUSO NON SI TORNA
//    Dalla v204 il paletto non e' piu' «un 1° gennaio gia' passato» - quello
//    vietava anche l'anno in corso, cioe' proprio quello che serve: chi si
//    dimenticava di fare il budget il 1° gennaio se lo ritrovava rimandato di
//    dodici mesi - ma «un anno gia' chiuso», che e' l'unico caso che fa danno:
//    riscriverebbe un conguaglio gia' letto. Con l'orologio al 28/12/2026
//    l'anno chiuso e' il 2025, e il 2026 invece si sdoppia (vedi sotto).
// ============================================================
console.log('\n--- 5. indietro non si va ---');
await semina(SPESE_2026);
const indietro = await p.evaluate(() => {
  const esito = sdoppiaVoceFissa('assic', 2025, 1500);
  return {
    esito: esito,
    toast: (document.getElementById('toast') || {}).innerText || '',
    voci: (window.vociFisse || []).map(v => v.slug + '|' + v.importo + '|' + (v.dataFine || ''))
  };
});
console.log('  indietro:', JSON.stringify(indietro));
c('sdoppiare a un anno già chiuso non si fa', indietro.esito === null, indietro.esito);
c('e lo dice, nominando l\'anno e il conguaglio che non si tocca',
  /Il 2025 è un anno già chiuso e il suo conguaglio non si tocca: il budget nuovo può valere dal 1° gennaio 2026 in avanti/.test(indietro.toast), indietro.toast);
c('non e\' nata nessuna gemella e l\'importo e\' quello di prima',
  JSON.stringify(indietro.voci) === JSON.stringify(['assic|1387|', 'radio|3151|']), indietro.voci);
// E l'altro verso del paletto, che e' la richiesta della v204: il 1° gennaio
// dell'ANNO IN CORSO si sdoppia eccome, e la voce vecchia si chiude al 31/12
// dell'anno prima - l'anno chiuso resta congelato lo stesso.
const inCorso = await p.evaluate(() => {
  const n = sdoppiaVoceFissa('assic', 2026, 1500);
  return n ? [n.importo, n.dataInizio, (window.vociFisse || []).find(v => v.slug === 'assic').dataFine] : null;
});
c('mentre il 1° gennaio dell\'anno IN CORSO si sdoppia, e la vecchia si chiude al 31/12/2025',
  !!inCorso && inCorso[0] === 1500 && inCorso[1] === '2026-01-01' && inCorso[2] === '2025-12-31', inCorso);

// ============================================================
// 6. UNA SCADENZA SOLA, UN NOME SOLO NEL MENU
// ============================================================
console.log('\n--- 6. scadenze e menu delle spese ---');
await semina(SPESE_2026);
await p.evaluate(() => sdoppiaVoceFissa('assic', 2027, 1500));
await p.waitForTimeout(350);
const calendario = await p.evaluate(() => ({
  s2026: calendarioScadenze('2026').map(x => x.nome + '|' + x.data),
  s2027: calendarioScadenze('2027').map(x => x.nome + '|' + x.data),
  menu: vociBudgetNelMenu().map(v => v.nome),
  // Il menu delle spese e' scritto in un posto solo (opzioniCategoriaSpesa) e
  // da li' lo prendono il modulo completo e la spesa lampo: si conta li'
  // quante volte compare il nome.
  opzioni: (opzioniCategoriaSpesa(true).match(/>Assicurazione auto</g) || []).length
}));
console.log('  calendario:', JSON.stringify(calendario));
c('nel 2026 la scadenza dell\'assicurazione e\' una sola',
  calendario.s2026.filter(x => /^Assicurazione auto\|/.test(x)).length === 1, calendario.s2026);
c('e nel 2027 e\' una sola anche lei, non due',
  calendario.s2027.filter(x => /^Assicurazione auto\|/.test(x)).length === 1, calendario.s2027);
c('ed e\' quella della voce nuova (10/04/2027)',
  calendario.s2027.includes('Assicurazione auto|2027-04-10'), calendario.s2027);
c('il menu delle categorie non ripete il nome',
  calendario.menu.filter(n => n === 'Assicurazione auto').length === 1, calendario.menu);
c('e nelle opzioni del menu il nome compare una volta sola', calendario.opzioni === 1, calendario.opzioni);

// ============================================================
// 7. RINOMINARE UNA GEMELLA LE RINOMINA TUTTE
// ============================================================
console.log('\n--- 7. il rinomino segue la gemella ---');
const slugGemella = await p.evaluate(() => ((window.vociFisse || []).find(v => v.slug !== 'assic' && v.nome === 'Assicurazione auto') || {}).slug);
await p.evaluate((s) => { window.annoScelto = '2027'; switchTab('categorie'); renderContent(); apriVoceFissa(s); }, slugGemella);
await p.waitForTimeout(400);
await p.evaluate((s) => { document.getElementById('cf-nome-' + s).value = 'Assicurazione auto e furto'; chiudiVoceFissa(); }, slugGemella);
await p.waitForTimeout(600);
const rinominate = await stato();
console.log('  dopo il rinomino:', JSON.stringify(rinominate.map(v => v.slug + '|' + v.nome)));
c('rinominando la gemella si rinomina anche l\'altra',
  rinominate.filter(v => v.nome === 'Assicurazione auto e furto').length === 2, rinominate);
c('e sul disco sono tutt\'e due',
  await p.evaluate(() => JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]')
    .filter(v => v.nome === 'Assicurazione auto e furto').length === 2));
c('i periodi e gli importi non si sono mossi',
  JSON.stringify(rinominate.map(v => v.importo + '|' + v.da + '|' + v.a))
    === JSON.stringify(['1387||2026-12-31', '3151||', '1500|2027-01-01|']), rinominate);

// ============================================================
// 8. A VIDEO, NEL 2027: LA VOCE CHIUSA STA SOTTO, CON L'ANNO SCRITTO
// ============================================================
console.log('\n--- 8. la vista del 2027 ---');
await semina(SPESE_2026);
await p.evaluate(() => sdoppiaVoceFissa('assic', 2027, 1500));
await p.waitForTimeout(350);
const v2027 = await vistaBudget('2027');
console.log('  2027 in elenco:', JSON.stringify(v2027.inElenco));
console.log('  2027 altri anni:', JSON.stringify(v2027.altri));
c('nell\'elenco del 2027 «Assicurazione auto» compare una volta sola',
  v2027.inElenco.filter(t => /Assicurazione auto/.test(t)).length === 1, v2027.inElenco);
c('e dice che vale dal 01/01', v2027.inElenco.some(t => /Assicurazione auto/.test(t) && /dal 01\/01( |§|$)/.test(t)), v2027.inElenco);
c('con il budget nuovo, 1.500,00', v2027.inElenco.some(t => /Assicurazione auto/.test(t) && /budget 1\.500,00/.test(t)), v2027.inElenco);
c('la voce del 2026 non e\' in elenco ma nel pieghevole',
  !!v2027.altri && v2027.altri.some(t => /Assicurazione auto/.test(t)), v2027.altri);
c('e il suo periodo dice l\'anno: «fino al 31/12/2026»',
  (v2027.altri || []).some(t => /fino al 31\/12\/2026/.test(t)), v2027.altri);

// A 320 px le righe delle gemelle non devono sbordare dal loro contenitore:
// e' la larghezza piu' stretta su cui l'app gira.
for (const larghezza of [320, 390]) {
  await p.setViewportSize({ width: larghezza, height: 1400 });
  await p.waitForTimeout(250);
  await p.evaluate(() => {
    const det = [...document.querySelectorAll('details')].find(d => /Budget dei costi fissi/.test(d.innerText));
    // Come sopra: il titolo si cerca nel sommario del pieghevole, se no una
    // frase nuova nella sezione ci manda su un altro <details>.
    const altri = det && [...det.querySelectorAll('details')]
      .find(d => /Voci di altri anni/.test((d.querySelector(':scope > summary') || {}).textContent || ''));
    if (altri) altri.open = true;
  });
  await p.waitForTimeout(200);
  const misure = await p.evaluate(() => {
    const det = [...document.querySelectorAll('details')].find(d => /Budget dei costi fissi/.test(d.innerText));
    const dentro = det.getBoundingClientRect();
    return [...det.querySelectorAll('.divide-y > div')].map(r => {
      const b = r.getBoundingClientRect();
      return { testo: r.textContent.replace(/\s+/g, ' ').trim().slice(0, 28), sbordo: Math.round(b.right - dentro.right) };
    });
  });
  c(`a ${larghezza}px nessuna riga del budget sborda dalla sezione`,
    misure.length > 0 && misure.every(m => m.sbordo <= 1), misure);
}
await p.setViewportSize({ width: 390, height: 1200 });

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
