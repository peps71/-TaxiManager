// IL BUDGET DELL'ANNO IN CORSO SI IMPOSTA QUANDO CAPITA (v204)
// Il titolare: «Se il 1° gennaio mi dimentico di fare il budget per il 2027 e
// lo faccio il 2, funziona o devo per forza farlo entro il 1?». Non
// funzionava. annoStaccoVoce() dava «il primo 1° gennaio che deve ancora
// arrivare»: il 2 gennaio 2027 lo stacco era gia' il 2028, il budget del 2027
// non era piu' impostabile ne' dal pannello della proposta ne' dalla domanda
// «da quando vale», e gli restava solo «correggi anche gli anni gia' passati»
// - che su una voce «sempre» gli rimetteva mano al 2026, cioe' esattamente il
// guasto da cui nasce tutta questa storia. Una finestra di un giorno all'anno.
// Adesso lo stacco e' L'ANNO IN CORSO finche' l'anno in corso ha strada
// davanti, poi l'anno prossimo. LA SOGLIA E' QUELLA DELLA PROPOSTA
// (REGOLA_BUDGET_PROSSIMO.annoAvanti, 0,8) E IL PRIMO GIORNO CHE RIBALTA E' IL
// 19 OTTOBRE: misurato qui sotto, non dedotto - il 18 ottobre 2027 la quota e'
// 0,79726 e lo stacco e' ancora il 2027, il 19 e' 0,8 tondo e lo stacco passa
// al 2028. Nel 2028, che e' bisestile, il giorno e' lo stesso (292/366 =
// 0,79781 il 18, 293/366 = 0,80055 il 19).
// E LO STACCO E' PER VOCE, NON PER CALENDARIO: una voce nata dentro l'anno in
// corso (un abbonamento da marzo 2027) al 1° gennaio 2027 non esisteva ancora,
// e sdoppiarla li' lascerebbe la meta' vecchia con un periodo vuoto. Per lei
// annoStaccoDellaVoce() va al primo 1° gennaio DOPO il suo inizio. Nella v203
// quella voce si staccava al 2028 e il titolare poteva dire «il prezzo nuovo
// vale dal 2028, il 2027 resta com'era»: era una funzione, e con la sola
// regola nuova sarebbe andata persa (sezione C).
//
// IL CONTROLLO CHE VALE DA SOLO TUTTA LA PROVA e' il primo: su un archivio
// vero, dopo OGNI sdoppiamento, gli anni chiusi non si muovono di un
// centesimo. Non «il budget totale»: conguaglioAnno riga per riga - budget,
// maturato, speso, movimenti, differenza - piu' budgetAnno, budgetDelGiorno e
// costoGiornata di quattro giorni sparsi del 2025 e di quattro del 2026,
// identici prima e dopo. E' la promessa su cui sta in piedi tutta la funzione:
// se si muove un centesimo di un anno chiuso, si muove il conguaglio che il
// commercialista ha gia' davanti.
//
// Poi: la regola dell'anno e il suo confine (A), lo stacco per voce in tutti i
// casi, zero compreso, e senza mai un NaN a video (B), lo sdoppiamento di una
// voce nata a marzo fatto DAI TASTI VERI (C), il divieto che resta - un anno
// gia' chiuso, con il messaggio nuovo e niente scritto sul disco (D), le
// parole a video, compreso il 1° gennaio dove la frase nuova NON deve
// comparire (E), le due voci che dopo il 19 ottobre non hanno stacco ma
// coprono anni chiusi - quella senza dataInizio e quella nata nel 2020 - dove
// il testo deve AVVERTIRE e non rassicurare (F e 7bis), il pannello della
// proposta il 2 gennaio e a marzo (G), e il disegno a 320, 390 e 1280 px,
// chiaro e scuro (H).
// La frase in coda al testo quando nella stessa apertura cambiano anche le
// date non si misura qui ma in prove/testDateCambiate.mjs: li' ci sono i
// quattro rami, la non-regressione carattere per carattere e il falso positivo
// dell'istantanea dal Cloud.
// Chromium non e' Safari: le misure di H valgono per il disegno, il tastierino
// e lo zoom di Safari vanno visti sull'iPhone vero.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '')); }
};
const erroriJS = [];

// ============================================================
//  L'ARCHIVIO: una voce per ogni specie di stacco, con due anni chiusi
//  dietro (2025 e 2026) che non si devono muovere di un centesimo.
//  Le date sono scelte in rapporto all'orologio delle sezioni, che e' fermo
//  al 1° giugno 2027: «sempre» si stacca al 2027, nata a marzo 2027 al 2028,
//  gemella del 1° gennaio 2027 al 2028, gia' impostata per il 2028 al 2029,
//  chiusa nel 2026 non si stacca affatto.
// ============================================================
const VOCI = [
  { slug: 'assic',      nome: 'Assicurazione auto',     importo: 1387,  unita: 'anno',   tipo: 'scadenza', scadenza: '2026-04-10', dataInizio: '',           dataFine: '' },
  { slug: 'radio',      nome: 'Radio taxi',             importo: 10.50, unita: 'giorno', tipo: 'scadenza', scadenza: '',           dataInizio: '',           dataFine: '' },
  { slug: 'abb',        nome: 'Abbonamento parcheggi',  importo: 60,    unita: 'mese',   tipo: 'scadenza', scadenza: '',           dataInizio: '2027-03-01', dataFine: '' },
  { slug: 'gomme',      nome: 'Gomme',                  importo: 40,    unita: 'mese',   tipo: 'consumo',  scadenza: '',           dataInizio: '',           dataFine: '2026-12-31' },
  { slug: 'gomme-2027', nome: 'Gomme',                  importo: 45,    unita: 'mese',   tipo: 'consumo',  scadenza: '',           dataInizio: '2027-01-01', dataFine: '' },
  { slug: 'lic',        nome: 'Rinnovo licenza',        importo: 300,   unita: 'anno',   tipo: 'scadenza', scadenza: '',           dataInizio: '2028-01-01', dataFine: '' },
  { slug: 'telepass',   nome: 'Telepass',               importo: 3,     unita: 'mese',   tipo: 'scadenza', scadenza: '',           dataInizio: '',           dataFine: '2026-06-30' }
];
// Le spese vere dei due anni chiusi e dell'anno in corso: senza movimenti il
// conguaglio sarebbe una fila di zeri e «non si e' mosso» non direbbe niente.
const SPESE = [
  { id: 'v1', data: '2025-04-10', tipo: 'USCITA', categoria: 'Assicurazione auto',  metodo: 'Bonifico', importo: 1300 },
  { id: 'v2', data: '2025-06-30', tipo: 'USCITA', categoria: 'Radio taxi - canone', metodo: 'Bonifico', importo: 3800 },
  { id: 'v3', data: '2025-05-05', tipo: 'USCITA', categoria: 'Gomme',               metodo: 'Carta',    importo: 500 },
  { id: 'v4', data: '2025-02-01', tipo: 'USCITA', categoria: 'Telepass',            metodo: 'Carta',    importo: 36 },
  { id: 'w1', data: '2026-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto',  metodo: 'Bonifico', importo: 1387 },
  { id: 'w2', data: '2026-06-30', tipo: 'USCITA', categoria: 'Radio taxi - canone', metodo: 'Bonifico', importo: 3900 },
  { id: 'w3', data: '2026-05-05', tipo: 'USCITA', categoria: 'Gomme',               metodo: 'Carta',    importo: 700 },
  { id: 'w4', data: '2026-02-01', tipo: 'USCITA', categoria: 'Telepass',            metodo: 'Carta',    importo: 18 },
  { id: 'w5', data: '2026-05-20', tipo: 'USCITA', categoria: 'Carburante',          metodo: 'Contanti', importo: 60 },
  { id: 'x1', data: '2027-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto',  metodo: 'Bonifico', importo: 1450 },
  { id: 'x2', data: '2027-03-15', tipo: 'USCITA', categoria: 'Abbonamento parcheggi', metodo: 'Carta',  importo: 60 }
];

