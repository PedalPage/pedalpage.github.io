<script lang="ts">
  import { defaultReducedW } from '#lib/core/session/hr-limit';
  import { blockName, formatDuration } from '#lib/core/workout/describe';
  import type { FlatBlock } from '#lib/core/workout/workout';
  import { ride, type RideView } from '#lib/ride.svelte';

  interface Props {
    view: RideView;
    block: FlatBlock;
    editing: boolean;
    onclose: () => void;
  }
  let { view, block, editing, onclose }: Props = $props();

  const DEFAULT_BPM = 150;

  const limit = $derived(view.hrLimits[block.index]);
  // Follow the stored limit until edited. Objects are new every second, numbers are not.
  let bpm = $derived(limit?.bpm ?? DEFAULT_BPM);
  let afterMin = $derived((limit?.afterS ?? 0) / 60);
  let reduceToW = $derived(limit?.reduceToW ?? defaultReducedW(block, view.ftpW));

  function save(e: SubmitEvent) {
    e.preventDefault();
    ride.limitHeartRate(block.index, { bpm, afterS: Math.round(afterMin * 60), reduceToW });
    onclose();
  }

  function remove() {
    ride.limitHeartRate(block.index, null);
    onclose();
  }
</script>

{#if editing}
  <form onsubmit={save} aria-label="{blockName(block)}: heart rate limit">
    <label>Max <input type="number" min="60" max="230" required bind:value={bpm} /> bpm</label>
    <label>
      from <input type="number" min="0" max="600" step="any" required bind:value={afterMin} /> min
    </label>
    <label>
      ease to <input type="number" min="0" max="2000" required bind:value={reduceToW} /> W
    </label>
    <span>
      <button>Set</button>
      {#if limit}<button type="button" onclick={remove}>Remove</button>{/if}
    </span>
  </form>
{:else if limit}
  <p>
    Max {limit.bpm} bpm{limit.afterS > 0 ? ` from ${formatDuration(limit.afterS)}` : ''}, then offer
    {limit.reduceToW} W
  </p>
{/if}

<style>
  form {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 8px;
    align-items: center;
    padding: 6px 0 4px;
    font-size: 15px;
  }

  input {
    width: 3.3em;
    padding: 0 4px;
    min-height: 32px;
  }

  button {
    min-height: 32px;
    padding: 0 10px;
  }

  @media (pointer: coarse) {
    input,
    button {
      min-height: 40px;
    }
  }

  p {
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }
</style>
