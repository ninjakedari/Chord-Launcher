import { useCallback, useEffect, useState } from 'react';
import { Chord } from '../types/chord';

const FALLBACK_KEY = 'chord-launcher-fallback';

async function loadFromStorage(): Promise<Chord[]> {
  if (window.chordStorage) {
    return window.chordStorage.load();
  }

  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    return raw ? (JSON.parse(raw) as Chord[]) : [];
  } catch {
    return [];
  }
}

async function saveToStorage(chords: Chord[]): Promise<void> {
  if (window.chordStorage) {
    await window.chordStorage.save(chords);
    return;
  }

  localStorage.setItem(FALLBACK_KEY, JSON.stringify(chords));
}

export function useChordStorage() {
  const [chords, setChords] = useState<Chord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void loadFromStorage().then((data) => {
      setChords(data);
      setLoaded(true);
    });
  }, []);

  const persist = useCallback(async (next: Chord[]) => {
    setChords(next);
    await saveToStorage(next);
  }, []);

  const saveChord = useCallback(
    async (chord: Chord) => {
      const next = [...chords.filter((c) => c.id !== chord.id), chord].sort((a, b) =>
        a.shortcut.localeCompare(b.shortcut),
      );
      await persist(next);
    },
    [chords, persist],
  );

  const deleteChord = useCallback(
    async (id: string) => {
      await persist(chords.filter((c) => c.id !== id));
    },
    [chords, persist],
  );

  const removeByShortcut = useCallback(
    async (shortcut: string) => {
      await persist(chords.filter((c) => c.shortcut !== shortcut));
    },
    [chords, persist],
  );

  return { chords, loaded, saveChord, deleteChord, removeByShortcut };
}
