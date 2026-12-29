// LA PROPOSTA DI BUDGET PER L'ANNO CHE VIENE (v203)
// Il titolare: «Mi piacerebbe che il budget del 2027 lo facessi in automatico,
// considerando le spese che ho avuto, dove ho sforato nel 2026, facendo un
// aumento in eccesso consono, e dove ho risparmiato lasciare sempre il solito
// budget che avevo previsto.» La regola di aumento l'ha scelta lui: lo speso
// arrotondato in su, nessun margine inventato.
// Qui dentro ci sono due cose che costano care se vanno storte, e sono il
// motivo per cui questa prova esiste:
//  1. IL 2026 NON SI DEVE MUOVERE. Applicando la proposta, il conguaglio del
//     2026 - lo storico di quanto ha sforato rispetto alle previsioni, quello
//     che finisce davanti al commercialista - dev'essere identico riga per
//     riga a prima, e con lui budgetAnno, budgetDelGiorno e costoGiornata.
//     La trappola vera e' a un carattere di distanza: i campi del pannello si
//     chiamano «bp-imp-...» e non «cf-imp-...» perche' leggiVociFisse()
//     rilegge i campi «cf-» a video e li scrive sulla voce; con quel nome
//     l'importo del 2027 finirebbe sulla voce del 2026 PRIMA di sdoppiarla,
//     senza data di fine: il budget dell'anno chiuso cambiato di nascosto,
//     cioe' esattamente il guasto che la v201 ha corretto.
//  2. NIENTE SI SALVA DA SOLO. La proposta e' un conto che legge e basta:
//     chiamarla non deve cambiare un byte dell'archivio, e nessuna cifra entra
//     nel budget finche' non e' lui a toccare il tasto.
// Poi i numeri della regola uno per uno (sforato -> lo speso arrotondato in
// su, a 10 dai 100 in su e all'euro sotto; risparmiato -> il previsto resta;
// sforo sotto l'euro -> fermo; mai verso il basso), gli undici motivi con la
// frase giusta a video, le tre trappole del tasto (scheda di voce aperta, piu'
// voci di fila, una cifra illeggibile), la correzione a mano, la riapertura,
// l'avvertenza sulle spese datate dopo oggi, il 1° gennaio e, a marzo, un
// anno in corso su cui non si propone niente mentre il pannello prepara
// l'anno in corso sui conti dell'anno chiuso (v204: lo stacco e' l'anno in
// corso finche' ha strada davanti, quindi il pannello non sparisce piu' dal 2
// gennaio a fine ottobre - vedi prove/testStaccoAnnoInCorso.mjs).
// Orologio fermo al 28/12/2026, mezzogiorno a Torino, come in testBudgetAnni:
// e' il momento in cui si prepara il budget dell'anno che sta per cominciare,
// ed e' l'unico modo perche' lo stacco al 01/01/2027 sia sempre quello giusto
// in qualunque giorno la prova venga lanciata.
// Chromium non e' Safari: il disegno a 320 px e al buio si misura qui, ma il
// tastierino e lo zoom di Safari vanno visti sull'iPhone vero.
//
// Scritta per inchiodare due difetti che questa prova ha trovato e che sono
// stati corretti prima del rilascio, cosi' non tornano: il totale grosso che
// contava un euro di aumento su una voce «invariato» (e calava da solo al
// primo tasto battuto in un campo, perche' l'anteprima rifaceva la somma per
// bene: due totali diversi sulla stessa schermata), e la riga che prometteva
// il bersaglio prima dell'arrotondamento mentre la gemella nasceva con la
// rata arrotondata in su - il numero su cui il titolare decide non era quello
// che gli restava.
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

