import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import type { RecordedSample } from '../core/recording';
import { PedalStore } from './store';

const workout = { name: 'Z2', author: '', description: '', tags: [], segments: [] };
let n = 0;
const stores: PedalStore[] = [];
const fresh = () => {
  const s = new PedalStore(`test-${++n}`);
  stores.push(s);
  return s;
};
afterEach(async () => {
  await Promise.all(stores.splice(0).map((s) => s.destroy()));
});

const sample = (sessionId: number, t: number, powerW = 100): RecordedSample => ({
  sessionId,
  t,
  blockIndex: 0,
  powerW,
  hrBpm: null,
  cadenceRpm: 85,
  speedKmh: 30,
});

describe('PedalStore sessions', () => {
  it('records a ride from start to finish', async () => {
    const store = fresh();
    const id = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    await store.appendSamples([sample(id, 2000), sample(id, 1000)]);
    await store.appendSamples([sample(id, 3000)]);
    await store.finishSession(id, 4000);
    expect(await store.session(id)).toMatchObject({ id, finished: true, endedAt: 4000 });
    expect((await store.samples(id)).map((s) => s.t)).toEqual([1000, 2000, 3000]);
  });

  it('keeps the answers after the ride, also through a backup', async () => {
    const [store, other] = [fresh(), fresh()];
    const id = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    const notes = { temperatureC: 19.5, text: 'Good legs' };
    await store.updateNotes(id, notes);
    await other.importBackup(await store.exportBackup(new Date()));
    expect((await other.sessions())[0].notes).toEqual(notes);
  });

  it('keeps the fine-tune deltas with the session', async () => {
    const store = fresh();
    const id = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    const deltas = { blockDeltas: { 2: -5 }, lengthDeltas: { 3: 10 } };
    await store.updateChanges(id, deltas);
    expect(await store.session(id)).toMatchObject(deltas);
  });

  it('lists rides newest first', async () => {
    const store = fresh();
    await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    await store.startSession({ startedAt: 5000, workout, ftpW: 216, blockDeltas: {} });
    expect((await store.sessions()).map((s) => s.startedAt)).toEqual([5000, 1000]);
  });

  it('finds the latest ride that never finished, for recovery', async () => {
    const store = fresh();
    const a = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    const b = await store.startSession({ startedAt: 2000, workout, ftpW: 216, blockDeltas: {} });
    await store.finishSession(b, 3000);
    expect((await store.unfinishedSession())?.id).toBe(a);
    await store.finishSession(a, 1500);
    expect(await store.unfinishedSession()).toBeNull();
  });

  it('deletes a ride with its samples', async () => {
    const store = fresh();
    const id = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    await store.appendSamples([sample(id, 1000)]);
    await store.deleteSession(id);
    expect(await store.session(id)).toBeNull();
    expect(await store.samples(id)).toEqual([]);
  });
});

describe('PedalStore settings', () => {
  it('starts empty and merges updates', async () => {
    const store = fresh();
    expect(await store.settings()).toEqual({});
    await store.updateSettings({ ftpW: 216 });
    await store.updateSettings({ ftpW: 220 });
    expect(await store.settings()).toEqual({ ftpW: 220 });
  });

  it('keeps both of two changes made at the same time', async () => {
    const store = fresh();
    await Promise.all([
      store.updateSettings({ ftpW: 216 }),
      store.updateSettings({ theme: 'ember' }),
    ]);
    expect(await store.settings()).toEqual({ ftpW: 216, theme: 'ember' });
  });
});

describe('PedalStore backup', () => {
  it('exports every ride with its samples and the FTP', async () => {
    const store = fresh();
    const id = await store.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    await store.appendSamples([sample(id, 1000)]);
    await store.updateSettings({ ftpW: 216 });
    const backup = await store.exportBackup(new Date(9000));
    expect(backup).toMatchObject({ exportedAt: 9000, ftpW: 216 });
    expect(backup.sessions).toHaveLength(1);
    expect(backup.sessions[0].samples).toHaveLength(1);
  });

  it('imports into another browser, skipping rides it already has', async () => {
    const source = fresh();
    const a = await source.startSession({ startedAt: 1000, workout, ftpW: 216, blockDeltas: {} });
    await source.appendSamples([sample(a, 1000, 111)]);
    await source.startSession({ startedAt: 2000, workout, ftpW: 216, blockDeltas: {} });
    await source.updateSettings({ ftpW: 216, weightKg: 82.5 });
    const backup = await source.exportBackup(new Date(9000));

    const target = fresh();
    const existing = await target.startSession({
      startedAt: 2000,
      workout,
      ftpW: 216,
      blockDeltas: {},
    });
    expect(await target.importBackup(backup)).toEqual({ added: 1, skipped: 1 });

    const imported = (await target.sessions()).find((s) => s.startedAt === 1000);
    expect(imported?.id).not.toBe(existing);
    expect((await target.samples(imported?.id ?? -1)).map((s) => s.powerW)).toEqual([111]);
    expect(await target.settings()).toEqual({ ftpW: 216, weightKg: 82.5 });
  });

  it('counts the finished rides that are in no backup', async () => {
    const [store, other] = [fresh(), fresh()];
    const ride = (startedAt: number) =>
      store.startSession({ startedAt, workout, ftpW: 216, blockDeltas: {} });
    await store.finishSession(await ride(1000), 2000);
    const running = await ride(3000);
    expect(await store.ridesWithoutBackup()).toBe(1);

    const backup = await store.exportBackup(new Date(4000));
    await store.markBackedUp(backup);
    expect(await store.ridesWithoutBackup()).toBe(0);
    // The file had only the first half of the ride that was still going on.
    await store.finishSession(running, 5000);
    expect(await store.ridesWithoutBackup()).toBe(1);

    await other.importBackup(backup);
    expect(await other.ridesWithoutBackup()).toBe(0);
  });

  it('keeps the local FTP when the backup has none', async () => {
    const target = fresh();
    await target.updateSettings({ ftpW: 230 });
    await target.importBackup({
      format: 'pedalpage-backup',
      version: 1,
      exportedAt: 0,
      sessions: [],
    });
    expect((await target.settings()).ftpW).toBe(230);
  });
});
