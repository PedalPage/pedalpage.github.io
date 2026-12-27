// IndexedDB storage (via Dexie): rides, their 1 Hz samples, and app settings.
import Dexie, { type EntityTable, type Table } from 'dexie';
import { createBackup, type Backup } from '../core/backup';
import type { RecordedSample, RecordedSession, RideNotes } from '../core/recording';
import type { SoundSetId } from '../core/sound-sets';
import type { ThemeId } from '../core/theme';

/** Changes the rider made to the workout. */
export type RideChanges = Pick<RecordedSession, 'blockDeltas' | 'lengthDeltas' | 'hrLimits'>;

/** What the app does by itself during a ride. */
export interface RideOptions {
  sound: boolean;
  soundSet: SoundSetId;
  /** 0 to 100 */
  volume: number;
  drink: boolean;
  drinkEveryMin: number;
  cadenceGuard: boolean;
  /** Of the simulated road in free blocks, in percent. */
  slope: number;
}

export interface Settings {
  rideOptions?: RideOptions;
  ftpW?: number;
  weightKg?: number;
  theme?: ThemeId;
  /** Version of the disclaimer the rider accepted. */
  disclaimer?: string;
}

interface SettingsRow {
  key: 'app';
  value: Settings;
}

export type NewSession = Pick<RecordedSession, 'startedAt' | 'workout' | 'ftpW' | 'weightKg'> &
  RideChanges;

class Db extends Dexie {
  sessions!: EntityTable<RecordedSession, 'id'>;
  samples!: Table<RecordedSample, [number, number]>;
  settings!: Table<SettingsRow, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      sessions: '++id, startedAt',
      samples: '[sessionId+t], sessionId',
      settings: 'key',
    });
  }
}

export class PedalStore {
  readonly #db: Db;

  constructor(name = 'pedalpage') {
    this.#db = new Db(name);
  }

  async startSession(s: NewSession): Promise<number> {
    return this.#db.sessions.add({ ...s, finished: false, endedAt: null });
  }

  /** Called every few seconds while riding, so a closed tab loses little. */
  async appendSamples(samples: RecordedSample[]): Promise<void> {
    await this.#db.samples.bulkPut(samples);
  }

  async finishSession(id: number, endedAt: number): Promise<void> {
    await this.#db.sessions.update(id, { finished: true, endedAt });
  }

  async updateChanges(id: number, changes: RideChanges): Promise<void> {
    await this.#db.sessions.update(id, changes);
  }

  async updateNotes(id: number, notes: RideNotes): Promise<void> {
    await this.#db.sessions.update(id, { notes });
  }

  async updatePosition(id: number, positionS: number): Promise<void> {
    await this.#db.sessions.update(id, { positionS });
  }

  async session(id: number): Promise<RecordedSession | null> {
    return (await this.#db.sessions.get(id)) ?? null;
  }

  /** Newest first. */
  async sessions(): Promise<RecordedSession[]> {
    return this.#db.sessions.orderBy('startedAt').reverse().toArray();
  }

  /** Samples of one ride, in time order. */
  async samples(sessionId: number): Promise<RecordedSample[]> {
    return this.#db.samples
      .where('[sessionId+t]')
      .between([sessionId, Dexie.minKey], [sessionId, Dexie.maxKey])
      .toArray();
  }

  /** One sample is one ridden second. */
  async riddenSeconds(sessionId: number): Promise<number> {
    return this.#db.samples.where('sessionId').equals(sessionId).count();
  }

  async unfinishedSession(): Promise<RecordedSession | null> {
    const latest = await this.#db.sessions
      .orderBy('startedAt')
      .reverse()
      .filter((s) => !s.finished)
      .first();
    return latest ?? null;
  }

  async deleteSession(id: number): Promise<void> {
    await this.#db.transaction('rw', this.#db.sessions, this.#db.samples, async () => {
      await this.#db.samples.where('sessionId').equals(id).delete();
      await this.#db.sessions.delete(id);
    });
  }

  async settings(): Promise<Settings> {
    return (await this.#db.settings.get('app'))?.value ?? {};
  }

  async updateSettings(changes: Partial<Settings>): Promise<void> {
    const { settings } = this.#db;
    // One transaction, so that changes at the same time do not undo each other.
    await this.#db.transaction('rw', settings, async () => {
      const value = { ...(await this.settings()), ...changes };
      await settings.put({ key: 'app', value });
    });
  }

  async exportBackup(now: Date): Promise<Backup> {
    const sessions = await Promise.all(
      (await this.sessions()).map(async (session) => ({
        session,
        samples: await this.samples(session.id),
      })),
    );
    const { ftpW, weightKg } = await this.settings();
    return createBackup({ sessions, ftpW, weightKg }, now);
  }

  async markBackedUp(backup: Backup): Promise<void> {
    const ids = backup.sessions.filter((s) => s.session.finished).map((s) => s.session.id);
    await this.#db.sessions.where('id').anyOf(ids).modify({ backedUp: true });
  }

  /** Finished rides that are only in this browser. */
  async ridesWithoutBackup(): Promise<number> {
    return this.#db.sessions.filter((s) => s.finished && !s.backedUp).count();
  }

  /** Adds the backup's rides; a ride with the same start time already here is skipped. */
  async importBackup(backup: Backup): Promise<{ added: number; skipped: number }> {
    const { sessions, samples } = this.#db;
    const result = await this.#db.transaction('rw', sessions, samples, async () => {
      const known = new Set((await sessions.toArray()).map((s) => s.startedAt));
      let added = 0;
      for (const entry of backup.sessions) {
        if (known.has(entry.session.startedAt)) continue;
        const { id: _, ...session } = entry.session;
        const id = await sessions.add({ ...session, backedUp: true });
        await samples.bulkPut(entry.samples.map((s) => ({ ...s, sessionId: id })));
        added++;
      }
      return { added, skipped: backup.sessions.length - added };
    });
    const { ftpW, weightKg } = backup;
    if (ftpW !== undefined) await this.updateSettings({ ftpW });
    if (weightKg !== undefined) await this.updateSettings({ weightKg });
    return result;
  }

  /** Deletes the whole database (tests, or a "reset" in settings). */
  async destroy(): Promise<void> {
    await this.#db.delete();
  }
}

/** Asks the browser not to evict our data under storage pressure. */
export async function requestPersistence(): Promise<boolean> {
  return (await navigator.storage?.persist?.()) ?? false;
}
