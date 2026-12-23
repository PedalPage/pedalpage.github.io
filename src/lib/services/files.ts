// Local files only: workouts are read from a picked file, and ride exports are saved as
// downloads. Nothing is ever uploaded.
import { parseZwo } from '../core/workout/zwo';
import type { Workout } from '../core/workout/workout';

/** Parses a .zwo file; a workout without a name gets the file's name. */
export async function readWorkout(file: File): Promise<Workout> {
  const workout = parseZwo(await file.text());
  return { ...workout, name: workout.name || file.name.replace(/\.zwo$/i, '') };
}

/** Saves bytes or text as a download in the browser. */
export function download(name: string, data: Uint8Array | string, type: string): void {
  const url = URL.createObjectURL(new Blob([data as BlobPart], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
