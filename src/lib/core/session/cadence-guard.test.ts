import { describe, expect, it } from 'vitest';
import { guardLimits, guardOff, stepGuard, type CadenceGuard } from './cadence-guard';

const feed = (
  cadences: (number | null)[],
  { from = guardOff, targetRpm = undefined as number | undefined, riddenS = 60 } = {},
): CadenceGuard =>
  cadences.reduce((g, cadenceRpm) => stepGuard(g, { cadenceRpm, targetRpm, riddenS }), from);

const active = feed([55, 55, 55, 55, 55]);

describe('stepGuard', () => {
  it('steps in after 5 seconds below 60 rpm', () => {
    expect(feed([55, 55, 55, 55]).active).toBe(false);
    expect(active.active).toBe(true);
  });

  it('lets go after 3 seconds at 75 rpm', () => {
    expect(feed([80, 80], { from: active }).active).toBe(true);
    expect(feed([80, 80, 80], { from: active }).active).toBe(false);
    expect(feed([70, 70, 70, 70], { from: active }).active).toBe(true);
  });

  it('does not flicker around 60 rpm', () => {
    const wobble = [58, 62, 59, 61, 57, 63, 58, 62, 59, 61];
    expect(feed(wobble).active).toBe(false);
    expect(feed(wobble, { from: active }).active).toBe(true);
  });

  it('leaves standing still to the auto-pause', () => {
    expect(feed([0, 0, 0, 0, 0, 0]).active).toBe(false);
  });

  it('needs live cadence and some time after a start', () => {
    expect(feed([55, 55, null, 55, 55]).active).toBe(false);
    expect(feed([null], { from: active }).active).toBe(false);
    expect(feed([55, 55, 55, 55, 55], { riddenS: 10 }).active).toBe(false);
  });

  it('allows slow blocks', () => {
    expect(guardLimits(60)).toEqual({ lowRpm: 45, backRpm: 55 });
    expect(guardLimits(75)).toEqual({ lowRpm: 60, backRpm: 75 });
    expect(feed([50, 50, 50, 50, 50], { targetRpm: 60 }).active).toBe(false);
    expect(feed([44, 44, 44, 44, 44], { targetRpm: 60 }).active).toBe(true);
  });
});
