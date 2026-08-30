import {
  BACKUP_FORMAT_NAME,
  CURRENT_BACKUP_VERSION,
  RawImportedChord,
  ValidationResult,
} from '../types/backup';
import { Chord, createChordId, normalizeShortcut } from '../types/chord';
import {
  QUALITY_CATEGORIES,
  ROOT_NOTES,
  RootNote,
  ChordQualityCategory,
  deriveQuality,
  deriveRoot,
} from '../chords/chordClassifier';
import { sortNotes, uniqueNotes } from '../types/note';

/**
 * Validates untrusted input (JSON string or parsed object) against the Chord Launcher backup schema.
 * Never modifies any application state during validation.
 */
export function validateChordBackup(input: unknown): ValidationResult {
  let parsed: unknown = input;

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'The selected file is empty.',
      };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch (e) {
      return {
        valid: false,
        error: 'Invalid JSON file. The file could not be parsed.',
        details: [(e as Error).message],
      };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Invalid backup structure. Top-level element must be a JSON object.',
    };
  }

  const obj = parsed as Record<string, unknown>;

  // 1. Validate top-level format
  if (obj.format !== BACKUP_FORMAT_NAME) {
    return {
      valid: false,
      error: `Invalid backup format. Expected "format": "${BACKUP_FORMAT_NAME}".`,
    };
  }

  // 2. Validate version
  if (typeof obj.version !== 'number' || !Number.isInteger(obj.version) || obj.version <= 0) {
    return {
      valid: false,
      error: 'Invalid backup version.',
    };
  }

  if (obj.version > CURRENT_BACKUP_VERSION) {
    return {
      valid: false,
      error: `This backup was created by a newer version of Chord Launcher (v${obj.version}) and cannot be imported by this version.`,
    };
  }

  // 3. Validate exportedAt
  let exportedAt = new Date().toISOString();
  if (typeof obj.exportedAt === 'string' && !isNaN(Date.parse(obj.exportedAt))) {
    exportedAt = obj.exportedAt;
  }

  // 4. Validate data payload
  if (!obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) {
    return {
      valid: false,
      error: 'Invalid backup structure: missing "data" object.',
    };
  }

  const dataObj = obj.data as Record<string, unknown>;
  if (!Array.isArray(dataObj.chords)) {
    return {
      valid: false,
      error: 'Invalid backup data: missing "chords" array.',
    };
  }

  const rawChords = dataObj.chords as RawImportedChord[];
  if (rawChords.length === 0) {
    return {
      valid: false,
      error: 'The backup file contains 0 chords.',
    };
  }

  const validatedChords: Chord[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < rawChords.length; i++) {
    const raw = rawChords[i];
    const indexLabel = `Chord #${i + 1}`;

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return {
        valid: false,
        error: `${indexLabel} is invalid or malformed.`,
      };
    }

    // Name validation
    if (typeof raw.name !== 'string' || !raw.name.trim()) {
      return {
        valid: false,
        error: `${indexLabel} is missing a valid name.`,
      };
    }
    const name = raw.name.trim();

    // Notes validation
    if (!Array.isArray(raw.notes)) {
      return {
        valid: false,
        error: `${indexLabel} ("${name}") notes must be an array.`,
      };
    }

    if (raw.notes.length === 0) {
      return {
        valid: false,
        error: `${indexLabel} ("${name}") must contain at least one note.`,
      };
    }

    const notes: number[] = [];
    for (const n of raw.notes) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > 127) {
        return {
          valid: false,
          error: `${indexLabel} ("${name}") contains invalid MIDI note value: ${String(n)}. MIDI notes must be integers between 0 and 127.`,
        };
      }
      notes.push(n);
    }
    const cleanNotes = sortNotes(uniqueNotes(notes));

    // Shortcut validation & normalization
    if (raw.shortcut === undefined || raw.shortcut === null) {
      return {
        valid: false,
        error: `${indexLabel} ("${name}") is missing shortcut information.`,
      };
    }
    const shortcut = normalizeShortcut(raw.shortcut as any);

    // Favorite validation
    const favorite = typeof raw.favorite === 'boolean' ? raw.favorite : false;

    // lastUsedAt validation
    const lastUsedAt =
      typeof raw.lastUsedAt === 'number' && !isNaN(raw.lastUsedAt) && raw.lastUsedAt > 0
        ? raw.lastUsedAt
        : undefined;

    // Root note validation / fallback derivation
    let root: RootNote;
    if (typeof raw.root === 'string' && (ROOT_NOTES as readonly string[]).includes(raw.root)) {
      root = raw.root as RootNote;
    } else {
      root = deriveRoot(cleanNotes, name);
    }

    // Quality category validation / fallback derivation
    let quality: ChordQualityCategory;
    if (
      typeof raw.quality === 'string' &&
      (QUALITY_CATEGORIES as readonly string[]).includes(raw.quality)
    ) {
      quality = raw.quality as ChordQualityCategory;
    } else {
      quality = deriveQuality(cleanNotes, name);
    }

    // ID validation & duplicate ID handling within backup file
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : createChordId();
    if (seenIds.has(id)) {
      // Reassign unique ID to avoid internal duplicate ID collisions in the backup file
      id = createChordId();
    }
    seenIds.add(id);

    validatedChords.push({
      id,
      name,
      notes: cleanNotes,
      shortcut,
      root,
      quality,
      favorite,
      lastUsedAt,
    });
  }

  return {
    valid: true,
    version: obj.version,
    exportedAt,
    chords: validatedChords,
  };
}
