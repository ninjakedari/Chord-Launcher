import type { ChordQualityCategory, RootNote } from '../chords/chordClassifier';

export type Shortcut = {
  keys: string[];
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
};

export type Chord = {
  id: string;
  name: string;
  shortcut: Shortcut;
  notes: number[];
  root: RootNote;
  quality: ChordQualityCategory;
  favorite: boolean;
  lastUsedAt?: number;
};

export function createChordId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeShortcut(shortcut: Shortcut | string | undefined | null): Shortcut {
  if (!shortcut) {
    return { keys: [] };
  }

  if (typeof shortcut === 'object') {
    const rawKeys = Array.isArray(shortcut.keys) ? shortcut.keys : [];
    const keys = Array.from(
      new Set(rawKeys.map((k) => k.trim().toLowerCase()).filter(Boolean)),
    ).sort();
    return {
      keys,
      ctrl: Boolean(shortcut.ctrl),
      shift: Boolean(shortcut.shift),
      alt: Boolean(shortcut.alt),
    };
  }

  // Parse legacy string format like "c+m", "ctrl+q", "q"
  const str = String(shortcut).trim().toLowerCase();
  if (!str) return { keys: [] };

  const parts = str.split(/\+|\s+/).map((p) => p.trim()).filter(Boolean);
  let ctrl = false;
  let shift = false;
  let alt = false;
  const keysSet = new Set<string>();

  for (const part of parts) {
    if (part === 'ctrl' || part === 'control') {
      ctrl = true;
    } else if (part === 'shift') {
      shift = true;
    } else if (part === 'alt') {
      alt = true;
    } else {
      keysSet.add(part);
    }
  }

  return {
    keys: Array.from(keysSet).sort(),
    ctrl,
    shift,
    alt,
  };
}

export function formatShortcut(shortcut: Shortcut | string | undefined | null): string {
  const norm = normalizeShortcut(shortcut);
  const parts: string[] = [];

  if (norm.ctrl) parts.push('Ctrl');
  if (norm.alt) parts.push('Alt');
  if (norm.shift) parts.push('Shift');

  for (const key of norm.keys) {
    if (key.length === 1) {
      parts.push(key.toUpperCase());
    } else {
      // Capitalize first letter of key name
      parts.push(key.charAt(0).toUpperCase() + key.slice(1));
    }
  }

  return parts.join(' + ');
}

export function isShortcutEmpty(shortcut: Shortcut | string | undefined | null): boolean {
  const norm = normalizeShortcut(shortcut);
  return norm.keys.length === 0 && !norm.ctrl && !norm.shift && !norm.alt;
}

export function areShortcutsEqual(
  s1: Shortcut | string | undefined | null,
  s2: Shortcut | string | undefined | null,
): boolean {
  const n1 = normalizeShortcut(s1);
  const n2 = normalizeShortcut(s2);

  if (isShortcutEmpty(n1) && isShortcutEmpty(n2)) return true;
  if (isShortcutEmpty(n1) || isShortcutEmpty(n2)) return false;

  if (n1.ctrl !== n2.ctrl || n1.shift !== n2.shift || n1.alt !== n2.alt) {
    return false;
  }

  if (n1.keys.length !== n2.keys.length) return false;
  return n1.keys.every((key, index) => key === n2.keys[index]);
}

