<script lang="ts">
  import type { RecordedSample } from '#lib/core/recording';
  import {
    heightOf,
    panelLines,
    rideChart,
    timeTicks,
    type BlockRun,
    type ChartPanel,
    type Metric,
    type Scale,
  } from '#lib/core/ride-chart';
  import { pausesOf } from '#lib/core/ridden';
  import { blockName, formatDuration } from '#lib/core/workout/describe';
  import { blockZone } from '#lib/core/workout/profile';
  import type { FlatBlock } from '#lib/core/workout/workout';

  interface Props {
    samples: RecordedSample[];
    blocks: FlatBlock[];
    ftpW: number;
  }
  let { samples, blocks, ftpW }: Props = $props();

  const NAMES: Record<Metric, { name: string; unit: string }> = {
    powerW: { name: 'Power', unit: 'W' },
    hrBpm: { name: 'Heart rate', unit: 'bpm' },
    cadenceRpm: { name: 'Cadence', unit: 'rpm' },
  };

  const chart = $derived(rideChart(samples, blocks, ftpW));
  const percent = (s: number) => (s / chart.durationS) * 100;

  /** Point under the mouse. */
  let hovered = $state<number>();
  const hoveredS = $derived(hovered === undefined ? 0 : (hovered + 0.5) * chart.everyS);
  const hoveredRun = $derived(chart.runs.find((r) => hoveredS >= r.fromS && hoveredS < r.toS));

  function hover(e: PointerEvent & { currentTarget: HTMLElement }) {
    const plot = e.currentTarget.querySelector('.plot')?.getBoundingClientRect();
    if (!plot) return;
    const share = Math.min(Math.max((e.clientX - plot.left) / plot.width, 0), 0.9999);
    hovered = Math.floor(share * chart.panels[0].values.length);
  }

  function readout({ metric, values }: ChartPanel): string {
    const value = hovered === undefined ? null : values[hovered];
    return value === null ? '—' : `${Math.round(value)} ${NAMES[metric].unit}`;
  }

  function targetShape({ fromS, toS, target }: BlockRun, scale: Scale): string {
    const outline = target.map(([s, w]) => `${percent(s)},${heightOf(w, scale)}`);
    return `${percent(fromS)},100 ${outline.join(' ')} ${percent(toS)},100`;
  }

  const pauses = $derived(pausesOf(samples));
  /** The marker is thin, so a point next to it counts too. */
  const hoveredPause = $derived(
    hovered === undefined
      ? undefined
      : pauses.find(
          (p) => Math.abs(p.atS - hoveredS) <= Math.max(chart.everyS, chart.durationS / 150),
        ),
  );
</script>

