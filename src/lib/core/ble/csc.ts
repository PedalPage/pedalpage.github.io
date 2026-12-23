// Cycling Speed and Cadence Service (Bluetooth SIG CSCS): measurement, feature, cadence.
import { ByteReader } from './bytes';

export const CSC_SERVICE = 0x1816;
export const CSC_MEASUREMENT = 0x2a5b;
export const CSC_FEATURE = 0x2a5c;

/** Cumulative revolutions and the time of the last event, in 1/1024 s. */
export interface RevolutionSample {
  revolutions: number;
  eventTime: number;
}

export interface CscMeasurement {
  wheel: RevolutionSample | null;
  crank: RevolutionSample | null;
}

const WHEEL_PRESENT = 1 << 0;
const CRANK_PRESENT = 1 << 1;

export function parseCscMeasurement(view: DataView): CscMeasurement {
  const r = new ByteReader(view);
  const flags = r.u8();
  // Wheel revolutions are u32, crank revolutions u16; both event times are u16.
  const wheel = flags & WHEEL_PRESENT ? { revolutions: r.u32(), eventTime: r.u16() } : null;
  const crank = flags & CRANK_PRESENT ? { revolutions: r.u16(), eventTime: r.u16() } : null;
  return { wheel, crank };
}

export interface CscFeature {
  wheel: boolean;
  crank: boolean;
}

export function parseCscFeature(view: DataView): CscFeature {
  const bits = new ByteReader(view).u16();
  return { wheel: (bits & WHEEL_PRESENT) !== 0, crank: (bits & CRANK_PRESENT) !== 0 };
}

const TICKS_PER_MINUTE = 60 * 1024;
const U16 = 0x10000;
// No new crank event for this long: the rider has stopped (slower than ~15 rpm).
const STOPPED_AFTER_MS = 4000;
// The u16 event time wraps every 64 s; after a longer gap the delta is meaningless.
const RESET_AFTER_MS = 60_000;
const MAX_PLAUSIBLE_RPM = 250;

/**
 * Turns successive cumulative crank samples into a cadence. Time of arrival (`nowMs`, any
 * monotonic clock) is passed in so the logic stays pure.
 */
export class CrankCadence {
  #last: RevolutionSample | null = null;
  #lastAt = 0;
  #lastEventAt = 0;
  #rpm: number | null = null;

  update(sample: RevolutionSample, nowMs: number): number | null {
    const prev = this.#last;
    const gapMs = nowMs - this.#lastAt;
    this.#last = sample;
    this.#lastAt = nowMs;
    if (prev === null || gapMs > RESET_AFTER_MS) {
      this.#lastEventAt = nowMs;
      this.#rpm = null;
      return null;
    }
    const ticks = (sample.eventTime - prev.eventTime + U16) % U16;
    if (ticks === 0) {
      if (this.#rpm !== null && nowMs - this.#lastEventAt >= STOPPED_AFTER_MS) this.#rpm = 0;
      return this.#rpm;
    }
    this.#lastEventAt = nowMs;
    const revolutions = (sample.revolutions - prev.revolutions + U16) % U16;
    const rpm = Math.round((revolutions * TICKS_PER_MINUTE) / ticks);
    if (rpm <= MAX_PLAUSIBLE_RPM) this.#rpm = rpm;
    return this.#rpm;
  }
}
