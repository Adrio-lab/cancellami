<script lang="ts">
  /** Landing screen: the logo, a register of stamps, one button. */
  import { BROKERS } from '@cancellami/core';
  import BooLogo from '../BooLogo.svelte';
  import Privacy from '../Privacy.svelte';

  let { onstart, onresume }: { onstart: () => void; onresume?: () => void } = $props();

  const stamps = [
    { name: 'Acxiom', label: 'CANCELLATO', tone: 'done' },
    { name: 'Spokeo', label: 'INVIATA · 12 gg', tone: 'wait' },
    { name: 'ZoomInfo', label: 'SOLLECITO', tone: 'late' },
  ];
</script>

<section class="intro">
  <div class="brand"><BooLogo width={200} /></div>

  <ol class="stage" aria-hidden="true">
    {#each stamps as s, i}
      <li style:--i={i}><span>{s.name}</span><b class={s.tone}>{s.label}</b></li>
    {/each}
  </ol>

  <h1>Fatti cancellare</h1>
  <p class="sub">Scrivi a {BROKERS.length} data broker per farti togliere dai loro archivi. Gratis, e i tuoi dati non escono dal browser.</p>
  <button class="next start" onclick={onstart}>Inizia</button>
  {#if onresume}<button class="text resume" onclick={onresume}>Riprendi da dove eri</button>{/if}
  <div class="foot"><Privacy /></div>
</section>

<style>
  .intro {
    min-height: calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom)); box-sizing: border-box; display: grid;
    grid-template-rows: 1fr auto auto auto auto auto auto; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 20px; padding: 24px 0 20px; overflow: hidden;
  }
  .brand { align-self: center; margin-top: -6vh; animation: in 0.9s 0.05s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .stage { list-style: none; margin: 8px 0 12px; padding: 0; width: min(340px, 86vw); display: grid; gap: 10px; }
  .stage li {
    display: flex; justify-content: space-between; align-items: center; gap: 12px; background: var(--canvas);
    border-radius: 16px; padding: 14px 16px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06); font-weight: 480;
    animation: in 0.7s calc(0.25s + var(--i) * 0.12s) cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .stage b {
    font: 700 12px/1 var(--mono); border: 2px solid currentColor; border-radius: 6px; padding: 5px 8px; rotate: -3deg; white-space: nowrap;
    animation: stamp 0.45s calc(0.7s + var(--i) * 0.15s) cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }
  .done { color: var(--success); }
  .wait { color: #7b5cf0; }
  .late { color: #c2410c; }
  h1 { text-align: center; padding: 0 24px; animation: in 0.8s 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .sub { margin: -8px 0 4px; padding: 0 24px; max-width: 420px; text-align: center; font-size: 16px; font-weight: 330; line-height: 1.45; animation: in 0.8s 0.48s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .start { width: calc(min(100% - 32px, 460px) - 2 * clamp(20px, 5vw, 28px)); animation: in 0.8s 0.55s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .foot { margin-top: -6px; }
  .resume { justify-self: center; margin-top: -8px; }
  @keyframes in { from { opacity: 0; transform: translateY(16px); } }
  @keyframes stamp { from { opacity: 0; transform: scale(1.8); } }
</style>
