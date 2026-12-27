// Runs one ride: feeds the state machine, records samples and sets the ERG target.
import type { RecordedSample } from '../core/recording';
import { adjustBlocks, nudge, nudgeLength, type BlockDeltas } from '../core/session/adjustments';
import { blockTargetW } from '../core/ridden';
import { addSample, blockStatsOf, type BlockStats } from '../core/session/block-stats';
import {
  GUARDED_SHARE,
  guardLimits,
  guardOff,
  stepGuard,
  type CadenceGuard,
} from '../core/session/cadence-guard';
import { cuesOf, type Cue } from '../core/session/cues';
import {
  calmHeart,
  plannedLimits,
  watchHr,
  type HrLimit,
  type HrLimits,
} from '../core/session/hr-limit';
import { onTarget, watchTarget } from '../core/session/off-target';
import {
  createSession,
  currentBlock,
  ergTargetW,
  isPedaling,
  step,
  type SessionEvent,
  type SessionState,
} from '../core/session/session';
import type { PowerTrace } from '../core/workout/profile';
import { flatten, type FlatBlock, type Workout } from '../core/workout/workout';
import type { PedalStore } from './store';

/** What the devices report in one second; null means no fresh value. */
export interface RideInput {
  trainerConnected: boolean;
  powerW: number | null;
  speedKmh: number | null;
  hrBpm: number | null;
  cadenceRpm: number | null;
}

export interface RidePlan {
  workout: Workout;
  ftpW: number;
  weightKg?: number;
  /** Set to continue a ride that is already in storage. */
  resume?: {
    id: number;
    state: SessionState;
    samples: RecordedSample[];
    powerDeltas: BlockDeltas;
    lengthDeltas: BlockDeltas;
    hrLimits: HrLimits;
  };
}

export interface RideDeps {
  store: PedalStore;
  setTarget: (watts: number | null) => void;
  /** Simulated road for the free blocks. */
  setSlope: (percent: number) => void;
  /** The finished ride is completely in storage. */
  onSaved: (id: number) => void;
  onError: (e: unknown) => void;
  /** Everything ridden so far is in storage. */
  onStored: () => void;
  onCue: (cue: Cue) => void;
  /** Asked every second, so the settings can change during the ride. */
  options: () => { cadenceGuard: boolean; drinkEveryS: number | null; slope: number };
}

const SAVE_EVERY_S = 10;

export class Ride {
  state: SessionState;
  /** The timeline with the fine-tuning applied. */
  blocks: FlatBlock[];
  powerDeltas: BlockDeltas;
  lengthDeltas: BlockDeltas;
  hrLimits: HrLimits;
  stats: BlockStats;
  heart = calmHeart;
  #guard: CadenceGuard = guardOff;
  readonly trace: PowerTrace = [];
  powerWatch = onTarget(0);
  cadenceWatch = onTarget(0);
  readonly #original: FlatBlock[];
  /** True once the ride is over and the trainer is released: no more ticks needed. */
  released = false;
  #targetW: number | null = null;
  /** Set only while a free block has the trainer. */
  #slope: number | null = null;
  #id: number | undefined;
  #startedAt = 0;
  #lastT: number | null = null;
  readonly #unsaved: Omit<RecordedSample, 'sessionId'>[] = [];
  #saving = Promise.resolve();

