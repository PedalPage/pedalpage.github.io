// A recorded ride as the exporters see it: one sample per ridden second, wall-clock time.
import { intensityFactor, kcalOfWork, normalizedPower, trainingStressScore } from '../metrics';

export interface ActivitySample {
  time: Date;
  powerW: number | null;
  hrBpm: number | null;
  cadenceRpm: number | null;
  speedKmh: number | null;
}

export interface Activity {
  /** Ridden seconds only; pauses show up as gaps in `time`. */
  samples: ActivitySample[];
  /** Index of the first sample of each lap; one lap if missing. */
  laps?: number[];
  ftpW?: number;
  /** Name of the workout. */
  name?: string;
  /** Rider's offset from UTC, for FIT's local timestamp. */
  utcOffsetMinutes?: number;
}

export interface ActivitySummary {
  startTime: Date;
  endTime: Date;
  elapsedS: number;
  timerS: number;
  distanceM: number;
  kcal: number;
  avgPowerW: number | null;
  maxPowerW: number | null;
  avgHrBpm: number | null;
  maxHrBpm: number | null;
  avgCadenceRpm: number | null;
  maxCadenceRpm: number | null;
  normalizedPowerW: number | null;
  intensityFactor: number | null;
  tss: number | null;
}

const present = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
const max = (values: number[]) => (values.length === 0 ? null : Math.max(...values));
const mean = (values: number[]) =>
  values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;

/** Distance after each sample, integrating speed over one second per sample. */
export function cumulativeDistanceM(samples: ActivitySample[]): number[] {
  let total = 0;
  return samples.map((s) => (total += (s.speedKmh ?? 0) / 3.6));
}

export function summarize(activity: Activity): ActivitySummary {
  const { samples, ftpW } = activity;
  const first = samples[0];
  const last = samples.at(-1);
  if (!first || !last) throw new RangeError('an activity needs at least one sample');
  const endTime = new Date(last.time.getTime() + 1000);
  const power = present(samples.map((s) => s.powerW));
  const hr = present(samples.map((s) => s.hrBpm));
  const cadence = present(samples.map((s) => s.cadenceRpm));
  // NP and TSS treat missing power as 0 W: the rider was riding, just not measured.
  const np = normalizedPower(samples.map((s) => s.powerW ?? 0));
  const known = np !== null && ftpW !== undefined;
  return {
    startTime: first.time,
    endTime,
    elapsedS: (endTime.getTime() - first.time.getTime()) / 1000,
    timerS: samples.length,
    distanceM: cumulativeDistanceM(samples).at(-1) ?? 0,
    kcal: Math.round(kcalOfWork(power.reduce((a, b) => a + b, 0))),
    avgPowerW: mean(power),
    maxPowerW: max(power),
    avgHrBpm: mean(hr),
    maxHrBpm: max(hr),
    avgCadenceRpm: mean(cadence),
    maxCadenceRpm: max(cadence),
    normalizedPowerW: np,
    intensityFactor: known ? intensityFactor(np, ftpW) : null,
    tss: known ? trainingStressScore(samples.length, np, ftpW) : null,
  };
}
