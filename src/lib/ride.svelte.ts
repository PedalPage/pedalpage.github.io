// The ride in progress, shared by all pages so that leaving the ride page does not stop it.
import type { RecordedSample, RecordedSession } from './core/recording';
import { pickCadence, STALE_AFTER_MS } from './core/session/cadence-source';
import type { BlockDeltas } from './core/session/adjustments';
import type { BlockStats } from './core/session/block-stats';
import type { HrLimit, HrLimits } from './core/session/hr-limit';
import type { OffTarget } from './core/session/off-target';
import { restoreSession, type SessionEvent, type SessionState } from './core/session/session';
import type { PowerTrace } from './core/workout/profile';
import type { FlatBlock, Workout } from './core/workout/workout';
import { devices } from './devices.svelte';
import { eventLog } from './services/event-log';
import { closeRide, Ride, type RideInput, type RidePlan } from './services/session';
import { playCue, prepareSound } from './services/sound';
import { startTicker } from './services/ticker';
import type { DeviceReading, DeviceRole } from './services/types';
import { keepScreenOn } from './services/wake-lock';
import { drinkEveryS, rideStore, settings } from './settings.svelte';

export interface RideView {
  workout: Workout;
  ftpW: number;
  /** With the fine-tuning applied. */
  blocks: FlatBlock[];
  powerDeltas: BlockDeltas;
  lengthDeltas: BlockDeltas;
  stats: BlockStats;
  trace: PowerTrace;
  state: SessionState;
  targetW: number | null;
  powerOff: OffTarget;
  cadenceOff: OffTarget;
  hrLimits: HrLimits;
  /** The limit that counts now, in bpm. */
  hrLimitBpm: number | null;
  hrHigh: boolean;
  /** Easier target to offer. */
  offeredW: number | null;
  /** The load is halved because of a low cadence, until this one is reached. */
  backRpm: number | null;
  /** The ride is over but the trainer still holds the last target. */
  holding: boolean;
  input: RideInput;
}

const PAUSED = {
  auto: 'Paused. Pedal to continue.',
  manual: 'Paused. Press Resume to continue.',
  trainer: 'Paused: the trainer is not connected.',
};

/** What the rider has to do now; empty while riding. */
export function rideMessage({ state, input }: RideView): string {
  if (state.pauseReason) return PAUSED[state.pauseReason];
  if (state.status !== 'armed') return '';
  return input.trainerConnected ? 'Ready. Start pedaling.' : 'Waiting for the trainer.';
}

function readDevices(): RideInput {
  const now = performance.now();
  const value = (role: DeviceRole, key: keyof DeviceReading) => {
    const { reading, readAt } = devices.state[role];
    return now - readAt < STALE_AFTER_MS ? (reading?.[key] ?? null) : null;
  };
  const cadence = (role: DeviceRole) => {
    const { reading, readAt } = devices.state[role];
    return reading && { rpm: reading.cadenceRpm ?? null, ageMs: now - readAt };
  };
  const picked = pickCadence({ sensor: cadence('cadence'), trainer: cadence('trainer') });
  return {
    trainerConnected: devices.state.trainer.status === 'connected',
    powerW: value('trainer', 'powerW'),
    speedKmh: value('trainer', 'speedKmh'),
    hrBpm: value('hrm', 'hrBpm'),
    cadenceRpm: picked?.rpm ?? null,
  };
}

class CurrentRide {
  view = $state.raw<RideView>();
  /** The ride just finished, once it is completely in storage. */
  saved = $state.raw<{ session: RecordedSession; samples: RecordedSample[] }>();
  /** A ride the app was closed on, waiting for the rider's decision. */
  unfinished = $state.raw<RecordedSession>();
  error = $state('');
  #ride: Ride | null = null;
  #cleanup: (() => void) | null = null;

  /** The trainer follows the ride: from the start until it is released after the end. */
  get active(): boolean {
    return this.view !== undefined && (this.view.state.status !== 'finished' || this.view.holding);
  }

  start(workout: Workout, ftpW: number): void {
    this.#begin({ workout, ftpW, weightKg: settings.weightKg });
  }

  press(type: Exclude<SessionEvent['type'], 'tick'>): void {
    this.#ride?.press(type);
    this.#update();
  }

  adjust(what: 'power' | 'length', index: number, step: number): void {
    this.#ride?.adjust(what, index, step);
    this.#update();
  }

