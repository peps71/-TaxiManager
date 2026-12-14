// IL FOGLIO DEL RIEPILOGO DI FINE ANNO (tasto «Stampa / PDF»)
// Il riepilogo dell'anno e' il foglio che si porta via - al commercialista,
// in banca, nel cassetto. Qui si misura quello che sulla carta cambia:
//
// 13. L'OCCHIO. L'incasso nasce coperto (cinque asterischi al posto del
//     numero piu' importante dell'anno: serve a non farlo leggere a chi sta
//     dietro mentre il telefono e' sul supporto). Un foglio stampato cosi'
//     sarebbe carta sprecata, e nessun CSS puo' rimediare dopo: la cifra non
//     c'e' proprio nel DOM. Quindi stampaRiepilogo() scopre, ridisegna,
//     stampa e rimette com'era - senza toccare la riga su localStorage, se
//     no alla riapertura l'incasso resterebbe scoperto.
//     Come si misura: in headless window.print() non apre niente, e
//     «afterprint» arriva subito o non arriva affatto. Al suo posto si mette
//     una spia che LEGGE IL DOM nel momento esatto in cui print() viene
//     chiamata: e' l'unico istante che conta, perche' e' quello che finisce
//     sulla carta. E con la pagina ancora scoperta si fa anche il PDF vero.
//     Due strade, tutte e due misurate: il timer dei 2 secondi (la spia
//     zittisce «afterprint», e dopo due secondi si ricopre lo stesso) e
//     «afterprint» mandato a mano con la stampa appena fatta, che ricopre
//     subito; poi il timer arriva anche li' e non deve fare danni, perche'
//     rimetti() si puo' chiamare due volte.
// 14. Con l'occhio gia' aperto a mano (dal tasto vero) deve restare aperto:
//     chi l'ha aperto non si aspetta di vederlo richiudersi da solo.
// 15. SUL FOGLIO NON CI SONO I COMANDI. «Stampa / PDF», «tocca per aprire»,
//     «Tocca un anno» e il tasto dell'occhio sono comandi: stampati sono
//     solo disegni che non si
//     possono premere, e rubano spazio. («Apri il Rendimento» stava in
//     questo elenco: il tasto non c'e' piu', perche' la scheda Rendimento non
//     c'e' piu' - i suoi due conti stanno nel riepilogo, dentro un pieghevole.)
//     Al loro posto c'e' l'intestazione
//     con nome, licenza e partita IVA, che a schermo non serve (l'anno e' in
//     testata) e sulla carta e' l'unica cosa che dice di chi e' quel foglio.
// 16. Il foglio esce di piu' di una pagina, e nessuno dei blocchi nuovi
//     resta tagliato a meta' da un salto di pagina. Dalla versione
//     dell'accorpamento i blocchi sono sette: ci sono anche «Per tipo di
//     turno» e «Per giorno della settimana», che prima erano una scheda a
//     parte e sul foglio non finivano affatto.
//
// ATTENZIONE, costa dieci minuti a chi non lo sa: un PDF preso subito dopo
// renderContent() esce col testo invisibile, perche' l'animazione fade-in
// parte da opacita' zero. Si aspettano 350 ms prima di page.pdf(). Non e' un
// difetto dell'app: a schermo l'animazione dura un attimo e non si vede.
//
// Chromium non e' Safari: l'impaginazione vera del foglio, e il fatto che
// iOS non mandi sempre «afterprint» (la rete di sicurezza e' il timer di 2
// secondi, che qui si misura), vanno visti sull'iPhone vero.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

// I fogli finiscono nella cartella temporanea della sessione, non nel
// repository: si possono guardare a mano se qualcosa non torna.
const FUORI = process.env.FOGLI || mkdtempSync(join(tmpdir(), 'fogli-'));
const MASCHERA = '∗∗∗∗∗';   // i cinque asterischi dell'occhio chiuso

// Orologio e fuso fermi a mezzogiorno del giorno vero di Roma: i dati si
// seminano attorno a oggi, e la pagina e la prova devono vedere lo stesso
// «oggi» anche se la prova gira all'una di notte. setFixedTime ferma la
// data, non i timer: i 2 secondi della rete di sicurezza scorrono davvero.
const GIORNO_ROMA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ORA_FISSA = new Date(GIORNO_ROMA + 'T11:00:00Z');
const ANNO = Number(GIORNO_ROMA.slice(0, 4));

