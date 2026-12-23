// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { buildTcx } from './tcx';
import { activity } from './test-activity';

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml');
const text = (el: Element | Document, tag: string) => el.getElementsByTagName(tag)[0]?.textContent;

describe('buildTcx', () => {
  const doc = parse(buildTcx(activity));

  it('is well-formed TCX with one biking activity', () => {
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(doc.documentElement.tagName).toBe('TrainingCenterDatabase');
    expect(doc.documentElement.getAttribute('xmlns')).toBe(
      'http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2',
    );
    const act = doc.getElementsByTagName('Activity');
    expect(act).toHaveLength(1);
    expect(act[0].getAttribute('Sport')).toBe('Biking');
    expect(text(doc, 'Id')).toBe('2026-12-21T18:00:00.000Z');
  });

  it('writes one lap with the ride totals', () => {
    const lap = doc.getElementsByTagName('Lap')[0];
    expect(lap.getAttribute('StartTime')).toBe('2026-12-21T18:00:00.000Z');
    expect(text(lap, 'TotalTimeSeconds')).toBe('5');
    expect(text(lap, 'DistanceMeters')).toBe('40');
    expect(text(lap, 'Calories')).toBe('1');
    expect(text(lap, 'Intensity')).toBe('Active');
    expect(text(lap, 'TriggerMethod')).toBe('Manual');
  });

  it('writes a trackpoint per sample with HR, cadence, speed and watts', () => {
    const points = doc.getElementsByTagName('Trackpoint');
    expect(points).toHaveLength(5);
    const first = points[0];
    expect(text(first, 'Time')).toBe('2026-12-21T18:00:00.000Z');
    expect(text(first, 'DistanceMeters')).toBe('10');
    expect(text(first.getElementsByTagName('HeartRateBpm')[0], 'Value')).toBe('120');
    expect(text(first, 'Cadence')).toBe('80');
    expect(text(first, 'Speed')).toBe('10');
    expect(text(first, 'Watts')).toBe('100');
  });

  it('leaves out values that were not measured', () => {
    const [, , third, , fifth] = Array.from(doc.getElementsByTagName('Trackpoint'));
    expect(third.getElementsByTagName('HeartRateBpm')).toHaveLength(0);
    expect(fifth.getElementsByTagName('Watts')).toHaveLength(0);
    expect(fifth.getElementsByTagName('Cadence')).toHaveLength(0);
  });

  it('keeps the distance cumulative across a pause', () => {
    const points = Array.from(doc.getElementsByTagName('Trackpoint'));
    expect(points.map((p) => text(p, 'DistanceMeters'))).toEqual(['10', '20', '30', '30', '40']);
  });
});
