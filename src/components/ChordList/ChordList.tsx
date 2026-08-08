import { Chord } from '../../types/chord';
import { ChordCard } from '../ChordCard/ChordCard';
import './ChordList.css';

interface ChordListProps {
  chords: Chord[];
  activeChordId: string | null;
  onPlay: (chord: Chord) => void;
  onStop: (chord: Chord) => void;
  onEdit: (chord: Chord) => void;
  onDelete: (id: string) => void;
}

export function ChordList({ chords, activeChordId, onPlay, onStop, onEdit, onDelete }: ChordListProps) {
  return (
    <section className="chord-list">
      <h2 className="section-title">Saved Chords</h2>
      {chords.length === 0 ? (
        <p className="chord-list-empty">No saved chords yet. Build a chord below and assign a shortcut.</p>
      ) : (
        <div className="chord-list-grid">
          {chords.map((chord) => (
            <ChordCard
              key={chord.id}
              chord={chord}
              isActive={activeChordId === chord.id}
              onPlay={onPlay}
              onStop={onStop}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
