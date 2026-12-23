import { describe, expect, it } from 'vitest';
import { pickCadence } from './cadence-source';

const reading = (rpm: number | null, ageMs: number) => ({ rpm, ageMs });

describe('pickCadence', () => {
  it('prefers a fresh cadence sensor over the trainer', () => {
    expect(pickCadence({ sensor: reading(85, 500), trainer: reading(80, 200) })).toEqual({
      rpm: 85,
      source: 'sensor',
    });
  });

  it('falls back to the trainer when the sensor is stale', () => {
    expect(pickCadence({ sensor: reading(85, 5000), trainer: reading(80, 200) })).toEqual({
      rpm: 80,
      source: 'trainer',
    });
  });

  it('falls back to the trainer when no sensor is connected', () => {
    expect(pickCadence({ sensor: null, trainer: reading(80, 200) })?.source).toBe('trainer');
  });

  it('treats a sensor that has no cadence yet as missing', () => {
    expect(pickCadence({ sensor: reading(null, 100), trainer: reading(80, 200) })?.source).toBe(
      'trainer',
    );
  });

  it('reports 0 rpm as a real reading', () => {
    expect(pickCadence({ sensor: reading(0, 100), trainer: null })).toEqual({
      rpm: 0,
      source: 'sensor',
    });
  });

  it('is null when no source has a fresh cadence (e.g. trainer without cadence)', () => {
    expect(pickCadence({ sensor: null, trainer: reading(null, 100) })).toBeNull();
    expect(pickCadence({ sensor: reading(90, 6000), trainer: reading(80, 7000) })).toBeNull();
    expect(pickCadence({ sensor: null, trainer: null })).toBeNull();
  });
});
