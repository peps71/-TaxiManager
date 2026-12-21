# Bot Telegram → Gmail

Un bot Telegram tuo che raccoglie i messaggi di lavoro e te li manda in **Gmail**, così
l'agente `segretario-messaggi` li legge insieme alla posta (quando il connettore Gmail è
collegato). Non c'entra con l'app TaxiManager: non tocca i suoi dati né Firebase.

## Come si usa, una volta pronto

- **Inoltri** al bot i messaggi dei clienti da Telegram: tieni premuto → Inoltra → il bot.
  Anche tanti insieme.
- **WhatsApp**: chat → nome del contatto → *Esporta chat* → *Senza media* → Telegram → il
  bot. Lo `.zip` arriva in Gmail come allegato.
- **Foto e schermate**, **posizioni**, **contatti**, **note vocali**: mandali al bot come a
  una persona.
- Entro un minuto arriva in Gmail una mail **a te stesso** con oggetto
  `[Telegram] N messaggi — …`, e il bot ti risponde «Inoltrati N messaggi in Gmail».
  Nella mail le righe che scrive il bot cominciano con `—`, quelle scritte da altri con `>`.
- Se un cliente scrive direttamente al bot, il messaggio arriva lo stesso, segnato «NON è
  il tassista», ma senza allegati e al massimo 20 al giorno (così uno sconosciuto non ti
  consuma le mail del giorno). Il bot **non gli risponde**, a meno che tu imposti una frase
  fissa (`RISPOSTA_AUTOMATICA`, sotto).

## Dove gira e perché

In **Google Apps Script**, nel tuo account Google: gratis, sempre acceso, niente server da
pagare. La chiave del bot sta solo lì, nelle «Proprietà script», mai nel repository né in
Claude. Il codice è [`Codice.gs`](Codice.gs), i permessi stanno in
[`appsscript.json`](appsscript.json): **solo spedire mail**, non leggere la tua posta. Ogni minuto chiede a Telegram i messaggi nuovi
(Telegram li tiene da parte per 24 ore) e li manda in una mail sola.

## Prepararlo (una volta, meglio dal Mac: dieci minuti)

### 1. Crea il bot su Telegram

1. Su Telegram cerca **@BotFather** (quello con la spunta blu) e scrivigli `/newbot`.
2. Nome: per esempio `Taxi messaggi`. Nome utente: deve finire con `bot`, per esempio
   `taxi_mario_messaggi_bot` (scegline uno che nessuno indovini).
3. BotFather ti risponde con una **chiave** lunga, tipo `123456789:AAE…`. È la password del
   bot: **non mandarla a nessuno, nemmeno a Claude in chat**.
4. Sempre a BotFather: `/setjoingroups` → il tuo bot → **Disable**. Così nessuno può
   infilarlo in un gruppo di sconosciuti (si riattiva se un giorno serve il gruppo della
   cooperativa).

### 2. Crea lo script su Google

1. Vai su <https://script.google.com> con il tuo account Google → **Nuovo progetto**.
2. In alto rinomina il progetto «Bot Telegram taxi».
3. Cancella tutto quello che c'è in `Codice.gs` e incolla il contenuto di
   [`Codice.gs`](Codice.gs) di questa cartella. Salva (icona del dischetto).
4. A sinistra **⚙ Impostazioni progetto**:
   - spunta **«Mostra il file manifest "appsscript.json" nell'editor»**;
   - in fondo, **Proprietà script → Aggiungi proprietà**: nome `TOKEN`, valore la chiave di
     BotFather. Salva.
5. Torna all'editor: compare `appsscript.json`. Sostituisci tutto il suo contenuto con quello
   di [`appsscript.json`](appsscript.json) di questa cartella e salva. Fissa il fuso di
   Torino e limita i permessi a quattro: chiamare Telegram, spedire mail, l'avviso ogni
   minuto, sapere il tuo indirizzo per mandarti la mail.

Incolla solo il codice preso **da questo repository**, mai una versione mandata da altri:
uno script modificato potrebbe fare cose diverse con gli stessi permessi.

### 3. Accendilo

1. Torna all'editor (icona `< >`), nel menu a tendina in alto scegli la funzione
   **`prepara`** e premi **Esegui**.
2. Google chiede le autorizzazioni: *Rivedi autorizzazioni* → il tuo account → *Avanzate* →
   *Vai a Bot Telegram taxi (non sicuro)*. Controlla che l'elenco sia **solo** «collegarsi a
   servizi esterni», «inviare email a tuo nome», «eseguire quando non sei presente» e «vedere
   il tuo indirizzo email»: se compare «leggere, scrivere, eliminare la posta di Gmail», il
   manifesto non è stato incollato, fermati. Poi *Consenti*. «Non sicuro» vuol dire solo che
   lo script l'hai scritto tu e Google non l'ha controllato.
