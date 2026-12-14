// I CONTI DELLA RESA DENTRO «ANDAMENTO → ANNO»
//
// La scheda «Rendimento» non esiste piu'. I suoi due conti - «Per tipo di
// turno» e «Per giorno della settimana» - sono finiti in fondo al riepilogo
// dell'anno, dentro un pieghevole che nasce aperto. Questa prova guarda
// l'accorpamento per quello che e': che la roba sia arrivata, che la scheda
// vecchia non lasci strascichi, e che il pieghevole non si porti via il
// contenuto quando si stampa.
//
// Quali errori impedisce, uno per uno:
//
//  1. CHE I DUE BLOCCHI SIANO DAVVERO ARRIVATI. Togliere una scheda e
//     dimenticarsi di rimettere quello che c'era dentro e' un modo
//     silenzioso di cancellare una funzione: l'app continua a funzionare,
//     semplicemente quei due conti non li vede piu' nessuno.
//
//  2. CHE LA SCHEDA VECCHIA NON RITORNI DALLA PORTA DI DIETRO. 'rendimento'
//     non sta piu' in SCHEDE, e chi riapre l'app con 'taxi_tab=rendimento'
//     sul telefono - cioe' chiunque la stesse usando il giorno
//     dell'aggiornamento - deve ritrovarsi su Andamento, senza errori e
//     sull'ANNO, che e' dove la sua roba e' andata a finire. Senza quella
//     cortesia riaprirebbe sul periodo salvato, che di norma e' «giorno»:
//     la schermata giusta, ma senza niente di quello che cercava. E la
//     cortesia non deve scrivere la scelta sul disco: il periodo che
//     l'utente aveva scelto resta quello che era.
//
//  3. CHE LA VOCE NON RESTI NEL CASSETTO. Una voce di menu che apre una
//     scheda che non c'e' porta a una schermata a caso.
//
//  4. IL PIEGHEVOLE, E IL MOTIVO PER CUI NASCE APERTO. Un <details> chiuso
//     non stampa quello che ha dentro: il foglio di fine anno uscirebbe
//     senza i due conti e nessuno se ne accorgerebbe, perche' a schermo c'e'
//     tutto. Si controlla che nasca aperto, che si chiuda, che la scelta
//     resti alla riapertura (taxi_apri_resa) e che in stampa, com'e' di
//     norma, il contenuto ci sia.
//
//  5. LO STATO VUOTO. Senza turni c'e' da dire da dove si comincia, e il
//     tasto che lo dice NON deve finire sulla carta: su un foglio un comando
//     e' solo un disegno che ruba spazio.
//
//  6. L'ANNATA A ZERO EURO. Esiste davvero (un anno aperto e mai lavorato, o
//     tutte le corse a 0,00 € arrivate da un backup): migliorGiorno c'e' lo
//     stesso e vale zero, ed e' proprio il caso che la guardia dentro
//     bloccoSettimanaAnno protegge. Se quel campo tornasse null la schermata
//     intera cadrebbe.
//
//  7. IL DISEGNO a 320, 390 e 1280 px, di giorno e al buio: niente che esca
//     dallo schermo e niente testo tagliato nei due blocchi nuovi.
//     Volutamente NESSUNA misura sulla larghezza delle barre: quella e'
//     disegno, cambia, e una prova che la insegue non dice niente di vero.
//
// I dati si seminano attorno a oggi, mai su un anno fisso: una prova che
// vale solo a dicembre 2026 non e' una prova.
//
// Chromium non e' Safari: l'impaginazione vera del foglio e il modo in cui
// Safari apre e chiude un <details> vanno visti sull'iPhone vero.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 400) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

// L'ora ferma: mezzogiorno del giorno vero di Roma. Fra mezzanotte e l'una
// «oggi» per la pagina (Roma) e «oggi» per la prova (UTC) sarebbero due
// giorni diversi, e la semina finirebbe sull'anno sbagliato.
const GIORNO_ROMA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ORA_FISSA = new Date(GIORNO_ROMA + 'T11:00:00Z');
const ANNO = Number(GIORNO_ROMA.slice(0, 4));

