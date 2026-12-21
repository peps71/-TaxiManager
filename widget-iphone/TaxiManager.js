// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: yellow; icon-glyph: taxi;

// ============================================================
//  TAXIMANAGER: IL WIDGET PER IPHONE (per l'app Scriptable)
//  Corse e incasso di oggi e della settimana sulla schermata Home (e
//  sulla schermata di blocco), letti dal Cloud di TaxiManager.
//  SOLO LETTURE: questo programma non scrive, non cambia e non cancella
//  niente. Il percorso dei dati e' quello dell'app (appId fisso):
//  artifacts/taximanager-2026/users/<il tuo id>/taxi_records e taxi_shifts.
//
//  Come si collega: in TaxiManager, Gestione > Backup e impostazioni >
//  «Copia il codice per il widget iPhone», poi si avvia questo programma
//  dentro Scriptable e si sceglie «Incolla il codice». Il codice resta nel
//  portachiavi di Scriptable (Keychain), sul telefono e basta.
//
//  Le regole dei conti sono quelle dell'app (index.html), ricopiate:
//   - una corsa e' una riga ENTRATA, l'incasso la somma degli importi letti
//     come parseFloat (importoDi);
//   - la giornata e' quella di lavoro: dopo mezzanotte, con il turno
//     cominciato ieri ancora in corso, e' ancora ieri (giornoDiLavoroAdesso),
//     ma non oltre capodanno; il turno finisce prima se le ore scritte a mano
//     sono gia' state lavorate, pausa dello Spezzato tolta (oreFinora);
//   - la settimana va da lunedi'.
//  Se cambiano la', vanno cambiate anche qui (la prova testWidgetIphone.mjs
//  confronta i due conti).
//
//  Nel widget, «Parameter» (tieni premuto > Modifica widget):
//    nascondi  -> gli importi diventano asterischi (le corse restano)
//    mostra    -> gli importi si vedono anche se nel programma e' scelto
//                 di nasconderli
// ============================================================

const PROGETTO = 'taximanager-5ac5b';
const APP_ID = 'taximanager-2026';
const SITO = 'https://peps71.github.io/-TaxiManager/';
const CHIAVE_CODICE = 'taximanager_widget_codice';
const CHIAVE_TOKEN = 'taximanager_widget_token';
const CHIAVE_NASCOSTI = 'taximanager_widget_nascosti';
const FILE_COPIA = 'taximanager-widget-ultimo.json';

// Lo Spezzato di serie: l'unico modello con la pausa (SHIFT_PRESETS dell'app).
const SPEZZATO = { label: 'Lo spezzato (7:30-13:00 / 15:00-21:30)', inizio: '07:30', fine: '21:30', pausaInizio: '13:00', pausaFine: '15:00' };

// ---------- i conti (copiati dall'app) ----------

