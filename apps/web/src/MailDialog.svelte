<script lang="ts">
  /**
   * The email for one broker, written and editable, with the steps for the chosen way of sending.
   * "Fatto" records the request; "Fatto, il prossimo" also opens the next broker.
   */
  import { type Broker, fitsMailto, gmailAppUrl, gmailWebUrl, mailFor, mailtoUrl, reportUrl } from '@cancellami/core';
  import Icon from './Icon.svelte';
  import { app, markSent } from './state.svelte';
  import { connected, gmailAvailable, send } from './gmail.svelte';
  import { toast } from './toaster.svelte';

  let { onnext }: { onnext?: (after: string) => void } = $props();

  let dialog: HTMLDialogElement;
  let broker = $state<Broker | null>(null);
  let kind = $state<'request' | 'reminder'>('request');
  let to = $state('');
  let subject = $state('');
  let body = $state('');
  let alias = $state('');

  export function open(b: Broker, k: 'request' | 'reminder' = 'request') {
    broker = b;
    kind = k;
    const m = mailFor(b, app, k);
    to = m.to.join(', ');
    subject = m.subject;
    body = m.body;
    alias = app.requests[b.id]?.alias ?? '';
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  const hme = $derived(app.mode === 'hide-my-email');
  const byMail = $derived(!!broker?.emails.length);
  const mail = $derived({ to: to.split(',').map((s) => s.trim()).filter(Boolean), subject, body });
  const ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const gmail = $derived(app.mode === 'gmail');
  const href = $derived(gmail ? (ios ? gmailAppUrl(mail) : gmailWebUrl(mail)) : mailtoUrl(mail));
  const openLabel = $derived(gmail ? 'Apri in Gmail' : hme ? 'Apri in Mail' : 'Apri nella mail');
  const long = $derived(!fitsMailto(mail));

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.show(what + ' copiato', 'copy');
    } catch {
      toast.show('Non riesco a copiare: seleziona il testo a mano', 'close');
    }
  }

  const direct = $derived(gmailAvailable && app.mode === 'gmail' && byMail);
  let sending = $state(false);
  let sendError = $state('');

  async function sendNow(next: boolean) {
    if (!broker) return;
    sending = true;
    sendError = '';
    try {
      const thread = await send(mail);
      done(next, thread);
    } catch (e) {
      sendError = (e as Error).message;
    } finally {
      sending = false;
    }
  }

  function done(next: boolean, threadId?: string) {
    if (!broker) return;
    const id = broker.id;
    markSent(id, kind, alias, threadId);
    toast.show(threadId ? `Inviata a ${broker.name}` : kind === 'reminder' ? 'Sollecito segnato' : `${broker.name}: segnata come inviata`);
    dialog.close();
    if (next) onnext?.(id);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="mail-title" onclick={(e) => e.target === dialog && dialog.close()}>
  {#if broker}
    <div class="head">
      <h2 id="mail-title">{kind === 'reminder' ? 'Sollecito a' : 'Richiesta a'} {broker.name}</h2>
      <button class="close" aria-label="Chiudi" onclick={() => dialog.close()}><Icon name="close" size={20} /></button>
    </div>
    {#if broker.note}<p class="note">{broker.note}</p>{/if}

    <ol class="steps">
      {#if direct}
        <li>Controlla il testo qui sotto, poi tocca <b>{kind === 'reminder' ? 'Invia il sollecito' : onnext ? 'Invia e vai al prossimo' : 'Invia'}</b>: parte dal tuo Gmail{connected() ? '' : ' (la prima volta Google ti chiede il permesso)'}.</li>
        <li>La trovi anche in Gmail, tra le email inviate.</li>
      {:else if byMail}
        <li>Tocca <b>{openLabel}</b>{long ? ', oppure copia indirizzo e testo se la mail arriva tagliata' : ''}.</li>
        {#if hme}<li>Nel campo <b>Da</b> scegli <b>Nascondi la mia email</b>. Se hai già scritto a {broker.name}, Mail riusa lo stesso indirizzo.</li>{/if}
        <li>Invia, poi torna qui e tocca <b>Fatto</b>.</li>
        {#if broker.form}<li>Se l'email torna indietro, usa il <a href={broker.form} target="_blank" rel="noopener noreferrer">modulo di {broker.name}</a>.</li>{/if}
      {:else}
        <li>{broker.name} accetta solo il suo modulo: tocca <b>Apri modulo</b>.</li>
        {#if hme}<li>Se chiede un'email, usane una di Nascondi la mia email (Impostazioni › il tuo nome › iCloud › Nascondi la mia email).</li>{/if}
        <li>Se c'è un campo per il messaggio, incolla il testo qui sotto. Poi torna e tocca <b>Fatto</b>.</li>
      {/if}
    </ol>

    {#if byMail}
      <label class="field" for="m-to">A <input id="m-to" type="text" bind:value={to} /></label>
    {/if}
    <label class="field" for="m-subject">Oggetto <input id="m-subject" type="text" bind:value={subject} /></label>
    <label class="field" for="m-body">Testo <textarea id="m-body" rows="12" bind:value={body}></textarea></label>
    {#if hme && byMail}
      <label class="field" for="m-alias">Indirizzo usato <span class="hint">facoltativo, per riconoscere le risposte</span>
        <input id="m-alias" type="text" bind:value={alias} placeholder="es. parole_casuali@icloud.com" />
      </label>
    {/if}

    <div class="actions">
      {#if byMail}<a class="{direct ? 'ghost' : 'primary'} btn" {href} target={gmail && !ios ? '_blank' : undefined} rel="noopener noreferrer"><Icon name={gmail ? 'gmail' : 'mail'} size={20} />{openLabel}</a>{/if}
      {#if broker.form}<a class="btn {byMail ? 'ghost' : 'primary'}" href={broker.form} target="_blank" rel="noopener noreferrer">Apri modulo</a>{/if}
      {#if byMail}<button class="ghost" onclick={() => copy(to, 'Indirizzo')}>Copia indirizzo</button>{/if}
      <button class="ghost" onclick={() => copy(subject + '\n\n' + body, 'Testo')}>Copia testo</button>
    </div>

    {#if byMail && gmail && ios}<a class="report" href={gmailWebUrl(mail)} target="_blank" rel="noopener noreferrer">Non hai l'app Gmail? Aprila sul sito</a>{/if}

    {#if direct}
      <div class="foot">
        <button class="next" disabled={sending} onclick={() => sendNow(!!onnext && kind === 'request')}>{sending ? 'Invio…' : kind === 'reminder' ? 'Invia il sollecito' : onnext ? 'Invia e vai al prossimo' : 'Invia'}</button>
        {#if sendError}<p class="err" role="alert">{sendError}</p>{/if}
      </div>
    {/if}

    <div class="foot">
      {#if !direct}
        {#if onnext && kind === 'request'}<button class="next" onclick={() => done(true)}>Fatto, il prossimo</button>{/if}
        <button class={onnext && kind === 'request' ? 'text' : 'next'} onclick={() => done(false)}>{kind === 'reminder' ? 'Fatto, sollecito inviato' : 'Fatto'}</button>
      {:else}
        <button class="text" onclick={() => done(false)}>L'ho mandata a mano, segnala come inviata</button>
      {/if}
      <a class="report" href={reportUrl(broker)} target="_blank" rel="noopener noreferrer">Indirizzo o modulo sbagliato?</a>
    </div>
  {/if}
</dialog>

<style>
  dialog {
    border: none; border-radius: 24px; padding: 22px; width: min(94vw, 560px); max-height: 92dvh; box-sizing: border-box;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); color: var(--ink); overflow-y: auto; overscroll-behavior: contain;
  }
  dialog[open] { display: grid; gap: 14px; animation: zoom 0.35s cubic-bezier(0.3, 1.3, 0.5, 1) both; }
  dialog::backdrop { background: rgba(0, 0, 0, 0.35); }
  .head { display: flex; justify-content: space-between; align-items: start; gap: 12px; }
  h2 { margin: 0; font-size: 22px; font-weight: 540; letter-spacing: -0.3px; line-height: 1.2; }
  .close { width: 44px; height: 44px; flex: none; display: grid; place-items: center; padding: 0; background: var(--surface-soft); border-radius: 50%; }
  .note { margin: -6px 0 0; font-size: 14px; color: var(--muted); }
  .steps { margin: 0; padding: 12px 14px 12px 32px; background: var(--block-lilac); border-radius: 16px; display: grid; gap: 6px; font-size: 15px; font-weight: 330; line-height: 1.45; }
  .steps a { color: inherit; }
  .field { display: grid; gap: 6px; font-size: 15px; font-weight: 480; }
  .hint { font-weight: 330; color: var(--muted); font-size: 14px; }
  textarea { font-size: 14px; min-height: 220px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .btn { display: inline-flex; gap: 8px; align-items: center; justify-content: center; text-decoration: none; border-radius: 50px; font-weight: 480; }
  .btn.ghost { color: var(--ink); }
  .btn.primary { color: var(--canvas); }
  .actions > * { flex: 1 1 140px; }
  .foot { display: grid; gap: 8px; justify-items: center; }
  .foot .text { justify-self: center; }
  .report { font-size: 13px; color: var(--muted); }
  .err { margin: 0; color: #b42318; font-size: 14px; font-weight: 480; text-align: center; }
  @keyframes zoom { from { transform: scale(0.9); opacity: 0; } }
  @media (max-width: 480px) {
    dialog { width: 100vw; max-width: 100vw; max-height: 100dvh; height: 100dvh; border-radius: 0; padding: calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom)); }
  }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
</style>
