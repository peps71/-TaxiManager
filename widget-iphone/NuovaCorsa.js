// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: plus-circle;

// ============================================================
//  TAXIMANAGER: NUOVA CORSA (per l'app Scriptable e Comandi Rapidi)
//  Il comando rapido chiede incasso, pagamento e tratta, e li passa qui
//  come testo su tre righe:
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

function leggiRichiesta(testo) {
    const righe = String(testo === null || testo === undefined ? '' : testo).split(/\r?\n/);
    const importo = leggiImporto(righe[0]);
    if (!Number.isFinite(importo)) return { errore: 'l\'incasso non si legge. Scrivilo in cifre, per esempio 18,50.' };
    if (importo <= 0) return { errore: 'una corsa non può valere zero.' };
    const metodo = METODI[String(righe[1] || '').trim().toLowerCase()];
    if (!metodo) return { errore: 'il pagamento non si riconosce. Controlla l\'elenco nel comando rapido.' };
    // Array.from taglia per caratteri interi: slice() spezzerebbe un'emoji.
    const tratta = Array.from(righe.slice(2).join(' ').replace(/\s+/g, ' ').trim()).slice(0, 120).join('');
    return { importo, metodo, tratta };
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

// «Corsa #5»: quante corse ha gia' la giornata. Il conto lo fa Firestore
// (una lettura sola, non una per corsa). Se non lo sa fare la corsa si
// chiama «Corsa» e basta: per un nome non si ferma un incasso.
async function nomeAutomatico(codice, giorno, token) {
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
    return Number.isInteger(n) ? `Corsa #${n + 1}` : 'Corsa';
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
    const turni = await prova(t => interroga(codice, 'taxi_shifts', [filtro('data', 'GREATER_THAN_OR_EQUAL', ieri)], t));
    const giorno = giornoDiLavoro(turni, ora);
    const turno = turni.find(t => String(t.data) === giorno);
    if (isRiposo(turno)) throw Object.assign(new Fermo('riposo', String(turno.turno || 'riposo')), { giorno });
    const categoria = voce.tratta || await prova(t => nomeAutomatico(codice, giorno, t));
    await prova(t => creaCorsa(codice, {
        id: voce.id, data: giorno, tipo: 'ENTRATA', categoria, metodo: voce.metodo, importo: voce.importo,
        ora: `${due(ora.getHours())}:${due(ora.getMinutes())}`
    }, t));
    return { giorno, categoria, inTurno: turnoVivo(turni, ora) !== null };
}

// ---------- le risposte ----------

const ggMm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const inBreve = (v) => `${euro(v.importo)} · ${nomeMetodo(v.metodo)}`;

function perche(e, ora) {
    const m = e && e.motivo;
    if (m === 'quota') { const d = new Date(ripartenzaLimite(ora.getTime())); return `Il Cloud è al limite di oggi (riparte alle ${due(d.getHours())}:${due(d.getMinutes())})`; }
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
        catch (e) { errore = e; if (e.motivo !== 'riposo' && e.motivo !== 'dato') break; }
    }
    return { fatte, errore, restano: leggiAttesa().filter(x => x.uid === codice.uid) };
}

function codiceSalvato() {
    return Keychain.contains(CHIAVE_CODICE) ? leggiCodice(Keychain.get(CHIAVE_CODICE)) : null;
}

async function nuovaCorsa(testo, ora) {
    const c = leggiRichiesta(testo);
    if (c.errore) return `NON salvata: ${c.errore}`;
    const codice = codiceSalvato();
    if (!codice) return 'NON salvata: apri Scriptable e collega prima lo script TaxiManager (quello del widget).';
    if (daConfermare(c, ora.getTime()))
        return `NON salvata: ${euro(c.importo)} per una corsa sola? Se è giusto rifai il comando con la stessa cifra e lo stesso pagamento.`;

    const voce = { id: String(ora.getTime()) + String(Math.floor(Math.random() * 1000)).padStart(3, '0'),
        uid: codice.uid, quando: ora.getTime(), importo: c.importo, metodo: c.metodo, tratta: c.tratta };
    scriviAttesa(leggiAttesa().concat(voce));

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
        const n = leggiAttesa().filter(x => x.uid === codice.uid).length;
        if (e.motivo === 'dato') return `NON salvata: ${inBreve(voce)}. ${perche(e, ora)}.${rotti}`;
        return `In attesa: ${inBreve(voce)}. ${perche(e, ora)}. La corsa è sul telefono e parte la prossima volta: non riscriverla.${e.forse ? ' Potrebbe essere già arrivata.' : ''}${n > 1 ? ` In attesa: ${n} corse.` : ''}${rotti}`;
    }
    togliDaAttesa(voce.id);
    let frase = `Salvata: ${inBreve(voce)} · ${fatta.categoria}`;
    // Fuori turno si dice sempre il giorno: di notte, se il turno non e' ancora
    // arrivato sul Cloud, la corsa va su oggi e bisogna accorgersene.
    if (fatta.giorno !== isoDi(ora) || !fatta.inTurno) frase += ` · giornata del ${ggMm(fatta.giorno)}`;
    if (!fatta.inTurno) frase += ' · fuori turno';
    let a = { fatte: [], errore: null, restano: leggiAttesa().filter(x => x.uid === codice.uid) };
    if (a.restano.length && Date.now() - inizio < SVELTA_MS) {
        scadenza = inizio + TEMPO_ARRETRATE_MS;
        a = await spedisciArretrate(codice);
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
