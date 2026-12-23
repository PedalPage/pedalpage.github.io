// Two rides of the same workout side by side. The heart rate at the same power shows the form.
import type { RecordedSample, RecordedSession } from './recording';
import { pausesOf } from './ridden';
import { blockAverages, blockStatsOf, type BlockAverages } from './session/block-stats';
import { flatten, type FlatBlock, type Workout } from './workout/workout';

export interface RideData {
  session: RecordedSession;
  samples: RecordedSample[];
}

export interface ComparedBlock {
  block: FlatBlock;
  now: BlockAverages;
  before: BlockAverages;
  /** What makes the comparison unfair. */
  doubts: string[];
}

const CADENCE_RPM = 3;
const POWER_SHARE = 0.02;
const LENGTH_SHARE = 0.1;
const HR_NOISE_BPM = 3;

/** The same blocks by length and share of FTP, whatever the name. */
export function sameWorkout(a: Workout, b: Workout): boolean {
  const shape = (w: Workout) =>
    JSON.stringify(flatten(w).map((x) => [x.durationS, x.powerStart, x.powerEnd]));
  return shape(a) === shape(b);
}

const difference = (a: number | null, b: number | null) =>
  a === null || b === null ? 0 : Math.abs(a - b);

export function compareRides(now: RideData, before: RideData): ComparedBlock[] {
  const [stats, statsBefore] = [blockStatsOf(now.samples), blockStatsOf(before.samples)];
  const paused = [now, before].map((r) => new Set(pausesOf(r.samples).map((p) => p.blockIndex)));
  return flatten(now.session.workout).flatMap((block) => {
    const [a, b] = [blockAverages(stats, block.index), blockAverages(statsBefore, block.index)];
    if (!a || !b) return [];
    const doubts = [
      difference(a.powerW, b.powerW) > POWER_SHARE * (b.powerW ?? 0) && 'different power',
      difference(a.cadenceRpm, b.cadenceRpm) >= CADENCE_RPM && 'different cadence',
      difference(a.seconds, b.seconds) > LENGTH_SHARE * b.seconds && 'different length',
      paused.some((p) => p.has(block.index)) && 'pause',
    ].filter((d) => d !== false);
    return [{ block, now: a, before: b, doubts }];
  });
}

/** Differences under 3 bpm are noise. */
export function hrTrend(now: number | null, before: number | null): 'lower' | 'higher' | 'same' {
  if (now === null || before === null || Math.abs(now - before) < HR_NOISE_BPM) return 'same';
  return now < before ? 'lower' : 'higher';
}
