<script lang="ts">
  /** Step 4: the register. Most urgent first; reminders, answers, complaints, repeat in six months. */
  import { BROKERS, type Broker, complaintText, GARANTE_URL, gmailSearchUrl, repeatIcs, type State, statusOf, todo } from '@cancellami/core';
  import Icon from '../Icon.svelte';
  import MailDialog from '../MailDialog.svelte';
  import Stamp from '../Stamp.svelte';
  import { app, go, reopen, restore, setOutcome, wipe } from '../state.svelte';
  import { toast } from '../toaster.svelte';

  const ORDER: State[] = ['late', 'complaint', 'reminded', 'waiting', 'closed'];
  const now = Date.now();
  let mail: MailDialog;
  let answer: HTMLDialogElement;
  let complaint: HTMLDialogElement;
  let backup: HTMLDialogElement;
  let current = $state<Broker | null>(null);
  let pasted = $state('');
  let pasteError = $state(false);
  let confirmWipe = $state(false);

  const rows = $derived(
    BROKERS.map((b) => ({ b, st: statusOf(app.requests[b.id], now) }))
      .filter((x) => x.st.state !== 'todo')
      .sort((x, y) => ORDER.indexOf(x.st.state) - ORDER.indexOf(y.st.state)),
  );
  const count = (s: State) => rows.filter((x) => x.st.state === s).length;
  const left = $derived(todo(BROKERS, app, now).length);
  const OUTCOME = { deleted: 'Cancellato', 'asks-id': 'Chiede un documento', refused: 'Ha rifiutato', 'not-found': 'Non mi ha trovato' } as const;

  function openAnswer(b: Broker) { current = b; answer.showModal(); }
  function openComplaint(b: Broker) { current = b; complaint.showModal(); }

  function pick(o: keyof typeof OUTCOME) {
    if (!current) return;
    setOutcome(current.id, o);
    if (o !== 'asks-id') { answer.close(); toast.show(`${current.name}: ${OUTCOME[o].toLowerCase()}`); }
  }

  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); toast.show(what + ' copiato', 'copy'); }
    catch { toast.show('Non riesco a copiare: seleziona il testo a mano', 'close'); }
  }

  function calendar() {
    const url = URL.createObjectURL(new Blob([repeatIcs(new Date())], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'cancellami-ripeti.ics' });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function doRestore() {
    pasteError = !restore(pasted);
    if (!pasteError) { backup.close(); toast.show('Backup importato'); }
  }
</script>

<h1>Le tue richieste</h1>

<div class="tally">
  <div><b>{count('waiting') + count('reminded')}</b><span>in attesa</span></div>
  <div class="warn"><b>{count('late') + count('complaint')}</b><span>da seguire</span></div>
  <div class="ok"><b>{count('closed')}</b><span>chiuse</span></div>
</div>

{#if left}
  <button class="ask" onclick={() => go(2)}><span class="q">Ne restano {left} da mandare</span></button>
{/if}

{#if !rows.length}
  <p class="notice">Ancora nessuna richiesta inviata. Torna al passo precedente e scrivi al primo broker.</p>
{:else}
  <ul class="list">
    {#each rows as { b, st } (b.id)}
      {@const r = app.requests[b.id]}
      <li>
        <div class="top">
          <span class="name">{b.name}</span>
          <Stamp status={st} />
        </div>
        {#if r?.outcome}<span class="meta">{OUTCOME[r.outcome]}</span>{/if}
        {#if r?.outcome === 'asks-id'}<span class="meta">Manda il documento coprendo numero e foto, e tocca di nuovo "Ha risposto" quando confermano.</span>{/if}
        <div class="acts">
          {#if st.state === 'late'}<button class="primary sm" onclick={() => mail.open(b, 'reminder')}>Sollecito</button>{/if}
          {#if st.state === 'complaint'}<button class="primary sm" onclick={() => openComplaint(b)}>Reclamo al Garante</button>{/if}
          {#if st.state === 'closed'}
            <button class="ghost sm" onclick={() => reopen(b.id)}>Riapri</button>
          {:else}
            {#if app.mode === 'gmail'}<a class="ghost sm" href={gmailSearchUrl(b)} target="_blank" rel="noopener noreferrer">Cerca risposta</a>{/if}
            <button class="ghost sm" onclick={() => openAnswer(b)}>Ha risposto</button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
  <p class="small">{app.mode === 'gmail' ? '"Cerca risposta" apre Gmail già filtrato sul broker.' : 'Per trovare le risposte, cerca il nome del broker nella tua casella.'} Quando arriva, tocca "Ha risposto".</p>
{/if}

<div class="block">
  <span class="label">I broker ricomprano i dati</span>
  <p>Conviene ripetere le richieste ogni 6 mesi.</p>
  <button class="ghost" onclick={calendar}><Icon name="download" size={20} /> Promemoria nel calendario</button>
</div>

<div class="more">
  <button class="text" onclick={() => copy(JSON.stringify($state.snapshot(app)), 'Backup')}>Copia backup</button>
  <button class="text" onclick={() => { pasted = ''; pasteError = false; backup.showModal(); }}>Importa backup</button>
  {#if !confirmWipe}
    <button class="text danger" onclick={() => (confirmWipe = true)}>Cancella tutto</button>
  {:else}
    <span class="confirm">Tolgo dati e registro da questo browser? <button class="text danger" onclick={wipe}>Sì, cancella</button> <button class="text" onclick={() => (confirmWipe = false)}>No</button></span>
  {/if}
</div>

<MailDialog bind:this={mail} />

<dialog bind:this={answer} aria-labelledby="ans-t" onclick={(e) => e.target === answer && answer.close()}>
  <h2 id="ans-t">Cosa ha risposto {current?.name}?</h2>
  <div class="choices">
    {#each Object.entries(OUTCOME) as [k, v] (k)}
      <button class="ghost" onclick={() => pick(k as keyof typeof OUTCOME)}>{v}</button>
    {/each}
  </div>
  {#if current && app.requests[current.id]?.outcome === 'asks-id'}
    <p class="notice">Il GDPR permette di chiedere un documento solo se ci sono dubbi ragionevoli sulla tua identità (art. 12, par. 6). Se lo mandi, copri il numero, la foto e la firma: bastano nome e data di nascita.</p>
  {/if}
  <button class="primary" onclick={() => answer.close()}>Chiudi</button>
</dialog>

<dialog bind:this={complaint} aria-labelledby="cmp-t" onclick={(e) => e.target === complaint && complaint.close()}>
  <h2 id="cmp-t">Reclamo su {current?.name}</h2>
  <ol>
    <li>Copia il testo e incollalo in un documento.</li>
    <li>Firmalo: a mano (allegando un documento d'identità) o con firma digitale.</li>
    <li>Allega le email inviate e manda tutto al Garante come spiega la <a href={GARANTE_URL} target="_blank" rel="noopener noreferrer">sua pagina sul reclamo</a> (PEC, raccomandata o consegna a mano).</li>
  </ol>
  {#if current}<textarea readonly rows="12">{complaintText(current, app.profile, app.requests[current.id] ?? {})}</textarea>{/if}
  <button class="primary" onclick={() => current && copy(complaintText(current, app.profile, app.requests[current.id] ?? {}), 'Reclamo')}>Copia il testo</button>
  <button class="text" onclick={() => complaint.close()}>Chiudi</button>
</dialog>

<dialog bind:this={backup} aria-labelledby="bk-t" onclick={(e) => e.target === backup && backup.close()}>
  <h2 id="bk-t">Importa backup</h2>
  <p class="small">Incolla il testo copiato con "Copia backup" sull'altro dispositivo. Sostituisce quello che c'è qui.</p>
  <textarea rows="6" bind:value={pasted}></textarea>
  {#if pasteError}<p class="err">Questo testo non è un backup di Cancellami.</p>{/if}
  <button class="primary" disabled={!pasted.trim()} onclick={doRestore}>Importa</button>
  <button class="text" onclick={() => backup.close()}>Annulla</button>
</dialog>

<style>
  .tally { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .tally div { background: var(--surface-soft); border-radius: 14px; padding: 12px; display: grid; gap: 2px; }
  .tally b { font-size: 26px; font-weight: 540; line-height: 1; font-variant-numeric: tabular-nums; }
  .tally span { font-size: 13px; color: var(--muted); }
  .tally .warn b { color: #c2410c; }
  .tally .ok b { color: var(--success); }
  .ask { border-radius: 16px; padding: 14px 18px; width: 100%; text-align: left; background: var(--block-lilac); }
  .ask .q { font-size: 15px; font-weight: 480; text-decoration: underline; text-underline-offset: 3px; }
  .list { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--hairline); }
  .list li { display: grid; gap: 6px; padding: 14px 0; border-bottom: 1px solid var(--hairline); }
  .top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .name { font-size: 17px; font-weight: 480; }
  .meta { font-size: 14px; font-weight: 330; color: var(--muted); line-height: 1.4; }
  .acts { display: flex; flex-wrap: wrap; gap: 6px; }
  .sm { min-height: 40px; padding: 8px 14px; font-size: 14px; display: inline-flex; align-items: center; text-decoration: none; color: inherit; border-radius: 50px; }
  .primary.sm { color: var(--canvas); }
  .block { background: var(--block-mint); border-radius: 16px; padding: 14px 16px; display: grid; gap: 6px; }
  .block .label { font-weight: 540; }
  .block p { margin: 0; font-size: 15px; font-weight: 330; }
  .block .ghost { background: var(--canvas); display: inline-flex; gap: 8px; align-items: center; justify-self: start; min-height: 44px; padding: 10px 16px; }
  .more { display: flex; flex-wrap: wrap; gap: 4px 18px; align-items: center; }
  .danger { color: #b42318; }
  .confirm { font-size: 14px; display: flex; flex-wrap: wrap; gap: 4px 12px; align-items: center; }
  .small { margin: 0; font-size: 13px; font-weight: 330; line-height: 1.4; color: var(--muted); }
  .err { margin: 0; color: #b42318; font-size: 14px; }
  dialog { border: none; border-radius: 24px; padding: 22px; width: min(92vw, 480px); max-height: 92dvh; box-sizing: border-box; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); color: var(--ink); overflow-y: auto; }
  dialog[open] { display: grid; gap: 12px; }
  dialog::backdrop { background: rgba(0, 0, 0, 0.35); }
  dialog h2 { margin: 0; font-size: 22px; font-weight: 540; letter-spacing: -0.3px; line-height: 1.2; }
  dialog ol { margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 15px; font-weight: 330; line-height: 1.45; }
  dialog textarea { font-size: 13px; }
  .choices { display: grid; gap: 8px; }
</style>
