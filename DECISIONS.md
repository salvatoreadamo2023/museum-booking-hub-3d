# Scelte progettuali – Museum Booking Hub 3D

Principali scelte fatte durante lo sviluppo di Museum Booking Hub 3D e le relative motivazioni.

## 1. Organizzazione dell'applicazione

Ho scelto di separare il backend dal frontend per una questione di pulizia e separazione della parte visiva rispetto a quella dell'estrapolazione e manipolazione dati.
Il backend è stato realizzato con Spring Boot, gestisce i dati e le regole dell'applicazione attraverso API REST, mentre Vue si occupa dell'interfaccia utilizzata dai visitatori e dagli amministratori.
Lato backend le API, ad esempio, possono essere provate anche senza avviare il frontend, utilizzando Swagger.

Nel backend ho suddiviso la struttura a livelli:

- **Controller:** ricevono le richieste e gestiscono gli endpoint.
- **Service:** contengono le regole applicative e le operazioni principali.
- **Repository:** gestiscono l'accesso al database.

Ho utilizzato inoltre i DTO per separare i dati scambiati attraverso le API dalle entità salvate nel database. In questo modo, ad esempio, le informazioni riservate degli utenti non vengono restituite nelle risposte.

Per il database ho scelto MySQL, avviato tramite Docker Compose. I test utilizzano invece H2 in memoria, così possono essere eseguiti senza dover utilizzare il database principale.

## 2. Gestione delle prenotazioni

Una delle decisioni più importanti riguarda la gestione dei posti.

Ogni posto prenotato viene registrato separatamente nella tabella `reservation_seats`. Sul database è presente un vincolo UNIQUE che impedisce di assegnare lo stesso posto allo stesso itinerario, nella stessa data e fascia oraria.

Questo evita un problema che potrebbe verificarsi con due visitatori che selezionano contemporaneamente lo stesso posto. Un semplice controllo nel codice non sarebbe sufficiente: entrambe le richieste potrebbero verificare che il posto sia libero prima che una delle due completi la prenotazione.

Il vincolo sul database garantisce invece che una sola richiesta possa completare l'operazione. L'altra viene gestita come conflitto e restituisce una risposta HTTP 409. Ho previsto anche un test con prenotazioni simultanee per verificare questo comportamento.

Altre scelte relative ai dati sono:

- **Prezzo della prenotazione:** il prezzo applicato viene salvato insieme al posto prenotato. In questo modo, una modifica successiva al prezzo dell'itinerario non altera gli importi delle prenotazioni già effettuate.
- **Tariffe:** sono gestite attraverso una tabella dedicata. Le tariffe iniziali sono Intero e Under 16, con riduzione del 50%.
- **Regola della tariffa Under 16:** la prenotazione resta completamente libera. Il visitatore può scegliere la tariffa Under 16 senza indicare data di nascita, documenti o autocertificazioni, e il backend non fa controlli anagrafici. L'eventuale verifica dell'età è lasciata al personale all'ingresso: se il visitatore non ha diritto alla riduzione, può essere richiesto il pagamento della differenza. È una scelta organizzativa, per non chiedere dati personali che il sistema non ha bisogno di conservare. La regola è indicata nella pagina degli itinerari, nella sala 3D quando si sceglie la tariffa Under 16 e nella ricevuta PDF delle prenotazioni che la contengono. Il calcolo dei prezzi non è cambiato.
- **Fasce orarie:** ogni itinerario può avere più fasce orarie e una capienza compresa tra 1 e 20 posti.
- **Disponibilità:** i posti liberi vengono ricavati dalle prenotazioni presenti, evitando di mantenere un contatore separato che potrebbe non essere aggiornato correttamente.

## 3. Regole applicative

Le regole principali sono gestite nel backend, in modo che non dipendano soltanto dai controlli presenti nell'interfaccia.

In particolare:

