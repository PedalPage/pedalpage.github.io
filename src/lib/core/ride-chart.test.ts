import { describe, expect, it } from 'vitest';
import type { RecordedSample } from './recording';
import { heightOf, panelLines, rideChart, scaleOf, timeTicks } from './ride-chart';
import type { FlatBlock } from './workout/workout';

const blocks: FlatBlock[] = [
  { index: 0, kind: 'warmup', startS: 0, durationS: 10, powerStart: 0.5, powerEnd: 1 },
  { index: 1, kind: 'steady', startS: 10, durationS: 10, powerStart: 1, powerEnd: 1, cadence: 95 },
  { index: 2, kind: 'free', startS: 20, durationS: 10, powerStart: null, powerEnd: null },
];

const ridden = (blockIndex: number, from: number, to: number, data = {}): RecordedSample[] =>
  Array.from({ length: to - from }, (_, i) => ({
    sessionId: 1,
    t: 0,
    blockIndex,
    blockOffsetS: from + i,
    powerW: 100,
    hrBpm: 120,
    cadenceRpm: 90,
    speedKmh: null,
    ...data,
  }));

describe('scaleOf', () => {
  it('rounds outwards to even steps', () => {
    expect(scaleOf(0, 238)).toEqual({ min: 0, max: 300, ticks: [0, 100, 200, 300] });
    expect(scaleOf(69, 150)).toEqual({ min: 50, max: 150, ticks: [50, 75, 100, 125, 150] });
  });

  it('has a height even when all values are the same', () => {
    expect(scaleOf(120, 120)).toEqual({ min: 120, max: 125, ticks: [120, 125] });
    expect(scaleOf(0, 0).max).toBeGreaterThan(0);
  });
});

describe('timeTicks', () => {
  it('fits short and long rides', () => {
    expect(timeTicks(25)).toEqual([0, 5, 10, 15, 20, 25]);
    expect(timeTicks(4080)).toEqual([0, 600, 1200, 1800, 2400, 3000, 3600]);
  });
});

describe('rideChart', () => {
  it('lays the blocks out in ridden time with their targets', () => {
    const { runs, durationS } = rideChart(
      [...ridden(0, 0, 10), ...ridden(1, 0, 4), ...ridden(2, 0, 5)],
      blocks,
      200,
    );
    expect(durationS).toBe(19);
    expect(runs.map(({ fromS, toS }) => [fromS, toS])).toEqual([
      [0, 10],
      [10, 14],
      [14, 19],
    ]);
    expect(runs[0].target[0]).toEqual([0, 100]);
    expect(runs[0].target.at(-1)).toEqual([10, 190]);
    expect(runs[1].target).toEqual([
      [10, 200],
      [14, 200],
    ]);
    expect(runs[2].target).toEqual([]);
  });

  it('shows a changed target only from the change on', () => {
    const samples = [...ridden(1, 0, 6, { targetW: 200 }), ...ridden(1, 6, 10, { targetW: 185 })];
    expect(rideChart(samples, blocks, 200).runs[0].target).toEqual([
      [0, 200],
      [6, 200],
      [6, 185],
      [10, 185],
    ]);
  });

  it('starts a new run when the rider goes back to the start of a block', () => {
    const { runs } = rideChart([...ridden(0, 0, 5), ...ridden(0, 0, 3)], blocks, 200);
    expect(runs.map((r) => [r.fromS, r.toS, r.target[0][1]])).toEqual([
      [0, 5, 100],
      [5, 8, 100],
    ]);
  });

  it('averages long rides down to the given number of points', () => {
    const samples = ridden(1, 0, 10).map((s, i) => ({ ...s, powerW: i % 2 ? 200 : 100 }));
    const { everyS, panels } = rideChart(samples, blocks, 200, 5);
    expect(everyS).toBe(2);
    expect(panels[0].values).toEqual([150, 150, 150, 150, 150]);
  });

  it('leaves out what was never measured and makes room for the targets', () => {
    const { panels } = rideChart(ridden(1, 0, 10, { hrBpm: null }), blocks, 300);
    expect(panels.map((p) => p.metric)).toEqual(['powerW', 'cadenceRpm']);
    expect(panels[0].scale.max).toBeGreaterThanOrEqual(300);
  });
});

describe('panelLines', () => {
  const scale = { min: 0, max: 100, ticks: [] };

  it('splits the line where values are missing', () => {
    const values = [0, 50, null, 100, 100];
    expect(panelLines({ metric: 'powerW', values, scale })).toEqual([
      '10.00,100.0 30.00,50.0',
      '70.00,0.0 90.00,0.0',
    ]);
  });

  it('measures heights from the top', () => {
    expect(heightOf(25, scale)).toBe(75);
  });
});
