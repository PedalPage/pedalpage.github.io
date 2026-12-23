import { describe, expect, it } from 'vitest';
import { onTarget, watchTarget, type TargetWatch } from './off-target';

const feed = (values: (number | null)[], target: number | null = 100, from = settled()) =>
  values.reduce((w: TargetWatch, value) => watchTarget(w, { value, target, blockIndex: 0 }), from);

const settled = () =>
  Array(10)
    .fill(0)
    .reduce(
      (w: TargetWatch) => watchTarget(w, { value: 100, target: 100, blockIndex: 0 }),
      onTarget(0),
    );

describe('watchTarget', () => {
  it('stays quiet within 5% of the target', () => {
    expect(feed([95, 95, 95, 95, 95, 95]).off).toBeNull();
    expect(feed([105, 105, 105, 105, 105, 105]).off).toBeNull();
  });

  it('tells which way the rider is off after 3 seconds outside', () => {
    expect(feed([80, 80]).off).toBeNull();
    expect(feed([80, 80, 80, 80]).off).toBe('low');
    expect(feed([120, 120, 120, 120]).off).toBe('high');
  });

  it('ignores single spikes and values jumping around the target', () => {
    expect(feed([130, 100, 100, 100]).off).toBeNull();
    expect(feed([90, 110, 90, 110, 90, 110, 90, 110]).off).toBeNull();
  });

  it('clears as soon as the average is back', () => {
    const off = feed([80, 80, 80, 80]);
    expect(feed([100, 100], 100, off).off).toBe('low');
    expect(feed([100, 100, 100], 100, off).off).toBeNull();
  });

  it('gives 10 seconds to settle in a new block', () => {
    const next = (w: TargetWatch, n: number) =>
      Array(n)
        .fill(0)
        .reduce((s: TargetWatch) => watchTarget(s, { value: 100, target: 200, blockIndex: 1 }), w);
    const early = next(settled(), 10);
    expect(early.off).toBeNull();
    expect(next(early, 2).off).toBeNull();
    expect(next(early, 3).off).toBe('low');
  });

  it('starts over without a target or a value', () => {
    const off = feed([80, 80, 80, 80]);
    expect(feed([80], null, off).off).toBeNull();
    expect(feed([null], 100, off).off).toBeNull();
  });
});
