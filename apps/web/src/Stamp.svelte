<script lang="ts">
  /** The rubber stamp of a request's state. It "falls" once when the state changes. */
  import type { Status } from '@cancellami/core';
  let { status }: { status: Status } = $props();

  const LABEL = { todo: 'DA FARE', waiting: 'INVIATA', answered: 'HA RISPOSTO', bounced: 'RIMBALZATA', late: 'SCADUTA', reminded: 'SOLLECITO', complaint: 'RECLAMO', closed: 'CHIUSO' } as const;
  const text = $derived(LABEL[status.state] + (status.daysLeft && status.daysLeft > 0 ? ` · ${status.daysLeft} gg` : ''));
</script>

{#key status.state}<b class="stamp {status.state}">{text}</b>{/key}

<style>
  .stamp {
    font: 700 12px/1 var(--mono); border: 2px solid currentColor; border-radius: 6px; padding: 5px 8px; rotate: -3deg;
    white-space: nowrap; display: inline-block; animation: stamp 0.45s cubic-bezier(0.3, 1.4, 0.5, 1) both;
  }
  .todo { color: var(--muted); }
  .waiting, .reminded { color: #7b5cf0; }
  .answered { color: var(--ink); }
  .late, .complaint, .bounced { color: #c2410c; }
  .closed { color: #1f7a45; }
  @keyframes stamp { from { opacity: 0; transform: scale(1.8); } }
</style>
