/* Fatture Taxi - service worker
   Cambia VERSIONE ogni volta che cambia l'app (insieme a VERSIONE in
   index.html): e' cosi' che il telefono capisce che c'e' una copia nuova.
   Comanda solo sulla cartella fatture/: TaxiManager, nella cartella sopra,
   ha il suo. */

const VERSIONE = 'fatture-v5';

const FILE_APP = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icona-180.png',
  './icona-192.png',
  './icona-512.png'
];

// Dalla rete per forza, non dalla cache HTTP del browser (GitHub Pages
// la tiene dieci minuti): se no una versione nuova si salverebbe la
// pagina vecchia. Ogni file per conto suo: un'icona che manca non deve
// far saltare la copia di tutto il resto.
function scaricaFresco(cache, file) {
  return cache.add(new Request(file, { cache: 'reload' }))
    .catch(() => cache.add(file))
    .catch(() => {});
}
function riempiCache() {
  return caches.open(VERSIONE).then((cache) => Promise.all(FILE_APP.map((f) => scaricaFresco(cache, f))));
}
// Senza la pagina la copia non serve: l'installazione fallisce, il service
// worker di prima resta al suo posto con la sua copia buona, e si riprova
// alla prossima apertura con la rete. Un'icona mancante invece si perdona.
function riempiCacheConPagina() {
  return riempiCache()
    .then(() => caches.open(VERSIONE))
    .then((cache) => cache.match('./index.html'))
    .then((pagina) => { if (!pagina) throw new Error('pagina non salvata'); });
}

// Una pagina o un file? Senza estensione (./) o .html e' la pagina
// dell'app; il resto (icone, manifesto) e' quel file. Lo stesso difetto
// l'ha avuto TaxiManager: l'iPhone, toccando «Aggiungi alla schermata
// Home», apre l'indirizzo dell'icona - e se riceve la pagina al posto
// della PNG si disegna da solo un quadrato con una lettera.
function eLaPagina(url) {
  let percorso;
  try { percorso = new URL(url).pathname; } catch (err) { return true; }
  const ultimo = percorso.slice(percorso.lastIndexOf('/') + 1);
  return ultimo === '' || /\.html?$/i.test(ultimo);
}

// Qui si passa subito alla versione nuova: l'app non si ricarica da sola,
// quindi un modulo mezzo scritto non si perde. La pagina nuova arriva alla
// prossima apertura, o prima con «Aggiorna» nell'avviso che la pagina
// mostra quando questa copia prende il comando (Fatture v5). La bozza del
// modulo, comunque, sta sul disco.
self.addEventListener('install', (evento) => {
  evento.waitUntil(riempiCacheConPagina().then(() => self.skipWaiting()));
});

// Si cancellano solo le copie vecchie di QUESTA app: le cache sono di tutto
// il sito, e quelle di TaxiManager non sono nostre.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => k.startsWith('fatture-') && k !== VERSIONE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (evento) => {
  const dati = evento.data || {};
  if (dati.tipo === 'RISCARICA') evento.waitUntil(riempiCache());
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET' || !richiesta.url.startsWith('http')) return;
  // Firebase (gstatic.com, Google, il database) va dritto in rete: il
  // database tiene aperti collegamenti lunghi, e una copia salvata di quelle
  // risposte sarebbe solo sbagliata. Senza campo l'app si apre lo stesso e
  // il Cloud aspetta.
  if (new URL(richiesta.url).origin !== self.location.origin) return;
  // L'apertura non aspetta la rete: la copia salvata, subito. Senza copia,
  // la rete - e quello che arriva si mette da parte.
  // Dalla rete si mette da parte come pagina solo la pagina vera (./ o
  // ./index.html), mai quello che arriva da un altro indirizzo.
  if (richiesta.mode === 'navigate' && eLaPagina(richiesta.url)) {
    const radice = new URL('./', self.registration.scope).href;
    const vera = richiesta.url.split(/[?#]/)[0];
    const eLaRadice = vera === radice || vera === radice + 'index.html';
    evento.respondWith(
      caches.match('./index.html')
        .then((salvata) => salvata || fetch(richiesta).then((r) => {
          if (eLaRadice && r && r.status === 200 && (r.headers.get('Content-Type') || '').includes('text/html')) {
            const c = r.clone(); evento.waitUntil(caches.open(VERSIONE).then((k) => k.put('./index.html', c)));
          }
          return r;
        }))
        .catch(() => new Response('<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:16px -apple-system,sans-serif;padding:2rem">Fatture Taxi non è ancora disponibile senza campo: aprila una volta con la rete.</p>',
          { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
    );
    return;
  }
  evento.respondWith(
    caches.match(richiesta).then((salvata) => salvata || fetch(richiesta).catch(() => new Response('', { status: 504 })))
  );
});
