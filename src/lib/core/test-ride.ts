import type { RecordedSample, RecordedSession } from './recording';
import type { Segment, Workout } from './workout/workout';

export const workoutOf = (...segments: Segment[]): Workout => ({
  name: 'Test',
  author: '',
  description: '',
  tags: [],
  segments,
});

export const sessionOf = (workout: Workout, more: Partial<RecordedSession> = {}) => ({
  id: 1,
  startedAt: 0,
  endedAt: 1,
  finished: true,
  workout,
  ftpW: 200,
  blockDeltas: {},
  ...more,
});

/** Seconds `from` to `to` of a block, following each other in time from `startS`. */
export const secondsOf = (
  blockIndex: number,
  from: number,
  to: number,
  data: Partial<RecordedSample> | ((offsetS: number) => Partial<RecordedSample>) = {},
  startS = from,
): RecordedSample[] =>
  Array.from({ length: to - from }, (_, i) => ({
    sessionId: 1,
    t: (startS + i) * 1000,
    blockIndex,
    blockOffsetS: from + i,
    powerW: 150,
    hrBpm: 130,
    cadenceRpm: 90,
    speedKmh: null,
    ...(typeof data === 'function' ? data(from + i) : data),
  }));
