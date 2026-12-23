import { describe, expect, it } from 'vitest';
import type { FlatBlock } from '../workout/workout';
import { calmHeart, plannedLimits, watchHr } from './hr-limit';

const feed = (values: (number | null)[], limit: number | null = 152) =>
  values.reduce((w, v) => watchHr(w, v, limit), calmHeart);
const beats = (bpm: number | null, seconds: number) => Array<number | null>(seconds).fill(bpm);

describe('watchHr', () => {
  it('tells when the 30 s average is over the limit', () => {
    expect(feed(beats(155, 29)).high).toBe(false);
    expect(feed(beats(155, 30)).high).toBe(true);
    expect(feed(beats(152, 60)).high).toBe(false);
  });

  it('ignores a 10 s peak, however high', () => {
    expect(feed([...beats(145, 60), ...beats(190, 10)]).high).toBe(false);
  });

  it('clears when the average is back', () => {
    expect(feed([...beats(155, 60), ...beats(140, 30)]).high).toBe(false);
  });

  it('stays quiet without a limit or heart rate data', () => {
    expect(feed(beats(180, 60), null).high).toBe(false);
    expect(feed([...beats(155, 60), null]).high).toBe(false);
    expect(feed(beats(null, 60)).high).toBe(false);
  });
});

describe('plannedLimits', () => {
  const block: FlatBlock = {
    index: 2,
    kind: 'on',
    startS: 0,
    durationS: 720,
    powerStart: 0.9,
    powerEnd: 0.9,
  };

  it('turns the limits of the workout into watts', () => {
    const hrLimit = { bpm: 152, afterS: 60 };
    expect(plannedLimits([{ ...block, hrLimit }], 215)).toEqual({
      2: { ...hrLimit, reduceToW: 184 },
    });
    expect(plannedLimits([{ ...block, hrLimit: { ...hrLimit, power: 0.8 } }], 215)).toEqual({
      2: { ...hrLimit, reduceToW: 172 },
    });
    expect(plannedLimits([block], 215)).toEqual({});
  });
});
