import { describe, expect, it } from 'vitest';
import {
  activityFileName,
  toActivity,
  type RecordedSample,
  type RecordedSession,
} from './recording';

const START = Date.parse('2026-12-21T18:00:00Z');

const session: RecordedSession = {
  id: 1,
  startedAt: START,
  endedAt: START + 60_000,
  finished: true,
  workout: { name: 'Sweet-spot 3x12 perc', author: '', description: '', tags: [], segments: [] },
  ftpW: 216,
  blockDeltas: { 1: 5 },
};

const sample = (s: number, powerW: number | null): RecordedSample => ({
  sessionId: 1,
  t: START + s * 1000,
  blockIndex: 0,
  powerW,
  hrBpm: 120,
  cadenceRpm: 85,
  speedKmh: 30,
});

describe('toActivity', () => {
  it('turns stored samples into an exportable activity', () => {
    const a = toActivity(session, [sample(0, 150), sample(1, null)], 60);
    expect(a.ftpW).toBe(216);
    expect(a.utcOffsetMinutes).toBe(60);
    expect(a.samples).toEqual([
      {
        time: new Date(START),
        powerW: 150,
        hrBpm: 120,
        cadenceRpm: 85,
        speedKmh: expect.any(Number),
      },
      {
        time: new Date(START + 1000),
        powerW: null,
        hrBpm: 120,
        cadenceRpm: 85,
        speedKmh: expect.any(Number),
      },
    ]);
  });

  it('computes the speed from power and weight, not from the trainer', () => {
    const minute = Array.from({ length: 60 }, (_, s) => sample(s, 200));
    const last = (weightKg?: number) =>
      toActivity({ ...session, weightKg }, minute, 0).samples[59].speedKmh ?? 0;
    expect(last(75)).toBeGreaterThan(30);
    expect(last(100)).toBeLessThan(last(75));
    expect(last()).toBe(last(75));
  });

  it('starts from standstill after a pause', () => {
    const a = toActivity(session, [sample(0, 200), sample(1, 200), sample(20, 200)], 0);
    expect(a.samples[2].speedKmh).toBe(a.samples[0].speedKmh);
  });

  it('starts a lap at each block', () => {
    const next = { ...sample(2, 200), blockIndex: 1 };
    expect(toActivity(session, [next, sample(0, 1), sample(1, 1)], 0).laps).toEqual([0, 2]);
  });

  it('sorts samples by time', () => {
    const a = toActivity(session, [sample(2, 1), sample(0, 2), sample(1, 3)], 0);
    expect(a.samples.map((s) => s.powerW)).toEqual([2, 3, 1]);
  });
});

describe('activityFileName', () => {
  it('names the file after the local start time and the workout', () => {
    expect(activityFileName(session, 'fit', 60)).toBe('2026-12-21-1900-sweet-spot-3x12-perc.fit');
  });

  it('keeps accented letters readable and drops other symbols', () => {
    const s = { ...session, workout: { ...session.workout, name: 'Z2 90 perc + 1x10 tempó!' } };
    expect(activityFileName(s, 'tcx', 0)).toBe('2026-12-21-1800-z2-90-perc-1x10-tempo.tcx');
  });

  it('works without a workout name', () => {
    const s = { ...session, workout: { ...session.workout, name: '' } };
    expect(activityFileName(s, 'fit', 0)).toBe('2026-12-21-1800-ride.fit');
  });
});
