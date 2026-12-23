// FIT activity file for an indoor ride. Field numbers and enums are from the FIT profile.
import { cumulativeDistanceM, summarize, type Activity, type ActivitySummary } from './activity';
import { FitWriter, fitTime, type MessageType } from './fit-writer';

export { fitCrc } from './fit-writer';

const FILE_ACTIVITY = 4;
const MANUFACTURER_DEVELOPMENT = 255;
const SPORT_CYCLING = 2;
// Strava shows this one as a virtual ride, indoor cycling as a plain ride.
const SUB_SPORT_VIRTUAL_ACTIVITY = 58;
const EVENT_TIMER = 0;
const EVENT_SESSION = 8;
const EVENT_LAP = 9;
const EVENT_ACTIVITY = 26;
const EVENT_TYPE_START = 0;
const EVENT_TYPE_STOP = 1;
const EVENT_TYPE_STOP_ALL = 4;
const TIMER_TRIGGER_MANUAL = 0;
const ACTIVITY_MANUAL = 0;
const TIMESTAMP = 253;

const FILE_ID: MessageType = {
  global: 0,
  fields: [
    [0, 'enum'], // type
    [1, 'uint16'], // manufacturer
    [4, 'uint32'], // time_created
  ],
};

const EVENT: MessageType = {
  global: 21,
  fields: [
    [TIMESTAMP, 'uint32'],
    [0, 'enum'], // event
    [1, 'enum'], // event_type
    [3, 'uint32'], // data: timer_trigger
  ],
};

const WORKOUT: MessageType = {
  global: 26,
  fields: [
    [4, 'enum'], // sport
    [8, 'string'], // wkt_name
  ],
};

const RECORD: MessageType = {
  global: 20,
  fields: [
    [TIMESTAMP, 'uint32'],
    [7, 'uint16'], // power, W
    [3, 'uint8'], // heart_rate, bpm
    [4, 'uint8'], // cadence, rpm
    [6, 'uint16'], // speed, m/s × 1000
    [5, 'uint32'], // distance, m × 100
  ],
};

// Lap and session share the totals, but with different field numbers.
const LAP: MessageType = {
  global: 19,
  fields: [
    [254, 'uint16'], // message_index
    [TIMESTAMP, 'uint32'],
    [0, 'enum'], // event
    [1, 'enum'], // event_type
    [2, 'uint32'], // start_time
    [25, 'enum'], // sport
    [39, 'enum'], // sub_sport
    [7, 'uint32'], // total_elapsed_time, s × 1000
    [8, 'uint32'], // total_timer_time, s × 1000
    [9, 'uint32'], // total_distance, m × 100
    [11, 'uint16'], // total_calories
    [19, 'uint16'], // avg_power
    [20, 'uint16'], // max_power
    [15, 'uint8'], // avg_heart_rate
    [16, 'uint8'], // max_heart_rate
    [17, 'uint8'], // avg_cadence
    [18, 'uint8'], // max_cadence
    [33, 'uint16'], // normalized_power
  ],
};

const SESSION: MessageType = {
  global: 18,
  fields: [
    [TIMESTAMP, 'uint32'],
    [0, 'enum'], // event
    [1, 'enum'], // event_type
    [2, 'uint32'], // start_time
    [5, 'enum'], // sport
    [6, 'enum'], // sub_sport
    [7, 'uint32'], // total_elapsed_time, s × 1000
    [8, 'uint32'], // total_timer_time, s × 1000
    [9, 'uint32'], // total_distance, m × 100
    [11, 'uint16'], // total_calories
    [20, 'uint16'], // avg_power
    [21, 'uint16'], // max_power
    [16, 'uint8'], // avg_heart_rate
    [17, 'uint8'], // max_heart_rate
    [18, 'uint8'], // avg_cadence
    [19, 'uint8'], // max_cadence
    [34, 'uint16'], // normalized_power
    [35, 'uint16'], // training_stress_score × 10
    [36, 'uint16'], // intensity_factor × 1000
    [45, 'uint16'], // threshold_power
    [25, 'uint16'], // first_lap_index
    [26, 'uint16'], // num_laps
  ],
};