// Due annate attorno a oggi, un profilo compilato (serve l'intestatario sul
// foglio) e abbastanza roba da riempire piu' di una pagina.
const SEMINA = `
  const pad = (x) => String(x).padStart(2, '0');
  const oggi = oggiISO();
  const A = Number(oggi.slice(0, 4));
  const rec = [], tur = [];
  let seme = 7;
  const sorte = () => (seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648;
  const ORE = ['00:40', '05:10', '09:25', '13:40', '18:15', '21:50'];
  const giro = (anno, base) => {
    for (let m = 1; m <= 12; m++) for (const g of [4, 11, 18, 25]) {
      const d = anno + '-' + pad(m) + '-' + pad(g);
      if (d > oggi) return;
      if (sorte() < 0.2) { tur.push({ id: 't' + tur.length, data: d, turno: 'Riposo', inizio: '', fine: '', ore: 0, lavorato: false }); continue; }
      tur.push({ id: 't' + tur.length, data: d, turno: 'Le otto', inizio: '08:00', fine: '18:00', ore: 9, lavorato: true, kmTot: 160 });
      const quante = 4 + Math.floor(sorte() * 6);
      for (let k = 0; k < quante; k++)
        rec.push({ id: 'e' + rec.length, data: d, tipo: 'ENTRATA', categoria: 'Corsa',
                   metodo: ['Contanti', 'POS', 'Satispay', 'WeTaxi'][Math.floor(sorte() * 4)],
                   importo: Math.round(base * (0.5 + sorte() * 1.6) * 100) / 100,
                   ora: ORE[Math.floor(sorte() * 6)] });
      if (sorte() < 0.3) rec.push({ id: 'u' + rec.length, data: d, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 55 });
    }
  };
  giro(A - 1, 13); giro(A, 15);
  if (!rec.some(r => r.data === oggi)) {
    tur.push({ id: 'toggi', data: oggi, turno: 'Le otto', inizio: '08:00', fine: '18:00', ore: 9, lavorato: true });
    rec.push({ id: 'eoggi', data: oggi, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 48.5, ora: '09:25' });
  }
  window.profilo = { nome: 'Giuseppe', cognome: 'Rossi', licenza: '247', sigla: 'TO 1234', piva: '12345678903' };
  window.vociFisse = []; window.scadenze = []; window.veicoli = [];
  window.dailyRecords = rec; window.shifts = tur;
  window.annoScelto = String(A);
  window.activeTab = 'dashboard'; window.periodoDashScelto = 'anno';
  window.versioneDati = (window.versioneDati || 0) + 1;
  renderContent();
`;

const b = await chromium.launch();
async function apri({ w = 1280, tema = 'chiaro' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(ORA_FISSA);
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP);
  await p.evaluate((t) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', t);
    // L'occhio NON si tocca: deve nascere com'e' nato, cioe' chiuso.
  }, tema);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(SEMINA);
  await p.waitForTimeout(350);
  return { p, ctx };
}
// La cifra grande della testata: quella coperta dall'occhio.
const cifraGrande = (p) => p.evaluate(() => {
  const e = document.querySelector('#main-container .cifra');
  return e ? e.textContent.trim().replace(/[  ]/g, ' ') : null;
});
// Il testo vero del PDF, quando c'e' pdftotext (poppler). Senza, si dice.
function testoPdf(file) {
  try { return execFileSync('pdftotext', [file, '-'], { encoding: 'utf8', timeout: 20000 }); }
  catch (e) { return null; }
}
// Le pagine del foglio: Chromium scrive /Count N nell'albero delle pagine.
function pagine(buf) {
  const m = String(buf.toString('latin1')).match(/\/Count\s+(\d+)/);
  return m ? Number(m[1]) : null;
}

