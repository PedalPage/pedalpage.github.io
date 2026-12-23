import type { Activity, ActivitySample } from './activity';

export const START = new Date('2026-12-21T18:00:00Z');

const at = (s: number) => new Date(START.getTime() + s * 1000);

/** 3 ridden seconds, a 10 s pause, 2 more seconds. 36 km/h = 10 m per second. */
export const samples: ActivitySample[] = [
  { time: at(0), powerW: 100, hrBpm: 120, cadenceRpm: 80, speedKmh: 36 },
  { time: at(1), powerW: 200, hrBpm: 130, cadenceRpm: 90, speedKmh: 36 },
  { time: at(2), powerW: 300, hrBpm: null, cadenceRpm: 100, speedKmh: 36 },
  { time: at(13), powerW: 0, hrBpm: 140, cadenceRpm: 0, speedKmh: null },
  { time: at(14), powerW: null, hrBpm: 150, cadenceRpm: null, speedKmh: 36 },
];

export const activity: Activity = { samples, ftpW: 250, utcOffsetMinutes: 60 };