{#if chart.panels.length > 0}
  <div
    class="chart"
    role="group"
    aria-label="Power, heart rate and cadence during the ride"
    onpointermove={hover}
    onpointerdown={hover}
    onpointerleave={(e) => {
      // A finger covers the chart, so its values stay after it is lifted.
      if (e.pointerType === 'mouse') hovered = undefined;
    }}
  >
    <p class="when">
      {#if hovered !== undefined}
        {formatDuration(hoveredS)}
        {#if hoveredRun}<span>· {blockName(hoveredRun.block)}</span>{/if}
        {#if hoveredPause}<span>· paused for {formatDuration(hoveredPause.lengthS)}</span>{/if}
      {:else}
        <span>Point at or touch the chart to read the values.</span>
      {/if}
    </p>
    {#each chart.panels as panel (panel.metric)}
      <div class="head">
        <span>{NAMES[panel.metric].name}, {NAMES[panel.metric].unit}</span>
        {#if hovered !== undefined}<strong>{readout(panel)}</strong>{/if}
      </div>
      <div class={['panel', panel.metric]}>
        <div class="axis" aria-hidden="true">
          {#each panel.scale.ticks as tick (tick)}
            <span style:top="{heightOf(tick, panel.scale)}%">{tick}</span>
          {/each}
        </div>
        <div class="plot">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label="{NAMES[panel.metric].name} over time"
          >
            {#if panel.metric === 'powerW'}
              {#each chart.runs.filter((r) => r.target.length > 0) as run (run.fromS)}
                <polygon
                  points={targetShape(run, panel.scale)}
                  fill="var(--zone-{blockZone(run.block)})"
                />
              {/each}
            {/if}
            {#each panel.scale.ticks as tick (tick)}
              {@render level(0, 100, heightOf(tick, panel.scale), 'grid')}
            {/each}
            {#if panel.metric === 'cadenceRpm'}
              {#each chart.runs as { block, fromS, toS } (fromS)}
                {#if block.cadence !== undefined}
                  {@render level(
                    percent(fromS),
                    percent(toS),
                    heightOf(block.cadence, panel.scale),
                    'target',
                  )}
                {/if}
              {/each}
            {/if}
            {#each panelLines(panel) as points, i (i)}
              <polyline {points} />
            {/each}
          </svg>
          {#each pauses as { atS } (atS)}
            <div class="pause" style:left="{percent(atS)}%"></div>
          {/each}
          {#if hovered !== undefined}
            <div class="cursor" style:left="{percent(hoveredS)}%"></div>
          {/if}
        </div>
      </div>
    {/each}
    <div class="times" aria-hidden="true">
      {#each timeTicks(chart.durationS) as s (s)}
        <span style:left="{percent(s)}%">{formatDuration(s)}</span>
      {/each}
    </div>
    <p class="legend">
      Colored areas: target power by zone.
      {#if chart.runs.some((r) => r.block.cadence !== undefined)}
        Dashed line: target cadence.
      {/if}
      {#if pauses.length > 0}Colored vertical line: pause.{/if}
    </p>
  </div>
{/if}

{#snippet level(x1: number, x2: number, y: number, kind: 'grid' | 'target')}
  <line {x1} {x2} y1={y} y2={y} class={kind} />
{/snippet}

<style>
  .chart {
    --axis: 40px;
    container-type: inline-size;
    margin: 16px 0;
    padding: 14px 24px 14px 14px;
    border-radius: 12px;
    background: var(--surface);
    touch-action: pan-y;
  }

  p {
    margin: 0;
  }

  .when {
    padding-left: var(--axis);
    font-weight: 600;
  }

  .when span,
  .legend,
  .head,
  .axis,
  .times {
    color: var(--muted);
    font-size: 14px;
    font-weight: 500;
  }

  .legend {
    padding-left: var(--axis);
  }

  .head {
    display: flex;
    gap: 12px;
    align-items: baseline;
    height: 32px;
    padding: 6px 0 0 var(--axis);
  }

  .head strong {
    color: var(--text);
    font-size: 17px;
    font-weight: 600;
  }

  .panel {
    display: grid;
    grid-template-rows: minmax(0, 1fr);
    grid-template-columns: var(--axis) minmax(0, 1fr);
    height: 100px;
    margin: 8px 0 12px;
  }

  .powerW {
    height: 180px;
  }

  .axis,
  .plot,
  .times {
    position: relative;
  }

  .axis span {
    position: absolute;
    right: 8px;
    line-height: 1;
    transform: translateY(-50%);
  }

  svg {
    position: absolute;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  polygon {
    opacity: var(--area);
  }

  line,
  polyline {
    fill: none;
    vector-effect: non-scaling-stroke;
  }

  polyline {
    stroke: var(--text);
    stroke-width: 1.5;
    stroke-linejoin: round;
  }

  .grid {
    stroke: var(--border);
    stroke-width: 1;
    opacity: 0.5;
  }

  .target {
    stroke: var(--muted);
    stroke-width: 2;
    stroke-dasharray: 6 4;
  }

  .cursor,
  .pause {
    position: absolute;
    top: 0;
    width: 1px;
    height: 100%;
    background: var(--text);
    pointer-events: none;
  }

  .pause {
    width: 3px;
    margin-left: -1px;
    background: var(--changed);
  }

  .times {
    height: 24px;
    margin-left: var(--axis);
  }

  .times span {
    position: absolute;
    transform: translateX(-50%);
  }

  @container (max-width: 480px) {
    .times span:nth-child(even) {
      display: none;
    }
  }
</style>