// ============================================================
//  L'ARCHIVIO DI PROVA: una voce per ogni specie
//  I numeri sono scelti a mano perche' ogni riga caschi in un motivo diverso,
//  e sono scritti qui accanto: quello che la prova si aspetta non si ricava
//  rifacendo il conto dell'app (sarebbe la stessa formula che si controlla),
//  si scrive a mano e basta.
// ============================================================
// Una voce «al giorno» che casca esattamente su «invariato»: 79 € l'anno
// spalmati sui 365 giorni. Con 80 € spesi il bersaglio dell'anno nuovo
// diventa 80 e l'importo del giorno salirebbe di 0,0035 €, che arrotondato al
// centesimo ridarebbe la stessa cifra di adesso: la voce resta «sempre» e non
// si sdoppia niente. E' una cifra di coltello, trovata apposta: e' l'unico
// modo di far passare da quel ramo, e un ramo che nessuna prova attraversa
// domani puo' sparire senza che nessuno se ne accorga.
const IMPORTO_INVARIATO = 79 / 365;
const VOCI = [
  // sforata grossa, sopra i 100: previsto 1387, speso 1512,40 -> anno a 1520
  { slug: 'assic',   nome: 'Assicurazione auto',       importo: 1387, unita: 'anno',   tipo: 'scadenza', scadenza: '2026-04-10', dataInizio: '', dataFine: '' },
  // sforata, voce AL GIORNO: previsto 3.832,50 (10,50 x 365), speso 3.900
  { slug: 'radio',   nome: 'Radio taxi',               importo: 10.50, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // sforata, voce A CONSUMO: previsto 6.500, speso 7.120 -> parole da consumo
  { slug: 'carb',    nome: 'Carburante',               importo: 6500, unita: 'anno',   tipo: 'consumo',  scadenza: '', dataInizio: '', dataFine: '' },
  // risparmiata, voce AL MESE: previsto 9.564 (797 x 12), speso 8.000
  { slug: 'finanz',  nome: 'Finanziamento licenza',    importo: 797,  unita: 'mese',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // mai registrata: previsto 1.642,50, nessuna spesa
  { slug: 'commerc', nome: 'Commercialista',           importo: 4.50, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // nata a meta' anno: dal 1 luglio, sforata ma su 184 giorni su 365
  { slug: 'lavaggio', nome: 'Lavaggio',                importo: 25,   unita: 'mese',   tipo: 'scadenza', scadenza: '', dataInizio: '2026-07-01', dataFine: '' },
  // gia' sdoppiata: il 2027 e' gia' deciso
  { slug: 'gomme',      nome: 'Gomme',                 importo: 40,   unita: 'mese',   tipo: 'consumo',  scadenza: '', dataInizio: '', dataFine: '2026-12-31' },
  { slug: 'gomme-2027', nome: 'Gomme',                 importo: 45,   unita: 'mese',   tipo: 'consumo',  scadenza: '', dataInizio: '2027-01-01', dataFine: '' },
  // chiusa dal titolare, senza gemella: nel 2027 non vale piu'
  { slug: 'telepass', nome: 'Telepass',                importo: 3,    unita: 'mese',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '2026-12-31' },
  // sforo di pochi centesimi: previsto 120, speso 120,40
  { slug: 'bollo',   nome: 'Bollo auto',               importo: 120,  unita: 'anno',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // sforo piccolo sotto i 100 euro l'anno: previsto 60, speso 62,30 -> 63
  { slug: 'pec',     nome: 'Casella PEC',              importo: 60,   unita: 'anno',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // il conto ridarebbe la cifra di adesso
  { slug: 'inv',     nome: 'Cassetta pronto soccorso', importo: IMPORTO_INVARIATO, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  // importo battuto male: c'e' un importo, ma il budget dell'anno e' zero
  { slug: 'spicci',  nome: 'Spiccioli di cassa',       importo: 0.000001, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
];
const SPESE = [
  { id: 'a1', data: '2026-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto',               metodo: 'Bonifico', importo: 1387 },
  { id: 'a2', data: '2026-10-02', tipo: 'USCITA', categoria: 'Assicurazione auto - integrazione', metodo: 'Bonifico', importo: 125.40 },
  { id: 'r1', data: '2026-06-30', tipo: 'USCITA', categoria: 'Radio taxi - canone',              metodo: 'Bonifico', importo: 3900 },
  { id: 'c1', data: '2026-05-05', tipo: 'USCITA', categoria: 'Carburante',                       metodo: 'Carta',    importo: 7120 },
  { id: 'f1', data: '2026-03-10', tipo: 'USCITA', categoria: 'Finanziamento licenza',            metodo: 'Bonifico', importo: 8000 },
  { id: 'l1', data: '2026-09-15', tipo: 'USCITA', categoria: 'Lavaggio',                         metodo: 'Contanti', importo: 220 },
  { id: 'g1', data: '2026-05-05', tipo: 'USCITA', categoria: 'Gomme',                            metodo: 'Carta',    importo: 700 },
  { id: 't1', data: '2026-02-01', tipo: 'USCITA', categoria: 'Telepass',                         metodo: 'Carta',    importo: 60 },
  { id: 'b1', data: '2026-01-20', tipo: 'USCITA', categoria: 'Bollo auto',                       metodo: 'Carta',    importo: 120.40 },
  { id: 'p1', data: '2026-03-01', tipo: 'USCITA', categoria: 'Casella PEC',                      metodo: 'Carta',    importo: 62.30 },
  { id: 'i1', data: '2026-03-03', tipo: 'USCITA', categoria: 'Cassetta pronto soccorso',         metodo: 'Carta',    importo: 80 },
  { id: 's1', data: '2026-03-03', tipo: 'USCITA', categoria: 'Spiccioli di cassa',               metodo: 'Contanti', importo: 5 }
];
// Le due spese gia' registrate con data futura: il 29 e il 30 dicembre. A oggi
// non entrano nel conguaglio - e quindi nemmeno nella proposta - e il pannello
// lo deve dire.
const FUTURE = [
  { id: 'z1', data: '2026-12-29', tipo: 'USCITA', categoria: 'Assicurazione auto - rata', metodo: 'Bonifico', importo: 200 },
  { id: 'z2', data: '2026-12-30', tipo: 'USCITA', categoria: 'Carburante',                metodo: 'Carta',    importo: 300 }
];
// I motivi che si fabbricano solo con un archivio tutto loro: le cifre fuori
// scala (il conto non torna) e l'anno ancora troppo indietro.
const VOCI_STORTE = [
  { slug: 'fuoriscala', nome: 'Voce fuori scala', importo: 1e300, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
];
const SPESE_STORTE = [
  { id: 'q1', data: '2026-03-03', tipo: 'USCITA', categoria: 'Voce fuori scala', metodo: 'Carta', importo: 1e305 }
];

const SOMMARIO = 'details[ontoggle*="budget-nuovo"] > summary';
const b = await chromium.launch();

// Una pagina nuova con l'orologio fermo dove si vuole: cambiare ora a meta'
// prova vorrebbe dire fidarsi che niente abbia gia' letto la data.
const apri = async ({ larghezza = 390, tema = 'chiaro', quando = '2026-12-28T11:00:00Z' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: larghezza, height: 1400 }, locale: 'it-IT',
                                   timezoneId: 'Europe/Rome', colorScheme: tema === 'scuro' ? 'dark' : 'light' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(quando));
  p.on('pageerror', e => erroriJS.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP); await p.evaluate(() => localStorage.clear()); await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  return { p, ctx };
};

// Semina l'archivio e porta la schermata sul budget. I messaggi si registrano
// tutti: «un messaggio solo alla fine» e' una cosa che si conta.
const semina = async (p, voci, spese, anno) => {
  await p.evaluate(({ voci, spese, anno }) => {
    window.vociFisse = JSON.parse(JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse', JSON.stringify(voci));
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_apri_budget', '1');
    // Le proposte dal registro non c'entrano con questa prova e riempirebbero
    // la schermata.
    localStorage.setItem('taxi_budget_proposte_no', JSON.stringify(['carburante', 'inps-rate-fisse']));
    window.dailyRecords = JSON.parse(JSON.stringify(spese));
    localStorage.setItem('taxi_records', JSON.stringify(spese));
    window.shifts = []; window.scadenze = []; window.veicoli = [];
    window.annoScelto = anno; window.versioneDati = (window.versioneDati || 0) + 1;
    window.voceFissaInModifica = null; window.domandaQuandoVale = null;
    window.importoVocePrima = null; window.nomeVocePrima = null; window.conguaglioAperto = null;
    if (!window.__showToastVero) {
      window.__showToastVero = window.showToast;
      window.showToast = function (t) { (window.__msg = window.__msg || []).push(String(t)); return window.__showToastVero.apply(this, arguments); };
    }
    window.__msg = [];
    switchTab('categorie'); renderContent();
  }, { voci, spese, anno });
  await p.waitForTimeout(400);
};

const messaggi = (p) => p.evaluate(() => (window.__msg || []).slice());
const toastAVideo = (p) => p.evaluate(() => String((document.getElementById('toast') || {}).innerText || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim());

// Il pannello si apre DAL SUO SOMMARIO, che e' il gesto vero; e si apre solo
// se e' chiuso, se no il tocco lo richiuderebbe.
const apriPannello = async (p) => {
  const chiuso = await p.evaluate(() => { const d = document.querySelector('details[ontoggle*="budget-nuovo"]'); return d ? !d.open : null; });
  if (chiuso) await p.click(SOMMARIO);
  await p.waitForTimeout(300);
  return chiuso;
};

// LE CIFRE SI BATTONO PASSANDO DI QUI, I TASTI SI TOCCANO PASSANDO DI QUI
// Se il campo o il tasto non c'e', la prova lo dice e tira dritto invece di
// restare trenta secondi ad aspettarlo e morire a meta': rimettendo a mano il
// difetto dei campi chiamati «cf-imp-» (che sarebbe il budget del 2026
// cambiato di nascosto) la prova si fermava li', e i controlli che contano i
// danni veri - il conguaglio del 2026 e le gemelle - non venivano nemmeno
// eseguiti. Una prova che arriva in fondo dice molto di piu'.
const battiCifra = async (p, slug, valore) => {
  const ci = await p.evaluate(s => !!document.getElementById('bp-imp-' + s), slug);
  c(`c'e' il campo da battere di «${slug}» (bp-imp-${slug})`, ci);
  if (!ci) return false;
  await p.fill('#bp-imp-' + slug, valore);
  await p.waitForTimeout(200);
  return true;
};
const toccaIlTasto = async (p) => {
  const ci = await p.evaluate(() => !!document.getElementById('bp-tasto'));
  c('c\'e\' il tasto che applica la proposta', ci);
  if (!ci) return false;
  await p.click('#bp-tasto');
  await p.waitForTimeout(700);
  return true;
};

// Quello che il pannello mostra. Le righe si cercano dalla classe «nome-voce»,
// che e' dell'app e dice cosa quell'elemento e': agganciarsi al testo di tutto
// il blocco (o a una classe di Tailwind) e' la fragilita' che in
// testBudgetAnni ha gia' fatto danni.
const pannello = (p) => p.evaluate(() => {
  const det = document.querySelector('details[ontoggle*="budget-nuovo"]');
  if (!det) return null;
  const pulito = (t) => String(t || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  const righe = [...det.querySelectorAll('.nome-voce')].map(n => n.closest('div')).filter(Boolean);
  const testo = (e) => pulito(e.textContent);
  return {
    aperto: det.open,
    sommario: pulito((det.querySelector(':scope > summary') || {}).textContent),
    testo: pulito(det.textContent),
    righe: righe.map(r => {
      const i = r.querySelector('input');
      return { nome: pulito((r.querySelector('.nome-voce') || {}).textContent), testo: testo(r),
               campo: i ? i.value : null, id: i ? i.id : null };
    }),
    tasto: (() => { const t = document.getElementById('bp-tasto'); return t ? pulito(t.textContent) : null; })(),
    totale: (() => { const t = document.getElementById('bp-totale'); return t ? pulito(t.textContent) : null; })(),
    diff: (() => { const t = document.getElementById('bp-diff'); return t ? pulito(t.textContent) : null; })()
  };
});

// I conti di un anno, presi dal motore. Si arrotonda al milionesimo - molto
// piu' fine del centesimo - solo per non inciampare nel pulviscolo dei
// decimali: quello che si confronta e' «identico», non «simile».
const GIORNI_2026 = ['2026-01-01', '2026-03-03', '2026-04-12', '2026-06-30', '2026-09-15', '2026-12-31'];
const conti = (p, anno, giorni) => p.evaluate(({ anno, giorni }) => {
  const t = (x) => Math.round(x * 1e6) / 1e6;
  const cg = conguaglioAnno(anno);
  const usciteDi = (g) => (window.dailyRecords || []).filter(r => r.tipo === 'USCITA' && r.data === g);
  return {
    righe: cg.righe.map(r => ({ slug: r.slug, nome: r.nome, budget: t(r.budget), maturato: t(r.maturato),
                                speso: t(r.speso), movimenti: r.movimenti, differenza: t(r.budget - r.speso),
                                giorniCoperti: r.giorniCoperti, movimentiDentro: (r.voci || []).map(x => x.id).sort().join(',') })),
    budget: t(cg.budget), maturato: t(cg.maturato), speso: t(cg.speso), differenza: t(cg.differenza),
    budgetAnno: t(budgetAnno(anno)),
    giorni: giorni.map(g => ({ g, budgetGiorno: t(budgetDelGiorno(g)),
                               costo: t(costoGiornata(g, usciteDi(g)).totale),
                               fuoriBudget: t(costoGiornata(g, usciteDi(g)).fuoriBudget),
                               aBudget: t(costoGiornata(g, usciteDi(g)).budget) }))
  };
}, { anno, giorni });

const vociOra = (p) => p.evaluate(() => (window.vociFisse || [])
  .map(v => [v.slug, v.nome, Math.round(v.importo * 1e6) / 1e6, v.unita, v.tipo, v.scadenza || '', v.dataInizio || '', v.dataFine || '']));

// L'archivio al byte: tutto il localStorage piu' quello che l'app tiene in
// memoria. «La proposta non scrive niente» si misura cosi' e non altrimenti.
const impronta = (p) => p.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return JSON.stringify({ ls: o, voci: window.vociFisse, rec: window.dailyRecords });
});

const righeProposta = (p, anno) => p.evaluate((a) => propostaBudgetProssimoAnno(a).righe
  .map(r => [r.slug, r.motivo, r.previsto, r.speso, r.previstoNuovo, r.proposto, r.proponibile]), String(anno));

// ============================================================
// 1. IL PANNELLO NASCE CHIUSO, E SI APRE DAL SUO SOMMARIO
// ============================================================
console.log('\n--- 1. il pannello: chiuso di suo, aperto dal sommario ---');
const { p, ctx } = await apri({});
await semina(p, VOCI, SPESE, '2026');
let v = await pannello(p);
console.log('  sommario: ' + (v && v.sommario));
c('il pannello del budget dell\'anno nuovo c\'e\'', !!v);
c('ed e\' chiuso di suo: chi apre il budget non se lo trova in mezzo', !!v && v.aperto === false, v && v.aperto);
c('il sommario dice da che anno a che anno', !!v && /Prepara il budget del 2027 sui conti del 2026/.test(v.sommario), v && v.sommario);
c('e quante voci alzerebbe, con il totale di prima e quello dopo',
  !!v && /\d+ voci da alzare/.test(v.sommario) && /€ → [\d.]+,\d{2} €/.test(v.sommario), v && v.sommario);
c('e promette che niente si salva da solo', !!v && /nessuna cifra si salva da sola/.test(v.sommario), v && v.sommario);
const eraChiuso = await apriPannello(p);
v = await pannello(p);
c('toccando il sommario si apre', eraChiuso === true && !!v && v.aperto === true, { eraChiuso, aperto: v && v.aperto });
c('e dentro c\'e\' una riga per ogni voce del 2026 (12, la gemella del 2027 no)',
  !!v && v.righe.length === 12, v && v.righe.map(r => r.nome));

// ============================================================
// 2. LA PROPOSTA NON SCRIVE NIENTE
// ============================================================
console.log('\n--- 2. la proposta legge e basta ---');
const primaDelConto = await impronta(p);
const conto = await p.evaluate(() => {
  const r = propostaBudgetProssimoAnno('2026');
  return { anno: r.anno, annoNuovo: r.annoNuovo, daCambiare: r.daCambiare, totaleOra: r.totaleOra,
           totaleProposto: r.totaleProposto, righe: r.righe.length, inCorso: r.inCorso, aOggi: r.aOggi,
           quota: Math.round(r.quotaAnno * 1000) / 1000, avanti: r.abbastanzaAvanti,
           futuri: r.futuri, importoFuturi: r.importoFuturi };
});
const dopoIlConto = await impronta(p);
console.log('  conto: ' + JSON.stringify(conto));
c('chiamare propostaBudgetProssimoAnno lascia l\'archivio identico al byte',
  primaDelConto === dopoIlConto, { diverso: primaDelConto.length !== dopoIlConto.length });
c('la proposta e\' «2026 → 2027»', conto.anno === '2026' && conto.annoNuovo === '2027', conto);
c('e il 2026 risulta abbastanza avanti (99%)', conto.avanti === true && conto.quota > 0.98, conto.quota);
// Rifatta due volte di fila deve dire la stessa cosa: se scrivesse qualcosa
// da qualche parte, la seconda cambierebbe.
const bis = await p.evaluate(() => JSON.stringify(propostaBudgetProssimoAnno('2026').righe));
const ter = await p.evaluate(() => JSON.stringify(propostaBudgetProssimoAnno('2026').righe));
c('e rifarla due volte di fila dà lo stesso risultato', bis === ter);

// ============================================================
// 3. I NUMERI DELLA REGOLA, UNO PER UNO
//    La regola e' quella del titolare: lo speso arrotondato in su, a 10 dai
//    100 in su e all'euro sotto; mai verso il basso.
// ============================================================
console.log('\n--- 3. la regola dell\'aumento ---');
const REGOLA = [
  [1387, 1512.40, 1520, 'sforo grosso: 1.512,40 sale alla decina, 1.520'],
  [60,   62.30,   63,   'sotto i 100 si arrotonda all\'euro: 62,30 -> 63'],
  [99,   99.20,   100,  'anche a cavallo dei 100, se lo speso sta sotto: 99,20 -> 100'],
  [100,  100.01,  110,  'dai 100 in su comanda la decina: 100,01 -> 110'],
  [3832.50, 3900, 3900, 'una cifra gia\' tonda non sale di un passo intero'],
  [1387, 1387,    1387, 'speso uguale al previsto: il previsto resta'],
  [1387, 1386.99, 1387, 'risparmiato di un centesimo: il previsto resta'],
  [1387, 900,     1387, 'risparmiato tanto: MAI verso il basso'],
  [300,  300.0000001, 300, 'il pulviscolo dei decimali non fa salire di 10']
];
const regola = await p.evaluate((casi) => casi.map(([prev, sp]) => regolaAumentoBudget(prev, sp)), REGOLA.map(x => [x[0], x[1]]));
REGOLA.forEach(([prev, sp, atteso, perche], i) => {
  c(`${perche} (${prev} / ${sp} -> ${atteso})`, Math.abs(regola[i] - atteso) < 0.005, { visto: regola[i], atteso });
});
const arrot = await p.evaluate(() => [10.684931506849315, 10.69, 0, -5, 0.000001]
  .map(x => arrotondaImportoProposto(x)));
c('l\'importo proposto si arrotonda al centesimo VERSO L\'ALTO (10,684931 -> 10,69)', arrot[0] === 10.69, arrot);
c('e una cifra gia\' al centesimo resta quella', arrot[1] === 10.69, arrot);
c('zero e negativi valgono zero', arrot[2] === 0 && arrot[3] === 0, arrot);

const righe = await righeProposta(p, 2026);
const riga = (s) => righe.find(x => x[0] === s);
console.log('  slug | motivo | previsto | speso | previstoNuovo | proposto');
righe.forEach(x => console.log('   ' + x.slice(0, 6).join(' | ')));
c('SFORATA: l\'assicurazione passa da 1.387 a 1.520 (lo speso 1.512,40 in su alla decina)',
  riga('assic')[4] === 1520 && riga('assic')[5] === 1520, riga('assic'));
c('SFORATA SOTTO I 100: la PEC passa da 60 a 63 (lo speso 62,30 in su all\'euro)',
  riga('pec')[4] === 63 && riga('pec')[5] === 63, riga('pec'));
c('A CONSUMO: il carburante passa da 6.500 a 7.120, cioe\' il consumo vero',
  riga('carb')[4] === 7120 && riga('carb')[5] === 7120, riga('carb'));
c('AL GIORNO: la radio propone 10,69 al giorno (3.900 l\'anno / 365, in su)',
  riga('radio')[5] === 10.69, riga('radio'));
// IL NUMERO A VIDEO E' IL BUDGET CHE NASCERA', NON IL BERSAGLIO
// Il bersaglio del conto e' 3.900, ma la rata si arrotonda in su al centesimo
// e 10,69 x 365 fa 3.901,85: e' quello che il titolare si ritrovera' nel
// budget del 2027, quindi e' quello che dev'essere scritto sulla riga e nel
// totale. Mostrare 3.900 vorrebbe dire promettere un budget che non nasce, e
// lo scarto ci sta su ogni voce al giorno e al mese.
c('e la riga porta quello che la gemella varra\' davvero: 3.901,85, non il bersaglio 3.900',
  riga('radio')[4] === 3901.85, riga('radio'));
c('MAI VERSO IL BASSO: 3.901,85 non e\' meno dei 3.900 spesi davvero',
  riga('radio')[4] >= riga('radio')[3], riga('radio'));
c('RISPARMIATA: il finanziamento resta 797 al mese, la previsione e\' sua',
  riga('finanz')[4] === 9564 && riga('finanz')[5] === 797 && riga('finanz')[6] === false, riga('finanz'));
c('SFORO SOTTO L\'EURO: il bollo sforato di 0,40 resta fermo a 120',
  riga('bollo')[4] === 120 && riga('bollo')[5] === 120 && riga('bollo')[6] === false, riga('bollo'));
// La promessa «mai verso il basso» vale riga per riga, su tutto l'elenco.
c('nessuna riga proposta sta sotto l\'importo di adesso',
  righe.filter(x => x[5] !== null).every(x => x[5] >= VOCI.find(v => v.slug === x[0]).importo - 1e-9),
  righe.filter(x => x[5] !== null).map(x => [x[0], x[5]]));
c('e solo le righe «aumento» sono proponibili',
  righe.every(x => x[6] === (x[1] === 'aumento')), righe.map(x => [x[0], x[1], x[6]]));
c('le voci da alzare sono quattro', conto.daCambiare === 4, righe.filter(x => x[6]).map(x => x[0]));

// ============================================================
// 4. GLI UNDICI MOTIVI, E LA FRASE GIUSTA A VIDEO
// ============================================================
console.log('\n--- 4. i motivi ---');
const ATTESI = {
  assic: 'aumento', radio: 'aumento', carb: 'aumento', pec: 'aumento',
  finanz: 'risparmiato', commerc: 'maiRegistrata', lavaggio: 'parziale',
  gomme: 'gemella', telepass: 'finita', bollo: 'sforoMinimo',
  inv: 'invariato', spicci: 'senzaPrevisione'
};
Object.keys(ATTESI).forEach(s => {
  c(`«${s}» dice «${ATTESI[s]}»`, !!riga(s) && riga(s)[1] === ATTESI[s], riga(s));
});
v = await pannello(p);
const dice = (nome, rx) => { const r = (v.righe || []).find(x => x.nome === nome); return !!r && rx.test(r.testo); };
c('a video la sforata spiega di quanto, e che la cifra e\' lo speso vero',
  dice('Assicurazione auto', /hai speso 125,40 € più del previsto: la proposta è quello che hai pagato davvero, arrotondato in su/), v.righe.map(r => r.nome));
c('la voce A CONSUMO parla di consumo, non di sforo',
  dice('Carburante', /ne hai consumato 620,00 € più di quanto avevi previsto/) && dice('Carburante', /Non è un prezzo già deciso, è una previsione/),
  (v.righe.find(r => r.nome === 'Carburante') || {}).testo);
c('la risparmiata dice che la previsione resta la sua, e non si abbassa da sola',
  dice('Finanziamento licenza', /sei rimasto dentro il budget, 1\.564,00 € in meno: la previsione del 2027 resta la tua, 797,00 €\/mese/),
  (v.righe.find(r => r.nome === 'Finanziamento licenza') || {}).testo);
c('lo sforo minimo dice che un budget non si muove per cosi\' poco',
  dice('Bollo auto', /Hai sforato di 0,40 €: un budget non si muove per così poco\. Resta 120,00 €\/anno/),
  (v.righe.find(r => r.nome === 'Bollo auto') || {}).testo);
c('la mai registrata invita a registrare la spesa',
  dice('Commercialista', /non hai registrato nessuna spesa su questa voce/), (v.righe.find(r => r.nome === 'Commercialista') || {}).testo);
c('la parziale dice quanti giorni ha coperto (184 su 365)',
  dice('Lavaggio', /ha coperto 184 giorni del 2026 su 365/), (v.righe.find(r => r.nome === 'Lavaggio') || {}).testo);
c('la gia\' sdoppiata dice che il 2027 e\' gia\' impostato e che qui non si tocca niente',
  dice('Gomme', /Il budget del 2027 per questa voce è già impostato/) && dice('Gomme', /Qui non tocco niente/),
  (v.righe.find(r => r.nome === 'Gomme') || {}).testo);
c('la chiusa dice che l\'ha chiusa lui e che non la si riapre',
  dice('Telepass', /Questa voce l'hai chiusa tu: nel 2027 non vale più, e non la riapro io/), (v.righe.find(r => r.nome === 'Telepass') || {}).testo);
c('l\'invariata dice che il conto ridà la cifra di adesso',
  dice('Cassetta pronto soccorso', /Il conto ridà la cifra che hai adesso/), (v.righe.find(r => r.nome === 'Cassetta pronto soccorso') || {}).testo);
c('la senza previsione chiede prima una previsione',
  dice('Spiccioli di cassa', /non aveva un budget da cui partire: scrivi prima una previsione/), (v.righe.find(r => r.nome === 'Spiccioli di cassa') || {}).testo);
c('il campo da battere c\'e\' solo sulle quattro voci da alzare',
  v.righe.filter(r => r.id).map(r => r.id).sort().join(' ') === 'bp-imp-assic bp-imp-carb bp-imp-pec bp-imp-radio',
  v.righe.filter(r => r.id).map(r => [r.id, r.campo]));
c('e porta gia\' scritta la cifra proposta, con la virgola',
  (v.righe.find(r => r.id === 'bp-imp-assic') || {}).campo === '1520,00'
  && (v.righe.find(r => r.id === 'bp-imp-radio') || {}).campo === '10,69', v.righe.filter(r => r.id).map(r => [r.id, r.campo]));
c('il pannello dice che due voci stanno nel totale con la cifra del 2026 (la gia\' impostata e la chiusa)',
  /2 voci sono già impostate per il 2027 oppure le hai chiuse/.test(v.testo), v.testo.slice(0, 400));

// I DUE TOTALI GROSSI, CONTATI A MANO
// «previsione 2026, in tutto» e' la somma dei dodici previsti:
//   1.387 + 3.832,50 + 6.500 + 9.564 + 1.642,50 + 150 + 480 + 36 + 120 + 60
//   + 79 + 0 = 23.851,00 €.
// «con la proposta, nel 2027» e' la stessa somma con le quattro voci alzate,
// ognuna per quello che varra' DAVVERO (la rata arrotondata in su, per le volte
// che entra nel 2027) e non per il bersaglio del conto:
//   +133 (assicurazione) +69,35 (radio: 3.901,85 - 3.832,50) +620 (carburante)
//   +3 (PEC) = 24.676,35 €. Le altre otto non cambiano di un centesimo - chi ha
//   risparmiato tiene la sua previsione, la gia' impostata e la chiusa ci
//   stanno con la cifra del 2026, e la voce «invariato» resta quella che e':
//   il conto le ridarebbe la cifra che ha adesso, quindi il suo 2027 e' il suo
//   2026. Contarla per il bersaglio arrotondato sarebbe un euro di aumento su
//   una voce che non si tocca.
const atteso = await p.evaluate(() => {
  const q = propostaBudgetProssimoAnno('2026');
  const f = (x) => String(formatCurrency(x)).replace(/\u00a0/g, ' ');
  return { totale: f(q.totaleProposto), ora: f(q.totaleOra),
           righe: q.righe.filter(r => r.proponibile).map(r => [r.slug, f(r.previstoNuovo)]) };
});
c('la previsione del 2026 a video e\' 23.851,00 €, contata a mano',
  /23\.851,00 €/.test(v.testo) && atteso.ora === '23.851,00 €', [atteso.ora, v.testo.slice(0, 200)]);
c('il totale «con la proposta, nel 2027» e\' 24.676,35 €, contato a mano',
  v.totale === '24.676,35 €', { aVideo: v.totale, dalConto: atteso.totale, aMano: '24.676,35 €' });
c('e la differenza e\' l\'aumento vero, +825,35 € all\'anno',
  v.diff === "+825,35 € all'anno", v.diff);
c('e ogni riga porta il suo valore annuo del conto',
  atteso.righe.every(([slug, t]) => (v.righe.find(r => r.id === 'bp-imp-' + slug) || { testo: '' }).testo.includes('nel 2027 fa ' + t)),
  atteso.righe);
// TOCCARE UN CAMPO NON DEVE CAMBIARE IL TOTALE
// Ribattuta nel campo la stessa identica cifra proposta, l'anteprima rifa' la
// somma: se la cifra grande balla, sulla stessa schermata ci sono due totali
// diversi per la stessa proposta, e non si sa quale credere.
await battiCifra(p, 'radio', '10,69');
const dopoRibattuta = await pannello(p);
c('ribattendo nel campo la stessa cifra proposta il totale non balla',
  dopoRibattuta.totale === v.totale, { prima: v.totale, dopo: dopoRibattuta.totale });

// ============================================================
// 5. PRIMA TRAPPOLA: CON UNA SCHEDA DI VOCE APERTA NON SI APPLICA NIENTE
//    Due meccanismi che scrivono la stessa voce si pestano i piedi: la scheda
//    rilegge i suoi campi «cf-» al salvataggio e disferebbe lo sdoppiamento.
// ============================================================
console.log('\n--- 5. trappola: la scheda di una voce aperta ---');
await semina(p, VOCI, SPESE, '2026');
await apriPannello(p);
await p.evaluate(() => apriVoceFissa('radio'));
await p.waitForTimeout(400);
v = await pannello(p);
c('il pannello avvisa che una scheda e\' aperta, e dice quale',
  !!v && /Stai modificando «Radio taxi»/.test(v.testo), v && v.testo.slice(0, 300));
const primaDelTasto = await impronta(p);
await p.evaluate(() => { window.__msg = []; });
await toccaIlTasto(p);
let msg = await messaggi(p);
console.log('  messaggi: ' + JSON.stringify(msg));
c('il tasto rifiuta e non scrive NIENTE', await impronta(p) === primaDelTasto);
c('e lo dice nominando la scheda da chiudere',
  msg.length === 1 && /Prima chiudi la scheda di «Radio taxi» con «Fatto»/.test(msg[0]), msg);
c('nessuna gemella e\' nata', !(await vociOra(p)).some(x => /-2027$/.test(x[0]) && x[0] !== 'gomme-2027'), await vociOra(p));

// ============================================================
// 6. SECONDA TRAPPOLA: UNA CIFRA ILLEGGIBILE FERMA TUTTO
//    Prima si controlla tutto, poi si scrive: mezza proposta dentro e mezza
//    fuori sarebbe peggio di niente.
// ============================================================
console.log('\n--- 6. trappola: una cifra che non si capisce ---');
await semina(p, VOCI, SPESE, '2026');
await apriPannello(p);
await battiCifra(p, 'assic', 'boh');
v = await pannello(p);
c('la riga con la cifra illeggibile dice «?» invece di un valore inventato',
  /nel 2027 fa \?/.test((v.righe.find(r => r.id === 'bp-imp-assic') || { testo: '' }).testo),
  (v.righe.find(r => r.id === 'bp-imp-assic') || {}).testo);
// E il tasto smette di promettere un'applicazione che non puo' fare: con una
// cifra da correggere, «Imposta il budget 2027 su 4 voci» sarebbe un tasto che
// dice una cosa e ne fa un'altra (si tocca, e rifiuta).
c('e il tasto chiede di correggere quella cifra, invece di promettere le 4 voci',
  /^Correggi la cifra di «Assicurazione auto»$/.test(v.tasto || ''), v.tasto);
const primaDellaStorta = await impronta(p);
await p.evaluate(() => { window.__msg = []; });
await toccaIlTasto(p);
msg = await messaggi(p);
console.log('  messaggi: ' + JSON.stringify(msg));
c('con una cifra illeggibile non si applica NIENTE: archivio intatto', await impronta(p) === primaDellaStorta);
c('nessuna gemella e\' nata, nemmeno per le altre tre voci',
  (await vociOra(p)).filter(x => /-2027$/.test(x[0])).length === 1, await vociOra(p));
c('e il messaggio nomina la voce e dice che non ha cambiato niente',
  msg.length === 1 && /«Assicurazione auto»/.test(msg[0]) && /Non ho cambiato niente/.test(msg[0]), msg);
// LA NOTTE DI CAPODANNO: UNA RIGA CHE NASCE DOPO IL DISEGNO
// Pannello disegnato il 31 dicembre alle 23:59, tasto toccato un minuto dopo:
// a mezzanotte l'anno si chiude, una spesa datata 30 dicembre entra nello
// speso, e il bollo - che era «sforo minimo» per 40 centesimi - diventa
// «aumento» senza avere un campo in pagina. Qui si rifa' la stessa cosa senza
// toccare l'orologio: si aggiunge la spesa che manca SENZA ridisegnare, che e'
// esattamente lo stato in cui si trova la schermata di quella notte.
// Il titolare non deve sentirsi dire che ha scritto male una cifra che non ha
// mai scritto: e' l'unica notte dell'anno in cui questa schermata si usa.
{
  await semina(p, VOCI, SPESE, '2026');
  await apriPannello(p);
  const vPrima = await pannello(p);
  c('prima: il bollo e\' «sforo minimo» e non ha un campo',
    !vPrima.righe.some(r => r.id === 'bp-imp-bollo')
    && /un budget non si muove per così poco/.test((vPrima.righe.find(r => r.nome === 'Bollo auto') || { testo: '' }).testo),
    vPrima.righe.filter(r => r.id).map(r => r.id));
  const primaDiMezzanotte = await impronta(p);
  await p.evaluate(() => {
    // La schermata resta quella di prima: si cambia solo l'archivio, come fa
    // mezzanotte spostando il confine dello «speso».
    window.dailyRecords.push({ id: 'cap', data: '2026-12-15', tipo: 'USCITA', categoria: 'Bollo auto', metodo: 'Carta', importo: 1.40 });
    localStorage.setItem('taxi_records', JSON.stringify(window.dailyRecords));
    window.versioneDati = (window.versioneDati || 0) + 1;
    window.__msg = [];
  });
  const q = await p.evaluate(() => propostaBudgetProssimoAnno('2026').righe
    .filter(r => r.proponibile).map(r => r.slug));
  c('adesso il bollo e\' nella proposta, ma il suo campo in pagina non c\'e\'',
    q.includes('bollo') && !(await p.evaluate(() => !!document.getElementById('bp-imp-bollo'))), q);
  const dopoMezzanotte = await impronta(p);
  await toccaIlTasto(p);
  msg = await messaggi(p);
  console.log('  messaggi: ' + JSON.stringify(msg));
  c('il tasto non applica niente: archivio intatto', await impronta(p) === dopoMezzanotte);
  c('e NON lo accusa di aver scritto male una cifra',
    msg.length === 1 && !/non si capisce/.test(msg[0]) && !/scrivi solo numeri/.test(msg[0]), msg);
  c('dice invece che la schermata non e\' piu\' aggiornata e di riaprirla',
    msg.length === 1 && /non è più aggiornata/.test(msg[0]) && /«Bollo auto»/.test(msg[0])
    && /[Rr]iapri il pannello/.test(msg[0]) && /non ho cambiato niente/i.test(msg[0]), msg);
  // Riaperto il pannello il bollo ha il suo campo, e si applica senza storie.
  await p.evaluate(() => { renderContent(); window.__msg = []; });
  await p.waitForTimeout(300);
  await apriPannello(p);
  const vDopo = await pannello(p);
  c('riaperto, il bollo ha il suo campo con la cifra proposta (130,00)',
    (vDopo.righe.find(r => r.id === 'bp-imp-bollo') || {}).campo === '130,00',
    vDopo.righe.filter(r => r.id).map(r => [r.id, r.campo]));
  // L'archivio torna com'era: le prove che seguono contano sulle stesse cifre.
  await semina(p, VOCI, SPESE, '2026');
  c('e l\'archivio di partenza si rimette a posto per le prove che seguono',
    await impronta(p) === primaDiMezzanotte);
}
// Lo zero e il negativo sono illeggibili come «boh»: un budget a zero non si
// propone, e uno negativo nemmeno.
for (const cifra of ['0', '-40']) {
  await semina(p, VOCI, SPESE, '2026');
  await apriPannello(p);
  await battiCifra(p, 'pec', cifra);
  const prima = await impronta(p);
  await toccaIlTasto(p);
  c(`«${cifra}» nel campo ferma tutto e non scrive niente`, await impronta(p) === prima);
}

// ============================================================
// 7. CORREGGERE UNA CIFRA A MANO, E APPLICARE: IL 2026 NON SI MUOVE
//    E' il controllo che vale da solo tutta la prova.
// ============================================================
console.log('\n--- 7. applicata: il 2026 non si muove di un centesimo ---');
await semina(p, VOCI, SPESE, '2026');
const prima2026 = await conti(p, '2026', GIORNI_2026);
const primaVoci = await vociOra(p);
console.log('  2026 prima: budget ' + prima2026.budget + ' · speso ' + prima2026.speso + ' · righe ' + prima2026.righe.length);
c('il conguaglio del 2026 si legge davvero (12 righe con delle cifre)',
  prima2026.righe.length === 12 && prima2026.budget > 0, prima2026.righe.map(r => r.slug));
await apriPannello(p);
// La cifra dell'assicurazione la corregge a mano: 1.600 invece dei 1.520
// proposti. Deve nascere la gemella con la SUA cifra, non con quella del conto.
await battiCifra(p, 'assic', '1.600');
v = await pannello(p);
c('l\'anteprima della riga segue la cifra battuta a mano',
  /nel 2027 fa 1\.600,00 €/.test((v.righe.find(r => r.id === 'bp-imp-assic') || { testo: '' }).testo),
  (v.righe.find(r => r.id === 'bp-imp-assic') || {}).testo);
// Con l'assicurazione portata a 1.600 l'aumento diventa +213 invece di +133:
// 23.851,00 + 213 + 69,35 + 620 + 3 = 24.756,35 €, contato a mano.
c('e il totale a video si rifa\' con la cifra nuova (24.756,35 €)',
  v.totale === '24.756,35 €', { aVideo: v.totale, aMano: '24.756,35 €' });
c('il tasto dice sempre quante voci cambiera\'', /^Imposta il budget 2027 su 4 voci$/.test(v.tasto || ''), v.tasto);

await p.evaluate(() => { window.__msg = []; });
await toccaIlTasto(p);
msg = await messaggi(p);
const toast = await toastAVideo(p);
console.log('  messaggi: ' + JSON.stringify(msg));
console.log('  a video resta: ' + toast);
const dopo2026 = await conti(p, '2026', GIORNI_2026);
c('IL CONGUAGLIO DEL 2026 E\' IDENTICO RIGA PER RIGA',
  JSON.stringify(dopo2026.righe) === JSON.stringify(prima2026.righe),
  { prima: prima2026.righe, dopo: dopo2026.righe });
c('e lo sono i suoi totali (budget, maturato, speso, differenza)',
  dopo2026.budget === prima2026.budget && dopo2026.maturato === prima2026.maturato
  && dopo2026.speso === prima2026.speso && dopo2026.differenza === prima2026.differenza,
  { prima: prima2026, dopo: dopo2026 });
c('budgetAnno(2026) non si muove di un centesimo',
  dopo2026.budgetAnno === prima2026.budgetAnno, [prima2026.budgetAnno, dopo2026.budgetAnno]);
c('budgetDelGiorno e costoGiornata di sei giorni del 2026 non si muovono',
  JSON.stringify(dopo2026.giorni) === JSON.stringify(prima2026.giorni),
  { prima: prima2026.giorni, dopo: dopo2026.giorni });

// Le gemelle: tutte e quattro, con la cifra giusta, e le vecchie chiuse al
// 31/12/2026 con l'importo che avevano.
const dopoVoci = await vociOra(p);
console.log('  voci dopo: ' + JSON.stringify(dopoVoci));
const voce = (s) => dopoVoci.find(x => x[0] === s);
c('nasce la gemella dell\'assicurazione con la cifra BATTUTA A MANO (1.600), non con la proposta',
  !!voce('assic-2027') && voce('assic-2027')[2] === 1600 && voce('assic-2027')[6] === '2027-01-01' && voce('assic-2027')[7] === '',
  voce('assic-2027'));
c('e porta lo stesso nome, la stessa unita\', lo stesso tipo e la stessa scadenza',
  !!voce('assic-2027') && voce('assic-2027')[1] === 'Assicurazione auto' && voce('assic-2027')[3] === 'anno'
  && voce('assic-2027')[4] === 'scadenza' && voce('assic-2027')[5] === '2026-04-10', voce('assic-2027'));
c('nascono anche quelle della radio (10,69/giorno), del carburante (7.120) e della PEC (63)',
  !!voce('radio-2027') && voce('radio-2027')[2] === 10.69 && voce('radio-2027')[3] === 'giorno'
  && !!voce('carb-2027') && voce('carb-2027')[2] === 7120
  && !!voce('pec-2027') && voce('pec-2027')[2] === 63,
  [voce('radio-2027'), voce('carb-2027'), voce('pec-2027')]);
c('le quattro voci del 2026 tengono il loro importo e si chiudono il 31/12/2026',
  ['assic', 'radio', 'carb', 'pec'].every(s => voce(s)[2] === primaVoci.find(x => x[0] === s)[2] && voce(s)[7] === '2026-12-31'),
  ['assic', 'radio', 'carb', 'pec'].map(s => voce(s)));
c('le voci che non si alzano non si sono sdoppiate',
  !dopoVoci.some(x => /^(finanz|commerc|lavaggio|telepass|bollo|inv|spicci)-2027$/.test(x[0])), dopoVoci.map(x => x[0]));
c('e sul disco ci sono tutte e diciassette', await p.evaluate(() => JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]').length) === 17);
c('UN MESSAGGIO SOLO alla fine, non uno per voce',
  msg.filter(t => /Budget 2027 impostato/.test(t)).length === 1, msg);
c('e a video resta quello: quattro voci, e il 2026 non si e\' mosso',
  /^Budget 2027 impostato su 4 voci\./.test(toast) && /Il 2026 non si è mosso\./.test(toast), toast);

// Il 2027 invece comanda con le cifre nuove, e per nome c'e' una riga sola.
const c2027 = await conti(p, '2027', ['2027-01-01', '2027-06-15']);
console.log('  2027: budget ' + c2027.budget + ' · righe ' + c2027.righe.length);
c('nel conguaglio del 2027 ogni nome compare una volta sola',
  new Set(c2027.righe.map(r => r.nome)).size === c2027.righe.length, c2027.righe.map(r => r.nome));
c('e l\'assicurazione del 2027 vale 1.600',
  Math.abs((c2027.righe.find(r => r.nome === 'Assicurazione auto') || {}).budget - 1600) < 0.005, c2027.righe.map(r => [r.nome, r.budget]));
c('le voci chiuse nel 2026 non fanno riga nel 2027',
  !c2027.righe.some(r => ['assic', 'radio', 'carb', 'pec', 'telepass', 'gomme'].includes(r.slug)), c2027.righe.map(r => r.slug));

// ============================================================
// 8. RIAPRENDO IL PANNELLO: QUELLE VOCI DICONO «GIA' IMPOSTATA»
// ============================================================
console.log('\n--- 8. riaprendo dopo aver applicato ---');
await p.evaluate(() => { switchTab('categorie'); renderContent(); });
await p.waitForTimeout(400);
await apriPannello(p);
v = await pannello(p);
console.log('  sommario: ' + v.sommario);
c('l\'assicurazione adesso dice che il 2027 e\' gia\' impostato',
  /già impostato/.test((v.righe.find(r => r.nome === 'Assicurazione auto') || { testo: '' }).testo),
  (v.righe.find(r => r.nome === 'Assicurazione auto') || {}).testo);
c('e non si ripropone: niente campo da battere su quelle quattro voci',
  !v.righe.some(r => ['Assicurazione auto', 'Radio taxi', 'Carburante', 'Casella PEC'].includes(r.nome) && r.id),
  v.righe.filter(r => r.id).map(r => r.nome));
c('non c\'e\' piu\' niente da applicare: il tasto non c\'e\'', v.tasto === null, v.tasto);
c('e il sommario lo dice', /Niente da alzare/.test(v.sommario), v.sommario);
const rifatta = await righeProposta(p, 2026);
c('e il conto non propone piu\' niente', rifatta.every(x => x[6] === false), rifatta.filter(x => x[6]));
c('le quattro voci applicate adesso dicono «gemella»',
  ['assic', 'radio', 'carb', 'pec'].every(s => (rifatta.find(x => x[0] === s) || [])[1] === 'gemella'),
  rifatta.map(x => [x[0], x[1]]));

// ============================================================
// 9. LE SPESE GIA' REGISTRATE CON DATA DOPO OGGI
//    Il conguaglio dell'anno in corso si ferma a oggi: una spesa datata il 29
//    o il 30 dicembre non entra nello speso, quindi la proposta e' piu' bassa
//    del vero. Non si corregge (sarebbe una seconda regola di conto): si dice.
// ============================================================
console.log('\n--- 9. l\'avvertenza sulle spese future ---');
await semina(p, VOCI, SPESE.concat(FUTURE), '2026');
await apriPannello(p);
v = await pannello(p);
console.log('  avvertenza: ' + ((v.testo.match(/Attenzione[^!]*?1° gennaio/) || [])[0] || 'NESSUNA').slice(0, 260));
c('l\'avvertenza c\'e\', con il numero e l\'importo delle spese future',
  /ci sono 2 spese già registrate per 500,00 € con data dopo il 28\/12\/2026/.test(v.testo), v.testo.slice(0, 700));
c('e dice chiaro che non sono in questo conto', /non sono in questo conto/.test(v.testo), v.testo.slice(0, 700));
c('e consiglia di rifare il conto il 1° gennaio', /Rifai questo conto il 1° gennaio/.test(v.testo), v.testo.slice(0, 700));
const con29 = await righeProposta(p, 2026);
c('a oggi la rata del 29 dicembre non e\' nello speso dell\'assicurazione (1.512,40)',
  (con29.find(x => x[0] === 'assic') || [])[3] === 1512.40, con29.find(x => x[0] === 'assic'));

// ============================================================
// 10. IL 1° GENNAIO 2027: LE SPESE DEL 29-31 ENTRANO NEL CONTO
// ============================================================
console.log('\n--- 10. con l\'orologio al 1° gennaio 2027 ---');
{
  const { p: p2, ctx: ctx2 } = await apri({ quando: '2027-01-01T09:00:00Z' });
  await semina(p2, VOCI, SPESE.concat(FUTURE), '');
  const q = await p2.evaluate(() => {
    const r = propostaBudgetProssimoAnno(annoStaccoVoce() - 1);
    return { anno: r.anno, annoNuovo: r.annoNuovo, inCorso: r.inCorso, futuri: r.futuri, aOggi: r.aOggi,
             annoAttivo: annoAttivo(), stacco: annoStaccoVoce(),
             righe: r.righe.map(x => [x.slug, x.motivo, x.speso, x.previstoNuovo, x.proposto]) };
  });
  console.log('  ' + JSON.stringify({ anno: q.anno, annoNuovo: q.annoNuovo, attivo: q.annoAttivo, inCorso: q.inCorso, futuri: q.futuri }));
  c('l\'anno di esercizio e\' gia\' il 2027 ma la proposta e\' ancora «2026 → 2027»',
    q.annoAttivo === '2027' && q.anno === '2026' && q.annoNuovo === '2027', q);
  c('il 2026 adesso risulta chiuso, e non ci sono piu\' spese «future»',
    q.inCorso === false && q.futuri === 0, q);
  const r2 = (s) => q.righe.find(x => x[0] === s);
  c('la rata del 29 dicembre e\' entrata nello speso dell\'assicurazione (1.712,40)',
    r2('assic')[2] === 1712.40, r2('assic'));
  c('e la proposta sale di conseguenza: 1.720 invece di 1.520',
    r2('assic')[3] === 1720 && r2('assic')[4] === 1720, r2('assic'));
  c('anche il carburante conta i 300 € del 30 dicembre: 7.420 invece di 7.120',
    r2('carb')[2] === 7420 && r2('carb')[4] === 7420, r2('carb'));
  const vista = await (async () => { await apriPannello(p2); return pannello(p2); })();
  c('a video il pannello c\'e\' anche il 1° gennaio, e dice «2026 → 2027»',
    !!vista && /Prepara il budget del 2027 sui conti del 2026/.test(vista.sommario), vista && vista.sommario);
  c('l\'avvertenza sulle spese future e\' sparita',
    !/con data dopo il/.test(vista.testo), vista.testo.slice(0, 500));
  c('e non si dice piu\' che il 2026 non e\' chiuso',
    !/non è ancora chiuso/.test(vista.testo), vista.testo.slice(0, 500));
  c('il campo dell\'assicurazione porta 1.720,00',
    (vista.righe.find(r => r.id === 'bp-imp-assic') || {}).campo === '1720,00', vista.righe.filter(r => r.id).map(r => [r.id, r.campo]));
  // E applicandola il 1° gennaio il 2026, che e' chiuso davvero, non si muove.
  const prima = await conti(p2, '2026', GIORNI_2026);
  await toccaIlTasto(p2);
  c('applicata il 1° gennaio, il conguaglio del 2026 resta identico',
    JSON.stringify((await conti(p2, '2026', GIORNI_2026))) === JSON.stringify(prima),
    { prima: prima.righe, dopo: (await conti(p2, '2026', GIORNI_2026)).righe });
  c('e le gemelle valgono dal 01/01/2027',
    (await vociOra(p2)).filter(x => /-2027$/.test(x[0])).every(x => x[6] === '2027-01-01'), await vociOra(p2));
  await ctx2.close();
}

// ============================================================
// 11. A MARZO, SULL'ANNO IN CORSO, NON SI PROPONE NIENTE
//     Due mesi di spese contro un budget di dodici non si confrontano: chiesta
//     sul 2026 la proposta taglia tutto con «annoCorto», e quella regola non
//     si e' mossa.
//     QUELLO CHE E' CAMBIATO NELLA v204 E' L'AGGANCIO PANNELLO ↔ ANNO. Il
//     pannello non guarda piu' l'anno che si sta guardando ma lo stacco: a
//     marzo 2026 lo stacco e' il 1° gennaio 2026 (l'anno in corso si puo'
//     impostare tutto l'anno), quindi il conto parte dal 2025 - un anno chiuso
//     e completo - e il pannello C'E', dove prima spariva. E' la conseguenza
//     nuova piu' visibile per il titolare: fino alla v203, dal 2 gennaio in
//     poi, questa schermata non gli serviva piu' a niente fino a fine ottobre.
// ============================================================
console.log('\n--- 11. con l\'orologio al 15 marzo 2026 ---');
{
  const { p: p3, ctx: ctx3 } = await apri({ quando: '2026-03-15T11:00:00Z' });
  await semina(p3, VOCI, SPESE, '2026');
  const q = await p3.evaluate(() => {
    const r = propostaBudgetProssimoAnno('2026');
    return { avanti: r.abbastanzaAvanti, quota: Math.round(r.quotaAnno * 100) / 100, daCambiare: r.daCambiare,
             motivi: r.righe.map(x => [x.slug, x.motivo, x.proposto]) };
  });
  console.log('  quota dell\'anno: ' + q.quota + ' · da cambiare: ' + q.daCambiare);
  c('il 2026 non e\' abbastanza avanti (siamo al 20%)', q.avanti === false && q.quota < 0.3, q);
  c('non c\'e\' niente da alzare', q.daCambiare === 0, q);
  // Le voci chiuse, le gia' sdoppiate e quelle senza previsione si riconoscono
  // prima: il taglio dell'anno corto riguarda tutte le altre.
  const tagliabili = q.motivi.filter(x => !['gemella', 'finita', 'senzaPrevisione'].includes(x[1]));
  c('e tutte le righe che potrebbero proporre dicono «annoCorto»',
    tagliabili.length >= 9 && tagliabili.every(x => x[1] === 'annoCorto'), q.motivi);
  c('nessuna riga porta una cifra', q.motivi.every(x => x[2] === null), q.motivi.filter(x => x[2] !== null));
  // E l'anno da cui il pannello parte davvero: il 2025, chiuso.
  const q2 = await p3.evaluate(() => {
    const r = propostaBudgetProssimoAnno('2025');
    return { anno: r.anno, annoNuovo: r.annoNuovo, avanti: r.abbastanzaAvanti, daCambiare: r.daCambiare,
             motivi: r.righe.map(x => [x.slug, x.motivo]) };
  });
  c('lo stacco a marzo e\' il 2026, quindi il pannello parte dal 2025',
    (await p3.evaluate(() => annoStaccoVoce())) === 2026, await p3.evaluate(() => annoStaccoVoce()));
  c('e il 2025, che e\' chiuso, e\' abbastanza avanti per essere confrontato',
    q2.anno === '2025' && q2.annoNuovo === '2026' && q2.avanti === true, q2);
  await apriPannello(p3);
  const vista = await pannello(p3);
  c('IL PANNELLO C\'E\' ANCHE A MARZO (fino alla v203 spariva dal 2 gennaio a fine ottobre)', !!vista, vista);
  c('e dice «Prepara il budget del 2026 sui conti del 2025»',
    !!vista && /Prepara il budget del 2026 sui conti del 2025/.test(vista.sommario), vista && vista.sommario);
  c('non chiama piu\' «troppo indietro» l\'anno da cui parte: quello e\' chiuso',
    !!vista && !/troppo indietro/.test(vista.sommario) && !/se ne riparla da fine ottobre/.test(vista.testo),
    vista && vista.sommario);
  // In questo archivio il 2025 non ha nemmeno una spesa registrata: il
  // pannello non inventa una cifra, lo dice voce per voce.
  c('e voce per voce spiega che nel 2025 non c\'e\' un consuntivo da cui partire',
    !!vista && /Nel 2025 non hai registrato nessuna spesa su questa voce/.test(vista.testo), vista && vista.testo.slice(0, 600));
  c('non c\'e\' nessun tasto da toccare', !!vista && vista.tasto === null, vista && vista.tasto);
  await ctx3.close();
}

// ============================================================
// 12. IL BISESTILE: DAL 2028 (366 GIORNI) AL 2029 (365)
//     La rata di una voce al giorno si ricava dalle volte che entra
//     NELL'ANNO NUOVO, non dai giorni dell'anno che finisce. Ricavandola dal
//     calendario vecchio - 3.900 x 365/366 - la gemella atterrerebbe a
//     3.889,34, cioe' SOTTO quello che ha speso, e la promessa «mai verso il
//     basso» salterebbe proprio qui. Succede nel dicembre 2028: questa prova
//     e' l'unica cosa che se ne accorgera'.
//     Si controlla anche la strada opposta (una voce al mese e una all'anno,
//     dove le volte sono le stesse in qualunque anno) e il numero vero: dopo
//     aver applicato, il budget del 2029 dev'essere IDENTICO al totale che il
//     pannello aveva scritto.
// ============================================================
console.log('\n--- 12. il passaggio dal bisestile 2028 al 2029 ---');
{
  const { p: p4, ctx: ctx4 } = await apri({ quando: '2028-12-28T11:00:00Z' });
  // Gli stessi 3.900 € di canone della radio, ma spalmati su 366 giorni: il
  // previsto del 2028 e' 3.843 (10,50 x 366) e non 3.832,50.
  const VOCI_2028 = [
    { slug: 'radio',  nome: 'Radio taxi',            importo: 10.50, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
    { slug: 'finanz', nome: 'Finanziamento licenza', importo: 797,   unita: 'mese',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
    { slug: 'assic',  nome: 'Assicurazione auto',    importo: 1387,  unita: 'anno',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
  ];
  const SPESE_2028 = [
    { id: 'w1', data: '2028-06-30', tipo: 'USCITA', categoria: 'Radio taxi - canone',   metodo: 'Bonifico', importo: 3900 },
    { id: 'w2', data: '2028-03-10', tipo: 'USCITA', categoria: 'Finanziamento licenza', metodo: 'Bonifico', importo: 9700 },
    { id: 'w3', data: '2028-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto',    metodo: 'Bonifico', importo: 1500 }
  ];
  await semina(p4, VOCI_2028, SPESE_2028, '2028');
  const q = await p4.evaluate(() => {
    const r = propostaBudgetProssimoAnno(2028);
    return { anno: r.anno, annoNuovo: r.annoNuovo, totaleOra: r.totaleOra, totaleProposto: r.totaleProposto,
             g28: giorniDellAnno(2028), g29: giorniDellAnno(2029),
             righe: r.righe.map(x => [x.slug, x.motivo, x.previsto, x.speso, x.volteNellAnno, x.previstoNuovo, x.proposto]) };
  });
  const r4 = (s) => q.righe.find(x => x[0] === s) || [];
  console.log('  ' + JSON.stringify(q.righe));
  c('il 2028 ha 366 giorni e il 2029 ne ha 365', q.g28 === 366 && q.g29 === 365, [q.g28, q.g29]);
  c('la voce AL GIORNO conta le volte dell\'anno NUOVO: 365, non 366',
    r4('radio')[4] === 365, r4('radio'));
  c('il previsto del 2028 e\' 3.843 (10,50 x 366), e lo speso 3.900',
    r4('radio')[2] === 3843 && r4('radio')[3] === 3900, r4('radio'));
  c('la rata proposta e\' 10,69 (3.900 / 365, in su) e non 10,66 (3.900 / 366)',
    r4('radio')[6] === 10.69, r4('radio'));
  c('MAI VERSO IL BASSO NEL BISESTILE: 10,69 x 365 = 3.901,85, non 3.889,34',
    r4('radio')[5] === 3901.85 && r4('radio')[5] >= r4('radio')[3], r4('radio'));
  c('la voce AL MESE conta 12 volte in qualunque anno, e 9.700 / 12 in su fa 808,34',
    r4('finanz')[4] === 12 && r4('finanz')[6] === 808.34 && r4('finanz')[5] === 9700.08, r4('finanz'));
  c('la voce ALL\'ANNO conta una volta sola: 1.500 resta 1.500',
    r4('assic')[4] === 1 && r4('assic')[6] === 1500 && r4('assic')[5] === 1500, r4('assic'));

  // IL NUMERO DEL PANNELLO E QUELLO DEL BUDGET DEVONO ESSERE LO STESSO
  await apriPannello(p4);
  const vista = await pannello(p4);
  c('a video la riga della radio dice «nel 2029 fa 3.901,85 €»',
    /nel 2029 fa 3\.901,85 €/.test((vista.righe.find(r => r.id === 'bp-imp-radio') || { testo: '' }).testo),
    (vista.righe.find(r => r.id === 'bp-imp-radio') || {}).testo);
  const prima2028 = await conti(p4, '2028', ['2028-02-29', '2028-06-30', '2028-12-31']);
  const totaleAVideo = vista.totale;
  await toccaIlTasto(p4);
  const dopo = await p4.evaluate(() => ({
    budget2029: budgetAnno('2029'),
    scritto: String(formatCurrency(budgetAnno('2029'))).replace(/\u00a0/g, ' '),
    perSlug: conguaglioAnno('2029').righe.map(r => [r.slug, r.budget])
  }));
  console.log('  dopo: ' + JSON.stringify(dopo));
  c('applicata, la gemella della radio vale nel 2029 esattamente i 3.901,85 promessi',
    (dopo.perSlug.find(x => x[0] === 'radio-2029') || [])[1] === 3901.85, dopo.perSlug);
  c('e il budget 2029 e\' IDENTICO al totale che il pannello aveva scritto',
    dopo.scritto === totaleAVideo && Math.abs(dopo.budget2029 - q.totaleProposto) < 0.005,
    { aVideo: totaleAVideo, budget2029: dopo.budget2029, dalConto: q.totaleProposto });
  c('e il 2028, che e\' chiuso, non si muove di un centesimo',
    JSON.stringify(await conti(p4, '2028', ['2028-02-29', '2028-06-30', '2028-12-31'])) === JSON.stringify(prima2028),
    { prima: prima2028.righe });
  await ctx4.close();
}

// ============================================================
// 13. IL CONTO CHE NON TORNA: NESSUNA CIFRA, E LO DICE
// ============================================================
console.log('\n--- 13. cifre fuori scala ---');
await semina(p, VOCI_STORTE, SPESE_STORTE, '2026');
{
  const q = await righeProposta(p, 2026);
  console.log('  ' + JSON.stringify(q.map(x => [x[0], x[1], String(x[4]), String(x[5])])));
  c('con un importo fuori scala il motivo e\' «contoStorto»', (q[0] || [])[1] === 'contoStorto', q);
  c('e non esce nessuna cifra', (q[0] || [])[4] === null && (q[0] || [])[5] === null, q);
  await apriPannello(p);
  const vista = await pannello(p);
  c('a video dice che il conto non torna e che il budget va messo a mano',
    /il conto non torna/.test(vista.testo) && /mettilo a mano/.test(vista.testo), vista.testo.slice(0, 500));
  c('e non c\'e\' niente da applicare', vista.tasto === null, vista.tasto);
}

// ============================================================
// 14. IL DISEGNO: 320 e 390 px, di giorno e al buio
//     Il pannello nasce chiuso, quindi sbordo.mjs e testScuro.mjs non lo
//     incontrano mai: le sue misure si prendono qui.
// ============================================================
for (const [larghezza, tema] of [[320, 'chiaro'], [390, 'chiaro'], [1280, 'chiaro'], [320, 'scuro'], [390, 'scuro']]) {
  console.log(`\n--- 13. il pannello aperto a ${larghezza} px ${tema === 'scuro' ? 'al buio' : 'di giorno'} ---`);
  const { p: p4, ctx: ctx4 } = await apri({ larghezza, tema });
  await semina(p4, VOCI, SPESE, '2026');
  await apriPannello(p4);
  const m = await p4.evaluate(() => {
    const det = document.querySelector('details[ontoggle*="budget-nuovo"]');
    const W = document.documentElement.clientWidth;
    const scatola = det.getBoundingClientRect();
    const fuori = [], tagliati = [], campiPiccoli = [], tastiBassi = [];
    det.querySelectorAll('*').forEach(e => {
      const st = getComputedStyle(e);
      if (st.display === 'none' || st.visibility === 'hidden') return;
      const q = e.getBoundingClientRect();
      if (q.width && (q.right > W + 1 || q.left < -1)) fuori.push(e.tagName + '.' + String(e.className).slice(0, 40));
      if (q.width && q.right > scatola.right + 1) fuori.push('fuori dal pannello: ' + e.tagName + '.' + String(e.className).slice(0, 40));
      if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(st.overflowX) && (e.textContent || '').trim())
        tagliati.push('«' + e.textContent.trim().slice(0, 30) + '»');
      if (e.tagName === 'INPUT' && q.height > 0 && parseFloat(st.fontSize) < 16)
        campiPiccoli.push(e.id + ' ' + st.fontSize);
      if (e.tagName === 'BUTTON' && q.height > 0 && q.height < 44)
        tastiBassi.push('«' + e.innerText.trim().slice(0, 24) + '» ' + Math.round(q.height));
    });
    return { fuori, tagliati, campiPiccoli, tastiBassi,
             sbordoPagina: document.documentElement.scrollWidth - W,
             tema: document.documentElement.getAttribute('data-tema') || 'chiaro',
             campi: det.querySelectorAll('input').length };
  });
  c(`a ${larghezza}px (${tema}) niente esce dallo schermo ne' dal pannello`,
    m.sbordoPagina <= 0 && m.fuori.length === 0, { sbordo: m.sbordoPagina, fuori: m.fuori.slice(0, 6) });
  c(`a ${larghezza}px (${tema}) niente testo tagliato`, m.tagliati.length === 0, m.tagliati);
  c(`a ${larghezza}px (${tema}) i quattro campi sono a 16 px o piu' (se no Safari ingrandisce la pagina)`,
    m.campi === 4 && m.campiPiccoli.length === 0, { campi: m.campi, piccoli: m.campiPiccoli });
  c(`a ${larghezza}px (${tema}) il tasto e' alto almeno 44 punti`, m.tastiBassi.length === 0, m.tastiBassi);
  if (tema === 'scuro') {
    c('e al buio il tema e\' davvero quello scuro', m.tema === 'scuro', m.tema);
    // Il contrasto si misura sul fondo vero, risalendo i genitori: quasi tutte
    // queste scritte stanno su un fondo trasparente.
    const cr = await p4.evaluate(() => {
      const rgb = (s) => { const x = String(s).match(/rgba?\(([^)]+)\)/); if (!x) return null;
        const q = x[1].split(',').map(Number); return { r: q[0], g: q[1], b: q[2], a: q.length > 3 ? q[3] : 1 }; };
      const sopra = (f, d) => ({ r: f.r * f.a + d.r * (1 - f.a), g: f.g * f.a + d.g * (1 - f.a), b: f.b * f.a + d.b * (1 - f.a), a: 1 });
      const luce = (c) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
      const contrasto = (a, b) => { const l1 = luce(a), l2 = luce(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
      const fondoDi = (e) => {
        let n = e; const pila = [];
        while (n && n !== document.documentElement) {
          const col = rgb(getComputedStyle(n).backgroundColor);
          if (col && col.a > 0) { pila.push(col); if (col.a === 1) break; }
          n = n.parentElement;
        }
        let giu = { r: 255, g: 255, b: 255, a: 1 };
        const radice = rgb(getComputedStyle(document.documentElement).backgroundColor);
        if (radice && radice.a === 1) giu = radice;
        for (let i = pila.length - 1; i >= 0; i--) giu = sopra(pila[i], giu);
        return giu;
      };
      const det = document.querySelector('details[ontoggle*="budget-nuovo"]');
      const deboli = []; let misurate = 0;
      det.querySelectorAll('*').forEach(e => {
        const st = getComputedStyle(e);
        if (st.display === 'none' || st.visibility === 'hidden') return;
        if (e.children.length || !(e.textContent || '').trim()) return;
        const q = e.getBoundingClientRect();
        if (q.width < 2 || q.height < 2) return;
        const col = rgb(st.color);
        if (!col || col.a < 0.2) return;
        const fondo = fondoDi(e);
        const k = contrasto(sopra(col, fondo), fondo);
        misurate++;
        if (k < 4.5) deboli.push({ testo: (e.textContent || '').trim().slice(0, 26), c: +k.toFixed(2), colore: st.color });
      });
      return { deboli, misurate };
    });
    c(`al buio ogni scritta del pannello ha contrasto 4,5 o piu' (${cr.misurate} misurate)`, cr.deboli.length === 0, cr.deboli);
  }
  await ctx4.close();
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await ctx.close();
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
