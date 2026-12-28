# «Tassametro»: la corsa da Comandi Rapidi di Apple

Con una frase sola (**incasso**, **pagamento** e, se serve, **tratta**) si registra la corsa in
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

Una domanda sola: si dice tutto in una frase, in quest'ordine: **incasso, subito dopo il
pagamento** e, se serve, la tratta.

Nell'app **Comandi Rapidi** tocca **+** e chiama il comando **Tassametro** («Nuova corsa» Siri non
la capisce). Le azioni si
trovano scrivendo il nome nella ricerca; secondo la versione di iOS il nome può cambiare di poco.

1. **Detta testo**: nei dettagli lingua **Italiano**, smetti di ascoltare **dopo una pausa**. Accende
   il microfono ogni volta. Con **Richiedi input** (tipo **Testo**) si può anche scrivere, ma con
   Siri la seconda domanda non ascolta più la voce.
2. **Run Script** (di Scriptable): script `NuovaCorsa`. Apri i dettagli con la freccetta: in
   **Input Type** scegli **Text** e nella riga che compare metti la variabile **Testo dettato**
   del passo 1 (**Input fornito**, se hai usato Richiedi input). **Apri quando viene eseguita** va spento, se no a ogni
   corsa si apre Scriptable. Nelle versioni vecchie di Scriptable
   le voci si chiamano **Parameter** e **Run In App**.
3. **Mostra risultato**: il risultato di Run Script (**Script Result**). Con Siri lo legge a voce.

Così funziona già: se risponde «Ripeti», si richiama il comando. Per farsi rifare la domanda
da solo, al posto del passo 3:

3. **Se**: **Script Result** · **inizia con** · `Ripeti`.
4. Dentro il «Se»: **Leggi ad alta voce** con lo Script Result (non «Mostra risultato», che può
   aspettare un tocco), poi **Esegui comando rapido** ›
   **Tassametro** (sé stesso): rifà la domanda finché la frase è giusta.
5. Sotto **Altrimenti**: **Mostra risultato** con lo Script Result.

Non aggiungere qui «Refresh All Widgets»: per aggiornare i widget apre Scriptable.

### Cosa si può dire

| Frase | Cosa salva |
| --- | --- |
| «ventitré e cinquanta POS» | 23,50 € · POS · Corsa #5 |
| «venti euro contanti» | 20,00 € · Contanti · Corsa #5 |
| «otto e mezzo Satispay aeroporto» | 8,50 € · Satispay · Aeroporto |
| «quindici POS nessuna tratta» | 15,00 € · POS · Corsa #5 |
| «annulla» | niente |

Senza tratta la corsa prende il numero in sequenza. I pagamenti: contanti, POS (anche «carta» e
«bancomat»), Satispay, WeTaxi (basta «taxi»), buoni, importi, conto. Se manca il pagamento, se i
pagamenti o gli importi detti sono due, o se ti correggi a metà («20, anzi 25»), non salva niente
e risponde **«Ripeti: ho sentito «…»»**, con le parole scritte da Siri: ridì la frase intera.
Se manca solo il pagamento (Siri smette di ascoltare alla prima pausa) la cifra se la ricorda per due
minuti: basta rispondere «POS».
La virgola si dice «euro e»: «quattordici **euro e** cinquanta POS» (sotto i cento basta la «e»). «Quattordici cinquanta» può essere
due importi, e non lo sceglie lui. Nella tratta un numero si
dice con la strada («via Roma 15», «via 20 Settembre»). Siri però può sentire un numero per un altro:
ascolta sempre l'importo che rilegge.

Il comando di prima, con tre domande e il testo su tre righe, continua a funzionare.

La prima volta iOS chiede il permesso di usare Scriptable: **Consenti sempre**.

**Dove metterlo:** schermata Home (Condividi › Aggiungi alla schermata Home), tasto Azione,
tocco sul retro (Impostazioni › Accessibilità › Tocco › Tocco posteriore), oppure «Ehi Siri,
Tassametro».

## 3. La prova

Di' «un euro contanti prova», guarda che compaia in TaxiManager con la
data giusta e poi **cancellala dall'app**.

## Cosa risponde

| Risposta | Cosa vuol dire |
| --- | --- |
| **Salvata: 23,50 € · POS · Corsa #5** | È sul Cloud. TaxiManager la mostra appena si collega. |
| **In attesa: …** | Niente campo, Cloud fermo, o giornata incerta a letture finite. La corsa è sul telefono e parte la prossima volta che usi il comando, con la sua data e la sua ora. **Non riscriverla.** Se dice «Potrebbe essere già arrivata» e vuoi annullarla, toglila sia da TaxiManager sia dallo script NuovaCorsa, se no torna. |
| **… Sei a 5 corse: 87,50 €, media 21,90 € all'ora** | Ogni cinque corse della giornata dice il punto, con gli stessi conti dell'app: in turno sulle ore fatte finora. Senza turno, o nel primo quarto d'ora, solo il totale. Con gli importi nascosti nel widget dice solo quante corse. |
| **Salvata: … turni non controllati** | Le letture gratuite del giorno sono finite: la corsa è sul Cloud lo stesso, sulla giornata scritta nella risposta. Senza tratta si chiama «Corsa», senza numero. |
| **Ripeti: … il turno è cominciato oggi o ieri?** | Prima delle 10, a letture finite, non può saperlo: rispondi «oggi» o «ieri». «Annulla» toglie la corsa; se non rispondi resta in attesa. |
| **Ripeti: …** | Non ha capito, o la cifra è sopra i 300 €. Non ha salvato niente: ridì la frase intera, o solo il pagamento se chiede quello. |
| **NON salvata: …** | Non c'è da nessuna parte. La frase dice perché. |

Se il comando si ferma con un errore di iOS e non vedi nessuna di queste risposte, prima di
riscrivere la corsa guarda in TaxiManager e nello script NuovaCorsa.

## Da sapere

- **Aggiunge soltanto.** Per correggere o cancellare si usa TaxiManager.
- Sopra i **300 €** la prima volta non salva: se la cifra è giusta ridì la stessa frase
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
