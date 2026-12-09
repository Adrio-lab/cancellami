# Cancellami

Web app gratuita e open source (MIT) di boostudio: chiedi a decine di data broker europei e americani di
cancellare i tuoi dati (art. 17 GDPR) e segui le risposte. Terza sorella di Cutting Mat Wallpaper e
Funny Sticker Generator: stesso design system, stesso modo di usarla.

Il piano completo è in [PIANO.md](PIANO.md). Stato: **fasi 1-2** completate (repository, catalogo di 73 broker,
generatore delle email, stati e scadenze, guscio dell'app con la schermata d'ingresso). Prossima: fase 3, i passi
"I tuoi dati" e "Come invii".

Il prototipo funzionante in un solo file è in [prototipo/index.html](prototipo/index.html): aprilo nel browser.

## Comandi

```
npm install
npm run dev          # http://localhost:5173
npm test             # core (Vitest)
npm run check        # tipi (svelte-check + tsc)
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