const GIORNI_2025 = ['2025-01-01', '2025-04-10', '2025-07-04', '2025-12-31'];
const GIORNI_2026 = ['2026-01-01', '2026-04-12', '2026-06-30', '2026-12-31'];

const b = await chromium.launch();

// Una pagina nuova con l'orologio fermo dove si vuole. L'ora e' scelta perche'
// a Torino sia mezzogiorno, estate o inverno: una prova che gira a UTC e una
// pagina che ragiona a Roma devono vedere lo stesso «oggi».
const apri = async ({ larghezza = 390, altezza = 1400, tema = 'chiaro', quando = '2027-06-01T10:00:00Z' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: larghezza, height: altezza }, locale: 'it-IT',
                                   timezoneId: 'Europe/Rome', colorScheme: tema === 'scuro' ? 'dark' : 'light' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date(quando));
  p.on('pageerror', e => erroriJS.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP); await p.evaluate(() => localStorage.clear()); await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  if (tema === 'scuro') await p.evaluate(() => { localStorage.setItem('taxi_tema', 'scuro'); document.documentElement.setAttribute('data-tema', 'scuro'); });
  return { p, ctx };
};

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

// I conti di un anno, presi dal motore. Si arrotonda al milionesimo - molto
// piu' fine del centesimo - solo per non inciampare nel pulviscolo dei
// decimali: quello che si confronta e' «identico», non «simile».
const conti = (p, anno, giorni) => p.evaluate(({ anno, giorni }) => {
  const t = (x) => Math.round(x * 1e6) / 1e6;
  const cg = conguaglioAnno(anno);
  const usciteDi = (g) => (window.dailyRecords || []).filter(r => r.tipo === 'USCITA' && r.data === g);
  return {
    righe: cg.righe.map(r => ({ slug: r.slug, nome: r.nome, budget: t(r.budget), maturato: t(r.maturato),
                                speso: t(r.speso), movimenti: r.movimenti, differenza: t(r.budget - r.speso),
                                giorniCoperti: r.giorniCoperti, dentro: (r.voci || []).map(x => x.id).sort().join(',') })),
    budget: t(cg.budget), maturato: t(cg.maturato), speso: t(cg.speso), differenza: t(cg.differenza),
    budgetAnno: t(budgetAnno(anno)),
    giorni: giorni.map(g => ({ g, budgetGiorno: t(budgetDelGiorno(g)),
                               costo: t(costoGiornata(g, usciteDi(g)).totale),
                               fuoriBudget: t(costoGiornata(g, usciteDi(g)).fuoriBudget),
                               aBudget: t(costoGiornata(g, usciteDi(g)).budget) }))
  };
}, { anno, giorni });

// La fotografia dei DUE anni chiusi, che e' quella che non deve muoversi.
const anniChiusi = async (p) => ({
  a2025: await conti(p, '2025', GIORNI_2025),
  a2026: await conti(p, '2026', GIORNI_2026)
});

// Quello che sta SUL DISCO: la memoria si perde riaprendo l'app, il disco no.
const suDisco = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('taxi_voci_fisse') || '[]')
  .map(v => [v.slug, v.nome, Math.round(importoDi(v.importo) * 100) / 100, v.dataInizio || '', v.dataFine || '']));

// L'archivio al byte: «sul disco non cambia niente» si misura cosi'.
const impronta = (p) => p.evaluate(() => {
  const o = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); }
  return JSON.stringify({ ls: o, voci: window.vociFisse });
});

// Il riquadro «da quando vale» com'e' a video: il testo, i tasti con il loro
// id, e basta. Se non c'e' torna null e la prova tira dritto stampando i
// «***» invece di morire al primo: e' cosi' che si legge quanto e' grosso un
// guasto.
const domanda = (p, slug) => p.evaluate((s) => {
  const r = document.getElementById('cf-quando-' + s);
  if (!r || r.classList.contains('hidden')) return null;
  const visibile = (el) => !el.classList.contains('hidden') && el.getClientRects().length > 0;
  return {
    testo: String((document.getElementById('cf-quando-testo-' + s) || {}).textContent || '').replace(/\u00a0/g, ' '),
    tasti: [...r.querySelectorAll('button')].filter(visibile).map(t => ({ id: t.id, testo: t.textContent.trim() })),
    anno: (window.domandaQuandoVale || {}).anno
  };
}, slug);

