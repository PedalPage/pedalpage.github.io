// Fitness Machine Service (Bluetooth SIG FTMS 1.0): Indoor Bike Data and Control Point.
import { BleParseError, ByteReader } from './bytes';

export const FTMS_SERVICE = 0x1826;
export const INDOOR_BIKE_DATA = 0x2ad2;
export const CONTROL_POINT = 0x2ad9;
export const MACHINE_FEATURE = 0x2acc;
export const MACHINE_STATUS = 0x2ada;

/** Fields of one Indoor Bike Data notification; absent fields were not in the packet. */
export interface IndoorBikeData {
  speedKmh?: number;
  avgSpeedKmh?: number;
  cadenceRpm?: number;
  avgCadenceRpm?: number;
  distanceM?: number;
  resistanceLevel?: number;
  powerW?: number;
  avgPowerW?: number;
  energyKcal?: number;
  heartRateBpm?: number;
  metabolicEquivalent?: number;
  elapsedS?: number;
  remainingS?: number;
}

type Field = [flagBit: number, read: (r: ByteReader, out: IndoorBikeData) => void];

// Spec order matters: fields follow the flags in this exact sequence. Bit 0 ("More Data")
// is handled separately because it is inverted.
const OPTIONAL_FIELDS: Field[] = [
  [1, (r, o) => (o.avgSpeedKmh = r.u16() / 100)],
  [2, (r, o) => (o.cadenceRpm = r.u16() / 2)],
  [3, (r, o) => (o.avgCadenceRpm = r.u16() / 2)],
  [4, (r, o) => (o.distanceM = r.u24())],
  [5, (r, o) => (o.resistanceLevel = r.s16())],
  [6, (r, o) => (o.powerW = r.s16())],
  [7, (r, o) => (o.avgPowerW = r.s16())],
  [
    8,
    (r, o) => {
      o.energyKcal = r.u16();
      r.skip(3); // energy per hour (u16) and per minute (u8)
    },
  ],
  [9, (r, o) => (o.heartRateBpm = r.u8())],
  [10, (r, o) => (o.metabolicEquivalent = r.u8() / 10)],
  [11, (r, o) => (o.elapsedS = r.u16())],
  [12, (r, o) => (o.remainingS = r.u16())],
];

const MORE_DATA = 1 << 0;

/** Parses an Indoor Bike Data value. Bytes after the declared fields are ignored. */
export function parseIndoorBikeData(view: DataView): IndoorBikeData {
  const r = new ByteReader(view);
  const flags = r.u16();
  const out: IndoorBikeData = {};
  if ((flags & MORE_DATA) === 0) out.speedKmh = r.u16() / 100;
  for (const [bit, read] of OPTIONAL_FIELDS) {
    if (flags & (1 << bit)) read(r, out);
  }
  return out;
}

const OP_REQUEST_CONTROL = 0x00;
const OP_SET_TARGET_POWER = 0x05;
const OP_STOP_OR_PAUSE = 0x08;
const OP_SET_SIMULATION = 0x11;
const OP_RESPONSE = 0x80;
const STOP = 0x01;

export function requestControl(): Uint8Array {
  return Uint8Array.of(OP_REQUEST_CONTROL);
}

/** Set Target Power (ERG). The spec allows sint16 watts; negative targets make no sense. */
export function setTargetPower(watts: number): Uint8Array {
  const w = Math.round(watts);
  if (!Number.isFinite(w) || w < 0 || w > 0x7fff) {
    throw new RangeError(`target power out of range: ${watts}`);
  }
  return Uint8Array.of(OP_SET_TARGET_POWER, w & 0xff, w >> 8);
}

export function stop(): Uint8Array {
  return Uint8Array.of(OP_STOP_OR_PAUSE, STOP);
}

/**
 * Simulated road without wind, which ends ERG: resistance follows speed and slope.
 * Fields: wind s16, grade s16 (0.01%), rolling resistance u8 (0.0001), wind resistance u8 (0.01 kg/m).
 */
export function simulateRoad(slopePercent: number): Uint8Array {
  const grade = Math.round(slopePercent * 100);
  return Uint8Array.of(OP_SET_SIMULATION, 0, 0, grade & 0xff, (grade >> 8) & 0xff, 40, 51);
}

export type ControlPointResult =
  | 'success'
  | 'op-code-not-supported'
  | 'invalid-parameter'
  | 'operation-failed'
  | 'control-not-permitted'
  | 'unknown';

const RESULTS: Record<number, ControlPointResult> = {
  0x01: 'success',
  0x02: 'op-code-not-supported',
  0x03: 'invalid-parameter',
  0x04: 'operation-failed',
  0x05: 'control-not-permitted',
};

export interface ControlPointResponse {
  requestOpCode: number;
  result: ControlPointResult;
}

/** Parses the Response Code indication the trainer sends after each control point write. */
export function parseControlPointResponse(view: DataView): ControlPointResponse {
  const r = new ByteReader(view);
  const op = r.u8();
  if (op !== OP_RESPONSE) {
    throw new BleParseError(`not a control point response: op code 0x${op.toString(16)}`);
  }
  const requestOpCode = r.u8();
  return { requestOpCode, result: RESULTS[r.u8()] ?? 'unknown' };
}
