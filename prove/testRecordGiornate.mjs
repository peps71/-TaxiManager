// GIORNATA MIGLIORE E PEGGIORE, E GLI ANNI A CONFRONTO (versione 193)
// Dalla versione 194 anche il MESE migliore e peggiore: il mese in corso
// non gareggia, entra a mese chiuso (casi in fondo).
// Due difetti trovati dalla revisione della v192, e una richiesta del
// titolare:
//
//  1. Con due turni nello stesso giorno la giornata migliore/peggiore
//     prendeva solo l'ultimo: «Mattina» da 6 ore e «Notte» da 4 con 30 €
//     scriveva «Notte · 7,50 €/ora», quando le ore erano 10 e il €/h 3,00.
//     Adesso le ore sono la somma e i turni si nominano tutti.
//  2. «Gli anni a confronto» mostrava l'anno prossimo - basta un turno gia'
//     segnato a gennaio - come «2027 · 0,00 € · ▼ -100,0% sul 2026». Adesso
//     l'elenco si ferma all'anno in corso; il 2027 resta apribile.
//  3. La richiesta: nella gara della migliore e della peggiore entra solo
//     la giornata col turno FINITO. Oggi entra quando il turno e' chiuso
//     (anche prima dell'orario, se le ore scritte a mano sono gia' passate);
//     la notte cominciata ieri sera aspetta la sua fine; oggi senza turno
//     registrato aspetta domani.
//
// L'orologio e' fermo al 14/12/2026, ora di Roma, a ore diverse a seconda
// del caso. Chromium non e' Safari: il disegno va guardato anche sul telefono.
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

const OGGI = '2026-12-14';
// Ora di Roma -> istante: a dicembre Roma e' UTC+1.
const alle = (giorno, hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(...giorno.split('-').map((x, i) => i === 1 ? Number(x) - 1 : Number(x)), h - 1, m));
};

const turno = (tur, d, nome, inizio, fine, ore) => tur.push({ id: 't' + tur.length, data: d, turno: nome, inizio, fine, ore, lavorato: true, kmTot: 100 });
const corsa = (rec, d, importo) => rec.push({ id: 'e' + rec.length, data: d, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo, ora: '10:00' });
const spesa = (rec, d, importo) => rec.push({ id: 's' + rec.length, data: d, tipo: 'USCITA', categoria: 'Carburante', metodo: 'Contanti', importo, ora: '10:00' });

// L'archivio di base: tre giornate passate, una delle quali a due turni.
function base() {
  const rec = [], tur = [];
  turno(tur, '2026-12-10', 'Le otto', '08:00', '20:00', 12); corsa(rec, '2026-12-10', 100);
  turno(tur, '2026-12-11', 'Le otto', '08:00', '20:00', 12); corsa(rec, '2026-12-11', 300);
  // Due turni nello stesso giorno: 6 + 4 ore, 30 € -> 3,00 €/ora
  turno(tur, '2026-12-12', 'Mattina', '06:00', '12:00', 6);
  turno(tur, '2026-12-12', 'Notte', '20:00', '00:00', 4);
  corsa(rec, '2026-12-12', 20); corsa(rec, '2026-12-12', 10);
  return { rec, tur };
}

const b = await chromium.launch();

async function apri({ ora, dati, w = 390, tema = 'chiaro' }) {
  const ctx = await b.newContext({ viewport: { width: w, height: 1000 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  await p.clock.setFixedTime(ora);
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.goto(APP);
  await p.evaluate(({ tema, dati }) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', tema);
    localStorage.setItem('taxi_incasso_visibile', 'si');
    localStorage.setItem('taxi_records', JSON.stringify(dati.rec));
    localStorage.setItem('taxi_shifts', JSON.stringify(dati.tur));
  }, { tema, dati });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => cambiaAnno('2026'));
  await p.waitForTimeout(100);
  return { p, ctx };
}
const record = (p) => p.evaluate(() => {
  const r = statsRendimento();
  const g = (x) => x ? { data: x.data, tot: x.tot, turno: x.turno, ore: x.ore } : null;
  return { migliore: g(r.giornoRecord), peggiore: g(r.giornoPeggiore), n: r.giornateLavorate, aperte: r.giornateAperte };
});
const apriAnno = (p) => p.evaluate(() => { switchTab('dashboard'); cambiaPeriodoDash('anno'); });
const testo = (p) => p.evaluate(() => document.getElementById('main-container').innerText.replace(/[\u00a0\u202f]/g, ' '));

// ==================================================================
await caso('due turni nello stesso giorno: ore sommate, turni nominati', async () => {
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: base() });
  const r = await record(p);
  c('la peggiore e\' il 12/12', r.peggiore && r.peggiore.data === '2026-12-12', r);
  c('con tutti e due i turni', r.peggiore && r.peggiore.turno === 'Mattina + Notte', r.peggiore);
  c('e le ore sommate: 10', r.peggiore && r.peggiore.ore === 10, r.peggiore);
  c('la migliore e\' l\'11/12 con un turno solo, come prima', r.migliore && r.migliore.data === '2026-12-11' && r.migliore.turno === 'Le otto' && r.migliore.ore === 12, r.migliore);
  await apriAnno(p);
  const t = await testo(p);
  c('a video «Mattina + Notte · 3,00 €/ora»', /Mattina \+ Notte · 3,00 €\/ora/.test(t), t.match(/Giornata peggiore[\s\S]{0,120}/));
  c('niente «Notte · 7,50 €/ora» di prima', !/7,50 €\/ora/.test(t));
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});

