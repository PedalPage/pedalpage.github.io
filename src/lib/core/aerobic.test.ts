import { describe, expect, it } from 'vitest';
import { aerobicStats } from './aerobic';
import { secondsOf, workoutOf } from './test-ride';
import { flatten } from './workout/workout';

const stats = (samples: Parameters<typeof aerobicStats>[0], durationS = 3000) =>
  aerobicStats(samples, flatten(workoutOf({ type: 'steady', durationS, power: 0.75 }))[0], 200);

describe('aerobicStats', () => {
  it('averages the last 4 minutes of blocks of 8 minutes or more', () => {
    const rising = (s: number) => ({ hrBpm: s < 240 ? 120 : 140 });
    expect(stats(secondsOf(0, 0, 480, rising)).endHrBpm).toBe(140);
    expect(stats(secondsOf(0, 0, 479, rising)).endHrBpm).toBeNull();
  });

  it('compares power per heartbeat in the halves after the first 10 minutes', () => {
    const drift = (s: number) => ({ hrBpm: s < 600 ? 90 : s < 1800 ? 120 : 125 });
    expect(stats(secondsOf(0, 0, 3000, drift)).decoupling).toBeCloseTo(4, 5);
    expect(stats(secondsOf(0, 0, 2399, drift)).decoupling).toBeNull();
  });

  it('leaves out seconds without heart rate and tells when there are many', () => {
    const gaps = (share: number) => (s: number) => ({ hrBpm: s % 100 < share ? null : 130 });
    expect(stats(secondsOf(0, 0, 3000, gaps(5)))).toMatchObject({ endHrBpm: 130, doubts: [] });
    expect(stats(secondsOf(0, 0, 3000, gaps(20))).doubts).toEqual(['heart rate gaps']);
    expect(stats(secondsOf(0, 0, 3000, { hrBpm: null }))).toEqual({
      endHrBpm: null,
      decoupling: null,
      doubts: [],
    });
  });

  it('tells about pauses and changed targets', () => {
    const samples = [
      ...secondsOf(0, 0, 500, { targetW: 150 }),
      ...secondsOf(0, 500, 1000, { targetW: 140 }, 600),
    ];
    expect(stats(samples).doubts).toEqual(['pause', 'target changed']);
  });
});
