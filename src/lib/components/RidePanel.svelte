<script lang="ts">
  import BlockJump from '#lib/components/BlockJump.svelte';
  import BlockList from '#lib/components/BlockList.svelte';
  import RideMenu from '#lib/components/RideMenu.svelte';
  import RideStage from '#lib/components/RideStage.svelte';
  import WorkoutProfile from '#lib/components/WorkoutProfile.svelte';
  import { currentBlock } from '#lib/core/session/session';
  import { formatDuration } from '#lib/core/workout/describe';
  import { totalDurationS } from '#lib/core/workout/workout';
  import type { RideView } from '#lib/ride.svelte';

  let { view }: { view: RideView } = $props();

  const session = $derived(view.state);
  const block = $derived(currentBlock(view.blocks, session.positionS));
</script>

<div class="ride">
  <section class="bar" aria-label="Workout">
    <div class="timeline">
      <RideMenu />
      <div class="time">
        <strong>{formatDuration(session.elapsedS)}</strong> <span>elapsed</span>
      </div>
      <div class="chart">
        <WorkoutProfile
          blocks={view.blocks}
          ftpW={view.ftpW}
          trace={view.trace}
          positionS={session.positionS}
        />
      </div>
      <div class="time right">
        <strong>{formatDuration(totalDurationS(view.blocks) - session.positionS)}</strong>
        <span>remaining</span>
      </div>
    </div>
  </section>

  {#if block}
    <div class="below">
      <div class="blocks">
        <BlockList {view} current={block} />
        <div class="jump"><BlockJump labels /></div>
      </div>
      <RideStage {view} {block} />
    </div>
  {/if}
</div>

<style>
  .ride {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 14px;
    min-height: 0;
  }

  .bar {
    padding: 14px 20px;
    border-radius: 12px;
    background: var(--surface);
  }

  .time span {
    color: var(--muted);
    font-size: 14px;
    line-height: 1.3;
  }

  .timeline {
    display: flex;
    gap: 16px;
    align-items: center;
  }

  .chart {
    flex: 1;
    min-width: 0;
  }

  .time {
    display: grid;
    flex: none;
    min-width: 72px;
  }

  .time strong {
    font-size: 30px;
    font-weight: 600;
    line-height: 1.1;
  }

  .right {
    text-align: right;
  }

  .below {
    display: grid;
    flex: 1;
    grid-template-rows: minmax(0, 1fr);
    grid-template-columns: 470px minmax(0, 1fr);
    gap: 14px;
    min-height: 0;
  }

  .blocks {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    min-height: 0;
    border-radius: 12px;
    background: var(--surface);
  }

  .jump {
    display: grid;
    justify-items: center;
    padding: 8px;
    border-top: 1px solid var(--border);
  }

  @media (max-width: 800px), (max-height: 500px) {
    .below {
      grid-template-rows: none;
      grid-template-columns: minmax(0, 1fr);
    }

    /* The list scrolls by itself, so it can follow the ride. */
    .blocks {
      grid-template-rows: minmax(0, 70dvh) auto;
    }

    .bar {
      padding: 10px 12px;
    }
  }

  @media (max-height: 500px) and (min-width: 601px) {
    .ride {
      --profile-height: 44px;
      gap: 8px;
    }

    .bar {
      padding: 6px 12px;
    }
  }

  @media (max-width: 600px) {
    .timeline {
      flex-wrap: wrap;
      gap: 8px 16px;
    }

    .right {
      margin-left: auto;
    }

    .chart {
      flex: 1 0 100%;
      order: 1;
    }
  }
</style>
