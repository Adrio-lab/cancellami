# Gmail collegato, passo passo

Con Gmail collegato le email partono dall'app con un tocco e il registro controlla da solo le risposte
dei broker. È facoltativo: senza, l'app funziona come prima ("Apri in Gmail").

Il permesso di Google resta nel browser di chi usa l'app e scade dopo un'ora: nessun server, nessuna chiave
segreta. Serve solo un **ID client** di Google, che è pubblico (finisce nel codice della pagina).

Tempo: circa 15 minuti, dal computer.

## 1. Progetto e Gmail API

1. Apri **console.cloud.google.com** con il tuo account Google.
2. In alto, selettore dei progetti → **Nuovo progetto** → nome `Cancellami` → **Crea**. Selezionalo.
3. Menu → **API e servizi → Libreria** → cerca **Gmail API** → **Abilita**.

## 2. Schermata di consenso (Google Auth Platform)

1. Menu → **Google Auth Platform** (se non c'è: **API e servizi → Schermata consenso OAuth**) → **Inizia**.
2. **Branding**: nome app `Cancellami`, email di assistenza: la tua. Logo facoltativo.
3. **Pubblico** (Audience): tipo **Esterno**. Lascia lo stato **In test**.
4. Sempre in **Pubblico → Utenti di test → Aggiungi utenti**: la tua email Gmail e quelle di chi vuoi far provare
   (massimo 100). Solo questi account potranno collegare Gmail.
5. **Accesso ai dati** (Data access) → **Aggiungi o rimuovi ambiti** → incolla e aggiungi:
   - `https://www.googleapis.com/auth/gmail.send`
   - `https://www.googleapis.com/auth/gmail.readonly`
   → **Salva**.

## 3. ID client

1. **Google Auth Platform → Client → Crea client**.
2. Tipo: **Applicazione web**. Nome: `Cancellami web`.
3. **Origini JavaScript autorizzate** → aggiungi:
   - `https://cancellami.lopizzoadriano.workers.dev`
   - `http://localhost:5173` (per provarla in locale)
4. Gli **URI di reindirizzamento** non servono: lasciali vuoti. **Crea**.
5. Copia l'**ID client** (finisce con `.apps.googleusercontent.com`). Il "client secret" non serve: non usarlo.

## 4. Metterlo nell'app

Due modi, scegline uno:

- **Il più semplice**: mandami l'ID client in chat. Non è un segreto: lo metto io in `apps/web/.env.production`.
- **Da Cloudflare**: **Workers & Pages → cancellami → Settings → Build → Variables and secrets** → aggiungi
  `VITE_GOOGLE_CLIENT_ID` con l'ID client → poi rifai il deploy (Deployments → Retry, o un push qualsiasi).

Dopo il deploy, al passo "Da quale indirizzo scrivi?" con **Gmail** compare **Collega Gmail**.

## Cosa vedono gli utenti

- Toccando "Collega Gmail" si apre la finestra di Google. Finché l'app è "in test", Google mostra
  **"Google non ha verificato questa app"**: si tocca **Continua**. Poi si spuntano i due permessi (inviare email,
  leggere le email) e si conferma.
- Il collegamento dura un'ora; dopo, al primo invio Google chiede di nuovo, di solito senza schermate.

## Per aprirla a tutti (dopo)

Per togliere il limite dei 100 utenti e l'avviso serve la verifica di Google. L'invio (`gmail.send`) è un
permesso "sensibile": verifica semplice. La lettura (`gmail.readonly`) è "ristretto": verifica più severa.
Un'idea per il futuro: verificare solo l'invio e lasciare il controllo delle risposte a chi è nella lista di test.
