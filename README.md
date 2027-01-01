# TaxiManager

Applicazione web (PWA) per la gestione quotidiana del lavoro di taxi: corse e incassi,
spese, turni, calendario, parco auto, scadenze, rendimento e stima delle tasse. Funziona da browser,
si installa sulla schermata Home di iPhone e Mac e sincronizza i dati fra i dispositivi
tramite Firebase/Firestore.

## File

| File | A cosa serve |
| --- | --- |
| `index.html` | L'app completa: interfaccia, calcoli e sincronizzazione Cloud |
| `sw.js` | Service worker: tiene l'app disponibile anche senza campo |
| `firestore.rules` | Regole di sicurezza del database: da incollare nella console Firebase |
| `tailwind.config.js`, `tailwind.in.css` | Servono a rifare il foglio di stile incorporato in `index.html` |
| `manifest.json` | Dati di installazione (nome, icone, colori) |
| `icon-*.png`, `favicon*`, `apple-touch-icon-180.png` | Icone dell'app |
| `icona-sorgente.jpg` | L'immagine da cui nascono tutte le icone |
| `strumenti/icone.mjs` | Ritaglia `icona-sorgente.jpg` e rigenera le icone |
| `widget-iphone/` | Il widget per iPhone con l'app Scriptable: il programma e come si installa (v197) |
| `widget-iphone/NuovaCorsa.js` | Registra una corsa da un comando rapido di Apple, con Scriptable (vedi `widget-iphone/COMANDO-RAPIDO.md`) |
| `prove/` | Le prove automatiche: `sh prove/tutte.sh` le lancia tutte (vedi `prove/LEGGIMI.md`) |
| `TaxiManager_2026_iPhone.html` | Prima versione, tenuta come riferimento |

## Accesso e sicurezza dei dati

Fino alla versione 43 l'app entrava nel Cloud con un accesso anonimo e scriveva tutto in
una cartella `public`: chiunque conoscesse l'indirizzo del progetto Firebase poteva leggere
e scrivere i movimenti. Adesso non più.

- Si entra con **Google**, da `Gestione → Backup e impostazioni`. Una volta per dispositivo: l'accesso resta
  memorizzato.
- I dati stanno in `artifacts/{app}/users/{tuo-identificativo}/…`, una cartella per
  account.
- Le regole in [`firestore.rules`](firestore.rules) lasciano entrare in quella cartella
  **solo** chi ha quell'identificativo. La vecchia cartella `public` è chiusa
  esplicitamente, e tutto il resto del database pure.
- **Senza accesso l'app funziona per intero**, solo su quel dispositivo: niente va sul
  Cloud. Uscendo dal Cloud non si cancella niente.
- Al primo accesso, quello che è già registrato sul dispositivo viene caricato nella
  cartella dell'account: è così che i dati arrivano sul secondo dispositivo.
- Se il telefono si ricorda di **un altro account** e ha dati o modifiche in attesa,
  prima di collegarsi l'app chiede (dalla versione 176). Un telefono che non si ricorda
  nessun account entra senza domanda, come prima: vince quello che c'è sul Cloud.

### Cosa va fatto una volta sola nella console Firebase

Si fa dal Mac, con calma, quando non si sta lavorando. Ogni passo si può annullare.
**Prima** l'app deve essere alla versione 176 o successiva, su tutti e due i dispositivi
(si vede in `Gestione → Backup e impostazioni`): da quella versione una modifica che il Cloud rifiuta resta sul
telefono in attesa, invece di sparire.

0. **Prima di tutto, un backup.** Nell'app: `Gestione → Backup e impostazioni` → scarica il backup `.json` (e,
   se ci sono foto nelle note, anche il file delle foto). Tienili sul Mac.
1. **Fai l'accesso con Google dall'app** almeno una volta, sul telefono o sul Mac, se non
   l'hai mai fatto.
2. **Attiva l'accesso con Google**, se non lo è già:
   [console.firebase.google.com](https://console.firebase.google.com) → progetto
   `taximanager-5ac5b` → **Authentication → Sign-in method → Google → Enable**, scegli
   l'email di supporto, salva.
3. **Spegni l'accesso anonimo**: nella stessa pagina, se **Anonymous** risulta «Enabled»,
   aprilo e disattivalo. L'app non lo usa più dalla versione 44.
4. **Controlla gli indirizzi ammessi**: **Authentication → Settings → Authorized domains**.
   Deve esserci `peps71.github.io`; se manca, aggiungilo.
5. **Trova il tuo codice personale**: **Authentication → Users** → la riga con la tua email
   → colonna **«User UID»**. È un codice di 28 lettere e numeri: passaci sopra e copialo con
   l'icona che compare.
6. **Prepara le regole**: apri il file [`firestore.rules`](firestore.rules) del repository,
   copia tutto e incollalo in Note. Cerca `INCOLLA-QUI-IL-TUO-USER-UID` e sostituiscilo con
   il tuo codice, **lasciando gli apici** intorno e senza spazi.
7. **Prova prima di pubblicare** (facoltativo ma consigliato): **Firestore Database →
   Rules**, incolla il testo e apri **Rules Playground**. Con «Authenticated», provider
   `google.com` e il tuo codice come Firebase UID, un `get` su
   `/artifacts/taximanager-2026/users/<il tuo codice>/taxi_records/prova` deve dire
   *allowed*; con un codice diverso, *denied*.
8. **Pubblica le regole**: nella stessa scheda premi **Publish**.
9. **Prova subito**: sul telefono scrivi una nota di prova. Entro qualche secondo deve
   comparire anche sul Mac. Poi cancellala. Se invece in `Gestione → Backup e impostazioni` le modifiche
   restano «in attesa di invio», il codice del punto 6 è sbagliato: rifai i punti 5-8.
   Le modifiche in attesa partono da sole appena le regole sono giuste: dopo un rifiuto
   l'app riprova sempre più di rado (fino a ogni 15 minuti), quindi per non aspettare
   chiudi e riapri l'app, che all'accesso riprova subito.

**Come tornare indietro** dal punto 8: si rifà il punto 8 incollando la versione precedente
del file `firestore.rules` (è nella storia del repository). Nessun dato viene cancellato
dalle regole: al massimo il Cloud smette di rispondere e l'app lavora in locale.

Il codice personale **non** va scritto nel repository: resta solo nella console.

I vecchi dati nella cartella `public` restano lì, non più leggibili dall'app: si possono
cancellare a mano dalla console quando il nuovo accesso funziona su tutti i dispositivi.

**Facoltativo, più avanti:** restringere la chiave dell'app. console.cloud.google.com →
progetto `taximanager-5ac5b` → **API e servizi → Credenziali** → la chiave «Browser key
(auto created by Firebase)» → Modifica:
- *Restrizioni dell'applicazione* → Siti web: `https://peps71.github.io/*` e
  `https://taximanager-5ac5b.firebaseapp.com/*`. **Il secondo è indispensabile**: senza,
  l'accesso con Google smette di funzionare.
- *Restrizioni API* → Limita chiave: Identity Toolkit API, Token Service API, Cloud
  Firestore API.

Si torna indietro scegliendo «Nessuna» per tutte e due. La restrizione serve contro l'uso
della chiave da siti altrui; la protezione vera restano le regole. **App Check** per ora no:
su un'app installata sull'iPhone rischia di rifiutare l'accesso al titolare stesso.

### Un indirizzo solo: `peps71.github.io`

L'app è vissuta per un periodo a **due indirizzi**: `peps71.github.io` (GitHub Pages) e
`taximanager-5ac5b.web.app` (Firebase Hosting). Si è deciso di tenere **solo il primo**.

Il motivo non è il disordine, è che **da questo repository non parte niente verso
`web.app`**: non c'è `firebase.json` né `.firebaserc`. Tutto quello che si pubblica va su
GitHub Pages, quindi la copia su `web.app` resta ferma alla versione caricata a mano
l'ultima volta.

E questa è la parte che conta: il percorso dei dati sul Cloud è
`artifacts/taximanager-2026/users/<id>/…`, e `taximanager-2026` è **scritto fisso nel
codice** — non contiene l'indirizzo. Due indirizzi con lo stesso account Google non sono due
archivi: sono **due finestre sullo stesso archivio**. Una versione vecchia che scrive nella
stessa cartella di una nuova non conosce i campi arrivati dopo (il logo, i versamenti in
contanti, le note, le ore corrette dei turni) e può ignorarli o sovrascriverli.

Quello che resta separato fra i due indirizzi è solo ciò che sta sul dispositivo: memoria
locale, magazzino delle foto, copia salvata per l'uso senza campo. Sono tre cose che il
browser tiene separate per indirizzo, non per scelta dell'app.

**Da NON fare: cancellare o disattivare Firebase Hosting.** L'accesso con Google passa per
`taximanager-5ac5b.firebaseapp.com` — è il valore di `authDomain` nella configurazione, ed è
lì che vive la paginetta che gestisce il ritorno da Google. Togliere di mezzo quel pezzo
rischia di rompere l'accesso **anche su GitHub Pages**. «Togliere web.app» vuol dire smettere
di aprire quell'indirizzo: nessuna impostazione da cambiare nella console.

Prima di abbandonarlo, però, va controllata una cosa sola: se su `web.app` si è registrato
qualcosa **senza aver fatto l'accesso**, quei dati sono rimasti solo lì e non sono mai saliti
sul Cloud. In quel caso si scarica un backup da quell'indirizzo e lo si ricarica sull'altro.

## Come funziona il salvataggio

1. Ogni dato viene scritto subito nella memoria del telefono (`localStorage`): l'app
   funziona per intero anche senza rete.
2. Se il Cloud è raggiungibile lo stesso dato viene inviato a Firestore e compare
   sugli altri dispositivi in tempo reale.
3. Se il Cloud non risponde il dato resta comunque salvato in locale e l'app lo dice
   con un avviso, invece di far credere che il salvataggio sia fallito.
4. Dalla versione 176 ogni modifica non ancora confermata dal Cloud si segna in un
   registro sul telefono (`taxi_in_sospeso`): se l'app si chiude senza campo, alla
   riapertura la modifica è ancora lì e riparte da sola. In `Gestione → Backup e impostazioni` una riga dice
   quante modifiche aspettano.

Da `Gestione → Backup e impostazioni` si scarica un backup completo in JSON (movimenti, turni, scadenze e
impostazioni fiscali) e un CSV dell'anno da passare al commercialista.

## Versione 210 — a Numbers va solo quello che è già successo

Capodanno 2027, ore 00:43: finito il turno di San Silvestro, il titolare tocca «Manda a Numbers» per
mandare il 31 dicembre. Nei fogli arrivano invece 14 turni e una spesa del 2027, fra cui un festivo di
febbraio e una revisione di novembre. Senza una scelta a mano l'anno del foglio cambia da sé a mezzanotte:
il 31 dicembre era rimasto fuori, e del 2027 c'erano solo cose segnate in anticipo.

**Si manda fino a oggi.** Corse, spese e turni con una data che deve ancora venire non partono: partono
quando arriva il loro giorno. Una riga già nel foglio l'app non la può più correggere, e quello che deve
ancora succedere può cambiare. Una data impossibile (`2027-13-45`) parte subito come prima: tenerla ferma
sarebbe un buco che non si vede.

**L'anno vecchio rimasto a metà si dice.** Sotto il tasto, in *Giornate* e in *Gestione*, si legge cosa
resta da mandare dell'anno prima, col collegamento per cambiare anno. Solo se di quell'anno qualcosa è già
partito: chi quel foglio l'ha riempito a mano non si trova l'avviso ogni sera.

Con l'accesso al Cloud, sotto il tasto non c'è più scritto «Mandale sempre da questo telefono»: dalla
v209 non è più vero.

**Il tasto già a video a mezzanotte.** Disegnato alle 23:50 e toccato alle 00:43 non risponde più «niente di
nuovo»: dice cosa c'è da mandare dell'anno vecchio e la schermata si rifà.

Il formato delle righe, gli elenchi di quelle già mandate, il Cloud e il backup non cambiano.

**Le righe future già finite nei fogli.** Se la domanda è ancora aperta: si tolgono dal foglio e si risponde
«Non ancora», e ripartiranno il loro giorno. Se si è già risposto «Sì» **non basta toglierle**: l'app le crede
mandate e non le riproporrebbe più. O si lasciano nel foglio, o si tolgono e si tocca subito «Rimetti da
mandare le ultime», prima di ogni altro invio.

### Prove

`testNumbers.mjs`, sezione 26: la notte di Capodanno, la sera dopo, il festivo che parte il suo giorno, una
riga futura già segnata mandata, il tasto disegnato prima di mezzanotte e premuto dopo. Dieci difetti
rimessi apposta, uno alla volta: la prova li vede tutti e arriva in fondo. Le prove girano
su Chromium: Safari non è stato provato.

Giro completo lanciato il 1° gennaio 2027: sette prove su 98 hanno segnato rosso (`coerenza3`,
`testAnnata`, `testBudgetCompatto`, `testOrfane`, `testResaAnno`, `testRinomina`, `testStampa`). Falliscono
identiche sulla v209 e passano tutte sulla v210 con l'orologio a un giorno prima: si preparano dati «già
passati di quest'anno», e il primo dell'anno non ce ne sono. Sono da rendere indipendenti dalla data.

## Versione 209 — l'elenco delle righe già mandate a Numbers passa dal Cloud

Il 31 dicembre 2026 il titolare ha mandato tutto l'anno dal Mac; la sera, finito l'ultimo turno, l'iPhone
gli riproponeva tutte le corse da gennaio: «Come mai?». Corse, spese e turni passano dal Cloud, ma
l'elenco delle righe **già mandate** stava solo sul dispositivo che le aveva mandate. L'app lo scriveva in
un testo chiuso in fondo alle impostazioni, dove non lo legge nessuno.

**Adesso si manda da dove si vuole.** I tre elenchi (corse, spese, turni) stanno anche in un documento
nuovo, `users/{uid}/numbers/inviate`, autorizzato dal titolare. Le regole di accesso non cambiano (la
cartella è già sua soltanto), nessun dato esistente si tocca e il backup resta com'era. Costa una lettura
ogni volta che si apre o si riprende l'app, e una a ogni cambiamento.

**Si spediscono le differenze, non la lista.** Ogni dispositivo segna cosa ha aggiunto e cosa ha tolto
(`taxi_numbers_cloud`) finché il server non conferma, anche senza campo e anche chiudendo l'app; le mette
insieme il server (`arrayUnion`, `arrayRemove`). Così due dispositivi che mandano insieme non si cancellano
niente, e «Rimetti da mandare» fatto su uno vale anche sull'altro.

**Nel dubbio non si toglie.** Documento mancante, campo storto, copia in memoria o disco pieno non levano
niente: un id perso è una riga due volte nel foglio.

**Prima di mandare, se non è sicura, l'app chiede.** Senza campo, appena aperta o appena ripresa non sa se
un altro dispositivo ha mandato qualcosa, e lo dice. Lo dice anche, una volta, il dispositivo arrivato per
primo sul Cloud: può essere che l'altro non sia ancora stato aperto con questa versione.

**L'iPhone ripreso dalla tasca.** Lo ha trovato la revisione: un'app sospesa mentre si mandava dal Mac
tornava a video con l'elenco vecchio credendolo buono, e un «Manda» svelto rimandava tutto senza
chiedere. Adesso ogni volta che si torna sull'app l'elenco si richiede al server, e finché non risponde si
chiede conferma.

### Cosa resta da sapere

- **La prima volta va aperto il dispositivo che ha già mandato** (il Mac), con la rete accesa: è lui che
  porta su l'elenco. Con tre o più dispositivi conta ancora di più: se un altro ha già portato su anche
  una riga sola, il terzo non sa che l'elenco grosso deve ancora arrivare.
- La domanda «Sono arrivate in Numbers?» resta sul dispositivo che ha mandato. Finché non si risponde,
  l'altro propone ancora quelle righe.
- Un dispositivo fermo alla v208 non legge e non scrive l'elenco comune: vanno aggiornati tutti.
- Il documento ha un tetto, stimato in circa trentacinquemila righe in tutto (non misurato): oltre,
  l'elenco smetterebbe di allinearsi, e l'app lo direbbe.

### Prove

`testNumbersCloud.mjs` (nuova): due dispositivi con archivi separati e il Cloud finto portato dall'uno
all'altro. Il finto adesso imita `arrayUnion`, `arrayRemove` e il riavviso dopo un rifiuto. Le prove girano
su Chromium: Safari non è stato provato. Venticinque difetti rimessi apposta, uno alla volta: la prova li vede
tutti e arriva in fondo. Giro completo in quattro parti: tutte uscita 0, nessun «***», 98 prove.

## Versione 208 — «Manda a Numbers» manda anche le spese e i turni

Chiesta dal titolare dopo il primo invio vero andato a buon fine: «manda a Numbers vuol dire anche
mandare sia gli incassi sia le spese», e poi «puoi anche aggiungere il turno?». Il file
*Calendario_Lavoro_2027* nel frattempo ha i fogli *DETTAGLIO SPESE*, *SPESE PER MESE* e *COSTI FISSI*.

**Un tocco solo, tre fogli.** Il tasto resta uno. Il testo che parte è diviso in blocchi da due
separatori, e il comando rapido scorre le righe una per una tenendosi da parte dove sta scrivendo:

```
30/12/2026;12;30;C;10,00;Corsa #1                CORSE APP      Data Mese Giorno Tipo Importo Note
---SPESE---
30/12/2026;Q8 corso Francia;45,00;Carb P;Sì;     DETTAGLIO SPESE  Data Dettaglio Costo Categoria Fattura Esercente
---TURNI---
30/12/2026;Lavoro;19:00 - 7:00                   TURNI APP        Data «Tipo giorno» Turno
```

I separatori **non hanno nessun `;`**, e una riga di dati ne ha sempre almeno due: è questo che li rende
impossibili da confondere, non la conta dei campi — corse e spese hanno tutte e due sei campi. I
separatori li mettono **gli interruttori, non i dati**: se il blocco delle spese è acceso il suo
separatore c'è anche quando di spese non ce n'è nessuna, se no il comando rapido non saprebbe più in che
blocco si trova.

**Due interruttori, spenti di nascita**, in *Gestione → Backup e impostazioni*. Finché restano spenti il
testo che parte è **identico carattere per carattere a quello della v207**: chi non ha ancora rifatto il
comando rapido non rischia niente. Accenderli chiede conferma; spegnerli no. E **non entrano nel backup**
apposta: ripristinare un backup su un telefono col comando rapido vecchio non deve poter accendere
l'invio da sé.

**Tre elenchi di «già mandate», mai uno.** Corse, spese e turni hanno id che nascono tutti dalla stessa
funzione, quindi un elenco solo avrebbe potuto far passare una spesa per una corsa già mandata e saltarla
in silenzio. Le tre chiavi sono nuove e additive; il backup resta **versione 3**, un backup vecchio
rientra identico e un backup nuovo su un telefono con la versione vecchia passa inosservato. Al rientro
i tre elenchi si **uniscono**, non si sostituiscono: un id perso vorrebbe dire una riga rimandata, cioè
un doppione nei conti veri.

**Le categorie dell'app diventano le colonne del foglio.** `Carburante` va in *Carb C* o *Carb P* secondo
come è stato pagato, `Lavaggio` in *Manutenzione*, `Parcheggio / Pedaggio` e `Multa` in *Spese gestione*.
Le voci che il foglio *COSTI FISSI* tiene a stima (assicurazioni, finanziamento, radio taxi, tasse,
IRPEF) **non partono**, per scelta del titolare: quelle colonne le compila lui. Il turno arriva
scritto come le voci del menu dei fogli mensili (`19:00 - 7:00`), ricavate dal modello di turno e non dagli
orari segnati quel giorno; festivi, recuperi, malattia e sciopero hanno la casella *Turno* vuota.

### Due difetti sui soldi, trovati dalla revisione prima che uscissero di qui

**Il carburante pagato senza metodo scritto finiva in `Carb P`.** La regola era stata riscritta da capo
copiando `raggruppaPerPagamento`, che serve a raggruppare a video; quella fiscale, centralizzata e
documentata, è `metodoTracciato`, e dice che **senza metodo scritto la spesa sta coi contanti** — è
anche quello che il registro spese scrive nero su bianco, «contanti o senza metodo». Lo stesso pieno da
45 € sarebbe stato nei contanti dentro l'app e fra i tracciati nel foglio, e i due *Carb* non sarebbero
tornati a fine anno. Adesso la regola è una sola: `metodoTracciato(r.metodo) ? 'Carb P' : 'Carb C'`.

**Un pedaggio da 3 € e una multa da 80 € arrivavano identici.** La colonna *Dettaglio* si svuotava quando
la descrizione ripeteva la categoria — giusto per `Ristoro` e `Manutenzione`, che nel foglio si chiamano
come nell'app. Ma il confronto era con la categoria **dell'app**, non con la colonna **del foglio**: per
le tre categorie che cambiano nome per strada non c'era nessuna intestazione da non ripetere, e si
buttava via l'unica cella che distingue un lavaggio da un tagliando. Adesso il confronto è con la colonna
di destinazione, e `Lavaggio`, `Multa` e `Parcheggio / Pedaggio` arrivano scritte. Effetto laterale
voluto: anche `Carburante` scritto nudo adesso scrive «Carburante» nel dettaglio, come
`Carburante / Diesel` ha sempre fatto.

In tutti e due i casi **la prova di allora inchiodava il comportamento sbagliato**: non bastava correggere
il codice.

### Velocità: Giornate più svelta della v207, Gestione alla pari

Due cose erano peggiorate, e nessuna delle due era il lavoro nuovo.

Per decidere se mostrare il tasto, l'app **costruiva e ordinava** la lista di tutto quello che c'è da
mandare — quattromila righe — quando le bastava sapere se ce n'è almeno una. *Gestione* era passata da
**8,6 a 27,7 ms per disegno anche a interruttori spenti**. Adesso il tasto prende i tre numeri da
`contoNumbers()`, che li calcola già: una copia della regola in meno, non una in più, e il numero del
tasto non può più scordarsi della frase del conto venti righe sotto.

E finché la domanda di conferma resta aperta — cioè per ore, a ogni corsa registrata — `attesaNumbers()`
rileggeva ogni riga in attesa con una scorsa lineare di tutto l'archivio: con settecento righe su
quattromila movimenti, **tre milioni di confronti per disegno**. Adesso c'è un indice costruito una volta
per disegno. La guardia `if (!perId.has(k))` **non è ridondante**: una `Map` riempita senza tiene
l'*ultimo* doppione mentre `.find()` teneva il *primo*, e con due movimenti dello stesso id una riga
sbagliata sarebbe stata dichiarata «giusta nel foglio».

| | v207 | v208 senza le correzioni | v208 |
| --- | --- | --- | --- |
| Giornate (interruttori accesi) | 22 ms | 30 ms | **4-6 ms** |
| Gestione | 8,6 ms | 27,7 ms | **9 ms** |
| `attesaNumbers()`, 715 righe aperte | — | 39 ms | **2 ms** |

Avvio invariato (396 contro 401 ms su 10.080 movimenti). `index.html` cresce di 58 kB, **14 kB
compressi**; il foglio di stile non è stato toccato, nessuna classe nuova.

### Le prove

`prove/testNumbers.mjs` passa da 535 a **964 controlli** in 25 sezioni: spese, turni, un testo solo per
tre tabelle, gli interruttori, un «Sì» che segna tutti e tre i blocchi, la compatibilità con la v207, il
disegno a 320 px, la copertura della mappa dei turni, l'equivalenza del conto del tasto e il doppione
dell'indice. Giro completo in quattro parti: tutte uscita 0, nessun «***», 97 prove.

**Diciannove sabotaggi**, ognuno rimette a mano un difetto in una copia e deve accendere dei controlli
*e* arrivare in fondo: categoria letta grezza **50** · «Lavaggio» categoria sua **6** · carburante sempre
`Carb P` **13** · niente domanda senza corse **7** · separatore tolto **14** · separatori anche a
interruttore spento **24** · turni mappati sugli orari **3** · dettaglio grezzo **10** · spesa a quattro
campi **23** · «tornate» sommate insieme **1** · conferma solo corse **4** · ultimo invio solo corse
**2** · interruttore acceso di nascita **33** · tasto che conta solo le corse **17** · «Spese Gestione»
con la G maiuscola **5** · turni mappati sull'etichetta grezza **39** · **carburante senza metodo 9** ·
**dettaglio confrontato con la categoria 9** · **guardia del doppione tolta 8**.

Tre ancore del sabotatore erano scadute dopo la revisione e fallivano con «ancora non unica»: un
sabotaggio non applicato passa per un sabotaggio che non accende niente, quindi il sabotatore va riletto
a ogni revisione.

### Quello che resta dichiarato, non risolto

- **Il primo invio è il più grosso della storia dell'app.** Con 50 corse, 300 spese e 365 turni in coda
  sono **715 righe, 27.638 caratteri di testo e 42.817 di indirizzo** — quindici volte la v207.
  Prepararlo costa 0,7 ms, quindi dalla parte dell'app non c'è niente da ottimizzare; **dove stia il
  muro vero di iOS sugli schemi personalizzati continua a non saperlo nessuno qui**, e nessuno se l'è
  inventato. Se tronca, la rete regge: si contano le righe arrivate, si risponde «Non ancora» e non resta
  segnato niente. Conviene accendere gli interruttori appena aperto il foglio dell'anno nuovo, quando le
  righe sono poche.
- **Un blocco vuoto fra due separatori, e un testo che comincia con un separatore** (giorno di riposo con
  un pieno) sono casi nuovi. Il comando rapido che scorre le righe una per una li regge; uno che tagliasse
  il testo *sui* separatori scriverebbe una riga vuota nel foglio. **Da provare sull'iPhone vero** in
  quattro combinazioni: corse senza spese con turno, solo una spesa, solo un turno, solo corse.
- **Nessun tetto agli id che un backup può unire ai tre elenchi.** Un backup da 50 MB ne porterebbe
  ~700.000 e mangerebbe la quota locale. Il tetto è peggio del rischio: perdere un id buono vuol dire
  rimandare una riga che nel foglio c'è già, cioè un doppione in contabilità.
- **`fattura` si prova per verità**, come negli altri sei punti dell'app che la leggono: un `"no"` scritto
  a mano in un backup uscirebbe come «Sì». Stringere qui soltanto farebbe dire al foglio una cosa diversa
  da quella che l'app mostra.
- **La guardia del disco pieno in `confermaNumbers` non ha una prova.** Su un invio di sole spese con
  `localStorage` che rifiuta, prima la domanda restava aperta per sempre e di lì si arrivava al doppione.
  Servirebbe un `QuotaExceededError` simulato, come in `testSpedizione.mjs`.
- **Chromium non è WebKit.** Altezze, contrasti e presenza dei tasti sono misurati su Chromium. Il
  margine della frase «Non ancora» sopra la barra è di **8 px** a 320 px di larghezza con tutti e tre i
  blocchi: poco, misurato, e misurato sul motore sbagliato.
- **Nel testo che parte adesso ci sono anche le descrizioni libere delle spese e un anno di orari di
  lavoro**, che prima non uscivano mai dall'app. Vanno al comando rapido del titolare, sul suo telefono.

## Versione 207 — l'anno del foglio non è più una costante, e l'ora nel foglio non ci va

Tre cose, tutte nate dal primo uso vero della v206 sull'iPhone del titolare.

**Il difetto: l'app muta.** Il 30 dicembre 2026 ha aggiornato, ha aperto «Oggi» con sei corse della
giornata, e **non è comparso niente**. Il motivo: l'anno del foglio era una costante fissata al `2027`,
perché il file che aveva mandato era *Calendario_Lavoro_2027*; le sue corse erano del 2026; e il 2026
stava **sotto il paletto**, cioè per l'app non era nemmeno un anno possibile. Quindi niente tasto — e
nemmeno la riga «ci sono N corse di un altro anno», perché un anno sotto il paletto l'app non lo guardava
affatto. Due giorni di funzione invisibile, senza una parola che dicesse perché.

Due correzioni, in due righe di codice. Il paletto basso scende al **2026**, cioè all'anno in cui la
funzione è nata: non apre la porta a un anno a caso, perché il tetto resta l'anno di sistema più uno, e
lascia **provare la funzione prima che serva davvero** — che era proprio quello che il titolare stava
facendo. E l'anno predefinito non è più una costante ma **quello che sta correndo**: i file si chiamano
`Calendario_Lavoro_<anno>`, quindi il 1° gennaio l'anno giusto cambia da sé. Una costante invecchia: nel
2029 avrebbe ancora detto 2027.

La regola inchiodata dalla prova non è «il tasto c'è sempre», è **«l'app non resta mai muta»**: o c'è il
tasto, o c'è scritto perché non c'è. Provata su quattro date vere, con l'orologio spostato:

| quando si apre l'app | cosa si trova |
| --- | --- |
| 30/12/2026, corse di quel giorno | il tasto, con le corse del 2026 |
| 1/1/2027, con la notte di San Silvestro ancora da mandare | niente tasto, ma «ci sono 5 corse del 2026» e il rimando per cambiare anno |
| un giorno qualunque del 2027 | il tasto |
| 4/3/2029, senza che nessuno abbia toccato niente | il tasto |

**Il testo del tasto.** Diceva `Manda a Numbers · 8 corse`, e il titolare l'ha letto come un **limite di
otto**: «non voglio un limite di 8 corse». Non c'era nessun limite — quelle erano le otto corse finte
delle schermate d'esempio, e il numero era sempre quante ce ne fossero da mandare — ma se la frase si
legge così, la frase è sbagliata. Prima è diventata «tutte e 8 le corse», poi, su sua richiesta, il
numero è sparito del tutto: adesso il tasto dice **«Manda a Numbers»** e basta. Quante ne manda lo dice
la domanda subito dopo, che è il momento in cui quel numero serve davvero («in fondo al foglio devono
esserci 8 righe nuove»).

**L'ora dal foglio è sparita**, chiesta dal titolare, che ha tolto la colonna dal file Numbers e dal
comando rapido. Quindi il campo **non resta vuoto, non c'è più**: mandare un campo vuoto a una colonna
che non esiste farebbe slittare tutti gli altri di uno e l'importo finirebbe sotto «Tipo». Le colonne di
*CORSE APP* passano da sette a **sei** e la riga diventa:

```
30/12/2026;12;30;C;10,00;Corsa #1
    Data   Mese Giorno Tipo Importo Note
```

Niente si perde: il giorno sta già in *Data*, *Mese* e *Giorno*, e nel file vero nessuna formula
guardava la colonna Ora — la parola «Ora» ci compariva una volta sola, come intestazione. **L'ora
continua a servire dentro l'app**, per mettere le righe nell'ordine della notte: è solo nel foglio che
non si scrive. La riga per esteso che l'app mostra per il confronto diventa
`30/12/2026 · C · 10,00 · Corsa #1`: mese e giorno non si ripetono, perché sono la stessa data una
seconda volta e allungherebbero la riga senza aiutare a riconoscerla.

Prove: `prove/testNumbers.mjs` passa da 520 a **535 controlli**, con una sezione nuova (la 18) che sposta
l'orologio sulle quattro date della tabella. Tre sabotaggi nuovi: rimettendo il paletto al 2027 si
accendono **28** controlli, rimettendo la costante al posto dell'anno in corso **138**, e rimettendo il
campo dell'ora nella riga **126**. Il giro sull'ora è rimasto anche se la colonna non c'è più, e adesso
difende una cosa che conta di più di prima: **niente di quello che sta in `ora` può uscire nella riga**,
qualunque porcheria ci sia dentro. Finché l'ora era un campo, un `;` lì dentro faceva uscire la riga con
otto campi e l'importo sotto «Tipo», e un a-capo spezzava una corsa in due righe — e allora la domanda
«devono esserci 8 righe nuove» ne faceva trovare 9, cioè si rompeva l'unico controllo che esiste.
Le lunghezze scendono: 50 corse fanno 1.637 caratteri di testo e 2.801 di indirizzo (erano 1.937 e
3.301). Giro completo in quattro parti: tutte uscita 0, nessun «***», 97 prove.

## Versione 206 — «Manda a Numbers»: le corse del turno finiscono nel foglio di Numbers

Chiesta dal titolare con una consegna scritta da lui e un prototipo già provato sul suo iPhone. A fine
turno tocca un tasto, l'app apre il comando rapido iOS **«Corse a Numbers»** e quello aggiunge una riga
per corsa in fondo al foglio *CORSE APP* del file *Calendario_Lavoro_2027*. Il comando rapido esiste già
sul suo telefono e funziona: **nome, ordine dei campi e separatori sono un vincolo esterno**, non una
scelta di questa versione.

**Perché conta più di una comodità.** Richiesto a metà lavoro, il titolare ha detto: «il file Numbers mi
serve come **backup** se mai dovesse succedere qualcosa di grave». Da lì discende tutto il resto, perché
cambia il peso dei due errori possibili:

| errore | cosa costa | quando se ne accorge |
| --- | --- | --- |
| rispondere «No» per sbaglio | un doppione, visibile nel foglio | subito, lo cancella in dieci secondi |
| rispondere «Sì» per sbaglio | **un buco nella rete**: quelle corse l'app non le ripropone mai più | mesi dopo, facendo i conti dell'anno — cioè quando il foglio gli serve |

Gli è stato detto chiaro che quel foglio **non è un backup completo** (solo incassi: niente spese, turni,
scadenze, vetture, foto, budget) e che il backup vero resta il JSON dell'app. Lo sa, e il terzo avviso
scritto in Gestione glielo ricorda.

**Il formato, verificato sul file vero.** Il titolare ha mandato `Calendario_Lavoro_2027.numbers` e il
pacchetto è stato aperto e letto davvero, non dedotto dalla consegna:

- *CORSE APP* ha esattamente le sette colonne dette, in quell'ordine: `Data · Ora · Mese · Giorno · Tipo
  · Importo · Note`;
- il foglio delle istruzioni dentro il file conferma i codici parola per parola — «C = contanti,
  S = Satispay, P = POS, I = app e altri importi» — cioè la mappa a tre voci più il valore di riserva
  `I`, che raccoglie le altre sei famiglie di `famigliaMetodo`, Bonifico compreso;
- la colonna **Ora non la usa nessuno**: la parola compare **una volta sola in tutto il file**, come
  intestazione di quella colonna, e i dodici fogli mensili prendono solo *Mese* e *Giorno*. Era la
  domanda aperta sulle corse vecchie senza orario, che escono con la cella vuota: **la cella vuota non
  rompe nessuna formula**, ed è una scelta verificata invece che dichiarata;
- il foglio **non contiene nessuna riga di corse**: le 8 della prova del titolare non ci sono. È il
  motivo per cui esiste l'attrezzo di riparazione qui sotto.

Nel file c'è anche un foglio **CONTROLLO** («Corse in CORSE APP», «Importo arrivato nei mesi», «Esito»):
dice quante righe sono **arrivate**, mentre il conto nuovo in Gestione dice quante ne sono **partite**.
Se i due numeri non tornano, lo si vede da tutt'e due le parti.

**Le cinque decisioni del titolare**, tutte chieste prima di scrivere una riga:

1. **Un solo dispositivo, niente sincronizzazione.** L'elenco delle corse già mandate resta su questo
   telefono, e un avviso scritto dice di mandare sempre da qui. Verificabile per costruzione: le chiavi
   nuove non stanno in nessuno dei tre elenchi espliciti che decidono cosa parte per Firestore.
2. **L'anno del file si sceglie da un elenco**, non si scrive. Gliel'ha chiesto come campo da scrivere;
   messo davanti al fatto che `2O27` con la lettera O o un `2030` farebbero **sparire le corse
   dall'invio in silenzio** — la stessa famiglia di difetti delle versioni dalla 201 alla 205 — ha
   scelto l'elenco. Un valore storto adesso non esiste più invece di essere respinto, e a fine turno non
   si apre la tastiera.
3. **Corse corrette o cancellate dopo l'invio: solo l'avviso scritto**, niente tasto «rimanda questa».
4. **Nessun limite di corse per invio.** Gli è stato proposto a gruppi e ha scelto così sapendo che era
   il punto non provato; poi ha precisato il volume vero: «l'esportazione la farei ogni fine turno, al
   massimo ogni due: vuol dire 50 corse se va bene». Misurato (vedi sotto), a 50 corse c'è un margine
   larghissimo, quindi la sua decisione resta.
5. **L'elenco delle corse mandate entra nel backup JSON** — l'unico permesso esplicito chiesto in questa
   versione, perché cambia il formato del backup (regola 2 del `CLAUDE.md`). Senza, cambiando telefono
   l'app si offrirebbe di rimandare tutto l'anno e il foglio si riempirebbe due volte. È additivo: il
   campo si chiama `numbersInviate`, `versione` resta **3**, e il precedente in casa è `famiglia`.
   Scoperto strada facendo che in quest'app il backup e la **copia automatica nel Cloud** sono lo stesso
   pacchetto — c'è un commento che difende apposta l'invariante che non possano contenere cose diverse —
   gli è stato chiesto anche questo, separatamente, e ha confermato: l'elenco viaggia dentro
   l'istantanea. **Nessun percorso Firestore nuovo, nessun campo nuovo, nessuna rilettura automatica.**

**Le tre vie d'uscita da un «Sì» sbagliato**, con tre finestre di tempo diverse, così non si accavallano:
l'**Annulla** nel messaggio (sei secondi), **«Non le trovi nel foglio? Rimetti da mandare le ultime 7»**
(ventiquattro ore), e l'attrezzo **«Rimetti in coda le N corse già segnate»** (sempre, in fondo, con
conferma). La seconda non era nella consegna ed è stata aggiunta perché copre il caso più probabile —
«ieri sera ho risposto Sì di corsa, stamattina il foglio è vuoto» — dove l'annullo di sei secondi è
scaduto da dodici ore e l'attrezzo rimetterebbe in coda tutto l'anno.

**Le lunghezze, misurate sul codice vero** (corse realistiche, categoria `Corsa #N`):

| corse | righe | testo | indirizzo |
| --- | --- | --- | --- |
| 8 (la prova del titolare) | 8 | 302 caratteri | 574 |
| **50 (il turno vero)** | 50 | **1.937** | **3.301** |
| 100 | 100 | 3.896 | 6.560 |
| 200 | 200 | 7.990 | 13.254 |

Per ognuna: numero di righe esatto, ultima riga completa a sette campi, nessun a-capo in fondo, e
l'indirizzo decodificato **identico** al testo.

**La codifica dell'indirizzo è un punto di sicurezza, non di stile.** Sulle corse il campo `nota` di
norma non esiste, quindi in *Note* finisce la categoria, cioè `Corsa #3`. Senza `encodeURIComponent` su
tutto il testo quel **`#` troncherebbe l'indirizzo al primo frammento** e nel foglio arriverebbe mezza
prima riga: una riga monca dentro un foglio di conti è il difetto peggiore che questa funzione possa
avere. Provato con `Corsa #3 & pagata = 20% + 1 'apostrofo' àèìòù ü ß 100% ?x=1 /slash\ "virgolette"`:
torna identica, e nell'indirizzo non resta nessun cancelletto.

**Tre cose trovate misurando, che il piano non prevedeva.** La più insidiosa riguarda proprio la riga
mostrata nella domanda. Il disegno prendeva «l'ultima riga partita» fidandosi dell'ordine delle chiavi
dell'oggetto delle righe in attesa: con gli id veri dell'app (numeri di sedici cifre) funziona, ed era
stato verificato. Ma **le chiavi che sembrano interi un motore JavaScript le riordina per valore
crescente**, non per inserimento: con un archivio di id piccoli — per esempio da un'importazione vecchia
— veniva mostrata una riga di mezzo. Riprodotto davvero: quattro corse con id `30, 4, 2, 1` mandate in
quest'ordine uscivano come `1, 2, 4, 30`. Il danno non è estetico: il titolare guarda l'ultima riga del
foglio, non la riconosce, e risponde «Non ancora» a un invio **riuscito**, facendosi un doppione proprio
sulla funzione che esiste per non lasciare buchi. Corretto nel posto giusto: l'ordine di partenza adesso
si **scrive** (un campo `ordine` nell'attesa, che è la stessa lista che ha generato il testo, non una
seconda regola) e chi disegna lo legge. Dedurlo stava in due posti; adesso sta in uno.

Le altre due.
 L'ordine dentro l'invio tiene conto delle
notti (una corsa delle 02:00 appartiene al turno del giorno prima, e il turno 19-07 la fa uscire **dopo**
quella delle 20:00), ma una corsa **senza orario** finiva ordinata in un punto deciso dalle cifre del suo
id: con un id vero cadeva fra le 10:00 e le 18:00. Risolto riempiendo l'ora a cinque caratteri con uno
spazio, che viene prima di ogni cifra. E nelle note il `.trim()` va fatto **prima** di togliere un
`=`, `+`, `-` o `@` iniziale, se no `" =SOMMA(…)"` con lo spazio davanti usciva ancora come formula.

**Dichiarati e non corretti.** Se perde l'elenco delle corse mandate e anche il backup, dall'app non si
rifà il foglio da zero: il titolare ha rifiutato un «rimanda tutto l'anno» permanente e in quel caso
riparte dal CSV per il commercialista, che contiene già tutto l'anno. Una data con la forma giusta ma
impossibile (`2027-13-45`, che l'app non può scrivere) parte lo stesso: scartarla farebbe sparire una
corsa dal foglio di sicurezza in silenzio, mentre così la riga non si incolonna in nessun mese e il
foglio CONTROLLO lo fa notare. Un importo assurdo esce in notazione esponenziale, esattamente come già
fa il CSV: se un giorno si mette un tetto agli importi va messo nei due posti insieme.

**Lo spazio, misurato dentro la pagina.** In **Giornate** il tasto occupa **78 px** e, cosa che conta di
più, lo stato «niente da mandare» e lo stato «c'è il tasto» lasciano la scheda scura e la corsa veloce
**esattamente dove sono** — zero pixel di differenza, misurati: sono le cose che tocca trenta volte a
notte. La domanda occupa 344 px a 320 px (529 se nel frattempo ha toccato due delle corse mandate, 627
nel caso peggiore provato: 120 righe e tre corse toccate), e in **tutti** i casi i due tasti della
risposta restano **sopra i 503 px** dove comincia la barra in basso: quello che eventualmente finisce
sotto è l'elenco delle corse toccate, che è da leggere, non da premere. In **Gestione** la sezione intera
sarebbe stata **821 px** a 320 px: le spiegazioni e l'attrezzo di riparazione stanno dentro un pieghevole
— l'idioma che l'app usa già altrove, aperto la prima volta e poi chiuso per sempre — e a regime restano
**445 px**. La prima apertura della v206 è proprio quando gli serve l'attrezzo per le sue 8 corse di
prova, e lì vede tutto.

Una regola nuova nel foglio di stile scritto a mano, una riga: `.riga-mandata { overflow-wrap: anywhere }`.
Senza, una nota di 57 caratteri senza spazi **usciva dal riquadro e veniva tagliata** (misurato: 453 px
dentro una scatola da 254) proprio nella riga che serve a confrontare col foglio. Sta accanto a
`.testo-avvenimento` e `.nome-turno-persona`, che sono lì per lo stesso motivo. I tre avvisi scritti sono
passati da `text-gray-400` a `text-gray-500` perché il primo dava 2,54 di contrasto alla luce: troppo
poco per qualcosa che si deve leggere una volta e ricordare.

**Altri tre limiti dichiarati**, tutti trovati dagli agenti e lasciati scritti invece che nascosti:
l'elenco degli anni in Gestione oggi ha **una voce sola** (`2027`), perché il paletto del motore si ferma
all'anno di sistema più uno e oggi è il 2026; dal 1° gennaio 2027 ne avrà due. Alzare il paletto per far
comparire subito il 2028 vorrebbe dire permettere di scegliere un anno in cui non c'è niente, cioè
riaprire la porta alle corse che spariscono in silenzio: **il paletto resta dov'è**. La domanda non
compare nella sotto-vista «Calendario» di Giornate, dove quella schermata non viene disegnata — tornando
dal comando rapido si è nella vista di prima, quindi la strada normale è coperta. E la frase «Ultimo
invio …» del conto sparisce dopo un annullo o dopo l'attrezzo, perché è lì che quella data vive: è
coerente («non c'è più un ultimo invio»), ma va saputo.

**Quello che hanno trovato le due revisioni, e che è stato corretto.** Sette difetti, tutti dentro il
codice nuovo, e due riprodotti a mano prima di crederci. **L'ora era l'unico campo che finiva nella riga
senza nessun controllo**: con un `ora` sporco — ci si arriva da un backup rattoppato a mano, che
`pulisciCampiBackup` controlla sia una stringa, non che sia un orario — la riga usciva con otto campi e
l'importo sotto «Tipo», oppure con un a-capo diventava **due righe da una corsa sola**, e allora la
domanda «devono esserci 8 righe nuove» ne faceva trovare 9: si rompeva l'unico controllo che esiste, e la
risposta era «Non ancora» a un invio riuscito. Adesso l'ora si pretende, non si ripulisce: o è `HH:MM` o
la cella resta vuota, che nel foglio non rompe niente (nessuna formula usa quella colonna). **La difesa
contro le formule si aggirava con un carattere**: `= =SOMMA(A1)`, `+;=SOMMA(A1)` e `@⇥=SOMMA(A1)`
arrivavano nella cella come formule vive, perché lo spoglio dei segni era una passata sola su una classe
che non comprendeva lo spazio — e lo spazio, nei due casi col `;` e col tabulatore, lo crea il passo
prima. **Gli a-capo non sono solo `\n` e `\r`**: per iOS lo sono anche la tabulazione verticale,
l'avanzamento modulo, NEL e i due separatori Unicode, e `\u000b` è proprio quello che arriva incollando
un'interruzione morbida da Note, da Mail o da un PDF; uno solo di quelli spezzava la riga dentro il
foglio. **Mezza coppia di caratteri** in una nota faceva *lanciare* `encodeURIComponent`, e il tasto
restava muto per sempre senza dire niente, perché sull'iPhone la console non si legge (la parte buona:
l'eccezione scattava prima di scrivere, quindi non restava niente di sporco e niente risultava mandato).
**Un metodo che non è una stringa** faceva lanciare `rigaNumbers`, che chiama anche `attesaNumbers()`:
un'eccezione lì dentro è la schermata Giornate bianca in mezzo al turno.

Gli ultimi due sono di disegno, non di dati. **In Gestione il tasto «Manda» si vedeva anche con la
domanda aperta**, contro l'invariante che il codice stesso dichiara («tasto e domanda non si vedono mai
insieme»): e la strada era la più probabile di tutte — si manda da Giornate, iOS porta nel comando
rapido, si torna, non si è sicuri e si viene a controllare proprio lì, che è il posto dichiarato per
controllare. Si trovava «Manda a Numbers · 8 corse» (il conto non cala finché non si risponde) e
premendolo nel foglio arrivavano **sedici righe per otto corse**; peggio, la nuova attesa prendeva il
posto della vecchia portandosi via gli avvisi delle corse toccate nel frattempo. Adesso lì c'è una riga
che dice quante righe aspettano una risposta e un rimando alla domanda. E **se la scrittura dell'«ultimo
invio» non riesce** (disco pieno) adesso l'invio di prima si cancella: se restasse sul disco, l'Annulla
dei sei secondi e «Rimetti da mandare le ultime N» rimetterebbero in coda gli id di *quell'altro* invio.

Una cosa è stata corretta **fuori** dal codice nuovo, ed è la sola: la domanda di conferma del ripristino
adesso nomina le corse che il backup rimette fra quelle già mandate. L'unione resta quella approvata — un
backup vecchio non cancella l'elenco di adesso — ma non dirla era la strada per cui una corsa non veniva
riproposta mai più senza che nessuno l'avesse chiesto: si usa l'attrezzo «Rimetti in coda le già segnate»
perché nel foglio non c'erano, poi per un altro motivo si rimette il backup di ieri, e quegli id tornano
dentro in silenzio. È il costo del «Sì sbagliato» raggiunto per un'altra strada.

**Due cose dichiarate e non corrette, perché sono scelte, non sviste.** La difesa contro le formule
mangia il `+` di un prefisso telefonico scritto in una nota (`+39 333 1234567` arriva come
`39 333 1234567`): tenerlo vorrebbe dire rischiare una cella con un errore di calcolo al posto del testo,
in un foglio che serve da rete di sicurezza, e fra i due mali questo è il minore — ma è una scelta del
titolare, non una legge di natura, e si cambia in due righe. E **il primo invio in assoluto può essere
enorme**: se la v206 arriva a giugno con sei mesi di corse già registrate nell'anno del foglio, sono
qualche migliaio di righe, cioè decine di migliaia di caratteri d'indirizzo, e dove sia il muro vero di
iOS sugli schemi personalizzati non lo sa nessuno qui. Il protocollo tiene comunque (si risponde «Non
ancora» e non resta niente segnato), ma non c'è un invio a gruppi di riserva, perché «tutte insieme, senza
limite» è una decisione presa pensando a una cinquantina di corse per volta. Se il primo invio non passa,
la via è aggiungere l'invio a gruppi in una versione dopo.

**Le prove.** `prove/testNumbers.mjs` è nuova: **520 controlli** in 17 sezioni, orologio fermo al 29
dicembre 2027 alle 23:50 — l'unica ora in cui l'ordine della notte, la data del giorno e l'anno del file
si misurano tutti insieme. L'unica finzione è `apriComandoRapido`, sostituita da una funzione che mette
da parte l'indirizzo invece di navigarci, perché Chromium non apre `shortcuts://`: tutto il resto gira
vero, `mandaANumbers()` compresa, i tasti veri della pagina e il `localStorage` vero. Sta scritto in cima
alla prova, così chi la legge sa cosa **non** è provato: il passaggio di consegne fra Safari e il comando
rapido, che è esattamente quello che il titolare conferma rispondendo alla domanda.

**I sedici sabotaggi**, rimessi a mano su copie di `index.html` (`APP=/percorso/copia.html`), col modo
accanto al numero perché i conteggi dipendono da come si sabota. Tutti e sedici accendono almeno un
`***`, e in tutti e sedici la prova **arriva comunque in fondo** invece di morire a metà. I primi undici
sono il disegno di partenza, gli ultimi cinque rimettono i difetti trovati dalle revisioni:

| il difetto rimesso a mano | controlli accesi |
| --- | --- |
| «Sì» che segna tutte le corse mandabili **del momento** invece di quelle di quell'invio | 10 |
| l'ordine dedotto dalle chiavi dell'oggetto invece che letto dal campo `ordine` | 6 |
| mese e giorno con lo zero davanti (`03` invece di `3`) | 6 |
| importo col punto invece della virgola | 14 |
| indirizzo codificato solo a metà: si tronca al primo `#` | 16 |
| via il ridisegno al rientro dallo sfondo | 4 |
| `.riga-mandata` con `overflow-wrap: normal`: la nota lunga esce dal riquadro | 32 |
| il giallo spostato sul «Sì» per simmetria | 16 |
| l'ora confrontata con l'**inizio** del turno invece che con la fine | 2 |
| il conto preso da `gia.size` invece che contando le corse esistenti | 2 |
| via il ramo «nel 2027 non c'è più niente, ma ci sono 12 corse del 2028» | 14 |
| l'ora rimessa nella riga senza controlli | 12 |
| lo spoglio dei segni su una classe senza lo spazio, come prima | 12 |
| gli a-capo di Apple non ripuliti, come prima | 8 |
| via la pulizia dei surrogati spaiati: il tasto torna muto | 2 |
| il tasto rimesso in Gestione anche con la domanda aperta | 6 |

Due di questi sabotaggi hanno **cambiato la prova**, non solo confermata. L'indirizzo codificato a metà
la faceva morire su `decodeURIComponent`, che lancia su un indirizzo storto: adesso l'eccezione si
raccoglie e diventa un controllo rosso con un nome, perché un indirizzo storto è proprio il difetto che
si sta cercando e i controlli dopo devono poterlo dire a parole invece di sparire insieme alla prova.
E l'ora confrontata con l'inizio del turno non accendeva **niente**: il caso che c'era (un turno di
giorno 08-20) non entra nemmeno nel conto della notte, e sul turno 19-07 le 20:00 restano prima delle
02:00 in tutt'e due i modi. Si vede solo con una corsa di **mattina** nello stesso giorno di un turno di
notte — il giorno doppio, che lui fa davvero (vedi `testTurniDoppi.mjs`): col confronto sbagliato le
10:00 diventerebbero «dopo mezzanotte» e scivolerebbero dietro alle 20:00. Quel caso è stato aggiunto, e
adesso il sabotaggio si accende.

E la revisione ha trovato in questa prova **un controllo che non poteva fallire**: leggeva una chiave di
`localStorage` chiamata `taxi_attese_cloud`, che nell'app non esiste — il registro delle scritture in
sospeso verso il Cloud si chiama `taxi_in_sospeso`. Leggeva sempre `null`, quindi era verde per
costruzione, e sarebbe restato verde anche se un domani ci fosse finito dentro qualcosa davvero. Adesso
legge la chiave vera. È il terzo controllo finto trovato in questa famiglia di funzioni in tre versioni:
la regola «una prova vale solo se, rimettendo il difetto a mano, si accende» serve esattamente a questo.

Il resto del giro, con la versione nuova: `sh prove/tutte.sh` spezzato in quattro parti, **tutte e
quattro uscita 0, «nessuna prova interrotta, nessun «***»», 97 prove**; `verifica.py` ok (7 blocchi,
23.494 righe), `classi.py` **556 classi usate, tutte definite** (una in più: `.riga-mandata`). Misurate a
parte dagli agenti: avvio 157 ms con 10.080 movimenti, Giornate e Gestione disegnate in 12 ms con 8.640,
e le lunghezze dell'indirizzo a 50 corse (testo 1.937 caratteri, indirizzo 3.301), 100 (3.896 / 6.560) e
200 (7.990 / 13.254).

**Da guardare sull'iPhone**, e nessuna prova qui lo può sostituire: che `shortcuts://` si apra davvero
dall'app **installata sulla schermata Home** — il prototipo è stato provato in Safari, non in modalità
standalone — e dove stia il muro vero della lunghezza. Il protocollo è sicuro proprio grazie al disegno
della conferma: si manda, si contano le righe arrivate, si risponde **«Non ancora»** e non resta niente
segnato. Altre due cose che Chromium non sa dire: la **ruota** nativa con cui iOS fa scegliere l'anno,
che sale da sotto e si sovrappone alla barra in basso (le misure qui dicono solo che il campo è alto
44 px e scritto a 16 px, cioè che si tocca comodo e non fa ingrandire la pagina al tocco); e il fatto che
iOS, tornando dal comando rapido, può **ricaricare** l'app invece di riprenderla — senza conseguenze,
perché la domanda è scritta sul disco prima di partire, ed è proprio il motivo per cui ci è scritta.

## Versione 205 — la data spostata nel futuro non porta più via gli anni chiusi in silenzio

Chiesto dal titolare dopo la 204, scegliendolo da una lista di difetti dichiarati: «parti con la data
spostata nel futuro». Era il più grosso rimasto di questa famiglia, viene dalla **v201** ed era sul
suo telefono.

**Il difetto.** Nella scheda di una voce, cambiando nella stessa apertura l'importo **e** portando
«Dal» a oggi o più avanti, il riquadro «da quando vale questo importo» **non compariva affatto**, e
intanto la voce usciva dagli anni chiusi. Misurato al 15/06/2027, assicurazione «sempre» a 1.387 €
portata a 1.500 con «Dal» al 01/07/2027: il budget del **2026 e del 2025 passava da 4.538,00 a
3.151,00 €** senza una parola. Con dati sani, non con un archivio corrotto.

**Perché il paletto sbagliava.** `voceCopreIlPassato(dal)` ragionava così: una voce che comincia oggi
o più avanti non ha una previsione vecchia da difendere, quindi cambiarle l'importo non può toccare
un anno chiuso. Vero — **per l'importo**. Quello che non guardava è che il **periodo di prima** poteva
coprirli: spostando «Dal» in avanti la voce esce dagli anni chiusi, e quelli cambiano.

**Il discriminante non è l'orologio, è la fotografia**, e la differenza è misurata: con «Dal» portato
a **ieri** il paletto lasciava già passare e il riquadro usciva, con lo stesso identico danno ai conti.
Legando la correzione a «la data è nel futuro» si sarebbe ottenuto che il 14 giugno avverte e il 15 no,
per la stessa cosa. È legata invece a «il periodo prima entrava negli anni chiusi e adesso non ci entra
più», confrontando il tratto di periodo che pesa sugli anni chiusi con quello **fotografato
all'apertura** della scheda (`pezzoNegliAnniChiusi`, `window.dalVocePrima`/`alVocePrima`, tutta roba
già in casa dalla 204: nessuna funzione nuova). Così i due giorni dicono la stessa cosa.

**Le parole, e qui il titolare ha deciso due volte.** Il testo che sarebbe uscito era quello della 204
per il caso vicino, e non mentiva, ma era incompleto: «fino al 31/12/2027 resta 1.387,00 €», letta
all'indietro, fa credere che negli anni chiusi la voce valga ancora 1.387, mentre da luglio in giù
**sparisce**. E la coda diceva che gli anni chiusi «si muovono», non che si svuotano. Messo davanti
alla scelta, ha chiesto di correggere le parole **in tutt'e due i casi** — quello nuovo e quello già
nella 204 — perché due frasi diverse per lo stesso danno sarebbero state peggio di nessuna correzione.
Quando la voce esce dagli anni chiusi, adesso si legge:

> «Assicurazione auto»: da 1.387,00 € a 1.500,00 €. Dal 1° gennaio 2028 vale 1.500,00 €. **Negli anni
> chiusi questa voce non vale più niente**: hai cambiato anche le date, e le date questi tasti non le
> decidono. Rimetti «Dal» e «Al» com'erano.

La frase sta **dentro la coda**, che è l'unico pezzo appeso a tutt'e quattro i rami: così la stessa
parola arriva dappertutto per costruzione, e non c'è modo che due rami raccontino il danno
diversamente. Il pezzo azionabile — «Rimetti «Dal» e «Al» com'erano» — resta identico parola per
parola; sparisce solo «gli anni chiusi si muovono lo stesso», cioè proprio la mezza verità. Dove invece
le date si muovono ma la voce **resta** negli anni chiusi, la coda è ancora quella della 204, carattere
per carattere: lì «si muovono» è giusto.

**Lo spazio.** A 320 px, dove sta il paletto dei 534 px, la modifica **guadagna**: il riquadro del ramo
2 in uscita scende da 532 a **466 px** (548 → 482 dalla strada del gesto) perché cadono insieme la
clausola fuorviante e una riga del tasto di mezzo — 44 px dalla prima, 22 dal secondo, rimessi a mano
uno per volta su due copie separate; il ramo 4 in uscita da 482 a 460; il ramo 3 resta a
504; e i casi «resta» e «date ferme» sono **identici** alla 204, al pixel. Ma non guadagna dappertutto,
e va detto: a **390 px**, cioè un iPhone normale e non il caso stretto, la coda nuova è 12 caratteri più
lunga di quella vecchia e sul **solo ramo 3** aggiunge una riga, da 394 a **416 px** su uno schermo alto
844. Non sborda e non tocca nessun limite, ma non è un guadagno netto: è un guadagno dove serviva.

**E il tasto di mezzo.** «Era sbagliato: correggi anche gli anni chiusi» in questo caso prometteva
l'opposto di quello che fa: non li corregge, li svuota. Nel solo caso «uscita» diventa **«Cambia
l'importo di questa voce»**, che non è una parola nuova — è già quella che il riquadro usa nel ramo
dove di anni chiusi non ce n'è da smuovere. A 320 px il tasto passa da **tre righe a due** (88 → 66 px);
a 390 px l'etichetta vecchia ci stava già in due righe e il tasto non cambia.

Quei 66 px valgono **solo a 320 px**, e chi li legge come un guadagno buono dappertutto si sbaglia di
tre volte: a 390 px la clausola occupa una riga sola invece di due e il tasto non cambia, così il ramo 2
scende di **22 px** in tutto (402 → 380). È scritto nel commento della prova, con le misure accanto.

**Quello che i tre tasti fanno davvero**, misurato uno per uno, partendo da 4.538,00 € in tutti gli
anni:

| tasto | 2025 | 2026 | 2027 | 2028 |
| --- | --- | --- | --- | --- |
| «Vale dal 1° gennaio 2028» | 3.151,00 | 3.151,00 | 3.850,20 | 4.651,00 |
| «Cambia l'importo di questa voce» | 3.151,00 | 3.151,00 | 3.907,16 | 4.651,00 |
| «Lascia stare» | 4.538,00 | 4.538,00 | 4.538,00 | 4.538,00 |

**Il riquadro avverte, non impedisce**, e va detto chiaro invece di lasciarlo intendere: i tre tasti
decidono dell'importo, le date le salva comunque `leggiVociFisse()`, da cui passano sia
`salvaModificheVociFisse` sia `sdoppiaVoceFissa`. «Lascia stare» non scrive niente **adesso**
— misurato, l'impronta del `localStorage` resta identica al byte — ma «Dal» resta nel campo e cade
dentro al salvataggio successivo. L'unica strada per non muovere gli anni chiusi è quella che la coda
indica: rimettere «Dal» com'era. Impedire lo spostamento sarebbe stato togliere una funzione, e non è
stato chiesto.

**Nell'anno in corso cala anche il 2027** (da 4.538,00 a 3.850,20 €, perché perde gennaio-giugno) e il
riquadro non lo dice. Ci sarebbe stato — «Anche il 2027 cala» costava una riga su un riquadro che a
320 px ne aveva appena liberate tre — ma il titolare ha scelto di no: quel calo è la conseguenza che ha appena
chiesto lui scrivendo «Dal 1° luglio», mentre gli anni chiusi sono l'unica cosa che non ha chiesto, ed
è per loro che il riquadro esiste. Due fatti nello stesso avviso si leggono in due colpi d'occhio
invece che in uno.

**Le prove.** `prove/testDalNelFuturo.mjs` è nuova, **128 controlli**, e gli importi li legge **a
video** — il nodo «4.538,00 € nel 2027» della schermata Budget, con l'anno cambiato dal menu a tendina
vero, non chiamando le funzioni dei conti. Copre il caso del titolare parola per parola, i tre tasti uno
per uno coi numeri della tabella qui sopra, il confine camminato (oggi **e** ieri, che è la misura del
perché il discriminante non è l'orologio), «Dal» e «Al» tutt'e due nel futuro, il periodo rovesciato, il
1° gennaio, il 20 ottobre, la strada del gesto, e i **tre casi in cui la domanda non deve arrivare**
(voce appena creata, nessuna fotografia, voce che gli anni chiusi non li copriva). In più una sezione a
320 px in chiaro e in scuro sul riquadro del caso nuovo: è l'unico posto dove la frase nuova si legge,
e un riquadro che compare solo dopo un tocco non lo incontrano né `sbordo.mjs` né `testScuro.mjs`.
Lanciata contro la v204 pubblicata segna **37 `***`** e arriva in fondo.

`prove/testDateCambiate.mjs` passa da 170 a **179 controlli**: la costante della coda è diventata due
(`CODA_RESTA` e `CODA_USCITA`), e adesso ogni ramo pretende **la sua frase e l'assenza dell'altra**, in
tutt'e due i versi, più l'assenza della clausola caduta per espressione regolare. Un bivio sbagliato si
accende da tutt'e due le parti invece che per metà.

**Gli otto sabotaggi**, rimessi a mano su copie, col modo accanto al numero perché i numeri dipendono da
come si sabota — `***` accesi in `testDalNelFuturo` / `testDateCambiate`: il paletto riportato a
`if (!voceCopreIlPassato(dal)) return false` (il difetto vero) **36/0**; `uscitaDagliChiusi` sempre vero
4/23; tolto `pezzoPrima !== ''` 2/2; tolto il filtro `typeof … === 'string'` sulla fotografia 2/0;
`dal >= oggiISO()` al posto del confronto fra i pezzi 5/10; la coda nuova riportata a quella della 204
11/8; l'etichetta del tasto di mezzo rimessa com'era 4/1; il ramo 2 che si riprende «; fino al … resta …»
9/2. I due sabotaggi sulla fotografia all'inizio accendevano **un controllo solo** a testa: i due casi
del «niente domanda» adesso misurano anche la conseguenza (senza fotografia la modifica dev'entrare lo
stesso), e sono 2 ciascuno.

E un nono, che è il contrario di un sabotaggio: simulando la **correzione** del difetto preesistente qui
sotto — le date controllate sui campi prima che `leggiVociFisse()` riscriva la memoria — la prova resta
**verde**, 0 `***`, e la riga che stampa il numero a video passa da sola da «3.151,00 (memoria sporca)» a
«4.538,00 (memoria pulita)». Serve a questo: il giorno che quel difetto si corregge, la prova non deve
accusare la correzione. Nella v204 è successo l'opposto — una prova pretendeva una rassicurazione falsa
e passava proprio perché il testo mentiva — e due controlli di questo giro, che per come erano scritti
non potevano accendersi mai, sono stati tolti invece che lasciati a fare numero.

**Dichiarati e non corretti qui**, per scelta: se sposta **solo** le date senza toccare l'importo il
riquadro non compare — quel riquadro parla dell'importo, e a coprirlo c'è la riga fissa sotto i campi,
«Spostando «Dal» o «Al», invece, gli anni chiusi si muovono» — ed è il silenzio più grosso rimasto di
questa famiglia; nel ramo della voce che copre solo giorni passati resta «la previsione di quegli
anni», che di fretta si può scambiare per «gli anni chiusi», e correggerlo richiederebbe una
condizione in più su una frase che vale anche nei casi normali; e il caso al contrario — «Dal»
portato all'indietro, con la voce che negli anni chiusi **entra** dove prima non c'era — tiene la coda
generica della 204, perché la richiesta era una frase, non tre.

E in quello stesso ramo la coda nuova, letta di fila, suona come una contraddizione: «vale solo su
giorni già passati … negli anni chiusi non vale più niente». Ci si arriva **solo** col periodo
rovesciato, dove il salvataggio è comunque rifiutato, ed è il prezzo di avere una frase sola invece di
quattro.

**Un difetto preesistente trovato scrivendo la prova, dichiarato e non corretto** perché non nasce qui.
Col periodo rovesciato («Dal» dopo «Al») il salvataggio viene rifiutato e **sul disco non cambia
niente**, ma in memoria sì: `leggiVociFisse()` riscrive `window.vociFisse` *prima* che
`salvaModificheVociFisse` controlli le date, e il rifiuto arriva dopo. Finché la schermata non si
ridisegna non si vede; al primo ridisegno — basta cambiare anno con la tendina — a video compare
**3.151,00 € dove sul disco ci sono 4.538,00**. Riaperta l'app torna giusto, e la prova lo verifica
ricaricando davvero la pagina. Misurato anche sulla **v204 pubblicata**, dove allo stesso punto ci si
arriva da «Salva il budget» con le date rovesciate: disco pulito, memoria sporca.

## Versione 204 — il budget dell'anno in corso si imposta quando capita

La 203 aveva una trappola, e l'ha trovata lui: «Se il 1° gennaio mi dimentico di fare il budget per
il 2027 e lo faccio il 2, funziona o devo per forza farlo entro il 1?»

**Non funzionava.** `annoStaccoVoce()` dava «il primo 1° gennaio che deve ancora arrivare»: il 2
gennaio 2027 diventava il 2028, e il budget del 2027 non era più impostabile né dal pannello della
proposta né dalla domanda «da quando vale». Gli restava solo «Era sbagliato: correggi anche gli anni
già passati», che su una voce «sempre» gli rimetteva mano al 2026 — esattamente il guasto da cui
nasce la 201. **Una finestra di un giorno all'anno**, cioè una trappola travestita da funzione.

Ed era una rigidità nostra, non una necessità. Quando gli è stato chiesto «da quando può valere un
importo nuovo» e si è deciso «solo dal 1° gennaio», quello riguardava **da quale data parte** il
nuovo importo, non **entro quando lo può decidere**. Due cose diverse, legate insieme per sbaglio.

**La regola nuova**: si può sempre impostare l'anno in corso, perché sdoppiare al 1° gennaio
dell'anno in corso **congela comunque l'anno chiuso**, che è la cosa da proteggere. Lo stacco è
l'anno in corso finché non è passato oltre la soglia che il pannello usa già
(`REGOLA_BUDGET_PROSSIMO.annoAvanti`, 0,8 → il **19 ottobre**), poi l'anno prossimo: una soglia, un
posto solo. E il paletto di `sdoppiaVoceFissa` non è più «un 1° gennaio già passato» ma **«un anno
già chiuso»** — il primo vietava quello che serve, il secondo vieta quello che fa danno. Il divieto
che conta non si è allentato di un giorno: il budget di un anno chiuso non si tocca, mai, da nessuna
strada.

**Lo stacco si sceglie per voce, non per calendario.** Con la sola regola sopra, una voce nata dentro
l'anno in corso — un abbonamento da marzo 2027 — non era più sdoppiabile affatto: lo stacco proposto
era il 1° gennaio 2027, prima che la voce esistesse, e veniva rifiutato. Nella 203 quella voce si
staccava al 2028. Era una **funzione persa**, non un testo sbagliato, ed è il motivo per cui esiste
`annoStaccoDellaVoce(v)`: parte dalla regola e, se la voce comincia dopo quel 1° gennaio, va al primo
1° gennaio dopo l'inizio della voce. L'uguale conta — una voce nata il 2027-01-01 non si stacca al
2027-01-01, o la vecchia resterebbe con un periodo vuoto.

Misurato a giugno 2027: «sempre» → 2027, nata a marzo 2027 → 2028, gemella di gennaio → 2028, già
sdoppiata al 2028 → 2029, finita nel 2026 → nessuno stacco. In tutti gli sdoppiamenti **gli anni
chiusi non si muovono di un centesimo**: `budgetAnno` e `conguaglioAnno` del 2025 e del 2026, righe
comprese, e il costo di una giornata, identici prima e dopo. Si muove solo l'anno di destinazione.

**Le parole.** A giugno il tasto diceva «Vale dal 1° gennaio 2027», una data nel passato di sei mesi:
letta lì sembra un errore dell'app. Adesso dice **«Vale su tutto il 2027»** — su un tasto si legge
l'effetto, non la meccanica — e il riquadro nomina la sorpresa per prima: il 1° gennaio è già
passato, il nuovo importo vale anche sui giorni già fatti, **il conguaglio dell'anno in corso
cambia**, gli anni chiusi no. Il 1° gennaio stesso il testo nuovo non compare: non c'è nessun giorno
già fatto.

«Su tutto il 2027» però è vero solo se la voce arriva a fine anno, e il primo bivio non guardava
«Al»: con una voce chiusa al 31/08/2027 il tasto prometteva tutto l'anno mentre l'importo nuovo ne
copriva 243 giorni su 365 — `budgetAnno('2027')` 4.149,63 invece dei 4.651 che la frase lasciava
capire, **il 36 % in meno di quello che c'era scritto**. Trovato in revisione, dentro questa versione.
L'etichetta ha adesso **tre forme**, decise in un posto solo da `etichettaStaccoVoce(anno, al)`: «Vale
dal 1° gennaio 2027» quando quel giorno deve ancora arrivare, «Vale su tutto il 2027» quando è
passato e la voce arriva in fondo all'anno, «Vale dal 1° gennaio 2027 al 31/08/2027» quando è passato
e la voce finisce prima. A 320 px l'etichetta lunga **costa zero pixel**, misurato: anche quella corta
va a capo lo stesso.

Una voce che comincia **e** finisce dentro l'anno in corso si prendeva «vale solo su giorni già
passati» mentre le restavano quattro mesi davanti, e il tasto l'accusava di un errore che non c'era:
adesso ha parole sue, e dice anche perché lì il tasto del 1° gennaio non c'è.

E una parola, un significato: **«anni chiusi»** sono quelli protetti, **«giorni già fatti»** quelli
dell'anno che si sta vivendo. Prima la riga sopra la scheda e il riquadro dieci pixel sotto usavano
«già passati» con due significati opposti, uno sotto l'altro.

**Il caso che ha salvato la modifica.** Nel piano il caso «voce tutta dentro l'anno in corso» era
scritto giusto, ma la condizione no: diceva solo «non è ancora finita», dando per buono che senza
stacco la voce cominciasse dentro l'anno. **Dopo il 19 ottobre la premessa cade** — una voce
«sempre» che finisce il 15 dicembre 2027 non ha stacco e non è finita — e si prendeva il testo che
*rassicura* mentre copre anche gli anni chiusi: il danno per cui esiste tutta la funzione. L'ha
trovato lo sviluppatore riprovando il caso al 1° novembre invece di fidarsi del piano. La condizione
adesso dice tutt'e due le cose.

**Quello che in cambio non si fa più in un tocco**, e va saputo: fino alla v203, a giugno, il riquadro
di una voce «sempre» offriva «Vale dal 1° gennaio 2028» — si poteva alzare il prezzo per l'anno
venturo lasciando fermo l'anno in corso. Adesso offre il 2027, che è quello che è stato chiesto. Il
2028 resta raggiungibile in **due passi** (si sdoppia al 2027, poi la gemella offre il 2028) o
scrivendo a mano «Dal» e «Al», strada mai chiusa; e **dal 19 ottobre** in poi il tasto torna a offrire
l'anno venturo da solo, cioè proprio nella stagione in cui il budget dell'anno dopo lo si fa davvero.
Portata al titolare come scelta, con l'alternativa di due tasti quando i due anni sono diversi: **ha
deciso di lasciarla così**, perché un quarto tasto costerebbe una cinquantina di pixel su un riquadro
che a 320 px è già a 534 su uno schermo da 568.

**Conseguenza visibile tutto l'anno**: il pannello della proposta non è più «di fine anno». A marzo
2027 dice «Prepara il budget del 2027 sui conti del 2026» — ed è esattamente quello che lui ha
chiesto. Se il budget l'ha già fatto, tutte le righe dicono «già impostata» e non c'è nessun tasto:
il pannello diventa una fotografia di quello che ha deciso. (La 203 qui sotto dice «a marzo non si
propone niente»: valeva per quella versione, non più per questa.)

Prova: `testStaccoAnnoInCorso.mjs` nuova, **228 controlli**. Il primo è quello che vale da solo
tutta la prova: quattro sdoppiamenti di fila e, dopo ognuno, `conguaglioAnno` del 2025 e del 2026
identico **riga per riga** (budget, maturato, speso, movimenti, differenza, giorni coperti), più
`budgetAnno`, `budgetDelGiorno` e `costoGiornata` di otto giorni sparsi — e gli anni di destinazione
che invece **si muovono**, se no «non cambia niente» sarebbe vero per il motivo sbagliato. Il confine
del 19 ottobre è misurato camminando sui giorni, non dedotto: il 18/10/2027 la quota è 0,79726 e lo
stacco è ancora il 2027, il 19 è 0,8 tonda e passa al 2028 (nel bisestile 2028 ribalta lo stesso
giorno). `testBudgetAnni.mjs` sale a 59 controlli e `testBudgetProposta.mjs` a 186: le cinque
asserzioni che inchiodavano la regola vecchia non sono state cancellate ma **portate sul divieto che
resta** (sdoppiare a un anno chiuso), col verso opposto aggiunto.

Sabotata cinque volte, una per volta, su una copia (`APP=/percorso/copia.html`), col modo accanto al
numero perché i conteggi dipendono da come si sabota: **22** controlli riportando `annoStaccoVoce()`
alla riga della v203, **26** togliendo da `annoStaccoDellaVoce` la riga che guarda `dataInizio`, **10**
rimettendo il paletto di `sdoppiaVoceFissa` su «1° gennaio già passato» (condizione e messaggio; 8
con la sola condizione), **5** togliendo la guardia finale da `voceAncoraInCorso` — che è il caso del
1° novembre — e **2** allentando quella stessa guardia in `&& !!dal`. Gli ultimi due numeri sono
cresciuti da 3 e da 0 per un caso aggiunto in revisione: una voce nata nel **2020** che finisce il
15/12/2027, dove senza la guardia il riquadro direbbe «sta tutta dentro il 2020» di una voce che
copre due anni chiusi. Con la guardia solo allentata, prima, non se ne accorgeva nessuno.

Il ramo «Il 2027 è ancora troppo indietro» nel sommario del pannello **non si vede più**: con lo
stacco nuovo l'anno di partenza è sempre abbastanza avanti. Non è stato tolto — resta come rete, con
un commento che dice perché, nel caso un giorno la soglia cambi.

### La rassicurazione falsa quando cambiano anche le date

Difetto **preesistente** — c'è dalla v201, quindi era già pubblicato — trovato in revisione e corretto
qui con l'autorizzazione del titolare. Se nella **stessa apertura** della scheda cambia la data «Dal»
o «Al» **e** l'importo, il riquadro prometteva «gli anni chiusi non si muovono» e invece si
muovevano: `budgetAnno('2026')` passava da 1.387,00 a 813,20.

**Il numero però è giusto**, ed è il motivo per cui la correzione è solo di parole: dire che
l'assicurazione comincia il 1° giugno 2026 significa che nel 2026 vale sette mesi su dodici, e 813,20
è il conto esatto. Impedire il cambio di data, annullarlo o «congelare» quel numero sarebbe stato
togliere una funzione. Sbagliata era la frase, su esattamente la cosa per cui quel riquadro esiste.

Causa: `sdoppiaVoceFissa` parte da `leggiVociFisse()`, che rilegge i campi delle date e le salva
insieme allo sdoppiamento. Il riquadro ragionava sull'importo e non si accorgeva del periodo.

**È il terzo inganno della stessa famiglia in questa scheda**, e stavolta è stato misurato prima di
scrivere: `applicaSnapshotArchivio` aggiorna la voce in memoria anche a scheda aperta — quello che
`formConDatiNonSalvati()` difende è il *ridisegno*, non la voce — mentre i campi a video restano
quelli battuti. Leggendo `v.dataInizio` l'app avrebbe accusato il titolare di aver cambiato una data
che non aveva toccato. Perciò le date si **fotografano all'apertura**, come l'importo
(`window.dalVocePrima`/`alVocePrima`), e si azzerano nei tre posti dove si azzerano le altre.

Le parole: la coda nuova dice «Hai cambiato anche le date, e le date questi tasti non le decidono:
gli anni chiusi si muovono lo stesso. Rimetti «Dal» e «Al» com'erano». **Non** dice «qualunque tasto
tu prema», che su «Lascia stare» sarebbe falsa nell'istante in cui la si legge: quel tasto non scrive
niente: il periodo cade al salvataggio dopo. E nei due rami dello stacco la rassicurazione cambia
oggetto — «Negli anni chiusi resta 1.387,00 €» invece di «non si muovono» — così a video il verbo
«muoversi» compare **una volta sola**: prima la schermata diceva «gli anni chiusi non si muovono» e
due righe sotto «si muovono lo stesso». Accorciando, il riquadro a 320 px è sceso da 710 px (su uno
schermo da 568: le prime righe non si vedevano) a 534. E nomina l'oggetto — «**l'importo** degli anni
chiusi resta 1.387,00 €» — se no accanto alla coda sembrava contraddirsi: resta l'importo, si muove il
periodo.

Quel riquadro vive dentro **534 px**, e il tetto va difeso a ogni frase. In revisione era stata
chiesta anche la reintroduzione di «e il conguaglio del 2027 cambia», tolta insieme alla promessa
sbagliata: **costa tre righe** a 320 px (534 → 600, e 550 → 616 dalla strada del gesto) e manda i tasti
**fuori dallo schermo**, dove nella versione prima restavano dentro. Un riquadro che chiede una
decisione sui conti e tiene i tasti fuori dallo schermo è peggio di un riquadro che dice una frase in
meno — e quella frase non manca: «vale su tutto il 2027, giorni già fatti compresi» dice già che
l'anno in corso si rifà, la coda dice già cosa succede agli anni chiusi. Scritto nel commento col
costo misurato, perché non lo rimetta qualcuno credendo di correggere una dimenticanza. Anche
l'ordine delle parole è misurato: «L'importo degli anni chiusi resta …» ha **gli stessi caratteri** di
«Negli anni chiusi l'importo resta …» ma va a capo meglio, perché `formatCurrency` scrive `1.387,00 €`
con uno spazio unificatore e lì la riga non si spezza — vale **22 px**, una riga intera.

Prova: `testDateCambiate.mjs` nuova, **170 controlli**, orologio fermo al 15/06/2027 — l'unica data in
cui i quattro rami del testo esistono tutti insieme. Il controllo che vale di più non è la coda nuova
ma la **non-regressione**: con le date ferme i quattro testi sono identici **carattere per carattere**
a quelli della versione prima, letti dalla versione vera e non da una copia di lavoro, perché il caso
di tutti i giorni è «cambio solo una cifra» e doveva restare intatto. `testQuandoVale.mjs` sale a 150.

Sabotata, una riga per volta, su una copia (`APP=/percorso/copia.html`): **20** controlli togliendo la
coda, **24** con `chiusiSiMuovono` sempre falso, **8** leggendo le date dalla voce in memoria invece
che dalla fotografia, **8** togliendo il filtro alla fotografia, **4** rimettendo la sola regex al
posto di `giornoFamigliaValido` — e sono tutti e quattro il 30 febbraio, perché `'abc'` lo prende
anche la regex: è esattamente il buco —, **7** rimettendo il bivio che ignora «Al», **4** rimettendo
«Negli anni chiusi resta …» al posto di «L'importo degli anni chiusi resta …», più quelli che si
accendono di rimbalzo sullo stacco (19 e 11 per le due righe della regola dell'anno).

Quei sette del bivio su «Al» si accendono **solo** qui: su `testStaccoAnnoInCorso` sono **zero**,
perché lì la voce con «Al» dentro l'anno comincia anche dentro l'anno e casca nel ramo senza stacco,
dove l'etichetta non la legge nessuno. È la misura del perché serviva una prova nuova.

**Una prova che muore non misura.** `testDateCambiate.mjs`, lanciata contro la versione pubblicata,
cascava in un `click` non protetto su un tasto che lì non esiste: 30 secondi di attesa, poi morta, e
quattro sezioni non giravano mai — quindi il numero dichiarato non si otteneva. Adesso tutti i tocchi
delle due prove passano da un aiutante che guarda come guarda un dito (esistere, non essere `hidden`,
occupare un rettangolo), **segna il rosso e tira dritto**. Rimisurato: sulla versione prima di tutta
questa storia si accendono **40** controlli, e **15** su quella prima delle correzioni della revisione.

Il difetto è emerso perché una **prova** lo inchiodava invece di scoprirlo: `testQuandoVale.mjs`
controllava che il riquadro promettesse «il conguaglio degli anni già passati non si muove», ma il
suo scenario sposta anche «Dal» — pretendeva la promessa proprio nel caso in cui è falsa, e passava
perché il testo mentiva. Il verde non si guarda, si guarda il rosso: quella riga è diventata rossa
solo correggendo la frase.

**Due silenzi preesistenti, dichiarati e non corretti qui.** Il più grosso: se «Dal» viene portato nel
**futuro** insieme all'importo, il riquadro non compare affatto e gli anni chiusi si muovono lo stesso
— misurato, `budgetAnno('2026')` e `budgetAnno('2025')` da 4.538 a 3.151 — perché la guardia
`voceCopreIlPassato` guarda solo il «Dal» nuovo. Succede **con dati sani**, viene dalla v201 e la
guardia non è stata toccata qui; a coprirlo c'è solo la riga fissa sotto i campi, riscritta in questa
versione. **Corretto nella v205**, che è la sezione qui sopra: la guardia guarda anche la fotografia.
Il secondo, minore:
dopo il 19 ottobre, su una voce senza «Dal» che finisce il 15 dicembre, il ramo scelto è quello giusto
— avverte invece di rassicurare — ma la parola «solo» in «vale solo su giorni già passati» è falsa, le
restano due mesi.

**Difetto preesistente dichiarato e non corretto qui**: a 320 px il terzo tasto del riquadro finisce
sotto la barra di navigazione fissa (`barra-basso`, da 503 px) e ci si arriva scorrendo. Succedeva
già prima e non si risolve accorciando il testo — perché i tre tasti stiano sopra la barra con
`scrollIntoView({block:'center'})` il riquadro dovrebbe stare in 438 px. Il controllo «i tasti stanno
tutti nello schermo» guarda la **finestra**, non la barra: sembra coprirlo e non lo copre, ed è
scritto nel commento della prova perché nessuno ci si fidi.

**La data illeggibile in archivio.** Con una `dataInizio` che non è una data (`'abc'`, per dire) il
campo a video mostra **vuoto**, mentre in archivio c'è ancora `'abc'`: letta così, la coda sarebbe
comparsa a chi ha toccato **solo** l'importo, e «Rimetti «Dal» e «Al» com'erano» non è nemmeno una
cosa che si possa fare. Perciò la fotografia si prende **come la legge il campo** — una data non ISO
si fotografa vuota. Quello che resta, dichiarato: in quel caso la coda non compare e salvando la voce
si prende comunque gli anni chiusi, perché `'abc'` diventa `''`: misurato, `budgetAnno('2026')` passa
da 3.169,00 a 4.556,00. È un **silenzio**, non una bugia — e sulle versioni pubblicate lì c'era la
promessa sbagliata, quindi è comunque meglio di prima. Succede solo con un archivio corrotto, quindi
resta **dichiarato e non corretto**.

**Un caso resta fuori dai 568 px, dichiarato**: ramo con la coda, «Al» dentro l'anno, **dalla sola
strada del gesto**, il riquadro è alto **570 px** e `scrollIntoView` lo centra da −1 a 569. I 20 px in
più sono strutturali — con lo stacco già passato e «Al» dentro l'anno il tasto va su due righe a 320 px
anche con l'etichetta corta — e quello che sborda sono **2 px di imbottitura gialla**, uno sopra e uno
sotto: nessuna parola e nessun bersaglio, i tre tasti stanno tutti dentro lo schermo e l'ultimo
finisce a 556. L'unica leva misurata sarebbe togliere «giorni già fatti compresi», che è la frase per
cui il riquadro esiste: non si tocca.

**Da provare su iPhone** (Playwright è Chromium): l'andata a capo dell'etichetta su due righe su
Safari iOS, e le altezze a 320 px — 534 px il riquadro col testo nuovo dai tasti normali (17 → 551),
550 px dalla strada del **gesto**, dove il terzo tasto dice «Lascia l'importo com'era» e va a capo
(9 → 559). Su iPhone il carattere di sistema è un altro, quindi **i 2 px di imbottitura fuori possono
diventare di più**.

## Versione 203 — il budget dell'anno nuovo, proposto sui conti dell'anno che finisce

Chiesto dal titolare, subito dopo la 201: «Mi piacerebbe che il budget del 2027 lo facessi in
automatico, considerando le spese che ho avuto, dove ho sforato nel 2026, facendo un aumento in
eccesso consono, e dove ho risparmiato lasciare sempre il solito budget che avevo previsto.»

**La regola di aumento l'ha scelta lui**, fra quattro proposte: lo speso arrotondato in su, nessun
margine inventato. Dove ha risparmiato, il budget resta la previsione che c'era — non si abbassa da
solo. Sta tutta in `REGOLA_BUDGET_PROSSIMO` e `regolaAumentoBudget()`, il solo posto dove c'è la
formula: il confronto è sullo **speso dell'anno**, e si arrotonda a 10 € dai 100 in su, all'euro
sotto — una PEC da 60 € l'anno sforata a 62,30 diventa 63 e non 70, perché su una voce così piccola
la decina sarebbe proprio quel margine. Attenzione a non leggerla come una protezione per le voci
mensili piccole: un lavaggio da 25 € al mese fa 300 € l'anno, quindi sta sopra la soglia e va alla
decina come le altre. Mai verso il basso: una voce «al giorno» portata a 10,69 fa 3.901,85 all'anno,
un filo sopra i 3.900 spesi, non sotto.

Lo speso viene da `conguaglioAnno()`, che è letteralmente «di quanto ho sforato rispetto alle mie
previsioni»: una regola, un posto solo. Non da `annoDellaVoce().pagato`, che conterebbe anche
pagamenti non coperti dal budget in quella data.

**Niente si salva da solo.** Un pieghevole dentro la scheda del budget, chiuso di suo, con per ogni
voce previsto 2026, speso 2026 e la cifra proposta già scritta nel campo e modificabile; in cima i
due totali, in fondo il tasto che dice quante voci cambierà. Si scrive solo quando lo preme lui, e
passando da `sdoppiaVoceFissa()` della 201: nessuna strada nuova per toccare il budget.

**Dove non si propone, si dice.** Undici motivi, ognuno con la sua frase: mai registrata, attiva solo
in parte dell'anno (mezzo anno di spese contro un budget di dodici mesi non si confrontano), già
impostata per l'anno nuovo, chiusa dal titolare, sforo sotto l'euro, anno non abbastanza avanti. A
marzo non si propone niente. Le voci a consumo (carburante, lavaggio) hanno parole loro: lì lo sforo
è una previsione, non un prezzo già deciso come per l'assicurazione o il bollo.

**L'avvertenza che non si poteva nascondere.** Per l'anno in corso il conguaglio ferma i movimenti a
oggi: una rata già registrata con data 30 dicembre non è nello speso, e la proposta per quella voce
esce più bassa del vero. Il pannello lo scrive in chiaro, con numero e importo, e consiglia di rifare
il conto il 1° gennaio. Lavora sull'anno dello stacco e non su quello attivo, quindi **il 1° gennaio
2027 la proposta è ancora «2026 → 2027»**, con dentro le spese di fine dicembre e senza avvertenza.

**Tre trappole, tutte chiuse.** I campi hanno id propri (`bp-imp-…`): con quelli della scheda delle
voci, `leggiVociFisse()` li avrebbe riletti e scritti sulla voce del 2026 — il budget dell'anno
chiuso cambiato di nascosto, cioè il guasto che la 201 ha corretto. Con una scheda di voce aperta il
tasto rifiuta e lo dice, invece di pestarsi i piedi con la domanda «da quando vale». E gli importi si
leggono tutti prima del primo sdoppiamento, perché il primo ridisegno porta via il pannello. Una
cifra illeggibile ferma tutto prima di scrivere, così non resta mezza proposta dentro.

Corretto in prova un difetto del conto: su una voce il cui arrotondamento ridà la cifra di adesso, il
totale «con la proposta» contava un euro di aumento su una voce che non si tocca — e poi calava da
solo al primo tasto battuto in un campo, perché l'anteprima rifà la somma dalle righe. Due totali
diversi per la stessa proposta sulla stessa schermata, ed è il numero su cui si decide.

**Il numero a video è il budget che nascerà.** Dopo la revisione: la riga e il totale mostravano il
*bersaglio* del conto (3.900) e non quello che la gemella varrà davvero (3.901,85, perché la rata si
arrotonda in su al centesimo e 10,69 × 365 fa qualcosa in più). Adesso mostrano la seconda cifra, e
l'anteprima usa **la stessa formula prima e dopo** — la rata per le volte che entra nell'anno nuovo —
quindi niente salto al primo tasto battuto, e il totale «con la proposta» è, al centesimo, il
`budgetAnno()` che si troverà dopo aver applicato. Le volte si contano sull'anno **nuovo**
(`volteInUnAnno`): chiudendo un bisestile, ricavare la rata dai 366 giorni dell'anno che finisce
avrebbe fatto atterrare la gemella *sotto* lo speso, e «mai verso il basso» sarebbe saltata proprio
lì. Due messaggi più onesti: con una cifra da correggere il tasto dice «Correggi la cifra di …»
invece di promettere un'applicazione che rifiuterebbe, e se una voce entra nella proposta dopo che il
pannello è stato disegnato — pannello aperto il 31 dicembre alle 23:59, tasto toccato dopo
mezzanotte: l'anno si chiude, una spesa del 30 entra nello speso e una voce passa da «sforo minimo»
ad «aumento» senza avere un campo — dice che la schermata non è più aggiornata, invece di accusarlo
di aver scritto male una cifra che non ha mai scritto. È l'unica notte dell'anno in cui questa
schermata si usa davvero.

Prova: `testBudgetProposta.mjs` (182 controlli), e `testBudgetAnni.mjs` agganciata al `<summary>` del
pieghevole invece che al testo di tutto il blocco — una frase nuova che citasse quel titolo la
dirottava, e quattro controlli diventavano rossi per niente. Sabotata rimettendo a mano i difetti in
una copia dell'app (`APP=/percorso/copia.html`): i campi chiamati come quelli della scheda accendono
i controlli che contano — il conguaglio del 2026 che si muove, `budgetAnno` del 2026 che cambia,
nessuna gemella nata — e si accendono anche togliendo il controllo della scheda aperta,
l'arrotondamento girato verso il basso, il taglio dell'anno corto, la rata ricavata dai giorni
dell'anno che finisce e il messaggio della notte di Capodanno. I conteggi esatti dipendono da come si
sabota, e stanno accanto a ciascuno nella tabella di `prove/LEGGIMI.md`. Il pannello nasce chiuso,
quindi `sbordo.mjs` e `testScuro.mjs` non lo incontrano mai: le misure a 320, 390 e 1280 px, campi a
16 px e contrasto al buio su tutte e 104 le scritte, stanno lì dentro.

## Versione 202 — scegliendo un giorno dell'anno scorso l'app ci va

Segnalato dal titolare: nella scheda Giornate, scegliendo un giorno dell'anno precedente il giorno
«si azzera e va in anno corrente totale». Riprodotto, e c'era dalla versione 166.

L'app lavora su **un anno di esercizio alla volta** — le tasse si calcolano per anno solare, quindi
sommare più anni darebbe numeri falsi. Ma scegliendo un giorno di un altro anno, invece di seguirlo
in quell'anno `giornoGiornate()` **buttava via il giorno** e lasciava il totale dell'anno in corso.
Il tasto «Oggi» aveva già la regola giusta — prima cambia anno, poi va al giorno — e adesso quella
regola sta in un posto solo, `seguiAnnoDelGiorno()`, che la usano il campo della data, le frecce ‹ ›,
il tasto «Oggi» e il tasto «Apri nelle giornate» del Calendario. `giornoGiornate()` resta com'era,
come rete di sicurezza: un giorno di un altro anno rimasto su disco da una versione vecchia continua
a spegnersi all'avvio.

**Nelle Spese era peggio.** Lì il giorno non si azzerava nemmeno: restava scritto nel campo, ma
l'elenco è filtrato per anno di esercizio e usciva **vuoto**. L'app diceva «15 giugno 2025: niente»
mentre il pieno di quel giorno era nell'archivio. Stessa correzione.

**Un anno in cui non c'è niente registrato non si apre**, e lo dice: «Nel 2023 non c'è niente
registrato: non c'è un anno da aprire.» (Basta una spesa perché l'anno esista: la pastiglia si
costruisce su corse, spese e turni.) Seguirlo comunque sarebbe stato un vicolo cieco: la pastiglia
dell'anno è un elenco costruito sugli anni con dati, quindi avrebbe mostrato un anno diverso da
quello attivo e senza una voce da cui uscire — si resterebbe incastrati, con l'unica via d'uscita
il tasto «Oggi».

Cercata la stessa trappola dappertutto. Le strade che buttavano via una scelta erano **quattro**:
il campo della data e le frecce ‹ › delle Giornate, le stesse nelle Spese, e - trovato dalla
revisione - il tasto «Apri nelle giornate» del pannello del Calendario, che è proprio la strada
descritta dal titolare (il calendario sfoglia i mesi senza badare all'anno, quindi di lì si arriva
davvero al giugno dell'anno scorso). Passano tutte e quattro dalla stessa regola. Restano due
casi di famiglia diversa, **che non falsano nessun numero** e sono lasciati come sono: nell'Andamento
e nel Calendario, guardando un giorno o un mese di un altro anno i dati a video sono quelli veri di
quel giorno, solo il titolo e la pastiglia restano sull'anno di esercizio. Tirare l'anno di esercizio
a ogni tocco su una barra del grafico è una decisione da prendere apposta, non di straforo.

Prova: `testGiornoAltroAnno.mjs` (57 controlli in 9 sezioni, tutti dai tasti veri: il campo della
data si compila, le frecce, il tasto «Oggi», il tasto del Calendario e le caselle dei giorni si
premono). Sabotata rimettendo il difetto della v201: se ne accendono **31**, e restano verdi le tre
sezioni che il difetto non tocca — la partenza su oggi, il tasto «Oggi» e la rete di sicurezza.
Rimettendo soltanto il difetto del tasto del Calendario se ne accendono **6**, tutti nella sua
sezione (il settimo che si vede è la frase del messaggio, cambiata insieme).

## Versione 201 — il budget del 2027 non riscrive quello del 2026

Impostando il budget del 2027 a partire da quello del 2026 — alzare le voci dove si era sforato —
cambiava **anche il budget del 2026**: il conguaglio di un anno chiuso, cioè lo storico di quanto si
era sforato rispetto alle previsioni, si spostava sotto i piedi. Il titolare ha dovuto rimettere a
mano gli importi del 2026.

**Il budget per anno c'era già a metà, nei dati.** Ogni voce ha un «dal» e un «al», e il conto della
previsione li rispetta: una voce vale solo nel suo periodo. Mancava che cambiare l'importo
*chiudesse* la voce invece di riscriverla. Adesso la voce del 2026 finisce il 31 dicembre con il suo
importo e una **gemella** comincia il 1° gennaio con quello nuovo. Stesso nome, obbligatoriamente:
una spesa si aggancia al budget dal nome, e chiamarla «Assicurazione 2027» scollegherebbe tutte le
spese dell'anno. Nessun campo nuovo, nessuna migrazione, nessun cambio di formato: un backup vecchio
rientra identico, e all'aggiornamento le voci esistenti restano «sempre» com'erano.

**Il grosso del lavoro non è lo sdoppiamento.** Due voci con lo stesso nome l'app le rifiutava, e
sette punti cercavano le voci *per nome*: indice delle voci, voce di un movimento, indice dei
pagamenti, conguaglio, scadenze dal budget, menu delle categorie di spesa, spese orfane. Adesso
guardano anche il periodo, e il controllo dei doppioni vieta i periodi **sovrapposti** invece dei
nomi uguali. Senza quei sette, una spesa del 2027 non avrebbe trovato la sua voce e sarebbe stata
contata due volte: è il difetto della versione 139, 8,63 €/giorno diventati 18,01.

**La domanda.** Cambiando un importo su una voce che copre giorni già passati compare un riquadro
con i numeri in chiaro e tre tasti: «Vale dal 1° gennaio 2027» (sdoppia, il passato resta fermo),
«Era sbagliato: correggi anche gli anni già passati» (il comportamento di prima, per un errore di
battitura) e «Lascia stare». Finché non si risponde non si salva niente. Passano dalla domanda tutte
e sei le strade che salvavano: «Fatto», «Salva il budget», la matita di un'altra voce, «+ Inserisci
una voce», il cestino, «Aggiungi» di una proposta — le ultime quattro salvavano l'importo di
straforo, e la prima è il gesto di tutti i giorni. Da lì il gesto si fa comunque, qualunque cosa si
risponda: i tre tasti parlano solo dell'importo.

Nel budget si vedono solo le voci che toccano l'anno mostrato, le altre in un pieghevole «Voci di
altri anni»; il periodo scrive l'anno quando non è quello mostrato, così «fino al 31/12/2026» dice a
colpo d'occhio che quella voce è storia chiusa.

Corretti per strada due difetti che c'erano già: una voce chiusa continuava ad annunciare la sua
scadenza negli anni in cui non valeva più, e aggiungendo una voce subito dopo averne aperta un'altra
l'app ricordava ancora il nome di quella di prima, e poteva riagganciare le spese alla voce
sbagliata.

**Un dispositivo fermo alla 200.** Misurato, non previsto: caricata la 200 con le gemelle in
archivio, la previsione dei due anni è giusta, ma **lo speso dell'anno nuovo gli sparisce dal
conguaglio** e quel pagamento gli pesa due volte sulla giornata, perché non riconosce la voce come
copertura. Vede anche la voce doppia in elenco e si rifiuta di salvare il budget. Quindi:
**aggiornare iPhone e Mac prima di usare la funzione.**

L'anno chiuso invece gli resta giusto al centesimo, ma solo per via di come nasce lo slug della
gemella, che **prolunga** quello di prima (`assic-auto` → `assic-auto-2027`) senza mai accorciare la
radice. La 200 sceglie la prima voce con quel nome nell'ordine dei documenti, cioè per slug
crescente: così la vecchia viene sempre prima. Costruendolo dal nome e troncandolo — come faceva la
prima stesura — per ogni voce con lo slug lungo la gemella finiva **davanti**
(`assicurazione-infor-2027` < `assicurazione-infortuni`, perché `-` viene prima di `t`), e sulla 200
il 2026 diceva «speso 0,00» su un budget di 1.387 mentre la giornata di marzo passava da **3,80 a
48,54 €**: la stessa rata contata due volte, nell'anno chiuso. Cioè il guasto da cui nasce questa
versione, su un Mac non aggiornato.

**Altre scelte dichiarate.** Lo stacco è solo al 1° gennaio: dentro un anno solare una voce copre o
tutto o niente, e il conguaglio resta leggibile. Dal 2 gennaio, per cambiare il budget dell'anno in
corso restano «Era sbagliato…» o aspettare l'anno dopo. Resta fuori, per una versione sua, la
proposta automatica del budget dell'anno nuovo a partire dallo speso dell'anno che finisce. Dettagli
noti e non inseguiti: rinominare *e* cambiare l'importo nello stesso giro quando esistono già altre
gemelle allinea il nome solo sulle due di quel giro; scrivendo una data di fine *e* alzando l'importo
nello stesso giro il tasto «Vale dal 1° gennaio» compare ma viene poi rifiutato, spiegando perché;
lasciando la scheda aperta e cambiando scheda i ridisegni dal Cloud restano rimandati fino al gesto
seguente (i dati sono già salvati, non si perde niente).

Da provare su iPhone (Playwright è Chromium): che VoiceOver legga il riquadro quando compare, e che
con la tastiera aperta i tre tasti restino sotto il pollice.

Prove: `testBudgetAnni.mjs` (58 controlli) e `testQuandoVale.mjs` (145) nuove, `testBudgetCompatto.mjs`
adattata. Sullo stesso archivio, prima e dopo, nessuna differenza su conguaglio, budget dell'anno,
costo della giornata, budget del giorno, scadenze, menu delle spese e spese orfane. Le prove sono
state sabotate per vedere se se ne accorgono: rimettendo il difetto si accendono 77 controlli, 10 e 7.

## «Ripeti» dice cosa ha sentito (l'app resta alla 200)

Con «14,50» detto a Siri il comando chiedeva di ripetere senza dire perché: la dettatura può
scrivere «14 50», che può essere anche un ripensamento. `NuovaCorsa.js` ora ripete le parole
ricevute e, con due numeri staccati, dice come dirlo («14 euro e 50»). Continua a non scegliere lui.
Se manca solo il pagamento tiene la cifra per due minuti, e basta rispondere «POS»: Siri smette di
ascoltare alla prima pausa, e «150 €» arrivava da solo. Prova: `testNuovaCorsa.mjs`.

## Versione 200 — le corse passano anche a letture finite, e se ne usano meno

Il 22 dicembre le corse dette a Siri restavano «In attesa»: le 50.000 letture gratuite erano
finite alle 11:31, e nei giorni prima il progetto ne usava 100-150 mila (387 mila il 21). Due cose.

**La corsa si scrive lo stesso.** `NuovaCorsa.js` leggeva i turni prima di scrivere, e a quel
rifiuto si fermava. Letture e scritture hanno conteggi separati: adesso usa i turni letti l'ultima
volta e scrive, dicendolo («turni non controllati»). Aspetta solo se di notte non sa se il turno di
ieri è ancora aperto, o se la giornata risultava di riposo: una corsa sul giorno sbagliato è un
errore nei conti.

**L'app legge molto meno.** L'archivio intero si rilegge una volta a settimana (era ogni giorno, su
ogni dispositivo), i due mesi una volta al giorno (era ogni tre ore), poi si ascoltano otto giorni.
Per non restare indietro, oltre al numero delle righe vecchie il server somma gli importi e le ore:
un incasso vecchio corretto su un altro dispositivo si vede da lì. Limite dichiarato: se di una riga
vecchia cambia altro (data, tipo, categoria, pagamento, km), qui si sa entro una settimana (entro un
giorno, se è di questo mese o dello scorso), o subito col tasto «Rileggi tutto dal Cloud». Il foglio
per il commercialista non aspetta: aprendolo si rilegge tutto, se l'ultima volta è di oltre un giorno fa.

Nella scheda Cloud ogni dispositivo dice quante righe ha letto oggi, e di cosa: la console di
Firebase dà solo il totale. Prove: `testLettureCloud.mjs`, `testNuovaCorsa.mjs`.

## Il widget riprova presto (l'app resta alla 199)

Il 22 dicembre il widget dell'iPhone aveva letto alle 9:28 e alle 11:13 era fermo «fino alle
09:00» del giorno dopo: prendeva qualunque 429 del Cloud per la fine delle letture del giorno.
Ora riprova dopo un quarto d'ora, mezz'ora, poi ogni ora, e non oltre la ripartenza. Una
richiesta rifiutata non costa letture. Il fermo lungo scritto dalla versione di prima non vale più.

Nuovo il tasto **↻ Aggiorna** (misura media), che apre Scriptable e rilegge subito; da un comando
rapido lo script risponde con i numeri in una frase. Prova: `testWidgetIphone.mjs`.

## La corsa detta in una frase (l'app resta alla 199)

Con Siri il comando «Nuova corsa» faceva tre domande e leggeva tutto l'elenco dei pagamenti, e
chi non diceva la tratta annullava la corsa. Ora la domanda è una: «ventitré e cinquanta POS».

- `NuovaCorsa.js` legge la frase: incasso (in cifre o in lettere, anche «23:50» come lo scrive
  la dettatura), pagamento (anche storpiato: «satis pay», «ui taxi»), tratta se c'è. Senza
  tratta, o con «nessuna tratta», la corsa prende il numero in sequenza.
- **Nel dubbio non salva**: il pagamento vale solo attaccato all'incasso; «23 50», «23 e 5»,
  «20, anzi 25», nessun pagamento o due pagamenti fanno rispondere «Ripeti: …», e il comando può
  rifare la domanda.
- Il testo su tre righe dei comandi già fatti vale ancora.

**Prova**: `testNuovaCorsa.mjs`, con oltre cento frasi. Come Siri scrive davvero le
parole si vede solo sul telefono.

## L'app legge poco dal Cloud (versione 199)

Il 22 dicembre, il giorno dopo la 198, le 50.000 letture gratuite erano di nuovo finite prima
delle 8 del mattino. I widget ormai leggono poco: restava l'app. La copia di Firestore vive in
memoria, quindi **a ogni apertura da zero si rileggevano tutte le corse e tutti i turni**, una
lettura per riga, su ogni dispositivo; e iOS chiude spesso le app in secondo piano.

- **L'archivio intero si legge una volta al giorno** per dispositivo. Nelle altre aperture si
  ascoltano gli ultimi otto giorni, e ogni tre ore dal primo del mese scorso.
- **Un elenco parziale non cancella niente.** Se manca una riga recente si chiede al Cloud
  quel documento: può essere stato tolto, oppure spostato a una data vecchia.
- **Le righe vecchie si contano** (una lettura ogni mille): se il numero non è quello del
  telefono si rilegge tutto. Si fa all'apertura e, ad app aperta, ogni ora.
- **Il limite**: una riga vecchia *corretta* su un altro dispositivo, senza che cambi il numero,
  arriva con la lettura del giorno dopo. Prima di stampare un mese vecchio appena corretto
  altrove: `Gestione → Backup e impostazioni` → **Rileggi tutto dal Cloud**.
- **Correggere una riga vecchia** chiede prima al Cloud com'è adesso e cambia solo i campi
  toccati, così non rimette sopra un importo già corretto dal Mac. Senza campo si salva com'è.
- Primo accesso, altro account, telefono vuoto, disco pieno e rientro dopo un'uscita leggono
  tutto, come prima.

Non cambiano regole, configurazione, versione di Firebase, percorsi, formato dei dati e backup.
Di nuovo c'è solo un appunto del telefono, `taxi_letture_cloud` (quando ha letto l'ultima volta).

**Prove**: `testLettureCloud.mjs`, col Cloud finto che ora conta le letture: con 410 righe una
riapertura passa da oltre 410 letture a 17. Il numero vero si vede solo dalla console Firebase.

## La corsa dal comando rapido (l'app resta alla 198)

Il titolare voleva registrare una corsa da Comandi Rapidi di Apple: incasso, pagamento e
tratta, senza aprire TaxiManager. Un comando rapido non può scrivere nell'archivio di una PWA;
Scriptable, che c'è già per il widget, può scrivere sul Cloud. Il programma è
`widget-iphone/NuovaCorsa.js`, le istruzioni in `widget-iphone/COMANDO-RAPIDO.md`.
`index.html` e `sw.js` non cambiano, quindi il numero di versione resta quello.

- **Crea e basta**: ogni corsa è un documento nuovo in `taxi_records`, con gli stessi campi
  del tasto veloce. Mai una modifica o una cancellazione. Regole, percorso e formato dei dati
  non cambiano.
- **La stessa giornata dell'app**: turno di notte, capodanno, giorni di riposo.
- **Sopra i 300 €** serve ripetere il comando; un importo che si legge in due modi si rifiuta.
- **Senza campo** la corsa resta sul telefono e parte la volta dopo, con la sua ora e un
  identificativo fissato all'inizio: anche se si perde solo la risposta non nasce un doppione.
- **Fuori turno** salva e lo dice: il blocco del registro serve contro i tocchi per sbaglio, e
  tre domande con risposta non lo sono.

**Prove**: `testNuovaCorsa.mjs`, che confronta la riga creata con quella scritta da
`corsaLampo()` nella pagina vera. Scriptable e Firestore sono imitati: il giro sull'iPhone lo
prova il titolare con una corsa da 1 €.

## I widget leggono poco (versione 198)

La sera stessa della 197 il widget sull'iPhone diceva «Cloud non raggiungibile». Non era il
widget: Firestore rispondeva `429 Quota exceeded` a tutto il progetto. Il piano gratuito di
Firebase dà **50.000 letture al giorno** per tutto il progetto, cioè app su iPhone, Android e
Mac più i widget, e ogni documento letto è una lettura. Il conteggio riparte a mezzanotte
della California, le 9 in Italia. Quel giorno l'app era stata aperta e riaperta molte volte
per le prove di Android, e ogni apertura rilegge tutti gli archivi. In più i due widget
rileggevano a ogni giro tutte le corse della settimana: ogni 15 minuti quello dell'iPhone,
ogni 30 quello di Android. A fine settimana fanno circa 15.000 letture al giorno insieme.

I widget ora leggono poco: sotto le 2.000 letture al giorno in due.
- **I giorni passati della settimana** si sommano una volta e si ricordano sul telefono.
  A ogni giro si legge solo la giornata (`data == giornata`); il lunedì la settimana è la
  giornata. I giorni passati si rileggono dopo 6 ore, quando cambia la giornata, aprendo lo
  script in Scriptable o toccando ↻ su Android. Nelle prime 3 ore della giornata si
  rileggono ogni ora, perché le ultime corse di ieri possono arrivare sul Cloud più tardi
  (telefono senza campo in taxi).
- **Meno giri:** ogni quarto d'ora a turno in corso, ogni ora fuori turno. L'iPhone non
  rilegge se l'ultima lettura ha meno di 10 minuti.
- **Con il Cloud al limite** (429 / `RESOURCE_EXHAUSTED`) restano i numeri di prima con
  «Cloud fermo fino alle 09:00», e fino alla ripartenza non si chiede niente. Appena una
  lettura riesce il limite si dimentica; un limite lontano più di 25 ore (orologio
  sbagliato) non si prende per buono. Senza numeri
  il widget dice «Cloud al limite di oggi: riparte alle 09:00». Un 429 sul gettone non fa più
  dire «Codice da rifare».
- Android 1.0.5 fa lo stesso (repository `TaxiManager-Android`).

L'app non cambia (solo il numero di versione): il modo in cui rilegge gli archivi è un
lavoro a parte, che tocca la sincronizzazione e va deciso con il titolare. Per chi vuole che
il Cloud non si fermi mai c'è anche il piano a consumo di Firebase, che si sceglie dalla
console.

`prove/testWidgetIphone.mjs` ora ha 97 controlli. Il Cloud imitato applica i filtri come
Firestore e conta le letture. Si prova:
- la prima lettura della settimana intera, poi solo la giornata con gli stessi numeri;
- il riposo di 10 minuti;
- la corsa nuova vista subito e la correzione di un giorno passato vista dopo 6 ore o
  aprendo a mano;
- il lunedì;
- il ridisegno a 15 o 60 minuti;
- il limite con ripartenza alle 09:02 e nessuna domanda fino ad allora, e il limite sul
  gettone;
- l'ora di ripartenza d'inverno, d'estate e a marzo (alle 8).

Su Android, `ContiTest` e la nuova `AggiornatoreTest` (24 prove in tutto).

## Il widget per iPhone, con Scriptable (versione 197)

Il titolare voleva corse e incasso sulla schermata Home anche dell'iPhone. Un'app vera per
iPhone chiede l'account sviluppatore di Apple (99 € l'anno); la strada gratuita è l'app
**Scriptable**, che fa widget con un programma JavaScript. Il programma è
`widget-iphone/TaxiManager.js`, le istruzioni sono in `widget-iphone/LEGGIMI.md`.

- **Il collegamento.** Scriptable non può fare l'accesso con Google (Google blocca le finestre
  dentro le app). In TaxiManager, scheda Cloud, da entrati e **solo su iPhone**, c'è un
  blocco «Widget per la schermata Home». Il tasto «Copia il codice per il widget iPhone» mette
  negli appunti un codice `TMW1.…`, che contiene la chiave pubblica del progetto,
  l'identificativo e il gettone di rinnovo dell'accesso. Se il telefono rifiuta gli appunti,
  il codice compare in un campo da copiare a mano. Il codice non si salva da nessuna parte
  nell'app.
- **Il widget legge soltanto.** Con il gettone chiede a Firebase un permesso di un'ora e fa
  due «runQuery» (turni da ieri, movimenti della settimana) sullo stesso percorso dell'app.
  Valgono le regole di Firestore di sempre. Nessuna scrittura.
- **I conti sono quelli dell'app, ricopiati:** corse = righe ENTRATA, importi come
  `parseFloat`, giornata di lavoro (notte, Capodanno, pausa dello Spezzato, ore scritte a
  mano, cambio d'ora), settimana da lunedì.
- **Il widget:** misura piccola, media e schermata di blocco. Si aggiorna ogni 15-30 minuti
  circa e mostra l'ora dell'ultima lettura. Senza rete tiene i numeri di prima; con il codice
  rifiutato li toglie. Gli importi si nascondono con gli asterischi, per tutti o per un widget
  solo.

Il codice è una chiave dell'account: lo dice il blocco in rosso, lo ripetono il widget e le
istruzioni. Il percorso dei dati, le regole di Firestore, Firebase e i dati non cambiano.
`prove/testWidgetIphone.mjs` (nuova, 70 controlli):
- la giornata del widget confrontata con `giornoDiLavoroAdesso()` della pagina vera in 9 casi
  (anche con i turni nell'ordine in cui li manda Firestore), e corse e incasso con la scheda
  «Oggi»;
- il widget con Scriptable e il Cloud imitati: solo letture, gettone riusato e rinnovato,
  rete giù, codice e accesso rifiutati, chiave limitata, «nascondi», misura piccola e media,
  schermata di blocco;
- il tasto, che c'è solo su iPhone e da entrati, con appunti e campo a mano, a 320 e 390
  punti, chiaro e scuro.

Scriptable vero non gira qui: il widget va guardato sul telefono.

## L'app per Android un po' più stretta (versione 196)

Da dicembre 2026 c'è anche **TaxiManager per Android** (repository `TaxiManager-Android`):
un'app che apre questo sito a tutto schermo con Chrome (stessi dati, stessa versione) e
aggiunge il widget con corse e incasso sulla schermata Home. Il file di verifica che toglie
la barra dell'indirizzo sta nel repository `peps71.github.io`, ramo `sito`.

Il titolare, guardando l'app sul Samsung: «si può compattare un po' la videata?». Solo su
Android, un po' tutto.

- In testa alla pagina un copione riconosce l'app: telefono **Android** e pagina aperta
  **a tutto schermo** (`display-mode: standalone`) o arrivata dall'app (referrer
  `android-app://io.github.peps71.taximanager`). Lo segna come `data-app="android"` e se
  lo ricorda per la sessione (`sessionStorage`, chiave nuova `taxi_app_android`), perché
  dopo un ricaricamento il referrer si perde.
- Lì, sotto i 768 punti, si stringono **gli spazi**: margini dello schermo, spazio fra i
  riquadri, imbottiture delle schede, tasti dei pagamenti (da 56 a 46 punti, sopra i 44 del
  dito), la cifra dell'incasso. **Le scritte restano della stessa misura.** Sul Samsung la
  schermata «Oggi» guadagna circa 100 punti: «Aggiungi spesa» sale e il registro comincia
  prima.

Sull'iPhone non cambia niente, nemmeno installato sulla Home, perché il copione guarda prima
se il telefono è Android. Anche Chrome su Android usato come browser normale resta com'era.
Vale solo a schermo: il foglio per il commercialista stampato dall'app resta quello di
sempre (l'aveva notato la revisione: un A4 è largo meno di 768 punti). Nessun dato, archivio o
impostazione cambia.
`prove/testAppAndroid.mjs` (nuova, 43 controlli): iPhone, iPhone a tutto schermo, Android nel
browser (anche ricaricato) e Android dall'app a 320 e 412 punti, chiaro e scuro, con le altre
schede, il fondo della pagina sopra la barra e la stampa. Lo standalone dell'app è
imitato, perché Chromium non è la Chrome della Trusted Web Activity: va guardato sul
telefono.

## Nel calendario il giorno aperto si vede (versione 195)

Il titolare: per segnare un turno tocca il giorno, ma non era chiaro se il giorno fosse
aperto o no, e doveva scorrere in fondo per vederlo. Il giorno aperto aveva un anello
grigio scuro che **al buio diventava invisibile** (#453f36 sul fondo scuro), e su oggi lo
copriva l'anello giallo.

- Il giorno aperto ha un **contorno spesso** del colore dei titoli (nero di giorno, chiaro
  di notte), staccato dalla casella e un poco più grande; su oggi resta anche il giallo.
- Finché un giorno è aperto **gli altri si spengono**: si vede a colpo d'occhio quale si
  sta compilando. Spostando un turno no, perché lì si sceglie fra tutti.
- **Subito sotto la griglia** una riga dice «Martedì 15 è aperto: scegli il turno qui
  sotto ↓» e, toccata, porta alla scheda; sotto, «Tocca di nuovo il giorno per chiuderlo».
  Senza giorni aperti dice «Tocca un giorno per segnarci il turno».

Ogni giorno si può compilare come prima: cambia solo quanto si vede quale è aperto.
La revisione aveva visto che l'ombra del contorno cancellava l'anello giallo di oggi (sono
tutti e due ombre CSS): ora si sommano, e la prova guarda il giallo disegnato, non solo la
classe. Le due righe nuove e i giorni spenti non vanno in stampa. Su iPhone con iOS più
vecchio del 16.4 il contorno ha gli angoli squadrati invece che arrotondati: solo estetica.
`prove/testGiornoAperto.mjs` (nuova, 126 controlli) a 320, 390 e 1280 punti, chiaro e scuro.

## Anche il mese migliore e peggiore solo a mese chiuso (versione 194)

Su richiesta del titolare, la stessa regola della v193 per le giornate vale anche per i
mesi: in «Andamento → anno» e nel foglio di fine anno il **mese in corso non gareggia** per il
migliore e il peggiore. A metà dicembre, con quindici giorni di incassi, risultava «il mese
peggiore dell'anno». Adesso entra a mese chiuso, cioè quando è finita la sua ultima
giornata: la notte del 30 novembre tiene aperto novembre fino alle 6 del 1° dicembre.

- Sotto i riquadri, solo a video, «I mesi non ancora finiti entrano a mese chiuso»; se non
  c'è ancora nessun mese chiuso lo dice il riquadro.
- La **media del mese** resta calcolata su tutti i mesi lavorati, come prima: è un'altra
  cosa dalla gara. Incassi, spese e tasse non cambiano.

`prove/testRecordGiornate.mjs` ha 12 controlli in più: dicembre a metà, dicembre visto il
2 gennaio, la notte di fine mese alle 3 e alle 7, un anno con il solo mese in corso.

## Giornata migliore e peggiore solo a turno finito, e niente anno prossimo nel confronto (versione 193)

Dalla verifica della v192 e da una richiesta del titolare. Riguarda «Andamento → anno» e il
foglio di fine anno che si stampa; incassi, spese e tasse non cambiano di un centesimo.

- **Giornata migliore e peggiore solo fra le giornate finite.** Alle 10 del mattino la
  giornata di oggi, con due corse, risultava «la peggiore dell'anno». Adesso entra quando il
  turno è chiuso: all'orario di fine, oppure prima se le ore scritte a mano sono già passate
  (la stessa regola del €/h dal vivo). La notte cominciata ieri sera entra alla sua fine.
  Se oggi non c'è nessun turno registrato si aspetta domani, perché non si sa quando smetti.
  Sotto i riquadri, solo a video, lo dice «Le giornate non ancora finite entrano a turno
  chiuso»; se non ce n'è ancora nessuna finita, lo dice il riquadro. Un incasso battuto con
  una data che deve ancora venire resta fuori allo stesso modo (la revisione aveva visto che
  la prima stesura parlava di «oggi» anche lì).
- **Due turni nello stesso giorno.** Il riquadro prendeva solo l'ultimo turno: «Mattina» da
  6 ore e «Notte» da 4 con 30 € scrivevano «Notte · 7,50 €/ora». Adesso le ore sono la
  somma e i turni sono tutti: «Mattina + Notte · 3,00 €/ora».
- **Gli anni a confronto si fermano all'anno in corso.** Bastava un turno già segnato a
  gennaio, o una spesa già datata 2027, perché comparisse «2027 · 0,00 € · ▼ -100,0% sul
  2026», in rosso: un crollo inventato, anche sul foglio stampato. Il 2027 resta fra gli
  anni da aprire, e lì si trovano il turno e la spesa.

`prove/testRecordGiornate.mjs` (nuova, 55 controlli) prova tutti questi casi a ore diverse,
e l'elenco degli anni a 320, 390 e 1280 punti, chiaro e scuro. `testRendimento.mjs`
conferma che su un anno senza giornate aperte le cifre sono identiche a quelle della v175.

## Due turni nello stesso giorno contavano l'incasso due volte (versione 192)

Trovato dalla revisione della v191, corretto su richiesta del titolare.

Nella tabella «per tipo di turno» a ogni turno di una giornata veniva sommato l'incasso
**intero** di quel giorno. Con due turni registrati lo stesso giorno — la mattina e poi la
notte — e 100 € incassati, tutti e due i turni si prendevano 100 €: la colonna «€ a giornata»
risultava gonfia e la somma dei turni valeva più della giornata. Su un archivio di prova
diceva **2.640 € contro 2.010 € veri**, 630 € di troppo.

Era così da sempre. Ma stava in una scheda che non si stampava: dalla v191 quella tabella è
dentro il riepilogo dell'anno, cioè nel foglio che si porta via a fine anno, e lì un numero
gonfio non ci può stare.

### Come si divide adesso

L'incasso e le corse della giornata si dividono fra i turni di quel giorno **in proporzione
alle ore dichiarate**: 6 ore e 4 ore su 100 € fanno 60 € e 40 €. Un turno di dodici ore e un
rinforzo di tre non hanno portato la stessa cifra, e dividere a metà sarebbe inventare una
precisione al contrario. Se per quella **giornata** non ci sono ore su cui pesare — mancanti,
storte o tutte a zero — si divide in parti uguali; ma un turno a zero ore accanto a uno con le
ore scritte pesa zero, e l'altro prende tutto. Le ore negative pesano zero.

I **giorni** non si toccano: due turni in una giornata restano due righe da una giornata
ciascuna, perché è quello che è successo. E le corse diventano frazionarie (4,8 e 3,2): i
movimenti sono registrati alla data, non al turno, quindi si dividono anche loro. La colonna
si disegnava già con un decimale.

### La rete prima della correzione

Prima di toccare qualsiasi cosa è stato verificato che **con un turno al giorno — cioè quasi
sempre — non cambia un centesimo**: confronto fra il prima e il dopo su un'annata intera (257
turni, 770 movimenti), `JSON.stringify(statsRendimento())` identico **carattere per
carattere**, e la prova che sorveglia le cifre dalla v175 rimasta verde. Nel caso normale il
codice prende una strada che non moltiplica niente, quindi la cifra esce bit-identica.

E la somma dei turni adesso fa **esattamente** l'incasso dell'anno.

### La prova

`prove/testTurniDoppi.mjs`, 189 controlli. Le cifre dell'annata normale sono scritte a mano nel
file **e** ricalcolate per una strada indipendente dentro la prova, senza passare dal codice
dell'app: due testimoni invece di uno.

**Sa fallire**: rimettendo il difetto a mano su una copia fuori dal repository, **51 controlli
su 189 si accendono** — la somma (1.559 € contro 1.096 €), tutti i casi a più turni, e la
misura fatta leggendo le celle della tabella a video. Restano verdi, come devono, il caso
normale e i giorni senza incassi.

Provata anche con un «oggi» finto al 31 dicembre, al 1° gennaio, al 29 febbraio: 174 controlli
passati in tutti i casi.

### Resta aperto

Nei giorni con due turni la **giornata record** viene ancora etichettata con l'ultimo turno
registrato e con le sue sole ore. È un difetto vicino ma separato, e sposta cifre sorvegliate
da un'altra prova: si corregge a parte.

## Una scheda in meno: il Rendimento dentro l'anno (versione 191)

Richiesta del titolare: «vorrei vedere solo in una unica scheda le informazioni; la mia
paura è che se vedo in più posti le stesse informazioni possono non parlarsi tra di loro e
fare confusione. Quindi semplifichiamo.»

La paura, per fortuna, era infondata: le informazioni ripetute nell'app non sono copie, sono
la **stessa funzione** chiamata da più schermate — gli incassi per metodo li disegna un pezzo
solo di codice usato in quattro posti, i totali li calcola `aggrega`, chiamata da tredici.
Non possono divergere. La confusione però era vera: bisognava ricordarsi dove guardare.

### Cosa si è accorpato

«Rendimento» sparisce dal menu. I suoi due conti — **per tipo di turno** e **per giorno della
settimana** — vivono adesso in fondo a «Andamento → anno», sotto le fasce orarie: così
«quando rendo di più» si legge tutto di fila, fascia oraria → giorno della settimana → tipo
di turno.

Non si sono spostati i quattro riquadri che dicevano cose che il riepilogo dice già (turno
migliore, giorno migliore, giornata record e peggiore): erano esattamente l'informazione
doppia di cui si lamentava il titolare. Si è spostato invece, parola per parola, lo stato
vuoto «Nessuna giornata lavorata» con il suo tasto per il Calendario — che adesso porta
`no-print`, perché finisce in una pagina che si stampa e sulla carta un comando non ci va.

Chi aveva quella scheda aperta non trova una pagina rotta: l'app controlla già che la scheda
salvata esista e porta su «Andamento». E ci porta **sull'anno**, non sul periodo salvato,
perché è lì che è finita la sua roba: una cortesia che vive solo in memoria e non tocca la
scelta salvata. Vale a ogni avvio finché non si apre un'altra scheda — nessuno riscrive la
scheda salvata, e scriverla solo per smettere di essere gentili non valeva una riga su disco.

Il turno e il giorno migliori erano scelti **due volte, con le stesse due righe**, in due
viste diverse. Dopo l'accorpamento sarebbero finiti a mezzo schermo di distanza nella stessa
schermata: adesso li sceglie `statsRendimento()` una volta sola. I campi dicono *chi* ha
vinto; la soglia («vale la pena dirlo?») resta nella vista, se no un'annata con tutte le
entrate a 0,00 € farebbe cadere il blocco.

### «Spese» non si è toccata, e il perché conta

Il titolare aveva chiesto di alleggerire anche quella scheda. L'esame blocco per blocco ha
detto il contrario: lì la duplicazione **non c'è**. Le tre schede Carburante / Manutenzione /
Altre non sono una seconda ripartizione delle spese, dicono **quanto di ogni mucchio lascia
traccia** — e quel dato non esiste in nessun'altra schermata: il Commercialista dà il
deducibile solo sul totale. Il totale «Uscite dell'anno» è l'ancora della schermata, già
tolto una volta in passato e rimesso apposta.

Togliere lì avrebbe voluto dire perdere una lettura, non una ripetizione. Quindi non si è
toccato niente, nemmeno il sottotitolo.

### Il pieghevole

La pagina dell'anno era alta 3.183 px — 3,8 schermate di telefono — e con i due blocchi
arriva a oltre 5.000. Due conti messi dove non arriva nessuno sono peggio di due conti in una
scheda a parte, quindi stanno in un `<details>` con lo stesso meccanismo già usato dai
corrispettivi e dal budget. **Aperto di norma**, perché un pieghevole chiuso non stampa il suo
contenuto e il foglio di fine anno dev'essere intero; chi lo chiude se lo ritrova chiuso.

### Tre difetti preesistenti corretti per strada

1. **«Undefined undefined 2026».** Con una data rovinata in archivio (arrivano da import e
   backup scritti a mano) il navigatore del giorno in «Andamento» scriveva così. Corretto alla
   radice: una data non valida si scrive com'è.
   **E qui è successa la cosa che vale la pena raccontare.** La prima correzione restituiva la
   data tale e quale — sembra innocuo, ma `dataEstesa` e `dataDueRighe` finiscono in quattro o
   cinque pezzi di pagina **senza `esc()`**, e fino a quel momento una data rotta veniva
   distrutta dalla matematica sbagliata prima di arrivarci. Restituendola intera, una data
   costruita apposta e arrivata dal Cloud sarebbe rientrata nella pagina **come HTML**. Ha
   suonato `prove/testIniezioneDate.mjs`, che esiste apposta per questo, nel momento esatto in
   cui la riga è entrata nell'albero. Adesso passa da `esc()`: si legge identica, ma è testo e
   resta testo.
2. **Le barre dei giorni della settimana erano larghe zero sul telefono.** La riga era un flex
   con tre larghezze fisse e la barra l'unica cosa che poteva stringersi: a 320, 375 e 390
   punti la pista misurava **0 px**, cioè sette righe di numeri senza barre. Era così anche
   nella vecchia scheda — ma lì era roba da guardare dal Mac, qui è la pagina di tutti i
   giorni. Adesso fino a 1279 punti nome e barra stanno sopra e le cifre sotto; da 1280 in su
   è identica a prima. La pista passa da 0 a 138 punti a 320 e a 208 a 390.
3. **«sett. NaN» nel Registro Uscite.** Stessa famiglia del punto 1, trovata dalla revisione:
   `numeroSettimana()` non aveva la guardia che tutte le altre avevano ricevuto, e con una data
   rovinata la colonna Data scriveva «2026-xx · sett. NaN». Adesso i pezzi della riga si mettono
   insieme solo se esistono: resta la data e basta, senza il « · » appeso al nulla. `testLimiti`
   guardava già i NaN a video ma non seminava mai una data storta: adesso lo fa.
4. **La barra del giorno migliore spariva al buio**: era `bg-gray-900`, che in modo scuro
   diventa il colore del pannello. Adesso le sette barre sono gialle e il primato si dice a
   parole, come già facevano le fasce orarie.

### Le prove

Prova nuova `prove/testResaAnno.mjs` (87 controlli), più diciotto file ripuliti, `testRendimento`
e il caso 7 di `testAnnata` ripuntati sulla schermata nuova, `testStampa` corretta.

**Il punto delicato di tutto il cambio**: `switchTab('rendimento')` adesso **non dà errore** —
l'app ricade su «Andamento». Vuol dire che una prova che apre la scheda sparita continua a
passare, misurando la schermata sbagliata. Ce n'era una che lo faceva davvero
(`coerenzaVideo` controllava la media oraria «in Rendimento» e l'avrebbe trovata in Andamento,
verde e inutile). Per questo gli elenchi sono stati ripuliti uno per uno invece di inseguire
il verde.

Caduta anche una deroga: `testIniezioneDate` teneva «gli errori noti nella scheda Rendimento»
fuori dal conto. Sparita la scheda, sparisce la deroga, e quella prova torna a contare tutto.

`sh prove/tutte.sh`: 81 sezioni, uscita 0, nessun «***».

### Da guardare sull'iPhone

Playwright è Chromium: restano da vedere sul telefono il pieghevole (`<details>`, stesso
meccanismo già in uso in due punti), lo scorrimento laterale della tabella dei turni a 320
punti, e il foglio stampato con la sezione in più.

## Com'è andato l'anno, e il foglio da portarsi via (versione 190)

Richiesta del titolare: «un riepilogo del giorno migliore, dell'orario migliore e peggiore,
di tutti i vari totali, un report per capire come è andato l'anno», più «un confronto con i
vari anni» quando ne arriveranno altri. E, a lavoro cominciato: «alla fine stampare un
report».

Una parte c'era già, e non è stata rifatta: «Andamento → anno» aveva il grafico mese per
mese, il mese migliore e peggiore, incassi per metodo, spese per categoria, i totali e il
confronto con l'anno scorso a parità di giorni; la giornata record viveva in «Rendimento».
Mancavano le fasce orarie, la giornata record dove uno la cerca, il confronto fra più
annate e un foglio da stampare.

### Com'è fatta adesso la scheda dell'anno

In cima **il verdetto**: «Meglio del 2025 · 4.598,15 € in più, a parità di giorni». La
soglia del «Come il 2025» è la stessa di `frecciaVariazione`, se no il titolo avrebbe
contraddetto la freccia del blocco sotto. Il confronto con l'anno scorso, che stava sotto
il grafico, è salito qui: è la risposta che si cerca per prima.

**I record dell'anno**: giornata migliore, mese migliore, giornata peggiore, mese peggiore,
più la corsa più grossa dell'anno. I due riquadri dei mesi non sono nuovi, sono *spostati*
qui dal fondo della scheda. La giornata e il turno migliori li sceglie lo stesso codice che
li sceglie in «Rendimento»: due schermate che indicano due vincitori diversi sarebbero
peggio che non dirlo affatto.

**A che ora incassi di più**: sei fasce da quattro ore, in ordine di orologio. Quattro ore e
non tre perché con circa 240 corse l'anno otto fasce ne farebbero trenta l'una, e la
«migliore» sarebbe rumore statistico; di ampiezza uguale perché se no la più ricca sarebbe
solo la più lunga. La fascia *peggiore* si dichiara solo se almeno due fasce hanno dieci
corse: con quattro corse non si sa niente, e scriverlo lo stesso sarebbe peggio che tacere.
Accanto, la fascia da cui arrivano le corse più grosse, che è una domanda diversa.

Sotto il titolo, sempre, una riga: **l'ora è quella in cui la corsa è stata registrata**,
non per forza quella in cui è stata fatta. È un requisito, non una rifinitura, ed è provato
in sei scenari: un tassista che legge «la sera rende meno» e cambia turno, mentre il dato
diceva soltanto «la sera batto le corse più tardi», avrebbe preso una decisione vera su un
numero storto.

**Gli anni a confronto**: scheda a sé, una riga per annata dalla più recente. Non sta dentro
la scheda dell'anno perché non parla dell'anno scelto, parla dell'archivio. Gli anni chiusi
portano il totale pieno — quello che si conosce dal commercialista — e l'anno in corso è
marcato, con la differenza contata sui giorni già passati e scritto che è così. Mai una riga
che somma gli anni fra loro: tasse, budget e minimale INPS sono per anno solare. Con un anno
solo la scheda si vede lo stesso e dice che dall'anno prossimo si riempie da sola.

### Il foglio

Tasto «Stampa / PDF» sull'anno, e una testata che compare solo in stampa: «Riepilogo
dell'anno», intestatario con licenza e partita IVA, data. Tre pagine A4 con tre annate,
nessun blocco tagliato a metà, nessun tasto né invito al tocco sulla carta.

Tre cose che sul foglio non si vedevano e adesso sì. La **testata nera** si stampava bianco
su bianco (i fondi, in stampa, il browser non li mette): numero grande, margine e €/corsa
sparivano. Stessa cosa per il **grafico dei mesi**, che è fatto solo di barre: adesso i fondi
di quei due si forzano. E l'**incasso coperto**: l'occhio nasce chiuso, quindi il foglio
usciva con `∗∗∗∗∗` al posto del totale. Adesso si scopre per il tempo della stampa e torna
coperto subito dopo, senza toccare la scelta salvata. L'occhio stesso, che è un comando, dal
foglio sparisce — e sparisce anche dal foglio del commercialista, dove il riquadro «Netto
stimato» pure lui si stampava bianco su bianco.

### Una regola sola per i conti

`serieAnni()` non è una seconda strada per contare quello che l'app già conta: legge da
`totaliPerChiave`, la stessa funzione dei grafici. La prova lo fissa — per ogni anno,
incassi, uscite, corse e ore devono tornare **identici al centesimo** ad `aggrega(anno)`. È
il controllo che conta: se un giorno nascesse una seconda regola, suonerebbe lì.

Via anche un `new Set(window.dailyRecords…)` che leggeva l'archivio scavalcando `movimenti()`
contro la regola scritta in testa a quella zona; il numero delle giornate lavorate è rimasto
identico. E `statsRendimento()` è finita dentro `memo()` come `aggrega`, perché adesso la
chiamano due schermate: le cifre sono le stesse di prima, verificate dalla prova che le
confronta con quelle della v175.

### Le prove

`prove/testAnnata.mjs` (154 misure) e `prove/testStampa.mjs` (46). I dati si seminano
attorno a oggi, non su date fisse: una prova che vale solo a dicembre 2026 non è una prova.

Coprono l'invariante dei totali, la somma delle fasce, quindici orari buoni e storti, la
soglia delle dieci corse, la riga sull'ora di registrazione in sei scenari, la giornata
migliore che dev'essere la stessa in due schermate, un giorno solo e un mese solo, gli anni
a confronto con l'anno in corso marcato, le date rovinate (`2026-xx`, vuota, `null`,
`0999-01-01`, un anno nel futuro), l'archivio vuoto, il disegno a 320/390/768/1280 punti in
chiaro e al buio, e il foglio: l'incasso che si scopre e si ricopre senza scrivere su disco,
i comandi che spariscono dalla carta, il PDF vero letto con `pdftotext`.

**Le prove sanno fallire**: su una copia sabotata fuori dal repository sono stati introdotti
sette guasti diversi — `no-print` tolto, regola dell'ora allargata, soglia ignorata, rimesso
il difetto dei mesi, incassi falsati dell'1%, stampa che scrive su disco — e ognuno ha acceso
la misura giusta, venticinque fallimenti provocati in tutto. Una prova che non sa fallire non
è una prova.

### Quattro difetti trovati dalla revisione, non dall'uso

1. I riquadri dei record promettevano «tocca per aprire quella giornata o quel mese» e non
   aprivano niente: impostavano la data restando sull'anno, e la si ritrovava cambiata più
   tardi senza capire perché. Adesso aprono davvero il periodo.
2. Se `window.print()` sollevava un'eccezione — su iPhone in modalità standalone è il caso da
   verificare — il timer di sicurezza non partiva e **l'incasso restava scoperto** sullo
   schermo: esattamente quello che l'occhio serve a evitare, con il telefono sul supporto.
3. «1 giorni di riposo» a due centimetri dal «1 giorno lavorato» appena corretto.
4. Codice che calcolava tre cose e non le mostrava a nessuno. Due si sono rivelate utili e
   adesso si vedono (la corsa più grossa, la fascia delle corse più ricche); il resto è stato
   tolto, e riposi e medie adesso le legge da chi le sa già invece di ricalcolarle.

### Cosa resta da guardare sull'iPhone

Playwright è Chromium, non WebKit. Da verificare sul telefono vero: che `window.print()` in
modalità standalone apra davvero il foglio di condivisione (il `try/catch` è scritto per il
caso contrario), l'impaginazione del foglio, e se i fondi neri forzati escono stampati —
`print-color-adjust` è una richiesta al browser, l'ultima parola ce l'ha il foglio di stampa
di iOS.

Resta fuori, dichiarato: in modo chiaro i grigi `text-gray-400` e `text-gray-500` stanno
sotto 4,5:1 di contrasto. Non è roba di questa scheda — sono i grigi del tema, usati in tutta
l'app, e nella stessa schermata fuori dai blocchi nuovi ce n'è uno a 2,41. Schiarirli è una
decisione su tutta l'interfaccia, da prendere a parte e con la sua prova.

## Nei corrispettivi anche i giorni di riposo (versione 189)

Il registro dei corrispettivi ha una riga per ogni giorno, ma la tabella «Corrispettivi giorno
per giorno» mostrava solo i giorni con incassi: ricopiando, un festivo saltato faceva
sbagliare riga. Su richiesta del titolare adesso ci sono **tutti i giorni del mese fino a
oggi**, nell'ordine del registro.

- I giorni senza incassi sono **in grigio** e dicono perché: il turno di riposo segnato nel
  calendario («Recupero festivo · nessun incasso», «Festivo», «Fermo macchina»…), oppure
  **«Nessun incasso»** se c'era un turno ma nessuna corsa, o non c'era niente di segnato.
- Si parte dal **primo giorno di lavoro registrato**: ottobre 2025 comincia dal 22, non
  dal 1°. Il mese in corso arriva a oggi, non ai giorni che devono ancora venire.
- Anche con i tasti dei metodi e con «Fattura Taxi Torino» ci sono tutti i giorni: quelli
  lavorati senza quel metodo con 0,00 €.
- Il **.csv** ha una riga per giorno: quelli vuoti con gli zeri, e il motivo in una colonna
  **«Note»** in fondo, così le colonne di prima restano al loro posto.
- I totali non cambiano. Un mese senza nessun incasso resta com'era: la frase, non una
  tabella di righe grigie.
- Il giorno di oggi, se non ha ancora incassi, dice **«Oggi, ancora nessun incasso»**.

La revisione ha trovato alcune cose, già corrette: un giorno con un turno lavorato e uno di
riposo (es. lavorato e poi segnato festivo) dice «Nessun incasso» e non il nome del riposo;
un incasso con la data scritta male (vecchi backup) resta comunque in tabella, come prima, e
non solo nel totale; la colonna fissa del giorno nelle righe grigie ha lo stesso colore della
riga anche nel modo scuro; i nomi di riposo lunghi vanno a capo invece di allargare la
tabella. `prove/testVerifica.mjs` è stata adattata: cercava la prima riga «normale» e
trovava una riga grigia.

`prove/testCorrispettiviRiposi.mjs` (nuova) lo controlla a 320, 390 e 1280 punti, col .csv;
`prove/testFatturaTT.mjs` è aggiornata ai giorni in più.

Preparata come v188, è diventata la **189** perché nel frattempo la 188 era già uscita con
l'app «Fatture Taxi»: con lo stesso numero i telefoni non avrebbero scaricato la novità.

## Fatture Taxi avvisa quando c'è una versione nuova (Fatture v5)

Solo l'app `fatture/`. Sul Mac Fatture restava alla versione vecchia anche dopo la
pubblicazione. Il motivo: l'app si apre dalla copia salvata e scarica quella nuova in
silenzio. La copia nuova prende il comando subito, ma la pagina nuova si vede solo
ricaricando. Sull'iPhone si chiude e si riapre l'app, e basta. Sul Mac invece la scheda resta
aperta per giorni, e la versione nuova non arriva mai.

- **L'avviso:** quando una copia nuova prende il comando (`controllerchange`) compare sotto la
  barra gialla «C'è una versione nuova di Fatture», con il tasto **«Aggiorna»**, che ricarica.
- **Non ricarica da sola:** una correzione a metà si perderebbe. Se c'è una fattura aperta con
  correzioni non salvate, «Aggiorna» chiede prima. Alla prima installazione l'avviso non
  compare, perché quella non è una versione nuova.
- **Quando controlla:** il service worker cerca una versione nuova all'apertura, quando si
  torna sulla scheda o sull'app, e ogni ora se la pagina resta aperta davanti.
- **Conta solo la copia delle fatture.** Quella di TaxiManager copre tutto il sito, quindi
  anche la cartella delle fatture. Senza questo controllo, alla prima apertura di Fatture su
  un telefono che ha già TaxiManager (o quando TaxiManager si aggiorna) usciva un avviso
  falso. Lo aveva trovato la revisione.
- **Una volta sola, a mano:** chi ha aperta una versione di prima (v4 o più vecchia) deve
  ricaricare a mano, perché lì l'avviso non c'è ancora.
- `VERSIONE` 5, `fatture-v5`.

Prove: `prove/testFattureApp.mjs` (147 controlli). Il caso 6, sul server HTTP vero, controlla:
nessun avviso falso alla prima apertura con TaxiManager già installato (la prova fallisce
senza la correzione); nessun avviso con la pagina servita dalla sua copia; con correzioni
non salvate «Aggiorna» chiede e con «no» non ricarica; una copia nuova delle fatture
pubblicata con la pagina aperta fa comparire l'avviso; «Aggiorna» ricarica, l'avviso sparisce
e la copia vecchia se ne va.

## Fatture Taxi sul Cloud, con lo stesso account di TaxiManager (Fatture v4)

Solo l'app `fatture/`; TaxiManager non cambia. Prima le fatture stavano solo sul telefono, con
il backup a file; adesso, entrando con Google, salgono anche sul Cloud e si ritrovano sugli
altri dispositivi.

- **Dove:** `artifacts/taximanager-2026/users/<account>/fatture/<id>`, una fattura per
  documento, con gli stessi campi che ha sul telefono. È la cartella dell'account che le
  regole di Firestore aprono già solo al titolare: **`firestore.rules` non cambia**, e non
  serve niente nella console. TaxiManager quella sezione non la usa e non la vede.
- **Firebase:** stesso progetto, stessa configurazione e stessa versione dell'SDK (11.6.1) di
  TaxiManager, copiate in un `<script type="module">` in fondo a `fatture/index.html`. Accesso
  come in TaxiManager: popup, e se il telefono lo blocca il reindirizzamento. La protezione
  sugli indirizzi (CSP) lascia passare gli stessi indirizzi di Google che passano in
  TaxiManager, non uno di più.
- **Il telefono resta la fonte.** Si salva sempre lì, anche senza campo e senza accesso. Ogni
  fattura nuova, corretta, segnata inviata, eliminata o rientrata da un backup si segna in
  `fatture_cloud` (`attesa`) e parte appena si può; si toglie dall'attesa solo dopo la
  risposta del server, quindi un'app chiusa senza campo riparte alla prossima apertura.
- **Dagli altri dispositivi:** l'elenco del Cloud arriva intero; quello che aspetta di salire
  vince, il resto si prende da lassù. Una fattura che il Cloud aveva (`viste`) e non ha più è
  stata cancellata altrove, e si toglie anche qui. L'elenco «dalla memoria» che Firestore dà
  senza campo non conta: vuoto, farebbe credere cancellato tutto.
- **Il primo accesso** di un account non riscrive tutto: si aspetta il primo elenco dal
  Cloud. Le fatture che ci sono solo sul telefono salgono; per quelle che ci sono da tutte e
  due le parti vince la versione del Cloud, ma il segno «inviata» resta se c'è da una parte o
  dall'altra, come quando si rimette un backup. Così un backup vecchio rimesso su un telefono
  nuovo non cancella lassù le correzioni più recenti.
- **Un altro account:** se ci sono modifiche dell'account di prima ancora da salire, non si
  entra (si perderebbero: una fattura cancellata senza campo tornerebbe da inviare); si
  rientra prima con quello, con il campo. Senza modifiche in attesa ma con fatture sul
  telefono, si chiede: Annulla = si esce e non si tocca niente; OK = salgono anche lì.
- **Una correzione non toglie il segno «inviata»** messo intanto da un altro dispositivo: la
  spunta conta solo se la si tocca.
- **Il ridisegno** che arriva dal Cloud aspetta che si esca dal campo, lascia aperto il
  riquadro aperto a mano e non perde i dati del tassista scritti e non ancora salvati.
- **Sul computer l'accesso è uno solo** per TaxiManager e Fatture (stesso sito, stesso
  browser): uscendo da uno si esce anche dall'altro. Non si perde niente, ma TaxiManager
  smette di sincronizzare finché non si rientra. La scheda Cloud lo dice.
- **La scheda «Cloud»** sopra «I tuoi dati e il backup»: «Entra con Google», oppure con chi si
  è collegati e quante fatture aspettano di salire, ed «Esci dal Cloud». Col Cloud l'avviso
  «stanno solo su questo telefono» non compare più; il backup resta, come scorta.
- **Il service worker** (`fatture-v4`) non tocca più le richieste verso altri indirizzi:
  Firebase va dritto in rete. Senza campo l'app si apre lo stesso, e il Cloud aspetta.
- Non sale: la scheda del tassista (nome, licenza, P.IVA), che resta sul telefono e nel
  backup. `VERSIONE` 4.

**Sull'iPhone:** l'accesso con Google in Fatture va fatto almeno una volta: un'app sulla
schermata Home può non vedere l'accesso già fatto in TaxiManager (Safari tiene separata la
memoria delle app installate). Da provare sul telefono, insieme al popup di Google.

Prove: `prove/testFattureApp.mjs` (142 controlli), con due casi nuovi col Firebase finto di
`prove/_finto`: l'8 (accesso, salita, arrivo dal Mac, cancellazioni, senza campo, chiusura a
metà, altro account) e il 9 (i casi della revisione qui sopra). Il caso 5 adesso controlla che sul Cloud l'app conosca una cartella sola.
La prova falliva una volta su dieci anche prima del Cloud: Chromium salva `localStorage` con
un attimo di ritardo, e una ricarica subito dopo una scrittura a volte leggeva la memoria di
prima. Adesso la prova aspetta un poco prima di ricaricare. Revisione di `code-reviewer` e di
`security-engineer`.

## Fatture Taxi: il messaggio alla segretaria come lo scrive lui (Fatture v3)

Solo l'app `fatture/`; TaxiManager resta alla v188. Il testo da mandare alla segretaria
ricalca adesso, riga per riga, il modello che il tassista usava già:

```
Dovrei emettere una fattura

Tipo di Pagamento: POS

DATI CLIENTE
Ditta: …
Indirizzo: …
P.IVA: …
Codice Unico: …

DATI CORSA
Data: 09/12/26 - 10:00
Totale Corsa: 13,00€
Percorso:
- Da: …
- A: …
```

- Via il titolo «FATTURE DA EMETTERE», la riga col nome/licenza/P.IVA del tassista, il conto
  e il totale, e la riga «FATTURA NN/AAAA»: la fattura la numera e la intesta la segretaria.
  Il numero resta nella scheda della fattura e nell'elenco; i dati del tassista restano
  salvati e nel backup. Nessun dato cambia di formato.
- Il tipo di pagamento passa in cima, subito dopo la richiesta.
- Più fatture in un messaggio: «Dovrei emettere N fatture», poi un blocco per fattura
  (dalla più vecchia) separato da una riga, ognuno col suo «Tipo di Pagamento».
- La nota, se c'è, chiude il blocco come «Note: …».
- `VERSIONE` 3 in `fatture/index.html`, `fatture-v3` in `fatture/sw.js`.

Prove: `prove/testFattureApp.mjs` (109 controlli) — il testo atteso nuovo, l'esempio mandato
dal tassista che deve uscire identico carattere per carattere, due fatture insieme, senza pagamento e con la nota, i dati
del tassista che non entrano nel messaggio ma restano salvati. Giro completo pulito.

## Fatture Taxi, un'app a parte; TaxiManager lascia stare la sua cartella (versione 188)

Su richiesta del titolare c'è un'**app nuova e separata**, **Fatture Taxi**, nella cartella
[`fatture/`](fatture/): si apre da `…/-TaxiManager/fatture/` e si aggiunge alla schermata Home
come un'app sua, con nome e icona suoi (una ricevuta nera su giallo). Serve per i clienti che
chiedono la fattura: prima i dati stavano in una nota del telefono, ricopiati a mano ogni volta.

- **Modulo**: numero (proposto da solo, 01/2026, 02/2026… nell'anno della data), data, ora,
  ditta, indirizzo, P.IVA, codice unico, totale corsa, tipo di pagamento, da, a, nota.
- **Clienti già usati** come tasti: un tocco riempie ditta, indirizzo, P.IVA e codice unico.
- **Avvisi che non bloccano**: P.IVA senza 11 cifre o con la cifra di controllo sbagliata (la
  stessa regola di TaxiManager), codice unico senza 7 caratteri, numero già usato («1/2026» =
  «01/2026»). I totali si salvano ai centesimi.
- **Bozza** sul disco: menu, matita, telefonata che chiude l'app non cancellano quello che si
  stava scrivendo davanti al cliente. «Svuota» la toglie. Anche le correzioni a una fattura
  aperta con la matita restano ai ridisegni, e aprendone un'altra l'app chiede.
- **Manda alla segretaria**: quelle da inviare, un mese o l'anno; il testo ha gli stessi blocchi
  della nota di prima («DATI CLIENTE», «DATI CORSA»), con in testa nome, licenza e P.IVA del
  tassista. «Invia» apre la condivisione dell'iPhone (WhatsApp, Mail, Messaggi), «Copia il
  testo» copia; dopo, l'app chiede se segnarle inviate.
- **Dati solo sul telefono**, niente Cloud e niente Firebase: chiavi `localStorage` che
  cominciano con `fatture_`, mai `taxi_`. Un tasto fa il **backup** in un file
  (`fatture-taxi_AAAA-MM-GG.json`, da tenere su iCloud Drive) e un altro lo rimette, unendo per
  identificativo e chiedendo prima; una fattura già inviata **resta inviata** anche se nel
  backup non lo era, così la segretaria non la riceve due volte. Il backup si segna fatto solo
  se si risponde di sì a «Hai salvato il file?». Se manca da più di 30 giorni l'app lo ricorda.
  Di TaxiManager si legge soltanto, la prima volta, la scheda del tassista (`taxi_profilo`).
- **Non sono incassi**: la corsa si registra in TaxiManager come sempre.

L'app ha il suo `fatture/sw.js` (`fatture-v2`) e si apre senza campo. Risponde con la pagina
solo a chi chiede la pagina: un'icona o il manifesto ricevono il loro file (è il difetto che
TaxiManager aveva già avuto con «Aggiungi alla schermata Home»). L'installazione non si
completa se la pagina non è finita nella copia: resta la versione di prima.

**L'unica modifica a TaxiManager è in `sw.js`**, ed è il motivo del numero di versione. Il suo
service worker comanda su tutta la cartella del progetto, sottocartelle comprese, e faceva due
cose che rompevano l'altra app: su un telefono con TaxiManager installato, aprendo `fatture/` si
riceveva **la copia salvata di TaxiManager**; e a ogni aggiornamento **cancellava tutte le copie
offline del sito**, anche quella delle fatture. Adesso non risponde alle richieste di `fatture/`
e cancella tutte le cache tranne quelle dell'altra app (`fatture-…`). Lo stesso vale per il
tasto «Butto via la copia salvata»: toglie solo il service worker e le copie di TaxiManager. Il
resto dell'app è identico alla v187. Le fatture inserite dentro TaxiManager, provate in un primo momento, non ci sono più:
erano state chieste come app a parte (PR #16, chiusa senza unire).

La revisione (`code-reviewer`) ha trovato prima della consegna l'icona che riceveva la pagina,
«Butto via la copia salvata» che cancellava anche le fatture, il backup vecchio che rimetteva
«da inviare» fatture già mandate, le correzioni in modifica perse a un ridisegno e il backup
segnato fatto senza file: tutti corretti e provati.

Prove: `prove/testFattureApp.mjs` (105 controlli) — il modulo dai tasti veri con la fattura
della foto, la bozza anche dopo aver chiuso l'app, il messaggio riga per riga, la condivisione
finta, il backup in uscita e in entrata (righe storte, file rotti, un backup di TaxiManager
rifiutato), le chiavi di TaxiManager identiche byte per byte, i **due service worker su HTTP**
(con TaxiManager installato `fatture/` apre le fatture; aggiornato TaxiManager la copia delle
fatture resta; senza rete si aprono tutte e due), l'interfaccia a 320, 390 e 1280 px in chiaro
e scuro. `testSW`, `testOffline`, `installabile`, `testAggiorna` passano come prima.
Da vedere sull'iPhone: il foglio di condivisione, il salvataggio del backup su File/iCloud, i
suggerimenti dei campi. **Su un telefono dove TaxiManager è già installato, aggiornarlo alla
v188 prima di aprire l'app delle fatture la prima volta**: la v187 risponderebbe ancora lei.
Sull'iPhone le app sulla schermata Home hanno un deposito separato da Safari: se in Safari
TaxiManager era stato aperto, aprendo `fatture/` può comparire TaxiManager — **basta
ricaricare la pagina**, e dal secondo caricamento risponde l'app giusta. Per lo stesso motivo,
installata sulla Home, l'app quasi certamente non trova la scheda di TaxiManager: nome,
licenza e P.IVA si scrivono una volta in «I tuoi dati e il backup».

## «Fattura Taxi Torino» anche nei corrispettivi (versione 187)

Su richiesta del titolare, la cifra della versione 186 va anche in Andamento → Mese →
«Corrispettivi giorno per giorno», dove si prepara il mese:

- con **«Tutti»** c'è una colonna in più, **«Fattura Taxi Torino»**, giorno per giorno e nel
  totale del mese, prima della colonna Totale;
- c'è il tasto **«Fattura Taxi Torino»** accanto ai metodi: lascia solo i giorni con qualcosa
  da fatturare, con la somma **subito dopo il giorno** (sul telefono in fondo a destra
  andava scorsa per vederla) e poi le colonne che la compongono — WeTaxi, Buoni, Importi,
  App — che tornano esatte con la somma; sotto il giorno, «N corse in fattura»;
- il prospetto **.csv** ha la stessa colonna prima del Totale. Nei mesi senza quelle corse
  colonna, tasto e .csv restano identici a prima.

La regola è la stessa del filtro di Turni & Corse: un incasso «Bonifico» resta nella colonna
App come sempre, ma nella cifra da fatturare non entra; per questo, col tasto, la colonna App
mostra solo le App vere (la revisione aveva visto che altrimenti le colonne non tornavano). Le colonne dei metodi e il Totale non
cambiano. In più, se resta scelto un filtro che nel mese non ha incassi, i tasti per tornare a
«Tutti» ora si vedono sempre: prima, in un mese con un solo metodo, sparivano.

`prove/testFatturaTT.mjs` ora prova anche i corrispettivi, a 390 e 1280 punti, e il .csv.

## «Fattura Taxi Torino» nel filtro per metodo (versione 186)

Dalla versione 181 Importi, WeTaxi e Buoni hanno ognuno il suo riquadro, ed è giusto così.
Ma a fine mese vanno fatturati **insieme** a Taxi Torino, e la cifra unica andava fatta a
mano sommando tre riquadri. Su richiesta del titolare adesso, in Turni & Corse → «Filtra per
metodo», sotto i riquadri divisi c'è **«Fattura Taxi Torino»**: il totale e il numero di
corse, con scritto cosa c'è dentro («Importi + WeTaxi + Buoni»).

- Dentro ci sono anche le corse vecchie **«App / Voucher»**: prima della separazione erano
  proprio queste, compreso tutto il 2025 importato dal foglio. Senza, novembre 2025 e
  novembre 2026 non si confronterebbero.
- **Toccandolo filtra**, come gli altri riquadri: il registro mostra solo quelle corse e in
  cima si legge «incassato in Fattura Taxi Torino». Ritoccandolo torna tutto. La stessa voce
  c'è nel menu «Come hanno pagato».
- I riquadri divisi **restano** com'erano. Non è un metodo nuovo: nessuna corsa si salva
  così e nessuna cambia metodo; per le tasse non cambia niente (erano e restano incassi
  tracciati). Il filtro scelto si ricorda solo su quel dispositivo, come prima.
- Il riquadro compare solo se nel periodo ci sono corse di quei tipi.
- Riquadro e filtro contano con **la stessa regola**: un incasso «Bonifico» (che arriva solo
  da un backup) non entra né nella cifra né nel registro filtrato. La revisione aveva trovato
  che la prima stesura lo sommava nel riquadro e poi non lo mostrava toccandolo.
- Un dispositivo rimasto alla versione 185 non conosce questo filtro: se lo trova scelto, il
  registro resta vuoto finché non si tocca «Mostra tutto». Il filtro si ricorda solo sul
  dispositivo dove lo si è scelto, quindi succede solo tornando indietro di versione.

`prove/testFatturaTT.mjs` (nuova) lo controlla a 320, 390 e 1280 punti; sulla versione 185
fallisce.

## I turni di un'altra persona, per tutti (versione 185)

Il calendario di famiglia della versione 182 era pensato per il titolare e sua moglie. Ma
l'app deve andar bene a chiunque: adesso i turni sono di **un'altra persona qualunque**,
col nome che si sceglie, e l'opzione è **facoltativa**.

### Dove si sceglie

- Nella **scheda del titolare** — quella del primo avvio, con nome, cognome, partita IVA e
  colore, che si riapre da «Gestione → Backup e impostazioni» — c'è la sezione **«Turni di
  un'altra persona (facoltativo)»**: un interruttore, il nome della persona e i suoi turni.
- I turni partono da **Mattina, Pomeriggio, Notte, Riposo**, ma ognuno si può rinominare,
  togliere o aggiungere (fino a 8), con la sua **lettera** e il suo **colore**. «Rimetti i
  turni predefiniti» torna ai quattro di partenza, dopo aver chiesto.
- **A ogni inizio anno**, in cima a «Oggi» e al Calendario, l'app chiede: «segni ancora i
  turni di …?» se l'opzione è accesa, oppure «vuoi segnare i turni di un'altra persona?» se
  è spenta. La risposta vale per tutti i dispositivi. Chi compila la scheda per la prima
  volta non riceve la domanda subito.

### Cosa succede togliendola

I giorni già segnati **restano nascosti**, non si cancellano: spariscono le lettere e i
tasti dal calendario, e tornano riaccendendo l'opzione. Gli **avvenimenti ★ restano
sempre**, per tutti, anche con l'opzione spenta: la sezione del giorno si chiama allora
«Impegni».

Rinominare un turno non cancella i giorni già segnati col nome vecchio: si vedono con
l'iniziale su grigio, e si possono togliere dal giorno.

### Per chi la usava già

Chi aveva già segnato dei turni trova l'opzione **accesa da sola**, col nome «Moglie» e i
quattro turni di sempre — il nome si cambia dalla scheda — e quest'anno nessuna domanda.

### I dati

L'archivio dei giorni (`taxi_famiglia`) **non cambia formato**: il campo si chiama ancora
`moglie`, ma accetta qualsiasi nome di turno. Le scelte stanno in due campi nuovi del
profilo (`altraPersona`, `altraPersonaAnno`), sincronizzati come il resto del profilo e
ripuliti in entrata da Cloud e backup.

**Da sapere: aggiornare tutti i dispositivi prima di creare turni con nomi nuovi.** Un
dispositivo rimasto alla 184 conosce solo i quattro turni di sempre: se lì si tocca un
giorno con un turno inventato («Spezzato»), quel turno si perde. Coi quattro predefiniti
il problema non c'è.

### Le prove

`prove/testAltraPersona.mjs` (nuova): migrazione, opzione spenta e riaccesa, interfaccia a
320/390/1280 di giorno e al buio, modulo dai tasti veri, turno rinominato, nomi con codice
dentro, configurazione storta da Cloud e backup, domanda di gennaio su due dispositivi.
`testFamiglia` aggiornata ai nomi liberi e alle frasi nuove. Sulla versione 184 tutte e due
falliscono dove la funzione è cambiata.

## I messaggi in cima (versione 184)

I messaggi che compaiono per qualche secondo — «Cloud attivo per…», «Corsa annullata», gli
avvisi — stavano in basso, sopra la barra di navigazione: aprendo l'app coprivano i tasti
della corsa, proprio quelli che si cercano col pollice. Su richiesta del titolare adesso
stanno **in cima**, sotto la tacca o la fotocamera; anche il tasto **«Annulla»** dopo una
corsa veloce, che lassù la tastiera non copre mai.

Sull'iPhone, con la tastiera aperta, Safari fa scorrere l'area visibile verso il basso e la
cima della pagina esce dallo schermo: in quel caso il messaggio si aggancia alla cima della
parte visibile, così non sparisce. Il vecchio calcolo che lo appoggiava sopra la tastiera
non serve più ed è stato tolto.

`prove/testMessaggiInCima.mjs` (nuova) lo controlla a 320, 390 e 1280 punti; sulla
versione 183 fallisce.

## Ancora più stretta, e «Importi» (versione 183)

Su richiesta del titolare:

- **il totale della scheda nera** di «Oggi» scende ancora, da 36 a **30 punti**;
- **la riga «1 turno · 12 h»** esce dalla scheda nera: turno, ore e km si leggono nel
  registro della giornata, subito sotto;
- **il tasto «Aggiunta importi» si chiama «Importi»**, e così dappertutto (filtro per
  metodo, riepilogo, registro dei corrispettivi, modifica di una corsa, la domanda sopra
  i 300 €). Le corse si salvano ancora col nome di prima, «Aggiunta importi»: quelle già
  registrate e quelle nuove stanno nello stesso mucchio, e nessun dato cambia.

`testGrafica`, `testCorsaStrana` e `testMetodiCarburante` aggiornate al corpo e al nome
nuovi.

## Il calendario di famiglia, e la scheda nera più stretta (versione 182)

### I turni di tua moglie e gli avvenimenti, nel calendario

Il titolare organizza i suoi riposi in base ai turni della moglie, e vuole vedere a colpo
d'occhio i giorni in cui ha un impegno personale e deve prendere riposo. Adesso il
calendario lo fa:

- **nella griglia del mese**, in alto a sinistra di ogni giorno, una lettera colorata col
  turno della moglie: **M** mattina, **P** pomeriggio, **N** notte, **R** riposo; in alto a
  destra una stellina **★** se quel giorno c'è un avvenimento. La legenda è sotto il
  calendario;
- **aprendo un giorno**, la sezione **«Famiglia»**: quattro tasti per il turno della moglie
  (toccando di nuovo quello scelto lo si toglie) e un campo per l'avvenimento, con «Salva»
  e «Togli». L'avvenimento compare anche in giallo in cima al giorno.

È solo un appunto da vedere: **nessun promemoria**, come chiesto. Non tocca corse, spese,
tasse né i turni del titolare. Un testo scritto e non salvato vale per il suo giorno:
aprendo un altro giorno si lascia andare.

I dati stanno in un archivio nuovo, `taxi_famiglia`, **un documento per giorno** (`id` =
la data, `moglie`, `avvenimento` fino a 200 caratteri; un giorno senza niente si cancella).
Si sincronizza sul Cloud come le note e i versamenti, passa dal registro delle modifiche in
attesa (senza campo resta sul telefono e parte dopo), entra nel backup come `famiglia` e ne
rientra; un backup vecchio, senza calendario, rientra identico. Le regole di Firestore non
cambiano: coprono già tutta la cartella del titolare. Se telefono e Mac cambiano lo stesso
giorno quasi insieme, vale l'ultima modifica, come per le note.

### La scheda nera di «Oggi» più stretta

Il totale dell'incasso passa da 42 a 36 punti e gli spazi interni si stringono: 20 punti
in meno di scheda, e la corsa veloce sale.

### Le prove

`prove/testFamiglia.mjs` (nuova): i dati, due dispositivi sul Firebase finto, la riapertura
senza campo, il cambio di account, il backup dai tasti veri, l'interfaccia a 320, 390 e 1280
punti di giorno e al buio, un avvenimento con codice dentro, la bozza. `testArchivi` conta
sei archivi, `testGrafica` misura la scheda nera, `testAccount` e `testOffline` hanno il
testo nuovo dell'avviso del cambio di account. Ognuna fallisce sulla versione di prima.

**Da vedere sul telefono**: le lettere M P N R e la stellina nelle caselle del calendario
(il carattere dell'iPhone è diverso da quello delle prove), il tasto «Fine» della tastiera
nel campo dell'avvenimento.

## WeTaxi, Buoni, Aggiunta importi, e il carburante al chilometro (versione 181)

### I tasti della corsa: «App / Voucher» diventa tre

Il tasto blu «App / Voucher» metteva insieme cose diverse. Adesso la corsa veloce ha sei
tasti: **Contanti, POS, Satispay, WeTaxi, Buoni, Aggiunta importi**. Ognuno ha il suo
mucchio dappertutto: nella scheda «Filtra per metodo», nel registro dei corrispettivi (la
colonna compare solo nei mesi in cui c'è qualcosa), nel riepilogo per il commercialista e
nella modifica di una corsa.

Per le tasse **non cambia niente**: WeTaxi, Buoni e Aggiunta importi sono incassi
tracciati, come lo era App / Voucher, e entrano nella base imponibile allo stesso modo.
Le corse già registrate come «App / Voucher» **restano com'erano**: nessun dato storico
cambia, e aprendo la modifica di una corsa vecchia il metodo resta «App / Voucher».

Con sei tasti la scheda è più alta: tasti e cifra occupano circa 270 punti, e stanno sopra
la tastiera anche sull'iPhone più piccolo, che ne lascia circa 300.

### Il carburante al chilometro

Il titolare scrive il **contachilometri nella nota del rifornimento**. Adesso l'app lo
legge — «km 152340», «152.340», «152 340 km»; i litri e il prezzo al litro no, e se nella
nota ci sono più numeri conta quello vicino a «km» — e calcola, rifornimento per
rifornimento, i **km fatti dal pieno prima** e **quanto è costato ogni chilometro**.

Il conto è «da pieno a pieno»: il carburante messo oggi è quello consumato dall'ultimo
rifornimento coi km, quindi la spesa di oggi — più quella dei rabbocchi in mezzo, se nella
loro nota i km non ci sono — si divide per i km fatti da allora. Se non si fa sempre il
pieno, il singolo rifornimento oscilla, ma la media del mese e dell'anno torna giusta.

Si vede in tre posti:
- **sulla riga del rifornimento**, nel registro e nella scheda Spese: «650 km dal pieno
  prima · 0,146 €/km»;
- **in Andamento**, sotto il riepilogo del mese o dell'anno: la media del mese e quella
  dell'anno, con i km e la spesa;
- **nel Parco auto**, per ogni vettura: la media nel periodo in cui l'hai avuta.

Il costo al km ha tre decimali: fra 0,14 e 0,145 €/km, su 60.000 km l'anno, ballano 300 €.

Una nota scritta male non sporca i conti: un contachilometri **più basso** del pieno prima,
o più di **5.000 km** dal pieno prima (una cifra in più), dice «controlla la nota» sulla
riga e resta fuori dalle medie; il pieno dopo riparte dall'ultima lettura buona.

E le letture buone servono anche alla **manutenzione programmata** e ai km del Parco auto,
che prima vedevano solo il contachilometri dei turni: chi non segna i km dei turni ma li
scrive nei rifornimenti adesso ha il conto alla rovescia dei tagliandi.

**Da sapere**: i rifornimenti non sono legati a una vettura; con due auto in uso negli
stessi giorni i contachilometri si mescolerebbero. E la parola «km» nella nota è la cosa
più sicura: senza, l'app prende il numero più grande sopra i mille.

`prove/testMetodiCarburante.mjs` controlla le due cose; `testCorsaStrana` e
`testTastiSopra` aggiornate ai sei tasti.

## Dopo la corsa, solo «Annulla» (versione 180)

Dopo ogni corsa veloce compariva in basso un riquadro nero: «25,00 € · POS — in giornata
111,30 €» con il tasto «Annulla», per 6 secondi. Il titolare non lo legge: la cifra si
svuota e la corsa è già nel registro, sotto gli occhi. Adesso resta **solo il tasto giallo
«Annulla»**, a destra, senza scritta né riquadro, per **3 secondi**: il tempo di accorgersi
di un tocco sbagliato. Per VoiceOver il tasto dice quale corsa annulla («Annulla la corsa da
25,00 € · POS»). Dopo i 3 secondi una corsa sbagliata si corregge come sempre dal registro:
matita, poi Elimina.

Due cose restano come prima, apposta:
- **la spesa veloce** tiene il suo messaggio scritto e i 6 secondi: lì la categoria scelta
  da un elenco è la cosa da ricontrollare;
- **la notte di Capodanno** la corsa veloce dice ancora «Anno nuovo: la corsa va sul
  01/01…», perché la scheda salta all'anno nuovo e senza quella frase sembrerebbe un errore.

`testAnnullaVeloce` e `testCorsaStrana` aggiornate: sulla versione 179 la prova nuova
fallisce, perché trova la scritta.

## La scheda nera più corta (versione 179)

Nei giorni in cui si paga una scadenza a budget, la scheda nera di «Oggi» aveva una riga in
più: «978,40 € pagati oggi sono già a budget: non pesano su questa giornata, sono spalmati
su tutto l'anno». Era una ripetizione — dalla versione 177 una voce a budget pesa ogni
giorno allo stesso modo, e il costo del giorno lo dice già — e allungava la scheda proprio
nei giorni delle scadenze, spingendo più in basso la corsa veloce. Tolta su richiesta del
titolare.

La stessa spiegazione resta nel dettaglio della giornata in **Andamento**, per chi vuole
sapere perché un pagamento non pesa su quel giorno. `testSpalmate.mjs` ora la cerca lì.

## I tasti del metodo sopra l'importo (versione 178)

Sull'iPhone vero, scrivendo l'incasso, la tastiera copriva Contanti, POS, Satispay e
App/Voucher: bisognava chiuderla con ✓ per trovare dove confermare. La versione 176
provava a far salire la scheda in cima quando si tocca il campo, e in Chromium funzionava;
sull'iPhone no, perché Safari decide da solo dove portare il campo e lo scorrimento chiesto
dalla pagina non scatta. Le prove non potevano vederlo: la tastiera vera c'è solo sul
telefono.

### La regola che non dipende dal browser

Con la tastiera aperta **ogni** telefono — iPhone o Android — porta il campo appena sopra
di lei. Quello che sta **sotto** il campo finisce coperto; quello che sta **sopra** resta in
vista. Quindi la scheda adesso è fatta così:

- **Incasso corsa**: i quattro tasti in alto, sotto la cifra. Si scrive la cifra e si tocca
  il metodo come prima: cambia solo dove stanno i tasti.
- La domanda «2.350,00 € per una corsa sola? Tocca di nuovo…» sta fra i tasti e la cifra,
  non sotto: sotto sarebbe finita anche lei dietro la tastiera.
- **Spesa veloce**: tipo di spesa, «Con fattura», i cinque tasti, e la cifra per ultima.

Tasti e cifra insieme occupano circa 205 punti: ci stanno sopra la tastiera anche
sull'iPhone più piccolo (lo SE ne lascia libera circa il 50% in più) e sui telefoni
Android. Lo scorrimento della versione 176 resta: dove funziona (Android, Chromium) porta
la scheda in cima, dove non funziona non serve più.

### Le prove

`prove/testTastiSopra.mjs` misura com'è fatta la scheda, non dove scorre la pagina: i tasti
della corsa e della spesa sopra la cifra, la domanda sulla corsa in mezzo, a 390, 360 e 320
punti. Sulla versione 177 fallisce: 0 tasti su 4 sopra la cifra.

**Da provare sul telefono**, iPhone e Android: toccare l'incasso, scrivere una cifra, e
vedere i quattro tasti sopra la tastiera senza chiuderla.

## A budget vuol dire spalmata su tutto l'anno (versione 177)

Il 31 ottobre il costo del giorno è salito di colpo da 94 a 120 €, senza una spesa nuova
fuori budget. Quel giorno c'erano quattro scadenze a budget, 975,60 € in tutto.

### Perché saliva

Ogni pagamento di una voce a budget apriva **un periodo suo**, a partire dal giorno pagato:
un mese per le voci «al mese», un anno per quelle «all'anno». Se il pagamento superava il
previsto di quel periodo, la differenza pesava **solo lì**. Una rata grossa su una voce
mensile — una cosa annuale pagata in una volta, o più mesi insieme — faceva salire il
costo del giorno di decine di euro dal giorno del pagamento, per un mese, e poi lo faceva
scendere. Rifatto con una voce da 166 € al mese e una rata da 975,60 €: 9,74 € al giorno il
30 ottobre, 35,85 € il 31.

### La regola adesso

**Se è a budget, è a budget.** Una voce pesa ogni giorno dell'anno allo stesso modo,
comunque e ogni volta che la paghi:

- se nell'anno paghi **quanto** il budget o **meno**, pesa il budget dell'anno diviso i
  giorni dell'anno (una voce da 166 € al mese: 166 × 12 / 365 = 5,46 € al giorno, anche a
  febbraio);
- se nell'anno paghi **più** del budget, pesa il pagato, e anche la differenza si spalma
  **su tutto l'anno**, non sul mese del pagamento.

L'«anno» è quello del calendario, lo stesso del conguaglio e delle tasse: un rinnovo pagato
a ottobre pesa su tutto quell'anno; l'anno dopo, finché non paghi, vale il budget. La
scheda del budget dice per ogni voce quale delle due cifre comanda: «il budget del 2026,
spalmato su tutto l'anno» oppure «2.469,60 € pagati nel 2026, più dei 1.992,00 € a budget».

Restano come prima le voci **a consumo**, come il carburante, che seguono quello che hai
speso davvero fino a quel giorno. **Nessun dato cambia**: cambia solo il conto.

Cosa si vede sul telefono: il costo del giorno è lo stesso tutto l'anno, dal 31 ottobre
scende rispetto a ieri, e nei mesi passati può cambiare di poco, perché adesso tutto è
spalmato in modo uniforme.

### Le prove

`testPrevisioneRealta.mjs` riscritta sulla regola nuova, con il caso vero (sezione F): sulla
versione 176 il 31 ottobre dava 31,47 € invece di 6,77. Il giro completo non ha trovato altre
prove legate alla regola vecchia.

## Una corsa fatta in galleria non si perde più (versione 176)

Tre lavori del piano nato dalla revisione della versione 175: la sincronizzazione che non
perde niente, l'uso sull'iPhone, e le protezioni di Firebase e della pagina.

### Il difetto più serio: la corsa senza campo

Il database del Cloud teneva le scritture in attesa **solo in memoria**. Si registrava una
corsa in un garage, iOS chiudeva l'app prima che tornasse la rete, e alla riapertura il
primo elenco dal Cloud prendeva il posto di quello del telefono: **la corsa spariva**,
anche dal telefono. Lo stesso per una cancellazione, che risorgeva, e per quello che si
registrava dopo «Esci dal Cloud».

Adesso ogni modifica che il Cloud non ha ancora confermato si segna in un registro sul
telefono, `taxi_in_sospeso` (una chiave nuova; nessun dato esistente cambia forma, né sul
telefono né sul Cloud). Quando arriva un elenco dal Cloud, le righe in attesa tengono la
versione del telefono. Il registro riparte da solo: all'accesso, quando torna la rete,
quando l'app torna in primo piano. In «Gestione → Backup e impostazioni» una riga dice quante modifiche aspettano.

Lo stesso registro chiude altri quattro buchi:
- **una migrazione o un ripristino interrotti a metà** accorciavano l'archivio del telefono
  ai primi 400 movimenti, e non ripartivano più;
- **un avvio senza campo** poteva, al ritorno della rete, riscrivere sul Cloud la copia
  vecchia del telefono sopra le modifiche fatte sul Mac;
- **profilo e impostazioni fiscali** si scrivevano interi: iPhone e Mac che cambiavano due
  campi diversi si cancellavano a vicenda. Adesso viaggiano solo i campi cambiati;
- **con la memoria del telefono piena** la correzione poteva partire nella versione vecchia.

Se il Cloud rifiuta una scrittura, l'app riprova sempre più di rado (da 30 secondi fino a
15 minuti), e all'accesso riprova subito. Una riga che il Cloud non accetterà mai — per
esempio da un backup rovinato — si mette da parte senza fermare le altre, e si vede in
«Gestione → Backup e impostazioni» con data e importo.

### Le scelte, dette chiaramente

- **Una modifica fatta sul telefono senza campo vince** su quella del Mac alla stessa riga,
  anche su una cancellazione: meglio una riga in più da togliere a mano che un incasso perso.
- **Cambio di account Google.** Se il telefono si ricorda di un altro account e ha dati o
  modifiche in attesa, prima di collegarsi chiede. Con OK passano solo le righe che il nuovo
  account **non ha già** (dove le ha, vince il Cloud); cancellazioni, profilo, impostazioni
  fiscali e voci di budget in attesa per l'altro account **non** partono, e la domanda lo
  dice. Con Annulla si esce senza toccare niente.
- **Un telefono che non si ricorda nessun account** — un telefono nuovo, o uno che arriva
  dalla versione 175 — entra senza domanda, come prima: vince il Cloud.
- **Fuori dal Cloud «Cancella tutto»** tocca solo il telefono.
- Note, scadenze, vetture, versamenti, voci di budget, scheda e impostazioni fiscali di un
  telefono senza movimenti né turni passano senza domanda in un account dove non ce ne sono:
  l'avviso dopo Annulla lo dice.

### Sull'iPhone

- **Nessun campo sotto i 16 punti**: Safari non ingrandisce più la pagina toccando
  l'anno, i filtri, le date, le impostazioni fiscali.
- **La tastiera non copre più Contanti e POS**: toccando l'incasso la scheda sale in cima.
- **«Annulla» per 6 secondi** dopo una corsa o una spesa veloce; il messaggio non ruba più
  i tocchi ai tasti sotto, e con la tastiera aperta sale sopra di lei se non copre la scheda.
- **Calendario a 320 punti** con le frecce del mese da 44 punti; le crocette piccole (foto,
  giornata) sono diventate tasti veri, con un nome per VoiceOver.
- Al buio il «0,00» d'esempio non sembra più un importo già scritto.
- **Rendimento** dice da dove partono i conti quando è vuoto, e una data storta non lo
  manda più in errore.
- **Turno di notte dopo mezzanotte**: riaprendo l'app alle 2 la corsa va sul giorno del
  turno, non su quello dopo. **Tranne a Capodanno**: l'anno si conta per cassa, quindi
  dopo la mezzanotte del 31/12 la corsa va sull'1/1, sia riaprendo l'app sia tenendola
  aperta (in quel caso la scheda passa da sola all'anno nuovo e il messaggio lo dice).
- **«La notte» vale 12 ore** anche nelle notti del cambio d'ora, dal calendario come dal
  modulo. Nella notte di ottobre il turno si chiude quindi alle 6 reali.

### Le protezioni

- **`firestore.rules`** ammette solo il titolare, con un elenco di User UID. Nel repository
  c'è un segnaposto: il codice vero si mette solo nella console (vedi «Cosa va fatto una
  volta sola nella console Firebase»). **Da pubblicare solo con questa versione installata
  su tutti e due i dispositivi.**
- **La protezione sugli indirizzi** lascia uscire i dati solo verso i tre servizi di
  Firebase che l'app usa (accesso, rinnovo dell'accesso, database): prima anche verso
  indirizzi che chiunque può affittare. Resta aperto il database di un *altro* progetto
  Firebase sullo stesso indirizzo: non si può chiudere da qui. Se l'accesso con Google
  smette di funzionare, il messaggio lo dice e la protezione si spegne da «Gestione → Backup e impostazioni».
  **È provata su Chromium, non su Safari.**

### Le prove

Un Firebase finto (`prove/_finto/`) che non apre connessioni permette di provare il
telefono senza campo, il server che rifiuta, una migrazione interrotta e un altro account.
Prove nuove: `testSospesi`, `testOffline` (sulla versione 175 falliva in 37 punti),
`testAccount`, `testSpedizione`, `testRifiuti`, `testIphone`, `testAnnullaVeloce`,
`testRendimento`, `testNotte`, e `testCspViva` allargata: ognuna fallisce sulla versione di
prima. E tre prove vecchie dipendevano dall'ora in cui giravano: `testOggi` e
`testTurnoChiuso` fallivano fra mezzanotte e le due di Roma, `testConfronto` l'ultimo
giorno del mese. Anche sulla 175: erano le prove, non l'app.

### Da provare sull'iPhone vero

1. Accesso con Google con la protezione accesa (popup e reindirizzamento).
2. Una corsa in modalità aereo, app chiusa del tutto, riaperta con la rete: deve arrivare
   sul Mac.
3. La tastiera: Contanti e POS si vedono, la pagina non balla.
4. Nessun ingrandimento toccando anno, filtri, date, impostazioni fiscali.
5. «Annulla» visibile e toccabile con la tastiera aperta.
6. Calendario su uno schermo piccolo: «Settembre» non tocca il tasto Oggi.
7. Al buio, il segnaposto «0,00».

## Una revisione da sei specialisti, e le prime correzioni (versione 175)

Questa versione non nasce da un difetto visto sul telefono ma da un'analisi completa
dell'app, fatta da sei agenti con compiti diversi: architettura, grafica sull'iPhone,
sicurezza, velocità, prove e revisione del codice. Hanno trovato una ventina di cose; qui
ci sono quelle che si potevano sistemare **senza toccare Firebase né il formato dei
dati**. Le altre aspettano una decisione (vedi in fondo).

### Una corsa da 2.350 € con un tocco solo

Scrivendo «2350» invece di «23,50» l'app registrava 2.350 € al primo tocco su Contanti,
senza domande: in un registro che finisce nella dichiarazione è l'errore più probabile e
più caro. Adesso, **sopra i 300 € a corsa**, il primo tocco non salva: sotto il campo
compare «2.350,00 € per una corsa sola? Tocca di nuovo Contanti per confermare». Il
secondo tocco sullo stesso metodo salva; un altro metodo o un'altra cifra ricominciano.

Niente finestra di conferma: tutto resta sotto il pollice. Ma fra i due tocchi devono
passare **almeno 0,6 secondi**, perché sull'iPhone un doppio tocco nervoso arriva come due
tocchi a pochi millesimi e avrebbe confermato prima che l'avviso si potesse leggere. Il
tempo si misura col cronometro della pagina e non con l'ora, che il telefono a volte
risistema da solo.

La stessa domanda la fa il modulo completo e la modifica di una corsa, quando l'importo
cambia. Le spese no: un'assicurazione da 2.000 € è normale. E un importo che non è un
numero («abc», «Infinity») non si salva più in nessun modulo, con un messaggio che lo
dice; lo zero sulle corse si rifiuta, ma una vecchia corsa già a zero si può ancora
correggere di data o di metodo.

### Il ripristino chiede prima di sovrascrivere

Rimettere un backup sostituiva **senza chiedere** le correzioni fatte dopo e riportava le
righe cancellate. Adesso prima si legge, per esempio:

> Il backup del 01/03/2026 contiene 4 movimenti e 2 turni. Adesso ne hai 5 e 2.
> Entrano 1 movimento e 1 turno che adesso non ci sono. 1 movimento che hai cambiato
> dopo quella data torna com'era nel backup.
> Anche le impostazioni tornano come nel backup; quello che hai aggiunto dopo resta.

Le righe che entrano e quelle che cambiano si contano a parte: su un telefono nuovo la
prima versione della domanda diceva «3.000 movimenti cambiati o cancellati», che era falso
e spaventava. Il conto e il ripristino passano dalla stessa funzione, così la domanda non
può dire un numero diverso da quello che succede.

E il ripristino rimette finalmente **tutte** le impostazioni INPS: rata, numero di rate e
minimale restavano fuori, e su un telefono nuovo la stima delle tasse usava i valori
predefiniti mentre il messaggio diceva «ripristinate».

### Un backup confezionato non fa più danni

Un file di backup preparato apposta poteva **far partire del codice** nell'app: orari,
ore e km dei turni finivano nella pagina senza la protezione che tutti gli altri campi
avevano già. E da lì, attraverso il Cloud, sul Mac. Adesso:

- quei campi a video passano da `esc()`, e così anche gli identificativi e le date di
  movimenti, scadenze e del resto, perché quelli che arrivano dal Cloud non passano dai
  controlli del backup;
- al ripristino un campo dei turni che non è in un formato che l'app scrive viene
  scartato (non tutto il turno: solo quel campo); ore fra 0 e 24, km con un tetto
  altissimo, perché i moduli non ne hanno e un numero battuto per sbaglio deve poter
  rientrare per essere corretto;
- un campo di testo che non è testo (un metodo «5», un importo che è un oggetto) non
  rompe più le schermate per sempre;
- il file delle foto non può più riempire la memoria del telefono con un campo «peso»
  falso, e i file troppo grandi (backup oltre 50 MB, foto oltre 250 MB) non si aprono.

### Le cose piccole

- Nel CSV per il commercialista una nota come «-5 sconto» veniva letta da Excel come una
  formula. Adesso le celle di testo che cominciano con `= + - @` prendono un apostrofo
  davanti, che **nel foglio si vede**: è il prezzo di un file che non esegue niente.
- Il nome del file di backup, fra mezzanotte e le due, prendeva il giorno prima (era
  l'ora di Greenwich). Adesso è il giorno di qui.
- Alcune somme con un valore storto davano «NaN» su una schermata e zero sulle altre.
- Senza service worker attivo — al primo avvio, o dopo aver cancellato i dati del sito —
  la scheda Cloud si ridisegnava **540 volte in tre secondi**, consumando batteria. Ora
  due.

### Le prove, che adesso dicono quando si rompono

Il giro completo `sh prove/tutte.sh` aveva un difetto suo: **una prova che si interrompeva
con un errore non lasciava traccia**, e il giro sembrava verde. Adesso ogni prova
interrotta viene nominata, c'è un riepilogo in fondo e lo script esce con errore. Due
prove (`testUso`, `testTastiera`) dipendevano dall'ora in cui giravano: fuori turno si
fermavano. Ora l'orologio è fermo.

Prove nuove: `testCorsaStrana.mjs`, `testRipristino.mjs`, `testEsporta.mjs`, e
`testIniezione.mjs` e `testDisegni.mjs` allargate. Ognuna è stata fatta girare anche
sulla versione 174, e lì falliva.

### Quello che resta, e perché aspetta

- **Una corsa registrata senza campo può sparire.** Se iOS chiude l'app prima che torni
  la rete, alla riapertura la copia del Cloud prende il posto di quella del telefono. È il
  difetto più serio trovato, ma correggerlo vuol dire cambiare il modo in cui l'app parla
  con Firebase: serve una decisione.
- Le regole di Firestore lasciano entrare qualsiasi account Google nella propria cartella
  (non nella tua): da restringere dalla console.
- Sull'iPhone: campi sotto i 16 px che fanno ingrandire la pagina, la tastiera che copre
  Contanti e POS, un «Annulla» dopo la corsa.
- Una data malformata rompe la scheda Rendimento; un turno di notte riaperto dopo
  mezzanotte finisce sul giorno dopo.

## La pausa dello Spezzato non era scritta da nessuna parte (versione 174)

Lo Spezzato va dalle 7:30 alle 13, due ore di pausa, e riprende dalle 15 alle 21:30:
dodici ore lavorate in quattordici di finestra. Il **modello** del turno la pausa ce
l'aveva, e al salvataggio serviva per calcolare le dodici ore. Ma il turno finiva in
archivio senza: data, inizio, fine, ore, km. La pausa restava nel modello.

Finché le ore servivano solo a fare le somme non si vedeva. Dalla versione 166, però, il
turno si chiude quando le ore lavorate raggiungono quelle dichiarate — e senza quelle due
ore da togliere il conto correva avanti: **lo Spezzato si chiudeva da solo alle 19:30
invece che alle 21:30**. Con la versione 173, che ferma il registro a turno chiuso, il
difetto è diventato visibile: «Turno chiuso: il registro è fermo» alle 19:36, in mezzo al
turno.

E c'era un secondo effetto, più silenzioso: per tutto il pomeriggio il €/h girava su due
ore di lavoro che non c'erano state. Alle 19:36 con 300 € incassati diceva 24,79 €/h
invece di 29,70.

### Due mosse

1. **La pausa si scrive sul turno**, sia registrandolo dal modulo sia col tocco dal
   calendario. È un dato di quella giornata, non del modello.
2. **Per i turni già registrati** — compreso quello in corso oggi — la pausa si va a
   ripescare dal modello, riconoscendolo dal nome del turno. Ma solo se **gli orari sono
   ancora quelli del modello**: se li hai cambiati a mano quella pausa non vale più, e
   inventarla sarebbe peggio che non averla.

### Le prove

`prove/testSpezzato.mjs`, 31 misure, che camminano lungo la giornata con l'orologio del
browser fermato ora per ora:

- alle 7:00 non è ancora cominciato, alle 7:30 comincia, alle 12:59 cinque ore e mezza;
- **dentro la pausa il conto sta fermo** a cinque e mezza, dalle 13 alle 15;
- alle 15:30 riparte, alle 19:36 dieci ore e sei minuti — e il turno è aperto;
- alle 21:29 ci siamo quasi, alle 21:30 si chiude, alle 22:00 resta chiuso;
- il €/h alle 19:36 fa 29,70 e non 24,79, e il registro delle corse resta aperto;
- un turno nuovo porta la pausa scritta, su disco, sia dal modulo sia dal calendario;
- quello che non cambia: «Le otto» (che pause non ne ha), un riposo, una pausa scritta a
  mano sul turno che comanda su quella del modello, e gli orari cambiati a mano, dove la
  pausa del modello **non** si applica.

## Il registro si apre col turno e si chiude con lui (versione 173)

Una corsa registrata a turno finito quasi sempre è un tocco per sbaglio: il telefono in
tasca, l'app rimasta aperta sulla schermata di prima, e un dito sul vetro vale quanto una
corsa vera. In fondo al mese quella corsa non si distingue più dalle altre.

Adesso **corse e spese si registrano mentre un turno è in corso**. Fuori dal turno, al
posto del campo dell'incasso e del tasto della spesa c'è un riquadro che lo dice — «Turno
chiuso: il registro è fermo», oppure «Turno non ancora aperto» se il turno di oggi non è
stato ancora registrato — con i tasti per uscirne.

### Come si riapre

Due strade, tutt'e due dentro quel riquadro:

- **Registra il turno**, quando semplicemente non l'hai ancora aperto. Porta dritto al
  modulo del turno, che vive nel Calendario: accenderlo restando in «Giornate» sarebbe
  stato un tasto che non fa niente — e infatti la prima versione faceva proprio così,
  finché la prova non l'ha bocciata.
- **Sblocca la giornata**, quando devi segnare qualcosa lo stesso. Da quel momento una
  riga arancione ricorda che stai scrivendo a registro sbloccato, con un «Richiudi» per
  rimetterlo a posto subito.

Lo sblocco **è una data, non un interruttore**: vale per quella giornata e basta, quindi
a mezzanotte si richiude da sé senza nessun orologio da guardare. Vale anche per i giorni
passati: se sfogli una giornata di un mese fa, per aggiungerci qualcosa la sblocchi come
le altre.

### Quello che non si blocca

- **Il modulo del turno**, mai: è la via per riaprire il registro.
- **Quello che è già registrato**: una corsa o una spesa si corregge e si cancella anche
  a turno chiuso. Il blocco è sull'inserire, non sul rimettere a posto.
- **Il turno di notte**: cominciato ieri alle 23 e ancora in corso stamattina, tiene
  aperte tutt'e due le giornate — quella del turno e oggi. Guardare solo i turni che
  portano la data di oggi avrebbe chiuso il registro proprio mentre si lavora.
- **«Registra l'intervento»** dell'avviso manutenzione: premerlo è già dire «voglio
  registrarlo», quindi sblocca la giornata da sé. Mandare in una schermata dove il modulo
  non c'è sarebbe un tasto che non fa niente.

Il giorno di riposo tiene la sua regola di sempre: le corse non si registrano comunque,
nemmeno a registro sbloccato.

### Le prove

`prove/testTurnoChiuso.mjs`, 64 misure. I turni si costruiscono attorno all'orologio di
adesso: una prova che vale solo alle dieci di mattina non è una prova.

- Senza turno e a turno finito il registro è fermo, con il riquadro al posto dei tasti;
  col turno in corso la corsa si registra davvero.
- «Sblocca la giornata» apre, la riga arancione compare, «Richiudi» rimette a posto, e lo
  sblocco di ieri oggi non vale più.
- Il turno di notte datato ieri tiene aperte tutt'e due le giornate (la prova ferma
  l'orologio del browser alle sette e mezza per poterlo vedere).
- Nel Registro spese sparisce anche il tasto «+ Nuova Spesa», e torna sbloccando.
- L'avviso della manutenzione apre la porta da sé e il modulo arriva con l'intervento già
  scelto.
- Il giorno di riposo: niente corse nemmeno sbloccato.
- Quello che è già registrato si apre, si corregge e si cancella.
- Il disegno a 320, 390, 768 e 1280 punti, tasti da 44, e il contrasto nei due temi
  (17,7:1 e 15,2:1 sul titolo).

## «Ultima volta a (km)» faceva vedere il numero sbagliato (versione 172)

Fatto il tagliando, la spesa si registra con il contachilometri del giorno. Se quella
cifra è sbagliata — 243.372 battuto al posto di 234.372 — si riapre «Modifica»
nell'intervento per correggerla. E lì dentro, fino alla 171, compariva il numero **di
partenza** (212.282, l'ultima volta prima che l'app guardasse), con una nota che diceva
«c'è una spesa registrata più avanti: è quella che conta».

Cioè: chi apriva proprio per correggere una cifra si trovava davanti un numero vecchio, e
correggendolo non cambiava niente — perché quel campo scriveva sul numero di partenza,
che una volta registrata la spesa non conta più.

Adesso **«Ultima volta a (km)» è sempre il numero che conta**. Appena c'è una spesa
registrata il campo mostra i chilometri scritti su quella spesa, lo dice sotto
(«Sono i chilometri scritti sulla spesa del 27/10/2026: correggendoli qui si corregge
quella spesa») e salvando corregge la spesa, non altro. Il numero di partenza resta dov'è
e torna buono solo se quella spesa viene cancellata.

### Un secondo difetto, nascosto nel primo

L'ultimo intervento era «quello con il contachilometri più alto». Sembra la stessa cosa
di «il più recente» e non lo è: la correzione di una cifra sbagliata è quasi sempre un
numero **più basso** di quello sbagliato, e con la regola del più alto non avrebbe mai
preso — la spesa si sarebbe corretta e il conto alla rovescia sarebbe rimasto fermo sul
numero sbagliato. Adesso vince la data; a parità di data, il contachilometri più alto.

Per lo stesso motivo una spesa registrata vale sempre più del numero di partenza, anche
quando il contachilometri scritto sopra è più basso: una spesa è un intervento vero con
la sua data, il numero di partenza è «prima che l'app guardasse».

### Le prove

`prove/testManutenzione.mjs` sale a 127 misure. Le nuove rifanno il giro per intero sul
caso vero — spesa registrata a 243.372, correzione a 234.372:

- aprendo «Modifica» il campo mostra 243.372, non 212.282, e dice da quale spesa arriva;
- salvando, la spesa diventa 234.372 — in memoria e sul disco — e il resto della spesa
  (categoria, importo) resta com'era;
- il conto alla rovescia segue il numero corretto e il traguardo si sposta a 264.372;
- il numero di partenza non viene toccato, e cancellata la spesa torna buono lui.

## Il riquadro nero attorno al campo dell'incasso (versione 171)

Toccando il campo dell'incasso per scriverci dentro usciva un rettangolo nero di tre
punti attorno al campo. È l'anello del fuoco della v167, e sulla tastiera ha tutto il
senso del mondo: chi gira l'app col tasto Tab non ha nessun altro modo di sapere dove è
finito. Col dito no — il cursore lampeggia già dentro al campo, la riga verde sotto dice
che è quello attivo, e in mezzo a una corsa un rettangolo nero è solo una cosa in più da
guardare mentre si batte un numero.

### Perché i browser lo accendono lo stesso

`:focus-visible` nasce apposta per distinguere il dito dalla tastiera, e sui **tasti**
funziona: toccandoli l'anello non compare, e non è mai comparso. Sui **campi in cui si
scrive** no: lì `:focus-visible` combacia sempre, anche per un tocco, perché subito dopo
si digita. È da manuale, e sulla maggior parte dei siti non si nota perché l'anello è
discreto; su un campo grande come quello dell'incasso, con tre punti di nero, si notava
eccome.

La differenza la fa adesso l'app: un ascoltatore su `pointerdown` segna che si è arrivati
col dito (o col mouse), e il `Tab` toglie quel segno. L'anello si spegne solo nel primo
caso, e solo su campi di testo, aree di testo, menu a tendina e il campo data invisibile.
`pointerdown` arriva **prima** che il campo prenda il fuoco, quindi l'anello non fa
nemmeno in tempo a comparire. Le frecce non riaccendono niente: dentro un campo muovono
il cursore, non il fuoco, e riaccendere l'anello mentre si corregge un numero sarebbe lo
stesso fastidio di prima.

### Le prove

`prove/testTastiera.mjs` passa da sette misure a quindici. Le sette di prima restano come
stavano — col Tab si gira per l'app, 36 comandi raggiunti, tutti con l'anello da 3 punti,
il più debole a 12,2:1 di contrasto di giorno e 11,2:1 al buio — e le otto nuove toccano
lo schermo per davvero, da telefono:

- toccando il campo dell'incasso ci si scrive dentro e **il riquadro nero non esce**;
- ma la riga sotto il campo diventa verde: spento un segnale, un altro c'è;
- col Tab l'anello torna subito, e tornando col dito si rispegne;
- nel modulo della spesa l'importo si scrive senza riquadro nero, con l'alone colorato
  che quel campo ha sempre avuto.

## La manutenzione programmata, che si conta in chilometri (versione 170)

Il libretto d'uso e manutenzione non parla di date: dice ogni quanti chilometri va
rifatto ogni intervento. Su un taxi che ne fa quarantamila l'anno sono traguardi che
arrivano in fretta e arrivano in mezzo al lavoro — se non lo ricorda qualcosa, il
tagliando lo scopri in officina con diecimila chilometri di ritardo.

Il contachilometri l'app ce l'aveva già: è quello dei turni, lo stesso che la scheda
del Parco Auto mostra da sempre. Mancava solo il traguardo.

### Gli interventi stanno sulla vettura

Nel Parco Auto, dentro la scheda della vettura in uso, c'è il riquadro **Manutenzione
programmata**: ogni intervento con il suo intervallo, l'ultima volta che è stato fatto,
il prossimo traguardo e quanto manca. Gli interventi di partenza sono i tre del libretto
della vettura di adesso:

| Intervento | Si rifà ogni | Ultima volta |
| --- | --- | --- |
| Tagliando olio e filtri | 30.000 km | 212.282 km |
| Service DSC (cambio automatico) | 70.000 km | 212.282 km |
| Cinghia distribuzione e pompa acqua | 130.000 km | 113.000 km |

Si modificano uno per uno — nome, intervallo, chilometri dell'ultima volta — e se ne
aggiungono altri. **Una vettura nuova nasce con gli stessi tre interventi ma senza i
chilometri dell'ultima volta**: quelli dipendono da quell'auto, usata o nuova che sia,
e li sa solo chi l'ha comprata. Finché non glieli dai l'intervento dice «da impostare»
e non avvisa di niente.

I tre numeri di partenza non vengono scritti sul disco da nessuna migrazione: la vettura
che c'era già li riceve ogni volta che servono, e diventano roba scritta solo al primo
salvataggio o alla prima modifica. Così non esiste un aggiornamento che possa partire
due volte, e una copia vecchia che arrivasse dal Cloud non cancella niente.

### L'avviso: a inizio turno, e basta

Un avviso che sta lì sempre si smette di leggerlo in tre giorni. Questo si fa vivo
**quando il turno di oggi è registrato** — cioè all'inizio del turno — e torna a ogni
turno finché l'intervento non è fatto. In un giorno di riposo non parte. «Più tardi» lo
mette via per quel turno soltanto.

Avvisa **al raggiungimento del chilometraggio**, non prima: nessun preavviso. Il primo
turno in cui il contachilometri ha passato il traguardo, l'avviso c'è.

Compare in cima a «Oggi» e ad «Andamento», e se i traguardi passati sono due dice tutti
e due, ognuno con il suo tasto.

### Dall'avviso alla spesa, e il conto riparte

Il tasto **Registra l'intervento** apre il Registro spese con il modulo già pronto:
categoria `Manutenzione`, tipo di intervento quello giusto, contachilometri già scritto.
Resta da mettere l'importo.

Sotto `Manutenzione` il modulo ha adesso un secondo menu — **Tipo di intervento** — con
le voci della manutenzione programmata di quella vettura. La spesa si salva come
`Manutenzione - Tagliando olio e filtri`: per i conti resta una spesa di manutenzione
(costo al chilometro, caselle fiscali, budget: niente cambia), e i riepiloghi la
raggruppano da soli sotto il nome dell'intervento.

**Un solo posto dove è segnato che è fatto: la spesa.** Il conto alla rovescia non ha
una memoria sua — riparte dall'ultimo intervento registrato fra le uscite, ai chilometri
scritti sulla spesa. Così una spesa corretta o cancellata si porta dietro anche il conto,
e non restano due verità diverse. Una spesa di manutenzione generica, o un pieno, non
azzerano niente.

Un intervento programmato non si può salvare come spesa ricorrente: dieci interventi
tutti allo stesso contachilometri, e il conto non saprebbe più a quale dar retta.

### Le prove

`prove/testManutenzione.mjs`, 116 misure. Le giornate e il contachilometri si seminano
attorno a oggi, non su una data fissa.

- I tre interventi del libretto con i loro intervalli e i chilometri di partenza, **senza
  che niente venga scritto sulla vettura**.
- Il conto alla rovescia: contachilometri a 233.000, prossimo tagliando a 242.282,
  mancano 9.282.
- L'avviso: zitto senza il turno di oggi, presente col turno registrato, via con «Più
  tardi», di nuovo al turno dopo, zitto in un giorno di riposo. E con due traguardi
  passati insieme — il caso vero — li dice tutti e due, con un tasto per ciascuno.
- Dall'avviso al modulo: si apre il Registro spese con categoria, intervento e
  contachilometri già a posto.
- Registrata la spesa: nome, contrassegno, chilometri e importo giusti; `categoriaBase`
  resta `Manutenzione` e la sottocategoria è l'intervento; il conto riparte a 273.100 e
  l'avviso non ne parla più.
- Quello che **non** deve azzerare niente: una manutenzione generica, un pieno, e il
  menu che si spegne cambiando categoria.
- Il Parco Auto: riquadro, modifica, aggiunta, cancellazione, e l'elenco che finisce
  scritto sulla vettura.
- I chilometri di partenza che restano dopo aver salvato la vettura, e la vettura nuova
  che nasce senza.
- Il giro del backup — la lezione della v161: gli interventi e la spesa escono e
  rientrano interi.
- Il disegno a 320, 390, 768 e 1280 punti su «Oggi», «Parco Auto» e il modulo della
  spesa: niente che sbordi, niente di tagliato, tasti da 44 punti. E il contrasto nei
  due temi: 17,7:1 e 15,2:1 sul nome dell'intervento, 7,6:1 e 6,9:1 sui chilometri.

### Due difetti che non c'entravano, trovati per strada

`prove/sbordo.mjs` misurava il Parco Auto da sempre, ma senza nessuna vettura in
archivio: mostrava «nessuna vettura», e la scheda con i conti non l'aveva mai vista
nessuno. Adesso la prova semina una vettura e i turni con il contachilometri vero — e la
prima cosa che ha trovato è che a 320 punti la scritta **CONTACHILOMETRI** usciva dalla
sua casella: quindici lettere senza un punto dove andare a capo. Adesso ce l'ha, e non
si vede quando lo spazio basta.

La riga dei chilometri dell'avviso era `text-gray-500`, 3,68:1 su bianco: sotto la soglia
di leggibilità, proprio sulla riga che dice quanto manca. È passata a `text-gray-600`,
7,56:1.

## Il tasto «Oggi» si vedeva poco (versione 169)

Nella 168 il tasto aveva il vestito del tasto `Ultimo` del riepilogo giornaliero:
una scritta grigia sottolineata, 11 punti, bianco al 55%. Sullo schermo vero
spariva fra le righe di servizio della scheda — «incassato · 17 corse», «1 turno ·
10,5 h». Un tasto che non si vede non esiste.

Adesso è una pastiglia **gialla piena**, scritta nera, stesso angolo arrotondato e
stessa altezza delle frecce `‹ ›`: lì dentro il giallo è il colore delle cose che si
premono — le frecce, il numero che conta, la striscia in cima all'app. Il contrasto
della scritta passa da 6,2:1 a 11,6:1, e la pastiglia stacca dalla scheda di 12,2:1
al chiaro e 8,5:1 al buio.

### Due punti di troppo

Riempire il tasto lo ha allargato da 45 a 50 punti, e su un telefono da 390 la riga
della testata — frecce, data, «Oggi», × — ne avanzava **uno solo**: il gruppo di
destra se ne andava a capo da solo, lasciando la pastiglia orfana su una riga sua.
Gli spazi dentro quel gruppo sono scesi da 8 a 6 punti, e adesso ci sta. Più stretto
di così va a capo lo stesso, ed è giusto: meglio una riga in più che la data tagliata.

La prova lo misura (`a 390 punti sta sulla riga della data`), così un ritocco futuro
non si rimangia quei due punti senza accorgersene. In tutto `prove/testOggi.mjs` fa
57 misure.

## Un tasto «Oggi» nella scheda Giornate (versione 168)

Si controlla un giorno qualsiasi del mese con le frecce `‹ ›`, e poi per tornare alla
giornata di oggi tocca contare i giorni a rovescio o aprire il calendario di sistema.
Adesso nella testata compare un tasto **Oggi** che ci riporta in un colpo.

### Dove sta, e perché non accanto alle frecce

La riga della testata è stata guadagnata punto per punto: a 320 punti di larghezza ci
stanno due frecce da 44 e la data, e nient'altro. Un tasto in più lì dentro avrebbe
ripetuto il difetto della versione 157, dove «mercoledì 28» arrivava tagliato.

Il tasto sta quindi nel **gruppo di destra**, lo stesso dove già stanno la pastiglia
«in turno» e la × che toglie il filtro: da quella parte della riga il gruppo va a capo
tutto intero quando non ci sta, invece di stringere la data. Il vestito è quello del
tasto `Ultimo` del riepilogo giornaliero — una scritta sottolineata da 11 punti, alta 44
come ogni tasto dell'app.

### Compare solo quando serve

L'app si apre già sulla giornata di oggi: un tasto che porta dove sei già è solo rumore
in una riga piena. Compare quando il giorno guardato **non** è oggi — comprese le
«tutte le giornate», quando il filtro giorno è stato tolto — e si toglie di mezzo da solo
appena ci si arriva.

### Il caso che si vedrebbe solo a gennaio

Il filtro giorno della scheda Giornate si spegne da solo quando il giorno non appartiene
all'anno di esercizio scelto: altrimenti l'elenco sembrerebbe vuoto senza motivo. Con
l'anno scorso selezionato, un tasto che si limitasse a mettere il filtro su oggi lo
avrebbe visto spegnere un istante dopo — e sembrerebbe un tasto rotto.

`vaiAOggiGiornate()` torna quindi prima all'anno corrente, chiamando la `cambiaAnno()` che
già sa tutto quello che il cambio d'anno deve azzerare, e solo dopo mette il giorno. Il
filtro per mese invece si lascia come sta: il giorno gli passa davanti, e chi poi toglie
il giorno ritrova il mese che aveva scelto, esattamente come fanno da sempre le frecce.

### Le prove

`prove/testOggi.mjs`, 53 misure. Le giornate si seminano **attorno a oggi**, non su una
data fissa: una prova che vale soltanto nell'ottobre 2026 non è una prova.

- Sulla giornata di oggi il tasto non c'è; tre frecce indietro e compare.
- Premendolo si torna a oggi, il giorno si ricorda anche alla riapertura, la testata
  mostra la data giusta e il tasto si toglie da solo.
- Senza filtro giorno il tasto c'è e funziona; con un mese selezionato porta a oggi e il
  mese resta quello.
- Con l'anno scorso selezionato riporta all'anno corrente **e** il filtro resta su oggi.
- A 320, 390, 768 e 1280 punti: pagina che non sborda, niente testo tagliato nella
  scheda, tasto dentro la scheda, alto 44, e la testata in due righe al massimo. La
  misura si fa nella riga più piena che si possa avere — giorno diverso da oggi (tasto
  «Oggi» e ×) **più** la pastiglia «in turno» — e quella riga esiste solo col turno di
  notte: cominciato ieri alle 23, ancora in corso stamattina, guardando la giornata di
  ieri. Per vederla la prova ferma l'orologio del browser alle sette e mezza.
- Chiaro e scuro: contrasto della scritta 6,2:1 e 9,3:1, e la cornice del fuoco da
  tastiera che si stacca dalla scheda scura (18,7:1 e 13,1:1).

## La navigazione da tastiera, e perché il redesign non si è fatto (versione 167)

Richiesta: un redesign completo, con design system, nuova identità visiva e revisione di
tutte le schermate. Prima di toccare un file, le cose sono state **misurate**. Il risultato ha
ribaltato la diagnosi di partenza due volte.

### Prima misura: i tasti

Contando le stringhe delle classi: **108 «vestiti» diversi per 164 tasti, 75 usati una volta
sola**. Sembrava il difetto più grosso dell'app.

Contando i tasti **disegnati sullo schermo**: **37 forme**, non 108. E di 181 tasti,
**138 sono alti esattamente 44 punti** e **130 hanno lo stesso angolo**. La regola dei 44px
(v72) e la scala degli angoli (v158) li uniformavano già: la varietà stava nelle stringhe, non
negli occhi.

### Seconda misura: gli spazi

Contando le classi: ~70 valori distinti fra imbottiture, margini e distanze, compresi 1.5, 2.5
e 3.5.

Misurando le distanze **renderizzate** fra elementi: 16px (72 volte), 12px (44), 24px (39),
8px (34), 20px (16), 32px (7). Su circa 280 distanze, **oltre il 95% sono multipli di 4**.
Fuori griglia restano una manciata di valori: 10, 14, 21, 26.

### Quindi

Il linguaggio visivo c'era già, costruito e verificato nelle versioni dalla 89 alla 166: scala
dei corpi, scala degli angoli, colore spostato dal fondo all'accento, modo scuro con il
contrasto misurato a tre larghezze, reazione al tocco, zone sicure, bersagli da 44 punti.

Rifarlo da zero avrebbe voluto dire rompere roba verificata per riottenere, con mesi di
difetti nuovi, quello che c'era già — e contro le regole stesse del brief (punti 2, 3 e 12
della sua Fase 5).

**Un buco vero però c'era, ed era totale.**

### Girare l'app con il tasto Tab: non si vedeva niente

Zero regole di focus in tutta l'app, e **95 elementi con `outline-none`**, che spegne anche il
contorno che il browser metterebbe da solo. Chi usa un Mac senza toccare lo schermo, o un
tastierino sull'iPad, premeva Invio tirando a indovinare.

Adesso ogni comando raggiunto col Tab mostra un anello da 3 punti, staccato di 2, e il colore
lo decide la **superficie** su cui l'anello viene disegnato.

### Tre errori miei, tutti trovati dalla prova

1. **Avevo legato il colore al tasto.** Ma l'anello si disegna *fuori* dall'elemento: sta sul
   fondo del genitore. Il tasto «Oggi» è una pastiglia gialla dentro la scheda scura, e un
   anello scuro lì spariva — contrasto **1,15** su 3 che ne servono.
2. **Avevo schiarito l'anello nella striscia gialla.** Bianco su giallo: **1,53**.
3. **Il campo data trasparente.** Sopra la data scritta per esteso c'è steso un campo
   invisibile che apre il calendario: qualunque anello gli si metta addosso non si vedrà mai.
   Va sul riquadro che lo contiene. E lì `:focus-visible` non scatta affatto — su un campo
   data a cui si è tolto l'aspetto nativo Chromium non lo fa scattare, misurato, non supposto:
   per quell'unico elemento si guarda `:focus`.

La forma finale è una riga sola: il colore si posa sulla superficie (`.eroe`, `.eroe *`,
`.bg-gray-900 > *`), così lo eredita anche chi l'anello se lo prende per conto d'altri.
`.bg-gray-900 > *` e non `.bg-gray-900` perché quella classe veste sia i pannelli scuri sia i
tasti neri: dentro un pannello l'anello va chiaro, ma un tasto nero ha l'anello *fuori* di sé,
sul fondo chiaro della pagina, e lì deve restare scuro.

### Due errori della prova, non dell'app

La prova bocciava l'app anche quando l'app aveva ragione:

- misurava **l'elemento trasparente** invece del riquadro che porta l'anello;
- campionava un istante in cui `document.activeElement` puntava ancora a un elemento che il
  fuoco l'aveva già perso — e lì nessun anello *deve* esserci.

Entrambi verificati mettendo a fuoco lo stesso campo a mano: l'anello c'era.

### Le prove

`prove/testTastiera.mjs`: preme **Tab per davvero**, 36 comandi raggiunti, e per ognuno misura
che l'anello ci sia e che si veda contro il fondo su cui è disegnato. Di giorno il più debole
sta a **12,22**, al buio a **11,23**, dove ne servono 3. E col mouse l'anello deve restare
spento, che su un telefono sarebbe un cerchio acceso attorno a ogni cosa toccata.

### Le due rifiniture fatte

Gli unici due angoli fuori da ogni scala, tutti e due in classi dell'app: i tasti del metodo
di pagamento da 12 a 14 punti (erano l'unico angolo diverso in una fila), e le caselle dentro
la scheda scura da 9,6 a 10.

### Quello che resta fuori, dichiarato

Dodici tasti con corpi di testo fuori dalla terna (18, 14 e 11 punti) e sedici con il testo in
tondo invece che in grassetto. Sono marginali e alcuni sono voluti — il corpo da 14 dei tasti
del metodo è stato calibrato nella v142 perché «Satispay» e «App / Voucher» non andassero a
capo a 375 punti. Toccarli senza una ragione visiva vera è rischio gratuito.

## Le ore che scrivi tu chiudono il turno (versione 166)

Un turno nasce con un orario di fine: «Le otto» va dalle 8:00 alle 20:00. Finché quell'ora non
arriva, l'app lo considera **in corso** e conta il €/h sulle ore passate dall'orologio — è il
contatore dal vivo, che si aggiorna ogni minuto mentre lavori.

Ma le ore si possono correggere: si smette prima per un impegno e si scrive **10** al posto di
12. Quella correzione però non toccava né l'inizio né la fine, e il conto guardava **solo
quelli**. Risultato: il turno restava «in corso» fino alle 20:00 e il €/h continuava a
scivolare.

Misurato, con 400 € incassati e 10 ore scritte a mano:

| momento | il turno dice | €/h mostrato |
| --- | --- | --- |
| appena scritto | in turno | 39,98 |
| mezz'ora dopo | in turno | 38,07 |
| un'ora dopo | in turno | 36,34 |
| un'ora e mezza dopo | in turno | 34,76 |
| alle 20:00 | finito | 40,00 |

Due ore di numero sbagliato, e poi il salto al valore giusto all'ora di fine che non è stata
lavorata.

Adesso, **quando le ore lavorate raggiungono quelle dichiarate, il turno è finito**: 400 € in
10 ore fanno 40 €/h, e ci restano.

### Il commento nel codice aveva già previsto il caso

Nella funzione che salva la modifica c'era scritto: *«Le ore restano modificabili in qualsiasi
momento, anche molto dopo aver registrato il turno: capita di finire prima per un impegno e
accorgersene dopo»*. L'intenzione c'era. Mancava il collegamento: il salvataggio scriveva
`ore`, e chi decide se il turno è in corso leggeva `inizio` e `fine`.

### Quello che NON doveva cambiare, e non cambia

La correzione sta in una riga sola, ma tocca il cuore del contatore dal vivo. Quindi la prova
verifica soprattutto i casi che devono restare identici:

- **il turno normale a metà** — «Le otto» dichiara 12 ore in una finestra di 12, quindi le
  raggiunge esattamente alle 20:00: niente cambia, e nel frattempo il €/h resta quello dal
  vivo;
- **lo Spezzato** — dichiara 12 ore in una finestra di 14, con 2 ore di pausa in mezzo. La
  pausa era già tolta prima del confronto, quindi le ore guardate sono quelle lavorate
  davvero: a 13 ore dall'inizio ne risultano 11, ed è giusto;
- **il turno non ancora cominciato** e **la giornata di riposo**, che non sono turni in corso;
- **zero ore dichiarate**, dove vale l'orologio come prima;
- **due turni nello stesso giorno**, dove le ore del turno chiuso si sommano a quelle fatte
  finora in quello aperto.

`prove/testOreTurno.mjs`, 19 controlli. Il turno si costruisce **attorno all'ora in cui la
prova gira**, così vale a qualunque ora, e si guarda come si comporta mezz'ora, un'ora, due ore
più avanti. Tolta la riga, la prova fallisce e mostra le ore che scivolano: `10, 10.5, 11,
11.5`.

## Al buio la barra laterale restava accesa (versione 165)

Su iPad e sul computer, in modo scuro, la barra laterale restava **gialla piena** — una
colonna accesa alta tutto lo schermo — e dentro le scritte erano diventate **chiare**, perché
il modo scuro le aveva schiarite tutte.

Crema su giallo. Misurato: **1,17** di contrasto, dove ne servono 4,5.

| | |
| --- | --- |
| voci del menu illeggibili | **11 su 14** |
| contrasto delle voci | 1,17 (serve 4,5) |
| l'anno nel menu | 1,08 — scuro su scuro |

Il contenitore forzava scuro, i figli forzavano chiaro: la barra ha su di sé `bg-yellow-400` e
`text-gray-900`, e una regola della v160 protegge le scritte nere sui tasti gialli. Ma ogni
voce del menu porta il suo `text-gray-800`, che in modo scuro diventa chiaro e vince
sull'eredità.

Adesso la barra si scurisce come la striscia del telefono — che era già stata scurita nella
v160 — e il giallo torna dov'è utile: la voce aperta e l'etichetta dell'anno. Da 11 scritte
rotte a **zero**, la peggiore da 1,17 a 13,29.

### Perché la prova non l'aveva visto: girava solo sul telefono

`testScuro.mjs` misurava il contrasto di ogni scritta — 634 di esse — e diceva che andava
tutto bene. Però girava **a una sola larghezza, 390 punti**. Da tablet in su compare la barra
laterale, che sul telefono **non esiste**: era semplicemente fuori dal campo visivo della
prova.

E c'era un secondo limite: guardava solo dentro `#main-container`. La barra laterale e la
striscia in cima stanno fuori di lì.

Adesso gira a **tre larghezze** — telefono, tablet, computer — e guarda **tutta** la pagina.
Da 634 scritte misurate a **2.256**.

### E ne ha trovata subito un'altra

Appena allargato lo sguardo, il numero di versione nella striscia del telefono: **3,90**.
L'avevo smorzato io al 55% nella v160 per non farlo gridare, e a quel punto non si leggeva
più. Al 70% fa 5,47 e resta comunque discreto. Calcolato, non aggiustato a occhio.

Era lì da cinque versioni, in cima a ogni schermata del telefono, e la prova non poteva
vederlo perché stava fuori dal contenitore che guardava.

## Il logo spingeva il titolo fuori dal menu (versione 164)

Sul Mac, con un logo caricato, «TaxiManager» nel menu laterale usciva dal menu e finiva sopra
il contenuto.

Il menu è largo 208 punti (256 sugli schermi grandi). Con il taxi disegnato, largo 32, accanto
ci stava «TaxiManager» e tutto tornava. Con un **logo vero** — una targhetta con dentro una
scritta, che è come sono fatti i loghi dei radiotaxi — servivano **284 punti in 207**: il
titolo usciva di settantasei.

Affiancare non ci sta e basta. Quindi, **solo quando c'è un logo**, la testa del menu si mette
in colonna: il logo prende tutta la larghezza che vuole, e il titolo con i suoi due righini
sta sotto, intero. Senza logo non cambia niente.

Misurato prima e dopo: il titolo passa da **76 punti fuori** a **54 dentro**.

### Perché non se n'era accorto nessuno

La prova degli sbordi c'era già e girava a sette larghezze. Non l'ha visto per **tre** motivi,
tutti e tre sistemati:

1. **Non metteva mai un logo.** È arrivato nella v161 e il semenzaio della prova non è stato
   aggiornato: senza logo, nel menu ci sta tutto. Adesso ne mette uno largo, come sono quelli
   veri.
2. **`h1` non era fra i tag che guardava** (`div, p, span, td, button`). Il titolo del menu è
   un `h1`. Adesso ci sono anche `h1, h2, h3, label, a`.
3. **Cercava la cosa sbagliata.** Guardava il testo tagliato *dentro* il suo riquadro, e se la
   pagina intera sbordava. Ma qui il testo non era tagliato e la pagina non sbordava: a
   tagliare era il menu stesso. Da fuori sembrava tutto a posto.

Il controllo nuovo è quello che mancava: **chi esce dal proprio contenitore**. Per ogni
elemento dentro il menu, la striscia in cima e il contenuto, si confronta il suo rettangolo
con quello della cassa che lo contiene.

Rimettendo il difetto com'era, la prova dice: `h1 «TaxiManager» esce da aside di 63px`.

### Una distinzione che è costata un secondo giro

Al primo tentativo il controllo nuovo segnalava anche le linguette di Gestione. Ma quelle
stanno in una fila che **scorre di lato**: le prime sono fuori a sinistra, ed è giusto così —
dalla v158 la fila si sposta apposta per centrare quella aperta.

Quindi si salta quello che ha sopra di sé un contenitore che **scorre** (`auto`, `scroll`). Un
contenitore che **taglia** (`hidden`) no: quello è proprio il caso da scoprire.

## «Copia salvata: nessuna» — tre stati invece di due (versione 163)

Il riquadro in «Backup e impostazioni» confronta due cose: la **pagina** (l'app che stai
guardando) e la **copia salvata** (il service worker, che è quello che serve al telefono i
file dell'app — la pagina stessa, le icone, il manifesto). Quando le due non coincidono i
difetti diventano impossibili da capire, ed è per questo che il riquadro esiste.

Diceva però solo due cose: *allineate* oppure *NON allineate*. E «copia vecchia» e «copia che
non c'è ancora» sono due situazioni diverse che vogliono due risposte diverse.

### Il consiglio che non si poteva eseguire

Con **nessuna** copia installata, il riquadro diceva «NON allineate», spiegava che «a servire
i file è la copia salvata» — cioè che qualcosa di vecchio stava servendo i file, mentre non
stava servendo niente nessuno — e offriva il tasto **«Butta via la copia salvata e rifalla»**:
un'istruzione che non si può eseguire, perché copia non ce n'è.

Adesso sono tre stati:

| Stato | Cosa dice | Tasto |
| --- | --- | --- |
| copia = pagina | tutto allineato, in grigio | nessuno |
| copia più vecchia | NON allineate, in giallo | «Butta via la copia salvata e rifalla» |
| nessuna copia | non ancora installata, in grigio | nessuno |

Il terzo spiega anche l'unica conseguenza vera: finché la copia non c'è, **l'app non si apre
senza campo**. È la copia che la tiene disponibile in garage o in un sottopasso.

### L'avviso che restava acceso quando non valeva più

Difetto peggiore del primo. La risposta alla domanda «copia, che versione sei?» veniva chiesta
**una volta sola** per sessione e poi tenuta. Ma subito dopo un aggiornamento — o dopo aver
svuotato i dati del sito — la copia ci mette qualche istante a prendere il comando: se l'app
chiedeva proprio in quel momento si sentiva rispondere «nessuna», se lo segnava, e teneva il
riquadro acceso **per tutto il tempo che l'app restava aperta**, anche dopo che la copia aveva
preso il comando un secondo dopo.

Ora una risposta vera (un numero) si tiene, un «nessuna» no: si richiede. E quando la copia
prende il comando l'app lo sente (`controllerchange`) e **la riga si raddrizza da sola**,
senza chiudere e riaprire niente.

### La prova che ha quasi rotto l'app

Per provare l'arrivo di una versione nuova, `testSW.mjs` ne deve fabbricare una: scrive
`v999` dentro `sw.js` e alla fine lo rimette com'era. Quel «alla fine» era un `finally`, e un
`finally` non gira se il processo muore prima — basta mandare l'uscita della prova in `head`,
che chiude il tubo e fa morire node a metà.

È successo proprio mentre lavoravo a questa versione: **`sw.js` è rimasto a `v999` nel
repository**. Un commit distratto avrebbe mandato a chi usa l'app un numero di versione falso,
rompendo gli aggiornamenti per tutti. Me ne sono accorto perché la prova, al giro dopo,
falliva su un numero che non c'entrava niente.

Adesso l'originale si mette da parte **su disco** prima di toccare qualunque cosa, e la prima
cosa che la prova fa al giro successivo è rimetterlo a posto. Anche se un giro muore di colpo,
il prossimo ripara. Verificato facendo il danno apposta.

### Le prove

Dentro `testSW.mjs`, che è l'unica che gira su HTTP vero e quindi l'unica dove un service
worker esiste davvero: senza copia la riga deve dire «non ancora installata» e **non** offrire
di buttarla via; presa il comando, **senza riaprire l'app**, deve dire «tutto allineato».
Rimettendo il congelamento com'era, la prova fallisce.

## La via d'uscita da un modulo aperto per sbaglio (versione 162)

Aprendo il modulo completo — corsa, spesa o turno — in fondo c'erano due tasti, e **salvavano
tutti e due**: «Salva e avanti» e «Salva e basta». Il secondo sembra un'uscita e non lo è:
chiude *dopo* aver salvato. Chi apriva il modulo sbagliando tasto non aveva nessun modo di
tornare indietro se non chiudere e riaprire l'app.

Una via d'uscita c'era, ma scritta **sopra** il modulo («Chiudi il modulo completo»). Quando
te ne accorgi stai guardando i tasti in fondo, e lassù non ci torni.

### Perché il tasto sta in due posti

- **In cima**, una crocetta accanto al titolo: è lì che sei nell'istante in cui capisci di
  aver sbagliato, perché il modulo si è appena aperto.
- **In fondo**, insieme agli altri tasti: è lì che lo si va a cercare dopo aver letto il
  modulo.

Sono i due punti in cui uno guarda, e costano una crocetta e una parola.

### Chiede conferma solo se c'è qualcosa da perdere

Modulo intonso: si chiude e basta. È il caso del tasto sbagliato, e non deve costare una
domanda. Con qualcosa scritto dentro, prima chiede — e dicendo no resta tutto com'era.

Il primo tentativo guardava se i campi erano **pieni**, e sul modulo del turno chiedeva
sempre: quello nasce già compilato, con i km del turno prima e le ore del tipo scelto.
Chiedere «perdi quello che hai scritto» a chi non ha scritto niente è proprio il fastidio da
evitare.

La differenza il browser la sa già: `defaultValue` è il valore con cui il campo è nato,
`value` è quello che c'è adesso. Diversi vuol dire che ci hai messo mano tu. Niente attributi
da aggiungere, niente da ricordarsi al prossimo campo.

### Il rischio che non si vede guardando

Un tasto dentro un `<form>`, senza `type="button"`, **è un submit**. Un «Annulla» fatto così
salverebbe invece di annullare — e la schermata farebbe esattamente la stessa cosa in tutti e
due i casi: il modulo si chiude. Te ne accorgeresti dopo, trovando una spesa che non hai mai
voluto registrare.

`prove/testAnnulla.mjs` lo verifica nel modo in cui si vede davvero: scrive 42,50, preme
Annulla, conferma, e poi **conta i movimenti**. Se sono aumentati, il tasto stava salvando.

### Le prove

38 controlli, gli stessi su tutti e tre i moduli: il tasto c'è in cima e in fondo, nessuno dei
due è un submit, a modulo intonso non chiede niente e non salva niente, con qualcosa scritto
chiede una volta sola, dicendo no resta aperto con i dati dentro, dicendo sì si chiude senza
salvare, e la crocetta in cima fa la stessa cosa.

In fondo c'è anche il controllo opposto, che serve quanto gli altri: **«Salva e basta» deve
continuare a salvare**. Un tasto messo male dentro un modulo può rompere anche l'invio.

## Il tuo logo al posto del taxi disegnato (versione 161)

Da **Gestione → Backup e impostazioni → Dati del titolare → Logo**: scegli un'immagine e
quella prende il posto del taxi disegnato, in cima sul telefono e nel menu sul computer.

**Il nome resta.** La striscia in cima mostra già il tuo nome quando la scheda è compilata, e
quello dice con quale scheda stai lavorando — su un telefono che passa di mano conta più del
marchio. Il logo sostituisce il simbolo, non te.

### Perché non si è riusato il compressore delle foto

Quello che c'era, fatto per le foto sulle note, produce **JPEG**. Il JPEG non sa cosa sia la
trasparenza: un logo ritagliato sarebbe finito dentro un rettangolo bianco appiccicato sulla
striscia gialla, con i bordi sporchi attorno alle scritte.

Il compressore del logo prova prima il **WebP**, che pesa meno, e tiene il **PNG** se il
telefono il WebP non lo sa scrivere. Safari lo sa fare dal 2020, ma se non lo sapesse fare
`toDataURL` restituirebbe un PNG **senza dirlo** — quindi si controlla cosa è uscito davvero
invece di fidarsi del nome che si è chiesto.

L'immagine viene rimpicciolita a 128 punti d'altezza (in cima si vede a 24) e tenuta sotto i
60 KB.

### Perché sta dentro la scheda e non nel magazzino delle foto

La scheda del titolare viaggia **già** nel backup, nell'esportazione e sul Cloud. Mettendo il
logo lì, si ritrova sul secondo telefono e dopo un ripristino senza una riga di codice in più.
Le foto delle note stanno a parte perché sono tante e pesanti; il logo è uno solo e sta in
qualche decina di kilobyte.

Il logo segue la stessa strada del **colore del turno**: non è un campo di testo, quindi va
nella bozza mentre lo scegli e viene raccolto quando salvi. Senza quella riga, salvando la
scheda il logo sparirebbe — e infatti la prova lo verifica apposta.

### Il buco che si nascondeva nel ritorno

Il logo finiva nel file del backup. Ma il **ripristino** filtra i campi della scheda con un
elenco di nomi, e `logo` in quell'elenco non c'era: rientrando veniva buttato via, in
silenzio. Il file era giusto, l'app lo scartava.

Non si vede guardando il codice che scrive, né quello che legge: si vede solo **facendo il
giro intero**, uscire e rientrare. Da qui in poi lo fa la prova a ogni giro.

Già che il logo è l'unico campo della scheda che non è una parolina — finisce nell'indirizzo
di un'immagine, e un file di backup può scriverlo chiunque — al ritorno si controlla che sia
davvero un'immagine incorporata e che non sia enorme. Un «logo» che è un copione o una pagina
viene scartato, e la prova prova anche quello.

### Al buio

Di giorno la striscia è gialla, cioè chiara, e un logo con l'inchiostro scuro — come sono
fatti quasi tutti — ci si legge sopra benissimo. Di notte la striscia è scura e lo stesso logo
ci sparirebbe dentro: sotto gli si mette una piastrella chiara, come un adesivo. Non è
bellissimo, ma un logo che non si vede è peggio. Di giorno la piastrella non c'è.

### Le prove

`prove/testLogo.mjs`, 24 controlli, fa il giro come lo fa chi lo usa: sceglie un file, lo
vede comparire in cima, controlla che la trasparenza sia sopravvissuta alla compressione,
salva la scheda, riapre l'app, esporta, ripristina, e infine lo toglie e verifica che torni il
taxi disegnato **e che il resto della scheda non si sia mosso**.

Tolte a mano, una per una, le due righe che contano — quella che raccoglie il logo al
salvataggio e quella che lo lascia rientrare dal backup — la prova fallisce e dice quale.

### Una cosa trovata per strada, che col logo non c'entra

La prova del modo scuro semina giornate attorno a **oggi**: girando in un giorno diverso
tocca dati diversi, e stavolta ha pescato un incasso col metodo «App». Il blu di quel metodo
sulla scheda scura faceva **4,29** di contrasto, sotto il 4,5 — era lì dalla v160 e si vedeva
solo in quel caso.

Gli altri quattro colori reggevano (verde 6,26, giallo 7,12, rosso 5,74, celeste 6,54). Il blu
è stato schiarito di un gradino: 6,05. Vale la pena dirlo perché mostra una cosa della prova:
non è congelata, continua a cercare su dati nuovi.

## Il modo scuro (versione 160)

Un tassista lavora anche di notte, con il telefono acceso nel supporto. Un'app bianca a
mezzanotte è una pila in faccia, e si smette di guardarla proprio quando servirebbe.

Da **Gestione → Backup e impostazioni → Aspetto**: *Automatico* (come ce l'ha il telefono),
*Chiaro*, *Scuro*. La scelta resta anche riaprendo l'app.

### Il verso non è «invertire»

Di giorno la carta è chiara e la scheda importante è nera: il nero risalta perché intorno è
chiaro. Invertendo, di notte quella scheda diventerebbe **bianca** — un rettangolo acceso in
faccia, cioè esattamente quello da cui si scappa.

Quindi di notte la scheda importante non si ribalta: **resta scura e sale**, e a tenerla in
evidenza ci pensa il giallo, che è già il colore dell'app. Stessa cosa per la striscia in
cima: di giorno è gialla piena, di notte il giallo passa dal fondo alla scritta. È lo stesso
scambio della v159 con le schede colorate.

I neri sono **caldi**: non `#000` e non il grigio-blu di Tailwind, ma gli stessi marroni
molto scuri della carta calda del modo chiaro, visti dall'altra parte.

### Niente lampo bianco all'apertura

La scelta la applica un copione che sta **in testa alla pagina**, prima del foglio di stile e
prima del corpo. Se la decisione arrivasse dopo che l'app si è disegnata, all'apertura si
vedrebbe un lampo bianco e poi il buio — di notte, in macchina, quel lampo è il difetto
peggiore di tutti.

Quello stesso copione tiene aggiornato anche il colore della barra di sistema del telefono, e
se il telefono passa da chiaro a scuro mentre l'app è aperta (e la scelta è «Automatico»)
l'app segue, senza doverla riaprire.

### Di giorno non è cambiato niente, e si può dimostrare

Tutto il modo scuro sta in **un blocco solo**, e ogni regola comincia con
`:root[data-tema="scuro"]`. Vuol dire che di giorno quel blocco **non esiste**.

Non è una promessa, sono due misure:

- si leggono tutti i colori di tutte le schermate in modo chiaro, prima e dopo, e non ne
  spunta uno nuovo (330 colori su 12 schermate);
- si contano le parentesi del foglio di stile e si verifica che **tutti e 152 i selettori**
  del blocco siano prefissati. Togliendone uno a mano, la prova lo nomina.

La seconda resta di guardia per sempre: il confronto col «prima» si fa una volta, questa no.

### Come si trova quello che l'occhio non trova

Guardare tredici schermate al buio non basta: una scritta grigia su fondo grigio si nota solo
se ci si ferma proprio lì. `prove/testScuro.mjs` **calcola il contrasto** di ogni scritta
contro il fondo su cui sta davvero — risalendo i genitori e tenendo conto delle trasparenze —
e confronta con la soglia dello standard: 4,5 per il testo normale, 3 per quello grande.

634 scritte misurate. Al primo giro ne sono cadute parecchie, e **nessuna di quelle si vedeva
a occhio**:

| Cosa | Era | Perché |
| --- | --- | --- |
| «COSTO GIORNO», «MARGINE» dentro la scheda scura | 3,45 | la scheda di notte non è più nera: è salita, e le scritte tenui non reggono più |
| frecce `›` e puntini di separazione | 2,46 | il grigio che avevo scelto era troppo scuro |
| «dal budget», «L'importo proposto…» | 3,88 | avevo saltato le tonalità `-400` e `-500` dei testi colorati |
| «Elimina» | 4,06 | idem, sul rosso |
| il simbolo `€` accanto alla cifra grande | 2,46 | è apposta tenue, e sul nero di giorno si legge; sul grigio caldo di notte no |

I colori nuovi non li ho scelti a occhio: li ho **calcolati**. `#5e584d` dava 2,46,
`#8a8275` dà 4,56.

La stessa prova cerca anche i rettangoli **chiari e spenti** rimasti indietro, e ne ha trovati
quattro: i grigi con la trasparenza (`bg-gray-50/50`) sono classi a sé e hanno il colore
scritto dentro, quindi cambiare la carta non li toccava. Stavano dentro il foglio del
commercialista.

### Due famiglie di colori che il primo inventario non aveva visto

Avevo contato le classi dentro gli attributi del markup. Ma i colori delle giornate nel
calendario e i quadratini di Gestione stanno **dentro due elenchi scritti in codice**: `amber`
e `stone` non comparivano, e infatti nello scatto si vedevano due riquadri accesi in mezzo al
buio. Si trovano solo cercando in tutto il file.

### Il foglio per il commercialista resta chiaro

Si stampa su carta bianca. Col telefono in modo scuro, senza rimettere i colori di giorno,
uscirebbe un foglio con le scritte chiare su bianco — quasi vuoto — e una cartuccia di nero
spesa per i fondi. C'è un controllo che mette il browser in modalità stampa e misura che le
schede siano tornate bianche.

### Una cosa trovata e NON sistemata

I sei colori della licenza (Bianco, Giallo, Verde, Rosso, Blu, Nero) non sono scelte grafiche:
sono il colore stampato sulla licenza, quello che dice quali giorni tocca lavorare. Scritto in
bianco sul verde fa **3,30** di contrasto, sotto la soglia — e vale uguale di giorno, non è
una cosa portata dal modo scuro.

Ritingere quel verde vorrebbe dire scrivere sullo schermo un colore diverso da quello che c'è
sul documento. La stessa scritta in **nero** sullo stesso verde farebbe **6,36**: il rimedio
c'è, costa cambiare anche il modo chiaro, e quindi non è roba di questa versione. Sta scritto
nella prova, accanto all'eccezione, così non si perde.

## Il colore si sposta: dal fondo alla barretta (versione 159)

Nell'app c'erano **270 riquadri con lo sfondo colorato**, su sette tinte. In Rendimento ne
stavano quattro di fila — uno nero, uno bianco, uno verdino, uno rosa — e ognuno diceva
«guarda me». Quando tutti dicono guarda me non si guarda niente per primo: è lo stesso errore
che l'app aveva nei pesi del carattere prima della v89.

Il colore non sparisce, **cambia posto**. Il riquadro torna bianco come tutti gli altri e la
tinta resta in una barretta sul fianco e nel colore dell'etichetta. Il verde continua a dire
«bene» e il rosso «male», ma a dirlo per primo adesso è il numero.

### Una classe più una tinta, invece di trentanove combinazioni

Dei riquadri grossi colorati, **30 sono diventati** `riquadro-tinto` più una tinta:

```
bg-green-50 border border-green-200 rounded-xl p-3 hover:bg-green-100 transition-colors
    ->  riquadro-tinto tinta-verde rounded-xl p-3
```

Cinque tinte in tutto (gialla 15 volte, rossa 7, verde 4, indaco 3, arancio 1), definite in un
posto solo.
La prossima scheda non va inventata, si sceglie.

Tre cose decise con cura, e tutte e tre sbagliando prima:

- **La barretta è un'ombra dentro, non un bordo.** Un bordo spesso segue l'arrotondamento e
  sugli angoli larghi diventa una mezzaluna. Un'ombra dentro resta dritta e la curva la
  taglia — è la stessa tecnica che l'app usa già per la riga da verificare nei corrispettivi.
- **L'arrotondamento resta una scelta del markup.** Scritto nella classe, avrebbe vinto su
  `rounded-2xl` (la regola sta dopo Tailwind) e le schede grandi avrebbero perso la loro misura.
- **Il filo è quello pieno, non quello chiaro.** Misurando dove stanno davvero questi riquadri
  è venuto fuori che **tutti e dieci quelli visibili a quel momento stavano dentro una scheda
  bianca**, non sul fondo color carta: lì un filo quasi bianco non si vede proprio.

### I nove motivi per cui un fondo colorato resta

Non è una svista, è un elenco. Sono i posti dove il colore sta facendo un lavoro:

| Dove | Perché resta |
| --- | --- |
| riga del prospetto corrispettivi | aspetta un controllo: il giallo è il segnale |
| caselle dentro la spiegazione del costo | sono tasselli di un blocco, non schede |
| corsa aperta in modifica | il verde dice che è un incasso |
| spesa aperta in modifica | il rosso dice che è un'uscita |
| fascia in fondo al prospetto | chiude la tabella |
| tasto bianco che si scalda sotto il dito | è un passaggio, non uno stato |
| voce più cara dell'elenco | il verde la mette in cima |

| tasto che cancella | il rosso è il senso del tasto, non il vestito |

`testGrafica.mjs` **conta** che siano quelli e non uno di più: se un domani rispunta un
riquadro grosso col fondo colorato fuori da questo elenco, la prova lo nomina con la riga
esatta.

Il setaccio della prova ha una sua definizione di «riquadro», e ci è voluto un secondo giro
per azzeccarla: `p-3` e oltre è una scheda, `px-4` con `py-2` è una casella di totali — e ce
n'era una proprio così, sfuggita al primo passaggio perché guardavo solo `py-3`. Un tasto
«Elimina» sta a `px-3 py-2` e resta fuori.

### «Giornata non lavorata» ha smesso di gridare

Era scritto grande, nero e blu, su un fondo azzurrino: la cosa più rumorosa della schermata
pur non dicendo niente. Una giornata senza corse è il caso più tranquillo che ci sia. Scende
di un gradino, perde il fondo colorato, e lascia parlare la scheda scura sopra di lei.

### Il foglio per il commercialista

Le ombre **non si stampano**. La barretta, che sullo schermo è un'ombra dentro, sulla carta
sarebbe sparita — e sarebbe sparita proprio nel foglio che va al commercialista, lasciando
«Incassi lordi» e «Spese operative» senza nessun colore a distinguerli. In stampa la stessa
barretta si rifà come bordo, che si stampa sempre. C'è un controllo apposta, che mette il
browser in modalità stampa e misura.

### Quello che non si è toccato

Le pastiglie piccole (i metodi di pagamento, i cartellini «scaduta») e i quadratini colorati
della legenda: lì la tinta **è** l'informazione, non il vestito. E l'elenco di Gestione con i
quadratini colorati, che era già la parte più riuscita dell'app.

### Quello che resta

Il modo scuro. Adesso costa molto meno di prima: i fondi colorati da ripensare erano 270, ora
i riquadri passano quasi tutti da una classe sola e da sei tinte dichiarate in un posto solo.
È il lavoro che questa versione ha preparato senza dirlo.

## La grafica: il tocco, le misure, la linguetta che si nascondeva (versione 158)

Tre cose, tutte e tre guardando l'app invece che ricordandosela: le schermate sono state
fotografate come si vedono su un telefono, e quello che segue è quello che si vedeva.

### Il comando premuto si muove

Nell'app non c'era **un solo punto** che reagisse al tocco. Premevi «Registra corsa» e per
un attimo non succedeva niente, poi la schermata si rifaceva da sola. Quel vuoto si sente, e
su un telefono è quello che distingue un'app di oggi da una di dieci anni fa più dei colori.

Adesso il comando premuto si stringe al 96% e si scurisce, per novanta millesimi di secondo.
Non è un'animazione da guardare: è la conferma che il dito ha preso, e arriva prima che la
schermata si rifaccia. Un comando **spento** non reagisce — dire «preso» quando non si è
preso niente è peggio del silenzio.

Insieme sono spariti due fastidi che c'erano da sempre:

- il mezzo secondo che l'iPhone si tiene per capire se stai per toccare due volte
  (`touch-action: manipulation`): ora il comando parte quando lo tocchi;
- il doppio riquadro grigio, quello del telefono sopra il nostro
  (`-webkit-tap-highlight-color`).

Chi ha chiesto al telefono di muovere meno le cose (`prefers-reduced-motion`) non vede
stringersi niente: resta il colore, e la conferma arriva lo stesso.

C'è una riga che sembra non fare niente, un ascoltatore vuoto del tocco sulla pagina. Serve:
su iPhone lo stato «premuto» si accende da solo sui `<button>`, che Safari sa già essere
comandi, ma **non** sui sette `<summary>` e sui cinque elementi che fanno da tasto pur non
essendolo. Safari li accende soltanto se sulla pagina qualcuno sta ascoltando il tocco.

### Le misure, messe in scala

**I corpi.** Nell'app ci sono 387 scritte a dodici pixel e 160 a quattordici: il grosso di
quello che si legge sta lì. Dodici pixel sono pochi sempre, e sono ancora meno con il
telefono nel supporto, mezzo guanto e gli occhiali da presbite. Salgono di uno — 13 e 15 —
e l'interlinea sale insieme, perché alzare il carattere lasciando le righe dov'erano le fa
toccare, e un testo fitto si legge peggio di uno piccolo.

**Le etichettine maiuscole vanno nel verso opposto.** «COSTO GIORNO», «TURNO PIÙ
REDDITIZIO»: non sono testo da leggere, sono il cartellino di quello che viene sotto. Nel
file stavano in due grafie diverse — 33 con la classe `.etichetta`, 58 scritte a mano con
`text-xs uppercase` — ed erano la stessa identica cosa. Ora prendono tutte la misura
dell'etichetta, undici pixel: **il cartellino si fa più discreto proprio mentre il numero
si fa più grande**, che è il verso giusto.

Serviva anche per un motivo pratico, e l'ha trovato una prova: a 320px «CARBURANTE», tutto
maiuscolo e spaziato, a tredici pixel non ci stava più e veniva tagliato.

**Gli angoli.** Erano sei misure prese una alla volta, e tre di quelle stavano a due pixel
l'una dall'altra: 6, 8 e 12. Due pixel non si vedono su una scheda sola, ma su una schermata
intera l'occhio sente che le cose non sono parenti fra loro. Adesso sono una progressione —
**8, 10, 14, 20**, ogni gradino circa una volta e mezza il precedente — più il quasi-niente
dei quadratini colorati della legenda, che sono larghi otto pixel e tondi non devono essere.

Corpi e angoli si riscrivono **in un posto solo**, come già fatto nella v89 per le ombre e
per i pesi: nel markup non si è toccata una riga.

### La sotto-scheda aperta si nascondeva

Difetto vero, non questione di gusto. La fila in cima a Gestione — Spese, Scadenze, Parco
auto, Rendimento, Commercialista… — è più larga del telefono e scorre di lato. Ma nessuno le
diceva di portarsi dove si trova quella aperta: entravi in Rendimento e la linguetta nera
stava mezza fuori dallo schermo, in Commercialista fuori del tutto. Si vedeva la fila delle
altre e non si capiva dove si era.

Adesso la fila si porta la linguetta aperta **in mezzo**, così si vedono anche quella prima e
quella dopo: dicono dove si è nell'elenco. Si sposta solo la fila, scrivendole lo
scorrimento: `scrollIntoView` avrebbe tirato anche la pagina in verticale, e due righe più su
c'è chi il punto in verticale lo sta rimettendo com'era.

Dove la fila ci sta tutta non si sposta di un pixel: centrare qualcosa che è già in vista è
solo un sobbalzo.

### Come si controllano cose che non si leggono

Lo specchio confronta il **testo** di ogni schermata, e qui il testo non cambia: avrebbe
detto «tutto identico» qualunque cosa fosse successa. Quindi `prove/testGrafica.mjs`, 21
controlli, misura invece di guardare:

- il tasto si preme **col mouse** e si legge quanto si è stretto e scurito, e che tornando su
  torni com'era;
- la linguetta attiva si misura su **otto** sotto-schede e a tre larghezze, confrontando il
  suo rettangolo con quello della fila: o è tutta dentro, o è un errore;
- corpi, interlinee e angoli si leggono dal browser e si controlla che siano la scala
  prevista, non dei numeri qualsiasi.

Restano di guardia anche le due prove di geometria che c'erano già, e sono servite: è
`troncati.mjs` che ha trovato «CARBURANTE» tagliato, e per via sua il corpo più grande è
arrivato insieme alle etichettine più piccole invece che da solo.

Un controllo è fallito e **la colpa era della prova, non dell'app**: dava per scontato che a
1280px la fila delle sotto-schede ci stesse tutta. Misurata, la fila intera chiede 1004px e a
1280 lo spazio per il contenuto è 960: scorre ancora per davvero, ed è giusto che si sposti.
La prova ora controlla tutti e due i casi, a 1280 e a 1600.

### Quello che non si è toccato

- **Il carattere.** L'app usa quello di sistema: su iPhone è il carattere di Apple. È già
  quello giusto, e uno scaricato aggiungerebbe peso e un pezzo che può non arrivare.
- **Il giallo**, che è l'app.
- **I 44px dei tasti**: non sono grafica, sono il motivo per cui con mezzo guanto non si
  cancella una corsa per sbaglio.

### Quello che resta da fare

I 270 riquadri con lo sfondo colorato, su sette tinte, restano come stavano: il colore andrebbe
spostato dal fondo della scheda a una barretta o all'etichetta, così il numero si legge per
primo. Ed è ancora da fare il modo scuro, che per chi lavora di notte è la cosa che conta di
più — ma tocca quei 270 fondi uno per uno ed è una versione sua.

## Uno schema per gli archivi, e due funzioni spezzate (versione 157)

Le ultime due proposte del giro generale.

### Cinque archivi, cinque blocchi identici

Scadenze, versamenti, note, parco auto e voci di budget avevano cinque blocchi di
sincronizzazione **uguali in tutto tranne il nome**: centotrenta righe per dire
cinque volte la stessa cosa. Ogni archivio nuovo ne aggiungeva altre ventisei, e
ogni correzione andava fatta cinque volte — o dimenticata in quattro, che è il
modo in cui nascono i difetti di questa applicazione.

Adesso passano tutti da `applicaSnapshotArchivio`. **Il prossimo archivio costa
cinque righe invece di ventisei:**

```js
annullaAscolti.push(ascoltaArchivio({
    nome: 'versamenti', chiave: 'taxi_versamenti', etichetta: 'Versamenti',
    ordina: perDataDecrescente,
    messaggi: { caricato: 'Versamenti caricati sul Cloud.', soloQui: '...' }
}));
```

**Movimenti e turni non passano di qui, ed è voluto**: hanno un meccanismo loro,
più vecchio e più prudente, costruito per archivi da diecimila righe.
Riscriverlo per simmetria sarebbe un rischio senza guadagno, sul lavoro di anni.

### La parte che conta: adesso si può provare

Il blocco di Firebase **non parte senza rete**. Quindi tutto quello che ci stava
dentro non lo provava nessuno — ed è il codice su cui stanno i dati di anni.

Per questo la logica è stata spostata dove gira sempre: arriva un elenco, si
decide cosa farne, e di Firebase non c'è niente. Il cablaggio a Firestore è
rimasto di là, ed è una riga.

`prove/testArchivi.mjs` (26 controlli) prova quello che prima era al buio:

- **una cartella vuota sul Cloud non svuota il telefono** — prima si porta su
  quello che c'è qui, e solo quando il Cloud ha dimostrato di accettare i dati
  gli si dà ragione;
- se il Cloud rifiuta la scrittura, i dati restano comunque qui;
- quando invece svuotare è giusto — se il Cloud ha già consegnato dati, un
  elenco vuoto vuol dire che li hai cancellati da un altro dispositivo;
- **l'elenco delle voci di budget non si cancella in nessun caso**, che è la
  regola di chi usa l'app. Togliendo quella guardia, tre controlli falliscono.

### Un doppione trovato per strada

`formConDatiNonSalvati()` — quella che impedisce a un elenco dal Cloud di
cancellare la corsa che stai battendo — era scritta **due volte, identica**: una
nel blocco di Firebase e una nel copione normale, perché da lì il primo non si
vede. Adesso è scritta una volta sola. Insieme se n'è andata `scadenzeMigrate`,
una bandiera che veniva messa e non leggeva nessuno.

### Due funzioni spezzate

| | Prima | Adesso |
| --- | --- | --- |
| `renderSezioneGiornate` | 353 righe | 211 di preparazione + 145 di disegno, separate |
| `sezioneStimaTasse` | 269 righe, con due blocchi anonimi da 140 e 85 | tre funzioni con un nome |

La giornata mescolava duecento righe di conti e centocinquanta di disegno: per
capire da dove usciva un numero bisognava leggerle tutte. Adesso una funzione
prepara quello che la schermata deve sapere e l'altra lo mette in pagina.

I due blocchi anonimi della stima tasse adesso si chiamano
`bloccoStimaOrdinario` e `bloccoAccantonamento`. Un pezzo di codice lungo
centoquaranta righe senza un nome non si cerca e non si cita: per parlarne si
diceva «quella cosa in mezzo alla scheda del commercialista».

### Lo specchio, di nuovo

Ogni passo è stato verificato confrontando il testo di quindici schermate
carattere per carattere con la versione di prima: **nessuna differenza**.

E una volta lo specchio ha fatto il suo lavoro nel modo più utile: un taglio
fatto a occhio invece che per corrispondenza esatta aveva mangiato codice buono.
`git checkout`, e si ricomincia con sostituzioni precise. **Nessun pezzo di
quella mezz'ora è arrivato fino a qui.**

## Un solo modo di leggere i movimenti (versione 156)

La seconda proposta del giro generale. Stessa malattia della 155, stessa
medicina, applicata un piano più sotto.

### Sette modi di dire la stessa cosa

Quarantotto punti dell'applicazione si andavano a prendere l'archivio dei
movimenti da soli, e ognuno riscriveva il filtro della data a modo suo: chi con
`startsWith`, chi con `slice(0, 4)`, chi confrontando l'anno, chi controllando
prima che la data ci fosse e chi no.

Non è una questione di eleganza. È il terreno dove nascono i difetti che non si
vedono: **due volte in una settimana** una regola era stata aggiornata in un
punto e dimenticata in un altro — i versamenti nella base delle tasse (153),
l'importo scritto storto (154).

### Tre letture, e basta

| | |
| --- | --- |
| `movimenti(prefisso)` | un pezzo di data: `''` tutto, `'2026'` l'anno, `'2026-03'` il mese, `'2026-03-10'` il giorno |
| `movimentiFra(da, a)` | un periodo che non comincia il primo del mese — i due anni delle spese fuori budget, il tempo in cui hai avuto una vettura |
| `movimentoPerId(id)` | uno solo, per identificativo |

Diciotto punti convertiti, **da 48 a 31**. Quelli rimasti sono scritture (che
l'archivio lo cambiano, non lo leggono) e filtri su un solo giorno, dove di
regole da sbagliare non ce ne sono.

**Una regola sola, scritta nel codice:** la lista che esce dai lettori non si
tocca. Dentro un disegno è condivisa fra tutti, e un `.sort()` su quella lista
arriverebbe addosso a chiunque la chieda dopo.

### Più veloce, non più lenta

Il timore era che una lista condivisa costasse. È successo il contrario: dentro
un disegno la stessa lista la chiedono in tanti, e adesso si prepara una volta
sola.

| Schermata | Prima | Adesso |
| --- | --- | --- |
| Spese | 31 ms | **24 ms** |
| Commercialista | 17 ms | **12 ms** |
| Andamento | 13 ms | **10 ms** |
| Rendimento | 6 ms | **4 ms** |
| Parco auto | 7 ms | **4 ms** |

Avvio: 206 ms con 10.080 movimenti (prima 229).

### Lo specchio, e due volte che ha salvato la faccia

Per una semplificazione che non deve cambiare niente serve una rete che guardi
**quello che si vede**. Lo specchio apre le due versioni — prima e dopo — con
gli stessi 1.000 movimenti, 240 turni, 24 versamenti e un importo storto, e
confronta il testo di **quindici schermate carattere per carattere**: 24.339
caratteri.

Ha anche una storia da raccontare. Alla prima passata ha segnalato una
differenza **prima che io cambiassi qualcosa**: il contatore «all'ora» che corre
dal vivo mentre sei in turno, letto a qualche secondo di distanza dalle due
versioni. Una rete che suona a vuoto si smette di guardarla, quindi il seme
adesso non mette mai un turno di oggi.

**E due volte ha mancato il bersaglio, il che conta di più.** Convertendo due
funzioni avevo tolto la riga che dichiarava la variabile della data, e lì sotto
serviva ancora: `totaliPerChiave` e `corrispettiviMeseCalcola` erano rotte, e lo
specchio non se ne era accorto perché quelle due non passano da nessuna delle
schermate che confronta. Le ha prese la rilettura a mano, funzione per funzione,
e poi la suite completa. **Nessuna rete le prende tutte**: è per questo che se
ne tengono tre — lo specchio, la lettura, e quarantaquattro prove.

## Una sola base imponibile (versione 155)

La prima delle proposte del giro generale, e la più importante: **togliere di
mezzo la famiglia di difetti che ha morso due volte in una settimana.**

### Il problema: la stessa regola scritta in quattro posti

La cifra su cui si stimano le tasse la chiedono quattro schermate diverse, e
ognuna rifaceva il giro dei movimenti per conto suo:

| Dove | Serviva a |
| --- | --- |
| `getStats()` | i totali dell'anno, l'andamento |
| `getReportStats()` | la scheda del commercialista, anche filtrata per mese |
| `utileFiscaleAnno()` | la base registrata dell'anno |
| `utileProiettatoCalcola()` | la proiezione, da cui esce la quota di IRPEF della giornata |

Finché le quattro copie dicono la stessa cosa non se ne accorge nessuno. Il
guaio arriva il giorno in cui se ne cambia una sola — ed è successo davvero con
i versamenti di contanti (versione 153): tre copie su quattro li contavano, la
quarta no.

### Adesso il conto si fa in un posto solo

`baseImponibile(prefisso, finoA)` è l'unico punto dove quella regola è scritta.
Prende un prefisso di data (`'2026'` l'anno, `'2026-03'` marzo, `'2026-03-10'`
il giorno — la stessa chiave di `aggrega()`) e, se serve, un taglio a una data
per la proiezione. Le quattro schermate adesso le chiedono tutte a lei.

Sono sparite anche `incassiTracciati()` e `usciteDeducibili()`: due funzioni che
riscrivevano, ognuna per conto suo, la stessa regola di `metodoTracciato`. Da
quando il conto si fa in un posto solo non le chiamava più nessuno. **Da sei
posti a uno.**

### La prova che nessun numero si è mosso

Una semplificazione pericolosa è quella che non si vede: il codice è più pulito
e una cifra è cambiata. Quindi si sono aperte le due versioni — quella di prima
e quella di adesso — con **gli stessi 600 movimenti a caso, 20 versamenti e un
importo scritto storto**, e si sono confrontate **85 cifre**: totali, report
filtrato per cinque mesi diversi, quote giornaliere, IRPEF, costo della
giornata, conguaglio, budget.

```
cifre confrontate: 85
nessuna cifra si e' mossa
```

### E il guardiano, perché non succeda più

`prove/baseUnica.mjs` costruisce **dieci archivi a caso** e per ognuno controlla
che `getStats`, il report, l'utile dell'anno e **la somma dei dodici mesi**
dicano tutti la stessa cifra — più che le parti tornino col totale e che la
proiezione non stia mai sotto quello già registrato. **62 controlli.**

Rimettendo il difetto della 153 — una sola strada che si dimentica i versamenti
— la prova lo prende subito. Dati a caso, non numeri tondi: una divergenza si
nasconde dietro i numeri tondi.

## Giro generale: un difetto che faceva dire due cose a due schermate (versione 154)

Un giro completo dell'applicazione cercando difetti e cose da semplificare.
Prima quello che si è trovato, poi quello che **non** si è trovato — che conta
uguale.

### Il difetto: «NaN €» su una schermata, zero sull'altra

Nei conti si scriveva dappertutto `parseFloat(x.importo || 0)`. Quel `|| 0`
copre il campo vuoto e il `null`, ma **non una scrittura storta**:
`parseFloat('abc')` fa `NaN`, e NaN si attacca a tutto quello che tocca.

Bastava **un solo movimento** con l'importo rovinato — un backup scritto a mano,
un ritorno dal Cloud andato storto, un anno importato da un'altra app — e la
dashboard mostrava `NaN €` mentre la scheda del commercialista, che quel `|| 0`
in fondo ce l'aveva, mostrava zero. Due schermate, due risposte, **nessun errore
da nessuna parte**.

Erano **ventuno punti** scoperti su cinquantatré. Adesso c'è un solo lettore,
`importoDi()`: quello che non è un numero vale zero, sempre, in tutte le
schermate. Le ventotto code `|| 0` diventate inutili sono state tolte.

Stessa radice del difetto della 153 (le quattro strade per la base imponibile):
**una regola applicata in un posto e dimenticata in un altro**.

### Due difetti minori, chiusi

- **Le impostazioni fiscali passavano accanto alla porta del salvataggio.**
  `saveFiscalSettings` scriveva con `localStorage.setItem` diretto invece che da
  `scriviLocale`: col disco pieno l'eccezione non la prendeva nessuno, il
  messaggio non compariva, la striscia rossa nemmeno — e le aliquote nuove
  restavano a video senza essere mai scritte. Era **l'unico** punto scoperto su
  trentasei.
- **Due ordinamenti per importo** usavano `parseFloat` nudo: con un importo
  storto il confronto dà NaN e l'ordine diventa quello che capita.

### La prova che mancava: `prove/storti.mjs`

Undici casi di roba che in archivio non dovrebbe esserci — importo non numerico,
importo vuoto, data senza senso, data mancante, tipo sconosciuto, metodo
mancante, 29 febbraio di un anno non bisestile, importo enorme, identificativi
doppi — e per ognuno **tre controlli**: nessun numero marcio, nessun «NaN»
scritto a video su dieci schermate, e le tre strade che contano gli incassi
devono dire la stessa cifra. **44 controlli.** Rimettendo la falla in un solo
punto, due falliscono.

### Quello che NON si è trovato, e conta uguale

| Cercato | Esito |
| --- | --- |
| Prestazioni | **229 ms** per aprire l'app con 10.080 movimenti; schermate da 3 a 31 ms. Niente da ottimizzare |
| Codice morto | Nessuno: tutte le funzioni che sembravano orfane sono richiamate |
| Forma del codice | 491 funzioni, **mediana 14 righe**. Le lunghe sono le schermate, ed è normale |
| Numeri non protetti | INPS, aliquote e `numeroScritto` erano **già** difesi con `Number.isFinite` |
| Scritture su disco non protette | 35 su 36 passavano già da `scriviLocale` |

L'applicazione non è un pasticcio da riscrivere. I difetti che restano sono di
una famiglia sola, e si curano con una medicina sola: **meno posti dove la
stessa regola viene riscritta a mano.**

## I versamenti di contanti (versione 153)

Un versamento **non è un incasso**: sono gli stessi soldi delle corse, che
smettono di stare in tasca e cominciano a lasciare una traccia. Quello che
cambia è dove stanno — e, per il fisco, che da quel momento si vedono.

Questa app conta nella base imponibile **solo quello che lascia traccia** (vedi
`metodoTracciato`): POS, app, bonifici. I contanti restano fuori finché restano
contanti. Versati in banca diventano tracciati, ed entrano nel conto delle
tasse.

In **Gestione → Versamenti** si registra data, cifra, dove e una nota, e in cima
ci sono le tre cifre che contano:

```
Incassato in contanti 8.000   ·   Versato 5.000   ·   Resta in cassa 3.000
```

Nella scheda del commercialista i versamenti stanno **su una riga loro**, sotto
gli incassi tracciati: sommati dentro, nessuno capirebbe più da dove viene la
cifra — e quella è la pagina che si porta in studio.

### Cosa si muove, e cosa non si deve muovere

Esattamente due cifre si muovono, ed è giusto: **l'utile fiscale sale** e **i
contanti in cassa scendono**. Tutto il resto resta fermo al centesimo: incasso
totale, incasso in contanti delle corse, numero delle corse, spese, budget,
conguaglio. Un versamento non è un movimento nuovo, e se comparisse fra gli
incassi li raddoppierebbe.

`prove/testVersamenti.mjs` (29 controlli) misura tutte e due le cose: che le due
cifre si muovano **dell'importo esatto**, e che le altre tredici non si muovano
affatto.

### Quattro strade per la stessa base imponibile

Il lavoro vero non è stato la schermata: è stato trovare **tutti** i punti che
calcolano la base delle tasse. Sono quattro, e ognuno rifà il conto per conto
suo:

| Dove | Serve a |
| --- | --- |
| `getStats()` | i totali dell'anno, l'andamento |
| `getReportStats()` | la scheda del commercialista, anche filtrata per mese |
| `utileFiscaleAnno()` | la base registrata dell'anno |
| `utileProiettatoCalcola()` | la proiezione annualizzata, da cui esce la quota di IRPEF del costo giornaliero |

**Il quarto era sfuggito.** I totali erano giusti, ma la proiezione restava
ferma: i soldi versati sparivano dal conto di quanto pesa la giornata. Non si
vedeva da nessuna parte, se non confrontando due numeri che nessuno confronta a
mano. L'ha trovato la prova, controllando che la quota del costo giornaliero si
muovesse insieme alle tasse.

### E un difetto che ha trovato il calendario, di nuovo

A 320 punti, nella testata della giornata, «domenica 18» usciva tagliato di
sedici pixel — e «mercoledì 28» sarebbe stato peggio. Fra le due frecce e la
data c'era anche il tasto che toglie il filtro: cinquanta punti presi alla parte
che si deve leggere. Adesso quel tasto sta dall'altra parte della riga, dove va a
capo da solo quando non ci sta, invece di stringere la data.

Due volte di fila che la data di oggi fa cadere una prova. Non è sfortuna: è una
prova che gira ogni giorno con un dato diverso, e prima o poi passa da tutti.

## Due paginette nude, per dividere il problema in due (versione 151)

### L'avviso di scadenza spariva il giorno in cui serviva

Mentre si lavorava all'icona, il calendario ha fatto un regalo: una prova è
andata a sbattere perché **oggi era il 10 ottobre 2026**, cioè esattamente la
data di rinnovo che quella prova usava. Sotto c'era un difetto vero.

L'avviso guardava solo in avanti: «scade fra N giorni», per i 45 giorni prima
del rinnovo. Poi, **il giorno del rinnovo**, il periodo nuovo cominciava, la
prossima scadenza diventava quella dell'anno dopo — a 365 giorni, fuori dai 45 —
e **l'avviso spariva**. Spariva cioè il giorno esatto in cui l'assicurazione va
pagata, e restava muto per tutto il tempo in cui si è in ritardo.

Adesso guarda anche indietro: se il rinnovo è passato da non più di 45 giorni e
di quel periodo non c'è un pagamento vero, l'avviso resta — **«scade oggi»** il
giorno stesso, poi **«scaduta il …»** in rosso.

| Giorni al rinnovo | Prima | Adesso |
| --- | --- | --- |
| +10 | scade fra 10 gg | scade fra 10 gg |
| 0 | *niente* | **scade oggi** |
| −5 | *niente* | **scaduta da 5 gg** |
| −40 | *niente* | **scaduta da 40 gg** |
| ±120 | niente | niente (giusto: se parlasse tutto l'anno non lo guarderebbe più nessuno) |

**E la prova era fragile.** Diceva «l'avviso dice 10/10/2026»: vero per qualche
settimana all'anno, falso tutti gli altri giorni. Adesso le scadenze se le
costruisce a partire da oggi, così dice la stessa cosa in qualunque giorno la si
faccia girare. Rimettendo il difetto, quattro controlli falliscono.

Dopo la 150 l'icona esce ancora con la lettera. A questo punto le ipotesi sono
finite, e insistere a tirarne fuori un'altra sarebbe la nona versione al buio.
Quindi si smette di indovinare e si **bisezione**: si mette in linea il caso più
semplice possibile e si guarda da che parte casca.

`prova-icona/a/` e `prova-icona/b/` sono due pagine HTML di venti righe. Niente
app, niente service worker (sono escluse esplicitamente in `daNonIntercettare`),
niente manifesto, niente protezione sugli indirizzi: **solo le tre righe che
servono all'iPhone per fare un'icona**.

| Pagina | Icona | Cosa prova |
| --- | --- | --- |
| `prova-icona/a/` | `icona.png` — il PNG che usa l'app adesso | se il file va bene così com'è |
| `prova-icona/b/` | `icona.jpg` — la stessa immagine in JPEG, senza canale di trasparenza | se il problema è il formato |

Quello che il risultato dice, senza bisogno di altre ipotesi:

- **A esce giusta** → il file va bene, e il guaio sta in quello che c'è intorno
  all'app: la pagina, il service worker, qualcos'altro di quel documento.
- **A sbaglia e B esce giusta** → il guaio è il PNG. L'icona diventa un JPEG e
  la storia finisce lì.
- **Sbagliano tutte e due** → non è né il file né l'app: è il sito o quel
  telefono, e allora l'unica mossa che resta è cambiare indirizzo all'app.

Tre esiti, tre conclusioni diverse, **nessuna delle quali va indovinata**.

### Il risultato: il terzo

Sulla schermata Home sono comparsi **due quadrati gialli con la lettera P**.
Tutte e due. Quindi:

- **non è l'app**: le due pagine non ne contengono un pezzo;
- **non è il service worker**: sono escluse, e il controllo 8sexies lo verifica;
- **non è il manifesto**: non ce l'hanno;
- **non è il formato dell'immagine**: una è PNG, l'altra JPEG, stesso esito;
- **non è il file**: tutti e quattro i file sono in linea, e le icone si aprono.

Resta che l'iPhone **non va proprio a prendere** `apple-touch-icon`, su nessuna
pagina di questo sito. Il colore del quadrato è `#facc15`, cioè il `theme-color`
della pagina, e la lettera è l'iniziale del titolo: la pagina la legge, l'icona
no.

Il codice di questa applicazione è, a questo punto, scagionato per esclusione —
e il bello è che non è un'opinione: è quello che resta dopo aver tolto tutto il
resto. Serviva una prova che dividesse il problema in due, e andava fatta sette
versioni prima.

### La controprova, e la fine della storia

Restava da separare «il sito» da «il telefono», e si è fatto con il gesto più
semplice che ci fosse: aggiungere alla schermata Home **un sito qualunque**.

**Wikipedia e la Repubblica danno la stessa lettera.**

Fine: non è TaxiManager, non è GitHub Pages, non è il trattino davanti al nome
del deposito. È quel telefono, e vale per qualsiasi sito. Si risolve nelle
impostazioni dell'iPhone — Modalità di isolamento, Dati ridotti, un blocco
contenuti in Safari, o la memoria delle icone da rifare con un riavvio — e si
verifica con Wikipedia, senza bisogno di toccare questa applicazione.

### Che cosa è servito davvero, dalla 142 alla 151

Dieci versioni per un'icona che non era rotta qui. Tre erano tentativi al buio e
non hanno sistemato niente. Ma lungo la strada sono venuti fuori quattro difetti
veri, tutti silenziosi, nessuno dei quali si sarebbe mai fatto notare da solo:

| Versione | Difetto trovato |
| --- | --- |
| 145 | il service worker rispondeva con la pagina dell'app a qualunque indirizzo, anche quando gli si chiedeva un file |
| 147 | le prove giravano su un computer e non c'era modo di sapere che cosa arrivasse al telefono |
| 148 | le impostazioni fiscali stavano solo sul telefono: cambiando dispositivo tornavano ai valori di fabbrica senza dire niente. E il manifesto arrivava col tipo sbagliato, perché **il banco di prova era più generoso del sito vero** |
| 151 | l'avviso di scadenza spariva il giorno in cui la scadenza va pagata |

La lezione, scritta qui perché costa meno rileggerla che ritrovarla: **quando
quello che si misura è a posto e il risultato no, non si cambia un'altra riga.
Si cambia strumento** — si misura dove sta il problema, e si divide il problema
in due.

`prove/installabile.mjs` controllava che restassero nude davvero anche con il
service worker installato — se lui ci avesse messo le mani sopra non avrebbero
provato più niente, visto che il sospetto era proprio lui.

**Tolte nella versione 152**, finito il loro lavoro: insieme a loro se ne va
l'eccezione nel service worker e il controllo che le riguardava. Restano scritte
qui perché la cosa che hanno insegnato vale più di loro — e perché se un giorno
servisse di nuovo una prova così, si rifà in dieci minuti guardando questa
pagina.

## Due strade per installare, una per telefono (versione 150)

Svuotati i dati del sito, l'icona esce ancora con la lettera. Quindi non era la
memoria dell'iPhone. Ma nella descrizione del problema c'era la risposta, e
andava letta prima:

> nella schermata di **condivisione** vedo il taxi, nella schermata **«Aggiungi
> alla schermata Home»** vedo la T

Sono **due strade diverse**, e una delle due funziona:

| Strada | Da dove prende l'icona | Esito |
| --- | --- | --- |
| Condivisione | `apple-touch-icon` | il taxi |
| Aggiungi alla schermata Home | il **manifesto** | la lettera |

### Sull'iPhone il manifesto non serve a niente

Android installa leggendo il manifesto. L'iPhone no: ha le sue righe `apple-*`,
che esistono da prima dei manifesti e dicono **la stessa identica cosa** —
aprimi a tutto schermo (`apple-mobile-web-app-capable`), chiamami così
(`apple-mobile-web-app-title`), usa quest'icona (`apple-touch-icon`), colora la
barra così (`theme-color`).

Quando ci sono tutte e due, l'iPhone preferisce il manifesto — e con questa app
sceglieva male. I file sono tutti a posto, misurati dal telefono stesso: `200`,
`image/png`, l'immagine si apre. Semplicemente quella strada non arrivava in
fondo.

Quindi il manifesto adesso **si aggancia solo dove serve davvero**: su Android,
con due righe di copione. Sull'iPhone resta la strada di Apple, che su quel
telefono funziona — lo si è visto, nella schermata di condivisione.

`prove/installabile.mjs` (8quinquies) controlla tutte e due le strade: su un
browser normale il manifesto c'è; fingendosi un iPhone il manifesto **non** c'è,
e ci sono tutte le righe che fanno il suo lavoro.

### Quanto è costata questa storia, e perché

Otto versioni. Il difetto vero — il service worker che rispondeva con la pagina
al posto dei file — è stato trovato alla 145. Le altre sono servite a renderlo
visibile, a chiudere quello che saltava fuori intorno, e **tre erano tentativi
al buio**, perché da qui il sito pubblicato non si raggiunge e un computer non è
un iPhone.

La lezione, scritta qui perché non si ripeta: **quando quello che si misura è a
posto e il risultato no, non si cambia un'altra riga. Si cambia strumento.** Il
controllo che gira sul telefono (147) è arrivato quattro versioni dopo il
momento in cui sarebbe servito, e l'indizio decisivo non è venuto da una misura:
è venuto da una frase.

## L'icona con la cornice, a tutte le misure (versione 149)

L'icona grande era a pieno campo e solo la versione «ritagliabile» aveva la
cornice gialla. Adesso **il disegno con la cornice è l'icona**, a 180, 192 e 512
punti: è quella che si vede sulla schermata Home, e un'icona che sta bene anche
quando il sistema la ritaglia a cerchio è il caso migliore, non un ripiego. Le
favicon da 16 e 32 restano a pieno campo — a quelle misure una cornice si
mangerebbe metà dell'auto.

Cambiato in `strumenti/icone.mjs`, non a mano: i file si rigenerano dalla
sorgente.

### Cosa era cambiato davvero, visto che adesso si sa

La domanda era: «prima funzionava, cosa è cambiato?». La risposta onesta è
**niente, in quello che faceva funzionare l'icona**.

L'icona di un'app sulla schermata Home viene presa **una volta sola**, nel
momento in cui la si aggiunge, e da lì non si aggiorna più. Quella che
funzionava era stata presa tanto tempo fa e se ne stava lì, immune a qualunque
versione. La versione 142, rifacendo l'icona ritagliabile, ha dato il motivo di
rimetterla sulla Home — e **rimetterla** è la sola operazione che quel difetto
poteva colpire.

Il difetto c'era da prima, e non era nell'icona: il service worker rispondeva
con la pagina dell'app a qualunque indirizzo, anche quando gli si chiedeva un
file (versione 145). Chi aggiungeva l'app alla Home riceveva una pagina HTML al
posto dell'icona e del manifesto. Nessuno l'aveva mai visto perché nessuno
rimetteva mai l'icona.

Quindi: la 142 non ha rotto niente. Ha fatto scoprire una cosa rotta da tempo,
nel momento peggiore — e le sette versioni che sono seguite sono servite a
trovarla (145), a renderla visibile (146, 147) e a sistemare tutto quello che
nel frattempo saltava fuori intorno (148). Quello che resta da fare non è più
codice: è convincere l'iPhone a dimenticare il quadrato che si è disegnato.

## Le impostazioni fiscali sul Cloud, e il manifesto col tipo giusto (versione 148)

### Il buco: le impostazioni fiscali stavano solo sul telefono

Aliquota INPS, rata, numero di rate, minimale, addizionali, soglia del
forfettario e accantonamento sono i numeri da cui dipende **ogni stima delle
tasse** dell'app. Tutto il resto — movimenti, turni, scadenze, vetture, voci di
budget, note, la scheda del tassista, perfino le foto — va sul Cloud. Quelli no:
vivevano in `localStorage` e basta.

Conseguenza: cambiando dispositivo tornavano ai valori di fabbrica **senza dire
niente**, e i conti delle tasse cambiavano sotto il naso. Un buco silenzioso,
della stessa famiglia di quelli che questa app passa il tempo a stanare.

Adesso hanno lo stesso trattamento della scheda del tassista: un documento solo
sul Cloud, un ascolto che li riporta giù, e una scrittura ogni volta che si
salvano — dal modulo **e** da un ripristino di backup. Se sul Cloud non ci sono
ancora ma sul telefono sì, si portano su da soli. L'unione è per campi, non per
sostituzione: quello che il Cloud non dice resta com'è.

`prove/testFiscali.mjs` (14 controlli) mette una spia al posto della scrittura e
guarda che parta davvero, con dentro gli stessi numeri; che un valore sbagliato
non mandi niente; che il backup li rimetta e li ripubblichi; e che senza Cloud
non si rompa nulla. Togliendo la chiamata, due controlli falliscono.

### Il manifesto arrivava col tipo sbagliato, e il banco di prova lo nascondeva

Il controllo che gira sul telefono (versione 147) ha dato il primo dato vero di
tutta questa storia:

```
OK manifest.json   200 · application/json · 1 KB · si legge
```

`application/json`. Lo standard del manifesto chiede **`application/manifest+json`**.
GitHub Pages serve qualunque `.json` come json generico, mentre il server delle
prove lo serviva già col tipo giusto: **il banco di prova era più generoso del
sito vero**, e la differenza non si poteva vedere da qui.

Due correzioni, e la seconda vale più della prima:

1. il manifesto si chiama `manifest.webmanifest`, che GitHub Pages serve come
   `application/manifest+json`;
2. **i server delle prove adesso si comportano come GitHub Pages**, non meglio —
   `.json` come `application/json`, `.webmanifest` col tipo giusto — e
   `prove/installabile.mjs` controlla che il manifesto arrivi col tipo che lo
   standard chiede.

Una prova che è più indulgente della realtà non è una prova: è un modo elaborato
di darsi ragione.

## Nomi nuovi alle icone, e un controllo che gira sul telefono (versione 147)

Con la 146 tutto quello che si poteva misurare da qui era a posto: il file
dell'icona arriva, il manifesto arriva come testo, la pagina e la copia salvata
sono la stessa versione. E l'icona sulla schermata Home esce ancora con la
lettera.

Quando quello che si misura è a posto e il risultato no, la cosa da cambiare
non è un'altra riga di codice: è **smettere di misurare da lontano**.

### Due mosse insieme

**1. Nomi nuovi alle icone.** L'iPhone si tiene in memoria l'icona che ha già
costruito per un indirizzo, e gliela si richiede uguale ogni volta. Per un
indirizzo che non ha mai visto non ha niente da ripescare ed è costretto a
scaricare:

| Prima | Adesso |
| --- | --- |
| `apple-touch-icon-180.png` | `icona-iphone-180-2.png` |
| `icon-192.png` | `icona-192-2.png` |
| `icon-512.png` | `icona-512-2.png` |
| `icon-512-maskable.png` | `icona-ritagliabile-512-2.png` |

Le immagini sono identiche — `strumenti/icone.mjs` le rigenera dalla stessa
sorgente, byte per byte. Cambia solo il nome.

**2. Un controllo che gira sul telefono.** In **Gestione → Backup e
impostazioni**, il tasto **«Controlla i file dell'installazione»** chiede a
*quel* dispositivo il manifesto e ogni icona, uno per uno, e per ognuno dice
stato, tipo, peso e se l'immagine **si apre davvero**:

```
OK manifest.json              200 · application/manifest+json · 1 KB · si legge
OK icona-iphone-180-2.png     200 · image/png · 78 KB · si apre
OK icona-192-2.png            200 · image/png · 87 KB · si apre
```

È una lista da fotografare. Queste prove girano su un computer, e **un computer
non è un iPhone**: finché l'unico modo di sapere cosa arriva al telefono era
indovinare, si tiravano colpi al buio — la 142, la 144 e la 146 sono tre colpi
al buio, due dei quali non hanno sistemato niente.

`prove/installabile.mjs` (8quater) controlla che quel tasto funzioni: se si
rompe lui, si torna ciechi.

## Vedere quale copia sta usando davvero il telefono (versione 146)

Dopo la 145 l'icona del taxi compare nella schermata di condivisione di Safari,
ma aggiungendo alla schermata Home esce ancora la lettera. Il che dice una cosa
precisa: **il file dell'icona arriva**, e a non arrivare è qualcos'altro — il
manifesto, oppure la correzione della 145 non è ancora in uso su quel telefono.

Qui si smette di indovinare e si rende visibile la cosa che finora era invisibile.

### Due versioni, non una

A servire i file dell'app — la pagina, le icone, il manifesto — **non è la
pagina: è il service worker**, che è un'altra cosa e può essere rimasto
indietro. Quando le due non coincidono i difetti diventano impossibili da
capire: si guarda l'app, l'app è aggiornata, e intanto fuori qualcuno sta
servendo roba vecchia. È esattamente quello che è successo con l'icona.

In **Gestione → Backup e impostazioni**, sotto «Aggiorna adesso», adesso c'è
scritto:

```
Pagina v146 · copia salvata sul telefono v146 · tutto allineato
```

e se non lo sono la riga diventa gialla, lo dice, e compare un tasto **«Butta
via la copia salvata e rifalla»**: toglie la registrazione del service worker,
svuota le sue cache e ricarica dalla rete. Tocca solo i file dell'app — corse,
spese, turni, note e foto stanno in un altro magazzino e non si toccano.

La stessa coppia di numeri la controlla `prove/installabile.mjs` (8ter), così
una versione cambiata a metà — in `index.html` e non in `sw.js` — non arriva
mai sul telefono.

### Il punto cieco del controllo delle classi, chiuso

`prove/classi.py` guardava solo gli attributi `class="..."` scritti per esteso.
Una classe dentro un pezzo calcolato — `class="${pari ? '' : 'bg-yellow-100'}"` —
spariva insieme al pezzo, e se non esisteva non se ne accorgeva nessuno: è già
successo due volte (`w-14`, `h-14` alle miniature delle foto). Adesso si
guardano anche quelle: si prendono i pezzi fra apici e si tengono solo le parole
che possono essere una classe (con un trattino o due punti), così un «sì»/«no»
di un ternario non viene scambiato per una. Dalle 510 controllate si passa a
536, tutte definite.

## La lettera T al posto del taxi: trovata (versione 145)

La causa era qui dentro, nel service worker, e la 144 non l'aveva presa.

Il service worker rispondeva con la pagina dell'app a **qualunque** navigazione
dentro la sua cartella — compresa quella verso un file. Chiedendo
`apple-touch-icon-180.png` arrivava `index.html`; chiedendo `manifest.json`,
pure. Nessuno apre a mano l'indirizzo di un'icona, e per questo il difetto non
si era mai visto: **l'app funzionava benissimo**. Ma l'iPhone quell'indirizzo lo
apre, nel momento in cui si tocca «Aggiungi alla schermata Home». Riceveva una
pagina HTML al posto dell'icona *e* al posto del manifesto, non poteva usare né
l'una né l'altro, e si disegnava da solo un quadrato con il colore della barra e
la prima lettera del nome: giallo, con una T.

Due file irraggiungibili per la stessa ragione, un unico effetto visibile. Si
spiega anche perché la 142 sembrava la colpevole: non lo era. Il difetto c'era
da prima, e si vede solo quando si rimette l'icona sulla Home — cosa che la 142,
cambiando l'icona ritagliabile, aveva dato il motivo di fare.

La correzione è una domanda sola, prima di servire la pagina: **questo indirizzo
è una pagina o un file?** Senza estensione è una pagina dell'app; con
un'estensione che non sia `.html` è un file, e va servito quel file.

```js
function eUnaPaginaDellApp(url) { ... }
if (richiesta.mode === 'navigate' && eUnaPaginaDellApp(richiesta.url)) { ... }
```

### La prova che mancava, e che adesso c'è

`prove/installabile.mjs` installa il service worker e poi **va agli indirizzi dei
file come ci va il telefono**, guardando che cosa arriva:

```
8bis. andando all'indirizzo di un file arriva il file, non l'app
  apple-touch-icon-180.png: arriva image/png
  manifest.json: arriva application/manifest+json
  index.html: apre ancora l'app
```

Rimettendo il service worker com'era, la prova segnala cinque guasti. È il
controllo che serviva: tutte le prove di prima chiedevano i file con `fetch`, e
con `fetch` arrivavano giusti — il difetto stava **solo** sulla navigazione, che
è esattamente la strada che fa il telefono.

### Che fine fa la 144

La 144 aveva tolto `id` dal manifesto e semplificato i percorsi delle icone: un
tentativo al buio, perché da qui il sito pubblicato non si raggiungeva. Non era
la causa. Le semplificazioni restano — sono innocue e più semplici — ma vanno
messe in conto per quello che sono: non hanno sistemato niente.

## L'icona sulla schermata Home, e un limite di queste prove (versione 144)

Dopo l'aggiornamento alla 142, rimettendo l'app sulla schermata Home dell'iPhone
al posto dell'icona del taxi è comparso **un quadrato giallo con la lettera T**:
quello che il telefono si disegna da solo quando, nel momento in cui si tocca
«Aggiungi alla schermata Home», non riesce a usare nessuna icona. L'icona di
un'app installata non si aggiorna mai da sola — viene presa una volta sola, in
quel momento — quindi il quadrato resta finché non si rifà l'operazione.

**La causa non è stata accertata.** Dal contenitore in cui girano queste prove il
sito pubblicato non si raggiunge (il proxy nega sia `peps71.github.io` sia l'API
delle Pages), e in locale tutte le icone si scaricano e si decodificano. Quindi
qui si è tolto di mezzo tutto quello che era cambiato intorno all'icona e si è
scritta la dichiarazione nel modo più semplice che esista:

| Prima | Adesso | Perché |
| --- | --- | --- |
| `"id": "./"` nel manifesto | tolto | Era l'unica cosa aggiunta nella 142 che tocca l'**identità** dell'app. Senza, vale lo `start_url` — che è l'identità che questa app ha sempre avuto |
| `"src": "./icon-192.png"` | `"src": "icon-192.png"` | Identico una volta risolto, ma una variabile in meno |
| `<link rel="apple-touch-icon" href="./apple-touch-icon-180.png">` | `href="apple-touch-icon-180.png"`, con `sizes="180x180"`, più la riga `apple-touch-icon-precomposed` per le versioni vecchie di iOS | Stessa ragione, e la misura dichiarata toglie al telefono un passaggio da indovinare |

Le icone non sono state toccate: i file sono quelli, byte per byte.

### Il controllo che mancava

Le prove guardavano che le icone **esistessero** e fossero della misura giusta.
Non guardavano che **arrivassero**. Adesso `prove/installabile.mjs` le chiede una
per una come le chiederebbe il telefono e controlla stato, tipo e peso della
risposta:

```
4bis. le icone arrivano davvero a chi le chiede
  icon-192.png: 200 image/png 89354 byte
  apple-touch-icon-180.png: 200 image/png 79919 byte
```

### Il limite da tenere a mente

Questo controllo gira **sul computer, su un server locale**. Non dice niente su
cosa serve GitHub Pages, e non dice niente su cosa fa l'iPhone: Safari sceglie
l'icona con regole sue, che cambiano da una versione all'altra di iOS, e qui non
c'è nessun iPhone. Una prova automatica non può chiudere questo cerchio da sola —
l'ultimo passo resta guardare il telefono.

## Le foto: lo scontrino, il danno, il documento (versione 143)

Una nota dice «gomme nuove, gommista di via Firenze». Con la foto dello
scontrino attaccata, tre mesi dopo dal carrozziere o dall'assicurazione non si
cerca più niente in nessun cassetto. Da qui ogni nota può portarsi dietro fino a
sei foto.

Si scatta dal pulsante **Aggiungi una foto** nel modulo della nota, oppure dalla
matita su una nota già scritta. Il pulsante non ha l'attributo `capture`: così il
telefono apre un menu invece della sola fotocamera, e lo scontrino fotografato al
distributore la mattina si può allegare la sera. Le foto si vedono sia in
**Gestione → Note** sia **sotto la giornata** a cui la nota si riferisce; si
toccano e si aprono a tutto schermo.

### Dove stanno le foto, e perché non dove sta il resto

Tutti gli archivi dell'app vivono in `localStorage`, che ha un tetto fra i 5 e i
10 MB. **Una sola foto dell'iPhone, da 3 a 5 MB, lo riempirebbe.** Quindi due
accorgimenti, e sono tutti e due obbligatori, non eleganze:

1. **la foto si rimpicciolisce nel telefono prima di salvarla** (`comprimiFoto`):
   lato lungo 1600 punti e qualità calante finché non sta sotto il quarto di
   mega. Nella prova una foto da 798 KB a 3000×2000 esce a **243 KB a 1600×1067**,
   e lo scontrino resta leggibile;
2. **finisce in IndexedDB**, il magazzino grande del browser, che quel tetto non
   ce l'ha. Nei dati dei conti entra solo l'identificativo della foto, che sono
   sedici cifre.

Il risultato lo misura la prova: con una foto allegata il file di backup resta di
**1 KB** mentre la foto, fuori, ne pesa 243. Nel backup e in tutto `localStorage`
non c'è nessuna immagine — la prova le cerca una chiave alla volta.

### Sul Cloud, ma non in continuo

Tutti gli altri archivi hanno un `onSnapshot` che tiene i dispositivi allineati da
solo. Per le foto no: sarebbero megabyte riscaricati a ogni apertura dell'app, in
mezzo al traffico, a spese del telefono. Si caricano quando si scattano e si
leggono **una per una, solo quando servono davvero** — cioè quando le si guarda da
un altro dispositivo. Una volta scese restano nel magazzino locale e non si
ripassano più. Le regole di Firestore non vanno toccate: coprono già tutta la
cartella dell'account.

### Il backup delle foto viaggia per conto suo

Dentro il backup normale le foto lo farebbero passare da qualche centinaio di
kilobyte a decine di megabyte, e quel file deve restare leggero perché lo si fa
spesso. In **Gestione → Backup** c'è un pulsante a parte, *Scarica le N foto
allegate*, e il suo gemello per rimetterle. Le note sanno già quali foto cercare:
nel backup normale ognuna porta la lista degli identificativi. Se una foto manca,
la nota si disegna lo stesso e il riquadro resta grigio — non si rompe niente.

### Quando una nota se ne va

Una foto senza la sua nota non la ritrova più nessuno: viene eliminata con lei, e
la domanda di conferma lo dice prima («se ne vanno anche le 2 foto allegate»).
Staccare una singola foto dalla matita la elimina qui e sul Cloud.

### Due difetti presi mentre si costruiva

**Il riquadro che restava vuoto per sempre.** Le foto non si caricano durante il
disegno — la schermata resterebbe ferma ad aspettare il magazzino — ma subito
dopo, riempiendo i riquadri lasciati vuoti. Per non far partire dieci caricamenti
insieme avevo messo un interruttore: se un riempimento era in corso, il successivo
si lasciava perdere. Sembrava prudente ed era un difetto: la schermata si
ridisegna in continuo, e il ridisegno che capitava mentre le foto stavano
arrivando restava con i riquadri vuoti **per sempre**. Adesso le richieste si
mettono in fila invece di sparire. È uscito dalla prova, non dall'occhio.

**Due classi che non esistevano.** Le miniature erano larghe `w-14` e alte `h-14`:
due classi che il foglio di stile dell'app non conosce, quindi due righe che non
facevano niente, in silenzio. Il controllo delle classi non le aveva viste perché
stavano dentro una costante JavaScript e non in un attributo `class="..."`. La
misura adesso sta nello stile, e `prove/classi.py` guarda anche dentro le costanti
`CLASSE_*`.

## Si installa come una vera app: il controllo, e sei difetti che nascondeva (versione 142)

TaxiManager è una PWA: aggiunta alla schermata Home di un iPhone o di un telefono
Android si apre a tutto schermo, senza la barra del browser, e funziona senza campo.
Quello che decide se si comporta da app o da pagina web non si vede mai guardando
l'app: sta nel manifesto, nelle icone e in tre righe dell'intestazione. Finché
nessuno lo misura, un difetto lì dentro non dà nessun segnale.

La prova nuova, `prove/installabile.mjs`, lo misura. Il giudizio sul manifesto non
lo diamo noi: lo chiede al browser stesso (`Page.getAppManifest`), che è lo stesso
codice che decide se proporre l'installazione. Poi apre davvero le icone e le
misura un punto alla volta, legge l'intestazione della pagina, confronta il colore
della schermata di apertura con lo sfondo vero, calcola se la barra in basso e il
messaggio di servizio stanno sopra la barra di casa dell'iPhone, e infine stacca la
rete per controllare che `start_url` apra l'app e non la pagina di errore.

Alla prima passata ha trovato sei cose, tutte vere, tutte invisibili a occhio:

| Cosa | Perché contava |
| --- | --- |
| L'icona ritagliabile non aveva una vera cornice | Android non mostra l'icona com'è: la taglia con la forma di sistema. Al posto del margine c'era l'arte stessa sfocata e ingrandita - sembrava una cornice, ma restava disegno: il ritaglio tondo si portava via il muso e la coda dell'auto |
| La stessa icona aveva punti trasparenti | Sull'iPhone i punti trasparenti diventano neri |
| `background_color` era `#f9fafb`, lo sfondo vero `#faf9f6` | La carta dell'app era diventata calda e il manifesto era rimasto al grigio di prima: all'apertura si vedeva un lampo di colore diverso |
| Mancava `id` nel manifesto | È il nome con cui il telefono riconosce l'app: senza, cambiando l'indirizzo di partenza la crede un'altra |
| Mancava `mobile-web-app-capable` | C'era solo la riga per l'iPhone, non quella che legge Android |
| Il messaggio di servizio stava a 96 punti dal fondo | La barra in basso è alta 63, ma sull'iPhone si allunga di altri 34 per stare sopra la barra di casa: il messaggio ci finiva sopra, proprio mentre dice «corsa registrata». Adesso l'altezza si somma invece di indovinarla |

L'icona non è stata ritoccata a mano: è stato corretto `strumenti/icone.mjs`, che la
rigenera da `icona-sorgente.jpg`. Ora il margine è giallo taxi pieno e l'arte sta
tutta dentro la zona sicura. Le altre sei icone sono tornate identiche al byte, il
che dice che lo strumento è deterministico.

**Un difetto della prova stessa, per ricordarselo.** Il controllo sul messaggio di
servizio continuava a fallire anche dopo la correzione. Il valore già calcolato non
serviva - `env(safe-area-inset-bottom)` sul computer vale zero - e bisognava andare a
leggere la regola nel foglio di stile. Ma la ricerca saltava proprio quella regola:
nei browser nuovi ogni regola CSS ha una lista di regole annidate, quasi sempre
vuota, e scendendo lì dentro la regola stessa non la si guardava mai. Una prova che
dice «rotto» quando è a posto fa perdere tempo quanto una che tace.

## Le note: quello che è successo, con la sua data (versione 141)

Una scheda nuova in **Gestione → Note**. Serve a rispondere a una domanda che
dentro l'app non aveva risposta: *«quand'è che mi era successo?»*. La gomma
cambiata, la grandinata, il cliente da ricordare, la multa contestata, la visita
medica.

Una nota ha tre cose: **quando**, **che tipo** e **che cosa è successo**. I tipi
proposti sono guasto o riparazione, incidente, multa o contestazione, cliente,
documenti e pratiche, vettura, salute, lavoro, altro — più «Altro (scrivi tu)»
per uno che non c'è in elenco, come già funziona per le spese.

### Dove si vedono

Nella scheda **Note**, raggruppate per mese e dalla più recente, con un filtro
per tipo che compare quando i tipi usati sono più d'uno. E, soprattutto,
**sotto la giornata a cui si riferiscono**: aprendo quel giorno in «Giornate» o
in «Andamento», la nota è lì con il suo tipo. Scriverle e non ritrovarle dove
quella giornata si legge sarebbe stato metà lavoro.

### Quello che le note NON fanno

**Non sono movimenti e non entrano in nessun conto.** Incassi, spese, numero di
corse, budget, conguaglio, costo della giornata e stima delle tasse non le
vedono nemmeno. La prova lo verifica una per una: dopo aver scritto due note,
ognuno di quei numeri è identico al centesimo.

Viaggiano nel **backup** e si sincronizzano sul **Cloud** come scadenze e
vetture, con lo stesso trattamento prudente: un elenco vuoto che arriva dal
server si applica solo dopo che il Cloud ha dimostrato di accettare le
scritture.

### Una guardia che ha fatto il suo mestiere

Registrando la scheda nuova mi ero dimenticato la lista bianca delle schede
valide. Il risultato non è stato una schermata rotta: `switchTab('note')`
riportava tranquillamente alla dashboard, perché l'app scarta i nomi di scheda
che non conosce. Il difetto è saltato fuori alla prima riga della prova, che non
trovava il campo della data.

Prova nuova, `prove/testNote.mjs`, venti controlli dai tasti veri. Le due sonde
di impaginazione adesso guardano anche questa schermata.

## Il controllo che trova le spese rimaste senza voce (versione 140)

La 139 chiede di riagganciare le spese **nel momento in cui** rinomini una
voce. Ma chi l'ha rinominata prima si ritrova il danno già in archivio, e
nessuno glielo dice. Adesso l'app lo cerca da sola.

In cima al budget compare un avviso quando trova spese che **somigliano a una
voce ma non le sono agganciate**: quante sono, quanto fanno, le prime sei con
data e importo, e un tasto **«Aggancia»**. La sezione del budget si apre da
sola quando ce n'è almeno una.

### Il criterio è stretto di proposito

Si guardano solo le spese che **non si agganciano a nessuna voce** e che non
sono già nel mucchio dei costi fissi fuori budget (di quelle parla già il
conguaglio). Di queste, solo quelle il cui nome **contiene il nome di una voce o
è contenuto in esso**: «Radio» e «Radio taxi» si trovano, «Carburante» e
«Lavaggio» no. E se una spesa somiglia a **due** voci, l'app tace invece di
indovinare.

«Aggancia» riscrive solo l'etichetta perché combaci con la voce — importi, date
e metodi non si toccano — e conserva il dettaglio dopo il trattino. Chiede
conferma dicendo quante spese e per quanti euro.

Prova nuova, `prove/testOrfane.mjs`, sedici controlli. Oltre a verificare che il
riaggancio funzioni, misura la cosa che conta davvero: **la giornata perde
esattamente il doppione**, non un euro di più — carburante e lavaggio restano
fuori budget perché fuori budget ci stanno per davvero.

## Controllo di coerenza, e la voce rinominata che si perdeva la storia (versione 139)

Un giro completo sul motore costruito dopo la versione 121: il costo della
giornata con dentro l'IRPEF, il budget fuso col conguaglio, i corrispettivi, il
segno «da verificare». Stesso metodo di allora: identità che devono valere
sempre, e se due strade portano allo stesso numero devono portarci davvero.

**Ottantuno identità, nessuna incoerenza.** Fra queste: il costo del giorno è
budget + spese del giorno + IRPEF da tutte e due le strade che lo calcolano; la
quota IRPEF moltiplicata per i giorni dell'anno fa l'IRPEF dell'anno, ed è
identica in ogni giorno dello stesso anno; i contributi INPS restano fuori da
quella quota; ogni spesa coperta dal budget finisce in una riga del conguaglio,
una volta sola; i dodici mesi dei corrispettivi fanno gli incassi dell'anno e
non perdono nemmeno una corsa; i segni «da verificare» contati per giorno fanno
quelli contati per metodo.

Più dieci situazioni scomode sul motore nuovo — anno senza incassi, voce a zero,
voce senza nome, bisestile, utile da scaglione alto, solo contanti, spesa con
data futura, voce che vale un giorno solo, importi negativi per sbaglio: nessuna
eccezione, nessun NaN, nessuna schermata sporca. E nessuna funzione morta su 471.

### Ma un difetto vero c'era, ed era silenzioso

**Rinominare una voce di budget le faceva perdere tutte le spese già
registrate.** Una spesa si aggancia al budget dal nome: rinominando «Radio taxi»
in «Radio», le rate già pagate smettevano di agganciarsi. Il danno era doppio:

- la voce mostrava **speso 0,00 €**, come se non l'avessi mai pagata;
- quegli stessi soldi ricominciavano a pesare sulla giornata come **spese fuori
  budget**, mentre la quota del budget pesava lo stesso.

Misurato: la giornata passava da **8,63 € a 18,01 €**, con la stessa spesa
contata due volte. Senza un avviso, senza un numero rosso: solo un costo
giornaliero diventato il doppio.

Adesso l'app se ne accorge. Al salvataggio, se il nome è cambiato, cerca le
spese che erano agganciate a quello vecchio e chiede se riagganciarle. Si
riscrive solo l'etichetta — importi, date e metodi non si toccano — e il
dettaglio dopo il trattino si conserva: «Radio taxi - rata marzo» diventa
«Radio - rata marzo». Rispondendo di no non cambia niente.

Prova nuova, `prove/testRinomina.mjs`, dieci controlli. Verificata nell'unico
modo che conta: **contro il codice della 138 fallisce**, e fallisce proprio sul
controllo che la giornata non raddoppi.

## La scheda si chiama «Spese» (versione 138)

Con la stima delle tasse passata in «Commercialista», il nome «Spese e tasse»
prometteva qualcosa che liù non c'è più. Adesso la scheda si chiama **Spese**,
sia nel titolo sia nell'indice di Gestione.

Per strada sono venuti fuori **due rimandi a un nome ancora più vecchio**,
«Spese & Fisco», rimasti da qualche versione fa:

- nella scheda del pareggio, «accantonamento 51% · calcolato sulla stima di
  Spese & Fisco» — e quella stima, dalla 137, sta in **Commercialista**:
  il rimando era sbagliato due volte;
- nel registro spese, «il confronto con quello che hai speso davvero in
  Spese & Fisco» → adesso ««Spese»».

Aggiornati anche i tre commenti nel codice che citavano il nome vecchio, e le
prove che aprivano la schermata chiamandola per nome.

## La stima delle tasse va dal commercialista (versione 137)

Stava in fondo a «Spese e tasse», sotto il carburante e la manutenzione. Ma è
roba da scrivania — INPS, IRPEF, addizionali, la soglia del forfettario — e si
guarda quando si fanno i conti con chi li firma, non mentre si segna un pieno.

È passata in **Commercialista**, sotto il prospetto da stampare. Con lei si è
spostato anche il blocco **Approfondimenti fiscali** (il confronto fra le due
basi di calcolo e la soglia del regime forfettario): diceva di sé «numeri da
guardare una volta l'anno con il commercialista», quindi lasciarlo indietro
avrebbe diviso in due lo stesso discorso.

Il markup è quello di prima, intero: cambia solo la schermata che lo ospita. È
stato estratto in una funzione sua, `sezioneStimaTasse()`, invece di essere
trascinato da una schermata all'altra — l'unica variabile che prendeva da fuori,
la soglia del forfettario, adesso se la calcola da sé.

Sta **fuori dal foglio da stampare**: il prospetto è fatto di numeri del
registro, la stima è un calcolo dell'app, e mescolarli in un documento che va al
commercialista sarebbe stato scorretto.

### Il totale delle uscite è tornato

Finché la stima stava lì, il totale delle spese dell'anno si leggeva dentro quel
blocco. Spostandolo, una schermata che parla di spese restava senza il totale
delle spese. Adesso c'è, sopra le tre schede per categoria: **uscite dell'anno,
e di cui tracciate**.

### I rimandi

Tre testi puntavano a una sezione che non è più lì. Il budget diceva «INPS e
IRPEF lasciali fuori: sono già stimate più sotto» → adesso dice «in
Commercialista». E i due sottotitoli, nella schermata e nell'indice di Gestione,
dicono cosa c'è davvero in ciascuna.

### La prova

`coerenzaVideo` controllava che sei numeri fiscali comparissero in «Spese e
tasse»: adesso li cerca in «Commercialista». E c'è un controllo nuovo che
pretende il contrario — che in «Spese e tasse» quei numeri **non** ci siano
più. Una sezione spostata che resta anche dove stava è un doppione, ed è
esattamente l'errore che un cambio così può lasciarsi dietro.

## Righe sempre uguali, e un separatore (versione 136)

Le tre cifre stavano in un blocco unico che andava a capo da sé. Con un budget
da quattro cifre lo speso finiva sotto; con uno da tre restava accanto. Due
voci di fila non si leggevano mai allo stesso modo:

    budget 1.387,00 €   speso 0,00 €
    +1.387,00 €
    ---
    budget 1.200,00 €
    speso 370,00 €   +830,00 €

Adesso la struttura è fissa, qualunque sia la cifra:

    Assicurazione auto                      3,80 €/g
    budget 1.387,00 €
    speso 0,00 € · +1.387,00 €
    ▸ 1 movimento

Il **budget sulla sua riga**, sotto **speso e differenza separati da un punto**,
e in fondo, solo quando c'è qualcosa da dire, le informazioni secondarie:
periodo, scadenza, quota reale di oggi, movimenti.

### La rata è rientrata nella riga del budget

Per una voce mensile servono due numeri — la rata e il totale dell'anno. Prima
stavano su righe diverse; adesso sono insieme, dove il confronto è immediato:
`budget 9.564,00 € (797,00 €/mese)`.

### Un limite, detto

A **320 px** — iPhone SE di prima generazione e poco altro — due cifre da
quattro zeri affiancate non ci stanno: restano 180 px di spazio e ne
servirebbero 185. Lì la differenza va a capo lo stesso, con il separatore che
resta comunque fra le due. **Da 390 px in su**, cioè su qualsiasi telefono degli
ultimi dieci anni, stanno sulla stessa riga.

La prova lo dice esplicitamente invece di nasconderlo: controlla la **posizione
verticale vera** degli elementi a 320, 390 e 430 px, pretende che lo speso stia
sempre sotto il budget e che il separatore ci sia a tutte le larghezze, e
pretende l'affiancamento solo da 390 px in su. Otto controlli nuovi,
ventinove in tutto.

## Tre cifre, tre colori, sempre gli stessi (versione 135)

Le tre cifre sotto ogni voce del budget erano colorate con criteri diversi: il
budget grigio, lo speso grigio o rosso a seconda di quanto fosse maturato
dell'anno, la differenza grigia, verde o rossa. Tre regole da ricordare per
leggere una riga sola.

Adesso la regola è una:

| Cifra | Colore |
| --- | --- |
| **budget** | blu — è la previsione |
| **speso** | **rosso** se qualcosa è uscito, **grigio** se non ancora |
| **differenza** | **verde** se avanza, **rossa** se sfora, grigia se è pari |

Tutte e tre con lo stesso peso, così si leggono come una riga sola e non come
tre informazioni di importanza diversa. La stessa regola vale sulla riga delle
spese fuori budget.

### Cosa si è perso, e dov'è finito

Prima lo «speso» diventava rosso quando quella voce correva più in fretta
dell'anno — un'informazione utile, ma che richiedeva di sapere la regola.
Adesso il rosso dice solo «qui è uscito del denaro». Il confronto col passo
dell'anno non è sparito: sta nel suggerimento al tocco prolungato sullo speso
(«A oggi ne è maturato 1.060,20 €») e, per tutto il budget insieme, nella barra
dello stato di avanzamento sopra l'elenco.

Otto controlli nuovi (ventuno in tutto) su quattro voci costruite apposta — mai
pagata, sotto budget, sforata, pari — e non sulle classi scritte nel codice ma
sul **colore calcolato dal browser**, che è quello che l'occhio vede davvero.

## Budget e conguaglio, una sezione sola (versione 134)

Erano due schede separate che parlavano delle **stesse voci**: sopra l'elenco
modificabile («Assicurazione auto · 3,80 €/g»), mezzo schermo più giù una
tabella con gli stessi nomi e i numeri veri («Assicurazione auto · 1.387,00 € ·
speso 0,00»). Per sapere se l'assicurazione stava dentro il budget bisognava
cercarla due volte.

Adesso la voce è **una riga sola**:

    Assicurazione auto                       3,80 €/g   [modifica] [elimina]
    budget 1.387,00 € · speso 0,00 € · +1.387,00 €

Toccandola si aprono i movimenti che l'hanno fatta, come faceva la tabella del
conguaglio. Modifica ed eliminazione sono sulla stessa riga.

### Cosa resta, e dove

Tutto quello che c'era nel conguaglio è rimasto, dentro la stessa scheda: la
**barra dello stato di avanzamento** (a che punto è l'anno, quanto ne hai
speso), la **differenza complessiva** accanto alla previsione giornaliera in
testata, l'avviso sui **movimenti con data futura**, quello su un anno **senza
nessuna spesa registrata**, e la riga gialla delle **spese fuori budget** in
fondo all'elenco, con l'assegnazione a una voce.

La colonnina «a oggi» di ogni riga non c'è più come testo: su un telefono
allungava la riga di un terzo. Il segnale che serviva c'è ancora, ed è più
diretto: **«speso» diventa rosso** quando quella voce corre più in fretta
dell'anno. Il valore esatto resta nel suggerimento al tocco prolungato.

Via anche l'importo per periodo sulle voci annuali («1.387,00 €/anno» diceva la
stessa cosa di «budget 1.387,00 €»); resta sulle mensili, dove 797 €/mese e
9.564 € l'anno sono due informazioni diverse.

### Quanto si è accorciato

Con dieci voci e le loro spese, misurato a 390 px:

| | Prima | Dopo |
| --- | --- | --- |
| Le sezioni del budget | 978 + 1666 = **2644 px** | **1626 px** |
| La pagina intera | 5146 px | **4104 px** |

Tre controlli nuovi nella prova (tredici in tutto): la sezione deve portare i
numeri del conguaglio, e dev'essercene **una sola** — così se un domani qualcuno
rimette la seconda scheda, la prova se ne accorge.

## Il budget compattato (versione 133)

Con dieci voci, la sezione del budget era alta **2181 px** su un telefono: si
scorreva mezzo minuto per arrivare al conguaglio. Adesso è **969 px**, meno
della metà, con le stesse dieci voci.

### Da dove venivano tutti quei pixel

**Tre paragrafi di spiegazione sempre aperti** nella testata della sezione:
cosa sono i costi fissi, perché il budget è la base minima, cosa succede quando
il conto vero supera la previsione. Testo giusto, ma da leggere una volta, non
ogni volta che apri la pagina. Sono finiti nel pieghevole «Come funziona, e
come si compila», insieme a quelli che c'erano già. Nella testata restano il
titolo, il numero di voci e la previsione giornaliera.

**Ogni voce era una scheda** col suo bordo, il suo fondo grigio e due pulsanti
scritti a parole («Modifica», «Rimuovi»). Adesso l'elenco è un blocco solo con
le righe divise da una linea, come il registro delle corse: nome e quota
giornaliera sopra, importo e periodo in piccolo sotto, e due icone — matita e
cestino — a destra. Da ~110 px a **60 px** per voce.

**Il tasto «Salva il budget»** stava sempre lì, anche quando non c'era niente
da salvare. Adesso compare solo mentre una voce è aperta in modifica: chiudendo
con «Fatto» il salvataggio avviene già.

### Com'è adesso

Il tasto **«+ Inserisci una voce di budget»** in cima, e sotto l'elenco
intitolato **«Budget del 2026»** con modifica ed eliminazione su ogni riga.

### Quello che è saltato fuori per strada

Stringendo le righe, due nomi finivano tagliati a 375 e 390 px — «Commercialista»
e «Finanziamento» sono parole singole e lunghe, e non vanno a capo. La scheda è
passata da `p-6` a `p-5` (sedici pixel di larghezza in più, che su un telefono
stretto contano) e la classe del nome adesso spezza la parola invece di
lasciarla tagliare: una parola spezzata si legge, una tagliata no.

Prova nuova, `prove/testBudgetCompatto.mjs`: undici controlli. Misura
**l'altezza** della sezione e di una riga con dieci voci — non è una prova di
stile, è una prova di quanta pagina occupa, che è la cosa che si era rotta —
controlla che le spiegazioni ci siano ancora ma chiuse, e percorre
inserisci / modifica / elimina dai tasti veri.

## Due caselle, non tutta la riga (versione 132)

La 131 colorava la riga intera. Sbagliato: una riga tutta gialla dice che c'è
qualcosa da guardare, ma non dice **dove** — e in un prospetto che si compila
una colonna alla volta è proprio il «dove» che serve.

Adesso si accendono **due caselle e due soltanto**: il **giorno** e il **metodo
di pagamento** con cui quella corsa è stata incassata. Le altre colonne, la
colonna del totale compresa, restano bianche.

    Giorno    Contanti    POS        Conto     Totale
    10/03 █    61,00     █ ⚑ 42,50       —      103,50
    12/03       —            —          18,00    18,00

La casella del giorno tiene la barra arancione sul bordo sinistro: sta nella
colonna che resta ferma mentre la tabella scorre di lato, quindi la vedi da
qualunque colonna tu stia guardando.

La prova adesso controlla anche il contrario di quello che deve succedere:
**una sola** casella colorata fra i metodi, il totale bianco, e le righe senza
segno completamente pulite. Ventisette controlli.

## La riga da controllare si vede (versione 131)

La cella colorata da sola non bastava: la tabella dei corrispettivi scorre di
lato, e se la colonna di quel metodo è fuori schermo non si vede più niente.

Adesso la riga si evidenzia su tre livelli, dal generale al particolare:

- **tutta la riga** prende un fondo giallo chiaro;
- **la colonna del giorno** — quella che resta ferma mentre la tabella scorre,
  quindi l'unica che si vede sempre — prende una tinta più carica e una barra
  arancione sul bordo sinistro;
- **la cella del metodo** tiene la tinta più decisa e la bandierina.

Così la riga dice **quale giorno** guardare e, dentro la riga, la cella dice
**quale cifra** controllare.

I colori sono scritti a mano invece che con le classi di Tailwind, perché
devono scavalcare il fondo fisso della colonna ferma: senza, quella resterebbe
bianca in mezzo a una riga gialla.

Sei controlli nuovi nella prova (ventisei in tutto), e non sul markup ma sul
**colore calcolato**: la riga segnata deve staccarsi da quelle normali, la
colonna ferma dev'essere colorata e portare la barra, e le righe senza segno
devono restare bianche.

## Il segno va sulla colonna del metodo (versione 130)

Nella 129 i corrispettivi portavano il promemoria in due posti: un riquadro
giallo in cima alla sezione, con l'elenco di tutte le corse da controllare, e
una pastiglia nella colonna del giorno. Era troppo, e soprattutto era nel posto
sbagliato: il prospetto dei corrispettivi si compila **una colonna alla volta**,
quindi la nota serve dov'è la cifra da controllare, non sopra tutto il resto.

Adesso il segno sta **solo nella cella del metodo di pagamento** con cui quella
corsa è stata incassata. La cella prende un fondo giallo chiaro e una
bandierina; se le corse da verificare in quel giorno e con quel metodo sono più
d'una, accanto alla bandierina c'è il numero. Il resto della tabella non cambia.

Via il riquadro in cima e via la pastiglia nella colonna del giorno. La
funzione che costruiva l'elenco del mese non la guardava più nessuno ed è stata
tolta.

Nel registro della giornata e sulla testata della giornata non cambia niente:
lì il segno resta dov'era.

## Una corsa da ricontrollare a fine mese (versione 129)

Capita di registrare una corsa su cui resta qualcosa da verificare: un importo
da confermare, una ricevuta da cercare, una convenzione da controllare. Finora
l'unico modo era ricordarselo.

Adesso ogni corsa ha una **bandierina**. Toccandola la corsa si segna, e il
segno la segue dappertutto:

- **nel registro della giornata**: la riga diventa gialla e porta la pastiglia
  «da verificare»;
- **sulla testata della giornata**, anche chiusa: «2 da verificare», così non
  serve aprire l'elenco per accorgersene;
- **nei corrispettivi**, che è il posto dove i conti del mese si chiudono: in
  cima alla sezione c'è l'elenco di quello che resta da controllare — data,
  importo, metodo — con un tasto «Verificata» per togliere il segno, e ogni
  riga apre la giornata corrispondente. La riga del giorno, nella tabella,
  porta il suo conteggio.

Si può anche segnare al momento: nel modulo della corsa c'è la spunta **«Da
verificare a fine mese»**.

### Quello che il segno NON fa

Non è una nota e non cambia nessun importo: incassi, totali del mese, numero
di corse e stima delle tasse restano quelli di prima. È un promemoria, e si
toglie toccandolo di nuovo. Il campo si scrive sul movimento solo quando c'è:
una corsa senza niente da verificare resta pulita com'era.

Nel **prospetto CSV** la colonna «Da verificare» compare solo se quel mese ha
almeno una corsa segnata: nei mesi normali il file che va al commercialista
resta identico a prima.

Prova nuova, `prove/testVerifica.mjs`: diciassette controlli sul dato, sulle
tre schermate e sul fatto che nessun importo si muova.

## L'aggiornamento non arrivava sul telefono (versione 128)

«L'hai rilasciata la v127? Perché anche se aggiorno rimane alla precedente.»
La versione era pubblicata davvero — GitHub Pages l'aveva messa online — ma
sul telefono non arrivava. Il difetto era nel service worker, ed era vero.

### Cosa succedeva

Installandosi, il service worker si scarica i file dell'app con `cache.add`.
`cache.add` fa una **fetch normale**, e una fetch normale può essere servita
dalla **cache HTTP del browser**. GitHub Pages manda `Cache-Control:
max-age=600`: per dieci minuti dopo uno scarico, la stessa richiesta torna
dalla cache senza toccare la rete.

Quindi: due versioni pubblicate a meno di dieci minuti l'una dall'altra (v126
alle 11:32, v127 alle 11:42) e il service worker **nuovo** si salvava la pagina
**vecchia**. Il numero di versione del service worker cambiava, l'app no.

Il tasto «Aggiorna adesso» peggiorava le cose: `registration.update()` non
trovava niente di nuovo da installare, la pagina si ricaricava, e si riapriva
la stessa versione. Da fuori sembrava che il tasto non facesse niente.

### Le tre correzioni

1. **I file si scaricano dalla rete, per forza**: `cache.add(new Request(file,
   { cache: 'reload' }))`. Se un browser vecchio non conosce l'opzione si
   riprova alla maniera di prima — meglio una copia dubbia che nessuna copia
   offline.
2. **Il service worker si registra con `updateViaCache: 'none'`**, così nemmeno
   lui può essere letto da una cache.
3. **«Aggiorna adesso» ha una via d'uscita.** Quando non trova una versione in
   attesa non si limita più a ricaricare: chiede al service worker di
   riscaricare i file dalla rete (messaggio `RISCARICA_APP`) e poi ricarica.
   Costa pochi secondi e toglie di mezzo il caso peggiore, cioè una copia
   vecchia già finita in cache. I messaggi dicono cosa sta succedendo invece di
   tacere.

### La prova che mancava

`prove/testSW.mjs` non poteva vedere questo difetto: il suo server serve i file
con `no-cache`. La prova nuova, `prove/testAggiorna.mjs`, si comporta come
GitHub Pages (`max-age=600`), pubblica una versione A, scalda la cache HTTP,
pubblica una B entro i dieci minuti e controlla che in cache finisca la B.

Verificata nell'unico modo che conta: **con il service worker della v127 la
prova fallisce**, con quello nuovo passa.

## Le diciture, riscritte da gestionale (versione 127)

L'app parlava come un amico al bar: «Come va il 2026», «Ti resta», «Quanto?»,
«Mi fa fattura», «Da dove a dove (se vuoi)», «Benvenuto: dicci chi sei». È un
gestionale per un'attività di taxi, non una chiacchierata: le diciture adesso
dicono la cosa e basta.

### Titoli e sezioni

| Prima | Adesso |
| --- | --- |
| Come va il 2026 | Andamento 2026 |
| Le mie auto | Parco auto |
| Ti resta | Margine |
| Da mettere da parte · Tuoi | Da accantonare · Netto |
| Resta a te | Netto stimato |
| Come è fatto questo conto | Dettaglio del calcolo |
| 3 scadenze da tenere d'occhio | 3 scadenze in avvicinamento |
| Paghi queste cose, ma non sono nel budget | Costi ricorrenti non presenti a budget |
| A che punto sei | Stato di avanzamento |
| Cosa c'è, anno per anno | Dati presenti, anno per anno |
| Giornata / Mese più fiacco | Giornata / Mese peggiore |

### Campi dei moduli

| Prima | Adesso |
| --- | --- |
| Quanto? | Importo (€) |
| Come ha pagato? · Come hai pagato? | Metodo di pagamento |
| Mi fa fattura | Con fattura |
| Che spesa è | Tipo di spesa |
| Da dove a dove (se vuoi) | Tratta (facoltativa) |
| Quanto vale oggi, a occhio (€) | Valore attuale stimato (€) |
| Quanto hai incassato (€) | Importo incassato (€) |
| Quanto ti è costata | Costo sostenuto |
| Quanto costa ogni chilometro | Costo al chilometro |
| Quale ti è convenuta di più | Quale è stata più conveniente |

### Sottotitoli delle schermate

Descrivono il contenuto invece di commentarlo:

- «Quanto ti costa un giorno di lavoro, dove vanno i soldi e quanto è già del
  fisco» → «Costo di una giornata, ripartizione delle uscite e quota già
  destinata al fisco»
- «Quelle che hai avuto, quella che usi: quanto sono costate e quanta strada
  hanno fatto» → «Vetture in uso e dismesse: costi sostenuti e chilometri
  percorsi»
- «Quale turno e quale giorno della settimana ti rendono di più» → «Resa per
  turno e per giorno della settimana»
- «dati al sicuro sul Cloud» → «Dati sincronizzati sul Cloud»

### La scheda del titolare

«Benvenuto: dicci chi sei» è diventato «Dati del titolare», «Lo faccio dopo»
è «Compila più tardi», «Salva e comincia» è «Salva e prosegui». Anche i testi
di spiegazione sono passati dal «tu» all'impersonale.

### Una parola che non ci stava

«DA ACCANTONARE», in maiuscolo con le lettere distanziate, a 320 px non entrava
in mezza colonna: «ACCANTONARE» è una parola sola e non va a capo. Tolta la
spaziatura extra su quella sola etichetta, e le due cifre sotto passate alla
classe che adatta il corpo come le altre.

## Una cifra sola per il pareggio (versione 126)

La testata scura diceva **Spese 83,90** e la scheda sotto **Costo fisso al
giorno 93,61**: due numeri diversi per la stessa giornata. Per sapere quanto
serviva per andare a pari bisognava guardare in due posti e capire perche' non
coincidevano.

Adesso c'è una funzione sola, `costoGiornata`, e la leggono tutte e due. Tre
pezzi:

1. la **quota dei costi a budget** di quel giorno — l'assicurazione pesa ogni
   giorno, non solo il giorno in cui la paghi;
2. le **spese fuori budget di quel giorno** — se oggi hai fatto il pieno, oggi
   devi incassare quei soldi in più per andare a pari;
3. la **quota dell'IRPEF** che l'anno promette.

La casella si chiama **«Costo giorno»** invece di «Spese»: dentro c'è anche una
tassa, e una tassa non è una spesa già uscita. Di conseguenza il **«ti resta»**
della testata è ora esattamente il **«sopra / sotto il pareggio»** della scheda:

    COSTO GIORNO  −88,77        PAREGGIO            88,77
    TI RESTA       −0,47        SOTTO IL PAREGGIO   −0,47

Un'occhiata sola, a fine turno, dice quanto manca.

Il cambio vale anche in **Giornate**, perché lo stesso giorno non può dire due
numeri diversi in due schermate. Su un periodo intero — un mese, tutte le
giornate — la casella resta **«Spese»** con le spese vere: lì non c'è un
pareggio da leggere, ci sono soldi usciti.

### Un primo tentativo sbagliato, e come è saltato fuori

La prima versione di questo cambio faceva entrare nel costo del giorno la
**media mensile** delle spese fuori budget, perché era quello che la scheda
faceva già. Le prove hanno bocciato il risultato: in `testCoperto`, una
giornata con 50 € di gasolio registrato mostrava «Costo giorno −1,61» e «Ti
resta 198,39» — ma in tasca c'erano 150 €, non 198. Quei 50 € erano usciti
davvero, quel giorno.

Quindi il modello è cambiato: le spese fuori budget restano sul giorno in cui
le hai fatte, come ha sempre fatto la testata. Solo le voci a **budget** si
spalmano — che poi era il senso della versione 109. E la domanda «quanto devo
guadagnare oggi per andare a pari» trova una risposta letterale: se oggi hai
speso 50 € di gasolio, oggi te ne servono 50 in più.

### Un meno solo in tutta l'app

Mettendo le due cifre una accanto all'altra e' saltato fuori che erano scritte
con due segni diversi. `Intl` scrive il negativo con il trattino (`-`), mentre
l'app scrive il meno tipografico (`−`) dove lo mette a mano. Nella stessa riga
si leggeva «−88,77» e «-0,47», di lunghezza e altezza diverse. Adesso i tre
formattatori lo uniformano una volta per tutte. I CSV e i backup non passano da
li': scrivono i numeri grezzi, quindi nessun file cambia.

Cinque controlli nuovi in `prove/testPareggio.mjs` (diciassette in tutto): le
due cifre devono coincidere, la casella deve cambiare nome fra giorno e
periodo, e il meno dev'essere sempre lo stesso.

## L'IRPEF entra nel costo della giornata (versione 125)

### «Sopra il pareggio: −32,00» non voleva dire niente

L'etichetta era fissa. Quando il numero era negativo — la giornata non aveva
coperto i suoi costi — la scheda diceva comunque «SOPRA il pareggio» e sotto
mostrava un numero rosso col meno. Due cose che si contraddicono.

Adesso l'etichetta segue il segno: **«Sopra il pareggio»** con il più, in
verde, quando la giornata ha reso più di quello che costava; **«Sotto il
pareggio»** con il meno, in rosso, quando è rimasta indietro. Il segno è
scritto per esteso: un «+12,40» verde e un «−32,00» rosso si leggono senza
doverci pensare.

### Il costo del giorno adesso comprende l'IRPEF

Finora il costo di una giornata era: la quota giornaliera delle voci a budget
più la media delle spese fuori budget. L'IRPEF non c'era, per una ragione
corretta in teoria — non è un costo fisso, è una percentuale sull'utile, e a
utile zero non se ne paga — ma inutile per chi lavora: a giugno la cartella
arriva lo stesso, e va messa via un po' per volta.

Adesso c'è una terza voce:

    a budget 83,90 € + spese fuori budget 0,00 € + IRPEF stimata 21,52 €

È l'IRPEF a scaglioni **più le addizionali regionali e comunali** che ci si
aspetta sull'utile che l'anno promette al ritmo tenuto finora — la stessa
proiezione che l'app già usava per scegliere la percentuale di accantonamento —
divisa per i giorni dell'anno. Si sposta man mano che l'anno va, perché si
muove l'utile su cui è calcolata.

**I contributi INPS restano fuori**: quelli sono una voce del budget, e
contarli qui vorrebbe dire contarli due volte.

### L'avviso sul doppio conteggio

Lo stesso rischio vale per l'IRPEF: se nel budget c'è già una voce che la
comprende, la stessa tassa finirebbe nel conto due volte. L'app controlla i
nomi delle voci di budget e, se ne trova una che parla di IRPEF, lo dice in
chiaro nella scheda invece di lasciare un numero gonfio senza spiegazione.

### Il pareggio e il «ti resta» non sono più la stessa cifra

Erano uguali, e adesso non lo sono più: la scheda scura in cima dice quanto ti
è rimasto in mano dopo le spese, il pareggio dice quanto serve perché la
giornata paghi anche la sua parte di tasse. La scheda lo spiega, sotto «Come è
fatto questo conto».

Anche il pieghevole sull'accantonamento è stato riscritto: diceva «le tasse non
spostano il pareggio», che adesso non è più vero. Quello che si mette da parte
è la tassa su quello che fai **in più** del ritmo dell'anno, perché il ritmo
dell'anno è già dentro il costo del giorno.

### Il titolo

«Quanto costa questa giornata» è diventato **«Costo fisso al giorno»**.

Nuova prova, `prove/testPareggio.mjs`: dodici controlli sulla composizione del
costo, sulle due etichette con il loro segno e il loro colore, e sull'avviso
del doppio conteggio.

### Un difetto che si vedeva solo mentre lavoravi

Cercando una regressione che non c'era, la prova dei testi tagliati ha trovato
una cosa vera: nella schermata «Giornate», **mentre sei in turno**, la
pastiglia «in turno» compare accanto alla data e a 320 px le toglieva settanta
pixel. Si leggeva «sabato 3» e «ottobre 2026» tagliati a metà.

Non era una novità di questa versione: c'era anche prima, e le prove non lo
vedevano perché seminavano turni dalle 8 alle 20 — il difetto compariva solo se
la prova girava dentro quella fascia. Adesso la prova fa cominciare il turno di
oggi un'ora fa e finire fra un'ora, qualunque sia l'ora in cui gira: il caso
stretto si prova sempre. La riga va a capo e la pastiglia scende sotto invece
di stringere la data.

## Meno decorazione, piu' chiarezza (versione 124)

Niente di nuovo in questa versione: e' un giro di pulizia su quello che si vede
e si legge.

### Le emoji nei pulsanti sono andate via

I pulsanti dicevano «💾 Salva e comincia», «📥 Scarica Backup Completo (.json)»,
«🗑️ Cancella tutto». Un'emoji non la disegna l'app: la disegna il telefono, con
il suo stile e la sua eta', e cambia da un modello all'altro. Nell'app le icone
sono disegnate a mano, tutte dello stesso tratto: un'emoji accanto a una di
quelle stona, e dentro un pulsante non aggiunge niente che il testo non dica
gia'. Adesso i pulsanti sono solo testo.

Erano in tutti i messaggi di conferma, dove ogni riga cominciava con ⚡ o ✅.
Anche quelli sono puliti: «Corsa salvata e sincronizzata.» invece di «⚡ Corsa
salvata e sincronizzata!».

### I messaggi di avviso si riconoscono dal colore

I messaggi che segnalano un guaio cominciavano con ⚠️. Al posto dell'emoji c'e'
un secondo tipo di messaggio: `showToast(testo, 'avviso')` lo scrive in rosso
chiaro con il bordo in tinta, mentre quello normale resta giallo. Si distingue
anche di sfuggita, e non dipende da come il telefono disegna un simbolo.

I sedici avvisi dell'app sono passati al nuovo tipo.

### Le cifre tagliate

Una prova nuova, `prove/troncati.mjs`, cerca in tutte le schermate gli elementi
il cui contenuto non ci sta nel riquadro - `scrollWidth` piu' largo di
`clientWidth` - a 320, 390 e 768 px di larghezza. Il controllo di impaginazione
che c'era non li vedeva: il testo non esce dal riquadro, ci sta dentro tagliato
con i puntini.

Ne ha trovati **venti**, e fra questi delle cifre: «−6.026,...», «39.673,00»
tagliato a meta'. Una cifra con i puntini non e' un'informazione incompleta, e'
un numero che non si puo' leggere.

Sono state risolte con due classi che adattano il corpo del carattere alla
larghezza invece di tagliare (`.cifra-casella` per le tre caselle della scheda
scura, `.cifra-riquadro` per i riquadri), con `.titolo-schermata` sui dieci
titoli di schermata, mandando a capo i sottotitoli invece di troncarli, e
rifacendo le righe del confronto fra anni su due livelli invece di tre colonne
strette. La prova ora sta nel giro di `prove/tutte.sh`: adesso non c'e' piu'
niente di tagliato.

### Un solo selettore dell'anno per schermata

In Andamento c'erano due tendine dell'anno a mezzo schermo di distanza: una
nella testata, una dentro la scheda scura del riepilogo annuale - e il titolo
diceva comunque «Come va il 2026». Tre volte la stessa cosa. E' rimasta quella
della testata.

### I nomi dei metodi di pagamento nelle tendine

Nelle tendine i metodi avevano un pallino colorato davanti: «🟢 Contanti»,
«⚫ POS / Carta». Dentro una `<option>` non si puo' colorare niente, e il
pallino era il trucco per avere comunque un colore - ma e' un'emoji come le
altre. Adesso c'e' il nome scritto per intero. I badge e i pulsanti, dove il
colore lo fa il CSS, non cambiano.

Ne e' venuto fuori un difetto: il pulsante dei corrispettivi componeva la sua
etichetta prendendo la prima parola da quella mappa, cioe' il pallino. Senza
pallino avrebbe scritto «Contanti Contanti». Sistemato, e la mappa che era
rimasta identica a un'altra e' stata cancellata.

### Un nome che non ci stava

La prova dell'impaginazione, a 320 px, trovava «Carburante» tagliato nel
riquadro delle voci che l'app propone per il budget: accanto ai due pulsanti a
quel nome restano 82 px e gliene servono 89. Una parola sola non va a capo, e
spezzarla a meta' si legge peggio. Adesso il corpo del carattere si adatta,
come per le cifre, e la parola resta intera.

### Le diciture

I titoli in Maiuscolo Come In Inglese sono passati all'italiano: «Registra
Nuova Corsa (Incasso)» → «Registra una corsa», «Dettaglio Spese per Categoria»
→ «Spese per categoria», «2. Indicatori di Performance Turni & Veicolo» →
«2. Turni e veicolo», «Report Economico & Operativo Servizio Taxi» →
«Riepilogo economico e operativo del servizio taxi». Anche «Ora Inizio» →
«Ora di inizio» e «Incasso / Ora» → «Incasso all'ora».

## Quattro cose che mancavano (versione 123)

### Riassegnare una spesa a una voce di budget

Una spesa si aggancia al budget **dal nome**: «Tasse e Contributi - INPS» trova la voce «Tasse e
Contributi». Quando i due nomi non combaciano — una vecchia riga «Costi fissi - Assicurazione
infortuni», una categoria scritta a modo suo — la spesa resta fuori, e per sistemarla bisognava
riscrivere la categoria a mano indovinando la forma giusta.

Adesso, aprendo la riga «fuori budget» del conguaglio, ogni movimento ha un menu **«Assegna a»**:
scegli la voce e il nome lo riscrive l'app, tenendo il dettaglio. «Costi fissi - Assicurazione
infortuni» assegnata a «Tasse e Contributi» diventa «Tasse e Contributi - Assicurazione
infortuni». Se il dettaglio e' gia' il nome della voce non lo si ripete. **Importo, data e metodo
non si toccano**: cambia solo l'etichetta con cui la spesa si fa trovare.

### La scadenza del budget e' una scadenza vera

Una voce a scadenza con la sua data — l'assicurazione il 10 ottobre, il bollo il 30 aprile — e'
una scadenza a tutti gli effetti. Scriverla una seconda volta fra le scadenze vorrebbe dire
tenere due elenchi allineati a mano, e prima o poi uno dei due resta indietro.

Adesso **compare da sola** nel calendario delle scadenze, con il marchio «dal budget», e
**si spunta da sola**: quando registri il pagamento, l'app lo vede e la da' per fatta (tolleranza
45 giorni dalla data prevista, perche' una polizza la si paga qualche giorno prima o dopo). Non
si puo' spostare ne' eliminare da li': si cambia la voce, e c'e' il tasto che ci porta.

Solo le voci **annuali a scadenza**: una rata mensile riempirebbe il calendario di dodici righe
l'anno, e una voce a consumo non ha una data di scadenza.

### Il confronto con l'anno scorso

In **Andamento**, sotto il grafico del mese e dell'anno: incassato, corse, ore, euro all'ora e
speso, con la variazione in percentuale e la freccia.

Il confronto guarda lo **stesso tratto**, che e' la sola cosa che lo rende onesto: il 3 ottobre
non si paragona un anno intero con dieci mesi. Dal 1° gennaio a oggi contro dal 1° gennaio alla
stessa data dell'anno prima; per un mese in corso, dal primo del mese a oggi contro gli stessi
giorni. Un anno gia' chiuso si confronta per intero, e l'etichetta dice sempre quale tratto sta
guardando. Senza dati dell'anno prima il riquadro non compare.

Il 29 febbraio si arretra al 28, che in un anno normale e' l'ultimo giorno di quel febbraio.

### La schermata «Oggi» spezzata

`renderSezioneGiornate` era di **587 righe**: per cambiare la riga di una spesa bisognava
scorrere il modulo della corsa, i filtri e il registro. Sei pezzi sono usciti come funzioni
proprie — `schedaGiornata`, `rigaCorsaGiornata`, `rigaSpesaGiornata`, `moduloCorsa`,
`corsaLampoHTML`, `spesaLampoHTML` — e quello che gli serve arriva come **argomento invece che
per cattura**, cosi' si legge dalla firma. La funzione scende a **325 righe**.

Verificato come nella 114: l'HTML esatto di tutte e quattordici le viste, prima e dopo, identico
a meno dei rientri.

## Le prove entrano nel repository, e un giro a cercare contraddizioni

Le prove automatiche stavano in una cartella di lavoro fuori dal repository, e un riavvio della
macchina le ha cancellate tutte una volta. Adesso stanno in **`prove/`**, con il codice che
controllano: `sh prove/tutte.sh`. Sono 26 e fanno **120 controlli**.

Portabili: cercano `index.html` partendo da dove stanno, e il motore del browser dove e'
installato (o dove dice `PLAYWRIGHT=...`).

### Il giro di controllo

Oltre alle identita' dei conti gia' viste nella 121, questa tornata ha aggiunto quattro prove
nuove, pensate per trovare quello che le identita' non vedono:

- **`testUso.mjs`** — l'app usata **dai suoi pulsanti**: registra un turno dal modulo del
  calendario, tre corse e una spesa dai moduli veri, poi modifica un importo e cancella una
  riga, controllando che i totali seguano e che il disco segua. I conti possono tornare tutti e
  l'app rompersi appena la tocchi.
- **`testLimiti.mjs`** — nove situazioni scomode (archivio vuoto, un turno senza corse, corse
  senza turno, tutto a zero, 29 febbraio, capodanno a cavallo, voce di budget a zero, importi
  enormi, caratteri speciali), passando tutte le schermate e cercando a video `NaN`, `Infinity`,
  `undefined`: niente.
- **`coerenza2.mjs`** — 37 identita' nuove: `getReportStats` rifa' da capo l'aggregazione che
  fa gia' `aggregaCalcola`, due strade per lo stesso numero e **vanno confrontate**. Piu' il
  report mese per mese che deve ricomporre l'anno, e le vetture (costo/km = perdita/km +
  spese/km).
- **`testGiorni.mjs`** — il giro dei giorni su cui poggia tutto il budget. Se saltasse o
  ripetesse un giorno ai cambi dell'ora legale, i totali dell'anno sarebbero sbagliati e
  **nessuno se ne accorgerebbe**, perche' le altre prove userebbero tutte lo stesso giro.
  Provato su cinque anni con fuso `Europe/Rome`: 365 e 366 giorni esatti, tutti diversi, e le
  due domeniche del cambio ora passano lisce. Una voce da 3.650 € l'anno matura 3.650,00 €
  tanto nel 2026 quanto nel 2028 bisestile.
- **`testIntegrita.mjs`** — un backup esportato e reimportato restituisce tutto identico:
  movimenti, turni, scadenze, vetture, voci di budget, scheda, e i campi di una riga (nota,
  fattura, metodo, categoria). E le scadenze rispettano la cadenza.

**Esito: nessun difetto nuovo.** Dopo le correzioni della 121 e della 122 l'app regge a tutto.

### E le prestazioni non hanno bisogno di niente

Misurato su 8.640 movimenti e dieci voci di budget: la schermata piu' lenta e' «Spese e tasse»
con **32 ms**, il conto piu' caro e' `budgetRealeAnno` con **10 ms**, e registrare una corsa
costa 18 ms. L'indice dei pagamenti della 116 ha fatto il suo lavoro: non c'e' niente da
ottimizzare.

Struttura: 439 funzioni, **nessuna dichiarata e mai usata**, **nessun blocco di dieci righe
ripetuto identico**.

## Il budget e' il pavimento, non il soffitto (versione 122)

*«Non capisco perche' c'e' tanto divario fra la spesa giornaliera a budget e quella reale. Io
vorrei che fosse piu' o meno la stessa cifra; poi se supero, dal giorno in cui si supera aumenta
anche la spesa fissa giornaliera. Se invece il budget e' superiore, a fine anno ci sara' il
conguaglio.»*

Aveva ragione, ed era un difetto della 116. Il pagamento vero comandava **sempre** — anche
quando era piu' basso della previsione. Rifatto il conto con i suoi numeri:

```
  voce                    tipo        budget/giorno   reale/giorno   differenza
  Manutenzione           consumo         5,48          6,12          +0,64
  Spese banca            scadenza        1,37          1,02          -0,35
  Radio taxi             scadenza        8,63          7,19          -1,44
  Ristoro                consumo         1,69          2,24          +0,55
  Tasse e Contributi     scadenza       13,15          6,91          -6,24
                                      ------------------------------------
  TOTALE                                30,32         23,49          -6,83
```

Quasi tutto il divario veniva da una voce sola: 4.800 € l'anno di tasse e contributi, di cui a
ottobre ne risultavano pagati 2.523 — e la giornata scendeva a 6,91 invece di 13,15. Ma quei
soldi vanno tirati fuori lo stesso: di qui a dicembre arrivano. Le voci «a consumo» si
comportavano gia' bene (salgono quando superi, mai sotto); erano quelle «a scadenza» a tirare
giu' il numero.

Peggio ancora con le rate: pagata la prima di due semestrali, la giornata **dimezzava** fino
all'arrivo della seconda.

### La regola, adesso una sola per tutte le voci

> La giornata pesa **almeno** quanto hai previsto. Il conto vero comanda solo quando **supera**
> la previsione. Se a fine anno il budget risulta piu' alto del dovuto, a dirlo c'e' il
> conguaglio.

```
  budget 4.800, pagati 2.523  →  resta a 13,15 al giorno (il budget)
  budget 4.800, pagati 6.000  →  sale a 16,44 al giorno (la spesa vera)
  budget 1.387, prima rata di 750  →  resta a 3,80 (non dimezza piu')
  budget 1.387, pagata 1.500       →  sale a 4,11 (come nella 116)
```

Il conguaglio non cambia: continua a confrontare la **previsione scritta** con il **speso
davvero**, ed e' li' che si vede se il budget era largo o stretto. Erano cinquantanove controlli
automatici, adesso sono sessantadue.

## Controllo di coerenza, e la media che contava i giorni che non c'erano (versione 121)

Un giro completo a cercare contraddizioni: lo stesso numero, detto da parti diverse dell'app,
deve essere lo stesso. Non si controlla che i conti siano giusti in assoluto — si controlla che
**non si contraddicano**.

### 43 controlli sui conti, 17 su quello che compare a video

Sessanta identita' che devono valere sempre, su un archivio di due anni e 1.872 corse:

- gli incassi dell'anno contati in **quattro modi** (`aggrega`, il grafico annuale, i dodici
  grafici mensili, i dodici `aggrega` mensili) e contro la somma grezza del registro;
- le ripartizioni che devono ricomporre il totale: i cinque metodi di incasso, le categorie di
  spesa, tracciato + contanti, deducibili + non deducibili;
- `getStats` contro il registro, e `utileFiscaleAnno` contro `getStats` — due strade diverse
  per lo stesso numero;
- tasse = INPS + IRPEF + addizionali; imponibile = utile − contributi; netto = cassa − tasse;
- budget dell'anno = somma delle voci = somma dei dodici mesi; budget **reale** = somma dei 365
  giorni;
- il conguaglio: totali = somma delle righe, speso = somma dei movimenti elencati, il conteggio
  dichiarato = i movimenti che si vedono aprendo la riga;
- la giornata: vere = fuori budget + pagate a budget; spalmate = fuori budget + quota.

E poi i numeri **letti a video**, perche' i conti possono tornare e una schermata mostrare lo
stesso la variabile sbagliata: gli stessi importi devono comparire in Andamento, in Spese e
tasse, nel Commercialista, in Rendimento, e lo stesso mese deve coincidere fra due schermate
diverse.

**Esito: nessuna contraddizione.** Tre segnalazioni erano aspettative sbagliate della prova, non
dell'app: «Spese e tasse» non stampa il totale degli incassi (lo divide in tracciati e contanti,
che e' la divisione che conta per il fisco) ne' l'utile di cassa (mostra il netto), e il registro
spese parte filtrato sul giorno. Le somme tornano tutte: 40.236 + 10.164 = 50.400.

### Ma una incoerenza vera c'era

Nel riquadro «quanto costa questa giornata» si leggeva: *«251,80 €: 3,80 € di budget più 248,00 €
di media delle spese fuori budget»*. Duecentoquarantotto euro al giorno di media non torna con
7.339 € di spese in un anno.

`mediaAltreSpese` **sommava tutto il mese ma divideva per i giorni gia' passati**. Il 2 del mese,
con otto rate gia' scritte per i giorni successivi, la media diceva **310 € al giorno invece di
62**: cinque volte tanto.

Non e' un caso di laboratorio: le spese con data futura le crea l'app stessa, quando si fa una
serie ricorrente in anticipo. E il conguaglio quelle le esclude di proposito — *«si conta quando
arriva»* — quindi le due parti dell'app seguivano due regole diverse sullo stesso dato.

Adesso somma e divisore guardano la stessa finestra, con la regola del conguaglio. Stessa cura a
`giorniLavoratiDelMese`: un turno segnato in calendario per la settimana prossima non e' un
giorno lavorato, e contandolo abbassava la quota per giornata di un lavoro non ancora fatto.

Ho cercato lo stesso difetto in tutte le altre medie dell'app: non c'e'. `mediaCorsa`,
`mediaOra`, `mediaGiorno`, `mediaMese` e l'euro-ora prendono numeratore e divisore dallo stesso
insieme di movimenti.

I tre controlli nuovi girano a ogni rilascio.

## Da dove viene una spesa fuori budget (versione 120)

Aprendo la riga «fuori budget» della 119 si vede *quali* sono le spese. Manca pero' la cosa che
decide che farne, e che e' una distinzione grossa:

| | |
| --- | --- |
| **generata dall'app** | non e' un pagamento. L'hanno scritta le versioni vecchie, che mettevano i costi fissi nel registro un mese alla volta. Se la stessa spesa e' registrata anche a mano, questa la **conta due volte** e va tolta. |
| **registrata da te** | e' un pagamento vero. **Non va cancellata**: sparirebbe dalle spese dell'anno e dalla stima delle tasse. |

Adesso ogni movimento della riga fuori budget porta il suo marchio, e la spiegazione dice cosa
fare in un caso e nell'altro. Le generate dall'app si tolgono in blocco da **«Backup e
impostazioni → Costi fissi scritti come movimenti»**, che gia' c'era; quelle vere, se sono gia'
coperte da una voce di budget che si chiama in un altro modo, si sistemano correggendo la
categoria della spesa perche' combaci con la voce.

La differenza fra le due la fa l'identificativo: quelle scritte dall'app cominciano per
`fissi-`. Non e' una stima, e' un fatto.

## Le righe del conguaglio si aprono (versione 119)

La riga **«Altre spese fisse registrate — fuori budget»** diceva *«2 movimenti, l'ultimo il
16/05»* e si fermava li'. Sapere che ci sono due spese senza poter sapere **quali** e' una
domanda lasciata a meta' — e per le spese fuori budget e' proprio quella la domanda che conta.

Adesso ogni riga del conguaglio con dei movimenti si apre: la tocchi e vedi data, descrizione,
metodo e importo di ognuno, dal piu' recente. Una alla volta, per non allungare la tabella.

Per la riga fuori budget c'e' anche la spiegazione: quelle spese sono scritte come costi fissi
ma non corrispondono a nessuna voce del budget — o la voce e' stata tolta, o le scrivevano le
versioni vecchie dell'app. Contano nelle spese dell'anno e nelle tasse, ma non hanno un budget
con cui confrontarsi.

Due dettagli di impaginazione che cambiano tutto su un telefono: la tabella scorre in
orizzontale, il dettaglio no — resta agganciato al bordo sinistro e largo quanto lo schermo,
se no per leggerlo bisognerebbe trascinare la tabella. E ogni movimento sta su **due righe**:
con data, metodo e importo sulla stessa riga la descrizione si riduceva a «Cost...», ed e'
proprio la descrizione quello che si sta cercando.

### Nove classi che non facevano niente

Il foglio di stile incorporato si rigenera leggendo le classi usate nel file. Usarne una che al
momento della generazione non c'era non da' nessun errore: **quella classe semplicemente non fa
niente, in silenzio.**

Controllando, ne ho trovate nove in questa condizione — e tre erano sulla striscia in cima
introdotta dalla 112 (`top-0`, `right-0`, `z-[60]`): la striscia c'era, ma non stava dove
doveva. Sono scritte a mano nel blocco di stile, come gia' `.barra-fondo`.

Il controllo e' ora **dentro il giro delle prove** e blocca tutto se trova una classe usata e
non definita. Mi era sfuggito perche' il mio controllo precedente guardava una riga fissa del
file — la 27 — e il blocco della CSP della 113 aveva spostato il foglio di stile alla 78.
Adesso la riga del foglio si cerca, non si indovina.

## Le tasse e i contributi entrano nel budget (versione 118)

Tre cose, nate da una segnalazione: *«ci sono gia' spese tasse e contributi, ma non li vedo nel
budget. Sono spese fisse.»* Aveva ragione, ed era un difetto introdotto dalla 117.

### 1. Il legame fra una spesa e la sua voce guarda anche il dettaglio

Le spese si scrivono **«Famiglia - Dettaglio»**: `Tasse e Contributi - INPS`,
`Tasse e Contributi - INAIL 2025`. Per legarle al budget l'app guardava il pezzo *prima* del
trattino («Tasse e Contributi») e, in seconda battuta, la categoria base — che per quel nome e'
«Altro». Quindi **chi tiene una voce di budget per ogni tributo**, chiamandola «INPS», non
agganciava niente: quelle spese restavano fuori dal budget e dal conguaglio pur essendo costi
fissi in piena regola.

E la voce che la 117 proponeva si chiamava «Contributi INPS (rate fisse)»: **non si sarebbe
agganciata a nessuno dei movimenti reali.** Difetto mio, e non di poco conto.

Adesso si prova anche il dettaglio dopo il trattino. L'ordine conta: prima la famiglia, poi il
dettaglio, poi la categoria base — se esistono tutte e due le voci comanda la piu' generale.

| La tua voce di budget si chiama | Aggancia |
| --- | --- |
| `Tasse e Contributi` | tutte: INPS, INAIL, Camera di Commercio |
| `INPS` | solo le due INPS |
| tutte e due | la famiglia prende tutto, il dettaglio niente |

### 2. L'app guarda le tue spese e propone

La proposta della 117 parlava solo di INPS, con una cifra presa dalle impostazioni fiscali.
Adesso guarda i **movimenti veri degli ultimi due anni**, raggruppa per il nome con cui il
budget li cercherebbe, e propone quelli che tornano negli anni senza avere una voce che li
raccolga — con l'importo che e' **la media di quello che hai speso davvero**.

Due anni e non uno, perche' una voce annuale dentro una finestra di dodici mesi puo' comparire
una volta sola e sembrare un caso isolato. E si propone solo cio' che torna (due anni diversi,
o almeno tre movimenti) e che pesa (da 100 € in su): una spesa una tantum da venti euro non e'
un costo fisso, e proporla sarebbe rumore.

Resta la regola della 117: **si propone, non si aggiunge di nascosto**, e ogni «No» si ricorda
voce per voce. L'INPS continua ad avere il suo posto, con la cifra ufficiale invece che con una
media, ma solo se non e' gia' uscita fra le spese vere.

### 3. Una voce puo' avere la sua scadenza

Campo nuovo **«Quando scade»** sulle voci a scadenza: il giorno e il mese in cui la paghi
(l'anno non conta, si ripete). Serve a due cose:

- la spesa matura **dal rinnovo al rinnovo** invece che dal 1° gennaio — per una polizza di
  ottobre, l'anno solare non vuol dire niente. Vale anche prima che il primo pagamento sia
  registrato: finora li' si ripiegava sull'anno solare;
- la riga della voce avvisa: **«Scade fra 8 giorni, il 10/10/2026»**, in arancione, e in rosso
  se la data e' passata senza che tu abbia registrato il pagamento. L'avviso sparisce da solo
  quando il periodo in corso risulta pagato — dirlo di una cosa gia' pagata sarebbe rumore.

### E le diciture

«Una bolletta ogni tanto» e «Un po' alla volta» erano chiare ma non professionali. Adesso:

| | |
| --- | --- |
| **A scadenza — importo stabilito** | assicurazione, bollo, INPS, finanziamento |
| **A consumo — spesa variabile** | carburante, lavaggio, ristoro |

Il vecchio valore `accumulo` resta riconosciuto, perche' puo' essere gia' salvato da chi ha
usato la 116 o la 117.

## Le rate fisse INPS nel budget, se le vuoi (versione 117)

Le **quattro rate del minimale** (4 × 1.130,34 = 4.521,36 € l'anno) si pagano **anche a utile
zero**. Non dipendono da quanto guadagni, quindi sono un costo del lavorare esattamente come
la licenza o il radio taxi — e fino alla 116 non stavano da nessuna parte: né nel budget, né
nell'accantonamento. Il pareggio giornaliero era sottostimato di **12,39 €**.

**Non fanno doppione con l'accantonamento sul margine**, e non è un'impressione: l'aliquota che
la scheda della giornata applica al margine è *marginale* — dice quanto costa l'euro guadagnato
in più. Raddoppiando la rata fissa nel calcolo, le tasse totali salgono ma quell'aliquota resta
**43,0%**, identica al decimale. Il 24% sull'eccedenza oltre il minimale, quello sì, segue il
guadagno ed è già lì dentro: nel budget non ci va.

### Si propone, non si aggiunge di nascosto

L'elenco del budget è dell'utente, e una voce da 4.521 € comparsa da sola sposterebbe il
pareggio di dodici euro al giorno senza che si capisca perché. Quindi nella scheda **Budget dei
costi fissi** compare un riquadro che spiega il conto e lascia decidere: **«Aggiungila al
budget»** o **«No, lascia così»**. La scheda si apre da sola quando il riquadro c'è, altrimenti
resterebbe nascosto in un pieghevole chiuso.

Il riquadro **non compare** a chi ha già una voce sua che parla di contributi (si guarda largo:
*INPS*, *contributi*, *previdenza*), e dopo un «no» non torna più.

L'importo non è scritto a mano nel codice: si legge da **rata × numero di rate** delle
impostazioni fiscali, così se cambi la rata il conto proposto cambia con te. Una volta
aggiunta è una voce come le altre — la modifichi, la togli, e quando registri le rate vere è
il pagamento a comandare, come tutte le voci dalla 116 in poi.

## La previsione vale finché non arriva il conto (versione 116)

Fin qui una voce di budget era una previsione e basta: scrivevi 1.387 € di assicurazione e la
giornata maturava 3,80 € per sempre, anche dopo che la polizza l'avevi rinnovata a 1.500. Per
far tornare i conti bisognava andare a correggere la voce a mano — e intanto il conguaglio,
che serve proprio a dirti di quanto hai sforato, perdeva il suo termine di paragone.

**Adesso la previsione vale finché non arriva il conto. Da quel momento comanda il conto.**

Rinnovi il 10 ottobre 2026 a 1.500 €: da quel giorno, e fino al 9 ottobre 2027, la giornata
pesa 4,11 € invece di 3,80. I giorni prima restano a 3,80, perché allora era quello il costo.
Il 2027 si apre già a 4,11, perché la polizza lo copre. Non devi correggere niente.

### Due quote, e non vanno confuse

| | chi la usa | da dove viene |
| --- | --- | --- |
| `quotaVocePrevista` | la scheda del Budget, il Conguaglio | solo quello che hai scritto tu |
| `quotaVoceReale` | la giornata: «quanto mi costa oggi» | il conto vero, quando c'è |

È questa separazione che tiene in piedi il conguaglio: se la quota reale comandasse anche lì,
la differenza fra previsto e speso verrebbe zero per costruzione e il riquadro non direbbe più
niente. Così invece continua a dire, giustamente, **−113,00 € · speso più del budget**.

### Le tre regole

**1. Alla scadenza, se non hai ancora rinnovato, resta l'ultimo importo pagato.** Non si torna
alla previsione vecchia: l'assicurazione non ricomincia a costare quello che costava due anni
fa solo perché la polizza è scaduta.

**2. Le rate della stessa annata si sommano.** Due semestrali da 750 € fanno un'annata da
1.500, e il giorno in cui arriva la seconda rata **tutta l'annata si ricalcola** — compresi i
mesi già passati, che erano stati contati a metà.

**3. Le voci che si accumulano hanno una regola loro.** Ogni voce adesso dichiara *come la
paghi*: «una bolletta ogni tanto» (assicurazione, bollo, finanziamento) oppure «un po' alla
volta» (carburante). Per le seconde non c'è un conto che fa fede: finché stai dentro la
previsione vale la previsione, perché quei soldi li spenderai lo stesso; **dal giorno in cui
la superi** comanda quello che hai speso davvero, diviso i giorni che hai percorso.

Nell'elenco delle voci, ognuna dice che cosa la sta comandando oggi: *«Oggi pesa 4,11 € al
giorno · 1.500,00 € pagati il 10/06/2026, coprono fino al 09/06/2027»*. Dove previsione e
realtà coincidono la riga non compare, per non fare rumore.

E nella testata del budget ci sono tutti e due i numeri — la previsione e «coi conti veri» —
così la differenza con la scheda di «Oggi» non sembra più un errore.

### L'indice dei pagamenti

Smistare i movimenti voce per voce è il conto più caro dell'app. Fatto nel modo ingenuo —
una lettura per ogni voce e per ognuno dei 365 giorni dell'anno — sono **3.650 letture di
tutto l'archivio**:

```
  budgetRealeAnno('2026') su 10.122 movimenti e 10 voci:  3.534 ms
  con l'indice:                                               25 ms
```

Centoquaranta volte più veloce, stesso risultato al centesimo. L'indice si fa in **una
passata sola** per tutte le voci e si rifà solo quando i movimenti cambiano davvero. Non si
appoggia alla memoria del disegno (quella della 113), perché questi conti servono anche fuori
da un disegno e lì quella memoria è spenta — ed era proprio lì che costava i 3,5 secondi.

La chiave della memoria tiene due cose, non una: un contatore che `scriviLocale` fa salire a
ogni scrittura, e il numero dei movimenti. Il primo copre l'uso normale, il secondo copre chi
li cambiasse scavalcando `scriviLocale`. Un indice vecchio darebbe numeri sbagliati senza dire
niente, ed è il tipo di errore peggiore. C'è una prova che registra e cancella spese
**passando dalla strada normale dell'app** e controlla che la quota segua.

## Lo spazio, e come liberarlo (versione 115)

I dati stanno nella memoria che il browser riserva all'app, e quella memoria ha un tetto: fra
i 5 e i 10 MB a seconda del browser. Tre anni di lavoro pesano circa 1,1 MB, quindi il muro
arriverebbe verso il decimo o dodicesimo anno — e quel muro e' il problema piu' serio di
quest'app, perche' e' silenzioso (per questo c'e' la striscia rossa della 111).

In **«Gestione → Backup e impostazioni»** c'e' adesso **Spazio su questo dispositivo**:

- quanto si sta usando, con la barra che diventa arancione al 60% e rossa all'85%;
- cosa c'e' dentro, **anno per anno**: movimenti, turni, quanti KB;
- e per ogni anno vecchio, il tasto **Archivia**.

Il tetto mostrato e' il piu' basso fra quelli in giro (5.120 KB), non il piu' alto: meglio
allarmarsi un anno prima che un giorno dopo.

### Cosa fa «Archivia», detto per intero

1. Scarica subito `TaxiManager_Archivio_<anno>.json` con i movimenti e i turni di quell'anno.
2. Aspetta, e poi **ti chiede se il file c'e' davvero**. Se rispondi di no, non cancella niente.
3. Solo allora toglie quell'anno da questo dispositivo **e dalla tua cartella sul Cloud**.

Il terzo punto non e' una scelta: la cartella sul Cloud e' la verita' e il telefono ne e' una
copia, quindi cancellare solo qui non servirebbe a niente — il primo pacchetto di
sincronizzazione riporterebbe tutto indietro. Vuol dire che l'anno sparisce da **tutti** i
dispositivi, e questo va detto in questi termini, non con un «liberi spazio».

Si rimette quando vuoi con lo stesso «Importa backup» di sempre: il file ha la stessa forma di
un backup intero. Provato: si archivia, l'anno sparisce da memoria e disco, gli altri restano
intatti, e reimportando il file si torna esattamente al punto di prima.

**L'anno in corso e quello precedente non si archiviano**, e il tasto li' non compare: servono
per le tasse, per il conguaglio e per i confronti, e sono quelli che si guardano davvero.

## Una funzione per scheda, invece di una da millequattrocento righe (versione 114)

`disegnaContenuto` era una sola funzione di **1.414 righe**: la catena di «se la scheda e'
questa, allora tutto questo HTML», dieci rami uno dietro l'altro. Per cambiare una riga della
scheda Scadenze bisognava scorrere la scheda Uscite, quella delle Spese e quella del
Commercialista.

Adesso ogni scheda ha la sua funzione, con il nome dell'etichetta che si legge nell'app:

| Scheda, come la vedi | Funzione |
| --- | --- |
| Oggi | `renderSchedaOggi` |
| Andamento | `renderSchedaAndamento` |
| Gestione | `renderAltro` (c'era gia') |
| Uscite | `renderSchedaUscite` |
| Spese e tasse | `renderSchedaSpeseETasse` |
| Scadenze | `renderSchedaScadenze` |
| Le mie auto | `renderSchedaAuto` |
| Rendimento | `renderSchedaRendimento` |
| Commercialista | `renderSchedaCommercialista` |
| Backup e impostazioni | `renderSchedaBackup` |

E la catena di `if`/`else` e' diventata una tabella (`DISEGNO_SCHEDE`), quindi il guscio e'
passato da 1.414 righe a **41**: legge dove si stava guardando, sceglie la funzione, disegna.

### Come so che non ho rotto niente

Un rimaneggiamento di questa taglia non si prova a occhio. Prima di toccare niente ho salvato
l'**HTML esatto** di tutte e quattordici le viste (le dieci schede, i tre periodi di Andamento,
il calendario, piu' le due barre di navigazione) con dati fissi: 280 KB. Dopo, l'ho rifatto e
confrontato.

```
  uguali a meno degli spazi: True
  peso prima/dopo: 285.780 → 281.368 byte (4.412 byte di rientri in meno)
```

L'unica differenza sono i rientri dentro i testi HTML, perche' il codice e' sceso di un
livello di annidamento. Negli elementi dove lo spazio conterebbe — `<pre>`, `white-space: pre`
— l'app non ne ha nemmeno uno (controllato), quindi a video non cambia un pixel. Anzi, la
pagina pesa 4 KB in meno.

**Quello che NON ho spezzato:** `renderSezioneGiornate` resta a 596 righe ed e' adesso la
funzione piu' lunga dell'app. Dentro ha cinque funzioni annidate che usano lo stato della
schermata (il giorno scelto, il filtro metodo, il mese): tirarle fuori vuol dire passarsi quello
stato a mano, ed e' un lavoro diverso, con un rischio diverso. Si fa a parte, se serve.

## Backup controllato, indirizzi chiusi, un disegno invece di sei (versione 113)

### Un file di backup non puo' piu' far eseguire niente

L'identificativo di una riga finisce dentro un `onclick="deleteRecord('...')"`. Quelli
dell'app sono cifre e il trattino delle serie, ma **un file di backup e' un file come un
altro**: se dentro ci fosse un id con un apice, quell'apice chiuderebbe la stringa e quello
che segue verrebbe eseguito. Due difese, non una:

1. **All'importazione** si accetta solo quello che un id nostro puo' davvero contenere
   (`/^[A-Za-z0-9_-]{1,64}$/`) e il resto si scarta, come si faceva gia' con la data.
2. **Al disegno**, tutti e 24 i punti dove un id entra in un `onclick` passano da `escJs()`.

Provato con un backup confezionato ad arte: le righe malformate vengono scartate, niente
viene eseguito, e l'apice nell'HTML esce protetto invece che nudo.

### L'app puo' parlare solo con Google e Firebase

Una **Content-Security-Policy** chiude gli indirizzi: se un giorno finisse qui del codice che
non ci deve stare, non avrebbe nessun posto dove mandare i dati. Provato con due server
locali: con la protezione attiva, un'origine estranea ma raggiungibile viene **rifiutata**;
disattivandola, la stessa richiesta passa — quindi e' la protezione che lavora, non la rete.

Da sola non basta, e va detto: `'unsafe-inline'` deve restare, perche' i pulsanti dell'app
usano `onclick="..."` e i copioni stanno dentro `index.html`. La difesa vera contro un backup
confezionato male e' il controllo sull'identificativo; questa e' la seconda, e serve soprattutto
**nel verso dell'uscita**.

**La mette un copione invece di essere scritta fissa nel file, e c'e' un interruttore.**
L'elenco degli indirizzi di Google e Firebase cambia nel tempo, e un indirizzo dimenticato
non da' un errore chiaro: smette di funzionare l'accesso con Google, e con quello la
sincronizzazione. Scritta fissa non ci sarebbe rimedio dal telefono. Cosi' invece in
**«Cloud & Sync» c'e' «Protezione sugli indirizzi»** con il tasto per disattivarla
(`taxi_csp = 'no'`): l'app torna come prima della 113 e i dati non si toccano. Se il Cloud non
si raggiunge, dopo otto secondi un avviso lo dice e indica dove guardare.

`frame-ancestors` non c'e': il browser la ignora quando arriva da un `<meta>`, e va messa come
intestazione HTTP da chi ospita l'app.

### Sei pacchetti dal Cloud, un disegno

All'accesso arrivano sei pacchetti, uno per archivio (movimenti, turni, scadenze, veicoli,
voci di budget, scheda), e ognuno chiedeva il **suo** disegno completo: sei volte la stessa
schermata, l'ultima buona e le altre cinque buttate. Adesso le richieste si accodano
(`renderDifferito`) e si disegna una volta sola, al primo fotogramma utile. Chi chiama
`renderContent()` a mano — un tasto, un salvataggio — continua a disegnare subito: li'
l'attesa si vedrebbe.

```
  sei pacchetti accodati : 1 disegno
  come prima (uno a uno) : 6 disegni
```

**Quello che ho deciso di NON toccare:** l'eco di una scrittura dal Cloud ricostruisce l'array
da capo invece di applicare la singola modifica. Si potrebbe fare meglio con
`snapshot.docChanges()` e `hasPendingWrites`, e si guadagnerebbero una quindicina di
millisecondi. Non vale il rischio: quello e' il percorso dei dati, ed e' l'unica cosa che non
deve rompersi mai. Con l'ordinamento della 111 quel percorso costa ormai poco.

Ultime due pulizie: il titolo della pagina diceva ancora «TaxiManager Pro V28», una versione
di tre anni fa; e `appId` non va piu' a cercare una variabile `__app_id` che non esiste in
nessun posto dove quest'app girera' mai.

## L'app si apre subito, la versione nuova aspetta il tuo via (versione 112)

### Prima la copia salvata, non la rete

L'apertura era **rete-prima** con un'attesa fino a 3 secondi. In garage, in un sottopasso, in
una zona senza campo, si guardava il vuoto per tre secondi — mentre sul telefono c'era una
copia perfetta dell'app, pronta. Adesso la copia salvata si da' subito. Misurato su un server
vero, con il service worker in funzione:

```
  con la rete a 4 secondi di ritardo l'app si apre in 288 ms
  pagine HTML chieste alla rete per aprirsi: 0
  senza rete per niente: si apre in 357 ms
```

In cache l'app ci va **al momento dell'installazione di una versione**, che e' l'unico posto
che la scrive: cosi' quello che si apre e' sempre la copia coerente con quel service worker,
mai un misto fra due versioni. Il controllo della versione nuova corre in sottofondo, lo
chiede la pagina all'avvio e ogni volta che l'app torna in primo piano.

### La versione nuova non entra di prepotenza

Prima il service worker chiamava `skipWaiting()` appena finito di installare: la versione
nuova prendeva il comando da sola e la pagina si ricaricava — **anche mentre stavi battendo
una corsa**. Adesso si mette in attesa, e lo dice con una striscia nera in cima che resta
finche' non la tocchi, con il tasto **«Carica adesso»**. Un avviso che sparisce in tre secondi
non lo vedi, se in quel momento stai guardando il tassametro.

### Le strisce in cima

Sono due, e stanno in un contenitore solo: quella rossa della 111 (il telefono non riesce a
salvare) e quella nera della versione nuova. Lo spazio che prendono si **misura**
(`aggiornaSpazioStrisce`), non si scrive a mano nel CSS: con due strisce aperte insieme
un'altezza indovinata sarebbe sbagliata e il contenuto finirebbe sotto l'intestazione.

Altra cosa sistemata: la scrittura in cache in sottofondo ora passa da `evento.waitUntil`.
Senza, il browser poteva spegnere il service worker a meta' scrittura e lasciare in cache una
copia tronca.

## Una sola porta per scrivere sul disco, e le date ordinate come stringhe (versione 111)

Due interventi nati da un'analisi con le misure in mano, non a sensazione.

### Una corsa non puo' piu' sparire in silenzio

`localStorage.setItem` **lancia un'eccezione** quando lo spazio del telefono e' finito, in
navigazione privata su Safari, o se i dati dei siti sono bloccati. Nei punti di salvataggio
quell'eccezione non la prendeva nessuno. Provato simulando il disco pieno:

```
  eccezione risalita al chiamante: nessuna (inghiottita)
  la corsa è in memoria (e quindi a video): 1 movimento
  la corsa è su disco: NO — si perde alla chiusura
  errori di pagina: nessuno (nessun avviso all'utente)
```

La corsa compariva a schermo, il totale cresceva, e alla riapertura non c'era piu'. Lo
scenario peggiore possibile per quest'app: silenzioso e irreversibile.

**Adesso tutte le scritture passano da `scriviLocale()`**, una sola porta, e se il browser
rifiuta si vede una **striscia rossa in cima allo schermo che non sparisce** — non un avviso
che svanisce in tre secondi: finche' dura, ogni corsa registrata vive solo nella memoria del
browser, e questo va detto e tenuto detto. Il messaggio distingue i due casi (memoria piena /
browser che non lascia salvare) e dice se il Cloud sta comunque tenendo i dati.

Una `scriviLocale()` **esisteva gia'**, ma viveva nel blocco di riserva — quello che vale solo
quando Firebase non si carica — e il percorso vero non la usava. Adesso ce n'e' una sola,
quella buona, per tutti e sei gli archivi (movimenti, turni, scadenze, veicoli, voci di
budget, scheda).

### Le date si ordinano come stringhe, non costruendo oggetti Date

`sort((a,b) => new Date(b.data) - new Date(a.data))` costruiva **due oggetti Date per ogni
confronto**: circa duecentotrentamila oggetti buttati via per ogni corsa salvata. Ma le date
stanno scritte `2026-03-10`, e in quel formato l'ordine alfabetico **e'** l'ordine
cronologico.

| | prima | adesso |
| --- | --- | --- |
| ordinare 9.000 righe | 96,2 ms | 4,7 ms |
| **registrare una corsa** | **106 ms** | **17 ms** |

Sei volte piu' veloce sull'azione che si fa cinquanta volte al giorno (e su un telefono, dove
il processore e' due o tre volte piu' lento, la differenza si sente).

I nomi sono due, `perDataDecrescente` e `perDataCrescente`, perche' il verso conta: mentre
facevo questa sostituzione ho girato per sbaglio l'ordine in `statoScadenzeCalcola`, dove
serviva crescente, e sarebbe tornato il bug della «prossima scadenza» sbagliata della 94. Da
quell'errore e' nata una prova dedicata che controlla che la prossima sia la piu' vicina.

## Coperto il totale, e solo quello (versione 110)

Nella 108 avevo coperto **tutti** gli importi della scheda scura — Spese, Ti resta, A corsa,
All'ora — e non era quello che serviva. La ragione c'era: *«ti resta»* rifà il totale per
differenza e *«a corsa»* moltiplicando per le corse, quindi coprire solo il numero grande non
lo rende illeggibile a chi sa fare due conti. Ma così la scheda diventava una fila di
asterischi e **non diceva più niente a chi la guarda**, che è il padrone dei numeri.

Il tasto con l'occhio serve a non far leggere il totale a chi passa accanto al telefono nel
supporto, non a cifrare la contabilità. Quindi:

| | Con l'occhio chiuso |
| --- | --- |
| Il totale incassato (il numero grande) | coperto, cinque asterischi |
| Spese, Ti resta, A corsa, All'ora | **in chiaro** |
| Data, corse, turni, ore, chilometri | in chiaro |

Vale nei due posti dove c'è la scheda scura: **Oggi** e la testata dei periodi in
**Andamento**. La scelta si ricorda come prima (`taxi_incasso_visibile`).

## Le spese a budget, spalmate su tutto l'anno (versione 109)

L'assicurazione si paga una volta l'anno, ma pesa tutti i giorni. Messa tutta sul giorno in
cui esce dal conto, **quella giornata sembrava chiusa in perdita** e le altre
trecentosessantaquattro sembravano più ricche di quello che sono.

**Adesso una giornata porta due cose:** le spese vere che il budget *non* copre — il pieno, il
lavaggio, il parcheggio, quelle del giorno sono del giorno — più la **quota di quel giorno**
dei costi a budget. Una voce annuale si divide per i giorni dell'anno, una mensile per i
giorni del mese, una giornaliera vale com'è: è lo stesso conto che già faceva il riquadro
*«Quanto costa questa giornata»*, portato dentro il numero delle Spese.

Un esempio con l'assicurazione a 1.825 € l'anno: il giorno in cui parte il bonifico la
testata dice **−5,00 €**, non −1.825,00 €. E i 5,00 € li dice anche in tutti gli altri 364
giorni.

**La rata vera non si perde.** Resta dov'è, nel registro, nel giorno in cui l'hai pagata: è la
traccia del pagamento, serve al commercialista e serve al conguaglio fra preventivo e
consuntivo. Quello che cambia è solo *a quale giornata la si fa pesare*.

Dove si vede:

| Dove | Cosa mostra |
| --- | --- |
| **Oggi**, scheda scura con un giorno selezionato | spese spalmate, con il dettaglio nel suggerimento: *spese del giorno + quota a budget* |
| **Andamento → Giorno**, testata | lo stesso numero: la stessa data non può dire due cifre diverse in due schermate |
| **Oggi** e **Andamento → Giorno**, sotto l'incasso | quando in quella data hai pagato voci a budget, una riga lo dice: *«… pagati oggi sono già a budget»* |
| Riga della spesa nel registro | il marchio **a budget** accanto a *fatt.* |
| Riga della giornata nell'elenco | *spese −1.825,00 · 1.825,00 a budget* — il totale resta quello vero, il registro dice quando hai pagato |

**Mese e anno non cambiano.** Lì le spese restano quelle vere: su una finestra lunga il
confronto con il budget si fa nel conguaglio, e spalmare non servirebbe a niente. Non cambiano
nemmeno le deducibili, l'utile, le tasse e l'IVA: quelli contano i movimenti veri, con la
regola del tracciato (versioni 96-99).

## L'incasso coperto, e l'occhio per scoprirlo (versione 108)

Il totale del giorno stava in chiaro, grande, in cima allo schermo: con il telefono nel
supporto lo legge anche chi sta dietro. **Adesso nasce coperto** — cinque asterischi della
stessa misura, così la scheda non cambia forma — e si scopre con il **tasto a forma di occhio**
accanto alla cifra (bersaglio 44×44).

**Coperto vuol dire coperto davvero.** Nascondere solo il numero grande non serviva a niente:
*«ti resta»* lo dice per differenza e *«a corsa»* moltiplicando per le corse. Quindi, quando è
coperto, si coprono tutti gli importi della scheda — il totale, la media a corsa, Spese, Ti
resta, All'ora. Resta in chiaro quello che non parla di soldi: la data, il numero di corse, i
turni, le ore, i chilometri.

Vale nei due posti dove c'è la scheda scura: **Oggi** e la testata dei periodi in
**Andamento**.

**La scelta si ricorda** (`taxi_incasso_visibile`): se lo lasci scoperto resta scoperto anche
alla riapertura. Ricoprirlo a tradimento, quando ti sei abituato a vederlo, sarebbe peggio che
lasciarlo in chiaro.

## «Torna alle corse» diventa un tasto (versione 107)

Era una scritta sottolineata in fondo al pannello della spesa, sotto altre due righe di
testo: la via d'uscita, e non si trovava. Adesso è **un tasto verde pieno a tutta riga**, con
la freccia indietro — verde come le corse a cui riporta, e alto 52px come gli altri comandi
della schermata.

Il collegamento *«Nota, data diversa o spesa ricorrente»* resta una scritta, sulla sua riga:
è un'alternativa per casi rari, non la strada principale.

`testMatita` verifica anche questo: che il tasto sia verde pieno, alto almeno 44px, e che
riporti davvero al pannello delle corse.

## Un tasto per modificare, e «Aggiungi spesa» ben visibile (versione 106)

Due cose segnalate dalla guida:

**1. La riga di una corsa si apriva in modifica toccandola in qualunque punto.** Con il
telefono nel supporto e mezzo guanto è un tocco che parte da solo, e ti ritrovi il modulo
aperto senza sapere perché. Adesso **la riga non è più un pulsante**: per modificare c'è una
**matita a destra**, bersaglio 44×44, da centrare apposta.

Per farcela stare, la riga è passata **su due righe**: sopra quello che conta — la
descrizione e l'importo — sotto, in piccolo, l'ora e il metodo. In una riga sola, con la
matita in fondo, su un telefono stretto la descrizione spariva del tutto e la matita usciva
dal bordo: misurato a 320px, il pulsante finiva 122px oltre il margine. Adesso sta dentro a
320, 375 e 390px, e il testo non si accavalla.

**2. «Segna una spesa» → «Aggiungi spesa», e rosso pieno.** Era un contorno rosso su bianco,
che accanto ai quattro tasti pieni dei pagamenti sembrava un ripensamento. Adesso è pieno,
bianco su rosso, corpo più grande: la spesa si segna quanto una corsa.

`testMatita` (nuovo) verifica che toccare la riga non apra più niente, che la matita apra la
modifica sia sulla corsa sia sulla spesa, che il tasto sia davvero rosso pieno e che la
matita resti dentro la riga con un bersaglio da 44×44.

## «Conto» al posto di «Fattura» (versioni 104-105)

Fra i metodi di pagamento c'era **Fattura / Convenzione**, che era il documento e non il modo
di pagare. Al suo posto c'è **Conto**: la corsa che il cliente non salda al momento — albergo,
agenzia, ditta in convenzione. Si segna sul conto e si incassa dopo.

- **`famigliaMetodo()` riconosce «conto», «fattura» e «convenzione» e li porta tutti nella
  famiglia Conto:** i movimenti già registrati con il vecchio nome continuano a valere e
  finiscono nello stesso mucchio. Nessuna conversione, nessun dato toccato.
- «Conto» è **tracciato** (si incassa per bonifico o assegno, una prova resta), quindi entra
  nella base delle tasse come gli altri metodi tracciati.
- Compare dappertutto con il nome nuovo: tendine, pannello «Filtra per metodo», corrispettivi,
  riepiloghi per metodo, foglio per il commercialista.
- **Un tasto «Conto» nel pannello veloce della spesa**, a tutta riga: quando è il fornitore a
  segnartela sul conto. Sulle corse il tasto non c'è (v105): «Conto» resta scegliibile dal
  modulo completo, come prima era «Fattura».
- **La tendina non perde più un metodo che non è più in elenco.** Aprendo la modifica di un
  movimento vecchio a «Fattura», il menu mostrava la prima voce e al primo salvataggio il
  metodo sarebbe cambiato da solo. Adesso il valore che c'è scritto sul movimento viene
  aggiunto in coda all'elenco, marcato *«come l'avevi segnato»*.
- Nel raggruppamento delle spese per pagamento «POS / Fattura» si chiama **«Tracciato»**.

`testConto` (nuovo) verifica le famiglie dei nove metodi, il salvataggio dal tasto, che i
vecchi «Fattura» finiscano nel mucchio Conto (200 + 150 = 350 €), che la tendina non perda il
valore vecchio, e che «Conto» compaia nei conteggi e nel foglio del commercialista.

## «Su ogni 100 €»: stessa base sopra e sotto la linea (versione 103)

La casella diceva **«Su ogni 100 € incassati»** e faceva `tasse ÷ tutti gli incassi`. Ma dalla
v99 le tasse si contano sui **soli incassi tracciati**: sopra la linea i contanti non c'erano,
sotto sì. Ne usciva un numero **meno della metà del vero** — con 5.809,79 € di tasse su
56.316,90 € di incassi totali veniva 10,32 €, mentre sui 28.982,20 € tracciati il peso reale
è 20,05 €.

Adesso il rapporto sta sui tracciati da tutte e due le parti, e la casella si chiama
**«Su ogni 100 € tracciati»**: dice quanto pesa il fisco su cento euro di quelli che entrano
nella base imponibile.

`testTracciate` lo verifica confrontando il numero a video con `tasse ÷ entrateTracciate`, e
stampa anche quanto sarebbe venuto con il vecchio conto, così la differenza resta sotto gli
occhi.

## L'iPad: barra laterale più stretta, colonne che si aprono al momento giusto (versione 102)

Su iPad in verticale la barra laterale da 256px lasciava al contenuto poco più di metà
schermo, e il report — che da 768px in su si apre su due colonne — ci stava dentro a fatica:
i due riquadri «Deducibili / Non deducibili» si strozzavano e l'importo usciva dal bordo.

- **Barra laterale `w-52` sul tablet, `w-64` dal desktop** (era 256px sempre), con logo,
  spaziature e voci un filo più compatti. Il contenuto guadagna 48px.
- **Le due colonne del report si aprono da `lg` (1024px), non da `md` (768px):** su iPad
  verticale i blocchi restano larghi e leggibili, uno sotto l'altro.
- **I cinque indicatori di performance** passano a cinque colonne solo da `xl`: a 1024px
  «0,00 €/km» veniva tagliato a metà.
- **I due riquadri della deducibilità sono diventati due righe**, etichetta a sinistra e
  importo a destra: in riga ci stanno a qualunque larghezza.
- Nel dettaglio incassi per pagamento il pallino colorato non si stacca più dalla sua voce
  quando il testo va a capo, e gli importi non si stringono. «POS / Carta di Credito» è
  diventato «POS / Carta», «Fattura / Convenzione» è «Fattura».

**Il controllo automatico adesso guarda anche il tablet.** `sbordo.mjs` provava solo 320,
375 e 390px: da questa versione prova anche 768, 820, 1024 e 1280, su tutte e nove le
schermate, e dice quale testo è tagliato invece di contarli soltanto. Ignora i testi accorciati
apposta con i puntini — quelli sono una scelta, non un difetto. Entra nella suite: un'impaginazione
che si rompe sul tablet adesso si vede prima di arrivare sul telefono di chi lavora.

## Impaginazione del foglio per il commercialista (versione 101)

Le quattro caselle della sintesi provavano a stare **orizzontali sul telefono** per
risparmiare spazio: etichetta a sinistra, numero a destra. Con le righe nuove — tracciati,
deducibili, la scomposizione dell'INPS — il conto non tornava più e la casella andava a
pezzi: tre testi accavallati e il numero in mezzo.

- Le caselle sono **in colonna su ogni schermo**: etichetta, numero, dettaglio. Sul telefono
  una sotto l'altra, dal tablet in su in griglia. Il numero usa la stessa `cifra` del resto
  dell'app, con il simbolo dell'euro più piccolo.
- **Testata rifatta:** titolo e anno sulla stessa riga, sotto il menu del periodo e il tasto
  **«Stampa / PDF»** (era «Stampa / Esporta PDF» e andava a capo in mezzo).
- **I titoli di schermata sono tutti della stessa misura.** Erano rimasti a `text-3xl` in sei
  schermate — Calendario, Registro spese, Rendimento, Spese e tasse, Le mie auto, Backup e
  impostazioni — mentre le altre erano già passate a `text-2xl` con la v90.
- I due totali in fondo alle spese si chiamano «di cui deducibili» e «non deducibili»: la
  versione lunga andava a capo e sballava la colonna degli importi.

**E il punto delle migliaia adesso c'è sempre.** In italiano, per impostazione del browser,
compare solo da 10.000 in su: nella stessa colonna si leggeva «23.636,63» e sotto «4329,50»,
e sembravano scritti da due persone diverse. Adesso `useGrouping: true` su tutti e tre i
formattatori.

## L'INPS come si paga davvero (versione 100)

Segnalato dal tassista: **l'INPS artigiani non è il 24% sull'utile.** Sono due pezzi:

- una **quota fissa**, in **quattro rate da 1.130,34 €** (4.521,36 € l'anno), dovuta anche se
  l'anno va male o si chiude in perdita: copre il reddito fino al **minimale di 18.415 €**;
- il **24% solo su quello che supera il minimale**.

Prima l'app faceva il 24% su tutto l'utile. Sotto il minimale **sottostimava** — la quota
fissa si paga lo stesso, anche a zero — e sopra **sovrastimava**, perché contava la
percentuale anche sulla parte già coperta dalle rate.

| utile fiscale | prima | adesso |
| --- | --- | --- |
| 0 € | 0 € | **4.521,36 €** (le rate si pagano comunque) |
| 10.000 € | 2.400 € | **4.521,36 €** |
| 18.415 € | 4.419,60 € | **4.521,36 €** |
| 25.000 € | 6.000 € | **6.101,76 €** (4.521,36 + 24% su 6.585) |
| 40.000 € | 9.600 € | **9.701,76 €** |

I quattro valori — **rata, numero di rate, minimale, percentuale sull'eccedenza** — si
cambiano in «Backup e impostazioni» → Impostazioni Fiscali: cambiano ogni anno, e non devono
restare sepolti nel codice. Lasciando la rata a zero si torna al conto vecchio (percentuale
secca), per chi avesse un'altra cassa.

Nel prospetto della stima l'INPS adesso è su due righe: *«INPS · rate fisse 4 × 1.130,34 €»*
e *«INPS · 24% oltre 18.415,00 €»*, così si vede da dove viene il numero. L'IRPEF continua a
contarsi su quello che resta tolti i contributi.

**Cambia anche l'accantonamento suggerito:** finché l'utile sta sotto il minimale, mille euro
in più non portano INPS in più — la marginale scende, e la percentuale da mettere da parte
con lei.

## Anche gli incassi: la stima guarda solo il tracciato (versione 99)

Chiuso il giro: dalla v99 la base delle tasse è **tracciato meno tracciato**, da una parte e
dall'altra. Prima erano tutti gli incassi meno le sole spese tracciate.

- `utileFiscaleAnno()`, `utileProiettato()` e `getStats()` tengono solo i movimenti con un
  metodo che lascia una prova, in entrata e in uscita. `getStats()` torna anche
  `entrateTracciate` e `entrateContanti`.
- Il prospetto della stima ora comincia da **«Incassi tracciati 2026 — POS, app, bonifico»**,
  e sotto, in un blocco a parte intitolato **«Fuori da questo conto»**, mette gli incassi in
  contanti e le spese non deducibili: entrano ed escono dalla cassa davvero — il «ti resta»
  ne tiene conto — ma restano fuori dal conto delle tasse.
- Il foglio per il commercialista, sotto gli incassi lordi, dice *«x € tracciati · y €
  contanti»*.
- Nel confronto fra le due basi di calcolo **Satispay è passata fra i tracciati**, dov'era
  giusto stesse: era esclusa dalla colonna B, che quindi risultava più bassa del vero.

**Un avviso in giallo, sotto la stima, che non si toglie:** *questa stima guarda solo i
movimenti tracciati; per il fisco, in regime ordinario, concorrono al reddito tutti i
corrispettivi, contanti compresi, quindi il conto vero è più alto.* Quanto più alto lo dice
il confronto fra le due basi: la colonna A (tutti gli incassi) resta quella che conta per il
fisco, la colonna B è la base di questa stima, e la differenza fra le due è quello che la
stima sta lasciando fuori.

## Anche le tre schede di «Spese e tasse» (versione 98)

Rimasto indietro dalla v97: le tre schede in fondo a «Spese e tasse» — Carburante,
Manutenzione & cura, Altre spese operative — mostravano il **totale intero** con sotto il
cartellino *«Deducibile 100%»*. Anche sulla parte pagata in contanti, che deducibile non è.

Adesso ogni scheda dice il totale speso e, sotto, **quanto di quel totale va davvero in
deduzione**:

- tutto tracciato → cartellino verde **«Tutta deducibile»**;
- in parte no → cartellino blu **«Deducibili 4.320,00 €»** e sotto, in piccolo,
  *«810,00 € pagati in contanti o senza metodo: fuori»*.

`aggrega()` porta tre totali nuovi (`carburanteDed`, `manutenzioneDed`, `altroSpeseDed`, più
`usciteDed`) calcolati con la stessa `metodoTracciato()` di tutto il resto — un posto solo
dove sta la regola.

Sotto le schede una riga lo dice a chiare lettere: *«Deducibili» qui vuol dire pagate in modo
tracciato, secondo la regola che hai stabilito. Quanto poi sia deducibile ogni singola voce —
e in che percentuale — lo dice il commercialista: questa è la somma, non la dichiarazione.*

## In deduzione solo le spese tracciate (versione 97)

La regola, decisa dal tassista: **in deduzione vanno solo le spese tracciate.** Dalla v97
l'app la applica dappertutto, invece di limitarsi a dividere i due mucchi.

**Due utili, che non sono la stessa cosa:**

| | come si calcola | a cosa serve |
| --- | --- | --- |
| **Utile di cassa** | incassi − **tutte** le spese | quello che ti resta davvero in tasca |
| **Utile fiscale** | incassi − **le sole spese deducibili** | la base su cui si stimano le tasse |

Le spese in contanti restano spese vere — tolgono soldi dalla cassa — ma non abbassano
l'imponibile. Quindi:

- la **stima delle tasse** in «Spese e tasse» si calcola sull'utile fiscale, e il prospetto
  lo dice riga per riga: *Incassi · Spese deducibili (tracciate) · Utile fiscale*, e sotto,
  in grigio, *Spese non deducibili*;
- il **netto stimato** resta al netto di **tutte** le spese: `utile di cassa − tasse`;
- l'**accantonamento automatico** (la percentuale che l'app suggerisce di mettere da parte)
  si calcola sullo scaglione dell'utile fiscale, non più di quello di cassa;
- il **foglio per il commercialista** mostra sotto le spese *«x € deducibili · y € no»*, sotto
  la stima *«su x € di utile fiscale»*, e in fondo al dettaglio per categoria le due righe
  divise;
- anche il **confronto fra le due basi di calcolo** (negli approfondimenti fiscali) toglie
  solo le deducibili.

**Attenzione, e va detto chiaro: la stima delle tasse sale.** Con la regola vecchia tutte le
spese abbassavano l'imponibile; adesso i contanti non lo fanno più. Su un esempio da 30.000 €
di incassi con 6.000 € di spese tracciate e 5.000 € in contanti: utile di cassa 19.000 €,
utile fiscale 24.000 €, tasse stimate 10.320 € invece di 8.170 €. Se i conti di prima ti
sembravano più belli, erano semplicemente più ottimisti del dovuto.

**Una spesa senza metodo di pagamento scritto non è deducibile.** Non si sa come è stata
pagata, e darla per buona sarebbe inventare. Compare nell'elenco come **«Non indicato»**: se
ne trovi, aprile e scrivi come le hai pagate.

## Spese tracciate o in contanti (versione 96)

Tolto il tasto «Fattura» (v95), le spese avevano tre modi di pagamento: contanti, POS/carta,
carta carburante. Mancava il **bonifico** — e mancava soprattutto la divisione che conta
davvero: **quello che lascia una traccia e quello che non ne lascia.**

- **Bonifico** è il quarto tasto del pannello veloce. I tasti sono di nuovo quattro, due per
  riga: Contanti · POS/Carta · Carta carburante · Bonifico.
- **`metodoTracciato(metodo)`**: contanti no, tutto il resto sì. Una riga sola, usata
  ovunque, così non ci sono due idee diverse di «tracciato» in giro per l'app.
- **«Come le hai pagate»**, nuovo riquadro in fondo al registro spese: i due mucchi in cima
  — *tracciate* (con quanto di quelle ha anche la fattura) e *in contanti* — e sotto il
  dettaglio per metodo, con la barra della percentuale. Il riepilogo in alto guadagna la riga
  *«tracciate X € · contanti Y €»*.
- Lo stesso riquadro è nel **foglio per il commercialista**, sopra il dettaglio per categoria,
  e si stampa con il resto.

Sulla deducibilità l'app dice quello che sa e si ferma lì: *«Tracciata vuol dire che del
pagamento resta una prova: POS, carta, bonifico, app. È quella che il commercialista può
portare in deduzione senza doverti credere sulla parola. Sui contanti chiediglielo: la regola
non è uguale per tutte le voci, e non la decide questa app.»* I conti li fa, la qualifica
fiscale no — quella ha regole che cambiano voce per voce e anno per anno.

## La fattura non è un modo di pagare (versione 95)

Fra i tasti «come ha pagato» c'era **Fattura / Convenzione**, sia sulle corse che sulle
spese. Ma la fattura non è un modo di pagare: è il documento che ti danno. Il tasto è
sparito da tutti e due i pannelli — restano solo i modi veri: contanti, POS, Satispay, app,
carta carburante.

**«Fattura» resta scegliibile nel modulo completo** (il collegamento *«Tratta scritta o data
diversa»* sulle corse, *«Nota, data diversa o spesa ricorrente»* sulle spese): le corse in
convenzione già registrate restano quelle che sono, e chi vuole continuare a segnarle così
può farlo.

Al suo posto, sulle spese, c'è la spunta **«Mi fa fattura»**:

- sta nel pannello veloce, sopra i tasti del pagamento, e nel modulo completo accanto al
  metodo;
- si ricorda l'ultima scelta, come categoria e metodo — la si vede sempre prima di salvare;
- si può mettere e togliere anche dopo, dalla modifica della riga (sia in «Oggi» che nel
  registro spese);
- sulla riga compare il cartellino **«con fattura»** (in Oggi, per stare stretto, **«fatt.»**);
- nel registro spese il totale dice anche **«di cui *x* € con fattura»**.

Serve al commercialista e serve a te: il pieno con la ricevuta del distributore e il pieno
con la fattura sono la stessa spesa e due cose diverse.

Il campo si chiama `fattura` sul movimento e c'è solo quando è vero: i movimenti vecchi
restano validi così come sono, senza nessuna conversione.

## La prossima scadenza era quella sbagliata (versione 94)

Segnalato guardando l'app: in cima a **Scadenze** c'era scritto *«Prossima: Bollo Auto»*
(31 ottobre) mentre il calendario, due dita più sotto, mostrava l'assicurazione il 7 ottobre.
E *«Entro 30 giorni: 0»* con una scadenza a ventun giorni.

**Perché.** Le tre caselle in cima leggevano la **data scritta nella scheda** della scadenza.
Per una scadenza che si ripete quella data non è la prossima volta: è l'**àncora** della
serie, il punto da cui si contano i giri (README, «Il calendario delle scadenze»). Il
calendario le occorrenze le calcola davvero; le caselle no. Due conti diversi sulla stessa
pagina, e quello sbagliato era in grande.

Lo stesso errore lo faceva **l'avviso rosso** che compare su Oggi, Andamento e Gestione:
poteva tacere su una scadenza fra tre giorni e strillare per una che non c'era.

**Adesso** le caselle e l'avviso contano le occorrenze vere, le stesse del calendario, su tre
anni: l'anno scorso per le arretrate, quest'anno, e l'anno prossimo — perché a dicembre la
prossima cade oltre capodanno.

Due regole che servivano:

- **Di una scadenza in ritardo conta l'ultima volta, non tutte.** Il bollo del 2025 mai
  spuntato non è una seconda cosa da fare oltre a quello del 2026: è la stessa, in ritardo.
  Senza questa regola bastava non spuntare per un anno per avere l'avviso rosso pieno di
  doppioni.
- **Prima dell'àncora la serie non esisteva.** Il conto delle occorrenze, per non perdere i
  bordi dell'anno, ne generava una in più da una parte e dall'altra: quella *prima*
  dell'àncora finiva nel calendario come se fosse dovuta. È il motivo per cui il promemoria
  del backup, creato per il 16 dicembre, compariva «da fare oggi» il 16 settembre. Restano
  solo le date pre-àncora su cui c'è scritto qualcosa (spuntate, o spostate a mano): quelle
  sono storia vera.

**E le tre caselle stanno su una riga sola**, sul fondo scuro: Scadute · Entro 30 gg ·
Prossima, con il nome della prossima, la data e i giorni che mancano. Prima erano tre
schedine chiare in colonna, alte quanto mezzo schermo, per dire due zeri e un nome.

Verificato: `testProssima` (nuovo) fallisce sulla v93 — *prossima: Revisione, tra 65 gg* —
e passa dalla v94, con l'assicurazione a 21 giorni.

## La divisione per metodo su fondo scuro (versioni 92-93)

Il pannello «Filtra per metodo», nella schermata Oggi, era cinque rettangoli grigi uguali su
bianco: il colore del metodo — quello dei tasti con cui la corsa è stata salvata — non si
vedeva da nessuna parte.

Adesso è una scheda scura come quella della giornata, e **ogni riquadro ha il colore del suo
metodo**: verde contanti, rosso Satispay, blu app, azzurro fattura. Quando ne scegli uno, il
riquadro si accende pieno di quel colore e in alto compare «filtro attivo» in giallo.

Il POS nei tasti è nero, e sul nero non si vedrebbe: qui porta il **giallo taxi** (v93).

I riquadri sono passati sopra i menu a tendina: quello che si guarda (quanto ho preso in
contanti) viene prima di quello che si imposta. Gli importi sono senza simbolo dell'euro e
allineati in colonna, come nelle caselle della scheda in cima.

## «Incasso corsa» (versione 91)

L'etichetta sopra il campo dell'importo, nella schermata Oggi, era **«Quanto hai incassato»**:
una domanda, e riferita alla giornata più che alla corsa che stai segnando in quel momento.
Adesso dice **«Incasso corsa»** — è il nome di quello che stai scrivendo, e si distingue a
colpo d'occhio dal riquadro della spesa qui sotto.

## La stessa lingua in Andamento e Gestione (versione 90)

La direzione della v89 portata sulle altre due schermate. Nessun conto è cambiato.

**Andamento**

- La testata dei periodi (Oggi / Mese / Anno) è la stessa scheda scura della giornata:
  incasso grande **bianco** invece che giallo — giallo su nero è la coppia che si legge
  peggio di tutte con il sole in faccia — e sotto le tre caselle **Spese · Ti resta · A corsa**,
  con le cifre allineate in colonna.
- **I campi data e mese non sono più rettangoli bianchi dentro il nero.** Erano la cosa più
  vistosa della schermata e mostravano «09/16/2026». Adesso c'è la data scritta
  («Mercoledì 16 / settembre 2026», «Settembre 2026») con il campo del telefono trasparente
  sopra: si tocca e si apre il calendario, come prima. Il pulsante «Ultimo» è diventato una
  scritta, non un blocco giallo.
- **Meno doppioni**: il titolo del giorno non è più ripetuto sopra le frecce, e la media a
  corsa non è scritta due volte (sta nella casella; sotto resta l'euro all'ora).
- Il riquadro **«Quanto costa questa giornata»** era tutto blu su blu: adesso è una scheda
  bianca con il blu solo dove serve, la quota in grande e i due riquadri allineati.
  «Incasso reale della giornata» si chiama **«Sopra il pareggio»**: mostrava la differenza,
  non l'incasso.
- Il selettore dell'anno era un blocco nero grande come il titolo: adesso è un comando quieto
  accanto al titolo, bianco con un filo di bordo.

**Gestione**

- I sei reparti hanno **un colore ciascuno**, tenue: sei quadrati gialli uguali non aiutano a
  ritrovare la voce, a colpo d'occhio erano sei bolli. La freccia a destra è disegnata, non
  più il carattere `›`.
- Titolo e sottotitolo più composti, e la riga non va più a capo sui telefoni stretti.

**Dappertutto**

- Il nero dell'app (`#111827`, blu di suo) è diventato lo stesso nero caldo della scheda
  della giornata: accanto al fondo color carta il vecchio faceva una macchia fredda.
- Le etichettine delle sezioni sono una classe sola (`.etichetta`), non tredici copie della
  stessa riga di classi.

## Una grafica più curata: la giornata in una scheda sola (versione 89)

Quattro bozze a confronto (com'è adesso, «Rifinitura», «Plancia» scura, «Chiaro» senza
schede), scelta la **Rifinitura**: stesso giallo, stessa struttura, stessi gesti — cambia
la cura. Niente di quello che si tocca si è spostato.

**Cosa non andava, misurato sulla v88:**

- **287 elementi scritti con il peso massimo del carattere.** Se tutto urla, non si legge
  niente per primo.
- **Una sola ombra, piatta** (`0 1px 2px rgba(0,0,0,.05)`): le schede sembravano adesivi
  appoggiati sul fondo.
- **L'incasso della giornata a 24px, il titolo «Oggi» a 30px.** Il titolo gridava più dei
  soldi.

**Cosa è cambiato:**

- **Una lingua visiva sola**, in cima al `<style>`: i colori (fondo color carta `#faf9f6`
  invece del grigio ufficio, fili e grigi caldi), la scala dei pesi (900 solo sulle cifre
  grandi, il resto 800/650), due livelli di ombra. Riscrive le classi di Tailwind
  (`.font-black`, `.shadow-sm`, `.border-gray-100`...), così il tono cambia ovunque senza
  toccare novemila righe di markup, e una schermata scritta domani nasce già giusta.
- **La scheda scura della giornata.** Prima erano tre blocchi in fila — il titolo «Oggi», la
  scheda bianca con il campo data, due rettangoli colorati con i totali — mezza schermata per
  dire una cosa sola. Adesso: il giorno con le frecce, **l'incasso a 42px**, e sotto la riga
  che serve a fine turno — **Spese · Ti resta · All'ora**. L'euro all'ora continua ad
  aggiornarsi ogni minuto mentre il turno è aperto.
- **La data si legge**: «Mercoledì 16 / settembre 2026» su due righe invece di
  «Mercoledì 16 Sett…». Il campo data del telefono è ancora lì, trasparente, sopra la scritta:
  si tocca e si apre il calendario come prima.
- **Niente più doppioni**: con un giorno selezionato, la scheda del registro ripeteva data,
  totale e corse già scritti sopra. Adesso mostra solo quello che in cima non c'è — il turno
  con i suoi orari e i suoi km.
- **Le emoji dei metodi di pagamento sono diventate icone disegnate** (💵 💳 🔴 📱 🧾 →
  stesso tratto del resto dell'app). Le emoji le disegna ogni telefono a modo suo. Restano
  solo dentro i menu a tendina, dove il colore non si può mettere in altro modo.
- **Il numero grande porta il simbolo più piccolo e più chiaro**: da lontano si legge
  «116,50», non «€». Nelle tre caselle in fondo l'euro non c'è proprio: lo dice l'etichetta.
- **In fondo la voce accesa è una pastiglia gialla** dietro l'icona, non un trattino sotto la
  scritta: a un centimetro dal bordo dello schermo il trattino non si vedeva.
- Le linguette «Giornate / Calendario» sono sottolineate invece che dentro una scheda: la
  pagina comincia **40px più su**.

Il foglio di stile è stato rifatto (vedi «Rifare il foglio di stile»): 446 classi usate, 446
coperte.

## Il promemoria del backup (versione 88)

Le tre copie automatiche (v72) vivono nello **stesso account Google** dell'app. Bastano per
un guaio tuo — una giornata cancellata per sbaglio, un telefono perso, un telefono nuovo da
riempire — ma **non per la perdita dell'account**. Un file `.json` scaricato ogni tanto su
iCloud o su una chiavetta è l'unica copia che non dipende da nessuno.

In «Backup e impostazioni», accanto ai due scarichi, c'è **«⏰ Ricordamelo ogni 3 mesi»**: crea
nelle Scadenze un promemoria ricorrente «Scarica il backup dei dati», datato fra tre mesi
(non oggi: il primo giro lo fai adesso scaricando il backup).

Il promemoria **non poteva metterlo nessuno al posto suo**: le scadenze stanno nei dati del
tassista, nella sua cartella privata, e da fuori non ci si scrive. Quello che si può fare è
il tasto che lo crea con un tocco.

Dettagli:

- **Non ne fa due uguali.** Se il promemoria c'è già, lo dice e porta in «Scadenze» invece di
  aggiungerne un altro (il confronto passa da `chiaveNome`, lo stesso che abbina le spese al
  budget).
- **Una volta creato, il tasto diventa una conferma**: *«Te lo ricordo il 16/12/2026, e poi
  ogni tre mesi»*, con il collegamento per andarlo a vedere.
- Si comporta come qualsiasi altra scadenza ricorrente: si spunta, sparisce, e torna tre mesi
  dopo. Verificato: nel 2027 cade quattro volte, il 16 di marzo, giugno, settembre e
  dicembre.

## La sigla in cima (versione 87)

La sigla compare nella barra in alto. **Sigla e colore sono la stessa cosa detta in due modi**
— identificano la vettura — quindi sono un elemento solo: una targhetta con la sigla scritta
dentro, colorata del turno. Tre elementi staccati in cima a un telefono si contenderebbero i
pixel per dire una cosa sola.

```
🚕 Giuseppe  [ Torino 57 ]  [ v87 ]        turno giallo → targhetta gialla
🚕 Giuseppe  [ Torino 57 ]  [ v87 ]        senza turno  → targhetta scura
🚕 Giuseppe La Viana  ●  [ v87 ]           solo turno   → il pallino di prima
```

**Con la sigla accanto, in cima resta il nome di battesimo.** Il nome per intero non ci
stava e veniva tagliato — «Giuse…» a 320px, che è peggio di niente. In cima serve
riconoscersi, non leggere l'anagrafe: il cognome resta nel titolo per chi ci passa sopra, e
per intero nella scheda e sul foglio del commercialista. Senza sigla, nome e cognome come
prima.

Misurato a 320, 375 e 390px con sigle corte e lunghe: l'unico caso in cui il nome si accorcia
ancora è **320px con una sigla da quindici caratteri**, cioè un iPhone SE della prima
generazione con «Torino 1234 bis». Su 375 e 390 non si taglia niente.

## Sigla e colore del turno (versione 86)

**«Codice radio» diventa «Sigla»**, che è come la si chiama davvero, e l'esempio passa da
`57` a `Torino 57`. Chi aveva già compilato il campo non lo perde: all'avvio, se c'è un
vecchio `radio` e la sigla è vuota, il valore si sposta da solo.

**Il colore del turno.** Non è una decorazione: è il colore scritto sulla licenza, quello che
dice quali giorni tocca lavorare. Si sceglie toccando una pastiglia — bianco, giallo, verde,
rosso, blu, nero, o nessuno — e compare in due posti:

- un **pallino** accanto al nome nella barra in alto, che è quello che si guarda al volo la
  mattina;
- una **pastiglia «Turno giallo»** in testa al riepilogo per il commercialista, accanto a
  nome, licenza, sigla e partita IVA.

### Un bug trovato dalla prova, e la bozza

Il primo tentativo scriveva il colore scelto direttamente nel profilo. Sembrava innocuo, ma:
scegliendo il colore a metà compilazione, il riquadro di benvenuto **spariva** — perché a
quel punto il profilo risultava «compilato» — e ti trovavi il modulo chiuso in faccia senza
aver salvato niente.

Adesso quello che stai battendo vive in una **bozza** (`window.bozzaProfilo`): il modulo la
legge, il colore la aggiorna, e solo il salvataggio la travasa nel profilo vero e la butta.
È lo stesso schema che l'app usa già per i chilometri del turno.

*(Nota di manutenzione: `testBudget` aveva una `location.reload()` in corsa con la `goto`
successiva e falliva a intermittenza. Tolta: cinque giri di fila, cinque verdi. Un test che
fallisce a caso è peggio di un test che manca, perché insegna a ignorare il rosso.)*

## La scheda del tassista (versione 85)

### Una premessa: l'app era già di più persone

Non c'era una registrazione da costruire. Chi entra con Google ha **già** una cartella sua
sul Cloud — `artifacts/{appId}/users/{uid}/…` — e a tenerli separati non è il programma ma
le **regole del database**, che girano sui server di Google e dal browser non si aggirano:

```
match /artifacts/{appId}/users/{uid}/{documenti=**} {
  allow read, write: if request.auth != null && request.auth.uid == uid;
}
```

Due tassisti sullo stesso telefono, che entrano con due account, non si vedono i dati a
vicenda. Quello che mancava non era la separazione: era **l'anagrafica**.

### Cosa c'è adesso

Nome, cognome, numero di licenza, codice radio e partita IVA. Vivono nella cartella privata
(`profilo/dati`), si sincronizzano fra i dispositivi come tutto il resto, e viaggiano nel
backup.

**Il benvenuto** compare su «Oggi» al primo avvio e poi non si rivede più. **Non è una pagina
di registrazione**: una schermata obbligatoria davanti all'app sarebbe un muro fra il
tassista e la prima corsa, per dei dati che servono a fine mese. C'è un «Lo faccio dopo», e
la scheda si compila quando si vuole da «Gestione → Backup e impostazioni». Lo stesso modulo
serve in tutti e due i posti (`moduloProfiloHTML`): due copie finirebbero per divergere — in
questa app è già successo.

### Dove serve davvero

**In testa al riepilogo per il commercialista.** Un foglio senza nome e partita IVA è un
foglio anonimo: chi lo riceve non sa di chi è, e in archivio non lo ritrova più.

```
INTESTATARIO
Giuseppe La Viana
Licenza 1234    Codice radio 57    Partita IVA 00743110157
```

E il nome compare nella barra in alto al posto del marchio: «TaxiManager» lo sai già, il tuo
nome dice invece con quale account stai lavorando.

### La partita IVA viene controllata

Undici cifre, e l'ultima è un controllo: si sommano le cifre di posto dispari e quelle di
posto pari raddoppiate (togliendo 9 se superano 9), e il totale deve chiudere alla decina.
Serve a intercettare una cifra battuta storta, che su un documento che va al commercialista
non è un dettaglio.

**Avvisa, non blocca**: potresti non averla sottomano, e la scheda si salva lo stesso con un
messaggio che lo dice.

### Un bug trovato dalla prova

Il primo tentativo metteva il ripristino della scheda **dopo** il controllo «c'è qualcosa da
rimettere in questo backup?». Risultato: un backup fatto appena installata l'app — che
contiene la scheda e nient'altro — veniva scartato per «non ci sono movimenti», buttando via
proprio l'unica cosa che c'era. Adesso la scheda si rimette per prima, fuori da quel
controllo, e il messaggio lo dice: *«Rimessa la tua scheda. Di movimenti e turni in questo
backup non ce n'erano.»*

## Revisione generale: più veloce, meno codice (versione 84)

Una passata di analisi e ottimizzazione, **a comportamento invariato**. Misurato su un
archivio di prova da **9.697 movimenti e 1.096 turni** (tre anni pieni).

### Quanto ci mette a disegnare una schermata

| schermata | prima | dopo |
|---|---|---|
| Spese e tasse | 17,2 ms | **10,9 ms** −37% |
| Andamento · mese | 14,7 ms | **8,1 ms** −45% |
| Andamento · giorno | 8,9 ms | **7,0 ms** −21% |
| Oggi | 7,0 ms | **5,8 ms** −17% |
| Commercialista | 6,5 ms | **6,1 ms** |

### Le quattro cose che pesavano

**1. Il formattatore degli euro si costruiva a ogni importo.** `new Intl.NumberFormat(...)`
è caro da costruire e gratis da riusare: misurato, ventimila importi costano **613 ms**
costruendolo ogni volta e **11 ms** riusandolo — **54 volte tanto**. E una schermata di
questa app formatta centinaia di importi, perché ogni corsa, ogni riga di spesa e ogni
casella del calendario ne ha uno. Adesso i formattatori sono due costanti
(`FORMATO_EURO`, `FORMATO_NUMERO`), costruite una volta all'avvio. Era la singola cosa che
pesava di più.

**2. Ogni spesa ri-normalizzava i nomi di tutte le voci di budget.** Per abbinare una spesa
alla sua voce, `voceBudgetDiRecord` scorreva le voci ricalcolando `chiaveNome(v.nome)` —
`normalize('NFD')` più due espressioni regolari — **per ognuno dei millecinquecento
movimenti dell'anno**. Adesso le voci sono indicizzate per chiave una volta per disegno
(`indiceVociBudget`), e `chiaveNome` tiene da parte i risultati: i nomi da confrontare sono
una manciata, ripetuti migliaia di volte. Il conguaglio è passato da **4,00 a 1,75 ms**.

**3. Il giro del budget chiedeva 365 volte quello che non cambiava.** `budgetPeriodo` e
`budgetVocePeriodo` chiamavano `elencoVociFisse()` e `giorniDelMese()` dentro il ciclo dei
giorni: 732 chiamate per un disegno di «Spese e tasse». Ora escono dal ciclo, e quanti
giorni ha un mese o un anno si calcola una volta per sempre (`GIORNI_MESE`, `GIORNI_ANNO`) —
sono fatti di calendario, non cambiano.

**4. Gli stessi conti chiesti da punti diversi della stessa schermata.** Dodici funzioni
pesanti (`aggrega`, `conguaglioAnno`, `corrispettiviMese`, `statsForfettario`,
`calcolaTasseOrdinario`…) passano da una memoria che **vive solo per la durata di un
disegno**.

### La memoria del disegno, e un bug che ha quasi fatto danni

La memoria si apre e si chiude in un guscio attorno a `renderContent`, con un `try/finally`:

```js
function renderContent() {
    memoDisegno.clear();
    dentroUnDisegno = true;
    try { disegnaContenuto(); }
    finally { dentroUnDisegno = false; memoDisegno.clear(); }
}
```

Fuori da un disegno `memo()` non tiene niente da parte. **Serve davvero**: il primo tentativo
svuotava la memoria «alla fine» di `renderContent`, ma quella riga era finita — per un
aggancio sbagliato — dentro un'altra funzione. Risultato: il riepilogo di oggi restava
bloccato a zero, perché il valore calcolato al primo avvio (archivio ancora vuoto) veniva
riletto dopo. Il guscio con `try/finally` non dipende da dove finisce una funzione lunga
milleduecento righe, e si richiude anche se qualcosa va storto.

### Come so che i numeri non sono cambiati

Una prova che mette a confronto la versione vecchia e quella nuova sullo stesso archivio e
verifica **68 misure**: i totali di tre anni, il budget e il conguaglio per anno e per mese,
le serie mensili e annuali, i corrispettivi, la quota del giorno, le tasse, il forfettario,
le scadenze, l'HTML completo delle dieci schermate.

**68 su 68 identiche.** Più le 39 prove della suite.

### Meno codice

- Tolta `pieghevole()`, mai chiamata (era rimasta dalla 74).
- Le voci del menu «che spesa è» erano scritte due volte — nel modulo completo e nella spesa
  lampo — e le due copie **erano già divergenti**: una passava le categorie da `esc()`,
  l'altra no. Una funzione sola (`opzioniCategoriaSpesa`).
- Zero blocchi di codice duplicati rimasti (prima: 1), zero funzioni mai chiamate.
- Tre prove (`testLicenza`, `testRata`, `testMezzo`) erano **rotte da diverse versioni**:
  cercavano `VOCI_COSTI_FISSI` e `#cf-anno`, spariti col rifacimento del budget. Una prova
  che non può girare è peggio di nessuna prova, perché sembra copertura e non lo è.
  Sostituite da `testCostiFissi`, che copre le stesse cose con l'API di oggi: la rata
  mensile che pesa uguale in ogni mese, il finanziamento escluso dal costo al chilometro,
  l'abbinamento «Costi fissi – X» nel conguaglio, il raggruppamento dei tipi di spesa.

## Due nomi più asciutti (versione 83)

| prima | adesso |
|---|---|
| Quanto rendo | **Rendimento** |
| Per il commercialista | **Commercialista** |

«Quanto rendo» suonava come una domanda, e una voce di menu non fa domande: dice dove
porta. «Rendimento» è anche la parola che quella scheda usa già al suo interno, ed è quella
che si dice al commercialista o in cooperativa.

«Per il commercialista» spiegava troppo: il «per il» è la frase, non l'etichetta. Il
sottotitolo sotto la voce — *«Il riepilogo da stampare o da esportare»* — dice già a cosa
serve.

Cambiati l'etichetta nell'indice, il titolo della schermata e la pastiglia nella fila delle
sezioni: sono tre punti diversi ma leggono tutti lo stesso elenco (`SCHEDE_SECONDARIE`)
tranne il titolo, quindi non possono divergere per distrazione.

## «Gestione», e muoversi dentro (versione 82)

### Il nome

«Altro» è il nome di un cassetto, non di una scheda: dice dove **non** stanno le cose.
Dentro ci sono le spese, le tasse, le scadenze, le vetture, i report e i backup — cioè il
mestiere dalla parte della scrivania. Da qui si chiama **Gestione**, in basso e in cima alla
schermata: `Oggi · Andamento · Gestione`.

### Il ritorno, e il salto laterale

Entrando in una sezione non c'era modo di tornare all'indice se non ritrovando «Gestione»
nella barra in basso — che resta accesa, ma non è un tasto «indietro» e nessuno lo legge
così. E per passare da «Scadenze» a «Le mie auto» servivano due tappe.

Adesso in cima a ogni sezione c'è:

```
‹ Gestione
[ Spese e tasse ] [ Scadenze ] [ Le mie auto ] [ Quanto rendo ] …   ← scorre di lato
```

Il ritorno all'indice, e la fila delle sorelle con quella dove sei accesa: **da una sezione
all'altra è un tocco solo**. La fila scorre di lato sul telefono e non fa sbordare la
pagina.

Il **registro spese** non è una voce dell'indice (v80) ma si apre da «Spese e tasse»: il suo
indietro dice `‹ Spese e tasse` e torna lì, non all'indice (`GENITORE_SEZIONE`). Un
«indietro» che salta una tappa è peggio di nessun indietro.

Una nota di verifica: la freccia `‹` del ritorno convive con quella del cambio anno nel
calendario delle scadenze. Per un occhio umano sono due cose diverse (una dice «‹ Gestione»,
l'altra è una freccia nuda in uno stepper), ma una prova automatica che cercava `‹` prendeva
la prima delle due. Corretta puntando la freccia per nome (`aria-label="Anno precedente"`),
che è poi come la trova anche uno screen reader.

## Il €/h che si muove, e l'ora della corsa (versione 81)

### Il €/h dentro il turno

Diviso per le ore del turno **intero**, a metà giornata quel numero non dice niente: alle
dieci di un turno 08–20, con 40 € fatti, segnava **3,33 €/h** — e uno pensa di stare andando
male quando sta solo andando da due ore.

Adesso, finché il turno è in corso, il conto è sulle ore lavorate **finora** e si rifà da
solo ogni minuto:

| ora | incassato | prima | adesso |
|---|---|---|---|
| 10:00 | 40 € | 3,33 €/h | **20,00 €/h · 2 h finora** |
| 18:00 | 220 € | 18,33 €/h | **22,00 €/h · 10 h finora** |
| a turno chiuso | 260 € | 21,67 €/h | 21,67 €/h *(il consuntivo, invariato)* |

Dettagli che contano:

- **Fuori dal turno** — prima che cominci, o a giornata chiusa — resta il conto sulle ore
  intere, che è il consuntivo vero. L'etichetta «h finora» compare solo mentre serve.
- **Turni a cavallo di mezzanotte** (13:00–01:00): alle 00:30 sono 11,5 h, non un numero
  negativo.
- **Lo Spezzato**: la pausa si toglie solo quando è già passata. Durante la pausa il conto
  si ferma all'ora in cui è cominciata, invece di gonfiarsi.
- **Sotto il quarto d'ora non si divide**: con cinque minuti di lavoro una corsa da 20 €
  darebbe 240 €/h — vero in aritmetica, falso in tutto il resto. Fino a lì si vede «—».
- **Due turni nello stesso giorno**: le ore del turno già chiuso si sommano a quelle fatte
  finora in quello in corso.
- **Il rinfresco non ridisegna la pagina.** Ogni minuto `aggiornaEuroOraVivo()` riscrive
  solo quel numero: un rendering completo cancellerebbe un modulo aperto a metà, e con
  l'app in tasca durante il turno succederebbe di continuo. Quando il turno finisce, quello
  sì è un ridisegno — ma solo se non c'è un modulo aperto.

### L'ora di inserimento

Ogni corsa e ogni spesa si porta dietro l'ora in cui l'hai scritta (`ora: "09:02"`), e la
mostra a sinistra della riga nel registro della giornata. Serve a ritrovare l'ordine in cui
hai battuto le cose e a riconoscere una riga sbagliata fra due uguali.

**È l'ora dell'inserimento, non della corsa**: se segni la sera le corse della mattina, lì
c'è la sera. Le righe registrate prima della 81 non ce l'hanno e semplicemente non la
mostrano. L'ora finisce anche nel CSV dei movimenti, in una colonna sua accanto alla data.

Per far posto all'ora, la freccia `›` a fine riga — che è decorativa — sparisce sul
telefono: quei dodici pixel servono alla descrizione della corsa, che altrimenti diventa
«Carbur…».

## «Registro spese» esce dall'indice (versione 80)

Di spese si parlava in tre posti: «Oggi» (dove si segnano), «Spese e tasse» (dove si
leggono, divise per categoria, con il budget e il conguaglio) e «Registro spese». Tre voci
per una cosa sola sono due di troppo, e l'indice di «Altro» esiste proprio per non far
cercare.

**La voce è sparita** dall'indice e dal menu laterale (leggono lo stesso elenco,
`SCHEDE_SECONDARIE`). L'indice passa da sette voci a sei:

```
Spese e tasse · Scadenze · Le mie auto · Quanto rendo
Per il commercialista · Backup e impostazioni
```

**Ma la scheda resta, e si apre da «Spese e tasse».** L'elenco riga per riga è ancora
l'unico posto dove si **corregge una spesa vecchia** e si **governano quelle che si
ripetono** (la rata della licenza, il radio taxi): renderlo irraggiungibile avrebbe tolto
delle funzioni, non una voce di menu. In cima a «Spese e tasse» — che è dove uno lo va a
cercare — c'è la riga **«Tutte le spese, riga per riga»**.

Se preferisci che sparisca del tutto, si toglie anche quella riga in un attimo.

## Via il POS dal calendario (versione 79)

Il POS nella casella del calendario era nato quando l'incrocio fra giorno e metodo non
esisteva da nessuna parte. Adesso c'è il prospetto dei corrispettivi (v77), che lo dice per
**tutti e cinque** i metodi, in colonna e con i totali: nella casella restavano due numeri
sovrapposti in otto pixel, senza più servire a niente.

Tolto in tutti e quattro i punti della vista Calendario: la casella, il pannello del giorno
aperto, la testata del mese («POS del mese …») e la legenda. Con lui è sparito anche il
conteggio che lo alimentava, quindi la vista mensile fa un giro di conti in meno.

Effetto collaterale misurato: a 320px la schermata Giornate passa da **28 elementi con il
testo tagliato a zero** — era proprio quel numero in otto pixel a non starci.

Il totale della giornata nella casella resta, ed è invariato. **Nella scheda «Giornate» la
riga «di cui POS» resta dov'era**: lì lo spazio c'è, e serve a chi guarda una giornata alla
volta.

## Il nome e la versione, anche sul telefono (versione 78)

Il menu laterale, dove stavano il nome dell'app e il numero di versione, sul telefono è
nascosto dalla 74: ne restava solo una riga in fondo ad «Altro». Ma **la versione va vista a
colpo d'occhio**: è il primo controllo quando ci si chiede se l'aggiornamento è arrivato
davvero — ed è già successo di restare fermi su una versione vecchia senza accorgersene.

Adesso in cima c'è una striscia da 57px (non il blocco alto che c'era prima della 74) con
l'icona, **TaxiManager** e la pastiglia della versione. Su schermo largo non compare: lì il
menu laterale la dice già.

**La pastiglia si tocca** e porta in «Backup e impostazioni», dove c'è «Aggiorna adesso»: il
giro che si fa davvero è *che versione ho? è vecchia? aggiorno*, e adesso sono due tocchi
invece di quattro. Il numero lo scrive il programma da `VERSIONE_APP`, in tutti e due i
posti, così non può restare indietro rispetto al codice.

## Il prospetto dei corrispettivi (versione 77)

Il registro dei corrispettivi si compila una data alla volta, e per ogni data serve la
divisione per come hanno pagato. I numeri c'erano già tutti, ma sparsi: il totale del mese
per metodo da una parte, il totale del giorno dall'altra, e **l'incrocio — che è esattamente
quello che va trascritto — da nessuna parte**.

In `Andamento → Mese` c'è adesso **Corrispettivi giorno per giorno**: una riga per data, una
colonna per metodo, il totale del mese in fondo.

```
Giorno          Contanti     POS   Satispay      App   Fattura     Totale
01/09 mar · 2     120,00   80,50       0,00     0,00      0,00     200,50
02/09 mer · 2      95,00    0,00      22,30     0,00      0,00     117,30
04/09 ven · 3       0,00    0,00       0,00    63,00    200,00     263,00
Totale Settembre  215,00   80,50      22,30    63,00    200,00     580,80
```

- **Il filtro** in cima isola un metodo alla volta: comodo quando si trascrive una voce per
  volta, o per controllare solo il POS.
- **Le colonne vuote non si mostrano.** Cinque colonne di cui tre a zero rendono la tabella
  illeggibile su un telefono: compaiono solo i metodi che nel mese hanno qualcosa.
- **La colonna del giorno resta ferma** mentre si scorre di lato (`.col-ferma`). Con cinque
  metodi su un telefono, senza questo si perde di vista la riga che si sta copiando.
- **Toccando la data** si apre quel giorno nel riepilogo giornaliero, per vedere le singole
  corse.
- **I giorni senza incassi non compaiono**, e una riga in fondo dice quanti sono: «in
  Settembre sono 27 su 30».
- **Un metodo scritto a mano** o arrivato da una versione vecchia non sparisce dal conto:
  `famigliaMetodo()` lo riporta a una delle cinque colonne, e «App» raccoglie il resto. Un
  incasso segnato «Voucher comunale» finisce in App, non nel nulla.
- **Solo gli incassi**: le spese non entrano in questo prospetto.

C'è anche **«Scarica questo prospetto (.csv)»**, per chi compila i corrispettivi al computer
e preferisce tenersi il foglio aperto accanto invece di leggerlo dal telefono. Separatore
punto e virgola e virgola decimale, come si aspetta un Excel italiano:

```
"Data";"Contanti";"POS";"Satispay";"App";"Fattura";"Totale";"Corse"
"01/09/2026";"120,00";"80,50";"0,00";"0,00";"0,00";"200,50";"2"
"TOTALE";"215,00";"80,50";"22,30";"63,00";"200,00";"580,80";"7"
```

Il riquadro è pieghevole e si ricorda come l'hai lasciato, come il budget e il conguaglio.

## Tutti i metodi di pagamento, e la spesa che si vede (versione 76)

### Cinque tasti per la corsa, non due

La 75 aveva solo **Contanti** e **POS**. Sono la maggioranza, non sono tutto: Satispay, le
app e le convenzioni a fattura ci sono, e mandarle nel modulo completo voleva dire fare sei
passaggi proprio per i casi meno comuni — quelli in cui ti ricordi meno com'è che si fa.

```
💵 Contanti       💳 POS
🔴 Satispay       📱 App / Voucher
🧾 Fattura / Convenzione
```

I colori sono gli stessi delle pastiglie nel registro (verde contanti, nero POS, rosso
Satispay, blu app e fattura), così il tasto insegna la legenda mentre lo usi. Il valore
salvato è quello vero — `App/Nexi`, `Satispay`, `Fattura` — quindi i totali per metodo, il
«da versare» e i report li dividono correttamente.

### Quattro tasti per la spesa, e una correzione

La 75 aveva un tasto solo **«POS / Fattura»**, che salvava tutto come `Fattura`: due metodi
diversi finiti sotto un nome solo, con i conti per metodo che ne risentivano. Corretto.
Adesso sono quattro, quelli veri di una spesa:

```
💵 Contanti          💳 POS / Carta
⛽ Carta carburante   🧾 Fattura
```

Satispay e bonifico restano nel modulo completo, che si apre lì sotto senza cambiare scheda.

### «Segna una spesa» è un pulsante, non un link

Era un link sottolineato da 12px in fondo al riquadro, in mezzo ad altri comandi piccoli: si
faceva fatica a trovarlo, e la spesa si segna tutti i giorni quanto la corsa. Adesso è un
pulsante suo, largo tutta la schermata, 64px di altezza, testo da 18px, con l'icona del più
dentro un cerchio. Lo stesso pulsante compare anche nei giorni di riposo, dove la corsa è
bloccata ma la spesa no.

### Una classe sola per i tasti del metodo

Con il corpo normale «Satispay» e «App / Voucher» andavano a capo già a 375px, e quei due
tasti crescevano più degli altri: l'occhio legge una gerarchia che non c'è. La misura adesso
è definita una volta sola nel foglio di stile (`.tasto-metodo`), così il prossimo tasto non
può nascere di misura diversa per distrazione. Verificato a 320, 375 e 390px.

## Anche le spese stanno in «Oggi» (versione 75)

Il pieno si fa tutti i giorni, il lavaggio quasi: è lavoro di turno, non contabilità da
scrivania. Ma per segnarlo bisognava cambiare scheda — e la 74, spostando il registro spese
dentro «Altro», l'aveva pure allontanato di un tocco.

Adesso su «Oggi» c'è anche la spesa, con lo stesso meccanismo della corsa:

```
Stai segnando una spesa                     16/09/2026
Che spesa è?   [ Carburante ▾ ]
€ [ 62,35 ]
[ 💵 Contanti ]  [ 💳 POS / Fattura ]       ← ognuno salva
```

Il tipo di spesa propone l'ultimo usato, che nove volte su dieci è il carburante. Il metodo
di pagamento è il pulsante di conferma, come per la corsa, e dopo il salvataggio il campo
torna vuoto col cursore dentro. Il messaggio conferma anche il totale delle spese di
giornata. Sotto, «Nota, data diversa o spesa ricorrente» apre il **modulo completo lì
dentro**, senza cambiare scheda: `moduloUscitaHTML()` è stato estratto da `renderContent` e
adesso lo usano tutte e due le schermate.

**O la corsa o la spesa, non tutt'e due insieme.** Con i due pannelli aperti nella stessa
schermata c'erano due pulsanti «Contanti» uno sotto l'altro e due campi «quanto» — e non è
un'ipotesi: il primo giro di prove ha salvato come corsa un importo che doveva essere una
spesa, proprio per quell'ambiguità. Sono due lavori diversi, se ne fa uno per volta: aprendo
la spesa la corsa lampo si chiude, e da «← Torna alle corse» si rientra.

**Le spese si vedono dove si registrano.** Segnare il pieno e non vederlo comparire da
nessuna parte sarebbe un salto nel buio. Quindi:

- la testata della giornata dice anche `spese −77,35 €`;
- il riquadro verde in cima aggiunge `spese −77,35 € · ti resta 47,65 €`;
- aprendo la giornata, sotto le corse c'è **Spese della giornata**, con le stesse righe
  toccabili delle corse (si tocca, si apre, e lì dentro c'è anche «Elimina»).

**Nei giorni di riposo le spese si registrano lo stesso.** Le corse restano bloccate — un
incasso in un festivo vuol dire che il tipo di giornata è sbagliato — ma l'auto in un giorno
di riposo costa come sempre, e l'app lo diceva già («nei riposi le spese corrono lo stesso,
ma non c'è incasso a coprirle»). Sarebbe stato contraddittorio impedirne la registrazione.

Il **registro completo** di tutte le spese, con i filtri per tipologia e mese, resta in
«Altro → Registro spese»: quello si guarda a mese, non in mezzo al traffico.

## Tre schede, un riquadro, due tocchi (versione 74)

Secondo e ultimo passo della revisione. La 73 aveva sistemato quello che era
misurabilmente sotto misura senza spostare niente; qui si sposta.

### Tre destinazioni invece di nove

Il menu era piatto: nove porte tutte uguali in fila. Chi non è pratico le apre a caso
finché non ritrova quella giusta. Ma in turno si fanno tre cose, e le altre sei sono
roba da scrivania.

- **Oggi** — il turno, le corse, le spese della giornata
- **Andamento** — come sta andando, a giorno / mese / anno
- **Altro** — un indice scritto a parole, con sotto ogni voce cosa ci trovi

Sul telefono le tre stanno in una **barra in basso**, dove arriva il pollice, non in cima
allo schermo: una mano sola, telefono nel supporto, mezzo guanto. `env(safe-area-inset-bottom)`
le tiene sopra la barra di casa dell'iPhone. Su schermo largo resta il menu laterale, con le
tre in cima e le altre sotto una riga di separazione.

Le scadenze in corso **non** finiscono nel cassetto: l'avviso rosso compare su «Oggi» e su
«Andamento», dove si passa tutti i giorni. Una scadenza nascosta in un sottomenu è una
scadenza persa.

L'**anno di esercizio** non sta più in cima a ogni schermata: costava ~60px su nove schede e
si tocca due volte l'anno. Adesso è una pastiglia sulle quattro schermate i cui numeri
riguardano un anno preciso, più il menu laterale.

### Un riquadro solo, con l'interruttore del periodo

Era il problema più grosso e il meno evidente. «Andamento» impilava **tre riquadri con la
stessa identica struttura** — giornaliero, mensile, annuale — ripetendo venti etichette tre
volte: 4.492px, sessantasette numeri in colonna, cinquantatré elementi cliccabili. Uno sopra
l'altro non si confrontano nemmeno: per confrontarli dovresti vederli insieme, e insieme non
ci stanno.

Adesso è **lo stesso riquadro con tre posizioni**: `Oggi · Mese · Anno`. La scelta si ricorda.
Sopra c'è una testata comune (`testataPeriodo`) con **il** numero — uno solo, grande davvero —
e sotto le due righe che dicono cosa ne resta. Le quattro caselle che ripetevano incasso,
spese e saldo sono sparite: le diceva già la testata.

Nulla è stato tolto. Le spiegazioni lunghe (l'accantonamento, com'è fatta la quota
giornaliera) stanno dietro una riga che si apre, e le due sezioni più pesanti di «Spese e
tasse» — il budget dei costi fissi (1.224px) e il conguaglio (1.543px) — sono pieghevoli, con
lo stato ricordato in `localStorage` (`taxi_apri_*`): **piegare invece di cancellare**.

### La corsa in due tocchi

Il 95% delle corse è *oggi, contanti o POS, tot euro*. Prima erano sei passaggi: apri l'app,
scheda, scorri ~700px, «+ Nuova Corsa», quattro campi, salva.

Adesso il metodo di pagamento **è** il pulsante di conferma:

```
Quanto hai incassato?   [  18,50  ]
[ 💵 Contanti ]  [ 💳 POS ]     ← ognuno salva
```

Scrivi l'importo, tocchi il metodo, è salvata — e il campo torna vuoto col cursore dentro,
pronto per la successiva. Il messaggio conferma anche il totale della giornata. Invio da
tastiera usa l'ultimo metodo. Data, categoria e turno li mette il programma, e il blocco dei
giorni di riposo vale qui come nel modulo completo.

Il modulo completo non è sparito: sta sotto, dietro «Altro metodo, tratta o data diversa»,
per la convenzione, la tratta scritta, la data di ieri. Accanto c'è «+ Segna una spesa», così
il giro quotidiano sta tutto in una schermata.

### Le altre pulizie

- **«Mese (ignorato)»** era uno stato interno finito a video: un menu disattivato che dice
  «ignorato» fa pensare di aver sbagliato qualcosa. Tolto; al suo posto una riga che dice
  perché («stai guardando un giorno solo, quindi il mese non serve»).
- **I filtri** stavano sopra il registro e lo spingevano ~400px più giù. Adesso sono in fondo
  e chiusi, e si aprono da soli solo se un filtro c'è davvero — il giorno non conta, ha le
  sue frecce in cima e in uso normale c'è sempre.
- **I riquadri dei metodi** si mostrano solo se hanno qualcosa dentro: cinque riquadri di cui
  tre a 0,00 € sono tre righe di niente.
- **«Modifica» e «Elimina» su ogni riga**: una giornata da otto corse mostrava sedici
  pulsanti, metà dei quali cancellano. Adesso si tocca la riga e si apre, e «Elimina» sta
  lì dentro, dove stai già modificando quella corsa.
- **I nomi**: se una parola non la diresti a un collega al posteggio, non va scritta.
  «Bilancio & Statistiche» → «Come va il 2026». «Registro Uscite» → «Registro spese».
  «Spese & Deducibilità Fiscale» → «Spese e tasse». «Parco Auto» → «Le mie auto».
  «Report Finanziario & Stampa PDF» → «Per il commercialista». «Cloud & Sync» → «Backup e
  impostazioni». «Metodo Incasso» → «Come ha pagato?». «Importo (€)» → «Quanto?».
  «Azzera filtri» → «Mostra tutto». «Salva e chiudi» → «Salva e basta».

### Le misure, prima e dopo

| Schermata | v72 | v74 |
|---|---|---|
| Andamento | 4.202px · 67 numeri · 53 comandi | **1.752px · 29 numeri · 7 comandi** |
| Spese e tasse | 4.673px | **2.732px** |
| Oggi | 1.657px | **1.426px** (con la corsa lampo dentro) |
| Voci di menu | 9 | **3** (+ un indice) |

Verificato: a 375 e 390px non taglia e non sborda niente; a 320px restano i tagli che c'erano
già prima. Tutte le prove passano, più tre nuove: `testNav` (le tre destinazioni e l'indice),
`testLampo` (la corsa in due tocchi), `testVociNuovo` (il budget dietro il pieghevole).

## Comandi grandi e la virgola al posto giusto (versione 73)

Primo passo di una revisione dell'esperienza d'uso. Qui non si sposta niente di
posto: si sistema quello che era misurabilmente sotto misura. Le misure sono state
prese sulla versione 72, con un telefono da 375px e un mese di lavoro dentro.

**Ventidue comandi erano più piccoli del minimo.** «Elimina» era alto 25px, le frecce
del giorno e la × erano 36×36. Il minimo è 44px — è la misura di Apple (Human Interface
Guidelines) ed è anche il criterio WCAG 2.5.5. Con il telefono nel supporto, mezzo guanto
e gli occhiali da presbite, 25px non si centrano: o non succede niente, o si tocca quello
sbagliato, e lì accanto c'è «Elimina». Adesso sono **zero**. La regola sta nel foglio di
stile una volta sola (`button, select, summary, input { min-height: 44px }`) invece che
classe per classe, così vale anche per i comandi che verranno dopo e nessuno può nascere
piccolo per distrazione. I comandi quadrati chiedono il minimo anche in larghezza con la
classe `.tasto-icona`.

**Il tastierino non aveva la virgola.** Era il guaio più serio, ed era invisibile finché
non si guardava. I campi degli importi erano `type="number"`: su iPhone quel tipo apre un
tastierino **senza virgola decimale**. Chi scriveva `18,50` si ritrovava `1850`, o il
campo vuoto. Adesso sono `type="text" inputmode="decimal"`, che apre il tastierino giusto,
e a leggerli c'è `numeroScritto()` — che l'app aveva già e capisce sia la virgola sia il
punto, separatore delle migliaia compreso:

| scritto | salvato |
|---|---|
| `18,50` | 18,50 |
| `18.50` | 18,50 |
| `1.234,56` | 1.234,56 |

Riguarda dieci campi: i due importi (corsa e spesa), quello della riga che si apre per
modificare un movimento, le ore del turno, i tre valori delle vetture e i quattro della
scheda fiscale. I chilometri e l'anno restano interi, con `inputmode="numeric"`. Tutti i
punti che leggevano quei campi con `parseFloat` sono passati a `numeroScritto`: **un
campo che accetta la virgola e un lettore che non la sa leggere sarebbe stato peggio di
prima.**

Di conseguenza anche le ore a video si scrivono all'italiana (`oreScritte`): prima il
campo diceva `12,0` e due centimetri più in là la scheda diceva `12.0 h`.

**Quarantadue campi, nessuno collegato alla sua etichetta.** Le etichette c'erano come
testo ma nessuna era legata al campo con `for`: chi usa VoiceOver sentiva «campo di
testo», e basta. Ora lo sono tutte e 42, più `aria-label` sui menu a tendina e sui campi
data che un'etichetta a video non ce l'hanno (i filtri, il selettore dell'anno, le righe
di modifica). È anche un miglioramento per tutti: un `<label for>` rende cliccabile
l'etichetta, e allarga il bersaglio gratis.

**Il messaggio di conferma non lo annunciava nessuno.** `showToast()` è l'unica risposta
che l'app dà quando salvi una corsa. Adesso il riquadro è `role="status"` con
`aria-live="polite"`: viene letto ad alta voce senza interrompere quello che si sta
leggendo. Trentaquattro caratteri.

**Centoventidue scritte sotto i 12px** (`text-[10px]` e `text-[11px]`) sono salite a 12.
Sotto quella soglia non si legge con gli occhiali da presbite. Verificato: a 375 e 390px
non taglia niente e non sborda niente; a 320px restano i tagli che c'erano **già prima**
— nessuno nuovo.

Il prezzo onesto: bersagli più grandi e scritte più grandi occupano più spazio. La
schermata Giornate passa da 1.657 a 1.892px, la Dashboard da 4.202 a 4.492. È il passo
successivo della revisione — un riquadro solo con l'interruttore Oggi/Mese/Anno al posto
dei tre riepiloghi impilati — a restituire quello spazio con gli interessi.

## Le copie automatiche (versione 72)

Il backup da scaricare va bene finché uno si ricorda di farlo. Quello che serviva era
una copia che si facesse da sola, e che ci fosse anche il giorno in cui uno si accorge
di aver combinato un guaio il giorno prima.

Adesso l'app tiene **tre copie complete a rotazione** nella cartella privata su
Firestore, in `artifacts/{appId}/users/{uid}/istantanee/{0,1,2}`. L'appuntamento è ogni
notte alle 2:00: quella nuova prende il posto di quella di tre notti fa, così sotto mano
restano sempre gli ultimi tre giorni.

**Il limite da dire in chiaro:** un'app che sta nel telefono non può svegliarsi alle due
di notte a telefono spento — nessuna app web può. L'appuntamento delle 2:00 è l'ora a
cui la copia *scade*, non l'ora in cui parte il telefono: lo scatto avviene la prima
volta che si riapre l'app dopo quell'ora (`controllaIstantanea`, chiamata all'accensione
del Cloud e a ogni ritorno sull'app). Chi apre l'app tutti i giorni ha tutti i giorni la
sua copia; chi non la apre per una settimana, al rientro ne trova una sola, fatta lì per
lì. E serve l'accesso con Google: senza Cloud non c'è nessun posto dove metterla.

Come è fatta:

- `datiDaSalvare()` è lo stesso pacchetto del backup da scaricare — movimenti, turni,
  scadenze, vetture, voci di costo fisso, impostazioni fiscali — così i due non possono
  divergere.
- `slotIstantanea(quando)` conta i giorni interi e fa il resto per tre: ogni notte tocca
  uno slot diverso, ogni tre notti si ricomincia.
- `ultimoScatto()` è l'ultimo appuntamento passato (oggi alle due se le due sono
  passate, ieri alle due se è ancora notte fonda). Si confronta con
  `taxi_ultima_istantanea` in `localStorage`: se la copia è più vecchia dell'appuntamento
  si scatta, altrimenti no.
- Due freni che contano: non si scatta se il Cloud non è acceso, e **non si scatta se
  movimenti e turni sono entrambi vuoti** — i dati dal Cloud arrivano qualche secondo
  dopo l'accesso, e senza quel freno la prima copia della giornata sarebbe un archivio
  vuoto sopra una copia buona. Per lo stesso motivo il controllo all'avvio parte sei
  secondi dopo l'accensione del Cloud.
- Se la scrittura non riesce (rete assente, Cloud lento) non si segna niente: la copia si
  rifà alla prossima apertura.
- Un documento Firestore non può superare il megabyte e tre anni di corse lo superano:
  il documento dell'istantanea tiene solo la scheda (quando, quanti movimenti, quanti
  turni, quanti pezzi) e il contenuto sta in `parti/{n}` da 600.000 caratteri l'uno.
  Se la copia nuova è più corta di quella vecchia i pezzi che avanzano vengono
  cancellati, altrimenti resterebbero lì a occupare posto e a sporcare la rilettura.

In `Cloud & Backup` c'è il riquadro **Copie automatiche**: le tre copie con data, ora e
quanti movimenti e turni contengono, la più recente segnata in verde, un `Ripristina`
per ciascuna e un `Fai una copia adesso` per chi non vuole aspettare la notte.
Il ripristino passa da `applicaBackup()`, lo stesso del file: **unisce**, non cancella —
quello che c'è resta, quello che manca torna, e i movimenti con lo stesso identificativo
tornano come erano nella copia.

## Turni & Corse

Due viste: **Giornate** e **Calendario**. Quella scelta resta: riaprendo l'app si torna
dov'eri, come per la scheda.

### Due schede, due cose

**Giornate** sono le corse; **Calendario** sono i turni. Fino alla versione 63 stavano
insieme e la scheda era lunga il doppio: il turno della giornata, il modulo per registrarlo
e il promemoria dei km si mescolavano all'elenco degli incassi.

#### Giornate — le corse

L'ordine segue quello che si fa:

1. il **giorno** con le frecce ‹ › — il comando che si usa ogni volta;
2. i due **riepiloghi** — incasso, corse, media a corsa; turni, ore, km e **quanto rende
   un'ora** (`€/h`: l'incasso del periodo diviso le ore dei turni). Segue il filtro metodo
   come il riquadro verde, così i due numeri parlano sempre della stessa selezione, e
   sparisce quando nel periodo non ci sono turni — senza ore non c'è niente da dividere;
3. **+ Nuova Corsa**, subito dopo i numeri che ha appena fatto crescere, con l'avviso della
   giornata di riposo quando quella data non accetta incassi;
4. il **pannello dei filtri**: metodo di pagamento, mese, «Azzera filtri» e la ripartizione
   per metodo;
5. il **registro**, in fondo: una riga per giornata, che si apre e mostra le corse di quel
   giorno, ognuna modificabile ed eliminabile sul posto.

La testata di ogni giornata riporta il turno — tipo, ore, km, e l'etichetta **SENZA KM**
quando mancano — ma solo come informazione: il turno si tocca nel calendario.

#### Calendario — i turni

In cima **+ Registra Turno** con il suo modulo, e il promemoria «N turni senza km» con
**Vai al primo**, che porta il calendario sul mese giusto, apre il pannello di quella
giornata e mette i km in modifica. Sotto la griglia del mese; toccando un giorno si apre il
pannello con i tipi di turno, le giornate non lavorate, il riquadro di modifica di ore e km,
«Sposta ad altro giorno», «Elimina» e «Apri nelle giornate».

Il modulo del turno e il riquadro di modifica sono due funzioni a sé (`moduloTurnoHTML`,
`bloccoTurnoHTML`) proprio perché servono da due punti diversi.

### Niente corse nelle giornate di riposo

Se il filtro giorno è su una giornata segnata come non lavorata — festivo, recupero festivo,
malattia, sciopero — il pulsante «+ Nuova Corsa» è spento e al suo posto compare la
spiegazione, con **Apri nel calendario** per andare a cambiare il tipo di giornata se quel
giorno hai lavorato davvero. Il modulo eventualmente già aperto si chiude.

Il blocco non sta solo nel pulsante: `addCorsa` controlla la **data scritta nel modulo**,
che può essere diversa da quella del filtro, e rifiuta il salvataggio dicendo quale tipo di
giornata è di mezzo. La via d'uscita è sempre la stessa — cambiare il tipo di giornata —
così non ci si trova con un incasso in un giorno che l'app conta come riposo.

Vale anche il contrario: segnando come non lavorata una giornata che ha già degli incassi,
l'app chiede conferma dicendo quanto c'è registrato. Le corse non vengono toccate.

### I numeri nelle caselle del calendario

Ogni giornata lavorata mostra le ore, l'incasso totale in verde e,
sotto, la quota incassata **a POS** in blu. Sono solo le entrate con metodo `POS`: una
spesa pagata col bancomat non c'entra e non viene contata. Sopra la griglia c'è il totale
POS del mese, e toccando un giorno il pannello ripete incasso e POS per esteso. Quando in
una giornata non c'è POS la riga semplicemente non compare.

Il POS è scritto **con i centesimi**, perché è il numero che si confronta con l'estratto
conto e lì i centesimi contano; il totale della giornata resta arrotondato, che è una
lettura a colpo d'occhio. Nella casella il POS non porta il simbolo dell'euro: con i
centesimi «120,00 €» non ci starebbe, e su un telefono stretto verrebbe tagliato a metà.
A dire quali sono i due numeri ci pensa la legenda sotto la griglia — **● incassato** in
verde, **● di cui a POS** in blu.

Gli incassi del mese vengono contati **una volta sola**, in un passaggio, invece di
rileggere tutto l'archivio in ogni casella: con qualche anno di corse alle spalle la
differenza si sente.

## Parco auto

Nella scheda **Parco Auto** si registrano le vetture avute, quella in uso e quelle future:
marca e modello, targa, anno, alimentazione, telaio, data e km e costo di acquisto, e
quando esce dal parco anche data, km e valore di realizzo (vendita, permuta, rottamazione,
incidente, fine leasing).

Da lì l'app calcola da sola, senza chiedere altri dati:

- **Km percorsi** — per le vetture uscite dai km dichiarati, per quella in uso dal
  contachilometri più alto registrato nei turni di quel periodo.
- **Valore perso** — costo di acquisto meno valore di realizzo. Per l'auto in uso il conto
  si fa solo se indichi quanto vale oggi, ed è segnalato come stima.
- **Spese del periodo** — prese dai movimenti già registrati, per data di possesso:
  carburante, manutenzione, lavaggio, assicurazione, bollo, pedaggi, multe. Restano fuori
  radio taxi, commercialista e ristoro, che ci sarebbero con qualsiasi vettura, e i costi
  fissi, dove sta il finanziamento della licenza. Fuori anche le rate di un eventuale
  finanziamento dell'auto: quanto è costata la vettura è già nel valore perso, e sommarci
  le rate la conterebbe due volte.
- **Costo al chilometro**, diviso fra la vettura in sé e le spese di gestione, con il
  confronto fra le auto già uscite, dalla più economica.

Due avvertenze incorporate: se due vetture risultano possedute negli stessi giorni l'app
lo segnala, perché le spese di quei giorni verrebbero contate su entrambe; e nei turni
l'avviso «contachilometri all'indietro» non compare più quando fra i due turni c'è
l'acquisto di un'auto nuova, dove ripartire da capo è normale.

## Scadenze ricorrenti

Revisione, bollo, RCA, verifica del tassametro: tornano sempre uguali a distanza regolare.
Nel riquadro «Aggiungi una scadenza» c'è la spunta **Scadenza ricorrente**, con la cadenza
da scegliere: ogni 3 mesi, 6 mesi, ogni anno, 2, 3, 5 o 10 anni.

Funziona in modo diverso dalle spese ricorrenti, e apposta:

- le **spese** ricorrenti generano davvero tanti movimenti, uno per ogni rata, perché ogni
  rata è un'uscita che deve entrare nei conti;
- le **scadenze** no. Tutto sta nel calendario dell'anno (qui sotto): lì compaiono le date
  che ogni scadenza tocca in quell'anno, e lì si spuntano.

Quando la scadenza è stata fatta — revisione passata, bollo pagato — si spunta e sparisce
dall'elenco. L'app **non sposta mai una data da sola**: una scadenza passata e non spuntata
deve restare lì e diventare rossa, altrimenti sparirebbe proprio quando serve vederla.

La data successiva si conta sempre dalla data di partenza, non da quella corretta il mese
prima: una scadenza del 31 resta del 31 anche dopo essere passata da febbraio. Se una
ricorrente è rimasta indietro di anni, «Fatta» salta avanti quanto serve invece di
proporre un'altra data già passata.

La cadenza è un campo in più sulla scadenza (`cadenza`): le scadenze scritte prima di
questa versione restano valide e semplicemente non ce l'hanno.

## Il calendario delle scadenze

Sopra l'elenco c'è il **Calendario dell'anno**: una riga per ogni data che le scadenze
toccano in quell'anno. L'INPS, che torna ogni 3 mesi, ci compare quattro volte; il bollo e
la revisione una volta. Con le frecce `‹ ›` si sfoglia avanti e indietro senza cambiare
l'anno di esercizio di tutta l'app: il **2027 c'è già**, con le stesse voci del 2026 alle
date corrispondenti, e a gennaio non c'è niente da ricopiare — c'è solo da verificarlo.

Ogni riga ha due comandi:

- il **quadratino verde** spunta quella data come fatta, **e la riga sparisce**: quello che
  serve avere davanti è quello che resta da fare. Le fatte non sono perse — l'intestazione
  dice «*N* fatte» ed è un pulsante che le rimette in vista (la scelta viene ricordata).
  Dietro le quinte la scadenza si rimette sulla prima data ancora da fare, senza saltare le
  rate arretrate: se spunti febbraio e maggio non l'hai pagato, la prossima è maggio, non
  agosto. Ritogliendo la spunta si torna indietro.
- la **casella della data** sposta *solo quella occorrenza*. L'INPS teorico cade il 16
  agosto ma quell'anno si paga il 20: si cambia lì, e la serie resta intatta — l'anno dopo
  riparte dal 16.
- **Elimina** toglie la scadenza intera, con tutte le sue date: la conferma lo dice.

Quello che cambia resta scritto sulla scadenza, sotto `occorrenze`, con la data teorica
come chiave: `{"2026-08-16": {"data": "2026-08-20"}}`. La prima data della serie è in
`ancora` e non si tocca più: tutte le altre si contano da lì, così una scadenza del 31
resta del 31 anche dopo essere passata da febbraio.

### Le scadenze segnate una volta sola

Le ricorrenti si ripresentano da sole. Quelle **non ricorrenti** no: se nel 2025 avevi la
tassa rifiuti e nel 2026 non c'è, il calendario mostra in fondo un riquadro giallo *«Nel
2025 avevi anche queste»* con la data già spostata avanti di un anno. Si spunta quello che
serve, si correggono le date e si tocca **Aggiungi le selezionate**. Il confronto è sul
nome, quindi una voce già rimessa a mano non viene riproposta due volte.

## Costi fissi: budget, non movimenti

I costi fissi non sono spese che si registrano: sono **quanto costa lavorare**, prima
ancora di uscire di casa. La licenza, il radio taxi, il commercialista, le assicurazioni.
In `Spese & Fisco` se ne tiene l'elenco — nome, importo, unità e periodo di validità — e
l'app ne ricava una **quota che matura ogni giorno**.

Il budget non scrive nessun movimento. Serve a una cosa sola: sapere quanto devi incassare
oggi perché la giornata sia davvero in attivo.

- **Mese** per una rata che arriva sempre uguale (il finanziamento della licenza): si
  divide per i giorni di quel mese, così febbraio e marzo tornano tutti e due alla rata
  intera.
- **Anno** per una cifra che ti aspetti in dodici mesi (6.500 € di carburante): si divide
  per i giorni dell'anno, 366 quando è bisestile.
- **Giorno** per un costo già ridotto a giornata (le polizze).
- **Dal** e **Al** dicono da quando a quando vale: una polizza che parte il 15 marzo non
  pesa a gennaio, e su marzo conta solo per i 17 giorni coperti. Vuoti, la voce vale
  sempre, anno dopo anno.

L'elenco è permanente: si compila una volta e non va riscritto ogni gennaio. Un elenco
vuoto arrivato dal Cloud non lo cancella.

A budget ci può stare anche una spesa che cambia da un mese all'altro, come il carburante:
si mette quello che si prevede di spendere in un anno, ogni giornata ne porta la sua quota
e il conguaglio dice a fine anno quanto ci si è presi. Quello che non è a budget l'app lo
spalma da sola, facendo la media di quello che è stato registrato nel mese. INPS e IRPEF
restano fuori: sono già stimate.

## Una sola voce «Carburante»

Nel **Registro Uscite** la tipologia si ricava da quello che viene prima del trattino o
della parentesi: «Manutenzione - Tagliando» diventa «Manutenzione». Col carburante non
bastava, perché negli anni l'hai scritto in modi diversi — «Carburante», «Carburante /
Diesel», «Diesel», «Carburante - Q8 corso Francia» — e nel menu delle tipologie comparivano
come voci separate, ognuna con il suo totale parziale.

Adesso `tipoSpesa` chiede prima a `categoriaBase`: se è carburante, la tipologia è
**«Carburante»** e basta. Nel menu fa una riga sola con il totale vero, e selezionandola il
filtro prende tutti i rifornimenti insieme, comunque siano scritti. Le altre categorie
continuano a dividersi per tipologia com'erano.

## Ogni spesa: cosa hai comprato, e come l'hai pagato

In **ogni categoria** le tipologie servono — un tagliando non è un treno di gomme — e
restano. Sotto, staccato da una riga e dall'etichetta **PER PAGAMENTO**, si aggiunge il
riepilogo di quanto è andato in contanti e quanto è passato dal conto (POS, fattura, app):

| Manutenzione (5) | 1.684,00 € |
| --- | --- |
| Gomme ×2 | 784,00 € |
| Tagliando ×2 | 600,00 € |
| Carrozzeria ×1 | 300,00 € |
| **per pagamento** | |
| POS / Fattura ×3 | 1.204,00 € |
| Contanti ×2 | 480,00 € |

La coda compare **solo se in quella categoria ci sono tutti e due i modi**: se è tutta in
contanti sarebbe la stessa cifra scritta una seconda volta, e non serve a niente.

L'unica categoria fatta diversamente è il **carburante**, che ha solo le due righe del
pagamento: lì le tipologie non distinguono niente (vedi qui sotto).

## Il carburante si divide per come l'hai pagato

Nel dettaglio delle **spese per categoria** — in Dashboard, nel riepilogo mensile e nel
Report — ogni categoria si apre nelle sue tipologie, cioè quello che viene dopo il trattino
o la parentesi. Per il carburante non funzionava: «Carburante / Diesel», «Carburante /
Diesel (Icad app)», «Carburante / Diesel (Fattura singola agip corso)», «Q8 fattura
236311km»… nove righe quasi uguali per dire la stessa cosa.

Il carburante fa eccezione e si divide in **due sole voci, per come è stato pagato**:

| | |
| --- | --- |
| Contanti | quello pagato al distributore di tasca |
| POS / Fattura | tutto il resto: POS, carta, fattura, app — quello che passa dal conto |

È `raggruppaCarburantePerPagamento`, che entra in gioco dentro `raggruppaPerTipologia`
quando le voci del gruppo sono di categoria `Carburante` (basta guardare la prima: un gruppo
contiene sempre una sola categoria di base). Una spesa **senza metodo di pagamento**
registrato finisce in «POS / Fattura», che è il comportamento della funzione
`famigliaMetodo` quando il campo è vuoto.

Le altre categorie restano divise per tipologia come prima: lì le diciture distinguono
davvero — un tagliando non è un treno di gomme.

## Le note sulle spese

Ogni spesa ha una **categoria** e, a parte, delle **note**. La categoria è quella che
decide tutto: la tipologia nei riepiloghi, il costo al chilometro delle vetture e
l'abbinamento con il budget. Le note sono testo libero — targa, fornitore, numero di
fattura, quello che serve — e non entrano in nessun conto: ci si può scrivere dentro
trattini, barre e punteggiatura senza che nulla cambi.

Nel registro compaiono sotto la categoria, in piccolo, e finiscono in una colonna a parte
del CSV per il commercialista. Scegliendo «Altro (scrivi tu)» compare un campo apposta per
il nome della spesa, che diventa la categoria.

I movimenti registrati con le versioni precedenti, dove la nota era attaccata alla
categoria (`Carburante - Q8 corso Francia`), restano come sono e continuano a funzionare:
l'abbinamento con il budget guarda la parte prima del trattino. Volendo si separano a mano,
riga per riga, con «Modifica».

## Spese ricorrenti

Nel modulo «Nuova Spesa» c'è **Spesa ricorrente**: si scrive la spesa una volta, si sceglie
ogni quanto torna — settimana, due settimane, mese, due, tre o sei mesi, anno — e fino a
quando, e l'app crea la serie. Prima di scrivere niente mostra quanti movimenti nascono,
da che data a che data e quanto fanno in tutto, e chiede conferma.

Sono movimenti veri, uno per ogni scadenza: si modificano e si eliminano come tutti gli
altri, e contano nei totali uno per uno. Nel registro portano il segno «ricorrente» e un
pulsante **Serie** che li toglie tutti insieme.

Le date si calcolano dalla prima, non a catena: una rata del 31 diventa il 28 (o il 29) a
febbraio e torna al 31 il mese dopo. Il limite è di 400 movimenti per serie.

Una serie creata in anticipo mette in archivio dei movimenti con data futura. Nei totali
dell'anno e nella stima delle tasse ci sono da subito; nel conguaglio invece no, perché
quei soldi dal conto non sono ancora usciti — il pannello lo dice, con quanti sono e quanto
valgono.

## Le spese vere e il conguaglio

Quando una spesa a budget esce davvero dal conto la si registra come una spesa qualsiasi,
nel giorno in cui è stata pagata. **Il conguaglio l'abbina alla voce dal nome**, non dal
prefisso, quindi vanno bene tutte e due le forme:

- `Carburante - Q8 corso Francia` — le spese che hanno già una categoria loro si registrano
  lì, così restano nel costo al chilometro delle vetture e nelle caselle fiscali;
- `Costi fissi - Finanziamento licenza` — le spese di sola gestione, che una categoria loro
  non ce l'hanno. Nel modulo «Nuova Spesa» compaiono in un gruppo a parte, così il
  movimento nasce già con il nome giusto.

Il **conguaglio** confronta le due cose voce per voce. La colonna del budget è quella
dell'**anno intero**, quello che hai ipotizzato: 6.500 € di carburante restano 6.500 € anche
a marzo. Sotto, in piccolo, quanto ne è maturato a oggi.

In cima, «a che punto sei»: una barra con quello che hai speso e una riga nera che segna a
che punto è l'anno. Barra più corta della riga vuol dire che sei sotto le previsioni, più
lunga che stai spendendo più in fretta di quanto avevi messo a budget. Nella tabella, una
voce che ha già speso più di quanto sia maturato ha il numero in rosso.

L'abbinamento fra movimento e voce si fa sul **nome**, e passa anche dalla categoria a cui
l'app riconduce la spesa: una voce di budget «Carburante» ritrova i movimenti scritti
«Carburante / Diesel - Q8» come quelli scritti «Carburante - Eni».

Una differenza non è per forza un errore: a metà anno è normale aver speso meno del budget
di tutto l'anno, e una polizza pagata in un colpo solo a gennaio risulta in anticipo. Se
invece una voce resta a zero mese dopo mese, quella spesa non è mai stata registrata. Il
conguaglio confronta i due numeri, non li corregge: nei totali dell'anno e nella stima delle
tasse conta solo quello che è stato speso davvero.

## Quanto costa una giornata

Il riepilogo giornaliero della Dashboard mette insieme le due cose:

- il **budget** di quella giornata;
- la **media delle spese fuori budget** del mese, perché un tagliando serve per tutto il
  mese, non solo per il giorno in cui l'hai pagato.

Da lì escono il **pareggio della giornata** — quanto bisogna incassare per coprire tutto —
e l'**incasso reale**, cioè quello che resta davvero. Sotto, la stessa quota calcolata sui
soli **giorni lavorati**: nei riposi le spese corrono lo stesso, ma non c'è nessun incasso
a coprirle.

Le spese fuori budget si conoscono solo fino a oggi, quindi in un mese ancora in corso se ne
fa la media sui giorni già passati: dividerle per trentuno le farebbe sembrare la metà di
quello che sono.

È una lettura, non un movimento: nei totali di giorno, mese e anno ogni spesa conta una
volta sola, e nel registro resta dov'era.

## Quanto è già del fisco

L'IRPEF **non** è un costo fisso: è una percentuale sull'utile, e a utile zero non se ne
paga. Metterla a budget sposterebbe il pareggio nel posto sbagliato — in una giornata
storta l'app addebiterebbe una tassa che non è dovuta. I contributi INPS **sul minimale**
invece sì: quelli si pagano anche stando fermi, e vanno a budget come il resto.

Perciò, sotto il pareggio, il riquadro della giornata spacca in due quello che c'è
**sopra**:

| | |
| --- | --- |
| Da mettere da parte | la fetta del margine che è già del fisco |
| Tuoi | quello che resta davvero |

La percentuale non è quella media dell'anno, è quella **marginale**: quanto costa in tasse
l'euro guadagnato in più, allo scaglione dove ti trovi. Si ricava chiedendo due volte la
stima delle tasse — una sull'utile dell'anno, una su mille euro in più — e guardando la
differenza. A metà anno l'utile registrato viene annualizzato, altrimenti lo scaglione
risulterebbe più basso del vero; se ci sono movimenti con data futura si tiene il più alto
fra la proiezione e il totale scritto, così non falsano il conto.

In `Cloud & Sync → Impostazioni Fiscali` c'è il campo **Accantonamento sul margine (%)**:
lasciato **vuoto** lo calcola l'app come sopra, scrivendoci un numero si usa quello. Nel
riquadro c'è sempre scritto quale dei due sta usando.

## Costi fissi scritti come movimenti (versioni precedenti)

Fino alla versione 36 l'app scriveva i costi fissi come movimenti veri, uno al mese o
addirittura uno al giorno. Quelle righe restano in archivio — per gli anni già passati sono
l'unica traccia di quelle spese — e nel registro compaiono raccolte in una riga sola, che
si apre con «Mostrali».

In `Cloud & Sync`, «Costi fissi scritti come movimenti» le elenca separando quelle generate
dall'app da quelle registrate a mano, e permette di togliere le prime. Con **Anno su cui
lavorare** si fa pulizia su un anno solo, senza toccare gli altri: per gli anni già chiusi
conviene lasciare tutto com'è. Attenzione: togliendole i totali di quell'anno calano e la
stima delle tasse cambia. Ha senso farlo solo registrando al loro posto i pagamenti veri.

## L'icona dell'app

Tutte le icone nascono da una sola immagine, `icona-sorgente.jpg`: il taxi bianco di tre
quarti davanti alla Mole, con la Mole e le montagne sullo sfondo.

L'immagine originale ha il quadrato con il bordo dorato e gli angoli arrotondati dentro una
cornice chiara. Le icone vere non li vogliono: iPhone e Android arrotondano da soli, e un
bordo disegnato dentro l'icona finisce tagliato male. Perciò lo strumento ritaglia il
quadrato (angolo 157,157, lato 709 pixel) e **stringe di un altro 5,5%** per buttare via
bordo e angoli: quello che resta riempie il quadrato da parte a parte.

Sopra il ritaglio lo strumento disegna il **baffo tricolore**: una lama curva
appoggiata in basso, appuntita alle due estremita' e divisa in tre parti uguali fra verde,
bianco e rosso. E' disegnata in frazioni del lato, non in pixel fissi, percio' viene uguale
a 512 come a 32. Le tre righe da toccare per spostarla o ingrossarla stanno nella funzione
`baffo`: `punta sinistra`, `punta destra`, `curva di sotto` e `curva di sopra`.

Da questo ritaglio escono sei file:

| File | Dove si vede |
| --- | --- |
| `icon-512.png`, `icon-192.png` | Android e schermata Home |
| `icon-512-maskable.png` | Android quando ritaglia l'icona a cerchio: l'auto sta nel 78% centrale, il contorno è la stessa immagine sfocata, così non si vede nessun bordo |
| `apple-touch-icon-180.png` | Schermata Home di iPhone e iPad |
| `favicon-32.png`, `favicon-16.png`, `favicon.ico` | Linguetta del browser |

Le due favicon sono **più strette sull'auto**: a 16 e 32 pixel l'inquadratura larga
diventerebbe una macchia verde, mentre così si riconosce almeno la sagoma bianca.

Per rifarle (serve `node` e Playwright installato):

```
node strumenti/icone.mjs
```

Per cambiare icona basta sostituire `icona-sorgente.jpg` con un'altra immagine quadrata e
ricontrollare in cima allo strumento le due righe `bordoX / bordoY / bordoLato` e `rientro`:
se la nuova immagine non ha cornice attorno, si mettono `0, 0, <lato>` e rientro `0`.

## Rifare il foglio di stile

La grafica sta **dentro `index.html`**, in un `<style>` in cima. Prima arrivava da
`cdn.tailwindcss.com`: su un telefono nuovo, o con la cache svuotata, se quel sito non
rispondeva l'app si apriva senza colori e senza colonne. Adesso non dipende da nessuno.

Il rovescio della medaglia: **una classe Tailwind nuova non funziona finché il foglio non
viene rifatto.** Se aggiungi una classe che prima non c'era — poniamo `bg-teal-200` — devi
rigenerare, altrimenti quella riga di CSS non esiste e non si vede niente.

```
npm install tailwindcss@3
npx tailwindcss -c tailwind.config.js -i tailwind.in.css -o /tmp/tw.css --minify
```

Poi si sostituisce il contenuto del `<style>` in cima a `index.html` con quello di
`/tmp/tw.css`. Tailwind legge `index.html`, trova le classi anche dentro le stringhe del
JavaScript e tiene solo quelle: ne esce una trentina di kilobyte invece dei due megabyte
del pacchetto intero.

## Gli orari del turno si vedono sempre

I turni predefiniti hanno gli orari **nel nome** — «L'una (13:00 - 1:00)» — ma
«Personalizzato» no: l'orario scelto a mano stava solo nei campi `inizio` e `fine` del
turno, e quando l'elenco dei turni è diventato la scheda Giornate quei due campi non li
mostrava più nessuno. Chi lavorava a orario libero non vedeva più a che ora aveva
attaccato.

Adesso il nome e gli orari si mostrano sempre separati: `nomeTurno` toglie la parentesi dal
nome e `orariTurno` prende gli orari dal turno registrato. Si legge **«Personalizzato ·
05:45 - 15:15 · 9.5 h»** e **«L'una · 13:00 - 01:00 · 12 h»** — senza ripetizioni, e con gli
orari veri anche quando sono stati corretti dopo averli salvati.

Vale nella testata di ogni giornata, nell'intestazione del pannello del calendario e nel
riquadro del turno.

## Verifica generale (versione 70)

Una passata di controllo su tutta l'app, con quattro bug veri trovati e sistemati e
un'ottimizzazione.

**Il ripristino da backup perdeva le impostazioni fiscali.** Il file le conteneva
(`impostazioniFiscali`), ma nessuno le rimetteva a posto: su un telefono nuovo aliquota
INPS, addizionali, soglia del forfettario e accantonamento tornavano ai valori di fabbrica
senza dire niente, e le stime delle tasse cambiavano di conseguenza. Ora vengono
ripristinate, validate una per una, e il messaggio finale lo dice.

**Benzina, GPL e metano finivano fra le «altre spese».** Il totale «Carburante» del Report e
della Dashboard usava un elenco di parole a parte che conosceva solo «carburante» e
«diesel», mentre il dettaglio per categoria usava `categoriaBase`, che conosce anche
benzina, GPL e metano: i due numeri non tornavano. Adesso decide `categoriaBase` in
tutti e due i posti.

**L'accantonamento impazziva a gennaio.** La proiezione dell'utile annualizzava i giorni
trascorsi: il 3 gennaio con 500 € di utile diceva 60.833 € e mandava l'aliquota marginale al
50,6%. Ora nei primi due mesi si appoggia all'**utile vero dell'anno prima**, e se non c'è
un anno prima non moltiplica mai per più di dodici.

**Due turni nello stesso giorno** — l'app li permette, chiedendo conferma — comparivano come
uno solo nel registro mentre ore e km li contavano entrambi. Adesso la testata della
giornata li somma («2 turni · 12.0 h»), l'etichetta *senza km* guarda tutti i turni del
giorno, e il pannello del calendario avverte che ce n'è più di uno.

**La Dashboard si ridisegna in un terzo del tempo.** Il grafico del mese chiamava
`aggrega()` una volta per colonna — trentuno riletture complete di movimenti e turni, con
tanto di ordinamenti e raggruppamenti per categoria — e quello dell'anno altre dodici. Ora
c'è `totaliPerChiave`, che fa un giro solo e raccoglie per giorno o per mese. Su un archivio
di prova da tre anni (10.656 corse, 1.008 turni) il ridisegno passa da **34 a 13
millisecondi**, e `serieMensile` da 10 a 1.

## Pubblicare un aggiornamento

Due numeri da aumentare insieme a ogni modifica:

- `VERSIONE` in `sw.js` (`taximanager-v44` → `taximanager-v45`): è da qui che il telefono
  capisce che deve riscaricare i file;
- `VERSIONE_APP` in `index.html`: è il numero mostrato nella barra laterale e in
  `Cloud & Sync`, e serve a vedere in un colpo d'occhio quale copia sta girando davvero
  sul dispositivo.

Quando la nuova versione è pronta l'app lo dice, e in `Cloud & Sync` c'è **Aggiorna
adesso**: chiede al telefono di ricontrollare e mette in uso la copia nuova senza chiudere
l'app. Il controllo viene chiesto anche a ogni ritorno sull'app, perché sull'icona in
schermata Home iOS lo farebbe di rado per conto suo.

Se il numero nella barra laterale non è quello che ti aspetti, il telefono sta usando una
copia vecchia tenuta in cache: quello è il primo posto dove guardare quando «le modifiche
non si vedono».