await caso('oggi col turno in corso non entra; a turno finito si', async () => {
  const d = base();
  turno(d.tur, OGGI, 'Le otto', '08:00', '20:00', 12); corsa(d.rec, OGGI, 5);
  {
    const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: d });
    const r = await record(p);
    c('alle 10: la peggiore resta il 12/12', r.peggiore && r.peggiore.data === '2026-12-12', r);
    c('tre giornate in gara, una aperta', r.n === 3 && r.aperte === 1, r);
    await apriAnno(p);
    const t = await testo(p);
    c('la nota lo dice', /delle 3 giornate[\s\S]{0,120}Le giornate non ancora finite entrano a turno chiuso\./.test(t), t.match(/Confronto sugli[\s\S]{0,160}/));
    c('nessun errore', p.errori.length === 0, p.errori);
    await ctx.close();
  }
  {
    const { p, ctx } = await apri({ ora: alle(OGGI, '20:00'), dati: d });
    const r = await record(p);
    c('alle 20, turno finito: la peggiore e\' oggi', r.peggiore && r.peggiore.data === OGGI, r);
    c('quattro giornate, nessuna aperta', r.n === 4 && r.aperte === 0, r);
    await apriAnno(p);
    const t = await testo(p);
    c('niente nota della giornata aperta', !/entrano a turno chiuso/.test(t));
    await ctx.close();
  }
});

await caso('ore scritte a mano: il turno smesso prima chiude la giornata', async () => {
  const d = base();
  // Uscito alle 10 invece che alle 20: 2 ore scritte a mano.
  turno(d.tur, OGGI, 'Le otto', '08:00', '20:00', 2); corsa(d.rec, OGGI, 5);
  const { p: p1, ctx: c1 } = await apri({ ora: alle(OGGI, '09:30'), dati: d });
  const r1 = await record(p1);
  c('alle 9:30 (1,5 ore su 2) e\' ancora aperta', r1.aperte === 1 && r1.peggiore.data === '2026-12-12', r1);
  await c1.close();
  const { p: p2, ctx: c2 } = await apri({ ora: alle(OGGI, '10:30'), dati: d });
  const r2 = await record(p2);
  c('alle 10:30, passate le 2 ore, e\' chiusa', r2.aperte === 0 && r2.peggiore.data === OGGI, r2);
  await c2.close();
});

await caso('la notte cominciata ieri aspetta la sua fine', async () => {
  const d = base();
  turno(d.tur, '2026-12-13', 'La notte', '22:00', '06:00', 8); corsa(d.rec, '2026-12-13', 7);
  const { p: p1, ctx: c1 } = await apri({ ora: alle(OGGI, '03:00'), dati: d });
  const r1 = await record(p1);
  c('alle 3 di notte il 13/12 e\' ancora aperto', r1.aperte === 1 && r1.peggiore.data === '2026-12-12', r1);
  await c1.close();
  const { p: p2, ctx: c2 } = await apri({ ora: alle(OGGI, '07:00'), dati: d });
  const r2 = await record(p2);
  c('alle 7, notte finita, il 13/12 entra (e\' la peggiore)', r2.aperte === 0 && r2.peggiore.data === '2026-12-13', r2);
  await c2.close();
});

await caso('oggi senza turno registrato aspetta domani', async () => {
  const d = base();
  corsa(d.rec, OGGI, 4);
  const { p, ctx } = await apri({ ora: alle(OGGI, '23:30'), dati: d });
  const r = await record(p);
  c('alle 23:30 oggi resta fuori', r.aperte === 1 && r.peggiore.data === '2026-12-12', r);
  await ctx.close();
  // Il giorno dopo la stessa giornata e' passata, ed entra.
  const { p: p2, ctx: c2 } = await apri({ ora: alle('2026-12-15', '09:00'), dati: d });
  const r2 = await record(p2);
  c('il 15/12 il 14 entra', r2.aperte === 0 && r2.peggiore.data === OGGI, r2);
  await c2.close();
});

