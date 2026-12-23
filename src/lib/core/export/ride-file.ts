// A stored ride as a file for Strava and other training apps.
import {
  activityFileName,
  toActivity,
  type RecordedSample,
  type RecordedSession,
} from '../recording';
import { buildFit } from './fit';
import { buildTcx } from './tcx';

export type RideFormat = 'fit' | 'tcx';

export interface RideFile {
  name: string;
  data: Uint8Array | string;
  type: string;
}

export function buildRideFile(
  session: RecordedSession,
  samples: RecordedSample[],
  format: RideFormat,
  options: { utcOffsetMinutes: number; simulated: boolean },
): RideFile {
  const activity = toActivity(session, samples, options.utcOffsetMinutes);
  const name = activityFileName(session, format, options.utcOffsetMinutes);
  return {
    // Marked so that a test ride is not uploaded as a real one by mistake.
    name: options.simulated ? name.replace(/\.\w+$/, '-simulated$&') : name,
    ...(format === 'fit'
      ? { data: buildFit(activity), type: 'application/vnd.ant.fit' }
      : { data: buildTcx(activity), type: 'application/vnd.garmin.tcx+xml' }),
  };
}
