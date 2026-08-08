export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export const FLAT_NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export type NoteName = (typeof NOTE_NAMES)[number];

/** Convert MIDI note number to frequency in Hz (A4 = 440 Hz). */
export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Convert MIDI note number to label like "C4". */
export function midiToLabel(midi: number): string {
  const name = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${name}${octave}`;
}

/** Parse label like "C4" to MIDI number. Returns null if invalid. */
export function labelToMidi(label: string): number | null {
  const match = label.trim().match(/^([A-Ga-g])([#b]?)(-?\d+)$/);
  if (!match) return null;

  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number(match[3]);

  const baseIndex: Record<string, number> = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11,
  };

  let pitch = baseIndex[letter];
  if (accidental === '#') pitch += 1;
  if (accidental === 'b') pitch -= 1;

  return (octave + 1) * 12 + pitch;
}

export function sortNotes(notes: number[]): number[] {
  return [...notes].sort((a, b) => a - b);
}

export function uniqueNotes(notes: number[]): number[] {
  return sortNotes([...new Set(notes)]);
}

export function notesToLabels(notes: number[]): string[] {
  return sortNotes(notes).map(midiToLabel);
}

/** Extended Piano range: C2 (36) through C6 (84). */
export const PIANO_START = 36;
export const PIANO_END = 84;

export function isBlackKey(midi: number): boolean {
  const pc = ((midi % 12) + 12) % 12;
  return [1, 3, 6, 8, 10].includes(pc);
}

export function getWhiteKeysInRange(start: number, end: number): number[] {
  const keys: number[] = [];
  for (let midi = start; midi <= end; midi++) {
    if (!isBlackKey(midi)) keys.push(midi);
  }
  return keys;
}

export function getBlackKeyAfter(whiteMidi: number): number | null {
  const pc = ((whiteMidi % 12) + 12) % 12;
  const offsets: Record<number, number> = {
    0: 1,
    2: 1,
    5: 1,
    7: 1,
    9: 1,
  };
  const offset = offsets[pc];
  if (offset === undefined) return null;
  const black = whiteMidi + offset;
  return black <= PIANO_END ? black : null;
}
