import { PIANO_END, PIANO_START } from '../types/note';

/**
 * Physical keyboard → MIDI note mapping for the piano.
 * Edit this single object to change the layout.
 *
 * Default: A W S E D F T G Y H U J K and extensions cover C3–C5.
 */
export const PIANO_KEYBOARD_MAP: Record<string, number> = {
  a: 48, // C3
  w: 49, // C#3
  s: 50, // D3
  e: 51, // D#3
  d: 52, // E3
  f: 53, // F3
  t: 54, // F#3
  g: 55, // G3
  y: 56, // G#3
  h: 57, // A3
  u: 58, // A#3
  j: 59, // B3
  k: 60, // C4
  o: 61, // C#4
  l: 62, // D4
  p: 63, // D#4
  ';': 64, // E4
  "'": 65, // F4
  ']': 66, // F#4
  '\\': 67, // G4
  z: 68, // G#4
  x: 69, // A4
  c: 70, // A#4
  v: 71, // B4
  b: 72, // C5
};

export function getPianoNoteForKey(key: string): number | null {
  const midi = PIANO_KEYBOARD_MAP[key.toLowerCase()];
  if (midi === undefined) return null;
  if (midi < PIANO_START || midi > PIANO_END) return null;
  return midi;
}

export function getKeyLabelForNote(midi: number): string | null {
  for (const [key, note] of Object.entries(PIANO_KEYBOARD_MAP)) {
    if (note === midi) return key.toUpperCase();
  }
  return null;
}

/** Keys reserved for chord shortcuts (single character). */
export const CHORD_SHORTCUT_KEYS = [
  'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p',
  'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l',
  'z', 'x', 'c', 'v', 'b', 'n', 'm',
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
] as const;

export function isValidShortcutKey(key: string): boolean {
  return CHORD_SHORTCUT_KEYS.includes(key.toLowerCase() as (typeof CHORD_SHORTCUT_KEYS)[number]);
}

export function normalizeShortcut(key: string): string {
  return key.toLowerCase();
}
