import { describe, expect, it } from 'vitest';
import { blockHeights, blockZone, profileTop, traceLines, type PowerTrace } from './profile';
import { flatten, type Segment } from './workout';

const timeline = (segments: Segment[]) =>
  flatten({ name: '', author: '', description: '', tags: [], segments });

const blocks = timeline([
  { type: 'steady', durationS: 10, power: 0.6 },
  { type: 'ramp', role: 'ramp', durationS: 10, powerStart: 0.6, powerEnd: 1.2 },
  { type: 'free', durationS: 20, maxEffort: false },
]);

describe('blockZone', () => {
  it('uses the middle of a ramp', () => {
    expect(blocks.map(blockZone)).toEqual([2, 3, null]);
  });

  it('folds zone 7 into 6', () => {
    expect(blockZone(timeline([{ type: 'steady', durationS: 10, power: 2 }])[0])).toBe(6);
  });
});

describe('profile heights', () => {
  it('leaves room above the hardest block, and shows 120% of FTP at least', () => {
    expect(profileTop(blocks)).toBeCloseTo(1.32);
    expect(profileTop(blocks.slice(0, 1))).toBe(1.2);
  });

  it('follows the target; free blocks get a fixed height', () => {
    expect(blockHeights(blocks[1], 1.2)).toEqual([50, 100]);
    expect(blockHeights(blocks[2], 1.2)).toEqual([40, 40]);
  });
});

describe('traceLines', () => {
  it('places measured power on the timeline', () => {
    expect(traceLines(blocks, [[100, 200]], 1, 200)).toEqual(['0.00,50.0 2.50,0.0']);
  });

  it('splits the line where a part was skipped', () => {
    const trace: PowerTrace = [[100, 100], [], [100]];
    expect(traceLines(blocks, trace, 1, 200)).toEqual(['0.00,50.0 2.50,50.0', '50.00,50.0']);
  });

  it('leaves out missing values and stays inside the chart', () => {
    expect(traceLines(blocks, [[null, 900]], 1, 200)).toEqual(['2.50,0.0']);
  });

  it('stays inside a block that was shortened after riding it', () => {
    const lines = traceLines(blocks, [Array(15).fill(100)], 1, 200);
    expect(lines[0].split(' ')).toHaveLength(10);
  });

  it('thins out long workouts without breaking the line', () => {
    const long = timeline([{ type: 'steady', durationS: 7200, power: 0.6 }]);
    const lines = traceLines(long, [Array(7200).fill(100)], 1, 200);
    expect(lines).toHaveLength(1);
    expect(lines[0].split(' ')).toHaveLength(600);
  });
});
