<script lang="ts">
  import { errorText } from '#lib/core/error-text';
  import { settings, store } from '#lib/settings.svelte';
  import { simulated } from '#lib/simulator';

  const REMIND_FROM = 5;

  let rides = $state(0);
  let error = $state('');

  async function count() {
    // Simulated rides are never backed up.
    if (!simulated) rides = await store.ridesWithoutBackup();
  }

  async function backUp() {
    try {
      await settings.exportBackup();
      await count();
    } catch (e) {
      error = errorText(e);
    }
  }

  void count();
</script>

{#if rides >= REMIND_FROM}
  <p>
    {rides} rides are only in this browser. Clearing its data would delete them.
    <button onclick={backUp}>Export backup</button>
    {#if error}<span role="alert">{error}</span>{/if}
  </p>
{/if}

<style>
  p {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    width: fit-content;
    padding: 10px 16px;
    border-radius: 10px;
    background: var(--surface);
    color: var(--notice);
  }

  button {
    color: var(--text);
  }
</style>
