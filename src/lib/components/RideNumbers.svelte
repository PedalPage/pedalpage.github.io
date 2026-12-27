<script lang="ts">
  import { blockAverages } from '#lib/core/session/block-stats';
  import { currentBlock } from '#lib/core/session/session';
  import { hasTarget } from '#lib/core/workout/workout';
  import type { RideView } from '#lib/ride.svelte';

  let { view }: { view: RideView } = $props();

  const block = $derived(currentBlock(view.blocks, view.state.positionS));
  const hint = (word: string, value: number | null | undefined) =>
    value === null || value === undefined ? null : { word, value };

  /** Free blocks, like an FTP test, have no target; there the average so far matters. */
  const average = $derived.by(() => {
    if (!block || hasTarget(block)) return null;
    const watts = blockAverages(view.stats, block.index)?.powerW ?? null;
    return watts === null ? null : Math.round(watts);
  });

  const values = $derived([
    {
      label: 'Power',
      value: view.input.powerW,
      unit: 'W',
      hint: average === null ? hint('target', view.targetW) : hint('average', average),
      off: view.powerOff,
    },
    {
      label: 'Cadence',
      value: view.input.cadenceRpm,
      unit: 'rpm',
      hint: hint('target', block?.cadence),
      off: view.cadenceOff,
    },
    {
      label: 'Heart rate',
      value: view.input.hrBpm,
      unit: 'bpm',
      hint: hint('max', view.hrLimitBpm),
      off: view.hrHigh ? ('high' as const) : null,
    },
  ]);
</script>

<dl>
  {#each values as { label, value, unit, hint, off } (label)}
    <div>
      <dt>{label}</dt>
      <dd class={['value', { off }]}>
        {value === null ? '—' : Math.round(value)}
        {#if off}
          <svg viewBox="0 0 10 10" role="img" aria-label={off === 'low' ? 'too low' : 'too high'}>
            <path d={off === 'low' ? 'M5 1l5 8H0z' : 'M5 9l5-8H0z'} />
          </svg>
        {/if}
        <small>{unit}</small>
      </dd>
      <dd class="target">
        {#if hint}<span>{hint.word}</span> {hint.value}{/if}
      </dd>
    </div>
  {/each}
</dl>

<style>
  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 8px var(--number-gap, 32px);
    align-items: start;
    justify-content: center;
    margin: 0;
    text-align: left;
  }

  /* Wide enough for three digits and the arrow, so the numbers do not jump around. */
  div {
    display: grid;
    min-width: calc(var(--number-width, 2.5) * var(--number-size, 52px));
    flex: var(--number-grow, none);
  }

  dt,
  .target {
    color: var(--muted);
    font-size: var(--label-size, 14px);
    line-height: 1.3;
    white-space: nowrap;
  }

  dd {
    margin: 0;
  }

  .value {
    font-size: var(--number-size, 52px);
    font-weight: 600;
    line-height: 1;
    white-space: nowrap;
  }

  .off {
    color: var(--warning);
  }

  svg {
    width: 0.36em;
    height: 0.36em;
    fill: currentcolor;
  }

  .target {
    min-height: 1.3em;
    font-size: var(--target-size, 15px);
    font-weight: 600;
  }

  .target span {
    font-weight: 500;
  }

  small {
    display: var(--unit-display, inline);
    color: var(--muted);
    font-size: max(14px, 0.33em);
    font-weight: 500;
  }
</style>
