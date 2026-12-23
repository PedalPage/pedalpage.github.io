import { describe, expect, it } from 'vitest';
import { compareRides, hrTrend, sameWorkout } from './compare';
import { secondsOf, sessionOf, workoutOf } from './test-ride';

const workout = workoutOf(
  { type: 'steady', durationS: 100, power: 0.6 },
  { type: 'steady', durationS: 100, power: 0.9 },
);

describe('sameWorkout', () => {
  it('goes by the blocks, not by the name', () => {
    expect(sameWorkout(workout, { ...workout, name: 'Other' })).toBe(true);
    const harder = workoutOf(workout.segments[0], { type: 'steady', durationS: 100, power: 0.95 });
    expect(sameWorkout(workout, harder)).toBe(false);
    expect(sameWorkout(workout, workoutOf(workout.segments[0]))).toBe(false);
  });

  it('sees through intervals written out', () => {
    const effort = { durationS: 60, power: 1 };
    const rest = { durationS: 30, power: 0.5 };
    expect(
      sameWorkout(
        workoutOf({ type: 'intervals', repeat: 1, on: effort, off: rest }),
        workoutOf({ type: 'steady', ...effort }, { type: 'steady', ...rest }),
      ),
    ).toBe(true);
  });
});

describe('compareRides', () => {
  const ride = (data = {}, to = 100) => ({
    session: sessionOf(workout),
    samples: secondsOf(0, 0, to, data),
  });
  const doubts = (now: ReturnType<typeof ride>) => compareRides(now, ride())[0].doubts;

  it('puts the averages of the blocks ridden both times side by side', () => {
    const rows = compareRides(ride({ hrBpm: 125 }), ride());
    expect(rows).toHaveLength(1);
    expect([rows[0].now.hrBpm, rows[0].before.hrBpm, rows[0].doubts]).toEqual([125, 130, []]);
  });

  it('tells what makes a block unfair to compare', () => {
    expect(doubts(ride({ cadenceRpm: 92 }))).toEqual([]);
    expect(doubts(ride({ cadenceRpm: 93 }))).toEqual(['different cadence']);
    expect(doubts(ride({ powerW: 140 }))).toEqual(['different power']);
    expect(doubts(ride({}, 50))).toEqual(['different length']);
    const paused = ride();
    paused.samples = [...secondsOf(0, 0, 50), ...secondsOf(0, 50, 100, {}, 80)];
    expect(doubts(paused)).toEqual(['pause']);
  });
});

describe('hrTrend', () => {
  it('takes less than 3 bpm as noise', () => {
    expect([hrTrend(130, 132.9), hrTrend(130, 133), hrTrend(133, 130), hrTrend(null, 130)]).toEqual(
      ['same', 'lower', 'higher', 'same'],
    );
  });
});
