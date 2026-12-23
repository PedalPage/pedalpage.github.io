import { describe, expect, it } from 'vitest';
import { nextSpeedKmh } from './speed';

function after(seconds: number, powerW: number, riderKg: number, from = 0): number {
  let v = from;
  for (let i = 0; i < seconds; i++) v = nextSpeedKmh(v, powerW, riderKg);
  return v;
}

/** Power needed to hold a speed on the flat, written out independently of the simulation. */
const steadyPowerW = (kmh: number, riderKg: number) =>
  0.004 * (riderKg + 8) * 9.81 * (kmh / 3.6) + 0.196 * (kmh / 3.6) ** 3;

describe('nextSpeedKmh', () => {
  it.each([100, 200, 300])('settles where the resistance takes %i W', (powerW) => {
    expect(steadyPowerW(after(600, powerW, 75), 75)).toBeCloseTo(powerW, 0);
  });

  it('gives realistic flat road speeds', () => {
    const speed = after(600, 160, 75);
    expect(speed).toBeGreaterThan(29);
    expect(speed).toBeLessThan(34);
  });

  it('speeds up gradually from standstill', () => {
    expect(after(1, 200, 75)).toBeLessThan(10);
    expect(after(10, 200, 75)).toBeGreaterThan(15);
  });

  it('makes a heavier rider slower', () => {
    expect(after(600, 200, 90)).toBeLessThan(after(600, 200, 65));
  });

  it('coasts down without power and stays at zero', () => {
    expect(after(10, 0, 75, 30)).toBeLessThan(30);
    expect(after(600, 0, 75, 30)).toBeLessThan(1);
    expect(nextSpeedKmh(0, 0, 75)).toBe(0);
  });
});
