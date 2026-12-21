# Smistare le fatture elettroniche

`smista.py` legge le fatture elettroniche del tassista e scrive un foglio `.xlsx` che
**Numbers** apre (poi *File → Salva* lo tiene come documento Numbers). Lo usa l'agente
`segretario-messaggi`, ma si può lanciare anche a mano dal Mac: serve solo Python 3, già
presente su macOS con gli strumenti per sviluppatori.

```sh
python3 strumenti/fatture-elettroniche/smista.py CARTELLA_O_FILE... \
    [--piva 01234567890] [--anno 2026] [--uscita messaggi/fatture_2026.xlsx]
```

## Da dove prendere le fatture

Dal sito dell'Agenzia delle Entrate, area **Fatture e Corrispettivi**, consultazione delle
fatture elettroniche **emesse** e **ricevute**, scegliendo il periodo; dove c'è lo
scaricamento di più fatture insieme si ottiene uno `.zip`. Oppure dal commercialista, o
dagli allegati delle mail dei fornitori. Le credenziali SPID/CIE servono solo a te: non si
danno a nessuno, nemmeno a Claude.

## Cosa legge

- `.xml` FatturaPA 1.2 ordinarie (anche con più fatture nello stesso file) e
  **semplificate** (gli scontrini-fattura fino a 400 €, TD07/TD08/TD09);
- `.xml.p7m` firmati, interi, a pezzi, in base64 o firmati due volte (aperti senza openssl).
  La firma **non** si verifica: la copia che fa fede è quella del cassetto fiscale, un file
  arrivato per mail è una copia di cortesia;
- `.zip`, anche uno dentro l'altro (fino a 4 livelli, 10.000 file, 500 MB in tutto; una
  fattura al massimo 10 MB);
- le **categorie che hai già deciso** per un fornitore, in `messaggi/fornitori.txt` (o col
  file dato con `--fornitori`): una riga per fornitore, «partita IVA, codice fiscale o pezzo del
  nome;Categoria», per esempio `01234567890;Carburante`. Vincono sulle parole del programma
  (prima la partita IVA, poi il nome, cercato come parola intera); gli avvisi restano
  (fornitore generico, righe di altre categorie, autofatture). `--fornitori ''` non legge niente. Il file resta in
  `messaggi/` perché dice da chi ti servi;
- l'**elenco `.csv`** che il portale «Fatture e Corrispettivi» esporta (Consultazione →
  Fatture emesse / ricevute → Esporta). Va bene per un primo conto, ma è più povero dei file:
  non ha le righe delle fatture, quindi la **categoria si indovina solo dal nome del
  fornitore** (i distributori col nome del gestore finiscono in «Altro») e non dice se il bollo
  virtuale è compreso. Attenzione al **filtro delle date**: il portale lo ricorda, ed è facile
  esportare quattro volte lo stesso trimestre (il programma conta i doppioni saltati);
- salta da solo metadati del cassetto, ricevute del Sistema di Interscambio, PDF di cortesia
  e i file di servizio del Mac (`__MACOSX`, `._…`);
- se la stessa fattura c'è due volte uguale (zip e file sciolto) la conta una volta; se le due
  copie hanno importi diversi le mette **tutte e due** fra quelle da controllare (può essere
  una fattura falsa arrivata per mail);
- un file storto (numeri assurdi, XML con DTD, zip rovinato) finisce fra i «non letti» e non
  ferma gli altri.

## Cosa scrive

| Foglio | Dentro |
| --- | --- |
| Ricevute | le spese: data, numero, fornitore, **categoria**, descrizione, imponibile, IVA, totale |
| Emesse | le fatture fatte ai clienti |
| Riepilogo | spese per categoria mese per mese, totali per categoria, emesse per mese |
| Da controllare | categoria non riconosciuta, fornitori generici (supermercati, Amazon…), ristoranti, rate della vettura, multe, righe di più categorie, totali che non tornano, file che non si aprono |

Le **categorie** sono quelle delle spese di TaxiManager (Carburante, Ristoro, Lavaggio,
Manutenzione, Assicurazione, Radio taxi, Bollo / Tasse auto, Parcheggio / Pedaggio, Multa,
Commercialista) più Telefono, Vettura (rate/acquisto) e Altro. Il programma le **propone**
leggendo descrizioni e fornitore; cosa si scarica e quanto lo decide il commercialista.

Il **totale** si calcola sempre (imponibile + IVA + bollo): quello scritto nella fattura
serve solo da controllo, perché a volte è il netto da pagare dopo la ritenuta d'acconto. Le
note di credito vanno col segno meno. Le fatture in valuta estera, le integrazioni e le
autofatture (TD16–TD23, TD28) e quelle senza data finiscono fra quelle da controllare.
Date e importi sono numeri veri: in Numbers si sommano e si filtrano; la riga Totale resta
fuori dal filtro.

Opzioni: `--piva` (se non si riesce a indovinarla), `--cf` (ricevute intestate al solo codice
fiscale), `--anno` (consigliato: senza, se ci sono più anni il riepilogo lo avvisa).
Senza `--uscita` il foglio va in `messaggi/fatture.xlsx` del repository.

## Dati

Il foglio contiene dati fiscali e nomi di clienti: tienilo in `messaggi/` (che git ignora,
come tutti i `.xlsx` e `.p7m`) o direttamente sul tuo Mac/iCloud. Se gli dici di scriverlo
altrove, il programma avvisa. Non manda niente in rete, rifiuta gli XML con DTD o entità, e i
testi che sembrano formule restano testo.

Prova: `python3 prove/testSmistaFatture.py`.
