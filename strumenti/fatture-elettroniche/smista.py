#!/usr/bin/env python3
"""Smista le fatture elettroniche del tassista in un foglio Excel da aprire con Numbers.

Legge i file del cassetto fiscale (o arrivati per mail): XML FatturaPA, gli
stessi firmati (.xml.p7m, anche in base64) e gli archivi .zip, anche uno
dentro l'altro. Legge anche l'elenco .csv che il portale «Fatture e
Corrispettivi» esporta: lì non ci sono le righe delle fatture, quindi la
categoria si indovina solo dal nome del fornitore. Divide le fatture in RICEVUTE (le spese, per categoria) ed
EMESSE (per cliente), fa il riepilogo mese per mese e mette da parte quelle
da controllare.

    python3 strumenti/fatture-elettroniche/smista.py CARTELLA_O_FILE... \\
        [--piva 01234567890] [--anno 2026] [--uscita messaggi/fatture_2026.xlsx]

Solo libreria standard di Python: gira sul Mac così com'è, senza installare
niente. Non manda niente in rete. Lo usa l'agente segretario-messaggi; i
file dei clienti e il foglio stanno in messaggi/, che git ignora.

Le categorie sono quelle delle spese di TaxiManager (CATEGORIE_USCITA in
index.html), più Telefono, Vettura (rate/acquisto) e Altro, che nelle
fatture capitano spesso. La categoria è una PROPOSTA: cosa si scarica e
quanto lo decide il commercialista.
"""

import argparse
import base64
import csv
import io
import re
import sys
import lzma
import os
import zipfile
import zlib
import datetime as dt
from collections import Counter, defaultdict
from decimal import Decimal, InvalidOperation
from xml.etree import ElementTree as ET

# ---------------------------------------------------------------------------
# Le categorie, in ordine di precedenza: la prima che riconosce una riga vince.
# Le parole si cercano nella descrizione della riga e nel nome del fornitore.

CATEGORIE = [
    ('Assicurazione', r'assicurazion|assicurativ|polizz|\brca\b|premio assicurativo|insurance|\bunipol|generali italia|allianz|axa\b|reale mutua|itas mutua|vittoria assicurazioni|zurich'),
    ('Commercialista', r'commercialist|consulenza (fiscale|contabile|tributaria)|contabilit|tenuta (della )?contabilit|dichiarazione dei redditi|modello (unico|redditi|730)|elaborazione (dati|paghe)|\bcaf\b|centro di assistenza fiscale'),
    ('Telefono', r'telefon|\btim\b|telecom italia|vodafone|windtre|wind tre|\biliad\b|fastweb|\bho\. ?mobile|\bkena\b|very mobile|traffico (voce|dati)|ricarica telefonica|canone (mobile|linea)'),
    # «Soc. Coop.» col taxi accanto: la cooperativa del radiotaxi, non la Coop della spesa.
    # La quota sociale da sola no (ACI, sindacati): la riconosce il nome del fornitore.
    ('Radio taxi', r'radio ?taxi|(cooperativa|soc(ietà)?\.? ?coop\.?)[^|]{0,40}taxi|taxi[^|]{0,40}(cooperativa|soc(ietà)?\.? ?coop)|consorzio[^|]{0,20}taxi|pronto taxi|centrale (operativa|radio)|canone radio'),
    ('Bollo / Tasse auto', r'tassa automobilistica|bollo auto|motorizzazione|pratica auto|passaggio di propriet|\bpra\b|diritti (di )?motorizzazione'),
    ('Vettura (rate/acquisto)', r'leasing|noleggio a lungo|canone di noleggio|finanziament|\brata\b|acquisto (auto|vettura|veicolo|autovettura)|immatricolazion|maxicanone'),
    ('Lavaggio', r'lavaggi|autolavaggio|lava ?auto|car ?wash|igienizzazione abitacolo'),
    ('Manutenzione', r'tagliando|officina|ricamb|pneumatic|\bgomm|gommista|fren[io]|pastiglie|olio motore|carrozzeri|revisione|meccanic|elettrauto|batteri|filtr[oi]|frizione|equilibratur|convergenz|riparazion|manutenzion|tassametro|sostituzione|cambio olio|climatizzatore|ricarica clima|norauto|\bmidas\b|euromaster|feu vert'),
    # Dopo la Manutenzione: «revisione bombole metano» o «filtro gasolio» sono officina.
    ('Carburante', r'carburant|gasolio|benzina|diesel|\bgpl\b|metano|adblue|rifornim|stazione di servizio|ricarica (auto|veicolo|elettric)|\bkwh\b|enilive|retitalia|ip services|gas station|\bq8\b|tamoil|\besso\b|\bapi\b ip|\bip\b stazione'),
    ('Parcheggio / Pedaggio', r'parchegg|pedagg|autostrad|telepass|\bsosta\b|autorimessa|garage'),
    ('Multa', r'sanzion|verbale (di )?(accertamento|contestazione|contravvenzione)|contravvenzion|\bmulta\b'),
    ('Ristoro', r'ristorant|\bbar\b|caff[eè]|pizzeri|trattori|panin|pranzo|cena|colazion|tavola calda|autogrill'),
]
# Fornitori che vendono di tutto: la spesa può essere di casa, non di lavoro.
GENERICI = r'supermercat|esselunga|carrefour|\bconad\b|\bcoop\b|\blidl\b|eurospin|\bpam\b|amazon|ikea|mediaworld|unieuro|leroy merlin|decathlon|euronics'
# Categorie che vanno sempre guardate da una persona, col perché.
DA_GUARDARE = {
    'Ristoro': 'ristorazione: deducibile solo in parte, chiedere al commercialista',
    'Vettura (rate/acquisto)': 'la vettura si ammortizza: rate e acquisto li tratta il commercialista',
    'Multa': 'le multe di norma non si scaricano',
}
ALTRO = 'Altro'
CATEGORIE_REGOLE = [(n, re.compile(r, re.I)) for n, r in CATEGORIE]
GENERICI_RE = re.compile(GENERICI, re.I)

TIPI = {
    'TD01': 'Fattura', 'TD02': 'Acconto su fattura', 'TD03': 'Acconto su parcella', 'TD04': 'Nota di credito',
    'TD05': 'Nota di debito', 'TD06': 'Parcella', 'TD07': 'Fattura semplificata',
    'TD08': 'Nota di credito semplificata', 'TD09': 'Nota di debito semplificata', 'TD16': 'Integrazione reverse charge', 'TD17': 'Autofattura servizi estero',
    'TD18': 'Integrazione beni UE', 'TD19': 'Autofattura beni', 'TD20': 'Autofattura regolarizzazione',
    'TD24': 'Fattura differita', 'TD25': 'Fattura differita triangolare', 'TD26': 'Cessione beni ammortizzabili',
    'TD27': 'Autoconsumo', 'TD21': 'Autofattura splafonamento', 'TD22': 'Estrazione da deposito IVA',
    'TD23': 'Estrazione da deposito IVA con versamento', 'TD28': 'Acquisti da San Marino',
}
# Integrazioni e autofatture: ripetono una spesa che c'è già (la fattura del
# fornitore estero o quella originale) e l'IVA che portano non è un costo.
INTEGRAZIONI = {'TD16', 'TD17', 'TD18', 'TD19', 'TD20', 'TD21', 'TD22', 'TD23', 'TD28'}
# Le note di credito tolgono: nel foglio vanno col segno meno.
NEGATIVI = {'TD04', 'TD08'}

MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic']
# Guardia contro archivi enormi o costruiti male.
MAX_FILE = 50 * 1024 * 1024        # un archivio .zip
MAX_FATTURA = 10 * 1024 * 1024     # un .xml o .p7m: lo SdI non ne accetta sopra i 5 MB
MAX_TOTALE = 500 * 1024 * 1024
MAX_PROFONDITA = 4
MAX_VOCI = 10000                   # voci in un archivio
MAX_NODI = 100000                  # elementi nella busta di un .p7m
UTILI = ('.xml', '.p7m', '.zip', '.csv')


# ---------------------------------------------------------------------------
# Lettura dei file

# Tutto quello che può lanciare un .zip rovinato o costruito male.
ROTTURE_ZIP = (zipfile.BadZipFile, zipfile.LargeZipFile, RuntimeError, NotImplementedError,
               OSError, EOFError, ValueError, zlib.error, lzma.LZMAError)


class Lettore:
    def __init__(self):
        self.documenti = []   # (nome, byte dell'XML)
        self.non_letti = []   # (nome, motivo)
        self.letti_byte = 0

    def aggiungi(self, nome, dati, profondita=0):
        self.letti_byte += len(dati)
        if self.letti_byte > MAX_TOTALE:
            self.non_letti.append((nome, 'oltre 500 MB in tutto: dividere i file'))
            return
        basso = nome.lower()
        # File di servizio del Mac (zip rifatti col Finder, dischi esterni): non sono fatture.
        if '__macosx/' in basso or basso.rsplit('/', 1)[-1].startswith('._'):
            return
        if dati[:4] == b'PK\x03\x04' or basso.endswith('.zip'):
            self.zip(nome, dati, profondita)
        elif len(dati) > MAX_FATTURA and basso.endswith(('.xml', '.p7m', '.csv')):
            self.non_letti.append((nome, 'troppo grande per una fattura (oltre 10 MB)'))
        elif basso.endswith('.p7m'):
            xml = estrai_p7m(dati)
            if xml is None:
                self.non_letti.append((nome, 'file firmato (.p7m) che non si apre'))
            else:
                self.documenti.append((nome, xml))
        elif basso.endswith(('.xml', '.csv')):
            self.documenti.append((nome, dati))
        # Altri file (PDF di cortesia, ricevute .txt, immagini) si ignorano.

    def zip(self, nome, dati, profondita):
        if profondita >= MAX_PROFONDITA:
            self.non_letti.append((nome, 'troppi archivi uno dentro l\'altro'))
            return
        try:
            with zipfile.ZipFile(io.BytesIO(dati)) as z:
                voci = z.infolist()
                if len(voci) > MAX_VOCI:
                    self.non_letti.append((nome, 'archivio con più di %d file: dividerlo' % MAX_VOCI))
                    return
                for info in voci:
                    # Si decomprime solo quello che può essere una fattura, e
                    # mai oltre il tetto totale: un archivio costruito apposta non
                    # deve tenere il programma a decomprimere per ore.
                    if info.is_dir() or not info.filename.lower().endswith(UTILI):
                        continue
                    if self.letti_byte + info.file_size > MAX_TOTALE:
                        self.non_letti.append((nome, 'oltre 500 MB in tutto: dividere i file'))
                        return
                    if info.file_size > MAX_FILE:
                        self.non_letti.append((nome + '/' + info.filename, 'file oltre 50 MB'))
                        continue
                    # Una voce rovinata non ferma le altre dello stesso archivio.
                    try:
                        dati_voce = z.read(info)
                    except ROTTURE_ZIP as e:
                        self.non_letti.append((nome + '/' + info.filename, 'voce dello .zip rovinata (%s)' % e.__class__.__name__))
                        continue
                    self.aggiungi(nome + '/' + info.filename, dati_voce, profondita + 1)
        except ROTTURE_ZIP as e:
            self.non_letti.append((nome, 'archivio .zip rovinato o protetto (%s)' % e.__class__.__name__))


def leggi_percorsi(percorsi):
    lettore = Lettore()
    for p in percorsi:
        if os.path.isdir(p):
            for radice, cartelle, nomi in os.walk(p):
                cartelle.sort()  # sempre lo stesso ordine, su ogni disco
                for n in sorted(nomi):
                    pieno = os.path.join(radice, n)
                    leggi_file(lettore, pieno)
        elif os.path.isfile(p):
            leggi_file(lettore, p)
        else:
            lettore.non_letti.append((p, 'non esiste'))
    return lettore


