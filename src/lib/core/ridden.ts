// What was actually ridden, read back from the stored seconds: stretches, targets, pauses.
import type { RecordedSample } from './recording';
import { formatDuration } from './workout/describe';
import { powerAt, type FlatBlock } from './workout/workout';

/**
 * Where a new stretch begins: another block, or a jump within one. A pause does not start one.
 * Expects time order, like everything here.
 */
export function stretchStarts(samples: RecordedSample[]): number[] {
  return samples.flatMap((s, i) => {
    const before = samples[i - 1];
    const follows =
      before?.blockIndex === s.blockIndex &&
      (s.blockOffsetS === undefined || s.blockOffsetS === (before.blockOffsetS ?? 0) + 1);
    return follows ? [] : [i];
  });
}

/** Target of a block in whole watts, without the resume ramp; null for free blocks. */
export function blockTargetW(block: FlatBlock, offsetS: number, ftpW: number): number | null {
  const fraction = powerAt(block, offsetS);
  return fraction === null ? null : Math.round(fraction * ftpW);
}

export interface TargetStep {
  watts: number;
  /** Seconds into the block. */
  fromS: number;
}

/** Shorter steps are clicks on the way to the wanted value. */
const SHORTEST_STEP_S = 10;

/**
 * The targets of a steady block one after the other, beginning with the planned one. Null if
 * they are not known second by second (ramps, free blocks, blocks not ridden, old rides).
 */
export function targetSteps(
  samples: RecordedSample[],
  planned: FlatBlock,
  ftpW: number,
): TargetStep[] | null {
  if (planned.powerStart !== planned.powerEnd) return null;
  const plannedW = blockTargetW(planned, 0, ftpW);
  if (plannedW === null) return null;
  const held: (TargetStep & { seconds: number })[] = [];
  for (const { blockIndex, blockOffsetS = 0, targetW } of samples) {
    if (blockIndex !== planned.index || targetW === undefined || targetW === null) continue;
    const last = held.at(-1);
    if (last?.watts === targetW) last.seconds++;
    else held.push({ watts: targetW, fromS: blockOffsetS, seconds: 1 });
  }
  if (held.length === 0) return null;
  const steps: TargetStep[] = [{ watts: plannedW, fromS: 0 }];
  for (const step of held) {
    const { watts, fromS, seconds } = step;
    const kept = seconds >= SHORTEST_STEP_S || step === held.at(-1);
    if (kept && watts !== steps[steps.length - 1].watts) {
      steps.push({ watts, fromS });
    }
  }
  return steps;
}

/** E.g. `194 → 185 W from 8:00`, or just `194 W`. */
export const formatSteps = ([first, ...rest]: TargetStep[]): string =>
  rest.length === 0
    ? `${first.watts} W`
    : `${first.watts} → ` +
      rest.map((s) => `${s.watts} W from ${formatDuration(s.fromS)}`).join(' → ');

export interface Pause {
  /** Ridden seconds before it. */
  atS: number;
  blockIndex: number;
  /** Seconds into the block; unknown in old rides. */
  blockOffsetS: number | undefined;
  lengthS: number;
}

export function pausesOf(samples: RecordedSample[]): Pause[] {
  return samples.slice(1).flatMap((s, i) => {
    const before = samples[i];
    const lengthS = Math.round((s.t - before.t) / 1000) - 1;
    // A gap of one second is timer drift caught up, see Ride.
    if (lengthS < 2) return [];
    const { blockIndex, blockOffsetS } = before;
    const offset = blockOffsetS === undefined ? undefined : blockOffsetS + 1;
    return [{ atS: i + 1, blockIndex, blockOffsetS: offset, lengthS }];
  });
}
