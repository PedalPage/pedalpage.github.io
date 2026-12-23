import { describe, expect, it } from 'vitest';
import {
  averagePower,
  intensityFactor,
  normalizedPower,
  powerZone,
  trainingStressScore,
} from './metrics';

const repeat = (watts: number, seconds: number) => Array<number>(seconds).fill(watts);

describe('powerZone (Coggan, 7 zones by % of FTP)', () => {
  it.each([
    [0, 1],
    [0.55, 1],
    [0.56, 2],
    [0.75, 2],
    [0.76, 3],
    [0.9, 3],
    [0.91, 4],
    [1.05, 4],
    [1.06, 5],
    [1.2, 5],
    [1.21, 6],
    [1.5, 6],
    [1.51, 7],
    [3, 7],
  ])('%f of FTP is zone %i', (fraction, zone) => {
    expect(powerZone(fraction)).toBe(zone);
  });
});

describe('averagePower', () => {
  it('averages the samples', () => {
    expect(averagePower([100, 200, 300])).toBe(200);
  });

  it('is null without samples', () => {
    expect(averagePower([])).toBeNull();
  });
});

describe('normalizedPower', () => {
  it('equals the power of a constant effort', () => {
    expect(normalizedPower(repeat(200, 60))).toBeCloseTo(200, 6);
  });

  it('weights hard efforts above the plain average', () => {
    // 30 s at 100 W then 30 s at 300 W: average 200 W, reference NP 223.07 W
    expect(normalizedPower([...repeat(100, 30), ...repeat(300, 30)])).toBeCloseTo(223.07, 2);
  });

  it('needs at least one full 30 s window', () => {
    expect(normalizedPower(repeat(200, 29))).toBeNull();
    expect(normalizedPower(repeat(200, 30))).toBeCloseTo(200, 6);
  });
});

describe('intensityFactor and trainingStressScore', () => {
  it('one hour at FTP is IF 1.0 and TSS 100', () => {
    expect(intensityFactor(250, 250)).toBe(1);
    expect(trainingStressScore(3600, 250, 250)).toBeCloseTo(100, 6);
  });

  it('30 min at 80% FTP is IF 0.8 and TSS 32', () => {
    expect(intensityFactor(200, 250)).toBeCloseTo(0.8, 6);
    expect(trainingStressScore(1800, 200, 250)).toBeCloseTo(32, 6);
  });

  it('rejects a non-positive FTP', () => {
    expect(() => intensityFactor(200, 0)).toThrow(RangeError);
    expect(() => trainingStressScore(3600, 200, -1)).toThrow(RangeError);
  });
});
