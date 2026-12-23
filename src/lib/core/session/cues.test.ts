import { describe, expect, it } from 'vitest';
import type { FlatBlock } from '../workout/workout';
import { cuesOf, drinkDue, textAt } from './cues';
import { createSession } from './session';

const steady = { kind: 'steady', powerStart: 0.5, powerEnd: 0.5 } as const;
const blocks: FlatBlock[] = [
  {
    ...steady,
    index: 0,
    startS: 0,
    durationS: 100,
    texts: [
      { offsetS: 60, message: 'Drink now' },
      { offsetS: 65, message: '85-90 rpm' },
    ],
  },
  { ...steady, index: 1, startS: 100, durationS: 50, powerStart: 0.9, powerEnd: 0.9 },
];
const at = (positionS: number, elapsedS = positionS) => ({
  ...createSession(),
  positionS,
  elapsedS,
});
const tick = (positionS: number, drinkEveryS: number | null = null) =>
  cuesOf(at(positionS - 1), at(positionS), blocks, drinkEveryS);

describe('cuesOf', () => {
  it('counts down the last 3 seconds of a block, then marks the change', () => {
    expect([96, 97, 98, 99, 100, 101].map((s) => tick(s))).toEqual([
      [],
      ['countdown'],
      ['countdown'],
      ['countdown'],
      ['harder'],
      [],
    ]);
  });

  it('marks the end of the workout too', () => {
    expect(tick(150)).toEqual(['easier']);
  });

  it('tells whether the next block is harder, from the end of a ramp to the start of the next', () => {
    const change = (from: Partial<FlatBlock>, to: Partial<FlatBlock>) =>
      cuesOf(
        at(99),
        at(100),
        [
          { ...blocks[0], ...from },
          { ...blocks[1], ...to },
        ],
        null,
      );
    const free = { powerStart: null, powerEnd: null };
    expect(change({ powerEnd: 0.7 }, { powerStart: 0.6 })).toEqual(['easier']);
    expect(change({ powerEnd: 0.7 }, { powerStart: 0.7 })).toEqual(['change']);
    expect(change({}, { kind: 'free', ...free })).toEqual(['change']);
    expect(change({ kind: 'free', ...free }, {})).toEqual(['change']);
    expect(change({}, { kind: 'max-effort', ...free })).toEqual(['harder']);
  });

  it('is silent in a pause and when jumping', () => {
    expect(cuesOf(at(98), at(98), blocks, 98)).toEqual([]);
    expect(cuesOf(at(20), at(100, 20), blocks, null)).toEqual([]);
  });

  it('reminds to drink by ridden time', () => {
    expect(tick(40, 40)).toEqual(['drink']);
    expect(tick(41, 40)).toEqual([]);
  });
});

describe('drinkDue', () => {
  it('shows for 20 seconds', () => {
    expect([0, 899, 900, 919, 920, 1800].map((s) => drinkDue(s, 900))).toEqual([
      false,
      false,
      true,
      true,
      false,
      true,
    ]);
    expect(drinkDue(900, null)).toBe(false);
  });
});

describe('textAt', () => {
  it('shows a text for 10 seconds, or until the next one', () => {
    expect([59, 60, 64, 65, 74, 75].map((s) => textAt(blocks, s))).toEqual([
      null,
      'Drink now',
      'Drink now',
      '85-90 rpm',
      '85-90 rpm',
      null,
    ]);
    expect(textAt(blocks, 120)).toBeNull();
  });

  it('shows a text as long as it asks for, and never brings an old one back', () => {
    const texts = [
      { offsetS: 0, message: 'Long', durationS: 60 },
      { offsetS: 20, message: 'Short', durationS: 5 },
    ];
    const long = [{ ...blocks[0], texts }];
    expect([15, 20, 24, 25, 40].map((s) => textAt(long, s))).toEqual([
      'Long',
      'Short',
      'Short',
      null,
      null,
    ]);
  });
});
