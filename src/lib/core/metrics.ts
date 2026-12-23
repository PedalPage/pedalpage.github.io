// Training metrics from published formulas (Coggan/Allen): power zones, NP, IF, TSS.
// Power samples are 1 Hz watts from active (not paused) seconds.

export type PowerZone = 1 | 2 | 3 | 4 | 5 | 6 | 7;

// Upper bound (inclusive, fraction of FTP) of zones 1..6; anything above is zone 7.
const ZONE_UPPER = [0.55, 0.75, 0.9, 1.05, 1.2, 1.5];

/** Coggan power zone of a target or measured power, given as a fraction of FTP. */
export function powerZone(fractionOfFtp: number): PowerZone {
  const i = ZONE_UPPER.findIndex((upper) => fractionOfFtp <= upper);
  return (i === -1 ? 7 : i + 1) as PowerZone;
}

/** Middle of a zone, as a fraction of FTP. Zones 1 and 7 are open, so they get a usual value. */
export function zoneMiddle(zone: PowerZone): number {
  if (zone === 1) return 0.5;
  if (zone === 7) return 1.6;
  return (ZONE_UPPER[zone - 2] + ZONE_UPPER[zone - 1]) / 2;
}

export function averagePower(samples: number[]): number | null {
  if (samples.length === 0) return null;
  return samples.reduce((a, b) => a + b, 0) / samples.length;
}

const NP_WINDOW_S = 30;

/** Normalized Power: 4th-power mean of 30 s rolling averages. Null below 30 samples. */
export function normalizedPower(samples: number[]): number | null {
  if (samples.length < NP_WINDOW_S) return null;
  let windowSum = samples.slice(0, NP_WINDOW_S).reduce((a, b) => a + b, 0);
  let fourthPowers = (windowSum / NP_WINDOW_S) ** 4;
  for (let i = NP_WINDOW_S; i < samples.length; i++) {
    windowSum += samples[i] - samples[i - NP_WINDOW_S];
    fourthPowers += (windowSum / NP_WINDOW_S) ** 4;
  }
  const windows = samples.length - NP_WINDOW_S + 1;
  return (fourthPowers / windows) ** 0.25;
}

/** Work in kJ roughly equals kcal burnt: ~24% efficiency cancels 4.184 J/cal. */
export const kcalOfWork = (joules: number): number => joules / 1000;

function assertFtp(ftp: number): void {
  if (!(ftp > 0)) throw new RangeError(`FTP must be positive, got ${ftp}`);
}

export function intensityFactor(np: number, ftp: number): number {
  assertFtp(ftp);
  return np / ftp;
}

/** TSS = hours × IF² × 100, i.e. one hour at FTP scores 100. */
export function trainingStressScore(durationS: number, np: number, ftp: number): number {
  const intensity = intensityFactor(np, ftp);
  return (durationS / 3600) * intensity ** 2 * 100;
}
