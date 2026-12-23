<script lang="ts">
  import { resolve } from '$app/paths';
  import { onMount, untrack } from 'svelte';
  import BackupReminder from '#lib/components/BackupReminder.svelte';
  import Disclaimer from '#lib/components/Disclaimer.svelte';
  import ReportHeader from '#lib/components/ReportHeader.svelte';
  import RidePanel from '#lib/components/RidePanel.svelte';
  import RideReport from '#lib/components/RideReport.svelte';
  import { devices } from '#lib/devices.svelte';
  import { ride } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';
  import { openedWorkout } from '#lib/workout.svelte';

  onMount(() => ride.checkUnfinished());

  const workout = $derived(openedWorkout.current);
  const view = $derived(ride.view);
  const unfinished = $derived(ride.unfinished);
  const over = $derived(view?.state.status === 'finished');

  // No Start button: the clock waits for the first pedal stroke anyway.
  $effect(() => {
    const { ftpW, disclaimerAccepted } = settings;
    if (!disclaimerAccepted) return;
    if (!workout || ftpW === undefined || view || unfinished) return;
    untrack(() => {
      const opened = openedWorkout.take();
      if (opened) ride.start(opened, ftpW);
    });
  });

  function openFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    if (file) void openedWorkout.open(file);
    // Lets the same file be picked again after an edit.
    e.currentTarget.value = '';
  }

  // Android does not know the type of .zwo files, its picker could gray them out.
  const zwoFilter = /Android/.test(navigator.userAgent) ? undefined : '.zwo';
</script>

<svelte:head><title>Ride – PedalPage</title></svelte:head>

{#if view && over}
  <ReportHeader title={view.workout.name} ride={ride.saved}>
    <button onclick={() => ride.close()}>Done</button>
  </ReportHeader>
{:else}
  <h1 class={{ hidden: view }}>{(view ?? unfinished)?.workout.name ?? 'Ride'}</h1>
{/if}

{#if ride.error}
  <p class="error" role="alert">
    {ride.error} <button onclick={() => ride.retrySave()}>Try again</button>
  </p>
{/if}

{#if view && over}
  <p>
    The ride is over.
    {#if ride.saved}
      It is saved in this browser, see <a href={resolve('/(app)/history')}>History</a>.
    {/if}
  </p>
  {#if view.holding}
    <p>The trainer keeps the last target until you stop pedaling, then lets go.</p>
  {/if}
  {#if ride.saved}
    <BackupReminder />
    <RideReport {...ride.saved} />
  {/if}
{:else if view}
  <RidePanel {view} />
{:else if !settings.disclaimerAccepted}
  {#if settings.loaded}
    <div class="text">
      <h2>Before your first ride</h2>
      <Disclaimer />
      <p>
        This is part of the <a href={resolve('/(app)/terms')}>terms of use</a>. Your data stays on
        this device, see the <a href={resolve('/(app)/privacy')}>privacy policy</a>.
      </p>
      <button onclick={() => settings.acceptDisclaimer()}>
        I understand, I ride at my own risk
      </button>
    </div>
  {/if}
{:else if unfinished}
  <p>
    The app was closed during this ride, started {new Date(unfinished.startedAt).toLocaleString()}.
  </p>
  <button onclick={() => ride.continueUnfinished()}>Continue the ride</button>
  <button onclick={() => ride.saveUnfinished()}>Save it as it is</button>
{:else}
  <p>
    <label>Workout file (.zwo): <input type="file" accept={zwoFilter} onchange={openFile} /></label>
  </p>
  {#if openedWorkout.error}
    <p class="error" role="alert">{openedWorkout.error}</p>
  {/if}
  <p>
    No workout yet?
    <a href={resolve('/(site)/guide#workouts')} data-sveltekit-reload>How to get one</a>
  </p>
{/if}

{#if devices.state.trainer.status !== 'connected' && !over}
  <p>The trainer is not connected. <a href={resolve('/(app)/devices')}>Connect devices</a></p>
{/if}

{#if workout && !view && !unfinished}
  <p>
    <a href={resolve('/(app)/settings')}>Set your FTP</a> to ride “{workout.name}”: its targets
    depend on it.
  </p>
{/if}

<style>
  /* The bar takes its place during a ride; screen readers still get the title. */
  .hidden {
    position: absolute;
    clip-path: inset(50%);
  }

  .error {
    color: var(--error);
  }
</style>