  constructor(
    readonly plan: RidePlan,
    private readonly deps: RideDeps,
  ) {
    const { resume } = plan;
    this.#original = flatten(plan.workout);
    this.powerDeltas = resume?.powerDeltas ?? {};
    this.lengthDeltas = resume?.lengthDeltas ?? {};
    this.hrLimits = resume?.hrLimits ?? plannedLimits(this.#original, plan.ftpW);
    this.blocks = this.#adjusted();
    this.state = resume?.state ?? createSession();
    this.stats = blockStatsOf(resume?.samples ?? []);
    resume?.samples.forEach((s) => this.#draw(s));
    this.#id = resume?.id;
    this.#setLoad();
  }

  get targetW(): number | null {
    return this.#targetW;
  }

  tick(input: RideInput, now: number): void {
    const pedaling = isPedaling(input);
    const { trainerConnected } = input;
    if (this.state.status === 'finished') {
      // Releasing simulates a flat road, which can be harder than the cool-down: hold the
      // last target until the rider stops.
      if (!pedaling || !trainerConnected) this.#release();
      return;
    }
    const before = this.state;
    this.state = step(before, { type: 'tick', pedaling, trainerConnected }, this.blocks);
    const ridden = this.state.elapsedS > before.elapsedS;
    if (ridden) this.#record(before.positionS, input, now);
    this.#guardCadence(ridden, input.cadenceRpm);
    this.#follow(before, ridden && this.state.elapsedS % SAVE_EVERY_S === 0);
    this.#watch(ridden, input);
    const { drinkEveryS } = this.deps.options();
    cuesOf(before, this.state, this.blocks, drinkEveryS).forEach(this.deps.onCue);
  }

  press(type: Exclude<SessionEvent['type'], 'tick'>): void {
    const before = this.state;
    this.state = step(before, { type }, this.blocks);
    this.#follow(before, false);
  }

  /** Fine-tunes the current or a future block by some watts or seconds. */
  adjust(what: 'power' | 'length', index: number, step: number): void {
    if (this.state.status === 'finished') return;
    const block = this.#original[index];
    const current = currentBlock(this.blocks, this.state.positionS) ?? this.blocks[0];
    if (what === 'power') {
      this.powerDeltas = nudge(this.powerDeltas, block, current.index, step, this.plan.ftpW);
    } else {
      const position = { index: current.index, offsetS: this.state.positionS - current.startS };
      this.lengthDeltas = nudgeLength(this.lengthDeltas, block, position, step);
    }
    this.blocks = this.#adjusted();
    this.#follow(this.state, true);
  }

  /** Cadence that ends the halved load; null while the load is normal. */
  get backRpm(): number | null {
    const block = currentBlock(this.blocks, this.state.positionS);
    return this.#guard.active ? guardLimits(block?.cadence).backRpm : null;
  }

  /** The heart rate limit that counts now. */
  get hrLimit(): HrLimit | null {
    const block = currentBlock(this.blocks, this.state.positionS);
    const limit = block && this.hrLimits[block.index];
    return limit && this.state.positionS - block.startS >= limit.afterS ? limit : null;
  }

  /** The easier target to offer, if the heart rate is too high and the target still above. */
  get offeredW(): number | null {
    const limit = this.heart.high ? this.hrLimit : null;
    const targetW = this.#blockTargetW();
    return limit && targetW !== null && targetW > limit.reduceToW ? limit.reduceToW : null;
  }

  /** Takes the offer for the rest of the block. */
  easeOff(): void {
    const block = currentBlock(this.blocks, this.state.positionS);
    const [offered, targetW] = [this.offeredW, this.#blockTargetW()];
    if (block && offered !== null && targetW !== null) {
      this.adjust('power', block.index, offered - targetW);
    }
  }

  /** Sets or removes the limit of the current or a future block. */
  limitHeartRate(index: number, limit: HrLimit | null): void {
    const { [index]: _, ...others } = this.hrLimits;
    this.hrLimits = limit ? { ...others, [index]: limit } : others;
    void this.save();
  }

  #blockTargetW(): number | null {
    const block = currentBlock(this.blocks, this.state.positionS);
    return block && blockTargetW(block, this.state.positionS - block.startS, this.plan.ftpW);
  }

  #ergTargetW(): number | null {
    const targetW = this.#blockTargetW();
    return this.#guard.active && targetW !== null
      ? Math.round(targetW * GUARDED_SHARE)
      : ergTargetW(this.state, this.blocks, this.plan.ftpW);
  }

  #guardCadence(ridden: boolean, cadenceRpm: number | null): void {
    const was = this.#guard.active;
    const { elapsedS, resumedAtS } = this.state;
    const wanted = ridden && this.#blockTargetW() !== null && this.deps.options().cadenceGuard;
    this.#guard = wanted
      ? stepGuard(this.#guard, {
          cadenceRpm,
          targetRpm: currentBlock(this.blocks, this.state.positionS)?.cadence,
          riddenS: elapsedS - (resumedAtS ?? 0),
        })
      : guardOff;
    // The load comes back with the same ramp as after a pause.
    if (was && !this.#guard.active) this.state = { ...this.state, resumedAtS: elapsedS };
  }

