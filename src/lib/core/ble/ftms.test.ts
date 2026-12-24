import { describe, expect, it } from 'vitest';
import { BleParseError } from './bytes';
import {
  parseControlPointResponse,
  parseIndoorBikeData,
  requestControl,
  setTargetPower,
  simulateRoad,
  stop,
} from './ftms';
import { dv } from './test-utils';

describe('parseIndoorBikeData', () => {
  it('reads speed, cadence and power', () => {
    // flags 0x0044: speed present (More Data = 0), cadence (bit 2), power (bit 6)
    const d = parseIndoorBikeData(dv(0x44, 0x00, 0xc4, 0x09, 0xb4, 0x00, 0xc8, 0x00));
    expect(d).toEqual({ speedKmh: 25, cadenceRpm: 90, powerW: 200 });
  });

  it('has no speed when More Data is set', () => {
    // flags 0x0041: More Data + power
    expect(parseIndoorBikeData(dv(0x41, 0x00, 0x64, 0x00))).toEqual({ powerW: 100 });
  });

  it('reads every optional field in spec order', () => {
    // flags 0x1ffe: bits 1..12 set, bit 0 clear so instantaneous speed is present too
    // Keep one field per line so the layout reads like the spec.
    // prettier-ignore
    const d = parseIndoorBikeData(
      dv(
        0xfe, 0x1f,
        0xe8, 0x03, // speed 10.00 km/h
        0xd0, 0x07, // avg speed 20.00 km/h
        0xa0, 0x00, // cadence 80 rpm
        0x91, 0x00, // avg cadence 72.5 rpm
        0x10, 0x27, 0x00, // distance 10000 m
        0xfb, 0xff, // resistance -5
        0x2c, 0x01, // power 300 W
        0xfa, 0x00, // avg power 250 W
        0x7b, 0x00, 0x58, 0x02, 0x0a, // energy: total 123 kcal, 600 kcal/h, 10 kcal/min
        0x8c, // heart rate 140
        0x32, // MET 5.0
        0x10, 0x0e, // elapsed 3600 s
        0x2c, 0x01, // remaining 300 s
      ),
    );
    expect(d).toEqual({
      speedKmh: 10,
      avgSpeedKmh: 20,
      cadenceRpm: 80,
      avgCadenceRpm: 72.5,
      distanceM: 10000,
      resistanceLevel: -5,
      powerW: 300,
      avgPowerW: 250,
      energyKcal: 123,
      heartRateBpm: 140,
      metabolicEquivalent: 5,
      elapsedS: 3600,
      remainingS: 300,
    });
  });

  it('reads negative power', () => {
    expect(parseIndoorBikeData(dv(0x41, 0x00, 0xf6, 0xff)).powerW).toBe(-10);
  });

  it('ignores trailing bytes the flags do not declare (Van Rysel D100)', () => {
    const d = parseIndoorBikeData(
      dv(
        0x40,
        0x00,
        0x84,
        0x04,
        0x19,
        0x00,
        0x55,
        0x03,
        0xf4,
        0x25,
        0x00,
        0x00,
        0x1c,
        0x00,
        0xe8,
        0x03,
      ),
    );
    expect(d).toEqual({ speedKmh: 11.56, powerW: 25 });
  });

  it('throws when a declared field is cut off', () => {
    expect(() => parseIndoorBikeData(dv(0x41, 0x00, 0x64))).toThrow(BleParseError);
  });

  it('throws on a packet without flags', () => {
    expect(() => parseIndoorBikeData(dv(0x40))).toThrow(BleParseError);
  });
});

describe('control point commands', () => {
  const bytes = (v: Uint8Array) => Array.from(v);

  it('builds Request Control', () => {
    expect(bytes(requestControl())).toEqual([0x00]);
  });

  it('builds Set Target Power as signed little-endian watts', () => {
    expect(bytes(setTargetPower(250))).toEqual([0x05, 0xfa, 0x00]);
    expect(bytes(setTargetPower(0))).toEqual([0x05, 0x00, 0x00]);
  });

  it('rounds fractional watts', () => {
    expect(bytes(setTargetPower(99.6))).toEqual([0x05, 0x64, 0x00]);
  });

  it('rejects negative or out-of-range targets', () => {
    expect(() => setTargetPower(-1)).toThrow(RangeError);
    expect(() => setTargetPower(32768)).toThrow(RangeError);
    expect(() => setTargetPower(Number.NaN)).toThrow(RangeError);
  });

  it('builds Stop', () => {
    expect(bytes(stop())).toEqual([0x08, 0x01]);
  });

  it('encodes a flat road: no wind, 0% grade, Crr 0.004, Cw 0.51 kg/m', () => {
    expect(bytes(simulateRoad(0))).toEqual([0x11, 0, 0, 0, 0, 40, 51]);
  });

  it('encodes the slope as signed little-endian 0.01%', () => {
    expect(bytes(simulateRoad(3))).toEqual([0x11, 0, 0, 0x2c, 0x01, 40, 51]);
    expect(bytes(simulateRoad(-1.5))).toEqual([0x11, 0, 0, 0x6a, 0xff, 40, 51]);
  });
});

describe('parseControlPointResponse', () => {
  it('reads the request op code and result', () => {
    expect(parseControlPointResponse(dv(0x80, 0x05, 0x01))).toEqual({
      requestOpCode: 0x05,
      result: 'success',
    });
    expect(parseControlPointResponse(dv(0x80, 0x00, 0x05)).result).toBe('control-not-permitted');
    expect(parseControlPointResponse(dv(0x80, 0x07, 0x02)).result).toBe('op-code-not-supported');
    expect(parseControlPointResponse(dv(0x80, 0x05, 0x03)).result).toBe('invalid-parameter');
    expect(parseControlPointResponse(dv(0x80, 0x05, 0x04)).result).toBe('operation-failed');
  });

  it('maps unknown result codes to unknown', () => {
    expect(parseControlPointResponse(dv(0x80, 0x05, 0x09)).result).toBe('unknown');
  });

  it('throws on anything that is not a response', () => {
    expect(() => parseControlPointResponse(dv(0x05, 0x01, 0x01))).toThrow(BleParseError);
    expect(() => parseControlPointResponse(dv(0x80, 0x05))).toThrow(BleParseError);
  });
});
