import { describe, expect, it } from 'vitest';
import { buildFit, fitCrc } from './fit';
import { activity, START } from './test-activity';
import { decodeFit } from './test-fit-decoder';

// Numbers from the FIT profile.
const ACTIVITY_FILE = 4;
const CYCLING = 2;
const VIRTUAL_ACTIVITY = 58;
const START_EVENT = 0;
const STOP_ALL_EVENT = 4;

describe('fitCrc', () => {
  it('matches the CRC-16 check value', () => {
    expect(fitCrc(new TextEncoder().encode('123456789'))).toBe(0xbb3d);
  });
});

describe('buildFit', () => {
  const bytes = buildFit(activity);

  it('has a valid 14-byte header and file CRC', () => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(bytes[0]).toBe(14);
    expect(new TextDecoder().decode(bytes.subarray(8, 12))).toBe('.FIT');
    expect(view.getUint32(4, true)).toBe(bytes.length - 14 - 2);
    expect(view.getUint16(12, true)).toBe(fitCrc(bytes.subarray(0, 12)));
    expect(fitCrc(bytes)).toBe(0);
  });

  it('is an activity file', () => {
    const m = decodeFit(bytes);
    expect(m.fileId[0]).toMatchObject({ type: ACTIVITY_FILE, timeCreated: START });
    expect(m.activity[0]).toMatchObject({ numSessions: 1, totalTimerTime: 5 });
  });

  it('writes a record per sample, leaving out missing values', () => {
    const records = decodeFit(bytes).record;
    expect(records).toHaveLength(5);
    expect(records[0]).toMatchObject({
      timestamp: START,
      power: 100,
      heartRate: 120,
      cadence: 80,
      speed: 10,
      distance: 10,
    });
    expect(records[2].heartRate).toBeUndefined();
    expect(records[4].power).toBeUndefined();
  });

  it('leaves out the pause, so the ridden seconds follow each other', () => {
    const events = decodeFit(bytes).event.map((e) => [
      e.eventType,
      (e.timestamp as Date).getTime() - START.getTime(),
    ]);
    expect(events).toEqual([
      [START_EVENT, 0],
      [STOP_ALL_EVENT, 4000],
    ]);
    const times = decodeFit(bytes).record.map((r) => (r.timestamp as Date).getTime());
    expect(times.map((t) => t - START.getTime())).toEqual([0, 1000, 2000, 3000, 4000]);
  });

  it('writes a virtual ride session and lap with the totals', () => {
    const { lap: lapMesgs, session: sessionMesgs } = decodeFit(bytes);
    const totals = {
      startTime: START,
      totalElapsedTime: 5,
      totalTimerTime: 5,
      totalDistance: 40,
      avgPower: 150,
      maxPower: 300,
      avgHeartRate: 135,
      maxHeartRate: 150,
      avgCadence: 68,
      maxCadence: 100,
    };
    expect(lapMesgs).toHaveLength(1);
    expect(lapMesgs[0]).toMatchObject({ ...totals, sport: CYCLING, subSport: VIRTUAL_ACTIVITY });
    expect(sessionMesgs[0]).toMatchObject({
      ...totals,
      sport: CYCLING,
      subSport: VIRTUAL_ACTIVITY,
      numLaps: 1,
      thresholdPower: 250,
    });
  });

  it('writes a lap per block with its own averages', () => {
    const { lap: laps, session } = decodeFit(buildFit({ ...activity, laps: [0, 2, 3] }));
    expect(
      laps.map((l) => [
        l.messageIndex,
        l.totalTimerTime,
        l.avgPower,
        l.avgHeartRate,
        l.totalDistance,
      ]),
    ).toEqual([
      [0, 2, 150, 125, 20],
      [1, 1, 300, undefined, 10],
      [2, 2, 0, 145, 10],
    ]);
    expect(laps.map((l) => (l.startTime as Date).getTime() - START.getTime())).toEqual([
      0, 2000, 3000,
    ]);
    expect(session[0]).toMatchObject({ numLaps: 3, totalTimerTime: 5, avgPower: 150 });
  });

  it('names the workout, cutting long names between characters', () => {
    const nameIn = (name: string) => decodeFit(buildFit({ ...activity, name })).workout[0].wktName;
    expect(nameIn('Küszöb 2x15')).toBe('Küszöb 2x15');
    expect(nameIn('ő'.repeat(40))).toBe('ő'.repeat(31));
  });

  it('includes NP, IF and TSS when they are known', () => {
    const hour = Array.from({ length: 3600 }, (_, i) => ({
      time: new Date(START.getTime() + i * 1000),
      powerW: 250,
      hrBpm: null,
      cadenceRpm: null,
      speedKmh: null,
    }));
    const session = decodeFit(buildFit({ samples: hour, ftpW: 250 })).session[0];
    expect(session).toMatchObject({
      normalizedPower: 250,
      intensityFactor: 1,
      trainingStressScore: 100,
    });
  });
});
