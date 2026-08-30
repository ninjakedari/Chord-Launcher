import { useState } from 'react';
import {
  DuplicateStrategy,
  ImportAnalysis,
  ImportMode,
  ShortcutConflictStrategy,
  ValidationError,
} from '../../types/backup';
import { formatShortcut } from '../../types/chord';
import './ImportExportModal.css';

interface ImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;

  // Analysis or error state
  validationError: ValidationError | null;
  importAnalysis: ImportAnalysis | null;

  // Final submit handler
  onConfirmImport: (options: {
    mode: ImportMode;
    duplicateStrategy: DuplicateStrategy;
    shortcutConflictStrategy: ShortcutConflictStrategy;
  }) => Promise<void>;

  // Success summary state (if completed)
  importResultSummary: {
    title: string;
    message: string;
    details: string[];
    backupPath?: string;
  } | null;
}

export function ImportExportModal({
  isOpen,
  onClose,
  validationError,
  importAnalysis,
  onConfirmImport,
  importResultSummary,
}: ImportExportModalProps) {
  const [importMode, setImportMode] = useState<ImportMode>('add');
  const [duplicateStrategy, setDuplicateStrategy] = useState<DuplicateStrategy>('skip');
  const [shortcutConflictStrategy, setShortcutConflictStrategy] =
    useState<ShortcutConflictStrategy>('keep_existing');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setIsSubmitting(true);
    try {
      await onConfirmImport({
        mode: importMode,
        duplicateStrategy,
        shortcutConflictStrategy,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <h3>
            {importResultSummary
              ? 'Import Complete'
              : validationError
              ? 'Import Error'
              : 'Import Chord Library'}
          </h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ×
          </button>
        </header>

        <div className="modal-body">
          {/* 1. Validation Error Display */}
          {validationError && (
            <div className="modal-section error-section">
              <div className="error-badge">⚠️ Validation Failed</div>
              <p className="error-message">{validationError.error}</p>
              {validationError.details && validationError.details.length > 0 && (
                <ul className="error-details-list">
                  {validationError.details.map((detail, idx) => (
                    <li key={idx}>{detail}</li>
                  ))}
                </ul>
              )}
              <p className="error-note">
                Your current chord library remains untouched. No data was modified.
              </p>
            </div>
          )}

          {/* 2. Success Result Summary Display */}
          {importResultSummary && (
            <div className="modal-section success-section">
              <div className="success-badge">✓ {importResultSummary.title}</div>
              <p className="success-message">{importResultSummary.message}</p>
              <ul className="success-details-list">
                {importResultSummary.details.map((detail, idx) => (
                  <li key={idx}>{detail}</li>
                ))}
              </ul>
              {importResultSummary.backupPath && (
                <div className="backup-notice">
                  📁 Safety backup saved to:
                  <code>{importResultSummary.backupPath}</code>
                </div>
              )}
            </div>
          )}

          {/* 3. Import Options & Analysis Review */}
          {!validationError && !importResultSummary && importAnalysis && (
            <div className="modal-section options-section">
              <div className="analysis-summary-box">
                <div className="summary-stat">
                  <span className="stat-value">{importAnalysis.totalInBackup}</span>
                  <span className="stat-label">Chords Found</span>
                </div>
                <div className="summary-stat">
                  <span className="stat-value">{importAnalysis.newChords.length}</span>
                  <span className="stat-label">New Chords</span>
                </div>
                <div className="summary-stat">
                  <span className="stat-value">{importAnalysis.exactDuplicates.length}</span>
                  <span className="stat-label">Duplicates</span>
                </div>
                {importAnalysis.shortcutConflicts.length > 0 && (
                  <div className="summary-stat warning">
                    <span className="stat-value">{importAnalysis.shortcutConflicts.length}</span>
                    <span className="stat-label">Shortcut Conflicts</span>
                  </div>
                )}
              </div>

              {/* Mode Selection */}
              <div className="form-group">
                <label className="group-label">Import Mode:</label>
                <div className="radio-option">
                  <label>
                    <input
                      type="radio"
                      name="importMode"
                      value="add"
                      checked={importMode === 'add'}
                      onChange={() => setImportMode('add')}
                    />
                    <strong>Add to existing chords (Recommended)</strong>
                  </label>
                  <p className="option-desc">
                    Keep your current library and add new chords from the backup.
                  </p>
                </div>

                <div className="radio-option">
                  <label>
                    <input
                      type="radio"
                      name="importMode"
                      value="replace"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    <strong className="danger-text">Replace existing chords</strong>
                  </label>
                  <p className="option-desc danger-desc">
                    Erase current chords and replace with the imported library. An automatic safety
                    backup of your current library will be created first.
                  </p>
                </div>
              </div>

              {/* Options for Duplicate Resolution (when mode === 'add') */}
              {importMode === 'add' && importAnalysis.exactDuplicates.length > 0 && (
                <div className="form-group sub-group">
                  <label className="group-label">
                    Duplicate Handling ({importAnalysis.exactDuplicates.length} duplicate
                    {importAnalysis.exactDuplicates.length === 1 ? '' : 's'}):
                  </label>
                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="duplicateStrategy"
                        value="skip"
                        checked={duplicateStrategy === 'skip'}
                        onChange={() => setDuplicateStrategy('skip')}
                      />
                      Skip duplicates (Safest)
                    </label>
                  </div>
                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="duplicateStrategy"
                        value="replace"
                        checked={duplicateStrategy === 'replace'}
                        onChange={() => setDuplicateStrategy('replace')}
                      />
                      Replace existing chords with imported versions
                    </label>
                  </div>
                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="duplicateStrategy"
                        value="keep_both"
                        checked={duplicateStrategy === 'keep_both'}
                        onChange={() => setDuplicateStrategy('keep_both')}
                      />
                      Keep both (Assign new IDs to imported duplicates)
                    </label>
                  </div>
                </div>
              )}

              {/* Options for Shortcut Conflicts (when mode === 'add') */}
              {importMode === 'add' && importAnalysis.shortcutConflicts.length > 0 && (
                <div className="form-group sub-group conflict-group">
                  <label className="group-label warning-text">
                    Shortcut Conflict Resolution ({importAnalysis.shortcutConflicts.length} conflict
                    {importAnalysis.shortcutConflicts.length === 1 ? '' : 's'}):
                  </label>

                  <div className="conflict-list">
                    {importAnalysis.shortcutConflicts.slice(0, 3).map((conflict, idx) => (
                      <div key={idx} className="conflict-item">
                        <span className="conflict-key">
                          Shortcut <code>{formatShortcut(conflict.shortcut)}</code>
                        </span>
                        <div className="conflict-versus">
                          <span className="existing">Existing: "{conflict.existingChord.name}"</span>
                          <span className="vs">vs</span>
                          <span className="imported">Imported: "{conflict.importedChord.name}"</span>
                        </div>
                      </div>
                    ))}
                    {importAnalysis.shortcutConflicts.length > 3 && (
                      <p className="more-conflicts">
                        + {importAnalysis.shortcutConflicts.length - 3} more conflict(s)
                      </p>
                    )}
                  </div>

                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="shortcutConflictStrategy"
                        value="keep_existing"
                        checked={shortcutConflictStrategy === 'keep_existing'}
                        onChange={() => setShortcutConflictStrategy('keep_existing')}
                      />
                      Keep existing shortcuts (Import conflicting chords without shortcut)
                    </label>
                  </div>
                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="shortcutConflictStrategy"
                        value="use_imported"
                        checked={shortcutConflictStrategy === 'use_imported'}
                        onChange={() => setShortcutConflictStrategy('use_imported')}
                      />
                      Use imported shortcuts (Reassign shortcuts to imported chords)
                    </label>
                  </div>
                  <div className="radio-option">
                    <label>
                      <input
                        type="radio"
                        name="shortcutConflictStrategy"
                        value="skip_imported"
                        checked={shortcutConflictStrategy === 'skip_imported'}
                        onChange={() => setShortcutConflictStrategy('skip_imported')}
                      />
                      Skip importing conflicting chords
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="modal-footer">
          {importResultSummary || validationError ? (
            <button type="button" className="btn primary" onClick={onClose}>
              Done
            </button>
          ) : (
            <>
              <button type="button" className="btn secondary" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn ${importMode === 'replace' ? 'danger' : 'primary'}`}
                onClick={handleConfirm}
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? 'Importing...'
                  : importMode === 'replace'
                  ? 'Replace Library'
                  : 'Import Chords'}
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
