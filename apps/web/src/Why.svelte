<script lang="ts">
  /** "Perché è importante?": what data brokers are and why asking them to delete your data is your right. */
  import { BROKERS } from '@cancellami/core';
  import Icon from './Icon.svelte';
  let dialog: HTMLDialogElement;

  const flow = [
    { n: 'App, siti, carte fedeltà', d: 'lasciano i tuoi dati', tone: 'lime', icon: 'grid' },
    { n: 'Data broker', d: 'li raccolgono e li vendono', tone: 'coral', icon: 'db' },
    { n: 'Pubblicità, call center, truffatori', d: 'li comprano', tone: 'cream', icon: 'call' },
  ];
  const fix = [
    { n: 'Una email', d: 'scritta per te' },
    { n: '30 giorni', d: 'per rispondere' },
    { n: 'Cancellato', d: 'e non li rivendono' },
  ];
</script>

<button class="text why-link" onclick={() => { dialog.showModal(); dialog.scrollTop = 0; }}>Perché è importante?</button>

<dialog bind:this={dialog} aria-labelledby="why-t" onclick={(e) => e.target === dialog && dialog.close()}>
  <h2 id="why-t" tabindex="-1" autofocus>Chi ha i tuoi dati, e perché toglierglieli</h2>

  <figure class="info" aria-label="Come girano i tuoi dati e come li fermi">
    <ol class="chain">
      {#each flow as s, i}
        <li style:--i={i}><span class="dot {s.tone}"><Icon name={s.icon} size={22} /></span><b>{s.n}</b><span>{s.d}</span></li>
      {/each}
    </ol>
    <div class="cut"><span>Cancellami interrompe la catena</span></div>
    <ol class="chain fix">
      {#each fix as s, i}
        <li style:--i={i + 3}><span class="dot ink">{i + 1}</span><b>{s.n}</b><span>{s.d}</span></li>
      {/each}
    </ol>
  </figure>

  <div class="body">
    <h3>Cosa sono i data broker</h3>
    <p>Aziende che non conosci ma che conoscono te: raccolgono nome, email, telefono, indirizzo, interessi e abitudini da app, siti e programmi fedeltà, ne fanno un profilo e lo rivendono.</p>
    <h3>Perché conviene farsi cancellare</h3>
    <ul>
      <li><b>Meno chiamate e spam</b>: le liste dei call center vengono anche da qui.</li>
      <li><b>Truffe meno credibili</b>: più un truffatore sa di te, più il suo messaggio sembra vero.</li>
      <li><b>Meno danni se li bucano</b>: anche i data broker subiscono furti di dati. Se i tuoi non ci sono, non escono.</li>
      <li><b>Meno decisioni prese su di te</b>: questi profili servono anche a decidere prezzi e offerte.</li>
    </ul>
    <h3>È un tuo diritto, ed è gratis</h3>
    <p>In Europa la legge sulla privacy (il GDPR) ti permette di chiedere a qualunque azienda di cancellare i tuoi dati e di non usarli per la pubblicità. Devono rispondere entro un mese. Se non lo fanno puoi rivolgerti al Garante della privacy, sempre gratis. Vale anche per le aziende americane che trattano dati di chi vive in Europa.</p>
    <h3>Cosa fa Cancellami</h3>
    <p>Scrive per te la richiesta giusta per {BROKERS.length} data broker, ti ricorda le scadenze e prepara il sollecito. Tu premi Invia. I tuoi dati restano nel tuo browser.</p>
  </div>

  <button class="primary" onclick={() => dialog.close()}>Ho capito</button>
</dialog>

<style>
  .why-link { justify-self: center; margin-top: -10px; }
  dialog {
    border: none; border-radius: 24px; padding: 24px; width: min(94vw, 520px); max-height: 92dvh; box-sizing: border-box;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); color: var(--ink); overflow-y: auto; overscroll-behavior: contain;
  }
  dialog[open] { display: grid; gap: 18px; animation: zoom 0.35s cubic-bezier(0.3, 1.3, 0.5, 1) both; }
  dialog::backdrop { background: rgba(0, 0, 0, 0.35); }
  h2 { margin: 0; font-size: 24px; font-weight: 540; letter-spacing: -0.3px; line-height: 1.2; }
  h3 { margin: 6px 0 0; font-size: 17px; font-weight: 540; }
  .body { display: grid; gap: 8px; font-size: 15px; font-weight: 330; line-height: 1.5; }
  .body p, .body ul { margin: 0; }
  .body ul { padding-left: 18px; display: grid; gap: 6px; }

  /* the infographic: three steps of the chain, a dashed cut, three steps of the fix */
  .info { margin: 0; background: var(--surface-soft); border-radius: 20px; padding: 18px; display: grid; gap: 14px; }
  .chain { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; position: relative; }
  .chain::before { content: ''; position: absolute; top: 21px; left: 16%; right: 16%; height: 2px; background: var(--hairline); }
  .chain.fix::before { background: var(--ink); }
  .chain li { position: relative; display: grid; justify-items: center; text-align: center; gap: 4px; animation: rise 0.5s calc(0.15s + var(--i) * 0.1s) cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .chain b { font-size: 13px; font-weight: 540; line-height: 1.25; }
  .chain span:not(.dot) { font-size: 12px; font-weight: 330; color: var(--muted); line-height: 1.3; }
  .dot { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font: 540 18px var(--sans); border: 3px solid var(--surface-soft); }
  .lime { background: var(--block-lime); }
  .coral { background: var(--block-coral); }
  .cream { background: var(--block-cream); }
  .ink { background: var(--ink); color: var(--canvas); }
  .cut { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 540; color: #c2410c; }
  .cut::before, .cut::after { content: ''; flex: 1; border-top: 2px dashed currentColor; }
  @keyframes zoom { from { transform: scale(0.9); opacity: 0; } }
  @keyframes rise { from { opacity: 0; transform: translateY(8px); } }
  @media (prefers-reduced-motion: reduce) { dialog[open], .chain li { animation: none; } }
</style>