- una prenotazione può essere effettuata soltanto per una visita futura;
- lo stesso posto non può comparire più volte nella stessa prenotazione;
- il visitatore può annullare la prenotazione fino a un'ora prima della visita;
- l'amministratore può intervenire sulle prenotazioni anche oltre questo limite;
- il feedback può essere inserito soltanto dopo aver effettuato la visita, uno per ogni visita: un vincolo UNIQUE sul database impedisce di salvarne due anche con due richieste simultanee;
- quando l'amministratore aggiunge posti a una prenotazione, quelli nuovi vengono calcolati alla tariffa intera;
- se un posto non è più disponibile nella nuova fascia oraria, viene individuato un altro posto libero.

Ho previsto anche alcuni controlli per evitare operazioni che potrebbero compromettere la gestione del sistema. Ad esempio, un itinerario con prenotazioni associate non può essere eliminato. Inoltre, l'amministratore non può modificare il proprio ruolo o il proprio stato, né eliminare il proprio account.

## 4. Sicurezza e gestione delle sessioni

Per l'autenticazione ho scelto JWT, conservando i token in cookie HttpOnly anziché nel localStorage del browser.

Il vantaggio principale è che JavaScript non può leggere direttamente un cookie HttpOnly. Questo riduce il rischio di furto del token attraverso script iniettati nella pagina. Ho inoltre configurato `SameSite=Strict`, che limita l'invio dei cookie nelle richieste provenienti da altri siti e contribuisce alla protezione contro gli attacchi CSRF.

Un altro aspetto importante riguarda la durata e la revoca delle sessioni.

Un JWT, considerato da solo, rimane valido fino alla propria scadenza. Per questo ho previsto una gestione delle sessioni anche nel database:

- il token di accesso ha una durata di 15 minuti;
- la sessione ha una durata di 7 giorni;
- il logout revoca la sessione;
- ruolo e stato dell'utente vengono verificati durante le richieste.

In questo modo, la sospensione di un account o la revoca della sessione producono effetto senza dover attendere la scadenza naturale del token.

### Protezione dai tentativi ripetuti

Ho introdotto limiti per contrastare i tentativi ripetuti di accesso e le registrazioni automatiche:

- massimo 5 errori di login per email dallo stesso IP;
- massimo 30 errori di login per IP ogni 15 minuti;
- massimo 20 registrazioni per IP ogni ora.

La gestione dei tentativi tiene conto anche delle richieste concorrenti: il controllo e la registrazione del tentativo avvengono in modo sincronizzato, prima della verifica della password con BCrypt.

Per gli indirizzi IPv6 vengono raggruppati gli indirizzi appartenenti allo stesso blocco `/64`, così da rendere meno efficace il cambio continuo dell'indirizzo all'interno della stessa rete.

Ho previsto anche un controllo sull'intestazione `X-Forwarded-For`: viene considerata soltanto quando la richiesta proviene dal proxy locale configurato. In caso contrario, un client potrebbe dichiarare un indirizzo IP diverso dal proprio.

I contatori sono conservati in memoria e hanno un numero massimo di voci. Questa soluzione è sufficiente per l'attuale configurazione a singola istanza. In un ambiente con più istanze sarebbe necessario utilizzare un archivio condiviso, ad esempio Redis.

### Altre misure

- Le password vengono salvate utilizzando BCrypt. Poiché BCrypt considera solo i primi 72 byte, la lunghezza viene controllata in byte e non in caratteri: una password con molte lettere accentate viene rifiutata invece di essere troncata.
- I segreti e le credenziali sono configurati tramite `.env`, che non viene inserito nel repository.
- Gli errori vengono gestiti attraverso `GlobalExceptionHandler`, che restituisce risposte JSON con codice HTTP e messaggio in italiano, mantenendo un formato uniforme per il frontend.

## 5. Scelte del frontend

Per il frontend ho utilizzato Vue 3, organizzando le pagine in base alle funzionalità del visitatore e dell'amministratore.

Alcune scelte hanno riguardato soprattutto la gestione delle richieste e la navigazione:

