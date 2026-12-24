// The rider's settings and the database connections of the app.
import { parseBackup } from './core/backup';
import { DISCLAIMER_VERSION } from './core/disclaimer';
import { DEFAULT_SOUND_SET } from './core/sound-sets';
import { nudgeSlope } from './core/session/slope';
import { DEFAULT_THEME, type ThemeId } from './core/theme';
import { download } from './services/files';
import { PedalStore, type RideOptions } from './services/store';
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

  async load(): Promise<void> {
    const { ftpW, weightKg, theme, rideOptions, disclaimer } = await store.settings();
    this.ftpW = ftpW;
    this.weightKg = weightKg;
    this.theme = theme ?? DEFAULT_THEME;
    this.rideOptions = { ...DEFAULT_OPTIONS, ...rideOptions };
    this.disclaimerAccepted = disclaimer === DISCLAIMER_VERSION;
    this.loaded = true;
  }

  async acceptDisclaimer(): Promise<void> {
    await store.updateSettings({ disclaimer: DISCLAIMER_VERSION });
    this.disclaimerAccepted = true;
  }

  async setRideOptions(changes: Partial<RideOptions>): Promise<void> {
    this.rideOptions = { ...this.rideOptions, ...changes };
    await store.updateSettings({ rideOptions: this.rideOptions });
  }

  /** Changes the slope of the free blocks; more steps are harder. */
  tilt(steps: number): Promise<void> {
    return this.setRideOptions({ slope: nudgeSlope(this.rideOptions.slope, steps) });
  }

  async setTheme(theme: ThemeId): Promise<void> {
    this.theme = theme;
    await store.updateSettings({ theme });
  }

  async setRider(ftpW: number, weightKg: number | undefined): Promise<void> {
    await store.updateSettings({ ftpW, weightKg });
    this.ftpW = ftpW;
    this.weightKg = weightKg;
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