const ACTIVITY: MessageType = {
  global: 34,
  fields: [
    [TIMESTAMP, 'uint32'],
    [0, 'uint32'], // total_timer_time, s × 1000
    [1, 'uint16'], // num_sessions
    [2, 'enum'], // type
    [3, 'enum'], // event
    [4, 'enum'], // event_type
    [5, 'uint32'], // local_timestamp
  ],
};

const scaled = (v: number | null, scale: number) => (v === null ? null : v * scale);

// Strava counts pauses as riding and distorts the averages, see docs/strava-upload.md.
function withoutPauses(activity: Activity): Activity {
  const start = activity.samples[0]?.time.getTime() ?? 0;
  const samples = activity.samples.map((s, i) => ({ ...s, time: new Date(start + i * 1000) }));
  return { ...activity, samples };
}

const totalsOf = (sum: ActivitySummary) => [
  sum.elapsedS * 1000,
  sum.timerS * 1000,
  sum.distanceM * 100,
  sum.kcal,
  sum.avgPowerW,
  sum.maxPowerW,
  sum.avgHrBpm,
  sum.maxHrBpm,
  sum.avgCadenceRpm,
  sum.maxCadenceRpm,
];

export function buildFit(recorded: Activity): Uint8Array {
  const activity = withoutPauses(recorded);
  const { samples } = activity;
  const sum = summarize(activity);
  const distances = cumulativeDistanceM(samples);
  const w = new FitWriter();
  w.write(FILE_ID, [FILE_ACTIVITY, MANUFACTURER_DEVELOPMENT, fitTime(sum.startTime)]);
  if (activity.name) w.write(WORKOUT, [SPORT_CYCLING, activity.name]);

  w.write(EVENT, [fitTime(sum.startTime), EVENT_TIMER, EVENT_TYPE_START, TIMER_TRIGGER_MANUAL]);
  samples.forEach((s, i) => {
    const speed = s.speedKmh === null ? null : s.speedKmh / 3.6;
    w.write(RECORD, [
      fitTime(s.time),
      s.powerW,
      s.hrBpm,
      s.cadenceRpm,
      scaled(speed, 1000),
      distances[i] * 100,
    ]);
  });
  const lastTime = fitTime(samples[samples.length - 1].time);
  w.write(EVENT, [lastTime, EVENT_TIMER, EVENT_TYPE_STOP_ALL, TIMER_TRIGGER_MANUAL]);

  const end = fitTime(sum.endTime);
  const start = fitTime(sum.startTime);
  const sport = [SPORT_CYCLING, SUB_SPORT_VIRTUAL_ACTIVITY];
  const laps = activity.laps ?? [0];
  laps.forEach((from, i) => {
    const lap = summarize({ ...activity, samples: samples.slice(from, laps[i + 1]) });
    const [lapStart, lapEnd] = [fitTime(lap.startTime), fitTime(lap.endTime)];
    const event = [EVENT_LAP, EVENT_TYPE_STOP, lapStart];
    w.write(LAP, [i, lapEnd, ...event, ...sport, ...totalsOf(lap), lap.normalizedPowerW]);
  });
  w.write(SESSION, [
    end,
    EVENT_SESSION,
    EVENT_TYPE_STOP,
    start,
    ...sport,
    ...totalsOf(sum),
    sum.normalizedPowerW,
    scaled(sum.tss, 10),
    scaled(sum.intensityFactor, 1000),
    activity.ftpW ?? null,
    0,
    laps.length,
  ]);
  const localEnd = end + (activity.utcOffsetMinutes ?? 0) * 60;
  w.write(ACTIVITY, [
    end,
    sum.timerS * 1000,
    1,
    ACTIVITY_MANUAL,
    EVENT_ACTIVITY,
    EVENT_TYPE_STOP,
    localEnd,
  ]);
  return w.finish();
}
