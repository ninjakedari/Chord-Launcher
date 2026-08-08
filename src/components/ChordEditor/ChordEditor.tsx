import { useEffect, useState } from 'react';
import { detectChord } from '../../chords/chordDetector';
import { notesToLabels, uniqueNotes } from '../../types/note';
import { Shortcut, formatShortcut, isShortcutEmpty, normalizeShortcut } from '../../types/chord';
import './ChordEditor.css';

interface ChordEditorProps {
  selectedNotes: number[];
  customName: string;
  shortcut: Shortcut;
  onCustomNameChange: (name: string) => void;
  onShortcutChange: (shortcut: Shortcut) => void;
  onSave: () => void;
  onClear: () => void;
}

export function ChordEditor({
  selectedNotes,
  customName,
  shortcut,
  onCustomNameChange,
  onShortcutChange,
  onSave,
  onClear,
}: ChordEditorProps) {
  const notes = uniqueNotes(selectedNotes);
  const detected = detectChord(notes);
  const displayName = customName.trim() || detected.name;
  const noteLabels = notesToLabels(notes);

  const [isRecording, setIsRecording] = useState(false);
  const [tempShortcut, setTempShortcut] = useState<Shortcut>(shortcut);

  useEffect(() => {
    if (!isRecording) {
      setTempShortcut(shortcut);
    }
  }, [shortcut, isRecording]);

  const handleStartRecording = () => {
    setIsRecording(true);
    setTempShortcut({ keys: [] });
  };

  const handleStopRecording = () => {
    setIsRecording(false);
    onShortcutChange(normalizeShortcut(tempShortcut));
  };

  const handleCancelRecording = () => {
    setIsRecording(false);
    setTempShortcut(shortcut);
  };

  const handleClearShortcut = () => {
    setIsRecording(false);
    const empty = { keys: [] };
    setTempShortcut(empty);
    onShortcutChange(empty);
  };

  // Keyboard capture for recording shortcut
  useEffect(() => {
    if (!isRecording) return;

    const heldKeys = new Set<string>();

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        handleCancelRecording();
        return;
      }

      const lower = e.key.toLowerCase();
      const isModifier = ['control', 'shift', 'alt', 'meta'].includes(lower);

      if (!isModifier) {
        heldKeys.add(lower);
      }

      const next: Shortcut = {
        keys: Array.from(heldKeys),
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey,
      };

      setTempShortcut(normalizeShortcut(next));
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const lower = e.key.toLowerCase();
      heldKeys.delete(lower);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, [isRecording]);

  const currentShortcutDisplay = isRecording
    ? formatShortcut(tempShortcut)
    : formatShortcut(shortcut);

  return (
    <section className="chord-editor">
      <h2 className="section-title">Current Chord</h2>

      <div className="chord-editor-grid">
        <label className="field name-field">
          <span>Chord Name</span>
          <input
            type="text"
            value={customName}
            placeholder={detected.name}
            onChange={(e) => onCustomNameChange(e.target.value)}
          />
        </label>

        <div className="field shortcut-field">
          <span>Shortcut</span>
          <div className="shortcut-controls">
            <div className={`shortcut-badge ${isRecording ? 'recording' : ''}`}>
              {isRecording ? (
                currentShortcutDisplay ? (
                  currentShortcutDisplay
                ) : (
                  <span className="recording-prompt">Press keys…</span>
                )
              ) : (
                currentShortcutDisplay || <span className="empty-prompt">None</span>
              )}
            </div>

            {isRecording ? (
              <div className="shortcut-btn-group">
                <button
                  type="button"
                  className="btn secondary tiny primary-accent"
                  onClick={handleStopRecording}
                >
                  Done
                </button>
                <button type="button" className="btn secondary tiny" onClick={handleCancelRecording}>
                  Cancel
                </button>
              </div>
            ) : (
              <div className="shortcut-btn-group">
                <button type="button" className="btn secondary tiny" onClick={handleStartRecording}>
                  Change Shortcut
                </button>
                {!isShortcutEmpty(shortcut) && (
                  <button type="button" className="btn secondary tiny" onClick={handleClearShortcut}>
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="current-chord-display">
        <div className="current-chord-name">{displayName}</div>
        <div className="current-chord-notes">
          {noteLabels.length > 0 ? noteLabels.join('  ') : 'Select notes on the piano'}
        </div>
        {!detected.recognized && notes.length > 1 && !customName.trim() && (
          <div className="current-chord-hint">Unrecognized combination — you can rename it manually.</div>
        )}
      </div>

      <div className="chord-editor-actions">
        <button type="button" className="btn primary" onClick={onSave} disabled={notes.length === 0}>
          Save Chord
        </button>
        <button type="button" className="btn secondary" onClick={onClear} disabled={notes.length === 0}>
          Clear Notes
        </button>
      </div>
    </section>
  );
}
