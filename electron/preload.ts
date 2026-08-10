import { contextBridge, ipcRenderer } from 'electron';

export interface StoredShortcut {
  keys: string[];
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export interface StoredChord {
  id: string;
  name: string;
  shortcut: StoredShortcut | string;
  notes: number[];
  root?: string;
  quality?: string;
  favorite?: boolean;
  lastUsedAt?: number;
}

contextBridge.exposeInMainWorld('chordStorage', {
  load: (): Promise<StoredChord[]> => ipcRenderer.invoke('chords:load'),
  save: (chords: StoredChord[]): Promise<void> => ipcRenderer.invoke('chords:save', chords),
});

