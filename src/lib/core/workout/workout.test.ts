import { describe, expect, it } from 'vitest';
import { flatten, powerAt, totalDurationS, type Workout } from './workout';

const workout = (segments: Workout['segments']): Workout => ({
  name: 'w',
  author: '',
  description: '',
  tags: [],
  segments,
});

describe('flatten', () => {
  it('lays blocks end to end with their start times', () => {
    const blocks = flatten(
      workout([
        { type: 'ramp', role: 'warmup', durationS: 600, powerStart: 0.4, powerEnd: 0.7 },
        { type: 'steady', durationS: 300, power: 0.85, cadence: 90 },
        { type: 'free', durationS: 120, maxEffort: false },
      ]),
    );
    expect(blocks).toEqual([
      { index: 0, kind: 'warmup', startS: 0, durationS: 600, powerStart: 0.4, powerEnd: 0.7 },
      {
        index: 1,
        kind: 'steady',
        startS: 600,
        durationS: 300,
        powerStart: 0.85,
        powerEnd: 0.85,
        cadence: 90,
      },
      { index: 2, kind: 'free', startS: 900, durationS: 120, powerStart: null, powerEnd: null },
    ]);
  });

  it('expands intervals into numbered on/off blocks', () => {
    const blocks = flatten(
      workout([
        {
          type: 'intervals',
          repeat: 2,
          on: { durationS: 60, power: 1.2, cadence: 100 },
          off: { durationS: 30, power: 0.5 },
        },
      ]),
    );
    expect(blocks).toEqual([
      {
        index: 0,
        kind: 'on',
        startS: 0,
        durationS: 60,
        powerStart: 1.2,
        powerEnd: 1.2,
        cadence: 100,
        repeat: { n: 1, of: 2 },
      },
      {
        index: 1,
        kind: 'off',
        startS: 60,
        durationS: 30,
        powerStart: 0.5,
        powerEnd: 0.5,
        repeat: { n: 1, of: 2 },
      },
      {
        index: 2,
        kind: 'on',
        startS: 90,
        durationS: 60,
        powerStart: 1.2,
        powerEnd: 1.2,
        cadence: 100,
        repeat: { n: 2, of: 2 },
      },
      {
        index: 3,
        kind: 'off',
        startS: 150,
        durationS: 30,
        powerStart: 0.5,
        powerEnd: 0.5,
        repeat: { n: 2, of: 2 },
      },
    ]);
  });

  it('marks max efforts as free blocks of their own kind', () => {
    const [b] = flatten(workout([{ type: 'free', durationS: 20, maxEffort: true }]));
    expect(b.kind).toBe('max-effort');
    expect(b.powerStart).toBeNull();
  });
});

describe('totalDurationS', () => {
  it('sums all blocks including repeats', () => {
    const w = workout([
      { type: 'steady', durationS: 300, power: 0.6 },
      {
        type: 'intervals',
        repeat: 3,
        on: { durationS: 40, power: 1 },
        off: { durationS: 20, power: 0.5 },
      },
    ]);
    expect(totalDurationS(flatten(w))).toBe(480);
  });

  it('is 0 for an empty workout', () => {
    expect(totalDurationS([])).toBe(0);
  });
});

describe('powerAt', () => {
  const [ramp, steady, free] = flatten(
    workout([
      { type: 'ramp', role: 'ramp', durationS: 100, powerStart: 0.5, powerEnd: 1.0 },
      { type: 'steady', durationS: 60, power: 0.8 },
      { type: 'free', durationS: 60, maxEffort: false },
    ]),
  );

  it('interpolates linearly inside a ramp', () => {
    expect(powerAt(ramp, 0)).toBe(0.5);
    expect(powerAt(ramp, 50)).toBe(0.75);
    expect(powerAt(ramp, 100)).toBe(1.0);
  });

  it('clamps offsets outside the block', () => {
    expect(powerAt(ramp, -10)).toBe(0.5);
    expect(powerAt(ramp, 150)).toBe(1.0);
  });

  it('is constant for steady blocks and null for free ones', () => {
    expect(powerAt(steady, 30)).toBe(0.8);
    expect(powerAt(free, 30)).toBeNull();
  });
});

describe('texts and limits', () => {
  const blocks = flatten(
    workout([
      {
        type: 'intervals',
        repeat: 2,
        on: { durationS: 60, power: 1 },
        off: { durationS: 30, power: 0.5 },
        texts: [
          { offsetS: 10, message: 'first' },
          { offsetS: 60, message: 'easy' },
          { offsetS: 95, message: 'second' },
          { offsetS: 500, message: 'too late' },
        ],
        hrLimit: { bpm: 160, afterS: 0 },
      },
    ]),
  );

  it('counts text offsets from the start of the whole interval set', () => {
    expect(blocks.map((b) => b.texts)).toEqual([
      [{ offsetS: 10, message: 'first' }],
      [{ offsetS: 0, message: 'easy' }],
      [{ offsetS: 5, message: 'second' }],
      undefined,
    ]);
  });

  it('puts the heart rate limit on the efforts only', () => {
    expect(blocks.map((b) => b.hrLimit?.bpm)).toEqual([160, undefined, 160, undefined]);
  });
});
