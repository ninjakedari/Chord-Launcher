import { useMemo } from 'react';
import { Chord } from '../../types/chord';
import { getCurrentlyPlayingChord } from '../../chords/chordDetector';
import './ChordDisplay.css';

interface ChordDisplayProps {
  playingNotes: number[];
  activeChordId: string | null;
  savedChords: Chord[];
}

export function ChordDisplay({ playingNotes, activeChordId, savedChords }: ChordDisplayProps) {
  const currentlyPlaying = useMemo(
    () => getCurrentlyPlayingChord(playingNotes, activeChordId, savedChords),
    [playingNotes, activeChordId, savedChords],
  );

  const isActive = currentlyPlaying.notes.length > 0;

  return (
    <section className="chord-display-container" aria-live="polite">
      <div className="chord-display-header">CURRENTLY PLAYING</div>
      <div className={`chord-display-card ${isActive ? 'active' : 'idle'}`}>
        <h2 className="chord-display-title">{currentlyPlaying.name}</h2>
        {isActive && currentlyPlaying.labels.length > 0 && (
          <div className="chord-display-notes">
            {currentlyPlaying.labels.map((label, idx) => (
              <span key={`${label}-${idx}`} className="chord-display-note-pill">
                {label}
              </span>
            ))}
          </div>
        )}
        {currentlyPlaying.shortcutText && (
          <div className="chord-display-shortcut">{currentlyPlaying.shortcutText}</div>
        )}
      </div>
    </section>
  );
}
