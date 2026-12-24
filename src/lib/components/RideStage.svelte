<script lang="ts">
  import RideControls from '#lib/components/RideControls.svelte';
  import RideNumbers from '#lib/components/RideNumbers.svelte';
  import RideNotices from '#lib/components/RideNotices.svelte';
  import RideTotals from '#lib/components/RideTotals.svelte';
  import { formatSlope } from '#lib/core/session/slope';
  import { blockName, formatDuration, formatTargets } from '#lib/core/workout/describe';
  import type { FlatBlock } from '#lib/core/workout/workout';
  import { devices } from '#lib/devices.svelte';
  import { floatingRide } from '#lib/floating.svelte';
  import { ride, rideMessage, type RideView } from '#lib/ride.svelte';
  import { floatingSupported } from '#lib/services/floating-window';
  import { settings } from '#lib/settings.svelte';

  let { view, block }: { view: RideView; block: FlatBlock } = $props();

  const armed = $derived(view.state.status === 'armed');
  const free = $derived(block.powerStart === null);
  const trainer = $derived(devices.state.trainer);
  const next = $derived(view.blocks[block.index + 1]);
</script>

<section aria-label="Current block">
  <RideNumbers {view} />
  <div class="block">
    <h2>{blockName(block)}</h2>
    <div class={{ free }}>
      <p class="countdown">
        {formatDuration(block.startS + block.durationS - view.state.positionS)}
      </p>
      {#if free}
        <div class="slope">
          <button aria-label="Easier slope" onclick={() => settings.tilt(-1)}>−</button>
          <p>Slope <strong>{formatSlope(settings.rideOptions.slope)}</strong></p>
          <button aria-label="Harder slope" onclick={() => settings.tilt(1)}>+</button>
        </div>
      {/if}
    </div>
    <p class="muted">
      {#if free}
        {formatDuration(view.state.positionS - block.startS)} ridden.
      {/if}
      {#if next}
        Next: {formatTargets(next, view.ftpW)}, {formatDuration(next.durationS)}
      {:else}
        Last block
      {/if}
    </p>
    <div class="message">
      <p role="status">{rideMessage(view)}</p>
      {#if trainer.status === 'disconnected' || trainer.status === 'reconnecting'}
        <button onclick={() => devices.connect('trainer')}>Connect the trainer</button>
      {/if}
    </div>
    {#if trainer.error}<p class="message">{trainer.error}</p>{/if}
    <RideNotices {view} />
    {#if armed && view.workout.description}
      <p class="muted description">{view.workout.description}</p>
    {/if}
  </div>
  <p class="muted"><RideTotals {view} /></p>
  <div class="controls">
    {#if armed}
      <button onclick={() => ride.press('stop')}>Open another workout</button>
    {:else}
      <RideControls session={view.state} labels />
    {/if}
    {#if floatingSupported}
      <button onclick={() => floatingRide.toggle()}>
        {floatingRide.open ? 'Close floating window' : 'Floating window'}
      </button>
    {/if}
  </div>
</section>

<style>
  section {
    --label-size: 16px;
    --target-size: 22px;
    container-type: size;
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    min-width: 0;
    min-height: 0;
    padding: 20px;
    border-radius: 12px;
    background: var(--surface);
    text-align: center;
  }

  /* A container cannot size itself by its own units, so its children do. */
  section > :global(*) {
    --number-size: clamp(38px, min(15cqh, 9cqw), 96px);
    --number-gap: clamp(16px, 6cqw, 96px);
  }

  h2,
  p {
    margin: 0;
  }

  .countdown {
    font-size: clamp(72px, 27cqh, 180px);
    font-weight: 600;
    line-height: 1.05;
  }

  .slope {
    --size: clamp(56px, min(16cqw, 15cqh), 96px);
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: center;
    margin: 4px 0 8px;
    font-size: 20px;
  }

  /* As wide as the longest value, so the buttons stay in place. */
  .slope strong {
    display: block;
    min-width: 3.4em;
    font-size: calc(var(--size) * 0.6);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  /* Big enough to hit while riding. */
  .slope button {
    flex: none;
    width: calc(var(--size) * 1.25);
    height: var(--size);
    padding: 0;
    font-size: calc(var(--size) * 0.6);
    line-height: 1;
    touch-action: manipulation;
  }

  .muted {
    color: var(--muted);
  }

  .message {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    justify-content: center;
    min-height: 1.5em;
    color: var(--notice);
  }

  .message button {
    color: var(--text);
  }

  .description {
    max-width: 60ch;
    max-height: 4.5em;
    overflow-y: auto;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    justify-content: center;
  }

  .controls > button {
    min-height: 48px;
    padding: 0 20px;
  }

  /* Too low for the big time above the slope: a smaller one, or side by side if they fit. */
  @container (max-height: 510px) {
    .free .countdown {
      font-size: 48px;
    }
  }

  @container (max-height: 510px) and (min-width: 500px) {
    .free {
      display: flex;
      gap: 24px;
      align-items: center;
      justify-content: center;
    }

    .free .countdown {
      font-size: 72px;
    }
  }

  @media (max-width: 980px), (max-height: 500px) {
    section {
      container-type: inline-size;
      grid-row: 1;
      padding: 16px 12px;
    }

    section > :global(*) {
      --number-size: 44px;
      --number-gap: 20px;
    }

    .countdown {
      font-size: 72px;
    }
  }

  @media (max-width: 600px) {
    section > :global(*) {
      --unit-display: none;
      --number-gap: 8px;
      --number-width: 2.1;
    }
  }

  /* A phone on its side: everything needed while riding fits without scrolling. */
  @media (max-height: 500px) and (min-width: 601px) {
    section {
      display: grid;
      grid-template-rows: repeat(3, auto);
      grid-template-columns: 1fr 1fr;
      padding: 8px 12px;
    }

    section > :global(*) {
      --unit-display: none;
      --number-gap: 12px;
      --number-width: 2.1;
    }

    .block {
      grid-row: 1 / span 3;
      grid-column: 2;
    }

    .controls {
      grid-row: 2;
    }

    .countdown {
      font-size: 60px;
    }

    .slope {
      --size: 56px;
      font-size: 16px;
    }
  }
</style>
