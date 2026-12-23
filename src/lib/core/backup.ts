// Backup file: all rides plus settings as one JSON document, for moving between browsers.
import type { RecordedSample, RecordedSession } from './recording';

export class BackupError extends Error {
  override name = 'BackupError';
}

export interface SessionWithSamples {
  session: RecordedSession;
  samples: RecordedSample[];
}

export interface BackupContent {
  sessions: SessionWithSamples[];
  ftpW?: number;
  weightKg?: number;
}

export interface Backup extends BackupContent {
  format: 'pedalpage-backup';
  version: number;
  exportedAt: number;
}

const FORMAT = 'pedalpage-backup';
const VERSION = 1;

export function createBackup(content: BackupContent, now: Date): Backup {
  return { format: FORMAT, version: VERSION, exportedAt: now.getTime(), ...content };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function isSession(v: unknown): v is RecordedSession {
  return (
    isObject(v) &&
    isNumber(v.id) &&
    isNumber(v.startedAt) &&
    (v.endedAt === null || isNumber(v.endedAt)) &&
    typeof v.finished === 'boolean' &&
    isObject(v.workout) &&
    typeof v.workout.name === 'string' &&
    Array.isArray(v.workout.segments) &&
    isNumber(v.ftpW) &&
    isObject(v.blockDeltas)
  );
}

const isSample = (v: unknown): v is RecordedSample =>
  isObject(v) && isNumber(v.sessionId) && isNumber(v.t) && isNumber(v.blockIndex);

function isEntry(v: unknown): v is SessionWithSamples {
  return (
    isObject(v) && isSession(v.session) && Array.isArray(v.samples) && v.samples.every(isSample)
  );
}

/** Parses and checks a backup file; throws BackupError with a readable reason. */
export function parseBackup(json: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new BackupError('the file is not valid JSON');
  }
  if (!isObject(data) || data.format !== FORMAT || !isNumber(data.version)) {
    throw new BackupError('not a PedalPage backup');
  }
  if (data.version > VERSION) {
    throw new BackupError(`backup version ${data.version} is newer than this app supports`);
  }
  if (!Array.isArray(data.sessions) || !data.sessions.every(isEntry)) {
    throw new BackupError('the backup contains a damaged ride');
  }
  return data as unknown as Backup;
}
