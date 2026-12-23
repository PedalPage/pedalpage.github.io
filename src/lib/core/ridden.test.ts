import { describe, expect, it } from 'vitest';
import type { RecordedSample } from './recording';
import { formatSteps, pausesOf, stretchStarts, targetSteps } from './ridden';
import type { FlatBlock } from './workout/workout';

const block: FlatBlock = {
  index: 0,
  kind: 'on',
  startS: 0,
  durationS: 720,
  powerStart: 0.9,
  powerEnd: 0.9,
};

const sample = (s: number, data: Partial<RecordedSample> = {}): RecordedSample => ({
  sessionId: 1,
  t: s * 1000,
  blockIndex: 0,
  blockOffsetS: s,
  powerW: 194,
  hrBpm: 140,
  cadenceRpm: 90,
  speedKmh: null,
  ...data,
});

const seconds = (from: number, to: number, data: Partial<RecordedSample> = {}) =>
  Array.from({ length: to - from }, (_, i) => sample(from + i, data));

describe('stretchStarts', () => {
  it('starts at another block and at a jump, but not at a pause', () => {
    const samples = [
      ...seconds(0, 3),
      sample(3, { t: 60_000 }),
      sample(0, { t: 61_000 }),
      sample(0, { t: 62_000, blockIndex: 1 }),
    ];
    expect(stretchStarts(samples)).toEqual([0, 4, 5]);
  });
});

describe('targetSteps', () => {
  const steps = (samples: RecordedSample[]) => targetSteps(samples, block, 215);

  it('shows when the target was changed', () => {
    const changed = [...seconds(0, 480, { targetW: 194 }), ...seconds(480, 720, { targetW: 185 })];
    expect(steps(changed)).toEqual([
      { watts: 194, fromS: 0 },
      { watts: 185, fromS: 480 },
    ]);
    expect(formatSteps(steps(changed)!)).toBe('194 → 185 W from 8:00');
  });

  it('skips the values clicked through', () => {
    const clicks = [193, 192, 191].map((targetW, i) => sample(100 + i, { targetW }));
    expect(
      steps([
        ...seconds(0, 100, { targetW: 194 }),
        ...clicks,
        ...seconds(103, 200, { targetW: 190 }),
      ]),
    ).toEqual([
      { watts: 194, fromS: 0 },
      { watts: 190, fromS: 103 },
    ]);
  });

  it('starts from the planned value when the whole block was changed', () => {
    expect(steps(seconds(0, 100, { targetW: 185 }))?.map((s) => s.watts)).toEqual([194, 185]);
  });

  it('keeps a change right before the end of the block', () => {
    const late = [...seconds(0, 100, { targetW: 194 }), ...seconds(100, 105, { targetW: 185 })];
    expect(formatSteps(steps(late)!)).toBe('194 → 185 W from 1:40');
  });

  it('shows one value when nothing was changed', () => {
    expect(formatSteps(steps(seconds(0, 100, { targetW: 194 }))!)).toBe('194 W');
  });

  it('does not know the targets of rides from before they were stored', () => {
    expect(steps(seconds(0, 100))).toBeNull();
  });
});

describe('pausesOf', () => {
  it('finds where the rider stopped and for how long', () => {
    const samples = [...seconds(0, 160), sample(160, { t: 169_000 }), sample(161, { t: 170_000 })];
    expect(pausesOf(samples)).toEqual([{ atS: 160, blockIndex: 0, blockOffsetS: 160, lengthS: 9 }]);
  });

  it('ignores timer drift', () => {
    expect(pausesOf([sample(0), sample(1, { t: 1950 })])).toEqual([]);
  });
});
