import {
  BACKUP_FORMAT_NAME,
  CURRENT_BACKUP_VERSION,
  ChordBackupFormat,
  DuplicateStrategy,
  ImportAnalysis,
  ImportMode,
  ShortcutConflict,
  ShortcutConflictStrategy,
} from '../types/backup';
import { Chord, areShortcutsEqual, createChordId, formatShortcut, isShortcutEmpty } from '../types/chord';
import { sortNotes, uniqueNotes } from '../types/note';

/**
 * Serializes the chord library into a structured, versioned backup format.
 */
export function createBackupJSON(chords: Chord[]): string {
  const backupObj: ChordBackupFormat = {
    format: BACKUP_FORMAT_NAME,
    version: CURRENT_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    application: {
      name: 'Chord Launcher',
    },
    data: {
      chords: chords.map((c) => ({
        id: c.id,
        name: c.name,
        notes: c.notes,
        shortcut: c.shortcut,
        root: c.root,
        quality: c.quality,
        favorite: c.favorite,
        lastUsedAt: c.lastUsedAt,
      })),
    },
  };

  return JSON.stringify(backupObj, null, 2);
}

/**
 * Checks if two sets of MIDI notes represent identical pitches regardless of order or duplicates.
 */
export function sameNotes(a: number[], b: number[]): boolean {
  const normA = sortNotes(uniqueNotes(a));
  const normB = sortNotes(uniqueNotes(b));
  if (normA.length !== normB.length) return false;
  return normA.every((note, idx) => note === normB[idx]);
}

/**
 * Determines whether an imported chord is a duplicate of an existing chord.
 */
export function isDuplicateChord(existing: Chord, imported: Chord): boolean {
  if (existing.id === imported.id) return true;

  const notesMatch = sameNotes(existing.notes, imported.notes);
  const nameMatch = existing.name.trim().toLowerCase() === imported.name.trim().toLowerCase();
  const shortcutMatch = areShortcutsEqual(existing.shortcut, imported.shortcut);

  if (notesMatch && shortcutMatch) return true;
  if (notesMatch && nameMatch) return true;

  return false;
}

/**
 * Analyzes imported chords against the local chord library to find duplicates and shortcut conflicts.
 */
export function analyzeImport(existingChords: Chord[], importedChords: Chord[]): ImportAnalysis {
  const exactDuplicates: Chord[] = [];
  const shortcutConflicts: ShortcutConflict[] = [];
  const newChords: Chord[] = [];

  for (const imported of importedChords) {
    const matchingDuplicate = existingChords.find((existing) =>
      isDuplicateChord(existing, imported),
    );

    if (matchingDuplicate) {
      exactDuplicates.push(imported);
      continue;
    }

    // Check shortcut conflict with any existing chord
    if (!isShortcutEmpty(imported.shortcut)) {
      const conflictingExisting = existingChords.find((existing) =>
        areShortcutsEqual(existing.shortcut, imported.shortcut),
      );

      if (conflictingExisting) {
        shortcutConflicts.push({
          shortcut: imported.shortcut,
          shortcutLabel: formatShortcut(imported.shortcut),
          existingChord: conflictingExisting,
          importedChord: imported,
        });
        continue;
      }
    }

    newChords.push(imported);
  }

  return {
    totalInBackup: importedChords.length,
    validChords: importedChords,
    newChords,
    exactDuplicates,
    shortcutConflicts,
  };
}

/**
 * Atomically constructs the final target chord library based on chosen import mode,
 * duplicate strategy, and shortcut conflict strategy.
 */
export function buildFinalDataset({
  existingChords,
  importedChords,
  mode,
  duplicateStrategy,
  shortcutConflictStrategy,
}: {
  existingChords: Chord[];
  importedChords: Chord[];
  mode: ImportMode;
  duplicateStrategy: DuplicateStrategy;
  shortcutConflictStrategy: ShortcutConflictStrategy;
}): Chord[] {
  if (mode === 'replace') {
    // Return imported chords, ensuring clean unique IDs
    const seenIds = new Set<string>();
    return importedChords.map((c) => {
      let id = c.id;
      if (seenIds.has(id)) {
        id = createChordId();
      }
      seenIds.add(id);
      return { ...c, id };
    });
  }

  // ADD mode
  let resultList = [...existingChords];

  for (const imported of importedChords) {
    const matchingDuplicate = resultList.find((ex) => isDuplicateChord(ex, imported));

    if (matchingDuplicate) {
      if (duplicateStrategy === 'skip') {
        continue;
      } else if (duplicateStrategy === 'replace') {
        // Replace existing duplicate with imported chord
        resultList = resultList.map((ex) =>
          ex.id === matchingDuplicate.id
            ? { ...imported, id: matchingDuplicate.id }
            : ex,
        );
        continue;
      } else if (duplicateStrategy === 'keep_both') {
        // Add as a new chord with unique ID
        const newChord = { ...imported, id: createChordId() };
        // Check shortcut collision
        if (
          !isShortcutEmpty(newChord.shortcut) &&
          resultList.some((ex) => areShortcutsEqual(ex.shortcut, newChord.shortcut))
        ) {
          newChord.shortcut = { keys: [] };
        }
        resultList.push(newChord);
        continue;
      }
    }

    // Check shortcut conflict
    if (!isShortcutEmpty(imported.shortcut)) {
      const conflictingIndex = resultList.findIndex((ex) =>
        areShortcutsEqual(ex.shortcut, imported.shortcut),
      );

      if (conflictingIndex !== -1) {
        if (shortcutConflictStrategy === 'skip_imported') {
          continue;
        } else if (shortcutConflictStrategy === 'keep_existing') {
          // Import chord but clear its shortcut
          const importedNoShortcut = {
            ...imported,
            id: resultList.some((e) => e.id === imported.id) ? createChordId() : imported.id,
            shortcut: { keys: [] },
          };
          resultList.push(importedNoShortcut);
          continue;
        } else if (shortcutConflictStrategy === 'use_imported') {
          // Clear shortcut on existing chord and assign shortcut to imported
          resultList[conflictingIndex] = {
            ...resultList[conflictingIndex],
            shortcut: { keys: [] },
          };
          const importedWithShortcut = {
            ...imported,
            id: resultList.some((e) => e.id === imported.id) ? createChordId() : imported.id,
          };
          resultList.push(importedWithShortcut);
          continue;
        }
      }
    }

    // Completely new chord without conflicts
    const newChord = {
      ...imported,
      id: resultList.some((e) => e.id === imported.id) ? createChordId() : imported.id,
    };
    resultList.push(newChord);
  }

  return resultList;
}
