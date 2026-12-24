<!-- Opens a workout file and shows what is in it before the ride. -->
<script lang="ts">
  import { resolve } from '$app/paths';
  import WorkoutProfile from '#lib/components/WorkoutProfile.svelte';
  import { formatSlope } from '#lib/core/session/slope';
  import { blockName, formatDuration, formatTargets } from '#lib/core/workout/describe';
  import { flatten, totalDurationS } from '#lib/core/workout/workout';
  import { settings } from '#lib/settings.svelte';
  import { openedWorkout } from '#lib/workout.svelte';

  const workout = $derived(openedWorkout.current);
  const blocks = $derived(workout ? flatten(workout) : []);

  let newFtpW = $state<number>();

  function openFile(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    if (file) void openedWorkout.open(file);
    // Lets the same file be picked again after an edit.
    e.currentTarget.value = '';
  }

  function saveFtp(e: SubmitEvent) {
    e.preventDefault();
    if (newFtpW) void settings.setRider(newFtpW, settings.weightKg);
  }

  // Android does not know the type of .zwo files, its picker could gray them out.
  const zwoFilter = /Android/.test(navigator.userAgent) ? undefined : '.zwo';
</script>

<p>
  <label>
    Workout file (.zwo): <input
      class={{ opened: workout }}
      type="file"
      accept={zwoFilter}
      onchange={openFile}
    />
  </label>
</p>
{#if openedWorkout.error}
  <p class="error" role="alert">{openedWorkout.error}</p>
{/if}

{#if workout}
  <section aria-label="Workout">
    <h2>{workout.name} <small>{formatDuration(totalDurationS(blocks))}</small></h2>
    {#if workout.description}<p class="muted">{workout.description}</p>{/if}
    <WorkoutProfile {blocks} ftpW={settings.ftpW} />
    <ol aria-label="Blocks">
      {#each blocks as block (block.index)}
        <li>
          <span>{blockName(block)}</span>
          <span>{formatTargets(block, settings.ftpW)}</span>
          <span>{formatDuration(block.durationS)}</span>
        </li>
      {/each}
    </ol>
    {#if blocks.some((b) => b.powerStart === null)}
      <p class="slope">
        Slope in the free blocks
        <button aria-label="Easier slope" onclick={() => settings.tilt(-1)}>−</button>
        <output>{formatSlope(settings.rideOptions.slope)}</output>
        <button aria-label="Harder slope" onclick={() => settings.tilt(1)}>+</button>
      </p>
    {/if}
  </section>
{:else}
  <p>
    No workout yet?
    <a href={resolve('/(site)/guide#workouts')} data-sveltekit-reload>How to get one</a>
  </p>
{/if}

{#if settings.loaded && settings.ftpW === undefined}
  <form onsubmit={saveFtp}>
    <label>
      Your FTP, the targets depend on it
      <input type="number" min="50" max="600" step="1" required bind:value={newFtpW} /> W
    </label>
    <button>Save</button>
  </form>
{/if}

<style>
  section {
    max-width: 900px;
    padding: 16px;
    border-radius: 12px;
    background: var(--surface);
  }

  h2 {
    margin: 0;
    font-size: 20px;
  }

  small,
  .muted {
    color: var(--muted);
  }

  .muted {
    max-width: 70ch;
  }

  ol {
    max-height: 240px;
    margin: 16px 0 0;
    padding: 0;
    overflow-y: auto;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 2fr 2fr 1fr;
    gap: 12px;
    padding: 4px 0;
    border-bottom: 1px solid var(--border);
  }

  li span:last-child {
    text-align: right;
  }

  .slope {
    margin: 16px 0 0;
  }

  output {
    display: inline-block;
    min-width: 4em;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  form {
    margin-top: 16px;
  }

  input[type='number'] {
    width: 5em;
  }

  /* The field is emptied after each pick, its “No file chosen” would be wrong. */
  .opened {
    color: transparent;
  }

  .opened::file-selector-button {
    color: var(--text);
  }

  .error {
    color: var(--error);
  }
</style>
