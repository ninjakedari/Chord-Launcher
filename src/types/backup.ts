import { Chord, Shortcut } from './chord';

export const BACKUP_FORMAT_NAME = 'chord-launcher';
export const CURRENT_BACKUP_VERSION = 1;

export interface ChordBackupFormat {
  format: typeof BACKUP_FORMAT_NAME;
  version: number;
  exportedAt: string;
  application?: {
    name: string;
    version?: string;
  };
  data: {
    chords: RawImportedChord[];
    settings?: Record<string, unknown>;
  };
}

export interface RawImportedChord {
  id?: unknown;
  name?: unknown;
  notes?: unknown;
  shortcut?: unknown;
  root?: unknown;
  quality?: unknown;
  favorite?: unknown;
  lastUsedAt?: unknown;
}

export interface ValidationSuccess {
  valid: true;
  version: number;
  exportedAt: string;
  chords: Chord[];
}

export interface ValidationError {
  valid: false;
  error: string;
  details?: string[];
}

export type ValidationResult = ValidationSuccess | ValidationError;

export type ImportMode = 'add' | 'replace';
export type DuplicateStrategy = 'skip' | 'replace' | 'keep_both';
export type ShortcutConflictStrategy = 'keep_existing' | 'use_imported' | 'skip_imported';

export interface ShortcutConflict {
  shortcut: Shortcut;
  shortcutLabel: string;
  existingChord: Chord;
  importedChord: Chord;
}

export interface ImportAnalysis {
  totalInBackup: number;
  validChords: Chord[];
  newChords: Chord[];
  exactDuplicates: Chord[];
  shortcutConflicts: ShortcutConflict[];
}
