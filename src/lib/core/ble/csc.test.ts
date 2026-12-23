import { describe, expect, it } from 'vitest';
import { BleParseError } from './bytes';
import { CrankCadence, parseCscFeature, parseCscMeasurement } from './csc';
import { dv } from './test-utils';

describe('parseCscMeasurement', () => {
  it('reads crank data', () => {
    expect(parseCscMeasurement(dv(0x02, 0x0a, 0x00, 0x00, 0x08))).toEqual({
      wheel: null,
      crank: { revolutions: 10, eventTime: 2048 },
    });
  });

  it('reads wheel data before crank data', () => {
    const m = parseCscMeasurement(
      dv(0x03, 0x10, 0x27, 0x00, 0x00, 0x00, 0x04, 0x05, 0x00, 0x00, 0x02),
    );
    expect(m).toEqual({
      wheel: { revolutions: 10000, eventTime: 1024 },
      crank: { revolutions: 5, eventTime: 512 },
    });
  });

  it('has no crank data for speed-only packets', () => {
    expect(parseCscMeasurement(dv(0x01, 0x01, 0x00, 0x00, 0x00, 0x00, 0x04)).crank).toBeNull();
  });

  it('throws when declared data is cut off', () => {
    expect(() => parseCscMeasurement(dv(0x02, 0x0a, 0x00))).toThrow(BleParseError);
    expect(() => parseCscMeasurement(dv())).toThrow(BleParseError);
  });
});

describe('parseCscFeature', () => {
  it('reads wheel and crank support', () => {
    expect(parseCscFeature(dv(0x02, 0x00))).toEqual({ wheel: false, crank: true });
    expect(parseCscFeature(dv(0x03, 0x00))).toEqual({ wheel: true, crank: true });
    expect(parseCscFeature(dv(0x01, 0x00))).toEqual({ wheel: true, crank: false });
  });
});

describe('CrankCadence', () => {
  const crank = (revolutions: number, eventTime: number) => ({ revolutions, eventTime });

  it('needs two samples before it knows a cadence', () => {
    expect(new CrankCadence().update(crank(0, 0), 0)).toBeNull();
  });

  it('computes rpm from revolutions over event time (1/1024 s)', () => {
    const c = new CrankCadence();
    c.update(crank(0, 0), 0);
    expect(c.update(crank(1, 1024), 1000)).toBe(60);
    expect(c.update(crank(4, 3072), 3000)).toBe(90);
  });

  it('handles 16-bit wrap-around of both counters', () => {
    const c = new CrankCadence();
    c.update(crank(65535, 65000), 0);
    // 2 revolutions in 1365/1024 s = 90 rpm, both counters wrapped
    expect(c.update(crank(1, (65000 + 1365) % 65536), 1333)).toBe(90);
  });

  it('keeps the last cadence while the event time repeats, then reports 0', () => {
    const c = new CrankCadence();
    c.update(crank(0, 0), 0);
    expect(c.update(crank(1, 1024), 1000)).toBe(60);
    // Sensors re-send the last crank event while the crank is still.
    expect(c.update(crank(1, 1024), 2000)).toBe(60);
    expect(c.update(crank(1, 1024), 4999)).toBe(60);
    // 4 s after the last crank event the rider has stopped.
    expect(c.update(crank(1, 1024), 5000)).toBe(0);
    expect(c.update(crank(2, 2048), 6000)).toBe(60);
  });

  it('ignores implausible spikes', () => {
    const c = new CrankCadence();
    c.update(crank(0, 0), 0);
    expect(c.update(crank(1, 1024), 1000)).toBe(60);
    // 10 revolutions in ~0.5 s = 1200 rpm: a counter glitch, not pedaling
    expect(c.update(crank(11, 1536), 1500)).toBe(60);
  });

  it('starts over after a long silence, when the 16-bit event time may have wrapped', () => {
    const c = new CrankCadence();
    c.update(crank(0, 0), 0);
    expect(c.update(crank(1, 1024), 1000)).toBe(60);
    expect(c.update(crank(50, 2048), 120_000)).toBeNull();
    expect(c.update(crank(51, 3072), 121_000)).toBe(60);
  });
});
