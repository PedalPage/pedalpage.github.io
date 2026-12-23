// The sound sets: how a note is built up, and the melody of each cue.
import type { Cue } from './session/cues';

export interface Partial {
  /** Multiple of the note's frequency. */
  ratio: number;
  gain: number;
  /** Time to fade to 1/1000. */
  decayS: number;
}

export interface SoundSet {
  id: string;
  name: string;
  baseHz: number;
  attackS: number;
  /** Share of the room echo. */
  echo: number;
  partials: readonly Partial[];
}

export const SOUND_SETS = [
  {
    id: 'marimba',
    name: 'Marimba',
    baseHz: 523,
    attackS: 0.003,
    echo: 0.2,
    partials: [
      { ratio: 1, gain: 0.5, decayS: 0.7 },
      { ratio: 4, gain: 0.14, decayS: 0.2 },
      { ratio: 10, gain: 0.04, decayS: 0.06 },
    ],
  },
  {
    id: 'glass',
    name: 'Glass',
    baseHz: 1047,
    attackS: 0.003,
    echo: 0.35,
    partials: [
      { ratio: 1, gain: 0.34, decayS: 1.6 },
      { ratio: 2.76, gain: 0.1, decayS: 0.8 },
      { ratio: 5.4, gain: 0.04, decayS: 0.3 },
    ],
  },
  {
    id: 'pulse',
    name: 'Pulse',
    baseHz: 262,
    attackS: 0.012,
    echo: 0.15,
    // The upper partials are heard over a fan and on small speakers.
    partials: [
      { ratio: 1, gain: 0.5, decayS: 0.6 },
      { ratio: 2, gain: 0.25, decayS: 0.45 },
      { ratio: 4, gain: 0.12, decayS: 0.3 },
    ],
  },
] as const satisfies readonly SoundSet[];

export type SoundSetId = (typeof SOUND_SETS)[number]['id'];

export const DEFAULT_SOUND_SET: SoundSetId = 'marimba';

export interface Note {
  /** Above the base of the set. */
  semitones: number;
  atS: number;
  gain: number;
  /** Slides up into the note, like a drop of water. */
  drop?: boolean;
}

const chord = (atS: number, gain: number, ...semitones: number[]): Note[] =>
  semitones.map((s) => ({ semitones: s, atS, gain }));

/** The same in every set, so a cue stays recognizable by its melody. */
export const MELODIES: Record<Cue, readonly Note[]> = {
  countdown: chord(0, 0.8, -5),
  harder: [...chord(0, 0.7, 0, 4), ...chord(0.16, 0.8, 7, 12)],
  easier: [...chord(0, 0.7, 7, 12), ...chord(0.16, 0.8, 0, 4)],
  change: chord(0, 0.8, 0, 7),
  drink: [
    { semitones: 7, atS: 0, gain: 0.9, drop: true },
    { semitones: 12, atS: 0.22, gain: 0.9, drop: true },
  ],
  'heart-rate': [0, 0.15, 0.6, 0.75].flatMap((atS) => chord(atS, 0.9, 2)),
};
