// IL RIEPILOGO DI FINE ANNO (Andamento → anno)
// Quello che si guarda a dicembre per sapere com'e' andata, e che poi si
// stampa. Qui si misura quello che non deve mai divergere:
//
//  1. L'INVARIANTE CHE CONTA. serieAnni() conta incassi, uscite, corse e ore
//     con un giro solo sull'archivio (totaliPerChiave con la chiave tagliata
//     a quattro caratteri); aggrega(anno) li conta per un'altra strada. Sono
//     le due cifre che finiscono nella stessa schermata, a mezzo centimetro
//     di distanza: il giorno in cui nasce una seconda regola di conto - una
//     riga saltata, un metodo nuovo contato da una parte sola - deve suonare
//     qui, non nella dichiarazione dei redditi.
//  2. Le sei fasce orarie sono una divisione dell'incasso dell'anno, non un
//     conto nuovo: la somma delle sei piu' le corse senza ora deve tornare
//     all'incasso dell'anno, al centesimo. Se non torna, una corsa e' finita
//     in nessuna fascia o in due.
//  3. oraDellaCorsa() accetta solo quello che l'app scrive davvero. Un
//     «25:00» o un «12» letti come mezzanotte gonfierebbero la notte fonda,
//     cioe' la fascia su cui un tassista decide quando uscire.
//  4. La soglia delle dieci corse: la fascia con poche corse non puo' essere
//     dichiarata «la piu' fiacca», perche' con cinque corse la media non
//     vuole dire niente. E quando non ci sono due fasce robuste si dice
//     perche', invece di non dire niente.
//  5. «L'ora e' quella in cui hai registrato la corsa»: l'ora salvata sul
//     movimento NON e' l'ora della corsa. Senza quella riga il grafico dice
//     una cosa falsa, quindi e' un requisito e non una rifinitura: si
//     controlla in ogni caso in cui il blocco si disegna.
//  7. Quello che si VEDE e' quello che si CALCOLA. La scheda Rendimento non
//     c'e' piu' e i suoi due conti stanno qui dentro, quindi non ci sono piu'
//     due schermate da confrontare fra loro; ma l'invariante utile resta, e
//     anzi e' quella vera: la data e la cifra di «Giornata migliore», la
//     frase «Il X e' il giorno che rende di piu'» e la riga del turno
//     vincente nella tabella devono dire esattamente quello che
//     statsRendimento() ha calcolato (giornoRecord, migliorGiorno,
//     migliorTurno). Si legge tutto a video, non dai conti. Niente misure
//     sulla larghezza delle barre: quella e' disegno, e cambia.
//  8. Con una giornata sola (o un mese solo) «peggiore» sarebbe «migliore»:
//     al suo posto va scritto perche' il confronto non c'e'. Il mese solo era
//     il difetto corretto nella v190.
//  9. «Gli anni a confronto»: una riga per annata dalla piu' recente, l'anno
//     in corso marcato e contato sui giorni gia' passati, e NESSUNA riga che
//     sommi gli anni dentro l'elenco (tasse, budget e minimale INPS sono per
//     anno solare: una somma di due anni non e' una cifra che si possa
//     mettere in un documento).
// 10. Dati storti in archivio (una data «2026-xx», un campo vuoto, un turno
//     senza data, un anno «0999»): nessuna colonna strana fra gli anni,
//     nessun errore JS, nessun NaN a video.
// 11. e 12. Archivio vuoto, e il disegno a 320 e 390 punti, di giorno e al
//     buio: niente che sbordi, niente tagliato, tasti alti 44, contrasto 4,5.
//
// I dati si seminano SEMPRE attorno a oggi: una prova che vale solo a
// dicembre 2026 non e' una prova. L'orologio e il fuso sono fermi a
// mezzogiorno del giorno vero di Roma, perche' fra mezzanotte e l'una
// «oggi» per la pagina (Roma) e «oggi» per la prova (UTC) sarebbero due
// giorni diversi.
//
// Chromium non e' Safari: le misure di impaginazione valgono come indizio,
// il carattere di sistema dell'iPhone e' un altro e va guardato sul telefono.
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

// L'ORA FERMA: mezzogiorno del giorno vero di Roma. Resta vero in qualsiasi
// giorno dell'anno, ma la pagina e la prova vedono lo stesso «oggi».
const GIORNO_ROMA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ORA_FISSA = new Date(GIORNO_ROMA + 'T11:00:00Z');
const ANNO = Number(GIORNO_ROMA.slice(0, 4));

// Le misure del disegno e il contrasto vero (colore del testo sopra il fondo
// che ha davvero sotto di se', risalendo i genitori finche' uno e' opaco).
const AIUTI = `
window.__rgb = (s) => { const m = String(s).match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
  const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
window.__sopra = (f, d) => ({ r: f.r*f.a + d.r*(1-f.a), g: f.g*f.a + d.g*(1-f.a), b: f.b*f.a + d.b*(1-f.a), a: 1 });
window.__luce = (c) => { const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
  return 0.2126*f(c.r) + 0.7152*f(c.g) + 0.0722*f(c.b); };
window.__contrasto = (a, b) => { const l1 = window.__luce(a), l2 = window.__luce(b);
  return (Math.max(l1,l2) + 0.05) / (Math.min(l1,l2) + 0.05); };
window.__fondoDi = (e) => {
  let n = e, giu = { r:255, g:255, b:255, a:1 }; const pila = [];
  while (n && n !== document.documentElement) {
    const c = window.__rgb(getComputedStyle(n).backgroundColor);
    if (c && c.a > 0) { pila.push(c); if (c.a === 1) break; }
    n = n.parentElement;
  }
  const radice = window.__rgb(getComputedStyle(document.documentElement).backgroundColor);
  if (radice && radice.a === 1) giu = radice;
  for (let i = pila.length - 1; i >= 0; i--) giu = window.__sopra(pila[i], giu);
  return giu;
};
// I blocchi nuovi del riepilogo, trovati dal testo che portano in testa:
// cosi' la prova non si lega a una classe di Tailwind che domani cambia.
window.__blocchiNuovi = () => {
  const m = document.getElementById('main-container');
  const per = (sel, inizia) => [...m.querySelectorAll(sel)].find(e => inizia.test((e.innerText || '').trim()));
  return {
    verdetto: per('.riquadro-tinto', /^(IL \\d{4} FINORA|IL \\d{4}, ANNO CHIUSO)/),
    record: per('.print-break', /^I RECORD DELL'ANNO/),
    fasce: per('.print-break', /^A CHE ORA INCASSI DI PI/),
    anni: per('.print-card', /^Gli anni a confronto/)
  };
};
`;

