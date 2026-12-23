// Zwift workout files (.zwo): XML with metadata and a <workout> list of blocks.
// Uses the browser's DOMParser; tests run it under happy-dom.
import { zoneMiddle, type PowerZone } from '../metrics';
import { segmentDurationS } from './workout';
import type { Effort, Segment, Workout, WorkoutHrLimit, WorkoutText } from './workout';

export class ZwoParseError extends Error {
  override name = 'ZwoParseError';
}

const lower = (s: string) => s.toLowerCase();

function childByName(parent: Element, name: string): Element | undefined {
  return Array.from(parent.children).find((c) => lower(c.tagName) === name);
}

const textOf = (parent: Element, name: string) =>
  childByName(parent, name)?.textContent?.trim() ?? '';

// Attribute names vary in case between authoring tools.
function attr(el: Element, name: string): string | null {
  const found = Array.from(el.attributes).find((a) => lower(a.name) === lower(name));
  return found ? found.value : null;
}

function number(el: Element, name: string, opts: { min?: number; optional?: boolean } = {}) {
  const raw = attr(el, name);
  if (raw === null) {
    if (opts.optional) return undefined;
    throw new ZwoParseError(`<${el.tagName}> is missing ${name}`);
  }
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(value) || value < (opts.min ?? 0)) {
    throw new ZwoParseError(`<${el.tagName}> has an invalid ${name}: "${raw}"`);
  }
  return value;
}

const required = (el: Element, name: string, min?: number) => number(el, name, { min }) as number;
const optional = (el: Element, name: string) => number(el, name, { optional: true });

/** Hides the noise of adding fractions, like 1.1250000000000002. */
const round = (power: number) => Math.round(power * 1e4) / 1e4;
const middle = (low: number, high: number) => round((low + high) / 2);

/** Attributes that give the power of an effort: exact, as a range, or as a zone. */
interface PowerNames {
  exact: string;
  low: string;
  high: string;
  zone: string;
}
const POWER: PowerNames = { exact: 'Power', low: 'PowerLow', high: 'PowerHigh', zone: 'Zone' };
const ON: PowerNames = {
  exact: 'OnPower',
  low: 'PowerOnLow',
  high: 'PowerOnHigh',
  zone: 'PowerOnZone',
};
const OFF: PowerNames = {
  exact: 'OffPower',
  low: 'PowerOffLow',
  high: 'PowerOffHigh',
  zone: 'PowerOffZone',
};

/** The app rides to one target, so a range or a zone becomes its middle. */
function power(el: Element, names: PowerNames): number {
  const [low, high] = [optional(el, names.low), optional(el, names.high)];
  const zone = optional(el, names.zone);
  if (attr(el, names.exact) === null) {
    if (low !== undefined && high !== undefined) return middle(low, high);
    if (zone !== undefined) {
      if (![1, 2, 3, 4, 5, 6, 7].includes(zone)) {
        throw new ZwoParseError(`<${el.tagName}> has an invalid ${names.zone}: "${zone}"`);
      }
      return round(zoneMiddle(zone as PowerZone));
    }
  }
  return required(el, names.exact);
}

/** Only one end of a range is a target too. */
function cadenceOf(el: Element): number | undefined {
  const exact = optional(el, 'Cadence');
  const low = optional(el, 'CadenceLow');
  const high = optional(el, 'CadenceHigh');
  if (exact !== undefined || (low === undefined && high === undefined)) return exact;
  return Math.round(((low ?? high ?? 0) + (high ?? low ?? 0)) / 2);
}

function effort(el: Element, duration: string, names: PowerNames, cadence?: number): Effort {
  const e: Effort = { durationS: required(el, duration), power: power(el, names) };
  return cadence === undefined ? e : { ...e, cadence };
}

const steady = (el: Element): Segment => ({
  type: 'steady',
  ...effort(el, 'Duration', POWER, cadenceOf(el)),
});

function ramp(el: Element, role: 'warmup' | 'ramp' | 'cooldown'): Segment {
  const flat = attr(el, 'PowerLow') === null && attr(el, 'PowerHigh') === null;
  const low = flat ? power(el, POWER) : required(el, 'PowerLow');
  const high = flat ? low : required(el, 'PowerHigh');
  // Tools disagree on the bound order for cooldowns; a cooldown always goes down.
  const [powerStart, powerEnd] =
    role === 'cooldown' ? [Math.max(low, high), Math.min(low, high)] : [low, high];
  const s: Segment = {
    type: 'ramp',
    role,
    durationS: required(el, 'Duration'),
    powerStart,
    powerEnd,
  };
  const cadence = cadenceOf(el);
  return cadence === undefined ? s : { ...s, cadence };
}

