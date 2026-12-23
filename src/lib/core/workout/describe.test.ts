import { describe, expect, it } from 'vitest';
import { formatDuration, formatTarget, formatTargets } from './describe';

describe('formatDuration', () => {
  it.each([
    [45, '0:45'],
    [720, '12:00'],
    [5405, '1:30:05'],
  ])('%i s is %s', (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe('formatTarget', () => {
  const steady = { powerStart: 0.9, powerEnd: 0.9 };
  const ramp = { powerStart: 0.5, powerEnd: 0.75 };

  it('shows watts when the FTP is known, else percent of FTP', () => {
    expect(formatTarget(steady, 250)).toBe('225 W');
    expect(formatTarget(steady, undefined)).toBe('90%');
  });

  it('shows both ends of a ramp', () => {
    expect(formatTarget(ramp, 200)).toBe('100–150 W');
    expect(formatTarget(ramp, undefined)).toBe('50–75%');
  });

  it('shows no target for free blocks', () => {
    expect(formatTarget({ powerStart: null, powerEnd: null }, 200)).toBe('—');
  });
});

describe('formatTargets', () => {
  it('adds the cadence when the block has one', () => {
    const block = { powerStart: 0.9, powerEnd: 0.9 };
    expect(formatTargets({ ...block, cadence: 88 }, 200)).toBe('180 W, 88 rpm');
    expect(formatTargets(block, 200)).toBe('180 W');
  });
});
