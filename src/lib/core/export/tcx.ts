// Garmin Training Center XML (TCX v2) with the ActivityExtension v2 for speed and watts.
// Element order follows the TCX schema; optional elements are left out when not measured.
import { cumulativeDistanceM, summarize, type Activity, type ActivitySample } from './activity';

const TCX_NS = 'http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2';
const EXT_NS = 'http://www.garmin.com/xmlschemas/ActivityExtension/v2';

const num = (n: number) => String(Math.round(n * 100) / 100);
const int = (n: number) => String(Math.round(n));
const el = (tag: string, value: string) => `<${tag}>${value}</${tag}>`;
const opt = (tag: string, value: number | null, format = int) =>
  value === null ? '' : el(tag, format(value));

function trackpoint(s: ActivitySample, distanceM: number): string {
  const hr = s.hrBpm === null ? '' : el('HeartRateBpm', el('Value', int(s.hrBpm)));
  const ext =
    s.speedKmh === null && s.powerW === null
      ? ''
      : el(
          'Extensions',
          `<TPX xmlns="${EXT_NS}">` +
            opt('Speed', s.speedKmh === null ? null : s.speedKmh / 3.6, num) +
            opt('Watts', s.powerW) +
            '</TPX>',
        );
  return el(
    'Trackpoint',
    el('Time', s.time.toISOString()) +
      el('DistanceMeters', num(distanceM)) +
      hr +
      opt('Cadence', s.cadenceRpm) +
      ext,
  );
}

export function buildTcx(activity: Activity): string {
  const sum = summarize(activity);
  const distances = cumulativeDistanceM(activity.samples);
  const start = sum.startTime.toISOString();
  const points = activity.samples.map((s, i) => trackpoint(s, distances[i])).join('');
  const lap =
    `<Lap StartTime="${start}">` +
    el('TotalTimeSeconds', int(sum.timerS)) +
    el('DistanceMeters', num(sum.distanceM)) +
    el('Calories', int(sum.kcal)) +
    opt('AverageHeartRateBpm', sum.avgHrBpm, (v) => el('Value', int(v))) +
    opt('MaximumHeartRateBpm', sum.maxHrBpm, (v) => el('Value', int(v))) +
    el('Intensity', 'Active') +
    opt('Cadence', sum.avgCadenceRpm) +
    el('TriggerMethod', 'Manual') +
    el('Track', points) +
    '</Lap>';
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    `<TrainingCenterDatabase xmlns="${TCX_NS}">` +
    el('Activities', `<Activity Sport="Biking">${el('Id', start)}${lap}</Activity>`) +
    '</TrainingCenterDatabase>'
  );
}
