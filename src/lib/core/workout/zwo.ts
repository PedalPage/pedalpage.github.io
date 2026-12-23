// Zwift workout files (.zwo): XML with metadata and a <workout> list of blocks.
// Uses the browser's DOMParser; tests run it under happy-dom.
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

function effort(el: Element, duration: string, power: string, cadence: string): Effort {
  const e: Effort = { durationS: required(el, duration), power: required(el, power) };
  const c = optional(el, cadence);
  return c === undefined ? e : { ...e, cadence: c };
}

function ramp(el: Element, role: 'warmup' | 'ramp' | 'cooldown'): Segment {
  const low = required(el, 'PowerLow');
  const high = required(el, 'PowerHigh');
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
  const c = optional(el, 'Cadence');
  return c === undefined ? s : { ...s, cadence: c };
}

const SEGMENTS: Record<string, (el: Element) => Segment> = {
  steadystate: (el) => ({ type: 'steady', ...effort(el, 'Duration', 'Power', 'Cadence') }),
  solidstate: (el) => ({ type: 'steady', ...effort(el, 'Duration', 'Power', 'Cadence') }),
  warmup: (el) => ramp(el, 'warmup'),
  ramp: (el) => ramp(el, 'ramp'),
  cooldown: (el) => ramp(el, 'cooldown'),
  intervalst: (el) => ({
    type: 'intervals',
    repeat: required(el, 'Repeat', 1),
    on: effort(el, 'OnDuration', 'OnPower', 'Cadence'),
    off: effort(el, 'OffDuration', 'OffPower', 'CadenceResting'),
  }),
  freeride: (el) => ({ type: 'free', durationS: required(el, 'Duration'), maxEffort: false }),
  maxeffort: (el) => ({ type: 'free', durationS: required(el, 'Duration'), maxEffort: true }),
};

/** Messages are extras: a broken one is dropped, the workout still opens. */
function texts(el: Element): WorkoutText[] {
  return Array.from(el.children)
    .filter((c) => lower(c.tagName) === 'textevent')
    .map((c) => ({
      offsetS: Number(attr(c, 'timeoffset') || NaN),
      message: attr(c, 'message')?.trim() ?? '',
    }))
    .filter((t) => t.offsetS >= 0 && Number.isFinite(t.offsetS) && t.message !== '')
    .sort((a, b) => a.offsetS - b.offsetS);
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
  const segments = Array.from(body.children).map(segment);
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
