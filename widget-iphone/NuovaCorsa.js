// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: plus-circle;

// ============================================================
//  TAXIMANAGER: NUOVA CORSA (per l'app Scriptable e Comandi Rapidi)
//  Il comando rapido fa una domanda sola e passa qui la frase detta a Siri:
//    «23,50 POS», «20 euro contanti aeroporto», «8 e 50 Satispay»
//  Prima l'incasso, poi il pagamento, poi la tratta se si vuole. Se non e'
//  sicuro di aver capito non salva: risponde «Ripeti: ...».
//  Va bene anche il testo su tre righe dei comandi fatti prima:
//    1. l'incasso (23,50)
//    2. il pagamento (Contanti, POS, Satispay, WeTaxi, Buoni, Importi, Conto)
//    3. la tratta (facoltativa: vuota diventa «Corsa #5», come nell'app)
//  Questo programma la scrive sul Cloud di TaxiManager e risponde con una
//  frase da mostrare.
//
//  AGGIUNGE SOLTANTO: crea una corsa nuova in taxi_records. Non cambia e
//  non cancella niente di quello che c'e' gia' (la richiesta e' quella di
//  Firestore che crea un documento e rifiuta se esiste). Per correggere si
//  usa TaxiManager.
//
//  La corsa si scrive PRIMA sul telefono e poi parte: senza campo resta in
//  attesa e parte la volta dopo. L'identificativo nasce una volta sola, con
//  la corsa: se la prima spedizione era arrivata e la risposta no, la
//  seconda trova il documento gia' fatto e non ne crea un altro.
//
//  Il codice di accesso e' quello del widget (stesso portachiavi di
//  Scriptable): si incolla una volta sola, nello script TaxiManager.
//  Le funzioni della parte «copiate dal widget» devono restare identiche a
//  quelle di TaxiManager.js: lo controlla prove/testNuovaCorsa.mjs.
// ============================================================

// ---------- copiate dal widget ----------

const PROGETTO = 'taximanager-5ac5b';
const APP_ID = 'taximanager-2026';
const SITO = 'https://peps71.github.io/-TaxiManager/';
const CHIAVE_CODICE = 'taximanager_widget_codice';
const CHIAVE_TOKEN = 'taximanager_widget_token';
const SPEZZATO = { label: 'Lo spezzato (7:30-13:00 / 15:00-21:30)', inizio: '07:30', fine: '21:30', pausaInizio: '13:00', pausaFine: '15:00' };

