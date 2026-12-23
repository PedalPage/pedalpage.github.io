<script lang="ts">
  import BlockJump from '#lib/components/BlockJump.svelte';
  import BlockList from '#lib/components/BlockList.svelte';
  import BlockTuning from '#lib/components/BlockTuning.svelte';
  import RideControls from '#lib/components/RideControls.svelte';
  import RideDownloads from '#lib/components/RideDownloads.svelte';
  import RideNumbers from '#lib/components/RideNumbers.svelte';
  import RideNotices from '#lib/components/RideNotices.svelte';
  import RideTotals from '#lib/components/RideTotals.svelte';
  import WorkoutProfile from '#lib/components/WorkoutProfile.svelte';
  import ZoneChip from '#lib/components/ZoneChip.svelte';
  import { currentBlock } from '#lib/core/session/session';
  import { blockName, formatDuration, formatTargets } from '#lib/core/workout/describe';
  import { totalDurationS } from '#lib/core/workout/workout';
  import { ride, rideMessage } from '#lib/ride.svelte';
  import { settings } from '#lib/settings.svelte';

  let { onover }: { onover: () => void } = $props();

  const view = $derived(ride.view);
  const block = $derived(view && currentBlock(view.blocks, view.state.positionS));
  const next = $derived(block && view?.blocks[block.index + 1]);

  const left = $derived(
    view && block ? formatDuration(block.startS + block.durationS - view.state.positionS) : '',
  );

  $effect(() => {
    if (!view) onover();
  });

  // This window has its own document, so it needs the theme too.
  const themed = (node: HTMLElement) => {
    node.ownerDocument.documentElement.dataset.theme = settings.theme;
  };
</script>

<main class={{ over: view?.state.status === 'finished' }} {@attach themed}>
  {#if view?.state.status === 'finished'}
    <p>The ride is over.</p>
    {#if view.holding}
      <p>The trainer keeps the last target until you stop pedaling, then lets go.</p>
    {/if}
    {#if ride.saved && ride.saved.samples.length > 0}
      <RideDownloads {...ride.saved} />
    {/if}
    <button class="done" onclick={() => ride.close()}>Done</button>
  {:else if view && block}
    <div class="numbers">
      <RideNumbers {view} />
      <div class="compact-left">
        <span>{view.state.status === 'paused' ? 'Paused' : 'Block left'}</span>
        <strong>{left}</strong>
      </div>
    </div>
    <div class="timeline">
      <WorkoutProfile
        blocks={view.blocks}
        ftpW={view.ftpW}
        trace={view.trace}
        positionS={view.state.positionS}
      />
      <div class="row">
        <span>{formatDuration(view.state.elapsedS)} elapsed</span>
        <RideTotals {view} />
        <span>
          {formatDuration(totalDurationS(view.blocks) - view.state.positionS)} remaining
        </span>
      </div>
    </div>
    <div class="list"><BlockList {view} current={block} /></div>
    <div class="row title">
      <span class="block"><ZoneChip {block} /> {blockName(block)}</span>
      <span>{left} left</span>
    </div>
    <div class="row tuning"><BlockTuning {view} {block} /></div>
    <div class="notices"><RideNotices {view} /></div>
    <div class="row controls">
      <span class="note" role="status">
        {#if rideMessage(view)}
          {rideMessage(view)}
        {:else if next}
          Next: {formatTargets(next, view.ftpW)}, {formatDuration(next.durationS)}
        {:else}
          Last block
        {/if}
      </span>
      <span class="buttons"><BlockJump /><RideControls session={view.state} /></span>
    </div>
  {/if}
</main>

<style>
  main {
    --number-size: 48px;
    --number-gap: 8px;
    --number-grow: 1;
    --profile-height: 48px;

    display: flex;
    flex-direction: column;
    gap: 10px;
    justify-content: space-between;
    height: 100vh;
    padding: 12px 16px;
  }

  p {
    margin: 0;
  }

  .over {
    justify-content: start;
    overflow-y: auto;
  }

  .done {
    flex: none;
    align-self: start;
  }

  .row {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
  }

  .block {
    display: flex;
    gap: 10px;
    align-items: center;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    gap: 6px;
  }

  .notices {
    --notice-align: start;
  }

  .note {
    color: var(--muted);
  }

  .list,
  .compact-left {
    display: none;
  }

  /* Room for all blocks: the list replaces the rows of the current one. */
  @media (min-height: 420px) and (min-width: 415px) {
    .list {
      display: grid;
      flex: 1;
      grid-template-rows: minmax(0, 1fr);
      min-height: 0;
    }

    .title,
    .tuning {
      display: none;
    }
  }

  @media (max-height: 315px) {
    .tuning {
      display: none;
    }
  }

  @media (max-height: 270px) {
    .timeline {
      display: none;
    }
  }

  @media (max-height: 175px) {
    main {
      --number-size: clamp(18px, 7vw, 34px);
      --unit-display: none;
      --label-size: clamp(11px, 3.6vw, 14px);
      --number-width: 1.6;

      justify-content: center;
      padding: 4px 12px;
    }

    .title,
    .notices,
    .controls {
      display: none;
    }

    .numbers {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    /* One line of labels: the target goes beside the name. */
    .numbers :global(dl > div) {
      grid-template-columns: auto 1fr;
      column-gap: 5px;
    }

    .numbers :global(.value) {
      grid-row: 2;
      grid-column: 1 / -1;
    }

    .numbers :global(.target) {
      --target-size: var(--label-size);
    }

    .numbers :global(.target span) {
      display: none;
    }

    .numbers > :global(dl) {
      flex: 4;
      flex-wrap: nowrap;
    }

    .compact-left {
      display: grid;
      flex: 1;
      white-space: nowrap;
    }

    .compact-left span {
      color: var(--muted);
      font-size: var(--label-size);
      line-height: 1.3;
    }

    .compact-left strong {
      font-size: var(--number-size);
      font-weight: 600;
      line-height: 1;
    }
  }
</style>
