// Nei corrispettivi anche i giorni senza incassi (versione 188).
// Il registro dei corrispettivi ha una riga per giorno: ricopiando dalla
// tabella che saltava i festivi si sbagliava riga. Adesso ci sono tutti i
// giorni fino a oggi, dal primo giorno di lavoro registrato; quelli vuoti in
// grigio col motivo (il turno di riposo segnato, o «Nessun incasso»). Anche
// coi tasti dei metodi, e anche nel .csv, con il motivo in una colonna «Note»
// in fondo. I totali non cambiano.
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

let storte = 0;
const ok = (bene, nome, dettaglio = '') => {
  if (!bene) storte++;
  console.log(`  ${bene ? 'ok ' : '***'} ${nome}${dettaglio && !bene ? '  -> ' + dettaglio : ''}`);
};

// L'attivita' comincia il 22 ottobre 2025, come quella vera. A novembre:
// lavoro tutti i giorni tranne il 6 (Recupero festivo), il 22 e 23 (Festivo),
// il 12 (Fermo macchina, scritto a mano) e il 28, che non ha niente. Il 15
// c'e' un turno ma nessun incasso. A dicembre si lavora fino al 10; oggi e' l'11.
function semina() {
  const r = [], t = [];
  const riposi = { '2025-11-06': 'Recupero festivo', '2025-11-22': 'Festivo', '2025-11-23': 'Festivo', '2025-11-12': 'Fermo macchina' };
  const giorni = [];
  for (let g = 22; g <= 31; g++) giorni.push(`2025-10-${g}`);
  for (let g = 1; g <= 30; g++) giorni.push(`2025-11-${String(g).padStart(2, '0')}`);
  for (let g = 1; g <= 10; g++) giorni.push(`2025-12-${String(g).padStart(2, '0')}`);
  giorni.forEach((d, i) => {
    if (riposi[d]) { t.push({ id: 't' + i, data: d, turno: riposi[d], inizio: '', fine: '', ore: 0, lavorato: false }); return; }
    if (d === '2025-11-28') return;
    t.push({ id: 't' + i, data: d, turno: 'Le otto (8:00 - 20:00)', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true });
    if (d === '2025-11-15') return;
    r.push({ id: `c${i}a`, data: d, tipo: 'ENTRATA', categoria: 'Corsa #1', metodo: 'Contanti', importo: 100 });
    if (i % 2) r.push({ id: `c${i}b`, data: d, tipo: 'ENTRATA', categoria: 'Corsa #2', metodo: 'WeTaxi', importo: 20 });
  });
  // il 5 novembre: un turno di lavoro e un riposo, nessun incasso
  t.push({ id: 'doppio', data: '2025-11-05', turno: 'Festivo', inizio: '', fine: '', ore: 0, lavorato: false });
  r.splice(r.findIndex(x => x.data === '2025-11-05'), 1);
  // il 2 novembre: segnato riposo, ma con un incasso (riga normale)
  t.push({ id: 'riposo2', data: '2025-11-02', turno: 'Festivo', inizio: '', fine: '', ore: 0, lavorato: false });
  t.splice(t.findIndex(x => x.data === '2025-11-02' && x.lavorato), 1);
  // il 9 novembre: un incasso in piu' con la data scritta senza lo zero
  r.push({ id: 'storta', data: '2025-11-9', tipo: 'ENTRATA', categoria: 'Corsa #9', metodo: 'Contanti', importo: 33 });
  localStorage.setItem('taxi_records', JSON.stringify(r));
  localStorage.setItem('taxi_shifts', JSON.stringify(t));
  localStorage.setItem('taxi_apri_corrisp', '1');
}

