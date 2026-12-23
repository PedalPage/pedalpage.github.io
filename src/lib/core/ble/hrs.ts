// Heart Rate Service (Bluetooth SIG HRS): Heart Rate Measurement.
import { ByteReader } from './bytes';

export const HRS_SERVICE = 0x180d;
export const HEART_RATE_MEASUREMENT = 0x2a37;

export type SensorContact = 'detected' | 'not-detected' | 'unsupported';

export interface HeartRate {
  bpm: number;
  contact: SensorContact;
}

const VALUE_16_BIT = 1 << 0;
const CONTACT_DETECTED = 1 << 1;
const CONTACT_SUPPORTED = 1 << 2;

function contactOf(flags: number): SensorContact {
  if ((flags & CONTACT_SUPPORTED) === 0) return 'unsupported';
  return flags & CONTACT_DETECTED ? 'detected' : 'not-detected';
}

/** Parses a Heart Rate Measurement. Energy expended and RR intervals are not needed. */
export function parseHeartRate(view: DataView): HeartRate {
  const r = new ByteReader(view);
  const flags = r.u8();
  const bpm = flags & VALUE_16_BIT ? r.u16() : r.u8();
  return { bpm, contact: contactOf(flags) };
}