def leggi_file(lettore, percorso):
    basso = percorso.lower()
    if not basso.endswith(UTILI):
        return
    tetto = MAX_FILE if basso.endswith('.zip') else MAX_FATTURA
    if os.path.getsize(percorso) > tetto:
        lettore.non_letti.append((percorso, 'file troppo grande (oltre %d MB)' % (tetto // 1024 // 1024)))
        return
    with open(percorso, 'rb') as f:
        lettore.aggiungi(percorso, f.read())


# Il .p7m è una busta CMS/PKCS#7 (ASN.1 in BER) con l'XML dentro un OCTET
# STRING, a volte spezzato in pezzi da 1000 byte (lunghezza indefinita). Lo si
# apre a mano, senza openssl, così gira uguale sul Mac e qui. Se il file è in
# base64 (succede) prima lo si decodifica.

def _leggi(d, i, profondita=0, conta=None):
    """Legge un elemento ASN.1 (tag, lunghezza, valore) da i: rende (nodo, posizione dopo).
    Un nodo è (tag, byte) se semplice, (tag, [figli]) se costruito. Si contano i
    nodi: una busta fatta di pezzi da un byte non deve riempire la memoria."""
    if conta is None:
        conta = [0]
    conta[0] += 1
    if profondita > 50 or conta[0] > MAX_NODI:
        raise ValueError('busta troppo complicata')
    t = d[i]; i += 1
    if t & 0x1f == 0x1f:            # tag lungo: si salta
        while d[i] & 0x80:
            i += 1
        i += 1
    lung = d[i]; i += 1
    costruito = bool(t & 0x20)
    if lung == 0x80:                # lunghezza indefinita: fino a 00 00
        if not costruito:
            raise ValueError('lunghezza indefinita su un valore semplice')
        figli = []
        while d[i:i + 2] != b'\x00\x00':
            if i >= len(d):
                raise ValueError('troncato')
            n, i = _leggi(d, i, profondita + 1, conta)
            figli.append(n)
        return (t, figli), i + 2
    if lung & 0x80:
        k = lung & 0x7f
        if k == 0 or k > 4:
            raise ValueError('lunghezza assurda')
        lung = int.from_bytes(d[i:i + k], 'big'); i += k
    fine = i + lung
    if fine > len(d):
        raise ValueError('troncato')
    if not costruito:
        return (t, d[i:fine]), fine
    figli, j = [], i
    while j < fine:
        n, j = _leggi(d, j, profondita + 1, conta)
        figli.append(n)
    return (t, figli), fine


def _ottetti(nodo):
    t, v = nodo
    return v if isinstance(v, bytes) else b''.join(_ottetti(c) for c in v)


def _cerca_xml(nodo):
    t, v = nodo
    if t & 0xc0 == 0 and t & 0x1f == 4:      # OCTET STRING universale, intero o a pezzi
        b = _ottetti(nodo)
        return b if b'FatturaElettronica' in b else None
    if isinstance(v, list):
        for c in v:
            r = _cerca_xml(c)
            if r is not None:
                return r
    return None


def estrai_p7m(dati, profondita=0):
    tentativi = [dati]
    testo = dati.strip()
    if testo[:1] not in (b'\x30',):
        try:
            pulito = re.sub(rb'-----[^-]+-----|\s', b'', testo)
            tentativi.append(base64.b64decode(pulito, validate=False))
        except (ValueError, base64.binascii.Error):
            pass
    for d in tentativi:
        try:
            r = _cerca_xml(_leggi(d, 0)[0])
            # Firmata due volte: dentro la busta c'è un'altra busta.
            if r and r.lstrip()[:1] == b'\x30' and profondita < 3:
                r = estrai_p7m(r.lstrip(), profondita + 1)
            if r:
                return r
        except (ValueError, IndexError, RecursionError):
            continue
    return None


# ---------------------------------------------------------------------------
# Lettura della fattura (FatturaPA 1.2), senza badare ai namespace.

def _locale(tag):
    return tag.rsplit('}', 1)[-1]


def figlio(el, *percorso):
    for nome in percorso:
        if el is None:
            return None
        el = next((c for c in el if _locale(c.tag) == nome), None)
    return el


def figli(el, nome):
    return [c for c in (el if el is not None else []) if _locale(c.tag) == nome]


def testo(el, *percorso):
    e = figlio(el, *percorso)
    return (e.text or '').strip() if e is not None and e.text else ''


def importo(s):
    """Un importo, o None se manca o non è un numero sensato (NaN, infinito, enorme)."""
    try:
        v = Decimal(s.strip()) if s and s.strip() else None
    except (InvalidOperation, ArithmeticError):
        return None
    if v is None or not v.is_finite() or abs(v) > Decimal('1e12'):
        return None
    return v


def soggetto(el):
    """Partita IVA, codice fiscale e nome. Vale per la fattura ordinaria
    (DatiAnagrafici/Anagrafica) e per la semplificata (campi diretti nel
    cedente, IdentificativiFiscali/AltriDatiIdentificativi nel cessionario)."""
    if el is None:
        return {'piva': '', 'paese': '', 'cf': '', 'nome': '(senza nome)'}
    ana = figlio(el, 'DatiAnagrafici')
    if ana is None:
        ana = el
    ids = figlio(ana, 'IdentificativiFiscali')
    if ids is None:
        ids = ana
    nomi = figlio(ana, 'Anagrafica')
    if nomi is None:
        nomi = figlio(ana, 'AltriDatiIdentificativi')
    if nomi is None:
        nomi = ana
    nome = testo(nomi, 'Denominazione') or ' '.join(x for x in (testo(nomi, 'Nome'), testo(nomi, 'Cognome')) if x)
    return {'piva': testo(ids, 'IdFiscaleIVA', 'IdCodice'), 'paese': testo(ids, 'IdFiscaleIVA', 'IdPaese'),
            'cf': testo(ids, 'CodiceFiscale'), 'nome': nome or '(senza nome)'}


def _etichetta(aliquota, natura):
    a = importo(aliquota)
    if a:
        return '%g%%' % a
    return ('0% ' + natura).strip() if aliquota else natura


def _beni_ordinaria(corpo):
    """Righe, imponibile, IVA e aliquote dalla fattura ordinaria (DatiRiepilogo)."""
    beni = figlio(corpo, 'DatiBeniServizi')
    righe = [{'descrizione': testo(r, 'Descrizione'), 'importo': importo(testo(r, 'PrezzoTotale')) or Decimal(0)}
             for r in figli(beni, 'DettaglioLinee')]
    imponibile = iva = Decimal(0)
    aliquote = []
    for rr in figli(beni, 'DatiRiepilogo'):
        imponibile += importo(testo(rr, 'ImponibileImporto')) or Decimal(0)
        iva += importo(testo(rr, 'Imposta')) or Decimal(0)
        e = _etichetta(testo(rr, 'AliquotaIVA'), testo(rr, 'Natura'))
        if e and e not in aliquote:
            aliquote.append(e)
    return righe, imponibile, iva, aliquote


def _beni_semplificata(corpo):
    """La semplificata (scontrino-fattura fino a 400 €) dà l'importo IVA compresa
    e l'imposta, o solo l'aliquota: l'imponibile si ricava."""
    righe, imponibile, iva, aliquote = [], Decimal(0), Decimal(0), []
    for b in figli(corpo, 'DatiBeniServizi'):
        imp = importo(testo(b, 'Importo')) or Decimal(0)
        imposta = importo(testo(b, 'DatiIVA', 'Imposta'))
        aliquota = importo(testo(b, 'DatiIVA', 'Aliquota'))
        if imposta is None:
            imposta = (imp * aliquota / (100 + aliquota)).quantize(Decimal('0.01')) if aliquota else Decimal(0)
        righe.append({'descrizione': testo(b, 'Descrizione'), 'importo': imp})
        iva += imposta
        imponibile += imp - imposta
        e = _etichetta(testo(b, 'DatiIVA', 'Aliquota'), testo(b, 'Natura'))
        if e and e not in aliquote:
            aliquote.append(e)
    return righe, imponibile, iva, aliquote


# L'elenco .csv del portale «Fatture e Corrispettivi»: una riga per fattura,
# separatore «;», testi fra apostrofi, importi come 000000000083,84.
INTESTAZIONE_CSV = 'Tipo fattura;Tipo documento;Numero fattura'
TIPI_PER_NOME = {v.lower(): k for k, v in TIPI.items()}


def _campo_csv(v):
    v = (v or '').strip()
    if len(v) >= 2 and v[0] == "'" and v[-1] == "'":
        v = v[1:-1].strip()
    return '' if v.lower() == 'non presente' else v


# Il portale scrive 000000000083,84. Un file risalvato da Numbers o Excel può
# avere 83.84: col punto come decimale diventerebbe 8384 senza dirlo, quindi
# si accetta solo la virgola (coi punti delle migliaia) e il resto si segnala.
IMPORTO_CSV = re.compile(r'-?(\d{1,3}(\.\d{3})+|\d+)(,\d+)?')


def _importo_csv(v):
    v = _campo_csv(v).replace(' ', '')
    if not IMPORTO_CSV.fullmatch(v):
        return None
    return importo(v.replace('.', '').replace(',', '.'))


def _piva_csv(v):
    v = _campo_csv(v).replace(' ', '')
    return v[2:] if re.fullmatch(r'IT\d{11}', v, re.I) else v


BOLLO_CSV = 'bollo virtuale: l\'elenco .csv non dice se i 2 € sono nell\'importo'
SEMPLIFICATE = {'TD07', 'TD08', 'TD09'}


def analizza_csv(nome_file, dati):
    try:
        testo_csv = dati.decode('utf-8-sig')
    except UnicodeDecodeError:
        testo_csv = dati.decode('cp1252', errors='replace')
    # Il portale racchiude i testi fra apostrofi, non fra virgolette: con le
    # virgolette attive un «"» in un nome si mangerebbe le righe dopo.
    righe = list(csv.reader(io.StringIO(testo_csv), delimiter=';', quoting=csv.QUOTE_NONE))
    if not righe or not ';'.join(righe[0]).startswith(INTESTAZIONE_CSV):
        return [], 'file .csv che non è l\'elenco delle fatture del cassetto'
    col = {c.strip(): i for i, c in enumerate(righe[0])}
    serve = ['Tipo documento', 'Numero fattura / Documento', 'Data emissione', 'Partita IVA fornitore',
             'Denominazione fornitore', 'Partita IVA cliente', 'Denominazione cliente',
             'Imponibile/Importo (totale in euro)', 'Imposta (totale in euro)']
    mancano = [c for c in serve if c not in col]
    if mancano:
        return [], 'elenco .csv senza le colonne ' + ', '.join(mancano)
    if len(righe) - 1 > MAX_VOCI:
        return [], 'elenco .csv con più di %d righe: dividerlo' % MAX_VOCI

    ultima_utile = max(col[c] for c in serve)

    def campo(r, nome):
        i = col.get(nome)
        return _campo_csv(r[i]) if i is not None and i < len(r) else ''

    documenti = []
    for n, r in enumerate(righe[1:], 2):
        if not any(x.strip() for x in r):
            continue
        tipo_testo = campo(r, 'Tipo documento')
        m = re.search(r'\b(TD\d\d)\b', tipo_testo)
        tipo = m.group(1) if m else TIPI_PER_NOME.get(tipo_testo.lower(), '')
        try:
            giorno = dt.datetime.strptime(campo(r, 'Data emissione'), '%d/%m/%Y').date()
        except ValueError:
            giorno = None
        avvisi = []
        # Colonne in più o in meno (un «;» dentro un nome): i numeri sarebbero
        # presi dal posto sbagliato. La riga resta, a zero, da guardare.
        # Un «;» dentro un nome spezza il campo: «'ROSSI» e « FIGLI'», ciascuno
        # con un apostrofo solo. Un «;» in più o in meno in fondo invece non sposta niente.
        storta = (len(r) <= ultima_utile
                  or any(x.strip() for x in r[len(righe[0]):])
                  or any(x.strip() == "'" or x.strip().startswith("'") != x.strip().endswith("'") for x in r))
        imponibile = _importo_csv(campo(r, 'Imponibile/Importo (totale in euro)'))
        iva = _importo_csv(campo(r, 'Imposta (totale in euro)'))
        if storta:
            avvisi.append('riga %d dell\'elenco .csv storta (colonne in più o in meno): importi messi a zero, '
                          'guardare la fattura' % n)
            imponibile = iva = None
        elif imponibile is None or iva is None:
            avvisi.append('importo illeggibile nell\'elenco .csv (riga %d): messo a zero, guardare la fattura' % n)
            imponibile = iva = None
        imponibile, iva = imponibile or Decimal(0), iva or Decimal(0)
        totale = imponibile + iva
        if tipo in SEMPLIFICATE:
            # Nella semplificata il campo è l'«Importo», IVA compresa.
            totale, imponibile = imponibile, imponibile - iva
            avvisi.append('semplificata dall\'elenco .csv: importo letto come IVA compresa, controllare')
        if giorno is None:
            avvisi.append('data mancante o storta')
        if not tipo:
            avvisi.append('tipo di documento sconosciuto: controllare')
        if tipo in INTEGRAZIONI:
            avvisi.append('integrazione o autofattura: ripete una spesa che c\'è già e la sua IVA non è un costo, '
                          'chiedere al commercialista')
        if campo(r, 'Bollo virtuale').lower().startswith('s'):
            avvisi.append(BOLLO_CSV)
        if tipo in NEGATIVI:
            imponibile, iva, totale = -abs(imponibile), -abs(iva), -abs(totale)
        documenti.append({
            'file': nome_file, 'tipo': tipo, 'tipo_nome': TIPI.get(tipo, tipo_testo or '?'),
            'data': giorno, 'numero': campo(r, 'Numero fattura / Documento'),
            'da_csv': True,
            'cedente': {'piva': _piva_csv(r[col['Partita IVA fornitore']]) if col['Partita IVA fornitore'] < len(r) else '', 'paese': 'IT', 'cf': campo(r, 'Codice fiscale fornitore'),
                        'nome': campo(r, 'Denominazione fornitore') or '(senza nome)'},
            'cessionario': {'piva': _piva_csv(r[col['Partita IVA cliente']]) if col['Partita IVA cliente'] < len(r) else '', 'paese': 'IT', 'cf': campo(r, 'Codice fiscale cliente'),
                            'nome': campo(r, 'Denominazione cliente') or '(senza nome)'},
            # Senza righe: la categoria si sceglie dal nome del fornitore.
            'righe': [], 'imponibile': imponibile, 'iva': iva, 'totale': totale, 'ritenuta': Decimal(0),
            'aliquote': '', 'avvisi': avvisi,
        })
    return documenti, None


def analizza(nome_file, dati):
    """Rende (documenti, motivo_se_scartato). Un file può avere più fatture (lotto)."""
    if nome_file.lower().endswith('.csv'):
        return analizza_csv(nome_file, dati)
    inizio = dati.find(b'<')
    if inizio > 0:
        dati = dati[inizio:]
    # Una FatturaPA non ha mai DTD né entità: se ci sono, il file si scarta,
    # così la protezione non dipende dalla versione di expat del Python in uso.
    if b'<!DOCTYPE' in dati[:4096].upper() or b'<!ENTITY' in dati.upper():
        return [], 'XML con DTD o entità: una fattura vera non ne ha'
    try:
        radice = ET.fromstring(dati)
    except ET.ParseError as e:
        return [], 'XML rovinato (%s)' % e
    genere = _locale(radice.tag)
    if genere not in ('FatturaElettronica', 'FatturaElettronicaSemplificata'):
        # Metadati del cassetto, ricevute SdI, altro: non sono fatture.
        return [], None
    semplificata = genere == 'FatturaElettronicaSemplificata'
    testa = figlio(radice, 'FatturaElettronicaHeader')
    cedente = soggetto(figlio(testa, 'CedentePrestatore'))
    cessionario = soggetto(figlio(testa, 'CessionarioCommittente'))
    documenti = []
    for corpo in figli(radice, 'FatturaElettronicaBody'):
        gen = figlio(corpo, 'DatiGenerali', 'DatiGeneraliDocumento')
        tipo = testo(gen, 'TipoDocumento')
        data = testo(gen, 'Data')
        try:
            giorno = dt.date.fromisoformat(data[:10])
        except ValueError:
            giorno = None
        righe, imponibile, iva, aliquote = (_beni_semplificata if semplificata else _beni_ordinaria)(corpo)
        bollo = importo(testo(gen, 'DatiBollo', 'ImportoBollo')) or Decimal(0)
        ritenuta = sum((importo(testo(r, 'ImportoRitenuta')) or Decimal(0)) for r in figli(gen, 'DatiRitenuta'))
        # Il totale si calcola sempre: quello dichiarato a volte è il netto da
        # pagare (meno la ritenuta) o semplicemente sbagliato, e serve solo da controllo.
        dichiarato = importo(testo(gen, 'ImportoTotaleDocumento'))
        # Molti programmi mettono il bollo sia in DatiBollo sia come riga
        # (rivalsa, natura N1), che è già nell'imponibile: non va contato due volte.
        if bollo:
            vicino = lambda a, b: abs(a - b) <= Decimal('0.005')
            gia_in_riga = any('bollo' in (r['descrizione'] or '').lower() and vicino(r['importo'], bollo) for r in righe)
            torna_senza = dichiarato is not None and any(
                abs(dichiarato - x) <= Decimal('0.05') for x in (imponibile + iva, imponibile + iva - ritenuta))
            torna_con = dichiarato is not None and any(
                abs(dichiarato - x) <= Decimal('0.05') for x in (imponibile + iva + bollo, imponibile + iva + bollo - ritenuta))
            if gia_in_riga or (torna_senza and not torna_con):
                bollo = Decimal(0)
        totale = imponibile + iva + bollo
        avvisi = []
        if dichiarato is not None:
            buoni = (totale, imponibile + iva, totale - ritenuta, imponibile + iva - ritenuta)
            if all(abs(dichiarato - x) > Decimal('0.05') for x in buoni):
                avvisi.append('il totale dichiarato (%s) non torna con imponibile + IVA (%s): controllare la fattura'
                              % (euro(dichiarato), euro(imponibile + iva)))
        divisa = testo(gen, 'Divisa') or 'EUR'
        if divisa.upper() != 'EUR':
            # Il codice va nel riassunto per l'agente: si accettano solo tre lettere,
            # se no un testo lungo con gli a capo vi entrerebbe come righe finte.
            if re.fullmatch(r'[A-Za-z]{3}', divisa):
                avvisi.append('importi in %s, non in euro: convertire a mano' % divisa.upper())
            else:
                avvisi.append('valuta non valida, non in euro: controllare a mano')
        if giorno is None:
            avvisi.append('data mancante o storta')
        if tipo in INTEGRAZIONI:
            avvisi.append('integrazione o autofattura: ripete una spesa che c\'è già e la sua IVA non è un costo, '
                          'chiedere al commercialista')
        if tipo in NEGATIVI:
            # Note di credito: col meno, anche se il programma del fornitore ha
            # già scritto gli importi negativi.
            imponibile, iva, totale = -abs(imponibile), -abs(iva), -abs(totale)
        documenti.append({
            'file': nome_file, 'tipo': tipo, 'tipo_nome': TIPI.get(tipo, tipo or '?'),
            'data': giorno, 'numero': testo(gen, 'Numero'),
            'cedente': cedente, 'cessionario': cessionario, 'righe': righe,
            'imponibile': imponibile, 'iva': iva, 'totale': totale, 'ritenuta': ritenuta,
            'aliquote': ', '.join(aliquote), 'avvisi': avvisi,
        })
    if not documenti:
        return [], 'fattura senza corpo'
    return documenti, None


def euro(d):
    s = '{:,.2f}'.format(d)
    return s.replace(',', '§').replace('.', ',').replace('§', '.') + ' €'


# ---------------------------------------------------------------------------
# Categorie

def categoria_di(testo_riga):
    for nome, regola in CATEGORIE_REGOLE:
        if regola.search(testo_riga):
            return nome
    return None


def leggi_scelte(percorso):
    """Le categorie già decise dal tassista per i suoi fornitori: un file di testo
    con righe «partita IVA, codice fiscale o pezzo del nome;Categoria». Sta in
    messaggi/, mai nel repository: dice da chi si serve. Rende (scelte, problemi)."""
    scelte, problemi = [], []
    note = {c.lower(): c for c, _ in CATEGORIE}
    note[ALTRO.lower()] = ALTRO
    with open(percorso, 'rb') as f:
        grezzo = f.read(1024 * 1024 + 1)
    if len(grezzo) > 1024 * 1024:
        problemi.append('file più lungo di 1 MB: letto solo l\'inizio')
        grezzo = grezzo[:1024 * 1024]
    try:
        testo_file = grezzo.decode('utf-8-sig')
    except UnicodeDecodeError:  # salvato da TextEdit o in Latin-1
        testo_file = grezzo.decode('cp1252', errors='replace')
    for n, riga in enumerate(testo_file.splitlines(), 1):
        riga = riga.strip()
        if not riga or riga.startswith('#'):
            continue
        chiave, _, cat = riga.partition(';')
        chiave, cat = chiave.strip(), note.get(cat.strip().lower())
        if not chiave or not cat:
            problemi.append('riga %d: serve «fornitore;Categoria» con una categoria del foglio' % n)
            continue
        compatta = chiave.replace(' ', '').upper()
        piva = compatta[2:] if re.fullmatch(r'IT\d{11}', compatta) else compatta
        if re.fullmatch(r'\d{11}', piva):
            scelte.append(('piva', piva, cat))
        elif re.fullmatch(r'[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]', compatta):
            scelte.append(('cf', compatta, cat))
        elif len(chiave) < 3 or (' ' not in chiave and re.fullmatch(r'[A-Z]{2}(?=[A-Z]*\d)[0-9A-Z]{8,12}', compatta)):
            # «IT» o «ip» troverebbero mezzo mondo; una partita IVA estera non si confronta.
            problemi.append('riga %d: «%s» è troppo corto o non è una partita IVA italiana: scrivere più nome' % (n, chiave[:20]))
        else:
            scelte.append(('nome', re.compile(r'(?<!\w)%s(?!\w)' % re.escape(chiave.lower())), cat))
    return scelte, problemi


def scelta_di(doc, scelte):
    """Prima la partita IVA o il codice fiscale, che non sbagliano; poi il nome."""
    ced = doc['cedente']
    for genere in ('piva', 'cf', 'nome'):
        for g, chiave, cat in scelte or ():
            if g != genere:
                continue
            if ((g == 'piva' and ced['piva'] == chiave) or (g == 'cf' and ced['cf'].upper() == chiave)
                    or (g == 'nome' and chiave.search(ced['nome'].lower()))):
                return cat
    return None


def classifica(doc, scelte=None):
    """Sceglie la categoria della fattura ricevuta: quella decisa dal tassista per
    quel fornitore, se c'è; se no quella che pesa di più fra le righe. Gli avvisi
    (fornitore generico, righe di altre categorie, ristoranti…) restano lo stesso."""
    fornitore = doc['cedente']['nome']
    decisa = scelta_di(doc, scelte)
    pesi = defaultdict(Decimal)
    for r in doc['righe']:
        c = categoria_di(r['descrizione']) or decisa or categoria_di(fornitore)
        pesi[c or ALTRO] += abs(r['importo'])
    if not doc['righe']:
        pesi[decisa or categoria_di(fornitore) or ALTRO] += abs(doc['totale'])
    # La decisa vale per le righe senza una categoria loro: se tutte le righe dicono
    # «lavaggio», la fattura è un lavaggio anche dal benzinaio.
    scelta = max(pesi.items(), key=lambda kv: (kv[1], kv[0] != ALTRO))[0]
    motivi = list(doc['avvisi'])
    if scelta == ALTRO and not decisa:
        motivi.append('categoria non riconosciuta: sceglierla a mano')
    if GENERICI_RE.search(fornitore) and categoria_di(fornitore) != 'Radio taxi':
        motivi.append('fornitore generico: può non essere una spesa di lavoro')
    if scelta in DA_GUARDARE:
        motivi.append(DA_GUARDARE[scelta])
    totale = sum(pesi.values()) or Decimal(1)
    altre = [c for c, v in pesi.items() if c != scelta and v / totale >= Decimal('0.2')]
    if altre:
        motivi.append('righe di più categorie: anche ' + ', '.join(sorted(altre)))
    return scelta, motivi


# ---------------------------------------------------------------------------
# Il foglio .xlsx, scritto a mano (niente librerie da installare). Numbers e
# Excel lo aprono; date e importi restano numeri veri, quindi si sommano.

def _x(s):
    s = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]', '', str(s))
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def _col(n):
    s = ''
    n += 1
    while n:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


# Stili: 0 normale, 1 data, 2 euro, 3 intestazione, 4 euro in grassetto, 5 grassetto
STILI = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="#,##0.00 &quot;€&quot;;[Red]-#,##0.00 &quot;€&quot;"/></numFmts>
<fonts count="2"><font><sz val="12"/><name val="Helvetica"/></font><font><b/><sz val="12"/><name val="Helvetica"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE08A"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="165" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" quotePrefix="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>'''


class Cella:
    def __init__(self, valore, stile=None):
        self.valore, self.stile = valore, stile


class Testi:
    """La tabella comune dei testi (sharedStrings): è il modo in cui li scrive Excel
    stesso, quello che ogni programma legge, Numbers compreso."""
    def __init__(self):
        self.indice, self.elenco = {}, []

    def __call__(self, s):
        s = str(s)
        if s not in self.indice:
            self.indice[s] = len(self.elenco)
            self.elenco.append(s)
        return self.indice[s]

    def xml(self):
        return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="%d" uniqueCount="%d">%s</sst>'
                % (len(self.elenco), len(self.elenco), ''.join('<si><t xml:space="preserve">%s</t></si>' % _x(t) for t in self.elenco)))


def _cella(rif, v, testi):
    stile = None
    if isinstance(v, Cella):
        v, stile = v.valore, v.stile
    if v is None or v == '':
        return ''
    if isinstance(v, dt.date):
        n = (v - dt.date(1899, 12, 30)).days
        return '<c r="%s" s="%d"><v>%d</v></c>' % (rif, stile or 1, n)
    if isinstance(v, Decimal):
        return '<c r="%s" s="%d"><v>%s</v></c>' % (rif, stile or 2, format(v.quantize(Decimal('0.01')), 'f'))
    if isinstance(v, int) and not isinstance(v, bool):
        return '<c r="%s"%s><v>%d</v></c>' % (rif, ' s="%d"' % stile if stile else '', v)
    # Un testo che comincia come una formula resta testo anche se la cella si
    # modifica o si esporta (stile 6: «'» davanti, come lo mette Excel).
    if not stile and str(v)[:1] in ('=', '+', '-', '@', '\t', '\r'):
        stile = 6
    return '<c r="%s" t="s"%s><v>%d</v></c>' % (rif, ' s="%d"' % stile if stile else '', testi(v))


def _foglio(righe, larghezze, intestazione, testi):
    xml = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
           '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">']
    if intestazione and righe:
        xml.append('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>')
    xml.append('<cols>' + ''.join('<col min="%d" max="%d" width="%g" customWidth="1"/>' % (i + 1, i + 1, w) for i, w in enumerate(larghezze)) + '</cols>')
    xml.append('<sheetData>')
    for r, riga in enumerate(righe, 1):
        celle = []
        for c, v in enumerate(riga):
            if intestazione and r == 1 and not isinstance(v, Cella):
                v = Cella(v, 3)
            celle.append(_cella('%s%d' % (_col(c), r), v, testi))
        xml.append('<row r="%d">%s</row>' % (r, ''.join(celle)))
    xml.append('</sheetData>')
    # Il filtro si ferma prima della riga Totale: filtrando o ordinando non deve sparire.
    ultima = len(righe)
    if righe and righe[-1] and isinstance(righe[-1][0], Cella) and righe[-1][0].valore == 'Totale':
        ultima -= 1
    if intestazione and ultima > 1:
        xml.append('<autoFilter ref="A1:%s%d"/>' % (_col(len(righe[0]) - 1), ultima))
    xml.append('</worksheet>')
    return '\n'.join(xml)


