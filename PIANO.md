# Cancellami: piano di progetto

Terza app della famiglia boostudio, sorella di Cutting Mat Wallpaper (CMW) e Funny Sticker Generator (FSG).
Fa **una cosa sola**: aiuta chiunque a chiedere ai data broker di cancellare i suoi dati, e a seguire le risposte.
Riusa stack, design system, tono e regole del `MANUALE.md` di CMW: qui ci sono solo le **differenze** e le
decisioni nuove. Dove questo piano tace, vale il manuale.

Indice

1. [Il prodotto](#1-il-prodotto)
2. [Regole che non si discutono](#2-regole-che-non-si-discutono)
3. [Cosa si riusa da CMW e FSG](#3-cosa-si-riusa-da-cmw-e-fsg)
4. [Percorso e schermate](#4-percorso-e-schermate)
5. [I broker: il catalogo](#5-i-broker-il-catalogo)
6. [Le email: come si generano](#6-le-email-come-si-generano)
7. [Invio: tre modi, nessuna chiave](#7-invio-tre-modi-nessuna-chiave)
8. [Seguire le risposte](#8-seguire-le-risposte)
9. [Architettura](#9-architettura)
10. [Dati, privacy, salvataggi](#10-dati-privacy-salvataggi)
11. [Design: cosa cambia](#11-design-cosa-cambia)
12. [Test](#12-test)
13. [Fasi di lavoro](#13-fasi-di-lavoro)
14. [Decisioni aperte](#14-decisioni-aperte)

---

## 1. Il prodotto

Web app gratuita e open source (MIT), boostudio. Alternativa fai-da-te a servizi come Incogni: invece di pagare
qualcuno che scrive ai broker per te, l'app scrive le email e tu le mandi dalla tua casella.

- **Percorso in 4 passi**, preceduto dalla schermata d'ingresso:
  i tuoi dati → come invii → le richieste → il registro.
- **Il risultato sempre davanti**: in alto un contatore a timbri (da fare · in attesa · scaduti · chiusi) che
  si riempie mentre procedi.
- **Catalogo di ~80 broker** europei e americani, aggiornato nel repository (non dall'utente).
- **Un'email su misura per broker**: tipo di broker, paese, lingua, richiesta o sollecito.
- **Registro**: per ogni broker lo stato, i giorni che mancano alla scadenza di 30 giorni, il pulsante del sollecito
  e, alla fine, il kit per il reclamo al Garante.
- **Tutto resta nel browser.** Nessun account, nessuna chiave, nessun server che vede i dati.

**Non fa** (di proposito): inviare email da un server boostudio, cercare l'utente sui siti dei broker
(scraping), compilare da solo i moduli web dei broker, conservare documenti d'identità.

---

## 2. Regole che non si discutono

1. **I dati personali non lasciano il browser**, tranne quando l'utente stesso invia un'email o apre un modulo.
   Nessun dato personale nel repository, nei log, negli URL.
2. **Zero chiavi per l'utente.** Si apre il sito e si usa. Il Gmail facoltativo (§7) usa un client ID pubblico,
   che non è un segreto.
3. **Tono fermo, mai minaccioso.** Le email citano scadenze e rimedi reali (art. 12, 77, 82 GDPR). Niente
   intimidazioni: funzionano peggio e espongono l'utente.
4. **Onestà sui limiti.** L'app non promette che i dati spariscano: dice cosa ha chiesto, a chi e quando.
5. **Non è consulenza legale**, e lo dice una volta, in fondo, senza allarmismi.

---

## 3. Cosa si riusa da CMW e FSG

| Da | Qui | Come |
|---|---|---|
| `app.css`, `Icon.svelte`, `BooLogo.svelte` | design system | copia 1:1 |
| `wizard.svelte.ts`, `App.svelte` di FSG | guscio (header, barra a tacche, card, `{#key step}`) | copia e adatta a 4 passi |
| `idb.ts` | archivio locale | copia: qui salva profilo e registro |
| `Toast.svelte`, `toaster.svelte.ts` | conferme ("Segnata come inviata") | copia |
| `Privacy.svelte` | pagina privacy | copia e riscrivi il testo |
| `.github/workflows/ci.yml`, `wrangler.jsonc` | CI e deploy | copia, cambiando nomi |
| `e2e/` helpers e test a11y | test visivi e accessibilità | copia l'impianto |

Non servono: Worker con API, Durable Object, Turnstile, quote, OpenAI. **Questa app è solo statica**: il
`wrangler.jsonc` ha solo `assets`, nessun `main`.

---

## 4. Percorso e schermate

```
Ingresso → 1 I tuoi dati → 2 Come invii → 3 Richieste → 4 Al sicuro → 5 Registro
                                                      ↺ si torna qui nei giorni dopo
```

Barra a 4 tacche. Indietro sempre a sinistra. Una domanda per schermata, un solo pulsante nero "Continua".
Chi torna nei giorni successivi atterra **direttamente sul registro** (passo 4).

### Ingresso

- Titolo kinetic "Fatti cancellare", sottotitolo: "Scrivi a 80 data broker per farti togliere dai loro archivi.
  Gratis, e i tuoi dati non escono dal telefono."
- Pulsante "Inizia". Se c'è un registro salvato: `.text` "Riprendi da dove eri" → passo 4.
- Tre righe di spiegazione (cos'è un data broker, cosa fa l'app, quanto tempo serve: circa 30 minuti).

### 1. I tuoi dati: "Come ti trovano?"

- Campi obbligatori: nome e cognome, almeno un'email da cancellare.
- Campi facoltativi, chiusi in "Aggiungi altro (ti trovano più facilmente)": altri nomi, telefoni, indirizzo,
  indirizzi precedenti, data di nascita, ruolo e azienda, ID pubblicità del telefono (con spiegazione di come
  trovarlo su iPhone e Android).
- Più email e telefoni come chip: scrivi, Invio, compare il chip con ×.
- Riga privacy: "Restano in questo browser. Finiscono solo nelle email che decidi di mandare."
- Continua disattivo finché mancano nome o email valida.

### 2. Come invii: "Da quale indirizzo scrivi?"

Tre tasselli (come i dispositivi di CMW):

- **Nascondi la mia email (Apple)**, badge "consigliato" se il dispositivo è Apple.
- **Gmail collegato** (facoltativo, §7): invia e controlla le risposte da qui.
- **Gmail**: "Apri in Gmail" apre l'email già scritta nell'app (iPhone) o sul sito. Nessun permesso.
- **La mia app di posta**: qualunque altra casella, l'app apre l'email già scritta.

> Aggiornamento dopo la prova su iPhone: il Gmail *collegato* (invio e lettura dal sito) resta per la fase 8;
> il modo Gmail senza collegamento c'è già.

Sotto il tassello scelto, il riquadro lilla spiega in 2 righe cosa succede. Più la lingua delle email:
Automatica (italiano ai broker UE, inglese agli altri) · Italiano · Inglese.

### 3. Richieste: "A chi scriviamo?"

- In alto i filtri come chip: Tutti · UE · USA · Pubblicità · Marketing · Aziende · Ricerca persone · Volti · Credito.
- Elenco dei broker, tutti scelti di default, ognuno un toggle (come gli adesivi di FSG).
- Pulsante grande "Scrivi al primo" → apre la **vista email** (in `<dialog>`):
  - destinatario, oggetto e testo già scritti e modificabili;
  - istruzioni in 2-3 punti per il modo scelto (es. "Nel campo Da scegli Nascondi la mia email");
  - pulsanti "Apri nella mail" / "Invia con Gmail" / "Apri modulo" secondo il broker e il modo;
  - "Fatto, il prossimo" → segna come inviata e apre il broker successivo.
- Per i broker che accettano solo un modulo web: "Apri modulo", testo da copiare, e una riga su cosa
  aspettarsi (conferma via email, a volte un documento).
- Contatore "12 di 74 fatti". Si può interrompere e riprendere.

### 4. Al sicuro: "Metti al sicuro le tue richieste"

Due tasselli stile WeTransfer, cerchio nero e una riga: **Aggiungi alla schermata Home** (su Android/Chrome apre il
prompt di installazione; su iPhone i passi) e **Scarica il backup** (un file .json). Sotto ciascuno, un testo
sottolineato apre i passi in dettaglio. Il backup si ricarica dall'ingresso con "Hai un backup? Caricalo".

### 5. Registro: "Le tue richieste"

- Contatore a timbri in alto. Elenco ordinato per urgenza: scaduti → in attesa → da fare → chiusi.
- Ogni riga: nome, timbro di stato con giorni rimasti, azioni.
- Stati: **Da fare** → **Inviata** (30 giorni) → **Risposta ricevuta** → **Chiuso** (cancellato) oppure
  **Scaduta** → **Sollecito** (7 giorni) → **Pronto per reclamo**.
- Azioni: "Cerca risposta" (§8), "Ha risposto" con tre scelte (Cancellato · Chiede un documento · Rifiuta),
  "Sollecito", "Riapri".
- In fondo: "Kit reclamo al Garante" (§8), "Ripeti tra 6 mesi" (promemoria nel calendario con un file .ics),
  "Copia backup" / "Importa backup".

---

## 5. I broker: il catalogo

File `packages/core/src/brokers.json`, uno per broker:

```json
{
  "id": "acxiom",
  "name": "Acxiom",
  "region": "US",
  "category": "marketing",
  "emails": ["dataprotection@acxiom.com"],
  "form": "https://www.acxiom.com/optout/",
  "language": "en",
  "needsId": false,
  "replyDomains": ["acxiom.com"],
  "note": "Uno dei più grandi al mondo",
  "source": "Privacy International",
  "verified": "2026-12-09"
}
```

- **Categorie**: marketing, pubblicità online (adtech), database aziendali (b2b), ricerca persone, ricerca per
  volto, credito.
- **Fonti**: lettere di Privacy International, Big Ass Data Broker Opt-Out List, registri pubblici dei broker di
  California e Vermont, directory europee dei broker, informative privacy dei broker stessi.
- **Partenza**: i 73 del prototipo, poi si arriva a ~80-100 tenendo solo quelli che contano per chi vive in Europa.
- **Manutenzione**: un test controlla che ogni voce abbia email o modulo, URL https, data di verifica degli ultimi
  12 mesi. Uno script mensile (GitHub Actions) controlla che i moduli rispondano e apre una issue per quelli rotti.
- **Segnalazioni**: nella vista email, link "Indirizzo sbagliato?" che apre una issue GitHub precompilata
  **senza dati personali** (solo id del broker e problema).

---

## 6. Le email: come si generano

Codice puro in `packages/core/src/letters.ts`, testato. Una funzione:

```ts
letter(broker, profile, { kind: 'request' | 'reminder' | 'id-reply', lang: 'it' | 'en', sentAt?: Date })
  → { to, subject, body }
```

Mattoni del testo, in ordine:

1. Saluto con il nome del broker.
2. Richiesta: cancellazione (art. 17) e opposizione a marketing e profilazione (art. 21).
3. **Paragrafo per categoria**: cookie e ID pubblicitari per l'adtech, lista di soppressione per il marketing,
   rimozione delle schede per la ricerca persone, profilo professionale per i b2b, solo marketing per il credito,
   dati biometrici (art. 9) per i volti.
4. Accesso (art. 15: quali dati, da dove, a chi) e notifica ai destinatari (art. 19).
5. **Paragrafo di giurisdizione** per i broker fuori UE: il GDPR si applica per l'art. 3, par. 2;
   rappresentante UE (art. 27).
6. Dati per identificare l'utente, solo quelli compilati.
7. Niente documento d'identità se non strettamente necessario (artt. 11-12).
8. Scadenza di un mese (art. 12), poi reclamo al Garante (art. 77) e risarcimento (art. 82).

Altri modelli: **sollecito** (data della richiesta, 7 giorni), **risposta a chi chiede un documento** (cosa
mandare e come coprirne una parte), **reclamo al Garante** (testo pronto per il modulo online, con l'elenco delle
date). Lunghezza massima controllata dai test: un `mailto:` troppo lungo si rompe su alcuni telefoni, quindi
oltre ~1.800 caratteri l'app passa a "Copia testo".

---

## 7. Invio: tre modi, nessuna chiave

| Modo | Come funziona | Pro | Limiti |
|---|---|---|---|
| **App di posta** | link `mailto:` con destinatario, oggetto e testo | funziona ovunque, zero permessi | l'utente preme Invia ogni volta |
| **Nascondi la mia email** | `mailto:` + istruzione "nel campo Da scegli Nascondi la mia email" | l'indirizzo vero resta nascosto; Mail riusa lo stesso alias per il sollecito | serve iCloud+; un destinatario per email; non si può partire da un alias esistente |
| **Gmail collegato** | Google Identity Services nel browser; il token resta in memoria, mai su un server | invio con un tocco, controllo risposte automatico (§8) | serve un account Google; vedi sotto |

**Gmail, i dettagli che contano.** L'invio usa il permesso `gmail.send`, che Google classifica come
"sensibile": per un'app pubblica serve la verifica di Google, senza valutazione di sicurezza. Leggere le
risposte richiede `gmail.readonly`, che è "ristretto": verifica più severa. Finché l'app resta sotto i 100
utenti si può usare in modalità test, aggiungendo gli account a mano. Quindi:

- **Versione 1**: niente Gmail. Funziona per chiunque, subito.
- **Versione 2**: Gmail in modalità test, per te e chi aggiungi tu.
- **Dopo**: verifica Google di `gmail.send` per tutti. La lettura automatica resta solo se si fa anche la verifica
  ristretta.

Il client ID Google è pubblico (sta nel codice), non è una chiave segreta: l'utente non configura nulla.

---

## 8. Seguire le risposte

Tre livelli, dal più semplice:

1. **Manuale con aiuto** (v1): "Cerca risposta" apre la ricerca della casella già filtrata sul broker
   (`from:acxiom.com` in Gmail; per iCloud e altre caselle, istruzioni e testo da copiare). L'utente tocca
   "Ha risposto" e sceglie l'esito.
2. **Gmail automatico** (v2): con Gmail collegato, all'apertura del registro l'app cerca nei messaggi dei domini
   `replyDomains` arrivati dopo l'invio, li collega alla richiesta (thread o dominio) e propone l'esito con regole
   semplici (parole come "deleted", "cancellati", "identity", "documento"). L'utente conferma con un tocco.
   Nulla viene salvato tranne l'esito e la data.
3. **Con Claude** (personale, fuori dall'app): collegando Gmail a Claude puoi chiedere "controlla se i broker
   hanno risposto" e aggiornare il registro di conseguenza.

**Kit reclamo al Garante**: per ogni richiesta senza risposta dopo il sollecito, l'app prepara il testo del
reclamo con broker, date di invio e sollecito, e il link al modulo online del Garante. Gli allegati (le email)
li prende l'utente dalla sua casella.

---

## 9. Architettura

```
packages/core/   TypeScript puro: brokers.json, letters.ts, status.ts (stati e scadenze), mailto.ts. Test: Vitest.
apps/web/        Svelte 5 (runes) + Vite. Nessun backend.
wrangler.jsonc   solo assets: apps/web/dist servito da Cloudflare.
```

- **Stato**: `profile` (dati utente), `settings` (modo di invio, lingua), `requests` (per broker: inviata il,
  sollecito il, alias usato, esito, chiusa il). Tutto in IndexedDB, con versione e migrazioni.
- **Date**: le scadenze si calcolano sul giorno locale, non UTC.
- **PWA**: manifest e icone come FSG, così su iPhone si aggiunge alla schermata Home.
- **Nessun analytics, nessun tracker, font self-hosted** (come le sorelle).

---

## 10. Dati, privacy, salvataggi

- Profilo e registro in IndexedDB del browser. Pulsante "Cancella tutto da questo dispositivo" nella pagina privacy.
- **Backup**: "Copia backup" (testo JSON negli appunti) e "Importa backup"; serve per cambiare dispositivo.
  Facoltativo: backup cifrato con una password scelta dall'utente (Web Crypto, AES-GCM), così il testo copiato non
  è leggibile.
- I dati escono solo dentro le email che l'utente invia, verso i broker che sceglie.
- Il link "Indirizzo sbagliato?" non contiene dati personali.
- Pagina privacy in italiano semplice, stile FSG.

---

## 11. Design: cosa cambia

- Stesso design system di CMW. L'elemento nuovo è il **timbro di stato** (bordo 2 px, leggera rotazione,
  colori: grigio da fare, magenta in attesa, arancio scaduto, verde chiuso) e il contatore a timbri in alto.
- **Vista email** in `<dialog>` a tutto schermo sul telefono, con il testo in un campo modificabile e i pulsanti
  fissi in basso.
- **Movimento**: il timbro "cade" quando cambia stato (una volta, niente loop); spento con reduced-motion.
- Tono dei testi: diretto, un filo ironico come le sorelle, mai sulla parte legale.

---

## 12. Test

- **Core (Vitest)**: ogni categoria e paese produce il paragrafo giusto; campi vuoti non lasciano righe vuote;
  scadenze a cavallo dell'ora legale; `mailto:` sotto la soglia; validità del catalogo.
- **Web (Playwright)**: percorso completo su telefono e desktop; ripresa dal registro; backup e importazione;
  accessibilità (axe) come in FSG.
- **Prova reale**: 3-4 broker con un tuo alias prima di pubblicare.

---

## 13. Fasi di lavoro

Stato (9 dicembre 2026): fasi 1-8 fatte, online su `cancellami.lopizzoadriano.workers.dev`. Gmail collegato si
attiva con l'ID client Google (GMAIL.md).

1. **Repository**: `Adrio-lab/cancellami` pubblico, MIT, scheletro copiato da FSG, CI, deploy statico su
   Cloudflare Workers.
2. **Core**: catalogo dal prototipo, `letters.ts`, `status.ts`, `mailto.ts`, test.
3. **Passi 1-2**: profilo e modo di invio, salvataggio in IndexedDB.
4. **Passo 3**: elenco, filtri, vista email, "Fatto, il prossimo".
5. **Passo 4**: registro, solleciti, "Cerca risposta", esiti, kit reclamo, promemoria .ics, backup.
6. **Rifinitura**: privacy, PWA, accessibilità, test visivi, prova reale.
7. **Pubblicazione**: dominio o `cancellami.<account>.workers.dev`, README e PUBBLICAZIONE.md.
8. **Versione 2**: Gmail collegato in modalità test (invio e controllo risposte).

---

## 14. Decisioni aperte

1. **Nome**: "Cancellami" per la pagina, `cancellami` per il repository?
2. **Gmail**: v2 solo per te in modalità test, o vuoi puntare subito alla verifica Google per l'invio di tutti?
3. **Pubblico o privato**: il repository delle sorelle è pubblico; anche questo? Il catalogo dei broker aperto
   permette ad altri di correggerlo.
4. **Lingua dell'interfaccia**: solo italiano come le sorelle, o anche inglese da subito?
5. **Backup cifrato** con password: subito o dopo?
