<script lang="ts">
  /** A list of values typed one at a time: Invio, virgola or uscire dal campo aggiunge il chip; × lo toglie. */
  import Icon from './Icon.svelte';

  let { values = $bindable([]), id, type = 'text', placeholder = '', valid = (_: string) => true, invalidText = '', split = /[,;\s]+/ }: {
    values: string[]; id: string; type?: string; placeholder?: string; valid?: (v: string) => boolean; invalidText?: string; split?: RegExp;
  } = $props();

  let draft = $state('');
  let error = $state('');

  function add() {
    const parts = draft.split(split).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const bad = parts.filter((p) => !valid(p));
    const good = parts.filter((p) => valid(p) && !values.includes(p));
    if (good.length) values = [...values, ...good];
    draft = bad.join(' ');
    error = bad.length ? invalidText : '';
  }

  function key(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !draft && values.length) {
      values = values.slice(0, -1);
    }
  }
</script>

<div class="chips">
  {#each values as v (v)}
    <span class="chip">{v}<button type="button" aria-label="Togli {v}" onclick={() => (values = values.filter((x) => x !== v))}><Icon name="close" size={14} /></button></span>
  {/each}
  <input {id} {type} {placeholder} bind:value={draft} onkeydown={key} onblur={add} autocomplete="off" aria-invalid={!!error} />
</div>
{#if error}<p class="err" role="alert">{error}</p>{/if}

<style>
  .chips {
    display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; background: var(--canvas); border: 1px solid var(--hairline); border-radius: 12px;
  }
  .chips:focus-within { outline: 2px solid var(--ink); outline-offset: 2px; }
  .chip {
    display: inline-flex; align-items: center; gap: 4px; padding: 6px 6px 6px 12px; border-radius: 50px; background: var(--block-lime);
    font-size: 15px; font-weight: 480; max-width: 100%; overflow-wrap: anywhere;
  }
  .chip button { width: 28px; height: 28px; display: grid; place-items: center; padding: 0; background: transparent; border-radius: 50%; }
  .chip button:hover { background: rgba(0, 0, 0, 0.08); }
  input { flex: 1 1 160px; min-width: 0; border: 0 !important; padding: 8px 6px !important; outline: none; background: transparent !important; }
  .err { margin: 0; font-size: 14px; color: #b42318; }
</style>
