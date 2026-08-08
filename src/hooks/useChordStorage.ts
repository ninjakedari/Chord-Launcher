import { useCallback, useEffect, useState } from 'react';
import { Chord, Shortcut, normalizeShortcut } from '../types/chord';

const FALLBACK_KEY = 'chord-launcher-fallback';

async function loadFromStorage(): Promise<Chord[]> {
  let rawData: any[] = [];
  if (window.chordStorage) {
    rawData = await window.chordStorage.load();
  } else {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      rawData = raw ? (JSON.parse(raw) as any[]) : [];
    } catch {
      rawData = [];
    }
  }

  return rawData.map((item) => ({
    id: String(item.id),
    name: String(item.name || ''),
    notes: Array.isArray(item.notes) ? item.notes : [],
    shortcut: normalizeShortcut(item.shortcut),
  }));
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
      const next = [...chords.filter((c) => c.id !== chord.id), chord];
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
    async (shortcut: Shortcut | string) => {
      const targetNorm = normalizeShortcut(shortcut);
      await persist(
        chords.filter((c) => {
          const norm = normalizeShortcut(c.shortcut);
          return !(
            norm.ctrl === targetNorm.ctrl &&
            norm.shift === targetNorm.shift &&
            norm.alt === targetNorm.alt &&
            norm.keys.length === targetNorm.keys.length &&
            norm.keys.every((k, idx) => k === targetNorm.keys[idx])
          );
        }),
      );
    },
    [chords, persist],
  );

  return { chords, loaded, saveChord, deleteChord, removeByShortcut };
}