def scrivi_xlsx(percorso, fogli):
    """fogli: lista di (nome, righe, larghezze, intestazione)."""
    with zipfile.ZipFile(percorso, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml',
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                   '<Default Extension="xml" ContentType="application/xml"/>'
                   '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
                   '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
                   '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>'
                   + ''.join('<Override PartName="/xl/worksheets/sheet%d.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' % (i + 1) for i in range(len(fogli)))
                   + '</Types>')
        z.writestr('_rels/.rels',
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
                   '</Relationships>')
        z.writestr('xl/workbook.xml',
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
                   + ''.join('<sheet name="%s" sheetId="%d" r:id="rId%d"/>' % (_x(f[0][:31]), i + 1, i + 1) for i, f in enumerate(fogli))
                   + '</sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels',
                   '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                   '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   + ''.join('<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet%d.xml"/>' % (i + 1, i + 1) for i in range(len(fogli)))
                   + '<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' % (len(fogli) + 1)
                   + '<Relationship Id="rId%d" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/>' % (len(fogli) + 2)
                   + '</Relationships>')
        z.writestr('xl/styles.xml', STILI)
        testi = Testi()
        for i, (nome, righe, larghezze, intestazione) in enumerate(fogli):
            z.writestr('xl/worksheets/sheet%d.xml' % (i + 1), _foglio(righe, larghezze, intestazione, testi))
        z.writestr('xl/sharedStrings.xml', testi.xml())


