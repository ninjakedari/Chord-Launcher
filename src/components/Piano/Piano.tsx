import { isBlackKey, midiToLabel, PIANO_END, PIANO_START } from '../../types/note';
import { getKeyLabelForNote } from '../../keyboard/keyboardMapping';
import './Piano.css';

interface PianoProps {
  selectedNotes: number[];
  playingNotes: number[];
  onKeyDown: (note: number) => void;
  onKeyUp: (note: number) => void;
  onToggleSelect: (note: number) => void;
}

interface WhiteKeyLayout {
  midi: number;
  blackAfter: number | null;
}

function buildWhiteKeys(): WhiteKeyLayout[] {
  const keys: WhiteKeyLayout[] = [];
  for (let midi = PIANO_START; midi <= PIANO_END; midi++) {
    if (isBlackKey(midi)) continue;
    const blackAfter = (() => {
      const pc = ((midi % 12) + 12) % 12;
      if ([0, 2, 5, 7, 9].includes(pc)) {
        const black = midi + 1;
        return black <= PIANO_END ? black : null;
      }
      return null;
    })();
    keys.push({ midi, blackAfter });
  }
  return keys;
}

const WHITE_KEYS = buildWhiteKeys();

export function Piano({ selectedNotes, playingNotes, onKeyDown, onKeyUp, onToggleSelect }: PianoProps) {
  const isSelected = (midi: number) => selectedNotes.includes(midi);
  const isPlaying = (midi: number) => playingNotes.includes(midi);

  const handlePointerDown = (midi: number, event: React.PointerEvent) => {
    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    onKeyDown(midi);
  };

  const handlePointerUp = (midi: number, event: React.PointerEvent) => {
    event.preventDefault();
    onKeyUp(midi);
  };

  const handleClick = (midi: number, event: React.MouseEvent) => {
    if (event.detail === 1) {
      onToggleSelect(midi);
    }
  };

  const renderKey = (midi: number, type: 'white' | 'black') => {
    const label = midiToLabel(midi);
    const keyHint = getKeyLabelForNote(midi);
    const isCKey = midi % 12 === 0;

    const classes = [
      'piano-key',
      type,
      isSelected(midi) ? 'selected' : '',
      isPlaying(midi) ? 'playing' : '',
      isCKey ? 'c-key' : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        key={midi}
        type="button"
        className={classes}
        aria-label={`${label}${keyHint ? `, keyboard ${keyHint}` : ''}`}
        onPointerDown={(e) => handlePointerDown(midi, e)}
        onPointerUp={(e) => handlePointerUp(midi, e)}
        onPointerLeave={(e) => handlePointerUp(midi, e)}
        onClick={(e) => handleClick(midi, e)}
      >
        <span className={`piano-key-label ${isCKey ? 'octave-label' : ''}`}>
          {isCKey ? label : label.replace(/\d/, '')}
        </span>
        {keyHint && <span className="piano-key-hint">{keyHint}</span>}
      </button>
    );
  };

  return (
    <section className="piano-section">
      <div className="piano-header">
        <h2 className="section-title">Piano (C2 – C6)</h2>
        <div className="octave-indicators">
          <span className="octave-badge">C2</span>
          <span className="octave-badge">C3</span>
          <span className="octave-badge">C4</span>
          <span className="octave-badge">C5</span>
          <span className="octave-badge">C6</span>
        </div>
      </div>
      <div className="piano-wrapper">
        <div className="piano-white-row">
          {WHITE_KEYS.map(({ midi, blackAfter }) => (
            <div key={midi} className="piano-white-slot">
              {renderKey(midi, 'white')}
              {blackAfter !== null && (
                <div className="piano-black-slot">{renderKey(blackAfter, 'black')}</div>
              )}
            </div>
          ))}
        </div>
      </div>
      <p className="piano-help">
        Click keys to play and select notes for your chord. Hold physical keys to play; saved chord
        shortcuts take priority when assigned.
      </p>
    </section>
  );
}
