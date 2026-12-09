<script lang="ts">
  /** Placeholder for the steps still being built (phases 3-5 of PIANO.md). */
  let { title, phase }: { title: string; phase: number } = $props();
</script>

<h1>{title}</h1>
<p class="notice">Questa schermata arriva nella fase {phase} del piano. Intanto il prototipo completo è nella cartella prototipo del repository.</p>
