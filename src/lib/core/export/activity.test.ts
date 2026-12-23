import { describe, expect, it } from 'vitest';
import { summarize } from './activity';
import { activity, samples, START } from './test-activity';

describe('summarize', () => {
  it('separates elapsed time (wall clock) from timer time (ridden seconds)', () => {
    const s = summarize(activity);
    expect(s.startTime).toEqual(START);
    expect(s.endTime).toEqual(new Date(START.getTime() + 15_000));
    expect(s.elapsedS).toBe(15);
    expect(s.timerS).toBe(5);
  });

  it('integrates distance from speed, one second per sample', () => {
    expect(summarize(activity).distanceM).toBe(40);
  });

  it('averages and maxes each metric over the samples that have it', () => {
    expect(summarize(activity)).toMatchObject({
      avgPowerW: 150,
      maxPowerW: 300,
      avgHrBpm: 135,
      maxHrBpm: 150,
      avgCadenceRpm: 67.5,
      maxCadenceRpm: 100,
    });
  });

  it('estimates calories from mechanical work (kJ ≈ kcal)', () => {
    const minute = Array.from({ length: 60 }, (_, i) => ({
      ...samples[0],
      time: new Date(START.getTime() + i * 1000),
      powerW: 250,
    }));
    expect(summarize({ samples: minute }).kcal).toBe(15);
  });

  it('reports NP, IF and TSS when there is enough data and an FTP', () => {
    const hour = Array.from({ length: 3600 }, (_, i) => ({
      ...samples[0],
      time: new Date(START.getTime() + i * 1000),
      powerW: 250,
    }));
    const s = summarize({ samples: hour, ftpW: 250 });
    expect(s.normalizedPowerW).toBeCloseTo(250, 6);
    expect(s.intensityFactor).toBeCloseTo(1, 6);
    expect(s.tss).toBeCloseTo(100, 6);
    expect(summarize({ samples: hour }).tss).toBeNull();
  });

  it('has no NP below 30 s of data', () => {
    expect(summarize(activity).normalizedPowerW).toBeNull();
  });

  it('rejects an activity without samples', () => {
    expect(() => summarize({ samples: [] })).toThrow(RangeError);
  });
});
