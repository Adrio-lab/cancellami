<script lang="ts">
  /** Step 3: the brokers, all chosen by default; one email at a time, "Fatto, il prossimo" moves on. */
  import { BROKERS, type Category, CATEGORY_LABEL, mailFor, nextTodo, REGION_LABEL, type Region, statusOf, todo } from '@cancellami/core';
  import { gmail, gmailAvailable, send } from '../gmail.svelte';
  import Icon from '../Icon.svelte';
  import MailDialog from '../MailDialog.svelte';
  import Stamp from '../Stamp.svelte';
  import { app, go, markSent } from '../state.svelte';
  import { toast } from '../toaster.svelte';

  type Filter = '' | Region | Category;
  const FILTERS: { id: Filter; name: string }[] = [
    { id: '', name: 'Tutti' },
    { id: 'EU', name: 'UE' },
    { id: 'US', name: 'USA' },
    ...(Object.entries(CATEGORY_LABEL) as [Category, string][]).map(([id, name]) => ({ id, name })),
  ];
  let filter = $state<Filter>('');
  let mail: MailDialog;

  // the time only matters for the 30-day deadlines, so once per visit is enough
  const now = Date.now();
  const shown = $derived(BROKERS.filter((b) => !filter || b.region === filter || b.category === filter));
  const chosen = $derived(BROKERS.filter((b) => !app.excluded.includes(b.id)));
  const left = $derived(todo(BROKERS, app, now));
  const doneCount = $derived(chosen.length - left.length);

  function toggle(id: string) {
    app.excluded = app.excluded.includes(id) ? app.excluded.filter((x) => x !== id) : [...app.excluded, id];
  }

  function writeNext(after?: string) {
    const b = nextTodo(BROKERS, app, Date.now(), after);
    if (b) mail.open(b);
  }

  // Gmail connected: every broker with an email address in one go, one message at a time
  const byMail = $derived(left.filter((b) => b.emails.length));
  const canBulk = $derived(gmailAvailable && app.mode === 'gmail' && byMail.length > 1);
  let bulk: HTMLDialogElement;
  let bulkState = $state<'ask' | 'sending' | 'done'>('ask');
  let bulkDone = $state(0);
  let bulkTotal = $state(0);
  let bulkError = $state('');
  let stop = false;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  function openBulk() {
    bulkState = 'ask';
    bulkError = '';
    bulk.showModal();
  }

  async function sendAll() {
    const list = byMail;
    bulkTotal = list.length;
    bulkDone = 0;
    bulkError = '';
    stop = false;
    bulkState = 'sending';
    for (const b of list) {
      if (stop) break;
      try {
        const thread = await send(mailFor(b, app, 'request'));
        markSent(b.id, 'request', undefined, thread);
        bulkDone++;
      } catch (e) {
        bulkError = `Mi sono fermato a ${b.name}: ${(e as Error).message}`;
        break;
      }
      await wait(1500); // calm pace: Gmail does not like bursts
    }
    bulkState = 'done';
    if (bulkDone) toast.show(`${bulkDone} email inviate`, 'check');
  }

  const allOn = $derived(shown.every((b) => !app.excluded.includes(b.id)));
  function toggleShown() {
    const ids = new Set(shown.map((b) => b.id));
    app.excluded = allOn ? [...new Set([...app.excluded, ...ids])] : app.excluded.filter((x) => !ids.has(x));
  }
</script>

<h1>A chi scriviamo?</h1>

<button class="ask" onclick={() => writeNext()} disabled={!left.length}>
  <span class="value">{doneCount} di {chosen.length}</span>
  <span class="q">{left.length ? (doneCount ? 'Scrivi al prossimo' : 'Scrivi al primo') : 'Tutte inviate'}</span>
</button>