# ---------------------------------------------------------------------------

def descrizione_breve(doc):
    d = ' · '.join(r['descrizione'] for r in doc['righe'] if r['descrizione'])
    d = re.sub(r'\s+', ' ', d)
    return d if len(d) <= 160 else d[:159] + '…'


def trova_piva(documenti):
    """Il tassista è la partita IVA che compare in (quasi) tutte le fatture."""
    conta = Counter()
    for d in documenti:
        presenti = {d['cedente']['piva'], d['cessionario']['piva']} - {''}
        conta.update(presenti)
    if not conta:
        return None
    (piva, n), = conta.most_common(1)
    secondo = conta.most_common(2)[1][1] if len(conta) > 1 else 0
    if n >= 0.8 * len(documenti) and n > secondo:
        return piva
    return None


# La cartella che git ignora (/messaggi/ nella radice del repository): il
# foglio ha dati fiscali e nomi di clienti, e il ramo main è pubblico.
CARTELLA_PRIVATA = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'messaggi'))


def pulito(s, n=60):
    """Un testo scritto da altri (fornitori, nomi di file) da stampare per l'agente:
    corto, senza caratteri di controllo o di direzione, fra virgolette."""
    t = re.sub(r'[\x00-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+', ' ', str(s))
    t = re.sub(r'\s+', ' ', t).strip()
    return '«%s»' % (t if len(t) <= n else t[:n - 1] + '…')