// ------------------------------------------------------------------
// LE SEMINE, tutte relative a oggi.
const PRELUDIO = `
  const pad = (x) => String(x).padStart(2, '0');
  const oggi = oggiISO();
  const A = Number(oggi.slice(0, 4));
  const rec = [], tur = [];
  const giorno = (d, nome, ore, importi) => {
    tur.push({ id: 't' + tur.length, data: d, turno: nome, inizio: '08:00', fine: '18:00', ore: ore, lavorato: true, kmTot: 150 });
    importi.forEach((imp, k) => rec.push({ id: 'e' + rec.length + '_' + k, data: d, tipo: 'ENTRATA',
      categoria: 'Corsa', metodo: 'POS', importo: imp, ora: '10:00' }));
  };
`;
// Un'annata piena: quattro tipi di turno e tutti i giorni della settimana
// coperti, cosi' le due tabelle hanno righe vere da mostrare.
const ANNATA = `
  const TURNI = ['Le otto', 'La notte', 'Spezzato', "L'una"];
  let n = 0;
  for (let m = 1; m <= 12; m++) for (const g of [2, 5, 9, 13, 17, 21, 25]) {
    const d = A + '-' + pad(m) + '-' + pad(g);
    if (d > oggi) break;
    giorno(d, TURNI[n % 4], 8 + (n % 4), [30 + (n % 7) * 5, 20 + (n % 5) * 4]);
    n++;
  }
  // L'anno in corso deve avere almeno oggi, anche il 1° gennaio.
  if (!rec.length) giorno(oggi, 'Le otto', 10, [48.5]);
`;
// Tutte le entrate a 0,00 €: il caso che la guardia protegge.
const ZERO = `
  for (let m = 1; m <= 12; m++) for (const g of [4, 11, 18, 25]) {
    const d = A + '-' + pad(m) + '-' + pad(g);
    if (d > oggi) break;
    giorno(d, 'Le otto', 10, [0, 0]);
  }
  if (!rec.length) giorno(oggi, 'Le otto', 10, [0]);
`;
const FINE = `
  window.dailyRecords = rec; window.shifts = tur;
  window.annoScelto = String(A);
  window.versioneDati = (window.versioneDati || 0) + 1;
`;

const b = await chromium.launch();

// Apre l'app, semina, e si mette dove stanno adesso i due conti: Andamento,
// periodo «anno». Il periodo si sceglie dal comando vero, non scrivendo la
// variabile a mano.
async function apri({ w = 390, tema = 'chiaro', semina = '', tab = null, resa = null, vaiSullAnno = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(ORA_FISSA);
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP);
  await p.evaluate(({ tema, tab, resa }) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', tema);
    // L'occhio aperto: qui si leggono cifre a video, e coperto mostrerebbe
    // cinque asterischi. L'occhio ha la sua prova (testCoperto, testStampa).
    localStorage.setItem('taxi_incasso_visibile', 'si');
    if (tab !== null) localStorage.setItem('taxi_tab', tab);
    if (resa !== null) localStorage.setItem('taxi_apri_resa', resa);
  }, { tema, tab, resa });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  if (semina) await p.evaluate('(function(){' + PRELUDIO + semina + FINE + '})()');
  if (vaiSullAnno) await p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('anno'); });
  else await p.evaluate(() => renderContent());
  // Il fade-in parte da opacita' zero: senza questa attesa si misurerebbe
  // un testo trasparente.
  await p.waitForTimeout(350);
  return { p, ctx };
}

// Gli spazi fissi fra cifra e € (Intl) diventano spazi normali.
const testo = (p) => p.evaluate(() => document.getElementById('main-container').innerText.replace(/[  ]/g, ' '));

// Il pieghevole della resa si riconosce dal suo ontoggle, non da una classe
// di Tailwind: quello e' il suo nome proprio nel codice.
const SEL_RESA = '#main-container details[ontoggle*="\'resa\'"]';

