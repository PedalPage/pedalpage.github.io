// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { parseZwo, ZwoParseError } from './zwo';

const zwo = (body: string, head = '<name>Test</name>') =>
  `<?xml version="1.0"?><workout_file>${head}<sportType>bike</sportType><workout>${body}</workout></workout_file>`;

describe('parseZwo', () => {
  it('reads metadata', () => {
    const w = parseZwo(
      `<workout_file>
        <author>Jane</author>
        <name>Sweet Spot 3x10</name>
        <description>Three blocks at 90%.</description>
        <sportType>bike</sportType>
        <tags><tag name="SST"/><tag name="Intervals"/></tags>
        <workout><SteadyState Duration="60" Power="0.5"/></workout>
      </workout_file>`,
    );
    expect(w).toMatchObject({
      name: 'Sweet Spot 3x10',
      author: 'Jane',
      description: 'Three blocks at 90%.',
      tags: ['SST', 'Intervals'],
    });
  });

  it('defaults missing metadata to empty values', () => {
    const w = parseZwo(
      '<workout_file><workout><SteadyState Duration="60" Power="0.5"/></workout></workout_file>',
    );
    expect(w).toMatchObject({ name: '', author: '', description: '', tags: [] });
  });

  it('reads steady state blocks, with optional cadence', () => {
    const w = parseZwo(
      zwo(
        '<SteadyState Duration="300" Power="0.75"/><SteadyState Duration="60" Power="1.05" Cadence="95"/>',
      ),
    );
    expect(w.segments).toEqual([
      { type: 'steady', durationS: 300, power: 0.75 },
      { type: 'steady', durationS: 60, power: 1.05, cadence: 95 },
    ]);
  });

  it('treats the legacy SolidState like SteadyState', () => {
    expect(parseZwo(zwo('<SolidState Duration="60" Power="0.6"/>')).segments).toEqual([
      { type: 'steady', durationS: 60, power: 0.6 },
    ]);
  });

  it('reads warmup and ramp from PowerLow to PowerHigh', () => {
    const w = parseZwo(
      zwo(
        '<Warmup Duration="600" PowerLow="0.25" PowerHigh="0.75"/><Ramp Duration="120" PowerLow="0.9" PowerHigh="0.6"/>',
      ),
    );
    expect(w.segments).toEqual([
      { type: 'ramp', role: 'warmup', durationS: 600, powerStart: 0.25, powerEnd: 0.75 },
      { type: 'ramp', role: 'ramp', durationS: 120, powerStart: 0.9, powerEnd: 0.6 },
    ]);
  });

  it('always ramps a cooldown down, whichever way the file orders the bounds', () => {
    const w = parseZwo(
      zwo(
        '<Cooldown Duration="300" PowerLow="0.75" PowerHigh="0.25"/><Cooldown Duration="300" PowerLow="0.25" PowerHigh="0.75"/>',
      ),
    );
    expect(w.segments).toEqual([
      { type: 'ramp', role: 'cooldown', durationS: 300, powerStart: 0.75, powerEnd: 0.25 },
      { type: 'ramp', role: 'cooldown', durationS: 300, powerStart: 0.75, powerEnd: 0.25 },
    ]);
  });

  it('reads intervals with on/off cadence', () => {
    const w = parseZwo(
      zwo(
        '<IntervalsT Repeat="5" OnDuration="60" OffDuration="30" OnPower="1.2" OffPower="0.5" Cadence="100" CadenceResting="85"/>',
      ),
    );
    expect(w.segments).toEqual([
      {
        type: 'intervals',
        repeat: 5,
        on: { durationS: 60, power: 1.2, cadence: 100 },
        off: { durationS: 30, power: 0.5, cadence: 85 },
      },
    ]);
  });

  it('reads the messages of a block and drops broken ones', () => {
    const w = parseZwo(
      zwo(
        '<SteadyState Duration="600" Power="0.6"><textevent timeoffset="60" message="Drink now"/><TextEvent TimeOffset="0" Message="85-90 rpm"/><textevent message="no time"/><textevent timeoffset="x" message="bad"/><textevent timeoffset="5"/></SteadyState>',
      ),
    );
    expect(w.segments[0].texts).toEqual([
      { offsetS: 0, message: '85-90 rpm' },
      { offsetS: 60, message: 'Drink now' },
    ]);
  });

  it('reads a heart rate limit', () => {
    const w = parseZwo(
      zwo(
        '<SteadyState Duration="600" Power="0.9" HrLimit="152" HrLimitAfter="120" HrLimitPower="0.86"/><SteadyState Duration="600" Power="0.6" HrLimit="125"/>',
      ),
    );
    expect(w.segments.map((s) => s.hrLimit)).toEqual([
      { bpm: 152, afterS: 120, power: 0.86 },
      { bpm: 125, afterS: 0 },
    ]);
  });

  it('reads free ride and max effort', () => {
    const w = parseZwo(zwo('<FreeRide Duration="600" FlatRoad="1"/><MaxEffort Duration="20"/>'));
    expect(w.segments).toEqual([
      { type: 'free', durationS: 600, maxEffort: false },
      { type: 'free', durationS: 20, maxEffort: true },
    ]);
  });

  it('matches element and attribute names case-insensitively', () => {
    const w = parseZwo(zwo('<steadystate duration="60" power="0.5"/><Freeride Duration="30"/>'));
    expect(w.segments).toEqual([
      { type: 'steady', durationS: 60, power: 0.5 },
      { type: 'free', durationS: 30, maxEffort: false },
    ]);
  });

  it('accepts fractional durations', () => {
    expect(parseZwo(zwo('<SteadyState Duration="30.5" Power="0.5"/>')).segments[0]).toMatchObject({
      durationS: 30.5,
    });
  });

  it('ignores text events inside blocks', () => {
    const w = parseZwo(
      zwo(
        '<SteadyState Duration="60" Power="0.5"><textevent timeoffset="10" message="Go!"/></SteadyState>',
      ),
    );
    expect(w.segments).toHaveLength(1);
  });

  it('rejects malformed XML', () => {
    expect(() => parseZwo('<workout_file><workout>')).toThrow(ZwoParseError);
  });

  it('rejects a file without a workout element', () => {
    expect(() => parseZwo('<workout_file><name>x</name></workout_file>')).toThrow(/no <workout>/);
  });

  it('rejects non-bike workouts', () => {
    const run =
      '<workout_file><sportType>run</sportType><workout><SteadyState Duration="60" Power="1"/></workout></workout_file>';
    expect(() => parseZwo(run)).toThrow(/bike/);
  });

  it('rejects unknown blocks instead of silently dropping them', () => {
    expect(() => parseZwo(zwo('<Sprint Duration="10"/>'))).toThrow(/Sprint/);
  });

  it('rejects missing or invalid numbers', () => {
    expect(() => parseZwo(zwo('<SteadyState Power="0.5"/>'))).toThrow(/Duration/);
    expect(() => parseZwo(zwo('<SteadyState Duration="abc" Power="0.5"/>'))).toThrow(/Duration/);
    expect(() => parseZwo(zwo('<SteadyState Duration="-5" Power="0.5"/>'))).toThrow(/Duration/);
    expect(() =>
      parseZwo(
        zwo('<IntervalsT Repeat="0" OnDuration="60" OffDuration="30" OnPower="1" OffPower="0.5"/>'),
      ),
    ).toThrow(/Repeat/);
  });

  it('rejects an empty workout', () => {
    expect(() => parseZwo(zwo(''))).toThrow(/empty/);
  });
});
