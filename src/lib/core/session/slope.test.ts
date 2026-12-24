import { describe, expect, it } from 'vitest';
import { formatSlope, nudgeSlope } from './slope';

describe('nudgeSlope', () => {
  it('stays on clean steps after many clicks', () => {
    let slope = 0;
    for (let i = 0; i < 12; i++) slope = nudgeSlope(slope, -1);
    expect(slope).toBe(-2.4);
    for (let i = 0; i < 12; i++) slope = nudgeSlope(slope, 1);
    expect(formatSlope(slope)).toBe('0.0%');
  });

  it('stops at 10% both ways', () => {
    expect(nudgeSlope(10, 1)).toBe(10);
    expect(nudgeSlope(-10, -1)).toBe(-10);
  });
});

describe('formatSlope', () => {
  it('shows the sign', () => {
    expect(formatSlope(1.2)).toBe('+1.2%');
    expect(formatSlope(-2.4)).toBe('−2.4%');
  });
});
