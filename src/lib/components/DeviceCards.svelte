<script lang="ts">
  import type { Snippet } from 'svelte';
  import DeviceCard from '#lib/components/DeviceCard.svelte';
  import { devices } from '#lib/devices.svelte';
  import { setSimulator, simulated } from '#lib/simulator';

  /** `trainerExtras` is shown on the card of a connected trainer. */
  let { trainerExtras }: { trainerExtras?: Snippet } = $props();

  const supported = simulated || 'bluetooth' in navigator;
  const { trainer, hrm, cadence } = $derived(devices.state);
</script>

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
      children={trainerExtras}
    />
    <DeviceCard
      role="hrm"
      title="Heart rate monitor (optional)"
      values={[{ label: 'Heart rate', value: hrm.reading?.hrBpm, unit: 'bpm' }]}
    />
    <DeviceCard
      role="cadence"
      title="Cadence sensor (optional)"
      values={[{ label: 'Cadence', value: cadence.reading?.cadenceRpm, unit: 'rpm' }]}
    />
  </div>
{:else}
  <p>Web Bluetooth is not available. Use Chrome or Edge on desktop or Android.</p>
{/if}
{#if !simulated && trainer.status === 'disconnected'}
  <p>
    No trainer at hand?
    <button onclick={() => setSimulator(true)}>Use the simulator</button>
  </p>
{/if}

<style>
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
    align-items: start;
  }
</style>
