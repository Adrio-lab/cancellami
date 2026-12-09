# Pubblicazione, passo passo

Cancellami è fatta solo di file statici: niente server, niente chiavi, niente segreti da configurare.
Tempo: circa 10 minuti, tutto dal browser.

## 1. Cloudflare: collegare il repository

1. Apri **dash.cloudflare.com** con lo stesso account delle altre app.
2. **Workers & Pages → Create → Import a repository** e scegli **Adrio-lab/cancellami**.
3. Compila così:

   | Campo | Valore |
   |---|---|
   | Project name | `cancellami` *(identico a `name` in `wrangler.jsonc`)* |
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` |
   | Root directory | vuoto (`/`) |

4. **Advanced settings → Build variables**: `NODE_VERSION` = `24`.
5. **Deploy**. Alla fine l'app è su `https://cancellami.<account>.workers.dev`.

Da quel momento ogni push su `main` la ripubblica da sola.

## 2. Controllo dopo la pubblicazione (2 minuti, dal telefono)

1. Apri l'indirizzo: la schermata "Fatti cancellare" deve riempire lo schermo, senza zoom.
2. Inizia, metti nome ed email di prova, scegli il modo di invio, apri la prima email: il testo deve essere già scritto.
3. In Safari: **Condividi → Aggiungi alla schermata Home**. L'icona è quella con il timbro verde.

## 3. Dominio (facoltativo)

**Workers & Pages → cancellami → Settings → Domains & Routes → Add → Custom domain**, con un dominio già su Cloudflare.

## Se qualcosa non va

- **La build fallisce**: apri il log della build in Cloudflare e copia le ultime righe (non contengono dati personali).
- **Un broker ha cambiato indirizzo**: correggi `packages/core/src/brokers.json` (aggiorna anche `verified`), oppure apri
  la issue con il link "Indirizzo o modulo sbagliato?" dell'app.