  limitHeartRate(index: number, limit: HrLimit | null): void {
    this.#ride?.limitHeartRate(index, limit);
    this.#update();
  }

  easeOff(): void {
    this.#ride?.easeOff();
    this.#update();
  }

  retrySave(): void {
    this.error = '';
    void this.#ride?.save();
  }

  /** Leaves the summary of a finished ride. */
  close(): void {
    this.#end();
    this.#ride = null;
    this.view = undefined;
    this.saved = undefined;
    this.error = '';
  }

  async checkUnfinished(): Promise<void> {
    if (this.view) return;
    this.unfinished = (await rideStore.unfinishedSession()) ?? undefined;
  }

  async continueUnfinished(): Promise<void> {
    const session = this.unfinished;
    if (!session) return;
    const { id, workout, ftpW } = session;
    const samples = await rideStore.samples(id);
    const state = restoreSession(session.positionS ?? 0, samples.length);
    const { blockDeltas: powerDeltas, lengthDeltas = {}, hrLimits = {} } = session;
    this.unfinished = undefined;
    this.#begin({
      workout,
      ftpW,
      resume: { id, state, samples, powerDeltas, lengthDeltas, hrLimits },
    });
  }

  async saveUnfinished(): Promise<void> {
    if (!this.unfinished) return;
    await closeRide(rideStore, this.unfinished.id);
    await this.checkUnfinished();
  }

  #begin(plan: RidePlan): void {
    this.close();
    devices.setLogging(true);
    devices.setRiding(true);
    prepareSound();
    this.#ride = new Ride(plan, {
      store: rideStore,
      setTarget: (watts) => devices.setTarget(watts),
      setSlope: (percent) => devices.setSlope(percent),
      onCue: (cue) => {
        if (settings.rideOptions.sound) playCue(cue, settings.rideOptions);
      },
      options: () => ({
        cadenceGuard: settings.rideOptions.cadenceGuard,
        drinkEveryS: drinkEveryS(),
        slope: settings.rideOptions.slope,
      }),
      onSaved: (id) => void this.#loadSaved(id),
      onStored: () => (this.error = ''),
      onError: (e) => {
        eventLog.log('ride', `save failed: ${e}`);
        this.error = `Saving failed: ${e instanceof Error ? e.message : e}`;
      },
    });
    const stopTicker = startTicker(() => {
      this.#ride?.tick(readDevices(), Date.now());
      this.#update();
    });
    const releaseScreen = keepScreenOn();
    const warnBeforeLeaving = (e: BeforeUnloadEvent) => {
      if (this.view?.state.elapsedS) e.preventDefault();
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    this.#cleanup = () => {
      stopTicker();
      releaseScreen();
      devices.setRiding(false);
      window.removeEventListener('beforeunload', warnBeforeLeaving);
    };
    this.#update();
  }

  #update(): void {
    const ride = this.#ride;
    if (!ride) return;
    const { state, blocks, powerDeltas, lengthDeltas, stats, targetW, released } = ride;
    if (state.status !== this.view?.state.status) {
      eventLog.log('ride', `${state.status} ${state.pauseReason ?? ''} at ${state.positionS} s`);
    }
    if (released && state.elapsedS === 0) return this.close();
    const { workout, ftpW } = ride.plan;
    const holding = state.status === 'finished' && !released;
    this.view = {
      workout,
      ftpW,
      blocks,
      powerDeltas,
      lengthDeltas,
      stats,
      trace: [...ride.trace],
      state,
      targetW,
      powerOff: ride.powerWatch.off,
      cadenceOff: ride.cadenceWatch.off,
      hrLimits: ride.hrLimits,
      hrLimitBpm: ride.hrLimit?.bpm ?? null,
      hrHigh: ride.heart.high,
      offeredW: ride.offeredW,
      backRpm: ride.backRpm,
      holding,
      input: readDevices(),
    };
    if (released) this.#end();
  }

  #end(): void {
    this.#cleanup?.();
    this.#cleanup = null;
    if (this.#ride && !this.#ride.released) devices.setTarget(null);
  }

  async #loadSaved(id: number): Promise<void> {
    const session = await rideStore.session(id);
    const samples = await rideStore.samples(id);
    // The rider may have closed the finished ride meanwhile.
    if (session && this.view) this.saved = { session, samples };
  }
}

export const ride = new CurrentRide();
