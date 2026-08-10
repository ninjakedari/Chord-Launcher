import { NOTE_NAMES } from '../types/note';

/**
 * Convert MIDI note number to Tone.js note name (e.g. 60 -> "C4", 61 -> "C#4").
 */
export function midiToToneNote(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}