const b = await chromium.launch();
for (const [w, h] of [[320, 568], [390, 844], [1280, 800]]) {
  console.log(`\n  ${w} x ${h}`);
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768,
                                   locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  const errori = []; p.on('pageerror', e => errori.push(String(e)));
  await p.clock.setFixedTime(new Date('2025-12-11T12:00:00+01:00'));
  await p.addInitScript(`(${semina.toString()})()`);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  const apri = (ym, metodo) => p.evaluate(([ym, metodo]) => {
    switchTab('dashboard'); cambiaPeriodoDash('mese'); setDashMese(ym); cambiaMetodoCorrispettivi(metodo);
  }, [ym, metodo]);
  const tabella = () => p.evaluate(() => {
    const t = [...document.querySelectorAll('details table')].find(x => /corrispettivi/i.test(x.closest('details').innerText));
    if (!t) return null;
    const righe = [...t.querySelectorAll('tbody tr')].map(tr => ({
      vuota: tr.hasAttribute('data-giorno-vuoto'),
      celle: [...tr.querySelectorAll('td')].map(x => x.innerText.replace(/\s+/g, ' ').trim()) }));
    const piede = [...t.querySelectorAll('tfoot td')].map(x => x.innerText.trim());
    const nota = (t.closest('details').innerText.match(/In grigio[^\n]*/) || [''])[0];
    return { righe, piede, nota, sborda: document.documentElement.scrollWidth > window.innerWidth };
  });

  await apri('2025-11', 'ALL');
  await p.waitForTimeout(300);
  let t = await tabella();
  ok(!!t, 'novembre: la tabella c\'e\'');
  if (t) {
    ok(t.righe.length === 31, 'ci sono tutti i 30 giorni di novembre, piu\' la riga della data storta', String(t.righe.length));
    const g5 = t.righe.find(r => r.celle[0].startsWith('05/11'));
    ok(g5?.vuota && /^Nessun incasso$/.test(g5.celle[1]), 'il 5 (lavoro + riposo, niente corse): «Nessun incasso», non il riposo', JSON.stringify(g5));
    const g2 = t.righe.find(r => r.celle[0].startsWith('02/11'));
    ok(g2 && !g2.vuota && /100,00/.test(g2.celle.join(' ')), 'il 2 (riposo ma con incasso): riga normale', JSON.stringify(g2));
    const storta = t.righe.filter(r => r.celle[0].startsWith('09/11'));
    ok(storta.length === 2 && storta.some(r => /33,00/.test(r.celle.join(' '))), 'l\'incasso con la data «2025-11-9» ha la sua riga', JSON.stringify(storta));
    const somma = t.righe.filter(r => !r.vuota).reduce((a, r) => a + parseFloat(r.celle[r.celle.length - 1].replace(/[^\d,]/g, '').replace(',', '.')), 0);
    const totale = parseFloat(t.piede[t.piede.length - 1].replace(/[^\d,]/g, '').replace(',', '.'));
    ok(Math.abs(somma - totale) < 0.001, 'le righe sommano il totale in fondo', `${somma} / ${totale}`);
    const giorno = (g) => t.righe.find(r => r.celle[0].startsWith(String(g).padStart(2, '0') + '/11'));
    ok(giorno(6)?.vuota && /Recupero festivo · nessun incasso/.test(giorno(6).celle[1]), 'il 6: «Recupero festivo · nessun incasso»', JSON.stringify(giorno(6)));
    ok(giorno(22)?.vuota && /Festivo/.test(giorno(22).celle[1]) && giorno(23)?.vuota, 'il 22 e il 23: Festivo');
    ok(giorno(12)?.vuota && /Fermo macchina/.test(giorno(12).celle[1]), 'il 12: «Fermo macchina», il nome scritto sul turno');
    ok(giorno(15)?.vuota && /^Nessun incasso$/.test(giorno(15).celle[1]), 'il 15 (turno senza incassi): «Nessun incasso»', JSON.stringify(giorno(15)));
    ok(giorno(28)?.vuota && /^Nessun incasso$/.test(giorno(28).celle[1]), 'il 28 (niente di segnato): «Nessun incasso»');
    ok(!giorno(1).vuota && /100,00/.test(giorno(1).celle.join(' ')), 'il 1° resta una riga normale con l\'incasso');
    const ordine = t.righe.map(r => parseInt(r.celle[0], 10));
    ok(ordine.every((g, i) => i === 0 || g >= ordine[i - 1]) && [...new Set(ordine)].length === 30,
       'nell\'ordine del registro, dal 1° al 30', JSON.stringify(ordine));
    ok(/In grigio i giorni senza incassi \(7\)/.test(t.nota), 'sotto: «In grigio i giorni senza incassi (7)»', t.nota);
    ok(!t.sborda, 'niente sborda di lato');
  }
  const conti = await p.evaluate(() => { const c = corrispettiviMese('2025-11'); return { tot: c.totali.tot, n: c.totali.n, righe: c.righe.length }; });
  ok(conti.tot === 23 * 100 + 11 * 20 + 33 && conti.righe === 24, 'i totali non cambiano: contano solo i giorni con incassi', JSON.stringify(conti));

  // la colonna ferma di un giorno vuoto ha il colore della sua riga, al chiaro e al buio
  for (const tema of ['chiaro', 'scuro']) {
    const col = await p.evaluate((tema) => {
      document.documentElement.setAttribute('data-tema', tema);
      const tr = document.querySelector('tr[data-giorno-vuoto]');
      return { riga: getComputedStyle(tr).backgroundColor, giorno: getComputedStyle(tr.children[0]).backgroundColor };
    }, tema);
    ok(col.riga === col.giorno, `al ${tema}: la colonna del giorno ha il colore della riga`, JSON.stringify(col));
  }
  await p.evaluate(() => document.documentElement.removeAttribute('data-tema'));

  // con un tasto: sempre tutti i giorni
  await apri('2025-11', 'WeTaxi');
  await p.waitForTimeout(300);
  t = await tabella();
  ok(t && t.righe.length === 31, 'col tasto WeTaxi ci sono ancora tutti i giorni', t && String(t.righe.length));
  if (t) {
    const g1 = t.righe.find(r => r.celle[0].startsWith('01/11'));
    ok(g1 && !g1.vuota && /0,00/.test(g1.celle[1]), 'un giorno lavorato senza WeTaxi: 0,00', JSON.stringify(g1));
    ok(t.righe.filter(r => r.vuota).length === 7, 'e i 7 giorni vuoti in grigio');
  }
  await apri('2025-11', 'FatturaTT');
  await p.waitForTimeout(300);
  t = await tabella();
  ok(t && t.righe.length === 31, 'anche col tasto «Fattura Taxi Torino»', t && String(t.righe.length));

  // il mese in corso: fino a oggi, non oltre
  await apri('2025-12', 'ALL');
  await p.waitForTimeout(300);
  t = await tabella();
  ok(t && t.righe.length === 11 && t.righe[10].vuota && /Oggi, ancora nessun incasso/.test(t.righe[10].celle[1]),
     'dicembre: dal 1° all\'11, oggi «Oggi, ancora nessun incasso», non i giorni che verranno',
     t && JSON.stringify(t.righe.map(r => r.celle[0].slice(0, 5))));
  // il primo mese: dal giorno in cui comincia l'attivita'
  await apri('2025-10', 'ALL');
  await p.waitForTimeout(300);
  t = await tabella();
  ok(t && t.righe.length === 10 && t.righe[0].celle[0].startsWith('22/10'), 'ottobre: si parte dal 22, il primo giorno di lavoro',
     t && JSON.stringify(t.righe.map(r => r.celle[0].slice(0, 5))));

  // il .csv
  const csv = await p.evaluate(async () => {
    let testo = ''; const vero = window.scaricaFile;
    window.scaricaFile = async (blob) => { testo = await blob.text(); };
    scaricaCorrispettivi('2025-11'); await new Promise(r => setTimeout(r, 100));
    window.scaricaFile = vero; return testo;
  });
  const righe = csv.replace(/^﻿/, '').split('\r\n').map(r => r.split(';').map(v => v.replace(/^"|"$/g, '')));
  ok(righe[0][righe[0].length - 1] === 'Note', 'nel .csv la colonna «Note» sta in fondo', JSON.stringify(righe[0]));
  ok(righe.length === 33, 'una riga per giorno (30, piu\' la data storta), l\'intestazione e il totale', String(righe.length));
  const r6 = righe.find(r => r[0] === '06/11/2025');
  ok(r6 && r6[1] === '0,00' && r6[r6.length - 1] === 'Recupero festivo', 'il 6: zero e «Recupero festivo»', JSON.stringify(r6));
  const tot = righe[righe.length - 1];
  ok(tot[0] === 'TOTALE' && tot.includes('2553,00') && tot[tot.length - 1] === '', 'il totale resta quello: 2.553,00', JSON.stringify(tot));
  ok(errori.length === 0, 'nessun errore JS', errori.join(' | '));
  await ctx.close();
}

// un mese senza nessun incasso resta come prima: la frase, non una tabella di righe grigie
{
  console.log('\n  mese senza incassi');
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  await ctx.route(/^https?:\/\//, r => r.abort());
  const p = await ctx.newPage();
  await p.clock.setFixedTime(new Date('2025-12-11T12:00:00+01:00'));
  await p.addInitScript(`(${semina.toString()})()`);
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  const testo = await p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('mese'); setDashMese('2025-09');
    return document.getElementById('main-container').innerText; });
  ok(/Nessun incasso registrato in Settembre 2025/.test(testo), 'settembre 2025: «Nessun incasso registrato»');
  await ctx.close();
}
await b.close();
console.log(`\n  ${storte === 0 ? 'TUTTO BENE' : storte + ' COSE NON TORNANO'}`);
process.exit(storte ? 1 : 0);
