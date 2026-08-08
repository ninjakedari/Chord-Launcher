import { FLAT_NOTE_NAMES, NOTE_NAMES, notesToLabels, uniqueNotes } from '../types/note';
import { CHORD_PATTERNS, DetectedChord } from './chordTypes';

function getPitchClasses(notes: number[]): number[] {
  return [...new Set(notes.map((n) => ((n % 12) + 12) % 12))].sort((a, b) => a - b);
}

function normalizeIntervals(pitchClasses: number[], root: number): number[] {
  return pitchClasses.map((pc) => (pc - root + 12) % 12).sort((a, b) => a - b);
}

function intervalsMatch(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

function formatRootName(rootPc: number, useFlat: boolean): string {
  return useFlat ? FLAT_NOTE_NAMES[rootPc] : NOTE_NAMES[rootPc];
}

function shouldPreferFlats(pitchClasses: number[]): boolean {
  return pitchClasses.some((pc) => [1, 3, 6, 8, 10].includes(pc));
}

function buildChordName(rootName: string, suffix: string): string {
  switch (suffix) {
    case 'Major':
      return `${rootName} Major`;
    case 'Minor':
      return `${rootName} Minor`;
    case '7':
      return `${rootName}7`;
    default:
      return `${rootName} ${suffix}`;
  }
}

export function detectChord(notes: number[]): DetectedChord {
  const unique = uniqueNotes(notes);

  if (unique.length === 0) {
    return { name: 'No Chord', recognized: false };
  }

  if (unique.length === 1) {
    return { name: notesToLabels(unique)[0], recognized: false };
  }

  const pitchClasses = getPitchClasses(unique);
  const useFlat = shouldPreferFlats(pitchClasses);

  for (const root of pitchClasses) {
    const intervals = normalizeIntervals(pitchClasses, root);

    for (const pattern of CHORD_PATTERNS) {
      if (intervalsMatch(intervals, pattern.intervals)) {
        const rootName = formatRootName(root, useFlat && [1, 3, 6, 8, 10].includes(root));
        return { name: buildChordName(rootName, pattern.suffix), recognized: true };
      }
    }
  }

  return {
    name: 'Custom Chord',
    recognized: false,
  };
}

export function formatDetectedName(notes: number[], customName?: string): string {
  if (customName?.trim()) return customName.trim();
  return detectChord(notes).name;
}
