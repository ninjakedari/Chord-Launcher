import { useCallback, useEffect, useState } from 'react';
import { Chord, Shortcut, normalizeShortcut } from '../types/chord';
import {
  QUALITY_CATEGORIES,
  ROOT_NOTES,
  deriveQuality,
  deriveRoot,
} from '../chords/chordClassifier';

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

  return rawData.map((item) => {
    const name = String(item.name || '');
    const notes: number[] = Array.isArray(item.notes) ? item.notes : [];
    const root =
      item.root && ROOT_NOTES.includes(item.root)
        ? item.root
        : deriveRoot(notes, name);
    const quality =
      item.quality && QUALITY_CATEGORIES.includes(item.quality)
        ? item.quality
        : deriveQuality(notes, name);
    const favorite = Boolean(item.favorite);
    const lastUsedAt =
      typeof item.lastUsedAt === 'number' ? item.lastUsedAt : undefined;

    return {
      id: String(item.id),
      name,
      notes,
      shortcut: normalizeShortcut(item.shortcut),
      root,
      quality,
      favorite,
      lastUsedAt,
    };
  });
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
    async (chord: Partial<Chord> & { id: string; name: string; notes: number[]; shortcut: Shortcut }) => {
      const existing = chords.find((c) => c.id === chord.id);
      const root = chord.root ?? deriveRoot(chord.notes, chord.name);
      const quality = chord.quality ?? deriveQuality(chord.notes, chord.name);
      const favorite = chord.favorite ?? existing?.favorite ?? false;
      const lastUsedAt = chord.lastUsedAt ?? existing?.lastUsedAt;

      const updatedChord: Chord = {
        ...chord,
        root,
        quality,
        favorite,
        lastUsedAt,
      };

      const next = [...chords.filter((c) => c.id !== chord.id), updatedChord];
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

  const toggleFavorite = useCallback(
    async (id: string) => {
      const next = chords.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c));
      await persist(next);
    },
    [chords, persist],
  );

  const markLastUsed = useCallback(
    async (id: string) => {
      const next = chords.map((c) => (c.id === id ? { ...c, lastUsedAt: Date.now() } : c));
      await persist(next);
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

  const replaceLibrary = useCallback(
    async (nextChords: Chord[]) => {
      await persist(nextChords);
    },
    [persist],
  );

  return {
    chords,
    loaded,
    saveChord,
    deleteChord,
    toggleFavorite,
    markLastUsed,
    removeByShortcut,
    replaceLibrary,
  };
}
