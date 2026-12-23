// With a fixed target, slowing legs have to push ever harder until they stall. When the
// cadence gets too low, the target is halved until the rider is back up to speed.

export interface CadenceGuard {
  active: boolean;
  readonly lowS: number;
  readonly highS: number;
}

export const guardOff: CadenceGuard = { active: false, lowS: 0, highS: 0 };

export const GUARDED_SHARE = 0.5;
const LOW_FOR_S = 5;
const BACK_FOR_S = 3;
/** After a start, a pause or the guard itself, the legs need time to get going. */
const SETTLE_S = 10;
const LOW_RPM = 60;
const BACK_RPM = 75;

/** Lower thresholds for blocks that are meant to be ridden slowly. */
export function guardLimits(targetRpm: number | undefined): { lowRpm: number; backRpm: number } {
  return targetRpm !== undefined && targetRpm < BACK_RPM
    ? { lowRpm: targetRpm - 15, backRpm: targetRpm - 5 }
    : { lowRpm: LOW_RPM, backRpm: BACK_RPM };
}

/** Feeds one ridden second. A cadence of zero is left to the auto-pause. */
export function stepGuard(
  guard: CadenceGuard,
  now: { cadenceRpm: number | null; targetRpm: number | undefined; riddenS: number },
): CadenceGuard {
  const { cadenceRpm, targetRpm, riddenS } = now;
  if (cadenceRpm === null) return guardOff;
  const { lowRpm, backRpm } = guardLimits(targetRpm);
  if (guard.active) {
    const highS = cadenceRpm >= backRpm ? guard.highS + 1 : 0;
    return highS >= BACK_FOR_S ? guardOff : { ...guard, highS };
  }
  const low = cadenceRpm > 0 && cadenceRpm < lowRpm && riddenS > SETTLE_S;
  const lowS = low ? guard.lowS + 1 : 0;
  return { active: lowS >= LOW_FOR_S, lowS, highS: 0 };
}
