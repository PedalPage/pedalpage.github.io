// Per-block averages, kept as running sums so a live session adds one sample per second.
// Only ridden (not paused) seconds are fed in; zeros count, missing values (null) do not.
import { kcalOfWork } from '../metrics';

export interface BlockSample {
  blockIndex: number;
  powerW: number | null;
  hrBpm: number | null;
  cadenceRpm: number | null;
}

interface Sum {
  total: number;
  count: number;
}

interface BlockSums {
  seconds: number;
  power: Sum;
  hr: Sum;
  cadence: Sum;
}

export type BlockStats = Readonly<Record<number, BlockSums>>;

export interface BlockAverages {
  powerW: number | null;
  hrBpm: number | null;
  cadenceRpm: number | null;
  seconds: number;
}

const EMPTY: BlockSums = {
  seconds: 0,
  power: { total: 0, count: 0 },
  hr: { total: 0, count: 0 },
  cadence: { total: 0, count: 0 },
};

const add = (s: Sum, v: number | null): Sum =>
  v === null ? s : { total: s.total + v, count: s.count + 1 };

const mean = (s: Sum) => (s.count === 0 ? null : s.total / s.count);

export function addSample(stats: BlockStats, sample: BlockSample): BlockStats {
  const b = stats[sample.blockIndex] ?? EMPTY;
  return {
    ...stats,
    [sample.blockIndex]: {
      seconds: b.seconds + 1,
      power: add(b.power, sample.powerW),
      hr: add(b.hr, sample.hrBpm),
      cadence: add(b.cadence, sample.cadenceRpm),
    },
  };
}

/** Stats from stored samples, e.g. for the history page. */
export function blockStatsOf(samples: BlockSample[]): BlockStats {
  return samples.reduce(addSample, {});
}

/** Averages of one block; null if the block has not been ridden. */
export function blockAverages(stats: BlockStats, blockIndex: number): BlockAverages | null {
  const b = stats[blockIndex];
  if (!b) return null;
  return {
    powerW: mean(b.power),
    hrBpm: mean(b.hr),
    cadenceRpm: mean(b.cadence),
    seconds: b.seconds,
  };
}

/** Estimated kcal of the whole ride so far. */
export function riddenKcal(stats: BlockStats): number {
  return kcalOfWork(Object.values(stats).reduce((sum, b) => sum + b.power.total, 0));
}