- **Comunicazione con il backend:** tutte le richieste passano attraverso un'unica istanza Axios (`api.js`), che gestisce anche l'invio dei cookie.
- **Rinnovo della sessione:** quando una richiesta riceve una risposta 401, il frontend prova a rinnovare la sessione e ripete la richiesta. Se più richieste richiedono contemporaneamente il rinnovo, viene condivisa la stessa operazione.
- **Navigazione:** le pagine vengono caricate quando necessario e il router controlla il ruolo dell'utente prima di consentire l'accesso alle relative sezioni. La verifica dei permessi rimane comunque responsabilità del backend.
- **Paginazione:** le liste di prenotazioni, utenti, itinerari e feedback utilizzano la paginazione lato server. Il composable `usePaginazione` gestisce inoltre le risposte in modo da evitare che risultati di richieste precedenti sovrascrivano quelli più recenti.
- **Export in Excel:** il file dei KPI e quello delle prenotazioni vengono creati direttamente nel browser con la libreria `write-excel-file`, scaricata solo quando si preme "Esporta". Non è stato necessario aggiungere API: per le prenotazioni il frontend richiede tutte le pagine del registro (100 righe alla volta, il massimo consentito) e scarta eventuali doppioni. Importi e date sono salvati come numeri e date veri, così in Excel si possono sommare, filtrare e ordinare.
- **QR code nella ricevuta:** la ricevuta PDF contiene un QR code vero, generato con la libreria `qrcode` e leggibile da qualsiasi app. Contiene soltanto il codice della prenotazione (es. `MBH-6436`), nessun dato personale. È disegnato come vettore direttamente nel PDF, quindi resta nitido anche in stampa. Il sistema di lettura agli ingressi non fa parte del progetto: il QR serve a ritrovare velocemente la prenotazione. Come sviluppo successivo il QR potrebbe aprire la ricevuta o la pagina della prenotazione, con accesso protetto da login: servirebbe però il sito pubblicato online e un'API che produca la ricevuta lato server.
- **Recupero della ricevuta:** l'amministratore può ristampare dal registro la stessa ricevuta PDF del visitatore, anche per le prenotazioni annullate. Insieme alla reimpostazione della password dalla gestione utenti, copre i casi in cui il visitatore perde qualcosa.

## 6. Sviluppo della sala 3D

Per la sala virtuale ho utilizzato direttamente Three.js, mantenendo la gestione della scena in un modulo separato dal resto dell'applicazione.

Ho cercato di limitare il consumo di risorse del browser attraverso alcune scelte:

- i modelli degli avatar vengono caricati una sola volta;
- il codice relativo a Three.js viene caricato soltanto quando si accede alla sala;
- quando si esce dalla pagina vengono liberate le risorse utilizzate dalla scena;
- i modelli 3D vengono scaricati tutti insieme e il precaricamento parte già quando si sceglie la fascia oraria;
- gli shader vengono compilati prima di mostrare la sala, nella stessa variante usata per il disegno con il bagliore: così al primo fotogramma non c'è il blocco di alcuni secondi che si notava all'apertura. Durante l'attesa viene mostrato un piccolo cristallo animato.

La sala permette di esplorare l'ambiente, interagire con gli elementi presenti e selezionare i posti attraverso gli avatar trasparenti. Le teche dei reperti sono anch'esse interattive e mostrano una scheda informativa.

Per i grafici amministrativi ho utilizzato Chart.js, mantenendo una configurazione comune per font e colori, così da rendere coerente la visualizzazione dei dati.

## 7. Monitoraggio e interfaccia

Ho inserito una pagina dedicata alle prestazioni del sistema, collegando alcune informazioni della JVM ai tempi di risposta delle API.

Vengono mostrati CPU, memoria, thread e informazioni sul garbage collector, insieme ai tempi delle richieste misurati attraverso un filtro del backend.

I dati vengono aggiornati ogni 5 secondi. L'aggiornamento si interrompe quando la scheda del browser non è visibile, evitando richieste non necessarie.

Questa parte è stata sviluppata anche come collegamento agli argomenti di Architettura dei calcolatori.

Per l'interfaccia ho cercato di mantenere una buona leggibilità: ho aumentato la dimensione del testo, reso più visibili i contrasti e utilizzato riquadri chiari per gli elementi con effetto vetro. Il layout è stato adattato anche alla visualizzazione su tablet e smartphone.

## 8. Configurazione per la produzione

Nel progetto è presente una configurazione di esempio per Nginx, pensata per gestire il frontend e fare da proxy verso le API.

