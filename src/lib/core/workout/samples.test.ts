// @vitest-environment happy-dom
// The workouts in samples/workouts, checked against what their descriptions promise.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flatten, totalDurationS } from './workout';
import { parseZwo } from './zwo';

// Vitest runs from the project root; import.meta.url is not a file URL under happy-dom.
const sample = (file: string) => parseZwo(readFileSync(resolve('samples/workouts', file), 'utf8'));

describe('sample workouts', () => {
  it.each([
    ['endurance-90-min.zwo', 90, 3],
    ['sweet-spot-3x12-min.zwo', 68, 8],
    ['ftp-test-20-min.zwo', 75, 11],
    ['test/1-intervals-5-min.zwo', 5, 8],
    ['test/2-heart-rate-limit-6-min.zwo', 6, 5],
    ['test/3-mixed-blocks-5-min.zwo', 5, 10],
    ['test/4-long-block-9-min.zwo', 9, 3],
    ['test/5-ranges-and-messages-5-min.zwo', 5, 7],
  ])('%s lasts %i min in %i blocks', (file, minutes, blocks) => {
    const flat = flatten(sample(file));
    expect(totalDurationS(flat)).toBe(minutes * 60);
    expect(flat).toHaveLength(blocks);
  });

  it('reads 3x12 sweet spot as warmup, three on/off pairs at 90%/55%, cooldown', () => {
    const w = sample('sweet-spot-3x12-min.zwo');
    expect(w.name).toBe('Sweet spot 3x12 min');
    expect(w.tags).toEqual(['sweet spot']);
    expect(flatten(w).map((b) => [b.kind, b.durationS, b.powerStart, b.powerEnd])).toEqual([
      ['warmup', 720, 0.45, 0.7],
      ['on', 720, 0.9, 0.9],
      ['off', 240, 0.55, 0.55],
      ['on', 720, 0.9, 0.9],
      ['off', 240, 0.55, 0.55],
      ['on', 720, 0.9, 0.9],
      ['off', 240, 0.55, 0.55],
      ['cooldown', 480, 0.55, 0.4],
    ]);
  });
});
