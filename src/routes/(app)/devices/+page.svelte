<script lang="ts">
  import DeviceCards from '#lib/components/DeviceCards.svelte';
  import DisclaimerGate from '#lib/components/DisclaimerGate.svelte';
  import LogPanel from '#lib/components/LogPanel.svelte';
  import { formatSlope } from '#lib/core/session/slope';
  import { devices } from '#lib/devices.svelte';
  import { ride } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let targetW = $state(100);
  const slope = $derived(settings.rideOptions.slope);

  function setTarget(e: SubmitEvent) {
    e.preventDefault();
    devices.setTarget(targetW);
  }

  function tilt(steps: number) {
    void settings.tilt(steps);
    devices.setSlope(slope);
  }
</script>

<svelte:head><title>Devices – PedalPage</title></svelte:head>

<h1>Devices</h1>
<DisclaimerGate>
  <DeviceCards {trainerExtras} />
</DisclaimerGate>
<LogPanel />

{#snippet trainerExtras()}
  {#if ride.active}
    <p>The ride sets the resistance now.</p>
  {:else}
    {@render resistanceTest()}
  {/if}
{/snippet}

{#snippet resistanceTest()}
  <form onsubmit={setTarget}>
    <label>
      Test ERG
      <input type="number" min="0" max="2000" step="1" required bind:value={targetW} /> W
    </label>
    <button>Set</button>
    <button type="button" onclick={() => devices.setTarget(null)}>Release</button>
  </form>
  <p class="slope">
    Free ride slope
    <button aria-label="Easier slope" onclick={() => tilt(-1)}>−</button>
    <output>{formatSlope(slope)}</output>
    <button aria-label="Harder slope" onclick={() => tilt(1)}>+</button>
    <button onclick={() => devices.setSlope(slope)}>Set</button>
  </p>
{/snippet}

<style>
  form,
  .slope {
    margin: 0 0 12px;
  }

  input {
    width: 5em;
  }

  output {
    display: inline-block;
    min-width: 4em;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
</style>