La configurazione prevede HTTPS, intestazioni di sicurezza e limiti per IP sulle richieste di login e registrazione.

L'utilizzo dello stesso dominio per frontend e backend permette di semplificare la gestione dei cookie e delle richieste tra le due parti.

Il backend ha inoltre un profilo `prod` (`application-prod.yml`), attivabile con `SPRING_PROFILES_ACTIVE=prod`: riduce il dettaglio dei log, invia i cookie solo su HTTPS, disattiva Swagger e mette il backend in ascolto solo sulla macchina locale, così le richieste passano necessariamente da Nginx e dai suoi limiti.

### Migrazioni del database con Flyway

Lo schema del database è gestito con Flyway e non più con l'aggiornamento automatico di Hibernate (`ddl-auto: update`), che in produzione può applicare modifiche non controllate. Hibernate ora è impostato su `validate`: all'avvio controlla che le tabelle corrispondano alle entity e, se non è così, il backend non parte invece di modificare lo schema.

- **Migrazione iniziale:** `V1__schema_iniziale.sql` (in `museum-backend/src/main/resources/db/migration`) riproduce esattamente lo schema che Hibernate aveva creato, compresi tipi, vincoli e nomi dei vincoli. L'ho verificato su un MySQL 8 di prova, ricostruendo lo schema come si era formato nella storia del progetto e confrontandolo con quello creato da V1: le due versioni sono identiche.
- **Primo avvio su database vuoto:** Flyway esegue V1 e crea le tabelle; poi l'applicazione inserisce le tariffe e l'amministratore come prima.
- **Database già esistente:** V1 non deve essere eseguito, perché le tabelle ci sono già. Se Flyway trova un database con tabelle ma senza la propria tabella di storico, si ferma con un errore e non modifica niente. Per il passaggio si fa una sola volta la "baseline": dopo il backup e il controllo dello schema (`scripts-db/verifica-schema.sql`, da confrontare con `scripts-db/schema-atteso.txt`), si avvia il backend con `FLYWAY_BASELINE=true`. Flyway registra il database come già alla versione 1, senza toccare tabelle e dati, poi la variabile va rimossa. La baseline automatica non è attiva di default proprio per non segnare come "a posto" un database diverso da quello atteso.
- **Modifiche future:** ogni cambiamento allo schema va in un nuovo file (`V2__...`, `V3__...`); i file già applicati non si modificano, altrimenti Flyway segnala la differenza e blocca l'avvio. Il comando `clean`, che cancellerebbe tutto, è disattivato.
- **Test:** i test automatici usano H2 in memoria, che non accetta la sintassi MySQL di V1 (tipi `enum`, `ENGINE`); per questo nei test Flyway è spento e lo schema lo crea Hibernate dalle entity, come prima. V1 è stata provata su MySQL 8.

Restano possibili miglioramenti per un ambiente reale: connessione cifrata (TLS) verso un database remoto e un archivio condiviso, come Redis, per i limiti dei tentativi con più istanze.

Si tratta di una configurazione di riferimento per un possibile deployment, non di un servizio già distribuito in produzione.

## 9. Il mio contributo

Durante il project work mi sono occupato dell'analisi del processo del museo e della sua rappresentazione attraverso diagrammi, tra cui casi d'uso, flussi, modello ER, classi e architettura.

Ho organizzato lo sviluppo in fasi, definendo le funzionalità da realizzare e verificando progressivamente i risultati.

Mi sono occupato inoltre delle scelte relative alle funzionalità, alle regole applicative e all'interfaccia, delle prove sui diversi percorsi e della revisione delle parti che presentavano problemi.

## 10. Utilizzo dell'intelligenza artificiale e verifica

Durante lo sviluppo ho utilizzato Claude Code come strumento di supporto, soprattutto per la consultazione della documentazione, la realizzazione di alcune parti del frontend e l'utilizzo delle librerie per la grafica 3D.

L'IA è stata utilizzata inoltre per la fase di ricerca di possibili bug applicativi.

## 11. Verifica e test

