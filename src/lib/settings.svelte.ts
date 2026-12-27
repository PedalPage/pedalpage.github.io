// The rider's settings and the database connections of the app.
import { parseBackup } from './core/backup';
import { DISCLAIMER_VERSION } from './core/disclaimer';
import { errorText } from './core/error-text';
import { DEFAULT_SOUND_SET } from './core/sound-sets';
import { nudgeSlope } from './core/session/slope';
import { DEFAULT_THEME, type ThemeId } from './core/theme';
import { download } from './services/files';
import { PedalStore, type RideOptions, type Settings } from './services/store';
import { simulated } from './simulator';

export const store = new PedalStore();
/** Simulated rides get their own database, so they never mix with real ones or backups. */
export const simulatorStore = new PedalStore('pedalpage-simulator');
export const rideStore = simulated ? simulatorStore : store;

const DEFAULT_OPTIONS: RideOptions = {
  sound: true,
  soundSet: DEFAULT_SOUND_SET,
  volume: 50,
  drink: true,
  drinkEveryMin: 15,
  cadenceGuard: true,
  slope: 0,
};

class AppSettings {
  rideOptions = $state.raw(DEFAULT_OPTIONS);
  ftpW = $state<number>();
  weightKg = $state<number>();
  theme = $state<ThemeId>(DEFAULT_THEME);
  loaded = $state(false);
  disclaimerAccepted = $state(false);
  /** Why the storage did not work the last time; empty if it did. */
  error = $state('');

  async load(): Promise<void> {
    let stored: Settings;
    try {
      stored = await store.settings();
    } catch (e) {
      this.error = `PedalPage needs the storage of this browser, but it does not work: ${errorText(e)}`;
      return;
    }
    const { ftpW, weightKg, theme, rideOptions, disclaimer } = stored;
    this.ftpW = ftpW;
    this.weightKg = weightKg;
    this.theme = theme ?? DEFAULT_THEME;
    this.rideOptions = { ...DEFAULT_OPTIONS, ...rideOptions };
    this.disclaimerAccepted = disclaimer === DISCLAIMER_VERSION;
    this.loaded = true;
  }

  async acceptDisclaimer(): Promise<void> {
    this.disclaimerAccepted = await this.#save({ disclaimer: DISCLAIMER_VERSION });
  }

  async setRideOptions(changes: Partial<RideOptions>): Promise<void> {
    this.rideOptions = { ...this.rideOptions, ...changes };
    await this.#save({ rideOptions: this.rideOptions });
  }

  /** Changes the slope of the free blocks; more steps are harder. */
  tilt(steps: number): Promise<void> {
    return this.setRideOptions({ slope: nudgeSlope(this.rideOptions.slope, steps) });
  }

  async setTheme(theme: ThemeId): Promise<void> {
    this.theme = theme;
    await this.#save({ theme });
  }

  /** Tells whether it was saved. */
  async setRider(ftpW: number, weightKg: number | undefined): Promise<boolean> {
    const saved = await this.#save({ ftpW, weightKg });
    if (saved) {
      this.ftpW = ftpW;
      this.weightKg = weightKg;
    }
    return saved;
  }

  async #save(changes: Partial<Settings>): Promise<boolean> {
    try {
      await store.updateSettings(changes);
      this.error = '';
      return true;
    } catch (e) {
      this.error = `The settings were not saved: ${errorText(e)}`;
      return false;
    }
  }

  async exportBackup(): Promise<void> {
    const now = new Date();
    const backup = await store.exportBackup(now);
    const name = `pedalpage-backup-${now.toISOString().slice(0, 10)}.json`;
    download(name, JSON.stringify(backup), 'application/json');
    await store.markBackedUp(backup);
  }

  async importBackup(file: File): Promise<{ added: number; skipped: number }> {
    const result = await store.importBackup(parseBackup(await file.text()));
    await this.load();
    return result;
  }
}

export const settings = new AppSettings();

/** Null while the reminder is off. */
export function drinkEveryS(): number | null {
  const { drink, drinkEveryMin } = settings.rideOptions;
  return drink ? drinkEveryMin * 60 : null;
}