const b = await chromium.launch();

// ------------------------------------------------------------------
// LE SEMINE. Tutte relative a oggi: l'anno in corso e' sempre quello vero.
const PRELUDIO = `
  const pad = (x) => String(x).padStart(2, '0');
  const oggi = oggiISO();
  const A = Number(oggi.slice(0, 4));
  const rec = [], tur = [];
  let ANNO_SCELTO = A;
  let seme = 7;
  const sorte = () => (seme = (seme * 1103515245 + 12345) % 2147483648) / 2147483648;
  const corsa = (d, importo, ora, id) => rec.push({ id: id || ('e' + rec.length), data: d, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: importo, ora: ora });
  const turno = (d, nome, ore) => tur.push({ id: 't' + tur.length, data: d, turno: nome || 'Le otto', inizio: '08:00', fine: '18:00', ore: ore === undefined ? 10 : ore, lavorato: true, kmTot: 150 });
`;
const FINE = `
  window.dailyRecords = rec; window.shifts = tur;
  window.annoScelto = String(ANNO_SCELTO);
  window.activeTab = 'dashboard'; window.periodoDashScelto = 'anno';
  window.versioneDati = (window.versioneDati || 0) + 1;
  renderContent();
`;

// Tre annate: l'anno in corso fino a oggi, e i due precedenti interi. Sei
// giorni al mese, un quarto di riposi, importi e orari diversi fra loro, e
// l'8% delle corse senza ora - come succede alle righe arrivate da un
// backup vecchio.
const TRE_ANNI = `
  const ORE = ['00:40', '05:10', '09:25', '13:40', '18:15', '21:50'];
  const TURNI = ['Le otto', 'La notte', 'Spezzato', "L'una"];
  const giro = (anno, base) => {
    for (let m = 1; m <= 12; m++) for (const g of [2, 7, 12, 17, 22, 27]) {
      const d = anno + '-' + pad(m) + '-' + pad(g);
      if (d > oggi) return;
      if (sorte() < 0.25) { tur.push({ id: 't' + tur.length, data: d, turno: 'Riposo', inizio: '', fine: '', ore: 0, lavorato: false }); continue; }
      turno(d, TURNI[Math.floor(sorte() * 4)], 8 + Math.round(sorte() * 4));
      const quante = 4 + Math.floor(sorte() * 8);
      for (let k = 0; k < quante; k++) {
        const senzaOra = sorte() < 0.08;
        rec.push({ id: 'e' + rec.length, data: d, tipo: 'ENTRATA', categoria: 'Corsa',
                   metodo: ['Contanti', 'POS', 'Satispay', 'WeTaxi'][Math.floor(sorte() * 4)],
                   importo: Math.round(base * (0.5 + sorte() * 1.6) * 100) / 100,
                   ora: senzaOra ? '' : ORE[Math.floor(sorte() * 6)] });
      }
      if (sorte() < 0.3) rec.push({ id: 'u' + rec.length, data: d, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo: 40 + Math.round(sorte() * 30) });
    }
  };
  giro(A - 2, 11); giro(A - 1, 13); giro(A, 15);
  // L'anno in corso deve avere almeno il giorno di oggi anche il 1° gennaio,
  // se no la prova varrebbe tutto l'anno tranne un giorno.
  if (!rec.some(r => r.data === oggi)) { turno(oggi, 'Le otto', 10); corsa(oggi, 48.5, '09:25'); }
`;

async function apri({ w = 390, tema = 'chiaro', semina = '' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(ORA_FISSA);
  await p.addInitScript(AIUTI);
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  p.on('dialog', d => d.accept());
  await p.goto(APP);
  await p.evaluate((t) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', t);
    // L'occhio aperto: qui si leggono gli importi a video, e coperto
    // mostrerebbe cinque asterischi. L'occhio ha la sua prova (testStampa).
    localStorage.setItem('taxi_incasso_visibile', 'si');
  }, tema);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate('(function(){' + PRELUDIO + semina + FINE + '})()');
  // L'animazione fade-in parte da opacita' zero: senza questa attesa le
  // misure di contrasto leggerebbero un testo trasparente.
  await p.waitForTimeout(350);
  return { p, ctx };
}
// Gli spazi fissi fra cifra e € (Intl) diventano spazi normali.
const testo = (p) => p.evaluate(() => document.getElementById('main-container').innerText.replace(/[  ]/g, ' '));
const marci = (t) => (t.match(/.{0,25}(NaN|Infinity|undefined).{0,25}/g) || []);
// La riga che spiega da dove viene l'ora: dev'esserci ogni volta che il
// blocco delle fasce si disegna (punto 5).
const RIGA_ORA = 'L\'ora è quella in cui hai registrato la corsa';

