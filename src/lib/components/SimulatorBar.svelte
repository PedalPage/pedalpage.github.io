<script lang="ts">
  import { devices } from '#lib/devices.svelte';
  import { setSimulator } from '#lib/simulator';
</script>

<aside>
  <strong title="Simulated rides are kept apart from your real ones.">Simulator</strong>
  <label>
    <input
      type="checkbox"
      checked={devices.simulatedPedaling}
      onchange={(e) => devices.setSimulatedPedaling(e.currentTarget.checked)}
    /> Rider pedals
  </label>
  <label>
    Cadence
    <input
      type="number"
      min="20"
      max="150"
      value={devices.simulatedCadence}
      onchange={(e) => devices.simulateCadence(e.currentTarget.valueAsNumber || 0)}
    />
  </label>
  <label>
    Extra heart rate
    <input
      type="number"
      min="-50"
      max="80"
      value={devices.simulatedExtraBpm}
      onchange={(e) => devices.simulateExtraBpm(e.currentTarget.valueAsNumber || 0)}
    />
  </label>
  <button
    disabled={devices.state.trainer.status !== 'connected'}
    onclick={() => devices.simulateTrainerLoss()}
  >
    Lose the trainer for 10 s
  </button>
  <button onclick={() => setSimulator(false)}>Leave simulator</button>
</aside>

<style>
  aside {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    padding: 8px 16px;
    border-bottom: 1px solid var(--border);
    color: var(--notice);
  }

  input[type='number'] {
    width: 4.5em;
    min-height: 34px;
    color: var(--text);
  }
</style>