// ==================================================================
await caso('1. i due blocchi sono arrivati, e stanno dentro il pieghevole', async () => {
  const { p, ctx } = await apri({ w: 1280, semina: ANNATA });
  const r = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    if (!d) return { pieghevole: false };
    const et = (titolo) => [...d.querySelectorAll('p')]
      .some(x => x.innerText.trim().toLowerCase() === titolo);
    return {
      pieghevole: true,
      aperto: d.open,
      sommario: d.querySelector('summary').innerText.trim().replace(/\s+/g, ' '),
      turni: et('per tipo di turno'),
      settimana: et('per giorno della settimana'),
      righeTabella: d.querySelectorAll('table tbody tr').length,
      // In Andamento → anno, e non altrove: la scheda dove la roba e'
      // davvero finita.
      scheda: window.activeTab, periodo: periodoDash()
    };
  }, SEL_RESA);
  c('il pieghevole della resa c\'e\' in Andamento → anno', r.pieghevole && r.scheda === 'dashboard' && r.periodo === 'anno', r);
  c('il sommario dice di cosa parla', /Che turno e che giorno rendono di pi/i.test(r.sommario || ''), r.sommario);
  c('dentro c\'e\' «Per tipo di turno», con le sue righe', r.turni && r.righeTabella > 1, r);
  c('dentro c\'e\' «Per giorno della settimana»', r.settimana, r);

  // Le due sezioni NON devono essere rimaste anche da qualche altra parte:
  // un conto detto due volte e' il difetto che l'accorpamento toglieva.
  const quante = await p.evaluate(() => {
    const t = [...document.querySelectorAll('#main-container p')].map(x => x.innerText.trim().toLowerCase());
    return { turni: t.filter(x => x === 'per tipo di turno').length,
             settimana: t.filter(x => x === 'per giorno della settimana').length };
  });
  c('e ognuna compare una volta sola nella schermata', quante.turni === 1 && quante.settimana === 1, quante);

  const t = await testo(p);
  c('niente «NaN», «undefined», «Infinity» a video', !/NaN|undefined|Infinity/.test(t), (t.match(/.{0,30}(NaN|undefined|Infinity).{0,30}/) || [])[0]);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('2. la scheda vecchia non c\'e\' piu\', e chi ci stava sopra atterra bene', async () => {
  // 'taxi_tab' scritto a mano come ce l'ha sul telefono chi stava usando il
  // Rendimento il giorno dell'aggiornamento.
  const { p, ctx } = await apri({ w: 390, semina: ANNATA, tab: 'rendimento', vaiSullAnno: false });
  const r = await p.evaluate(() => ({
    schede: typeof SCHEDE === 'undefined' ? null : SCHEDE.slice(),
    scheda: window.activeTab,
    periodo: periodoDash(),
    // La cortesia non si scrive da nessuna parte: la scelta dell'utente resta
    // quella che era.
    periodoSulDisco: localStorage.getItem('taxi_periodo_dash')
  }));
  c('SCHEDE non contiene piu\' «rendimento»', r.schede !== null && r.schede.includes('rendimento') === false, r.schede);
  c('riaprendo con taxi_tab=rendimento si atterra su Andamento', r.scheda === 'dashboard', r);
  c('e sull\'ANNO, dove la sua roba e\' finita', r.periodo === 'anno', r);
  c('senza scrivere il periodo sul disco: la scelta dell\'utente resta quella', r.periodoSulDisco === null, r.periodoSulDisco);
  c('nessun errore JS', !p.errori.length, p.errori);
  const dentro = await p.evaluate((sel) => !!document.querySelector(sel), SEL_RESA);
  c('e i due conti sono li\', davanti a lui', dentro);

  // E chi NON veniva dal Rendimento non si fa spostare il periodo: la
  // cortesia vale per quel caso solo.
  await p.evaluate(() => { localStorage.setItem('taxi_tab', 'dashboard'); localStorage.setItem('taxi_periodo_dash', 'giorno'); });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  const dopo = await p.evaluate(() => ({ scheda: window.activeTab, periodo: periodoDash() }));
  c('chi stava gia\' su Andamento/giorno ci resta', dopo.scheda === 'dashboard' && dopo.periodo === 'giorno', dopo);
  await ctx.close();
});