const due = (n) => String(n).padStart(2, '0');
function isoDi(d) { return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`; }
function spostaGiorno(iso, delta) {
    const [a, m, g] = iso.split('-').map(Number);
    return isoDi(new Date(a, m - 1, g + delta));
}
function importoDi(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
}
function isRiposo(t) { return t && t.lavorato === false; }
function pausaDelTurno(t) {
    if (t.pausaInizio && t.pausaFine) return { inizio: t.pausaInizio, fine: t.pausaFine };
    if (String(t.turno || '').trim() !== SPEZZATO.label) return null;
    if (t.inizio !== SPEZZATO.inizio || t.fine !== SPEZZATO.fine) return null;
    return { inizio: SPEZZATO.pausaInizio, fine: SPEZZATO.pausaFine };
}
function oreFinora(t, ora) {
    if (!t || !t.data || !t.inizio || !t.fine || isRiposo(t)) return null;
    const inizio = new Date(`${t.data}T${t.inizio}`);
    let fine = new Date(`${t.data}T${t.fine}`);
    if (fine <= inizio) fine.setDate(fine.getDate() + 1);
    if (isNaN(inizio.getTime()) || isNaN(fine.getTime())) return null;
    if (ora < inizio || ora >= fine) return null;
    let ore = (ora - inizio) / 3600000;
    const pausa = pausaDelTurno(t);
    if (pausa) {
        const pIni = new Date(`${t.data}T${pausa.inizio}`);
        let pFin = new Date(`${t.data}T${pausa.fine}`);
        if (pFin <= pIni) pFin.setDate(pFin.getDate() + 1);
        if (ora >= pFin) ore -= (pFin - pIni) / 3600000;
        else if (ora > pIni) ore = (pIni - inizio) / 3600000;
    }
    const dichiarate = parseFloat(t.ore);
    if (Number.isFinite(dichiarate) && dichiarate > 0 && ore >= dichiarate) return null;
    return ore;
}
function turnoVivo(turni, ora) {
    const ieri = spostaGiorno(isoDi(ora), -1);
    // L'app li scorre per data decrescente (perDataDecrescente): con due turni
    // vivi vince quello di oggi. Firestore li manda in ordine crescente.
    return (turni || []).filter(t => String(t.data || '') >= ieri)
        .sort((a, b) => String(b.data).localeCompare(String(a.data)))
        .find(t => oreFinora(t, ora) !== null) || null;
}
function giornoDiLavoro(turni, ora) {
    const oggi = isoDi(ora);
    const ieri = spostaGiorno(oggi, -1);
    const vivo = turnoVivo(turni, ora);
    if (vivo && String(vivo.data) === ieri && String(vivo.data).slice(0, 4) === oggi.slice(0, 4)) return ieri;
    return oggi;
}
function ripartenzaLimite(ms) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' });
    let t = Math.floor(ms / 3600000) * 3600000 + 3600000;
    for (let i = 0; i < 26; i++, t += 3600000) {
        const h = f.formatToParts(new Date(t)).find(x => x.type === 'hour');
        if (h && Number(h.value) % 24 === 0) return t;
    }
    return ms + 3600000;
}
function euro(x) {
    const s = Math.abs(x).toFixed(2).split('.');
    const intero = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const meno = x < 0 && Math.abs(x) >= 0.005 ? '−' : '';
    return `${meno}${intero},${s[1]} €`;
}

function daBase64(b) {
    if (typeof Data !== 'undefined' && Data.fromBase64String) {
        const d = Data.fromBase64String(b);
        return d ? d.toRawString() : '';
    }
    return atob(b);
}
function leggiCodice(testo) {
    const t = String(testo || '').trim();
    if (!t.startsWith('TMW1.')) return null;
    try {
        const json = JSON.parse(daBase64(t.slice(5)));
        const testo = (x) => typeof x === 'string' && x.length > 0;
        if (!testo(json.k) || !testo(json.r) || !testo(json.u) || !json.k.startsWith('AIza')) return null;
        return { apiKey: json.k, refresh: json.r, uid: json.u, testo: t };
    } catch (e) { return null; }
}
class Fermo extends Error {
    constructor(motivo, dettaglio) { super(dettaglio || motivo); this.motivo = motivo; }
}
async function gettone(codice, forza) {
    if (!forza && Keychain.contains(CHIAVE_TOKEN)) {
        try {
            const g = JSON.parse(Keychain.get(CHIAVE_TOKEN));
            if (g.uid === codice.uid && g.scade > Date.now() + 60000) return g.id;
        } catch (e) { /* si richiede */ }
    }
    const { stato, risposta } = await chiedi(
        `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(codice.apiKey)}`, 'POST',
        `grant_type=refresh_token&refresh_token=${encodeURIComponent(codice.refresh)}`,
        // Il Referer del sito: se la chiave e' ristretta ai siti dell'app
        // (README, «Limitare la chiave»), la richiesta passa lo stesso.
        { 'Content-Type': 'application/x-www-form-urlencoded', 'Referer': SITO });
    if (stato !== 200 || !risposta || !risposta.id_token) {
        const msg = String(risposta && risposta.error && risposta.error.message || ('HTTP ' + stato));
        // Codice revocato, scaduto o account disattivato: va rifatto.
        if (stato === 429 || /QUOTA_EXCEEDED|RESOURCE_EXHAUSTED/.test(msg)) throw new Fermo('quota', msg);
        if (/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_DISABLED|USER_NOT_FOUND|INVALID_GRANT_TYPE|MISSING_REFRESH_TOKEN/.test(msg)) throw new Fermo('codice', msg);
        // La chiave del progetto limitata (restrizioni in Google Cloud): rifare
        // il codice non servirebbe, lo deve sapere chi gestisce l'app.
        if (/API_KEY|PERMISSION_DENIED|API key/i.test(msg) || stato === 403) throw new Fermo('chiave', msg);
        if (stato >= 400 && stato < 500) throw new Fermo('codice', msg);
        throw new Fermo('rete', msg);
    }
    if (risposta.user_id && risposta.user_id !== codice.uid) throw new Fermo('codice', 'account diverso');
    const scade = Date.now() + (parseInt(risposta.expires_in, 10) || 3600) * 1000;
    Keychain.set(CHIAVE_TOKEN, JSON.stringify({ id: risposta.id_token, scade, uid: codice.uid }));
    return risposta.id_token;
}
function valore(v) {
    if (!v) return undefined;
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('nullValue' in v) return null;
    return undefined;
}
async function interroga(codice, collezione, filtri, token) {
    const base = `https://firestore.googleapis.com/v1/projects/${PROGETTO}/databases/(default)/documents/artifacts/${APP_ID}/users/${encodeURIComponent(codice.uid)}`;
    const where = filtri.length === 1 ? { fieldFilter: filtri[0] } : { compositeFilter: { op: 'AND', filters: filtri.map(f => ({ fieldFilter: f })) } };
    const corpo = JSON.stringify({ structuredQuery: { from: [{ collectionId: collezione }], where } });
    const { stato, risposta } = await chiedi(`${base}:runQuery`, 'POST', corpo,
        { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` });
    if (stato === 401) throw new Fermo('gettone', 'gettone scaduto');
    if (stato === 403) throw new Fermo('rifiutato', 'accesso rifiutato');
    // Il limite giornaliero di letture del progetto e' finito.
    const errore = Array.isArray(risposta) ? (risposta.find(x => x && x.error) || {}).error : risposta && risposta.error;
    if (stato === 429 || (errore && errore.status === 'RESOURCE_EXHAUSTED')) throw new Fermo('quota', 'limite di letture');
    if (stato !== 200 || !Array.isArray(risposta)) throw new Fermo('rete', 'HTTP ' + stato);
    return risposta.filter(x => x && x.document).map(x => {
        const f = x.document.fields || {};
        const o = {};
        for (const k of Object.keys(f)) o[k] = valore(f[k]);
        return o;
    });
}
const filtro = (campo, op, testo) => ({ field: { fieldPath: campo }, op, value: { stringValue: testo } });

// ---------- le regole della corsa (come l'app) ----------

const FILE_ATTESA = 'taximanager-corse-in-attesa.json';
const FILE_STRANA = 'taximanager-corsa-da-confermare.json';
const FILE_A_META = 'taximanager-corsa-a-meta.json';
const A_META_VALIDA_MS = 2 * 60000;
const CHIAVE_NASCOSTI = 'taximanager_widget_nascosti';
const FILE_PUNTO = 'taximanager-corse-punto.json';
const PUNTO_OGNI = 5;
const ORE_MINIME_EURO_ORA = 0.25;   // come l'app: con cinque minuti di turno la media e' falsa
const FILE_GIORNATA = 'taximanager-corsa-giornata.json';
const DOMANDA_VALIDA_MS = 10 * 60000;
const RIDETTA_MS = 4 * 60000;
const FILE_TURNI = 'taximanager-corse-turni.json';
const ILLEGGIBILI = 'taximanager-corse-illeggibili-';
const SOGLIA_CORSA_STRANA = 300;          // la stessa dell'app
const CONFERMA_VALIDA_MS = 5 * 60000;
// Un comando rapido non puo' aspettare a lungo: iOS lo ferma.
const ATTESA_RETE_S = 8;
// Il tempo di tutto il giro, dalla prima richiesta alla risposta. Le corse
// arretrate partono solo se quella nuova e' stata svelta, e si fermano prima:
// chi ha appena salvato deve leggere «Salvata», non un errore di iOS.
const TEMPO_CORSA_MS = 20000;
const SVELTA_MS = 6000;
const TEMPO_ARRETRATE_MS = 12000;
let scadenza = Infinity;

// Come si legge -> come lo salva l'app (opzioniMetodo in index.html).
const METODI = {
    'contanti': 'Contanti', 'pos': 'POS', 'pos / carta': 'POS', 'carta': 'POS', 'satispay': 'Satispay',
    'wetaxi': 'WeTaxi', 'buoni': 'Buoni', 'importi': 'Aggiunta importi', 'aggiunta importi': 'Aggiunta importi', 'conto': 'Conto'
};
const nomeMetodo = (m) => m === 'Aggiunta importi' ? 'Importi' : m;

// Piu' severo di numeroScritto() dell'app: li' la cifra si rilegge nel
// campo prima di salvare, qui no. Un importo che si puo' leggere in due
// modi («1,234.50» di un telefono all'inglese, «12,345») si rifiuta.
function leggiImporto(v) {
    const scritto = String(v === null || v === undefined ? '' : v);
    // «1 50» non e' 150: uno spazio fra le cifre vale solo per le migliaia.
    if (/\d\s+\d/.test(scritto) && !/^\D*\d{1,3}(\s\d{3})+(,\d{1,2})?\D*$/.test(scritto)) return NaN;
    let t = scritto.replace(/[€\s\u00a0\u202f']/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '');
    if (!/^\d+([.,]\d{1,2})?$/.test(t)) return NaN;
    return parseFloat(t.replace(',', '.'));
}

// ---------- la frase detta a Siri ----------

// I pagamenti come li scrive la dettatura, anche quando sente male. Valgono
// solo attaccati all'incasso, subito prima o subito dopo: cercandoli in
// tutta la frase «via del Conto» diventava un pagamento.
const FINE_PAROLA = '(?![\\p{L}\\d])';
const PAGAMENTI = [
    ['Contanti', 'contant[ei]|cash'],
    ['POS', 'p\\.? ?o\\.? ?s\\.?|poss|posso|carta(?: di (?:credito|debito))?|bancomat'],
    ['Satispay', 's[ae]tt?[iy]s? ?(?:s?p[ae][iy]|f[iy]|fai)'],
    ['WeTaxi', '(?:we|wi|ui|uei|vi) ?ta(?:xi|ssi)'],
    ['Buoni', 'buon[io]|voucher'],
    ['Aggiunta importi', '(?:aggiunta )?import[io]'],
    ['Conto', 'conto']
];
const PRIMA_DEL_PAGAMENTO = '(?:(?:euro|e|con|in|a|al|alla|col|il|la|un|sul|per|tramite|pagamento|pagat[oaie]|metodo)\\s+)*';
const pulisci = (s) => s.replace(/^[\s,;.:€·-]+|[\s,;.:·-]+$/g, '');

const QUASI_WETAXI = new RegExp(`^${PRIMA_DEL_PAGAMENTO}(?:è\\s+)?(?:(?:w\\p{L}{0,3}|h?e[yi]|ehi|ue|uei|ui|oui|vi|by|qu[ei]i?|gui)[\\s-]?)?(?:taxi|taxy|tassì|tassi)${FINE_PAROLA}|^${PRIMA_DEL_PAGAMENTO}we[\\s-]?tax${FINE_PAROLA}`, 'iu');
// In testa alla frase niente parole prima: «un euro contanti» e' un incasso.
function pagamentoAllInizio(s, inTesta) {
    for (const [metodo, come] of PAGAMENTI) {
        const m = s.match(new RegExp(`^${inTesta ? '' : PRIMA_DEL_PAGAMENTO}(?:${come})${FINE_PAROLA}`, 'iu'));
        if (m) return { metodo, resto: pulisci(s.slice(m[0].length)) };
    }
    // «WeTaxi» la dettatura lo scrive in mille modi: «Hey taxi», «Way taxi»,
    // «e taxi», «taxi» e basta. Le storpiature sono un elenco chiuso: con una
    // parola corta qualunque anche «it taxi» e «Asti taxi» lo diventavano. In
    // testa alla frase no («taxi 20 euro»), e «buoni taxi» e' gia' passato sopra.
    const w = !inTesta && s.match(QUASI_WETAXI);
    return w ? { metodo: 'WeTaxi', quasi: true, resto: pulisci(s.slice(w[0].length)) } : null;
}
// Un pagamento diverso dentro la tratta. «Via Conto Verde» e' una strada, ma
// «POS» e «contanti» non lo sono mai.
const STRADA = '(?:via|viale|corso|piazza|piazzale|largo|strada|vicolo|hotel|albergo|ristorante|bar|del|dello|della|dei)';
const MAI_STRADE = { Contanti: 'contant[ei]', POS: 'p\\.? ?o\\.? ?s\\.?|bancomat', Satispay: 'satispay', WeTaxi: 'we ?taxi' };
function altroPagamento(s, metodo) {
    const senzaStrade = s.replace(new RegExp(`(^|\\s)${STRADA}\\s+[\\p{L}\\d]+`, 'giu'), '$1');
    const cerca = (come, dove) => new RegExp(`(?:^|[^\\p{L}\\d])(?:${come})${FINE_PAROLA}`, 'iu').test(dove);
    return PAGAMENTI.some(([m, come]) => m !== metodo && (cerca(come, senzaStrade)
        || (MAI_STRADE[m] && cerca(MAI_STRADE[m], s))));
}

// I numeri in lettere da zero a 999: sotto il dieci la dettatura spesso
// scrive «otto», non «8».
const senzaAccenti = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const NUMERI = (() => {
    const u = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici',
        'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
    const d = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
    const m = new Map([['un', 1], ['zero', 0]]);
    for (let n = 1; n < 1000; n++) {
        const c = Math.floor(n / 100), r = n % 100, x = r % 10;
        const sotto = r < 20 ? u[r] : (x === 1 || x === 8 ? d[Math.floor(r / 10)].slice(0, -1) : d[Math.floor(r / 10)]) + u[x];
        const nome = (c ? (c > 1 ? u[c] : '') + 'cento' : '') + sotto;
        m.set(nome, n);
        if (x === 1 && r > 20) m.set(nome.slice(0, -1), n);   // «ventun euro»
    }
    return m;
})();
function interoAllInizio(s) {
    const m = s.match(/^(\d{1,3}(?:\.\d{3})+|\d+|\p{L}+)(?![\p{L}\d])/u);
    if (!m) return null;
    const n = /^\d/.test(m[0]) ? Number(m[0].replace(/\./g, '')) : NUMERI.get(senzaAccenti(m[0]));
    return n === undefined ? null : { n, cifre: /^\d/.test(m[0]) ? m[0].length : 0, resto: s.slice(m[0].length) };
}

// L'incasso in testa alla frase: «23,50», «23:50» (la dettatura lo prende per
// un orario), «23 e 50», «23 euro e 50 centesimi», «otto e mezzo», «20 euro».
// Quello che si puo' leggere in due modi («23 50», «23 e 5») e' NaN.
function incassoAllInizio(s) {
    const NO = { importo: NaN, resto: '' };
    const chiudi = (importo, resto) => {
        const r = resto.replace(/^\s*(?:€|euro(?![\p{L}\d]))/iu, '').trim();
        // «23'50», «23/50», «8½»: la cifra continua in un modo che non si legge.
        if (!/^(?:$|[\s€]|[,;.:](?!\d)|euro)/i.test(resto) || (r && !/^(?:[\p{L}\d,;.]|[-:]\s)/u.test(r))) return NO;
        // Un altro numero attaccato: non si sa quale dei due sia.
        return interoAllInizio(r) ? NO : { importo, resto: pulisci(r) };
    };
    const conCifre = s.match(/^(\d[\d.]*,\d+|\d+\.\d{1,2}|\d{1,3}:[1-9]\d)(?![\d:.,]*\d)/);
    if (conCifre) return chiudi(leggiImporto(conCifre[0].replace(':', ',')), s.slice(conCifre[0].length));
    const a = interoAllInizio(s);
    if (!a) return null;
    const m = a.resto.match(/^\s*(€|euro(?![\p{L}\d]))?\s*(?:(e|virgola|punto)\s+)?/iu);
    const dopo = a.resto.slice(m[0].length);
    if ((m[1] || m[2]) && /^mezz[oa](?![\p{L}\d])/iu.test(dopo)) return chiudi(a.n + 0.5, dopo.slice(5));
    const b = interoAllInizio(dopo);
    if (b) {
        const cent = b.resto.match(/^\s*(?:centesim[io]|cent)(?![\p{L}\d])/iu);
        const dueCifre = b.cifre ? b.cifre === 2 : b.n >= 10;
        const virgola = m[2] && m[2].toLowerCase() !== 'e';
        // «duecento e venti» puo' essere 220 o 200,20.
        if (!m[1] && !virgola && a.n >= 100 && a.n % 100 === 0) return NO;
        if (b.n > 99 || !(m[1] || m[2]) || !(cent || dueCifre || virgola)) return NO;
        const centesimi = !cent && !dueCifre && virgola ? b.n * 10 : b.n;
        return chiudi(Math.round(a.n * 100 + centesimi) / 100, cent ? b.resto.slice(cent[0].length) : b.resto);
    }
    // «23,505», «12.5.3»: cifre che continuano.
    if (/^[.,:]\d/.test(a.resto)) return NO;
    return chiudi(a.n, a.resto);
}

const LA_TRATTA = '(?:la\\s+)?(?:tratta|destinazione)';
const SENZA_TRATTA = new RegExp(`^(?:e\\s+)?(?:${LA_TRATTA}\\s+)?(?:nessun[ao]?|niente|senza|vuot[ao]|no|non c['’]è)(?:\\s+${LA_TRATTA})?$`, 'iu');
// Correzioni a voce, somme, un secondo importo: quello che non puo' stare in
// una tratta e fa pensare che l'incasso letto non sia quello giusto.
const DUBBIO = new RegExp('(?:^|[^\\p{L}\\d])(?:anzi|scus[ai]|correggo|correzione|volevo|dicevo|sbagliat[oa]|errat[oa]|rott[oa]|è|cioè|cioe|facciamo|aspetta|meglio|macch[eé]|diventa|pi[uù]|meno|no|non|euro|centesim[io]|cent|mila|mille)' + FINE_PAROLA
    + '|[€+=%]|\\d[.,:]\\d|^mezz[oa]' + FINE_PAROLA + '|(?:^|\\s)e mezz[oa]' + FINE_PAROLA, 'iu');
// Un numero nella tratta va bene solo dopo una strada («via Roma 15», «corso
// Venti Settembre»): «20 POS aeroporto 25» potrebbe essere un ripensamento.
const DOVE_NUMERI = /^(?:via|viale|corso|piazza|piazzale|largo|strada|vicolo|hotel|terminal|gate|binario|porta)$/i;
function importoNellaTratta(s) {
    if (!s) return false;
    if (!/^[\p{L}\d]/u.test(s) || DUBBIO.test(s)) return true;
    const parole = s.split(/[\s,;.]+/);
    // Un numero per strada: «via Roma 15, 25» ne ha uno di troppo.
    let strade = 0;
    return parole.some((p, k) => {
        if (DOVE_NUMERI.test(p)) strade++;
        const numero = /^\d/.test(p) || (NUMERI.has(senzaAccenti(p)) && !/^un$/i.test(p));
        if (!numero) return false;
        return strade-- <= 0 || /^(?:o|poi|e|sono|fai)$/i.test(parole[k - 1]);
    });
}
function leggiTratta(s) {
    const t = pulisci(String(s || '').replace(/\s+/g, ' '));
    if (SENZA_TRATTA.test(t)) return '';
    // Array.from taglia per caratteri interi: slice() spezzerebbe un'emoji.
    return Array.from(t).slice(0, 120).join('');
}

const ELENCO_PAGAMENTI = 'contanti, POS, Satispay, WeTaxi, buoni, importi o conto';
const ESEMPIO = 'Dimmi prima l\'incasso, poi il pagamento, per esempio 23,50 POS.';
function leggiFrase(frase) {
    const meno = /^\s*[-−]/.test(frase);
    let s = pulisci(frase.slice(0, 300).replace(/[\s\u00a0\u202f]+/g, ' '));
    if (!s || /^(?:niente|nessuna|stop|basta|no)$/i.test(s) || /(?:^|[^\p{L}])(?:annull[ao]|cancella|lascia (?:stare|perdere))(?!\p{L})/iu.test(s)) return { annullata: true };
    // «per favore», «grazie» in fondo, ma non «Madonna delle Grazie».
    if (!/(?:delle|chiesa|madonna|maria)\s+grazie$/i.test(s)) s = pulisci(s.replace(/[\s,]+(?:grazie|per favore|per piacere)$/i, ''));
    s = pulisci(s.replace(/^(?:(?:€|euro|nuova|una|corsa|incasso|incassat[oi]|da|di|ho|fatto|sono|segna|registra|metti|aggiungi)\s+)+/iu, ''));
    const primaIlPagamento = pagamentoAllInizio(s.replace(/^pagamento\s+/i, ''), true);
    const i = incassoAllInizio(primaIlPagamento ? primaIlPagamento.resto : s);
    if (meno || !i || !Number.isFinite(i.importo)) return { ripeti: `non ho capito l'incasso. ${ESEMPIO}` };
    if (i.importo <= 0) return { ripeti: `una corsa non può valere zero. ${ESEMPIO}` };
    const dopo = pagamentoAllInizio(i.resto);
    const metodo = (primaIlPagamento || dopo || {}).metodo;
    // Una cifra e basta si puo' tenere, e chiedere solo il pagamento (vedi LA
    // CORSA DETTA A META'). «14 euro e» no: mancano i centesimi.
    if (!metodo) return Object.assign({ ripeti: `non ho capito il pagamento. Subito dopo l'incasso di' ${ELENCO_PAGAMENTI}.` },
        !i.resto ? { soloImporto: i.importo } : /^(?:e|virgola|punto)$/i.test(i.resto) ? { tronca: true } : {});
    // «ho fatto un taxi» non e' un euro pagato con WeTaxi, e «taxi visa» e' una carta.
    if (dopo && dopo.quasi && ((i.importo < 10 && Number.isInteger(i.importo) && /^\p{L}/u.test(s) && !/€|euro/i.test(s))
        || /(?:^|\s)(?:visa|mastercard|maestro|nexi|sumup|amex)(?!\p{L})/iu.test(dopo.resto))) return { ripeti: `non ho capito il pagamento. ${ESEMPIO}` };
    // «20 POS con carta»: lo stesso detto due volte.
    let resto = primaIlPagamento ? i.resto : dopo.resto;
    for (let p = pagamentoAllInizio(resto); p && p.metodo === metodo && !p.quasi; p = pagamentoAllInizio(resto)) resto = p.resto;
    resto = resto.replace(/^\/\s*carta(?!\p{L})/iu, '').trim();
    let tratta = leggiTratta(resto);
    if (tratta) {
        tratta = leggiTratta(tratta.replace(/^(?:e\s+)?(?:la\s+)?(?:tratta|destinazione|corsa)\s+/iu, ''));
        // Due pagamenti («contanti, no, POS») o due importi: non si sceglie.
        if (altroPagamento(tratta, metodo)) return { ripeti: `ho sentito due pagamenti. ${ESEMPIO}` };
        if (importoNellaTratta(tratta)) return { ripeti: `non sono sicuro dell'incasso. Dimmi un importo solo; nella tratta un numero va detto con la via, per esempio via Roma 15.` };
    }
    return { importo: i.importo, metodo, tratta: tratta.charAt(0).toUpperCase() + tratta.slice(1) };
}

function leggiRichiesta(testo) {
    const tutto = String(testo === null || testo === undefined ? '' : testo).trim();
    if (!/[\r\n]/.test(tutto)) return leggiFrase(tutto);
    // Il comando fatto prima: tre righe.
    const righe = tutto.split(/\r?\n/);
    const importo = leggiImporto(righe[0]);
    if (!Number.isFinite(importo)) return { errore: 'l\'incasso non si legge. Scrivilo in cifre, per esempio 18,50.' };
    if (importo <= 0) return { errore: 'una corsa non può valere zero.' };
    const metodo = METODI[String(righe[1] || '').trim().toLowerCase()];
    if (!metodo) return { errore: 'il pagamento non si riconosce. Controlla l\'elenco nel comando rapido.' };
    return { importo, metodo, tratta: leggiTratta(righe.slice(2).join(' ')) };
}

// ---------- la memoria sul telefono ----------

function fm() { return FileManager.local(); }
const percorsoDi = (nome) => fm().joinPath(fm().documentsDirectory(), nome);
function togliFile(nome) { if (fm().fileExists(percorsoDi(nome))) fm().remove(percorsoDi(nome)); }

function leggiAttesa() {
    if (!fm().fileExists(percorsoDi(FILE_ATTESA))) return [];
    const testo = fm().readString(percorsoDi(FILE_ATTESA));
    try {
        const l = JSON.parse(testo);
        if (Array.isArray(l)) return l;
    } catch (e) { /* sotto */ }
    // Un file rovinato non si butta: dentro ci sono incassi. Si mette da parte.
    // L'elenco delle copie serve a dirlo: chi legge non deve credere che non
    // ci fosse niente in attesa.
    fm().writeString(percorsoDi(`${ILLEGGIBILI}${Date.now()}.json`), String(testo));
    togliFile(FILE_ATTESA);
    return [];
}
const illeggibili = () => fm().listContents(fm().documentsDirectory()).filter(n => String(n).startsWith(ILLEGGIBILI)).length;
const scriviAttesa = (l) => fm().writeString(percorsoDi(FILE_ATTESA), JSON.stringify(l));
// Si rilegge ogni volta: un altro avvio puo' averne aggiunta una intanto.
const togliDaAttesa = (id) => scriviAttesa(leggiAttesa().filter(x => x.id !== id));

// Oltre la soglia la prima volta non si salva: si rifa' il comando con la
// stessa cifra e lo stesso pagamento (nell'app e' il secondo tocco).
function daConfermare(c, adesso) {
    if (c.importo <= SOGLIA_CORSA_STRANA) return false;
    let p = null;
    try { p = fm().fileExists(percorsoDi(FILE_STRANA)) ? JSON.parse(fm().readString(percorsoDi(FILE_STRANA))) : null; } catch (e) { /* si richiede */ }
    if (p && p.importo === c.importo && p.metodo === c.metodo && adesso >= p.quando && adesso - p.quando < CONFERMA_VALIDA_MS) {
        togliFile(FILE_STRANA);
        return false;
    }
    fm().writeString(percorsoDi(FILE_STRANA), JSON.stringify({ importo: c.importo, metodo: c.metodo, quando: adesso }));
    return true;
}

// ---------- la spedizione ----------

async function chiedi(url, metodo, corpo, intestazioni) {
    const restano = (scadenza - Date.now()) / 1000;
    if (restano < 1) throw new Fermo('rete', 'tempo finito');
    const r = new Request(url);
    r.method = metodo;
    r.headers = intestazioni || {};
    if (corpo !== undefined) r.body = corpo;
    r.timeoutInterval = Math.min(ATTESA_RETE_S, restano);
    let risposta;
    try { risposta = await r.loadJSON(); }
    catch (e) { throw Object.assign(new Fermo('rete', String(e && e.message || e)), { senzaRisposta: true }); }
    return { stato: r.response ? r.response.statusCode : 0, risposta };
}

const cartella = (codice) => `https://firestore.googleapis.com/v1/projects/${PROGETTO}/databases/(default)/documents/artifacts/${APP_ID}/users/${encodeURIComponent(codice.uid)}`;
const testate = (token) => ({ 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` });

// Quante corse ha gia' la giornata. Il conto lo fa Firestore (una lettura
// sola, non una per corsa). NaN se non lo sa fare.
async function contaCorse(codice, giorno, token) {
    const uguale = (campo, v) => ({ fieldFilter: filtro(campo, 'EQUAL', v) });
    const { stato, risposta } = await chiedi(`${cartella(codice)}:runAggregationQuery`, 'POST', JSON.stringify({
        structuredAggregationQuery: {
            aggregations: [{ alias: 'n', count: {} }],
            structuredQuery: {
                from: [{ collectionId: 'taxi_records' }],
                where: { compositeFilter: { op: 'AND', filters: [uguale('data', giorno), uguale('tipo', 'ENTRATA')] } }
            }
        }
    }), testate(token));
    if (stato === 401) throw new Fermo('gettone', 'gettone scaduto');
    const riga = stato === 200 && Array.isArray(risposta) ? risposta.find(x => x && x.result && x.result.aggregateFields) : null;
    const n = riga && riga.result.aggregateFields.n ? Number(riga.result.aggregateFields.n.integerValue) : NaN;
    return n;
}

// createDocument: crea e basta. Se l'identificativo c'e' gia' risponde 409
// ALREADY_EXISTS, e vuol dire che la corsa era arrivata la volta prima. Un
// 409 di altro tipo (ABORTED, un conflitto momentaneo) NON ha scritto
// niente: la corsa resta in attesa.
async function creaCorsa(codice, record, token) {
    const fields = {};
    for (const k of Object.keys(record)) {
        const v = record[k];
        fields[k] = typeof v !== 'number' ? { stringValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    }
    let r;
    try {
        r = await chiedi(`${cartella(codice)}/taxi_records?documentId=${encodeURIComponent(record.id)}`,
            'POST', JSON.stringify({ fields }), testate(token));
    } catch (e) {
        // Partita, ma senza risposta: puo' essere arrivata lo stesso.
        if (e.senzaRisposta) e.forse = true;
        throw e;
    }
    const { stato, risposta } = r;
    if (stato === 200 || (stato === 409 && risposta && risposta.error && risposta.error.status === 'ALREADY_EXISTS')) return;
    if (stato === 400) throw new Fermo('dato', 'HTTP 400');
    if (stato === 401) throw new Fermo('gettone', 'gettone scaduto');
    if (stato === 403) throw new Fermo('rifiutato', 'accesso rifiutato');
    if (stato === 429 || (risposta && risposta.error && risposta.error.status === 'RESOURCE_EXHAUSTED')) throw new Fermo('quota', 'limite');
    throw new Fermo('rete', 'HTTP ' + stato);
}

// LE LETTURE SONO FINITE, LE SCRITTURE NO
// Il Cloud conta letture e scritture per conto loro. Il 22/12/2026 le corse
// restavano in attesa perche' il primo passo, leggere i turni, prendeva un
// 429, e la scrittura non si provava nemmeno. Adesso si usano i turni letti
// l'ultima volta. Servono solo a scegliere la giornata: nel dubbio (di notte,
// senza sapere se il turno di ieri e' ancora aperto) la corsa aspetta, perche'
// una corsa sul giorno sbagliato e' un errore nei conti.
function ricordaTurni(codice, da, turni) {
    const l = turni.map(({ data, turno, inizio, fine, ore, lavorato, pausaInizio, pausaFine }) =>
        ({ data, turno, inizio, fine, ore, lavorato, pausaInizio, pausaFine }));
    try { fm().writeString(percorsoDi(FILE_TURNI), JSON.stringify({ uid: codice.uid, da, quando: Date.now(), turni: l })); } catch (e) { /* si rilegge */ }
}
function turniRicordati(codice, ora) {
    let f = null;
    try { f = fm().fileExists(percorsoDi(FILE_TURNI)) ? JSON.parse(fm().readString(percorsoDi(FILE_TURNI))) : null; } catch (e) { /* come se non ci fosse */ }
    if (!f || f.uid !== codice.uid || !Array.isArray(f.turni)) f = { da: '9999', quando: 0, turni: [] };
    const oggi = isoDi(ora), ieri = spostaGiorno(oggi, -1);
    const turni = f.turni.filter(t => t && String(t.data) >= ieri);
    const letti = f.da <= ieri ? isoDi(new Date(f.quando)) : '';
    // Si sa se i turni si sono letti oggi, o se uno e' ancora aperto adesso.
    // Un turno di ieri gia' finito, o un riposo, non bastano: dopo l'ultima
    // lettura puo' essere stato allungato, o cambiato nella notte.
    // A Capodanno la corsa va comunque sull'anno nuovo (giornoDiLavoro).
    const siSa = ieri.slice(0, 4) !== oggi.slice(0, 4) || letti >= oggi || turnoVivo(turni, ora) !== null;
    // «La notte» dell'app finisce alle 7: dopo, basta averli letti ieri. Se
    // non si sa niente si aspettano le 10.
    if (!siSa && ora.getHours() < (letti === ieri ? 7 : 10)) return null;
    return turni;
}

// OGGI O IERI?
// Chi comincia alle 6 trova le letture ancora finite dal giorno prima (il
// conto riparte alle 9): la corsa restava in attesa per ore. Quando la
// giornata non si puo' sapere la si chiede, e la corsa parte. La risposta
// resta scritta nella corsa. «Oggi» vale anche per le corse dopo, se e' detto
// di mattina: di notte no. «Ieri» solo per quella e le precedenti: dopo puo'
// essere cominciato il turno nuovo.
function giornataFile() {
    try { return fm().fileExists(percorsoDi(FILE_GIORNATA)) ? JSON.parse(fm().readString(percorsoDi(FILE_GIORNATA))) || {} : {}; } catch (e) { return {}; }
}
const scriviGiornata = (o) => fm().writeString(percorsoDi(FILE_GIORNATA), JSON.stringify(o));
function giornataDetta(codice, ora) {
    const { detta } = giornataFile();
    const oggi = isoDi(ora), quando = ora.getTime();
    if (!detta || detta.uid !== codice.uid || detta.data !== oggi) return null;
    if (detta.scelta === 'oggi') return quando >= detta.quando && new Date(detta.quando).getHours() >= 5 ? oggi : null;
    return quando <= detta.quando ? spostaGiorno(oggi, -1) : null;
}
function rispostaGiornata(testo) {
    const p = String(testo).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
    if (p.length > 6 || p.includes('non') || p[p.length - 1] === 'no' || p.some(x => /^(?:annull|cancell|lascia)/.test(x)) || p.some(x => /^altr/.test(x))) return null;
    const oggi = p.some(x => ['oggi', 'stamattina', 'stamani'].includes(x)), ieri = p.includes('ieri');
    return oggi === ieri ? null : oggi ? 'oggi' : 'ieri';
}

// Spedisce una corsa. La giornata si decide sull'ora in cui e' stata
// scritta, non su quella in cui parte: una corsa di ieri sera senza campo
// resta di ieri sera.
async function spedisci(codice, voce) {
    let token = await gettone(codice, false);
    const prova = async (fn) => {
        try { return await fn(token); }
        catch (e) {
            if (e.motivo !== 'gettone') throw e;
            token = await gettone(codice, true);
            try { return await fn(token); }
            catch (e2) { throw e2.motivo === 'gettone' ? new Fermo('rifiutato', 'gettone rifiutato due volte') : e2; }
        }
    };
    const ora = new Date(voce.quando);
    const ieri = spostaGiorno(isoDi(ora), -1);
    let turni, aMemoria = false;
    try {
        turni = await prova(t => interroga(codice, 'taxi_shifts', [filtro('data', 'GREATER_THAN_OR_EQUAL', ieri)], t));
        ricordaTurni(codice, ieri, turni);
    } catch (e) {
        if (e.motivo !== 'quota') throw e;
        turni = turniRicordati(codice, ora); aMemoria = true;
    }
    // Quello che ha detto chi guida vale piu' del calcolo: il turno puo' non
    // essere ancora sul Cloud.
    const detta = voce.giorno || (aMemoria ? giornataDetta(codice, ora) : null);
    if (!turni && !detta) throw new Fermo('giornata', 'oggi o ieri');
    turni = turni || [];
    const giorno = voce.giorno || (turnoVivo(turni, ora) ? giornoDiLavoro(turni, ora) : detta || giornoDiLavoro(turni, ora));
    const turno = turni.find(t => String(t.data) === giorno);
    // Un riposo ricordato puo' essere stato cambiato intanto: si aspetta.
    if (isRiposo(turno) && aMemoria && !detta) throw new Fermo('turni', 'giornata incerta');
    if (isRiposo(turno) && !aMemoria) throw Object.assign(new Fermo('riposo', String(turno.turno || 'riposo')), { giorno });
    // «Corsa #5». Senza il conto si chiama «Corsa» e basta: per un nome non si
    // ferma un incasso.
    const prima = voce.tratta ? NaN : await prova(t => contaCorse(codice, giorno, t));
    const categoria = voce.tratta || (Number.isInteger(prima) ? `Corsa #${prima + 1}` : 'Corsa');
    await prova(t => creaCorsa(codice, {
        id: voce.id, data: giorno, tipo: 'ENTRATA', categoria, metodo: voce.metodo, importo: voce.importo,
        ora: `${due(ora.getHours())}:${due(ora.getMinutes())}`
    }, t));
    return { giorno, categoria, inTurno: turnoVivo(turni, ora) !== null, aMemoria, detta, turni, numero: prima + 1 };
}

// IL PUNTO OGNI CINQUE CORSE
// Totale e media oraria della giornata, con gli stessi conti dell'app
// (euroOraVivo): in turno sulle ore fatte finora, a turno finito su quelle
// intere. Le corse si leggono solo quando tocca dirlo. Si ricorda fin dove si e'
// arrivati: se la quinta e' stata scritta a mano nell'app, o le letture erano
// finite, lo dice alla prima corsa dopo. Vuoto se non tocca o non si puo':
// la corsa e' gia' salvata, e un conto mancato non deve sembrare un errore.
async function puntoDellaGiornata(codice, fatta, ora) {
    try {
        let detto = null;
        try { detto = fm().fileExists(percorsoDi(FILE_PUNTO)) ? JSON.parse(fm().readString(percorsoDi(FILE_PUNTO))) : null; } catch (e) { /* come se non ci fosse */ }
        const fino = detto && detto.uid === codice.uid && detto.giorno === fatta.giorno ? Number(detto.corse) || 0 : 0;
        const tocca = (n) => Math.floor(n / PUNTO_OGNI) > Math.floor(fino / PUNTO_OGNI);
        const token = await gettone(codice, false);
        const n = Number.isInteger(fatta.numero) ? fatta.numero : await contaCorse(codice, fatta.giorno, token);
        if (!tocca(n)) return '';
        const corse = (await interroga(codice, 'taxi_records', [filtro('data', 'EQUAL', fatta.giorno)], token)).filter(m => m.tipo === 'ENTRATA');
        if (!tocca(corse.length)) return '';
        const incasso = corse.reduce((a, m) => a + importoDi(m.importo), 0);
        const media = euroAllOra(incasso, fatta.turni.filter(t => String(t.data) === fatta.giorno), ora);
        fm().writeString(percorsoDi(FILE_PUNTO), JSON.stringify({ uid: codice.uid, giorno: fatta.giorno, corse: corse.length }));
        // Importi nascosti nel widget: c'e' il cliente, e Siri parla forte.
        if (Keychain.contains(CHIAVE_NASCOSTI) && Keychain.get(CHIAVE_NASCOSTI) === 'si') return `. Sei a ${corse.length} corse`;
        return `. Sei a ${corse.length} corse: ${euro(incasso)}${media === null ? '' : `, media ${euro(media)} all'ora`}`;
    } catch (e) { return ''; }
}
function euroAllOra(incasso, turni, ora) {
    const vivo = turni.find(t => oreFinora(t, ora) !== null);
    // Un turno che deve ancora cominciare non ha ore da dividere. L'app invece le
    // conta: con due turni nella stessa giornata la sua media e' piu' bassa.
    const lavorati = turni.filter(t => t !== vivo && !isRiposo(t) && !(new Date(`${t.data}T${t.inizio}`) > ora));
    const ore = (vivo ? oreFinora(vivo, ora) : 0) + lavorati.reduce((a, t) => a + (parseFloat(t.ore) || 0), 0);
    return ore >= ORE_MINIME_EURO_ORA ? incasso / ore : null;
}

// ---------- le risposte ----------

const ggMm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const inBreve = (v) => `${euro(v.importo)} · ${nomeMetodo(v.metodo)}`;

function perche(e, ora) {
    const m = e && e.motivo;
    if (m === 'quota') { const d = new Date(ripartenzaLimite(ora.getTime())); return `Il Cloud è occupato o al limite (riparte al più tardi alle ${due(d.getHours())}:${due(d.getMinutes())})`; }
    if (m === 'turni' || m === 'giornata') return 'Le letture del Cloud sono finite e non so su quale giornata metterla';
    if (m === 'codice') return 'Il codice di accesso va rifatto (Scriptable › TaxiManager)';
    if (m === 'rifiutato') return 'Il Cloud rifiuta il codice di accesso';
    if (m === 'chiave') return 'La chiave del progetto è limitata';
    if (m === 'dato') return 'Il Cloud non accetta questa corsa: riscrivila in TaxiManager e toglila dallo script';
    if (m === 'riposo') return `Il ${ggMm(e.giorno)} è segnato come ${e.message}`;
    return 'Cloud non raggiungibile';
}

// Le corse rimaste indietro. La rete che manca ferma il giro; una corsa su
// un giorno di riposo, o che il Cloud non accetta, resta li' e non blocca le
// altre. Di quelle partite si riporta la giornata: il turno e' quello di
// adesso, e se nel frattempo e' stato corretto puo' non essere quella attesa.
async function spedisciArretrate(codice) {
    const fatte = []; let errore = null;
    for (const v of leggiAttesa().filter(x => x.uid === codice.uid)) {
        try { const { giorno } = await spedisci(codice, v); togliDaAttesa(v.id); fatte.push(`${inBreve(v)} (${ggMm(giorno)})`); }
        catch (e) { errore = e; if (!['riposo', 'dato', 'turni', 'giornata'].includes(e.motivo)) break; }
    }
    return { fatte, errore, restano: leggiAttesa().filter(x => x.uid === codice.uid) };
}

function codiceSalvato() {
    return Keychain.contains(CHIAVE_CODICE) ? leggiCodice(Keychain.get(CHIAVE_CODICE)) : null;
}

// La risposta quando non si capisce: prima quello che ha scritto la
// dettatura, che chi parla non vede, poi cosa fare. Due numeri staccati («14
// 50», «14, 50») possono essere un importo o un ripensamento: non si sceglie,
// si dice come dirlo.
function daRipetere(testo, motivo, importo, ancora) {
    // Chi si e' fermato a pensare sa gia' cosa manca: poche parole e si riapre
    // il microfono. L'elenco si legge solo se non basta.
    if (importo && !ancora) return `Ripeti il pagamento: ${euro(importo)}.`;
    const sentito = String(testo).replace(/\s+/g, ' ').trim();
    const breve = Array.from(sentito).length > 60 ? Array.from(sentito).slice(0, 60).join('').trim() + '…' : sentito;
    if (importo) return `Ripeti: ho sentito «${breve}». Per ${euro(importo)} manca il pagamento: di' solo ${ELENCO_PAGAMENTI}. Se la cifra è sbagliata, ridì tutto.`;
    // Solo i primi numeri della frase: piu' avanti sono quelli della via. E
    // con «euro», perche' «100 e 50» potrebbe essere 150.
    const due = sentito.match(/^\D*(\d{1,3}),? +(\d{2})(?![\d.,:]*\d)/);
    return `Ripeti: ho sentito «${breve}». ` + (due
        ? `Se è ${due[1]},${due[2]} di' ${due[1]} euro e ${due[2]}, e subito dopo il pagamento.`
        : motivo.charAt(0).toUpperCase() + motivo.slice(1));
}

// LA CORSA DETTA A META'
// Siri smette di ascoltare alla prima pausa: «150 €» arriva da solo, e a
// «Ripeti» viene naturale dire solo «POS». La cifra si tiene due minuti dalla
// prima volta, e solo se era una cifra e basta; la risposta vale solo se e' un
// pagamento chiaro. Se la risposta la corregge («e mezzo», «anzi») o parla
// d'altro, la cifra si dimentica: meglio ridire tutto che un incasso sbagliato.
const PAGAMENTO_SICURO = new RegExp(`^${PRIMA_DEL_PAGAMENTO}(?:${Object.values(MAI_STRADE).join('|')})${FINE_PAROLA}`, 'iu');
function leggiAMeta(testo, adesso) {
    const c = leggiRichiesta(testo);
    let m = null;
    try { m = fm().fileExists(percorsoDi(FILE_A_META)) ? JSON.parse(fm().readString(percorsoDi(FILE_A_META))) : null; } catch (e) { /* come se non ci fosse */ }
    if (!(m && adesso >= m.quando && adesso - m.quando < A_META_VALIDA_MS)) m = null;
    const dimentica = (esito) => { togliFile(FILE_A_META); return esito; };
    const tieni = (o) => fm().writeString(percorsoDi(FILE_A_META), JSON.stringify(Object.assign({ quando: adesso }, o)));
    // Tre righe sono del comando di prima: li' un incasso vuoto e' un errore.
    if (c.annullata || /[\r\n]/.test(String(testo))) return dimentica(Object.assign({}, c, { soloImporto: undefined }));

    const risposta = pulisci(String(testo).replace(/[\s\u00a0\u202f]+/g, ' ')).replace(/^(?:(?:sì|si|ok|ha|hanno|euro|€)[\s,]+)+/i, '');
    const conEuro = /€|(?:^|[^\p{L}])euro(?!\p{L})/iu.test(String(testo));
    if (m && m.tronca) {
        // «14 euro e», poi «50 POS» o «50»: sono i centesimi, non un incasso
        // da 50. Il «50 €» da solo pure: il segno lo mette anche la dettatura.
        const sola = c.soloImporto || (conEuro ? 0 : c.metodo && c.importo);
        if (Number.isInteger(sola) && sola > 0 && sola < 100)
            return { ripeti: 'la frase di prima era tagliata. Ridì tutto di fila, con la parola euro.' };
        m = null;
    }
    if (m && !conEuro || m && /^(?:€|euro)\s/i.test(String(testo).trim())) {
        const chiede = { ripeti: 'manca il pagamento.', soloImporto: m.importo, ancora: true };
        const nonChiaro = { ripeti: `non ho capito il pagamento. ${ESEMPIO}` };
        const p = pagamentoAllInizio(risposta);
        const n = interoAllInizio(risposta);
        if (p) {
            const intera = leggiFrase(`${m.importo.toFixed(2).replace('.', ',')} € ${risposta}`);
            // «importo», pausa, «25»: e' l'inizio di una cifra. Il pagamento e' «importi».
            if (p.metodo === 'Aggiunta importi' && !/importi(?!\p{L})/iu.test(risposta)) return dimentica(nonChiaro);
            if (!p.resto) return dimentica({ importo: m.importo, metodo: p.metodo, tratta: '' });
            // «POS 14,50» e' una frase intera; «POS 8 Gallery» puo' essere un nome.
            if (interoAllInizio(p.resto)) return dimentica(c.metodo && !c.tratta ? c : nonChiaro);
            // «posso ripetere», «importo errato», «il conto è...» non sono pagamenti.
            return intera.metodo && (p.metodo === 'WeTaxi' || PAGAMENTO_SICURO.test(risposta)) ? dimentica(intera) : dimentica(nonChiaro);
        }
        // «due buoni», «1 POS»: due euro, o il pagamento? E «otto POS» puo'
        // correggere la cifra: si ridice tutto.
        const q = n && pagamentoAllInizio(pulisci(n.resto));
        if (q && (!n.cifre || n.n === 1 || q.metodo === 'Buoni')) return dimentica(nonChiaro);
        if (c.ripeti && !c.soloImporto && !n && !/\d/.test(risposta) && !/^(?:e|virgola|punto)(?!\p{L})/iu.test(risposta) && !importoNellaTratta(risposta)) return chiede;
    }
    if (c.soloImporto) { tieni({ importo: c.soloImporto }); return c; }
    if (c.tronca) { tieni({ tronca: true }); return { ripeti: 'la frase è tagliata. Ridì tutto di fila, per esempio 14 euro e 50 POS.' }; }
    return dimentica(c);
}

const chiediGiornata = (voce) => `Ripeti: ${inBreve(voce)}, il turno è cominciato oggi o ieri? Di' solo oggi o ieri.`;
// A «Ripeti» viene naturale ridire tutta la frase: entro quattro minuti, con
// la stessa cifra e lo stesso pagamento, e' la stessa corsa. Due tratte
// diverse no, e nemmeno dopo: puo' essere un'altra.
function eRidetta(voce, c, passati) {
    const t = x => String(x || '').replace(/(?:^|\s+)(?:di\s+)?(?:oggi|ieri)$/i, '').toLowerCase();
    return passati >= 0 && passati <= RIDETTA_MS && !!c.metodo && c.importo === voce.importo && c.metodo === voce.metodo
        && (!t(c.tratta) || !t(voce.tratta) || t(c.tratta) === t(voce.tratta));
}
const ANNULLA_CHIARO = /^(?:no[\s,]+)?(?:annulla|cancella)(?:la|re)?(?:\s+(?:(?:la|questa)\s+)?(?:corsa|tutto))?(?:\s+(?:di\s+)?(?:oggi|ieri))?[.!]?$/i;
// La risposta a «oggi o ieri?». null: non c'e' una domanda aperta, o la frase
// e' un'altra corsa, e si va avanti come sempre (la prima resta in attesa).
async function rispondiGiornata(testo, ora) {
    const { chiesta, detta } = giornataFile();
    if (!chiesta) return null;
    const codice = codiceSalvato(), adesso = ora.getTime();
    const voce = leggiAttesa().find(x => x.id === chiesta.id);
    const chiudi = (d) => scriviGiornata({ detta: d || detta, ultima: chiesta });
    if (!codice || !voce || voce.uid !== codice.uid || adesso < chiesta.quando || adesso - chiesta.quando > DOMANDA_VALIDA_MS) { chiudi(); return null; }
    const ferma = (motivo, forse) => `In attesa: ${inBreve(voce)}. ${motivo}. La corsa è sul telefono e parte la prossima volta: non riscriverla.${forse ? ' Potrebbe essere già arrivata.' : ''}`;
    // «Oggi alle 6»: l'ora non e' un incasso.
    const frase = String(testo).trim().replace(/\s+(?:alle|dalle|verso le)\s+(?:ore\s+)?\d{1,2}(?:[:.,]\d{2}|\s+e\s+\d{2})?(?![\d,.:])/i, '');
    const c = leggiRichiesta(testo);
    const stessa = eRidetta(voce, c, adesso - chiesta.quando);
    const scelta = stessa || !/\d/.test(frase) && !c.metodo ? rispostaGiornata(frase) : null;
    if (!scelta) {
        if (ANNULLA_CHIARO.test(frase)) { chiudi(); togliDaAttesa(voce.id); return `Annullata: ${inBreve(voce)} non è stata salvata.`; }
        const altra = !stessa && (/\d/.test(frase) || c.metodo || c.soloImporto || c.tronca);
        if (altra) { chiudi(); return c.annullata ? ferma('Quella di prima non è annullata') : null; }
        // Il silenzio e «basta» non cancellano una corsa gia' detta. E dopo due
        // risposte non capite si smette di chiedere.
        if (c.annullata || chiesta.volte >= 2) { chiudi(); return ferma('Non so se è di oggi o di ieri'); }
        scriviGiornata({ detta, chiesta: Object.assign({}, chiesta, { volte: (chiesta.volte || 1) + 1 }) });
        return chiediGiornata(voce);
    }
    const allora = new Date(voce.quando);
    const giorno = scelta === 'oggi' ? isoDi(allora) : spostaGiorno(isoDi(allora), -1);
    scriviAttesa(leggiAttesa().map(x => x.id === voce.id ? Object.assign({}, x, { giorno }) : x));
    chiudi({ uid: codice.uid, data: isoDi(allora), scelta, quando: voce.quando });
    scadenza = Date.now() + TEMPO_CORSA_MS;
    const a = await spedisciArretrate(codice);
    if (a.restano.some(x => x.id === voce.id)) return ferma(perche(a.errore, ora), a.errore.forse);
    return `Salvata: ${a.fatte.join('; ')}.${a.restano.length ? ` Ancora in attesa: ${a.restano.length} (apri lo script in Scriptable).` : ''}`;
}

async function nuovaCorsa(testo, ora) {
    const risposta = await rispondiGiornata(testo, ora);
    if (risposta) return risposta;
    const c = leggiAMeta(testo, ora.getTime());
    if (c.annullata) return 'Annullata: nessuna corsa salvata.';
    // «Ripeti» in testa: il comando rapido lo riconosce e rifa' la domanda.
    if (c.ripeti) return daRipetere(testo, c.ripeti, c.soloImporto, c.ancora);
    if (c.errore) return `NON salvata: ${c.errore}`;
    const codice = codiceSalvato();
    if (!codice) return 'NON salvata: apri Scriptable e collega prima lo script TaxiManager (quello del widget).';
    if (daConfermare(c, ora.getTime()))
        return /[\r\n]/.test(String(testo).trim())
            ? `NON salvata: ${euro(c.importo)} per una corsa sola? Se è giusto rifai il comando con la stessa cifra e lo stesso pagamento.`
            : `Ripeti: ${euro(c.importo)} per una corsa sola? Se è giusto di' ancora ${String(c.importo).replace('.', ',')} euro ${nomeMetodo(c.metodo)}, se no la frase corretta.`;

    // La domanda si e' chiusa senza risposta e la corsa viene ridetta: e' ancora
    // in attesa, non se ne crea un'altra.
    const { ultima } = giornataFile();
    const ridetta = ultima && leggiAttesa().find(x => x.id === ultima.id && x.uid === codice.uid && !x.giorno && eRidetta(x, c, ora.getTime() - ultima.quando));
    const voce = ridetta || { id: String(ora.getTime()) + String(Math.floor(Math.random() * 1000)).padStart(3, '0'),
        uid: codice.uid, quando: ora.getTime(), importo: c.importo, metodo: c.metodo, tratta: c.tratta };
    if (!ridetta) scriviAttesa(leggiAttesa().concat(voce));

    const inizio = Date.now();
    scadenza = inizio + TEMPO_CORSA_MS;
    const rotti = illeggibili() ? ' Attenzione: apri lo script in Scriptable, un elenco di corse in attesa non si legge.' : '';
    // Prima quella di adesso, che ha chi aspetta la risposta; poi le arretrate.
    let fatta;
    try {
        fatta = await spedisci(codice, voce);
    } catch (e) {
        if (e.motivo === 'riposo') {
            togliDaAttesa(voce.id);
            return `NON salvata: ${perche(e, ora)}. Cambia il tipo di giornata in TaxiManager e rifai il comando.`;
        }
        if (e.motivo === 'giornata') {
            scriviGiornata({ chiesta: { id: voce.id, quando: ora.getTime() }, detta: giornataFile().detta });
            return chiediGiornata(voce);
        }
        const n = leggiAttesa().filter(x => x.uid === codice.uid).length;
        if (e.motivo === 'dato') return `NON salvata: ${inBreve(voce)}. ${perche(e, ora)}.${rotti}`;
        return `In attesa: ${inBreve(voce)}. ${perche(e, ora)}. La corsa è sul telefono e parte la prossima volta: non riscriverla.${e.forse ? ' Potrebbe essere già arrivata.' : ''}${n > 1 ? ` In attesa: ${n} corse.` : ''}${rotti}`;
    }
    togliDaAttesa(voce.id);
    let frase = `Salvata: ${inBreve(voce)} · ${fatta.categoria}`;
    // Fuori turno si dice sempre il giorno: di notte, se il turno non e' ancora
    // arrivato sul Cloud, la corsa va su oggi e bisogna accorgersene.
    if (fatta.giorno !== isoDi(ora) || !fatta.inTurno) frase += ` · giornata del ${ggMm(fatta.giorno)}`;
    if (fatta.aMemoria && !fatta.detta) frase += ' · turni non controllati (letture del Cloud finite)';
    else if (!fatta.aMemoria && !fatta.inTurno) frase += ' · fuori turno';
    let a = { fatte: [], errore: null, restano: leggiAttesa().filter(x => x.uid === codice.uid) };
    if (a.restano.length && Date.now() - inizio < SVELTA_MS) {
        scadenza = inizio + TEMPO_ARRETRATE_MS;
        a = await spedisciArretrate(codice);
    }
    // Con le arretrate il numero e' cambiato: si riconta.
    if (a.fatte.length) fatta.numero = NaN;
    if (Date.now() - inizio < SVELTA_MS) {
        scadenza = inizio + TEMPO_ARRETRATE_MS;
        frase += await puntoDellaGiornata(codice, fatta, ora);
    }
    if (a.fatte.length) frase += `. Partite anche quelle in attesa: ${a.fatte.join('; ')}`;
    if (a.restano.length) frase += `. Ancora in attesa: ${a.restano.length}${a.errore ? `, ${perche(a.errore, ora)}` : ''} (apri lo script in Scriptable)`;
    return frase + '.' + rotti;
}

// ---------- aperto a mano in Scriptable ----------

async function avviso(titolo, testo, tasti, rosso) {
    const a = new Alert();
    a.title = titolo; a.message = testo;
    tasti.forEach((t, i) => i === rosso ? a.addDestructiveAction(t) : a.addAction(t));
    a.addCancelAction('Chiudi');
    return a.presentAlert();
}

async function menu(ora) {
    const codice = codiceSalvato();
    if (!codice) { await avviso('Da collegare', 'Apri lo script TaxiManager (quello del widget) e incolla lì il codice: vale anche per le corse.', []); return; }
    const tutte = leggiAttesa();
    const mie = tutte.filter(x => x.uid === codice.uid);
    const altre = tutte.length - mie.length, rotti = illeggibili();
    const note = (altre ? `\n\nDi un altro account: ${altre} in attesa, partono solo col suo codice.` : '')
        + (rotti ? `\n\nUn elenco di corse in attesa non si legge: è messo da parte nei file di Scriptable (${ILLEGGIBILI}…). Controlla in TaxiManager gli incassi di questi giorni.` : '');
    if (!mie.length) { await avviso('Nuova corsa', `Collegato. Nessuna corsa in attesa.\n\nLe corse si registrano dal comando rapido.${note}`, []); return; }
    const elenco = mie.map(v => `${ggMm(isoDi(new Date(v.quando)))} ${inBreve(v)}${v.tratta ? ' · ' + v.tratta : ''}`).join('\n');
    const scelta = await avviso(mie.length === 1 ? '1 corsa in attesa' : `${mie.length} corse in attesa`, elenco + note, ['Invia adesso', 'Cancella quelle in attesa'], 1);
    if (scelta === 0) {
        const a = await spedisciArretrate(codice);
        await avviso('Nuova corsa', `Inviate: ${a.fatte.length}${a.fatte.length ? '\n' + a.fatte.join('\n') + '\n' : '. '}In attesa: ${a.restano.length}.${a.errore ? '\n' + perche(a.errore, ora) + '.' : ''}`, []);
    }
    if (scelta === 1) {
        const ok = await avviso('Cancellarle?', `Queste corse non arriveranno in TaxiManager:\n${elenco}`, ['Cancella'], 0);
        const via = new Set(mie.map(x => x.id));
        if (ok === 0) scriviAttesa(leggiAttesa().filter(x => !via.has(x.id)));
    }
}

// Per la prova automatica (prove/testNuovaCorsa.mjs).
globalThis.__taximanagerCorsa = { leggiImporto, leggiRichiesta, nuovaCorsa, menu, METODI, SOGLIA_CORSA_STRANA };

if (!globalThis.__taximanagerProva) {
    const dato = args.shortcutParameter;
    if (dato === null || dato === undefined) {
        if (config.runsInApp) await menu(new Date());
        else Script.setShortcutOutput('NON salvata: nel comando rapido manca il testo nel campo «Parameter» di Run Script.');
    } else {
        let frase;
        // Se qualcosa si rompe non si promette niente: si dice dove guardare.
        try { frase = await nuovaCorsa(dato, new Date()); }
        catch (e) { frase = `Qualcosa non ha funzionato (${e && e.message || e}). Prima di riscrivere la corsa guarda in TaxiManager e nello script NuovaCorsa in Scriptable.`; }
        Script.setShortcutOutput(frase);
    }
    Script.complete();
}

// ============================================================
//  FINE DEL PROGRAMMA. Se in Scriptable non vedi questa riga, il
//  testo e' stato copiato a meta': ricopialo tutto.
// ============================================================
