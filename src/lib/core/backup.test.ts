import { describe, expect, it } from 'vitest';
import { BackupError, createBackup, parseBackup } from './backup';
import type { RecordedSample, RecordedSession } from './recording';

const session: RecordedSession = {
  id: 7,
  startedAt: 1_000_000,
  endedAt: 1_060_000,
  finished: true,
  workout: { name: 'Z2', author: '', description: '', tags: [], segments: [] },
  ftpW: 216,
  blockDeltas: {},
};
const samples: RecordedSample[] = [
  {
    sessionId: 7,
    t: 1_000_000,
    blockIndex: 0,
    powerW: 150,
    hrBpm: null,
    cadenceRpm: 85,
    speedKmh: 30,
  },
];

describe('backup', () => {
  it('round-trips sessions, samples and settings through JSON', () => {
    const json = JSON.stringify(
      createBackup({ sessions: [{ session, samples }], ftpW: 216 }, new Date(5_000)),
    );
    const parsed = parseBackup(json);
    expect(parsed.exportedAt).toBe(5_000);
    expect(parsed.ftpW).toBe(216);
    expect(parsed.sessions).toEqual([{ session, samples }]);
  });

  it('marks the file format and version', () => {
    expect(createBackup({ sessions: [] }, new Date(0))).toMatchObject({
      format: 'pedalpage-backup',
      version: 1,
    });
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseBackup('not json')).toThrow(BackupError);
  });

  it('rejects other JSON files', () => {
    expect(() => parseBackup('{"hello": 1}')).toThrow(/not a PedalPage backup/);
  });

  it('rejects backups from a newer version', () => {
    const newer = JSON.stringify({ ...createBackup({ sessions: [] }, new Date(0)), version: 2 });
    expect(() => parseBackup(newer)).toThrow(/newer/);
  });

  it('rejects malformed sessions', () => {
    const bad = JSON.stringify({
      ...createBackup({ sessions: [] }, new Date(0)),
      sessions: [{ session: { id: 1 }, samples: [] }],
    });
    expect(() => parseBackup(bad)).toThrow(BackupError);
  });
});
