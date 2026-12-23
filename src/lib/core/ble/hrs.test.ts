import { describe, expect, it } from 'vitest';
import { BleParseError } from './bytes';
import { parseHeartRate } from './hrs';
import { dv } from './test-utils';

describe('parseHeartRate', () => {
  it('reads an 8-bit value', () => {
    expect(parseHeartRate(dv(0x00, 0x48)).bpm).toBe(72);
  });

  it('reads a 16-bit value', () => {
    expect(parseHeartRate(dv(0x01, 0x2c, 0x01)).bpm).toBe(300);
  });

  it('reports sensor contact', () => {
    expect(parseHeartRate(dv(0x06, 0x48)).contact).toBe('detected');
    expect(parseHeartRate(dv(0x04, 0x48)).contact).toBe('not-detected');
    expect(parseHeartRate(dv(0x00, 0x48)).contact).toBe('unsupported');
    // Bit 1 without bit 2 is meaningless: contact detection is not supported.
    expect(parseHeartRate(dv(0x02, 0x48)).contact).toBe('unsupported');
  });

  it('ignores energy expended and RR intervals after the value', () => {
    // flags 0x16: 8-bit value, contact detected, RR intervals present
    expect(parseHeartRate(dv(0x16, 0x4a, 0x2a, 0x03))).toEqual({ bpm: 74, contact: 'detected' });
  });

  it('throws when the value is missing', () => {
    expect(() => parseHeartRate(dv(0x00))).toThrow(BleParseError);
    expect(() => parseHeartRate(dv(0x01, 0x2c))).toThrow(BleParseError);
  });
});
