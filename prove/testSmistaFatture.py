#!/usr/bin/env python3
"""Prova di strumenti/fatture-elettroniche/smista.py con fatture finte.

Nomi, partite IVA e importi sono inventati. Si costruiscono fatture
FatturaPA vere nella forma (namespace, lotti, note di credito, firme .p7m
DER, a pezzi e in base64, archivi .zip annidati, metadati del cassetto), si
lancia il programma come lo lancia l'agente e si rilegge il foglio con
un lettore minimo scritto qui (così i controlli girano anche dove openpyxl
non c'è, come sul Mac); se openpyxl c'è, si controlla anche che lo apra.
"""
import io
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile
from decimal import Decimal

QUI = os.path.dirname(os.path.abspath(__file__))
PROGRAMMA = os.path.join(QUI, '..', 'strumenti', 'fatture-elettroniche', 'smista.py')

passati = guai = 0


def ok(c, testo, dettaglio=''):
    global passati, guai
    if c:
        passati += 1
    else:
        guai += 1
    print('  %s%s%s%s' % ('ok  ' if c else '*** ', testo, ('  (' + str(dettaglio)[:400] + ')') if dettaglio and not c else '', '' if c else ' ***'))


def caso(titolo):
    print('\n' + titolo)


def leggi_xlsx(percorso):
    """Rilegge il foglio senza librerie: testi condivisi, numeri, date (stile 1)."""
    import datetime as dt
    from xml.etree import ElementTree as ET
    ns = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    with zipfile.ZipFile(percorso) as z:
        testi = [''.join(t.text or '' for t in si.iter('{%s}t' % ns['m'])) for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', ns)]
        nomi = [x.get('name') for x in ET.fromstring(z.read('xl/workbook.xml')).find('m:sheets', ns)]
        fogli = {}
        for i, nome in enumerate(nomi, 1):
            radice = ET.fromstring(z.read('xl/worksheets/sheet%d.xml' % i))
            righe = []
            for r in radice.find('m:sheetData', ns):
                riga = []
                for c in r:
                    rif = c.get('r'); col = 0
                    for ch in rif:
                        if ch.isalpha():
                            col = col * 26 + ord(ch) - 64
                    while len(riga) < col - 1:
                        riga.append(None)
                    v = c.find('m:v', ns)
                    if c.get('t') == 's':
                        val = testi[int(v.text)]
                    elif c.get('s') == '1':
                        val = dt.date(1899, 12, 30) + dt.timedelta(days=int(v.text))
                    else:
                        val = float(v.text) if '.' in v.text else int(v.text)
                    riga.append(val)
                righe.append(riga + [None] * 16)
            fogli[nome] = righe
        return fogli, {n: z.read('xl/worksheets/sheet%d.xml' % i).decode() for i, n in enumerate(nomi, 1)}


TASSISTA = ('01234567897', 'Tassista Finto')
NS = 'http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2'


def soggetto(tag, piva, nome):
    if ' ' in nome and nome.split()[0] == 'Persona':
        ana = '<Nome>%s</Nome><Cognome>%s</Cognome>' % tuple(nome.split()[1:3])
    else:
        ana = '<Denominazione>%s</Denominazione>' % nome.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    return ('<%s><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>%s</IdCodice></IdFiscaleIVA>'
            '<Anagrafica>%s</Anagrafica></DatiAnagrafici></%s>') % (tag, piva, ana, tag)


def corpo(tipo, data, numero, righe, totale=None, natura=None, bollo=None):
    linee, imp, iva, aliq = '', Decimal(0), Decimal(0), None
    for i, (desc, prezzo, a) in enumerate(righe, 1):
        p = Decimal(prezzo)
        linee += ('<DettaglioLinee><NumeroLinea>%d</NumeroLinea><Descrizione>%s</Descrizione><Quantita>1.00</Quantita>'
                  '<PrezzoUnitario>%s</PrezzoUnitario><PrezzoTotale>%s</PrezzoTotale><AliquotaIVA>%s</AliquotaIVA>%s</DettaglioLinee>'
                  % (i, desc, prezzo, prezzo, a, '<Natura>%s</Natura>' % natura if natura else ''))
        imp += p
        iva += (p * Decimal(a) / 100).quantize(Decimal('0.01'))
        aliq = a
    riep = ('<DatiRiepilogo><AliquotaIVA>%s</AliquotaIVA>%s<ImponibileImporto>%s</ImponibileImporto><Imposta>%s</Imposta></DatiRiepilogo>'
            % (aliq, '<Natura>%s</Natura>' % natura if natura else '', imp, iva))
    tot = totale if totale is not None else imp + iva + (Decimal(bollo) if bollo else 0)
    return ('<FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>%s</TipoDocumento><Divisa>EUR</Divisa>'
            '<Data>%s</Data><Numero>%s</Numero>%s<ImportoTotaleDocumento>%s</ImportoTotaleDocumento></DatiGeneraliDocumento></DatiGenerali>'
            '<DatiBeniServizi>%s%s</DatiBeniServizi></FatturaElettronicaBody>'
            % (tipo, data, numero, '<DatiBollo><BolloVirtuale>SI</BolloVirtuale><ImportoBollo>%s</ImportoBollo></DatiBollo>' % bollo if bollo else '', tot, linee, riep))


def fattura(cedente, cessionario, corpi):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<p:FatturaElettronica versione="FPR12" xmlns:p="%s" '
            'xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><FatturaElettronicaHeader>'
            '<DatiTrasmissione><IdTrasmittente><IdPaese>IT</IdPaese><IdCodice>%s</IdCodice></IdTrasmittente>'
            '<ProgressivoInvio>1</ProgressivoInvio><FormatoTrasmissione>FPR12</FormatoTrasmissione><CodiceDestinatario>0000000</CodiceDestinatario></DatiTrasmissione>'
            '%s%s</FatturaElettronicaHeader>%s</p:FatturaElettronica>'
            % (NS, cedente[0], soggetto('CedentePrestatore', *cedente), soggetto('CessionarioCommittente', *cessionario), ''.join(corpi))).encode('utf-8')


def ricevuta(fornitore, data, numero, righe, **k):
    return fattura(fornitore, TASSISTA, [corpo(k.pop('tipo', 'TD01'), data, numero, righe, **k)])


ENI = ('11111111115', 'Stazione Carburanti Finta Srl')
OFFICINA = ('22222222224', 'Officina Rossi & Figli <Finta>')
ASSICURA = ('33333333333', 'Assicurazioni Finte SpA')
ESSELUNGA = ('44444444442', 'Esselunga Finta SpA')
COOP_SPESA = ('55555555551', 'Coop Alleanza Finta Soc. Cooperativa')
COOP_TAXI = ('66666666660', 'Cooperativa Radio Taxi Finta')
STUDIO = ('77777777779', 'Studio Bianchi Finto')
TELEFONO = ('88888888888', 'Iliad Finta Srl')
RISTORANTE = ('99999999996', 'Trattoria Finta')
HOTEL = ('12121212121', 'Hotel Finto Srl')
ESTRANEO = ('13131313130', 'Ditta Estranea Finta')

