import { useCallback, useEffect, useRef } from 'react';
import { Chord, Shortcut, normalizeShortcut } from '../types/chord';
import { InputMode } from '../types/inputMode';
import { getPianoNoteForKey } from '../keyboard/keyboardMapping';

interface UseKeyboardShortcutsOptions {
  inputMode: InputMode;
  savedChords: Chord[];
  onPlayChord: (chord: Chord) => void;
  onStopChord: (chord: Chord) => void;
  onPlayPianoNote: (note: number) => void;
  onStopPianoNote: (note: number) => void;
  isInputFocused: () => boolean;
}

function matchesShortcut(
  shortcut: Shortcut,
  heldKeys: Set<string>,
  ctrlPressed: boolean,
  shiftPressed: boolean,
  altPressed: boolean,
): boolean {
  if (shortcut.keys.length === 0 && !shortcut.ctrl && !shortcut.shift && !shortcut.alt) {
    return false;
  }

  if (Boolean(shortcut.ctrl) !== ctrlPressed) return false;
  if (Boolean(shortcut.shift) !== shiftPressed) return false;
  if (Boolean(shortcut.alt) !== altPressed) return false;

  if (shortcut.keys.length !== heldKeys.size) return false;

  for (const key of shortcut.keys) {
    if (!heldKeys.has(key)) return false;
  }

  return true;
}

export function useKeyboardShortcuts({
  inputMode,
  savedChords,
  onPlayChord,
  onStopChord,
  onPlayPianoNote,
  onStopPianoNote,
  isInputFocused,
}: UseKeyboardShortcutsOptions) {
  const activeChordRef = useRef<Chord | null>(null);
  const activePianoKeysRef = useRef<Set<number>>(new Set());
  const heldKeysRef = useRef<Set<string>>(new Set());

  const stopActiveChord = useCallback(() => {
    if (activeChordRef.current) {
      onStopChord(activeChordRef.current);
      activeChordRef.current = null;
    }
  }, [onStopChord]);

  const stopAllPianoKeys = useCallback(() => {
    for (const note of activePianoKeysRef.current) {
      onStopPianoNote(note);
    }
    activePianoKeysRef.current.clear();
  }, [onStopPianoNote]);

  const clearAllStates = useCallback(() => {
    stopActiveChord();
    stopAllPianoKeys();
    heldKeysRef.current.clear();
  }, [stopActiveChord, stopAllPianoKeys]);

  // Safely clean up all active sounds and key states when mode changes
  useEffect(() => {
    clearAllStates();
  }, [inputMode, clearAllStates]);

  const handlePianoKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isModifier = ['control', 'shift', 'alt', 'meta'].includes(key);

      if (!isModifier) {
        heldKeysRef.current.add(key);
      }

      const ctrlPressed = event.ctrlKey;
      const altPressed = event.altKey;

      if (!ctrlPressed && !altPressed && !event.repeat && !isModifier) {
        const pianoNote = getPianoNoteForKey(key);
        if (pianoNote !== null && !activePianoKeysRef.current.has(pianoNote)) {
          event.preventDefault();
          activePianoKeysRef.current.add(pianoNote);
          onPlayPianoNote(pianoNote);
        }
      }
    },
    [onPlayPianoNote],
  );

  const handlePianoKeyUp = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isModifier = ['control', 'shift', 'alt', 'meta'].includes(key);

      if (!isModifier) {
        heldKeysRef.current.delete(key);
        const pianoNote = getPianoNoteForKey(key);
        if (pianoNote !== null && activePianoKeysRef.current.has(pianoNote)) {
          event.preventDefault();
          activePianoKeysRef.current.delete(pianoNote);
          onStopPianoNote(pianoNote);
        }
      }
    },
    [onStopPianoNote],
  );

  const handleChordKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isModifier = ['control', 'shift', 'alt', 'meta'].includes(key);

      if (!isModifier) {
        heldKeysRef.current.add(key);
      }

      const ctrlPressed = event.ctrlKey;
      const shiftPressed = event.shiftKey;
      const altPressed = event.altKey;

      // Find matching chord shortcut
      let matchedChord: Chord | undefined;
      for (const chord of savedChords) {
        const norm = normalizeShortcut(chord.shortcut);
        if (matchesShortcut(norm, heldKeysRef.current, ctrlPressed, shiftPressed, altPressed)) {
          matchedChord = chord;
          break;
        }
      }

      if (matchedChord) {
        event.preventDefault();

        // If key repeat event for same active chord, do nothing
        if (event.repeat && activeChordRef.current?.id === matchedChord.id) {
          return;
        }

        if (activeChordRef.current && activeChordRef.current.id !== matchedChord.id) {
          stopActiveChord();
        }

        if (!activeChordRef.current || activeChordRef.current.id !== matchedChord.id) {
          activeChordRef.current = matchedChord;
          onPlayChord(matchedChord);
        }
      }
      // Strictly chord shortcuts in chord mode - no piano note trigger!
    },
    [savedChords, onPlayChord, stopActiveChord],
  );

  const handleChordKeyUp = useCallback(
    (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const isModifier = ['control', 'shift', 'alt', 'meta'].includes(key);

      if (!isModifier) {
        heldKeysRef.current.delete(key);
      }

      const ctrlPressed = event.ctrlKey;
      const shiftPressed = event.shiftKey;
      const altPressed = event.altKey;

      if (activeChordRef.current) {
        const norm = normalizeShortcut(activeChordRef.current.shortcut);
        const stillMatches = matchesShortcut(
          norm,
          heldKeysRef.current,
          ctrlPressed,
          shiftPressed,
          altPressed,
        );
        if (!stillMatches) {
          event.preventDefault();
          stopActiveChord();
        }
      }
    },
    [stopActiveChord],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (isInputFocused()) return;

      if (inputMode === 'piano') {
        handlePianoKeyDown(event);
        return;
      }

      if (inputMode === 'chord') {
        handleChordKeyDown(event);
        return;
      }
    },
    [inputMode, isInputFocused, handlePianoKeyDown, handleChordKeyDown],
  );

  const handleKeyUp = useCallback(
    (event: KeyboardEvent) => {
      if (isInputFocused()) {
        clearAllStates();
        return;
      }

      if (inputMode === 'piano') {
        handlePianoKeyUp(event);
        return;
      }

      if (inputMode === 'chord') {
        handleChordKeyUp(event);
        return;
      }
    },
    [inputMode, isInputFocused, clearAllStates, handlePianoKeyUp, handleChordKeyUp],
  );

  const handleWindowBlur = useCallback(() => {
    clearAllStates();
  }, [clearAllStates]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [handleKeyDown, handleKeyUp, handleWindowBlur]);
}