// La matita della voce, che e' il gesto vero: la scheda si apre da li'.
const apriScheda = async (p, nome) => {
  const ci = await p.evaluate((n) => {
    const t = document.querySelector('[aria-label="Modifica ' + n + '"]');
    if (!t) return false;
    // La voce chiusa sta nel pieghevole «Voci di altri anni»: si apre, se no
    // il tasto c'e' ma nessun dito ci arriva.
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

// L'importo si batte nel campo vero e si conferma con «Fatto», che e' il
// tasto della scheda.
const battiImporto = async (p, slug, valore) => {
  const ci = await p.evaluate((s) => !!document.getElementById('cf-imp-' + s), slug);
  c(`c'e' il campo dell'importo di «${slug}»`, ci);
  if (!ci) return false;
  await p.fill('#cf-imp-' + slug, valore);
  return true;
};
const premiFatto = async (p, slug) => {
  const scheda = p.locator(`xpath=//*[@id="cf-imp-${slug}"]/ancestor::div[contains(@class,'border-2')][1]`);
  await scheda.getByRole('button', { name: 'Fatto', exact: true }).click();
  await p.waitForTimeout(400);
};

// SI PREME UN TASTO DEL RIQUADRO, MA PRIMA SI GUARDA SE C'E'.
// Un «p.click» nudo su un tasto che non esiste non segna rosso: la prova MUORE
// in timeout dopo 30 secondi, e tutto quello che veniva dopo non gira mai -
// cioe' una prova che muore non misura, ed e' il difetto piu' brutto che una
// prova possa avere. Qui il tasto si cerca come lo cerca un dito (esistere,
// non essere «hidden», occupare un rettangolo), si segna un «***» se non c'e',
// e la prova tira dritto a misurare il resto.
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
  await p.waitForTimeout(600);
  return true;
};

// ============================================================
// 1. GLI ANNI CHIUSI NON SI MUOVONO DI UN CENTESIMO
//    Quattro sdoppiamenti di fila sullo stesso archivio, ognuno al suo stacco:
//    dopo ognuno il 2025 e il 2026 devono essere identici a prima, riga per
//    riga. E' il controllo che vale da solo tutta la prova.
// ============================================================
console.log('\n--- 1. quattro sdoppiamenti, e gli anni chiusi fermi ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI, SPESE, '2027');
  const prima = await anniChiusi(p);
  console.log('  2025 prima: ' + JSON.stringify(prima.a2025.righe.map(r => [r.slug, r.budget, r.speso])));
  console.log('  2026 prima: ' + JSON.stringify(prima.a2026.righe.map(r => [r.slug, r.budget, r.speso])));
  c('il conguaglio del 2025 ha le sue righe e i suoi movimenti',
    prima.a2025.righe.length >= 4 && prima.a2025.speso > 0, prima.a2025.righe.map(r => r.slug));
  c('e cosi\' quello del 2026', prima.a2026.righe.length >= 4 && prima.a2026.speso > 0, prima.a2026.righe.map(r => r.slug));

  const CASI = [
    { slug: 'assic',      nome: '«sempre»',                     atteso: 2027, importo: 1500 },
    { slug: 'abb',        nome: 'nata il 01/03/2027',           atteso: 2028, importo: 70 },
    { slug: 'gomme-2027', nome: 'gemella del 01/01/2027',       atteso: 2028, importo: 50 },
    { slug: 'lic',        nome: 'gia\' impostata per il 2028',  atteso: 2029, importo: 350 }
  ];
  for (const caso of CASI) {
    const stacco = await p.evaluate((s) => annoStaccoDellaVoce((window.vociFisse || []).find(v => v.slug === s)), caso.slug);
    c(`lo stacco di «${caso.slug}» (${caso.nome}) e' il ${caso.atteso}`, stacco === caso.atteso, stacco);
    const nata = await p.evaluate(({ s, a, i }) => {
      const n = sdoppiaVoceFissa(s, a, i);
      return n ? [n.slug, n.importo, n.dataInizio, n.dataFine || ''] : null;
    }, { s: caso.slug, a: stacco || caso.atteso, i: caso.importo });
    await p.waitForTimeout(300);
    c(`e lo sdoppiamento di «${caso.slug}» al ${caso.atteso} si fa`, !!nata, nata);
    c(`la gemella di «${caso.slug}» comincia il 01/01/${caso.atteso} con l'importo nuovo`,
      !!nata && nata[1] === caso.importo && nata[2] === `${caso.atteso}-01-01`, nata);
    const dopo = await anniChiusi(p);
    c(`dopo «${caso.slug}» IL CONGUAGLIO DEL 2025 E' IDENTICO RIGA PER RIGA`,
      JSON.stringify(dopo.a2025.righe) === JSON.stringify(prima.a2025.righe),
      { prima: prima.a2025.righe, dopo: dopo.a2025.righe });
    c(`dopo «${caso.slug}» IL CONGUAGLIO DEL 2026 E' IDENTICO RIGA PER RIGA`,
      JSON.stringify(dopo.a2026.righe) === JSON.stringify(prima.a2026.righe),
      { prima: prima.a2026.righe, dopo: dopo.a2026.righe });
    c(`dopo «${caso.slug}» budgetAnno e i totali del 2025 e del 2026 non si muovono`,
      dopo.a2025.budgetAnno === prima.a2025.budgetAnno && dopo.a2026.budgetAnno === prima.a2026.budgetAnno
      && dopo.a2025.budget === prima.a2025.budget && dopo.a2026.budget === prima.a2026.budget
      && dopo.a2025.speso === prima.a2025.speso && dopo.a2026.speso === prima.a2026.speso
      && dopo.a2025.differenza === prima.a2025.differenza && dopo.a2026.differenza === prima.a2026.differenza,
      { prima: [prima.a2025.budgetAnno, prima.a2026.budgetAnno], dopo: [dopo.a2025.budgetAnno, dopo.a2026.budgetAnno] });
    c(`dopo «${caso.slug}» budgetDelGiorno e costoGiornata di otto giorni del 2025 e del 2026 non si muovono`,
      JSON.stringify(dopo.a2025.giorni) === JSON.stringify(prima.a2025.giorni)
      && JSON.stringify(dopo.a2026.giorni) === JSON.stringify(prima.a2026.giorni),
      { prima: prima.a2026.giorni, dopo: dopo.a2026.giorni });
  }

  // Si muove solo l'anno di destinazione: se non si muovesse niente, «gli anni
  // chiusi non si muovono» sarebbe vero per il motivo sbagliato.
  const finale = await p.evaluate(() => ({
    b2027: Math.round(budgetAnno('2027') * 100) / 100,
    b2028: Math.round(budgetAnno('2028') * 100) / 100,
    b2029: Math.round(budgetAnno('2029') * 100) / 100,
    voci: (window.vociFisse || []).map(v => [v.slug, Math.round(importoDi(v.importo) * 100) / 100, v.dataInizio || '', v.dataFine || ''])
  }));
  console.log('  voci alla fine: ' + JSON.stringify(finale.voci));
  c('nel 2027 comanda l\'assicurazione nuova (1.500)',
    finale.voci.some(x => x[1] === 1500 && x[2] === '2027-01-01'), finale.voci);
  c('e la vecchia si e\' chiusa il 31/12/2026 con il suo importo',
    finale.voci.some(x => x[0] === 'assic' && x[1] === 1387 && x[3] === '2026-12-31'), finale.voci);
  c('le quattro gemelle sono nate tutte, e nessuno slug si e\' ripetuto',
    finale.voci.length === VOCI.length + 4 && new Set(finale.voci.map(x => x[0])).size === finale.voci.length, finale.voci);
  c('il budget del 2028 e del 2029 non e\' zero: gli anni di destinazione si sono mossi',
    finale.b2028 > 0 && finale.b2029 > 0, finale);
  await ctx.close();
}

// ============================================================
// 2. A. LA REGOLA DELL'ANNO, E IL SUO CONFINE
//    annoStaccoVoce() e' l'anno in corso finche' non e' passato oltre
//    REGOLA_BUDGET_PROSSIMO.annoAvanti. Il confine si MISURA, non si crede:
//    si cammina sui giorni attorno a meta' ottobre e si guarda dov'e'.
// ============================================================
console.log('\n--- 2. (A) la regola dell\'anno ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI, SPESE, '2027');
  const quando = async (iso) => {
    await p.clock.setFixedTime(new Date(iso + 'T10:00:00Z'));
    return p.evaluate(() => ({ oggi: oggiISO(), stacco: annoStaccoVoce(),
                               quota: Math.round(quotaAnnoTrascorsa(new Date().getFullYear()) * 1e5) / 1e5 }));
  };
  for (const [iso, atteso] of [['2026-12-28', 2027], ['2027-01-01', 2027], ['2027-06-01', 2027], ['2027-11-01', 2028]]) {
    const r = await quando(iso);
    c(`il ${iso} lo stacco e' il ${atteso}`, r.oggi === iso && r.stacco === atteso, r);
  }
  // IL CONFINE, misurato giorno per giorno: il primo che ribalta.
  const giro = [];
  for (const g of ['2027-10-16', '2027-10-17', '2027-10-18', '2027-10-19', '2027-10-20', '2027-10-21']) giro.push([g, await quando(g)]);
  console.log('  attorno alla soglia: ' + JSON.stringify(giro.map(([g, r]) => [g, r.stacco, r.quota])));
  const ribalta = giro.find(([, r]) => r.stacco === 2028);
  console.log('  IL PRIMO GIORNO CHE RIBALTA E\': ' + (ribalta ? ribalta[0] : 'nessuno'));
  c('il primo giorno che ribalta e\' il 19 ottobre 2027', !!ribalta && ribalta[0] === '2027-10-19', giro.map(([g, r]) => [g, r.stacco]));
  c('il 18 ottobre lo stacco e\' ancora il 2027 (quota 0,79726)',
    (giro.find(([g]) => g === '2027-10-18') || [])[1].stacco === 2027, giro.find(([g]) => g === '2027-10-18'));
  c('il 19 ottobre e\' il 2028, e la quota e\' 0,8 tondo',
    (giro.find(([g]) => g === '2027-10-19') || [])[1].stacco === 2028
    && (giro.find(([g]) => g === '2027-10-19') || [])[1].quota === 0.8, giro.find(([g]) => g === '2027-10-19'));
  c('e la soglia e\' quella della proposta, non un numero scritto a parte',
    await p.evaluate(() => REGOLA_BUDGET_PROSSIMO.annoAvanti === 0.8));
  // Nel bisestile il giorno e' lo stesso: 293/366 = 0,80055.
  const b18 = await quando('2028-10-18'), b19 = await quando('2028-10-19');
  c('anche nel bisestile 2028 ribalta il 19 ottobre', b18.stacco === 2028 && b19.stacco === 2029, { b18, b19 });
  await ctx.close();
}

// ============================================================
// 3. B. LO STACCO PER VOCE
//    annoStaccoDellaVoce parte dalla regola e, se la voce comincia dopo quel
//    1° gennaio, va al primo 1° gennaio dopo il suo inizio. 0 = nessuno
//    stacco: la voce e' gia' chiusa, o le date non danno un anno leggibile.
// ============================================================
console.log('\n--- 3. (B) lo stacco di ogni singola voce ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI, SPESE, '2027');
  const stacco = (v) => p.evaluate((x) => annoStaccoDellaVoce(x), v);
  const CASI = [
    ['la voce «sempre»',                        {},                                          2027],
    ['dataInizio 2027-03-01 (nata a marzo)',    { dataInizio: '2027-03-01' },                2028],
    ['dataInizio 2027-01-01 (l\'uguale conta)', { dataInizio: '2027-01-01' },                2028],
    ['dataInizio 2028-01-01',                   { dataInizio: '2028-01-01' },                2029],
    ['dataFine 2026-06-30 (gia\' chiusa)',      { dataFine: '2026-06-30' },                  0],
    ['dataFine 2026-12-31 (chiusa al 31/12)',   { dataFine: '2026-12-31' },                  0],
    ['dataInizio illeggibile («abc»)',          { dataInizio: 'abc' },                       0],
    ['dataInizio fuori scala (9999-12-31)',     { dataInizio: '9999-12-31' },                0],
    ['nata a marzo e chiusa a ottobre',         { dataInizio: '2027-03-01', dataFine: '2027-10-31' }, 0],
    ['nata a marzo 2027, aperta fino al 2029',  { dataInizio: '2027-03-01', dataFine: '2029-06-30' }, 2028]
  ];
  for (const [nome, v, atteso] of CASI) {
    const r = await stacco(v);
    c(`al 01/06/2027, ${nome} → ${atteso}`, r === atteso, r);
    c(`e non e' NaN ne' undefined: ${nome}`, Number.isFinite(r), String(r));
  }
  // Dopo il 19 ottobre non si somma un secondo salto: la voce «sempre» passa
  // al 2028 perche' ci passa la regola, e quella di marzo resta al 2028
  // perche' il 1° gennaio dopo il suo inizio e' quello.
  await p.clock.setFixedTime(new Date('2027-11-01T11:00:00Z'));
  c('al 01/11/2027 la voce «sempre» si stacca al 2028', (await stacco({})) === 2028);
  c('e quella nata a marzo 2027 resta al 2028, non salta al 2029',
    (await stacco({ dataInizio: '2027-03-01' })) === 2028);
  c('una nata nel 2028 si stacca al 2029', (await stacco({ dataInizio: '2028-02-01' })) === 2029);
  // Niente «NaN» a video: con una data illeggibile la scheda si disegna, il
  // tasto dello stacco non c'e' e nessun numero marcio arriva allo schermo.
  await p.clock.setFixedTime(new Date('2027-06-01T10:00:00Z'));
  await semina(p, VOCI.concat([{ slug: 'storta', nome: 'Voce con data storta', importo: 100, unita: 'anno', tipo: 'scadenza', scadenza: '', dataInizio: 'abc', dataFine: '' }]), SPESE, '2027');
  await p.evaluate(() => apriVoceFissa('storta'));
  await p.waitForTimeout(400);
  const storta = await p.evaluate(() => {
    const campo = document.getElementById('cf-imp-storta');
    const scheda = campo && campo.closest('div.border-2');
    const t = document.getElementById('cf-quando-stacco-storta');
    return { c: !!scheda, testo: scheda ? scheda.innerText.replace(/\s+/g, ' ') : '',
             // IL TASTO DELLO STACCO SI CERCA PER «hidden», NON PER ASSENZA.
             // Dalla revisione della v204 rigaVoceFissa lo emette sempre, con
             // «hidden» quando uno stacco non c'e': le date si cambiano dentro
             // la scheda gia' aperta - basta svuotare «Al» - e chiediDaQuandoVale
             // deve poterlo mostrare, non crearlo. Prima, cambiando le date a
             // scheda aperta, il tasto non poteva piu' comparire e il riquadro
             // prometteva meno di quello che poi faceva. Cercarlo per assenza
             // misurerebbe il markup di ieri.
             stacco: !!t, nascosto: !!t && t.classList.contains('hidden'),
             rettangoli: t ? t.getClientRects().length : -1,
             pagina: /NaN|undefined|Infinity/.test(document.body.innerText) };
  });
  c('la scheda di una voce con la data storta si disegna lo stesso', storta.c);
  c('il tasto dello stacco c\'e\' nel markup, come su ogni voce', storta.stacco, storta);
  c('ma e\' nascosto, perche\' quello stacco verrebbe rifiutato', storta.nascosto, storta);
  c('e non occupa nemmeno un rettangolo: a video non c\'e\'', storta.rettangoli === 0, storta);
  // La classe non basta: quello che conta e' che il dito non lo prenda. Si
  // prova a premerlo davvero, come lo premerebbe Playwright a nome di un dito,
  // e il tocco deve non arrivare mai - e sul disco non deve cambiare niente.
  const primaDelTocco = await impronta(p);
  let premibile = true;
  try { await p.locator('#cf-quando-stacco-storta').click({ timeout: 1500 }); }
  catch (e) { premibile = false; }
  c('e NON risponde al tocco: premerlo non si puo\'', !premibile);
  c('e sul disco non e\' cambiato niente', (await impronta(p)) === primaDelTocco);
  c('e a video non compare NaN da nessuna parte', !storta.pagina && !/NaN/.test(storta.testo), storta.testo.slice(0, 200));
  await ctx.close();
}

// ============================================================
// 4. C. LA FUNZIONE CHE ERA ANDATA PERSA, DAI TASTI VERI
//    Una voce nata il 01/03/2027, a giugno 2027: il titolare deve poter dire
//    «il prezzo nuovo vale dal 2028, il 2027 resta com'era». Con la sola
//    regola dell'anno in corso lo stacco proposto sarebbe stato il 2027, cioe'
//    prima che la voce esistesse, e lo sdoppiamento veniva rifiutato: la voce
//    non era piu' sdoppiabile affatto.
//    Qui si preme il TASTO VERO dentro il riquadro, non si chiama la funzione.
// ============================================================
console.log('\n--- 4. (C) la voce nata a marzo, sdoppiata dai tasti ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI, SPESE, '2027');
  const prima2027 = await conti(p, '2027', ['2027-03-01', '2027-06-01', '2027-12-31']);
  const primaChiusi = await anniChiusi(p);
  if (await apriScheda(p, 'Abbonamento parcheggi')) {
    await battiImporto(p, 'abb', '70');
    await premiFatto(p, 'abb');
    const q = await domanda(p, 'abb');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('la domanda compare invece di salvare', !!q, q);
    c('e il tasto dello stacco c\'e\', e dice il 2028',
      !!q && q.tasti.some(t => t.id === 'cf-quando-stacco-abb' && t.testo === 'Vale dal 1° gennaio 2028'), q && q.tasti);
    if (q && q.tasti.some(t => t.id === 'cf-quando-stacco-abb')) {
      await premiNelRiquadro(p, 'cf-quando-stacco-abb', 'il tasto dello stacco');
    }
    const disco = await suDisco(p);
    console.log('  sul disco: ' + JSON.stringify(disco));
    c('la vecchia resta a 60 e si chiude il 31/12/2027',
      disco.some(x => x[0] === 'abb' && x[2] === 60 && x[4] === '2027-12-31'), disco.filter(x => /abb/.test(x[0])));
    c('e nasce la gemella da 70 dal 01/01/2028',
      disco.some(x => x[0] !== 'abb' && x[1] === 'Abbonamento parcheggi' && x[2] === 70 && x[3] === '2028-01-01'),
      disco.filter(x => x[1] === 'Abbonamento parcheggi'));
    const dopo2027 = await conti(p, '2027', ['2027-03-01', '2027-06-01', '2027-12-31']);
    c('IL 2027 RESTA IDENTICO: e\' l\'anno che il titolare voleva lasciare com\'era',
      JSON.stringify(dopo2027) === JSON.stringify(prima2027), { prima: prima2027.righe, dopo: dopo2027.righe });
    const dopoChiusi = await anniChiusi(p);
    c('e con lui il 2025 e il 2026',
      JSON.stringify(dopoChiusi) === JSON.stringify(primaChiusi));
    const b2028 = await p.evaluate(() => Math.round(budgetAnno('2028') * 100) / 100);
    c('a cambiare e\' solo il 2028: la gemella da 70 al mese ci pesa dentro',
      b2028 >= 70 * 12, b2028);
  }
  await ctx.close();
}

// ============================================================
// 5. D. IL DIVIETO CHE RESTA: UN ANNO GIA' CHIUSO
//    Il paletto non e' piu' «un 1° gennaio gia' passato» - quello vietava
//    proprio quello che serve - ma «un anno gia' chiuso», che e' l'unica cosa
//    che fa danno: riscriverebbe un conguaglio gia' letto.
// ============================================================
console.log('\n--- 5. (D) a un anno chiuso non si torna ---');
{
  const { p, ctx } = await apri({});
  await semina(p, VOCI, SPESE, '2027');
  for (const anno of [2026, 2025]) {
    const prima = await impronta(p);
    const esito = await p.evaluate((a) => {
      const r = sdoppiaVoceFissa('assic', a, 1500);
      return { nata: r ? r.slug : null, toast: String((document.getElementById('toast') || {}).innerText || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() };
    }, anno);
    await p.waitForTimeout(300);
    console.log(`  ${anno}: ` + JSON.stringify(esito));
    c(`sdoppiare al ${anno}, che e' un anno gia' chiuso, non si fa`, esito.nata === null, esito);
    c(`e lo dice con le parole nuove («il ${anno} è un anno già chiuso...»)`,
      new RegExp(`Il ${anno} è un anno già chiuso e il suo conguaglio non si tocca: il budget nuovo può valere dal 1° gennaio 2027 in avanti`).test(esito.toast), esito.toast);
    c(`e SUL DISCO non cambia niente (${anno})`, (await impronta(p)) === prima);
  }
  // Mentre l'anno in corso, che e' il motivo di tutta la modifica, si fa.
  const fatto = await p.evaluate(() => {
    const r = sdoppiaVoceFissa('assic', 2027, 1500);
    return r ? [r.slug, r.importo, r.dataInizio] : null;
  });
  await p.waitForTimeout(300);
  c('e il 1° gennaio DELL\'ANNO IN CORSO invece si fa: e\' la richiesta del titolare',
    !!fatto && fatto[2] === '2027-01-01' && fatto[1] === 1500, fatto);
  await ctx.close();
}

// ============================================================
// 6. E. LE PAROLE, MISURATE A VIDEO
//    A giugno «Vale dal 1° gennaio 2027» e' una data vecchia di sei mesi:
//    letta li' sembra un errore dell'app. Il tasto dice l'effetto e il testo
//    nomina la sorpresa per prima. Il 1° gennaio stesso, pero', la frase nuova
//    NON deve comparire: di giorni gia' fatti non ce n'e' nemmeno uno.
// ============================================================
console.log('\n--- 6. (E) quello che c\'e\' scritto, il 15 giugno 2027 ---');
{
  const { p, ctx } = await apri({ quando: '2027-06-15T10:00:00Z' });
  await semina(p, VOCI, SPESE, '2027');
  // La voce «sempre»: tasto e testo nuovi.
  if (await apriScheda(p, 'Assicurazione auto')) {
    await battiImporto(p, 'assic', '1500');
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('il tasto dice esattamente «Vale su tutto il 2027»',
      !!q && (q.tasti[0] || {}).testo === 'Vale su tutto il 2027', q && q.tasti);
    c('il testo nomina per prima la sorpresa: «Il 1° gennaio 2027 è già passato»',
      !!q && /Il 1° gennaio 2027 è già passato/.test(q.testo), q && q.testo);
    c('dice che vale sui giorni gia\' fatti', !!q && /vale su tutto il 2027, giorni già fatti compresi/.test(q.testo), q && q.testo);
    c('dice che il conguaglio del 2027 cambia', !!q && /il conguaglio del 2027 cambia/.test(q.testo), q && q.testo);
    c('e che gli anni chiusi non si muovono', !!q && /gli anni chiusi non si muovono/.test(q.testo), q && q.testo);
    c('e NON promette piu\' che «il conguaglio degli anni già passati non si muove» (a giugno sarebbe falso)',
      !!q && !/conguaglio degli anni già passati non si muove/.test(q.testo), q && q.testo);
    c('il tasto di mezzo accusa l\'errore di battitura, e nomina gli anni chiusi',
      !!q && q.tasti.some(t => t.id === 'cf-quando-anche-assic' && t.testo === 'Era sbagliato: correggi anche gli anni chiusi'), q && q.tasti);
    await premiNelRiquadro(p, 'cf-quando-niente-assic', 'Lascia stare');
  }
  // La voce che comincia E finisce dentro l'anno in corso: niente stacco, e
  // niente accuse - non c'e' nessun anno chiuso da smuovere.
  await semina(p, VOCI.map(v => v.slug === 'abb' ? Object.assign({}, v, { dataFine: '2027-10-31' }) : v), SPESE, '2027');
  if (await apriScheda(p, 'Abbonamento parcheggi')) {
    await battiImporto(p, 'abb', '70');
    await premiFatto(p, 'abb');
    const q = await domanda(p, 'abb');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('su una voce tutta dentro il 2027 il tasto dello stacco non c\'e\'',
      !!q && !q.tasti.some(t => t.id === 'cf-quando-stacco-abb'), q && q.tasti);
    c('e il testo lo spiega: «Questa voce sta tutta dentro il 2027»',
      !!q && /Questa voce sta tutta dentro il 2027/.test(q.testo) && /non c'è un 1° gennaio dove dividerla/.test(q.testo), q && q.testo);
    c('e non la accusa di valere «solo su giorni già passati», che e\' falso',
      !!q && !/solo su giorni già passati/.test(q.testo), q && q.testo);
    c('il tasto di mezzo dice «Cambia l\'importo di questa voce», non piu\' «Era sbagliato»',
      !!q && q.tasti.some(t => t.id === 'cf-quando-anche-abb' && t.testo === "Cambia l'importo di questa voce"), q && q.tasti);
    await premiNelRiquadro(p, 'cf-quando-niente-abb', 'Lascia stare');
  }
  // La voce finita in un anno chiuso: li' il testo di sempre e l'accusa sono
  // giusti, e non devono essersi ammorbiditi.
  await semina(p, VOCI, SPESE, '2027');
  if (await apriScheda(p, 'Telepass')) {
    await battiImporto(p, 'telepass', '5');
    await premiFatto(p, 'telepass');
    const q = await domanda(p, 'telepass');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('su una voce finita il 30/06/2026 il tasto dello stacco non c\'e\'',
      !!q && !q.tasti.some(t => t.id === 'cf-quando-stacco-telepass'), q && q.tasti);
    c('e il testo e\' quello di sempre: «vale solo su giorni già passati»',
      !!q && /Questa voce vale solo su giorni già passati/.test(q.testo), q && q.testo);
    c('con il tasto «Era sbagliato: correggi anche gli anni chiusi»',
      !!q && q.tasti.some(t => t.id === 'cf-quando-anche-telepass' && t.testo === 'Era sbagliato: correggi anche gli anni chiusi'), q && q.tasti);
    await premiNelRiquadro(p, 'cf-quando-niente-telepass', 'Lascia stare');
  }
  await ctx.close();
}
// IL CONFINE DELLE PAROLE: il 1° gennaio 2027 la frase nuova non c'e'.
console.log('\n--- 6bis. (E) e il 1° gennaio 2027 torna il testo di sempre ---');
{
  const { p, ctx } = await apri({ quando: '2027-01-01T11:00:00Z' });
  await semina(p, VOCI, SPESE, '2027');
  if (await apriScheda(p, 'Assicurazione auto')) {
    await battiImporto(p, 'assic', '1500');
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('il 1° gennaio il tasto dice «Vale dal 1° gennaio 2027»',
      !!q && (q.tasti[0] || {}).testo === 'Vale dal 1° gennaio 2027', q && q.tasti);
    c('e il testo e\' quello di sempre: «Dal 1° gennaio 2027 vale...»',
      !!q && /Dal 1° gennaio 2027 vale 1\.500,00 €/.test(q.testo), q && q.testo);
    c('la frase nuova NON compare: non c\'e\' nessun giorno gia\' fatto',
      !!q && !/è già passato/.test(q.testo) && !/giorni già fatti/.test(q.testo), q && q.testo);
    c('e la promessa vecchia, che li\' e\' vera, c\'e\' ancora',
      !!q && /conguaglio degli anni già passati non si muove/.test(q.testo), q && q.testo);
  }
  await ctx.close();
}

// ============================================================
// 7. F. LA VOCE SENZA INIZIO CHE FINISCE A DICEMBRE, DOPO IL 19 OTTOBRE
//    Il caso che ha salvato la modifica. Dopo il 19 ottobre lo stacco e' gia'
//    quello dell'anno prossimo: una voce che vale «sempre» ma finisce il 15
//    dicembre 2027 non ha stacco (al 01/01/2028 non esiste piu') e non e'
//    ancora finita - ma copre anche gli anni chiusi. Con la condizione
//    scritta solo come «non e' ancora finita» si prendeva il testo che
//    RASSICURA («sta tutta dentro il 2027») mentre il tasto avrebbe riscritto
//    il conguaglio di anni chiusi: il danno per cui esiste tutta la funzione.
// ============================================================
console.log('\n--- 7. (F) «sempre» che finisce il 15/12/2027, al 1° novembre ---');
{
  const { p, ctx } = await apri({ quando: '2027-11-01T11:00:00Z' });
  const VOCI_F = VOCI.map(v => v.slug === 'assic' ? Object.assign({}, v, { dataInizio: '', dataFine: '2027-12-15' }) : v);
  await semina(p, VOCI_F, SPESE, '2027');
  c('al 01/11/2027 quella voce non ha stacco (al 01/01/2028 non vale piu\')',
    (await p.evaluate(() => annoStaccoDellaVoce({ dataInizio: '', dataFine: '2027-12-15' }))) === 0);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await battiImporto(p, 'assic', '1500');
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    console.log('  tasti: ' + (q && q.tasti.map(t => t.testo).join(' | ')));
    c('il tasto dello stacco non c\'e\'', !!q && !q.tasti.some(t => t.id === 'cf-quando-stacco-assic'), q && q.tasti);
    c('IL TESTO AVVERTE: «vale solo su giorni già passati»',
      !!q && /Questa voce vale solo su giorni già passati/.test(q.testo), q && q.testo);
    c('e NON rassicura: niente «sta tutta dentro il 2027» su una voce che copre anni chiusi',
      !!q && !/sta tutta dentro/.test(q.testo), q && q.testo);
    c('e il tasto di mezzo resta quello che nomina gli anni chiusi',
      !!q && q.tasti.some(t => t.id === 'cf-quando-anche-assic' && t.testo === 'Era sbagliato: correggi anche gli anni chiusi'), q && q.tasti);
    // E se il tasto si preme, gli anni chiusi si muovono davvero: e' proprio
    // per questo che il testo deve avvertire invece di rassicurare.
    const prima = await anniChiusi(p);
    await premiNelRiquadro(p, 'cf-quando-anche-assic', 'Era sbagliato: correggi anche gli anni chiusi');
    const dopo = await anniChiusi(p);
    c('premendolo il conguaglio degli anni chiusi cambia per davvero: l\'avvertenza non e\' decorazione',
      JSON.stringify(dopo.a2026.righe) !== JSON.stringify(prima.a2026.righe),
      { prima: prima.a2026.righe.map(r => [r.slug, r.budget]), dopo: dopo.a2026.righe.map(r => [r.slug, r.budget]) });
  }
  await ctx.close();
}

// 7bis. LA GUARDIA «dal >= il 1° gennaio dell'anno in corso», DA SOLA
//    La condizione del ramo di novembre e' tre pezzi: niente stacco, non
//    ancora finita, E «dal» dentro l'anno in corso. Il caso qui sopra ha
//    dataInizio vuota, e con la guardia sabotata in «&& !!dal» una stringa
//    vuota resta falsa: il sabotaggio non si vedeva, e 210 controlli su 210
//    passavano. Serve una voce che COMINCIA dentro un anno chiuso: li' la
//    guardia e' l'unica cosa che tiene lontano il testo che rassicura, e
//    «sta tutta dentro il 2020» su una voce che paga ancora nel 2027 sarebbe
//    la bugia peggiore delle quattro.
console.log('\n--- 7bis. (F) una voce nata nel 2020 che finisce il 15/12/2027 ---');
{
  const { p, ctx } = await apri({ quando: '2027-11-01T11:00:00Z' });
  const VOCI_G = VOCI.map(v => v.slug === 'assic' ? Object.assign({}, v, { dataInizio: '2020-01-01', dataFine: '2027-12-15' }) : v);
  await semina(p, VOCI_G, SPESE, '2027');
  c('al 01/11/2027 nemmeno questa ha uno stacco',
    (await p.evaluate(() => annoStaccoDellaVoce({ dataInizio: '2020-01-01', dataFine: '2027-12-15' }))) === 0);
  if (await apriScheda(p, 'Assicurazione auto')) {
    await battiImporto(p, 'assic', '1500');
    await premiFatto(p, 'assic');
    const q = await domanda(p, 'assic');
    console.log('  testo: ' + (q && q.testo));
    c('il tasto dello stacco non si vede', !!q && !q.tasti.some(t => t.id === 'cf-quando-stacco-assic'), q && q.tasti);
    c('IL TESTO AVVERTE anche qui: «vale solo su giorni già passati»',
      !!q && /Questa voce vale solo su giorni già passati/.test(q.testo), q && q.testo);
    c('e NON dice «sta tutta dentro il 2020», che e\' la bugia che la guardia impedisce',
      !!q && !/sta tutta dentro/.test(q.testo), q && q.testo);
    c('e nessuna coda sulle date: nessuno le ha toccate',
      !!q && !/Hai cambiato anche le date/.test(q.testo), q && q.testo);
    // E anche qui si misura che l'avvertenza non e' decorazione.
    const prima = await anniChiusi(p);
    await premiNelRiquadro(p, 'cf-quando-anche-assic', 'Era sbagliato: correggi anche gli anni chiusi');
    const dopo = await anniChiusi(p);
    c('premendo il tasto gli anni chiusi cambiano davvero',
      JSON.stringify(dopo.a2026.righe) !== JSON.stringify(prima.a2026.righe),
      { prima: prima.a2026.righe.map(r => [r.slug, r.budget]), dopo: dopo.a2026.righe.map(r => [r.slug, r.budget]) });
  }
  await ctx.close();
}

// ============================================================
// 8. G. IL PANNELLO DELLA PROPOSTA, IL 2 GENNAIO E A MARZO
//    E' la conseguenza piu' visibile per il titolare: il 2 gennaio il
//    pannello preparava gia' il 2028 sui conti di un 2027 lungo un giorno, e
//    il budget del 2027 non si poteva piu' fare. Adesso il conto parte sempre
//    dall'anno chiuso e completo.
// ============================================================
console.log('\n--- 8. (G) il pannello il 02/01/2027 ---');
const VOCI_P = [
  { slug: 'assic',  nome: 'Assicurazione auto',    importo: 1387,  unita: 'anno',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  { slug: 'radio',  nome: 'Radio taxi',            importo: 10.50, unita: 'giorno', tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' },
  { slug: 'finanz', nome: 'Finanziamento licenza', importo: 797,   unita: 'mese',   tipo: 'scadenza', scadenza: '', dataInizio: '', dataFine: '' }
];
const SPESE_P = [
  { id: 'p1', data: '2026-04-12', tipo: 'USCITA', categoria: 'Assicurazione auto',   metodo: 'Bonifico', importo: 1387 },
  { id: 'p2', data: '2026-10-02', tipo: 'USCITA', categoria: 'Assicurazione auto - integrazione', metodo: 'Bonifico', importo: 125.40 },
  { id: 'p3', data: '2026-06-30', tipo: 'USCITA', categoria: 'Radio taxi - canone',  metodo: 'Bonifico', importo: 3900 },
  { id: 'p4', data: '2026-03-10', tipo: 'USCITA', categoria: 'Finanziamento licenza', metodo: 'Bonifico', importo: 8000 },
  // Le due spese di fine dicembre: il 28 dicembre il pannello avvertiva che
  // non erano nel conto. Il 2 gennaio ci sono dentro, e l'avvertenza se ne va.
  { id: 'p5', data: '2026-12-29', tipo: 'USCITA', categoria: 'Assicurazione auto - rata', metodo: 'Bonifico', importo: 7.60 },
  { id: 'p6', data: '2026-12-30', tipo: 'USCITA', categoria: 'Radio taxi - extra',   metodo: 'Carta',    importo: 10 }
];
const pannello = (p) => p.evaluate(() => {
  const det = document.querySelector('details[ontoggle*="budget-nuovo"]');
  if (!det) return null;
  const pulito = (t) => String(t || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  return {
    aperto: det.open,
    sommario: pulito((det.querySelector(':scope > summary') || {}).textContent),
    testo: pulito(det.textContent),
    tasto: (() => { const t = document.getElementById('bp-tasto'); return t ? pulito(t.textContent) : null; })(),
    totale: (() => { const t = document.getElementById('bp-totale'); return t ? pulito(t.textContent) : null; })()
  };
});
{
  const { p, ctx } = await apri({ quando: '2027-01-02T11:00:00Z' });
  await semina(p, VOCI_P, SPESE_P, '2027');
  const q = await p.evaluate(() => {
    const r = propostaBudgetProssimoAnno('2026');
    return { anno: r.anno, annoNuovo: r.annoNuovo, inCorso: r.inCorso, avanti: r.abbastanzaAvanti,
             futuri: r.futuri, daCambiare: r.daCambiare, totaleProposto: Math.round(r.totaleProposto * 100) / 100,
             righe: r.righe.map(x => [x.slug, x.motivo, x.speso, x.proposto]) };
  });
  console.log('  ' + JSON.stringify(q));
  c('il 2 gennaio la proposta e\' ancora «2026 → 2027»', q.anno === '2026' && q.annoNuovo === '2027', q);
  c('il 2026 non risulta piu\' «in corso»', q.inCorso === false, q.inCorso);
  c('e le spese del 29 e del 30 dicembre sono entrate nel conto',
    q.futuri === 0 && (q.righe.find(x => x[0] === 'assic') || [])[2] === 1520, q.righe);
  await p.click('details[ontoggle*="budget-nuovo"] > summary');
  await p.waitForTimeout(300);
  const v = await pannello(p);
  c('a video il pannello dice «Prepara il budget del 2027 sui conti del 2026»',
    !!v && /Prepara il budget del 2027 sui conti del 2026/.test(v.sommario), v && v.sommario);
  c('non c\'e\' nessuna avvertenza sulle spese con data futura',
    !!v && !/con data dopo il/.test(v.testo), v && v.testo.slice(0, 300));
  c('e non si dice piu\' che il 2026 non e\' chiuso', !!v && !/non è ancora chiuso/.test(v.testo), v && v.testo.slice(0, 300));
  c('e nemmeno che il 1° gennaio era l\'ultimo giorno utile',
    !!v && !/ultimo giorno utile/.test(v.testo), v && v.testo.slice(0, 300));
  const prima = await conti(p, '2026', GIORNI_2026);
  const totaleAVideo = v && v.totale;
  const ciTasto = await p.evaluate(() => !!document.getElementById('bp-tasto'));
  c('c\'e\' il tasto che applica la proposta', ciTasto);
  if (ciTasto) {
    await p.click('#bp-tasto');
    await p.waitForTimeout(800);
    const dopo = await p.evaluate(() => ({ b2027: Math.round(budgetAnno('2027') * 100) / 100,
                                           scritto: String(formatCurrency(budgetAnno('2027'))).replace(/\u00a0/g, ' '),
                                           voci: (window.vociFisse || []).map(v2 => [v2.slug, v2.dataInizio || '', v2.dataFine || '']) }));
    console.log('  dopo: ' + JSON.stringify(dopo));
    c('applicata il 2 gennaio, budgetAnno(2027) e\' quello che il pannello aveva promesso',
      Math.abs(dopo.b2027 - q.totaleProposto) < 0.005 && dopo.scritto === totaleAVideo,
      { budget2027: dopo.b2027, promesso: q.totaleProposto, aVideo: totaleAVideo });
    c('le gemelle valgono dal 01/01/2027 e le vecchie si chiudono al 31/12/2026',
      dopo.voci.some(x => x[1] === '2027-01-01') && dopo.voci.some(x => x[2] === '2026-12-31'), dopo.voci);
    c('e IL 2026, CHE E\' CHIUSO, NON SI MUOVE DI UN CENTESIMO',
      JSON.stringify(await conti(p, '2026', GIORNI_2026)) === JSON.stringify(prima),
      { prima: prima.righe, dopo: (await conti(p, '2026', GIORNI_2026)).righe });
  }
  await ctx.close();
}
console.log('\n--- 8bis. (G) e a marzo 2027 il pannello c\'e\' ---');
{
  const { p, ctx } = await apri({ quando: '2027-03-15T11:00:00Z' });
  await semina(p, VOCI_P, SPESE_P, '2027');
  const stacco = await p.evaluate(() => annoStaccoVoce());
  c('a marzo 2027 lo stacco e\' ancora il 2027', stacco === 2027, stacco);
  await p.click('details[ontoggle*="budget-nuovo"] > summary');
  await p.waitForTimeout(300);
  const v = await pannello(p);
  console.log('  sommario: ' + (v && v.sommario));
  c('IL PANNELLO C\'E\' (prima a marzo non c\'era)', !!v, v);
  c('e dice ancora «Prepara il budget del 2027 sui conti del 2026»',
    !!v && /Prepara il budget del 2027 sui conti del 2026/.test(v.sommario), v && v.sommario);
  c('non «il 2027 è ancora troppo indietro»: l\'anno da cui si parte e\' chiuso e completo',
    !!v && !/troppo indietro/.test(v.sommario), v && v.sommario);
  c('e c\'e\' una cifra da applicare', !!v && v.tasto !== null, v && v.tasto);
  await ctx.close();
}

// ============================================================
// 9. H. IL DISEGNO: 320, 390 E 1280 PX, CHIARO E SCURO
//    Il riquadro compare solo dopo aver cambiato un importo: sbordo.mjs e
//    testScuro.mjs non lo incontrano mai, e il testo nuovo e' il piu' lungo
//    dei quattro - tre righe in piu' a 320 px.
// ============================================================
console.log('\n--- 9. (H) il riquadro misurato ---');
const luminanza = (rgb) => {
  const v = rgb.map(x => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const contrasto = (a, b2) => {
  const l1 = luminanza(a), l2 = luminanza(b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const misura = (p, slug) => p.evaluate((s) => {
  const r = document.getElementById('cf-quando-' + s);
  if (!r || r.classList.contains('hidden')) return null;
  const box = r.getBoundingClientRect();
  // Il fondo vero su cui una scritta e' disegnata: il primo antenato che non
  // sia trasparente. Misurare contro «rgba(0,0,0,0)» non vuol dire niente.
  const fondo = (el) => {
    for (let x = el; x; x = x.parentElement) {
      const col = getComputedStyle(x).backgroundColor;
      const n = col.match(/[\d.]+/g);
      if (n && (n.length < 4 || parseFloat(n[3]) > 0.5)) return n.slice(0, 3).map(Number);
    }
    return [255, 255, 255];
  };
  const rgb = (t) => (t.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  const tasti = [...r.querySelectorAll('button')].filter(t => !t.classList.contains('hidden') && t.getClientRects().length);
  const testo = document.getElementById('cf-quando-testo-' + s);
  return {
    alto: Math.round(box.height), largo: Math.round(box.width),
    sbordoPagina: Math.round(box.right - document.documentElement.clientWidth),
    // Dove comincia la barra fissa in basso: serve a stampare, accanto alle
    // altezze, quali tasti le finiscono sotto (vedi il commento in 9bis).
    barra: (() => { const b3 = document.getElementById('barra-basso'); return b3 ? Math.round(b3.getBoundingClientRect().top) : null; })(),
    tasti: tasti.map(t => {
      const bb = t.getBoundingClientRect();
      return { testo: t.textContent.trim().slice(0, 28), alto: Math.round(bb.height), largo: Math.round(bb.width),
               sbordo: Math.round(bb.right - box.right), cima: Math.round(bb.top), fondoY: Math.round(bb.bottom),
               contrasto: [rgb(getComputedStyle(t).color), fondo(t)] };
    }),
    testoContrasto: [rgb(getComputedStyle(testo).color), fondo(testo)],
    campi: [...document.querySelectorAll('#cf-nome-' + s + ', #cf-imp-' + s + ', #cf-dal-' + s + ', #cf-al-' + s)]
      .map(e => parseFloat(getComputedStyle(e).fontSize))
  };
}, slug);

{
  const { p, ctx } = await apri({ larghezza: 320, quando: '2027-06-15T10:00:00Z' });
  for (const tema of ['chiaro', 'scuro']) {
    await p.evaluate((t) => { localStorage.setItem('taxi_tema', t); document.documentElement.setAttribute('data-tema', t); }, tema);
    for (const larghezza of [320, 390, 1280]) {
      await p.setViewportSize({ width: larghezza, height: 1400 });
      await semina(p, VOCI, SPESE, '2027');
      if (!(await apriScheda(p, 'Assicurazione auto'))) continue;
      await battiImporto(p, 'assic', '1500');
      await premiFatto(p, 'assic');
      const m = await misura(p, 'assic');
      if (!m) { c(`${tema}, ${larghezza}px: il riquadro non compare, non c'e' niente da misurare`, false); continue; }
      console.log(`  ${tema} ${larghezza}px: riquadro ${m.largo}x${m.alto} · ` + JSON.stringify(m.tasti.map(t => `${t.testo} ${t.largo}x${t.alto}`)));
      c(`${tema}, ${larghezza}px: i tre tasti stanno dentro il riquadro`,
        m.tasti.length === 3 && m.tasti.every(t => t.sbordo <= 1 && t.largo <= m.largo), m.tasti);
      c(`${tema}, ${larghezza}px: il riquadro non sborda dalla pagina`, m.sbordoPagina <= 1, m.sbordoPagina);
      c(`${tema}, ${larghezza}px: i tasti si toccano comodi, alti almeno 44`,
        m.tasti.every(t => t.alto >= 44), m.tasti.map(t => t.alto));
      c(`${tema}, ${larghezza}px: i campi della voce restano a 16 px`, m.campi.length >= 3 && m.campi.every(x => x >= 16), m.campi);
      c(`${tema}, ${larghezza}px: il testo nuovo si legge (contrasto ≥ 4,5)`,
        contrasto(m.testoContrasto[0], m.testoContrasto[1]) >= 4.5,
        { c: contrasto(m.testoContrasto[0], m.testoContrasto[1]).toFixed(2), col: m.testoContrasto });
      m.tasti.forEach(t => {
        c(`${tema}, ${larghezza}px: «${t.testo}» si legge (contrasto ≥ 4,5)`,
          contrasto(t.contrasto[0], t.contrasto[1]) >= 4.5,
          { c: contrasto(t.contrasto[0], t.contrasto[1]).toFixed(2), col: t.contrasto });
      });
    }
  }
  await ctx.close();
}

// I QUATTRO CASI A CONFRONTO, E I TRE TASTI SU UNO SCHERMO DA 320x568
// Il riquadro col testo nuovo e' il piu' alto: e' il caso su cui si misura se
// i tasti restano raggiungibili sullo schermo piu' piccolo su cui l'app gira.
console.log('\n--- 9bis. (H) l\'altezza dei quattro casi, e i tasti sullo schermo ---');
{
  const { p, ctx } = await apri({ larghezza: 320, altezza: 568, quando: '2027-06-15T10:00:00Z' });
  const CASI = [
    { nome: 'testo nuovo (stacco gia\' passato)', voci: VOCI, slug: 'assic', nomeVoce: 'Assicurazione auto', valore: '1500' },
    { nome: 'tutta dentro l\'anno in corso', voci: VOCI.map(v => v.slug === 'abb' ? Object.assign({}, v, { dataFine: '2027-10-31' }) : v), slug: 'abb', nomeVoce: 'Abbonamento parcheggi', valore: '70' },
    { nome: 'finita in un anno chiuso', voci: VOCI, slug: 'telepass', nomeVoce: 'Telepass', valore: '5' },
    // Lo stacco ancora da arrivare: la voce nata a marzo 2027 si stacca al
    // 2028, e li' il testo e' quello di sempre. Una voce che comincia nel
    // futuro non andrebbe bene: di giorni suoi gia' passati non ne ha nemmeno
    // uno e la domanda non la fa proprio.
    { nome: 'stacco futuro (il testo di sempre)', voci: VOCI, slug: 'abb', nomeVoce: 'Abbonamento parcheggi', valore: '70' }
  ];
  const altezze = [];
  for (const caso of CASI) {
    await semina(p, caso.voci, SPESE, '2027');
    if (!(await apriScheda(p, caso.nomeVoce))) continue;
    await battiImporto(p, caso.slug, caso.valore);
    await premiFatto(p, caso.slug);
    const m = await misura(p, caso.slug);
    if (!m) { c(`a 320x568 il riquadro del caso «${caso.nome}» non compare`, false); continue; }
    altezze.push([caso.nome, m.alto]);
    // scrollIntoView l'ha gia' fatto chiediDaQuandoVale: quello che si guarda
    // e' dove sono finiti i tasti, non dove si e' fermata la pagina.
    // QUESTO CONTROLLO GUARDA LA FINESTRA, NON LA BARRA IN BASSO, e va letto
    // sapendolo. A 320x568 la barra fissa «barra-basso» comincia a 503 px, e
    // l'ultimo tasto le finisce sotto: il dito non ci arriva senza scorrere.
    // E' un difetto PREESISTENTE, dichiarato nella PR della v204 e da non
    // correggere qui - ma scritto qui perche' una prova che sembra guardare e
    // non guarda e' peggio di nessuna prova. Quali tasti caschino sotto la
    // barra si stampa qui sotto, cosi' chi legge l'uscita lo vede invece di
    // crederlo coperto; chi un giorno lo correggera' cambi questo controllo in
    // «fondoY <= m.barra».
    c(`a 320x568, «${caso.nome}»: i tasti stanno tutti nello schermo (NON sotto la barra: vedi il commento)`,
      m.tasti.length >= 2 && m.tasti.every(t => t.cima >= 0 && t.fondoY <= 568), { tasti: m.tasti.map(t => [t.cima, t.fondoY]), alto: m.alto });
    const sottoLaBarra = m.tasti.filter(t => m.barra !== null && t.fondoY > m.barra).map(t => t.testo);
    if (sottoLaBarra.length) console.log(`    (difetto preesistente, non corretto qui: la barra comincia a ${m.barra} e sotto ci finisce ` + JSON.stringify(sottoLaBarra) + ')');
  }
  console.log('  altezze: ' + JSON.stringify(altezze));
  c('il riquadro col testo nuovo e\' il piu\' alto dei quattro',
    altezze.length === 4 && altezze[0][1] === Math.max(...altezze.map(x => x[1])), altezze);
  c('e sta comunque dentro uno schermo da 568 px', altezze.length === 4 && altezze[0][1] <= 520, altezze);
  await ctx.close();
}

console.log('');
c('nessun errore JS in tutto il giro', erroriJS.length === 0, erroriJS);
await b.close();
console.log(`  ${ok} controlli passati`);
ko.forEach(x => console.log(`  *** ${x}`));
