// The 20 minute FTP test: a free block of exactly 20 minutes in the workout.
import { stretchStarts, pausesOf } from './ridden';
import type { RecordedSample } from './recording';
import type { FlatBlock } from './workout/workout';

const TEST_S = 1200;
const FTP_SHARE = 0.95;
const MISSING_ALLOWED = 0.05;

export type FtpTestResult =
  | { complete: false; reason: string }
  | {
      complete: true;
      averageW: number;
      ftpW: number;
      /** Average of the test, an estimate of the threshold heart rate. */
      hrBpm: number | null;
    };

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Null if the workout has no test in it. */
export function ftpTestResult(
  samples: RecordedSample[],
  planned: FlatBlock[],
): FtpTestResult | null {
  const block = planned.find((b) => b.kind === 'free' && b.durationS === TEST_S);
  if (!block) return null;
  const starts = stretchStarts(samples);
  const test = starts
    .map((from, i) => samples.slice(from, starts[i + 1]))
    .find((s) => s[0].blockIndex === block.index && !s[0].blockOffsetS && s.length >= TEST_S)
    ?.slice(0, TEST_S);
  if (!test) return { complete: false, reason: 'the 20 minutes were not ridden in full' };
  if (pausesOf(test).length > 0) {
    return { complete: false, reason: 'there was a pause in the 20 minutes' };
  }
  const watts = test.map((s) => s.powerW).filter((v) => v !== null);
  if (watts.length < TEST_S * (1 - MISSING_ALLOWED)) {
    return { complete: false, reason: 'too much of the power is missing' };
  }
  const beats = test.map((s) => s.hrBpm).filter((v) => v !== null);
  const averageW = mean(watts);
  return {
    complete: true,
    averageW,
    ftpW: Math.round(averageW * FTP_SHARE),
    hrBpm: beats.length === 0 ? null : mean(beats),
  };
}