const SEGMENTS: Record<string, (el: Element) => Segment> = {
  steadystate: steady,
  solidstate: steady,
  warmup: (el) => ramp(el, 'warmup'),
  ramp: (el) => ramp(el, 'ramp'),
  cooldown: (el) => ramp(el, 'cooldown'),
  intervalst: (el) => ({
    type: 'intervals',
    repeat: required(el, 'Repeat', 1),
    on: effort(el, 'OnDuration', ON, cadenceOf(el)),
    off: effort(el, 'OffDuration', OFF, optional(el, 'CadenceResting')),
  }),
  freeride: (el) => ({ type: 'free', durationS: required(el, 'Duration'), maxEffort: false }),
  maxeffort: (el) => ({ type: 'free', durationS: required(el, 'Duration'), maxEffort: true }),
};

const isText = (el: Element) => lower(el.tagName) === 'textevent';

/** Messages are extras: a broken one is dropped, the workout still opens. */
function texts(el: Element): WorkoutText[] {
  return Array.from(el.children)
    .filter(isText)
    .map((c) => {
      const durationS = Number(attr(c, 'duration') || NaN);
      return {
        offsetS: Number(attr(c, 'timeoffset') || NaN),
        message: attr(c, 'message')?.trim() ?? '',
        ...(durationS > 0 && Number.isFinite(durationS) && { durationS }),
      };
    })
    .filter((t) => t.offsetS >= 0 && Number.isFinite(t.offsetS) && t.message !== '')
    .sort(byOffset);
}

const byOffset = (a: WorkoutText, b: WorkoutText) => a.offsetS - b.offsetS;

/** Messages between the blocks count from the start of the workout. */
function withLooseTexts(segments: Segment[], loose: WorkoutText[]): Segment[] {
  let startS = 0;
  return segments.map((s) => {
    const from = startS;
    startS += segmentDurationS(s);
    const own = loose
      .filter((t) => t.offsetS >= from && t.offsetS < startS)
      .map((t) => ({ ...t, offsetS: t.offsetS - from }));
    return own.length === 0 ? s : { ...s, texts: [...(s.texts ?? []), ...own].sort(byOffset) };
  });
}

/** PedalPage's own attributes; other apps should skip them, see docs/plan.md. */
function hrLimit(el: Element): WorkoutHrLimit | undefined {
  const bpm = optional(el, 'HrLimit');
  if (bpm === undefined) return undefined;
  const power = optional(el, 'HrLimitPower');
  const limit = { bpm, afterS: optional(el, 'HrLimitAfter') ?? 0 };
  return power === undefined ? limit : { ...limit, power };
}

function segment(el: Element): Segment {
  const parse = SEGMENTS[lower(el.tagName)];
  if (!parse) throw new ZwoParseError(`unsupported block <${el.tagName}>`);
  const messages = texts(el);
  const limit = hrLimit(el);
  return {
    ...parse(el),
    ...(messages.length > 0 && { texts: messages }),
    ...(limit && { hrLimit: limit }),
  };
}

/** Parses a .zwo document. Throws ZwoParseError rather than returning a partial workout. */
export function parseZwo(xml: string): Workout {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new ZwoParseError('not valid XML');
  }
  const root = doc.documentElement;
  const sport = lower(textOf(root, 'sporttype'));
  if (sport !== '' && sport !== 'bike') {
    throw new ZwoParseError(`not a bike workout (sportType "${sport}")`);
  }
  const body = childByName(root, 'workout');
  if (!body) throw new ZwoParseError('no <workout> element');
  const blocks = Array.from(body.children).filter((el) => !isText(el));
  const segments = withLooseTexts(blocks.map(segment), texts(body));
  if (segments.length === 0) throw new ZwoParseError('the workout is empty');
  const tags = Array.from(childByName(root, 'tags')?.children ?? [])
    .map((t) => attr(t, 'name') ?? '')
    .filter((t) => t !== '');
  return {
    name: textOf(root, 'name'),
    author: textOf(root, 'author'),
    description: textOf(root, 'description'),
    tags,
    segments,
  };
}
