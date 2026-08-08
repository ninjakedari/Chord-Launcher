import { useCallback, useEffect, useRef } from 'react';
import { Chord } from '../types/chord';
import { findChordByShortcut } from '../keyboard/shortcutManager';
import { getPianoNoteForKey } from '../keyboard/keyboardMapping';

interface UseKeyboardShortcutsOptions {
  savedChords: Chord[];
  onPlayChord: (chord: Chord) => void;
  onStopChord: (chord: Chord) => void;
  onPlayPianoNote: (note: number) => void;
  onStopPianoNote: (note: number) => void;
  isInputFocused: () => boolean;
}

export function useKeyboardShortcuts({
  savedChords,
  onPlayChord,
  onStopChord,
  onPlayPianoNote,
  onStopPianoNote,
  isInputFocused,
}: UseKeyboardShortcutsOptions) {
  const activeChordRef = useRef<Chord | null>(null);
  const activePianoKeysRef = useRef<Set<number>>(new Set());

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (isInputFocused()) return;
      if (event.repeat) return;

      const key = event.key.toLowerCase();

      const chord = findChordByShortcut(savedChords, key);
      if (chord) {
        event.preventDefault();
        activeChordRef.current = chord;
        onPlayChord(chord);
        return;
      }

      const pianoNote = getPianoNoteForKey(key);
      if (pianoNote !== null && !activePianoKeysRef.current.has(pianoNote)) {
        event.preventDefault();
        activePianoKeysRef.current.add(pianoNote);
        onPlayPianoNote(pianoNote);
      }
    },
    [savedChords, onPlayChord, onPlayPianoNote, isInputFocused],
  );

  const handleKeyUp = useCallback(
    (event: KeyboardEvent) => {
      if (isInputFocused()) return;

      const key = event.key.toLowerCase();

      const activeChord = activeChordRef.current;
      if (activeChord && activeChord.shortcut === key) {
        event.preventDefault();
        onStopChord(activeChord);
        activeChordRef.current = null;
        return;
      }

      const pianoNote = getPianoNoteForKey(key);
      if (pianoNote !== null && activePianoKeysRef.current.has(pianoNote)) {
        event.preventDefault();
        activePianoKeysRef.current.delete(pianoNote);
        onStopPianoNote(pianoNote);
      }
    },
    [onStopChord, onStopPianoNote, isInputFocused],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [handleKeyDown, handleKeyUp]);
}
