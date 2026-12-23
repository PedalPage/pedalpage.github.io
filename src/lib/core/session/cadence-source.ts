// Which cadence to trust: the cadence sensor when it is fresh, else the trainer's own.

export interface CadenceReading {
  /** null while the source has not reported a cadence (e.g. a trainer without one). */
  rpm: number | null;
  /** Time since the source last notified. */
  ageMs: number;
}

export interface PickedCadence {
  rpm: number;
  source: 'sensor' | 'trainer';
}

export const STALE_AFTER_MS = 5000;

const fresh = (r: CadenceReading | null): r is CadenceReading & { rpm: number } =>
  r !== null && r.rpm !== null && r.ageMs < STALE_AFTER_MS;

export function pickCadence(sources: {
  sensor: CadenceReading | null;
  trainer: CadenceReading | null;
}): PickedCadence | null {
  if (fresh(sources.sensor)) return { rpm: sources.sensor.rpm, source: 'sensor' };
  if (fresh(sources.trainer)) return { rpm: sources.trainer.rpm, source: 'trainer' };
  return null;
}
