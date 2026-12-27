// What a ride looks like in storage, and how it becomes an exportable activity.
// Times are epoch milliseconds so records survive IndexedDB and JSON unchanged.
import { DEFAULT_WEIGHT_KG, nextSpeedKmh } from './speed';
import { stretchStarts } from './ridden';
import type { HrLimits } from './session/hr-limit';
import type { BlockDeltas } from './session/adjustments';
import type { Activity } from './export/activity';
import type { Workout } from './workout/workout';

/** The rider's answers after the ride, all optional. */
export interface RideNotes {
  temperatureC?: number;
  drinkMl?: number;
  sleepH?: number;
  /** 1 to 10 */
  effort?: number;
  text?: string;
}

export interface RecordedSession {
  notes?: RideNotes;
  /** The ride is in a backup file, or came from one. */
  backedUp?: boolean;
  id: number;
  startedAt: number;
  endedAt: number | null;
  /** False while riding, or if the tab died mid-ride (offered for recovery). */
  finished: boolean;
  /** A copy of the workout, so history does not depend on the workout file. */
  workout: Workout;
  ftpW: number;
  /** The rider's weight at the time, for the speed. */
  weightKg?: number;
  /** Fine-tuned watts per block. */
  blockDeltas: BlockDeltas;
  /** Fine-tuned seconds per block. */
  lengthDeltas?: BlockDeltas;
  /** Heart rate limits as they were at the end of the ride. */
  hrLimits?: HrLimits;
  /** Workout position at the last save, to continue after a crash. */
  positionS?: number;
}

/** One ridden second. */
export interface RecordedSample {
  sessionId: number;
  t: number;
  blockIndex: number;
  /** Seconds into the block, for drawing the ride over the workout profile. */
  blockOffsetS?: number;
  /** The block's target at the time; missing in rides before 2026-12-23. */
  targetW?: number | null;
  powerW: number | null;
  hrBpm: number | null;
  cadenceRpm: number | null;
  /** As the trainer reports it; exports compute their own from the power. */
  speedKmh: number | null;
}

/** A stored ride: its session and all its seconds. */
export interface RideData {
  session: RecordedSession;
  samples: RecordedSample[];
}

export function toActivity(
  session: RecordedSession,
  samples: RecordedSample[],
  utcOffsetMinutes: number,
): Activity {
  const riderKg = session.weightKg ?? DEFAULT_WEIGHT_KG;
  let speedKmh = 0;
  let lastT = -Infinity;
  const inOrder = [...samples].sort((a, b) => a.t - b.t);
  return {
    ftpW: session.ftpW,
    name: session.workout.name,
    utcOffsetMinutes,
    laps: stretchStarts(inOrder),
    samples: inOrder.map((s) => {
      const afterPause = s.t - lastT > 1000;
      speedKmh = nextSpeedKmh(afterPause ? 0 : speedKmh, s.powerW ?? 0, riderKg);
      lastT = s.t;
      const { powerW, hrBpm, cadenceRpm } = s;
      return { time: new Date(s.t), powerW, hrBpm, cadenceRpm, speedKmh };
    }),
  };
}

const slug = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** e.g. `2026-12-21-1900-sweet-spot-3x12-perc.fit`, in the rider's local time. */
export function activityFileName(
  session: RecordedSession,
  extension: 'fit' | 'tcx',
  utcOffsetMinutes: number,
): string {
  const local = new Date(session.startedAt + utcOffsetMinutes * 60_000).toISOString();
  const stamp = `${local.slice(0, 10)}-${local.slice(11, 13)}${local.slice(14, 16)}`;
  return `${stamp}-${slug(session.workout.name) || 'ride'}.${extension}`;
}
