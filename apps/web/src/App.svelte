<script lang="ts">
  import { profileReady, REGISTER_STEP } from '@cancellami/core';
  import Safe from './steps/Safe.svelte';
  import { app, go, save, STEPS } from './state.svelte';
  import Icon from './Icon.svelte';
  import Intro from './steps/Intro.svelte';
  import Mode from './steps/Mode.svelte';
  import Profile from './steps/Profile.svelte';
  import Requests from './steps/Requests.svelte';
  import Register from './steps/Register.svelte';
  import Toast from './Toast.svelte';

  function back() {
    if (app.step > 0) go(app.step - 1);
    else app.intro = true;
  }

  // every change is kept in this browser
  $effect(() => {
    JSON.stringify(app);
    save();
  });

  /** a new step: its question gets the focus, so a screen reader starts reading there */
  let firstCard = true;
  function focusTitle(node: HTMLElement) {
    if (firstCard) {
      firstCard = false;
      return;
    }
    const h = node.querySelector('h1');
    if (!h) return;
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }

  const hasRegister = $derived(profileReady(app.profile) && Object.keys(app.requests).length > 0);
</script>

{#if app.intro}
  <Intro onstart={() => { app.intro = false; go(0); }} onresume={hasRegister ? () => { app.intro = false; go(REGISTER_STEP); } : undefined} onrestored={() => { app.intro = false; go(REGISTER_STEP); }} />
{:else}
<header>
  <button class="back" onclick={back} aria-label="Indietro">
    <Icon name="back" size={22} />
  </button>
  <div class="progress" style:--n={STEPS.length} role="progressbar" aria-label="Avanzamento" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={app.step + 1}>
    {#each STEPS as _, i}<span class:done={i <= app.step}></span>{/each}
  </div>
  <span class="spacer"></span>
</header>

<main>
  {#key app.step}
    <div class="card" use:focusTitle>
      {#if app.step === 0}<Profile />
      {:else if app.step === 1}<Mode />
      {:else if app.step === 2}<Requests />
      {:else if app.step === 3}<Safe />
      {:else}<Register />{/if}
    </div>
  {/key}
</main>
{/if}

<Toast />

<style>
  header { display: grid; grid-template-columns: 44px 1fr 44px; align-items: center; gap: 16px; padding: 16px 24px; max-width: 880px; margin: 0 auto; }
  .back {
    width: 44px; height: 44px; border-radius: 9999px; background: var(--surface-soft); color: var(--ink);
    display: grid; place-items: center; padding: 0; transition: opacity 0.2s, transform 0.2s;
  }
  .back:hover { transform: translateX(-2px); }
  .progress { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 6px; }
  .progress span { height: 4px; border-radius: 50px; background: var(--hairline); position: relative; overflow: hidden; }
  .progress span::after {
    content: ''; position: absolute; inset: 0; background: var(--ink); transform: scaleX(0); transform-origin: left;
    transition: transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .progress span.done::after { transform: scaleX(1); }
  main { display: grid; justify-items: center; padding: 24px 16px 48px; }
  .card :global(h1:focus) { outline: none; }
  .card {
    width: min(100%, 460px); box-sizing: border-box; background: var(--canvas); border-radius: 24px; padding: clamp(20px, 5vw, 28px);
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
    animation: enter 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  @keyframes enter { from { opacity: 0; transform: translateY(16px); } }
  @media (prefers-reduced-motion: reduce) { .card { animation: none; } }
</style>