{#if canBulk}
  <button class="ghost bulk" onclick={openBulk}><Icon name="gmail" size={20} />Invia a tutti quelli con email ({byMail.length})</button>
{/if}

<div class="filters" role="radiogroup" aria-label="Filtra i broker">
  {#each FILTERS as f (f.id)}
    <label class:on={filter === f.id}><input type="radio" name="filter" checked={filter === f.id} onchange={() => (filter = f.id)} />{f.name}</label>
  {/each}
</div>

<div class="bar">
  <span class="small">{shown.length} broker</span>
  <button class="text" onclick={toggleShown}>{allOn ? 'Togli questi' : 'Scegli questi'}</button>
</div>

<ul class="list">
  {#each shown as b (b.id)}
    {@const st = statusOf(app.requests[b.id], now)}
    {@const on = !app.excluded.includes(b.id)}
    <li class:off={!on}>
      <label class="pick" aria-label="Scrivi a {b.name}">
        <input type="checkbox" checked={on} onchange={() => toggle(b.id)} />
      </label>
      <button class="who" onclick={() => mail.open(b)} disabled={!on}>
        <span class="name">{b.name}</span>
        <span class="meta">{REGION_LABEL[b.region]} · {CATEGORY_LABEL[b.category]} · {b.emails.length ? 'email' : 'modulo'}</span>
      </button>
      {#if st.state !== 'todo'}<Stamp status={st} />{/if}
    </li>
  {/each}
</ul>

<button class="next" onclick={() => go(3)}>Continua</button>
<p class="small">Puoi fermarti quando vuoi: il conto resta qui e riprendi da dove eri.</p>

<MailDialog bind:this={mail} onnext={writeNext} />

<dialog bind:this={bulk} class="bulkbox" aria-labelledby="bulk-title" oncancel={(e) => bulkState === 'sending' && e.preventDefault()}>
  {#if bulkState === 'ask'}
    <h2 id="bulk-title">Invio {byMail.length} richieste?</h2>
    <p>Partono da {gmail.email || 'il tuo Gmail'}, una ogni due secondi circa, ognuna con il testo giusto per quel broker. Le trovi poi tra le email inviate.</p>
    {#if left.length > byMail.length}<p class="small">{left.length - byMail.length} broker accettano solo il modulo: quelli restano da fare uno per uno.</p>{/if}
    <button class="primary" onclick={sendAll}>Invia {byMail.length} email</button>
    <button class="ghost" onclick={() => bulk.close()}>Annulla</button>
  {:else}
    <h2 id="bulk-title">{bulkState === 'sending' ? 'Invio in corso…' : bulkError ? 'Invio interrotto' : 'Fatto'}</h2>
    <div class="meter" role="progressbar" aria-valuemin={0} aria-valuemax={bulkTotal} aria-valuenow={bulkDone}><span style="width:{bulkTotal ? (bulkDone / bulkTotal) * 100 : 0}%"></span></div>
    <p><b>{bulkDone} di {bulkTotal}</b> inviate.{bulkState === 'sending' ? ' Tieni aperta questa pagina.' : ''}</p>
    {#if bulkError}<p class="notice">{bulkError} Puoi riprovare: ripartirà da dove si è fermato.</p>{/if}
    {#if bulkState === 'sending'}
      <button class="ghost" onclick={() => (stop = true)}>Ferma</button>
    {:else}
      <button class="primary" onclick={() => bulk.close()}>Chiudi</button>
    {/if}
  {/if}
</dialog>

<style>
  .ask {
    display: grid; gap: 2px; justify-items: start; text-align: left; border-radius: 16px; padding: 14px 18px; width: 100%;
    background: var(--block-lilac);
  }
  .ask .value { font-size: 24px; font-weight: 540; letter-spacing: -0.26px; font-variant-numeric: tabular-nums; }
  .ask .q { font-size: 15px; font-weight: 480; text-decoration: underline; text-underline-offset: 3px; }
  .filters { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; margin: 0 -4px; padding: 2px 4px; }
  .filters label {
    flex: none; padding: 8px 14px; border-radius: 50px; background: var(--surface-soft); font-size: 15px; font-weight: 480; cursor: pointer; white-space: nowrap;
  }
  .filters label.on { background: var(--ink); color: var(--canvas); }
  .filters label { position: relative; }
  .filters input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
  .filters label:has(input:focus-visible) { outline: 2px solid var(--ink); outline-offset: 2px; }
  .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: -10px; }
  .list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--hairline); }
  .list li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 6px; border-bottom: 1px solid var(--hairline); min-height: 60px; }
  .list li.off .who { opacity: 0.4; }
  .pick { display: grid; place-items: center; height: 100%; cursor: pointer; }
  .pick input { width: 20px; height: 20px; accent-color: var(--ink); margin: 0; }
  .who { display: grid; gap: 1px; text-align: left; background: none; padding: 10px 0; border-radius: 8px; }
  .name { font-size: 16px; font-weight: 480; }
  .meta { font-size: 13px; font-weight: 330; color: var(--muted); }
  .bulk { width: 100%; }
  .bulkbox { display: none; box-sizing: border-box; margin: auto; border: 0; border-radius: 20px; padding: 24px; width: min(420px, calc(100vw - 32px)); background: var(--canvas); color: var(--ink); }
  .bulkbox[open] { display: grid; gap: 12px; }
  .bulkbox::backdrop { background: rgb(0 0 0 / 0.4); }
  .bulkbox h2 { margin: 0; font-size: 22px; font-weight: 540; }
  .bulkbox p { margin: 0; font-size: 15px; font-weight: 330; line-height: 1.45; }
  .meter { height: 10px; border-radius: 10px; background: var(--surface-soft); overflow: hidden; }
  .meter span { display: block; height: 100%; background: var(--ink); transition: width 0.3s; }
  .small { margin: 0; font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
</style>
