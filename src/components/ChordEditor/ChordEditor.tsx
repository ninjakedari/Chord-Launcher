import { detectChord } from '../../chords/chordDetector';
import { notesToLabels, uniqueNotes } from '../../types/note';
import { isValidShortcutKey, normalizeShortcut } from '../../keyboard/keyboardMapping';
import './ChordEditor.css';

interface ChordEditorProps {
  selectedNotes: number[];
  customName: string;
  shortcut: string;
  onCustomNameChange: (name: string) => void;
  onShortcutChange: (shortcut: string) => void;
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

  const handleShortcutKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    if (event.repeat) return;
    const key = event.key;
    if (key === 'Backspace' || key === 'Delete') {
      onShortcutChange('');
      return;
    }
    if (key.length === 1 && isValidShortcutKey(key)) {
      onShortcutChange(normalizeShortcut(key));
    }
  };

  return (
    <section className="chord-editor">
      <h2 className="section-title">Current Chord</h2>

      <div className="chord-editor-grid">
        <label className="field">
          <span>Name</span>
          <input
            type="text"
            value={customName}
            placeholder={detected.name}
            onChange={(e) => onCustomNameChange(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Shortcut</span>
          <input
            type="text"
            readOnly
            value={shortcut.toUpperCase()}
            placeholder="Press a key"
            onKeyDown={handleShortcutKeyDown}
            onFocus={(e) => e.target.select()}
          />
        </label>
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
          Clear
        </button>
      </div>
    </section>
  );
}
