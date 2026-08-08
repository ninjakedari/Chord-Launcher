import { Chord, formatShortcut } from '../../types/chord';
import { notesToLabels } from '../../types/note';
import './ChordCard.css';

interface ChordCardProps {
  chord: Chord;
  isActive: boolean;
  onPlay: (chord: Chord) => void;
  onStop: (chord: Chord) => void;
  onEdit: (chord: Chord) => void;
  onDelete: (id: string) => void;
}

export function ChordCard({ chord, isActive, onPlay, onStop, onEdit, onDelete }: ChordCardProps) {
  const noteLabels = notesToLabels(chord.notes);
  const shortcutDisplay = formatShortcut(chord.shortcut);

  return (
    <article
      className={`chord-card ${isActive ? 'active' : ''}`}
      onPointerDown={() => onPlay(chord)}
      onPointerUp={() => onStop(chord)}
      onPointerLeave={() => onStop(chord)}
    >
      <div className="chord-card-shortcut">{shortcutDisplay || 'No Key'}</div>
      <div className="chord-card-name">{chord.name}</div>
      <div className="chord-card-notes">{noteLabels.join('  ')}</div>
      <div className="chord-card-actions">
        <button
          type="button"
          className="btn tiny"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(chord);
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className="btn tiny danger"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(chord.id);
          }}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