// ==================================================================
await caso('13. occhio chiuso: si stampa in chiaro e poi torna coperto', async () => {
  const { p, ctx } = await apri({});
  const r0 = await p.evaluate(() => ({
    visibile: !!window.incassoVisibile,
    disco: localStorage.getItem('taxi_incasso_visibile'),
    totale: formatCurrency(aggrega(annoAttivo()).incassi).replace(/[  ]/g, ' ')
  }));
  c('l\'occhio nasce chiuso, come nasce l\'app', r0.visibile === false, r0);
  c('e niente di scritto sul disco', r0.disco === null, r0.disco);
  const prima = await cifraGrande(p);
  c(`a video la cifra grande e' coperta («${prima}»)`, prima === MASCHERA, prima);

  // La spia: legge il DOM nell'istante in cui print() viene chiamata.
  const visto = await p.evaluate(() => {
    const vero = window.print;
    let letto = null, chiamate = 0;
    window.print = () => { chiamate++; letto = document.querySelector('#main-container .cifra').textContent.trim(); };
    stampaRiepilogo();
    window.print = vero;
    return { letto: (letto || '').replace(/[  ]/g, ' '), chiamate };
  });
  c('il tasto chiama davvero la stampa, una volta sola', visto.chiamate === 1, visto);
  // Il simbolo € e' un figlio a parte della cifra: nel testo del DOM non ha
  // lo spazio che ci mette Intl, quindi si confronta senza spazi.
  const senzaSpazi = (s) => String(s).replace(/\s/g, '');
  c(`nel momento della stampa la cifra grande e' in chiaro («${visto.letto}»)`,
    senzaSpazi(visto.letto) === senzaSpazi(r0.totale) && !visto.letto.includes('∗'),
    { letto: visto.letto, atteso: r0.totale });

  // E con la pagina ancora scoperta si fa il foglio vero: 350 ms per il
  // fade-in, se no il PDF esce col testo trasparente.
  await p.emulateMedia({ media: 'print' });
  await p.waitForTimeout(350);
  const file = join(FUORI, 'foglio-occhio-chiuso.pdf');
  await p.pdf({ path: file, format: 'A4', printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  const t = testoPdf(file);
  if (t === null) console.log('      (pdftotext non c\'e\': il testo del PDF non si controlla)');
  else {
    const numero = r0.totale.replace(/\s*€$/, '');
    c(`sul foglio stampato c'e' la cifra dell'anno (${numero}), non gli asterischi`,
      t.includes(numero) && !t.includes('∗'), (t.match(/.{0,40}(∗+|incassato).{0,20}/) || []).slice(0, 2));
  }

  // La rete di sicurezza: «afterprint» non e' arrivato (la spia ha preso il
  // posto di print), e dopo due secondi l'incasso si ricopre lo stesso.
  await p.waitForTimeout(2400);
  const dopo = await cifraGrande(p);
  c(`dopo la stampa la cifra e' di nuovo coperta («${dopo}»)`, dopo === MASCHERA, dopo);
  const disco = await p.evaluate(() => localStorage.getItem('taxi_incasso_visibile'));
  c('e la scelta sul disco non e\' stata toccata: alla riapertura resta coperto',
    disco === null, disco);

  // E ADESSO LA STRADA NORMALE, quella del browser che a stampa finita manda
  // «afterprint». Con la spia al posto di print() non arriva mai da solo:
  // qui si manda a mano, subito dopo la stampa. Senza questo giro si
  // proverebbe solo la strada del timer, e il caso dei due secondi e' quello
  // di scorta. Si stampa una seconda volta apposta, cosi' il primo giro
  // resta quello che misura il timer e il PDF.
  const dueVolte = await p.evaluate(() => {
    const vero = window.print;
    let letto = null;
    window.print = () => { letto = document.querySelector('#main-container .cifra').textContent.trim(); };
    stampaRiepilogo();
    window.dispatchEvent(new Event('afterprint'));
    window.print = vero;
    return (letto || '').replace(/[  ]/g, ' ');
  });
  c(`anche la seconda volta la cifra e' in chiaro nell'istante della stampa («${dueVolte}»)`,
    senzaSpazi(dueVolte) === senzaSpazi(r0.totale) && !dueVolte.includes('∗'),
    { letto: dueVolte, atteso: r0.totale });
  await p.waitForTimeout(250);
  const subito = await cifraGrande(p);
  c(`con «afterprint» si ricopre subito, senza aspettare i due secondi («${subito}»)`,
    subito === MASCHERA, subito);
  // Il timer parte lo stesso e trova il lavoro gia' fatto: rimetti() si
  // chiama due volte senza danni - niente errori, niente che si riapra.
  await p.waitForTimeout(2400);
  const ancora = await cifraGrande(p);
  c(`e dopo il timer resta coperta: rimetti() due volte non fa danni («${ancora}»)`,
    ancora === MASCHERA, ancora);
  c('e la scelta sul disco non e\' stata toccata nemmeno adesso',
    (await p.evaluate(() => localStorage.getItem('taxi_incasso_visibile'))) === null);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('14. occhio gia\' aperto dal tasto vero: resta aperto', async () => {
  const { p, ctx } = await apri({});
  const occhio = p.locator('#main-container button[onclick="alternaIncassoVisibile()"]').first();
  c('il tasto dell\'occhio c\'e\' accanto alla cifra', (await occhio.count()) === 1);
  await occhio.click();
  await p.waitForTimeout(250);
  const aperto = await cifraGrande(p);
  c(`toccato il tasto, la cifra si vede («${aperto}»)`, aperto !== MASCHERA && /\d/.test(aperto || ''), aperto);
  c('e la scelta e\' segnata sul disco', (await p.evaluate(() => localStorage.getItem('taxi_incasso_visibile'))) === 'si');
  const visto = await p.evaluate(() => {
    const vero = window.print;
    let letto = null;
    window.print = () => { letto = document.querySelector('#main-container .cifra').textContent.trim(); };
    stampaRiepilogo();
    window.print = vero;
    return (letto || '').replace(/[  ]/g, ' ');
  });
  c(`in stampa la cifra e' quella («${visto}»)`, visto === aperto, [visto, aperto]);
  await p.waitForTimeout(2400);
  const dopo = await cifraGrande(p);
  c('dopo la stampa resta aperto: nessuno lo richiude da solo', dopo === aperto, [dopo, aperto]);
  c('e sul disco c\'e\' ancora «si»', (await p.evaluate(() => localStorage.getItem('taxi_incasso_visibile'))) === 'si');
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('15. sul foglio non ci sono i comandi, c\'e\' l\'intestazione', async () => {
  const { p, ctx } = await apri({});
  const schermo = await p.evaluate(() => document.querySelector('main').innerText);
  // Prima di tutto: a schermo i comandi ci sono. Se non ci fossero nemmeno
  // li', la prova dopo passerebbe per il motivo sbagliato.
  c('a schermo c\'e\' «Stampa / PDF»', /Stampa \/ PDF/.test(schermo));
  c('a schermo c\'e\' «tocca per aprire»', /tocca per aprire/.test(schermo));
  c('a schermo c\'e\' «Tocca un anno»', /Tocca un anno/.test(schermo));
  c('a schermo c\'e\' il tasto dell\'occhio', (await p.evaluate(() => document.querySelectorAll('#main-container button[onclick="alternaIncassoVisibile()"]').length)) === 1);
  c('a schermo l\'intestazione del foglio NON si vede (sarebbe la terza volta che si dice l\'anno)',
    !/Riepilogo dell'anno/i.test(schermo));

  await p.emulateMedia({ media: 'print' });
  await p.waitForTimeout(150);
  // innerText segue il CSS: quello che in stampa e' display:none non c'e'.
  const foglio = await p.evaluate(() => document.querySelector('main').innerText.replace(/[  ]/g, ' '));
  const occhi = await p.evaluate(() => [...document.querySelectorAll('button[onclick="alternaIncassoVisibile()"]')]
    .map(e => ({ display: getComputedStyle(e).display, h: e.getBoundingClientRect().height })));
  for (const [testo, quale] of [['Stampa / PDF', /Stampa \/ PDF/],
                                ['tocca per aprire', /tocca per aprire/], ['Tocca un anno', /Tocca un anno/]])
    c(`sul foglio non c'e' «${testo}»`, !quale.test(foglio), (foglio.match(new RegExp('.{0,40}' + quale.source + '.{0,20}')) || [])[0]);
  c('sul foglio non c\'e\' il tasto dell\'occhio', occhi.every(x => x.display === 'none' && x.h === 0), occhi);
  c(`sul foglio c'e' «Riepilogo dell'anno ${ANNO}»`, foglio.includes(`Riepilogo dell'anno ${ANNO}`), foglio.slice(0, 160));
  c('e l\'intestatario, con licenza e partita IVA',
    /INTESTATARIO/i.test(foglio) && foglio.includes('Giuseppe Rossi') && foglio.includes('12345678903') && foglio.includes('247'),
    foglio.slice(0, 260));
  c('e la data di stampa', /Stampa: \d{2}\/\d{2}\/\d{4}/.test(foglio), (foglio.match(/Stampa: .{0,12}/) || [])[0]);
  await p.emulateMedia({ media: 'screen' });
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('16. il foglio: piu\' di una pagina, e nessun blocco tagliato a meta\'', async () => {
  // Largo come un A4 a 96 punti per pollice (794x1123): e' la misura con cui
  // Chromium impagina il foglio, non quella dello schermo.
  const { p, ctx } = await apri({ w: 794 });
  await p.evaluate(() => { window.incassoVisibile = true; renderContent(); });
  await p.emulateMedia({ media: 'print' });
  // Il fade-in: 350 ms, se no il PDF esce col testo invisibile.
  await p.waitForTimeout(350);
  const r = await p.evaluate(() => {
    const m = document.getElementById('main-container');
    const per = (sel, inizia) => [...m.querySelectorAll(sel)].find(e => inizia.test((e.innerText || '').trim()));
    const bl = {
      intestazione: per('.solo-stampa', /^TAXIMANAGER/),
      verdetto: per('.riquadro-tinto', /^(IL \d{4} FINORA|IL \d{4}, ANNO CHIUSO)/),
      record: per('.print-break', /^I RECORD DELL'ANNO/),
      fasce: per('.print-break', /^A CHE ORA INCASSI DI PI/),
      anni: per('.print-card', /^Gli anni a confronto/),
      // I due conti della resa: erano la scheda Rendimento, che sul foglio
      // non finiva affatto. Adesso stanno qui, e devono starci come gli
      // altri: ognuno dentro una pagina, e senza farsi spezzare.
      turni: per('.print-break', /^PER TIPO DI TURNO/),
      settimana: per('.print-break', /^PER GIORNO DELLA SETTIMANA/)
    };
    const fuori = [];
    Object.keys(bl).forEach(k => { if (!bl[k]) fuori.push(k); });
    const misure = {};
    Object.keys(bl).forEach(k => {
      if (!bl[k]) return;
      // Il blocco deve chiedere di non essere spezzato, e deve starci in una
      // pagina: un blocco piu' alto del foglio viene tagliato comunque.
      const dentro = bl[k].closest('.print-break') || bl[k];
      misure[k] = { h: Math.round(bl[k].getBoundingClientRect().height),
                    salto: getComputedStyle(dentro).breakInside,
                    chiede: !!bl[k].closest('.print-break') };
    });
    return { fuori, misure, alta: Math.round(m.getBoundingClientRect().height) };
  });
  c(`i sette pezzi del foglio ci sono tutti`, r.fuori.length === 0, r.fuori);
  for (const [k, v] of Object.entries(r.misure)) {
    c(`«${k}»: chiede di non essere spezzato (${v.salto}) ed e' alto ${v.h} punti, meno di una pagina A4 (1123)`,
      v.chiede && v.salto === 'avoid' && v.h < 1123, v);
  }
  const file = join(FUORI, 'foglio-anno.pdf');
  const buf = await p.pdf({ path: file, format: 'A4', printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  const n = pagine(buf);
  c(`il foglio esce di piu' di una pagina (${n})`, n !== null && n > 1, n);
  const t = testoPdf(file);
  if (t === null) console.log('      (pdftotext non c\'e\': il testo del PDF non si controlla)');
  else {
    c('nel PDF c\'e' + '\' il testo, non una pagina bianca (il fade-in e\' finito)',
      t.replace(/\s/g, '').length > 400, t.length);
    c('nel PDF ci sono tutti e sette i pezzi',
      t.includes(`Riepilogo dell'anno ${ANNO}`) && /INTESTATARIO/i.test(t) && /I RECORD DELL'ANNO/i.test(t)
      && /A CHE ORA INCASSI DI PI/i.test(t) && t.includes('Gli anni a confronto')
      && /PER TIPO DI TURNO/i.test(t) && /PER GIORNO DELLA SETTIMANA/i.test(t),
      t.slice(0, 200));
    c('e non ci sono i comandi', !/Stampa \/ PDF|tocca per aprire|Tocca un anno/.test(t),
      (t.match(/.{0,30}(Stampa \/ PDF|tocca per aprire|Tocca un anno).{0,20}/) || [])[0]);
  }
  c('nessun errore JS', !p.errori.length, p.errori);
  console.log('      (i fogli sono in ' + FUORI + ')');
  await ctx.close();
});

console.log(`\n${ok} controlli passati` + (ko.length ? `  *** ${ko.length} FALLITI: ${ko.join(' | ')} ***` : ''));
if (!process.env.FOGLI) rmSync(FUORI, { recursive: true, force: true });
await b.close();
