import { describe, expect, it } from 'vitest';
import type { RecordedSample, RecordedSession } from '../recording';
import { buildRideFile } from './ride-file';

const startedAt = Date.UTC(2026, 11, 21, 18, 0, 0);
const session: RecordedSession = {
  id: 1,
  startedAt,
  endedAt: startedAt + 3000,
  finished: true,
  workout: { name: 'Sweet-spot 3x12', author: '', description: '', tags: [], segments: [] },
  ftpW: 250,
  blockDeltas: {},
};
const samples: RecordedSample[] = [0, 1, 2].map((s) => ({
  sessionId: 1,
  t: startedAt + s * 1000,
  blockIndex: 0,
  powerW: 200,
  hrBpm: 140,
  cadenceRpm: 90,
  speedKmh: 30,
}));

const real = { utcOffsetMinutes: 60, simulated: false };

describe('buildRideFile', () => {
  it('builds a FIT file named after the local start time and the workout', () => {
    const file = buildRideFile(session, samples, 'fit', real);
    expect(file.name).toBe('2026-12-21-1900-sweet-spot-3x12.fit');
    expect(String.fromCharCode(...(file.data as Uint8Array).slice(8, 12))).toBe('.FIT');
  });

  it('builds a TCX file', () => {
    const file = buildRideFile(session, samples, 'tcx', real);
    expect(file.name).toBe('2026-12-21-1900-sweet-spot-3x12.tcx');
    expect(file.data).toContain('<TrainingCenterDatabase');
  });

  it('marks simulated rides in the file name', () => {
    const file = buildRideFile(session, samples, 'fit', { ...real, simulated: true });
    expect(file.name).toBe('2026-12-21-1900-sweet-spot-3x12-simulated.fit');
  });
});
