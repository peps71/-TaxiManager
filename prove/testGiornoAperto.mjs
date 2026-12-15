// IL GIORNO APERTO NEL CALENDARIO SI VEDE (versione 195)
// Il titolare: «quando devo inserire il turno tocco il giorno, ma non e'
// chiaro se e' aperto: non si evidenzia e devo scorrere in basso per vedere».
// Il giorno aperto aveva un anello grigio scuro che al buio spariva, e su
// oggi lo copriva l'anello giallo. Questa prova difende:
//  - nessun giorno aperto: sotto la griglia «Tocca un giorno per segnarci il
//    turno», nessun giorno spento;
//  - toccato un giorno: lui solo con il contorno (giorno-aperto,
//    aria-current), gli altri spenti, la riga «Martedì 15 è aperto» subito
//    sotto la griglia che porta alla scheda; il contorno ha il colore dei
//    titoli, ben diverso dal fondo, al chiaro e al buio;
//  - su oggi restano tutti e due: anello giallo e contorno;
//  - ritoccato: si chiude e tutto torna come prima;
//  - spostando un turno nessun giorno si spegne (si deve poter scegliere);
//  - 320, 390 e 1280 px senza sbordi, nessun errore.
// Chromium non e' Safari: outline e opacity ci sono da sempre anche li', ma il
// disegno va guardato sul telefono.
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
  else { ko.push(nome); console.log('  *** ' + nome + (dettaglio !== undefined ? '  -> ' + JSON.stringify(dettaglio).slice(0, 300) : '') + ' ***'); }
};
const caso = async (titolo, fn) => {
  console.log('--- ' + titolo + ' ---');
  try { await fn(); }
  catch (e) { ko.push(titolo + ' (interrotto)'); console.log('  *** il caso si e\' interrotto: ' + String(e.message || e).split('\n')[0] + ' ***'); }
};

const OGGI = '2026-12-15';
function dati() {
  const sh = [], rec = [];
  for (let d = 1; d <= 15; d++) {
    const iso = '2026-12-' + String(d).padStart(2, '0');
    if ([5, 6, 11].includes(d)) sh.push({ id: 'r' + d, data: iso, turno: 'Festivo', inizio: '', fine: '', ore: 0, lavorato: false });
    else {
      sh.push({ id: 't' + d, data: iso, turno: 'Le otto', inizio: '08:00', fine: '20:00', ore: 12, lavorato: true });
      if (d < 15) rec.push({ id: 'e' + d, data: iso, tipo: 'ENTRATA', categoria: 'Corsa', metodo: 'POS', importo: 300 + d, ora: '10:00' });
    }
  }
  return { sh, rec };
}

