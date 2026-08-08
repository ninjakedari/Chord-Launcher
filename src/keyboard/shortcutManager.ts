import { Chord, Shortcut, areShortcutsEqual, formatShortcut } from '../types/chord';

export function findChordByShortcut(chords: Chord[], shortcut: Shortcut | string): Chord | undefined {
  return chords.find((chord) => areShortcutsEqual(chord.shortcut, shortcut));
}

export function isShortcutTaken(
  chords: Chord[],
  shortcut: Shortcut | string,
  excludeId?: string,
): boolean {
  return chords.some(
    (chord) => chord.id !== excludeId && areShortcutsEqual(chord.shortcut, shortcut),
  );
}

export function confirmShortcutOverride(existing: Chord, newShortcut: Shortcut | string): boolean {
  return window.confirm(
    `Shortcut "${formatShortcut(newShortcut)}" is already assigned to "${existing.name}". Replace it?`,
  );
}

