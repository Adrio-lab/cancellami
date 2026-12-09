<script lang="ts">
  /** Step 3: the brokers, all chosen by default; one email at a time, "Fatto, il prossimo" moves on. */
  import { BROKERS, type Category, CATEGORY_LABEL, nextTodo, REGION_LABEL, type Region, statusOf, todo } from '@cancellami/core';
  import MailDialog from '../MailDialog.svelte';
  import Stamp from '../Stamp.svelte';
  import { app, go } from '../state.svelte';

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

<button class="next" onclick={() => go(3)}>Vai al registro</button>
<p class="small">Puoi fermarti quando vuoi: il conto resta qui e riprendi da dove eri.</p>

<MailDialog bind:this={mail} onnext={writeNext} />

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
  .small { margin: 0; font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
</style>