3. Nel registro in basso compare `Pronto: @nome_del_bot` e un **link**
   `https://t.me/nome_del_bot?start=…`. Aprilo sull'iPhone (mandatelo per mail o copialo) e
   premi **Avvia**: il bot risponde «sei il proprietario». Il codice nel link vale una volta
   sola: un `/start` scritto da altri non serve a niente.

Fatto. Prova a inoltrargli un messaggio e guarda Gmail dopo un minuto.

## Le altre funzioni (dal menu a tendina dell'editor)

| Funzione | A cosa serve |
| --- | --- |
| `stato` | dice chi è il proprietario, se il controllo ogni minuto è acceso, l'ultimo inoltro |
| `ferma` | spegne il bot (i messaggi restano su Telegram 24 ore) |
| `prepara` | lo riaccende; si può rieseguire senza danni |

## Impostazioni facoltative (Proprietà script)

| Nome | Cosa fa |
| --- | --- |
| `RISPOSTA_AUTOMATICA` | Frase fissa mandata a **chi non è il tassista** quando scrive al bot (una volta al giorno per persona), per esempio «Messaggio ricevuto, la richiamo appena posso.» Vuota = nessuna risposta |
| `PROPRIETARIO` | Lo scrive il bot quando apri il link. Per cambiare proprietario cancellala, riesegui `prepara` e apri il link nuovo |
| `GRUPPI` | Numeri dei gruppi da leggere, separati da virgola (per esempio `-1001234567890`). Vuota = i gruppi si ignorano |

Con `RISPOSTA_AUTOMATICA` il bot risponde anche a chi l'ha trovato per caso, e gli fa sapere
che è attivo: mettila solo se dai davvero il bot ai clienti.

Il bot si può aggiungere a un **gruppo** (per esempio quello della cooperativa): riattiva
`/setjoingroups` e aggiungilo: al primo messaggio nel gruppo il bot ti scrive in privato il
numero del gruppo, da mettere in `GRUPPI`. Di serie Telegram gli fa vedere solo i comandi; per fargli
leggere tutto: BotFather → `/mybots` → il bot → *Bot Settings* → *Group Privacy* → *Turn
off*. Pensaci prima: in Gmail finirebbe ogni messaggio del gruppo.

## Se la chiave è scappata

Se l'hai mandata a qualcuno, incollata in chat o vista in una mail: BotFather → `/revoke` →
il bot. Ti dà una chiave nuova: mettila in `TOKEN` al posto della vecchia. La vecchia smette
subito di funzionare. Il bot fa di tutto per non scriverla mai (nemmeno negli errori), ma le
mail di Google «Summary of failures» sullo script tienile per te.

## Limiti da sapere

- **Gmail**: un account normale manda al massimo 100 mail al giorno da uno script. Il bot ne
  manda una per minuto *solo se* ci sono messaggi, e i messaggi dello stesso minuto vanno
  tutti nella stessa mail (al massimo 30; gli altri al minuto dopo). Se la quota finisce, il
  bot riprova ogni minuto e ti avvisa su Telegram al massimo una volta l'ora; i messaggi
  aspettano su Telegram fino a 24 ore. `stato` dice quante mail restano oggi.
- **Tempo di calcolo**: Google concede agli avvisi a tempo 90 minuti al giorno; un giro senza
  messaggi dura meno di un secondo, quindi ci si sta larghi.
- **File**: fino a 20 MB l'uno e circa 22 MB per mail; oltre, la mail dice di aprirlo su
  Telegram. I tipi che Gmail rifiuta (`.exe`, `.apk`, `.js`…) non si scaricano. Se Gmail
  rifiuta comunque gli allegati, la mail parte senza e dice quali aprire su Telegram.
- **Le note vocali** arrivano come file `.ogg`: Claude non le ascolta.
- **Le chat Telegram con i clienti non le legge da solo**: legge solo quello che gli inoltri o
  che gli scrivono. Telegram non permette a un bot di leggere le tue chat private.
- Nella mail c'è il testo dei clienti: è un dato, non un ordine. Lo dice anche la prima riga
  della mail, e l'agente lo tratta così.

## Le prove

`node prove/testBotTelegram.mjs` fa girare `Codice.gs` con Telegram, Gmail e Google finti
(70 controlli): permessi minimi, proprietario solo col link, inoltri raggruppati, offset che
avanza solo a mail spedita, allegati rifiutati che non bloccano la coda, risposte che non si
ripetono con Gmail guasto, finte intestazioni e nomi di file storti, estranei senza allegati
e con il tetto, gruppi scelti, file troppo grandi, la chiave mai negli errori di rete.
