<script lang="ts">
  /**
   * Step 4: keep the register safe. Two big choices, WeTransfer-style: put the app on the Home screen
   * (so the browser keeps its data), and save a backup file. The detailed steps open from an underlined line.
   */
  import Icon from '../Icon.svelte';
  import { install, iosNotSafari, platform, promptInstall } from '../install.svelte';
  import { app, downloadBackup, go } from '../state.svelte';
  import { toast } from '../toaster.svelte';

  let howHome = $state(false);
  let howBackup = $state(false);

  async function home() {
    if (install.installed) return;
    if (!(await promptInstall())) howHome = true;
  }

  function backup() {
    downloadBackup();
    toast.show('Backup salvato', 'download');
  }

  const today = (t?: number) => (t ? new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : '');
</script>

<h1>Metti al sicuro le tue richieste</h1>
<p class="lead">Il registro vive in questo browser. Due cose da un minuto, così non lo perdi.</p>

<div class="tile" class:done={install.installed}>
  <button class="circle" onclick={home} aria-label="Aggiungi alla schermata Home" disabled={install.installed}>
    <Icon name={install.installed ? 'check' : 'home'} size={30} />
  </button>
  <div class="copy">
    <span class="title">{install.installed ? 'È sulla schermata Home' : 'Aggiungi alla schermata Home'}</span>
    <span class="sub">{install.installed ? 'Aprila sempre da lì: il registro resta al suo posto.' : 'Diventa un\'icona come un\'app, e il telefono non cancella il registro.'}</span>
    {#if !install.installed}<button class="text" onclick={() => (howHome = !howHome)} aria-expanded={howHome}>Come si fa?</button>{/if}
  </div>
</div>
{#if howHome && !install.installed}
  <ol class="how">
    {#if platform === 'ios'}
      {#if iosNotSafari}<li>Funziona anche da qui, ma è più semplice da Safari.</li>{/if}
      <li>Tocca <b>Condividi</b>: il quadrato con la freccia verso l'alto, in basso (in alto su iPad).</li>
      <li>Scorri e tocca <b>Aggiungi alla schermata Home</b>.</li>
      <li>Tocca <b>Aggiungi</b>. D'ora in poi apri Cancellami dall'icona col timbro verde.</li>
    {:else if platform === 'android'}
      <li>Tocca i <b>tre puntini</b> in alto a destra di Chrome.</li>
      <li>Tocca <b>Aggiungi a schermata Home</b> (o <b>Installa app</b>).</li>
      <li>Conferma con <b>Installa</b>. D'ora in poi apri Cancellami dall'icona.</li>
    {:else}
      <li>Chrome o Edge: tocca l'icona <b>Installa</b> a destra della barra dell'indirizzo.</li>
      <li>Safari su Mac: menu <b>File › Aggiungi al Dock</b>.</li>
      <li>Altrimenti salva la pagina tra i preferiti e usa il backup qui sotto.</li>
    {/if}
  </ol>
{/if}

<div class="tile" class:done={!!app.backedUpAt}>
  <button class="circle" onclick={backup} aria-label="Scarica il backup">
    <Icon name={app.backedUpAt ? 'check' : 'download'} size={30} />
  </button>
  <div class="copy">
    <span class="title">{app.backedUpAt ? `Backup salvato il ${today(app.backedUpAt)}` : 'Scarica il backup'}</span>
    <span class="sub">{app.backedUpAt ? 'Rifallo dopo ogni giro di email.' : 'Un file con dati e registro, per ritrovare tutto su un altro telefono.'}</span>
    <button class="text" onclick={() => (howBackup = !howBackup)} aria-expanded={howBackup}>Come funziona?</button>
  </div>
</div>
{#if howBackup}
  <ol class="how">
    <li>Tocca il cerchio: si scarica un file che si chiama <b>cancellami-backup</b> con la data.</li>
    {#if platform === 'ios'}<li>Su iPhone lo trovi nell'app <b>File</b>, cartella <b>Download</b>.</li>
    {:else}<li>Lo trovi nella cartella <b>Download</b>.</li>{/if}
    <li>Per ripristinarlo: apri Cancellami, nella prima schermata tocca <b>Hai un backup?</b> e scegli il file.</li>
    <li>Dentro ci sono i tuoi dati: non mandarlo a nessuno.</li>
  </ol>
{/if}

<button class="next" onclick={() => go(4)}>Vai al registro</button>

<style>
  .lead { margin: -6px 0 0; font-size: 16px; font-weight: 330; line-height: 1.45; }
  .tile { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: 16px; align-items: center; padding: 18px; background: var(--surface-soft); border-radius: 20px; transition: background 0.3s; }
  .tile.done { background: var(--block-mint); }
  .circle {
    width: 76px; height: 76px; border-radius: 50%; background: var(--ink); color: var(--canvas); display: grid; place-items: center; padding: 0;
    transition: transform 0.25s cubic-bezier(0.3, 1.4, 0.5, 1), background 0.3s;
  }
  .circle:hover:not(:disabled) { transform: scale(1.06); }
  .circle:disabled { opacity: 1; cursor: default; }
  .tile.done .circle { background: #1f7a45; }
  .copy { display: grid; gap: 2px; justify-items: start; }
  .title { font-size: 18px; font-weight: 540; letter-spacing: -0.2px; }
  .sub { font-size: 14px; font-weight: 330; line-height: 1.4; }
  .copy .text { font-size: 14px; padding-top: 4px; }
  .how {
    margin: -6px 0 0; padding: 14px 16px 14px 34px; background: var(--block-lilac); border-radius: 16px; display: grid; gap: 6px;
    font-size: 15px; font-weight: 330; line-height: 1.45; animation: open 0.3s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  @keyframes open { from { opacity: 0; transform: translateY(-6px); } }
</style>
