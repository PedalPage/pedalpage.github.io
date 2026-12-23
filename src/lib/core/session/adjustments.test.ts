import { describe, expect, it } from 'vitest';
import { flatten } from '../workout/workout';
import { adjustBlocks, nudge, nudgeLength } from './adjustments';

const FTP = 200;
// 0: steady 50% (100 W), 1: ramp 40%..60% (80..120 W), 2: free ride
const blocks = flatten({
  name: '',
  author: '',
  description: '',
  tags: [],
  segments: [
    { type: 'steady', durationS: 60, power: 0.5 },
    { type: 'ramp', role: 'ramp', durationS: 60, powerStart: 0.4, powerEnd: 0.6 },
    { type: 'free', durationS: 60, maxEffort: false },
  ],
});

describe('nudge', () => {
  it('adds watts to the current block', () => {
    let d = nudge({}, blocks[0], 0, 1, FTP);
    d = nudge(d, blocks[0], 0, 1, FTP);
    expect(d).toEqual({ 0: 2 });
  });

  it('adjusts future blocks too, each on its own', () => {
    const d = nudge(nudge({}, blocks[1], 0, -1, FTP), blocks[0], 0, 1, FTP);
    expect(d).toEqual({ 0: 1, 1: -1 });
  });

  it('drops a delta that returns to zero', () => {
    expect(nudge({ 0: 1 }, blocks[0], 0, -1, FTP)).toEqual({});
  });

  it('locks past blocks', () => {
    expect(nudge({}, blocks[0], 1, 1, FTP)).toEqual({});
  });

  it('does not touch free blocks', () => {
    expect(nudge({}, blocks[2], 0, 1, FTP)).toEqual({});
  });

  it('never takes a target below 0 W', () => {
    // the ramp starts at 80 W, so -80 is the limit
    expect(nudge({ 1: -80 }, blocks[1], 0, -1, FTP)).toEqual({ 1: -80 });
    expect(nudge({ 1: -79 }, blocks[1], 0, -5, FTP)).toEqual({ 1: -80 });
  });
});

describe('nudgeLength', () => {
  const at = (index: number, offsetS = 0) => ({ index, offsetS });

  it('changes current and future blocks, free ones too', () => {
    const d = nudgeLength(nudgeLength({}, blocks[0], at(0), 10), blocks[2], at(0), -10);
    expect(d).toEqual({ 0: 10, 2: -10 });
    expect(nudgeLength({ 0: 10 }, blocks[0], at(0), -10)).toEqual({});
  });

  it('locks past blocks', () => {
    expect(nudgeLength({}, blocks[0], at(1), 10)).toEqual({});
  });

  it('keeps at least 10 s', () => {
    expect(nudgeLength({ 1: -50 }, blocks[1], at(0), -10)).toEqual({ 1: -50 });
  });

  it('does not cut the current block below what is ridden of it', () => {
    expect(nudgeLength({}, blocks[0], at(0, 49), -10)).toEqual({ 0: -10 });
    expect(nudgeLength({}, blocks[0], at(0, 50), -10)).toEqual({});
  });
});

describe('adjustBlocks', () => {
  it('moves the later blocks when a length changes', () => {
    const adjusted = adjustBlocks(blocks, {}, FTP, { 0: 30, 1: -10 });
    expect(adjusted.map((b) => [b.startS, b.durationS])).toEqual([
      [0, 90],
      [90, 50],
      [140, 60],
    ]);
  });

  it('shifts both ends of a block by its delta', () => {
    const [steady, ramp, free] = adjustBlocks(blocks, { 0: 10, 1: -20 }, FTP);
    expect([steady.powerStart, steady.powerEnd]).toEqual([0.55, 0.55]);
    expect(ramp.powerStart).toBeCloseTo(0.3, 10);
    expect(ramp.powerEnd).toBeCloseTo(0.5, 10);
    expect(free).toEqual(blocks[2]);
  });

  it('leaves blocks without a delta unchanged', () => {
    expect(adjustBlocks(blocks, {}, FTP)).toEqual(blocks);
  });
});
