import { contextBridge, ipcRenderer } from 'electron';

export interface StoredChord {
  id: string;
  name: string;
  shortcut: string;
  notes: number[];
}

contextBridge.exposeInMainWorld('chordStorage', {
  load: (): Promise<StoredChord[]> => ipcRenderer.invoke('chords:load'),
  save: (chords: StoredChord[]): Promise<void> => ipcRenderer.invoke('chords:save', chords),
});
