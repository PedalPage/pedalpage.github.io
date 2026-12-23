// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { readWorkout } from './files';

const zwo = (name: string) =>
  `<workout_file>${name}<workout><SteadyState Duration="60" Power="0.6"/></workout></workout_file>`;

describe('readWorkout', () => {
  it('parses a picked file', async () => {
    const workout = await readWorkout(new File([zwo('<name>Z2</name>')], 'file.zwo'));
    expect(workout.name).toBe('Z2');
    expect(workout.segments).toHaveLength(1);
  });

  it('names a nameless workout after its file', async () => {
    expect((await readWorkout(new File([zwo('')], 'Hetvege-Z2.ZWO'))).name).toBe('Hetvege-Z2');
  });
});