// ==================================================================
await caso('3. nel cassetto «Gestione» non c\'e\' piu\' la voce «Rendimento»', async () => {
  const { p, ctx } = await apri({ w: 390, semina: ANNATA });
  await p.evaluate(() => switchTab('altro'));
  await p.waitForTimeout(250);
  const r = await p.evaluate(() => {
    const m = document.getElementById('main-container');
    return {
      testo: m.innerText,
      voci: [...m.querySelectorAll('[onclick]')].map(e => e.getAttribute('onclick')).filter(x => /rendimento/.test(x)),
      // anche nella barra in basso e nella colonna laterale, non solo nel cassetto
      ovunque: [...document.querySelectorAll('[onclick]')].map(e => e.getAttribute('onclick')).filter(x => /rendimento/.test(x))
    };
  });
  c('nel cassetto non si legge «Rendimento»', !/Rendimento/.test(r.testo), (r.testo.match(/.{0,40}Rendimento.{0,20}/) || [])[0]);
  c('e nessun comando della pagina apre quella scheda', r.ovunque.length === 0, r.ovunque);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('4. il pieghevole: aperto di suo, si chiude, la scelta resta', async () => {
  const { p, ctx } = await apri({ w: 390, semina: ANNATA });
  const nasce = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    return { aperto: d.open, salvato: localStorage.getItem('taxi_apri_resa'),
             altaPieghevole: Math.round(d.getBoundingClientRect().height) };
  }, SEL_RESA);
  c('nasce aperto', nasce.aperto === true, nasce);
  // Nota: il browser manda «toggle» gia' al primo disegno di un <details>
  // aperto, quindi ricordaPieghevole scrive subito '1'. Non e' un guaio -
  // scrive la stessa cosa che e' di norma - ma va saputo: il valore sul
  // disco deve comunque coincidere con quello che si vede.
  c('e quello che sta sul disco dice la stessa cosa che si vede', nasce.salvato === '1', nasce);

  // Si chiude dal sommario, cioe' come lo chiude il tassista.
  await p.click(SEL_RESA + ' summary');
  await p.waitForTimeout(200);
  // Che il contenuto sia sparito si MISURA: chiuso, un <details> lascia il
  // testo nell'innerText di Chromium, quindi leggere le parole non direbbe
  // niente. Si guarda l'altezza disegnata, che e' quello che conta.
  const chiuso = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    // textContent e non innerText: chiuso il <details>, Chromium nasconde il
    // contenuto e innerText torna vuoto - l'elemento pero' c'e' ancora.
    const et = [...d.querySelectorAll('p')].find(x => x.textContent.trim() === 'Per tipo di turno');
    return {
      aperto: d.open,
      salvato: localStorage.getItem('taxi_apri_resa'),
      alta: et ? Math.round(et.parentElement.getBoundingClientRect().height) : null,
      altaPieghevole: Math.round(d.getBoundingClientRect().height)
    };
  }, SEL_RESA);
  c('toccando il sommario si chiude', chiuso.aperto === false, chiuso.aperto);
  c('la scelta finisce in «taxi_apri_resa»', chiuso.salvato === '0', chiuso.salvato);
  // Quanto spazio prende sullo schermo: aperto il pieghevole e' alto
  // centinaia di punti, chiuso resta il solo sommario. (L'altezza del blocco
  // dentro non serve: Chromium nasconde il contenuto con
  // content-visibility, e getBoundingClientRect ricorda la misura di prima.)
  c(`e il pieghevole si riduce al sommario (${chiuso.altaPieghevole} punti, era ${nasce.altaPieghevole})`,
    chiuso.altaPieghevole < 120 && nasce.altaPieghevole > 300, { chiuso, nasce });

  // Riaperta l'app: resta chiuso.
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate('(function(){' + PRELUDIO + ANNATA + FINE + '})()');
  await p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('anno'); });
  await p.waitForTimeout(350);
  c('riaprendo l\'app resta chiuso', (await p.evaluate((sel) => document.querySelector(sel).open, SEL_RESA)) === false);

  // E si riapre, con la scelta che torna a «aperto».
  await p.click(SEL_RESA + ' summary');
  await p.waitForTimeout(200);
  const riaperto = await p.evaluate((sel) => ({ aperto: document.querySelector(sel).open, salvato: localStorage.getItem('taxi_apri_resa') }), SEL_RESA);
  c('toccando di nuovo si riapre, e la scelta torna «aperto»', riaperto.aperto === true && riaperto.salvato === '1', riaperto);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('4. in stampa resta aperto e il contenuto finisce sul foglio', async () => {
  // E' il motivo per cui nasce aperto: un <details> chiuso non stampa
  // quello che ha dentro, e il foglio di fine anno dev'essere completo.
  // Largo come un A4 a 96 punti per pollice: e' con quella misura che
  // Chromium impagina.
  const { p, ctx } = await apri({ w: 794, semina: ANNATA });
  await p.emulateMedia({ media: 'print' });
  await p.waitForTimeout(250);
  const r = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    const m = document.getElementById('main-container');
    const et = (titolo) => [...d.querySelectorAll('p')].find(x => x.innerText.trim().toLowerCase() === titolo);
    const blocco = (titolo) => { const e = et(titolo); return e ? e.parentElement : null; };
    const misura = (titolo) => {
      const e = blocco(titolo);
      if (!e) return null;
      const q = e.getBoundingClientRect();
      return { h: Math.round(q.height), salto: getComputedStyle(e).breakInside, visibile: getComputedStyle(e).display !== 'none' };
    };
    return {
      aperto: d.open,
      // innerText segue il CSS: quello che in stampa e' nascosto non c'e'.
      testo: m.innerText,
      turni: misura('per tipo di turno'),
      settimana: misura('per giorno della settimana'),
      // «apri / chiudi» e' un comando: sulla carta non ci va.
      apriChiudi: [...d.querySelectorAll('span')].filter(x => /apri \/ chiudi/i.test(x.innerText))
        .map(x => getComputedStyle(x).display)
    };
  }, SEL_RESA);
  c('in stampa il pieghevole e\' aperto', r.aperto === true, r.aperto);
  c('sul foglio c\'e\' «Per tipo di turno», con la tabella', /PER TIPO DI TURNO/i.test(r.testo) && /€ all'ora/i.test(r.testo), (r.testo.match(/PER TIPO DI TURNO[\s\S]{0,120}/i) || [])[0]);
  c('sul foglio c\'e\' «Per giorno della settimana»', /PER GIORNO DELLA SETTIMANA/i.test(r.testo));
  c(`«Per tipo di turno» chiede di non essere spezzato e sta in una pagina A4 (${r.turni && r.turni.h} punti)`,
    r.turni && r.turni.visibile && r.turni.salto === 'avoid' && r.turni.h < 1123, r.turni);
  c(`«Per giorno della settimana» chiede di non essere spezzato e sta in una pagina A4 (${r.settimana && r.settimana.h} punti)`,
    r.settimana && r.settimana.visibile && r.settimana.salto === 'avoid' && r.settimana.h < 1123, r.settimana);
  c('e «apri / chiudi» non si stampa', r.apriChiudi.length > 0 && r.apriChiudi.every(x => x === 'none'), r.apriChiudi);
  await p.emulateMedia({ media: 'screen' });

  // E il contrario, che e' il motivo per cui nasce aperto: chiuso, sul
  // foglio quei due conti non ci sono. Se un domani nascesse chiuso, il
  // riepilogo di fine anno uscirebbe monco senza che nessuno se ne accorga.
  await p.click(SEL_RESA + ' summary');
  await p.waitForTimeout(200);
  await p.emulateMedia({ media: 'print' });
  await p.waitForTimeout(250);
  const chiusoInStampa = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    return { aperto: d.open, altaPieghevole: Math.round(d.getBoundingClientRect().height) };
  }, SEL_RESA);
  c(`chiuso, in stampa il pieghevole e' solo il sommario (${chiusoInStampa.altaPieghevole} punti): ecco perche' nasce aperto`,
    chiusoInStampa.aperto === false && chiusoInStampa.altaPieghevole < 120, chiusoInStampa);
  await p.emulateMedia({ media: 'screen' });
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
for (const [w, tema] of [[320, 'chiaro'], [390, 'scuro']]) {
  await caso(`5. lo stato vuoto a ${w} px ${tema === 'scuro' ? 'al buio' : 'di giorno'}`, async () => {
    const { p, ctx } = await apri({ w, tema });   // nessuna semina: archivio vuoto
    const t = await testo(p);
    c(`«Nessuna giornata lavorata nel ${ANNO}.»`, t.includes(`Nessuna giornata lavorata nel ${ANNO}.`), t.slice(-400));
    c('«I conti partono dal primo turno registrato.»', t.includes('I conti partono dal primo turno registrato.'), t.slice(-400));
    const tasto = p.locator(SEL_RESA + ' button[onclick="apriCalendario()"]');
    c('c\'e\' il tasto «Apri il Calendario», dentro il pieghevole', (await tasto.count()) === 1);
    if (await tasto.count()) {
      const q = await tasto.boundingBox();
      c('alto almeno 44 punti e dentro lo schermo', q.height >= 44 && q.x >= 0 && q.x + q.width <= w, q);
      // Il tasto non va sulla carta: su un foglio e' solo un disegno.
      c('porta «no-print»', await tasto.evaluate(e => e.classList.contains('no-print')));
      await p.emulateMedia({ media: 'print' });
      await p.waitForTimeout(150);
      const inStampa = await p.evaluate((sel) => {
        const e = document.querySelector(sel + ' button[onclick="apriCalendario()"]');
        return { display: getComputedStyle(e).display, h: e.getBoundingClientRect().height,
                 frase: /Nessuna giornata lavorata/.test(document.getElementById('main-container').innerText) };
      }, SEL_RESA);
      c('in stampa il tasto sparisce ma la frase resta', inStampa.display === 'none' && inStampa.h === 0 && inStampa.frase, inStampa);
      await p.emulateMedia({ media: 'screen' });
      await p.waitForTimeout(150);
      await tasto.click();
      await p.waitForTimeout(300);
      const dove = await p.evaluate(() => ({ scheda: window.activeTab, vista: window.vistaGiornata,
        frecce: !!document.querySelector('button[onclick="scorriMeseCalendario(-1)"]') }));
      c('toccato, si apre davvero il Calendario delle Giornate', dove.scheda === 'giornata' && dove.vista === 'calendario' && dove.frecce, dove);
    }
    c('nessun errore JS', !p.errori.length, p.errori);
    await ctx.close();
  });
}

