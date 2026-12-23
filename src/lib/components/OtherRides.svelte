<script lang="ts">
  import { ride } from '#lib/ride.svelte';
  import { simulatorStore } from '#lib/settings.svelte';
  import { setSimulator, simulated } from '#lib/simulator';

  let simulatedRides = $state(0);

  async function count() {
    const rides = await simulatorStore.sessions();
    simulatedRides = rides.filter((s) => s.finished).length;
  }
  if (!simulated) void count();
</script>

<!-- Changing the list reloads the page, which must not happen during a ride. -->
{#if !ride.view}
  {#if simulated}
    <p>
      Only simulated rides are listed here.
      <button onclick={() => setSimulator(false)}>Show my real rides</button>
    </p>
  {:else if simulatedRides > 0}
    <p>
      Simulated rides are not in this list.
      <button onclick={() => setSimulator(true)}>Show simulated rides</button>
    </p>
  {/if}
{/if}

<style>
  p {
    color: var(--muted);
  }

  button {
    margin-left: 8px;
    color: var(--text);
  }
</style>
