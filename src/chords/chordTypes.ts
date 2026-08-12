export type ChordQuality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'sus2'
  | 'sus4'
  | 'major7'
  | 'minor7'
  | 'dominant7';

export interface ChordPattern {
  quality: ChordQuality;
  intervals: number[];
  suffix: string;
}

export const CHORD_PATTERNS: ChordPattern[] = [
  { quality: 'major', intervals: [0, 4, 7], suffix: 'Major' },
  { quality: 'minor', intervals: [0, 3, 7], suffix: 'Minor' },
  { quality: 'diminished', intervals: [0, 3, 6], suffix: 'Diminished' },
  { quality: 'augmented', intervals: [0, 4, 8], suffix: 'Augmented' },
  { quality: 'sus2', intervals: [0, 2, 7], suffix: 'sus2' },
  { quality: 'sus4', intervals: [0, 5, 7], suffix: 'sus4' },
  { quality: 'major7', intervals: [0, 4, 7, 11], suffix: 'Major 7' },
  { quality: 'minor7', intervals: [0, 3, 7, 10], suffix: 'Minor 7' },
  { quality: 'dominant7', intervals: [0, 4, 7, 10], suffix: '7' },
];

export interface DetectedChord {
  name: string;
  recognized: boolean;
}

