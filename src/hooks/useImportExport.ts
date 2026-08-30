import { useCallback, useState } from 'react';
import { analyzeImport, buildFinalDataset, createBackupJSON } from '../backup/backupManager';
import { validateChordBackup } from '../backup/backupValidator';
import {
  DuplicateStrategy,
  ImportAnalysis,
  ImportMode,
  ShortcutConflictStrategy,
  ValidationError,
} from '../types/backup';
import { Chord } from '../types/chord';

export function useImportExport(
  chords: Chord[],
  replaceLibrary: (next: Chord[]) => Promise<void>,
) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [validationError, setValidationError] = useState<ValidationError | null>(null);
  const [importAnalysis, setImportAnalysis] = useState<ImportAnalysis | null>(null);
  const [validatedChords, setValidatedChords] = useState<Chord[]>([]);
  const [importResultSummary, setImportResultSummary] = useState<{
    title: string;
    message: string;
    details: string[];
    backupPath?: string;
  } | null>(null);

  const closeModal = useCallback(() => {
    setIsModalOpen(false);
    setValidationError(null);
    setImportAnalysis(null);
    setValidatedChords([]);
    setImportResultSummary(null);
  }, []);

  const handleExport = useCallback(async () => {
    try {
      const backupJson = createBackupJSON(chords);
      const defaultFilename = 'chord-launcher-backup.json';

      if (window.chordStorage?.exportBackup) {
        const res = await window.chordStorage.exportBackup(backupJson, defaultFilename);
        if (res.error) {
          window.alert(`Could not export your chords. The file could not be written.\nDetails: ${res.error}`);
        }
        return;
      }

      // Fallback for browser environment
      const blob = new Blob([backupJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = defaultFilename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      window.alert(`Could not export your chords. ${(err as Error).message}`);
    }
  }, [chords]);

  const processImportContent = useCallback(
    (content: string) => {
      const result = validateChordBackup(content);

      if (!result.valid) {
        setValidationError(result);
        setImportAnalysis(null);
        setValidatedChords([]);
        setImportResultSummary(null);
        setIsModalOpen(true);
        return;
      }

      const analysis = analyzeImport(chords, result.chords);
      setValidationError(null);
      setImportAnalysis(analysis);
      setValidatedChords(result.chords);
      setImportResultSummary(null);
      setIsModalOpen(true);
    },
    [chords],
  );

  const handleImport = useCallback(async () => {
    try {
      if (window.chordStorage?.importBackup) {
        const res = await window.chordStorage.importBackup();
        if (res.canceled) return;
        if (res.error || res.content === undefined) {
          setValidationError({
            valid: false,
            error: 'Could not read the selected file.',
            details: res.error ? [res.error] : undefined,
          });
          setIsModalOpen(true);
          return;
        }
        processImportContent(res.content);
        return;
      }

      // Browser fallback using input type="file"
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = String(event.target?.result || '');
          processImportContent(content);
        };
        reader.onerror = () => {
          setValidationError({
            valid: false,
            error: 'Failed to read the file from disk.',
          });
          setIsModalOpen(true);
        };
        reader.readAsText(file);
      };
      input.click();
    } catch (err) {
      setValidationError({
        valid: false,
        error: 'An unexpected error occurred during import.',
        details: [(err as Error).message],
      });
      setIsModalOpen(true);
    }
  }, [processImportContent]);

  const handleConfirmImport = useCallback(
    async ({
      mode,
      duplicateStrategy,
      shortcutConflictStrategy,
    }: {
      mode: ImportMode;
      duplicateStrategy: DuplicateStrategy;
      shortcutConflictStrategy: ShortcutConflictStrategy;
    }) => {
      let autoBackupPath: string | undefined;

      if (mode === 'replace') {
        const currentBackupJson = createBackupJSON(chords);
        const autoFilename = `chord-launcher-backup-before-import-${new Date()
          .toISOString()
          .slice(0, 10)}.json`;

        if (window.chordStorage?.saveAutoBackup) {
          const res = await window.chordStorage.saveAutoBackup(currentBackupJson, autoFilename);
          if (res.success && res.filePath) {
            autoBackupPath = res.filePath;
          }
        }
      }

      const finalChords = buildFinalDataset({
        existingChords: chords,
        importedChords: validatedChords,
        mode,
        duplicateStrategy,
        shortcutConflictStrategy,
      });

      await replaceLibrary(finalChords);

      const addedCount = Math.max(0, finalChords.length - (mode === 'replace' ? 0 : chords.length));
      const duplicatesCount = importAnalysis?.exactDuplicates.length ?? 0;

      if (mode === 'replace') {
        setImportResultSummary({
          title: 'Library Replaced Successfully',
          message: `Replaced current library with ${finalChords.length} imported chords.`,
          details: [
            `Total imported: ${finalChords.length} chords`,
            `Previous chords erased: ${chords.length}`,
          ],
          backupPath: autoBackupPath,
        });
      } else {
        setImportResultSummary({
          title: 'Import Complete',
          message: `Successfully processed ${importAnalysis?.totalInBackup ?? 0} chords.`,
          details: [
            `Total chords found: ${importAnalysis?.totalInBackup ?? 0}`,
            `New chords added: ${addedCount}`,
            `Duplicates ${duplicateStrategy === 'skip' ? 'skipped' : 'processed'}: ${duplicatesCount}`,
            `Total library size: ${finalChords.length} chords`,
          ],
        });
      }

      setImportAnalysis(null);
    },
    [chords, validatedChords, importAnalysis, replaceLibrary],
  );

  return {
    isModalOpen,
    validationError,
    importAnalysis,
    importResultSummary,
    handleExport,
    handleImport,
    handleConfirmImport,
    closeModal,
    processImportContent, // Expose for testing/validation
  };
}