const due = (n) => String(n).padStart(2, '0');
function isoDi(d) { return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`; }
function spostaGiorno(iso, delta) {
    const [a, m, g] = iso.split('-').map(Number);
    return isoDi(new Date(a, m - 1, g + delta));
}
const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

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

// oreFinora() dell'app: null se il turno non e' in corso adesso.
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

// giornoDiLavoroAdesso() dell'app, con i turni da ieri in poi.
function giornoDiLavoro(turni, ora) {
    const oggi = isoDi(ora);
    const ieri = spostaGiorno(oggi, -1);
    // L'app li scorre per data decrescente (perDataDecrescente): con due turni
    // vivi vince quello di oggi. Firestore li manda in ordine crescente.
    const vivo = (turni || []).filter(t => String(t.data || '') >= ieri)
        .sort((a, b) => String(b.data).localeCompare(String(a.data)))
        .find(t => oreFinora(t, ora) !== null);
    if (vivo && String(vivo.data) === ieri && String(vivo.data).slice(0, 4) === oggi.slice(0, 4)) return ieri;
    return oggi;
}

function lunediDi(iso) {
    const [a, m, g] = iso.split('-').map(Number);
    const d = new Date(a, m - 1, g);
    const daLunedi = (d.getDay() + 6) % 7;
    return spostaGiorno(iso, -daLunedi);
}

function riepilogo(movimenti, giorno) {
    const lunedi = lunediDi(giorno);
    const r = { giorno, lunedi, oggi: { corse: 0, incasso: 0 }, settimana: { corse: 0, incasso: 0 } };
    for (const m of movimenti) {
        if (m.tipo !== 'ENTRATA') continue;
        const d = String(m.data || '');
        if (!DATA_ISO.test(d) || d < lunedi || d > giorno) continue;
        const imp = importoDi(m.importo);
        r.settimana.corse++; r.settimana.incasso += imp;
        if (d === giorno) { r.oggi.corse++; r.oggi.incasso += imp; }
    }
    return r;
}

// «1.234,50 €», con il meno tipografico come l'app.
function euro(x) {
    const s = Math.abs(x).toFixed(2).split('.');
    const intero = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const meno = x < 0 && Math.abs(x) >= 0.005 ? '−' : '';
    return `${meno}${intero},${s[1]} €`;
}
const corseTesto = (n) => n === 1 ? '1 corsa' : `${n} corse`;

// ---------- il codice e l'accesso ----------

// Il codice che copia TaxiManager: «TMW1.» e poi un JSON in base64 (tutto
// ASCII). Scriptable decodifica con Data; fuori (nella prova) con atob.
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

async function chiedi(url, metodo, corpo, intestazioni) {
    const r = new Request(url);
    r.method = metodo;
    r.headers = intestazioni || {};
    if (corpo !== undefined) r.body = corpo;
    r.timeoutInterval = 20;
    let risposta;
    try { risposta = await r.loadJSON(); }
    catch (e) { throw new Fermo('rete', String(e && e.message || e)); }
    const stato = r.response ? r.response.statusCode : 0;
    return { stato, risposta };
}

// Il gettone per Firestore dura un'ora: si chiede col codice e si riusa.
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

// I valori di Firestore arrivano «tipizzati»: si riportano a valori semplici.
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
    if (stato !== 200 || !Array.isArray(risposta)) throw new Fermo('rete', 'HTTP ' + stato);
    return risposta.filter(x => x && x.document).map(x => {
        const f = x.document.fields || {};
        const o = {};
        for (const k of Object.keys(f)) o[k] = valore(f[k]);
        return o;
    });
}

const filtro = (campo, op, testo) => ({ field: { fieldPath: campo }, op, value: { stringValue: testo } });

async function leggiDalCloud(codice, ora) {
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
    const ieri = spostaGiorno(isoDi(ora), -1);
    const turni = await prova(t => interroga(codice, 'taxi_shifts', [filtro('data', 'GREATER_THAN_OR_EQUAL', ieri)], t));
    const giorno = giornoDiLavoro(turni, ora);
    const lunedi = lunediDi(giorno);
    const movimenti = await prova(t => interroga(codice, 'taxi_records', [
        filtro('data', 'GREATER_THAN_OR_EQUAL', lunedi),
        filtro('data', 'LESS_THAN_OR_EQUAL', giorno)
    ], t));
    return riepilogo(movimenti, giorno);
}

// ---------- la memoria sul telefono ----------

function fm() { return FileManager.local(); }
function percorsoCopia() { return fm().joinPath(fm().documentsDirectory(), FILE_COPIA); }
function leggiCopia() {
    try { return fm().fileExists(percorsoCopia()) ? JSON.parse(fm().readString(percorsoCopia())) : null; }
    catch (e) { return null; }
}
function salvaCopia(r, uid) { fm().writeString(percorsoCopia(), JSON.stringify({ r, uid, quando: Date.now() })); }
function dimenticaTutto() {
    for (const k of [CHIAVE_CODICE, CHIAVE_TOKEN]) if (Keychain.contains(k)) Keychain.remove(k);
    try { if (fm().fileExists(percorsoCopia())) fm().remove(percorsoCopia()); } catch (e) { /* pazienza */ }
}
function codiceSalvato() {
    return Keychain.contains(CHIAVE_CODICE) ? leggiCodice(Keychain.get(CHIAVE_CODICE)) : null;
}
function nascostiScelti(famiglia) {
    const p = String((typeof args !== 'undefined' && args.widgetParameter) || '').trim().toLowerCase();
    if (p === 'nascondi') return true;
    if (p === 'mostra') return false;
    // Sulla schermata di blocco si legge senza sbloccare: li' gli importi
    // stanno nascosti, a meno di scrivere «mostra» nel parametro.
    if (String(famiglia || '').startsWith('accessory')) return true;
    return Keychain.contains(CHIAVE_NASCOSTI) && Keychain.get(CHIAVE_NASCOSTI) === 'si';
}

// ---------- il disegno ----------

const C = {
    fondo: new Color('#1c1917'), testo: new Color('#faf9f6'),
    tenue: new Color('#faf9f6', 0.6), giallo: new Color('#facc15'), rosso: new Color('#f87171')
};

function oraBreve(ms, ora) {
    const d = new Date(ms);
    const hm = `${due(d.getHours())}:${due(d.getMinutes())}`;
    return isoDi(d) === isoDi(ora) ? hm : `${due(d.getDate())}/${due(d.getMonth() + 1)} ${hm}`;
}

function disegna({ r, quando, stato, nascosti, famiglia, ora }) {
    const w = new ListWidget();
    w.url = SITO;
    // iOS decide quando ridisegnare: si chiede ogni quarto d'ora.
    w.refreshAfterDate = new Date(ora.getTime() + 15 * 60000);
    const imp = (x) => nascosti ? '€ ****' : euro(x);
    const nota = stato === 'ok' ? `agg. ${oraBreve(quando, ora)}`
        : stato === 'rete' && r ? `agg. ${oraBreve(quando, ora)} · senza rete`
        : stato === 'codice' ? 'Codice da rifare: apri Scriptable'
        : stato === 'rifiutato' ? 'Il Cloud rifiuta il codice: rifallo'
        : stato === 'chiave' ? 'Chiave del progetto limitata'
        : stato === 'manca' ? 'Da collegare: apri Scriptable'
        : 'Cloud non raggiungibile';
    // Oggi non e' la giornata di lavoro (lettura di notte col turno di ieri
    // ancora aperto): si dice quale giorno e'.
    const etichettaOggi = r && r.giorno !== isoDi(ora) ? `Giornata ${r.giorno.slice(8, 10)}/${r.giorno.slice(5, 7)}` : 'Oggi';

    if (famiglia === 'accessoryCircular') {
        // Il tondino della schermata di blocco: solo le corse di oggi.
        const t = w.addText(r ? String(r.oggi.corse) : '–'); t.font = Font.boldSystemFont(20); t.centerAlignText();
        const s = w.addText('corse'); s.font = Font.systemFont(10); s.centerAlignText();
        return w;
    }
    if (famiglia === 'accessoryRectangular' || famiglia === 'accessoryInline') {
        const t = w.addText(r ? `${etichettaOggi} ${corseTesto(r.oggi.corse)} · ${imp(r.oggi.incasso)}` : 'TaxiManager: ' + nota);
        t.font = Font.semiboldSystemFont(13); t.lineLimit = 1; t.minimumScaleFactor = 0.7;
        if (famiglia === 'accessoryRectangular' && r) {
            const s = w.addText(`Sett. ${corseTesto(r.settimana.corse)} · ${imp(r.settimana.incasso)}`);
            s.font = Font.systemFont(12); s.lineLimit = 1; s.minimumScaleFactor = 0.7;
        }
        return w;
    }

    w.backgroundColor = C.fondo;
    w.setPadding(12, 14, 12, 14);
    const testa = w.addText('TaxiManager');
    testa.font = Font.heavySystemFont(13); testa.textColor = C.giallo;
    w.addSpacer(6);

    if (!r) {
        const a = w.addText(nota);
        a.font = Font.semiboldSystemFont(14); a.textColor = C.testo;
        w.addSpacer();
        return w;
    }

    const blocco = (pila, titolo, s) => {
        const t = pila.addText(titolo); t.font = Font.mediumSystemFont(11); t.textColor = C.tenue;
        const i = pila.addText(imp(s.incasso)); i.font = Font.boldSystemFont(famiglia === 'small' ? 18 : 21);
        i.textColor = C.testo; i.minimumScaleFactor = 0.6; i.lineLimit = 1;
        const c = pila.addText(corseTesto(s.corse)); c.font = Font.systemFont(12); c.textColor = C.tenue;
    };
    // Le misure di Scriptable: small, medium, large, extraLarge, accessory*.
    if (famiglia === 'small') {
        const p = w.addStack(); p.layoutVertically();
        blocco(p, etichettaOggi, r.oggi); p.addSpacer(4); blocco(p, 'Settimana', r.settimana);
    } else {
        const riga = w.addStack(); riga.layoutHorizontally();
        const a = riga.addStack(); a.layoutVertically(); blocco(a, etichettaOggi, r.oggi);
        riga.addSpacer();
        const b = riga.addStack(); b.layoutVertically(); blocco(b, 'Settimana', r.settimana);
        riga.addSpacer();
    }
    w.addSpacer();
    const n = w.addText(nota);
    n.font = Font.systemFont(10); n.textColor = stato === 'ok' || stato === 'rete' ? C.tenue : C.rosso;
    n.rightAlignText();
    return w;
}

// ---------- il giro ----------

async function preparaWidget(ora) {
    const codice = codiceSalvato();
    const famiglia = (typeof config !== 'undefined' && config.widgetFamily) || 'medium';
    const nascosti = nascostiScelti(famiglia);
    if (!codice) return disegna({ r: null, stato: 'manca', nascosti, famiglia, ora });
    const copia = leggiCopia();
    const copiaMia = copia && copia.uid === codice.uid ? copia : null;
    try {
        const r = await leggiDalCloud(codice, ora);
        salvaCopia(r, codice.uid);
        return disegna({ r, quando: Date.now(), stato: 'ok', nascosti, famiglia, ora });
    } catch (e) {
        const motivo = e && e.motivo || 'rete';
        // Senza rete restano i numeri dell'ultima lettura, con la loro ora.
        // Con il codice rifiutato no: potrebbero essere di un altro account.
        const tieni = motivo === 'rete' && copiaMia;
        return disegna({ r: tieni ? copiaMia.r : null, quando: tieni ? copiaMia.quando : 0, stato: motivo, nascosti, famiglia, ora });
    }
}

async function avviso(titolo, testo, tasti) {
    const a = new Alert();
    a.title = titolo; a.message = testo;
    tasti.forEach(t => a.addAction(t));
    a.addCancelAction('Chiudi');
    return a.presentAlert();
}

async function menu() {
    const codice = codiceSalvato();
    if (!codice) {
        const scelta = await avviso('Collega il widget',
            'In TaxiManager apri Gestione › Backup e impostazioni e tocca «Copia il codice per il widget iPhone». Poi torna qui.\n\nIl codice è una chiave del tuo account: chi lo ha può leggere e cambiare i tuoi dati. Incollalo solo qui, non mandarlo a nessuno.',
            ['Incolla il codice']);
        if (scelta !== 0) return;
        const nuovo = leggiCodice(Pasteboard.pasteString());
        if (!nuovo) { await avviso('Codice non valido', 'Negli appunti non c\'è un codice di TaxiManager. Copialo di nuovo dall\'app e riprova.', []); return; }
        Keychain.set(CHIAVE_CODICE, nuovo.testo);
        if (Keychain.contains(CHIAVE_TOKEN)) Keychain.remove(CHIAVE_TOKEN);
        // Gli appunti si svuotano: il codice non resta in giro.
        Pasteboard.copyString('');
        await (await preparaWidget(new Date())).presentMedium();
        return;
    }
    const nascosti = Keychain.contains(CHIAVE_NASCOSTI) && Keychain.get(CHIAVE_NASCOSTI) === 'si';
    const scelta = await avviso('TaxiManager widget', 'Il widget è collegato.',
        ['Vedi il widget', nascosti ? 'Mostra gli importi' : 'Nascondi gli importi', 'Scollega']);
    if (scelta === 0) await (await preparaWidget(new Date())).presentMedium();
    if (scelta === 1) Keychain.set(CHIAVE_NASCOSTI, nascosti ? 'no' : 'si');
    if (scelta === 2) {
        const ok = await avviso('Scollegare il widget?', 'Il codice si cancella da questo telefono (ma non si revoca: vedi le istruzioni). Per ricollegarlo servirà un codice nuovo dall\'app.', ['Scollega']);
        if (ok === 0) dimenticaTutto();
    }
}

// Per la prova automatica (prove/testWidgetIphone.mjs): i conti si
// possono chiamare da fuori. Dentro Scriptable non cambia niente.
globalThis.__taximanagerWidget = { importoDi, oreFinora, giornoDiLavoro, lunediDi, riepilogo, euro, leggiCodice, preparaWidget };

if (!globalThis.__taximanagerProva) {
    if (config.runsInWidget || config.runsInAccessoryWidget) {
        Script.setWidget(await preparaWidget(new Date()));
    } else {
        await menu();
    }
    Script.complete();
}
