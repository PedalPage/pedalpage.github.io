<script lang="ts">
  import BlockAverages from '#lib/components/BlockAverages.svelte';
  import BlockLimit from '#lib/components/BlockLimit.svelte';
  import BlockTuning from '#lib/components/BlockTuning.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ZoneChip from '#lib/components/ZoneChip.svelte';
  import { blockName, formatDuration, formatTarget } from '#lib/core/workout/describe';
  import type { FlatBlock } from '#lib/core/workout/workout';
  import type { RideView } from '#lib/ride.svelte';

  let { view, current }: { view: RideView; current: FlatBlock } = $props();

  const riddenS = $derived(view.state.positionS - current.startS);

  /** Index of the block whose heart rate limit is being edited. */
  let editing = $state<number>();

  // Follows the ride: centers the row when its block becomes the current one, or when the
  // list changes its size. Scrolls only the list, never the page.
  function center(row: HTMLElement) {
    const list = row.parentElement;
    // The floating window's own observer: the main window's one sleeps in the background.
    const ownWindow = row.ownerDocument.defaultView;
    if (!list || !ownWindow) return;
    const observer = new ownWindow.ResizeObserver(() => {
      const top = row.offsetTop - list.offsetTop;
      list.scrollTop = top - (list.clientHeight - row.offsetHeight) / 2;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }
</script>

{#snippet tuning(block: FlatBlock)}
  <div class="row tuning">
    <ZoneChip {block} /><BlockTuning {view} {block} />
    <button
      class={['limit', { set: view.hrLimits[block.index] }]}
      aria-label="{blockName(block)}: heart rate limit"
      title="Heart rate limit"
      aria-expanded={editing === block.index}
      disabled={block.powerStart === null}
      onclick={() => (editing = editing === block.index ? undefined : block.index)}
    >
      <Icon path="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z" />
    </button>
  </div>
  <BlockLimit
    {view}
    {block}
    editing={editing === block.index}
    onclose={() => (editing = undefined)}
  />
{/snippet}

<ol aria-label="Blocks">
  {#each view.blocks as block (block.index)}
    {#if block.index === current.index}
      <li class="current" aria-current="step" {@attach center}>
        <div class="row title">
          <span>{blockName(block)}</span>
          <span>
            {#if block.powerStart === null}{formatDuration(riddenS)} ridden,{/if}
            {formatDuration(block.durationS - riddenS)} left
          </span>
        </div>
        {@render tuning(block)}
        <div class="row">
          <span class="muted">Average so far</span>
          <BlockAverages stats={view.stats} index={block.index} />
        </div>
        <progress max={block.durationS} value={riddenS} aria-label="Progress of the block"
        ></progress>
      </li>
    {:else if block.index < current.index}
      <li class="row" title={blockName(block)}>
        <ZoneChip {block} />
        <span class="muted past">
          {formatTarget(block, view.ftpW)} · {formatDuration(block.durationS)}
        </span>
        <BlockAverages stats={view.stats} index={block.index} />
      </li>
    {:else}
      <li title={blockName(block)}>{@render tuning(block)}</li>
    {/if}
  {/each}
</ol>

<style>
  ol {
    container-type: inline-size;
    margin: 0;
    padding: 8px;
    border-radius: 12px;
    background: var(--surface);
    list-style: none;
    overflow-y: auto;
  }

  li {
    padding: 5px 10px;
  }

  .row {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  .current {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    margin: 4px 0;
    padding: 10px;
    border: 2px solid var(--text);
    border-radius: 10px;
    background: var(--button);
  }

  .limit {
    display: none;
    place-items: center;
    flex: none;
    width: 30px;
    min-height: 30px;
    padding: 0;
    color: var(--muted);
  }

  .set {
    color: var(--warning);
  }

  /* Fits the floating window at its opening size, not when made narrower. */
  @container (min-width: 392px) {
    .limit {
      display: grid;
    }
  }

  /* The same limit as in BlockTuning. */
  @container (max-width: 360px) {
    .limit {
      display: grid;
    }

    .tuning {
      flex-wrap: wrap;
    }
  }

  @media (pointer: coarse) {
    .limit {
      display: grid;
      width: 40px;
      min-height: 40px;
    }

    /* Two lines per block: buttons big enough for a finger do not fit in one. */
    @container (max-width: 480px) {
      .tuning {
        flex-wrap: wrap;
      }
    }
  }

  .title {
    font-weight: 600;
  }

  .muted {
    color: var(--muted);
  }

  .past {
    flex: 1;
    white-space: nowrap;
  }

  progress {
    width: 100%;
    height: 5px;
    border: 0;
    border-radius: 3px;
    background: var(--border);
    appearance: none;
    overflow: hidden;
  }

  progress::-webkit-progress-bar {
    background: var(--border);
  }

  progress::-webkit-progress-value {
    background: var(--text);
  }
</style>