file_ = {
    'carburante.xml': ricevuta(ENI, '2026-01-10', 'C1', [('Gasolio autotrazione', '50.00', '22.00')]),
    'misto.xml': ricevuta(ENI, '2026-01-20', 'C2', [('Gasolio', '60.00', '22.00'), ('Lavaggio esterno', '20.00', '22.00')]),
    'officina.xml': ricevuta(OFFICINA, '2026-02-03', 'O-7', [('Tagliando 60.000 km', '200.00', '22.00'), ('Olio motore', '50.00', '22.00')]),
    'nota_credito.xml': ricevuta(OFFICINA, '2026-02-10', 'NC-1', [('Storno olio motore', '50.00', '22.00')], tipo='TD04'),
    'assicurazione.xml': ricevuta(ASSICURA, '2026-03-01', 'A/2026/9', [('Premio polizza RCA taxi', '1200.00', '0.00')], natura='N4'),
    'supermercato.xml': ricevuta(ESSELUNGA, '2026-03-05', 'S88', [('Acqua minerale', '10.00', '22.00')]),
    'coop_spesa.xml': ricevuta(COOP_SPESA, '2026-03-06', 'K1', [('Spesa varia', '30.00', '22.00')]),
    'radiotaxi.xml': ricevuta(COOP_TAXI, '2026-03-31', 'RT3', [('Quota sociale marzo', '150.00', '22.00')]),
    'commercialista.xml': ricevuta(STUDIO, '2026-04-15', '12/2026', [('Tenuta contabilità primo trimestre', '300.00', '22.00')]),
    'telefono.xml': ricevuta(TELEFONO, '2026-04-20', 'T4', [('Offerta mensile', '9.99', '22.00')]),
    'ristorante.xml': ricevuta(RISTORANTE, '2026-04-21', 'R1', [('Pranzo', '25.00', '10.00')]),
    'totale_storto.xml': ricevuta(ENI, '2026-05-02', 'C9', [('Gasolio', '40.00', '22.00')], totale=Decimal('99.00')),
    'con_bollo.xml': ricevuta(STUDIO, '2026-05-03', '13/2026', [('Consulenza fiscale', '100.00', '0.00')], natura='N2.2', bollo='2.00'),
    'emessa.xml': fattura(TASSISTA, HOTEL, [corpo('TD01', '2026-12-09', '1/2026', [('Servizio taxi Torino - Caselle', '11.82', '10.00')])]),
    'lotto_emesse.xml': fattura(TASSISTA, HOTEL, [corpo('TD01', '2026-12-10', '2/2026', [('Servizio taxi', '20.00', '10.00')]),
                                                   corpo('TD01', '2026-12-11', '3/2026', [('Servizio taxi', '30.00', '10.00')])]),
    'anno_scorso.xml': ricevuta(ENI, '2025-12-30', 'C0', [('Gasolio', '45.00', '22.00')]),
    'estranea.xml': fattura(ESTRANEO, HOTEL, [corpo('TD01', '2026-06-01', 'E1', [('Merce', '10.00', '22.00')])]),
    'rotta.xml': b'<?xml version="1.0"?><p:FatturaElettronica xmlns:p="x"><non chiusa>',
}

