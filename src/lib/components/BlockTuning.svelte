<script lang="ts">
  import type { BlockDeltas } from '#lib/core/session/adjustments';
  import { formatSlope } from '#lib/core/session/slope';
  import { blockName, formatDuration, formatTarget } from '#lib/core/workout/describe';
  import type { FlatBlock } from '#lib/core/workout/workout';
  import { ride, type RideView } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let { view, block }: { view: RideView; block: FlatBlock } = $props();

  const signed = (n: number | undefined, unit: string) =>
    n ? `${n > 0 ? '+' : ''}${n} ${unit}` : undefined;
</script>

{#snippet stepper(
  what: 'power' | 'length',
  value: string,
  step: number,
  unit: string,
  deltas: BlockDeltas,
)}
  <span class="stepper {what}">
    <button
      aria-label="{blockName(block)}: {what} down {step} {unit}"
      onclick={() => ride.adjust(what, block.index, -step)}
    >
      −
    </button>
    <span class={{ changed: deltas[block.index] }} title={signed(deltas[block.index], unit)}>
      {value}
    </span>
    <button
      aria-label="{blockName(block)}: {what} up {step} {unit}"
      onclick={() => ride.adjust(what, block.index, step)}
    >
      +
    </button>
  </span>
{/snippet}

{#if block.powerStart === null}
  <span class="stepper slope" title="Slope of the simulated road, the same in every free block">
    <button aria-label="{blockName(block)}: easier slope" onclick={() => settings.tilt(-1)}>
      −
    </button>
    <span>{formatSlope(settings.rideOptions.slope)}</span>
    <button aria-label="{blockName(block)}: harder slope" onclick={() => settings.tilt(1)}>
      +
    </button>
  </span>
{:else}
  {@render stepper('power', formatTarget(block, view.ftpW), 1, 'W', view.powerDeltas)}
{/if}
{@render stepper('length', formatDuration(block.durationS), 10, 's', view.lengthDeltas)}
<span class="cadence" title="Target cadence">
  {#if block.cadence !== undefined}{block.cadence} <small>rpm</small>{/if}
</span>

<style>
  .stepper {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    width: 132px;
    font-weight: 600;
    white-space: nowrap;
  }

  .length {
    width: 110px;
  }

  /* Kept when empty, so the rows stay aligned. */
  .cadence {
    flex: none;
    width: 34px;
    font-weight: 600;
    line-height: 1;
    text-align: right;
  }

  small {
    display: block;
    color: var(--muted);
    font-size: 13px;
    font-weight: 500;
  }

  .changed {
    color: var(--changed);
  }

  button {
    flex: none;
    width: 30px;
    min-height: 30px;
    padding: 0;
    border-radius: 6px;
    background: var(--step);
    font-size: 20px;
    line-height: 1;
  }

  button:hover {
    background: var(--border);
  }

  /* Narrow windows on a computer: two lines, like on a phone. */
  @container (max-width: 360px) {
    .cadence {
      flex: 1 1 30%;
      text-align: left;
    }

    .stepper {
      flex: 1 1 calc(50% - 4px);
      order: 1;
      width: auto;
    }

    small {
      display: inline;
    }
  }

  @media (pointer: coarse) {
    button {
      width: 40px;
      min-height: 40px;
    }

    .stepper {
      width: 152px;
    }

    .length {
      width: 130px;
    }

    /* The steppers go to the second line, the rest shares the first one. */
    @container (max-width: 480px) {
      .cadence {
        flex: 1 1 30%;
        text-align: left;
      }

      .stepper {
        flex: 1 1 calc(50% - 4px);
        order: 1;
        width: auto;
      }

      small {
        display: inline;
      }
    }
  }
</style>
