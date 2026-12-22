# «Nuova corsa» da Comandi Rapidi di Apple

Un comando rapido chiede **incasso**, **pagamento** e **tratta** e registra la corsa in
TaxiManager senza aprirlo. Il lavoro lo fa il programma `NuovaCorsa.js` dentro l'app gratuita
**Scriptable**, la stessa del widget: Comandi Rapidi da solo non può scrivere in TaxiManager.

Serve il widget già collegato (vedi [LEGGIMI.md](LEGGIMI.md), punti 1-5): il codice di
accesso è lo stesso e non si incolla di nuovo.

## 1. Il programma in Scriptable

1. Copia tutto il testo di `NuovaCorsa.js`. Quando è pubblicato si trova qui:
   `https://peps71.github.io/-TaxiManager/widget-iphone/NuovaCorsa.js`
   (tieni premuto sul testo › Seleziona tutto › Copia).
2. In Scriptable tocca **+**, incolla, rinomina lo script in **NuovaCorsa**, tocca **Fine**.
   Scorri fino in fondo: deve esserci **«FINE DEL PROGRAMMA»**. Se manca, o se avviandolo compare
   «SyntaxError: Unexpected end of script», la copia si è fermata prima della fine: rifalla.
3. Tocca lo script una volta: deve dire **«Collegato. Nessuna corsa in attesa.»** Se dice «Da
   collegare», apri prima lo script TaxiManager e incolla lì il codice.

## 2. Il comando rapido

Nell'app **Comandi Rapidi** tocca **+** e chiama il comando **Nuova corsa**. Le azioni si
trovano scrivendo il nome nella ricerca; secondo la versione di iOS il nome può cambiare di poco.

1. **Richiedi input**: tipo **Numero**, domanda `Incasso?`. Tocca il risultato dell'azione e
   rinominalo **Incasso**.
2. **Elenco**: sette voci, scritte così: `Contanti`, `POS`, `Satispay`, `WeTaxi`, `Buoni`,
   `Importi`, `Conto`. Metti in cima quelle che usi di più.
3. **Scegli dall'elenco**: domanda `Pagamento?`. Rinomina il risultato **Pagamento**.
4. **Richiedi input**: tipo **Testo**, domanda `Tratta? (anche vuota)`. Rinomina il risultato
   **Tratta**.
5. **Testo**: tre righe, una variabile per riga, in quest'ordine e senza altro:

   ```
   Incasso
   Pagamento
   Tratta
   ```

   Sono le variabili dei passi 1, 3 e 4 (si scelgono sopra la tastiera), non le parole scritte.
6. **Run Script** (di Scriptable): scegli lo script `NuovaCorsa` e apri i dettagli con la
   freccetta. In **Input Type** scegli **Text** e nella riga che compare metti la variabile
   **Testo** del passo 5 (icona gialla). **Apri quando viene eseguita** va spento. Nelle versioni
   vecchie di Scriptable la voce si chiama **Parameter**, e l'altra **Run In App**.
7. **Mostra risultato** (o **Mostra contenuto**): il risultato di Run Script (**Script Result**).

Nel passo 5 il pagamento è **Elemento selezionato** (icona azzurra), non **Elenco** (arancione):
con l'elenco intero ogni corsa finirebbe in Contanti.

La prima volta iOS chiede il permesso di usare Scriptable: **Consenti sempre**.

Se la tratta non ti serve mai, salta il passo 4 e lascia due righe nel testo: la corsa si
chiama «Corsa #5», come nell'app.

**Dove metterlo:** schermata Home (Condividi › Aggiungi alla schermata Home), tasto Azione,
tocco sul retro (Impostazioni › Accessibilità › Tocco › Tocco posteriore), oppure «Ehi Siri,
Nuova corsa».

## 3. La prova

Registra una corsa da **1,00 €** con tratta `prova`, guarda che compaia in TaxiManager con la
data giusta e poi **cancellala dall'app**.

## Cosa risponde

| Risposta | Cosa vuol dire |
| --- | --- |
| **Salvata: 23,50 € · POS · Corsa #5** | È sul Cloud. TaxiManager la mostra appena si collega. |
| **In attesa: …** | Niente campo o Cloud fermo. La corsa è sul telefono e parte la prossima volta che usi il comando, con la sua data e la sua ora. **Non riscriverla.** Se dice «Potrebbe essere già arrivata» e vuoi annullarla, toglila sia da TaxiManager sia dallo script NuovaCorsa, se no torna. |
| **NON salvata: …** | Non c'è da nessuna parte. La frase dice perché. |

Se il comando si ferma con un errore di iOS e non vedi nessuna di queste risposte, prima di
riscrivere la corsa guarda in TaxiManager e nello script NuovaCorsa.

## Da sapere

- **Aggiunge soltanto.** Per correggere o cancellare si usa TaxiManager.
- Sopra i **300 €** la prima volta non salva: se la cifra è giusta rifai il comando uguale
  entro 5 minuti.
- Dopo mezzanotte, a turno ancora in corso, la corsa va sulla giornata di lavoro, come nell'app.
  Il turno però deve essere già arrivato sul Cloud: se no va su oggi, e la risposta lo dice
  («giornata del 23/12 · fuori turno»).
- Una corsa rimasta in attesa va sulla giornata secondo il turno com'è **quando parte**: se nel
  frattempo ne hai corretto le ore, controlla il giorno scritto nella risposta.
- **Fuori turno** salva lo stesso e lo scrive nella risposta (l'app invece chiede di sbloccare
  il registro). In un giorno segnato come festivo, recupero, malattia o sciopero non salva.
- Le corse in attesa si vedono toccando lo script **NuovaCorsa** in Scriptable; da lì si
  inviano subito o si cancellano. Finché ce ne sono, **non cancellare Scriptable**.
- Il widget può metterci una decina di minuti o più a contare la corsa nuova.
- Costa poco al Cloud: di solito 3 o 4 letture e una scrittura per corsa.
