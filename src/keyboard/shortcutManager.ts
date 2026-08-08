import { Chord } from '../types/chord';
import { normalizeShortcut } from './keyboardMapping';

export function findChordByShortcut(chords: Chord[], key: string): Chord | undefined {
  const shortcut = normalizeShortcut(key);
  return chords.find((chord) => chord.shortcut === shortcut);
}

export function isShortcutTaken(chords: Chord[], shortcut: string, excludeId?: string): boolean {
  const normalized = normalizeShortcut(shortcut);
  return chords.some((chord) => chord.shortcut === normalized && chord.id !== excludeId);
}

export function confirmShortcutOverride(existing: Chord): boolean {
  return window.confirm(
    `Shortcut "${existing.shortcut.toUpperCase()}" is already assigned to "${existing.name}". Replace it?`,
  );
}