// ==================================================================
await caso('6. un\'annata con tutte le entrate a 0,00 €: non cade niente', async () => {
  const { p, ctx } = await apri({ w: 390, semina: ZERO });
  const r = await p.evaluate(() => {
    let s = null, errore = null;
    try { s = statsRendimento(); } catch (e) { errore = String(e.message || e); }
    return {
      errore,
      giorniLavorati: s && s.giorniLavorati,
      // La guardia: migliorGiorno deve ESSERCI e valere zero. Se tornasse
      // null, bloccoSettimanaAnno leggerebbe .nome di niente e porterebbe
      // giu' la schermata intera.
      migliorGiorno: s && s.migliorGiorno,
      migliorTurno: s && s.migliorTurno
    };
  });
  c('statsRendimento non si rompe', !r.errore, r.errore);
  c('ci sono giornate lavorate', r.giorniLavorati > 0, r.giorniLavorati);
  c('migliorGiorno c\'e\' e vale zero (non null)', !!r.migliorGiorno && r.migliorGiorno.perGg === 0, r.migliorGiorno);
  c('migliorTurno c\'e\' e vale zero all\'ora', !!r.migliorTurno && r.migliorTurno.perOra === 0, r.migliorTurno);
  const vista = await p.evaluate((sel) => {
    const d = document.querySelector(sel);
    return d ? { aperto: d.open, righe: d.querySelectorAll('table tbody tr').length,
                 settimana: d.lastElementChild ? d.lastElementChild.innerText.indexOf('PER GIORNO') >= 0 : false,
                 testo: d.innerText.replace(/[  ]/g, ' ') } : null;
  }, SEL_RESA);
  c('le due tabelle si disegnano lo stesso', !!vista && vista.righe >= 1, vista && vista.righe);
  c('e dicono 0,00 €, non «NaN» ne\' «—» al posto di una cifra',
    !!vista && vista.testo.includes('0,00 €') && !/NaN|undefined|Infinity/.test(vista.testo),
    vista && (vista.testo.match(/.{0,30}(NaN|undefined|Infinity).{0,30}/) || [vista.testo.slice(0, 120)])[0]);
  const t = await testo(p);
  c('e la schermata intera non e\' caduta: il riepilogo c\'e\' tutto',
    /I RECORD DELL'ANNO/i.test(t) && /Gli anni a confronto/i.test(t), t.slice(0, 200));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
for (const [w, tema] of [[320, 'chiaro'], [390, 'chiaro'], [1280, 'chiaro'], [320, 'scuro'], [390, 'scuro'], [1280, 'scuro']]) {
  await caso(`7. il disegno a ${w} px ${tema === 'scuro' ? 'al buio' : 'di giorno'}`, async () => {
    const { p, ctx } = await apri({ w, tema, semina: ANNATA });
    const r = await p.evaluate((sel) => {
      const d = document.querySelector(sel);
      if (!d) return { manca: true };
      const W = document.documentElement.clientWidth;
      const fuori = [], tagliati = [], bassi = [];
      d.querySelectorAll('*').forEach(e => {
        const st = getComputedStyle(e);
        if (st.display === 'none' || st.visibility === 'hidden') return;
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > W + 1 || q.left < -1)) {
          // La tabella dei turni scorre di lato di mestiere (sette colonne a
          // 320 punti non ci stanno): chi sta dentro una fila che scorre non
          // e' uno sbordo. Si guarda che a scorrere sia il contenitore, non
          // la pagina.
          let n = e, scorre = false;
          while (n && n !== d) { if (/auto|scroll/.test(getComputedStyle(n).overflowX)) { scorre = true; break; } n = n.parentElement; }
          if (!scorre) fuori.push(e.tagName + '.' + String(e.className).slice(0, 40) + ' right=' + Math.round(q.right));
        }
        if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(st.overflowX) && (e.textContent || '').trim())
          tagliati.push('«' + e.textContent.trim().slice(0, 30) + '»');
        if (e.tagName === 'BUTTON' && q.height > 0 && q.height < 44)
          bassi.push('«' + e.innerText.trim().slice(0, 24) + '» ' + Math.round(q.height));
      });
      return { manca: false, fuori, tagliati, bassi,
               sbordo: document.documentElement.scrollWidth - W,
               alta: Math.round(d.getBoundingClientRect().height) };
    }, SEL_RESA);
    c('il pieghevole c\'e\'', r.manca === false);
    if (r.manca) { await ctx.close(); return; }
    c('niente esce dallo schermo', r.sbordo <= 0 && r.fuori.length === 0, { sbordo: r.sbordo, fuori: r.fuori });
    c('niente testo tagliato dentro i due blocchi', r.tagliati.length === 0, r.tagliati);
    c('i tasti dentro il pieghevole sono alti almeno 44 punti', r.bassi.length === 0, r.bassi);
    c('nessun errore JS', !p.errori.length, p.errori);
    console.log(`      (il pieghevole e' alto ${r.alta} punti)`);
    await ctx.close();
  });
}

console.log(`\n${ok} controlli passati` + (ko.length ? `  *** ${ko.length} FALLITI: ${ko.join(' | ')} ***` : ''));
await b.close();
