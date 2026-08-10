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
  onToggleFavorite: (id: string) => void;
}

export function ChordCard({
  chord,
  isActive,
  onPlay,
  onStop,
  onEdit,
  onDelete,
  onToggleFavorite,
}: ChordCardProps) {
  const noteLabels = notesToLabels(chord.notes);
  const shortcutDisplay = formatShortcut(chord.shortcut);

  return (
    <article
      className={`chord-card ${isActive ? 'active' : ''}`}
      onPointerDown={() => onPlay(chord)}
      onPointerUp={() => onStop(chord)}
      onPointerLeave={() => onStop(chord)}
    >
      <div className="chord-card-header">
        <h3 className="chord-card-name" title={chord.name}>
          {chord.name}
        </h3>
        <button
          type="button"
          className={`chord-card-star-btn ${chord.favorite ? 'is-favorite' : ''}`}
          aria-label={chord.favorite ? 'Unmark favorite' : 'Mark favorite'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(chord.id);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          {chord.favorite ? '★' : '☆'}
        </button>
      </div>

      <div className="chord-card-notes">{noteLabels.join('  ')}</div>

      <div className="chord-card-shortcut">{shortcutDisplay || 'No Key'}</div>

      <div className="chord-card-actions">
        <button
          type="button"
          className="btn tiny"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(chord);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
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
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
