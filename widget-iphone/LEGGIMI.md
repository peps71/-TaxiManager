# Il widget di TaxiManager per iPhone

Corse e incasso di **oggi** e della **settimana** sulla schermata Home dell'iPhone (e sulla
schermata di blocco), con l'app gratuita **Scriptable**. Il widget **legge soltanto**: non
scrive, non cambia e non cancella niente.

## Come si installa (una volta sola)

1. Dall'App Store installa **Scriptable** (gratuita).
2. Su iPhone apri questa pagina e copia tutto il programma:
   `https://peps71.github.io/-TaxiManager/widget-iphone/TaxiManager.js`
   (tieni premuto sul testo › Seleziona tutto › Copia).
3. Apri Scriptable, tocca **+** in alto a destra, incolla, e in alto rinomina lo script in
   **TaxiManager**. Tocca **Fine**.
4. Apri **TaxiManager** (l'app sulla schermata Home) › **Gestione** › **Backup e
   impostazioni** › **Copia il codice per il widget iPhone**. Serve l'accesso al Cloud.
   Se il blocco «Widget per la schermata Home» non c'è, l'app è ancora la versione di prima:
   chiudila del tutto e riaprila (con il campo), così prende la versione nuova.
5. Torna in Scriptable e tocca lo script **TaxiManager** › **Incolla il codice**. Compare
   l'anteprima del widget con i tuoi numeri.
6. Sulla schermata Home tieni premuto su uno spazio vuoto › **Modifica** › **Aggiungi widget**
   › **Scriptable** › scegli la misura media › **Aggiungi widget**. Poi tienilo premuto ›
   **Modifica widget** › **Script: TaxiManager**.

## Aggiornare il programma

Quando esce una versione nuova del widget, il programma in Scriptable va sostituito:
riapri l'indirizzo del punto 2 e copia tutto; in Scriptable tocca **⋯** sulla scheda dello
script **TaxiManager** (si apre il testo), tieni premuto › **Seleziona tutto**, incolla al
posto del vecchio e tocca **Fine**.
Il codice incollato resta: non serve rifarlo.

## Nascondere gli importi

- Per tutti i widget: in Scriptable tocca lo script › **Nascondi gli importi**.
- Per un widget solo: tienilo premuto › **Modifica widget** › **Parameter**: scrivi
  `nascondi` (oppure `mostra`).

Le corse restano visibili; al posto dell'incasso compare `€ ****`.

## Da sapere

- Il **codice è una chiave del tuo account, non solo per leggere**: chi lo ha può leggere,
  cambiare e cancellare i tuoi dati sul Cloud come se fosse entrato con il tuo account, e i
  cambiamenti arriverebbero anche su iPhone e Mac. Il programma del widget legge soltanto, ma
  il codice in sé no. Quindi:
  - incollalo **subito** in Scriptable e **non mandarlo a nessuno** (niente chat, mail, note);
  - se sul Mac usi un programma che tiene la cronologia degli appunti (Raycast, Alfred, Paste,
    Maccy…), cancella la voce che comincia con `TMW1.`: con Handoff gli appunti dell'iPhone
    arrivano anche lì;
  - dopo averlo incollato Scriptable svuota gli appunti; il codice resta nel portachiavi di
    Scriptable sul telefono.
- **«Scollega»** in Scriptable e **«Esci dal Cloud»** nell'app cancellano o chiudono
  l'accesso *su quel dispositivo*, ma **non revocano** il codice: vedi sotto.
- Sulla **schermata di blocco** gli importi sono nascosti di serie (si leggono senza
  sbloccare). Per vederli: parametro `mostra`.
- L'aggiornamento lo decide iOS. Il widget chiede di essere ridisegnato ogni **15 minuti
  a turno in corso** (se il turno è segnato nell'app) e **ogni ora fuori turno**; iOS
  spesso aspetta un po' di più. In basso c'è l'ora dell'ultima lettura; senza campo restano
  i numeri di prima con «senza rete».
- **Il widget legge poco** (dalla versione 198). Il piano gratuito di Firebase dà
  50.000 letture al giorno per tutto il progetto (app su tutti i dispositivi e widget
  insieme) e ogni corsa letta è una lettura. Per questo il widget si ricorda i giorni passati
  della settimana già sommati e a ogni giro legge solo le corse della giornata. Una
  correzione a un giorno passato si vede entro 6 ore (entro un'ora nelle prime 3 ore della
  giornata, quando arrivano le ultime corse di ieri), oppure subito aprendo lo script in
  Scriptable › **Vedi il widget**.
- **Per aggiornarlo subito** tocca **↻ Aggiorna** sul widget (misura media): si apre Scriptable,
  rilegge e mostra i numeri. Il widget sulla schermata Home li prende al ridisegno successivo,
  che decide iOS. Più comodo un comando rapido «Aggiorna» con tre azioni: **Run Script** di
  Scriptable (script `TaxiManager`, **Apri quando viene eseguita** spento), **Mostra risultato** con
  lo Script Result, e **Refresh All Widgets** di Scriptable. Con gli importi nascosti dice solo
  le corse.
- Se il Cloud risponde «limite», il widget tiene i numeri di prima e scrive **«Cloud occupato,
  riprovo alle …»**: riprova dopo un quarto d'ora, poi mezz'ora, poi ogni ora. Se le letture del
  giorno sono finite davvero, torna da solo alle 9.
- Il widget vede le corse **già arrivate sul Cloud**.
- Toccando il widget si apre TaxiManager in **Safari** (iOS non lascia aprire direttamente
  l'app della schermata Home).
- Di notte, con il turno cominciato ieri ancora in corso, il widget mostra la giornata di
  lavoro (per esempio «Giornata 22/12») come fa l'app.
- Se il widget dice «Chiave del progetto limitata», sono state messe restrizioni alla chiave
  del progetto in Google Cloud: rifare il codice non serve.

## Se perdi il telefono o il codice finisce in giro

1. **Subito**, dalla console Firebase (progetto `taximanager-5ac5b`): **Authentication** ›
   **Users** › la riga del tuo account › menu ⋮ › **Disattiva account**. Il codice smette di
   funzionare entro un'ora. **Non si cancella niente**: i dati restano tutti. Finché l'account
   è disattivato però non funziona nemmeno l'accesso dell'app.
2. Poi chiedi di preparare la **revoca definitiva**: una riga nelle regole di Firestore che
   rifiuta tutti gli accessi fatti prima di un certo momento. Dopo si rientra con Google su
   ogni dispositivo, si riattiva l'account e si rifà il codice del widget. Le regole si cambiano
   solo con la tua autorizzazione.
3. **Non usare «Elimina utente»**: rientrando avresti un account nuovo, e i tuoi dati
   resterebbero sotto quello vecchio.

Dopo aver ripristinato l'iPhone da un backup su un altro telefono, rifai il codice e, se il
vecchio telefono non è più tuo, segui i passi qui sopra.
