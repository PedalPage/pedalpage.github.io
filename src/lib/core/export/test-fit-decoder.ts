// Reads FIT files back in tests, written from the protocol and apart from the writer.
import { fitCrc } from './fit-writer';

type Value = number | string | Date;
export type Message = Record<string, Value | undefined>;

const FIT_EPOCH_MS = Date.UTC(1989, 11, 31);

/** Field number, and what to divide by; `date` and `text` are not divided. */
type Field = readonly [number, number | 'date' | 'text'];

const PROFILE: Record<number, { name: string; fields: Record<string, Field> }> = {
  0: { name: 'fileId', fields: { type: [0, 1], manufacturer: [1, 1], timeCreated: [4, 'date'] } },
  18: {
    name: 'session',
    fields: {
      timestamp: [253, 'date'],
      startTime: [2, 'date'],
      sport: [5, 1],
      subSport: [6, 1],
      totalElapsedTime: [7, 1000],
      totalTimerTime: [8, 1000],
      totalDistance: [9, 100],
      totalCalories: [11, 1],
      avgHeartRate: [16, 1],
      maxHeartRate: [17, 1],
      avgCadence: [18, 1],
      maxCadence: [19, 1],
      avgPower: [20, 1],
      maxPower: [21, 1],
      firstLapIndex: [25, 1],
      numLaps: [26, 1],
      normalizedPower: [34, 1],
      trainingStressScore: [35, 10],
      intensityFactor: [36, 1000],
      thresholdPower: [45, 1],
    },
  },
  19: {
    name: 'lap',
    fields: {
      messageIndex: [254, 1],
      timestamp: [253, 'date'],
      startTime: [2, 'date'],
      totalElapsedTime: [7, 1000],
      totalTimerTime: [8, 1000],
      totalDistance: [9, 100],
      totalCalories: [11, 1],
      avgHeartRate: [15, 1],
      maxHeartRate: [16, 1],
      avgCadence: [17, 1],
      maxCadence: [18, 1],
      avgPower: [19, 1],
      maxPower: [20, 1],
      sport: [25, 1],
      normalizedPower: [33, 1],
      subSport: [39, 1],
    },
  },
  20: {
    name: 'record',
    fields: {
      timestamp: [253, 'date'],
      heartRate: [3, 1],
      cadence: [4, 1],
      distance: [5, 100],
      speed: [6, 1000],
      power: [7, 1],
    },
  },
  21: { name: 'event', fields: { timestamp: [253, 'date'], event: [0, 1], eventType: [1, 1] } },
  26: { name: 'workout', fields: { sport: [4, 1], wktName: [8, 'text'] } },
  34: {
    name: 'activity',
    fields: {
      timestamp: [253, 'date'],
      totalTimerTime: [0, 1000],
      numSessions: [1, 1],
      type: [2, 1],
      event: [3, 1],
      eventType: [4, 1],
    },
  },
};

const TEXT = 0x07;
const ZERO_IS_INVALID = 0x8c;

interface Definition {
  global: number;
  fields: { num: number; size: number; type: number }[];
}

function readValue(bytes: Uint8Array, type: number): number | string | undefined {
  if (type === TEXT) return new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(0)));
  const value = bytes.reduceRight((sum, byte) => sum * 256 + byte, 0);
  const invalid = type === ZERO_IS_INVALID ? 0 : 256 ** bytes.length - 1;
  return value === invalid ? undefined : value;
}

function named(global: number, raw: Map<number, number | string | undefined>): Message {
  const message: Message = {};
  for (const [name, [num, unit]] of Object.entries(PROFILE[global].fields)) {
    const value = raw.get(num);
    if (value === undefined) continue;
    if (typeof value === 'string') message[name] = value;
    else if (unit === 'date') message[name] = new Date(FIT_EPOCH_MS + value * 1000);
    else message[name] = value / Number(unit);
  }
  return message;
}

/** Messages by name. Throws if the file is damaged or has an unknown message. */
export function decodeFit(file: Uint8Array): Record<string, Message[]> {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const end = file.length - 2;
  if (file[0] !== 14 || new TextDecoder().decode(file.subarray(8, 12)) !== '.FIT') {
    throw new Error('not a FIT file');
  }
  if (view.getUint32(4, true) !== end - 14) throw new Error('wrong data size');
  if (view.getUint16(end, true) !== fitCrc(file.subarray(0, end))) throw new Error('wrong CRC');

  const definitions = new Map<number, Definition>();
  const messages: Record<string, Message[]> = {};
  let at = 14;
  while (at < end) {
    const header = file[at++];
    const local = header & 0x0f;
    if (header & 0x40) {
      // One reserved byte, then the byte order: 0 is little-endian.
      if (file[at + 1] !== 0) throw new Error('big-endian is not supported');
      const count = file[at + 4];
      const fields = Array.from({ length: count }, (_, i) => {
        const [num, size, type] = file.subarray(at + 5 + 3 * i);
        return { num, size, type };
      });
      definitions.set(local, { global: view.getUint16(at + 2, true), fields });
      at += 5 + 3 * count;
      continue;
    }
    const definition = definitions.get(local);
    if (!definition || !PROFILE[definition.global]) throw new Error(`unknown message at ${at}`);
    const raw = new Map<number, number | string | undefined>();
    for (const { num, size, type } of definition.fields) {
      raw.set(num, readValue(file.subarray(at, at + size), type));
      at += size;
    }
    (messages[PROFILE[definition.global].name] ??= []).push(named(definition.global, raw));
  }
  if (at !== end) throw new Error('the last message is cut');
  return messages;
}