def main(argv=None):
    ap = argparse.ArgumentParser(description='Smista le fatture elettroniche in un foglio per Numbers.')
    ap.add_argument('percorsi', nargs='+', help='file .xml, .p7m, .zip o cartelle')
    ap.add_argument('--piva', help='partita IVA del tassista (se no la si indovina)')
    ap.add_argument('--cf', help='codice fiscale del tassista, per le fatture intestate solo a quello')
    ap.add_argument('--anno', type=int, help='tiene solo le fatture di questo anno')
    ap.add_argument('--uscita', default=os.path.join(CARTELLA_PRIVATA, 'fatture.xlsx'), help='il foglio da scrivere')
    ap.add_argument('--fornitori', help='categorie già decise per fornitore (righe «P.IVA o nome;Categoria»); '
                    'se manca si usa messaggi/fornitori.txt, se c\'è')
    a = ap.parse_args(argv)
    scelte, problemi_scelte = [], []
    # --fornitori '' vuol dire nessun file (le prove: non devono leggere quello vero).
    file_scelte = os.path.join(CARTELLA_PRIVATA, 'fornitori.txt') if a.fornitori is None else a.fornitori
    if file_scelte and (a.fornitori or os.path.isfile(file_scelte)):
        try:
            scelte, problemi_scelte = leggi_scelte(file_scelte)
        except (OSError, ValueError) as e:
            problemi_scelte = ['non si apre (%s)' % e.__class__.__name__]

    lettore = leggi_percorsi(a.percorsi)
    documenti, non_fatture = [], 0
    non_letti = list(lettore.non_letti)
    for nome, dati in lettore.documenti:
        # Un file storto non deve fermare gli altri: si dice e si va avanti.
        try:
            docs, motivo = analizza(nome, dati)
        except Exception as e:  # noqa: BLE001 - qualunque guasto di un file resta suo
            docs, motivo = [], 'non si riesce a leggere (%s)' % e.__class__.__name__
        if motivo:
            non_letti.append((nome, motivo))
        elif not docs:
            non_fatture += 1
        documenti.extend(docs)

    # Lo stesso documento due volte (lo .zip e il file sciolto, il cassetto e la
    # mail). Se le due copie dicono la stessa cosa se ne tiene una; se no tutte e
    # due vanno guardate: una «fattura» falsa per mail con lo stesso numero di
    # una vera non deve sostituirla in silenzio.
    visti, unici, doppi = {}, [], 0
    for d in documenti:
        chiave = (d['cedente']['piva'] or d['cedente']['cf'], d['numero'], d['data'], d['tipo'])
        impronta = (d['totale'], d['imponibile'], d['iva'], tuple((r['descrizione'], r['importo']) for r in d['righe']))
        if chiave in visti:
            primo = visti[chiave]
            if primo['_impronta'] == impronta:
                doppi += 1
                continue
            # La riga dell'elenco .csv e il file della stessa fattura: il .csv non
            # ha righe né bollo, si confrontano imponibile e IVA. Si tiene il file.
            if (primo.get('da_csv') != d.get('da_csv')
                    and (primo['imponibile'], primo['iva']) == (d['imponibile'], d['iva'])):
                doppi += 1
                if primo.get('da_csv'):
                    unici[unici.index(primo)] = d
                    d['_impronta'] = impronta
                    visti[chiave] = d
                continue
            msg = 'stesso numero e data di un\'altra fattura con importi diversi: tenere solo quella del cassetto fiscale'
            for x in (primo, d):
                if msg not in x['avvisi']:
                    x['avvisi'].append(msg)
        d['_impronta'] = impronta
        visti.setdefault(chiave, d)
        unici.append(d)
    documenti = unici
    anni = sorted({d['data'].year for d in documenti if d['data']})
    if a.anno:
        # Quelle senza data restano: sparirebbero in silenzio, e vanno guardate.
        documenti = [d for d in documenti if d['data'] is None or d['data'].year == a.anno]

    piva = re.sub(r'\D', '', a.piva or '') or trova_piva(documenti)
    cf = (a.cf or '').strip().upper()
    if not piva and not cf and documenti:
        print('Non riesco a capire qual è la partita IVA del tassista: rilancia con --piva 01234567890', file=sys.stderr)
        return 2
    io_sono = lambda sog: bool((piva and sog['piva'] == piva) or (cf and sog['cf'].upper() == cf))

    ricevute, emesse, controllare = [], [], []
    for d in sorted(documenti, key=lambda d: (d['data'] or dt.date.min, d['numero'])):
        if io_sono(d['cessionario']) and not io_sono(d['cedente']):
            cat, motivi = classifica(d, scelte)
            d['categoria'] = cat
            ricevute.append(d)
            for m in motivi:
                controllare.append(('Ricevuta', d, cat, m))
        elif io_sono(d['cedente']):
            emesse.append(d)
            for m in d['avvisi']:
                if m != BOLLO_CSV:  # sulle proprie fatture il bollo lo mette il tassista
                    controllare.append(('Emessa', d, '', m))
        else:
            controllare.append(('?', d, '', 'né emessa né ricevuta dalla partita IVA ' + (piva or cf)))
            for m in d['avvisi']:  # una riga storta del .csv finisce qui: si dice perché
                controllare.append(('?', d, '', m))

    fogli = []
    righe = [['Data', 'Numero', 'Tipo', 'Fornitore', 'P.IVA', 'Categoria', 'Descrizione', 'Imponibile', 'IVA', 'Totale', 'Aliquote', 'File']]
    for d in ricevute:
        righe.append([d['data'], d['numero'], d['tipo_nome'], d['cedente']['nome'], d['cedente']['piva'] or d['cedente']['cf'],
                      d['categoria'], descrizione_breve(d), d['imponibile'], d['iva'], d['totale'], d['aliquote'], nome_corto(d['file'])])
    if ricevute:
        righe.append([Cella('Totale', 5), '', '', '', '', '', '', Cella(sum(d['imponibile'] for d in ricevute), 4),
                      Cella(sum(d['iva'] for d in ricevute), 4), Cella(sum(d['totale'] for d in ricevute), 4)])
    fogli.append(('Ricevute', righe, [11, 12, 15, 30, 14, 22, 50, 13, 12, 13, 12, 30], True))

    righe = [['Data', 'Numero', 'Tipo', 'Cliente', 'P.IVA / C.F.', 'Descrizione', 'Imponibile', 'IVA', 'Totale', 'Aliquote', 'File']]
    for d in emesse:
        righe.append([d['data'], d['numero'], d['tipo_nome'], d['cessionario']['nome'], d['cessionario']['piva'] or d['cessionario']['cf'],
                      descrizione_breve(d), d['imponibile'], d['iva'], d['totale'], d['aliquote'], nome_corto(d['file'])])
    if emesse:
        righe.append([Cella('Totale', 5), '', '', '', '', '', Cella(sum(d['imponibile'] for d in emesse), 4),
                      Cella(sum(d['iva'] for d in emesse), 4), Cella(sum(d['totale'] for d in emesse), 4)])
    fogli.append(('Emesse', righe, [11, 12, 15, 30, 16, 50, 13, 12, 13, 12, 30], True))

    piu_anni = not a.anno and len(anni) > 1
    fogli.append(('Riepilogo', riepilogo(ricevute, emesse, anni if piu_anni else None), [26] + [12] * 14, False))

    righe = [['Cosa', 'Data', 'Numero', 'Controparte', 'Categoria', 'Totale', 'Da guardare', 'File']]
    for genere, d, cat, motivo in controllare:
        altro = d['cedente'] if genere != 'Emessa' else d['cessionario']
        righe.append([genere, d['data'], d['numero'], altro['nome'], cat, d['totale'], motivo, nome_corto(d['file'])])
    for nome, motivo in non_letti:
        righe.append(['File non letto', '', '', '', '', '', motivo, nome_corto(nome)])
    fogli.append(('Da controllare', righe, [14, 11, 12, 30, 22, 13, 60, 40], True))

    uscita = os.path.abspath(a.uscita)
    os.makedirs(os.path.dirname(uscita), exist_ok=True)
    scrivi_xlsx(uscita, fogli)

    # Il riassunto per chi ha lanciato il programma (l'agente o una persona).
    # I testi presi dalle fatture escono corti e fra virgolette: sono dati.
    print('Foglio scritto: %s' % uscita)
    if not (uscita + os.sep).startswith(CARTELLA_PRIVATA + os.sep):
        print('ATTENZIONE: il foglio è fuori da %s, la cartella che git ignora: non va committato.' % CARTELLA_PRIVATA)
    print('Partita IVA del tassista: %s' % (piva or '-'))
    if scelte or problemi_scelte:
        print('Categorie decise per fornitore: %d, da %s' % (len(scelte), file_scelte))
        for pr in problemi_scelte:
            print('  ATTENZIONE, file dei fornitori: ' + pr)
    if piu_anni:
        print('ATTENZIONE: fatture di più anni (%s) messe insieme: rilancia con --anno.' % ', '.join(map(str, anni)))
    print('Fatture ricevute: %d, totale %s' % (len(ricevute), euro(sum((d['totale'] for d in ricevute), Decimal(0)))))
    per_cat = defaultdict(Decimal)
    for d in ricevute:
        per_cat[d['categoria']] += d['totale']
    for c, v in sorted(per_cat.items(), key=lambda kv: -kv[1]):
        print('  %-26s %s' % (c, euro(v)))
    print('Fatture emesse: %d, totale %s' % (len(emesse), euro(sum((d['totale'] for d in emesse), Decimal(0)))))
    print('Da controllare: %d righe; file non letti: %d; doppioni saltati: %d; file che non sono fatture (metadati, ricevute SdI): %d'
          % (len(controllare), len(non_letti), doppi, non_fatture))
    for genere, d, cat, motivo in controllare:
        altro = d['cedente'] if genere != 'Emessa' else d['cessionario']
        print('  - %s %s n. %s %s %s: %s' % (genere, d['data'].strftime('%d/%m/%y') if d['data'] else 'senza data',
                                            pulito(d['numero'], 20), pulito(altro['nome'], 40), euro(d['totale']), motivo))
    for nome, motivo in non_letti:
        print('  - File non letto %s: %s' % (pulito(os.path.basename(nome), 60), motivo))
    return 0