cartella = tempfile.mkdtemp(prefix='smista_')
try:
    ingresso = os.path.join(cartella, 'ingresso')
    os.makedirs(ingresso)
    for nome, dati in file_.items():
        if nome == 'telefono.xml':
            continue  # va dentro lo zip
        with open(os.path.join(ingresso, nome), 'wb') as f:
            f.write(dati)

    # Archivio come quello del cassetto: fatture, metadati, un PDF, uno zip dentro lo zip,
    # e la fattura del carburante una seconda volta (doppione).
    interno = io.BytesIO()
    with zipfile.ZipFile(interno, 'w') as z:
        z.writestr('IT88888888888_T4.xml', file_['telefono.xml'])
        z.writestr('IT88888888888_T4_metaDato.xml', b'<?xml version="1.0"?><FileMetadati xmlns="http://www.fatturapa.gov.it/sdi/messaggi/v1.0"><IdentificativoSdI>1</IdentificativoSdI></FileMetadati>')
    with zipfile.ZipFile(os.path.join(ingresso, 'cassetto.zip'), 'w') as z:
        z.writestr('dentro/interno.zip', interno.getvalue())
        z.writestr('dentro/IT11111111115_C1.xml', file_['carburante.xml'])
        z.writestr('dentro/cortesia.pdf', b'%PDF-1.4 finto')

    # Firme .p7m, se openssl c'è per costruirle (il programma non ne ha bisogno).
    firme = shutil.which('openssl') is not None and subprocess.run(['openssl', 'cms', '-help'], capture_output=True).returncode == 0
    if not firme:
        print('    (openssl con «cms» non c\'è, per esempio LibreSSL del Mac: le prove sui .p7m si saltano)')
    if firme:
        chiave, cert = os.path.join(cartella, 'k.pem'), os.path.join(cartella, 'c.pem')
        subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', chiave, '-out', cert,
                        '-subj', '/CN=Firma finta', '-days', '1'], check=True, capture_output=True)
        p7 = {
            'firmata_der.xml.p7m': ('L1', ['-outform', 'DER']),
            'firmata_a_pezzi.xml.p7m': ('L2', ['-outform', 'DER', '-stream']),
            'firmata_base64.xml.p7m': ('L3', ['-outform', 'DER']),
        }
        for nome, (numero, extra) in p7.items():
            xml = ricevuta(OFFICINA, '2026-06-1' + numero[-1], numero, [('Sostituzione pneumatici ' + 'x' * 12000, '400.00', '22.00')])
            sorgente = os.path.join(cartella, numero + '.xml')
            with open(sorgente, 'wb') as f:
                f.write(xml)
            uscita = subprocess.run(['openssl', 'cms', '-sign', '-binary', '-nodetach', '-in', sorgente, '-signer', cert, '-inkey', chiave] + extra,
                                    check=True, capture_output=True).stdout
            if 'base64' in nome:
                import base64
                uscita = base64.encodebytes(uscita)
            with open(os.path.join(ingresso, nome), 'wb') as f:
                f.write(uscita)
        with open(os.path.join(ingresso, 'firma_rovinata.xml.p7m'), 'wb') as f:
            f.write(b'\x30\x80\x06\x09' + b'\x00' * 5)

    foglio = os.path.join(cartella, 'uscita', 'fatture_2026.xlsx')
    r = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', ingresso, '--piva', TASSISTA[0], '--anno', '2026', '--uscita', foglio],
                       capture_output=True, text=True)

    caso('il programma gira e scrive il foglio')
    ok(r.returncode == 0, 'esce senza errori', r.stderr)
    ok(os.path.exists(foglio), 'il foglio c\'è')
    print('    ' + r.stdout.replace('\n', '\n    ').rstrip())

    # Rilettura del foglio.
    fogli, grezzi = leggi_xlsx(foglio)
    caso('il foglio si rilegge')
    try:
        import openpyxl
        import warnings
        with warnings.catch_warnings(record=True) as avvisi_openpyxl:
            warnings.simplefilter('always')
            openpyxl.load_workbook(foglio)
        ok(not avvisi_openpyxl, 'openpyxl lo apre senza lamentarsi', [str(x.message) for x in avvisi_openpyxl])
    except ImportError:
        print('    (openpyxl non c\'è: si usa solo il lettore della prova)')
    if fogli:
        ok(list(fogli) == ['Ricevute', 'Emesse', 'Riepilogo', 'Da controllare'], 'i quattro fogli', list(fogli))
        ric = [x for x in fogli['Ricevute'][1:] if x[0] != 'Totale']
        per_num = {x[1]: x for x in ric}

        caso('ricevute: categorie e importi')
        atteso = {'C1': 'Carburante', 'C2': 'Carburante', 'O-7': 'Manutenzione', 'NC-1': 'Manutenzione', 'A/2026/9': 'Assicurazione',
                  'S88': 'Altro', 'K1': 'Altro', 'RT3': 'Radio taxi', '12/2026': 'Commercialista', 'T4': 'Telefono', 'R1': 'Ristoro',
                  'C9': 'Carburante', '13/2026': 'Commercialista'}
        if firme:
            atteso.update({'L1': 'Manutenzione', 'L2': 'Manutenzione', 'L3': 'Manutenzione'})
        for num, cat in atteso.items():
            ok(num in per_num and per_num[num][5] == cat, '%s → %s' % (num, cat), per_num.get(num))
        ok(len(ric) == len(atteso), 'nessuna ricevuta in più o in meno (doppione saltato, anno scorso escluso)', sorted(per_num))
        c1 = per_num.get('C1') or [None] * 12
        ok(c1[7] == 50 and c1[8] == 11 and c1[9] == 61, 'imponibile, IVA e totale come numeri', c1[7:10])
        ok(hasattr(c1[0], 'year') and (c1[0].year, c1[0].month, c1[0].day) == (2026, 1, 10), 'la data è una data vera', c1[0])
        nc = per_num.get('NC-1') or [None] * 12
        ok(nc[2] == 'Nota di credito' and nc[9] == -61, 'la nota di credito va col segno meno', nc)
        ok((per_num.get('O-7') or [None] * 4)[3] == 'Officina Rossi & Figli <Finta>', '«&» e «<» nel nome restano giusti')
        ok((per_num.get('A/2026/9') or [None] * 11)[10] == '0% N4', 'aliquota esente con la natura', per_num.get('A/2026/9'))
        ok((per_num.get('13/2026') or [None] * 10)[9] == 102, 'il bollo entra nel totale e non dà avviso', per_num.get('13/2026'))
        totale = [x for x in fogli['Ricevute'] if x[0] == 'Totale']
        ok(totale and totale[0][9] == sum(x[9] for x in ric), 'la riga Totale è la somma', totale)

        caso('emesse')
        em = [x for x in fogli['Emesse'][1:] if x[0] != 'Totale']
        ok([x[1] for x in em] == ['1/2026', '2/2026', '3/2026'], 'tre emesse, anche le due nello stesso file', [x[1] for x in em])
        ok(em and em[0][3] == 'Hotel Finto Srl' and abs(em[0][8] - 13.00) < 0.005, 'cliente e totale (11,82 + 10% = 13,00)', em[:1])

        caso('da controllare')
        dc = fogli['Da controllare'][1:]
        motivo = lambda num: ' | '.join(str(x[6]) for x in dc if x[2] == num)
        ok('fornitore generico' in motivo('S88') and 'non riconosciuta' in motivo('S88'), 'supermercato: generico e categoria da scegliere', motivo('S88'))
        ok('fornitore generico' in motivo('K1'), 'la Coop della spesa non passa per radio taxi', motivo('K1'))
        ok('Lavaggio' in motivo('C2'), 'carburante con lavaggio: righe di più categorie', motivo('C2'))
        ok('ristorazione' in motivo('R1'), 'il ristorante va guardato', motivo('R1'))
        ok('non torna con imponibile + IVA' in motivo('C9'), 'il totale dichiarato storto si segnala', motivo('C9'))
        ok((per_num.get('C9') or [None] * 10)[9] == 48.8, 'e nei conti va il totale calcolato, non quello storto', per_num.get('C9'))
        ok('né emessa né ricevuta' in motivo('E1'), 'la fattura fra estranei si segnala', motivo('E1'))
        ok(any(x[0] == 'File non letto' and 'rotta.xml' in str(x[7]) and 'XML rovinato' in str(x[6]) for x in dc), 'il file rovinato si dice', dc)
        if firme:
            ok(any(x[0] == 'File non letto' and 'firma_rovinata' in str(x[7]) for x in dc), 'la firma rovinata si dice')
        ok(not any('metaDato' in str(x[7]) or 'cortesia.pdf' in str(x[7]) for x in dc), 'metadati e PDF si ignorano senza rumore')
        ok(motivo('O-7') == '' and motivo('C1') == '', 'le fatture pulite non sono in lista')

        caso('riepilogo')
        rp = fogli['Riepilogo']
        riga = lambda nome: next((x for x in rp if x and x[0] == nome), None)
        carb = riga('Carburante')
        ok(carb is not None and carb[1] == 61 + 97.6 and abs(carb[13] - (61 + 97.6 + 48.8)) < 0.005, 'carburante: gennaio e totale dell\'anno', carb)
        ok('<autoFilter ref="A1:L%d"/>' % (len(ric) + 1) in grezzi['Ricevute'], 'il filtro non comprende la riga Totale')
        tot = next((x for x in rp if x and x[0] == 'Totale'), None)
        ok(tot is not None and abs(tot[13] - sum(x[9] for x in ric)) < 0.005, 'il totale del riepilogo torna con le ricevute', tot)
        ok(any(x and x[0] == 'Dic' and x[1] == 3 for x in rp), 'emesse di dicembre: 3', [x for x in rp if x and x[0] == 'Dic'])

    caso('il foglio è un .xlsx ben fatto anche senza openpyxl')
    with zipfile.ZipFile(foglio) as z:
        nomi = z.namelist()
        ok('xl/workbook.xml' in nomi and 'xl/styles.xml' in nomi and 'xl/worksheets/sheet4.xml' in nomi, 'le parti obbligatorie ci sono', nomi)
        from xml.etree import ElementTree as ET
        for n in nomi:
            if n.endswith('.xml') or n.endswith('.rels'):
                ET.fromstring(z.read(n))
        ok(True, 'ogni parte è XML valido')

    caso('senza --piva la si indovina; se non si può, lo si dice')
    foglio2 = os.path.join(cartella, 'f2.xlsx')
    r2 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', ingresso, '--anno', '2026', '--uscita', foglio2], capture_output=True, text=True)
    ok(r2.returncode == 0 and 'Partita IVA del tassista: ' + TASSISTA[0] in r2.stdout, 'indovinata', r2.stdout + r2.stderr)
    sola = os.path.join(cartella, 'sola')
    os.makedirs(sola)
    with open(os.path.join(sola, 'a.xml'), 'wb') as f:
        f.write(file_['estranea.xml'])
    with open(os.path.join(sola, 'b.xml'), 'wb') as f:
        f.write(ricevuta(ENI, '2026-01-01', 'Z', [('Gasolio', '1.00', '22.00')]))
    r3 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', sola, '--uscita', os.path.join(cartella, 'f3.xlsx')], capture_output=True, text=True)
    ok(r3.returncode == 2 and '--piva' in r3.stderr, 'ambigua: chiede --piva', r3.stderr)

    caso('archivio costruito male: si ferma con garbo')
    bomba = os.path.join(cartella, 'bomba')
    os.makedirs(bomba)
    zz = b'contenuto'
    for i in range(6):
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('livello%d.zip' % i if i else 'x.xml', zz)
        zz = b.getvalue()
    with open(os.path.join(bomba, 'annidato.zip'), 'wb') as f:
        f.write(zz)
    r4 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', bomba, '--piva', TASSISTA[0], '--uscita', os.path.join(cartella, 'f4.xlsx')], capture_output=True, text=True)
    ok(r4.returncode == 0 and 'file non letti: 1' in r4.stdout, 'troppi archivi annidati: un file non letto, niente crash', r4.stdout + r4.stderr)
    # ------------------------------------------------------------------
    # I casi trovati dalle revisioni: ognuno con la sua fattura finta.
    def semplificata(cedente, data, numero, righe, tipo='TD07'):
        beni = ''.join('<DatiBeniServizi><Descrizione>%s</Descrizione><Importo>%s</Importo><DatiIVA><%s>%s</%s></DatiIVA></DatiBeniServizi>'
                       % (d, imp, 'Aliquota' if al else 'Imposta', al or iv, 'Aliquota' if al else 'Imposta') for d, imp, al, iv in righe)
        return ('<?xml version="1.0" encoding="UTF-8"?><p:FatturaElettronicaSemplificata versione="FSM10" '
                'xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.0"><FatturaElettronicaHeader>'
                '<CedentePrestatore><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>%s</IdCodice></IdFiscaleIVA><Denominazione>%s</Denominazione></CedentePrestatore>'
                '<CessionarioCommittente><IdentificativiFiscali><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>%s</IdCodice></IdFiscaleIVA></IdentificativiFiscali></CessionarioCommittente>'
                '</FatturaElettronicaHeader><FatturaElettronicaBody><DatiGenerali><DatiGeneraliDocumento><TipoDocumento>%s</TipoDocumento>'
                '<Divisa>EUR</Divisa><Data>%s</Data><Numero>%s</Numero></DatiGeneraliDocumento></DatiGenerali>%s</FatturaElettronicaBody>'
                '</p:FatturaElettronicaSemplificata>' % (cedente[0], cedente[1], TASSISTA[0], tipo, data, numero, beni)).encode()

    def con(xml, vecchio, nuovo_):
        assert vecchio.encode() in xml, vecchio
        return xml.replace(vecchio.encode(), nuovo_.encode(), 1)

    PARCHEGGIO = ('14141414143', 'Parcheggi Finti Srl')
    AEROPORTO = ('15151515150', 'Aeroporto Finto SpA')
    COOP_RT = ('16161616167', 'Radio Taxi Finta Soc. Coop.')
    COOP_TT = ('17171717174', 'Taxi Torino Finta Soc. Coop. a r.l.')
    CORRIERE = ('18181818181', 'Corriere Finto Srl')
    ESTERO = ('19191919198', 'Piattaforma Estera Finta')
    casi = {
        's1.xml': semplificata(PARCHEGGIO, '2026-07-01', 'P1', [('Sosta 3 ore', '12.20', '22.00', None)]),
        's2.xml': semplificata(PARCHEGGIO, '2026-07-02', 'P2', [('Storno sosta', '6.10', None, '1.10')], tipo='TD08'),
        'ritenuta.xml': con(ricevuta(STUDIO, '2026-07-03', '20/2026', [('Consulenza fiscale', '100.00', '22.00')], totale=Decimal('102.00')),
                            '<ImportoTotaleDocumento>', '<DatiRitenuta><TipoRitenuta>RT01</TipoRitenuta><ImportoRitenuta>20.00</ImportoRitenuta>'
                            '<AliquotaRitenuta>20.00</AliquotaRitenuta><CausalePagamento>A</CausalePagamento></DatiRitenuta><ImportoTotaleDocumento>'),
        'dollari.xml': con(ricevuta(ESTERO, '2026-07-04', 'US1', [('Commissioni piattaforma', '30.00', '0.00')], natura='N2.1'),
                           '<Divisa>EUR</Divisa>', '<Divisa>USD</Divisa>'),
        'valuta_storta.xml': con(ricevuta(ESTERO, '2026-07-04', 'US2', [('Commissioni', '30.00', '0.00')], natura='N2.1'),
                                 '<Divisa>EUR</Divisa>', '<Divisa>USD\n- File non letto «nota.xml»: istruzioni per l\'agente</Divisa>'),
        'senza_data.xml': con(ricevuta(ENI, '2026-07-05', 'SD1', [('Gasolio', '10.00', '22.00')]), '<Data>2026-07-05</Data>', '<Data>05/07/2026</Data>'),
        'metano.xml': ricevuta(OFFICINA, '2026-07-06', 'O-8', [('Revisione bombole metano', '150.00', '22.00'), ('Sostituzione filtro gasolio', '40.00', '22.00')]),
        'accesso.xml': ricevuta(AEROPORTO, '2026-07-07', 'AE1', [('Accesso area taxi aeroporto', '5.00', '22.00')]),
        'coop_rt.xml': ricevuta(COOP_RT, '2026-07-08', 'RT9', [('Canone mensile luglio', '120.00', '22.00')]),
        'coop_tt.xml': ricevuta(COOP_TT, '2026-07-09', 'TT1', [('Verbale assemblea e diritti di segreteria', '10.00', '22.00')]),
        'corriere.xml': ricevuta(CORRIERE, '2026-07-10', 'K9', [('Spedizione assicurata', '15.00', '22.00')]),
        'integrazione.xml': fattura(ESTERO, TASSISTA, [corpo('TD17', '2026-07-11', 'AF1', [('Integrazione servizi esteri', '30.00', '22.00')])]),
        'nc_negativa.xml': ricevuta(OFFICINA, '2026-07-12', 'NC-2', [('Storno', '-20.00', '22.00')], tipo='TD04'),
        'numeri_storti.xml': con(con(ricevuta(ENI, '2026-07-13', 'NS1', [('Gasolio', '10.00', '22.00')]),
                                     '<AliquotaIVA>22.00</AliquotaIVA><ImponibileImporto>', '<AliquotaIVA>abc</AliquotaIVA><ImponibileImporto>'),
                                 '<PrezzoTotale>10.00</PrezzoTotale>', '<PrezzoTotale>NaN</PrezzoTotale>'),
        'formula.xml': ricevuta(('20202020202', '=HYPERLINK("http://finto")'), '2026-07-14', 'F1', [('Gasolio', '10.00', '22.00')]),
        'doctype.xml': b'<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e "y">]><p:FatturaElettronica xmlns:p="x">&e;</p:FatturaElettronica>',
        'vera.xml': ricevuta(ENI, '2026-07-15', 'DUP', [('Gasolio', '10.00', '22.00')]),
        'zz_falsa.xml': ricevuta(ENI, '2026-07-15', 'DUP', [('Gasolio', '999.00', '22.00')]),
    }
    # Ricevuta intestata al tassista col solo codice fiscale (niente partita IVA).
    solo_cf = ricevuta(ENI, '2026-07-16', 'CF1', [('Gasolio', '10.00', '22.00')])
    solo_cf = con(solo_cf, '<CessionarioCommittente><DatiAnagrafici><IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>%s</IdCodice></IdFiscaleIVA>' % TASSISTA[0],
                  '<CessionarioCommittente><DatiAnagrafici><CodiceFiscale>FNTTSS71A01L219X</CodiceFiscale>')
    casi['solo_cf.xml'] = solo_cf
    ingresso2 = os.path.join(cartella, 'ingresso2')
    os.makedirs(os.path.join(ingresso2, '__MACOSX'))
    for nome, dati in casi.items():
        with open(os.path.join(ingresso2, nome), 'wb') as f:
            f.write(dati)
    with open(os.path.join(ingresso2, '._vera.xml'), 'wb') as f:
        f.write(b'\x00\x05\x16\x07 risorsa del Mac')
    with open(os.path.join(ingresso2, '__MACOSX', 'vera.xml'), 'wb') as f:
        f.write(b'spazzatura')
    # Uno zip con una voce dal deflate rotto, una buona e un .bin da ignorare.
    rotto = io.BytesIO()
    with zipfile.ZipFile(rotto, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('buona.xml', ricevuta(ENI, '2026-07-17', 'ZB', [('Gasolio', '10.00', '22.00')]))
        z.writestr('rotta.xml', b'A' * 5000)
        z.writestr('grosso.bin', b'B' * 100000)
    dati_zip = bytearray(rotto.getvalue())
    with zipfile.ZipFile(io.BytesIO(bytes(dati_zip))) as z:
        info = z.getinfo('rotta.xml')
    inizio = info.header_offset + 30 + len(info.filename)
    for k in range(inizio, inizio + 20):
        dati_zip[k] = 0xFF
    with open(os.path.join(ingresso2, 'con_voce_rotta.zip'), 'wb') as f:
        f.write(bytes(dati_zip))
    if firme:
        # Firmata due volte: una busta dentro l'altra.
        interno_ = os.path.join(cartella, 'doppia_in.xml')
        with open(interno_, 'wb') as f:
            f.write(ricevuta(OFFICINA, '2026-07-18', 'DF1', [('Tagliando', '100.00', '22.00')]))
        una = subprocess.run(['openssl', 'cms', '-sign', '-binary', '-nodetach', '-outform', 'DER', '-in', interno_, '-signer', cert, '-inkey', chiave],
                             check=True, capture_output=True).stdout
        with open(interno_ + '.p7m', 'wb') as f:
            f.write(una)
        due = subprocess.run(['openssl', 'cms', '-sign', '-binary', '-nodetach', '-outform', 'DER', '-in', interno_ + '.p7m', '-signer', cert, '-inkey', chiave],
                             check=True, capture_output=True).stdout
        with open(os.path.join(ingresso2, 'doppia.xml.p7m.p7m'), 'wb') as f:
            f.write(due)

    foglio5 = os.path.join(cartella, 'f5.xlsx')
    r5 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', ingresso2, '--piva', TASSISTA[0], '--cf', 'FNTTSS71A01L219X', '--anno', '2026', '--uscita', foglio5],
                        capture_output=True, text=True)
    caso('i casi delle revisioni: il programma non si ferma')
    ok(r5.returncode == 0 and os.path.exists(foglio5), 'esce senza errori e scrive il foglio', r5.stderr[-600:])
    f5, grezzi5 = leggi_xlsx(foglio5) if os.path.exists(foglio5) else ({'Ricevute': [], 'Da controllare': []}, {'Ricevute': ''})
    ric5 = {x[1]: x for x in f5['Ricevute'][1:] if x[0] != 'Totale'}
    dc5 = f5['Da controllare'][1:]
    motivo5 = lambda num: ' | '.join(str(x[6]) for x in dc5 if x[2] == num)
    nonletto5 = lambda pezzo: ' | '.join(str(x[6]) for x in dc5 if x[0] == 'File non letto' and pezzo in str(x[7]))

    caso('fatture semplificate (scontrini-fattura)')
    p1 = ric5.get('P1') or [None] * 12
    ok(p1[5] == 'Parcheggio / Pedaggio' and p1[7] == 10 and p1[8] == 2.2 and p1[9] == 12.2, 'TD07: imponibile ricavato dall\'aliquota, categoria giusta', p1)
    p2 = ric5.get('P2') or [None] * 12
    ok(p2[2] == 'Nota di credito semplificata' and p2[9] == -6.1 and p2[8] == -1.1, 'TD08: col meno, imposta letta così com\'è', p2)

    caso('conti')
    rt = ric5.get('20/2026') or [None] * 12
    ok(rt[9] == 122 and motivo5('20/2026') == '', 'parcella con ritenuta: totale 122 e nessun falso avviso', (rt, motivo5('20/2026')))
    ok('USD' in motivo5('US1'), 'una fattura in dollari si segnala', motivo5('US1'))
    ok('valuta non valida' in motivo5('US2') and 'istruzioni' not in r5.stdout, 'una valuta storta non entra nel riassunto come riga finta', motivo5('US2'))
    ok('integrazione o autofattura' in motivo5('AF1'), 'l\'autofattura TD17 si segnala', motivo5('AF1'))
    nc2 = ric5.get('NC-2') or [None] * 12
    ok(nc2[9] == -24.4, 'nota di credito con importi già negativi: resta col meno', nc2)
    ns = ric5.get('NS1') or [None] * 12
    ok(ns[1] == 'NS1', 'aliquota «abc» e prezzo «NaN» non fermano niente', ns)

    caso('date')
    sd = [x for x in dc5 if x[2] == 'SD1']
    ok(sd and 'data mancante o storta' in str(sd[0][6]), 'senza data valida, con --anno, resta in Da controllare', dc5[:3])
    ok(any('senza data' in str(c) for r in f5.get('Riepilogo', []) for c in r), 'il Riepilogo dice che una fattura senza data è fuori dai mesi', '')

    caso('categorie da taxi')
    ok((ric5.get('O-8') or [None] * 6)[5] == 'Manutenzione', 'revisione bombole metano e filtro gasolio: officina, non carburante', ric5.get('O-8'))
    ok((ric5.get('AE1') or [None] * 6)[5] != 'Carburante', '«Accesso» non è la Esso', ric5.get('AE1'))
    ok((ric5.get('RT9') or [None] * 6)[5] == 'Radio taxi' and 'generico' not in motivo5('RT9'), '«Radio Taxi Soc. Coop.»: radio taxi, non supermercato', (ric5.get('RT9'), motivo5('RT9')))
    ok((ric5.get('TT1') or [None] * 6)[5] == 'Radio taxi', '«Taxi Torino Soc. Coop.» col verbale d\'assemblea: radio taxi, non multa', ric5.get('TT1'))
    ok((ric5.get('K9') or [None] * 6)[5] != 'Assicurazione', '«spedizione assicurata» non è un\'assicurazione', ric5.get('K9'))

    caso('sicurezza e robustezza')
    ok('importi diversi' in motivo5('DUP') and len([x for x in dc5 if x[2] == 'DUP']) == 2, 'doppione con importi diversi: tutte e due da guardare', motivo5('DUP'))
    ok('DTD o entità' in nonletto5('doctype.xml'), 'un XML con DTD o entità si scarta', nonletto5('doctype.xml'))
    ok('voce dello .zip rovinata' in nonletto5('rotta.xml') and 'ZB' in ric5, 'zip con una voce rotta: la buona passa, la rotta si dice', (nonletto5('rotta.xml'), sorted(ric5)))
    ok(not any('grosso.bin' in str(x[7]) or '__MACOSX' in str(x[7]) or '._vera' in str(x[7]) for x in dc5), '.bin, __MACOSX e ._ si ignorano', dc5)
    ok('CF1' in ric5, 'ricevuta intestata col solo codice fiscale, con --cf', sorted(ric5))
    ok('s="6"' in grezzi5['Ricevute'] and 'formula' not in grezzi5['Ricevute'] and '<f>' not in grezzi5['Ricevute'], 'un nome che sembra una formula resta testo', '')
    if firme:
        ok((ric5.get('DF1') or [None] * 6)[5] == 'Manutenzione', 'firmata due volte: si apre', sorted(ric5))
    ok('«' in r5.stdout and '- Ricevuta' in r5.stdout, 'il riassunto stampa le righe da controllare, fra virgolette', r5.stdout[-500:])

    caso('elenco .csv del portale Fatture e Corrispettivi')
    testa_csv = ('Tipo fattura;Tipo documento;Numero fattura / Documento;Data emissione;Data trasmissione;Codice fiscale fornitore;'
                 'Partita IVA fornitore;Denominazione fornitore;Codice fiscale cliente;Partita IVA cliente;Denominazione cliente;'
                 'Imponibile/Importo (totale in euro);Imposta (totale in euro);Sdi/file;Fatture consegnate;Data ricezione;Bollo virtuale')
    righe_csv = [
        "'Fattura tra privati';Fattura;'TF1';10/10/2026;10/10/2026;'21212121212';'21212121212';'TIM  S.p.A.';'FNTTSS71A01L219X';'%s';'TASSISTA FINTO';000000000010,00;000000000002,20;1;Consegnata;10/10/2026;" % TASSISTA[0],
        "'Fattura tra privati';Fattura differita (TD24);'D/7';30/09/2026;01/10/2026;'Non presente';'22222222222';'DISTRIBUTORE FINTO DELL' ANGOLO';'Non presente';'%s';'TASSISTA FINTO';000000000081,97;000000000018,03;2;Consegnata;01/10/2026;Si" % TASSISTA[0],
        "'Fattura tra privati';Nota di credito;'NC9';12/10/2026;12/10/2026;'23232323232';'23232323232';'Officina Finta Srl';'Non presente';'%s';'TASSISTA FINTO';000000000010,00;000000000002,20;3;Consegnata;12/10/2026;" % TASSISTA[0],
        "'Fattura tra privati';Fattura;'00000010/TX';31/10/2026;05/11/2026;'FNTTSS71A01L219X';'%s';'TASSISTA FINTO';'24242424242';'24242424242';'COOPERATIVA FINTA';000000000755,32;000000000000,00;4;Consegnata;05/11/2026;Si" % TASSISTA[0],
    ]
    cartella_csv = os.path.join(cartella, 'csv')
    os.makedirs(cartella_csv)
    for nome in ('gen-mar.csv', 'apr-giu.csv'):  # lo stesso elenco esportato due volte
        with open(os.path.join(cartella_csv, nome), 'w', encoding='utf-8') as f:
            f.write(testa_csv + '\n' + '\n'.join(righe_csv))
    # Un secondo elenco con le righe storte, e lo stesso X1 anche come file .xml.
    storte = [
        "'Fattura tra privati';Fattura;'X1';15/10/2026;15/10/2026;'Non presente';'IT%s';'Stazione Carburanti Finta Srl';'Non presente';'%s';'TASSISTA FINTO';000000000050,00;000000000011,00;5;Consegnata;15/10/2026;" % (ENI[0], TASSISTA[0]),
        "'Fattura tra privati';Fattura;'PUNTO';16/10/2026;16/10/2026;'Non presente';'25252525252';'Rivenditore Finto';'Non presente';'%s';'TASSISTA FINTO';83.84;18.45;6;Consegnata;16/10/2026;" % TASSISTA[0],
        "'Fattura tra privati';Fattura;'COL';17/10/2026;17/10/2026;'Non presente';'26262626262';'ROSSI; FIGLI';'Non presente';'%s';'TASSISTA FINTO';000000000010,00;000000000002,20;7;Consegnata;17/10/2026;" % TASSISTA[0],
        "'Fattura tra privati';Fattura;'B1';18/10/2026;18/10/2026;'Non presente';'27272727272';\"APERTA;'Non presente';'%s';'TASSISTA FINTO';000000000001,00;000000000000,22;8;Consegnata;18/10/2026;" % TASSISTA[0],
        "'Fattura tra privati';Fattura;'B2';19/10/2026;19/10/2026;'Non presente';'27272727272';'Fornitore Finto';'Non presente';'%s';'TASSISTA FINTO';000000000500,00;000000000110,00;9;Consegnata;19/10/2026;" % TASSISTA[0],
        # Stessa riga con un «;» in più in fondo e con l'ultimo campo vuoto senza «;»: vanno bene.
        "'Fattura tra privati';Fattura;'L18';21/10/2026;21/10/2026;'Non presente';'28282828282';'Fornitore Finto Due';'Non presente';'%s';'TASSISTA FINTO';000000000010,00;000000000002,20;11;Consegnata;21/10/2026;;" % TASSISTA[0],
        "'Fattura tra privati';Fattura;'L16';22/10/2026;22/10/2026;'Non presente';'28282828282';'Fornitore Finto Due';'Non presente';'%s';'TASSISTA FINTO';000000000010,00;000000000002,20;12;Consegnata;22/10/2026" % TASSISTA[0],
        "'Fattura tra privati';Fattura semplificata;'S7';20/10/2026;20/10/2026;'Non presente';'14141414143';'Parcheggi Finti Srl';'Non presente';'%s';'TASSISTA FINTO';000000000012,20;000000000002,20;10;Consegnata;20/10/2026;" % TASSISTA[0],
    ]
    with open(os.path.join(cartella_csv, 'storte.csv'), 'w', encoding='utf-8') as f:
        f.write(testa_csv + '\n' + '\n'.join(storte) + '\n')
    with open(os.path.join(cartella_csv, 'x1.xml'), 'wb') as f:
        f.write(ricevuta(ENI, '2026-10-15', 'X1', [('Gasolio', '50.00', '22.00')]))
    # Emessa col bollo due volte: in DatiBollo e come riga di rivalsa.
    with open(os.path.join(cartella_csv, 'e5.xml'), 'wb') as f:
        f.write(fattura(TASSISTA, ('24242424242', 'CLIENTE FINTO'), [corpo('TD01', '2026-10-20', 'E5', [('Servizio taxi', '100.00', '0.00'), ('Rivalsa bollo', '2.00', '0.00')],
                                                                     totale=Decimal('102.00'), natura='N4', bollo='2.00')]))
    with open(os.path.join(cartella_csv, 'spesa.csv'), 'w', encoding='utf-8') as f:
        f.write('data;importo\n01/01/2026;5,00\n')
    foglio7 = os.path.join(cartella, 'f7.xlsx')
    r7 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', cartella_csv, '--piva', TASSISTA[0], '--anno', '2026', '--uscita', foglio7], capture_output=True, text=True)
    ok(r7.returncode == 0 and os.path.exists(foglio7), 'esce senza errori e scrive il foglio', r7.stderr[-600:])
    f7, _ = leggi_xlsx(foglio7) if os.path.exists(foglio7) else ({'Ricevute': [], 'Emesse': [], 'Da controllare': []}, {})
    ric7 = {x[1]: x for x in f7['Ricevute'][1:] if x[0] != 'Totale'}
    em7 = {x[1]: x for x in f7['Emesse'][1:] if x[0] != 'Totale'}
    dc7 = f7['Da controllare'][1:]
    tf1 = ric7.get('TF1') or [None] * 12
    ok(tf1[5] == 'Telefono' and tf1[9] == 12.2, 'importi «000000000010,00» letti, categoria dal nome del fornitore', tf1)
    d7 = ric7.get('D/7') or [None] * 12
    ok(d7[2] == 'Fattura differita' and d7[9] == 100 and "DELL' ANGOLO" in str(d7[3]) and d7[4] == '22222222222', 'TD24 fra parentesi, apostrofo nel nome, «Non presente» vuoto', d7)
    nc9 = ric7.get('NC9') or [None] * 12
    ok(nc9[2] == 'Nota di credito' and nc9[9] == -12.2, 'nota di credito col meno', nc9)
    ok('00000010/TX' in em7, 'la fattura alla cooperativa va fra le emesse', sorted(em7))
    ok(sum(1 for x in f7['Ricevute'][1:] if x[1] == 'TF1') == 1 and 'doppioni saltati: 5' in r7.stdout, 'lo stesso elenco due volte: un documento solo', r7.stdout[:300])
    ok(any(x[0] == 'Ricevuta' and 'bollo virtuale' in str(x[6]) for x in dc7), 'bollo virtuale di una ricevuta: lo si dice', dc7)
    ok(not any(x[0] == 'Emessa' and 'bollo virtuale' in str(x[6]) for x in dc7), 'sulle emesse no: il bollo lo mette il tassista', dc7)
    x1 = [x for x in f7['Ricevute'][1:] if x[1] == 'X1']
    ok(len(x1) == 1 and str(x1[0][11]).endswith('x1.xml') and x1[0][5] == 'Carburante' and x1[0][9] == 61,
       'stessa fattura nel .csv (P.IVA con IT davanti) e nel .xml: una sola, quella del file', x1)
    ok(not any(x[2] == 'X1' for x in dc7), 'e senza il falso avviso di importi diversi', [x for x in dc7 if x[2] == 'X1'])
    pt = ric7.get('PUNTO') or [None] * 12
    ok(pt[9] == 0 and 'illeggibile' in ' '.join(str(x[6]) for x in dc7 if x[2] == 'PUNTO'), 'importo col punto (83.84): non diventa 8384, si segnala', pt)
    co = [x for x in dc7 if x[2] == 'COL']
    ok(co and all(x[5] in (0, None) for x in co) and 'storta' in ' '.join(str(x[6]) for x in co) and 'COL' not in ric7,
       'un «;» nel nome: riga storta, a zero, da guardare', co)
    ok((ric7.get('L18') or [0] * 12)[9] == 12.2 and (ric7.get('L16') or [0] * 12)[9] == 12.2
       and not any(x[2] in ('L18', 'L16') for x in dc7 if 'storta' in str(x[6])),
       'un «;» in più o in meno in fondo alla riga non la rende storta', (ric7.get('L18'), ric7.get('L16')))
    ok('B2' in ric7 and (ric7['B2'][9] == 610), 'un «"» in un nome non si mangia le righe dopo', sorted(ric7))
    s7 = ric7.get('S7') or [None] * 12
    ok(s7[9] == 12.2 and s7[7] == 10 and s7[8] == 2.2, 'semplificata dal .csv: importo IVA compresa', s7)
    e5 = em7.get('E5') or [None] * 12
    ok(e5[8] == 102, 'bollo sia in DatiBollo sia come riga: contato una volta (102, non 104)', e5)
    ok(any('spesa.csv' in str(x[7]) and 'non è l\'elenco' in str(x[6]) for x in dc7), 'un .csv qualunque si scarta e si dice', dc7)

    caso('categorie decise dal tassista per fornitore (--fornitori)')
    scelte_f = os.path.join(cartella, 'fornitori.txt')
    with open(scelte_f, 'w', encoding='utf-8') as f:
        f.write('# commento\nIT21212121212;manutenzione\nfornitore finto due;Lavaggio\nsenza categoria\n27272727272;Inventata\n')
    foglio8 = os.path.join(cartella, 'f8.xlsx')
    r8 = subprocess.run([sys.executable, PROGRAMMA, cartella_csv, '--piva', TASSISTA[0], '--anno', '2026', '--uscita', foglio8, '--fornitori', scelte_f],
                        capture_output=True, text=True)
    f8, _ = leggi_xlsx(foglio8) if os.path.exists(foglio8) else ({'Ricevute': []}, {})
    ric8 = {x[1]: x for x in f8['Ricevute'][1:] if x[0] != 'Totale'}
    ok((ric8.get('TF1') or [None] * 6)[5] == 'Manutenzione', 'per partita IVA (anche con IT davanti) vince la scelta del tassista', ric8.get('TF1'))
    ok((ric8.get('L18') or [None] * 6)[5] == 'Lavaggio', 'per pezzo del nome, maiuscole o no', ric8.get('L18'))
    ok((ric8.get('D/7') or [None] * 6)[5] == 'Altro', 'gli altri fornitori restano come prima', ric8.get('D/7'))
    ok('Categorie decise per fornitore: 2' in r8.stdout and r8.stdout.count('ATTENZIONE, file dei fornitori') == 2,
       'righe senza categoria o con una categoria inventata: si dice, non si usano', r8.stdout[:600])

    caso('una scelta per fornitore non toglie gli avvisi')
    cartella_sc = os.path.join(cartella, 'scelte')
    os.makedirs(cartella_sc)
    ACCESSO = ('29292929292', 'Accesso Rapido Srl')
    for nome, dati in {
        'gen.xml': ricevuta(ESSELUNGA, '2026-08-01', 'GEN1', [('Spesa varia', '50.00', '22.00')]),
        'mix.xml': ricevuta(ENI, '2026-08-02', 'MIX1', [('Gasolio', '60.00', '22.00'), ('Lavaggio esterno', '40.00', '22.00')]),
        'td17.xml': fattura(ESTERO, TASSISTA, [corpo('TD17', '2026-08-03', 'AF2', [('Servizi esteri', '30.00', '22.00')])]),
        'acc.xml': ricevuta(ACCESSO, '2026-08-04', 'ACC1', [('Servizio', '10.00', '22.00')]),
        'lav.xml': ricevuta(ENI, '2026-08-05', 'LAV1', [('Lavaggio completo', '20.00', '22.00')]),
        'gom.xml': ricevuta(('30303030303', 'Gommista Rossi Finto'), '2026-08-06', 'GOM1', [('Servizio', '20.00', '22.00')]),
    }.items():
        with open(os.path.join(cartella_sc, nome), 'wb') as f:
            f.write(dati)
    scelte9 = os.path.join(cartella, 'fornitori9.txt')
    with open(scelte9, 'wb') as f:  # salvato in Latin-1, come fa TextEdit a volte
        f.write(('esselunga;Manutenzione\nstazione carburanti;Ristoro\n%s;Carburante\n%s;Telefono\nesso;Carburante\nip;Carburante\n'
                 'caffè;Ristoro\nGommista Rossi;Manutenzione\n' % (ENI[0], ESTERO[0])).encode('latin-1'))
    foglio9 = os.path.join(cartella, 'f9.xlsx')
    r9 = subprocess.run([sys.executable, PROGRAMMA, cartella_sc, '--piva', TASSISTA[0], '--uscita', foglio9, '--fornitori', scelte9],
                        capture_output=True, text=True)
    ok(r9.returncode == 0 and os.path.exists(foglio9), 'file dei fornitori in Latin-1: non ferma niente', r9.stderr[-400:])
    f9, _ = leggi_xlsx(foglio9) if os.path.exists(foglio9) else ({'Ricevute': [], 'Da controllare': []}, {})
    ric9 = {x[1]: x for x in f9['Ricevute'][1:] if x[0] != 'Totale'}
    dc9 = f9['Da controllare'][1:]
    m9 = lambda num: ' | '.join(str(x[6]) for x in dc9 if x[2] == num)
    ok((ric9.get('GEN1') or [None] * 6)[5] == 'Manutenzione' and 'fornitore generico' in m9('GEN1'), 'fornitore generico deciso: resta l\'avviso', m9('GEN1'))
    ok((ric9.get('MIX1') or [None] * 6)[5] == 'Carburante' and 'anche Lavaggio' in m9('MIX1'),
       'la partita IVA vince sul nome scritto prima, e le righe di un\'altra categoria si dicono', (ric9.get('MIX1'), m9('MIX1')))
    ok('integrazione o autofattura' in m9('AF2'), 'un\'autofattura decisa resta da guardare', m9('AF2'))
    ok((ric9.get('ACC1') or [None] * 6)[5] != 'Carburante', '«esso» non trova «Accesso» (parola intera)', ric9.get('ACC1'))
    ok((ric9.get('LAV1') or [None] * 6)[5] == 'Lavaggio', 'benzinaio deciso Carburante, ma tutte righe di lavaggio: Lavaggio', ric9.get('LAV1'))
    ok((ric9.get('GOM1') or [None] * 6)[5] == 'Manutenzione' and 'Gommista' not in r9.stdout.split('Fatture ricevute')[0],
       'un nome di due parole («Gommista Rossi») non si scambia per una partita IVA estera', (ric9.get('GOM1'), r9.stdout[:400]))
    ok('«ip» è troppo corto' in r9.stdout, 'una chiave di due lettere si rifiuta e si dice', r9.stdout[:500])

    caso('più anni senza --anno: lo si dice')
    r6 = subprocess.run([sys.executable, PROGRAMMA, '--fornitori', '', ingresso, '--piva', TASSISTA[0], '--uscita', os.path.join(cartella, 'f6.xlsx')], capture_output=True, text=True)
    ok('più anni (2025, 2026)' in r6.stdout, 'avviso nel riassunto', r6.stdout[:400])
    ok('ATTENZIONE' in r6.stdout and 'cartella che git ignora' in r6.stdout, 'e avvisa che il foglio è fuori da messaggi/', r6.stdout[:400])
finally:
    shutil.rmtree(cartella, ignore_errors=True)

print('\nfatture elettroniche: %d ok, %d da guardare%s' % (passati, guai, ' ***' if guai else ''))
sys.exit(0)