const b = await chromium.launch();
async function apri(w, tema) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, locale: 'it-IT', timezoneId: 'Europe/Rome' });
  const p = await ctx.newPage();
  p.errori = []; p.on('pageerror', e => p.errori.push(String(e.message || e)));
  await p.clock.setFixedTime(new Date(OGGI + 'T05:00:00Z'));
  await p.goto(APP);
  await p.evaluate(({ tema, d }) => {
    localStorage.clear();
    localStorage.setItem('taxi_voci_fisse_avviato', 'si');
    localStorage.setItem('taxi_tema', tema);
    localStorage.setItem('taxi_shifts', JSON.stringify(d.sh));
    localStorage.setItem('taxi_records', JSON.stringify(d.rec));
  }, { tema, d: dati() });
  await p.goto(APP);
  await p.waitForFunction(() => typeof window.switchTab === 'function');
  await p.evaluate(() => { switchTab('giornata'); window.vistaGiornata = 'calendario'; renderContent(); });
  await p.waitForTimeout(200);
  return { p, ctx };
}
const stato = (p) => p.evaluate(() => {
  const celle = [...document.querySelectorAll('button[onclick^="toccaGiornoCalendario"]')].filter(x => x.closest('.grid'));
  const aperta = celle.find(x => x.classList.contains('giorno-aperto'));
  const st = aperta ? getComputedStyle(aperta) : null;
  return {
    celle: celle.length,
    aperte: celle.filter(x => x.classList.contains('giorno-aperto')).length,
    spente: celle.filter(x => x.classList.contains('giorno-spento')).length,
    current: celle.filter(x => x.getAttribute('aria-current') === 'true').map(x => x.getAttribute('onclick')),
    outline: st ? { stile: st.outlineStyle, spessore: st.outlineWidth, colore: st.outlineColor } : null,
    // Non basta la classe: si guarda che il giallo si DISEGNI (la revisione
    // aveva visto l'ombra del contorno cancellarlo).
    anelloGiallo: aperta ? (aperta.classList.contains('ring-yellow-500') && /rgb\(234, 179, 8\)/.test(st.boxShadow)) : null,
    ombra: st ? st.boxShadow : null,
    fondo: getComputedStyle(document.body).backgroundColor,
    testo: document.getElementById('main-container').innerText,
    sborda: document.documentElement.scrollWidth > window.innerWidth + 1
  };
});
// Luminanza relativa per il contrasto fra contorno e fondo della pagina.
const lum = (rgb) => {
  const [r, g, bb] = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * bb;
};
const contrasto = (a, bb) => { const [x, y] = [lum(a), lum(bb)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

for (const tema of ['chiaro', 'scuro']) {
  for (const w of [320, 390, 1280]) {
    await caso(`${w} px, ${tema}`, async () => {
      const { p, ctx } = await apri(w, tema);
      let s = await stato(p);
      c('31 giorni nella griglia', s.celle === 31, s.celle);
      c('chiuso: nessun giorno aperto ne\' spento', s.aperte === 0 && s.spente === 0, s);
      c('chiuso: «Tocca un giorno per segnarci il turno.»', s.testo.includes('Tocca un giorno per segnarci il turno.'));

      await p.evaluate((d) => toccaGiornoCalendario(d), OGGI);
      await p.waitForTimeout(150);
      s = await stato(p);
      c('aperto oggi: un giorno solo col contorno', s.aperte === 1 && s.current.length === 1 && s.current[0].includes(OGGI), s.current);
      c('gli altri 30 spenti', s.spente === 30, s.spente);
      c('contorno pieno di 3 punti', s.outline && s.outline.stile === 'solid' && s.outline.spessore === '3px', s.outline);
      const k = s.outline ? contrasto(s.outline.colore, s.fondo) : 0;
      c(`contorno ben distinto dal fondo (contrasto ${k.toFixed(1)} >= 7)`, k >= 7, { colore: s.outline && s.outline.colore, fondo: s.fondo });
      c('su oggi resta anche l\'anello giallo, disegnato', s.anelloGiallo === true, s.ombra);
      c('la riga sotto la griglia: «Martedì 15 è aperto»', /Martedì 15 è aperto: scegli il turno qui sotto/i.test(s.testo), s.testo.match(/.{0,40}è aperto.{0,40}/));
      c('e «Tocca di nuovo il giorno per chiuderlo.»', s.testo.includes('Tocca di nuovo il giorno per chiuderlo.'));
      c('niente «Tocca un giorno per segnarci il turno»', !s.testo.includes('Tocca un giorno per segnarci il turno'));
      c('niente sborda', !s.sborda);

      // La riga porta alla scheda
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator('button[onclick="vaiAlPannelloGiorno()"]').click();
      await p.waitForTimeout(700);
      const top = await p.evaluate(() => document.getElementById('pannello-giorno').getBoundingClientRect().top);
      c('toccata la riga, la scheda del giorno e\' sullo schermo', top >= -2 && top < 900 * 0.6, top);
      const alta = await p.locator('button[onclick="vaiAlPannelloGiorno()"]').boundingBox();
      c('la riga e\' alta almeno 44 punti', alta && alta.height >= 44, alta);

      // Un altro giorno
      await p.evaluate(() => toccaGiornoCalendario('2026-12-03'));
      await p.waitForTimeout(150);
      s = await stato(p);
      c('aperto il 3: e\' lui quello col contorno', s.aperte === 1 && s.current[0].includes('2026-12-03'), s.current);
      c('riga «Giovedì 3 è aperto»', /Giovedì 3 è aperto/i.test(s.testo));

      // Ritoccato: si chiude
      await p.evaluate(() => toccaGiornoCalendario('2026-12-03'));
      await p.waitForTimeout(150);
      s = await stato(p);
      c('ritoccato: chiuso, nessuno spento', s.aperte === 0 && s.spente === 0, s);
      c('torna «Tocca un giorno…»', s.testo.includes('Tocca un giorno per segnarci il turno.'));

      // Spostamento: si sceglie fra tutti, nessuno spento
      await p.evaluate(() => toccaGiornoCalendario('2026-12-03'));
      await p.evaluate(() => iniziaSpostamento('t3'));
      await p.waitForTimeout(150);
      s = await stato(p);
      c('spostando un turno nessun giorno e\' spento', s.spente === 0, s.spente);
      c('e la riga del giorno aperto non c\'e\'', !/è aperto: scegli il turno/.test(s.testo));
      await p.evaluate(() => annullaSpostamento());

      c('nessun errore', p.errori.length === 0, p.errori);
      await ctx.close();
    });
  }
}

await b.close();
console.log(`\ngiorno aperto nel calendario: ${ok} ok, ${ko.length} da guardare${ko.length ? ' ***' : ''}`);
if (ko.length) { ko.forEach(x => console.log('  *** ' + x)); console.log('\n  *** QUALCOSA NON TORNA ***'); }
else console.log('\n  TUTTO BENE');
process.exit(ko.length ? 1 : 0);
