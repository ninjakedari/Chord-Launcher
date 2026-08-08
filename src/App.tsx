import { useCallback, useState } from 'react';
import { Chord, Shortcut, createChordId, formatShortcut, isShortcutEmpty, normalizeShortcut } from './types/chord';
import { InputMode } from './types/inputMode';
import { detectChord } from './chords/chordDetector';
import { uniqueNotes } from './types/note';
import { useAudio } from './hooks/useAudio';
import { useChordStorage } from './hooks/useChordStorage';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { confirmShortcutOverride, findChordByShortcut } from './keyboard/shortcutManager';
import { ChordList } from './components/ChordList/ChordList';
import { ChordEditor } from './components/ChordEditor/ChordEditor';
import { Piano } from './components/Piano/Piano';
import { InstrumentSelector } from './components/InstrumentSelector/InstrumentSelector';
import { InputModeSwitch } from './components/InputModeSwitch/InputModeSwitch';
import './App.css';

export default function App() {
  const { chords, loaded, saveChord, deleteChord, removeByShortcut } = useChordStorage();
  const { instrument, setInstrument, playNote, stopNote, playChord, stopChord, init } = useAudio();

  const [inputMode, setInputMode] = useState<InputMode>('piano');
  const [selectedNotes, setSelectedNotes] = useState<number[]>([]);
  const [customName, setCustomName] = useState('');
  const [shortcut, setShortcut] = useState<Shortcut>({ keys: [] });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [playingNotes, setPlayingNotes] = useState<number[]>([]);
  const [activeChordId, setActiveChordId] = useState<string | null>(null);

  const isInputFocused = useCallback(() => {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || (el as HTMLElement).isContentEditable;
  }, []);

  const trackPlaying = useCallback((notes: number[], active: boolean) => {
    setPlayingNotes((prev) => {
      if (active) {
        return uniqueNotes([...prev, ...notes]);
      }
      const remove = new Set(notes);
      return prev.filter((n) => !remove.has(n));
    });
  }, []);

  const handlePianoKeyDown = useCallback(
    async (note: number) => {
      await init();
      trackPlaying([note], true);
      await playNote(note);
    },
    [init, playNote, trackPlaying],
  );

  const handlePianoKeyUp = useCallback(
    async (note: number) => {
      trackPlaying([note], false);
      await stopNote(note);
    },
    [stopNote, trackPlaying],
  );

  const handleToggleSelect = useCallback((note: number) => {
    setSelectedNotes((prev) => {
      if (prev.includes(note)) {
        return prev.filter((n) => n !== note);
      }
      return uniqueNotes([...prev, note]);
    });
  }, []);

  const handlePlaySavedChord = useCallback(
    async (chord: Chord) => {
      await init();
      setActiveChordId(chord.id);
      trackPlaying(chord.notes, true);
      await playChord(chord.notes);
    },
    [init, playChord, trackPlaying],
  );

  const handleStopSavedChord = useCallback(
    async (chord: Chord) => {
      setActiveChordId(null);
      trackPlaying(chord.notes, false);
      await stopChord(chord.notes);
    },
    [stopChord, trackPlaying],
  );

  useKeyboardShortcuts({
    inputMode,
    savedChords: chords,
    onPlayChord: (chord) => void handlePlaySavedChord(chord),
    onStopChord: (chord) => void handleStopSavedChord(chord),
    onPlayPianoNote: (note) => void handlePianoKeyDown(note),
    onStopPianoNote: (note) => void handlePianoKeyUp(note),
    isInputFocused,
  });

  const handleClear = () => {
    setSelectedNotes([]);
    setCustomName('');
    setShortcut({ keys: [] });
    setEditingId(null);
  };

  const handleEdit = (chord: Chord) => {
    setSelectedNotes(chord.notes);
    setCustomName(chord.name);
    setShortcut(chord.shortcut);
    setEditingId(chord.id);
  };

  const handleSave = async () => {
    const notes = uniqueNotes(selectedNotes);
    if (notes.length === 0) return;

    const normShortcut = normalizeShortcut(shortcut);

    if (isShortcutEmpty(normShortcut)) {
      window.alert('Assign a keyboard shortcut before saving.');
      return;
    }

    const existing = findChordByShortcut(chords, normShortcut);
    if (existing && existing.id !== editingId) {
      const confirmed = confirmShortcutOverride(existing, normShortcut);
      if (!confirmed) return;
      await removeByShortcut(existing.shortcut);
    }

    const detected = detectChord(notes);
    const chord: Chord = {
      id: editingId ?? createChordId(),
      name: customName.trim() || detected.name,
      shortcut: normShortcut,
      notes,
    };

    await saveChord(chord);
    handleClear();
  };

  const handleDelete = async (id: string) => {
    const chord = chords.find((c) => c.id === id);
    if (!chord) return;
    const shortcutStr = formatShortcut(chord.shortcut);
    const confirmed = window.confirm(`Delete "${chord.name}" (${shortcutStr})?`);
    if (!confirmed) return;
    await deleteChord(id);
    if (editingId === id) handleClear();
  };

  if (!loaded) {
    return (
      <div className="app loading">
        <p>Loading chords…</p>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Chord Launcher</h1>
        <p className="app-subtitle">Build chords on the piano, save them to keys, and play instantly.</p>
        <div className="header-controls">
          <InstrumentSelector currentInstrument={instrument} onSelectInstrument={setInstrument} />
          <InputModeSwitch mode={inputMode} onModeChange={setInputMode} />
        </div>
      </header>

      <main className="app-main">
        <ChordList
          chords={chords}
          activeChordId={activeChordId}
          onPlay={(chord) => void handlePlaySavedChord(chord)}
          onStop={(chord) => void handleStopSavedChord(chord)}
          onEdit={handleEdit}
          onDelete={(id) => void handleDelete(id)}
        />

        <ChordEditor
          selectedNotes={selectedNotes}
          customName={customName}
          shortcut={shortcut}
          onCustomNameChange={setCustomName}
          onShortcutChange={setShortcut}
          onSave={() => void handleSave()}
          onClear={handleClear}
        />

        <Piano
          selectedNotes={selectedNotes}
          playingNotes={playingNotes}
          onKeyDown={(note) => void handlePianoKeyDown(note)}
          onKeyUp={(note) => void handlePianoKeyUp(note)}
          onToggleSelect={handleToggleSelect}
        />
      </main>
    </div>
  );
}
