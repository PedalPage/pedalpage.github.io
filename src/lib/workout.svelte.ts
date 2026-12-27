// The workout opened for the next ride.
import { errorText } from './core/error-text';
import type { Workout } from './core/workout/workout';
import { readWorkout } from './services/files';

class OpenedWorkout {
  // Raw: the workout goes to IndexedDB with the ride, which cannot store proxies.
  current = $state.raw<Workout>();
  error = $state('');

  /** Hands the workout over to a ride, so that it is not started again afterwards. */
  take(): Workout | undefined {
    const workout = this.current;
    this.current = undefined;
    return workout;
  }

  async open(file: File): Promise<void> {
    this.current = undefined;
    this.error = '';
    try {
      this.current = await readWorkout(file);
    } catch (e) {
      this.error = `${file.name}: ${errorText(e)}`;
    }
  }
}

export const openedWorkout = new OpenedWorkout();
