import { FLAT_NOTE_NAMES, NOTE_NAMES, uniqueNotes } from '../types/note';
import { CHORD_PATTERNS } from './chordTypes';

export const ROOT_NOTES = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const;

export type RootNote = (typeof ROOT_NOTES)[number];

export const QUALITY_CATEGORIES = [
  'Major',
  'Minor',
  'Diminished',
  'Augmented',
  'Suspended',
  '7th',
  'Major 7th',
  'Minor 7th',
  '6th',
  'Add',
  'Extended',
  'Other',
] as const;

export type ChordQualityCategory = (typeof QUALITY_CATEGORIES)[number];

function getPitchClasses(notes: number[]): number[] {
  return [...new Set(notes.map((n) => ((n % 12) + 12) % 12))].sort((a, b) => a - b);
}

function normalizeIntervals(pitchClasses: number[], root: number): number[] {
  return pitchClasses.map((pc) => (pc - root + 12) % 12).sort((a, b) => a - b);
}

function intervalsMatch(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

export function parseRootFromName(name: string): RootNote | null {
  const clean = name.trim();
  const match = clean.match(/^([A-G][#b]?)/i);
  if (!match) return null;

  let noteStr = match[1].toUpperCase();
  if (noteStr.length === 2 && noteStr[1] === 'B') {
    noteStr = noteStr[0] + 'b';
  }

  const flatIndex = (FLAT_NOTE_NAMES as readonly string[]).indexOf(noteStr);
  if (flatIndex !== -1) {
    return ROOT_NOTES[flatIndex];
  }

  const sharpIndex = (NOTE_NAMES as readonly string[]).indexOf(noteStr);
  if (sharpIndex !== -1) {
    return ROOT_NOTES[sharpIndex];
  }

  return null;
}

export function deriveRoot(notes: number[], name: string): RootNote {
  const unique = uniqueNotes(notes);
  if (unique.length > 0) {
    const pitchClasses = getPitchClasses(unique);
    // Try matching recognized pattern to find root
    for (const rootPc of pitchClasses) {
      const intervals = normalizeIntervals(pitchClasses, rootPc);
      for (const pattern of CHORD_PATTERNS) {
        if (intervalsMatch(intervals, pattern.intervals)) {
          return ROOT_NOTES[rootPc];
        }
      }
    }
    // Fall back to lowest note's pitch class
    const lowestPc = ((unique[0] % 12) + 12) % 12;
    return ROOT_NOTES[lowestPc];
  }

  const parsed = parseRootFromName(name);
  return parsed || 'C';
}

export function deriveQuality(notes: number[], name: string): ChordQualityCategory {
  const unique = uniqueNotes(notes);
  if (unique.length > 0) {
    const pitchClasses = getPitchClasses(unique);
    for (const rootPc of pitchClasses) {
      const intervals = normalizeIntervals(pitchClasses, rootPc);
      const strIntervals = intervals.join(',');

      // Check specific interval patterns
      if (strIntervals === '0,4,7') return 'Major';
      if (strIntervals === '0,3,7') return 'Minor';
      if (strIntervals === '0,3,6' || strIntervals === '0,3,6,9' || strIntervals === '0,3,6,10')
        return 'Diminished';
      if (strIntervals === '0,4,8' || strIntervals === '0,4,8,10') return 'Augmented';
      if (strIntervals === '0,2,7' || strIntervals === '0,5,7' || strIntervals === '0,5,7,10')
        return 'Suspended';
      if (strIntervals === '0,4,7,10') return '7th';
      if (strIntervals === '0,4,7,11') return 'Major 7th';
      if (strIntervals === '0,3,7,10') return 'Minor 7th';
      if (strIntervals === '0,4,7,9' || strIntervals === '0,3,7,9') return '6th';
      if (strIntervals === '0,2,4,7' || strIntervals === '0,4,5,7') return 'Add';
      if (
        intervals.length >= 5 ||
        (intervals.includes(10) && intervals.includes(2)) ||
        (intervals.includes(11) && intervals.includes(2))
      ) {
        return 'Extended';
      }
    }
  }

  // Fallback string matching on name
  const n = name.trim();
  if (/\b(maj7|major\s*7|m7\+|m\^7)\b/i.test(n) || /maj7/i.test(n)) return 'Major 7th';
  if (/\b(min7|minor\s*7|m7|-7)\b/i.test(n) || /min7/i.test(n) || /m7/i.test(n)) return 'Minor 7th';
  if (/\b(7|dom7|dominant\s*7)\b/i.test(n) || /7/i.test(n)) return '7th';
  if (/sus/i.test(n)) return 'Suspended';
  if (/dim|°/i.test(n)) return 'Diminished';
  if (/aug|\+/i.test(n)) return 'Augmented';
  if (/6/i.test(n)) return '6th';
  if (/add/i.test(n)) return 'Add';
  if (/9|11|13/i.test(n)) return 'Extended';
  if (/minor|min|\bm\b/i.test(n)) return 'Minor';
  if (/major|maj/i.test(n)) return 'Major';

  return 'Other';
}
