<script lang="ts">
  /** Step 2: where the emails leave from, and in which language. */
  import type { LangChoice, SendMode } from '@cancellami/core';
  import { app, go } from '../state.svelte';

  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);

  const MODES: { id: SendMode; name: string; hint: string; soon?: boolean }[] = [
    { id: 'hide-my-email', name: 'Nascondi la mia email', hint: 'Apple crea un indirizzo diverso per ogni broker' },
    { id: 'mail-app', name: 'La mia app di posta', hint: "Qualunque casella: l'email si apre già scritta" },
    { id: 'gmail', name: 'Gmail collegato', hint: 'Invii e controlli le risposte da qui', soon: true },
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
    <p>Ogni broker riceve un'email a parte. In Mail tocca il campo <b>Da</b> e scegli <b>Nascondi la mia email</b>: Apple inventa un indirizzo solo per quel broker e lo riusa per il sollecito. Le risposte arrivano nella tua casella.</p>
    <p class="small">Serve iCloud+ e l'app Mail (iPhone, iPad, Mac o iCloud.com).</p>
  {:else}
    <p>L'email si apre già scritta nella tua app di posta: controlli e premi Invia. Meglio un indirizzo dedicato a queste richieste, così non confermi ai broker la casella principale.</p>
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
  .ask p + p { margin-top: 6px; }
  .field { display: grid; gap: 8px; font-size: 15px; font-weight: 480; }
  .small { font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
  .ask .small { color: var(--ink); opacity: 0.7; }
  @keyframes rise { from { opacity: 0; transform: translateY(12px); } }
  @media (prefers-reduced-motion: reduce) { .mode { animation: none; } }
</style>
