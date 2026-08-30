import { validateChordBackup } from './backupValidator';
import {
  analyzeImport,
  buildFinalDataset,
  createBackupJSON,
} from './backupManager';
import { Chord, normalizeShortcut } from '../types/chord';
import { CURRENT_BACKUP_VERSION } from '../types/backup';

function runTests() {
  console.log('--- Starting Chord Launcher Backup / Restore Unit Tests ---\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}${detail ? `: ${detail}` : ''}`);
      failed++;
    }
  }

  // Sample chord generators
  const sampleChord1: Chord = {
    id: 'chord-1',
    name: 'C Major',
    notes: [60, 64, 67],
    shortcut: normalizeShortcut({ keys: ['c'] }),
    root: 'C',
    quality: 'Major',
    favorite: true,
    lastUsedAt: 1700000000000,
  };

  const sampleChord2: Chord = {
    id: 'chord-2',
    name: 'C Minor',
    notes: [60, 63, 67],
    shortcut: normalizeShortcut({ keys: ['c', 'm'] }),
    root: 'C',
    quality: 'Minor',
    favorite: false,
    lastUsedAt: undefined,
  };

  const sampleChord3: Chord = {
    id: 'chord-3',
    name: 'D Minor Complex',
    notes: [62, 65, 69, 72],
    shortcut: normalizeShortcut({ keys: ['2', 'c', 's'], ctrl: true }),
    root: 'D',
    quality: 'Minor 7th',
    favorite: true,
    lastUsedAt: 1700000500000,
  };

  // TEST 1 — Basic Export
  {
    const chords100: Chord[] = [];
    for (let i = 0; i < 105; i++) {
      chords100.push({
        id: `c-${i}`,
        name: `Chord ${i}`,
        notes: [60 + (i % 12), 64 + (i % 12)],
        shortcut: normalizeShortcut({ keys: [`k${i}`] }),
        root: 'C',
        quality: 'Major',
        favorite: i % 2 === 0,
        lastUsedAt: Date.now(),
      });
    }

    const exportedJson = createBackupJSON(chords100);
    const parsed = JSON.parse(exportedJson);

    assert(parsed.format === 'chord-launcher', 'TEST 1: Export format is chord-launcher');
    assert(parsed.version === CURRENT_BACKUP_VERSION, 'TEST 1: Version matches current version');
    assert(Boolean(Date.parse(parsed.exportedAt)), 'TEST 1: exportedAt is valid ISO 8601');
    assert(parsed.data.chords.length === 105, 'TEST 1: All 105 chords exported');
  }

  // TEST 2 — Basic Import
  {
    const exportedJson = createBackupJSON([sampleChord1, sampleChord2]);
    const validation = validateChordBackup(exportedJson);
    assert(validation.valid === true, 'TEST 2: Basic import validation passes');
    if (validation.valid) {
      assert(validation.chords.length === 2, 'TEST 2: Exported chords successfully reconstituted');
    }
  }

  // TEST 3 — Combined Shortcuts
  {
    const complexShortcutChord: Chord = {
      id: 'c-complex',
      name: 'Complex Combo',
      notes: [60, 64, 67, 71],
      shortcut: normalizeShortcut({ keys: ['2', 'c', 's'], ctrl: true, alt: true }),
      root: 'C',
      quality: 'Major 7th',
      favorite: false,
    };
    const json = createBackupJSON([complexShortcutChord]);
    const validation = validateChordBackup(json);
    if (validation.valid) {
      const imported = validation.chords[0];
      assert(imported.shortcut.ctrl === true, 'TEST 3: Ctrl modifier preserved');
      assert(imported.shortcut.alt === true, 'TEST 3: Alt modifier preserved');
      assert(
        imported.shortcut.keys.join(',') === '2,c,s',
        'TEST 3: Combined keys 2+c+s preserved in sorted order',
      );
    }
  }

  // TEST 4 — Favorites
  {
    const json = createBackupJSON([sampleChord1, sampleChord2]);
    const validation = validateChordBackup(json);
    if (validation.valid) {
      assert(validation.chords[0].favorite === true, 'TEST 4: Favorite true preserved');
      assert(validation.chords[1].favorite === false, 'TEST 4: Favorite false preserved');
    }
  }

  // TEST 5 — Duplicate Import
  {
    const existing = [sampleChord1];
    const analysis = analyzeImport(existing, [sampleChord1]);
    assert(analysis.exactDuplicates.length === 1, 'TEST 5: Exact duplicate recognized');
    assert(analysis.newChords.length === 0, 'TEST 5: No new chords when importing duplicate');
  }

  // TEST 6 — Add Mode with Duplicates
  {
    const existing: Chord[] = [];
    for (let i = 0; i < 50; i++) {
      existing.push({
        id: `ex-${i}`,
        name: `Chord ${i}`,
        notes: [60, 64, 67 + i],
        shortcut: normalizeShortcut({ keys: [`e${i}`] }),
        root: 'C',
        quality: 'Major',
        favorite: false,
      });
    }

    const imported: Chord[] = [];
    // 20 duplicates from existing, plus 80 new
    for (let i = 0; i < 100; i++) {
      if (i < 20) {
        imported.push({ ...existing[i] });
      } else {
        imported.push({
          id: `imp-${i}`,
          name: `Imported Chord ${i}`,
          notes: [61, 65, 68 + i],
          shortcut: normalizeShortcut({ keys: [`i${i}`] }),
          root: 'C#',
          quality: 'Major',
          favorite: false,
        });
      }
    }

    const finalSet = buildFinalDataset({
      existingChords: existing,
      importedChords: imported,
      mode: 'add',
      duplicateStrategy: 'skip',
      shortcutConflictStrategy: 'keep_existing',
    });

    assert(
      finalSet.length === 130,
      `TEST 6: 50 existing + 100 imported (20 dups) = 130 unique chords (got ${finalSet.length})`,
    );
  }

  // TEST 7 — Replace Mode
  {
    const existing = [sampleChord1, sampleChord2];
    const imported = [sampleChord3];
    const finalSet = buildFinalDataset({
      existingChords: existing,
      importedChords: imported,
      mode: 'replace',
      duplicateStrategy: 'skip',
      shortcutConflictStrategy: 'keep_existing',
    });
    assert(finalSet.length === 1, 'TEST 7: Replace mode results in only imported library');
    assert(finalSet[0].id === sampleChord3.id, 'TEST 7: Replace mode contains chord 3');
  }

  // TEST 9 — Invalid JSON
  {
    const validation = validateChordBackup('hello world');
    assert(validation.valid === false, 'TEST 9: Invalid JSON string is rejected');
  }

  // TEST 10 — Valid JSON, Invalid Schema
  {
    const validation = validateChordBackup(JSON.stringify({ format: 'something-else' }));
    assert(validation.valid === false, 'TEST 10: Wrong format string is rejected');
  }

  // TEST 11 — Future Version
  {
    const validation = validateChordBackup(
      JSON.stringify({
        format: 'chord-launcher',
        version: 999,
        exportedAt: new Date().toISOString(),
        data: { chords: [] },
      }),
    );
    assert(validation.valid === false, 'TEST 11: Future version 999 rejected');
    if (!validation.valid) {
      assert(
        validation.error.includes('newer version'),
        'TEST 11: Error message explains version incompatibility',
      );
    }
  }

  // TEST 12 — Corrupted Chord Notes
  {
    const json = JSON.stringify({
      format: 'chord-launcher',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        chords: [
          {
            id: 'corrupt-1',
            name: 'Corrupt Chord',
            notes: 'C3 E3 G3', // Should be an array of numbers!
            shortcut: 'c',
          },
        ],
      },
    });
    const validation = validateChordBackup(json);
    assert(validation.valid === false, 'TEST 12: Corrupted non-array notes rejected cleanly');
  }

  // TEST 13 — Missing Optional Fields
  {
    const json = JSON.stringify({
      format: 'chord-launcher',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        chords: [
          {
            id: 'old-1',
            name: 'Old Format Chord',
            notes: [60, 64, 67],
            shortcut: 'c',
            // Missing root, quality, favorite, lastUsedAt
          },
        ],
      },
    });
    const validation = validateChordBackup(json);
    assert(validation.valid === true, 'TEST 13: Older format missing optional fields accepted');
    if (validation.valid) {
      const c = validation.chords[0];
      assert(c.favorite === false, 'TEST 13: Default favorite is false');
      assert(c.lastUsedAt === undefined, 'TEST 13: Default lastUsedAt is undefined');
      assert(c.root === 'C', 'TEST 13: Root derived as C');
      assert(c.quality === 'Major', 'TEST 13: Quality derived as Major');
    }
  }

  console.log(`\n--- Test Summary: ${passed} passed, ${failed} failed ---`);
  return failed === 0;
}

runTests();