await caso('solo la giornata di oggi, ancora aperta', async () => {
  const rec = [], tur = [];
  turno(tur, OGGI, 'Le otto', '08:00', '20:00', 12); corsa(rec, OGGI, 50);
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: { rec, tur } });
  const r = await record(p);
  c('nessuna migliore e nessuna peggiore', !r.migliore && !r.peggiore && r.aperte === 1, r);
  await apriAnno(p);
  const t = await testo(p);
  c('il riquadro spiega perche\'', /Le giornate non ancora finite entrano nel confronto a turno chiuso\./.test(t), t.match(/I record[\s\S]{0,300}/));
  c('niente «Nessuna giornata con incassi»', !/Nessuna giornata con incassi/.test(t));
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});

await caso('un incasso con la data di dopodomani resta fuori, e la nota non parla di oggi', async () => {
  const d = base();
  corsa(d.rec, '2026-12-16', 2);   // battuto con la data sbagliata
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: d });
  const r = await record(p);
  c('il 16/12 non e\' la peggiore', r.peggiore && r.peggiore.data === '2026-12-12' && r.aperte === 1, r);
  await apriAnno(p);
  const t = await testo(p);
  c('nessuna frase su «oggi»', !/giornata di oggi/i.test(t));
  const aStampa = await p.evaluate(() => [...document.querySelectorAll('.no-print')].some(e => /non ancora finite/.test(e.textContent)));
  c('la nota non va sul foglio stampato', aStampa);
  await ctx.close();
});

await caso('un anno passato: le giornate sono tutte finite', async () => {
  const rec = [], tur = [];
  turno(tur, '2025-06-01', 'Le otto', '08:00', '20:00', 12); corsa(rec, '2025-06-01', 80);
  turno(tur, '2025-06-02', 'Le otto', '08:00', '20:00', 12); corsa(rec, '2025-06-02', 40);
  corsa(rec, '2025-06-03', 60);   // senza turno: nel passato entra lo stesso
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: { rec, tur } });
  await p.evaluate(() => cambiaAnno('2025'));
  const r = await record(p);
  c('2025: tre giornate, nessuna aperta', r.n === 3 && r.aperte === 0, r);
  c('migliore 1/6, peggiore 2/6', r.migliore.data === '2025-06-01' && r.peggiore.data === '2025-06-02', r);
  await ctx.close();
});

// ==================================================================
await caso('gli anni a confronto si fermano all\'anno in corso', async () => {
  const d = base();
  corsa(d.rec, '2025-05-05', 200); turno(d.tur, '2025-05-05', 'Le otto', '08:00', '20:00', 12);
  // Gia' in calendario e gia' pagato per gennaio:
  turno(d.tur, '2027-01-05', 'Le otto', '08:00', '20:00', 12);
  spesa(d.rec, '2027-01-10', 300);
  for (const w of [320, 390, 1280]) {
    for (const tema of ['chiaro', 'scuro']) {
      const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: d, w, tema });
      const anni = await p.evaluate(() => confrontoAnni().anni.map(x => x.anno));
      c(`${w}px ${tema}: elenco 2025, 2026`, JSON.stringify(anni) === '["2025","2026"]', anni);
      await apriAnno(p);
      const t = await testo(p);
      c(`${w}px ${tema}: nessun «-100,0%» e nessun 2027 inventato`, !/-100,0%/.test(t) && !/2027 *\n?[^\n]*0,00 €/.test(t), t.match(/2027[\s\S]{0,80}/));
      const sborda = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      c(`${w}px ${tema}: niente sborda`, !sborda);
      c(`${w}px ${tema}: nessun errore`, p.errori.length === 0, p.errori);
      if (w === 390 && tema === 'chiaro') {
        const ha2027 = await p.evaluate(() => serieAnni().some(x => x.anno === '2027'));
        c('il 2027 resta fra gli anni da aprire', ha2027);
        await p.evaluate(() => cambiaAnno('2027'));
        await p.waitForTimeout(100);
        c('aprirlo non da\' errori', p.errori.length === 0, p.errori);
      }
      await ctx.close();
    }
  }
});

