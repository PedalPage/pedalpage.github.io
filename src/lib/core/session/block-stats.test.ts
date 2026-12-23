import { describe, expect, it } from 'vitest';
import {
  addSample,
  blockAverages,
  blockStatsOf,
  type BlockSample,
  riddenKcal,
} from './block-stats';

const sample = (
  blockIndex: number,
  powerW: number | null,
  hrBpm: number | null,
  cadenceRpm: number | null,
): BlockSample => ({ blockIndex, powerW, hrBpm, cadenceRpm });

describe('block stats', () => {
  it('averages each metric per block', () => {
    const stats = blockStatsOf([
      sample(0, 100, 120, 80),
      sample(0, 200, 130, 90),
      sample(1, 300, 150, 95),
    ]);
    expect(blockAverages(stats, 0)).toEqual({
      powerW: 150,
      hrBpm: 125,
      cadenceRpm: 85,
      seconds: 2,
    });
    expect(blockAverages(stats, 1)).toEqual({
      powerW: 300,
      hrBpm: 150,
      cadenceRpm: 95,
      seconds: 1,
    });
  });

  it('counts zero power and zero cadence seconds', () => {
    const stats = blockStatsOf([sample(0, 200, 120, 90), sample(0, 0, 120, 0)]);
    expect(blockAverages(stats, 0)).toMatchObject({ powerW: 100, cadenceRpm: 45 });
  });

  it('leaves out seconds where a metric is missing', () => {
    const stats = blockStatsOf([sample(0, 200, null, 90), sample(0, 100, 140, null)]);
    expect(blockAverages(stats, 0)).toEqual({
      powerW: 150,
      hrBpm: 140,
      cadenceRpm: 90,
      seconds: 2,
    });
  });

  it('accumulates a block ridden twice', () => {
    const stats = blockStatsOf([
      sample(0, 100, 120, 80),
      sample(1, 300, 150, 95),
      sample(0, 200, 130, 90),
    ]);
    expect(blockAverages(stats, 0)).toMatchObject({ powerW: 150, seconds: 2 });
  });

  it('is null for a block not ridden yet, or a metric never seen', () => {
    const stats = blockStatsOf([sample(0, 100, null, null)]);
    expect(blockAverages(stats, 1)).toBeNull();
    expect(blockAverages(stats, 0)).toEqual({
      powerW: 100,
      hrBpm: null,
      cadenceRpm: null,
      seconds: 1,
    });
  });

  it('adds live samples without changing earlier stats', () => {
    const before = blockStatsOf([sample(0, 100, 120, 80)]);
    const after = addSample(before, sample(0, 200, 130, 90));
    expect(blockAverages(before, 0)?.powerW).toBe(100);
    expect(blockAverages(after, 0)?.powerW).toBe(150);
  });

  it('estimates the calories from the work of all blocks', () => {
    const block = (index: number, w: number | null) =>
      Array.from({ length: 1000 }, () => sample(index, w, null, null));
    expect(riddenKcal(blockStatsOf([...block(0, 100), ...block(1, 200), ...block(2, null)]))).toBe(
      300,
    );
    expect(riddenKcal({})).toBe(0);
  });
});
