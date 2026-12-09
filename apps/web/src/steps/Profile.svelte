<script lang="ts">
  /** Step 1: who the brokers must look for. Name and one email are enough; the rest helps them find you. */
  import { isEmail, profileReady } from '@cancellami/core';
  import Chips from '../Chips.svelte';
  import { app, go } from '../state.svelte';

  const p = app.profile;
  const ready = $derived(profileReady(app.profile));
  const isPhone = (s: string) => /^\+?[\d\s().-]{6,}$/.test(s);
  // open "Aggiungi altro" straight away if something in it was already filled in
  let more = $state([p.otherNames, p.address, p.city, p.previousAddresses, p.birthDate, p.job, p.adId].some(Boolean) || p.phones.length > 0);
</script>

<h1>Come ti trovano?</h1>
<p class="lead">I broker cercano nei loro archivi con questi dati. Bastano nome ed email; più ne metti, più è facile che ti trovino.</p>

<label class="field" for="name">Nome e cognome
  <input id="name" type="text" autocomplete="name" bind:value={p.name} placeholder="Mario Rossi" />
</label>

<div class="field">
  <label for="emails">Email da cancellare <span class="hint">anche quelle vecchie, una alla volta</span></label>
  <Chips id="emails" type="email" bind:values={p.emails} placeholder="nome@esempio.it" valid={isEmail} invalidText="Questa non sembra un'email: controlla e premi Invio." />
</div>

{#if !more}
  <button class="text" onclick={() => (more = true)}>Aggiungi altro (ti trovano più facilmente)</button>
{:else}
  <div class="more">
    <div class="field">
      <label for="phones">Telefoni <span class="hint">con prefisso, es. +39</span></label>
      <Chips id="phones" type="tel" bind:values={p.phones} placeholder="+39 333 1234567" valid={isPhone} invalidText="Scrivi solo cifre, spazi e il + iniziale." split={/[,;]+/} />
    </div>
    <label class="field" for="other">Altri nomi <span class="hint">da nubile, soprannomi</span>
      <input id="other" type="text" bind:value={p.otherNames} />
    </label>
    <label class="field" for="address">Indirizzo
      <input id="address" type="text" autocomplete="street-address" bind:value={p.address} placeholder="Via Roma 1" />
    </label>
    <label class="field" for="city">Città e paese
      <input id="city" type="text" autocomplete="address-level2" bind:value={p.city} placeholder="Milano, Italia" />
    </label>
    <label class="field" for="prev">Indirizzi precedenti
      <input id="prev" type="text" bind:value={p.previousAddresses} />
    </label>
    <label class="field" for="birth">Data di nascita <span class="hint">utile ai siti americani</span>
      <input id="birth" type="text" inputmode="numeric" bind:value={p.birthDate} placeholder="gg/mm/aaaa" />
    </label>
    <label class="field" for="job">Ruolo e azienda <span class="hint">per i database aziendali</span>
      <input id="job" type="text" autocomplete="organization-title" bind:value={p.job} placeholder="Designer, Studio Rossi" />
    </label>
    <label class="field" for="adid">ID pubblicità del telefono
      <input id="adid" type="text" bind:value={p.adId} />
    </label>
    <details>
      <summary>Dove trovo l'ID pubblicità?</summary>
      <p>Su Android: Impostazioni › Google › Annunci. Su iPhone non si vede: se hai disattivato "Consenti alle app di chiedere di tracciarti", le app ricevono un ID vuoto e puoi lasciare il campo in bianco.</p>
    </details>
  </div>
{/if}

<p class="small">Restano in questo browser. Finiscono solo nelle email che decidi di mandare.</p>
<button class="next" disabled={!ready} onclick={() => go(1)}>Continua</button>

<style>
  .lead { margin: -6px 0 0; font-size: 16px; font-weight: 330; line-height: 1.45; }
  .hint { font-weight: 330; color: var(--muted); font-size: 14px; }
  .field { display: grid; gap: 6px; }
  .more { display: grid; gap: 14px; animation: open 0.35s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  details { font-size: 14px; font-weight: 330; line-height: 1.45; background: var(--block-mint); border-radius: 12px; padding: 10px 14px; }
  summary { cursor: pointer; font-weight: 480; }
  details p { margin: 8px 0 0; }
  .small { margin: 0; font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
  @keyframes open { from { opacity: 0; transform: translateY(-6px); } }
</style>