  #watch(ridden: boolean, { powerW, cadenceRpm, hrBpm }: RideInput): void {
    const wasHigh = this.heart.high;
    this.heart = ridden ? watchHr(this.heart, hrBpm, this.hrLimit?.bpm ?? null) : calmHeart;
    if (this.heart.high && !wasHigh) this.deps.onCue('heart-rate');
    const block = currentBlock(this.blocks, this.state.positionS);
    const blockIndex = block?.index ?? 0;
    if (!ridden || !block || this.#guard.active) {
      this.powerWatch = onTarget(blockIndex);
      this.cadenceWatch = onTarget(blockIndex);
      return;
    }
    const power = { value: powerW, target: this.#targetW, blockIndex };
    const cadence = { value: cadenceRpm, target: block.cadence ?? null, blockIndex };
    this.powerWatch = watchTarget(this.powerWatch, power);
    this.cadenceWatch = watchTarget(this.cadenceWatch, cadence);
  }

  #adjusted(): FlatBlock[] {
    return adjustBlocks(this.#original, this.powerDeltas, this.plan.ftpW, this.lengthDeltas);
  }

  #draw(s: Pick<RecordedSample, 'blockIndex' | 'blockOffsetS' | 'powerW'>): void {
    if (s.blockOffsetS === undefined) return;
    (this.trace[s.blockIndex] ??= [])[s.blockOffsetS] = s.powerW;
  }

  /** Writes what is not stored yet. Runs by itself; public for a retry after an error. */
  save(): Promise<void> {
    this.#saving = this.#saving
      .then(() => this.#write())
      .then(this.deps.onStored)
      .catch(this.deps.onError);
    return this.#saving;
  }

  #follow(before: SessionState, saveDue: boolean): void {
    if (this.state.status !== 'finished') {
      this.#setLoad();
    } else if (before.status === 'armed') {
      this.#release(); // stopped before the first pedal stroke
    }
    if (saveDue || this.state.status !== before.status) void this.save();
  }

  #record(positionS: number, input: RideInput, now: number): void {
    // Exports read a gap over 1 s as a pause, so timer jitter must not show in the times.
    const expected = this.#lastT === null ? now : this.#lastT + 1000;
    const t = now - expected > 900 ? now : expected;
    if (this.#lastT === null) this.#startedAt = t;
    this.#lastT = t;
    const block = currentBlock(this.blocks, positionS) ?? this.blocks[0];
    const blockOffsetS = positionS - block.startS;
    const sample = {
      t,
      blockIndex: block.index,
      blockOffsetS,
      targetW: blockTargetW(block, blockOffsetS, this.plan.ftpW),
      powerW: input.powerW,
      hrBpm: input.hrBpm,
      cadenceRpm: input.cadenceRpm,
      speedKmh: input.speedKmh,
    };
    this.#unsaved.push(sample);
    this.stats = addSample(this.stats, sample);
    this.#draw(sample);
  }

  async #write(): Promise<void> {
    const { store } = this.deps;
    const { positionS, status } = this.state;
    const batch = [...this.#unsaved];
    const { powerDeltas: blockDeltas, lengthDeltas, hrLimits } = this;
    const changes = { blockDeltas, lengthDeltas, hrLimits };
    if (this.#id === undefined) {
      if (batch.length === 0) return;
      const { workout, ftpW, weightKg } = this.plan;
      const startedAt = this.#startedAt;
      this.#id = await store.startSession({ startedAt, workout, ftpW, weightKg, ...changes });
    }
    const id = this.#id;
    await store.appendSamples(batch.map((s) => ({ ...s, sessionId: id })));
    this.#unsaved.splice(0, batch.length);
    await store.updatePosition(id, positionS);
    await store.updateChanges(id, changes);
    if (status !== 'finished') return;
    await closeRide(store, id);
    this.deps.onSaved(id);
  }

  #setLoad(): void {
    const targetW = this.#ergTargetW();
    if (targetW !== null) return this.#setTarget(targetW);
    const { slope } = this.deps.options();
    if (slope === this.#slope) return;
    this.#targetW = null;
    this.#slope = slope;
    this.deps.setSlope(slope);
  }

  #setTarget(watts: number | null): void {
    if (watts === this.#targetW && this.#slope === null) return;
    this.#targetW = watts;
    this.#slope = null;
    this.deps.setTarget(watts);
  }

  #release(): void {
    this.released = true;
    this.#setTarget(null);
  }
}

/** Marks a stored ride finished at its last ridden second. */
export async function closeRide(store: PedalStore, id: number): Promise<void> {
  const last = (await store.samples(id)).at(-1);
  if (last) await store.finishSession(id, last.t + 1000);
  else await store.deleteSession(id);
}
