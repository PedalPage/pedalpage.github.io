import { describe, expect, it } from 'vitest';
import { summaryText } from './summary-text';
import { secondsOf, sessionOf, workoutOf } from './test-ride';

const session = sessionOf(
  workoutOf(
    { type: 'steady', durationS: 60, power: 0.5 },
    { type: 'steady', durationS: 480, power: 0.75 },
    { type: 'steady', durationS: 60, power: 0.5 },
  ),
);
const samples = [
  ...secondsOf(0, 0, 60, { powerW: 100, targetW: 100 }),
  ...secondsOf(1, 0, 480, { targetW: 150 }, 90),
];

describe('summaryText', () => {
  it('has the totals, the ridden blocks, the pauses and the answers', () => {
    const notes = { temperatureC: 19, drinkMl: 750, effort: 7, text: 'Good legs' };
    expect(summaryText(session, samples, notes, '23 Dec')).toBe(
      [
        'Test, 23 Dec',
        '9:00, 144 W, NP 147 W, 130 bpm, 90 rpm, TSS 8, FTP 200 W',
        'Blocks:',
        '- Steady, 1:00, target 100 W: 100 W, 130 bpm, 90 rpm',
        '- Steady, 8:00, target 150 W: 150 W, 130 bpm, 90 rpm, last 4 min 130 bpm',
        'Pauses:',
        '- 0:30 at 1:00, Steady',
        'Room: 19 °C',
        'Drink: 750 ml',
        'Effort: 7/10',
        'Notes: Good legs',
      ].join('\n'),
    );
  });

  it('works without answers and heart rate', () => {
    const text = summaryText(session, secondsOf(0, 0, 60, { hrBpm: null }), {}, '23 Dec');
    expect(text).toContain('No pauses');
    expect(text).not.toMatch(/bpm|null|undefined|Room/);
  });
});
