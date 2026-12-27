<script lang="ts">
  import DeviceCards from '#lib/components/DeviceCards.svelte';
  import DisclaimerGate from '#lib/components/DisclaimerGate.svelte';
  import LogPanel from '#lib/components/LogPanel.svelte';
  import SlopeStepper from '#lib/components/SlopeStepper.svelte';
  import { devices } from '#lib/devices.svelte';
  import { ride } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let targetW = $state(100);

  function setTarget(e: SubmitEvent) {
    e.preventDefault();
    devices.setTarget(targetW);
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
    <SlopeStepper onchange={(percent) => devices.setSlope(percent)} />
    <button onclick={() => devices.setSlope(settings.rideOptions.slope)}>Set</button>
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
</style>
