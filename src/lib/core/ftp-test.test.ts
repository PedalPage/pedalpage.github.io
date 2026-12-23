import { describe, expect, it } from 'vitest';
import { ftpTestResult } from './ftp-test';
import { secondsOf, workoutOf } from './test-ride';
import { flatten } from './workout/workout';

const blocks = flatten(
  workoutOf(
    { type: 'steady', durationS: 60, power: 0.5 },
    { type: 'free', durationS: 1200, maxEffort: false },
  ),
);
const test = (from: number, to: number, data = {}, startS = from) =>
  secondsOf(1, from, to, { powerW: 227, hrBpm: 165, ...data }, startS);

describe('ftpTestResult', () => {
  it('takes 95% of the 20 minute average', () => {
    expect(ftpTestResult([...secondsOf(0, 0, 60, {}, -60), ...test(0, 1200)], blocks)).toEqual({
      complete: true,
      averageW: 227,
      ftpW: 216,
      hrBpm: 165,
    });
  });

  it('gives no result for a test cut short, paused or skipped', () => {
    const incomplete = { complete: false };
    expect(ftpTestResult(test(0, 1199), blocks)).toMatchObject(incomplete);
    expect(ftpTestResult([], blocks)).toMatchObject(incomplete);
    const paused = [...test(0, 600), ...test(600, 1200, {}, 700)];
    expect(ftpTestResult(paused, blocks)).toMatchObject(incomplete);
  });

  it('needs the power, but not the heart rate', () => {
    expect(ftpTestResult(test(0, 1200, { hrBpm: null }), blocks)).toMatchObject({ hrBpm: null });
    const gap = [...test(0, 1000), ...test(1000, 1200, { powerW: null })];
    expect(ftpTestResult(gap, blocks)).toMatchObject({ complete: false });
  });

  it('is only for workouts with a 20 minute free block', () => {
    expect(ftpTestResult(test(0, 1200), [blocks[0]])).toBeNull();
  });
});