// ==================================================================
await caso('1. tre annate: serieAnni() dice le stesse cifre di aggrega()', async () => {
  const { p, ctx } = await apri({ w: 1280, semina: TRE_ANNI });
  const r = await p.evaluate(() => {
    const serie = serieAnni();
    return {
      anni: serie.map(x => x.anno),
      righe: serie.map(x => ({
        anno: x.anno,
        serie: { incassi: x.incassi, uscite: x.uscite, nCorse: x.nCorse, ore: x.ore },
        aggr: (() => { const d = aggrega(x.anno); return { incassi: d.incassi, uscite: d.uscite, nCorse: d.nCorse, ore: d.ore }; })(),
        completo: x.completo, finoA: x.finoA,
        giorniLavorati: x.giorniLavorati, nTurni: x.nTurni, riposi: x.riposi
      })),
      oggi: oggiISO()
    };
  });
  const attesi = [String(ANNO - 2), String(ANNO - 1), String(ANNO)];
  c(`tre anni, uno per riga, in ordine crescente (${r.anni.join(' ')})`,
    JSON.stringify(r.anni) === JSON.stringify(attesi), r.anni);
  for (const x of r.righe) {
    // Al centesimo: le due strade sommano gli stessi importi in ordine
    // diverso, e la virgola mobile non e' associativa.
    for (const campo of ['incassi', 'uscite', 'nCorse', 'ore']) {
      c(`${x.anno}: ${campo} identico nelle due strade (${x.serie[campo].toFixed(2)})`,
        Math.abs(x.serie[campo] - x.aggr[campo]) < 0.005, { serieAnni: x.serie[campo], aggrega: x.aggr[campo] });
    }
  }
  const inCorso = r.righe[2], chiuso = r.righe[1];
  c(`l'anno in corso e' dichiarato incompleto e dice fino a quando (${inCorso.finoA})`,
    inCorso.completo === false && inCorso.finoA === r.oggi, inCorso);
  c(`un anno chiuso e' completo e non ha un «fino a» (${chiuso.anno})`,
    chiuso.completo === true && chiuso.finoA === null, chiuso);
  c('giorni lavorati, turni e riposi contati in ogni annata',
    r.righe.every(x => x.giorniLavorati > 0 && x.nTurni > 0 && x.riposi > 0), r.righe.map(x => [x.anno, x.giorniLavorati, x.nTurni, x.riposi]));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('2. le sei fasce sono una divisione dell\'anno, non un conto nuovo', async () => {
  const { p, ctx } = await apri({ w: 1280, semina: TRE_ANNI });
  const r = await p.evaluate(() => {
    return serieAnni().map(x => {
      const f = statsFasceOrarie(x.anno);
      const d = aggrega(x.anno);
      // Gli incassi delle corse senza ora: quello che le fasce non contano.
      let senzaOra = 0;
      movimenti(x.anno).forEach(m => {
        if (m.tipo !== 'ENTRATA') return;
        if (oraDellaCorsa(m) === null) senzaOra += importoDi(m.importo);
      });
      return {
        anno: x.anno,
        sommaFasce: f.fasce.reduce((s, y) => s + y.incassi, 0),
        senzaOraEuro: senzaOra,
        incassiAnno: d.incassi,
        corseFasce: f.fasce.reduce((s, y) => s + y.nCorse, 0),
        conOra: f.conOra, senza: f.senzaOra, nCorse: f.nCorse, corseAnno: d.nCorse,
        quote: f.fasce.reduce((s, y) => s + y.quota, 0),
        soglia: f.sogliaPeggiore
      };
    });
  });
  for (const x of r) {
    c(`${x.anno}: fasce + corse senza ora = incassi dell'anno (${x.incassiAnno.toFixed(2)} €)`,
      Math.abs(x.sommaFasce + x.senzaOraEuro - x.incassiAnno) < 0.005, x);
    c(`${x.anno}: corse con ora (${x.conOra}) + senza ora (${x.senza}) = corse dell'anno (${x.corseAnno})`,
      x.conOra + x.senza === x.corseAnno && x.nCorse === x.corseAnno, x);
    c(`${x.anno}: le corse contate nelle barre sono quelle con l'ora (${x.corseFasce})`,
      x.corseFasce === x.conOra, x);
  }
  c('c\'erano davvero corse senza ora da scartare, se no la somma tornerebbe da sola',
    r.every(x => x.senza > 0), r.map(x => [x.anno, x.senza]));
  c('le sei quote fanno il 100% delle corse con l\'ora', r.every(x => Math.abs(x.quote - 100) < 0.01), r.map(x => x.quote));
  c('la soglia dichiarata e\' 10 corse', r.every(x => x.soglia === 10), r.map(x => x.soglia));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('3. le fasce e l\'ora della corsa', async () => {
  // Tutte le corse alle 17:00, piu' tre con l'ora storta: la fascia forte
  // dev'essere «sera», e le storte non devono finire nella notte fonda.
  const SERA = `
    for (let k = 0; k < 24; k++) {
      const d = new Date(Date.parse(oggi + 'T12:00:00Z') - k * 7 * 86400000);
      const g = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
      if (g.slice(0, 4) !== String(A)) continue;
      turno(g); corsa(g, 30 + k, '17:00');
    }
    corsa(oggi, 11, '25:00'); corsa(oggi, 12, '12:60'); corsa(oggi, 13, '24:00');
  `;
  const { p, ctx } = await apri({ w: 390, semina: SERA });
  const r = await p.evaluate(() => {
    const f = statsFasceOrarie(oggiISO().slice(0, 4));
    const prova = (v) => oraDellaCorsa({ ora: v });
    return {
      migliore: f.migliore && { id: f.migliore.id, nome: f.migliore.nome, nCorse: f.migliore.nCorse },
      senzaOra: f.senzaOra, conOra: f.conOra,
      notte: f.fasce[0].nCorse,
      valide: { '09:30': prova('09:30'), '09:30:00': prova('09:30:00'), ' 08:05 ': prova(' 08:05 '), '00:00': prova('00:00'), '23:59': prova('23:59') },
      storte: { 'null': oraDellaCorsa({ ora: null }), 'vuoto': prova(''), '7:5': prova('7:5'), '25:00': prova('25:00'), '12:60': prova('12:60'), '24:00': prova('24:00'), 'abc': prova('abc'), '12': prova('12'), 'numero 930': prova(930), 'niente': oraDellaCorsa(null) }
    };
  });
  c(`con tutte le corse alle 17:00 la fascia forte e' «sera» (${r.migliore && r.migliore.nome})`,
    r.migliore && r.migliore.id === 's16', r.migliore);
  const attese = { '09:30': 9, '09:30:00': 9, ' 08:05 ': 8, '00:00': 0, '23:59': 23 };
  for (const [k, v] of Object.entries(attese)) {
    c(`«${k}» vale l'ora ${v}`, r.valide[k] === v, r.valide[k]);
  }
  for (const [k, v] of Object.entries(r.storte)) {
    c(`«${k}» non e' un orario: nessuna fascia`, v === null, v);
  }
  c(`le tre ore storte seminate stanno fra le corse senza ora (${r.senzaOra})`, r.senzaOra === 3, r);
  c('e non nella notte fonda, che resta a zero corse', r.notte === 0, r.notte);
  const t = await testo(p);
  c('c\'e\' la riga che dice da dove viene l\'ora', t.includes(RIGA_ORA), t.slice(0, 120));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('4. la soglia delle dieci corse per dire «la piu\' fiacca»', async () => {
  // Tre fasce: mattina 9 corse da 10 €, pomeriggio 12 da 20 €, sera 11 da 30.
  // La mattina incassa meno di tutte (90 €) ma ha 9 corse: resta fuori dal
  // calcolo del peggiore, che dev'essere il pomeriggio.
  const TRE_FASCE = `
    const mese = oggi.slice(0, 7);
    let n = 0;
    const metti = (quante, ora, importo) => { for (let k = 0; k < quante; k++) {
      const g = mese + '-' + pad(1 + (n++ % Math.max(1, Number(oggi.slice(8)))));
      corsa(g, importo, ora);
    } };
    metti(9, '09:00', 10); metti(12, '13:00', 20); metti(11, '17:00', 30);
    [...new Set(rec.map(r => r.data))].forEach(g => turno(g));
  `;
  const { p, ctx } = await apri({ w: 390, semina: TRE_FASCE });
  const r = await p.evaluate(() => {
    const f = statsFasceOrarie(oggiISO().slice(0, 4));
    return { migliore: f.migliore.id, peggiore: f.peggiore && f.peggiore.id,
             conte: f.fasce.map(x => [x.id, x.nCorse, Math.round(x.incassi)]) };
  });
  c('la fascia forte e\' la sera (330 €)', r.migliore === 's16', r);
  c('la piu\' fiacca e\' il pomeriggio: la mattina da 9 corse resta fuori dal calcolo',
    r.peggiore === 'p12', r);
  const t = await testo(p);
  c('a video «La fascia più fiacca è il pomeriggio»', /La fascia più fiacca è il pomeriggio/.test(t), t.slice(t.indexOf('A CHE ORA'), t.indexOf('A CHE ORA') + 260));
  c('e la mattina non e\' marcata «la più fiacca»', !/09–12 mattina\n[^\n]*\n[^\n]*più fiacca/.test(t), t.slice(t.indexOf('09–12'), t.indexOf('09–12') + 120));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();

  // Con una fascia sola sopra le dieci corse non si puo' dire quale rende
  // meno: si dice perche', e non si tace.
  const UNA_SOLA = `
    const mese = oggi.slice(0, 7);
    let n = 0;
    const metti = (quante, ora, importo) => { for (let k = 0; k < quante; k++) {
      const g = mese + '-' + pad(1 + (n++ % Math.max(1, Number(oggi.slice(8)))));
      corsa(g, importo, ora);
    } };
    metti(14, '17:00', 30); metti(3, '09:00', 10);
    [...new Set(rec.map(r => r.data))].forEach(g => turno(g));
  `;
  const q = await apri({ w: 390, semina: UNA_SOLA });
  const r2 = await q.p.evaluate(() => {
    const f = statsFasceOrarie(oggiISO().slice(0, 4));
    return { peggiore: f.peggiore, robuste: f.fasce.filter(x => x.nCorse >= f.sogliaPeggiore).length };
  });
  c('con una fascia sola sopra le dieci corse «peggiore» e\' null', r2.peggiore === null && r2.robuste === 1, r2);
  const t2 = await testo(q.p);
  c('e a video si spiega: «servono almeno 10 corse in almeno due fasce»',
    t2.includes('servono almeno 10 corse in almeno due fasce'), t2.slice(t2.indexOf('A CHE ORA'), t2.indexOf('A CHE ORA') + 300));
  c('c\'e\' la riga che dice da dove viene l\'ora', t2.includes(RIGA_ORA));
  c('nessun errore JS', !q.p.errori.length, q.p.errori);
  await q.ctx.close();
});

// ==================================================================
await caso('6. tutte le corse senza ora: niente barre, e si spiega perche\'', async () => {
  const SENZA_ORA = `
    for (let k = 0; k < 20; k++) {
      const d = new Date(Date.parse(oggi + 'T12:00:00Z') - k * 5 * 86400000);
      const g = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
      if (g.slice(0, 4) !== String(A)) continue;
      turno(g); corsa(g, 30 + k, ''); corsa(g, 20 + k, null);
    }
  `;
  const { p, ctx } = await apri({ w: 390, semina: SENZA_ORA });
  const r = await p.evaluate(() => {
    const f = statsFasceOrarie(oggiISO().slice(0, 4));
    const bl = window.__blocchiNuovi();
    return { conOra: f.conOra, senzaOra: f.senzaOra, migliore: f.migliore,
             barre: bl.fasce ? bl.fasce.querySelectorAll('.bg-yellow-400').length : -1 };
  });
  c('nessuna corsa con l\'ora, e ce ne sono parecchie senza', r.conOra === 0 && r.senzaOra > 10, r);
  c('niente barre nel blocco delle fasce', r.barre === 0, r.barre);
  const t = await testo(p);
  // «di questo anno» e non «di quest'anno»: la frase si legge anche guardando
  // il 2024 dal 2026, e li' «quest'anno» sarebbe falsa.
  c('a video: «Le corse di questo anno non hanno l\'ora salvata»',
    t.includes("Le corse di questo anno non hanno l'ora salvata"), t.slice(t.indexOf('A CHE ORA'), t.indexOf('A CHE ORA') + 260));
  c('la riga che dice da dove viene l\'ora c\'e\' lo stesso', t.includes(RIGA_ORA));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('7. quello che si vede e\' quello che si calcola (statsRendimento)', async () => {
  const { p, ctx } = await apri({ w: 1280, semina: TRE_ANNI });
  // Quello che la pagina ha calcolato: si legge una volta sola, da
  // statsRendimento(), e si confronta con quello che c'e' scritto a video.
  // Le stringhe attese si compongono con le stesse funzioni dell'app
  // (dataEstesa, formatCurrency), se no la prova finirebbe per misurare
  // come si scrive un euro in italiano invece che la coerenza dei conti.
  const calc = await p.evaluate(() => {
    const r = statsRendimento();
    const g = r.giornoRecord, gm = r.migliorGiorno, tm = r.migliorTurno;
    const senzAnno = (iso) => dataEstesa(iso).replace(' ' + String(iso).slice(0, 4), '');
    // Gli spazi fissi che Intl mette fra la cifra e l'euro diventano spazi
    // normali, come fa testo(): se no «174,21 €» non sarebbe «174,21 €».
    const fc = (v) => formatCurrency(v).replace(/[\u00a0\u202f]/g, ' ');
    return {
      record: g && { data: senzAnno(g.data), euro: fc(g.tot), nCorse: g.nCorse, turno: g.turno },
      giorno: gm && { nome: gm.nome, perGg: fc(gm.perGg), gg: gm.gg, corseGg: gm.corseGg.toFixed(1) },
      turno: tm && {
        nome: tm.nome, gg: String(tm.gg), corseGg: tm.corseGg.toFixed(1),
        perCorsa: fc(tm.perCorsa), perGg: fc(tm.perGg), perOra: fc(tm.perOra)
      }
    };
  });
  c('statsRendimento ha un giorno record, un giorno migliore e un turno migliore',
    !!(calc.record && calc.giorno && calc.turno), calc);

  // a) IL RIQUADRO «GIORNATA MIGLIORE»: data e cifra come giornoRecord.
  // Il riquadro e' in maiuscoletto per CSS (capitalize / uppercase): il
  // confronto si fa senza badare alle maiuscole, che sono vestito e non dato.
  const riquadro = await p.evaluate(() => {
    const e = [...document.querySelectorAll('#main-container button')]
      .find(x => /^GIORNATA MIGLIORE/.test(x.innerText.trim()));
    return e ? e.innerText.trim().replace(/[\u00a0\u202f]/g, ' ').split('\n').map(x => x.trim()).filter(Boolean) : null;
  });
  c('c\'e\' il riquadro «Giornata migliore»', !!riquadro, riquadro);
  if (riquadro && calc.record) {
    const [dataV, euroV] = (riquadro[1] || '').split(' · ');
    c(`la data del riquadro e' quella di giornoRecord («${dataV}»)`,
      String(dataV).toLowerCase() === calc.record.data.toLowerCase(), [dataV, calc.record.data]);
    c(`e la cifra del riquadro e' quella di giornoRecord (${calc.record.euro})`,
      euroV === calc.record.euro, [euroV, calc.record.euro]);
  }

  const t = await testo(p);
  // b) LA FRASE DEI RECORD: il giorno che rende di piu' e' migliorGiorno.
  if (calc.giorno) {
    const art = calc.giorno.nome === 'domenica' ? 'La' : 'Il';
    const frase = `${art} ${calc.giorno.nome} è il giorno che rende di più: ${calc.giorno.perGg} a giornata.`;
    c(`a video c'e' «${frase}»`, t.includes(frase),
      (t.match(/.{0,20}il giorno che rende di pi.{0,60}/) || [])[0]);
  }
  if (calc.turno) {
    const frase = `Il turno migliore è ${calc.turno.nome}, ${calc.turno.perOra} all'ora.`;
    c(`a video c'e' «${frase}»`, t.includes(frase),
      (t.match(/.{0,10}Il turno migliore.{0,60}/) || [])[0]);
  }

  // c) LA TABELLA «PER TIPO DI TURNO»: la riga del vincitore dice le cifre
  // di migliorTurno, ed e' la PRIMA della tabella (listaTurni e' ordinata
  // per incasso orario). Se la vista scegliesse il vincitore per conto suo,
  // la frase dei record e la tabella direbbero due turni diversi.
  // Il blocco si cerca dall'etichetta che porta in testa, non da una classe
  // di Tailwind: l'etichetta e' maiuscola per CSS, quindi il confronto e'
  // senza maiuscole.
  const TROVA_BLOCCO = `(titolo) => {
    const et = [...document.querySelectorAll('#main-container p')]
      .find(x => x.innerText.trim().toLowerCase() === titolo);
    return et ? et.parentElement : null;
  }`;
  const tabella = await p.evaluate((trova) => {
    const blocco = eval(trova)('per tipo di turno');
    const tb = blocco && blocco.querySelector('table tbody');
    if (!tb) return null;
    return [...tb.querySelectorAll('tr')].map(tr =>
      [...tr.querySelectorAll('td')].map(td => td.innerText.trim().replace(/[\u00a0\u202f]/g, ' ')));
  }, TROVA_BLOCCO);
  c('la tabella «Per tipo di turno» e\' a video', !!(tabella && tabella.length), tabella);
  if (tabella && tabella.length && calc.turno) {
    const riga = tabella.find(r => r[0] === calc.turno.nome);
    c(`la riga di migliorTurno («${calc.turno.nome}») c'e' nella tabella`, !!riga, tabella.map(r => r[0]));
    c('ed e\' la prima: la tabella e la frase non possono dire due vincitori diversi',
      tabella[0] && tabella[0][0] === calc.turno.nome, [tabella[0] && tabella[0][0], calc.turno.nome]);
    if (riga) {
      const atteso = [calc.turno.nome, calc.turno.gg, calc.turno.corseGg, calc.turno.perCorsa, calc.turno.perGg, calc.turno.perOra];
      c(`le sei celle della riga sono quelle di migliorTurno (${atteso.join(' · ')})`,
        JSON.stringify(riga.slice(0, 6)) === JSON.stringify(atteso), [riga.slice(0, 6), atteso]);
    }
  }

  // d) LE SETTE BARRE: la riga del giorno migliore dice le cifre di
  // migliorGiorno. Niente misure sulla larghezza della barra: quella e'
  // disegno, e cambia. Qui si guardano le cifre.
  // Le righe sono i figli dell'ultimo contenitore del blocco, e di ogni riga
  // si raccoglie l'insieme delle scritte: cosi' se il disegno sposta le due
  // colonne di destra sotto la barra la prova continua a valere.
  const settimana = await p.evaluate((trova) => {
    const blocco = eval(trova)('per giorno della settimana');
    const cont = blocco && blocco.lastElementChild;
    if (!cont) return null;
    return [...cont.children].map(r =>
      [...r.querySelectorAll('span')].map(s => s.innerText.trim().replace(/[\u00a0\u202f]/g, ' ')));
  }, TROVA_BLOCCO);
  c('le sette barre del giorno della settimana sono a video',
    !!(settimana && settimana.length === 7), settimana && settimana.length);
  if (settimana && settimana.length === 7 && calc.giorno) {
    const riga = settimana.find(r => r.some(x => x.toLowerCase() === calc.giorno.nome));
    c(`la riga di migliorGiorno («${calc.giorno.nome}») c'e' fra le barre`, !!riga, settimana.map(r => r[0]));
    if (riga) {
      c(`e dice la sua cifra (${calc.giorno.perGg})`, riga.includes(calc.giorno.perGg), [riga, calc.giorno.perGg]);
      c(`e i suoi giorni e corse (${calc.giorno.gg} gg · ${calc.giorno.corseGg} corse)`,
        riga.includes(`${calc.giorno.gg} gg · ${calc.giorno.corseGg} corse`), [riga, calc.giorno]);
    }
  }
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('8. una giornata sola, un mese solo: si dice perche\' il confronto non c\'e\'', async () => {
  // Nell'anno prima, cosi' il caso vale in qualsiasi giorno: un anno chiuso
  // con dentro un giorno solo di lavoro.
  const UN_GIORNO = `
    ANNO_SCELTO = A - 1;
    const g = (A - 1) + '-06-15';
    turno(g); corsa(g, 42.5, '09:30'); corsa(g, 17.5, '18:15');
  `;
  const { p, ctx } = await apri({ w: 390, semina: UN_GIORNO });
  const t = await testo(p);
  c('c\'e\' la giornata migliore', /GIORNATA MIGLIORE/.test(t), t.slice(0, 200));
  c('niente «Giornata peggiore»', !/GIORNATA PEGGIORE/.test(t), t.slice(t.indexOf('I RECORD'), t.indexOf('I RECORD') + 300));
  c('al suo posto «Serve più di una giornata lavorata per il confronto.»',
    t.includes('Serve più di una giornata lavorata per il confronto.'), t.slice(t.indexOf('I RECORD'), t.indexOf('I RECORD') + 400));
  c('niente «Mese peggiore» (era il difetto corretto nella v190)', !/MESE PEGGIORE/.test(t), t.slice(t.indexOf('I RECORD'), t.indexOf('I RECORD') + 300));
  c('al suo posto «Serve più di un mese lavorato per il confronto.»',
    t.includes('Serve più di un mese lavorato per il confronto.'), t.slice(t.indexOf('I RECORD'), t.indexOf('I RECORD') + 400));
  c('la testata dice «1 giorno lavorato», al singolare', /1 giorno lavorato/.test(t), t.slice(0, 200));
  c('la riga che dice da dove viene l\'ora c\'e\' anche qui', t.includes(RIGA_ORA));
  c('nessun NaN, Infinity, undefined a video', !marci(t).length, marci(t));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();

  // Cinque giornate, tutte nello stesso mese: la giornata peggiore c'e', il
  // mese peggiore no.
  const UN_MESE = `
    ANNO_SCELTO = A - 1;
    for (let g = 10; g <= 14; g++) { const d = (A - 1) + '-06-' + pad(g); turno(d); corsa(d, 20 + g, '09:30'); }
  `;
  const q = await apri({ w: 390, semina: UN_MESE });
  const t2 = await testo(q.p);
  c('con cinque giornate nello stesso mese la giornata peggiore c\'e\'', /GIORNATA PEGGIORE/.test(t2), t2.slice(t2.indexOf('I RECORD'), t2.indexOf('I RECORD') + 300));
  c('ma il mese peggiore no', !/MESE PEGGIORE/.test(t2), t2.slice(t2.indexOf('I RECORD'), t2.indexOf('I RECORD') + 300));
  c('e si dice perche\': «Serve più di un mese lavorato per il confronto.»',
    t2.includes('Serve più di un mese lavorato per il confronto.'), t2.slice(t2.indexOf('I RECORD'), t2.indexOf('I RECORD') + 400));
  c('la testata dice «5 giorni lavorati», al plurale', /5 giorni lavorati/.test(t2), t2.slice(0, 200));
  c('nessun errore JS', !q.p.errori.length, q.p.errori);
  await q.ctx.close();
});

// ==================================================================
await caso('9. «Gli anni a confronto»', async () => {
  const { p, ctx } = await apri({ w: 1280, semina: TRE_ANNI });
  const r = await p.evaluate(() => {
    const bl = window.__blocchiNuovi();
    if (!bl.anni) return { manca: true };
    const righe = [...bl.anni.querySelectorAll('button[onclick^="cambiaAnno"]')]
      .map(e => e.innerText.trim().replace(/[  ]/g, ' ').replace(/\n/g, ' | '));
    return {
      righe,
      anni: righe.map(x => x.slice(0, 4)),
      sommaNelleRighe: righe.filter(x => /In tutto/.test(x)),
      piede: bl.anni.innerText.replace(/[  ]/g, ' ').split('\n').filter(x => /In tutto/.test(x)),
      titolo: bl.anni.innerText.split('\n')[0]
    };
  });
  const attesi = [String(ANNO), String(ANNO - 1), String(ANNO - 2)];
  c('la scheda c\'e\' e si chiama «Gli anni a confronto»', r.titolo === 'Gli anni a confronto', r.titolo);
  c(`tre righe, dalla piu' recente (${(r.anni || []).join(' ')})`, JSON.stringify(r.anni) === JSON.stringify(attesi), r.anni);
  c('l\'anno in corso e\' marcato «in corso»', /IN CORSO/i.test(r.righe[0]), r.righe[0]);
  c('e la sua differenza e\' sui giorni gia\' passati: «(stessi giorni)»',
    /\(stessi giorni\)/.test(r.righe[0]), r.righe[0]);
  c('il primo anno dell\'archivio e\' marcato «primo anno», senza percentuale inventata',
    /PRIMO ANNO/i.test(r.righe[2]), r.righe[2]);
  c('nessuna riga dell\'elenco somma gli anni', r.sommaNelleRighe.length === 0, r.sommaNelleRighe);
  c('la somma dell\'archivio sta nel piede, dove si legge per quello che e\'', r.piede.length === 1, r.piede);
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();

  // Un anno solo: la scheda resta, e dice che dall'anno prossimo si riempie.
  const { p: p2, ctx: c2 } = await apri({ w: 390, semina: `
    for (let m = 1; m <= 12; m++) { const d = A + '-' + pad(m) + '-10'; if (d > oggi) break; turno(d); corsa(d, 40 + m, '09:30'); }
    if (!rec.length) { turno(oggi); corsa(oggi, 40, '09:30'); }
  ` });
  const r2 = await p2.evaluate(() => {
    const bl = window.__blocchiNuovi();
    return bl.anni ? { righe: bl.anni.querySelectorAll('button[onclick^="cambiaAnno"]').length, testo: bl.anni.innerText } : { manca: true };
  });
  c('con un anno solo la scheda c\'e\' lo stesso, con una riga sola', r2.righe === 1, r2);
  c('e dice «Dall\'anno prossimo questa parte si riempie da sola»',
    /Dall'anno prossimo questa parte si riempie da sola/.test(r2.testo || ''), (r2.testo || '').slice(-200));
  c('nessun errore JS', !p2.errori.length, p2.errori);
  await c2.close();

  // Archivio vuoto: niente scheda, non un riquadro vuoto.
  const { p: p3, ctx: c3 } = await apri({ w: 390, semina: '' });
  const r3 = await p3.evaluate(() => ({ anni: !!window.__blocchiNuovi().anni, conf: JSON.stringify(confrontoAnni().anni), bastano: confrontoAnni().bastano, max: confrontoAnni().max }));
  c('con l\'archivio vuoto la scheda degli anni non c\'e\'', r3.anni === false, r3);
  // Il massimo e' quello degli incassi, l'unico con delle barre da misurare:
  // quello del €/h non si calcola piu', perche' non lo leggeva nessuno.
  c('e confrontoAnni() non inventa ne\' righe ne\' massimi a zero',
    r3.conf === '[]' && r3.bastano === false && r3.max.incassi === 1, r3);
  await c3.close();
});

// ==================================================================
await caso('10. dati storti in archivio: nessuna colonna strana fra gli anni', async () => {
  const STORTI = TRE_ANNI + `
    corsa(A + '-xx', 50, '09:30');
    corsa('', 60, '09:30');
    corsa('0999-01-01', 70, '09:30');
    rec.push({ id: 'ebuco', data: null, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 80, ora: '10:00' });
    tur.push({ id: 'tsenzadata', turno: 'Le otto', inizio: '08:00', fine: '18:00', ore: 9, lavorato: true });
    tur.push({ id: 'tstorto', data: A + '-yy', turno: 'La notte', ore: 12, lavorato: true });
  `;
  const { p, ctx } = await apri({ w: 390, semina: STORTI });
  const r = await p.evaluate(() => {
    const bl = window.__blocchiNuovi();
    return {
      anni: serieAnni().map(x => x.anno),
      righe: bl.anni ? [...bl.anni.querySelectorAll('button[onclick^="cambiaAnno"]')].map(e => e.innerText.trim().slice(0, 4)) : [],
      fasce: statsFasceOrarie(oggiISO().slice(0, 4)).nCorse
    };
  });
  const attesi = [String(ANNO - 2), String(ANNO - 1), String(ANNO)];
  c(`serieAnni() tiene solo gli anni veri (${r.anni.join(' ')})`, JSON.stringify(r.anni) === JSON.stringify(attesi), r.anni);
  c('nessuna colonna «xx», «0999» o vuota nell\'elenco degli anni',
    JSON.stringify(r.righe) === JSON.stringify(attesi.slice().reverse()), r.righe);
  const t = await testo(p);
  c('nessun NaN, Infinity, undefined a video', !marci(t).length, marci(t));
  c('la riga che dice da dove viene l\'ora c\'e\' anche coi dati storti', t.includes(RIGA_ORA));
  c('nessun errore JS', !p.errori.length, p.errori);
  // E la stessa cosa aprendo le altre schede: le date storte non devono far
  // cadere nessuna schermata che legge la sintesi dell'anno.
  for (const s of ['giornata', 'report', 'dashboard']) { await p.evaluate((x) => switchTab(x), s); await p.waitForTimeout(250); }
  c('nessun errore JS dopo un giro per le altre schede e il ritorno in Andamento', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
await caso('11. archivio vuoto: la schermata si disegna lo stesso', async () => {
  const { p, ctx } = await apri({ w: 390, semina: '' });
  const t = await testo(p);
  const r = await p.evaluate(() => {
    const bl = window.__blocchiNuovi();
    return { record: !!bl.record, fasce: !!bl.fasce, verdetto: !!bl.verdetto,
             vuoto: document.getElementById('main-container').innerText.trim().length };
  });
  c('la schermata non resta vuota', r.vuoto > 100 && /Andamento/.test(t), r.vuoto);
  c('niente blocco dei record: non c\'e\' niente da premiare', r.record === false, r);
  c('niente verdetto: non c\'e\' un anno prima da confrontare', r.verdetto === false, r);
  c('il blocco delle fasce c\'e\', e dice «Nessuna corsa registrata in questo anno»',
    r.fasce === true && t.includes('Nessuna corsa registrata in questo anno'), t.slice(t.indexOf('A CHE ORA'), t.indexOf('A CHE ORA') + 200));
  c('la riga che dice da dove viene l\'ora c\'e\' anche con l\'archivio vuoto', t.includes(RIGA_ORA));
  c('«Corse a giornata —», non uno zero inventato', /CORSE A GIORNATA\s+—/.test(t), t.slice(t.indexOf('CORSE A GIORNATA'), t.indexOf('CORSE A GIORNATA') + 40));
  c('nessun NaN, Infinity, undefined a video', !marci(t).length, marci(t));
  c('nessun errore JS', !p.errori.length, p.errori);
  await ctx.close();
});

// ==================================================================
// 12. IL DISEGNO. A 320 e 390 punti, di giorno e al buio.
for (const [w, tema] of [[320, 'chiaro'], [390, 'chiaro'], [768, 'chiaro'], [1280, 'chiaro'], [320, 'scuro'], [390, 'scuro'], [1280, 'scuro']]) {
  await caso(`12. il disegno a ${w} px ${tema === 'scuro' ? 'al buio' : 'di giorno'}`, async () => {
    const { p, ctx } = await apri({ w, tema, semina: TRE_ANNI });
    const r = await p.evaluate(() => {
      const bl = window.__blocchiNuovi();
      const cassa = document.getElementById('main-container');
      const W = document.documentElement.clientWidth;
      const nomi = Object.keys(bl).filter(k => bl[k]);
      const fuori = [], tagliati = [], bassi = [], deboli = [];
      const coloriFuori = new Set();
      let misurate = 0, minFuori = 99;
      cassa.querySelectorAll('*').forEach(e => {
        const st = getComputedStyle(e);
        if (st.display === 'none' || st.visibility === 'hidden') return;
        const q = e.getBoundingClientRect();
        const k = nomi.find(n => bl[n].contains(e));
        // Il contrasto si misura sul fondo vero, risalendo i genitori:
        // la maggior parte di questi testi sta su un fondo trasparente.
        let cr = null, col = null;
        if (!e.children.length && (e.textContent || '').trim() && q.width >= 2 && q.height >= 2) {
          col = window.__rgb(st.color);
          if (col && col.a >= 0.2) {
            const fondo = window.__fondoDi(e);
            cr = window.__contrasto(window.__sopra(col, fondo), fondo);
          }
        }
        if (!k) {
          // Quello che sta FUORI dai blocchi nuovi serve da paragone: i
          // grigi dell'app sono quelli, in tutte le schermate.
          if (cr !== null) { coloriFuori.add(st.color); if (cr < minFuori) minFuori = cr; }
          return;
        }
        if (q.width && (q.right > W + 1 || q.left < -1)) fuori.push(k + ': ' + e.tagName + '.' + String(e.className).slice(0, 40));
        // Testo tagliato: la scatola e' piu' stretta del suo contenuto e
        // quello che avanza e' nascosto.
        if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(st.overflowX) && (e.textContent || '').trim())
          tagliati.push(k + ': «' + e.textContent.trim().slice(0, 30) + '»');
        if (e.tagName === 'BUTTON' && q.height > 0 && q.height < 44)
          bassi.push(k + ': «' + e.innerText.trim().slice(0, 24) + '» ' + Math.round(q.height));
        if (cr !== null) {
          misurate++;
          if (cr < 4.5) deboli.push({ dove: k, testo: (e.textContent || '').trim().slice(0, 26), c: +cr.toFixed(2), colore: st.color, nuovo: !coloriFuori.has(st.color) });
        }
      });
      // I colori raccolti fuori si completano dopo il giro (l'ordine del DOM
      // non garantisce che il paragone sia gia' passato).
      deboli.forEach(d => { d.nuovo = !coloriFuori.has(d.colore); });
      return { nomi, fuori, tagliati, bassi, deboli, misurate,
               minFuori: minFuori === 99 ? null : +minFuori.toFixed(2),
               sbordo: document.documentElement.scrollWidth - W };
    });
    c(`i quattro blocchi nuovi ci sono tutti (${r.nomi.join(', ')})`, r.nomi.length === 4, r.nomi);
    c('niente esce dallo schermo', r.sbordo <= 0 && r.fuori.length === 0, { sbordo: r.sbordo, fuori: r.fuori });
    c('niente testo tagliato nei blocchi nuovi', r.tagliati.length === 0, r.tagliati);
    c('i tasti nuovi sono alti almeno 44 punti', r.bassi.length === 0, r.bassi);
    if (tema === 'scuro') {
      // Al buio la soglia e' quella vera: 4,5 su ogni scritta dei blocchi
      // nuovi, titoli e righe di spiegazione comprese.
      c(`al buio ogni scritta dei blocchi nuovi ha contrasto 4,5 o piu' (${r.misurate} misurate)`, r.deboli.length === 0, r.deboli);
    } else {
      // Di giorno i grigi dell'app (text-gray-400 e text-gray-500, cioe' il
      // «tenue» del tema) stanno sotto il 4,5 in TUTTA l'applicazione, dai
      // riepiloghi del giorno e del mese in giu': non e' una cosa che nasce
      // qui, e deciderla e' una scelta di tutta l'interfaccia. Quello che si
      // controlla qui e' che i blocchi nuovi non abbiano inventato un grigio
      // ancora piu' chiaro di quelli che l'app usa gia' altrove.
      const inventati = r.deboli.filter(d => d.nuovo);
      c(`nessun grigio nuovo, piu' debole di quelli che l'app usa gia' altrove (${r.misurate} misurate, la piu' debole fuori dai blocchi nuovi e' ${r.minFuori})`,
        inventati.length === 0, inventati);
      console.log(`      (di giorno le scritte sotto 4,5 nei blocchi nuovi sono ${r.deboli.length}, tutte con i grigi standard dell'app: ${[...new Set(r.deboli.map(d => d.colore))].join(', ')})`);
    }
    c('nessun errore JS', !p.errori.length, p.errori);
    await ctx.close();
  });
}

console.log(`\n${ok} controlli passati` + (ko.length ? `  *** ${ko.length} FALLITI: ${ko.join(' | ')} ***` : ''));
await b.close();