1. **Test automatici:** esecuzione della suite del backend con `mvnw test`, prima di procedere con i commit. I test verificano regole applicative, permessi, concorrenza e sicurezza (disponibili screenshot).
2. **Verifica delle API:** utilizzo di Swagger per provare le operazioni principali e controllare anche le risposte di errore, come 400, 401, 403, 409 e 429.
3. **Prove nel browser:** verifica dei percorsi del visitatore e dell'amministratore, anche su dimensioni ridotte dello schermo.
4. **Build frontend:** esecuzione di `npm run build` per verificare la corretta compilazione dell'applicazione.
5. **Revisioni del codice:** confronto con una seconda revisione tecnica, che ha permesso di individuare ulteriori aspetti da migliorare. Tra le correzioni effettuate ci sono la gestione atomica dei limiti di login, il raggruppamento degli indirizzi IPv6, il controllo dei proxy fidati e la validazione della lunghezza delle password.
6. **Controllo dei problemi:** analisi e correzione dei bug individuati durante le verifiche delle singole fasi.
7. **Gestione delle credenziali:** verifica che il file `.env` e i relativi segreti non venissero inseriti nel repository.
8. **Integrazione continua:** il workflow GitHub Actions `.github/workflows/ci.yml` parte a ogni push e pull request verso `main`. Esegue i test Maven del backend con Java 17 e la build di produzione del frontend con Node.js 22. Non usa password né segreti: i test girano su H2 in memoria, quindi non serve un database MySQL.

## 12. Problematiche risolte

Durante lo sviluppo e le verifiche sono emersi alcuni problemi. Riporto i principali e il modo in cui li ho risolti.

- **Stesso posto prenotato da due visitatori nello stesso momento.** Un controllo nel codice non bastava, perché due richieste parallele potevano superarlo entrambe. Ho aggiunto un vincolo UNIQUE sulla tabella dei posti prenotati: il database accetta una sola prenotazione e l'altra riceve un errore 409.
- **Feedback doppio con due invii simultanei.** Lo stesso problema si presentava con i feedback. L'ho risolto collegando ogni feedback a una prenotazione, con un vincolo UNIQUE, e ho verificato il comportamento con un test con due richieste parallele.
- **Errori del database interpretati male.** All'inizio qualsiasi errore di integrità veniva mostrato come "posto già occupato". Ora il backend controlla quale vincolo è stato violato e risponde 409 solo nel caso giusto; negli altri casi l'errore non viene nascosto.
- **Password troncate da BCrypt.** BCrypt considera solo i primi 72 byte, quindi password lunghe con lettere accentate venivano accorciate senza avvisare. Ho aggiunto un controllo sulla lunghezza in byte, sia nella registrazione sia nella creazione dell'amministratore.
- **Limiti dei tentativi di login aggirabili.** Con molte richieste in parallelo i limiti potevano essere superati, e con IPv6 bastava cambiare indirizzo. Ho reso atomico il conteggio dei tentativi, ho raggruppato gli indirizzi IPv6 per blocco /64 e ho accettato `X-Forwarded-For` solo dal proxy locale.
- **Pagina bianca all'avvio con configurazione errata.** Se l'indirizzo del backend non era impostato, il frontend riceveva una pagina HTML e la scambiava per un utente collegato. Ora la sessione viene accettata solo se la risposta contiene davvero un utente.
- **Attesa di 4-5 secondi all'apertura della sala 3D.** Gli shader venivano compilati in anticipo, ma in una variante diversa da quella usata per il disegno con il bagliore, quindi al primo fotogramma la pagina si bloccava. Li ho compilati nella variante corretta, ho scaricato i modelli in parallelo e avviato il precaricamento già alla scelta della fascia oraria. Durante l'attesa viene mostrato un piccolo cristallo animato.
- **Capienza e posti nella sala 3D.** Con capienze molto alte la sala risultava poco leggibile. Ho fissato la capienza massima a 20 posti per fascia oraria, con un controllo sia nel backend sia nel frontend.
- **Problemi di leggibilità dell'interfaccia.** Durante le prove ho corretto testi troppo piccoli, la fascia oraria selezionata che diventava illeggibile al passaggio del mouse e la tabella del registro che usciva dallo schermo con indirizzi email lunghi.