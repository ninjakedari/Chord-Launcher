import { FLAT_NOTE_NAMES, NOTE_NAMES, notesToLabels, uniqueNotes } from '../types/note';
import { Chord, formatShortcut, normalizeShortcut } from '../types/chord';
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
    case 'sus4':
      return `${rootName}sus4`;
    case 'sus2':
      return `${rootName}sus2`;
    case 'Major 7':
      return `${rootName} Major 7`;
    case 'Minor 7':
      return `${rootName} Minor 7`;
    default:
      return `${rootName} ${suffix}`;
  }
}

export function detectChord(notes: number[]): DetectedChord {
  const unique = uniqueNotes(notes);

  if (unique.length === 0) {
    return { name: 'No chord playing', recognized: false };
  }

  if (unique.length === 1) {
    return { name: notesToLabels(unique)[0], recognized: false };
  }

  const pitchClasses = getPitchClasses(unique);
  const useFlat = shouldPreferFlats(pitchClasses);

  const lowestPitchClass = ((unique[0] % 12) + 12) % 12;

  // Try root position first (bass note is root)
  const rootIntervals = normalizeIntervals(pitchClasses, lowestPitchClass);
  for (const pattern of CHORD_PATTERNS) {
    if (intervalsMatch(rootIntervals, pattern.intervals)) {
      const rootName = formatRootName(
        lowestPitchClass,
        useFlat && [1, 3, 6, 8, 10].includes(lowestPitchClass),
      );
      return { name: buildChordName(rootName, pattern.suffix), recognized: true };
    }
  }

  // If lowest note was not root position, try inversion matches for triads (3 pitch classes)
  if (pitchClasses.length === 3) {
    for (const root of pitchClasses) {
      if (root === lowestPitchClass) continue;
      const intervals = normalizeIntervals(pitchClasses, root);
      for (const pattern of CHORD_PATTERNS) {
        if (intervalsMatch(intervals, pattern.intervals)) {
          const rootName = formatRootName(root, useFlat && [1, 3, 6, 8, 10].includes(root));
          return { name: buildChordName(rootName, pattern.suffix), recognized: true };
        }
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

export interface CurrentlyPlayingInfo {
  name: string;
  notes: number[];
  labels: string[];
  shortcutText?: string;
  isSaved?: boolean;
  recognized?: boolean;
}

export function getCurrentlyPlayingChord(
  playingNotes: number[],
  activeChordId: string | null,
  savedChords: Chord[],
): CurrentlyPlayingInfo {
  const uniquePlaying = uniqueNotes(playingNotes);

  if (uniquePlaying.length === 0) {
    return {
      name: 'No chord playing',
      notes: [],
      labels: [],
    };
  }

  const playingLabels = notesToLabels(uniquePlaying);

  // Priority 1: Currently triggered saved chord
  if (activeChordId) {
    const activeChord = savedChords.find((c) => c.id === activeChordId);
    if (activeChord) {
      const normSc = normalizeShortcut(activeChord.shortcut);
      const scStr = formatShortcut(normSc);
      return {
        name: activeChord.name,
        notes: uniquePlaying,
        labels: playingLabels,
        shortcutText: scStr ? `Shortcut: ${scStr}` : undefined,
        isSaved: true,
        recognized: true,
      };
    }
  }

  // Priority 2: Exact match with a saved/user chord
  const exactMatch = savedChords.find((chord) => {
    const chordNotes = uniqueNotes(chord.notes);
    if (chordNotes.length !== uniquePlaying.length) return false;
    return chordNotes.every((note, idx) => note === uniquePlaying[idx]);
  });

  if (exactMatch) {
    const normSc = normalizeShortcut(exactMatch.shortcut);
    const scStr = formatShortcut(normSc);
    return {
      name: exactMatch.name,
      notes: uniquePlaying,
      labels: playingLabels,
      shortcutText: scStr ? `Shortcut: ${scStr}` : undefined,
      isSaved: true,
      recognized: true,
    };
  }

  // Priority 3: Recognized standard chord
  const detected = detectChord(uniquePlaying);
  if (detected.recognized) {
    return {
      name: detected.name,
      notes: uniquePlaying,
      labels: playingLabels,
      recognized: true,
    };
  }

  // Priority 4: Custom Chord / Single Note
  if (uniquePlaying.length === 1) {
    return {
      name: playingLabels[0],
      notes: uniquePlaying,
      labels: playingLabels,
      recognized: false,
    };
  }

  return {
    name: 'Custom Chord',
    notes: uniquePlaying,
    labels: playingLabels,
    recognized: false,
  };
}

