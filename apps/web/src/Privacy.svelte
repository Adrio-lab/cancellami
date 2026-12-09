<script lang="ts">
  /** The privacy note: a small link, and a few plain lines in a dialog. */
  let dialog: HTMLDialogElement;
</script>

<button class="text privacy-link" onclick={() => dialog.showModal()}>Privacy</button>

<dialog bind:this={dialog} onclick={(e) => e.target === dialog && dialog.close()} aria-label="Privacy">
  <h2>Privacy</h2>
  <ul>
    <li>I tuoi dati e il registro delle richieste restano in questo browser. Non c'è un server che li riceve.</li>
    <li>Escono solo dentro le email che decidi tu di mandare, verso i broker che scegli.</li>
    <li>Se colleghi Gmail, il permesso di Google resta in questa pagina (non sul nostro sito né su un server) e scade dopo un'ora. Serve solo a inviare le richieste e a cercare le risposte dei broker; non leggiamo né salviamo le altre email.</li>
    <li>Nessun account, nessun tracker, nessuna pubblicità. I caratteri sono sul nostro sito.</li>
    <li>"Cancella tutto", nel registro, toglie ogni cosa da questo browser.</li>
    <li>Non è consulenza legale: l'app scrive per te richieste previste dal GDPR.</li>
  </ul>
  <button class="primary" onclick={() => dialog.close()}>Va bene</button>
</dialog>

<style>
  .privacy-link { font-size: 13px; color: var(--muted); }
  dialog {
    border: none; border-radius: 24px; padding: 24px; width: min(92vw, 420px); box-sizing: border-box;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2); color: var(--ink);
  }
  dialog[open] { display: grid; gap: 14px; animation: zoom 0.35s cubic-bezier(0.3, 1.3, 0.5, 1) both; }
  dialog::backdrop { background: rgba(0, 0, 0, 0.35); }
  h2 { margin: 0; font-size: 22px; font-weight: 540; letter-spacing: -0.3px; }
  ul { margin: 0; padding-left: 18px; display: grid; gap: 8px; font-size: 15px; font-weight: 330; line-height: 1.45; }
  @keyframes zoom { from { transform: scale(0.85); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
</style>
