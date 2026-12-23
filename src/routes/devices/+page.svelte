<script lang="ts">
  import DeviceCard from '#lib/components/DeviceCard.svelte';
  import LogPanel from '#lib/components/LogPanel.svelte';
  import { devices } from '#lib/devices.svelte';
  import { setSimulator, simulated } from '#lib/simulator';

  const supported = simulated || 'bluetooth' in navigator;
  const { trainer, hrm, cadence } = $derived(devices.state);

  let targetW = $state(100);

  function setTarget(e: SubmitEvent) {
    e.preventDefault();
    devices.setTarget(targetW);
  }
</script>

<svelte:head><title>Devices – PedalPage</title></svelte:head>

<h1>Devices</h1>
{#if !simulated}
  <p>
    No trainer at hand?
    <button onclick={() => setSimulator(true)}>Use the simulator</button>
  </p>
{/if}

{#if supported}
  <div class="cards">
    <DeviceCard
      role="trainer"
      title="Trainer"
      values={[
        { label: 'Power', value: trainer.reading?.powerW, unit: 'W' },
        { label: 'Speed', value: trainer.reading?.speedKmh, unit: 'km/h' },
        { label: 'Cadence', value: trainer.reading?.cadenceRpm, unit: 'rpm' },
      ]}
    >
      <form onsubmit={setTarget}>
        <label>
          Test ERG
          <input type="number" min="0" max="2000" step="1" required bind:value={targetW} /> W
        </label>
        <button>Set</button>
        <button type="button" onclick={() => devices.setTarget(null)}>Release</button>
      </form>
    </DeviceCard>
    <DeviceCard
      role="hrm"
      title="Heart rate monitor"
      values={[{ label: 'Heart rate', value: hrm.reading?.hrBpm, unit: 'bpm' }]}
    />
    <DeviceCard
      role="cadence"
      title="Cadence sensor (optional)"
      values={[{ label: 'Cadence', value: cadence.reading?.cadenceRpm, unit: 'rpm' }]}
    />
  </div>

  <LogPanel />
{:else}
  <p>Web Bluetooth is not available. Use Chrome or Edge on desktop or Android.</p>
{/if}

<style>
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
    align-items: start;
  }

  form {
    margin-bottom: 12px;
  }

  input {
    width: 5em;
  }
</style>
