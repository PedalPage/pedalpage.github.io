<script lang="ts">
  import { currentBlock } from '#lib/core/session/session';
  import { blockName, formatDuration, formatTarget } from '#lib/core/workout/describe';
  import {
    blockHeights,
    blockZone,
    profileTop,
    traceLines,
    type PowerTrace,
  } from '#lib/core/workout/profile';
  import { totalDurationS, type FlatBlock } from '#lib/core/workout/workout';

  interface Props {
    blocks: FlatBlock[];
    ftpW: number | undefined;
    /** Measured power, drawn over the blocks. */
    trace?: PowerTrace;
    /** Position in the workout; without it the profile is a static preview. */
    positionS?: number;
  }
  let { blocks, ftpW, trace = [], positionS }: Props = $props();

  const total = $derived(totalDurationS(blocks));
  const top = $derived(profileTop(blocks));
  const lines = $derived(ftpW === undefined ? [] : traceLines(blocks, trace, top, ftpW));
  const current = $derived(positionS === undefined ? null : currentBlock(blocks, positionS));
  const percent = (s: number) => `${(s / total) * 100}%`;

  function color(block: FlatBlock): string {
    const zone = blockZone(block);
    return zone === null ? 'var(--border)' : `var(--zone-${zone})`;
  }

  function shape(block: FlatBlock): string {
    const [left, right] = blockHeights(block, top);
    return `polygon(0 ${100 - left}%, 100% ${100 - right}%, 100% 100%, 0 100%)`;
  }
</script>

<div class="profile" role="img" aria-label="Workout profile, {formatDuration(total)}">
  {#each blocks as block (block.index)}
    <div
      class="block"
      style:width={percent(block.durationS)}
      title="{blockName(block)} · {formatTarget(block, ftpW)} · {formatDuration(block.durationS)}"
    >
      <div style:clip-path={shape(block)} style:background={color(block)}></div>
    </div>
  {/each}
  {#if positionS !== undefined}
    <div class="shadow" style:width={percent(positionS)}></div>
  {/if}
  <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {#each lines as points, i (i)}
      <polyline {points} />
    {/each}
  </svg>
  {#if positionS !== undefined}
    <div class="cursor" style:left={percent(positionS)}></div>
  {/if}
  {#if current}
    <div
      class="current"
      style:left={percent(current.startS)}
      style:width={percent(current.durationS)}
    ></div>
  {/if}
</div>

<style>
  .profile {
    position: relative;
    display: flex;
    height: var(--profile-height, 84px);
    margin-bottom: 7px;
  }

  .block {
    flex: none;
    height: 100%;
    padding: 0 1px;
  }

  .block > div {
    height: 100%;
  }

  .shadow,
  .cursor,
  svg {
    position: absolute;
    top: 0;
    height: 100%;
    pointer-events: none;
  }

  .shadow {
    left: 0;
    background: rgb(10 12 16 / 62%);
  }

  .cursor {
    width: 3px;
    margin-left: -1px;
    background: var(--text);
  }

  svg {
    left: 0;
    width: 100%;
  }

  polyline {
    fill: none;
    stroke: var(--text);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }

  .current {
    position: absolute;
    bottom: -7px;
    height: 4px;
    border-radius: 2px;
    background: var(--text);
  }
</style>
