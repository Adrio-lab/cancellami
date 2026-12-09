<script lang="ts">
  /** Step 2: where the emails leave from, and in which language. */
  import type { LangChoice, SendMode } from '@cancellami/core';
  import { app, go } from '../state.svelte';
  import { connect, connected, disconnect, gmail, gmailAvailable } from '../gmail.svelte';

  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);

  const MODES: { id: SendMode; name: string; hint: string; soon?: boolean }[] = [
    { id: 'hide-my-email', name: 'Mail di Apple, indirizzo nascosto', hint: 'Il broker non vede la tua email vera' },
    { id: 'gmail', name: 'Gmail', hint: "L'email si apre già scritta in Gmail" },
    { id: 'mail-app', name: "Un'altra app di posta", hint: 'Outlook, Libero, quella che usi' },
  ];

  const LANGS: { id: LangChoice; name: string }[] = [
    { id: 'auto', name: 'Automatica' },
    { id: 'it', name: 'Italiano' },
    { id: 'en', name: 'Inglese' },
  ];
</script>

<h1>Da quale indirizzo scrivi?</h1>

<div class="modes" role="radiogroup" aria-label="Indirizzo di invio">
  {#each MODES as m, i (m.id)}
    <label class="mode" class:on={app.mode === m.id} class:soon={m.soon} style:--i={i}>
      <input type="radio" name="mode" value={m.id} checked={app.mode === m.id} disabled={m.soon} onchange={() => (app.mode = m.id)} />
      <span class="name">{m.name}
        {#if m.id === 'hide-my-email' && apple}<span class="badge">consigliato</span>{/if}
        {#if m.soon}<span class="badge grey">presto</span>{/if}
      </span>
      <span class="hint">{m.hint}</span>
    </label>
  {/each}
</div>

<div class="ask">
  {#if app.mode === 'hide-my-email'}
    <p><b>Come funziona.</b> "Nascondi la mia email" è un servizio di iCloud+: quando scrivi dall'app Mail di Apple, al posto del tuo indirizzo il broker vede un indirizzo inventato (tipo <i>parole_casuali@icloud.com</i>). Le risposte arrivano comunque a te.</p>
    <ol>
      <li>Per ogni broker tocchi <b>Apri in Mail</b>: si apre l'email già scritta.</li>
      <li>Tocchi il campo <b>Da</b> e scegli <b>Nascondi la mia email</b>. Mail crea un indirizzo solo per quel broker e lo riusa per il sollecito.</li>
      <li>Invii e torni qui.</li>
    </ol>
    <p class="small">Serve iCloud+ e un account iCloud in Mail. Se sul telefono l'app di posta predefinita è Gmail, l'email si aprirà lì e l'indirizzo nascosto non c'è: scegli Gmail qui sopra, oppure copia il testo in Mail.</p>
  {:else if app.mode === 'gmail'}
    <p>Per ogni broker tocchi <b>Apri in Gmail</b>: si apre l'email già scritta, nell'app se ce l'hai, altrimenti sul sito. Controlli e premi Invia. Nel registro, "Cerca risposta" ti porta alle risposte di quel broker.</p>
    <p class="small">Il broker vedrà il tuo indirizzo Gmail. Se preferisci, crea una casella Gmail solo per queste richieste.</p>
    {#if gmailAvailable}
      <div class="link">
        {#if connected()}
          <p><b>Gmail collegato</b>: {gmail.email}. Le email partono da qui con un tocco e nel registro puoi controllare le risposte.</p>
          {#if !gmail.canRead}
            <p class="err" role="alert">Google ha dato solo il permesso di inviare: senza quello di lettura l'app non vede le risposte. Ricollega e spunta tutte le caselle.</p>
            <button class="ghost" onclick={() => connect(true)}>Ricollega Gmail</button>
          {/if}
          <button class="text" onclick={disconnect}>Scollega</button>
        {:else}
          <p><b>Facoltativo:</b> collega Gmail e le email partono da qui con un tocco; poi l'app guarda da sola se i broker hanno risposto. Il permesso resta in questa pagina e scade dopo un'ora.</p>
          <button class="ghost" onclick={() => connect()}>Collega Gmail</button>
          {#if gmail.error}<p class="err" role="alert">{gmail.error}</p>{/if}
        {/if}
      </div>
    {/if}
  {:else}
    <p>L'email si apre già scritta nella tua app di posta predefinita: controlli e premi Invia. Meglio un indirizzo dedicato a queste richieste, così non confermi ai broker la casella principale.</p>
  {/if}
</div>

<div class="field">
  <span id="lang-l">Lingua delle email</span>
  <div class="seg wide" role="radiogroup" aria-labelledby="lang-l">
    {#each LANGS as l (l.id)}
      <label class:on={app.lang === l.id}><input type="radio" name="lang" value={l.id} checked={app.lang === l.id} onchange={() => (app.lang = l.id)} />{l.name}</label>
    {/each}
  </div>
  <span class="small">Automatica: italiano ai broker europei, inglese a tutti gli altri.</span>
</div>

<button class="next" onclick={() => go(2)}>Continua</button>

<style>
  .modes { display: grid; gap: 10px; }
  .mode {
    position: relative; display: grid; gap: 2px; padding: 16px 18px; background: var(--surface-soft); border-radius: 16px; cursor: pointer;
    transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1), background 0.2s, color 0.2s;
    animation: rise 0.5s calc(var(--i) * 60ms) cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .mode:hover:not(.soon) { transform: translateY(-2px); }
  .mode.on { background: var(--ink); color: var(--canvas); }
  .mode.soon { cursor: not-allowed; opacity: 0.55; }
  .mode input { position: absolute; opacity: 0; pointer-events: none; }
  .mode:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
  .name { font-size: 18px; font-weight: 480; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .hint { font-size: 14px; font-weight: 330; line-height: 1.35; color: var(--muted); }
  .mode.on .hint { color: #c9c9c4; }
  .badge { font-size: 12px; font-weight: 540; padding: 2px 8px; border-radius: 50px; background: var(--block-lime); color: var(--ink); }
  .badge.grey { background: var(--hairline); }
  .ask { background: var(--block-lilac); border-radius: 16px; padding: 14px 16px; font-size: 15px; font-weight: 330; line-height: 1.45; }
  .ask p { margin: 0; }
  .ask p + p, .ask ol + p { margin-top: 8px; }
  .ask ol { margin: 8px 0 0; padding-left: 20px; display: grid; gap: 4px; }
  .field { display: grid; gap: 8px; font-size: 15px; font-weight: 480; }
  .small { font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
  .ask .small { color: var(--ink); opacity: 0.7; }
  .link { margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(0, 0, 0, 0.12); display: grid; gap: 8px; justify-items: start; }
  .link .ghost { background: var(--canvas); min-height: 44px; padding: 10px 18px; }
  .err { color: #b42318; font-weight: 480; }
  @keyframes rise { from { opacity: 0; transform: translateY(12px); } }
  @media (prefers-reduced-motion: reduce) { .mode { animation: none; } }
</style>
