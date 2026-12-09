# Cancellami

Web app gratuita e open source (MIT) di boostudio: chiedi a decine di data broker europei e americani di
cancellare i tuoi dati (art. 17 GDPR) e segui le risposte. Terza sorella di Cutting Mat Wallpaper e
Funny Sticker Generator: stesso design system, stesso modo di usarla.

Il piano completo è in [PIANO.md](PIANO.md). Stato: **versione 1 completa** (fasi 1-5): ingresso, i tuoi dati, come invii, richieste a 73 broker, registro con
solleciti, esiti, reclamo al Garante, promemoria a 6 mesi, backup e "Cancella tutto". Rifinitura (fase 6) e pubblicazione (fase 7) fatte: test nel browser
su telefono e computer, accessibilità, icone. Fase 8: Gmail collegato (invio dall'app e controllo delle risposte), da attivare con un ID client
Google: [GMAIL.md](GMAIL.md). Come pubblicarla: [PUBBLICAZIONE.md](PUBBLICAZIONE.md).

Il prototipo funzionante in un solo file è in [prototipo/index.html](prototipo/index.html): aprilo nel browser.

## Comandi

```
npm install
npm run dev          # http://localhost:5173
npm test             # core (Vitest)
npm run check        # tipi (svelte-check + tsc)
npm run test:e2e     # browser (Playwright): percorso, registro, accessibilità; su Windows usa Edge
npm run build        # apps/web/dist
npx wrangler deploy  # pubblica su Cloudflare (solo file statici)
```

Requisiti: Node.js 24+.

## Struttura

```
packages/core/   TypeScript puro: catalogo dei broker, email, stati e scadenze. Test: Vitest.
apps/web/        Svelte 5 (runes) + Vite. Nessun backend.
prototipo/       il prototipo in un solo file HTML.
wrangler.jsonc   solo file statici di apps/web/dist.
```

## Il catalogo dei broker

`packages/core/src/brokers.json`. Indirizzi e moduli vengono da fonti pubbliche (Privacy International,
Big Ass Data Broker Opt-Out List, directory europee dei broker) e cambiano spesso: le correzioni sono
benvenute, con la fonte e la data di verifica. I test controllano che ogni voce abbia un'email o un modulo valido.

## Privacy

I tuoi dati e il registro delle richieste restano nel tuo browser: non c'è un server che li riceve.
Escono solo dentro le email che decidi di mandare. Nessun tracker, nessun analytics, font self-hosted.
Non è consulenza legale.
