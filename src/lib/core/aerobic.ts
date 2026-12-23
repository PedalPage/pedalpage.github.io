// How the heart rate behaved in the long blocks of a ride.
import type { RecordedSample } from './recording';
import { pausesOf, stretchStarts, targetSteps } from './ridden';
import type { FlatBlock } from './workout/workout';

export interface AerobicStats {
  /** Average of the last 4 minutes; null for short blocks or without data. */
  endHrBpm: number | null;
  /** Percent of power per heartbeat lost from the first half to the second. */
  decoupling: number | null;
  /** What makes the numbers less reliable. */
  doubts: ('heart rate gaps' | 'pause' | 'target changed')[];
}

const END_S = 240;
const SHORTEST_FOR_END_S = 480;
const SHORTEST_FOR_DECOUPLING_S = 2400;
const SKIPPED_S = 600;
const MISSING_ALLOWED = 0.1;

const mean = (values: number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

/** The longest stretch ridden of a block without jumping. */
export function longestStretch(samples: RecordedSample[], blockIndex: number): RecordedSample[] {
  const starts = stretchStarts(samples);
  return starts
    .map((from, i) => samples.slice(from, starts[i + 1]))
    .filter((stretch) => stretch[0].blockIndex === blockIndex)
    .reduce<RecordedSample[]>((a, b) => (b.length > a.length ? b : a), []);
}

function efficiency(samples: RecordedSample[]): number | null {
  const known = samples.filter((s) => s.hrBpm !== null && s.powerW !== null);
  const watts = mean(known.map((s) => s.powerW ?? 0));
  const bpm = mean(known.map((s) => s.hrBpm ?? 0));
  return watts && bpm ? watts / bpm : null;
}

function decouplingOf(stretch: RecordedSample[]): number | null {
  const counted = stretch.slice(SKIPPED_S);
  const half = Math.floor(counted.length / 2);
  const first = efficiency(counted.slice(0, half));
  const second = efficiency(counted.slice(-half));
  return first && second ? ((first - second) / first) * 100 : null;
}

/** `planned` is the block as authored, without fine-tuning. */
export function aerobicStats(
  samples: RecordedSample[],
  planned: FlatBlock,
  ftpW: number,
): AerobicStats {
  const stretch = longestStretch(samples, planned.index);
  const hr = stretch.map((s) => s.hrBpm);
  const steady = planned.powerStart !== null && planned.powerStart === planned.powerEnd;
  const endHrBpm =
    stretch.length >= SHORTEST_FOR_END_S ? mean(hr.slice(-END_S).filter((v) => v !== null)) : null;
  const decoupling =
    steady && stretch.length >= SHORTEST_FOR_DECOUPLING_S ? decouplingOf(stretch) : null;
  if (endHrBpm === null && decoupling === null) return { endHrBpm, decoupling, doubts: [] };
  const missing = hr.filter((v) => v === null).length;
  const changed = targetSteps(stretch, planned, ftpW)?.some((step) => step.fromS > 0);
  return {
    endHrBpm,
    decoupling,
    doubts: [
      ...(missing > MISSING_ALLOWED * hr.length ? (['heart rate gaps'] as const) : []),
      ...(pausesOf(stretch).length > 0 ? (['pause'] as const) : []),
      ...(changed ? (['target changed'] as const) : []),
    ],
  };
}
