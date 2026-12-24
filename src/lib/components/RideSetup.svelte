<!-- The way to a ride in two steps: the devices, then the workout. -->
<script lang="ts">
  import DeviceCards from '#lib/components/DeviceCards.svelte';
  import WorkoutPicker from '#lib/components/WorkoutPicker.svelte';
  import { devices } from '#lib/devices.svelte';
  import { ride } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';
  import { openedWorkout } from '#lib/workout.svelte';

  const connected = $derived(devices.state.trainer.status === 'connected');
  const unfinished = $derived(ride.unfinished);

  // Only the first look skips the devices: the rider may want to connect more than the trainer.
  let step = $state(devices.state.trainer.status === 'connected' ? 2 : 1);

  /** What the ride still needs; empty when it can start. */
  const missing = $derived.by(() => {
    if (!connected) return 'The trainer is not connected. Go back to connect it.';
    if (settings.ftpW === undefined) return 'Enter your FTP above and save it.';
    return openedWorkout.current ? '' : 'Choose a workout file.';
  });

  function start() {
    const { ftpW } = settings;
    if (ftpW === undefined) return;
    const workout = openedWorkout.take();
    if (workout) ride.start(workout, ftpW);
  }
</script>

{#if unfinished}
  <p>
    The app was closed during this ride, started {new Date(unfinished.startedAt).toLocaleString()}.
    Connect your devices to continue it.
  </p>
  <DeviceCards />
  <div class="buttons">
    <button onclick={() => ride.saveUnfinished()}>Save it as it is</button>
    <button class="main" disabled={!connected} onclick={() => ride.continueUnfinished()}>
      Continue the ride
    </button>
  </div>
{:else}
  <ol class="steps" aria-label="Steps">
    <li aria-current={step === 1 ? 'step' : undefined}>1. Devices</li>
    <li aria-current={step === 2 ? 'step' : undefined}>2. Workout</li>
  </ol>
  {#if step === 1}
    <DeviceCards />
    <div class="buttons">
      <button class="main" disabled={!connected} onclick={() => (step = 2)}>Next</button>
      {#if !connected}<span>Connect the trainer to go on.</span>{/if}
    </div>
  {:else}
    <WorkoutPicker />
    <div class="buttons">
      <button onclick={() => (step = 1)}>Back</button>
      <button class="main" disabled={missing !== ''} onclick={start}> Start ride </button>
      {#if missing}<span>{missing}</span>{/if}
    </div>
  {/if}
{/if}

<style>
  .steps {
    display: flex;
    gap: 24px;
    margin: 0 0 16px;
    padding: 0;
    color: var(--muted);
    list-style: none;
  }

  .steps li {
    padding-bottom: 4px;
    border-bottom: 3px solid transparent;
  }

  .steps [aria-current] {
    border-color: var(--text);
    color: var(--text);
    font-weight: 600;
  }

  /* In sight also under a long workout. */
  .buttons {
    position: sticky;
    bottom: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    margin-top: 12px;
    padding: 12px 0;
    background: var(--bg);
  }

  /* Above the menu, which is at the bottom here. */
  @media (max-width: 900px) and (orientation: portrait), (max-width: 600px) {
    .buttons {
      bottom: calc(64px + env(safe-area-inset-bottom));
    }
  }

  .buttons button {
    min-width: 110px;
    min-height: 48px;
  }

  .buttons span {
    color: var(--muted);
  }

  .main,
  .main:hover:not(:disabled) {
    background: var(--text);
    color: var(--bg);
    font-weight: 600;
  }
</style>
