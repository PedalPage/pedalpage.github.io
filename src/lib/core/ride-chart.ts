// Data for the chart of a finished ride: power, heart rate and cadence over ridden time.
import type { RecordedSample } from './recording';
import { blockTargetW, stretchStarts } from './ridden';
import type { FlatBlock } from './workout/workout';

export type Metric = 'powerW' | 'hrBpm' | 'cadenceRpm';

export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}

export interface RidePanel {
  metric: Metric;
  /** Averages of `RideChart.everyS` seconds each; null where nothing was measured. */
  values: (number | null)[];
  scale: Scale;
}

/** A stretch ridden in one block without a jump, in ridden seconds, with its targets. */
export interface BlockRun {
  block: FlatBlock;
  fromS: number;
  toS: number;
  /** Outline of the target: ridden second and watts. Empty in free blocks. */
  target: [number, number][];
}

export interface RideChart {
  durationS: number;
  everyS: number;
  panels: RidePanel[];
  runs: BlockRun[];
}

const STEPS = [5, 10, 20, 25, 50, 100, 200, 500, 1000];
const TIME_STEPS = [5, 10, 30, 60, 120, 300, 600, 900, 1800, 3600];

/** Rounds the range outwards to a step that gives at most about four intervals. */
export function scaleOf(low: number, high: number): Scale {
  const step = STEPS.find((s) => (high - low) / s <= 4) ?? 2000;
  const min = Math.floor(low / step) * step;
  const max = Math.max(min + step, Math.ceil(high / step) * step);
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);
  return { min, max, ticks };
}

/** Whole seconds to label on the time axis, eight at most after the 0. */
export function timeTicks(durationS: number): number[] {
  const step = TIME_STEPS.find((s) => durationS / s <= 8) ?? 7200;
  return Array.from({ length: Math.floor(durationS / step) + 1 }, (_, i) => i * step);
}

function averages(values: (number | null)[], every: number): (number | null)[] {
  return Array.from({ length: Math.ceil(values.length / every) }, (_, i) => {
    const known = values.slice(i * every, (i + 1) * every).filter((v) => v !== null);
    return known.length === 0 ? null : known.reduce((a, b) => a + b, 0) / known.length;
  });
}

function blockRuns(samples: RecordedSample[], blocks: FlatBlock[], ftpW: number): BlockRun[] {
  const starts = stretchStarts(samples);
  return starts.flatMap((fromS, n) => {
    const toS = starts[n + 1] ?? samples.length;
    const block = blocks[samples[fromS].blockIndex];
    if (!block) return [];
    const targets = samples.slice(fromS, toS).map(({ targetW, blockOffsetS }, i) =>
      // Rides from before the targets were stored show the final one for the whole block.
      targetW === undefined ? blockTargetW(block, blockOffsetS ?? i, ftpW) : targetW,
    );
    return [{ block, fromS, toS, target: stairs(targets, fromS) }];
  });
}

/** Corners of the target's outline: a point where it changes, before and after. */
function stairs(targets: (number | null)[], fromS: number): [number, number][] {
  return targets.flatMap((w, i): [number, number][] => {
    if (w === null) return [];
    const [before, after] = [targets[i - 1], targets[i + 1]];
    return [
      ...(before === w ? [] : [[fromS + i, w] as [number, number]]),
      ...(after === w ? [] : [[fromS + i + 1, w] as [number, number]]),
    ];
  });
}

/** Expects the samples in time order. Metrics that were never measured get no panel. */
export function rideChart(
  samples: RecordedSample[],
  blocks: FlatBlock[],
  ftpW: number,
  maxPoints = 600,
): RideChart {
  const everyS = Math.max(1, Math.ceil(samples.length / maxPoints));
  const runs = blockRuns(samples, blocks, ftpW);
  const targets: Record<Metric, number[]> = {
    powerW: runs.flatMap((r) => r.target.map(([, w]) => w)),
    hrBpm: [],
    cadenceRpm: runs.flatMap((r) => r.block.cadence ?? []),
  };
  const panels = (['powerW', 'hrBpm', 'cadenceRpm'] as const).flatMap((metric) => {
    const values = averages(
      samples.map((s) => s[metric]),
      everyS,
    );
    const known = values.filter((v) => v !== null);
    if (known.length === 0) return [];
    const all = [...known, ...targets[metric]];
    // Heart rate never gets near zero, so its axis starts where the data does.
    const low = metric === 'hrBpm' ? Math.min(...all) : 0;
    return [{ metric, values, scale: scaleOf(low, Math.max(...all)) }];
  });
  return { durationS: samples.length, everyS, panels, runs };
}

/** SVG polylines on a 100 x 100 box, y downwards; missing values split the line. */
export function panelLines({ values, scale }: RidePanel): string[] {
  const lines: string[][] = [[]];
  values.forEach((value, i) => {
    if (value === null) return void lines.push([]);
    const x = ((i + 0.5) / values.length) * 100;
    lines[lines.length - 1].push(`${x.toFixed(2)},${heightOf(value, scale).toFixed(1)}`);
  });
  return lines.filter((points) => points.length > 1).map((points) => points.join(' '));
}

/** Distance from the top of the panel, in percent. */
export const heightOf = (value: number, { min, max }: Scale): number =>
  100 - ((value - min) / (max - min)) * 100;
