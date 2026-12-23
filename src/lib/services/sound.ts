// Sounds of the ride, made in place so that no audio files are needed.
import type { Cue } from '../core/session/cues';
import { MELODIES, SOUND_SETS, type SoundSet, type SoundSetId } from '../core/sound-sets';
import { eventLog } from './event-log';

interface Output {
  context: AudioContext;
  dry: AudioNode;
  echo: AudioNode;
}

const ECHO_S = 0.9;
const SILENT = 0.001;

let output: Output | null = null;

/** Fading noise: the echo of a small room. */
function room(context: AudioContext): AudioBuffer {
  const length = Math.round(ECHO_S * context.sampleRate);
  const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
  for (const channel of [0, 1]) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
  }
  return buffer;
}

function open(): Output {
  const context = new AudioContext();
  // Notes that sound together must not distort.
  const dry = new DynamicsCompressorNode(context, { threshold: -6, ratio: 12, attack: 0.002 });
  const echo = new ConvolverNode(context, { buffer: room(context) });
  echo.connect(dry).connect(context.destination);
  return { context, dry, echo };
}

/** Browsers allow sound only after a click or a key press on the page. */
export function prepareSound(): Output {
  output ??= open();
  if (output.context.state === 'suspended') void output.context.resume();
  return output;
}

/** `volume` is 0 to 100. */
export function playCue(cue: Cue, { soundSet, volume }: { soundSet: SoundSetId; volume: number }) {
  const { context, dry, echo } = prepareSound();
  eventLog.log('sound', `${cue} (${soundSet}), audio ${context.state}`);
  const set: SoundSet = SOUND_SETS.find((s) => s.id === soundSet) ?? SOUND_SETS[0];
  const main = new GainNode(context, { gain: volume / 100 });
  const send = new GainNode(context, { gain: set.echo });
  main.connect(dry);
  main.connect(send).connect(echo);
  for (const note of MELODIES[cue]) {
    const start = context.currentTime + 0.02 + note.atS;
    for (const { ratio, gain, decayS } of set.partials) {
      const hz = set.baseHz * ratio * 2 ** (note.semitones / 12);
      const end = start + set.attackS + decayS;
      const tone = new OscillatorNode(context, { frequency: hz });
      if (note.drop) {
        tone.frequency.setValueAtTime(hz / 2, start);
        tone.frequency.exponentialRampToValueAtTime(hz, start + 0.07);
      }
      const level = new GainNode(context, { gain: 0 });
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(gain * note.gain, start + set.attackS);
      level.gain.exponentialRampToValueAtTime(SILENT * gain, end);
      tone.connect(level).connect(main);
      tone.start(start);
      tone.stop(end);
    }
  }
}