def nome_corto(nome):
    return nome if len(nome) <= 80 else '…' + nome[-79:]


def riepilogo(ricevute, emesse, anni=None):
    righe = []
    if anni:
        righe.append([Cella('ATTENZIONE: qui sono sommati più anni (%s) nelle stesse colonne dei mesi.' % ', '.join(map(str, anni)), 5)])
    righe += [[Cella('Spese (fatture ricevute) per categoria, totale documento', 5)],
             [Cella(x, 3) for x in ['Categoria'] + MESI + ['Totale']]]
    cats = [c for c, _ in CATEGORIE] + [ALTRO]
    tabella = defaultdict(lambda: [Decimal(0)] * 12)
    for d in ricevute:
        if d['data']:
            tabella[d['categoria']][d['data'].month - 1] += d['totale']
    for c in cats:
        if c in tabella:
            v = tabella[c]
            righe.append([c] + v + [Cella(sum(v), 4)])
    colonne = [sum((tabella[c][m] for c in tabella), Decimal(0)) for m in range(12)]
    righe.append([Cella('Totale', 5)] + [Cella(x, 4) for x in colonne] + [Cella(sum(colonne), 4)])
    # Le fatture senza data non hanno un mese: lo si dice, se no i due totali non tornano.
    senza = [d for d in ricevute if not d['data']]
    if senza:
        righe.append([Cella('Più %d fattur%s senza data (%s), fuori dai mesi: vedi Da controllare.'
                            % (len(senza), 'a' if len(senza) == 1 else 'e',
                               euro(sum((d['totale'] for d in senza), Decimal(0)))), 5)])
    righe.append([])
    righe.append([Cella(x, 3) for x in ['Categoria', 'N. fatture', 'Imponibile', 'IVA', 'Totale']])
    for c in cats:
        ds = [d for d in ricevute if d['categoria'] == c]
        if ds:
            righe.append([c, len(ds), sum(d['imponibile'] for d in ds), sum(d['iva'] for d in ds), sum(d['totale'] for d in ds)])
    righe.append([])
    righe.append([Cella('Fatture emesse per mese', 5)])
    righe.append([Cella(x, 3) for x in ['Mese', 'N. fatture', 'Imponibile', 'IVA', 'Totale']])
    for m in range(12):
        ds = [d for d in emesse if d['data'] and d['data'].month == m + 1]
        if ds:
            righe.append([MESI[m], len(ds), sum(d['imponibile'] for d in ds), sum(d['iva'] for d in ds), sum(d['totale'] for d in ds)])
    if emesse:
        righe.append([Cella('Totale', 5), len(emesse), Cella(sum(d['imponibile'] for d in emesse), 4),
                      Cella(sum(d['iva'] for d in emesse), 4), Cella(sum(d['totale'] for d in emesse), 4)])
    righe.append([])
    righe.append(['Le categorie sono proposte dal programma: cosa si scarica, e quanto, lo decide il commercialista.'])
    return righe


if __name__ == '__main__':
    sys.exit(main())
