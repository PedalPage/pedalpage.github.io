<script lang="ts">
  import { formatSlope } from '#lib/core/session/slope';
  import { blockName, formatDuration, formatTarget } from '#lib/core/workout/describe';
  import { hasTarget, type FlatBlock } from '#lib/core/workout/workout';
  import { ride, type RideView } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let { view, block }: { view: RideView; block: FlatBlock } = $props();

  interface Stepper {
    what: 'power' | 'length' | 'slope';
    value: string;
    /** What the buttons do, for screen readers. */
    down: string;
    up: string;
    onstep: (direction: 1 | -1) => void;
    /** What the rider changed, like `+5 W`. */
    change?: string;
    title?: string;
  }

  const signed = (n: number | undefined, unit: string) =>
    n ? `${n > 0 ? '+' : ''}${n} ${unit}` : undefined;
</script>

{#snippet stepper({ what, value, down, up, onstep, change, title }: Stepper)}
  <span class="stepper {what}" {title}>
    <button aria-label="{blockName(block)}: {down}" onclick={() => onstep(-1)}>−</button>
    <span class={{ changed: change }} title={change}>{value}</span>
    <button aria-label="{blockName(block)}: {up}" onclick={() => onstep(1)}>+</button>
  </span>
{/snippet}

{#if hasTarget(block)}
  {@render stepper({
    what: 'power',
    value: formatTarget(block, view.ftpW),
    down: 'power down 1 W',
    up: 'power up 1 W',
    onstep: (direction) => ride.adjust('power', block.index, direction),
    change: signed(view.powerDeltas[block.index], 'W'),
  })}
{:else}
  {@render stepper({
    what: 'slope',
    value: formatSlope(settings.rideOptions.slope),
    down: 'easier slope',
    up: 'harder slope',
    onstep: (direction) => settings.tilt(direction),
    title: 'Slope of the simulated road, the same in every free block',
  })}
{/if}
{@render stepper({
  what: 'length',
  value: formatDuration(block.durationS),
  down: 'length down 10 s',
  up: 'length up 10 s',
  onstep: (direction) => ride.adjust('length', block.index, direction * 10),
  change: signed(view.lengthDeltas[block.index], 's'),
})}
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