// ==================================================================
// 194: IL MESE IN CORSO NON GAREGGIA
const mesi = (p) => p.evaluate(() => {
  const s = sintesiAnno();
  return { migliore: s.meseMigliore && s.meseMigliore.ym, peggiore: s.mesePeggiore && s.mesePeggiore.ym, aperti: s.mesiAperti, media: s.mediaMese };
});
function treMesi() {
  const rec = [], tur = [];
  corsa(rec, '2026-10-10', 500); turno(tur, '2026-10-10', 'Le otto', '08:00', '20:00', 12);
  corsa(rec, '2026-11-10', 300); turno(tur, '2026-11-10', 'Le otto', '08:00', '20:00', 12);
  // Dicembre a meta': poco, e sembrerebbe il peggiore
  corsa(rec, '2026-12-10', 50); turno(tur, '2026-12-10', 'Le otto', '08:00', '20:00', 12);
  return { rec, tur };
}
await caso('194: dicembre a meta\' non e\' il mese peggiore', async () => {
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: treMesi() });
  const m = await mesi(p);
  c('migliore ottobre, peggiore novembre', m.migliore === '2026-10' && m.peggiore === '2026-11', m);
  c('un mese aperto', m.aperti === 1, m);
  c('la media del mese resta su tutti e tre (850 / 3)', Math.abs(m.media - 850 / 3) < 1e-9, m);
  await apriAnno(p);
  const t = await testo(p);
  c('a video la nota sui mesi', /I mesi non ancora finiti entrano a mese chiuso\./.test(t), t.match(/Confronto sugli[\s\S]{0,200}/));
  const soloVideo = await p.evaluate(() => [...document.querySelectorAll('.no-print')].some(e => /mesi non ancora finiti/.test(e.textContent)));
  c('e non va in stampa', soloVideo);
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});
await caso('194: a gennaio dicembre e\' chiuso ed entra', async () => {
  const { p, ctx } = await apri({ ora: alle('2027-01-02', '10:00'), dati: treMesi() });
  await p.evaluate(() => cambiaAnno('2026')); await p.waitForTimeout(100);
  const m = await mesi(p);
  c('il 2/1 dicembre e\' il peggiore, nessuno aperto', m.peggiore === '2026-12' && m.aperti === 0, m);
  await ctx.close();
});
await caso('194: la notte del 30 novembre tiene aperto novembre fino alle 6', async () => {
  const rec = [], tur = [];
  corsa(rec, '2026-10-10', 500); turno(tur, '2026-10-10', 'Le otto', '08:00', '20:00', 12);
  corsa(rec, '2026-11-30', 20); turno(tur, '2026-11-30', 'La notte', '22:00', '06:00', 8);
  const { p: p1, ctx: c1 } = await apri({ ora: alle('2026-12-01', '03:00'), dati: { rec, tur } });
  const m1 = await mesi(p1);
  c('alle 3 del 1/12 novembre e\' ancora aperto', m1.aperti === 1 && m1.migliore === '2026-10' && !m1.peggiore, m1);
  await c1.close();
  const { p: p2, ctx: c2 } = await apri({ ora: alle('2026-12-01', '07:00'), dati: { rec, tur } });
  const m2 = await mesi(p2);
  c('alle 7 novembre entra ed e\' il peggiore', m2.aperti === 0 && m2.peggiore === '2026-11', m2);
  await c2.close();
});
await caso('194: solo il mese in corso', async () => {
  const rec = [], tur = [];
  corsa(rec, '2026-12-03', 90); turno(tur, '2026-12-03', 'Le otto', '08:00', '20:00', 12);
  corsa(rec, '2026-12-05', 40); turno(tur, '2026-12-05', 'Le otto', '08:00', '20:00', 12);
  const { p, ctx } = await apri({ ora: alle(OGGI, '10:00'), dati: { rec, tur } });
  await apriAnno(p);
  const t = await testo(p);
  c('il riquadro del mese spiega perche\'', /I mesi non ancora finiti entrano nel confronto a mese chiuso\./.test(t), t.match(/I RECORD[\s\S]{0,400}/i));
  c('le giornate (finite) ci sono lo stesso', /GIORNATA MIGLIORE/i.test(t));
  c('nessun errore', p.errori.length === 0, p.errori);
  await ctx.close();
});

await b.close();
console.log(`\nrecord delle giornate e anni a confronto: ${ok} ok, ${ko.length} da guardare${ko.length ? ' ***' : ''}`);
if (ko.length) { ko.forEach(x => console.log('  *** ' + x)); console.log('\n  *** QUALCOSA NON TORNA ***'); }
else console.log('\n  TUTTO BENE');
process.exit(ko.length ? 1 : 0);
