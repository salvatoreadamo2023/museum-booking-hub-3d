# Museum Booking Hub 3D

Museum Booking Hub 3D è un'applicazione web per la gestione delle visite e delle prenotazioni di un museo.

Il progetto nasce con l'obiettivo di digitalizzare un processo che tradizionalmente viene gestito tramite telefono, e-mail o registri cartacei, rendendolo più semplice sia per i visitatori sia per il personale.

La particolarità dell'applicazione è la presenza di una sala virtuale 3D, che permette al visitatore di esplorare l'ambiente durante la fase di prenotazione e interagire con gli elementi della scena per selezionare il proprio posto.

Il progetto è stato realizzato come project work universitario per la traccia 22: *Digitalizzazione dei processi aziendali in un'impresa culturale*.

## Come scaricare il progetto

È possibile scaricare il repository da GitHub con il comando:

```bash
git clone https://github.com/salvatoreadamo2023/museum-booking-hub-3d.git
```

In alternativa, dalla pagina GitHub si può scegliere **Code → Download ZIP** ed estrarre l'archivio.

## Requisiti

Per avviare il progetto in locale servono:

- Java 17;
- Node.js 20.19 o versione successiva;
- Docker Desktop;
- Git, se si utilizza il clone del repository.

Non è necessario installare Maven: il backend include il wrapper `mvnw`.

## Avvio

**1. Configurazione**

Nella cartella principale copiare `.env.example` in un file chiamato `.env` e inserire i propri valori. In particolare, `JWT_SECRET` deve contenere almeno 32 caratteri e `ADMIN_PASSWORD` deve avere una lunghezza compresa tra 8 e 72 caratteri, rispettando anche il limite di 72 byte previsto da BCrypt.

Anche nella cartella `museum-frontend` copiare `.env.example` in `.env`. L'indirizzo del backend è già impostato per l'avvio locale.

**2. Database**

Dalla cartella principale avviare MySQL con Docker:

```bash
docker compose up -d
```

**3. Backend**

Aprire un terminale nella cartella `museum-backend` ed eseguire:

```bash
./mvnw spring-boot:run
```

Su Windows si può usare:

```powershell
.\mvnw spring-boot:run
```

Il backend sarà disponibile su `http://localhost:8080`. Al primo avvio, su un database vuoto, Flyway crea le tabelle; poi vengono inizializzate le tariffe e creato l'account amministratore utilizzando i dati inseriti nel file `.env`.

Se il database esiste già da una versione precedente al passaggio a Flyway, prima del primo avvio va seguita la procedura di baseline descritta in `DECISIONS.md` (sezione 8).

Le API possono essere consultate da Swagger all'indirizzo:

`http://localhost:8080/swagger-ui/index.html`

Swagger è disponibile nell'ambiente locale; viene disabilitato utilizzando il profilo di produzione.

**4. Frontend**

Aprire un altro terminale nella cartella `museum-frontend` ed eseguire:

```bash
npm install
npm run dev
```

L'applicazione sarà disponibile su `http://localhost:5173`.

Per accedere come amministratore utilizzare l'e-mail e la password definite in `.env`. Per creare un account visitatore è sufficiente utilizzare la pagina di registrazione. Gli itinerari e le relative fasce orarie vengono inseriti dall'amministratore.

## Funzionalità

### Area visitatore

Dopo la registrazione e l'accesso, il visitatore può consultare gli itinerari disponibili, i prezzi e le fasce orarie. Per ogni fascia oraria viene mostrato il numero di posti ancora disponibili.

Durante la prenotazione si apre la sala virtuale realizzata in 3D. È possibile esplorare l'ambiente, selezionare un numero di posto attraverso gli elementi interattivi della scena e osservare le teche che contengono i reperti. La selezione nella scena serve a individuare il numero del posto da prenotare.

Nella sezione dedicata alle proprie prenotazioni si possono consultare i dettagli, scaricare la ricevuta in PDF e annullare una visita fino a un'ora prima dell'orario previsto. Dopo aver effettuato la visita, è possibile lasciare un feedback con una valutazione a stelle.

### Area amministratore

L'amministratore dispone di una sezione per gestire gli itinerari, impostare i prezzi, definire la capienza (fino a 20 posti per fascia oraria) e configurare le fasce orarie.

Può inoltre consultare tutte le prenotazioni, modificarne la fascia oraria o il numero di posti, ristampare la ricevuta PDF di qualsiasi prenotazione (ad esempio se il visitatore l'ha persa) ed esportare l'elenco completo in Excel.

Gestisce anche gli account degli utenti, compresi ruolo, stato dell'account e reimpostazione della password. È disponibile anche l'elenco dei feedback lasciati dai visitatori.

La pagina Analytics mostra dati come incassi, biglietti venduti, orari più richiesti e posti prenotati, con grafici consultabili per giorno e per itinerario. Gli indicatori del periodo scelto si possono esportare in un file Excel.

La sezione dedicata alle prestazioni permette infine di controllare CPU, memoria, thread e tempi di risposta delle API, con aggiornamento periodico.

## Tecnologie utilizzate

- **Backend:** Java 17, Spring Boot, Spring Security, Spring Data JPA e API REST.
- **Database:** MySQL 8 con migrazioni Flyway; H2 per i test automatici.
- **Frontend:** Vue 3, Vite e Vue Router.
- **Grafica 3D:** Three.js.
- **Grafici, ricevute ed export:** Chart.js, jsPDF (con QR code generato da `qrcode`) e write-excel-file.
- **Test:** JUnit 5, MockMvc e Spring Security Test.
- **Ambiente locale:** Docker e Docker Compose.

## Test

I test automatici del backend si possono eseguire dalla cartella `museum-backend`:

```bash
./mvnw test
```

Il backend dispone di 134 test automatici, eseguiti durante le diverse fasi di sviluppo. I test utilizzano H2 in memoria e non richiedono l'avvio di MySQL.

Gli screenshot delle verifiche effettuate sono raccolti nella cartella `screenshots/`.

A ogni push e pull request verso `main`, GitHub Actions (`.github/workflows/ci.yml`) esegue automaticamente i test del backend e la build del frontend.

Per controllare la compilazione del frontend, dalla cartella `museum-frontend` eseguire:

```bash
npm run build
```

## Note

La ricevuta della prenotazione viene generata in PDF. I limiti dei tentativi di accesso sono mantenuti in memoria e sono quindi riferiti a una singola istanza del backend.

Per un'eventuale installazione in produzione sono disponibili un esempio di configurazione Nginx (`museum-frontend/nginx.conf`) e un profilo dedicato del backend, attivabile tramite la variabile `SPRING_PROFILES_ACTIVE=prod`.

Questo profilo prevede cookie utilizzabili solo tramite HTTPS, disabilita Swagger, riduce il livello di dettaglio dei log e limita l'accesso al backend al proxy locale.

Gli avatar della sala 3D provengono dalla Microsoft Rocketbox Avatar Library (licenza MIT); provenienza e licenza sono indicate in `ASSET-LICENSES.md`.

## Documentazione

Nella cartella `docs/` sono presenti la documentazione delle API e i diagrammi relativi all'architettura, al database e ai processi del progetto.

Il file `DECISIONS.md` descrive le principali scelte progettuali e le motivazioni che le hanno guidate.

## Autore

Salvatore Adamo